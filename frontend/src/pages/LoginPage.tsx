import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Headset,
  ShieldCheck,
  User as UserIcon,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useUsers } from '@/api/queries';
import { AnimatedList, AnimatedListItem } from '@/components/common/AnimatedList';
import { PageTransition } from '@/components/common/PageTransition';
import { EmptyState, ErrorState } from '@/components/common/StateBlocks';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getHomePathForRole, useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { User, UserRole } from '@/types/api';

interface RoleOption {
  role: UserRole;
  icon: LucideIcon;
  accentBg: string;
  accentText: string;
  selectedBorder: string;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    role: 'CUSTOMER',
    icon: UserIcon,
    accentBg: 'bg-indigo-500/12 dark:bg-indigo-500/20',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    selectedBorder: 'border-indigo-500 ring-2 ring-indigo-500/25',
  },
  {
    role: 'SERVICE_EMPLOYEE',
    icon: Headset,
    accentBg: 'bg-teal-500/12 dark:bg-teal-500/20',
    accentText: 'text-teal-700 dark:text-teal-300',
    selectedBorder: 'border-teal-500 ring-2 ring-teal-500/25',
  },
  {
    role: 'TECHNICIAN',
    icon: Wrench,
    accentBg: 'bg-sky-500/12 dark:bg-sky-500/20',
    accentText: 'text-sky-700 dark:text-sky-300',
    selectedBorder: 'border-sky-500 ring-2 ring-sky-500/25',
  },
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toLocaleUpperCase('tr-TR') ?? '')
    .join('');
}

export function LoginPage() {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const { login } = useAuth();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const usersQuery = useUsers(selectedRole);

  const handleSelectUser = (user: User) => {
    login(user);
    toast.success(tr.login.signingInAs(user.fullName));
    navigate(getHomePathForRole(user.role), { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {tr.common.skipToContent}
      </a>
      <PublicHeader />

      <PageTransition>
        <main id="main-content">
          {/* Hero banner (gradient + subtle glass scoped to login hero) */}
          <section className="relative overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e2a5e] to-[#113d48] text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl"
            />

            <div className="relative mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-medium text-teal-200 backdrop-blur-md">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tr.login.eyebrow}</span>
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                    {tr.login.heroTitle}
                  </h1>
                  <p className="max-w-2xl text-sm leading-relaxed text-slate-200/90 sm:text-base">
                    {tr.login.heroSubtitle}
                  </p>
                </div>

                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
                >
                  <Link to="/">
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tr.login.backToTrack}</span>
                  </Link>
                </Button>
              </div>
            </div>
          </section>

          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-12">
            {/* Step 1: Three animated role cards */}
            <section aria-labelledby="role-selection-heading">
              <div className="mb-5 flex items-center justify-between">
                <h2
                  id="role-selection-heading"
                  className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  {tr.login.stepRole}
                </h2>
                {selectedRole && (
                  <Badge variant="accent">{tr.roles[selectedRole]}</Badge>
                )}
              </div>

              <AnimatedList className="grid gap-4 md:grid-cols-3">
                {ROLE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const isSelected = selectedRole === option.role;
                  return (
                    <AnimatedListItem key={option.role}>
                      <motion.button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedRole(option.role)}
                        whileHover={prefersReduced ? undefined : { y: -3 }}
                        whileTap={prefersReduced ? undefined : { scale: 0.99 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className={cn(
                          'group relative flex h-full w-full flex-col rounded-2xl border bg-card p-6 text-left card-shadow transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                          isSelected
                            ? option.selectedBorder
                            : 'border-border hover:border-slate-300 dark:hover:border-slate-700'
                        )}
                      >
                        <div className="mb-4 flex items-center justify-between">
                          <span
                            className={cn(
                              'flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105',
                              option.accentBg,
                              option.accentText
                            )}
                          >
                            <Icon className="h-6 w-6" aria-hidden="true" />
                          </span>

                          <span
                            className={cn(
                              'flex h-6 w-6 items-center justify-center rounded-full border transition-colors',
                              isSelected
                                ? 'border-teal-600 bg-teal-600 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950'
                                : 'border-border bg-transparent text-transparent'
                            )}
                            aria-hidden="true"
                          >
                            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                          </span>
                        </div>

                        <h3 className="text-lg font-semibold text-foreground">
                          {tr.roles[option.role]}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {tr.roleDescriptions[option.role]}
                        </p>
                      </motion.button>
                    </AnimatedListItem>
                  );
                })}
              </AnimatedList>
            </section>

            {/* Step 2: Users list for selected role */}
            <section aria-labelledby="user-selection-heading" className="mt-10">
              <div className="mb-5">
                <h2
                  id="user-selection-heading"
                  className="text-sm font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  {tr.login.stepUser}
                </h2>
              </div>

              <AnimatePresence mode="wait">
                {!selectedRole ? (
                  <motion.div
                    key="no-role"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Card className="border-dashed">
                      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                          <Users className="h-6 w-6" aria-hidden="true" />
                        </div>
                        <p className="text-sm font-medium text-muted-foreground">
                          {tr.login.selectRolePrompt}
                        </p>
                      </CardContent>
                    </Card>
                  </motion.div>
                ) : (
                  <motion.div
                    key={selectedRole}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Card>
                      <CardContent className="p-6">
                        <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <h3 className="text-lg font-semibold text-foreground">
                              {tr.login.usersHeading(tr.roles[selectedRole])}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {tr.login.usersSubheading}
                            </p>
                          </div>
                          {usersQuery.data && (
                            <span className="text-xs font-medium text-muted-foreground tabular-nums">
                              {tr.common.accountCount(usersQuery.data.length)}
                            </span>
                          )}
                        </div>

                        {usersQuery.isLoading ? (
                          <div
                            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                            aria-busy="true"
                            aria-label={tr.common.loading}
                          >
                            {Array.from({ length: 3 }).map((_, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-3 rounded-xl border border-border p-4"
                              >
                                <Skeleton className="h-10 w-10 rounded-full" />
                                <div className="flex-1 space-y-2">
                                  <Skeleton className="h-4 w-28" />
                                  <Skeleton className="h-3 w-20" />
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : usersQuery.isError ? (
                          <ErrorState
                            message={usersQuery.error.message}
                            onRetry={() => void usersQuery.refetch()}
                          />
                        ) : !usersQuery.data || usersQuery.data.length === 0 ? (
                          <EmptyState title={tr.login.noUsersInRole} />
                        ) : (
                          <AnimatedList className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {usersQuery.data.map((account) => (
                              <AnimatedListItem key={`${account.role}-${account.id}`} hoverLift>
                                <button
                                  type="button"
                                  onClick={() => handleSelectUser(account)}
                                  className="group flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-background p-4 text-left transition-all hover:border-teal-500/60 hover:bg-teal-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary dark:bg-indigo-500/20 dark:text-indigo-200">
                                      {getInitials(account.fullName)}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold text-foreground">
                                        {account.fullName}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        {tr.roles[account.role]} · #{account.id}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-teal-600 group-hover:text-white dark:group-hover:bg-teal-500 dark:group-hover:text-slate-950">
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                  </span>
                                </button>
                              </AnimatedListItem>
                            ))}
                          </AnimatedList>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          </div>
        </main>
      </PageTransition>
    </div>
  );
}
