import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  DEMO_ACTIVITIES,
  DEMO_APPROVALS,
  DEMO_EXECUTIONS,
  DEMO_NOTIFICATIONS,
  DEMO_REPORTS,
  DEMO_TASKS,
  DEMO_TEAMS,
  DEMO_USERS,
  DEMO_WORKFLOWS,
} from '../data/demoSeed';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { computeAIPriorityScore } from '../services/smartFeatures';
import { runMatchingWorkflows, type WorkflowEngineOutput } from '../services/workflowEngine';
import type {
  ActivityLog,
  AppNotification,
  Approval,
  ApprovalRequestType,
  Report,
  ReportType,
  SystemSettings,
  Task,
  TaskPriority,
  TaskStatus,
  Team,
  UserProfile,
  UserRole,
  Workflow,
  WorkflowExecution,
  WorkflowTriggerType,
} from '../types';

const STORAGE_KEY = 'smartflow_workspace_v1';

interface PersistedState {
  currentUserId: string | null;
  users: UserProfile[];
  teams: Team[];
  tasks: Task[];
  workflows: Workflow[];
  executions: WorkflowExecution[];
  approvals: Approval[];
  notifications: AppNotification[];
  reports: Report[];
  activities: ActivityLog[];
  settings: SystemSettings;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    currentUserId: null,
    users: DEMO_USERS,
    teams: DEMO_TEAMS,
    tasks: DEMO_TASKS,
    workflows: DEMO_WORKFLOWS,
    executions: DEMO_EXECUTIONS,
    approvals: DEMO_APPROVALS,
    notifications: DEMO_NOTIFICATIONS,
    reports: DEMO_REPORTS,
    activities: DEMO_ACTIVITIES,
    settings: DEFAULT_SETTINGS,
  };
}

interface AppContextValue {
  isDemoMode: boolean;
  isLoading: boolean;
  currentUser: UserProfile | null;
  users: UserProfile[];
  teams: Team[];
  tasks: Task[];
  workflows: Workflow[];
  executions: WorkflowExecution[];
  approvals: Approval[];
  notifications: AppNotification[];
  reports: Report[];
  activities: ActivityLog[];
  settings: SystemSettings;

  // Auth
  login: (email: string, password?: string) => Promise<{ ok: boolean; error?: string }>;
  register: (fullName: string, email: string, password: string, role: UserRole) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  loginDemoRole: (role: UserRole) => void;

  // Tasks
  createTask: (input: {
    title: string;
    description: string;
    priority: TaskPriority;
    deadline: string;
    assignee_id?: string | null;
    team_id?: string | null;
    tags?: string[];
    attachments?: Task['attachments'];
  }) => Promise<Task>;
  updateTask: (taskId: string, patch: Partial<Task>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  addTaskComment: (taskId: string, content: string) => Promise<void>;

  // Workflows
  createWorkflow: (wf: Omit<Workflow, 'id' | 'run_count' | 'created_at' | 'updated_at'>) => Promise<void>;
  toggleWorkflow: (workflowId: string) => Promise<void>;
  deleteWorkflow: (workflowId: string) => Promise<void>;
  triggerWorkflowManually: (trigger: WorkflowTriggerType, taskId?: string) => Promise<WorkflowExecution[]>;

  // Approvals
  submitApproval: (input: {
    title: string;
    description: string;
    request_type: ApprovalRequestType;
    approver_id: string;
    task_id?: string | null;
  }) => Promise<void>;
  decideApproval: (approvalId: string, decision: 'Approved' | 'Rejected', comment?: string) => Promise<void>;

  // Reports
  generateReport: (reportType: ReportType, customTitle?: string) => Promise<Report>;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  // Admin & Settings
  updateUserRole: (userId: string, role: UserRole) => void;
  updateSettings: (patch: Partial<SystemSettings>) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

  // Save to localStorage whenever state changes in demo mode
  useEffect(() => {
    if (!isSupabaseConfigured) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }, [state]);

  // Load from Supabase if configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      return;
    }
    const client = supabase;
    let mounted = true;

