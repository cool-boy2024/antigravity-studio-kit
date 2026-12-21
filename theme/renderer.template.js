// Antigravity Studio Kit · 120fps+ Desk Companion + Context Ring + Gemini Pulse + Inline Side-Reply + i18n Engine
// Injected by dist/custom-theme-main.js on dom-ready inside an outer IIFE providing:
//   AGY_PHRASES, AGY_TELEMETRY_PORT, and optional AGY_TELEMETRY_TOKEN.

const POSES = __HAKIMI_POSES__;
const AGY_THEMES = __AGY_THEMES__;
const AGY_WALLPAPERS = __AGY_WALLPAPERS__;
const THEME_STORE = 'agy-theme-mode:v1';
const WP_STORE = 'agy-wallpaper-mode:v1';
const WP_GEN_STORE = 'agy-wallpaper-gen:v3';
const AMBIENT_STORE = 'agy-ambient-fx:v1';
const WP_CUSTOM_STORE = 'agy-wallpaper-custom:v1';
const WP_ALPHA_STORE = 'agy-wallpaper-alpha:v1';
const WUHUN_ENABLED_STORE = 'agy-wuhun-enabled:v1';
const SUPERVISOR_ENABLED_STORE = 'agy-supervisor-enabled:v1';
const MUSE_COLLAPSED_STORE = 'agy-hakimi-collapsed:v1';
const VALID_THEMES = ['codex', 'claude', 'google', 'off'];
const VALID_WALLPAPERS = ['hakimi-dream', 'hakimi-sky', 'obsidian-silk', 'glacier-glass', 'amber-dune', 'mist-jade', 'custom', 'none'];
const LEGACY_WP_MAP = {
  'cyber-sakura': 'obsidian-silk',
  'starlight-aurora': 'glacier-glass',
  'crimson-eclipse': 'amber-dune',
  'cloud-atelier': 'mist-jade',
};

const THEME_META = {
  codex:  { dot: '#111113', darkDot: '#f3f3f6', label: '极简工作台', desc: '极简工作台' },
  claude: { dot: '#c96442', darkDot: '#e08261', label: '暖纸书房',   desc: '暖纸书房' },
  google: { dot: '#1a73e8', darkDot: '#8ab4f8', label: '晨光画布',   desc: '晨光画布' },
  off:    { dot: '#8e9299', darkDot: '#a1a1aa', label: '原生界面',   desc: '原生界面' }
};

const WALLPAPER_META = {
  'hakimi-dream':  { label: '哈基米梦境', accent: '#c4b5fd', light: false },
  'hakimi-sky':    { label: '哈基米晴空', accent: '#f0abfc', light: true },
  'obsidian-silk': { label: '墨曜丝韵', accent: '#818cf8', light: false },
  'glacier-glass': { label: '冰川浮光', accent: '#38bdf8', light: false },
  'amber-dune':    { label: '琥珀沙丘', accent: '#d97757', light: false },
  'mist-jade':     { label: '岚雾青瓷', accent: '#64748b', light: true },
  'custom':        { label: '本地自选', accent: '#a855f7', light: false },
  'none':          { label: '纯净无图', accent: '#64748b', light: false }
};

function normalizeWallpaperKey(mode) {
  const mapped = LEGACY_WP_MAP[mode] || mode;
  return VALID_WALLPAPERS.includes(mapped) ? mapped : 'none';
}

function readWallpaperMode() {
  try {
    const raw = localStorage.getItem(WP_STORE);
    if (raw) {
      const mapped = LEGACY_WP_MAP[raw] || raw;
      if (VALID_WALLPAPERS.includes(mapped)) return mapped;
    }
  } catch (_) {}
  const dark = Boolean(document.body && document.body.classList.contains('theme-dark'));
  if (dark && AGY_WALLPAPERS && AGY_WALLPAPERS['obsidian-silk']) return 'obsidian-silk';
  if (!dark && AGY_WALLPAPERS && AGY_WALLPAPERS['mist-jade']) return 'mist-jade';
  return AGY_WALLPAPERS && AGY_WALLPAPERS['hakimi-dream'] ? 'hakimi-dream' : 'none';
}

function readAmbientEnabled() {
  try {
    return localStorage.getItem(AMBIENT_STORE) !== '0';
  } catch (_) {
    return true;
  }
}

function applyAmbientEnabled(enabled) {
  const on = Boolean(enabled);
  try { localStorage.setItem(AMBIENT_STORE, on ? '1' : '0'); } catch (_) {}
  window.__agyAmbientEnabled = on;
  const menu = document.getElementById('agy-theme-menu');
  if (menu) {
    const sw = menu.querySelector('[data-ambient-toggle="1"]');
    if (sw) {
      sw.classList.toggle('on', on);
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
    }
  }
  if (on && document.documentElement.getAttribute('data-agy-wallpaper') === 'on') {
    startAmbient();
  } else {
    stopAmbient();
  }
  return on;
}

function readWallpaperAlpha() {
  try {
    const raw = Number(localStorage.getItem(WP_ALPHA_STORE));
    if (Number.isFinite(raw) && raw >= 20 && raw <= 92) return Math.round(raw);
  } catch (_) {}
  return 68;
}

function readWuhunEnabled() {
  try {
    return localStorage.getItem(WUHUN_ENABLED_STORE) !== '0';
  } catch (_) {
    return true;
  }
}

function applyWuhunEnabled(enabled) {
  const on = Boolean(enabled);
  try { localStorage.setItem(WUHUN_ENABLED_STORE, on ? '1' : '0'); } catch (_) {}
  window.__agyWuhunEnabled = on;
  const menu = document.getElementById('agy-theme-menu');
  if (menu) {
    const sw = menu.querySelector('[data-wuhun-toggle="1"]');
    if (sw) {
      sw.classList.toggle('on', on);
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
    }
    const demoBtn = menu.querySelector('[data-wuhun-demo="1"]');
    if (demoBtn) demoBtn.style.display = on ? 'flex' : 'none';
  }
  if (!on && typeof wuhunState !== 'undefined' && (wuhunState.active || wuhunState.shattered)) {
    healShatterScreen('quiet');
  }
  return on;
}

function readSupervisorEnabled() {
  try {
    return localStorage.getItem(SUPERVISOR_ENABLED_STORE) !== '0';
  } catch (_) {
    return true;
  }
}

function applySupervisorEnabled(enabled) {
  const on = Boolean(enabled);
  try { localStorage.setItem(SUPERVISOR_ENABLED_STORE, on ? '1' : '0'); } catch (_) {}
  window.__agySupervisorEnabled = on;
  const menu = document.getElementById('agy-theme-menu');
  if (menu) {
    const sw = menu.querySelector('[data-supervisor-toggle="1"]');
    if (sw) {
      sw.classList.toggle('on', on);
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
    }
    const demoRow = menu.querySelector('.agy-sup-demo-row');
    if (demoRow) demoRow.style.display = on ? 'grid' : 'none';
  }
  if (typeof syncSupervisorEnabledState === 'function') {
    syncSupervisorEnabledState(on);
  }
  return on;
}

let liveCustomWallpaperUrl = '';
let wpSwapToken = 0;
let wpActiveSlot = 0;

function readCustomWallpaperData() {
  if (liveCustomWallpaperUrl) return liveCustomWallpaperUrl;
  try { return localStorage.getItem(WP_CUSTOM_STORE) || ''; } catch (_) { return ''; }
}

function openWallpaperDB() {
  return new Promise((resolve) => {
    try {
      if (!window.indexedDB) { resolve(null); return; }
      const req = window.indexedDB.open('agy-studio-wallpapers-v1', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

function saveCustomWallpaperBlob(blob) {
  return openWallpaperDB().then((db) => new Promise((resolve) => {
    if (!db) { resolve(false); return; }
    try {
      const tx = db.transaction('blobs', 'readwrite');
      tx.objectStore('blobs').put(blob, 'custom');
      tx.oncomplete = () => { try { db.close(); } catch (_) {} resolve(true); };
      tx.onerror = () => { try { db.close(); } catch (_) {} resolve(false); };
    } catch (_) {
      try { db.close(); } catch (_) {}
      resolve(false);
    }
  }));
}

function loadCustomWallpaperBlob() {
  return openWallpaperDB().then((db) => new Promise((resolve) => {
    if (!db) { resolve(null); return; }
    try {
      const tx = db.transaction('blobs', 'readonly');
      const req = tx.objectStore('blobs').get('custom');
      req.onsuccess = () => { try { db.close(); } catch (_) {} resolve(req.result || null); };
      req.onerror = () => { try { db.close(); } catch (_) {} resolve(null); };
    } catch (_) {
      try { db.close(); } catch (_) {}
      resolve(null);
    }
  }));
}

function syncCustomWallpaperCardUI() {
  const menu = document.getElementById('agy-theme-menu');
  if (!menu) return;
  const card = menu.querySelector('#agy-wp-custom-card');
  if (!card) return;
  const url = readCustomWallpaperData();
  if (url) {
    card.style.display = 'flex';
    const thumb = card.querySelector('.agy-wp-custom-thumb');
    if (thumb) thumb.style.backgroundImage = 'url("' + url + '")';
    card.classList.toggle('active', readWallpaperMode() === 'custom');
  } else {
    card.style.display = 'none';
  }
}

function ensureWallpaperLayers() {
  let bg = document.getElementById('agy-wallpaper-layer');
  let imgA = document.getElementById('agy-wallpaper-img');
  let imgB = document.getElementById('agy-wallpaper-img-alt');
  let veil = document.getElementById('agy-wallpaper-veil');
  let ambient = document.getElementById('agy-ambient-canvas');
  if (!bg) {
    bg = document.createElement('div');
    bg.id = 'agy-wallpaper-layer';
    bg.className = 'notranslate';
    bg.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(bg, document.body.firstChild);
  }
  if (!imgA) {
    imgA = document.createElement('img');
    imgA.id = 'agy-wallpaper-img';
    imgA.className = 'notranslate agy-wp-img';
    imgA.alt = '';
    imgA.decoding = 'async';
    imgA.style.opacity = '0';
    imgA.setAttribute('aria-hidden', 'true');
    bg.appendChild(imgA);
  }
  if (!imgB) {
    imgB = document.createElement('img');
    imgB.id = 'agy-wallpaper-img-alt';
    imgB.className = 'notranslate agy-wp-img';
    imgB.alt = '';
    imgB.decoding = 'async';
    imgB.style.opacity = '0';
    imgB.setAttribute('aria-hidden', 'true');
    bg.appendChild(imgB);
  }
  if (!veil) {
    veil = document.createElement('div');
    veil.id = 'agy-wallpaper-veil';
    veil.className = 'notranslate';
    veil.setAttribute('aria-hidden', 'true');
    bg.insertAdjacentElement('afterend', veil);
  }
  if (!ambient) {
    ambient = document.createElement('canvas');
    ambient.id = 'agy-ambient-canvas';
    ambient.className = 'notranslate';
    ambient.setAttribute('aria-hidden', 'true');
    veil.insertAdjacentElement('afterend', ambient);
  }
  return { bg, imgA, imgB, veil, ambient };
}

function crossfadeWallpaperTo(imgUrl) {
  const { imgA, imgB } = ensureWallpaperLayers();
  const activeImg = wpActiveSlot === 0 ? imgA : imgB;
  const nextImg = wpActiveSlot === 0 ? imgB : imgA;
  if (activeImg.getAttribute('src') === imgUrl && activeImg.style.opacity === '1') {
    return;
  }
  const token = ++wpSwapToken;
  const commitSwap = () => {
    if (token !== wpSwapToken) return;
    window.requestAnimationFrame(() => {
      if (token !== wpSwapToken) return;
      nextImg.style.opacity = '1';
      nextImg.style.transform = 'translate3d(0, 0, 0) scale3d(1, 1, 1)';
      activeImg.style.opacity = '0';
      wpActiveSlot = wpActiveSlot === 0 ? 1 : 0;
      ambientSweep();
    });
  };
  nextImg.style.opacity = '0';
  nextImg.style.transform = 'translate3d(0, 0, 0) scale3d(1.032, 1.032, 1)';
  nextImg.src = imgUrl;
  if (typeof nextImg.decode === 'function') {
    nextImg.decode().then(commitSwap, commitSwap);
  } else if (nextImg.complete) {
    commitSwap();
  } else {
    nextImg.onload = commitSwap;
    nextImg.onerror = commitSwap;
  }
}

// ==================== Ambient Living Light & Hakimi-Reactive Layer ====================
const AMBIENT_PALETTES = {
  'hakimi-dream':  ['#a78bfa', '#c4b5fd', '#67e8f9', '#f0abfc'],
  'hakimi-sky':    ['#7dd3fc', '#c4b5fd', '#f9a8d4', '#fde68a'],
  'obsidian-silk': ['#a5b4fc', '#cbd5e1', '#818cf8', '#e2e8f0'],
  'glacier-glass': ['#38bdf8', '#7dd3fc', '#93c5fd', '#e0f2fe'],
  'amber-dune':    ['#d6a078', '#b07a57', '#f5d0a9', '#c2926e'],
  'mist-jade':     ['#5fb3a8', '#8ec5c9', '#a5c4d4', '#d8f0ec'],
  'custom':        ['#a5b4fc', '#7dd3fc', '#c4b5fd', '#e0f2fe'],
};

const ambientState = {
  rafId: 0,
  running: false,
  lastMs: 0,
  width: 0,
  height: 0,
  scale: 0.5,
  lowPerf: false,
  emaDrawMs: 0,
  slowFrames: 0,
  fpsEstimate: 0,
  energy: 0.35,
  pointerX: 0,
  pointerY: 0,
  targetPointerX: 0,
  targetPointerY: 0,
  pointerBound: false,
  paletteKey: '',
  isLight: false,
  sprites: null, // { orbs: [], paws: [], sparkles: [] }
  nebulae: [],
  ribbons: [],
  orbs: [],
  motifs: [],
  nextMotifAt: 0,
  bursts: [],
  sweeps: [],
  lastCelebrateAt: 0,
  resizeTimer: 0,
};

function hexToRgba(hex, alpha) {
  const h = String(hex || '#c4b5fd').replace('#', '');
  const n = h.length === 3
    ? [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]
    : [parseInt(h.slice(0, 2), 16) || 196, parseInt(h.slice(2, 4), 16) || 181, parseInt(h.slice(4, 6), 16) || 253];
  return 'rgba(' + n[0] + ',' + n[1] + ',' + n[2] + ',' + Math.max(0, Math.min(1, alpha)).toFixed(3) + ')';
}

function isAmbientLightSurface(wpKey) {
  if (wpKey === 'custom') {
    return document.documentElement.getAttribute('data-agy-dark') !== '1';
  }
  return Boolean(WALLPAPER_META[wpKey] && WALLPAPER_META[wpKey].light);
}

function makeOrbSprite(colorHex) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    grad.addColorStop(0, hexToRgba(colorHex, 0.92));
    grad.addColorStop(0.36, hexToRgba(colorHex, 0.42));
    grad.addColorStop(0.74, hexToRgba(colorHex, 0.10));
    grad.addColorStop(1, hexToRgba(colorHex, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  return c;
}

function makePawSprite(colorHex) {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const g = c.getContext('2d');
  if (g) {
    g.fillStyle = hexToRgba(colorHex, 0.85);
    g.shadowColor = hexToRgba(colorHex, 0.55);
    g.shadowBlur = 3.5;
    // Soft main pad
    g.beginPath();
    g.ellipse(16, 19.5, 6.2, 4.8, 0, 0, Math.PI * 2);
    g.fill();
    // 4 tiny toes
    const toes = [[9.4, 12.6, -0.25], [13.5, 9.6, -0.08], [18.5, 9.6, 0.08], [22.6, 12.6, 0.25]];
    for (let i = 0; i < toes.length; i++) {
      g.beginPath();
      g.ellipse(toes[i][0], toes[i][1], 2.15, 2.75, toes[i][2], 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

function makeSparkleSprite(colorHex) {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const g = c.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(12, 12, 0.5, 12, 12, 11);
    grad.addColorStop(0, hexToRgba('#ffffff', 0.95));
    grad.addColorStop(0.32, hexToRgba(colorHex, 0.72));
    grad.addColorStop(1, hexToRgba(colorHex, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, 24, 24);
    g.fillStyle = hexToRgba(colorHex, 0.90);
    g.beginPath();
    g.moveTo(12, 2);
    g.quadraticCurveTo(13.1, 10.9, 22, 12);
    g.quadraticCurveTo(13.1, 13.1, 12, 22);
    g.quadraticCurveTo(10.9, 13.1, 2, 12);
    g.quadraticCurveTo(10.9, 10.9, 12, 2);
    g.closePath();
    g.fill();
  }
  return c;
}

function rebuildAmbientSprites(force) {
  const wpKey = window.__agyCurrentWallpaper || readWallpaperMode() || 'hakimi-dream';
  const pal = AMBIENT_PALETTES[wpKey] || AMBIENT_PALETTES['hakimi-dream'];
  const light = isAmbientLightSurface(wpKey);
  const sig = wpKey + '|' + (light ? 'L' : 'D');
  if (!force && ambientState.paletteKey === sig && ambientState.sprites) return pal;
  ambientState.paletteKey = sig;
  ambientState.isLight = light;
  ambientState.sprites = {
    orbs: pal.map(makeOrbSprite),
    paws: pal.map(makePawSprite),
    sparkles: pal.map(makeSparkleSprite),
  };
  return pal;
}

function initAmbientEntities() {
  if (ambientState.nebulae.length === 0) {
    ambientState.nebulae = [
      // 1. Upper-left / sidebar serene atmosphere
      { x: 0.16, y: 0.18, r: 0.48, baseAlpha: 0.125, freq: 0.055, phase: 0.0, cIdx: 0 },
      // 2. Bottom-right companion warmth (near Hakimi avatar, reactive)
      { x: 0.86, y: 0.84, r: 0.42, baseAlpha: 0.145, freq: 0.085, phase: 2.1, cIdx: 1 },
      // 3. Center-right diagonal caustic lift
      { x: 0.62, y: 0.42, r: 0.46, baseAlpha: 0.105, freq: 0.050, phase: 4.2, cIdx: 2 },
    ];
  }
  if (ambientState.ribbons.length === 0) {
    ambientState.ribbons = [
      { yBase: 0.72, amp: 0.10, freq: 1.15, speed: 0.34, phase: 0.4, thickness: 0.19, alpha: 0.20, cIdx: 0, rimIdx: 3 },
      { yBase: 0.54, amp: 0.085, freq: 0.92, speed: -0.26, phase: 2.3, thickness: 0.15, alpha: 0.16, cIdx: 1, rimIdx: 2 },
      { yBase: 0.28, amp: 0.065, freq: 1.32, speed: 0.21, phase: 4.1, thickness: 0.12, alpha: 0.13, cIdx: 2, rimIdx: 0 },
    ];
  }
  if (ambientState.orbs.length === 0) {
    const count = ambientState.lowPerf ? 10 : 18;
    for (let i = 0; i < count; i++) {
      const tier = i % 3;
      ambientState.orbs.push({
        x: Math.random(),
        y: Math.random(),
        tier,
        r: (tier === 0 ? 16 : (tier === 1 ? 26 : 38)) * (0.8 + Math.random() * 0.4),
        speed: 0.006 + tier * 0.003 + Math.random() * 0.005,
        swayAmp: 0.010 + Math.random() * 0.014,
        swayFreq: 0.18 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.06 + Math.random() * 0.10,
        colorIdx: i % 4,
      });
    }
  }
}

function resizeAmbientCanvasNow() {
  const canvas = document.getElementById('agy-ambient-canvas');
  if (!canvas) return;
  const cssW = Math.max(320, window.innerWidth || 1280);
  const cssH = Math.max(240, window.innerHeight || 800);
  const s = ambientState.lowPerf ? 0.38 : 0.5;
  ambientState.scale = s;
  const targetW = Math.min(1280, Math.max(240, Math.round(cssW * s)));
  const targetH = Math.min(800, Math.max(180, Math.round(cssH * s)));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ambientState.width = targetW;
  ambientState.height = targetH;
}

function scheduleAmbientResize() {
  if (ambientState.resizeTimer) window.clearTimeout(ambientState.resizeTimer);
  ambientState.resizeTimer = window.setTimeout(() => {
    ambientState.resizeTimer = 0;
    resizeAmbientCanvasNow();
  }, 150);
}

function getTargetHakimiEnergy() {
  try {
    if (typeof spriteEl !== 'undefined' && spriteEl && spriteEl.classList.contains('sprinting')) return 1.0;
    if (typeof currentMode !== 'undefined') {
      if (currentMode === 'write' || currentMode === 'laptop') return 0.75;
      if (currentMode === 'sleepy') return 0.2;
    }
  } catch (_) {}
  return 0.35;
}

function spawnAmbientMotif(nowSec, palLen) {
  if (ambientState.motifs.length >= 10) return;
  ambientState.motifs.push({
    kind: Math.random() < 0.45 ? 'paw' : 'sparkle',
    x: 0.52 + Math.random() * 0.44, // gracefully rises near Hakimi side
    y: 0.72 + Math.random() * 0.24,
    size: 9 + Math.random() * 7,
    speed: 0.014 + Math.random() * 0.012,
    sway: (Math.random() - 0.5) * 0.018,
    rot: (Math.random() - 0.5) * 0.4,
    vrot: (Math.random() - 0.5) * 0.08,
    born: nowSec,
    life: 5.5 + Math.random() * 2.0,
    maxAlpha: 0.22 + Math.random() * 0.10,
    colorIdx: Math.floor(Math.random() * Math.max(1, palLen)),
  });
}

function ambientCelebrate() {
  try {
    if (!readAmbientEnabled()) return;
    if (document.documentElement.getAttribute('data-agy-wallpaper') !== 'on') return;
    if (typeof museMotion !== 'undefined' && museMotion.reducedMotion) return;
    const now = performance.now();
    if (now - ambientState.lastCelebrateAt < 1500) return;
    ambientState.lastCelebrateAt = now;
    const cssW = Math.max(320, window.innerWidth || 1280);
    const cssH = Math.max(240, window.innerHeight || 800);
    let nx = 0.5;
    let ny = 0.82;
    if (typeof stageEl !== 'undefined' && stageEl && stageEl.isConnected) {
      const r = stageEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        nx = Math.max(0.06, Math.min(0.94, (r.left + r.width * 0.5) / cssW));
        ny = Math.max(0.10, Math.min(0.94, (r.top + r.height * 0.5) / cssH));
      }
    }
    const nowSec = now / 1000;
    const sparkles = [];
    const cnt = 12;
    for (let i = 0; i < cnt; i++) {
      const ang = (i / cnt) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const spd = 0.07 + Math.random() * 0.09;
      sparkles.push({
        ang,
        spd,
        size: 8 + Math.random() * 6,
        colorIdx: i % 4,
      });
    }
    ambientState.bursts.push({
      x: nx,
      y: ny,
      born: nowSec,
      duration: 0.9,
      sparkles,
    });
    if (!ambientState.running) startAmbient();
  } catch (_) {}
}

function ambientSweep() {
  try {
    if (!readAmbientEnabled()) return;
    if (document.documentElement.getAttribute('data-agy-wallpaper') !== 'on') return;
    if (typeof museMotion !== 'undefined' && museMotion.reducedMotion) return;
    ambientState.sweeps.push({ born: performance.now() / 1000, duration: 0.9 });
  } catch (_) {}
}

function drawAmbientFrame(nowMs, isStaticOnly) {
  const canvas = document.getElementById('agy-ambient-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const t0 = performance.now();
  const prevMs = ambientState.lastMs || nowMs;
  const dt = isStaticOnly ? 0.016 : Math.min(0.05, Math.max(0.001, (nowMs - prevMs) / 1000));
  ambientState.lastMs = nowMs;
  if (!isStaticOnly && dt > 0) {
    const instFps = 1 / dt;
    ambientState.fpsEstimate = ambientState.fpsEstimate
      ? (ambientState.fpsEstimate * 0.88 + instFps * 0.12)
      : instFps;
  }

  resizeAmbientCanvasNow();
  const W = ambientState.width;
  const H = ambientState.height;
  if (W < 8 || H < 8) return;

  const wpKey = window.__agyCurrentWallpaper || readWallpaperMode() || 'hakimi-dream';
  const pal = rebuildAmbientSprites(false);
  initAmbientEntities();

  // Lerp Hakimi reactivity energy & pointer parallax
  const targetEnergy = getTargetHakimiEnergy();
  ambientState.energy += (targetEnergy - ambientState.energy) * Math.min(1, dt * 2.2);
  ambientState.pointerX += (ambientState.targetPointerX - ambientState.pointerX) * Math.min(1, dt * 4.5);
  ambientState.pointerY += (ambientState.targetPointerY - ambientState.pointerY) * Math.min(1, dt * 4.5);

  const energy = ambientState.energy;
  const speedScale = 0.65 + 1.55 * energy;
  const alphaBoost = 1 + 0.38 * Math.max(0, (energy - 0.35) / 0.65);
  const lightMul = ambientState.isLight ? 0.92 : 1.05;
  const nowSec = nowMs / 1000;

  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = ambientState.isLight ? 'source-over' : 'lighter';

  // Hakimi activity tint weighted smoothly into ribbon gradients (zero sprite rebuilds)
  let modeTintHex = null;
  try {
    if (typeof currentMode !== 'undefined') {
      if (currentMode === 'write') modeTintHex = '#f59e0b';
      else if (currentMode === 'laptop') modeTintHex = '#38bdf8';
    }
  } catch (_) {}

  // Layer 0: Living fluid optical silk ribbons spanning sidebar -> header -> canvas -> composer
  const ribbonCount = ambientState.lowPerf ? 2 : ambientState.ribbons.length;
  for (let i = 0; i < ribbonCount; i++) {
    const rb = ambientState.ribbons[i];
    if (!isStaticOnly) {
      rb.phase += dt * rb.speed * (0.75 + 0.55 * energy);
    }
    const bendX = ambientState.pointerX * (0.045 + i * 0.015);
    const bendY = ambientState.pointerY * (0.055 + i * 0.018);
    const baseY = (rb.yBase + bendY * 0.6) * H;
    const bandH = rb.thickness * H * (0.94 + 0.12 * Math.sin(rb.phase * 0.7));
    const colMain = pal[rb.cIdx % pal.length];
    const colRim = pal[rb.rimIdx % pal.length];
    const aMain = Math.min(0.24, rb.alpha * alphaBoost * lightMul);

    const steps = ambientState.lowPerf ? 8 : 12;
    ctx.beginPath();
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = (-0.06 + t * 1.12) * W;
      const w1 = Math.sin(t * Math.PI * 2 * rb.freq + rb.phase + bendX * 6);
      const w2 = Math.cos(t * Math.PI * 1.5 - rb.phase * 0.62);
      const y = baseY + (w1 * rb.amp + w2 * rb.amp * 0.35) * H - t * H * 0.06;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const crestPts = [];
    for (let s = steps; s >= 0; s--) {
      const t = s / steps;
      const x = (-0.06 + t * 1.12) * W;
      const w1 = Math.sin(t * Math.PI * 2 * rb.freq + rb.phase + bendX * 6);
      const w2 = Math.cos(t * Math.PI * 1.5 - rb.phase * 0.62);
      const swell = 0.62 + 0.56 * Math.sin(t * Math.PI + rb.phase * 0.45);
      const y = baseY + (w1 * rb.amp + w2 * rb.amp * 0.35) * H - t * H * 0.06 + bandH * swell;
      ctx.lineTo(x, y);
      crestPts.push([x, baseY + (w1 * rb.amp + w2 * rb.amp * 0.35) * H - t * H * 0.06]);
    }
    ctx.closePath();

    const rg = ctx.createLinearGradient(0, baseY - bandH * 0.6, W, baseY + bandH * 1.2);
    rg.addColorStop(0, hexToRgba(colMain, aMain * 0.14));
    rg.addColorStop(0.32, hexToRgba(colMain, aMain * 0.72));
    rg.addColorStop(0.68, hexToRgba(colRim, aMain * 0.58));
    rg.addColorStop(1, hexToRgba(colMain, aMain * 0.10));
    ctx.fillStyle = rg;
    ctx.fill();

    // Subtle crisp optical caustic rim edge along top crest
    ctx.save();
    ctx.beginPath();
    for (let k = crestPts.length - 1; k >= 0; k--) {
      const pt = crestPts[k];
      if (k === crestPts.length - 1) ctx.moveTo(pt[0], pt[1]);
      else ctx.lineTo(pt[0], pt[1]);
    }
    ctx.strokeStyle = ambientState.isLight
      ? hexToRgba('#ffffff', Math.min(0.42, aMain * 1.65))
      : hexToRgba(colRim, Math.min(0.34, aMain * 1.45));
    ctx.lineWidth = Math.max(0.8, 1.5 * ambientState.scale);
    ctx.stroke();
    ctx.restore();
  }

  // Layer 1: Soft atmospheric breathing blooms & corner aura (ZERO harsh stripes, ZERO spasms)
  for (let i = 0; i < ambientState.nebulae.length; i++) {
    const nb = ambientState.nebulae[i];
    if (!isStaticOnly) {
      nb.phase += dt * (nb.freq * Math.PI * 2) * speedScale;
    }
    const pulse = 0.86 + 0.14 * Math.sin(nb.phase);
    const breatheR = nb.r * Math.max(W, H) * (0.90 + 0.10 * Math.cos(nb.phase * 0.75));
    const pxOff = ambientState.pointerX * (16 + i * 10) * ambientState.scale;
    const pyOff = ambientState.pointerY * (16 + i * 10) * ambientState.scale;
    const cx = nb.x * W + pxOff;
    const cy = nb.y * H + pyOff;

    let colHex = pal[nb.cIdx % pal.length];
    if (i === 1 && modeTintHex) {
      colHex = modeTintHex; // Responsive companion glow near Hakimi!
    }
    const a = Math.min(0.20, nb.baseAlpha * pulse * alphaBoost) * lightMul;

    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(20, breatheR));
    grad.addColorStop(0, hexToRgba(colHex, a * 1.0));
    grad.addColorStop(0.38, hexToRgba(colHex, a * 0.60));
    grad.addColorStop(0.72, hexToRgba(colHex, a * 0.18));
    grad.addColorStop(1, hexToRgba(colHex, 0));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(20, breatheR), 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 2: 18-24 delicate dream stardust & bokeh orbs (accumulated phase: ZERO jitter)
  const orbSprites = ambientState.sprites.orbs;
  const tierParallax = [10, 18, 26];
  for (let i = 0; i < ambientState.orbs.length; i++) {
    const o = ambientState.orbs[i];
    if (!isStaticOnly) {
      o.phase += dt * (o.swayFreq * Math.PI * 2) * (0.8 + 0.4 * energy);
      o.y -= o.speed * speedScale * dt;
      if (o.y < -0.12) {
        o.y = 1.10;
        o.x = Math.random();
      }
    }
    const sway = Math.sin(o.phase) * o.swayAmp;
    const pxOff = ambientState.pointerX * tierParallax[o.tier] * ambientState.scale;
    const pyOff = ambientState.pointerY * tierParallax[o.tier] * ambientState.scale;
    const ox = (o.x + sway) * W + pxOff;
    const oy = o.y * H + pyOff;
    const rad = o.r * ambientState.scale * (0.95 + 0.1 * Math.sin(o.phase * 0.7));
    const twinkle = 0.72 + 0.28 * Math.sin(o.phase * 0.9);
    ctx.globalAlpha = Math.min(0.22, o.alpha * twinkle * alphaBoost) * lightMul;
    const sp = orbSprites[o.colorIdx % orbSprites.length];
    ctx.drawImage(sp, ox - rad, oy - rad, rad * 2, rad * 2);
  }

  // Layer 3: Hakimi paw prints & 4-point sparkles
  if (!isStaticOnly && nowSec >= ambientState.nextMotifAt) {
    spawnAmbientMotif(nowSec, pal.length);
    const interval = Math.max(0.85, (2.5 + Math.random() * 1.5) / (0.65 + energy * 1.15));
    ambientState.nextMotifAt = nowSec + interval;
  }
  const pawSprites = ambientState.sprites.paws;
  const sparkleSprites = ambientState.sprites.sparkles;
  for (let i = ambientState.motifs.length - 1; i >= 0; i--) {
    const m = ambientState.motifs[i];
    const age = nowSec - m.born;
    if (age >= m.life) {
      ambientState.motifs.splice(i, 1);
      continue;
    }
    const p = age / m.life;
    if (!isStaticOnly) {
      m.y -= m.speed * speedScale * dt;
      m.x += m.sway * dt;
      m.rot += m.vrot * dt;
    }
    const fade = p < 0.18 ? (p / 0.18) : (p > 0.72 ? (1 - p) / 0.28 : 1);
    const spArr = m.kind === 'paw' ? pawSprites : sparkleSprites;
    const sp = spArr[m.colorIdx % spArr.length];
    const sz = m.size * ambientState.scale * 2;
    const mx = m.x * W + ambientState.pointerX * 22 * ambientState.scale;
    const my = m.y * H + ambientState.pointerY * 22 * ambientState.scale;
    ctx.save();
    ctx.globalAlpha = Math.min(0.45, m.maxAlpha * fade * alphaBoost) * lightMul;
    ctx.translate(mx, my);
    ctx.rotate(m.rot);
    ctx.drawImage(sp, -sz * 0.5, -sz * 0.5, sz, sz);
    ctx.restore();
  }

  // Hakimi completion celebration rings & sparkles
  for (let i = ambientState.bursts.length - 1; i >= 0; i--) {
    const b = ambientState.bursts[i];
    const age = nowSec - b.born;
    if (age >= b.duration) {
      ambientState.bursts.splice(i, 1);
      continue;
    }
    const p = age / b.duration;
    const ease = 1 - Math.pow(1 - p, 3);
    const bx = b.x * W;
    const by = b.y * H;
    const ringR = (18 + ease * 150) * ambientState.scale;
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - p) * 0.34) * lightMul;
    ctx.strokeStyle = pal[0] || '#c4b5fd';
    ctx.lineWidth = Math.max(1, 2.2 * ambientState.scale * (1 - p * 0.6));
    ctx.beginPath();
    ctx.arc(bx, by, ringR, 0, Math.PI * 2);
    ctx.stroke();
    for (let j = 0; j < b.sparkles.length; j++) {
      const s = b.sparkles[j];
      const dist = ease * s.spd * Math.max(W, H);
      const sx = bx + Math.cos(s.ang) * dist;
      const sy = by + Math.sin(s.ang) * dist;
      const sz = s.size * ambientState.scale * (1 - p * 0.45);
      const sp = sparkleSprites[s.colorIdx % sparkleSprites.length];
      ctx.globalAlpha = Math.max(0, (1 - p) * 0.72) * lightMul;
      ctx.drawImage(sp, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
    }
    ctx.restore();
  }

  // Wallpaper crossfade diagonal shimmer sweep (alpha <= 0.12)
  for (let i = ambientState.sweeps.length - 1; i >= 0; i--) {
    const sw = ambientState.sweeps[i];
    const age = nowSec - sw.born;
    if (age >= sw.duration) {
      ambientState.sweeps.splice(i, 1);
      continue;
    }
    const p = age / sw.duration;
    const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const cx = (-0.35 + ease * 1.70) * W;
    const bandW = W * 0.24;
    const alpha = Math.sin(p * Math.PI) * 0.115 * lightMul;
    const g = ctx.createLinearGradient(cx - bandW, 0, cx + bandW, H);
    g.addColorStop(0, hexToRgba('#ffffff', 0));
    g.addColorStop(0.5, hexToRgba(pal[0] || '#ffffff', alpha));
    g.addColorStop(1, hexToRgba('#ffffff', 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // Adaptive quality monitor
  const drawMs = performance.now() - t0;
  ambientState.emaDrawMs = ambientState.emaDrawMs ? (ambientState.emaDrawMs * 0.9 + drawMs * 0.1) : drawMs;
  if (!isStaticOnly && !ambientState.lowPerf) {
    if (ambientState.emaDrawMs > 2.5) {
      ambientState.slowFrames += 1;
      if (ambientState.slowFrames >= 60) {
        ambientState.lowPerf = true;
        ambientState.scale = 0.38;
        if (ambientState.orbs.length > 12) ambientState.orbs.length = 12;
        resizeAmbientCanvasNow();
      }
    } else {
      ambientState.slowFrames = Math.max(0, ambientState.slowFrames - 1);
    }
  }
}

function ambientLoopTick(nowMs) {
  ambientState.rafId = 0;
  const wpOn = document.documentElement.getAttribute('data-agy-wallpaper') === 'on';
  const shattered = typeof wuhunState !== 'undefined' && Boolean(wuhunState.shattered);
  if (!wpOn || !readAmbientEnabled() || document.hidden || shattered) {
    ambientState.running = false;
    return;
  }
  if (typeof museMotion !== 'undefined' && museMotion.reducedMotion) {
    drawAmbientFrame(nowMs, true);
    ambientState.running = false;
    return;
  }
  drawAmbientFrame(nowMs, false);
  ambientState.rafId = window.requestAnimationFrame(ambientLoopTick);
}

function bindAmbientPointerParallax() {
  if (ambientState.pointerBound) return;
  ambientState.pointerBound = true;
  window.addEventListener('pointermove', (e) => {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    ambientState.targetPointerX = (e.clientX / w) - 0.5;
    ambientState.targetPointerY = (e.clientY / h) - 0.5;
  }, { passive: true });
}

function startAmbient() {
  const { ambient } = ensureWallpaperLayers();
  const wpOn = document.documentElement.getAttribute('data-agy-wallpaper') === 'on';
  const shattered = typeof wuhunState !== 'undefined' && Boolean(wuhunState.shattered);
  if (!wpOn || !readAmbientEnabled() || shattered) {
    stopAmbient();
    return;
  }
  bindAmbientPointerParallax();
  rebuildAmbientSprites(true);
  ambient.setAttribute('data-ambient-active', '1');
  if (typeof museMotion !== 'undefined' && museMotion.reducedMotion) {
    stopAmbient(true);
    drawAmbientFrame(performance.now(), true);
    return;
  }
  if (document.hidden) {
    if (ambientState.rafId) {
      window.cancelAnimationFrame(ambientState.rafId);
      ambientState.rafId = 0;
    }
    ambientState.running = false;
    return;
  }
  if (!ambientState.rafId) {
    ambientState.lastMs = performance.now();
    ambientState.running = true;
    ambientState.rafId = window.requestAnimationFrame(ambientLoopTick);
  }
}

function stopAmbient(keepVisible) {
  if (ambientState.rafId) {
    window.cancelAnimationFrame(ambientState.rafId);
    ambientState.rafId = 0;
  }
  ambientState.running = false;
  const ambient = document.getElementById('agy-ambient-canvas');
  if (ambient && !keepVisible) {
    ambient.setAttribute('data-ambient-active', '0');
    const ctx = ambient.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, ambient.width, ambient.height);
  }
}

function parseCssBgAlpha(bg) {
  if (!bg || bg === 'transparent' || bg === 'none') return 0;
  const slashIdx = bg.lastIndexOf('/');
  if (slashIdx !== -1) {
    const raw = bg.slice(slashIdx + 1).replace(')', '').trim();
    if (raw.endsWith('%')) return Math.max(0, Math.min(1, parseFloat(raw) / 100));
    const n = parseFloat(raw);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
  }
  if (/^(?:rgba|hsla)\(/i.test(bg)) {
    const parts = bg.slice(bg.indexOf('(') + 1, bg.lastIndexOf(')')).split(',');
    if (parts.length >= 4) {
      const n = parseFloat(parts[3]);
      return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
    }
  }
  return 1;
}

const WP_SHELL_SKIP_SEL = [
  '[role="dialog"]', '[role="alertdialog"]', '[aria-modal="true"]', '[data-radix-dialog-content]',
  '[role="menu"]', '[role="listbox"]', '[role="tooltip"]',
  '[data-radix-popper-content-wrapper]', '[data-floating-ui-portal]',
  '[data-radix-menu-content]', '[data-radix-select-content]',
  '.settings-modal-container', '.agy-dialog',
  '[class*="settings-modal"]', '[class*="modal-container"]', '[class*="modal-content"]', '[class*="dialog-content"]',
  '[class*="popover"]', '[class*="dropdown"]', '[class*="drawer"]',
  '.surface-composer', '.agy-model-popover',
  '[data-testid="conversation-row-sidebar"]', '[data-testid="running-items-card"]',
  '[data-quotable="true"]', '.markdown-body', '[data-testid="planner-response-text"]',
  '.monaco-editor', '.cm-editor', '.hljs', 'pre', 'code', 'table', 'iframe', 'video', 'canvas'
].join(',');

const WP_MODAL_GUARD_SEL = '[role="dialog"], [role="alertdialog"], [aria-modal="true"], [data-radix-dialog-content], [data-radix-portal], .settings-modal-container, .agy-dialog, [class*="settings-modal"], [class*="modal-container"], [class*="modal-content"], div.fixed.inset-0, [data-state="open"]';

const WP_SHELL_TAGS = new Set(['DIV', 'MAIN', 'SECTION', 'ARTICLE', 'ASIDE', 'NAV', 'HEADER', 'FOOTER']);
let wpShellSyncTimer = 0;

function clearWallpaperShellMarks() {
  document.querySelectorAll('[data-agy-wp-shell], [data-agy-wp-side]').forEach((el) => {
    el.removeAttribute('data-agy-wp-shell');
    el.removeAttribute('data-agy-wp-side');
  });
}

function syncWallpaperShellTransparency() {
  if (document.documentElement.getAttribute('data-agy-wallpaper') !== 'on') {
    clearWallpaperShellMarks();
    return 0;
  }
  if (!document.body) return 0;
  // Purge any accidental marks inside open dialogs/settings modals first
  document.querySelectorAll(WP_MODAL_GUARD_SEL).forEach((dlg) => {
    dlg.removeAttribute('data-agy-wp-shell');
    dlg.removeAttribute('data-agy-wp-side');
    dlg.querySelectorAll('[data-agy-wp-shell], [data-agy-wp-side]').forEach((child) => {
      child.removeAttribute('data-agy-wp-shell');
      child.removeAttribute('data-agy-wp-side');
    });
  });

  const vw = window.innerWidth || 1200;
  const vh = window.innerHeight || 800;
  // BFS traversal guarantees every top/mid-level layout shell across sidebar, topbar,
  // chat column, and split panes is visited first before deep message nodes.
  const queue = [];
  for (let c = document.body.firstElementChild; c; c = c.nextElementSibling) {
    queue.push(c);
  }
  let head = 0;
  let marked = 0;
  const MAX_VISIT = 560;
  while (head < queue.length && head < MAX_VISIT) {
    const el = queue[head++];
    if (!el || el.nodeType !== 1) continue;
    if (el.id && OWN_IDS.has(el.id)) continue;
    const tag = el.tagName;
    if (!WP_SHELL_TAGS.has(tag) && !tag.includes('-')) continue;
    if (el.matches(WP_SHELL_SKIP_SEL)) continue;
    if (el.closest(WP_MODAL_GUARD_SEL)) continue;

    const r = el.getBoundingClientRect();
    if (r.width < 150 || r.height < 24) continue;
    if (r.bottom < -20 || r.top > vh + 20 || r.right < -20 || r.left > vw + 20) continue;

    const cs = window.getComputedStyle(el);
    const zVal = parseInt(cs.zIndex, 10);
    // Never pierce fixed modal overlays / floating panels (e.g., Settings modal, popups, inspectors)
    if (cs.position === 'fixed') {
      const coversWholeViewport = r.width >= vw - 8 && r.height >= vh - 8;
      if (!coversWholeViewport || (Number.isFinite(zVal) && zVal >= 10)) continue;
    }
    // Never pierce a centered floating box (e.g. Settings window inside a fixed backdrop wrapper)
    if (
      r.left >= 24 && r.right <= vw - 24 &&
      r.top >= 20 && r.bottom <= vh - 20 &&
      (cs.boxShadow && cs.boxShadow !== 'none')
    ) {
      continue;
    }

    const isSidebar = (
      (el.matches('div[role="navigation"], aside, nav') || el.getAttribute('aria-label') === 'Sidebar') &&
      r.height >= vh * 0.45 &&
      r.width >= 140 &&
      r.width <= Math.max(440, vw * 0.38)
    );
    if (isSidebar) {
      if (el.getAttribute('data-agy-wp-side') !== '1') {
        el.setAttribute('data-agy-wp-side', '1');
        el.removeAttribute('data-agy-wp-shell');
      }
      marked += 1;
    } else {
      const isLargePane = r.width >= 200 && r.height >= Math.min(220, vh * 0.30);
      const isTopBar = r.width >= vw * 0.28 && r.height >= 24 && r.height <= 80 && r.top <= 64;
      const isBottomDock = r.width >= 260 && r.height >= 36 && r.bottom >= vh - 16;
      const isWelcomeStrip = r.width >= Math.min(460, vw * 0.42) && r.height >= 28 && r.height <= 210 && el.tagName !== 'BUTTON' && el.tagName !== 'A' && el.tagName !== 'PRE' && !el.closest('.surface-composer, [data-testid="conversation-row-sidebar"], pre, code, [data-quotable]') && !document.querySelector('[data-testid="planner-response-text"]');
      if (isLargePane || isTopBar || isBottomDock || isWelcomeStrip) {
        if (!el.hasAttribute('data-agy-wp-shell') && !el.hasAttribute('data-agy-wp-side')) {
          const role = el.getAttribute('role') || '';
          if (role !== 'button' && role !== 'tab' && el.getAttribute('tabindex') !== '0') {
            const alpha = parseCssBgAlpha(cs.backgroundColor);
            const hasBgImg = Boolean(cs.backgroundImage && cs.backgroundImage !== 'none');
            if (alpha > 0.08 || hasBgImg) {
              const isFloatingOverlay = (
                (cs.position === 'fixed' || cs.position === 'absolute') &&
                (r.width < vw * 0.42 || r.height < vh * 0.42) &&
                !isTopBar
              );
              const br = parseFloat(cs.borderTopLeftRadius) || 0;
              const isRoundedCard = br >= 8 && !(r.height >= vh * 0.56 || (r.width >= vw * 0.65 && r.height >= vh * 0.42));
              if (!isFloatingOverlay && (!isRoundedCard || isWelcomeStrip)) {
                el.setAttribute('data-agy-wp-shell', '1');
                marked += 1;
              }
            }
          }
        }
      }
    }

    for (let ch = el.firstElementChild; ch; ch = ch.nextElementSibling) {
      if (WP_SHELL_TAGS.has(ch.tagName) || ch.tagName.includes('-')) queue.push(ch);
    }
  }
  return marked;
}

function scheduleWallpaperShellSync(delayMs = 120) {
  if (document.documentElement.getAttribute('data-agy-wallpaper') !== 'on') return;
  if (wpShellSyncTimer) window.clearTimeout(wpShellSyncTimer);
  wpShellSyncTimer = window.setTimeout(() => {
    wpShellSyncTimer = 0;
    syncWallpaperShellTransparency();
  }, delayMs);
}

function applyWallpaperAlpha(pct) {
  const clamped = Math.max(20, Math.min(92, Math.round(Number(pct) || 68)));
  // Higher 通透度 (e.g. 68% -> 92%) = crisp flagship optical glass; lower = calmer frosted veil
  const veilAlpha = Math.max(0.06, Math.min(0.62, (74 - clamped * 0.78) / 100)).toFixed(2);
  const crossAlpha = Math.max(0.56, Math.min(0.86, (98 - clamped * 0.36) / 100)).toFixed(2);
  const sideAlpha = Math.max(0.30, Math.min(0.84, (92 - clamped * 0.60) / 100)).toFixed(2);
  document.documentElement.style.setProperty('--agy-wp-veil-alpha', veilAlpha);
  document.documentElement.style.setProperty('--agy-wp-cross-alpha', crossAlpha);
  document.documentElement.style.setProperty('--agy-wp-side-alpha', sideAlpha);
  try { localStorage.setItem(WP_ALPHA_STORE, String(clamped)); } catch (_) {}
  const valEl = document.getElementById('agy-wp-alpha-val');
  if (valEl) valEl.textContent = clamped + '%';
  const sliderEl = document.getElementById('agy-wp-alpha-slider');
  if (sliderEl && String(sliderEl.value) !== String(clamped)) sliderEl.value = String(clamped);
  return clamped;
}

function applyWallpaperMode(mode) {
  let normalized = normalizeWallpaperKey(mode);
  let imgUrl = '';
  if (normalized === 'custom') {
    imgUrl = readCustomWallpaperData();
    if (!imgUrl) {
      // Keep stored preference as 'custom' so async IndexedDB hydration can upgrade seamlessly
      let storedMode = '';
      try { storedMode = localStorage.getItem(WP_STORE) || ''; } catch (_) {}
      if (storedMode === 'custom') {
        imgUrl = (AGY_WALLPAPERS && AGY_WALLPAPERS['hakimi-dream']) || '';
      } else {
        normalized = 'hakimi-dream';
      }
    }
  }
  if (normalized !== 'none' && normalized !== 'custom') {
    imgUrl = (AGY_WALLPAPERS && AGY_WALLPAPERS[normalized]) || '';
    if (!imgUrl) normalized = 'none';
  }

  const { bg, imgA, imgB, veil } = ensureWallpaperLayers();
  if (normalized === 'none' || !imgUrl) {
    wpSwapToken += 1;
    document.documentElement.setAttribute('data-agy-wallpaper', 'off');
    document.documentElement.removeAttribute('data-wp-tone');
    bg.setAttribute('data-wp-active', '0');
    veil.setAttribute('data-wp-active', '0');
    bg.style.opacity = '0';
    bg.style.backgroundImage = 'none';
    imgA.style.opacity = '0';
    imgB.style.opacity = '0';
    imgA.removeAttribute('src');
    imgB.removeAttribute('src');
    veil.style.opacity = '0';
    clearWallpaperShellMarks();
  } else {
    document.documentElement.setAttribute('data-agy-wallpaper', 'on');
    if (normalized === 'custom') {
      document.documentElement.setAttribute('data-wp-tone', 'auto');
    } else {
      document.documentElement.setAttribute('data-wp-tone', (WALLPAPER_META[normalized] && WALLPAPER_META[normalized].light) ? 'light' : 'dark');
    }
    bg.style.backgroundImage = 'none';
    bg.setAttribute('data-wp-active', '1');
    veil.setAttribute('data-wp-active', '1');
    bg.style.opacity = '1';
    veil.style.opacity = '1';
    crossfadeWallpaperTo(imgUrl);
    syncWallpaperShellTransparency();
    scheduleWallpaperShellSync(320);
    window.setTimeout(() => {
      if (document.documentElement.getAttribute('data-agy-wallpaper') === 'on') {
        syncWallpaperShellTransparency();
      }
    }, 1100);
  }
  applyWallpaperAlpha(readWallpaperAlpha());
  try { localStorage.setItem(WP_STORE, normalized); } catch (_) {}
  window.__agyCurrentWallpaper = normalized;
  if (normalized === 'none' || !imgUrl) {
    stopAmbient();
  } else {
    startAmbient();
  }
  const menu = document.getElementById('agy-theme-menu');
  if (menu) {
    menu.querySelectorAll('.agy-wp-card, .agy-wp-pill, #agy-wp-custom-card').forEach((el) => {
      el.classList.toggle('active', el.dataset.wp === normalized);
    });
  }
  syncCustomWallpaperCardUI();
  return normalized;
}

function cacheCustomPreviewToLocalStorage(file, previewObjUrl) {
  const isGif = (file && file.type === 'image/gif') || /\.gif$/i.test((file && file.name) || '');
  if (isGif && file.size <= 1250000) {
    try {
      const fr = new FileReader();
      fr.onload = () => {
        try { localStorage.setItem(WP_CUSTOM_STORE, String(fr.result || '')); } catch (_) {}
      };
      fr.readAsDataURL(file);
      return;
    } catch (_) {}
  }
  const probe = new Image();
  probe.onload = () => {
    try {
      const maxW = 1920;
      const maxH = 1080;
      const scale = Math.min(1, maxW / (probe.naturalWidth || probe.width || 1920), maxH / (probe.naturalHeight || probe.height || 1080));
      const w = Math.max(1, Math.round((probe.naturalWidth || probe.width || 1280) * scale));
      const h = Math.max(1, Math.round((probe.naturalHeight || probe.height || 720) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(probe, 0, 0, w, h);
      const attempts = [
        ['image/webp', 0.84],
        ['image/webp', 0.68],
        ['image/jpeg', 0.78],
        ['image/jpeg', 0.58],
      ];
      for (let i = 0; i < attempts.length; i++) {
        let dataUrl = '';
        try { dataUrl = canvas.toDataURL(attempts[i][0], attempts[i][1]); } catch (_) {}
        if (!dataUrl || !dataUrl.startsWith('data:image/')) continue;
        if (dataUrl.length > 1500000 && i < attempts.length - 1) continue;
        try {
          localStorage.setItem(WP_CUSTOM_STORE, dataUrl);
          return;
        } catch (_) {}
      }
    } catch (_) {}
  };
  probe.src = previewObjUrl;
}

function applyCustomWallpaperFile(file) {
  if (!file) return false;
  const isImg = (file.type && file.type.startsWith('image/')) || /\.(png|jpe?g|webp|gif|avif|svg|bmp)$/i.test(file.name || '');
  if (!isImg) {
    say('请选择图片文件（PNG / JPG / WebP / GIF / AVIF）哦～', 2400);
    return false;
  }
  const prevUrl = liveCustomWallpaperUrl;
  let objUrl = '';
  try {
    objUrl = URL.createObjectURL(file);
  } catch (_) {
    objUrl = '';
  }
  if (!objUrl) {
    say('读取本地壁纸失败，请换一张图片试试～', 2400);
    return false;
  }
  // 0ms instant smooth crossfade via GPU Blob ObjectURL (supports 4K/8K & animated GIF!)
  liveCustomWallpaperUrl = objUrl;
  applyWallpaperMode('custom');
  syncCustomWallpaperCardUI();
  say('已丝滑换上你的本地壁纸！✨', 2200);
  if (prevUrl && prevUrl !== objUrl) {
    window.setTimeout(() => { try { URL.revokeObjectURL(prevUrl); } catch (_) {} }, 600);
  }
  // Persist verbatim Blob in IndexedDB (high-res + animated GIF) & lightweight cache in localStorage
  void saveCustomWallpaperBlob(file);
  cacheCustomPreviewToLocalStorage(file, objUrl);
  return true;
}

function hydrateCustomWallpaperFromIDB() {
  loadCustomWallpaperBlob().then((blob) => {
    if (!blob) return;
    try {
      const objUrl = URL.createObjectURL(blob);
      const prevUrl = liveCustomWallpaperUrl;
      liveCustomWallpaperUrl = objUrl;
      if (readWallpaperMode() === 'custom') {
        applyWallpaperMode('custom');
      } else {
        syncCustomWallpaperCardUI();
      }
      if (prevUrl && prevUrl !== objUrl) {
        window.setTimeout(() => { try { URL.revokeObjectURL(prevUrl); } catch (_) {} }, 600);
      }
    } catch (_) {}
  });
}

function openCustomWallpaperPicker() {
  let picker = document.getElementById('agy-wp-file-input');
  if (!picker) {
    picker = document.createElement('input');
    picker.id = 'agy-wp-file-input';
    picker.type = 'file';
    picker.accept = 'image/*,.png,.jpg,.jpeg,.webp,.gif,.avif,.svg,.bmp';
    picker.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
    picker.addEventListener('change', () => {
      const file = picker.files && picker.files[0];
      picker.value = '';
      if (!file) return;
      applyCustomWallpaperFile(file);
    });
    document.body.appendChild(picker);
  }
  picker.value = '';
  picker.click();
}

function readThemeMode() {
  try {
    const v = localStorage.getItem(THEME_STORE);
    return VALID_THEMES.includes(v) ? v : 'google';
  } catch (_) {
    return 'google';
  }
}

function isDarkMode() {
  return Boolean(document.body && document.body.classList.contains('theme-dark'));
}

function syncDarkAttribute() {
  const dark = isDarkMode() ? '1' : '0';
  if (document.documentElement.getAttribute('data-agy-dark') !== dark) {
    document.documentElement.setAttribute('data-agy-dark', dark);
    updateThemeButtonUI(readThemeMode());
    syncPulseSurface();
    scheduleWallpaperShellSync(120);
    if (document.documentElement.getAttribute('data-agy-wallpaper') === 'on' && readAmbientEnabled()) {
      startAmbient();
    }
  }
}

function getEffectiveSurfaceForPulse() {
  const dark = isDarkMode();
  const m = readThemeMode();
  if (dark) {
    if (m === 'claude') return 'claude-dark';
    if (m === 'codex') return 'codex-dark';
    return 'dark';
  }
  if (m === 'claude') return 'claude';
  if (m === 'codex') return 'codex';
  return 'google';
}

function syncPulseSurface() {
  const frame = document.getElementById('agy-pulse-iframe');
  if (!frame || !frame.src) return;
  const surf = getEffectiveSurfaceForPulse();
  if (frame.dataset.surf !== surf) {
    frame.dataset.surf = surf;
    try {
      frame.contentWindow?.postMessage({ type: 'gemini-pulse:surface', surface: surf }, new URL(frame.src).origin);
    } catch (_) {}
  }
}

function updateThemeButtonUI(mode) {
  const btn = document.getElementById('agy-inline-theme-btn');
  if (!btn) return;
  const meta = THEME_META[mode] || THEME_META.google;
  const dot = btn.querySelector('.agy-tb-dot');
  const lbl = btn.querySelector('.agy-tb-label');
  const color = isDarkMode() ? meta.darkDot : meta.dot;
  if (dot && dot.style.background !== color) dot.style.background = color;
  if (lbl && lbl.textContent !== meta.label) lbl.textContent = meta.label;
  const menu = document.getElementById('agy-theme-menu');
  if (menu) {
    const items = menu.querySelectorAll('.agy-tm-item');
    for (let i = 0; i < items.length; i++) {
      items[i].classList.toggle('active', items[i].dataset.theme === mode);
    }
  }
}

let themeMorphTimer = 0;

function applyThemeMode(mode) {
  const normalized = VALID_THEMES.includes(mode) ? mode : 'google';
  syncDarkAttribute();
  const prevTheme = document.documentElement.getAttribute('data-agy-theme');
  const changedAfterBoot = Boolean(window.__agyThemeBooted && prevTheme && prevTheme !== normalized);
  if (changedAfterBoot) {
    document.documentElement.classList.add('agy-theme-morphing');
    if (themeMorphTimer) window.clearTimeout(themeMorphTimer);
    themeMorphTimer = window.setTimeout(() => {
      themeMorphTimer = 0;
      document.documentElement.classList.remove('agy-theme-morphing');
    }, 480);
  }
  if (prevTheme !== normalized) {
    document.documentElement.setAttribute('data-agy-theme', normalized);
  }
  window.__agyThemeBooted = true;
  // Backward compatibility if an older dist/theme.css without bundled themes is active
  if (AGY_THEMES && Object.keys(AGY_THEMES).length > 0) {
    const css = AGY_THEMES[normalized] || '';
    let style = document.getElementById('agy-theme-style');
    if (css) {
      if (!style) {
        style = document.createElement('style');
        style.id = 'agy-theme-style';
        document.head.appendChild(style);
      }
      if (style.textContent !== css) style.textContent = css;
    } else if (style && style.textContent) {
      style.textContent = '';
    }
  }
  try { localStorage.setItem(THEME_STORE, normalized); } catch (_) {}
  window.__agyCurrentTheme = normalized;
  updateThemeButtonUI(normalized);
  syncPulseSurface();
  scheduleWallpaperShellSync(120);
  return normalized;
}

// ==================== Part 1: High-Speed 120fps Localization Engine ====================

const REGEX_RULES = [
  [/^Allow (.+?)\?$/, '允许 $1 吗？'],
  [/^Yes,\s*and always allow\s+(.+?)\s+in this conversation$/i, '是，且在本对话中始终允许 $1'],
  [/^Yes,\s*and always allow\s+(.+?)\s+for this conversation$/i, '是，且在本对话中始终允许 $1'],
  [/^Yes,\s*and always allow\s+(.+?)\s+in this workspace$/i, '是，且在此工作区中始终允许 $1'],
  [/^Yes,\s*and always allow\s+(.+)$/i, '是，且始终允许 $1'],
  [/^Yes,\s*allow\s+(.+?)\s+this time$/i, '是，仅本次允许 $1'],
  [/^Yes,\s*allow this time$/i, '是，仅本次允许'],
  [/^Yes,\s*allow once$/i, '是，仅本次允许'],
  [/^Always allow\s+(.+?)\s+in this conversation$/i, '在本对话中始终允许 $1'],
  [/^Always allow\s+(.+?)\s+in this workspace$/i, '在此工作区中始终允许 $1'],
  [/^Always allow\s+(.+)$/i, '始终允许 $1'],
  [/^No\s*\(tell the agent what to do instead\)$/i, '否（告诉智能体改做什么）'],
  [/^Remove shortcut (.+) for (.+)$/, '移除「$2」的快捷键 $1'],
  [/^Add shortcut for (.+)$/, '为「$1」添加快捷键'],
  [/^Shortcut (.+) for (.+)$/, '「$2」的快捷键 $1'],
  [/^Show (\d+) breakdowns?$/, '展开 $1 项明细'],
  [/^Toggle (.+)$/, '开关 $1'],
  [/^Rules: (.+) tokens$/, '规则：$1 tokens'],
  [/^Skills: (.+) tokens$/, '技能：$1 tokens'],
  [/^(.+) Weekly Limit$/, '$1 每周额度'],
  [/^(\d+)% left$/, '剩余 $1%'],
  [/^Resets in (.+)$/, '$1 后重置'],
  [/^You have used some of your weekly limit, it will fully refresh in (.+)\.$/, '本周额度已部分使用，将在 $1 后完全恢复。'],
  [/^You have used some of your 5-hour limit, it will fully refresh in (.+)\.$/, '5 小时额度已部分使用，将在 $1 后完全恢复。'],
  [/^You have hit your weekly limit, it refreshes in (.+?)\. If on a supported paid plan, you can use AI credits in the interim or upgrade to a higher tier\.$/, '本周额度已用完，将在 $1 后恢复。付费方案可先用 AI 积分顶上，或升级到更高档位。'],
  [/^(\d+) active conversations? and (\d+) archived conversations?$/, '$1 个进行中会话和 $2 个已归档会话'],
  [/^Show (.+) QR code$/, '显示$1二维码'],
  [/^Select Sidebar Item (\d+)$/, '切换到侧栏第 $1 项'],
  [/^Your (.+) setting$/, '当前「$1」设置'],
  [/^Modified in (\d+) projects?$/, '已在 $1 个项目中自定义'],
  [/^(\d+) files? changed$/, '$1 个文件已变更'],
  [/^Thought for (.+)$/, '已思考 $1'],
  [/^Show (\d+) more$/, '展开其余 $1 项'],
  [/^(\d+) items? running$/, '$1 个任务运行中'],
  [/^Repeat every (\d+) days?$/, '每 $1 天重复'],
  [/^Repeat every (\d+) hours?$/, '每 $1 小时重复'],
  [/^Agents created by (.+)$/, '由 $1 创建的智能体'],
  [/^Couldn't connect to (.+)$/, '无法连接到 $1'],
  [/^Good to see you,\s*(.+?)\.\s*What's next\?$/i, '很高兴见到你，$1。接下来想做什么？'],
  [/^Good to see you,\s*(.+?)\.?$/i, '很高兴见到你，$1。'],
  [/^(?:(Orchestrator|调度模型)\s+)?((?:Gemini|Claude|DeepSeek|GPT-OSS|GPT)[^\n]{1,36}?)\s+(Extra\s+High|X[\s-]*High|Minimal|Medium|High|Low|Max|Off)(\s+(?:New|新))?$/i, (_, orch, model, eff, badge) => {
    const key = eff.toLowerCase().replace(/[\s-]+/g, ' ').trim();
    const zhMap = { 'extra high': '极高', 'xhigh': '极高', 'x high': '极高', 'minimal': '极低', 'medium': '中', 'high': '高', 'low': '低', 'max': '最大', 'off': '关闭' };
    return (orch ? '调度模型 ' : '') + model + ' ' + (zhMap[key] || eff) + (badge ? ' 新' : '');
  }],
  [/^Orchestrator\s+(.+)$/i, '调度模型 $1'],
  [/^You have hit your 5-hour limit,\s*it refreshes in (.+?)\.?$/i, '5 小时额度已用完，将在 $1 后恢复。'],
  [/^Worked for (.+)$/, '已工作 $1'],
  [/^Ran for (.+)$/, '已运行 $1'],
  [/^Searching (.+?)\.{0,3}$/, '正在搜索 $1…'],
  [/^Reading (.+?)\.{0,3}$/, '正在读取 $1…'],
  [/^Editing (.+?)\.{0,3}$/, '正在编辑 $1…'],
  [/^Running (.+?)\.{0,3}$/, '正在运行 $1…'],
  [/^Writing (.+?)\.{0,3}$/, '正在写入 $1…'],
  [/^Forked from (.+)$/i, '分叉自 $1'],
  [/^Next run:\s*(.+)$/i, '下次运行：$1'],
  [/^Last run:\s*(.+)$/i, '上次运行：$1'],
  [/^(\d+)\s*d\s+(\d+)\s*h$/i, '$1 天 $2 小时'],
  [/^(\d+)\s*h\s+(\d+)\s*m$/i, '$1 小时 $2 分钟'],
  [/^(\d+)\s*s ago$/, '$1 秒前'],
  [/^(\d+)\s*m ago$/, '$1 分钟前'],
  [/^(\d+)\s*h ago$/, '$1 小时前'],
  [/^(\d+)\s*d ago$/, '$1 天前'],
];

const REGEX_QUICK_GUARD = /^(?:Allow |Yes,|Always allow |No\s*\(|Remove shortcut |Add shortcut |Shortcut |Show |Toggle |Rules: |Skills: |Resets in |You have |Select Sidebar Item |Your |Modified in |Thought for |Worked for |Ran for |Searching |Reading |Editing |Running |Writing |Forked from |Next run:|Last run:|Good to see you|Orchestrator |调度模型 |Gemini |Claude |DeepSeek |GPT-OSS |GPT |Repeat every |Agents created by |Couldn't connect to |\d+% left$|\d+ active conversation|\d+ files? changed$|\d+ items? running$|\d+\s*[smhd] ago$|\d+\s*[dh]\s+\d+\s*[hm]$)| Weekly Limit$/i;
const HAS_ASCII_LETTER = /[A-Za-z]/;
const SKIP_PURE_URL_OR_PATH = /^(?:https?:\/\/|file:\/\/|\/Users\/|\/Applications\/|[A-Za-z]:\\)/;

const RAW_PHRASES = (typeof AGY_PHRASES !== 'undefined' && Array.isArray(AGY_PHRASES)) ? AGY_PHRASES : [];
const exactMap = new Map();
const exactMapLower = new Map();
const subPhraseMap = new Map();
const subKeys = [];

for (let i = 0; i < RAW_PHRASES.length; i++) {
  const pair = RAW_PHRASES[i];
  if (!Array.isArray(pair) || pair.length < 2) continue;
  const en = String(pair[0]).trim();
  const zh = pair[1];
  if (!en) continue;
  exactMap.set(en, zh);
  if (en.indexOf(' ') !== -1 || en.length >= 6) {
    const low = en.toLowerCase();
    if (!exactMapLower.has(low)) exactMapLower.set(low, zh);
  }
  if (en.indexOf(' ') !== -1 && !subPhraseMap.has(en)) {
    subPhraseMap.set(en, zh);
    subKeys.push(en);
  }
}
subKeys.sort((a, b) => b.length - a.length);

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Compile all multi-word sub-phrases into ONE native V8 RegExp instead of 227 .includes() loops
const subPhraseRegex = subKeys.length > 0
  ? new RegExp(subKeys.map(escapeRegex).join('|'), 'g')
  : null;

const TRANSLATE_CACHE_MAX = 1500;
const translateCache = new Map();

function translateText(text) {
  if (!text || typeof text !== 'string') return text;
  const len = text.length;
  if (len > 420) return text;
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 380) return text;
  if (!HAS_ASCII_LETTER.test(trimmed)) return text;
  if (SKIP_PURE_URL_OR_PATH.test(trimmed)) return text;

  const cached = translateCache.get(trimmed);
  if (cached !== undefined) {
    return cached === trimmed ? text : text.replace(trimmed, cached);
  }

  // 1. O(1) exact dictionary hit (case-sensitive first, then sentence/title-case fallback)
  const exact = exactMap.get(trimmed) ?? exactMapLower.get(trimmed.toLowerCase());
  if (exact !== undefined) {
    if (translateCache.size >= TRANSLATE_CACHE_MAX) translateCache.clear();
    translateCache.set(trimmed, exact);
    return text.replace(trimmed, exact);
  }

  // 2. Dynamic regex rules (guarded by single fast pre-check)
  if (REGEX_QUICK_GUARD.test(trimmed)) {
    for (let r = 0; r < REGEX_RULES.length; r++) {
      const rx = REGEX_RULES[r][0];
      if (!rx.test(trimmed)) continue;
      let out = trimmed.replace(rx, REGEX_RULES[r][1]);
      out = out.replace(/「([^」]+)」/g, (_m, g) => '「' + (exactMap.get(g) || g) + '」');
      if (translateCache.size >= TRANSLATE_CACHE_MAX) translateCache.clear();
      translateCache.set(trimmed, out);
      return text.replace(trimmed, out);
    }
  }

  // 3. Single-pass compiled RegExp for multi-word phrases
  let out = trimmed;
  if (subPhraseRegex && trimmed.indexOf(' ') !== -1 && trimmed.length <= 260) {
    subPhraseRegex.lastIndex = 0;
    const replaced = trimmed.replace(subPhraseRegex, (m) => subPhraseMap.get(m) || m);
    if (replaced !== trimmed) out = replaced;
  }

  if (translateCache.size >= TRANSLATE_CACHE_MAX) translateCache.clear();
  translateCache.set(trimmed, out);
  return out === trimmed ? text : text.replace(trimmed, out);
}

const ATTRS = ['placeholder', 'data-placeholder', 'aria-placeholder', 'title', 'aria-label'];
const SKIP_TAGS = new Set([
  'SVG', 'PATH', 'G', 'CIRCLE', 'RECT', 'LINE', 'POLYLINE', 'POLYGON',
  'CODE', 'PRE', 'TEXTAREA', 'SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'CANVAS', 'VIDEO', 'AUDIO'
]);
const OWN_IDS = new Set([
  'hakimi-muse-stage', 'hakimi-say', 'agy-inline-theme-btn', 'agy-theme-menu',
  'agy-codex-ctx-btn', 'agy-codex-ctx-popover', 'agy-pulse-drawer',
  'agy-kit-update-wrap', 'agy-kit-update-pop',
  'agy-inline-ask-trigger', 'agy-inline-ask-popover', 'agy-inline-ask-pins',
  'agy-wallpaper-layer', 'agy-wallpaper-img', 'agy-wallpaper-img-alt', 'agy-wallpaper-veil', 'agy-ambient-canvas', 'agy-wp-file-input',
  'agy-composer-sprint-bar', 'hakimi-wuhun-overlay', 'hakimi-shatter-canvas',
  'hakimi-comfort-card', 'hakimi-clones-layer', 'agy-real-effort-box',
  'agy-supervise-fx-layer', 'agy-sup-demo-dummy',
  'agy-cc-status-btn', 'agy-cc-drawer', 'agy-eco-slider-bar'
]);

function isExcludedElement(el) {
  let cur = el;
  while (cur && cur.nodeType === 1) {
    const id = cur.id;
    if ((id && OWN_IDS.has(id)) || cur.hasAttribute('data-agy-own')) return true;
    const tag = cur.tagName;
    if (SKIP_TAGS.has(tag)) return true;
    if (cur.hasAttribute('data-quotable')) return true;
    const tid = cur.getAttribute('data-testid');
    if (tid === 'planner-response-text') return true;
    const cl = cur.classList;
    if (cl && cl.length > 0 && (
      cl.contains('notranslate') ||
      cl.contains('monaco-editor') ||
      cl.contains('cm-content') ||
      cl.contains('hljs') ||
      cl.contains('hakimi-savings-float')
    )) {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

function isOwnControlElement(el) {
  let cur = el;
  while (cur && cur.nodeType === 1) {
    if ((cur.id && OWN_IDS.has(cur.id)) || cur.hasAttribute('data-agy-own')) return true;
    if (cur.classList && cur.classList.contains('hakimi-savings-float')) return true;
    cur = cur.parentElement;
  }
  return false;
}

function translateSingleNode(node) {
  if (!node) return false;
  const nt = node.nodeType;
  if (nt === 3) {
    const original = node.nodeValue;
    if (!original || node.__agyDoneVal === original) return false;
    if (original.length > 420 || !HAS_ASCII_LETTER.test(original)) {
      node.__agyDoneVal = original;
      return false;
    }
    if (isExcludedElement(node.parentElement)) {
      node.__agyDoneVal = original;
      return false;
    }
    const translated = translateText(original);
    if (translated !== original) {
      node.nodeValue = translated;
      node.__agyDoneVal = translated;
      return true;
    }
    node.__agyDoneVal = original;
    return false;
  }
  if (nt !== 1) return false;
  if (SKIP_TAGS.has(node.tagName)) return false;
  if (isExcludedElement(node)) return false;

  for (let i = 0; i < ATTRS.length; i++) {
    const a = ATTRS[i];
    if (!node.hasAttribute(a)) continue;
    const v = node.getAttribute(a);
    const key = '__agyDone_' + a;
    if (!v || node[key] === v) continue;
    const tv = translateText(v);
    if (v !== tv) node.setAttribute(a, tv);
    node[key] = tv;
  }
  return false;
}

function translateSubtree(root, deadlineMs) {
  if (!root) return [];
  const stack = [root];
  while (stack.length > 0) {
    if (deadlineMs && performance.now() >= deadlineMs) {
      return stack;
    }
    const node = stack.pop();
    if (!node) continue;
    const nt = node.nodeType;
    if (nt === 3) {
      translateSingleNode(node);
      continue;
    }
    if (nt !== 1) continue;
    if (SKIP_TAGS.has(node.tagName) || isExcludedElement(node)) continue;

    for (let i = 0; i < ATTRS.length; i++) {
      const a = ATTRS[i];
      if (!node.hasAttribute(a)) continue;
      const v = node.getAttribute(a);
      const key = '__agyDone_' + a;
      if (!v || node[key] === v) continue;
      const tv = translateText(v);
      if (v !== tv) node.setAttribute(a, tv);
      node[key] = tv;
    }

    for (let child = node.lastChild; child; child = child.previousSibling) {
      stack.push(child);
    }
  }
  return [];
}

function scan(root) {
  const target = root || document.body;
  if (!target) return;
  enqueueTranslateNode(target);
}

// Time-budgeted frame queue (keeps each frame's i18n work under 2.5ms for steady 120fps)
const pendingNodes = new Set();
let pendingStack = [];
let i18nFlushScheduled = false;

function enqueueTranslateNode(node) {
  if (!node) return;
  if (node.nodeType === 1 && isExcludedElement(node)) return;
  if (node.nodeType === 3 && isExcludedElement(node.parentElement)) return;
  pendingNodes.add(node);
  if (!i18nFlushScheduled) {
    i18nFlushScheduled = true;
    window.requestAnimationFrame(flushPendingTranslations);
  }
}

function flushPendingTranslations() {
  i18nFlushScheduled = false;
  const deadline = performance.now() + 2.4;

  // Resume interrupted subtree stack first
  while (pendingStack.length > 0) {
    if (performance.now() >= deadline) {
      i18nFlushScheduled = true;
      window.requestAnimationFrame(flushPendingTranslations);
      return;
    }
    const next = pendingStack.pop();
    const rest = translateSubtree(next, deadline);
    if (rest.length > 0) {
      for (let i = 0; i < rest.length; i++) pendingStack.push(rest[i]);
      i18nFlushScheduled = true;
      window.requestAnimationFrame(flushPendingTranslations);
      return;
    }
  }

  for (const node of pendingNodes) {
    pendingNodes.delete(node);
    if (!node.isConnected) continue;
    const rest = translateSubtree(node, deadline);
    if (rest.length > 0) {
      pendingStack = rest;
      i18nFlushScheduled = true;
      window.requestAnimationFrame(flushPendingTranslations);
      return;
    }
    if (performance.now() >= deadline) {
      if (pendingNodes.size > 0) {
        i18nFlushScheduled = true;
        window.requestAnimationFrame(flushPendingTranslations);
      }
      return;
    }
  }
}

// ==================== Part 2: Unified Custom Styles (GPU-Composited 120fps) ====================

const CUSTOM_UI_CSS = `
/* --- Muse-Style Full-Border Desk Companion (120Hz Pure-GPU, Zero-Decode Swap) --- */
#hakimi-muse-stage {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 38;
  pointer-events: none;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  user-select: none;
  contain: layout style;
  will-change: transform;
  transform: translate3d(-9999px, -9999px, 0);
}

#hakimi-muse-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}

#hakimi-muse-sprite {
  position: relative;
  width: 112px;
  height: 92px;
  cursor: pointer;
  transform-origin: 50% 80%;
  transition: transform 0.16s cubic-bezier(0.2, 0.8, 0.2, 1);
  contain: layout style;
  will-change: transform;
}

#hakimi-muse-sprite:hover {
  transform: translate3d(0, -2px, 0) scale(1.04);
}
#hakimi-muse-sprite:active {
  transform: translate3d(0, 0, 0) scale(0.96);
}

/* Independent GPU-composited character body (flips, dances & spins 360° without flipping pill or shadow) */
.hakimi-body {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform-origin: 50% 62%;
  pointer-events: none;
  will-change: transform;
  transform: translate3d(0, 0, 0);
}

/* Pre-baked subtle elliptical shadow (zero expensive animated filter: drop-shadow) */
#hakimi-muse-shadow {
  position: absolute;
  left: 50%;
  bottom: 14px;
  width: 68px;
  height: 10px;
  margin-left: -34px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.16) 0%, transparent 72%);
  pointer-events: none;
  will-change: transform, opacity;
  transform: translate3d(0, 0, 0) scaleX(1);
}
html[data-agy-dark="1"] #hakimi-muse-shadow {
  background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.44) 0%, transparent 72%);
}

/* Pure-GPU Ambient Halo behind Hakimi (radial-gradient only, zero filter: drop-shadow) */
#hakimi-muse-aura {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 138px;
  height: 112px;
  margin: -60px 0 0 -69px;
  border-radius: 50%;
  pointer-events: none;
  background: radial-gradient(ellipse at center, rgba(139, 92, 246, 0.26) 0%, rgba(99, 102, 241, 0.12) 48%, transparent 74%);
  opacity: 0.24;
  transform: translate3d(0, 0, 0) scale(0.92);
  transition: opacity 0.24s ease, transform 0.24s ease;
  will-change: opacity, transform;
}
#hakimi-muse-sprite.mode-write #hakimi-muse-aura {
  background: radial-gradient(ellipse at center, rgba(251, 191, 36, 0.36) 0%, rgba(168, 85, 247, 0.22) 48%, transparent 74%);
  opacity: 0.92;
  transform: translate3d(0, 0, 0) scale(1.06);
}
#hakimi-muse-sprite.mode-laptop #hakimi-muse-aura {
  background: radial-gradient(ellipse at center, rgba(56, 189, 248, 0.34) 0%, rgba(99, 102, 241, 0.24) 48%, transparent 74%);
  opacity: 0.95;
  transform: translate3d(0, 0, 0) scale(1.08);
}
#hakimi-muse-sprite.mode-done #hakimi-muse-aura,
#hakimi-muse-sprite.mode-spin #hakimi-muse-aura {
  background: radial-gradient(ellipse at center, rgba(250, 204, 21, 0.44) 0%, rgba(236, 72, 153, 0.24) 50%, transparent 74%);
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1.14);
}
html[data-agy-dark="1"] #hakimi-muse-aura {
  opacity: 0.38;
}
html[data-agy-dark="1"] #hakimi-muse-sprite.mode-write #hakimi-muse-aura,
html[data-agy-dark="1"] #hakimi-muse-sprite.mode-laptop #hakimi-muse-aura,
html[data-agy-dark="1"] #hakimi-muse-sprite.mode-done #hakimi-muse-aura,
html[data-agy-dark="1"] #hakimi-muse-sprite.mode-spin #hakimi-muse-aura {
  opacity: 1;
}

/* Pure-GPU Celebration Sparkles (✦ ✧ ★ ✦) & Floating Code Glyphs (fn() { } >_) */
#hakimi-muse-fx {
  position: absolute;
  inset: -18px -32px 0 -32px;
  pointer-events: none;
  overflow: visible;
}
.hakimi-glyph {
  position: absolute;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
  opacity: 0;
  pointer-events: none;
  will-change: transform, opacity;
  transition: opacity 0.22s ease;
}
.hakimi-glyph.g1 { left: 14%; top: 10%; color: #38bdf8; }
.hakimi-glyph.g2 { left: -4%; top: 36%; color: #f59e0b; }
.hakimi-glyph.g3 { right: 10%; top: 18%; color: #fb923c; }
.hakimi-glyph.g4 { right: -4%; top: 42%; color: #60a5fa; }
#hakimi-muse-fx.working .hakimi-glyph { opacity: 0.92; }
#hakimi-muse-fx.working .hakimi-glyph.g1 { animation: hakimi-glyph-float 2.1s ease-in-out infinite; }
#hakimi-muse-fx.working .hakimi-glyph.g2 { animation: hakimi-glyph-float 2.4s ease-in-out 0.35s infinite; }
#hakimi-muse-fx.working .hakimi-glyph.g3 { animation: hakimi-glyph-float 1.95s ease-in-out 0.7s infinite; }
#hakimi-muse-fx.working .hakimi-glyph.g4 { animation: hakimi-glyph-float 2.55s ease-in-out 1.05s infinite; }
@keyframes hakimi-glyph-float {
  0%, 100% { transform: translate3d(0, 2px, 0) scale(0.96); opacity: 0.58; }
  50%      { transform: translate3d(0, -7px, 0) scale(1.06); opacity: 1; }
}
html.agy-page-hidden .hakimi-glyph { animation-play-state: paused !important; }
@media (prefers-reduced-motion: reduce) {
  #hakimi-muse-fx.working .hakimi-glyph { animation: none !important; opacity: 0.75; }
}

/* Neon Wind Speed-Lines behind Sprinting Hakimi */
#hakimi-speed-lines {
  position: absolute;
  top: 28%;
  left: -34px;
  width: 34px;
  height: 36px;
  pointer-events: none;
  opacity: 0;
  transform: translate3d(0, 0, 0);
  transition: opacity 0.14s ease;
  will-change: opacity, transform;
}
#hakimi-muse-sprite.sprinting #hakimi-speed-lines {
  opacity: 1;
}
#hakimi-muse-sprite.sprinting.facing-left #hakimi-speed-lines {
  left: auto;
  right: -34px;
  transform: translate3d(0, 0, 0) scaleX(-1);
}
.hakimi-wind {
  position: absolute;
  right: 0;
  height: 2.5px;
  border-radius: 99px;
  background: linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.92) 55%, rgba(250, 204, 21, 0.95) 100%);
  will-change: transform, opacity;
}
.hakimi-wind.w1 { top: 4px; width: 28px; animation: hakimi-wind-dash 0.36s linear infinite; }
.hakimi-wind.w2 { top: 15px; width: 34px; background: linear-gradient(90deg, transparent 0%, rgba(168, 85, 247, 0.90) 55%, rgba(56, 189, 248, 0.96) 100%); animation: hakimi-wind-dash 0.30s linear 0.10s infinite; }
.hakimi-wind.w3 { top: 26px; width: 22px; animation: hakimi-wind-dash 0.40s linear 0.18s infinite; }
@keyframes hakimi-wind-dash {
  0%   { opacity: 0.95; transform: translate3d(6px, 0, 0) scaleX(0.6); }
  55%  { opacity: 1; transform: translate3d(-6px, 0, 0) scaleX(1.15); }
  100% { opacity: 0; transform: translate3d(-18px, 0, 0) scaleX(0.75); }
}

/* Fixed 120Hz GPU Wallpaper Backdrop Layer (zero background-attachment:fixed!) */
#agy-wallpaper-layer {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  height: 100vh;
  z-index: -2;
  pointer-events: none;
  overflow: hidden;
  opacity: 0;
  will-change: opacity;
  transform: translate3d(0, 0, 0);
  transition: opacity 0.28s ease;
}
#agy-wallpaper-img,
#agy-wallpaper-img-alt,
.agy-wp-img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center center;
  display: block;
  pointer-events: none;
  user-select: none;
  will-change: opacity;
  transition: opacity 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
}
#agy-wallpaper-veil {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100vw;
  height: 100vh;
  z-index: -1;
  pointer-events: none;
  opacity: 0;
  background: rgba(255, 255, 255, var(--agy-wp-veil-alpha, 0.20));
  transition: opacity 0.28s ease, background-color 0.2s ease;
}
html[data-wp-tone="dark"]:not([data-agy-dark="1"]) #agy-wallpaper-veil {
  background: rgba(247, 249, 252, var(--agy-wp-cross-alpha, 0.72));
}
html[data-agy-theme="claude"]:not([data-agy-dark="1"]) #agy-wallpaper-veil {
  background: rgba(252, 249, 244, var(--agy-wp-veil-alpha, 0.22));
}
html[data-agy-theme="claude"][data-wp-tone="dark"]:not([data-agy-dark="1"]) #agy-wallpaper-veil {
  background: rgba(250, 246, 239, var(--agy-wp-cross-alpha, 0.74));
}
html[data-agy-dark="1"] #agy-wallpaper-veil {
  background: rgba(6, 9, 16, var(--agy-wp-veil-alpha, 0.20));
}
html[data-agy-dark="1"][data-wp-tone="light"] #agy-wallpaper-veil {
  background: rgba(10, 14, 22, var(--agy-wp-cross-alpha, 0.74));
}
html[data-agy-theme="claude"][data-agy-dark="1"] #agy-wallpaper-veil {
  background: rgba(16, 13, 11, var(--agy-wp-veil-alpha, 0.22));
}
html[data-agy-theme="claude"][data-agy-dark="1"][data-wp-tone="light"] #agy-wallpaper-veil {
  background: rgba(20, 16, 14, var(--agy-wp-cross-alpha, 0.76));
}

/* Composer Top-Border Quiet-Luxury Comet Rail (Synced 1:1 with Hakimi Sprint at 120Hz) */
#agy-composer-sprint-bar {
  position: fixed;
  top: 0;
  left: 0;
  height: 8px;
  z-index: 44;
  pointer-events: none;
  overflow: visible;
  opacity: 0;
  contain: layout style;
  will-change: transform, opacity;
  transform: translate3d(-9999px, -9999px, 0);
  transition: opacity 0.22s ease;
}
#agy-composer-sprint-bar.active {
  opacity: 1;
}
#agy-sprint-rail {
  position: absolute;
  left: 16px;
  right: 16px;
  top: 3.5px;
  height: 1.5px;
  border-radius: 99px;
  background: linear-gradient(90deg, rgba(225, 29, 72, 0) 0%, rgba(225, 29, 72, 0.28) 26%, rgba(139, 92, 246, 0.36) 56%, rgba(56, 189, 248, 0.32) 80%, rgba(56, 189, 248, 0) 100%);
}
#agy-sprint-comet {
  position: absolute;
  left: 0;
  top: 2.5px;
  width: 108px;
  height: 3.5px;
  margin-left: -102px;
  border-radius: 99px;
  background: linear-gradient(90deg, transparent 0%, rgba(225, 29, 72, 0.26) 32%, rgba(139, 92, 246, 0.68) 68%, rgba(56, 189, 248, 0.94) 92%, #ffffff 100%);
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.56), 0 0 18px rgba(139, 92, 246, 0.32);
  transform-origin: 102px 50%;
  will-change: transform;
}
#agy-sprint-ripple {
  position: absolute;
  left: 0;
  top: 4px;
  width: 28px;
  height: 28px;
  margin: -14px 0 0 -14px;
  border-radius: 50%;
  border: 1.5px solid rgba(56, 189, 248, 0.58);
  opacity: 0;
  pointer-events: none;
  will-change: transform, opacity;
}
#agy-sprint-ripple.pop {
  animation: agy-sprint-shock 0.46s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
@keyframes agy-sprint-shock {
  0%   { opacity: 0.95; transform: translate3d(var(--rx, 0px), 0, 0) scale(0.35); }
  100% { opacity: 0; transform: translate3d(var(--rx, 0px), 0, 0) scale(2.4); }
}

/* ==================== 法天象地 · 武魂真身 · 丝滑长大收回 & 透明物理碎屏互动 ==================== */
#hakimi-wuhun-overlay {
  position: fixed;
  inset: 0;
  z-index: 999990;
  pointer-events: none;
  display: none;
  overflow: hidden;
}
#hakimi-wuhun-overlay.open {
  display: block;
}
.wuhun-aura-wash {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 50% 68%, rgba(217, 158, 42, 0.16) 0%, rgba(16, 128, 118, 0.09) 38%, transparent 72%),
    radial-gradient(ellipse at 50% 24%, rgba(251, 191, 36, 0.10) 0%, transparent 56%);
  opacity: 0;
  will-change: opacity;
}
.wuhun-impact-flash {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at var(--ix, 50%) var(--iy, 44%), rgba(255, 251, 235, 0.50) 0%, rgba(245, 158, 11, 0.20) 28%, transparent 64%);
  opacity: 0;
  will-change: opacity;
}
.wuhun-rings-anchor {
  position: fixed;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  pointer-events: none;
  will-change: transform, opacity;
}
.wuhun-wheel-svg {
  position: absolute;
  left: -240px;
  top: -240px;
  width: 480px;
  height: 480px;
  overflow: visible;
  opacity: 0;
  will-change: transform, opacity;
}
.wuhun-wheel-outer {
  position: absolute;
  left: -300px;
  top: -300px;
  width: 600px;
  height: 600px;
  overflow: visible;
  opacity: 0;
  will-change: transform, opacity;
}
.wuhun-ribbons-svg {
  position: absolute;
  left: -340px;
  top: -190px;
  width: 680px;
  height: 380px;
  overflow: visible;
  opacity: 0;
  will-change: transform, opacity;
}
.wuhun-actor {
  position: fixed;
  left: 0;
  top: 0;
  width: 110px;
  height: 90px;
  transform-origin: 50% 94%;
  opacity: 0;
  will-change: transform, opacity;
}
.wuhun-actor img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  opacity: 0.86;
}
.wuhun-actor-aura {
  position: absolute;
  inset: -34px -44px -14px -44px;
  border-radius: 50%;
  background:
    radial-gradient(ellipse at 50% 42%, rgba(253, 224, 71, 0.42) 0%, rgba(217, 119, 6, 0.24) 36%, rgba(20, 184, 166, 0.14) 58%, transparent 76%);
  z-index: -1;
}
/* 额间天眼金印（元神竖目金纹） */
.wuhun-third-eye {
  position: absolute;
  left: 50%;
  top: 23%;
  width: 14px;
  height: 22px;
  margin-left: -7px;
  opacity: 0;
  pointer-events: none;
  will-change: transform, opacity;
}
.wuhun-fist-orb {
  position: absolute;
  left: 50%;
  top: 48%;
  width: 52px;
  height: 52px;
  margin: -26px 0 0 -26px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 251, 235, 0.98) 0%, rgba(251, 191, 36, 0.88) 34%, rgba(217, 119, 6, 0.48) 64%, rgba(13, 148, 136, 0.22) 82%, transparent 100%);
  box-shadow: 0 0 32px rgba(245, 158, 11, 0.88), 0 0 54px rgba(253, 224, 71, 0.58);
  opacity: 0;
  transform: translate3d(0, 0, 0) scale(0.2);
  will-change: transform, opacity;
}
.wuhun-banner {
  position: fixed;
  left: 50%;
  top: 52px;
  padding: 8px 26px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(24, 20, 14, 0.86), rgba(15, 38, 38, 0.86));
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1.5px solid rgba(251, 191, 36, 0.86);
  box-shadow: 0 10px 30px rgba(217, 119, 6, 0.34), inset 0 1px 1px rgba(254, 243, 199, 0.42);
  color: #fef3c7;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.14em;
  white-space: nowrap;
  opacity: 0;
  transform: translate3d(-50%, -14px, 0) scale(0.90);
  will-change: transform, opacity;
}

#hakimi-shatter-canvas {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  z-index: 999993;
  pointer-events: none;
  display: none;
}
#hakimi-shatter-canvas.active {
  display: block;
}
@keyframes agy-screen-shake {
  0%, 100% { transform: translate3d(0, 0, 0); }
  14% { transform: translate3d(-6px, 4px, 0); }
  30% { transform: translate3d(6px, -5px, 0); }
  48% { transform: translate3d(-4px, -3px, 0); }
  66% { transform: translate3d(4px, 3px, 0); }
  84% { transform: translate3d(-2px, 1px, 0); }
}
body.agy-wuhun-shake {
  animation: agy-screen-shake 0.36s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
}

/* 轻巧不遮挡任务的底部安慰气泡（仅在哈基米缩回小小只后浮在会话框上方） */
#hakimi-comfort-card {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 999997;
  width: min(372px, calc(100vw - 24px));
  padding: 11px 13px 11px;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(20px) saturate(175%);
  -webkit-backdrop-filter: blur(20px) saturate(175%);
  border: 1px solid rgba(255, 255, 255, 0.82);
  box-shadow: 0 12px 34px rgba(15, 23, 42, 0.18), 0 0 0 1px rgba(225, 29, 72, 0.16);
  color: #1b1f24;
  display: none;
  flex-direction: column;
  gap: 8px;
  will-change: transform, opacity;
  animation: agy-comfort-in 0.24s cubic-bezier(0.16, 1, 0.3, 1) both;
}
html[data-agy-dark="1"] #hakimi-comfort-card {
  background: rgba(24, 25, 36, 0.88);
  border-color: rgba(255, 255, 255, 0.16);
  color: #f3f4f6;
  box-shadow: 0 14px 38px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(251, 113, 133, 0.26);
}
#hakimi-comfort-card.open {
  display: flex;
}
@keyframes agy-comfort-in {
  from { opacity: 0; filter: blur(2px); }
  to   { opacity: 1; filter: blur(0); }
}
.hcc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.hcc-title {
  font-size: 12.5px;
  font-weight: 700;
  color: #cf2647;
}
html[data-agy-dark="1"] .hcc-title { color: #fb7185; }
.hcc-close {
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.62;
  font-size: 14px;
  line-height: 1;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  cursor: pointer;
}
.hcc-close:hover { opacity: 1; background: rgba(128, 138, 155, 0.16); }
.hcc-desc {
  font-size: 11.5px;
  line-height: 1.45;
  opacity: 0.86;
}
.hcc-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.hcc-btn {
  border: 1px solid rgba(128, 138, 155, 0.24);
  background: rgba(128, 138, 155, 0.08);
  color: inherit;
  border-radius: 10px;
  padding: 6.5px 10px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  transition: transform 0.11s ease, filter 0.11s ease, background-color 0.11s ease;
}
.hcc-btn:hover {
  transform: translate3d(0, -1px, 0);
  background: rgba(128, 138, 155, 0.15);
}
.hcc-btn.primary {
  background: linear-gradient(135deg, #db2777 0%, #9333ea 55%, #2563eb 100%);
  border-color: transparent;
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(147, 51, 234, 0.30);
}
.hcc-btn.subagent {
  background: linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%);
  border-color: transparent;
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.28);
}
.hcc-btn small { font-weight: 500; opacity: 0.88; font-size: 10.5px; }

/* Orbiting Parallel Sub-Agent Clone Badges beside Composer */
#hakimi-clones-layer {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 43;
  pointer-events: none;
  display: none;
  gap: 8px;
  align-items: center;
  will-change: transform;
}
#hakimi-clones-layer.active {
  display: flex;
}
.hakimi-clone-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.84);
  border: 1px solid rgba(56, 189, 248, 0.52);
  color: #e0f2fe;
  font-size: 10.5px;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(14, 165, 233, 0.28);
  animation: clone-bob 1.2s ease-in-out infinite;
}
.hakimi-clone-pill:nth-child(2) { border-color: rgba(168, 85, 247, 0.58); color: #f3e8ff; animation-delay: 0.25s; }
.hakimi-clone-pill:nth-child(3) { border-color: rgba(250, 204, 21, 0.58); color: #fef9c3; animation-delay: 0.50s; }
@keyframes clone-bob {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50%      { transform: translate3d(0, -4px, 0); }
}
.hakimi-spark {
  position: absolute;
  left: 50%;
  top: 42%;
  font-size: 13px;
  line-height: 1;
  font-weight: 700;
  opacity: 0;
  color: var(--gs-accent, #1a73e8);
  pointer-events: none;
  will-change: transform, opacity;
}
.hakimi-spark.s2 { color: #f59e0b; font-size: 12px; }
.hakimi-spark.s3 { color: #ec4899; font-size: 11px; }
.hakimi-spark.s4 { color: #10b981; font-size: 12px; }
#hakimi-muse-fx.celebrate .hakimi-spark.s1 { animation: hakimi-spark-1 1.05s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
#hakimi-muse-fx.celebrate .hakimi-spark.s2 { animation: hakimi-spark-2 1.15s cubic-bezier(0.2, 0.8, 0.2, 1) 0.08s forwards; }
#hakimi-muse-fx.celebrate .hakimi-spark.s3 { animation: hakimi-spark-3 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) 0.15s forwards; }
#hakimi-muse-fx.celebrate .hakimi-spark.s4 { animation: hakimi-spark-4 1.2s cubic-bezier(0.2, 0.8, 0.2, 1) 0.2s forwards; }
@keyframes hakimi-spark-1 {
  0%   { opacity: 0; transform: translate3d(-6px, 0, 0) scale(0.4) rotate(0deg); }
  22%  { opacity: 1; }
  100% { opacity: 0; transform: translate3d(-44px, -36px, 0) scale(1.15) rotate(-90deg); }
}
@keyframes hakimi-spark-2 {
  0%   { opacity: 0; transform: translate3d(6px, 0, 0) scale(0.4) rotate(0deg); }
  22%  { opacity: 1; }
  100% { opacity: 0; transform: translate3d(44px, -38px, 0) scale(1.15) rotate(110deg); }
}
@keyframes hakimi-spark-3 {
  0%   { opacity: 0; transform: translate3d(0, -4px, 0) scale(0.4) rotate(0deg); }
  25%  { opacity: 1; }
  100% { opacity: 0; transform: translate3d(-18px, -48px, 0) scale(1.1) rotate(140deg); }
}
@keyframes hakimi-spark-4 {
  0%   { opacity: 0; transform: translate3d(0, -4px, 0) scale(0.4) rotate(0deg); }
  25%  { opacity: 1; }
  100% { opacity: 0; transform: translate3d(24px, -46px, 0) scale(1.1) rotate(-130deg); }
}

.hakimi-pose-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  -webkit-user-drag: none;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
  backface-visibility: hidden;
}
.hakimi-pose-layer.active {
  opacity: 1;
  visibility: visible;
}

/* Dynamic Status + Live Speed Pill beside Desk Companion */
#hakimi-muse-pill {
  position: absolute;
  left: calc(100% - 6px);
  right: auto;
  bottom: 28px;
  display: none;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--gs-side-elev, #ffffff);
  border: 1px solid var(--gs-line, #e3e8ef);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.07);
  color: var(--gs-ink-2, #525866);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  max-width: 268px;
  pointer-events: auto;
  cursor: pointer;
  font-variant-numeric: tabular-nums;
  contain: layout style;
  animation: hakimi-pill-in 0.16s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
#hakimi-muse-pill.pill-left {
  left: auto;
  right: calc(100% - 6px);
}
html[data-agy-dark="1"] #hakimi-muse-pill {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.36);
}
#hakimi-muse-pill.show {
  display: inline-flex;
}
#hakimi-muse-pill .muse-pulse-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--gs-accent, #1a73e8);
  flex-shrink: 0;
  will-change: transform, opacity;
  animation: muse-dot-pulse 1.4s ease-in-out infinite;
}
#hakimi-muse-pill.is-done .muse-pulse-dot {
  background: #16a34a;
  animation: none;
}
#hakimi-muse-pill .muse-pill-txt {
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  max-width: 152px;
}
#hakimi-muse-pill .muse-pill-rate {
  flex-shrink: 0;
  font-weight: 600;
  font-size: 11px;
  color: var(--gs-accent, #1a73e8);
  padding-left: 5px;
  border-left: 1px solid var(--gs-line, #e3e8ef);
  display: none;
}
#hakimi-muse-pill .muse-pill-rate.has-rate {
  display: inline;
}
@keyframes muse-dot-pulse {
  0%, 100% { opacity: 1; transform: scale3d(1, 1, 1); }
  50% { opacity: 0.42; transform: scale3d(0.78, 0.78, 1); }
}
@keyframes hakimi-pill-in {
  from { opacity: 0; transform: translate3d(-4px, 0, 0) scale(0.96); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

/* Collapsed Mini Badge Mode (right-click toggle) */
#hakimi-muse-mini {
  display: none;
  align-items: center;
  gap: 5px;
  height: 24px;
  padding: 0 9px;
  margin-bottom: 5px;
  border-radius: 999px;
  background: var(--gs-side-elev, #ffffff);
  border: 1px solid var(--gs-line, #e3e8ef);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06);
  color: var(--gs-ink-2, #525866);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  pointer-events: auto;
}
#hakimi-muse-stage.collapsed #hakimi-muse-sprite,
#hakimi-muse-stage.collapsed #hakimi-muse-pill {
  display: none !important;
}
#hakimi-muse-stage.collapsed #hakimi-muse-mini {
  display: inline-flex;
}

/* Speech Bubble above Desk Companion */
#hakimi-say {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 42;
  width: max-content;
  max-width: 240px;
  padding: 5px 11px;
  border-radius: 12px;
  background: var(--gs-side-elev, #ffffff);
  border: 1px solid var(--gs-line, #e3e8ef);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.10);
  color: var(--gs-ink, #1f1f1f);
  font-size: 12px;
  line-height: 1.45;
  pointer-events: none;
  contain: layout style;
  will-change: transform, opacity;
  animation: hakimi-say-pop 0.16s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
#hakimi-say::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -5px;
  margin-left: -4.5px;
  width: 8px;
  height: 8px;
  background: inherit;
  border-right: 1px solid var(--gs-line, #e3e8ef);
  border-bottom: 1px solid var(--gs-line, #e3e8ef);
  transform: rotate(45deg);
}
@keyframes hakimi-say-pop {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* Hakimi Alert Aura Pulse & Clickable Alert Bubble & Floating Savings Badge */
#hakimi-muse-sprite[data-alert="1"] #hakimi-muse-aura {
  background: radial-gradient(ellipse at center, rgba(239, 68, 68, 0.48) 0%, rgba(245, 158, 11, 0.28) 52%, transparent 76%);
  opacity: 1;
  animation: hakimi-alert-pulse 1.15s cubic-bezier(0.4, 0, 0.2, 1) infinite;
}
@keyframes hakimi-alert-pulse {
  0%, 100% { opacity: 0.72; transform: translate3d(0, 0, 0) scale(1.04); }
  50%      { opacity: 1; transform: translate3d(0, 0, 0) scale(1.22); }
}
html.agy-page-hidden #hakimi-muse-sprite[data-alert="1"] #hakimi-muse-aura {
  animation-play-state: paused !important;
}
@media (prefers-reduced-motion: reduce) {
  #hakimi-muse-sprite[data-alert="1"] #hakimi-muse-aura { animation: none !important; }
}
#hakimi-say[data-alert="1"] {
  pointer-events: auto;
  cursor: pointer;
  border-color: rgba(239, 68, 68, 0.55);
  box-shadow: 0 8px 22px rgba(220, 38, 38, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08);
  padding: 6px 12px;
  max-width: 268px;
}
html[data-agy-dark="1"] #hakimi-say[data-alert="1"] {
  border-color: rgba(248, 113, 113, 0.52);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.46);
}
#hakimi-say[data-alert="1"] .hakimi-say-cta {
  display: block;
  margin-top: 2px;
  font-size: 10.5px;
  font-weight: 700;
  color: #dc2626;
}
html[data-agy-dark="1"] #hakimi-say[data-alert="1"] .hakimi-say-cta {
  color: #fca5a5;
}
.hakimi-savings-float {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 45;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.94);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: -0.01em;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 4px 12px rgba(5, 150, 105, 0.30);
  contain: layout style;
  will-change: transform, opacity;
  animation: hakimi-savings-rise 1.65s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
}
@keyframes hakimi-savings-rise {
  0%   { opacity: 0; transform: translate3d(-50%, 6px, 0) scale(0.88); }
  18%  { opacity: 1; transform: translate3d(-50%, -8px, 0) scale(1); }
  75%  { opacity: 1; transform: translate3d(-50%, -34px, 0) scale(1); }
  100% { opacity: 0; transform: translate3d(-50%, -50px, 0) scale(0.96); }
}

/* --- Bottom Bar Control Center Minimal Status Pill --- */
#agy-cc-status-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 8px;
  margin-right: 4px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--gs-ink-2, #5f6368);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  user-select: none;
  flex-shrink: 0;
  white-space: nowrap;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.14s ease;
}
#agy-cc-status-btn:active {
  transform: scale(0.96);
}
#agy-cc-status-btn:hover {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.08));
  color: var(--gs-ink, #1f1f1f);
  border-color: var(--gs-line, rgba(128, 138, 155, 0.22));
}
#agy-cc-status-btn.open {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.14));
  color: var(--gs-accent, #1a73e8);
  border-color: var(--gs-accent, rgba(26, 115, 232, 0.55));
  box-shadow: 0 0 0 1px var(--gs-accent-soft, rgba(26, 115, 232, 0.22)), 0 2px 8px var(--gs-accent-soft, rgba(26, 115, 232, 0.18));
}
html[data-agy-theme="codex"][data-agy-dark="1"] #agy-cc-status-btn.open,
html[data-agy-theme="off"][data-agy-dark="1"] #agy-cc-status-btn.open {
  background: rgba(255, 255, 255, 0.14);
  color: #f3f3f6;
  border-color: rgba(243, 243, 246, 0.55);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16), 0 2px 8px rgba(0, 0, 0, 0.28);
}
#agy-cc-status-btn .agy-cc-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10b981;
  flex-shrink: 0;
}
#agy-cc-status-btn .agy-cc-dot[data-grade="fair"] { background: #3b82f6; }
#agy-cc-status-btn .agy-cc-dot[data-grade="warn"] { background: #f59e0b; }
#agy-cc-status-btn .agy-cc-dot[data-grade="danger"] { background: #ef4444; }
#agy-cc-status-btn .agy-cc-sep {
  opacity: 0.55;
}
#agy-cc-status-btn .agy-cc-eco-pill,
#agy-cc-status-btn .agy-cc-diet-pill {
  display: inline-flex;
  align-items: center;
  padding: 1.5px 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.15;
  white-space: nowrap;
  word-break: keep-all;
  flex-shrink: 0;
}
#agy-cc-status-btn .agy-cc-cache,
#agy-cc-status-btn .agy-cc-quota {
  white-space: nowrap;
  word-break: keep-all;
  flex-shrink: 0;
}
#agy-cc-status-btn .agy-cc-eco-pill {
  background: rgba(16, 185, 129, 0.14);
  color: #059669;
}
html[data-agy-dark="1"] #agy-cc-status-btn .agy-cc-eco-pill {
  color: #6ee7b7;
}
#agy-cc-status-btn .agy-cc-diet-pill {
  background: rgba(245, 158, 11, 0.16);
  color: #b45309;
}
html[data-agy-dark="1"] #agy-cc-status-btn .agy-cc-diet-pill {
  color: #fcd34d;
}
#agy-cc-status-btn .is-hidden {
  display: none;
}

/* Auto-Eco Thinking Indicator inside Model Popover */
#agy-eco-slider-bar {
  margin-top: 6px;
  padding: 5px 9px;
  border-radius: 8px;
  background: rgba(16, 185, 129, 0.11);
  border: 1px solid rgba(16, 185, 129, 0.28);
  color: #047857;
  font-size: 11px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
html[data-agy-dark="1"] #agy-eco-slider-bar {
  background: rgba(16, 185, 129, 0.15);
  color: #6ee7b7;
}
#agy-eco-slider-bar button {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 10.5px;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
  padding: 0;
}
/* Prevent vertical text squishing & duplicate eco pill when sidebar/drawer narrows composer */
.surface-composer .agy-composer-model-btn {
  white-space: nowrap;
  word-break: keep-all;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.surface-composer[data-agy-bar-density="compact"] .agy-composer-model-btn {
  max-width: 156px;
}
.surface-composer[data-agy-bar-density="compact"] #agy-codex-ctx-btn {
  gap: 6px;
  padding: 0 6px;
  margin-left: 2px;
  margin-right: 2px;
}
.surface-composer[data-agy-bar-density="compact"] #agy-cc-status-btn {
  gap: 4px;
  padding: 0 6px;
  margin-right: 2px;
}
.surface-composer[data-agy-bar-density="compact"] #agy-cc-status-btn .agy-cc-sep,
.surface-composer[data-agy-bar-density="compact"] #agy-cc-status-btn .agy-cc-quota {
  display: none;
}

.surface-composer[data-agy-bar-density="tight"] .agy-composer-model-btn {
  max-width: 118px;
}
.surface-composer[data-agy-bar-density="tight"] #agy-codex-ctx-btn {
  gap: 5px;
  padding: 0 5px;
  margin-left: 2px;
  margin-right: 2px;
  font-size: 11px;
}
.surface-composer[data-agy-bar-density="tight"] #agy-codex-ctx-btn .agy-qwk-item {
  display: none;
}
.surface-composer[data-agy-bar-density="tight"] #agy-cc-status-btn {
  gap: 3.5px;
  padding: 0 5px;
  margin-right: 2px;
  font-size: 11px;
}
.surface-composer[data-agy-bar-density="tight"] #agy-cc-status-btn .agy-cc-sep,
.surface-composer[data-agy-bar-density="tight"] #agy-cc-status-btn .agy-cc-quota,
.surface-composer[data-agy-bar-density="tight"] #agy-cc-status-btn .agy-cc-cache-lbl {
  display: none;
}
.surface-composer[data-agy-bar-density="tight"] #agy-cc-status-btn .agy-cc-eco-pill,
.surface-composer[data-agy-bar-density="tight"] #agy-cc-status-btn .agy-cc-diet-pill {
  padding: 1px 4px;
  font-size: 9.5px;
}

.surface-composer[data-agy-bar-density="micro"] .agy-composer-model-btn {
  max-width: 88px;
}
.surface-composer[data-agy-bar-density="micro"] #agy-codex-ctx-btn {
  gap: 4px;
  padding: 0 4px;
  margin-left: 1px;
  margin-right: 1px;
  font-size: 10.5px;
}
.surface-composer[data-agy-bar-density="micro"] #agy-codex-ctx-btn .agy-q5h-item,
.surface-composer[data-agy-bar-density="micro"] #agy-codex-ctx-btn .agy-qwk-item {
  display: none;
}
.surface-composer[data-agy-bar-density="micro"] #agy-cc-status-btn {
  gap: 3px;
  padding: 0 4px;
  margin-right: 1px;
  font-size: 10.5px;
}
.surface-composer[data-agy-bar-density="micro"] #agy-cc-status-btn .agy-cc-sep,
.surface-composer[data-agy-bar-density="micro"] #agy-cc-status-btn .agy-cc-quota,
.surface-composer[data-agy-bar-density="micro"] #agy-cc-status-btn .agy-cc-cache-lbl,
.surface-composer[data-agy-bar-density="micro"] #agy-cc-status-btn .agy-cc-eco-pill,
.surface-composer[data-agy-bar-density="micro"] #agy-cc-status-btn .agy-cc-diet-pill {
  display: none;
}

/* --- Bottom Bar Tri-Metric Telemetry Strip (Context / 5h Quota / Weekly Quota) --- */
#agy-codex-ctx-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  height: 26px;
  padding: 0 8px;
  margin-left: 4px;
  margin-right: 4px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--gs-ink-2, #5f6368);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  user-select: none;
  flex-shrink: 0;
  white-space: nowrap;
  word-break: keep-all;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.14s ease;
}
#agy-codex-ctx-btn:active {
  transform: scale(0.96);
}
#agy-codex-ctx-btn:hover {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.08));
  color: var(--gs-ink, #1f1f1f);
  border-color: var(--gs-line, rgba(128, 138, 155, 0.22));
}
#agy-codex-ctx-btn.drawer-open {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.14));
  color: var(--gs-accent, #1a73e8);
  border-color: var(--gs-accent, rgba(26, 115, 232, 0.55));
  box-shadow: 0 0 0 1px var(--gs-accent-soft, rgba(26, 115, 232, 0.22)), 0 2px 8px var(--gs-accent-soft, rgba(26, 115, 232, 0.18));
}
html[data-agy-theme="codex"][data-agy-dark="1"] #agy-codex-ctx-btn.drawer-open,
html[data-agy-theme="off"][data-agy-dark="1"] #agy-codex-ctx-btn.drawer-open {
  background: rgba(255, 255, 255, 0.14);
  color: #f3f3f6;
  border-color: rgba(243, 243, 246, 0.55);
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16), 0 2px 8px rgba(0, 0, 0, 0.28);
}
#agy-codex-ctx-btn .agy-tm-metric {
  display: inline-flex;
  align-items: center;
  gap: 3.5px;
  white-space: nowrap;
}
#agy-codex-ctx-btn .agy-tm-metric.is-hidden {
  display: none;
}
#agy-codex-ctx-btn .agy-tm-ico {
  width: 13px;
  height: 13px;
  flex-shrink: 0;
  opacity: 0.78;
}
#agy-codex-ctx-btn .agy-tm-val {
  letter-spacing: -0.01em;
}
#agy-codex-ctx-btn .agy-tm-metric[data-level="warn"] {
  color: #b45309;
}
#agy-codex-ctx-btn .agy-tm-metric[data-level="warn"] .agy-tm-ico {
  opacity: 0.95;
}
html[data-agy-dark="1"] #agy-codex-ctx-btn .agy-tm-metric[data-level="warn"] {
  color: #fbbf24;
}
#agy-codex-ctx-btn .agy-tm-metric[data-level="danger"] {
  color: #cf2647;
  font-weight: 600;
}
#agy-codex-ctx-btn .agy-tm-metric[data-level="danger"] .agy-tm-ico {
  opacity: 1;
}
html[data-agy-dark="1"] #agy-codex-ctx-btn .agy-tm-metric[data-level="danger"] {
  color: #fb7185;
}

/* Codex Hover Popover Card (Frosted Glass Polish) */
#agy-codex-ctx-popover {
  position: fixed;
  z-index: 999992;
  width: 288px;
  padding: 12px 13px 10px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.90);
  backdrop-filter: blur(18px) saturate(165%);
  -webkit-backdrop-filter: blur(18px) saturate(165%);
  border: 1px solid rgba(255, 255, 255, 0.78);
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14), 0 2px 6px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.90);
  color: var(--gs-ink, #1f1f1f);
  font-size: 12px;
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
  display: none;
  pointer-events: auto;
  contain: layout style;
  animation: codex-pop-in 0.13s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
html[data-agy-dark="1"] #agy-codex-ctx-popover {
  background: rgba(26, 28, 36, 0.88);
  border-color: rgba(255, 255, 255, 0.13);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.09);
}
#agy-codex-ctx-popover.open {
  display: block;
}
#agy-codex-ctx-popover .cpop-head {
  padding-right: 44px;
}
#agy-codex-ctx-popover .pulse-close {
  position: absolute;
  top: 7px;
  right: 8px;
}
@keyframes codex-pop-in {
  from { opacity: 0; transform: translate3d(0, 4px, 0) scale(0.985); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

.cpop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.cpop-title {
  font-weight: 600;
  font-size: 12px;
  color: var(--gs-ink, #1f1f1f);
}
.cpop-badge {
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 99px;
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.09));
  color: var(--gs-accent, #1a73e8);
  font-weight: 500;
}
.cpop-main {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 7px;
}
.cpop-big {
  font-size: 16.5px;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.cpop-big small {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--gs-ink-3, #80868b);
}
.cpop-rem {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--gs-accent, #1a73e8);
}
.cpop-bar {
  height: 6px;
  border-radius: 99px;
  background: rgba(128, 138, 155, 0.16);
  overflow: hidden;
  display: flex;
  gap: 1px;
  margin-bottom: 8px;
}
.cpop-sub {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--gs-ink-2, #5f6368);
}
.cpop-alert {
  margin-top: 8px;
  padding: 6px 8px;
  border-radius: 8px;
  font-size: 11px;
  line-height: 1.4;
  background: rgba(217, 119, 6, 0.10);
  border: 1px solid rgba(217, 119, 6, 0.28);
  color: #b45309;
}
html[data-agy-dark="1"] .cpop-alert {
  background: rgba(251, 191, 36, 0.12);
  border-color: rgba(251, 191, 36, 0.30);
  color: #fbbf24;
}
.cpop-div {
  height: 1px;
  background: var(--gs-line-soft, #eef2f7);
  margin: 9px 0;
}
.cpop-quota-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11.5px;
  margin-bottom: 4px;
}
.cpop-foot-btn {
  margin-top: 8px;
  width: 100%;
  padding: 5.5px 9px;
  border-radius: 8px;
  border: 1px solid var(--gs-line, #e3e8ef);
  background: var(--gs-bg, #fbfdff);
  color: var(--gs-ink-2, #5f6368);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: border-color 0.12s ease, color 0.12s ease, background-color 0.12s ease;
}
.cpop-foot-btn:hover {
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
}

/* --- Docked Side Pane Drawer for Gemini Pulse (Quiet-Luxury Glass + Pinpoint Comet Edge) --- */
#agy-pulse-drawer {
  position: fixed;
  top: 35px;
  right: 0;
  bottom: 0;
  width: 392px;
  max-width: calc(100vw - 16px);
  z-index: 999991;
  background: rgba(252, 252, 254, 0.88);
  backdrop-filter: blur(32px) saturate(150%);
  -webkit-backdrop-filter: blur(32px) saturate(150%);
  border-left: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow: -16px 0 44px rgba(15, 23, 42, 0.10), inset 1px 0 0 rgba(255, 255, 255, 0.86);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  contain: layout style;
  will-change: transform, opacity;
  transform-origin: right center;
  transform: translate3d(104%, 0, 0) scale(0.988);
  opacity: 0;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.20s ease, visibility 0.24s step-end;
  visibility: hidden;
  pointer-events: none;
}
#agy-pulse-drawer::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1.5px;
  pointer-events: none;
  z-index: 7;
  background: linear-gradient(90deg, transparent 0%, rgba(225, 29, 72, 0.48) 28%, rgba(147, 51, 234, 0.62) 56%, rgba(56, 189, 248, 0.78) 84%, transparent 100%);
}
html[data-agy-theme="claude"]:not([data-agy-dark="1"]) #agy-pulse-drawer {
  background: rgba(251, 248, 242, 0.90);
  border-left-color: rgba(96, 74, 52, 0.12);
}
html[data-agy-dark="1"] #agy-pulse-drawer {
  background: rgba(17, 18, 22, 0.88);
  border-left: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: -18px 0 52px rgba(0, 0, 0, 0.56), inset 1px 0 0 rgba(255, 255, 255, 0.05);
}
html[data-agy-theme="claude"][data-agy-dark="1"] #agy-pulse-drawer {
  background: rgba(26, 24, 22, 0.90);
  border-left-color: rgba(240, 226, 208, 0.10);
}
#agy-pulse-drawer.open {
  transform: translate3d(0, 0, 0) scale(1);
  opacity: 1;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.20s ease, visibility 0s step-start;
  visibility: visible;
  pointer-events: auto;
}
.pulse-switch-sheen {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  pointer-events: none;
  z-index: 6;
  overflow: hidden;
  opacity: 0;
}
.pulse-switch-sheen::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 55%;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, transparent 0%, var(--gs-accent, #1a73e8) 45%, #38bdf8 70%, transparent 100%);
  transform: translate3d(-110%, 0, 0);
}
.pulse-switch-sheen.is-sweeping {
  opacity: 1;
}
.pulse-switch-sheen.is-sweeping::after {
  animation: agy-cc-sheen-sweep 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.pulse-drawer-head {
  height: 44px;
  flex: 0 0 44px;
  padding: 0 14px 0 16px;
  border-bottom: 1px solid rgba(15, 23, 42, 0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.015em;
  color: var(--gs-ink, #18181b);
}
html[data-agy-dark="1"] .pulse-drawer-head {
  border-bottom-color: rgba(255, 255, 255, 0.06);
  color: #f4f4f5;
}
.pulse-drawer-title {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pulse-drawer-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.pulse-switch-btn {
  -webkit-app-region: no-drag;
  flex: none;
  height: 26px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid rgba(15, 23, 42, 0.10);
  background: rgba(15, 23, 42, 0.04);
  color: var(--gs-ink, #18181b);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.12s cubic-bezier(0.22, 1, 0.36, 1);
}
.pulse-switch-btn:hover, .pulse-switch-btn:focus-visible {
  border-color: rgba(147, 51, 234, 0.36);
  background: rgba(147, 51, 234, 0.06);
}
.pulse-switch-btn:active {
  transform: scale(0.96);
}
html[data-agy-dark="1"] .pulse-switch-btn,
html[data-agy-theme="codex"][data-agy-dark="1"] .pulse-switch-btn,
html[data-agy-theme="off"][data-agy-dark="1"] .pulse-switch-btn {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.10);
  color: #e4e4e7;
}
html[data-agy-dark="1"] .pulse-switch-btn:hover {
  background: rgba(255, 255, 255, 0.10);
  border-color: rgba(56, 189, 248, 0.38);
  color: #f8fafc;
}
.pulse-close {
  -webkit-app-region: no-drag;
  flex: none;
  min-width: 40px;
  height: 26px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--gs-line, #d2d8e0);
  background: var(--gs-bg, #fff);
  color: var(--gs-ink, #20242a);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11.5px;
  font-weight: 600;
  transition: background-color 0.12s ease, color 0.12s ease, transform 0.12s cubic-bezier(0.22, 1, 0.36, 1);
}
.pulse-close:active {
  transform: scale(0.96);
}
.pulse-close:hover, .pulse-close:focus-visible {
  background: rgba(234, 67, 53, 0.10);
  color: #dc2626;
}
#agy-pulse-iframe {
  flex: 1;
  width: 100%;
  border: none;
  background: transparent;
}

/* Topbar Theme Switcher Pill + Quick Picker Menu */
#agy-inline-theme-btn {
  -webkit-app-region: no-drag;
  font-size: 11.5px;
  line-height: 1.2;
  height: 22px;
  opacity: 0.90;
  white-space: nowrap;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: 6px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid rgba(128, 128, 128, 0.20);
  background: rgba(128, 128, 128, 0.08);
  color: inherit;
  cursor: pointer;
  user-select: none;
  pointer-events: auto;
  transition: opacity 0.11s ease, background-color 0.11s ease;
}
#agy-inline-theme-btn:hover {
  opacity: 1;
  background: rgba(128, 128, 128, 0.16);
}
#agy-inline-theme-btn .agy-tb-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}
#agy-inline-theme-btn .agy-tb-caret {
  font-size: 9px;
  opacity: 0.65;
  margin-left: 1px;
  padding: 0 2px;
  border-radius: 4px;
}
#agy-inline-theme-btn .agy-tb-caret:hover {
  opacity: 1;
  background: rgba(128, 128, 128, 0.22);
}
#agy-theme-menu {
  position: fixed;
  z-index: 999998;
  width: 248px;
  max-height: calc(100vh - 54px);
  overflow-y: auto;
  padding: 7px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(22px) saturate(175%);
  -webkit-backdrop-filter: blur(22px) saturate(175%);
  border: 1px solid var(--gs-line, #e3e8ef);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  gap: 3px;
  contain: layout style;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform-origin: top right;
  transform: translate3d(0, -8px, 0) scale3d(0.96, 0.96, 1);
  transition: opacity 0.20s cubic-bezier(0.16, 1, 0.3, 1), transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.20s step-end;
}
html[data-agy-dark="1"] #agy-theme-menu {
  background: rgba(22, 24, 33, 0.92);
  border-color: rgba(255, 255, 255, 0.14);
  box-shadow: 0 16px 42px rgba(0, 0, 0, 0.56);
}
#agy-theme-menu.open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translate3d(0, 0, 0) scale3d(1, 1, 1);
  transition: opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.26s cubic-bezier(0.16, 1, 0.3, 1), visibility 0s step-start;
}
.agy-tm-sec {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--gs-ink-3, #64748b);
  padding: 4px 7px 2px;
  letter-spacing: 0.03em;
}
.agy-tm-sep {
  height: 1px;
  margin: 4px 2px;
  background: var(--gs-line-soft, rgba(128, 138, 155, 0.18));
}
.agy-wp-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px;
  padding: 2px 3px 4px;
}
.agy-wp-card {
  position: relative;
  height: 52px;
  border-radius: 9px;
  border: 1.5px solid rgba(128, 138, 155, 0.24);
  background-size: cover;
  background-position: center;
  cursor: pointer;
  overflow: hidden;
  padding: 0;
  transition: transform 0.11s ease, border-color 0.11s ease, box-shadow 0.11s ease;
}
.agy-wp-card:hover { transform: translate3d(0, -1px, 0); border-color: var(--gs-accent, #1a73e8); }
.agy-wp-card.active {
  border-color: #cf2647;
  box-shadow: 0 0 0 2px rgba(207, 38, 71, 0.28);
}
html[data-agy-dark="1"] .agy-wp-card.active {
  border-color: #fb7185;
  box-shadow: 0 0 0 2px rgba(251, 113, 133, 0.32);
}
.agy-wp-card-lbl {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 2px 6px;
  font-size: 10px;
  font-weight: 600;
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.65);
  background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.62) 100%);
  text-align: left;
}
.agy-wp-row {
  display: flex;
  gap: 5px;
  padding: 2px 3px;
}
#agy-theme-menu.drag-over {
  border-color: #cf2647 !important;
  box-shadow: 0 0 0 2px rgba(207, 38, 71, 0.34), 0 16px 42px rgba(0, 0, 0, 0.45) !important;
}
#agy-wp-custom-card {
  display: none;
  align-items: center;
  gap: 7px;
  margin: 2px 3px 3px;
  padding: 4px 7px 4px 5px;
  border-radius: 9px;
  border: 1.5px solid var(--gs-line, rgba(128, 138, 155, 0.26));
  background: var(--gs-side-hover, rgba(128, 138, 155, 0.08));
  color: var(--gs-ink, #1f1f1f);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.12s ease, box-shadow 0.12s ease;
}
#agy-wp-custom-card:hover {
  border-color: var(--gs-accent, #1a73e8);
}
#agy-wp-custom-card.active {
  border-color: #cf2647;
  box-shadow: 0 0 0 2px rgba(207, 38, 71, 0.24);
}
html[data-agy-dark="1"] #agy-wp-custom-card.active {
  border-color: #fb7185;
  box-shadow: 0 0 0 2px rgba(251, 113, 133, 0.28);
}
.agy-wp-custom-thumb {
  width: 34px;
  height: 22px;
  border-radius: 5px;
  background-size: cover;
  background-position: center;
  flex-shrink: 0;
  border: 1px solid rgba(128, 138, 155, 0.28);
}
.agy-wp-custom-meta {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.agy-wp-custom-tag {
  font-size: 10px;
  font-weight: 500;
  opacity: 0.68;
}
.agy-wp-pill {
  flex: 1;
  border: 1px solid var(--gs-line, rgba(128, 138, 155, 0.26));
  background: transparent;
  color: var(--gs-ink-2, #525d6d);
  border-radius: 8px;
  padding: 4px 6px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  text-align: center;
  transition: border-color 0.11s ease, background-color 0.11s ease, color 0.11s ease;
}
.agy-wp-pill:hover, .agy-wp-pill.active {
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.10));
}
.agy-wp-alpha-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 6px 2px;
  font-size: 11px;
  color: var(--gs-ink-2, #525d6d);
}
.agy-wp-alpha-row input[type="range"] {
  flex: 1;
  height: 4px;
  accent-color: var(--gs-accent, #1a73e8);
  cursor: pointer;
}
.agy-ambient-row,
.agy-wuhun-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 6px;
  border-radius: 7px;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--gs-ink, #1f1f1f);
  cursor: pointer;
  user-select: none;
}
.agy-ambient-row:hover,
.agy-wuhun-row:hover {
  background: var(--gs-side-hover, rgba(0, 0, 0, 0.05));
}
.agy-wuhun-switch {
  position: relative;
  box-sizing: border-box;
  width: 36px;
  height: 20px;
  border-radius: 999px;
  border: none;
  padding: 0;
  background: rgba(15, 23, 42, 0.14);
  box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.08);
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.26s cubic-bezier(0.22, 1, 0.36, 1), background 0.26s ease, box-shadow 0.26s ease;
}
html[data-agy-dark="1"] .agy-wuhun-switch {
  background: rgba(255, 255, 255, 0.16);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.32);
}
.agy-wuhun-switch::after {
  content: "";
  position: absolute;
  left: 2px;
  top: 2px;
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.24), 0 0 0 0.5px rgba(15, 23, 42, 0.04);
  transform: translate3d(0, 0, 0);
  transition: transform 0.34s cubic-bezier(0.34, 1.38, 0.50, 1), width 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform, width;
}
.agy-wuhun-switch:active::after {
  width: 20px;
}
.agy-wuhun-switch.on {
  background: linear-gradient(135deg, #cf2647, #8b5cf6 60%, #38bdf8);
  box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.14);
}
.agy-wuhun-switch.on::after {
  transform: translate3d(16px, 0, 0);
}
.agy-wuhun-switch.on:active::after {
  transform: translate3d(12px, 0, 0);
}
.agy-wuhun-trigger {
  margin-top: 2px;
  border: 1px solid rgba(207, 38, 71, 0.34);
  background: linear-gradient(135deg, rgba(207, 38, 71, 0.12), rgba(147, 51, 234, 0.12));
  color: #cf2647;
  border-radius: 8px;
  padding: 6px 9px;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
html[data-agy-dark="1"] .agy-wuhun-trigger {
  color: #fda4af;
  border-color: rgba(251, 113, 133, 0.36);
}
.agy-wuhun-trigger:hover {
  filter: brightness(1.08);
}
.agy-tm-item {
  border: none;
  background: transparent;
  color: var(--gs-ink, #1f1f1f);
  font-size: 12px;
  font-weight: 500;
  padding: 6px 9px;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: pointer;
  text-align: left;
}
.agy-tm-item:hover {
  background: var(--gs-side-hover, rgba(0, 0, 0, 0.05));
}
.agy-tm-item.active {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.10));
  font-weight: 600;
}
.agy-tm-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.agy-tm-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.agy-tm-check {
  font-size: 11px;
  opacity: 0;
  color: var(--gs-accent, #1a73e8);
}
.agy-tm-item.active .agy-tm-check {
  opacity: 1;
}

/* Quiet-Luxury Comet-Trail Sidebar Update Card (hidden unless a newer release is live) */
#agy-kit-update-wrap {
  display: none;
  padding: 6px 8px 6px;
  flex-shrink: 0;
  contain: layout style;
}
#agy-kit-update-wrap.visible {
  display: block;
}
@keyframes agy-upd-dot-pulse {
  0%, 100% { transform: scale3d(1, 1, 1); opacity: 0.92; }
  50% { transform: scale3d(1.38, 1.38, 1); opacity: 0.48; }
}
@keyframes agy-upd-shimmer {
  0% { transform: translate3d(-100%, 0, 0); }
  100% { transform: translate3d(220%, 0, 0); }
}
#agy-kit-update-btn {
  position: relative;
  overflow: hidden;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 10px 8px;
  border-radius: 12px;
  border: 1px solid rgba(15, 23, 42, 0.08);
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(22px) saturate(165%);
  -webkit-backdrop-filter: blur(22px) saturate(165%);
  box-shadow: 0 8px 24px -14px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.92);
  color: #0f172a;
  text-align: left;
  cursor: pointer;
  user-select: none;
  transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
}
html[data-agy-dark="1"] #agy-kit-update-btn {
  border-color: rgba(255, 255, 255, 0.10);
  background: rgba(18, 22, 34, 0.80);
  box-shadow: 0 10px 28px -16px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  color: #f1f5f9;
}
#agy-kit-update-btn::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1.5px;
  background: linear-gradient(90deg, rgba(225, 29, 72, 0.18) 0%, #e11d48 28%, #8b5cf6 64%, #38bdf8 92%, rgba(56, 189, 248, 0.18) 100%);
  pointer-events: none;
}
#agy-kit-update-btn:hover {
  transform: translate3d(0, -1px, 0);
  border-color: rgba(139, 92, 246, 0.34);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 12px 28px -14px rgba(139, 92, 246, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.96);
}
html[data-agy-dark="1"] #agy-kit-update-btn:hover {
  border-color: rgba(167, 139, 250, 0.42);
  background: rgba(24, 29, 44, 0.92);
  box-shadow: 0 14px 32px -16px rgba(56, 189, 248, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.12);
}
#agy-kit-update-btn:active {
  transform: scale3d(0.985, 0.985, 1);
}
.agy-upd-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.agy-upd-icon {
  position: relative;
  width: 24px;
  height: 24px;
  border-radius: 8px;
  background: linear-gradient(135deg, rgba(225, 29, 72, 0.12), rgba(139, 92, 246, 0.14) 55%, rgba(56, 189, 248, 0.16));
  border: 1px solid rgba(139, 92, 246, 0.24);
  color: #7c3aed;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
html[data-agy-dark="1"] .agy-upd-icon {
  background: linear-gradient(135deg, rgba(244, 63, 94, 0.18), rgba(139, 92, 246, 0.22) 55%, rgba(56, 189, 248, 0.22));
  border-color: rgba(167, 139, 250, 0.34);
  color: #c4b5fd;
}
.agy-upd-dot {
  position: absolute;
  top: -2px;
  right: -2px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f43f5e, #38bdf8);
  box-shadow: 0 0 6px rgba(56, 189, 248, 0.65);
  animation: agy-upd-dot-pulse 2.2s ease-in-out infinite;
}
.agy-upd-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}
.agy-upd-top {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.agy-upd-label {
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.agy-upd-ver-chip {
  font-size: 9.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  padding: 1px 5px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.06);
  color: #475569;
  flex-shrink: 0;
}
html[data-agy-dark="1"] .agy-upd-ver-chip {
  background: rgba(255, 255, 255, 0.10);
  color: #cbd5e1;
}
.agy-upd-sub {
  font-size: 10px;
  color: #64748b;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
html[data-agy-dark="1"] .agy-upd-sub {
  color: #94a3b8;
}
.agy-upd-dismiss {
  border: none;
  background: transparent;
  color: #94a3b8;
  width: 18px;
  height: 18px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  flex-shrink: 0;
  opacity: 0.55;
  transition: opacity 0.14s ease, background-color 0.14s ease, color 0.14s ease;
}
.agy-upd-dismiss:hover {
  opacity: 1;
  background: rgba(15, 23, 42, 0.06);
  color: #0f172a;
}
html[data-agy-dark="1"] .agy-upd-dismiss:hover {
  background: rgba(255, 255, 255, 0.10);
  color: #f8fafc;
}

#agy-kit-update-pop {
  position: fixed;
  z-index: 999996;
  width: 318px;
  padding: 15px 16px 14px;
  border-radius: 16px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.90);
  backdrop-filter: blur(32px) saturate(165%);
  -webkit-backdrop-filter: blur(32px) saturate(165%);
  border: 1px solid rgba(15, 23, 42, 0.09);
  box-shadow: 0 22px 54px -20px rgba(15, 23, 42, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.95);
  color: #0f172a;
  font-size: 12px;
  line-height: 1.48;
  display: none;
  contain: layout style;
  animation: codex-pop-in 0.16s cubic-bezier(0.16, 1, 0.3, 1) both;
}
#agy-kit-update-pop::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1.5px;
  background: linear-gradient(90deg, rgba(225, 29, 72, 0.16) 0%, #e11d48 26%, #8b5cf6 62%, #38bdf8 92%, rgba(56, 189, 248, 0.16) 100%);
  pointer-events: none;
}
html[data-agy-dark="1"] #agy-kit-update-pop {
  background: rgba(15, 18, 28, 0.90);
  border-color: rgba(255, 255, 255, 0.11);
  box-shadow: 0 26px 64px -22px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  color: #f1f5f9;
}
#agy-kit-update-pop.open {
  display: block;
}
.agy-upop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.agy-upop-title-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
}
.agy-upop-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: linear-gradient(135deg, #f43f5e, #8b5cf6 52%, #38bdf8);
  box-shadow: 0 0 8px rgba(139, 92, 246, 0.45);
}
.agy-upop-title {
  font-weight: 650;
  font-size: 13px;
  letter-spacing: -0.01em;
}
.agy-upop-ver {
  font-size: 10.5px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.055);
  border: 1px solid rgba(15, 23, 42, 0.06);
  color: #334155;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
html[data-agy-dark="1"] .agy-upop-ver {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.08);
  color: #e2e8f0;
}
.agy-upop-notes {
  max-height: 132px;
  overflow-y: auto;
  padding: 9px 11px;
  border-radius: 11px;
  background: rgba(15, 23, 42, 0.032);
  border: 1px solid rgba(15, 23, 42, 0.05);
  font-size: 11.5px;
  color: #475569;
  white-space: pre-wrap;
  margin-bottom: 10px;
}
html[data-agy-dark="1"] .agy-upop-notes {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.06);
  color: #cbd5e1;
}
.agy-upop-auto-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 11px;
  padding: 0 2px;
  font-size: 11px;
  color: #64748b;
}
html[data-agy-dark="1"] .agy-upop-auto-row {
  color: #94a3b8;
}
.agy-upop-actions {
  display: flex;
  gap: 7px;
}
.agy-upop-primary {
  position: relative;
  overflow: hidden;
  flex: 1;
  height: 33px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid rgba(15, 23, 42, 0.90);
  background: #0f172a;
  color: #f8fafc;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.14s ease, border-color 0.18s ease, box-shadow 0.18s ease, opacity 0.14s ease;
}
html[data-agy-dark="1"] .agy-upop-primary {
  border-color: rgba(255, 255, 255, 0.90);
  background: #f8fafc;
  color: #0f172a;
}
.agy-upop-primary:hover:not(:disabled) {
  transform: translate3d(0, -1px, 0);
  border-color: #8b5cf6;
  box-shadow: 0 6px 18px -6px rgba(139, 92, 246, 0.42);
}
.agy-upop-primary:disabled {
  opacity: 0.65;
  cursor: wait;
}
.agy-upop-sec {
  height: 33px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid rgba(15, 23, 42, 0.10);
  background: transparent;
  color: #475569;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
}
html[data-agy-dark="1"] .agy-upop-sec {
  border-color: rgba(255, 255, 255, 0.12);
  color: #cbd5e1;
}
.agy-upop-sec:hover {
  border-color: rgba(139, 92, 246, 0.40);
  color: #0f172a;
  background: rgba(15, 23, 42, 0.03);
}
html[data-agy-dark="1"] .agy-upop-sec:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.06);
}
.agy-upop-status {
  margin-top: 9px;
  font-size: 11px;
  color: #64748b;
}
html[data-agy-dark="1"] .agy-upop-status {
  color: #94a3b8;
}
.agy-upop-bar {
  position: relative;
  height: 3px;
  margin-top: 6px;
  border-radius: 99px;
  background: rgba(139, 92, 246, 0.16);
  overflow: hidden;
  display: none;
}
.agy-upop-bar.active {
  display: block;
}
.agy-upop-bar::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 45%;
  height: 100%;
  border-radius: 99px;
  background: linear-gradient(90deg, #e11d48, #8b5cf6, #38bdf8);
  animation: agy-upd-shimmer 1.15s ease-in-out infinite;
}

/* --- Inline Hover/Selection Contextual Side-Reply Dialog (120fps GPU-Composited) --- */
#agy-inline-ask-trigger {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 43;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid var(--gs-line, #dde5f0);
  background: var(--gs-side-elev, #ffffff);
  color: var(--gs-ink-2, #525d6d);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.04);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  contain: layout style;
  will-change: transform, opacity;
  transform: translate3d(-9999px, -9999px, 0);
  transition: opacity 0.12s ease, border-color 0.12s ease, color 0.12s ease, background-color 0.12s ease, visibility 0.12s step-end;
}
html[data-agy-dark="1"] #agy-inline-ask-trigger {
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.42);
}
#agy-inline-ask-trigger.visible {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transition: opacity 0.12s ease, border-color 0.12s ease, color 0.12s ease, background-color 0.12s ease, visibility 0s step-start;
}
#agy-inline-ask-trigger:hover,
#agy-inline-ask-trigger[data-mode="selection"] {
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
  background: var(--gs-side-elev, #ffffff);
}
#agy-inline-ask-trigger svg {
  width: 12.5px;
  height: 12.5px;
  flex-shrink: 0;
}

#agy-inline-ask-popover {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 44;
  width: 412px;
  max-width: calc(100vw - 24px);
  max-height: min(540px, calc(100vh - 76px));
  border-radius: 14px;
  border: 1px solid var(--gs-line, #dde5f0);
  background: var(--gs-side-elev, #ffffff);
  color: var(--gs-ink, #1b1f24);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08), 0 18px 44px rgba(15, 23, 42, 0.16);
  display: none;
  flex-direction: column;
  overflow: hidden;
  font-size: 12.5px;
  line-height: 1.5;
  contain: layout style;
  will-change: transform;
  transform: translate3d(-9999px, -9999px, 0);
}
html[data-agy-dark="1"] #agy-inline-ask-popover {
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.42), 0 22px 54px rgba(0, 0, 0, 0.58);
}
#agy-inline-ask-popover.open {
  display: flex;
  animation: agy-ia-pop-in 0.14s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
@keyframes agy-ia-pop-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

.agy-ia-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 11px 8px 13px;
  border-bottom: 1px solid var(--gs-line-soft, #eef2f7);
  background: var(--gs-bg-2, #f3f7fd);
  cursor: grab;
  user-select: none;
  flex-shrink: 0;
}
.agy-ia-head:active {
  cursor: grabbing;
}
.agy-ia-head-left {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
}
.agy-ia-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--gs-accent, #1a73e8);
  flex-shrink: 0;
}
.agy-ia-dot.busy {
  animation: muse-dot-pulse 1.2s ease-in-out infinite;
}
.agy-ia-badge {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--gs-ink, #1b1f24);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.agy-ia-model-chip {
  font-size: 10.5px;
  font-weight: 500;
  padding: 1px 7px;
  border-radius: 99px;
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.10));
  color: var(--gs-accent, #1a73e8);
  white-space: nowrap;
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  flex-shrink: 0;
}
.agy-ia-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
.agy-ia-icon-btn {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--gs-ink-2, #525d6d);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 13px;
  line-height: 1;
  transition: background-color 0.11s ease, color 0.11s ease, border-color 0.11s ease;
}
.agy-ia-icon-btn:hover {
  background: var(--gs-side-hover, rgba(0, 0, 0, 0.06));
  color: var(--gs-ink, #1b1f24);
}
.agy-ia-icon-btn.close-btn:hover {
  background: rgba(220, 38, 38, 0.10);
  color: #dc2626;
}

.agy-ia-quote {
  padding: 7px 12px;
  border-bottom: 1px solid var(--gs-line-soft, #eef2f7);
  background: var(--gs-bg, #fbfdff);
  flex-shrink: 0;
}
.agy-ia-quote-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 2px;
  font-size: 10.5px;
  color: var(--gs-ink-3, #64748b);
}
.agy-ia-quote-conv {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 210px;
}
.agy-ia-quote-text {
  font-size: 11.5px;
  line-height: 1.42;
  color: var(--gs-ink-2, #525d6d);
  padding-left: 8px;
  border-left: 2.5px solid var(--gs-accent, #1a73e8);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}

.agy-ia-body {
  flex: 1 1 auto;
  min-height: 112px;
  max-height: 310px;
  overflow-y: auto;
  padding: 11px 13px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  background: var(--gs-side-elev, #ffffff);
}
.agy-ia-empty {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 2px 0;
}
.agy-ia-empty-tip {
  font-size: 11.5px;
  color: var(--gs-ink-2, #525d6d);
  line-height: 1.48;
}
.agy-ia-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.agy-ia-chip {
  border: 1px solid var(--gs-line, #dde5f0);
  background: var(--gs-bg, #fbfdff);
  color: var(--gs-ink-2, #525d6d);
  border-radius: 999px;
  padding: 4px 9px;
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.11s ease, color 0.11s ease, background-color 0.11s ease;
}
.agy-ia-chip:hover {
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.08));
}

.agy-ia-turn {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.agy-ia-q {
  align-self: flex-end;
  max-width: 88%;
  padding: 6.5px 10px;
  border-radius: 11px 11px 3px 11px;
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.10));
  color: var(--gs-ink, #1b1f24);
  font-size: 12px;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
}
.agy-ia-a {
  align-self: stretch;
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--gs-bg, #fbfdff);
  border: 1px solid var(--gs-line-soft, #eef2f7);
  color: var(--gs-ink, #1b1f24);
  font-size: 12.2px;
  line-height: 1.56;
  word-break: break-word;
}
.agy-ia-a-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--gs-ink-2, #525d6d);
}
.agy-ia-a-status.queued {
  color: #b45309;
}
html[data-agy-dark="1"] .agy-ia-a-status.queued {
  color: #fbbf24;
}
.agy-ia-a-status.error {
  color: #b91c1c;
}
html[data-agy-dark="1"] .agy-ia-a-status.error {
  color: #fca5a5;
}
.agy-ia-spinner {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--gs-accent, #1a73e8);
  display: inline-block;
  animation: muse-dot-pulse 1.1s ease-in-out infinite;
}
.agy-ia-a-content p { margin: 0 0 6px; }
.agy-ia-a-content p:last-child { margin-bottom: 0; }
.agy-ia-a-content h1, .agy-ia-a-content h2, .agy-ia-a-content h3, .agy-ia-a-content h4 {
  font-size: 12.5px;
  font-weight: 650;
  margin: 7px 0 4px;
}
.agy-ia-a-content ul, .agy-ia-a-content ol {
  margin: 4px 0 6px;
  padding-left: 17px;
}
.agy-ia-a-content li { margin: 2px 0; }
.agy-ia-a-content blockquote {
  margin: 5px 0;
  padding: 3px 8px;
  border-left: 2.5px solid var(--gs-line, #d0d7de);
  color: var(--gs-ink-2, #525d6d);
}
.agy-ia-a-content code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.2px;
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--gs-bg-2, #eef2f7);
}
.agy-ia-a-content pre {
  margin: 6px 0;
  padding: 8px 9px;
  border-radius: 8px;
  background: var(--gs-bg-2, #eef2f7);
  border: 1px solid var(--gs-line-soft, #e3e8ef);
  overflow-x: auto;
  font-size: 11.2px;
  line-height: 1.45;
}
.agy-ia-a-content pre code {
  background: transparent;
  padding: 0;
}
.agy-ia-a-content table {
  width: 100%;
  border-collapse: collapse;
  margin: 6px 0;
  font-size: 11.2px;
}
.agy-ia-a-content th, .agy-ia-a-content td {
  border: 1px solid var(--gs-line, #dde5f0);
  padding: 3px 6px;
  text-align: left;
}
.agy-ia-a-content a {
  color: var(--gs-accent, #1a73e8);
  text-decoration: underline;
}
.agy-ia-a-bar {
  margin-top: 7px;
  padding-top: 6px;
  border-top: 1px solid var(--gs-line-soft, #eef2f7);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.agy-ia-a-meta {
  font-size: 10.5px;
  color: var(--gs-ink-3, #64748b);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.agy-ia-a-btns {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}
.agy-ia-mini-btn {
  border: 1px solid var(--gs-line, #dde5f0);
  background: var(--gs-side-elev, #ffffff);
  color: var(--gs-ink-2, #525d6d);
  border-radius: 6px;
  padding: 2px 7px;
  font-size: 10.5px;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.11s ease, color 0.11s ease;
}
.agy-ia-mini-btn:hover {
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
}
.agy-ia-mini-btn.primary {
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.08));
}
.agy-ia-mini-btn.primary:hover {
  background: var(--gs-accent, #1a73e8);
  color: var(--primary-foreground, #ffffff);
}

.agy-ia-foot {
  padding: 8px 11px 9px;
  border-top: 1px solid var(--gs-line-soft, #eef2f7);
  background: var(--gs-bg, #fbfdff);
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex-shrink: 0;
}
.agy-ia-input-row {
  display: flex;
  align-items: flex-end;
  gap: 7px;
}
.agy-ia-textarea {
  flex: 1;
  min-height: 34px;
  max-height: 98px;
  resize: none;
  padding: 7px 10px;
  border-radius: 9px;
  border: 1px solid var(--gs-line, #dde5f0);
  background: var(--gs-side-elev, #ffffff);
  color: var(--gs-ink, #1b1f24);
  font: inherit;
  font-size: 12px;
  line-height: 1.42;
  outline: none;
  transition: border-color 0.12s ease;
}
.agy-ia-textarea:focus {
  border-color: var(--gs-accent, #1a73e8);
}
.agy-ia-textarea::placeholder {
  color: var(--gs-ink-3, #7b8394);
}
.agy-ia-send {
  height: 34px;
  padding: 0 12px;
  border-radius: 9px;
  border: none;
  background: var(--gs-accent, #1a73e8);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color 0.11s ease, opacity 0.11s ease;
}
.agy-ia-send:hover:not(:disabled) {
  background: var(--gs-accent-hover, #155fc2);
}
.agy-ia-send:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.agy-ia-foot-hint {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 10.5px;
  color: var(--gs-ink-3, #64748b);
}

#agy-inline-ask-pins {
  position: fixed;
  inset: 0;
  z-index: 40;
  pointer-events: none;
}
.agy-ia-pin {
  position: fixed;
  top: 0;
  left: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid var(--gs-accent, #1a73e8);
  background: var(--gs-side-elev, #ffffff);
  color: var(--gs-accent, #1a73e8);
  font-size: 11px;
  font-weight: 600;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.10);
  cursor: pointer;
  pointer-events: auto;
  user-select: none;
  contain: layout style;
  will-change: transform;
  transform: translate3d(-9999px, -9999px, 0);
}
html[data-agy-dark="1"] .agy-ia-pin {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.44);
}
.agy-ia-pin:hover {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.12));
}

.agy-ia-flash {
  outline: 2px solid var(--gs-accent, #1a73e8) !important;
  outline-offset: 4px !important;
  border-radius: 8px !important;
  transition: outline-color 0.35s ease !important;
}

/* ==================== Part 2.5: Living Model Attribution Badges & Hakimi Supervision FX (120Hz Pure-GPU) ==================== */
#hakimi-muse-stage.supervising {
  z-index: 64;
}
#hakimi-muse-stage.supervising #hakimi-muse-pill,
#hakimi-muse-stage.supervising .hakimi-glyph {
  opacity: 0 !important;
  pointer-events: none !important;
}
#hakimi-muse-stage.sup-angry #hakimi-muse-aura {
  background: radial-gradient(ellipse at center, rgba(244, 63, 94, 0.42) 0%, rgba(251, 113, 133, 0.18) 52%, transparent 76%);
  opacity: 0.92;
  transform: translate3d(0, 0, 0) scale(1.14);
}
#hakimi-muse-stage.sup-bonk #hakimi-muse-aura {
  background: radial-gradient(ellipse at center, rgba(245, 158, 11, 0.40) 0%, rgba(251, 191, 36, 0.16) 52%, transparent 76%);
  opacity: 0.88;
  transform: translate3d(0, 0, 0) scale(1.10);
}
#hakimi-muse-stage.sup-praise #hakimi-muse-aura {
  background: radial-gradient(ellipse at center, rgba(250, 204, 21, 0.44) 0%, rgba(56, 189, 248, 0.18) 54%, transparent 76%);
  opacity: 0.92;
  transform: translate3d(0, 0, 0) scale(1.12);
}

.agy-mb-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 7px 0 4px;
  padding: 0;
  width: 100%;
  flex-basis: 100%;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Segoe UI", sans-serif;
  user-select: none;
  contain: layout style;
}

.agy-mb-chip,
.agy-mb-sub {
  --mb-accent: #6366f1;
  --mb-glow: rgba(99, 102, 241, 0.24);
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 24px;
  max-width: 100%;
  padding: 2px 9px 2px 7px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.30);
  background: rgba(255, 255, 255, 0.78);
  color: #334155;
  font-size: 11px;
  line-height: 1.3;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.65);
  cursor: pointer;
  transform-origin: 50% 80%;
  will-change: transform;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, background-color 0.16s ease;
}
html[data-agy-dark="1"] .agy-mb-chip,
html[data-agy-dark="1"] .agy-mb-sub {
  background: rgba(24, 29, 44, 0.76);
  border-color: rgba(148, 163, 184, 0.22);
  color: #dbe4f2;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.06);
}
.agy-mb-chip:hover,
.agy-mb-sub:hover {
  border-color: var(--mb-accent);
  box-shadow: 0 2px 10px var(--mb-glow);
}

.agy-mb-chip[data-tone="deepseek"], .agy-mb-sub[data-tone="deepseek"] { --mb-accent: #2563eb; --mb-glow: rgba(37, 99, 235, 0.28); }
.agy-mb-chip[data-tone="neon"], .agy-mb-sub[data-tone="neon"] { --mb-accent: #cf2647; --mb-glow: rgba(207, 38, 71, 0.28); }
.agy-mb-chip[data-tone="carbon"], .agy-mb-sub[data-tone="carbon"] { --mb-accent: #b46d1e; --mb-glow: rgba(180, 109, 30, 0.26); }
.agy-mb-chip[data-tone="argon"], .agy-mb-sub[data-tone="argon"] { --mb-accent: #4f46e5; --mb-glow: rgba(79, 70, 229, 0.26); }
.agy-mb-chip[data-tone="hydrogen"], .agy-mb-sub[data-tone="hydrogen"] { --mb-accent: #0e8aa3; --mb-glow: rgba(14, 138, 163, 0.26); }
.agy-mb-chip[data-tone="helium"], .agy-mb-sub[data-tone="helium"] { --mb-accent: #7c3aed; --mb-glow: rgba(124, 58, 237, 0.28); }
.agy-mb-chip[data-tone="flash"], .agy-mb-sub[data-tone="flash"] { --mb-accent: #d49400; --mb-glow: rgba(212, 148, 0, 0.26); }
.agy-mb-chip[data-tone="opus"], .agy-mb-sub[data-tone="opus"] { --mb-accent: #cc4435; --mb-glow: rgba(204, 68, 53, 0.28); }
.agy-mb-chip[data-tone="sonnet"], .agy-mb-sub[data-tone="sonnet"] { --mb-accent: #c75b45; --mb-glow: rgba(199, 91, 69, 0.26); }
.agy-mb-chip[data-tone="gpt"], .agy-mb-sub[data-tone="gpt"] { --mb-accent: #6366f1; --mb-glow: rgba(99, 102, 241, 0.26); }

html[data-agy-dark="1"] .agy-mb-chip[data-tone="deepseek"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="deepseek"] { --mb-accent: #60a5fa; --mb-glow: rgba(96, 165, 250, 0.36); }
html[data-agy-dark="1"] .agy-mb-chip[data-tone="neon"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="neon"] { --mb-accent: #fb7185; --mb-glow: rgba(251, 113, 133, 0.34); }
html[data-agy-dark="1"] .agy-mb-chip[data-tone="carbon"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="carbon"] { --mb-accent: #f59e0b; --mb-glow: rgba(245, 158, 11, 0.34); }
html[data-agy-dark="1"] .agy-mb-chip[data-tone="argon"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="argon"] { --mb-accent: #818cf8; --mb-glow: rgba(129, 140, 248, 0.34); }
html[data-agy-dark="1"] .agy-mb-chip[data-tone="hydrogen"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="hydrogen"] { --mb-accent: #22d3ee; --mb-glow: rgba(34, 211, 238, 0.34); }
html[data-agy-dark="1"] .agy-mb-chip[data-tone="helium"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="helium"] { --mb-accent: #c4b5fd; --mb-glow: rgba(196, 181, 253, 0.38); }
html[data-agy-dark="1"] .agy-mb-chip[data-tone="flash"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="flash"] { --mb-accent: #fbbf24; --mb-glow: rgba(251, 191, 36, 0.34); }
html[data-agy-dark="1"] .agy-mb-chip[data-tone="opus"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="opus"] { --mb-accent: #f87171; --mb-glow: rgba(248, 113, 113, 0.36); }
html[data-agy-dark="1"] .agy-mb-chip[data-tone="sonnet"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="sonnet"] { --mb-accent: #fb923c; --mb-glow: rgba(251, 146, 60, 0.34); }
html[data-agy-dark="1"] .agy-mb-chip[data-tone="gpt"], html[data-agy-dark="1"] .agy-mb-sub[data-tone="gpt"] { --mb-accent: #a5b4fc; --mb-glow: rgba(165, 180, 252, 0.34); }

.agy-mb-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  color: var(--mb-accent);
  flex-shrink: 0;
}
.agy-mb-icon svg {
  width: 13px;
  height: 13px;
  display: block;
}
.agy-mb-name {
  font-weight: 700;
  color: var(--mb-accent);
  letter-spacing: -0.01em;
  white-space: nowrap;
}
.agy-mb-eff {
  font-size: 9.5px;
  font-weight: 700;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--mb-glow);
  color: var(--mb-accent);
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.agy-mb-sep {
  opacity: 0.38;
  font-weight: 600;
}
.agy-mb-task {
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0.88;
}
.agy-mb-stat {
  font-size: 10px;
  opacity: 0.68;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.agy-mb-handoff {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 10px;
  font-weight: 600;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(128, 138, 155, 0.13);
  opacity: 0.82;
  white-space: nowrap;
}
.agy-mb-sub {
  min-height: 22px;
  padding: 1px 8px 1px 6px;
  font-size: 10.5px;
  border-style: dashed;
}
.agy-mb-sub-tag {
  font-size: 9.5px;
  font-weight: 700;
  opacity: 0.62;
}
.agy-mb-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--mb-accent);
  flex-shrink: 0;
  animation: muse-dot-pulse 1.15s ease-in-out infinite;
}
.agy-mb-chip.is-error,
.agy-mb-sub.is-error {
  border-color: rgba(239, 68, 68, 0.56);
  background: rgba(254, 242, 242, 0.88);
}
html[data-agy-dark="1"] .agy-mb-chip.is-error,
html[data-agy-dark="1"] .agy-mb-sub.is-error {
  border-color: rgba(248, 113, 113, 0.56);
  background: rgba(69, 10, 10, 0.52);
}

/* Living Reaction Status & Counters inside Badge */
.agy-mb-mood {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 10.5px;
  font-weight: 650;
  white-space: nowrap;
}
.agy-mb-mood:empty { display: none; }
.agy-mb-cnt {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0 5px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  background: rgba(244, 63, 94, 0.14);
  color: #e11d48;
}
html[data-agy-dark="1"] .agy-mb-cnt { color: #fda4af; background: rgba(244, 63, 94, 0.22); }
.agy-mb-cnt.bonk { background: rgba(245, 158, 11, 0.16); color: #b45309; }
html[data-agy-dark="1"] .agy-mb-cnt.bonk { color: #fcd34d; background: rgba(245, 158, 11, 0.22); }
.agy-mb-cnt.praise { background: rgba(16, 185, 129, 0.15); color: #047857; }
html[data-agy-dark="1"] .agy-mb-cnt.praise { color: #6ee7b7; background: rgba(16, 185, 129, 0.22); }

/* Dizzy Orbiting Halo & Sweat Drop Overlays on Badge */
.agy-mb-halo {
  position: absolute;
  top: -13px;
  left: 50%;
  font-size: 12px;
  line-height: 1;
  pointer-events: none;
  opacity: 0;
  transform: translate3d(-50%, 0, 0);
  will-change: transform, opacity;
}
.agy-mb-chip.mood-dizzy .agy-mb-halo,
.agy-mb-sub.mood-dizzy .agy-mb-halo {
  opacity: 1;
  animation: agy-mb-dizzy-orbit 1.15s ease-in-out infinite;
}
.agy-mb-chip.mood-sweat .agy-mb-halo,
.agy-mb-sub.mood-sweat .agy-mb-halo {
  opacity: 1;
  animation: agy-mb-sweat-drop 0.9s ease-in-out infinite;
}
.agy-mb-chip.mood-happy .agy-mb-halo,
.agy-mb-sub.mood-happy .agy-mb-halo {
  opacity: 1;
  animation: agy-mb-happy-float 1.0s ease-in-out infinite;
}
@keyframes agy-mb-dizzy-orbit {
  0%   { transform: translate3d(-50%, 0, 0) rotate(-14deg) scale(0.95); }
  50%  { transform: translate3d(-50%, -3px, 0) rotate(16deg) scale(1.12); }
  100% { transform: translate3d(-50%, 0, 0) rotate(-14deg) scale(0.95); }
}
@keyframes agy-mb-sweat-drop {
  0%   { transform: translate3d(-50%, -3px, 0) scale(0.92); opacity: 0.9; }
  65%  { transform: translate3d(-50%, 2px, 0) scale(1.08); opacity: 1; }
  100% { transform: translate3d(-50%, -3px, 0) scale(0.92); opacity: 0.9; }
}
@keyframes agy-mb-happy-float {
  0%, 100% { transform: translate3d(-50%, 0, 0) scale(0.95); }
  50%      { transform: translate3d(-50%, -4px, 0) scale(1.14); }
}

/* Tactile Mutual Reactions when Hakimi Lands / Slaps / Bonks / Praises */
.agy-mb-alert {
  animation: agy-mb-nervous 0.34s cubic-bezier(0.22, 1, 0.36, 1) 1;
}
@keyframes agy-mb-nervous {
  0%, 100% { transform: translate3d(0, 0, 0); }
  30%      { transform: translate3d(0, -3px, 0) scale(1.03); }
  60%      { transform: translate3d(-2px, 0, 0) rotate(-1.5deg); }
}
.agy-mb-slap-hit {
  border-color: #f43f5e !important;
  box-shadow: 0 0 0 3px rgba(244, 63, 94, 0.24), 0 4px 16px rgba(244, 63, 94, 0.32) !important;
  animation: agy-mb-recoil 0.42s cubic-bezier(0.22, 1, 0.36, 1) 1;
}
@keyframes agy-mb-recoil {
  0%   { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
  18%  { transform: translate3d(calc(var(--hit-dir, 1) * 12px), -3px, 0) rotate(calc(var(--hit-dir, 1) * 6.5deg)) scale(0.94, 1.07); }
  45%  { transform: translate3d(calc(var(--hit-dir, 1) * -4px), 1px, 0) rotate(calc(var(--hit-dir, 1) * -3deg)) scale(1.04, 0.97); }
  72%  { transform: translate3d(calc(var(--hit-dir, 1) * 3px), 0, 0) rotate(calc(var(--hit-dir, 1) * 1.6deg)); }
  100% { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
}
.agy-mb-bonk-hit {
  border-color: #f59e0b !important;
  box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.24), 0 4px 14px rgba(245, 158, 11, 0.28) !important;
  animation: agy-mb-squash 0.42s cubic-bezier(0.22, 1, 0.36, 1) 1;
}
@keyframes agy-mb-squash {
  0%   { transform: translate3d(0, 0, 0) scale(1, 1); }
  22%  { transform: translate3d(0, 3px, 0) scale(1.13, 0.76); }
  55%  { transform: translate3d(0, -5px, 0) scale(0.95, 1.08); }
  80%  { transform: translate3d(0, 1px, 0) scale(1.03, 0.97); }
  100% { transform: translate3d(0, 0, 0) scale(1, 1); }
}
.agy-mb-praise-hit {
  border-color: #eab308 !important;
  box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.28), 0 4px 16px rgba(250, 204, 21, 0.30) !important;
  animation: agy-mb-bounce-joy 0.52s cubic-bezier(0.22, 1, 0.36, 1) 1;
}
@keyframes agy-mb-bounce-joy {
  0%   { transform: translate3d(0, 0, 0) scale(1); }
  30%  { transform: translate3d(0, -6px, 0) scale(1.07); }
  58%  { transform: translate3d(0, 1px, 0) scale(0.97); }
  82%  { transform: translate3d(0, -2px, 0) scale(1.02); }
  100% { transform: translate3d(0, 0, 0) scale(1); }
}

/* Inline Quick-Action Pill (Appears Smoothly on Hover / Open) */
.agy-mb-actions {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(148, 163, 184, 0.28);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.10);
  opacity: 0;
  pointer-events: none;
  transform: translate3d(-4px, 0, 0) scale(0.95);
  transition: opacity 0.14s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
}
html[data-agy-dark="1"] .agy-mb-actions {
  background: rgba(20, 25, 39, 0.94);
  border-color: rgba(148, 163, 184, 0.24);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42);
}
.agy-mb-row:hover .agy-mb-actions,
.agy-mb-row.actions-open .agy-mb-actions {
  opacity: 1;
  pointer-events: auto;
  transform: translate3d(0, 0, 0) scale(1);
}
.agy-mb-act-btn {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 10.5px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.12s ease, transform 0.11s ease;
}
.agy-mb-act-btn:hover {
  background: rgba(148, 163, 184, 0.18);
  transform: translate3d(0, -1px, 0);
}
.agy-mb-act-btn.slap:hover { background: rgba(244, 63, 94, 0.16); color: #e11d48; }
.agy-mb-act-btn.bonk:hover { background: rgba(245, 158, 11, 0.16); color: #d97706; }
.agy-mb-act-btn.praise:hover { background: rgba(16, 185, 129, 0.16); color: #059669; }
html[data-agy-dark="1"] .agy-mb-act-btn.slap:hover { color: #fda4af; }
html[data-agy-dark="1"] .agy-mb-act-btn.bonk:hover { color: #fcd34d; }
html[data-agy-dark="1"] .agy-mb-act-btn.praise:hover { color: #6ee7b7; }

/* Pure-GPU Fixed FX Layer for Leap Trails, Comic Slap Rings, Bonk Mallet & Sparkles */
#agy-supervise-fx-layer {
  position: fixed;
  inset: 0;
  z-index: 66;
  pointer-events: none;
  overflow: hidden;
  contain: strict;
}
.agy-sup-trail {
  position: fixed;
  top: 0;
  left: 0;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(254, 240, 138, 0.95) 0%, rgba(168, 85, 247, 0.55) 55%, transparent 100%);
  will-change: transform, opacity;
  animation: agy-sup-trail-fade 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.agy-sup-trail.slap { background: radial-gradient(circle, rgba(254, 205, 211, 0.95) 0%, rgba(244, 63, 94, 0.60) 55%, transparent 100%); }
.agy-sup-trail.bonk { background: radial-gradient(circle, rgba(254, 243, 199, 0.95) 0%, rgba(245, 158, 11, 0.58) 55%, transparent 100%); }
@keyframes agy-sup-trail-fade {
  0%   { opacity: 0.82; transform: translate3d(var(--tx), var(--ty), 0) scale(1.15); }
  100% { opacity: 0; transform: translate3d(var(--tx), calc(var(--ty) + 6px), 0) scale(0.18); }
}

.agy-sup-ring {
  position: fixed;
  top: 0;
  left: 0;
  width: 56px;
  height: 56px;
  margin: -28px 0 0 -28px;
  border-radius: 50%;
  border: 2.5px solid #f43f5e;
  box-shadow: 0 0 14px rgba(244, 63, 94, 0.42);
  will-change: transform, opacity;
  animation: agy-sup-ring-pop 0.44s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
.agy-sup-ring.bonk { border-color: #f59e0b; box-shadow: 0 0 14px rgba(245, 158, 11, 0.42); }
.agy-sup-ring.praise { border-color: #facc15; box-shadow: 0 0 16px rgba(250, 204, 21, 0.48); }
.agy-sup-ring.puff { width: 36px; height: 14px; margin: -7px 0 0 -18px; border-width: 2px; border-color: rgba(148, 163, 184, 0.65); box-shadow: none; }
@keyframes agy-sup-ring-pop {
  0%   { opacity: 0.95; transform: translate3d(var(--tx), var(--ty), 0) scale(0.28); }
  100% { opacity: 0; transform: translate3d(var(--tx), var(--ty), 0) scale(1.55); }
}

.agy-sup-stamp {
  position: fixed;
  top: 0;
  left: 0;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 0.03em;
  color: #fff1f2;
  background: linear-gradient(135deg, #f43f5e 0%, #e11d48 100%);
  padding: 2px 9px;
  border-radius: 999px;
  border: 1.5px solid rgba(255, 255, 255, 0.85);
  box-shadow: 0 4px 16px rgba(225, 29, 72, 0.44);
  white-space: nowrap;
  will-change: transform, opacity;
  animation: agy-sup-stamp-pop 0.82s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
.agy-sup-stamp.bonk {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  box-shadow: 0 4px 16px rgba(217, 119, 6, 0.42);
  color: #fffbeb;
}
.agy-sup-stamp.praise {
  background: linear-gradient(135deg, #10b981 0%, #0ea5e9 100%);
  box-shadow: 0 4px 16px rgba(14, 165, 233, 0.40);
  color: #f0fdfa;
}
@keyframes agy-sup-stamp-pop {
  0%   { opacity: 0; transform: translate3d(var(--tx), var(--ty), 0) scale(0.45) rotate(var(--rot, -10deg)); }
  22%  { opacity: 1; transform: translate3d(var(--tx), calc(var(--ty) - 18px), 0) scale(1.16) rotate(var(--rot, -10deg)); }
  68%  { opacity: 1; transform: translate3d(var(--tx), calc(var(--ty) - 28px), 0) scale(1.0) rotate(calc(var(--rot, -10deg) * 0.5)); }
  100% { opacity: 0; transform: translate3d(var(--tx), calc(var(--ty) - 44px), 0) scale(0.88) rotate(0deg); }
}

.agy-sup-paw {
  position: fixed;
  top: 0;
  left: 0;
  font-size: 24px;
  line-height: 1;
  will-change: transform, opacity;
  animation: agy-sup-paw-swing 0.36s cubic-bezier(0.18, 0.9, 0.25, 1) forwards;
}
@keyframes agy-sup-paw-swing {
  0%   { opacity: 0; transform: translate3d(var(--tx), var(--ty), 0) scale(0.6) rotate(calc(var(--dir, 1) * -48deg)); }
  40%  { opacity: 1; transform: translate3d(calc(var(--tx) + var(--dir, 1) * 12px), calc(var(--ty) - 4px), 0) scale(1.22) rotate(calc(var(--dir, 1) * 18deg)); }
  100% { opacity: 0; transform: translate3d(calc(var(--tx) + var(--dir, 1) * 18px), calc(var(--ty) + 6px), 0) scale(0.85) rotate(calc(var(--dir, 1) * 34deg)); }
}

/* Theme Menu Supervisor Demo Buttons */
.agy-sup-demo-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
  margin-top: 4px;
}
.agy-sup-demo-btn {
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: rgba(148, 163, 184, 0.08);
  color: inherit;
  border-radius: 8px;
  padding: 5px 4px;
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: center;
  white-space: nowrap;
  transition: transform 0.11s ease, border-color 0.14s ease, background-color 0.14s ease;
}
.agy-sup-demo-btn:hover {
  transform: translate3d(0, -1px, 0);
  border-color: var(--gs-accent, #1a73e8);
  background: rgba(148, 163, 184, 0.16);
}
#agy-sup-demo-dummy {
  position: fixed;
  top: 44%;
  left: 50%;
  transform: translate3d(-50%, -50%, 0);
  z-index: 58;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: auto;
}

/* --- Docked Side Pane Drawer for Token Health & Control Center v1.4 (416px Author Origin, zero Tailwind reset loss) --- */
#agy-cc-drawer {
  position: fixed;
  top: 35px;
  right: 0;
  bottom: 0;
  width: 416px;
  max-width: calc(100vw - 16px);
  z-index: 999992;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  contain: layout style;
  will-change: transform, opacity;
  transform-origin: right center;
  transform: translate3d(104%, 0, 0) scale(0.985);
  opacity: 0;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.20s ease, visibility 0.24s step-end;
  visibility: hidden;
  pointer-events: none;
  backdrop-filter: blur(22px) saturate(175%);
  -webkit-backdrop-filter: blur(22px) saturate(175%);
  color: var(--gs-ink, #1b1f24);
  font-size: 12.5px;
  line-height: 1.48;
  font-variant-numeric: tabular-nums;
}
#agy-cc-drawer.open {
  transform: translate3d(0, 0, 0) scale(1);
  opacity: 1;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.20s ease, visibility 0s step-start;
  visibility: visible;
  pointer-events: auto;
}
#agy-cc-drawer::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1.5px;
  pointer-events: none;
  z-index: 7;
  background: linear-gradient(90deg, transparent 0%, rgba(225, 29, 72, 0.48) 28%, rgba(147, 51, 234, 0.62) 56%, rgba(56, 189, 248, 0.78) 84%, transparent 100%);
}
.agy-cc-switch-sheen {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  pointer-events: none;
  z-index: 8;
  overflow: hidden;
  opacity: 0;
}
.agy-cc-switch-sheen::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 58%;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, transparent 0%, rgba(225, 29, 72, 0.72) 26%, rgba(192, 132, 252, 0.85) 56%, #38bdf8 84%, #f0f9ff 96%, transparent 100%);
  transform: translate3d(-110%, 0, 0);
}
.agy-cc-switch-sheen.is-sweeping {
  opacity: 1;
}
.agy-cc-switch-sheen.is-sweeping::after {
  animation: agy-cc-sheen-sweep 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes agy-cc-sheen-sweep {
  0% { opacity: 0.25; transform: translate3d(-110%, 0, 0); }
  35% { opacity: 1; }
  100% { opacity: 0; transform: translate3d(200%, 0, 0); }
}
html:not([data-agy-theme]):not([data-agy-dark="1"]) #agy-cc-drawer,
html[data-agy-theme="google"]:not([data-agy-dark="1"]) #agy-cc-drawer,
html[data-agy-theme="codex"]:not([data-agy-dark="1"]) #agy-cc-drawer,
html[data-agy-theme="off"]:not([data-agy-dark="1"]) #agy-cc-drawer {
  background: linear-gradient(165deg, rgba(255, 255, 255, 0.88) 0%, rgba(244, 247, 252, 0.84) 100%);
  border-left: 1px solid rgba(15, 23, 42, 0.10);
  box-shadow:
    -12px 0 36px rgba(15, 23, 42, 0.12),
    -2px 0 8px rgba(15, 23, 42, 0.05),
    inset 1px 0 0 rgba(255, 255, 255, 0.88);
}
html[data-agy-theme="claude"]:not([data-agy-dark="1"]) #agy-cc-drawer {
  background: linear-gradient(165deg, rgba(253, 250, 245, 0.90) 0%, rgba(245, 240, 232, 0.86) 100%);
  border-left: 1px solid rgba(96, 74, 52, 0.14);
  box-shadow:
    -12px 0 36px rgba(48, 34, 20, 0.12),
    -2px 0 8px rgba(48, 34, 20, 0.05),
    inset 1px 0 0 rgba(255, 255, 255, 0.86);
}
html:not([data-agy-theme])[data-agy-dark="1"] #agy-cc-drawer,
html[data-agy-theme="google"][data-agy-dark="1"] #agy-cc-drawer,
html[data-agy-theme="codex"][data-agy-dark="1"] #agy-cc-drawer,
html[data-agy-theme="off"][data-agy-dark="1"] #agy-cc-drawer {
  background: rgba(17, 18, 22, 0.88);
  backdrop-filter: blur(32px) saturate(150%);
  -webkit-backdrop-filter: blur(32px) saturate(150%);
  border-left: 1px solid rgba(255, 255, 255, 0.08);
  color: #f4f4f5;
  box-shadow:
    -18px 0 54px rgba(0, 0, 0, 0.58),
    inset 1px 0 0 rgba(255, 255, 255, 0.05);
}
html[data-agy-theme="claude"][data-agy-dark="1"] #agy-cc-drawer {
  background: linear-gradient(165deg, rgba(36, 33, 29, 0.90) 0%, rgba(25, 23, 20, 0.86) 100%);
  border-left: 1px solid rgba(240, 226, 208, 0.13);
  color: var(--gs-ink, #f2ede4);
  box-shadow:
    -14px 0 40px rgba(0, 0, 0, 0.52),
    -2px 0 10px rgba(0, 0, 0, 0.30),
    inset 1px 0 0 rgba(255, 245, 232, 0.08);
}
#agy-cc-drawer * {
  box-sizing: border-box;
}

.agy-cc-head {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 12px 12px 10px;
  border-bottom: 1px solid var(--gs-line-soft, rgba(15, 23, 42, 0.08));
}
.agy-cc-head-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.agy-cc-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.agy-cc-logo {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.05);
  border: 1px solid rgba(15, 23, 42, 0.09);
  color: #18181b;
  flex-shrink: 0;
}
html[data-agy-dark="1"] .agy-cc-logo {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.10);
  color: #f4f4f5;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 0 14px rgba(147, 51, 234, 0.16);
}
.agy-cc-title-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
}
.agy-cc-title-row {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.agy-cc-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--gs-ink, #1b1f24);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.agy-cc-ver-badge {
  flex-shrink: 0;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.2;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid transparent;
  cursor: pointer;
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.12));
  color: var(--gs-accent, #1a73e8);
  transition: opacity 140ms ease, border-color 140ms ease, box-shadow 160ms ease;
}
.agy-cc-ver-badge:hover {
  opacity: 0.86;
}
.agy-cc-ver-badge.has-update {
  background: linear-gradient(135deg, rgba(225, 29, 72, 0.12), rgba(139, 92, 246, 0.14) 55%, rgba(56, 189, 248, 0.16));
  border-color: rgba(139, 92, 246, 0.36);
  color: #7c3aed;
  box-shadow: 0 0 12px -2px rgba(139, 92, 246, 0.36);
}
html[data-agy-dark="1"] .agy-cc-ver-badge.has-update {
  color: #ddd6fe;
  border-color: rgba(167, 139, 250, 0.44);
}
.agy-cc-sub {
  font-size: 11px;
  color: var(--gs-ink-3, #64748b);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.18s ease;
}
.agy-cc-sub.is-switching {
  color: var(--gs-accent, #1a73e8);
  font-weight: 600;
  animation: agy-cc-sub-pulse 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes agy-cc-sub-pulse {
  0% { opacity: 0.42; transform: translate3d(6px, 0, 0); }
  100% { opacity: 1; transform: translate3d(0, 0, 0); }
}
.agy-cc-head-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}
.agy-cc-icon-btn {
  height: 25px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid var(--gs-line, rgba(15, 23, 42, 0.13));
  background: rgba(255, 255, 255, 0.50);
  color: var(--gs-ink, #1b1f24);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  white-space: nowrap;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, transform 0.12s cubic-bezier(0.22, 1, 0.36, 1);
}
.agy-cc-icon-btn:active {
  transform: scale(0.96);
}
.agy-cc-icon-btn.switch-win {
  padding: 0 7px;
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.10));
  border-color: var(--gs-accent-soft, rgba(26, 115, 232, 0.26));
  color: var(--gs-accent, #1a73e8);
}
.agy-cc-icon-btn.refresh-only {
  width: 25px;
  padding: 0;
  font-size: 13px;
}
html[data-agy-dark="1"] .agy-cc-icon-btn {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.14);
  color: var(--gs-ink, #eef1f6);
}
html[data-agy-dark="1"] .agy-cc-icon-btn.switch-win {
  background: var(--gs-accent-soft, rgba(138, 180, 248, 0.14));
  border-color: rgba(138, 180, 248, 0.28);
  color: var(--gs-accent, #8ab4f8);
}
html[data-agy-theme="codex"][data-agy-dark="1"] .agy-cc-icon-btn.switch-win,
html[data-agy-theme="off"][data-agy-dark="1"] .agy-cc-icon-btn.switch-win {
  background: rgba(255, 255, 255, 0.10);
  border-color: rgba(255, 255, 255, 0.22);
  color: #f3f3f6;
}
.agy-cc-icon-btn:hover {
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
}
.agy-cc-icon-btn.close:hover {
  border-color: rgba(220, 38, 38, 0.45);
  background: rgba(239, 68, 68, 0.11);
  color: #dc2626;
}
html[data-agy-dark="1"] .agy-cc-icon-btn.close:hover {
  color: #fca5a5;
}
.agy-cc-savings-ticker {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding: 6px 11px;
  max-height: 36px;
  opacity: 1;
  overflow: hidden;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.03);
  border: 1px solid rgba(15, 23, 42, 0.07);
  color: #3f3f46;
  font-size: 11.5px;
  font-weight: 500;
  white-space: nowrap;
  transform: translate3d(0, 0, 0);
  transition: max-height 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease, transform 0.22s ease, margin-top 0.24s cubic-bezier(0.22, 1, 0.36, 1), padding-top 0.24s cubic-bezier(0.22, 1, 0.36, 1), padding-bottom 0.24s cubic-bezier(0.22, 1, 0.36, 1), border-width 0.24s ease;
}
.agy-cc-savings-ticker::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  pointer-events: none;
  background: linear-gradient(90deg, transparent 0%, rgba(225, 29, 72, 0.36) 28%, rgba(147, 51, 234, 0.48) 58%, rgba(56, 189, 248, 0.56) 84%, transparent 100%);
}
html[data-agy-dark="1"] .agy-cc-savings-ticker {
  background: rgba(255, 255, 255, 0.035);
  border-color: rgba(255, 255, 255, 0.075);
  color: #d4d4d8;
}
.agy-cc-save-num {
  font-size: 13.5px;
  font-weight: 750;
  letter-spacing: -0.02em;
}
.agy-cc-savings-ticker.is-collapsed {
  max-height: 0;
  opacity: 0;
  margin-top: 0;
  padding-top: 0;
  padding-bottom: 0;
  border-width: 0;
  overflow: hidden;
  pointer-events: none;
  transform: translate3d(0, -4px, 0);
}

.agy-cc-diet-banner {
  flex: 0 0 auto;
  display: none;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 14px;
  background: rgba(245, 158, 11, 0.12);
  border-bottom: 1px solid rgba(245, 158, 11, 0.28);
  color: #92400e;
  font-size: 11.5px;
  font-weight: 500;
}
html[data-agy-dark="1"] .agy-cc-diet-banner {
  background: rgba(245, 158, 11, 0.16);
  color: #fcd34d;
}
.agy-cc-diet-banner.visible {
  display: flex;
}
.agy-cc-diet-text {
  flex: 1 1 200px;
  min-width: 0;
}

.agy-cc-nav-bar {
  flex: 0 0 auto;
  padding: 8px 14px 7px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-bottom: 1px solid var(--gs-line-soft, rgba(15, 23, 42, 0.07));
}
.agy-cc-tabs {
  position: relative;
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  padding: 3px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.06);
  border: 1px solid rgba(15, 23, 42, 0.07);
  contain: layout style;
}
html[data-agy-dark="1"] .agy-cc-tabs {
  background: rgba(255, 255, 255, 0.07);
  border-color: rgba(255, 255, 255, 0.10);
}
.agy-cc-tab-indicator {
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 3px;
  width: calc((100% - 6px) / 3);
  border-radius: 999px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.07);
  transform: translate3d(calc(var(--agy-cc-tab-idx, 0) * 100%), 0, 0);
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform;
  pointer-events: none;
}
.agy-cc-tab-indicator::after {
  content: "";
  position: absolute;
  left: 28%;
  right: 28%;
  bottom: 0;
  height: 1.5px;
  border-radius: 999px;
  background: linear-gradient(90deg, #e11d48 0%, #9333ea 52%, #38bdf8 100%);
}
html[data-agy-dark="1"] .agy-cc-tab-indicator {
  background: rgba(255, 255, 255, 0.10);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.10);
}
.agy-cc-tab-btn {
  position: relative;
  z-index: 1;
  height: 28px;
  padding: 0 6px;
  border: none;
  background: transparent;
  color: var(--gs-ink-2, #525d6d);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border-radius: 999px;
  white-space: nowrap;
  min-width: 0;
  transition: color 0.15s ease, transform 0.12s cubic-bezier(0.22, 1, 0.36, 1);
}
.agy-cc-tab-btn:active {
  transform: scale(0.96);
}
.agy-cc-tab-btn.active {
  color: var(--gs-ink, #1b1f24);
}
html[data-agy-dark="1"] .agy-cc-tab-btn.active {
  color: #ffffff;
}
.agy-cc-tab-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 0 5px;
  min-width: 16px;
  height: 15px;
  border-radius: 999px;
  background: rgba(220, 38, 38, 0.14);
  color: #dc2626;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
html[data-agy-dark="1"] .agy-cc-tab-badge {
  background: rgba(248, 113, 113, 0.22);
  color: #fca5a5;
}
.agy-cc-nav-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.agy-cc-view-pill {
  display: inline-flex;
  align-items: center;
  max-width: 62%;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  background: rgba(15, 23, 42, 0.05);
  border: 1px solid rgba(15, 23, 42, 0.08);
  color: var(--gs-ink-2, #525d6d);
  opacity: 0.86;
  transform: translate3d(0, 0, 0) scale(1);
  transition: background-color 0.22s ease, border-color 0.22s ease, color 0.22s ease, opacity 0.22s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
html[data-agy-dark="1"] .agy-cc-view-pill {
  background: rgba(255, 255, 255, 0.07);
  border-color: rgba(255, 255, 255, 0.11);
  color: var(--gs-ink-2, #cbd5e1);
}
.agy-cc-view-pill.is-switched {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.14));
  border-color: var(--gs-accent, rgba(26, 115, 232, 0.45));
  color: var(--gs-accent, #1a73e8);
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1.02);
}
html[data-agy-theme="codex"][data-agy-dark="1"] .agy-cc-view-pill.is-switched,
html[data-agy-theme="off"][data-agy-dark="1"] .agy-cc-view-pill.is-switched {
  background: rgba(255, 255, 255, 0.16);
  border-color: rgba(255, 255, 255, 0.36);
  color: #ffffff;
}
.agy-cc-nav-status {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 10.5px;
  color: var(--gs-ink-3, #64748b);
  text-align: right;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.agy-cc-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  position: relative;
}
.agy-cc-track {
  display: flex;
  width: 100%;
  height: 100%;
  will-change: transform;
  transform: translate3d(calc(var(--agy-cc-tab-idx, 0) * -100%), 0, 0);
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.agy-cc-tab-panel {
  flex: 0 0 100%;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 12px 14px 20px;
  contain: layout style paint;
  opacity: 0.42;
  transform: scale(0.985);
  pointer-events: none;
  transition: opacity 0.22s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.agy-cc-tab-panel::-webkit-scrollbar {
  width: 6px;
}
.agy-cc-tab-panel::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(128, 138, 155, 0.28);
}
.agy-cc-tab-panel.active {
  opacity: 1;
  transform: scale(1);
  pointer-events: auto;
}
@keyframes agy-cc-panel-in {
  from { opacity: 0; transform: translate3d(0, 5px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}

.agy-cc-card {
  border-radius: 14px;
  padding: 14px 15px;
  background: rgba(255, 255, 255, 0.68);
  border: 1px solid rgba(15, 23, 42, 0.065);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.025);
  margin-bottom: 10px;
}
html[data-agy-theme="claude"]:not([data-agy-dark="1"]) .agy-cc-card {
  background: rgba(255, 253, 249, 0.78);
  border-color: rgba(130, 102, 72, 0.11);
}
html[data-agy-dark="1"] .agy-cc-card {
  background: rgba(255, 255, 255, 0.03);
  border-color: rgba(255, 255, 255, 0.065);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
}
.agy-cc-notice-card {
  padding: 10px 12px;
  background: rgba(245, 158, 11, 0.10);
  border-color: rgba(245, 158, 11, 0.34);
  color: #92400e;
  font-size: 11.5px;
  line-height: 1.5;
}
html[data-agy-dark="1"] .agy-cc-notice-card {
  background: rgba(245, 158, 11, 0.14);
  border-color: rgba(251, 191, 36, 0.32);
  color: #fcd34d;
}
.agy-cc-sync-card {
  position: relative;
  border-color: rgba(15, 23, 42, 0.09);
  background: rgba(255, 255, 255, 0.72);
}
html[data-agy-dark="1"] .agy-cc-sync-card {
  border-color: rgba(255, 255, 255, 0.09);
  background: rgba(255, 255, 255, 0.035);
}
.agy-cc-sync-banner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 11px 13px 11px 15px;
  margin-bottom: 10px;
  border-radius: 13px;
  overflow: hidden;
  border: 1px solid rgba(15, 23, 42, 0.08);
  background: rgba(255, 255, 255, 0.72);
  font-size: 11.5px;
  line-height: 1.5;
}
.agy-cc-sync-banner::before {
  content: "";
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 2px;
  border-radius: 999px;
  background: linear-gradient(180deg, #e11d48 0%, #9333ea 52%, #38bdf8 100%);
}
html[data-agy-dark="1"] .agy-cc-sync-banner {
  border-color: rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.035);
}
.agy-cc-badge.trail {
  background: rgba(147, 51, 234, 0.09);
  border: 1px solid rgba(147, 51, 234, 0.24);
  color: #7e22ce;
}
html[data-agy-dark="1"] .agy-cc-badge.trail {
  background: rgba(192, 132, 252, 0.12);
  border-color: rgba(192, 132, 252, 0.28);
  color: #e9d5ff;
}
.agy-cc-sync-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 8px 0;
}
.agy-cc-sync-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.agy-cc-sync-result {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 11.5px;
  line-height: 1.5;
  background: rgba(16, 185, 129, 0.10);
  border: 1px solid rgba(16, 185, 129, 0.28);
  color: #065f46;
}
html[data-agy-dark="1"] .agy-cc-sync-result {
  background: rgba(16, 185, 129, 0.14);
  border-color: rgba(52, 211, 153, 0.30);
  color: #6ee7b7;
}
.agy-cc-sync-result.warn {
  background: rgba(245, 158, 11, 0.10);
  border-color: rgba(245, 158, 11, 0.30);
  color: #92400e;
}
html[data-agy-dark="1"] .agy-cc-sync-result.warn {
  background: rgba(245, 158, 11, 0.14);
  border-color: rgba(251, 191, 36, 0.32);
  color: #fcd34d;
}
.agy-cc-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}
.agy-cc-card-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--gs-ink, #1b1f24);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.agy-cc-health-card {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 10px;
}
.agy-cc-health-info {
  min-width: 0;
  flex: 1;
}
.agy-cc-ring-wrap {
  position: relative;
  width: 66px;
  height: 66px;
  flex-shrink: 0;
}
.agy-cc-ring-svg {
  width: 66px;
  height: 66px;
  transform: rotate(-90deg);
}
.agy-cc-ring-bg {
  fill: none;
  stroke: rgba(128, 138, 155, 0.14);
  stroke-width: 4.5;
}
.agy-cc-ring-fg {
  fill: none;
  stroke-width: 4.5;
  stroke-linecap: round;
  filter: drop-shadow(0 0 5px rgba(56, 189, 248, 0.38));
  transition: stroke-dashoffset 0.38s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.2s ease;
}
.agy-cc-ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  line-height: 1.1;
}
.agy-cc-ring-score {
  font-size: 17.5px;
  font-weight: 800;
  letter-spacing: -0.03em;
}
.agy-cc-ring-label {
  font-size: 9.5px;
  font-weight: 700;
  opacity: 0.84;
}
.agy-cc-kpi-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 10px;
}
.agy-cc-kpi-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  padding: 11px 12px;
  margin-bottom: 0;
}
.agy-cc-kpi-num {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--gs-ink, #1b1f24);
  margin: 4px 0;
}
.agy-cc-kpi-meta {
  font-size: 11px;
  line-height: 1.42;
  color: var(--gs-ink-3, #64748b);
}
.agy-cc-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}
.agy-cc-badge.good { background: rgba(16, 185, 129, 0.13); color: #059669; }
.agy-cc-badge.fair { background: rgba(37, 99, 235, 0.12); color: #2563eb; }
.agy-cc-badge.warn { background: rgba(245, 158, 11, 0.14); color: #b45309; }
.agy-cc-badge.danger { background: rgba(220, 38, 38, 0.13); color: #dc2626; }
.agy-cc-badge.neutral { background: rgba(100, 116, 139, 0.13); color: var(--gs-ink-2, #525d6d); }
html[data-agy-dark="1"] .agy-cc-badge.good { color: #6ee7b7; }
html[data-agy-dark="1"] .agy-cc-badge.fair { color: #93c5fd; }
html[data-agy-dark="1"] .agy-cc-badge.warn { color: #fcd34d; }
html[data-agy-dark="1"] .agy-cc-badge.danger { color: #fca5a5; }

.agy-cc-quota-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.agy-cc-quota-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.agy-cc-quota-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
}
.agy-cc-bar-track {
  position: relative;
  height: 5.5px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.08);
  overflow: visible;
  display: flex;
}
html[data-agy-dark="1"] .agy-cc-bar-track {
  background: rgba(255, 255, 255, 0.08);
}
.agy-cc-bar-fill {
  position: relative;
  height: 100%;
  width: 100%;
  border-radius: 999px;
  transform-origin: left center;
  box-shadow: 0 0 10px rgba(56, 189, 248, 0.26), 0 0 12px rgba(225, 29, 72, 0.16);
  transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}
.agy-cc-bar-fill::after {
  content: "";
  position: absolute;
  right: -1px;
  top: 50%;
  width: 7px;
  height: 7px;
  margin-top: -3.5px;
  border-radius: 50%;
  background: #f0f9ff;
  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.24), 0 0 10px rgba(56, 189, 248, 0.88), 0 0 16px rgba(168, 85, 247, 0.48);
  pointer-events: none;
}
.agy-cc-bar-skeleton {
  height: 100%;
  width: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(148, 163, 184, 0.10) 0%, rgba(192, 132, 252, 0.22) 50%, rgba(56, 189, 248, 0.14) 100%);
  background-size: 200% 100%;
  animation: agy-cc-skeleton 2.2s linear infinite;
}
@keyframes agy-cc-skeleton {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.agy-cc-stack-bar {
  height: 6px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.07);
  overflow: hidden;
  display: flex;
  gap: 2px;
  margin-bottom: 12px;
}
html[data-agy-dark="1"] .agy-cc-stack-bar {
  background: rgba(255, 255, 255, 0.07);
}
.agy-cc-stack-seg {
  position: relative;
  height: 100%;
  min-width: 2px;
  border-radius: 999px;
  transition: width 0.30s cubic-bezier(0.22, 1, 0.36, 1);
}
.agy-cc-legend-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 14px;
}
.agy-cc-legend-item {
  padding: 2px 0;
  border-radius: 0;
  background: transparent;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.agy-cc-legend-top {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--gs-ink-2, #525d6d);
}
.agy-cc-legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 2.5px;
  flex-shrink: 0;
}
.agy-cc-legend-val {
  font-size: 13px;
  font-weight: 700;
  color: var(--gs-ink, #1b1f24);
}

.agy-cc-finding-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.agy-cc-finding-item {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  padding: 11px 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.50);
  border: 1px solid rgba(15, 23, 42, 0.08);
}
html[data-agy-dark="1"] .agy-cc-finding-item {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.09);
}
.agy-cc-finding-info {
  min-width: 0;
  flex: 1;
}
.agy-cc-finding-top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 4px;
}
.agy-cc-finding-title {
  font-weight: 700;
  font-size: 12.5px;
}
.agy-cc-finding-desc {
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--gs-ink-2, #525d6d);
}
.agy-cc-finding-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;
}
.agy-cc-ok-banner {
  padding: 14px;
  border-radius: 10px;
  background: rgba(16, 185, 129, 0.10);
  border: 1px solid rgba(16, 185, 129, 0.25);
  color: #047857;
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}
html[data-agy-dark="1"] .agy-cc-ok-banner {
  color: #6ee7b7;
}
.agy-cc-baseline-banner {
  padding: 8px 10px;
  border-radius: 9px;
  background: rgba(16, 185, 129, 0.09);
  border: 1px solid rgba(16, 185, 129, 0.24);
  color: #047857;
  font-size: 11.5px;
  line-height: 1.45;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
html[data-agy-dark="1"] .agy-cc-baseline-banner {
  background: rgba(16, 185, 129, 0.13);
  border-color: rgba(16, 185, 129, 0.30);
  color: #6ee7b7;
}
.agy-cc-btn-xs {
  height: 24px;
  padding: 0 8px;
  border-radius: 7px;
  font-size: 11px;
}

.agy-cc-btn {
  height: 28px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid var(--gs-line, rgba(15, 23, 42, 0.14));
  background: rgba(255, 255, 255, 0.65);
  color: var(--gs-ink, #1b1f24);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, opacity 0.12s ease;
}
html[data-agy-dark="1"] .agy-cc-btn {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.14);
  color: var(--gs-ink, #eef1f6);
}
.agy-cc-btn:hover:not(:disabled) {
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
}
.agy-cc-btn.primary {
  position: relative;
  overflow: hidden;
  background: #18181b;
  border-color: rgba(24, 24, 27, 0.9);
  color: #fafafa;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.14);
}
.agy-cc-btn.primary::after {
  content: "";
  position: absolute;
  left: 16%;
  right: 16%;
  bottom: 0;
  height: 1.5px;
  border-radius: 999px;
  background: linear-gradient(90deg, #e11d48 0%, #9333ea 52%, #38bdf8 100%);
  opacity: 0.72;
  transition: opacity 0.16s ease, left 0.16s ease, right 0.16s ease;
}
html[data-agy-theme="codex"]:not([data-agy-dark="1"]) .agy-cc-btn.primary {
  background: #18181b;
  color: #fafafa;
}
html[data-agy-theme="codex"][data-agy-dark="1"] .agy-cc-btn.primary,
html[data-agy-theme="off"][data-agy-dark="1"] .agy-cc-btn.primary,
html[data-agy-dark="1"] .agy-cc-btn.primary {
  background: #f4f4f5;
  border-color: rgba(255, 255, 255, 0.85);
  color: #18181b;
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.28);
}
.agy-cc-btn.primary:hover:not(:disabled) {
  opacity: 0.94;
}
.agy-cc-btn.primary:hover:not(:disabled)::after {
  left: 8%;
  right: 8%;
  opacity: 1;
}
html[data-agy-theme="codex"][data-agy-dark="1"] .agy-cc-btn.primary:hover:not(:disabled),
html[data-agy-theme="off"][data-agy-dark="1"] .agy-cc-btn.primary:hover:not(:disabled),
html[data-agy-dark="1"] .agy-cc-btn.primary:hover:not(:disabled) {
  color: #09090b;
}
.agy-cc-btn.danger-soft {
  background: rgba(220, 38, 38, 0.11);
  border-color: rgba(220, 38, 38, 0.28);
  color: #dc2626;
}
html[data-agy-dark="1"] .agy-cc-btn.danger-soft {
  color: #fca5a5;
}
.agy-cc-btn:disabled {
  opacity: 0.52;
  cursor: not-allowed;
}

.agy-cc-switch {
  position: relative;
  box-sizing: border-box;
  width: 38px;
  height: 22px;
  border-radius: 999px;
  border: 1px solid rgba(15, 23, 42, 0.10);
  background: rgba(15, 23, 42, 0.13);
  box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.08);
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 0.26s cubic-bezier(0.22, 1, 0.36, 1), background 0.26s ease, border-color 0.26s ease, box-shadow 0.26s ease;
}
html[data-agy-dark="1"] .agy-cc-switch {
  border-color: rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.14);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.34);
}
.agy-cc-switch::after {
  content: "";
  position: absolute;
  top: 2px;
  left: 2px;
  width: 16px;
  height: 16px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.22), 0 0 0 0.5px rgba(15, 23, 42, 0.05);
  transform: translate3d(0, 0, 0);
  transition: transform 0.34s cubic-bezier(0.34, 1.38, 0.50, 1), width 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform, width;
}
.agy-cc-switch:active::after {
  width: 20px;
}
.agy-cc-switch:hover:not([aria-checked="true"]) {
  background: rgba(15, 23, 42, 0.19);
}
html[data-agy-dark="1"] .agy-cc-switch:hover:not([aria-checked="true"]) {
  background: rgba(255, 255, 255, 0.21);
}
.agy-cc-switch[aria-checked="true"] {
  background: #18181b;
  border-color: rgba(139, 92, 246, 0.38);
  box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.10), inset 0 1px 1px rgba(255, 255, 255, 0.08);
}
html[data-agy-dark="1"] .agy-cc-switch[aria-checked="true"],
html[data-agy-theme="codex"][data-agy-dark="1"] .agy-cc-switch[aria-checked="true"],
html[data-agy-theme="off"][data-agy-dark="1"] .agy-cc-switch[aria-checked="true"] {
  background: linear-gradient(95deg, rgba(190, 24, 93, 0.85) 0%, rgba(139, 92, 246, 0.88) 54%, rgba(56, 189, 248, 0.90) 100%);
  border-color: transparent;
  box-shadow: 0 0 12px -2px rgba(139, 92, 246, 0.42);
}
.agy-cc-switch[aria-checked="true"]::after {
  transform: translate3d(16px, 0, 0);
}
.agy-cc-switch[aria-checked="true"]:active::after {
  transform: translate3d(12px, 0, 0);
}
.agy-cc-switch[data-busy="1"] {
  cursor: wait;
}

.agy-cc-preset-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}
.agy-cc-preset-pill {
  height: 28px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--gs-line, rgba(15, 23, 42, 0.13));
  background: rgba(255, 255, 255, 0.56);
  color: var(--gs-ink, #1b1f24);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  transition: background-color 0.18s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.18s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), color 0.18s ease;
}
.agy-cc-preset-pill:active,
.agy-cc-scope-chip:active,
.agy-cc-btn:active:not(:disabled),
.agy-cc-btn-add:active,
.agy-cc-link-pill:active,
.agy-cc-icon-mini:active {
  transform: scale3d(0.955, 0.955, 1);
}
html[data-agy-dark="1"] .agy-cc-preset-pill {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.12);
  color: var(--gs-ink, #eef1f6);
}
.agy-cc-preset-pill.active {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.13));
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
}
.agy-cc-preset-del {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  font-size: 11px;
  opacity: 0.6;
}
.agy-cc-preset-del:hover {
  opacity: 1;
  background: rgba(220, 38, 38, 0.16);
  color: #dc2626;
}
.agy-cc-preset-save-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  width: 100%;
  margin-top: 2px;
}

.agy-cc-row-card {
  border-radius: 10px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.48);
  border: 1px solid rgba(15, 23, 42, 0.075);
  margin-bottom: 8px;
  transition: border-color 0.14s ease, background-color 0.14s ease;
}
.agy-cc-row-card:last-child {
  margin-bottom: 0;
}
.agy-cc-row-card:hover {
  border-color: rgba(15, 23, 42, 0.14);
}
.agy-cc-row-card.is-highlighted {
  border-color: #dc2626;
  box-shadow: 0 0 0 2px rgba(220, 38, 38, 0.18);
}
html[data-agy-dark="1"] .agy-cc-row-card {
  background: rgba(255, 255, 255, 0.038);
  border-color: rgba(255, 255, 255, 0.085);
}
html[data-agy-dark="1"] .agy-cc-row-card:hover {
  border-color: rgba(255, 255, 255, 0.16);
}
.agy-cc-row-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.agy-cc-row-left {
  min-width: 0;
  flex: 1 1 190px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.agy-cc-row-title-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}
.agy-cc-row-name {
  font-weight: 700;
  font-size: 12.5px;
  word-break: break-word;
}
.agy-cc-row-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-left: auto;
  max-width: 100%;
}
/* Tidy 2-Line Row Layout for Controls CRUD */
.agy-cc-row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: nowrap;
}
.agy-cc-row-title-btn {
  appearance: none;
  border: none;
  background: transparent;
  padding: 0;
  margin: 0;
  min-width: 0;
  flex: 1 1 auto;
  text-align: left;
  font-weight: 700;
  font-size: 12.5px;
  line-height: 1.35;
  color: var(--gs-ink, #1b1f24);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.12s ease;
}
.agy-cc-row-title-btn:hover {
  color: var(--gs-accent, #1a73e8);
}
.agy-cc-row-ops {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex-shrink: 0;
}
.agy-cc-icon-mini {
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 7px;
  border: 1px solid transparent;
  background: rgba(128, 138, 155, 0.10);
  color: var(--gs-ink-2, #525d6d);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  line-height: 1;
  transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
}
html[data-agy-dark="1"] .agy-cc-icon-mini {
  background: rgba(255, 255, 255, 0.06);
  color: rgba(226, 232, 240, 0.78);
}
.agy-cc-icon-mini:hover {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.13));
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
}
.agy-cc-row-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px 8px;
  flex-wrap: wrap;
  margin-top: 7px;
}
.agy-cc-meta-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  min-width: 0;
}
.agy-cc-meta-actions {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: auto;
  flex-shrink: 0;
}
.agy-cc-link-pill {
  height: 22px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid rgba(128, 138, 155, 0.22);
  background: transparent;
  color: var(--gs-ink-2, #525d6d);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
  transition: border-color 0.12s ease, color 0.12s ease, background-color 0.12s ease;
}
html[data-agy-dark="1"] .agy-cc-link-pill {
  border-color: rgba(255, 255, 255, 0.13);
  color: rgba(226, 232, 240, 0.80);
}
.agy-cc-link-pill:hover {
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.10));
}
.agy-cc-link-pill.danger {
  border-color: rgba(220, 38, 38, 0.30);
  background: rgba(220, 38, 38, 0.09);
  color: #dc2626;
}
html[data-agy-dark="1"] .agy-cc-link-pill.danger {
  color: #fca5a5;
}
.agy-cc-head-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.agy-cc-btn-add {
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid rgba(15, 23, 42, 0.12);
  background: rgba(255, 255, 255, 0.78);
  color: #0f172a;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
}
html[data-agy-dark="1"] .agy-cc-btn-add {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.14);
  color: #f1f5f9;
}
.agy-cc-btn-add:hover {
  background: #0f172a;
  border-color: #0f172a;
  color: #ffffff;
}
html[data-agy-dark="1"] .agy-cc-btn-add:hover,
html[data-agy-theme="codex"][data-agy-dark="1"] .agy-cc-btn-add:hover,
html[data-agy-theme="off"][data-agy-dark="1"] .agy-cc-btn-add:hover {
  background: #f8fafc;
  border-color: #f8fafc;
  color: #0f172a;
}
.agy-cc-subhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 12px 0 7px;
  padding-top: 10px;
  border-top: 1px dashed rgba(128, 138, 155, 0.22);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--gs-ink-2, #525d6d);
}
/* Search & Scope Filter Bar */
.agy-cc-filter-card {
  padding: 10px 12px;
}
.agy-cc-search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.agy-cc-search-icon {
  position: absolute;
  left: 10px;
  font-size: 12px;
  opacity: 0.55;
  pointer-events: none;
}
.agy-cc-search-input {
  width: 100%;
  height: 30px;
  padding: 0 28px 0 28px;
  border-radius: 8px;
  border: 1px solid var(--gs-line, rgba(15, 23, 42, 0.12));
  background: rgba(255, 255, 255, 0.72);
  color: var(--gs-ink, #1b1f24);
  font-size: 12px;
  outline: none;
  transition: border-color 0.14s ease;
}
html[data-agy-dark="1"] .agy-cc-search-input {
  background: rgba(15, 18, 26, 0.65);
  border-color: rgba(255, 255, 255, 0.12);
  color: var(--gs-ink, #eef1f6);
}
.agy-cc-search-input:focus {
  border-color: var(--gs-accent, #1a73e8);
}
.agy-cc-search-clear {
  position: absolute;
  right: 6px;
  width: 18px;
  height: 18px;
  border: none;
  border-radius: 50%;
  background: rgba(128, 138, 155, 0.20);
  color: var(--gs-ink, #1b1f24);
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.agy-cc-scope-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 8px;
}
.agy-cc-scope-chip {
  height: 22px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid transparent;
  background: rgba(128, 138, 155, 0.11);
  color: var(--gs-ink-2, #525d6d);
  font-size: 10.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease;
}
html[data-agy-dark="1"] .agy-cc-scope-chip {
  background: rgba(255, 255, 255, 0.06);
  color: rgba(226, 232, 240, 0.78);
}
.agy-cc-scope-chip.active {
  background: var(--gs-accent-soft, rgba(26, 115, 232, 0.15));
  border-color: var(--gs-accent, #1a73e8);
  color: var(--gs-accent, #1a73e8);
}
html[data-agy-dark="1"] .agy-cc-scope-chip.active {
  background: rgba(96, 165, 250, 0.18);
  border-color: rgba(96, 165, 250, 0.50);
  color: #93c5fd;
}
/* Slide-Over CRUD Editor Sheet (Full-width inside Drawer — Zero Crowding!) */
.agy-cc-crud-sheet {
  position: absolute;
  inset: 0;
  z-index: 30;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background: var(--gs-bg, #f8fafc);
  transform: translate3d(102%, 0, 0);
  opacity: 0;
  pointer-events: none;
  will-change: transform, opacity;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
}
.agy-cc-crud-sheet *,
.agy-cc-crud-sheet *::before,
.agy-cc-crud-sheet *::after {
  box-sizing: border-box;
}
html[data-agy-theme="claude"]:not([data-agy-dark="1"]) .agy-cc-crud-sheet {
  background: #faf6f0;
}
html[data-agy-dark="1"] .agy-cc-crud-sheet {
  background: #141720;
}
.agy-cc-crud-sheet.open {
  transform: translate3d(0, 0, 0);
  opacity: 1;
  pointer-events: auto;
}
.agy-cc-sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid rgba(15, 23, 42, 0.08);
  flex-shrink: 0;
}
html[data-agy-dark="1"] .agy-cc-sheet-head {
  border-bottom-color: rgba(255, 255, 255, 0.09);
}
.agy-cc-sheet-head-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.agy-cc-sheet-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--gs-ink, #1b1f24);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.agy-cc-sheet-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 15px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.agy-cc-sheet-body::-webkit-scrollbar {
  width: 6px;
}
.agy-cc-sheet-body::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgba(128, 138, 155, 0.28);
}
.agy-cc-sheet-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 11px 14px;
  border-top: 1px solid rgba(15, 23, 42, 0.08);
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.55);
}
html[data-agy-dark="1"] .agy-cc-sheet-foot {
  border-top-color: rgba(255, 255, 255, 0.09);
  background: rgba(255, 255, 255, 0.025);
}
.agy-cc-sheet-foot-right {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-left: auto;
}
.agy-cc-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.agy-cc-field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.agy-cc-field-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--gs-ink, #1b1f24);
}
.agy-cc-field-hint {
  font-size: 10.5px;
  line-height: 1.4;
  color: var(--gs-ink-3, #64748b);
}
.agy-cc-sheet-textarea {
  width: 100%;
  min-height: 210px;
  padding: 10px 11px;
  border-radius: 9px;
  border: 1px solid var(--gs-line, rgba(15, 23, 42, 0.14));
  background: rgba(255, 255, 255, 0.78);
  color: var(--gs-ink, #1b1f24);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.55;
  resize: vertical;
  outline: none;
}
html[data-agy-dark="1"] .agy-cc-sheet-textarea {
  background: rgba(9, 12, 18, 0.72);
  border-color: rgba(255, 255, 255, 0.14);
  color: var(--gs-ink, #eef1f6);
}
.agy-cc-sheet-textarea:focus {
  border-color: var(--gs-accent, #1a73e8);
}
.agy-cc-sheet-textarea.compact {
  min-height: 76px;
}
.agy-cc-sheet-path {
  padding: 7px 10px;
  border-radius: 8px;
  background: rgba(128, 138, 155, 0.09);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: var(--gs-ink-2, #525d6d);
  word-break: break-all;
}
.agy-cc-sheet-summary {
  padding: 10px 11px;
  border-radius: 9px;
  background: rgba(128, 138, 155, 0.08);
  border: 1px solid rgba(128, 138, 155, 0.16);
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 11.5px;
}
.agy-cc-sheet-error {
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(220, 38, 38, 0.10);
  border: 1px solid rgba(220, 38, 38, 0.28);
  color: #dc2626;
  font-size: 11.5px;
  line-height: 1.45;
}
html[data-agy-dark="1"] .agy-cc-sheet-error {
  color: #fca5a5;
}
.agy-cc-btn.danger-solid {
  background: #dc2626;
  border-color: transparent;
  color: #ffffff;
}
.agy-cc-btn.danger-solid:hover:not(:disabled) {
  opacity: 0.90;
  color: #ffffff;
}
.agy-cc-check-row {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  color: var(--gs-ink, #1b1f24);
  cursor: pointer;
}
.agy-cc-tools-drawer {
  margin-top: 9px;
  padding-top: 9px;
  border-top: 1px dashed rgba(128, 138, 155, 0.25);
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 6px;
}
.agy-cc-tool-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 7px;
  background: rgba(128, 138, 155, 0.07);
  font-size: 11.5px;
  cursor: pointer;
  min-width: 0;
}
.agy-cc-tool-item label {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex: 1;
  cursor: pointer;
}
.agy-cc-tool-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.agy-cc-bomb-box {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(220, 38, 38, 0.09);
  border: 1px solid rgba(220, 38, 38, 0.26);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 7px;
  font-size: 11.5px;
  color: #b91c1c;
  word-break: break-word;
}
.agy-cc-bomb-box .agy-cc-btn {
  align-self: flex-end;
}
html[data-agy-dark="1"] .agy-cc-bomb-box {
  color: #fca5a5;
}
.agy-cc-platform-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  padding: 9px 12px;
  border-radius: 10px;
  background: rgba(128, 138, 155, 0.07);
  font-size: 11.5px;
  color: var(--gs-ink-2, #525d6d);
}
.agy-cc-platform-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.agy-cc-plat-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #94a3b8;
}
.agy-cc-plat-dot.active { background: #10b981; }
.agy-cc-plat-dot.detected { background: #3b82f6; }
.agy-cc-notice-card code {
  padding: 1px 5px;
  border-radius: 5px;
  background: rgba(146, 64, 14, 0.10);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  word-break: break-all;
}
html[data-agy-dark="1"] .agy-cc-notice-card code {
  background: rgba(252, 211, 77, 0.14);
}
.agy-cc-diag-box {
  margin-top: 10px;
  border-radius: 10px;
  border: 1px solid rgba(15, 23, 42, 0.09);
  background: rgba(128, 138, 155, 0.06);
  font-size: 11.5px;
  color: var(--gs-ink-2, #525d6d);
}
html[data-agy-dark="1"] .agy-cc-diag-box {
  border-color: rgba(255, 255, 255, 0.10);
  background: rgba(255, 255, 255, 0.035);
}
.agy-cc-diag-summary {
  padding: 8px 11px;
  cursor: pointer;
  user-select: none;
  font-weight: 600;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  list-style: none;
}
.agy-cc-diag-summary::-webkit-details-marker {
  display: none;
}
.agy-cc-diag-summary::before {
  content: "▸";
  font-size: 10px;
  opacity: 0.7;
  transition: transform 0.14s ease;
}
.agy-cc-diag-box[open] > .agy-cc-diag-summary::before {
  transform: rotate(90deg);
}
.agy-cc-diag-err-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(220, 38, 38, 0.13);
  color: #dc2626;
  font-size: 10.5px;
  font-weight: 700;
}
html[data-agy-dark="1"] .agy-cc-diag-err-badge {
  background: rgba(248, 113, 113, 0.20);
  color: #fca5a5;
}
.agy-cc-diag-body {
  padding: 0 11px 10px;
  border-top: 1px dashed rgba(128, 138, 155, 0.22);
}
.agy-cc-diag-sub {
  margin: 8px 0 4px;
  font-size: 11px;
  font-weight: 700;
  color: var(--gs-ink, #1b1f24);
}
.agy-cc-diag-list {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.agy-cc-diag-path,
.agy-cc-diag-err {
  font-size: 11px;
  line-height: 1.4;
  word-break: break-all;
}
.agy-cc-diag-path code,
.agy-cc-diag-err code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10.5px;
}
.agy-cc-diag-err {
  color: #dc2626;
}
html[data-agy-dark="1"] .agy-cc-diag-err {
  color: #fca5a5;
}

.agy-cc-ws-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.agy-cc-ws-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
}
.agy-cc-input {
  height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--gs-line, rgba(15, 23, 42, 0.14));
  background: rgba(255, 255, 255, 0.72);
  color: var(--gs-ink, #1b1f24);
  font-size: 12px;
  outline: none;
  min-width: 0;
  flex: 1 1 160px;
}
.agy-cc-input.full {
  width: 100%;
  flex: 0 0 auto;
}
html[data-agy-dark="1"] .agy-cc-input {
  background: rgba(15, 18, 26, 0.65);
  border-color: rgba(255, 255, 255, 0.14);
  color: var(--gs-ink, #eef1f6);
}
.agy-cc-input:focus {
  border-color: var(--gs-accent, #1a73e8);
}
.agy-cc-ws-picker {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.agy-cc-ws-picker-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--gs-ink-2, #525d6d);
  white-space: nowrap;
}
.agy-cc-select {
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  border: 1px solid var(--gs-line, rgba(15, 23, 42, 0.14));
  background: rgba(255, 255, 255, 0.72);
  color: var(--gs-ink, #1b1f24);
  font-size: 11.5px;
  outline: none;
  min-width: 0;
  flex: 1 1 180px;
  cursor: pointer;
}
html[data-agy-dark="1"] .agy-cc-select {
  background: rgba(15, 18, 26, 0.65);
  border-color: rgba(255, 255, 255, 0.14);
  color: var(--gs-ink, #eef1f6);
}
.agy-cc-select:focus {
  border-color: var(--gs-accent, #1a73e8);
}
.agy-cc-textarea {
  width: 100%;
  min-height: 84px;
  max-height: 180px;
  padding: 8px 10px;
  border-radius: 9px;
  border: 1px solid var(--gs-line, rgba(15, 23, 42, 0.14));
  background: rgba(255, 255, 255, 0.72);
  color: var(--gs-ink, #1b1f24);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.45;
  resize: vertical;
  outline: none;
}
html[data-agy-dark="1"] .agy-cc-textarea {
  background: rgba(15, 18, 26, 0.65);
  border-color: rgba(255, 255, 255, 0.14);
  color: var(--gs-ink, #eef1f6);
}
.agy-cc-diff-box {
  margin-top: 8px;
  padding: 9px 11px;
  border-radius: 9px;
  background: rgba(15, 23, 42, 0.05);
  border: 1px solid rgba(15, 23, 42, 0.08);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 160px;
  overflow-y: auto;
  color: var(--gs-ink, #1b1f24);
}
html[data-agy-dark="1"] .agy-cc-diff-box {
  background: rgba(0, 0, 0, 0.34);
  border-color: rgba(255, 255, 255, 0.10);
  color: var(--gs-ink, #eef1f6);
}
.agy-cc-seg-group {
  display: inline-flex;
  padding: 2px;
  border-radius: 999px;
  background: rgba(128, 138, 155, 0.12);
  gap: 2px;
}
.agy-cc-seg-btn {
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--gs-ink-2, #525d6d);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}
.agy-cc-seg-btn.active {
  background: var(--gs-accent, #1a73e8);
  color: #ffffff;
}
html[data-agy-theme="codex"][data-agy-dark="1"] .agy-cc-seg-btn.active,
html[data-agy-theme="off"][data-agy-dark="1"] .agy-cc-seg-btn.active {
  background: #f3f3f6;
  color: #111113;
}
.agy-cc-toast {
  position: absolute;
  left: 50%;
  bottom: 16px;
  z-index: 5;
  max-width: calc(100% - 28px);
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(17, 24, 39, 0.92);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  pointer-events: none;
  opacity: 0;
  transform: translate3d(-50%, 8px, 0);
  transition: opacity 0.16s ease, transform 0.16s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.agy-cc-toast.show {
  opacity: 1;
  transform: translate3d(-50%, 0, 0);
}
`;

// ==================== Part 3: 120Hz Pure-GPU Full-Border Desk Companion + Dual-Source Live Speed ====================

const IDLE_LINES = ['在呢，随时吩咐', '今天想推进哪件事？', '我在桌边巡逻守着啦', '有活随时叫我'];
const WRITE_LINES = ['嘘，正在伏案构思…', '刷刷记笔记中', '马上理出头绪啦'];
const LAPTOP_LINES = ['键盘都要敲火星子啦', '正在调工具跑任务…', '代码与命令飞速处理中'];
const DONE_LINES = ['办妥啦！', '搞定收工～', '全部给你弄好啦'];
const CELEBRATE_LINES = ['360° 转圈庆祝一下！✦', '哈基米托马斯回旋～', '转圈跳舞，干劲满满！'];
const SLEEPY_LINES = ['趴桌眯一小会儿…', '叫我就立马醒', '呼噜…轻轻待机中'];

const POSE_KEYS = ['idle', 'laptop1', 'laptop2', 'write1', 'write2', 'done', 'sleepy'];
let poseUrls = null;

function buildPoseObjectUrls() {
  if (poseUrls) return poseUrls;
  poseUrls = {};
  if (!POSES) return poseUrls;
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const key = POSE_KEYS[i];
    const dataUri = POSES[key];
    if (!dataUri) continue;
    try {
      const comma = dataUri.indexOf(',');
      if (comma !== -1 && dataUri.startsWith('data:image/')) {
        const mimeMatch = dataUri.slice(5, comma).split(';')[0] || 'image/png';
        const bin = atob(dataUri.slice(comma + 1));
        const bytes = new Uint8Array(bin.length);
        for (let j = 0; j < bin.length; j++) bytes[j] = bin.charCodeAt(j);
        poseUrls[key] = URL.createObjectURL(new Blob([bytes], { type: mimeMatch }));
      } else {
        poseUrls[key] = dataUri;
      }
    } catch (_) {
      poseUrls[key] = dataUri;
    }
  }
  return poseUrls;
}

let stageEl = null;
let spriteEl = null;
let auraEl = null;
let bodyEl = null;
let shadowEl = null;
let fxEl = null;
let sprintBarEl = null;
let sprintCometEl = null;
let sprintRippleEl = null;
let lastSprintComposerEl = null;
let lastSprintFacing = 1;
let busyStepsBaseline = 0;
let lastWuhunAutoAt = 0;
let wuhunState = {
  active: false,
  shattered: false,
  shatterStartMs: 0,
  cutsceneRafId: 0,
  cracks: [],
  shards: [],
  impactX: 0,
  impactY: 0,
  healProgress: 0,
  healing: false,
  rafId: 0,
  mouseX: 0,
  mouseY: 0,
  timers: [],
  clonesUntil: 0,
  clonesTimer: 0
};
let poseLayers = {};
let activePoseKey = 'idle';
let pillEl = null;
let pillTextEl = null;
let pillRateEl = null;
let sayEl = null;
let sayTimer = 0;
let sayVisible = false;
let saySize = { w: 120, h: 30 };

let currentMode = 'idle'; // 'idle' | 'write' | 'laptop' | 'done' | 'sleepy'
let animToggle = false;
let animTimer = 0;
let wasBusy = false;
let busyStartedAt = 0;
let composerResizeObs = null;
let lastObservedComposer = null;
const scrollPaddedComposers = new WeakSet();
let layoutRafId = 0;
let lastBusyCheckTs = 0;
let busyCheckTimer = 0;
let donePillUntil = 0;
let donePillTimer = 0;
let doneModeResetTimer = 0;
let fxClearTimer = 0;

// Cached composer border geometry (updated ONLY by ResizeObserver / resize / collapse — NEVER read in rAF!)
const museGeom = {
  visible: false,
  composerLeft: 0,
  composerRight: 0,
  composerWidth: 0,
  composerTop: 0,
  winW: 1200,
  winH: 800,
  imgW: 110,
  imgH: 90,
  stageW: 110,
  stageH: 90,
  baseY: -9999,
  minX: 0,
  maxX: 0,
  centerX: 0,
  collapsedX: 0
};

// Pure-GPU 120Hz motion state
const museMotion = {
  rafId: 0,
  lastTs: 0,
  x: 0,
  y: 0,
  hasX: false,
  hasY: false,
  targetX: 0,
  facing: 1,
  pillLeft: false,
  action: 'stand', // 'stand' | 'walk' | 'spin' | 'dance' | 'victory' | 'supervise'
  actionStartMs: 0,
  actionDurationMs: 0,
  spinGlideVx: 0,
  spinResumeWalk: false,
  hopStartMs: 0,
  nextWalkAt: 0,
  nextWorkScootAt: 0,
  nextRunSpinAt: 0,
  nextTrickAt: 0,
  reducedMotion: false,
  lastStageTx: -99999,
  lastStageTy: -99999
};

// Dual-source real-time speed state (gemini-pulse telemetry + live DOM streaming estimator)
const liveSpeed = {
  domTimer: 0,
  lastBlock: null,
  lastLen: 0,
  lastSampleTs: 0,
  domEma: 0,
  domUpdatedAt: 0,
  telLatest: 0,
  telAvg: 0,
  telSteps: 0,
  telUpdatedAt: 0,
  lastValidRate: 0,
  lastCompletedRate: 0
};

function isReducedMotionPreferred() {
  try {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (_) {
    return false;
  }
}

function estimateTokensFromChars(sample, deltaChars) {
  if (deltaChars <= 0) return 0;
  let cjk = 0;
  const checkLen = Math.min(sample.length, 160);
  for (let i = 0; i < checkLen; i++) {
    const code = sample.charCodeAt(i);
    if (code >= 0x4e00 && code <= 0x9fff) cjk++;
  }
  const cjkRatio = checkLen > 0 ? (cjk / checkLen) : 0.35;
  const charsPerTok = 3.7 - cjkRatio * 2.25; // ~1.45 chars/tok for Chinese, ~3.7 for English/code
  return deltaChars / Math.max(1.3, charsPerTok);
}

function sampleDomStreamingSpeed() {
  if (document.hidden || !isBusy()) return;
  let last = null;
  const blocks = collectConversationResponseBlocks();
  if (blocks.length) {
    last = blocks[blocks.length - 1];
  } else {
    const main = document.querySelector('main');
    if (main) last = main;
  }
  if (!last || !last.isConnected) return;
  const text = last.textContent || '';
  const len = text.length;
  const now = performance.now();

  if (liveSpeed.lastBlock !== last || len < liveSpeed.lastLen) {
    liveSpeed.lastBlock = last;
    liveSpeed.lastLen = len;
    liveSpeed.lastSampleTs = now;
    return;
  }

  const dtSec = (now - liveSpeed.lastSampleTs) / 1000;
  const deltaChars = len - liveSpeed.lastLen;
  liveSpeed.lastLen = len;
  liveSpeed.lastSampleTs = now;

  if (dtSec >= 0.22 && deltaChars >= 3) {
    const tail = text.slice(Math.max(0, len - Math.min(deltaChars, 160)));
    const deltaTok = estimateTokensFromChars(tail, deltaChars);
    const instant = Math.max(1, Math.min(320, deltaTok / dtSec));
    liveSpeed.domEma = liveSpeed.domEma > 0
      ? (liveSpeed.domEma * 0.58 + instant * 0.42)
      : instant;
    liveSpeed.domUpdatedAt = Date.now();
    liveSpeed.lastValidRate = liveSpeed.domEma;
    refreshMusePillRate();
  } else if (liveSpeed.domUpdatedAt > 0 && (Date.now() - liveSpeed.domUpdatedAt) > 2600) {
    // Gentle decay when paused between tool calls
    liveSpeed.domEma *= 0.86;
    if (liveSpeed.domEma < 1.5) liveSpeed.domEma = 0;
  }
}

function startDomSpeedSampler() {
  if (liveSpeed.domTimer || document.hidden) return;
  liveSpeed.lastBlock = null;
  liveSpeed.lastLen = 0;
  liveSpeed.lastSampleTs = performance.now();
  liveSpeed.domTimer = window.setInterval(sampleDomStreamingSpeed, 450);
}

function stopDomSpeedSampler() {
  if (liveSpeed.domTimer) {
    window.clearInterval(liveSpeed.domTimer);
    liveSpeed.domTimer = 0;
  }
}

function onTelemetrySpeedUpdate(payload) {
  const m = payload && payload.metrics;
  if (!m) return;
  const latest = Number(m.latestStepTokPerSec || 0);
  const avg = Number(m.avgTokPerSec || 0);
  const steps = Number(m.steps || 0);
  const stepAdvanced = steps > liveSpeed.telSteps;
  if (steps > 0) liveSpeed.telSteps = steps;
  if (latest > 0) {
    liveSpeed.telLatest = latest;
    if (stepAdvanced || liveSpeed.telUpdatedAt === 0) {
      liveSpeed.telUpdatedAt = Date.now();
    }
    liveSpeed.lastValidRate = latest;
    if (!wasBusy && Date.now() < donePillUntil) {
      liveSpeed.lastCompletedRate = latest;
    }
  }
  if (avg > 0) {
    liveSpeed.telAvg = avg;
    if (!liveSpeed.lastValidRate) liveSpeed.lastValidRate = avg;
  }
  refreshMusePillRate();
}

function getLiveTokenSpeed(preferCompleted = false) {
  const now = Date.now();
  const domFresh = liveSpeed.domEma >= 2 && (now - liveSpeed.domUpdatedAt) < 3200;
  const telFresh = liveSpeed.telLatest >= 2 && (now - liveSpeed.telUpdatedAt) < 8000;

  if (preferCompleted) {
    if (liveSpeed.lastCompletedRate >= 2) return Math.round(liveSpeed.lastCompletedRate);
    if (liveSpeed.telLatest >= 2) return Math.round(liveSpeed.telLatest);
    if (liveSpeed.domEma >= 2) return Math.round(liveSpeed.domEma);
    if (liveSpeed.telAvg >= 2) return Math.round(liveSpeed.telAvg);
    return liveSpeed.lastValidRate >= 2 ? Math.round(liveSpeed.lastValidRate) : 0;
  }

  if (domFresh && telFresh) {
    return Math.round(liveSpeed.domEma * 0.65 + liveSpeed.telLatest * 0.35);
  }
  if (domFresh) return Math.round(liveSpeed.domEma);
  if (liveSpeed.telLatest >= 2) return Math.round(liveSpeed.telLatest);
  if (liveSpeed.telAvg >= 2) return Math.round(liveSpeed.telAvg);
  if (liveSpeed.lastValidRate >= 2) return Math.round(liveSpeed.lastValidRate);
  if (liveSpeed.lastCompletedRate >= 2) return Math.round(liveSpeed.lastCompletedRate);
  return 0;
}

function refreshMusePillRate() {
  if (!pillEl || !pillRateEl) return;
  const working = currentMode === 'laptop' || currentMode === 'write';
  const holdingDone = !working && Date.now() < donePillUntil;
  if (!working && !holdingDone) {
    pillEl.classList.remove('show', 'is-done');
    return;
  }
  const rate = getLiveTokenSpeed(holdingDone);
  if (rate > 0) {
    const rateTxt = '⚡ ' + rate + ' t/s';
    if (pillRateEl.textContent !== rateTxt) pillRateEl.textContent = rateTxt;
    pillRateEl.classList.add('has-rate');
  } else if (working) {
    const warmTxt = '⚡ 冲刺中';
    if (pillRateEl.textContent !== warmTxt) pillRateEl.textContent = warmTxt;
    pillRateEl.classList.add('has-rate');
  } else {
    pillRateEl.textContent = '';
    pillRateEl.classList.remove('has-rate');
  }
  if (holdingDone && pillTextEl) {
    if (pillTextEl.textContent !== '完成') pillTextEl.textContent = '完成';
    pillEl.classList.add('show', 'is-done');
  } else if (working) {
    pillEl.classList.add('show');
    pillEl.classList.remove('is-done');
  }
}

function hasVisibleStopButtonInComposer(composer) {
  if (!composer) return false;
  if (composer.querySelector('button[data-testid="input-stop-button"], button[data-testid*="stop-button"], button[data-testid*="cancel-button"]')) {
    return true;
  }
  const btns = composer.querySelectorAll('button, [role="button"]');
  for (let i = 0; i < btns.length; i++) {
    const b = btns[i];
    if (isOwnControlElement(b)) continue;
    const meta = (
      (b.getAttribute('aria-label') || '') + ' ' +
      (b.getAttribute('title') || '') + ' ' +
      (b.getAttribute('data-tooltip-id') || '') + ' ' +
      (b.getAttribute('data-testid') || '')
    );
    if (/\b(stop|cancel|abort|interrupt)\b|停止|取消|中断/i.test(meta)) {
      const r = b.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return true;
    }
    // Detect Antigravity's crimson/red square stop icon inside the rightmost action button
    const rect = b.querySelector('svg rect');
    if (rect && !b.querySelector('svg line, svg polyline')) {
      const cls = String(b.className || '') + ' ' + String(rect.getAttribute('class') || '') + ' ' + String(rect.getAttribute('fill') || '');
      const hasRedHint = /red|rose|crimson|destructive|danger|#(?:ef4444|dc2626|e11d48|f43f5e|ea4335)/i.test(cls);
      const rw = parseFloat(rect.getAttribute('width') || '0');
      const rh = parseFloat(rect.getAttribute('height') || '0');
      const isSquare = rw > 0 && rh > 0 && Math.abs(rw - rh) <= 2.5;
      if (hasRedHint || (isSquare && i >= btns.length - 2)) {
        const r = b.getBoundingClientRect();
        if (r.width >= 20 && r.height >= 20) {
          if (hasRedHint) return true;
          try {
            const fill = window.getComputedStyle(rect).fill || window.getComputedStyle(b).color || '';
            const m = fill.match(/rgb\(\s*(\d+),\s*(\d+),\s*(\d+)/i);
            if (m && Number(m[1]) >= 170 && Number(m[2]) <= 115 && Number(m[3]) <= 125) return true;
          } catch (_) {}
        }
      }
    }
  }
  return false;
}

function isBusy() {
  if (document.querySelector('button[data-testid="input-stop-button"], [data-testid="running-items-card"]')) return true;
  const composer = document.querySelector('.surface-composer');
  if (hasVisibleStopButtonInComposer(composer)) return true;
  if (window.__agyTelemetryRunning && (Date.now() - (window.__agyTelemetryRunningAt || 0)) < 12000) return true;
  if (liveSpeed.domUpdatedAt > 0 && (Date.now() - liveSpeed.domUpdatedAt) < 3200) return true;
  return false;
}

function detectWorkActivity() {
  let statusText = '';
  const scope = document.querySelector('main') || document.body;
  const candidates = scope.querySelectorAll('[data-testid*="status"], [data-testid*="focus"]');
  for (let i = candidates.length - 1; i >= 0; i--) {
    const el = candidates[i];
    if (isOwnControlElement(el)) continue;
    const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (t && t.length >= 2 && t.length <= 64) {
      statusText = t;
      break;
    }
  }

  const codeRx = /终端|命令|运行|执行|脚本|代码|修改|编辑|写入|构建|测试|搜索|排查|查看|读取|插件|部署|terminal|command|run|edit|write|file|search|build|test|mcp/i;
  const isCode = codeRx.test(statusText);

  let mode = isCode ? 'laptop' : 'write';
  if (!statusText && busyStartedAt > 0) {
    mode = (Math.floor((Date.now() - busyStartedAt) / 6500) % 2 === 0) ? 'write' : 'laptop';
  }

  let label = statusText;
  if (!label || label.length > 22) {
    label = mode === 'laptop' ? '正在敲电脑处理…' : '正在伏案构思…';
  }
  return { mode, label };
}

function applyPoseFrame() {
  if (!spriteEl) return;
  let key = 'idle';
  if (typeof superviseState !== 'undefined' && superviseState.active && superviseState.overridePose) {
    key = superviseState.overridePose;
  } else if (currentMode === 'laptop') {
    key = animToggle ? 'laptop2' : 'laptop1';
  } else if (currentMode === 'write') {
    key = animToggle ? 'write2' : 'write1';
  } else if (currentMode === 'done') {
    key = 'done';
  } else if (currentMode === 'sleepy') {
    key = 'sleepy';
  }
  if (!poseLayers[key]) key = 'idle';
  if (key !== activePoseKey) {
    if (poseLayers[activePoseKey]) poseLayers[activePoseKey].classList.remove('active');
    if (poseLayers[key]) poseLayers[key].classList.add('active');
    activePoseKey = key;
  }
}

function startAnimTimerIfVisible() {
  window.clearInterval(animTimer);
  animTimer = 0;
  if (document.hidden) return;
  if (currentMode === 'laptop' || currentMode === 'write') {
    const interval = currentMode === 'laptop' ? 135 : 165;
    animTimer = window.setInterval(() => {
      if (document.hidden) return;
      animToggle = !animToggle;
      applyPoseFrame();
    }, interval);
  }
}

function fireHakimiSparkles() {
  if (!fxEl || museMotion.reducedMotion) return;
  fxEl.classList.remove('celebrate');
  // Restart CSS animation on next microframe without forcing sync reflow
  window.requestAnimationFrame(() => {
    if (!fxEl) return;
    fxEl.classList.add('celebrate');
    window.clearTimeout(fxClearTimer);
    fxClearTimer = window.setTimeout(() => {
      if (fxEl) fxEl.classList.remove('celebrate');
    }, 1450);
  });
}

function triggerHakimiCelebration(kind, speakLine) {
  const now = performance.now();
  museMotion.action = kind === 'spin' ? 'spin' : 'victory';
  museMotion.actionStartMs = now;
  museMotion.actionDurationMs = kind === 'spin' ? 780 : 2900;
  museMotion.spinGlideVx = 0;
  museMotion.spinResumeWalk = false;
  museMotion.nextWalkAt = now + museMotion.actionDurationMs + 1400;
  museMotion.nextTrickAt = now + 11000 + Math.random() * 5000;
  if (spriteEl) spriteEl.classList.add('mode-spin');
  fireHakimiSparkles();
  ambientCelebrate();
  if (speakLine) say(speakLine, 2600);
  startMuseMotionLoop();
}

function setMuseMode(nextMode, statusLabel, opts) {
  const silentDone = Boolean(opts && opts.silentDone);
  if (currentMode !== nextMode) {
    currentMode = nextMode;
    animToggle = false;
    startAnimTimerIfVisible();
    applyPoseFrame();
    if (nextMode === 'done') ambientCelebrate();
  }

  const working = nextMode === 'laptop' || nextMode === 'write';
  if (spriteEl) {
    spriteEl.classList.toggle('mode-write', nextMode === 'write');
    spriteEl.classList.toggle('mode-laptop', nextMode === 'laptop');
    spriteEl.classList.toggle('mode-done', nextMode === 'done');
  }
  if (fxEl) {
    fxEl.classList.toggle('working', working);
  }
  if (working) {
    donePillUntil = 0;
    window.clearTimeout(donePillTimer);
    donePillTimer = 0;
    startDomSpeedSampler();
    if (!museMotion.nextWorkScootAt) {
      museMotion.nextWorkScootAt = performance.now() + 260;
    }
    if (pillEl && pillTextEl) {
      const label = statusLabel || (nextMode === 'laptop' ? '疯狂敲代码中…' : '全速思考撰稿…');
      if (pillTextEl.textContent !== label) pillTextEl.textContent = label;
    }
    refreshMusePillRate();
  } else {
    stopDomSpeedSampler();
    if (nextMode === 'done' && !silentDone) {
      donePillUntil = Date.now() + 6000;
      window.clearTimeout(donePillTimer);
      donePillTimer = window.setTimeout(() => {
        donePillUntil = 0;
        refreshMusePillRate();
      }, 6100);
      refreshMusePillRate();
    } else if (Date.now() >= donePillUntil) {
      refreshMusePillRate();
    }
  }

  if (nextMode === 'sleepy') {
    museMotion.action = 'stand';
  }
  startMuseMotionLoop();
}

function updateSayBubbleFromCache() {
  if (!sayEl || !sayVisible || !museGeom.visible) return;
  const cx = museMotion.x + museGeom.stageW / 2;
  const curBaseY = museMotion.hasY ? museMotion.y : museGeom.baseY;
  let left = cx - saySize.w / 2;
  left = Math.max(8, Math.min(museGeom.winW - saySize.w - 8, left));
  let top = curBaseY - saySize.h - 5;
  if (top < 40) top = curBaseY + museGeom.stageH + 6;
  sayEl.style.transform = 'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0)';
}

let alertClearTimer = 0;
const hakimiAlertCooldown = new Map();

function clearHakimiAlert() {
  window.clearTimeout(alertClearTimer);
  alertClearTimer = 0;
  if (spriteEl) spriteEl.removeAttribute('data-alert');
  if (stageEl) stageEl.removeAttribute('data-alert');
  if (sayEl && sayEl.getAttribute('data-alert') === '1') {
    sayEl.removeAttribute('data-alert');
    sayEl.style.pointerEvents = 'none';
    sayEl.onclick = null;
    sayVisible = false;
    sayEl.style.display = 'none';
  }
}

function say(text, ms, opts) {
  if (!sayEl || !stageEl) return;
  const isAlert = Boolean(opts && opts.isAlert);
  if (isAlert) {
    sayEl.setAttribute('data-alert', '1');
    sayEl.style.pointerEvents = 'auto';
    sayEl.innerHTML =
      '<span class="hakimi-say-txt">' + escHtml(text) + '</span>' +
      '<span class="hakimi-say-cta">' + escHtml((opts && opts.cta) || '点我看账单 →') + '</span>';
    sayEl.onclick = (e) => {
      e.stopPropagation();
      const targetTab = (opts && opts.tab) || 'overview';
      clearHakimiAlert();
      if (typeof openControlCenter === 'function') openControlCenter(targetTab);
    };
  } else {
    sayEl.removeAttribute('data-alert');
    sayEl.style.pointerEvents = 'none';
    sayEl.onclick = null;
    sayEl.textContent = text;
  }
  sayEl.style.display = 'block';
  sayVisible = true;
  // Measure once right when text changes (outside rAF!)
  saySize.w = sayEl.offsetWidth || 120;
  saySize.h = sayEl.offsetHeight || 30;
  updateSayBubbleFromCache();
  window.clearTimeout(sayTimer);
  sayTimer = window.setTimeout(() => {
    sayVisible = false;
    if (sayEl) {
      sayEl.style.display = 'none';
      sayEl.removeAttribute('data-alert');
      sayEl.style.pointerEvents = 'none';
      sayEl.onclick = null;
    }
  }, ms || 2500);
}

function triggerHakimiAlert(message, opts) {
  const options = opts && typeof opts === 'object' ? opts : {};
  const msg = String(message || '抓到官方/插件在偷烧 Token！点我看账单').trim();
  const ruleKey = String(options.ruleId || msg);
  const now = Date.now();
  const lastAt = hakimiAlertCooldown.get(ruleKey) || 0;
  if (!options.force && (now - lastAt) < 60000) return false;
  hakimiAlertCooldown.set(ruleKey, now);

  const ms = Number(options.ms) > 0 ? Number(options.ms) : 6800;
  if (spriteEl) spriteEl.setAttribute('data-alert', '1');
  if (stageEl) stageEl.setAttribute('data-alert', '1');
  window.clearTimeout(alertClearTimer);
  alertClearTimer = window.setTimeout(() => {
    if (spriteEl) spriteEl.removeAttribute('data-alert');
    if (stageEl) stageEl.removeAttribute('data-alert');
  }, ms);

  say(msg, ms, { isAlert: true, tab: options.tab || 'overview', cta: options.cta || '点我看账单 →' });
  return true;
}

function formatSavingsFloatLabel(savedTokens) {
  const n = Math.max(0, Math.round(Number(savedTokens) || 0));
  if (n >= 1000) {
    return '+每轮省下 ' + (n / 1000).toFixed(1) + 'k Tokens';
  }
  return '+每轮省下 ' + n + ' Tokens';
}

function triggerHakimiSavings(savedTokens, label) {
  const n = Math.max(0, Math.round(Number(savedTokens) || 0));
  const speakLine = label
    ? ('已切「' + String(label) + '」，' + (n > 0 ? ('每轮省下 ' + fmtCompact(n) + ' Tokens！') : '状态已更新！'))
    : (n > 0 ? ('每轮省下 ' + fmtCompact(n) + ' Tokens！') : '');
  triggerHakimiCelebration('spin', speakLine);

  if (n <= 0 || !stageEl || !museGeom.visible) return;
  const cx = Math.max(60, Math.min(window.innerWidth - 60, museMotion.x + museGeom.stageW / 2));
  const curBaseY = museMotion.hasY ? museMotion.y : museGeom.baseY;
  const cy = Math.max(44, curBaseY - 12);
  const badge = document.createElement('div');
  badge.className = 'hakimi-savings-float notranslate';
  badge.dataset.agyOwn = '1';
  badge.textContent = formatSavingsFloatLabel(n);
  badge.style.left = Math.round(cx) + 'px';
  badge.style.top = Math.round(cy) + 'px';
  document.body.appendChild(badge);
  const cleanup = () => {
    if (badge.parentNode) badge.remove();
  };
  badge.addEventListener('animationend', cleanup, { once: true });
  window.setTimeout(cleanup, 1850);
}

window.__AGY_HAKIMI__ = {
  alert: (message, opts) => triggerHakimiAlert(message, opts),
  celebrateSavings: (savedTokens, label) => triggerHakimiSavings(savedTokens, label),
  celebrate: (kind, speakLine) => triggerHakimiCelebration(kind, speakLine),
  say: (text, ms) => say(text, ms),
  clearAlert: () => clearHakimiAlert(),
};

if (!window.__AGY_HAKIMI_BUS__) {
  window.__AGY_HAKIMI_BUS__ = true;
  window.addEventListener('agy:hakimi', (evt) => {
    const d = evt && evt.detail;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'alert') {
      triggerHakimiAlert(d.message, d);
    } else if (d.type === 'celebrateSavings' || d.type === 'savings') {
      triggerHakimiSavings(d.savedTokens, d.label);
    } else if (d.type === 'celebrate') {
      triggerHakimiCelebration(d.kind, d.message || d.speakLine);
    } else if (d.type === 'say') {
      say(d.message || d.text || '', d.ms);
    } else if (d.type === 'clearAlert') {
      clearHakimiAlert();
    }
  });
}

function ensureChatScrollPaddingOnce(composer) {
  if (!composer || scrollPaddedComposers.has(composer)) return;
  scrollPaddedComposers.add(composer);
  let cur = composer.parentElement;
  while (cur && cur !== document.body) {
    const prev = cur.previousElementSibling;
    if (prev) {
      const cs = window.getComputedStyle(prev);
      if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') {
        prev.classList.add('agy-muse-scroll-pad');
        return;
      }
      const innerScroll = prev.querySelector('[class*="overflow-y-auto"]');
      if (innerScroll) {
        innerScroll.classList.add('agy-muse-scroll-pad');
        return;
      }
    }
    cur = cur.parentElement;
  }
}

function syncPillSideFromX(xPx) {
  if (!pillEl || museGeom.composerWidth <= 0) return;
  const centerRatio = (xPx + museGeom.stageW * 0.5 - museGeom.composerLeft) / museGeom.composerWidth;
  if (!museMotion.pillLeft && centerRatio > 0.60) {
    museMotion.pillLeft = true;
    pillEl.classList.add('pill-left');
  } else if (museMotion.pillLeft && centerRatio < 0.54) {
    museMotion.pillLeft = false;
    pillEl.classList.remove('pill-left');
  }
}

function applyStageTransform(xPx, yPx) {
  const rx = Math.round(xPx * 2) / 2;
  const ry = Math.round(yPx * 2) / 2;
  if (museMotion.lastStageTx !== rx || museMotion.lastStageTy !== ry) {
    museMotion.lastStageTx = rx;
    museMotion.lastStageTy = ry;
    stageEl.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
  }
  syncPillSideFromX(rx);
  if (sayVisible) updateSayBubbleFromCache();
}

function pickNextBorderWalkTarget(isWorking) {
  const span = museGeom.maxX - museGeom.minX;
  if (span < 36) return museGeom.centerX;
  const minDist = isWorking
    ? Math.min(130, Math.max(48, span * 0.22))
    : Math.min(250, Math.max(88, span * 0.45));
  for (let tries = 0; tries < 8; tries++) {
    const cand = museGeom.minX + Math.random() * span;
    if (Math.abs(cand - museMotion.x) >= minDist) return cand;
  }
  const mid = museGeom.minX + span * 0.5;
  return museMotion.x > mid
    ? (museGeom.minX + span * (0.06 + Math.random() * 0.16))
    : (museGeom.maxX - span * (0.06 + Math.random() * 0.16));
}

function shouldRunMuseMotion() {
  return Boolean(
    stageEl &&
    bodyEl &&
    museGeom.visible &&
    !document.hidden &&
    !stageEl.classList.contains('collapsed') &&
    !museMotion.reducedMotion
  );
}

function stopMuseMotionLoop() {
  if (museMotion.rafId) {
    window.cancelAnimationFrame(museMotion.rafId);
    museMotion.rafId = 0;
  }
  museMotion.lastTs = 0;
}

function ensureComposerSprintBar() {
  if (!sprintBarEl) {
    sprintBarEl = document.getElementById('agy-composer-sprint-bar');
  }
  if (!sprintBarEl) {
    sprintBarEl = document.createElement('div');
    sprintBarEl.id = 'agy-composer-sprint-bar';
    sprintBarEl.className = 'notranslate';
    sprintBarEl.setAttribute('aria-hidden', 'true');
    sprintBarEl.innerHTML =
      '<div id="agy-sprint-rail"></div>' +
      '<div id="agy-sprint-comet"></div>' +
      '<div id="agy-sprint-ripple"></div>';
    document.body.appendChild(sprintBarEl);
  }
  sprintCometEl = document.getElementById('agy-sprint-comet');
  sprintRippleEl = document.getElementById('agy-sprint-ripple');
  return sprintBarEl;
}

function fireSprintEdgeRipple(relX) {
  ensureComposerSprintBar();
  if (!sprintRippleEl) return;
  sprintRippleEl.style.setProperty('--rx', Math.round(relX) + 'px');
  sprintRippleEl.classList.remove('pop');
  window.requestAnimationFrame(() => {
    if (sprintRippleEl) sprintRippleEl.classList.add('pop');
  });
}

function syncComposerSprintVisuals(isSprinting, isWorking, facing) {
  if (spriteEl) {
    spriteEl.classList.toggle('sprinting', Boolean(isSprinting));
    spriteEl.classList.toggle('facing-left', facing < 0);
  }
  const bar = ensureComposerSprintBar();
  const active = Boolean((isSprinting || isWorking) && museGeom.visible && !stageEl?.classList.contains('collapsed'));
  bar.classList.toggle('active', active);
  if (active) {
    const w = Math.max(120, Math.round(museGeom.composerWidth));
    if (bar.dataset.w !== String(w)) {
      bar.style.width = w + 'px';
      bar.dataset.w = String(w);
    }
    const bx = Math.round(museGeom.composerLeft);
    const by = Math.round(museGeom.composerTop - 4);
    bar.style.transform = 'translate3d(' + bx + 'px,' + by + 'px,0)';
    if (sprintCometEl) {
      const relX = Math.max(14, Math.min(w - 14, (museMotion.x + museGeom.stageW * 0.5) - museGeom.composerLeft));
      sprintCometEl.style.transform = 'translate3d(' + relX.toFixed(1) + 'px,0,0) scaleX(' + (facing >= 0 ? 1 : -1) + ')';
      if (isSprinting && facing !== lastSprintFacing) {
        lastSprintFacing = facing;
        fireSprintEdgeRipple(relX);
      }
    }
  }
  if (lastSprintComposerEl && lastSprintComposerEl.isConnected) {
    lastSprintComposerEl.classList.toggle('agy-composer-sprinting', active);
  }
  const clones = document.getElementById('hakimi-clones-layer');
  if (clones && clones.classList.contains('active') && museGeom.visible) {
    clones.style.transform = 'translate3d(' + Math.round(museGeom.composerLeft + 14) + 'px,' + Math.round(museGeom.composerTop - 30) + 'px,0)';
  }
}

  // ---- Upgraded stepMuseMotion working + idle sprint choreography ----
function stepMuseMotion(ts) {
  museMotion.rafId = 0;
  if (!shouldRunMuseMotion()) return;

  const dt = museMotion.lastTs ? Math.min(0.05, Math.max(0.001, (ts - museMotion.lastTs) / 1000)) : 0.016;
  museMotion.lastTs = ts;
  const t = ts * 0.001;

  // 0. Butter-smooth parabolic leap supervision choreography (single-actor ownership!)
  if (museMotion.action === 'supervise' && typeof stepHakimiSupervision === 'function') {
    if (stepHakimiSupervision(ts, dt)) {
      museMotion.rafId = window.requestAnimationFrame(stepMuseMotion);
      return;
    }
  }
  museMotion.y = museGeom.baseY;
  museMotion.hasY = true;

  let bodyY = 0;
  let rotDeg = 0;
  let sx = 1;
  let sy = 1;
  let shadowScale = 1;
  let displayFacing = museMotion.facing;
  let isSprintingNow = false;
  const isWorkingMode = currentMode === 'laptop' || currentMode === 'write';

  // 1. Victory dance (720° double-spin leap + celebratory dance) or parkour spin/dance
  if (museMotion.action === 'victory') {
    const elapsed = ts - museMotion.actionStartMs;
    if (elapsed >= museMotion.actionDurationMs) {
      museMotion.action = 'stand';
      if (spriteEl) spriteEl.classList.remove('mode-spin');
    } else if (elapsed < 980) {
      const p = elapsed / 980;
      const eased = 1 - Math.pow(1 - p, 3);
      bodyY = -Math.sin(p * Math.PI) * 24;
      rotDeg = eased * 720 * museMotion.facing;
      const pop = 1 + Math.sin(p * Math.PI) * 0.12;
      sx = pop;
      sy = pop;
      shadowScale = Math.max(0.50, 1 - Math.sin(p * Math.PI) * 0.40);
    } else {
      if (spriteEl) spriteEl.classList.remove('mode-spin');
      const d = (elapsed - 980) / 1000;
      const hop = Math.abs(Math.sin(d * 8.8));
      bodyY = -hop * 11.5;
      rotDeg = Math.sin(d * 8.8) * 12.5;
      displayFacing = (Math.floor(d * 2.2) % 2 === 0) ? museMotion.facing : -museMotion.facing;
      sx = 1 + (1 - hop) * 0.055;
      sy = 1 - (1 - hop) * 0.045;
      shadowScale = 1 - hop * 0.24;
    }
  } else if (museMotion.action === 'spin') {
    const elapsed = ts - museMotion.actionStartMs;
    if (elapsed >= museMotion.actionDurationMs) {
      const resumeWalk = museMotion.spinResumeWalk && (currentMode === 'idle' || isWorkingMode);
      museMotion.spinGlideVx = 0;
      museMotion.spinResumeWalk = false;
      museMotion.action = resumeWalk ? 'walk' : 'stand';
      if (spriteEl) spriteEl.classList.remove('mode-spin');
    } else {
      isSprintingNow = Boolean(museMotion.spinGlideVx);
      const p = elapsed / museMotion.actionDurationMs;
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      if (museMotion.spinGlideVx) {
        museMotion.x += museMotion.spinGlideVx * dt;
      }
      bodyY = -Math.sin(p * Math.PI) * 22;
      rotDeg = eased * 360 * museMotion.facing;
      const pop = 1 + Math.sin(p * Math.PI) * 0.11;
      sx = pop;
      sy = pop;
      shadowScale = Math.max(0.54, 1 - Math.sin(p * Math.PI) * 0.38);
    }
  } else if (museMotion.action === 'dance') {
    const elapsed = ts - museMotion.actionStartMs;
    if (elapsed >= museMotion.actionDurationMs) {
      museMotion.action = 'stand';
    } else {
      const d = elapsed / 1000;
      const beat = Math.abs(Math.sin(d * 8.2));
      bodyY = -beat * 9.5;
      rotDeg = Math.sin(d * 8.2) * 11;
      displayFacing = (Math.floor(d * 1.8) % 2 === 0) ? museMotion.facing : -museMotion.facing;
      sx = 1 + (1 - beat) * 0.05;
      sy = 1 - (1 - beat) * 0.04;
      shadowScale = 1 - beat * 0.20;
    }
  } else if (isWorkingMode) {
    // WORKING TURBO OVERDRIVE: High-speed full-border sprinting + rapid crazy-typing bursts + mid-sprint 360° flips!
    if (museMotion.action === 'walk') {
      const dx = museMotion.targetX - museMotion.x;
      const dist = Math.abs(dx);
      if (dist <= 2.0) {
        museMotion.x = museMotion.targetX;
        museMotion.action = 'stand';
        museMotion.nextWorkScootAt = ts + 850 + Math.random() * 850;
      } else {
        isSprintingNow = true;
        museMotion.facing = dx >= 0 ? 1 : -1;
        displayFacing = museMotion.facing;
        if (!museMotion.nextRunSpinAt) museMotion.nextRunSpinAt = ts + 2600 + Math.random() * 1800;
        if (dist > 110 && ts >= museMotion.nextRunSpinAt) {
          museMotion.action = 'spin';
          museMotion.actionStartMs = ts;
          museMotion.actionDurationMs = 660;
          museMotion.spinGlideVx = museMotion.facing * 185;
          museMotion.spinResumeWalk = true;
          museMotion.nextRunSpinAt = ts + 5400 + Math.random() * 3200;
          if (spriteEl) spriteEl.classList.add('mode-spin');
          fireHakimiSparkles();
          fireSprintEdgeRipple((museMotion.x + museGeom.stageW * 0.5) - museGeom.composerLeft);
        } else {
          const speed = Math.min(310, Math.max(185, dist * 2.55));
          const step = Math.min(dist, speed * dt);
          museMotion.x += Math.sign(dx) * step;
          const hop = Math.abs(Math.sin(t * 22.0));
          bodyY = -hop * 9.5 - 1.2;
          rotDeg = museMotion.facing * 11.0 + Math.sin(t * 22.0) * 5.2;
          sx = 1 + (1 - hop) * 0.065;
          sy = 1 - (1 - hop) * 0.055;
          shadowScale = 1 - hop * 0.28;
        }
      }
    } else {
      // Intense crazy-keyboard / writing pit-stop burst (0.85–1.7s) before next full-border dash!
      if (currentMode === 'laptop') {
        const beat = Math.sin(t * 24.0);
        const groove = Math.sin(t * 9.5);
        bodyY = -Math.abs(beat) * 5.0 - 1.4;
        rotDeg = groove * 6.2;
        sx = 1 + beat * 0.042;
        sy = 1 - beat * 0.042;
        shadowScale = 1 - Math.abs(beat) * 0.14;
      } else {
        const stroke = Math.sin(t * 14.5);
        bodyY = -2.0 + stroke * 3.2;
        rotDeg = Math.sin(t * 8.5) * 5.8;
        sx = 1 + stroke * 0.032;
        sy = 1 - stroke * 0.032;
        shadowScale = 0.96;
      }
      if (!museMotion.nextWorkScootAt) museMotion.nextWorkScootAt = ts + 320;
      if (ts >= museMotion.nextWorkScootAt && (museGeom.maxX - museGeom.minX) >= 48) {
        museMotion.targetX = pickNextBorderWalkTarget(false);
        museMotion.facing = museMotion.targetX >= museMotion.x ? 1 : -1;
        museMotion.action = 'walk';
      }
    }
  } else if (currentMode === 'sleepy') {
    const zzz = Math.sin(t * 1.15);
    bodyY = zzz * 1.2;
    rotDeg = -2.2 + zzz * 0.9;
    sx = 1 + zzz * 0.015;
    sy = 1 - zzz * 0.015;
  } else {
    // Idle: energetic full-border running + mid-run 360° parkour spins + playful dances!
    if (museMotion.action === 'walk') {
      const dx = museMotion.targetX - museMotion.x;
      const dist = Math.abs(dx);
      if (dist <= 1.5) {
        museMotion.x = museMotion.targetX;
        museMotion.action = 'stand';
        museMotion.nextWalkAt = ts + 1400 + Math.random() * 1700;
      } else {
        isSprintingNow = true;
        museMotion.facing = dx >= 0 ? 1 : -1;
        displayFacing = museMotion.facing;
        if (!museMotion.nextRunSpinAt) museMotion.nextRunSpinAt = ts + 3200 + Math.random() * 2200;
        if (dist > 96 && ts >= museMotion.nextRunSpinAt) {
          museMotion.action = 'spin';
          museMotion.actionStartMs = ts;
          museMotion.actionDurationMs = 720;
          museMotion.spinGlideVx = museMotion.facing * 145;
          museMotion.spinResumeWalk = true;
          museMotion.nextRunSpinAt = ts + 6800 + Math.random() * 4200;
          if (spriteEl) spriteEl.classList.add('mode-spin');
          fireHakimiSparkles();
        } else {
          const speed = Math.min(220, Math.max(125, dist * 2.2));
          const step = Math.min(dist, speed * dt);
          museMotion.x += Math.sign(dx) * step;
          const hop = Math.abs(Math.sin(t * 16.5));
          bodyY = -hop * 8.2;
          rotDeg = museMotion.facing * 7.2 + Math.sin(t * 16.5) * 4.5;
          sx = 1 + (1 - hop) * 0.048;
          sy = 1 - (1 - hop) * 0.042;
          shadowScale = 1 - hop * 0.24;
        }
      }
    } else {
      const br = Math.sin(t * 2.6);
      bodyY = -1.2 + br * 2.0;
      rotDeg = Math.sin(t * 1.45) * 1.8;
      if (!museMotion.nextWalkAt) museMotion.nextWalkAt = ts + 950 + Math.random() * 950;
      if (!museMotion.nextTrickAt) museMotion.nextTrickAt = ts + 9000 + Math.random() * 5000;

      if (ts >= museMotion.nextTrickAt) {
        const doSpin = Math.random() < 0.55;
        museMotion.action = doSpin ? 'spin' : 'dance';
        museMotion.actionStartMs = ts;
        museMotion.actionDurationMs = doSpin ? 760 : 1950;
        museMotion.spinGlideVx = 0;
        museMotion.spinResumeWalk = false;
        museMotion.nextTrickAt = ts + 11000 + Math.random() * 5500;
        museMotion.nextWalkAt = ts + museMotion.actionDurationMs + 1200;
        if (doSpin) {
          if (spriteEl) spriteEl.classList.add('mode-spin');
          fireHakimiSparkles();
        }
      } else if (ts >= museMotion.nextWalkAt && (museGeom.maxX - museGeom.minX) >= 36) {
        museMotion.targetX = pickNextBorderWalkTarget(false);
        museMotion.facing = museMotion.targetX >= museMotion.x ? 1 : -1;
        museMotion.action = 'walk';
      }
    }
  }

  // Click micro-hop overlay
  if (museMotion.hopStartMs > 0) {
    const he = ts - museMotion.hopStartMs;
    if (he >= 340) {
      museMotion.hopStartMs = 0;
    } else {
      bodyY -= Math.sin((he / 340) * Math.PI) * 9;
    }
  }

  // Clamp within cached composer border & push single GPU transforms (ZERO DOM reads!)
  museMotion.x = Math.max(museGeom.minX, Math.min(museGeom.maxX, museMotion.x));
  applyStageTransform(museMotion.x, museGeom.baseY);
  syncComposerSprintVisuals(isSprintingNow, isWorkingMode, displayFacing);

  bodyEl.style.transform =
    'translate3d(0,' + bodyY.toFixed(2) + 'px,0) ' +
    'scaleX(' + (displayFacing * sx).toFixed(3) + ') ' +
    'scaleY(' + sy.toFixed(3) + ') ' +
    'rotate(' + rotDeg.toFixed(2) + 'deg)';

  if (shadowEl) {
    shadowEl.style.transform = 'translate3d(0,0,0) scaleX(' + shadowScale.toFixed(3) + ')';
    shadowEl.style.opacity = String(Math.max(0.42, shadowScale).toFixed(2));
  }

  museMotion.rafId = window.requestAnimationFrame(stepMuseMotion);
}

function startMuseMotionLoop() {
  if (!shouldRunMuseMotion()) {
    stopMuseMotionLoop();
    return;
  }
  if (!museMotion.rafId) {
    museMotion.lastTs = 0;
    museMotion.rafId = window.requestAnimationFrame(stepMuseMotion);
  }
}

function scheduleLayoutMuseStage() {
  if (layoutRafId) return;
  layoutRafId = window.requestAnimationFrame(() => {
    layoutRafId = 0;
    layoutMuseStageNow();
  });
}

function getComposerOuterAnchorEl(composer) {
  if (!composer) return null;
  let best = composer;
  const cr = composer.getBoundingClientRect();
  let cur = composer.parentElement;
  for (let depth = 0; depth < 4 && cur && cur !== document.body && cur.tagName !== 'MAIN'; depth++) {
    const pr = cur.getBoundingClientRect();
    const sameWidth = Math.abs(pr.width - cr.width) <= 32;
    const topStrip = cr.top - pr.top;
    const heightDelta = pr.height - cr.height;
    if (sameWidth && topStrip >= 16 && topStrip <= 72 && heightDelta <= 96) {
      const txt = cur.textContent || '';
      const br = parseFloat((window.getComputedStyle(cur).borderTopLeftRadius) || '0');
      const hasDockBar = /(?:本机|This Computer|本地检出|Local Checkout|Worktree|工作树)/i.test(txt) || br >= 10;
      if (hasDockBar) best = cur;
    }
    cur = cur.parentElement;
  }
  return best;
}

function layoutMuseStageNow() {
  if (!stageEl) return;
  const composer = document.querySelector('.surface-composer');
  lastSprintComposerEl = composer || null;
  if (!composer) {
    if (museGeom.visible) {
      museGeom.visible = false;
      stageEl.style.display = 'none';
      stopMuseMotionLoop();
      syncComposerSprintVisuals(false, false, 1);
    }
    return;
  }
  const outerAnchor = getComposerOuterAnchorEl(composer) || composer;
  const cr = outerAnchor.getBoundingClientRect();
  if (cr.width < 180 || cr.top < 80 || cr.height === 0) {
    if (museGeom.visible) {
      museGeom.visible = false;
      stageEl.style.display = 'none';
      stopMuseMotionLoop();
    }
    return;
  }

  ensureChatScrollPaddingOnce(composer);

  const isCollapsed = stageEl.classList.contains('collapsed');
  const winW = window.innerWidth;
  const winH = window.innerHeight;
  const imgH = winH < 660 ? 76 : 90;
  const imgW = Math.round(imgH * (560 / 460));
  const stageH = isCollapsed ? 30 : imgH;
  const stageW = isCollapsed ? 76 : imgW;
  const overhang = isCollapsed ? 0 : Math.round(imgH * 0.20 - 1);
  const baseY = Math.round(cr.top + overhang - stageH);
  const inset = Math.min(24, Math.max(10, Math.round(cr.width * 0.04)));
  const minX = Math.round(cr.left + inset);
  const maxX = Math.max(minX, Math.round(cr.right - inset - stageW));
  const centerX = Math.max(minX, Math.min(maxX, Math.round(cr.left + cr.width / 2 - stageW / 2)));
  const collapsedX = Math.round(cr.left + cr.width / 2 - 38);

  const prevW = museGeom.imgW;
  const prevH = museGeom.imgH;

  museGeom.composerLeft = cr.left;
  museGeom.composerRight = cr.right;
  museGeom.composerWidth = cr.width;
  museGeom.composerTop = cr.top;
  museGeom.winW = winW;
  museGeom.winH = winH;
  museGeom.imgW = imgW;
  museGeom.imgH = imgH;
  museGeom.stageW = stageW;
  museGeom.stageH = stageH;
  museGeom.baseY = baseY;
  museGeom.minX = minX;
  museGeom.maxX = maxX;
  museGeom.centerX = centerX;
  museGeom.collapsedX = collapsedX;

  if (!museGeom.visible) {
    stageEl.style.display = 'flex';
    museGeom.visible = true;
  }
  if (spriteEl && (prevW !== imgW || prevH !== imgH || !spriteEl.style.width)) {
    spriteEl.style.width = imgW + 'px';
    spriteEl.style.height = imgH + 'px';
  }

  if (isCollapsed) {
    stopMuseMotionLoop();
    museMotion.lastStageTx = -99999;
    applyStageTransform(collapsedX, baseY);
    return;
  }

  if (!museMotion.hasX) {
    museMotion.x = centerX;
    museMotion.targetX = centerX;
    museMotion.hasX = true;
  } else if (!(typeof superviseState !== 'undefined' && superviseState.active)) {
    museMotion.x = Math.max(minX, Math.min(maxX, museMotion.x));
    museMotion.targetX = Math.max(minX, Math.min(maxX, museMotion.targetX));
  }
  if (!(typeof superviseState !== 'undefined' && superviseState.active)) {
    museMotion.y = baseY;
    museMotion.hasY = true;
    applyStageTransform(museMotion.x, baseY);
  }
  positionComfortCardNearComposer();

  if (museMotion.reducedMotion && bodyEl) {
    bodyEl.style.transform = 'translate3d(0,0,0)';
  }
  startMuseMotionLoop();
}

function syncHakimiStateThrottled(immediate = false) {
  if (!stageEl) return;
  const now = performance.now();
  const elapsed = now - lastBusyCheckTs;
  if (!immediate && elapsed < 250) {
    if (!busyCheckTimer) {
      busyCheckTimer = window.setTimeout(() => {
        busyCheckTimer = 0;
        syncHakimiStateNow();
      }, 250 - elapsed);
    }
    return;
  }
  if (busyCheckTimer) {
    window.clearTimeout(busyCheckTimer);
    busyCheckTimer = 0;
  }
  syncHakimiStateNow();
}

// ==================== 法天象地 · 武魂真身 · 丝滑成长/收回 & 透明物理碎屏互动系统 ====================

function generateGlassFractureModel(cx, cy, w, h) {
  const maxR = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 0.96;
  const rays = [];
  const rayCount = 18;
  for (let i = 0; i < rayCount; i++) {
    const baseAngle = (i / rayCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
    const len = maxR * (0.44 + Math.random() * 0.52);
    const pts = [{ x: cx, y: cy, d: 0 }];
    let curX = cx;
    let curY = cy;
    let ang = baseAngle;
    const steps = 9 + Math.floor(Math.random() * 6);
    const stepLen = len / steps;
    const branches = [];
    for (let s = 1; s <= steps; s++) {
      ang += (Math.random() - 0.5) * 0.22;
      curX += Math.cos(ang) * stepLen * (0.85 + Math.random() * 0.30);
      curY += Math.sin(ang) * stepLen * (0.85 + Math.random() * 0.30);
      const dist = Math.hypot(curX - cx, curY - cy);
      pts.push({ x: curX, y: curY, d: dist });
      if (s >= 2 && s <= steps - 2 && Math.random() < 0.45) {
        const bAng = ang + (Math.random() < 0.5 ? -1 : 1) * (0.32 + Math.random() * 0.44);
        const bLen = stepLen * (1.1 + Math.random() * 2.1);
        const bMidX = curX + Math.cos(bAng) * bLen * 0.5;
        const bMidY = curY + Math.sin(bAng) * bLen * 0.5;
        const bEndX = bMidX + Math.cos(bAng + (Math.random() - 0.5) * 0.26) * bLen * 0.55;
        const bEndY = bMidY + Math.sin(bAng + (Math.random() - 0.5) * 0.26) * bLen * 0.55;
        branches.push({
          d: dist,
          pts: [{ x: curX, y: curY }, { x: bMidX, y: bMidY }, { x: bEndX, y: bEndY }]
        });
      }
    }
    rays.push({ angle: baseAngle, maxDist: pts[pts.length - 1].d, pts, branches, width: 0.75 + Math.random() * 0.95 });
  }

  // Concentric spiderweb rings & subtle ultra-transparent polygonal glass facets near impact core
  const rings = [];
  const facets = [];
  const ringRadii = [22, 52, 96, 158, 240, 345];
  const ringPts = [];
  for (let rIdx = 0; rIdx < ringRadii.length; rIdx++) {
    const targetR = ringRadii[rIdx] + (Math.random() - 0.5) * 10;
    const segs = [];
    const ptsAtR = [];
    for (let i = 0; i < rays.length; i++) {
      const a = rays[i];
      const pickPt = (ray) => {
        for (let k = 1; k < ray.pts.length; k++) {
          if (ray.pts[k].d >= targetR) {
            const p0 = ray.pts[k - 1];
            const p1 = ray.pts[k];
            const t = p1.d > p0.d ? Math.max(0, Math.min(1, (targetR - p0.d) / (p1.d - p0.d))) : 0;
            return { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t };
          }
        }
        return null;
      };
      ptsAtR.push(pickPt(a));
    }
    ringPts.push(ptsAtR);
    for (let i = 0; i < rays.length; i++) {
      if (rIdx >= 3 && Math.random() < 0.30) continue;
      const pa = ptsAtR[i];
      const pb = ptsAtR[(i + 1) % rays.length];
      if (pa && pb) segs.push([pa, pb]);
      if (rIdx >= 1 && rIdx <= 2 && Math.random() < 0.32) {
        const prevA = ringPts[rIdx - 1][i];
        const prevB = ringPts[rIdx - 1][(i + 1) % rays.length];
        if (pa && pb && prevA && prevB) {
          facets.push({ poly: [prevA, prevB, pb, pa], tint: Math.random(), d: targetR });
        }
      }
    }
    rings.push({ r: targetR, segs });
  }

  // Natural gravity-falling micro glass shards
  const shards = [];
  for (let i = 0; i < 34; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 2.4 + Math.random() * 8.2;
    shards.push({
      x: cx + (Math.random() - 0.5) * 20,
      y: cy + (Math.random() - 0.5) * 20,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 2.0,
      size: 3.5 + Math.random() * 9.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.20,
      alpha: 0.88
    });
  }
  return { maxR, rays, rings, facets, shards };
}

function positionComfortCardNearComposer() {
  const card = document.getElementById('hakimi-comfort-card');
  if (!card || !card.classList.contains('open')) return;
  const cw = card.offsetWidth || 368;
  const ch = card.offsetHeight || 164;
  const anchorX = museGeom.visible ? (museGeom.composerLeft + museGeom.composerWidth * 0.5) : (window.innerWidth * 0.5);
  const anchorTop = museGeom.visible ? (museGeom.baseY - ch - 12) : (window.innerHeight - ch - 110);
  const left = Math.max(12, Math.min(window.innerWidth - cw - 12, Math.round(anchorX - cw * 0.5)));
  const top = Math.max(52, Math.min(window.innerHeight - ch - 16, Math.round(anchorTop)));
  card.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)';
}

function drawShatterFrame() {
  const canvas = document.getElementById('hakimi-shatter-canvas');
  if (!canvas || !wuhunState.shattered) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  // Progressive outward crack propagation (0 -> 1 over 380ms) & smooth reverse golden healing
  const now = performance.now();
  let growP = 1;
  if (wuhunState.shatterStartMs) {
    growP = Math.min(1, Math.max(0.05, (now - wuhunState.shatterStartMs) / 380));
    growP = 1 - Math.pow(1 - growP, 3);
  }
  const heal = wuhunState.healing ? wuhunState.healProgress : 0;
  const alphaMul = Math.max(0, 1 - heal);
  if (alphaMul <= 0.01) {
    canvas.classList.remove('active');
    wuhunState.shattered = false;
    wuhunState.healing = false;
    wuhunState.rafId = 0;
    startAmbient();
    return;
  }

  const cx = wuhunState.impactX;
  const cy = wuhunState.impactY;
  const dark = isDarkMode();
  const model = wuhunState.cracks;
  const activeRadius = (model ? model.maxR : 800) * growP * (wuhunState.healing ? Math.max(0, 1 - heal * 0.92) : 1);

  // Ultra-clean transparent glass stress core (tiny pulverized center, NEVER blocks reading!)
  const glareShiftX = (wuhunState.mouseX - cx) * 0.04;
  const glareShiftY = (wuhunState.mouseY - cy) * 0.04;
  const coreGrad = ctx.createRadialGradient(cx + glareShiftX, cy + glareShiftY, 1, cx, cy, 46);
  coreGrad.addColorStop(0, 'rgba(255, 255, 255, ' + (0.48 * alphaMul).toFixed(3) + ')');
  coreGrad.addColorStop(0.32, 'rgba(226, 232, 240, ' + (0.14 * alphaMul).toFixed(3) + ')');
  coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();

  // Ultra-faint refractive glass facets that catch light subtly when moving the mouse
  if (model && model.facets) {
    const pointerAng = Math.atan2(wuhunState.mouseY - cy, wuhunState.mouseX - cx);
    for (let i = 0; i < model.facets.length; i++) {
      const f = model.facets[i];
      if (f.d > activeRadius) continue;
      const glint = 0.5 + 0.5 * Math.cos(pointerAng + f.tint * Math.PI * 2);
      const a = (0.015 + glint * 0.045) * alphaMul;
      ctx.beginPath();
      ctx.moveTo(f.poly[0].x, f.poly[0].y);
      for (let k = 1; k < f.poly.length; k++) ctx.lineTo(f.poly[k].x, f.poly[k].y);
      ctx.closePath();
      ctx.fillStyle = (f.tint > 0.5 ? 'rgba(224, 242, 254, ' : 'rgba(255, 255, 255, ') + a.toFixed(3) + ')';
      ctx.fill();
    }
  }

  const drawClippedPolyline = (pts, strokeStyle, lw) => {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      if (typeof p.d === 'number' && p.d > activeRadius) {
        const prev = pts[i - 1];
        const t = p.d > prev.d ? Math.max(0, Math.min(1, (activeRadius - prev.d) / (p.d - prev.d))) : 0;
        ctx.lineTo(prev.x + (p.x - prev.x) * t, prev.y + (p.y - prev.y) * t);
        break;
      }
      ctx.lineTo(p.x, p.y);
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lw;
    ctx.stroke();
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const shadowCol = dark
    ? 'rgba(0, 0, 0, ' + (0.58 * alphaMul).toFixed(3) + ')'
    : 'rgba(15, 23, 42, ' + (0.28 * alphaMul).toFixed(3) + ')';
  const glassCol = wuhunState.healing
    ? 'rgba(250, 204, 21, ' + (0.92 * alphaMul).toFixed(3) + ')'
    : (dark
      ? 'rgba(226, 232, 240, ' + (0.76 * alphaMul).toFixed(3) + ')'
      : 'rgba(255, 255, 255, ' + (0.88 * alphaMul).toFixed(3) + ')');

  if (model && model.rays) {
    for (let i = 0; i < model.rays.length; i++) {
      const ray = model.rays[i];
      ctx.save();
      ctx.translate(0.9, 1.0);
      drawClippedPolyline(ray.pts, shadowCol, ray.width + 0.6);
      ctx.restore();
      drawClippedPolyline(ray.pts, glassCol, ray.width);
      for (let b = 0; b < ray.branches.length; b++) {
        const br = ray.branches[b];
        if (br.d > activeRadius) continue;
        drawClippedPolyline(br.pts, shadowCol, 1.0);
        drawClippedPolyline(br.pts, glassCol, 0.65);
      }
    }
    for (let r = 0; r < model.rings.length; r++) {
      const ring = model.rings[r];
      if (ring.r > activeRadius) continue;
      for (let s = 0; s < ring.segs.length; s++) {
        drawClippedPolyline(ring.segs[s], shadowCol, 1.1);
        drawClippedPolyline(ring.segs[s], glassCol, 0.72);
      }
    }
  }

  // Gravity glass shards flying outward & fading naturally
  let hasMovingShards = false;
  for (let i = 0; i < wuhunState.shards.length; i++) {
    const sh = wuhunState.shards[i];
    if (sh.alpha <= 0.02) continue;
    hasMovingShards = true;
    sh.x += sh.vx;
    sh.y += sh.vy;
    sh.vy += 0.26;
    sh.vx *= 0.986;
    sh.rot += sh.vrot;
    sh.alpha *= 0.962;
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.rot);
    ctx.beginPath();
    ctx.moveTo(0, -sh.size * 0.65);
    ctx.lineTo(sh.size * 0.52, sh.size * 0.45);
    ctx.lineTo(-sh.size * 0.45, sh.size * 0.35);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, ' + (sh.alpha * 0.62 * alphaMul).toFixed(3) + ')';
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, ' + (sh.alpha * 0.78 * alphaMul).toFixed(3) + ')';
    ctx.lineWidth = 0.75;
    ctx.stroke();
    ctx.restore();
  }

  if (wuhunState.healing) {
    wuhunState.healProgress += 0.026;
    const waveR = wuhunState.healProgress * Math.max(w, h) * 0.9;
    ctx.beginPath();
    ctx.arc(cx, cy, waveR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(250, 204, 21, ' + (0.72 * alphaMul).toFixed(3) + ')';
    ctx.lineWidth = 4.5 * alphaMul;
    ctx.stroke();
    wuhunState.rafId = window.requestAnimationFrame(drawShatterFrame);
  } else if (growP < 1 || hasMovingShards) {
    wuhunState.rafId = window.requestAnimationFrame(drawShatterFrame);
  } else {
    wuhunState.rafId = 0;
  }
}

function clearWuhunTimers() {
  for (let i = 0; i < wuhunState.timers.length; i++) {
    window.clearTimeout(wuhunState.timers[i]);
  }
  wuhunState.timers = [];
  if (wuhunState.cutsceneRafId) {
    window.cancelAnimationFrame(wuhunState.cutsceneRafId);
    wuhunState.cutsceneRafId = 0;
  }
  if (spriteEl) spriteEl.style.opacity = '';
}

function healShatterScreen(mode) {
  clearWuhunTimers();
  wuhunState.active = false;
  document.body.classList.remove('agy-wuhun-shake');
  const overlay = document.getElementById('hakimi-wuhun-overlay');
  if (overlay) overlay.classList.remove('open');
  const card = document.getElementById('hakimi-comfort-card');
  if (card) card.classList.remove('open');

  if (wuhunState.shattered) {
    wuhunState.healing = true;
    wuhunState.healProgress = 0;
    if (!wuhunState.rafId) {
      wuhunState.rafId = window.requestAnimationFrame(drawShatterFrame);
    }
  }

  if (mode === 'praise') {
    triggerHakimiCelebration('victory', '嘿嘿～被夸得满血复活啦！屏幕修好，本哈基米冲刺全开！⚡✨');
  } else if (mode === 'subagents') {
    triggerHakimiCelebration('victory', '好耶！哈基米召唤 3 个并行子 Agent 一起冲刺分担啦！🚀✨');
    spawnSubagentCloneSprint();
  } else {
    say('屏幕修好啦～下次别一口气堆这么多活哟 (｡•́︿•̀｡)', 2800);
  }
}

function spawnSubagentCloneSprint() {
  let layer = document.getElementById('hakimi-clones-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'hakimi-clones-layer';
    layer.className = 'notranslate';
    layer.innerHTML =
      '<span class="hakimi-clone-pill">⚡ 子Agent·拆解</span>' +
      '<span class="hakimi-clone-pill">✦ 子Agent·并行开发</span>' +
      '<span class="hakimi-clone-pill">✓ 子Agent·自动验收</span>';
    document.body.appendChild(layer);
  }
  layer.classList.add('active');
  if (museGeom.visible) {
    layer.style.transform = 'translate3d(' + Math.round(museGeom.composerLeft + 14) + 'px,' + Math.round(museGeom.composerTop - 30) + 'px,0)';
  }
  wuhunState.clonesUntil = Date.now() + 26000;
  window.clearTimeout(wuhunState.clonesTimer);
  wuhunState.clonesTimer = window.setTimeout(() => {
    layer.classList.remove('active');
  }, 26000);
}

function triggerHakimiWuhunRage(manual = false) {
  if (!readWuhunEnabled()) return;
  if (wuhunState.active && !manual) return;
  if (typeof abortHakimiSupervise === 'function') abortHakimiSupervise(true);
  clearWuhunTimers();
  wuhunState.active = true;
  lastWuhunAutoAt = Date.now();

  let overlay = document.getElementById('hakimi-wuhun-overlay');
  if (overlay && !overlay.querySelector('.wuhun-wheel-svg')) {
    overlay.remove();
    overlay = null;
  }
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'hakimi-wuhun-overlay';
    overlay.className = 'notranslate';
    const poseSrc = (poseLayers.done && poseLayers.done.src) || (poseLayers.idle && poseLayers.idle.src) || '';
    const innerWheelSvg =
      '<svg class="wuhun-wheel-svg" viewBox="0 0 480 480" fill="none">' +
        '<defs>' +
          '<linearGradient id="yjGold" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#fef08a" stop-opacity="0.95"/>' +
            '<stop offset="50%" stop-color="#f59e0b" stop-opacity="0.88"/>' +
            '<stop offset="100%" stop-color="#14b8a6" stop-opacity="0.80"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<circle cx="240" cy="240" r="192" stroke="url(#yjGold)" stroke-width="2.4" stroke-dasharray="18 8 4 8"/>' +
        '<circle cx="240" cy="240" r="168" stroke="#fde68a" stroke-width="1.3" stroke-opacity="0.78"/>' +
        '<circle cx="240" cy="240" r="144" stroke="#14b8a6" stroke-width="1.2" stroke-opacity="0.52" stroke-dasharray="6 10"/>' +
        '<g stroke="#fef08a" stroke-width="1.6" stroke-opacity="0.84">' +
          '<path d="M240 24 L250 56 L240 48 L230 56 Z" fill="#fde68a" fill-opacity="0.55"/>' +
          '<path d="M240 456 L250 424 L240 432 L230 424 Z" fill="#fde68a" fill-opacity="0.55"/>' +
          '<path d="M24 240 L56 230 L48 240 L56 250 Z" fill="#fde68a" fill-opacity="0.55"/>' +
          '<path d="M456 240 L424 230 L432 240 L424 250 Z" fill="#fde68a" fill-opacity="0.55"/>' +
          '<path d="M88 88 L116 106 L104 104 L106 116 Z" fill="#14b8a6" fill-opacity="0.52"/>' +
          '<path d="M392 88 L364 106 L376 104 L374 116 Z" fill="#14b8a6" fill-opacity="0.52"/>' +
          '<path d="M88 392 L116 374 L104 376 L106 364 Z" fill="#14b8a6" fill-opacity="0.52"/>' +
          '<path d="M392 392 L364 374 L376 376 L374 364 Z" fill="#14b8a6" fill-opacity="0.52"/>' +
        '</g>' +
        '<g stroke="#f59e0b" stroke-width="1.4" stroke-opacity="0.62">' +
          '<polygon points="240,68 388,325 92,325" fill="none"/>' +
          '<polygon points="240,412 388,155 92,155" fill="none"/>' +
        '</g>' +
      '</svg>';
    const outerWheelSvg =
      '<svg class="wuhun-wheel-outer" viewBox="0 0 600 600" fill="none">' +
        '<circle cx="300" cy="300" r="268" stroke="#f59e0b" stroke-width="1.8" stroke-opacity="0.65" stroke-dasharray="36 14 8 14"/>' +
        '<circle cx="300" cy="300" r="246" stroke="#2dd4bf" stroke-width="1.2" stroke-opacity="0.48" stroke-dasharray="3 11"/>' +
        '<circle cx="300" cy="300" r="284" stroke="#fef08a" stroke-width="1" stroke-opacity="0.38"/>' +
      '</svg>';
    const ribbonsSvg =
      '<svg class="wuhun-ribbons-svg" viewBox="0 0 680 380" fill="none">' +
        '<defs>' +
          '<linearGradient id="yjRib" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0%" stop-color="#14b8a6" stop-opacity="0"/>' +
            '<stop offset="28%" stop-color="#fde047" stop-opacity="0.72"/>' +
            '<stop offset="50%" stop-color="#fef3c7" stop-opacity="0.92"/>' +
            '<stop offset="72%" stop-color="#f59e0b" stop-opacity="0.72"/>' +
            '<stop offset="100%" stop-color="#14b8a6" stop-opacity="0"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<path d="M30 290 C130 150, 210 110, 340 165 C470 220, 540 120, 650 75" stroke="url(#yjRib)" stroke-width="10" stroke-linecap="round" opacity="0.65"/>' +
        '<path d="M50 115 C160 220, 240 250, 340 190 C440 130, 530 230, 635 285" stroke="url(#yjRib)" stroke-width="6.5" stroke-linecap="round" opacity="0.52"/>' +
      '</svg>';
    const thirdEyeSvg =
      '<svg class="wuhun-third-eye" viewBox="0 0 24 38" fill="none">' +
        '<path d="M12 2 C17 11, 18 25, 12 36 C6 25, 7 11, 12 2 Z" fill="#fef08a" fill-opacity="0.92" stroke="#f59e0b" stroke-width="1.6"/>' +
        '<ellipse cx="12" cy="19" rx="2.6" ry="7.2" fill="#fffbeb"/>' +
      '</svg>';
    overlay.innerHTML =
      '<div class="wuhun-aura-wash"></div>' +
      '<div class="wuhun-impact-flash"></div>' +
      '<div class="wuhun-rings-anchor">' +
        outerWheelSvg +
        innerWheelSvg +
        ribbonsSvg +
      '</div>' +
      '<div class="wuhun-banner">✦ 法天象地 · 元神觉醒 · 不吃压力 ✦</div>' +
      '<div class="wuhun-actor">' +
        '<div class="wuhun-actor-aura"></div>' +
        '<img src="' + poseSrc + '" alt="哈基米元神法相"/>' +
        thirdEyeSvg +
        '<div class="wuhun-fist-orb"></div>' +
      '</div>';
    document.body.appendChild(overlay);
  }

  let canvas = document.getElementById('hakimi-shatter-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'hakimi-shatter-canvas';
    canvas.className = 'notranslate';
    document.body.appendChild(canvas);
    window.addEventListener('pointermove', (e) => {
      if (!wuhunState.shattered || wuhunState.healing) return;
      wuhunState.mouseX = e.clientX;
      wuhunState.mouseY = e.clientY;
      if (!wuhunState.rafId) {
        wuhunState.rafId = window.requestAnimationFrame(drawShatterFrame);
      }
    }, { passive: true });
  }

  let card = document.getElementById('hakimi-comfort-card');
  if (!card) {
    card = document.createElement('div');
    card.id = 'hakimi-comfort-card';
    card.className = 'notranslate';
    card.innerHTML =
      '<div class="hcc-head">' +
        '<span class="hcc-title">💢 哈基米委屈缩回来了 · 碎屏不影响任何操作</span>' +
        '<button type="button" class="hcc-close" data-act="hide-card" title="先收起气泡（点哈基米或夸夸它即可修屏）">×</button>' +
      '</div>' +
      '<div class="hcc-desc">开完「法天象地」把屏幕锤裂啦，任务和页面都照常能点能看～要你夸夸安慰一下，碎屏才会消失哟！</div>' +
      '<div class="hcc-actions">' +
        '<button type="button" class="hcc-btn primary" data-act="praise"><span>✨ 摸摸头夸夸：哈基米你可以的！</span><small>金光修屏 + 满血冲刺</small></button>' +
        '<button type="button" class="hcc-btn subagent" data-act="subagents"><span>🚀 夸夸它 + 开多个子 Agent 并行！</span><small>召唤分身 + 填入并行提示</small></button>' +
      '</div>';
    card.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('button[data-act]') : null;
      if (!btn) return;
      e.stopPropagation();
      const act = btn.getAttribute('data-act');
      if (act === 'hide-card') {
        card.classList.remove('open');
        say('哼…不夸我就不修屏！点我一下或在输入框夸我也可以哟～', 3200);
        return;
      }
      if (act === 'subagents') {
        healShatterScreen('subagents');
        const composer = document.querySelector('.surface-composer');
        const input = composer?.querySelector('[contenteditable="true"][role="textbox"], [contenteditable="true"], textarea');
        const curText = input ? readComposerValue(input).trim() : '';
        if (input && !curText && !curText.includes('哈基米你可以的')) {
          writeComposerValue(input, '哈基米你可以的！请拆分成多个独立子任务，调用多个并行子 Agent 同时推进完成～');
        }
      } else {
        healShatterScreen(act);
      }
    });
    document.body.appendChild(card);
  }
  card.classList.remove('open');

  // Also listen passively for genuine praise typed into the composer (e.g. "哈基米你可以的")!
  if (!window.__AGY_PRAISE_LISTENER__) {
    window.__AGY_PRAISE_LISTENER__ = true;
    const PRAISE_RX = /哈基米.{0,12}(?:可以|加油|真棒|厉害|辛苦|乖|摸摸|别气|不气|好棒|最棒)|(?:你可以的|摸摸头|乖啦|别生气|辛苦啦|开多个子\s*agent|并行完成)/i;
    document.addEventListener('keydown', (e) => {
      if (!wuhunState.shattered || wuhunState.healing) return;
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      const t = e.target;
      if (!(t instanceof Element) || !t.closest('.surface-composer')) return;
      const txt = readComposerValue(t);
      if (PRAISE_RX.test(txt)) {
        const wantSub = /子\s*agent|并行|分身|一起干/i.test(txt);
        window.setTimeout(() => healShatterScreen(wantSub ? 'subagents' : 'praise'), 80);
      }
    }, true);
    document.addEventListener('pointerdown', (e) => {
      if (!wuhunState.shattered || wuhunState.healing) return;
      const t = e.target;
      if (!(t instanceof Element)) return;
      const btn = t.closest('.surface-composer button');
      if (!btn) return;
      const composer = btn.closest('.surface-composer');
      const input = composer && composer.querySelector('[contenteditable="true"][role="textbox"], [contenteditable="true"], textarea');
      if (!input) return;
      const txt = readComposerValue(input);
      if (PRAISE_RX.test(txt)) {
        const wantSub = /子\s*agent|并行|分身|一起干/i.test(txt);
        window.setTimeout(() => healShatterScreen(wantSub ? 'subagents' : 'praise'), 100);
      }
    }, true);
  }

  const washEl = overlay.querySelector('.wuhun-aura-wash');
  const flashEl = overlay.querySelector('.wuhun-impact-flash');
  const ringsAnchor = overlay.querySelector('.wuhun-rings-anchor');
  const wheelInner = overlay.querySelector('.wuhun-wheel-svg');
  const wheelOuter = overlay.querySelector('.wuhun-wheel-outer');
  const ribbonsEl = overlay.querySelector('.wuhun-ribbons-svg');
  const thirdEyeEl = overlay.querySelector('.wuhun-third-eye');
  const bannerEl = overlay.querySelector('.wuhun-banner');
  const actorEl = overlay.querySelector('.wuhun-actor');
  const orbEl = overlay.querySelector('.wuhun-fist-orb');
  const actorImg = actorEl ? actorEl.querySelector('img') : null;
  if (actorImg && poseLayers.done && poseLayers.done.src) {
    actorImg.src = poseLayers.done.src;
  }

  const easeOutCubic = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
  const easeInOutSine = (x) => -(Math.cos(Math.PI * Math.max(0, Math.min(1, x))) - 1) / 2;
  const easeOutBack = (x) => {
    const t = Math.max(0, Math.min(1, x));
    const c1 = 1.35;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  // Seamless start/return coordinates right on Hakimi's live perch on the composer!
  const getPerch = () => {
    const x = museGeom.visible ? museMotion.x : Math.round(window.innerWidth * 0.5 - 55);
    const y = museGeom.visible ? museGeom.baseY : Math.round(window.innerHeight - 150);
    return { x, y, w: museGeom.stageW || 110, h: museGeom.stageH || 90 };
  };

  overlay.classList.add('open');
  const startTs = performance.now();
  let saidAct2 = false;
  let didPunchImpact = false;
  let saidAct4 = false;

  // Act 1 complaint immediately while standing on composer!
  say('呜哇！这么多繁琐任务全堆过来啦…本哈基米不吃压力！！💢', 2400);
  museMotion.hopStartMs = startTs;

  const stepCutscene = (now) => {
    if (!wuhunState.active) return;
    const t = (now - startTs) / 1000; // ~9.2s full cinematic Yang-Jian 法天象地 arc
    const perch = getPerch();
    const targetCx = Math.round(window.innerWidth * 0.5 - perch.w * 0.5);
    const targetCy = Math.round(window.innerHeight * 0.62 - perch.h * 0.5);

    if (t < 2.00) {
      // ACT 1 (0.0s -> 2.0s): Little Hakimi angrily shakes & gathers ink-gold Qi on the composer!
      const p = t / 2.00;
      if (spriteEl) spriteEl.style.opacity = '1';
      if (actorEl) actorEl.style.opacity = '0';
      if (washEl) washEl.style.opacity = (p * 0.36).toFixed(3);
      if (bannerEl) bannerEl.style.opacity = '0';
      if (orbEl) orbEl.style.opacity = '0';
      if (wheelInner) wheelInner.style.opacity = '0';
      if (wheelOuter) wheelOuter.style.opacity = '0';
      if (ribbonsEl) ribbonsEl.style.opacity = '0';
      if (thirdEyeEl) thirdEyeEl.style.opacity = '0';
      if (bodyEl && p > 0.22) {
        const vib = Math.sin(t * 46) * (2.2 * p);
        bodyEl.style.transform = 'translate3d(' + vib.toFixed(1) + 'px,' + (-Math.abs(Math.sin(t * 14)) * 5 * p).toFixed(1) + 'px,0) scale(' + (1 + p * 0.09).toFixed(3) + ')';
      }
    } else if (t < 5.45) {
      // ACT 2 (2.00s -> 5.45s, 3.45 full seconds!): Yang Jian-style colossal 元神 slowly rises & stands tall from composer!
      const p = (t - 2.00) / 3.45;
      const growEase = easeInOutSine(p);
      const standUpStretch = 1 + Math.sin(p * Math.PI) * 0.095; // organic rising / standing-up elongation!
      const surgeBreath = 1 + Math.sin(p * Math.PI * 3.5) * 0.030;
      const curScale = (1.0 + growEase * 2.85) * surgeBreath; // grows smoothly from 1.0x up to majestic 3.85x!
      const curX = perch.x + (targetCx - perch.x) * easeOutCubic(p);
      const curY = perch.y + (targetCy - perch.y) * easeInOutSine(p) - Math.sin(p * Math.PI) * 24;
      const hoverRot = Math.sin(t * 2.2) * 1.8;

      if (!saidAct2) {
        saidAct2 = true;
        say('✦ 法天象地 · 元神觉醒！！天眼开，不吃压力！！ ✦', 3100);
        fireHakimiSparkles();
      }
      // Keep little Hakimi softly anchored at base then seamlessly morph into towering translucent 元神法相
      if (spriteEl) spriteEl.style.opacity = String(Math.max(0.28, 1 - p * 1.2).toFixed(2));
      if (actorEl) {
        // Semi-transparent ethereal golden spirit avatar so live running chat remains readable right through her!
        actorEl.style.opacity = String(Math.min(0.84, 0.25 + p * 2.4).toFixed(3));
        actorEl.style.transform =
          'translate3d(' + curX.toFixed(1) + 'px,' + curY.toFixed(1) + 'px,0) ' +
          'scaleX(' + curScale.toFixed(3) + ') ' +
          'scaleY(' + (curScale * standUpStretch).toFixed(3) + ') ' +
          'rotate(' + hoverRot.toFixed(2) + 'deg)';
      }
      // Forehead Celestial Third Eye ignites in gold!
      if (thirdEyeEl) {
        const ep = Math.max(0, Math.min(1, (p - 0.18) / 0.35));
        thirdEyeEl.style.opacity = (ep * 0.96).toFixed(3);
        thirdEyeEl.style.transform = 'translate3d(0,0,0) scale(' + (0.4 + easeOutBack(ep) * 0.72).toFixed(3) + ')';
      }
      if (washEl) washEl.style.opacity = (0.36 + growEase * 0.56).toFixed(3);
      if (bannerEl) {
        const bp = easeOutCubic(Math.min(1, p * 2.4));
        bannerEl.style.opacity = bp.toFixed(3);
        bannerEl.style.transform = 'translate3d(-50%,' + (-14 + bp * 14).toFixed(1) + 'px,0) scale(' + (0.90 + bp * 0.10).toFixed(3) + ')';
      }
      // Yang Jian Celestial Star-Wheel Halo & Dunhuang Golden Ribbons unfurl behind shoulders!
      if (ringsAnchor) {
        const rx = curX + perch.w * 0.5;
        const ry = curY + perch.h * 0.35 - (curScale - 1) * 48;
        ringsAnchor.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      }
      if (wheelInner) {
        const wp1 = Math.max(0, Math.min(1, (p - 0.08) / 0.42));
        wheelInner.style.opacity = (wp1 * 0.86).toFixed(3);
        wheelInner.style.transform = 'translate3d(0,0,0) rotate(' + (t * 24).toFixed(1) + 'deg) scale(' + (0.28 + easeOutBack(wp1) * 0.76).toFixed(3) + ')';
      }
      if (wheelOuter) {
        const wp2 = Math.max(0, Math.min(1, (p - 0.28) / 0.45));
        wheelOuter.style.opacity = (wp2 * 0.72).toFixed(3);
        wheelOuter.style.transform = 'translate3d(0,0,0) rotate(' + (-t * 16).toFixed(1) + 'deg) scale(' + (0.32 + easeOutBack(wp2) * 0.74).toFixed(3) + ')';
      }
      if (ribbonsEl) {
        const rp = Math.max(0, Math.min(1, (p - 0.22) / 0.48));
        const sway = Math.sin(t * 2.4) * 5;
        ribbonsEl.style.opacity = (rp * 0.78).toFixed(3);
        ribbonsEl.style.transform = 'translate3d(0,' + sway.toFixed(1) + 'px,0) scaleX(' + (0.35 + easeOutCubic(rp) * 0.72).toFixed(3) + ') scaleY(' + (0.7 + easeOutCubic(rp) * 0.34).toFixed(3) + ')';
      }
      if (orbEl) orbEl.style.opacity = '0';
    } else if (t < 6.85) {
      // ACT 3 (5.45s -> 6.85s): Majestic pullback fist-charge -> Thunderous Yang-Jian Golden Punch -> Progressive Shatter!
      const p = (t - 5.45) / 1.40;
      let curScale = 3.85;
      let curY = targetCy;
      let rot = 0;
      if (p < 0.45) {
        const wp = p / 0.45;
        curScale = 3.85 - easeInOutSine(wp) * 0.42;
        curY = targetCy + easeInOutSine(wp) * 16;
        rot = -easeInOutSine(wp) * 7.5;
        if (orbEl) {
          orbEl.style.opacity = (wp * 0.96).toFixed(3);
          orbEl.style.transform = 'translate3d(0,0,0) scale(' + (0.24 + wp * 1.25).toFixed(3) + ')';
        }
      } else if (p < 0.68) {
        const lp = (p - 0.45) / 0.23;
        const le = easeOutCubic(lp);
        curScale = 3.43 + le * 1.75;
        curY = targetCy + 16 - le * 30;
        rot = -7.5 + le * 12.5;
        if (orbEl) {
          orbEl.style.opacity = String((1 - lp * 0.45).toFixed(3));
          orbEl.style.transform = 'translate3d(0,0,0) scale(' + (1.49 + le * 2.1).toFixed(3) + ')';
        }
        if (lp >= 0.50 && !didPunchImpact) {
          didPunchImpact = true;
          const ix = Math.round(window.innerWidth * 0.50);
          const iy = Math.round(window.innerHeight * 0.44);
          wuhunState.impactX = ix;
          wuhunState.impactY = iy;
          wuhunState.mouseX = ix;
          wuhunState.mouseY = iy;
          wuhunState.shatterStartMs = performance.now();
          wuhunState.cracks = generateGlassFractureModel(ix, iy, window.innerWidth, window.innerHeight);
          wuhunState.shards = wuhunState.cracks.shards;
          wuhunState.shattered = true;
          stopAmbient();
          wuhunState.healing = false;
          wuhunState.healProgress = 0;
          canvas.classList.add('active');
          document.body.classList.remove('agy-wuhun-shake');
          void document.body.offsetWidth;
          document.body.classList.add('agy-wuhun-shake');
          if (wuhunState.rafId) window.cancelAnimationFrame(wuhunState.rafId);
          wuhunState.rafId = window.requestAnimationFrame(drawShatterFrame);
          fireHakimiSparkles();
          if (flashEl) {
            flashEl.style.setProperty('--ix', ix + 'px');
            flashEl.style.setProperty('--iy', iy + 'px');
          }
        }
      } else {
        const rp = (p - 0.68) / 0.32;
        curScale = 5.18 - easeOutCubic(rp) * 1.38;
        curY = targetCy - 14 + easeOutCubic(rp) * 14;
        rot = 5.0 * (1 - easeOutCubic(rp));
        if (orbEl) orbEl.style.opacity = Math.max(0, 0.55 - rp * 1.6).toFixed(3);
      }

      if (flashEl && didPunchImpact) {
        const fp = Math.max(0, 1 - (now - wuhunState.shatterStartMs) / 220);
        flashEl.style.opacity = (fp * 0.72).toFixed(3);
      }
      if (actorEl) {
        actorEl.style.transform =
          'translate3d(' + targetCx.toFixed(1) + 'px,' + curY.toFixed(1) + 'px,0) ' +
          'scale(' + curScale.toFixed(3) + ') rotate(' + rot.toFixed(2) + 'deg)';
      }
      const ringBurst = didPunchImpact ? Math.min(1, (now - wuhunState.shatterStartMs) / 560) : 0;
      const ringAlpha = Math.max(0, 0.84 * (1 - ringBurst));
      const ringBoost = 1.04 + ringBurst * 0.55;
      if (wheelInner) { wheelInner.style.opacity = ringAlpha.toFixed(3); wheelInner.style.transform = 'translate3d(0,0,0) rotate(' + (t * 36).toFixed(1) + 'deg) scale(' + ringBoost.toFixed(3) + ')'; }
      if (wheelOuter) { wheelOuter.style.opacity = (ringAlpha * 0.85).toFixed(3); wheelOuter.style.transform = 'translate3d(0,0,0) rotate(' + (-t * 24).toFixed(1) + 'deg) scale(' + (ringBoost * 1.05).toFixed(3) + ')'; }
      if (ribbonsEl) { ribbonsEl.style.opacity = (ringAlpha * 0.85).toFixed(3); }
    } else if (t < 9.15) {
      // ACT 4 (6.85s -> 9.15s, 2.30 full seconds!): Colossal 元神 gently retracts & shrinks back into cute little Hakimi on composer!
      const p = (t - 6.85) / 2.30;
      const shrinkEase = easeInOutSine(p);
      const curScale = 3.80 - shrinkEase * 2.80; // 3.80 -> 1.00
      const curX = targetCx + (perch.x - targetCx) * easeInOutSine(p);
      const curY = targetCy + (perch.y - targetCy) * easeInOutSine(p) - Math.sin(p * Math.PI) * 18;
      const landingSquash = p > 0.88 ? Math.sin(((p - 0.88) / 0.12) * Math.PI) * 0.10 : 0;

      if (!saidAct4) {
        saidAct4 = true;
        document.body.classList.remove('agy-wuhun-shake');
      }
      if (washEl) washEl.style.opacity = Math.max(0, 0.86 * (1 - p * 1.35)).toFixed(3);
      if (flashEl) flashEl.style.opacity = '0';
      if (thirdEyeEl) thirdEyeEl.style.opacity = Math.max(0, 0.92 * (1 - p * 2.2)).toFixed(3);
      if (bannerEl) {
        const bo = Math.max(0, 1 - p * 2.1);
        bannerEl.style.opacity = bo.toFixed(3);
        bannerEl.style.transform = 'translate3d(-50%,' + (-p * 18).toFixed(1) + 'px,0) scale(' + (1 - p * 0.08).toFixed(3) + ')';
      }
      if (actorEl) {
        const handoff = p > 0.84 ? Math.max(0, 1 - (p - 0.84) / 0.16) : 0.84;
        actorEl.style.opacity = handoff.toFixed(3);
        actorEl.style.transform =
          'translate3d(' + curX.toFixed(1) + 'px,' + curY.toFixed(1) + 'px,0) ' +
          'scaleX(' + (curScale * (1 + landingSquash)).toFixed(3) + ') ' +
          'scaleY(' + (curScale * (1 - landingSquash)).toFixed(3) + ')';
      }
      if (spriteEl) {
        spriteEl.style.opacity = p > 0.72 ? Math.min(1, 0.28 + ((p - 0.72) / 0.24) * 0.72).toFixed(2) : '0.28';
      }
    } else {
      // ACT 5 (9.15s+): Little Hakimi is safely back & moving on the composer -> NOW gently pop the non-blocking comfort pill!
      wuhunState.active = false;
      wuhunState.cutsceneRafId = 0;
      if (spriteEl) spriteEl.style.opacity = '1';
      overlay.classList.remove('open');
      museMotion.hopStartMs = performance.now();
      say('哼…刚开完法天象地舒坦多了，不过屏幕被我锤裂啦… (｡•́︿•̀｡)', 3800);
      wuhunState.timers.push(window.setTimeout(() => {
        if (!wuhunState.shattered) return;
        card.classList.add('open');
        positionComfortCardNearComposer();
      }, 360));
      return;
    }

    wuhunState.cutsceneRafId = window.requestAnimationFrame(stepCutscene);
  };

  wuhunState.cutsceneRafId = window.requestAnimationFrame(stepCutscene);
}

function syncHakimiStateNow() {
  lastBusyCheckTs = performance.now();
  if (!stageEl) return;
  const busy = isBusy();
  if (busy) {
    if (!wasBusy) {
      busyStartedAt = Date.now();
      busyStepsBaseline = Number(window.__agyLastTelemetry?.metrics?.steps || 0);
      liveSpeed.domEma = 0;
      liveSpeed.domUpdatedAt = 0;
      museMotion.nextWorkScootAt = performance.now() + 260;
      window.clearTimeout(doneModeResetTimer);
      doneModeResetTimer = 0;
    }
    wasBusy = true;
    const act = detectWorkActivity();
    setMuseMode(act.mode, act.label);

    // Organic heavy-workload trigger for 「法天象地 · 武魂真身」 (6 min cooldown so never intrusive)
    const busyElapsed = Date.now() - (busyStartedAt || Date.now());
    const curSteps = Number(window.__agyLastTelemetry?.metrics?.steps || 0);
    const stepBurst = curSteps - busyStepsBaseline;
    const cooldownOk = (Date.now() - lastWuhunAutoAt) > 360000;
    if (readWuhunEnabled() && cooldownOk && !wuhunState.active && !wuhunState.shattered && !stageEl.classList.contains('collapsed') && (busyElapsed >= 36000 || stepBurst >= 7)) {
      triggerHakimiWuhunRage(false);
    }
  } else if (wasBusy) {
    wasBusy = false;
    busyStartedAt = 0;
    const finalRate = getLiveTokenSpeed(false);
    if (finalRate > 0) liveSpeed.lastCompletedRate = finalRate;
    setMuseMode('done');
    const doneLine = DONE_LINES[Math.floor(Math.random() * DONE_LINES.length)]
      + (finalRate > 0 ? (' · ⚡ ' + finalRate + ' t/s') : '');
    triggerHakimiCelebration('victory', doneLine);
    window.clearTimeout(doneModeResetTimer);
    doneModeResetTimer = window.setTimeout(() => {
      if (!isBusy() && currentMode === 'done') setMuseMode('idle');
    }, 2600);
  }
}

function mountMuseHakimi() {
  for (const oldId of ['hakimi-dock', 'agy-composer-top-strip', 'agy-token-telemetry-bar']) {
    const old = document.getElementById(oldId);
    if (old) old.remove();
  }

  if (!POSES || !POSES.idle) return;
  museMotion.reducedMotion = isReducedMotionPreferred();

  const existing = document.getElementById('hakimi-muse-stage');
  if (existing && document.getElementById('hakimi-muse-sprite') && existing.querySelector('#hakimi-muse-aura') && existing.querySelector('#hakimi-speed-lines') && existing.querySelector('.hakimi-glyph') && existing.querySelector('.hakimi-body') && existing.querySelector('.muse-pill-rate')) {
    stageEl = existing;
    spriteEl = document.getElementById('hakimi-muse-sprite');
    auraEl = document.getElementById('hakimi-muse-aura');
    bodyEl = spriteEl.querySelector('.hakimi-body');
    shadowEl = document.getElementById('hakimi-muse-shadow');
    fxEl = document.getElementById('hakimi-muse-fx');
    pillEl = document.getElementById('hakimi-muse-pill');
    pillTextEl = pillEl ? pillEl.querySelector('.muse-pill-txt') : null;
    pillRateEl = pillEl ? pillEl.querySelector('.muse-pill-rate') : null;
    sayEl = document.getElementById('hakimi-say');
    poseLayers = {};
    spriteEl.querySelectorAll('.hakimi-pose-layer').forEach((img) => {
      if (img.dataset.pose) poseLayers[img.dataset.pose] = img;
    });
    scheduleLayoutMuseStage();
    return;
  } else if (existing) {
    existing.remove();
    document.getElementById('hakimi-say')?.remove();
  }

  const urls = buildPoseObjectUrls();

  stageEl = document.createElement('div');
  stageEl.id = 'hakimi-muse-stage';
  stageEl.className = 'notranslate';
  try {
    if (localStorage.getItem(MUSE_COLLAPSED_STORE) === '1') {
      stageEl.classList.add('collapsed');
    }
  } catch (_) {}

  const wrap = document.createElement('div');
  wrap.id = 'hakimi-muse-wrap';

  spriteEl = document.createElement('div');
  spriteEl.id = 'hakimi-muse-sprite';
  const _isMacKb = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '');
  spriteEl.title = _isMacKb
    ? '左键对话报速 · 双击 360° 转圈跳舞 · ⌥ Option / ⌘ Cmd + 双击 法天象地碎屏 · Shift+双击打盹 · 右键折叠'
    : '左键对话报速 · 双击 360° 转圈跳舞 · Alt / Ctrl + 双击 法天象地碎屏 · Shift+双击打盹 · 右键折叠';

  auraEl = document.createElement('div');
  auraEl.id = 'hakimi-muse-aura';
  auraEl.setAttribute('aria-hidden', 'true');
  spriteEl.appendChild(auraEl);

  const speedLines = document.createElement('div');
  speedLines.id = 'hakimi-speed-lines';
  speedLines.setAttribute('aria-hidden', 'true');
  speedLines.innerHTML = '<span class="hakimi-wind w1"></span><span class="hakimi-wind w2"></span><span class="hakimi-wind w3"></span>';
  spriteEl.appendChild(speedLines);

  shadowEl = document.createElement('div');
  shadowEl.id = 'hakimi-muse-shadow';
  spriteEl.appendChild(shadowEl);

  fxEl = document.createElement('div');
  fxEl.id = 'hakimi-muse-fx';
  fxEl.setAttribute('aria-hidden', 'true');
  fxEl.innerHTML =
    '<span class="hakimi-glyph g1">fn()</span>' +
    '<span class="hakimi-glyph g2">{ }</span>' +
    '<span class="hakimi-glyph g3">&gt;_</span>' +
    '<span class="hakimi-glyph g4">{ }</span>' +
    '<span class="hakimi-spark s1">✦</span>' +
    '<span class="hakimi-spark s2">✧</span>' +
    '<span class="hakimi-spark s3">★</span>' +
    '<span class="hakimi-spark s4">✦</span>';
  spriteEl.appendChild(fxEl);

  bodyEl = document.createElement('div');
  bodyEl.className = 'hakimi-body';

  poseLayers = {};
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const key = POSE_KEYS[i];
    if (!urls[key]) continue;
    const img = document.createElement('img');
    img.className = 'hakimi-pose-layer' + (key === 'idle' ? ' active' : '');
    img.dataset.pose = key;
    img.alt = key === 'idle' ? '哈基米' : '';
    img.draggable = false;
    img.decoding = 'async';
    img.src = urls[key];
    // Pre-decode all 7 frames once in background so frame swaps are 0ms GPU opacity flips
    if (typeof img.decode === 'function') img.decode().catch(() => {});
    poseLayers[key] = img;
    bodyEl.appendChild(img);
  }
  spriteEl.appendChild(bodyEl);
  activePoseKey = 'idle';

  pillEl = document.createElement('div');
  pillEl.id = 'hakimi-muse-pill';
  pillEl.title = '点击查看实时模型额度与上下文';
  pillEl.innerHTML = '<span class="muse-pulse-dot"></span><span class="muse-pill-txt">正在构思…</span><span class="muse-pill-rate"></span>';
  pillTextEl = pillEl.querySelector('.muse-pill-txt');
  pillRateEl = pillEl.querySelector('.muse-pill-rate');
  pillEl.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePulseSidePanel();
  });

  const mini = document.createElement('div');
  mini.id = 'hakimi-muse-mini';
  mini.title = '点击展开哈基米挂件';
  mini.innerHTML = '<span style="color:var(--gs-accent,#1a73e8)">✦</span><span>哈基米</span>';
  mini.addEventListener('click', (e) => {
    e.stopPropagation();
    stageEl.classList.remove('collapsed');
    try { localStorage.setItem(MUSE_COLLAPSED_STORE, '0'); } catch (_) {}
    museMotion.lastStageTx = -99999;
    scheduleLayoutMuseStage();
  });

  spriteEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (wuhunState.shattered && !wuhunState.active && !e.altKey && !e.metaKey && !e.ctrlKey) {
      healShatterScreen('praise');
      return;
    }
    museMotion.hopStartMs = performance.now();
    const rate = getLiveTokenSpeed(!isBusy());
    if (currentMode === 'sleepy') {
      setMuseMode('idle');
      say('醒啦！' + (rate > 0 ? ('上次跑了 ⚡ ' + rate + ' t/s，随时开工！') : '随时等你吩咐～'));
      return;
    }
    const pool = currentMode === 'laptop' ? LAPTOP_LINES
      : currentMode === 'write' ? WRITE_LINES
      : currentMode === 'done' ? DONE_LINES
      : IDLE_LINES;
    const base = pool[Math.floor(Math.random() * pool.length)];
    const rateSuffix = rate > 0
      ? (isBusy() ? (' · 实时 ⚡ ' + rate + ' t/s') : (' · 上次 ⚡ ' + rate + ' t/s'))
      : '';
    say(base + rateSuffix, 2600);
  });

  spriteEl.addEventListener('dblclick', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.altKey || e.metaKey || e.ctrlKey) {
      if (!readWuhunEnabled()) return;
      triggerHakimiWuhunRage(true);
      return;
    }
    if (e.shiftKey) {
      if (isBusy()) return;
      const next = currentMode === 'sleepy' ? 'idle' : 'sleepy';
      setMuseMode(next);
      say(next === 'sleepy'
        ? SLEEPY_LINES[Math.floor(Math.random() * SLEEPY_LINES.length)]
        : '伸个懒腰，醒啦！');
      return;
    }
    const rate = getLiveTokenSpeed(!isBusy());
    const cheer = CELEBRATE_LINES[Math.floor(Math.random() * CELEBRATE_LINES.length)]
      + (rate > 0 ? (' · ⚡ ' + rate + ' t/s') : '');
    if (!isBusy()) {
      setMuseMode('done', '', { silentDone: true });
      window.clearTimeout(doneModeResetTimer);
      doneModeResetTimer = window.setTimeout(() => {
        if (!isBusy() && currentMode === 'done') setMuseMode('idle');
      }, 2500);
    }
    triggerHakimiCelebration('victory', cheer);
  });

  spriteEl.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof abortHakimiSupervise === 'function') abortHakimiSupervise(true);
    stageEl.classList.add('collapsed');
    try { localStorage.setItem(MUSE_COLLAPSED_STORE, '1'); } catch (_) {}
    stopMuseMotionLoop();
    museMotion.lastStageTx = -99999;
    scheduleLayoutMuseStage();
  });

  wrap.appendChild(spriteEl);
  wrap.appendChild(pillEl);
  wrap.appendChild(mini);
  stageEl.appendChild(wrap);

  sayEl = document.createElement('div');
  sayEl.id = 'hakimi-say';
  sayEl.className = 'notranslate';
  sayEl.style.display = 'none';

  document.body.appendChild(stageEl);
  document.body.appendChild(sayEl);

  wasBusy = isBusy();
  if (wasBusy) {
    busyStartedAt = Date.now();
    const act = detectWorkActivity();
    setMuseMode(act.mode, act.label);
  } else {
    setMuseMode('idle');
  }
  scheduleLayoutMuseStage();

  if (!window.__HAKIMI_MUSE_EVENTS__) {
    window.__HAKIMI_MUSE_EVENTS__ = true;
    window.addEventListener('resize', () => {
      scheduleLayoutMuseStage();
      positionCodexPopover();
      scheduleAmbientResize();
      if (wuhunState.shattered && !wuhunState.rafId) {
        wuhunState.rafId = window.requestAnimationFrame(drawShatterFrame);
      }
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      document.documentElement.classList.toggle('agy-page-hidden', document.hidden);
      startAnimTimerIfVisible();
      if (document.hidden) {
        stopMuseMotionLoop();
        stopDomSpeedSampler();
        stopAmbient(true);
      } else {
        startMuseMotionLoop();
        if (isBusy()) startDomSpeedSampler();
        startAmbient();
      }
    });
    try {
      const mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq) {
        const onMqChange = () => {
          museMotion.reducedMotion = Boolean(mq.matches);
          if (museMotion.reducedMotion) {
            stopMuseMotionLoop();
            if (bodyEl) bodyEl.style.transform = 'translate3d(0,0,0)';
            startAmbient();
          } else {
            startMuseMotionLoop();
            startAmbient();
          }
        };
        if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onMqChange);
        else if (typeof mq.addListener === 'function') mq.addListener(onMqChange);
      }
    } catch (_) {}
  }
}

function syncComposerBarDensity(composer) {
  const el = composer || document.querySelector('.surface-composer');
  if (!el) return;
  try {
    const w = el.getBoundingClientRect().width;
    if (!w || w <= 0) return;
    const density = w < 480 ? 'micro' : (w < 620 ? 'tight' : (w < 760 ? 'compact' : 'full'));
    if (el.getAttribute('data-agy-bar-density') !== density) {
      el.setAttribute('data-agy-bar-density', density);
    }
  } catch (_) {}
}

function bindComposerResizeObserver(composer) {
  if (!composer) return;
  syncComposerBarDensity(composer);
  if (lastObservedComposer === composer) return;
  lastObservedComposer = composer;
  if (typeof ResizeObserver !== 'undefined') {
    if (!composerResizeObs) {
      composerResizeObs = new ResizeObserver(() => {
        syncComposerBarDensity(lastObservedComposer);
        scheduleLayoutMuseStage();
      });
    }
    composerResizeObs.disconnect();
    composerResizeObs.observe(composer);
    if (composer.parentElement) composerResizeObs.observe(composer.parentElement);
    const mainEl = document.querySelector('main');
    if (mainEl) composerResizeObs.observe(mainEl);
  }
  scheduleLayoutMuseStage();
}

// ==================== Part 3.5: Living Model Attribution Badges & Natural-Arc Hakimi Supervisor ====================

const SUP_PROVIDER_SVGS = {
  deepseek: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4.2 14.2c1.4-4.8 6.2-7.8 11.4-6.4 2.1.6 3.7 1.8 4.6 3.4-1.2.4-2.1 1.1-2.7 2.1.6 1.4.3 3.2-1 4.2-2.6 2-7.6 1.9-10.7-.2-.8-.6-1.4-1.7-1.6-3.1Z" fill="currentColor" fill-opacity="0.18"/><path d="M4.2 14.2c-1.1-.8-1.8-2-1.8-3.4 1.3.2 2.4.7 3.2 1.5"/><circle cx="14.2" cy="11.4" r="1.2" fill="currentColor" stroke="none"/></svg>',
  anthropic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/></svg>',
  google: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.4c.6 4.7 4.9 9 9.6 9.6-4.7.6-9 4.9-9.6 9.6-.6-4.7-4.9-9-9.6-9.6 4.7-.6 9-4.9 9.6-9.6Z"/></svg>',
  openai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><polygon points="12 2.8 19.9 7.4 19.9 16.6 12 21.2 4.1 16.6 4.1 7.4"/><circle cx="12" cy="12" r="2.8" fill="currentColor" stroke="none"/></svg>',
  other: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5 19 12l-7 8.5L5 12 12 3.5Z"/></svg>'
};

const SUP_SLAP_LINES = [
  (n, r) => r ? ('「' + n + '：' + r + '！啪啪两巴掌清醒点！」') : ('「' + n + ' 干这啥呀！先吃两巴掌清醒清醒！」'),
  (n) => '「' + n + ' 又出错啦？啪！啪！重来！」',
  (n) => '「就这质量也敢交差？' + n + ' 挨两巴掌好好改！」'
];
const SUP_BONK_LINES = [
  (n, r) => r ? ('「喂 ' + n + '，' + r + '」') : ('「喂 ' + n + ' 别摸鱼啦！咚咚敲醒快干活！」'),
  (n) => '「' + n + ' 卡壳发呆呢？吃我两记督工敲打！」',
  (n) => '「' + n + ' 别偷懒呀，快点吐代码啦！」'
];
const SUP_PRAISE_LINES = [
  (n, r) => r ? ('「' + n + ' ' + r + ' ✨」') : ('「' + n + ' 这波太丝滑了，加鸡腿！✨」'),
  (n) => '「' + n + ' 干得漂亮！哈基米给你击掌夸夸 🌟」',
  (n) => '「' + n + ' 稳准狠，不愧是主力担当！✨」'
];

const superviseState = {
  active: false,
  kind: 'slap', // 'slap' | 'bonk' | 'praise'
  phase: 'idle', // 'crouch' | 'leap_out' | 'land_in' | 'act' | 'crouch_back' | 'leap_back' | 'land_back'
  phaseStartMs: 0,
  startX: 0,
  startY: 0,
  ctrlX: 0,
  ctrlY: 0,
  landX: 0,
  landY: 0,
  targetLandX: 0,
  targetLandY: 0,
  returnX: 0,
  returnCtrlX: 0,
  returnCtrlY: 0,
  leapOutMs: 480,
  leapBackMs: 440,
  faceToBadge: -1,
  targetEl: null,
  targetMeta: null,
  reason: '',
  overridePose: '',
  hit1Done: false,
  hit2Done: false,
  puffDone: false,
  lastTrailMs: 0,
  anchorDirty: false,
  anchorRafId: 0,
  lastAutoAt: 0,
  seedConvId: '',
  handledSignals: new Set(),
  reactions: Object.create(null), // entryKey -> { slap, bonk, praise, mood }
  moodTimers: new Map(),
  demoDummyTimer: 0,
  pendingScrollTimer: 0,
  lastDomActivityLen: 0,
  lastDomActivityAt: 0,
  lastDomStallBonkAt: 0
};

let modelBadgeSyncRaf = 0;
let lastSupConvId = '';
let lastSupPayload = null;
const responseBlockBadgeMap = new WeakMap();

function ensureSuperviseFxLayer() {
  let layer = document.getElementById('agy-supervise-fx-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'agy-supervise-fx-layer';
    layer.className = 'notranslate';
    layer.setAttribute('data-agy-own', '1');
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  return layer;
}

function spawnSupFxNode(cls, cssVars, text, lifeMs) {
  if (museMotion.reducedMotion) return;
  const layer = ensureSuperviseFxLayer();
  const el = document.createElement('div');
  el.className = cls;
  if (text) el.textContent = text;
  if (cssVars) {
    for (const k in cssVars) el.style.setProperty(k, cssVars[k]);
  }
  layer.appendChild(el);
  window.setTimeout(() => { try { el.remove(); } catch (_) {} }, lifeMs || 700);
}

function spawnSupTrail(cx, cy, kind) {
  spawnSupFxNode('agy-sup-trail ' + (kind || ''), {
    '--tx': Math.round(cx) + 'px',
    '--ty': Math.round(cy) + 'px'
  }, '', 460);
}

function spawnSupRing(cx, cy, kind) {
  spawnSupFxNode('agy-sup-ring ' + (kind || ''), {
    '--tx': Math.round(cx) + 'px',
    '--ty': Math.round(cy) + 'px'
  }, '', 480);
}

function spawnSupStamp(cx, cy, kind, text, rotDeg) {
  spawnSupFxNode('agy-sup-stamp ' + (kind || ''), {
    '--tx': Math.round(cx - 26) + 'px',
    '--ty': Math.round(cy - 18) + 'px',
    '--rot': (rotDeg || -10) + 'deg'
  }, text, 860);
}

function spawnSupPaw(cx, cy, emoji, dir) {
  spawnSupFxNode('agy-sup-paw', {
    '--tx': Math.round(cx - 12) + 'px',
    '--ty': Math.round(cy - 14) + 'px',
    '--dir': String(dir || 1)
  }, emoji, 400);
}

function loadSupReactionsForConv(convId) {
  if (!convId || convId === lastSupConvId) return;
  lastSupConvId = convId;
  superviseState.reactions = Object.create(null);
  try {
    const raw = sessionStorage.getItem('agy-sup-react:' + convId);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') superviseState.reactions = parsed;
    }
  } catch (_) {}
}

function saveSupReactionsForConv() {
  if (!lastSupConvId) return;
  try {
    sessionStorage.setItem('agy-sup-react:' + lastSupConvId, JSON.stringify(superviseState.reactions));
  } catch (_) {}
}

function getBadgeReaction(key) {
  if (!key) return { slap: 0, bonk: 0, praise: 0, mood: '' };
  const rec = superviseState.reactions[key];
  return rec ? rec : { slap: 0, bonk: 0, praise: 0, mood: '' };
}

function recordBadgeReaction(key, kind, badgeEl) {
  if (!key) return;
  if (!superviseState.reactions[key]) {
    superviseState.reactions[key] = { slap: 0, bonk: 0, praise: 0, mood: '' };
  }
  const rec = superviseState.reactions[key];
  if (kind === 'slap') {
    rec.slap += 2; // 打两巴掌!
    rec.mood = 'dizzy';
  } else if (kind === 'bonk') {
    rec.bonk += 1;
    rec.mood = 'sweat';
  } else if (kind === 'praise') {
    rec.praise += 1;
    rec.mood = 'happy';
  }
  saveSupReactionsForConv();
  if (badgeEl && badgeEl.isConnected) {
    applyReactionVisualsToChip(badgeEl, rec);
    const prevTimer = superviseState.moodTimers.get(badgeEl);
    if (prevTimer) window.clearTimeout(prevTimer);
    superviseState.moodTimers.set(badgeEl, window.setTimeout(() => {
      if (badgeEl && badgeEl.isConnected) {
        badgeEl.classList.remove('mood-dizzy', 'mood-sweat', 'mood-happy');
      }
      rec.mood = '';
      saveSupReactionsForConv();
    }, kind === 'slap' ? 14000 : 9500));
  }
}

function applyReactionVisualsToChip(chip, rec) {
  if (!chip || !rec) return;
  chip.classList.toggle('mood-dizzy', rec.mood === 'dizzy');
  chip.classList.toggle('mood-sweat', rec.mood === 'sweat');
  chip.classList.toggle('mood-happy', rec.mood === 'happy');
  const halo = chip.querySelector('.agy-mb-halo');
  if (halo) {
    halo.textContent = rec.mood === 'dizzy' ? '💫' : (rec.mood === 'sweat' ? '💦' : (rec.mood === 'happy' ? '✨' : ''));
  }
  const moodEl = chip.querySelector('.agy-mb-mood');
  if (moodEl) {
    const bits = [];
    if (rec.slap > 0) bits.push('<span class="agy-mb-cnt" title="被哈基米拍了 ' + rec.slap + ' 巴掌">👋×' + rec.slap + '</span>');
    if (rec.bonk > 0) bits.push('<span class="agy-mb-cnt bonk" title="被哈基米敲打催更 ' + rec.bonk + ' 次">🔨×' + rec.bonk + '</span>');
    if (rec.praise > 0) bits.push('<span class="agy-mb-cnt praise" title="获得哈基米夸夸 ' + rec.praise + ' 次">✨×' + rec.praise + '</span>');
    moodEl.innerHTML = bits.join('');
  }
}

function triggerBadgeHitPulse(badgeEl, kind, hitDir) {
  if (!badgeEl || !badgeEl.isConnected) return;
  const cls = kind === 'slap' ? 'agy-mb-slap-hit' : (kind === 'bonk' ? 'agy-mb-bonk-hit' : 'agy-mb-praise-hit');
  badgeEl.style.setProperty('--hit-dir', String(hitDir || 1));
  badgeEl.classList.remove('agy-mb-alert', 'agy-mb-slap-hit', 'agy-mb-bonk-hit', 'agy-mb-praise-hit');
  window.requestAnimationFrame(() => {
    if (!badgeEl || !badgeEl.isConnected) return;
    badgeEl.classList.add(cls);
    window.setTimeout(() => {
      if (badgeEl && badgeEl.isConnected) badgeEl.classList.remove(cls);
    }, 520);
  });
}

function normalizeDomBlockFp(el) {
  const txt = (el && el.textContent) ? el.textContent : '';
  return txt.replace(/\s+/g, '').toLowerCase();
}

function classifyFallbackDomModel(rawLabel) {
  const s = String(rawLabel || '').trim() || 'AI 模型';
  const tone = classifyModelTone(s) || 'other';
  let family = 'other';
  if (tone === 'deepseek') family = 'deepseek';
  else if (tone === 'opus' || tone === 'sonnet') family = 'anthropic';
  else if (tone === 'gpt') family = 'openai';
  else if (tone === 'neon' || tone === 'carbon' || tone === 'argon' || tone === 'hydrogen' || tone === 'helium' || tone === 'flash') family = 'google';
  const eff = extractInlineEffortSpec(s);
  const shortName = s.replace(/\s*[（(]?(?:Extra\s+High|X[\s-]*High|High|Medium|Low|Minimal|Max|Off|极高|超高|极低|最大|高|中|低|关闭)[)）]?\s*$/gi, '').replace(/^Claude\s+/i, '').trim() || s;
  return {
    model: s,
    modelLabel: s,
    shortName,
    family,
    tone,
    effort: eff ? eff.short.toUpperCase() : ''
  };
}

function buildChipInnerHtml(info, opts) {
  const svg = SUP_PROVIDER_SVGS[info.family] || SUP_PROVIDER_SVGS.other;
  const isSub = Boolean(opts && opts.isSub);
  const isLive = Boolean(opts && opts.isLive);
  const stallSec = Number((opts && opts.stallSec) || 0);
  const parts = ['<span class="agy-mb-halo"></span>'];
  if (isLive) parts.push('<span class="agy-mb-live-dot"></span>');
  if (isSub) parts.push('<span class="agy-mb-sub-tag">+</span>');
  parts.push('<span class="agy-mb-icon">' + svg + '</span>');
  parts.push('<span class="agy-mb-name">' + escHtml(info.shortName || info.model || 'AI') + '</span>');
  if (info.effort && !isSub) {
    parts.push('<span class="agy-mb-eff">' + escHtml(info.effort) + '</span>');
  }
  if (!isSub && info.prevModelShort && info.prevModelShort !== info.shortName) {
    parts.push('<span class="agy-mb-handoff" title="从 ' + escHtml(info.prevModelShort) + ' 接力">← ' + escHtml(info.prevModelShort) + '</span>');
  }
  const taskText = isSub
    ? (info.role || '协同任务')
    : (isLive
      ? (stallSec >= 15 ? ('摸鱼 ' + stallSec + 's 💤') : (info.summary || '干活中…'))
      : (info.summary || '完成任务'));
  if (taskText) {
    parts.push('<span class="agy-mb-sep">·</span>');
    parts.push('<span class="agy-mb-task">' + escHtml(taskText) + '</span>');
  }
  if (!isSub) {
    if (!isLive && info.tokPerSec > 0) {
      parts.push('<span class="agy-mb-stat">' + Math.round(info.tokPerSec) + ' t/s</span>');
    } else if (!isLive && info.durationSec >= 1) {
      parts.push('<span class="agy-mb-stat">' + Math.round(info.durationSec) + 's</span>');
    }
    if (info.errorCount > 0) {
      parts.push('<span class="agy-mb-stat" style="color:#e11d48;opacity:0.95;">⚠ ' + info.errorCount + '错</span>');
    }
  } else if (info.status === 'error') {
    parts.push('<span class="agy-mb-stat" style="color:#e11d48;opacity:0.95;">✗</span>');
  } else if (info.status === 'done') {
    parts.push('<span class="agy-mb-stat" style="opacity:0.65;">✓</span>');
  }
  parts.push('<span class="agy-mb-mood"></span>');
  return parts.join('');
}

function buildTooltipForEntry(entry, isSub) {
  if (!entry) return '';
  if (isSub) {
    return '调度子模型：' + (entry.shortName || entry.model) +
      (entry.role ? ('\n承担任务：' + entry.role) : '') +
      '\n状态：' + (entry.status === 'error' ? '执行异常' : (entry.status === 'running' ? '运行中' : '已完成')) +
      '\n点击或悬停可派哈基米过来打巴掌 / 敲打 / 夸夸';
  }
  const lines = [
    '执行模型：' + (entry.modelLabel || entry.shortName || entry.model),
    '完成内容：' + (entry.summary || '完成回复')
  ];
  if (entry.toolCount > 0) lines.push('工具调用：' + entry.toolCount + ' 次');
  if (entry.outputTokens > 0) lines.push('输出量：' + entry.outputTokens + ' tok' + (entry.tokPerSec > 0 ? (' · ' + entry.tokPerSec + ' t/s') : ''));
  if (entry.durationSec > 0) lines.push('耗时：' + entry.durationSec + 's');
  if (entry.errorCount > 0) lines.push('异常次数：' + entry.errorCount + (entry.errorReason ? ('（' + entry.errorReason + '）') : ''));
  lines.push('悬停或点击即可呼唤哈基米跳过来互动');
  return lines.join('\n');
}

function attachBadgeRowAfterBlock(block, row) {
  if (!block || !block.parentElement) return false;
  const parent = block.parentElement;
  if (row.parentElement === parent && block.nextElementSibling === row) return true;
  try {
    block.insertAdjacentElement('afterend', row);
    return true;
  } catch (_) {
    return false;
  }
}

function bindBadgeRowEvents(row) {
  if (row.__agyBound) return;
  row.__agyBound = true;
  row.addEventListener('pointerover', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    const chip = t ? t.closest('.agy-mb-chip, .agy-mb-sub') : null;
    if (chip && chip.dataset.supKey) {
      row.dataset.selectedKey = chip.dataset.supKey;
    }
  }, { passive: true });
  row.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const actBtn = t.closest('.agy-mb-act-btn');
    if (actBtn) {
      e.stopPropagation();
      const kind = actBtn.dataset.supAct || 'slap';
      const activeKey = row.dataset.selectedKey || '';
      let targetChip = activeKey ? row.querySelector('[data-sup-key="' + CSS.escape(activeKey) + '"]') : null;
      if (!targetChip) targetChip = row.querySelector('.agy-mb-chip');
      const meta = (targetChip && targetChip.__agyMeta) || row.__agyMainMeta;
      row.classList.remove('actions-open');
      if (targetChip && meta) {
        dispatchHakimiSupervise(targetChip, meta, kind, { manual: true });
      }
      return;
    }
    const chip = t.closest('.agy-mb-chip, .agy-mb-sub');
    if (chip) {
      e.stopPropagation();
      const key = chip.dataset.supKey || '';
      const alreadyOpen = row.classList.contains('actions-open') && row.dataset.selectedKey === key;
      document.querySelectorAll('.agy-mb-row.actions-open').forEach((other) => {
        if (other !== row) other.classList.remove('actions-open');
      });
      row.dataset.selectedKey = key;
      row.classList.toggle('actions-open', !alreadyOpen);
    }
  });
}

function matchBlocksToResponses(blocks, responses) {
  const matched = new Array(blocks.length).fill(null);
  if (!blocks.length || !responses.length) return matched;
  const usedResp = new Set();

  // Pass 1: exact text fingerprint matching (head + optional tail)
  for (let bi = blocks.length - 1; bi >= 0; bi--) {
    const fp = normalizeDomBlockFp(blocks[bi]);
    if (fp.length < 6) continue;
    for (let ri = responses.length - 1; ri >= 0; ri--) {
      if (usedResp.has(ri)) continue;
      const r = responses[ri];
      if (!r.fpHead || r.fpHead.length < 6) continue;
      const headProbe = r.fpHead.slice(0, Math.min(24, r.fpHead.length));
      if (fp.indexOf(headProbe) !== -1) {
        if (!r.fpTail || r.fpTail.length < 8 || fp.indexOf(r.fpTail.slice(-14)) !== -1) {
          matched[bi] = r;
          usedResp.add(ri);
          break;
        }
      }
    }
  }

  // Pass 2: positional tail alignment for unmatched recent blocks
  let ri = responses.length - 1;
  for (let bi = blocks.length - 1; bi >= 0 && ri >= 0; bi--) {
    if (matched[bi]) continue;
    while (ri >= 0 && usedResp.has(ri)) ri--;
    if (ri >= 0) {
      matched[bi] = responses[ri];
      usedResp.add(ri);
      ri--;
    }
  }
  return matched;
}

function removeAllConversationBadges() {
  document.querySelectorAll('.agy-mb-row').forEach((el) => {
    try { el.remove(); } catch (_) {}
  });
  const dummy = document.getElementById('agy-sup-demo-dummy');
  if (dummy) { try { dummy.remove(); } catch (_) {} }
}

function syncSupervisorEnabledState(on) {
  if (!on) {
    abortHakimiSupervise(true);
    removeAllConversationBadges();
  } else {
    scheduleSyncModelBadges();
  }
}

function syncConversationModelBadges() {
  if (!readSupervisorEnabled()) return;
  const blocks = collectConversationResponseBlocks();
  if (!blocks.length) return;

  const sup = lastSupPayload && lastSupPayload.supervision;
  const responses = (sup && Array.isArray(sup.responses)) ? sup.responses : [];
  const busyNow = isBusy();
  const matched = matchBlocksToResponses(blocks, responses);

  const fallbackModel = sup && sup.activeModel
    ? {
        id: 'live_active',
        model: sup.activeModel,
        modelLabel: sup.activeModelLabel,
        shortName: sup.activeModelShort,
        family: sup.activeFamily,
        tone: sup.activeTone,
        effort: sup.activeEffort,
        summary: sup.activeTaskHint || '处理中…',
        dispatched: sup.activeDispatched || [],
        prevModelShort: '',
        tokPerSec: 0,
        durationSec: 0,
        outputTokens: 0,
        toolCount: 0,
        errorCount: sup.activeErrorCount || 0,
        status: (sup.activeErrorCount || 0) >= 2 ? 'error' : 'done'
      }
    : Object.assign({
        id: 'dom_fallback',
        summary: busyNow ? '正在输出…' : '完成回复',
        dispatched: [],
        prevModelShort: '',
        tokPerSec: 0,
        durationSec: 0,
        outputTokens: 0,
        toolCount: 0,
        errorCount: 0,
        status: 'done'
      }, classifyFallbackDomModel(detectActiveModelFromDOM()));

  const maxAttach = 24;
  const startIdx = Math.max(0, blocks.length - maxAttach);

  for (let i = startIdx; i < blocks.length; i++) {
    const block = blocks[i];
    if (!block || !block.isConnected || !block.parentElement) continue;
    const isLast = (i === blocks.length - 1);
    const isLive = Boolean(isLast && busyNow);
    const entry = matched[i] || (isLast ? fallbackModel : null);
    if (!entry) continue;

    const stallSec = isLive ? Number((sup && sup.stallSec) || 0) : 0;
    const entryKey = entry.id || ('b_' + i);
    const subs = Array.isArray(entry.dispatched) ? entry.dispatched : [];
    const sig = [
      entryKey,
      entry.model,
      entry.summary,
      entry.prevModelShort || '',
      entry.errorCount || 0,
      Math.round(entry.tokPerSec || 0),
      Math.round(entry.durationSec || 0),
      isLive ? (stallSec >= 15 ? ('stall' + Math.floor(stallSec / 5)) : 'live') : 'done',
      subs.map((s) => s.id + ':' + s.status).join(',')
    ].join('|');

    let row = responseBlockBadgeMap.get(block);
    if (!row || !row.isConnected) {
      const nextSib = block.nextElementSibling;
      if (nextSib && nextSib.classList && nextSib.classList.contains('agy-mb-row')) {
        row = nextSib;
      } else {
        row = document.createElement('div');
        row.className = 'agy-mb-row notranslate';
        row.setAttribute('data-agy-own', '1');
      }
      responseBlockBadgeMap.set(block, row);
      bindBadgeRowEvents(row);
    }

    attachBadgeRowAfterBlock(block, row);
    row.dataset.entryId = entryKey;
    row.__agyMainMeta = entry;

    if (row.dataset.agySig === sig) continue;
    row.dataset.agySig = sig;

    const wasOpen = row.classList.contains('actions-open');
    const prevSelKey = row.dataset.selectedKey || '';
    row.innerHTML = '';

    const mainChip = document.createElement('span');
    mainChip.className = 'agy-mb-chip' + (entry.status === 'error' ? ' is-error' : '');
    mainChip.setAttribute('data-tone', entry.tone || 'other');
    mainChip.setAttribute('data-sup-key', entryKey);
    mainChip.title = buildTooltipForEntry(entry, false);
    mainChip.innerHTML = buildChipInnerHtml(entry, { isSub: false, isLive, stallSec });
    mainChip.__agyMeta = entry;
    applyReactionVisualsToChip(mainChip, getBadgeReaction(entryKey));
    row.appendChild(mainChip);

    for (let s = 0; s < subs.length; s++) {
      const sub = subs[s];
      const subKey = entryKey + ':' + (sub.id || s);
      const subChip = document.createElement('span');
      subChip.className = 'agy-mb-sub' + (sub.status === 'error' ? ' is-error' : '');
      subChip.setAttribute('data-tone', sub.tone || 'other');
      subChip.setAttribute('data-sup-key', subKey);
      subChip.title = buildTooltipForEntry(sub, true);
      subChip.innerHTML = buildChipInnerHtml(sub, { isSub: true, isLive: sub.status === 'running' });
      subChip.__agyMeta = Object.assign({ id: subKey }, sub);
      applyReactionVisualsToChip(subChip, getBadgeReaction(subKey));
      row.appendChild(subChip);
    }

    const actions = document.createElement('span');
    actions.className = 'agy-mb-actions';
    actions.innerHTML =
      '<button type="button" class="agy-mb-act-btn slap" data-sup-act="slap" title="派哈基米跳上来打它两巴掌">👋 打两巴掌</button>' +
      '<button type="button" class="agy-mb-act-btn bonk" data-sup-act="bonk" title="派哈基米跳上来敲打催更">🔨 敲打</button>' +
      '<button type="button" class="agy-mb-act-btn praise" data-sup-act="praise" title="派哈基米跳上来击掌夸夸">✨ 夸夸</button>';
    row.appendChild(actions);

    if (wasOpen) {
      row.classList.add('actions-open');
      row.dataset.selectedKey = prevSelKey;
    }
  }
}

function scheduleSyncModelBadges() {
  if (modelBadgeSyncRaf || !readSupervisorEnabled()) return;
  modelBadgeSyncRaf = window.requestAnimationFrame(() => {
    modelBadgeSyncRaf = 0;
    syncConversationModelBadges();
  });
}

function computeSuperviseLanding(badgeEl) {
  if (!badgeEl || !badgeEl.isConnected) return null;
  const r = badgeEl.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return null;
  const winW = window.innerWidth;
  const stageW = museGeom.stageW || 110;
  const stageH = museGeom.stageH || 90;
  const rightSpace = winW - r.right;
  let landX;
  let faceToBadge;
  if (rightSpace >= stageW + 14) {
    landX = r.right - 10;
    faceToBadge = -1; // Land on right, face left toward badge
  } else {
    landX = Math.max(10, r.left - stageW + 10);
    faceToBadge = 1; // Land on left, face right toward badge
  }
  landX = Math.max(8, Math.min(winW - stageW - 8, landX));
  const maxLandY = museGeom.visible ? Math.max(56, museGeom.baseY - 8) : (window.innerHeight - stageH - 110);
  const landY = Math.max(46, Math.min(maxLandY, r.bottom - stageH + 14));
  return { landX, landY, faceToBadge, rect: r };
}

function refreshSuperviseAnchor() {
  superviseState.anchorRafId = 0;
  superviseState.anchorDirty = false;
  if (!superviseState.active || !superviseState.targetEl) return;
  const pos = computeSuperviseLanding(superviseState.targetEl);
  if (!pos) return;
  superviseState.targetLandX = pos.landX;
  superviseState.targetLandY = pos.landY;
  superviseState.faceToBadge = pos.faceToBadge;
}

function pickSuperviseLine(kind, name, reason) {
  const pool = kind === 'slap' ? SUP_SLAP_LINES : (kind === 'bonk' ? SUP_BONK_LINES : SUP_PRAISE_LINES);
  const fn = reason ? pool[0] : pool[Math.floor(Math.random() * pool.length)];
  return fn(name || '模型', reason || '');
}

function abortHakimiSupervise(snapToComposer) {
  if (superviseState.pendingScrollTimer) {
    window.clearTimeout(superviseState.pendingScrollTimer);
    superviseState.pendingScrollTimer = 0;
  }
  if (superviseState.anchorRafId) {
    window.cancelAnimationFrame(superviseState.anchorRafId);
    superviseState.anchorRafId = 0;
  }
  const wasActive = superviseState.active;
  superviseState.active = false;
  superviseState.phase = 'idle';
  superviseState.overridePose = '';
  superviseState.targetEl = null;
  if (stageEl) {
    stageEl.classList.remove('supervising', 'sup-angry', 'sup-bonk', 'sup-praise');
  }
  if (wasActive && museMotion.action === 'supervise') {
    museMotion.action = 'stand';
    if (snapToComposer && museGeom.visible) {
      museMotion.x = Math.max(museGeom.minX, Math.min(museGeom.maxX, museMotion.x));
      museMotion.y = museGeom.baseY;
      museMotion.hasY = true;
      applyStageTransform(museMotion.x, museGeom.baseY);
    }
    applyPoseFrame();
    startMuseMotionLoop();
  }
}

function dispatchHakimiSupervise(badgeEl, meta, kind, opts) {
  const manual = Boolean(opts && opts.manual);
  const reason = (opts && opts.reason) || '';
  if (!stageEl || !bodyEl || !museGeom.visible) return false;
  if (wuhunState.active) return false;
  if (!manual && !readSupervisorEnabled()) return false;
  if (!manual && stageEl.classList.contains('collapsed')) return false;

  // If user manually called Hakimi while collapsed, gently expand Hakimi first!
  if (manual && stageEl.classList.contains('collapsed')) {
    stageEl.classList.remove('collapsed');
    try { localStorage.setItem(MUSE_COLLAPSED_STORE, '0'); } catch (_) {}
    layoutMuseStageNow();
  }

  if (!badgeEl || !badgeEl.isConnected) return false;
  const r = badgeEl.getBoundingClientRect();
  const minY = 54;
  const maxY = Math.max(140, museGeom.composerTop - 16);

  if (r.top < minY || r.bottom > maxY) {
    if (!manual) return false;
    try {
      badgeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (_) {}
    window.clearTimeout(superviseState.pendingScrollTimer);
    superviseState.pendingScrollTimer = window.setTimeout(() => {
      superviseState.pendingScrollTimer = 0;
      dispatchHakimiSupervise(badgeEl, meta, kind, { manual: true, reason, scrolledOnce: true });
    }, opts && opts.scrolledOnce ? 80 : 280);
    return true;
  }

  // Respect reduced-motion gracefully without giant leaps
  const modelName = (meta && (meta.shortName || meta.modelLabel || meta.model)) || 'AI 模型';
  const entryKey = (badgeEl.dataset && badgeEl.dataset.supKey) || (meta && meta.id) || 'latest';
  if (museMotion.reducedMotion) {
    recordBadgeReaction(entryKey, kind, badgeEl);
    triggerBadgeHitPulse(badgeEl, kind, 1);
    say(pickSuperviseLine(kind, modelName, reason), 3000);
    return true;
  }

  const landing = computeSuperviseLanding(badgeEl);
  if (!landing) return false;

  const wasChain = superviseState.active;
  const startX = museMotion.x;
  const startY = wasChain ? museMotion.y : museGeom.baseY;
  const dist = Math.hypot(landing.landX - startX, landing.landY - startY);
  const leapOutMs = Math.round(Math.max(380, Math.min(640, 300 + dist * 0.42)));
  const leapBackMs = Math.round(Math.max(390, Math.min(600, 300 + dist * 0.40)));
  const arcLift = Math.max(58, Math.min(185, dist * 0.28 + Math.abs(startY - landing.landY) * 0.24));

  superviseState.active = true;
  superviseState.kind = kind;
  superviseState.phase = 'crouch';
  superviseState.crouchDurMs = wasChain ? 95 : 185;
  superviseState.phaseStartMs = performance.now();
  superviseState.startX = startX;
  superviseState.startY = startY;
  superviseState.landX = landing.landX;
  superviseState.landY = landing.landY;
  superviseState.targetLandX = landing.landX;
  superviseState.targetLandY = landing.landY;
  superviseState.ctrlX = (startX + landing.landX) * 0.5 + (landing.landX - startX) * 0.06;
  superviseState.ctrlY = Math.min(startY, landing.landY) - arcLift;
  superviseState.leapOutMs = leapOutMs;
  superviseState.leapBackMs = leapBackMs;
  superviseState.faceToBadge = landing.faceToBadge;
  superviseState.targetEl = badgeEl;
  superviseState.targetMeta = { id: entryKey, shortName: modelName };
  superviseState.reason = reason;
  superviseState.hit1Done = false;
  superviseState.hit2Done = false;
  superviseState.puffDone = false;
  superviseState.lastTrailMs = 0;
  superviseState.overridePose = 'idle';
  if (!manual) superviseState.lastAutoAt = Date.now();

  museMotion.action = 'supervise';
  museMotion.y = startY;
  museMotion.hasY = true;
  museMotion.facing = landing.landX >= startX ? 1 : -1;

  stageEl.classList.add('supervising');
  stageEl.classList.remove('sup-angry', 'sup-bonk', 'sup-praise');
  stageEl.classList.add(kind === 'slap' ? 'sup-angry' : (kind === 'bonk' ? 'sup-bonk' : 'sup-praise'));
  applyPoseFrame();
  startMuseMotionLoop();
  return true;
}

function stepHakimiSupervision(ts, dt) {
  if (!superviseState.active || !stageEl || !bodyEl) return false;
  const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOutQuad = (x) => 1 - (1 - x) * (1 - x);
  const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
  const clampV = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // Smooth exponential follow for gentle scroll tracking (zero DOM reads inside rAF!)
  const followK = Math.min(1, dt * 14);
  superviseState.landX += (superviseState.targetLandX - superviseState.landX) * followK;
  superviseState.landY += (superviseState.targetLandY - superviseState.landY) * followK;

  const elapsed = ts - superviseState.phaseStartMs;
  let bodyY = 0;
  let rotDeg = 0;
  let sx = 1;
  let sy = 1;
  let displayFacing = museMotion.facing;
  let shadowScale = 1;
  let shadowOpacity = 0.85;
  let offsetX = 0;

  if (superviseState.phase === 'crouch') {
    const dur = superviseState.crouchDurMs || 185;
    const p = clampV(elapsed / dur, 0, 1);
    const sq = Math.sin(p * Math.PI * 0.85);
    displayFacing = superviseState.landX >= superviseState.startX ? 1 : -1;
    museMotion.facing = displayFacing;
    museMotion.x = superviseState.startX;
    museMotion.y = superviseState.startY;
    sx = 1 + sq * 0.16;
    sy = 1 - sq * 0.20;
    bodyY = sq * 7.5;
    rotDeg = -displayFacing * sq * 8.5;
    shadowScale = 1 + sq * 0.14;
    if (p >= 0.90 && !superviseState.puffDone) {
      superviseState.puffDone = true;
      spawnSupRing(museMotion.x + museGeom.stageW * 0.5, museMotion.y + museGeom.stageH - 14, 'puff');
    }
    if (p >= 1) {
      superviseState.phase = 'leap_out';
      superviseState.phaseStartMs = ts;
      superviseState.overridePose = 'done';
      applyPoseFrame();
    }
  } else if (superviseState.phase === 'leap_out') {
    const dur = superviseState.leapOutMs;
    const p = clampV(elapsed / dur, 0, 1);
    // Weighted launch-glide-land curve (brisk spring takeoff + airy apex + crisp landing)
    const u = easeInOutCubic(p) * 0.64 + easeOutQuad(p) * 0.36;
    const inv = 1 - u;
    const x0 = superviseState.startX, y0 = superviseState.startY;
    const cx = superviseState.ctrlX, cy = superviseState.ctrlY;
    const x2 = superviseState.landX, y2 = superviseState.landY;

    museMotion.x = inv * inv * x0 + 2 * inv * u * cx + u * u * x2;
    museMotion.y = inv * inv * y0 + 2 * inv * u * cy + u * u * y2;

    const vx = 2 * inv * (cx - x0) + 2 * u * (x2 - cx);
    const vy = 2 * inv * (cy - y0) + 2 * u * (y2 - cy);
    displayFacing = p > 0.84 ? superviseState.faceToBadge : (vx >= 0 ? 1 : -1);
    museMotion.facing = displayFacing;

    const speedMag = Math.max(120, Math.hypot(vx, vy));
    rotDeg = clampV((vy / speedMag) * 18 * displayFacing, -17, 17);

    if (p < 0.25) {
      const tp = p / 0.25;
      sx = 1 - Math.sin(tp * Math.PI) * 0.12;
      sy = 1 + Math.sin(tp * Math.PI) * 0.15;
    } else if (p > 0.78) {
      const lp = (p - 0.78) / 0.22;
      sx = 1 - lp * 0.06;
      sy = 1 + lp * 0.08;
    } else {
      sx = 1.03;
      sy = 0.97;
    }

    const air = Math.sin(p * Math.PI);
    shadowScale = Math.max(0.32, 1 - air * 0.62);
    shadowOpacity = Math.max(0.10, 0.82 - air * 0.72);

    if (ts - superviseState.lastTrailMs >= 72 && p > 0.08 && p < 0.90) {
      superviseState.lastTrailMs = ts;
      spawnSupTrail(museMotion.x + museGeom.stageW * 0.5, museMotion.y + museGeom.stageH * 0.62, superviseState.kind);
    }

    if (p >= 1) {
      superviseState.phase = 'land_in';
      superviseState.phaseStartMs = ts;
      superviseState.overridePose = 'idle';
      applyPoseFrame();
      if (superviseState.targetEl && superviseState.targetEl.isConnected) {
        superviseState.targetEl.classList.add('agy-mb-alert');
      }
      spawnSupRing(museMotion.x + museGeom.stageW * 0.5, museMotion.y + museGeom.stageH - 14, 'puff');
    }
  } else if (superviseState.phase === 'land_in') {
    const dur = 155;
    const p = clampV(elapsed / dur, 0, 1);
    const c = Math.sin(p * Math.PI);
    museMotion.x = superviseState.landX;
    museMotion.y = superviseState.landY;
    displayFacing = superviseState.faceToBadge;
    museMotion.facing = displayFacing;
    sx = 1 + c * 0.15;
    sy = 1 - c * 0.16;
    bodyY = c * 5.2;
    shadowScale = 1 + c * 0.12;
    if (p >= 1) {
      superviseState.phase = 'act';
      superviseState.phaseStartMs = ts;
      if (superviseState.targetEl && superviseState.targetEl.isConnected) {
        superviseState.targetEl.classList.remove('agy-mb-alert');
      }
    }
  } else if (superviseState.phase === 'act') {
    const kind = superviseState.kind;
    const face = superviseState.faceToBadge;
    displayFacing = face;
    museMotion.facing = face;
    museMotion.x = superviseState.landX;
    museMotion.y = superviseState.landY;
    const tSec = elapsed / 1000;
    const hitX = museMotion.x + (face > 0 ? museGeom.stageW - 6 : 6);
    const hitY = museMotion.y + museGeom.stageH * 0.58;
    const meta = superviseState.targetMeta || {};

    if (kind === 'slap') {
      // Two rhythmic comic slaps: Wind-up -> Slap #1 -> Beat -> Backhand Wind-up -> Slap #2 -> Smug Huff!
      if (tSec < 0.22) {
        const p = easeOutQuad(tSec / 0.22);
        offsetX = -face * p * 10;
        rotDeg = -face * p * 20;
        sx = 1 - p * 0.06;
        sy = 1 + p * 0.07;
      } else if (tSec < 0.36) {
        const p = easeOutCubic((tSec - 0.22) / 0.14);
        offsetX = -face * 10 + face * p * 29;
        rotDeg = -face * 20 + face * p * 43;
        sx = 0.94 + p * 0.22;
        sy = 1.07 - p * 0.18;
        if (superviseState.overridePose !== 'done') {
          superviseState.overridePose = 'done';
          applyPoseFrame();
        }
        if (p >= 0.45 && !superviseState.hit1Done) {
          superviseState.hit1Done = true;
          spawnSupRing(hitX, hitY, 'slap');
          spawnSupPaw(hitX, hitY, '🐾', face);
          spawnSupStamp(hitX, hitY - 12, 'slap', '啪！', face > 0 ? -12 : 12);
          triggerBadgeHitPulse(superviseState.targetEl, 'slap', face);
          say(pickSuperviseLine('slap', meta.shortName, superviseState.reason), 3200);
        }
      } else if (tSec < 0.62) {
        const p = (tSec - 0.36) / 0.26;
        offsetX = face * 19 * (1 - easeOutCubic(p));
        rotDeg = face * 23 * (1 - easeOutCubic(p));
        bodyY = -Math.sin(p * Math.PI) * 7.5;
        if (p > 0.4 && superviseState.overridePose !== 'idle') {
          superviseState.overridePose = 'idle';
          applyPoseFrame();
        }
      } else if (tSec < 0.82) {
        const p = easeOutQuad((tSec - 0.62) / 0.20);
        offsetX = -face * p * 12;
        rotDeg = -face * p * 25;
        sx = 1 - p * 0.07;
        sy = 1 + p * 0.08;
      } else if (tSec < 0.96) {
        const p = easeOutCubic((tSec - 0.82) / 0.14);
        offsetX = -face * 12 + face * p * 34;
        rotDeg = -face * 25 + face * p * 51;
        sx = 0.93 + p * 0.26;
        sy = 1.08 - p * 0.21;
        if (superviseState.overridePose !== 'done') {
          superviseState.overridePose = 'done';
          applyPoseFrame();
        }
        if (p >= 0.45 && !superviseState.hit2Done) {
          superviseState.hit2Done = true;
          spawnSupRing(hitX, hitY, 'slap');
          spawnSupRing(hitX + face * 4, hitY - 4, 'slap');
          spawnSupPaw(hitX, hitY - 3, '🐾', face);
          spawnSupStamp(hitX, hitY - 22, 'slap', '啪！×2', face > 0 ? 11 : -11);
          triggerBadgeHitPulse(superviseState.targetEl, 'slap', face);
          recordBadgeReaction(meta.id, 'slap', superviseState.targetEl);
        }
      } else if (tSec < 1.62) {
        const p = (tSec - 0.96) / 0.66;
        offsetX = face * 22 * Math.max(0, 1 - p * 3.2);
        const huff = Math.abs(Math.sin(p * Math.PI * 3));
        bodyY = -huff * 5.5;
        rotDeg = -face * 5 + Math.sin(p * Math.PI * 3) * 4;
        if (p > 0.25 && superviseState.overridePose !== 'idle') {
          superviseState.overridePose = 'idle';
          applyPoseFrame();
        }
      } else {
        startSuperviseReturn(ts);
      }
    } else if (kind === 'bonk') {
      // Two lively hop-bonks from above to wake up slacking models!
      if (tSec < 0.26) {
        const p = tSec / 0.26;
        bodyY = -Math.sin(p * Math.PI * 0.5) * 20;
        rotDeg = -face * p * 12;
        sx = 0.94; sy = 1.08;
        if (superviseState.overridePose !== 'done') { superviseState.overridePose = 'done'; applyPoseFrame(); }
      } else if (tSec < 0.42) {
        const p = easeOutCubic((tSec - 0.26) / 0.16);
        bodyY = -20 + p * 25;
        offsetX = face * p * 11;
        rotDeg = -face * 12 + face * p * 31;
        sx = 0.94 + p * 0.18;
        sy = 1.08 - p * 0.20;
        if (p >= 0.55 && !superviseState.hit1Done) {
          superviseState.hit1Done = true;
          spawnSupRing(hitX, hitY - 4, 'bonk');
          spawnSupPaw(hitX, hitY - 12, '🔨', face);
          spawnSupStamp(hitX, hitY - 18, 'bonk', '咚！', -8);
          triggerBadgeHitPulse(superviseState.targetEl, 'bonk', face);
          say(pickSuperviseLine('bonk', meta.shortName, superviseState.reason), 3200);
        }
      } else if (tSec < 0.72) {
        const p = (tSec - 0.42) / 0.30;
        bodyY = 5 - Math.sin(p * Math.PI * 0.65) * 24;
        offsetX = face * 11 * (1 - p);
        rotDeg = face * 19 * (1 - p) - face * p * 10;
      } else if (tSec < 0.88) {
        const p = easeOutCubic((tSec - 0.72) / 0.16);
        bodyY = -19 + p * 24;
        offsetX = face * p * 13;
        rotDeg = -face * 10 + face * p * 30;
        sx = 0.93 + p * 0.20;
        sy = 1.09 - p * 0.22;
        if (p >= 0.55 && !superviseState.hit2Done) {
          superviseState.hit2Done = true;
          spawnSupRing(hitX, hitY - 4, 'bonk');
          spawnSupPaw(hitX, hitY - 14, '🔨', face);
          spawnSupStamp(hitX, hitY - 24, 'bonk', '咚咚！快干活', 9);
          triggerBadgeHitPulse(superviseState.targetEl, 'bonk', face);
          recordBadgeReaction(meta.id, 'bonk', superviseState.targetEl);
        }
      } else if (tSec < 1.50) {
        const p = (tSec - 0.88) / 0.62;
        offsetX = face * 13 * Math.max(0, 1 - p * 2.8);
        bodyY = -Math.abs(Math.sin(p * Math.PI * 4)) * 4.5;
        rotDeg = Math.sin(p * Math.PI * 4) * 5;
        if (p > 0.2 && superviseState.overridePose !== 'idle') { superviseState.overridePose = 'idle'; applyPoseFrame(); }
      } else {
        startSuperviseReturn(ts);
      }
    } else {
      // Praise: joyful 360° sparkle twirl + high-five tap!
      if (superviseState.overridePose !== 'done') { superviseState.overridePose = 'done'; applyPoseFrame(); }
      if (tSec < 0.72) {
        const p = tSec / 0.72;
        const eased = easeOutCubic(p);
        bodyY = -Math.sin(p * Math.PI) * 22;
        rotDeg = eased * 360 * face;
        const pop = 1 + Math.sin(p * Math.PI) * 0.12;
        sx = pop; sy = pop;
        if (p >= 0.42 && !superviseState.hit1Done) {
          superviseState.hit1Done = true;
          spawnSupRing(hitX, hitY, 'praise');
          spawnSupStamp(hitX, hitY - 16, 'praise', '✨ 干得漂亮！', -6);
          triggerBadgeHitPulse(superviseState.targetEl, 'praise', face);
          recordBadgeReaction(meta.id, 'praise', superviseState.targetEl);
          fireHakimiSparkles();
          ambientCelebrate();
          say(pickSuperviseLine('praise', meta.shortName, superviseState.reason), 3000);
        }
      } else if (tSec < 1.40) {
        const p = (tSec - 0.72) / 0.68;
        const hop = Math.abs(Math.sin(p * Math.PI * 3));
        bodyY = -hop * 9;
        rotDeg = Math.sin(p * Math.PI * 3) * 9;
        sx = 1 + (1 - hop) * 0.05;
        sy = 1 - (1 - hop) * 0.04;
      } else {
        startSuperviseReturn(ts);
      }
    }
  } else if (superviseState.phase === 'crouch_back') {
    const dur = 135;
    const p = clampV(elapsed / dur, 0, 1);
    const sq = Math.sin(p * Math.PI * 0.85);
    displayFacing = superviseState.returnX >= superviseState.landX ? 1 : -1;
    museMotion.facing = displayFacing;
    museMotion.x = superviseState.landX;
    museMotion.y = superviseState.landY;
    sx = 1 + sq * 0.14;
    sy = 1 - sq * 0.17;
    bodyY = sq * 6;
    rotDeg = -displayFacing * sq * 7;
    if (p >= 1) {
      superviseState.phase = 'leap_back';
      superviseState.phaseStartMs = ts;
      superviseState.overridePose = 'done';
      applyPoseFrame();
    }
  } else if (superviseState.phase === 'leap_back') {
    const dur = superviseState.leapBackMs;
    const p = clampV(elapsed / dur, 0, 1);
    const u = easeInOutCubic(p) * 0.66 + easeOutQuad(p) * 0.34;
    const inv = 1 - u;
    const x0 = superviseState.landX, y0 = superviseState.landY;
    const cx = superviseState.returnCtrlX, cy = superviseState.returnCtrlY;
    const x2 = superviseState.returnX, y2 = museGeom.baseY;

    museMotion.x = inv * inv * x0 + 2 * inv * u * cx + u * u * x2;
    museMotion.y = inv * inv * y0 + 2 * inv * u * cy + u * u * y2;

    const vx = 2 * inv * (cx - x0) + 2 * u * (x2 - cx);
    const vy = 2 * inv * (cy - y0) + 2 * u * (y2 - cy);
    displayFacing = vx >= 0 ? 1 : -1;
    museMotion.facing = displayFacing;
    const speedMag = Math.max(120, Math.hypot(vx, vy));
    rotDeg = clampV((vy / speedMag) * 16 * displayFacing, -16, 16);

    const air = Math.sin(p * Math.PI);
    sx = 1 - air * 0.06;
    sy = 1 + air * 0.08;
    shadowScale = Math.max(0.32, 1 - air * 0.60);
    shadowOpacity = Math.max(0.10, 0.82 - air * 0.70);

    if (ts - superviseState.lastTrailMs >= 80 && p > 0.10 && p < 0.88) {
      superviseState.lastTrailMs = ts;
      spawnSupTrail(museMotion.x + museGeom.stageW * 0.5, museMotion.y + museGeom.stageH * 0.62, superviseState.kind);
    }

    if (p >= 1) {
      superviseState.phase = 'land_back';
      superviseState.phaseStartMs = ts;
      superviseState.overridePose = '';
      applyPoseFrame();
      spawnSupRing(superviseState.returnX + museGeom.stageW * 0.5, museGeom.baseY + museGeom.stageH - 14, 'puff');
    }
  } else if (superviseState.phase === 'land_back') {
    const dur = 180;
    const p = clampV(elapsed / dur, 0, 1);
    const c = Math.sin(p * Math.PI) * (1 - p * 0.35);
    museMotion.x = superviseState.returnX;
    museMotion.y = museGeom.baseY;
    sx = 1 + c * 0.14;
    sy = 1 - c * 0.15;
    bodyY = c * 5.2;
    shadowScale = 1 + c * 0.10;
    shadowOpacity = 0.85;
    if (p >= 1) {
      superviseState.active = false;
      superviseState.phase = 'idle';
      superviseState.overridePose = '';
      superviseState.targetEl = null;
      museMotion.action = 'stand';
      museMotion.x = superviseState.returnX;
      museMotion.y = museGeom.baseY;
      museMotion.nextWalkAt = ts + 1400 + Math.random() * 1200;
      museMotion.nextWorkScootAt = ts + 900;
      stageEl.classList.remove('supervising', 'sup-angry', 'sup-bonk', 'sup-praise');
      applyPoseFrame();
      applyStageTransform(museMotion.x, museGeom.baseY);
      bodyEl.style.transform = 'translate3d(0,0,0) scaleX(' + displayFacing + ') scaleY(1) rotate(0deg)';
      if (shadowEl) { shadowEl.style.transform = 'translate3d(0,0,0) scaleX(1)'; shadowEl.style.opacity = '0.85'; }
      return false;
    }
  }

  applyStageTransform(museMotion.x + offsetX, museMotion.y);
  syncComposerSprintVisuals(false, false, displayFacing);
  bodyEl.style.transform =
    'translate3d(0,' + bodyY.toFixed(2) + 'px,0) ' +
    'scaleX(' + (displayFacing * sx).toFixed(3) + ') ' +
    'scaleY(' + sy.toFixed(3) + ') ' +
    'rotate(' + rotDeg.toFixed(2) + 'deg)';
  if (shadowEl) {
    shadowEl.style.transform = 'translate3d(0,0,0) scaleX(' + shadowScale.toFixed(3) + ')';
    shadowEl.style.opacity = shadowOpacity.toFixed(2);
  }
  return true;
}

function startSuperviseReturn(ts) {
  superviseState.phase = 'crouch_back';
  superviseState.phaseStartMs = ts;
  superviseState.overridePose = 'idle';
  applyPoseFrame();
  const returnX = Math.max(museGeom.minX, Math.min(museGeom.maxX, superviseState.landX));
  superviseState.returnX = returnX;
  const dist = Math.hypot(returnX - superviseState.landX, museGeom.baseY - superviseState.landY);
  superviseState.leapBackMs = Math.round(Math.max(380, Math.min(580, 290 + dist * 0.38)));
  superviseState.returnCtrlX = (superviseState.landX + returnX) * 0.5;
  superviseState.returnCtrlY = Math.min(superviseState.landY, museGeom.baseY) - Math.max(52, Math.min(150, dist * 0.25));
}

function findVisibleTargetChip(preferEntryId) {
  const minY = 54;
  const maxY = Math.max(140, (museGeom.composerTop || window.innerHeight - 100) - 14);
  if (preferEntryId && preferEntryId !== 'latest') {
    const row = document.querySelector('.agy-mb-row[data-entry-id="' + CSS.escape(preferEntryId) + '"]');
    if (row) {
      // If a sub-worker errored, target that specific sub-worker chip!
      const errSub = row.querySelector('.agy-mb-sub.is-error');
      const chip = errSub || row.querySelector('.agy-mb-chip');
      if (chip) {
        const r = chip.getBoundingClientRect();
        if (r.width > 0 && r.top >= minY && r.bottom <= maxY) return chip;
      }
    }
  }
  const allRows = Array.from(document.querySelectorAll('.agy-mb-row'));
  for (let i = allRows.length - 1; i >= 0; i--) {
    const chip = allRows[i].querySelector('.agy-mb-chip');
    if (!chip) continue;
    const r = chip.getBoundingClientRect();
    if (r.width > 0 && r.top >= minY && r.bottom <= maxY) return chip;
  }
  return allRows.length ? allRows[allRows.length - 1].querySelector('.agy-mb-chip') : null;
}

function onSupervisionTelemetryUpdate(payload) {
  lastSupPayload = payload;
  const convId = payload && payload.activeConversationId;
  if (convId) loadSupReactionsForConv(convId);
  if (!readSupervisorEnabled()) return;

  scheduleSyncModelBadges();

  const sup = payload && payload.supervision;
  if (!sup) return;
  const sig = sup.latestSignal;

  // On initial load / conversation switch, seed existing historical signal ID so we don't randomly slap old history
  if (convId && convId !== superviseState.seedConvId) {
    superviseState.seedConvId = convId;
    if (sig && sig.id && !String(sig.id).startsWith('stall_')) {
      superviseState.handledSignals.add(sig.id);
    }
    return;
  }

  if (!sig || !sig.id || superviseState.handledSignals.has(sig.id)) return;
  if (superviseState.active || wuhunState.active) return;
  if ((Date.now() - superviseState.lastAutoAt) < 12000) return;

  superviseState.handledSignals.add(sig.id);
  window.setTimeout(() => {
    syncConversationModelBadges();
    const chip = findVisibleTargetChip(sig.targetId);
    if (!chip) return;
    const meta = chip.__agyMeta || { id: sig.targetId || 'latest', shortName: sig.shortName || 'AI 模型' };
    dispatchHakimiSupervise(chip, meta, sig.kind || 'slap', { manual: false, reason: sig.reason || '' });
  }, 180);
}

function checkLiveDomStallForSupervisor() {
  if (!readSupervisorEnabled() || superviseState.active || wuhunState.active || document.hidden) return;
  if (!isBusy()) {
    superviseState.lastDomActivityAt = 0;
    superviseState.lastDomActivityLen = 0;
    return;
  }
  const blocks = collectConversationResponseBlocks();
  const last = blocks.length ? blocks[blocks.length - 1] : null;
  const curLen = last ? (last.textContent || '').length : 0;
  const now = Date.now();
  if (!superviseState.lastDomActivityAt || curLen !== superviseState.lastDomActivityLen) {
    superviseState.lastDomActivityAt = now;
    superviseState.lastDomActivityLen = curLen;
    return;
  }
  const domStallSec = (now - superviseState.lastDomActivityAt) / 1000;
  if (domStallSec >= 16 && (now - superviseState.lastDomStallBonkAt) >= 28000 && (now - superviseState.lastAutoAt) >= 12000) {
    superviseState.lastDomStallBonkAt = now;
    syncConversationModelBadges();
    const chip = findVisibleTargetChip('latest');
    if (chip) {
      const meta = chip.__agyMeta || { id: 'live_active', shortName: '当前模型' };
      dispatchHakimiSupervise(chip, meta, 'bonk', {
        manual: false,
        reason: '卡壳 ' + Math.round(domStallSec) + 's 没新产出，敲打催更！'
      });
    }
  }
}

function triggerSupervisorDemo(kind) {
  const actKind = (kind === 'bonk' || kind === 'praise') ? kind : 'slap';
  if (!readSupervisorEnabled()) applySupervisorEnabled(true);
  syncConversationModelBadges();
  let chip = findVisibleTargetChip('latest');
  let meta = chip && chip.__agyMeta;

  if (!chip) {
    // Empty chat fallback: spawn a sleek temporary demo target chip in mid-screen so user can preview immediately!
    let dummy = document.getElementById('agy-sup-demo-dummy');
    if (!dummy) {
      dummy = document.createElement('div');
      dummy.id = 'agy-sup-demo-dummy';
      dummy.className = 'notranslate';
      dummy.setAttribute('data-agy-own', '1');
      document.body.appendChild(dummy);
    }
    const demoMeta = {
      id: 'demo_opus_5_5',
      model: 'claude-opus-5-5-high',
      modelLabel: 'Claude Opus 5.5 · HIGH',
      shortName: 'Opus 5.5',
      family: 'anthropic',
      tone: 'opus',
      effort: 'HIGH',
      summary: '试玩目标 · 3D 视觉渲染模块',
      tokPerSec: 52,
      durationSec: 18,
      errorCount: actKind === 'slap' ? 1 : 0,
      status: actKind === 'slap' ? 'error' : 'done'
    };
    dummy.innerHTML = '';
    const dChip = document.createElement('span');
    dChip.className = 'agy-mb-chip' + (actKind === 'slap' ? ' is-error' : '');
    dChip.setAttribute('data-tone', 'opus');
    dChip.setAttribute('data-sup-key', 'demo_opus_5_5');
    dChip.innerHTML = buildChipInnerHtml(demoMeta, { isSub: false, isLive: false });
    dChip.__agyMeta = demoMeta;
    applyReactionVisualsToChip(dChip, getBadgeReaction('demo_opus_5_5'));
    dummy.appendChild(dChip);
    chip = dChip;
    meta = demoMeta;
    window.clearTimeout(superviseState.demoDummyTimer);
    superviseState.demoDummyTimer = window.setTimeout(() => {
      const el = document.getElementById('agy-sup-demo-dummy');
      if (el && !superviseState.active) { try { el.remove(); } catch (_) {} }
    }, 6500);
  }

  dispatchHakimiSupervise(chip, meta, actKind, {
    manual: true,
    reason: actKind === 'slap' ? '试玩双连巴掌' : (actKind === 'bonk' ? '试玩敲打催更' : '试玩击掌夸夸')
  });
}

if (!window.__AGY_SUPERVISE_EVENTS__) {
  window.__AGY_SUPERVISE_EVENTS__ = true;
  window.addEventListener('scroll', () => {
    if (superviseState.active && !superviseState.anchorRafId) {
      superviseState.anchorDirty = true;
      superviseState.anchorRafId = window.requestAnimationFrame(refreshSuperviseAnchor);
    }
  }, { passive: true, capture: true });
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (t && t.closest('.agy-mb-row')) return;
    document.querySelectorAll('.agy-mb-row.actions-open').forEach((r) => r.classList.remove('actions-open'));
  }, { passive: true });
}

// ==================== Part 4: Codex Context Ring + Popover + Side Panel ====================

const SEG_COLOR_HEX = {
  tools: '#0d9488',
  messages: '#2563eb',
  system: '#d97706',
  rules: '#64748b',
  thinking: '#7c3aed'
};

let popHideTimer = 0;

function fmtCompact(n) {
  const v = Number(n || 0);
  if (v >= 1000000) return (v / 1000000).toFixed(v >= 10000000 ? 1 : 2).replace(/\.00$/, '') + 'M';
  if (v >= 1000) return (v / 1000).toFixed(v >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'K';
  return String(v);
}

function fmtResetShort(sec) {
  if (sec === null || sec === undefined || sec < 0) return '';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.max(1, Math.floor((sec % 3600) / 60));
  if (d > 0) return d + '天' + h + 'h 后重置';
  if (h > 0) return h + 'h' + m + 'm 后重置';
  return m + 'm 后重置';
}

function escHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function findPermissionButtonInComposer(composer) {
  if (!composer) return null;
  const micBtn = composer.querySelector('button[data-tooltip-id="input-send-button-record-tooltip"]');
  const sendBtn = composer.querySelector('button[data-testid="input-send-button"], button[data-testid="input-stop-button"], button[aria-label*="Send"], button[aria-label*="发送"]');
  const buttons = Array.from(composer.querySelectorAll('button, [role="button"]')).filter((b) => b.id !== 'agy-codex-ctx-btn');

  const permRx = /\b(Turbo|Auto|Strict|Review|Ask|Sandbox|Always\s*proceed|Request\s*review)\b|自动|极速|严格|审核|沙箱|始终允许|请求审查/i;
  for (let i = 0; i < buttons.length; i++) {
    const b = buttons[i];
    if (b === micBtn || b === sendBtn) continue;
    const txt = (b.textContent || '').replace(/\s+/g, ' ').trim();
    const aria = (b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '');
    if (permRx.test(txt) || /permission|execution|policy|sandbox|权限|执行策略/i.test(aria)) {
      return b;
    }
  }

  if (micBtn && micBtn.previousElementSibling && micBtn.previousElementSibling.id !== 'agy-codex-ctx-btn') {
    return micBtn;
  }
  return micBtn || sendBtn || null;
}

function ensurePulseSideDrawer() {
  let drawer = document.getElementById('agy-pulse-drawer');
  if (drawer) return drawer;

  drawer = document.createElement('aside');
  drawer.id = 'agy-pulse-drawer';
  drawer.className = 'notranslate';
  drawer.inert = true;
  drawer.setAttribute('aria-label', 'Gemini 额度与上下文');
  drawer.innerHTML =
    '<div class="pulse-switch-sheen" aria-hidden="true"></div>' +
    '<div class="pulse-drawer-head">' +
      '<span class="pulse-drawer-title">' +
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--gs-accent,#1a73e8)" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9" stroke-opacity="0.25"/><path d="M12 3a9 9 0 1 1-8.4 12.2"/><path d="M12 7.5c.3 2.2 2.3 4.2 4.5 4.5-2.2.3-4.2 2.3-4.5 4.5-.3-2.2-2.3-4.2-4.5-4.5 2.2-.3 4.2-2.3 4.5-4.5Z" fill="var(--gs-accent,#1a73e8)" stroke="none"/></svg>' +
        '<span>Gemini 额度与上下文</span>' +
      '</span>' +
      '<div class="pulse-drawer-actions">' +
        '<button type="button" class="pulse-switch-btn" aria-label="切换到 Token 体检与控制中心" title="切换到 Token 体检与控制中心">Token 体检 ⇄</button>' +
        '<button type="button" class="pulse-close" aria-label="关闭额度面板" title="关闭额度面板（Esc）">关闭</button>' +
      '</div>' +
    '</div>' +
    '<iframe id="agy-pulse-iframe" title="Gemini Pulse"></iframe>';

  drawer.querySelector('.pulse-switch-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (typeof openControlCenter === 'function') {
      openControlCenter(typeof ccState === 'object' && ccState ? ccState.activeTab : 'overview', { switchedFromPulse: true });
    }
  });
  drawer.querySelector('.pulse-close').addEventListener('click', () => closePulseViews(true));

  document.body.appendChild(drawer);
  return drawer;
}

function notifyPulseFrame(msg) {
  const frame = document.getElementById('agy-pulse-iframe');
  if (!frame || !frame.src || !frame.contentWindow) return;
  try {
    frame.contentWindow.postMessage(msg, new URL(frame.src).origin);
  } catch (_) {}
}

function closeThemeMenu() {
  document.getElementById('agy-theme-menu')?.classList.remove('open');
}

function closeUpdatePopover() {
  document.getElementById('agy-kit-update-pop')?.classList.remove('open');
}

function closePulseViews(restoreFocus = false, includeMenus = true) {
  const drawer = document.getElementById('agy-pulse-drawer');
  const pop = document.getElementById('agy-codex-ctx-popover');
  if (includeMenus) {
    closeThemeMenu();
    closeUpdatePopover();
  }
  if (!drawer?.classList.contains('open') && !pop?.classList.contains('open')) return false;
  window.clearTimeout(popHideTimer);
  pop?.classList.remove('open');
  if (drawer && drawer.classList.contains('open')) {
    drawer.classList.remove('open');
    drawer.inert = true;
    notifyPulseFrame({ type: 'gemini-pulse:active', active: false });
  }
  const btn = document.getElementById('agy-codex-ctx-btn');
  if (btn) {
    btn.classList.remove('drawer-open');
    btn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) btn.focus({ preventScroll: true });
  }
  return true;
}

function dismissPulseOutside(event) {
  const target = event.target;
  if (target instanceof Element) {
    if (target.closest('#agy-theme-menu, #agy-inline-theme-btn')) {
      closeUpdatePopover();
      closePulseViews(false, false);
      return;
    }
    if (target.closest('#agy-kit-update-pop, #agy-kit-update-wrap')) {
      closeThemeMenu();
      closePulseViews(false, false);
      return;
    }
    if (target.closest('#agy-cc-drawer, #agy-cc-status-btn')) {
      closeThemeMenu();
      closeUpdatePopover();
      return;
    }
    if (target.closest('#agy-pulse-drawer, #agy-codex-ctx-popover, #agy-codex-ctx-btn')) {
      closeThemeMenu();
      closeUpdatePopover();
      return;
    }
  }
  closePulseViews(false, true);
}

if (!window.__AGY_GLOBAL_LISTENERS__) {
  window.__AGY_GLOBAL_LISTENERS__ = true;
  document.addEventListener('pointerdown', dismissPulseOutside, true);
  document.addEventListener('click', dismissPulseOutside, true);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      const comfortCard = document.getElementById('hakimi-comfort-card');
      if (comfortCard && comfortCard.classList.contains('open')) {
        comfortCard.classList.remove('open');
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (wuhunState.active) {
        healShatterScreen('quiet');
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (typeof closeCrudSheet === 'function' && closeCrudSheet()) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (typeof closeControlCenter === 'function' && closeControlCenter(true)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (closeInlineAskPopover()) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (closePulseViews(true)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
  }, true);
  window.addEventListener('message', (event) => {
    if (event.data !== 'gemini-pulse:close') return;
    const frame = document.getElementById('agy-pulse-iframe');
    if (frame?.src && event.source === frame.contentWindow && event.origin === new URL(frame.src).origin) {
      closePulseViews(true);
    }
  });
}

function buildPulseUrl(pathAndQuery) {
  const port = normalizeTelemetryPort(window.__agyTelemetryPort);
  if (!port) return '';
  const sep = pathAndQuery.indexOf('?') === -1 ? '?' : '&';
  const tok = window.__agyTelemetryToken ? (sep + 'token=' + encodeURIComponent(window.__agyTelemetryToken)) : '';
  return 'http://127.0.0.1:' + port + pathAndQuery + tok;
}

function triggerPulseDrawerSheen() {
  const drawer = document.getElementById('agy-pulse-drawer');
  if (!drawer) return;
  const sheen = drawer.querySelector('.pulse-switch-sheen');
  if (!sheen) return;
  sheen.classList.remove('is-sweeping');
  window.requestAnimationFrame(() => {
    if (drawer.inert) return;
    sheen.classList.add('is-sweeping');
    window.setTimeout(() => sheen.classList.remove('is-sweeping'), 420);
  });
}

function togglePulseSidePanel(opts) {
  const existed = Boolean(document.getElementById('agy-pulse-drawer'));
  const drawer = ensurePulseSideDrawer();
  const forceOpen = Boolean(opts && opts.forceOpen);
  if (!forceOpen && (drawer.classList.contains('open') || !drawer.inert)) {
    closePulseViews(true);
    return;
  }
  if (typeof closeControlCenter === 'function') closeControlCenter(false);
  document.getElementById('agy-codex-ctx-popover')?.classList.remove('open');
  const port = normalizeTelemetryPort(window.__agyTelemetryPort);
  if (!port) {
    say('额度服务尚未就绪，请先启用 gemini-pulse 插件或稍候重试', 2600);
    return;
  }
  const surf = getEffectiveSurfaceForPulse();
  const frame = drawer.querySelector('iframe');
  const tokenSig = String(port) + ':' + String(window.__agyTelemetryToken || '');
  if (!frame.src || frame.dataset.portSig !== tokenSig) {
    frame.dataset.surf = surf;
    frame.dataset.portSig = tokenSig;
    frame.src = buildPulseUrl('/?theme=' + encodeURIComponent(surf));
  } else {
    if (frame.dataset.surf !== surf) {
      frame.dataset.surf = surf;
      notifyPulseFrame({ type: 'gemini-pulse:surface', surface: surf });
    }
    notifyPulseFrame({ type: 'gemini-pulse:active', active: true });
  }
  drawer.inert = false;
  const btn = document.getElementById('agy-codex-ctx-btn');
  if (btn) {
    btn.classList.add('drawer-open');
    btn.setAttribute('aria-expanded', 'true');
  }
  if (!existed) {
    void drawer.offsetWidth;
  }
  window.requestAnimationFrame(() => {
    if (drawer.inert) return;
    drawer.classList.add('open');
    if (opts && opts.switchedFromCc) triggerPulseDrawerSheen();
    drawer.querySelector('.pulse-close')?.focus({ preventScroll: true });
  });
  window.setTimeout(scheduleLayoutMuseStage, 260);
}

function positionCodexPopover() {
  const pop = document.getElementById('agy-codex-ctx-popover');
  const btn = document.getElementById('agy-codex-ctx-btn');
  if (!pop || !btn || !pop.classList.contains('open')) return;
  const r = btn.getBoundingClientRect();
  if (r.width === 0) {
    pop.classList.remove('open');
    return;
  }
  const w = pop.offsetWidth || 288;
  const h = pop.offsetHeight || 176;
  let left = r.left + r.width / 2 - w / 2;
  left = Math.max(10, Math.min(window.innerWidth - w - 10, left));
  let top = r.top - h - 10;
  if (top < 10) top = r.bottom + 10;
  pop.style.left = Math.round(left) + 'px';
  pop.style.top = Math.round(top) + 'px';
}

function renderCodexPopoverContent(payload) {
  const pop = document.getElementById('agy-codex-ctx-content');
  if (!pop) return;
  const m = payload && payload.metrics;
  if (!m) {
    const readyHint = normalizeTelemetryPort(window.__agyTelemetryPort)
      ? '发送首条消息后即可实时统计上下文构成与模型配额。'
      : '未检测到本地 gemini-pulse 额度服务，开启插件后将自动接入。';
    pop.innerHTML =
      '<div class="cpop-head"><span class="cpop-title">上下文窗口</span><span class="cpop-badge">待就绪</span></div>' +
      '<div style="color:var(--gs-ink-2);font-size:11.5px;">' + escHtml(readyHint) + '</div>' +
      '<button type="button" class="cpop-foot-btn" id="cpopOpenSideBtn"><span>在侧边窗口打开额度看板</span><span>→</span></button>';
  } else {
    const bList = m.breakdown || [];
    const barSegs = bList.map((b) => {
      const w = m.contextLimit > 0 ? Math.max(0.8, (b.tokens / m.contextLimit) * 100) : 0;
      return '<div style="height:100%;width:' + w.toFixed(1) + '%;background:' + (SEG_COLOR_HEX[b.key] || '#1a73e8') + '"></div>';
    }).join('');

    const rate = m.latestStepTokPerSec > 0 ? m.latestStepTokPerSec : (m.avgTokPerSec || 0);
    const activePool = payload.quota && payload.quota.activePool;
    let quotaHtml = '';
    if (activePool && (activePool.window5h || activePool.windowWeekly)) {
      const qRows = [];
      if (Number.isFinite(activePool.window5h?.remainingPct)) {
        const rst = fmtResetShort(activePool.window5h.resetInSec);
        qRows.push(
          '<div class="cpop-quota-row">' +
            '<span style="color:var(--gs-ink-2)">' + escHtml(activePool.label) + ' · 5h</span>' +
            '<span><strong>剩余 ' + activePool.window5h.remainingPct + '%</strong>' + (rst ? ' <small style="color:var(--gs-ink-3)">(' + escHtml(rst) + ')</small>' : '') + '</span>' +
          '</div>'
        );
      }
      if (Number.isFinite(activePool.windowWeekly?.remainingPct)) {
        const weeklyReset = fmtResetShort(activePool.windowWeekly.resetInSec);
        qRows.push(
          '<div class="cpop-quota-row">' +
            '<span style="color:var(--gs-ink-2)">每周池余量</span>' +
            '<span><strong>剩余 ' + activePool.windowWeekly.remainingPct + '%</strong>' + (weeklyReset ? ' <small>(' + escHtml(weeklyReset) + ')</small>' : '') + '</span>' +
          '</div>'
        );
      }
      if (qRows.length) quotaHtml = '<div class="cpop-div"></div>' + qRows.join('');
    }

    const compactWarn = (Number(m.contextPct || 0) >= 80 && m.capMode !== 'physical')
      ? '<div class="cpop-alert">接近 512K 自动压缩线，建议执行 <code>/compact</code> 或开启新会话以保持高缓存命中。</div>'
      : '';

    const shortModel = (m.activeModelLabel || 'Gemini').replace(/^Gemini\s+/i, '');
    pop.innerHTML =
      '<div class="cpop-head">' +
        '<span class="cpop-title">上下文窗口</span>' +
        '<span class="cpop-badge">' + escHtml(shortModel) + '</span>' +
      '</div>' +
      '<div class="cpop-main">' +
        '<span class="cpop-big">' + fmtCompact(m.latestContextTokens) + ' <small>/ ' + fmtCompact(m.contextLimit) + '</small></span>' +
        '<span class="cpop-rem">剩余 ' + m.remainingPct + '%</span>' +
      '</div>' +
      '<div class="cpop-bar">' + barSegs + '</div>' +
      '<div class="cpop-sub">' +
        '<span>缓存命中 ' + Math.round(m.latestCacheHitPct || m.avgCacheHitPct || 0) + '%</span>' +
        '<span>' + (rate > 0 ? rate.toFixed(1) + ' tok/s' : m.steps + ' 步推理') + '</span>' +
      '</div>' +
      compactWarn +
      quotaHtml +
      '<button type="button" class="cpop-foot-btn" id="cpopOpenSideBtn"><span>在右侧窗口查看完整配额与 7 日明细</span><span>→</span></button>';
  }

  const openBtn = pop.querySelector('#cpopOpenSideBtn');
  if (openBtn) {
    openBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePulseSidePanel();
    });
  }
}

function updateTelemetryUI(payload) {
  if (!payload) return;
  window.__agyLastTelemetry = payload;
  if (typeof payload.isRunning === 'boolean') {
    window.__agyTelemetryRunning = payload.isRunning;
    window.__agyTelemetryRunningAt = Date.now();
  }
  const m = payload.metrics;

  const btn = document.getElementById('agy-codex-ctx-btn');
  if (btn) {
    if (m) {
      const pct = Math.max(0, Math.min(100, Number(m.contextPct || 0)));
      const ctxItem = btn.querySelector('.agy-ctx-item');
      const ctxVal = btn.querySelector('.agy-ctx-val');
      const label = Math.round(pct) + '%';
      if (ctxVal && ctxVal.textContent !== label) ctxVal.textContent = label;
      const level = pct >= 82 ? 'danger' : (pct >= 60 ? 'warn' : 'normal');
      if (ctxItem && ctxItem.getAttribute('data-level') !== level) ctxItem.setAttribute('data-level', level);
      if (btn.getAttribute('data-level') !== level) btn.setAttribute('data-level', level);
    }

    const activePool = payload.quota && payload.quota.activePool;
    const q5hItem = btn.querySelector('.agy-q5h-item');
    const q5hVal = btn.querySelector('.agy-q5h-val');
    if (q5hItem && q5hVal) {
      const rem5h = activePool && activePool.window5h && activePool.window5h.remainingPct;
      if (Number.isFinite(rem5h)) {
        const pct5h = Math.max(0, Math.min(100, Math.round(rem5h)));
        const txt5h = pct5h + '%';
        if (q5hVal.textContent !== txt5h) q5hVal.textContent = txt5h;
        q5hItem.classList.remove('is-hidden');
        const lv5h = pct5h <= 10 ? 'danger' : (pct5h <= 25 ? 'warn' : 'normal');
        if (q5hItem.getAttribute('data-level') !== lv5h) q5hItem.setAttribute('data-level', lv5h);
      } else {
        q5hItem.classList.add('is-hidden');
      }
    }

    const qwkItem = btn.querySelector('.agy-qwk-item');
    const qwkVal = btn.querySelector('.agy-qwk-val');
    if (qwkItem && qwkVal) {
      const remWk = activePool && activePool.windowWeekly && activePool.windowWeekly.remainingPct;
      if (Number.isFinite(remWk)) {
        const pctWk = Math.max(0, Math.min(100, Math.round(remWk)));
        const txtWk = pctWk + '%';
        if (qwkVal.textContent !== txtWk) qwkVal.textContent = txtWk;
        qwkItem.classList.remove('is-hidden');
        const lvWk = pctWk <= 10 ? 'danger' : (pctWk <= 25 ? 'warn' : 'normal');
        if (qwkItem.getAttribute('data-level') !== lvWk) qwkItem.setAttribute('data-level', lvWk);
      } else {
        qwkItem.classList.add('is-hidden');
      }
    }
  }

  const pop = document.getElementById('agy-codex-ctx-popover');
  if (pop && pop.classList.contains('open')) {
    renderCodexPopoverContent(payload);
    positionCodexPopover();
  }

  onTelemetrySpeedUpdate(payload);
  onSupervisionTelemetryUpdate(payload);
  syncHakimiStateThrottled(false);
  syncInlineAskHeaderMeta();

  if (typeof updateControlCenterStatusButton === 'function') {
    updateControlCenterStatusButton(payload);
  }
  const ccAlert = payload.controlCenter && payload.controlCenter.hakimiAlert;
  if (ccAlert && ccAlert.shouldAlert && window.__AGY_HAKIMI__) {
    window.__AGY_HAKIMI__.alert(
      ccAlert.message || '抓到官方/插件在偷烧 Token！点我看账单',
      { ruleId: ccAlert.ruleId || ccAlert.id || 'sse-cc-alert', ms: ccAlert.ms || 6800, tab: ccAlert.tab || 'overview' }
    );
  }
  if (typeof syncControlCenterFromTelemetry === 'function') {
    syncControlCenterFromTelemetry(payload);
  }
}

function normalizeTelemetryPort(p) {
  const num = Number(p);
  return Number.isInteger(num) && num >= 1 && num <= 65535 ? num : null;
}

if (typeof window.__agyTelemetryPort === 'undefined') {
  window.__agyTelemetryPort = normalizeTelemetryPort(
    typeof AGY_TELEMETRY_PORT !== 'undefined' ? AGY_TELEMETRY_PORT : null
  );
} else if (typeof AGY_TELEMETRY_PORT !== 'undefined') {
  const injectedPort = normalizeTelemetryPort(AGY_TELEMETRY_PORT);
  if (injectedPort) window.__agyTelemetryPort = injectedPort;
}
if (typeof AGY_TELEMETRY_TOKEN !== 'undefined' && typeof AGY_TELEMETRY_TOKEN === 'string' && AGY_TELEMETRY_TOKEN) {
  window.__agyTelemetryToken = AGY_TELEMETRY_TOKEN;
} else if (typeof window.__agyTelemetryToken === 'undefined') {
  window.__agyTelemetryToken = '';
}

function connectTelemetryStream(forcedConvTitle) {
  if (window.__agyTelemetryRetryTimer) {
    window.clearTimeout(window.__agyTelemetryRetryTimer);
    window.__agyTelemetryRetryTimer = 0;
  }
  if (window.__agyTelemetryES) {
    try { window.__agyTelemetryES.close(); } catch (_) {}
    window.__agyTelemetryES = null;
  }
  const convTitle = typeof forcedConvTitle === 'string'
    ? forcedConvTitle.trim()
    : (typeof detectActiveConversationTitleFromDom === 'function' ? detectActiveConversationTitleFromDom() : '');
  window.__agyTelemetryConvTitle = convTitle;
  const titleParam = convTitle ? ('&convTitle=' + encodeURIComponent(convTitle)) : '';
  const url = buildPulseUrl('/api/events?conv=auto&view=compact' + titleParam);
  if (!url) return;
  try {
    const es = new EventSource(url);
    window.__agyTelemetryES = es;
    es.onmessage = (evt) => {
      try { updateTelemetryUI(JSON.parse(evt.data)); } catch (_) {}
    };
    es.onerror = () => {
      try { es.close(); } catch (_) {}
      if (window.__agyTelemetryES === es) window.__agyTelemetryES = null;
      window.__agyTelemetryRetryTimer = window.setTimeout(() => connectTelemetryStream(), 4000);
    };
  } catch (_) {}
}

function syncTelemetryStreamConvTitle(nextTitle) {
  const clean = String(nextTitle || '').trim();
  if (!normalizeTelemetryPort(window.__agyTelemetryPort)) return;
  if (window.__agyTelemetryES && (window.__agyTelemetryConvTitle || '') === clean) return;
  if (window.__agyTelemetrySwitchTimer) {
    window.clearTimeout(window.__agyTelemetrySwitchTimer);
  }
  window.__agyTelemetrySwitchTimer = window.setTimeout(() => {
    window.__agyTelemetrySwitchTimer = 0;
    if (window.__agyTelemetryES && (window.__agyTelemetryConvTitle || '') === clean) return;
    connectTelemetryStream(clean);
  }, 40);
}

window.__agySetTelemetry = function(nextPort, nextToken) {
  const valid = normalizeTelemetryPort(nextPort);
  if (!valid) return;
  const tok = typeof nextToken === 'string' ? nextToken : (window.__agyTelemetryToken || '');
  const changed = window.__agyTelemetryPort !== valid || window.__agyTelemetryToken !== tok;
  window.__agyTelemetryPort = valid;
  window.__agyTelemetryToken = tok;
  if (changed || !window.__agyTelemetryES) {
    connectTelemetryStream();
    if (typeof loadToolboxSettingsOnce === 'function') loadToolboxSettingsOnce(true);
  }
  const drawer = document.getElementById('agy-pulse-drawer');
  const frame = document.getElementById('agy-pulse-iframe');
  const nextSig = String(valid) + ':' + tok;
  if (changed && frame && frame.dataset.portSig && frame.dataset.portSig !== nextSig) {
    if (drawer?.classList.contains('open')) {
      const surf = getEffectiveSurfaceForPulse();
      frame.dataset.surf = surf;
      frame.dataset.portSig = nextSig;
      frame.src = buildPulseUrl('/?theme=' + encodeURIComponent(surf));
    } else {
      frame.dataset.portSig = '';
      frame.removeAttribute('src');
    }
  }
};

window.__agySetTelemetryPort = function(nextPort) {
  window.__agySetTelemetry(nextPort, window.__agyTelemetryToken || '');
};

// ==================== Part 4.5: Codex-Style Silent Auto-Update Pill ====================

const UPDATE_DISMISS_STORE = 'agy-kit-update-dismissed:v1';

if (typeof AGY_UPDATER_PORT !== 'undefined' && normalizeTelemetryPort(AGY_UPDATER_PORT)) {
  window.__agyUpdaterPort = normalizeTelemetryPort(AGY_UPDATER_PORT);
}
if (typeof AGY_UPDATER_TOKEN !== 'undefined' && typeof AGY_UPDATER_TOKEN === 'string' && AGY_UPDATER_TOKEN) {
  window.__agyUpdaterToken = AGY_UPDATER_TOKEN;
}
if (typeof AGY_UPDATE_STATE !== 'undefined' && AGY_UPDATE_STATE) {
  window.__agyUpdateState = AGY_UPDATE_STATE;
}

function getDismissedUpdateVersion() {
  try { return localStorage.getItem(UPDATE_DISMISS_STORE) || ''; } catch (_) { return ''; }
}

function dismissUpdateVersion(ver) {
  try { localStorage.setItem(UPDATE_DISMISS_STORE, String(ver || '')); } catch (_) {}
  closeUpdatePopover();
  syncSidebarUpdatePill();
}

async function callUpdaterApi(endpoint, method = 'POST') {
  const port = normalizeTelemetryPort(window.__agyUpdaterPort);
  const tok = window.__agyUpdaterToken || '';
  if (!port || !tok) throw new Error('updater_unavailable');
  const res = await fetch('http://127.0.0.1:' + port + endpoint, {
    method,
    headers: { 'X-Agy-Kit-Token': tok }
  });
  return res.json();
}

const UPDATE_AUTO_APPLY_STORE = 'agy-auto-apply-hot-update:v1';
const UPDATE_AUTO_FAIL_STORE = 'agy-auto-apply-failed-ver:v1';

function readAutoApplyHotUpdate() {
  try { return localStorage.getItem(UPDATE_AUTO_APPLY_STORE) !== '0'; } catch (_) { return true; }
}

function setAutoApplyHotUpdate(enabled) {
  try { localStorage.setItem(UPDATE_AUTO_APPLY_STORE, enabled ? '1' : '0'); } catch (_) {}
}

function syncControlCenterVersionBadge() {
  const badge = document.querySelector('.agy-cc-ver-badge');
  if (!badge) return;
  const st = window.__agyUpdateState;
  const curVer = (st && st.currentVersion) || (typeof AGY_KIT_META !== 'undefined' && AGY_KIT_META && AGY_KIT_META.version) || '1.6.3';
  const hasUpd = Boolean(st && st.available && st.latestVersion);
  badge.classList.toggle('has-update', hasUpd);
  badge.textContent = hasUpd ? ('v' + curVer + ' · 新版 v' + st.latestVersion) : ('v' + curVer);
  badge.title = hasUpd ? ('发现新版本 v' + st.latestVersion + '，点击立即查看或热更新') : '点击立即检查 Antigravity Studio Kit 更新';
}

function openUpdatePopover(anchorEl) {
  const st = window.__agyUpdateState;
  if (!st || !st.available) return;
  let pop = document.getElementById('agy-kit-update-pop');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'agy-kit-update-pop';
    pop.className = 'notranslate';
    document.body.appendChild(pop);
  }
  if (pop.classList.contains('open')) {
    pop.classList.remove('open');
    return;
  }

  const isMac = st.platform === 'darwin' || /Mac/i.test(navigator.platform || '');
  const cliCmd = isMac ? 'git pull && python3 install.py' : 'git pull; python install.py';
  const notesText = st.notes || (st.canHotApply
    ? '包含新版视觉、汉化或性能优化，支持 SHA-256 校验一键热更新生效。'
    : '此版本包含底层升级，请前往 Release 页面查看或复制一键更新命令。');

  const primaryLabel = st.canHotApply ? '立即更新并刷新' : '查看新版 Release';
  const secondaryLabel = st.canHotApply ? '更新日志' : '复制命令';
  const autoOn = readAutoApplyHotUpdate();

  pop.innerHTML =
    '<div class="agy-upop-head">' +
      '<div class="agy-upop-title-wrap"><span class="agy-upop-dot" aria-hidden="true"></span><span class="agy-upop-title">发现新版本</span></div>' +
      '<span class="agy-upop-ver">v' + escHtml(st.currentVersion) + ' → v' + escHtml(st.latestVersion) + '</span>' +
    '</div>' +
    '<div class="agy-upop-notes">' + escHtml(notesText) + '</div>' +
    '<div class="agy-upop-auto-row">' +
      '<span>新版本自动静默热更新</span>' +
      '<button type="button" role="switch" class="agy-wuhun-switch' + (autoOn ? ' on' : '') + '" id="agyUpdAutoSwitch" aria-checked="' + (autoOn ? 'true' : 'false') + '" title="开启后将在空闲时自动校验 SHA-256 并热更新到最新版"></button>' +
    '</div>' +
    '<div class="agy-upop-actions">' +
      '<button type="button" class="agy-upop-primary" id="agyUpdPrimary">' + primaryLabel + '</button>' +
      '<button type="button" class="agy-upop-sec" id="agyUpdSecondary">' + secondaryLabel + '</button>' +
    '</div>' +
    '<div class="agy-upop-bar" id="agyUpdBar" aria-hidden="true"></div>' +
    '<div class="agy-upop-status" id="agyUpdStatus" style="display:none"></div>';

  const statusEl = pop.querySelector('#agyUpdStatus');
  const barEl = pop.querySelector('#agyUpdBar');
  const primaryBtn = pop.querySelector('#agyUpdPrimary');
  const secBtn = pop.querySelector('#agyUpdSecondary');
  const autoSw = pop.querySelector('#agyUpdAutoSwitch');

  autoSw.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !readAutoApplyHotUpdate();
    setAutoApplyHotUpdate(next);
    autoSw.classList.toggle('on', next);
    autoSw.setAttribute('aria-checked', next ? 'true' : 'false');
    if (next) maybeAutoApplyHotUpdate();
  });

  primaryBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!st.canHotApply) {
      try { await callUpdaterApi('/open-release', 'POST'); } catch (_) {
        if (st.releaseUrl) window.open(st.releaseUrl, '_blank', 'noopener');
      }
      return;
    }
    primaryBtn.disabled = true;
    primaryBtn.textContent = '正在更新…';
    barEl.classList.add('active');
    statusEl.style.display = 'block';
    statusEl.textContent = '正在下载并校验 SHA-256，请稍候…';
    try {
      const res = await callUpdaterApi('/apply', 'POST');
      if (res && res.ok) {
        statusEl.textContent = '更新成功，正在平滑刷新界面…';
      } else {
        barEl.classList.remove('active');
        primaryBtn.disabled = false;
        primaryBtn.textContent = '重试热更新';
        statusEl.textContent = '热更新未完成：' + (res && res.error ? res.error : '请前往 Release 手动更新');
      }
    } catch (_) {
      barEl.classList.remove('active');
      primaryBtn.disabled = false;
      primaryBtn.textContent = '重试热更新';
      statusEl.textContent = '连接本地更新服务失败，可点击右侧前往 Release 页更新。';
    }
  });

  secBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (st.canHotApply) {
      try { await callUpdaterApi('/open-release', 'POST'); } catch (_) {
        if (st.releaseUrl) window.open(st.releaseUrl, '_blank', 'noopener');
      }
    } else {
      try {
        await navigator.clipboard.writeText(cliCmd);
        statusEl.style.display = 'block';
        statusEl.textContent = '已复制：' + cliCmd;
      } catch (_) {
        statusEl.style.display = 'block';
        statusEl.textContent = cliCmd;
      }
    }
  });

  pop.classList.add('open');
  const r = anchorEl.getBoundingClientRect();
  const h = pop.offsetHeight || 210;
  const left = Math.max(8, Math.min(window.innerWidth - 326, r.left));
  const preferBelow = r.top < h + 20;
  const top = preferBelow
    ? Math.min(window.innerHeight - h - 12, r.bottom + 8)
    : Math.max(12, r.top - h - 8);
  pop.style.left = Math.round(left) + 'px';
  pop.style.top = Math.round(top) + 'px';
}

function syncSidebarUpdatePill() {
  syncControlCenterVersionBadge();
  const st = window.__agyUpdateState;
  const shouldShow = Boolean(
    st &&
    st.available &&
    st.latestVersion &&
    getDismissedUpdateVersion() !== String(st.latestVersion)
  );

  let wrap = document.getElementById('agy-kit-update-wrap');
  if (!shouldShow) {
    if (wrap) wrap.classList.remove('visible');
    closeUpdatePopover();
    return;
  }

  const sidebar = document.querySelector('div[role="navigation"].bg-sidebar, div[role="navigation"][aria-label="Sidebar"]');
  if (!sidebar) return;

  // Insert directly above the bottom Settings footer row (exact Codex placement)
  const settingsBtn = sidebar.querySelector('[data-testid="settings-button"]');
  let footerSection = settingsBtn ? settingsBtn.closest('div[role="navigation"] > div') : sidebar.lastElementChild;
  if (!footerSection || footerSection.parentElement !== sidebar) {
    footerSection = sidebar.lastElementChild;
  }
  if (!footerSection) return;

  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'agy-kit-update-wrap';
    wrap.className = 'notranslate';
    wrap.innerHTML =
      '<button type="button" id="agy-kit-update-btn" title="点击查看并一键热更新工作台套件">' +
        '<span class="agy-upd-left">' +
          '<span class="agy-upd-icon" aria-hidden="true">' +
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>' +
            '</svg>' +
            '<span class="agy-upd-dot"></span>' +
          '</span>' +
          '<span class="agy-upd-copy">' +
            '<span class="agy-upd-top">' +
              '<span class="agy-upd-label">发现新版本</span>' +
              '<span class="agy-upd-ver-chip"></span>' +
            '</span>' +
            '<span class="agy-upd-sub">点击立即热更新</span>' +
          '</span>' +
        '</span>' +
        '<span class="agy-upd-dismiss" role="button" aria-label="忽略此版本" title="忽略此版本">×</span>' +
      '</button>';
    const btn = wrap.querySelector('#agy-kit-update-btn');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target instanceof Element && e.target.closest('.agy-upd-dismiss')) {
        dismissUpdateVersion(window.__agyUpdateState && window.__agyUpdateState.latestVersion);
        return;
      }
      openUpdatePopover(btn);
    });
  }

  const chip = wrap.querySelector('.agy-upd-ver-chip');
  const sub = wrap.querySelector('.agy-upd-sub');
  if (chip) chip.textContent = 'v' + st.latestVersion;
  if (sub) {
    sub.textContent = st.applying
      ? '正在校验并自动更新…'
      : (st.canHotApply ? (readAutoApplyHotUpdate() ? '空闲自动同步 · 点击查看' : '点击一键热更新') : '底层更新 · 点击查看');
  }

  if (wrap.parentElement !== sidebar || wrap.nextElementSibling !== footerSection) {
    sidebar.insertBefore(wrap, footerSection);
  }
  wrap.classList.add('visible');
}

function maybeAutoApplyHotUpdate() {
  const st = window.__agyUpdateState;
  if (!st || !st.available || !st.canHotApply || !st.latestVersion) return;
  if (!readAutoApplyHotUpdate()) return;
  if (window.__agyAutoApplyingVer === st.latestVersion) return;
  try {
    if (localStorage.getItem(UPDATE_AUTO_FAIL_STORE) === String(st.latestVersion)) return;
  } catch (_) {}
  const active = document.activeElement;
  const typing = Boolean(active && (active.closest('.surface-composer') || active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable));
  const streaming = typeof isBusy === 'function' && isBusy();
  if (typing || streaming) return;

  window.__agyAutoApplyingVer = st.latestVersion;
  if (typeof showControlCenterToast === 'function') {
    showControlCenterToast('检测到新版本 v' + st.latestVersion + '，正在自动热更新…');
  }
  const sub = document.querySelector('#agy-kit-update-btn .agy-upd-sub');
  if (sub) sub.textContent = '正在校验并自动更新…';
  void callUpdaterApi('/apply', 'POST').then((res) => {
    if (!res || !res.ok) {
      window.__agyAutoApplyingVer = '';
      try { localStorage.setItem(UPDATE_AUTO_FAIL_STORE, String(st.latestVersion)); } catch (_) {}
      syncSidebarUpdatePill();
    }
  }).catch(() => {
    window.__agyAutoApplyingVer = '';
    try { localStorage.setItem(UPDATE_AUTO_FAIL_STORE, String(st.latestVersion)); } catch (_) {}
    syncSidebarUpdatePill();
  });
}

window.__agySetUpdater = function(nextPort, nextToken) {
  const valid = normalizeTelemetryPort(nextPort);
  if (valid) window.__agyUpdaterPort = valid;
  if (typeof nextToken === 'string' && nextToken) window.__agyUpdaterToken = nextToken;
};

window.__agySetUpdateState = function(nextState) {
  if (!nextState || typeof nextState !== 'object') return;
  window.__agyUpdateState = nextState;
  syncSidebarUpdatePill();
  maybeAutoApplyHotUpdate();
};

// ==================== Part 4.6: Inline Hover/Selection Contextual Side-Reply Dialog ====================

const INLINE_ASK_MARKER = '【就地追问｜锚点摘录】';
const INLINE_ASK_QUICK_PROMPTS = [
  '简明解释这段的核心含义',
  '给一个具体例子说明',
  '它和当前主任务有什么关系？'
];

const inlineAsk = {
  triggerEl: null,
  popoverEl: null,
  pinsRootEl: null,
  pendingTriggerCtx: null, // { block, excerpt, rect, mode }
  activeSession: null,
  sessionByEl: new WeakMap(),
  pinnedSessions: new Set(),
  pos: { x: 0, y: 0, dragged: false },
  hideTriggerTimer: 0,
  hoverTimer: 0,
  selTimer: 0,
  pinRafId: 0,
  submittingLock: false,
  lastSubmitText: '',
  lastSubmitAt: 0,
  activeWatch: null,
  meta: { conversationId: '', title: '', activeModel: '', activeModelLabel: '', isRunning: false, fetchedAt: 0 }
};

function isInsideInlineAskExcludedUi(el) {
  if (!el || el.nodeType !== 1) return true;
  if (isOwnControlElement(el)) return true;
  return Boolean(el.closest(
    'div[role="navigation"], .surface-composer, [role="dialog"], [role="menu"], ' +
    '[role="listbox"], [role="tooltip"], .settings-modal-container, nav, header, ' +
    'button, input, textarea, select, [contenteditable="true"]'
  ));
}

function findInlineAskContentBlock(target) {
  if (!(target instanceof Element)) return null;
  if (isInsideInlineAskExcludedUi(target)) return null;
  const msgRoot = target.closest(
    '[data-quotable="true"], [data-testid="planner-response-text"], .markdown-body, .prose, article'
  );
  if (!msgRoot || isInsideInlineAskExcludedUi(msgRoot)) return null;

  const block = target.closest('p, h1, h2, h3, h4, li, blockquote, pre, table');
  let chosen = (block && msgRoot.contains(block)) ? block : null;
  if (!chosen) {
    const directText = (msgRoot.textContent || '').replace(/\s+/g, ' ').trim();
    if (directText.length >= 8 && !msgRoot.querySelector('p, pre, table, ul, ol')) {
      chosen = msgRoot;
    }
  }
  if (!chosen) return null;
  const txt = (chosen.innerText || chosen.textContent || '').replace(/\s+/g, ' ').trim();
  if (txt.length < 4) return null;
  const rect = chosen.getBoundingClientRect();
  if (rect.width < 48 || rect.height < 14 || rect.bottom < 44 || rect.top > window.innerHeight - 24) {
    return null;
  }
  return { block: chosen, text: txt, rect };
}

function getInlineAskSelectionContext() {
  const sel = window.getSelection ? window.getSelection() : null;
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const text = sel.toString().replace(/\s+/g, ' ').trim();
  if (text.length < 2 || text.length > 4000) return null;
  const rawNode = sel.focusNode || sel.anchorNode;
  const el = rawNode && rawNode.nodeType === 1 ? rawNode : (rawNode && rawNode.parentElement);
  if (!el || isInsideInlineAskExcludedUi(el)) return null;
  const inMain = el.closest('main, [data-quotable="true"], [data-testid="planner-response-text"], .markdown-body, .prose');
  if (!inMain) return null;

  const range = sel.getRangeAt(0);
  const rects = range.getClientRects();
  let rect = null;
  for (let i = rects.length - 1; i >= 0; i--) {
    if (rects[i].width > 1 && rects[i].height > 1) {
      rect = rects[i];
      break;
    }
  }
  if (!rect) rect = range.getBoundingClientRect();
  if (!rect || (rect.width === 0 && rect.height === 0)) return null;

  const blockHit = findInlineAskContentBlock(el);
  const block = (blockHit && blockHit.block) || el.closest('p, li, pre, blockquote, h1, h2, h3, h4, div') || el;
  return { block, text, rect };
}

function detectActiveModelFromDOM() {
  const composer = document.querySelector('.surface-composer');
  const scope = composer || document.querySelector('main') || document.body;
  if (!scope) return '';
  const permRx = /\b(Turbo|Auto|Strict|Review|Ask|Sandbox)\b|极速|自动|严格|审核|沙箱|权限/i;
  const modelNameRx = /\b(Gemini|Claude|GPT|Sonnet|Opus|Haiku|Carbon|Argon|o[134])\b/i;

  const candidates = scope.querySelectorAll('button, [role="button"]');
  let fallback = '';
  for (let i = 0; i < candidates.length; i++) {
    const b = candidates[i];
    if (b.id === 'agy-codex-ctx-btn' || isOwnControlElement(b)) continue;
    const tid = (b.getAttribute('data-testid') || '').toLowerCase();
    const aria = (b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '');
    const txt = (b.textContent || '').replace(/\s+/g, ' ').trim();
    const isModelTrigger = tid.includes('model') || /model|模型/i.test(aria);
    const cleaned = txt.replace(/^(?:current|当前选择|模型)\s*[:：]\s*/i, '').trim();
    if (isModelTrigger && cleaned && cleaned.length <= 44 && !permRx.test(cleaned)) {
      return cleaned;
    }
    if (!fallback && cleaned && cleaned.length <= 44 && modelNameRx.test(cleaned) && !permRx.test(cleaned)) {
      fallback = cleaned;
    }
  }
  return fallback;
}

function getInlineAskModelLabel() {
  const domModel = detectActiveModelFromDOM();
  if (domModel) return domModel;
  if (inlineAsk.meta.activeModelLabel && inlineAsk.meta.activeModelLabel !== '上下文自动压缩') {
    return inlineAsk.meta.activeModelLabel;
  }
  const tModel = window.__agyLastTelemetry && window.__agyLastTelemetry.metrics && window.__agyLastTelemetry.metrics.activeModelLabel;
  if (tModel && tModel !== '上下文自动压缩') return tModel;
  return '当前对话模型';
}

function getInlineAskConversationTitle() {
  if (inlineAsk.meta.title) return inlineAsk.meta.title;
  if (window.__agyLastTelemetry && window.__agyLastTelemetry.activeTitle) {
    return window.__agyLastTelemetry.activeTitle;
  }
  const activeRow = document.querySelector(
    'div[data-testid="conversation-row-sidebar"][data-selected="true"], div[data-testid="conversation-row-sidebar"].bg-sidebar-secondary'
  );
  if (activeRow) {
    const t = (activeRow.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) return t.slice(0, 36);
  }
  return '';
}

async function fetchInlineAskContextMeta(includeLatest = false) {
  const url = buildPulseUrl('/api/context-meta?conv=auto' + (includeLatest ? '&includeLatest=1' : ''));
  if (!url) return null;
  try {
    const headers = window.__agyTelemetryToken ? { 'X-Gemini-Pulse-Token': window.__agyTelemetryToken } : {};
    const res = await fetch(url, { headers });
    if (!res.ok) return null;
    const data = await res.json();
    if (data && typeof data === 'object') {
      inlineAsk.meta = {
        conversationId: data.conversationId || '',
        title: data.title || '',
        activeModel: data.activeModel || '',
        activeModelLabel: data.activeModelLabel || '',
        turns: Number(data.turns || 0),
        steps: Number(data.steps || 0),
        isRunning: Boolean(data.isRunning),
        latestResponseText: data.latestResponseText || inlineAsk.meta.latestResponseText || '',
        fetchedAt: Date.now()
      };
      syncInlineAskHeaderMeta();
      return data;
    }
  } catch (_) {}
  return null;
}

function syncInlineAskHeaderMeta() {
  const pop = inlineAsk.popoverEl;
  if (!pop || !pop.classList.contains('open')) return;
  const badge = pop.querySelector('.agy-ia-badge');
  const chip = pop.querySelector('.agy-ia-model-chip');
  const dot = pop.querySelector('.agy-ia-dot');
  const convEl = pop.querySelector('.agy-ia-quote-conv');
  const modelLabel = getInlineAskModelLabel();
  if (badge && badge.textContent !== '并行子助手 · 同款模型') {
    badge.textContent = '并行子助手 · 同款模型';
  }
  if (chip) {
    const chipTxt = '(' + modelLabel + ')';
    if (chip.textContent !== chipTxt) chip.textContent = chipTxt;
    chip.title = '独立并行子助手 · 与主任务完全同款模型：' + modelLabel;
  }
  if (dot) {
    const activeTurn = inlineAsk.activeSession && inlineAsk.activeSession.turns[inlineAsk.activeSession.turns.length - 1];
    const working = Boolean(activeTurn && (activeTurn.status === 'streaming' || activeTurn.status === 'pending'));
    dot.classList.toggle('busy', working);
  }
  if (convEl) {
    const title = getInlineAskConversationTitle();
    const label = title ? ('主任务：' + title) : '当前任务上下文';
    if (convEl.textContent !== label) convEl.textContent = label;
  }
}

const SAFE_MD_TAGS = new Set([
  'P', 'BR', 'STRONG', 'B', 'EM', 'I', 'DEL', 'S', 'CODE', 'PRE',
  'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'HR', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'A', 'SPAN', 'DIV'
]);

function serializeSafeResponseHtml(rootEl) {
  if (!rootEl) return '';
  function walk(node) {
    if (!node) return '';
    if (node.nodeType === 3) return escHtml(node.nodeValue || '');
    if (node.nodeType !== 1) return '';
    const tag = node.tagName;
    if (tag === 'BUTTON' || tag === 'SVG' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return '';
    if (node.getAttribute('aria-hidden') === 'true') return '';
    if (tag === 'PRE') {
      const codeEl = node.querySelector('code');
      const codeText = codeEl ? (codeEl.innerText || codeEl.textContent || '') : (node.innerText || node.textContent || '');
      return '<pre><code>' + escHtml(codeText.replace(/\n+$/, '')) + '</code></pre>';
    }
    let inner = '';
    for (let c = node.firstChild; c; c = c.nextSibling) {
      inner += walk(c);
    }
    if (!SAFE_MD_TAGS.has(tag)) return inner;
    if (tag === 'BR' || tag === 'HR') return '<' + tag.toLowerCase() + '>';
    if (tag === 'A') {
      const href = node.getAttribute('href') || '';
      if (/^https?:\/\//i.test(href)) {
        return '<a href="' + escHtml(href) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>';
      }
      return inner;
    }
    if (tag === 'SPAN' || tag === 'DIV') {
      return inner;
    }
    const lower = tag.toLowerCase();
    return '<' + lower + '>' + inner + '</' + lower + '>';
  }
  const html = walk(rootEl).trim();
  if (html) return html;
  const plain = (rootEl.innerText || rootEl.textContent || '').trim();
  return plain ? '<p>' + escHtml(plain).replace(/\n/g, '<br>') + '</p>' : '';
}

function renderMiniMarkdown(md) {
  const src = String(md || '').replace(/\r\n/g, '\n').trim();
  if (!src) return '';
  const codeBlocks = [];
  const placeholderText = src.replace(/```[^\n]*\n([\s\S]*?)```/g, (_m, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push('<pre><code>' + escHtml(code.replace(/\n+$/, '')) + '</code></pre>');
    return '\u0000CB' + idx + '\u0000';
  });

  function formatInline(line) {
    let s = escHtml(line);
    s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    return s;
  }

  const lines = placeholderText.split('\n');
  const out = [];
  let inUl = false;
  let inOl = false;
  const closeLists = () => {
    if (inUl) { out.push('</ul>'); inUl = false; }
    if (inOl) { out.push('</ol>'); inOl = false; }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    const cbMatch = trimmed.match(/^\u0000CB(\d+)\u0000$/);
    if (cbMatch) {
      closeLists();
      out.push(codeBlocks[Number(cbMatch[1])] || '');
      continue;
    }
    if (!trimmed) {
      closeLists();
      continue;
    }
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      closeLists();
      const lvl = hMatch[1].length;
      out.push('<h' + lvl + '>' + formatInline(hMatch[2]) + '</h' + lvl + '>');
      continue;
    }
    const bqMatch = trimmed.match(/^>\s?(.*)$/);
    if (bqMatch) {
      closeLists();
      out.push('<blockquote>' + formatInline(bqMatch[1]) + '</blockquote>');
      continue;
    }
    const ulMatch = trimmed.match(/^[-*+]\s+(.+)$/);
    if (ulMatch) {
      if (inOl) { out.push('</ol>'); inOl = false; }
      if (!inUl) { out.push('<ul>'); inUl = true; }
      out.push('<li>' + formatInline(ulMatch[1]) + '</li>');
      continue;
    }
    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (!inOl) { out.push('<ol>'); inOl = true; }
      out.push('<li>' + formatInline(olMatch[1]) + '</li>');
      continue;
    }
    closeLists();
    out.push('<p>' + formatInline(trimmed) + '</p>');
  }
  closeLists();
  return out.join('');
}

function collectConversationResponseBlocks() {
  const plannerEls = document.querySelectorAll('[data-testid="planner-response-text"]');
  if (plannerEls.length > 0) {
    return Array.from(plannerEls).filter((el) => !isOwnControlElement(el));
  }
  const quotables = document.querySelectorAll('[data-quotable="true"] .markdown-body, [data-quotable="true"]');
  if (quotables.length > 0) {
    return Array.from(quotables).filter((el) => {
      if (isOwnControlElement(el)) return false;
      if (el.matches('[data-quotable="true"]') && el.querySelector('.markdown-body')) return false;
      return true;
    });
  }
  const main = document.querySelector('main') || document.body;
  return Array.from(main.querySelectorAll('.markdown-body, .prose')).filter(
    (el) => !isOwnControlElement(el) && !el.closest('.surface-composer')
  );
}

function findChatScrollContainer(anchorEl) {
  let cur = anchorEl ? anchorEl.parentElement : null;
  while (cur && cur !== document.body) {
    const cs = window.getComputedStyle(cur);
    if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && cur.scrollHeight > cur.clientHeight + 20) {
      return cur;
    }
    cur = cur.parentElement;
  }
  const padded = document.querySelector('.agy-muse-scroll-pad');
  if (padded) return padded;
  const main = document.querySelector('main');
  if (main) {
    const sc = main.querySelector('[class*="overflow-y-auto"]');
    if (sc) return sc;
  }
  return null;
}

function readComposerValue(inputEl) {
  if (!inputEl) return '';
  if (inputEl.tagName === 'TEXTAREA' || inputEl.tagName === 'INPUT') {
    return String(inputEl.value || '');
  }
  return String(inputEl.innerText || inputEl.textContent || '').replace(/\u200B/g, '');
}

function writeComposerValue(inputEl, text) {
  if (!inputEl) return false;
  if (inputEl.tagName === 'TEXTAREA') {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
    if (setter) setter.call(inputEl, text);
    else inputEl.value = text;
    inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  try { inputEl.focus({ preventScroll: true }); } catch (_) {}
  try {
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(inputEl);
    sel.removeAllRanges();
    sel.addRange(range);
  } catch (_) {}

  let inserted = false;
  try {
    if (text === '') {
      document.execCommand('delete', false);
      inserted = readComposerValue(inputEl).trim() === '';
    } else {
      const ok = document.execCommand('insertText', false, text);
      inserted = Boolean(ok) || readComposerValue(inputEl).trim().length > 0;
    }
  } catch (_) {}

  if (!inserted && text) {
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      inputEl.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }));
      inserted = readComposerValue(inputEl).trim().length > 0;
    } catch (_) {}
  }

  if (!inserted) {
    try {
      inputEl.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: text ? 'insertText' : 'deleteContentBackward', data: text }));
      inputEl.textContent = text;
      inputEl.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: text ? 'insertText' : 'deleteContentBackward', data: text }));
      inserted = true;
    } catch (_) {}
  }
  return inserted;
}

function findEnabledComposerSendButton(composer) {
  if (!composer) return null;
  const selectors = [
    'button[data-testid="input-send-button"]',
    'button[data-testid*="queue"]',
    'button[aria-label*="Send"]',
    'button[aria-label*="发送"]',
    'button[aria-label*="Queue"]',
    'button[aria-label*="排队"]',
    'button[type="submit"]'
  ];
  for (let i = 0; i < selectors.length; i++) {
    const list = composer.querySelectorAll(selectors[i]);
    for (let j = 0; j < list.length; j++) {
      const btn = list[j];
      if (btn.id === 'agy-codex-ctx-btn' || isOwnControlElement(btn)) continue;
      if (btn.getAttribute('data-testid') === 'input-stop-button') continue;
      if (btn.getAttribute('data-tooltip-id') === 'input-send-button-record-tooltip') continue;
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') continue;
      const r = btn.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      return btn;
    }
  }
  return null;
}

function buildContextualInlinePrompt(session, question) {
  const excerpt = String(session.excerpt || '').replace(/\s+/g, ' ').trim().slice(0, 420);
  const quoted = excerpt ? ('> ' + excerpt.replace(/\n+/g, '\n> ')) : '';
  const prevDone = session.turns.filter((t) => t.status === 'done' && t.question);
  const lastTurn = prevDone.length > 0 ? prevDone[prevDone.length - 1] : null;
  const followLine = lastTurn
    ? ('\n\n【延续旁注追问】上一轮追问：' + lastTurn.question.slice(0, 120))
    : '';
  return (
    INLINE_ASK_MARKER + '\n' +
    quoted +
    followLine +
    '\n\n【问题】\n' + question.trim() +
    '\n\n（请结合当前任务的整体上下文直接简明回答该问题，不要偏离或重置主任务）'
  );
}

function dispatchInlinePromptToComposer(formattedPrompt, anchorEl) {
  return new Promise((resolve) => {
    const composer = document.querySelector('.surface-composer');
    const input = composer
      ? composer.querySelector('[contenteditable="true"][role="textbox"], [contenteditable="true"], textarea')
      : document.querySelector('main [contenteditable="true"], main textarea');
    if (!input) {
      resolve({ ok: false, reason: 'no_composer' });
      return;
    }

    const scrollEl = findChatScrollContainer(anchorEl);
    const savedScrollTop = scrollEl ? scrollEl.scrollTop : null;
    const prevDraft = readComposerValue(input).trim();
    const busyBefore = isBusy();

    const keepScrollLocked = () => {
      if (scrollEl && savedScrollTop !== null && inlineAsk.popoverEl?.classList.contains('open')) {
        scrollEl.scrollTop = savedScrollTop;
      }
    };

    writeComposerValue(input, formattedPrompt);
    keepScrollLocked();

    window.setTimeout(() => {
      keepScrollLocked();
      const sendBtn = findEnabledComposerSendButton(composer || input.parentElement);
      if (sendBtn) {
        sendBtn.click();
      } else {
        input.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true
        }));
      }
      keepScrollLocked();

      window.setTimeout(() => {
        keepScrollLocked();
        const remaining = readComposerValue(input).trim();
        const accepted = !remaining || remaining !== formattedPrompt.trim();
        if (accepted) {
          if (prevDraft && !readComposerValue(input).trim()) {
            window.setTimeout(() => {
              if (!readComposerValue(input).trim()) writeComposerValue(input, prevDraft);
              const popInput = inlineAsk.popoverEl?.querySelector('.agy-ia-textarea');
              if (popInput) { try { popInput.focus({ preventScroll: true }); } catch (_) {} }
            }, 220);
          } else {
            const popInput = inlineAsk.popoverEl?.querySelector('.agy-ia-textarea');
            if (popInput) { try { popInput.focus({ preventScroll: true }); } catch (_) {} }
          }
          window.setTimeout(keepScrollLocked, 140);
          resolve({ ok: true, queuedNative: busyBefore });
          return;
        }

        // Retry with Ctrl+Enter / Meta+Enter in case user configured alternate send shortcut
        if (!busyBefore) {
          const isMac = /Mac/i.test(navigator.platform || '');
          input.dispatchEvent(new KeyboardEvent('keydown', {
            key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
            ctrlKey: !isMac, metaKey: isMac, bubbles: true, cancelable: true
          }));
          window.setTimeout(() => {
            keepScrollLocked();
            const rem2 = readComposerValue(input).trim();
            if (!rem2 || rem2 !== formattedPrompt.trim()) {
              const popInput = inlineAsk.popoverEl?.querySelector('.agy-ia-textarea');
              if (popInput) { try { popInput.focus({ preventScroll: true }); } catch (_) {} }
              resolve({ ok: true, queuedNative: false });
            } else {
              resolve({ ok: false, reason: 'send_not_triggered' });
            }
          }, 150);
          return;
        }

        // Agent is busy and host composer declined immediate queuing: restore composer and hold in local queue
        writeComposerValue(input, prevDraft);
        keepScrollLocked();
        const popInput = inlineAsk.popoverEl?.querySelector('.agy-ia-textarea');
        if (popInput) { try { popInput.focus({ preventScroll: true }); } catch (_) {} }
        resolve({ ok: false, reason: 'busy_queue_locally' });
      }, 150);
    }, 60);
  });
}

function stopActiveInlineWatch() {
  const w = inlineAsk.activeWatch;
  if (!w) return;
  if (w.observer) { try { w.observer.disconnect(); } catch (_) {} }
  if (w.rafId) window.cancelAnimationFrame(w.rafId);
  if (w.fallbackTimer) window.clearInterval(w.fallbackTimer);
  if (w.idleTimer) window.clearInterval(w.idleTimer);
  inlineAsk.activeWatch = null;
}

function patchInlineTurnInDOM(session, turn) {
  if (inlineAsk.activeSession !== session || !inlineAsk.popoverEl?.classList.contains('open')) {
    if (session.pinned) updatePinBadge(session);
    return;
  }
  const turnNode = inlineAsk.popoverEl.querySelector('[data-ia-turn-id="' + turn.id + '"]');
  if (!turnNode) {
    renderInlineAskBody();
    return;
  }
  const ansBox = turnNode.querySelector('.agy-ia-a');
  if (!ansBox) return;

  const bodyEl = inlineAsk.popoverEl.querySelector('.agy-ia-body');
  const nearBottom = bodyEl ? (bodyEl.scrollHeight - bodyEl.scrollTop - bodyEl.clientHeight < 52) : true;

  ansBox.innerHTML = buildInlineTurnAnswerHtml(turn);
  bindTurnActionButtons(ansBox, turn);
  syncInlineAskHeaderMeta();
  if (bodyEl && nearBottom) {
    bodyEl.scrollTop = bodyEl.scrollHeight;
  }
}

function startResponseMirrorWatch(session, turn, baseline) {
  stopActiveInlineWatch();
  const watch = {
    session,
    turn,
    baselineSet: baseline.elSet,
    baselineLastEl: baseline.lastEl,
    baselineLastLen: baseline.lastLen,
    baselineSteps: baseline.steps,
    baselineRespText: baseline.respText,
    targetEl: null,
    sawBusy: isBusy(),
    startedAt: Date.now(),
    lastChangeAt: Date.now(),
    lastText: '',
    rafId: 0,
    observer: null,
    fallbackTimer: 0,
    idleTimer: 0
  };
  inlineAsk.activeWatch = watch;

  const finalize = (finalStatus) => {
    if (inlineAsk.activeWatch !== watch) return;
    stopActiveInlineWatch();
    turn.status = finalStatus || 'done';
    turn.modelName = getInlineAskModelLabel();
    patchInlineTurnInDOM(session, turn);
    syncInlineAskHeaderMeta();
  };

  const inspectDom = () => {
    watch.rafId = 0;
    if (inlineAsk.activeWatch !== watch) return;
    if (isBusy()) watch.sawBusy = true;

    const blocks = collectConversationResponseBlocks();
    let candidate = watch.targetEl && watch.targetEl.isConnected ? watch.targetEl : null;

    if (!candidate) {
      for (let i = blocks.length - 1; i >= 0; i--) {
        const el = blocks[i];
        if (watch.baselineSet.has(el)) continue;
        const txt = (el.innerText || el.textContent || '').trim();
        if (!txt || txt.indexOf(INLINE_ASK_MARKER) !== -1) continue;
        candidate = el;
        break;
      }
    }

    if (!candidate && watch.baselineLastEl && watch.baselineLastEl.isConnected) {
      const curTxt = (watch.baselineLastEl.innerText || watch.baselineLastEl.textContent || '').trim();
      if (curTxt.length > watch.baselineLastLen + 12 && curTxt.indexOf(INLINE_ASK_MARKER) === -1) {
        candidate = watch.baselineLastEl;
      }
    }

    if (candidate) {
      watch.targetEl = candidate;
      const plain = (candidate.innerText || candidate.textContent || '').trim();
      if (plain && plain !== watch.lastText) {
        watch.lastText = plain;
        watch.lastChangeAt = Date.now();
        turn.answerText = plain;
        turn.answerHtml = serializeSafeResponseHtml(candidate);
        turn.responseEl = candidate;
        turn.status = 'streaming';
        turn.modelName = getInlineAskModelLabel();
        patchInlineTurnInDOM(session, turn);
      }
    }
  };

  const scheduleInspect = () => {
    if (watch.rafId || inlineAsk.activeWatch !== watch) return;
    watch.rafId = window.requestAnimationFrame(inspectDom);
  };

  const root = document.querySelector('main') || document.body;
  watch.observer = new MutationObserver((mutations) => {
    for (let i = 0; i < mutations.length; i++) {
      const t = mutations[i].target;
      const el = t.nodeType === 1 ? t : t.parentElement;
      if (!el || isOwnControlElement(el)) continue;
      scheduleInspect();
      return;
    }
  });
  watch.observer.observe(root, { childList: true, subtree: true, characterData: true });

  // Lightweight completion & timeout checker
  watch.idleTimer = window.setInterval(() => {
    if (inlineAsk.activeWatch !== watch) return;
    const now = Date.now();
    const busyNow = isBusy();
    if (busyNow) watch.sawBusy = true;

    if (watch.lastText.length > 0) {
      const quietMs = now - watch.lastChangeAt;
      if (!busyNow && quietMs >= 850) {
        inspectDom();
        finalize('done');
        return;
      }
      if (quietMs >= 15000 && !busyNow) {
        finalize('done');
        return;
      }
    } else if (!busyNow && watch.sawBusy && (now - watch.startedAt) > 4000) {
      // One last check + telemetry fallback before giving up
      inspectDom();
      if (!watch.lastText && (now - watch.startedAt) > 12000) {
        turn.answerText = '回复已同步到当前对话流中，可点击下方定位查看。';
        turn.answerHtml = '<p>' + escHtml(turn.answerText) + '</p>';
        finalize('done');
      }
    } else if (!busyNow && (now - watch.startedAt) > 65000) {
      turn.answerText = '等待回复超时，请检查当前对话底部状态或重试。';
      turn.answerHtml = '<p>' + escHtml(turn.answerText) + '</p>';
      finalize('error');
    }
  }, 450);

  // Fallback mirror via authenticated gemini-pulse /api/context-meta?includeLatest=1
  watch.fallbackTimer = window.setInterval(async () => {
    if (inlineAsk.activeWatch !== watch) return;
    if (watch.targetEl && watch.lastText.length > 0) return;
    const meta = await fetchInlineAskContextMeta(true);
    if (!meta || inlineAsk.activeWatch !== watch) return;
    const resp = String(meta.latestResponseText || '').trim();
    const hasNewStep = Number(meta.steps || 0) > watch.baselineSteps;
    if (resp && (hasNewStep || resp !== watch.baselineRespText) && resp.indexOf(INLINE_ASK_MARKER) === -1) {
      if (resp !== watch.lastText) {
        watch.lastText = resp;
        watch.lastChangeAt = Date.now();
        turn.answerText = resp;
        turn.answerHtml = renderMiniMarkdown(resp);
        turn.status = meta.isRunning ? 'streaming' : 'done';
        if (meta.activeModelLabel && meta.activeModelLabel !== '上下文自动压缩') {
          turn.modelName = meta.activeModelLabel;
        }
        patchInlineTurnInDOM(session, turn);
        if (!meta.isRunning && !isBusy()) {
          finalize('done');
        }
      }
    }
  }, 1250);

  scheduleInspect();
}

function stopTurnPolling(turn) {
  if (!turn) return;
  if (turn.pollTimer) {
    window.clearTimeout(turn.pollTimer);
    turn.pollTimer = 0;
  }
}

async function sendTurnToMainComposerFallback(session, turn) {
  stopTurnPolling(turn);
  const formattedPrompt = buildContextualInlinePrompt(session, turn.question);
  const existing = collectConversationResponseBlocks();
  const lastEl = existing.length > 0 ? existing[existing.length - 1] : null;
  const baseline = {
    elSet: new Set(existing),
    lastEl,
    lastLen: lastEl ? (lastEl.innerText || lastEl.textContent || '').trim().length : 0,
    steps: Number(inlineAsk.meta.steps || (window.__agyLastTelemetry && window.__agyLastTelemetry.metrics && window.__agyLastTelemetry.metrics.steps) || 0),
    respText: String(inlineAsk.meta.latestResponseText || '')
  };

  turn.mode = 'main-fallback';
  turn.status = 'pending';
  turn.statusHint = '已手动改发到主会话底部，正在等待回复…';
  turn.answerText = '';
  turn.answerHtml = '';
  turn.errorText = '';
  turn.modelName = getInlineAskModelLabel();
  patchInlineTurnInDOM(session, turn);

  const res = await dispatchInlinePromptToComposer(formattedPrompt, session.anchorEl);
  if (res.ok) {
    turn.status = res.queuedNative ? 'queued' : 'pending';
    turn.statusHint = res.queuedNative ? '已手动发送到主会话底部队列，等待主会话回复…' : '已发送到主会话底部，正在生成回复…';
    patchInlineTurnInDOM(session, turn);
    startResponseMirrorWatch(session, turn, baseline);
    return;
  }

  turn.status = 'error';
  turn.errorText = res.reason === 'no_composer'
    ? '未找到当前对话底部输入框，请先打开任意对话页面。'
    : '内容已填入主会话底部输入框但主任务正在占用，请在底部手动确认发送。';
  patchInlineTurnInDOM(session, turn);
}

function startInlineSideAskPoll(session, turn, port, token) {
  stopTurnPolling(turn);
  const startedAt = Date.now();
  const TIMEOUT_MS = 120000;
  let consecutiveErrors = 0;

  const scheduleNext = () => {
    turn.pollTimer = window.setTimeout(pollOnce, 550);
  };

  const pollOnce = async () => {
    turn.pollTimer = 0;
    if (turn.status !== 'pending' && turn.status !== 'streaming') return;
    if (Date.now() - startedAt > TIMEOUT_MS) {
      turn.status = turn.answerText ? 'done' : 'error';
      if (!turn.answerText) {
        turn.errorText = '并行子助手响应超过 120 秒，可重试或改发到主会话底部。';
      }
      patchInlineTurnInDOM(session, turn);
      return;
    }

    try {
      const headers = token ? { 'X-Gemini-Pulse-Token': token } : {};
      const url = 'http://127.0.0.1:' + port + '/api/inline-ask/status?id=' + encodeURIComponent(turn.askId);
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !data.ok) throw new Error((data && data.error) || 'status_error');
      consecutiveErrors = 0;

      if (data.modelLabel && data.modelLabel !== '上下文自动压缩') {
        turn.modelName = data.modelLabel;
      }

      const reply = String(data.replyText || '').trim();
      if (reply && reply !== turn.answerText) {
        turn.answerText = reply;
        turn.answerHtml = renderMiniMarkdown(reply);
        turn.status = data.done ? 'done' : 'streaming';
        patchInlineTurnInDOM(session, turn);
      } else if (!reply) {
        const nextHint = data.hasThinking
          ? ('并行子助手深度思考中（' + (turn.modelName || '同款模型') + '）…')
          : (data.runState === 'RUN_STATE_RUNNING'
            ? ('并行子助手正在并行生成回复（零排队）…')
            : ('正在唤醒独立并行子助手（同款模型）…'));
        if (turn.statusHint !== nextHint) {
          turn.statusHint = nextHint;
          patchInlineTurnInDOM(session, turn);
        }
      }

      if (data.done) {
        if (reply) {
          turn.answerText = reply;
          turn.answerHtml = renderMiniMarkdown(reply);
          turn.status = 'done';
        } else {
          turn.status = 'error';
          turn.errorText = '并行子助手已结束但未返回可见正文，可点击重试或改发到主会话底部。';
        }
        patchInlineTurnInDOM(session, turn);
        return;
      }
      scheduleNext();
    } catch (_) {
      consecutiveErrors += 1;
      if (consecutiveErrors >= 6) {
        turn.status = turn.answerText ? 'done' : 'error';
        if (!turn.answerText) {
          turn.errorText = '与本地 gemini-pulse 子助手状态轮询中断，可点击重试或改发到主会话底部。';
        }
        patchInlineTurnInDOM(session, turn);
        return;
      }
      scheduleNext();
    }
  };

  scheduleNext();
}

async function dispatchInlineAskSideAgent(session, turn) {
  stopTurnPolling(turn);
  const port = normalizeTelemetryPort(window.__agyTelemetryPort);
  const token = window.__agyTelemetryToken || '';

  turn.mode = 'side-agent';
  turn.status = 'pending';
  turn.errorText = '';
  turn.answerText = '';
  turn.answerHtml = '';
  turn.modelName = getInlineAskModelLabel();
  turn.statusHint = '正在派发独立并行子助手（同款模型，零排队）…';
  patchInlineTurnInDOM(session, turn);

  if (!port) {
    turn.status = 'error';
    turn.errorText = '本地 gemini-pulse 并行子助手服务尚未连接（请确认 gemini-pulse 插件已启用，或按 Cmd+R / Ctrl+R 刷新）。不会自动打断主会话，你也可以点击下方按钮手动改发到主会话底部。';
    patchInlineTurnInDOM(session, turn);
    return;
  }

  const history = session.turns
    .filter((t) => t !== turn && t.status === 'done' && t.question)
    .slice(-4)
    .map((t) => ({ question: t.question, answer: t.answerText || '' }));

  const modelHint = detectActiveModelFromDOM() || inlineAsk.meta.activeModel || getInlineAskModelLabel();
  const payload = {
    convId: inlineAsk.meta.conversationId || 'auto',
    excerpt: session.excerpt || '',
    question: turn.question,
    history,
    modelHint
  };

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['X-Gemini-Pulse-Token'] = token;
    const res = await fetch('http://127.0.0.1:' + port + '/api/inline-ask', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok || !data.askId) {
      const reason = (data && data.error) ? String(data.error) : ('HTTP ' + res.status);
      turn.status = 'error';
      turn.errorText = '并行子助手派发未成功（' + reason + '），未改动主会话输入框。可重试，或手动改发到主会话底部。';
      patchInlineTurnInDOM(session, turn);
      return;
    }

    turn.askId = data.askId;
    if (data.modelLabel && data.modelLabel !== '上下文自动压缩') {
      turn.modelName = data.modelLabel;
    }
    turn.statusHint = '并行子助手已启动（同款模型：' + turn.modelName + '），实时生成中…';
    patchInlineTurnInDOM(session, turn);
    startInlineSideAskPoll(session, turn, port, token);
  } catch (err) {
    turn.status = 'error';
    turn.errorText = '连接本地并行子助手服务失败（' + String(err && err.message || 'network_error') + '），未改动主会话输入框。可重试，或手动改发到主会话底部。';
    patchInlineTurnInDOM(session, turn);
  }
}

async function submitInlineAsk(rawQuestion) {
  const session = inlineAsk.activeSession;
  if (!session) return;
  const question = String(rawQuestion || '').trim();
  if (!question) return;

  // Strict double-dispatch guard (prevents duplicate Enter/click/chip submissions)
  const now = Date.now();
  if (inlineAsk.submittingLock) return;
  if (question === inlineAsk.lastSubmitText && (now - inlineAsk.lastSubmitAt) < 500) return;
  inlineAsk.submittingLock = true;
  inlineAsk.lastSubmitText = question;
  inlineAsk.lastSubmitAt = now;

  const sendBtn = inlineAsk.popoverEl?.querySelector('.agy-ia-send');
  if (sendBtn) sendBtn.disabled = true;

  const turn = {
    id: 't_' + now + '_' + Math.random().toString(36).slice(2, 6),
    askId: '',
    mode: 'side-agent',
    question,
    answerText: '',
    answerHtml: '',
    errorText: '',
    status: 'pending',
    statusHint: '正在派发独立并行子助手（同款模型，零排队）…',
    responseEl: null,
    pollTimer: 0,
    modelName: getInlineAskModelLabel(),
    createdAt: now
  };
  session.turns.push(turn);
  renderInlineAskBody();

  try {
    await dispatchInlineAskSideAgent(session, turn);
  } finally {
    inlineAsk.submittingLock = false;
    if (sendBtn) sendBtn.disabled = false;
  }
}

function buildInlineTurnAnswerHtml(turn) {
  if (turn.status === 'error' && !turn.answerHtml) {
    return (
      '<div class="agy-ia-a-status error"><span>⚠ ' + escHtml(turn.errorText || '并行子助手暂时不可用。') + '</span></div>' +
      '<div class="agy-ia-a-bar">' +
        '<span class="agy-ia-a-meta">未触发主会话排队</span>' +
        '<div class="agy-ia-a-btns">' +
          '<button type="button" class="agy-ia-mini-btn primary" data-ia-act="retry-side">重试并行子助手</button>' +
          '<button type="button" class="agy-ia-mini-btn" data-ia-act="send-main">改发到主会话底部</button>' +
        '</div>' +
      '</div>'
    );
  }
  if (turn.status === 'queued' && !turn.answerHtml) {
    return '<div class="agy-ia-a-status queued"><span class="agy-ia-spinner"></span><span>' +
      escHtml(turn.statusHint || '已改发到主会话队列…') + '</span></div>';
  }
  if (turn.status === 'pending' && !turn.answerHtml) {
    return '<div class="agy-ia-a-status"><span class="agy-ia-spinner"></span><span>' +
      escHtml(turn.statusHint || '正在派发并行子助手（同款模型）…') + '</span></div>';
  }
  const content = '<div class="agy-ia-a-content">' + (turn.answerHtml || '<p>' + escHtml(turn.answerText || '') + '</p>') + '</div>';
  const sourcePrefix = turn.mode === 'main-fallback' ? '主会话回复 · ' : '并行子助手 · ';
  const streamingTag = turn.status === 'streaming'
    ? '<span class="agy-ia-a-meta"><span class="agy-ia-spinner" style="margin-right:5px;vertical-align:middle;"></span>并行流式输出 · ' + escHtml(turn.modelName || '同款模型') + '</span>'
    : '<span class="agy-ia-a-meta">' + sourcePrefix + escHtml(turn.modelName || '同款模型') + '</span>';

  const secondBtn = turn.mode === 'main-fallback'
    ? '<button type="button" class="agy-ia-mini-btn" data-ia-act="jump">定位到对话流</button>'
    : '<button type="button" class="agy-ia-mini-btn" data-ia-act="anchor">定位锚点</button>';

  const actions =
    '<div class="agy-ia-a-bar">' +
      streamingTag +
      '<div class="agy-ia-a-btns">' +
        '<button type="button" class="agy-ia-mini-btn" data-ia-act="copy">复制回复</button>' +
        secondBtn +
      '</div>' +
    '</div>';
  return content + actions;
}

function bindTurnActionButtons(container, turn) {
  const copyBtn = container.querySelector('[data-ia-act="copy"]');
  if (copyBtn) {
    copyBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const text = turn.answerText || '';
      if (!text) return;
      let copied = false;
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (_) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          copied = document.execCommand('copy');
          ta.remove();
        } catch (_) {}
      }
      copyBtn.textContent = copied ? '已复制 ✓' : '复制失败';
      window.setTimeout(() => { copyBtn.textContent = '复制回复'; }, 1500);
    });
  }

  const jumpBtn = container.querySelector('[data-ia-act="jump"]');
  if (jumpBtn) {
    jumpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (turn.responseEl && turn.responseEl.isConnected) {
        turn.responseEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        turn.responseEl.classList.add('agy-ia-flash');
        window.setTimeout(() => turn.responseEl && turn.responseEl.classList.remove('agy-ia-flash'), 1700);
      } else {
        const sc = findChatScrollContainer(inlineAsk.activeSession?.anchorEl);
        if (sc) sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' });
      }
    });
  }

  const anchorBtn = container.querySelector('[data-ia-act="anchor"]');
  if (anchorBtn) {
    anchorBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const el = inlineAsk.activeSession?.anchorEl;
      if (el && el.isConnected) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('agy-ia-flash');
        window.setTimeout(() => el.classList.remove('agy-ia-flash'), 1700);
      }
    });
  }

  const retryBtn = container.querySelector('[data-ia-act="retry-side"]');
  if (retryBtn) {
    retryBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!inlineAsk.activeSession) return;
      void dispatchInlineAskSideAgent(inlineAsk.activeSession, turn);
    });
  }

  const sendMainBtn = container.querySelector('[data-ia-act="send-main"]');
  if (sendMainBtn) {
    sendMainBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!inlineAsk.activeSession) return;
      void sendTurnToMainComposerFallback(inlineAsk.activeSession, turn);
    });
  }
}

function renderInlineAskBody() {
  const pop = inlineAsk.popoverEl;
  const session = inlineAsk.activeSession;
  if (!pop || !session) return;

  const quoteEl = pop.querySelector('.agy-ia-quote-text');
  if (quoteEl) quoteEl.textContent = session.excerpt || '（当前段落）';

  const bodyEl = pop.querySelector('.agy-ia-body');
  if (!bodyEl) return;

  if (session.turns.length === 0) {
    bodyEl.innerHTML =
      '<div class="agy-ia-empty">' +
        '<div class="agy-ia-empty-tip">派发独立并行子助手（与主任务同款模型），直接基于当前任务上下文与锚点摘录即时回答；主任务运行中无需排队，且自动归档不占侧栏。</div>' +
        '<div class="agy-ia-chips">' +
          INLINE_ASK_QUICK_PROMPTS.map((q) =>
            '<button type="button" class="agy-ia-chip">' + escHtml(q) + '</button>'
          ).join('') +
        '</div>' +
      '</div>';
    bodyEl.querySelectorAll('.agy-ia-chip').forEach((chip) => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        void submitInlineAsk(chip.textContent || '');
      });
    });
  } else {
    bodyEl.innerHTML = session.turns.map((t) =>
      '<div class="agy-ia-turn" data-ia-turn-id="' + escHtml(t.id) + '">' +
        '<div class="agy-ia-q">' + escHtml(t.question) + '</div>' +
        '<div class="agy-ia-a">' + buildInlineTurnAnswerHtml(t) + '</div>' +
      '</div>'
    ).join('');
    for (let i = 0; i < session.turns.length; i++) {
      const t = session.turns[i];
      const node = bodyEl.querySelector('[data-ia-turn-id="' + t.id + '"] .agy-ia-a');
      if (node) bindTurnActionButtons(node, t);
    }
    bodyEl.scrollTop = bodyEl.scrollHeight;
  }
  syncInlineAskHeaderMeta();
}

function clampPopoverPosition(x, y) {
  const pop = inlineAsk.popoverEl;
  const w = (pop && pop.offsetWidth) || 404;
  const h = (pop && pop.offsetHeight) || 340;
  const cx = Math.max(12, Math.min(window.innerWidth - w - 12, Math.round(x)));
  const cy = Math.max(46, Math.min(Math.max(46, window.innerHeight - h - 14), Math.round(y)));
  return { x: cx, y: cy };
}

function positionInlineAskPopoverNear(rect) {
  const pop = inlineAsk.popoverEl;
  if (!pop) return;
  const w = pop.offsetWidth || 404;
  let x;
  if (window.innerWidth - rect.right >= w + 24) {
    x = rect.right + 14;
  } else if (rect.left >= w + 24) {
    x = rect.left - w - 14;
  } else {
    x = window.innerWidth - w - 18;
  }
  const y = rect.top - 12;
  const clamped = clampPopoverPosition(x, y);
  inlineAsk.pos = { x: clamped.x, y: clamped.y, dragged: false };
  pop.style.transform = 'translate3d(' + clamped.x + 'px,' + clamped.y + 'px,0)';
}

function ensureInlineAskDOM() {
  if (!inlineAsk.triggerEl) {
    const trig = document.createElement('button');
    trig.id = 'agy-inline-ask-trigger';
    trig.type = 'button';
    trig.className = 'notranslate';
    trig.title = '派发独立并行子助手就地追问（同款模型 · 零排队 · 自动归档）';
    trig.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' +
        '<path d="M9 10h6"/><path d="M9 14h4"/>' +
      '</svg>' +
      '<span class="agy-ia-trig-lbl">旁注追问</span>';

    trig.addEventListener('pointerenter', () => window.clearTimeout(inlineAsk.hideTriggerTimer));
    trig.addEventListener('pointerleave', () => scheduleHideInlineTrigger(240));
    trig.addEventListener('mousedown', (e) => {
      // Preserve active text selection before click handler reads it
      e.preventDefault();
      e.stopPropagation();
    });
    trig.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const ctx = inlineAsk.pendingTriggerCtx;
      if (!ctx) return;
      hideInlineTriggerNow();
      openInlineAskPopover(ctx);
    });
    document.body.appendChild(trig);
    inlineAsk.triggerEl = trig;
  }

  if (!inlineAsk.pinsRootEl) {
    const pins = document.createElement('div');
    pins.id = 'agy-inline-ask-pins';
    pins.className = 'notranslate';
    document.body.appendChild(pins);
    inlineAsk.pinsRootEl = pins;
  }

  if (!inlineAsk.popoverEl) {
    const pop = document.createElement('section');
    pop.id = 'agy-inline-ask-popover';
    pop.className = 'notranslate';
    pop.setAttribute('aria-label', '就地上下文追问框');
    pop.innerHTML =
      '<div class="agy-ia-head">' +
        '<div class="agy-ia-head-left">' +
          '<span class="agy-ia-dot"></span>' +
          '<span class="agy-ia-badge">并行子助手 · 同款模型</span>' +
          '<span class="agy-ia-model-chip">(同款模型)</span>' +
        '</div>' +
        '<div class="agy-ia-head-actions">' +
          '<button type="button" class="agy-ia-icon-btn pin-btn" title="最小化为旁注气泡" aria-label="最小化为旁注气泡">' +
            '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>' +
          '</button>' +
          '<button type="button" class="agy-ia-icon-btn close-btn" title="关闭（Esc）" aria-label="关闭追问框">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="agy-ia-quote">' +
        '<div class="agy-ia-quote-meta"><span>锚点摘录</span><span class="agy-ia-quote-conv">当前任务上下文</span></div>' +
        '<div class="agy-ia-quote-text"></div>' +
      '</div>' +
      '<div class="agy-ia-body"></div>' +
      '<div class="agy-ia-foot">' +
        '<div class="agy-ia-input-row">' +
          '<textarea class="agy-ia-textarea" rows="1" placeholder="并行子助手实时追问（Enter 发送，Shift+Enter 换行）…"></textarea>' +
          '<button type="button" class="agy-ia-send">发送</button>' +
        '</div>' +
        '<div class="agy-ia-foot-hint"><span>独立并行子助手 · 自动归档 · 零排队</span><span>拖拽顶栏可微调位置</span></div>' +
      '</div>';

    // Draggable header (120fps pointer capture + translate3d)
    const head = pop.querySelector('.agy-ia-head');
    let dragState = null;
    head.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (e.target instanceof Element && e.target.closest('button')) return;
      e.preventDefault();
      dragState = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: inlineAsk.pos.x,
        origY: inlineAsk.pos.y
      };
      try { head.setPointerCapture(e.pointerId); } catch (_) {}
    });
    head.addEventListener('pointermove', (e) => {
      if (!dragState || e.pointerId !== dragState.id) return;
      const next = clampPopoverPosition(
        dragState.origX + (e.clientX - dragState.startX),
        dragState.origY + (e.clientY - dragState.startY)
      );
      inlineAsk.pos = { x: next.x, y: next.y, dragged: true };
      pop.style.transform = 'translate3d(' + next.x + 'px,' + next.y + 'px,0)';
    });
    const endDrag = (e) => {
      if (!dragState || e.pointerId !== dragState.id) return;
      try { head.releasePointerCapture(e.pointerId); } catch (_) {}
      dragState = null;
    };
    head.addEventListener('pointerup', endDrag);
    head.addEventListener('pointercancel', endDrag);

    pop.querySelector('.pin-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      minimizeInlineAskToPin();
    });
    pop.querySelector('.close-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      closeInlineAskPopover();
    });

    const ta = pop.querySelector('.agy-ia-textarea');
    const sendBtn = pop.querySelector('.agy-ia-send');
    const autoGrow = () => {
      ta.style.height = 'auto';
      ta.style.height = Math.min(98, Math.max(34, ta.scrollHeight)) + 'px';
    };
    const triggerSend = () => {
      if (inlineAsk.submittingLock) return;
      const val = ta.value.trim();
      if (!val) return;
      ta.value = '';
      autoGrow();
      void submitInlineAsk(val);
    };
    ta.addEventListener('input', autoGrow);
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        e.stopPropagation();
        triggerSend();
      }
    });
    sendBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerSend();
    });

    document.body.appendChild(pop);
    inlineAsk.popoverEl = pop;
  }
}

function showInlineTrigger(ctx) {
  ensureInlineAskDOM();
  const trig = inlineAsk.triggerEl;
  if (!trig || !ctx || !ctx.rect) return;
  if (
    inlineAsk.popoverEl?.classList.contains('open') &&
    inlineAsk.activeSession &&
    inlineAsk.activeSession.anchorEl === ctx.block &&
    ctx.mode === 'hover'
  ) {
    return;
  }
  window.clearTimeout(inlineAsk.hideTriggerTimer);
  inlineAsk.pendingTriggerCtx = ctx;

  const lbl = trig.querySelector('.agy-ia-trig-lbl');
  const nextLbl = ctx.mode === 'selection' ? '就地追问' : '旁注追问';
  if (lbl && lbl.textContent !== nextLbl) lbl.textContent = nextLbl;
  trig.setAttribute('data-mode', ctx.mode);

  const w = trig.offsetWidth || 84;
  const h = trig.offsetHeight || 26;
  let x;
  let y;
  if (ctx.mode === 'selection') {
    x = ctx.rect.right + 8;
    if (x + w > window.innerWidth - 10) x = ctx.rect.right - w;
    y = ctx.rect.top - h - 6;
    if (y < 44) y = ctx.rect.bottom + 6;
  } else {
    x = ctx.rect.right + 8;
    if (x + w > window.innerWidth - 12) x = ctx.rect.right - w - 6;
    y = ctx.rect.top + 2;
  }
  x = Math.max(10, Math.min(window.innerWidth - w - 10, Math.round(x)));
  y = Math.max(44, Math.min(window.innerHeight - h - 10, Math.round(y)));
  trig.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  trig.classList.add('visible');
}

function hideInlineTriggerNow() {
  window.clearTimeout(inlineAsk.hideTriggerTimer);
  if (inlineAsk.triggerEl) {
    inlineAsk.triggerEl.classList.remove('visible');
  }
}

function scheduleHideInlineTrigger(delayMs = 280) {
  window.clearTimeout(inlineAsk.hideTriggerTimer);
  inlineAsk.hideTriggerTimer = window.setTimeout(() => {
    if (inlineAsk.triggerEl && inlineAsk.triggerEl.matches(':hover')) return;
    hideInlineTriggerNow();
  }, delayMs);
}

function getOrCreateInlineSession(block, excerpt) {
  let session = block ? inlineAsk.sessionByEl.get(block) : null;
  if (!session) {
    session = {
      id: 's_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      anchorEl: block,
      excerpt: excerpt || '',
      turns: [],
      pinned: false,
      pinEl: null
    };
    if (block) inlineAsk.sessionByEl.set(block, session);
  } else if (excerpt && excerpt !== session.excerpt) {
    session.excerpt = excerpt;
  }
  return session;
}

function openInlineAskPopover(ctx) {
  ensureInlineAskDOM();
  const block = ctx.block || null;
  const excerpt = String(ctx.excerpt || ctx.text || '').replace(/\s+/g, ' ').trim().slice(0, 420);
  const session = getOrCreateInlineSession(block, excerpt);
  inlineAsk.activeSession = session;

  // Hide pin badge while its popover is open
  if (session.pinEl) session.pinEl.style.display = 'none';

  const pop = inlineAsk.popoverEl;
  pop.classList.add('open');
  renderInlineAskBody();

  const rect = (ctx.rect && (ctx.rect.width > 0 || ctx.rect.height > 0))
    ? ctx.rect
    : (block && block.isConnected ? block.getBoundingClientRect() : { top: 120, right: window.innerWidth - 430, left: 240, bottom: 160, width: 200, height: 40 });
  positionInlineAskPopoverNear(rect);

  void fetchInlineAskContextMeta(false);

  const ta = pop.querySelector('.agy-ia-textarea');
  if (ta) {
    window.requestAnimationFrame(() => {
      try { ta.focus({ preventScroll: true }); } catch (_) {}
    });
  }
}

function closeInlineAskPopover() {
  const pop = inlineAsk.popoverEl;
  if (!pop || !pop.classList.contains('open')) return false;
  pop.classList.remove('open');
  if (inlineAsk.activeSession && inlineAsk.activeSession.pinned && inlineAsk.activeSession.pinEl) {
    inlineAsk.activeSession.pinEl.style.display = 'inline-flex';
    scheduleRepositionInlinePins();
  }
  inlineAsk.activeSession = null;
  return true;
}

function updatePinBadge(session) {
  if (!session || !session.pinEl) return;
  const count = session.turns.length;
  const label = count > 0 ? ('旁注 ' + count) : '旁注';
  const lbl = session.pinEl.querySelector('.agy-ia-pin-txt');
  if (lbl && lbl.textContent !== label) lbl.textContent = label;
}

function minimizeInlineAskToPin() {
  const session = inlineAsk.activeSession;
  if (!session) return;
  ensureInlineAskDOM();
  session.pinned = true;
  if (!session.pinEl) {
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'agy-ia-pin';
    pin.title = '点击展开此处的旁注追问记录';
    pin.innerHTML = '<span>💬</span><span class="agy-ia-pin-txt">旁注</span>';
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = session.anchorEl && session.anchorEl.isConnected
        ? session.anchorEl.getBoundingClientRect()
        : pin.getBoundingClientRect();
      openInlineAskPopover({ block: session.anchorEl, excerpt: session.excerpt, rect, mode: 'pin' });
    });
    inlineAsk.pinsRootEl.appendChild(pin);
    session.pinEl = pin;
  }
  updatePinBadge(session);
  inlineAsk.pinnedSessions.add(session);
  closeInlineAskPopover();
  scheduleRepositionInlinePins();
}

function repositionAllInlinePinsNow() {
  inlineAsk.pinRafId = 0;
  if (inlineAsk.pinnedSessions.size === 0) return;
  for (const session of Array.from(inlineAsk.pinnedSessions)) {
    const pin = session.pinEl;
    const anchor = session.anchorEl;
    if (!pin || !anchor || !anchor.isConnected) {
      if (pin) pin.remove();
      session.pinEl = null;
      session.pinned = false;
      inlineAsk.pinnedSessions.delete(session);
      continue;
    }
    if (inlineAsk.activeSession === session && inlineAsk.popoverEl?.classList.contains('open')) {
      pin.style.display = 'none';
      continue;
    }
    const r = anchor.getBoundingClientRect();
    if (r.width === 0 || r.bottom < 46 || r.top > window.innerHeight - 36) {
      pin.style.display = 'none';
      continue;
    }
    pin.style.display = 'inline-flex';
    const w = pin.offsetWidth || 62;
    let x = r.right + 8;
    if (x + w > window.innerWidth - 10) x = r.right - w - 6;
    x = Math.max(10, Math.min(window.innerWidth - w - 10, Math.round(x)));
    const y = Math.max(46, Math.min(window.innerHeight - 34, Math.round(r.top + 2)));
    pin.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  }
}

function scheduleRepositionInlinePins() {
  if (inlineAsk.pinRafId || inlineAsk.pinnedSessions.size === 0) return;
  inlineAsk.pinRafId = window.requestAnimationFrame(repositionAllInlinePinsNow);
}

function mountInlineAskEngine() {
  ensureInlineAskDOM();
  if (window.__AGY_INLINE_ASK_BOUND__) return;
  window.__AGY_INLINE_ASK_BOUND__ = true;

  // Debounced hover anchoring (zero layout thrashing)
  document.addEventListener('pointerover', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (target.closest('#agy-inline-ask-trigger')) {
      window.clearTimeout(inlineAsk.hideTriggerTimer);
      return;
    }
    if (isInsideInlineAskExcludedUi(target)) {
      if (!target.closest('#agy-inline-ask-popover')) scheduleHideInlineTrigger(220);
      return;
    }
    // Don't override an active text selection trigger with hover
    const sel = window.getSelection ? window.getSelection() : null;
    if (sel && !sel.isCollapsed && sel.toString().trim().length >= 2) return;

    window.clearTimeout(inlineAsk.hoverTimer);
    inlineAsk.hoverTimer = window.setTimeout(() => {
      const hit = findInlineAskContentBlock(target);
      if (hit) {
        showInlineTrigger({ block: hit.block, excerpt: hit.text.slice(0, 420), rect: hit.rect, mode: 'hover' });
      } else {
        scheduleHideInlineTrigger(260);
      }
    }, 95);
  }, { passive: true });

  // Selection anchoring (划词选中)
  const checkSelection = () => {
    const hit = getInlineAskSelectionContext();
    if (hit) {
      showInlineTrigger({ block: hit.block, excerpt: hit.text.slice(0, 420), rect: hit.rect, mode: 'selection' });
    } else if (inlineAsk.pendingTriggerCtx && inlineAsk.pendingTriggerCtx.mode === 'selection') {
      hideInlineTriggerNow();
    }
  };
  document.addEventListener('mouseup', () => {
    window.clearTimeout(inlineAsk.selTimer);
    inlineAsk.selTimer = window.setTimeout(checkSelection, 35);
  }, { passive: true });
  document.addEventListener('selectionchange', () => {
    window.clearTimeout(inlineAsk.selTimer);
    inlineAsk.selTimer = window.setTimeout(checkSelection, 130);
  }, { passive: true });

  // Keep minimized pins aligned on scroll & clamp popover on window resize
  window.addEventListener('scroll', () => {
    if (inlineAsk.triggerEl?.classList.contains('visible') && inlineAsk.pendingTriggerCtx?.mode === 'hover') {
      hideInlineTriggerNow();
    }
    scheduleRepositionInlinePins();
  }, { passive: true, capture: true });

  window.addEventListener('resize', () => {
    scheduleRepositionInlinePins();
    if (inlineAsk.popoverEl?.classList.contains('open')) {
      const clamped = clampPopoverPosition(inlineAsk.pos.x, inlineAsk.pos.y);
      inlineAsk.pos.x = clamped.x;
      inlineAsk.pos.y = clamped.y;
      inlineAsk.popoverEl.style.transform = 'translate3d(' + clamped.x + 'px,' + clamped.y + 'px,0)';
    }
  }, { passive: true });
}

function openThemeMenu(anchorBtn) {
  let menu = document.getElementById('agy-theme-menu');
  if (!menu) {
    menu = document.createElement('div');
    menu.id = 'agy-theme-menu';
    menu.className = 'notranslate';

    const themeHtml = VALID_THEMES.map((k) => {
      const m = THEME_META[k];
      return '<button type="button" class="agy-tm-item" data-theme="' + k + '">' +
        '<span class="agy-tm-left"><span class="agy-tm-dot" style="background:' + m.dot + '"></span><span>' + m.label + '</span></span>' +
        '<span class="agy-tm-check">✓</span></button>';
    }).join('');

    const presetKeys = ['hakimi-dream', 'hakimi-sky', 'obsidian-silk', 'glacier-glass', 'amber-dune', 'mist-jade'];
    const wpCardsHtml = presetKeys.map((k) => {
      const wm = WALLPAPER_META[k];
      const bg = (AGY_WALLPAPERS && AGY_WALLPAPERS[k]) ? ('background-image:url(\'' + AGY_WALLPAPERS[k] + '\')') : ('background:' + wm.accent);
      const toneHint = wm.light ? '浅色旗舰推荐' : '深色旗舰推荐';
      return '<button type="button" class="agy-wp-card" data-wp="' + k + '" data-wp-tone="' + (wm.light ? 'light' : 'dark') + '" title="' + wm.label + ' · ' + toneHint + '" style="' + bg + '">' +
        '<span class="agy-wp-card-lbl">' + wm.label + '</span></button>';
    }).join('');

    const alphaVal = readWallpaperAlpha();
    const ambientOn = readAmbientEnabled();
    const supOn = readSupervisorEnabled();
    const wuhunOn = readWuhunEnabled();
    menu.innerHTML =
      '<div class="agy-tm-sec">工作台主题</div>' +
      themeHtml +
      '<div class="agy-tm-sep"></div>' +
      '<div class="agy-tm-sec">旗舰壁纸 · 光学画布</div>' +
      '<div class="agy-wp-grid">' + wpCardsHtml + '</div>' +
      '<button type="button" id="agy-wp-custom-card" data-wp="custom" title="切换至已保存的本地壁纸（也可直接把图片拖入此菜单）">' +
        '<span class="agy-wp-custom-thumb"></span>' +
        '<span class="agy-wp-custom-meta">我的本地壁纸</span>' +
        '<span class="agy-wp-custom-tag">一键应用</span>' +
      '</button>' +
      '<div class="agy-wp-row">' +
        '<button type="button" class="agy-wp-pill" data-wp="none">纯净无图</button>' +
        '<button type="button" class="agy-wp-pill" data-wp-upload="1" title="支持 PNG / JPG / WebP / GIF / AVIF，也支持直接拖图到菜单里">+ 本地壁纸</button>' +
      '</div>' +
      '<div class="agy-wp-alpha-row">' +
        '<span>通透度</span>' +
        '<input type="range" id="agy-wp-alpha-slider" min="20" max="92" value="' + alphaVal + '"/>' +
        '<span id="agy-wp-alpha-val">' + alphaVal + '%</span>' +
      '</div>' +
      '<div class="agy-ambient-row">' +
        '<span>✨ 灵动光影 · 哈基米联动</span>' +
        '<button type="button" role="switch" class="agy-wuhun-switch' + (ambientOn ? ' on' : '') + '" data-ambient-toggle="1" aria-checked="' + (ambientOn ? 'true' : 'false') + '" title="开启/关闭背景流光与哈基米互动光影"></button>' +
      '</div>' +
      '<div class="agy-tm-sep"></div>' +
      '<div class="agy-wuhun-row agy-sup-row">' +
        '<span>👀 哈基米监工 · 模型标识</span>' +
        '<button type="button" role="switch" class="agy-wuhun-switch' + (supOn ? ' on' : '') + '" data-supervisor-toggle="1" aria-checked="' + (supOn ? 'true' : 'false') + '" title="在每条完成任务后标注模型标识，出错/偷懒时哈基米跳上去打巴掌或敲打"></button>' +
      '</div>' +
      '<div class="agy-sup-demo-row" style="display:' + (supOn ? 'grid' : 'none') + '">' +
        '<button type="button" class="agy-sup-demo-btn" data-sup-demo="slap">👋 试玩打巴掌</button>' +
        '<button type="button" class="agy-sup-demo-btn" data-sup-demo="bonk">🔨 试玩敲打</button>' +
        '<button type="button" class="agy-sup-demo-btn" data-sup-demo="praise">✨ 试玩夸夸</button>' +
      '</div>' +
      '<div class="agy-tm-sep"></div>' +
      '<div class="agy-wuhun-row">' +
        '<span>⚡ 法天象地碎屏互动</span>' +
        '<button type="button" role="switch" class="agy-wuhun-switch' + (wuhunOn ? ' on' : '') + '" data-wuhun-toggle="1" aria-checked="' + (wuhunOn ? 'true' : 'false') + '" title="不喜欢法天象地碎屏可随时一键关闭"></button>' +
      '</div>' +
      '<button type="button" class="agy-wuhun-trigger" data-wuhun-demo="1" style="display:' + (wuhunOn ? 'flex' : 'none') + '">' +
        '<span>⚡ 哈基米 · 法天象地碎屏</span><span>试玩</span>' +
      '</button>';

    menu.addEventListener('click', (e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;
      const themeItem = t.closest('.agy-tm-item');
      if (themeItem) {
        e.stopPropagation();
        const next = themeItem.dataset.theme;
        applyThemeMode(next);
        if (!isBusy()) {
          setMuseMode('done', '', { silentDone: true });
          say((THEME_META[next] && THEME_META[next].desc) || next, 1500);
          window.setTimeout(() => { if (!isBusy() && currentMode === 'done') setMuseMode('idle'); }, 1400);
        }
        return;
      }
      const wpBtn = t.closest('[data-wp]');
      if (wpBtn) {
        e.stopPropagation();
        const wp = wpBtn.dataset.wp;
        applyWallpaperMode(wp);
        say('壁纸已切换：' + ((WALLPAPER_META[wp] && WALLPAPER_META[wp].label) || wp) + ' ✨', 1800);
        return;
      }
      if (t.closest('[data-wp-upload="1"]')) {
        e.stopPropagation();
        openCustomWallpaperPicker();
        closeThemeMenu();
        return;
      }
      if (t.closest('[data-ambient-toggle="1"], .agy-ambient-row')) {
        e.stopPropagation();
        const nextAmbient = !readAmbientEnabled();
        applyAmbientEnabled(nextAmbient);
        say(nextAmbient ? '已开启「灵动光影 · 哈基米联动」✨' : '已关闭背景动态光影，保持纯静壁纸 ✨', 2000);
        return;
      }
      if (t.closest('[data-supervisor-toggle="1"], .agy-sup-row')) {
        e.stopPropagation();
        const nextSup = !readSupervisorEnabled();
        applySupervisorEnabled(nextSup);
        say(nextSup ? '已开启「哈基米监工 · 模型标识」，谁摸鱼我直接跳上去敲打！👀' : '已关闭模型标识与哈基米监工互动', 2300);
        return;
      }
      const supDemoBtn = t.closest('[data-sup-demo]');
      if (supDemoBtn) {
        e.stopPropagation();
        const demoKind = supDemoBtn.dataset.supDemo || 'slap';
        closeThemeMenu();
        triggerSupervisorDemo(demoKind);
        return;
      }
      if (t.closest('[data-wuhun-toggle="1"], .agy-wuhun-row')) {
        e.stopPropagation();
        const nextOn = !readWuhunEnabled();
        applyWuhunEnabled(nextOn);
        say(nextOn ? '已开启「法天象地」碎屏互动 ⚡' : '已关闭「法天象地」碎屏互动，专注安安静静写代码～', 2200);
        return;
      }
      if (t.closest('[data-wuhun-demo="1"]')) {
        e.stopPropagation();
        closeThemeMenu();
        triggerHakimiWuhunRage(true);
      }
    });

    const alphaSlider = menu.querySelector('#agy-wp-alpha-slider');
    if (alphaSlider) {
      alphaSlider.addEventListener('input', (e) => {
        e.stopPropagation();
        applyWallpaperAlpha(alphaSlider.value);
      });
    }
    menu.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      menu.classList.add('drag-over');
    });
    menu.addEventListener('dragleave', (e) => {
      if (!menu.contains(e.relatedTarget)) menu.classList.remove('drag-over');
    });
    menu.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      menu.classList.remove('drag-over');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) {
        applyCustomWallpaperFile(file);
      }
    });
    document.body.appendChild(menu);
  }
  const wasOpen = menu.classList.contains('open');
  if (wasOpen) {
    menu.classList.remove('open');
    return;
  }
  updateThemeButtonUI(readThemeMode());
  const curWp = readWallpaperMode();
  menu.querySelectorAll('.agy-wp-card, .agy-wp-pill, #agy-wp-custom-card').forEach((el) => {
    el.classList.toggle('active', el.dataset.wp === curWp);
  });
  syncCustomWallpaperCardUI();
  applySupervisorEnabled(readSupervisorEnabled());
  applyWuhunEnabled(readWuhunEnabled());
  applyAmbientEnabled(readAmbientEnabled());
  const r = anchorBtn.getBoundingClientRect();
  menu.classList.add('open');
  const w = menu.offsetWidth || 248;
  const left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w));
  menu.style.left = Math.round(left) + 'px';
  menu.style.top = Math.round(r.bottom + 6) + 'px';
}

// ==================== Part 4.7: Liquid-Glass Model Popover & REAL Thinking Effort Slider ====================

const MODEL_TONE_RULES = [
  [/deepseek/i, 'deepseek'],
  [/neon/i, 'neon'],
  [/carbon/i, 'carbon'],
  [/argon/i, 'argon'],
  [/hydrogen/i, 'hydrogen'],
  [/helium/i, 'helium'],
  [/flash/i, 'flash'],
  [/opus/i, 'opus'],
  [/sonnet|haiku/i, 'sonnet'],
  [/gpt|\bo[134]\b/i, 'gpt'],
  [/claude/i, 'sonnet'],
  [/gemini/i, 'neon'],
];

const EFFORT_SPECS = [
  { rx: /^(?:off|none|关闭|关)$/i, rank: 0, label: '关闭', short: '关' },
  { rx: /^(?:minimal|min|极低)$/i, rank: 1, label: '极低', short: '极低' },
  { rx: /^(?:low|低)$/i, rank: 2, label: '低', short: '低' },
  { rx: /^(?:medium|med|中)$/i, rank: 3, label: '中', short: '中' },
  { rx: /^(?:high|高)$/i, rank: 4, label: '高', short: '高' },
  { rx: /^(?:extra\s*high|x[\s-]*high|ultra|极高|超高)$/i, rank: 5, label: '极高', short: '极高' },
  { rx: /^(?:max|maximum|最大)$/i, rank: 6, label: '最大', short: '最大' }
];

const EFFORT_WORD_RX = /^(?:Extra\s+High|X[\s-]*High|High|Medium|Low|Minimal|Max|Off|Thinking|极高|超高|高|中|低|极低|最大|关闭|关)$/i;
const EFFORT_INLINE_RX = /(?:^|[\s(（])(Extra\s+High|X[\s-]*High|Minimal|Medium|High|Low|Max|Off|极高|超高|极低|最大|高|中|低|关闭)(?=$|[\s)）])/i;
const MODEL_NAME_STRICT_RX = /\b(?:DeepSeek|Gemini|Claude|GPT-OSS|GPT|Opus|Sonnet|Haiku|Neon|Carbon|Argon|Hydrogen|Helium|Flash)\b/i;
const THINKING_LABEL_RX = /思考强度|思考深度|Thinking\s*(?:effort|level|strength|budget)|Reasoning\s*effort/i;
const ORCHESTRATOR_RX = /\bOrchestrator\b|编排器|调度器|调度模型/i;

function parseEffortSpec(text) {
  const clean = String(text || '').replace(/[✓✔•·▾▼▸►()（）]/g, ' ').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < EFFORT_SPECS.length; i++) {
    if (EFFORT_SPECS[i].rx.test(clean)) return EFFORT_SPECS[i];
  }
  return null;
}

function extractInlineEffortSpec(text) {
  const m = String(text || '').match(EFFORT_INLINE_RX);
  return m ? parseEffortSpec(m[1]) : null;
}

function stripEffortAndBadges(text) {
  return String(text || '')
    .replace(/\b(?:New|Leaving\s+Soon|Notice|Preview|Beta|Default|Current)\b|即将下线|预览版|测试版|新建|最新|提示|默认|当前|新/gi, ' ')
    .replace(EFFORT_INLINE_RX, ' ')
    .replace(/[✓✔•·()（）]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function isElementSelectedOrChecked(el) {
  if (!el) return false;
  if (
    el.getAttribute('aria-checked') === 'true' ||
    el.getAttribute('aria-selected') === 'true' ||
    el.getAttribute('aria-pressed') === 'true' ||
    el.getAttribute('aria-current') === 'true' ||
    el.getAttribute('data-state') === 'checked' ||
    el.getAttribute('data-state') === 'active' ||
    el.getAttribute('data-state') === 'on' ||
    el.getAttribute('data-selected') === 'true'
  ) return true;
  if (el.querySelector('[aria-checked="true"], [data-state="checked"], svg[class*="check"], path[d*="M20 6"], path[d*="m5 12"]')) {
    return true;
  }
  const cls = String(el.className || '');
  if (/\b(?:bg-primary|bg-accent|bg-secondary|font-semibold|text-primary)\b/.test(cls)) return true;
  return false;
}

function dispatchRealReactClick(el) {
  if (!el || !el.isConnected) return false;
  try {
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2);
    const cy = Math.round(r.top + r.height / 2);
    const opts = { bubbles: true, cancelable: true, view: window, clientX: cx, clientY: cy, button: 0, buttons: 1 };
    el.dispatchEvent(new PointerEvent('pointerdown', { ...opts, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
    el.dispatchEvent(new MouseEvent('mousedown', opts));
    el.dispatchEvent(new PointerEvent('pointerup', { ...opts, buttons: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
    el.dispatchEvent(new MouseEvent('mouseup', { ...opts, buttons: 0 }));
    el.click();
    return true;
  } catch (_) {
    try { el.click(); return true; } catch (__) { return false; }
  }
}

function classifyModelTone(text) {
  if (!text) return '';
  for (let i = 0; i < MODEL_TONE_RULES.length; i++) {
    if (MODEL_TONE_RULES[i][0].test(text)) return MODEL_TONE_RULES[i][1];
  }
  return '';
}

function findComposerModelButton(composer) {
  if (!composer) return null;
  const permRx = /\b(Turbo|Auto|Strict|Review|Ask|Sandbox|Always\s*proceed|Request\s*review)\b|极速|自动|严格|审核|沙箱|权限/i;
  const buttons = composer.querySelectorAll('button, [role="button"]');
  let fallback = null;
  for (let i = 0; i < buttons.length; i++) {
    const b = buttons[i];
    if (b.id === 'agy-codex-ctx-btn' || isOwnControlElement(b)) continue;
    const tid = (b.getAttribute('data-testid') || '').toLowerCase();
    const aria = (b.getAttribute('aria-label') || '') + ' ' + (b.getAttribute('title') || '');
    const txt = (b.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt || txt.length > 64 || permRx.test(txt)) continue;
    if (tid.includes('model') || /model|模型/i.test(aria)) return b;
    if (!fallback && MODEL_NAME_STRICT_RX.test(txt)) fallback = b;
  }
  return fallback;
}

function decorateComposerModelTrigger(composer) {
  const btn = findComposerModelButton(composer);
  if (!btn) return null;
  const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
  const tone = classifyModelTone(txt);
  if (!btn.classList.contains('agy-composer-model-btn')) {
    btn.classList.add('agy-composer-model-btn');
  }
  if (tone && btn.getAttribute('data-agy-model-tone') !== tone) {
    btn.setAttribute('data-agy-model-tone', tone);
  }

  let taggedChild = false;
  const spans = btn.querySelectorAll('span');
  for (let i = 0; i < spans.length; i++) {
    const sp = spans[i];
    if (sp.children.length > 0) continue;
    const st = (sp.textContent || '').replace(/\s+/g, ' ').trim();
    if (!st || ORCHESTRATOR_RX.test(st)) continue;
    if (MODEL_NAME_STRICT_RX.test(st) || EFFORT_WORD_RX.test(st)) {
      if (sp.getAttribute('data-agy-model-label') !== '1') {
        sp.setAttribute('data-agy-model-label', '1');
      }
      taggedChild = true;
    }
  }
  if (!taggedChild && !ORCHESTRATOR_RX.test(txt)) {
    if (btn.getAttribute('data-agy-whole-tint') !== '1') {
      btn.setAttribute('data-agy-whole-tint', '1');
    }
  } else if (btn.hasAttribute('data-agy-whole-tint')) {
    btn.removeAttribute('data-agy-whole-tint');
  }
  return btn;
}

function syncNativeRangeProgress(input) {
  if (!input) return;
  const min = Number(input.min === '' ? 0 : input.min);
  const max = Number(input.max === '' ? 100 : input.max);
  const val = Number(input.value === '' ? min : input.value);
  const span = max - min;
  const pct = span > 0 ? Math.max(0, Math.min(100, ((val - min) / span) * 100)) : 50;
  input.style.setProperty('--agy-slider-pct', pct.toFixed(1) + '%');
}

let effortDriverBusyUntil = 0;

function extractModelDisplayLabel(text) {
  return String(text || '')
    .replace(/\b(?:New|Leaving\s+Soon|Notice|Preview|Beta|Default|Current)\b|即将下线|预览版|测试版|新建|最新|提示|默认|当前|新/gi, ' ')
    .replace(EFFORT_INLINE_RX, ' ')
    .replace(/[✓✔•·()（）⚠ⓘ>›]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getReactFiberFromEl(el) {
  if (!el || typeof el !== 'object') return null;
  try {
    const keys = Object.keys(el);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
        return el[k];
      }
    }
  } catch (_) {}
  return null;
}

function normalizeModelSlug(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseHostModelOption(opt) {
  if (!opt || typeof opt !== 'object') return null;
  const rawLabel = String(opt.label || opt.name || opt.displayName || '').trim();
  const rawId = String(opt.modelId || opt.id || '').trim();
  if (!rawLabel && !rawId) return null;
  const spec = extractInlineEffortSpec(rawLabel) || extractInlineEffortSpec(rawId.replace(/[-_]+/g, ' '));
  const baseDisplay = extractModelDisplayLabel(rawLabel || rawId);
  const baseKey = normalizeModelSlug(baseDisplay);
  return {
    raw: opt,
    rawLabel,
    baseDisplay,
    baseKey,
    spec,
    isOrch: ORCHESTRATOR_RX.test(rawLabel) || /orchestrator|coordinator/i.test(rawId)
  };
}

function readHostModelContext(anchors) {
  const ctx = {
    modelOptions: null,
    selectedModel: null,
    setSelectedModel: null,
    setModelConfigByLabelForConversation: null,
    conversationId: '',
    effortIndex: null,
    orchestratorPlanners: null,
    orchestratorPick: null,
    setOrchestratorPlanner: null
  };

  const inspectObj = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    if (!ctx.modelOptions) {
      const arr = Array.isArray(obj.modelOptions) && obj.modelOptions.length
        ? obj.modelOptions
        : (Array.isArray(obj.visibleModelConfigs) && obj.visibleModelConfigs.length ? obj.visibleModelConfigs : null);
      if (arr && arr.some((x) => x && (typeof x.label === 'string' || typeof x.modelId === 'string'))) {
        ctx.modelOptions = arr;
      }
    }
    if (!ctx.selectedModel) {
      const sel = obj.selectedModel || obj.currentModelConfig;
      if (sel && typeof sel === 'object' && (typeof sel.label === 'string' || typeof sel.modelId === 'string')) {
        ctx.selectedModel = sel;
      }
    }
    if (!ctx.setSelectedModel) {
      if (typeof obj.setSelectedModel === 'function') ctx.setSelectedModel = obj.setSelectedModel;
      else if (typeof obj.onSelectModel === 'function') ctx.setSelectedModel = obj.onSelectModel;
    }
    if (!ctx.setModelConfigByLabelForConversation && typeof obj.setModelConfigByLabelForConversation === 'function') {
      ctx.setModelConfigByLabelForConversation = obj.setModelConfigByLabelForConversation;
    }
    if (!ctx.conversationId && typeof obj.conversationId === 'string' && obj.conversationId) {
      ctx.conversationId = obj.conversationId;
    }
    if (!ctx.effortIndex && obj.effortIndex instanceof Map && obj.effortIndex.size > 0) {
      ctx.effortIndex = obj.effortIndex;
    }
    if (!ctx.orchestratorPlanners && Array.isArray(obj.orchestratorPlanners) && obj.orchestratorPlanners.length) {
      ctx.orchestratorPlanners = obj.orchestratorPlanners;
    }
    if (!ctx.orchestratorPick && obj.orchestratorPick && typeof obj.orchestratorPick === 'object') {
      ctx.orchestratorPick = obj.orchestratorPick;
    }
    if (!ctx.setOrchestratorPlanner) {
      if (typeof obj.setOrchestratorPlanner === 'function') ctx.setOrchestratorPlanner = obj.setOrchestratorPlanner;
      else if (typeof obj.onSelectOrchestratorPlanner === 'function') ctx.setOrchestratorPlanner = obj.onSelectOrchestratorPlanner;
    }
  };

  for (let a = 0; a < anchors.length; a++) {
    let fib = getReactFiberFromEl(anchors[a]);
    let hops = 0;
    while (fib && hops < 420) {
      hops += 1;
      const props = fib.memoizedProps;
      if (props && typeof props === 'object') {
        inspectObj(props);
        if (props.value && typeof props.value === 'object') inspectObj(props.value);
      }
      let dep = fib.dependencies && fib.dependencies.firstContext;
      let depGuard = 0;
      while (dep && depGuard < 16) {
        depGuard += 1;
        if (dep.memoizedValue && typeof dep.memoizedValue === 'object') inspectObj(dep.memoizedValue);
        dep = dep.next;
      }
      if (ctx.modelOptions && ctx.selectedModel && (ctx.setModelConfigByLabelForConversation || ctx.setSelectedModel) && ctx.conversationId) {
        break;
      }
      fib = fib.return;
    }
  }
  return (ctx.modelOptions || ctx.effortIndex) && (ctx.setModelConfigByLabelForConversation || ctx.setSelectedModel) ? ctx : null;
}

function buildFiberEffortBinding(pop, matchedRows) {
  const composerBtn = findComposerModelButton(document.querySelector('.surface-composer'));
  const anchors = [];
  if (matchedRows && matchedRows.length) {
    for (let i = 0; i < Math.min(3, matchedRows.length); i++) anchors.push(matchedRows[i].el);
  }
  anchors.push(pop);
  if (composerBtn) anchors.push(composerBtn);

  const ctx = readHostModelContext(anchors);
  if (!ctx) return null;

  const composerTxt = (composerBtn && composerBtn.textContent || '').replace(/\s+/g, ' ').trim();
  const parsedSel = parseHostModelOption(ctx.selectedModel);
  const usingOrch = Boolean(parsedSel && parsedSel.isOrch && ctx.orchestratorPlanners && ctx.orchestratorPlanners.length);
  const pool = usingOrch ? ctx.orchestratorPlanners : (ctx.modelOptions || []);
  const activeOpt = usingOrch ? (ctx.orchestratorPick || ctx.orchestratorPlanners[0]) : ctx.selectedModel;
  const activeParsed = parseHostModelOption(activeOpt) || {
    baseDisplay: extractModelDisplayLabel(composerTxt),
    baseKey: normalizeModelSlug(extractModelDisplayLabel(composerTxt)),
    spec: extractInlineEffortSpec(composerTxt)
  };

  // Group all real available effort variants for the active model family
  const byRank = new Map();
  let targetKey = activeParsed.baseKey;
  let targetDisplay = activeParsed.baseDisplay;

  // 1) Check host effortIndex Map if present (supports both display-name keys and slug keys)
  if (!usingOrch && ctx.effortIndex instanceof Map) {
    const candidates = [targetDisplay, targetKey, targetKey.replace(/\./g, '-')];
    for (let c = 0; c < candidates.length; c++) {
      const m = ctx.effortIndex.get(candidates[c]);
      if (m instanceof Map && m.size >= 1) {
        for (const [k, rawOpt] of m.entries()) {
          const p = parseHostModelOption(rawOpt);
          const spec = (p && p.spec) || parseEffortSpec(k);
          if (!spec) continue;
          if (!byRank.has(spec.rank)) {
            byRank.set(spec.rank, {
              raw: rawOpt,
              rank: spec.rank,
              label: spec.label,
              short: spec.short,
              disabled: false,
              active: activeOpt === rawOpt || (activeParsed.spec && spec.rank === activeParsed.spec.rank)
            });
          }
        }
        if (byRank.size >= 1) break;
      }
    }
  }

  // 2) Scan modelOptions / orchestratorPlanners pool directly by matching base model family
  if (byRank.size < 2 && Array.isArray(pool)) {
    for (let i = 0; i < pool.length; i++) {
      const p = parseHostModelOption(pool[i]);
      if (!p || !p.spec || p.isOrch) continue;
      if (p.baseKey !== targetKey) continue;
      if (!byRank.has(p.spec.rank)) {
        byRank.set(p.spec.rank, {
          raw: p.raw,
          rank: p.spec.rank,
          label: p.spec.label,
          short: p.spec.short,
          disabled: false,
          active: activeOpt === p.raw || (activeParsed.spec && p.spec.rank === activeParsed.spec.rank)
        });
      }
    }
  }

  if (byRank.size === 0) return null;
  const options = Array.from(byRank.values()).sort((a, b) => a.rank - b.rank);
  if (!options.some((o) => o.active) && activeParsed.spec) {
    const hit = options.find((o) => o.rank === activeParsed.spec.rank);
    if (hit) hit.active = true;
  }
  return {
    mode: 'react-fiber',
    ctx,
    usingOrch,
    family: targetKey,
    modelLabel: usingOrch ? ('调度 · ' + targetDisplay) : targetDisplay,
    locked: options.length < 2,
    options
  };
}

function discoverRealEffortBinding(pop, matchedRows) {
  // Primary (0ms instant, zero-twitch, 100% genuine Antigravity 2.0 React context):
  const fiberBinding = buildFiberEffortBinding(pop, matchedRows);
  if (fiberBinding) return fiberBinding;

  // Path 2: Native discrete effort buttons / radios / tabs / pills STRICTLY inside `pop` itself.
  const controls = pop.querySelectorAll('button, [role="radio"], [role="tab"], [role="menuitemradio"], [role="menuitem"], [role="option"]');
  const groups = new Map();
  for (let i = 0; i < controls.length; i++) {
    const el = controls[i];
    if (el.closest('#agy-real-effort-box') || isOwnControlElement(el)) continue;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt || txt.length > 22 || MODEL_NAME_STRICT_RX.test(txt)) continue;
    const spec = parseEffortSpec(txt);
    if (!spec) continue;
    const host = el.closest('[role="radiogroup"], [role="tablist"], [role="group"]') || el.parentElement;
    if (!host || !pop.contains(host)) continue;
    if (!groups.has(host)) groups.set(host, []);
    groups.get(host).push({
      el,
      rank: spec.rank,
      label: spec.label,
      short: spec.short,
      disabled: Boolean(el.disabled || el.getAttribute('aria-disabled') === 'true'),
      active: isElementSelectedOrChecked(el)
    });
  }
  for (const [, list] of groups) {
    const byRank = new Map();
    for (let i = 0; i < list.length; i++) {
      if (!byRank.has(list[i].rank)) byRank.set(list[i].rank, list[i]);
    }
    if (byRank.size >= 2) {
      const options = Array.from(byRank.values()).sort((a, b) => a.rank - b.rank);
      return { mode: 'native-buttons', modelLabel: '', locked: false, options };
    }
  }

  // Path 3: Flat model-effort variant rows inside the popover
  const composerBtn = findComposerModelButton(document.querySelector('.surface-composer'));
  const composerTxt = (composerBtn && composerBtn.textContent || '').replace(/\s+/g, ' ').trim();
  const composerFamily = stripEffortAndBadges(composerTxt);
  const composerEffort = extractInlineEffortSpec(composerTxt);

  if (matchedRows && matchedRows.length >= 2) {
    const families = new Map();
    let activeFamily = '';
    for (let i = 0; i < matchedRows.length; i++) {
      const row = matchedRows[i].el;
      const txt = (row.textContent || '').replace(/\s+/g, ' ').trim();
      const spec = extractInlineEffortSpec(txt);
      if (!spec) continue;
      const fam = stripEffortAndBadges(txt);
      if (!fam) continue;
      const active = isElementSelectedOrChecked(row) || (composerFamily && fam === composerFamily && composerEffort && spec.rank === composerEffort.rank);
      if (active) activeFamily = fam;
      if (!families.has(fam)) families.set(fam, new Map());
      if (!families.get(fam).has(spec.rank)) {
        families.get(fam).set(spec.rank, {
          el: row,
          rank: spec.rank,
          label: spec.label,
          short: spec.short,
          disabled: Boolean(row.disabled || row.getAttribute('aria-disabled') === 'true'),
          active
        });
      }
    }
    const targetFam = (activeFamily && families.get(activeFamily)?.size >= 2)
      ? activeFamily
      : (composerFamily && families.get(composerFamily)?.size >= 2 ? composerFamily : '');
    if (targetFam) {
      const options = Array.from(families.get(targetFam).values()).sort((a, b) => a.rank - b.rank);
      return { mode: 'model-variants', family: targetFam, modelLabel: extractModelDisplayLabel(composerTxt || targetFam), locked: false, options };
    }
  }
  return null;
}

function selectRealEffortOption(binding, idx, onSynced, isLiveDrag = false) {
  if (!binding || !binding.options || !binding.options[idx] || binding.locked) return;
  const opt = binding.options[idx];
  if (opt.disabled) return;

  if (binding.mode === 'react-fiber' && binding.ctx && opt.raw) {
    effortDriverBusyUntil = Date.now() + 260;
    const ctx = binding.ctx;
    try {
      if (binding.usingOrch && typeof ctx.setOrchestratorPlanner === 'function') {
        ctx.setOrchestratorPlanner(opt.raw);
      } else if (typeof ctx.setModelConfigByLabelForConversation === 'function' && opt.raw.label) {
        // Prefer conversation-level setter: genuinely switches Gemini thinking effort WITHOUT closing the popover mid-drag!
        ctx.setModelConfigByLabelForConversation(opt.raw.label, ctx.conversationId || undefined, true);
      } else if (!isLiveDrag && typeof ctx.setSelectedModel === 'function') {
        // Only fall back to setSelectedModel on drag-release / tick-click (it may close the menu in some host versions)
        ctx.setSelectedModel(opt.raw);
      }
    } catch (_) {}
    window.setTimeout(() => { if (typeof onSynced === 'function') onSynced(); }, 70);
    return;
  }

  if (!isLiveDrag && (binding.mode === 'native-buttons' || binding.mode === 'model-variants') && opt.el) {
    dispatchRealReactClick(opt.el);
    window.setTimeout(() => { if (typeof onSynced === 'function') onSynced(); }, 80);
  }
}

/* ==================== 大圣披风带动态拖尾 × 王者荣耀·澜 FMVP「逐花归海」120Hz 粒子物理引擎 ==================== */
function attachWukongLanTrailFX(box, track, canvas, getTargetState) {
  if (!canvas || canvas.__agyFxAttached) return;
  canvas.__agyFxAttached = true;

  const NODE_COUNT = 22;
  const nodes = [];
  const petals = [];
  const slashes = [];
  const rings = [];
  let thumbX = 0;
  let lastThumbX = 0;
  let smoothVx = 0;
  let initialized = false;
  let rafId = 0;
  let lastTs = 0;
  let idleWave = 0;
  let windDir = -1; // -1 = cape billows left behind right-moving thumb

  const padX = 10;
  const padY = 22;

  // Lan FMVP「逐花归海」× 大圣炽焰披风色彩表
  const PETAL_COLORS = [
    'rgba(56, 189, 248, 0.92)',  // 沧海梦幻蓝
    'rgba(34, 211, 238, 0.88)',  // 破浪冰青
    'rgba(192, 132, 252, 0.92)', // 逐花紫藤紫
    'rgba(139, 92, 246, 0.88)',  // 幽蓝紫藤
    'rgba(240, 249, 255, 0.94)', // 冰霜月白
    'rgba(251, 113, 133, 0.86)'  // 大圣炽焰流红
  ];

  const spawnPetal = (x, y, vxBase, burst) => {
    if (petals.length > 64) petals.shift();
    const ang = (Math.random() - 0.5) * (burst ? Math.PI * 2 : 1.25);
    const spd = burst ? (1.6 + Math.random() * 4.4) : (0.7 + Math.random() * 2.2);
    petals.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 10,
      vx: burst ? Math.cos(ang) * spd : (vxBase * 0.35 + windDir * (0.9 + Math.random() * 1.9)),
      vy: burst ? Math.sin(ang) * spd : ((Math.random() - 0.5) * 1.45),
      size: (burst ? 4.2 : 3.2) + Math.random() * 4.2,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.19,
      alpha: 0.95,
      decay: burst ? 0.022 : 0.028,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]
    });
  };

  const spawnSlash = (x, y, dir) => {
    if (slashes.length > 18) slashes.shift();
    slashes.push({
      x,
      y: y + (Math.random() - 0.5) * 12,
      vx: dir * (3.2 + Math.random() * 3.8),
      len: 14 + Math.random() * 22,
      alpha: 0.92,
      hue: Math.random() < 0.65 ? '#38bdf8' : '#c084fc'
    });
  };

  box.__agyFxBurst = () => {
    const st = getTargetState();
    const tw = track.clientWidth || 220;
    const tx = padX + 11 + st.ratio * Math.max(1, tw - 22);
    const midY = padY + (track.clientHeight || 22) * 0.5;
    rings.push({ x: tx, y: midY, r: 7, maxR: 40, alpha: 0.95 });
    for (let i = 0; i < 16; i++) spawnPetal(tx, midY, 0, true);
    for (let i = 0; i < 6; i++) spawnSlash(tx, midY, i % 2 === 0 ? -1 : 1);
  };

  const renderRibbonBand = (ctx, pts, halfWidths, gradStops, shadowCol, shadowBlur) => {
    if (pts.length < 3) return;
    const upper = [];
    const lower = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      let dx = next.x - prev.x;
      let dy = next.y - prev.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d;
      const ny = dx / d;
      const hw = halfWidths[i];
      upper.push({ x: p.x + nx * hw, y: p.y + ny * hw });
      lower.push({ x: p.x - nx * hw, y: p.y - ny * hw });
    }
    ctx.save();
    if (shadowBlur > 0) {
      ctx.shadowColor = shadowCol;
      ctx.shadowBlur = shadowBlur;
    }
    const g = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[pts.length - 1].x, pts[pts.length - 1].y);
    for (let i = 0; i < gradStops.length; i++) g.addColorStop(gradStops[i][0], gradStops[i][1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(upper[0].x, upper[0].y);
    for (let i = 1; i < upper.length; i++) {
      const prev = upper[i - 1];
      const cur = upper[i];
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + cur.x) * 0.5, (prev.y + cur.y) * 0.5);
    }
    // Swallowtail cape notch at the far tip (大圣披风燕尾分叉)
    const tail = pts[pts.length - 1];
    const preTail = pts[pts.length - 3];
    ctx.lineTo(tail.x + (tail.x - preTail.x) * 0.25, upper[upper.length - 1].y - 1.4);
    ctx.lineTo(tail.x - (tail.x - preTail.x) * 0.22, tail.y);
    ctx.lineTo(tail.x + (tail.x - preTail.x) * 0.25, lower[lower.length - 1].y + 1.4);
    for (let i = lower.length - 1; i >= 1; i--) {
      const cur = lower[i];
      const prev = lower[i - 1];
      ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + prev.x) * 0.5, (cur.y + prev.y) * 0.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const tick = (ts) => {
    rafId = 0;
    if (!box.isConnected || !canvas.isConnected || !track.isConnected) return;
    if (document.hidden) {
      rafId = window.requestAnimationFrame(tick);
      return;
    }
    const dt = lastTs ? Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    idleWave += dt * 7.4;

    const tw = track.clientWidth || 220;
    const th = track.clientHeight || 22;
    const cw = tw + padX * 2;
    const ch = th + padY * 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }

    const st = getTargetState();
    const targetX = padX + 11 + st.ratio * Math.max(1, tw - 22);
    const midY = padY + th * 0.5;

    if (!initialized) {
      initialized = true;
      thumbX = targetX;
      lastThumbX = targetX;
      nodes.length = 0;
      for (let i = 0; i < NODE_COUNT; i++) {
        nodes.push({ x: thumbX - i * 4.5, y: midY });
      }
    }

    const lerpRate = st.dragging ? 0.52 : 0.26;
    thumbX += (targetX - thumbX) * lerpRate;
    const rawVx = (thumbX - lastThumbX) / Math.max(0.008, dt);
    lastThumbX = thumbX;
    smoothVx = smoothVx * 0.78 + rawVx * 0.22;

    const speed = Math.abs(smoothVx);
    if (speed > 26) {
      windDir = smoothVx > 0 ? -1 : 1;
    } else {
      // Gently align idle heroic cape wind back along the filled crimson bar
      windDir = st.ratio < 0.14 ? 1 : -1;
    }

    const energy = Math.min(1.65, 0.36 + st.ratio * 0.55 + (speed / 280) * 0.85 + (st.dragging ? 0.28 : 0));
    const segLen = 3.6 + energy * 3.1; // cape elongates dramatically when pulled fast!
    const flutterAmp = 2.6 + energy * 5.2;

    // Update 22-node flowing silk cape chain (大圣披风带 S-曲线飘动)
    nodes[0].x = thumbX;
    nodes[0].y = midY;
    for (let i = 1; i < NODE_COUNT; i++) {
      const prev = nodes[i - 1];
      const cur = nodes[i];
      const frac = i / (NODE_COUNT - 1);
      const desiredX = prev.x + windDir * segLen;
      const clothWave =
        Math.sin(idleWave * (1 + energy * 0.25) - i * 0.52) * flutterAmp * Math.pow(frac, 0.82) +
        Math.cos(idleWave * 1.75 - i * 0.86) * (flutterAmp * 0.34) * frac;
      const liftBias = -Math.sin(frac * Math.PI) * (2.5 + energy * 2.2);
      const desiredY = midY + clothWave + liftBias;
      const follow = 0.44 - frac * 0.16;
      cur.x += (desiredX - cur.x) * follow;
      cur.y += (desiredY - cur.y) * follow;
    }

    // Spawn Lan FMVP wisteria petals & blade streaks on motion or high-tier ambient aura
    if (speed > 35 || (st.dragging && Math.random() < 0.42)) {
      spawnPetal(thumbX, midY, -smoothVx * 0.014, false);
      if (speed > 130 && Math.random() < 0.55) spawnSlash(thumbX, midY, windDir);
    } else if (st.ratio >= 0.62 && Math.random() < 0.11) {
      const idx = 3 + Math.floor(Math.random() * 10);
      spawnPetal(nodes[idx].x, nodes[idx].y, 0, false);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    // 1. Wide Outer Aura Wake — 澜·逐花归海 沧海蓝 × 幽蓝紫藤紫
    const auraWidths = nodes.map((_, i) => {
      const f = i / (NODE_COUNT - 1);
      return (1 - f * 0.72) * (6.5 + energy * 4.5);
    });
    renderRibbonBand(
      ctx,
      nodes,
      auraWidths,
      [
        [0.00, 'rgba(240, 249, 255, 0.62)'],
        [0.18, 'rgba(56, 189, 248, 0.56)'],
        [0.48, 'rgba(139, 92, 246, 0.46)'],
        [0.78, 'rgba(225, 29, 72, 0.32)'],
        [1.00, 'rgba(192, 132, 252, 0.00)']
      ],
      'rgba(56, 189, 248, 0.65)',
      12
    );

    // 2. Main Sun-Wukong Flowing Cape Ribbon — 冰霜月白锋芒 → 沧海蓝紫藤 → 炽焰红金燕尾披风
    const mainWidths = nodes.map((_, i) => {
      const f = i / (NODE_COUNT - 1);
      const belly = Math.sin(Math.min(1, f * 1.15) * Math.PI);
      return Math.max(0.8, (3.2 + belly * 4.6) * (0.72 + energy * 0.32) * (1 - f * 0.42));
    });
    renderRibbonBand(
      ctx,
      nodes,
      mainWidths,
      [
        [0.00, 'rgba(255, 255, 255, 0.96)'],
        [0.14, 'rgba(56, 189, 248, 0.94)'],
        [0.36, 'rgba(168, 85, 247, 0.92)'],
        [0.64, 'rgba(235, 30, 82, 0.90)'],
        [0.86, 'rgba(251, 146, 60, 0.62)'],
        [1.00, 'rgba(251, 113, 133, 0.00)']
      ],
      'rgba(168, 85, 247, 0.72)',
      8
    );

    // 3. Secondary Upper Silk Streamer (大圣第二缕飘逸细丝带 · 澜蓝白锋芒)
    const subNodes = nodes.map((n, i) => {
      const f = i / (NODE_COUNT - 1);
      return {
        x: n.x + windDir * (f * 6),
        y: n.y - (2.2 + Math.sin(idleWave * 1.4 - i * 0.62) * (3.6 * f))
      };
    });
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(subNodes[0].x, subNodes[0].y);
    for (let i = 1; i < subNodes.length; i++) {
      ctx.lineTo(subNodes[i].x, subNodes[i].y);
    }
    const sg = ctx.createLinearGradient(subNodes[0].x, subNodes[0].y, subNodes[subNodes.length - 1].x, subNodes[subNodes.length - 1].y);
    sg.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
    sg.addColorStop(0.28, 'rgba(34, 211, 238, 0.85)');
    sg.addColorStop(0.62, 'rgba(192, 132, 252, 0.72)');
    sg.addColorStop(0.85, 'rgba(253, 224, 71, 0.56)');
    sg.addColorStop(1.0, 'rgba(253, 224, 71, 0)');
    ctx.strokeStyle = sg;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // 4. Lan FMVP Water-Blade Slash Streaks (破浪蓝紫刀芒)
    for (let i = slashes.length - 1; i >= 0; i--) {
      const sl = slashes[i];
      sl.x += sl.vx;
      sl.alpha -= 0.055;
      if (sl.alpha <= 0.02) { slashes.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = sl.alpha;
      const lg = ctx.createLinearGradient(sl.x, sl.y, sl.x - sl.vx * 4.5, sl.y);
      lg.addColorStop(0, '#ffffff');
      lg.addColorStop(0.45, sl.hue);
      lg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.lineTo(sl.x - Math.sign(sl.vx) * sl.len, sl.y);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Lan FMVP Wisteria Petals (蓝紫月白紫藤花瓣飞舞)
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.x += p.vx;
      p.y += p.vy + Math.sin(idleWave + p.rot) * 0.25;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.rot += p.vrot;
      p.alpha -= p.decay;
      if (p.alpha <= 0.02) { petals.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 0.65);
      ctx.bezierCurveTo(p.size * 0.55, -p.size * 0.25, p.size * 0.45, p.size * 0.45, 0, p.size * 0.68);
      ctx.bezierCurveTo(-p.size * 0.45, p.size * 0.45, -p.size * 0.55, -p.size * 0.25, 0, -p.size * 0.65);
      ctx.fill();
      ctx.restore();
    }

    // 6. Snap Shockwave Rings (逐花破浪冲击环)
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.r += (rg.maxR - rg.r) * 0.22;
      rg.alpha -= 0.055;
      if (rg.alpha <= 0.02) { rings.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = rg.alpha;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.90)';
      ctx.lineWidth = 2.4 * rg.alpha;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.72)';
      ctx.lineWidth = 1.4 * rg.alpha;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);
  box.__agyStopFx = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}

function mountRealThinkingEffortSlider(pop, matchedRows, hasNativeSlider) {
  const existing = pop.querySelector('#agy-real-effort-box');
  if (hasNativeSlider) {
    if (existing) {
      if (typeof existing.__agyStopFx === 'function') existing.__agyStopFx();
      existing.remove();
    }
    return;
  }

  const binding = discoverRealEffortBinding(pop, matchedRows);
  if (!binding || !binding.options || binding.options.length < 1) {
    if (existing) {
      if (typeof existing.__agyStopFx === 'function') existing.__agyStopFx();
      existing.remove();
    }
    return;
  }

  const options = binding.options;
  let activeIdx = options.findIndex((o) => o.active);
  if (activeIdx < 0) {
    const composerBtn = findComposerModelButton(document.querySelector('.surface-composer'));
    const compSpec = extractInlineEffortSpec((composerBtn && composerBtn.textContent) || '');
    if (compSpec) activeIdx = options.findIndex((o) => o.rank === compSpec.rank);
  }
  if (activeIdx < 0) activeIdx = Math.max(0, options.length - 1);

  const ticksSig = options.map((o) => o.rank + (o.disabled ? 'x' : '')).join(',');
  let box = existing;
  if (!box) {
    box = document.createElement('div');
    box.id = 'agy-real-effort-box';
    box.className = 'notranslate';
    box.innerHTML =
      '<div class="agy-re-head">' +
        '<span class="agy-re-title">' +
          '<span class="agy-re-live-dot"></span>' +
          '<span>思考深度</span>' +
          '<span class="agy-re-model-chip"></span>' +
        '</span>' +
        '<span class="agy-thinking-level agy-re-val"></span>' +
      '</div>' +
      '<div class="agy-re-stage">' +
        '<div class="agy-re-track" role="slider" tabindex="-1" aria-label="思考深度" aria-valuemin="0" aria-valuemax="' + Math.max(0, options.length - 1) + '">' +
          '<div class="agy-re-fill"></div>' +
          '<div class="agy-re-thumb"></div>' +
        '</div>' +
        '<canvas class="agy-re-fx-canvas"></canvas>' +
      '</div>' +
      '<div class="agy-re-ticks"></div>';

    // Always dock cleanly at the BOTTOM of the model list (right above "查看用量统计" if direct child, NEVER above "模型选择"!)
    let insertParent = pop;
    let insertBeforeEl = null;
    const footerNodes = pop.querySelectorAll('button, [role="menuitem"], a, div');
    for (let i = 0; i < footerNodes.length; i++) {
      const fn = footerNodes[i];
      const ft = (fn.textContent || '').replace(/\s+/g, ' ').trim();
      if (ft.length <= 28 && /^(?:查看用量统计|View\s+usage\s+stats)$/i.test(ft)) {
        let rowNode = fn;
        while (rowNode.parentElement && rowNode.parentElement !== pop && (rowNode.parentElement.textContent || '').trim().length <= 32) {
          rowNode = rowNode.parentElement;
        }
        if (rowNode.parentElement && pop.contains(rowNode.parentElement)) {
          insertParent = rowNode.parentElement;
          // If preceded by a thin separator <hr> / border-t div, insert before the separator
          const prev = rowNode.previousElementSibling;
          if (prev && !(prev.textContent || '').trim() && prev.getBoundingClientRect().height <= 12) {
            insertBeforeEl = prev;
          } else {
            insertBeforeEl = rowNode;
          }
          break;
        }
      }
    }
    if (insertBeforeEl && insertBeforeEl.parentElement === insertParent) {
      insertParent.insertBefore(box, insertBeforeEl);
    } else {
      pop.appendChild(box);
    }
  }

  // Update header & ticks IN-PLACE (zero DOM destroy/recreate -> zero canvas flicker & zero popover bounce!)
  box.__agyBinding = binding;
  const chipEl = box.querySelector('.agy-re-model-chip');
  if (chipEl) chipEl.textContent = binding.modelLabel || '';
  const track = box.querySelector('.agy-re-track');
  const fill = box.querySelector('.agy-re-fill');
  const thumb = box.querySelector('.agy-re-thumb');
  const valEl = box.querySelector('.agy-re-val');
  const fxCanvas = box.querySelector('.agy-re-fx-canvas');
  const ticksWrap = box.querySelector('.agy-re-ticks');

  if (box.dataset.agyTicksSig !== ticksSig) {
    box.dataset.agyTicksSig = ticksSig;
    track.setAttribute('aria-valuemax', String(Math.max(0, options.length - 1)));
    ticksWrap.innerHTML = options.map((o, i) =>
      '<button type="button" class="agy-re-tick" data-idx="' + i + '"' + (o.disabled || binding.locked ? ' disabled' : '') + '>' + escHtml(o.short) + '</button>'
    ).join('');
  }
  const ticks = ticksWrap.querySelectorAll('.agy-re-tick');

  const renderContinuous = (ratio, previewIdx) => {
    const curBinding = box.__agyBinding || binding;
    const opts = curBinding.options;
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    const safeIdx = Math.max(0, Math.min(opts.length - 1, previewIdx));
    const pct = (clampedRatio * 100).toFixed(1);
    const tw = track.clientWidth;
    const thumbLeft = 11 + clampedRatio * (tw ? (tw - 22) : 200);
    if (fill) fill.style.width = 'calc(22px + (100% - 22px) * ' + clampedRatio.toFixed(4) + ')';
    if (thumb) thumb.style.left = tw ? (thumbLeft.toFixed(1) + 'px') : ('calc(11px + (100% - 22px) * ' + clampedRatio.toFixed(4) + ')');
    if (valEl) valEl.textContent = opts[safeIdx].label;
    track.setAttribute('aria-valuenow', String(safeIdx));
    track.setAttribute('aria-valuetext', opts[safeIdx].label);
    track.dataset.curIdx = String(safeIdx);
    track.dataset.curRatio = clampedRatio.toFixed(4);
    const curTicks = ticksWrap.querySelectorAll('.agy-re-tick');
    for (let i = 0; i < curTicks.length; i++) {
      curTicks[i].classList.toggle('active', i === safeIdx);
    }
    track.style.setProperty('--agy-slider-pct', pct + '%');
  };

  const renderIdx = (idx) => {
    const curBinding = box.__agyBinding || binding;
    const opts = curBinding.options;
    const safeIdx = Math.max(0, Math.min(opts.length - 1, idx));
    const ratio = opts.length > 1 ? (safeIdx / (opts.length - 1)) : 1;
    renderContinuous(ratio, safeIdx);
  };

  if (!track.classList.contains('dragging')) {
    renderIdx(activeIdx);
  }

  attachWukongLanTrailFX(box, track, fxCanvas, () => ({
    ratio: Number(track.dataset.curRatio || 0.75),
    dragging: track.classList.contains('dragging')
  }));

  if (!box.dataset.agyBound) {
    box.dataset.agyBound = '1';

    // Completely isolate slider box from host Radix/Floating-UI menu hover, focus-steal, and drag-dismiss!
    const stopMenuLeak = (e) => {
      e.stopPropagation();
    };
    const preventDragSelect = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    for (const ev of ['mousedown', 'mouseup', 'mousemove', 'pointerover', 'mouseover', 'pointerenter', 'mouseenter']) {
      box.addEventListener(ev, stopMenuLeak);
    }
    box.addEventListener('dragstart', preventDragSelect);
    box.addEventListener('selectstart', preventDragSelect);

    const commitIdx = (nextIdx, snapVisual, burstFx, isLiveDrag) => {
      const curBinding = box.__agyBinding;
      if (!curBinding || curBinding.locked || !curBinding.options[nextIdx] || curBinding.options[nextIdx].disabled) return;
      const prevCommitted = Number(track.dataset.committedIdx ?? -1);
      if (snapVisual) renderIdx(nextIdx);
      if (burstFx && typeof box.__agyFxBurst === 'function') box.__agyFxBurst();
      if (nextIdx !== prevCommitted || !isLiveDrag) {
        track.dataset.committedIdx = String(nextIdx);
        selectRealEffortOption(
          curBinding,
          nextIdx,
          () => {
            const comp = document.querySelector('.surface-composer');
            if (comp) decorateComposerModelTrigger(comp);
          },
          Boolean(isLiveDrag)
        );
      }
    };

    const ratioAndDetentFromClientX = (clientX, curIdx) => {
      const curBinding = box.__agyBinding;
      const n = curBinding ? curBinding.options.length : 1;
      const r = track.getBoundingClientRect();
      if (r.width <= 0 || n <= 1) return { ratio: 1, idx: 0 };
      const ratio = Math.max(0, Math.min(1, (clientX - r.left - 11) / Math.max(1, r.width - 22)));
      const step = 1 / (n - 1);
      const curCenter = curIdx * step;
      const hysteresis = step * 0.34;
      let idx = curIdx;
      if (ratio > curCenter + hysteresis) {
        idx = Math.min(n - 1, Math.round(ratio * (n - 1)));
        if (idx === curIdx) idx = Math.min(n - 1, curIdx + 1);
      } else if (ratio < curCenter - hysteresis) {
        idx = Math.max(0, Math.round(ratio * (n - 1)));
        if (idx === curIdx) idx = Math.max(0, curIdx - 1);
      }
      return { ratio, idx };
    };

    let activePointerId = null;
    let lastPreviewIdx = -1;
    const onWinMove = (e) => {
      if (!track.classList.contains('dragging')) return;
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      e.preventDefault();
      e.stopPropagation();
      const baseIdx = lastPreviewIdx >= 0 ? lastPreviewIdx : Number(track.dataset.curIdx || 0);
      const { ratio, idx } = ratioAndDetentFromClientX(e.clientX, baseIdx);
      renderContinuous(ratio, idx);
      if (idx !== lastPreviewIdx) {
        lastPreviewIdx = idx;
        if (typeof box.__agyFxBurst === 'function') box.__agyFxBurst();
      }
    };
    const cleanupWinDrag = () => {
      activePointerId = null;
      lastPreviewIdx = -1;
      window.removeEventListener('pointermove', onWinMove, true);
      window.removeEventListener('pointerup', onWinUp, true);
      window.removeEventListener('pointercancel', onWinUp, true);
      window.removeEventListener('blur', onWinBlur);
    };
    const onWinUp = (e) => {
      if (!track.classList.contains('dragging')) { cleanupWinDrag(); return; }
      if (activePointerId !== null && e && typeof e.pointerId === 'number' && e.pointerId !== activePointerId) return;
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      const curIdx = Number(track.dataset.curIdx || 0);
      track.classList.remove('dragging');
      cleanupWinDrag();
      renderIdx(curIdx);
      commitIdx(curIdx, true, true, false);
    };
    const onWinBlur = () => onWinUp(null);

    track.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.stopPropagation();
      const curBinding = box.__agyBinding;
      if (!curBinding || curBinding.locked) return;
      const curIdx = Number(track.dataset.curIdx || 0);
      track.dataset.committedIdx = String(curIdx);
      lastPreviewIdx = curIdx;
      track.classList.add('dragging');
      activePointerId = e.pointerId;
      window.addEventListener('pointermove', onWinMove, true);
      window.addEventListener('pointerup', onWinUp, true);
      window.addEventListener('pointercancel', onWinUp, true);
      window.addEventListener('blur', onWinBlur);
      const n = curBinding.options.length;
      const r = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - r.left - 11) / Math.max(1, r.width - 22)));
      const idx = n > 1 ? Math.round(ratio * (n - 1)) : 0;
      renderContinuous(ratio, idx);
      if (idx !== lastPreviewIdx) {
        lastPreviewIdx = idx;
        if (typeof box.__agyFxBurst === 'function') box.__agyFxBurst();
      }
    });
    box.addEventListener('click', (e) => {
      e.stopPropagation();
      const tb = e.target instanceof Element ? e.target.closest('.agy-re-tick') : null;
      if (!tb) return;
      commitIdx(Number(tb.dataset.idx || 0), true, true, false);
    });
  }
}

function findModelRowsInPopover(pop) {
  const matchedRows = [];
  let orchestratorBtn = null;
  const seen = new Set();

  const tryCollect = (nodeList) => {
    for (let i = 0; i < nodeList.length; i++) {
      const el = nodeList[i];
      if (!el || el === pop || seen.has(el) || el.getAttribute('role') === 'slider' || el.closest('#agy-real-effort-box')) continue;
      const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!txt || txt.length > 108) continue;
      if (/^(?:查看用量统计|View\s+usage\s+stats|模型选择|Model|Select\s+model)$/i.test(txt)) continue;
      const isOrch = ORCHESTRATOR_RX.test(txt);
      const tone = classifyModelTone(txt);
      if (!isOrch && !tone) continue;
      if (el.querySelector('[role="menuitem"], [role="menuitemradio"], [role="option"]')) continue;
      const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (r && (r.height < 18 || r.height > 68 || r.width < 110)) continue;
      let nested = false;
      for (const prev of seen) {
        if (prev.contains(el) || el.contains(prev)) { nested = true; break; }
      }
      if (nested) continue;
      seen.add(el);
      if (isOrch && !orchestratorBtn) orchestratorBtn = el;
      matchedRows.push({ el, tone: tone || 'neon', isOrch });
    }
  };

  tryCollect(pop.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="option"], button, [tabindex], li'));
  if (matchedRows.length < 2) {
    const divs = pop.querySelectorAll('div');
    const leafRows = [];
    for (let i = 0; i < divs.length; i++) {
      const d = divs[i];
      if (d === pop || d.closest('#agy-real-effort-box')) continue;
      const r = d.getBoundingClientRect();
      if (r.height < 22 || r.height > 60 || r.width < 140) continue;
      const t = (d.textContent || '').replace(/\s+/g, ' ').trim();
      if (!t || t.length > 108) continue;
      if (MODEL_NAME_STRICT_RX.test(t) || ORCHESTRATOR_RX.test(t)) {
        leafRows.push(d);
      }
    }
    tryCollect(leafRows);
  }
  return { matchedRows, orchestratorBtn };
}

function decorateSingleModelPopover(pop) {
  if (!pop || pop.nodeType !== 1 || isOwnControlElement(pop)) return;
  if (pop.classList.contains('settings-modal-container')) return;
  if (Date.now() < effortDriverBusyUntil) return;
  if (pop.parentElement && pop.parentElement.closest('.agy-model-popover')) return;

  const fullText = (pop.textContent || '').slice(0, 3000);
  if (!MODEL_NAME_STRICT_RX.test(fullText)) return;

  const { matchedRows, orchestratorBtn } = findModelRowsInPopover(pop);
  const hasControlHint = Boolean(orchestratorBtn) || THINKING_LABEL_RX.test(fullText) || /主\s*Agent|Main\s*Agent|模型选择|查看用量统计|View\s+usage\s+stats/i.test(fullText);
  if (matchedRows.length < 2 && !(matchedRows.length >= 1 && hasControlHint)) return;

  // Lock popover min-width once so switching Extra High <-> Low never causes horizontal twitch!
  if (!pop.dataset.agyLockW) {
    const w = Math.ceil(pop.getBoundingClientRect().width);
    if (w >= 240) {
      pop.style.minWidth = w + 'px';
      pop.dataset.agyLockW = '1';
    }
  }

  const structuralSig = matchedRows.length + ':' + (orchestratorBtn ? 1 : 0) + ':' + pop.querySelectorAll('input[type="range"], [role="slider"]').length;
  const alreadyMounted = Boolean(pop.querySelector('#agy-real-effort-box'));
  if (pop.classList.contains('agy-model-popover') && pop.dataset.agyModelSig === structuralSig && alreadyMounted) {
    if (typeof syncAutoEcoToModelPopover === 'function') syncAutoEcoToModelPopover(pop);
    return;
  }
  pop.dataset.agyModelSig = structuralSig;

  if (!pop.classList.contains('agy-model-popover')) {
    pop.classList.add('agy-model-popover');
  }

  for (let i = 0; i < matchedRows.length; i++) {
    const { el, tone, isOrch } = matchedRows[i];
    if (!isOrch) {
      if (!el.classList.contains('agy-model-item')) el.classList.add('agy-model-item');
      if (el.getAttribute('data-agy-model-tone') !== tone) {
        el.setAttribute('data-agy-model-tone', tone);
      }
    }
    const leafSpans = el.querySelectorAll('span, small');
    for (let j = 0; j < leafSpans.length; j++) {
      const sp = leafSpans[j];
      if (sp.children.length > 0) continue;
      const st = (sp.textContent || '').trim();
      if (EFFORT_WORD_RX.test(st)) {
        if (sp.getAttribute('data-agy-effort') !== '1') sp.setAttribute('data-agy-effort', '1');
      }
    }
  }

  if (orchestratorBtn && !orchestratorBtn.classList.contains('agy-orchestrator-pill')) {
    orchestratorBtn.classList.add('agy-orchestrator-pill');
  }

  if (!pop.dataset.agyRowSyncBound) {
    pop.dataset.agyRowSyncBound = '1';
    pop.addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('#agy-real-effort-box')) return;
      window.setTimeout(() => {
        if (!pop.isConnected) return;
        const { matchedRows: freshRows } = findModelRowsInPopover(pop);
        const hasNative = pop.querySelectorAll('input[type="range"], [role="slider"]:not(.agy-re-track)').length > 0;
        mountRealThinkingEffortSlider(pop, freshRows, hasNative);
      }, 80);
    }, true);
  }

  const allLeafNodes = pop.querySelectorAll('span, div, label, p');
  for (let i = 0; i < allLeafNodes.length; i++) {
    const node = allLeafNodes[i];
    if (node.children.length > 0 || node.closest('#agy-real-effort-box')) continue;
    const nt = (node.textContent || '').trim();
    if (!THINKING_LABEL_RX.test(nt)) continue;
    let row = node.parentElement;
    if (row && row.parentElement && row.parentElement !== pop && (row.parentElement.textContent || '').trim().length <= 60) {
      row = row.parentElement;
    }
    if (!row) continue;
    const siblings = row.querySelectorAll('span, div, strong, b');
    for (let j = 0; j < siblings.length; j++) {
      const sib = siblings[j];
      if (sib === node || sib.children.length > 0) continue;
      if (EFFORT_WORD_RX.test((sib.textContent || '').trim())) {
        if (!sib.classList.contains('agy-thinking-level')) sib.classList.add('agy-thinking-level');
      }
    }
  }

  // Path 1: Native range OR Radix/ARIA slider inside the popover
  const nativeRanges = pop.querySelectorAll('input[type="range"]');
  for (let i = 0; i < nativeRanges.length; i++) {
    const inp = nativeRanges[i];
    if (inp.closest('#agy-real-effort-box')) continue;
    if (!inp.classList.contains('agy-thinking-range-input')) inp.classList.add('agy-thinking-range-input');
    syncNativeRangeProgress(inp);
    if (!inp.dataset.agyRangeBound) {
      inp.dataset.agyRangeBound = '1';
      inp.addEventListener('pointerdown', () => {
        if (typeof markAutoEcoManualOverride === 'function') markAutoEcoManualOverride();
      }, { passive: true });
      inp.addEventListener('input', () => syncNativeRangeProgress(inp));
      inp.addEventListener('change', () => syncNativeRangeProgress(inp));
    }
  }

  const ariaSliders = Array.from(pop.querySelectorAll('[role="slider"]')).filter((s) => !s.closest('#agy-real-effort-box'));
  for (let i = 0; i < ariaSliders.length; i++) {
    const thumb = ariaSliders[i];
    if (!thumb.classList.contains('agy-thinking-thumb')) thumb.classList.add('agy-thinking-thumb');
    if (!thumb.dataset.agyEcoThumbBound) {
      thumb.dataset.agyEcoThumbBound = '1';
      thumb.addEventListener('pointerdown', () => {
        if (typeof markAutoEcoManualOverride === 'function') markAutoEcoManualOverride();
      }, { passive: true });
    }
    const root = thumb.closest('[data-orientation="horizontal"], [data-radix-slider-root]') || thumb.parentElement?.parentElement;
    if (!root || !pop.contains(root)) continue;
    if (!root.classList.contains('agy-thinking-slider')) root.classList.add('agy-thinking-slider');
    const track = root.querySelector('[data-radix-slider-track]') || Array.from(root.children).find((c) => c !== thumb && !c.contains(thumb));
    if (track) {
      if (!track.classList.contains('agy-thinking-track')) track.classList.add('agy-thinking-track');
      const range = track.querySelector('[data-radix-slider-range]') || track.firstElementChild;
      if (range && !range.classList.contains('agy-thinking-range')) {
        range.classList.add('agy-thinking-range');
      }
    }
  }

  // Paths 2–5: Mount REAL-bound Wukong-Cape + Lan-FMVP Thinking Effort Slider
  const hasNativeSlider = nativeRanges.length > 0 || ariaSliders.length > 0;
  mountRealThinkingEffortSlider(pop, matchedRows, hasNativeSlider);

  if (typeof syncAutoEcoToModelPopover === 'function') {
    syncAutoEcoToModelPopover(pop);
  }
}

function findFloatingCardAncestor(node) {
  let cur = node && node.nodeType === 1 ? node : node?.parentElement;
  let best = null;
  for (let depth = 0; cur && depth < 8; depth++, cur = cur.parentElement) {
    if (cur === document.body || cur === document.documentElement || cur.tagName === 'MAIN' || cur.tagName === 'NAV') break;
    if (cur.classList.contains('settings-modal-container') || isOwnControlElement(cur)) return null;
    const r = cur.getBoundingClientRect();
    if (r.width < 200 || r.width > 540 || r.height < 150 || r.height > 780) continue;
    const txt = (cur.textContent || '').slice(0, 3000);
    if (!MODEL_NAME_STRICT_RX.test(txt)) continue;
    const cs = window.getComputedStyle(cur);
    const isFloating = cs.position === 'fixed' || cs.position === 'absolute' ||
      cur.getAttribute('role') === 'menu' || cur.getAttribute('role') === 'listbox' || cur.getAttribute('role') === 'dialog' ||
      (cs.boxShadow && cs.boxShadow !== 'none') || (cs.borderRadius && parseFloat(cs.borderRadius) >= 8 && cs.borderWidth && parseFloat(cs.borderWidth) > 0);
    if (isFloating) {
      best = cur;
      if (cs.borderWidth && parseFloat(cs.borderWidth) > 0 && cs.borderRadius && parseFloat(cs.borderRadius) >= 8) {
        return cur; // Exact visual card box!
      }
    }
  }
  return best;
}

function decorateModelPopovers() {
  if (Date.now() < effortDriverBusyUntil) return;
  const rawSet = new Set();
  const candidates = document.querySelectorAll(
    '[role="menu"], [role="listbox"], [role="dialog"], [data-radix-menu-content], [data-radix-select-content], ' +
    '[data-radix-popper-content-wrapper] > div, [data-floating-ui-portal] > div, ' +
    '[data-slot*="popover"], [data-slot*="menu"], div[class*="popover"], div[class*="dropdown"], ' +
    'div[class*="bg-popover"], div[class*="z-50"][class*="rounded"], ' +
    'div[class*="shadow-lg"][class*="rounded"], div[class*="shadow-xl"][class*="rounded"], div[class*="shadow-md"][class*="rounded"]'
  );
  for (let i = 0; i < candidates.length; i++) rawSet.add(candidates[i]);

  // Fast O(body.children) portal check (zero scan of message list in <main>!)
  const bodyKids = document.body ? document.body.children : [];
  for (let i = 0; i < bodyKids.length; i++) {
    const ch = bodyKids[i];
    if (!ch || ch.nodeType !== 1 || isOwnControlElement(ch)) continue;
    const id = ch.id || '';
    if (id === 'root' || id === 'app' || id === '__next') continue;
    const txt = (ch.textContent || '').slice(0, 3000);
    if (!MODEL_NAME_STRICT_RX.test(txt)) continue;
    const leaf = ch.querySelector('[role="menu"], [role="listbox"], [role="dialog"], div[class*="rounded"], div[class*="border"]');
    const card = findFloatingCardAncestor(leaf || ch) || ch;
    if (card) rawSet.add(card);
  }

  // Deduplicate nested ancestors so only the tightest model card is decorated
  const list = Array.from(rawSet).filter((el) => {
    if (!el || !el.isConnected || isOwnControlElement(el) || el.classList.contains('settings-modal-container')) return false;
    if (el.tagName === 'MAIN' || el.tagName === 'NAV' || el.classList.contains('surface-composer') || el.classList.contains('surface-composer-card')) return false;
    const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (!r || r.width < 190 || r.width > 560 || r.height < 120 || r.height > 800) return false;
    const t = (el.textContent || '').slice(0, 3000);
    return MODEL_NAME_STRICT_RX.test(t);
  });
  const tightest = list.filter((el) => !list.some((other) => other !== el && el.contains(other)));
  for (let i = 0; i < tightest.length; i++) {
    decorateSingleModelPopover(tightest[i]);
  }
}

// ==================== Part 4.8: Token Health & Control Center + Auto-Eco Thinking ====================

const CC_LOCAL_STORE = 'agy-cc-toolbox:v1';
const DEEP_THINK_KW_RX = /(?:架构|重构|原理|证明|推导|设计方案|深入分析|全量|architecture|refactor|derive|proof)/i;
const CC_TABS = ['overview', 'controls', 'toolbox'];
const CC_TAB_LABELS = {
  overview: { rest: '视图 · 体检总览', switched: '已切至 · Token 体检总览' },
  controls: { rest: '视图 · 开关控制', switched: '已切至 · 开关控制' },
  toolbox: { rest: '视图 · 省流工具箱', switched: '已切至 · 省流工具箱' }
};

function readLocalToolboxPrefs() {
  try {
    const raw = localStorage.getItem(CC_LOCAL_STORE);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      autoEcoThinking: Boolean(parsed.autoEcoThinking),
      longConvThreshold: [60000, 100000, 200000].includes(Number(parsed.longConvThreshold)) ? Number(parsed.longConvThreshold) : 100000,
      terminalTruncator: parsed.terminalTruncator !== false
    };
  } catch (_) {
    return { autoEcoThinking: false, longConvThreshold: 100000, terminalTruncator: true };
  }
}

function writeLocalToolboxPrefs(prefs) {
  try {
    localStorage.setItem(CC_LOCAL_STORE, JSON.stringify({
      autoEcoThinking: Boolean(prefs.autoEcoThinking),
      longConvThreshold: Number(prefs.longConvThreshold) || 100000,
      terminalTruncator: Boolean(prefs.terminalTruncator)
    }));
  } catch (_) {}
}

const initPrefs = readLocalToolboxPrefs();
const ccState = {
  isOpen: false,
  activeTab: 'overview',
  loading: false,
  hasAttemptedFetch: false,
  sidecarV14Ready: false,
  wasLoggedOut: false,
  offlineNotice: '',
  lastFetchedAt: 0,
  serverState: null,
  expandedServers: new Set(),
  highlightKey: '',
  savingPreset: false,
  controlsFilter: { query: '', scope: 'all' },
  crudSheet: {
    open: false,
    kind: '',
    mode: 'create',
    loading: false,
    saving: false,
    confirmDelete: false,
    error: '',
    data: null
  },
  rollingTarget: 0,
  rollingCurrent: 0,
  rollingRafId: 0,
  toastTimer: 0,
  settingsLoaded: false,
  lastPanelHtml: { overview: '', controls: '', toolbox: '' },
  openedAt: 0,
  deferredPanelsTimer: 0,
  lastObservedConvTitle: '',
  convSwitchTimer: 0,
  convSwitchFollowupTimer: 0,
  lastConvCheckAt: 0,
  fetchSeq: 0,
  viewPillTimer: 0,
  sheenTimer: 0,
  subPulseTimer: 0,
  subPulseUntil: 0,
  ignorePreview: { visible: false, diff: '', addedCount: 0, workspacePath: '', userEdited: false, loading: false },
  handoffPreview: { visible: false, text: '', copied: false, loading: false },
  cacheBustPromptPreview: { visible: false, text: '', copied: false },
  loopHandoffPreview: { visible: false, text: '', copied: false, loading: false },
  officialSync: {
    running: false,
    summary: '',
    tone: 'good',
    error: '',
    fallbackPrompt: '',
    cliCmd: '',
    remainingPlugins: [],
    promptCopied: false,
    dismissed: false
  },
  truncatorInput: '',
  truncatorOutput: '',
  autoEco: {
    enabled: initPrefs.autoEcoThinking,
    longConvThreshold: initPrefs.longConvThreshold,
    terminalTruncator: initPrefs.terminalTruncator,
    suggestion: 'normal', // 'normal' | 'eco' | 'deep'
    savedRangeVal: null,
    autoLowered: false,
    manualOverride: false,
    debounceTimer: 0,
    lastTextLen: 0
  }
};

function fmtScopeZh(scope, item) {
  if (item && typeof item.scopeLabel === 'string' && item.scopeLabel.trim()) {
    return item.scopeLabel.trim();
  }
  const s = String(scope || '').toLowerCase();
  if (s === 'sandbox' || s === 'preview' || s === 'preview_sandbox') return '预览版沙盒';
  if (s === 'workspace' || s === 'project') return '当前项目';
  if (s === 'global' || s === 'user' || s === 'system_global') return '系统全局';
  if (s === 'plugin' || s === 'extension') return '插件';
  return scope ? String(scope) : '系统全局';
}

function fmtSeverityZh(sev) {
  const s = String(sev || '').toLowerCase();
  if (s === 'critical' || s === 'high' || s === 'danger') return { label: '高危', cls: 'danger' };
  if (s === 'medium' || s === 'warn' || s === 'warning') return { label: '警告', cls: 'warn' };
  return { label: '提示', cls: 'fair' };
}

function gradeFromScore(score) {
  const n = Math.max(0, Math.min(100, Number(score) || 0));
  if (n >= 85) return { code: 'good', label: '优', color: '#10b981' };
  if (n >= 70) return { code: 'fair', label: '良', color: '#3b82f6' };
  if (n >= 50) return { code: 'warn', label: '警', color: '#f59e0b' };
  return { code: 'danger', label: '危', color: '#ef4444' };
}

async function ccCopyText(text) {
  const s = String(text || '');
  if (!s) return false;
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch (_) {
    try {
      const ta = document.createElement('textarea');
      ta.value = s;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }
}

async function ccFetchJson(pathAndQuery, opts) {
  const url = buildPulseUrl(pathAndQuery);
  if (!url) return { ok: false, error: 'telemetry_port_unavailable', status: 0 };
  const method = (opts && opts.method) || 'GET';
  const headers = {};
  if (window.__agyTelemetryToken) headers['X-Gemini-Pulse-Token'] = window.__agyTelemetryToken;
  let bodyStr;
  if (opts && opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    bodyStr = JSON.stringify(opts.body);
  }
  try {
    const res = await fetch(url, { method, headers, body: bodyStr });
    const ctype = (res.headers.get('content-type') || '').toLowerCase();
    if (!ctype.includes('application/json')) {
      return { ok: false, error: 'endpoint_not_json', status: res.status };
    }
    const json = await res.json();
    if (!res.ok) {
      return { ok: false, error: (json && json.error) || ('HTTP ' + res.status), status: res.status, data: json };
    }
    return { ok: true, status: res.status, data: json };
  } catch (err) {
    return { ok: false, error: String((err && err.message) || 'network_error'), status: 0 };
  }
}

function showControlCenterToast(msg) {
  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer) return;
  let toast = drawer.querySelector('.agy-cc-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'agy-cc-toast';
    drawer.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  window.clearTimeout(ccState.toastTimer);
  ccState.toastTimer = window.setTimeout(() => {
    toast.classList.remove('show');
  }, 2400);
}

function syncSavingsTickerVisibility(vm) {
  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer) return;
  const ticker = drawer.querySelector('.agy-cc-savings-ticker');
  if (!ticker) return;
  const model = vm || getControlCenterViewModel();
  const savedNum = Math.max(
    Number(ccState.rollingTarget || 0),
    Number(model.estimatedPerTurnSavings || 0)
  );
  const shouldShow = ccState.activeTab === 'controls' || savedNum > 0;
  ticker.classList.toggle('is-collapsed', !shouldShow);
}

function animateRollingSavings(targetTokens) {
  const nextTarget = Math.max(0, Math.round(Number(targetTokens) || 0));
  ccState.rollingTarget = nextTarget;
  syncSavingsTickerVisibility();
  const numEl = document.getElementById('agy-cc-save-num');
  if (!numEl) {
    ccState.rollingCurrent = nextTarget;
    return;
  }
  const startVal = ccState.rollingCurrent;
  if (startVal === nextTarget) {
    const formatted = nextTarget.toLocaleString('zh-CN');
    if (numEl.textContent !== formatted) numEl.textContent = formatted;
    return;
  }
  if (ccState.rollingRafId) {
    window.cancelAnimationFrame(ccState.rollingRafId);
    ccState.rollingRafId = 0;
  }
  const t0 = performance.now();
  const dur = 420;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    const cur = Math.round(startVal + (nextTarget - startVal) * eased);
    ccState.rollingCurrent = cur;
    const formatted = cur.toLocaleString('zh-CN');
    if (numEl.textContent !== formatted) numEl.textContent = formatted;
    if (p < 1) {
      ccState.rollingRafId = window.requestAnimationFrame(step);
    } else {
      ccState.rollingRafId = 0;
      ccState.rollingCurrent = nextTarget;
    }
  };
  ccState.rollingRafId = window.requestAnimationFrame(step);
}

/**
 * 统一归一化 Token 明细，保证：
 * 1. fresh + cached 永远等于 totalInput，不会把 totalInput 误当 fresh
 * 2. cacheHitRate 严格由最终展示的 fresh 与 cached 反算，绝不出现界面数据自相矛盾
 */
function normalizeTokenBreakdown(raw = {}) {
  const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : 0);

  const thinking = num(raw.thinkingTokens ?? raw.reasoningTokens ?? raw.thoughtsTokenCount);
  const output = num(raw.outputTokens ?? raw.completionTokens ?? raw.candidatesTokenCount);
  const cached = num(raw.cachedTokens ?? raw.cacheReadInputTokens ?? raw.cachedContentTokenCount);

  // 兼容两种底层口径：
  // A: totalInput 已包含 cached（如 Gemini promptTokenCount / OpenAI prompt_tokens）
  // B: 只给了 freshInput（未包含 cached，如 Anthropic input_tokens）
  const explicitFresh = raw.freshInputTokens != null ? num(raw.freshInputTokens) : null;
  const totalInputRaw = num(raw.totalInputTokens ?? raw.promptTokens ?? raw.promptTokenCount);

  let fresh = 0;
  let totalInput = 0;

  if (explicitFresh !== null) {
    fresh = explicitFresh;
    totalInput = fresh + cached;
  } else if (totalInputRaw > 0) {
    // 若底层把 cached 算在 totalInput 内，则 fresh = max(0, totalInput - cached)
    totalInput = Math.max(totalInputRaw, cached);
    fresh = Math.max(0, totalInput - cached);
  } else {
    totalInput = cached;
    fresh = 0;
  }

  // 防御检查：若上游流式摘要只给了 cachedPct + totalInput，没有给拆分值
  if (cached === 0 && totalInput > 0 && Number.isFinite(Number(raw.reportedCacheHitRatio))) {
    const ratio = Math.min(1, Math.max(0, Number(raw.reportedCacheHitRatio)));
    const inferredCached = Math.round(totalInput * ratio);
    return {
      fresh: Math.max(0, totalInput - inferredCached),
      cached: inferredCached,
      thinking,
      output,
      totalInput,
      totalContext: totalInput + thinking + output,
      cacheHitRate: Math.round(ratio * 100),
      isEstimated: true,
    };
  }

  const cacheHitRate = totalInput > 0 ? Math.round((cached / totalInput) * 100) : 0;

  return {
    fresh,
    cached,
    thinking,
    output,
    totalInput,
    totalContext: totalInput + thinking + output,
    cacheHitRate,
    isEstimated: Boolean(raw.isEstimated),
  };
}

/**
 * 根据 sidecar v1.4 接口连通状态，统一输出面板安全展示态
 * 严禁在后端未就绪/降级状态下渲染「100分全绿」或「已安全锁定」
 */
function resolvePanelViewState({ sidecarV14Ready, auditData, billingLockData, isInitialLoading }) {
  if (!sidecarV14Ready) {
    if (isInitialLoading) {
      return {
        mode: 'loading',
        scoreText: '…',
        scoreBadge: '正在连接本地体检服务',
        scoreTone: 'fair',
        rulesSummary: '正在读取只读 SQLite 账本与本地工具配置，请稍候…',
        billingLock: {
          verified: false,
          statusLabel: '检测中…',
          buttonLabel: '正在检测',
          tone: 'fair',
          disabled: true,
          description: '正在读取本地配置中的付费额度兜底开关状态…',
        },
      };
    }
    return {
      mode: 'degraded',
      scoreText: '--',
      scoreBadge: '待重启激活完整体检',
      scoreTone: 'warn',
      rulesSummary: '旧版后台运行中，完全退出 (Cmd+Q) 重开后将自动启用 7 项只读账本检测。',
      billingLock: {
        verified: false,
        statusLabel: '待重启验证',
        buttonLabel: '未连接后台',
        tone: 'warn',
        disabled: true,
        description: '需重启激活新版后台后，才能读取并验证 settings.json 中的 useG1Credits 真实状态。',
      },
    };
  }

  const rawList = Array.isArray(auditData?.findings)
    ? auditData.findings
    : (Array.isArray(auditData?.alerts) ? auditData.alerts : []);
  const failedCount = rawList.filter((a) => a && a.triggered !== false).length;
  const rawScore = Number.isFinite(auditData?.score)
    ? auditData.score
    : (Number.isFinite(auditData?.healthScore) ? auditData.healthScore : null);
  const score = rawScore !== null ? Math.max(0, Math.min(100, Math.round(rawScore))) : 100;
  const locked = Boolean(billingLockData?.locked);

  return {
    mode: 'live',
    scoreText: String(score),
    scoreBadge: failedCount === 0 ? '7 项体检全绿' : `发现 ${failedCount} 项浪费风险`,
    scoreTone: failedCount === 0 ? 'ok' : score >= 70 ? 'warn' : 'danger',
    rulesSummary:
      failedCount === 0
        ? '全部 7 项检测通过，当前上下文非常健康，暂无明显 Token 浪费项。'
        : `命中 ${failedCount} 项 Token 浪费规则，请查看下方逐条账单与一键修复建议。`,
    billingLock: {
      verified: true,
      statusLabel: locked ? '已安全锁定' : '存在超额扣费风险',
      buttonLabel: locked ? '已锁定 ✓' : '一键锁定保护',
      tone: locked ? 'ok' : 'danger',
      disabled: false,
      description: locked
        ? '已验证关闭超额付费兜底，仅使用套餐周期配额，避免意外扣费。'
        : '当前允许在基础配额耗尽后自动扣取付费额度，建议一键锁定。',
    },
  };
}

function cleanDomConversationTitle(rawText) {
  let txt = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!txt) return '';
  txt = txt
    .replace(/\s+\d+\s*(?:秒|分钟|小时|天|周|个月|年)前(?:\s.*)?$/, '')
    .replace(/\s+\d+\s*[smhdwy]\s*ago(?:\s.*)?$/i, '')
    .replace(/\s+(?:刚才|刚刚|just now)$/i, '')
    .trim();
  if (!txt || txt.length < 2) return '';
  const genericRx = /^(?:Antigravity(?:\s+Community\s+Preview)?|Open\s*Editor|打开编辑器|New\s*Conversation|新建对话|收件箱|Inbox|Playground|Settings|设置|Files|文件|Agent|Editor|Agents|工作区|Workspace)$/i;
  if (genericRx.test(txt)) return '';
  return txt.length > 96 ? txt.slice(0, 96) : txt;
}

function extractSidebarRowTitle(row) {
  if (!row || isOwnControlElement(row)) return '';
  try {
    const titleNode = row.querySelector('[data-testid*="title"], .truncate, [class*="truncate"]');
    const raw = titleNode ? titleNode.textContent : (row.innerText ? row.innerText.split('\n')[0] : row.textContent);
    const t = cleanDomConversationTitle(raw);
    if (t) return t;
    return cleanDomConversationTitle(row.textContent);
  } catch (_) {}
  return '';
}

function detectActiveConversationTitleFromDom() {
  try {
    const directSelectors = [
      '[data-testid="conversation-title"]',
      '[data-testid="chat-title"]',
      '[data-testid="thread-title"]',
      '[data-testid="active-conversation-title"]',
    ];
    for (let i = 0; i < directSelectors.length; i++) {
      const el = document.querySelector(directSelectors[i]);
      if (!el || isOwnControlElement(el)) continue;
      const t = cleanDomConversationTitle(el.textContent);
      if (t) return t;
    }

    const sidebarActiveSelectors = [
      'div[data-testid="conversation-row-sidebar"][data-selected="true"]',
      'div[data-testid="conversation-row-sidebar"].bg-sidebar-secondary',
      'div[data-testid="conversation-row-sidebar"][aria-selected="true"]',
      'div[data-testid="conversation-row-sidebar"][aria-current="page"]',
      'div[data-testid="conversation-row-sidebar"][data-active="true"]',
    ];
    for (let i = 0; i < sidebarActiveSelectors.length; i++) {
      const row = document.querySelector(sidebarActiveSelectors[i]);
      if (!row || isOwnControlElement(row)) continue;
      const titleNode = row.querySelector('[data-testid*="title"], .truncate, [class*="truncate"]');
      const raw = titleNode ? titleNode.textContent : (row.innerText ? row.innerText.split('\n')[0] : row.textContent);
      const t = cleanDomConversationTitle(raw);
      if (t) return t;
      const fallbackT = cleanDomConversationTitle(row.textContent);
      if (fallbackT) return fallbackT;
    }

    const sidebar = document.querySelector('div[role="navigation"].bg-sidebar, div[role="navigation"][aria-label="Sidebar"]');
    const sidebarRight = sidebar ? sidebar.getBoundingClientRect().right : 0;
    const paneToolbar = document.querySelector(
      '[data-testid="pane-titlebar-toolbar"], [data-testid="open-editor-empty"], [data-testid="open-editor-single"], [data-testid="open-editor-multi"]'
    );
    const headerHost = paneToolbar ? paneToolbar.parentElement : document.querySelector('header, [role="banner"]');
    if (headerHost && !isOwnControlElement(headerHost)) {
      const toolbarLeft = paneToolbar ? paneToolbar.getBoundingClientRect().left : window.innerWidth;
      const candidates = headerHost.querySelectorAll('h1, h2, [role="heading"], [class*="truncate"], span, div');
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (isOwnControlElement(el)) continue;
        if (el.closest('button, [role="button"], [data-testid="pane-titlebar-toolbar"]')) continue;
        if (el.querySelector('button, [role="button"], input')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 12 || r.height < 10 || r.height > 48 || r.top < 0 || r.top > 76) continue;
        if (r.left < sidebarRight - 8 || r.right > toolbarLeft + 8) continue;
        const t = cleanDomConversationTitle(el.textContent);
        if (t) return t;
      }
    }

    if (sidebar && !isOwnControlElement(sidebar)) {
      const activeItems = sidebar.querySelectorAll('[aria-current="page"], [aria-selected="true"], [data-active="true"], [data-selected="true"]');
      for (let i = 0; i < activeItems.length; i++) {
        const el = activeItems[i];
        if (isOwnControlElement(el)) continue;
        const titleNode = el.querySelector('[data-testid*="title"], [class*="truncate"]');
        const raw = titleNode ? titleNode.textContent : (el.innerText ? el.innerText.split('\n')[0] : el.textContent);
        const t = cleanDomConversationTitle(raw);
        if (t) return t;
      }
    }
  } catch (_) {}
  return '';
}

function withTokenBreakdownMeta(norm, extra) {
  const ex = extra || {};
  return {
    ...norm,
    cache: norm.cached,
    cacheHitPct: norm.cacheHitRate,
    compactions: Number(ex.compactions ?? 0),
    subagents: Number(ex.subagents ?? 0),
  };
}

function normalizeTokenBreakdownObject(src, extra) {
  const ex = extra || {};
  const norm = normalizeTokenBreakdown({
    freshInputTokens: src.freshInputTokens ?? src.fresh ?? src.freshInput,
    cachedTokens: src.cachedTokens ?? src.cached ?? src.cache ?? src.cacheReadTokens ?? src.cacheHit,
    thinkingTokens: src.thinkingTokens ?? src.thinking ?? src.reasoning,
    outputTokens: src.outputTokens ?? src.output ?? src.completion,
    totalInputTokens: src.totalInputTokens ?? src.totalInput,
    reportedCacheHitRatio: src.reportedCacheHitRatio,
    isEstimated: src.isEstimated,
  });
  return withTokenBreakdownMeta(norm, {
    compactions: src.compactions ?? src.compactionCount ?? ex.compactions ?? 0,
    subagents: src.subagents ?? src.subagentCount ?? ex.subagents ?? 0,
  });
}

function buildFallbackTokenBreakdown(metrics) {
  if (!metrics) {
    return withTokenBreakdownMeta(normalizeTokenBreakdown({ isEstimated: true }), { compactions: 0, subagents: 0 });
  }
  if (metrics.tokenBreakdown && typeof metrics.tokenBreakdown === 'object') {
    return normalizeTokenBreakdownObject(metrics.tokenBreakdown, {
      compactions: metrics.compactions ?? 0,
      subagents: metrics.subagentCalls ?? 0,
    });
  }
  const bMap = {};
  const list = Array.isArray(metrics.breakdown) ? metrics.breakdown : [];
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (b && b.key) bMap[b.key] = Number(b.tokens || 0);
  }

  const totalIn = Number(metrics.totalInput);
  const latestIn = Number(metrics.latestInputTokens);
  const hasExplicitFresh = (Number.isFinite(totalIn) && totalIn > 0) || (Number.isFinite(latestIn) && latestIn > 0);
  const cachedVal = metrics.totalCacheRead ?? metrics.latestCacheTokens ?? 0;
  const cachedNum = Number.isFinite(Number(cachedVal)) ? Number(cachedVal) : 0;
  const ratioRaw = metrics.latestCacheHitPct ?? metrics.avgCacheHitPct;
  const ratioNum = Number.isFinite(Number(ratioRaw)) ? Number(ratioRaw) / 100 : undefined;

  const rawInput = {
    cachedTokens: cachedNum,
    thinkingTokens: metrics.thinkingTokens ?? bMap.thinking ?? 0,
    outputTokens: metrics.totalOutput ?? metrics.latestOutputTokens ?? 0,
    isEstimated: true,
  };

  if (hasExplicitFresh) {
    rawInput.freshInputTokens = Number.isFinite(totalIn) && totalIn > 0 ? totalIn : latestIn;
  } else if (cachedNum === 0 && Number(metrics.latestContextTokens) > 0) {
    rawInput.totalInputTokens = metrics.latestContextTokens;
    if (ratioNum !== undefined) rawInput.reportedCacheHitRatio = ratioNum;
  }

  return withTokenBreakdownMeta(normalizeTokenBreakdown(rawInput), {
    compactions: metrics.compactions ?? 0,
    subagents: metrics.subagentCalls ?? 0,
  });
}

function resolveControlCenterTokenBreakdown(srv, ccTel, metrics) {
  const s = srv || {};
  const cc = ccTel || {};
  const m = metrics || null;
  const snapTotals = s.snapshot && s.snapshot.totals ? s.snapshot.totals : null;

  if (s.tokenBreakdown && typeof s.tokenBreakdown === 'object') {
    return normalizeTokenBreakdownObject(s.tokenBreakdown, {
      compactions: snapTotals?.compactionCount ?? m?.compactions ?? 0,
      subagents: snapTotals?.subagentCount ?? m?.subagentCalls ?? 0,
    });
  }
  if (snapTotals) {
    const norm = normalizeTokenBreakdown({
      freshInputTokens: snapTotals.freshInputTokens,
      cachedTokens: snapTotals.cacheReadTokens ?? snapTotals.cachedTokens,
      thinkingTokens: snapTotals.thinkingTokens,
      outputTokens: snapTotals.outputTokens ?? snapTotals.totalOutputTokens,
    });
    return withTokenBreakdownMeta(norm, {
      compactions: snapTotals.compactionCount || 0,
      subagents: snapTotals.subagentCount ?? m?.subagentCalls ?? 0,
    });
  }
  if (cc.tokenBreakdown && typeof cc.tokenBreakdown === 'object') {
    return normalizeTokenBreakdownObject(cc.tokenBreakdown, {
      compactions: m?.compactions ?? 0,
      subagents: m?.subagentCalls ?? 0,
    });
  }
  return buildFallbackTokenBreakdown(m);
}

function resolveControlsDiagnostics(srv) {
  const s = srv || {};
  const rawDiag = (s.diagnostics && typeof s.diagnostics === 'object') ? s.diagnostics : null;
  const rawRoots = Array.isArray(s.scannedRoots) ? s.scannedRoots : [];

  let scannedPaths = [];
  if (rawDiag && Array.isArray(rawDiag.scannedPaths)) {
    scannedPaths = rawDiag.scannedPaths.map((item) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        const p = item.path || item.rootHint || item.dir || item.name || '';
        const tags = [];
        if (item.scopeLabel || item.scope) tags.push(item.scopeLabel || item.scope);
        if (item.exists === false) tags.push('不存在');
        return tags.length ? (p + ' (' + tags.join(' · ') + ')') : p;
      }
      return '';
    }).filter(Boolean);
  } else if (rawRoots.length) {
    scannedPaths = rawRoots.map((r) => {
      if (!r || typeof r !== 'object') return String(r || '');
      const hint = r.rootHint || r.path || r.scope || '';
      const flags = [];
      if (r.scopeLabel || r.scope) flags.push(r.scopeLabel || r.scope);
      if (r.exists === false) {
        flags.push('未创建');
      } else {
        const hits = [];
        if (r.hasMcpConfig) hits.push('mcp');
        if (r.hasConfigJson) hits.push('config');
        if (r.hasRulesDir) hits.push('rules');
        if (r.hasPluginsDir) hits.push('plugins');
        if (r.hasSkillsDir) hits.push('skills');
        flags.push(hits.length ? ('命中: ' + hits.join('/')) : '空目录');
      }
      return hint + ' [' + flags.join(' · ') + ']';
    }).filter(Boolean);
  }

  const rawCount = rawDiag && Number.isFinite(Number(rawDiag.scannedDirCount))
    ? Number(rawDiag.scannedDirCount)
    : (rawRoots.length || scannedPaths.length);

  const rawErrors = (rawDiag && Array.isArray(rawDiag.parseErrors))
    ? rawDiag.parseErrors
    : (Array.isArray(s.parseErrors) ? s.parseErrors : []);

  const parseErrors = rawErrors.map((err) => {
    if (typeof err === 'string') return { file: '未知文件', message: err };
    if (err && typeof err === 'object') {
      return {
        file: String(err.file || err.filename || err.path || err.target || '未知文件'),
        message: String(err.message || err.error || err.reason || JSON.stringify(err))
      };
    }
    return { file: '未知文件', message: String(err || '') };
  }).filter((e) => e.message);

  return {
    scannedDirCount: Math.max(0, Math.round(rawCount)),
    scannedPaths,
    parseErrors
  };
}

function getControlCenterViewModel() {
  const srv = ccState.serverState || {};
  const tel = window.__agyLastTelemetry || {};
  const ccTel = tel.controlCenter || {};
  const m = srv.metrics || tel.metrics || null;
  const quota = srv.quota || tel.quota || {};
  const activePool = quota.activePool || null;
  const audit = srv.audit || ccTel.audit || {};
  const findings = Array.isArray(audit.findings)
    ? audit.findings
    : (Array.isArray(audit.alerts)
        ? audit.alerts.filter((a) => a && a.triggered)
        : (Array.isArray(srv.findings) ? srv.findings : []));

  const creditsSt = srv.creditsStatus || {};
  const useAiCredits = Boolean(creditsSt.useAiCredits);
  const useG1Credits = Boolean(creditsSt.useG1Credits);
  const creditsRisk = Boolean(creditsSt.usePaidCreditsRisk ?? ccTel.usePaidCreditsRisk ?? (useAiCredits || useG1Credits));
  const billingLockData = srv.billingLock && typeof srv.billingLock === 'object'
    ? srv.billingLock
    : { locked: !creditsRisk };

  const viewState = resolvePanelViewState({
    sidecarV14Ready: Boolean(ccState.sidecarV14Ready),
    isInitialLoading: !ccState.hasAttemptedFetch && ccState.loading,
    auditData: audit,
    billingLockData,
  });

  const rawScore = Number.isFinite(Number(audit.healthScore ?? audit.score ?? srv.healthScore))
    ? Number(audit.healthScore ?? audit.score ?? srv.healthScore)
    : Number(viewState.scoreText);
  const healthScore = viewState.mode === 'live' && Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : null;

  const todaySavedTokens = Number(srv.todaySavedTokens ?? srv.savedTodayTokens ?? ccTel.todaySavedTokens ?? 0);
  const ctrlTotals = srv.totals || srv.controlsSummary || {};
  const residentToolsTokens = Number(
    srv.residentToolsTokens ??
    ctrlTotals.estimatedResidentContextTokens ??
    srv.residentOverheadTokens ??
    ccTel.residentToolsTokens ??
    0
  );
  const perTurnSavedTokens = Number(srv.perTurnSavedTokens ?? ccTel.perTurnSavedTokens ?? 0);
  const estimatedPerTurnSavings = Number(srv.estimatedPerTurnSavings ?? srv.perTurnSavedTokens ?? ccState.rollingTarget ?? 0);

  const settingsObj = srv.settings || srv.toolbox || ccTel.toolbox || {};
  const autoEcoThinking = typeof settingsObj.autoEcoThinking === 'boolean' ? settingsObj.autoEcoThinking : ccState.autoEco.enabled;
  const longConvThreshold = Number(settingsObj.longConvThreshold) || ccState.autoEco.longConvThreshold || 100000;
  const rawTrunc = typeof settingsObj.terminalTruncateEnabled === 'boolean'
    ? settingsObj.terminalTruncateEnabled
    : settingsObj.terminalTruncator;
  const terminalTruncator = typeof rawTrunc === 'boolean' ? rawTrunc : ccState.autoEco.terminalTruncator;

  const tb = resolveControlCenterTokenBreakdown(srv, ccTel, m);

  const ctxTokens = Number(m?.latestContextTokens ?? ccTel.contextTokens ?? 0);
  const cumulativeTokens = Number(m?.cumulativeTokens ?? 0);
  const longConvWarning = Boolean(
    ctxTokens > 0 && (
      ctxTokens >= longConvThreshold ||
      srv.longConvWarning ||
      ccTel.longConvWarning
    )
  );
  const diagnostics = resolveControlsDiagnostics(srv);

  const mcpServers = Array.isArray(srv.mcpServers) ? srv.mcpServers : [];
  const rules = Array.isArray(srv.rules) ? srv.rules : [];
  const plugins = Array.isArray(srv.plugins) ? srv.plugins : [];
  const skills = Array.isArray(srv.standaloneSkills) ? srv.standaloneSkills : (Array.isArray(srv.skills) ? srv.skills : []);
  const presets = Array.isArray(srv.presets) && srv.presets.length ? srv.presets : [
    { id: 'ultra_eco', name: '极致省流', builtin: true, description: '仅保留核心能力，全部 MCP 切回按需/停用' },
    { id: 'code_focus', name: '专注写码', builtin: true, description: '保留代码与常用工程工具，关闭非核心服务' },
    { id: 'full_power', name: '全量火力', builtin: true, description: '全量开启 MCP / Rules / Skills' }
  ];

  const rawPlats = Array.isArray(srv.platforms) ? srv.platforms : [];
  const platforms = rawPlats.length ? rawPlats.map((pl) => ({
    id: pl.id || pl.name,
    name: pl.name || pl.id,
    status: pl.active ? 'active' : (pl.detected ? 'detected' : 'reserved'),
    label: pl.active ? '已接入' : (pl.detected ? '已探测' : (pl.reserved ? '预留适配' : '未配置'))
  })) : [
    { id: 'antigravity', name: 'Antigravity', status: 'active', label: '已接入' },
    { id: 'claude-code', name: 'Claude Code', status: 'detected', label: '生态兼容' },
    { id: 'codex', name: 'Codex', status: 'detected', label: '生态兼容' },
    { id: 'cursor', name: 'Cursor', status: 'detected', label: '生态兼容' },
    { id: 'deepseek', name: 'DeepSeek', status: 'reserved', label: '预留适配' }
  ];

  const qSrc = srv.quotaSource || quota.quotaSource || ccTel.quotaSource || '';
  const isOfficialQuota = Boolean(
    qSrc === 'official_rpc' ||
    qSrc === 'official' ||
    (!quota.stale && !quota.error && activePool && (Number.isFinite(activePool.window5h?.remainingPct) || Number.isFinite(activePool.windowWeekly?.remainingPct)))
  );

  const recentWorkspaces = Array.isArray(srv.recentWorkspaces)
    ? srv.recentWorkspaces.filter((p) => typeof p === 'string' && p.trim())
    : [];
  const autoWorkspace = srv.workspaceDir || srv.workspacePath || recentWorkspaces[0] || '';
  const workspacePath = ccState.ignorePreview.userEdited
    ? (ccState.ignorePreview.workspacePath || autoWorkspace)
    : (autoWorkspace || ccState.ignorePreview.workspacePath || '');
  const domTitle = detectActiveConversationTitleFromDom();
  const officialSync = computeOfficialSyncModel(srv, mcpServers, rules, plugins, skills, diagnostics);

  return {
    viewState,
    healthScore: healthScore !== null ? healthScore : 0,
    grade: viewState.mode === 'live'
      ? gradeFromScore(healthScore !== null ? healthScore : 100)
      : { code: 'warn', label: '待激活', color: '#f59e0b' },
    todaySavedTokens,
    residentToolsTokens,
    perTurnSavedTokens,
    estimatedPerTurnSavings,
    findings: viewState.mode === 'live' ? findings : [],
    auditBaseline: srv.auditBaseline || null,
    archivedTurnsCount: Number(srv.archivedTurnsCount || 0),
    guardrails: srv.guardrails || {},
    quota,
    activePool,
    isOfficialQuota,
    tokenBreakdown: tb,
    ctxTokens,
    cumulativeTokens,
    contextLimit: Number(m?.contextLimit || 512000),
    longConvThreshold,
    longConvWarning,
    diagnostics,
    workspacePath,
    recentWorkspaces,
    activeTitle: domTitle || srv.activeTitle || tel.activeTitle || '当前会话',
    mcpServers,
    rules,
    plugins,
    skills,
    officialSync,
    presets,
    activePresetId: srv.activePresetId || '',
    platforms,
    toolbox: {
      autoEcoThinking,
      longConvThreshold,
      terminalTruncator,
      useAiCredits,
      useG1Credits,
      creditsRisk
    }
  };
}

function updateControlCenterStatusButton(payload) {
  const btn = document.getElementById('agy-cc-status-btn');
  if (!btn) return;
  const tel = payload || window.__agyLastTelemetry || {};
  const cc = tel.controlCenter || {};
  const srv = ccState.serverState || {};
  const m = srv.metrics || tel.metrics || null;
  const ap = (tel.quota && tel.quota.activePool) || (srv.quota && srv.quota.activePool) || null;

  const audit = srv.audit || cc.audit || (Number.isFinite(Number(cc.healthScore)) ? { healthScore: Number(cc.healthScore), triggeredCount: Number(cc.triggeredCount || 0) } : {});
  const creditsSt = srv.creditsStatus || {};
  const creditsRisk = Boolean(creditsSt.usePaidCreditsRisk ?? cc.usePaidCreditsRisk ?? (creditsSt.useAiCredits || creditsSt.useG1Credits));
  const effectiveV14Ready = Boolean(ccState.sidecarV14Ready || Number.isFinite(Number(cc.healthScore)));
  if (effectiveV14Ready && !ccState.sidecarV14Ready) ccState.sidecarV14Ready = true;
  const viewState = resolvePanelViewState({
    sidecarV14Ready: effectiveV14Ready,
    isInitialLoading: !ccState.hasAttemptedFetch && ccState.loading,
    auditData: audit,
    billingLockData: srv.billingLock || { locked: !creditsRisk },
  });

  const isLive = viewState.mode === 'live';
  const findingsCount = isLive
    ? (Array.isArray(audit.findings)
        ? audit.findings.length
        : (Array.isArray(audit.alerts) ? audit.alerts.filter((a) => a && a.triggered).length : Number(cc.triggeredCount ?? srv.triggeredCount ?? 0)))
    : 0;
  const liveScore = isLive ? Number(viewState.scoreText) : null;
  const grade = isLive && Number.isFinite(liveScore)
    ? gradeFromScore(liveScore)
    : { code: 'warn', label: '待激活', color: '#f59e0b' };

  const tb = resolveControlCenterTokenBreakdown(srv, cc, m);
  const hasTbData = Boolean(m || srv.tokenBreakdown || srv.snapshot?.totals || cc.tokenBreakdown);
  const cachePct = hasTbData
    ? tb.cacheHitRate
    : (Number.isFinite(Number(cc.cacheHitPct)) ? Math.round(Number(cc.cacheHitPct)) : null);
  const q5h = ap && ap.window5h && Number.isFinite(ap.window5h.remainingPct) ? Math.round(ap.window5h.remainingPct) : null;
  const qwk = ap && ap.windowWeekly && Number.isFinite(ap.windowWeekly.remainingPct) ? Math.round(ap.windowWeekly.remainingPct) : null;
  const quotaPct = q5h !== null ? q5h : qwk;

  const dotEl = btn.querySelector('.agy-cc-dot');
  const cacheEl = btn.querySelector('.agy-cc-cache');
  const quotaEl = btn.querySelector('.agy-cc-quota');
  const ecoEl = btn.querySelector('.agy-cc-eco-pill');
  const dietEl = btn.querySelector('.agy-cc-diet-pill');

  if (dotEl && dotEl.getAttribute('data-grade') !== grade.code) {
    dotEl.setAttribute('data-grade', grade.code);
  }
  const cachePctStr = cachePct !== null ? (cachePct + '%') : '--%';
  if (cacheEl) {
    const cacheValEl = cacheEl.querySelector('.agy-cc-cache-val');
    if (cacheValEl) {
      if (cacheValEl.textContent !== cachePctStr) cacheValEl.textContent = cachePctStr;
    } else {
      const cacheText = '缓存 ' + cachePctStr;
      if (cacheEl.textContent !== cacheText) cacheEl.textContent = cacheText;
    }
  }
  const quotaText = '配额 ' + (quotaPct !== null ? (quotaPct + '%') : '--%');
  if (quotaEl && quotaEl.textContent !== quotaText) quotaEl.textContent = quotaText;

  if (typeof cc.autoEcoThinking === 'boolean' && !ccState.isOpen && !ccState.settingsLoaded) {
    ccState.autoEco.enabled = cc.autoEcoThinking;
  }
  if (Number(cc.longConvThreshold) > 0 && !ccState.settingsLoaded) {
    ccState.autoEco.longConvThreshold = Number(cc.longConvThreshold);
  }

  if (ecoEl) {
    const ecoOn = Boolean(ccState.autoEco.enabled);
    ecoEl.classList.toggle('is-hidden', !ecoOn);
    const ecoTxt = ccState.autoEco.suggestion === 'eco' ? '省流·低/中' : '省流';
    if (ecoEl.textContent !== ecoTxt) ecoEl.textContent = ecoTxt;
  }

  const ctxTokens = Number(m?.latestContextTokens ?? cc.contextTokens ?? 0);
  const threshold = Number(ccState.autoEco.longConvThreshold || 100000);
  const showDiet = Boolean(cc.longConvWarning || srv.longConvWarning || (ctxTokens > 0 && ctxTokens >= threshold) || (cachePct !== null && ctxTokens >= 40000 && cachePct < 25));
  if (dietEl) {
    dietEl.classList.toggle('is-hidden', !showDiet);
  }

  const savedToday = Number(cc.todaySavedTokens ?? srv.todaySavedTokens ?? 0);
  const scoreSummary = isLive
    ? (liveScore + ' 分（' + grade.label + '）')
    : (viewState.scoreText + '（' + viewState.scoreBadge + '）');
  const nextTitle =
    'Token 体检与控制中心（点击展开）\n' +
    '健康度评分：' + scoreSummary + '\n' +
    '命中红灯：' + (isLive ? (findingsCount + ' 项') : '待重启激活检测') + '\n' +
    '今日已省：' + fmtCompact(savedToday) + ' Tokens\n' +
    '思考自动省流：' + (ccState.autoEco.enabled ? '已开启' : '已关闭') +
    (showDiet ? '\n提示：当前对话较长或缓存偏低，建议生成交接摘要' : '');
  if (btn.title !== nextTitle) btn.title = nextTitle;
}

async function loadToolboxSettingsOnce(force) {
  if (ccState.settingsLoaded && !force) return;
  if (!normalizeTelemetryPort(window.__agyTelemetryPort)) return;
  const res = await ccFetchJson('/api/control-center/toolbox/settings');
  if (!res.ok || !res.data || !res.data.settings) return;
  ccState.settingsLoaded = true;
  const tb = res.data.settings;
  if (typeof tb.autoEcoThinking === 'boolean') ccState.autoEco.enabled = tb.autoEcoThinking;
  if (Number(tb.longConvThreshold) > 0) ccState.autoEco.longConvThreshold = Number(tb.longConvThreshold);
  const rawTrunc = typeof tb.terminalTruncateEnabled === 'boolean' ? tb.terminalTruncateEnabled : tb.terminalTruncator;
  if (typeof rawTrunc === 'boolean') ccState.autoEco.terminalTruncator = rawTrunc;
  writeLocalToolboxPrefs(ccState.autoEco);
  updateControlCenterStatusButton(window.__agyLastTelemetry);
  if (!ccState.sidecarV14Ready) {
    void refreshControlCenterState({ silent: true });
  }
}

async function refreshControlCenterState(opts) {
  const silent = Boolean(opts && opts.silent);
  const refreshQuota = Boolean(opts && opts.refreshQuota);
  const fastSwitch = Boolean(opts && opts.fastSwitch);
  const reqSeq = ++ccState.fetchSeq;
  if (!silent) {
    ccState.loading = true;
    renderControlCenter();
  }
  const wsParam = (ccState.ignorePreview.userEdited && ccState.ignorePreview.workspacePath)
    ? ('&workspace=' + encodeURIComponent(ccState.ignorePreview.workspacePath))
    : '';
  const domTitle = (opts && typeof opts.convTitle === 'string')
    ? opts.convTitle.trim()
    : detectActiveConversationTitleFromDom();
  const titleParam = domTitle ? ('&convTitle=' + encodeURIComponent(domTitle)) : '';
  const ovUrl = '/api/control-center/overview?conv=auto' + (refreshQuota ? '&refresh=1' : '') + wsParam + titleParam;
  const ctUrl = '/api/control-center/controls?conv=auto' + wsParam + titleParam;
  syncTelemetryStreamConvTitle(domTitle);

  const applyResponseState = (ovRes, ctRes) => {
    if (reqSeq !== ccState.fetchSeq) return;
    ccState.loading = false;
    ccState.hasAttemptedFetch = true;

    const ovReady = Boolean(ovRes && ovRes.ok && ovRes.data && ovRes.data.ok === true);
    if (ovRes) ccState.sidecarV14Ready = ovReady;

    const prevConvId = ccState.serverState && ccState.serverState.activeConversationId;
    const nextConvId = ovRes && ovRes.ok && ovRes.data ? ovRes.data.activeConversationId : prevConvId;
    if (prevConvId && nextConvId && prevConvId !== nextConvId) {
      ccState.cacheBustPromptPreview = { visible: false, text: '', copied: false };
      ccState.loopHandoffPreview = { visible: false, text: '', copied: false, loading: false };
      ccState.handoffPreview = { visible: false, text: '', copied: false, loading: false };
    }

    const merged = Object.assign({}, ccState.serverState || {});
    if (ovRes && ovRes.ok && ovRes.data) Object.assign(merged, ovRes.data);
    if (ctRes && ctRes.ok && ctRes.data) Object.assign(merged, ctRes.data);
    if (ctRes && ctRes.ok && ctRes.data && ctRes.data.totals && Number.isFinite(Number(ctRes.data.totals.estimatedResidentContextTokens))) {
      merged.residentToolsTokens = Math.max(0, Math.round(Number(ctRes.data.totals.estimatedResidentContextTokens)));
    } else if (ovRes && ovRes.ok && ovRes.data && Number.isFinite(Number(ovRes.data.residentToolsTokens))) {
      merged.residentToolsTokens = Math.max(0, Math.round(Number(ovRes.data.residentToolsTokens)));
    }

    if ((ovRes && ovRes.ok && ovRes.data) || (ctRes && ctRes.ok && ctRes.data)) {
      ccState.serverState = merged;
      ccState.lastFetchedAt = Date.now();
      const tb = merged.settings || merged.toolbox;
      if (tb) {
        if (typeof tb.autoEcoThinking === 'boolean') ccState.autoEco.enabled = tb.autoEcoThinking;
        if (Number(tb.longConvThreshold) > 0) ccState.autoEco.longConvThreshold = Number(tb.longConvThreshold);
        const rawTrunc2 = typeof tb.terminalTruncateEnabled === 'boolean' ? tb.terminalTruncateEnabled : tb.terminalTruncator;
        if (typeof rawTrunc2 === 'boolean') ccState.autoEco.terminalTruncator = rawTrunc2;
        writeLocalToolboxPrefs(ccState.autoEco);
      }
      const autoWs = merged.workspaceDir || (Array.isArray(merged.recentWorkspaces) && merged.recentWorkspaces[0]) || '';
      if (autoWs && (!ccState.ignorePreview.userEdited || !ccState.ignorePreview.workspacePath)) {
        ccState.ignorePreview.workspacePath = autoWs;
      }
      const perTurn = Number(merged.estimatedPerTurnSavings ?? merged.perTurnSavedTokens ?? 0);
      if (perTurn > 0) animateRollingSavings(perTurn);
    }

    if (ovRes) {
      if (ovReady) {
        ccState.offlineNotice = '';
      } else {
        const errRes = !ovRes.ok ? ovRes : (ctRes && !ctRes.ok ? ctRes : ovRes);
        if (errRes.error === 'endpoint_not_json') {
          ccState.offlineNotice = '旧版 gemini-pulse 后台服务尚未重启，完全退出（Cmd+Q）并重新打开 Antigravity 一次即可激活 v1.4 全部开关与只读账本接口（当前展示实时遥测降级视图）。';
        } else if (errRes.status === 0) {
          ccState.offlineNotice = '未检测到 gemini-pulse 本地控制服务，当前展示已缓存的实时遥测数据。';
        } else {
          ccState.offlineNotice = '控制中心 v1.4 接口暂未就绪（' + String((ovRes.data && ovRes.data.message) || errRes.error || 'degraded') + '），当前处于安全降级模式。';
        }
      }
    }
    updateControlCenterStatusButton(window.__agyLastTelemetry);
    if (ccState.isOpen) renderControlCenter(fastSwitch && !ctRes ? { activeOnly: true } : undefined);
    // Silent one-shot auto-sync for macOS Preview sandbox when pending official configs/automations are detected
    if (ovReady && typeof maybeAutoSyncOfficialToPreview === 'function') {
      void maybeAutoSyncOfficialToPreview();
    }
  };

  const ovPromise = ccFetchJson(ovUrl);
  const ctPromise = ccFetchJson(ctUrl);

  if (fastSwitch && ccState.activeTab === 'overview') {
    const ovRes = await ovPromise;
    applyResponseState(ovRes, null);
    const ctRes = await ctPromise;
    applyResponseState(ovRes, ctRes);
    return;
  }

  const [ovRes, ctRes] = await Promise.all([ovPromise, ctPromise]);
  applyResponseState(ovRes, ctRes);
}

function syncControlCenterFromTelemetry(payload) {
  if (!ccState.isOpen) return;
  if (!ccState.serverState) ccState.serverState = {};

  const currentConvId = ccState.serverState.activeConversationId || '';
  const incomingConvId = payload.activeConversationId || (payload.controlCenter && payload.controlCenter.activeConversationId) || '';
  const isConvMismatch = Boolean(currentConvId && incomingConvId && currentConvId !== incomingConvId);

  if (payload.quota) ccState.serverState.quota = payload.quota;
  if (payload.controlCenter && typeof payload.controlCenter === 'object') {
    const cc = payload.controlCenter;
    if (cc.todaySavedTokens !== undefined) ccState.serverState.todaySavedTokens = cc.todaySavedTokens;
    if (cc.perTurnSavedTokens !== undefined) ccState.serverState.perTurnSavedTokens = cc.perTurnSavedTokens;
    if (!isConvMismatch) {
      if (cc.audit) ccState.serverState.audit = cc.audit;
      if (cc.auditBaseline !== undefined) ccState.serverState.auditBaseline = cc.auditBaseline;
      if (cc.archivedTurnsCount !== undefined) ccState.serverState.archivedTurnsCount = cc.archivedTurnsCount;
      if (cc.healthScore !== undefined) ccState.serverState.healthScore = cc.healthScore;
      if (cc.tokenBreakdown && typeof cc.tokenBreakdown === 'object') {
        ccState.serverState.tokenBreakdown = cc.tokenBreakdown;
      }
      if (cc.residentToolsTokens !== undefined) {
        const nextRes = Math.max(0, Math.round(Number(cc.residentToolsTokens)));
        ccState.serverState.residentToolsTokens = nextRes;
        if (ccState.serverState.controlsSummary && typeof ccState.serverState.controlsSummary === 'object') {
          ccState.serverState.controlsSummary.estimatedResidentContextTokens = nextRes;
        }
        if (ccState.serverState.totals && typeof ccState.serverState.totals === 'object') {
          ccState.serverState.totals.estimatedResidentContextTokens = nextRes;
        }
      }
    }
  }
  if (!isConvMismatch) {
    if (payload.metrics) ccState.serverState.metrics = payload.metrics;
  } else {
    // Mismatched SSE payload: never overwrite current window's metrics/score; resync DOM title cleanly if needed
    scheduleControlCenterConvSync();
  }
  if (ccState.activeTab === 'overview') {
    renderOverviewPanelOnly();
    const drawer = document.getElementById('agy-cc-drawer');
    const navStatEl = drawer && drawer.querySelector('.agy-cc-nav-status');
    if (navStatEl && !ccState.loading) {
      const vm = getControlCenterViewModel();
      const nextStat = '常驻开销 ~' + fmtCompact(vm.residentToolsTokens) + ' tok/轮';
      if (navStatEl.textContent !== nextStat) navStatEl.textContent = nextStat;
    }
  }
  syncDietBannerOnly();
}

function triggerControlCenterSheen() {
  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer) return;
  const sheen = drawer.querySelector('.agy-cc-switch-sheen');
  if (!sheen) return;
  sheen.classList.remove('is-sweeping');
  window.clearTimeout(ccState.sheenTimer);
  window.requestAnimationFrame(() => {
    if (!ccState.isOpen) return;
    sheen.classList.add('is-sweeping');
    ccState.sheenTimer = window.setTimeout(() => {
      sheen.classList.remove('is-sweeping');
    }, 420);
  });
}

function triggerControlCenterSwitchFeedback(kind, customLabel) {
  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer) return;
  triggerControlCenterSheen();

  const pill = drawer.querySelector('.agy-cc-view-pill');
  const tabMeta = CC_TAB_LABELS[ccState.activeTab] || CC_TAB_LABELS.overview;
  if (pill) {
    const flashText = kind === 'window'
      ? ('已切换窗口 · ' + (customLabel || '新会话'))
      : (customLabel || tabMeta.switched);
    pill.textContent = flashText;
    pill.classList.add('is-switched');
    window.clearTimeout(ccState.viewPillTimer);
    ccState.viewPillTimer = window.setTimeout(() => {
      const curMeta = CC_TAB_LABELS[ccState.activeTab] || CC_TAB_LABELS.overview;
      pill.classList.remove('is-switched');
      pill.textContent = curMeta.rest;
    }, 1600);
  }

  if (kind === 'window' && customLabel) {
    const subEl = drawer.querySelector('.agy-cc-sub');
    if (subEl) {
      ccState.subPulseUntil = Date.now() + 1650;
      subEl.textContent = '已切至新窗口：' + customLabel;
      subEl.classList.remove('is-switching');
      window.clearTimeout(ccState.subPulseTimer);
      window.requestAnimationFrame(() => {
        if (!ccState.isOpen) return;
        subEl.classList.add('is-switching');
        ccState.subPulseTimer = window.setTimeout(() => {
          subEl.classList.remove('is-switching');
          ccState.subPulseUntil = 0;
          const vm = getControlCenterViewModel();
          subEl.textContent = (vm.activeTitle || '当前会话') + (vm.workspacePath ? (' · ' + vm.workspacePath) : '');
        }, 1600);
      });
    }
  }
}

function syncActiveConversationNow(opts) {
  const explicitTitle = opts && typeof opts.explicitTitle === 'string' ? opts.explicitTitle.trim() : '';
  const forceRefresh = Boolean(opts && opts.forceRefresh);
  const nextTitle = explicitTitle || detectActiveConversationTitleFromDom();
  ccState.lastConvCheckAt = Date.now();

  // Keep SSE stream pinned to the active window/conversation even when the drawer is closed
  syncTelemetryStreamConvTitle(nextTitle);

  const prevTitle = ccState.lastObservedConvTitle || '';
  const changed = nextTitle !== prevTitle;
  if (!prevTitle && nextTitle && !forceRefresh && !explicitTitle) {
    ccState.lastObservedConvTitle = nextTitle;
    return false;
  }

  if (changed) {
    ccState.lastObservedConvTitle = nextTitle;
    if (ccState.isOpen) {
      triggerControlCenterSwitchFeedback('window', nextTitle || '新会话');
      void refreshControlCenterState({ silent: true, fastSwitch: true, convTitle: nextTitle });
    }
    return true;
  }

  if (forceRefresh && ccState.isOpen) {
    void refreshControlCenterState({ silent: true, fastSwitch: true, convTitle: nextTitle });
    return true;
  }
  return false;
}

function scheduleControlCenterConvSync(opts) {
  const fromClick = Boolean(opts && opts.fromClick);
  const explicitTitle = opts && typeof opts.explicitTitle === 'string' ? opts.explicitTitle.trim() : '';

  // Fast leading-edge check: if DOM title already changed (or click gave us the title), switch at 0ms!
  if (explicitTitle || fromClick || (Date.now() - (ccState.lastConvCheckAt || 0)) >= 140) {
    const switched = syncActiveConversationNow({ explicitTitle, forceRefresh: Boolean(opts && opts.forceRefresh) });
    if (switched && !fromClick) return;
  }

  // Non-starving short follow-up checks (NEVER clear an existing timer on DOM mutations!)
  if (!ccState.convSwitchTimer) {
    ccState.convSwitchTimer = window.setTimeout(() => {
      ccState.convSwitchTimer = 0;
      syncActiveConversationNow();
    }, fromClick ? 55 : 140);
  }
  if (fromClick && !ccState.convSwitchFollowupTimer) {
    ccState.convSwitchFollowupTimer = window.setTimeout(() => {
      ccState.convSwitchFollowupTimer = 0;
      syncActiveConversationNow();
    }, 240);
  }
}

function setControlCenterTab(tab, opts) {
  const prevTab = ccState.activeTab;
  const idx = CC_TABS.indexOf(tab);
  const nextTab = idx >= 0 ? tab : 'overview';
  ccState.activeTab = nextTab;
  const tabIdx = Math.max(0, CC_TABS.indexOf(nextTab));

  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer) return;
  drawer.style.setProperty('--agy-cc-tab-idx', String(tabIdx));
  const tabBar = drawer.querySelector('.agy-cc-tabs');
  if (tabBar) tabBar.style.setProperty('--agy-cc-tab-idx', String(tabIdx));
  const track = drawer.querySelector('.agy-cc-track');
  if (track) track.style.setProperty('--agy-cc-tab-idx', String(tabIdx));

  const targetPanel = drawer.querySelector('[data-cc-panel="' + nextTab + '"]');
  if (targetPanel && (!ccState.lastPanelHtml[nextTab] || targetPanel.childElementCount === 0)) {
    renderSingleControlCenterPanel(nextTab, getControlCenterViewModel());
  }

  const btns = drawer.querySelectorAll('.agy-cc-tab-btn');
  for (let i = 0; i < btns.length; i++) {
    btns[i].classList.toggle('active', btns[i].dataset.ccTab === nextTab);
  }
  const panels = drawer.querySelectorAll('.agy-cc-tab-panel');
  for (let i = 0; i < panels.length; i++) {
    const isAct = panels[i].dataset.ccPanel === nextTab;
    panels[i].classList.toggle('active', isAct);
    panels[i].inert = !isAct;
    panels[i].setAttribute('aria-hidden', isAct ? 'false' : 'true');
  }
  syncSavingsTickerVisibility();

  const silent = Boolean(opts && opts.silent);
  const forceFeedback = Boolean(opts && opts.forceFeedback);
  if (!silent && (nextTab !== prevTab || forceFeedback)) {
    triggerControlCenterSwitchFeedback('tab');
  } else {
    const pill = drawer.querySelector('.agy-cc-view-pill');
    if (pill && !pill.classList.contains('is-switched')) {
      const meta = CC_TAB_LABELS[nextTab] || CC_TAB_LABELS.overview;
      if (pill.textContent !== meta.rest) pill.textContent = meta.rest;
    }
  }
}

function formatToolboxCtxSummaryHtml(vm) {
  const threshold = Number(vm.longConvThreshold || (vm.toolbox && vm.toolbox.longConvThreshold) || 100000);
  return (
    '本轮窗口：<strong>' + escHtml(fmtCompact(vm.ctxTokens)) + '</strong>' +
    (vm.cumulativeTokens > vm.ctxTokens ? (' / 会话累计 ' + escHtml(fmtCompact(vm.cumulativeTokens))) : '') +
    ' · 提醒阈值 <strong>' + (threshold / 1000) + 'k</strong> · ' +
    (vm.longConvWarning ? '<span style="color:#d97706;font-weight:700;">建议减肥交接</span>' : '状态良好')
  );
}

function syncDietBannerOnly() {
  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer) return;
  const vm = getControlCenterViewModel();
  const banner = drawer.querySelector('.agy-cc-diet-banner');
  if (banner) {
    if (vm.longConvWarning) {
      banner.classList.add('visible');
      const txt = banner.querySelector('.agy-cc-diet-text');
      if (txt) {
        txt.textContent =
          '本轮窗口上下文已达 ' + fmtCompact(vm.ctxTokens) +
          '（阈值 ' + fmtCompact(vm.longConvThreshold) + '）' +
          (vm.cumulativeTokens > vm.ctxTokens ? (' · 会话累计 ' + fmtCompact(vm.cumulativeTokens)) : '') +
          '，建议生成交接摘要后新开会话。';
      }
    } else {
      banner.classList.remove('visible');
    }
  }
  const ctxSummaryEl = drawer.querySelector('#agy-cc-toolbox-ctx-summary');
  if (ctxSummaryEl) {
    ctxSummaryEl.innerHTML = formatToolboxCtxSummaryHtml(vm);
  }
}

const OFFICIAL_SYNC_DISMISS_KEY = 'agy-official-sync-dismissed:v1';

function isMacHostPlatform() {
  const updPlat = window.__agyUpdateState && window.__agyUpdateState.platform;
  if (updPlat) return updPlat === 'darwin';
  const navPlat = (typeof navigator !== 'undefined' && (navigator.platform || navigator.userAgent)) || '';
  return /Mac/i.test(String(navPlat));
}

function readOfficialSyncDismissSig() {
  try { return localStorage.getItem(OFFICIAL_SYNC_DISMISS_KEY) || ''; } catch (_) { return ''; }
}

function writeOfficialSyncDismissSig(sig) {
  try { localStorage.setItem(OFFICIAL_SYNC_DISMISS_KEY, String(sig || '')); } catch (_) {}
}

function computeOfficialSyncModel(srv, mcpServers, rules, plugins, skills, diagnostics) {
  const isMac = isMacHostPlatform();
  const emptyPending = {
    plugins: [],
    pluginBins: [],
    builtinPluginEnables: [],
    skills: [],
    skillBackfills: [],
    globalSkills: [],
    rules: [],
    workflows: [],
    rootRules: [],
    mcpServers: [],
    hooksAdded: 0,
    projects: [],
    sidecars: []
  };
  if (!isMac) {
    return {
      supported: false,
      isMacSandbox: false,
      nativeApi: false,
      pending: emptyPending,
      pendingItems: { mcpServers: [], rules: [], plugins: [], skills: [] },
      totalPending: 0,
      signature: '0::'
    };
  }
  const protectedPlugins = new Set(['gemini-pulse', 'theme-canvas']);
  const backend = srv && srv.officialSync && typeof srv.officialSync === 'object' ? srv.officialSync : null;

  // Build item lists from scanned controls (also needed for v1.4.1 fallback migration)
  const hasSandboxItem = Boolean(
    (plugins || []).some((p) => p && p.scope === 'sandbox') ||
    (mcpServers || []).some((m) => m && m.scope === 'sandbox') ||
    (rules || []).some((r) => r && r.scope === 'sandbox') ||
    (skills || []).some((s) => s && s.scope === 'sandbox') ||
    (diagnostics && Array.isArray(diagnostics.scannedPaths) && diagnostics.scannedPaths.some((p) => String(p || '').includes('Antigravity Community Preview')))
  );
  const isMacSandbox = Boolean((backend && backend.isMacSandbox) || (isMac && hasSandboxItem));

  const sandboxMcpNames = new Set((mcpServers || []).filter((m) => m && m.scope === 'sandbox').map((m) => String(m.name || '')));
  const normRuleBase = (name) => {
    const s = String(name || '');
    return s.endsWith('.disabled') ? s.slice(0, -'.disabled'.length) : s;
  };
  const sandboxRuleNames = new Set((rules || []).filter((r) => r && r.scope === 'sandbox').map((r) => normRuleBase(r.filename || r.name || '')));
  const sandboxPluginIds = new Set((plugins || []).filter((p) => p && p.scope === 'sandbox').map((p) => String(p.dirName || p.id || p.name || '')));
  const sandboxSkillIds = new Set((skills || []).filter((s) => s && s.scope === 'sandbox').map((s) => String(s.dirName || s.name || s.id || '')));

  const isGeminiConfigPath = (rawPath) => {
    const p = String(rawPath || '').replace(/\\/g, '/');
    return !p || p.includes('/.gemini/config/') || p.includes('/.gemini/antigravity/');
  };

  const pendingMcpItems = (mcpServers || []).filter((m) =>
    m && m.scope === 'global' && m.name && !sandboxMcpNames.has(String(m.name)) && isGeminiConfigPath(m.configPath || m.path)
  );
  const pendingRuleItems = (rules || []).filter((r) => {
    if (!r || r.scope !== 'global') return false;
    // Skip disabled official rules in fallback mode so v1.4.1 upsertRule never creates *.disabled.md
    const rawName = String(r.filename || r.name || '');
    const rawPath = String(r.path || r.filePath || r.configPath || '').replace(/\\/g, '/');
    if (r.enabled === false || rawName.endsWith('.disabled') || rawPath.endsWith('.disabled')) return false;
    if (rawPath && !rawPath.includes('/.gemini/config/rules/')) return false;
    const base = normRuleBase(rawName);
    return Boolean(base) && !sandboxRuleNames.has(base);
  });
  const pendingPluginItems = (plugins || []).filter((p) => {
    if (!p || p.scope !== 'global') return false;
    const pid = String(p.dirName || p.id || p.name || '');
    if (!pid || protectedPlugins.has(pid)) return false;
    return !sandboxPluginIds.has(pid);
  });
  const pendingSkillItems = (skills || []).filter((s) => {
    if (!s || s.scope !== 'global' || s.enabled === false) return false;
    const rawPath = String(s.path || s.configPath || '').replace(/\\/g, '/');
    if (rawPath && !rawPath.includes('/.gemini/config/skills/')) return false;
    const sid = String(s.dirName || s.name || '');
    return Boolean(sid) && !sandboxSkillIds.has(sid);
  });

  if (backend && typeof backend.supported === 'boolean') {
    const bp = backend.pending || {};
    const pending = {
      plugins: Array.isArray(bp.plugins) ? bp.plugins : [],
      pluginBins: Array.isArray(bp.pluginBins) ? bp.pluginBins : [],
      builtinPluginEnables: Array.isArray(bp.builtinPluginEnables) ? bp.builtinPluginEnables : [],
      skills: Array.isArray(bp.skills) ? bp.skills : [],
      skillBackfills: Array.isArray(bp.skillBackfills) ? bp.skillBackfills : [],
      globalSkills: Array.isArray(bp.globalSkills) ? bp.globalSkills : [],
      rules: Array.isArray(bp.rules) ? bp.rules : [],
      workflows: Array.isArray(bp.workflows) ? bp.workflows : [],
      rootRules: Array.isArray(bp.rootRules) ? bp.rootRules : [],
      mcpServers: Array.isArray(bp.mcpServers) ? bp.mcpServers : [],
      hooksAdded: Number(bp.hooksAdded || 0),
      projects: Array.isArray(bp.projects) ? bp.projects : [],
      sidecars: Array.isArray(bp.sidecars) ? bp.sidecars : []
    };
    const totalPending = Number(backend.totalPending || 0);
    return {
      supported: Boolean(backend.supported),
      isMacSandbox: Boolean(backend.isMacSandbox || isMacSandbox),
      nativeApi: true,
      pending,
      pendingItems: {
        mcpServers: pendingMcpItems,
        rules: pendingRuleItems,
        plugins: pendingPluginItems,
        skills: pendingSkillItems
      },
      totalPending,
      signature: String(totalPending) + ':' + pending.plugins.join(',') + ':' + pending.mcpServers.join(',') + ':' + pending.sidecars.join(',')
    };
  }

  const pending = {
    plugins: pendingPluginItems.map((p) => String(p.dirName || p.id || p.name)),
    pluginBins: [],
    builtinPluginEnables: [],
    skills: pendingSkillItems.map((s) => String(s.dirName || s.name)),
    skillBackfills: [],
    globalSkills: [],
    rules: pendingRuleItems.map((r) => String(r.filename || r.name)),
    workflows: [],
    rootRules: [],
    mcpServers: pendingMcpItems.map((m) => String(m.name)),
    hooksAdded: 0,
    projects: [],
    sidecars: []
  };
  const totalPending =
    pending.plugins.length +
    pending.skills.length +
    pending.rules.length +
    pending.mcpServers.length;

  return {
    supported: isMacSandbox,
    isMacSandbox,
    nativeApi: false,
    pending,
    pendingItems: {
      mcpServers: pendingMcpItems,
      rules: pendingRuleItems,
      plugins: pendingPluginItems,
      skills: pendingSkillItems
    },
    totalPending,
    signature: String(totalPending) + ':' + pending.plugins.join(',') + ':' + pending.mcpServers.join(',')
  };
}

function buildOfficialSyncAiPrompt(remainingPlugins, bulkSkillsCount) {
  const list = Array.isArray(remainingPlugins) ? remainingPlugins.filter(Boolean) : [];
  const bulkCnt = Number(bulkSkillsCount || 0);
  const focusParts = [];
  if (list.length > 0) focusParts.push('插件目录：' + list.join('、'));
  if (bulkCnt > 0) focusParts.push(bulkCnt + ' 个多文件 Skills');
  const focusLine = focusParts.length > 0
    ? ('（重点同步尚未迁移的 ' + focusParts.join(' 与 ') + '，以及其它新增配置）')
    : '（增量同步原版全部插件、Skills、Rules、MCP、Hooks 与自动化任务 sidecars）';
  return (
    '请帮我把 macOS 原版 Antigravity 的配置无损同步到 Antigravity Community Preview 预览版' + focusLine + '，严格按以下步骤执行：\n' +
    '1. 先用 `python3 -c "import os, pwd; print(pwd.getpwuid(os.getuid()).pw_dir)"` 获取真实用户主目录 `REAL_HOME`（不要直接用 `$HOME`，因为预览版内置终端的 `$HOME` 指向沙盒目录）。\n' +
    '2. 如果 `$REAL_HOME/Projects/antigravity-studio-kit`（或本机已克隆的 `antigravity-studio-kit` 仓库）存在，先 `git pull --ff-only`，然后执行 `python3 install.py --skip-asar --sync-official`（会同步新版后台并自动无损迁移全部目录、附属脚本与自动化任务）。\n' +
    '3. 若本地没有该仓库，直接将 `$REAL_HOME/.gemini/config/` 下缺失的 `plugins/`（跳过并保留预览版自带的 `gemini-pulse` 与 `theme-canvas`）、`skills/`（含附属 `scripts/`、`references/`）、`rules/`、`mcp_config.json`（保留 `0600` 权限）、`hooks.json`、`sidecars/`（含 `sidecar.json` 与同目录辅助脚本）增量合并到 `"$REAL_HOME/Library/Application Support/Antigravity Community Preview/Home/.gemini/config/"`，如有对应 `$REAL_HOME/.gemini/antigravity/plugin_bin/` 命令行二进制也同步到预览版 `antigravitycommunitypreview/plugin_bin/`，并备份后合并 `config.json` 的 `plugins` 启用项；**迁移的全局 `sidecars` 一律在 `config.json` 中保持 `"enabled": false` 且不复制原机 `projectId`，由用户在「自动化任务」中审阅权限后手动开启**。\n' +
    '4. 严禁修改官方 `/Applications/Antigravity.app`，严禁复制任何钥匙串、OAuth 登录凭据、plugin_data 或历史对话数据库；完成后向我汇报同步清单。'
  );
}

function buildOfficialSyncCliCmd() {
  return 'REAL_HOME=$(python3 -c "import os,pwd;print(pwd.getpwuid(os.getuid()).pw_dir)") && cd "$REAL_HOME/Projects/antigravity-studio-kit" && git pull --ff-only && python3 install.py --skip-asar --sync-official';
}

function renderOfficialSyncOverviewNoticeHtml(vm) {
  const sync = vm && vm.officialSync;
  const st = (ccState && ccState.officialSync) || {};
  if (!sync || !sync.supported || !sync.isMacSandbox || sync.totalPending <= 0) return '';
  if (st.dismissed || readOfficialSyncDismissSig() === sync.signature) return '';
  const p = sync.pending || {};
  const parts = [];
  const plugCnt = (p.plugins ? p.plugins.length : 0) + (p.builtinPluginEnables ? p.builtinPluginEnables.length : 0);
  if (plugCnt > 0) parts.push(plugCnt + ' 个插件');
  const skCnt = (p.skills ? p.skills.length : 0) + (p.skillBackfills ? p.skillBackfills.length : 0) + (p.globalSkills ? p.globalSkills.length : 0);
  if (skCnt > 0) parts.push(skCnt + ' 个 Skills');
  const rlCnt = (p.rules ? p.rules.length : 0) + (p.rootRules ? p.rootRules.length : 0) + (p.workflows ? p.workflows.length : 0);
  if (rlCnt > 0) parts.push(rlCnt + ' 条 Rules');
  if (p.mcpServers && p.mcpServers.length) parts.push(p.mcpServers.length + ' 个 MCP');
  if (p.hooksAdded > 0) parts.push(p.hooksAdded + ' 条 Hooks');
  if (p.sidecars && p.sidecars.length) parts.push(p.sidecars.length + ' 个自动化');
  const detailText = parts.length ? parts.join(' · ') : (sync.totalPending + ' 项配置');
  return (
    '<div class="agy-cc-sync-banner" id="agy-cc-official-sync-banner">' +
      '<span>macOS 预览版已检测到原版 Antigravity 有 <strong>' + escHtml(detailText) + '</strong> 尚未同步（本地代码项目直接打开目录即可互通）。</span>' +
      '<div style="display:flex;align-items:center;gap:6px;">' +
        '<button type="button" class="agy-cc-btn primary" data-cc-act="jump-official-sync">一键无损同步</button>' +
        '<button type="button" class="agy-cc-btn" data-cc-act="dismiss-official-sync" title="暂不提醒">忽略</button>' +
      '</div>' +
    '</div>'
  );
}

function renderOfficialSyncCardHtml(vm, placement) {
  const sync = vm && vm.officialSync;
  const st = (ccState && ccState.officialSync) || {};
  if (!sync || !sync.isMacSandbox) return '';
  const hasPending = sync.supported && sync.totalPending > 0;
  const hasFeedback = Boolean(st.summary || st.error || st.fallbackPrompt);
  if (placement === 'controls' && !hasPending && !hasFeedback) return '';

  const p = sync.pending || {};
  const chips = [];
  const plugCnt = (p.plugins ? p.plugins.length : 0) + (p.builtinPluginEnables ? p.builtinPluginEnables.length : 0);
  if (plugCnt > 0) chips.push('<span class="agy-cc-badge fair">插件 ×' + plugCnt + '</span>');
  const skillCnt = (p.skills ? p.skills.length : 0) + (p.globalSkills ? p.globalSkills.length : 0);
  if (skillCnt > 0) chips.push('<span class="agy-cc-badge fair">Skills ×' + skillCnt + '</span>');
  if (p.skillBackfills && p.skillBackfills.length) chips.push('<span class="agy-cc-badge fair">Skill 附属资产补齐 ×' + p.skillBackfills.length + '</span>');
  const ruleCnt = (p.rules ? p.rules.length : 0) + (p.rootRules ? p.rootRules.length : 0) + (p.workflows ? p.workflows.length : 0);
  if (ruleCnt > 0) chips.push('<span class="agy-cc-badge fair">Rules ×' + ruleCnt + '</span>');
  if (p.mcpServers && p.mcpServers.length) chips.push('<span class="agy-cc-badge fair">MCP ×' + p.mcpServers.length + '</span>');
  if (p.hooksAdded > 0) chips.push('<span class="agy-cc-badge fair">Hooks ×' + p.hooksAdded + '</span>');
  if (p.sidecars && p.sidecars.length) chips.push('<span class="agy-cc-badge trail">✦ 自动化任务 ×' + p.sidecars.length + '</span>');
  if (p.projects && p.projects.length) chips.push('<span class="agy-cc-badge fair">项目配置 ×' + p.projects.length + '</span>');

  const statusBadge = hasPending
    ? '<span class="agy-cc-badge fair">待同步 ' + sync.totalPending + ' 项</span>'
    : '<span class="agy-cc-badge good">已与原版同步</span>';

  const titlePrefix = placement === 'toolbox' ? '6. ' : '';
  const summaryHtml = st.summary
    ? '<div class="agy-cc-sync-result' + (st.tone === 'warn' ? ' warn' : '') + '">' + escHtml(st.summary) + '</div>'
    : '';
  const errorHtml = st.error
    ? '<div class="agy-cc-sync-result warn">' + escHtml(st.error) + '</div>'
    : '';
  const fallbackBoxHtml = st.fallbackPrompt
    ? '<div id="agy-cc-official-sync-fallback" style="margin-top:8px;">' +
        '<pre class="agy-cc-diff-box">' + escHtml(st.fallbackPrompt) + '</pre>' +
        '<div class="agy-cc-sync-actions">' +
          '<button type="button" class="agy-cc-btn primary" data-cc-act="sync-official-copy-ai">' + (st.promptCopied ? '✓ 已复制 AI 同步指令（发给 AI 即可）' : '复制 AI 一键同步指令') + '</button>' +
          '<button type="button" class="agy-cc-btn" data-cc-act="sync-official-copy-cli">复制终端命令</button>' +
        '</div>' +
      '</div>'
    : '';

  return (
    '<div class="agy-cc-card agy-cc-sync-card" id="agy-cc-official-sync-card-' + escHtml(placement || 'controls') + '">' +
      '<div class="agy-cc-card-head">' +
        '<span class="agy-cc-card-title">' + titlePrefix + 'macOS 预览版 · 一键同步原版 Antigravity 配置</span>' +
        statusBadge +
      '</div>' +
      '<div class="agy-cc-kpi-meta">' +
        'macOS 预览版为保护官方签名采用独立沙盒目录；硬盘上的代码项目本身完全互通（直接打开文件夹即可）。此处仅增量合并原版 <code>~/.gemini/config/</code> 下的插件、Skills、Rules、MCP、Hooks 与自动化任务（<code>sidecars/</code>）。<strong>自动化任务默认保持禁用且不复制原机 <code>projectId</code></strong>，请同步后在「自动化任务」审阅权限再开启；<strong>绝不复制钥匙串或账号凭据</strong>。' +
      '</div>' +
      (chips.length ? '<div class="agy-cc-sync-chips">' + chips.join('') + '</div>' : '') +
      '<div class="agy-cc-sync-actions">' +
        '<button type="button" class="agy-cc-btn primary" data-cc-act="sync-official-apply" ' + (st.running || (!hasPending && !st.error) ? 'disabled' : '') + '>' +
          (st.running ? '正在无损同步…' : (hasPending ? ('一键无损同步（' + sync.totalPending + ' 项）') : '已是最新，无需同步')) +
        '</button>' +
        '<button type="button" class="agy-cc-btn" data-cc-act="sync-official-copy-ai">复制 AI 同步指令</button>' +
        '<button type="button" class="agy-cc-btn" data-cc-act="sync-official-recheck">重新检测</button>' +
      '</div>' +
      summaryHtml +
      errorHtml +
      fallbackBoxHtml +
    '</div>'
  );
}

function maybeAutoSyncOfficialToPreview() {
  if (!isMacHostPlatform()) return Promise.resolve(false);
  if (!ccState.officialSync) {
    ccState.officialSync = { running: false, summary: '', tone: 'good', error: '', fallbackPrompt: '', cliCmd: '', remainingPlugins: [], promptCopied: false, dismissed: false, autoAttemptedSig: '' };
  }
  const st = ccState.officialSync;
  if (st.running || st.dismissed) return Promise.resolve(false);
  const vm = typeof getControlCenterViewModel === 'function' ? getControlCenterViewModel() : null;
  const sync = vm && vm.officialSync;
  if (!sync || !sync.supported || !sync.isMacSandbox || !(sync.totalPending > 0)) return Promise.resolve(false);
  if (st.autoAttemptedSig === sync.signature) return Promise.resolve(false);
  st.autoAttemptedSig = sync.signature;
  return executeOfficialSyncToPreview(vm, { auto: true }).then(() => true, () => false);
}

async function executeOfficialSyncToPreview(vm, runOpts) {
  const isAuto = Boolean(runOpts && runOpts.auto);
  if (!ccState.officialSync) {
    ccState.officialSync = { running: false, summary: '', tone: 'good', error: '', fallbackPrompt: '', cliCmd: '', remainingPlugins: [], promptCopied: false, dismissed: false, autoAttemptedSig: '' };
  }
  const st = ccState.officialSync;
  if (st.running) return;
  st.running = true;
  if (!isAuto) {
    st.error = '';
    st.summary = '';
    st.tone = 'good';
    st.fallbackPrompt = '';
    st.remainingPlugins = [];
    st.promptCopied = false;
  }
  renderControlCenter();

  try {
    // Path A: Try native v1.4.2+ lossless full-directory backend endpoint first
    const nativeRes = await ccFetchJson('/api/control-center/sync-official/apply', {
      method: 'POST',
      body: { dryRun: false }
    });
    if (nativeRes.ok && nativeRes.data && nativeRes.data.supported) {
      const s = nativeRes.data.synced || {};
      const parts = [];
      const plugCnt = (s.plugins ? s.plugins.length : 0) + (s.builtinPluginEnables ? s.builtinPluginEnables.length : 0);
      if (plugCnt > 0) parts.push(plugCnt + ' 个插件');
      if (s.pluginBins && s.pluginBins.length) parts.push(s.pluginBins.length + ' 个插件 CLI');
      const skCnt = (s.skills ? s.skills.length : 0) + (s.globalSkills ? s.globalSkills.length : 0);
      if (skCnt > 0) parts.push(skCnt + ' 个 Skills');
      if (s.skillBackfills && s.skillBackfills.length) parts.push(s.skillBackfills.length + ' 组 Skill 附属脚本');
      const rlCnt = (s.rules ? s.rules.length : 0) + (s.rootRules ? s.rootRules.length : 0) + (s.workflows ? s.workflows.length : 0);
      if (rlCnt > 0) parts.push(rlCnt + ' 条 Rules');
      if (s.mcpServers && s.mcpServers.length) parts.push(s.mcpServers.length + ' 个 MCP');
      if (s.hooksAdded > 0) parts.push(s.hooksAdded + ' 条 Hooks');
      if (s.sidecars && s.sidecars.length) parts.push(s.sidecars.length + ' 个自动化（已默认禁用待审阅）');
      if (s.projects && s.projects.length) parts.push(s.projects.length + ' 项项目配置');
      const total = Number(nativeRes.data.totalSynced || 0);
      st.summary = total > 0
        ? ((isAuto ? '✓ 已自动无损同步原版配置（' : '✓ 已无损同步原版配置（') + (parts.join('、') || (total + ' 项')) + '）！新同步的插件建议 Cmd+Q 重开生效。')
        : '✓ 预览版配置已与原版同步，无需重复迁移。';
      st.tone = 'good';
      if (Array.isArray(nativeRes.data.errors) && nativeRes.data.errors.length > 0) {
        st.error = '部分条目同步出现提示：' + nativeRes.data.errors.slice(0, 3).join('；');
      }
      st.running = false;
      await refreshControlCenterState({ silent: true });
      renderControlCenter();
      if (total > 0 || !isAuto) {
        showControlCenterToast(total > 0 ? ((isAuto ? '已自动同步 ' : '已无损同步 ') + total + ' 项原版配置') : '已是最新配置');
      }
      if (total > 0 && !isAuto && window.__AGY_HAKIMI__ && typeof window.__AGY_HAKIMI__.celebrate === 'function') {
        window.__AGY_HAKIMI__.celebrate('spin', '原版配置已无损同步！');
      }
      return;
    }

    // Path B: Seamless fallback for pure in-app hot-update users running v1.4.1 sidecar
    const sync = (vm && vm.officialSync) || { pending: {}, pendingItems: {} };
    const items = sync.pendingItems || {};
    const migrated = { mcp: 0, rules: 0, skills: 0 };
    const errs = [];
    const MAX_DIRECT_SKILLS = 15;
    let bulkSkillsDeferred = 0;

    if (ccState.sidecarV14Ready) {
      // 1) Losslessly migrate MCP servers via existing v1.4.1 CRUD routes
      for (const m of (items.mcpServers || [])) {
        const det = await ccFetchJson('/api/control-center/mcp/detail', {
          method: 'POST',
          body: { scope: 'global', serverName: m.name, configPath: m.configPath || null, workspaceDir: vm.workspacePath }
        });
        if (det.ok && det.data && det.data.rawConfig) {
          const up = await ccFetchJson('/api/control-center/mcp/upsert', {
            method: 'POST',
            body: { mode: 'create', scope: 'sandbox', serverName: m.name, config: det.data.rawConfig, replaceRaw: true, workspaceDir: vm.workspacePath }
          });
          if (up.ok) migrated.mcp += 1;
          else errs.push('MCP ' + m.name + ': ' + (up.error || '写入失败'));
        }
      }
      // 2) Losslessly migrate enabled Rules via existing v1.4.1 CRUD routes (never copy .disabled as *.disabled.md)
      for (const r of (items.rules || [])) {
        if (r.enabled === false) continue;
        const det = await ccFetchJson('/api/control-center/rule/detail', {
          method: 'POST',
          body: { ruleId: r.ruleId || r.id || '', scope: 'global', configPath: r.configPath || null, path: r.path || r.filePath || null, workspaceDir: vm.workspacePath }
        });
        const rawFname = String((det.data && (det.data.filename || det.data.name)) || r.filename || r.name || '');
        if (!det.ok || !det.data || !rawFname || rawFname.endsWith('.disabled') || det.data.enabled === false) continue;
        const up = await ccFetchJson('/api/control-center/rule/upsert', {
          method: 'POST',
          body: { mode: 'create', scope: 'sandbox', filename: rawFname, content: det.data.content ?? '', workspaceDir: vm.workspacePath }
        });
        if (up.ok) migrated.rules += 1;
        else errs.push('Rule ' + rawFname + ': ' + (up.error || '写入失败'));
      }
      // 3) Smart Skill handling: direct upsert for <=15 skills, fast bulk directory handoff for >15 skills
      const skillList = items.skills || [];
      if (skillList.length > MAX_DIRECT_SKILLS) {
        bulkSkillsDeferred = skillList.length;
      } else {
        for (const sk of skillList) {
          const det = await ccFetchJson('/api/control-center/skill/detail', {
            method: 'POST',
            body: { id: sk.id || sk.dirName || '', scope: 'global', configPath: sk.configPath || null, path: sk.path || null, workspaceDir: vm.workspacePath }
          });
          const dname = (det.data && det.data.dirName) || sk.dirName || sk.name || '';
          if (det.ok && det.data && dname) {
            const up = await ccFetchJson('/api/control-center/skill/upsert', {
              method: 'POST',
              body: {
                mode: 'create',
                scope: 'sandbox',
                dirName: dname,
                name: det.data.name || dname,
                description: det.data.description || '',
                content: det.data.content ?? '',
                workspaceDir: vm.workspacePath
              }
            });
            if (up.ok) migrated.skills += 1;
            else errs.push('Skill ' + dname + ': ' + (up.error || '写入失败'));
          }
        }
      }
    }

    const remPlugins = Array.isArray(sync.pending && sync.pending.plugins) ? sync.pending.plugins : [];
    const directParts = [];
    if (migrated.mcp > 0) directParts.push(migrated.mcp + ' 个 MCP');
    if (migrated.rules > 0) directParts.push(migrated.rules + ' 条 Rules');
    if (migrated.skills > 0) directParts.push(migrated.skills + ' 个 Skills');
    const directTotal = migrated.mcp + migrated.rules + migrated.skills;

    if (remPlugins.length > 0 || bulkSkillsDeferred > 0 || (!ccState.sidecarV14Ready && sync.totalPending > 0)) {
      st.remainingPlugins = remPlugins;
      st.fallbackPrompt = buildOfficialSyncAiPrompt(remPlugins, bulkSkillsDeferred);
      st.cliCmd = buildOfficialSyncCliCmd();
      st.tone = directTotal > 0 ? 'good' : 'warn';
      const remParts = [];
      if (remPlugins.length > 0) remParts.push(remPlugins.length + ' 个完整插件目录（' + remPlugins.join('、') + '）');
      if (bulkSkillsDeferred > 0) remParts.push(bulkSkillsDeferred + ' 个 Skills 文件夹（含附属 scripts/references）');
      st.summary =
        (directTotal > 0 ? ('✓ 已直接无损同步 ' + directParts.join('、') + '！') : '') +
        (remParts.length > 0
          ? ('另有 ' + remParts.join(' 与 ') + '，点下方「复制 AI 一键同步指令」直接发给 AI 即可 10 秒全目录无损补齐并升级后台。')
          : '当前后台为旧版热更新状态，点下方「复制 AI 一键同步指令」发给 AI 即可一键补齐全部插件与配置。');
    } else if (directTotal > 0) {
      st.tone = 'good';
      st.summary =
        '✓ 已在界面内直接无损同步原版配置（' + directParts.join('、') + '）！按 Cmd+R 刷新即可生效。' +
        (migrated.skills > 0 ? '（如部分 Skill 含 scripts/ 或 references/ 附属目录，点上方「复制 AI 同步指令」可一并补齐。）' : '');
    } else {
      st.tone = 'good';
      st.summary = '✓ 预览版配置已与原版同步。如需同步 Hooks 或自定义多文件插件，可点上方「复制 AI 同步指令」。';
    }
    if (errs.length > 0) {
      st.error = '部分条目未能直接写入：' + errs.slice(0, 3).join('；');
    }
    st.running = false;
    await refreshControlCenterState({ silent: true });
    renderControlCenter();
    showControlCenterToast(directTotal > 0 ? ('已同步 ' + directParts.join('、')) : ((remPlugins.length || bulkSkillsDeferred) ? '已生成一键全量同步指令' : '检测完成'));
  } catch (err) {
    st.running = false;
    st.error = '同步异常：' + String((err && err.message) || err);
    st.fallbackPrompt = buildOfficialSyncAiPrompt([], 0);
    st.cliCmd = buildOfficialSyncCliCmd();
    renderControlCenter();
  }
}

function renderOverviewHtml(vm) {
  const vs = vm.viewState || resolvePanelViewState({ sidecarV14Ready: ccState.sidecarV14Ready, auditData: {}, billingLockData: {} });
  const isLive = vs.mode === 'live';
  const isInitLoading = vs.mode === 'loading';
  const r = 34;
  const circ = 2 * Math.PI * r;
  const dashOffset = isLive ? (circ * (1 - vm.healthScore / 100)) : (circ * 0.72);
  const ringStroke = isLive ? vm.grade.color : (isInitLoading ? 'rgba(59, 130, 246, 0.45)' : 'rgba(245, 158, 11, 0.50)');
  const ringColor = isLive ? vm.grade.color : (isInitLoading ? '#3b82f6' : '#f59e0b');
  const ringLabel = isLive ? vm.grade.label : (isInitLoading ? '连接中' : '待激活');
  const scoreBadgeCls = vs.scoreTone === 'ok' ? 'good' : vs.scoreTone;

  const tb = vm.tokenBreakdown || {};
  const freshVal = Number(tb.fresh || 0);
  const cachedVal = Number(tb.cached ?? tb.cache ?? 0);
  const thinkingVal = Number(tb.thinking || 0);
  const outputVal = Number(tb.output || 0);
  const cacheRateVal = Math.round(Number(tb.cacheHitRate ?? tb.cacheHitPct ?? 0));
  const totalTb = Math.max(1, freshVal + cachedVal + thinkingVal + outputVal);
  const segFreshPct = (freshVal / totalTb) * 100;
  const segCachePct = (cachedVal / totalTb) * 100;
  const segThinkPct = (thinkingVal / totalTb) * 100;
  const segOutPct = (outputVal / totalTb) * 100;

  const ap = vm.activePool || {};
  const rem5h = Number.isFinite(ap.window5h?.remainingPct) ? Math.max(0, Math.min(100, Math.round(ap.window5h.remainingPct))) : null;
  const rst5h = ap.window5h ? fmtResetShort(ap.window5h.resetInSec) : '';
  const remWk = Number.isFinite(ap.windowWeekly?.remainingPct) ? Math.max(0, Math.min(100, Math.round(ap.windowWeekly.remainingPct))) : null;
  const rstWk = ap.windowWeekly ? fmtResetShort(ap.windowWeekly.resetInSec) : '';

  const quotaColor = (pct) => {
    if (pct === null) return 'linear-gradient(90deg, rgba(148,163,184,0.22), rgba(192,132,252,0.28))';
    if (pct <= 15) return 'linear-gradient(90deg, #4c0b1a 0%, #991b1b 45%, #ef4444 82%, #fda4af 100%)';
    if (pct <= 35) return 'linear-gradient(90deg, #78350f 0%, #d97706 48%, #f59e0b 84%, #fde68a 100%)';
    return 'linear-gradient(90deg, #4c0b1a 0%, #881337 26%, #e11d48 54%, #9333ea 78%, #38bdf8 95%, #e0f2fe 100%)';
  };

  let findingsHtml = '';
  if (!isLive) {
    findingsHtml =
      '<div class="agy-cc-notice-card" style="border-radius:10px;border:1px solid rgba(245,158,11,0.34);margin-bottom:0;">' +
        '<span>⚠ ' + escHtml(vs.rulesSummary) + '</span>' +
      '</div>';
  } else if (!vm.findings || vm.findings.length === 0) {
    findingsHtml =
      '<div class="agy-cc-ok-banner">' +
        '<span style="font-size:16px">✓</span>' +
        '<span>' + escHtml(vs.rulesSummary) + '</span>' +
      '</div>';
  } else {
    findingsHtml = '<div class="agy-cc-finding-list">' + vm.findings.map((f, idx) => {
      const sev = fmtSeverityZh(f.severity);
      const waste = Number(f.wastedTokens ?? f.wasteTokens ?? f.tokens ?? 0);
      const ruleId = String(f.ruleId || f.id || ('rule_' + idx));
      const fallbackFixLabel = ruleId === 'WASTE_CACHE_BUST'
        ? '复制排障指令交给 AI'
        : (ruleId === 'WASTE_AGENT_LOOP' ? '生成避坑交接摘要' : '一键修复');
      const fixLabel = f.fixLabel || (f.fixAction && f.fixAction.label) || fallbackFixLabel;
      const desc = f.message || f.description || f.detail || f.reason || '检测到潜在常驻或上下文冗余开销。';
      const sug = f.suggestion ? (' · 建议：' + f.suggestion) : '';
      const hasFix = Boolean(f.fixAction || /CACHE_BUST|AGENT_LOOP|MCP|RULE|BG|DIRTY|OVERTHINK/i.test(ruleId));
      const showCacheBustPreview = Boolean(
        ruleId === 'WASTE_CACHE_BUST' &&
        ccState.cacheBustPromptPreview &&
        ccState.cacheBustPromptPreview.visible &&
        ccState.cacheBustPromptPreview.text
      );
      const isLoopHandoffLoading = Boolean(
        ruleId === 'WASTE_AGENT_LOOP' &&
        ccState.loopHandoffPreview &&
        ccState.loopHandoffPreview.loading
      );
      const showLoopHandoffPreview = Boolean(
        ruleId === 'WASTE_AGENT_LOOP' &&
        ccState.loopHandoffPreview &&
        ccState.loopHandoffPreview.visible &&
        ccState.loopHandoffPreview.text
      );
      const gr = vm.guardrails || {};
      let appliedBadge = '';
      let appliedBtnText = '';
      if (ruleId === 'WASTE_DIRTY_CTX' && gr.antigravityIgnoreExists) {
        appliedBadge = '已落盘 .antigravityignore · 后续已拦截';
        appliedBtnText = '已生效 ✓（更新规则）';
      } else if (ruleId === 'WASTE_OVERTHINK' && (gr.autoEcoThinking || vm.toolbox.autoEcoThinking)) {
        appliedBadge = '自动省流联动已开启 · 下轮短句生效';
        appliedBtnText = '已开启 ✓';
      } else if (ruleId === 'WASTE_BG_AUTOMATION' && gr.creditsLocked && !vm.toolbox.creditsRisk) {
        appliedBadge = '付费额度兜底已锁定';
        appliedBtnText = '已锁定 ✓';
      }
      const isAppliedLocked = Boolean(appliedBtnText && ruleId !== 'WASTE_DIRTY_CTX');
      return (
        '<div class="agy-cc-finding-item">' +
          '<div class="agy-cc-finding-info">' +
            '<div class="agy-cc-finding-top">' +
              '<span class="agy-cc-badge ' + (appliedBadge ? 'good' : sev.cls) + '">' + escHtml(appliedBadge ? '已防护' : sev.label) + '</span>' +
              '<span class="agy-cc-finding-title">' + escHtml(f.title || f.name || ruleId) + '</span>' +
              (waste > 0 ? '<span class="agy-cc-badge danger">历史累计 ~' + escHtml(fmtCompact(waste)) + ' tok</span>' : '') +
            '</div>' +
            '<div class="agy-cc-finding-desc">' + escHtml(desc + sug) + '</div>' +
            (appliedBadge
              ? '<div style="margin-top:5px;"><span class="agy-cc-badge good">✓ ' + escHtml(appliedBadge) + '</span> <span class="agy-cc-kpi-meta">（历史账本保留供复盘）</span></div>'
              : '') +
          '</div>' +
          (hasFix
            ? '<div class="agy-cc-finding-actions"><button type="button" class="agy-cc-btn ' + (appliedBadge ? '' : 'primary') + '" data-cc-act="fix-finding" data-finding-idx="' + idx + '"' + ((isAppliedLocked || isLoopHandoffLoading) ? ' disabled' : '') + '>' + escHtml(isLoopHandoffLoading ? '生成中…' : (appliedBtnText || fixLabel)) + '</button></div>'
            : '') +
          (showCacheBustPreview
            ? '<div id="agy-cc-cache-bust-preview" style="margin-top:4px;">' +
                '<pre class="agy-cc-diff-box">' + escHtml(ccState.cacheBustPromptPreview.text) + '</pre>' +
                '<div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11.5px;color:' + (ccState.cacheBustPromptPreview.copied ? '#059669' : '#d97706') + ';">' +
                  '<span>' + (ccState.cacheBustPromptPreview.copied ? '✓ 已复制到剪贴板，直接粘贴发给 AI 即可开始只读排查。' : '已生成排障指令，请点击右侧按钮或手动全选复制。') + '</span>' +
                  '<div style="display:flex;gap:6px;">' +
                    '<button type="button" class="agy-cc-btn" data-cc-act="copy-cache-bust-prompt">再次复制</button>' +
                    '<button type="button" class="agy-cc-btn" data-cc-act="close-cache-bust-prompt">收起</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            : '') +
          (showLoopHandoffPreview
            ? '<div id="agy-cc-loop-handoff-preview" style="margin-top:4px;">' +
                '<pre class="agy-cc-diff-box">' + escHtml(ccState.loopHandoffPreview.text) + '</pre>' +
                '<div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11.5px;color:' + (ccState.loopHandoffPreview.copied ? '#059669' : '#d97706') + ';">' +
                  '<span>' + (ccState.loopHandoffPreview.copied ? '✓ 已复制到剪贴板，点顶部「+ 新建对话」粘贴即可跳出死循环。' : '已生成避坑交接摘要，请点击右侧按钮或手动全选复制。') + '</span>' +
                  '<div style="display:flex;gap:6px;">' +
                    '<button type="button" class="agy-cc-btn" data-cc-act="copy-loop-handoff-preview">再次复制</button>' +
                    '<button type="button" class="agy-cc-btn" data-cc-act="close-loop-handoff-preview">收起</button>' +
                  '</div>' +
                '</div>' +
              '</div>'
            : '') +
        '</div>'
      );
    }).join('') + '</div>';
  }

  return (
    (ccState.offlineNotice ? '<div class="agy-cc-card agy-cc-notice-card">' + escHtml(ccState.offlineNotice) + '</div>' : '') +
    (typeof renderOfficialSyncOverviewNoticeHtml === 'function' ? renderOfficialSyncOverviewNoticeHtml(vm) : '') +
    '<div class="agy-cc-card agy-cc-health-card">' +
      '<div class="agy-cc-ring-wrap">' +
        '<svg class="agy-cc-ring-svg" viewBox="0 0 88 88">' +
          '<defs><linearGradient id="agy-cc-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#e11d48"/>' +
            '<stop offset="48%" stop-color="#9333ea"/>' +
            '<stop offset="86%" stop-color="#38bdf8"/>' +
            '<stop offset="100%" stop-color="#e0f2fe"/>' +
          '</linearGradient></defs>' +
          '<circle class="agy-cc-ring-bg" cx="44" cy="44" r="' + r + '"/>' +
          '<circle class="agy-cc-ring-fg" cx="44" cy="44" r="' + r + '" stroke="' + (isLive && vm.healthScore >= 60 ? 'url(#agy-cc-ring-grad)' : ringStroke) + '" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dashOffset.toFixed(1) + '"/>' +
        '</svg>' +
        '<div class="agy-cc-ring-center">' +
          '<span class="agy-cc-ring-score" style="color:' + ringColor + '">' + escHtml(vs.scoreText) + '</span>' +
          '<span class="agy-cc-ring-label" style="color:' + ringColor + '">' + escHtml(ringLabel) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="agy-cc-health-info">' +
        '<div class="agy-cc-card-title">Token 健康度评分</div>' +
        '<div style="margin:5px 0;"><span class="agy-cc-badge ' + scoreBadgeCls + '">' + escHtml(vs.scoreBadge) + '</span></div>' +
        '<div class="agy-cc-kpi-meta">综合评估常驻工具税、缓存命中与付费兜底风险</div>' +
      '</div>' +
    '</div>' +
    '<div class="agy-cc-kpi-grid">' +
      '<div class="agy-cc-card agy-cc-kpi-card">' +
        '<div class="agy-cc-card-title">今日已省 Token</div>' +
        '<div class="agy-cc-kpi-num">' + escHtml(fmtCompact(vm.todaySavedTokens)) + '</div>' +
        '<div class="agy-cc-kpi-meta">精确累计：' + vm.todaySavedTokens.toLocaleString('zh-CN') + ' Tokens' + (vm.perTurnSavedTokens > 0 ? (' · 每轮省 ~' + escHtml(fmtCompact(vm.perTurnSavedTokens))) : '') + '</div>' +
      '</div>' +
      '<div class="agy-cc-card agy-cc-kpi-card">' +
        '<div class="agy-cc-card-title">常驻工具开销</div>' +
        '<div class="agy-cc-kpi-num">' + escHtml(fmtCompact(vm.residentToolsTokens)) + ' <small style="font-size:11.5px;font-weight:500;">/轮</small></div>' +
        '<div class="agy-cc-kpi-meta">MCP 工具 · Rules · 插件注入</div>' +
      '</div>' +
    '</div>' +

    '<div class="agy-cc-card">' +
      '<div class="agy-cc-card-head">' +
        '<span class="agy-cc-card-title">实时配额余量</span>' +
        '<span class="agy-cc-badge ' + (vm.isOfficialQuota ? 'good' : 'warn') + '">' + (vm.isOfficialQuota ? '官方实时配额' : '本地估算降级') + '</span>' +
      '</div>' +
      '<div class="agy-cc-quota-grid">' +
        '<div class="agy-cc-quota-row">' +
          '<div class="agy-cc-quota-top"><span>5 小时配额余量</span><span><strong>' + (rem5h !== null ? (rem5h + '%') : '--%') + '</strong>' + (rst5h ? ' <small style="opacity:0.7">(' + escHtml(rst5h) + ')</small>' : '') + '</span></div>' +
          '<div class="agy-cc-bar-track">' + (rem5h !== null ? ('<div class="agy-cc-bar-fill" style="background:' + quotaColor(rem5h) + ';transform:scaleX(' + (rem5h / 100).toFixed(3) + ')"></div>') : '<div class="agy-cc-bar-skeleton"></div>') + '</div>' +
        '</div>' +
        '<div class="agy-cc-quota-row">' +
          '<div class="agy-cc-quota-top"><span>每周配额余量</span><span><strong>' + (remWk !== null ? (remWk + '%') : '--%') + '</strong>' + (rstWk ? ' <small style="opacity:0.7">(' + escHtml(rstWk) + ')</small>' : '') + '</span></div>' +
          '<div class="agy-cc-bar-track">' + (remWk !== null ? ('<div class="agy-cc-bar-fill" style="background:' + quotaColor(remWk) + ';transform:scaleX(' + (remWk / 100).toFixed(3) + ')"></div>') : '<div class="agy-cc-bar-skeleton"></div>') + '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="agy-cc-card">' +
      '<div class="agy-cc-card-head">' +
        '<span class="agy-cc-card-title">四色 Token 构成（只读 SQLite 账本）</span>' +
        '<span class="agy-cc-kpi-meta">缓存命中率 <strong>' + cacheRateVal + '%</strong> · Compaction ' + (tb.compactions || 0) + ' 次 · Subagent ' + (tb.subagents || 0) + ' 次</span>' +
      '</div>' +
      '<div class="agy-cc-stack-bar">' +
        '<div class="agy-cc-stack-seg" style="width:' + segFreshPct.toFixed(1) + '%;background:linear-gradient(90deg,#1d4ed8,#38bdf8)" title="首次输入"></div>' +
        '<div class="agy-cc-stack-seg" style="width:' + segCachePct.toFixed(1) + '%;background:linear-gradient(90deg,#7c3aed,#c084fc)" title="缓存命中"></div>' +
        '<div class="agy-cc-stack-seg" style="width:' + segThinkPct.toFixed(1) + '%;background:linear-gradient(90deg,#be123c,#fb7185)" title="思考推理"></div>' +
        '<div class="agy-cc-stack-seg" style="width:' + segOutPct.toFixed(1) + '%;background:linear-gradient(90deg,#059669,#34d399)" title="生成输出"></div>' +
      '</div>' +
      '<div class="agy-cc-legend-grid">' +
        '<div class="agy-cc-legend-item"><div class="agy-cc-legend-top"><span class="agy-cc-legend-dot" style="background:#38bdf8;box-shadow:0 0 6px rgba(56,189,248,0.55)"></span><span>首次输入（Fresh）</span></div><div class="agy-cc-legend-val">' + escHtml(fmtCompact(freshVal)) + '</div></div>' +
        '<div class="agy-cc-legend-item"><div class="agy-cc-legend-top"><span class="agy-cc-legend-dot" style="background:#c084fc;box-shadow:0 0 6px rgba(192,132,252,0.55)"></span><span>缓存命中（Cache）</span></div><div class="agy-cc-legend-val">' + escHtml(fmtCompact(cachedVal)) + '</div></div>' +
        '<div class="agy-cc-legend-item"><div class="agy-cc-legend-top"><span class="agy-cc-legend-dot" style="background:#fb7185;box-shadow:0 0 6px rgba(251,113,133,0.55)"></span><span>思考推理（Thinking）</span></div><div class="agy-cc-legend-val">' + escHtml(fmtCompact(thinkingVal)) + '</div></div>' +
        '<div class="agy-cc-legend-item"><div class="agy-cc-legend-top"><span class="agy-cc-legend-dot" style="background:#34d399;box-shadow:0 0 6px rgba(52,211,153,0.55)"></span><span>生成输出（Output）</span></div><div class="agy-cc-legend-val">' + escHtml(fmtCompact(outputVal)) + '</div></div>' +
      '</div>' +
    '</div>' +

    '<div class="agy-cc-card" style="margin-bottom:0">' +
      '<div class="agy-cc-card-head">' +
        '<span class="agy-cc-card-title">7 大红灯浪费账单</span>' +
        (isLive
          ? '<div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
              (!vm.auditBaseline
                ? '<button type="button" class="agy-cc-btn agy-cc-btn-xs" data-cc-act="reset-audit-baseline" title="仅归档当前已发生的历史轮次，从此轮起重新监测新浪费，绝不改动数据库">从此轮起重新体检</button>'
                : '') +
              '<span class="agy-cc-badge ' + (vm.findings.length ? 'danger' : 'good') + '">' + (vm.findings.length ? (vm.findings.length + ' 项待优化') : '全绿通过') + '</span>' +
            '</div>'
          : '<span class="agy-cc-badge warn">待重启激活</span>') +
      '</div>' +
      (isLive && vm.auditBaseline
        ? '<div class="agy-cc-baseline-banner">' +
            '<span>已从第 ' + escHtml(String(Number(vm.auditBaseline.sinceStepIndex || 0))) + ' 步起重新体检（已归档 ' + escHtml(String(Number(vm.archivedTurnsCount || 0))) + ' 轮历史记录，仅监测新轮次，绝不改动数据库）</span>' +
            '<button type="button" class="agy-cc-btn agy-cc-btn-xs" data-cc-act="clear-audit-baseline">恢复查看全历史</button>' +
          '</div>'
        : '') +
      findingsHtml +
    '</div>'
  );
}

function matchesControlsFilter(item, query, scopeFilter) {
  if (scopeFilter && scopeFilter !== 'all') {
    const sc = String(item.scope || '').toLowerCase();
    if (sc !== scopeFilter) return false;
  }
  if (!query) return true;
  const q = query.toLowerCase();
  const hay = [
    item.name,
    item.displayName,
    item.filename,
    item.dirName,
    item.id,
    item.ruleId,
    item.description,
    item.scopeLabel,
    item.command,
    item.url,
    item.pluginName
  ].filter(Boolean).join(' ').toLowerCase();
  return hay.includes(q);
}

function estimateLocalMixedTokens(text) {
  const raw = String(text || '');
  if (!raw) return 0;
  const cjk = (raw.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g) || []).length;
  const other = raw.length - cjk;
  return Math.max(0, Math.ceil(cjk / 1.5 + other / 4));
}

function renderControlsHtml(vm) {
  const isV14Ready = Boolean(ccState.sidecarV14Ready);
  const filterState = ccState.controlsFilter || { query: '', scope: 'all' };
  const rawQuery = String(filterState.query || '');
  const query = rawQuery.trim();
  const scopeFilter = String(filterState.scope || 'all');

  const v14WarnHtml = !isV14Ready
    ? '<div class="agy-cc-card agy-cc-notice-card">' +
        '⚠ 未连上新版 gemini-pulse v1.4 后台（当前仍由旧版进程占端口或服务未重启），暂无法读取本地 MCP / Rules / Plugins / Skills。请在终端执行 <code>pkill -f "gemini-pulse/sidecars/pulse/server.mjs"</code> 并完全退出（Cmd+Q）重开 Antigravity 后点击右上角刷新。' +
      '</div>'
    : '';

  const presetsHtml =
    '<div class="agy-cc-preset-bar">' +
      vm.presets.map((p) => {
        const pid = String(p.id || p.name);
        const active = vm.activePresetId === pid;
        return (
          '<button type="button" class="agy-cc-preset-pill' + (active ? ' active' : '') + '" data-cc-act="apply-preset" data-preset-id="' + escHtml(pid) + '" title="' + escHtml(p.description || p.desc || '') + '">' +
            '<span>' + escHtml(p.name || pid) + '</span>' +
            (!p.builtin ? '<span class="agy-cc-preset-del" data-cc-act="del-preset" data-preset-id="' + escHtml(pid) + '" title="删除自定义预设">×</span>' : '') +
          '</button>'
        );
      }).join('') +
      (ccState.savingPreset
        ? '<span class="agy-cc-preset-save-row">' +
            '<input type="text" class="agy-cc-input" id="agy-cc-new-preset-name" placeholder="输入预设名称…" />' +
            '<button type="button" class="agy-cc-btn primary" data-cc-act="confirm-save-preset">保存</button>' +
            '<button type="button" class="agy-cc-btn" data-cc-act="cancel-save-preset">取消</button>' +
          '</span>'
        : '<button type="button" class="agy-cc-btn" data-cc-act="start-save-preset">+ 存为自定义预设</button>') +
    '</div>';

  // Collect available scopes for tidy filter bar
  const scopeMap = new Map();
  const allItems = [...vm.mcpServers, ...vm.rules, ...vm.plugins, ...vm.skills];
  for (let i = 0; i < allItems.length; i++) {
    const it = allItems[i];
    if (!it || !it.scope) continue;
    const sc = String(it.scope).toLowerCase();
    if (!scopeMap.has(sc)) scopeMap.set(sc, it.scopeLabel || fmtScopeZh(sc, it));
  }
  const scopeChipsHtml = scopeMap.size > 1
    ? '<div class="agy-cc-scope-bar">' +
        '<button type="button" class="agy-cc-scope-chip' + (scopeFilter === 'all' ? ' active' : '') + '" data-cc-act="crud-set-scope" data-scope-val="all">全部</button>' +
        Array.from(scopeMap.entries()).map(([sc, label]) =>
          '<button type="button" class="agy-cc-scope-chip' + (scopeFilter === sc ? ' active' : '') + '" data-cc-act="crud-set-scope" data-scope-val="' + escHtml(sc) + '">' + escHtml(label) + '</button>'
        ).join('') +
      '</div>'
    : '';

  const ICON_SEARCH = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/></svg>';
  const ICON_EDIT = '<svg width="12.5" height="12.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  const ICON_VIEW = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';

  const filterBarHtml =
    '<div class="agy-cc-card agy-cc-filter-card">' +
      '<div class="agy-cc-search-wrap">' +
        '<span class="agy-cc-search-icon" aria-hidden="true">' + ICON_SEARCH + '</span>' +
        '<input type="text" id="agy-cc-controls-search" class="agy-cc-search-input" value="' + escHtml(rawQuery) + '" placeholder="筛选 MCP / Rules / Plugins / Skills…" />' +
        (rawQuery ? '<button type="button" class="agy-cc-search-clear" data-cc-act="crud-clear-search" title="清空筛选">×</button>' : '') +
      '</div>' +
      scopeChipsHtml +
    '</div>';

  const filteredMcp = vm.mcpServers.filter((s) => matchesControlsFilter(s, query, scopeFilter));
  const filteredRules = vm.rules.filter((r) => matchesControlsFilter(r, query, scopeFilter));
  const filteredPlugins = vm.plugins.filter((p) => matchesControlsFilter(p, query, scopeFilter));
  const filteredSkills = vm.skills.filter((sk) => matchesControlsFilter(sk, query, scopeFilter));
  const hasFilter = Boolean(query || scopeFilter !== 'all');

  // MCP Two-Level List (Tidy 2-line layout + CRUD edit button)
  let mcpHtml = '';
  if (!vm.mcpServers.length) {
    mcpHtml = '<div class="agy-cc-kpi-meta">' + (isV14Ready ? '暂未配置 MCP 服务，点击右上角「+ 新增」即可添加。' : '未连上新版 v1.4 后台，暂无法读取本地 MCP 服务器。') + '</div>';
  } else if (!filteredMcp.length) {
    mcpHtml = '<div class="agy-cc-kpi-meta">当前筛选条件下无匹配 MCP 服务。</div>';
  } else {
    mcpHtml = filteredMcp.map((s, idx) => {
      const sKey = String(s.id || (s.scope + ':' + (s.name || idx)));
      const serverName = String(s.name || sKey);
      const enabled = s.disabled !== undefined ? !Boolean(s.disabled) : (s.enabled !== undefined ? Boolean(s.enabled) : true);
      const isEager = Boolean(s.eager);
      const isPluginMcp = s.scope === 'plugin';
      const tokens = Number(s.activeSchemaTokens ?? s.totalSchemaTokens ?? s.tokens ?? s.estimatedTokens ?? 0);
      const tools = Array.isArray(s.tools) ? s.tools : [];
      const enabledToolsSet = Array.isArray(s.enabledTools)
        ? new Set(s.enabledTools.map(String))
        : new Set(tools.filter((t) => t.enabled !== false).map((t) => String(t.name || t)));
      const enabledCount = Number(s.activeToolCount ?? (tools.length ? tools.filter((t) => enabledToolsSet.has(String(t.name || t))).length : 0));
      const totalCount = Number(s.toolCount ?? tools.length ?? enabledCount);
      const expanded = ccState.expandedServers.has(sKey);
      const highlighted = ccState.highlightKey && (ccState.highlightKey === sKey || ccState.highlightKey === serverName);

      let toolsDrawerHtml = '';
      if (expanded) {
        if (!tools.length) {
          toolsDrawerHtml = '<div class="agy-cc-tools-drawer"><div class="agy-cc-kpi-meta">该服务暂未返回细粒度工具列表，可使用上方总开关控制。</div></div>';
        } else {
          toolsDrawerHtml = '<div class="agy-cc-tools-drawer">' + tools.map((t) => {
            const tName = String(t.name || t);
            const tChecked = Array.isArray(s.enabledTools) ? enabledToolsSet.has(tName) : (t.enabled !== false);
            const tTok = Number(t.tokens ?? t.estimatedTokens ?? 0);
            return (
              '<div class="agy-cc-tool-item">' +
                '<label>' +
                  '<input type="checkbox" data-cc-act="toggle-mcp-tool" data-server-key="' + escHtml(sKey) + '" data-tool-name="' + escHtml(tName) + '" ' + (tChecked ? 'checked' : '') + ' />' +
                  '<span class="agy-cc-tool-name" title="' + escHtml(tName) + '">' + escHtml(tName) + '</span>' +
                '</label>' +
                (tTok > 0 ? '<span class="agy-cc-kpi-meta">' + escHtml(fmtCompact(tTok)) + '</span>' : '') +
              '</div>'
            );
          }).join('') + '</div>';
        }
      }

      return (
        '<div class="agy-cc-row-card' + (highlighted ? ' is-highlighted' : '') + '" data-cc-item-key="' + escHtml(sKey) + '">' +
          '<div class="agy-cc-row-top">' +
            '<button type="button" class="agy-cc-row-title-btn" data-cc-act="crud-open-edit" data-crud-kind="mcp" data-server-key="' + escHtml(sKey) + '" data-item-name="' + escHtml(serverName) + '" data-scope="' + escHtml(s.scope || '') + '" data-plugin-name="' + escHtml(s.pluginName || '') + '" data-config-path="' + escHtml(s.configPath || '') + '" title="' + escHtml(serverName) + '（点击查看或编辑）">' + escHtml(serverName) + '</button>' +
            '<div class="agy-cc-row-ops">' +
              '<button type="button" class="agy-cc-icon-mini" data-cc-act="crud-open-edit" data-crud-kind="mcp" data-server-key="' + escHtml(sKey) + '" data-item-name="' + escHtml(serverName) + '" data-scope="' + escHtml(s.scope || '') + '" data-plugin-name="' + escHtml(s.pluginName || '') + '" data-config-path="' + escHtml(s.configPath || '') + '" title="' + (isPluginMcp ? '查看详情' : '查看 / 编辑 / 删除') + '" aria-label="编辑 MCP">' + (isPluginMcp ? ICON_VIEW : ICON_EDIT) + '</button>' +
              '<button type="button" class="agy-cc-switch" role="switch" aria-checked="' + String(enabled) + '" data-cc-act="toggle-mcp" data-server-key="' + escHtml(sKey) + '" title="启用/停用该 MCP 服务"></button>' +
            '</div>' +
          '</div>' +
          '<div class="agy-cc-row-meta">' +
            '<div class="agy-cc-meta-tags">' +
              '<span class="agy-cc-badge neutral">' + escHtml(s.scopeLabel || fmtScopeZh(s.scope, s)) + '</span>' +
              '<span class="agy-cc-badge fair">~' + escHtml(fmtCompact(tokens)) + ' tok/轮</span>' +
              (isEager ? '<span class="agy-cc-badge danger">Eager</span>' : '') +
            '</div>' +
            '<div class="agy-cc-meta-actions">' +
              (isEager ? '<button type="button" class="agy-cc-link-pill danger" data-cc-act="set-mcp-lazy" data-server-key="' + escHtml(sKey) + '">切 Lazy</button>' : '') +
              '<button type="button" class="agy-cc-link-pill" data-cc-act="expand-mcp-tools" data-server-key="' + escHtml(sKey) + '">' + (expanded ? '收起' : '白名单') + ' ' + enabledCount + '/' + totalCount + (expanded ? ' ▴' : ' ▾') + '</button>' +
            '</div>' +
          '</div>' +
          toolsDrawerHtml +
        '</div>'
      );
    }).join('');
  }

  // Rules & Inline Bombs (Tidy 2-line layout + CRUD edit button)
  let rulesHtml = '';
  if (!vm.rules.length) {
    rulesHtml = '<div class="agy-cc-kpi-meta">' + (isV14Ready ? '暂无 Rules 规则文件，点击右上角「+ 新增」创建。' : '未连上新版 v1.4 后台，暂无法读取本地 Rules 规则文件。') + '</div>';
  } else if (!filteredRules.length) {
    rulesHtml = '<div class="agy-cc-kpi-meta">当前筛选条件下无匹配规则。</div>';
  } else {
    rulesHtml = filteredRules.map((r, idx) => {
      const rKey = String(r.ruleId || r.id || r.filePath || r.name || ('rule_' + idx));
      const rName = String(r.filename || r.name || rKey);
      const enabled = r.enabled !== false;
      const canToggle = r.canToggle !== false;
      const isPluginRule = r.scope === 'plugin';
      const tokens = Number(r.tokens ?? r.estimatedTokens ?? 0);
      const bombs = Array.isArray(r.inlineBombs) ? r.inlineBombs : (Array.isArray(r.bombs) ? r.bombs : []);
      const highlighted = ccState.highlightKey && (ccState.highlightKey === rKey || ccState.highlightKey === r.filePath || ccState.highlightKey === r.filename);
      const rPath = String(r.path || r.filePath || r.configPath || '');

      const bombsHtml = bombs.map((b) => {
        const lineNo = b.line || b.lineNumber || '?';
        const refFile = b.filename || (b.targetPath ? String(b.targetPath).split(/[/\\]/).pop() : (b.label || '目标文件'));
        const bTok = Number(b.inlineTokens ?? b.tokens ?? b.estimatedTokens ?? 0);
        const copySuggestion = '@' + refFile;
        return (
          '<div class="agy-cc-bomb-box">' +
            '<span>💣 第 ' + escHtml(String(lineNo)) + ' 行 · 内联文件 <code>' + escHtml(refFile) + '</code> · ~' + escHtml(fmtCompact(bTok)) + ' tok</span>' +
            '<button type="button" class="agy-cc-btn danger-soft" data-cc-act="copy-text" data-copy-val="' + escHtml(copySuggestion) + '">改用 @filename 引用</button>' +
          '</div>'
        );
      }).join('');

      return (
        '<div class="agy-cc-row-card' + (highlighted ? ' is-highlighted' : '') + '" data-cc-item-key="' + escHtml(rKey) + '">' +
          '<div class="agy-cc-row-top">' +
            '<button type="button" class="agy-cc-row-title-btn" data-cc-act="crud-open-edit" data-crud-kind="rule" data-rule-key="' + escHtml(rKey) + '" data-scope="' + escHtml(r.scope || '') + '" data-config-path="' + escHtml(r.configPath || '') + '" data-item-path="' + escHtml(rPath) + '" title="' + escHtml(rName) + '（点击查看或编辑）">' + escHtml(rName) + '</button>' +
            '<div class="agy-cc-row-ops">' +
              '<button type="button" class="agy-cc-icon-mini" data-cc-act="crud-open-edit" data-crud-kind="rule" data-rule-key="' + escHtml(rKey) + '" data-scope="' + escHtml(r.scope || '') + '" data-config-path="' + escHtml(r.configPath || '') + '" data-item-path="' + escHtml(rPath) + '" title="' + (isPluginRule ? '查看规则内容' : '查看 / 编辑 / 删除') + '" aria-label="编辑规则">' + (isPluginRule ? ICON_VIEW : ICON_EDIT) + '</button>' +
              (canToggle
                ? '<button type="button" class="agy-cc-switch" role="switch" aria-checked="' + String(enabled) + '" data-cc-act="toggle-rule" data-rule-key="' + escHtml(rKey) + '" data-scope="' + escHtml(r.scope || '') + '" data-config-path="' + escHtml(rPath) + '" title="启用/停用该规则"></button>'
                : '<span class="agy-cc-badge neutral">' + (isPluginRule ? '随插件' : '只读') + '</span>') +
            '</div>' +
          '</div>' +
          '<div class="agy-cc-row-meta">' +
            '<div class="agy-cc-meta-tags">' +
              '<span class="agy-cc-badge neutral">' + escHtml(r.scopeLabel || fmtScopeZh(r.scope, r)) + '</span>' +
              '<span class="agy-cc-badge fair">~' + escHtml(fmtCompact(tokens)) + ' tok</span>' +
              (bombs.length ? '<span class="agy-cc-badge danger">内联炸弹 ×' + bombs.length + '</span>' : '') +
            '</div>' +
          '</div>' +
          bombsHtml +
        '</div>'
      );
    }).join('');
  }

  // Plugins (Tidy 2-line layout + CRUD edit button)
  let pluginsHtml = '';
  if (!vm.plugins.length) {
    pluginsHtml = '<div class="agy-cc-kpi-meta">' + (isV14Ready ? '暂无已安装插件记录。' : '未连上新版 v1.4 后台，暂无法读取已安装插件。') + '</div>';
  } else if (!filteredPlugins.length) {
    pluginsHtml = '<div class="agy-cc-kpi-meta">当前筛选条件下无匹配插件。</div>';
  } else {
    pluginsHtml = filteredPlugins.map((p, idx) => {
      const pKey = String(p.id || p.dirName || p.name || ('plugin_' + idx));
      const pTitle = String(p.displayName || p.name || pKey);
      const enabled = p.enabled !== false;
      const canToggle = p.canToggle !== false;
      const rulesTok = Number(p.ruleTokens ?? p.rulesTokens ?? p.residentRulesTokens ?? 0);
      const hooks = Array.isArray(p.hooks) ? p.hooks : [];
      const skillsCount = Number(p.skillCount ?? p.skillsCount ?? (Array.isArray(p.skills) ? p.skills.length : 0));
      return (
        '<div class="agy-cc-row-card">' +
          '<div class="agy-cc-row-top">' +
            '<button type="button" class="agy-cc-row-title-btn" data-cc-act="crud-open-edit" data-crud-kind="plugin" data-plugin-key="' + escHtml(pKey) + '" data-scope="' + escHtml(p.scope || '') + '" data-config-path="' + escHtml(p.configPath || '') + '" data-item-path="' + escHtml(p.path || '') + '" title="' + escHtml(pTitle) + '（点击查看或编辑）">' + escHtml(pTitle) + '</button>' +
            '<div class="agy-cc-row-ops">' +
              '<button type="button" class="agy-cc-icon-mini" data-cc-act="crud-open-edit" data-crud-kind="plugin" data-plugin-key="' + escHtml(pKey) + '" data-scope="' + escHtml(p.scope || '') + '" data-config-path="' + escHtml(p.configPath || '') + '" data-item-path="' + escHtml(p.path || '') + '" title="查看 / 编辑 / 删除插件" aria-label="编辑插件">' + ICON_EDIT + '</button>' +
              (canToggle
                ? '<button type="button" class="agy-cc-switch" role="switch" aria-checked="' + String(enabled) + '" data-cc-act="toggle-plugin" data-plugin-key="' + escHtml(pKey) + '" data-scope="' + escHtml(p.scope || '') + '" data-config-path="' + escHtml(p.configPath || p.path || '') + '" title="启用/停用该插件"></button>'
                : '<span class="agy-cc-badge neutral">工作区</span>') +
            '</div>' +
          '</div>' +
          '<div class="agy-cc-row-meta">' +
            '<div class="agy-cc-meta-tags">' +
              '<span class="agy-cc-badge neutral">' + escHtml(p.scopeLabel || fmtScopeZh(p.scope || 'plugin', p)) + '</span>' +
              '<span class="agy-cc-badge fair">Rules ~' + escHtml(fmtCompact(rulesTok)) + '</span>' +
              '<span class="agy-cc-badge neutral">Skills ' + skillsCount + '</span>' +
              hooks.map((h) => '<span class="agy-cc-badge warn">Hook: ' + escHtml(String(h)) + '</span>').join('') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  // Standalone Skills (Tidy 2-line layout + CRUD edit button)
  let skillsHtml = '';
  const skillsHeaderHtml =
    '<div class="agy-cc-subhead">' +
      '<span>独立 Skills 技能' + (vm.skills.length ? ('（' + (hasFilter ? (filteredSkills.length + '/' + vm.skills.length) : vm.skills.length) + '）') : '') + '</span>' +
      (isV14Ready ? '<button type="button" class="agy-cc-btn-add" data-cc-act="crud-open-create" data-crud-kind="skill">+ Skill</button>' : '') +
    '</div>';
  if (!vm.skills.length) {
    skillsHtml = skillsHeaderHtml + '<div class="agy-cc-kpi-meta">' + (isV14Ready ? '暂无独立 Skills，点击右侧「+ Skill」即可新建。' : '未连上新版 v1.4 后台，暂无法读取独立 Skills。') + '</div>';
  } else if (!filteredSkills.length) {
    skillsHtml = skillsHeaderHtml + '<div class="agy-cc-kpi-meta">当前筛选条件下无匹配独立 Skill。</div>';
  } else {
    skillsHtml = skillsHeaderHtml + filteredSkills.map((sk, idx) => {
      const skKey = String(sk.id || sk.dirName || sk.name || ('skill_' + idx));
      const skTitle = String(sk.name || skKey);
      const enabled = sk.enabled !== false;
      const tok = Number(sk.tokens ?? sk.estimatedTokens ?? 0);
      return (
        '<div class="agy-cc-row-card">' +
          '<div class="agy-cc-row-top">' +
            '<button type="button" class="agy-cc-row-title-btn" data-cc-act="crud-open-edit" data-crud-kind="skill" data-skill-key="' + escHtml(skKey) + '" data-scope="' + escHtml(sk.scope || '') + '" data-config-path="' + escHtml(sk.configPath || '') + '" data-item-path="' + escHtml(sk.path || '') + '" title="' + escHtml(skTitle) + '（点击查看或编辑）">' + escHtml(skTitle) + '</button>' +
            '<div class="agy-cc-row-ops">' +
              '<button type="button" class="agy-cc-icon-mini" data-cc-act="crud-open-edit" data-crud-kind="skill" data-skill-key="' + escHtml(skKey) + '" data-scope="' + escHtml(sk.scope || '') + '" data-config-path="' + escHtml(sk.configPath || '') + '" data-item-path="' + escHtml(sk.path || '') + '" title="查看 / 编辑 / 删除 Skill" aria-label="编辑 Skill">' + ICON_EDIT + '</button>' +
              '<button type="button" class="agy-cc-switch" role="switch" aria-checked="' + String(enabled) + '" data-cc-act="toggle-skill" data-skill-key="' + escHtml(skKey) + '" data-scope="' + escHtml(sk.scope || '') + '" data-config-path="' + escHtml(sk.configPath || sk.path || '') + '" title="启用/停用该 Skill"></button>' +
            '</div>' +
          '</div>' +
          '<div class="agy-cc-row-meta">' +
            '<div class="agy-cc-meta-tags">' +
              '<span class="agy-cc-badge neutral">' + escHtml(sk.scopeLabel || fmtScopeZh(sk.scope, sk)) + '</span>' +
              (tok > 0 ? '<span class="agy-cc-badge fair">~' + escHtml(fmtCompact(tok)) + ' tok</span>' : '') +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  const platformHtml =
    '<div class="agy-cc-platform-strip">' +
      '<strong>跨平台生态适配：</strong>' +
      vm.platforms.map((pl) => {
        const cls = pl.status === 'active' ? 'active' : (pl.status === 'detected' ? 'detected' : 'reserved');
        return '<span class="agy-cc-platform-item"><span class="agy-cc-plat-dot ' + cls + '"></span><span>' + escHtml(pl.name) + '（' + escHtml(pl.label || (cls === 'active' ? '已接入' : cls === 'detected' ? '已探测' : '预留')) + '）</span></span>';
      }).join('') +
    '</div>';

  const diag = vm.diagnostics || { scannedDirCount: 0, scannedPaths: [], parseErrors: [] };
  const diagSummaryErr = diag.parseErrors.length > 0
    ? ' <span class="agy-cc-diag-err-badge">· ' + diag.parseErrors.length + ' 个解析错误</span>'
    : '';
  const diagPathsHtml = diag.scannedPaths.length
    ? '<ul class="agy-cc-diag-list">' +
        diag.scannedPaths.map((p) => '<li class="agy-cc-diag-path"><code>' + escHtml(p) + '</code></li>').join('') +
      '</ul>'
    : '<div class="agy-cc-kpi-meta">' + (isV14Ready ? '暂无扫描目录记录。' : '未连上新版 v1.4 后台，暂无可列出的扫描路径。') + '</div>';
  const diagErrorsHtml = diag.parseErrors.length
    ? '<div class="agy-cc-diag-sub" style="color:#dc2626;">解析错误（' + diag.parseErrors.length + '）</div>' +
      '<ul class="agy-cc-diag-list">' +
        diag.parseErrors.map((e) =>
          '<li class="agy-cc-diag-err"><code>' + escHtml(e.file) + '</code>：' + escHtml(e.message) + '</li>'
        ).join('') +
      '</ul>'
    : '';
  const diagHtml =
    '<details class="agy-cc-diag-box">' +
      '<summary class="agy-cc-diag-summary">' +
        '<span>扫描诊断：已扫描 ' + diag.scannedDirCount + ' 个目录 · 检出 MCP ' + vm.mcpServers.length +
        ' / Rules ' + vm.rules.length + ' / Plugins ' + vm.plugins.length + ' / Skills ' + vm.skills.length +
        '</span>' + diagSummaryErr +
      '</summary>' +
      '<div class="agy-cc-diag-body">' +
        '<div class="agy-cc-diag-sub">扫描路径（脱敏）</div>' +
        diagPathsHtml +
        diagErrorsHtml +
      '</div>' +
    '</details>';

  const mcpCountLabel = !isV14Ready && !vm.mcpServers.length
    ? '待连接'
    : (hasFilter ? (filteredMcp.length + '/' + vm.mcpServers.length) : ('共 ' + vm.mcpServers.length));
  const ruleCountLabel = !isV14Ready && !vm.rules.length
    ? '待连接'
    : (hasFilter ? (filteredRules.length + '/' + vm.rules.length) : ('共 ' + vm.rules.length));
  const pluginCountLabel = !isV14Ready && !vm.plugins.length
    ? '待连接'
    : (hasFilter ? (filteredPlugins.length + '/' + vm.plugins.length) : ('共 ' + vm.plugins.length));

  return (
    v14WarnHtml +
    (typeof renderOfficialSyncCardHtml === 'function' ? renderOfficialSyncCardHtml(vm, 'controls') : '') +
    '<div class="agy-cc-card">' +
      '<div class="agy-cc-card-head"><span class="agy-cc-card-title">一键场景 Presets</span><span class="agy-cc-kpi-meta">切换即刻重算开销</span></div>' +
      presetsHtml +
    '</div>' +
    filterBarHtml +
    '<div class="agy-cc-card">' +
      '<div class="agy-cc-card-head">' +
        '<span class="agy-cc-card-title">MCP 两级控制</span>' +
        '<div class="agy-cc-head-right">' +
          '<span class="agy-cc-kpi-meta">' + escHtml(mcpCountLabel) + '</span>' +
          (isV14Ready ? '<button type="button" class="agy-cc-btn-add" data-cc-act="crud-open-create" data-crud-kind="mcp">+ 新增</button>' : '') +
        '</div>' +
      '</div>' +
      mcpHtml +
    '</div>' +
    '<div class="agy-cc-card">' +
      '<div class="agy-cc-card-head">' +
        '<span class="agy-cc-card-title">Rules 规则与炸弹检测</span>' +
        '<div class="agy-cc-head-right">' +
          '<span class="agy-cc-kpi-meta">' + escHtml(ruleCountLabel) + '</span>' +
          (isV14Ready ? '<button type="button" class="agy-cc-btn-add" data-cc-act="crud-open-create" data-crud-kind="rule">+ 新增</button>' : '') +
        '</div>' +
      '</div>' +
      rulesHtml +
    '</div>' +
    '<div class="agy-cc-card">' +
      '<div class="agy-cc-card-head">' +
        '<span class="agy-cc-card-title">Plugins &amp; Skills</span>' +
        '<div class="agy-cc-head-right">' +
          '<span class="agy-cc-kpi-meta">' + escHtml(pluginCountLabel) + '</span>' +
          (isV14Ready ? '<button type="button" class="agy-cc-btn-add" data-cc-act="crud-open-create" data-crud-kind="plugin">+ 插件</button>' : '') +
        '</div>' +
      '</div>' +
      pluginsHtml +
      skillsHtml +
    '</div>' +
    platformHtml +
    diagHtml
  );
}

function truncateTerminalStack(raw) {
  const txt = String(raw || '');
  if (!txt.trim()) return { text: '', origLines: 0, keptLines: 0, savedChars: 0 };
  const lines = txt.split(/\r?\n/);
  if (lines.length <= 80) {
    return { text: txt, origLines: lines.length, keptLines: lines.length, savedChars: 0 };
  }
  const head = lines.slice(0, 30);
  const tail = lines.slice(-50);
  const omitted = lines.length - 80;
  const out = head.join('\n') + '\n... [已智能折叠中间 ' + omitted + ' 行冗余堆栈] ...\n' + tail.join('\n');
  return {
    text: out,
    origLines: lines.length,
    keptLines: 80,
    savedChars: Math.max(0, txt.length - out.length)
  };
}

function renderToolboxHtml(vm) {
  const tb = vm.toolbox;
  const vs = vm.viewState || resolvePanelViewState({ sidecarV14Ready: ccState.sidecarV14Ready, auditData: {}, billingLockData: {} });
  const lockState = vs.billingLock;
  const lockToneCls = lockState.tone === 'ok' ? 'good' : lockState.tone;
  const wsPath = ccState.ignorePreview.userEdited
    ? ccState.ignorePreview.workspacePath
    : (vm.workspacePath || ccState.ignorePreview.workspacePath || '');
  const recentWs = Array.isArray(vm.recentWorkspaces) ? vm.recentWorkspaces : [];
  const hasCurrentInRecent = recentWs.includes(wsPath);
  const wsSelectHtml = recentWs.length > 0
    ? '<div class="agy-cc-ws-picker">' +
        '<span class="agy-cc-ws-picker-label">最近项目快捷选择：</span>' +
        '<select id="agy-cc-ws-select" class="agy-cc-select" aria-label="最近项目快捷选择">' +
          (!hasCurrentInRecent ? '<option value="">选择最近打开的项目…</option>' : '') +
          recentWs.map((p) => {
            const parts = String(p).split(/[/\\]/).filter(Boolean);
            const shortName = parts.length ? parts[parts.length - 1] : p;
            const selected = p === wsPath ? ' selected' : '';
            return '<option value="' + escHtml(p) + '"' + selected + '>' + escHtml(shortName + ' · ' + p) + '</option>';
          }).join('') +
        '</select>' +
      '</div>'
    : '';
  const threshold = Number(tb.longConvThreshold || 100000);
  const truncStats = ccState.truncatorInput ? truncateTerminalStack(ccState.truncatorInput) : null;

  return (
    // 1. .antigravityignore
    '<div class="agy-cc-card">' +
      '<div class="agy-cc-card-head">' +
        '<span class="agy-cc-card-title">1. 一键生成 / 合并 .antigravityignore</span>' +
        '<span class="agy-cc-badge fair">屏蔽构建产物与依赖黑洞</span>' +
      '</div>' +
      '<div class="agy-cc-ws-row">' +
        wsSelectHtml +
        '<input type="text" class="agy-cc-input full" id="agy-cc-ws-input" value="' + escHtml(wsPath) + '" placeholder="输入项目根目录绝对路径（支持手动微调）…" />' +
        '<div class="agy-cc-ws-actions">' +
          '<button type="button" class="agy-cc-btn" data-cc-act="preview-ignore">' + (ccState.ignorePreview.loading ? '预览中…' : '预览差异') + '</button>' +
          '<button type="button" class="agy-cc-btn primary" data-cc-act="apply-ignore">立即写入项目根目录</button>' +
        '</div>' +
      '</div>' +
      (ccState.ignorePreview.visible
        ? '<pre class="agy-cc-diff-box">' + escHtml(ccState.ignorePreview.diff || '已是最新规则，无需追加。') + '</pre>'
        : '') +
    '</div>' +

    // 2. Gemini Thinking Auto-Eco
    '<div class="agy-cc-card">' +
      '<div class="agy-cc-row-main">' +
        '<div class="agy-cc-row-left">' +
          '<div class="agy-cc-row-title-line">' +
            '<span class="agy-cc-card-title">2. Gemini 思考深度滑块・自动省流联动</span>' +
            '<span class="agy-cc-badge ' + (tb.autoEcoThinking ? 'good' : 'neutral') + '">' + (tb.autoEcoThinking ? '已开启智能降档' : '已关闭') + '</span>' +
          '</div>' +
          '<div class="agy-cc-kpi-meta">输入短句（&lt; 50 字且无架构/重构/原理等深度词）自动建议或切至低/中省流档位；输入变长时自动恢复原档位。</div>' +
        '</div>' +
        '<button type="button" class="agy-cc-switch" role="switch" aria-checked="' + String(tb.autoEcoThinking) + '" data-cc-act="toggle-auto-eco"></button>' +
      '</div>' +
    '</div>' +

    // 3. Long conversation diet reminder
    '<div class="agy-cc-card" id="agy-cc-handoff-card">' +
      '<div class="agy-cc-card-head">' +
        '<span class="agy-cc-card-title">3. 长对话减肥提醒与交接摘要</span>' +
        '<div class="agy-cc-seg-group">' +
          [60000, 100000, 200000].map((v) =>
            '<button type="button" class="agy-cc-seg-btn' + (threshold === v ? ' active' : '') + '" data-cc-act="set-long-threshold" data-val="' + v + '">' + (v / 1000) + 'k</button>'
          ).join('') +
        '</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
        '<span id="agy-cc-toolbox-ctx-summary" class="agy-cc-kpi-meta">' +
          formatToolboxCtxSummaryHtml(vm) +
        '</span>' +
        '<button type="button" class="agy-cc-btn primary" data-cc-act="generate-handoff">' + (ccState.handoffPreview.loading ? '生成中…' : '一键生成交接摘要并复制') + '</button>' +
      '</div>' +
      (ccState.handoffPreview.visible
        ? '<pre class="agy-cc-diff-box">' + escHtml(ccState.handoffPreview.text) + '</pre>' +
          '<div style="margin-top:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11.5px;color:' + (ccState.handoffPreview.copied ? '#059669' : '#d97706') + ';">' +
            '<span>' + (ccState.handoffPreview.copied ? '✓ 已写入剪贴板，点击顶部「+ 新建对话」即可无缝粘贴继续。' : '已生成交接摘要，请点击右侧按钮或手动全选复制。') + '</span>' +
            '<button type="button" class="agy-cc-btn" data-cc-act="copy-handoff-preview">再次复制</button>' +
          '</div>'
        : '') +
    '</div>' +

    // 4. Terminal error smart truncator
    '<div class="agy-cc-card">' +
      '<div class="agy-cc-card-head">' +
        '<div class="agy-cc-row-title-line">' +
          '<span class="agy-cc-card-title">4. 终端报错智能截断器（头 30 行 + 尾 50 行）</span>' +
        '</div>' +
        '<button type="button" class="agy-cc-switch" role="switch" aria-checked="' + String(tb.terminalTruncator) + '" data-cc-act="toggle-truncator"></button>' +
      '</div>' +
      '<textarea class="agy-cc-textarea" id="agy-cc-truncator-input" placeholder="试一下粘贴超长报错堆栈（超过 80 行自动保留前 30 行与后 50 行）…">' + escHtml(ccState.truncatorInput) + '</textarea>' +
      '<div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
        '<span class="agy-cc-kpi-meta">' +
          (truncStats
            ? ('原 ' + truncStats.origLines + ' 行 → 保留 ' + truncStats.keptLines + ' 行（预计节省 ~' + fmtCompact(Math.round(truncStats.savedChars / 3.5)) + ' Tokens）')
            : '保留顶部报错根因与底部栈顶现场，折叠中间重复噪音。') +
        '</span>' +
        '<button type="button" class="agy-cc-btn primary" data-cc-act="compress-copy-stack">压缩并复制结果</button>' +
      '</div>' +
    '</div>' +

    // 5. Paid credits protection lock
    '<div class="agy-cc-card"' + ((vm && vm.officialSync && vm.officialSync.isMacSandbox) ? '' : ' style="margin-bottom:0"') + '>' +
      '<div class="agy-cc-row-main">' +
        '<div class="agy-cc-row-left">' +
          '<div class="agy-cc-row-title-line">' +
            '<span class="agy-cc-card-title">5. 付费额度保护锁（useAiCredits / useG1Credits）</span>' +
            '<span class="agy-cc-badge ' + lockToneCls + '">' + escHtml(lockState.statusLabel) + '</span>' +
          '</div>' +
          '<div class="agy-cc-kpi-meta">' + escHtml(lockState.description) + '</div>' +
        '</div>' +
        '<button type="button" class="agy-cc-btn ' + (lockState.tone === 'danger' ? 'danger-soft' : '') + '" data-cc-act="lock-credits" ' + (lockState.disabled ? 'disabled' : '') + '>' +
          escHtml(lockState.buttonLabel) +
        '</button>' +
      '</div>' +
    '</div>' +
    (typeof renderOfficialSyncCardHtml === 'function' ? renderOfficialSyncCardHtml(vm, 'toolbox') : '')
  );
}

function renderSingleControlCenterPanel(tabKey, vm) {
  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer) return;
  const panel = drawer.querySelector('[data-cc-panel="' + tabKey + '"]');
  if (!panel) return;
  const html = tabKey === 'overview'
    ? renderOverviewHtml(vm)
    : (tabKey === 'controls' ? renderControlsHtml(vm) : renderToolboxHtml(vm));
  if (ccState.lastPanelHtml[tabKey] === html && panel.childElementCount > 0) {
    return;
  }
  const prevScroll = panel.scrollTop;
  const activeEl = document.activeElement;
  const preserveId = activeEl && panel.contains(activeEl) && activeEl.id ? activeEl.id : '';
  const selStart = preserveId && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;
  const selEnd = preserveId && typeof activeEl.selectionEnd === 'number' ? activeEl.selectionEnd : null;
  const diagWasOpen = tabKey === 'controls' && Boolean(panel.querySelector('.agy-cc-diag-box[open]'));
  panel.innerHTML = html;
  ccState.lastPanelHtml[tabKey] = html;
  if (diagWasOpen) {
    const nextDiag = panel.querySelector('.agy-cc-diag-box');
    if (nextDiag) nextDiag.open = true;
  }
  panel.scrollTop = prevScroll;
  if (preserveId) {
    const restored = document.getElementById(preserveId);
    if (restored && typeof restored.focus === 'function') {
      restored.focus({ preventScroll: true });
      if (selStart !== null && typeof restored.setSelectionRange === 'function') {
        try { restored.setSelectionRange(selStart, selEnd ?? selStart); } catch (_) {}
      }
    }
  }
}

function renderOverviewPanelOnly() {
  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer) return;
  renderSingleControlCenterPanel('overview', getControlCenterViewModel());
}

function renderControlCenter(opts) {
  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer) return;
  const vm = getControlCenterViewModel();

  const subEl = drawer.querySelector('.agy-cc-sub');
  if (subEl && Date.now() >= (ccState.subPulseUntil || 0)) {
    const nextSub = (vm.activeTitle || '当前会话') + (vm.workspacePath ? (' · ' + vm.workspacePath) : '');
    if (subEl.textContent !== nextSub) subEl.textContent = nextSub;
  }

  const navStatEl = drawer.querySelector('.agy-cc-nav-status');
  if (navStatEl) {
    const nextStat = ccState.loading ? '正在刷新体检数据…' : ('常驻开销 ~' + fmtCompact(vm.residentToolsTokens) + ' tok/轮');
    if (navStatEl.textContent !== nextStat) navStatEl.textContent = nextStat;
  }

  const redCount = vm.viewState && vm.viewState.mode === 'live' ? vm.findings.length : 0;
  const ovBadge = drawer.querySelector('[data-cc-tab="overview"] .agy-cc-tab-badge');
  if (ovBadge) {
    const nextBadgeText = String(redCount);
    const nextDisplay = redCount > 0 ? 'inline-flex' : 'none';
    if (ovBadge.textContent !== nextBadgeText) ovBadge.textContent = nextBadgeText;
    if (ovBadge.style.display !== nextDisplay) ovBadge.style.display = nextDisplay;
  }

  syncDietBannerOnly();
  syncSavingsTickerVisibility(vm);

  const activeOnly = Boolean(opts && opts.activeOnly) || (ccState.openedAt > 0 && (Date.now() - ccState.openedAt) < 220);
  if (activeOnly) {
    renderSingleControlCenterPanel(ccState.activeTab, vm);
    if (!ccState.deferredPanelsTimer) {
      const delay = Math.max(40, 230 - (Date.now() - ccState.openedAt));
      ccState.deferredPanelsTimer = window.setTimeout(() => {
        ccState.deferredPanelsTimer = 0;
        if (!ccState.isOpen) return;
        const latestVm = getControlCenterViewModel();
        for (let i = 0; i < CC_TABS.length; i++) {
          const t = CC_TABS[i];
          if (t !== ccState.activeTab) renderSingleControlCenterPanel(t, latestVm);
        }
      }, delay);
    }
  } else {
    for (let i = 0; i < CC_TABS.length; i++) {
      renderSingleControlCenterPanel(CC_TABS[i], vm);
    }
  }

  setControlCenterTab(ccState.activeTab, { silent: true });
}

async function handleFindingFix(finding) {
  if (!finding) return;
  const vm = getControlCenterViewModel();
  const act = finding.fixAction || {};
  const ftype = String(act.type || finding.fixType || finding.ruleId || '');

  if (act.targetTab === 'controls' || ftype === 'jump_tab2' || ftype === 'downgrade_rule_inline' || finding.ruleId === 'WASTE_RULE_INLINE') {
    const firstTarget = act.targets && act.targets[0];
    ccState.highlightKey = String(act.itemKey || (firstTarget && firstTarget.filePath) || finding.itemKey || '');
    setControlCenterTab('controls');
    renderControlCenter();
    if (ccState.highlightKey) {
      const ctPanel = document.querySelector('#agy-cc-drawer [data-cc-panel="controls"]');
      const target = ctPanel ? ctPanel.querySelector('[data-cc-item-key="' + CSS.escape(ccState.highlightKey) + '"]') : null;
      if (ctPanel && target) {
        const top = Math.max(0, target.offsetTop - Math.round(ctPanel.clientHeight * 0.35));
        ctPanel.scrollTo({ top, behavior: 'smooth' });
      }
    }
    showControlCenterToast('已定位到内联炸弹规则，可点击复制 @filename 按需引用');
    return;
  }

  if (ftype === 'copy_cache_bust_prompt' || finding.ruleId === 'WASTE_CACHE_BUST') {
    const p = act.payload || {};
    const bustCount = Number(p.bustCount || finding.occurrences || 0);
    const ttlCnt = Number(p.ttlExpiredCount || 0);
    const evictCnt = Number(p.transientEvictionCount || 0);
    const mutCnt = Number(p.prefixMutatedCount || 0);
    const fmtGap = (sec) => {
      if (sec === null || sec === undefined || !Number.isFinite(Number(sec))) return '';
      const n = Math.round(Number(sec));
      return n >= 60 ? ((n / 60).toFixed(1) + ' 分钟') : (n + ' 秒');
    };
    const sampleLines = Array.isArray(p.sampleTurns) && p.sampleTurns.length
      ? p.sampleTurns.map((s) => {
          const gapText = fmtGap(s.gapSec);
          const causeTag = s.cause === 'ttl_idle_expired'
            ? '疑似空闲超 5 分钟 TTL 过期'
            : (s.cause === 'cloud_transient_eviction'
              ? ('大上下文下云端缓存偶发驱逐/副本漂移' + (s.nextPct != null ? ('（下轮已恢复 ' + s.nextPct + '%）') : ''))
              : (s.cause === 'prefix_mutated' ? '短间隔疑似前缀变动击穿' : ''));
          const meta = [gapText ? ('间隔 ' + gapText) : '', causeTag].filter(Boolean).join(' · ');
          return '  - 第 ' + s.turnIndex + ' 轮：缓存命中率 ' + s.prevPct + '% → ' + s.currPct + '%（重算 Fresh ' + fmtCompact(s.fresh) + ' tok' + (meta ? ('，' + meta) : '') + '）';
        }).join('\n')
      : '  - 多次出现连续轮次命中率由 >=70% 骤降至 <15%';
    const causeParts = [];
    if (mutCnt > 0 || (ttlCnt > 0 && evictCnt === 0)) causeParts.push('前缀变动击穿 ' + mutCnt + ' 次');
    if (ttlCnt > 0 || (mutCnt > 0 && evictCnt === 0)) causeParts.push('空闲超时过期 ' + ttlCnt + ' 次');
    if (evictCnt > 0) causeParts.push('大上下文云端偶发驱逐 ' + evictCnt + ' 次');
    const causeSummary = causeParts.length ? ('（其中' + causeParts.join('，') + '）') : '';
    const activeMcps = (vm.mcpServers || []).filter((s) => !s.disabled).map((s) => s.name + (s.eager ? '[eager]' : '[lazy]'));
    const hookedPlugins = (vm.plugins || []).filter((pl) => pl.enabled !== false && Array.isArray(pl.hooks) && pl.hooks.length).map((pl) => pl.name + '(' + pl.hooks.join('/') + ')');
    const promptText =
      '请帮我排查当前 Antigravity 环境中的「Prompt Cache 前缀缓存击穿」问题（只读排查，先给结论和修复方案再改文件）：\n\n' +
      '## 审计证据\n' +
      '- 历史检测到缓存失效：' + bustCount + ' 次' + causeSummary + '，累计多烧约 ~' + fmtCompact(Number(finding.wastedTokens || 0)) + ' Tokens\n' +
      '- 最近击穿样本：\n' + sampleLines + '\n' +
      '- 当前启用 MCP：' + (activeMcps.length ? activeMcps.join('、') : '无') + '\n' +
      '- 带生命周期 Hooks 插件：' + (hookedPlugins.length ? hookedPlugins.join('、') : '无') + '\n\n' +
      '## 请逐项帮我核查\n' +
      '1. 检查我的 Rules（AGENTS.md / GEMINI.md / rules/*.md）与插件 hooks.json 是否向系统提示词注入了动态时间戳、随机值或易变状态；\n' +
      '2. 检查是否有频繁重连或工具列表顺序抖动的 MCP Server；\n' +
      '3. 区分「空闲超时导致云端 TTL 过期」与「短间隔前缀变动」，给出最小改动优化方案，确保后续长对话 Prompt Cache 命中率稳定保持在 85%+。';
    const ok = await ccCopyText(promptText);
    ccState.cacheBustPromptPreview = { visible: true, text: promptText, copied: ok };
    renderControlCenter();
    document.getElementById('agy-cc-cache-bust-preview')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    showControlCenterToast(ok ? '已复制排障指令，直接粘贴发给 AI 即可自动排查缓存击穿原因' : '排障指令已生成，请在卡片下方点击复制');
    return;
  }

  if (ftype === 'copy_loop_escape_handoff' || finding.ruleId === 'WASTE_AGENT_LOOP') {
    const p = act.payload || {};
    const repFiles = Array.isArray(p.repeatedFiles) ? p.repeatedFiles : [];
    const repCmds = Array.isArray(p.repeatedCommands) ? p.repeatedCommands : [];
    const compCnt = Number(p.compactionEvents || 0);
    const activeConvId = (ccState.serverState && ccState.serverState.activeConversationId) || 'auto';

    ccState.loopHandoffPreview.loading = true;
    renderControlCenter();
    let hRes = { ok: false, data: null };
    try {
      hRes = await ccFetchJson('/api/control-center/toolbox/handoff', {
        method: 'POST',
        body: { convId: activeConvId }
      });
    } catch (_) {
      hRes = { ok: false, data: null };
    } finally {
      ccState.loopHandoffPreview.loading = false;
    }
    const baseText = (hRes.ok && hRes.data && (hRes.data.prompt || hRes.data.summary || hRes.data.text))
      ? (hRes.data.prompt || hRes.data.summary || hRes.data.text)
      : ('# 新对话交接摘要\n- 原会话：' + (vm.activeTitle || '当前任务') + '\n- 当前窗口上下文：' + fmtCompact(vm.ctxTokens) + ' Tokens');

    const guardLines = [
      '## 避坑约束（来自 Token 体检仪死循环审计，请优先遵守）',
      '- 上一会话已触发 ' + Number(p.loopCount || finding.occurrences || 1) + ' 处死循环/异常重试信号（累计浪费 ~' + fmtCompact(Number(finding.wastedTokens || 0)) + ' Tokens）。'
    ];
    if (repFiles.length) guardLines.push('- 禁止无意义重复整文件读取：' + repFiles.join('、') + '（请先定位行号再精确读取）。');
    if (repCmds.length) guardLines.push('- 以下命令此前连续报错，请先分析根因再换方案，禁止原样盲目重试：' + repCmds.join(' ； '));
    if (compCnt > 0) guardLines.push('- 此前高频触发 ' + compCnt + ' 次自动上下文压缩，请小步拆分任务并只输出关键结果。');
    guardLines.push('- 请先用 3 句话确认当前目标与全新排查路径，再动手执行。');

    const fullHandoff = guardLines.join('\n') + '\n\n---\n\n' + baseText;
    const copied = await ccCopyText(fullHandoff);
    ccState.loopHandoffPreview = { visible: true, text: fullHandoff, copied, loading: false };
    ccState.handoffPreview = { visible: true, text: fullHandoff, copied, loading: false };
    renderControlCenter();
    document.getElementById('agy-cc-loop-handoff-preview')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    showControlCenterToast(copied ? '已生成并复制避坑交接摘要，点「+ 新建对话」粘贴即可跳出死循环' : '已生成避坑交接摘要，请在卡片下方点击复制');
    return;
  }

  let res = null;
  let savedDelta = 0;
  let receiptMsg = '';

  if (ftype === 'mcp_set_lazy' || finding.ruleId === 'WASTE_EAGER_MCP') {
    const targetNames = Array.isArray(act.targetServers) ? act.targetServers : [];
    const matchedServers = vm.mcpServers.filter((s) => !s.disabled && (targetNames.includes(s.name) || s.eager));
    if (!matchedServers.length) {
      setControlCenterTab('controls');
      showControlCenterToast('已切换到开关控制页，请检查 MCP 状态');
      return;
    }
    let disabledCount = 0;
    let lazyCount = 0;
    for (let i = 0; i < matchedServers.length; i++) {
      const s = matchedServers[i];
      if (s.eager) {
        const r = await ccFetchJson('/api/control-center/mcp/eager', {
          method: 'POST',
          body: { scope: s.scope, configPath: s.configPath || null, pluginName: s.pluginName || null, serverName: s.name, eager: false, workspaceDir: vm.workspacePath }
        });
        if (r.ok) {
          res = r;
          lazyCount++;
          savedDelta += Math.max(0, Number(r.data?.savedTokensDelta || 0));
        }
      } else {
        const r = await ccFetchJson('/api/control-center/mcp/toggle', {
          method: 'POST',
          body: { scope: s.scope, configPath: s.configPath || null, pluginName: s.pluginName || null, serverName: s.name, disabled: true, workspaceDir: vm.workspacePath }
        });
        if (r.ok) {
          res = r;
          disabledCount++;
          savedDelta += Math.max(0, Number(r.data?.savedTokensDelta || 0));
        }
      }
    }
    if (res && res.ok) {
      const parts = [];
      if (lazyCount > 0) parts.push(lazyCount + ' 个切回 Lazy');
      if (disabledCount > 0) parts.push(disabledCount + ' 个空闲 MCP 已停用');
      receiptMsg = '已写入 mcp_config.json（已备份 .bak）：' + parts.join('、') + (savedDelta > 0 ? ('，每轮省 ~' + fmtCompact(savedDelta) + ' tok') : '') + ' · 新对话/重载后生效';
    }
  } else if (ftype === 'lock_credits_fallback' || finding.ruleId === 'WASTE_BG_AUTOMATION') {
    res = await ccFetchJson('/api/control-center/toolbox/credits-lock', { method: 'POST', body: { lockPaidCredits: true } });
    if (res && res.ok) receiptMsg = '已将付费兜底开关写入 false（已备份 .bak），立即生效';
  } else if (ftype === 'generate_antigravityignore' || finding.ruleId === 'WASTE_DIRTY_CTX') {
    res = await ccFetchJson('/api/control-center/toolbox/ignore', {
      method: 'POST',
      body: { workspaceDir: ccState.ignorePreview.workspacePath || vm.workspacePath || '', previewOnly: false }
    });
    if (res && res.ok) {
      const added = Number(res.data?.addedCount || 0);
      receiptMsg = added > 0
        ? ('已写入 .antigravityignore（新增 ' + added + ' 条黑洞屏蔽规则），后续读取自动拦截')
        : '项目 .antigravityignore 已是最新，后续读取自动拦截大文件与锁文件';
    }
  } else if (ftype === 'set_thinking_level' || finding.ruleId === 'WASTE_OVERTHINK') {
    res = await ccFetchJson('/api/control-center/toolbox/settings', { method: 'POST', body: { autoEcoThinking: true } });
    if (res.ok) {
      ccState.autoEco.enabled = true;
      writeLocalToolboxPrefs(ccState.autoEco);
      evaluateComposerEcoState(document.querySelector('.surface-composer'));
      receiptMsg = '已持久化开启自动省流联动，下轮短句提问（<50 字）立即自动降档';
    }
  } else if (/handoff|long/i.test(ftype)) {
    setControlCenterTab('toolbox');
    showControlCenterToast('已定位到长对话交接工具');
    return;
  } else if (act.endpoint) {
    res = await ccFetchJson(act.endpoint, { method: act.method || 'POST', body: act.payload || {} });
  }

  if (res && res.ok) {
    // 严格仅以真实“每轮节省增量”驱动顶部省流滚动数字，绝不把历史累计浪费误填进每轮节省
    const realPerTurnSaved = Math.max(0, savedDelta || Number(res.data?.savedTokensDelta || 0));
    if (realPerTurnSaved > 0) animateRollingSavings(realPerTurnSaved);
    showControlCenterToast(receiptMsg || ('修复已落盘' + (realPerTurnSaved > 0 ? ('，每轮预计省 ~' + fmtCompact(realPerTurnSaved) + ' Tokens') : '')));
    if (realPerTurnSaved > 0 && window.__AGY_HAKIMI__) {
      window.__AGY_HAKIMI__.celebrateSavings(realPerTurnSaved, finding.title || '一键省流');
    }
    await refreshControlCenterState({ silent: true });
  } else {
    showControlCenterToast('操作未完成：' + ((res && res.error) || '请确认服务状态与工作区路径'));
  }
}

function findMcpServerByKey(sKey) {
  const vm = getControlCenterViewModel();
  return vm.mcpServers.find((x, idx) => String(x.id || (x.scope + ':' + (x.name || idx))) === sKey || x.name === sKey) || null;
}

function getCrudScopeOptions(vm, allowWorkspace) {
  const roots = Array.isArray(ccState.serverState && ccState.serverState.scannedRoots)
    ? ccState.serverState.scannedRoots
    : [];
  const opts = [];
  const seen = new Set();
  for (let i = 0; i < roots.length; i++) {
    const r = roots[i];
    if (!r || !r.scope) continue;
    if (r.scope === 'workspace' && !allowWorkspace) continue;
    if (r.scope === 'workspace' && !vm.workspacePath) continue;
    if (seen.has(r.scope)) continue;
    seen.add(r.scope);
    opts.push({ scope: r.scope, label: r.scopeLabel || fmtScopeZh(r.scope, r) });
  }
  if (!opts.length) {
    opts.push({ scope: 'sandbox', label: '预览版沙盒' });
    opts.push({ scope: 'global', label: '系统全局' });
  }
  if (allowWorkspace && vm.workspacePath && !seen.has('workspace')) {
    opts.push({ scope: 'workspace', label: '当前项目' });
  }
  return opts;
}

function getCrudKindLabel(kind) {
  if (kind === 'mcp') return 'MCP 服务';
  if (kind === 'rule') return 'Rule 规则';
  if (kind === 'skill') return '独立 Skill';
  if (kind === 'plugin') return '插件';
  return '配置项';
}

function ensureCrudSheetState() {
  if (!ccState.crudSheet) {
    ccState.crudSheet = {
      open: false,
      kind: '',
      mode: 'create',
      loading: false,
      saving: false,
      confirmDelete: false,
      error: '',
      data: null
    };
  }
  return ccState.crudSheet;
}

function renderCrudSheet() {
  const sheet = document.getElementById('agy-cc-crud-sheet');
  if (!sheet) return;
  const st = ensureCrudSheetState();
  if (!st.open) {
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    return;
  }

  const vm = getControlCenterViewModel();
  const kindLabel = getCrudKindLabel(st.kind);
  const isCreate = st.mode === 'create';
  const d = st.data || {};
  const canEdit = isCreate || d.canEdit !== false;
  const canDelete = !isCreate && d.canDelete !== false;
  const titleText = (isCreate ? '新增 ' : (canEdit ? '编辑 ' : '查看 ')) + kindLabel;

  let bodyHtml = '';
  if (st.loading) {
    bodyHtml = '<div class="agy-cc-kpi-meta" style="padding:20px 0;text-align:center;">正在读取配置详情…</div>';
  } else {
    const errHtml = st.error ? '<div class="agy-cc-sheet-error">' + escHtml(st.error) + '</div>' : '';
    const scopeOpts = getCrudScopeOptions(vm, st.kind !== 'plugin');
    const selectedScope = d.scope || (scopeOpts[0] && scopeOpts[0].scope) || 'sandbox';
    const scopeFieldHtml = isCreate
      ? '<div class="agy-cc-field">' +
          '<label class="agy-cc-field-label" for="agy-cc-crud-scope">写入作用域</label>' +
          '<select id="agy-cc-crud-scope" class="agy-cc-select" style="width:100%;flex:0 0 auto;">' +
            scopeOpts.map((o) => '<option value="' + escHtml(o.scope) + '"' + (o.scope === selectedScope ? ' selected' : '') + '>' + escHtml(o.label) + '</option>').join('') +
          '</select>' +
        '</div>'
      : (d.displayPath
          ? '<div class="agy-cc-field">' +
              '<div class="agy-cc-field-label"><span>配置路径</span><span class="agy-cc-badge neutral">' + escHtml(d.scopeLabel || fmtScopeZh(d.scope, d)) + '</span></div>' +
              '<div class="agy-cc-sheet-path">' + escHtml(d.displayPath) + '</div>' +
            '</div>'
          : '');

    if (st.kind === 'mcp') {
      const transport = d.transport === 'http' ? 'http' : 'stdio';
      const argsText = Array.isArray(d.args) ? d.args.join('\n') : String(d.argsText || '');
      const envText = d.env && typeof d.env === 'object'
        ? Object.entries(d.env).map(([k, v]) => k + '=' + String(v ?? '')).join('\n')
        : String(d.envText || '');
      const headersText = d.headers && typeof d.headers === 'object' && Object.keys(d.headers).length
        ? JSON.stringify(d.headers, null, 2)
        : String(d.headersText || '');
      const rawJsonText = d.rawConfig ? JSON.stringify(d.rawConfig, null, 2) : '';

      bodyHtml =
        errHtml +
        scopeFieldHtml +
        '<div class="agy-cc-field">' +
          '<label class="agy-cc-field-label" for="agy-cc-crud-name">服务名称 (Server ID)</label>' +
          '<input type="text" id="agy-cc-crud-name" class="agy-cc-input full" value="' + escHtml(d.name || '') + '" placeholder="例如：context7 或 filesystem" ' + (!canEdit ? 'disabled' : '') + ' />' +
        '</div>' +
        '<div class="agy-cc-field">' +
          '<div class="agy-cc-field-label"><span>通信模式</span></div>' +
          '<div class="agy-cc-seg-group">' +
            '<button type="button" class="agy-cc-seg-btn' + (transport === 'stdio' ? ' active' : '') + '" data-cc-act="crud-set-transport" data-transport="stdio"' + (!canEdit ? ' disabled' : '') + '>Stdio 命令行</button>' +
            '<button type="button" class="agy-cc-seg-btn' + (transport === 'http' ? ' active' : '') + '" data-cc-act="crud-set-transport" data-transport="http"' + (!canEdit ? ' disabled' : '') + '>HTTP / SSE</button>' +
          '</div>' +
        '</div>' +
        (transport === 'stdio'
          ? '<div class="agy-cc-field">' +
              '<label class="agy-cc-field-label" for="agy-cc-crud-cmd">启动命令 (command)</label>' +
              '<input type="text" id="agy-cc-crud-cmd" class="agy-cc-input full" value="' + escHtml(d.command || '') + '" placeholder="例如：npx 或 node / uvx" ' + (!canEdit ? 'disabled' : '') + ' />' +
            '</div>' +
            '<div class="agy-cc-field">' +
              '<label class="agy-cc-field-label" for="agy-cc-crud-args">命令参数 (args · 每行一项)</label>' +
              '<textarea id="agy-cc-crud-args" class="agy-cc-sheet-textarea compact" placeholder="-y&#10;@upstash/context7-mcp" ' + (!canEdit ? 'disabled' : '') + '>' + escHtml(argsText) + '</textarea>' +
            '</div>' +
            '<div class="agy-cc-field">' +
              '<label class="agy-cc-field-label" for="agy-cc-crud-env">环境变量 (可选 · KEY=VALUE 每行一项)</label>' +
              '<textarea id="agy-cc-crud-env" class="agy-cc-sheet-textarea compact" placeholder="API_KEY=xxx" ' + (!canEdit ? 'disabled' : '') + '>' + escHtml(envText) + '</textarea>' +
            '</div>'
          : '<div class="agy-cc-field">' +
              '<label class="agy-cc-field-label" for="agy-cc-crud-url">远程服务地址 (url)</label>' +
              '<input type="text" id="agy-cc-crud-url" class="agy-cc-input full" value="' + escHtml(d.url || '') + '" placeholder="https://example.com/mcp" ' + (!canEdit ? 'disabled' : '') + ' />' +
            '</div>' +
            '<div class="agy-cc-field">' +
              '<label class="agy-cc-field-label" for="agy-cc-crud-headers">请求头 JSON (可选)</label>' +
              '<textarea id="agy-cc-crud-headers" class="agy-cc-sheet-textarea compact" placeholder=\'{"Authorization": "Bearer ..."}\' ' + (!canEdit ? 'disabled' : '') + '>' + escHtml(headersText) + '</textarea>' +
            '</div>') +
        '<label class="agy-cc-check-row">' +
          '<input type="checkbox" id="agy-cc-crud-eager" ' + (d.eager ? 'checked' : '') + (!canEdit ? ' disabled' : '') + ' />' +
          '<span>预加载全部工具 Schema (eager · 默认建议关闭以省流)</span>' +
        '</label>' +
        (!isCreate && rawJsonText
          ? '<details class="agy-cc-diag-box" style="margin-top:2px;">' +
              '<summary class="agy-cc-diag-summary">高级 · 查看原始 JSON 配置</summary>' +
              '<div class="agy-cc-diag-body"><pre class="agy-cc-diff-box" style="margin-top:6px;">' + escHtml(rawJsonText) + '</pre></div>' +
            '</details>'
          : '');
    } else if (st.kind === 'rule') {
      const content = String(d.content ?? '');
      const tokEst = estimateLocalMixedTokens(content);
      const isRootDoc = !isCreate && (d.name === 'AGENTS.md' || d.name === 'GEMINI.md') && d.toggleMethod === 'readonly';
      const bombs = Array.isArray(d.inlineBombs) ? d.inlineBombs : [];
      const bombsNotice = bombs.length
        ? '<div class="agy-cc-bomb-box" style="margin-top:0;"><span>💣 检测到 ' + bombs.length + ' 处内联炸弹（~' + escHtml(fmtCompact(Number(d.inlineBombTokens || 0))) + ' tok），建议改写为 <code>@filename</code> 按需引用。</span></div>'
        : '';

      bodyHtml =
        errHtml +
        scopeFieldHtml +
        bombsNotice +
        '<div class="agy-cc-field">' +
          '<label class="agy-cc-field-label" for="agy-cc-crud-filename"><span>规则文件名 (*.md)</span><span class="agy-cc-badge fair" id="agy-cc-crud-tok-badge">~' + escHtml(fmtCompact(tokEst)) + ' tok</span></label>' +
          '<input type="text" id="agy-cc-crud-filename" class="agy-cc-input full" value="' + escHtml(d.name || '') + '" placeholder="例如：code-style.md" ' + (!canEdit || isRootDoc ? 'disabled' : '') + ' />' +
        '</div>' +
        '<div class="agy-cc-field">' +
          '<label class="agy-cc-field-label" for="agy-cc-crud-content">规则正文（Markdown）</label>' +
          '<textarea id="agy-cc-crud-content" class="agy-cc-sheet-textarea" placeholder="# 规则标题&#10;&#10;在此编写始终注入的简洁约束…" ' + (!canEdit ? 'readonly' : '') + '>' + escHtml(content) + '</textarea>' +
          '<span class="agy-cc-field-hint">保存前自动生成 .bak 备份；精简常驻规则可直接降低每轮输入 Token。</span>' +
        '</div>';
    } else if (st.kind === 'skill') {
      const content = String(d.content ?? '');
      const tokEst = estimateLocalMixedTokens(content);
      bodyHtml =
        errHtml +
        scopeFieldHtml +
        '<div class="agy-cc-field-row">' +
          '<div class="agy-cc-field">' +
            '<label class="agy-cc-field-label" for="agy-cc-crud-dirname">目录标识 (Slug)</label>' +
            '<input type="text" id="agy-cc-crud-dirname" class="agy-cc-input full" value="' + escHtml(d.dirName || '') + '" placeholder="my-skill" ' + (!isCreate ? 'disabled' : '') + ' />' +
          '</div>' +
          '<div class="agy-cc-field">' +
            '<label class="agy-cc-field-label" for="agy-cc-crud-skillname">技能名称</label>' +
            '<input type="text" id="agy-cc-crud-skillname" class="agy-cc-input full" value="' + escHtml(d.name || '') + '" placeholder="代码审查助手" />' +
          '</div>' +
        '</div>' +
        (isCreate
          ? '<div class="agy-cc-field">' +
              '<label class="agy-cc-field-label" for="agy-cc-crud-desc">触发描述 (description)</label>' +
              '<input type="text" id="agy-cc-crud-desc" class="agy-cc-input full" value="' + escHtml(d.description || '') + '" placeholder="何时激活此按需技能（一句话）" />' +
            '</div>'
          : '') +
        '<div class="agy-cc-field">' +
          '<label class="agy-cc-field-label" for="agy-cc-crud-content"><span>SKILL.md 正文</span><span class="agy-cc-badge fair" id="agy-cc-crud-tok-badge">~' + escHtml(fmtCompact(tokEst)) + ' tok</span></label>' +
          '<textarea id="agy-cc-crud-content" class="agy-cc-sheet-textarea" placeholder="---&#10;name: my-skill&#10;description: 描述何时触发&#10;---&#10;&#10;# 步骤说明">' + escHtml(content) + '</textarea>' +
          '<span class="agy-cc-field-hint">独立 Skills 按需加载，删除时将安全移入 .skills-trash 以便随时找回。</span>' +
        '</div>';
    } else if (st.kind === 'plugin') {
      const rulesList = Array.isArray(d.rulesList) ? d.rulesList : [];
      const skillsList = Array.isArray(d.skillsList) ? d.skillsList : [];
      const hooks = Array.isArray(d.hooks) ? d.hooks : [];
      const mcps = Array.isArray(d.mcpServerNames) ? d.mcpServerNames : [];

      bodyHtml =
        errHtml +
        scopeFieldHtml +
        '<div class="agy-cc-field-row">' +
          '<div class="agy-cc-field">' +
            '<label class="agy-cc-field-label" for="agy-cc-crud-dirname">插件目录 ID</label>' +
            '<input type="text" id="agy-cc-crud-dirname" class="agy-cc-input full" value="' + escHtml(d.dirName || '') + '" placeholder="my-plugin" ' + (!isCreate ? 'disabled' : '') + ' />' +
          '</div>' +
          '<div class="agy-cc-field">' +
            '<label class="agy-cc-field-label" for="agy-cc-crud-version">版本号</label>' +
            '<input type="text" id="agy-cc-crud-version" class="agy-cc-input full" value="' + escHtml(d.version || '1.0.0') + '" placeholder="1.0.0" />' +
          '</div>' +
        '</div>' +
        '<div class="agy-cc-field">' +
          '<label class="agy-cc-field-label" for="agy-cc-crud-display">显示名称</label>' +
          '<input type="text" id="agy-cc-crud-display" class="agy-cc-input full" value="' + escHtml(d.displayName || d.name || '') + '" placeholder="我的自定义插件" />' +
        '</div>' +
        '<div class="agy-cc-field">' +
          '<label class="agy-cc-field-label" for="agy-cc-crud-desc">插件描述</label>' +
          '<textarea id="agy-cc-crud-desc" class="agy-cc-sheet-textarea compact" placeholder="简要说明该插件包含的能力与用途…">' + escHtml(d.description || '') + '</textarea>' +
        '</div>' +
        (!isCreate
          ? '<div class="agy-cc-sheet-summary">' +
              '<div><strong>插件包含资产：</strong></div>' +
              '<div class="agy-cc-kpi-meta">常驻 Rules：' + (rulesList.length ? escHtml(rulesList.join('、')) : '无') + '</div>' +
              '<div class="agy-cc-kpi-meta">按需 Skills：' + (skillsList.length ? escHtml(skillsList.join('、')) : '无') + '</div>' +
              '<div class="agy-cc-kpi-meta">生命周期 Hooks：' + (hooks.length ? escHtml(hooks.join('、')) : '无') + '</div>' +
              '<div class="agy-cc-kpi-meta">内置 MCP：' + (mcps.length ? escHtml(mcps.join('、')) : '无') + '</div>' +
            '</div>'
          : '<div class="agy-cc-field-hint">将在插件目录生成标准 plugin.json 并自动写入 config.json 启用，无损保留其余配置。</div>');
    }
  }

  let footLeftHtml = '';
  if (!isCreate) {
    if (canDelete) {
      footLeftHtml = st.confirmDelete
        ? '<div style="display:inline-flex;align-items:center;gap:6px;">' +
            '<button type="button" class="agy-cc-btn danger-solid" data-cc-act="crud-delete"' + (st.saving ? ' disabled' : '') + '>' + (st.saving ? '删除中…' : '确认删除') + '</button>' +
            '<button type="button" class="agy-cc-btn" data-cc-act="crud-cancel-delete">取消</button>' +
          '</div>'
        : '<button type="button" class="agy-cc-btn danger-soft" data-cc-act="crud-delete"' + (st.saving ? ' disabled' : '') + '>删除</button>';
    } else {
      footLeftHtml = '<span class="agy-cc-kpi-meta">' + (d.protected ? '核心插件受保护' : '只读 / 受保护') + '</span>';
    }
  }

  sheet.innerHTML =
    '<div class="agy-cc-sheet-head">' +
      '<div class="agy-cc-sheet-head-left">' +
        '<button type="button" class="agy-cc-btn agy-cc-btn-xs" data-cc-act="crud-close">← 返回</button>' +
        '<span class="agy-cc-sheet-title">' + escHtml(titleText) + '</span>' +
      '</div>' +
      '<span class="agy-cc-badge neutral">' + escHtml(kindLabel) + '</span>' +
    '</div>' +
    '<div class="agy-cc-sheet-body">' + bodyHtml + '</div>' +
    '<div class="agy-cc-sheet-foot">' +
      footLeftHtml +
      '<div class="agy-cc-sheet-foot-right">' +
        '<button type="button" class="agy-cc-btn" data-cc-act="crud-close">关闭</button>' +
        (canEdit && !st.loading
          ? '<button type="button" class="agy-cc-btn primary" data-cc-act="crud-save"' + (st.saving ? ' disabled' : '') + '>' + (st.saving ? '保存中…' : (isCreate ? '创建' : '保存')) + '</button>'
          : '') +
      '</div>' +
    '</div>';

  sheet.classList.add('open');
  sheet.setAttribute('aria-hidden', 'false');
}

function closeCrudSheet() {
  const st = ensureCrudSheetState();
  if (!st.open) return false;
  st.open = false;
  st.loading = false;
  st.saving = false;
  st.confirmDelete = false;
  st.error = '';
  st.data = null;
  renderCrudSheet();
  return true;
}

async function openCrudSheetCreate(kind) {
  const vm = getControlCenterViewModel();
  const st = ensureCrudSheetState();
  const scopes = getCrudScopeOptions(vm, kind !== 'plugin');
  const defaultScope = (scopes[0] && scopes[0].scope) || 'sandbox';
  st.open = true;
  st.kind = kind;
  st.mode = 'create';
  st.loading = false;
  st.saving = false;
  st.confirmDelete = false;
  st.error = '';
  if (kind === 'mcp') {
    st.data = { scope: defaultScope, name: '', transport: 'stdio', command: 'npx', args: [], env: {}, url: '', headers: {}, eager: false };
  } else if (kind === 'rule') {
    st.data = { scope: defaultScope, name: '', content: '# 规则标题\n\n- 在此编写简洁、明确的约束。\n' };
  } else if (kind === 'skill') {
    st.data = { scope: defaultScope, dirName: '', name: '', description: '', content: '' };
  } else {
    st.data = { scope: defaultScope, dirName: '', name: '', displayName: '', version: '1.0.0', description: '' };
  }
  renderCrudSheet();
}

async function openCrudSheetEdit(kind, actEl) {
  const vm = getControlCenterViewModel();
  const st = ensureCrudSheetState();
  st.open = true;
  st.kind = kind;
  st.mode = 'edit';
  st.loading = true;
  st.saving = false;
  st.confirmDelete = false;
  st.error = '';
  st.data = null;
  renderCrudSheet();

  let endpoint = '';
  let payload = { workspaceDir: vm.workspacePath };
  if (kind === 'mcp') {
    endpoint = '/api/control-center/mcp/detail';
    payload = {
      ...payload,
      serverName: actEl.dataset.itemName || '',
      scope: actEl.dataset.scope || null,
      pluginName: actEl.dataset.pluginName || null,
      configPath: actEl.dataset.configPath || null
    };
  } else if (kind === 'rule') {
    endpoint = '/api/control-center/rule/detail';
    payload = {
      ...payload,
      ruleId: actEl.dataset.ruleKey || '',
      scope: actEl.dataset.scope || null,
      configPath: actEl.dataset.configPath || null,
      path: actEl.dataset.itemPath || null
    };
  } else if (kind === 'skill') {
    endpoint = '/api/control-center/skill/detail';
    payload = {
      ...payload,
      id: actEl.dataset.skillKey || '',
      scope: actEl.dataset.scope || null,
      configPath: actEl.dataset.configPath || null,
      path: actEl.dataset.itemPath || null
    };
  } else if (kind === 'plugin') {
    endpoint = '/api/control-center/plugin/detail';
    payload = {
      ...payload,
      id: actEl.dataset.pluginKey || '',
      scope: actEl.dataset.scope || null,
      configPath: actEl.dataset.configPath || null,
      path: actEl.dataset.itemPath || null
    };
  }

  const res = await ccFetchJson(endpoint, { method: 'POST', body: payload });
  st.loading = false;
  if (res.ok && res.data && res.data.ok !== false) {
    st.data = res.data;
  } else {
    st.error = (res.data && res.data.error) || res.error || '读取配置详情失败';
    st.data = { canEdit: false, canDelete: false };
  }
  renderCrudSheet();
}

function captureCrudFormDraft() {
  const st = ensureCrudSheetState();
  if (!st.data) st.data = {};
  const scopeEl = document.getElementById('agy-cc-crud-scope');
  if (scopeEl) st.data.scope = scopeEl.value;
  if (st.kind === 'mcp') {
    const nameEl = document.getElementById('agy-cc-crud-name');
    const cmdEl = document.getElementById('agy-cc-crud-cmd');
    const argsEl = document.getElementById('agy-cc-crud-args');
    const envEl = document.getElementById('agy-cc-crud-env');
    const urlEl = document.getElementById('agy-cc-crud-url');
    const headersEl = document.getElementById('agy-cc-crud-headers');
    const eagerEl = document.getElementById('agy-cc-crud-eager');
    if (nameEl) st.data.name = nameEl.value;
    if (cmdEl) st.data.command = cmdEl.value;
    if (argsEl) {
      st.data.argsText = argsEl.value;
      st.data.args = argsEl.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    }
    if (envEl) {
      st.data.envText = envEl.value;
      st.data.env = null;
    }
    if (urlEl) st.data.url = urlEl.value;
    if (headersEl) {
      st.data.headersText = headersEl.value;
      st.data.headers = null;
    }
    if (eagerEl) st.data.eager = eagerEl.checked;
  } else if (st.kind === 'rule') {
    const fnEl = document.getElementById('agy-cc-crud-filename');
    const ctEl = document.getElementById('agy-cc-crud-content');
    if (fnEl) st.data.name = fnEl.value;
    if (ctEl) st.data.content = ctEl.value;
  } else if (st.kind === 'skill') {
    const dnEl = document.getElementById('agy-cc-crud-dirname');
    const nmEl = document.getElementById('agy-cc-crud-skillname');
    const dsEl = document.getElementById('agy-cc-crud-desc');
    const ctEl = document.getElementById('agy-cc-crud-content');
    if (dnEl) st.data.dirName = dnEl.value;
    if (nmEl) st.data.name = nmEl.value;
    if (dsEl) st.data.description = dsEl.value;
    if (ctEl) st.data.content = ctEl.value;
  } else if (st.kind === 'plugin') {
    const dnEl = document.getElementById('agy-cc-crud-dirname');
    const dpEl = document.getElementById('agy-cc-crud-display');
    const vrEl = document.getElementById('agy-cc-crud-version');
    const dsEl = document.getElementById('agy-cc-crud-desc');
    if (dnEl) st.data.dirName = dnEl.value;
    if (dpEl) st.data.displayName = dpEl.value;
    if (vrEl) st.data.version = vrEl.value;
    if (dsEl) st.data.description = dsEl.value;
  }
}

async function submitCrudSheet() {
  captureCrudFormDraft();
  const st = ensureCrudSheetState();
  const vm = getControlCenterViewModel();
  const d = st.data || {};
  const isCreate = st.mode === 'create';
  const scopeVal = (document.getElementById('agy-cc-crud-scope')?.value) || d.scope || 'sandbox';
  st.error = '';

  let endpoint = '';
  let body = null;
  let successMsg = '';

  if (st.kind === 'mcp') {
    const serverName = String(document.getElementById('agy-cc-crud-name')?.value || '').trim();
    const transport = d.transport === 'http' ? 'http' : 'stdio';
    const eager = Boolean(document.getElementById('agy-cc-crud-eager')?.checked);
    const cfg = { transport, eager };
    if (transport === 'stdio') {
      cfg.command = String(document.getElementById('agy-cc-crud-cmd')?.value || '').trim();
      const rawArgs = String(document.getElementById('agy-cc-crud-args')?.value || '');
      cfg.args = rawArgs.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const rawEnv = String(document.getElementById('agy-cc-crud-env')?.value || '');
      const envObj = {};
      for (const line of rawEnv.split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith('#')) continue;
        const eq = t.indexOf('=');
        if (eq > 0) envObj[t.slice(0, eq).trim()] = t.slice(eq + 1).trim();
      }
      cfg.env = envObj;
    } else {
      cfg.url = String(document.getElementById('agy-cc-crud-url')?.value || '').trim();
      const rawHdr = String(document.getElementById('agy-cc-crud-headers')?.value || '').trim();
      if (rawHdr) {
        try {
          const parsed = JSON.parse(rawHdr);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('请求头必须是 JSON 对象');
          }
          cfg.headers = parsed;
        } catch (e) {
          st.error = '请求头 JSON 格式错误：' + String(e && e.message || e);
          renderCrudSheet();
          return;
        }
      } else {
        cfg.headers = {};
      }
    }
    endpoint = '/api/control-center/mcp/upsert';
    body = {
      mode: isCreate ? 'create' : 'update',
      scope: scopeVal,
      serverName,
      originalServerName: isCreate ? null : d.name,
      configPath: isCreate ? null : (d.configPath || null),
      config: cfg,
      workspaceDir: vm.workspacePath
    };
    successMsg = isCreate ? ('已新增 MCP 服务「' + serverName + '」') : ('已保存 MCP 服务「' + serverName + '」');
  } else if (st.kind === 'rule') {
    const filename = String(document.getElementById('agy-cc-crud-filename')?.value || d.name || '').trim();
    const content = String(document.getElementById('agy-cc-crud-content')?.value ?? '');
    endpoint = '/api/control-center/rule/upsert';
    body = {
      mode: isCreate ? 'create' : 'update',
      scope: scopeVal,
      filename,
      originalPath: isCreate ? null : (d.path || null),
      content,
      workspaceDir: vm.workspacePath
    };
    successMsg = isCreate ? ('已新增规则「' + filename + '」') : ('已保存规则「' + filename + '」');
  } else if (st.kind === 'skill') {
    const dirName = String(document.getElementById('agy-cc-crud-dirname')?.value || d.dirName || '').trim();
    const name = String(document.getElementById('agy-cc-crud-skillname')?.value || dirName).trim();
    const description = String(document.getElementById('agy-cc-crud-desc')?.value || '').trim();
    const content = String(document.getElementById('agy-cc-crud-content')?.value ?? '');
    endpoint = '/api/control-center/skill/upsert';
    body = {
      mode: isCreate ? 'create' : 'update',
      scope: scopeVal,
      dirName,
      originalPath: isCreate ? null : (d.path || null),
      name,
      description,
      content,
      workspaceDir: vm.workspacePath
    };
    successMsg = isCreate ? ('已新增 Skill「' + name + '」') : ('已保存 Skill「' + name + '」');
  } else if (st.kind === 'plugin') {
    const dirName = String(document.getElementById('agy-cc-crud-dirname')?.value || d.dirName || '').trim();
    const displayName = String(document.getElementById('agy-cc-crud-display')?.value || dirName).trim();
    const version = String(document.getElementById('agy-cc-crud-version')?.value || '1.0.0').trim();
    const description = String(document.getElementById('agy-cc-crud-desc')?.value || '').trim();
    endpoint = '/api/control-center/plugin/upsert';
    body = {
      mode: isCreate ? 'create' : 'update',
      scope: scopeVal,
      dirName,
      originalPath: isCreate ? null : (d.path || null),
      name: d.name || dirName,
      displayName,
      version,
      description,
      workspaceDir: vm.workspacePath
    };
    successMsg = isCreate ? ('已新增插件「' + displayName + '」') : ('已更新插件「' + displayName + '」');
  }

  st.saving = true;
  renderCrudSheet();
  const res = await ccFetchJson(endpoint, { method: 'POST', body });
  st.saving = false;
  if (res.ok && res.data && res.data.ok !== false) {
    closeCrudSheet();
    await refreshControlCenterState({ silent: true });
    showControlCenterToast(successMsg + '（已自动备份 .bak）');
  } else {
    st.error = (res.data && res.data.error) || res.error || '保存失败，请检查输入';
    renderCrudSheet();
  }
}

async function deleteCrudSheetItem() {
  const st = ensureCrudSheetState();
  const vm = getControlCenterViewModel();
  const d = st.data || {};
  if (!st.confirmDelete) {
    captureCrudFormDraft();
    st.confirmDelete = true;
    renderCrudSheet();
    return;
  }

  let endpoint = '';
  let body = { workspaceDir: vm.workspacePath };
  let label = '';

  if (st.kind === 'mcp') {
    endpoint = '/api/control-center/mcp/delete';
    body = { ...body, scope: d.scope, pluginName: d.pluginName || null, serverName: d.name, configPath: d.configPath || null };
    label = 'MCP 服务「' + (d.name || '') + '」已删除（已留 .bak 备份）';
  } else if (st.kind === 'rule') {
    endpoint = '/api/control-center/rule/delete';
    body = { ...body, ruleId: d.ruleId, scope: d.scope, configPath: d.configPath || null, path: d.path || null };
    label = '规则「' + (d.name || '') + '」已删除（已留 .bak 备份）';
  } else if (st.kind === 'skill') {
    endpoint = '/api/control-center/skill/delete';
    body = { ...body, id: d.id, scope: d.scope, configPath: d.configPath || null, path: d.path || null };
    label = 'Skill「' + (d.name || d.dirName || '') + '」已移入 .skills-trash 回收站';
  } else if (st.kind === 'plugin') {
    endpoint = '/api/control-center/plugin/delete';
    body = { ...body, id: d.id, scope: d.scope, configPath: d.configPath || null, path: d.path || null };
    label = '插件「' + (d.displayName || d.dirName || '') + '」已移入 .plugins-trash 回收站';
  }

  st.saving = true;
  st.error = '';
  renderCrudSheet();
  const res = await ccFetchJson(endpoint, { method: 'POST', body });
  st.saving = false;
  if (res.ok && res.data && res.data.ok !== false) {
    closeCrudSheet();
    await refreshControlCenterState({ silent: true });
    showControlCenterToast(label);
  } else {
    st.confirmDelete = false;
    st.error = (res.data && res.data.error) || res.error || '删除失败';
    renderCrudSheet();
  }
}

async function handleControlCenterAction(actEl, event) {
  const act = actEl.dataset.ccAct;
  if (!act) return;
  const vm = getControlCenterViewModel();

  if (act === 'refresh') {
    await refreshControlCenterState({ refreshQuota: true });
    showControlCenterToast('已完成最新体检扫描');
    return;
  }
  if (act === 'switch-to-pulse') {
    closeControlCenter(false);
    togglePulseSidePanel({ forceOpen: true, switchedFromCc: true });
    return;
  }
  if (act === 'close') {
    closeControlCenter(true);
    return;
  }
  if (act === 'jump-handoff') {
    setControlCenterTab('toolbox');
    return;
  }
  if (act === 'copy-text') {
    const val = actEl.dataset.copyVal || '';
    const ok = await ccCopyText(val);
    showControlCenterToast(ok ? '已复制：' + val.slice(0, 28) : '复制失败');
    return;
  }
  if (act === 'copy-cache-bust-prompt') {
    const ok = await ccCopyText(ccState.cacheBustPromptPreview.text || '');
    ccState.cacheBustPromptPreview.copied = ok;
    renderControlCenter();
    showControlCenterToast(ok ? '已再次复制排障指令' : '复制失败，请手动全选文本框内容复制');
    return;
  }
  if (act === 'close-cache-bust-prompt') {
    ccState.cacheBustPromptPreview.visible = false;
    renderControlCenter();
    return;
  }
  if (act === 'copy-loop-handoff-preview') {
    const ok = await ccCopyText(ccState.loopHandoffPreview.text || '');
    ccState.loopHandoffPreview.copied = ok;
    renderControlCenter();
    showControlCenterToast(ok ? '已再次复制避坑交接摘要' : '复制失败，请手动全选文本框内容复制');
    return;
  }
  if (act === 'close-loop-handoff-preview') {
    ccState.loopHandoffPreview.visible = false;
    renderControlCenter();
    return;
  }
  if (act === 'copy-handoff-preview') {
    const ok = await ccCopyText(ccState.handoffPreview.text || '');
    ccState.handoffPreview.copied = ok;
    renderControlCenter();
    showControlCenterToast(ok ? '已再次复制交接摘要' : '复制失败，请手动全选文本框内容复制');
    return;
  }
  if (act === 'fix-finding') {
    const idx = Number(actEl.dataset.findingIdx);
    await handleFindingFix(vm.findings[idx]);
    return;
  }
  if (act === 'apply-preset') {
    if (event.target instanceof Element && event.target.closest('[data-cc-act="del-preset"]')) return;
    const pid = actEl.dataset.presetId;
    const res = await ccFetchJson('/api/control-center/preset/apply', {
      method: 'POST',
      body: { presetId: pid, workspaceDir: vm.workspacePath }
    });
    if (res.ok) {
      const saved = Math.max(0, Number(res.data?.savedResidentTokensDelta ?? res.data?.savedTokensDelta ?? 0));
      if (ccState.serverState) ccState.serverState.activePresetId = pid;
      await refreshControlCenterState({ silent: true });
      animateRollingSavings(saved);
      const pName = (res.data && res.data.presetName) || actEl.textContent.replace(/×$/, '').trim();
      showControlCenterToast('已切换预设「' + pName + '」');
      if (window.__AGY_HAKIMI__) window.__AGY_HAKIMI__.celebrateSavings(saved, pName);
    } else {
      showControlCenterToast('预设切换失败：' + (res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'del-preset') {
    event.stopPropagation();
    const pid = actEl.dataset.presetId;
    const res = await ccFetchJson('/api/control-center/preset/delete', { method: 'POST', body: { presetId: pid } });
    if (res.ok) {
      showControlCenterToast('已删除自定义预设');
      await refreshControlCenterState({ silent: true });
    }
    return;
  }
  if (act === 'start-save-preset') {
    ccState.savingPreset = true;
    renderControlCenter();
    document.getElementById('agy-cc-new-preset-name')?.focus();
    return;
  }
  if (act === 'cancel-save-preset') {
    ccState.savingPreset = false;
    renderControlCenter();
    return;
  }
  if (act === 'confirm-save-preset') {
    const inp = document.getElementById('agy-cc-new-preset-name');
    const name = (inp ? inp.value : '').trim();
    if (!name) {
      showControlCenterToast('请输入预设名称');
      return;
    }
    const res = await ccFetchJson('/api/control-center/preset/save', {
      method: 'POST',
      body: { name, workspaceDir: vm.workspacePath }
    });
    ccState.savingPreset = false;
    if (res.ok) {
      showControlCenterToast('已保存预设「' + name + '」');
      await refreshControlCenterState({ silent: true });
    } else {
      showControlCenterToast('保存失败：' + (res.error || '服务未就绪'));
      renderControlCenter();
    }
    return;
  }
  if (act === 'expand-mcp-tools') {
    const sKey = actEl.dataset.serverKey;
    if (ccState.expandedServers.has(sKey)) ccState.expandedServers.delete(sKey);
    else ccState.expandedServers.add(sKey);
    renderControlCenter();
    return;
  }
  if (act === 'set-mcp-lazy') {
    const sKey = actEl.dataset.serverKey;
    const srv = findMcpServerByKey(sKey);
    if (!srv) return;
    const res = await ccFetchJson('/api/control-center/mcp/eager', {
      method: 'POST',
      body: { scope: srv.scope, configPath: srv.configPath || null, pluginName: srv.pluginName || null, serverName: srv.name, eager: false, workspaceDir: vm.workspacePath }
    });
    if (res.ok) {
      const saved = Math.max(0, Number(res.data?.savedTokensDelta ?? 0));
      if (saved > 0) animateRollingSavings(saved);
      showControlCenterToast('已切换为 Lazy 按需加载');
      if (saved > 0 && window.__AGY_HAKIMI__) window.__AGY_HAKIMI__.celebrateSavings(saved, 'Lazy 懒加载');
      await refreshControlCenterState({ silent: true });
    } else {
      showControlCenterToast('切换失败：' + (res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'toggle-mcp') {
    if (actEl.dataset.busy === '1') return;
    const sKey = actEl.dataset.serverKey;
    const srv = findMcpServerByKey(sKey);
    if (!srv) return;
    const prevChecked = actEl.getAttribute('aria-checked') === 'true';
    const nextEnabled = !prevChecked;
    actEl.dataset.busy = '1';
    actEl.setAttribute('aria-checked', String(nextEnabled));
    const minWait = new Promise((r) => window.setTimeout(r, 270));
    const [res] = await Promise.all([
      ccFetchJson('/api/control-center/mcp/toggle', {
        method: 'POST',
        body: { scope: srv.scope, configPath: srv.configPath || null, pluginName: srv.pluginName || null, serverName: srv.name, disabled: !nextEnabled, workspaceDir: vm.workspacePath }
      }),
      minWait
    ]);
    delete actEl.dataset.busy;
    if (res.ok) {
      const saved = Math.max(0, Number(res.data?.savedTokensDelta ?? 0));
      if (saved > 0) animateRollingSavings(saved);
      await refreshControlCenterState({ silent: true });
      showControlCenterToast(nextEnabled ? '已启用 MCP 服务' : '已停用 MCP 服务');
    } else {
      if (actEl.isConnected) actEl.setAttribute('aria-checked', String(prevChecked));
      showControlCenterToast('操作失败：' + (res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'toggle-mcp-tool') {
    const sKey = actEl.dataset.serverKey;
    const srv = findMcpServerByKey(sKey);
    if (!srv) return;
    const drawer = actEl.closest('.agy-cc-tools-drawer');
    const checkedTools = drawer
      ? Array.from(drawer.querySelectorAll('input[data-cc-act="toggle-mcp-tool"]:checked')).map((el) => el.dataset.toolName)
      : [];
    const res = await ccFetchJson('/api/control-center/mcp/tools', {
      method: 'POST',
      body: { scope: srv.scope, configPath: srv.configPath || null, pluginName: srv.pluginName || null, serverName: srv.name, enabledTools: checkedTools, workspaceDir: vm.workspacePath }
    });
    if (res.ok) {
      const saved = Math.max(0, Number(res.data?.savedTokensDelta ?? 0));
      if (saved > 0) animateRollingSavings(saved);
      await refreshControlCenterState({ silent: true });
      showControlCenterToast('已更新工具白名单（' + checkedTools.length + ' 项启用）');
    } else {
      showControlCenterToast('更新白名单失败：' + (res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'toggle-rule') {
    if (actEl.dataset.busy === '1') return;
    const rKey = actEl.dataset.ruleKey;
    const prevChecked = actEl.getAttribute('aria-checked') === 'true';
    const nextEnabled = !prevChecked;
    actEl.dataset.busy = '1';
    actEl.setAttribute('aria-checked', String(nextEnabled));
    const minWait = new Promise((r) => window.setTimeout(r, 270));
    const [res] = await Promise.all([
      ccFetchJson('/api/control-center/rule/toggle', {
        method: 'POST',
        body: {
          ruleId: rKey,
          scope: actEl.dataset.scope || null,
          configPath: actEl.dataset.configPath || null,
          path: actEl.dataset.configPath || null,
          enabled: nextEnabled,
          workspaceDir: vm.workspacePath
        }
      }),
      minWait
    ]);
    delete actEl.dataset.busy;
    if (res.ok) {
      const saved = Math.max(0, Number(res.data?.savedTokensDelta ?? 0));
      if (saved > 0) animateRollingSavings(saved);
      await refreshControlCenterState({ silent: true });
      showControlCenterToast(nextEnabled ? '已启用规则' : '已停用规则');
    } else {
      if (actEl.isConnected) actEl.setAttribute('aria-checked', String(prevChecked));
      showControlCenterToast('操作失败：' + (res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'toggle-plugin') {
    if (actEl.dataset.busy === '1') return;
    const pKey = actEl.dataset.pluginKey;
    const prevChecked = actEl.getAttribute('aria-checked') === 'true';
    const nextEnabled = !prevChecked;
    actEl.dataset.busy = '1';
    actEl.setAttribute('aria-checked', String(nextEnabled));
    const minWait = new Promise((r) => window.setTimeout(r, 270));
    const [res] = await Promise.all([
      ccFetchJson('/api/control-center/plugin/toggle', {
        method: 'POST',
        body: {
          kind: 'plugin',
          id: pKey,
          scope: actEl.dataset.scope || null,
          configPath: actEl.dataset.configPath || null,
          path: actEl.dataset.configPath || null,
          enabled: nextEnabled,
          workspaceDir: vm.workspacePath
        }
      }),
      minWait
    ]);
    delete actEl.dataset.busy;
    if (res.ok) {
      const saved = Math.max(0, Number(res.data?.savedTokensDelta ?? 0));
      if (saved > 0) animateRollingSavings(saved);
      await refreshControlCenterState({ silent: true });
      showControlCenterToast(nextEnabled ? '已启用插件' : '已停用插件');
    } else {
      if (actEl.isConnected) actEl.setAttribute('aria-checked', String(prevChecked));
      showControlCenterToast('操作失败：' + (res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'toggle-skill') {
    if (actEl.dataset.busy === '1') return;
    const skKey = actEl.dataset.skillKey;
    const prevChecked = actEl.getAttribute('aria-checked') === 'true';
    const nextEnabled = !prevChecked;
    actEl.dataset.busy = '1';
    actEl.setAttribute('aria-checked', String(nextEnabled));
    const minWait = new Promise((r) => window.setTimeout(r, 270));
    const [res] = await Promise.all([
      ccFetchJson('/api/control-center/plugin/toggle', {
        method: 'POST',
        body: {
          kind: 'skill',
          id: skKey,
          scope: actEl.dataset.scope || null,
          configPath: actEl.dataset.configPath || null,
          path: actEl.dataset.configPath || null,
          enabled: nextEnabled,
          workspaceDir: vm.workspacePath
        }
      }),
      minWait
    ]);
    delete actEl.dataset.busy;
    if (res.ok) {
      const saved = Math.max(0, Number(res.data?.savedTokensDelta ?? 0));
      if (saved > 0) animateRollingSavings(saved);
      await refreshControlCenterState({ silent: true });
      showControlCenterToast(nextEnabled ? '已启用 Skill' : '已停用 Skill');
    } else {
      if (actEl.isConnected) actEl.setAttribute('aria-checked', String(prevChecked));
      showControlCenterToast('操作失败：' + (res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'preview-ignore') {
    const wsInput = document.getElementById('agy-cc-ws-input');
    const workspaceDir = (wsInput ? wsInput.value : '').trim() || vm.workspacePath;
    ccState.ignorePreview.workspacePath = workspaceDir;
    ccState.ignorePreview.loading = true;
    renderControlCenter();
    const res = await ccFetchJson('/api/control-center/toolbox/ignore', {
      method: 'POST',
      body: { workspaceDir, previewOnly: true }
    });
    ccState.ignorePreview.loading = false;
    ccState.ignorePreview.visible = true;
    if (res.ok && res.data) {
      ccState.ignorePreview.diff = res.data.appendedSnippet || res.data.content || '已是最新规则，无需追加。';
      ccState.ignorePreview.addedCount = Number(res.data.addedCount || 0);
    } else {
      ccState.ignorePreview.diff = (res.data && res.data.message) || '请先输入有效的项目根目录路径以预览差异。';
    }
    renderControlCenter();
    return;
  }
  if (act === 'apply-ignore') {
    const wsInput = document.getElementById('agy-cc-ws-input');
    const workspaceDir = (wsInput ? wsInput.value : '').trim() || vm.workspacePath;
    ccState.ignorePreview.workspacePath = workspaceDir;
    const res = await ccFetchJson('/api/control-center/toolbox/ignore', {
      method: 'POST',
      body: { workspaceDir, previewOnly: false }
    });
    if (res.ok && res.data) {
      const cnt = Number(res.data.addedCount ?? 0);
      showControlCenterToast(cnt > 0 ? ('已写入 .antigravityignore，成功屏蔽 ' + cnt + ' 类黑洞条目') : '项目 .antigravityignore 已包含全部推荐规则');
      await refreshControlCenterState({ silent: true });
    } else {
      showControlCenterToast('写入失败：' + ((res.data && res.data.message) || res.error || '请确认项目路径有效'));
    }
    return;
  }
  if (act === 'toggle-auto-eco') {
    if (actEl.dataset.busy === '1') return;
    const next = actEl.getAttribute('aria-checked') !== 'true';
    actEl.dataset.busy = '1';
    actEl.setAttribute('aria-checked', String(next));
    await Promise.all([
      setAutoEcoEnabled(next),
      new Promise((r) => window.setTimeout(r, 270))
    ]);
    delete actEl.dataset.busy;
    return;
  }
  if (act === 'set-long-threshold') {
    const val = Number(actEl.dataset.val) || 100000;
    ccState.autoEco.longConvThreshold = val;
    if (ccState.serverState) {
      if (ccState.serverState.settings) ccState.serverState.settings.longConvThreshold = val;
      if (ccState.serverState.toolbox) ccState.serverState.toolbox.longConvThreshold = val;
      if ('longConvWarning' in ccState.serverState) delete ccState.serverState.longConvWarning;
    }
    writeLocalToolboxPrefs(ccState.autoEco);
    await ccFetchJson('/api/control-center/toolbox/settings', { method: 'POST', body: { longConvThreshold: val } });
    updateControlCenterStatusButton(window.__agyLastTelemetry);
    renderControlCenter();
    showControlCenterToast('长对话提醒阈值已设为 ' + (val / 1000) + 'k');
    return;
  }
  if (act === 'generate-handoff') {
    const activeConvId = (ccState.serverState && ccState.serverState.activeConversationId) || 'auto';
    ccState.handoffPreview.loading = true;
    renderControlCenter();
    let res = { ok: false, data: null };
    try {
      res = await ccFetchJson('/api/control-center/toolbox/handoff', {
        method: 'POST',
        body: { convId: activeConvId }
      });
    } catch (_) {
      res = { ok: false, data: null };
    } finally {
      ccState.handoffPreview.loading = false;
    }
    ccState.handoffPreview.visible = true;
    if (res.ok && res.data && (res.data.prompt || res.data.summary || res.data.text)) {
      ccState.handoffPreview.text = res.data.prompt || res.data.summary || res.data.text;
    } else {
      ccState.handoffPreview.text =
        '# 会话交接摘要（自动生成）\n' +
        '- 原会话标题：' + (vm.activeTitle || '当前任务') + '\n' +
        '- 上下文规模：' + fmtCompact(vm.ctxTokens) + ' Tokens（命中阈值 ' + fmtCompact(vm.longConvThreshold) + '）\n' +
        '- 建议动作：请在新对话中承接当前代码修改与验证结论，避免继续累积历史上下文。';
    }
    ccState.handoffPreview.copied = await ccCopyText(ccState.handoffPreview.text);
    renderControlCenter();
    showControlCenterToast(ccState.handoffPreview.copied ? '交接摘要已生成并复制到剪贴板' : '交接摘要已生成，请在下方点击复制');
    return;
  }
  if (act === 'toggle-truncator') {
    if (actEl.dataset.busy === '1') return;
    const next = actEl.getAttribute('aria-checked') !== 'true';
    actEl.dataset.busy = '1';
    actEl.setAttribute('aria-checked', String(next));
    ccState.autoEco.terminalTruncator = next;
    writeLocalToolboxPrefs(ccState.autoEco);
    await Promise.all([
      ccFetchJson('/api/control-center/toolbox/settings', { method: 'POST', body: { terminalTruncateEnabled: next, terminalTruncator: next } }),
      new Promise((r) => window.setTimeout(r, 270))
    ]);
    delete actEl.dataset.busy;
    renderControlCenter();
    showControlCenterToast(next ? '已开启终端报错智能截断器' : '已关闭终端报错智能截断器');
    return;
  }
  if (act === 'compress-copy-stack') {
    const ta = document.getElementById('agy-cc-truncator-input');
    const raw = ta ? ta.value : ccState.truncatorInput;
    ccState.truncatorInput = raw;
    const out = truncateTerminalStack(raw);
    if (!out.text) {
      showControlCenterToast('请先粘贴需要压缩的报错堆栈');
      return;
    }
    if (ta) ta.value = out.text;
    ccState.truncatorInput = out.text;
    const ok = await ccCopyText(out.text);
    showControlCenterToast(ok ? ('已压缩并复制（保留 ' + out.keptLines + '/' + out.origLines + ' 行）') : '压缩完成');
    renderControlCenter();
    return;
  }
  if (act === 'lock-credits') {
    const res = await ccFetchJson('/api/control-center/toolbox/credits-lock', { method: 'POST', body: { lockPaidCredits: true } });
    if (res.ok) {
      showControlCenterToast('已安全锁定付费额度兜底');
      await refreshControlCenterState({ silent: true });
    } else {
      showControlCenterToast('锁定失败：' + (res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'reset-audit-baseline') {
    const prevScore = Number(vm.healthScore || 0);
    const domTitle = detectActiveConversationTitleFromDom();
    const res = await ccFetchJson('/api/control-center/audit/baseline', {
      method: 'POST',
      body: { action: 'reset', convId: 'auto', convTitle: domTitle }
    });
    if (res.ok) {
      await refreshControlCenterState({ silent: true });
      const nextVm = getControlCenterViewModel();
      showControlCenterToast('已重置体检基线：旧历史已归档，从此轮起监测新浪费（可随时恢复全历史）');
      if (Number(nextVm.healthScore || 0) > prevScore && window.__AGY_HAKIMI__) {
        if (typeof window.__AGY_HAKIMI__.celebrate === 'function') {
          window.__AGY_HAKIMI__.celebrate('spin', '基线已重置，轻装再出发！');
        } else if (typeof window.__AGY_HAKIMI__.celebrateSavings === 'function') {
          window.__AGY_HAKIMI__.celebrateSavings(0, '基线重置');
        }
      }
    } else {
      showControlCenterToast('重置基线失败：' + ((res.data && res.data.message) || res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'clear-audit-baseline') {
    const domTitle = detectActiveConversationTitleFromDom();
    const res = await ccFetchJson('/api/control-center/audit/baseline', {
      method: 'POST',
      body: { action: 'clear', convId: 'auto', convTitle: domTitle }
    });
    if (res.ok) {
      await refreshControlCenterState({ silent: true });
      showControlCenterToast('已恢复显示本会话完整历史账单');
    } else {
      showControlCenterToast('恢复全历史失败：' + ((res.data && res.data.message) || res.error || '服务未就绪'));
    }
    return;
  }
  if (act === 'jump-official-sync') {
    setControlCenterTab('controls');
    renderControlCenter();
    const card = document.getElementById('agy-cc-official-sync-card-controls');
    if (card && typeof card.scrollIntoView === 'function') {
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
  }
  if (act === 'dismiss-official-sync') {
    if (!ccState.officialSync) ccState.officialSync = { dismissed: true };
    ccState.officialSync.dismissed = true;
    if (vm && vm.officialSync && vm.officialSync.signature && typeof writeOfficialSyncDismissSig === 'function') {
      writeOfficialSyncDismissSig(vm.officialSync.signature);
    }
    renderControlCenter();
    showControlCenterToast('已隐藏提醒，后续随时可在「省流工具箱」底部同步原版配置');
    return;
  }
  if (act === 'sync-official-apply') {
    if (typeof executeOfficialSyncToPreview === 'function') {
      await executeOfficialSyncToPreview(vm);
    }
    return;
  }
  if (act === 'sync-official-copy-ai') {
    if (!ccState.officialSync) ccState.officialSync = {};
    const rem = (ccState.officialSync.remainingPlugins && ccState.officialSync.remainingPlugins.length)
      ? ccState.officialSync.remainingPlugins
      : ((vm && vm.officialSync && vm.officialSync.pending && vm.officialSync.pending.plugins) || []);
    const promptText = ccState.officialSync.fallbackPrompt || (typeof buildOfficialSyncAiPrompt === 'function' ? buildOfficialSyncAiPrompt(rem) : '');
    ccState.officialSync.fallbackPrompt = promptText;
    const ok = await ccCopyText(promptText);
    ccState.officialSync.promptCopied = ok;
    renderControlCenter();
    showControlCenterToast(ok ? '已复制 AI 无损同步指令，直接发送给你的 AI 即可 10 秒完成！' : '已生成指令，请手动全选复制');
    return;
  }
  if (act === 'sync-official-copy-cli') {
    const cmd = (ccState.officialSync && ccState.officialSync.cliCmd) || (typeof buildOfficialSyncCliCmd === 'function' ? buildOfficialSyncCliCmd() : '');
    const ok = await ccCopyText(cmd);
    showControlCenterToast(ok ? '已复制终端一键同步命令' : '请手动复制终端命令');
    return;
  }
  if (act === 'check-kit-update') {
    showControlCenterToast('正在检查工作台套件最新版本…');
    try {
      if (typeof callUpdaterApi !== 'function') {
        showControlCenterToast('本地更新服务暂未就绪，请稍后重试');
        return;
      }
      const nextSt = await callUpdaterApi('/check', 'POST');
      if (nextSt && typeof nextSt === 'object') {
        window.__agyUpdateState = nextSt;
        try {
          if (nextSt.available && nextSt.latestVersion && typeof localStorage !== 'undefined') {
            localStorage.removeItem(UPDATE_DISMISS_STORE);
          }
        } catch (_) {}
        if (typeof syncSidebarUpdatePill === 'function') syncSidebarUpdatePill();
        if (nextSt.available) {
          showControlCenterToast('发现新版本 v' + nextSt.latestVersion + '，正在打开更新面板');
          if (typeof openUpdatePopover === 'function') openUpdatePopover(actEl);
        } else if (nextSt.error) {
          showControlCenterToast('检查更新失败：' + nextSt.error);
        } else {
          showControlCenterToast('当前已是最新版本 v' + (nextSt.currentVersion || (typeof AGY_KIT_META !== 'undefined' && AGY_KIT_META && AGY_KIT_META.version) || '1.4'));
        }
      }
    } catch (_) {
      showControlCenterToast('连接本地更新服务失败，请稍后重试');
    }
    return;
  }
  if (act === 'sync-official-recheck') {
    if (ccState.officialSync) {
      ccState.officialSync.error = '';
      ccState.officialSync.summary = '';
      ccState.officialSync.fallbackPrompt = '';
      ccState.officialSync.dismissed = false;
    }
    await refreshControlCenterState({ silent: false });
    showControlCenterToast('已重新扫描原版与预览版配置差异');
    return;
  }
  if (act === 'crud-clear-search') {
    if (!ccState.controlsFilter) ccState.controlsFilter = { query: '', scope: 'all' };
    ccState.controlsFilter.query = '';
    renderSingleControlCenterPanel('controls', getControlCenterViewModel());
    document.getElementById('agy-cc-controls-search')?.focus();
    return;
  }
  if (act === 'crud-set-scope') {
    if (!ccState.controlsFilter) ccState.controlsFilter = { query: '', scope: 'all' };
    ccState.controlsFilter.scope = actEl.dataset.scopeVal || 'all';
    renderSingleControlCenterPanel('controls', getControlCenterViewModel());
    return;
  }
  if (act === 'crud-open-create') {
    await openCrudSheetCreate(actEl.dataset.crudKind || 'mcp');
    return;
  }
  if (act === 'crud-open-edit') {
    await openCrudSheetEdit(actEl.dataset.crudKind || 'mcp', actEl);
    return;
  }
  if (act === 'crud-close') {
    closeCrudSheet();
    return;
  }
  if (act === 'crud-set-transport') {
    captureCrudFormDraft();
    const st = ensureCrudSheetState();
    if (st.data) st.data.transport = actEl.dataset.transport === 'http' ? 'http' : 'stdio';
    renderCrudSheet();
    return;
  }
  if (act === 'crud-save') {
    await submitCrudSheet();
    return;
  }
  if (act === 'crud-delete') {
    await deleteCrudSheetItem();
    return;
  }
  if (act === 'crud-cancel-delete') {
    const st = ensureCrudSheetState();
    st.confirmDelete = false;
    renderCrudSheet();
    return;
  }
}

function ensureControlCenterDrawer() {
  let drawer = document.getElementById('agy-cc-drawer');
  if (drawer) return drawer;

  drawer = document.createElement('aside');
  drawer.id = 'agy-cc-drawer';
  drawer.className = 'agy-cc-drawer notranslate';
  drawer.inert = true;
  drawer.style.setProperty('--agy-cc-tab-idx', '0');
  drawer.setAttribute('aria-label', 'Token 体检与控制中心');
  drawer.innerHTML =
    '<div class="agy-cc-switch-sheen" aria-hidden="true"></div>' +
    '<header class="agy-cc-head">' +
      '<div class="agy-cc-head-top">' +
        '<div class="agy-cc-title-wrap">' +
          '<span class="agy-cc-logo" aria-hidden="true">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/>' +
              '<path d="M2 12h4"/><path d="M18 12h4"/><circle cx="12" cy="12" r="4"/>' +
            '</svg>' +
          '</span>' +
          '<div class="agy-cc-title-text">' +
            '<div class="agy-cc-title-row">' +
              '<span class="agy-cc-title">Token 体检与控制中心</span>' +
              '<button type="button" class="agy-cc-ver-badge" data-cc-act="check-kit-update" title="点击立即检查 Antigravity Studio Kit 更新">v' + escHtml((typeof AGY_KIT_META !== 'undefined' && AGY_KIT_META && AGY_KIT_META.version) ? AGY_KIT_META.version : '1.4') + '</button>' +
            '</div>' +
            '<span class="agy-cc-sub">只读账本审计 · 开关精准治理</span>' +
          '</div>' +
        '</div>' +
        '<div class="agy-cc-head-actions">' +
          '<button type="button" class="agy-cc-icon-btn switch-win" data-cc-act="switch-to-pulse" aria-label="切换到 Gemini 额度与上下文看板" title="切换到 Gemini 额度与上下文看板">额度看板 ⇄</button>' +
          '<button type="button" class="agy-cc-icon-btn refresh-only" data-cc-act="refresh" aria-label="刷新体检数据" title="重新扫描本地配置与实时配额">↻</button>' +
          '<button type="button" class="agy-cc-icon-btn close" data-cc-act="close" title="关闭面板 (Esc)">关闭</button>' +
        '</div>' +
      '</div>' +
      '<div class="agy-cc-savings-ticker is-collapsed">' +
        '<span>本次切换预计每轮节省 ~</span>' +
        '<strong class="agy-cc-save-num" id="agy-cc-save-num">0</strong>' +
        '<span>Tokens</span>' +
      '</div>' +
    '</header>' +
    '<div class="agy-cc-diet-banner">' +
      '<span class="agy-cc-diet-text">当前对话较长，点此一键生成交接摘要</span>' +
      '<button type="button" class="agy-cc-btn" data-cc-act="jump-handoff">前往生成摘要 →</button>' +
    '</div>' +
    '<nav class="agy-cc-nav-bar">' +
      '<div class="agy-cc-tabs">' +
        '<span class="agy-cc-tab-indicator" aria-hidden="true"></span>' +
        '<button type="button" class="agy-cc-tab-btn active" data-cc-tab="overview"><span>体检总览</span><span class="agy-cc-tab-badge" style="display:none">0</span></button>' +
        '<button type="button" class="agy-cc-tab-btn" data-cc-tab="controls"><span>开关控制</span></button>' +
        '<button type="button" class="agy-cc-tab-btn" data-cc-tab="toolbox"><span>省流工具箱</span></button>' +
      '</div>' +
      '<div class="agy-cc-nav-meta">' +
        '<span class="agy-cc-view-pill">视图 · 体检总览</span>' +
        '<span class="agy-cc-nav-status">准备就绪</span>' +
      '</div>' +
    '</nav>' +
    '<div class="agy-cc-body">' +
      '<div class="agy-cc-track">' +
        '<div class="agy-cc-tab-panel active" data-cc-panel="overview"></div>' +
        '<div class="agy-cc-tab-panel" data-cc-panel="controls"></div>' +
        '<div class="agy-cc-tab-panel" data-cc-panel="toolbox"></div>' +
      '</div>' +
    '</div>' +
    '<div id="agy-cc-crud-sheet" class="agy-cc-crud-sheet" aria-hidden="true"></div>';

  drawer.addEventListener('click', (e) => {
    const tabBtn = e.target instanceof Element ? e.target.closest('.agy-cc-tab-btn') : null;
    if (tabBtn && tabBtn.dataset.ccTab) {
      e.stopPropagation();
      setControlCenterTab(tabBtn.dataset.ccTab);
      return;
    }
    const actEl = e.target instanceof Element ? e.target.closest('[data-cc-act]') : null;
    if (actEl && actEl.tagName !== 'INPUT') {
      e.stopPropagation();
      void handleControlCenterAction(actEl, e);
    }
  });
  drawer.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'agy-cc-ws-select') {
      e.stopPropagation();
      const chosen = e.target.value || '';
      if (chosen) {
        ccState.ignorePreview.workspacePath = chosen;
        ccState.ignorePreview.userEdited = true;
        ccState.ignorePreview.visible = false;
        const wsInput = document.getElementById('agy-cc-ws-input');
        if (wsInput) wsInput.value = chosen;
      }
      return;
    }
    const actEl = e.target instanceof Element ? e.target.closest('input[data-cc-act]') : null;
    if (actEl) {
      e.stopPropagation();
      void handleControlCenterAction(actEl, e);
    }
  });
  drawer.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'agy-cc-truncator-input') {
      ccState.truncatorInput = e.target.value;
    } else if (e.target && e.target.id === 'agy-cc-ws-input') {
      ccState.ignorePreview.workspacePath = e.target.value;
      ccState.ignorePreview.userEdited = true;
    } else if (e.target && e.target.id === 'agy-cc-controls-search') {
      if (!ccState.controlsFilter) ccState.controlsFilter = { query: '', scope: 'all' };
      ccState.controlsFilter.query = e.target.value;
      renderSingleControlCenterPanel('controls', getControlCenterViewModel());
    } else if (e.target && e.target.id === 'agy-cc-crud-content') {
      const tokEl = document.getElementById('agy-cc-crud-tok-badge');
      if (tokEl) tokEl.textContent = '~' + fmtCompact(estimateLocalMixedTokens(e.target.value)) + ' tok';
    }
  });

  document.body.appendChild(drawer);
  return drawer;
}

function ensureControlCenterModal() {
  return ensureControlCenterDrawer();
}

function isSignedOutLoginScreen() {
  if (document.querySelector('.surface-composer')) return false;
  if (document.querySelector('[data-testid="conversation-row-sidebar"], div[role="navigation"]')) return false;
  const root = document.getElementById('root') || document.body;
  if (!root) return false;
  const txt = (root.innerText || '').slice(0, 1200);
  return /Welcome to Antigravity|Use Business Account|Continue with Google|使用\s*Google\s*账号继续|Sign in to Antigravity|登录遇到问题/i.test(txt);
}

function syncSignedOutOverlayCleanup() {
  const loggedOut = isSignedOutLoginScreen();
  const stage = document.getElementById('hakimi-muse-stage');
  const sayNode = document.getElementById('hakimi-say');
  if (loggedOut) {
    if (ccState.isOpen) closeControlCenter(false);
    closePulseViews(false);
    if (typeof closeInlineAskPopover === 'function') {
      try { closeInlineAskPopover(); } catch (_) {}
    }
    if (stage && stage.style.display !== 'none') stage.style.display = 'none';
    if (sayNode && sayNode.style.display !== 'none') sayNode.style.display = 'none';
    if (!ccState.wasLoggedOut) {
      ccState.wasLoggedOut = true;
      ccState.serverState = null;
      ccState.hasAttemptedFetch = false;
      ccState.lastPanelHtml = { overview: '', controls: '', toolbox: '' };
      ccState.cacheBustPromptPreview = { visible: false, text: '', copied: false };
      ccState.loopHandoffPreview = { visible: false, text: '', copied: false, loading: false };
      ccState.handoffPreview = { visible: false, text: '', copied: false, loading: false };
      window.__agyLastTelemetry = null;
    }
    return true;
  }
  if (ccState.wasLoggedOut) {
    ccState.wasLoggedOut = false;
    if (stage && stage.style.display === 'none') stage.style.display = '';
    void loadToolboxSettingsOnce(true);
  }
  return false;
}

function openControlCenter(tab, opts) {
  if (typeof syncSignedOutOverlayCleanup === 'function' && syncSignedOutOverlayCleanup()) return false;
  closePulseViews(false);
  const existed = Boolean(document.getElementById('agy-cc-drawer'));
  const drawer = ensureControlCenterDrawer();
  const prevTab = ccState.activeTab;
  if (tab && CC_TABS.includes(tab)) ccState.activeTab = tab;
  ccState.isOpen = true;
  ccState.openedAt = Date.now();
  ccState.lastObservedConvTitle = detectActiveConversationTitleFromDom() || ccState.lastObservedConvTitle || '';
  drawer.inert = false;

  const statusBtn = document.getElementById('agy-cc-status-btn');
  if (statusBtn) {
    statusBtn.classList.add('open');
    statusBtn.setAttribute('aria-expanded', 'true');
  }

  // Render active tab immediately (0ms if cached); defer the other 2 tabs until slide-in finishes
  renderControlCenter({ activeOnly: true });
  setControlCenterTab(ccState.activeTab, { silent: true });

  window.clearTimeout(ccState.deferredPanelsTimer);
  ccState.deferredPanelsTimer = window.setTimeout(() => {
    ccState.deferredPanelsTimer = 0;
    if (!ccState.isOpen) return;
    const vm = getControlCenterViewModel();
    for (let i = 0; i < CC_TABS.length; i++) {
      const t = CC_TABS[i];
      if (t !== ccState.activeTab) {
        renderSingleControlCenterPanel(t, vm);
      }
    }
  }, 220);

  if (!existed) {
    void drawer.offsetWidth;
  }
  window.requestAnimationFrame(() => {
    if (!ccState.isOpen) return;
    drawer.classList.add('open');
    if ((opts && opts.switchedFromPulse) || (tab && tab !== prevTab)) {
      triggerControlCenterSwitchFeedback('tab');
    } else {
      triggerControlCenterSheen();
    }
  });

  void refreshControlCenterState({ silent: Boolean(ccState.serverState) });
  return true;
}

function closeControlCenter(restoreFocus) {
  const drawer = document.getElementById('agy-cc-drawer');
  if (!drawer || (!ccState.isOpen && !drawer.classList.contains('open'))) return false;
  closeCrudSheet();
  ccState.isOpen = false;
  window.clearTimeout(ccState.deferredPanelsTimer);
  ccState.deferredPanelsTimer = 0;
  window.clearTimeout(ccState.convSwitchTimer);
  ccState.convSwitchTimer = 0;
  window.clearTimeout(ccState.convSwitchFollowupTimer);
  ccState.convSwitchFollowupTimer = 0;
  window.clearTimeout(ccState.viewPillTimer);
  ccState.viewPillTimer = 0;
  window.clearTimeout(ccState.sheenTimer);
  ccState.sheenTimer = 0;
  window.clearTimeout(ccState.subPulseTimer);
  ccState.subPulseTimer = 0;
  ccState.subPulseUntil = 0;
  drawer.classList.remove('open');
  drawer.inert = true;
  const statusBtn = document.getElementById('agy-cc-status-btn');
  if (statusBtn) {
    statusBtn.classList.remove('open');
    statusBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) statusBtn.focus({ preventScroll: true });
  }
  return true;
}

function toggleControlCenter(tab) {
  const drawer = document.getElementById('agy-cc-drawer');
  if (drawer && (ccState.isOpen || drawer.classList.contains('open'))) {
    closeControlCenter(true);
    return false;
  }
  return openControlCenter(tab || 'overview');
}

// --- Auto-Eco Thinking Depth Slider Logic ---

function markAutoEcoManualOverride() {
  ccState.autoEco.manualOverride = true;
}

async function setAutoEcoEnabled(nextEnabled) {
  ccState.autoEco.enabled = Boolean(nextEnabled);
  if (!ccState.autoEco.enabled) {
    ccState.autoEco.suggestion = 'normal';
    ccState.autoEco.manualOverride = false;
  }
  writeLocalToolboxPrefs(ccState.autoEco);
  updateControlCenterStatusButton(window.__agyLastTelemetry);
  const composer = document.querySelector('.surface-composer');
  if (composer) evaluateComposerEcoState(composer);
  const openPop = document.querySelector('.agy-model-popover');
  if (openPop) syncAutoEcoToModelPopover(openPop);
  await Promise.all([
    ccFetchJson('/api/control-center/toolbox/settings', {
      method: 'POST',
      body: { autoEcoThinking: ccState.autoEco.enabled }
    }),
    new Promise((r) => window.setTimeout(r, 270))
  ]);
  if (ccState.isOpen) renderControlCenter();
  showControlCenterToast(ccState.autoEco.enabled ? '思考滑块自动省流联动已开启' : '思考滑块自动省流联动已关闭');
}

function applyNativeRangeValue(inp, nextVal) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (!setter) return;
  setter.call(inp, String(nextVal));
  inp.dispatchEvent(new Event('input', { bubbles: true }));
  inp.dispatchEvent(new Event('change', { bubbles: true }));
  syncNativeRangeProgress(inp);
}

function syncAutoEcoToModelPopover(pop) {
  if (!pop) return;
  let bar = pop.querySelector('#agy-eco-slider-bar');
  if (!ccState.autoEco.enabled) {
    if (bar) bar.remove();
    return;
  }

  const hasSlider = Boolean(pop.querySelector('input[type="range"], [role="slider"]'));
  if (hasSlider && !bar) {
    bar = document.createElement('div');
    bar.id = 'agy-eco-slider-bar';
    bar.className = 'notranslate';
    bar.dataset.agyOwn = '1';
    bar.innerHTML = '<span class="agy-eco-bar-txt"></span><button type="button">关闭</button>';
    bar.querySelector('button').addEventListener('click', (e) => {
      e.stopPropagation();
      void setAutoEcoEnabled(false);
    });
    pop.appendChild(bar);
  }
  if (bar) {
    const txt = bar.querySelector('.agy-eco-bar-txt');
    const msg = ccState.autoEco.suggestion === 'eco'
      ? '🌱 自动省流：当前短消息建议低/中档'
      : '🌱 思考自动省流已开启（长句/深度词自动恢复）';
    if (txt && txt.textContent !== msg) txt.textContent = msg;
  }

  if (ccState.autoEco.manualOverride) return;

  const rangeInp = pop.querySelector('input[type="range"]');
  if (rangeInp) {
    const min = Number(rangeInp.min === '' ? 0 : rangeInp.min);
    const max = Number(rangeInp.max === '' ? 100 : rangeInp.max);
    const cur = Number(rangeInp.value === '' ? min : rangeInp.value);
    const ecoTarget = max <= 5
      ? Math.min(max, min + 1)
      : Math.round(min + (max - min) * 0.25);

    if (ccState.autoEco.suggestion === 'eco' && cur > ecoTarget) {
      if (ccState.autoEco.savedRangeVal === null) ccState.autoEco.savedRangeVal = cur;
      ccState.autoEco.autoLowered = true;
      applyNativeRangeValue(rangeInp, ecoTarget);
    } else if (ccState.autoEco.suggestion !== 'eco' && ccState.autoEco.autoLowered && ccState.autoEco.savedRangeVal !== null) {
      const restore = ccState.autoEco.savedRangeVal;
      ccState.autoEco.autoLowered = false;
      ccState.autoEco.savedRangeVal = null;
      applyNativeRangeValue(rangeInp, restore);
    }
    return;
  }

  const ariaThumb = pop.querySelector('[role="slider"][aria-valuenow]');
  if (ariaThumb) {
    const min = Number(ariaThumb.getAttribute('aria-valuemin') ?? 0);
    const max = Number(ariaThumb.getAttribute('aria-valuemax') ?? 3);
    const cur = Number(ariaThumb.getAttribute('aria-valuenow'));
    if (!Number.isFinite(cur) || max <= min) return;
    const ecoTarget = max <= 5 ? Math.min(max, min + 1) : Math.round(min + (max - min) * 0.25);
    const step = Math.max(1, Number(ariaThumb.getAttribute('aria-step') || 1));

    if (ccState.autoEco.suggestion === 'eco' && cur > ecoTarget) {
      if (ccState.autoEco.savedRangeVal === null) ccState.autoEco.savedRangeVal = cur;
      ccState.autoEco.autoLowered = true;
      const steps = Math.min(12, Math.max(1, Math.round((cur - ecoTarget) / step)));
      for (let i = 0; i < steps; i++) {
        ariaThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      }
    } else if (ccState.autoEco.suggestion !== 'eco' && ccState.autoEco.autoLowered && ccState.autoEco.savedRangeVal !== null) {
      const restore = ccState.autoEco.savedRangeVal;
      ccState.autoEco.autoLowered = false;
      ccState.autoEco.savedRangeVal = null;
      const delta = restore - cur;
      const key = delta >= 0 ? 'ArrowRight' : 'ArrowLeft';
      const steps = Math.min(12, Math.abs(Math.round(delta / step)));
      for (let i = 0; i < steps; i++) {
        ariaThumb.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      }
    }
  }
}

function readComposerInputText(composer) {
  if (!composer) return '';
  const ta = composer.querySelector('textarea');
  if (ta && typeof ta.value === 'string') return ta.value;
  const ce = composer.querySelector('[contenteditable="true"]');
  if (ce) return ce.textContent || '';
  return '';
}

function evaluateComposerEcoState(composer) {
  if (!composer) return;
  const raw = readComposerInputText(composer);
  const trimmed = raw.trim();
  const len = trimmed.length;
  if (len === 0) {
    ccState.autoEco.manualOverride = false;
    ccState.autoEco.autoLowered = false;
    ccState.autoEco.savedRangeVal = null;
    ccState.autoEco.suggestion = 'normal';
  } else if (ccState.autoEco.enabled) {
    if (len < 50 && !DEEP_THINK_KW_RX.test(trimmed)) {
      ccState.autoEco.suggestion = 'eco';
    } else if (len >= 80 || DEEP_THINK_KW_RX.test(trimmed)) {
      ccState.autoEco.suggestion = 'deep';
    }
  } else {
    ccState.autoEco.suggestion = 'normal';
  }

  const modelBtn = findComposerModelButton(composer);
  if (modelBtn) {
    if (ccState.autoEco.enabled && ccState.autoEco.suggestion === 'eco') {
      modelBtn.setAttribute('data-agy-eco-active', '1');
      if (!modelBtn.dataset.agyOrigTitle) modelBtn.dataset.agyOrigTitle = modelBtn.title || '';
      modelBtn.title = '省流档位建议：低/中（短消息自动省流已开启）';
    } else {
      modelBtn.removeAttribute('data-agy-eco-active');
      if (modelBtn.dataset.agyOrigTitle !== undefined) {
        modelBtn.title = modelBtn.dataset.agyOrigTitle;
      }
    }
  }
  updateControlCenterStatusButton(window.__agyLastTelemetry);
  const openPop = document.querySelector('.agy-model-popover');
  if (openPop) syncAutoEcoToModelPopover(openPop);
}

function bindAutoEcoComposer(composer) {
  if (!composer || composer.dataset.agyEcoBound === '1') return;
  composer.dataset.agyEcoBound = '1';
  const scheduleEval = () => {
    window.clearTimeout(ccState.autoEco.debounceTimer);
    ccState.autoEco.debounceTimer = window.setTimeout(() => {
      evaluateComposerEcoState(composer);
    }, 280);
  };
  composer.addEventListener('input', scheduleEval, { passive: true });
  composer.addEventListener('keyup', scheduleEval, { passive: true });
}


function findThemeButtonHost() {
  // Windows renders a custom frameless menu bar; macOS uses the native OS menu bar
  // so we fall back cleanly to the right-side pane titlebar toolbar or top-left logo bar.
  const winMenuBar = document.querySelector('[data-testid="title-menu-bar"]');
  if (winMenuBar) return { container: winMenuBar, position: 'append' };

  const paneToolbar = document.querySelector('[data-testid="pane-titlebar-toolbar"]');
  if (paneToolbar) return { container: paneToolbar, position: 'prepend' };

  const openEditorBtn = document.querySelector(
    '[data-testid="open-editor-empty"], [data-testid="open-editor-single"], [data-testid="open-editor-multi"]'
  );
  if (openEditorBtn && openEditorBtn.parentElement) {
    return { container: openEditorBtn.parentElement, position: 'before', ref: openEditorBtn };
  }

  const logoTrigger = document.querySelector('[data-testid="app-logo-menu-trigger"]');
  if (logoTrigger && logoTrigger.parentElement) {
    return { container: logoTrigger.parentElement, position: 'append' };
  }
  return null;
}

function mountCodexRingAndTopTheme() {
  for (const oldId of ['agy-theme-switch', 'agy-theme-tip', 'agy-theme-switch-style', 'agy-theme-switcher-host', 'agy-token-telemetry-style', 'agy-composer-top-strip', 'agy-token-telemetry-bar']) {
    const el = document.getElementById(oldId);
    if (el) el.remove();
  }

  let st = document.getElementById('agy-custom-ui-style');
  if (!st) {
    st = document.createElement('style');
    st.id = 'agy-custom-ui-style';
    document.head.appendChild(st);
  }
  if (st.textContent !== CUSTOM_UI_CSS) st.textContent = CUSTOM_UI_CSS;

  // 1. Mount Bottom-Bar Tri-Metric Telemetry Strip right next to Model Trigger (fallback: left of Permissions button)
  const composer = document.querySelector('.surface-composer');
  if (composer) {
    bindComposerResizeObserver(composer);
    const modelBtn = decorateComposerModelTrigger(composer);
    let mountHost = null;
    let mountRef = null;

    if (modelBtn && modelBtn.parentElement) {
      let hostEl = modelBtn;
      while (
        hostEl.parentElement &&
        hostEl.parentElement !== composer &&
        hostEl.parentElement.children.length === 1
      ) {
        hostEl = hostEl.parentElement;
      }
      if (hostEl.parentElement) {
        mountHost = hostEl.parentElement;
        mountRef = hostEl.nextElementSibling;
      }
    }

    if (!mountHost) {
      const permAnchor = findPermissionButtonInComposer(composer);
      if (permAnchor && permAnchor.parentElement) {
        mountHost = permAnchor.parentElement;
        mountRef = permAnchor;
      }
    }

    if (mountHost) {
      let ctxBtn = document.getElementById('agy-codex-ctx-btn');
      if (!ctxBtn) {
        ctxBtn = document.createElement('button');
        ctxBtn.id = 'agy-codex-ctx-btn';
        ctxBtn.type = 'button';
        ctxBtn.className = 'notranslate';
        ctxBtn.setAttribute('aria-label', '查看上下文占用与 5 小时/每周模型配额');
        ctxBtn.setAttribute('aria-controls', 'agy-pulse-drawer');
        ctxBtn.setAttribute('aria-expanded', String(document.getElementById('agy-pulse-drawer')?.classList.contains('open') === true));
        ctxBtn.innerHTML =
          '<span class="agy-tm-metric agy-ctx-item" data-level="normal" title="上下文窗口占用">' +
            '<svg class="agy-tm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/>' +
              '<path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13"/>' +
              '<path d="M4.5 12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8"/>' +
            '</svg>' +
            '<span class="agy-tm-val agy-ctx-val">0%</span>' +
          '</span>' +
          '<span class="agy-tm-metric agy-q5h-item is-hidden" data-level="normal" title="5 小时配额余量">' +
            '<svg class="agy-tm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<circle cx="12" cy="12" r="8.5"/>' +
              '<polyline points="12 7.5 12 12 15.2 13.8"/>' +
            '</svg>' +
            '<span class="agy-tm-val agy-q5h-val">--%</span>' +
          '</span>' +
          '<span class="agy-tm-metric agy-qwk-item is-hidden" data-level="normal" title="每周配额余量">' +
            '<svg class="agy-tm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/>' +
              '<line x1="8" y1="3" x2="8" y2="6.5"/>' +
              '<line x1="16" y1="3" x2="16" y2="6.5"/>' +
              '<line x1="3.5" y1="10" x2="20.5" y2="10"/>' +
            '</svg>' +
            '<span class="agy-tm-val agy-qwk-val">--%</span>' +
          '</span>';

        ctxBtn.addEventListener('mouseenter', () => {
          if (document.getElementById('agy-pulse-drawer')?.classList.contains('open')) return;
          window.clearTimeout(popHideTimer);
          let pop = document.getElementById('agy-codex-ctx-popover');
          if (!pop) {
            pop = document.createElement('div');
            pop.id = 'agy-codex-ctx-popover';
            pop.className = 'notranslate';
            pop.innerHTML = '<div id="agy-codex-ctx-content"></div><button type="button" class="pulse-close" aria-label="关闭速览">关闭</button>';
            pop.querySelector('.pulse-close').addEventListener('click', () => closePulseViews(true));
            pop.addEventListener('mouseenter', () => window.clearTimeout(popHideTimer));
            pop.addEventListener('mouseleave', () => {
              popHideTimer = window.setTimeout(() => pop.classList.remove('open'), 150);
            });
            document.body.appendChild(pop);
          }
          renderCodexPopoverContent(window.__agyLastTelemetry);
          pop.classList.add('open');
          positionCodexPopover();
        });

        ctxBtn.addEventListener('mouseleave', () => {
          const pop = document.getElementById('agy-codex-ctx-popover');
          if (pop) {
            popHideTimer = window.setTimeout(() => pop.classList.remove('open'), 170);
          }
        });

        ctxBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          togglePulseSidePanel();
        });
      }

      if (ctxBtn !== mountRef && (ctxBtn.parentElement !== mountHost || ctxBtn.nextElementSibling !== mountRef)) {
        mountHost.insertBefore(ctxBtn, mountRef || null);
      }

      let ccBtn = document.getElementById('agy-cc-status-btn');
      if (!ccBtn) {
        ccBtn = document.createElement('button');
        ccBtn.id = 'agy-cc-status-btn';
        ccBtn.type = 'button';
        ccBtn.className = 'notranslate';
        ccBtn.setAttribute('aria-label', '打开或关闭 Token 体检与控制中心');
        ccBtn.setAttribute('aria-controls', 'agy-cc-drawer');
        ccBtn.setAttribute('aria-expanded', String(document.getElementById('agy-cc-drawer')?.classList.contains('open') === true));
        ccBtn.innerHTML =
          '<span class="agy-cc-dot" data-grade="good"></span>' +
          '<span class="agy-cc-cache"><span class="agy-cc-cache-lbl">缓存 </span><span class="agy-cc-cache-val">--%</span></span>' +
          '<span class="agy-cc-sep">·</span>' +
          '<span class="agy-cc-quota">配额 --%</span>' +
          '<span class="agy-cc-eco-pill is-hidden">省流</span>' +
          '<span class="agy-cc-diet-pill is-hidden">减肥</span>';
        ccBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleControlCenter('overview');
        });
      }
      if (ccBtn.parentElement !== mountHost || ctxBtn.nextElementSibling !== ccBtn) {
        mountHost.insertBefore(ccBtn, ctxBtn.nextSibling);
      }
      bindAutoEcoComposer(composer);
      if (typeof updateControlCenterStatusButton === 'function') {
        updateControlCenterStatusButton(window.__agyLastTelemetry);
      }
      if (window.__agyLastTelemetry) updateTelemetryUI(window.__agyLastTelemetry);
    }
  }
  decorateModelPopovers();
  void loadToolboxSettingsOnce(false);

  // 2. Mount Topbar Theme Switcher Pill (Windows title-menu-bar & macOS pane-titlebar-toolbar)
  const themeHost = findThemeButtonHost();
  if (themeHost && themeHost.container) {
    let btn = document.getElementById('agy-inline-theme-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'agy-inline-theme-btn';
      btn.type = 'button';
      btn.className = 'notranslate';
      btn.title = '点击打开主题、炫酷壁纸、通透度与法天象地菜单（右键同样可展开）';
      btn.innerHTML = '<span class="agy-tb-dot"></span><span class="agy-tb-label">晨光画布</span><span class="agy-tb-caret" title="展开主题与壁纸设置">▾</span>';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openThemeMenu(btn);
      });
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openThemeMenu(btn);
      });
    }
    if (btn.parentElement !== themeHost.container) {
      if (themeHost.position === 'before' && themeHost.ref && themeHost.ref.parentElement === themeHost.container) {
        themeHost.container.insertBefore(btn, themeHost.ref);
      } else if (themeHost.position === 'prepend' && themeHost.container.firstChild) {
        themeHost.container.insertBefore(btn, themeHost.container.firstChild);
      } else {
        themeHost.container.appendChild(btn);
      }
    }
    btn.style.marginRight = themeHost.position === 'prepend' || themeHost.position === 'before' ? '6px' : '0';
    btn.style.marginLeft = themeHost.position === 'append' ? '6px' : '0';
    applyThemeMode(readThemeMode());
  }

  if (!window.__agyTelemetryStarted) {
    window.__agyTelemetryStarted = true;
    connectTelemetryStream();
  }
  syncSidebarUpdatePill();
}

// ==================== Part 5: Zero-Jank 120fps Observers & Public API ====================

function ensureObserver() {
  if (window.__AGY_I18N_OBS__) return;
  window.__AGY_I18N_OBS__ = true;

  // Dedicated ultra-cheap observer on body class ONLY -> replaces expensive html:has(body.theme-dark)
  const darkObs = new MutationObserver(() => syncDarkAttribute());
  darkObs.observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: false });

  let mountCheckQueued = false;
  function runLightweightMountCheck() {
    mountCheckQueued = false;
    if (syncSignedOutOverlayCleanup()) return;
    syncHakimiStateThrottled(false);
    const composer = document.querySelector('.surface-composer');
    const composerChanged = composer && composer !== lastObservedComposer;
    const needsRing = composer && (!document.getElementById('agy-codex-ctx-btn') || !document.getElementById('agy-cc-status-btn'));
    const themeBtn = document.getElementById('agy-inline-theme-btn');
    const needsTheme = Boolean(findThemeButtonHost()) && (!themeBtn || !themeBtn.isConnected);
    if (needsRing || needsTheme) {
      mountCodexRingAndTopTheme();
    } else if (composerChanged) {
      bindComposerResizeObserver(composer);
    }
    if (composer) decorateComposerModelTrigger(composer);
    decorateModelPopovers();
    scheduleSyncModelBadges();
    tryTriggerStageEntrance();
    scheduleWallpaperShellSync(360);
    scheduleControlCenterConvSync();
    if (window.__agyUpdateState && window.__agyUpdateState.available && !document.getElementById('agy-kit-update-wrap')) {
      syncSidebarUpdatePill();
    }
  }

  window.addEventListener('resize', () => {
    syncComposerBarDensity();
    scheduleWallpaperShellSync(260);
  }, { passive: true });
  window.addEventListener('focus', () => {
    syncActiveConversationNow({ forceRefresh: ccState.isOpen });
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      syncActiveConversationNow({ forceRefresh: ccState.isOpen });
    }
  }, { passive: true });
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t || isOwnControlElement(t)) return;
    const clickedRow = t.closest('[data-testid="conversation-row-sidebar"]');
    if (clickedRow) {
      const rowTitle = extractSidebarRowTitle(clickedRow);
      scheduleControlCenterConvSync({ fromClick: true, explicitTitle: rowTitle });
      return;
    }
    if (t.closest('div[role="navigation"]')) {
      scheduleControlCenterConvSync({ fromClick: true });
    }
  }, { passive: true, capture: true });

  // Lightweight visibility-gated heartbeat so Hakimi busy/sprint transitions NEVER stall
  if (!window.__AGY_HAKIMI_HEARTBEAT__) {
    window.__AGY_HAKIMI_HEARTBEAT__ = window.setInterval(() => {
      if (document.hidden) return;
      if (syncSignedOutOverlayCleanup()) return;
      syncHakimiStateNow();
      checkLiveDomStallForSupervisor();
      scheduleControlCenterConvSync();
    }, 850);
  }

  const observer = new MutationObserver((mutations) => {
    let structuralChanged = false;
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      const targetEl = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!targetEl || isOwnControlElement(targetEl)) continue;

      // Fast-skip streaming assistant responses, code blocks, and editors before any work!
      const excluded = isExcludedElement(targetEl);
      if (m.type === 'characterData') {
        if (!excluded) enqueueTranslateNode(m.target);
        continue;
      }

      if (m.type === 'childList') {
        if (m.addedNodes && m.addedNodes.length) {
          structuralChanged = true;
          if (!excluded) {
            for (let j = 0; j < m.addedNodes.length; j++) {
              enqueueTranslateNode(m.addedNodes[j]);
            }
          }
        } else if (m.removedNodes && m.removedNodes.length) {
          structuralChanged = true;
        }
        continue;
      }

      if (m.type === 'attributes') {
        if (m.attributeName === 'data-testid') structuralChanged = true;
        if (!excluded && (m.attributeName === 'aria-label' || m.attributeName === 'placeholder' || m.attributeName === 'title')) {
          enqueueTranslateNode(m.target);
        }
      }
    }

    if (structuralChanged && !mountCheckQueued) {
      mountCheckQueued = true;
      window.requestAnimationFrame(runLightweightMountCheck);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-testid', 'aria-label', 'placeholder', 'title']
  });
}

window.__AGY_THEME__ = {
  set: (m) => applyThemeMode(m),
  get: () => readThemeMode(),
  list: () => VALID_THEMES.slice(),
  setWallpaper: (w) => applyWallpaperMode(w),
  getWallpaper: () => readWallpaperMode(),
  listWallpapers: () => VALID_WALLPAPERS.slice(),
  setWallpaperAlpha: (a) => applyWallpaperAlpha(a),
  pickWallpaper: () => openCustomWallpaperPicker(),
  syncWallpaperShells: () => syncWallpaperShellTransparency(),
  debugWallpaper: () => {
    const bg = document.getElementById('agy-wallpaper-layer');
    const img = document.getElementById(wpActiveSlot === 0 ? 'agy-wallpaper-img' : 'agy-wallpaper-img-alt') || document.getElementById('agy-wallpaper-img');
    const veil = document.getElementById('agy-wallpaper-veil');
    return {
      mode: readWallpaperMode(),
      attr: document.documentElement.getAttribute('data-agy-wallpaper'),
      theme: document.documentElement.getAttribute('data-agy-theme'),
      dark: document.documentElement.getAttribute('data-agy-dark'),
      alpha: readWallpaperAlpha(),
      hasLiveCustom: Boolean(liveCustomWallpaperUrl),
      imgComplete: Boolean(img && img.complete),
      imgSize: img ? [img.naturalWidth, img.naturalHeight] : [0, 0],
      layerOpacity: bg ? window.getComputedStyle(bg).opacity : null,
      veilOpacity: veil ? window.getComputedStyle(veil).opacity : null,
      shells: document.querySelectorAll('[data-agy-wp-shell="1"]').length,
      sides: document.querySelectorAll('[data-agy-wp-side="1"]').length,
    };
  },
  wuhun: () => triggerHakimiWuhunRage(true),
  setWuhunEnabled: (v) => applyWuhunEnabled(v),
  getWuhunEnabled: () => readWuhunEnabled(),
  supervise: (kind) => triggerSupervisorDemo(kind || 'slap'),
  setSupervisorEnabled: (v) => applySupervisorEnabled(v),
  getSupervisorEnabled: () => readSupervisorEnabled(),
  syncModelBadges: () => syncConversationModelBadges(),
  setAmbient: (v) => applyAmbientEnabled(v),
  getAmbient: () => readAmbientEnabled(),
  debugAmbient: () => ({
    fpsEstimate: Math.round(ambientState.fpsEstimate * 10) / 10,
    scale: ambientState.scale,
    ribbonCount: ambientState.ribbons.length,
    orbCount: ambientState.orbs.length,
    energy: Math.round(ambientState.energy * 100) / 100,
    running: ambientState.running,
    lowPerf: ambientState.lowPerf,
    emaDrawMs: Math.round(ambientState.emaDrawMs * 100) / 100,
  }),
  openPulse: () => togglePulseSidePanel(),
  closeInlineAsk: () => closeInlineAskPopover(),
  openControlCenter: (tab = 'overview') => openControlCenter(tab),
  closeControlCenter: () => closeControlCenter(true),
  toggleControlCenter: (tab = 'overview') => toggleControlCenter(tab),
};

window.__AGY_I18N__ = {
  refresh() {
    syncDarkAttribute();
    applyWallpaperMode(readWallpaperMode());
    scan(document.body);
    ensureObserver();
    mountCodexRingAndTopTheme();
    mountMuseHakimi();
    mountInlineAskEngine();
    scheduleLayoutMuseStage();
  },
  translate: translateText,
};

function tryTriggerStageEntrance() {
  if (window.__agyStageEntered) return true;
  const hasNav = Boolean(document.querySelector('div[role="navigation"]'));
  const hasComposer = Boolean(document.querySelector('.surface-composer'));
  if (!hasNav || !hasComposer) return false;
  window.__agyStageEntered = true;
  document.documentElement.classList.add('agy-stage-entering');
  window.setTimeout(() => {
    document.documentElement.classList.remove('agy-stage-entering');
  }, 1000);
  return true;
}

if (!tryTriggerStageEntrance()) {
  window.setTimeout(() => {
    if (!window.__agyStageEntered) {
      window.__agyStageEntered = true;
      document.documentElement.classList.add('agy-stage-entering');
      window.setTimeout(() => {
        document.documentElement.classList.remove('agy-stage-entering');
      }, 1000);
    }
  }, 2500);
}
try {
  if (!localStorage.getItem(WP_GEN_STORE)) {
    const prevWp = localStorage.getItem(WP_STORE);
    if (prevWp !== 'custom' && prevWp !== 'none') {
      localStorage.setItem(WP_STORE, isDarkMode() ? 'obsidian-silk' : 'mist-jade');
    }
    localStorage.setItem(WP_GEN_STORE, '1');
  }
} catch (_) {}
const AUTO_UPD_CHECK_KEY = 'agy-auto-upd-check-at:v1';
const AUTO_UPD_CHECK_COOLDOWN_MS = 90 * 1000;
const AUTO_UPD_POLL_MS = 2 * 60 * 1000;
function triggerSoftUpdateCheck() {
  if (document.hidden) return;
  if (!normalizeTelemetryPort(window.__agyUpdaterPort) || !window.__agyUpdaterToken) return;
  const now = Date.now();
  const stateAt = Number((window.__agyUpdateState && window.__agyUpdateState.checkedAt) || 0);
  let lastAuto = 0;
  try { lastAuto = Number(localStorage.getItem(AUTO_UPD_CHECK_KEY) || 0); } catch (_) {}
  if (now - Math.max(stateAt, lastAuto) < AUTO_UPD_CHECK_COOLDOWN_MS) return;
  try { localStorage.setItem(AUTO_UPD_CHECK_KEY, String(now)); } catch (_) {}
  void callUpdaterApi('/check?soft=1', 'POST').then((st) => {
    if (st && typeof window.__agySetUpdateState === 'function') window.__agySetUpdateState(st);
  }).catch(() => {});
}
function startAutoUpdateWatcher() {
  if (window.__agyAutoUpdWatcherStarted) return;
  window.__agyAutoUpdWatcherStarted = true;
  window.setTimeout(triggerSoftUpdateCheck, 3000);
  window.setInterval(triggerSoftUpdateCheck, AUTO_UPD_POLL_MS);
  window.setInterval(() => {
    if (!document.hidden && window.__agyUpdateState && window.__agyUpdateState.available) {
      maybeAutoApplyHotUpdate();
    }
  }, 20000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) triggerSoftUpdateCheck();
  });
  window.addEventListener('focus', triggerSoftUpdateCheck);
}
syncDarkAttribute();
applyThemeMode(readThemeMode());
applyWallpaperMode(readWallpaperMode());
hydrateCustomWallpaperFromIDB();
scan(document.body);
ensureObserver();
mountCodexRingAndTopTheme();
mountMuseHakimi();
mountInlineAskEngine();
scheduleSyncModelBadges();
startAutoUpdateWatcher();

return 'AGY_MUSE_PULSE_V3_120FPS_OK';
