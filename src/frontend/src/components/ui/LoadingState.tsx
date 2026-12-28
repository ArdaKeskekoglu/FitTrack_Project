export interface LoadingStateProps {
  message?: string;
  lines?: number;
}

export function LoadingState({
  message = 'Yükleniyor...',
  lines = 3,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="h-5 w-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent"
        />
        <p className="text-sm font-medium text-slate-700">{message}</p>
      </div>
      {lines > 0 && (
        <div aria-hidden="true" className="mt-4 space-y-2.5">
          {Array.from({ length: lines }).map((_, idx) => (
            <div
              key={idx}
              className={[
                'h-3 animate-pulse rounded bg-slate-200',
                idx === lines - 1 ? 'w-2/3' : 'w-full',
              ].join(' ')}
            />
          ))}
        </div>
      )}
    </div>
  );
}
