import { useCallback, useEffect, useState } from 'react';
import {
  deleteActivity,
  getActivities,
  getActivityById,
} from '@/api/activitiesApi';
import { ApiError } from '@/api/client';
import type { ActivityDto } from '@/api/types';
import { useNavigation } from '@/app/useNavigation';
import { DateRangeFilter } from '@/components/domain/DateRangeFilter';
import { NavRouteIcon } from '@/components/layout/NavIcons';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingState,
  StatusBadge,
  SuccessBanner,
} from '@/components/ui';
import { formatDisplayDate } from '@/utils/date';

function getUniqueCategories(activity: ActivityDto): string | null {
  const unique = Array.from(
    new Set(
      activity.items
        .map((item) => item.categorySnapshot.trim())
        .filter(Boolean),
    ),
  );
  return unique.length > 0 ? unique.join(', ') : null;
}

export function HistoryPage() {
  const { navigate } = useNavigation();

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [activities, setActivities] = useState<ActivityDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detailById, setDetailById] = useState<Record<string, ActivityDto>>({});
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ActivityDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isDateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);
  const hasActiveFilter = Boolean(fromDate || toDate);

  useEffect(() => {
    if (isDateRangeInvalid) {
      setIsLoading(false);
      return;
    }

    let isCancelled = false;

    const loadActivities = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await getActivities({
          from: fromDate || undefined,
          to: toDate || undefined,
        });
        if (!isCancelled) {
          const sorted = [...data].sort((a, b) =>
            b.activityDate.localeCompare(a.activityDate),
          );
          setActivities(sorted);
        }
      } catch (error) {
        if (!isCancelled) {
          setLoadError(
            error instanceof ApiError
              ? error.detail
              : 'Aktiviteler yüklenemedi.',
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadActivities();

    return () => {
      isCancelled = true;
    };
  }, [fromDate, toDate, isDateRangeInvalid, reloadKey]);

  const handleResetFilters = useCallback(() => {
    setFromDate('');
    setToDate('');
  }, []);

  const handleToggleDetails = async (activity: ActivityDto) => {
    if (expandedId === activity.id) {
      setExpandedId(null);
      setDetailError(null);
      return;
    }

    setExpandedId(activity.id);
    setDetailError(null);

    if (detailById[activity.id]) {
      return;
    }

    setLoadingDetailId(activity.id);
    try {
      const detail = await getActivityById(activity.id);
      setDetailById((prev) => ({ ...prev, [activity.id]: detail }));
    } catch (error) {
      setDetailError(
        error instanceof ApiError
          ? error.detail
          : 'Aktivite detayı yüklenemedi.',
      );
    } finally {
      setLoadingDetailId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setIsDeleting(true);
    setActionError(null);
    setSuccessMessage(null);

    const hadPlan = Boolean(deleteTarget.planId);
    const targetId = deleteTarget.id;

    try {
      await deleteActivity(targetId);
      setActivities((prev) => prev.filter((item) => item.id !== targetId));
      if (expandedId === targetId) {
        setExpandedId(null);
      }
      setDeleteTarget(null);
      setSuccessMessage(
        hadPlan
          ? 'Aktivite silindi. Bağlı takvim planı tekrar Planlı durumuna döndü.'
          : 'Aktivite silindi.',
      );
    } catch (error) {
      setDeleteTarget(null);
      setActionError(
        error instanceof ApiError ? error.detail : 'Aktivite silinemedi.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <PageContainer
      title="Aktivite Geçmişi"
      description="Geçmiş kayıtlarını incele, düzenle veya sil."
      actions={
        <Button variant="primary" onClick={() => navigate('/activities/new')}>
          <NavRouteIcon path="/activities/new" className="h-4 w-4" />
          <span>Aktivite Kaydet</span>
        </Button>
      }
    >
      <div className="space-y-4">
        {successMessage && (
          <SuccessBanner
            title="Tamamlandı"
            message={successMessage}
            onDismiss={() => setSuccessMessage(null)}
          />
        )}

        {actionError && (
          <ErrorBanner title="İşlem başarısız" message={actionError} />
        )}

        <DateRangeFilter
          fromDate={fromDate}
          toDate={toDate}
          onFromChange={setFromDate}
          onToChange={setToDate}
          onReset={handleResetFilters}
        />

        {isDateRangeInvalid ? null : isLoading ? (
          <LoadingState message="Geçmiş yükleniyor..." lines={3} />
        ) : loadError ? (
          <ErrorBanner
            title="Geçmiş yüklenemedi"
            message={loadError}
            onRetry={() => setReloadKey((prev) => prev + 1)}
          />
        ) : activities.length === 0 ? (
          <EmptyState
            icon={<NavRouteIcon path="/history" className="h-5 w-5" />}
            title="Aktivite bulunamadı"
            description={
              hasActiveFilter
                ? 'Seçili aralıkta kayıt yok.'
                : 'Henüz kayıtlı aktivite yok.'
            }
            action={
              hasActiveFilter ? (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Filtreleri Temizle
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => navigate('/activities/new')}
                >
                  Aktivite Kaydet
                </Button>
              )
            }
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <ul
              aria-label="Aktivite geçmişi"
              className="divide-y divide-sage-100"
            >
              {activities.map((activity) => {
                const isExpanded = expandedId === activity.id;
                const detailed = detailById[activity.id] ?? activity;
                const sortedItems = [...detailed.items].sort(
                  (a, b) => a.sortOrder - b.sortOrder,
                );
                const categorySummary = getUniqueCategories(detailed);

                return (
                  <li
                    key={activity.id}
                    className="px-4 py-3.5 transition-colors duration-ui ease-out hover:bg-ivory-50/55 sm:px-5"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-sm font-semibold tracking-tight text-ink sm:text-base">
                            {activity.titleSnapshot}
                          </h2>
                          <StatusBadge
                            variant="neutral"
                            label={`${activity.items.length} egzersiz`}
                          />
                          {activity.planId && (
                            <StatusBadge variant="planned" label="Planlı" />
                          )}
                        </div>
                        <p className="truncate text-xs text-ink-muted">
                          <span className="tabular-nums">
                            {formatDisplayDate(activity.activityDate)}
                          </span>
                          {categorySummary && (
                            <>
                              {' · '}
                              <span>{categorySummary}</span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <Button
                          variant="secondary"
                          onClick={() => void handleToggleDetails(activity)}
                        >
                          {isExpanded ? 'Gizle' : 'Detay'}
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() =>
                            navigate(
                              `/activities/${encodeURIComponent(activity.id)}/edit`,
                            )
                          }
                          className="border-brand-600/45 bg-brand-50/75 text-brand-700 hover:border-brand-600 hover:bg-brand-50"
                        >
                          Düzenle
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setActionError(null);
                            setDeleteTarget(activity);
                          }}
                          className="text-ink-muted hover:bg-red-50 hover:text-red-800"
                        >
                          Sil
                        </Button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-3.5 space-y-2.5 rounded-xl border border-sage-100 bg-ivory-50/75 p-3.5">
                        {loadingDetailId === activity.id ? (
                          <LoadingState
                            message="Detay yükleniyor..."
                            lines={2}
                          />
                        ) : detailError ? (
                          <ErrorBanner
                            title="Detay alınamadı"
                            message={detailError}
                          />
                        ) : (
                          <>
                            {detailed.notes && (
                              <p className="text-sm text-ink-muted">
                                <span className="font-medium text-ink">
                                  Not:{' '}
                                </span>
                                {detailed.notes}
                              </p>
                            )}

                            <ol className="divide-y divide-sage-100 overflow-hidden rounded-xl border border-sage-100 bg-surface text-sm">
                              {sortedItems.map((item, idx) => (
                                <li
                                  key={item.id}
                                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                                >
                                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ivory-100 text-[11px] font-semibold tabular-nums text-brand-700">
                                      {idx + 1}.
                                    </span>
                                    <span className="font-medium text-ink">
                                      {item.exerciseNameSnapshot}
                                    </span>
                                    <span className="text-xs text-ink-muted">
                                      {item.categorySnapshot}
                                    </span>
                                  </div>
                                  {(item.sets !== null ||
                                    item.repetitions !== null) && (
                                    <span className="shrink-0 text-xs font-medium tabular-nums text-brand-700">
                                      {item.sets !== null
                                        ? `${item.sets} set`
                                        : ''}
                                      {item.sets !== null &&
                                      item.repetitions !== null
                                        ? ' · '
                                        : ''}
                                      {item.repetitions !== null
                                        ? `${item.repetitions} tekrar`
                                        : ''}
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ol>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Aktiviteyi Sil"
        message={
          deleteTarget?.planId
            ? 'Bu aktivite silinecek. Bağlı takvim planı tekrar Planlı durumuna dönebilir.'
            : 'Bu aktivite kaydı silinecek.'
        }
        confirmLabel="Sil"
        cancelLabel="İptal"
        confirmVariant="danger"
        isLoading={isDeleting}
        loadingText="Siliniyor..."
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
          }
        }}
      />
    </PageContainer>
  );
}
