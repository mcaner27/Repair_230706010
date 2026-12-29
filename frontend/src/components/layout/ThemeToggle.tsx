import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/context/ThemeContext';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      aria-label={tr.common.toggleTheme}
      title={isDark ? tr.common.lightMode : tr.common.darkMode}
      className={cn('h-8 w-8 p-0', className)}
    >
      {isDark ? (
        <Sun className="h-3.5 w-3.5 text-foreground" aria-hidden="true" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-foreground" aria-hidden="true" />
      )}
    </Button>
  );
}
