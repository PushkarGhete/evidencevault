import { useEffect, useRef, useState } from 'react';
import { Outlet, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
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
  MoreHorizontal,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import NotificationBell from '../components/NotificationBell';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { to: '/cases', label: 'Cases', shortLabel: 'Cases', icon: Briefcase, permission: 'CASE_VIEW' },
  { to: '/users', label: 'Users', shortLabel: 'Users', icon: Users, permission: 'USER_EDIT' },
  { to: '/roles', label: 'Roles', shortLabel: 'Roles', icon: ShieldAlert, permission: 'USER_EDIT' },
  { to: '/audit-logs', label: 'Audit Logs', shortLabel: 'Audit', icon: ScrollText, permission: 'AUDIT_VIEW' },
  { to: '/security', label: 'Security', shortLabel: 'Security', icon: ShieldHalf, permission: 'AUDIT_VIEW' },
];

export default function AppLayout() {
  const { user, logout, hasPermission } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const profileMenuRef = useRef(null);
  const mobileSearchInputRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
    setMoreSheetOpen(false);
    setMobileSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    setMoreSheetOpen(false);
    await logout();
    showToast('You have been signed out.', { type: 'info' });
    navigate('/login', { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchValue.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    setMobileSearchOpen(false);
  };

  const visibleNavItems = NAV_ITEMS.filter((item) => !item.permission || hasPermission(item.permission));
  const needsMoreTab = visibleNavItems.length > 4;
  const bottomPrimaryItems = needsMoreTab ? visibleNavItems.slice(0, 3) : visibleNavItems;
  const bottomOverflowItems = needsMoreTab ? visibleNavItems.slice(3) : [];
  const isOverflowRouteActive = bottomOverflowItems.some((item) => location.pathname.startsWith(item.to));

  return (
    <div className="min-h-[100dvh] bg-surface-950">
      <header className="safe-top sticky top-0 z-40 border-b border-surface-border/90 bg-surface-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
          <div className="flex items-center gap-6">
            <Link
              to="/dashboard"
              className="flex items-center gap-2 font-semibold text-text-primary active:opacity-80"
            >
              <ShieldCheck className="h-6 w-6 shrink-0 text-cyan-400" />
              <span className="text-base tracking-tight sm:text-base">EvidenceVault</span>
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

          <form onSubmit={handleSearchSubmit} className="hidden min-w-0 flex-1 md:block sm:max-w-sm">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search cases, evidence, hashes…"
                className="w-full rounded-lg border border-surface-border bg-surface-800 py-1.5 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/60"
              />
            </div>
          </form>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-all active:scale-95 md:hidden ${
                mobileSearchOpen
                  ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-400'
                  : 'border-surface-border text-text-secondary hover:border-cyan-400/60 hover:text-cyan-400'
              }`}
              aria-label="Toggle search"
            >
              {mobileSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            <NotificationBell />

            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex h-10 items-center gap-2 rounded-lg border border-surface-border px-2 sm:px-3 text-sm text-text-primary transition-all hover:border-cyan-400/60 active:scale-95"
                aria-label="Account menu"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-500 text-xs font-semibold text-white">
                  {user?.name?.charAt(0)?.toUpperCase() ?? '?'}
                </span>
                <span className="hidden sm:inline">{user?.name}</span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-text-muted sm:inline" />
              </button>

              {menuOpen && (
                <div className="animate-fade-in absolute right-0 mt-2 w-60 rounded-xl border border-surface-border bg-surface-900 py-1 shadow-2xl">
                  <div className="border-b border-surface-border px-3.5 py-2.5">
                    <p className="truncate text-sm font-medium text-text-primary">{user?.name}</p>
                    <p className="truncate text-xs text-text-muted">{user?.email}</p>
                    <p className="mt-1.5 inline-block rounded bg-cyan-400/10 px-2 py-0.5 text-[11px] font-medium text-cyan-400">
                      {user?.role}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-danger-400 transition-colors hover:bg-surface-800 active:bg-surface-800"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {mobileSearchOpen && (
          <form
            onSubmit={handleSearchSubmit}
            className="animate-fade-in border-t border-surface-border/70 px-3.5 py-2.5 md:hidden"
          >
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  ref={mobileSearchInputRef}
                  type="search"
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  placeholder="Search cases, evidence, hashes…"
                  className="w-full rounded-lg border border-surface-border bg-surface-800 py-2.5 pl-9 pr-3 text-base text-text-primary placeholder:text-text-muted outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/60"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-accent-500 px-3.5 py-2.5 text-sm font-semibold text-white active:scale-95"
              >
                Go
              </button>
            </div>
          </form>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-3.5 pt-4 pb-24 sm:px-6 sm:pt-6 lg:py-8">
        <Outlet />
      </main>

      {/* Native-style mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-surface-border/90 bg-surface-950/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around px-1.5 py-1.5">
          {bottomPrimaryItems.map(({ to, shortLabel, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex min-w-[64px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-all active:scale-95 ${
                  isActive ? 'text-cyan-400' : 'text-text-muted hover:text-text-primary'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-cyan-400/15' : ''
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span>{shortLabel ?? label}</span>
                </>
              )}
            </NavLink>
          ))}

          {needsMoreTab && (
            <button
              type="button"
              onClick={() => setMoreSheetOpen((v) => !v)}
              className={`flex min-w-[64px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-all active:scale-95 ${
                moreSheetOpen || isOverflowRouteActive
                  ? 'text-cyan-400'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              aria-label="More navigation options"
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  moreSheetOpen || isOverflowRouteActive ? 'bg-cyan-400/15' : ''
                }`}
              >
                <MoreHorizontal className="h-[18px] w-[18px]" />
              </span>
              <span>More</span>
            </button>
          )}
        </div>
      </nav>

      {/* Mobile "More" bottom sheet drawer */}
      {moreSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <div
            className="animate-fade-in fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMoreSheetOpen(false)}
            aria-hidden="true"
          />
          <div className="animate-sheet-up safe-bottom relative w-full rounded-t-2xl border-t border-surface-border bg-surface-900 px-4 pt-3 pb-4 shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-surface-600" />
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <p className="text-sm font-semibold text-text-primary">More</p>
                <p className="text-xs text-text-muted">{user?.role}</p>
              </div>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-text-muted hover:bg-surface-800 hover:text-text-primary"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {bottomOverflowItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMoreSheetOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium transition-all active:scale-[0.98] ${
                      isActive
                        ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-400'
                        : 'border-surface-border bg-surface-800/60 text-text-primary hover:bg-surface-800'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-danger-500/30 bg-danger-500/10 py-3 text-sm font-semibold text-danger-400 active:scale-[0.99]"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
