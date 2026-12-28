import type { ReactNode } from 'react';
import { BrandMark } from './NavIcons';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="ft-app-bg relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden px-4 py-10 text-ink">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(56,198,187,0.16),transparent_65%)]"
      />

      <main className="relative z-10 w-full max-w-[420px] space-y-6">
        <div className="space-y-3 text-center">
          <div className="inline-flex items-center gap-2.5 text-xl font-semibold tracking-tight text-brand-700">
            <BrandMark className="h-10 w-10" />
            <span>FitTrack</span>
          </div>

          <div>
            <h1 className="ft-page-title">{title}</h1>
            <p className="mx-auto mt-1 max-w-xs text-sm text-ink-muted">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="ft-surface-accent p-6 shadow-surface-hover sm:p-7">
          {children}
        </div>

        {footer && (
          <div className="text-center text-sm text-ink-muted">{footer}</div>
        )}
      </main>
    </div>
  );
}
