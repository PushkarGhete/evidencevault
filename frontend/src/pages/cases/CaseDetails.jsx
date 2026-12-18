import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Loader2, Pencil, ShieldOff, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchCase, updateCaseStatus, deleteCase } from '../../services/casesApi';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { CASE_PRIORITY_BADGE_CLASSES, CASE_STATUS_BADGE_CLASSES } from '../../utils/rbacConstants';
import ConfirmDialog from '../../components/ConfirmDialog';
import EditCaseModal from './components/EditCaseModal';
import OverviewTab from './components/OverviewTab';
import InvestigatorsTab from './components/InvestigatorsTab';
import EvidenceTab from './components/EvidenceTab';
import CustodyTab from './components/CustodyTab';
import TimelineTab from './components/TimelineTab';
import AuditLogsTab from './components/AuditLogsTab';
import ReportsTab from './components/ReportsTab';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'investigators', label: 'Investigators' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'custody', label: 'Custody' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'reports', label: 'Reports' },
  { id: 'audit', label: 'Audit Logs' },
];

export default function CaseDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [caseItem, setCaseItem] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);

  const canEdit = hasPermission('CASE_EDIT');
  const canDelete = hasPermission('CASE_DELETE');

  const loadCase = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchCase(id);
      setCaseItem(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load this case.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleStatusChange = async (status) => {
    setIsChangingStatus(true);
    try {
      const updated = await updateCaseStatus(id, status);
      setCaseItem(updated);
      showToast(`Case status updated to ${status}.`, { type: 'success' });
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update status.'), { type: 'error' });
    } finally {
      setIsChangingStatus(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteCase(id);
      showToast('Case deleted.', { type: 'success' });
      navigate('/cases', { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete case.'), { type: 'error' });
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (error || !caseItem) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <ShieldOff className="h-10 w-10 text-danger-400" />
        <h1 className="text-lg font-semibold text-text-primary">Could not load case</h1>
        <p className="text-sm text-text-secondary">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/cases')}
          className="mt-2 rounded-md border border-surface-border px-4 py-2 text-sm text-text-secondary hover:bg-surface-800"
        >
          Back to Cases
        </button>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => navigate('/cases')}
        className="mb-3 inline-flex min-h-[36px] items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary active:opacity-80 sm:mb-4"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Cases
      </button>

      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="flex items-start gap-3">
          <Briefcase className="mt-1 h-6 w-6 shrink-0 text-cyan-400 sm:h-7 sm:w-7" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold text-text-primary sm:text-xl">{caseItem.title}</h1>
              <span
                className={`rounded border px-2 py-0.5 text-xs font-medium ${CASE_PRIORITY_BADGE_CLASSES[caseItem.priority] ?? ''}`}
              >
                {caseItem.priority}
              </span>
              <span
                className={`rounded border px-2 py-0.5 text-xs font-medium ${CASE_STATUS_BADGE_CLASSES[caseItem.status] ?? ''}`}
              >
                {caseItem.status}
              </span>
            </div>
            <p className="font-hash mt-1 text-xs text-text-muted sm:text-sm">
              {caseItem.caseId} · {caseItem.caseType}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-surface-border px-3 py-1.5 text-sm text-text-secondary transition-all hover:border-cyan-400/60 hover:text-cyan-400 active:scale-95 sm:flex-initial"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-surface-border px-3 py-1.5 text-sm text-text-secondary transition-all hover:border-danger-400/60 hover:text-danger-400 active:scale-95 sm:flex-initial"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="no-scrollbar -mx-3.5 mb-5 flex gap-1 overflow-x-auto border-b border-surface-border px-3.5 sm:mx-0 sm:mb-6 sm:px-0">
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

      {activeTab === 'overview' && (
        <OverviewTab caseItem={caseItem} onStatusChange={handleStatusChange} isChangingStatus={isChangingStatus} />
      )}
      {activeTab === 'investigators' && <InvestigatorsTab caseItem={caseItem} onUpdated={setCaseItem} />}
      {activeTab === 'evidence' && <EvidenceTab caseItem={caseItem} />}
      {activeTab === 'custody' && <CustodyTab caseItem={caseItem} />}
      {activeTab === 'timeline' && <TimelineTab caseItem={caseItem} />}
      {activeTab === 'reports' && <ReportsTab caseItem={caseItem} />}
      {activeTab === 'audit' && <AuditLogsTab caseItem={caseItem} />}

      {showEditModal && (
        <EditCaseModal
          caseItem={caseItem}
          onClose={() => setShowEditModal(false)}
          onUpdated={(updated) => {
            setCaseItem(updated);
            setShowEditModal(false);
          }}
        />
      )}

      {showDeleteConfirm && (
        <ConfirmDialog
          title="Delete case"
          description={`This permanently deletes ${caseItem.caseId} — ${caseItem.title}. This action cannot be undone.`}
          confirmLabel="Delete"
          isLoading={isDeleting}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  );
}
