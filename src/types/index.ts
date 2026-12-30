export type UserRole = 'admin' | 'manager' | 'employee';

export type TaskStatus = 'To Do' | 'In Progress' | 'Under Review' | 'Completed';
export type TaskPriority = 'High' | 'Medium' | 'Low';

export type WorkflowTriggerType =
  | 'task_created'
  | 'task_status_changed'
  | 'approval_submitted'
  | 'deadline_approaching'
  | 'reporting_period_ended';

export type WorkflowActionType =
  | 'auto_assign'
  | 'send_notification'
  | 'create_approval'
  | 'update_status'
  | 'generate_report'
  | 'call_n8n_webhook';

export type ApprovalStatus = 'Pending' | 'Approved' | 'Rejected';
export type ApprovalRequestType = 'Document' | 'Budget' | 'Task Sign-off' | 'Access' | 'Deployment';

export type NotificationType =
  | 'task_assigned'
  | 'approval_request'
  | 'approval_decision'
  | 'deadline'
  | 'overdue'
  | 'workflow'
  | 'system';

export type ReportType =
  | 'daily_activity'
  | 'weekly_productivity'
  | 'monthly_performance'
  | 'task_completion'
  | 'workflow_execution'
  | 'approval_status';

export interface Team {
  id: string;
  name: string;
  description: string;
  lead_id?: string | null;
  created_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  team_id?: string | null;
  department: string;
  avatar_url?: string | null;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface TaskAttachment {
  id: string;
  name: string;
  url: string;
  size: string;
}

export interface TaskComment {
  id: string;
  task_id: string;
  user_id: string;
  user_name: string;
  content: string;
  created_at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  ai_priority_score: number;
  progress: number;
  assignee_id?: string | null;
  created_by?: string | null;
  team_id?: string | null;
  deadline: string;
  tags: string[];
  attachments: TaskAttachment[];
  comments?: TaskComment[];
  created_at: string;
  updated_at: string;
}

export interface WorkflowCondition {
  field: 'priority' | 'status' | 'team_id' | 'request_type' | 'always';
  operator: 'equals' | 'not_equals' | 'contains';
  value: string;
}

export interface WorkflowAction {
  type: WorkflowActionType;
  target?: string;
  message?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  trigger_type: WorkflowTriggerType;
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  is_enabled: boolean;
  created_by?: string | null;
  run_count: number;
  last_run_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkflowExecution {
  id: string;
  workflow_id: string;
  workflow_name?: string;
  status: 'success' | 'failed' | 'skipped';
  trigger_event: string;
  logs: string[];
  error_message?: string | null;
  duration_ms: number;
  executed_at: string;
}

export interface Approval {
  id: string;
  title: string;
  description: string;
  request_type: ApprovalRequestType;
  status: ApprovalStatus;
  requester_id: string;
  approver_id: string;
  task_id?: string | null;
  rejection_comment?: string | null;
  decision_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppNotification {
  id: string;
  user_id?: string | null;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  link?: string | null;
  created_at: string;
}

export interface Report {
  id: string;
  title: string;
  report_type: ReportType;
  generated_by?: string | null;
  summary: string;
  metrics: Record<string, unknown>;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id?: string | null;
  user_name?: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details: string;
  created_at: string;
}

export interface SystemSettings {
  autoPrioritization: boolean;
  smartWorkloadBalancing: boolean;
  duplicateDetection: boolean;
  deadlineReminderHours: number;
  n8nWebhookUrl: string;
}

export interface AIAssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  pendingAction?: {
    id: string;
    label: string;
    description: string;
    type: 'create_task' | 'generate_report' | 'approve_all' | 'trigger_workflow';
    payload: Record<string, unknown>;
    status: 'pending' | 'confirmed' | 'cancelled';
  };
}

