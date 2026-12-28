import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { UserProfileDto } from '@/api/types';
import { App } from '@/App';
import type { AuthSession } from '@/app/authContextStore';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const INITIAL_USER: UserProfileDto = {
  id: '77777777-7777-7777-7777-777777777777',
  email: 'omer@fittrack.local',
  displayName: 'Ömer Berat',
};

const TEST_SESSION: AuthSession = {
  accessToken: 'profile-test-jwt',
  expiresAtUtc: '2026-12-29T02:00:00Z',
  user: INITIAL_USER,
};

describe('Profil Ekranı (M01 – GET/PATCH /api/me)', () => {
  it('GET /api/me ile profil bilgilerini yükler ve e-postayı salt-okunur gösterir', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(INITIAL_USER, 200));

    render(<App initialPath="/profile" initialSession={TEST_SESSION} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Profil' }),
    ).toBeInTheDocument();

    const emailInput = await screen.findByLabelText('E-posta');
    expect(emailInput).toHaveValue('omer@fittrack.local');
    expect(emailInput).toBeDisabled();

    const displayNameInput = screen.getByLabelText(/Görünen Ad/);
    expect(displayNameInput).toHaveValue('Ömer Berat');

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/me',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer profile-test-jwt',
        }),
      }),
    );
  });

  it('boş veya 100 karakteri aşan görünen ad gönderimini engeller', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(INITIAL_USER, 200));

    render(<App initialPath="/profile" initialSession={TEST_SESSION} />);
    const input = await screen.findByLabelText(/Görünen Ad/);

    await user.clear(input);
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(screen.getByText('Görünen ad zorunludur.')).toBeInTheDocument();

    await user.type(input, 'A'.repeat(101));
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(
      screen.getByText('Görünen ad en fazla 100 karakter olabilir.'),
    ).toBeInTheDocument();

    const patchCalls = fetchSpy.mock.calls.filter(
      (call) => call[0] === '/api/me' && call[1]?.method === 'PATCH',
    );
    expect(patchCalls).toHaveLength(0);
  });

  it('PATCH /api/me ile görünen adı günceller ve üst kullanıcı alanına anında yansıtır', async () => {
    const user = userEvent.setup();
    const updatedUser: UserProfileDto = {
      ...INITIAL_USER,
      displayName: 'Ömer Berat Kaygısız',
    };

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(INITIAL_USER, 200))
      .mockResolvedValueOnce(jsonResponse(updatedUser, 200));

    render(<App initialPath="/profile" initialSession={TEST_SESSION} />);
    const input = await screen.findByLabelText(/Görünen Ad/);

    await user.clear(input);
    await user.type(input, 'Ömer Berat Kaygısız');
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Profil güncellendi.',
    );
    expect(screen.getByText('Ömer Berat Kaygısız')).toBeInTheDocument();

    const patchCall = fetchSpy.mock.calls.find(
      (call) => call[0] === '/api/me' && call[1]?.method === 'PATCH',
    );
    expect(JSON.parse(String(patchCall?.[1]?.body))).toEqual({
      displayName: 'Ömer Berat Kaygısız',
    });
  });

  it('yükleme ve güncelleme API hatalarını ErrorBanner ve alan hatasıyla yönetir', async () => {
    const user = userEvent.setup();
    let getAttempt = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';

      if (url === '/api/me' && method === 'GET') {
        getAttempt += 1;
        if (getAttempt === 1) {
          return jsonResponse(
            { status: 500, detail: 'Profil servisine erişilemedi.' },
            500,
          );
        }
        return jsonResponse(INITIAL_USER, 200);
      }

      if (url === '/api/me' && method === 'PATCH') {
        return jsonResponse(
          {
            status: 400,
            title: 'Doğrulama hatası',
            detail: 'Görünen ad geçersiz.',
            errors: {
              displayName: ['Görünen ad 1 ile 100 karakter arasında olmalıdır.'],
            },
          },
          400,
        );
      }

      return jsonResponse({}, 404);
    });

    render(<App initialPath="/profile" initialSession={TEST_SESSION} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Profil servisine erişilemedi.',
    );

    await user.click(screen.getByRole('button', { name: 'Tekrar Dene' }));
    await screen.findByLabelText(/Görünen Ad/);

    await user.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(
      await screen.findByText(
        'Görünen ad 1 ile 100 karakter arasında olmalıdır.',
      ),
    ).toBeInTheDocument();
  });

  it('Profil ekranında Çıkış Yap yalnızca üst barda tek noktada görünür ve oturumu temizleyip /login ekranına yönlendirir', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse(INITIAL_USER, 200),
    );

    render(<App initialPath="/profile" initialSession={TEST_SESSION} />);
    await screen.findByLabelText(/Görünen Ad/);

    const logoutButtons = screen.getAllByRole('button', { name: 'Çıkış Yap' });
    expect(logoutButtons).toHaveLength(1);

    await user.click(logoutButtons[0]!);

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Giriş Yap' }),
      ).toBeInTheDocument();
    });
  });
});
