import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, LogIn, Search, Wrench } from 'lucide-react';
import { IS_MOCK_MODE } from '@/api';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getHomePathForRole, useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';

export function PublicHeader() {
  const { user } = useAuth();
  const location = useLocation();
  const isTrack = location.pathname === '/';
  const isLogin = location.pathname === '/login';

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Wrench className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-foreground">
              {tr.brand.name}
            </span>
            <span className="hidden text-[11px] text-muted-foreground sm:block">
              {tr.brand.fullName}
            </span>
          </div>
        </Link>

        <nav aria-label={tr.common.mainNavAria} className="flex items-center gap-1.5 sm:gap-2">
          {IS_MOCK_MODE && (
            <Badge variant="accent" className="hidden md:inline-flex">
              {tr.brand.mockBadge}
            </Badge>
          )}
          <Button
            asChild
            variant={isTrack ? 'secondary' : 'ghost'}
            size="sm"
            className={cn(isTrack && 'font-semibold')}
          >
            <Link to="/">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{tr.nav.track}</span>
            </Link>
          </Button>

          {user ? (
            <Button asChild variant="accent" size="sm">
              <Link to={getHomePathForRole(user.role)}>
                <span>{user.fullName}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button
              asChild
              variant={isLogin ? 'default' : 'outline'}
              size="sm"
            >
              <Link to="/login">
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tr.nav.login}</span>
              </Link>
            </Button>
          )}

          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
