import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  FormField,
  LoadingState,
  StatusBadge,
  SuccessBanner,
} from '@/components/ui';
import { requiredField, validateFields } from '@/components/form/validation';

describe('Ortak UI Bileşenleri ve Form Doğrulama Altyapısı', () => {
  it('Button tıklama ve yükleniyor durumunu doğru yönetir', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    const { rerender } = render(
      <Button onClick={handleClick}>Kaydet</Button>,
    );

    const button = screen.getByRole('button', { name: 'Kaydet' });
    await user.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button isLoading loadingText="Kaydediliyor..." onClick={handleClick}>
        Kaydet
      </Button>,
    );

    const loadingButton = screen.getByRole('button', {
      name: 'Kaydediliyor...',
    });
    expect(loadingButton).toBeDisabled();
    expect(loadingButton).toHaveAttribute('aria-busy', 'true');
    await user.click(loadingButton);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('FormField etiket, ipucu ve erişilebilir doğrulama hatasını gösterir', () => {
    const { rerender } = render(
      <FormField
        label="Program Adı"
        required
        hint="Kişisel programınız için bir ad girin."
        inputProps={{ placeholder: 'Örn. Üst Gövde' }}
      />,
    );

    const input = screen.getByLabelText(/Program Adı/);
    expect(input).toHaveAttribute('aria-invalid', 'false');
    expect(
      screen.getByText('Kişisel programınız için bir ad girin.'),
    ).toBeInTheDocument();

    rerender(
      <FormField
        label="Program Adı"
        required
        error="Program adı boş bırakılamaz."
        inputProps={{ placeholder: 'Örn. Üst Gövde' }}
      />,
    );

    const invalidInput = screen.getByLabelText(/Program Adı/);
    expect(invalidInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Program adı boş bırakılamaz.',
    );
  });

  it('temel form doğrulama yardımcısı boş alanları yakalar ve dolu alanları onaylar', () => {
    const invalidResult = validateFields(
      { name: '   ' },
      { name: [requiredField('Program adı zorunludur.')] },
    );

    expect(invalidResult.isValid).toBe(false);
    expect(invalidResult.errors.name).toBe('Program adı zorunludur.');

    const validResult = validateFields(
      { name: 'Hafta İçi Rutin' },
      { name: [requiredField('Program adı zorunludur.')] },
    );

    expect(validResult.isValid).toBe(true);
    expect(validResult.errors).toEqual({});
  });

  it('StatusBadge plan durumlarını doğru etiketlerle gösterir', () => {
    render(
      <div>
        <StatusBadge variant="planned" />
        <StatusBadge variant="completed" />
        <StatusBadge variant="cancelled" />
        <StatusBadge variant="neutral" label="Özel Etiket" />
      </div>,
    );

    expect(screen.getByText('Planlı')).toBeInTheDocument();
    expect(screen.getByText('Tamamlandı')).toBeInTheDocument();
    expect(screen.getByText('İptal Edildi')).toBeInTheDocument();
    expect(screen.getByText('Özel Etiket')).toBeInTheDocument();
  });

  it('LoadingState yükleniyor durumunu erişilebilir biçimde görüntüler', () => {
    render(<LoadingState message="Veriler yükleniyor..." lines={2} />);

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Veriler yükleniyor...');
  });

  it('EmptyState başlık, açıklama ve aksiyon düğmesini görüntüler', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <EmptyState
        title="Henüz kayıt bulunmuyor"
        description="Yeni bir kayıt ekleyerek başlayabilirsiniz."
        action={<Button onClick={onAction}>Yeni Ekle</Button>}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Henüz kayıt bulunmuyor' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Yeni bir kayıt ekleyerek başlayabilirsiniz.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Yeni Ekle' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('ErrorBanner hata mesajını gösterir ve Tekrar Dene aksiyonunu çalıştırır', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();

    render(
      <ErrorBanner
        title="Bağlantı hatası"
        message="Veriler alınamadı."
        onRetry={onRetry}
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Bağlantı hatası');
    expect(alert).toHaveTextContent('Veriler alınamadı.');

    await user.click(screen.getByRole('button', { name: 'Tekrar Dene' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('SuccessBanner başarı mesajını gösterir ve kapatılabilir', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(
      <SuccessBanner
        message="Kayıt başarıyla oluşturuldu."
        onDismiss={onDismiss}
      />,
    );

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Kayıt başarıyla oluşturuldu.');

    await user.click(
      screen.getByRole('button', { name: 'Bildirimi kapat' }),
    );
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('Card varsayılan, etkileşimli ve vurgulu yüzey varyantlarını doğru sınıflarla render eder', () => {
    const { container, rerender } = render(<Card>Kart içeriği</Card>);

    expect(screen.getByText('Kart içeriği')).toBeInTheDocument();
    expect(container.firstChild).toHaveClass('ft-surface');

    rerender(
      <Card variant="interactive" padding="sm">
        Etkileşimli kart
      </Card>,
    );
    expect(container.firstChild).toHaveClass('ft-surface-interactive', 'p-4');

    rerender(
      <Card variant="accent" padding="none">
        Vurgulu kart
      </Card>,
    );
    expect(container.firstChild).toHaveClass('ft-surface-accent');
  });
});
