import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  PackageCheck,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { IS_MOCK_MODE } from '@/api';
import { useTrackMutation } from '@/api/queries';
import { AnimatedList, AnimatedListItem } from '@/components/common/AnimatedList';
import { DeviceTypeIcon } from '@/components/common/DeviceTypeIcon';
import { PageTransition } from '@/components/common/PageTransition';
import { RequestTimeline } from '@/components/common/RequestTimeline';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { tr } from '@/i18n/tr';
import { formatDateTime } from '@/lib/format';
import type { TrackResponse } from '@/types/api';

const trackSchema = z.object({
  requestNo: z.string().trim().min(1, tr.validation.requestNoRequired),
  contact: z.string().trim().min(1, tr.validation.contactRequired),
});

type TrackFormValues = z.infer<typeof trackSchema>;

const DEMO_SAMPLES = [
  { requestNo: 'SR-00004', contact: '0532 111 00 04', hint: 'Teklif Verildi' },
  { requestNo: 'SR-00007', contact: 'gizem.polat@example.com', hint: 'Onarımda' },
  { requestNo: 'SR-00010', contact: '05321110002', hint: 'Teslim Edildi' },
  { requestNo: 'SR-00008', contact: '0532 111 00 08', hint: 'Reddedildi' },
] as const;

const PROCESS_ICONS = [ClipboardCheck, ShieldCheck, Wrench, PackageCheck] as const;

