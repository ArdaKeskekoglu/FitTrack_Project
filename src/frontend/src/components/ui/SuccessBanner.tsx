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
      className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-emerald-800">{message}</p>
      </div>
      {onDismiss && (
        <Button
          variant="ghost"
          onClick={onDismiss}
          aria-label="Bildirimi kapat"
          className="shrink-0 text-emerald-900 hover:bg-emerald-100"
        >
          Kapat
        </Button>
      )}
    </div>
  );
}
