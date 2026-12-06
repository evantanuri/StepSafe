import AsyncStorage from '@react-native-async-storage/async-storage';

// Backend tidak memberi tahu apakah pengguna sudah memvalidasi suatu laporan.
// Satu akun hanya boleh memvalidasi satu kali per laporan (apa pun aksinya),
// jadi aplikasi mencatatnya secara lokal untuk menyembunyikan tombol validasi.

const keyFor = (userId: number) => `@stepsafe/validated/${userId}`;

export async function getValidatedReportIds(userId: number): Promise<number[]> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(userId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is number => Number.isInteger(id)) : [];
  } catch {
    return [];
  }
}

export async function markReportValidated(userId: number, reportId: number): Promise<void> {
  try {
    const ids = await getValidatedReportIds(userId);
    if (ids.includes(reportId)) return;
    await AsyncStorage.setItem(keyFor(userId), JSON.stringify([...ids, reportId]));
  } catch {
    // Jika gagal disimpan, server tetap menolak validasi ganda (409).
  }
}
