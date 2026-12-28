import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '@/api/client';
import { useAuth } from '@/app/useAuth';
import { PageContainer } from '@/components/layout/PageContainer';
import {
  Button,
  ErrorBanner,
  FormField,
  LoadingState,
  SuccessBanner,
} from '@/components/ui';

const MAX_DISPLAY_NAME_LENGTH = 100;

export function ProfilePage() {
  const { user, refreshProfile, updateProfile } = useAuth();

  const [email, setEmail] = useState(user?.email ?? '');
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    const loadProfile = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const profile = await refreshProfile();
        if (!isCancelled) {
          setEmail(profile.email);
          setDisplayName(profile.displayName);
        }
      } catch (error) {
        if (!isCancelled) {
          setLoadError(
            error instanceof ApiError
              ? error.detail
              : 'Profil bilgileri yüklenemedi.',
          );
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isCancelled = true;
    };
  }, [refreshProfile, reloadKey]);

  const handleRetry = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = displayName.trim();
    if (trimmed.length === 0) {
      setFieldError('Görünen ad zorunludur.');
      setSubmitError(null);
      setSuccessMessage(null);
      return;
    }

    if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
      setFieldError('Görünen ad en fazla 100 karakter olabilir.');
      setSubmitError(null);
      setSuccessMessage(null);
      return;
    }

    setFieldError(undefined);
    setSubmitError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const updated = await updateProfile(trimmed);
      setDisplayName(updated.displayName);
      setEmail(updated.email);
      setSuccessMessage('Profil güncellendi.');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 400 && error.fieldErrors.displayName) {
          setFieldError(error.fieldErrors.displayName);
        }
        setSubmitError(error.detail);
      } else {
        setSubmitError('Profil güncellenemedi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageContainer
      title="Profil"
      description="Hesap bilgilerini görüntüle ve görünen adını güncelle."
    >
      <div className="max-w-lg space-y-4">
        {isLoading ? (
          <LoadingState message="Profil yükleniyor..." lines={2} />
        ) : loadError ? (
          <ErrorBanner
            title="Profil yüklenemedi"
            message={loadError}
            onRetry={handleRetry}
          />
        ) : (
          <>
            {successMessage && (
              <SuccessBanner
                title="Tamamlandı"
                message={successMessage}
                onDismiss={() => setSuccessMessage(null)}
              />
            )}

            {submitError && (
              <ErrorBanner title="Güncellenemedi" message={submitError} />
            )}

            <form
              onSubmit={(event) => void handleSubmit(event)}
              noValidate
              className="ft-surface-accent space-y-5 p-5 sm:p-6"
            >
              <div className="space-y-4">
                <FormField
                  label="Görünen Ad"
                  required
                  hint="1–100 karakter"
                  error={fieldError}
                  inputProps={{
                    name: 'displayName',
                    type: 'text',
                    autoComplete: 'name',
                    value: displayName,
                    disabled: isSubmitting,
                    onChange: (event) => {
                      setDisplayName(event.target.value);
                      if (fieldError) {
                        setFieldError(undefined);
                      }
                    },
                  }}
                />

                <div className="border-t border-sage-100 pt-4">
                  <FormField
                    label="E-posta"
                    hint="Salt okunur hesap adresi"
                    inputProps={{
                      name: 'email',
                      type: 'email',
                      value: email,
                      disabled: true,
                      readOnly: true,
                      className:
                        'border-sage-100 bg-ivory-100/80 text-ink-muted cursor-not-allowed',
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end border-t border-sage-100 pt-4">
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isSubmitting}
                  loadingText="Kaydediliyor..."
                  className="w-full sm:w-auto"
                >
                  Kaydet
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </PageContainer>
  );
}
