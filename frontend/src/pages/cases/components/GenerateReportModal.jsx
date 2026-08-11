import { useState } from 'react';
import { FileOutput, Loader2 } from 'lucide-react';
import Modal from '../../../components/Modal';
import FormField, { inputClasses } from '../../../components/FormField';
import { generateReport } from '../../../services/reportsApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { ALL_REPORT_FORMATS } from '../../../utils/rbacConstants';
import { useToast } from '../../../context/ToastContext';

export default function GenerateReportModal({ caseItem, onClose, onGenerated }) {
  const { showToast } = useToast();
  const [format, setFormat] = useState('PDF');
  const [title, setTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const report = await generateReport(caseItem.id, { format, title: title.trim() || undefined });
      showToast(`Report ${report.reportId} generated.`, { type: 'success' });
      onGenerated(report);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not generate the report.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      title="Generate Investigation Report"
      description={`Compiles case info, evidence inventory, chain-of-custody, verification, audit, and security history for ${caseItem.caseId}.`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {error && (
          <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">{error}</div>
        )}

        <FormField label="Format">
          <select value={format} onChange={(e) => setFormat(e.target.value)} className={inputClasses}>
            {ALL_REPORT_FORMATS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Title" hint="Optional — defaults to a standard title using the case ID">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClasses}
            placeholder={`Investigation Report — ${caseItem.caseId}`}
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
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-md bg-accent-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-60"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileOutput className="h-4 w-4" />}
            Generate
          </button>
        </div>
      </form>
    </Modal>
  );
}
