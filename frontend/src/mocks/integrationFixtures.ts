import type {
  RawDestinationsResponse,
  RawTripPlanResponse,
} from '../types/integration';

// DATA CONTOH, bukan data mitra asli.
// Dipakai selama EXPO_PUBLIC_INTEGRATION_URL kosong (layanan integrasi belum
// punya URL publik). Bentuk JSON sama persis dengan respons layanan integrasi,
// jadi data ini melewati pemeta yang sama dengan data nyata. Layar menampilkan
// banner "Data contoh" selama mode ini aktif.

export const DEMO_DESTINATIONS_RESPONSE: RawDestinationsResponse = {
  status: 'live',
  count: 4,
  attribution: 'Data kuliner: CuliNear (K02 The Deadliners)',
  destinations: [
    {
      id: 'demo-tempat-1',
      name: 'Warung Nasi Contoh',
      type: 'kuliner',
      category: 'Sunda',
      city: 'Bandung',
      address: 'Sekitar Jl. Ganesha (contoh)',
      latitude: -6.8932,
      longitude: 107.6098,
      distance_m: null,
      open_hours: '10:00-21:00',
      accessibility_facilities: ['ramp', 'akses_kursi_roda', 'toilet_luas'],
      general_facilities: ['parkir', 'wifi'],
      description: '',
    },
    {
      id: 'demo-tempat-2',
      name: 'Kedai Kopi Contoh',
      type: 'kuliner',
      category: 'Kafe',
      city: 'Bandung',
      address: 'Sekitar Jl. Dago (contoh)',
      latitude: -6.8869,
      longitude: 107.6135,
      distance_m: null,
      open_hours: '08:00-22:00',
      accessibility_facilities: ['ramp', 'kursi_bersandaran'],
      general_facilities: ['wifi'],
      description: '',
    },
    {
      id: 'demo-tempat-3',
      name: 'Bakmi Contoh',
      type: 'kuliner',
      category: 'Mi',
      city: 'Bandung',
      address: 'Sekitar Jl. Tamansari (contoh)',
      latitude: -6.8995,
      longitude: 107.6079,
      distance_m: null,
      open_hours: '11:00-20:00',
      accessibility_facilities: ['akses_kursi_roda'],
      general_facilities: [],
      description: '',
    },
    {
      id: 'demo-tempat-4',
      name: 'Soto Contoh',
      type: 'kuliner',
      category: 'Tradisional',
      city: 'Bandung',
      address: 'Sekitar Jl. Cisitu (contoh)',
      latitude: -6.8781,
      longitude: 107.6142,
      distance_m: null,
      open_hours: null,
      accessibility_facilities: [],
      general_facilities: ['parkir'],
      description: '',
    },
  ],
};

export const DEMO_TRIP_PLAN_RESPONSE: RawTripPlanResponse = {
  sources: {
    berangkatpas: {
      source: 'berangkatpas',
      state: 'live',
      data: {
        arrivalAt: '2026-12-10T12:00:00+07:00',
        departAt: '2026-12-10T11:32:00+07:00',
        totalMinutes: 28,
        routeMinutes: 15,
        weatherMinutes: 3,
        bufferMinutes: 10,
        estimate: null,
      },
    },
    culinear_reviews: {
      source: 'culinear',
      state: 'live',
      data: [
        {
          id: 'demo-ulasan-1',
          tempat_id: 'demo-tempat-1',
          penulis: 'Pengguna contoh A',
          persona: 'disabilitas',
          rating: 4,
          komentar: 'Ulasan contoh: pintu masuk punya ramp landai.',
        },
      ],
    },
  },
};
