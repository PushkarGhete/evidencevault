import { Outlet, Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

// Only "How It Works" is linked here (as an in-page anchor) because it's the
// only section that actually exists on the Landing page so far. About,
// Features, Security (marketing page — distinct from the authenticated
// Security Dashboard route), Use Cases, and Contact are real pages still
// pending Phase 20 of the build plan; deliberately not linking to them here
// rather than shipping a nav full of dead links.
export default function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-surface-950">
      <header className="sticky top-0 z-40 border-b border-surface-border bg-surface-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2 text-text-primary font-semibold tracking-tight">
            <ShieldCheck className="h-6 w-6 text-cyan-400" strokeWidth={2} />
            <span>EvidenceVault</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-text-secondary">
            <a href="/#how-it-works" className="hover:text-text-primary transition-colors">
              How It Works
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-sm font-medium text-text-secondary hover:text-text-primary transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-md bg-accent-500 px-4 py-2 text-sm font-medium text-white hover:bg-accent-400 transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-surface-border">
        <div className="mx-auto max-w-7xl px-6 py-8 text-sm text-text-muted flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} EvidenceVault. All rights reserved.</span>
          <span>Secure Digital Evidence Management Platform</span>
        </div>
      </footer>
    </div>
  );
}
