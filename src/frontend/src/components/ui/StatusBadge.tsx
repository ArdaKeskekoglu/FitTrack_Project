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
  planned: 'border-[#38C6BB]/45 bg-[#E7F2F8] text-[#116F70]',
  completed: 'border-[#159F9B]/35 bg-[#D5EFE7] text-[#116F70]',
  cancelled: 'border-[#D4E8E8] bg-[#F4F8F8] text-ink-muted',
  custom: 'border-[#C7A66B]/65 bg-[#FBF8F1] text-[#7C6134]',
  neutral: 'border-[#D4E8E8] bg-[#F4F8F8] text-ink-muted',
};

export function StatusBadge({
  variant = 'neutral',
  label,
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-[0.01em]',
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
