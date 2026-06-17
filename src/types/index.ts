export interface Coordinates {
  lat: number;
  lng: number;
}

export type AircraftStatus = 'flying' | 'parked' | 'maintenance' | 'reserved';
export type CrewRole = 'pilot' | 'copilot' | 'attendant' | 'engineer';
export type CrewStatus = 'on_duty' | 'resting' | 'flying' | 'leave';
export type FlightStatus = 'scheduled' | 'boarding' | 'departed' | 'enroute' | 'landed' | 'completed' | 'cancelled' | 'diverted';
export type RequestStatus = 'pending' | 'validating' | 'approved' | 'rejected' | 'cancelled';
export type MaintenanceStatus = 'scheduled' | 'in_progress' | 'completed';
export type ScheduleType = 'flight' | 'rest' | 'training' | 'meeting' | 'leave' | 'maintenance';

export interface Aircraft {
  id: string;
  tailNumber: string;
  model: string;
  manufacturer: string;
  capacity: number;
  rangeKm: number;
  cruiseSpeedKmh: number;
  status: AircraftStatus;
  homeBase: string;
  lastMaintenanceDate: string;
  nextMaintenanceDate: string;
  flightHours: number;
  currentPosition: Coordinates;
  currentAirportId?: string;
  currentFlightId?: string;
  image?: string;
}

export interface Crew {
  id: string;
  name: string;
  avatar?: string;
  role: CrewRole;
  licenseNumber: string;
  licenseExpiry: string;
  totalFlightHours: number;
  consecutiveFlightHours: number;
  lastRestStart: string;
  restHoursRemaining: number;
  status: CrewStatus;
  baseAirportId: string;
}

export interface Airport {
  id: string;
  iataCode: string;
  icaoCode: string;
  name: string;
  city: string;
  country: string;
  coordinates: Coordinates;
  totalSlots: number;
  availableSlots: number;
  timezone: string;
  operatingHours: [number, number];
  isPrivate: boolean;
}

export interface Flight {
  id: string;
  flightNumber: string;
  aircraftId: string;
  crewIds: string[];
  departureAirportId: string;
  arrivalAirportId: string;
  departureTime: string;
  arrivalTime: string;
  distanceKm: number;
  durationHours: number;
  status: FlightStatus;
  passengerCount: number;
  customerName?: string;
  routePoints?: Coordinates[];
}

export interface FlightRequest {
  id: string;
  requestNumber: string;
  customerName: string;
  customerContact?: string;
  departureAirportId: string;
  arrivalAirportId: string;
  requestedDeparture: string;
  requestedReturn?: string;
  preferredAircraftId?: string;
  passengerCount: number;
  specialRequirements?: string;
  status: RequestStatus;
  validationResult: ValidationResult;
  assignedCrewIds?: string[];
  assignedAircraftId?: string;
  createdAt: string;
  notes?: string;
}

export type ScheduleConflictType = 'overlap' | 'consecutive_hours' | 'insufficient_rest';

export interface ScheduleConflict {
  type: ScheduleConflictType;
  message: string;
  relatedScheduleId: string | null;
}

export interface ValidationIssue {
  type: 'error' | 'warning' | 'info';
  category: 'crew' | 'airport' | 'aircraft' | 'route';
  message: string;
  suggestion?: string;
}

export interface ValidationResult {
  passed: boolean;
  score: number;
  issues: ValidationIssue[];
  crewCheck: boolean;
  airportCheck: boolean;
  aircraftCheck: boolean;
  routeCheck: boolean;
  validatedAt?: string;
}

export interface Maintenance {
  id: string;
  aircraftId: string;
  type: 'A_check' | 'B_check' | 'C_check' | 'D_check' | 'unscheduled';
  description: string;
  startDate: string;
  endDate: string;
  status: MaintenanceStatus;
  facility?: string;
  cost?: number;
}

export interface CrewSchedule {
  id: string;
  crewId: string;
  type: ScheduleType;
  title: string;
  startTime: string;
  endTime: string;
  relatedFlightId?: string;
  location?: string;
  notes?: string;
}

export interface AirportSlot {
  id: string;
  airportId: string;
  date: string;
  hour: number;
  totalCapacity: number;
  usedCapacity: number;
}

export interface AlertItem {
  id: string;
  type: 'maintenance' | 'crew_fatigue' | 'airport_capacity' | 'flight_delay' | 'system';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  relatedId?: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface StatsData {
  totalAircraft: number;
  flyingAircraft: number;
  maintenanceAircraft: number;
  availableAircraft: number;
  todayFlights: number;
  pendingRequests: number;
  activeCrew: number;
  alerts: number;
  weeklyFlightHours: number;
  monthlyRevenue?: number;
}
