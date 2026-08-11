import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Save } from 'lucide-react';
import Modal from '../../../components/Modal';
import FormField, { inputClasses } from '../../../components/FormField';
import { editCaseSchema } from '../../../validators/caseSchemas';
import { ALL_CASE_PRIORITIES } from '../../../utils/rbacConstants';
import { updateCase } from '../../../services/casesApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { useToast } from '../../../context/ToastContext';

export default function EditCaseModal({ caseItem, onClose, onUpdated }) {
  const { showToast } = useToast();
  const [serverError, setServerError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(editCaseSchema),
    defaultValues: {
      title: caseItem.title,
      description: caseItem.description ?? '',
      caseType: caseItem.caseType,
      priority: caseItem.priority,
    },
  });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      const updated = await updateCase(caseItem.id, values);
      showToast('Case updated.', { type: 'success' });
      onUpdated(updated);
    } catch (error) {
      setServerError(getErrorMessage(error, 'Could not update the case.'));
    }
  };

  return (
    <Modal title={`Edit case — ${caseItem.caseId}`} onClose={onClose} widthClass="max-w-xl">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        {serverError && (
          <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
            {serverError}
          </div>
        )}

        <FormField label="Case title" error={errors.title?.message}>
          <input type="text" autoComplete="off" className={inputClasses} {...register('title')} />
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Case type" error={errors.caseType?.message}>
            <input type="text" autoComplete="off" className={inputClasses} {...register('caseType')} />
          </FormField>

          <FormField label="Priority" error={errors.priority?.message}>
            <select className={inputClasses} {...register('priority')}>
              {ALL_CASE_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Description">
          <textarea rows={4} className={inputClasses} {...register('description')} />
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
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
