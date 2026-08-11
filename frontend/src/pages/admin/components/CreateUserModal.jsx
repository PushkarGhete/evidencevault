import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, UserPlus } from 'lucide-react';
import Modal from '../../../components/Modal';
import FormField, { inputClasses } from '../../../components/FormField';
import { createUserSchema } from '../../../validators/userSchemas';
import { ALL_ROLES } from '../../../utils/rbacConstants';
import { createUser } from '../../../services/usersApi';
import { getErrorMessage } from '../../../utils/getErrorMessage';
import { useToast } from '../../../context/ToastContext';

export default function CreateUserModal({ onClose, onCreated }) {
  const { showToast } = useToast();
  const [serverError, setServerError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(createUserSchema), defaultValues: { role: 'Viewer' } });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      const user = await createUser(values);
      showToast(`Account created for ${user.email}.`, { type: 'success' });
      onCreated(user);
    } catch (error) {
      setServerError(getErrorMessage(error, 'Could not create the account.'));
    }
  };

  return (
    <Modal title="Create user account" description="Directly provisions an active account with a chosen role." onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        {serverError && (
          <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
            {serverError}
          </div>
        )}

        <FormField label="Full name" error={errors.name?.message}>
          <input type="text" autoComplete="off" className={inputClasses} {...register('name')} />
        </FormField>

        <FormField label="Email address" error={errors.email?.message}>
          <input type="email" autoComplete="off" className={inputClasses} {...register('email')} />
        </FormField>

        <FormField label="Organization" hint="Optional">
          <input type="text" autoComplete="off" className={inputClasses} {...register('organization')} />
        </FormField>

        <FormField label="Role" error={errors.role?.message}>
          <select className={inputClasses} {...register('role')}>
            {ALL_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Temporary password"
          error={errors.password?.message}
          hint="At least 8 characters, with uppercase, lowercase, and a number"
        >
          <input type="password" autoComplete="new-password" className={inputClasses} {...register('password')} />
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
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
            Create User
          </button>
        </div>
      </form>
    </Modal>
  );
}
