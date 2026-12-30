import type {
  AppNotification,
  Approval,
  Report,
  Task,
  UserProfile,
  Workflow,
  WorkflowCondition,
  WorkflowExecution,
  WorkflowTriggerType,
} from '../types';
import { recommendOptimalAssignee } from './smartFeatures';

export interface WorkflowContext {
  trigger: WorkflowTriggerType;
  task?: Task;
  approval?: Approval;
  users: UserProfile[];
  tasks: Task[];
  n8nWebhookUrl?: string;
}

export interface WorkflowEngineOutput {
  executions: WorkflowExecution[];
  notificationsToCreate: Omit<AppNotification, 'id' | 'created_at'>[];
  taskUpdates: Array<{ taskId: string; patch: Partial<Task> }>;
  approvalsToCreate: Array<Omit<Approval, 'id' | 'created_at' | 'updated_at'>>;
  reportsToCreate: Array<Omit<Report, 'id' | 'created_at'>>;
  workflowUpdates: Array<{ workflowId: string; runCount: number; lastRunAt: string }>;
}

function evaluateConditions(conditions: WorkflowCondition[], ctx: WorkflowContext): boolean {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every((cond) => {
    if (cond.field === 'always') return true;

    let actual = '';
    if (cond.field === 'priority' && ctx.task) actual = ctx.task.priority;
    else if (cond.field === 'status' && ctx.task) actual = ctx.task.status;
    else if (cond.field === 'team_id' && ctx.task) actual = ctx.task.team_id || '';
    else if (cond.field === 'request_type' && ctx.approval) actual = ctx.approval.request_type;

    const expected = cond.value.toLowerCase();
    const actualLow = actual.toLowerCase();

    if (cond.operator === 'equals') return actualLow === expected;
    if (cond.operator === 'not_equals') return actualLow !== expected;
    if (cond.operator === 'contains') return actualLow.includes(expected);
    return true;
  });
}

export async function runMatchingWorkflows(
  workflows: Workflow[],
  ctx: WorkflowContext
): Promise<WorkflowEngineOutput> {
  const output: WorkflowEngineOutput = {
    executions: [],
    notificationsToCreate: [],
    taskUpdates: [],
    approvalsToCreate: [],
    reportsToCreate: [],
    workflowUpdates: [],
  };

  const matching = workflows.filter(
    (wf) => wf.is_enabled && wf.trigger_type === ctx.trigger
  );

  for (const wf of matching) {
    const start = performance.now();
    const logs: string[] = [];
    const passed = evaluateConditions(wf.conditions, ctx);

    if (!passed) {
      output.executions.push({
        id: `exec-${crypto.randomUUID().slice(0, 8)}`,
        workflow_id: wf.id,
        workflow_name: wf.name,
        status: 'skipped',
        trigger_event: `${ctx.trigger}${ctx.task ? ` (${ctx.task.title})` : ''}`,
        logs: ['Conditions did not match payload; workflow skipped.'],
        duration_ms: Math.max(1, Math.round(performance.now() - start)),
        executed_at: new Date().toISOString(),
      });
      continue;
    }

    logs.push(`Trigger matched: ${ctx.trigger}`);
    let failed = false;
    let errorMessage: string | undefined;

    for (const action of wf.actions) {
      try {
        if (action.type === 'auto_assign' && ctx.task && !ctx.task.assignee_id) {
          const { user, activeCount } = recommendOptimalAssignee(
            ctx.users,
            ctx.tasks,
            ctx.task.team_id
          );
          if (user) {
            output.taskUpdates.push({
              taskId: ctx.task.id,
              patch: { assignee_id: user.id },
            });
            logs.push(`Auto-assigned task to ${user.full_name} (${activeCount} active tasks)`);
          }
        } else if (action.type === 'send_notification') {
          const targetUser =
            ctx.task?.assignee_id || ctx.approval?.approver_id || null;
          output.notificationsToCreate.push({
            user_id: targetUser,
            title: wf.name,
            message:
              action.message ||
              `Automated alert triggered for ${ctx.task?.title || ctx.approval?.title || 'workspace event'}`,
            type: 'workflow',
            is_read: false,
            link: ctx.task ? 'tasks' : ctx.approval ? 'approvals' : 'workflows',
          });
          logs.push('Dispatched in-app notification');
        } else if (action.type === 'create_approval' && ctx.task) {
          const manager =
            ctx.users.find((u) => u.role === 'manager' || u.role === 'admin') || ctx.users[0];
          if (manager) {
            output.approvalsToCreate.push({
              title: `Review: ${ctx.task.title}`,
              description: `Automatically generated approval request from workflow "${wf.name}".`,
              request_type: 'Task Sign-off',
              status: 'Pending',
              requester_id: ctx.task.assignee_id || ctx.task.created_by || manager.id,
              approver_id: manager.id,
              task_id: ctx.task.id,
            });
            logs.push(`Created approval request assigned to ${manager.full_name}`);
          }
        } else if (action.type === 'update_status' && ctx.task) {
          const nextStatus = (action.target as Task['status']) || 'Under Review';
          output.taskUpdates.push({
            taskId: ctx.task.id,
            patch: { status: nextStatus },
          });
          logs.push(`Updated task status to ${nextStatus}`);
        } else if (action.type === 'generate_report') {
          const completed = ctx.tasks.filter((t) => t.status === 'Completed').length;
          const total = ctx.tasks.length;
          output.reportsToCreate.push({
            title: `Automated ${action.target === 'daily_activity' ? 'Daily Activity' : 'Weekly Productivity'} Report`,
            report_type: (action.target as Report['report_type']) || 'weekly_productivity',
            generated_by: ctx.users[0]?.id || null,
            summary: `Generated automatically by workflow "${wf.name}". ${completed}/${total} tasks completed.`,
            metrics: {
              totalTasks: total,
              completedTasks: completed,
              completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
            },
          });
          logs.push('Generated automated report snapshot');
        } else if (action.type === 'call_n8n_webhook') {
          const url = action.target || ctx.n8nWebhookUrl;
          if (url) {
            await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                workflow: wf.name,
                trigger: ctx.trigger,
                task: ctx.task,
                approval: ctx.approval,
                timestamp: new Date().toISOString(),
              }),
            });
            logs.push(`Triggered external n8n webhook (${url})`);
          } else {
            logs.push('n8n webhook skipped (no webhook URL configured in Settings)');
          }
        }
      } catch (err) {
        failed = true;
        errorMessage = err instanceof Error ? err.message : 'Action execution error';
        logs.push(`ERROR: ${errorMessage}`);
      }
    }

    const executedAt = new Date().toISOString();
    output.workflowUpdates.push({
      workflowId: wf.id,
      runCount: wf.run_count + 1,
      lastRunAt: executedAt,
    });

    output.executions.push({
      id: `exec-${crypto.randomUUID().slice(0, 8)}`,
      workflow_id: wf.id,
      workflow_name: wf.name,
      status: failed ? 'failed' : 'success',
      trigger_event: `${ctx.trigger}${ctx.task ? ` (${ctx.task.title})` : ctx.approval ? ` (${ctx.approval.title})` : ''}`,
      logs,
      error_message: errorMessage || null,
      duration_ms: Math.max(18, Math.round(performance.now() - start)),
      executed_at: executedAt,
    });
  }

  return output;
}

