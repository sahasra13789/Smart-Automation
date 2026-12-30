import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { AuthScreen } from './components/AuthScreen';
import { Layout, type NavTab } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { TasksView } from './components/TasksView';
import { WorkflowsView } from './components/WorkflowsView';
import { ApprovalsView } from './components/ApprovalsView';
import { AIAssistantView } from './components/AIAssistantView';
import { ReportsView } from './components/ReportsView';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';

function SmartFlowShell() {
  const { currentUser, isLoading } = useApp();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#05070D] flex items-center justify-center text-sm text-[#8AB4FF]">
        Initializing SmartFlow Automation OS...
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen />;
  }

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
          {activeTab === 'tasks' && <TasksView />}
          {activeTab === 'workflows' && <WorkflowsView />}
          {activeTab === 'approvals' && <ApprovalsView />}
          {activeTab === 'assistant' && <AIAssistantView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'notifications' && <NotificationsView />}
          {activeTab === 'settings' && <SettingsView />}
        </motion.div>
      </AnimatePresence>
    </Layout>
  );
}

export function App() {
  return (
    <AppProvider>
      <SmartFlowShell />
    </AppProvider>
  );
}

export default App;
