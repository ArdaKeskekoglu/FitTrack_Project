export type FieldErrors<TFields extends string = string> = Partial<
  Record<TFields, string>
>;

export type FieldValidator<TValue> = (value: TValue) => string | undefined;

export interface ValidationResult<TFields extends string = string> {
  isValid: boolean;
  errors: FieldErrors<TFields>;
}

/**
 * Genel boş alan kontrolü; PRD'de tanımlanmayan özel politika veya uzunluk kuralı eklemez.
 */
export function requiredField(
  message = 'Bu alan boş bırakılamaz.',
): FieldValidator<string> {
  return (value: string) => (value.trim().length === 0 ? message : undefined);
}

/**
 * Birden fazla alan kuralını çalıştırıp standart alan-hata haritası döndürür.
 */
export function validateFields<TValues extends Record<string, string>>(
  values: TValues,
  validators: Partial<{
    [K in keyof TValues]: FieldValidator<TValues[K]>[];
  }>,
): ValidationResult<Extract<keyof TValues, string>> {
  const errors: FieldErrors<Extract<keyof TValues, string>> = {};

  (Object.keys(validators) as Array<Extract<keyof TValues, string>>).forEach(
    (field) => {
      const rules = validators[field];
      if (!rules) {
        return;
      }
      for (const rule of rules) {
        const message = rule(values[field]);
        if (message) {
          errors[field] = message;
          break;
        }
      }
    },
  );

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function hasFieldError<TFields extends string>(
  errors: FieldErrors<TFields>,
  field: TFields,
): boolean {
  return Boolean(errors[field]);
}
