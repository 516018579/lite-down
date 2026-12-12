/** 线性图标集（24×24，统一描边），无外部依赖。 */

const PATHS = {
  download: `<path d="M12 3.5v11.5"/><path d="m7.8 10.9 4.2 4.3 4.2-4.3"/><path d="M4.5 20h15"/>`,
  search: `<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>`,
  settings: `<path d="M4 7h9"/><circle cx="15" cy="7" r="2"/><path d="M17 7h3"/><path d="M4 17h3"/><circle cx="9" cy="17" r="2"/><path d="M11 17h9"/>`,
  sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>`,
  moon: `<path d="M20.2 13.2A8.5 8.5 0 0 1 10.8 3.8 8.5 8.5 0 1 0 20.2 13.2Z"/>`,
  monitor: `<rect x="3" y="4.5" width="18" height="12.5" rx="2"/><path d="M8.5 21h7M12 17v4"/>`,
  pause: `<path d="M9 5v14M15 5v14"/>`,
  play: `<path d="M8 5.3v13.4a.6.6 0 0 0 .92.5l10.1-6.7a.6.6 0 0 0 0-1L8.92 4.8a.6.6 0 0 0-.92.5Z" fill="currentColor" stroke="none"/>`,
  x: `<path d="M6 6l12 12M18 6 6 18"/>`,
  folder: `<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10Z"/>`,
  external: `<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v4.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h4.5"/>`,
  trash: `<path d="M4 7h16"/><path d="M9.2 7V5.6A1.6 1.6 0 0 1 10.8 4h2.4a1.6 1.6 0 0 1 1.6 1.6V7"/><path d="M6.6 7l.8 12a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9l.8-12"/><path d="M10 11v6M14 11v6"/>`,
  alertTriangle: `<path d="M12 4.2 21 20H3L12 4.2Z"/><path d="M12 9.5v4.5"/><path d="M12 17.2h.01"/>`,
  alertCircle: `<circle cx="12" cy="12" r="8.6"/><path d="M12 7.6V13"/><path d="M12 16.6h.01"/>`,
  check: `<path d="M5 12.5l4.5 4.5L19 6.5"/>`,
  checkCircle: `<circle cx="12" cy="12" r="8.6"/><path d="m8 12 2.8 2.8L16.6 9"/>`,
  rotate: `<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4.5V10h-5.5"/>`,
  bell: `<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/>`,
  music: `<path d="M9 18V6.3l10-2V16"/><circle cx="6.4" cy="18" r="2.6"/><circle cx="16.4" cy="16" r="2.6"/>`,
  volume: `<path d="M4 10v4h3l4 3.2V6.8L7 10H4Z"/><path d="M15 9.2a4 4 0 0 1 0 5.6"/><path d="M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/>`,
  keyboard: `<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M9.4 10h.01M12.8 10h.01M16.2 10h.01M19 10h.01M8 14h8"/>`,
  sparkles: `<path d="M12 3.2 13.6 8 18 9.6 13.6 11.2 12 16 10.4 11.2 6 9.6 10.4 8 12 3.2Z"/><path d="M18.5 15.5 19.2 17.6 21 18.3 19.2 19 18.5 21 17.8 19 16 18.3 17.8 17.6 18.5 15.5Z"/>`,
  clock: `<circle cx="12" cy="12" r="8.6"/><path d="M12 7.8v4.6l3 1.8"/>`,
  hardDrive: `<path d="M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><path d="M7 15h.01M11 15h2"/>`,
  gauge: `<path d="M5 18a8 8 0 1 1 14 0"/><path d="m12 14 4.2-4.2"/>`,
  zap: `<path d="M13 2.5 4.8 13.6H11l-1 7.9 9-12h-6.3L13 2.5Z"/>`,
  archive: `<path d="M3.5 8.5h17V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V8.5Z"/><path d="M2.5 4.5h19v4h-19z"/><path d="M10 12.5h4"/>`,
  video: `<path d="M3.5 6.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-11Z"/><path d="m16.5 9.5 4-2.5v10l-4-2.5"/>`,
  image: `<rect x="3" y="4" width="18" height="16" rx="2.2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/>`,
  fileText: `<path d="M6.5 3.5h7l5 5v12a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5.5 20.5v-15a1.5 1.5 0 0 1 1-2Z"/><path d="M13.5 3.5v5h5"/><path d="M9 13h6M9 16.5h6"/>`,
  code: `<path d="m8 8-4.5 4L8 16M16 8l4.5 4L16 16"/><path d="m13.5 5-3 14"/>`,
  package: `<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.3 7.7 7.7 4.4 7.7-4.4"/><path d="M12 21v-8.9"/>`,
  link: `<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.5 1.5"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5"/>`,
  more: `<circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none"/>`,
  arrowLeft: `<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>`,
  arrowRight: `<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>`,
  chevronDown: `<path d="m6 9 6 6 6-6"/>`,
  info: `<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5"/><path d="M12 7.8h.01"/>`,
  globe: `<circle cx="12" cy="12" r="8.6"/><path d="M3.5 12h17"/><path d="M12 3.4c2.3 2.3 3.5 5.3 3.5 8.6s-1.2 6.3-3.5 8.6c-2.3-2.3-3.5-5.3-3.5-8.6S9.7 5.7 12 3.4Z"/>`,
  fileDownload: `<path d="M6.5 3.5h7l5 5v12a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5.5 20.5v-15a1.5 1.5 0 0 1 1-2Z"/><path d="M13.5 3.5v5h5"/><path d="M12 11.5v6m0 0 2.5-2.5m-2.5 2.5-2.5-2.5"/>`,
  externalLink: `<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v4.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h4.5"/>`,
  loader: `<path d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5"/>`,
  inbox: `<path d="M3.5 13.5 6 5.5h12l2.5 8"/><path d="M3.5 13.5h5l1.5 2.5h4l1.5-2.5h5v5A2.5 2.5 0 0 1 18 21H6a2.5 2.5 0 0 1-2.5-2.5v-5Z"/>`
};

export const ICON_NAMES = Object.keys(PATHS);

export function iconMarkup(name, options = {}) {
  const { size = 20, className = '', strokeWidth = 1.75 } = options;
  const body = PATHS[name] || PATHS.fileText;
  return `<svg class="icon${className ? ` ${className}` : ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((node) => {
    if (node.dataset.iconReady === '1') return;
    const size = Number(node.dataset.iconSize) || 20;
    node.innerHTML = iconMarkup(node.dataset.icon, { size });
    node.dataset.iconReady = '1';
    node.classList.add('icon-host');
  });
}

export const LOGO_MARK = `<svg class="brand-mark" width="30" height="30" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="ld-logo-g" x1="8" y1="6" x2="58" y2="60" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#4d79ff"/>
      <stop offset=".55" stop-color="#2f5bff"/>
      <stop offset="1" stop-color="#19b8a6"/>
    </linearGradient>
  </defs>
  <rect x="2" y="2" width="60" height="60" rx="19" fill="url(#ld-logo-g)"/>
  <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="18.5" fill="none" stroke="rgba(255,255,255,.34)" stroke-width="1.2"/>
  <path d="M32 15v27" stroke="#fff" stroke-width="6.4" stroke-linecap="round"/>
  <path d="m21.5 32.5 10.5 10.5 10.5-10.5" fill="none" stroke="#fff" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M20 50h24" stroke="#d9fff8" stroke-width="5.2" stroke-linecap="round" opacity=".9"/>
</svg>`;
