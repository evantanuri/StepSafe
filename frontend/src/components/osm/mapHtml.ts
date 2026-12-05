import { OSM_ATTRIBUTION, OSM_TILE_URL } from '../../config/env';
import { COLORS } from '../../theme/colors';
import type { Coordinates } from '../../utils/geo';
import { LEAFLET_CSS, LEAFLET_JS } from './leafletAssets';

// Halaman peta Leaflet + OpenStreetMap yang dijalankan di dalam WebView.
// React Native mengirim state lewat injectJavaScript(window.stepsafeUpdate(...)),
// halaman mengirim kejadian balik lewat window.ReactNativeWebView.postMessage.

/** full: geser, zoom, tahan lama. tap: hanya ketuk dan tombol zoom. none: statis. */
export type MapInteraction = 'full' | 'tap' | 'none';

export interface MapMarkerSpec {
  id: string;
  latitude: number;
  longitude: number;
  color: string;
  title: string;
  description?: string;
  /** Jika true, popup menampilkan tombol "Lihat detail" yang memicu onMarkerPress. */
  tappable?: boolean;
}

export interface MapCircleSpec extends Coordinates {
  radius: number;
}

/** Tampilkan lingkaran radius secara utuh, atau pusatkan pada zoom tertentu. */
export interface MapViewSpec extends Coordinates {
  radius?: number;
  zoom?: number;
}

export interface MapState {
  view: MapViewSpec;
  /** Tampilan peta hanya diatur ulang saat kunci ini berubah. */
  viewKey: string;
  circle: MapCircleSpec | null;
  markers: MapMarkerSpec[];
  userLocation: Coordinates | null;
}

export type MapEvent =
  | { type: 'ready' }
  | { type: 'press'; latitude: number; longitude: number }
  | { type: 'longpress'; latitude: number; longitude: number }
  | { type: 'marker'; id: string }
  | { type: 'tileerror' }
  | { type: 'error'; message: string };

export function viewKeyFor(view: MapViewSpec): string {
  return [view.latitude.toFixed(6), view.longitude.toFixed(6), view.radius ?? '', view.zoom ?? ''].join(
    '|',
  );
}

export function updateScript(state: MapState): string {
  return `window.stepsafeUpdate && window.stepsafeUpdate(${JSON.stringify(state)}); true;`;
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Validasi pesan dari WebView. Pesan yang tidak dikenal diabaikan (null). */
export function parseMapEvent(raw: string): MapEvent | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const message = data as Record<string, unknown>;
  switch (message.type) {
    case 'ready':
    case 'tileerror':
      return { type: message.type };
    case 'press':
    case 'longpress': {
      const { latitude, longitude } = message;
      if (!isFiniteNumber(latitude) || !isFiniteNumber(longitude)) return null;
      if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
      return { type: message.type, latitude, longitude };
    }
    case 'marker':
      return typeof message.id === 'string' ? { type: 'marker', id: message.id } : null;
    case 'error':
      return { type: 'error', message: String(message.message ?? '') };
    default:
      return null;
  }
}

const PAGE_CSS = `
html,body,#map{margin:0;padding:0;height:100%;width:100%;background:#E8EEF0;}
body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;}
.ss-pin{background:none;border:none;}
.ss-popup{font:14px/1.35 sans-serif;color:${COLORS.text};min-width:150px;}
.ss-popup strong{display:block;margin-bottom:2px;}
.ss-link{margin-top:8px;display:block;width:100%;min-height:36px;border:2px solid ${COLORS.ink};border-radius:8px;background:${COLORS.primary};color:${COLORS.ink};font-weight:700;font-size:14px;box-shadow:2px 2px 0 ${COLORS.ink};}
.leaflet-control-attribution{font-size:10px;}
`;

