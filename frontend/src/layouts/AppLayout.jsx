import { useState } from 'react';
import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  Briefcase,
  Users,
  ShieldAlert,
  ScrollText,
  ShieldHalf,
  Search,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import NotificationBell from '../components/NotificationBell';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/cases', label: 'Cases', icon: Briefcase, permission: 'CASE_VIEW' },
  { to: '/users', label: 'Users', icon: Users, permission: 'USER_EDIT' },
  { to: '/roles', label: 'Roles', icon: ShieldAlert, permission: 'USER_EDIT' },
  { to: '/audit-logs', label: 'Audit Logs', icon: ScrollText, permission: 'AUDIT_VIEW' },
  { to: '/security', label: 'Security', icon: ShieldHalf, permission: 'AUDIT_VIEW' },
];

export default function AppLayout() {
  const { user, logout, hasPermission } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  const handleLogout = async () => {
    await logout();
    showToast('You have been signed out.', { type: 'info' });
    navigate('/login', { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    setMobileNavOpen(false);
  };

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.permission || hasPermission(item.permission));

  return (
    <div className="min-h-screen bg-surface-950">
      <header className="sticky top-0 z-40 border-b border-surface-border bg-surface-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-6 py-3">
          <div className="flex items-center gap-6">
            <Link to="/dashboard" className="flex items-center gap-2 text-text-primary font-semibold">
              <ShieldCheck className="h-6 w-6 text-cyan-400" />
              <span className="hidden lg:inline">EvidenceVault</span>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex">
              {visibleNavItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-surface-800 text-cyan-400'
                        : 'text-text-secondary hover:bg-surface-800/60 hover:text-text-primary'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <form onSubmit={handleSearchSubmit} className="min-w-0 flex-1 sm:max-w-sm">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search cases, evidence, hashes…"
                className="w-full rounded-md border border-surface-border bg-surface-800 py-1.5 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/60"
              />
            </div>
          </form>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-surface-border text-text-secondary hover:border-cyan-400/60 hover:text-cyan-400 lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            <NotificationBell />

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-md border border-surface-border px-3 py-1.5 text-sm text-text-primary hover:border-cyan-400/60"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-500 text-xs font-semibold text-white">
                  {user?.name?.charAt(0)?.toUpperCase() ?? '?'}
                </span>
                <span className="hidden sm:inline">{user?.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-text-muted" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-md border border-surface-border bg-surface-900 py-1 shadow-xl">
                  <div className="border-b border-surface-border px-3 py-2">
                    <p className="text-sm font-medium text-text-primary">{user?.name}</p>
                    <p className="text-xs text-text-muted">{user?.email}</p>
                    <p className="mt-1 inline-block rounded bg-cyan-400/10 px-1.5 py-0.5 text-[11px] font-medium text-cyan-400">
                      {user?.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-danger-400 hover:bg-surface-800"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileNavOpen && (
          <nav className="flex flex-col gap-1 border-t border-surface-border px-4 py-3 lg:hidden">
            {visibleNavItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-surface-800 text-cyan-400'
                      : 'text-text-secondary hover:bg-surface-800/60 hover:text-text-primary'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
