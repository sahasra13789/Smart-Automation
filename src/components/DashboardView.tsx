import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  GitBranch,
  Layers,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import type { NavTab } from './Layout';

export function DashboardView({ onNavigate }: { onNavigate: (tab: NavTab) => void }) {
  const { tasks, approvals, workflows, executions, activities, notifications, users } = useApp();

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const pendingTasks = tasks.filter((t) => t.status !== 'Completed').length;
  const awaitingApproval = approvals.filter((a) => a.status === 'Pending').length;
  const activeWorkflows = workflows.filter((w) => w.is_enabled).length;
  const productivityPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const overdueTasks = tasks.filter(
    (t) => t.status !== 'Completed' && t.deadline && new Date(t.deadline).getTime() < Date.now()
  );

  const upcomingDeadlines = [...tasks]
    .filter((t) => t.status !== 'Completed' && t.deadline)
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 5);

  const statusDistribution = [
    { name: 'To Do', value: tasks.filter((t) => t.status === 'To Do').length, color: '#929BB0' },
    { name: 'In Progress', value: tasks.filter((t) => t.status === 'In Progress').length, color: '#2563FF' },
    { name: 'Under Review', value: tasks.filter((t) => t.status === 'Under Review').length, color: '#8AB4FF' },
    { name: 'Completed', value: completedTasks, color: '#10B981' },
  ];

  const workflowPerfData = workflows.map((wf) => ({
    name: wf.name.split(' ').slice(0, 2).join(' '),
    runs: wf.run_count,
    success: executions.filter((e) => e.workflow_id === wf.id && e.status === 'success').length || wf.run_count,
  }));

  const trendData = [
    { day: 'Mon', completed: Math.max(1, completedTasks - 1), automated: 4 },
    { day: 'Tue', completed: Math.max(1, completedTasks), automated: 6 },
    { day: 'Wed', completed: completedTasks + 1, automated: 5 },
    { day: 'Thu', completed: completedTasks, automated: 8 },
    { day: 'Fri', completed: completedTasks + 2, automated: executions.length + 4 },
  ];

  const kpis = [
    {
      label: 'Total Tasks',
      value: totalTasks,
      icon: Layers,
      accent: 'text-[#8AB4FF]',
      sub: `${pendingTasks} active in pipeline`,
      tab: 'tasks' as NavTab,
    },
    {
      label: 'Completed Tasks',
      value: completedTasks,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
      sub: `${productivityPct}% completion rate`,
      tab: 'tasks' as NavTab,
    },
    {
      label: 'Pending Tasks',
      value: pendingTasks,
      icon: Clock,
      accent: 'text-amber-400',
      sub: `${overdueTasks.length} overdue`,
      tab: 'tasks' as NavTab,
    },
    {
      label: 'Awaiting Approval',
      value: awaitingApproval,
      icon: ShieldCheck,
      accent: 'text-[#2563FF]',
      sub: 'Manager sign-off queue',
      tab: 'approvals' as NavTab,
    },
    {
      label: 'Active Workflows',
      value: activeWorkflows,
      icon: GitBranch,
      accent: 'text-[#8AB4FF]',
      sub: `${executions.length} recent runs`,
      tab: 'workflows' as NavTab,
    },
    {
      label: 'Productivity',
      value: `${productivityPct}%`,
      icon: TrendingUp,
      accent: 'text-emerald-400',
      sub: 'Live workspace index',
      tab: 'reports' as NavTab,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.button
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
              onClick={() => onNavigate(kpi.tab)}
              className="glass-panel glass-panel-hover rounded-2xl p-4 text-left cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#929BB0]">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.accent}`} />
              </div>
              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="text-2xl font-bold text-[#F5F7FF]">{kpi.value}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#929BB0] opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <p className="text-[11px] text-[#929BB0] mt-1">{kpi.sub}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#F5F7FF]">Productivity & Automation Velocity</h3>
              <p className="text-xs text-[#929BB0]">Completed tasks vs automated workflow executions</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorAuto" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0047FF" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#0047FF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorComp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8AB4FF" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8AB4FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(138,180,255,0.08)" />
                <XAxis dataKey="day" stroke="#929BB0" fontSize={12} />
                <YAxis stroke="#929BB0" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090D18',
                    borderColor: 'rgba(37,99,255,0.4)',
                    borderRadius: '12px',
                    color: '#F5F7FF',
                  }}
                />
                <Area type="monotone" dataKey="automated" stroke="#2563FF" fillOpacity={1} fill="url(#colorAuto)" />
                <Area type="monotone" dataKey="completed" stroke="#8AB4FF" fillOpacity={1} fill="url(#colorComp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex flex-col">
          <h3 className="text-sm font-semibold text-[#F5F7FF]">Task Status Distribution</h3>
          <p className="text-xs text-[#929BB0] mb-2">Real-time pipeline breakdown</p>
          <div className="h-48 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={4}
                >
                  {statusDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090D18',
                    borderColor: 'rgba(37,99,255,0.4)',
                    borderRadius: '12px',
                    color: '#F5F7FF',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {statusDistribution.map((s) => (
              <div key={s.name} className="flex items-center justify-between text-xs px-2 py-1 rounded-lg bg-[#05070D]/60">
                <span className="flex items-center gap-1.5 text-[#929BB0]">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </span>
                <span className="font-semibold text-[#F5F7FF]">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Workflow Performance, Deadlines, Activities & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-[#F5F7FF] mb-1">Workflow Execution Volume</h3>
          <p className="text-xs text-[#929BB0] mb-4">Total automated runs per rule</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workflowPerfData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(138,180,255,0.08)" />
                <XAxis dataKey="name" stroke="#929BB0" fontSize={11} />
                <YAxis stroke="#929BB0" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090D18',
                    borderColor: 'rgba(37,99,255,0.4)',
                    borderRadius: '12px',
                  }}
                />
                <Bar dataKey="runs" fill="#2563FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#F5F7FF] flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#8AB4FF]" />
              Upcoming Deadlines
            </h3>
            <button onClick={() => onNavigate('tasks')} className="text-xs text-[#8AB4FF] hover:underline cursor-pointer">
              View all
            </button>
          </div>
          <div className="space-y-2.5">
            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-[#929BB0]">No upcoming deadlines.</p>
            ) : (
              upcomingDeadlines.map((t) => {
                const isOverdue = new Date(t.deadline).getTime() < Date.now();
                const owner = users.find((u) => u.id === t.assignee_id)?.full_name || 'Unassigned';
                return (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-[#05070D]/60 border border-[#8AB4FF]/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F5F7FF] truncate">{t.title}</div>
                      <div className="text-[11px] text-[#929BB0] mt-0.5">
                        {owner} · {t.priority}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                        isOverdue
                          ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                          : 'bg-[#0047FF]/15 text-[#8AB4FF] border border-[#2563FF]/30'
                      }`}
                    >
                      {isOverdue ? 'Overdue' : new Date(t.deadline).toLocaleDateString()}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[#F5F7FF] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#8AB4FF]" />
                Recent Activity & Alerts
              </h3>
              <button
                onClick={() => onNavigate('notifications')}
                className="text-xs text-[#8AB4FF] hover:underline cursor-pointer"
              >
                Alerts ({notifications.filter((n) => !n.is_read).length})
              </button>
            </div>
            <div className="space-y-2.5">
              {activities.slice(0, 4).map((act) => (
                <div key={act.id} className="p-2.5 rounded-xl bg-[#05070D]/60 border border-[#8AB4FF]/10">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F5F7FF]">{act.user_name || 'System'}</span>
                    <span className="text-[10px] text-[#929BB0]">
                      {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#929BB0] mt-0.5 line-clamp-1">{act.details}</p>
                </div>
              ))}
            </div>
          </div>

          {overdueTasks.length > 0 && (
            <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2.5 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{overdueTasks.length} overdue task(s) detected. Review in Smart Tasks.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

