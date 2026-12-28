export type AppRoutePath =
  | '/'
  | '/programs'
  | '/programs/new'
  | '/exercises'
  | '/calendar'
  | '/activities/new'
  | '/history'
  | '/stats'
  | '/profile'
  | '/login'
  | '/register';

export interface RouteDefinition {
  path: AppRoutePath;
  label: string;
  title: string;
  description: string;
  targetPhase: string;
}

export const ROUTE_DEFINITIONS: Record<AppRoutePath, RouteDefinition> = {
  '/': {
    path: '/',
    label: 'Ana Ekran',
    title: 'Ana Ekran',
    description:
      'Kayıtlı programlar, haftalık takvim, son aktiviteler ve özet görünümü bu alanda yer alacaktır.',
    targetPhase: 'Faz 6',
  },
  '/programs': {
    path: '/programs',
    label: 'Programlar',
    title: 'Programlarım',
    description:
      'Kişisel antrenman programlarını listeleme, düzenleme ve arşivleme ekranı.',
    targetPhase: 'Faz 4',
  },
  '/programs/new': {
    path: '/programs/new',
    label: 'Program Oluştur',
    title: 'Program Oluştur',
    description:
      'Yeni antrenman programı oluşturma ve egzersiz sırası belirleme formu.',
    targetPhase: 'Faz 4',
  },
  '/exercises': {
    path: '/exercises',
    label: 'Egzersizler',
    title: 'Egzersiz Kütüphanesi',
    description:
      'Egzersiz arama, kategori filtresi ve kişisel özel egzersiz ekleme ekranı.',
    targetPhase: 'Faz 3',
  },
  '/calendar': {
    path: '/calendar',
    label: 'Takvim',
    title: 'Takvim ve Planlar',
    description:
      'Programları tarihlere planlama, plan iptali ve planlı aktiviteye geçiş ekranı.',
    targetPhase: 'Faz 5',
  },
  '/activities/new': {
    path: '/activities/new',
    label: 'Aktivite Kaydet',
    title: 'Aktivite Kaydet',
    description:
      'Planlı veya bağımsız gerçekleşen spor aktivitesi kayıt formu.',
    targetPhase: 'Faz 5',
  },
  '/history': {
    path: '/history',
    label: 'Geçmiş',
    title: 'Aktivite Geçmişi',
    description:
      'Tarih aralığına göre kişisel aktivite kayıtlarını inceleme, düzenleme ve silme ekranı.',
    targetPhase: 'Faz 6',
  },
  '/stats': {
    path: '/stats',
    label: 'İstatistikler',
    title: 'İstatistikler',
    description:
      'Seçili tarih aralığına göre aktivite kayıt adetleri ve kategori dağılımı.',
    targetPhase: 'Faz 6',
  },
  '/profile': {
    path: '/profile',
    label: 'Profil',
    title: 'Profil',
    description:
      'Kullanıcı profil adını düzenleme ve oturum kapatma ekranı.',
    targetPhase: 'Faz 2',
  },
  '/login': {
    path: '/login',
    label: 'Giriş',
    title: 'Giriş Yap',
    description: 'Mevcut hesap ile oturum açma ekranı.',
    targetPhase: 'Faz 2',
  },
  '/register': {
    path: '/register',
    label: 'Kayıt Ol',
    title: 'Kayıt Ol',
    description: 'Yeni kullanıcı hesabı oluşturma ekranı.',
    targetPhase: 'Faz 2',
  },
};

export const PRIMARY_NAV_ITEMS: RouteDefinition[] = [
  ROUTE_DEFINITIONS['/'],
  ROUTE_DEFINITIONS['/programs'],
  ROUTE_DEFINITIONS['/exercises'],
  ROUTE_DEFINITIONS['/calendar'],
  ROUTE_DEFINITIONS['/history'],
  ROUTE_DEFINITIONS['/stats'],
  ROUTE_DEFINITIONS['/profile'],
];

export const QUICK_ACTION_ITEMS: RouteDefinition[] = [
  ROUTE_DEFINITIONS['/programs/new'],
  ROUTE_DEFINITIONS['/activities/new'],
];

export const MOBILE_BOTTOM_NAV_ITEMS: RouteDefinition[] = [
  ROUTE_DEFINITIONS['/'],
  ROUTE_DEFINITIONS['/programs'],
  ROUTE_DEFINITIONS['/calendar'],
  ROUTE_DEFINITIONS['/history'],
];

export const MOBILE_DRAWER_NAV_ITEMS: RouteDefinition[] = [
  ROUTE_DEFINITIONS['/exercises'],
  ROUTE_DEFINITIONS['/stats'],
  ROUTE_DEFINITIONS['/profile'],
];

function stripQuery(pathname: string): string {
  const pathOnly = pathname.split('?')[0] ?? '/';
  return pathOnly.length > 1 ? pathOnly.replace(/\/+$/, '') : '/';
}

export function getSearchParams(pathWithQuery: string): URLSearchParams {
  const queryIndex = pathWithQuery.indexOf('?');
  if (queryIndex === -1) {
    return new URLSearchParams();
  }
  return new URLSearchParams(pathWithQuery.slice(queryIndex + 1));
}

export function matchProgramEditPath(pathname: string): string | null {
  const normalized = stripQuery(pathname);
  const match = /^\/programs\/([^/]+)\/edit$/.exec(normalized);
  if (!match) {
    return null;
  }
  return decodeURIComponent(match[1]);
}

export function matchActivityEditPath(pathname: string): string | null {
  const normalized = stripQuery(pathname);
  const match = /^\/activities\/([^/]+)\/edit$/.exec(normalized);
  if (!match) {
    return null;
  }
  return decodeURIComponent(match[1]);
}

export function resolveRoute(pathname: string): RouteDefinition {
  const normalized = stripQuery(pathname);
  if (matchProgramEditPath(normalized)) {
    return {
      path: '/programs',
      label: 'Programlar',
      title: 'Program Düzenle',
      description: 'Mevcut programı güncelle.',
      targetPhase: 'Faz 4',
    };
  }
  if (matchActivityEditPath(normalized)) {
    return {
      path: '/history',
      label: 'Geçmiş',
      title: 'Aktivite Düzenle',
      description: 'Aktivite kaydını güncelle.',
      targetPhase: 'Faz 6',
    };
  }
  if (normalized in ROUTE_DEFINITIONS) {
    return ROUTE_DEFINITIONS[normalized as AppRoutePath];
  }
  return ROUTE_DEFINITIONS['/'];
}
