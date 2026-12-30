import type { Task, TaskPriority, UserProfile, Workflow } from '../types';

/**
 * AI-based task prioritization: computes a 0-100 urgency/impact score
 * based on deadline proximity, priority, and keywords.
 */
export function computeAIPriorityScore(
  title: string,
  description: string,
  priority: TaskPriority,
  deadline?: string
): number {
  let score = priority === 'High' ? 72 : priority === 'Medium' ? 48 : 25;
  const text = `${title} ${description}`.toLowerCase();

  const urgentKeywords = ['urgent', 'security', 'outage', 'deploy', 'compliance', 'audit', 'critical', 'production', 'overdue', 'deadline'];
  for (const kw of urgentKeywords) {
    if (text.includes(kw)) score += 6;
  }

  if (deadline) {
    const hoursLeft = (new Date(deadline).getTime() - Date.now()) / (1000 * 3600);
    if (hoursLeft < 0) score += 22;
    else if (hoursLeft <= 24) score += 16;
    else if (hoursLeft <= 72) score += 8;
  }

  return Math.min(100, Math.max(5, Math.round(score)));
}

/**
 * Duplicate task detection using normalized token overlap (Jaccard similarity).
 */
export function findDuplicateTasks(title: string, existingTasks: Task[]): Task[] {
  const normalize = (s: string) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 2)
    );

  const targetTokens = normalize(title);
  if (targetTokens.size === 0) return [];

  return existingTasks.filter((t) => {
    const tokens = normalize(t.title);
    if (tokens.size === 0) return false;
    let intersection = 0;
    targetTokens.forEach((tok) => {
      if (tokens.has(tok)) intersection++;
    });
    const union = new Set([...targetTokens, ...tokens]).size;
    return union > 0 && intersection / union >= 0.45;
  });
}

/**
 * Smart workload distribution: recommends the active user with the fewest open tasks
 * (optionally filtered by team_id).
 */
export function recommendOptimalAssignee(
  users: UserProfile[],
  tasks: Task[],
  teamId?: string | null
): { user: UserProfile | null; activeCount: number } {
  const candidates = users.filter(
    (u) => u.status === 'active' && (!teamId || u.team_id === teamId)
  );
  const pool = candidates.length > 0 ? candidates : users.filter((u) => u.status === 'active');
  if (pool.length === 0) return { user: null, activeCount: 0 };

  let bestUser = pool[0];
  let minLoad = Infinity;

  for (const u of pool) {
    const load = tasks.filter(
      (t) => t.assignee_id === u.id && t.status !== 'Completed'
    ).length;
    if (load < minLoad) {
      minLoad = load;
      bestUser = u;
    }
  }

  return { user: bestUser, activeCount: minLoad };
}

/**
 * Intelligent workflow recommendations based on current workspace state.
 */
export function getWorkflowRecommendations(
  tasks: Task[],
  workflows: Workflow[]
): Array<{ id: string; title: string; reason: string; trigger: Workflow['trigger_type'] }> {
  const recs: Array<{ id: string; title: string; reason: string; trigger: Workflow['trigger_type'] }> = [];
  const unassignedCount = tasks.filter((t) => !t.assignee_id && t.status !== 'Completed').length;
  const overdueCount = tasks.filter(
    (t) => t.status !== 'Completed' && t.deadline && new Date(t.deadline).getTime() < Date.now()
  ).length;
  const hasStatusSync = workflows.some((w) => w.trigger_type === 'task_status_changed');

  if (unassignedCount > 0) {
    recs.push({
      id: 'rec-unassigned',
      title: 'Auto-Assign Unclaimed Tasks',
      reason: `${unassignedCount} active task(s) currently have no owner. Enable Smart Auto-Assignment to balance team load.`,
      trigger: 'task_created',
    });
  }

  if (overdueCount > 0) {
    recs.push({
      id: 'rec-overdue',
      title: 'Escalate Overdue Deadlines',
      reason: `${overdueCount} task(s) are past deadline. Add a 24-hour Deadline Sentinel to prevent SLA slips.`,
      trigger: 'deadline_approaching',
    });
  }

  if (!hasStatusSync) {
    recs.push({
      id: 'rec-review-gate',
      title: 'Auto-Create Approval on Under Review',
      reason: 'No workflow is listening to "Task Status Changed". Automate manager sign-off when tasks enter Under Review.',
      trigger: 'task_status_changed',
    });
  }

  return recs;
}

