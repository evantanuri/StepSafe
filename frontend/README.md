# StepSafe Mobile (II3140 PWAM)

Aplikasi React Native (Expo, TypeScript) untuk StepSafe, Kelompok StepSafe K01.
Pengguna dapat melihat kondisi trotoar dan Walkability Index di suatu area, melaporkan
hambatan, memvalidasi laporan pengguna lain, dan memeriksa kondisi jalan kaki di sekitar
tujuan dari kelompok mitra.

- Pengembang: Satria Guna Darma (18224011), Anggota B
- Backend: `../backend` (Evan Nathanael Tanuri, Anggota A), kontrak resmi `../backend/openapi.yaml`
- API produksi: `https://stepsafe.stei.fun/api`

## Fitur dan layar

| Layar | Navigasi | Endpoint |
| --- | --- | --- |
| Masuk dan Daftar (satu layar, pengalih beranimasi) | Stack Auth | `POST /auth/login`, `POST /auth/register` |
| Peta Walkability | Tab Peta | `GET /walkability`, `GET /reports` |
| Ringkasan Area | Tab Ringkasan | `GET /insights` |
| Laporkan Kondisi (form dengan validasi) | Tab Lapor (tombol tengah) | `POST /reports` |
| Tujuan Mitra (faskes dan wisata) | Tab Tujuan | API kelompok mitra (lihat bagian Integrasi) |
| Profil dan reputasi | Tab Profil | `GET /auth/me`, `GET /health` |
| Detail Laporan dan validasi silang | Stack | `GET /reports/{id}`, `POST /reports/{id}/validate` |
| Kondisi Sekitar Tujuan | Stack | `GET /walkability`, `GET /reports` |

Penanganan kondisi:

- Loading, error dengan tombol coba lagi, dan data kosong di setiap layar data.
- Data terakhir disimpan (AsyncStorage) dan ditampilkan beserta waktunya saat server tidak terjangkau.
- Satu API mitra yang mati tidak menghapus data mitra lain. Ada timeout 6 detik, fallback cache, dan pesan jelas.
- JWT disimpan di SecureStore. Saat token ditolak (401), pengguna diarahkan login ulang dan draf laporan tetap tersimpan.
- Area tanpa laporan terverifikasi ditampilkan sebagai "Data belum cukup", bukan skor 100.
- Tombol validasi mengikuti aturan backend: pelapor tidak bisa memvalidasi laporannya sendiri, satu akun satu kali per laporan, dan tombol hanya muncul pada status yang relevan.

## Menjalankan aplikasi

Prasyarat: Node.js 20 atau lebih baru, aplikasi Expo Go (SDK 58) di HP Android.

```bash
npm install
npm run dev
```

`npm run dev` mendeteksi IP laptop saat ini, menulis `.env.development.local`, lalu menjalankan
`expo start` dengan QR yang memakai IP yang sama. Jalankan ulang setiap pindah jaringan, karena
IP laptop (terutama di hotspot HP) bisa berubah.

Pindai QR code dengan Expo Go. HP dan laptop harus berada di jaringan yang sama, dan firewall
laptop harus mengizinkan port 8081 (Metro) dan 8088 (backend). `npm run dev` memeriksa firewalld
dan memberi peringatan jika port tertutup. Buka sekali secara permanen (tanpa `--permanent`, port
tertutup lagi setelah reboot atau reload):

```bash
sudo firewall-cmd --permanent --zone=public --add-port=8081/tcp --add-port=8088/tcp
sudo firewall-cmd --reload
```

Jika loading di Expo Go tidak selesai, buka `http://<IP-laptop>:8081/status` dari browser HP.
Halaman itu harus menampilkan `packager-status:running`.

Backend lokal (dari root repositori):

```bash
cp .env.example .env
docker compose up -d --build db core-service gateway
curl http://localhost:8088/api/health
```

Tanpa `.env.development.local`, aplikasi memakai API produksi.

