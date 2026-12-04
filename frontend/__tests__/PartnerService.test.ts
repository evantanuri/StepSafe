import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchWithCache } from '../src/services/cache';
import {
  createHttpSource,
  loadAllSources,
  loadSource,
  setSimulatedPartnerOutage,
  type PartnerDestination,
  type PartnerSource,
} from '../src/services/PartnerService';

const RS: PartnerDestination = {
  id: 'rs-1',
  name: 'Klinik Uji',
  type: 'faskes',
  latitude: -6.89,
  longitude: 107.61,
};

function source(fetchDestinations: PartnerSource['fetchDestinations'], id = 'faskes'): PartnerSource {
  return { id, title: 'Faskes', type: 'faskes', groupName: 'Kelompok Uji', isDemo: false, fetchDestinations };
}

beforeEach(async () => {
  await AsyncStorage.clear();
  setSimulatedPartnerOutage(false);
});

describe('loadSource: ketahanan saat API mitra gagal', () => {
  it('mengembalikan data langsung dan menyimpannya ke cache', async () => {
    const result = await loadSource(source(async () => [RS]));
    expect(result.status).toBe('live');
    expect(result.items).toEqual([RS]);
    expect(result.savedAt).toBeDefined();
  });

  it('memakai cache terakhir saat mitra mati', async () => {
    await loadSource(source(async () => [RS]));
    const result = await loadSource(
      source(async () => {
        throw new Error('HTTP 503');
      }),
    );
    expect(result.status).toBe('cache');
    expect(result.items).toEqual([RS]);
    expect(result.errorMessage).toBe('Layanan mitra sedang tidak dapat dijangkau.');
  });

  it('mengembalikan status error tanpa melempar exception jika belum ada cache', async () => {
    const result = await loadSource(
      source(async () => {
        throw new Error('ECONNREFUSED');
      }),
    );
    expect(result).toMatchObject({ status: 'error', items: [] });
  });

  it('berhenti saat timeout walaupun mitra tidak pernah merespons', async () => {
    const hanging = source(() => new Promise<PartnerDestination[]>(() => undefined));
    const result = await loadSource(hanging, 50);
    expect(result.status).toBe('error');
    expect(result.errorMessage).toBe('Layanan mitra terlalu lama merespons.');
  });

  it('mode uji "mitra mati" memaksa jalur fallback', async () => {
    await loadSource(source(async () => [RS]));
    setSimulatedPartnerOutage(true);
    const result = await loadSource(source(async () => [RS]));
    expect(result.status).toBe('cache');
    expect(result.errorMessage).toMatch(/mode uji/);
  });
});

describe('loadAllSources', () => {
  it('satu mitra gagal tidak menghapus data mitra lain', async () => {
    const results = await loadAllSources([
      source(async () => [RS], 'faskes'),
      source(async () => {
        throw new Error('down');
      }, 'wisata'),
    ]);
    expect(results.map((result) => result.status)).toEqual(['live', 'error']);
    expect(results[0].items).toHaveLength(1);
  });
});

describe('createHttpSource (anti-corruption layer)', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('menerjemahkan format mitra dan membuang item tanpa koordinat valid', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [
          { kode: 'A1', nama: 'RS Mitra', lokasi: { lat: -6.9, lon: 107.6 } },
          { kode: 'A2', nama: 'Tanpa koordinat', lokasi: { lat: null, lon: null } },
        ],
      }),
    }) as unknown as typeof fetch;

    const httpSource = createHttpSource({
      id: 'faskes',
      title: 'Faskes',
      type: 'faskes',
      groupName: 'Kelompok Uji',
      url: 'https://mitra.example/api/faskes',
      extractItems: (body) => (body as { data: unknown[] }).data,
      mapItem: (raw) => {
        const item = raw as { kode: string; nama: string; lokasi: { lat: number; lon: number } };
        return {
          id: item.kode,
          name: item.nama,
          type: 'faskes',
          latitude: Number(item.lokasi.lat ?? NaN),
          longitude: Number(item.lokasi.lon ?? NaN),
        };
      },
    });

    const result = await loadSource(httpSource);
    expect(result.status).toBe('live');
    expect(result.items).toEqual([
      { id: 'A1', name: 'RS Mitra', type: 'faskes', latitude: -6.9, longitude: 107.6 },
    ]);
  });
});

describe('fetchWithCache untuk data StepSafe', () => {
  it('mengembalikan salinan tersimpan saat server tidak terjangkau', async () => {
    await fetchWithCache('area/uji', async () => ({ score: 56 }));
    const failure = new Error('NETWORK_ERROR');
    const result = await fetchWithCache('area/uji', async () => {
      throw failure;
    });
    expect(result).toMatchObject({ data: { score: 56 }, fromCache: true, error: failure });
  });

  it('melempar error asli jika belum ada salinan', async () => {
    await expect(
      fetchWithCache('area/baru', async () => {
        throw new Error('NETWORK_ERROR');
      }),
    ).rejects.toThrow('NETWORK_ERROR');
  });
});
