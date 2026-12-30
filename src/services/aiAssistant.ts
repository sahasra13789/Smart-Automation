import type {
  AIAssistantMessage,
  ActivityLog,
  Approval,
  Task,
  Team,
  UserProfile,
  Workflow,
} from '../types';
import { getWorkflowRecommendations } from './smartFeatures';

interface AIContextData {
  tasks: Task[];
  approvals: Approval[];
  workflows: Workflow[];
  activities: ActivityLog[];
  teams: Team[];
  users: UserProfile[];
}

export async function processAICommand(
  prompt: string,
  data: AIContextData
): Promise<Omit<AIAssistantMessage, 'id' | 'timestamp'>> {
  const openAiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined;
  const low = prompt.toLowerCase();

  // Check for mutating / sensitive intents that require explicit confirmation
  if (low.includes('create a task') || low.includes('create task') || low.includes('add task')) {
    const devTeam = data.teams.find(
      (t) =>
        low.includes(t.name.toLowerCase()) ||
        (low.includes('development') && t.name.toLowerCase().includes('eng'))
    );
    const titleMatch = prompt.match(/(?:called|titled|for|:)\s+"?([^"\n]+)"?/i);
    const suggestedTitle =
      titleMatch && !titleMatch[1].toLowerCase().includes('development team')
        ? titleMatch[1].trim()
        : devTeam
        ? `New ${devTeam.name} Automation Task`
        : 'New SmartFlow Operational Task';

    return {
      role: 'assistant',
      content: `I prepared a new task draft${devTeam ? ` for the **${devTeam.name}** team` : ''}. Please confirm before I create it in the database:`,
      pendingAction: {
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        label: 'Confirm Create Task',
        description: `Create "${suggestedTitle}" (Priority: High${devTeam ? `, Team: ${devTeam.name}` : ''}) with Smart Auto-Assignment.`,
        type: 'create_task',
        payload: {
          title: suggestedTitle,
          teamId: devTeam?.id || data.teams[0]?.id || null,
          priority: low.includes('low') ? 'Low' : low.includes('medium') ? 'Medium' : 'High',
        },
        status: 'pending',
      },
    };
  }

  if (low.includes('generate') && low.includes('report')) {
    const reportType = low.includes('daily')
      ? 'daily_activity'
      : low.includes('monthly')
      ? 'monthly_performance'
      : 'weekly_productivity';

    return {
      role: 'assistant',
      content: `I can generate a fresh **${reportType.replace('_', ' ')}** report from live workspace metrics. Please confirm to publish it to the Reports Center:`,
      pendingAction: {
        id: `act-${crypto.randomUUID().slice(0, 8)}`,
        label: 'Confirm Generate Report',
        description: `Compile live metrics and save a new ${reportType.replace('_', ' ')} report.`,
        type: 'generate_report',
        payload: { reportType },
        status: 'pending',
      },
    };
  }

  // Read-only / analytical queries
  if (low.includes('pending approval') || (low.includes('approval') && low.includes('show'))) {
    const pending = data.approvals.filter((a) => a.status === 'Pending');
    if (pending.length === 0) {
      return {
        role: 'assistant',
        content: 'All caught up! There are currently **0 pending approvals** in the queue.',
      };
    }
    const lines = pending
      .map((a) => {
        const req = data.users.find((u) => u.id === a.requester_id)?.full_name || 'Team Member';
        return `• **${a.title}** (${a.request_type}) — requested by ${req}`;
      })
      .join('\n');
    return {
      role: 'assistant',
      content: `There are **${pending.length} pending approval(s)**:\n\n${lines}`,
    };
  }

  if (low.includes('overdue')) {
    const overdue = data.tasks.filter(
      (t) => t.status !== 'Completed' && t.deadline && new Date(t.deadline).getTime() < Date.now()
    );
    if (overdue.length === 0) {
      return {
        role: 'assistant',
        content: 'Great news — there are **no overdue tasks** right now.',
      };
    }
    const lines = overdue
      .map((t) => {
        const owner = data.users.find((u) => u.id === t.assignee_id)?.full_name || 'Unassigned';
        return `• **${t.title}** (Priority: ${t.priority}, Owner: ${owner}, Progress: ${t.progress}%)`;
      })
      .join('\n');
    return {
      role: 'assistant',
      content: `Found **${overdue.length} overdue task(s)** requiring attention:\n\n${lines}`,
    };
  }

  if (low.includes('summarize') || low.includes('activit')) {
    const recent = data.activities.slice(0, 5);
    const completedCount = data.tasks.filter((t) => t.status === 'Completed').length;
    const inProgressCount = data.tasks.filter((t) => t.status === 'In Progress').length;
    const lines = recent
      .map((a) => `• **${a.user_name || 'System'}**: ${a.action} — ${a.details}`)
      .join('\n');
    return {
      role: 'assistant',
      content: `**Today's Operational Summary**\n• Tasks Completed: **${completedCount}** | In Progress: **${inProgressCount}**\n• Pending Approvals: **${data.approvals.filter((a) => a.status === 'Pending').length}**\n\n**Recent Activity:**\n${lines || 'No recent activity logged.'}`,
    };
  }

  if (low.includes('recommend') || low.includes('automation') || low.includes('workflow')) {
    const recs = getWorkflowRecommendations(data.tasks, data.workflows);
    if (recs.length === 0) {
      return {
        role: 'assistant',
        content: 'Your automation coverage looks strong! All active triggers are healthy and balanced.',
      };
    }
    const lines = recs.map((r) => `• **${r.title}** (${r.trigger}): ${r.reason}`).join('\n');
    return {
      role: 'assistant',
      content: `Based on your current workspace telemetry, I recommend:\n\n${lines}`,
    };
  }

  // Optional OpenAI API call if key is configured
  if (openAiKey && openAiKey.startsWith('sk-')) {
    try {
      const systemContext = `You are SmartFlow AI, an enterprise automation assistant. Workspace stats: ${data.tasks.length} tasks (${data.tasks.filter((t) => t.status === 'Completed').length} completed), ${data.approvals.filter((a) => a.status === 'Pending').length} pending approvals, ${data.workflows.filter((w) => w.is_enabled).length} active workflows. Be concise, accurate, and actionable.`;
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemContext },
            { role: 'user', content: prompt },
          ],
          temperature: 0.4,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const reply = json.choices?.[0]?.message?.content;
        if (reply) {
          return { role: 'assistant', content: reply };
        }
      }
    } catch {
      // Fallback to local response below
    }
  }

  // Helpful fallback summary
  const total = data.tasks.length;
  const completed = data.tasks.filter((t) => t.status === 'Completed').length;
  const pendingApp = data.approvals.filter((a) => a.status === 'Pending').length;
  return {
    role: 'assistant',
    content: `Here is your live SmartFlow snapshot: **${completed}/${total} tasks completed**, **${pendingApp} pending approvals**, and **${data.workflows.filter((w) => w.is_enabled).length} active workflows**.\n\nTry asking me:\n• *"Create a task for the development team"*\n• *"Show all pending approvals"*\n• *"Which tasks are overdue?"*\n• *"Summarize today's activities"*\n• *"Generate this week's productivity report"*`,
  };
}

