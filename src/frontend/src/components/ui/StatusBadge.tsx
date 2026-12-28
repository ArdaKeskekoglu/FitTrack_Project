export type StatusBadgeVariant =
  | 'planned'
  | 'completed'
  | 'cancelled'
  | 'custom'
  | 'neutral';

export interface StatusBadgeProps {
  variant?: StatusBadgeVariant;
  label?: string;
  className?: string;
}

const DEFAULT_LABELS: Record<StatusBadgeVariant, string> = {
  planned: 'Planlı',
  completed: 'Tamamlandı',
  cancelled: 'İptal Edildi',
  custom: 'Özel',
  neutral: 'Bilgi',
};

const VARIANT_CLASSES: Record<StatusBadgeVariant, string> = {
  planned: 'bg-sky-50 text-sky-800 border-sky-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-slate-100 text-slate-700 border-slate-300',
  custom: 'bg-brand-50 text-brand-800 border-brand-100',
  neutral: 'bg-slate-50 text-slate-700 border-slate-200',
};

export function StatusBadge({
  variant = 'neutral',
  label,
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {label ?? DEFAULT_LABELS[variant]}
    </span>
  );
}
