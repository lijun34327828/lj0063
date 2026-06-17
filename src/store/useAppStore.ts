import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Aircraft,
  Crew,
  Airport,
  Flight,
  FlightRequest,
  Maintenance,
  CrewSchedule,
  AlertItem,
  StatsData,
} from '@/types';
import {
  aircrafts as mockAircrafts,
  crews as mockCrews,
  airports as mockAirports,
  flights as mockFlights,
  flightRequests as mockRequests,
  maintenances as mockMaintenances,
  crewSchedules as mockSchedules,
  alerts as mockAlerts,
} from '@/data/mockData';
import { runFullValidation, checkCrewScheduleConflicts, findNextAvailableSlot } from '@/utils/validation';
import dayjs from 'dayjs';

interface AppState {
  aircrafts: Aircraft[];
  crews: Crew[];
  airports: Airport[];
  flights: Flight[];
  flightRequests: FlightRequest[];
  maintenances: Maintenance[];
  crewSchedules: CrewSchedule[];
  alerts: AlertItem[];
  stats: StatsData;
  selectedAircraftId: string | null;
  selectedFlightId: string | null;
  mapView: { zoom: number; center: { lat: number; lng: number } };
  selectedRoute: { departureId: string | null; arrivalId: string | null };
  previewSchedule: { scheduleId: string; startTime: string; endTime: string } | null;

  setSelectedAircraft: (id: string | null) => void;
  setSelectedFlight: (id: string | null) => void;
  setMapView: (view: { zoom: number; center: { lat: number; lng: number } }) => void;
  setSelectedRoute: (route: { departureId: string | null; arrivalId: string | null }) => void;

  approveRequest: (requestId: string) => void;
  rejectRequest: (requestId: string, reason: string) => void;
  submitRequest: (data: Partial<FlightRequest>) => FlightRequest;
  revalidateRequest: (requestId: string) => void;

  updateCrewSchedule: (scheduleId: string, startTime: string, endTime: string) => void;
  createCrewSchedule: (schedule: Omit<CrewSchedule, 'id'>) => void;
  deleteCrewSchedule: (scheduleId: string) => void;
  setPreviewSchedule: (preview: { scheduleId: string; startTime: string; endTime: string } | null) => void;
  confirmPreviewSchedule: () => void;
  suggestReschedule: (scheduleId: string) => { startTime: string; endTime: string } | null;

  acknowledgeAlert: (alertId: string) => void;
  acknowledgeAllAlerts: () => void;

  calculateStats: () => void;
}

