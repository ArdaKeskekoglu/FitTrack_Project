import { useCallback, useEffect, useMemo, useState } from 'react';
import { getActivities } from '@/api/activitiesApi';
import { ApiError } from '@/api/client';
import { getPlans } from '@/api/plansApi';
import { getPrograms } from '@/api/programsApi';
import { getStats } from '@/api/statsApi';
import type {
  ActivityDto,
  ActivityStatsDto,
  PlanDto,
  PlanStatus,
  ProgramDetailDto,
} from '@/api/types';
import type { AppRoutePath } from '@/app/routes';
import { useNavigation } from '@/app/useNavigation';
import { NavRouteIcon } from '@/components/layout/NavIcons';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingState,
  StatusBadge,
  type StatusBadgeVariant,
} from '@/components/ui';
import {
  formatDisplayDate,
  getCurrentWeekRange,
  getTodayIsoDate,
} from '@/utils/date';

const PLAN_STATUS_VARIANT: Record<PlanStatus, StatusBadgeVariant> = {
  Planned: 'planned',
  Completed: 'completed',
  Cancelled: 'cancelled',
};

const MAX_RECENT_ACTIVITIES = 5;

const CATEGORY_SWATCH_CLASSES = [
  'bg-brand-600',
  'bg-brand-500',
  'bg-[#8EC9E8]',
  'bg-champagne-500',
  'bg-brand-700',
  'bg-[#B8E9DC]',
] as const;

type StatCardTone = 'aqua' | 'mint' | 'sky';

const STAT_TONE_STYLES: Record<
  StatCardTone,
  { surface: string; iconBox: string }
> = {
  aqua: {
    surface: 'hover:shadow-surface-hover',
    iconBox:
      'bg-gradient-to-br from-[#F0FAF9] to-[#DDF4F0] text-brand-600 ring-[#38C6BB]/20',
  },
  mint: {
    surface: 'hover:shadow-surface-hover',
    iconBox:
      'bg-gradient-to-br from-[#F1FAF7] to-[#D9F1E8] text-brand-700 ring-[#159F9B]/20',
  },
  sky: {
    surface: 'hover:shadow-surface-hover',
    iconBox:
      'bg-gradient-to-br from-[#F4F9FD] to-[#E3EFF8] text-brand-700 ring-[#8EC9E8]/35',
  },
};

interface DashboardStatCardProps {
  label: string;
  value: number;
  iconPath: AppRoutePath;
  tone: StatCardTone;
}

