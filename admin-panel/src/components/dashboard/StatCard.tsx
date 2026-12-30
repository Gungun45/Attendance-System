import type { LucideIcon } from 'lucide-react';

export type StatTone = 'blue' | 'green' | 'amber' | 'slate';

export interface StatCardProps {
  label: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  tone?: StatTone;
}

const TONE_STYLES: Record<StatTone, { iconBg: string; iconColor: string }> = {
  blue: { iconBg: 'bg-[#edf4ff]', iconColor: 'text-[#1664e8]' },
  green: { iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
  amber: { iconBg: 'bg-amber-50', iconColor: 'text-amber-600' },
  slate: { iconBg: 'bg-slate-100', iconColor: 'text-slate-600' },
};

export function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  tone = 'blue',
}: StatCardProps) {
  const palette = TONE_STYLES[tone];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${palette.iconBg}`}
        >
          <Icon className={`h-5 w-5 ${palette.iconColor}`} />
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}