### Akun demo

| Email | Password |
| --- | --- |
| `demo@stepsafe.test` | `demo123` |
| `evan@stepsafe.test` | `evan123` |
| `satria@stepsafe.test` | `satria123` |

Untuk mendemokan verifikasi: buat laporan dengan satu akun, lalu konfirmasi dengan dua akun lain.
Laporan berlaku 7 hari sejak dibuat.

## Testing

```bash
npm test             # unit dan komponen (Jest + React Native Testing Library)
npm run typecheck    # TypeScript strict
EXPO_PUBLIC_API_URL=http://localhost:8088/api npm run test:live   # uji integrasi ke backend sungguhan
```

`test:live` memakai `jest.live.config.js` (Node murni, fetch asli) dan menulis data uji memakai
akun demo. Terhadap server produksi, penulisan data hanya berjalan jika
`STEPSAFE_LIVE_ALLOW_PROD_WRITE=1`.

Cakupan test:

- Validasi form dan payload yang sesuai kontrak.
- Aturan domain: tombol validasi, "Data belum cukup", dan format data.
- `ApiService`: header JWT, pemetaan error, 401, 429, 530, jaringan putus, dan timeout.
- `PartnerService`: cache fallback, timeout, satu mitra mati, dan mode uji.
- Komponen layar Login dan kartu skor.
- Uji live alur laporan, validasi silang, dan agregasi skor.

## Build APK (EAS)

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile production
```

Profil `production` dan `preview` menghasilkan `.apk` dengan `EXPO_PUBLIC_API_URL=https://stepsafe.stei.fun/api`.
Ganti nama hasil unduhan menjadi `Aplikasi_Release.apk`.

Profil `preview` dan `production` di `eas.json` memakai field `environment`, sehingga environment
variable yang disimpan di EAS (`eas env:set`) tersedia saat build bila nanti diperlukan.

## Peta

Daftar skor dan laporan di bawah peta adalah lembar bawah (`src/components/BottomSheet.tsx`).
Pegangan di atasnya bisa digeser atau diketuk: ke atas menjadi daftar layar penuh tanpa peta,
ke bawah memperbesar peta. Tombol perbesar peta juga memindahkan lembar ke posisi rendah.

Peta memakai OpenStreetMap lewat Leaflet 1.9.4 di dalam WebView (`src/components/OsmMap.tsx`).
Tidak ada API key maupun billing, sehingga peta tampil sama di Expo Go dan APK.

- Leaflet disertakan di aplikasi (`src/components/osm/leafletAssets.ts`, dibuat oleh
  `node scripts/vendor-leaflet.js`), jadi peta tidak bergantung pada CDN.
- Tile diambil dari `tile.openstreetmap.org` dengan atribusi "© OpenStreetMap" sesuai kebijakan
  tile OSM. Pemakaian aplikasi demo ini jauh di bawah batas wajar.
- Tombol "Rute jalan kaki" tetap membuka Google Maps lewat tautan biasa, yang tidak memerlukan key.
- Peta awalnya direncanakan memakai Google Maps SDK. Rencana itu diganti karena akun billing
  Google Cloud tidak dapat dibuat.

## Tampilan (neo-brutalist)

Tampilan mengikuti desain Figma "StepSafe UI Mobile" (halaman Screens dan Design System).

- Token warna ada di `src/theme/colors.ts`: amber logo `#F5A30F` untuk aksi utama, tinta
  `#111111` untuk garis dan teks, latar krem `#FFF6E5`, navy `#13233A` untuk splash dan Login.
  Amber tidak dipakai sebagai warna teks di latar terang. Tautan memakai `primaryDeep` `#8C5200`.
- Kartu, tombol, dan input memakai garis tinta 2 px dan bayangan tegas tanpa blur
  (`hardShadow()` dengan `boxShadow`). Tombol tampak "tertekan" saat disentuh.
