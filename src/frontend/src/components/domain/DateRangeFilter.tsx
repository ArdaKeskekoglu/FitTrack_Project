import { useId } from 'react';
import { Button, Card, ErrorBanner } from '@/components/ui';
import { FORM_CONTROL_CLASSES } from '@/styles/tokens';
import { formatDisplayDate } from '@/utils/date';

export interface DateRangeFilterProps {
  fromDate: string;
  toDate: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onReset: () => void;
}

export function DateRangeFilter({
  fromDate,
  toDate,
  onFromChange,
  onToChange,
  onReset,
}: DateRangeFilterProps) {
  const fromId = useId();
  const toId = useId();
  const hasActiveFilter = Boolean(fromDate || toDate);
  const isInvalidRange = Boolean(fromDate && toDate && fromDate > toDate);

  return (
    <div className="space-y-2.5">
      <Card
        variant="mint"
        padding="none"
        className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-end"
      >
        <div className="min-w-0 flex-1 sm:max-w-[220px]">
          <label
            htmlFor={fromId}
            className="mb-1 block text-xs font-medium text-ink-muted"
          >
            Başlangıç
          </label>
          <input
            id={fromId}
            type="date"
            value={fromDate}
            onChange={(event) => onFromChange(event.target.value)}
            className={[
              FORM_CONTROL_CLASSES.input,
              fromDate && !isInvalidRange
                ? 'border-brand-500/55 bg-brand-50/35 font-medium text-brand-700'
                : '',
              isInvalidRange ? FORM_CONTROL_CLASSES.error : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        </div>

        <div className="min-w-0 flex-1 sm:max-w-[220px]">
          <label
            htmlFor={toId}
            className="mb-1 block text-xs font-medium text-ink-muted"
          >
            Bitiş
          </label>
          <input
            id={toId}
            type="date"
            value={toDate}
            onChange={(event) => onToChange(event.target.value)}
            className={[
              FORM_CONTROL_CLASSES.input,
              toDate && !isInvalidRange
                ? 'border-brand-500/55 bg-brand-50/35 font-medium text-brand-700'
                : '',
              isInvalidRange ? FORM_CONTROL_CLASSES.error : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        </div>

        {hasActiveFilter && (
          <Button
            variant="secondary"
            onClick={onReset}
            className="sm:shrink-0"
          >
            Temizle
          </Button>
        )}
      </Card>

      {hasActiveFilter && !isInvalidRange && (
        <div className="flex flex-wrap items-center gap-1.5 px-0.5 text-xs">
          {fromDate && (
            <span className="inline-flex items-center rounded-full border border-brand-500/25 bg-brand-50 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-brand-700">
              Başlangıç: {formatDisplayDate(fromDate)}
            </span>
          )}
          {toDate && (
            <span className="inline-flex items-center rounded-full border border-champagne-400/60 bg-champagne-50 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-champagne-700">
              Bitiş: {formatDisplayDate(toDate)}
            </span>
          )}
        </div>
      )}

      {isInvalidRange && (
        <ErrorBanner
          title="Geçersiz tarih aralığı"
          message="Başlangıç tarihi bitiş tarihinden büyük olamaz."
        />
      )}
    </div>
  );
}
