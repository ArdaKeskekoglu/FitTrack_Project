import { useId, type ReactNode } from 'react';
import type { CategoryDto, ExerciseDto } from '@/api/types';
import {
  Button,
  EmptyState,
  ErrorBanner,
  LoadingState,
  StatusBadge,
} from '@/components/ui';

export interface ExerciseBrowserProps {
  categories: CategoryDto[];
  exercises: ExerciseDto[];
  search: string;
  selectedCategoryId: number | null;
  onSearchChange: (value: string) => void;
  onCategoryChange: (categoryId: number | null) => void;
  onResetFilters: () => void;
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
  renderItemAction?: (exercise: ExerciseDto) => ReactNode;
}

export function ExerciseBrowser({
  categories,
  exercises,
  search,
  selectedCategoryId,
  onSearchChange,
  onCategoryChange,
  onResetFilters,
  isLoading,
  error,
  onRetry,
  renderItemAction,
}: ExerciseBrowserProps) {
  const searchId = useId();
  const categoryId = useId();
  const hasActiveFilters =
    search.trim().length > 0 || selectedCategoryId !== null;

  return (
    <div className="space-y-4">
      {/* Arama ve Kategori Filtresi */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor={searchId}
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Ara
          </label>
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Egzersiz adı..."
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1"
          />
        </div>

        <div className="sm:w-56">
          <label
            htmlFor={categoryId}
            className="mb-1.5 block text-sm font-medium text-slate-800"
          >
            Kategori
          </label>
          <select
            id={categoryId}
            value={selectedCategoryId ?? ''}
            onChange={(event) => {
              const raw = event.target.value;
              onCategoryChange(raw ? Number(raw) : null);
            }}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1"
          >
            <option value="">Tümü</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <Button
            variant="secondary"
            onClick={onResetFilters}
            className="sm:shrink-0"
          >
            Temizle
          </Button>
        )}
      </div>

      {/* Sonuç Sayısı */}
      {!isLoading && !error && (
        <div className="flex items-center justify-between text-xs font-medium text-slate-600">
          <span>{exercises.length} egzersiz</span>
        </div>
      )}

      {/* Yüklenme / Hata / Boş / Liste */}
      {isLoading ? (
        <LoadingState message="Egzersizler yükleniyor..." lines={3} />
      ) : error ? (
        <ErrorBanner
          title="Egzersizler yüklenemedi"
          message={error}
          onRetry={onRetry}
        />
      ) : exercises.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'Sonuç bulunamadı' : 'Egzersiz yok'}
          description={
            hasActiveFilters
              ? 'Farklı bir arama veya kategori deneyin.'
              : 'Henüz kayıtlı egzersiz bulunmuyor.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={onResetFilters}>
                Filtreleri Temizle
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {exercises.map((exercise) => (
            <li
              key={exercise.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {exercise.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge
                      variant="neutral"
                      label={exercise.categoryName}
                    />
                    <StatusBadge
                      variant={exercise.isCustom ? 'custom' : 'neutral'}
                      label={exercise.isCustom ? 'Özel' : 'Genel'}
                    />
                  </div>
                </div>
                {exercise.description && (
                  <p className="text-xs leading-relaxed text-slate-600">
                    {exercise.description}
                  </p>
                )}
              </div>

              {renderItemAction && (
                <div className="flex justify-end pt-1">
                  {renderItemAction(exercise)}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