export function TrackPage() {
  const [result, setResult] = useState<TrackResponse | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const trackMutation = useTrackMutation();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TrackFormValues>({
    resolver: zodResolver(trackSchema),
    defaultValues: { requestNo: '', contact: '' },
  });

  const onSubmit = async (values: TrackFormValues) => {
    try {
      const data = await trackMutation.mutateAsync({
        requestNo: values.requestNo.trim(),
        contact: values.contact.trim(),
      });
      setResult(data);
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch {
      // Error toast is already triggered by useTrackMutation
    }
  };

  const applyDemoSample = (requestNo: string, contact: string) => {
    setValue('requestNo', requestNo, { shouldValidate: true });
    setValue('contact', contact, { shouldValidate: true });
  };

  const handleReset = () => {
    setResult(null);
    trackMutation.reset();
    reset();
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
          {/* Hero section (gradient & glassmorphism scoped strictly to hero) */}
          <section className="relative overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e2a5e] to-[#113d48] text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-indigo-400/20 blur-3xl"
            />

            <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
              {/* Left editorial intro */}
              <div className="space-y-6 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-teal-200 backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tr.track.eyebrow}</span>
                </div>

                <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.14]">
                  {tr.track.heroTitle}
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-slate-200/90">
                  {tr.track.heroSubtitle}
                </p>

                <ul className="flex flex-wrap gap-3 pt-1">
                  {tr.track.trustBadges.map((item) => (
                    <li
                      key={item}
                      className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-medium text-slate-100 backdrop-blur-sm"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right frosted glass query card */}
              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-white/20 bg-white/95 p-6 text-foreground shadow-2xl backdrop-blur-xl dark:border-slate-700/70 dark:bg-slate-900/90 sm:p-8">
                  <div className="mb-6">
                    <h2 className="text-xl font-bold tracking-tight text-foreground">
                      {tr.track.formTitle}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {tr.track.formSubtitle}
                    </p>
                  </div>

                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                    <div className="space-y-2">
                      <Label htmlFor="track-request-no">{tr.track.requestNoLabel}</Label>
                      <Input
                        id="track-request-no"
                        placeholder={tr.track.requestNoPlaceholder}
                        autoComplete="off"
                        aria-invalid={Boolean(errors.requestNo)}
                        aria-describedby={errors.requestNo ? 'track-request-no-error' : undefined}
                        {...register('requestNo')}
                      />
                      {errors.requestNo && (
                        <p
                          id="track-request-no-error"
                          className="text-xs font-medium text-rose-600 dark:text-rose-400"
                          role="alert"
                        >
                          {errors.requestNo.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="track-contact">{tr.track.contactLabel}</Label>
                      <Input
                        id="track-contact"
                        placeholder={tr.track.contactPlaceholder}
                        autoComplete="off"
                        aria-invalid={Boolean(errors.contact)}
                        aria-describedby={errors.contact ? 'track-contact-error' : undefined}
                        {...register('contact')}
                      />
                      {errors.contact && (
                        <p
                          id="track-contact-error"
                          className="text-xs font-medium text-rose-600 dark:text-rose-400"
                          role="alert"
                        >
                          {errors.contact.message}
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      variant="accent"
                      size="lg"
                      className="w-full"
                      disabled={trackMutation.isPending}
                    >
                      {trackMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>{tr.track.searchingButton}</span>
                        </>
                      ) : (
                        <>
                          <Search className="h-4 w-4" aria-hidden="true" />
                          <span>{tr.track.submitButton}</span>
                        </>
                      )}
                    </Button>
                  </form>

                  {IS_MOCK_MODE && (
                    <div className="mt-6 border-t border-border pt-4">
                      <p className="mb-2.5 text-xs font-medium text-muted-foreground">
                        {tr.track.demoHintTitle}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {DEMO_SAMPLES.map((sample) => (
                          <button
                            key={sample.requestNo}
                            type="button"
                            onClick={() => applyDemoSample(sample.requestNo, sample.contact)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-teal-500/50 hover:bg-teal-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <span className="font-semibold tabular-nums">{sample.requestNo}</span>
                            <span className="text-muted-foreground">· {sample.hint}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Animated Apple-inspired tracking result panel */}
          <div ref={resultRef} className="mx-auto max-w-4xl px-4 sm:px-6">
            <AnimatePresence mode="wait">
              {result && (
                <motion.section
                  key={result.requestNo}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  aria-live="polite"
                  className="-mt-8 pb-6 relative z-10"
                >
                  <Card className="overflow-hidden border-teal-500/25">
                    <CardHeader className="bg-muted/40 pb-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1.5">
                          <span className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                            {tr.track.resultBadge}
                          </span>
                          <div className="flex flex-wrap items-center gap-3">
                            <CardTitle className="text-2xl font-bold tabular-nums">
                              {result.requestNo}
                            </CardTitle>
                            <StatusBadge
                              status={result.status}
                              label={result.statusLabel}
                              size="lg"
                            />
                          </div>
                          <CardDescription className="pt-1 text-sm text-foreground/80">
                            {tr.statusDescriptions[result.status]}
                          </CardDescription>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleReset}
                          className="self-start"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tr.track.newQueryButton}</span>
                        </Button>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-4 pt-2 text-sm text-muted-foreground">
                        <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-1.5 text-foreground">
                          <DeviceTypeIcon
                            type={result.device.deviceType}
                            className="h-4 w-4 text-teal-600 dark:text-teal-400"
                          />
                          <span className="font-medium">
                            {result.device.brand} {result.device.model}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({tr.deviceTypes[result.device.deviceType]})
                          </span>
                        </div>

                        <div className="inline-flex items-center gap-1.5 text-xs tabular-nums">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {tr.common.createdAt}: {formatDateTime(result.createdAt)}
                          </span>
                        </div>
                      </div>
                    </CardHeader>

                    <Separator />

                    <CardContent className="p-6 sm:p-8">
                      <h3 className="mb-5 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        {tr.track.resultTimelineTitle}
                      </h3>

                      <RequestTimeline steps={result.timeline} />

                      <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-muted/40 p-4 sm:flex-row sm:items-center">
                        <p className="text-sm text-muted-foreground">
                          {result.status === 'QUOTED'
                            ? tr.track.quotedPrompt
                            : tr.track.loginCta}
                        </p>
                        <Button asChild variant={result.status === 'QUOTED' ? 'accent' : 'default'} size="sm">
                          <Link to="/login">
                            <span>{tr.nav.login}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          {/* Transparent 4-step process overview */}
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {tr.track.processSectionTitle}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {tr.track.processSectionSubtitle}
              </p>
            </div>

            <AnimatedList className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {tr.track.processSteps.map((step, index) => {
                const StepIcon = PROCESS_ICONS[index];
                return (
                  <AnimatedListItem key={step.title} hoverLift>
                    <Card className="h-full">
                      <CardContent className="flex h-full flex-col p-6">
                        <div className="mb-4 flex items-center justify-between">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary dark:bg-indigo-500/20 dark:text-indigo-300">
                            <StepIcon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="text-xs font-bold tabular-nums text-muted-foreground/60">
                            0{index + 1}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-foreground">{step.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {step.description}
                        </p>
                      </CardContent>
                    </Card>
                  </AnimatedListItem>
                );
              })}
            </AnimatedList>
          </section>
        </main>
      </PageTransition>
    </div>
  );
}
