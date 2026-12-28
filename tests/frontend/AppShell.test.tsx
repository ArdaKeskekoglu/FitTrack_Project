import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '@/App';
import type { AuthSession } from '@/app/authContextStore';

const TEST_SESSION: AuthSession = {
  accessToken: 'test-in-memory-jwt',
  expiresAtUtc: '2026-12-28T19:00:00Z',
  user: {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'test@fittrack.local',
    displayName: 'Test Kullanıcısı',
  },
};

function mockDefaultApi() {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input.toString();
    if (url === '/api/me') {
      return new Response(JSON.stringify(TEST_SESSION.user), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.startsWith('/api/stats')) {
      return new Response(
        JSON.stringify({
          from: null,
          to: null,
          totalActivities: 1,
          totalExerciseItems: 1,
          categoryDistribution: [
            { categoryName: 'Kuvvet', exerciseItemCount: 1, activityCount: 1 },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

describe('App ve Responsive Navigasyon (Faz 1 İskelet)', () => {
  beforeEach(() => {
    mockDefaultApi();
  });

  it('oturumlu kullanıcı için uygulamayı ve Ana Ekran yerleşimini başarıyla render eder', async () => {
    render(<App initialPath="/" initialSession={TEST_SESSION} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Ana Ekran' }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Haftalık Takvim' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Kayıtlı Programlar' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Son Aktiviteler' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Test Kullanıcısı')).toBeInTheDocument();
  });

  it('masaüstü ana navigasyonunda tüm MVP bölümlerini ve hızlı erişim bağlantılarını gösterir', async () => {
    render(<App initialPath="/" initialSession={TEST_SESSION} />);
    await screen.findByRole('heading', { level: 2, name: 'Haftalık Takvim' });

    const desktopNav = screen.getByRole('navigation', {
      name: 'Masaüstü menü',
    });

    const expectedSections = [
      'Ana Ekran',
      'Programlar',
      'Egzersizler',
      'Takvim',
      'Geçmiş',
      'İstatistikler',
      'Profil',
      'Program Oluştur',
      'Aktivite Kaydet',
    ];

    for (const label of expectedSections) {
      expect(
        within(desktopNav).getByRole('link', { name: label }),
      ).toBeInTheDocument();
    }

    expect(
      within(desktopNav).getByRole('link', { name: 'Ana Ekran' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('mobil alt navigasyonda 4 ana sayfa bağlantısı ve Menü düğmesi ile toplam 5 öğe sunar', async () => {
    render(<App initialPath="/" initialSession={TEST_SESSION} />);
    await screen.findByRole('heading', { level: 2, name: 'Haftalık Takvim' });

    const mobileBottomNav = screen.getByRole('navigation', {
      name: 'Mobil alt navigasyon',
    });

    expect(
      within(mobileBottomNav).getByRole('link', { name: 'Ana Ekran' }),
    ).toBeInTheDocument();
    expect(
      within(mobileBottomNav).getByRole('link', { name: 'Programlar' }),
    ).toBeInTheDocument();
    expect(
      within(mobileBottomNav).getByRole('link', { name: 'Takvim' }),
    ).toBeInTheDocument();
    expect(
      within(mobileBottomNav).getByRole('link', { name: 'Geçmiş' }),
    ).toBeInTheDocument();
    expect(
      within(mobileBottomNav).getByRole('button', { name: 'Menü' }),
    ).toBeInTheDocument();
  });

  it('mobil açılır menüyü açar, diğer MVP ekranlarını gösterir ve Kapat / Escape ile kapatır', async () => {
    const user = userEvent.setup();
    render(<App initialPath="/" initialSession={TEST_SESSION} />);

    expect(
      screen.queryByRole('dialog', { name: 'Mobil menü' }),
    ).not.toBeInTheDocument();

    const mobileBottomNav = screen.getByRole('navigation', {
      name: 'Mobil alt navigasyon',
    });
    const menuButton = within(mobileBottomNav).getByRole('button', {
      name: 'Menü',
    });

    await user.click(menuButton);

    const drawer = screen.getByRole('dialog', { name: 'Mobil menü' });
    expect(drawer).toBeInTheDocument();
    expect(menuButton).toHaveAttribute('aria-expanded', 'true');

    for (const label of [
      'Egzersizler',
      'İstatistikler',
      'Profil',
      'Program Oluştur',
      'Aktivite Kaydet',
    ]) {
      expect(
        within(drawer).getByRole('link', { name: label }),
      ).toBeInTheDocument();
    }

    await user.click(
      within(drawer).getByRole('button', { name: 'Menüyü kapat' }),
    );
    expect(
      screen.queryByRole('dialog', { name: 'Mobil menü' }),
    ).not.toBeInTheDocument();

    await user.click(menuButton);
    expect(
      screen.getByRole('dialog', { name: 'Mobil menü' }),
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(
      screen.queryByRole('dialog', { name: 'Mobil menü' }),
    ).not.toBeInTheDocument();
  });

  it('navigasyon bağlantısına tıklandığında ilgili sayfa iskeletine geçer ve mobil menüyü kapatır', async () => {
    const user = userEvent.setup();
    render(<App initialPath="/" initialSession={TEST_SESSION} />);

    const mobileBottomNav = screen.getByRole('navigation', {
      name: 'Mobil alt navigasyon',
    });
    await user.click(
      within(mobileBottomNav).getByRole('button', { name: 'Menü' }),
    );

    const drawer = screen.getByRole('dialog', { name: 'Mobil menü' });
    await user.click(
      within(drawer).getByRole('link', { name: 'Profil' }),
    );

    expect(
      screen.queryByRole('dialog', { name: 'Mobil menü' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Profil' }),
    ).toBeInTheDocument();
    expect(await screen.findByLabelText(/Görünen Ad/)).toHaveValue(
      'Test Kullanıcısı',
    );
  });

  it('Çıkış Yap işlemini kabuk içinde yalnızca tek yerde gösterir ve sidebar profil alanıyla /profile ekranına geçer', async () => {
    const user = userEvent.setup();
    render(<App initialPath="/" initialSession={TEST_SESSION} />);
    await screen.findByRole('heading', { level: 2, name: 'Haftalık Takvim' });

    expect(
      screen.getAllByRole('button', { name: 'Çıkış Yap' }),
    ).toHaveLength(1);

    const mobileBottomNav = screen.getByRole('navigation', {
      name: 'Mobil alt navigasyon',
    });
    await user.click(within(mobileBottomNav).getByRole('button', { name: 'Menü' }));

    // Mobil çekmece açıkken de kabuk içinde ikinci bir Çıkış Yap butonu olmamalıdır
    expect(
      screen.getAllByRole('button', { name: 'Çıkış Yap' }),
    ).toHaveLength(1);

    const sidebar = screen.getByRole('complementary', {
      name: 'Ana navigasyon',
    });
    expect(within(sidebar).getByText('Test Kullanıcısı')).toBeInTheDocument();
    expect(
      within(sidebar).getByText('test@fittrack.local'),
    ).toBeInTheDocument();

    await user.click(
      within(sidebar).getByRole('link', { name: 'Profil ayarlarına git' }),
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Profil' }),
    ).toBeInTheDocument();
  });
});
