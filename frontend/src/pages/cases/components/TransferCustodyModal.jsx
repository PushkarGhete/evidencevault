import { useEffect, useState } from 'react';
import { ArrowRightLeft, Loader2 } from 'lucide-react';
import Modal from '../../../components/Modal';
import FormField, { inputClasses } from '../../../components/FormField';
import { fetchAssignableUsers } from '../../../services/casesApi';
import { transferCustody } from '../../../services/evidenceApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { useToast } from '../../../context/ToastContext';

export default function TransferCustodyModal({ evidenceItem, onClose, onTransferred }) {
  const { showToast } = useToast();
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [toUserId, setToUserId] = useState('');
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAssignableUsers()
      .then((users) => {
        const candidates = users.filter((u) => u.id !== evidenceItem.currentCustodian?.id);
        setAssignableUsers(candidates);
        if (candidates.length > 0) setToUserId(candidates[0].id);
      })
      .catch((err) => setError(getErrorMessage(err, 'Could not load assignable custodians.')))
      .finally(() => setIsLoading(false));
  }, [evidenceItem.currentCustodian?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!toUserId || reason.trim().length < 3) {
      setError('Please select a custodian and provide a reason of at least 3 characters.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const updated = await transferCustody(evidenceItem.id, { toUserId, reason: reason.trim() });
      showToast(`Custody of ${evidenceItem.originalFileName} transferred.`, { type: 'success' });
      onTransferred(updated);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not transfer custody.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      title="Transfer Custody"
      description={`${evidenceItem.originalFileName} (${evidenceItem.evidenceId})`}
      onClose={onClose}
    >
      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {error && (
            <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
              {error}
            </div>
          )}

          <div className="rounded-md border border-surface-border bg-surface-800/60 px-3 py-2 text-sm text-text-secondary">
            Currently held by <span className="font-medium text-text-primary">{evidenceItem.currentCustodian?.name ?? 'Unknown'}</span>
          </div>

          {assignableUsers.length === 0 ? (
            <p className="text-sm text-text-muted">No other assignable users available to transfer to.</p>
          ) : (
            <FormField label="New custodian">
              <select value={toUserId} onChange={(e) => setToUserId(e.target.value)} className={inputClasses}>
                {assignableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </FormField>
          )}

          <FormField label="Reason for transfer" hint="Required — becomes part of the permanent chain-of-custody record">
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={inputClasses}
              placeholder="e.g. Handing off to lead investigator for field analysis"
            />
          </FormField>

          <div className="mt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-surface-border px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || assignableUsers.length === 0}
              className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRightLeft className="h-4 w-4" />}
              Transfer Custody
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