- Font Atkinson Hyperlegible Next (`src/theme/typography.ts`), dirancang untuk keterbacaan
  tinggi. Setiap ketebalan punya `fontFamily` sendiri karena Android tidak memilih berkas font
  kustom lewat `fontWeight`. Splash native tetap tampil sampai font selesai dimuat.
- Tab bar kustom (`src/navigation/BrandTabBar.tsx`) dengan urutan Peta, Ringkasan, Lapor,
  Tujuan, Profil. Lapor adalah aksi utama sehingga tampil sebagai tombol bulat yang menonjol.
- Masuk dan Daftar (`src/screens/AuthScreen.tsx`, `src/components/auth/`) memakai foto trotoar
  yang memudar ke navy (`expo-linear-gradient`) dan kartu form dengan pengalih Masuk/Daftar.
  Keduanya satu layar agar perpindahan meniru Smart Animate Figma: banner memanjang atau
  menyusut (400/240), kartu bergeser, penanda tab meluncur, dan judul serta form bertukar dengan
  crossfade, semuanya 350 ms ease-in-out (`Animated`). Animasi dilewati jika
  "Kurangi gerakan" aktif. Menekan chip StepSafe di kiri atas memutar ulang splash selama 2 siklus
  animasi (`SplashReplay`). Foto: Luis Gonzalez (Pexels),
  `assets/login-banner.jpg`.

## Logo dan animasi splash

Logo adalah huruf S isometrik dari 9 balok bergaya LEGO, digambar dengan `react-native-svg`
(`src/components/brand/AnimatedLogo.tsx`). Geometri, warna, dan waktu animasi ada di satu
berkas, `src/components/brand/logoGeometry.ts`, dan sama dengan frame "01 Splash" di Figma.

- Saat aplikasi dibuka, `BrandSplash` tampil dengan latar navy dan tanpa progress bar, minimal
  2 siklus animasi (4,12 detik) atau sampai sesi selesai dipulihkan jika lebih lama.
- Animasi: tiap balok melompat bergantian mengikuti jalur S. Jedanya 150 ms per balok, naik
  180 ms (ease-out) setinggi 14/220 lebar logo, lalu turun 180 ms (ease-in). Setelah itu jeda
  500 ms, sehingga satu siklus 2,06 detik dan berulang terus.
- Animasi berjalan di native driver (`translateY`), jadi tidak membebani thread JS.
- Animasi berhenti jika pengguna mengaktifkan "Kurangi gerakan". Logo diam juga bisa dipakai
  dengan `<AnimatedLogo animated={false} />`.
- Jika geometri atau waktu diubah, perbarui juga keyframe di Figma. Tes
  `__tests__/animatedLogo.test.tsx` mengunci urutan gambar dan siklus 2,06 detik.

## Integrasi kelompok mitra

Status: kontrak API dua kelompok mitra (faskes dan wisata) belum disepakati. Tab Tujuan masih
memakai data contoh yang diberi label jelas.

Setelah kontrak tersedia, ganti entri `PARTNER_SOURCES` di `src/services/PartnerService.ts`
dengan `createHttpSource({...})`. Fungsi `mapItem` menerjemahkan format mitra ke model StepSafe.
Layar tidak perlu diubah.

API key mitra tidak boleh disimpan di aplikasi. Panggilan yang membutuhkan key sebaiknya
melalui layanan integrasi milik tim (Tugas 3).

## Struktur folder

```text
src/
  config/       URL API dan konstanta domain
  context/      AuthContext (sesi JWT), AreaContext (titik dan radius bersama)
  components/   Komponen UI bersama
  hooks/        useForm, useCurrentLocation, useRemoteData
  navigation/   Stack + tab (React Navigation)
  screens/      Layar aplikasi
  services/     ApiService, PartnerService, cache, draf laporan
  types/        Tipe data sesuai openapi.yaml
  utils/        Validasi, label, aturan validasi, format, geo
__tests__/      Test Jest (live/ untuk uji integrasi)
```
