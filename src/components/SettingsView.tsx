import { Database, RotateCcw, Shield, Sliders, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types';

export function SettingsView() {
  const {
    currentUser,
    users,
    settings,
    isDemoMode,
    updateUserRole,
    updateSettings,
    resetDemoData,
  } = useApp();

  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Backend & Connection */}
      <div className="glass-panel rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#F5F7FF] flex items-center gap-2">
            <Database className="w-4 h-4 text-[#8AB4FF]" />
            Backend & Supabase Integration
          </h3>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              isDemoMode
                ? 'bg-[#0047FF]/20 text-[#8AB4FF]'
                : 'bg-emerald-500/20 text-emerald-300'
            }`}
          >
            {isDemoMode ? 'Demo Mode (LocalStorage)' : 'Supabase Live'}
          </span>
        </div>
        <p className="text-xs text-[#929BB0] leading-relaxed">
          {isDemoMode
            ? 'SmartFlow is currently running with local persistent demo data. To connect your live Supabase PostgreSQL database, Auth, and Realtime channels, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env and run supabase/migrations/001_smartflow_schema.sql.'
            : 'Connected to your live Supabase PostgreSQL project with Row Level Security and Realtime enabled.'}
        </p>

        {isDemoMode && (
          <button
            onClick={resetDemoData}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#05070D]/80 hover:bg-[#0047FF]/15 border border-[#8AB4FF]/20 text-xs text-[#8AB4FF] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data to Default
          </button>
        )}
      </div>

      {/* Smart Automation Settings */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-semibold text-[#F5F7FF] flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#8AB4FF]" />
          Intelligent Automation Preferences
        </h3>

        <div className="space-y-3">
          {(
            [
              {
                key: 'autoPrioritization',
                label: 'AI-Based Task Prioritization',
                desc: 'Automatically score tasks (0-100) using deadline urgency and keywords.',
              },
              {
                key: 'smartWorkloadBalancing',
                label: 'Smart Workload Distribution',
                desc: 'Recommend and auto-assign tasks to the least-loaded active team member.',
              },
              {
                key: 'duplicateDetection',
                label: 'Duplicate Task Detection',
                desc: 'Warn users when creating a task with high similarity to an existing task.',
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3.5 rounded-xl bg-[#05070D]/60 border border-[#8AB4FF]/10 cursor-pointer"
            >
              <div>
                <div className="text-xs font-semibold text-[#F5F7FF]">{item.label}</div>
                <div className="text-[11px] text-[#929BB0]">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
                className="w-4 h-4 accent-[#2563FF]"
              />
            </label>
          ))}
        </div>

        <div>
          <label className="block text-xs text-[#929BB0] mb-1">
            External n8n Webhook URL (Optional)
          </label>
          <input
            type="url"
            value={settings.n8nWebhookUrl}
            onChange={(e) => updateSettings({ n8nWebhookUrl: e.target.value })}
            placeholder="https://your-n8n-instance.com/webhook/smartflow"
            className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-xs text-[#F5F7FF]"
          />
        </div>
      </div>

      {/* Role & User Management (Admin) */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#F5F7FF] flex items-center gap-2">
            <Users className="w-4 h-4 text-[#8AB4FF]" />
            User & Role Management
          </h3>
          {!isAdmin && (
            <span className="text-[11px] text-amber-300 flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" />
              Admin role required to edit
            </span>
          )}
        </div>

        <div className="space-y-2">
          {users.map((u) => (
            <div
              key={u.id}
              className="p-3 rounded-xl bg-[#05070D]/60 border border-[#8AB4FF]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <div className="text-xs font-semibold text-[#F5F7FF]">{u.full_name}</div>
                <div className="text-[11px] text-[#929BB0]">
                  {u.email} · {u.department}
                </div>
              </div>
              <select
                disabled={!isAdmin}
                value={u.role}
                onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                className="px-3 py-1.5 rounded-lg bg-[#090D18] border border-[#8AB4FF]/20 text-xs text-[#F5F7FF] disabled:opacity-50"
              >
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="employee">Employee</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