function calcStats(state: Partial<AppState>): StatsData {
  const aircrafts = state.aircrafts || [];
  const flights = state.flights || [];
  const requests = state.flightRequests || [];
  const crews = state.crews || [];
  const alerts = state.alerts || [];

  const today = dayjs().startOf('day');
  const weekAgo = dayjs().subtract(7, 'day');
  const todayFlights = flights.filter(f => dayjs(f.departureTime).isSame(today, 'day'));
  const weeklyFlights = flights.filter(f => dayjs(f.departureTime).isAfter(weekAgo));

  return {
    totalAircraft: aircrafts.length,
    flyingAircraft: aircrafts.filter(a => a.status === 'flying').length,
    maintenanceAircraft: aircrafts.filter(a => a.status === 'maintenance').length,
    availableAircraft: aircrafts.filter(a => a.status === 'parked' || a.status === 'reserved').length,
    todayFlights: todayFlights.length,
    pendingRequests: requests.filter(r => r.status === 'pending' || r.status === 'validating').length,
    activeCrew: crews.filter(c => c.status === 'on_duty' || c.status === 'flying').length,
    alerts: alerts.filter(a => !a.acknowledged && a.severity !== 'info').length,
    weeklyFlightHours: weeklyFlights.reduce((sum, f) => sum + f.durationHours, 0),
    monthlyRevenue: 2480000 + Math.random() * 500000,
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      aircrafts: mockAircrafts,
      crews: mockCrews,
      airports: mockAirports,
      flights: mockFlights,
      flightRequests: mockRequests,
      maintenances: mockMaintenances,
      crewSchedules: mockSchedules,
      alerts: mockAlerts,
      stats: calcStats({
        aircrafts: mockAircrafts,
        flights: mockFlights,
        flightRequests: mockRequests,
        crews: mockCrews,
        alerts: mockAlerts,
      }),
      selectedAircraftId: null,
      selectedFlightId: null,
      mapView: { zoom: 2, center: { lat: 20, lng: 10 } },
      selectedRoute: { departureId: null, arrivalId: null },
      previewSchedule: null,

      setSelectedAircraft: (id) => set({ selectedAircraftId: id }),
      setSelectedFlight: (id) => set({ selectedFlightId: id }),
      setMapView: (view) => set({ mapView: view }),
      setSelectedRoute: (route) => set({ selectedRoute: route }),

      approveRequest: (requestId) => {
        const state = get();
        const request = state.flightRequests.find(r => r.id === requestId);
        if (!request) return;

        const aircraftId = request.assignedAircraftId || request.preferredAircraftId;
        const departure = dayjs(request.requestedDeparture);
        const depAirport = state.airports.find(a => a.id === request.departureAirportId);
        const arrAirport = state.airports.find(a => a.id === request.arrivalAirportId);
        const distance = depAirport && arrAirport
          ? (() => {
              const R = 6371;
              const dLat = (arrAirport.coordinates.lat - depAirport.coordinates.lat) * Math.PI / 180;
              const dLon = (arrAirport.coordinates.lng - depAirport.coordinates.lng) * Math.PI / 180;
              const a = Math.sin(dLat/2)**2 + Math.cos(depAirport.coordinates.lat * Math.PI/180) * Math.cos(arrAirport.coordinates.lat * Math.PI/180) * Math.sin(dLon/2)**2;
              return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            })()
          : 0;
        const aircraft = state.aircrafts.find(a => a.id === aircraftId);
        const duration = distance / (aircraft?.cruiseSpeedKmh || 900) + 1;

        const newFlight: Flight = {
          id: `fl-app-${Date.now()}`,
          flightNumber: `GX${8900 + state.flights.length}`,
          aircraftId: aircraftId || state.aircrafts[0].id,
          crewIds: request.assignedCrewIds || state.crews.slice(0, 3).map(c => c.id),
          departureAirportId: request.departureAirportId,
          arrivalAirportId: request.arrivalAirportId,
          departureTime: request.requestedDeparture,
          arrivalTime: departure.add(duration, 'hour').format('YYYY-MM-DD HH:mm:ss'),
          distanceKm: Math.round(distance),
          durationHours: Math.round(duration * 10) / 10,
          status: 'scheduled',
          passengerCount: request.passengerCount,
          customerName: request.customerName,
        };

        set({
          flightRequests: state.flightRequests.map(r =>
            r.id === requestId ? { ...r, status: 'approved' as const } : r
          ),
          flights: [...state.flights, newFlight],
        });
        get().calculateStats();
      },

      rejectRequest: (requestId, reason) => {
        const state = get();
        set({
          flightRequests: state.flightRequests.map(r =>
            r.id === requestId
              ? { ...r, status: 'rejected' as const, notes: reason || r.notes }
              : r
          ),
        });
      },

      submitRequest: (data) => {
        const state = get();
        const validation = runFullValidation(data, {
          crews: state.crews,
          airports: state.airports,
          aircrafts: state.aircrafts,
          flights: state.flights,
          maintenances: state.maintenances,
          crewSchedules: state.crewSchedules,
          requests: state.flightRequests,
        });

        const newRequest: FlightRequest = {
          id: `fr-${Date.now()}`,
          requestNumber: `REQ-${dayjs().format('YYYY-MMDD')}-${String(state.flightRequests.length + 1).padStart(3, '0')}`,
          customerName: data.customerName || '未命名客户',
          customerContact: data.customerContact,
          departureAirportId: data.departureAirportId || '',
          arrivalAirportId: data.arrivalAirportId || '',
          requestedDeparture: data.requestedDeparture || dayjs().add(1, 'day').format('YYYY-MM-DD HH:mm:ss'),
          requestedReturn: data.requestedReturn,
          preferredAircraftId: data.preferredAircraftId,
          passengerCount: data.passengerCount || 1,
          specialRequirements: data.specialRequirements,
          status: 'validating',
          validationResult: validation,
          assignedCrewIds: data.assignedCrewIds,
          assignedAircraftId: data.assignedAircraftId,
          createdAt: new Date().toISOString(),
          notes: data.notes,
        };

        set({
          flightRequests: [...state.flightRequests, newRequest],
        });
        get().calculateStats();
        return newRequest;
      },

      revalidateRequest: (requestId) => {
        const state = get();
        const request = state.flightRequests.find(r => r.id === requestId);
        if (!request) return;

        const validation = runFullValidation(request, {
          crews: state.crews,
          airports: state.airports,
          aircrafts: state.aircrafts,
          flights: state.flights,
          maintenances: state.maintenances,
          crewSchedules: state.crewSchedules,
          requests: state.flightRequests,
        });

        set({
          flightRequests: state.flightRequests.map(r =>
            r.id === requestId
              ? { ...r, validationResult: validation, status: validation.passed ? (r.status === 'rejected' ? 'validating' : r.status) : 'validating' }
              : r
          ),
        });
      },

      updateCrewSchedule: (scheduleId, startTime, endTime) => {
        const state = get();
        set({
          crewSchedules: state.crewSchedules.map(s =>
            s.id === scheduleId ? { ...s, startTime, endTime } : s
          ),
        });
      },

      createCrewSchedule: (schedule) => {
        const state = get();
        const newSchedule: CrewSchedule = {
          ...schedule,
          id: `cs-${Date.now()}`,
        };
        set({
          crewSchedules: [...state.crewSchedules, newSchedule],
        });
      },

      deleteCrewSchedule: (scheduleId) => {
        const state = get();
        set({
          crewSchedules: state.crewSchedules.filter(s => s.id !== scheduleId),
        });
      },

      setPreviewSchedule: (preview) => set({ previewSchedule: preview }),

      confirmPreviewSchedule: () => {
        const state = get();
        const preview = state.previewSchedule;
        if (!preview) return;
        set({
          crewSchedules: state.crewSchedules.map(s =>
            s.id === preview.scheduleId
              ? { ...s, startTime: preview.startTime, endTime: preview.endTime }
              : s
          ),
          previewSchedule: null,
        });
      },

      suggestReschedule: (scheduleId) => {
        const state = get();
        const schedule = state.crewSchedules.find(s => s.id === scheduleId);
        if (!schedule) return null;
        const crewSchedules = state.crewSchedules.filter(s => s.crewId === schedule.crewId);
        const durationMinutes = dayjs(schedule.endTime).diff(dayjs(schedule.startTime), 'minute');
        return findNextAvailableSlot(
          crewSchedules,
          schedule.startTime,
          durationMinutes,
          scheduleId
        );
      },

      acknowledgeAlert: (alertId) => {
        const state = get();
        set({
          alerts: state.alerts.map(a =>
            a.id === alertId ? { ...a, acknowledged: true } : a
          ),
        });
        get().calculateStats();
      },

      acknowledgeAllAlerts: () => {
        const state = get();
        set({
          alerts: state.alerts.map(a => ({ ...a, acknowledged: true })),
        });
        get().calculateStats();
      },

      calculateStats: () => {
        const state = get();
        set({ stats: calcStats(state) });
      },
    }),
    {
      name: 'app-storage',
      partialize: (state) => ({
        aircrafts: state.aircrafts,
        crews: state.crews,
        flights: state.flights,
        flightRequests: state.flightRequests,
        maintenances: state.maintenances,
        crewSchedules: state.crewSchedules,
        alerts: state.alerts,
        previewSchedule: state.previewSchedule,
      }),
    }
  )
);
