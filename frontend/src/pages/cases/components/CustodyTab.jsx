import { useEffect, useState } from 'react';
import { ArrowRightLeft, Loader2, ShieldQuestion, UserRound } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { fetchEvidenceList } from '../../../services/evidenceApi';
import { fetchCaseCustodyEvents } from '../../../services/casesApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { CUSTODY_ACTION_BADGE_CLASSES, CUSTODY_ACTION_LABELS } from '../../../utils/rbacConstants';
import TransferCustodyModal from './TransferCustodyModal';

export default function CustodyTab({ caseItem }) {
  const { hasPermission } = useAuth();
  const canTransfer = hasPermission('EVIDENCE_TRANSFER');

  const [evidenceItems, setEvidenceItems] = useState([]);
  const [eventsByEvidence, setEventsByEvidence] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [transferTarget, setTransferTarget] = useState(null);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [evidenceRes, events] = await Promise.all([
        fetchEvidenceList({ caseId: caseItem.id, limit: 100 }),
        fetchCaseCustodyEvents(caseItem.id),
      ]);
      setEvidenceItems(evidenceRes.data);
      const grouped = {};
      for (const event of events) {
        if (!event.evidence) continue;
        if (!grouped[event.evidence.id]) grouped[event.evidence.id] = [];
        grouped[event.evidence.id].push(event);
      }
      setEventsByEvidence(grouped);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load chain-of-custody data.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseItem.id]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-10">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">{error}</div>
    );
  }

  if (evidenceItems.length === 0) {
    return (
      <div className="rounded-xl border border-surface-border bg-surface-900 p-8 text-center text-text-muted">
        No evidence has been uploaded to this case yet — chain-of-custody records will appear here once it has.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {evidenceItems.map((item) => {
        const events = eventsByEvidence[item.id] ?? [];
        return (
          <div key={item.id} className="rounded-xl border border-surface-border bg-surface-900 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-text-primary">{item.originalFileName}</p>
                <p className="font-hash text-xs text-text-muted">{item.evidenceId}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 rounded-md border border-surface-border bg-surface-800/60 px-3 py-1.5 text-sm text-text-secondary">
                  <UserRound className="h-3.5 w-3.5 text-cyan-400" />
                  Current custodian: <span className="font-medium text-text-primary">{item.currentCustodian?.name ?? 'Unknown'}</span>
                </div>
                {canTransfer && (
                  <button
                    type="button"
                    onClick={() => setTransferTarget(item)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-accent-500 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-accent-400"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" /> Transfer
                  </button>
                )}
              </div>
            </div>

            {events.length === 0 ? (
              <p className="flex items-center gap-1.5 text-sm text-text-muted">
                <ShieldQuestion className="h-4 w-4" /> No custody events recorded yet.
              </p>
            ) : (
              <ol className="flex flex-col gap-3 border-l border-surface-border pl-4">
                {events.map((event) => (
                  <li key={event.id} className="relative">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-surface-900 bg-cyan-400" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-medium ${CUSTODY_ACTION_BADGE_CLASSES[event.action] ?? ''}`}
                      >
                        {CUSTODY_ACTION_LABELS[event.action] ?? event.action}
                      </span>
                      <span className="text-xs text-text-muted">{new Date(event.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="mt-1 text-sm text-text-secondary">
                      {event.action === 'TRANSFERRED' ? (
                        <>
                          <span className="text-text-primary">{event.fromUser?.name ?? 'Unknown'}</span> →{' '}
                          <span className="text-text-primary">{event.toUser?.name ?? 'Unknown'}</span>
                          {' '}by {event.performedBy?.name ?? 'Unknown'}
                        </>
                      ) : (
                        <>by <span className="text-text-primary">{event.performedBy?.name ?? 'System'}</span></>
                      )}
                    </p>
                    {event.reason && <p className="mt-0.5 text-xs italic text-text-muted">"{event.reason}"</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        );
      })}

      {transferTarget && (
        <TransferCustodyModal
          evidenceItem={transferTarget}
          onClose={() => setTransferTarget(null)}
          onTransferred={() => {
            setTransferTarget(null);
            loadData();
          }}
        />
      )}
    </div>
  );
}