    async function bootstrapSupabase() {
      try {
        const { data: sessionData } = await client.auth.getSession();
        const userId = sessionData.session?.user?.id || null;

        const [
          { data: users },
          { data: teams },
          { data: tasks },
          { data: workflows },
          { data: executions },
          { data: approvals },
          { data: notifications },
          { data: reports },
          { data: activities },
        ] = await Promise.all([
          client.from('users').select('*'),
          client.from('teams').select('*'),
          client.from('tasks').select('*').order('created_at', { ascending: false }),
          client.from('workflows').select('*').order('created_at', { ascending: false }),
          client.from('workflow_executions').select('*').order('executed_at', { ascending: false }).limit(50),
          client.from('approvals').select('*').order('created_at', { ascending: false }),
          client.from('notifications').select('*').order('created_at', { ascending: false }).limit(50),
          client.from('reports').select('*').order('created_at', { ascending: false }),
          client.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(50),
        ]);

        if (!mounted) return;
        setState((prev) => ({
          ...prev,
          currentUserId: userId,
          users: (users as UserProfile[]) || prev.users,
          teams: (teams as Team[]) || prev.teams,
          tasks: (tasks as Task[]) || prev.tasks,
          workflows: (workflows as Workflow[]) || prev.workflows,
          executions: (executions as WorkflowExecution[]) || prev.executions,
          approvals: (approvals as Approval[]) || prev.approvals,
          notifications: (notifications as AppNotification[]) || prev.notifications,
          reports: (reports as Report[]) || prev.reports,
          activities: (activities as ActivityLog[]) || prev.activities,
        }));
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    bootstrapSupabase();

    const channel = client
      .channel('smartflow-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => bootstrapSupabase())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'approvals' }, () => bootstrapSupabase())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => bootstrapSupabase())
      .subscribe();

    return () => {
      mounted = false;
      client.removeChannel(channel);
    };
  }, []);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) || null;

