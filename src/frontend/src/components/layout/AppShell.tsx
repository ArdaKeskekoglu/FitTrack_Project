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
import {
  BrandMark,
  ChevronRightIcon,
  CloseIcon,
  LogoutIcon,
  MenuIcon,
  NavRouteIcon,
} from './NavIcons';

export interface AppShellProps {
  children: ReactNode;
}

function getUserInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'FT';
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export function AppShell({ children }: AppShellProps) {
  const { currentPath, navigate } = useNavigation();
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const activeRoute = resolveRoute(currentPath);

  const isDrawerRouteActive =
    MOBILE_DRAWER_NAV_ITEMS.some((item) => item.path === activeRoute.path) ||
    QUICK_ACTION_ITEMS.some((item) => item.path === activeRoute.path);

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
    <div className="ft-app-bg min-h-screen overflow-x-hidden text-ink">
      <a
        href="#main-content"
        className="ft-btn-primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Ana içeriğe geç
      </a>

      <div className="md:flex md:min-h-screen">
        {/* Masaüstü Fresh Mint & Cool Pearl Sol Sidebar Navigasyon */}
        <aside
          aria-label="Ana navigasyon"
          className="ft-sidebar hidden border-r border-[#C8E4E1] bg-[#E4F4F0] text-ink md:flex md:w-64 md:shrink-0 md:flex-col"
        >
          {/* Marka Alanı */}
          <div className="flex h-14 items-center border-b border-[#C8E4E1]/80 px-5">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="group flex min-h-[44px] items-center gap-3 rounded-xl pr-2 transition-opacity duration-ui ease-out hover:opacity-95 focus-visible:outline-none focus-visible:shadow-focus-emerald"
            >
              <BrandMark className="h-8 w-8 transition-transform duration-ui ease-out group-hover:scale-[1.04]" />
              <span className="text-[17px] font-semibold tracking-tight text-brand-700">
                FitTrack
              </span>
            </a>
          </div>

          {/* Ana Menü ve Hızlı Erişim */}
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
                        'group relative flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm transition-all duration-ui ease-out focus-visible:outline-none focus-visible:shadow-focus-emerald',
                        isActive
                          ? 'bg-gradient-to-r from-[#D9F4F0] via-[#ECF9F7] to-surface font-semibold text-brand-700 shadow-[0_3px_12px_-5px_rgba(21,159,155,0.24),inset_0_1px_0_rgba(255,255,255,0.95)] ring-1 ring-[#38C6BB]/35'
                          : 'font-medium text-ink hover:bg-surface/75 hover:text-brand-700',
                      ].join(' ')}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-r-full bg-gradient-to-b from-[#38C6BB] via-[#159F9B] to-[#C7A66B]"
                        />
                      )}
                      <NavRouteIcon
                        path={item.path}
                        className={[
                          'h-[18px] w-[18px] transition-colors duration-ui ease-out',
                          isActive
                            ? 'text-brand-600'
                            : 'text-brand-600/85 group-hover:text-brand-600',
                        ].join(' ')}
                      />
                      <span className="truncate">{item.label}</span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 border-t border-[#C8E4E1]/80 pt-4">
              <p className="ft-overline px-3">Hızlı Erişim</p>
              <ul className="mt-2.5 space-y-2">
                {QUICK_ACTION_ITEMS.map((item) => {
                  const isActive = activeRoute.path === item.path;
                  return (
                    <li key={item.path}>
                      <a
                        href={item.path}
                        onClick={(e) => handleLinkClick(e, item.path)}
                        aria-current={isActive ? 'page' : undefined}
                        className={[
                          'flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-all duration-ui ease-out focus-visible:outline-none focus-visible:shadow-focus-emerald',
                          isActive
                            ? 'ft-btn-primary border-[#116F70]/25 text-white'
                            : 'border-[#38C6BB]/45 bg-surface text-brand-700 shadow-sm hover:border-[#159F9B] hover:bg-[#EAF8F7] hover:shadow-[0_4px_14px_-4px_rgba(56,198,187,0.28)]',
                        ].join(' ')}
                      >
                        <NavRouteIcon path={item.path} className="h-4 w-4" />
                        <span>{item.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>

          {/* Sidebar Bütünleşik Kullanıcı Profil Alanı */}
          {user && (
            <div className="border-t border-[#C8E4E1]/80 bg-[#DCF1EC]/75 p-3">
              <a
                href="/profile"
                onClick={(e) => handleLinkClick(e, '/profile')}
                aria-label="Profil ayarlarına git"
                className={[
                  'group flex min-h-[44px] items-center gap-3 rounded-xl border px-2.5 py-2 transition-all duration-ui ease-out focus-visible:outline-none focus-visible:shadow-focus-emerald',
                  activeRoute.path === '/profile'
                    ? 'border-[#38C6BB]/40 bg-surface shadow-sm'
                    : 'border-transparent hover:border-[#C8E4E1] hover:bg-surface/95 hover:shadow-sm',
                ].join(' ')}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E7F2F8] to-[#D5EFE7] text-xs font-semibold tracking-wide text-brand-700 ring-1 ring-[#38C6BB]/45"
                >
                  {getUserInitials(user.displayName)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">
                    {user.displayName}
                  </span>
                  <span className="block truncate text-xs text-ink-muted">
                    {user.email}
                  </span>
                </span>
                <ChevronRightIcon className="h-4 w-4 text-brand-600 transition-transform duration-ui ease-out group-hover:translate-x-0.5 group-hover:text-brand-500" />
              </a>
            </div>
          )}
        </aside>

        {/* Sağ İçerik Sütunu */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          {/* Kompakt Üst Bar */}
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#D4E8E8] bg-surface/95 px-4 shadow-[0_1px_12px_-6px_rgba(17,111,112,0.10)] backdrop-blur-sm md:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <a
                href="/"
                onClick={(e) => handleLinkClick(e, '/')}
                className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl text-base font-semibold tracking-tight text-brand-700 focus-visible:outline-none focus-visible:shadow-focus-emerald md:hidden"
              >
                <BrandMark className="h-7 w-7" />
                <span>FitTrack</span>
              </a>

              <span className="hidden truncate border-l border-[#D4E8E8] pl-2.5 text-xs font-medium text-ink-muted sm:inline md:hidden">
                {activeRoute.title}
              </span>

              <div className="hidden min-w-0 items-center gap-2.5 md:flex">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full bg-brand-600"
                />
                <span className="truncate text-sm font-semibold tracking-tight text-ink">
                  {activeRoute.title}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={logout}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#D8EAE8] bg-surface px-3 text-sm font-medium text-ink shadow-sm transition-all duration-ui ease-out hover:border-brand-500/60 hover:bg-brand-50/55 hover:text-brand-700 focus-visible:outline-none focus-visible:shadow-focus-emerald"
              >
                <LogoutIcon className="h-4 w-4 text-ink-muted" />
                <span>Çıkış Yap</span>
              </button>

              <button
                type="button"
                onClick={toggleMobileMenu}
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-menu-drawer"
                aria-label={
                  isMobileMenuOpen ? 'Mobil menüyü kapat' : 'Mobil menüyü aç'
                }
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D8EAE8] bg-surface text-ink shadow-sm transition-colors duration-ui ease-out hover:border-brand-500/60 hover:bg-brand-50/55 focus-visible:outline-none focus-visible:shadow-focus-emerald md:hidden"
              >
                {isMobileMenuOpen ? (
                  <CloseIcon className="h-5 w-5" />
                ) : (
                  <MenuIcon className="h-5 w-5" />
                )}
              </button>
            </div>
          </header>

          {/* Ana İçerik Bölgesi */}
          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 px-4 py-5 pb-24 md:px-8 md:py-7 md:pb-8"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Mobil Sabit 5 Öğeli Alt Navigasyon (Aqua Pearl) */}
      <nav
        aria-label="Mobil alt navigasyon"
        className="ft-sidebar fixed inset-x-0 bottom-0 z-20 border-t border-[#D8EAE8] bg-[#F4F8F7] pb-[env(safe-area-inset-bottom)] text-ink shadow-[0_-4px_18px_-6px_rgba(21,159,155,0.14)] md:hidden"
      >
        <ul className="grid grid-cols-5 gap-1 px-1.5 py-1">
          {MOBILE_BOTTOM_NAV_ITEMS.map((item) => {
            const isActive = activeRoute.path === item.path;
            return (
              <li key={item.path} className="min-w-0">
                <a
                  href={item.path}
                  onClick={(e) => handleLinkClick(e, item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'relative flex min-h-[54px] min-w-[44px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] leading-tight transition-all duration-ui ease-out focus-visible:outline-none focus-visible:shadow-focus-emerald',
                    isActive
                      ? 'bg-[#D5F4EE] font-semibold text-brand-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]'
                      : 'font-medium text-ink-muted hover:bg-surface/80 hover:text-brand-700',
                  ].join(' ')}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 h-[2.5px] w-6 rounded-full bg-champagne-500"
                    />
                  )}
                  <NavRouteIcon
                    path={item.path}
                    className={[
                      'h-[18px] w-[18px]',
                      isActive ? 'text-brand-600' : 'text-brand-500',
                    ].join(' ')}
                  />
                  <span className="max-w-full truncate">{item.label}</span>
                </a>
              </li>
            );
          })}
          <li className="min-w-0">
            <button
              type="button"
              onClick={toggleMobileMenu}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu-drawer"
              className={[
                'relative flex min-h-[54px] w-full min-w-[44px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] leading-tight transition-all duration-ui ease-out focus-visible:outline-none focus-visible:shadow-focus-emerald',
                isMobileMenuOpen || isDrawerRouteActive
                  ? 'bg-[#D5F4EE] font-semibold text-brand-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]'
                  : 'font-medium text-ink-muted hover:bg-surface/80 hover:text-brand-700',
              ].join(' ')}
            >
              {(isMobileMenuOpen || isDrawerRouteActive) && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 h-[2.5px] w-6 rounded-full bg-champagne-500"
                />
              )}
              <MenuIcon
                className={[
                  'h-[18px] w-[18px]',
                  isMobileMenuOpen || isDrawerRouteActive
                    ? 'text-brand-600'
                    : 'text-brand-500',
                ].join(' ')}
              />
              <span className="max-w-full truncate">Menü</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Mobil Açılır Menü Çekmecesi (Aqua Pearl) */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-30 md:hidden">
          <div
            aria-hidden="true"
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 animate-backdrop-in bg-ink/30 backdrop-blur-[2px]"
          />
          <div
            id="mobile-menu-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobil menü"
            className="ft-sidebar fixed inset-y-0 right-0 z-40 flex w-72 max-w-[85vw] animate-drawer-in flex-col border-l border-[#D8EAE8] bg-[#F4F8F7] text-ink shadow-modal"
          >
            <div className="flex h-14 items-center justify-between border-b border-[#D8EAE8] px-4">
              <span className="ft-section-title">Diğer Ekranlar</span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Menüyü kapat"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D8EAE8] bg-surface px-3 text-sm font-medium text-ink transition-colors duration-ui ease-out hover:border-brand-500/60 hover:bg-brand-50/55 focus-visible:outline-none focus-visible:shadow-focus-emerald"
              >
                Kapat
              </button>
            </div>

            <nav
              aria-label="Mobil çekmece menüsü"
              className="flex-1 overflow-y-auto p-4"
            >
              <p className="ft-overline px-3">Bölümler</p>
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
                          'relative flex min-h-[44px] items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-all duration-ui ease-out focus-visible:outline-none focus-visible:shadow-focus-emerald',
                          isActive
                            ? 'border-brand-500/40 bg-gradient-to-r from-[#D5F4EE] via-[#E8F8F6] to-surface font-semibold text-brand-700 shadow-sm'
                            : 'border-transparent font-medium text-ink hover:border-[#D8EAE8] hover:bg-surface/90 hover:text-brand-700',
                        ].join(' ')}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-gradient-to-b from-brand-500 via-brand-600 to-champagne-500"
                          />
                        )}
                        <NavRouteIcon
                          path={item.path}
                          className={[
                            'h-[18px] w-[18px]',
                            isActive ? 'text-brand-600' : 'text-brand-500',
                          ].join(' ')}
                        />
                        <span>{item.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>

              <p className="ft-overline mt-6 px-3">Hızlı Erişim</p>
              <ul className="mt-2.5 space-y-2">
                {QUICK_ACTION_ITEMS.map((item) => {
                  const isActive = activeRoute.path === item.path;
                  return (
                    <li key={item.path}>
                      <a
                        href={item.path}
                        onClick={(e) => handleLinkClick(e, item.path)}
                        aria-current={isActive ? 'page' : undefined}
                        className={[
                          'flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-all duration-ui ease-out focus-visible:outline-none focus-visible:shadow-focus-emerald',
                          isActive
                            ? 'ft-btn-primary border-[#116F70]/25 text-white'
                            : 'border-[#38C6BB]/45 bg-surface text-brand-700 shadow-sm hover:border-[#159F9B] hover:bg-[#EAF8F7]',
                        ].join(' ')}
                      >
                        <NavRouteIcon path={item.path} className="h-4 w-4" />
                        <span>{item.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
