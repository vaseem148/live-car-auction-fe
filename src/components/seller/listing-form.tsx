'use client';

import { ImagePlusIcon, Loader2Icon, SaveIcon, SendIcon, SparklesIcon, XIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CarImage } from '@/components/auctions/car-image';
import { FairPriceMeter } from '@/components/room/fair-price-meter';
import { RequireRole } from '@/components/states/require-role';
import { PageHeader, PageSpinner } from '@/components/states/states';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { useRouter } from '@/i18n/navigation';
import type { EstimateIn, ListingIn, ListingOut } from '@/lib/api/types';
import { useErrorMessage } from '@/lib/errors';
import { formatAED } from '@/lib/format';
import { toAed, toFils } from '@/lib/money';
import {
  useCatalog,
  useEstimate,
  useListing,
  useSaveListing,
  useSellerAction,
  useUploadImage,
} from '@/lib/queries';

const BODY_TYPES = ['sedan', 'suv', 'coupe', 'convertible', 'pickup', 'hatchback'] as const;
const SPECS = ['gcc', 'american', 'european', 'japanese', 'korean', 'canadian'] as const;
const EMIRATES = [
  'dubai',
  'abu_dhabi',
  'sharjah',
  'ajman',
  'ras_al_khaimah',
  'fujairah',
  'umm_al_quwain',
] as const;
const TRANSMISSIONS = ['automatic', 'manual'] as const;
const FUELS = ['petrol', 'diesel', 'hybrid', 'electric'] as const;
const DRIVETRAINS = ['awd', '4wd', 'rwd', 'fwd'] as const;
const ACCIDENTS = ['none', 'minor', 'major'] as const;
const SERVICES = ['full_agency', 'full_independent', 'partial', 'none'] as const;
const SECTIONS = ['engine', 'gearbox', 'body', 'interior', 'tyres'] as const;
const DURATIONS = [30, 60, 180, 720, 1440, 4320, 10080];
const MAX_IMAGES = 12;

type Grade = 'A' | 'B' | 'C' | 'D' | 'E';
type Section = { key: string; grade: Grade; score: number; notes: string };

const gradeFor = (score: number): Grade =>
  score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 65 ? 'C' : score >= 50 ? 'D' : 'E';

interface FormState {
  make: string;
  model: string;
  year: string;
  trim: string;
  bodyType: (typeof BODY_TYPES)[number];
  mileageKm: string;
  spec: (typeof SPECS)[number];
  exteriorColour: string;
  interiorColour: string;
  transmission: (typeof TRANSMISSIONS)[number];
  fuel: (typeof FUELS)[number];
  engine: string;
  horsepower: string;
  drivetrain: (typeof DRIVETRAINS)[number];
  accidentHistory: (typeof ACCIDENTS)[number];
  serviceHistory: (typeof SERVICES)[number];
  owners: string;
  warranty: string;
  emirate: (typeof EMIRATES)[number];
  vin: string;
  description: string;
  images: string[];
  sections: Section[];
  inspector: string;
  summary: string;
  title: string;
  startingPrice: string;
  reservePrice: string;
  durationMinutes: number;
}

const EMPTY: FormState = {
  make: '',
  model: '',
  year: String(new Date().getFullYear() - 3),
  trim: '',
  bodyType: 'suv',
  mileageKm: '',
  spec: 'gcc',
  exteriorColour: '',
  interiorColour: '',
  transmission: 'automatic',
  fuel: 'petrol',
  engine: '',
  horsepower: '',
  drivetrain: 'awd',
  accidentHistory: 'none',
  serviceHistory: 'full_agency',
  owners: '1',
  warranty: '',
  emirate: 'dubai',
  vin: '',
  description: '',
  images: [],
  sections: SECTIONS.map((key) => ({ key, grade: 'B', score: 85, notes: '' })),
  inspector: '',
  summary: '',
  title: '',
  startingPrice: '',
  reservePrice: '',
  durationMinutes: 1440,
};

