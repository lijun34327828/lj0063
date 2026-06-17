import dayjs from 'dayjs';
import {
  Aircraft,
  Crew,
  Airport,
  FlightRequest,
  ValidationResult,
  ValidationIssue,
  CrewSchedule,
  Maintenance,
  Flight,
  ScheduleConflict,
  ScheduleConflictType,
} from '@/types';
import { haversineDistance } from './geo';

const FAA_MAX_CONSECUTIVE_FLIGHT_HOURS = 8;
const FAA_MIN_REST_HOURS = 10;
const FAA_7DAY_MAX_FLIGHT_HOURS = 32;
const FAA_28DAY_MAX_FLIGHT_HOURS = 100;

const CREW_SCHEDULE_MAX_CONSECUTIVE_HOURS = 10;
const CREW_SCHEDULE_MIN_REST_HOURS = 8;
const SCHEDULE_SLOT_STEP_MINUTES = 30;
const SCHEDULE_MAX_SEARCH_DAYS = 7;

export function validateCrewRest(
  crewId: string,
  flightStart: string | Date,
  flightEnd: string | Date,
  crews: Crew[],
  schedules: CrewSchedule[],
  flights: Flight[]
): { passed: boolean; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const crew = crews.find(c => c.id === crewId);
  if (!crew) {
    return {
      passed: false,
      issues: [{ type: 'error', category: 'crew', message: '未找到该机组人员信息' }],
    };
  }

  const start = dayjs(flightStart);
  const end = dayjs(flightEnd);
  const flightDuration = end.diff(start, 'hour', true);

  const consecutiveAfter = crew.consecutiveFlightHours + flightDuration;
  if (consecutiveAfter > FAA_MAX_CONSECUTIVE_FLIGHT_HOURS) {
    issues.push({
      type: 'error',
      category: 'crew',
      message: `${crew.name} 本次飞行后累计连续飞行时长 ${consecutiveAfter.toFixed(1)} 小时，超过 FAA 规定的 ${FAA_MAX_CONSECUTIVE_FLIGHT_HOURS} 小时上限`,
      suggestion: `建议减少飞行段或安排中途换班，预计可减少 ${(consecutiveAfter - FAA_MAX_CONSECUTIVE_FLIGHT_HOURS).toFixed(1)} 小时`,
    });
  }

  const lastRestStart = dayjs(crew.lastRestStart);
  const hoursSinceRest = start.diff(lastRestStart, 'hour', true);
  if (hoursSinceRest < FAA_MIN_REST_HOURS) {
    issues.push({
      type: 'error',
      category: 'crew',
      message: `${crew.name} 上次休息结束至今仅 ${hoursSinceRest.toFixed(1)} 小时，低于 FAA 规定的 ${FAA_MIN_REST_HOURS} 小时强制休息期`,
      suggestion: `建议推迟起飞时间 ${Math.ceil(FAA_MIN_REST_HOURS - hoursSinceRest)} 小时，或更换已完成休息的机组`,
    });
  }

  const crewSchedules = schedules.filter(s => s.crewId === crewId);
  const scheduleConflicts = checkCrewScheduleConflicts(crewSchedules, flightStart, flightEnd);

  if (scheduleConflicts.length > 0) {
    scheduleConflicts.forEach(c => {
      const conflictTypeLabels: Record<string, string> = {
        overlap: '排班时间重叠',
        consecutive_hours: '连续飞行超时',
        insufficient_rest: '休息时间不足',
      };
      const relatedSchedule = c.relatedScheduleId
        ? crewSchedules.find(s => s.id === c.relatedScheduleId)
        : null;
      issues.push({
        type: 'error',
        category: 'crew',
        message: `${crew.name} ${conflictTypeLabels[c.type]}：${c.message}`,
        suggestion: relatedSchedule?.type === 'rest'
          ? '需尊重强制休息期，建议更换机组'
          : '可在排班看板中调整冲突项时间或使用建议改期功能',
      });
    });
  }

  const sevenDaysAgo = start.subtract(7, 'day');
  const sevenDayFlights = flights.filter(f =>
    f.crewIds.includes(crewId) && dayjs(f.departureTime).isAfter(sevenDaysAgo)
  );
  const sevenDayHours = sevenDayFlights.reduce((sum, f) => sum + f.durationHours, 0) + flightDuration;
  if (sevenDayHours > FAA_7DAY_MAX_FLIGHT_HOURS) {
    issues.push({
      type: 'warning',
      category: 'crew',
      message: `${crew.name} 7天内累计飞行 ${sevenDayHours.toFixed(1)} 小时，超过 FAA 建议的 ${FAA_7DAY_MAX_FLIGHT_HOURS} 小时上限`,
      suggestion: '建议安排休息或减少未来7天内的飞行排班',
    });
  }

  if (crew.status === 'leave') {
    issues.push({
      type: 'error',
      category: 'crew',
      message: `${crew.name} 当前处于休假状态，不可执飞`,
    });
  }

  const licenseExpiry = dayjs(crew.licenseExpiry);
  if (licenseExpiry.isBefore(end)) {
    issues.push({
      type: 'error',
      category: 'crew',
      message: `${crew.name} 的执照将于 ${licenseExpiry.format('YYYY-MM-DD')} 过期，本次飞行期间执照无效`,
      suggestion: '请在飞行前完成执照更新或更换机组',
    });
  }

  return {
    passed: issues.filter(i => i.type === 'error').length === 0,
    issues,
  };
}

