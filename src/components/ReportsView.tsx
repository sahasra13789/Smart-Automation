import { useState } from 'react';
import { Download, FileBarChart2, FileSpreadsheet, Plus } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { exportReportToCSV, exportReportToPDF } from '../services/reportExport';
import type { ReportType } from '../types';

const REPORT_TYPES: Array<{ value: ReportType; label: string }> = [
  { value: 'daily_activity', label: 'Daily Activity Report' },
  { value: 'weekly_productivity', label: 'Weekly Productivity Report' },
  { value: 'monthly_performance', label: 'Monthly Performance Report' },
  { value: 'task_completion', label: 'Task Completion Report' },
  { value: 'workflow_execution', label: 'Workflow Execution Report' },
  { value: 'approval_status', label: 'Approval Status Report' },
];

export function ReportsView() {
  const { reports, tasks, workflows, approvals, users, generateReport } = useApp();
  const [selectedType, setSelectedType] = useState<ReportType>('weekly_productivity');
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await generateReport(selectedType);
    } finally {
      setGenerating(false);
    }
  };

  const chartData = [
    { name: 'To Do', count: tasks.filter((t) => t.status === 'To Do').length },
    { name: 'In Progress', count: tasks.filter((t) => t.status === 'In Progress').length },
    { name: 'Under Review', count: tasks.filter((t) => t.status === 'Under Review').length },
    { name: 'Completed', count: tasks.filter((t) => t.status === 'Completed').length },
  ];

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[#F5F7FF]">Automated Report Generation</h3>
          <p className="text-xs text-[#929BB0]">
            Compile live database metrics into interactive reports with one-click PDF and CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as ReportType)}
            className="px-3.5 py-2 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-xs text-[#F5F7FF]"
          >
            {REPORT_TYPES.map((rt) => (
              <option key={rt.value} value={rt.value}>
                {rt.label}
              </option>
            ))}
          </select>

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="px-4 py-2 rounded-xl blue-glow-btn text-xs font-semibold text-white flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {generating ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      </div>

      {/* Live Metrics Chart */}
      <div className="glass-panel rounded-2xl p-5">
        <h4 className="text-sm font-semibold text-[#F5F7FF] mb-1">Live Task Throughput Snapshot</h4>
        <p className="text-xs text-[#929BB0] mb-4">Used as the source dataset for generated reports</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(138,180,255,0.08)" />
              <XAxis dataKey="name" stroke="#929BB0" fontSize={12} />
              <YAxis stroke="#929BB0" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#090D18',
                  borderColor: 'rgba(37,99,255,0.4)',
                  borderRadius: '12px',
                }}
              />
              <Bar dataKey="count" fill="#2563FF" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Generated Reports List */}
      <div className="space-y-3">
        {reports.map((rep) => (
          <div
            key={rep.id}
            className="glass-panel rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <FileBarChart2 className="w-4 h-4 text-[#8AB4FF]" />
                <h4 className="text-sm font-semibold text-[#F5F7FF]">{rep.title}</h4>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-[#0047FF]/20 text-[#8AB4FF]">
                  {rep.report_type}
                </span>
              </div>
              <p className="text-xs text-[#929BB0]">{rep.summary}</p>
              <div className="text-[11px] text-[#929BB0]">
                Generated: {new Date(rep.created_at).toLocaleString()}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => exportReportToCSV(rep, tasks, users)}
                className="px-3.5 py-2 rounded-xl bg-[#05070D]/80 hover:bg-[#0047FF]/20 border border-[#8AB4FF]/20 text-xs font-medium text-[#8AB4FF] flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                onClick={() => exportReportToPDF(rep, tasks, workflows, approvals, users)}
                className="px-3.5 py-2 rounded-xl blue-glow-btn text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

