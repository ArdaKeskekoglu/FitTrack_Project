import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { getCategories, getExercises } from '@/api/exercisesApi';
import {
  createProgram,
  getProgramById,
  updateProgram,
} from '@/api/programsApi';
import type { CategoryDto, ExerciseDto } from '@/api/types';
import { useNavigation } from '@/app/useNavigation';
import { ExerciseBrowser } from '@/components/domain/ExerciseBrowser';
import type { FieldErrors } from '@/components/form/validation';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Button,
  ErrorBanner,
  FormField,
  LoadingState,
  StatusBadge,
} from '@/components/ui';

type ProgramFormField = 'name' | 'exerciseIds';

interface SelectedExercise {
  id: string;
  name: string;
  categoryName: string;
}

export interface ProgramFormPageProps {
  mode: 'create' | 'edit';
  programId?: string;
}

const MAX_PROGRAM_NAME_LENGTH = 100;

export function ProgramFormPage({ mode, programId }: ProgramFormPageProps) {
  const { navigate } = useNavigation();
  const isEditMode = mode === 'edit';

  const [name, setName] = useState('');
  const [selectedExercises, setSelectedExercises] = useState<
    SelectedExercise[]
  >([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<ProgramFormField>>(
    {},
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isLoadingProgram, setIsLoadingProgram] = useState(isEditMode);
  const [programLoadError, setProgramLoadError] = useState<{
    status: number;
    message: string;
  } | null>(null);
  const [programReloadKey, setProgramReloadKey] = useState(0);

  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [exercises, setExercises] = useState<ExerciseDto[]>([]);
  const [isLoadingExercises, setIsLoadingExercises] = useState(true);
  const [exercisesError, setExercisesError] = useState<string | null>(null);
  const [exercisesReloadKey, setExercisesReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );

  useEffect(() => {
    if (!isEditMode || !programId) {
      setIsLoadingProgram(false);
      setProgramLoadError(null);
      return;
    }

    let isCancelled = false;

    const loadProgram = async () => {
      setIsLoadingProgram(true);
      setProgramLoadError(null);
      try {
        const detail = await getProgramById(programId);
        if (!isCancelled) {
          setName(detail.name);
          const sorted = [...detail.exercises].sort(
            (a, b) => a.sortOrder - b.sortOrder,
          );
          setSelectedExercises(
            sorted.map((item) => ({
              id: item.exerciseId,
              name: item.name,
              categoryName: item.categoryName,
            })),
          );
        }
      } catch (error) {
        if (!isCancelled) {
          if (error instanceof ApiError) {
            setProgramLoadError({
              status: error.status,
              message:
                error.status === 404
                  ? error.detail || 'Program bulunamadı.'
                  : error.detail,
            });
          } else {
            setProgramLoadError({
              status: 0,
              message: 'Program yüklenemedi.',
            });
          }
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingProgram(false);
        }
      }
    };

    void loadProgram();

    return () => {
      isCancelled = true;
    };
  }, [isEditMode, programId, programReloadKey]);

  useEffect(() => {
    let isCancelled = false;

    const loadCategories = async () => {
      try {
        const data = await getCategories();
        if (!isCancelled) {
          setCategories(data);
        }
      } catch {
        // Kategori yüklenemese bile egzersiz listesi çalışmaya devam eder
      }
    };

    void loadCategories();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadExercises = async () => {
      setIsLoadingExercises(true);
      setExercisesError(null);
      try {
        const data = await getExercises({
          search,
          categoryId: selectedCategoryId,
        });
        if (!isCancelled) {
          setExercises(data);
        }
      } catch (error) {
        if (!isCancelled) {
          setExercisesError(
            error instanceof ApiError
              ? error.detail
              : 'Egzersizler yüklenemedi.',
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingExercises(false);
        }
      }
    };

    void loadExercises();

    return () => {
      isCancelled = true;
    };
  }, [search, selectedCategoryId, exercisesReloadKey]);

  const selectedIds = useMemo(
    () => new Set(selectedExercises.map((item) => item.id)),
    [selectedExercises],
  );

  const handleAddExercise = useCallback((exercise: ExerciseDto) => {
    setSelectedExercises((prev) => {
      if (prev.some((item) => item.id === exercise.id)) {
        return prev;
      }
      return [
        ...prev,
        {
          id: exercise.id,
          name: exercise.name,
          categoryName: exercise.categoryName,
        },
      ];
    });
    setFieldErrors((prev) => ({ ...prev, exerciseIds: undefined }));
  }, []);

  const handleRemoveExercise = useCallback((exerciseId: string) => {
    setSelectedExercises((prev) =>
      prev.filter((item) => item.id !== exerciseId),
    );
  }, []);

  const handleMoveExercise = useCallback((index: number, direction: -1 | 1) => {
    setSelectedExercises((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearch('');
    setSelectedCategoryId(null);
  }, []);

  const validate = (): FieldErrors<ProgramFormField> => {
    const errors: FieldErrors<ProgramFormField> = {};
    const trimmedName = name.trim();

    if (trimmedName.length === 0) {
      errors.name = 'Program adı zorunludur.';
    } else if (trimmedName.length > MAX_PROGRAM_NAME_LENGTH) {
      errors.name = 'Program adı en fazla 100 karakter olabilir.';
    }

    if (selectedExercises.length === 0) {
      errors.exerciseIds = 'En az bir egzersiz seçin.';
    }

    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError(null);
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    const payload = {
      name: name.trim(),
      exerciseIds: selectedExercises.map((item) => item.id),
    };

    try {
      if (isEditMode && programId) {
        await updateProgram(programId, payload);
      } else {
        await createProgram(payload);
      }
      navigate('/programs');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 400 && Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors({
            name: error.fieldErrors.name,
            exerciseIds: error.fieldErrors.exerciseIds,
          });
        }
        setSubmitError(error.detail);
      } else {
        setSubmitError('Program kaydedilemedi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const pageTitle = isEditMode ? 'Program Düzenle' : 'Program Oluştur';
  const pageDescription = isEditMode
    ? 'Program adını ve egzersiz sırasını güncelle.'
    : 'Ad belirle, egzersiz seç ve sırala.';

  if (isLoadingProgram) {
    return (
      <PageContainer title={pageTitle} description={pageDescription}>
        <LoadingState message="Program yükleniyor..." lines={3} />
      </PageContainer>
    );
  }

  if (programLoadError) {
    return (
      <PageContainer
        title={pageTitle}
        description={pageDescription}
        actions={
          <Button variant="secondary" onClick={() => navigate('/programs')}>
            Programlara Dön
          </Button>
        }
      >
        <ErrorBanner
          title={
            programLoadError.status === 404
              ? 'Program bulunamadı'
              : 'Program yüklenemedi'
          }
          message={programLoadError.message}
          onRetry={
            programLoadError.status === 404
              ? undefined
              : () => setProgramReloadKey((prev) => prev + 1)
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title={pageTitle}
      description={pageDescription}
      actions={
        <Button variant="secondary" onClick={() => navigate('/programs')}>
          Vazgeç
        </Button>
      }
    >
      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="space-y-6"
      >
        {submitError && (
          <ErrorBanner title="Kaydedilemedi" message={submitError} />
        )}

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Sol/Üst: Program Adı ve Seçilen Egzersizler */}
          <div className="lg:sticky lg:top-20 lg:col-span-5">
            <div className="ft-surface-accent space-y-5 p-5">
              <FormField
                label="Program Adı"
                required
                hint="1–100 karakter"
                error={fieldErrors.name}
                inputProps={{
                  name: 'name',
                  type: 'text',
                  value: name,
                  onChange: (event) => {
                    setName(event.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  },
                  placeholder: 'Örn. Üst Vücut',
                  disabled: isSubmitting,
                }}
              />

              <div className="space-y-3 border-t border-sage-100 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="ft-card-title">Seçilen Egzersizler</h2>
                  <StatusBadge
                    variant="neutral"
                    label={`${selectedExercises.length} egzersiz`}
                  />
                </div>

                {fieldErrors.exerciseIds && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {fieldErrors.exerciseIds}
                  </p>
                )}

                {selectedExercises.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-sage-200 bg-ivory-50/75 px-4 py-6 text-center text-sm text-ink-muted">
                    Kütüphaneden egzersiz ekleyin.
                  </div>
                ) : (
                  <ol
                    aria-label="Seçilen egzersizler"
                    className="divide-y divide-sage-100 overflow-hidden rounded-xl border border-sage-100 bg-ivory-50/45"
                  >
                    {selectedExercises.map((exercise, index) => (
                      <li
                        key={exercise.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 transition-colors duration-ui ease-out hover:bg-surface/80"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold tabular-nums text-brand-700 ring-1 ring-sage-200">
                            {index + 1}.
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-ink">
                              {exercise.name}
                            </p>
                            <p className="truncate text-xs text-ink-muted">
                              {exercise.categoryName}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            variant="ghost"
                            disabled={index === 0 || isSubmitting}
                            aria-label={`${exercise.name} yukarı taşı`}
                            onClick={() => handleMoveExercise(index, -1)}
                            className="px-2 text-xs text-ink-muted"
                          >
                            Yukarı
                          </Button>
                          <Button
                            variant="ghost"
                            disabled={
                              index === selectedExercises.length - 1 ||
                              isSubmitting
                            }
                            aria-label={`${exercise.name} aşağı taşı`}
                            onClick={() => handleMoveExercise(index, 1)}
                            className="px-2 text-xs text-ink-muted"
                          >
                            Aşağı
                          </Button>
                          <Button
                            variant="ghost"
                            disabled={isSubmitting}
                            aria-label={`${exercise.name} kaldır`}
                            onClick={() => handleRemoveExercise(exercise.id)}
                            className="px-2 text-xs text-red-700 hover:bg-red-50 hover:text-red-800"
                          >
                            Kaldır
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    isLoading={isSubmitting}
                    loadingText="Kaydediliyor..."
                  >
                    Kaydet
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Sağ/Alt: Egzersiz Kütüphanesi (Tekrar Kullanılan ExerciseBrowser) */}
          <div className="min-w-0 space-y-3 lg:col-span-7 lg:border-l lg:border-sage-100 lg:pl-6">
            <h2 className="ft-section-title">Egzersiz Seç</h2>
            <ExerciseBrowser
              categories={categories}
              exercises={exercises}
              search={search}
              selectedCategoryId={selectedCategoryId}
              onSearchChange={setSearch}
              onCategoryChange={setSelectedCategoryId}
              onResetFilters={handleResetFilters}
              isLoading={isLoadingExercises}
              error={exercisesError}
              onRetry={() => setExercisesReloadKey((prev) => prev + 1)}
              renderItemAction={(exercise) => {
                const isSelected = selectedIds.has(exercise.id);
                return (
                  <Button
                    variant={isSelected ? 'secondary' : 'primary'}
                    disabled={isSelected || isSubmitting}
                    aria-label={
                      isSelected
                        ? `${exercise.name} eklendi`
                        : `${exercise.name} ekle`
                    }
                    onClick={() => handleAddExercise(exercise)}
                    className="w-full sm:w-auto"
                  >
                    {isSelected ? 'Eklendi' : 'Ekle'}
                  </Button>
                );
              }}
            />
          </div>
        </div>
      </form>
    </PageContainer>
  );
}
