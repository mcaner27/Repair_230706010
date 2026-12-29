import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  PlusCircle,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCreateRequestMutation, useDevices } from '@/api/queries';
import { DeviceTypeIcon } from '@/components/common/DeviceTypeIcon';
import { PageTransition } from '@/components/common/PageTransition';
import { ALL_DEVICE_TYPES } from '@/components/common/statusConfig';
import { SuccessCheck } from '@/components/common/SuccessCheck';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { tr } from '@/i18n/tr';
import { cn } from '@/lib/utils';
import type { CreateRequestPayload, DeviceType, RequestDetail } from '@/types/api';

const TURKISH_CHARS_REGEX = /[çğıİöşüÇĞÖŞÜ]/;

const deviceTypeEnum = z.enum([
  'PHONE',
  'LAPTOP',
  'TABLET',
  'DESKTOP',
  'TV',
  'APPLIANCE',
  'OTHER',
]);

export const newRequestFormSchema = z
  .object({
    deviceMode: z.enum(['new', 'saved']),
    savedDeviceId: z.number().nullable(),
    deviceType: deviceTypeEnum.nullable(),
    brand: z.string().trim(),
    model: z.string().trim(),
    serialNumber: z.string().trim(),
    faultDescription: z
      .string()
      .trim()
      .min(1, tr.validation.faultRequired)
      .max(1000, tr.validation.faultMax),
  })
  .superRefine((val, ctx) => {
    if (val.deviceMode === 'saved') {
      if (!val.savedDeviceId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['savedDeviceId'],
          message: tr.validation.savedDeviceRequired,
        });
      }
      return;
    }

    if (!val.deviceType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['deviceType'],
        message: tr.validation.deviceTypeRequired,
      });
    }
    if (!val.brand) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['brand'],
        message: tr.validation.brandRequired,
      });
    } else if (val.brand.length > 50) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['brand'],
        message: tr.validation.brandMax,
      });
    }
    if (!val.model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['model'],
        message: tr.validation.modelRequired,
      });
    } else if (val.model.length > 80) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['model'],
        message: tr.validation.modelMax,
      });
    }
    if (!val.serialNumber) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['serialNumber'],
        message: tr.validation.serialRequired,
      });
    } else if (val.serialNumber.length > 50) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['serialNumber'],
        message: tr.validation.serialMax,
      });
    } else if (TURKISH_CHARS_REGEX.test(val.serialNumber)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['serialNumber'],
        message: tr.validation.serialNoTurkishChars,
      });
    }
  });

type NewRequestFormValues = z.infer<typeof newRequestFormSchema>;