export function validateAirportSlot(
  airportId: string,
  arrivalTime: string | Date,
  departureTime: string | Date,
  airports: Airport[],
  flights: Flight[],
  requests: FlightRequest[]
): { passed: boolean; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const airport = airports.find(a => a.id === airportId);
  if (!airport) {
    return {
      passed: false,
      issues: [{ type: 'error', category: 'airport', message: '未找到该机场信息' }],
    };
  }

  const arrival = dayjs(arrivalTime);
  const departure = dayjs(departureTime);

  const arrivalHour = arrival.hour();
  const departureHour = departure.hour();
  const [openHour, closeHour] = airport.operatingHours;

  const isWithinOperatingHours = (hour: number) => {
    if (openHour === 0 && closeHour === 24) return true;
    if (openHour < closeHour) return hour >= openHour && hour < closeHour;
    return hour >= openHour || hour < closeHour;
  };

  if (!isWithinOperatingHours(arrivalHour)) {
    issues.push({
      type: 'error',
      category: 'airport',
      message: `${airport.name} (${airport.iataCode}) 的运营时间为 ${openHour}:00-${closeHour === 24 ? '24' : closeHour}:00，到达时间 ${arrivalHour}:00 不在运营时段内`,
      suggestion: `建议调整到达时间至运营时段内，或联系机场 FBO 申请非运营时段特别许可（通常需额外费用）`,
    });
  }

  if (!isWithinOperatingHours(departureHour)) {
    issues.push({
      type: 'error',
      category: 'airport',
      message: `${airport.name} (${airport.iataCode}) 的运营时间为 ${openHour}:00-${closeHour === 24 ? '24' : closeHour}:00，出发时间 ${departureHour}:00 不在运营时段内`,
      suggestion: `建议调整出发时间至运营时段内，或申请非运营时段起降许可`,
    });
  }

  const conflictingFlights = flights.filter(f => {
    const fArrival = dayjs(f.arrivalTime);
    const fDeparture = dayjs(f.departureTime);
    if (f.status === 'cancelled' || f.status === 'completed') return false;
    return arrival.isBefore(fDeparture) && departure.isAfter(fArrival);
  });

  const conflictingRequests = requests.filter(r => {
    if (r.status === 'rejected' || r.status === 'cancelled') return false;
    if (r.departureAirportId !== airportId && r.arrivalAirportId !== airportId) return false;
    const rStart = dayjs(r.requestedDeparture);
    const rEnd = r.requestedReturn ? dayjs(r.requestedReturn) : rStart.add(2, 'hour');
    return arrival.isBefore(rEnd) && departure.isAfter(rStart);
  });

  const totalOccupied = conflictingFlights.length + conflictingRequests.length;
  const remaining = airport.totalSlots - totalOccupied;

  if (remaining <= 0) {
    issues.push({
      type: 'error',
      category: 'airport',
      message: `${airport.name} (${airport.iataCode}) 该时段停机位已满（${airport.totalSlots}个机位，已占用${totalOccupied}个）`,
      suggestion: `建议：1）调整起降时间；2）使用邻近的${airport.isPrivate ? '公共' : '私人'}机场作为替代；3）联系机场申请临时停机位`,
    });
  } else if (remaining <= 2) {
    issues.push({
      type: 'warning',
      category: 'airport',
      message: `${airport.name} (${airport.iataCode}) 该时段机位紧张（仅剩${remaining}个可用机位）`,
      suggestion: '建议尽快确认机位预订，避免后续无可用机位',
    });
  }

  return {
    passed: issues.filter(i => i.type === 'error').length === 0,
    issues,
  };
}

