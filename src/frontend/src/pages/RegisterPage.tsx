import { useState, type FormEvent, type MouseEvent } from 'react';
import { ApiError } from '@/api/client';
import { useAuth } from '@/app/useAuth';
import { useNavigation } from '@/app/useNavigation';
import {
  emailField,
  requiredField,
  validateFields,
  type FieldErrors,
} from '@/components/form/validation';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button, ErrorBanner, FormField } from '@/components/ui';

type RegisterFieldName = 'displayName' | 'email' | 'password';

export function RegisterPage() {
  const { register } = useAuth();
  const { navigate } = useNavigation();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    FieldErrors<RegisterFieldName>
  >({});
  const [formError, setFormError] = useState<{
    title: string;
    message: string;
    canRetry: boolean;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const performRegister = async () => {
    const validation = validateFields(
      { displayName, email, password },
      {
        displayName: [requiredField('Görünen ad alanı zorunludur.')],
        email: [
          requiredField('E-posta alanı zorunludur.'),
          emailField('Geçerli bir e-posta adresi giriniz.'),
        ],
        password: [requiredField('Parola alanı zorunludur.')],
      },
    );

    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      setFormError(null);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setIsSubmitting(true);

    try {
      await register({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
      });
      navigate('/');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          setFieldErrors({ email: error.detail });
          setFormError({
            title: error.title,
            message: error.detail,
            canRetry: false,
          });
        } else if (
          error.status === 400 &&
          Object.keys(error.fieldErrors).length > 0
        ) {
          setFieldErrors({
            displayName: error.fieldErrors.displayName,
            email: error.fieldErrors.email,
            password: error.fieldErrors.password,
          });
          setFormError({
            title: error.title,
            message: error.fieldErrors.account ?? error.detail,
            canRetry: false,
          });
        } else {
          setFormError({
            title: error.title,
            message: error.detail,
            canRetry: error.isNetworkError || error.status >= 500,
          });
        }
      } else {
        setFormError({
          title: 'Beklenmeyen hata',
          message: 'Kayıt sırasında bir hata oluştu. Lütfen tekrar deneyin.',
          canRetry: true,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void performRegister();
  };

  const handleLoginLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigate('/login');
  };

  return (
    <AuthLayout
      title="Kayıt Ol"
      subtitle="Yeni FitTrack hesabı oluşturun."
      footer={
        <p>
          Zaten hesabınız var mı?{' '}
          <a
            href="/login"
            onClick={handleLoginLinkClick}
            className="inline-flex min-h-[44px] items-center font-semibold text-brand-700 underline-offset-4 transition-colors duration-ui ease-out hover:text-brand-600 hover:underline focus-visible:outline-none focus-visible:shadow-focus-emerald"
          >
            Giriş Yap
          </a>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <ErrorBanner
            title={formError.title}
            message={formError.message}
            onRetry={
              formError.canRetry ? () => void performRegister() : undefined
            }
          />
        )}

        <FormField
          label="Görünen Ad"
          required
          error={fieldErrors.displayName}
          inputProps={{
            name: 'displayName',
            type: 'text',
            autoComplete: 'name',
            value: displayName,
            onChange: (event) => {
              setDisplayName(event.target.value);
              if (fieldErrors.displayName) {
                setFieldErrors((prev) => ({
                  ...prev,
                  displayName: undefined,
                }));
              }
            },
            placeholder: 'Adınız Soyadınız',
            disabled: isSubmitting,
          }}
        />

        <FormField
          label="E-posta"
          required
          error={fieldErrors.email}
          inputProps={{
            name: 'email',
            type: 'email',
            autoComplete: 'email',
            value: email,
            onChange: (event) => {
              setEmail(event.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            },
            placeholder: 'ornek@eposta.com',
            disabled: isSubmitting,
          }}
        />

        <FormField
          label="Parola"
          required
          hint="En az 8 karakter, en az bir harf ve bir rakam içermelidir."
          error={fieldErrors.password}
          inputProps={{
            name: 'password',
            type: 'password',
            autoComplete: 'new-password',
            value: password,
            onChange: (event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            },
            placeholder: 'Güçlü bir parola belirleyin',
            disabled: isSubmitting,
          }}
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Kayıt oluşturuluyor..."
        >
          Kayıt Ol
        </Button>
      </form>
    </AuthLayout>
  );
}
