import { Button } from './Button';

export interface ErrorBannerProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorBanner({
  title = 'Bir hata oluştu',
  message,
  onRetry,
  retryLabel = 'Tekrar Dene',
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-red-200/90 bg-red-50/90 p-4 text-red-950 shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-red-800">{message}</p>
      </div>
      {onRetry && (
        <Button
          variant="secondary"
          onClick={onRetry}
          className="shrink-0 border-red-300 text-red-900 hover:border-red-400 hover:bg-red-100/70"
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