export function validateAircraftAirworthiness(
  aircraftId: string,
  flightStart: string | Date,
  flightEnd: string | Date,
  aircrafts: Aircraft[],
  maintenances: Maintenance[]
): { passed: boolean; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const aircraft = aircrafts.find(a => a.id === aircraftId);
  if (!aircraft) {
    return {
      passed: false,
      issues: [{ type: 'error', category: 'aircraft', message: '未找到该飞机信息' }],
    };
  }

  const start = dayjs(flightStart);
  const end = dayjs(flightEnd);

  const nextMaintenance = dayjs(aircraft.nextMaintenanceDate);
  if (start.isAfter(nextMaintenance)) {
    const daysOverdue = start.diff(nextMaintenance, 'day');
    issues.push({
      type: 'error',
      category: 'aircraft',
      message: `${aircraft.tailNumber} (${aircraft.model}) 已超过检修截止日期 ${daysOverdue} 天，禁止飞行`,
      suggestion: `必须立即完成检修（${nextMaintenance.format('YYYY-MM-DD')}到期），检修通过后方可安排飞行`,
    });
  } else if (end.isAfter(nextMaintenance)) {
    issues.push({
      type: 'error',
      category: 'aircraft',
      message: `${aircraft.tailNumber} (${aircraft.model}) 的检修日期（${nextMaintenance.format('YYYY-MM-DD')}）与本次飞行时间重叠`,
      suggestion: '建议提前完成检修，或更换适航的飞机',
    });
  } else {
    const daysUntilMaintenance = nextMaintenance.diff(start, 'day');
    if (daysUntilMaintenance <= 7) {
      issues.push({
        type: 'warning',
        category: 'aircraft',
        message: `${aircraft.tailNumber} (${aircraft.model}) 将在 ${daysUntilMaintenance} 天后进入检修期`,
        suggestion: '请确保返程或后续飞行在检修期前完成，或提前安排检修',
      });
    }
  }

  const aircraftMaintenances = maintenances.filter(m => m.aircraftId === aircraftId);
  const ongoingMaintenance = aircraftMaintenances.find(m => {
    const mStart = dayjs(m.startDate);
    const mEnd = dayjs(m.endDate);
    return m.status === 'in_progress' || (m.status === 'scheduled' && start.isBefore(mEnd) && end.isAfter(mStart));
  });

  if (ongoingMaintenance && ongoingMaintenance.status === 'in_progress') {
    issues.push({
      type: 'error',
      category: 'aircraft',
      message: `${aircraft.tailNumber} (${aircraft.model}) 正在进行${getMaintenanceTypeName(ongoingMaintenance.type)}检修（${dayjs(ongoingMaintenance.startDate).format('YYYY-MM-DD')} ~ ${dayjs(ongoingMaintenance.endDate).format('YYYY-MM-DD')}），处于适航禁令期`,
      suggestion: `检修预计${dayjs(ongoingMaintenance.endDate).diff(dayjs(), 'day') > 0 ? dayjs(ongoingMaintenance.endDate).diff(dayjs(), 'day') + '天' : '今天'}完成，建议更换其他飞机或等待检修完毕`,
    });
  } else if (ongoingMaintenance) {
    issues.push({
      type: 'error',
      category: 'aircraft',
      message: `${aircraft.tailNumber} (${aircraft.model}) 的计划检修（${dayjs(ongoingMaintenance.startDate).format('YYYY-MM-DD')} ~ ${dayjs(ongoingMaintenance.endDate).format('YYYY-MM-DD')}）与本次飞行时间冲突`,
      suggestion: '建议调整飞行时间或更换其他飞机',
    });
  }

  if (aircraft.status === 'maintenance') {
    issues.push({
      type: 'error',
      category: 'aircraft',
      message: `${aircraft.tailNumber} (${aircraft.model}) 当前状态为维修中，不可用于飞行`,
    });
  }

  return {
    passed: issues.filter(i => i.type === 'error').length === 0,
    issues,
  };
}

function getMaintenanceTypeName(type: string): string {
  const types: Record<string, string> = {
    A_check: 'A级',
    B_check: 'B级',
    C_check: 'C级',
    D_check: 'D级全面大',
    unscheduled: '非计划',
  };
  return types[type] || type;
}