// Dijalankan di WebView. Ditulis ES5 agar aman di WebView Android lama.
const BRIDGE_JS = `
(function () {
  function post(message) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  window.onerror = function (message) { post({ type: 'error', message: String(message) }); };

  var config = window.__STEPSAFE_CONFIG__;
  var full = config.interaction === 'full';
  var map = L.map('map', {
    zoomControl: config.interaction !== 'none',
    dragging: full,
    touchZoom: full,
    doubleClickZoom: full,
    scrollWheelZoom: false,
    boxZoom: false,
    keyboard: false,
    attributionControl: true
  });
  map.attributionControl.setPrefix(false);

  var tileErrorSent = false;
  L.tileLayer(config.tileUrl, { maxZoom: 19, attribution: config.attribution })
    .on('tileerror', function () {
      if (!tileErrorSent) { tileErrorSent = true; post({ type: 'tileerror' }); }
    })
    .addTo(map);

  var markerLayer = L.layerGroup().addTo(map);
  var circleLayer = null;
  var userLayer = null;
  var lastViewKey = null;
  var lastView = null;

  function pinIcon(color) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40">' +
      '<path d="M14 1C6.8 1 1 6.8 1 13.9 1 23.6 14 39 14 39s13-15.4 13-25.1C27 6.8 21.2 1 14 1z" fill="' + color + '" stroke="#ffffff" stroke-width="2"/>' +
      '<circle cx="14" cy="14" r="5" fill="#ffffff"/></svg>';
    return L.divIcon({ className: 'ss-pin', html: svg, iconSize: [28, 40], iconAnchor: [14, 40], popupAnchor: [0, -36] });
  }

  function popupFor(marker) {
    var box = document.createElement('div');
    box.className = 'ss-popup';
    var title = document.createElement('strong');
    title.textContent = marker.title;
    box.appendChild(title);
    if (marker.description) {
      var description = document.createElement('div');
      description.textContent = marker.description;
      box.appendChild(description);
    }
    if (marker.tappable) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'ss-link';
      button.textContent = 'Lihat detail';
      button.addEventListener('click', function () { post({ type: 'marker', id: marker.id }); });
      box.appendChild(button);
    }
    return box;
  }

  function applyView(view) {
    if (view.radius) {
      map.fitBounds(L.latLng(view.latitude, view.longitude).toBounds(view.radius * 2), {
        padding: [12, 12],
        animate: false
      });
    } else {
      map.setView([view.latitude, view.longitude], view.zoom || 16, { animate: false });
    }
  }

  window.stepsafeUpdate = function (state) {
    markerLayer.clearLayers();
    state.markers.forEach(function (marker) {
      var layer = L.marker([marker.latitude, marker.longitude], {
        icon: pinIcon(marker.color),
        keyboard: false,
        title: marker.title
      });
      layer.bindPopup(popupFor(marker));
      markerLayer.addLayer(layer);
    });

    if (circleLayer) { map.removeLayer(circleLayer); circleLayer = null; }
    if (state.circle) {
      circleLayer = L.circle([state.circle.latitude, state.circle.longitude], {
        radius: state.circle.radius,
        color: config.circleColor,
        weight: 2,
        fillOpacity: 0.1,
        interactive: false
      }).addTo(map);
    }

    if (userLayer) { map.removeLayer(userLayer); userLayer = null; }
    if (state.userLocation) {
      userLayer = L.circleMarker([state.userLocation.latitude, state.userLocation.longitude], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#1A73E8',
        fillOpacity: 1,
        interactive: false
      }).addTo(map);
    }

    lastView = state.view;
    if (state.viewKey !== lastViewKey) {
      lastViewKey = state.viewKey;
      applyView(state.view);
    }
  };

  map.on('click', function (event) {
    post({ type: 'press', latitude: event.latlng.lat, longitude: event.latlng.lng });
  });
  if (full) {
    map.on('contextmenu', function (event) {
      post({ type: 'longpress', latitude: event.latlng.lat, longitude: event.latlng.lng });
    });
  }
  window.addEventListener('resize', function () {
    map.invalidateSize();
    if (lastView) applyView(lastView);
  });

  post({ type: 'ready' });
})();
`;

export function buildMapHtml(interaction: MapInteraction): string {
  const config = {
    interaction,
    tileUrl: OSM_TILE_URL,
    attribution: OSM_ATTRIBUTION,
    circleColor: COLORS.primary,
  };
  // JSON aman disisipkan karena "<" di-escape agar tidak menutup tag script.
  const configJson = JSON.stringify(config).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<style>${LEAFLET_CSS}</style>
<style>${PAGE_CSS}</style>
</head>
<body>
<div id="map"></div>
<script>window.__STEPSAFE_CONFIG__ = ${configJson};</script>
<script>${LEAFLET_JS}</script>
<script>${BRIDGE_JS}</script>
</body>
</html>`;
}
