import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Lock, Mail, Shield, Sparkles, User, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types';

export function AuthScreen() {
  const { login, register, loginDemoRole, isDemoMode } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('alex.vance@smartflow.ai');
  const [password, setPassword] = useState('smartflow123');
  const [role, setRole] = useState<UserRole>('employee');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res =
        mode === 'login'
          ? await login(email, password)
          : await register(fullName, email, password, role);
      if (!res.ok) {
        setError(res.error || 'Authentication failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#05070D] ambient-grid relative flex items-center justify-center p-4 overflow-hidden">
      {/* Ambient blue radial glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[520px] h-[520px] rounded-full bg-[#0047FF]/20 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[520px] h-[520px] rounded-full bg-[#2563FF]/15 blur-[140px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch relative z-10"
      >
        {/* Brand & Value Proposition Panel */}
        <div className="glass-panel rounded-2xl p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#0047FF]/15 border border-[#2563FF]/35 text-[#8AB4FF] text-xs font-medium mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Organizational Automation
            </div>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0047FF] to-[#2563FF] flex items-center justify-center shadow-[0_0_25px_rgba(0,71,255,0.5)]">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#F5F7FF]">SmartFlow</h1>
                <p className="text-xs text-[#8AB4FF] font-medium">Smart Automation System</p>
              </div>
            </div>

            <p className="text-lg font-semibold text-[#F5F7FF] mt-6 leading-snug">
              "Automate the Repetitive. Accelerate the Productive."
            </p>
            <p className="text-sm text-[#929BB0] mt-3 leading-relaxed">
              Orchestrate tasks, intelligent approvals, real-time workflows, AI natural-language commands, and automated PDF/CSV reporting in one unified command center.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <div className="text-xs uppercase tracking-wider text-[#929BB0] font-semibold">
              Instant Demo Access (Clearly Marked Demo Accounts)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  { role: 'admin', label: 'Admin', desc: 'Full Control' },
                  { role: 'manager', label: 'Manager', desc: 'Approvals & Teams' },
                  { role: 'employee', label: 'Employee', desc: 'Tasks & Requests' },
                ] as const
              ).map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => loginDemoRole(item.role)}
                  className="text-left p-3 rounded-xl bg-[#090D18]/90 border border-[#8AB4FF]/15 hover:border-[#2563FF] hover:bg-[#0047FF]/10 transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#F5F7FF] group-hover:text-[#8AB4FF]">
                      {item.label}
                    </span>
                    <Shield className="w-3.5 h-3.5 text-[#2563FF]" />
                  </div>
                  <p className="text-[11px] text-[#929BB0] mt-0.5">{item.desc}</p>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#929BB0]">
              Backend Mode:{' '}
              <span className="text-[#8AB4FF] font-medium">
                {isDemoMode ? 'Local Demo Persistence (configure .env for Supabase)' : 'Connected to Supabase'}
              </span>
            </p>
          </div>
        </div>

        {/* Login / Register Form */}
        <div className="glass-panel rounded-2xl p-8 flex flex-col justify-center">
          <div className="flex gap-2 p-1 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/10 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#0047FF] text-white shadow-[0_0_16px_rgba(0,71,255,0.4)]'
                  : 'text-[#929BB0] hover:text-[#F5F7FF]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#0047FF] text-white shadow-[0_0_16px_rgba(0,71,255,0.4)]'
                  : 'text-[#929BB0] hover:text-[#F5F7FF]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#929BB0] mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#929BB0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jordan Taylor"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF] focus:outline-none focus:border-[#2563FF]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#929BB0] mb-1.5">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#929BB0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF] focus:outline-none focus:border-[#2563FF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#929BB0] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#929BB0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF] focus:outline-none focus:border-[#2563FF]"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#929BB0] mb-1.5">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#05070D]/80 border border-[#8AB4FF]/15 text-sm text-[#F5F7FF] focus:outline-none focus:border-[#2563FF]"
                >
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl blue-glow-btn text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In to SmartFlow' : 'Create SmartFlow Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

