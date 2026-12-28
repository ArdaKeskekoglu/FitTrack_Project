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
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingState,
  StatusBadge,
  SuccessBanner,
} from '@/components/ui';
import { formatDisplayDate } from '@/utils/date';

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
          Aktivite Kaydet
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
            title="Aktivite bulunamadı"
            description={
              hasActiveFilter
                ? 'Seçili tarih aralığında kayıt yok.'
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
          <ul aria-label="Aktivite geçmişi" className="space-y-4">
            {activities.map((activity) => {
              const isExpanded = expandedId === activity.id;
              const detailed = detailById[activity.id] ?? activity;
              const sortedItems = [...detailed.items].sort(
                (a, b) => a.sortOrder - b.sortOrder,
              );

              return (
                <li
                  key={activity.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900">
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
                      <p className="text-xs text-slate-500">
                        {formatDisplayDate(activity.activityDate)} (
                        {activity.activityDate})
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
                      >
                        Düzenle
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => {
                          setActionError(null);
                          setDeleteTarget(activity);
                        }}
                      >
                        Sil
                      </Button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                      {loadingDetailId === activity.id ? (
                        <LoadingState message="Detay yükleniyor..." lines={2} />
                      ) : detailError ? (
                        <ErrorBanner
                          title="Detay alınamadı"
                          message={detailError}
                        />
                      ) : (
                        <>
                          {detailed.notes && (
                            <p className="text-sm text-slate-700">
                              <span className="font-medium text-slate-900">
                                Not:{' '}
                              </span>
                              {detailed.notes}
                            </p>
                          )}

                          <ol className="space-y-1.5 text-sm text-slate-700">
                            {sortedItems.map((item, idx) => (
                              <li
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-semibold text-slate-500">
                                    {idx + 1}.
                                  </span>
                                  <span className="font-medium text-slate-900">
                                    {item.exerciseNameSnapshot}
                                  </span>
                                  <StatusBadge
                                    variant="neutral"
                                    label={item.categorySnapshot}
                                  />
                                </div>
                                {(item.sets !== null ||
                                  item.repetitions !== null) && (
                                  <span className="text-xs text-slate-600">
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
