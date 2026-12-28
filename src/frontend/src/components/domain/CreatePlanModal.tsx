import { useEffect, useId, useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { createPlan } from '@/api/plansApi';
import type { PlanDto, ProgramDetailDto } from '@/api/types';
import type { FieldErrors } from '@/components/form/validation';
import {
  Button,
  EmptyState,
  ErrorBanner,
  FormField,
  LoadingState,
  Modal,
} from '@/components/ui';
import { getTodayIsoDate, isValidIsoDate } from '@/utils/date';

type PlanFormField = 'programId' | 'plannedDate';

export interface CreatePlanModalProps {
  isOpen: boolean;
  programs: ProgramDetailDto[];
  isLoadingPrograms: boolean;
  defaultProgramId?: string | null;
  defaultDate?: string;
  onClose: () => void;
  onCreated: (plan: PlanDto) => void;
  onCreateProgram: () => void;
}

export function CreatePlanModal({
  isOpen,
  programs,
  isLoadingPrograms,
  defaultProgramId,
  defaultDate,
  onClose,
  onCreated,
  onCreateProgram,
}: CreatePlanModalProps) {
  const programSelectId = useId();
  const [programId, setProgramId] = useState('');
  const [plannedDate, setPlannedDate] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<PlanFormField>>(
    {},
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const initialProgram =
        defaultProgramId && programs.some((p) => p.id === defaultProgramId)
          ? defaultProgramId
          : '';
      setProgramId(initialProgram);
      setPlannedDate(defaultDate ?? getTodayIsoDate());
      setFieldErrors({});
      setFormError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, defaultProgramId, defaultDate, programs]);

  const validate = (): FieldErrors<PlanFormField> => {
    const errors: FieldErrors<PlanFormField> = {};

    if (!programId.trim()) {
      errors.programId = 'Program seçin.';
    }

    if (!isValidIsoDate(plannedDate)) {
      errors.plannedDate = 'Geçerli bir plan tarihi girin.';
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
      const created = await createPlan({
        programId: programId.trim(),
        plannedDate: plannedDate.trim(),
      });
      onCreated(created);
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 400 && Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors({
            programId: error.fieldErrors.programId,
            plannedDate: error.fieldErrors.plannedDate,
          });
        }
        setFormError(error.detail);
      } else {
        setFormError('Plan oluşturulamadı.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} title="Plan Ekle" onClose={onClose}>
      {isLoadingPrograms ? (
        <LoadingState message="Programlar yükleniyor..." lines={2} />
      ) : programs.length === 0 ? (
        <EmptyState
          title="Aktif program yok"
          description="Plan eklemek için önce program oluşturun."
          action={
            <Button variant="primary" onClick={onCreateProgram}>
              Program Oluştur
            </Button>
          }
        />
      ) : (
        <form
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
          className="space-y-4"
        >
          {formError && (
            <ErrorBanner title="İşlem başarısız" message={formError} />
          )}

          <FormField
            id={programSelectId}
            label="Program"
            required
            error={fieldErrors.programId}
          >
            <select
              id={programSelectId}
              name="programId"
              value={programId}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.programId)}
              aria-describedby={
                fieldErrors.programId ? `${programSelectId}-error` : undefined
              }
              onChange={(event) => {
                setProgramId(event.target.value);
                if (fieldErrors.programId) {
                  setFieldErrors((prev) => ({ ...prev, programId: undefined }));
                }
              }}
              className={[
                'min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1',
                fieldErrors.programId
                  ? 'border-red-500 focus-visible:ring-red-600'
                  : 'border-slate-300 hover:border-slate-400',
              ].join(' ')}
            >
              <option value="">Seçin</option>
              {programs.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            label="Plan Tarihi"
            required
            error={fieldErrors.plannedDate}
            inputProps={{
              name: 'plannedDate',
              type: 'date',
              value: plannedDate,
              onChange: (event) => {
                setPlannedDate(event.target.value);
                if (fieldErrors.plannedDate) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    plannedDate: undefined,
                  }));
                }
              },
              disabled: isSubmitting,
            }}
          />

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              İptal
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Kaydediliyor..."
            >
              Kaydet
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
