// Menyalin Leaflet (BSD-2-Clause) dari node_modules ke src/components/osm/leafletAssets.ts
// agar peta tidak bergantung pada CDN. Jalankan ulang setelah memperbarui paket leaflet:
//   node scripts/vendor-leaflet.js
const fs = require('fs');
const path = require('path');

const root = process.cwd();
const leafletDir = path.join(root, 'node_modules', 'leaflet');
const read = (file) => fs.readFileSync(path.join(leafletDir, file), 'utf8');

const { version } = JSON.parse(read('package.json'));
const js = read('dist/leaflet.js');
const css = read('dist/leaflet.css');
const license = read('LICENSE').trim();

// Cegah penutupan tag lebih awal saat disisipkan ke HTML.
const safe = (text) => text.replace(/<\/(script|style)/gi, '<\\/$1');

const output = `// BERKAS HASIL GENERATE: jangan diedit manual. Sumber: scripts/vendor-leaflet.js
// Leaflet ${version}
/*
${license}
*/
export const LEAFLET_VERSION = ${JSON.stringify(version)};
export const LEAFLET_CSS = ${JSON.stringify(safe(css))};
export const LEAFLET_JS = ${JSON.stringify(safe(js))};
`;

const target = path.join(root, 'src', 'components', 'osm', 'leafletAssets.ts');
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, output);
console.log(`Leaflet ${version} ditulis ke ${path.relative(root, target)} (${output.length} byte)`);
