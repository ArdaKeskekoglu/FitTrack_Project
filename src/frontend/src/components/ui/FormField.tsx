import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { FORM_CONTROL_CLASSES } from '@/styles/tokens';

export interface FormFieldProps {
  id?: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children?: ReactNode;
  inputProps?: Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'id' | 'aria-invalid' | 'aria-describedby' | 'required'
  >;
}

export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  inputProps,
}: FormFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={fieldId}
        className="text-sm font-medium text-ink"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-red-700">
            *
          </span>
        )}
      </label>

      {children ?? (
        <input
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...inputProps}
          className={[
            FORM_CONTROL_CLASSES.input,
            error ? FORM_CONTROL_CLASSES.error : '',
            inputProps?.className ?? '',
          ]
            .filter(Boolean)
            .join(' ')}
        />
      )}

      {hint && !error && (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  );
}
