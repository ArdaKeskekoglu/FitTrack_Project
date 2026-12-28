import { useEffect, useId, useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { createCustomExercise } from '@/api/exercisesApi';
import type { CategoryDto, ExerciseDto } from '@/api/types';
import type { FieldErrors } from '@/components/form/validation';
import { Button, ErrorBanner, FormField, Modal } from '@/components/ui';
import { FORM_CONTROL_CLASSES } from '@/styles/tokens';

type ExerciseFormField = 'name' | 'categoryId' | 'description';

export interface CreateCustomExerciseModalProps {
  isOpen: boolean;
  categories: CategoryDto[];
  onClose: () => void;
  onCreated: (exercise: ExerciseDto) => void;
}

const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 500;

export function CreateCustomExerciseModal({
  isOpen,
  categories,
  onClose,
  onCreated,
}: CreateCustomExerciseModalProps) {
  const categorySelectId = useId();
  const descriptionId = useId();

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    FieldErrors<ExerciseFormField>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setName('');
      setCategoryId('');
      setDescription('');
      setFieldErrors({});
      setFormError(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const validate = (): FieldErrors<ExerciseFormField> => {
    const errors: FieldErrors<ExerciseFormField> = {};
    const trimmedName = name.trim();
    const parsedCategoryId = Number(categoryId);
    const trimmedDescription = description.trim();

    if (trimmedName.length === 0) {
      errors.name = 'Egzersiz adı zorunludur.';
    } else if (trimmedName.length > MAX_NAME_LENGTH) {
      errors.name = 'En fazla 100 karakter olabilir.';
    }

    if (!categoryId || !Number.isInteger(parsedCategoryId) || parsedCategoryId <= 0) {
      errors.categoryId = 'Kategori seçin.';
    }

    if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
      errors.description = 'En fazla 500 karakter olabilir.';
    }

    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError(null);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSubmitting(true);

    try {
      const trimmedDescription = description.trim();
      const created = await createCustomExercise({
        name: name.trim(),
        categoryId: Number(categoryId),
        description: trimmedDescription || undefined,
      });
      onCreated(created);
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 400 && Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors({
            name: error.fieldErrors.name,
            categoryId: error.fieldErrors.categoryId,
            description: error.fieldErrors.description,
          });
        }
        setFormError(error.detail);
      } else {
        setFormError('Egzersiz eklenemedi. Tekrar deneyin.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} title="Özel Egzersiz Ekle" onClose={onClose}>
      <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
        {formError && (
          <ErrorBanner title="İşlem başarısız" message={formError} />
        )}

        <FormField
          label="Egzersiz Adı"
          required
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
            placeholder: 'Örn. Bulgar Squat',
            disabled: isSubmitting,
          }}
        />

        <FormField
          id={categorySelectId}
          label="Kategori"
          required
          error={fieldErrors.categoryId}
        >
          <select
            id={categorySelectId}
            name="categoryId"
            value={categoryId}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.categoryId)}
            aria-describedby={
              fieldErrors.categoryId ? `${categorySelectId}-error` : undefined
            }
            onChange={(event) => {
              setCategoryId(event.target.value);
              if (fieldErrors.categoryId) {
                setFieldErrors((prev) => ({ ...prev, categoryId: undefined }));
              }
            }}
            className={[
              FORM_CONTROL_CLASSES.select,
              fieldErrors.categoryId ? FORM_CONTROL_CLASSES.error : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <option value="">Seçin</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id={descriptionId}
          label="Açıklama"
          hint="İsteğe bağlı"
          error={fieldErrors.description}
        >
          <textarea
            id={descriptionId}
            name="description"
            rows={3}
            value={description}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.description)}
            aria-describedby={
              fieldErrors.description ? `${descriptionId}-error` : undefined
            }
            onChange={(event) => {
              setDescription(event.target.value);
              if (fieldErrors.description) {
                setFieldErrors((prev) => ({ ...prev, description: undefined }));
              }
            }}
            placeholder="Kısa not..."
            className={[
              FORM_CONTROL_CLASSES.textarea,
              fieldErrors.description ? FORM_CONTROL_CLASSES.error : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        </FormField>

        <div className="flex items-center justify-end gap-2.5 border-t border-sage-100 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Ekleniyor..."
          >
            Kaydet
          </Button>
        </div>
      </form>
    </Modal>
  );
}
