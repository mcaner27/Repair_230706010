import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getHomePathForRole, useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';
import type { UserRole } from '@/types/api';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg py-12">
          <Card>
            <CardContent className="flex flex-col items-center p-8 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <ShieldAlert className="h-7 w-7" aria-hidden="true" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-rose-600 dark:text-rose-400">
                {tr.forbidden.code}
              </span>
              <h1 className="mt-2 text-xl font-bold">{tr.forbidden.title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{tr.forbidden.description}</p>
              <Button asChild className="mt-6">
                <Link to={getHomePathForRole(user.role)}>{tr.forbidden.goToPanel}</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}
