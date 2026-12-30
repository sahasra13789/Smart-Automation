import React, { useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  Play,
  Plus,
  Power,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getWorkflowRecommendations } from '../services/smartFeatures';
import type {
  WorkflowActionType,
  WorkflowCondition,
  WorkflowTriggerType,
} from '../types';

const TRIGGERS: Array<{ value: WorkflowTriggerType; label: string }> = [
  { value: 'task_created', label: 'When a New Task is Created' },
  { value: 'task_status_changed', label: 'When Task Status Changes' },
  { value: 'approval_submitted', label: 'When Approval Request is Submitted' },
  { value: 'deadline_approaching', label: 'When Task Deadline is Approaching' },
  { value: 'reporting_period_ended', label: 'When Reporting Period Ends' },
];

const ACTIONS: Array<{ value: WorkflowActionType; label: string }> = [
  { value: 'auto_assign', label: 'Auto-Assign Optimal Team Member' },
  { value: 'send_notification', label: 'Send In-App Notification' },
  { value: 'create_approval', label: 'Create Manager Approval Request' },
  { value: 'update_status', label: 'Update Task Status' },
  { value: 'generate_report', label: 'Generate Automated Report' },
  { value: 'call_n8n_webhook', label: 'Trigger External n8n Webhook' },
];

