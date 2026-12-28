import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type {
  CategoryDto,
  ExerciseDto,
  ProgramDetailDto,
} from '@/api/types';
import { App } from '@/App';
import type { AuthSession } from '@/app/authContextStore';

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
  accessToken: 'programs-test-jwt',
  expiresAtUtc: '2026-12-28T21:00:00Z',
  user: {
    id: '44444444-4444-4444-4444-444444444444',
    email: 'omer@fittrack.local',
    displayName: 'Ömer Berat',
  },
};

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
    description: 'Göğüs ve kol çalışması.',
    isCustom: false,
  },
  {
    id: 'ex-2',
    categoryId: 1,
    categoryName: 'Kuvvet',
    name: 'Barfiks',
    description: 'Sırt çalışması.',
    isCustom: false,
  },
  {
    id: 'ex-3',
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
        exerciseId: 'ex-2',
        categoryId: 1,
        categoryName: 'Kuvvet',
        name: 'Barfiks',
        isCustom: false,
        sortOrder: 2,
      },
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

function mockProgramsBackend(initialPrograms: ProgramDetailDto[] = SAMPLE_PROGRAMS) {
  let programs = [...initialPrograms];

  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input.toString();
    const method = init?.method ?? 'GET';

    if (url === '/api/categories' && method === 'GET') {
      return jsonResponse(SAMPLE_CATEGORIES, 200);
    }

    if (url.startsWith('/api/exercises') && method === 'GET') {
      const parsed = new URL(url, 'http://localhost');
      const search = parsed.searchParams.get('search')?.trim().toLowerCase();
      const categoryIdParam = parsed.searchParams.get('categoryId');
      const categoryId = categoryIdParam ? Number(categoryIdParam) : null;

      const filtered = SAMPLE_EXERCISES.filter((item) => {
        const matchesSearch = !search || item.name.toLowerCase().includes(search);
        const matchesCategory = !categoryId || item.categoryId === categoryId;
        return matchesSearch && matchesCategory;
      });
      return jsonResponse(filtered, 200);
    }

    if (url === '/api/programs' && method === 'GET') {
      return jsonResponse(programs, 200);
    }

    if (url === '/api/programs' && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        name: string;
        exerciseIds: string[];
      };
      const created: ProgramDetailDto = {
        id: `prog-${programs.length + 1}`,
        name: body.name,
        exercises: body.exerciseIds.map((exerciseId, idx) => {
          const ex = SAMPLE_EXERCISES.find((e) => e.id === exerciseId)!;
          return {
            exerciseId: ex.id,
            categoryId: ex.categoryId,
            categoryName: ex.categoryName,
            name: ex.name,
            isCustom: ex.isCustom,
            sortOrder: idx + 1,
          };
        }),
      };
      programs = [...programs, created];
      return jsonResponse(created, 201);
    }

    if (url.startsWith('/api/programs/') && method === 'GET') {
      const id = decodeURIComponent(url.replace('/api/programs/', ''));
      const found = programs.find((p) => p.id === id);
      if (!found) {
        return jsonResponse(
          { status: 404, title: 'Kaynak bulunamadı', detail: 'Program bulunamadı.' },
          404,
        );
      }
      return jsonResponse(found, 200);
    }

    if (url.startsWith('/api/programs/') && method === 'PUT') {
      const id = decodeURIComponent(url.replace('/api/programs/', ''));
      const existing = programs.find((p) => p.id === id);
      if (!existing) {
        return jsonResponse(
          { status: 404, title: 'Kaynak bulunamadı', detail: 'Program bulunamadı.' },
          404,
        );
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        name: string;
        exerciseIds: string[];
      };
      const updated: ProgramDetailDto = {
        id,
        name: body.name,
        exercises: body.exerciseIds.map((exerciseId, idx) => {
          const ex = SAMPLE_EXERCISES.find((e) => e.id === exerciseId)!;
          return {
            exerciseId: ex.id,
            categoryId: ex.categoryId,
            categoryName: ex.categoryName,
            name: ex.name,
            isCustom: ex.isCustom,
            sortOrder: idx + 1,
          };
        }),
      };
      programs = programs.map((p) => (p.id === id ? updated : p));
      return jsonResponse(updated, 200);
    }

    if (url.startsWith('/api/programs/') && method === 'DELETE') {
      const id = decodeURIComponent(url.replace('/api/programs/', ''));
      const exists = programs.some((p) => p.id === id);
      if (!exists) {
        return jsonResponse(
          { status: 404, title: 'Kaynak bulunamadı', detail: 'Program bulunamadı.' },
          404,
        );
      }
      programs = programs.filter((p) => p.id !== id);
      return jsonResponse(null, 204);
    }

    return jsonResponse({ status: 404, detail: 'Bulunamadı' }, 404);
  });

  return { spy };
}

