import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-950 px-6 text-center">
      <ShieldAlert className="h-10 w-10 text-warning-400" />
      <h1 className="text-2xl font-semibold text-text-primary">Page not found</h1>
      <p className="max-w-sm text-sm text-text-secondary">
        The page you are looking for doesn&apos;t exist or you may not have permission to view it.
      </p>
      <Link to="/" className="mt-2 text-sm font-medium text-cyan-400 hover:text-cyan-300">
        Return to homepage
      </Link>
    </div>
  );
}
