STEPSAFE INTEGRATION SERVICE (TUGAS 3 - II3160 TST x II3140 PWAM)
Kelompok StepSafe (Kelas K01)
Anggota A (TST): Evan Nathanael Tanuri (18224019)
Anggota B (PWAM): Satria Guna Darma (18224011)

=====================================================================
1. DESKRIPSI LAYANAN GABUNGAN
=====================================================================
Layanan ini berjalan DI LUAR STB (di laptop atau VM terpisah) untuk
menggabungkan layanan inti StepSafe dengan dua layanan kelompok mitra:
  1) StepSafe (Kelompok Sendiri - K01)
     URL      : https://stepsafe.stei.fun/api
     Endpoint : GET /walkability, GET /insights
     Auth     : Header X-API-Key
  2) BerangkatPas (Mitra 1 - Emir M. Firassiyan & Ghaisan Nufail)
     URL      : https://tubesenamsks.stei.site
     Endpoint : POST /api/v1/recommendations/preview
     Auth     : Header X-API-Key (disimpan di integration/.env)
     Batas    : 5 req/detik (burst 10)
  3) CuliNear (Mitra 2 - K02 The Deadliners: Tiara & Salsabila)
     URL      : https://thedeadliners.stei.site/api
     Endpoint : GET /api/partner/tempat, GET /api/partner/ulasan
     Auth     : Header X-API-Key (disimpan di integration/.env)
     Batas    : 10 req/detik per kunci (burst 20)

Skenario Gabungan:
Pengguna memilih tujuan kuliner ramah keluarga/disabilitas dari CuliNear,
lalu layanan integrasi menggabungkannya dengan skor Walkability & hambatan
trotoar sekitar tujuan (StepSafe) serta rekomendasi jam berangkat jalan
kaki adaptif + buffer cuaca (BerangkatPas) dalam satu respons JSON.

=====================================================================
2. KETAHANAN GANGGUAN (FAULT TOLERANCE)
=====================================================================
- Setiap klien upstream memakai timeout 8 detik (AbortSignal.timeout).
- Setiap respons disimpan pada cache memori TTL 15 menit (hemat rate limit).
- Jika salah satu STB mitra sedang offline (HTTP 503/530/timeout), layanan
  otomatis memakai stale cache bila tersedia atau menandai sumber sebagai
  "unavailable" tanpa menjatuhkan endpoint (tetap merespons HTTP 200 OK).

=====================================================================
3. CARA MENJALANKAN (DI LUAR STB)
=====================================================================
cd integration
cp .env.example .env
# Isi STEPSAFE_API_KEY, BERANGKATPAS_API_KEY, dan CULINEAR_API_KEY di .env
npm install
npm run dev

Swagger UI tersedia di: http://localhost:4000/docs
Health check          : http://localhost:4000/api/health

=====================================================================
4. CONTOH PENGUJIAN (CURL)
=====================================================================
# 1. Cek kesehatan layanan integrasi dan 3 upstream
curl -s http://localhost:4000/api/health

# 2. Ambil daftar destinasi kuliner ramah disabilitas dari CuliNear
curl -s "http://localhost:4000/api/destinations?accessibleOnly=true"

# 3. Buat rencana perjalanan gabungan (StepSafe + BerangkatPas + CuliNear)
curl -s -X POST http://localhost:4000/api/trip-plan \
  -H "Content-Type: application/json" \
  -d '{
    "origin": { "lat": -6.8915, "lng": 107.6107, "label": "Kampus ITB Ganesha" },
    "destination": { "lat": -6.9175, "lng": 107.6191, "label": "Warung Nasi Ibu Rasti" },
    "date": "2026-12-10",
    "arrivalTime": "12:00",
    "mode": "walk",
    "radius": 500
  }'
