import { useState, useRef, useMemo, useEffect, useCallback, Fragment } from 'react';
import {
  CalendarClock,
  Users,
  Plane,
  Wrench,
  GripVertical,
  Clock,
  Bed,
  GraduationCap,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  AlertTriangle,
  Filter,
  User,
  Info,
  X,
  Edit3,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import type { CrewSchedule, Aircraft, Maintenance, ScheduleType, ScheduleConflict } from '@/types';
import { checkCrewScheduleConflicts } from '@/utils/validation';
import dayjs from 'dayjs';

const HOURS_PER_DAY = 24;
const HOUR_WIDTH = 50;
const DAY_WIDTH = HOURS_PER_DAY * HOUR_WIDTH;
const ROW_HEIGHT = 56;
const HEADER_HEIGHT = 80;
const LEFT_PANEL_WIDTH = 280;

function getScheduleLeft(schedule: CrewSchedule | Maintenance, start: dayjs.Dayjs): number {
  const s = 'startTime' in schedule ? schedule.startTime : schedule.startDate;
  const itemStart = dayjs(s);
  const diffHours = itemStart.diff(start, 'hour', true);
  return Math.max(0, diffHours * HOUR_WIDTH);
}

function getScheduleWidth(schedule: CrewSchedule | Maintenance): number {
  const s = 'startTime' in schedule ? schedule.startTime : schedule.startDate;
  const e = 'endTime' in schedule ? schedule.endTime : schedule.endDate;
  const duration = dayjs(e).diff(dayjs(s), 'hour', true);
  return Math.max(HOUR_WIDTH * 0.5, duration * HOUR_WIDTH);
}

const TYPE_CONFIG: Record<ScheduleType, {
  bg: string;
  border: string;
  text: string;
  icon: any;
  label: string;
}> = {
  flight: { bg: 'bg-aviation', border: 'border-aviation-light', text: 'text-white', icon: Plane, label: '航班任务' },
  rest: { bg: 'bg-success', border: 'border-success-light', text: 'text-white', icon: Bed, label: '休息期' },
  training: { bg: 'bg-gold', border: 'border-gold-light', text: 'text-night-900', icon: GraduationCap, label: '培训' },
  meeting: { bg: 'bg-night-600', border: 'border-night-500', text: 'text-white', icon: Briefcase, label: '会议' },
  leave: { bg: 'bg-titanium-500', border: 'border-titanium-400', text: 'text-white', icon: Calendar, label: '休假' },
  maintenance: { bg: 'bg-danger', border: 'border-danger-light', text: 'text-white', icon: Wrench, label: '维修' },
};

export default function ScheduleBoard() {
  const {
    crews,
    crewSchedules,
    aircrafts,
    maintenances,
    flights,
    airports,
    updateCrewSchedule,
    createCrewSchedule,
    deleteCrewSchedule,
    previewSchedule,
    setPreviewSchedule,
    confirmPreviewSchedule,
    suggestReschedule,
  } = useAppStore();

  const [startDate, setStartDate] = useState(() => dayjs().startOf('day').subtract(1, 'day'));
  const [daysToShow, setDaysToShow] = useState(7);
  const [viewMode, setViewMode] = useState<'crew' | 'aircraft'>('crew');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [dragging, setDragging] = useState<{
    id: string;
    offsetX: number;
    startX: number;
    originalStart: dayjs.Dayjs;
    originalEnd: dayjs.Dayjs;
  } | null>(null);
  const [showAddModal, setShowAddModal] = useState<{
    crewId?: string;
    aircraftId?: string;
  } | null>(null);
  const [addForm, setAddForm] = useState({
    type: 'flight' as ScheduleType,
    title: '',
    startTime: '',
    endTime: '',
    crewId: '',
    location: '',
  });
  const [conflictsCache, setConflictsCache] = useState<Record<string, ScheduleConflict[]>>({});
  const [showConfirmModal, setShowConfirmModal] = useState<{
    scheduleId: string;
    suggestedStart: string;
    suggestedEnd: string;
  } | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [nowLinePosition, setNowLinePosition] = useState(0);

  const endDate = startDate.add(daysToShow, 'day');

  // Update current time line
  useEffect(() => {
    const update = () => {
      const now = dayjs();
      const diffMinutes = now.diff(startDate, 'minute', true);
      setNowLinePosition((diffMinutes / 60) * HOUR_WIDTH);
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [startDate]);

  const filteredCrews = useMemo(() => {
    if (filterRole === 'all') return crews;
    return crews.filter(c => c.role === filterRole);
  }, [crews, filterRole]);

  const totalWidth = daysToShow * DAY_WIDTH;
  const visibleCrews = viewMode === 'crew' ? filteredCrews : [];
  const visibleAircrafts = viewMode === 'aircraft' ? aircrafts : [];

  const getScheduleConflicts = useCallback((schedule: CrewSchedule, startTime?: string, endTime?: string): ScheduleConflict[] => {
    const crewAllSchedules = crewSchedules.filter(s => s.crewId === schedule.crewId);
    const checkStart = startTime || schedule.startTime;
    const checkEnd = endTime || schedule.endTime;
    return checkCrewScheduleConflicts(crewAllSchedules, checkStart, checkEnd, schedule.id);
  }, [crewSchedules]);

  const handleSuggestReschedule = useCallback((scheduleId: string) => {
    const suggestion = suggestReschedule(scheduleId);
    if (suggestion) {
      setShowConfirmModal({
        scheduleId,
        suggestedStart: suggestion.startTime,
        suggestedEnd: suggestion.endTime,
      });
      setPreviewSchedule({
        scheduleId,
        startTime: suggestion.startTime,
        endTime: suggestion.endTime,
      });
    }
  }, [suggestReschedule, setPreviewSchedule]);

  const handleConfirmReschedule = useCallback(() => {
    confirmPreviewSchedule();
    setShowConfirmModal(null);
    setConflictsCache({});
  }, [confirmPreviewSchedule]);

  const handleCancelReschedule = useCallback(() => {
    setPreviewSchedule(null);
    setShowConfirmModal(null);
  }, [setPreviewSchedule]);

  function handleMouseDown(e: React.MouseEvent, schedule: CrewSchedule) {
    if (viewMode !== 'crew') return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setPreviewSchedule(null);
    setConflictsCache({});
    setDragging({
      id: schedule.id,
      offsetX: e.clientX - rect.left,
      startX: e.clientX,
      originalStart: dayjs(schedule.startTime),
      originalEnd: dayjs(schedule.endTime),
    });
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!dragging) return;
    const deltaX = e.clientX - dragging.startX;
    const deltaHours = deltaX / HOUR_WIDTH;
    const newStart = dragging.originalStart.add(deltaHours, 'hour');
    const newEnd = dragging.originalEnd.add(deltaHours, 'hour');
    const schedule = crewSchedules.find(s => s.id === dragging.id);
    if (schedule) {
      const newStartTimeStr = newStart.format('YYYY-MM-DD HH:mm:ss');
      const newEndTimeStr = newEnd.format('YYYY-MM-DD HH:mm:ss');
      schedule.startTime = newStartTimeStr;
      schedule.endTime = newEndTimeStr;
      const conflicts = getScheduleConflicts(schedule, newStartTimeStr, newEndTimeStr);
      setConflictsCache(prev => ({ ...prev, [schedule.id]: conflicts }));
    }
  }

  function handleMouseUp() {
    if (!dragging) return;
    const schedule = crewSchedules.find(s => s.id === dragging.id);
    if (schedule) {
      const conflicts = getScheduleConflicts(schedule);
      if (conflicts.length === 0) {
        updateCrewSchedule(schedule.id, schedule.startTime, schedule.endTime);
        setConflictsCache({});
      }
    }
    setDragging(null);
  }

  function handleAddSubmit() {
    if (!addForm.startTime || !addForm.endTime) return;
    if (addForm.crewId && viewMode === 'crew') {
      createCrewSchedule({
        crewId: addForm.crewId,
        type: addForm.type,
        title: addForm.title || TYPE_CONFIG[addForm.type].label,
        startTime: dayjs(addForm.startTime).format('YYYY-MM-DD HH:mm:ss'),
        endTime: dayjs(addForm.endTime).format('YYYY-MM-DD HH:mm:ss'),
        location: addForm.location,
      });
    }
    setShowAddModal(null);
    setAddForm({ type: 'flight', title: '', startTime: '', endTime: '', crewId: '', location: '' });
  }

  return (
    <div
      className="flex flex-col h-[calc(100vh-10rem)] min-h-[700px] gap-6"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 shrink-0">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <CalendarClock className="w-6 h-6 text-success-light" />
            <h1 className="page-title">排班时间轴看板</h1>
          </div>
          <p className="text-sm text-titanium-400">
            拖拽调整机组排班 · 自动检测时间冲突 · 飞机检修周期实时标注
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode Toggle */}
          <div className="flex p-1 rounded-xl bg-night-800/60 border border-night-700/50">
            <button
              onClick={() => setViewMode('crew')}
              className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
                viewMode === 'crew' ? 'bg-aviation/25 text-aviation-light shadow' : 'text-titanium-400 hover:text-titanium-200'
              }`}
            >
              <Users className="w-4 h-4" />
              机组视图
            </button>
            <button
              onClick={() => setViewMode('aircraft')}
              className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all ${
                viewMode === 'aircraft' ? 'bg-gold/25 text-gold-light shadow' : 'text-titanium-400 hover:text-titanium-200'
              }`}
            >
              <Plane className="w-4 h-4" />
              机队视图
            </button>
          </div>

          {/* Role Filter */}
          {viewMode === 'crew' && (
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-titanium-400" />
              <select
                className="select-field w-36 py-2 text-sm"
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
              >
                <option value="all">全部角色</option>
                <option value="pilot">机长</option>
                <option value="copilot">副驾驶</option>
                <option value="attendant">空乘</option>
                <option value="engineer">工程师</option>
              </select>
            </div>
          )}

          {/* Date Navigation */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-night-800/60 border border-night-700/50">
            <button
              onClick={() => setStartDate(d => d.subtract(1, 'day'))}
              className="p-2 rounded-lg text-titanium-400 hover:text-white hover:bg-night-700/50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setStartDate(dayjs().startOf('day').subtract(1, 'day'))}
              className="px-3 py-1.5 rounded-lg text-sm font-medium text-white"
            >
              {startDate.format('MMM D')} - {endDate.subtract(1, 'day').format('MMM D, YYYY')}
            </button>
            <button
              onClick={() => setStartDate(d => d.add(1, 'day'))}
              className="p-2 rounded-lg text-titanium-400 hover:text-white hover:bg-night-700/50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Days to Show */}
          <div className="flex p-1 rounded-xl bg-night-800/60 border border-night-700/50">
            {[3, 7, 14].map(d => (
              <button
                key={d}
                onClick={() => setDaysToShow(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  daysToShow === d ? 'bg-success/25 text-success-light' : 'text-titanium-400 hover:text-titanium-200'
                }`}
              >
                {d}天
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              if (viewMode === 'crew' && filteredCrews.length > 0) {
                setShowAddModal({ crewId: filteredCrews[0].id });
                setAddForm(f => ({ ...f, crewId: filteredCrews[0].id }));
              }
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            新增排班
          </button>
        </div>
      </div>

      {/* Timeline */}
      <div className="glass-card p-0 overflow-hidden flex-1 flex flex-col min-h-0">
        {/* Legend */}
        <div className="px-5 py-3 border-b border-night-700/50 flex flex-wrap items-center gap-4 bg-night-850/80">
          {Object.entries(TYPE_CONFIG).map(([type, cfg]) => (
            <div key={type} className="flex items-center gap-2 text-xs">
              <div className={`w-4 h-4 rounded ${cfg.bg} ${cfg.border} border`} />
              <span className="text-titanium-300">{cfg.label}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 text-xs ml-auto">
            <div className="relative w-8 h-4 rounded maintenance-stripes bg-danger/10 border border-danger/30" />
            <span className="text-titanium-300">飞机检修期</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <div className="w-0.5 h-4 bg-danger animate-pulse" />
            <span className="text-titanium-300">当前时间</span>
          </div>
        </div>

        {/* Gantt Chart Area */}
        <div className="flex-1 flex flex-col overflow-hidden min-h-0">
          <div className="flex-1 overflow-hidden flex min-h-0">
            {/* Left Panel */}
            <div
              className="shrink-0 border-r border-night-700/60 bg-night-850/50 flex flex-col z-10"
              style={{ width: LEFT_PANEL_WIDTH }}
            >
              {/* Day header spacer */}
              <div
                className="shrink-0 border-b border-night-700/60 bg-night-900/60 backdrop-blur-sm"
                style={{ height: HEADER_HEIGHT }}
              />
              {/* Row Headers */}
              <div className="flex-1 overflow-y-auto scrollbar-thin">
                {viewMode === 'crew'
                  ? visibleCrews.map(crew => (
                      <CrewRowHeader
                        key={crew.id}
                        crew={crew}
                        onAdd={() => {
                          setShowAddModal({ crewId: crew.id });
                          setAddForm(f => ({ ...f, crewId: crew.id }));
                        }}
                      />
                    ))
                  : visibleAircrafts.map(aircraft => (
                      <AircraftRowHeader
                        key={aircraft.id}
                        aircraft={aircraft}
                        maintenances={maintenances.filter(m => m.aircraftId === aircraft.id)}
                      />
                    ))}
              </div>
            </div>

            {/* Scrollable Timeline */}
            <div
              className="flex-1 overflow-auto scrollbar-thin relative"
              ref={scrollRef}
            >
              <div style={{ width: totalWidth, minWidth: '100%' }}>
                {/* Header */}
                <div
                  className="sticky top-0 z-20 bg-night-900/80 backdrop-blur-sm border-b border-night-700/60"
                  style={{ height: HEADER_HEIGHT }}
                >
                  <div className="flex">
                    {Array.from({ length: daysToShow }).map((_, i) => {
                      const date = startDate.add(i, 'day');
                      const isToday = date.isSame(dayjs(), 'day');
                      return (
                        <div
                          key={i}
                          className="shrink-0 relative border-r border-night-700/40 last:border-r-0"
                          style={{ width: DAY_WIDTH }}
                        >
                          <div
                            className={`px-3 py-2 text-center ${
                              isToday ? 'bg-aviation/15' : ''
                            }`}
                          >
                            <p className={`text-xs font-bold ${
                              isToday ? 'text-aviation-light' : 'text-titanium-300'
                            }`}>
                              {date.format('dddd')}
                            </p>
                            <p className={`font-display text-lg font-bold ${
                              isToday ? 'text-white' : 'text-titanium-200'
                            }`}>
                              {date.format('MMM D')}
                            </p>
                          </div>
                          <div className="flex absolute bottom-0 left-0 right-0 border-t border-night-700/30">
                            {Array.from({ length: HOURS_PER_DAY }).map((_, h) => (
                              <div
                                key={h}
                                className={`shrink-0 text-center py-1 border-r border-night-700/20 last:border-r-0 ${
                                  h >= 8 && h <= 18 ? 'text-titanium-400' : 'text-titanium-600'
                                }`}
                                style={{ width: HOUR_WIDTH }}
                              >
                                {h % 3 === 0 ? (
                                  <span className="text-[10px] font-mono">{String(h).padStart(2, '0')}</span>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Rows */}
                <div className="relative">
                  {/* Current time indicator */}
                  {nowLinePosition > 0 && nowLinePosition < totalWidth && (
                    <div
                      className="absolute top-0 bottom-0 z-30 pointer-events-none"
                      style={{
                        left: nowLinePosition,
                      }}
                    >
                      <div className="w-0.5 h-full bg-danger shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
                      <div className="absolute -top-0.5 -left-2 bg-danger text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-glow-red">
                        {dayjs().format('HH:mm')}
                      </div>
                    </div>
                  )}

                  {viewMode === 'crew' ? (
                    visibleCrews.map((crew, rowIdx) => {
                      const schedules = crewSchedules
                        .filter(s => s.crewId === crew.id)
                        .filter(s => {
                          const sStart = dayjs(s.startTime);
                          const sEnd = dayjs(s.endTime);
                          return sEnd.isAfter(startDate) && sStart.isBefore(endDate);
                        });
                      return (
                        <TimelineRow
                          key={crew.id}
                          rowIndex={rowIdx}
                          schedules={schedules}
                          startDate={startDate}
                          totalWidth={totalWidth}
                          daysToShow={daysToShow}
                          onMouseDown={handleMouseDown}
                          onDelete={(id) => deleteCrewSchedule(id)}
                          airports={airports}
                          flights={flights}
                          conflictsCache={conflictsCache}
                          getScheduleConflicts={getScheduleConflicts}
                          onSuggestReschedule={handleSuggestReschedule}
                          previewSchedule={previewSchedule}
                        />
                      );
                    })
                  ) : (
                    visibleAircrafts.map((aircraft, rowIdx) => {
                      const aircraftMaintenances = maintenances.filter(
                        m => m.aircraftId === aircraft.id
                      ).filter(m => {
                        const sStart = dayjs(m.startDate);
                        const sEnd = dayjs(m.endDate);
                        return sEnd.isAfter(startDate) && sStart.isBefore(endDate);
                      });
                      const aircraftFlights = flights.filter(f => f.aircraftId === aircraft.id)
                        .filter(f => {
                          const sStart = dayjs(f.departureTime);
                          const sEnd = dayjs(f.arrivalTime);
                          return sEnd.isAfter(startDate) && sStart.isBefore(endDate);
                        });
                      return (
                        <AircraftTimelineRow
                          key={aircraft.id}
                          rowIndex={rowIdx}
                          maintenances={aircraftMaintenances}
                          flights={aircraftFlights}
                          startDate={startDate}
                          totalWidth={totalWidth}
                          daysToShow={daysToShow}
                          airports={airports}
                          crews={crews}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowAddModal(null)} />
          <div className="relative w-full max-w-md glass-card p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-success-light" />
                新增排班项
              </h3>
              <button onClick={() => setShowAddModal(null)} className="text-titanium-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-titanium-400 mb-1.5 block">排班类型</label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(TYPE_CONFIG).map(([type, cfg]) => (
                    <button
                      key={type}
                      onClick={() => setAddForm(f => ({ ...f, type: type as ScheduleType }))}
                      className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1 transition-all ${
                        addForm.type === type
                          ? `${cfg.border} ${cfg.bg} ${cfg.text}`
                          : 'border-night-600 text-titanium-300 hover:border-night-500'
                      }`}
                    >
                      <cfg.icon className="w-4 h-4" />
                      {cfg.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-titanium-400 mb-1.5 block">排班标题</label>
                <input
                  className="input-field"
                  placeholder={TYPE_CONFIG[addForm.type].label + '（可选）'}
                  value={addForm.title}
                  onChange={(e) => setAddForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-titanium-400 mb-1.5 block">开始时间 *</label>
                  <input
                    type="datetime-local"
                    className="input-field text-sm"
                    value={addForm.startTime}
                    onChange={(e) => setAddForm(f => ({ ...f, startTime: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-titanium-400 mb-1.5 block">结束时间 *</label>
                  <input
                    type="datetime-local"
                    className="input-field text-sm"
                    value={addForm.endTime}
                    onChange={(e) => setAddForm(f => ({ ...f, endTime: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-titanium-400 mb-1.5 block">地点 (可选)</label>
                <input
                  className="input-field"
                  placeholder="如：伦敦希思罗机场"
                  value={addForm.location}
                  onChange={(e) => setAddForm(f => ({ ...f, location: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowAddModal(null)} className="btn-secondary flex-1">取消</button>
              <button
                onClick={handleAddSubmit}
                disabled={!addForm.startTime || !addForm.endTime}
                className="btn-success flex-1 disabled:opacity-40"
              >
                创建排班
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Confirm Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={handleCancelReschedule} />
          <div className="relative w-full max-w-md glass-card p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-warning-light" />
                建议改期
              </h3>
              <button onClick={handleCancelReschedule} className="text-titanium-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-warning/10 border border-warning/30">
                <p className="text-sm text-titanium-200 mb-3">
                  系统已为您找到最近的无冲突空档，是否将任务调整至以下时间？
                </p>
                <div className="flex items-center justify-center gap-3">
                  <div className="text-center">
                    <p className="text-[10px] text-titanium-400 uppercase tracking-wider mb-1">原时间</p>
                    <p className="font-mono text-sm text-danger-light line-through">
                      {dayjs(crewSchedules.find(s => s.id === showConfirmModal.scheduleId)?.startTime).format('MM/DD HH:mm')}
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-gold-light" />
                  <div className="text-center">
                    <p className="text-[10px] text-titanium-400 uppercase tracking-wider mb-1">建议时间</p>
                    <p className="font-mono text-sm text-success-light font-bold">
                      {dayjs(showConfirmModal.suggestedStart).format('MM/DD HH:mm')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-xs text-titanium-400">
                <p className="flex items-center gap-1.5 mb-1">
                  <Info className="w-3.5 h-3.5" />
                  改期后将自动清除所有冲突，时间轴上虚线框为预览位置
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button onClick={handleCancelReschedule} className="btn-secondary flex-1">取消</button>
              <button
                onClick={handleConfirmReschedule}
                className="btn-success flex-1 flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                确认改期
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CrewRowHeader({ crew, onAdd }: { crew: any; onAdd: () => void }) {
  const roleMap: Record<string, { label: string; color: string; short: string }> = {
    pilot: { label: '机长', color: 'text-aviation-light bg-aviation/20', short: 'CPT' },
    copilot: { label: '副驾驶', color: 'text-gold-light bg-gold/20', short: 'F/O' },
    attendant: { label: '空乘', color: 'text-success-light bg-success/20', short: 'CC' },
    engineer: { label: '工程师', color: 'text-warning-light bg-warning/20', short: 'ENG' },
  };
  const role = roleMap[crew.role] || roleMap.attendant;
  const statusMap: Record<string, string> = {
    on_duty: 'bg-success',
    resting: 'bg-night-600',
    flying: 'bg-aviation animate-pulse',
    leave: 'bg-titanium-500',
  };

  return (
    <div
      className="group relative flex items-center gap-3 px-4 border-b border-night-700/30 hover:bg-night-700/30 transition-colors"
      style={{ height: ROW_HEIGHT }}
    >
      <div className="relative">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-night-600 to-night-700 border border-night-600 flex items-center justify-center shrink-0 overflow-hidden">
          <User className="w-5 h-5 text-titanium-300" />
        </div>
        <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ${statusMap[crew.status] || 'bg-titanium-500'} border-2 border-night-850`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${role.color}`}>{role.short}</span>
          <p className="font-semibold text-white text-sm truncate">{crew.name}</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-titanium-400 mt-0.5">
          <Clock className="w-3 h-3" />
          <span>{crew.totalFlightHours.toLocaleString()}h</span>
          {crew.consecutiveFlightHours > 0 && (
            <span className={crew.consecutiveFlightHours >= 6 ? 'text-warning-light' : ''}>
              · 连续{crew.consecutiveFlightHours.toFixed(1)}h
            </span>
          )}
        </div>
      </div>
      <button
        onClick={onAdd}
        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-aviation/20 text-aviation-light hover:bg-aviation/30 transition-all"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}

function AircraftRowHeader({
  aircraft,
  maintenances,
}: {
  aircraft: Aircraft;
  maintenances: Maintenance[];
}) {
  const hasActiveMaintenance = maintenances.some(m => m.status === 'in_progress');
  const hasUpcomingMaintenance = maintenances.some(
    m => m.status === 'scheduled' && dayjs(m.startDate).diff(dayjs(), 'day') <= 14
  );

  return (
    <div
      className={`relative flex items-center gap-3 px-4 border-b border-night-700/30 transition-colors ${
        hasActiveMaintenance ? 'bg-danger/5' : 'hover:bg-night-700/30'
      }`}
      style={{ height: ROW_HEIGHT }}
    >
      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
        hasActiveMaintenance
          ? 'bg-danger/20 border-danger/40'
          : hasUpcomingMaintenance
          ? 'bg-warning/20 border-warning/40'
          : 'bg-gradient-to-br from-night-600 to-night-700 border-night-600'
      }`}>
        <Plane className={`w-5 h-5 ${
          hasActiveMaintenance ? 'text-danger-light'
          : hasUpcomingMaintenance ? 'text-warning-light'
          : 'text-gold-light'
        }`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-white text-sm">{aircraft.tailNumber}</span>
          {hasActiveMaintenance && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-danger/20 text-danger-light flex items-center gap-1">
              <Wrench className="w-2.5 h-2.5" /> 维修
            </span>
          )}
          {hasUpcomingMaintenance && !hasActiveMaintenance && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-warning/20 text-warning-light flex items-center gap-1">
              <AlertTriangle className="w-2.5 h-2.5" /> 待检
            </span>
          )}
        </div>
        <p className="text-[11px] text-titanium-400 mt-0.5 truncate">
          {aircraft.model} · {aircraft.flightHours.toLocaleString()}h
        </p>
      </div>
    </div>
  );
}

function TimelineRow({
  rowIndex,
  schedules,
  startDate,
  totalWidth,
  daysToShow,
  onMouseDown,
  onDelete,
  airports,
  flights,
  conflictsCache,
  getScheduleConflicts,
  onSuggestReschedule,
  previewSchedule,
}: {
  rowIndex: number;
  schedules: CrewSchedule[];
  startDate: dayjs.Dayjs;
  totalWidth: number;
  daysToShow: number;
  onMouseDown: (e: React.MouseEvent, s: CrewSchedule) => void;
  onDelete: (id: string) => void;
  airports: any[];
  flights: any[];
  conflictsCache: Record<string, ScheduleConflict[]>;
  getScheduleConflicts: (s: CrewSchedule) => ScheduleConflict[];
  onSuggestReschedule: (scheduleId: string) => void;
  previewSchedule: { scheduleId: string; startTime: string; endTime: string } | null;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState<string | null>(null);
  const rowBg = rowIndex % 2 === 0 ? 'bg-night-900/20' : 'bg-transparent';

  return (
    <div
      className={`relative border-b border-night-700/20 ${rowBg} hover:bg-night-800/20 transition-colors`}
      style={{ height: ROW_HEIGHT, width: totalWidth }}
    >
      {/* Grid lines */}
      {Array.from({ length: daysToShow - 1 }).map((_, i) => (
        <div
          key={`day-${i}`}
          className="absolute top-0 bottom-0 w-px bg-night-700/30"
          style={{ left: (i + 1) * DAY_WIDTH }}
        />
      ))}
      {Array.from({ length: daysToShow * HOURS_PER_DAY }).map((_, i) => (
        i % 6 === 0 && (
          <div
            key={`h-${i}`}
            className="absolute top-0 bottom-0 w-px bg-night-700/15"
            style={{ left: i * HOUR_WIDTH }}
          />
        )
      ))}

      {/* Schedule blocks */}
      {schedules.map(schedule => {
        const cfg = TYPE_CONFIG[schedule.type] || TYPE_CONFIG.flight;
        const left = getScheduleLeft(schedule, startDate);
        const width = getScheduleWidth(schedule);
        const clippedLeft = Math.max(0, left);
        const clippedWidth = left < 0 ? width + left : width;
        const isHovered = hovered === schedule.id;
        const isPreview = previewSchedule?.scheduleId === schedule.id;

        const conflicts = conflictsCache[schedule.id] || getScheduleConflicts(schedule);
        const hasConflict = conflicts.length > 0;

        let displayLeft = clippedLeft;
        let displayWidth = clippedWidth;
        if (isPreview && previewSchedule) {
          const previewSched = { ...schedule, startTime: previewSchedule.startTime, endTime: previewSchedule.endTime };
          displayLeft = getScheduleLeft(previewSched, startDate);
          displayWidth = getScheduleWidth(previewSched);
          displayLeft = Math.max(0, displayLeft);
          displayWidth = left < 0 ? displayWidth + displayLeft : displayWidth;
        }

        const conflictTypeLabels: Record<string, string> = {
          overlap: '时间重叠',
          consecutive_hours: '连续超时',
          insufficient_rest: '休息不足',
        };

        return (
          <Fragment key={schedule.id}>
            <div
              onMouseDown={(e) => onMouseDown(e, schedule)}
              onMouseEnter={() => {
                setHovered(schedule.id);
                setShowTooltip(schedule.id);
              }}
              onMouseLeave={() => {
                setHovered(null);
                setShowTooltip(null);
              }}
              className={`timeline-block ${cfg.bg} ${cfg.text} ${cfg.border} flex items-center gap-2 px-2.5 py-1 overflow-hidden group transition-all duration-150 ${
                hasConflict ? 'ring-2 ring-danger ring-offset-1 ring-offset-night-900 !bg-danger/40 !border-danger' : ''
              } ${isPreview ? 'opacity-50 border-dashed' : ''}`}
              style={{
                left: displayLeft,
                width: displayWidth,
                top: 8,
                height: ROW_HEIGHT - 16,
                zIndex: isHovered ? 20 : 10,
              }}
            >
              <GripVertical className={`w-3 h-3 shrink-0 opacity-60 ${isHovered ? 'opacity-100' : ''}`} />
              <cfg.icon className="w-3.5 h-3.5 shrink-0" />
              {clippedWidth > 100 && (
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate leading-tight">
                    {schedule.title || cfg.label}
                  </p>
                  {schedule.location && clippedWidth > 150 && (
                    <p className="text-[10px] opacity-80 truncate">{schedule.location}</p>
                  )}
                  {schedule.relatedFlightId && clippedWidth > 180 && (() => {
                    const f = flights.find((fl: any) => fl.id === schedule.relatedFlightId);
                    if (!f) return null;
                    const dep = airports.find((a: any) => a.id === f.departureAirportId)?.iataCode;
                    const arr = airports.find((a: any) => a.id === f.arrivalAirportId)?.iataCode;
                    return (
                      <p className="text-[10px] opacity-80 font-mono">
                        {dep} → {arr}
                      </p>
                    );
                  })()}
                </div>
              )}
              {clippedWidth > 80 && (
                <span className="text-[10px] opacity-80 font-mono shrink-0">
                  {dayjs(schedule.startTime).format('HH:mm')}
                </span>
              )}

              {schedule.type !== 'flight' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(schedule.id);
                  }}
                  className={`absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 hover:bg-black/50 ${
                    isHovered ? 'opacity-100' : ''
                  }`}
                  style={{ display: isHovered ? 'flex' : 'none' }}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}

              {hasConflict && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      onSuggestReschedule(schedule.id);
                    }}
                    className="absolute left-1/2 -translate-x-1/2 -bottom-5 px-2 py-0.5 bg-warning text-night-900 text-[9px] font-bold rounded shadow-lg flex items-center gap-1 whitespace-nowrap z-30"
                    style={{ display: isHovered ? 'flex' : 'none' }}
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    建议改期
                  </button>
                  <div className="absolute -top-1 -right-1 w-4 h-4 bg-danger rounded-full flex items-center justify-center border border-night-900 shadow-glow-red">
                    <AlertTriangle className="w-2.5 h-2.5 text-white" />
                  </div>
                </>
              )}
            </div>

            {showTooltip === schedule.id && hasConflict && (
              <div
                className="absolute z-50 bg-night-900 border border-danger/50 rounded-lg p-3 shadow-2xl min-w-64 pointer-events-none"
                style={{
                  left: Math.min(displayLeft + displayWidth / 2, totalWidth - 280),
                  top: ROW_HEIGHT,
                }}
              >
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-night-700">
                  <AlertTriangle className="w-4 h-4 text-danger-light" />
                  <span className="text-sm font-bold text-danger-light">检测到 {conflicts.length} 个冲突</span>
                </div>
                <div className="space-y-2">
                  {conflicts.map((conflict, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-danger/20 text-danger-light shrink-0">
                        {conflictTypeLabels[conflict.type]}
                      </span>
                      <p className="text-xs text-titanium-200 flex-1">{conflict.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

function AircraftTimelineRow({
  rowIndex,
  maintenances,
  flights,
  startDate,
  totalWidth,
  daysToShow,
  airports,
  crews,
}: {
  rowIndex: number;
  maintenances: Maintenance[];
  flights: any[];
  startDate: dayjs.Dayjs;
  totalWidth: number;
  daysToShow: number;
  airports: any[];
  crews: any[];
}) {
  const rowBg = rowIndex % 2 === 0 ? 'bg-night-900/20' : 'bg-transparent';
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div
      className={`relative border-b border-night-700/20 ${rowBg} hover:bg-night-800/20`}
      style={{ height: ROW_HEIGHT, width: totalWidth }}
    >
      {/* Grid lines */}
      {Array.from({ length: daysToShow - 1 }).map((_, i) => (
        <div
          key={`day-${i}`}
          className="absolute top-0 bottom-0 w-px bg-night-700/30"
          style={{ left: (i + 1) * DAY_WIDTH }}
        />
      ))}

      {/* Flights */}
      {flights.map(flight => {
        const sched: any = {
          startTime: flight.departureTime,
          endTime: flight.arrivalTime,
        };
        const left = getScheduleLeft(sched, startDate);
        const width = getScheduleWidth(sched);
        const dep = airports.find((a: any) => a.id === flight.departureAirportId)?.iataCode;
        const arr = airports.find((a: any) => a.id === flight.arrivalAirportId)?.iataCode;
        const isHovered = hovered === flight.id;

        return (
          <div
            key={flight.id}
            onMouseEnter={() => setHovered(flight.id)}
            onMouseLeave={() => setHovered(null)}
            className={`timeline-block bg-aviation text-white border-aviation-light flex items-center gap-2 px-2.5 py-1 overflow-hidden ${
              flight.status === 'enroute' ? 'shadow-glow-blue' : ''
            }`}
            style={{
              left: Math.max(0, left),
              width: left < 0 ? width + left : width,
              top: 4,
              height: (ROW_HEIGHT - 16) / 2 - 2,
              zIndex: isHovered ? 20 : 10,
            }}
          >
            <Plane className="w-3.5 h-3.5 shrink-0" />
            {width > 100 && (
              <span className="text-[11px] font-bold font-mono truncate">
                {flight.flightNumber}
              </span>
            )}
            {width > 160 && (
              <span className="text-[10px] opacity-80 font-mono">
                {dep}→{arr}
              </span>
            )}
          </div>
        );
      })}

      {/* Maintenance - Red striped, takes full row height */}
      {maintenances.map(maint => {
        const left = getScheduleLeft(maint, startDate);
        const width = getScheduleWidth(maint);
        const isInProgress = maint.status === 'in_progress';
        const isHovered = hovered === maint.id;

        return (
          <div
            key={maint.id}
            onMouseEnter={() => setHovered(maint.id)}
            onMouseLeave={() => setHovered(null)}
            className="absolute maintenance-stripes bg-danger/25 border-2 border-danger-light rounded-lg flex items-center gap-2 px-3 overflow-hidden"
            style={{
              left: Math.max(0, left),
              width: left < 0 ? width + left : width,
              top: flights.length > 0 ? (ROW_HEIGHT - 16) / 2 : 4,
              height: flights.length > 0 ? (ROW_HEIGHT - 16) / 2 - 2 : ROW_HEIGHT - 16,
              zIndex: isHovered ? 20 : 10,
            }}
          >
            <div className={`absolute inset-0 ${isInProgress ? 'bg-danger/30' : 'bg-warning/15'}`} />
            <div className="relative flex items-center gap-2 w-full z-10">
              <Wrench className={`w-4 h-4 shrink-0 ${isInProgress ? 'text-danger-light' : 'text-warning-light'}`} />
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-bold truncate ${isInProgress ? 'text-white' : 'text-warning-light'}`}>
                  {isInProgress ? '维修进行中' : '计划检修'}: {maint.type.replace('_', ' ').toUpperCase()}
                </p>
                {width > 150 && (
                  <p className="text-[10px] opacity-80 truncate">
                    {maint.description.slice(0, 40)}...
                  </p>
                )}
              </div>
              {width > 100 && (
                <span className="text-[10px] font-mono opacity-80 whitespace-nowrap">
                  {dayjs(maint.startDate).format('MM/DD')} - {dayjs(maint.endDate).format('MM/DD')}
                </span>
              )}
              {isInProgress && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-danger rounded-full flex items-center justify-center border border-night-900 shadow-glow-red">
                  <span className="text-[8px] font-bold text-white">!</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
