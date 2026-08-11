import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { loginSchema } from '../../validators/authSchemas';
import FormField, { inputClasses } from '../../components/FormField';
import { getErrorMessage } from '../../utils/getErrorMessage';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      await login(values);
      const redirectTo = location.state?.from?.pathname || '/dashboard';
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error, 'Invalid email or password.'));
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold text-text-primary">Sign in to your account</h1>
      <p className="mt-1 text-sm text-text-secondary">Access your cases, evidence, and investigations.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4" noValidate>
        {serverError && (
          <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
            {serverError}
          </div>
        )}

        <FormField label="Email address" error={errors.email?.message}>
          <input type="email" autoComplete="email" className={inputClasses} {...register('email')} />
        </FormField>

        <FormField label="Password" error={errors.password?.message}>
          <input type="password" autoComplete="current-password" className={inputClasses} {...register('password')} />
        </FormField>

        <div className="flex items-center justify-end text-sm">
          <Link to="/forgot-password" className="text-cyan-400 hover:text-cyan-300">
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-60"
        >
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
          Sign In
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-text-secondary">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-medium text-cyan-400 hover:text-cyan-300">
          Create one
        </Link>
      </p>
    </div>
  );
}
