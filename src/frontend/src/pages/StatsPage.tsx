import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { getStats } from '@/api/statsApi';
import type { ActivityStatsDto } from '@/api/types';
import { DateRangeFilter } from '@/components/domain/DateRangeFilter';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Button,
  EmptyState,
  ErrorBanner,
  LoadingState,
} from '@/components/ui';

export function StatsPage() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [stats, setStats] = useState<ActivityStatsDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const isDateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);
  const hasActiveFilter = Boolean(fromDate || toDate);

  useEffect(() => {
    if (isDateRangeInvalid) {
      setIsLoading(false);
      return;
    }

    let isCancelled = false;

    const loadStats = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await getStats({
          from: fromDate || undefined,
          to: toDate || undefined,
        });
        if (!isCancelled) {
          setStats(data);
        }
      } catch (error) {
        if (!isCancelled) {
          setLoadError(
            error instanceof ApiError
              ? error.detail
              : 'İstatistikler yüklenemedi.',
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadStats();

    return () => {
      isCancelled = true;
    };
  }, [fromDate, toDate, isDateRangeInvalid, reloadKey]);

  const handleResetFilters = useCallback(() => {
    setFromDate('');
    setToDate('');
  }, []);

  return (
    <PageContainer
      title="İstatistikler"
      description="Aktivite kayıt adetleri ve kategori dağılımı."
    >
      <div className="space-y-4">
        <DateRangeFilter
          fromDate={fromDate}
          toDate={toDate}
          onFromChange={setFromDate}
          onToChange={setToDate}
          onReset={handleResetFilters}
        />

        {isDateRangeInvalid ? null : isLoading ? (
          <LoadingState message="İstatistikler yükleniyor..." lines={3} />
        ) : loadError ? (
          <ErrorBanner
            title="İstatistikler yüklenemedi"
            message={loadError}
            onRetry={() => setReloadKey((prev) => prev + 1)}
          />
        ) : !stats || stats.totalActivities === 0 ? (
          <EmptyState
            title="Kayıt bulunamadı"
            description={
              hasActiveFilter
                ? 'Seçili tarih aralığında aktivite yok.'
                : 'Henüz istatistik oluşturacak aktivite yok.'
            }
            action={
              hasActiveFilter ? (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Filtreleri Temizle
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  Toplam Aktivite
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {stats.totalActivities}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-slate-500">
                  Toplam Egzersiz Kaydı
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">
                  {stats.totalExerciseItems}
                </p>
              </div>
            </div>

            <section
              aria-label="Aktivite kategorisi dağılımı"
              className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
            >
              <h2 className="text-base font-semibold text-slate-900">
                Kategori Dağılımı
              </h2>

              <ul className="space-y-3">
                {stats.categoryDistribution.map((item) => {
                  const ratio =
                    stats.totalExerciseItems > 0
                      ? Math.round(
                          (item.exerciseItemCount / stats.totalExerciseItems) *
                            100,
                        )
                      : 0;

                  return (
                    <li key={item.categoryName} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="font-medium text-slate-900">
                          {item.categoryName}
                        </span>
                        <span className="text-xs text-slate-600">
                          {item.activityCount} aktivite ·{' '}
                          {item.exerciseItemCount} egzersiz ({ratio}%)
                        </span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                      >
                        <div
                          className="h-full rounded-full bg-brand-600"
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
