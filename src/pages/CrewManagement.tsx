import { useState } from 'react';
import {
  Users,
  Search,
  Filter,
  User,
  UserCheck,
  UserX,
  Calendar,
  Clock,
  Plane,
  AlertTriangle,
  CheckCircle2,
  Eye,
  XCircle,
  Bed,
  Award,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import dayjs from 'dayjs';

export default function CrewManagement() {
  const { crews, flights, crewSchedules, airports } = useAppStore();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [selectedCrew, setSelectedCrew] = useState<string | null>(null);

  const roles = [
    { key: 'all', label: '全部', count: crews.length },
    { key: 'pilot', label: '机长', count: crews.filter(c => c.role === 'pilot').length },
    { key: 'copilot', label: '副驾驶', count: crews.filter(c => c.role === 'copilot').length },
    { key: 'attendant', label: '空乘', count: crews.filter(c => c.role === 'attendant').length },
    { key: 'engineer', label: '工程师', count: crews.filter(c => c.role === 'engineer').length },
  ];

  const filtered = crews.filter(c => {
    if (roleFilter !== 'all' && c.role !== roleFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.licenseNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selected = selectedCrew ? crews.find(c => c.id === selectedCrew) : null;
  const selectedSchedule = selected ? crewSchedules.filter(s => s.crewId === selected.id)
    .sort((a, b) => dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf()) : [];
  const selectedFlights = selected ? flights.filter(f => f.crewIds.includes(selected.id)) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <Users className="w-6 h-6 text-aviation-light" />
            <h1 className="page-title">机组人员管理</h1>
          </div>
          <p className="text-sm text-titanium-400">
            共 {crews.length} 名机组人员 · {crews.filter(c => c.status === 'on_duty' || c.status === 'flying').length} 人在岗
          </p>
        </div>
      </div>

      {/* Role Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {roles.map(r => (
          <button
            key={r.key}
            onClick={() => setRoleFilter(r.key)}
            className={`p-4 rounded-xl text-left transition-all ${
              roleFilter === r.key
                ? 'bg-aviation/15 border-2 border-aviation/50 shadow-glow-blue'
                : 'glass-card glass-card-hover border-2 border-transparent'
            }`}
          >
            <p className="text-3xl font-display font-bold text-white">{r.count}</p>
            <p className="text-xs text-titanium-400 mt-1">{r.label}</p>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="glass-card p-4 flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-400" />
          <input
            placeholder="搜索姓名、执照编号..."
            className="input-field pl-11"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-titanium-400">
          <Filter className="w-4 h-4" />
          <span>资质筛选 · 基地筛选</span>
        </div>
        <button className="btn-primary flex items-center gap-2 justify-center">
          <UserCheck className="w-4 h-4" />
          新增机组
        </button>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Crew Grid */}
        <div className={`xl:col-span-2 ${selected ? 'hidden xl:block' : ''}`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map(crew => (
              <CrewCard
                key={crew.id}
                crew={crew}
                baseAirport={airports.find(a => a.id === crew.baseAirportId)}
                onClick={() => setSelectedCrew(crew.id)}
                isSelected={selectedCrew === crew.id}
                flights={flights.filter(f => f.crewIds.includes(crew.id))}
              />
            ))}
            {filtered.length === 0 && (
              <div className="col-span-2 glass-card p-12 text-center">
                <Users className="w-16 h-16 text-titanium-500/30 mx-auto mb-4" />
                <p className="text-titanium-400">未找到匹配的机组人员</p>
              </div>
            )}
          </div>
        </div>

        {/* Detail Panel */}
        <div className={`glass-card p-0 overflow-hidden flex flex-col ${!selected ? 'hidden xl:flex' : ''}`}>
          {!selected ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
              <Users className="w-20 h-20 text-titanium-500/20 mb-4" />
              <h3 className="font-display text-xl font-bold text-white mb-2">选择人员查看详情</h3>
              <p className="text-titanium-400 text-sm">
                点击左侧任意机组人员，查看其资质信息、排班记录与飞行历史
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="relative p-6 pb-10 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-aviation/20 via-transparent to-gold/10" />
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-aviation/20 blur-3xl" />
                <div className="relative">
                  <button
                    onClick={() => setSelectedCrew(null)}
                    className="xl:hidden absolute top-0 right-0 text-titanium-400 hover:text-white"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                  <div className="flex items-start gap-4">
                    <div className="relative">
                      <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-aviation via-aviation-dark to-night-800 border-2 border-aviation/40 flex items-center justify-center shadow-glow-blue">
                        <User className="w-10 h-10 text-white" strokeWidth={1.5} />
                      </div>
                      <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-night-850 flex items-center justify-center ${
                        selected.status === 'flying' ? 'bg-aviation animate-pulse' :
                        selected.status === 'on_duty' ? 'bg-success' :
                        selected.status === 'resting' ? 'bg-night-600' :
                        'bg-titanium-500'
                      }`}>
                        {selected.status === 'flying' ? (
                          <Plane className="w-3 h-3 text-white" />
                        ) : selected.status === 'on_duty' ? (
                          <UserCheck className="w-3 h-3 text-white" />
                        ) : selected.status === 'resting' ? (
                          <Bed className="w-3 h-3 text-white" />
                        ) : (
                          <UserX className="w-3 h-3 text-white" />
                        )}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="font-display text-2xl font-bold text-white">{selected.name}</h2>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <RoleBadge role={selected.role} />
                        <StatusBadge status={selected.status} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-5 -mt-4">
                {/* License Info */}
                <div className="p-4 rounded-xl bg-night-800/60 border border-night-700/50">
                  <h4 className="text-[11px] text-titanium-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Award className="w-3.5 h-3.5" />
                    资质信息
                  </h4>
                  <div className="space-y-3">
                    <InfoRow label="执照编号" value={<span className="font-mono text-white">{selected.licenseNumber}</span>} />
                    <InfoRow
                      label="有效期至"
                      value={
                        <span className={dayjs(selected.licenseExpiry).diff(dayjs(), 'month') <= 6 ? 'text-warning-light' : 'text-success-light'}>
                          {dayjs(selected.licenseExpiry).format('YYYY-MM-DD')}
                        </span>
                      }
                    />
                    <InfoRow label="基地机场" value={
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-titanium-400" />
                        <span className="font-mono text-titanium-200">{airports.find(a => a.id === selected.baseAirportId)?.iataCode}</span>
                        <span className="text-titanium-500">· {airports.find(a => a.id === selected.baseAirportId)?.city}</span>
                      </span>
                    } />
                  </div>
                </div>

                {/* Flight Hours */}
                <div className="grid grid-cols-2 gap-3">
                  <StatCard icon={Clock} label="总飞行时数" value={selected.totalFlightHours.toLocaleString()} unit="h" accent="aviation" />
                  <StatCard
                    icon={AlertTriangle}
                    label="连续飞行"
                    value={selected.consecutiveFlightHours.toFixed(1)}
                    unit="h"
                    accent={selected.consecutiveFlightHours >= 6 ? 'danger' : 'warning'}
                    warning={selected.consecutiveFlightHours >= 6}
                  />
                </div>

                {/* Rest Status */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-success/10 to-transparent border border-success/20">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold text-success-light flex items-center gap-2">
                      <Bed className="w-4 h-4" />
                      休息状态监控
                    </h4>
                    <span className="text-xs font-mono text-success-light">
                      {selected.restHoursRemaining > 0 ? `还需 ${selected.restHoursRemaining}h` : '已充足'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2.5 rounded-full bg-night-900 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          selected.restHoursRemaining <= 2 ? 'bg-gradient-to-r from-danger to-warning' : 'bg-gradient-to-r from-success to-aviation'
                        }`}
                        style={{ width: `${Math.max(5, 100 - (selected.restHoursRemaining / 10) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-titanium-500 whitespace-nowrap">
                      上次: {dayjs(selected.lastRestStart).format('MM/DD HH:mm')}
                    </span>
                  </div>
                  {selected.consecutiveFlightHours >= 7 && (
                    <p className="text-xs text-danger-light mt-3 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      警告：连续飞行时长已接近 FAA 8小时上限，建议安排强制休息
                    </p>
                  )}
                </div>

                {/* Schedule */}
                <div>
                  <h4 className="text-xs font-semibold text-titanium-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5" />
                    近期排班
                  </h4>
                  <div className="space-y-2">
                    {selectedSchedule.slice(0, 5).map(s => {
                      const cfg = {
                        flight: { bg: 'bg-aviation/15 border-aviation/30', icon: Plane, text: 'text-aviation-light' },
                        rest: { bg: 'bg-success/15 border-success/30', icon: Bed, text: 'text-success-light' },
                        training: { bg: 'bg-gold/15 border-gold/30', icon: Award, text: 'text-gold-light' },
                        meeting: { bg: 'bg-night-600/50 border-night-500', icon: Users, text: 'text-titanium-200' },
                        leave: { bg: 'bg-titanium-500/20 border-titanium-500', icon: Calendar, text: 'text-titanium-300' },
                        maintenance: { bg: 'bg-danger/15 border-danger/30', icon: AlertTriangle, text: 'text-danger-light' },
                      }[s.type] || { bg: 'bg-night-700/50 border-night-600', icon: Calendar, text: 'text-titanium-200' };
                      return (
                        <div key={s.id} className={`p-3 rounded-xl border ${cfg.bg}`}>
                          <div className="flex items-start justify-between gap-3 mb-1.5">
                            <div className="flex items-center gap-2">
                              <cfg.icon className={`w-4 h-4 ${cfg.text}`} />
                              <span className={`text-xs font-semibold ${cfg.text}`}>{s.title}</span>
                            </div>
                            {s.relatedFlightId && (
                              <span className="font-mono text-[10px] text-titanium-400">
                                {flights.find(f => f.id === s.relatedFlightId)?.flightNumber}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-titanium-400">
                            <span>
                              {dayjs(s.startTime).format('MM/DD HH:mm')} - {dayjs(s.endTime).format('MM/DD HH:mm')}
                            </span>
                            {s.location && (
                              <span className="flex items-center gap-1">
                                <MapPin className="w-2.5 h-2.5" />
                                {s.location}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {selectedSchedule.length === 0 && (
                      <p className="text-xs text-center text-titanium-500 py-6">暂无排班记录</p>
                    )}
                  </div>
                </div>

                {/* Flight History */}
                <div>
                  <h4 className="text-xs font-semibold text-titanium-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Plane className="w-3.5 h-3.5" />
                    执行航班
                  </h4>
                  <div className="space-y-2">
                    {selectedFlights.slice(0, 4).map(f => {
                      const dep = airports.find(a => a.id === f.departureAirportId);
                      const arr = airports.find(a => a.id === f.arrivalAirportId);
                      return (
                        <div key={f.id} className="p-3 rounded-xl bg-night-800/40 border border-night-700/40">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-mono text-xs font-bold text-aviation-light">{f.flightNumber}</span>
                            <span className="text-[10px] text-titanium-500 font-mono">
                              {dayjs(f.departureTime).format('MM/DD')}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-white">{dep?.iataCode}</span>
                              <span className="text-gold">→</span>
                              <span className="font-mono font-bold text-white">{arr?.iataCode}</span>
                            </div>
                            <span className="font-mono text-titanium-400">{f.durationHours}h</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Contact */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-night-800/80 to-transparent border border-night-700/50">
                  <h4 className="text-[11px] text-titanium-500 uppercase tracking-wider mb-3">联系方式</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-titanium-300">
                      <Phone className="w-4 h-4 text-aviation-light" />
                      <span>保密 · 管理员可见</span>
                    </div>
                    <div className="flex items-center gap-2 text-titanium-300">
                      <Mail className="w-4 h-4 text-aviation-light" />
                      <span>保密 · 管理员可见</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function CrewCard({
  crew,
  baseAirport,
  onClick,
  isSelected,
  flights,
}: {
  crew: any;
  baseAirport?: any;
  onClick: () => void;
  isSelected: boolean;
  flights: any[];
}) {
  const roleMap: Record<string, { label: string; cls: string }> = {
    pilot: { label: '机长', cls: 'text-aviation-light bg-aviation/20' },
    copilot: { label: '副驾驶', cls: 'text-gold-light bg-gold/20' },
    attendant: { label: '空乘', cls: 'text-success-light bg-success/20' },
    engineer: { label: '工程师', cls: 'text-warning-light bg-warning/20' },
  };
  const statusMap: Record<string, { label: string; cls: string }> = {
    on_duty: { label: '在岗', cls: 'badge-approved' },
    resting: { label: '休息', cls: 'badge-parked' },
    flying: { label: '飞行', cls: 'badge-flying' },
    leave: { label: '休假', cls: 'badge-maintenance' },
  };
  const role = roleMap[crew.role] || roleMap.attendant;
  const status = statusMap[crew.status] || statusMap.on_duty;
  const isFatigued = crew.consecutiveFlightHours >= 7;

  return (
    <div
      onClick={onClick}
      className={`glass-card glass-card-hover p-4 cursor-pointer transition-all ${
        isSelected ? 'border-aviation/50 ring-2 ring-aviation/30' : ''
      } ${isFatigued ? 'ring-2 ring-warning/30 border-warning/30' : ''}`}
    >
      <div className="flex items-start gap-4">
        <div className="relative shrink-0">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-night-600 to-night-700 border border-night-600 flex items-center justify-center overflow-hidden">
            <User className="w-7 h-7 text-titanium-300" />
          </div>
          <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-night-850 ${
            crew.status === 'flying' ? 'bg-aviation' :
            crew.status === 'on_duty' ? 'bg-success' :
            crew.status === 'resting' ? 'bg-night-600' :
            'bg-titanium-500'
          }`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="font-semibold text-white truncate">{crew.name}</h3>
            <Eye className="w-4 h-4 text-titanium-500 shrink-0 opacity-0 group-hover:opacity-100" />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${role.cls}`}>
              {role.label}
            </span>
            <span className={`badge ${status.cls} !py-0 !text-[10px]`}>
              {status.label}
            </span>
            {isFatigued && (
              <span className="badge badge-pending !py-0 !text-[10px]">
                <AlertTriangle className="w-2.5 h-2.5" /> 疲劳
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-titanium-400">
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span className="font-mono text-titanium-300">{(crew.totalFlightHours / 1000).toFixed(1)}k h</span>
            </div>
            <div className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              <span className="font-mono text-titanium-300">{baseAirport?.iataCode || '—'}</span>
            </div>
          </div>
          {crew.consecutiveFlightHours > 0 && (
            <div className="mt-2 pt-2 border-t border-night-700/40 flex items-center justify-between text-[10px]">
              <span className="text-titanium-500">连续执勤</span>
              <span className={`font-mono font-bold ${
                crew.consecutiveFlightHours >= 6 ? 'text-danger-light'
                : crew.consecutiveFlightHours >= 4 ? 'text-warning-light'
                : 'text-titanium-300'
              }`}>
                {crew.consecutiveFlightHours.toFixed(1)}h / 8h
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const map: Record<string, { cls: string; label: string }> = {
    pilot: { cls: 'bg-aviation/25 text-aviation-light border border-aviation/40', label: '机长' },
    copilot: { cls: 'bg-gold/25 text-gold-light border border-gold/40', label: '副驾驶' },
    attendant: { cls: 'bg-success/25 text-success-light border border-success/40', label: '空乘' },
    engineer: { cls: 'bg-warning/25 text-warning-light border border-warning/40', label: '工程师' },
  };
  const cfg = map[role] || map.attendant;
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; label: string }> = {
    on_duty: { cls: 'badge-approved', label: '在岗' },
    resting: { cls: 'badge-parked', label: '休息' },
    flying: { cls: 'badge-flying', label: '飞行中' },
    leave: { cls: 'badge-maintenance', label: '休假' },
  };
  const cfg = map[status] || map.on_duty;
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-titanium-500">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  unit,
  accent,
  warning,
}: {
  icon: any;
  label: string;
  value: string;
  unit?: string;
  accent: 'aviation' | 'success' | 'gold' | 'warning' | 'danger';
  warning?: boolean;
}) {
  const colorMap: Record<string, string> = {
    aviation: 'text-aviation-light bg-aviation/15 border-aviation/30',
    success: 'text-success-light bg-success/15 border-success/30',
    gold: 'text-gold-light bg-gold/15 border-gold/30',
    warning: 'text-warning-light bg-warning/15 border-warning/30',
    danger: 'text-danger-light bg-danger/15 border-danger/30',
  };
  return (
    <div className={`p-4 rounded-xl border ${colorMap[accent]} ${warning ? 'animate-pulse' : ''}`}>
      <div className="flex items-center gap-1.5 mb-2 opacity-80">
        <Icon className="w-3.5 h-3.5" />
        <span className="text-[10px] uppercase tracking-wider font-semibold">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="font-mono text-2xl font-bold text-white">{value}</span>
        {unit && <span className="text-xs opacity-70">{unit}</span>}
      </div>
    </div>
  );
}
