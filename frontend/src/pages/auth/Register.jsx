import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, UserPlus, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { registerSchema } from '../../validators/authSchemas';
import FormField, { inputClasses } from '../../components/FormField';
import { getErrorMessage } from '../../utils/getErrorMessage';

export default function Register() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      await registerUser(values);
      setSuccess(true);
      setTimeout(() => navigate('/login', { replace: true }), 1800);
    } catch (error) {
      setServerError(getErrorMessage(error, 'Could not create your account.'));
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <CheckCircle2 className="h-10 w-10 text-success-400" />
        <h1 className="text-lg font-semibold text-text-primary">Account created</h1>
        <p className="text-sm text-text-secondary">Redirecting you to sign in…</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-xl font-semibold text-text-primary">Create your account</h1>
      <p className="mt-1 text-sm text-text-secondary">
        New accounts start with read-only Viewer access. An administrator can grant additional permissions.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4" noValidate>
        {serverError && (
          <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
            {serverError}
          </div>
        )}

        <FormField label="Full name" error={errors.name?.message}>
          <input type="text" autoComplete="name" className={inputClasses} {...register('name')} />
        </FormField>

        <FormField label="Email address" error={errors.email?.message}>
          <input type="email" autoComplete="email" className={inputClasses} {...register('email')} />
        </FormField>

        <FormField label="Organization" hint="Optional">
          <input type="text" autoComplete="organization" className={inputClasses} {...register('organization')} />
        </FormField>

        <FormField
          label="Password"
          error={errors.password?.message}
          hint="At least 8 characters, with uppercase, lowercase, and a number"
        >
          <input type="password" autoComplete="new-password" className={inputClasses} {...register('password')} />
        </FormField>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-60"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Create Account
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-text-secondary">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-cyan-400 hover:text-cyan-300">
          Sign in
        </Link>
      </p>
    </div>
  );
}
