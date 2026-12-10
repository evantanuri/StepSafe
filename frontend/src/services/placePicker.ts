import type { PlaceResult } from './GeocodingService';

// Penghubung layar Cari Lokasi dengan form Lapor. Form mendaftarkan penerima sebelum
// membuka layar pencarian; tempat yang dipilih dikirim ke penerima itu saja, sehingga
// titik laporan berubah tanpa mengubah titik area di tab Peta.

type PlaceHandler = (place: PlaceResult) => void;

let pendingHandler: PlaceHandler | null = null;

export function setPlacePickHandler(handler: PlaceHandler): void {
  pendingHandler = handler;
}

/** Ambil penerima sekali pakai; pemanggilan berikutnya mengembalikan null. */
export function takePlacePickHandler(): PlaceHandler | null {
  const handler = pendingHandler;
  pendingHandler = null;
  return handler;
}
