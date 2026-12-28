import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { CategoryDto, ExerciseDto } from '@/api/types';
import { App } from '@/App';
import type { AuthSession } from '@/app/authContextStore';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const TEST_SESSION: AuthSession = {
  accessToken: 'exercise-test-jwt',
  expiresAtUtc: '2026-12-28T20:00:00Z',
  user: {
    id: '33333333-3333-3333-3333-333333333333',
    email: 'omer@fittrack.local',
    displayName: 'Ömer Berat',
  },
};

const SAMPLE_CATEGORIES: CategoryDto[] = [
  { id: 1, name: 'Kuvvet' },
  { id: 2, name: 'Kardiyo' },
  { id: 3, name: 'Esneklik' },
];

const SAMPLE_EXERCISES: ExerciseDto[] = [
  {
    id: 'ex-1',
    categoryId: 1,
    categoryName: 'Kuvvet',
    name: 'Şınav',
    description: 'Üst gövde temel egzersizi.',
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
  {
    id: 'ex-3',
    categoryId: 1,
    categoryName: 'Kuvvet',
    name: 'Bulgar Squat',
    description: 'Tek bacak kuvvet egzersizi.',
    isCustom: true,
  },
];

function mockExercisesBackend(
  initialExercises: ExerciseDto[] = SAMPLE_EXERCISES,
) {
  const store = [...initialExercises];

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

      const filtered = store.filter((item) => {
        const matchesSearch = !search || item.name.toLowerCase().includes(search);
        const matchesCategory = !categoryId || item.categoryId === categoryId;
        return matchesSearch && matchesCategory;
      });

      return jsonResponse(filtered, 200);
    }

    if (url === '/api/exercises' && method === 'POST') {
      const payload = JSON.parse(String(init?.body ?? '{}')) as {
        name: string;
        categoryId: number;
        description?: string;
      };
      const category = SAMPLE_CATEGORIES.find((c) => c.id === payload.categoryId);
      const created: ExerciseDto = {
        id: `ex-custom-${store.length + 1}`,
        categoryId: payload.categoryId,
        categoryName: category?.name ?? 'Diğer',
        name: payload.name,
        description: payload.description ?? '',
        isCustom: true,
      };
      store.push(created);
      return jsonResponse(created, 201);
    }

    return jsonResponse({ status: 404, detail: 'Bulunamadı' }, 404);
  });

  return { spy, store };
}

