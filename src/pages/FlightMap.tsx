import { useState, useMemo, useEffect } from 'react';
import {
  Plane,
  PlaneTakeoff,
  PlaneLanding,
  MapPin,
  Calendar,
  Users,
  Clock,
  Route as RouteIcon,
  ArrowRight,
  Search,
  Filter,
  Plus,
  X,
  Info,
  Navigation,
  Globe2,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import WorldMap from '@/components/WorldMap';
import { coordToSvg, generateBezierPathD, haversineDistance } from '@/utils/geo';
import dayjs from 'dayjs';

const MAP_WIDTH = 1600;
const MAP_HEIGHT = 800;
const MAP_PADDING = 50;

export default function FlightMap() {
  const {
    aircrafts,
    airports,
    flights,
    flightRequests,
    selectedRoute,
    setSelectedRoute,
    submitRequest,
    revalidateRequest,
  } = useAppStore();

  const [showPlanner, setShowPlanner] = useState(false);
  const [hoveredAirport, setHoveredAirport] = useState<string | null>(null);
  const [hoveredAircraft, setHoveredAircraft] = useState<string | null>(null);
  const [selectedAircraft, setSelectedAircraft] = useState<string | null>(null);
  const [filterPrivate, setFilterPrivate] = useState<'all' | 'private' | 'public'>('all');

  const [plannerData, setPlannerData] = useState({
    departureId: '',
    arrivalId: '',
    aircraftId: '',
    departureTime: dayjs().add(1, 'day').hour(10).minute(0).format('YYYY-MM-DDTHH:mm'),
    passengers: 4,
    customerName: '',
  });

  const filteredAirports = useMemo(() => {
    if (filterPrivate === 'all') return airports;
    return airports.filter(a => a.isPrivate === (filterPrivate === 'private'));
  }, [airports, filterPrivate]);

  const activeFlights = flights.filter(f => f.status === 'enroute' || f.status === 'departed' || f.status === 'scheduled');

  const previewRoute = useMemo(() => {
    if (!plannerData.departureId || !plannerData.arrivalId) return null;
    const dep = airports.find(a => a.id === plannerData.departureId);
    const arr = airports.find(a => a.id === plannerData.arrivalId);
    if (!dep || !arr) return null;
    const dist = haversineDistance(
      dep.coordinates.lat, dep.coordinates.lng,
      arr.coordinates.lat, arr.coordinates.lng
    );
    const ac = aircrafts.find(a => a.id === plannerData.aircraftId);
    const speed = ac?.cruiseSpeedKmh || 900;
    return {
      dep,
      arr,
      distanceKm: Math.round(dist),
      durationHours: Math.round((dist / speed + 1) * 10) / 10,
    };
  }, [plannerData, airports, aircrafts]);

  const selectedAircraftData = selectedAircraft ? aircrafts.find(a => a.id === selectedAircraft) : null;
  const selectedAircraftFlight = selectedAircraftData?.currentFlightId
    ? flights.find(f => f.id === selectedAircraftData.currentFlightId)
    : null;

  useEffect(() => {
    if (selectedRoute.departureId && selectedRoute.arrivalId) {
      setPlannerData(p => ({
        ...p,
        departureId: selectedRoute.departureId!,
        arrivalId: selectedRoute.arrivalId!,
      }));
      setShowPlanner(true);
    }
  }, [selectedRoute]);

  function handleAirportClick(airportId: string) {
    if (!plannerData.departureId) {
      setPlannerData(p => ({ ...p, departureId: airportId }));
      setSelectedRoute({ departureId: airportId, arrivalId: null });
    } else if (!plannerData.arrivalId && airportId !== plannerData.departureId) {
      setPlannerData(p => ({ ...p, arrivalId: airportId }));
      setSelectedRoute({ departureId: plannerData.departureId, arrivalId: airportId });
    } else {
      setPlannerData(p => ({ ...p, departureId: airportId, arrivalId: '' }));
      setSelectedRoute({ departureId: airportId, arrivalId: null });
    }
  }

  function handleSubmitRoute() {
    if (!plannerData.departureId || !plannerData.arrivalId) return;
    submitRequest({
      departureAirportId: plannerData.departureId,
      arrivalAirportId: plannerData.arrivalId,
      preferredAircraftId: plannerData.aircraftId || undefined,
      requestedDeparture: dayjs(plannerData.departureTime).format('YYYY-MM-DD HH:mm:ss'),
      passengerCount: plannerData.passengers,
      customerName: plannerData.customerName || '未命名客户',
    });
    setShowPlanner(false);
    setPlannerData({
      departureId: '',
      arrivalId: '',
      aircraftId: '',
      departureTime: dayjs().add(1, 'day').hour(10).minute(0).format('YYYY-MM-DDTHH:mm'),
      passengers: 4,
      customerName: '',
    });
    setSelectedRoute({ departureId: null, arrivalId: null });
  }

  return (
    <div className="h-[calc(100vh-10rem)] min-h-[700px] flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <Globe2 className="w-6 h-6 text-aviation-light" />
            <h1 className="page-title">3823 航线可视化</h1>
            <span className="badge badge-validating">LIVE MAP</span>
          </div>
          <p className="text-sm text-titanium-400">
            全球 {airports.length} 个机场 · {stats_total()} 架活跃飞机 · 实时航线追踪与智能规划
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-night-800/60 border border-night-700/50">
            {(['all', 'private', 'public'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilterPrivate(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  filterPrivate === f
                    ? 'bg-aviation/25 text-aviation-light shadow'
                    : 'text-titanium-400 hover:text-titanium-200'
                }`}
              >
                {f === 'all' ? '全部机场' : f === 'private' ? '私人机场' : '公共机场'}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-400" />
            <input
              placeholder="搜索机场代码..."
              className="input-field pl-9 pr-4 py-2 w-48 text-sm"
            />
          </div>

          <button
            onClick={() => setShowPlanner(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            新建航线规划
          </button>
        </div>
      </div>

      {/* Main Area */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-4 gap-6 min-h-0">
        {/* Map Area */}
        <div className="xl:col-span-3 glass-card p-0 overflow-hidden flex flex-col min-h-0">
          <div className="relative flex-1 overflow-hidden">
            <WorldMap width={MAP_WIDTH} height={MAP_HEIGHT} className="w-full h-full" />
            <svg
              className="absolute inset-0 w-full h-full"
              viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Active Routes */}
              {activeFlights.map((f) => {
                const depAp = airports.find(a => a.id === f.departureAirportId);
                const arrAp = airports.find(a => a.id === f.arrivalAirportId);
                if (!depAp || !arrAp) return null;
                const dep = coordToSvg(depAp.coordinates, MAP_WIDTH, MAP_HEIGHT, MAP_PADDING);
                const arr = coordToSvg(arrAp.coordinates, MAP_WIDTH, MAP_HEIGHT, MAP_PADDING);
                const isActive = f.status === 'enroute' || f.status === 'departed';
                return (
                  <g key={f.id}>
                    <path
                      d={generateBezierPathD(dep, arr, 0.2)}
                      fill="none"
                      stroke={isActive ? 'rgba(96,165,250,0.8)' : 'rgba(122,138,165,0.4)'}
                      strokeWidth={isActive ? 2.5 : 1.5}
                      strokeDasharray={isActive ? '10 5' : '4 6'}
                      strokeLinecap="round"
                      className={isActive ? 'route-flight-line' : ''}
                      style={isActive ? { filter: 'drop-shadow(0 0 6px rgba(59,130,246,0.6))' } : {}}
                    />
                    {/* Plane moving along route for active flights */}
                    {isActive && (
                      <g>
                        {(() => {
                          const t = 0.4 + Math.random() * 0.3;
                          const mx = (1-t)*(1-t)*dep.x + 2*(1-t)*t*((dep.x+arr.x)/2 - (Math.abs(arr.x-dep.x)*0.15) + 0) + t*t*arr.x;
                          const my = (1-t)*(1-t)*dep.y + 2*(1-t)*t*((dep.y+arr.y)/2 - Math.abs(arr.x-dep.x)*0.15) + t*t*arr.y;
                          const angle = Math.atan2(arr.y - dep.y, arr.x - dep.x) * 180 / Math.PI;
                          return (
                            <g transform={`translate(${mx}, ${my}) rotate(${angle})`}>
                              <circle r="8" fill="#3B82F6" opacity="0.3">
                                <animate attributeName="r" values="6;14;6" dur="1.5s" repeatCount="indefinite" />
                                <animate attributeName="opacity" values="0.4;0;0.4" dur="1.5s" repeatCount="indefinite" />
                              </circle>
                              <path
                                d="M 0 -5 L 1.5 1.5 L 4 2 L 1.5 2.5 L 0 5 L -1.5 2.5 L -4 2 L -1.5 1.5 Z"
                                fill="#60A5FA"
                                stroke="#fff"
                                strokeWidth="0.5"
                                style={{ filter: 'drop-shadow(0 0 3px rgba(96,165,250,1))' }}
                              />
                            </g>
                          );
                        })()}
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Preview Route */}
              {previewRoute && (() => {
                const dep = coordToSvg(previewRoute.dep.coordinates, MAP_WIDTH, MAP_HEIGHT, MAP_PADDING);
                const arr = coordToSvg(previewRoute.arr.coordinates, MAP_WIDTH, MAP_HEIGHT, MAP_PADDING);
                return (
                  <g>
                    <path
                      d={generateBezierPathD(dep, arr, 0.25)}
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="3"
                      strokeDasharray="12 6"
                      strokeLinecap="round"
                      className="route-flight-line"
                      style={{ filter: 'drop-shadow(0 0 8px rgba(212,175,55,0.7))' }}
                    />
                  </g>
                );
              })()}

              {/* Airport Markers */}
              {filteredAirports.map((ap) => {
                const { x, y } = coordToSvg(ap.coordinates, MAP_WIDTH, MAP_HEIGHT, MAP_PADDING);
                const isHovered = hoveredAirport === ap.id;
                const isSelected = plannerData.departureId === ap.id || plannerData.arrivalId === ap.id;
                const color = ap.isPrivate ? '#D4AF37' : '#3B82F6';
                return (
                  <g
                    key={ap.id}
                    transform={`translate(${x}, ${y})`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredAirport(ap.id)}
                    onMouseLeave={() => setHoveredAirport(null)}
                    onClick={() => handleAirportClick(ap.id)}
                  >
                    {(isHovered || isSelected) && (
                      <circle r="18" fill={color} opacity="0.15">
                        <animate attributeName="r" values="12;22;12" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    {ap.isPrivate ? (
                      <rect
                        x={isHovered ? -5.5 : -4}
                        y={isHovered ? -5.5 : -4}
                        width={isHovered ? 11 : 8}
                        height={isHovered ? 11 : 8}
                        rx="1.5"
                        fill={color}
                        stroke="#fff"
                        strokeWidth={isSelected ? 2 : 0.8}
                        style={{ filter: `drop-shadow(0 0 ${isHovered ? 6 : 3}px ${color})` }}
                        className="transition-all duration-200"
                      />
                    ) : (
                      <circle
                        r={isHovered ? 5.5 : 4}
                        fill={color}
                        stroke="#fff"
                        strokeWidth={isSelected ? 2 : 0.8}
                        style={{ filter: `drop-shadow(0 0 ${isHovered ? 6 : 3}px ${color})` }}
                        className="transition-all duration-200"
                      />
                    )}
                    {isSelected && (
                      <text
                        y="-12"
                        textAnchor="middle"
                        fill="#fff"
                        fontSize="11"
                        fontWeight="bold"
                        fontFamily="monospace"
                        className="pointer-events-none"
                        style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.8))' }}
                      >
                        {ap.iataCode}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Hovered Airport Tooltip */}
              {hoveredAirport && (() => {
                const ap = airports.find(a => a.id === hoveredAirport);
                if (!ap) return null;
                const { x, y } = coordToSvg(ap.coordinates, MAP_WIDTH, MAP_HEIGHT, MAP_PADDING);
                return (
                  <foreignObject x={x - 100} y={y + 12} width="200" height="auto">
                    <div className="bg-night-900/95 backdrop-blur-md border border-night-600 rounded-xl p-3 shadow-xl text-xs pointer-events-none">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-mono font-bold text-white">{ap.iataCode}</span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${ap.isPrivate ? 'bg-gold/25 text-gold-light' : 'bg-aviation/25 text-aviation-light'}`}>
                          {ap.isPrivate ? '私人' : '公共'}
                        </span>
                      </div>
                      <p className="text-titanium-200 font-medium truncate">{ap.name}</p>
                      <p className="text-titanium-400">{ap.city}, {ap.country}</p>
                      <div className="mt-2 pt-2 border-t border-night-700 flex items-center justify-between">
                        <span className="text-titanium-500">机位</span>
                        <span className={`font-mono font-bold ${ap.availableSlots <= 2 ? 'text-danger-light' : ap.availableSlots <= 4 ? 'text-warning-light' : 'text-success-light'}`}>
                          {ap.availableSlots}/{ap.totalSlots}
                        </span>
                      </div>
                    </div>
                  </foreignObject>
                );
              })()}

              {/* Parked Aircraft Markers */}
              {aircrafts.filter(a => a.status !== 'flying').map((ac) => {
                const airport = ac.currentAirportId ? airports.find(a => a.id === ac.currentAirportId) : null;
                if (!airport) return null;
                const { x, y } = coordToSvg(airport.coordinates, MAP_WIDTH, MAP_HEIGHT, MAP_PADDING);
                const offsetX = (Math.random() - 0.5) * 15;
                const offsetY = (Math.random() - 0.5) * 15;
                const color = ac.status === 'maintenance' ? '#EF4444' : ac.status === 'reserved' ? '#D4AF37' : '#7A8AA5';
                const isSelected = selectedAircraft === ac.id;
                return (
                  <g
                    key={ac.id}
                    transform={`translate(${x + offsetX}, ${y + offsetY})`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredAircraft(ac.id)}
                    onMouseLeave={() => setHoveredAircraft(null)}
                    onClick={() => setSelectedAircraft(isSelected ? null : ac.id)}
                  >
                    {(isSelected || hoveredAircraft === ac.id) && (
                      <circle r="10" fill={color} opacity="0.2" />
                    )}
                    <path
                      d="M 0 -4.5 L 1.5 1 L 3 1.3 L 1.2 1.6 L 0 4 L -1.2 1.6 L -3 1.3 L -1.5 1 Z"
                      fill={color}
                      stroke="#fff"
                      strokeWidth="0.5"
                      opacity={isSelected ? 1 : 0.9}
                      style={isSelected ? { filter: `drop-shadow(0 0 4px ${color})` } : {}}
                    />
                  </g>
                );
              })}
            </svg>

            {/* Map Controls */}
            <div className="absolute top-4 right-4 flex flex-col gap-2">
              <button className="w-10 h-10 rounded-xl bg-night-900/80 backdrop-blur-md border border-night-700/60 flex items-center justify-center text-titanium-200 hover:text-white hover:border-aviation/40 transition-all">
                +
              </button>
              <button className="w-10 h-10 rounded-xl bg-night-900/80 backdrop-blur-md border border-night-700/60 flex items-center justify-center text-titanium-200 hover:text-white hover:border-aviation/40 transition-all text-lg">
                −
              </button>
              <button className="w-10 h-10 rounded-xl bg-night-900/80 backdrop-blur-md border border-night-700/60 flex items-center justify-center text-titanium-200 hover:text-white hover:border-aviation/40 transition-all">
                <Navigation className="w-4 h-4" />
              </button>
            </div>

            {/* Selection Helper */}
            {(plannerData.departureId || plannerData.arrivalId) && (
              <div className="absolute top-4 left-4 flex items-center gap-3 px-4 py-2.5 rounded-xl bg-night-900/90 backdrop-blur-md border border-gold/30 shadow-glow-gold">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-gold shadow-[0_0_6px_rgba(212,175,55,0.8)]" />
                  <span className="text-xs text-titanium-300">
                    {plannerData.departureId && !plannerData.arrivalId
                      ? '已选择起飞机场，点击地图选择目的地'
                      : '航线已规划完成，点击右侧面板提交申请'}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setPlannerData(p => ({ ...p, departureId: '', arrivalId: '' }));
                    setSelectedRoute({ departureId: null, arrivalId: null });
                  }}
                  className="text-titanium-400 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Legend */}
            <div className="absolute bottom-4 left-4 p-3 rounded-xl bg-night-900/85 backdrop-blur-md border border-night-700/60 flex flex-wrap gap-x-5 gap-y-2">
              <LegendItem color="#3B82F6" shape="circle" label="公共机场" />
              <LegendItem color="#D4AF37" shape="square" label="私人机场" />
              <div className="flex items-center gap-2 text-xs">
                <div className="w-6 h-0.5 bg-gradient-to-r from-aviation via-aviation-light to-aviation rounded animate-pulse" />
                <span className="text-titanium-300">活跃航线</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Plane className="w-3.5 h-3.5 text-titanium-400" />
                <span className="text-titanium-300">停场飞机</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <Plane className="w-3.5 h-3.5 text-danger-light" />
                <span className="text-titanium-300">维修中</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel */}
        <div className="xl:col-span-1 flex flex-col gap-4 min-h-0">
          {/* Selected Aircraft Info */}
          {selectedAircraftData && (
            <div className="glass-card p-5 animate-slide-up">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-night-700 to-night-800 flex items-center justify-center border border-night-600">
                    <Plane className="w-6 h-6 text-aviation-light" />
                  </div>
                  <div>
                    <p className="font-mono font-bold text-white">{selectedAircraftData.tailNumber}</p>
                    <p className="text-xs text-titanium-400">{selectedAircraftData.model}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedAircraft(null)} className="text-titanium-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <StatusBadgeInline status={selectedAircraftData.status} />
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <InfoRow label="制造商" value={selectedAircraftData.manufacturer} />
                <InfoRow label="载客量" value={`${selectedAircraftData.capacity} 人`} />
                <InfoRow label="最大航程" value={`${(selectedAircraftData.rangeKm / 1000).toFixed(1)}k km`} />
                <InfoRow label="巡航速度" value={`${selectedAircraftData.cruiseSpeedKmh} km/h`} />
              </div>
              <div className="mt-4 pt-4 border-t border-night-700/50">
                <p className="text-xs text-titanium-500 mb-2">下次检修</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-night-700 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-warning to-danger-light rounded-full"
                      style={{ width: `${Math.min(100, 70)}%` }}
                    />
                  </div>
                  <span className="text-sm font-mono text-titanium-200 whitespace-nowrap">
                    {dayjs(selectedAircraftData.nextMaintenanceDate).format('MM/DD')}
                  </span>
                </div>
              </div>
              {selectedAircraftFlight && (
                <div className="mt-4 pt-4 border-t border-night-700/50">
                  <p className="text-xs text-titanium-500 mb-2">当前执行航班</p>
                  <div className="p-3 rounded-xl bg-aviation/10 border border-aviation/20">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono font-bold text-aviation-light">{selectedAircraftFlight.flightNumber}</span>
                      <span className="text-[10px] text-titanium-400">
                        {dayjs(selectedAircraftFlight.departureTime).diff(dayjs(), 'hour', true) < 0 ? '巡航中' : '即将起飞'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-titanium-200">{airports.find(a => a.id === selectedAircraftFlight.departureAirportId)?.iataCode}</span>
                      <ArrowRight className="w-3 h-3 text-aviation" />
                      <span className="font-mono text-titanium-200">{airports.find(a => a.id === selectedAircraftFlight.arrivalAirportId)?.iataCode}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Route Planner Panel */}
          {showPlanner && (
            <div className="glass-card p-5 animate-slide-up flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                    <RouteIcon className="w-4 h-4 text-gold-light" />
                    航线规划
                  </h3>
                  <p className="text-[11px] text-titanium-400 mt-0.5">完成规划后将自动提交至 8823 校验</p>
                </div>
                <button
                  onClick={() => { setShowPlanner(false); setSelectedRoute({ departureId: null, arrivalId: null }); }}
                  className="text-titanium-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto scrollbar-thin pr-1 -mr-1 space-y-4">
                {/* Route Info */}
                {previewRoute && (
                  <div className="p-4 rounded-xl bg-gradient-to-br from-gold/10 to-aviation/10 border border-gold/30">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-aviation/20 text-aviation-light">
                          <PlaneTakeoff className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-mono font-bold text-white">{previewRoute.dep.iataCode}</p>
                          <p className="text-[10px] text-titanium-400">{previewRoute.dep.city}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gold animate-pulse" />
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-mono font-bold text-white text-right">{previewRoute.arr.iataCode}</p>
                          <p className="text-[10px] text-titanium-400 text-right">{previewRoute.arr.city}</p>
                        </div>
                        <div className="p-2 rounded-lg bg-success/20 text-success-light">
                          <PlaneLanding className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-night-700/50">
                      <div>
                        <p className="text-[10px] text-titanium-500 mb-1">航线距离</p>
                        <p className="font-mono font-bold text-gold-light">{previewRoute.distanceKm.toLocaleString()} km</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-titanium-500 mb-1">预计飞行</p>
                        <p className="font-mono font-bold text-aviation-light">{previewRoute.durationHours} h</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Form Fields */}
                <div className="space-y-3">
                  <FormField label="起飞机场">
                    <select
                      className="select-field"
                      value={plannerData.departureId}
                      onChange={(e) => {
                        setPlannerData(p => ({ ...p, departureId: e.target.value }));
                        setSelectedRoute(r => ({ ...r, departureId: e.target.value || null }));
                      }}
                    >
                      <option value="">从地图选择或下拉...</option>
                      {airports.map(a => (
                        <option key={a.id} value={a.id}>{a.iataCode} - {a.name} ({a.city})</option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="目的机场">
                    <select
                      className="select-field"
                      value={plannerData.arrivalId}
                      onChange={(e) => {
                        setPlannerData(p => ({ ...p, arrivalId: e.target.value }));
                        setSelectedRoute(r => ({ ...r, arrivalId: e.target.value || null }));
                      }}
                    >
                      <option value="">从地图选择或下拉...</option>
                      {airports.filter(a => a.id !== plannerData.departureId).map(a => (
                        <option key={a.id} value={a.id}>{a.iataCode} - {a.name} ({a.city})</option>
                      ))}
                    </select>
                  </FormField>

                  <FormField label="首选机型 (可选)">
                    <select
                      className="select-field"
                      value={plannerData.aircraftId}
                      onChange={(e) => setPlannerData(p => ({ ...p, aircraftId: e.target.value }))}
                    >
                      <option value="">自动推荐最优机型</option>
                      {aircrafts.filter(a => a.status !== 'maintenance').map(a => (
                        <option key={a.id} value={a.id}>{a.tailNumber} - {a.model} ({a.capacity}座, {a.rangeKm}km)</option>
                      ))}
                    </select>
                  </FormField>

                  <div className="grid grid-cols-2 gap-3">
                    <FormField label="出发时间">
                      <input
                        type="datetime-local"
                        className="input-field text-sm"
                        value={plannerData.departureTime}
                        onChange={(e) => setPlannerData(p => ({ ...p, departureTime: e.target.value }))}
                      />
                    </FormField>
                    <FormField label="乘客数">
                      <input
                        type="number"
                        min="1"
                        max="30"
                        className="input-field"
                        value={plannerData.passengers}
                        onChange={(e) => setPlannerData(p => ({ ...p, passengers: parseInt(e.target.value) || 1 }))}
                      />
                    </FormField>
                  </div>

                  <FormField label="客户名称">
                    <input
                      type="text"
                      className="input-field"
                      placeholder="输入客户名称..."
                      value={plannerData.customerName}
                      onChange={(e) => setPlannerData(p => ({ ...p, customerName: e.target.value }))}
                    />
                  </FormField>
                </div>
              </div>

              {/* Submit */}
              <button
                onClick={handleSubmitRoute}
                disabled={!plannerData.departureId || !plannerData.arrivalId}
                className="mt-4 w-full btn-success flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <PlaneTakeoff className="w-4 h-4" />
                提交至 8823 调度校验
              </button>
            </div>
          )}

          {/* Active Flights List */}
          <div className="glass-card p-5 flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold text-white">活跃航线</h3>
              <span className="badge badge-flying">{activeFlights.length} 条</span>
            </div>
            <div className="flex-1 overflow-y-auto scrollbar-thin pr-1 -mr-1 space-y-3">
              {activeFlights.slice(0, 8).map(f => {
                const dep = airports.find(a => a.id === f.departureAirportId);
                const arr = airports.find(a => a.id === f.arrivalAirportId);
                const isEnroute = f.status === 'enroute';
                return (
                  <div
                    key={f.id}
                    className="p-3 rounded-xl bg-night-800/40 border border-night-700/40 hover:border-aviation/30 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`font-mono font-bold text-sm ${isEnroute ? 'text-aviation-light' : 'text-titanium-200'}`}>
                        {f.flightNumber}
                      </span>
                      <StatusBadgeInline status={f.status} />
                    </div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <div className="text-center">
                        <span className="font-mono font-semibold text-white">{dep?.iataCode}</span>
                        <p className="text-[10px] text-titanium-500">{dayjs(f.departureTime).format('HH:mm')}</p>
                      </div>
                      <div className="flex-1 px-2 flex flex-col items-center">
                        <div className="w-full h-1 rounded-full bg-night-700 relative overflow-hidden">
                          <div
                            className="absolute inset-y-0 left-0 bg-gradient-to-r from-aviation to-aviation-light rounded-full transition-all"
                            style={{ width: isEnroute ? `${40 + Math.random() * 30}%` : '2%' }}
                          />
                        </div>
                        <span className="text-[10px] text-titanium-500 mt-1 font-mono">{Math.round(f.distanceKm)}km</span>
                      </div>
                      <div className="text-center">
                        <span className="font-mono font-semibold text-white">{arr?.iataCode}</span>
                        <p className="text-[10px] text-titanium-500">{dayjs(f.arrivalTime).format('HH:mm')}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-titanium-500">
                      <span className="font-mono">{aircrafts.find(a => a.id === f.aircraftId)?.tailNumber}</span>
                      <Users className="w-3 h-3" /><span>{f.passengerCount}人</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function stats_total() {
  const state = useAppStore.getState();
  return state.aircrafts.filter(a => a.status !== 'maintenance').length;
}

function StatusBadgeInline({ status }: { status: string }) {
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
  };
  return <span className={`badge ${map[status] || 'badge-pending'} !py-0.5 !text-[10px]`}>{label[status] || status}</span>;
}

function LegendItem({ color, shape, label }: { color: string; shape: 'circle' | 'square'; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      {shape === 'circle' ? (
        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}80` }} />
      ) : (
        <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}80` }} />
      )}
      <span className="text-titanium-300">{label}</span>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2 rounded-lg bg-night-800/50">
      <p className="text-[10px] text-titanium-500 mb-0.5">{label}</p>
      <p className="text-xs font-semibold text-titanium-200">{value}</p>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[11px] font-medium text-titanium-400 mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}
