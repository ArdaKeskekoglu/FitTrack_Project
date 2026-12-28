import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import {
  createActivity,
  getActivityById,
  updateActivity,
} from '@/api/activitiesApi';
import { ApiError } from '@/api/client';
import { getCategories, getExercises } from '@/api/exercisesApi';
import { getPlans } from '@/api/plansApi';
import { getProgramById } from '@/api/programsApi';
import type {
  CategoryDto,
  ExerciseDto,
  PlanDto,
} from '@/api/types';
import { getSearchParams } from '@/app/routes';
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
  SuccessBanner,
} from '@/components/ui';
import {
  formatDisplayDate,
  getTodayIsoDate,
  isFutureIsoDate,
  isValidIsoDate,
} from '@/utils/date';
import { FORM_CONTROL_CLASSES } from '@/styles/tokens';

type ActivityFormField = 'activityDate' | 'title' | 'notes' | 'items';

interface DraftActivityItem {
  exerciseId: string;
  name: string;
  categoryName: string;
  sets: string;
  repetitions: string;
}

interface ItemFieldError {
  sets?: string;
  repetitions?: string;
}

const MAX_TITLE_LENGTH = 120;
const MAX_NOTES_LENGTH = 1000;
const POSITIVE_INT_PATTERN = /^[1-9]\d*$/;

function isValidOptionalPositiveInt(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) {
    return true;
  }
  return POSITIVE_INT_PATTERN.test(trimmed);
}

export interface ActivityLogPageProps {
  mode?: 'create' | 'edit';
  activityId?: string;
}