export function NewRequestPage() {
  const [step, setStep] = useState(0);
  const [createdRequest, setCreatedRequest] = useState<RequestDetail | null>(null);

  const devicesQuery = useDevices();
  const createMutation = useCreateRequestMutation();

  const {
    register,
    watch,
    setValue,
    setError,
    clearErrors,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewRequestFormValues>({
    resolver: zodResolver(newRequestFormSchema),
    defaultValues: {
      deviceMode: 'new',
      savedDeviceId: null,
      deviceType: null,
      brand: '',
      model: '',
      serialNumber: '',
      faultDescription: '',
    },
  });

  const values = watch();
  const savedDevices = devicesQuery.data ?? [];
  const selectedSavedDevice = savedDevices.find((d) => d.id === values.savedDeviceId) ?? null;

  const validateCurrentStep = (): boolean => {
    clearErrors();
    if (step === 0) {
      if (values.deviceMode === 'saved') {
        if (!values.savedDeviceId) {
          setError('savedDeviceId', { message: tr.validation.savedDeviceRequired });
          return false;
        }
        return true;
      }
      if (!values.deviceType) {
        setError('deviceType', { message: tr.validation.deviceTypeRequired });
        return false;
      }
      return true;
    }

    if (step === 1) {
      if (values.deviceMode === 'saved') {
        return Boolean(values.savedDeviceId);
      }
      let ok = true;
      const brand = values.brand.trim();
      const model = values.model.trim();
      const serial = values.serialNumber.trim();

      if (!brand) {
        setError('brand', { message: tr.validation.brandRequired });
        ok = false;
      } else if (brand.length > 50) {
        setError('brand', { message: tr.validation.brandMax });
        ok = false;
      }

      if (!model) {
        setError('model', { message: tr.validation.modelRequired });
        ok = false;
      } else if (model.length > 80) {
        setError('model', { message: tr.validation.modelMax });
        ok = false;
      }

      if (!serial) {
        setError('serialNumber', { message: tr.validation.serialRequired });
        ok = false;
      } else if (serial.length > 50) {
        setError('serialNumber', { message: tr.validation.serialMax });
        ok = false;
      } else if (TURKISH_CHARS_REGEX.test(serial)) {
        setError('serialNumber', { message: tr.validation.serialNoTurkishChars });
        ok = false;
      }

      return ok;
    }

    if (step === 2) {
      const fault = values.faultDescription.trim();
      if (!fault) {
        setError('faultDescription', { message: tr.validation.faultRequired });
        return false;
      }
      if (fault.length > 1000) {
        setError('faultDescription', { message: tr.validation.faultMax });
        return false;
      }
      return true;
    }

    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((prev) => Math.min(prev + 1, 3));
  };

  const handleBack = () => {
    clearErrors();
    setStep((prev) => Math.max(prev - 1, 0));
  };

  const onSubmit = async (formValues: NewRequestFormValues) => {
    const payload: CreateRequestPayload =
      formValues.deviceMode === 'saved' && formValues.savedDeviceId
        ? {
            deviceId: formValues.savedDeviceId,
            faultDescription: formValues.faultDescription.trim(),
          }
        : {
            device: {
              deviceType: formValues.deviceType as DeviceType,
              brand: formValues.brand.trim(),
              model: formValues.model.trim(),
              serialNumber: formValues.serialNumber.trim(),
            },
            faultDescription: formValues.faultDescription.trim(),
          };

    try {
      const created = await createMutation.mutateAsync(payload);
      setCreatedRequest(created);
      toast.success(tr.customer.wizard.successMessage(created.requestNo));
    } catch {
      // Error toast handled by mutation
    }
  };

  const handleCreateAnother = () => {
    setCreatedRequest(null);
    setStep(0);
    reset();
  };

  if (createdRequest) {
    return (
      <PageTransition className="mx-auto max-w-xl py-8">
        <Card>
          <CardContent className="flex flex-col items-center p-8 text-center sm:p-10">
            <SuccessCheck size="lg" />
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-foreground">
              {tr.customer.wizard.successTitle}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {tr.customer.wizard.successMessage(createdRequest.requestNo)}
            </p>

            <div className="mt-6 w-full rounded-2xl border border-border bg-muted/50 p-4 text-left text-sm space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{tr.track.requestNoLabel}</span>
                <span className="font-bold tabular-nums text-foreground">
                  {createdRequest.requestNo}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{tr.common.device}</span>
                <span className="font-medium text-foreground">
                  {createdRequest.device.brand} {createdRequest.device.model}
                </span>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button asChild variant="accent">
                <Link to={`/requests/${createdRequest.id}`}>
                  <span>{tr.customer.wizard.goToDetail}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button type="button" variant="outline" onClick={handleCreateAnother}>
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>{tr.customer.wizard.createAnother}</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {tr.customer.wizard.pageTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tr.customer.wizard.pageSubtitle}
        </p>
      </div>

      {/* Stepper bar */}
      <nav aria-label={tr.customer.wizard.stepperAria}>
        <ol className="grid grid-cols-4 gap-2 sm:gap-3">
          {tr.customer.wizard.steps.map((label, idx) => {
            const isCompleted = idx < step;
            const isCurrent = idx === step;
            return (
              <li key={label} className="space-y-1.5">
                <div
                  className={cn(
                    'h-1.5 rounded-full transition-colors duration-200',
                    isCompleted || isCurrent
                      ? 'bg-teal-600 dark:bg-teal-400'
                      : 'bg-muted'
                  )}
                />
                <div className="flex items-center gap-1.5 text-xs">
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                      isCompleted
                        ? 'bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950'
                        : isCurrent
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {isCompleted ? <Check className="h-3 w-3" aria-hidden="true" /> : idx + 1}
                  </span>
                  <span
                    className={cn(
                      'hidden truncate font-medium sm:inline',
                      isCurrent ? 'text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    {label}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </nav>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <CardHeader>
            <CardTitle>{tr.customer.wizard.steps[step]}</CardTitle>
            <CardDescription>
              {step === 0 && tr.customer.wizard.selectDeviceTypePrompt}
              {step === 1 &&
                (values.deviceMode === 'saved'
                  ? tr.customer.wizard.selectedSavedDeviceInfo
                  : tr.customer.wizard.step2DeviceInfoHint)}
              {step === 2 && tr.customer.wizard.step3FaultHint}
              {step === 3 && tr.customer.wizard.summarySubtitle}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <AnimatePresence mode="wait">
              {/* STEP 1: Device Type or Saved Device */}
              {step === 0 && (
                <motion.div
                  key="step-0"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="space-y-5"
                >
                  <Tabs
                    value={values.deviceMode}
                    onValueChange={(next) => {
                      const mode = next === 'saved' ? 'saved' : 'new';
                      setValue('deviceMode', mode);
                      clearErrors();
                    }}
                  >
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="new">{tr.customer.wizard.modeNewDevice}</TabsTrigger>
                      <TabsTrigger value="saved">
                        {tr.customer.wizard.modeSavedDevice} ({savedDevices.length})
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="new" className="space-y-3">
                      <div
                        role="radiogroup"
                        aria-label={tr.customer.wizard.selectDeviceTypePrompt}
                        className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
                      >
                        {ALL_DEVICE_TYPES.map((type) => {
                          const isSelected = values.deviceType === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={() => {
                                setValue('deviceType', type);
                                clearErrors('deviceType');
                              }}
                              className={cn(
                                'flex flex-col items-center justify-center gap-2.5 rounded-2xl border p-4 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                isSelected
                                  ? 'border-teal-600 bg-teal-500/10 text-teal-800 ring-2 ring-teal-500/20 dark:border-teal-400 dark:text-teal-200'
                                  : 'border-border bg-background text-foreground hover:border-slate-300 hover:bg-muted/50 dark:hover:border-slate-700'
                              )}
                            >
                              <span
                                className={cn(
                                  'flex h-11 w-11 items-center justify-center rounded-xl',
                                  isSelected
                                    ? 'bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950'
                                    : 'bg-muted text-muted-foreground'
                                )}
                              >
                                <DeviceTypeIcon type={type} className="h-5 w-5" />
                              </span>
                              <span className="text-xs font-semibold leading-tight">
                                {tr.deviceTypes[type]}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {errors.deviceType && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                          {errors.deviceType.message}
                        </p>
                      )}
                    </TabsContent>

                    <TabsContent value="saved" className="space-y-3">
                      {devicesQuery.isLoading ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Skeleton className="h-20 rounded-2xl" />
                          <Skeleton className="h-20 rounded-2xl" />
                        </div>
                      ) : savedDevices.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                          {tr.customer.wizard.noSavedDevices}
                        </p>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2">
                          {savedDevices.map((device) => {
                            const isSelected = values.savedDeviceId === device.id;
                            return (
                              <button
                                key={device.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => {
                                  setValue('savedDeviceId', device.id);
                                  clearErrors('savedDeviceId');
                                }}
                                className={cn(
                                  'flex items-start gap-3 rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                  isSelected
                                    ? 'border-teal-600 bg-teal-500/10 ring-2 ring-teal-500/20 dark:border-teal-400'
                                    : 'border-border bg-background hover:bg-muted/50'
                                )}
                              >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-teal-600 dark:text-teal-400">
                                  <DeviceTypeIcon type={device.deviceType} className="h-5 w-5" />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-foreground">
                                    {device.brand} {device.model}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {tr.deviceTypes[device.deviceType]}
                                  </p>
                                  <p className="mt-1 text-xs font-mono text-muted-foreground">
                                    {device.serialNumber}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {errors.savedDeviceId && (
                        <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                          {errors.savedDeviceId.message}
                        </p>
                      )}
                    </TabsContent>
                  </Tabs>
                </motion.div>
              )}

              {/* STEP 2: Brand / Model / Serial Number */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="space-y-4"
                >
                  {values.deviceMode === 'saved' && selectedSavedDevice ? (
                    <div className="rounded-2xl border border-teal-500/30 bg-teal-500/5 p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <DeviceTypeIcon type={selectedSavedDevice.deviceType} showLabel />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setStep(0)}
                        >
                          {tr.customer.wizard.changeSavedDevice}
                        </Button>
                      </div>
                      <Separator />
                      <dl className="grid gap-3 text-sm sm:grid-cols-3">
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            {tr.customer.wizard.brandLabel}
                          </dt>
                          <dd className="font-semibold text-foreground">
                            {selectedSavedDevice.brand}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            {tr.customer.wizard.modelLabel}
                          </dt>
                          <dd className="font-semibold text-foreground">
                            {selectedSavedDevice.model}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted-foreground">
                            {tr.customer.wizard.serialLabel}
                          </dt>
                          <dd className="font-mono text-xs font-semibold text-foreground">
                            {selectedSavedDevice.serialNumber}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ) : (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="wizard-brand">{tr.customer.wizard.brandLabel}</Label>
                          <Input
                            id="wizard-brand"
                            placeholder={tr.customer.wizard.brandPlaceholder}
                            maxLength={50}
                            aria-invalid={Boolean(errors.brand)}
                            {...register('brand')}
                          />
                          {errors.brand && (
                            <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                              {errors.brand.message}
                            </p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="wizard-model">{tr.customer.wizard.modelLabel}</Label>
                          <Input
                            id="wizard-model"
                            placeholder={tr.customer.wizard.modelPlaceholder}
                            maxLength={80}
                            aria-invalid={Boolean(errors.model)}
                            {...register('model')}
                          />
                          {errors.model && (
                            <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                              {errors.model.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="wizard-serial">{tr.customer.wizard.serialLabel}</Label>
                        <Input
                          id="wizard-serial"
                          placeholder={tr.customer.wizard.serialPlaceholder}
                          maxLength={50}
                          aria-invalid={Boolean(errors.serialNumber)}
                          {...register('serialNumber')}
                        />
                        <p className="text-xs text-muted-foreground">
                          {tr.customer.wizard.serialHelper}
                        </p>
                        {errors.serialNumber && (
                          <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                            {errors.serialNumber.message}
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {/* STEP 3: Fault Description */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <Label htmlFor="wizard-fault">{tr.customer.wizard.faultLabel}</Label>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {tr.customer.wizard.faultCounter(values.faultDescription.length, 1000)}
                    </span>
                  </div>
                  <Textarea
                    id="wizard-fault"
                    rows={5}
                    maxLength={1000}
                    placeholder={tr.customer.wizard.faultPlaceholder}
                    aria-invalid={Boolean(errors.faultDescription)}
                    {...register('faultDescription')}
                  />
                  {errors.faultDescription && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                      {errors.faultDescription.message}
                    </p>
                  )}
                </motion.div>
              )}

              {/* STEP 4: Summary & Confirmation */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="space-y-4"
                >
                  <div className="rounded-2xl border border-border bg-muted/40 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {values.deviceMode === 'saved'
                          ? tr.customer.wizard.summaryDeviceModeSaved
                          : tr.customer.wizard.summaryDeviceModeNew}
                      </span>
                      {(values.deviceMode === 'saved'
                        ? selectedSavedDevice?.deviceType
                        : values.deviceType) && (
                        <DeviceTypeIcon
                          type={
                            (values.deviceMode === 'saved'
                              ? selectedSavedDevice?.deviceType
                              : values.deviceType) as DeviceType
                          }
                          showLabel
                        />
                      )}
                    </div>

                    <Separator />

                    <dl className="grid gap-4 text-sm sm:grid-cols-3">
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          {tr.customer.wizard.brandLabel}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {values.deviceMode === 'saved'
                            ? selectedSavedDevice?.brand
                            : values.brand}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          {tr.customer.wizard.modelLabel}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {values.deviceMode === 'saved'
                            ? selectedSavedDevice?.model
                            : values.model}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          {tr.customer.wizard.serialLabel}
                        </dt>
                        <dd className="mt-0.5 font-mono text-xs font-semibold text-foreground">
                          {values.deviceMode === 'saved'
                            ? selectedSavedDevice?.serialNumber
                            : values.serialNumber}
                        </dd>
                      </div>
                    </dl>

                    <Separator />

                    <div>
                      <p className="text-xs text-muted-foreground">
                        {tr.customer.wizard.faultLabel}
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                        {values.faultDescription}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Footer */}
            <div className="flex items-center justify-between border-t border-border pt-5">
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                disabled={step === 0 || createMutation.isPending}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{tr.common.back}</span>
              </Button>

              {step < 3 ? (
                // Separate keys: a reused element would submit the form with the "next" click.
                <Button key="next" type="button" variant="default" onClick={handleNext}>
                  <span>{tr.common.next}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  key="submit"
                  type="submit"
                  variant="accent"
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>{tr.customer.wizard.submittingButton}</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>{tr.customer.wizard.submitButton}</span>
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </form>
      </Card>
    </PageTransition>
  );
}
