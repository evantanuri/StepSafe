import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEMO_DESTINATIONS_RESPONSE } from '../src/mocks/integrationFixtures';
import {
  createHttpTransport,
  demoTransport,
  loadDestinations,
  loadTripPlan,
  mapDeparture,
  mapDestination,
  mapReviews,
  setSimulatedPartnerOutage,
  type IntegrationTransport,
} from '../src/services/IntegrationService';
import type { RawDestination, TripPlanInput } from '../src/types/integration';

const SPOT: RawDestination = {
  id: 'tempat-1',
  name: 'Warung Uji',
  type: 'kuliner',
  category: 'Sunda',
  city: 'Bandung',
  address: 'Jl. Uji 1',
  latitude: -6.89,
  longitude: 107.61,
  distance_m: 120,
  open_hours: '10:00-21:00',
  accessibility_facilities: ['ramp', 'akses_kursi_roda'],
  general_facilities: ['parkir'],
  description: '',
};

const PREVIEW = {
  arrivalAt: '2026-12-10T12:00:00+07:00',
  departAt: '2026-12-10T11:32:00+07:00',
  totalMinutes: 28,
  routeMinutes: 15,
  weatherMinutes: 3,
  bufferMinutes: 10,
  estimate: null,
};

const REVIEW = {
  id: 'u1',
  tempat_id: 'tempat-1',
  penulis: 'Penguji',
  persona: 'disabilitas',
  rating: 4,
  komentar: 'Ramp landai.',
};

const PLAN_INPUT: TripPlanInput = {
  origin: { lat: -6.8915, lng: 107.6107, label: 'Kampus ITB Ganesha' },
  destination: { lat: -6.89, lng: 107.61, label: 'Warung Uji' },
  tempatId: 'tempat-1',
  date: '2026-12-10',
  arrivalTime: '12:00',
  mode: 'walk',
};

function transport(overrides: Partial<IntegrationTransport>): IntegrationTransport {
  return {
    isDemo: false,
    getDestinations: async () => ({ status: 'live', count: 1, destinations: [SPOT] }),
    postTripPlan: async () => ({
      sources: {
        berangkatpas: { source: 'berangkatpas', state: 'live', data: PREVIEW },
        culinear_reviews: { source: 'culinear', state: 'live', data: [REVIEW] },
      },
    }),
    ...overrides,
  };
}

const failing = (message = 'down') =>
  async () => {
    throw new Error(message);
  };

beforeEach(async () => {
  await AsyncStorage.clear();
  setSimulatedPartnerOutage(false);
});

describe('pemeta respons layanan integrasi', () => {
  it('memetakan tempat CuliNear ke model aplikasi', () => {
    expect(mapDestination(SPOT)).toEqual({
      id: 'tempat-1',
      name: 'Warung Uji',
      category: 'Sunda',
      address: 'Jl. Uji 1',
      latitude: -6.89,
      longitude: 107.61,
      openHours: '10.00-21.00',
      accessibilityFacilities: ['ramp', 'akses_kursi_roda'],
      generalFacilities: ['parkir'],
      description: '',
    });
  });

  it('membuang tempat tanpa nama atau dengan koordinat tidak valid', () => {
    expect(mapDestination({ ...SPOT, name: '  ' })).toBeNull();
    expect(mapDestination({ ...SPOT, latitude: 200 })).toBeNull();
    expect(mapDestination({ ...SPOT, longitude: Number.NaN })).toBeNull();
    expect(mapDestination(null)).toBeNull();
  });

  it('mengambil jam berangkat dari string WIB tanpa terpengaruh zona waktu perangkat', () => {
    expect(mapDeparture(PREVIEW)).toMatchObject({ departAt: '11.32', arrivalAt: '12.00', totalMinutes: 28 });
    expect(mapDeparture({ ...PREVIEW, estimate: 'car_profile_proxy_for_motorcycle' })?.isApproximation).toBe(true);
    expect(mapDeparture({ ...PREVIEW, totalMinutes: 'x' })).toBeNull();
  });

  it('memetakan ulasan dan membatasi rating 1 sampai 5', () => {
    expect(mapReviews([{ ...REVIEW, rating: 9 }, { bogus: true }])).toEqual([
      { id: 'u1', author: 'Penguji', rating: 5, comment: 'Ramp landai.' },
    ]);
  });
});