describe('Faz 3 Egzersiz Kütüphanesi (Frontend)', () => {
  it('egzersiz ve kategori listelerini yükler, genel/özel ayrımını ve sonuç sayısını gösterir', async () => {
    const { spy } = mockExercisesBackend();

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Egzersiz Kütüphanesi' }),
    ).toBeInTheDocument();

    expect(await screen.findByText('Şınav')).toBeInTheDocument();
    expect(screen.getByText('Koşu')).toBeInTheDocument();
    expect(screen.getByText('Bulgar Squat')).toBeInTheDocument();
    expect(screen.getByText('3 egzersiz')).toBeInTheDocument();

    expect(screen.getAllByText('Genel')).toHaveLength(2);
    expect(screen.getByText('Özel')).toBeInTheDocument();

    const categorySelect = screen.getByLabelText('Kategori');
    expect(
      within(categorySelect).getByRole('option', { name: 'Tümü' }),
    ).toBeInTheDocument();
    expect(
      within(categorySelect).getByRole('option', { name: 'Kuvvet' }),
    ).toBeInTheDocument();
    expect(
      within(categorySelect).getByRole('option', { name: 'Kardiyo' }),
    ).toBeInTheDocument();
    expect(
      within(categorySelect).getByRole('option', { name: 'Esneklik' }),
    ).toBeInTheDocument();

    const categoryCall = spy.mock.calls.find((call) => call[0] === '/api/categories');
    expect(categoryCall?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer exercise-test-jwt',
    });
  });

  it('isme göre arama yapar ve eşleşen egzersizleri listeler', async () => {
    const user = userEvent.setup();
    const { spy } = mockExercisesBackend();

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    await user.type(screen.getByLabelText('Ara'), 'Koşu');

    await waitFor(() => {
      expect(screen.getByText('1 egzersiz')).toBeInTheDocument();
    });
    expect(screen.getByText('Koşu')).toBeInTheDocument();
    expect(screen.queryByText('Şınav')).not.toBeInTheDocument();

    expect(
      spy.mock.calls.some((call) =>
        String(call[0]).includes('/api/exercises?search=Ko%C5%9Fu'),
      ),
    ).toBe(true);
  });

  it('kategori filtresi ile egzersizleri filtreler', async () => {
    const user = userEvent.setup();
    const { spy } = mockExercisesBackend();

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    await user.selectOptions(screen.getByLabelText('Kategori'), '1');

    await waitFor(() => {
      expect(screen.getByText('2 egzersiz')).toBeInTheDocument();
    });
    expect(screen.getByText('Şınav')).toBeInTheDocument();
    expect(screen.getByText('Bulgar Squat')).toBeInTheDocument();
    expect(screen.queryByText('Koşu')).not.toBeInTheDocument();

    expect(
      spy.mock.calls.some((call) => call[0] === '/api/exercises?categoryId=1'),
    ).toBe(true);
  });

  it('arama ve kategori filtresini birlikte uygular ve Temizle ile sıfırlar', async () => {
    const user = userEvent.setup();
    const { spy } = mockExercisesBackend();

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    await user.selectOptions(screen.getByLabelText('Kategori'), '1');
    await user.type(screen.getByLabelText('Ara'), 'Squat');

    await waitFor(() => {
      expect(screen.getByText('1 egzersiz')).toBeInTheDocument();
    });
    expect(screen.getByText('Bulgar Squat')).toBeInTheDocument();
    expect(screen.queryByText('Şınav')).not.toBeInTheDocument();

    expect(
      spy.mock.calls.some(
        (call) => call[0] === '/api/exercises?search=Squat&categoryId=1',
      ),
    ).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Temizle' }));

    await waitFor(() => {
      expect(screen.getByText('3 egzersiz')).toBeInTheDocument();
    });
    expect(screen.getByText('Şınav')).toBeInTheDocument();
    expect(screen.getByText('Koşu')).toBeInTheDocument();
  });

  it('boş arama sonucunda EmptyState ve Filtreleri Temizle aksiyonunu gösterir', async () => {
    const user = userEvent.setup();
    mockExercisesBackend();

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    await user.type(screen.getByLabelText('Ara'), 'OlmayanEgzersiz');

    expect(
      await screen.findByRole('heading', { name: 'Sonuç bulunamadı' }),
    ).toBeInTheDocument();
    expect(screen.getByText('0 egzersiz')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Filtreleri Temizle' }),
    );

    expect(await screen.findByText('Şınav')).toBeInTheDocument();
    expect(screen.getByText('3 egzersiz')).toBeInTheDocument();
  });

  it('API yüklenme durumunu LoadingState ile gösterir', async () => {
    let resolveExercises: ((response: Response) => void) | undefined;

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/categories') {
        return Promise.resolve(jsonResponse(SAMPLE_CATEGORIES, 200));
      }
      return new Promise<Response>((resolve) => {
        resolveExercises = resolve;
      });
    });

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Egzersizler yükleniyor...',
    );

    await act(async () => {
      resolveExercises?.(jsonResponse(SAMPLE_EXERCISES, 200));
    });

    expect(await screen.findByText('Şınav')).toBeInTheDocument();
  });

  it('API hata durumunda ErrorBanner gösterir ve Tekrar Dene ile veriyi yeniden yükler', async () => {
    const user = userEvent.setup();
    let exercisesAttempt = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/categories') {
        return jsonResponse(SAMPLE_CATEGORIES, 200);
      }
      exercisesAttempt += 1;
      if (exercisesAttempt === 1) {
        return jsonResponse(
          {
            status: 500,
            title: 'Sunucu hatası',
            detail: 'Egzersiz servisine ulaşılamadı.',
          },
          500,
        );
      }
      return jsonResponse(SAMPLE_EXERCISES, 200);
    });

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Egzersiz servisine ulaşılamadı.');

    await user.click(screen.getByRole('button', { name: 'Tekrar Dene' }));

    expect(await screen.findByText('Şınav')).toBeInTheDocument();
    expect(exercisesAttempt).toBe(2);
  });

  it('özel egzersiz modalını açar, Kapat düğmesi ve Escape ile kapatır', async () => {
    const user = userEvent.setup();
    mockExercisesBackend();

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    expect(
      screen.queryByRole('dialog', { name: 'Özel Egzersiz Ekle' }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Özel Egzersiz Ekle' }),
    );

    const dialog = screen.getByRole('dialog', { name: 'Özel Egzersiz Ekle' });
    expect(dialog).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Kapat' }));
    expect(
      screen.queryByRole('dialog', { name: 'Özel Egzersiz Ekle' }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Özel Egzersiz Ekle' }),
    );
    expect(
      screen.getByRole('dialog', { name: 'Özel Egzersiz Ekle' }),
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(
      screen.queryByRole('dialog', { name: 'Özel Egzersiz Ekle' }),
    ).not.toBeInTheDocument();
  });

  it('özel egzersiz formunda geçersiz gönderimi engeller', async () => {
    const user = userEvent.setup();
    const { spy } = mockExercisesBackend();

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    await user.click(
      screen.getByRole('button', { name: 'Özel Egzersiz Ekle' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Özel Egzersiz Ekle' });

    await user.click(within(dialog).getByRole('button', { name: 'Kaydet' }));

    expect(
      within(dialog).getByText('Egzersiz adı zorunludur.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Kategori seçin.')).toBeInTheDocument();

    const postCalls = spy.mock.calls.filter(
      (call) => call[0] === '/api/exercises' && call[1]?.method === 'POST',
    );
    expect(postCalls).toHaveLength(0);
  });

  it('başarılı özel egzersiz ekleme sonrası modalı kapatır, bildirim gösterir ve listeyi günceller', async () => {
    const user = userEvent.setup();
    const { spy } = mockExercisesBackend();

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    await user.click(
      screen.getByRole('button', { name: 'Özel Egzersiz Ekle' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Özel Egzersiz Ekle' });

    await user.type(
      within(dialog).getByLabelText(/Egzersiz Adı/),
      'Plank Tutuş',
    );
    await user.selectOptions(within(dialog).getByLabelText(/Kategori/), '3');
    await user.type(
      within(dialog).getByLabelText(/Açıklama/),
      'Merkez bölge denge çalışması.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Kaydet' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: 'Özel Egzersiz Ekle' }),
      ).not.toBeInTheDocument();
    });

    expect(screen.getByRole('status')).toHaveTextContent('"Plank Tutuş" eklendi.');
    expect(await screen.findByText('Plank Tutuş')).toBeInTheDocument();
    expect(screen.getByText('4 egzersiz')).toBeInTheDocument();

    const postCall = spy.mock.calls.find(
      (call) => call[0] === '/api/exercises' && call[1]?.method === 'POST',
    );
    expect(postCall?.[1]?.headers).toMatchObject({
      Authorization: 'Bearer exercise-test-jwt',
    });
    expect(JSON.parse(String(postCall?.[1]?.body))).toEqual({
      name: 'Plank Tutuş',
      categoryId: 3,
      description: 'Merkez bölge denge çalışması.',
    });
  });

  it('özel egzersiz ekleme API hatasında ProblemDetails mesajını modal içinde gösterir', async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';

      if (url === '/api/categories') {
        return jsonResponse(SAMPLE_CATEGORIES, 200);
      }
      if (url.startsWith('/api/exercises') && method === 'GET') {
        return jsonResponse(SAMPLE_EXERCISES, 200);
      }
      if (url === '/api/exercises' && method === 'POST') {
        return jsonResponse(
          {
            status: 400,
            title: 'Doğrulama hatası',
            detail: 'Egzersiz bilgileri geçersiz.',
            errorCode: 'validation_error',
            errors: {
              name: ['Egzersiz adı 1 ile 100 karakter arasında olmalıdır.'],
            },
          },
          400,
        );
      }
      return jsonResponse({}, 404);
    });

    render(<App initialPath="/exercises" initialSession={TEST_SESSION} />);
    await screen.findByText('Şınav');

    await user.click(
      screen.getByRole('button', { name: 'Özel Egzersiz Ekle' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Özel Egzersiz Ekle' });

    await user.type(within(dialog).getByLabelText(/Egzersiz Adı/), 'Deneme');
    await user.selectOptions(within(dialog).getByLabelText(/Kategori/), '1');
    await user.click(within(dialog).getByRole('button', { name: 'Kaydet' }));

    expect(
      await within(dialog).findByText('Egzersiz bilgileri geçersiz.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        'Egzersiz adı 1 ile 100 karakter arasında olmalıdır.',
      ),
    ).toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });
});
