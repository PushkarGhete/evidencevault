import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, KeyRound, ShieldAlert } from 'lucide-react';
import api from '../../services/api';
import { resetPasswordSchema } from '../../validators/authSchemas';
import FormField, { inputClasses } from '../../components/FormField';
import { getErrorMessage } from '../../utils/getErrorMessage';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const [serverError, setServerError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(resetPasswordSchema) });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      await api.post('/auth/reset-password', { token, newPassword: values.newPassword });
      navigate('/login', { replace: true, state: { resetSuccess: true } });
    } catch (error) {
      setServerError(getErrorMessage(error, 'Reset link is invalid or has expired.'));
    }
  };

  if (!token) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <ShieldAlert className="h-10 w-10 text-warning-400" />
        <h1 className="text-lg font-semibold text-text-primary">Missing reset token</h1>
        <p className="text-sm text-text-secondary">
          This link is incomplete. Please request a new password reset.
        </p>
        <Link to="/forgot-password" className="mt-2 text-sm font-medium text-cyan-400 hover:text-cyan-300">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-xl font-semibold text-text-primary">Set a new password</h1>
      <p className="mt-1 text-sm text-text-secondary">Choose a strong password for your account.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4" noValidate>
        {serverError && (
          <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
            {serverError}
          </div>
        )}

        <FormField
          label="New password"
          error={errors.newPassword?.message}
          hint="At least 8 characters, with uppercase, lowercase, and a number"
        >
          <input type="password" autoComplete="new-password" className={inputClasses} {...register('newPassword')} />
        </FormField>

        <FormField label="Confirm new password" error={errors.confirmPassword?.message}>
          <input
            type="password"
            autoComplete="new-password"
            className={inputClasses}
            {...register('confirmPassword')}
          />
        </FormField>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-60"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          Reset Password
        </button>
      </form>
    </div>
  );
}
