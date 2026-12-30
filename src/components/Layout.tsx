import React, { useState } from 'react';
import {
  Bell,
  Bot,
  CheckSquare,
  FileBarChart2,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export type NavTab =
  | 'dashboard'
  | 'tasks'
  | 'workflows'
  | 'approvals'
  | 'assistant'
  | 'reports'
  | 'notifications'
  | 'settings';

interface LayoutProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  children: React.ReactNode;
}

export function Layout({ activeTab, onTabChange, children }: LayoutProps) {
  const { currentUser, notifications, approvals, logout, isDemoMode, markNotificationRead, markAllNotificationsRead } =
    useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'Pending').length;

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    roles?: Array<'admin' | 'manager' | 'employee'>;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tasks', label: 'Smart Tasks', icon: CheckSquare },
    { id: 'workflows', label: 'Workflows', icon: GitBranch, roles: ['admin', 'manager'] },
    { id: 'approvals', label: 'Approvals', icon: ShieldCheck, badge: pendingApprovalsCount || undefined },
    { id: 'assistant', label: 'AI Assistant', icon: Bot },
    { id: 'reports', label: 'Reports', icon: FileBarChart2, roles: ['admin', 'manager'] },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount || undefined },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.roles || (currentUser && item.roles.includes(currentUser.role))
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-5 flex items-center gap-3 border-b border-[#8AB4FF]/10">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0047FF] to-[#2563FF] flex items-center justify-center shadow-[0_0_20px_rgba(0,71,255,0.45)]">
          <Zap className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="font-bold text-base tracking-tight text-[#F5F7FF]">SmartFlow</div>
          <div className="text-[11px] text-[#8AB4FF]">Automation OS</div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onTabChange(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                active
                  ? 'bg-[#0047FF]/20 text-[#F5F7FF] border border-[#2563FF]/50 shadow-[0_0_18px_rgba(0,71,255,0.2)]'
                  : 'text-[#929BB0] hover:text-[#F5F7FF] hover:bg-[#8AB4FF]/5 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${active ? 'text-[#8AB4FF]' : ''}`} />
                {item.label}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-[#2563FF] text-white">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#8AB4FF]/10 space-y-3">
        <div className="p-3 rounded-xl bg-[#05070D]/70 border border-[#8AB4FF]/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F5F7FF] truncate">
              {currentUser?.full_name}
            </span>
            <span className="px-2 py-0.5 text-[10px] uppercase font-bold rounded-md bg-[#0047FF]/25 text-[#8AB4FF] border border-[#2563FF]/30">
              {currentUser?.role}
            </span>
          </div>
          <p className="text-[11px] text-[#929BB0] truncate mt-0.5">{currentUser?.email}</p>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-medium text-[#929BB0] hover:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#05070D] text-[#F5F7FF] flex ambient-grid">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#090D18]/90 backdrop-blur-xl border-r border-[#8AB4FF]/10 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 bg-[#090D18] border-r border-[#8AB4FF]/15 h-full z-10">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#929BB0] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 lg:px-8 border-b border-[#8AB4FF]/10 bg-[#090D18]/75 backdrop-blur-xl sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-[#929BB0] hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-[#F5F7FF] capitalize">
                {navItems.find((n) => n.id === activeTab)?.label || 'SmartFlow'}
              </h2>
              <p className="hidden sm:block text-[11px] text-[#929BB0]">
                Automate the Repetitive. Accelerate the Productive.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 relative">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                isDemoMode
                  ? 'bg-[#0047FF]/15 border-[#2563FF]/30 text-[#8AB4FF]'
                  : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isDemoMode ? 'bg-[#8AB4FF]' : 'bg-emerald-400'
                }`}
              />
              {isDemoMode ? 'Demo Mode (Local DB)' : 'Supabase Live'}
            </span>

            <button
              onClick={() => onTabChange('assistant')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0047FF]/15 hover:bg-[#0047FF]/25 border border-[#2563FF]/35 text-xs font-medium text-[#8AB4FF] transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>

            <div className="relative">
              <button
                onClick={() => setBellOpen((o) => !o)}
                className="relative p-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-[#929BB0] hover:text-white hover:border-[#2563FF]/50 transition-all cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2563FF] text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 glass-panel rounded-2xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#8AB4FF]/10">
                    <span className="text-xs font-semibold text-[#F5F7FF]">Notifications</span>
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-[#8AB4FF] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[#929BB0] py-4 text-center">No notifications</p>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.link) onTabChange(n.link as NavTab);
                            setBellOpen(false);
                          }}
                          className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                            n.is_read
                              ? 'bg-[#05070D]/40 border-transparent text-[#929BB0]'
                              : 'bg-[#0047FF]/10 border-[#2563FF]/30 text-[#F5F7FF]'
                          }`}
                        >
                          <div className="font-semibold">{n.title}</div>
                          <div className="text-[11px] text-[#929BB0] mt-0.5 line-clamp-2">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                  <button
                    onClick={() => {
                      onTabChange('notifications');
                      setBellOpen(false);
                    }}
                    className="w-full mt-2 py-1.5 text-center text-xs text-[#8AB4FF] hover:underline cursor-pointer"
                  >
                    Open Notification Center
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

