import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { getStats } from '@/api/statsApi';
import type { ActivityStatsDto } from '@/api/types';
import type { AppRoutePath } from '@/app/routes';
import { DateRangeFilter } from '@/components/domain/DateRangeFilter';
import { NavRouteIcon } from '@/components/layout/NavIcons';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingState,
} from '@/components/ui';

const CATEGORY_BAR_COLORS = [
  'bg-brand-600',
  'bg-brand-500',
  'bg-[#8EC9E8]',
  'bg-champagne-500',
  'bg-brand-700',
  'bg-[#B8E9DC]',
] as const;

type StatTone = 'aqua' | 'mint';

const STAT_TONE_STYLES: Record<StatTone, { iconBox: string }> = {
  aqua: {
    iconBox:
      'bg-gradient-to-br from-[#F0FAF9] to-[#DDF4F0] text-brand-600 ring-[#38C6BB]/20',
  },
  mint: {
    iconBox:
      'bg-gradient-to-br from-[#F4F9FD] to-[#E3EFF8] text-brand-700 ring-[#8EC9E8]/35',
  },
};

interface StatMetricCardProps {
  label: string;
  value: number;
  iconPath: AppRoutePath;
  tone: StatTone;
}

function StatMetricCard({ label, value, iconPath, tone }: StatMetricCardProps) {
  const toneStyle = STAT_TONE_STYLES[tone];

  return (
    <div className="ft-surface-accent flex flex-col justify-between p-5 transition-all duration-ui ease-out hover:-translate-y-0.5 hover:shadow-surface-hover">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-ink-muted">{label}</p>
        <span
          aria-hidden="true"
          className={[
            'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1',
            toneStyle.iconBox,
          ].join(' ')}
        >
          <NavRouteIcon path={iconPath} className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-3 text-[34px] font-bold leading-none tracking-tight tabular-nums text-ink">
        {value}
      </p>
    </div>
  );
}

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
      description="Aktivite adetleri ve kategori dağılımı."
    >
      <div className="space-y-5">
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
            icon={<NavRouteIcon path="/stats" className="h-5 w-5" />}
            title="Kayıt bulunamadı"
            description={
              hasActiveFilter
                ? 'Seçili aralıkta aktivite yok.'
                : 'Henüz aktivite kaydı yok.'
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
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <StatMetricCard
                label="Toplam Aktivite"
                value={stats.totalActivities}
                iconPath="/activities/new"
                tone="aqua"
              />
              <StatMetricCard
                label="Toplam Egzersiz Kaydı"
                value={stats.totalExerciseItems}
                iconPath="/exercises"
                tone="mint"
              />
            </div>

            <section
              aria-label="Aktivite kategorisi dağılımı"
              className="space-y-2.5"
            >
              <h2 className="ft-section-title px-0.5">Kategori Dağılımı</h2>

              <Card variant="tint" padding="md">
                <ul className="space-y-4">
                  {stats.categoryDistribution.map((item, index) => {
                    const ratio =
                      stats.totalExerciseItems > 0
                        ? Math.round(
                            (item.exerciseItemCount /
                              stats.totalExerciseItems) *
                              100,
                          )
                        : 0;
                    const barColorClass =
                      CATEGORY_BAR_COLORS[index % CATEGORY_BAR_COLORS.length];

                    return (
                      <li key={item.categoryName} className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={[
                                'h-2.5 w-2.5 shrink-0 rounded-full',
                                barColorClass,
                              ].join(' ')}
                            />
                            <span className="truncate font-medium text-ink">
                              {item.categoryName}
                            </span>
                          </span>
                          <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                            {item.activityCount} aktivite ·{' '}
                            {item.exerciseItemCount} egzersiz ({ratio}%)
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="h-2.5 w-full overflow-hidden rounded-full bg-ivory-200/80"
                        >
                          <div
                            className={[
                              'h-full rounded-full transition-all duration-ui ease-out',
                              barColorClass,
                            ].join(' ')}
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </section>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