export function WorkflowsView() {
  const {
    workflows,
    executions,
    tasks,
    createWorkflow,
    toggleWorkflow,
    deleteWorkflow,
    triggerWorkflowManually,
  } = useApp();

  const [builderOpen, setBuilderOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [trigger, setTrigger] = useState<WorkflowTriggerType>('task_created');
  const [condField, setCondField] = useState<WorkflowCondition['field']>('always');
  const [condValue, setCondValue] = useState('High');
  const [actionType, setActionType] = useState<WorkflowActionType>('send_notification');
  const [actionMessage, setActionMessage] = useState('');
  const [runningTrigger, setRunningTrigger] = useState<string | null>(null);

  const recommendations = getWorkflowRecommendations(tasks, workflows);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createWorkflow({
      name: name.trim(),
      description: description.trim(),
      trigger_type: trigger,
      conditions: [
        {
          field: condField,
          operator: 'equals',
          value: condField === 'always' ? 'true' : condValue,
        },
      ],
      actions: [
        {
          type: actionType,
          message: actionMessage.trim() || undefined,
        },
      ],
      is_enabled: true,
    });
    setName('');
    setDescription('');
    setActionMessage('');
    setBuilderOpen(false);
  };

  const handleRunTest = async (wfTrigger: WorkflowTriggerType, wfId: string) => {
    setRunningTrigger(wfId);
    try {
      await triggerWorkflowManually(wfTrigger);
    } finally {
      setRunningTrigger(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#F5F7FF]">Automated Workflow Engine</h3>
          <p className="text-xs text-[#929BB0]">
            Build trigger → condition → action rules with real-time execution & n8n webhook support.
          </p>
        </div>
        <button
          onClick={() => setBuilderOpen(true)}
          className="px-4 py-2.5 rounded-xl blue-glow-btn text-xs font-semibold text-white flex items-center gap-2 cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Build Workflow
        </button>
      </div>

      {/* Intelligent Workflow Recommendations */}
      {recommendations.length > 0 && (
        <div className="glass-panel rounded-2xl p-4 border-[#2563FF]/30">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8AB4FF] mb-3">
            <Sparkles className="w-4 h-4" />
            AI Workflow Recommendations
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recommendations.map((rec) => (
              <div key={rec.id} className="p-3 rounded-xl bg-[#05070D]/70 border border-[#8AB4FF]/15 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#F5F7FF]">{rec.title}</div>
                  <p className="text-[11px] text-[#929BB0] mt-1">{rec.reason}</p>
                </div>
                <button
                  onClick={() => {
                    setName(rec.title);
                    setDescription(rec.reason);
                    setTrigger(rec.trigger);
                    setBuilderOpen(true);
                  }}
                  className="text-[11px] text-[#8AB4FF] hover:underline text-left cursor-pointer"
                >
                  + Configure this workflow
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active Workflows Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {workflows.map((wf) => (
          <div key={wf.id} className="glass-panel glass-panel-hover rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0047FF]/20 border border-[#2563FF]/35 flex items-center justify-center text-[#8AB4FF]">
                    <GitBranch className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-[#F5F7FF]">{wf.name}</h4>
                    <span className="text-[11px] font-mono text-[#8AB4FF]">{wf.trigger_type}</span>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    wf.is_enabled
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-slate-500/15 text-slate-400 border border-slate-500/30'
                  }`}
                >
                  {wf.is_enabled ? 'Active' : 'Paused'}
                </span>
              </div>

              <p className="text-xs text-[#929BB0] mt-3 leading-relaxed">{wf.description}</p>

              {/* Visual Pipeline Preview */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-lg bg-[#05070D]/80 border border-[#8AB4FF]/15 text-[#8AB4FF]">
                  Trigger: {wf.trigger_type}
                </span>
                <span className="text-[#929BB0]">→</span>
                <span className="px-2.5 py-1 rounded-lg bg-[#05070D]/80 border border-[#8AB4FF]/15 text-[#F5F7FF]">
                  {wf.conditions[0]?.field === 'always'
                    ? 'Always'
                    : `${wf.conditions[0]?.field} == ${wf.conditions[0]?.value}`}
                </span>
                <span className="text-[#929BB0]">→</span>
                <span className="px-2.5 py-1 rounded-lg bg-[#0047FF]/15 border border-[#2563FF]/35 text-[#8AB4FF]">
                  {wf.actions.map((a) => a.type).join(', ')}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#8AB4FF]/10 flex items-center justify-between gap-2">
              <div className="text-[11px] text-[#929BB0]">
                Runs: <span className="text-[#F5F7FF] font-semibold">{wf.run_count}</span>
                {wf.last_run_at && ` · Last: ${new Date(wf.last_run_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleRunTest(wf.trigger_type, wf.id)}
                  disabled={!wf.is_enabled || runningTrigger === wf.id}
                  className="px-3 py-1.5 rounded-lg bg-[#0047FF]/20 hover:bg-[#0047FF]/35 text-[#8AB4FF] text-xs font-medium flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  {runningTrigger === wf.id ? 'Running...' : 'Run Now'}
                </button>
                <button
                  onClick={() => toggleWorkflow(wf.id)}
                  className="p-1.5 rounded-lg bg-[#05070D]/80 border border-[#8AB4FF]/15 text-[#929BB0] hover:text-white cursor-pointer"
                  title={wf.is_enabled ? 'Disable' : 'Enable'}
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteWorkflow(wf.id)}
                  className="p-1.5 rounded-lg bg-[#05070D]/80 border border-[#8AB4FF]/15 text-[#929BB0] hover:text-red-300 cursor-pointer"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Execution History & Logs */}
      <div className="glass-panel rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-[#F5F7FF] mb-3">Execution History & Logs</h3>
        <div className="space-y-2.5 max-h-80 overflow-y-auto">
          {executions.map((ex) => (
            <div
              key={ex.id}
              className="p-3.5 rounded-xl bg-[#05070D]/70 border border-[#8AB4FF]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {ex.status === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-400" />
                  )}
                  <span className="text-xs font-semibold text-[#F5F7FF]">
                    {ex.workflow_name || ex.workflow_id}
                  </span>
                  <span className="text-[11px] font-mono text-[#8AB4FF]">{ex.duration_ms}ms</span>
                </div>
                <div className="text-[11px] text-[#929BB0]">{ex.trigger_event}</div>
                <div className="text-[11px] font-mono text-[#929BB0]/80">
                  {ex.logs.join(' • ')}
                </div>
              </div>
              <span className="text-[11px] text-[#929BB0] shrink-0">
                {new Date(ex.executed_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Visual Workflow Builder Modal */}
      {builderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-panel rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#F5F7FF]">Visual Workflow Builder</h3>
              <button onClick={() => setBuilderOpen(false)} className="text-[#929BB0] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Workflow Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., High-Priority Escalation"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what this automation handles..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">1. Trigger Event</label>
                <select
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value as WorkflowTriggerType)}
                  className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                >
                  {TRIGGERS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#929BB0] mb-1">2. Condition Field</label>
                  <select
                    value={condField}
                    onChange={(e) => setCondField(e.target.value as WorkflowCondition['field'])}
                    className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                  >
                    <option value="always">Always Run</option>
                    <option value="priority">Task Priority</option>
                    <option value="status">Task Status</option>
                  </select>
                </div>

                {condField !== 'always' && (
                  <div>
                    <label className="block text-xs text-[#929BB0] mb-1">Equals Value</label>
                    <input
                      type="text"
                      value={condValue}
                      onChange={(e) => setCondValue(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">3. Automated Action</label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value as WorkflowActionType)}
                  className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                >
                  {ACTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Custom Notification / Action Note</label>
                <input
                  type="text"
                  value={actionMessage}
                  onChange={(e) => setActionMessage(e.target.value)}
                  placeholder="Optional message sent when triggered"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBuilderOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs text-[#929BB0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl blue-glow-btn text-xs font-semibold text-white cursor-pointer"
                >
                  Save & Activate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

