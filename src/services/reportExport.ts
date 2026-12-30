import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Approval, Report, Task, UserProfile, Workflow } from '../types';

export function exportReportToCSV(
  report: Report,
  tasks: Task[],
  users: UserProfile[]
): void {
  const headers = ['Task ID', 'Title', 'Status', 'Priority', 'AI Score', 'Progress %', 'Assignee', 'Deadline'];
  const rows = tasks.map((t) => {
    const owner = users.find((u) => u.id === t.assignee_id)?.full_name || 'Unassigned';
    return [
      t.id,
      `"${t.title.replace(/"/g, '""')}"`,
      t.status,
      t.priority,
      String(t.ai_priority_score),
      String(t.progress),
      `"${owner}"`,
      t.deadline ? new Date(t.deadline).toISOString().split('T')[0] : 'N/A',
    ].join(',');
  });

  const csvContent = [
    `# SmartFlow Report: ${report.title}`,
    `# Generated: ${new Date(report.created_at).toLocaleString()}`,
    `# Summary: "${report.summary.replace(/"/g, '""')}"`,
    '',
    headers.join(','),
    ...rows,
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${report.report_type}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportToPDF(
  report: Report,
  tasks: Task[],
  workflows: Workflow[],
  approvals: Approval[],
  users: UserProfile[]
): void {
  const doc = new jsPDF();

  doc.setFillColor(5, 7, 13);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(138, 180, 255);
  doc.setFontSize(18);
  doc.text('SmartFlow – Smart Automation Report', 14, 15);
  doc.setTextColor(245, 247, 255);
  doc.setFontSize(11);
  doc.text(report.title, 14, 24);
  doc.setFontSize(9);
  doc.setTextColor(146, 155, 176);
  doc.text(`Generated: ${new Date(report.created_at).toLocaleString()}`, 14, 30);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(10);
  doc.text(report.summary, 14, 44, { maxWidth: 180 });

  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const activeWf = workflows.filter((w) => w.is_enabled).length;
  const pendingApp = approvals.filter((a) => a.status === 'Pending').length;

  autoTable(doc, {
    startY: 54,
    head: [['Metric', 'Value']],
    body: [
      ['Total Tasks', String(tasks.length)],
      ['Completed Tasks', String(completed)],
      ['Completion Rate', `${tasks.length ? Math.round((completed / tasks.length) * 100) : 0}%`],
      ['Active Automated Workflows', String(activeWf)],
      ['Pending Approvals', String(pendingApp)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [0, 71, 255] },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 110;

  autoTable(doc, {
    startY: finalY + 10,
    head: [['Task Title', 'Status', 'Priority', 'Progress', 'Assignee']],
    body: tasks.map((t) => [
      t.title,
      t.status,
      t.priority,
      `${t.progress}%`,
      users.find((u) => u.id === t.assignee_id)?.full_name || 'Unassigned',
    ]),
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 255] },
  });

  doc.save(`${report.report_type}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

