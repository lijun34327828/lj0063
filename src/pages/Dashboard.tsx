import {
  Plane,
  PlaneTakeoff,
  Users,
  AlertTriangle,
  CalendarDays,
  Clock,
  TrendingUp,
  MapPin,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Wrench,
  DollarSign,
  Route,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import WorldMap from '@/components/WorldMap';
import { coordToSvg } from '@/utils/geo';

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    flying: 'badge-flying',
    parked: 'badge-parked',
    maintenance: 'badge-maintenance',
    reserved: 'badge-reserved',
    enroute: 'badge-flying',
    scheduled: 'badge-pending',
  };
  const label: Record<string, string> = {
    flying: '飞行中',
    parked: '停场',
    maintenance: '维修中',
    reserved: '已预订',
    enroute: '巡航中',
    scheduled: '已排程',
    completed: '已完成',
  };
  return (
    <span className={`badge ${map[status] || 'badge-pending'}`}>
      {status === 'flying' && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
      {status === 'maintenance' && <Wrench className="w-3 h-3" />}
      {label[status] || status}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  subValue,
  color,
  trend,
}: {
  icon: any;
  label: string;
  value: string | number;
  subValue?: string;
  color: 'aviation' | 'success' | 'danger' | 'gold' | 'warning';
  trend?: { value: string; up: boolean };
}) {
  const colorClasses = {
    aviation: 'bg-aviation/20 text-aviation-light before:bg-aviation',
    success: 'bg-success/20 text-success-light before:bg-success',
    danger: 'bg-danger/20 text-danger-light before:bg-danger',
    gold: 'bg-gold/20 text-gold-light before:bg-gold',
    warning: 'bg-warning/20 text-warning-light before:bg-warning',
  };
  return (
    <div className="stat-card animate-slide-up" style={{ animationDelay: `${Math.random() * 200}ms` }}>
      <div className={`absolute inset-0 ${colorClasses[color].split(' ')[0].replace('bg-', 'bg-').replace('/20', '/5')} pointer-events-none`} />
      <div className="relative">
        <div className="flex items-start justify-between mb-5">
          <div className={`w-12 h-12 rounded-xl ${colorClasses[color].split(' ').slice(0, 2).join(' ')} flex items-center justify-center shadow-lg`}>
            <Icon className="w-6 h-6" strokeWidth={2.2} />
          </div>
          {trend && (
            <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold ${trend.up ? 'bg-success/15 text-success-light' : 'bg-danger/15 text-danger-light'}`}>
              <TrendingUp className={`w-3 h-3 ${!trend.up ? 'rotate-180' : ''}`} />
              {trend.value}
            </div>
          )}
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium text-titanium-400 uppercase tracking-wider">{label}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-white font-display tracking-tight">{value}</span>
            {subValue && <span className="text-sm text-titanium-400">{subValue}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { stats, aircrafts, flights, alerts, flightRequests, airports } = useAppStore();

  const unacknowledgedAlerts = alerts.filter(a => !a.acknowledged).slice(0, 6);
  const recentFlights = flights.slice(0, 5);
  const pendingRequests = flightRequests.filter(r => r.status === 'pending' || r.status === 'validating').slice(0, 4);
  const maintenanceAircrafts = aircrafts.filter(a => a.status === 'maintenance');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-titanium-400 mb-1.5">
            {dayjs().format('dddd, MMMM D, YYYY')} · 欢迎回来，调度长
          </p>
          <h1 className="page-title flex items-center gap-3">
            运营指挥中心
            <span className="text-xs font-sans font-normal badge badge-flying">
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              LIVE
            </span>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/map')} className="btn-primary flex items-center gap-2">
            <Route className="w-4 h-4" />
            航线规划中心 (3823)
          </button>
          <button onClick={() => navigate('/dispatch')} className="btn-secondary flex items-center gap-2">
            <PlaneTakeoff className="w-4 h-4" />
            审批调度申请 (8823)
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          icon={Plane}
          label="在役机队"
          value={stats.totalAircraft}
          subValue="架"
          color="aviation"
          trend={{ value: '2 新增', up: true }}
        />
        <StatCard
          icon={PlaneTakeoff}
          label="飞行中架次"
          value={stats.flyingAircraft}
          subValue={`/ ${stats.totalAircraft}`}
          color="success"
          trend={{ value: '实时', up: true }}
        />
        <StatCard
          icon={Wrench}
          label="维修待飞"
          value={stats.maintenanceAircraft}
          subValue="架"
          color="danger"
          trend={{ value: '1 即将完成', up: true }}
        />
        <StatCard
          icon={AlertTriangle}
          label="待处理告警"
          value={stats.alerts}
          subValue="条"
          color="warning"
          trend={{ value: '3 紧急', up: false }}
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: '今日航班', value: stats.todayFlights, icon: CalendarDays, unit: '班', color: 'aviation' },
          { label: '待审申请', value: stats.pendingRequests, icon: CheckCircle2, unit: '件', color: 'gold' },
          { label: '在值机组', value: stats.activeCrew, icon: Users, unit: '人', color: 'success' },
          { label: '本周飞行', value: stats.weeklyFlightHours.toFixed(1), icon: Clock, unit: '小时', color: 'warning' },
        ].map((item, i) => (
          <div
            key={i}
            className="glass-card glass-card-hover p-4 animate-slide-up"
            style={{ animationDelay: `${300 + i * 50}ms` }}
          >
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg bg-${item.color}/15 text-${item.color === 'gold' ? 'gold' : item.color}-light flex items-center justify-center shrink-0`}>
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-titanium-400">{item.label}</p>
                <p className="text-xl font-bold text-white font-mono">
                  {item.value} <span className="text-xs text-titanium-400 font-normal">{item.unit}</span>
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* World Map Overview */}
        <div className="xl:col-span-2 glass-card p-6 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="section-title !mb-1">全球态势感知</h2>
              <p className="text-xs text-titanium-400">实时追踪 {stats.flyingAircraft} 架在途飞机 · {airports.length} 个服务机场</p>
            </div>
            <button
              onClick={() => navigate('/map')}
              className="flex items-center gap-1.5 text-sm text-aviation-light hover:text-aviation transition-colors font-medium"
            >
              进入 3823 地图 <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="relative -mx-6 -mb-6 rounded-b-2xl overflow-hidden">
            <div className="relative">
              <WorldMap width={1200} height={500} className="w-full h-auto" />
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMid meet">
                {/* Airport markers */}
                {airports.slice(0, 20).map((ap) => {
                  const { x, y } = coordToSvg(ap.coordinates, 1200, 500, 40);
                  return (
                    <g key={ap.id}>
                      <circle cx={x} cy={y} r="3" className="radar-pulse" fill={ap.isPrivate ? '#D4AF37' : '#3B82F6'} />
                      <circle cx={x} cy={y} r="2.5" fill={ap.isPrivate ? '#D4AF37' : '#3B82F6'} stroke="#fff" strokeWidth="0.5" />
                    </g>
                  );
                })}
                {/* Aircraft in flight */}
                {aircrafts.filter(a => a.status === 'flying').map((ac, i) => {
                  const { x, y } = coordToSvg(ac.currentPosition, 1200, 500, 40);
                  const flight = flights.find(f => f.id === ac.currentFlightId);
                  let angle = 45;
                  if (flight) {
                    const depAp = airports.find(a => a.id === flight.departureAirportId);
                    const arrAp = airports.find(a => a.id === flight.arrivalAirportId);
                    if (depAp && arrAp) {
                      angle = Math.atan2(arrAp.coordinates.lat - depAp.coordinates.lat, arrAp.coordinates.lng - depAp.coordinates.lng) * 180 / Math.PI;
                    }
                  }
                  return (
                    <g key={ac.id} transform={`translate(${x}, ${y}) rotate(${angle})`}>
                      <circle r="6" fill="#3B82F6" opacity="0.3">
                        <animate attributeName="r" values="5;12;5" dur="2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.5;0;0.5" dur="2s" repeatCount="indefinite" />
                      </circle>
                      <path
                        d="M 0 -6 L 2 2 L 5 3 L 2 3 L 0 6 L -2 3 L -5 3 L -2 2 Z"
                        fill="#60A5FA"
                        stroke="#fff"
                        strokeWidth="0.5"
                        className="drop-shadow-[0_0_4px_rgba(59,130,246,0.8)]"
                      />
                    </g>
                  );
                })}
                {/* Flight routes */}
                {flights.filter(f => f.status === 'enroute' || f.status === 'departed').map((f, i) => {
                  const depAp = airports.find(a => a.id === f.departureAirportId);
                  const arrAp = airports.find(a => a.id === f.arrivalAirportId);
                  if (!depAp || !arrAp) return null;
                  const dep = coordToSvg(depAp.coordinates, 1200, 500, 40);
                  const arr = coordToSvg(arrAp.coordinates, 1200, 500, 40);
                  const mx = (dep.x + arr.x) / 2;
                  const my = (dep.y + arr.y) / 2 - Math.abs(arr.x - dep.x) * 0.15;
                  return (
                    <path
                      key={f.id}
                      d={`M ${dep.x} ${dep.y} Q ${mx} ${my} ${arr.x} ${arr.y}`}
                      className="route-flight-line"
                      stroke="rgba(96, 165, 250, 0.7)"
                    />
                  );
                })}
              </svg>

              {/* Legend */}
              <div className="absolute bottom-4 left-4 flex flex-wrap gap-3 p-3 rounded-xl bg-night-900/80 backdrop-blur-md border border-night-700/50">
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full bg-aviation shadow-[0_0_6px_rgba(59,130,246,0.8)]" />
                  <span className="text-titanium-300">公共机场</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full bg-gold shadow-[0_0_6px_rgba(212,175,55,0.8)]" />
                  <span className="text-titanium-300">私人机场</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full bg-aviation-light animate-pulse" />
                  <span className="text-titanium-300">在飞航班</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-6 h-0.5 bg-aviation-light/70 rounded animate-pulse" />
                  <span className="text-titanium-300">活跃航线</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Alerts Panel */}
        <div className="glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="section-title !mb-1">实时告警中心</h2>
              <p className="text-xs text-titanity-400">{unacknowledgedAlerts.length} 条未读消息</p>
            </div>
            {unacknowledgedAlerts.length > 0 && (
              <button
                onClick={() => useAppStore.getState().acknowledgeAllAlerts()}
                className="text-xs text-aviation-light hover:text-aviation font-medium"
              >
                全部已读
              </button>
            )}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto scrollbar-thin pr-1 -mr-1 max-h-[440px]">
            {unacknowledgedAlerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <CheckCircle2 className="w-16 h-16 text-success/30 mb-4" />
                <p className="text-titanium-400 text-sm">系统运行正常</p>
                <p className="text-titanium-500 text-xs mt-1">暂无待处理告警</p>
              </div>
            ) : (
              unacknowledgedAlerts.map((alert) => {
                const severityStyles = {
                  critical: 'border-danger/40 bg-danger/5',
                  warning: 'border-warning/40 bg-warning/5',
                  info: 'border-aviation/40 bg-aviation/5',
                };
                const severityIcon = {
                  critical: XCircle,
                  warning: AlertCircle,
                  info: AlertTriangle,
                };
                const severityColor = {
                  critical: 'text-danger-light',
                  warning: 'text-warning-light',
                  info: 'text-aviation-light',
                };
                const Icon = severityIcon[alert.severity];
                return (
                  <div
                    key={alert.id}
                    onClick={() => useAppStore.getState().acknowledgeAlert(alert.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all hover:shadow-lg ${severityStyles[alert.severity]}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`shrink-0 ${severityColor[alert.severity]}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-sm text-white">{alert.title}</p>
                          <span className="text-[10px] text-titanium-400 shrink-0 whitespace-nowrap">
                            {dayjs(alert.timestamp).fromNow()}
                          </span>
                        </div>
                        <p className="text-xs text-titanium-300 mt-1 line-clamp-2 leading-relaxed">
                          {alert.message}
                        </p>
                        <div className={`mt-2 text-[10px] uppercase tracking-wider font-semibold ${severityColor[alert.severity]}`}>
                          {alert.severity === 'critical' ? '严重' : alert.severity === 'warning' ? '警告' : '提示'} · {alert.type}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Fleet Status */}
        <div className="xl:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="section-title !mb-1">飞行器实时状态</h2>
              <p className="text-xs text-titanium-400">共 {aircrafts.length} 架私人飞机 · 全球部署</p>
            </div>
            <button
              onClick={() => navigate('/fleet')}
              className="text-sm text-aviation-light hover:text-aviation flex items-center gap-1.5 font-medium"
            >
              查看全部 <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto -mx-6 px-6 scrollbar-thin">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr className="bg-night-800/40">
                  <th className="table-header rounded-l-xl">飞机信息</th>
                  <th className="table-header">机型</th>
                  <th className="table-header">状态</th>
                  <th className="table-header">当前位置</th>
                  <th className="table-header">飞行时数</th>
                  <th className="table-header rounded-r-xl">下次检修</th>
                </tr>
              </thead>
              <tbody>
                {aircrafts.slice(0, 8).map((ac, i) => {
                  const nextMaint = dayjs(ac.nextMaintenanceDate);
                  const daysUntil = nextMaint.diff(dayjs(), 'day');
                  const airport = airports.find(a => a.id === ac.currentAirportId);
                  return (
                    <tr key={ac.id} className="table-row">
                      <td className="table-cell">
                        <div className="flex items-center gap-3">
                          <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-night-700 to-night-800 flex items-center justify-center border border-night-600 shrink-0">
                            <Plane className="w-5 h-5 text-aviation-light" strokeWidth={2} />
                            {ac.status === 'flying' && (
                              <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-success border-2 border-night-900 animate-pulse" />
                            )}
                          </div>
                          <div>
                            <p className="font-mono font-bold text-white text-sm">{ac.tailNumber}</p>
                            <p className="text-xs text-titanium-400">{ac.manufacturer}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="text-titanium-200 font-medium">{ac.model}</span>
                        <p className="text-[10px] text-titanium-500">{ac.capacity} 座 · 航程 {ac.rangeKm.toLocaleString()}km</p>
                      </td>
                      <td className="table-cell"><StatusBadge status={ac.status} /></td>
                      <td className="table-cell">
                        {airport ? (
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-titanium-400" />
                            <span className="text-titanium-200">{airport.iataCode}</span>
                            <span className="text-xs text-titanium-500">· {airport.city}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <Plane className="w-3.5 h-3.5 text-aviation-light animate-pulse" />
                            <span className="text-xs text-titanium-300 font-mono">
                              {ac.currentPosition.lat.toFixed(2)}, {ac.currentPosition.lng.toFixed(2)}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="table-cell font-mono text-sm text-titanium-200">{ac.flightHours.toLocaleString()} h</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono text-sm ${daysUntil <= 7 ? 'text-danger-light' : daysUntil <= 30 ? 'text-warning-light' : 'text-titanium-200'}`}>
                            {nextMaint.format('MM/DD')}
                          </span>
                          {daysUntil <= 30 && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${daysUntil <= 7 ? 'bg-danger/20 text-danger-light' : 'bg-warning/20 text-warning-light'}`}>
                              {daysUntil <= 0 ? `逾期${Math.abs(daysUntil)}天` : `${daysUntil}天后`}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column - Pending Requests + Maintenance */}
        <div className="space-y-6">
          {/* Pending Requests */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="section-title !mb-1">待审批航线</h2>
                <p className="text-xs text-titanium-400">{pendingRequests.length} 份申请待处理</p>
              </div>
              <button
                onClick={() => navigate('/dispatch')}
                className="text-xs text-aviation-light hover:text-aviation font-medium"
              >
                进入 8823 →
              </button>
            </div>
            <div className="space-y-3">
              {pendingRequests.map((req) => {
                const dep = airports.find(a => a.id === req.departureAirportId);
                const arr = airports.find(a => a.id === req.arrivalAirportId);
                return (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-xl bg-night-800/40 border border-night-700/40 hover:border-aviation/30 transition-all cursor-pointer"
                    onClick={() => navigate('/dispatch')}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-[10px] text-titanium-400">{req.requestNumber}</span>
                      <span className={`badge badge-${req.status}`}>{req.status === 'pending' ? '待校验' : '校验中'}</span>
                    </div>
                    <p className="text-sm font-semibold text-white mb-1.5 truncate">{req.customerName}</p>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded bg-aviation/15 text-aviation-light font-mono font-semibold">{dep?.iataCode}</span>
                      <ArrowRight className="w-3 h-3 text-titanium-500" />
                      <span className="px-2 py-0.5 rounded bg-success/15 text-success-light font-mono font-semibold">{arr?.iataCode}</span>
                      <span className="text-titanium-500 ml-auto">{dayjs(req.requestedDeparture).format('MM/DD HH:mm')}</span>
                    </div>
                  </div>
                );
              })}
              {pendingRequests.length === 0 && (
                <div className="py-8 text-center text-titanium-500 text-sm">
                  暂无待审批申请
                </div>
              )}
            </div>
          </div>

          {/* Maintenance Status */}
          <div className="glass-card p-6 border-danger/30 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-danger/5 rounded-full -translate-y-12 translate-x-12 blur-2xl" />
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-danger-light" />
                  <h2 className="section-title !mb-0 text-lg">在修飞机</h2>
                </div>
                <span className="badge badge-maintenance">{maintenanceAircrafts.length} 架</span>
              </div>
              <div className="space-y-3">
                {maintenanceAircrafts.map((ac) => {
                  const maint = useAppStore.getState().maintenances.find(m => m.aircraftId === ac.id && m.status === 'in_progress');
                  const endDate = maint ? dayjs(maint.endDate) : dayjs(ac.nextMaintenanceDate);
                  const progress = maint ? Math.min(95, Math.max(20, 100 - endDate.diff(dayjs(), 'day') * 15)) : 35;
                  return (
                    <div key={ac.id} className="p-3 rounded-xl bg-danger/10 border border-danger/20">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white text-sm">{ac.tailNumber}</span>
                          <span className="text-xs text-titanium-400">{ac.model}</span>
                        </div>
                        <span className="text-xs text-danger-light font-medium">
                          {endDate.diff(dayjs(), 'day') > 0 ? `${endDate.diff(dayjs(), 'day')}天后` : '今日'}完成
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-night-900 overflow-hidden mb-2">
                        <div
                          className="h-full bg-gradient-to-r from-danger to-danger-light rounded-full transition-all duration-1000"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-titanium-400 line-clamp-1">
                        {maint?.description || '定期检修作业中'}
                      </p>
                    </div>
                  );
                })}
                {maintenanceAircrafts.length === 0 && (
                  <div className="py-4 text-center text-success-light text-sm">
                    ✈️ 全部飞机适航
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Flights */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="section-title !mb-1">近期航班动态</h2>
            <p className="text-xs text-titanium-400">包含在途、已排程及今日完成航班</p>
          </div>
          <div className="flex items-center gap-2">
            {['全部', '在途', '排程中', '已完成'].map((tab, i) => (
              <button
                key={tab}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  i === 0
                    ? 'bg-aviation/20 text-aviation-light border border-aviation/30'
                    : 'text-titanium-400 hover:text-titanium-200 hover:bg-night-700/50'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto -mx-6 px-6 scrollbar-thin">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="bg-night-800/40">
                <th className="table-header rounded-l-xl">航班号</th>
                <th className="table-header">航线</th>
                <th className="table-header">飞机</th>
                <th className="table-header">起飞时间</th>
                <th className="table-header">预计到达</th>
                <th className="table-header">乘客</th>
                <th className="table-header rounded-r-xl">状态</th>
              </tr>
            </thead>
            <tbody>
              {recentFlights.map((f) => {
                const dep = airports.find(a => a.id === f.departureAirportId);
                const arr = airports.find(a => a.id === f.arrivalAirportId);
                const ac = aircrafts.find(a => a.id === f.aircraftId);
                return (
                  <tr key={f.id} className="table-row">
                    <td className="table-cell">
                      <span className="font-mono font-bold text-aviation-light">{f.flightNumber}</span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <div className="text-center">
                          <p className="font-mono font-semibold text-white text-sm">{dep?.iataCode}</p>
                          <p className="text-[10px] text-titanium-500">{dep?.city}</p>
                        </div>
                        <div className="flex flex-col items-center px-1">
                          <ArrowRight className="w-4 h-4 text-aviation/50" />
                          <span className="text-[9px] text-titanium-500 font-mono mt-0.5">{f.distanceKm.toLocaleString()}km</span>
                        </div>
                        <div className="text-center">
                          <p className="font-mono font-semibold text-white text-sm">{arr?.iataCode}</p>
                          <p className="text-[10px] text-titanium-500">{arr?.city}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className="font-mono text-titanium-200">{ac?.tailNumber}</span>
                      <p className="text-[10px] text-titanium-500">{ac?.model}</p>
                    </td>
                    <td className="table-cell">
                      <p className="font-mono text-sm text-titanium-200">{dayjs(f.departureTime).format('MM/DD HH:mm')}</p>
                    </td>
                    <td className="table-cell">
                      <p className="font-mono text-sm text-titanium-200">{dayjs(f.arrivalTime).format('MM/DD HH:mm')}</p>
                      <p className="text-[10px] text-titanium-500">{f.durationHours}h</p>
                    </td>
                    <td className="table-cell">
                      <span className="font-mono text-titanium-200">{f.passengerCount}</span>
                      <span className="text-[10px] text-titanium-500"> / {ac?.capacity || '?'}</span>
                    </td>
                    <td className="table-cell"><StatusBadge status={f.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
