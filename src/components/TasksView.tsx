import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Calendar,
  LayoutGrid,
  List,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  computeAIPriorityScore,
  findDuplicateTasks,
  recommendOptimalAssignee,
} from '../services/smartFeatures';
import type { Task, TaskPriority, TaskStatus } from '../types';

const STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Under Review', 'Completed'];

export function TasksView() {
  const { tasks, users, teams, currentUser, settings, createTask, updateTask, deleteTask, addTaskComment } =
    useApp();

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [commentText, setCommentText] = useState('');

  // Create form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('High');
  const [teamId, setTeamId] = useState(teams[0]?.id || '');
  const [assigneeId, setAssigneeId] = useState('');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 48 * 3600 * 1000).toISOString().slice(0, 16)
  );
  const [attachmentName, setAttachmentName] = useState('');

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchSearch =
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.description.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;
      const matchPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;
      return matchSearch && matchStatus && matchPriority;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const duplicateWarnings = useMemo(() => {
    if (!settings.duplicateDetection || title.trim().length < 4) return [];
    return findDuplicateTasks(title, tasks);
  }, [title, tasks, settings.duplicateDetection]);

  const liveAIScore = useMemo(
    () => computeAIPriorityScore(title, description, priority, deadline),
    [title, description, priority, deadline]
  );

  const handleSmartAssign = () => {
    const { user } = recommendOptimalAssignee(users, tasks, teamId || null);
    if (user) setAssigneeId(user.id);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createTask({
      title: title.trim(),
      description: description.trim(),
      priority,
      deadline: new Date(deadline).toISOString(),
      assignee_id: assigneeId || null,
      team_id: teamId || null,
      attachments: attachmentName.trim()
        ? [{ id: `att-${Date.now()}`, name: attachmentName.trim(), url: '#', size: '420 KB' }]
        : [],
    });
    setTitle('');
    setDescription('');
    setAssigneeId('');
    setAttachmentName('');
    setCreateOpen(false);
  };

  const activeTask = selectedTask ? tasks.find((t) => t.id === selectedTask.id) || null : null;

  const canManage = currentUser?.role === 'admin' || currentUser?.role === 'manager';

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#929BB0] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by title or description..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF] focus:outline-none focus:border-[#2563FF]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-xs text-[#F5F7FF]"
          >
            <option value="ALL">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-xs text-[#F5F7FF]"
          >
            <option value="ALL">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex p-1 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15">
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'kanban' ? 'bg-[#0047FF] text-white' : 'text-[#929BB0]'
              }`}
              title="Kanban View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'list' ? 'bg-[#0047FF] text-white' : 'text-[#929BB0]'
              }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 rounded-xl blue-glow-btn text-xs font-semibold text-white flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Task
          </button>
        </div>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUSES.map((status) => {
            const colTasks = filteredTasks.filter((t) => t.status === status);
            return (
              <div key={status} className="glass-panel rounded-2xl p-4 flex flex-col min-h-[420px]">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#8AB4FF]/10">
                  <span className="text-xs font-semibold text-[#F5F7FF]">{status}</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#0047FF]/20 text-[#8AB4FF] font-semibold">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="text-xs text-[#929BB0] text-center py-10 border border-dashed border-[#8AB4FF]/10 rounded-xl">
                      No tasks in {status}
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const owner = users.find((u) => u.id === task.assignee_id);
                      const isOverdue =
                        task.status !== 'Completed' &&
                        task.deadline &&
                        new Date(task.deadline).getTime() < Date.now();
                      return (
                        <motion.div
                          key={task.id}
                          layout
                          onClick={() => setSelectedTask(task)}
                          className="p-3.5 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/12 hover:border-[#2563FF]/55 transition-all cursor-pointer space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                task.priority === 'High'
                                  ? 'bg-red-500/15 text-red-300'
                                  : task.priority === 'Medium'
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : 'bg-emerald-500/15 text-emerald-300'
                              }`}
                            >
                              {task.priority}
                            </span>
                            <span className="text-[10px] font-mono text-[#8AB4FF]">
                              AI {task.ai_priority_score}
                            </span>
                          </div>

                          <div className="text-sm font-semibold text-[#F5F7FF] leading-snug">
                            {task.title}
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-[#090D18] overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#0047FF] to-[#8AB4FF]"
                              style={{ width: `${task.progress}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-[#929BB0]">
                            <span>{owner?.full_name || 'Unassigned'}</span>
                            <span className={isOverdue ? 'text-red-300 font-semibold' : ''}>
                              {isOverdue ? 'Overdue' : new Date(task.deadline).toLocaleDateString()}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#05070D]/80 text-[#929BB0] border-b border-[#8AB4FF]/10">
                <tr>
                  <th className="p-3.5 font-medium">Task</th>
                  <th className="p-3.5 font-medium">Status</th>
                  <th className="p-3.5 font-medium">Priority</th>
                  <th className="p-3.5 font-medium">Assignee</th>
                  <th className="p-3.5 font-medium">Progress</th>
                  <th className="p-3.5 font-medium">Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8AB4FF]/10">
                {filteredTasks.map((task) => {
                  const owner = users.find((u) => u.id === task.assignee_id);
                  return (
                    <tr
                      key={task.id}
                      onClick={() => setSelectedTask(task)}
                      className="hover:bg-[#0047FF]/10 cursor-pointer transition-colors"
                    >
                      <td className="p-3.5 font-medium text-[#F5F7FF]">{task.title}</td>
                      <td className="p-3.5 text-[#8AB4FF]">{task.status}</td>
                      <td className="p-3.5">{task.priority}</td>
                      <td className="p-3.5 text-[#929BB0]">{owner?.full_name || 'Unassigned'}</td>
                      <td className="p-3.5">{task.progress}%</td>
                      <td className="p-3.5 text-[#929BB0]">
                        {new Date(task.deadline).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-panel rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#F5F7FF]">Create Smart Task</h3>
              <button onClick={() => setCreateOpen(false)} className="text-[#929BB0] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Automate Weekly Invoice Reconciliation"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                />
              </div>

              {duplicateWarnings.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <div>
                    <span className="font-semibold">Possible Duplicate Detected:</span>{' '}
                    {duplicateWarnings.map((d) => `"${d.title}"`).join(', ')}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Task scope, acceptance criteria, or automation notes..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#929BB0] mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#929BB0] mb-1">Team</label>
                  <select
                    value={teamId}
                    onChange={(e) => setTeamId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                  >
                    {teams.map((tm) => (
                      <option key={tm.id} value={tm.id}>
                        {tm.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-[#929BB0]">Assignee</label>
                    <button
                      type="button"
                      onClick={handleSmartAssign}
                      className="text-[11px] text-[#8AB4FF] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <UserCheck className="w-3 h-3" />
                      Smart Pick
                    </button>
                  </div>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                  >
                    <option value="">Leave Unassigned (Workflow Auto-Assign)</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#929BB0] mb-1">Deadline</label>
                  <input
                    type="datetime-local"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#929BB0] mb-1">Attachment Filename (Optional)</label>
                <input
                  type="text"
                  value={attachmentName}
                  onChange={(e) => setAttachmentName(e.target.value)}
                  placeholder="e.g., architecture-spec.pdf"
                  className="w-full px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF]"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-[#0047FF]/10 border border-[#2563FF]/30 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-[#8AB4FF]">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Priority Score Preview
                </span>
                <span className="font-mono font-bold text-[#F5F7FF]">{liveAIScore} / 100</span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs text-[#929BB0] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl blue-glow-btn text-xs font-semibold text-white cursor-pointer"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Detail Modal */}
      {activeTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-panel rounded-2xl w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#8AB4FF] mb-1">
                  <span>AI Score: {activeTask.ai_priority_score}/100</span>
                  <span>·</span>
                  <span>{activeTask.priority} Priority</span>
                </div>
                <h3 className="text-lg font-bold text-[#F5F7FF]">{activeTask.title}</h3>
              </div>
              <button onClick={() => setSelectedTask(null)} className="text-[#929BB0] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#929BB0] leading-relaxed">
              {activeTask.description || 'No description provided.'}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#929BB0] mb-1">Status</label>
                <select
                  value={activeTask.status}
                  onChange={(e) => updateTask(activeTask.id, { status: e.target.value as TaskStatus })}
                  className="w-full px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-xs text-[#F5F7FF]"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#929BB0] mb-1">
                  Progress ({activeTask.progress}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={activeTask.progress}
                  onChange={(e) => updateTask(activeTask.id, { progress: Number(e.target.value) })}
                  className="w-full accent-[#2563FF] mt-2"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#929BB0] p-3 rounded-xl bg-[#05070D]/60">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#8AB4FF]" />
                Due: {new Date(activeTask.deadline).toLocaleString()}
              </span>
              {activeTask.attachments.length > 0 && (
                <span className="flex items-center gap-1.5 text-[#8AB4FF]">
                  <Paperclip className="w-3.5 h-3.5" />
                  {activeTask.attachments.map((a) => a.name).join(', ')}
                </span>
              )}
            </div>

            {/* Comments */}
            <div className="space-y-2.5 pt-2 border-t border-[#8AB4FF]/10">
              <div className="text-xs font-semibold text-[#F5F7FF] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#8AB4FF]" />
                Comments ({activeTask.comments?.length || 0})
              </div>
              <div className="space-y-2 max-h-36 overflow-y-auto">
                {(activeTask.comments || []).map((c) => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-[#05070D]/60 text-xs">
                    <div className="flex justify-between text-[11px] text-[#8AB4FF] font-semibold">
                      <span>{c.user_name}</span>
                      <span className="text-[#929BB0] font-normal">
                        {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[#F5F7FF] mt-1">{c.content}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-xs text-[#F5F7FF]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!commentText.trim()) return;
                    await addTaskComment(activeTask.id, commentText.trim());
                    setCommentText('');
                  }}
                  className="px-4 py-2 rounded-xl blue-glow-btn text-xs font-semibold text-white cursor-pointer"
                >
                  Post
                </button>
              </div>
            </div>

            {canManage && (
              <div className="flex justify-end pt-2 border-t border-[#8AB4FF]/10">
                <button
                  onClick={async () => {
                    await deleteTask(activeTask.id);
                    setSelectedTask(null);
                  }}
                  className="flex items-center gap-1.5 text-xs text-red-300 hover:text-red-200 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Task
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

