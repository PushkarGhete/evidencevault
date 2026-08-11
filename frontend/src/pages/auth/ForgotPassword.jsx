import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Mail, FlaskConical } from 'lucide-react';
import api from '../../services/api';
import { forgotPasswordSchema } from '../../validators/authSchemas';
import FormField, { inputClasses } from '../../components/FormField';
import { getErrorMessage } from '../../utils/getErrorMessage';

export default function ForgotPassword() {
  const [serverError, setServerError] = useState(null);
  const [devLink, setDevLink] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      const res = await api.post('/auth/forgot-password', values);
      setSubmitted(true);
      setDevLink(res.data?.dev?.devResetLink ?? null);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold text-text-primary">Reset your password</h1>
      <p className="mt-1 text-sm text-text-secondary">
        Enter your account email and we&apos;ll generate a password reset link.
      </p>

      {!submitted ? (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4" noValidate>
          {serverError && (
            <div className="rounded-md border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
              {serverError}
            </div>
          )}

          <FormField label="Email address" error={errors.email?.message}>
            <input type="email" autoComplete="email" className={inputClasses} {...register('email')} />
          </FormField>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-400 disabled:opacity-60"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Send Reset Link
          </button>
        </form>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          <div className="rounded-md border border-success-500/40 bg-success-500/10 px-3 py-2 text-sm text-success-400">
            If an account with that email exists, a password reset link has been generated.
          </div>

          {devLink && (
            <div className="rounded-md border border-warning-500/40 bg-warning-500/10 px-3 py-3 text-sm text-warning-400">
              <div className="mb-1.5 flex items-center gap-1.5 font-medium">
                <FlaskConical className="h-4 w-4" /> Development mode only
              </div>
              <p className="mb-2 text-text-secondary">
                No email service is configured yet, so here&apos;s your reset link directly:
              </p>
              <Link to={devLink.replace(window.location.origin, '')} className="break-all text-cyan-400 underline">
                {devLink}
              </Link>
            </div>
          )}
        </div>
      )}

      <p className="mt-6 text-center text-sm text-text-secondary">
        <Link to="/login" className="font-medium text-cyan-400 hover:text-cyan-300">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
