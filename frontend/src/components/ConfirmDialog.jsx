import { Loader2, TriangleAlert } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmDialog({
  title,
  description,
  confirmLabel = 'Confirm',
  isDanger = true,
  isLoading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal title={title} onClose={onCancel} widthClass="max-w-md">
      <div className="flex gap-3">
        <TriangleAlert className={`mt-0.5 h-5 w-5 shrink-0 ${isDanger ? 'text-danger-400' : 'text-warning-400'}`} />
        <p className="text-sm text-text-secondary">{description}</p>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-surface-border px-4 py-2 text-sm font-medium text-text-secondary hover:bg-surface-800"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isLoading}
          className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
            isDanger ? 'bg-danger-500 hover:bg-danger-400' : 'bg-accent-500 hover:bg-accent-400'
          }`}
        >
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
