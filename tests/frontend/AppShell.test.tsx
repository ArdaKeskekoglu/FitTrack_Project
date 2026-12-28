import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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

describe('App ve Responsive Navigasyon (Faz 1 İskelet)', () => {
  it('oturumlu kullanıcı için uygulamayı ve Ana Ekran yerleşimini başarıyla render eder', () => {
    render(<App initialPath="/" initialSession={TEST_SESSION} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Ana Ekran' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Haftalık Takvim')).toBeInTheDocument();
    expect(
      screen.getByText('Kayıtlı Programlar ve Son Aktiviteler'),
    ).toBeInTheDocument();
    expect(screen.getByText('Test Kullanıcısı')).toBeInTheDocument();
  });

  it('masaüstü ana navigasyonunda tüm MVP bölümlerini ve hızlı erişim bağlantılarını gösterir', () => {
    render(<App initialPath="/" initialSession={TEST_SESSION} />);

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

  it('mobil alt navigasyonda 4 ana sayfa bağlantısı ve Menü düğmesi ile toplam 5 öğe sunar', () => {
    render(<App initialPath="/" initialSession={TEST_SESSION} />);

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
      within(drawer).getByRole('link', { name: 'İstatistikler' }),
    );

    expect(
      screen.queryByRole('dialog', { name: 'Mobil menü' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'İstatistikler' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('İstatistikler ekranı hazırlanıyor'),
    ).toBeInTheDocument();
  });
});
