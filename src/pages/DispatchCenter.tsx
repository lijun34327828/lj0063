import { useState, useMemo } from 'react';
import {
  RadioTower,
  PlaneTakeoff,
  Users,
  MapPin,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  Wrench,
  RefreshCw,
  ChevronDown,
  ArrowRight,
  UserCheck,
  Building2,
  Plane,
  ShieldCheck,
  X,
  Filter,
  Search,
  UserPlus,
  Send,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Zap,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { runFullValidation } from '@/utils/validation';
import type { FlightRequest, ValidationIssue } from '@/types';
import dayjs from 'dayjs';

const STATUS_FILTERS = ['all', 'pending', 'validating', 'approved', 'rejected'] as const;

export default function DispatchCenter() {
  const {
    flightRequests,
    airports,
    aircrafts,
    crews,
    flights,
    maintenances,
    crewSchedules,
    approveRequest,
    rejectRequest,
    revalidateRequest,
    submitRequest,
  } = useAppStore();

  const [statusFilter, setStatusFilter] = useState<typeof STATUS_FILTERS[number]>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [rejectReason, setRejectReason] = useState({ open: false, id: '', reason: '' });

  const [newRequest, setNewRequest] = useState({
    customerName: '',
    departureAirportId: '',
    arrivalAirportId: '',
    requestedDeparture: dayjs().add(1, 'day').hour(10).minute(0).format('YYYY-MM-DDTHH:mm'),
    passengerCount: 4,
    preferredAircraftId: '',
    assignedCrewIds: [] as string[],
  });

  const filteredRequests = useMemo(() => {
    return flightRequests
      .filter((r) => statusFilter === 'all' ? true : r.status === statusFilter)
      .filter((r) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (
          r.customerName.toLowerCase().includes(q) ||
          r.requestNumber.toLowerCase().includes(q) ||
          (airports.find(a => a.id === r.departureAirportId)?.iataCode || '').toLowerCase().includes(q) ||
          (airports.find(a => a.id === r.arrivalAirportId)?.iataCode || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => dayjs(b.createdAt).valueOf() - dayjs(a.createdAt).valueOf());
  }, [flightRequests, statusFilter, searchQuery, airports]);

  const stats = useMemo(() => ({
    all: flightRequests.length,
    pending: flightRequests.filter(r => r.status === 'pending').length,
    validating: flightRequests.filter(r => r.status === 'validating').length,
    approved: flightRequests.filter(r => r.status === 'approved').length,
    rejected: flightRequests.filter(r => r.status === 'rejected').length,
  }), [flightRequests]);

  const selectedData = selectedRequest
    ? flightRequests.find(r => r.id === selectedRequest)
    : null;

  function handleApprove(id: string) {
    approveRequest(id);
    setSelectedRequest(null);
  }

  function handleRejectSubmit() {
    if (rejectReason.id && rejectReason.reason) {
      rejectRequest(rejectReason.id, rejectReason.reason);
      setRejectReason({ open: false, id: '', reason: '' });
      setSelectedRequest(null);
    }
  }

  function handleSubmitNewRequest() {
    if (!newRequest.departureAirportId || !newRequest.arrivalAirportId) return;
    submitRequest({
      ...newRequest,
      requestedDeparture: dayjs(newRequest.requestedDeparture).format('YYYY-MM-DD HH:mm:ss'),
    });
    setShowCreateModal(false);
    setNewRequest({
      customerName: '',
      departureAirportId: '',
      arrivalAirportId: '',
      requestedDeparture: dayjs().add(1, 'day').hour(10).minute(0).format('YYYY-MM-DDTHH:mm'),
      passengerCount: 4,
      preferredAircraftId: '',
      assignedCrewIds: [],
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1.5">
            <RadioTower className="w-6 h-6 text-gold-light" />
            <h1 className="page-title">8823 调度控制中心</h1>
            <span className="badge badge-reserved">AUTO-VALIDATION</span>
          </div>
          <p className="text-sm text-titanium-400">
            航线申请审核 · 机组排班校验 · 机场空位核查 · 飞机适航性检测 · 四重智能校验引擎
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => flightRequests.forEach(r => revalidateRequest(r.id))}
            className="btn-secondary flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            全量重校验
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <PlaneTakeoff className="w-4 h-4" />
            新建调度申请
          </button>
        </div>
      </div>

      {/* Stats Tabs */}
      <div className="flex flex-wrap gap-3">
        {STATUS_FILTERS.map((s) => {
          const count = stats[s === 'all' ? 'all' : s];
          const isActive = statusFilter === s;
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-5 py-3 rounded-xl font-semibold transition-all flex items-center gap-3 ${
                isActive
                  ? 'bg-gradient-to-r from-gold/20 to-aviation/20 text-white border border-gold/40 shadow-glow-gold'
                  : 'bg-night-800/50 text-titanium-300 border border-night-700/50 hover:bg-night-700/50 hover:border-night-600'
              }`}
            >
              <span>
                {s === 'all' ? '全部申请' :
                 s === 'pending' ? '待校验' :
                 s === 'validating' ? '校验中' :
                 s === 'approved' ? '已通过' : '已驳回'}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                isActive ? 'bg-gold/25 text-gold-light' : 'bg-night-700 text-titanium-300'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="glass-card p-4 flex flex-col md:flex-row items-stretch md:items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-400" />
          <input
            placeholder="搜索申请编号、客户名称、机场代码..."
            className="input-field pl-11"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3 text-sm text-titanium-400">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-success" />
            <span>校验通过</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-warning" />
            <span>有警告</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-danger" />
            <span>未通过</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Request List */}
        <div className={`xl:col-span-2 glass-card p-0 overflow-hidden flex flex-col ${selectedRequest ? 'hidden xl:flex' : ''}`}>
          <div className="p-4 border-b border-night-700/50 flex items-center justify-between">
            <h2 className="font-display font-semibold text-white">申请列表</h2>
            <span className="text-xs text-titanium-400">{filteredRequests.length} 条记录</span>
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            {filteredRequests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <RadioTower className="w-16 h-16 text-titanium-500/30 mb-4" />
                <p className="text-titanium-400">暂无匹配的申请</p>
              </div>
            ) : (
              filteredRequests.map((req) => (
                <RequestCard
                  key={req.id}
                  req={req}
                  onClick={() => setSelectedRequest(req.id)}
                  airports={airports}
                  aircrafts={aircrafts}
                  isSelected={selectedRequest === req.id}
                />
              ))
            )}
          </div>
        </div>

        {/* Request Detail */}
        <div className={`xl:col-span-3 glass-card p-0 overflow-hidden flex flex-col ${!selectedRequest ? 'hidden xl:flex' : ''}`}>
          {!selectedData ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-gold/20 to-aviation/20 flex items-center justify-center mb-6">
                <RadioTower className="w-12 h-12 text-gold-light" />
              </div>
              <h3 className="font-display text-2xl font-bold text-white mb-2">选择调度申请</h3>
              <p className="text-titanium-400 max-w-md">
                点击左侧列表中的申请，查看详细的四重校验结果、航线信息，并进行审批操作
              </p>
              <div className="mt-8 grid grid-cols-4 gap-4 max-w-lg">
                {[
                  { icon: UserCheck, label: '机组校验', desc: 'FAA休息规范' },
                  { icon: Building2, label: '机场校验', desc: '机位资源核查' },
                  { icon: ShieldCheck, label: '适航校验', desc: '检修周期检查' },
                  { icon: Zap, label: '航线校验', desc: '航程机型匹配' },
                ].map((item) => (
                  <div key={item.label} className="p-4 rounded-xl bg-night-800/50 border border-night-700/50">
                    <item.icon className="w-6 h-6 text-aviation-light mx-auto mb-2" />
                    <p className="text-xs font-semibold text-white">{item.label}</p>
                    <p className="text-[10px] text-titanium-500 mt-0.5">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Detail Header */}
              <div className="p-5 border-b border-night-700/50 flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <span className="font-mono font-bold text-gold-light">{selectedData.requestNumber}</span>
                    <StatusBadge status={selectedData.status} />
                    <ScoreBadge score={selectedData.validationResult.score} passed={selectedData.validationResult.passed} />
                  </div>
                  <h2 className="text-xl font-bold text-white mb-1">{selectedData.customerName}</h2>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-titanium-400">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      提交: {dayjs(selectedData.createdAt).format('YYYY-MM-DD HH:mm')}
                    </span>
                    {selectedData.customerContact && (
                      <span>{selectedData.customerContact}</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="xl:hidden text-titanium-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Route Summary */}
              <div className="p-5 bg-gradient-to-r from-night-800/60 via-night-800/40 to-night-800/60 border-b border-night-700/30">
                <div className="flex items-stretch gap-4">
                  <div className="flex-1 p-4 rounded-xl bg-night-900/40 border border-aviation/20">
                    <div className="flex items-center gap-2 mb-2">
                      <PlaneTakeoff className="w-4 h-4 text-aviation-light" />
                      <span className="text-xs text-titanium-400">起飞</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-2xl font-bold text-white">
                        {airports.find(a => a.id === selectedData.departureAirportId)?.iataCode}
                      </span>
                      <span className="text-sm text-titanium-300">
                        {airports.find(a => a.id === selectedData.departureAirportId)?.city}
                      </span>
                    </div>
                    <p className="text-xs text-titanium-500 mt-1 truncate">
                      {airports.find(a => a.id === selectedData.departureAirportId)?.name}
                    </p>
                    <div className="mt-3 pt-3 border-t border-night-700/50">
                      <p className="text-[10px] text-titanium-500">计划起飞</p>
                      <p className="font-mono text-sm font-semibold text-aviation-light">
                        {dayjs(selectedData.requestedDeparture).format('YYYY-MM-DD HH:mm')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center py-2 px-1">
                    <div className="relative">
                      <ArrowRight className="w-10 h-10 text-gold-light/40" />
                      <Plane className="w-5 h-5 text-gold absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45" />
                    </div>
                    {selectedData.requestedReturn && (
                      <div className="mt-4 text-center">
                        <p className="text-[10px] text-titanium-500">有返程</p>
                        <p className="font-mono text-xs text-titanium-300">
                          {dayjs(selectedData.requestedReturn).format('MM/DD')}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 p-4 rounded-xl bg-night-900/40 border border-success/20">
                    <div className="flex items-center gap-2 mb-2">
                      <PlaneLandingCustom className="w-4 h-4 text-success-light" />
                      <span className="text-xs text-titanium-400">到达</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-2xl font-bold text-white">
                        {airports.find(a => a.id === selectedData.arrivalAirportId)?.iataCode}
                      </span>
                      <span className="text-sm text-titanium-300">
                        {airports.find(a => a.id === selectedData.arrivalAirportId)?.city}
                      </span>
                    </div>
                    <p className="text-xs text-titanium-500 mt-1 truncate">
                      {airports.find(a => a.id === selectedData.arrivalAirportId)?.name}
                    </p>
                    <div className="mt-3 pt-3 border-t border-night-700/50 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-titanium-500">乘客</p>
                        <p className="font-mono text-sm font-semibold text-titanium-200">
                          {selectedData.passengerCount} 人
                        </p>
                      </div>
                      {selectedData.preferredAircraftId && (
                        <div className="text-right">
                          <p className="text-[10px] text-titanium-500">首选机型</p>
                          <p className="font-mono text-sm font-semibold text-gold-light">
                            {aircrafts.find(a => a.id === selectedData.preferredAircraftId)?.tailNumber}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Validation Results */}
              <div className="flex-1 overflow-y-auto scrollbar-thin p-5 space-y-5">
                <h3 className="font-display font-semibold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-gold" />
                  8823 四重校验结果
                </h3>

                {[
                  { key: 'crewCheck', label: '机组人员休息合规校验', icon: UserCheck, color: 'aviation' },
                  { key: 'airportCheck', label: '起降机场空位资源校验', icon: Building2, color: 'success' },
                  { key: 'aircraftCheck', label: '飞机适航性与检修校验', icon: ShieldCheck, color: 'gold' },
                  { key: 'routeCheck', label: '航线航程与机型匹配校验', icon: Zap, color: 'warning' },
                ].map((check) => {
                  const passed = selectedData.validationResult[check.key as keyof typeof selectedData.validationResult] as boolean;
                  const relatedIssues = selectedData.validationResult.issues.filter(
                    (i) => i.category === (check.key.replace('Check', '') as any)
                  );
                  return (
                    <ValidationCheckCard
                      key={check.key}
                      label={check.label}
                      icon={check.icon}
                      color={check.color as any}
                      passed={passed}
                      issues={relatedIssues}
                    />
                  );
                })}

                {/* All Issues Summary */}
                {selectedData.validationResult.issues.length > 0 && (
                  <div className="mt-6">
                    <h4 className="text-sm font-semibold text-titanium-200 mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-warning-light" />
                      全部问题清单 ({selectedData.validationResult.issues.length})
                    </h4>
                    <div className="space-y-2">
                      {selectedData.validationResult.issues.map((issue, i) => (
                        <IssueRow key={i} issue={issue} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Special Requirements */}
                {selectedData.specialRequirements && (
                  <div className="mt-6 p-4 rounded-xl bg-night-800/50 border border-night-700/50">
                    <h4 className="text-xs font-semibold text-titanium-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <MessageSquare className="w-3.5 h-3.5" />
                      特殊要求
                    </h4>
                    <p className="text-sm text-titanium-200">{selectedData.specialRequirements}</p>
                  </div>
                )}

                {/* Notes */}
                {selectedData.notes && (
                  <div className="mt-4 p-4 rounded-xl bg-danger/5 border border-danger/20">
                    <h4 className="text-xs font-semibold text-danger-light uppercase tracking-wider mb-2 flex items-center gap-2">
                      <Info className="w-3.5 h-3.5" />
                      审批备注
                    </h4>
                    <p className="text-sm text-titanium-200">{selectedData.notes}</p>
                  </div>
                )}
              </div>

              {/* Action Footer */}
              {(selectedData.status === 'pending' || selectedData.status === 'validating') && (
                <div className="p-5 border-t border-night-700/50 bg-night-900/40 flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => revalidateRequest(selectedData.id)}
                    className="btn-secondary flex-1 flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    重新校验
                  </button>
                  <button
                    onClick={() => setRejectReason({ open: true, id: selectedData.id, reason: '' })}
                    className="btn-danger flex-1 flex items-center justify-center gap-2"
                  >
                    <ThumbsDown className="w-4 h-4" />
                    驳回申请
                  </button>
                  <button
                    onClick={() => handleApprove(selectedData.id)}
                    disabled={!selectedData.validationResult.passed}
                    className="btn-success flex-[2] flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ThumbsUp className="w-4 h-4" />
                    批准通过 · 同步排班
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Reject Modal */}
      {rejectReason.open && (
        <Modal onClose={() => setRejectReason({ open: false, id: '', reason: '' })} title="驳回调度申请">
          <p className="text-sm text-titanium-400 mb-4">请填写驳回原因，此信息将发送给客户服务团队。</p>
          <textarea
            className="input-field min-h-[120px] resize-none"
            placeholder="请详细说明驳回原因..."
            value={rejectReason.reason}
            onChange={(e) => setRejectReason(r => ({ ...r, reason: e.target.value }))}
          />
          <div className="flex gap-3 mt-5">
            <button
              onClick={() => setRejectReason({ open: false, id: '', reason: '' })}
              className="btn-secondary flex-1"
            >
              取消
            </button>
            <button
              onClick={handleRejectSubmit}
              disabled={!rejectReason.reason}
              className="btn-danger flex-1 flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              确认驳回
            </button>
          </div>
        </Modal>
      )}

      {/* Create Request Modal */}
      {showCreateModal && (
        <Modal onClose={() => setShowCreateModal(false)} title="新建调度申请">
          <div className="space-y-4">
            <FormField label="客户名称 *">
              <input
                className="input-field"
                placeholder="输入客户名称"
                value={newRequest.customerName}
                onChange={(e) => setNewRequest(r => ({ ...r, customerName: e.target.value }))}
              />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="起飞机场 *">
                <select
                  className="select-field"
                  value={newRequest.departureAirportId}
                  onChange={(e) => setNewRequest(r => ({ ...r, departureAirportId: e.target.value }))}
                >
                  <option value="">请选择...</option>
                  {airports.map(a => (
                    <option key={a.id} value={a.id}>{a.iataCode} - {a.city}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="目的机场 *">
                <select
                  className="select-field"
                  value={newRequest.arrivalAirportId}
                  onChange={(e) => setNewRequest(r => ({ ...r, arrivalAirportId: e.target.value }))}
                >
                  <option value="">请选择...</option>
                  {airports.filter(a => a.id !== newRequest.departureAirportId).map(a => (
                    <option key={a.id} value={a.id}>{a.iataCode} - {a.city}</option>
                  ))}
                </select>
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="出发时间 *">
                <input
                  type="datetime-local"
                  className="input-field"
                  value={newRequest.requestedDeparture}
                  onChange={(e) => setNewRequest(r => ({ ...r, requestedDeparture: e.target.value }))}
                />
              </FormField>
              <FormField label="乘客人数">
                <input
                  type="number"
                  min="1"
                  className="input-field"
                  value={newRequest.passengerCount}
                  onChange={(e) => setNewRequest(r => ({ ...r, passengerCount: parseInt(e.target.value) || 1 }))}
                />
              </FormField>
            </div>
            <FormField label="首选飞机 (可选)">
              <select
                className="select-field"
                value={newRequest.preferredAircraftId}
                onChange={(e) => setNewRequest(r => ({ ...r, preferredAircraftId: e.target.value }))}
              >
                <option value="">自动推荐最优机型</option>
                {aircrafts.filter(a => a.status !== 'maintenance').map(a => (
                  <option key={a.id} value={a.id}>{a.tailNumber} - {a.model} ({a.capacity}座)</option>
                ))}
              </select>
            </FormField>
          </div>
          <div className="flex gap-3 mt-6">
            <button onClick={() => setShowCreateModal(false)} className="btn-secondary flex-1">取消</button>
            <button
              onClick={handleSubmitNewRequest}
              disabled={!newRequest.customerName || !newRequest.departureAirportId || !newRequest.arrivalAirportId}
              className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              提交校验
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function RequestCard({
  req,
  onClick,
  airports,
  aircrafts,
  isSelected,
}: {
  req: FlightRequest;
  onClick: () => void;
  airports: any[];
  aircrafts: any[];
  isSelected: boolean;
}) {
  const dep = airports.find(a => a.id === req.departureAirportId);
  const arr = airports.find(a => a.id === req.arrivalAirportId);
  const hasErrors = req.validationResult.issues.some(i => i.type === 'error');
  const hasWarnings = req.validationResult.issues.some(i => i.type === 'warning');

  return (
    <div
      onClick={onClick}
      className={`p-4 border-b border-night-700/30 cursor-pointer transition-all hover:bg-night-800/50 ${
        isSelected ? 'bg-night-800/70 border-l-4 border-l-gold' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <span className="font-mono text-xs font-bold text-titanium-400">{req.requestNumber}</span>
          <p className="font-semibold text-white text-sm mt-0.5 truncate">{req.customerName}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <StatusBadge status={req.status} small />
          {hasErrors ? (
            <div className="w-5 h-5 rounded-full bg-danger/20 text-danger-light flex items-center justify-center" title="有错误">
              <XCircle className="w-3 h-3" />
            </div>
          ) : hasWarnings ? (
            <div className="w-5 h-5 rounded-full bg-warning/20 text-warning-light flex items-center justify-center" title="有警告">
              <AlertTriangle className="w-3 h-3" />
            </div>
          ) : (
            <div className="w-5 h-5 rounded-full bg-success/20 text-success-light flex items-center justify-center" title="通过">
              <CheckCircle2 className="w-3 h-3" />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 p-2 rounded-lg bg-aviation/10 text-center">
          <span className="font-mono text-sm font-bold text-white">{dep?.iataCode}</span>
          <p className="text-[10px] text-titanium-400 truncate">{dep?.city}</p>
        </div>
        <div className="flex flex-col items-center">
          <ArrowRight className="w-4 h-4 text-gold/60" />
          <span className="text-[9px] text-titanium-500 font-mono mt-0.5">
            {req.validationResult.score}分
          </span>
        </div>
        <div className="flex-1 p-2 rounded-lg bg-success/10 text-center">
          <span className="font-mono text-sm font-bold text-white">{arr?.iataCode}</span>
          <p className="text-[10px] text-titanium-400 truncate">{arr?.city}</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-titanium-500">
        <span className="flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {dayjs(req.requestedDeparture).format('MM/DD HH:mm')}
        </span>
        <span className="flex items-center gap-1">
          <Users className="w-3 h-3" />
          {req.passengerCount}人
        </span>
        {req.preferredAircraftId && (
          <span className="flex items-center gap-1">
            <Plane className="w-3 h-3" />
            {aircrafts.find(a => a.id === req.preferredAircraftId)?.tailNumber}
          </span>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status, small }: { status: string; small?: boolean }) {
  const map: Record<string, { cls: string; icon: any; label: string }> = {
    pending: { cls: 'badge-pending', icon: Clock, label: '待校验' },
    validating: { cls: 'badge-validating', icon: RefreshCw, label: '校验中' },
    approved: { cls: 'badge-approved', icon: CheckCircle2, label: '已通过' },
    rejected: { cls: 'badge-rejected', icon: XCircle, label: '已驳回' },
    cancelled: { cls: 'badge-rejected', icon: XCircle, label: '已取消' },
  };
  const cfg = map[status] || map.pending;
  return (
    <span className={`badge ${cfg.cls} ${small ? '!text-[10px] !px-2 !py-0.5' : ''}`}>
      <cfg.icon className={`${small ? 'w-2.5 h-2.5' : 'w-3 h-3'}`} />
      {cfg.label}
    </span>
  );
}

function ScoreBadge({ score, passed }: { score: number; passed: boolean }) {
  const color = passed ? (score >= 90 ? 'success' : score >= 70 ? 'warning' : 'aviation') : 'danger';
  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold font-mono ${
      passed
        ? color === 'success' ? 'bg-success/15 border-success/40 text-success-light'
          : color === 'warning' ? 'bg-warning/15 border-warning/40 text-warning-light'
          : 'bg-aviation/15 border-aviation/40 text-aviation-light'
        : 'bg-danger/15 border-danger/40 text-danger-light'
    }`}>
      <ShieldCheck className="w-3 h-3" />
      {score}分
    </div>
  );
}

function ValidationCheckCard({
  label,
  icon: Icon,
  color,
  passed,
  issues,
}: {
  label: string;
  icon: any;
  color: 'aviation' | 'success' | 'gold' | 'warning';
  passed: boolean;
  issues: ValidationIssue[];
}) {
  const [expanded, setExpanded] = useState(issues.length > 0 && !passed);
  const errors = issues.filter(i => i.type === 'error').length;
  const warnings = issues.filter(i => i.type === 'warning').length;

  return (
    <div
      className={`rounded-xl border overflow-hidden transition-all ${
        passed
          ? `bg-${color}/5 border-${color}/30`
          : 'bg-danger/5 border-danger/30'
      }`}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center gap-4 text-left"
      >
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
          passed ? `bg-${color}/20 text-${color === 'gold' ? 'gold' : color}-light` : 'bg-danger/20 text-danger-light'
        }`}>
          <Icon className="w-6 h-6" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className={`font-semibold text-sm ${passed ? 'text-white' : 'text-danger-light'}`}>
            {label}
          </h4>
          <div className="flex items-center gap-3 mt-1 text-xs">
            {passed ? (
              <span className="text-success-light flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                校验通过
              </span>
            ) : (
              <>
                {errors > 0 && (
                  <span className="text-danger-light flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" />
                    {errors} 个错误
                  </span>
                )}
                {warnings > 0 && (
                  <span className="text-warning-light flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {warnings} 个警告
                  </span>
                )}
              </>
            )}
            {issues.length === 0 && passed && (
              <span className="text-titanium-500">无异常项</span>
            )}
          </div>
        </div>
        <ChevronDown className={`w-5 h-5 text-titanium-400 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>
      {expanded && issues.length > 0 && (
        <div className="px-4 pb-4 space-y-2 border-t border-night-700/40 pt-3">
          {issues.map((issue, i) => (
            <IssueRow key={i} issue={issue} compact />
          ))}
        </div>
      )}
    </div>
  );
}

function IssueRow({ issue, compact }: { issue: ValidationIssue; compact?: boolean }) {
  const cfg = {
    error: { bg: 'bg-danger/10', border: 'border-danger/30', text: 'text-danger-light', icon: XCircle, label: '错误' },
    warning: { bg: 'bg-warning/10', border: 'border-warning/30', text: 'text-warning-light', icon: AlertTriangle, label: '警告' },
    info: { bg: 'bg-aviation/10', border: 'border-aviation/30', text: 'text-aviation-light', icon: Info, label: '提示' },
  }[issue.type];

  return (
    <div className={`${cfg.bg} border ${cfg.border} ${compact ? 'p-2.5' : 'p-3'} rounded-lg`}>
      <div className="flex items-start gap-2.5">
        <div className={`${cfg.text} shrink-0 mt-0.5`}>
          <cfg.icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${cfg.text}`}>{cfg.label}</span>
            <span className="text-[10px] text-titanium-500 px-2 py-0.5 rounded bg-night-800/50">
              {({ crew: '机组', airport: '机场', aircraft: '飞机', route: '航线' } as any)[issue.category]}
            </span>
          </div>
          <p className="text-sm text-titanium-200 leading-relaxed">{issue.message}</p>
          {issue.suggestion && (
            <p className={`text-xs mt-2 flex items-start gap-1.5 ${cfg.text}`}>
              <CheckCircle2 className="w-3 h-3 shrink-0 mt-0.5" />
              <span>建议: {issue.suggestion}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function PlaneLandingCustom({ className }: { className?: string }) {
  return <Plane className={`${className} rotate-180 scale-x-[-1]`} />;
}

function Modal({
  children,
  onClose,
  title,
}: {
  children: React.ReactNode;
  onClose: () => void;
  title: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg glass-card p-6 animate-slide-up max-h-[90vh] overflow-y-auto scrollbar-thin">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display text-xl font-bold text-white">{title}</h3>
          <button onClick={onClose} className="text-titanium-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-titanium-400 mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}
