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
import { useNavigation } from '@/app/useNavigation';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Button,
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

export function DashboardPage() {
  const { navigate } = useNavigation();
  const weekRange = useMemo(() => getCurrentWeekRange(), []);
  const today = getTodayIsoDate();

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
      description="Programlar, haftalık takvim ve son kayıtlar."
      actions={
        <>
          <Button variant="primary" onClick={() => navigate('/programs/new')}>
            Program Oluştur
          </Button>
          <Button
            variant="secondary"
            onClick={() => navigate('/activities/new')}
          >
            Aktivite Kaydet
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
                  <div className="flex flex-wrap items-center justify-center gap-2">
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
                {/* Özet Kartları */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Kayıtlı Programlar
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-900">
                      {programs.length}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Bu Hafta Aktivite
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-900">
                      {stats?.totalActivities ?? 0}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Bu Hafta Egzersiz
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-900">
                      {stats?.totalExerciseItems ?? 0}
                    </p>
                  </div>
                </div>

                {/* Haftalık Takvim */}
                <section
                  aria-label="Haftalık takvim"
                  className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900">
                      Haftalık Takvim
                    </h2>
                    <Button
                      variant="ghost"
                      onClick={() => navigate('/calendar')}
                      className="text-brand-700"
                    >
                      Takvime Git
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                    {weekRange.days.map((day) => {
                      const dayPlans = plansByDate.get(day.iso) ?? [];
                      const isToday = day.iso === today;

                      return (
                        <div
                          key={day.iso}
                          className={[
                            'flex min-h-[88px] flex-col gap-1.5 rounded-lg border p-2.5',
                            isToday
                              ? 'border-brand-600 bg-brand-50/40'
                              : 'border-slate-200 bg-slate-50/60',
                          ].join(' ')}
                        >
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                            <span>{day.shortLabel}</span>
                            <span>{day.dayNumber}</span>
                          </div>

                          {dayPlans.length === 0 ? (
                            <span className="text-xs text-slate-400">—</span>
                          ) : (
                            <ul className="space-y-1">
                              {dayPlans.map((plan) => (
                                <li
                                  key={plan.id}
                                  className="space-y-0.5 rounded bg-white p-1.5 text-xs shadow-sm"
                                >
                                  <p className="truncate font-medium text-slate-900">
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

                {/* Programlar ve Son Aktiviteler */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <section
                    aria-label="Kayıtlı programlar"
                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-semibold text-slate-900">
                        Kayıtlı Programlar
                      </h2>
                      <Button
                        variant="ghost"
                        onClick={() => navigate('/programs')}
                        className="text-brand-700"
                      >
                        Tümünü Gör
                      </Button>
                    </div>

                    {programs.length === 0 ? (
                      <p className="text-sm text-slate-600">
                        Henüz kayıtlı program yok.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {programs.slice(0, 5).map((program) => (
                          <li
                            key={program.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
                          >
                            <span className="truncate text-sm font-medium text-slate-900">
                              {program.name}
                            </span>
                            <StatusBadge
                              variant="neutral"
                              label={`${program.exercises.length} egzersiz`}
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section
                    aria-label="Son aktiviteler"
                    className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-semibold text-slate-900">
                        Son Aktiviteler
                      </h2>
                      <Button
                        variant="ghost"
                        onClick={() => navigate('/history')}
                        className="text-brand-700"
                      >
                        Geçmişe Git
                      </Button>
                    </div>

                    {recentActivities.length === 0 ? (
                      <p className="text-sm text-slate-600">
                        Henüz aktivite kaydı yok.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {recentActivities.map((activity) => (
                          <li
                            key={activity.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900">
                                {activity.titleSnapshot}
                              </p>
                              <p className="text-xs text-slate-500">
                                {formatDisplayDate(activity.activityDate)}
                              </p>
                            </div>
                            <StatusBadge
                              variant="neutral"
                              label={`${activity.items.length} egzersiz`}
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>

                {/* Kategori Dağılımı */}
                <section
                  aria-label="Kategori dağılımı"
                  className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900">
                      Kategori Dağılımı
                    </h2>
                    <Button
                      variant="ghost"
                      onClick={() => navigate('/stats')}
                      className="text-brand-700"
                    >
                      İstatistikler
                    </Button>
                  </div>

                  {!stats || stats.categoryDistribution.length === 0 ? (
                    <p className="text-sm text-slate-600">
                      Bu hafta kategori kaydı yok.
                    </p>
                  ) : (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {stats.categoryDistribution.map((item) => (
                        <li
                          key={item.categoryName}
                          className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                        >
                          <span className="font-medium text-slate-900">
                            {item.categoryName}
                          </span>
                          <span className="text-xs text-slate-600">
                            {item.activityCount} aktivite ·{' '}
                            {item.exerciseItemCount} egzersiz
                          </span>
                        </li>
                      ))}
                    </ul>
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