function DashboardStatCard({
  label,
  value,
  iconPath,
  tone,
}: DashboardStatCardProps) {
  const toneStyle = STAT_TONE_STYLES[tone];

  return (
    <div
      className={[
        'ft-surface-accent flex flex-col justify-between p-5 transition-all duration-ui ease-out hover:-translate-y-0.5',
        toneStyle.surface,
      ].join(' ')}
    >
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

function formatActivityCategories(activity: ActivityDto): string | null {
  const unique = Array.from(
    new Set(
      activity.items
        .map((item) => item.categorySnapshot.trim())
        .filter(Boolean),
    ),
  );
  return unique.length > 0 ? unique.join(', ') : null;
}

export function DashboardPage() {
  const { navigate } = useNavigation();
  const weekRange = useMemo(() => getCurrentWeekRange(), []);
  const today = getTodayIsoDate();

  const [selectedDayIso, setSelectedDayIso] = useState<string>(() =>
    weekRange.days.some((d) => d.iso === today)
      ? today
      : (weekRange.days[0]?.iso ?? today),
  );

  const [programs, setPrograms] = useState<ProgramDetailDto[]>([]);
  const [plans, setPlans] = useState<PlanDto[]>([]);
  const [activities, setActivities] = useState<ActivityDto[]>([]);
  const [stats, setStats] = useState<ActivityStatsDto | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;

    const loadDashboard = async () => {
      setIsLoading(true);
      setErrorMessage(null);

      const results = await Promise.allSettled([
        getPrograms(),
        getPlans({ from: weekRange.from, to: weekRange.to }),
        getActivities(),
        getStats({ from: weekRange.from, to: weekRange.to }),
      ]);

      if (isCancelled) {
        return;
      }

      const [programsRes, plansRes, activitiesRes, statsRes] = results;
      const errors: string[] = [];

      if (programsRes.status === 'fulfilled') {
        setPrograms(programsRes.value);
      } else {
        errors.push(
          programsRes.reason instanceof ApiError
            ? programsRes.reason.detail
            : 'Programlar yüklenemedi.',
        );
      }

      if (plansRes.status === 'fulfilled') {
        setPlans(plansRes.value);
      } else {
        errors.push(
          plansRes.reason instanceof ApiError
            ? plansRes.reason.detail
            : 'Haftalık takvim yüklenemedi.',
        );
      }

      if (activitiesRes.status === 'fulfilled') {
        setActivities(activitiesRes.value);
      } else {
        errors.push(
          activitiesRes.reason instanceof ApiError
            ? activitiesRes.reason.detail
            : 'Son aktiviteler yüklenemedi.',
        );
      }

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value);
      } else {
        errors.push(
          statsRes.reason instanceof ApiError
            ? statsRes.reason.detail
            : 'İstatistikler yüklenemedi.',
        );
      }

      if (errors.length > 0) {
        setErrorMessage(errors[0] ?? 'Veriler yüklenemedi.');
      }

      setIsLoading(false);
    };

    void loadDashboard();

    return () => {
      isCancelled = true;
    };
  }, [weekRange.from, weekRange.to, reloadKey]);

  const plansByDate = useMemo(() => {
    const map = new Map<string, PlanDto[]>();
    for (const plan of plans) {
      const list = map.get(plan.plannedDate) ?? [];
      list.push(plan);
      map.set(plan.plannedDate, list);
    }
    return map;
  }, [plans]);

  const activityDates = useMemo(() => {
    return new Set(activities.map((activity) => activity.activityDate));
  }, [activities]);

  const recentActivities = useMemo(() => {
    return [...activities]
      .sort((a, b) => b.activityDate.localeCompare(a.activityDate))
      .slice(0, MAX_RECENT_ACTIVITIES);
  }, [activities]);

  const handleRetry = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  const isCompletelyEmpty =
    !isLoading &&
    !errorMessage &&
    programs.length === 0 &&
    plans.length === 0 &&
    activities.length === 0 &&
    (stats?.totalActivities ?? 0) === 0;

  return (
    <PageContainer
      title="Ana Ekran"
      description="Haftalık özet ve son kayıtlar."
      actions={
        <>
          <Button variant="primary" onClick={() => navigate('/programs/new')}>
            <NavRouteIcon path="/programs/new" className="h-4 w-4" />
            <span>Program Oluştur</span>
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/activities/new')}
          >
            <NavRouteIcon path="/activities/new" className="h-4 w-4" />
            <span>Aktivite Kaydet</span>
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {isLoading ? (
          <LoadingState message="Veriler yükleniyor..." lines={4} />
        ) : (
          <>
            {errorMessage && (
              <ErrorBanner
                title="Bazı veriler yüklenemedi"
                message={errorMessage}
                onRetry={handleRetry}
              />
            )}

            {isCompletelyEmpty ? (
              <EmptyState
                title="Henüz kayıt yok"
                description="Program oluşturarak veya aktivite kaydederek başlayın."
                action={
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <Button
                      variant="primary"
                      onClick={() => navigate('/programs/new')}
                    >
                      Program Oluştur
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => navigate('/activities/new')}
                    >
                      Aktivite Kaydet
                    </Button>
                  </div>
                }
              />
            ) : (
              <>
                {/* Ortak Standartlı İstatistik Kartları */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <DashboardStatCard
                    label="Kayıtlı Programlar"
                    value={programs.length}
                    iconPath="/programs"
                    tone="aqua"
                  />
                  <DashboardStatCard
                    label="Bu Hafta Aktivite"
                    value={stats?.totalActivities ?? 0}
                    iconPath="/activities/new"
                    tone="mint"
                  />
                  <DashboardStatCard
                    label="Bu Hafta Egzersiz"
                    value={stats?.totalExerciseItems ?? 0}
                    iconPath="/exercises"
                    tone="sky"
                  />
                </div>

                {/* Haftalık Takvim */}
                <section
                  aria-label="Haftalık takvim"
                  className="ft-surface-tint p-5 sm:p-6"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <h2 className="ft-section-title">Haftalık Takvim</h2>
                      <span className="text-xs font-medium tabular-nums text-ink-muted">
                        {formatDisplayDate(weekRange.from)} –{' '}
                        {formatDisplayDate(weekRange.to)}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => navigate('/calendar')}
                      className="text-brand-700"
                    >
                      Takvime Git
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                    {weekRange.days.map((day) => {
                      const dayPlans = plansByDate.get(day.iso) ?? [];
                      const hasActivity = activityDates.has(day.iso);
                      const isToday = day.iso === today;
                      const isSelected = day.iso === selectedDayIso;

                      return (
                        <div
                          key={day.iso}
                          className={[
                            'flex min-h-[100px] min-w-0 flex-col gap-2.5 rounded-[14px] border p-3 transition-all duration-ui ease-out',
                            isSelected
                              ? 'border-[#159F9B] bg-gradient-to-b from-[#E3F7F4] via-[#F4FCFB] to-surface shadow-[0_6px_18px_-8px_rgba(21,159,155,0.28)]'
                              : isToday
                                ? 'border-[#38C6BB]/55 bg-surface hover:-translate-y-0.5 hover:border-[#159F9B]/70 hover:shadow-[0_6px_16px_-8px_rgba(21,159,155,0.20)]'
                                : 'border-[#D8EAEA]/85 bg-surface/95 hover:-translate-y-0.5 hover:border-[#38C6BB]/55 hover:bg-surface hover:shadow-[0_6px_16px_-8px_rgba(21,159,155,0.16)]',
                          ].join(' ')}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedDayIso(day.iso)}
                            aria-pressed={isSelected}
                            className="flex w-full items-center justify-between gap-1 rounded-lg px-0.5 py-0.5 text-left transition-colors duration-ui ease-out focus-visible:outline-none focus-visible:shadow-focus-emerald"
                          >
                            <span
                              className={[
                                'text-xs font-medium',
                                isSelected || isToday
                                  ? 'text-brand-700'
                                  : 'text-ink-muted',
                              ].join(' ')}
                            >
                              {day.shortLabel}
                            </span>

                            <span className="flex items-center gap-1.5">
                              {(hasActivity || dayPlans.length > 0) && (
                                <span
                                  aria-hidden="true"
                                  title={
                                    hasActivity
                                      ? 'Aktivite kaydı var'
                                      : 'Plan mevcut'
                                  }
                                  className={[
                                    'h-1.5 w-1.5 rounded-full',
                                    hasActivity
                                      ? 'bg-champagne-500'
                                      : 'bg-brand-600',
                                  ].join(' ')}
                                />
                              )}
                              <span
                                className={[
                                  'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                                  isSelected
                                    ? 'ft-btn-primary text-white'
                                    : isToday
                                      ? 'bg-[#D5EFE7] text-brand-700'
                                      : 'text-ink',
                                ].join(' ')}
                              >
                                {day.dayNumber}
                              </span>
                            </span>
                          </button>

                          {dayPlans.length === 0 ? (
                            <span className="px-0.5 text-xs text-ink-subtle">
                              {hasActivity ? 'Tamamlandı' : '—'}
                            </span>
                          ) : (
                            <ul className="space-y-1.5">
                              {dayPlans.map((plan) => (
                                <li
                                  key={plan.id}
                                  className="space-y-1 rounded-lg border border-sage-100/90 bg-surface p-1.5 text-xs shadow-sm"
                                >
                                  <p className="truncate font-medium text-ink">
                                    {plan.programName}
                                  </p>
                                  <StatusBadge
                                    variant={PLAN_STATUS_VARIANT[plan.status]}
                                  />
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* Kayıtlı Programlar ve Son Aktiviteler */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <section
                    aria-label="Kayıtlı programlar"
                    className="min-w-0 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <h2 className="ft-section-title">Kayıtlı Programlar</h2>
                      <Button
                        variant="ghost"
                        onClick={() => navigate('/programs')}
                        className="text-brand-700"
                      >
                        Tümünü Gör
                      </Button>
                    </div>

                    {programs.length === 0 ? (
                      <EmptyState
                        title="Kayıtlı program yok"
                        description="Yeni bir program oluşturarak planlamaya başlayın."
                        action={
                          <Button
                            variant="secondary"
                            onClick={() => navigate('/programs/new')}
                          >
                            Program Oluştur
                          </Button>
                        }
                      />
                    ) : (
                      <Card padding="none" className="overflow-hidden">
                        <ul className="divide-y divide-sage-100">
                          {programs.slice(0, 5).map((program) => (
                            <li
                              key={program.id}
                              className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-ui ease-out hover:bg-ivory-50/80"
                            >
                              <span className="truncate text-sm font-medium text-ink">
                                {program.name}
                              </span>
                              <StatusBadge
                                variant="neutral"
                                label={`${program.exercises.length} egzersiz`}
                                className="shrink-0"
                              />
                            </li>
                          ))}
                        </ul>
                      </Card>
                    )}
                  </section>

                  <section
                    aria-label="Son aktiviteler"
                    className="min-w-0 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <h2 className="ft-section-title">Son Aktiviteler</h2>
                      <Button
                        variant="ghost"
                        onClick={() => navigate('/history')}
                        className="text-brand-700"
                      >
                        Geçmişe Git
                      </Button>
                    </div>

                    {recentActivities.length === 0 ? (
                      <EmptyState
                        title="Aktivite kaydı yok"
                        description="Tamamladığınız ilk aktivite burada görünür."
                        action={
                          <Button
                            variant="secondary"
                            onClick={() => navigate('/activities/new')}
                          >
                            Aktivite Kaydet
                          </Button>
                        }
                      />
                    ) : (
                      <Card padding="none" className="overflow-hidden">
                        <ul className="divide-y divide-sage-100">
                          {recentActivities.map((activity) => {
                            const categoriesLabel =
                              formatActivityCategories(activity);

                            return (
                              <li
                                key={activity.id}
                                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-ui ease-out hover:bg-ivory-50/80"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-medium text-ink">
                                    {activity.titleSnapshot}
                                  </p>
                                  <p className="mt-0.5 truncate text-xs text-ink-muted">
                                    <span className="tabular-nums">
                                      {formatDisplayDate(activity.activityDate)}
                                    </span>
                                    {categoriesLabel && (
                                      <>
                                        {' · '}
                                        <span>{categoriesLabel}</span>
                                      </>
                                    )}
                                  </p>
                                </div>
                                <StatusBadge
                                  variant="neutral"
                                  label={`${activity.items.length} egzersiz`}
                                  className="shrink-0"
                                />
                              </li>
                            );
                          })}
                        </ul>
                      </Card>
                    )}
                  </section>
                </div>

                {/* Kategori Dağılımı */}
                <section
                  aria-label="Kategori dağılımı"
                  className="space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <h2 className="ft-section-title">Kategori Dağılımı</h2>
                    <Button
                      variant="ghost"
                      onClick={() => navigate('/stats')}
                      className="text-brand-700"
                    >
                      İstatistikler
                    </Button>
                  </div>

                  {!stats || stats.categoryDistribution.length === 0 ? (
                    <Card padding="sm">
                      <p className="text-sm text-ink-muted">
                        Bu hafta kategori kaydı yok.
                      </p>
                    </Card>
                  ) : (
                    <Card padding="md" className="space-y-4">
                      {stats.totalExerciseItems > 0 && (
                        <div
                          aria-hidden="true"
                          className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-ivory-200/80"
                        >
                          {stats.categoryDistribution.map((item, idx) => {
                            const share = Math.max(
                              4,
                              Math.round(
                                (item.exerciseItemCount /
                                  stats.totalExerciseItems) *
                                  100,
                              ),
                            );
                            const swatchClass =
                              CATEGORY_SWATCH_CLASSES[
                                idx % CATEGORY_SWATCH_CLASSES.length
                              ];

                            return (
                              <div
                                key={item.categoryName}
                                className={[
                                  'h-full first:rounded-l-full last:rounded-r-full transition-all duration-ui ease-out',
                                  swatchClass,
                                ].join(' ')}
                                style={{ width: `${share}%` }}
                              />
                            );
                          })}
                        </div>
                      )}

                      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {stats.categoryDistribution.map((item, idx) => {
                          const swatchClass =
                            CATEGORY_SWATCH_CLASSES[
                              idx % CATEGORY_SWATCH_CLASSES.length
                            ];

                          return (
                            <li
                              key={item.categoryName}
                              className="flex items-center justify-between gap-2 rounded-xl border border-sage-100 bg-ivory-50/75 px-3.5 py-2.5 text-sm"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  className={[
                                    'h-2.5 w-2.5 shrink-0 rounded-full',
                                    swatchClass,
                                  ].join(' ')}
                                />
                                <span className="truncate font-medium text-ink">
                                  {item.categoryName}
                                </span>
                              </span>
                              <span className="shrink-0 text-xs tabular-nums text-ink-muted">
                                {item.activityCount} aktivite ·{' '}
                                {item.exerciseItemCount} egzersiz
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </Card>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </div>
    </PageContainer>
  );
}
