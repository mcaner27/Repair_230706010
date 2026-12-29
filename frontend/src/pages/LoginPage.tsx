import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useUsers } from '@/api/queries';
import { ErrorState } from '@/components/common/StateBlocks';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { getHomePathForRole, useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/api';

const ROLES_ORDER: UserRole[] = ['CUSTOMER', 'SERVICE_EMPLOYEE', 'TECHNICIAN'];

export function LoginPage() {
  const [role, setRole] = useState<UserRole>('CUSTOMER');
  const [userId, setUserId] = useState('');
  const [showError, setShowError] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const usersQuery = useUsers(role);
  const users = usersQuery.data ?? [];

  const selectRole = (next: UserRole) => {
    setRole(next);
    setUserId('');
    setShowError(false);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const account = users.find((u) => String(u.id) === userId);
    if (!account) {
      setShowError(true);
      return;
    }
    login(account);
    toast.success(tr.login.signingInAs(account.fullName));
    navigate(getHomePathForRole(account.role), { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-card text-foreground">
      <PublicHeader />

      <main id="main-content" className="grid flex-1 lg:grid-cols-2">
        <div className="relative hidden lg:block">
          <img
            src="/images/login-workshop.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[35%_50%]"
          />
          <div className="absolute inset-0 bg-[#04202e]/35" />
        </div>

        <div className="flex items-center justify-center px-5 py-14 sm:px-10">
          <form onSubmit={handleSubmit} noValidate className="w-full max-w-md">
            <h1 className="text-4xl font-extrabold tracking-tight">{tr.login.heroTitle}</h1>
            <p className="mt-3 text-base text-muted-foreground">{tr.login.heroSubtitle}</p>

            <div
              role="group"
              aria-label={tr.login.roleLabel}
              className="mt-10 flex border-b border-border"
            >
              {ROLES_ORDER.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={role === item}
                  onClick={() => selectRole(item)}
                  className={cn(
                    '-mb-px flex-1 whitespace-nowrap border-b-[3px] px-1 pb-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base',
                    role === item
                      ? 'border-primary text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tr.roles[item]}
                </button>
              ))}
            </div>

            <div className="mt-8">
              {usersQuery.isError ? (
                <ErrorState
                  message={usersQuery.error.message}
                  onRetry={() => void usersQuery.refetch()}
                />
              ) : (
                <>
                  <Label htmlFor="login-user">{tr.login.userLabel}</Label>
                  <select
                    id="login-user"
                    value={userId}
                    onChange={(e) => {
                      setUserId(e.target.value);
                      setShowError(false);
                    }}
                    disabled={usersQuery.isLoading}
                    aria-invalid={showError}
                    aria-describedby={showError ? 'login-user-error' : undefined}
                    className={cn(
                      'mt-2 h-12 w-full rounded-[3px] border bg-card px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      showError ? 'border-destructive' : 'border-input'
                    )}
                  >
                    <option value="">
                      {usersQuery.isLoading
                        ? tr.common.loading
                        : users.length === 0
                          ? tr.login.noUsersInRole
                          : tr.login.userPlaceholder}
                    </option>
                    {users.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.fullName}
                      </option>
                    ))}
                  </select>
                  {showError && (
                    <p
                      id="login-user-error"
                      role="alert"
                      className="mt-2 text-sm font-semibold text-destructive"
                    >
                      {tr.login.userRequired}
                    </p>
                  )}
                </>
              )}
            </div>

            <Button type="submit" className="mt-7 h-12 w-full rounded-[3px] text-base font-bold">
              {tr.login.submitButton}
            </Button>

            <Link
              to="/"
              className="mt-8 inline-block text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {tr.login.backToTrack}
            </Link>
          </form>
        </div>
      </main>
    </div>
  );
}
