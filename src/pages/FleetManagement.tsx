import { useState } from 'react';
import {
  Plane,
  Wrench,
  Calendar,
  MapPin,
  Users,
  Clock,
  Search,
  Filter,
  Plus,
  Eye,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Navigation,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import dayjs from 'dayjs';

export default function FleetManagement() {
  const { aircrafts, airports, maintenances, flights } = useAppStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedAircraft, setSelectedAircraft] = useState<string | null>(null);

  const statuses = [
    { key: 'all', label: '全部', count: aircrafts.length },
    { key: 'flying', label: '飞行中', count: aircrafts.filter(a => a.status === 'flying').length },
    { key: 'parked', label: '停场', count: aircrafts.filter(a => a.status === 'parked').length },
    { key: 'maintenance', label: '维修中', count: aircrafts.filter(a => a.status === 'maintenance').length },
    { key: 'reserved', label: '已预订', count: aircrafts.filter(a => a.status === 'reserved').length },
  ];

  const filtered = aircrafts.filter(a => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        a.tailNumber.toLowerCase().includes(q) ||
        a.model.toLowerCase().includes(q) ||
        a.manufacturer.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selected = selectedAircraft ? aircrafts.find(a => a.id === selectedAircraft) : null;
  const selectedMaintenances = selected ? maintenances.filter(m => m.aircraftId === selected.id) : [];
  const selectedFlights = selected ? flights.filter(f => f.aircraftId === selected.id) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <Plane className="w-6 h-6 text-gold-light" />
            <h1 className="page-title">机队管理</h1>
          </div>
          <p className="text-sm text-titanium-400">
            共 {aircrafts.length} 架私人飞机 · 覆盖 {new Set(aircrafts.map(a => a.manufacturer)).size} 个品牌
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {statuses.map(s => (
          <button
            key={s.key}
            onClick={() => setStatusFilter(s.key)}
            className={`p-4 rounded-xl text-left transition-all ${
              statusFilter === s.key
                ? 'bg-gold/15 border-2 border-gold/50 shadow-glow-gold'
                : 'glass-card glass-card-hover border-2 border-transparent'
            }`}
          >
            <p className="text-3xl font-display font-bold text-white">{s.count}</p>
            <p className="text-xs text-titanium-400 mt-1">{s.label}</p>
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="glass-card p-4 flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-400" />
          <input
            placeholder="搜索机尾号、型号、制造商..."
            className="input-field pl-11"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-titanium-400">
          <Filter className="w-4 h-4" />
          <span>高级筛选</span>
        </div>
        <button className="btn-primary flex items-center gap-2 justify-center md:justify-start">
          <Plus className="w-4 h-4" />
          添加飞机
        </button>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* List */}
        <div className={`xl:col-span-2 glass-card p-0 overflow-hidden ${selected ? 'hidden xl:block' : ''}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="bg-night-800/60">
                  <th className="table-header rounded-l-xl">飞机</th>
                  <th className="table-header">状态</th>
                  <th className="table-header">位置</th>
                  <th className="table-header">飞行时数</th>
                  <th className="table-header">下次检修</th>
                  <th className="table-header rounded-r-xl">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(ac => {
                  const airport = airports.find(a => a.id === ac.currentAirportId);
                  const nextMaint = dayjs(ac.nextMaintenanceDate);
                  const daysUntil = nextMaint.diff(dayjs(), 'day');
                  return (
                    <tr
                      key={ac.id}
                      className={`table-row cursor-pointer ${selectedAircraft === ac.id ? 'bg-aviation/10' : ''}`}
                      onClick={() => setSelectedAircraft(ac.id)}
                    >
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-night-700 to-night-800 border border-night-600 flex items-center justify-center">
                            <Plane className="w-6 h-6 text-gold-light" strokeWidth={2} />
                            {ac.status === 'flying' && (
                              <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-success border-2 border-night-900 flex items-center justify-center animate-pulse">
                                <Navigation className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-mono font-bold text-white">{ac.tailNumber}</p>
                            <p className="text-xs text-titanium-400">{ac.manufacturer} · {ac.model}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <StatusBadge status={ac.status} />
                      </td>
                      <td className="table-cell">
                        {airport ? (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-titanium-400" />
                            <span className="font-mono text-titanium-200 text-sm">{airport.iataCode}</span>
                            <span className="text-xs text-titanium-500">· {airport.city}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <Navigation className="w-3.5 h-3.5 text-aviation-light animate-pulse" />
                            <span className="text-xs text-titanium-400 font-mono">巡航中</span>
                          </div>
                        )}
                      </td>
                      <td className="table-cell font-mono text-sm text-titanium-200">
                        {ac.flightHours.toLocaleString()} h
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono text-sm ${
                            daysUntil <= 0 ? 'text-danger-light' : daysUntil <= 7 ? 'text-warning-light' : 'text-titanium-200'
                          }`}>
                            {nextMaint.format('MM/DD/YY')}
                          </span>
                          {daysUntil <= 30 && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                              daysUntil <= 0 ? 'bg-danger/25 text-danger-light'
                              : daysUntil <= 7 ? 'bg-warning/25 text-warning-light'
                              : 'bg-aviation/25 text-aviation-light'
                            }`}>
                              {daysUntil <= 0 ? `逾期${Math.abs(daysUntil)}天` : `${daysUntil}天后`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="table-cell">
                        <button className="p-1.5 rounded-lg hover:bg-night-700 text-titanium-300 hover:text-white transition-colors">
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Detail Panel */}
        <div className={`glass-card p-0 overflow-hidden xl:col-span-1 flex flex-col ${!selected ? 'hidden xl:flex' : ''}`}>
          {!selected ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
              <Plane className="w-20 h-20 text-titanium-500/20 mb-4" />
              <h3 className="font-display text-xl font-bold text-white mb-2">选择飞机查看详情</h3>
              <p className="text-titanium-400 text-sm">
                点击左侧列表中的任意飞机，查看其详细信息、维护记录与飞行历史
              </p>
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="p-5 border-b border-night-700/50">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-gold/25 to-night-800 border border-gold/40 flex items-center justify-center shadow-glow-gold">
                      <Plane className="w-8 h-8 text-gold-light" strokeWidth={2} />
                    </div>
                    <div>
                      <p className="font-mono text-2xl font-bold text-white">{selected.tailNumber}</p>
                      <p className="text-sm text-titanium-300">{selected.manufacturer} {selected.model}</p>
                      <StatusBadge status={selected.status} />
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedAircraft(null)}
                    className="xl:hidden text-titanium-400 hover:text-white"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-5">
                {/* Specs Grid */}
                <div>
                  <h4 className="text-xs font-semibold text-titanium-400 uppercase tracking-wider mb-3">
                    性能规格
                  </h4>
                  <div className="grid grid-cols-2 gap-2.5">
                    <SpecItem icon={Users} label="载客量" value={`${selected.capacity} 人`} />
                    <SpecItem icon={Navigation} label="最大航程" value={`${(selected.rangeKm / 1000).toFixed(1)}k km`} />
                    <SpecItem icon={Clock} label="巡航速度" value={`${selected.cruiseSpeedKmh} km/h`} />
                    <SpecItem icon={Wrench} label="累计时数" value={`${selected.flightHours.toLocaleString()} h`} />
                  </div>
                </div>

                {/* Home Base */}
                <div className="p-4 rounded-xl bg-night-800/50 border border-night-700/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-titanium-500 uppercase tracking-wider mb-1">主运营基地</p>
                      <p className="font-mono font-bold text-lg text-white">
                        {airports.find(a => a.id === selected.homeBase)?.iataCode}
                      </p>
                      <p className="text-xs text-titanium-400">
                        {airports.find(a => a.id === selected.homeBase)?.name}
                      </p>
                    </div>
                    <MapPin className="w-6 h-6 text-gold-light" />
                  </div>
                </div>

                {/* Maintenance Status */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold text-titanium-400 uppercase tracking-wider flex items-center gap-2">
                      <Wrench className="w-3.5 h-3.5" />
                      检修周期
                    </h4>
                    <button className="text-[11px] text-aviation-light hover:text-aviation flex items-center gap-1">
                      全部记录 <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  <div className={`p-4 rounded-xl border bg-gradient-to-r from-night-800/80 to-night-800/40 mb-3 ${
                    dayjs(selected.nextMaintenanceDate).diff(dayjs(), 'day') <= 7
                      ? 'border-danger/40 bg-danger/5'
                      : 'border-night-700/50'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-titanium-400">距离下次检修</span>
                      <span className={`text-sm font-bold font-mono ${
                        dayjs(selected.nextMaintenanceDate).diff(dayjs(), 'day') <= 0 ? 'text-danger-light'
                        : dayjs(selected.nextMaintenanceDate).diff(dayjs(), 'day') <= 7 ? 'text-warning-light'
                        : 'text-success-light'
                      }`}>
                        {Math.max(0, dayjs(selected.nextMaintenanceDate).diff(dayjs(), 'day'))} 天
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-night-900 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          dayjs(selected.nextMaintenanceDate).diff(dayjs(), 'day') <= 7
                            ? 'bg-gradient-to-r from-warning to-danger'
                            : 'bg-gradient-to-r from-success to-aviation'
                        }`}
                        style={{
                          width: `${Math.max(0, Math.min(100,
                            100 - (dayjs().diff(dayjs(selected.lastMaintenanceDate), 'day') /
                              dayjs(selected.nextMaintenanceDate).diff(dayjs(selected.lastMaintenanceDate), 'day')) * 100
                          ))}%`
                        }}
                      />
                    </div>
                    <div className="flex justify-between mt-2 text-[10px] text-titanium-500">
                      <span>上次: {dayjs(selected.lastMaintenanceDate).format('MM/DD')}</span>
                      <span>下次: {dayjs(selected.nextMaintenanceDate).format('MM/DD')}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {selectedMaintenances.slice(0, 3).map(m => (
                      <div
                        key={m.id}
                        className={`p-3 rounded-lg border ${
                          m.status === 'in_progress'
                            ? 'bg-danger/10 border-danger/30'
                            : m.status === 'scheduled'
                            ? 'bg-warning/10 border-warning/30'
                            : 'bg-night-800/40 border-night-700/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            {m.status === 'in_progress' ? (
                              <AlertTriangle className="w-4 h-4 text-danger-light shrink-0 animate-pulse" />
                            ) : m.status === 'scheduled' ? (
                              <Calendar className="w-4 h-4 text-warning-light shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-success-light shrink-0" />
                            )}
                            <span className={`text-xs font-semibold ${
                              m.status === 'in_progress' ? 'text-danger-light'
                              : m.status === 'scheduled' ? 'text-warning-light'
                              : 'text-success-light'
                            }`}>
                              {m.type.replace('_', ' ').toUpperCase()}
                            </span>
                          </div>
                          <span className="text-[10px] text-titanium-500 font-mono whitespace-nowrap shrink-0">
                            {dayjs(m.startDate).format('MM/DD')} - {dayjs(m.endDate).format('MM/DD')}
                          </span>
                        </div>
                        <p className="text-xs text-titanium-300 line-clamp-2">{m.description}</p>
                      </div>
                    ))}
                    {selectedMaintenances.length === 0 && (
                      <p className="text-xs text-center text-titanium-500 py-4">暂无检修记录</p>
                    )}
                  </div>
                </div>

                {/* Recent Flights */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-semibold text-titanium-400 uppercase tracking-wider flex items-center gap-2">
                      <Plane className="w-3.5 h-3.5" />
                      近期航班
                    </h4>
                    <span className="text-[11px] text-titanium-500">{selectedFlights.length} 班</span>
                  </div>
                  <div className="space-y-2">
                    {selectedFlights.slice(0, 4).map(f => {
                      const dep = airports.find(a => a.id === f.departureAirportId);
                      const arr = airports.find(a => a.id === f.arrivalAirportId);
                      return (
                        <div key={f.id} className="p-3 rounded-lg bg-night-800/40 border border-night-700/40">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-mono text-xs font-bold text-aviation-light">{f.flightNumber}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                              f.status === 'completed' ? 'bg-success/20 text-success-light'
                              : f.status === 'enroute' ? 'bg-aviation/20 text-aviation-light'
                              : 'bg-warning/20 text-warning-light'
                            }`}>
                              {f.status === 'enroute' ? '巡航中' : f.status === 'scheduled' ? '已排程' : '已完成'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs">
                            <div className="text-center">
                              <span className="font-mono font-bold text-white">{dep?.iataCode}</span>
                              <p className="text-[9px] text-titanium-500">{dayjs(f.departureTime).format('HH:mm')}</p>
                            </div>
                            <ChevronRight className="w-3 h-3 text-gold" />
                            <div className="text-center">
                              <span className="font-mono font-bold text-white">{arr?.iataCode}</span>
                              <p className="text-[9px] text-titanium-500">{dayjs(f.arrivalTime).format('HH:mm')}</p>
                            </div>
                            <div className="ml-auto text-right">
                              <span className="font-mono text-titanium-300">{f.durationHours}h</span>
                              <p className="text-[9px] text-titanium-500">{f.distanceKm.toLocaleString()}km</p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {selectedFlights.length === 0 && (
                      <p className="text-xs text-center text-titanium-500 py-4">暂无航班记录</p>
                    )}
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

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; label: string }> = {
    flying: { cls: 'badge-flying', label: '飞行中' },
    parked: { cls: 'badge-parked', label: '停场' },
    maintenance: { cls: 'badge-maintenance', label: '维修中' },
    reserved: { cls: 'badge-reserved', label: '已预订' },
  };
  const cfg = map[status] || map.parked;
  return <span className={`badge ${cfg.cls} !mt-1`}>{cfg.label}</span>;
}

function SpecItem({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl bg-night-800/60 border border-night-700/40">
      <div className="flex items-center gap-1.5 text-titanium-500 mb-1">
        <Icon className="w-3 h-3" />
        <span className="text-[10px] uppercase tracking-wider">{label}</span>
      </div>
      <p className="font-mono text-sm font-bold text-white">{value}</p>
    </div>
  );
}
