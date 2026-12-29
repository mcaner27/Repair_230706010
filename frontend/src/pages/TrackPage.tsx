import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { IS_MOCK_MODE } from '@/api';
import { useTrackMutation } from '@/api/queries';
import { RequestTimeline } from '@/components/common/RequestTimeline';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ArrowDown } from 'lucide-react';
import { CircuitTrace } from '@/components/track/CircuitTrace';
import { RepairPhone } from '@/components/track/RepairPhone';
import { RotatingWord } from '@/components/track/RotatingWord';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { tr } from '@/i18n/tr';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { TrackResponse } from '@/types/api';

const trackSchema = z.object({
  requestNo: z.string().trim().min(1, tr.validation.requestNoRequired),
  contact: z.string().trim().min(1, tr.validation.contactRequired),
});

type TrackFormValues = z.infer<typeof trackSchema>;

const DEMO_SAMPLES = [
  { requestNo: 'SR-00004', contact: '0532 111 00 04' },
  { requestNo: 'SR-00010', contact: '05321110002' },
] as const;

const EASE = [0.22, 1, 0.36, 1] as const;
const CONTAINER = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10';
const STEP_MS = 2600;

/** The steps advance on their own while the section is visible; pointing at a step or choosing it stops that. */
function ProcessScene({ animated }: { animated: boolean }) {
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState(false);
  const steps = tr.track.processSteps;
  const last = steps.length - 1;

  useEffect(() => {
    if (!animated || !inView || chosen || active === last) return;
    const timer = window.setTimeout(() => setActive(active + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [animated, inView, chosen, active, last]);

  const choose = (index: number) => {
    setChosen(true);
    setActive(index);
  };

  return (
    <section id="surec" ref={ref} className="relative scroll-mt-16 overflow-hidden bg-[#04202e] text-white">
      <div aria-hidden="true" className="absolute inset-0">
        {steps.map((step, index) => (
          <motion.img
            key={step.image}
            src={step.image}
            alt=""
            initial={false}
            animate={{ opacity: index === active ? 1 : 0, scale: index === active ? 1 : 1.06 }}
            transition={{ duration: animated ? 0.7 : 0, ease: EASE }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#04202e]/95 via-[#04202e]/65 to-[#04202e]/55" />
      </div>

      <div className={cn(CONTAINER, 'relative flex flex-col justify-between gap-16 py-20 lg:min-h-[640px] lg:py-24')}>
        <h2 className="text-4xl font-extrabold tracking-tight lg:text-6xl">{tr.track.processSectionTitle}</h2>

        <div>
          <div aria-hidden="true" className="relative mb-8 hidden h-[3px] bg-white/25 lg:block">
            <motion.div
              initial={false}
              animate={{ scaleX: (active + 1) / steps.length }}
              transition={{ duration: animated ? 0.7 : 0, ease: EASE }}
              className="absolute inset-0 origin-left bg-[#39a5ea]"
            />
          </div>
          <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.title}>
                <button
                  type="button"
                  aria-current={index === active ? 'step' : undefined}
                  onMouseEnter={() => choose(index)}
                  onClick={() => choose(index)}
                  className={cn(
                    'block w-full text-left transition-opacity duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                    index <= active ? 'opacity-100' : 'opacity-60'
                  )}
                >
                  <span
                    className={cn(
                      'block text-6xl font-extrabold leading-none tabular-nums transition-colors duration-500 lg:text-7xl',
                      index === active ? 'text-[#39a5ea]' : 'text-white'
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="mt-5 block text-xl font-bold">{step.title}</span>
                  <span className="mt-2 block text-base leading-relaxed text-white/85">{step.description}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function DeviceRow({
  row,
  photoRight,
  animated,
}: {
  row: (typeof tr.track.deviceRows)[number];
  photoRight: boolean;
  animated: boolean;
}) {
  const viewport = { once: true, amount: 0.35 };
  return (
    <motion.div
      className="grid lg:grid-cols-2"
      initial={animated ? 'hidden' : false}
      whileInView="shown"
      viewport={viewport}
    >
      <div className={cn('relative aspect-[3/2] overflow-hidden bg-[#04202e]', photoRight && 'lg:order-2')}>
        <motion.img
          src={row.image}
          alt={row.alt}
          variants={{
            hidden: { clipPath: photoRight ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', scale: 1.08 },
            shown: { clipPath: 'inset(0 0 0 0%)', scale: 1 },
          }}
          transition={{ duration: 0.9, ease: EASE }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
      <div
        className={cn(
          'flex items-center px-6 py-14 text-white sm:px-10 lg:px-16',
          photoRight ? 'bg-[#0b6cac] lg:justify-end' : 'bg-[#04202e]'
        )}
      >
        <motion.div
          variants={{ hidden: { opacity: 0, y: 28 }, shown: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.6, delay: 0.2, ease: EASE }}
          className="w-full max-w-[540px]"
        >
          <h3 className="text-3xl font-extrabold leading-tight tracking-tight lg:text-[42px]">{row.title}</h3>
          <p className="mt-5 text-lg leading-relaxed text-white/90">{row.text}</p>
        </motion.div>
      </div>
    </motion.div>
  );
}

export function TrackPage() {
  const [result, setResult] = useState<TrackResponse | null>(null);
  const prefersReduced = Boolean(useReducedMotion());
  const animated = !prefersReduced;
  const heroRef = useRef<HTMLElement | null>(null);
  const resultRef = useRef<HTMLElement | null>(null);
  const trackMutation = useTrackMutation();

  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroPhotoY = useTransform(heroProgress, [0, 1], ['0%', '22%']);
  const heroPhotoScale = useTransform(heroProgress, [0, 1], [1, 1.12]);
  const heroTextOpacity = useTransform(heroProgress, [0, 0.55], [1, 0]);
  const heroTextY = useTransform(heroProgress, [0, 0.55], [0, -60]);
  const phoneX = useTransform(heroProgress, [0, 0.8], [0, 130]);
  const phoneY = useTransform(heroProgress, [0, 0.8], [0, -50]);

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
        resultRef.current?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
      }, 60);
    } catch {
      // useTrackMutation already shows the error
    }
  };

  const handleReset = () => {
    setResult(null);
    trackMutation.reset();
    reset();
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-card text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-primary focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {tr.common.skipToContent}
      </a>
      <PublicHeader transparentOnTop />

      <main id="main-content">
        <section ref={heroRef} className="relative overflow-hidden bg-[#04202e] text-white">
          <motion.img
            src="/images/hero-laptop-repair.jpg"
            alt=""
            style={animated ? { y: heroPhotoY, scale: heroPhotoScale } : undefined}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#04202e]/95 via-[#04202e]/75 to-[#04202e]/55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#0b6cac]/75 to-transparent"
          />

          <div
            className={cn(
              CONTAINER,
              'relative flex flex-col justify-between gap-10 pb-10 pt-28 lg:min-h-[max(100vh,740px)] lg:pb-12'
            )}
          >
            <div className="grid flex-1 items-center gap-8 sm:grid-cols-[1fr_auto] lg:gap-16 lg:pr-16">
              <motion.div style={animated ? { opacity: heroTextOpacity, y: heroTextY } : undefined}>
                <h1
                  aria-label={tr.track.heroTitle}
                  className="max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight lg:text-[64px]"
                >
                  <span aria-hidden="true">
                    <RotatingWord words={tr.track.heroDevices} animated={animated} />
                    {tr.track.heroTitleRest}
                  </span>
                </h1>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90">{tr.track.heroSubtitle}</p>
                <a
                  href="#surec"
                  className="mt-8 inline-flex items-center gap-2 border-b-2 border-white pb-1 text-base font-bold hover:border-[#39a5ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {tr.track.heroLink}
                  <motion.span
                    aria-hidden="true"
                    animate={animated ? { y: [0, 4, 0] } : undefined}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </motion.span>
                </a>
              </motion.div>
              <motion.div style={animated ? { x: phoneX, y: phoneY } : undefined} className="hidden sm:block">
                <RepairPhone className="text-[7px] lg:text-[9.2px] 2xl:text-[11px]" />
              </motion.div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="relative z-10 bg-card p-6 text-foreground sm:p-8">
              <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr_1fr_auto] lg:gap-6">
              <div className="lg:pr-4">
                <h2 className="text-2xl font-extrabold tracking-tight">{tr.track.formTitle}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{tr.track.formSubtitle}</p>
              </div>

              <div>
                <Label htmlFor="track-request-no">{tr.track.requestNoLabel}</Label>
                <Input
                  id="track-request-no"
                  placeholder={tr.track.requestNoPlaceholder}
                  autoComplete="off"
                  className="mt-2 h-12 rounded-[3px] text-base"
                  aria-invalid={Boolean(errors.requestNo)}
                  aria-describedby={errors.requestNo ? 'track-request-no-error' : undefined}
                  {...register('requestNo')}
                />
                {errors.requestNo && (
                  <p id="track-request-no-error" role="alert" className="mt-1.5 text-sm font-semibold text-destructive">
                    {errors.requestNo.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="track-contact">{tr.track.contactLabel}</Label>
                <Input
                  id="track-contact"
                  placeholder={tr.track.contactPlaceholder}
                  autoComplete="off"
                  className="mt-2 h-12 rounded-[3px] text-base"
                  aria-invalid={Boolean(errors.contact)}
                  aria-describedby={errors.contact ? 'track-contact-error' : undefined}
                  {...register('contact')}
                />
                {errors.contact && (
                  <p id="track-contact-error" role="alert" className="mt-1.5 text-sm font-semibold text-destructive">
                    {errors.contact.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={trackMutation.isPending}
                className="h-12 w-full rounded-[3px] px-8 text-base font-bold lg:mt-8 lg:w-auto"
              >
                {trackMutation.isPending ? tr.track.searchingButton : tr.track.submitButton}
              </Button>
              </div>

              {IS_MOCK_MODE && (
                <p className="mt-5 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                  {tr.track.demoHintTitle}
                  {DEMO_SAMPLES.map((sample) => (
                    <button
                      key={sample.requestNo}
                      type="button"
                      className="underline underline-offset-4"
                      onClick={() => {
                        setValue('requestNo', sample.requestNo, { shouldValidate: true });
                        setValue('contact', sample.contact, { shouldValidate: true });
                      }}
                    >
                      {sample.requestNo}
                    </button>
                  ))}
                </p>
              )}
            </form>
          </div>
        </section>

        {result && (
          <section ref={resultRef} aria-live="polite" className="scroll-mt-16 bg-background py-14">
            <motion.div
              key={result.requestNo}
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className={CONTAINER}
            >
              <div className="rounded-[5px] border border-border bg-card text-card-foreground">
                <div className="flex flex-col gap-3 border-b border-border bg-muted/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {tr.track.resultBadge}
                    </span>
                    <span className="font-mono text-lg font-bold tabular-nums text-foreground">
                      {result.requestNo}
                    </span>
                    <StatusBadge
                      status={result.status}
                      label={result.statusLabel}
                      size="md"
                    />
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleReset}
                  >
                    {tr.track.newQueryButton}
                  </Button>
                </div>

                <div className="space-y-5 p-5 sm:p-6">
                  <dl className="grid gap-4 border-b border-border pb-4 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        {tr.common.device}
                      </dt>
                      <dd className="mt-0.5 font-medium text-foreground">
                        {result.device.brand} {result.device.model} (
                        {tr.deviceTypes[result.device.deviceType]})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        {tr.common.createdAt}
                      </dt>
                      <dd className="mt-0.5 font-mono text-xs font-medium tabular-nums text-foreground">
                        {formatDateTime(result.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        {tr.common.status}
                      </dt>
                      <dd className="mt-0.5 text-foreground">
                        {tr.statusDescriptions[result.status]}
                      </dd>
                    </div>
                  </dl>

                  <div>
                    <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {tr.track.resultTimelineTitle}
                    </h3>
                    <RequestTimeline
                      key={result.requestNo}
                      steps={result.timeline}
                      animateFill
                    />
                  </div>

                  <div className="flex flex-col items-start justify-between gap-3 border-t border-border pt-4 text-sm sm:flex-row sm:items-center">
                    <p className="text-muted-foreground">
                      {result.status === 'QUOTED'
                        ? tr.track.quotedPrompt
                        : tr.track.loginCta}
                    </p>
                    <Button
                      asChild
                      variant={
                        result.status === 'QUOTED' ? 'default' : 'outline'
                      }
                      size="sm"
                    >
                      <Link to="/login">{tr.nav.login}</Link>
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          </section>
        )}

        <section className="relative overflow-hidden bg-card py-20 lg:py-28">
          <CircuitTrace
            animated={animated}
            className="absolute right-0 top-8 hidden w-[460px] text-primary/30 lg:block"
          />
          <div className={cn(CONTAINER, 'relative')}>
            <h2 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl">
              {tr.track.rulesTitle}
            </h2>
            <dl className="mt-14 grid gap-10 lg:grid-cols-3 lg:gap-14">
              {tr.track.rules.map((rule) => (
                <div key={rule.title} className="border-t-2 border-foreground pt-5">
                  <dt className="text-xl font-bold">{rule.title}</dt>
                  <dd className="mt-3 text-base leading-relaxed text-muted-foreground">{rule.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <ProcessScene animated={animated} />

        <section className="bg-card pt-20 lg:pt-28">
          <h2 className={cn(CONTAINER, 'pb-14 text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl')}>
            {tr.track.deviceBlocksTitle}
          </h2>
          {tr.track.deviceRows.map((row, index) => (
            <DeviceRow key={row.title} row={row} photoRight={index % 2 === 0} animated={animated} />
          ))}
        </section>

        <section className="bg-card py-20 lg:py-28">
          <div className={cn(CONTAINER, 'grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-20')}>
            <h2 className="text-4xl font-extrabold leading-tight tracking-tight lg:text-5xl">{tr.track.rolesTitle}</h2>
            <dl>
              {tr.track.roleTasks.map((item) => (
                <motion.div
                  key={item.role}
                  initial={animated ? { opacity: 0, x: 40 } : false}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ duration: 0.6, ease: EASE }}
                  className="grid gap-2 border-b border-border py-8 first:pt-1 last:border-b-0 sm:grid-cols-[220px_1fr] sm:gap-8"
                >
                  <dt className="text-2xl font-extrabold text-primary">{tr.roles[item.role]}</dt>
                  <dd className="text-lg leading-relaxed">{item.text}</dd>
                </motion.div>
              ))}
            </dl>
          </div>
        </section>

        <section className="relative z-10 flow-root bg-background pt-24">
          <div className={cn(CONTAINER, '-mb-24')}>
            <div className="relative overflow-hidden bg-[#04202e] text-white">
              <CircuitTrace animated={animated} className="absolute bottom-0 right-0 hidden w-[430px] text-[#39a5ea]/25 lg:block" />
              <div className="relative flex flex-col items-start justify-between gap-8 px-7 py-14 lg:flex-row lg:items-center lg:px-14 lg:py-20">
                <div>
                  <h2 className="text-3xl font-extrabold leading-tight tracking-tight lg:text-[42px]">{tr.track.ctaTitle}</h2>
                  <p className="mt-3 text-lg text-white/90">{tr.track.ctaText}</p>
                </div>
                <Link
                  to="/login"
                  className="shrink-0 bg-white px-8 py-4 text-base font-bold text-[#04202e] hover:bg-white/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39a5ea]"
                >
                  {tr.nav.login}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0b6cac] pb-14 pt-40 text-white">
        <div className={cn(CONTAINER, 'grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]')}>
          <div className="sm:col-span-2 lg:col-span-1">
            <p className="max-w-xs text-2xl font-extrabold leading-snug tracking-tight">{tr.brand.fullName}</p>
            <p className="mt-3 max-w-sm text-base leading-relaxed text-white/90">{tr.brand.tagline}</p>
          </div>
          <nav aria-label={tr.track.footerPages}>
            <p className="text-base font-bold">{tr.track.footerPages}</p>
            <ul className="mt-4 space-y-3 text-base text-white/90">
              <li><a href="#main-content" className="hover:underline">{tr.nav.track}</a></li>
              <li><a href="#surec" className="hover:underline">{tr.track.processSectionTitle}</a></li>
              <li><Link to="/login" className="hover:underline">{tr.nav.login}</Link></li>
            </ul>
          </nav>
          <div>
            <p className="text-base font-bold">{tr.track.footerRoles}</p>
            <ul className="mt-4 space-y-3 text-base text-white/90">
              {tr.track.roleTasks.map((item) => (
                <li key={item.role}>{tr.roles[item.role]}</li>
              ))}
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
