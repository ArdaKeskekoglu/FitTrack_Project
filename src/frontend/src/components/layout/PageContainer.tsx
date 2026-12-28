import type { ReactNode } from 'react';

export interface PageContainerProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function PageContainer({
  title,
  description,
  actions,
  children,
}: PageContainerProps) {
  return (
    <section className="mx-auto w-full max-w-5xl space-y-6">
      <header className="flex flex-col gap-3 border-b border-sage-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="ft-page-title">{title}</h1>
          {description && (
            <p className="mt-1.5 text-sm text-ink-muted">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
        )}
      </header>
      <div>{children}</div>
    </section>
  );
}
