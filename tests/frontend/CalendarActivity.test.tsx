import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type {
  ActivityDto,
  CategoryDto,
  ExerciseDto,
  PlanDto,
  ProgramDetailDto,
} from '@/api/types';
import { App } from '@/App';
import type { AuthSession } from '@/app/authContextStore';
import { getTodayIsoDate } from '@/utils/date';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const TEST_SESSION: AuthSession = {
  accessToken: 'phase5-test-jwt',
  expiresAtUtc: '2026-12-28T22:00:00Z',
  user: {
    id: '55555555-5555-5555-5555-555555555555',
    email: 'omer@fittrack.local',
    displayName: 'Ömer Berat',
  },
};

const TODAY = getTodayIsoDate();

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
    description: 'Temel egzersiz.',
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
    plannedDate: TODAY,
    status: 'Planned',
  },
  {
    id: 'plan-2',
    programId: 'prog-1',
    programName: 'Tamamlanan Program',
    plannedDate: '2026-12-20',
    status: 'Completed',
  },
  {
    id: 'plan-3',
    programId: 'prog-1',
    programName: 'İptal Planı',
    plannedDate: '2026-12-21',
    status: 'Cancelled',
  },
];

function mockPhase5Backend(options?: {
  plans?: PlanDto[];
  programs?: ProgramDetailDto[];
}) {
  let plans = [...(options?.plans ?? SAMPLE_PLANS)];
  const programs = [...(options?.programs ?? SAMPLE_PROGRAMS)];

  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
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

    if (url.startsWith('/api/programs/') && method === 'GET') {
      const id = decodeURIComponent(url.replace('/api/programs/', ''));
      const found = programs.find((p) => p.id === id);
      if (!found) {
        return jsonResponse({ status: 404, detail: 'Program bulunamadı.' }, 404);
      }
      return jsonResponse(found, 200);
    }

    if (url.startsWith('/api/plans') && method === 'GET') {
      return jsonResponse(plans, 200);
    }

    if (url === '/api/plans' && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        programId: string;
        plannedDate: string;
      };
      const prog = programs.find((p) => p.id === body.programId);
      const created: PlanDto = {
        id: `plan-${plans.length + 1}`,
        programId: body.programId,
        programName: prog?.name ?? 'Program',
        plannedDate: body.plannedDate,
        status: 'Planned',
      };
      plans = [...plans, created];
      return jsonResponse(created, 201);
    }

    if (url.endsWith('/cancel') && method === 'POST') {
      const id = decodeURIComponent(
        url.replace('/api/plans/', '').replace('/cancel', ''),
      );
      const target = plans.find((p) => p.id === id);
      if (!target) {
        return jsonResponse({ status: 404, detail: 'Plan bulunamadı.' }, 404);
      }
      const updated: PlanDto = { ...target, status: 'Cancelled' };
      plans = plans.map((p) => (p.id === id ? updated : p));
      return jsonResponse(updated, 200);
    }

    if (url === '/api/activities' && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        planId?: string | null;
        activityDate: string;
        title: string;
        notes?: string;
        items: Array<{
          exerciseId: string;
          sets?: number | null;
          repetitions?: number | null;
        }>;
      };
      const created: ActivityDto = {
        id: 'act-1',
        planId: body.planId ?? null,
        activityDate: body.activityDate,
        titleSnapshot: body.title,
        notes: body.notes ?? '',
        items: body.items.map((item, index) => {
          const ex = SAMPLE_EXERCISES.find((e) => e.id === item.exerciseId);
          return {
            id: `act-item-${index + 1}`,
            exerciseId: item.exerciseId,
            exerciseNameSnapshot: ex?.name ?? 'Egzersiz',
            categorySnapshot: ex?.categoryName ?? 'Genel',
            sets: item.sets ?? null,
            repetitions: item.repetitions ?? null,
            sortOrder: index + 1,
          };
        }),
      };
      return jsonResponse(created, 201);
    }

    return jsonResponse({ status: 404, detail: 'Bulunamadı' }, 404);
  });

  return { spy };
}