export function validateRoute(
  departureAirportId: string,
  arrivalAirportId: string,
  aircraftId: string,
  airports: Airport[],
  aircrafts: Aircraft[]
): { passed: boolean; distanceKm: number; durationHours: number; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const depAirport = airports.find(a => a.id === departureAirportId);
  const arrAirport = airports.find(a => a.id === arrivalAirportId);
  const aircraft = aircrafts.find(a => a.id === aircraftId);

  if (!depAirport || !arrAirport) {
    return {
      passed: false,
      distanceKm: 0,
      durationHours: 0,
      issues: [{ type: 'error', category: 'route', message: '起飞机场或目的机场信息不完整' }],
    };
  }

  const distanceKm = haversineDistance(
    depAirport.coordinates.lat,
    depAirport.coordinates.lng,
    arrAirport.coordinates.lat,
    arrAirport.coordinates.lng
  );

  const durationHours = distanceKm / (aircraft?.cruiseSpeedKmh || 900) + 1;

  if (aircraft && distanceKm > aircraft.rangeKm) {
    const deficit = distanceKm - aircraft.rangeKm;
    issues.push({
      type: 'error',
      category: 'route',
      message: `${aircraft.tailNumber} (${aircraft.model}) 最大航程 ${aircraft.rangeKm.toLocaleString()}km，无法覆盖本次航线 ${Math.round(distanceKm).toLocaleString()}km（超出 ${Math.round(deficit).toLocaleString()}km）`,
      suggestion: '建议选择长航程机型或添加中途经停点（推荐：海参崴、安克雷奇、雷克雅未克等）',
    });
  } else if (aircraft && distanceKm > aircraft.rangeKm * 0.9) {
    issues.push({
      type: 'warning',
      category: 'route',
      message: `航线距离（${Math.round(distanceKm).toLocaleString()}km）已接近该机型航程上限的 90%，备用燃油冗余较低`,
      suggestion: '建议在飞行计划中预留备降机场，或选择航程更大的机型',
    });
  }

  if (departureAirportId === arrivalAirportId) {
    issues.push({
      type: 'error',
      category: 'route',
      message: '起飞机场和目的机场不能相同',
    });
  }

  return {
    passed: issues.filter(i => i.type === 'error').length === 0,
    distanceKm,
    durationHours,
    issues,
  };
}

