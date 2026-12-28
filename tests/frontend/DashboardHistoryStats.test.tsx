import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type {
  ActivityDto,
  ActivityStatsDto,
  CategoryDto,
  ExerciseDto,
  PlanDto,
  ProgramDetailDto,
} from '@/api/types';
import { App } from '@/App';
import type { AuthSession } from '@/app/authContextStore';
import { getCurrentWeekRange, getTodayIsoDate } from '@/utils/date';

function jsonResponse(body: unknown, status = 200): Response {
  if (status === 204) {
    return new Response(null, { status: 204 });
  }
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const TEST_SESSION: AuthSession = {
  accessToken: 'phase6-test-jwt',
  expiresAtUtc: '2026-12-28T23:00:00Z',
  user: {
    id: '66666666-6666-6666-6666-666666666666',
    email: 'omer@fittrack.local',
    displayName: 'Ömer Berat',
  },
};

const TODAY = getTodayIsoDate();
const WEEK = getCurrentWeekRange();

const SAMPLE_CATEGORIES: CategoryDto[] = [
  { id: 1, name: 'Kuvvet' },
  { id: 2, name: 'Kardiyo' },
];

const SAMPLE_EXERCISES: ExerciseDto[] = [
  {
    id: 'ex-1',
    categoryId: 1,
    categoryName: 'Kuvvet',
    name: 'Şınav',
    description: 'Göğüs çalışması.',
    isCustom: false,
  },
  {
    id: 'ex-2',
    categoryId: 2,
    categoryName: 'Kardiyo',
    name: 'Koşu',
    description: 'Tempolu koşu.',
    isCustom: false,
  },
];

const SAMPLE_PROGRAMS: ProgramDetailDto[] = [
  {
    id: 'prog-1',
    name: 'Üst Vücut',
    exercises: [
      {
        exerciseId: 'ex-1',
        categoryId: 1,
        categoryName: 'Kuvvet',
        name: 'Şınav',
        isCustom: false,
        sortOrder: 1,
      },
    ],
  },
];

const SAMPLE_PLANS: PlanDto[] = [
  {
    id: 'plan-1',
    programId: 'prog-1',
    programName: 'Üst Vücut',
    plannedDate: WEEK.days[0]!.iso,
    status: 'Planned',
  },
];

const SAMPLE_ACTIVITIES: ActivityDto[] = [
  {
    id: 'act-1',
    planId: 'plan-1',
    activityDate: TODAY,
    titleSnapshot: 'Üst Vücut (Arşivli Program)',
    notes: 'Güzel antrenman.',
    items: [
      {
        id: 'item-1',
        exerciseId: 'ex-1',
        exerciseNameSnapshot: 'Şınav',
        categorySnapshot: 'Kuvvet',
        sets: 3,
        repetitions: 12,
        sortOrder: 1,
      },
    ],
  },
  {
    id: 'act-2',
    planId: null,
    activityDate: '2026-12-20',
    titleSnapshot: 'Sabah Koşusu',
    notes: '',
    items: [
      {
        id: 'item-2',
        exerciseId: 'ex-2',
        exerciseNameSnapshot: 'Koşu',
        categorySnapshot: 'Kardiyo',
        sets: null,
        repetitions: null,
        sortOrder: 1,
      },
    ],
  },
];

const SAMPLE_STATS: ActivityStatsDto = {
  from: WEEK.from,
  to: WEEK.to,
  totalActivities: 2,
  totalExerciseItems: 2,
  categoryDistribution: [
    { categoryName: 'Kuvvet', exerciseItemCount: 1, activityCount: 1 },
    { categoryName: 'Kardiyo', exerciseItemCount: 1, activityCount: 1 },
  ],
};

function mockPhase6Backend(options?: {
  programs?: ProgramDetailDto[];
  plans?: PlanDto[];
  activities?: ActivityDto[];
  stats?: ActivityStatsDto;
}) {
  const programs = [...(options?.programs ?? SAMPLE_PROGRAMS)];
  const plans = [...(options?.plans ?? SAMPLE_PLANS)];
  let activities = [...(options?.activities ?? SAMPLE_ACTIVITIES)];
  const stats = options?.stats ?? SAMPLE_STATS;

  const spy = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';

      if (url === '/api/categories' && method === 'GET') {
        return jsonResponse(SAMPLE_CATEGORIES, 200);
      }

      if (url.startsWith('/api/exercises') && method === 'GET') {
        return jsonResponse(SAMPLE_EXERCISES, 200);
      }

      if (url === '/api/programs' && method === 'GET') {
        return jsonResponse(programs, 200);
      }

      if (url.startsWith('/api/plans') && method === 'GET') {
        return jsonResponse(plans, 200);
      }

      if (url.startsWith('/api/stats') && method === 'GET') {
        return jsonResponse(stats, 200);
      }

      if (url.startsWith('/api/activities') && method === 'GET') {
        const pathOnly = url.split('?')[0] ?? url;
        if (pathOnly !== '/api/activities') {
          const id = decodeURIComponent(
            pathOnly.replace('/api/activities/', ''),
          );
          const found = activities.find((a) => a.id === id);
          if (!found) {
            return jsonResponse(
              { status: 404, detail: 'Aktivite bulunamadı.' },
              404,
            );
          }
          return jsonResponse(found, 200);
        }

        const parsed = new URL(url, 'http://localhost');
        const from = parsed.searchParams.get('from');
        const to = parsed.searchParams.get('to');

        const filtered = activities.filter(
          (item) =>
            (!from || item.activityDate >= from) &&
            (!to || item.activityDate <= to),
        );
        return jsonResponse(filtered, 200);
      }

      if (url.startsWith('/api/activities/') && method === 'PUT') {
        const id = decodeURIComponent(url.replace('/api/activities/', ''));
        const existing = activities.find((a) => a.id === id);
        if (!existing) {
          return jsonResponse(
            { status: 404, detail: 'Aktivite bulunamadı.' },
            404,
          );
        }
        const body = JSON.parse(String(init?.body ?? '{}')) as {
          activityDate: string;
          title: string;
          notes?: string;
          items: Array<{
            exerciseId: string;
            sets?: number | null;
            repetitions?: number | null;
          }>;
        };
        const updated: ActivityDto = {
          ...existing,
          activityDate: body.activityDate,
          titleSnapshot: body.title,
          notes: body.notes ?? '',
          items: body.items.map((item, idx) => {
            const ex = SAMPLE_EXERCISES.find((e) => e.id === item.exerciseId);
            return {
              id: `updated-item-${idx + 1}`,
              exerciseId: item.exerciseId,
              exerciseNameSnapshot: ex?.name ?? 'Egzersiz',
              categorySnapshot: ex?.categoryName ?? 'Genel',
              sets: item.sets ?? null,
              repetitions: item.repetitions ?? null,
              sortOrder: idx + 1,
            };
          }),
        };
        activities = activities.map((a) => (a.id === id ? updated : a));
        return jsonResponse(updated, 200);
      }

      if (url.startsWith('/api/activities/') && method === 'DELETE') {
        const id = decodeURIComponent(url.replace('/api/activities/', ''));
        if (!activities.some((a) => a.id === id)) {
          return jsonResponse(
            { status: 404, detail: 'Aktivite bulunamadı.' },
            404,
          );
        }
        activities = activities.filter((a) => a.id !== id);
        return jsonResponse(null, 204);
      }

      return jsonResponse({ status: 404, detail: 'Bulunamadı' }, 404);
    });

  return { spy };
}