  const applyEngineOutput = useCallback((output: WorkflowEngineOutput) => {
    if (
      output.executions.length === 0 &&
      output.notificationsToCreate.length === 0 &&
      output.taskUpdates.length === 0 &&
      output.approvalsToCreate.length === 0 &&
      output.reportsToCreate.length === 0
    ) {
      return;
    }

    setState((prev) => {
      let nextTasks = [...prev.tasks];
      for (const upd of output.taskUpdates) {
        nextTasks = nextTasks.map((t) =>
          t.id === upd.taskId ? { ...t, ...upd.patch, updated_at: new Date().toISOString() } : t
        );
      }

      const newNotifs: AppNotification[] = output.notificationsToCreate.map((n) => ({
        ...n,
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        created_at: new Date().toISOString(),
      }));

      const newApprovals: Approval[] = output.approvalsToCreate.map((a) => ({
        ...a,
        id: `app-${crypto.randomUUID().slice(0, 8)}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));

      const newReports: Report[] = output.reportsToCreate.map((r) => ({
        ...r,
        id: `rep-${crypto.randomUUID().slice(0, 8)}`,
        created_at: new Date().toISOString(),
      }));

      const nextWorkflows = prev.workflows.map((wf) => {
        const hit = output.workflowUpdates.find((u) => u.workflowId === wf.id);
        return hit ? { ...wf, run_count: hit.runCount, last_run_at: hit.lastRunAt } : wf;
      });

      return {
        ...prev,
        tasks: nextTasks,
        workflows: nextWorkflows,
        executions: [...output.executions, ...prev.executions].slice(0, 100),
        notifications: [...newNotifs, ...prev.notifications].slice(0, 100),
        approvals: [...newApprovals, ...prev.approvals],
        reports: [...newReports, ...prev.reports],
      };
    });
  }, []);

  const appendActivity = useCallback(
    (action: string, entity_type: string, details: string, entity_id?: string) => {
      const entry: ActivityLog = {
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        user_id: currentUser?.id || null,
        user_name: currentUser?.full_name || 'System',
        action,
        entity_type,
        entity_id: entity_id || null,
        details,
        created_at: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        activities: [entry, ...prev.activities].slice(0, 100),
      }));
      if (isSupabaseConfigured && supabase) {
        supabase.from('activity_logs').insert(entry).then(() => {});
      }
    },
    [currentUser]
  );

  // AUTH
  const login = async (email: string, password?: string) => {
    if (isSupabaseConfigured && supabase && password) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { ok: false, error: error.message };
      setState((prev) => ({ ...prev, currentUserId: data.user?.id || null }));
      return { ok: true };
    }

    const found = state.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!found) {
      return { ok: false, error: 'No account found with that email. Try a Demo Role button or Register.' };
    }
    setState((prev) => ({ ...prev, currentUserId: found.id }));
    return { ok: true };
  };

  const register = async (fullName: string, email: string, password: string, role: UserRole) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, role } },
      });
      if (error) return { ok: false, error: error.message };
      if (data.user) {
        setState((prev) => ({ ...prev, currentUserId: data.user!.id }));
      }
      return { ok: true };
    }

    if (state.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newUser: UserProfile = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      email,
      full_name: fullName,
      role,
      team_id: state.teams[0]?.id || null,
      department: role === 'admin' ? 'Operations' : role === 'manager' ? 'Engineering' : 'Product & Design',
      status: 'active',
      created_at: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      currentUserId: newUser.id,
    }));
    return { ok: true };
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setState((prev) => ({ ...prev, currentUserId: null }));
  };

  const loginDemoRole = (role: UserRole) => {
    const user = state.users.find((u) => u.role === role) || state.users[0];
    if (user) {
      setState((prev) => ({ ...prev, currentUserId: user.id }));
    }
  };

  // TASKS
  const createTask: AppContextValue['createTask'] = async (input) => {
    const aiScore = state.settings.autoPrioritization
      ? computeAIPriorityScore(input.title, input.description, input.priority, input.deadline)
      : 50;

    const nowIso = new Date().toISOString();
    const newTask: Task = {
      id: `task-${crypto.randomUUID().slice(0, 8)}`,
      title: input.title,
      description: input.description,
      status: 'To Do',
      priority: input.priority,
      ai_priority_score: aiScore,
      progress: 0,
      assignee_id: input.assignee_id || null,
      created_by: currentUser?.id || null,
      team_id: input.team_id || null,
      deadline: input.deadline,
      tags: input.tags || [],
      attachments: input.attachments || [],
      comments: [],
      created_at: nowIso,
      updated_at: nowIso,
    };

    setState((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    appendActivity('Created task', 'task', `Created "${newTask.title}" (${newTask.priority})`, newTask.id);

    if (newTask.assignee_id) {
      const notif: AppNotification = {
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        user_id: newTask.assignee_id,
        title: 'New Task Assigned',
        message: `You were assigned "${newTask.title}" (Priority: ${newTask.priority}).`,
        type: 'task_assigned',
        is_read: false,
        link: 'tasks',
        created_at: nowIso,
      };
      setState((prev) => ({ ...prev, notifications: [notif, ...prev.notifications] }));
    }

    if (isSupabaseConfigured && supabase) {
      await supabase.from('tasks').insert(newTask);
    }

    const wfOutput = await runMatchingWorkflows(state.workflows, {
      trigger: 'task_created',
      task: newTask,
      users: state.users,
      tasks: [newTask, ...state.tasks],
      n8nWebhookUrl: state.settings.n8nWebhookUrl,
    });
    applyEngineOutput(wfOutput);

    return newTask;
  };

  const updateTask = async (taskId: string, patch: Partial<Task>) => {
    const existing = state.tasks.find((t) => t.id === taskId);
    if (!existing) return;

    const statusChanged = patch.status && patch.status !== existing.status;
    const progress =
      patch.status === 'Completed'
        ? 100
        : patch.progress !== undefined
        ? patch.progress
        : existing.progress;

    const updated: Task = {
      ...existing,
      ...patch,
      progress,
      updated_at: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? updated : t)),
    }));

    if (statusChanged) {
      appendActivity('Updated task status', 'task', `Moved "${updated.title}" to ${updated.status}`, taskId);
      const wfOutput = await runMatchingWorkflows(state.workflows, {
        trigger: 'task_status_changed',
        task: updated,
        users: state.users,
        tasks: state.tasks,
        n8nWebhookUrl: state.settings.n8nWebhookUrl,
      });
      applyEngineOutput(wfOutput);
    }

    if (isSupabaseConfigured && supabase) {
      await supabase.from('tasks').update(patch).eq('id', taskId);
    }
  };

  const deleteTask = async (taskId: string) => {
    const target = state.tasks.find((t) => t.id === taskId);
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    if (target) {
      appendActivity('Deleted task', 'task', `Removed "${target.title}"`, taskId);
    }
    if (isSupabaseConfigured && supabase) {
      await supabase.from('tasks').delete().eq('id', taskId);
    }
  };

  const addTaskComment = async (taskId: string, content: string) => {
    const comment = {
      id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
      task_id: taskId,
      user_id: currentUser?.id || 'system',
      user_name: currentUser?.full_name || 'User',
      content,
      created_at: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, comments: [...(t.comments || []), comment] } : t
      ),
    }));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('task_comments').insert({
        task_id: taskId,
        user_id: currentUser?.id,
        content,
      });
    }
  };

  // WORKFLOWS
  const createWorkflow: AppContextValue['createWorkflow'] = async (wf) => {
    const nowIso = new Date().toISOString();
    const newWf: Workflow = {
      ...wf,
      id: `wf-${crypto.randomUUID().slice(0, 8)}`,
      run_count: 0,
      created_at: nowIso,
      updated_at: nowIso,
    };
    setState((prev) => ({ ...prev, workflows: [newWf, ...prev.workflows] }));
    appendActivity('Created workflow', 'workflow', `Configured automation "${newWf.name}"`, newWf.id);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('workflows').insert(newWf);
    }
  };

  const toggleWorkflow = async (workflowId: string) => {
    const target = state.workflows.find((w) => w.id === workflowId);
    if (!target) return;
    const nextEnabled = !target.is_enabled;
    setState((prev) => ({
      ...prev,
      workflows: prev.workflows.map((w) =>
        w.id === workflowId ? { ...w, is_enabled: nextEnabled } : w
      ),
    }));
    appendActivity(
      nextEnabled ? 'Enabled workflow' : 'Disabled workflow',
      'workflow',
      `${nextEnabled ? 'Activated' : 'Paused'} "${target.name}"`,
      workflowId
    );
    if (isSupabaseConfigured && supabase) {
      await supabase.from('workflows').update({ is_enabled: nextEnabled }).eq('id', workflowId);
    }
  };

  const deleteWorkflow = async (workflowId: string) => {
    setState((prev) => ({
      ...prev,
      workflows: prev.workflows.filter((w) => w.id !== workflowId),
    }));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('workflows').delete().eq('id', workflowId);
    }
  };

  const triggerWorkflowManually = async (trigger: WorkflowTriggerType, taskId?: string) => {
    const sampleTask = taskId
      ? state.tasks.find((t) => t.id === taskId)
      : state.tasks.find((t) => t.status !== 'Completed') || state.tasks[0];

    const output = await runMatchingWorkflows(state.workflows, {
      trigger,
      task: sampleTask,
      approval: state.approvals[0],
      users: state.users,
      tasks: state.tasks,
      n8nWebhookUrl: state.settings.n8nWebhookUrl,
    });
    applyEngineOutput(output);
    appendActivity('Executed workflow trigger', 'workflow', `Manually fired "${trigger}"`, undefined);
    return output.executions;
  };

  // APPROVALS
  const submitApproval: AppContextValue['submitApproval'] = async (input) => {
    const nowIso = new Date().toISOString();
    const newApp: Approval = {
      id: `app-${crypto.randomUUID().slice(0, 8)}`,
      title: input.title,
      description: input.description,
      request_type: input.request_type,
      status: 'Pending',
      requester_id: currentUser?.id || state.users[0].id,
      approver_id: input.approver_id,
      task_id: input.task_id || null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    setState((prev) => ({ ...prev, approvals: [newApp, ...prev.approvals] }));
    appendActivity('Submitted approval', 'approval', `Submitted "${newApp.title}" (${newApp.request_type})`, newApp.id);

    const wfOutput = await runMatchingWorkflows(state.workflows, {
      trigger: 'approval_submitted',
      approval: newApp,
      users: state.users,
      tasks: state.tasks,
      n8nWebhookUrl: state.settings.n8nWebhookUrl,
    });
    applyEngineOutput(wfOutput);

    if (isSupabaseConfigured && supabase) {
      await supabase.from('approvals').insert(newApp);
    }
  };

  const decideApproval = async (
    approvalId: string,
    decision: 'Approved' | 'Rejected',
    comment?: string
  ) => {
    const existing = state.approvals.find((a) => a.id === approvalId);
    if (!existing) return;
    const nowIso = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      approvals: prev.approvals.map((a) =>
        a.id === approvalId
          ? {
              ...a,
              status: decision,
              rejection_comment: comment || null,
              decision_at: nowIso,
              updated_at: nowIso,
            }
          : a
      ),
      notifications: [
        {
          id: `notif-${crypto.randomUUID().slice(0, 8)}`,
          user_id: existing.requester_id,
          title: `Approval ${decision}`,
          message: `Your request "${existing.title}" was ${decision.toLowerCase()}${comment ? `: "${comment}"` : '.'}`,
          type: 'approval_decision',
          is_read: false,
          link: 'approvals',
          created_at: nowIso,
        },
        ...prev.notifications,
      ],
    }));

    // If linked to a task and approved, auto-advance task to Completed if Under Review
    if (decision === 'Approved' && existing.task_id) {
      const linkedTask = state.tasks.find((t) => t.id === existing.task_id);
      if (linkedTask && linkedTask.status === 'Under Review') {
        await updateTask(linkedTask.id, { status: 'Completed' as TaskStatus, progress: 100 });
      }
    }

    appendActivity(
      `${decision} request`,
      'approval',
      `${decision} "${existing.title}"${comment ? ` (${comment})` : ''}`,
      approvalId
    );

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('approvals')
        .update({ status: decision, rejection_comment: comment || null, decision_at: nowIso })
        .eq('id', approvalId);
    }
  };

  // REPORTS
  const generateReport = async (reportType: ReportType, customTitle?: string) => {
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter((t) => t.status === 'Completed').length;
    const overdueTasks = state.tasks.filter(
      (t) => t.status !== 'Completed' && t.deadline && new Date(t.deadline).getTime() < Date.now()
    ).length;
    const activeWorkflows = state.workflows.filter((w) => w.is_enabled).length;
    const successExecs = state.executions.filter((e) => e.status === 'success').length;
    const pendingApprovals = state.approvals.filter((a) => a.status === 'Pending').length;

    const labels: Record<ReportType, string> = {
      daily_activity: 'Daily Activity Report',
      weekly_productivity: 'Weekly Productivity Report',
      monthly_performance: 'Monthly Performance Report',
      task_completion: 'Task Completion Report',
      workflow_execution: 'Workflow Execution Report',
      approval_status: 'Approval Status Report',
    };

    const report: Report = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      title: customTitle || `${labels[reportType]} – ${new Date().toLocaleDateString()}`,
      report_type: reportType,
      generated_by: currentUser?.id || null,
      summary: `Live snapshot: ${completedTasks}/${totalTasks} tasks completed (${totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0}%), ${overdueTasks} overdue, ${activeWorkflows} active workflows, and ${pendingApprovals} pending approvals.`,
      metrics: {
        totalTasks,
        completedTasks,
        completionRate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
        overdueTasks,
        activeWorkflows,
        workflowSuccessRate: state.executions.length
          ? Math.round((successExecs / state.executions.length) * 100)
          : 100,
        pendingApprovals,
      },
      created_at: new Date().toISOString(),
    };

    setState((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
    appendActivity('Generated report', 'report', `Created "${report.title}"`, report.id);

    if (isSupabaseConfigured && supabase) {
      await supabase.from('reports').insert(report);
    }
    return report;
  };

  // NOTIFICATIONS
  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
    }));
  };

  const clearNotifications = () => {
    setState((prev) => ({ ...prev, notifications: [] }));
  };

  // ADMIN & SETTINGS
  const updateUserRole = (userId: string, role: UserRole) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
    }));
    appendActivity('Updated user role', 'user', `Changed role to ${role}`, userId);
  };

  const updateSettings = (patch: Partial<SystemSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
    appendActivity('Updated system settings', 'settings', 'Modified SmartFlow automation configuration');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({
      currentUserId: state.currentUserId || DEMO_USERS[0].id,
      users: DEMO_USERS,
      teams: DEMO_TEAMS,
      tasks: DEMO_TASKS,
      workflows: DEMO_WORKFLOWS,
      executions: DEMO_EXECUTIONS,
      approvals: DEMO_APPROVALS,
      notifications: DEMO_NOTIFICATIONS,
      reports: DEMO_REPORTS,
      activities: DEMO_ACTIVITIES,
      settings: DEFAULT_SETTINGS,
    });
  };

  return (
    <AppContext.Provider
      value={{
        isDemoMode: !isSupabaseConfigured,
        isLoading,
        currentUser,
        users: state.users,
        teams: state.teams,
        tasks: state.tasks,
        workflows: state.workflows,
        executions: state.executions,
        approvals: state.approvals,
        notifications: state.notifications,
        reports: state.reports,
        activities: state.activities,
        settings: state.settings,
        login,
        register,
        logout,
        loginDemoRole,
        createTask,
        updateTask,
        deleteTask,
        addTaskComment,
        createWorkflow,
        toggleWorkflow,
        deleteWorkflow,
        triggerWorkflowManually,
        submitApproval,
        decideApproval,
        generateReport,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        updateUserRole,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

