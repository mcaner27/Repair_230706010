import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/api';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  CUSTOMER: [
    { to: '/customer', label: tr.nav.customerHome, end: true },
    { to: '/customer/new', label: tr.nav.newRequest },
    { to: '/customer/requests', label: tr.nav.myRequests },
  ],
  SERVICE_EMPLOYEE: [
    { to: '/dashboard', label: tr.nav.dashboard },
    { to: '/service/new-requests', label: tr.nav.newRequestsQueue },
    { to: '/service/deliveries', label: tr.nav.deliveries },
    { to: '/service/requests', label: tr.nav.allRequests },
    { to: '/reports', label: tr.nav.reports },
  ],
  TECHNICIAN: [
    { to: '/technician/requests', label: tr.nav.technicianJobs },
    { to: '/dashboard', label: tr.nav.dashboard },
    { to: '/reports', label: tr.nav.reports },
  ],
};

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  if (!user) return null;

  const navItems = ROLE_NAV_ITEMS[user.role];

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  const activeNav = navItems.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[4px] focus:bg-primary focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {tr.common.skipToContent}
      </a>

      {/* Desktop Left Sidebar */}
      <aside
        aria-label={tr.common.sidebarNavAria}
        className="dark fixed inset-y-0 left-0 z-30 hidden w-56 flex-col text-foreground border-r border-sidebar-border bg-sidebar lg:flex"
      >
        <div className="flex h-12 flex-col justify-center border-b border-sidebar-border px-4">
          <Link
            to="/"
            className="text-sm font-bold tracking-tight text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[2px]"
          >
            {tr.brand.name}
          </Link>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'block rounded-[4px] px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'bg-muted font-semibold text-foreground shadow-[inset_3px_0_0_0_var(--primary)]'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}

          <div className="mt-4 border-t border-sidebar-border pt-3">
            <Link
              to="/"
              className="block rounded-[4px] px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tr.nav.track} ↗
            </Link>
          </div>
        </nav>

        <div className="border-t border-sidebar-border p-3 space-y-2.5">
          <div className="px-1">
            <p className="truncate text-sm font-semibold text-foreground">{user.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">{tr.roles[user.role]}</p>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-transparent text-xs"
              onClick={() => navigate('/login')}
            >
              {tr.common.changeAccount}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-transparent text-xs"
              onClick={handleSignOut}
            >
              {tr.common.signOut}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-h-screen flex-col lg:pl-56">
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between gap-4 border-b border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 w-8 p-0 lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={tr.common.menu}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </Button>
            <span className="text-sm font-semibold text-foreground">
              {activeNav?.label ?? tr.brand.fullName}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {user.fullName} ({tr.roles[user.role]})
            </span>
            <ThemeToggle />
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-20 sm:px-6 lg:px-8 lg:py-7 lg:pb-10"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label={tr.common.mobileNavAria}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card lg:hidden"
      >
        <div
          className="grid h-12 items-center"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex h-full items-center justify-center px-1 text-center text-[11px] font-medium transition-colors',
                  isActive
                    ? 'border-t-2 border-primary font-semibold text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )
              }
            >
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/45 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            className="dark fixed inset-y-0 left-0 z-50 flex w-64 flex-col text-foreground border-r border-sidebar-border bg-sidebar lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={tr.common.menu}
          >
            <div className="flex h-12 items-center justify-between border-b border-sidebar-border px-4">
              <span className="text-sm font-bold">{tr.brand.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={() => setMobileMenuOpen(false)}
                aria-label={tr.common.close}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <nav className="flex-1 space-y-1 p-2.5">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-[4px] px-3 py-2 text-sm',
                      isActive
                        ? 'bg-muted font-semibold text-foreground shadow-[inset_3px_0_0_0_var(--primary)]'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-[4px] px-3 py-2 text-xs text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              >
                {tr.nav.track} ↗
              </Link>
            </nav>

            <div className="border-t border-sidebar-border p-3 space-y-2">
              <div>
                <p className="text-sm font-semibold">{user.fullName}</p>
                <p className="text-xs text-muted-foreground">{tr.roles[user.role]}</p>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/login');
                  }}
                >
                  {tr.common.changeAccount}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleSignOut();
                  }}
                >
                  {tr.common.signOut}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
