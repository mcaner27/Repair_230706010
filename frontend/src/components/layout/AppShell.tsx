import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  ClipboardList,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  PlusCircle,
  Search,
  UserCircle2,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { IS_MOCK_MODE } from '@/api';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/api';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  CUSTOMER: [
    { to: '/customer', label: tr.nav.customerHome, icon: LayoutDashboard, end: true },
    { to: '/customer/new', label: tr.nav.newRequest, icon: PlusCircle },
    { to: '/customer/requests', label: tr.nav.myRequests, icon: ClipboardList },
  ],
  SERVICE_EMPLOYEE: [
    { to: '/dashboard', label: tr.nav.dashboard, icon: BarChart3 },
    { to: '/service/new-requests', label: tr.nav.newRequestsQueue, icon: Inbox },
    { to: '/service/deliveries', label: tr.nav.deliveries, icon: PackageCheck },
    { to: '/service/requests', label: tr.nav.allRequests, icon: ClipboardList },
  ],
  TECHNICIAN: [
    { to: '/technician/requests', label: tr.nav.technicianJobs, icon: Wrench },
    { to: '/dashboard', label: tr.nav.dashboard, icon: BarChart3 },
  ],
};

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase('tr-TR') ?? '')
    .join('');
}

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
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {tr.common.skipToContent}
      </a>

      {/* Desktop Sidebar */}
      <aside
        aria-label={tr.common.sidebarNavAria}
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex"
      >
        <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Wrench className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-sidebar-foreground">
                {tr.brand.name}
              </span>
              <span className="block text-[11px] font-medium text-muted-foreground">
                {tr.roles[user.role]}
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="pt-4">
            <div className="mb-1.5 px-3.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
              {tr.common.quickAccess}
            </div>
            <Link
              to="/"
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tr.nav.track}</span>
            </Link>
          </div>
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-600/15 text-xs font-bold text-teal-700 dark:bg-teal-500/20 dark:text-teal-300">
              {getInitials(user.fullName)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{user.fullName}</p>
              <p className="truncate text-xs text-muted-foreground">{tr.roles[user.role]}</p>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="justify-center text-xs"
              onClick={() => navigate('/login')}
            >
              <UserCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {tr.common.changeAccount}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="justify-center text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
              onClick={handleSignOut}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {tr.common.signOut}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label={tr.common.menu}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
            <div className="flex items-center gap-2 lg:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Wrench className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold">{tr.brand.name}</span>
            </div>
            <div className="hidden lg:block">
              <p className="text-sm font-semibold text-foreground">
                {activeNav?.label ?? tr.brand.fullName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {IS_MOCK_MODE && (
              <Badge variant="accent" className="hidden sm:inline-flex">
                {tr.brand.mockBadge}
              </Badge>
            )}
            <Badge variant="secondary" className="hidden md:inline-flex">
              {tr.roles[user.role]}
            </Badge>
            <ThemeToggle />
          </div>
        </header>

        {/* Main Workspace */}
        <main
          id="main-content"
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-10"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label={tr.common.mobileNavAria}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md lg:hidden"
      >
        <div
          className="grid h-16 items-center"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors',
                    isActive
                      ? 'text-teal-600 dark:text-teal-400'
                      : 'text-muted-foreground hover:text-foreground'
                  )
                }
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate max-w-[84px]">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-sidebar shadow-2xl lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label={tr.common.menu}
            >
              <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Wrench className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold">{tr.brand.name}</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={tr.common.close}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </Button>
              </div>

              <nav className="flex-1 space-y-1.5 p-3">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                          isActive
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tr.nav.track}</span>
                </Link>
              </nav>

              <div className="border-t border-sidebar-border p-3 space-y-2">
                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="text-sm font-semibold">{user.fullName}</p>
                  <p className="text-xs text-muted-foreground">{tr.roles[user.role]}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/login');
                    }}
                  >
                    {tr.common.switchUser}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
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
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
