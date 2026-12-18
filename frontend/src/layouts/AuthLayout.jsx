import { Link, Outlet } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="safe-top safe-bottom flex min-h-[100dvh] items-center justify-center bg-surface-950 px-4 py-8 sm:py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center sm:mb-8">
          <Link to="/" className="flex items-center gap-2 text-text-primary">
            <ShieldCheck className="h-7 w-7 text-cyan-400" />
            <span className="text-lg font-semibold">EvidenceVault</span>
          </Link>
        </div>
        <div className="rounded-2xl border border-surface-border bg-surface-900 p-5 shadow-xl shadow-black/20 sm:rounded-xl sm:p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
