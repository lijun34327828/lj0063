import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Globe2,
  CalendarClock,
  RadioTower,
  Plane,
  Users,
  Bell,
  Search,
  Settings,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import dayjs from 'dayjs';

const navItems = [
  { path: '/', icon: LayoutDashboard, label: '仪表盘', module: '' },
  { path: '/map', icon: Globe2, label: '航线地图 (3823)', module: '3823' },
  { path: '/dispatch', icon: RadioTower, label: '调度中心 (8823)', module: '8823' },
  { path: '/schedule', icon: CalendarClock, label: '排班看板', module: '' },
  { path: '/fleet', icon: Plane, label: '机队管理', module: '' },
  { path: '/crew', icon: Users, label: '机组管理', module: '' },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { alerts, stats, acknowledgeAlert } = useAppStore();
  const unreadAlerts = alerts.filter(a => !a.acknowledged);

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-night-700/60 bg-night-900/70 backdrop-blur-xl transition-all duration-300 ${
          sidebarOpen ? 'w-72' : 'w-20'
        }`}
      >
        {/* Logo */}
        <div className="h-20 flex items-center px-5 border-b border-night-700/60">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-aviation via-aviation-dark to-night-800 flex items-center justify-center shadow-glow-blue shrink-0">
              <Plane className="w-5 h-5 text-white" strokeWidth={2.5} />
              <div className="absolute -inset-1 rounded-xl bg-aviation/20 blur-md -z-10" />
            </div>
            {sidebarOpen && (
              <div className="flex flex-col">
                <span className="font-display text-lg font-bold text-white tracking-wide">SKYNET</span>
                <span className="text-[10px] text-titanium-400 tracking-widest uppercase">Private Aviation Ops</span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto scrollbar-thin">
          {sidebarOpen && (
            <p className="px-4 py-2 text-[10px] font-semibold text-titanium-500 uppercase tracking-widest">
              控制台
            </p>
          )}
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `sidebar-link group ${isActive ? 'sidebar-link-active' : ''} ${
                  !sidebarOpen ? 'justify-center px-0' : ''
                }`
              }
            >
              <div className="relative">
                <item.icon
                  className={`w-5 h-5 shrink-0 ${
                    sidebarOpen ? '' : 'w-6 h-6'
                  } group-hover:text-aviation-light transition-colors`}
                />
                {item.module && sidebarOpen && (
                  <span className="absolute -top-1.5 -right-4 text-[8px] font-bold px-1 py-0.5 rounded bg-aviation/25 text-aviation-light">
                    {item.module}
                  </span>
                )}
              </div>
              {sidebarOpen && (
                <div className="flex-1 flex items-center justify-between">
                  <span className="font-medium text-sm">{item.label}</span>
                  {item.module && !sidebarOpen && (
                    <span className="text-[8px] font-bold px-1 py-0.5 rounded bg-aviation/25 text-aviation-light">
                      {item.module}
                    </span>
                  )}
                </div>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Collapse Toggle */}
        <div className="p-4 border-t border-night-700/60">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="sidebar-link group !py-2 w-full justify-center"
          >
            <ChevronRight
              className={`w-5 h-5 transition-transform duration-300 ${
                sidebarOpen ? 'rotate-180' : ''
              }`}
            />
            {sidebarOpen && <span className="text-sm">收起菜单</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-night-700/60 bg-night-900/95 backdrop-blur-xl transition-transform duration-300 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-20 flex items-center justify-between px-5 border-b border-night-700/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-aviation to-aviation-dark flex items-center justify-center shadow-glow-blue">
              <Plane className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display text-lg font-bold text-white">SKYNET</span>
              <p className="text-[10px] text-titanium-400 tracking-widest">PRIVATE AVIATION</p>
            </div>
          </div>
          <button onClick={() => setMobileOpen(false)}>
            <X className="w-6 h-6 text-titanium-300" />
          </button>
        </div>
        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `sidebar-link group ${isActive ? 'sidebar-link-active' : ''}`
              }
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium text-sm">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-20 bg-night-900/40 backdrop-blur-md border-b border-night-700/60 sticky top-0 z-30">
          <div className="h-full flex items-center justify-between px-6 gap-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl hover:bg-night-700/50 text-titanium-200"
              >
                <Menu className="w-6 h-6" />
              </button>
              <div className="relative hidden md:block flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-titanium-400" />
                <input
                  type="text"
                  placeholder="搜索飞机、机组、机场、航班号..."
                  className="input-field pl-11 pr-4 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* DateTime */}
              <div className="hidden xl:flex items-center gap-2 px-4 py-2 rounded-xl bg-night-800/60 border border-night-700/50">
                <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                <div className="flex flex-col">
                  <span className="font-mono text-sm text-white font-semibold">
                    {dayjs().format('HH:mm:ss')}
                  </span>
                  <span className="text-[10px] text-titanium-400">
                    UTC {dayjs().format('Z')} · {dayjs().format('MMM D, YYYY')}
                  </span>
                </div>
              </div>

              {/* Alerts */}
              <div className="relative group">
                <button className="relative p-2.5 rounded-xl bg-night-800/60 border border-night-700/50 hover:border-danger/40 transition-colors">
                  <Bell className="w-5 h-5 text-titanium-200" />
                  {unreadAlerts.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center shadow-glow-red">
                      {unreadAlerts.length}
                    </span>
                  )}
                </button>

                {/* Alert Dropdown */}
                <div className="absolute right-0 top-full mt-2 w-96 glass-card opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                  <div className="p-4 border-b border-night-700/50 flex items-center justify-between">
                    <h3 className="font-semibold text-white">告警中心</h3>
                    {unreadAlerts.length > 0 && (
                      <button
                        onClick={() => useAppStore.getState().acknowledgeAllAlerts()}
                        className="text-xs text-aviation-light hover:text-aviation transition-colors"
                      >
                        全部已读
                      </button>
                    )}
                  </div>
                  <div className="max-h-96 overflow-y-auto scrollbar-thin">
                    {unreadAlerts.length === 0 ? (
                      <div className="p-8 text-center text-titanium-400 text-sm">
                        暂无新告警
                      </div>
                    ) : (
                      unreadAlerts.slice(0, 5).map((alert) => (
                        <div
                          key={alert.id}
                          onClick={() => acknowledgeAlert(alert.id)}
                          className="p-4 border-b border-night-700/30 hover:bg-night-700/30 cursor-pointer transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                                alert.severity === 'critical'
                                  ? 'bg-danger shadow-glow-red'
                                  : alert.severity === 'warning'
                                  ? 'bg-warning'
                                  : 'bg-aviation'
                              }`}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-medium text-white truncate">
                                  {alert.title}
                                </span>
                                <span className="text-[10px] text-titanium-400 shrink-0">
                                  {dayjs(alert.timestamp).fromNow()}
                                </span>
                              </div>
                              <p className="text-xs text-titanium-300 mt-1 line-clamp-2">
                                {alert.message}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Stats Mini */}
              <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-xl bg-gradient-to-r from-night-800/80 to-night-800/40 border border-night-700/50">
                <div className="flex items-center gap-1.5 px-2 py-1">
                  <div className="w-2 h-2 rounded-full bg-aviation animate-pulse" />
                  <span className="text-xs font-semibold text-titanium-200">
                    {stats.flyingAircraft}
                  </span>
                </div>
                <div className="w-px h-5 bg-night-600" />
                <div className="flex items-center gap-1.5 px-2 py-1">
                  <div className="w-2 h-2 rounded-full bg-success" />
                  <span className="text-xs font-semibold text-titanium-200">
                    {stats.availableAircraft}
                  </span>
                </div>
                <div className="w-px h-5 bg-night-600" />
                <div className="flex items-center gap-1.5 px-2 py-1">
                  <div className="w-2 h-2 rounded-full bg-danger animate-pulse" />
                  <span className="text-xs font-semibold text-titanium-200">
                    {stats.maintenanceAircraft}
                  </span>
                </div>
              </div>

              {/* Settings */}
              <button className="p-2.5 rounded-xl bg-night-800/60 border border-night-700/50 hover:border-aviation/40 transition-colors">
                <Settings className="w-5 h-5 text-titanium-200" />
              </button>

              {/* User Avatar */}
              <div className="flex items-center gap-3 pl-3 border-l border-night-700/50">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold to-gold-dark flex items-center justify-center text-night-900 font-bold shadow-glow-gold">
                  SC
                </div>
                <div className="hidden xl:flex flex-col">
                  <span className="text-sm font-semibold text-white">调度长</span>
                  <span className="text-[10px] text-titanium-400">首席运营官</span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
