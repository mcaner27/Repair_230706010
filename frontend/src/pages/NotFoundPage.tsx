import { Link } from 'react-router-dom';
import { Compass, Home, LogIn } from 'lucide-react';
import { PageTransition } from '@/components/common/PageTransition';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { tr } from '@/i18n/tr';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {tr.common.skipToContent}
      </a>
      <PublicHeader />
      <main id="main-content">
        <PageTransition className="mx-auto flex max-w-lg items-center justify-center px-4 py-20">
          <Card className="w-full">
            <CardContent className="flex flex-col items-center p-10 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary dark:bg-indigo-500/20 dark:text-indigo-300">
                <Compass className="h-7 w-7" aria-hidden="true" />
              </div>
              <span className="text-xs font-bold uppercase tracking-widest text-teal-600 dark:text-teal-400">
                {tr.notFound.code}
              </span>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">{tr.notFound.title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{tr.notFound.description}</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button asChild>
                  <Link to="/">
                    <Home className="h-4 w-4" aria-hidden="true" />
                    {tr.notFound.backHome}
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/login">
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    {tr.notFound.backLogin}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </PageTransition>
      </main>
    </div>
  );
}