export function runFullValidation(
  request: Partial<FlightRequest>,
  data: {
    crews: Crew[];
    airports: Airport[];
    aircrafts: Aircraft[];
    flights: Flight[];
    maintenances: Maintenance[];
    crewSchedules: CrewSchedule[];
    requests: FlightRequest[];
  }
): ValidationResult {
  const allIssues: ValidationIssue[] = [];
  let crewCheck = true;
  let airportCheck = true;
  let aircraftCheck = true;
  let routeCheck = true;

  const departure = dayjs(request.requestedDeparture || new Date());
  const returnTime = request.requestedReturn ? dayjs(request.requestedReturn) : null;
  const aircraftId = request.preferredAircraftId || '';

  const routeResult = validateRoute(
    request.departureAirportId || '',
    request.arrivalAirportId || '',
    aircraftId,
    data.airports,
    data.aircrafts
  );
  allIssues.push(...routeResult.issues);
  routeCheck = routeResult.passed;

  const flightEnd = departure.add(routeResult.durationHours, 'hour');

  if (aircraftId) {
    const aircraftResult = validateAircraftAirworthiness(
      aircraftId,
      departure.toISOString(),
      (returnTime || flightEnd).toISOString(),
      data.aircrafts,
      data.maintenances
    );
    allIssues.push(...aircraftResult.issues);
    aircraftCheck = aircraftResult.passed;
  } else {
    aircraftCheck = true;
    allIssues.push({
      type: 'info',
      category: 'aircraft',
      message: '未指定首选飞机，将根据航程和可用性自动推荐',
    });
  }

  if (request.departureAirportId) {
    const depSlotResult = validateAirportSlot(
      request.departureAirportId,
      departure.subtract(1, 'hour').toISOString(),
      departure.toISOString(),
      data.airports,
      data.flights,
      data.requests
    );
    allIssues.push(...depSlotResult.issues);
    if (!depSlotResult.passed) airportCheck = false;
  }

  if (request.arrivalAirportId) {
    const arrSlotResult = validateAirportSlot(
      request.arrivalAirportId,
      flightEnd.toISOString(),
      flightEnd.add(2, 'hour').toISOString(),
      data.airports,
      data.flights,
      data.requests
    );
    allIssues.push(...arrSlotResult.issues);
    if (!arrSlotResult.passed) airportCheck = false;
  }

  if (returnTime && request.departureAirportId) {
    const returnDepSlotResult = validateAirportSlot(
      request.arrivalAirportId,
      returnTime.subtract(1, 'hour').toISOString(),
      returnTime.toISOString(),
      data.airports,
      data.flights,
      data.requests
    );
    allIssues.push(...returnDepSlotResult.issues);
    if (!returnDepSlotResult.passed) airportCheck = false;
  }

  if (returnTime && request.arrivalAirportId) {
    const returnArrSlotResult = validateAirportSlot(
      request.departureAirportId,
      returnTime.add(routeResult.durationHours, 'hour').toISOString(),
      returnTime.add(routeResult.durationHours + 2, 'hour').toISOString(),
      data.airports,
      data.flights,
      data.requests
    );
    allIssues.push(...returnArrSlotResult.issues);
    if (!returnArrSlotResult.passed) airportCheck = false;
  }

  const assignedCrewIds = request.assignedCrewIds || [];
  if (assignedCrewIds.length > 0) {
    assignedCrewIds.forEach(crewId => {
      const crewResult = validateCrewRest(
        crewId,
        departure.toISOString(),
        flightEnd.toISOString(),
        data.crews,
        data.crewSchedules,
        data.flights
      );
      allIssues.push(...crewResult.issues);
      if (!crewResult.passed) crewCheck = false;
    });
  } else {
    crewCheck = true;
    allIssues.push({
      type: 'info',
      category: 'crew',
      message: '未指定机组人员，将根据资质和休息状态自动匹配',
    });
  }

  const passed = crewCheck && airportCheck && aircraftCheck && routeCheck;
  const totalErrors = allIssues.filter(i => i.type === 'error').length;
  const totalWarnings = allIssues.filter(i => i.type === 'warning').length;
  let score = 100 - totalErrors * 25 - totalWarnings * 10;
  score = Math.max(0, Math.min(100, score));

  return {
    passed,
    score,
    issues: allIssues,
    crewCheck,
    airportCheck,
    aircraftCheck,
    routeCheck,
    validatedAt: new Date().toISOString(),
  };
}

