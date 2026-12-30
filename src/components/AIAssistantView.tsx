import { useState } from 'react';
import { Bot, Check, Send, ShieldAlert, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { processAICommand } from '../services/aiAssistant';
import type { AIAssistantMessage, ReportType, TaskPriority } from '../types';

const SUGGESTIONS = [
  'Create a task for the development team.',
  'Show all pending approvals.',
  "Summarize today's activities.",
  "Generate this week's productivity report.",
  'Which tasks are overdue?',
  'Recommend opportunities for automation.',
];

export function AIAssistantView() {
  const { tasks, approvals, workflows, activities, teams, users, createTask, generateReport } =
    useApp();

  const [messages, setMessages] = useState<AIAssistantMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am **SmartFlow AI**. Ask me to analyze tasks, check overdue deadlines, summarize activity, recommend automations, or create tasks and reports (with your confirmation).',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || thinking) return;

    const userMsg: AIAssistantMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    try {
      const reply = await processAICommand(trimmed, {
        tasks,
        approvals,
        workflows,
        activities,
        teams,
        users,
      });
      setMessages((prev) => [
        ...prev,
        {
          ...reply,
          id: `msg-${Date.now() + 1}`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const handleConfirmAction = async (msgId: string) => {
    const target = messages.find((m) => m.id === msgId);
    if (!target?.pendingAction || target.pendingAction.status !== 'pending') return;

    const { type, payload } = target.pendingAction;
    let resultNote = 'Action completed.';

    if (type === 'create_task') {
      const created = await createTask({
        title: String(payload.title || 'New AI Task'),
        description: 'Created via SmartFlow AI Assistant',
        priority: (payload.priority as TaskPriority) || 'High',
        deadline: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
        team_id: (payload.teamId as string) || null,
      });
      resultNote = `Created task **"${created.title}"** (AI Score: ${created.ai_priority_score}/100).`;
    } else if (type === 'generate_report') {
      const rep = await generateReport((payload.reportType as ReportType) || 'weekly_productivity');
      resultNote = `Generated **"${rep.title}"** and saved it to the Reports Center.`;
    }

    setMessages((prev) => [
      ...prev.map((m) =>
        m.id === msgId && m.pendingAction
          ? { ...m, pendingAction: { ...m.pendingAction, status: 'confirmed' as const } }
          : m
      ),
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: `Done! ${resultNote}`,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleCancelAction = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.pendingAction
          ? { ...m, pendingAction: { ...m.pendingAction, status: 'cancelled' as const } }
          : m
      )
    );
  };

  return (
    <div className="glass-panel rounded-2xl flex flex-col h-[calc(100vh-9.5rem)] min-h-[520px] overflow-hidden">
      <div className="p-4 border-b border-[#8AB4FF]/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#0047FF]/25 border border-[#2563FF]/40 flex items-center justify-center text-[#8AB4FF]">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#F5F7FF]">SmartFlow AI Assistant</h3>
            <p className="text-[11px] text-[#929BB0]">
              Natural language command center with confirmation guardrails
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-[#8AB4FF]">
          <Sparkles className="w-3.5 h-3.5" />
          NLP Ready
        </span>
      </div>

      {/* Quick Prompts */}
      <div className="px-4 py-2.5 border-b border-[#8AB4FF]/10 flex items-center gap-2 overflow-x-auto">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => sendPrompt(s)}
            className="shrink-0 px-3 py-1.5 rounded-full bg-[#05070D]/80 hover:bg-[#0047FF]/20 border border-[#8AB4FF]/15 text-[11px] text-[#8AB4FF] transition-all cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] sm:max-w-[70%] rounded-2xl p-3.5 text-xs leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-[#0047FF] text-white shadow-[0_0_18px_rgba(0,71,255,0.3)]'
                  : 'bg-[#05070D]/85 border border-[#8AB4FF]/15 text-[#F5F7FF]'
              }`}
            >
              {m.content}

              {m.pendingAction && (
                <div className="mt-3 p-3 rounded-xl bg-[#090D18] border border-[#2563FF]/40 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Confirmation Required
                  </div>
                  <p className="text-[11px] text-[#929BB0]">{m.pendingAction.description}</p>

                  {m.pendingAction.status === 'pending' ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleConfirmAction(m.id)}
                        className="px-3 py-1.5 rounded-lg blue-glow-btn text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        {m.pendingAction.label}
                      </button>
                      <button
                        onClick={() => handleCancelAction(m.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#05070D] border border-[#8AB4FF]/15 text-[11px] text-[#929BB0] hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] font-semibold text-[#8AB4FF]">
                      Status: {m.pendingAction.status.toUpperCase()}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {thinking && (
          <div className="text-xs text-[#8AB4FF] animate-pulse">SmartFlow AI is analyzing workspace...</div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt(input);
        }}
        className="p-4 border-t border-[#8AB4FF]/10 flex gap-2.5 bg-[#05070D]/60"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask SmartFlow AI (e.g., 'Which tasks are overdue?')..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-[#090D18] border border-[#8AB4FF]/15 text-sm text-[#F5F7FF] focus:outline-none focus:border-[#2563FF]"
        />
        <button
          type="submit"
          disabled={!input.trim() || thinking}
          className="px-4 py-2.5 rounded-xl blue-glow-btn text-white flex items-center gap-2 text-xs font-semibold disabled:opacity-40 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
}
