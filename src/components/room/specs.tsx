import {
  CalendarIcon,
  CogIcon,
  FuelIcon,
  GaugeIcon,
  KeyRoundIcon,
  MapPinIcon,
  PaletteIcon,
  ShieldCheckIcon,
  UsersIcon,
  WrenchIcon,
  ZapIcon,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { VehicleOut } from '@/lib/api/types';
import { formatDateTime, formatKm } from '@/lib/format';
import { cn } from '@/lib/utils';

export function KeySpecs({ vehicle }: { vehicle: VehicleOut }) {
  const t = useTranslations('specs');
  const locale = useLocale();
  const tSpec = useTranslations('spec');
  const tEmirate = useTranslations('emirate');
  const tTrans = useTranslations('transmission');
  const tFuel = useTranslations('fuel');
  const tDrive = useTranslations('drivetrain');
  const tAccident = useTranslations('accident');
  const tService = useTranslations('service');

  const rows = [
    { icon: CalendarIcon, label: t('year'), value: String(vehicle.year) },
    { icon: GaugeIcon, label: t('mileage'), value: formatKm(vehicle.mileageKm, locale) },
    { icon: ShieldCheckIcon, label: t('spec'), value: tSpec(vehicle.spec) },
    {
      icon: ZapIcon,
      label: t('engine'),
      value: [vehicle.engine, vehicle.horsepower ? t('hp', { hp: vehicle.horsepower }) : null]
        .filter(Boolean)
        .join(' · '),
    },
    {
      icon: CogIcon,
      label: t('transmission'),
      value: `${tTrans(vehicle.transmission)} · ${tDrive(vehicle.drivetrain)}`,
    },
    { icon: FuelIcon, label: t('fuel'), value: tFuel(vehicle.fuel) },
    {
      icon: PaletteIcon,
      label: t('colours'),
      value: [vehicle.exteriorColour, vehicle.interiorColour].filter(Boolean).join(' / '),
    },
    { icon: UsersIcon, label: t('owners'), value: String(vehicle.owners) },
    { icon: WrenchIcon, label: t('service'), value: tService(vehicle.serviceHistory) },
    { icon: ShieldCheckIcon, label: t('accidents'), value: tAccident(vehicle.accidentHistory) },
    { icon: MapPinIcon, label: t('location'), value: tEmirate(vehicle.emirate) },
    { icon: KeyRoundIcon, label: t('vin'), value: vehicle.vinMasked ?? '—' },
  ];
  return (
    <section className="grid gap-4">
      <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{t('title')}</h2>
      <dl className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-3 bg-card px-4 py-3">
            <Icon className="size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="truncate text-sm font-medium">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
      {vehicle.warranty && (
        <p className="rounded-xl border border-success/30 bg-success/5 px-4 py-3 text-sm">
          <b className="text-success">{t('warranty')}:</b> {vehicle.warranty}
        </p>
      )}
    </section>
  );
}

const GRADE_TONE: Record<string, string> = {
  A: 'bg-success text-black',
  B: 'bg-success/70 text-black',
  C: 'bg-warning text-black',
  D: 'bg-destructive/80 text-white',
  E: 'bg-destructive text-white',
};

function ScoreRing({ score }: { score: number }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const tone = score >= 85 ? 'var(--success)' : score >= 70 ? 'var(--primary)' : 'var(--warning)';
  return (
    <div className="relative grid size-24 shrink-0 place-items-center">
      <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r={radius} fill="none" stroke="var(--secondary)" strokeWidth="7" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
        />
      </svg>
      <span className="figure text-3xl font-bold">{score}</span>
    </div>
  );
}

export function InspectionReport({ vehicle }: { vehicle: VehicleOut }) {
  const t = useTranslations('inspection');
  const locale = useLocale();
  const { inspection } = vehicle;
  const sections = inspection.sections ?? [];
  return (
    <section className="grid gap-4">
      <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{t('title')}</h2>
      <div className="grid gap-5 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center gap-5">
          <ScoreRing score={vehicle.inspectionScore} />
          <div className="grid min-w-0 flex-1 gap-1">
            <p className="font-semibold">{t('overall')}</p>
            {sections.length > 0 && (
              <p className="text-sm text-muted-foreground">
                {t('summary', { count: sections.length, score: vehicle.inspectionScore })}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {[
                inspection.inspector,
                inspection.inspectedAt
                  ? formatDateTime(inspection.inspectedAt, locale, { dateStyle: 'medium' })
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
        <ul className="grid gap-3">
          {sections.map((section) => (
            <li key={section.key} className="grid gap-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <span
                    className={cn(
                      'grid size-6 place-items-center rounded-md text-xs font-bold',
                      GRADE_TONE[section.grade] ?? 'bg-secondary',
                    )}
                  >
                    {section.grade}
                  </span>
                  {t.has(`sections.${section.key}` as never)
                    ? t(`sections.${section.key}` as never)
                    : section.key}
                </span>
                <span className="figure text-base font-semibold">{section.score}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${section.score}%` }}
                />
              </div>
              {section.notes && <p className="text-xs text-muted-foreground">{section.notes}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