function fromListing(listing: ListingOut): FormState {
  const v = listing.vehicle;
  return {
    ...EMPTY,
    make: v.make,
    model: v.model,
    year: String(v.year),
    trim: v.trim ?? '',
    bodyType: v.bodyType,
    mileageKm: String(v.mileageKm),
    spec: v.spec,
    exteriorColour: v.exteriorColour,
    interiorColour: v.interiorColour ?? '',
    transmission: v.transmission,
    fuel: v.fuel,
    engine: v.engine,
    horsepower: v.horsepower ? String(v.horsepower) : '',
    drivetrain: v.drivetrain,
    accidentHistory: v.accidentHistory,
    serviceHistory: v.serviceHistory,
    owners: String(v.owners),
    warranty: v.warranty ?? '',
    emirate: v.emirate,
    vin: listing.vin ?? '',
    description: v.description ?? '',
    images: v.images,
    sections: v.inspection.sections?.length
      ? v.inspection.sections.map((s) => ({
          key: s.key,
          grade: s.grade,
          score: s.score,
          notes: s.notes ?? '',
        }))
      : EMPTY.sections,
    inspector: v.inspection.inspector ?? '',
    summary: v.inspection.summary ?? '',
    title: listing.title,
    startingPrice: String(toAed(listing.startingPrice)),
    reservePrice: listing.reservePrice ? String(toAed(listing.reservePrice)) : '',
    durationMinutes: listing.durationMinutes,
  };
}

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handle);
  }, [value, delay]);
  return debounced;
}

