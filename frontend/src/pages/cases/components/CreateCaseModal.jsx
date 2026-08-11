import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, FilePlus2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Modal from '../../../components/Modal';
import FormField, { inputClasses } from '../../../components/FormField';
import { createCaseSchema } from '../../../validators/caseSchemas';
import { ALL_CASE_PRIORITIES } from '../../../utils/rbacConstants';
import { createCase, fetchAssignableUsers } from '../../../services/casesApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { useToast } from '../../../context/ToastContext';

export default function CreateCaseModal({ onClose }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [serverError, setServerError] = useState(null);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [assignableUsersError, setAssignableUsersError] = useState(null);
  const [selectedInvestigators, setSelectedInvestigators] = useState(new Set());

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(createCaseSchema), defaultValues: { priority: 'Medium' } });

  useEffect(() => {
    fetchAssignableUsers()
      .then(setAssignableUsers)
      .catch((err) => setAssignableUsersError(getErrorMessage(err, 'Could not load assignable investigators.')));
  }, []);

  const toggleInvestigator = (id) => {
    setSelectedInvestigators((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      const created = await createCase({ ...values, assignedInvestigators: [...selectedInvestigators] });
      showToast(`Case ${created.caseId} created.`, { type: 'success' });
      onClose();
      navigate(`/cases/${created.id}`);
    } catch (error) {
      setServerError(getErrorMessage(error, 'Could not create the case.'));
    }
  };

  return (
    <Modal title="Create new case" description="Opens a new investigation case with a generated case ID." onClose={onClose} widthClass="max-w-xl">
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
          <FormField label="Case type" error={errors.caseType?.message} hint="e.g. Fraud, Cybercrime, Robbery">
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

        <FormField label="Description" hint="Optional">
          <textarea rows={3} className={inputClasses} {...register('description')} />
        </FormField>

        <FormField label="Assign investigators" hint="Optional — can be changed later">
          <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto rounded-md border border-surface-border bg-surface-800 p-2">
            {assignableUsersError ? (
              <p className="px-1 py-1 text-xs text-danger-400">{assignableUsersError}</p>
            ) : assignableUsers.length === 0 ? (
              <p className="px-1 py-1 text-xs text-text-muted">No assignable users found.</p>
            ) : (
              assignableUsers.map((u) => (
                <label
                  key={u.id}
                  className="flex items-center gap-2 rounded px-1.5 py-1 text-sm text-text-secondary hover:bg-surface-700/50"
                >
                  <input
                    type="checkbox"
                    checked={selectedInvestigators.has(u.id)}
                    onChange={() => toggleInvestigator(u.id)}
                    className="h-4 w-4 rounded border-surface-border bg-surface-800 accent-accent-500"
                  />
                  <span className="text-text-primary">{u.name}</span>
                  <span className="text-xs text-text-muted">({u.role})</span>
                </label>
              ))
            )}
          </div>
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
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FilePlus2 className="h-4 w-4" />}
            Create Case
          </button>
        </div>
      </form>
    </Modal>
  );
}
