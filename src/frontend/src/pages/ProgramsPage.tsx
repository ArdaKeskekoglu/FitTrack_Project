import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { ApiError } from '@/api/client';
import { archiveProgram, getPrograms } from '@/api/programsApi';
import type { ProgramDetailDto } from '@/api/types';
import { useNavigation } from '@/app/useNavigation';
import { NavRouteIcon } from '@/components/layout/NavIcons';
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

const ARCHIVE_CONFIRM_MESSAGE =
  'Program arşivlendiğinde aktif listenizden kaldırılır. Geçmiş aktiviteleriniz korunur.';
const ARCHIVE_CONFLICT_MESSAGE =
  'Önce bu programa bağlı gelecek planları iptal edin.';

export function ProgramsPage() {
  const { navigate } = useNavigation();

  const [programs, setPrograms] = useState<ProgramDetailDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [archiveTarget, setArchiveTarget] = useState<ProgramDetailDto | null>(
    null,
  );
  const [isArchiving, setIsArchiving] = useState(false);
  const [actionError, setActionError] = useState<{
    title: string;
    message: string;
    showCalendarLink?: boolean;
  } | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const loadPrograms = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const data = await getPrograms();
        if (!isCancelled) {
          setPrograms(data);
        }
      } catch (error) {
        if (!isCancelled) {
          setLoadError(
            error instanceof ApiError
              ? error.detail
              : 'Programlar yüklenemedi.',
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadPrograms();

    return () => {
      isCancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  const handleConfirmArchive = async () => {
    if (!archiveTarget) {
      return;
    }

    setIsArchiving(true);
    setActionError(null);
    setSuccessMessage(null);

    try {
      await archiveProgram(archiveTarget.id);
      setPrograms((prev) =>
        prev.filter((item) => item.id !== archiveTarget.id),
      );
      setSuccessMessage(`"${archiveTarget.name}" arşivlendi.`);
      setArchiveTarget(null);
    } catch (error) {
      setArchiveTarget(null);
      if (error instanceof ApiError) {
        if (error.status === 409) {
          setActionError({
            title: 'Arşivlenemedi',
            message: ARCHIVE_CONFLICT_MESSAGE,
            showCalendarLink: true,
          });
        } else if (error.status === 404) {
          setActionError({
            title: 'Program bulunamadı',
            message: error.detail || 'Program bulunamadı.',
          });
        } else {
          setActionError({
            title: error.title,
            message: error.detail,
          });
        }
      } else {
        setActionError({
          title: 'İşlem başarısız',
          message: 'Program arşivlenemedi.',
        });
      }
    } finally {
      setIsArchiving(false);
    }
  };

  const handleCalendarLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigate('/calendar');
  };

  return (
    <PageContainer
      title="Programlarım"
      description="Aktif antrenman programlarını yönet."
      actions={
        <Button variant="primary" onClick={() => navigate('/programs/new')}>
          <NavRouteIcon path="/programs/new" className="h-4 w-4" />
          <span>Program Oluştur</span>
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

        {actionError &&
          (actionError.showCalendarLink ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-2xl border border-red-200/90 bg-red-50/90 p-4 text-red-950 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold">{actionError.title}</p>
                <p className="mt-0.5 text-sm text-red-800">
                  {actionError.message}
                </p>
              </div>
              <a
                href="/calendar"
                onClick={handleCalendarLinkClick}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-red-300 bg-surface px-4 py-2 text-sm font-medium text-red-900 transition-colors duration-ui ease-out hover:bg-red-100/70 focus-visible:outline-none focus-visible:shadow-focus-emerald"
              >
                Takvime Git
              </a>
            </div>
          ) : (
            <ErrorBanner
              title={actionError.title}
              message={actionError.message}
            />
          ))}

        {isLoading ? (
          <LoadingState message="Programlar yükleniyor..." lines={3} />
        ) : loadError ? (
          <ErrorBanner
            title="Programlar yüklenemedi"
            message={loadError}
            onRetry={handleRetry}
          />
        ) : programs.length === 0 ? (
          <EmptyState
            title="Henüz program yok"
            description="İlk antrenman programını oluştur."
            action={
              <Button
                variant="primary"
                onClick={() => navigate('/programs/new')}
              >
                Program Oluştur
              </Button>
            }
          />
        ) : (
          <ul className="space-y-3.5">
            {programs.map((program) => {
              const sortedExercises = [...program.exercises].sort(
                (a, b) => a.sortOrder - b.sortOrder,
              );

              return (
                <li
                  key={program.id}
                  className="ft-surface-interactive p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                      <h2 className="truncate text-base font-semibold tracking-tight text-ink">
                        {program.name}
                      </h2>
                      <StatusBadge
                        variant="neutral"
                        label={`${sortedExercises.length} egzersiz`}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          navigate(
                            `/programs/${encodeURIComponent(program.id)}/edit`,
                          )
                        }
                        className="border-brand-600/45 bg-brand-50/75 text-brand-700 hover:border-brand-600 hover:bg-brand-50"
                      >
                        Düzenle
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          navigate(
                            `/calendar?programId=${encodeURIComponent(program.id)}`,
                          )
                        }
                      >
                        <NavRouteIcon
                          path="/calendar"
                          className="h-4 w-4 text-brand-600"
                        />
                        <span>Takvime Ekle</span>
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setActionError(null);
                          setArchiveTarget(program);
                        }}
                        className="text-ink-muted hover:bg-red-50 hover:text-red-800"
                      >
                        Arşivle
                      </Button>
                    </div>
                  </div>

                  <ol
                    aria-label={`${program.name} egzersizleri`}
                    className="mt-3.5 grid grid-cols-1 gap-2 border-t border-sage-100 pt-3 sm:grid-cols-2"
                  >
                    {sortedExercises.map((exercise, index) => (
                      <li
                        key={exercise.exerciseId}
                        className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-sage-100/90 bg-ivory-50/65 px-3 py-2 text-sm"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold tabular-nums text-brand-700 ring-1 ring-sage-200">
                            {index + 1}.
                          </span>
                          <span className="truncate font-medium text-ink">
                            {exercise.name}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-ink-muted">
                          {exercise.categoryName}
                        </span>
                      </li>
                    ))}
                  </ol>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        title="Programı Arşivle"
        message={ARCHIVE_CONFIRM_MESSAGE}
        confirmLabel="Arşivle"
        cancelLabel="İptal"
        confirmVariant="danger"
        isLoading={isArchiving}
        loadingText="Arşivleniyor..."
        onConfirm={() => void handleConfirmArchive()}
        onCancel={() => {
          if (!isArchiving) {
            setArchiveTarget(null);
          }
        }}
      />
    </PageContainer>
  );
}
