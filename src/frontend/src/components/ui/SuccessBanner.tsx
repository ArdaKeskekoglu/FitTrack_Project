import { Button } from './Button';

export interface SuccessBannerProps {
  title?: string;
  message: string;
  onDismiss?: () => void;
}

export function SuccessBanner({
  title = 'İşlem tamamlandı',
  message,
  onDismiss,
}: SuccessBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-2xl border border-brand-500/30 bg-brand-50 p-4 text-brand-800 shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-brand-700">{message}</p>
      </div>
      {onDismiss && (
        <Button
          variant="ghost"
          onClick={onDismiss}
          aria-label="Bildirimi kapat"
          className="shrink-0 text-brand-800 hover:bg-sage-100/80"
        >
          Kapat
        </Button>
      )}
    </div>
  );
}
