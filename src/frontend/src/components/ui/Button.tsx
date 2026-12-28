import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  loadingText?: string;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'ft-btn-primary border border-[#116F70]/25 text-white hover:brightness-[1.03] active:brightness-95',
  secondary:
    'border border-[#D4E8E8] bg-surface text-ink shadow-sm hover:border-[#38C6BB]/70 hover:bg-[#F4F8F8] hover:text-[#116F70] active:bg-[#EAF8F7]',
  danger:
    'border border-transparent bg-[#B42318] text-white shadow-sm hover:bg-[#912018] active:bg-[#7A1B14]',
  ghost:
    'border border-transparent bg-transparent text-ink hover:bg-[#EAF8F7] hover:text-[#116F70] active:bg-[#D5EFE7]',
};

export function Button({
  variant = 'primary',
  isLoading = false,
  loadingText,
  fullWidth = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || isLoading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={[
        'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-ui ease-out',
        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-500/30 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory-100',
        'disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:brightness-100',
        VARIANT_CLASSES[variant],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {isLoading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      <span>{isLoading && loadingText ? loadingText : children}</span>
    </button>
  );
}