function ListingEditor({ initial, id }: { initial: FormState; id?: string }) {
  const t = useTranslations('listing');
  const tv = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const catalog = useCatalog();
  const save = useSaveListing();
  const action = useSellerAction();
  const upload = useUploadImage();
  const [form, setForm] = useState<FormState>(initial);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const models = catalog.data?.find((entry) => entry.make === form.make)?.models ?? [];
  const inspectionScore = Math.round(
    form.sections.reduce((sum, s) => sum + s.score, 0) / form.sections.length,
  );

  const estimateInput = useMemo<EstimateIn | null>(() => {
    const year = Number(form.year);
    const mileage = Number(form.mileageKm);
    if (!form.make || !form.model || !year || !Number.isFinite(mileage) || form.mileageKm === '')
      return null;
    return {
      make: form.make,
      model: form.model,
      year,
      mileageKm: mileage,
      spec: form.spec,
      inspectionScore,
      accidentHistory: form.accidentHistory,
      serviceHistory: form.serviceHistory,
      emirate: form.emirate,
      exteriorColour: form.exteriorColour.trim().toLowerCase() || 'white',
      owners: Number(form.owners) || 1,
    };
  }, [form, inspectionScore]);
  const estimate = useEstimate(useDebounced(estimateInput, 400));

  const onUpload = async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files).slice(0, MAX_IMAGES - form.images.length)) {
      try {
        const uploaded = await upload.mutateAsync(file);
        setForm((current) => ({ ...current, images: [...current.images, uploaded.url] }));
      } catch (error) {
        toast.error(errorMessage(error));
      }
    }
  };

  const toListing = (): ListingIn => ({
    title: form.title.trim() || null,
    startingPrice: toFils(Number(form.startingPrice)),
    reservePrice: form.reservePrice ? toFils(Number(form.reservePrice)) : null,
    durationMinutes: form.durationMinutes,
    vehicle: {
      make: form.make,
      model: form.model,
      year: Number(form.year),
      trim: form.trim || null,
      bodyType: form.bodyType,
      mileageKm: Number(form.mileageKm),
      spec: form.spec,
      exteriorColour: form.exteriorColour,
      interiorColour: form.interiorColour || null,
      transmission: form.transmission,
      fuel: form.fuel,
      engine: form.engine,
      horsepower: form.horsepower ? Number(form.horsepower) : null,
      drivetrain: form.drivetrain,
      accidentHistory: form.accidentHistory,
      serviceHistory: form.serviceHistory,
      owners: Number(form.owners) || 1,
      warranty: form.warranty || null,
      emirate: form.emirate,
      vin: form.vin || null,
      description: form.description || null,
      images: form.images,
      inspection: {
        sections: form.sections.map((s) => ({
          key: s.key,
          grade: s.grade,
          score: s.score,
          notes: s.notes || null,
        })),
        inspector: form.inspector || null,
        summary: form.summary || null,
      },
    },
  });

  const onSubmit = async (event: FormEvent, submitForReview: boolean) => {
    event.preventDefault();
    try {
      const saved = await save.mutateAsync({ id, listing: toListing() });
      if (submitForReview) {
        await action.mutateAsync({ id: saved.id, action: 'submit' });
        toast.success(t('submitted'));
      } else {
        toast.success(t('saved'));
      }
      router.push('/seller');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const busy = save.isPending || action.isPending;
  const opt = (ns: string, value: string) => tv(`${ns}.${value}` as never);

  return (
    <form className="container-page py-10" onSubmit={(event) => void onSubmit(event, false)}>
      <PageHeader
        eyebrow={t('eyebrow')}
        title={id ? t('editTitle') : t('newTitle')}
        subtitle={t('subtitle')}
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-6">
          <fieldset className="grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2">
            <legend className="px-1 font-display text-xl font-bold tracking-wide uppercase">
              {t('vehicle')}
            </legend>
            <Field label={t('make')} htmlFor="make">
              <NativeSelect
                id="make"
                required
                value={form.make}
                onChange={(e) => setForm((c) => ({ ...c, make: e.target.value, model: '' }))}
              >
                <option value="">{t('choose')}</option>
                {catalog.data?.map((entry) => (
                  <option key={entry.make} value={entry.make}>
                    {entry.make}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('model')} htmlFor="model">
              <NativeSelect
                id="model"
                required
                value={form.model}
                onChange={(e) => {
                  const body = models.find((m) => m.model === e.target.value)?.body;
                  setForm((c) => ({
                    ...c,
                    model: e.target.value,
                    bodyType: (BODY_TYPES as readonly string[]).includes(body ?? '')
                      ? (body as FormState['bodyType'])
                      : c.bodyType,
                  }));
                }}
              >
                <option value="">{t('choose')}</option>
                {models.map((m) => (
                  <option key={m.model} value={m.model}>
                    {m.model}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('year')} htmlFor="year">
              <Input
                id="year"
                inputMode="numeric"
                required
                value={form.year}
                onChange={(e) => set('year', e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
            </Field>
            <Field label={t('trim')} htmlFor="trim">
              <Input id="trim" value={form.trim} onChange={(e) => set('trim', e.target.value)} />
            </Field>
            <Field label={t('mileage')} htmlFor="mileage">
              <Input
                id="mileage"
                inputMode="numeric"
                required
                value={form.mileageKm}
                onChange={(e) => set('mileageKm', e.target.value.replace(/\D/g, ''))}
              />
            </Field>
            <Field label={t('bodyType')} htmlFor="body">
              <NativeSelect
                id="body"
                value={form.bodyType}
                onChange={(e) => set('bodyType', e.target.value as FormState['bodyType'])}
              >
                {BODY_TYPES.map((v) => (
                  <option key={v} value={v}>
                    {opt('body', v)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('spec')} htmlFor="spec">
              <NativeSelect
                id="spec"
                value={form.spec}
                onChange={(e) => set('spec', e.target.value as FormState['spec'])}
              >
                {SPECS.map((v) => (
                  <option key={v} value={v}>
                    {opt('spec', v)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('emirate')} htmlFor="emirate">
              <NativeSelect
                id="emirate"
                value={form.emirate}
                onChange={(e) => set('emirate', e.target.value as FormState['emirate'])}
              >
                {EMIRATES.map((v) => (
                  <option key={v} value={v}>
                    {opt('emirate', v)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('engine')} htmlFor="engine">
              <Input
                id="engine"
                required
                placeholder="4.0L V8 twin-turbo"
                value={form.engine}
                onChange={(e) => set('engine', e.target.value)}
              />
            </Field>
            <Field label={t('horsepower')} htmlFor="hp">
              <Input
                id="hp"
                inputMode="numeric"
                value={form.horsepower}
                onChange={(e) => set('horsepower', e.target.value.replace(/\D/g, ''))}
              />
            </Field>
            <Field label={t('transmission')} htmlFor="transmission">
              <NativeSelect
                id="transmission"
                value={form.transmission}
                onChange={(e) => set('transmission', e.target.value as FormState['transmission'])}
              >
                {TRANSMISSIONS.map((v) => (
                  <option key={v} value={v}>
                    {opt('transmission', v)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('drivetrain')} htmlFor="drivetrain">
              <NativeSelect
                id="drivetrain"
                value={form.drivetrain}
                onChange={(e) => set('drivetrain', e.target.value as FormState['drivetrain'])}
              >
                {DRIVETRAINS.map((v) => (
                  <option key={v} value={v}>
                    {opt('drivetrain', v)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('fuel')} htmlFor="fuel">
              <NativeSelect
                id="fuel"
                value={form.fuel}
                onChange={(e) => set('fuel', e.target.value as FormState['fuel'])}
              >
                {FUELS.map((v) => (
                  <option key={v} value={v}>
                    {opt('fuel', v)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('owners')} htmlFor="owners">
              <Input
                id="owners"
                inputMode="numeric"
                value={form.owners}
                onChange={(e) => set('owners', e.target.value.replace(/\D/g, '').slice(0, 2))}
              />
            </Field>
            <Field label={t('exterior')} htmlFor="exterior">
              <Input
                id="exterior"
                required
                value={form.exteriorColour}
                onChange={(e) => set('exteriorColour', e.target.value)}
              />
            </Field>
            <Field label={t('interior')} htmlFor="interior">
              <Input
                id="interior"
                value={form.interiorColour}
                onChange={(e) => set('interiorColour', e.target.value)}
              />
            </Field>
            <Field label={t('accidents')} htmlFor="accidents">
              <NativeSelect
                id="accidents"
                value={form.accidentHistory}
                onChange={(e) =>
                  set('accidentHistory', e.target.value as FormState['accidentHistory'])
                }
              >
                {ACCIDENTS.map((v) => (
                  <option key={v} value={v}>
                    {opt('accident', v)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('service')} htmlFor="service">
              <NativeSelect
                id="service"
                value={form.serviceHistory}
                onChange={(e) =>
                  set('serviceHistory', e.target.value as FormState['serviceHistory'])
                }
              >
                {SERVICES.map((v) => (
                  <option key={v} value={v}>
                    {opt('service', v)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t('vin')} htmlFor="vin" hint={t('vinHint')}>
              <Input
                id="vin"
                dir="ltr"
                maxLength={17}
                value={form.vin}
                onChange={(e) => set('vin', e.target.value.toUpperCase())}
              />
            </Field>
            <Field label={t('warranty')} htmlFor="warranty">
              <Input
                id="warranty"
                value={form.warranty}
                onChange={(e) => set('warranty', e.target.value)}
              />
            </Field>
            <Field label={t('description')} htmlFor="description" className="sm:col-span-2">
              <Textarea
                id="description"
                rows={4}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
              />
            </Field>
          </fieldset>

          <fieldset className="grid gap-4 rounded-2xl border bg-card p-5">
            <legend className="px-1 font-display text-xl font-bold tracking-wide uppercase">
              {t('photos')}
            </legend>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {form.images.map((src) => (
                <div key={src} className="relative aspect-[4/3] overflow-hidden rounded-xl border">
                  <CarImage src={src} alt="" sizes="160px" />
                  <button
                    type="button"
                    aria-label={t('removePhoto')}
                    onClick={() =>
                      set(
                        'images',
                        form.images.filter((image) => image !== src),
                      )
                    }
                    className="absolute end-1.5 top-1.5 grid size-6 cursor-pointer place-items-center rounded-full bg-black/70 text-white"
                  >
                    <XIcon className="size-3.5" />
                  </button>
                </div>
              ))}
              {form.images.length < MAX_IMAGES && (
                <label className="grid aspect-[4/3] cursor-pointer place-items-center rounded-xl border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-primary">
                  {upload.isPending ? (
                    <Loader2Icon className="size-6 animate-spin" />
                  ) : (
                    <ImagePlusIcon className="size-6" />
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => void onUpload(e.target.files)}
                  />
                </label>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{t('photosHint')}</p>
          </fieldset>

          <fieldset className="grid gap-4 rounded-2xl border bg-card p-5">
            <legend className="px-1 font-display text-xl font-bold tracking-wide uppercase">
              {t('inspection', { score: inspectionScore })}
            </legend>
            {form.sections.map((section, index) => (
              <div
                key={section.key}
                className="grid gap-2 sm:grid-cols-[140px_90px_minmax(0,1fr)] sm:items-center"
              >
                <span className="text-sm font-medium">
                  {tv(`inspection.sections.${section.key}` as never)}
                </span>
                <Input
                  aria-label={t('score')}
                  inputMode="numeric"
                  value={section.score}
                  onChange={(e) => {
                    const score = Math.min(100, Number(e.target.value.replace(/\D/g, '')) || 0);
                    const sections = form.sections.map((s, i) =>
                      i === index ? { ...s, score, grade: gradeFor(score) } : s,
                    );
                    set('sections', sections);
                  }}
                />
                <Input
                  aria-label={t('notes')}
                  placeholder={t('notes')}
                  value={section.notes}
                  onChange={(e) =>
                    set(
                      'sections',
                      form.sections.map((s, i) =>
                        i === index ? { ...s, notes: e.target.value } : s,
                      ),
                    )
                  }
                />
              </div>
            ))}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('inspector')} htmlFor="inspector">
                <Input
                  id="inspector"
                  value={form.inspector}
                  onChange={(e) => set('inspector', e.target.value)}
                />
              </Field>
              <Field label={t('summary')} htmlFor="summary">
                <Input
                  id="summary"
                  value={form.summary}
                  onChange={(e) => set('summary', e.target.value)}
                />
              </Field>
            </div>
          </fieldset>
        </div>

        <aside className="grid content-start gap-4 lg:sticky lg:top-20 lg:self-start">
          <fieldset className="grid gap-4 rounded-2xl border bg-card p-5">
            <legend className="px-1 font-display text-xl font-bold tracking-wide uppercase">
              {t('pricing')}
            </legend>
            <Field label={t('titleLabel')} htmlFor="title" hint={t('titleHint')}>
              <Input id="title" value={form.title} onChange={(e) => set('title', e.target.value)} />
            </Field>
            <Field label={t('startingPrice')} htmlFor="start">
              <Input
                id="start"
                inputMode="numeric"
                required
                value={form.startingPrice}
                onChange={(e) => set('startingPrice', e.target.value.replace(/\D/g, ''))}
              />
            </Field>
            <Field label={t('reservePrice')} htmlFor="reserve" hint={t('reserveHint')}>
              <Input
                id="reserve"
                inputMode="numeric"
                value={form.reservePrice}
                onChange={(e) => set('reservePrice', e.target.value.replace(/\D/g, ''))}
              />
            </Field>
            <Field label={t('duration')} htmlFor="duration">
              <NativeSelect
                id="duration"
                value={form.durationMinutes}
                onChange={(e) => set('durationMinutes', Number(e.target.value))}
              >
                {DURATIONS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {t(`durations.${minutes}` as never)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </fieldset>
          <section className="grid gap-3 rounded-2xl border bg-card p-5">
            {!estimateInput ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <SparklesIcon className="size-4 text-primary" />
                {t('estimatePrompt')}
              </p>
            ) : estimate.isError ? (
              <p className="text-sm text-muted-foreground">{t('estimateUnavailable')}</p>
            ) : estimate.data ? (
              <>
                <FairPriceMeter
                  estimate={estimate.data}
                  price={
                    form.reservePrice
                      ? toFils(Number(form.reservePrice))
                      : form.startingPrice
                        ? toFils(Number(form.startingPrice))
                        : null
                  }
                />
                <p className="rounded-xl bg-primary/10 px-3 py-2 text-xs">
                  {t('suggestion', {
                    start: formatAED(
                      Math.round((estimate.data.p50 * 0.6) / 50_000) * 50_000,
                      locale,
                    ),
                    reserve: formatAED(Math.round(estimate.data.p10 / 50_000) * 50_000, locale),
                  })}
                </p>
              </>
            ) : (
              <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
            )}
          </section>
          <div className="grid gap-2">
            <Button
              type="button"
              size="lg"
              disabled={busy}
              onClick={(event) => void onSubmit(event, true)}
            >
              <SendIcon />
              {t('saveSubmit')}
            </Button>
            <Button type="submit" variant="outline" disabled={busy}>
              <SaveIcon />
              {t('saveDraft')}
            </Button>
          </div>
        </aside>
      </div>
    </form>
  );
}

function EditListing({ id }: { id: string }) {
  const { data, isPending } = useListing(id);
  if (isPending || !data) return <PageSpinner />;
  return <ListingEditor initial={fromListing(data)} id={id} />;
}

export function ListingFormView({ id }: { id?: string }) {
  return (
    <RequireRole roles={['seller']}>
      {id ? <EditListing id={id} /> : <ListingEditor initial={EMPTY} />}
    </RequireRole>
  );
}
