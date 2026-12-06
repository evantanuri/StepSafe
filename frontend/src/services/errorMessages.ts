// Pesan error untuk pengguna. Pesan VALIDATION_ERROR dari server berupa teks
// zod berbahasa Inggris, sehingga aplikasi selalu memakai pesan miliknya sendiri.

const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Email atau password salah.',
  EMAIL_EXISTS: 'Email sudah terdaftar. Silakan masuk dengan email tersebut.',
  UNAUTHORIZED: 'Sesi kamu berakhir. Silakan masuk lagi.',
  USER_NOT_FOUND: 'Akun tidak ditemukan. Silakan masuk lagi.',
  SELF_VALIDATION_FORBIDDEN: 'Kamu tidak bisa memvalidasi laporanmu sendiri.',
  ALREADY_VALIDATED: 'Kamu sudah pernah memvalidasi laporan ini.',
  REPORT_EXPIRED: 'Laporan sudah kedaluwarsa sehingga tidak bisa divalidasi.',
  REPORT_NOT_FOUND: 'Laporan tidak ditemukan. Mungkin sudah dihapus.',
  INVALID_REPORT_ID: 'ID laporan tidak valid.',
  VALIDATION_ERROR: 'Data yang dikirim belum valid. Periksa kembali isianmu.',
  TOO_MANY_REQUESTS: 'Terlalu banyak permintaan. Tunggu beberapa detik, lalu coba lagi.',
  NOT_FOUND: 'Layanan yang diminta tidak ditemukan di server.',
  INTERNAL_SERVER_ERROR: 'Terjadi kesalahan pada server StepSafe. Coba lagi nanti.',
  SERVICE_UNAVAILABLE: 'Server StepSafe sedang tidak dapat dijangkau. Coba lagi nanti.',
  NETWORK_ERROR: 'Tidak dapat terhubung ke server. Periksa koneksi internet, lalu coba lagi.',
  TIMEOUT: 'Server terlalu lama merespons. Coba lagi.',
  INVALID_RESPONSE: 'Respons server tidak dapat dibaca.',
  UNKNOWN_ERROR: 'Terjadi kesalahan. Coba lagi.',
};

export function codeFromHttpStatus(status: number): string {
  if (status === 400) return 'VALIDATION_ERROR';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 429) return 'TOO_MANY_REQUESTS';
  // 502/503/504 dari gateway dan 530 dari Cloudflare saat tunnel mati.
  if (status === 502 || status === 503 || status === 504 || status === 530) {
    return 'SERVICE_UNAVAILABLE';
  }
  if (status >= 500) return 'INTERNAL_SERVER_ERROR';
  return 'UNKNOWN_ERROR';
}

export function messageForCode(code: string): string {
  return MESSAGES[code] ?? MESSAGES.UNKNOWN_ERROR;
}
