import { useState } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import OperationsTab from './components/OperationsTab';
import InvestigationTab from './components/InvestigationTab';
import EvidenceDashboardTab from './components/EvidenceDashboardTab';
import AnalyticsTab from './components/AnalyticsTab';

const TABS = [
  { id: 'operations', label: 'Main Operations' },
  { id: 'investigation', label: 'Investigation' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'analytics', label: 'Analytics' },
];

export default function DashboardHome() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('operations');

  return (
    <div>
      <div className="mb-4 flex items-center gap-3 sm:mb-6">
        <LayoutDashboard className="h-6 w-6 shrink-0 text-cyan-400 sm:h-7 sm:w-7" />
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-text-primary sm:text-xl">Welcome back, {user?.name}</h1>
          <p className="text-xs text-text-secondary sm:text-sm">
            Signed in as <span className="font-medium text-text-primary">{user?.role}</span>
          </p>
        </div>
      </div>

      <div className="no-scrollbar -mx-3.5 mb-5 flex gap-1 overflow-x-auto border-b border-surface-border px-3.5 sm:mx-0 sm:mb-6 sm:px-0">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors active:opacity-80 sm:px-4 ${
              activeTab === tab.id
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'operations' && <OperationsTab />}
      {activeTab === 'investigation' && <InvestigationTab />}
      {activeTab === 'evidence' && <EvidenceDashboardTab />}
      {activeTab === 'analytics' && <AnalyticsTab />}
    </div>
  );
}