describe('Faz 4 Program Yönetimi (Frontend)', () => {
  it('program listesini egzersiz sayısı, sırası ve aksiyonlarıyla görüntüler', async () => {
    const { spy } = mockProgramsBackend();

    render(<App initialPath="/programs" initialSession={TEST_SESSION} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Programlarım' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Üst Vücut')).toBeInTheDocument();
    expect(screen.getByText('2 egzersiz')).toBeInTheDocument();

    const orderedList = screen.getByRole('list', {
      name: 'Üst Vücut egzersizleri',
    });
    const exerciseRows = within(orderedList).getAllByRole('listitem');
    expect(exerciseRows).toHaveLength(2);
    expect(exerciseRows[0]).toHaveTextContent('1.');
    expect(exerciseRows[0]).toHaveTextContent('Şınav');
    expect(exerciseRows[1]).toHaveTextContent('2.');
    expect(exerciseRows[1]).toHaveTextContent('Barfiks');

    expect(screen.getByRole('button', { name: 'Düzenle' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Takvime Ekle' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Arşivle' })).toBeInTheDocument();

    const getCall = spy.mock.calls.find((c) => c[0] === '/api/programs');
    expect(getCall?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer programs-test-jwt',
    });
  });

  it('boş program listesinde EmptyState gösterir', async () => {
    mockProgramsBackend([]);

    render(<App initialPath="/programs" initialSession={TEST_SESSION} />);

    expect(
      await screen.findByRole('heading', { name: 'Henüz program yok' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Program Oluştur' }).length).toBeGreaterThan(0);
  });

  it('program oluşturma, tekrarlı egzersiz engelleme ve egzersiz sıralamasını doğrular', async () => {
    const user = userEvent.setup();
    const { spy } = mockProgramsBackend([]);

    render(<App initialPath="/programs/new" initialSession={TEST_SESSION} />);

    await screen.findByText('Şınav');

    await user.type(screen.getByLabelText(/Program Adı/), 'Tam Vücut');

    const addPushupBtn = screen.getByRole('button', { name: 'Şınav ekle' });
    await user.click(addPushupBtn);

    const addedPushupBtn = screen.getByRole('button', { name: 'Şınav eklendi' });
    expect(addedPushupBtn).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Koşu ekle' }));

    const selectedList = screen.getByRole('list', {
      name: 'Seçilen egzersizler',
    });
    const initialItems = within(selectedList).getAllByRole('listitem');
    expect(initialItems).toHaveLength(2);
    expect(initialItems[0]).toHaveTextContent('Şınav');
    expect(initialItems[1]).toHaveTextContent('Koşu');

    await user.click(screen.getByRole('button', { name: 'Koşu yukarı taşı' }));

    const reorderedItems = within(selectedList).getAllByRole('listitem');
    expect(reorderedItems[0]).toHaveTextContent('Koşu');
    expect(reorderedItems[1]).toHaveTextContent('Şınav');

    await user.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Programlarım' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Tam Vücut')).toBeInTheDocument();

    const postCall = spy.mock.calls.find(
      (c) => c[0] === '/api/programs' && c[1]?.method === 'POST',
    );
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      name: 'Tam Vücut',
      exerciseIds: ['ex-3', 'ex-1'],
    });
  });

  it('boş program adı, 100 karakter aşımı ve egzersiz seçilmeden kaydetmeyi engeller', async () => {
    const user = userEvent.setup();
    const { spy } = mockProgramsBackend([]);

    render(<App initialPath="/programs/new" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    await user.click(screen.getByRole('button', { name: 'Kaydet' }));
    expect(screen.getByText('Program adı zorunludur.')).toBeInTheDocument();
    expect(screen.getByText('En az bir egzersiz seçin.')).toBeInTheDocument();

    const longName = 'A'.repeat(101);
    await user.type(screen.getByLabelText(/Program Adı/), longName);
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(
      screen.getByText('Program adı en fazla 100 karakter olabilir.'),
    ).toBeInTheDocument();
    expect(screen.getByText('En az bir egzersiz seçin.')).toBeInTheDocument();

    const postCalls = spy.mock.calls.filter(
      (c) => c[0] === '/api/programs' && c[1]?.method === 'POST',
    );
    expect(postCalls).toHaveLength(0);
  });

  it('program düzenleme ekranında mevcut veriyi yükler ve PUT /api/programs/{id} ile günceller', async () => {
    const user = userEvent.setup();
    const { spy } = mockProgramsBackend();

    render(
      <App initialPath="/programs/prog-1/edit" initialSession={TEST_SESSION} />,
    );

    const nameInput = await screen.findByLabelText(/Program Adı/);
    await waitFor(() => {
      expect(nameInput).toHaveValue('Üst Vücut');
    });

    const selectedList = screen.getByRole('list', {
      name: 'Seçilen egzersizler',
    });
    const loadedItems = within(selectedList).getAllByRole('listitem');
    expect(loadedItems[0]).toHaveTextContent('Şınav');
    expect(loadedItems[1]).toHaveTextContent('Barfiks');

    await user.clear(nameInput);
    await user.type(nameInput, 'Üst Vücut Güncel');
    await user.click(screen.getByRole('button', { name: 'Şınav aşağı taşı' }));
    await user.click(screen.getByRole('button', { name: 'Kaydet' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Programlarım' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Üst Vücut Güncel')).toBeInTheDocument();

    const putCall = spy.mock.calls.find(
      (c) => c[0] === '/api/programs/prog-1' && c[1]?.method === 'PUT',
    );
    expect(JSON.parse(String(putCall?.[1]?.body))).toEqual({
      name: 'Üst Vücut Güncel',
      exerciseIds: ['ex-2', 'ex-1'],
    });
  });

  it('onay sonrasında programı başarıyla arşivler ve listeden kaldırır', async () => {
    const user = userEvent.setup();
    const { spy } = mockProgramsBackend();

    render(<App initialPath="/programs" initialSession={TEST_SESSION} />);
    await screen.findByText('Üst Vücut');

    await user.click(screen.getByRole('button', { name: 'Arşivle' }));

    const dialog = screen.getByRole('dialog', { name: 'Programı Arşivle' });
    expect(dialog).toHaveTextContent(
      'Program arşivlendiğinde aktif listenizden kaldırılır. Geçmiş aktiviteleriniz korunur.',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Arşivle' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Programı Arşivle' }),
      ).not.toBeInTheDocument();
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      '"Üst Vücut" arşivlendi.',
    );
    expect(screen.queryByText('Üst Vücut')).not.toBeInTheDocument();

    const deleteCall = spy.mock.calls.find(
      (c) => c[0] === '/api/programs/prog-1' && c[1]?.method === 'DELETE',
    );
    expect(deleteCall).toBeDefined();
  });

  it('409 arşivleme çakışmasında programı listeden kaldırmaz, uyarı ve Takvim bağlantısı gösterir', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';

      if (url === '/api/programs' && method === 'GET') {
        return jsonResponse(SAMPLE_PROGRAMS, 200);
      }
      if (url === '/api/programs/prog-1' && method === 'DELETE') {
        return jsonResponse(
          {
            status: 409,
            title: 'İşlem çakışması',
            detail: 'Programa bağlı gelecek planlar mevcut.',
            errorCode: 'conflict',
          },
          409,
        );
      }
      return jsonResponse({}, 404);
    });

    render(<App initialPath="/programs" initialSession={TEST_SESSION} />);
    await screen.findByText('Üst Vücut');

    await user.click(screen.getByRole('button', { name: 'Arşivle' }));
    const dialog = screen.getByRole('dialog', { name: 'Programı Arşivle' });
    await user.click(within(dialog).getByRole('button', { name: 'Arşivle' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Önce bu programa bağlı gelecek planları iptal edin.',
    );
    expect(screen.getByText('Üst Vücut')).toBeInTheDocument();

    const calendarLink = within(alert).getByRole('link', {
      name: 'Takvime Git',
    });
    expect(calendarLink).toHaveAttribute('href', '/calendar');

    await user.click(calendarLink);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Takvim ve Planlar' }),
    ).toBeInTheDocument();
  });

  it('404 program bulunamadı hatasını düzenleme ekranında ve arşivlemede doğru gösterir', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';

      if (url === '/api/categories' && method === 'GET') {
        return jsonResponse(SAMPLE_CATEGORIES, 200);
      }
      if (url.startsWith('/api/exercises') && method === 'GET') {
        return jsonResponse(SAMPLE_EXERCISES, 200);
      }
      if (url === '/api/programs/olmayan-id' && method === 'GET') {
        return jsonResponse(
          {
            status: 404,
            title: 'Kaynak bulunamadı',
            detail: 'İstenen program bulunamadı.',
          },
          404,
        );
      }
      if (url === '/api/programs' && method === 'GET') {
        return jsonResponse(SAMPLE_PROGRAMS, 200);
      }
      if (url === '/api/programs/prog-1' && method === 'DELETE') {
        return jsonResponse(
          {
            status: 404,
            title: 'Kaynak bulunamadı',
            detail: 'Program bulunamadı.',
          },
          404,
        );
      }
      return jsonResponse({}, 404);
    });

    const { unmount } = render(
      <App
        initialPath="/programs/olmayan-id/edit"
        initialSession={TEST_SESSION}
      />,
    );

    const editAlert = await screen.findByRole('alert');
    expect(editAlert).toHaveTextContent('Program bulunamadı');
    expect(editAlert).toHaveTextContent('İstenen program bulunamadı.');
    expect(
      screen.getByRole('button', { name: 'Programlara Dön' }),
    ).toBeInTheDocument();

    unmount();

    render(<App initialPath="/programs" initialSession={TEST_SESSION} />);
    await screen.findByText('Üst Vücut');

    await user.click(screen.getByRole('button', { name: 'Arşivle' }));
    const dialog = screen.getByRole('dialog', { name: 'Programı Arşivle' });
    await user.click(within(dialog).getByRole('button', { name: 'Arşivle' }));

    const listAlert = await screen.findByRole('alert');
    expect(listAlert).toHaveTextContent('Program bulunamadı.');
    expect(screen.getByText('Üst Vücut')).toBeInTheDocument();
  });

  it('API yüklenme ve hata durumlarını LoadingState ve ErrorBanner ile yönetir', async () => {
    const user = userEvent.setup();
    let resolveFirst: ((response: Response) => void) | undefined;
    let attempt = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/programs') {
        attempt += 1;
        if (attempt === 1) {
          return new Promise<Response>((resolve) => {
            resolveFirst = resolve;
          });
        }
        return Promise.resolve(jsonResponse(SAMPLE_PROGRAMS, 200));
      }
      return Promise.resolve(jsonResponse([], 200));
    });

    render(<App initialPath="/programs" initialSession={TEST_SESSION} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Programlar yükleniyor...',
    );

    await act(async () => {
      resolveFirst?.(
        jsonResponse(
          {
            status: 500,
            title: 'Sunucu hatası',
            detail: 'Program servisine ulaşılamadı.',
          },
          500,
        ),
      );
    });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Program servisine ulaşılamadı.');

    await user.click(screen.getByRole('button', { name: 'Tekrar Dene' }));
    expect(await screen.findByText('Üst Vücut')).toBeInTheDocument();
    expect(attempt).toBe(2);
  });
});
