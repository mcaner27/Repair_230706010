import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { getHomePathForRole, useAuth } from '@/context/AuthContext';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';

interface PublicHeaderProps {
  /** Lies over the opening photo until the page is scrolled. */
  transparentOnTop?: boolean;
}

export function PublicHeader({ transparentOnTop = false }: PublicHeaderProps) {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!transparentOnTop) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [transparentOnTop]);

  const solid = !transparentOnTop || scrolled;
  const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

  return (
    <header
      className={cn(
        'z-40 text-white transition-colors duration-300',
        transparentOnTop ? 'fixed inset-x-0 top-0' : 'relative',
        solid ? 'bg-[#04202e]' : 'bg-transparent'
      )}
    >
      <div
        className={cn(
          'mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-[height] duration-300 sm:px-6 lg:px-10',
          solid ? 'h-16' : 'h-20'
        )}
      >
        <Link to="/" className={cn('text-xl font-extrabold tracking-tight', focusRing)}>
          {tr.brand.name}
        </Link>

        <nav aria-label={tr.common.mainNavAria} className="flex items-center gap-2 sm:gap-5">
          <Link
            to="/"
            className={cn('hidden text-sm font-semibold text-white/85 hover:text-white sm:inline', focusRing)}
          >
            {tr.nav.track}
          </Link>
          <Link
            to={user ? getHomePathForRole(user.role) : '/login'}
            className={cn('bg-[#0b6cac] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#095a90]', focusRing)}
          >
            {user ? user.fullName : tr.nav.login}
          </Link>
          <ThemeToggle className="border-white/30 bg-transparent text-white hover:bg-white/15 [&_svg]:text-white" />
        </nav>
      </div>
    </header>
  );
}
