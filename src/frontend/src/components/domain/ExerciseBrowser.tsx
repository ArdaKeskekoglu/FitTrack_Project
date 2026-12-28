import { useId, type ReactNode } from 'react';
import type { CategoryDto, ExerciseDto } from '@/api/types';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingState,
  StatusBadge,
} from '@/components/ui';
import { FORM_CONTROL_CLASSES } from '@/styles/tokens';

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
  const trimmedSearch = search.trim();
  const hasActiveFilters =
    trimmedSearch.length > 0 || selectedCategoryId !== null;
  const selectedCategoryName =
    selectedCategoryId !== null
      ? (categories.find((c) => c.id === selectedCategoryId)?.name ?? null)
      : null;

  return (
    <div className="space-y-3.5">
      {/* Kompakt Arama ve Kategori Filtresi */}
      <Card
        variant="mint"
        padding="none"
        className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-end"
      >
        <div className="min-w-0 flex-1">
          <label
            htmlFor={searchId}
            className="mb-1 block text-xs font-medium text-ink-muted"
          >
            Ara
          </label>
          <div className="relative">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              id={searchId}
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Egzersiz adı..."
              className={`${FORM_CONTROL_CLASSES.input} pl-9`}
            />
          </div>
        </div>

        <div className="sm:w-48">
          <label
            htmlFor={categoryId}
            className="mb-1 block text-xs font-medium text-ink-muted"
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
            className={[
              FORM_CONTROL_CLASSES.select,
              selectedCategoryId !== null
                ? 'border-brand-500/60 bg-brand-50/40 font-medium text-brand-700'
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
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
      </Card>

      {/* Sonuç Sayısı ve Aktif Filtre Özeti */}
      {!isLoading && !error && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs">
          <span className="font-medium tabular-nums text-ink-muted">
            {exercises.length} egzersiz
          </span>
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedCategoryName && (
                <span className="inline-flex items-center rounded-full border border-brand-500/25 bg-brand-50 px-2.5 py-0.5 text-[11px] font-medium text-brand-700">
                  Kategori: {selectedCategoryName}
                </span>
              )}
              {trimmedSearch && (
                <span className="inline-flex items-center rounded-full border border-champagne-400/60 bg-champagne-50 px-2.5 py-0.5 text-[11px] font-medium text-champagne-700">
                  Arama: &ldquo;{trimmedSearch}&rdquo;
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Yüklenme / Hata / Boş / Ortak Egzersiz Kartları */}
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
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {exercises.map((exercise) => (
            <li
              key={exercise.id}
              className="ft-surface-interactive flex h-full min-w-0 flex-col justify-between gap-2.5 p-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 text-sm font-semibold leading-snug text-ink">
                    {exercise.name}
                  </h2>
                  <StatusBadge
                    variant={exercise.isCustom ? 'custom' : 'neutral'}
                    label={exercise.isCustom ? 'Özel' : 'Genel'}
                    className="shrink-0"
                  />
                </div>

                <p className="text-xs font-medium text-ink-muted">
                  {exercise.categoryName}
                </p>

                {exercise.description && (
                  <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted/90">
                    {exercise.description}
                  </p>
                )}
              </div>

              {renderItemAction && (
                <div className="mt-auto flex items-center justify-end border-t border-sage-100/80 pt-2.5">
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