describe('loadDestinations: ketahanan saat mitra atau layanan integrasi gagal', () => {
  it('data segar ditampilkan tanpa penanda dan disimpan', async () => {
    const result = await loadDestinations(transport({}));
    expect(result.destinations.view).toBe('live');
    expect(result.destinations.data).toHaveLength(1);
  });

  it('layanan integrasi mati: memakai salinan tersimpan beserta pesannya', async () => {
    await loadDestinations(transport({}));
    const result = await loadDestinations(transport({ getDestinations: failing() }));
    expect(result.destinations).toMatchObject({
      view: 'stale',
      message: 'Layanan integrasi tidak dapat dijangkau.',
    });
    expect(result.destinations.data?.[0].name).toBe('Warung Uji');
    expect(result.destinations.savedAt).toBeDefined();
  });

  it('CuliNear unavailable (HTTP 200 berisi daftar kosong) tidak menimpa salinan yang baik', async () => {
    await loadDestinations(transport({}));
    const down = transport({
      getDestinations: async () => ({ status: 'unavailable', count: 0, destinations: [], error: 'HTTP 530' }),
    });
    const first = await loadDestinations(down);
    const second = await loadDestinations(down);
    expect(first.destinations).toMatchObject({ view: 'stale', message: 'CuliNear sedang tidak dapat dijangkau.' });
    expect(second.destinations.data).toHaveLength(1);
  });

  it('stale_cache dari layanan integrasi ditandai tersimpan', async () => {
    const result = await loadDestinations(
      transport({
        getDestinations: async () => ({
          status: 'stale_cache',
          savedAt: '2026-12-09T02:00:00.000Z',
          count: 1,
          destinations: [SPOT],
        }),
      }),
    );
    expect(result.destinations).toMatchObject({ view: 'stale', savedAt: '2026-12-09T02:00:00.000Z' });
  });

  it('tanpa salinan tersimpan: tidak tersedia, tanpa melempar exception', async () => {
    const result = await loadDestinations(transport({ getDestinations: failing() }));
    expect(result.destinations).toMatchObject({ view: 'unavailable', data: null });
  });

  it('berhenti saat timeout walaupun layanan tidak pernah merespons', async () => {
    const hanging = transport({ getDestinations: () => new Promise(() => undefined) });
    const result = await loadDestinations(hanging, 50);
    expect(result.destinations).toMatchObject({
      view: 'unavailable',
      message: 'Layanan integrasi terlalu lama merespons.',
    });
  });

  it('respons yang tidak sesuai kontrak dianggap gagal', async () => {
    const result = await loadDestinations(transport({ getDestinations: async () => ({ items: [] }) }));
    expect(result.destinations).toMatchObject({
      view: 'unavailable',
      message: 'Respons layanan integrasi tidak dapat dibaca.',
    });
  });

  it('mode uji "mitra mati" memaksa jalur fallback', async () => {
    await loadDestinations(transport({}));
    setSimulatedPartnerOutage(true);
    const result = await loadDestinations(transport({}));
    expect(result.destinations).toMatchObject({ view: 'stale' });
    expect(result.destinations.message).toMatch(/mode uji/);
  });

  it('mode data contoh memakai pemeta yang sama dan menandai isDemo', async () => {
    const result = await loadDestinations(demoTransport);
    expect(result.isDemo).toBe(true);
    expect(result.destinations.data).toHaveLength(DEMO_DESTINATIONS_RESPONSE.destinations.length);
  });
});

