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
      <div className="mb-6 flex items-center gap-3">
        <LayoutDashboard className="h-7 w-7 text-cyan-400" />
        <div>
          <h1 className="text-xl font-semibold text-text-primary">Welcome back, {user?.name}</h1>
          <p className="text-sm text-text-secondary">
            Signed in as <span className="font-medium text-text-primary">{user?.role}</span>
          </p>
        </div>
      </div>

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-surface-border">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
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
