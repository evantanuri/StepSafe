/**
 * @jest-environment node
 *
 * Menguji halaman peta Leaflet yang berjalan di WebView. Bagian kedua
 * menjalankan HTML yang sama di jsdom bersama Leaflet asli.
 */
import { JSDOM } from 'jsdom';
import { LEAFLET_VERSION } from '../src/components/osm/leafletAssets';
import {
  buildMapHtml,
  parseMapEvent,
  updateScript,
  viewKeyFor,
  type MapState,
} from '../src/components/osm/mapHtml';

describe('parseMapEvent', () => {
  it('menerima pesan yang valid', () => {
    expect(parseMapEvent('{"type":"ready"}')).toEqual({ type: 'ready' });
    expect(parseMapEvent('{"type":"tileerror"}')).toEqual({ type: 'tileerror' });
    expect(parseMapEvent('{"type":"marker","id":"7"}')).toEqual({ type: 'marker', id: '7' });
    expect(parseMapEvent('{"type":"longpress","latitude":-6.89,"longitude":107.61}')).toEqual({
      type: 'longpress',
      latitude: -6.89,
      longitude: 107.61,
    });
  });

  it.each([
    'bukan json',
    'null',
    '{"type":"tidak-dikenal"}',
    '{"type":"press","latitude":"a","longitude":1}',
    '{"type":"press","latitude":91,"longitude":1}',
    '{"type":"marker","id":7}',
  ])('mengabaikan pesan tidak valid: %s', (raw) => {
    expect(parseMapEvent(raw)).toBeNull();
  });
});

describe('viewKeyFor dan updateScript', () => {
  it('kunci tampilan berubah hanya jika titik, radius, atau zoom berubah', () => {
    const base = viewKeyFor({ latitude: -6.8915, longitude: 107.6107, radius: 500 });
    expect(viewKeyFor({ latitude: -6.8915, longitude: 107.6107, radius: 500 })).toBe(base);
    expect(viewKeyFor({ latitude: -6.8915, longitude: 107.6107, radius: 1000 })).not.toBe(base);
    expect(viewKeyFor({ latitude: -6.8915, longitude: 107.6107, zoom: 17 })).not.toBe(base);
  });

  it('membungkus state sebagai panggilan window.stepsafeUpdate', () => {
    const script = updateScript({
      view: { latitude: 1, longitude: 2, zoom: 16 },
      viewKey: 'k',
      circle: null,
      markers: [],
      userLocation: null,
    });
    expect(script.startsWith('window.stepsafeUpdate && window.stepsafeUpdate({')).toBe(true);
    expect(script.endsWith('true;')).toBe(true);
  });
});

describe('buildMapHtml', () => {
  it('menyertakan Leaflet lokal, tile OSM, dan atribusi', () => {
    const html = buildMapHtml('full');
    expect(LEAFLET_VERSION).toBe('1.9.4');
    expect(html).toContain('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(html).toContain('OpenStreetMap');
    expect(html).not.toContain('unpkg.com');
    expect(html.match(/<\/script>/g)).toHaveLength(3);
  });
});

// Menjalankan halaman peta di jsdom dengan Leaflet asli.
function loadMap(interaction: 'full' | 'tap' | 'none') {
  const messages: { type: string; [key: string]: unknown }[] = [];
  const dom = new JSDOM(buildMapHtml(interaction), {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://stepsafe.stei.fun/',
    beforeParse(window) {
      // jsdom tidak menghitung layout; beri ukuran peta seperti di HP.
      Object.defineProperty(window.HTMLElement.prototype, 'clientWidth', { get: () => 360 });
      Object.defineProperty(window.HTMLElement.prototype, 'clientHeight', { get: () => 260 });
      (window as unknown as { ReactNativeWebView: unknown }).ReactNativeWebView = {
        postMessage: (data: string) => messages.push(JSON.parse(data)),
      };
    },
  });
  const page = dom.window as unknown as { stepsafeUpdate: (state: MapState) => void };
  return {
    window: dom.window,
    update: (state: MapState) => page.stepsafeUpdate(state),
    document: dom.window.document,
    messages,
    close: () => dom.window.close(),
  };
}

const STATE: MapState = {
  view: { latitude: -6.8915, longitude: 107.6107, radius: 500 },
  viewKey: 'area-1',
  circle: { latitude: -6.8915, longitude: 107.6107, radius: 500 },
  markers: [
    { id: 'center', latitude: -6.8915, longitude: 107.6107, color: '#2B4ED9', title: 'Titik area' },
    {
      id: '7',
      latitude: -6.892,
      longitude: 107.611,
      color: '#D92B2B',
      title: 'Tidak ada ramp',
      description: 'Terverifikasi',
      tappable: true,
    },
  ],
  userLocation: { latitude: -6.8913, longitude: 107.6105 },
};

describe('jembatan peta di WebView (jsdom + Leaflet asli)', () => {
  it('mengirim ready lalu menggambar pin sesuai state tanpa error', () => {
    const map = loadMap('full');
    expect(map.messages[0]).toEqual({ type: 'ready' });

    map.update(STATE);

    const pins = map.document.querySelectorAll('.ss-pin');
    expect(pins).toHaveLength(2);
    expect(pins[1].innerHTML).toContain('#D92B2B');
    expect(map.document.querySelector('.leaflet-control-attribution')?.textContent).toContain(
      'OpenStreetMap',
    );
    expect(map.messages.filter((message) => message.type === 'error')).toEqual([]);
    map.close();
  });

  it('pin laporan membuka popup dan tombol "Lihat detail" mengirim id laporan', () => {
    const map = loadMap('full');
    map.update(STATE);

    const reportPin = map.document.querySelectorAll('.ss-pin')[1];
    reportPin.dispatchEvent(new map.window.MouseEvent('click', { bubbles: true }));

    const popup = map.document.querySelector('.ss-popup');
    expect(popup?.textContent).toContain('Tidak ada ramp');
    expect(popup?.textContent).toContain('Terverifikasi');

    const button = map.document.querySelector('.ss-link') as HTMLButtonElement;
    button.dispatchEvent(new map.window.MouseEvent('click', { bubbles: true }));
    expect(map.messages).toContainEqual({ type: 'marker', id: '7' });
    map.close();
  });

  it('pembaruan dengan kunci tampilan yang sama tidak menggandakan pin', () => {
    const map = loadMap('full');
    map.update(STATE);
    map.update({ ...STATE, markers: STATE.markers.slice(0, 1) });
    expect(map.document.querySelectorAll('.ss-pin')).toHaveLength(1);
    map.close();
  });

  it('mode statis tidak menampilkan tombol zoom', () => {
    const map = loadMap('none');
    map.update({ ...STATE, view: { latitude: -6.8915, longitude: 107.6107, zoom: 17 } });
    expect(map.document.querySelector('.leaflet-control-zoom')).toBeNull();
    expect(map.messages.filter((message) => message.type === 'error')).toEqual([]);
    map.close();
  });
});
