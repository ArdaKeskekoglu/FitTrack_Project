import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import {
  MOBILE_BOTTOM_NAV_ITEMS,
  MOBILE_DRAWER_NAV_ITEMS,
  PRIMARY_NAV_ITEMS,
  QUICK_ACTION_ITEMS,
  resolveRoute,
  type AppRoutePath,
} from '@/app/routes';
import { useAuth } from '@/app/useAuth';
import { useNavigation } from '@/app/useNavigation';

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { currentPath, navigate } = useNavigation();
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const activeRoute = resolveRoute(currentPath);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  const handleLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    path: AppRoutePath,
  ) => {
    event.preventDefault();
    navigate(path);
    setIsMobileMenuOpen(false);
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Ana içeriğe geç
      </a>

      <div className="md:flex md:min-h-screen">
        {/* Masaüstü Sol Sidebar Navigasyon */}
        <aside
          aria-label="Ana navigasyon"
          className="hidden border-r border-slate-200 bg-white md:flex md:w-64 md:shrink-0 md:flex-col"
        >
          <div className="flex h-16 items-center border-b border-slate-200 px-6">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="flex min-h-[44px] items-center gap-2 text-lg font-bold tracking-tight text-brand-700"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white"
              >
                FT
              </span>
              <span>FitTrack</span>
            </a>
          </div>

          <nav
            aria-label="Masaüstü menü"
            className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4"
          >
            <ul className="space-y-1">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const isActive = activeRoute.path === item.path;
                return (
                  <li key={item.path}>
                    <a
                      href={item.path}
                      onClick={(e) => handleLinkClick(e, item.path)}
                      aria-current={isActive ? 'page' : undefined}
                      className={[
                        'flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-brand-50 text-brand-800'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900',
                      ].join(' ')}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 border-t border-slate-200 pt-4">
              <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Hızlı Erişim
              </p>
              <ul className="mt-2 space-y-1.5">
                {QUICK_ACTION_ITEMS.map((item) => {
                  const isActive = activeRoute.path === item.path;
                  return (
                    <li key={item.path}>
                      <a
                        href={item.path}
                        onClick={(e) => handleLinkClick(e, item.path)}
                        aria-current={isActive ? 'page' : undefined}
                        className={[
                          'flex min-h-[44px] items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-brand-600 bg-white text-brand-700 hover:bg-brand-50',
                        ].join(' ')}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>
        </aside>

        {/* Sağ İçerik Sütunu */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          {/* Üst Çubuk (Mobilde sayfa çubuğu, Masaüstünde kullanıcı alanı) */}
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6">
            <div className="flex items-center gap-3">
              <a
                href="/"
                onClick={(e) => handleLinkClick(e, '/')}
                className="flex min-h-[44px] items-center gap-2 text-base font-bold text-brand-700 md:hidden"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white"
                >
                  FT
                </span>
                <span>FitTrack</span>
              </a>
              <span className="hidden text-sm font-medium text-slate-600 md:inline">
                {activeRoute.title}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {user && (
                <span className="hidden max-w-[180px] truncate text-sm font-medium text-slate-700 sm:inline">
                  {user.displayName}
                </span>
              )}

              <a
                href="/profile"
                onClick={(e) => handleLinkClick(e, '/profile')}
                aria-current={activeRoute.path === '/profile' ? 'page' : undefined}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Profil
              </a>

              <button
                type="button"
                onClick={logout}
                className="hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 md:inline-flex"
              >
                Çıkış Yap
              </button>

              <button
                type="button"
                onClick={toggleMobileMenu}
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-menu-drawer"
                aria-label={isMobileMenuOpen ? 'Mobil menüyü kapat' : 'Mobil menüyü aç'}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 md:hidden"
              >
                <span aria-hidden="true">{isMobileMenuOpen ? '✕' : '☰'}</span>
              </button>
            </div>
          </header>

          {/* Ana İçerik Bölgesi */}
          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-8"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Mobil Sabit 5 Öğeli Alt Navigasyon */}
      <nav
        aria-label="Mobil alt navigasyon"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white md:hidden"
      >
        <ul className="grid grid-cols-5">
          {MOBILE_BOTTOM_NAV_ITEMS.map((item) => {
            const isActive = activeRoute.path === item.path;
            return (
              <li key={item.path}>
                <a
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'flex min-h-[52px] flex-col items-center justify-center px-1 text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                  ].join(' ')}
                >
                  {item.label}
                </a>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={toggleMobileMenu}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu-drawer"
              className={[
                'flex min-h-[52px] w-full flex-col items-center justify-center px-1 text-xs font-medium transition-colors',
                isMobileMenuOpen
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
              ].join(' ')}
            >
              Menü
            </button>
          </li>
        </ul>
      </nav>

      {/* Mobil Açılır Menü Çekmecesi */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-30 md:hidden">
          <div
            aria-hidden="true"
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-900/40"
          />
          <div
            id="mobile-menu-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobil menü"
            className="fixed inset-y-0 right-0 z-40 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <span className="text-base font-semibold text-slate-900">
                Diğer Ekranlar
              </span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Menüyü kapat"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Kapat
              </button>
            </div>

            <nav
              aria-label="Mobil çekmece menüsü"
              className="flex-1 overflow-y-auto p-4"
            >
              <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Bölümler
              </p>
              <ul className="mt-2 space-y-1">
                {MOBILE_DRAWER_NAV_ITEMS.map((item) => {
                  const isActive = activeRoute.path === item.path;
                  return (
                    <li key={item.path}>
                      <a
                        href={item.path}
                        onClick={(e) => handleLinkClick(e, item.path)}
                        aria-current={isActive ? 'page' : undefined}
                        className={[
                          'flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-brand-50 text-brand-800'
                            : 'text-slate-700 hover:bg-slate-100',
                        ].join(' ')}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>

              <p className="mt-6 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Hızlı Erişim
              </p>
              <ul className="mt-2 space-y-1.5">
                {QUICK_ACTION_ITEMS.map((item) => {
                  const isActive = activeRoute.path === item.path;
                  return (
                    <li key={item.path}>
                      <a
                        href={item.path}
                        onClick={(e) => handleLinkClick(e, item.path)}
                        aria-current={isActive ? 'page' : undefined}
                        className={[
                          'flex min-h-[44px] items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-brand-600 bg-white text-brand-700 hover:bg-brand-50',
                        ].join(' ')}
                      >
                        {item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-6 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    logout();
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Çıkış Yap
                </button>
              </div>
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
