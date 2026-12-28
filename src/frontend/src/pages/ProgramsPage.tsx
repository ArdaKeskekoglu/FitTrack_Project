import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { ApiError } from '@/api/client';
import { archiveProgram, getPrograms } from '@/api/programsApi';
import type { ProgramDetailDto } from '@/api/types';
import { useNavigation } from '@/app/useNavigation';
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
          Program Oluştur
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
              className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 sm:flex-row sm:items-center sm:justify-between"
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
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-900 hover:bg-red-100"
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
          <ul className="space-y-4">
            {programs.map((program) => {
              const sortedExercises = [...program.exercises].sort(
                (a, b) => a.sortOrder - b.sortOrder,
              );

              return (
                <li
                  key={program.id}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-900">
                          {program.name}
                        </h2>
                        <StatusBadge
                          variant="neutral"
                          label={`${sortedExercises.length} egzersiz`}
                        />
                      </div>

                      <ol
                        aria-label={`${program.name} egzersizleri`}
                        className="space-y-1.5 text-sm text-slate-700"
                      >
                        {sortedExercises.map((exercise, index) => (
                          <li
                            key={exercise.exerciseId}
                            className="flex flex-wrap items-center gap-2"
                          >
                            <span className="w-5 text-xs font-semibold text-slate-500">
                              {index + 1}.
                            </span>
                            <span>{exercise.name}</span>
                            <StatusBadge
                              variant="neutral"
                              label={exercise.categoryName}
                            />
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      <Button
                        variant="secondary"
                        onClick={() =>
                          navigate(
                            `/programs/${encodeURIComponent(program.id)}/edit`,
                          )
                        }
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
                        Takvime Ekle
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => {
                          setActionError(null);
                          setArchiveTarget(program);
                        }}
                      >
                        Arşivle
                      </Button>
                    </div>
                  </div>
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