describe('Faz 5 Takvim ve Aktivite Kaydı (Frontend)', () => {
  it('takvim planlarını durum rozetleriyle görüntüler ve yalnızca Planlı planda aksiyon gösterir', async () => {
    const { spy } = mockPhase5Backend();

    render(<App initialPath="/calendar" initialSession={TEST_SESSION} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Takvim ve Planlar' }),
    ).toBeInTheDocument();

    expect(await screen.findByText('Üst Vücut')).toBeInTheDocument();
    expect(screen.getByText('Tamamlanan Program')).toBeInTheDocument();
    expect(screen.getByText('İptal Planı')).toBeInTheDocument();

    expect(screen.getByText('Planlı')).toBeInTheDocument();
    expect(screen.getByText('Tamamlandı')).toBeInTheDocument();
    expect(screen.getByText('İptal Edildi')).toBeInTheDocument();

    // Tamamlandı ve İptal Edildi planlarda iptal / aktivite kaydet butonu bulunmamalı
    const main = screen.getByRole('main');
    expect(
      within(main).getAllByRole('button', { name: 'Aktivite Kaydet' }),
    ).toHaveLength(1);
    expect(
      within(main).getAllByRole('button', { name: 'İptal Et' }),
    ).toHaveLength(1);

    const plansCall = spy.mock.calls.find((c) => c[0] === '/api/plans');
    expect(plansCall?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer phase5-test-jwt',
    });
  });

  it('boş takvimde EmptyState gösterir ve aktif program yoksa Program Oluştur yönlendirmesi sunar', async () => {
    const user = userEvent.setup();
    mockPhase5Backend({ plans: [], programs: [] });

    render(<App initialPath="/calendar" initialSession={TEST_SESSION} />);

    expect(
      await screen.findByRole('heading', { name: 'Plan bulunamadı' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getAllByRole('button', { name: 'Plan Ekle' })[0]!,
    );

    const dialog = screen.getByRole('dialog', { name: 'Plan Ekle' });
    expect(
      await within(dialog).findByRole('heading', { name: 'Aktif program yok' }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'Program Oluştur' }),
    ).toBeInTheDocument();
  });

  it('yeni plan oluşturur ve geçersiz plan tarihini engeller', async () => {
    const user = userEvent.setup();
    const { spy } = mockPhase5Backend({ plans: [] });

    render(<App initialPath="/calendar" initialSession={TEST_SESSION} />);
    await screen.findByRole('heading', { name: 'Plan bulunamadı' });

    await user.click(
      screen.getAllByRole('button', { name: 'Plan Ekle' })[0]!,
    );
    const dialog = screen.getByRole('dialog', { name: 'Plan Ekle' });

    const dateInput = within(dialog).getByLabelText(/Plan Tarihi/);
    await user.clear(dateInput);
    await user.click(within(dialog).getByRole('button', { name: 'Kaydet' }));

    expect(within(dialog).getByText('Program seçin.')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Geçerli bir plan tarihi girin.'),
    ).toBeInTheDocument();

    const postBefore = spy.mock.calls.filter(
      (c) => c[0] === '/api/plans' && c[1]?.method === 'POST',
    );
    expect(postBefore).toHaveLength(0);

    await user.selectOptions(
      within(dialog).getByLabelText(/Program/),
      'prog-1',
    );
    await user.type(dateInput, '2026-12-30');
    await user.click(within(dialog).getByRole('button', { name: 'Kaydet' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Plan Ekle' }),
      ).not.toBeInTheDocument();
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      '"Üst Vücut" planlandı.',
    );
    expect(await screen.findByText('Üst Vücut')).toBeInTheDocument();

    const postCall = spy.mock.calls.find(
      (c) => c[0] === '/api/plans' && c[1]?.method === 'POST',
    );
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      programId: 'prog-1',
      plannedDate: '2026-12-30',
    });
  });

  it('Planlı bir planı onay sonrasında iptal eder ve durumunu İptal Edildi olarak günceller', async () => {
    const user = userEvent.setup();
    const { spy } = mockPhase5Backend({ plans: [SAMPLE_PLANS[0]!] });

    render(<App initialPath="/calendar" initialSession={TEST_SESSION} />);
    await screen.findByText('Üst Vücut');

    await user.click(screen.getByRole('button', { name: 'İptal Et' }));
    const dialog = screen.getByRole('dialog', { name: 'Planı İptal Et' });
    await user.click(within(dialog).getByRole('button', { name: 'İptal Et' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Plan iptal edildi.',
    );
    expect(screen.getByText('İptal Edildi')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'İptal Et' }),
    ).not.toBeInTheDocument();

    expect(
      spy.mock.calls.some(
        (c) => c[0] === '/api/plans/plan-1/cancel' && c[1]?.method === 'POST',
      ),
    ).toBe(true);
  });

  it('takvimden planlı aktivite kaydına geçer ve planId ile POST /api/activities gönderir', async () => {
    const user = userEvent.setup();
    const { spy } = mockPhase5Backend({ plans: [SAMPLE_PLANS[0]!] });

    render(<App initialPath="/calendar" initialSession={TEST_SESSION} />);
    await screen.findByText('Üst Vücut');

    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: 'Aktivite Kaydet',
      }),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aktivite Kaydet' }),
    ).toBeInTheDocument();

    const titleInput = await screen.findByLabelText(/Başlık/);
    await waitFor(() => {
      expect(titleInput).toHaveValue('Üst Vücut');
    });

    await user.type(screen.getByLabelText('Şınav set'), '3');
    await user.type(screen.getByLabelText('Şınav tekrar'), '12');
    await user.type(screen.getByLabelText(/Not/), 'İyi tempo.');
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      '"Üst Vücut" kaydı oluşturuldu.',
    );

    const postCall = spy.mock.calls.find(
      (c) => c[0] === '/api/activities' && c[1]?.method === 'POST',
    );
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      planId: 'plan-1',
      activityDate: TODAY,
      title: 'Üst Vücut',
      notes: 'İyi tempo.',
      items: [{ exerciseId: 'ex-1', sets: 3, repetitions: 12 }],
    });
  });

  it('bağımsız aktivite kaydını boş set/tekrar ile başarıyla kaydeder', async () => {
    const user = userEvent.setup();
    const { spy } = mockPhase5Backend();

    render(<App initialPath="/activities/new" initialSession={TEST_SESSION} />);
    await screen.findByText('Koşu');

    await user.type(screen.getByLabelText(/Başlık/), 'Akşam Koşusu');
    await user.click(screen.getByRole('button', { name: 'Koşu ekle' }));
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      '"Akşam Koşusu" kaydı oluşturuldu.',
    );

    const postCall = spy.mock.calls.find(
      (c) => c[0] === '/api/activities' && c[1]?.method === 'POST',
    );
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      planId: null,
      activityDate: TODAY,
      title: 'Akşam Koşusu',
      items: [{ exerciseId: 'ex-2', sets: null, repetitions: null }],
    });
  });

  it('gelecek tarih, geçersiz set/tekrar ve egzersiz seçilmeden kaydı engeller', async () => {
    const user = userEvent.setup();
    const { spy } = mockPhase5Backend();

    render(<App initialPath="/activities/new" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    const dateInput = screen.getByLabelText(/Aktivite Tarihi/);
    await user.clear(dateInput);
    await user.type(dateInput, '2099-01-01');
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(
      screen.getByText('Gerçekleşen aktivite tarihi gelecekte olamaz.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Başlık zorunludur.')).toBeInTheDocument();
    expect(screen.getByText('En az bir egzersiz seçin.')).toBeInTheDocument();

    await user.clear(dateInput);
    await user.type(dateInput, TODAY);
    await user.type(screen.getByLabelText(/Başlık/), 'Kuvvet');
    await user.click(screen.getByRole('button', { name: 'Şınav ekle' }));
    await user.type(screen.getByLabelText('Şınav set'), '0');
    await user.type(screen.getByLabelText('Şınav tekrar'), '-5');
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(
      screen.getByText('Set pozitif tam sayı olmalıdır.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Tekrar pozitif tam sayı olmalıdır.'),
    ).toBeInTheDocument();

    const postCalls = spy.mock.calls.filter(
      (c) => c[0] === '/api/activities' && c[1]?.method === 'POST',
    );
    expect(postCalls).toHaveLength(0);
  });

  it('tamamlanmış veya iptal edilmiş plan için çift/geçersiz aktivite kaydını önler', async () => {
    mockPhase5Backend();

    const { unmount } = render(
      <App
        initialPath="/activities/new?planId=plan-2"
        initialSession={TEST_SESSION}
      />,
    );

    const completedAlert = await screen.findByRole('alert');
    expect(completedAlert).toHaveTextContent(
      'Aynı plan için ikinci aktivite kaydı oluşturulamaz.',
    );
    expect(
      screen.queryByRole('button', { name: 'Kaydet' }),
    ).not.toBeInTheDocument();

    unmount();

    render(
      <App
        initialPath="/activities/new?planId=plan-3"
        initialSession={TEST_SESSION}
      />,
    );

    const cancelledAlert = await screen.findByRole('alert');
    expect(cancelledAlert).toHaveTextContent(
      'İptal edilmiş plan üzerinden aktivite kaydedilemez.',
    );
  });

  it('API 400, 404 ve 409 aktivite hatalarını anlaşılır biçimde gösterir', async () => {
    const user = userEvent.setup();
    let postAttempt = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';

      if (url === '/api/categories') return jsonResponse(SAMPLE_CATEGORIES, 200);
      if (url.startsWith('/api/exercises')) return jsonResponse(SAMPLE_EXERCISES, 200);
      if (url.startsWith('/api/plans')) return jsonResponse([SAMPLE_PLANS[0]!], 200);
      if (url === '/api/programs/prog-1') return jsonResponse(SAMPLE_PROGRAMS[0]!, 200);
      if (url === '/api/activities' && method === 'POST') {
        postAttempt += 1;
        if (postAttempt === 1) {
          return jsonResponse(
            {
              status: 400,
              title: 'Doğrulama hatası',
              detail: 'Aktivite verileri geçersiz.',
              errors: { title: ['Aktivite başlığı geçersiz.'] },
            },
            400,
          );
        }
        if (postAttempt === 2) {
          return jsonResponse(
            {
              status: 404,
              title: 'Kaynak bulunamadı',
              detail: 'Seçilen egzersiz bulunamadı.',
            },
            404,
          );
        }
        return jsonResponse(
          {
            status: 409,
            title: 'İşlem çakışması',
            detail: 'Bu plan için zaten bir aktivite kaydı oluşturulmuş.',
          },
          409,
        );
      }
      return jsonResponse({}, 404);
    });

    render(
      <App
        initialPath="/activities/new?planId=plan-1"
        initialSession={TEST_SESSION}
      />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/Başlık/)).toHaveValue('Üst Vücut');
    });

    await user.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(
      await screen.findByText('Aktivite başlığı geçersiz.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(
      await screen.findByText('Seçilen egzersiz bulunamadı.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(
      await screen.findByText(
        'Bu plan için zaten bir aktivite kaydı oluşturulmuş.',
      ),
    ).toBeInTheDocument();
  });

  it('takvim API 401 yanıtında oturumu temizleyip /login ekranına yönlendirir ve Loading/Error durumlarını yönetir', async () => {
    const user = userEvent.setup();
    let resolveFirst: ((response: Response) => void) | undefined;
    let attempt = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/programs') {
        return Promise.resolve(jsonResponse(SAMPLE_PROGRAMS, 200));
      }
      if (url.startsWith('/api/plans')) {
        attempt += 1;
        if (attempt === 1) {
          return new Promise<Response>((resolve) => {
            resolveFirst = resolve;
          });
        }
        return Promise.resolve(
          jsonResponse(
            { status: 401, title: 'Yetkisiz erişim', detail: 'Oturum gerekli.' },
            401,
          ),
        );
      }
      return Promise.resolve(jsonResponse([], 200));
    });

    render(<App initialPath="/calendar" initialSession={TEST_SESSION} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Planlar yükleniyor...',
    );

    await act(async () => {
      resolveFirst?.(
        jsonResponse(
          { status: 500, title: 'Sunucu hatası', detail: 'Plan servisi hatası.' },
          500,
        ),
      );
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Plan servisi hatası.',
    );

    await user.click(screen.getByRole('button', { name: 'Tekrar Dene' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Giriş Yap' }),
    ).toBeInTheDocument();
  });
});
