import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: EmptyStateProps) {
  return (
    <div className="ft-surface flex flex-col items-center justify-center px-6 py-9 text-center">
      <div
        aria-hidden="true"
        className="mb-3.5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#E7F2F8] to-[#D5EFE7] text-[#159F9B] ring-1 ring-[#38C6BB]/30"
      >
        {icon ?? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
          >
            <path d="M5 19c2-7 7-12 14-14-1 7-6 12-14 14Z" />
            <path d="M5 19 12 12" />
          </svg>
        )}
      </div>
      <h2 className="ft-section-title">{title}</h2>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-ink-muted">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
