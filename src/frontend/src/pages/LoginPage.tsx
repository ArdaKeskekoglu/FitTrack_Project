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

type LoginFieldName = 'email' | 'password';

export function LoginPage() {
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const { navigate } = useNavigation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<LoginFieldName>>(
    {},
  );
  const [formError, setFormError] = useState<{
    title: string;
    message: string;
    canRetry: boolean;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const performLogin = async () => {
    const validation = validateFields(
      { email, password },
      {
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
    clearSessionNotice();
    setIsSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate('/');
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.status === 400 && Object.keys(error.fieldErrors).length > 0) {
          setFieldErrors({
            email: error.fieldErrors.email,
            password: error.fieldErrors.password,
          });
          setFormError({
            title: error.title,
            message: error.detail,
            canRetry: false,
          });
        } else if (error.status === 401) {
          setPassword('');
          setFormError({
            title: error.title,
            message: error.detail,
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
          message: 'Giriş sırasında bir hata oluştu. Lütfen tekrar deneyin.',
          canRetry: true,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void performLogin();
  };

  const handleRegisterLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    clearSessionNotice();
    navigate('/register');
  };

  return (
    <AuthLayout
      title="Giriş Yap"
      subtitle="Hesabınızla oturum açın."
      footer={
        <p>
          Hesabınız yok mu?{' '}
          <a
            href="/register"
            onClick={handleRegisterLinkClick}
            className="inline-flex min-h-[44px] items-center font-semibold text-brand-700 underline-offset-4 transition-colors duration-ui ease-out hover:text-brand-600 hover:underline focus-visible:outline-none focus-visible:shadow-focus-emerald"
          >
            Kayıt Ol
          </a>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {sessionNotice && !formError && (
          <ErrorBanner title="Oturum bilgisi" message={sessionNotice} />
        )}

        {formError && (
          <ErrorBanner
            title={formError.title}
            message={formError.message}
            onRetry={formError.canRetry ? () => void performLogin() : undefined}
          />
        )}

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
          error={fieldErrors.password}
          inputProps={{
            name: 'password',
            type: 'password',
            autoComplete: 'current-password',
            value: password,
            onChange: (event) => {
              setPassword(event.target.value);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
            },
            placeholder: 'Parolanızı girin',
            disabled: isSubmitting,
          }}
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          isLoading={isSubmitting}
          loadingText="Giriş yapılıyor..."
        >
          Giriş Yap
        </Button>
      </form>
    </AuthLayout>
  );
}
