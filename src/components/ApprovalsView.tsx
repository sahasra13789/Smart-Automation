import React, { useState } from 'react';
import { Check, Clock, Plus, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ApprovalRequestType } from '../types';

export function ApprovalsView() {
  const { approvals, users, tasks, currentUser, submitApproval, decideApproval } = useApp();

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requestType, setRequestType] = useState<ApprovalRequestType>('Document');
  const [approverId, setApproverId] = useState(
    users.find((u) => u.role === 'manager' || u.role === 'admin')?.id || users[0]?.id || ''
  );
  const [taskId, setTaskId] = useState('');

  const [rejectModalId, setRejectModalId] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState('');

  const canDecide = currentUser?.role === 'admin' || currentUser?.role === 'manager';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitApproval({
      title: title.trim(),
      description: description.trim(),
      request_type: requestType,
      approver_id: approverId,
      task_id: taskId || null,
    });
    setTitle('');
    setDescription('');
    setTaskId('');
    setCreateOpen(false);
  };

  const pending = approvals.filter((a) => a.status === 'Pending');
  const history = approvals.filter((a) => a.status !== 'Pending');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#F5F7FF]">Smart Approval System</h3>
          <p className="text-xs text-[#929BB0]">
            Submit requests, route to managers, and track approval decisions with automated notifications.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="px-4 py-2.5 rounded-xl blue-glow-btn text-xs font-semibold text-white flex items-center gap-2 cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          Submit Request
        </button>
      </div>

      {/* Pending Queue */}
      <div className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#F5F7FF] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#8AB4FF]" />
            Pending Approvals ({pending.length})
          </h4>
        </div>

        {pending.length === 0 ? (
          <p className="text-xs text-[#929BB0] py-6 text-center">No pending approval requests.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pending.map((app) => {
              const requester = users.find((u) => u.id === app.requester_id)?.full_name || 'User';
              const approver = users.find((u) => u.id === app.approver_id)?.full_name || 'Manager';
              return (
                <div
                  key={app.id}
                  className="p-4 rounded-xl bg-[#05070D]/75 border border-[#8AB4FF]/15 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#0047FF]/20 text-[#8AB4FF]">
                        {app.request_type}
                      </span>
                      <h5 className="text-sm font-semibold text-[#F5F7FF] mt-1.5">{app.title}</h5>
                    </div>
                    <span className="text-[11px] text-amber-300 font-medium">Pending</span>
                  </div>

                  <p className="text-xs text-[#929BB0]">{app.description}</p>

                  <div className="text-[11px] text-[#929BB0] flex justify-between">
                    <span>Requester: {requester}</span>
                    <span>Approver: {approver}</span>
                  </div>

                  {canDecide ? (
                    <div className="flex gap-2 pt-2 border-t border-[#8AB4FF]/10">
                      <button
                        onClick={() => decideApproval(app.id, 'Approved')}
                        className="flex-1 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          setRejectModalId(app.id);
                          setRejectComment('');
                        }}
                        className="flex-1 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] text-[#929BB0] italic pt-1">
                      Awaiting Manager/Admin decision
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Approval History */}
      <div className="glass-panel rounded-2xl p-5">
        <h4 className="text-sm font-semibold text-[#F5F7FF] flex items-center gap-2 mb-4">
          <ShieldCheck className="w-4 h-4 text-[#8AB4FF]" />
          Approval History ({history.length})
        </h4>
        <div className="space-y-2.5">
          {history.map((app) => {
            const requester = users.find((u) => u.id === app.requester_id)?.full_name || 'User';
            return (
              <div
                key={app.id}
                className="p-3.5 rounded-xl bg-[#05070D]/60 border border-[#8AB4FF]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-semibold text-[#F5F7FF]">
                    {app.title}{' '}
                    <span className="text-[#929BB0] font-normal">({app.request_type})</span>
                  </div>
                  <div className="text-[11px] text-[#929BB0] mt-0.5">
                    Requested by {requester}
                    {app.rejection_comment && ` · Note: "${app.rejection_comment}"`}
                  </div>
                </div>
                <span
                  className={`self-start sm:self-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    app.status === 'Approved'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-red-500/15 text-red-300'
                  }`}
                >
                  {app.status}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Submit Approval Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-panel rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#F5F7FF]">Submit Approval Request</h3>
              <button onClick={() => setCreateOpen(false)} className="text-[#929BB0] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Request Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Release v2.4 to Production"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Category</label>
                <select
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value as ApprovalRequestType)}
                  className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                >
                  <option value="Document">Document</option>
                  <option value="Deployment">Deployment</option>
                  <option value="Budget">Budget</option>
                  <option value="Task Sign-off">Task Sign-off</option>
                  <option value="Access">Access</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Assign Approver</label>
                <select
                  value={approverId}
                  onChange={(e) => setApproverId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                >
                  {users
                    .filter((u) => u.role === 'admin' || u.role === 'manager')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} ({u.role})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Linked Task (Optional)</label>
                <select
                  value={taskId}
                  onChange={(e) => setTaskId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                >
                  <option value="">None</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Details</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide context for the approver..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs text-[#929BB0] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl blue-glow-btn text-xs font-semibold text-white cursor-pointer"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-panel rounded-2xl w-full max-w-sm p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#F5F7FF]">Reject Request</h3>
            <textarea
              rows={3}
              value={rejectComment}
              onChange={(e) => setRejectComment(e.target.value)}
              placeholder="Add rejection reason or required changes..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRejectModalId(null)}
                className="px-4 py-2 rounded-xl text-xs text-[#929BB0] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await decideApproval(rejectModalId, 'Rejected', rejectComment.trim() || 'Declined');
                  setRejectModalId(null);
                }}
                className="px-4 py-2 rounded-xl bg-red-500/80 hover:bg-red-500 text-xs font-semibold text-white cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