export function checkCrewScheduleConflicts(
  crewSchedules: CrewSchedule[],
  newStartTime: string | Date,
  newEndTime: string | Date,
  excludeScheduleId?: string
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  const newStart = dayjs(newStartTime);
  const newEnd = dayjs(newEndTime);
  const newDuration = newEnd.diff(newStart, 'hour', true);

  const otherSchedules = crewSchedules.filter(
    (s) => !excludeScheduleId || s.id !== excludeScheduleId
  );

  for (const other of otherSchedules) {
    const otherStart = dayjs(other.startTime);
    const otherEnd = dayjs(other.endTime);

    if (newStart.isBefore(otherEnd) && newEnd.isAfter(otherStart)) {
      conflicts.push({
        type: 'overlap',
        message: `与「${other.title}」（${otherStart.format('MM/DD HH:mm')} - ${otherEnd.format('MM/DD HH:mm')}）时间重叠`,
        relatedScheduleId: other.id,
      });
    }
  }

  const sortedSchedules = [...otherSchedules].sort((a, b) =>
    dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf()
  );

  const allSchedulesInRange = sortedSchedules.filter((s) => {
    const sStart = dayjs(s.startTime);
    const sEnd = dayjs(s.endTime);
    const windowStart = newStart.subtract(CREW_SCHEDULE_MAX_CONSECUTIVE_HOURS, 'hour');
    const windowEnd = newEnd.add(CREW_SCHEDULE_MAX_CONSECUTIVE_HOURS, 'hour');
    return sEnd.isAfter(windowStart) && sStart.isBefore(windowEnd);
  });

  const testSchedule = {
    startTime: newStart.format('YYYY-MM-DD HH:mm:ss'),
    endTime: newEnd.format('YYYY-MM-DD HH:mm:ss'),
  };
  const withNewSchedule = [...allSchedulesInRange, testSchedule].sort((a, b) =>
    dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf()
  );

  let consecutiveStart: dayjs.Dayjs | null = null;
  let consecutiveEnd: dayjs.Dayjs | null = null;
  let lastEnd: dayjs.Dayjs | null = null;
  let maxConsecutiveHours = 0;
  let conflictRelatedSchedule: string | null = null;

  for (const s of withNewSchedule) {
    const sStart = dayjs(s.startTime);
    const sEnd = dayjs(s.endTime);
    const sDuration = sEnd.diff(sStart, 'hour', true);

    if (sDuration > CREW_SCHEDULE_MAX_CONSECUTIVE_HOURS) {
      conflicts.push({
        type: 'consecutive_hours',
        message: `单个任务时长 ${sDuration.toFixed(1)} 小时，超过连续飞行 ${CREW_SCHEDULE_MAX_CONSECUTIVE_HOURS} 小时上限`,
        relatedScheduleId: null,
      });
    }

    if (lastEnd) {
      const gapMinutes = sStart.diff(lastEnd, 'minute', true);
      if (gapMinutes < CREW_SCHEDULE_MIN_REST_HOURS * 60) {
        const gapHours = gapMinutes / 60;
        const prevSchedule = withNewSchedule.find(
          (x) => dayjs(x.endTime).valueOf() === lastEnd!.valueOf()
        ) as CrewSchedule | undefined;
        conflicts.push({
          type: 'insufficient_rest',
          message: `与前一任务间隔仅 ${gapHours.toFixed(1)} 小时，低于强制休息 ${CREW_SCHEDULE_MIN_REST_HOURS} 小时要求`,
          relatedScheduleId: prevSchedule?.id || null,
        });
      }
    }

    if (lastEnd && sStart.diff(lastEnd, 'minute', true) < CREW_SCHEDULE_MIN_REST_HOURS * 60) {
      if (!consecutiveStart) {
        const prevSchedule = withNewSchedule.find(
          (x) => dayjs(x.endTime).valueOf() === lastEnd!.valueOf()
        );
        consecutiveStart = dayjs(prevSchedule?.startTime || lastEnd);
        conflictRelatedSchedule = (prevSchedule as CrewSchedule)?.id || null;
      }
      consecutiveEnd = sEnd;
    } else {
      consecutiveStart = sStart;
      consecutiveEnd = sEnd;
    }

    if (consecutiveStart && consecutiveEnd) {
      const consecutiveHours = consecutiveEnd.diff(consecutiveStart, 'hour', true);
      if (consecutiveHours > maxConsecutiveHours) {
        maxConsecutiveHours = consecutiveHours;
      }
    }

    lastEnd = sEnd;
  }

  if (maxConsecutiveHours > CREW_SCHEDULE_MAX_CONSECUTIVE_HOURS) {
    conflicts.push({
      type: 'consecutive_hours',
      message: `连续任务累计 ${maxConsecutiveHours.toFixed(1)} 小时，超过连续飞行 ${CREW_SCHEDULE_MAX_CONSECUTIVE_HOURS} 小时上限`,
      relatedScheduleId: conflictRelatedSchedule,
    });
  }

  const uniqueConflicts: ScheduleConflict[] = [];
  const seen = new Set<string>();
  for (const c of conflicts) {
    const key = `${c.type}-${c.relatedScheduleId}-${c.message}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueConflicts.push(c);
    }
  }

  return uniqueConflicts;
}

export function findNextAvailableSlot(
  crewSchedules: CrewSchedule[],
  desiredStartTime: string | Date,
  durationMinutes: number,
  excludeScheduleId?: string
): { startTime: string; endTime: string } | null {
  const desiredStart = dayjs(desiredStartTime);
  const maxSearchEnd = desiredStart.add(SCHEDULE_MAX_SEARCH_DAYS, 'day');

  let currentStart = desiredStart;

  while (currentStart.isBefore(maxSearchEnd)) {
    const currentEnd = currentStart.add(durationMinutes, 'minute');
    const conflicts = checkCrewScheduleConflicts(
      crewSchedules,
      currentStart.format('YYYY-MM-DD HH:mm:ss'),
      currentEnd.format('YYYY-MM-DD HH:mm:ss'),
      excludeScheduleId
    );

    if (conflicts.length === 0) {
      return {
        startTime: currentStart.format('YYYY-MM-DD HH:mm:ss'),
        endTime: currentEnd.format('YYYY-MM-DD HH:mm:ss'),
      };
    }

    currentStart = currentStart.add(SCHEDULE_SLOT_STEP_MINUTES, 'minute');
  }

  return null;
}
