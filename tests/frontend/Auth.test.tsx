import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { getCurrentProfile } from '@/api/authApi';
import { App } from '@/App';
import type { AuthSession } from '@/app/authContextStore';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const SAMPLE_USER = {
  id: '22222222-2222-2222-2222-222222222222',
  email: 'omer@fittrack.local',
  displayName: 'Ömer Berat',
};

const SAMPLE_AUTH_RESPONSE = {
  accessToken: 'jwt-memory-token-123',
  expiresAtUtc: '2026-12-28T19:00:00Z',
  user: SAMPLE_USER,
};

const SAMPLE_SESSION: AuthSession = {
  accessToken: SAMPLE_AUTH_RESPONSE.accessToken,
  expiresAtUtc: SAMPLE_AUTH_RESPONSE.expiresAtUtc,
  user: SAMPLE_USER,
};

describe('Faz 2 Kimlik Doğrulama ve Oturum Yönetimi', () => {
  it('Login ekranını doğru alanlar ve Kayıt Ol bağlantısıyla görüntüler', () => {
    render(<App initialPath="/login" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Giriş Yap' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/E-posta/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Parola/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Giriş Yap' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kayıt Ol' })).toBeInTheDocument();
  });

  it('Register ekranını doğru alanlar ve Giriş Yap bağlantısıyla görüntüler', async () => {
    const user = userEvent.setup();
    render(<App initialPath="/login" />);

    await user.click(screen.getByRole('link', { name: 'Kayıt Ol' }));

    expect(
      screen.getByRole('heading', { level: 1, name: 'Kayıt Ol' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Görünen Ad/)).toBeInTheDocument();
    expect(screen.getByLabelText(/E-posta/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Parola/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Kayıt Ol' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Giriş Yap' })).toBeInTheDocument();
  });

  it('Login ve Register ekranlarında boş form gönderimini engeller', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    render(<App initialPath="/login" />);
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }));

    expect(screen.getByText('E-posta alanı zorunludur.')).toBeInTheDocument();
    expect(screen.getByText('Parola alanı zorunludur.')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole('link', { name: 'Kayıt Ol' }));
    await user.click(screen.getByRole('button', { name: 'Kayıt Ol' }));

    expect(
      screen.getByText('Görünen ad alanı zorunludur.'),
    ).toBeInTheDocument();
    expect(screen.getByText('E-posta alanı zorunludur.')).toBeInTheDocument();
    expect(screen.getByText('Parola alanı zorunludur.')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('hatalı e-posta biçimini istemci tarafında engeller', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    render(<App initialPath="/login" />);
    await user.type(screen.getByLabelText(/E-posta/), 'gecersiz-eposta');
    await user.type(screen.getByLabelText(/Parola/), 'Test1234');
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }));

    expect(
      screen.getByText('Geçerli bir e-posta adresi giriniz.'),
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('başarılı girişte POST /api/auth/login ve GET /api/me çağırır, tokenı storage içine yazmadan Dashboard açar', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(SAMPLE_AUTH_RESPONSE, 200))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_USER, 200))
      .mockResolvedValue(jsonResponse([], 200));

    render(<App initialPath="/login" />);

    await user.type(screen.getByLabelText(/E-posta/), 'omer@fittrack.local');
    await user.type(screen.getByLabelText(/Parola/), 'FitTrack2026');
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ana Ekran' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Ömer Berat')).toBeInTheDocument();

    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/auth/login');
    expect(fetchSpy.mock.calls[1]?.[0]).toBe('/api/me');

    const meInit = fetchSpy.mock.calls[1]?.[1];
    expect(meInit?.headers).toMatchObject({
      Authorization: 'Bearer jwt-memory-token-123',
    });

    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('yanlış parola veya 401 giriş hatasında anlaşılır hata gösterir ve parolayı temizler', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse(
        {
          status: 401,
          title: 'Yetkisiz erişim',
          detail: 'E-posta adresi veya parola hatalı.',
          errorCode: 'unauthorized',
        },
        401,
      ),
    );

    render(<App initialPath="/login" />);

    await user.type(screen.getByLabelText(/E-posta/), 'omer@fittrack.local');
    const passwordInput = screen.getByLabelText(/Parola/);
    await user.type(passwordInput, 'Yanlis123');
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'E-posta adresi veya parola hatalı.',
    );
    expect(passwordInput).toHaveValue('');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Giriş Yap' }),
    ).toBeInTheDocument();
  });

  it('başarılı kayıtta POST /api/auth/register sonrası oturumu belleğe alır ve Dashboard açar', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(SAMPLE_AUTH_RESPONSE, 201))
      .mockResolvedValue(jsonResponse([], 200));

    render(<App initialPath="/register" />);

    await user.type(screen.getByLabelText(/Görünen Ad/), 'Ömer Berat');
    await user.type(screen.getByLabelText(/E-posta/), 'omer@fittrack.local');
    await user.type(screen.getByLabelText(/Parola/), 'FitTrack2026');
    await user.click(screen.getByRole('button', { name: 'Kayıt Ol' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ana Ekran' }),
    ).toBeInTheDocument();
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/auth/register');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('tekrarlanan e-posta (409) ve sunucu 400 doğrulama hatalarını kayıt ekranında ilgili alanlarda gösterir', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 409,
            title: 'İşlem çakışması',
            detail: 'Bu e-posta adresi ile kayıtlı bir hesap zaten mevcut.',
            errorCode: 'conflict',
          },
          409,
        ),
      )
      .mockResolvedValueOnce(
        jsonResponse(
          {
            status: 400,
            title: 'Doğrulama hatası',
            detail: 'Girilen veriler doğrulama kurallarını sağlamıyor.',
            errorCode: 'validation_error',
            errors: {
              password: ['Parola en az bir harf ve bir rakam içermelidir.'],
            },
          },
          400,
        ),
      );

    render(<App initialPath="/register" />);

    await user.type(screen.getByLabelText(/Görünen Ad/), 'Ömer Berat');
    await user.type(screen.getByLabelText(/E-posta/), 'omer@fittrack.local');
    await user.type(screen.getByLabelText(/Parola/), 'FitTrack2026');
    await user.click(screen.getByRole('button', { name: 'Kayıt Ol' }));

    const alertsAfterConflict = await screen.findAllByRole('alert');
    expect(
      alertsAfterConflict.some((alert) =>
        alert.textContent?.includes(
          'Bu e-posta adresi ile kayıtlı bir hesap zaten mevcut.',
        ),
      ),
    ).toBe(true);

    await user.clear(screen.getByLabelText(/E-posta/));
    await user.type(screen.getByLabelText(/E-posta/), 'yeni@fittrack.local');
    await user.clear(screen.getByLabelText(/Parola/));
    await user.type(screen.getByLabelText(/Parola/), 'sadeceharf');
    await user.click(screen.getByRole('button', { name: 'Kayıt Ol' }));

    expect(
      await screen.findByText(
        'Parola en az bir harf ve bir rakam içermelidir.',
      ),
    ).toBeInTheDocument();
  });

  it('gönderim sırasında loading durumunu ve API erişim hatasında Tekrar Dene seçeneğini gösterir', async () => {
    const user = userEvent.setup();
    let rejectFirstRequest: ((reason?: unknown) => void) | undefined;

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementationOnce(
        () =>
          new Promise<Response>((_, reject) => {
            rejectFirstRequest = reject;
          }),
      )
      .mockResolvedValueOnce(jsonResponse(SAMPLE_AUTH_RESPONSE, 200))
      .mockResolvedValueOnce(jsonResponse(SAMPLE_USER, 200))
      .mockResolvedValue(jsonResponse([], 200));

    render(<App initialPath="/login" />);

    await user.type(screen.getByLabelText(/E-posta/), 'omer@fittrack.local');
    await user.type(screen.getByLabelText(/Parola/), 'FitTrack2026');
    await user.click(screen.getByRole('button', { name: 'Giriş Yap' }));

    const loadingButton = screen.getByRole('button', {
      name: 'Giriş yapılıyor...',
    });
    expect(loadingButton).toBeDisabled();
    expect(loadingButton).toHaveAttribute('aria-busy', 'true');

    await act(async () => {
      rejectFirstRequest?.(new TypeError('Failed to fetch'));
    });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Sunucuya erişilemedi');

    await user.click(screen.getByRole('button', { name: 'Tekrar Dene' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ana Ekran' }),
    ).toBeInTheDocument();
    expect(
      fetchSpy.mock.calls.filter((call) => call[0] === '/api/auth/login'),
    ).toHaveLength(2);
    expect(
      fetchSpy.mock.calls.some((call) => call[0] === '/api/me'),
    ).toBe(true);
  });

  it('oturum yokken korumalı sayfaya erişimi engelleyip /login ekranına yönlendirir', async () => {
    render(<App initialPath="/programs" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Giriş Yap' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Programlarım')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(window.location.pathname).toBe('/login');
    });
  });

  it('oturum açıkken /login veya /register ekranlarına gidilmesini engelleyip Ana Ekrana yönlendirir', async () => {
    render(<App initialPath="/login" initialSession={SAMPLE_SESSION} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Ana Ekran' }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
    });
  });

  it('korunan API isteğinden 401 döndüğünde bellekteki oturumu temizler ve /login ekranına yönlendirir', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse(
        {
          status: 401,
          title: 'Yetkisiz erişim',
          detail: 'Bu kaynağa erişmek için giriş yapmalısınız.',
          errorCode: 'unauthorized',
        },
        401,
      ),
    );

    render(<App initialPath="/programs" initialSession={SAMPLE_SESSION} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Programlarım' }),
    ).toBeInTheDocument();

    await act(async () => {
      await expect(getCurrentProfile()).rejects.toThrow();
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Giriş Yap' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Oturumunuzun süresi doldu',
    );
    expect(window.location.pathname).toBe('/login');
  });

  it('Çıkış Yap (logout) işleminde oturumu temizler ve /login ekranına yönlendirir', async () => {
    const user = userEvent.setup();
    render(<App initialPath="/" initialSession={SAMPLE_SESSION} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Ana Ekran' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Çıkış Yap' }));

    expect(
      screen.getByRole('heading', { level: 1, name: 'Giriş Yap' }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
