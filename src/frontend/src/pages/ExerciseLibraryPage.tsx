import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { getCategories, getExercises } from '@/api/exercisesApi';
import type { CategoryDto, ExerciseDto } from '@/api/types';
import { CreateCustomExerciseModal } from '@/components/domain/CreateCustomExerciseModal';
import { ExerciseBrowser } from '@/components/domain/ExerciseBrowser';
import { NavRouteIcon } from '@/components/layout/NavIcons';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button, ErrorBanner, SuccessBanner } from '@/components/ui';

export function ExerciseLibraryPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoriesReloadKey, setCategoriesReloadKey] = useState(0);

  const [exercises, setExercises] = useState<ExerciseDto[]>([]);
  const [isLoadingExercises, setIsLoadingExercises] = useState(true);
  const [exercisesError, setExercisesError] = useState<string | null>(null);
  const [exercisesReloadKey, setExercisesReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const loadCategories = async () => {
      setCategoriesError(null);
      try {
        const data = await getCategories();
        if (!isCancelled) {
          setCategories(data);
        }
      } catch (error) {
        if (!isCancelled) {
          setCategoriesError(
            error instanceof ApiError
              ? error.detail
              : 'Kategoriler yüklenemedi.',
          );
        }
      }
    };

    void loadCategories();

    return () => {
      isCancelled = true;
    };
  }, [categoriesReloadKey]);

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

  const handleResetFilters = useCallback(() => {
    setSearch('');
    setSelectedCategoryId(null);
  }, []);

  const handleRetryExercises = useCallback(() => {
    setExercisesReloadKey((prev) => prev + 1);
  }, []);

  const handleRetryCategories = useCallback(() => {
    setCategoriesReloadKey((prev) => prev + 1);
  }, []);

  const handleExerciseCreated = useCallback((created: ExerciseDto) => {
    setSuccessMessage(`"${created.name}" eklendi.`);
    setExercisesReloadKey((prev) => prev + 1);
  }, []);

  return (
    <PageContainer
      title="Egzersiz Kütüphanesi"
      description="Ara, filtrele veya özel egzersiz ekle."
      actions={
        <Button variant="primary" onClick={() => setIsModalOpen(true)}>
          <NavRouteIcon path="/programs/new" className="h-4 w-4" />
          <span>Özel Egzersiz Ekle</span>
        </Button>
      }
    >
      <div className="space-y-4">
        {successMessage && (
          <SuccessBanner
            title="Eklendi"
            message={successMessage}
            onDismiss={() => setSuccessMessage(null)}
          />
        )}

        {categoriesError && (
          <ErrorBanner
            title="Kategoriler yüklenemedi"
            message={categoriesError}
            onRetry={handleRetryCategories}
          />
        )}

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
          onRetry={handleRetryExercises}
        />
      </div>

      <CreateCustomExerciseModal
        isOpen={isModalOpen}
        categories={categories}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleExerciseCreated}
      />
    </PageContainer>
  );
}
