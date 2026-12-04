// Menjalankan Expo untuk pengembangan dengan IP LAN laptop saat ini.
//
// IP laptop berubah setiap pindah jaringan, dan hotspot Android dapat mengacak
// subnet setiap kali dinyalakan. Skrip ini:
// 1. mendeteksi IPv4 antarmuka jaringan utama (bukan Docker atau loopback),
// 2. menulis .env.development.local agar aplikasi memanggil backend di IP itu,
// 3. menjalankan `expo start` dengan QR yang memakai IP yang sama.
//
// Pemakaian: npm run dev            (argumen lain diteruskan ke expo start)
//            npm run dev -- --dry-run  (hanya deteksi IP dan tulis file env)
// Paksa IP tertentu: STEPSAFE_LAN_IP=192.168.1.10 npm run dev
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const API_PORT = process.env.STEPSAFE_API_PORT || '8088';
const IGNORED_INTERFACES = /^(lo|docker|br-|veth|virbr|vmnet|vboxnet|tailscale|tun|tap|wg)/;

function interfaceRank(name) {
  if (/^(wl|wlan)/.test(name)) return 0;
  if (/^(en|eth)/.test(name)) return 1;
  return 2;
}

function detectLanAddress() {
  if (process.env.STEPSAFE_LAN_IP) {
    return { name: 'STEPSAFE_LAN_IP', address: process.env.STEPSAFE_LAN_IP };
  }
  const candidates = [];
  for (const [name, addresses] of Object.entries(os.networkInterfaces())) {
    if (IGNORED_INTERFACES.test(name)) continue;
    for (const address of addresses || []) {
      if (address.family === 'IPv4' && !address.internal) {
        candidates.push({ name, address: address.address });
      }
    }
  }
  candidates.sort((a, b) => interfaceRank(a.name) - interfaceRank(b.name));
  return candidates[0] || null;
}

const projectRoot = process.cwd();
if (!fs.existsSync(path.join(projectRoot, 'app.json'))) {
  console.error('Jalankan dari folder frontend: npm run dev');
  process.exit(1);
}

const lan = detectLanAddress();
if (!lan) {
  console.error('IP LAN tidak ditemukan. Sambungkan laptop ke Wi-Fi atau hotspot terlebih dahulu.');
  process.exit(1);
}

const apiUrl = `http://${lan.address}:${API_PORT}/api`;
fs.writeFileSync(
  path.join(projectRoot, '.env.development.local'),
  `# Dibuat otomatis oleh scripts/dev-start.js. Lokal saja, tidak di-commit.\nEXPO_PUBLIC_API_URL=${apiUrl}\n`,
);

console.log(`IP laptop (${lan.name}): ${lan.address}`);
console.log(`API untuk aplikasi    : ${apiUrl}`);
console.log(`Cek dari browser HP   : http://${lan.address}:8081/status dan ${apiUrl}/health`);
console.log('Pastikan firewall laptop membuka port 8081 dan 8088 untuk jaringan ini.\n');

const args = process.argv.slice(2);
if (args.includes('--dry-run')) process.exit(0);

const child = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['expo', 'start', ...args], {
  stdio: 'inherit',
  env: { ...process.env, REACT_NATIVE_PACKAGER_HOSTNAME: lan.address },
});
child.on('exit', (code) => process.exit(code ?? 0));
