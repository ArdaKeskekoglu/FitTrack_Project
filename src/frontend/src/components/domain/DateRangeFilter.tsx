import { useId } from 'react';
import { Button, ErrorBanner } from '@/components/ui';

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
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <label
            htmlFor={fromId}
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Başlangıç
          </label>
          <input
            id={fromId}
            type="date"
            value={fromDate}
            onChange={(event) => onFromChange(event.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1"
          />
        </div>

        <div className="min-w-0 flex-1">
          <label
            htmlFor={toId}
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Bitiş
          </label>
          <input
            id={toId}
            type="date"
            value={toDate}
            onChange={(event) => onToChange(event.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1"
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
      </div>

      {isInvalidRange && (
        <ErrorBanner
          title="Geçersiz tarih aralığı"
          message="Başlangıç tarihi bitiş tarihinden büyük olamaz."
        />
      )}
    </div>
  );
}
