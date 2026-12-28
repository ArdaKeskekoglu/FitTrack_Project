import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError } from '@/api/client';
import { cancelPlan, getPlans } from '@/api/plansApi';
import { getPrograms } from '@/api/programsApi';
import type { PlanDto, PlanStatus, ProgramDetailDto } from '@/api/types';
import { getSearchParams } from '@/app/routes';
import { useNavigation } from '@/app/useNavigation';
import { CreatePlanModal } from '@/components/domain/CreatePlanModal';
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
  type StatusBadgeVariant,
} from '@/components/ui';
import { formatDisplayDate } from '@/utils/date';

const STATUS_VARIANT_MAP: Record<PlanStatus, StatusBadgeVariant> = {
  Planned: 'planned',
  Completed: 'completed',
  Cancelled: 'cancelled',
};

export function CalendarPage() {
  const { currentPath, navigate } = useNavigation();

  const initialProgramId = useMemo(
    () => getSearchParams(currentPath).get('programId'),
    [currentPath],
  );

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [plans, setPlans] = useState<PlanDto[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [plansReloadKey, setPlansReloadKey] = useState(0);

  const [programs, setPrograms] = useState<ProgramDetailDto[]>([]);
  const [isLoadingPrograms, setIsLoadingPrograms] = useState(true);

  const [isPlanModalOpen, setIsPlanModalOpen] = useState(
    Boolean(initialProgramId),
  );
  const [cancelTarget, setCancelTarget] = useState<PlanDto | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isDateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);
  const hasActiveFilter = Boolean(fromDate || toDate);

  useEffect(() => {
    let isCancelled = false;

    const loadPrograms = async () => {
      setIsLoadingPrograms(true);
      try {
        const data = await getPrograms();
        if (!isCancelled) {
          setPrograms(data);
        }
      } catch {
        // Plan listesi program yüklemesinden bağımsız çalışır
      } finally {
        if (!isCancelled) {
          setIsLoadingPrograms(false);
        }
      }
    };

    void loadPrograms();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isDateRangeInvalid) {
      setIsLoadingPlans(false);
      return;
    }

    let isCancelled = false;

    const loadPlans = async () => {
      setIsLoadingPlans(true);
      setPlansError(null);
      try {
        const data = await getPlans({
          from: fromDate || undefined,
          to: toDate || undefined,
        });
        if (!isCancelled) {
          setPlans(data);
        }
      } catch (error) {
        if (!isCancelled) {
          setPlansError(
            error instanceof ApiError ? error.detail : 'Planlar yüklenemedi.',
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingPlans(false);
        }
      }
    };

    void loadPlans();

    return () => {
      isCancelled = true;
    };
  }, [fromDate, toDate, isDateRangeInvalid, plansReloadKey]);

  const groupedPlans = useMemo(() => {
    const groups = new Map<string, PlanDto[]>();
    const sorted = [...plans].sort((a, b) =>
      a.plannedDate.localeCompare(b.plannedDate),
    );
    for (const plan of sorted) {
      const existing = groups.get(plan.plannedDate) ?? [];
      existing.push(plan);
      groups.set(plan.plannedDate, existing);
    }
    return Array.from(groups.entries());
  }, [plans]);

  const handlePlanCreated = useCallback((created: PlanDto) => {
    setSuccessMessage(`"${created.programName}" planlandı.`);
    setActionError(null);
    setPlansReloadKey((prev) => prev + 1);
  }, []);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) {
      return;
    }

    setIsCancelling(true);
    setActionError(null);
    setSuccessMessage(null);

    try {
      const updated = await cancelPlan(cancelTarget.id);
      setPlans((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSuccessMessage('Plan iptal edildi.');
      setCancelTarget(null);
    } catch (error) {
      setCancelTarget(null);
      setActionError(
        error instanceof ApiError ? error.detail : 'Plan iptal edilemedi.',
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const handleResetFilters = useCallback(() => {
    setFromDate('');
    setToDate('');
  }, []);

  return (
    <PageContainer
      title="Takvim ve Planlar"
      description="Programlarını tarihlere planla."
      actions={
        <Button
          variant="primary"
          onClick={() => {
            setActionError(null);
            setIsPlanModalOpen(true);
          }}
        >
          <NavRouteIcon path="/programs/new" className="h-4 w-4" />
          <span>Plan Ekle</span>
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

        {/* Standart Kompakt Tarih Filtresi */}
        <DateRangeFilter
          fromDate={fromDate}
          toDate={toDate}
          onFromChange={setFromDate}
          onToChange={setToDate}
          onReset={handleResetFilters}
        />

        {/* Liste / Yüklenme / Hata / Boş */}
        {isDateRangeInvalid ? null : isLoadingPlans ? (
          <LoadingState message="Planlar yükleniyor..." lines={3} />
        ) : plansError ? (
          <ErrorBanner
            title="Planlar yüklenemedi"
            message={plansError}
            onRetry={() => setPlansReloadKey((prev) => prev + 1)}
          />
        ) : groupedPlans.length === 0 ? (
          <EmptyState
            icon={<NavRouteIcon path="/calendar" className="h-5 w-5" />}
            title="Plan bulunamadı"
            description={
              hasActiveFilter
                ? 'Seçili aralıkta plan yok.'
                : 'Henüz planlanmış program yok.'
            }
            action={
              hasActiveFilter ? (
                <Button variant="secondary" onClick={handleResetFilters}>
                  Filtreleri Temizle
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => setIsPlanModalOpen(true)}
                >
                  Plan Ekle
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {groupedPlans.map(([date, datePlans]) => (
              <section key={date} aria-label={date} className="space-y-2">
                <div className="flex items-center gap-2 px-0.5">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-brand-600"
                  />
                  <h2 className="text-sm font-semibold tracking-tight tabular-nums text-ink">
                    {formatDisplayDate(date)}
                  </h2>
                </div>

                <Card padding="none" className="overflow-hidden">
                  <ul className="divide-y divide-sage-100">
                    {datePlans.map((plan) => {
                      const isPlanned = plan.status === 'Planned';

                      return (
                        <li
                          key={plan.id}
                          className="flex flex-col gap-3 px-4 py-3.5 transition-colors duration-ui ease-out hover:bg-ivory-50/70 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="truncate text-sm font-semibold text-ink sm:text-base">
                                {plan.programName}
                              </span>
                              <StatusBadge
                                variant={STATUS_VARIANT_MAP[plan.status]}
                              />
                            </div>
                            <p className="text-xs tabular-nums text-ink-muted">
                              {formatDisplayDate(plan.plannedDate)}
                            </p>
                          </div>

                          {isPlanned && (
                            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                              <Button
                                variant="primary"
                                onClick={() =>
                                  navigate(
                                    `/activities/new?planId=${encodeURIComponent(plan.id)}`,
                                  )
                                }
                              >
                                Aktivite Kaydet
                              </Button>
                              <Button
                                variant="ghost"
                                onClick={() => {
                                  setActionError(null);
                                  setCancelTarget(plan);
                                }}
                                className="text-ink-muted hover:bg-red-50 hover:text-red-800"
                              >
                                İptal Et
                              </Button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              </section>
            ))}
          </div>
        )}
      </div>

      <CreatePlanModal
        isOpen={isPlanModalOpen}
        programs={programs}
        isLoadingPrograms={isLoadingPrograms}
        defaultProgramId={initialProgramId}
        onClose={() => setIsPlanModalOpen(false)}
        onCreated={handlePlanCreated}
        onCreateProgram={() => {
          setIsPlanModalOpen(false);
          navigate('/programs/new');
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Planı İptal Et"
        message="Bu plan iptal edilecek."
        confirmLabel="İptal Et"
        cancelLabel="Vazgeç"
        confirmVariant="danger"
        isLoading={isCancelling}
        loadingText="İptal ediliyor..."
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => {
          if (!isCancelling) {
            setCancelTarget(null);
          }
        }}
      />
    </PageContainer>
  );
}