export function ActivityLogPage({
  mode = 'create',
  activityId,
}: ActivityLogPageProps) {
  const { currentPath, navigate } = useNavigation();
  const notesId = useId();
  const today = getTodayIsoDate();
  const isEditMode = mode === 'edit' && Boolean(activityId);

  const planIdParam = useMemo(
    () => (isEditMode ? null : getSearchParams(currentPath).get('planId')),
    [currentPath, isEditMode],
  );

  const [activePlan, setActivePlan] = useState<PlanDto | null>(null);
  const [isLoadingInitial, setIsLoadingInitial] = useState(
    Boolean(planIdParam || isEditMode),
  );
  const [initialBlockError, setInitialBlockError] = useState<{
    title: string;
    message: string;
  } | null>(null);

  const [activityDate, setActivityDate] = useState(today);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<DraftActivityItem[]>([]);

  const [fieldErrors, setFieldErrors] = useState<
    FieldErrors<ActivityFormField>
  >({});
  const [itemErrors, setItemErrors] = useState<Record<string, ItemFieldError>>(
    {},
  );
  const [submitError, setSubmitError] = useState<{
    title: string;
    message: string;
    isConflict?: boolean;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedTitle, setSavedTitle] = useState<string | null>(null);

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
    if (isEditMode && activityId) {
      let isCancelled = false;

      const loadExistingActivity = async () => {
        setIsLoadingInitial(true);
        setInitialBlockError(null);
        setSavedTitle(null);

        try {
          const detail = await getActivityById(activityId);
          if (!isCancelled) {
            setActivePlan(null);
            setActivityDate(detail.activityDate);
            setTitle(detail.titleSnapshot);
            setNotes(detail.notes);
            const sorted = [...detail.items].sort(
              (a, b) => a.sortOrder - b.sortOrder,
            );
            setItems(
              sorted.map((item) => ({
                exerciseId: item.exerciseId,
                name: item.exerciseNameSnapshot,
                categoryName: item.categorySnapshot,
                sets: item.sets !== null ? String(item.sets) : '',
                repetitions:
                  item.repetitions !== null ? String(item.repetitions) : '',
              })),
            );
          }
        } catch (error) {
          if (!isCancelled) {
            setInitialBlockError({
              title:
                error instanceof ApiError && error.status === 404
                  ? 'Aktivite bulunamadı'
                  : 'Aktivite yüklenemedi',
              message:
                error instanceof ApiError
                  ? error.detail
                  : 'Aktivite bilgileri alınamadı.',
            });
          }
        } finally {
          if (!isCancelled) {
            setIsLoadingInitial(false);
          }
        }
      };

      void loadExistingActivity();
      return () => {
        isCancelled = true;
      };
    }

    if (!planIdParam) {
      setActivePlan(null);
      setIsLoadingInitial(false);
      setInitialBlockError(null);
      setActivityDate(getTodayIsoDate());
      setTitle('');
      setNotes('');
      setItems([]);
      setSavedTitle(null);
      return;
    }

    let isCancelled = false;

    const loadPlannedContext = async () => {
      setIsLoadingInitial(true);
      setInitialBlockError(null);
      setSavedTitle(null);

      try {
        const plans = await getPlans();
        if (isCancelled) {
          return;
        }

        const matchedPlan = plans.find((plan) => plan.id === planIdParam);
        if (!matchedPlan) {
          setInitialBlockError({
            title: 'Plan bulunamadı',
            message: 'İstenen plan bulunamadı veya erişiminiz yok.',
          });
          return;
        }

        if (matchedPlan.status === 'Completed') {
          setInitialBlockError({
            title: 'Plan zaten tamamlandı',
            message: 'Aynı plan için ikinci aktivite kaydı oluşturulamaz.',
          });
          return;
        }

        if (matchedPlan.status === 'Cancelled') {
          setInitialBlockError({
            title: 'Plan iptal edildi',
            message: 'İptal edilmiş plan üzerinden aktivite kaydedilemez.',
          });
          return;
        }

        setActivePlan(matchedPlan);
        setTitle(matchedPlan.programName);
        const currentToday = getTodayIsoDate();
        setActivityDate(
          matchedPlan.plannedDate <= currentToday
            ? matchedPlan.plannedDate
            : currentToday,
        );

        try {
          const program = await getProgramById(matchedPlan.programId);
          if (!isCancelled) {
            const sorted = [...program.exercises].sort(
              (a, b) => a.sortOrder - b.sortOrder,
            );
            setItems(
              sorted.map((exercise) => ({
                exerciseId: exercise.exerciseId,
                name: exercise.name,
                categoryName: exercise.categoryName,
                sets: '',
                repetitions: '',
              })),
            );
          }
        } catch (programError) {
          if (!isCancelled && programError instanceof ApiError) {
            setSubmitError({
              title: programError.title,
              message: programError.detail,
            });
          }
        }
      } catch (error) {
        if (!isCancelled) {
          setInitialBlockError({
            title: error instanceof ApiError ? error.title : 'Plan yüklenemedi',
            message:
              error instanceof ApiError
                ? error.detail
                : 'Plan bilgileri alınamadı.',
          });
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingInitial(false);
        }
      }
    };

    void loadPlannedContext();

    return () => {
      isCancelled = true;
    };
  }, [isEditMode, activityId, planIdParam]);

  useEffect(() => {
    let isCancelled = false;

    const loadCategories = async () => {
      try {
        const data = await getCategories();
        if (!isCancelled) {
          setCategories(data);
        }
      } catch {
        // Kategori yüklenemese bile egzersiz listesi çalışır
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
    () => new Set(items.map((item) => item.exerciseId)),
    [items],
  );

  const handleAddExercise = useCallback((exercise: ExerciseDto) => {
    setItems((prev) => {
      if (prev.some((item) => item.exerciseId === exercise.id)) {
        return prev;
      }
      return [
        ...prev,
        {
          exerciseId: exercise.id,
          name: exercise.name,
          categoryName: exercise.categoryName,
          sets: '',
          repetitions: '',
        },
      ];
    });
    setFieldErrors((prev) => ({ ...prev, items: undefined }));
  }, []);

  const handleRemoveItem = useCallback((exerciseId: string) => {
    setItems((prev) => prev.filter((item) => item.exerciseId !== exerciseId));
    setItemErrors((prev) => {
      const next = { ...prev };
      delete next[exerciseId];
      return next;
    });
  }, []);

  const handleItemValueChange = useCallback(
    (exerciseId: string, field: 'sets' | 'repetitions', value: string) => {
      setItems((prev) =>
        prev.map((item) =>
          item.exerciseId === exerciseId ? { ...item, [field]: value } : item,
        ),
      );
      setItemErrors((prev) => {
        if (!prev[exerciseId]?.[field]) {
          return prev;
        }
        return {
          ...prev,
          [exerciseId]: { ...prev[exerciseId], [field]: undefined },
        };
      });
    },
    [],
  );

  const handleResetFilters = useCallback(() => {
    setSearch('');
    setSelectedCategoryId(null);
  }, []);

  const validate = () => {
    const errors: FieldErrors<ActivityFormField> = {};
    const perItemErrors: Record<string, ItemFieldError> = {};
    const currentToday = getTodayIsoDate();

    if (!isValidIsoDate(activityDate)) {
      errors.activityDate = 'Geçerli bir tarih girin.';
    } else if (isFutureIsoDate(activityDate, currentToday)) {
      errors.activityDate = 'Gerçekleşen aktivite tarihi gelecekte olamaz.';
    }

    const trimmedTitle = title.trim();
    if (trimmedTitle.length === 0) {
      errors.title = 'Başlık zorunludur.';
    } else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      errors.title = 'Başlık en fazla 120 karakter olabilir.';
    }

    if (notes.trim().length > MAX_NOTES_LENGTH) {
      errors.notes = 'Not en fazla 1000 karakter olabilir.';
    }

    if (items.length === 0) {
      errors.items = 'En az bir egzersiz seçin.';
    }

    for (const item of items) {
      const rowError: ItemFieldError = {};
      if (!isValidOptionalPositiveInt(item.sets)) {
        rowError.sets = 'Set pozitif tam sayı olmalıdır.';
      }
      if (!isValidOptionalPositiveInt(item.repetitions)) {
        rowError.repetitions = 'Tekrar pozitif tam sayı olmalıdır.';
      }
      if (rowError.sets || rowError.repetitions) {
        perItemErrors[item.exerciseId] = rowError;
      }
    }

    return { errors, perItemErrors };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const { errors, perItemErrors } = validate();
    if (
      Object.keys(errors).length > 0 ||
      Object.keys(perItemErrors).length > 0
    ) {
      setFieldErrors(errors);
      setItemErrors(perItemErrors);
      setSubmitError(null);
      return;
    }

    setFieldErrors({});
    setItemErrors({});
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const normalizedItems = items.map((item) => ({
        exerciseId: item.exerciseId,
        sets: item.sets.trim() ? Number(item.sets.trim()) : null,
        repetitions: item.repetitions.trim()
          ? Number(item.repetitions.trim())
          : null,
      }));

      if (isEditMode && activityId) {
        const updated = await updateActivity(activityId, {
          activityDate: activityDate.trim(),
          title: title.trim(),
          notes: notes.trim() || undefined,
          items: normalizedItems,
        });
        setSavedTitle(updated.titleSnapshot || title.trim());
      } else {
        const created = await createActivity({
          planId: activePlan ? activePlan.id : null,
          activityDate: activityDate.trim(),
          title: title.trim(),
          notes: notes.trim() || undefined,
          items: normalizedItems,
        });
        setSavedTitle(created.titleSnapshot || title.trim());
      }
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 400 && Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors({
            activityDate: error.fieldErrors.activityDate,
            title: error.fieldErrors.title,
            notes: error.fieldErrors.notes,
            items: error.fieldErrors.items,
          });
        }
        setSubmitError({
          title:
            error.status === 409
              ? 'İşlem çakışması'
              : error.status === 404
                ? 'Kayıt bulunamadı'
                : error.title,
          message: error.detail,
          isConflict: error.status === 409,
        });
      } else {
        setSubmitError({
          title: 'Kaydedilemedi',
          message: 'Aktivite kaydedilemedi.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isPlannedMode = Boolean(planIdParam);
  const pageTitle = isEditMode ? 'Aktivite Düzenle' : 'Aktivite Kaydet';
  const pageDescription = isEditMode
    ? 'Aktivite kaydını güncelle.'
    : isPlannedMode
      ? 'Planlanan aktiviteyi kaydet.'
      : 'Gerçekleşen aktiviteyi kaydet.';

  if (isLoadingInitial) {
    return (
      <PageContainer title={pageTitle} description={pageDescription}>
        <LoadingState
          message={
            isEditMode
              ? 'Aktivite bilgileri yükleniyor...'
              : 'Plan bilgileri yükleniyor...'
          }
          lines={3}
        />
      </PageContainer>
    );
  }

  if (initialBlockError) {
    return (
      <PageContainer
        title={pageTitle}
        description={pageDescription}
        actions={
          <Button
            variant="secondary"
            onClick={() => navigate(isEditMode ? '/history' : '/calendar')}
          >
            {isEditMode ? 'Geçmişe Dön' : 'Takvime Dön'}
          </Button>
        }
      >
        <ErrorBanner
          title={initialBlockError.title}
          message={initialBlockError.message}
        />
      </PageContainer>
    );
  }

  if (savedTitle) {
    return (
      <PageContainer title={pageTitle} description={pageDescription}>
        <div className="space-y-4">
          <SuccessBanner
            title={isEditMode ? 'Aktivite güncellendi' : 'Aktivite kaydedildi'}
            message={
              isEditMode
                ? `"${savedTitle}" kaydı güncellendi.`
                : `"${savedTitle}" kaydı oluşturuldu.`
            }
          />
          <div className="flex flex-wrap items-center gap-2">
            {isEditMode ? (
              <Button variant="primary" onClick={() => navigate('/history')}>
                Geçmişe Git
              </Button>
            ) : (
              <>
                <Button variant="primary" onClick={() => navigate('/calendar')}>
                  Takvime Git
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSavedTitle(null);
                    setActivePlan(null);
                    setTitle('');
                    setNotes('');
                    setItems([]);
                    setActivityDate(getTodayIsoDate());
                    navigate('/activities/new');
                  }}
                >
                  Yeni Aktivite
                </Button>
              </>
            )}
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title={pageTitle}
      description={pageDescription}
      actions={
        <Button
          variant="secondary"
          onClick={() => navigate(isEditMode ? '/history' : '/calendar')}
        >
          {isEditMode ? 'Geçmişe Dön' : 'Takvime Dön'}
        </Button>
      }
    >
      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="space-y-6"
      >
        {activePlan && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-champagne-400/50 bg-ivory-50 px-4 py-3 text-sm text-ink shadow-sm">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge variant="planned" />
              <span className="font-semibold text-ink">
                {activePlan.programName}
              </span>
              <span className="text-xs tabular-nums text-ink-muted">
                {formatDisplayDate(activePlan.plannedDate)}
              </span>
            </div>
          </div>
        )}

        {submitError && (
          <div className="space-y-2">
            <ErrorBanner
              title={submitError.title}
              message={submitError.message}
            />
            {submitError.isConflict && (
              <Button variant="secondary" onClick={() => navigate('/calendar')}>
                Takvime Dön
              </Button>
            )}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Sol/Üst: Aktivite Bilgileri ve Tamamlanan Egzersizler */}
          <div className="lg:sticky lg:top-20 lg:col-span-6">
            <div className="ft-surface-accent space-y-5 p-5">
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <FormField
                      label="Aktivite Tarihi"
                      required
                      error={fieldErrors.activityDate}
                      inputProps={{
                        name: 'activityDate',
                        type: 'date',
                        max: today,
                        value: activityDate,
                        onChange: (event) => {
                          setActivityDate(event.target.value);
                          if (fieldErrors.activityDate) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              activityDate: undefined,
                            }));
                          }
                        },
                        disabled: isSubmitting,
                      }}
                    />
                  </div>

                  <div className="sm:col-span-7">
                    <FormField
                      label="Başlık"
                      required
                      error={fieldErrors.title}
                      inputProps={{
                        name: 'title',
                        type: 'text',
                        value: title,
                        onChange: (event) => {
                          setTitle(event.target.value);
                          if (fieldErrors.title) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              title: undefined,
                            }));
                          }
                        },
                        placeholder: 'Örn. Sabah Koşusu',
                        disabled: isSubmitting,
                      }}
                    />
                  </div>
                </div>

                <FormField
                  id={notesId}
                  label="Not"
                  hint="İsteğe bağlı"
                  error={fieldErrors.notes}
                >
                  <textarea
                    id={notesId}
                    name="notes"
                    rows={2}
                    value={notes}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(fieldErrors.notes)}
                    onChange={(event) => {
                      setNotes(event.target.value);
                      if (fieldErrors.notes) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          notes: undefined,
                        }));
                      }
                    }}
                    placeholder="Kısa not..."
                    className={[
                      FORM_CONTROL_CLASSES.textarea,
                      'min-h-[68px]',
                      fieldErrors.notes ? FORM_CONTROL_CLASSES.error : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  />
                </FormField>
              </div>

              <div className="space-y-3 border-t border-sage-100 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="ft-card-title">Tamamlanan Egzersizler</h2>
                  <StatusBadge
                    variant="neutral"
                    label={`${items.length} egzersiz`}
                  />
                </div>

                {fieldErrors.items && (
                  <p role="alert" className="text-xs font-medium text-red-700">
                    {fieldErrors.items}
                  </p>
                )}

                {items.length === 0 ? (
                  <p className="rounded-xl border border-sage-100 bg-ivory-50/75 px-4 py-5 text-center text-sm text-ink-muted">
                    Egzersiz seçin.
                  </p>
                ) : (
                  <ul
                    aria-label="Aktivite egzersizleri"
                    className="divide-y divide-sage-100 overflow-hidden rounded-xl border border-sage-100 bg-ivory-50/45"
                  >
                    {items.map((item) => {
                      const rowError = itemErrors[item.exerciseId];
                      return (
                        <li
                          key={item.exerciseId}
                          className="space-y-2.5 px-3.5 py-3 transition-colors duration-ui ease-out hover:bg-surface/80"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-ink">
                                {item.name}
                              </p>
                              <p className="truncate text-xs text-ink-muted">
                                {item.categoryName}
                              </p>
                            </div>
                            <Button
                              variant="ghost"
                              disabled={isSubmitting}
                              aria-label={`${item.name} kaldır`}
                              onClick={() => handleRemoveItem(item.exerciseId)}
                              className="shrink-0 px-2.5 text-xs text-red-700 hover:bg-red-50 hover:text-red-800"
                            >
                              Kaldır
                            </Button>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="mb-1 block text-xs font-medium text-ink-muted">
                                Set (isteğe bağlı)
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                aria-label={`${item.name} set`}
                                aria-invalid={Boolean(rowError?.sets)}
                                value={item.sets}
                                disabled={isSubmitting}
                                placeholder="Örn. 3"
                                onChange={(event) =>
                                  handleItemValueChange(
                                    item.exerciseId,
                                    'sets',
                                    event.target.value,
                                  )
                                }
                                className={[
                                  FORM_CONTROL_CLASSES.input,
                                  rowError?.sets
                                    ? FORM_CONTROL_CLASSES.error
                                    : '',
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              />
                              {rowError?.sets && (
                                <p
                                  role="alert"
                                  className="mt-1 text-xs font-medium text-red-700"
                                >
                                  {rowError.sets}
                                </p>
                              )}
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-medium text-ink-muted">
                                Tekrar (isteğe bağlı)
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                aria-label={`${item.name} tekrar`}
                                aria-invalid={Boolean(rowError?.repetitions)}
                                value={item.repetitions}
                                disabled={isSubmitting}
                                placeholder="Örn. 12"
                                onChange={(event) =>
                                  handleItemValueChange(
                                    item.exerciseId,
                                    'repetitions',
                                    event.target.value,
                                  )
                                }
                                className={[
                                  FORM_CONTROL_CLASSES.input,
                                  rowError?.repetitions
                                    ? FORM_CONTROL_CLASSES.error
                                    : '',
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                              />
                              {rowError?.repetitions && (
                                <p
                                  role="alert"
                                  className="mt-1 text-xs font-medium text-red-700"
                                >
                                  {rowError.repetitions}
                                </p>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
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
          <div className="min-w-0 space-y-3 lg:col-span-6 lg:border-l lg:border-sage-100 lg:pl-6">
            <h2 className="ft-section-title">Egzersiz Ekle</h2>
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
