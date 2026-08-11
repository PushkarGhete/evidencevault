import { Link, Outlet } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-950 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <Link to="/" className="flex items-center gap-2 text-text-primary">
            <ShieldCheck className="h-7 w-7 text-cyan-400" />
            <span className="text-lg font-semibold">EvidenceVault</span>
          </Link>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface-900 p-8 shadow-xl shadow-black/20">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