describe('loadTripPlan: setiap sumber berdiri sendiri', () => {
  it('BerangkatPas mati tidak menghapus ulasan CuliNear', async () => {
    const result = await loadTripPlan(
      PLAN_INPUT,
      transport({
        postTripPlan: async () => ({
          sources: {
            berangkatpas: { source: 'berangkatpas', state: 'unavailable', error: 'timeout', data: null },
            culinear_reviews: { source: 'culinear', state: 'live', data: [REVIEW] },
          },
        }),
      }),
    );
    expect(result.departure).toMatchObject({
      view: 'unavailable',
      message: 'BerangkatPas sedang tidak dapat dijangkau.',
    });
    expect(result.reviews.view).toBe('live');
    expect(result.reviews.data).toHaveLength(1);
  });

  it('layanan integrasi mati: kedua sumber kembali ke salinan masing-masing', async () => {
    await loadTripPlan(PLAN_INPUT, transport({}));
    const result = await loadTripPlan(PLAN_INPUT, transport({ postTripPlan: failing() }));
    expect(result.departure).toMatchObject({ view: 'stale' });
    expect(result.departure.data?.departAt).toBe('11.32');
    expect(result.reviews).toMatchObject({ view: 'stale' });
  });

  it('jam tiba berbeda tidak memakai salinan jam berangkat lain', async () => {
    await loadTripPlan(PLAN_INPUT, transport({}));
    const result = await loadTripPlan(
      { ...PLAN_INPUT, arrivalTime: '13:00' },
      transport({ postTripPlan: failing() }),
    );
    expect(result.departure.view).toBe('unavailable');
    expect(result.reviews.view).toBe('stale');
  });
});

describe('transport HTTP', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('memanggil endpoint layanan integrasi dengan tanggal dan tempat eksplisit', async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => ({ sources: { berangkatpas: null, culinear_reviews: null } }),
    }));
    global.fetch = fetchMock as unknown as typeof fetch;
    const http = createHttpTransport('https://int.contoh.test/api/');
    await loadTripPlan(PLAN_INPUT, http);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://int.contoh.test/api/trip-plan');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toMatchObject({
      tempat_id: 'tempat-1',
      date: '2026-12-10',
      arrivalTime: '12:00',
      mode: 'walk',
    });
  });

  it('HTTP selain 2xx menjadi pesan yang jelas', async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 502 })) as unknown as typeof fetch;
    const result = await loadDestinations(createHttpTransport('https://int.contoh.test/api'));
    expect(result.destinations.message).toBe('Layanan integrasi sedang bermasalah.');
  });

  it('meminta semua tempat sekali dengan perPage, tanpa filter di server', async () => {
    const fetchMock = jest.fn(async () => ({
      ok: true,
      json: async () => ({ status: 'live', count: 0, destinations: [] }),
    }));
    global.fetch = fetchMock as unknown as typeof fetch;
    await loadDestinations(createHttpTransport('https://int.contoh.test/api'));
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(url).toBe('https://int.contoh.test/api/destinations?perPage=100');
  });
});

// Respons asli layanan integrasi (integration/ di develop, dijalankan lokal tanpa API key mitra,
// 9 Des 2026). Menjaga pemeta tetap cocok dengan bentuk JSON yang benar-benar dikirim.
describe('respons asli layanan integrasi tanpa API key mitra', () => {
  const RECORDED_DESTINATIONS = {
    status: 'unavailable',
    error: 'CULINEAR_API_KEY belum diatur di integration/.env.',
    count: 0,
    destinations: [],
    attribution: 'Data kuliner: CuliNear (K02 The Deadliners)',
  };
  const RECORDED_TRIP_PLAN = {
    summary: { walkability_score: null, recommended_depart_at: null },
    sources: {
      stepsafe_walkability: { source: 'stepsafe', state: 'unavailable', error: 'HTTP 530', data: null },
      berangkatpas: {
        source: 'berangkatpas',
        state: 'unavailable',
        error: 'BERANGKATPAS_API_KEY belum diatur di integration/.env.',
        data: null,
      },
      culinear_spot: { source: 'culinear', state: 'unavailable', data: null },
      culinear_reviews: {
        source: 'culinear',
        state: 'unavailable',
        error: 'CULINEAR_API_KEY belum diatur di integration/.env.',
        data: null,
      },
    },
    attributions: ['Data kuliner: CuliNear (K02 The Deadliners)'],
  };

  it('daftar tempat menjadi "tidak tersedia" dengan pesan CuliNear', async () => {
    const result = await loadDestinations(transport({ getDestinations: async () => RECORDED_DESTINATIONS }));
    expect(result.destinations).toEqual({
      view: 'unavailable',
      data: null,
      message: 'CuliNear sedang tidak dapat dijangkau.',
    });
  });

  it('rencana perjalanan: kedua sumber tidak tersedia tanpa crash', async () => {
    const result = await loadTripPlan(PLAN_INPUT, transport({ postTripPlan: async () => RECORDED_TRIP_PLAN }));
    expect(result.departure.view).toBe('unavailable');
    expect(result.reviews.view).toBe('unavailable');
  });
});
