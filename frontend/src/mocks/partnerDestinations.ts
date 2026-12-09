import type { PartnerDestination } from '../services/PartnerService';

// DATA CONTOH, bukan data mitra asli.
// Dipakai sementara sampai kontrak API dua kelompok mitra (faskes dan wisata)
// disepakati. Nama sengaja generik agar tidak dianggap data nyata.

export const DEMO_HEALTH_FACILITIES: PartnerDestination[] = [
  {
    id: 'demo-faskes-1',
    name: 'Klinik Contoh Ganesha',
    type: 'faskes',
    latitude: -6.8932,
    longitude: 107.6098,
    address: 'Sekitar Jl. Ganesha (contoh)',
    description: 'Klinik umum. Jam layanan contoh 08.00 sampai 20.00.',
  },
  {
    id: 'demo-faskes-2',
    name: 'Puskesmas Contoh Dago',
    type: 'faskes',
    latitude: -6.8869,
    longitude: 107.6135,
    address: 'Sekitar Jl. Ir. H. Juanda (contoh)',
    description: 'Layanan rawat jalan dan imunisasi (contoh).',
  },
  {
    id: 'demo-faskes-3',
    name: 'Apotek Contoh Tamansari',
    type: 'faskes',
    latitude: -6.8951,
    longitude: 107.6072,
    address: 'Sekitar Jl. Tamansari (contoh)',
    description: 'Apotek 24 jam (contoh).',
  },
];

export const DEMO_TOURISM_DESTINATIONS: PartnerDestination[] = [
  {
    id: 'demo-wisata-1',
    name: 'Taman Contoh Ganesha',
    type: 'wisata',
    latitude: -6.8938,
    longitude: 107.6113,
    address: 'Sekitar kawasan Ganesha (contoh)',
    description: 'Taman kota untuk berjalan santai (contoh).',
  },
  {
    id: 'demo-wisata-2',
    name: 'Museum Contoh Bandung',
    type: 'wisata',
    latitude: -6.8899,
    longitude: 107.6152,
    address: 'Sekitar Dago (contoh)',
    description: 'Destinasi sejarah kota (contoh).',
  },
];
