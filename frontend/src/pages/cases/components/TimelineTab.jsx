import { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  Download,
  FilePlus2,
  History,
  Loader2,
  ShieldCheck,
  ShieldX,
  UploadCloud,
} from 'lucide-react';
import { fetchCaseCustodyEvents } from '../../../services/casesApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { CUSTODY_ACTION, CUSTODY_ACTION_BADGE_CLASSES, CUSTODY_ACTION_LABELS } from '../../../utils/rbacConstants';

const ACTION_ICONS = {
  [CUSTODY_ACTION.CREATED]: FilePlus2,
  [CUSTODY_ACTION.UPLOADED]: UploadCloud,
  [CUSTODY_ACTION.DOWNLOADED]: Download,
  [CUSTODY_ACTION.TRANSFERRED]: ArrowRightLeft,
  [CUSTODY_ACTION.VERIFIED]: ShieldCheck,
  [CUSTODY_ACTION.VERIFICATION_FAILED]: ShieldX,
};

export default function TimelineTab({ caseItem }) {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetchCaseCustodyEvents(caseItem.id)
      .then((data) => {
        if (!cancelled) setEvents([...data].reverse());
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load the case timeline.'));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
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

  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-surface-border bg-surface-900 p-8 text-center text-text-muted">
        Nothing has happened on this case's evidence yet — activity will appear here as a chronological timeline.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-surface-border bg-surface-900 p-6">
      <div className="mb-6 flex items-center gap-2">
        <History className="h-5 w-5 text-cyan-400" />
        <h3 className="text-sm font-semibold text-text-primary">Case Activity Timeline</h3>
      </div>

      <ol className="relative flex flex-col gap-6 border-l-2 border-surface-border pl-8">
        {events.map((event) => {
          const Icon = ACTION_ICONS[event.action] ?? History;
          return (
            <li key={event.id} className="relative">
              <span
                className={`absolute -left-[41px] flex h-8 w-8 items-center justify-center rounded-full border-2 border-surface-900 ${CUSTODY_ACTION_BADGE_CLASSES[event.action] ?? 'bg-surface-700'}`}
              >
                <Icon className="h-4 w-4" />
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-text-primary">
                  {CUSTODY_ACTION_LABELS[event.action] ?? event.action}
                </span>
                <span className="text-xs text-text-muted">{new Date(event.timestamp).toLocaleString()}</span>
              </div>

              {event.evidence && (
                <p className="mt-0.5 font-hash text-xs text-text-muted">
                  {event.evidence.evidenceId} — {event.evidence.originalFileName}
                </p>
              )}

              <p className="mt-1 text-sm text-text-secondary">
                {event.action === CUSTODY_ACTION.TRANSFERRED ? (
                  <>
                    <span className="text-text-primary">{event.fromUser?.name ?? 'Unknown'}</span> handed off to{' '}
                    <span className="text-text-primary">{event.toUser?.name ?? 'Unknown'}</span> (by{' '}
                    {event.performedBy?.name ?? 'Unknown'})
                  </>
                ) : (
                  <>
                    Performed by <span className="text-text-primary">{event.performedBy?.name ?? 'System'}</span>
                  </>
                )}
              </p>

              {event.reason && <p className="mt-1 text-xs italic text-text-muted">"{event.reason}"</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