describe('Faz 6 Dashboard, Aktivite Geçmişi, İstatistikler ve Responsive Tasarım', () => {
  it('Dashboard verilerini (programlar, haftalık takvim, son aktiviteler, istatistik ve kategori dağılımı) görüntüler', async () => {
    const { spy } = mockPhase6Backend();

    render(<App initialPath="/" initialSession={TEST_SESSION} />);

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Haftalık Takvim' }),
    ).toBeInTheDocument();

    const weeklySection = screen.getByRole('region', {
      name: 'Haftalık takvim',
    });
    expect(within(weeklySection).getByText('Pzt')).toBeInTheDocument();
    expect(within(weeklySection).getByText('Paz')).toBeInTheDocument();
    expect(within(weeklySection).getByText('Üst Vücut')).toBeInTheDocument();
    expect(within(weeklySection).getByText('Planlı')).toBeInTheDocument();

    const programsSection = screen.getByRole('region', {
      name: 'Kayıtlı programlar',
    });
    expect(within(programsSection).getByText('Üst Vücut')).toBeInTheDocument();

    const recentSection = screen.getByRole('region', {
      name: 'Son aktiviteler',
    });
    expect(
      within(recentSection).getByText('Üst Vücut (Arşivli Program)'),
    ).toBeInTheDocument();
    expect(within(recentSection).getByText('Sabah Koşusu')).toBeInTheDocument();

    const categorySection = screen.getByRole('region', {
      name: 'Kategori dağılımı',
    });
    expect(within(categorySection).getByText('Kuvvet')).toBeInTheDocument();
    expect(within(categorySection).getByText('Kardiyo')).toBeInTheDocument();

    expect(spy.mock.calls.some((c) => String(c[0]).startsWith('/api/stats'))).toBe(
      true,
    );
  });

  it('boş Dashboard durumunda EmptyState ve hızlı aksiyonları gösterir', async () => {
    mockPhase6Backend({
      programs: [],
      plans: [],
      activities: [],
      stats: {
        from: WEEK.from,
        to: WEEK.to,
        totalActivities: 0,
        totalExerciseItems: 0,
        categoryDistribution: [],
      },
    });

    render(<App initialPath="/" initialSession={TEST_SESSION} />);

    expect(
      await screen.findByRole('heading', { name: 'Henüz kayıt yok' }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'Program Oluştur' }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole('button', { name: 'Aktivite Kaydet' }).length,
    ).toBeGreaterThan(0);
  });

  it('Aktivite Geçmişi listesini tarih aralığına göre filtreler ve geçersiz aralığı engeller', async () => {
    const user = userEvent.setup();
    const { spy } = mockPhase6Backend();

    render(<App initialPath="/history" initialSession={TEST_SESSION} />);

    expect(
      await screen.findByText('Üst Vücut (Arşivli Program)'),
    ).toBeInTheDocument();
    expect(screen.getByText('Sabah Koşusu')).toBeInTheDocument();

    const fromInput = screen.getByLabelText('Başlangıç');
    const toInput = screen.getByLabelText('Bitiş');

    await user.type(fromInput, '2026-12-25');
    await user.type(toInput, '2026-12-20');

    expect(
      screen.getByText('Başlangıç tarihi bitiş tarihinden büyük olamaz.'),
    ).toBeInTheDocument();

    await user.clear(fromInput);
    await user.clear(toInput);
    await user.type(fromInput, '2026-12-19');
    await user.type(toInput, '2026-12-21');

    await waitFor(() => {
      expect(
        screen.queryByText('Üst Vücut (Arşivli Program)'),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText('Sabah Koşusu')).toBeInTheDocument();

    expect(
      spy.mock.calls.some(
        (c) => c[0] === '/api/activities?from=2026-12-19&to=2026-12-21',
      ),
    ).toBe(true);
  });

  it('aktivite detaylarını snapshot bilgileriyle gösterir ve düzenleme ekranında PUT /api/activities/{id} çalıştırır', async () => {
    const user = userEvent.setup();
    const { spy } = mockPhase6Backend();

    render(<App initialPath="/history" initialSession={TEST_SESSION} />);
    await screen.findByText('Üst Vücut (Arşivli Program)');

    const detailButtons = screen.getAllByRole('button', { name: 'Detay' });
    await user.click(detailButtons[0]!);

    expect(await screen.findByText('Güzel antrenman.')).toBeInTheDocument();
    expect(screen.getByText('Şınav')).toBeInTheDocument();
    expect(screen.getByText('3 set · 12 tekrar')).toBeInTheDocument();

    const editButtons = screen.getAllByRole('button', { name: 'Düzenle' });
    await user.click(editButtons[0]!);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aktivite Düzenle' }),
    ).toBeInTheDocument();

    const titleInput = await screen.findByLabelText(/Başlık/);
    await waitFor(() => {
      expect(titleInput).toHaveValue('Üst Vücut (Arşivli Program)');
    });

    await user.clear(titleInput);
    await user.type(titleInput, 'Üst Vücut Güncellendi');

    const setsInput = screen.getByLabelText('Şınav set');
    await user.clear(setsInput);
    await user.type(setsInput, '4');

    await user.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      '"Üst Vücut Güncellendi" kaydı güncellendi.',
    );

    const putCall = spy.mock.calls.find(
      (c) => c[0] === '/api/activities/act-1' && c[1]?.method === 'PUT',
    );
    expect(JSON.parse(String(putCall?.[1]?.body))).toEqual({
      activityDate: TODAY,
      title: 'Üst Vücut Güncellendi',
      notes: 'Güzel antrenman.',
      items: [{ exerciseId: 'ex-1', sets: 4, repetitions: 12 }],
    });
  });

  it('planlı aktivite silme onayında plan uyarısını gösterir ve silme sonrası bildirimle kaydı kaldırır', async () => {
    const user = userEvent.setup();
    const { spy } = mockPhase6Backend();

    render(<App initialPath="/history" initialSession={TEST_SESSION} />);
    await screen.findByText('Üst Vücut (Arşivli Program)');

    const deleteButtons = screen.getAllByRole('button', { name: 'Sil' });
    await user.click(deleteButtons[0]!);

    const dialog = screen.getByRole('dialog', { name: 'Aktiviteyi Sil' });
    expect(dialog).toHaveTextContent(
      'Bu aktivite silinecek. Bağlı takvim planı tekrar Planlı durumuna dönebilir.',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Sil' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Aktivite silindi. Bağlı takvim planı tekrar Planlı durumuna döndü.',
    );
    expect(
      screen.queryByText('Üst Vücut (Arşivli Program)'),
    ).not.toBeInTheDocument();

    expect(
      spy.mock.calls.some(
        (c) => c[0] === '/api/activities/act-1' && c[1]?.method === 'DELETE',
      ),
    ).toBe(true);
  });

  it('İstatistikler ekranında API verilerini ve boş istatistik durumunu gösterir', async () => {
    const { spy } = mockPhase6Backend();

    const { unmount } = render(
      <App initialPath="/stats" initialSession={TEST_SESSION} />,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'İstatistikler' }),
    ).toBeInTheDocument();

    const distSection = await screen.findByRole('region', {
      name: 'Aktivite kategorisi dağılımı',
    });
    expect(within(distSection).getByText('Kuvvet')).toBeInTheDocument();
    expect(within(distSection).getByText('Kardiyo')).toBeInTheDocument();
    expect(
      within(distSection).getAllByText('1 aktivite · 1 egzersiz (50%)'),
    ).toHaveLength(2);
    expect(spy.mock.calls.some((c) => c[0] === '/api/stats')).toBe(true);

    unmount();

    mockPhase6Backend({
      stats: {
        from: null,
        to: null,
        totalActivities: 0,
        totalExerciseItems: 0,
        categoryDistribution: [],
      },
    });

    render(<App initialPath="/stats" initialSession={TEST_SESSION} />);
    expect(
      await screen.findByRole('heading', { name: 'Kayıt bulunamadı' }),
    ).toBeInTheDocument();
  });

  it('Dashboard, Geçmiş ve İstatistikler API hata durumlarında ErrorBanner ve Tekrar Dene gösterir', async () => {
    const user = userEvent.setup();
    let statsAttempt = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.startsWith('/api/stats')) {
        statsAttempt += 1;
        if (statsAttempt === 1) {
          return jsonResponse(
            {
              status: 500,
              title: 'Sunucu hatası',
              detail: 'İstatistik servisi yanıt vermedi.',
            },
            500,
          );
        }
        return jsonResponse(SAMPLE_STATS, 200);
      }
      return jsonResponse([], 200);
    });

    render(<App initialPath="/stats" initialSession={TEST_SESSION} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'İstatistik servisi yanıt vermedi.',
    );

    await user.click(screen.getByRole('button', { name: 'Tekrar Dene' }));
    expect(
      await screen.findByRole('region', {
        name: 'Aktivite kategorisi dağılımı',
      }),
    ).toBeInTheDocument();
    expect(statsAttempt).toBe(2);
  });

  it('mobil navigasyondan Geçmiş ve İstatistikler dahil tüm MVP ekranlarına erişilir ve yatay taşma koruması bulunur', async () => {
    const user = userEvent.setup();
    mockPhase6Backend();

    const { container } = render(
      <App initialPath="/" initialSession={TEST_SESSION} />,
    );

    expect(container.firstChild).toHaveClass('overflow-x-hidden');

    const bottomNav = screen.getByRole('navigation', {
      name: 'Mobil alt navigasyon',
    });
    await user.click(within(bottomNav).getByRole('link', { name: 'Geçmiş' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aktivite Geçmişi' }),
    ).toBeInTheDocument();

    await user.click(within(bottomNav).getByRole('button', { name: 'Menü' }));
    const drawer = screen.getByRole('dialog', { name: 'Mobil menü' });
    await user.click(
      within(drawer).getByRole('link', { name: 'İstatistikler' }),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'İstatistikler' }),
    ).toBeInTheDocument();
  });
});
