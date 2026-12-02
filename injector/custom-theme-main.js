'use strict';

// Antigravity Studio Kit — main-process theme, localization, telemetry & SHA-256 verified GitHub Release updater.
// Injected into app.asar/dist/custom-theme-main.js by patch_asar_stable.py / mac-preview/build_preview.py.
//
// Design notes:
//  - attach() is called from dist/utils.js createWindow() BEFORE win.loadURL(),
//    so the 'dom-ready' listener is registered before the first navigation.
//  - Checks user-editable ~/.gemini/antigravity/custom_theme/app first (for instant
//    Cmd+R / Ctrl+R hot-reload and 1-click in-app hot updates), then falls back to
//    bundled ../../community-preview-assets.
//  - Discovers local gemini-pulse runtime.json ({ port, token }) (with port.txt fallback).
//  - Checks GitHub Releases at most once every 30 minutes (ETag 304 cached on disk) and serves a
//    token-authenticated loopback control endpoint for in-app update status & SHA-256
//    verified hot updates.

const { ipcMain, shell } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const https = require('node:https');

const USER_ASSET_DIR = path.join(os.homedir(), '.gemini', 'antigravity', 'custom_theme', 'app');
const BUNDLED_ASSET_DIR = path.resolve(__dirname, '../../community-preview-assets');
const assetDirs = [USER_ASSET_DIR, BUNDLED_ASSET_DIR];

const CUSTOM_ROOT_DIR = path.join(os.homedir(), '.gemini', 'antigravity', 'custom_theme');
const UPDATE_CACHE_FILE = path.join(CUSTOM_ROOT_DIR, 'update-cache.json');
const USER_PREFS_FILE = path.join(CUSTOM_ROOT_DIR, 'user-prefs.json');

const TELEMETRY_DIR = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'gemini-pulse', 'sidecars', 'pulse');
const TELEMETRY_RUNTIME_FILE = path.join(TELEMETRY_DIR, 'runtime.json');
const TELEMETRY_PORT_FILE = path.join(TELEMETRY_DIR, 'port.txt');

const CHANNEL = 'custom-theme:set-mode:v1';
const INJECTOR_VERSION = 5;
const MAX_PREFS_BYTES = 16 * 1024; // 16 KB max for user-prefs.json POST payload
const MAX_WALLPAPER_BYTES = 25 * 1024 * 1024; // 25 MB max for custom wallpaper binary
const VALID_THEMES = new Set(['codex', 'claude', 'google', 'off']);
const VALID_WALLPAPERS = new Set([
    'hakimi-dream',
    'hakimi-sky',
    'obsidian-silk',
    'glacier-glass',
    'amber-dune',
    'mist-jade',
    'custom',
    'none',
]);
const LEGACY_WP_MAP = {
    'cyber-sakura': 'obsidian-silk',
    'starlight-aurora': 'glacier-glass',
    'crimson-eclipse': 'amber-dune',
    'cloud-atelier': 'mist-jade',
};
const WALLPAPER_EXT_TO_MIME = {
    png: 'image/png',
    jpg: 'image/jpeg',
    webp: 'image/webp',
    gif: 'image/gif',
    avif: 'image/avif',
    bmp: 'image/bmp',
    svg: 'image/svg+xml',
};
const ALLOWED_WALLPAPER_MIMES = new Set(Object.values(WALLPAPER_EXT_TO_MIME));
const CUSTOM_WALLPAPER_FILE_RE = /^custom-wallpaper\.(png|jpg|webp|gif|avif|bmp|svg)$/;
const UPDATE_CHECK_TTL_MS = 30 * 60 * 1000; // 30 minutes (ETag 304 costs 0 GitHub API quota)
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const ALLOWED_DOWNLOAD_HOSTS = new Set([
    'github.com',
    'api.github.com',
    'objects.githubusercontent.com',
    'release-assets.githubusercontent.com',
    'raw.githubusercontent.com',
]);
const ALLOWED_ORIGIN_RE = /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i;
const ALLOWED_HOST_RE = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i;

const attached = new WeakSet();
const activeContents = new Set();
let ipcReady = false;

let knownTelemetry = { port: null, token: '' };
let portWatch = null;
let watchDebounce = null;
let retryTimer = null;
let retryStep = 0;
const RETRY_DELAYS = [500, 1000, 1500, 2000, 3000, 5000, 5000, 5000];

// Ephemeral loopback control server for in-app update actions (strict token + Origin/Host check)
let updaterServer = null;
let updaterPort = null;
const updaterToken = crypto.randomBytes(24).toString('hex');
const updaterTokenBuf = Buffer.from(updaterToken, 'utf8');
let updateState = null;
let pendingUpdateCheck = null;
let updatePollTimer = null;
let updateApplying = false;

function ensureIpc() {
    if (ipcReady) return;
    ipcReady = true;
    try {
        ipcMain.handle(CHANNEL, () => 'paper');
    } catch (_) {
        // Channel already registered - harmless.
    }
}

function readAsset(name) {
    for (const dir of assetDirs) {
        try {
            const file = path.join(dir, name);
            if (fs.existsSync(file)) {
                return fs.readFileSync(file, 'utf8');
            }
        } catch (error) {
            console.error('[agy-theme] read asset:', error.message);
        }
    }
    return null;
}

function readLocalKitMeta() {
    const fallback = {
        version: '1.2.0',
        injectorVersion: INJECTOR_VERSION,
        repo: 'cool-boy2024/antigravity-studio-kit',
        channel: 'github-releases',
    };
    try {
        const raw = readAsset('kit-meta.json');
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        const repo = typeof parsed.repo === 'string' && REPO_RE.test(parsed.repo.trim())
            ? parsed.repo.trim()
            : fallback.repo;
        const version = typeof parsed.version === 'string' && parsed.version.trim()
            ? parsed.version.trim().replace(/^v/i, '')
            : fallback.version;
        return {
            version,
            injectorVersion: Number(parsed.injectorVersion || INJECTOR_VERSION),
            repo,
            channel: parsed.channel || 'github-releases',
        };
    } catch (_) {
        return fallback;
    }
}

function parseSemver(v) {
    const m = String(v || '').trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function isNewerVersion(remoteVer, localVer) {
    const a = parseSemver(remoteVer);
    const b = parseSemver(localVer);
    if (!a || !b) return false;
    for (let i = 0; i < 3; i++) {
        if (a[i] > b[i]) return true;
        if (a[i] < b[i]) return false;
    }
    return false;
}

function httpsGet(urlStr, { timeoutMs = 8000, maxBytes = 4 * 1024 * 1024, redirects = 5, etag = '' } = {}) {
    return new Promise((resolve, reject) => {
        let parsed;
        try {
            parsed = new URL(urlStr);
        } catch (err) {
            reject(err);
            return;
        }
        if (parsed.protocol !== 'https:' || !ALLOWED_DOWNLOAD_HOSTS.has(parsed.hostname.toLowerCase())) {
            reject(new Error(`Blocked download host: ${parsed.hostname}`));
            return;
        }
        const headers = {
            'User-Agent': 'antigravity-studio-kit-updater/1.2',
            'Accept': parsed.hostname === 'api.github.com' ? 'application/vnd.github+json' : '*/*',
        };
        if (etag) headers['If-None-Match'] = etag;
        const req = https.get(
            {
                hostname: parsed.hostname,
                port: parsed.port || 443,
                path: parsed.pathname + parsed.search,
                headers,
                timeout: timeoutMs,
            },
            (res) => {
                if (res.statusCode === 304) {
                    res.resume();
                    resolve({ statusCode: 304, body: Buffer.alloc(0), etag: res.headers.etag || etag });
                    return;
                }
                if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                    res.resume();
                    if (redirects <= 0) {
                        reject(new Error('Too many redirects'));
                        return;
                    }
                    const nextUrl = new URL(res.headers.location, urlStr).toString();
                    httpsGet(nextUrl, { timeoutMs, maxBytes, redirects: redirects - 1 }).then(resolve, reject);
                    return;
                }
                if (res.statusCode < 200 || res.statusCode >= 300) {
                    res.resume();
                    reject(new Error(`HTTP ${res.statusCode}`));
                    return;
                }
                const chunks = [];
                let total = 0;
                res.on('data', (chunk) => {
                    total += chunk.length;
                    if (total > maxBytes) {
                        req.destroy(new Error('Response exceeded size limit'));
                        return;
                    }
                    chunks.push(chunk);
                });
                res.on('end', () => resolve({
                    statusCode: res.statusCode,
                    body: Buffer.concat(chunks),
                    etag: res.headers.etag || '',
                }));
            }
        );
        req.on('timeout', () => req.destroy(new Error('Request timed out')));
        req.on('error', reject);
    });
}

async function httpsGetBuffer(urlStr, timeoutMs = 8000, maxBytes = 4 * 1024 * 1024) {
    const res = await httpsGet(urlStr, { timeoutMs, maxBytes });
    return res.body;
}

function loadUpdateCache() {
    try {
        if (!fs.existsSync(UPDATE_CACHE_FILE)) return null;
        return JSON.parse(fs.readFileSync(UPDATE_CACHE_FILE, 'utf8'));
    } catch (_) {
        return null;
    }
}

function saveUpdateCache(data) {
    try {
        fs.mkdirSync(CUSTOM_ROOT_DIR, { recursive: true });
        const tmp = UPDATE_CACHE_FILE + `.tmp.${process.pid}`;
        fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
        fs.renameSync(tmp, UPDATE_CACHE_FILE);
    } catch (_) {}
}

function atomicWriteFile(targetPath, data, encoding) {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    const tmp = `${targetPath}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
    try {
        if (encoding) {
            fs.writeFileSync(tmp, data, encoding);
        } else {
            fs.writeFileSync(tmp, data);
        }
        fs.renameSync(tmp, targetPath);
    } catch (err) {
        try {
            if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
        } catch (_) {}
        throw err;
    }
}

function detectImageFormat(buf) {
    if (!Buffer.isBuffer(buf) || buf.length < 2) return null;

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buf.length >= 8 &&
        buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47 &&
        buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A
    ) {
        return { ext: 'png', mime: 'image/png' };
    }

    // JPEG: FF D8 FF
    if (buf.length >= 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) {
        return { ext: 'jpg', mime: 'image/jpeg' };
    }

    // GIF: GIF87a / GIF89a
    if (buf.length >= 6) {
        const hdr6 = buf.subarray(0, 6).toString('ascii');
        if (hdr6 === 'GIF87a' || hdr6 === 'GIF89a') {
            return { ext: 'gif', mime: 'image/gif' };
        }
    }

    // WebP: RIFF....WEBP
    if (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
        return { ext: 'webp', mime: 'image/webp' };
    }

    // AVIF: ISO BMFF ftyp box with avif / avis brand
    if (buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp') {
        const boxSize = buf.readUInt32BE(0);
        const scanEnd = Math.min(buf.length, boxSize >= 12 ? Math.min(boxSize, 128) : 64);
        const major = buf.subarray(8, 12).toString('ascii');
        if (major === 'avif' || major === 'avis') {
            return { ext: 'avif', mime: 'image/avif' };
        }
        for (let off = 16; off + 4 <= scanEnd; off += 4) {
            const brand = buf.subarray(off, off + 4).toString('ascii');
            if (brand === 'avif' || brand === 'avis') {
                return { ext: 'avif', mime: 'image/avif' };
            }
        }
    }

    // BMP: BM
    if (buf[0] === 0x42 && buf[1] === 0x4D) {
        return { ext: 'bmp', mime: 'image/bmp' };
    }

    // SVG: UTF-8 text without NUL bytes starting with <svg after optional XML/comment/doctype prolog
    if (buf.indexOf(0) === -1) {
        let head = buf.subarray(0, Math.min(buf.length, 4096)).toString('utf8');
        if (head.charCodeAt(0) === 0xFEFF) head = head.slice(1);
        head = head.trimStart();
        for (let i = 0; i < 8; i++) {
            const stripped = head
                .replace(/^<\?xml[\s\S]*?\?>\s*/i, '')
                .replace(/^<!--[\s\S]*?-->\s*/, '')
                .replace(/^<!DOCTYPE\s+svg[\s\S]*?>\s*/i, '')
                .trimStart();
            if (stripped === head) break;
            head = stripped;
        }
        if (/^<svg(?:\s|>|\/)/i.test(head)) {
            return { ext: 'svg', mime: 'image/svg+xml' };
        }
    }

    return null;
}

function sanitizePrefsPatch(raw, { allowInternal = false } = {}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};

    if (typeof raw.theme === 'string' && VALID_THEMES.has(raw.theme)) {
        out.theme = raw.theme;
    }
    if (typeof raw.wallpaper === 'string') {
        const mapped = LEGACY_WP_MAP[raw.wallpaper] || raw.wallpaper;
        if (VALID_WALLPAPERS.has(mapped)) {
            out.wallpaper = mapped;
        }
    }
    if (typeof raw.wallpaperAlpha === 'number' && Number.isFinite(raw.wallpaperAlpha)) {
        out.wallpaperAlpha = Math.max(20, Math.min(92, Math.round(raw.wallpaperAlpha)));
    }
    if (typeof raw.ambientEnabled === 'boolean') {
        out.ambientEnabled = raw.ambientEnabled;
    }
    if (typeof raw.supervisorEnabled === 'boolean') {
        out.supervisorEnabled = raw.supervisorEnabled;
    }
    if (typeof raw.wuhunEnabled === 'boolean') {
        out.wuhunEnabled = raw.wuhunEnabled;
    }
    if (typeof raw.museCollapsed === 'boolean') {
        out.museCollapsed = raw.museCollapsed;
    }

    if (allowInternal) {
        if (
            typeof raw.customWallpaperFile === 'string' &&
            path.basename(raw.customWallpaperFile) === raw.customWallpaperFile &&
            CUSTOM_WALLPAPER_FILE_RE.test(raw.customWallpaperFile)
        ) {
            out.customWallpaperFile = raw.customWallpaperFile;
        }
        if (typeof raw.customWallpaperMime === 'string' && ALLOWED_WALLPAPER_MIMES.has(raw.customWallpaperMime)) {
            out.customWallpaperMime = raw.customWallpaperMime;
        }
        if (typeof raw.customWallpaperUpdatedAt === 'number' && Number.isFinite(raw.customWallpaperUpdatedAt) && raw.customWallpaperUpdatedAt >= 0) {
            out.customWallpaperUpdatedAt = Math.round(raw.customWallpaperUpdatedAt);
        }
    }

    return out;
}

function readUserPrefs() {
    try {
        if (!fs.existsSync(USER_PREFS_FILE)) return {};
        const raw = fs.readFileSync(USER_PREFS_FILE, 'utf8');
        return sanitizePrefsPatch(JSON.parse(raw), { allowInternal: true });
    } catch (_) {
        return {};
    }
}

function resolveExistingCustomWallpaper(prefs) {
    const p = prefs || readUserPrefs();
    const candidates = [];
    if (
        typeof p.customWallpaperFile === 'string' &&
        path.basename(p.customWallpaperFile) === p.customWallpaperFile &&
        CUSTOM_WALLPAPER_FILE_RE.test(p.customWallpaperFile)
    ) {
        candidates.push(p.customWallpaperFile);
    }

    try {
        if (fs.existsSync(CUSTOM_ROOT_DIR)) {
            const files = fs.readdirSync(CUSTOM_ROOT_DIR)
                .filter((name) => CUSTOM_WALLPAPER_FILE_RE.test(name) && !candidates.includes(name));
            for (const name of files) candidates.push(name);
        }
    } catch (_) {}

    for (const file of candidates) {
        try {
            const fullPath = path.join(CUSTOM_ROOT_DIR, file);
            const resolvedDir = path.resolve(CUSTOM_ROOT_DIR);
            const resolvedPath = path.resolve(fullPath);
            if (!resolvedPath.startsWith(resolvedDir + path.sep)) continue;
            const st = fs.statSync(resolvedPath);
            if (!st.isFile() || st.size <= 0 || st.size > MAX_WALLPAPER_BYTES) continue;
            const match = CUSTOM_WALLPAPER_FILE_RE.exec(file);
            if (!match) continue;
            const ext = match[1];
            const mime = WALLPAPER_EXT_TO_MIME[ext];
            if (!mime) continue;
            return {
                file,
                fullPath: resolvedPath,
                ext,
                mime,
                updatedAt: Math.round(st.mtimeMs || Date.now()),
            };
        } catch (_) {}
    }
    return null;
}

function buildClientPrefs() {
    const stored = readUserPrefs();
    const wpInfo = resolveExistingCustomWallpaper(stored);
    const out = {};
    if (stored.theme !== undefined) out.theme = stored.theme;
    if (stored.wallpaper !== undefined) out.wallpaper = stored.wallpaper;
    if (stored.wallpaperAlpha !== undefined) out.wallpaperAlpha = stored.wallpaperAlpha;
    if (stored.ambientEnabled !== undefined) out.ambientEnabled = stored.ambientEnabled;
    if (stored.supervisorEnabled !== undefined) out.supervisorEnabled = stored.supervisorEnabled;
    if (stored.wuhunEnabled !== undefined) out.wuhunEnabled = stored.wuhunEnabled;
    if (stored.museCollapsed !== undefined) out.museCollapsed = stored.museCollapsed;
    out.hasCustomWallpaper = Boolean(wpInfo);
    out.customWallpaperMime = wpInfo ? wpInfo.mime : '';
    out.customWallpaperUpdatedAt = wpInfo ? (stored.customWallpaperUpdatedAt || wpInfo.updatedAt) : 0;
    return out;
}

function saveUserPrefsMerge(patch, { allowInternal = false } = {}) {
    const current = readUserPrefs();
    const clean = sanitizePrefsPatch(patch, { allowInternal });
    const merged = { ...current, ...clean };
    atomicWriteFile(USER_PREFS_FILE, JSON.stringify(merged, null, 2) + '\n', 'utf8');
    return buildClientPrefs();
}

function cleanupOldCustomWallpapers(keepFile) {
    try {
        if (!fs.existsSync(CUSTOM_ROOT_DIR)) return;
        const entries = fs.readdirSync(CUSTOM_ROOT_DIR);
        for (const name of entries) {
            if (!CUSTOM_WALLPAPER_FILE_RE.test(name) || name === keepFile) continue;
            try {
                fs.unlinkSync(path.join(CUSTOM_ROOT_DIR, name));
            } catch (_) {}
        }
    } catch (_) {}
}

function saveCustomWallpaperBuffer(buf) {
    if (!Buffer.isBuffer(buf) || buf.length === 0) {
        return { ok: false, status: 400, error: 'empty_body' };
    }
    if (buf.length > MAX_WALLPAPER_BYTES) {
        return { ok: false, status: 413, error: 'wallpaper_too_large' };
    }
    const fmt = detectImageFormat(buf);
    if (!fmt) {
        return { ok: false, status: 400, error: 'unsupported_image_format' };
    }
    const fileName = `custom-wallpaper.${fmt.ext}`;
    const targetPath = path.join(CUSTOM_ROOT_DIR, fileName);
    atomicWriteFile(targetPath, buf);
    cleanupOldCustomWallpapers(fileName);
    const prefs = saveUserPrefsMerge(
        {
            wallpaper: 'custom',
            customWallpaperFile: fileName,
            customWallpaperMime: fmt.mime,
            customWallpaperUpdatedAt: Date.now(),
        },
        { allowInternal: true }
    );
    return { ok: true, status: 200, prefs };
}

function readRequestBody(req, maxBytes) {
    return new Promise((resolve, reject) => {
        const clHeader = req.headers['content-length'];
        if (clHeader !== undefined) {
            const cl = Number(clHeader);
            if (Number.isFinite(cl) && cl > maxBytes) {
                const err = new Error('Payload too large');
                err.code = 'PAYLOAD_TOO_LARGE';
                req.resume();
                reject(err);
                return;
            }
        }
        const chunks = [];
        let total = 0;
        let tooLarge = false;
        req.on('data', (chunk) => {
            total += chunk.length;
            if (total > maxBytes) {
                tooLarge = true;
                chunks.length = 0;
                return;
            }
            if (!tooLarge) chunks.push(chunk);
        });
        req.on('end', () => {
            if (tooLarge) {
                const err = new Error('Payload too large');
                err.code = 'PAYLOAD_TOO_LARGE';
                reject(err);
                return;
            }
            resolve(Buffer.concat(chunks));
        });
        req.on('error', reject);
        req.on('aborted', () => {
            const err = new Error('Request aborted');
            err.code = 'REQUEST_ABORTED';
            reject(err);
        });
    });
}

function broadcastUpdateState(state) {
    if (!state) return;
    const lit = JSON.stringify(state);
    for (const wc of Array.from(activeContents)) {
        if (!wc || (wc.isDestroyed && wc.isDestroyed())) {
            activeContents.delete(wc);
            continue;
        }
        wc.executeJavaScript(
            `window.__agySetUpdateState && window.__agySetUpdateState(${lit});`,
            true
        ).catch(() => {});
    }
}

async function checkForKitUpdates(force = false) {
    if (pendingUpdateCheck) return pendingUpdateCheck;

    const meta = readLocalKitMeta();
    const cached = loadUpdateCache();
    const now = Date.now();

    if (
        !force &&
        cached &&
        cached.repo === meta.repo &&
        typeof cached.checkedAt === 'number' &&
        now - cached.checkedAt < UPDATE_CHECK_TTL_MS
    ) {
        const available = isNewerVersion(cached.latestVersion, meta.version);
        updateState = {
            ...cached,
            currentVersion: meta.version,
            repo: meta.repo,
            platform: process.platform,
            available,
            applying: updateApplying,
        };
        return updateState;
    }

    pendingUpdateCheck = (async () => {
        try {
            const apiUrl = `https://api.github.com/repos/${meta.repo}/releases/latest`;
            const prevEtag = (!force && cached && cached.repo === meta.repo && cached.etag) ? cached.etag : '';
            const res = await httpsGet(apiUrl, { timeoutMs: 7000, maxBytes: 512 * 1024, etag: prevEtag });
            if (res.statusCode === 304 && cached) {
                const refreshed = {
                    ...cached,
                    currentVersion: meta.version,
                    repo: meta.repo,
                    platform: process.platform,
                    available: isNewerVersion(cached.latestVersion, meta.version),
                    checkedAt: Date.now(),
                    applying: updateApplying,
                };
                saveUpdateCache(refreshed);
                updateState = refreshed;
                broadcastUpdateState(refreshed);
                return refreshed;
            }
            const rel = JSON.parse(res.body.toString('utf8'));
            const tag = String(rel.tag_name || '').trim();
            const latestVersion = tag.replace(/^v/i, '');
            const releaseUrl = typeof rel.html_url === 'string' && rel.html_url.startsWith('https://github.com/')
                ? rel.html_url
                : `https://github.com/${meta.repo}/releases/latest`;
            const assets = Array.isArray(rel.assets) ? rel.assets : [];
            const manifestAsset = assets.find((a) => a && a.name === 'kit-hot-update.json' && typeof a.browser_download_url === 'string');

            let canHotApply = false;
            let requiresFullReinstall = false;
            let manifestUrl = manifestAsset ? manifestAsset.browser_download_url : '';
            if (manifestUrl) {
                try {
                    const mBuf = await httpsGetBuffer(manifestUrl, 7000, 128 * 1024);
                    const manifest = JSON.parse(mBuf.toString('utf8'));
                    const minInj = Number(manifest.minInjectorVersion || 1);
                    if (minInj > INJECTOR_VERSION) {
                        requiresFullReinstall = true;
                        canHotApply = false;
                    } else if (manifest.files && manifest.files['theme.css'] && manifest.files['renderer.js'] && manifest.files['localization_dict.json']) {
                        canHotApply = true;
                    }
                } catch (_) {
                    canHotApply = false;
                }
            }

            const rawNotes = String(rel.body || '').replace(/\r\n/g, '\n').trim();
            const notes = rawNotes.length > 600 ? rawNotes.slice(0, 600) + '…' : rawNotes;

            const next = {
                repo: meta.repo,
                etag: res.etag || '',
                currentVersion: meta.version,
                latestVersion: latestVersion || meta.version,
                tagName: tag || `v${meta.version}`,
                releaseName: String(rel.name || tag || ''),
                releaseUrl,
                publishedAt: rel.published_at || null,
                notes,
                manifestUrl,
                canHotApply,
                requiresFullReinstall,
                available: isNewerVersion(latestVersion, meta.version),
                checkedAt: Date.now(),
                platform: process.platform,
                applying: updateApplying,
                error: null,
            };
            saveUpdateCache(next);
            updateState = next;
            broadcastUpdateState(next);
            return next;
        } catch (err) {
            const fallbackState = {
                ...(updateState || {}),
                repo: meta.repo,
                currentVersion: meta.version,
                latestVersion: (updateState && updateState.latestVersion) || meta.version,
                releaseUrl: `https://github.com/${meta.repo}/releases`,
                available: Boolean(updateState && isNewerVersion(updateState.latestVersion, meta.version)),
                checkedAt: (updateState && updateState.checkedAt) || 0,
                platform: process.platform,
                applying: updateApplying,
                error: force ? String(err && err.message || 'Check failed') : null,
            };
            updateState = fallbackState;
            return fallbackState;
        }
    })().finally(() => {
        pendingUpdateCheck = null;
    });
    return pendingUpdateCheck;
}

async function applyHotUpdate() {
    if (updateApplying) return { ok: false, error: 'already_applying' };
    const state = await checkForKitUpdates(true);
    if (!state || !state.available) {
        return { ok: false, error: 'already_up_to_date', state };
    }
    if (!state.canHotApply || !state.manifestUrl) {
        return { ok: false, error: 'full_update_required', state };
    }

    updateApplying = true;
    try {
        const mBuf = await httpsGetBuffer(state.manifestUrl, 10000, 128 * 1024);
        const manifest = JSON.parse(mBuf.toString('utf8'));
        const minInj = Number(manifest.minInjectorVersion || 1);
        if (minInj > INJECTOR_VERSION) {
            return { ok: false, error: 'full_update_required', state };
        }
        const requiredFiles = ['theme.css', 'renderer.js', 'localization_dict.json'];
        const downloaded = {};

        for (const fname of requiredFiles) {
            const entry = manifest.files && manifest.files[fname];
            if (!entry || typeof entry.url !== 'string' || !/^[0-9a-f]{64}$/i.test(String(entry.sha256 || ''))) {
                throw new Error(`Invalid manifest entry for ${fname}`);
            }
            const buf = await httpsGetBuffer(entry.url, 15000, 4 * 1024 * 1024);
            const actualSha = crypto.createHash('sha256').update(buf).digest('hex');
            if (actualSha.toLowerCase() !== String(entry.sha256).toLowerCase()) {
                throw new Error(`SHA-256 verification failed for ${fname}`);
            }
            if (fname === 'localization_dict.json') {
                const parsed = JSON.parse(buf.toString('utf8'));
                if (!Array.isArray(parsed)) throw new Error('Invalid localization_dict.json');
            }
            downloaded[fname] = buf;
        }

        fs.mkdirSync(USER_ASSET_DIR, { recursive: true });
        for (const fname of requiredFiles) {
            const dst = path.join(USER_ASSET_DIR, fname);
            const tmp = dst + `.update-tmp.${process.pid}`;
            fs.writeFileSync(tmp, downloaded[fname]);
            fs.renameSync(tmp, dst);
        }

        const meta = readLocalKitMeta();
        const nextMeta = {
            ...meta,
            version: String(manifest.version || state.latestVersion).replace(/^v/i, ''),
            updatedAt: new Date().toISOString(),
        };
        const metaPath = path.join(USER_ASSET_DIR, 'kit-meta.json');
        const metaTmp = metaPath + `.update-tmp.${process.pid}`;
        fs.writeFileSync(metaTmp, JSON.stringify(nextMeta, null, 2) + '\n', 'utf8');
        fs.renameSync(metaTmp, metaPath);

        const nextState = {
            ...state,
            currentVersion: nextMeta.version,
            available: false,
            applying: false,
            justUpdated: true,
        };
        saveUpdateCache(nextState);
        updateState = nextState;
        broadcastUpdateState(nextState);

        // Reload active windows shortly after returning success so the new CSS/JS mounts cleanly
        setTimeout(() => {
            for (const wc of Array.from(activeContents)) {
                if (wc && !(wc.isDestroyed && wc.isDestroyed())) {
                    try { wc.reload(); } catch (_) {}
                }
            }
        }, 450);

        return { ok: true, version: nextMeta.version, state: nextState };
    } catch (err) {
        return { ok: false, error: String(err && err.message || err), state: updateState };
    } finally {
        updateApplying = false;
    }
}

function isValidUpdaterToken(candidate) {
    if (typeof candidate !== 'string' || !candidate) return false;
    const buf = Buffer.from(candidate, 'utf8');
    if (buf.length !== updaterTokenBuf.length) return false;
    return crypto.timingSafeEqual(buf, updaterTokenBuf);
}

function ensureUpdaterServer() {
    if (updaterServer) return;
    updaterServer = http.createServer(async (req, res) => {
        const host = String(req.headers.host || '').trim();
        if (!host || !ALLOWED_HOST_RE.test(host)) {
            res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('forbidden host');
            return;
        }
        const origin = req.headers.origin;
        res.setHeader('Vary', 'Origin');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        if (typeof origin === 'string') {
            if (!ALLOWED_ORIGIN_RE.test(origin)) {
                res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
                res.end('forbidden origin');
                return;
            }
            res.setHeader('Access-Control-Allow-Origin', origin);
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Agy-Kit-Token');
        }
        if (req.method === 'OPTIONS') {
            res.writeHead(204);
            res.end();
            return;
        }

        const headerTok = String(req.headers['x-agy-kit-token'] || '').trim();
        if (!isValidUpdaterToken(headerTok)) {
            res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: false, error: 'unauthorized' }));
            return;
        }

        const url = new URL(req.url || '/', 'http://127.0.0.1');
        if (url.pathname === '/status' && req.method === 'GET') {
            const st = updateState || {
                ...readLocalKitMeta(),
                currentVersion: readLocalKitMeta().version,
                available: false,
                platform: process.platform,
            };
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify(st));
            return;
        }
        if (url.pathname === '/check' && req.method === 'POST') {
            const st = await checkForKitUpdates(true);
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify(st));
            return;
        }
        if (url.pathname === '/apply' && req.method === 'POST') {
            const result = await applyHotUpdate();
            res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify(result));
            return;
        }
        if (url.pathname === '/open-release' && req.method === 'POST') {
            const meta = readLocalKitMeta();
            const target = (updateState && typeof updateState.releaseUrl === 'string' && updateState.releaseUrl.startsWith('https://github.com/'))
                ? updateState.releaseUrl
                : `https://github.com/${meta.repo}/releases/latest`;
            try { await shell.openExternal(target); } catch (_) {}
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ ok: true, url: target }));
            return;
        }
        if (url.pathname === '/prefs' && req.method === 'GET') {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end(JSON.stringify({ ok: true, prefs: buildClientPrefs() }));
            return;
        }
        if (url.pathname === '/prefs' && req.method === 'POST') {
            try {
                const rawBuf = await readRequestBody(req, MAX_PREFS_BYTES);
                let parsed;
                try {
                    parsed = JSON.parse(rawBuf.toString('utf8'));
                } catch (_) {
                    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
                    res.end(JSON.stringify({ ok: false, error: 'invalid_json' }));
                    return;
                }
                if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                    res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
                    res.end(JSON.stringify({ ok: false, error: 'invalid_payload' }));
                    return;
                }
                const prefs = saveUserPrefsMerge(parsed, { allowInternal: false });
                res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
                res.end(JSON.stringify({ ok: true, prefs }));
            } catch (err) {
                const isTooLarge = err && err.code === 'PAYLOAD_TOO_LARGE';
                const headers = {
                    'Content-Type': 'application/json; charset=utf-8',
                    'Cache-Control': 'no-store',
                };
                if (isTooLarge) headers.Connection = 'close';
                res.writeHead(isTooLarge ? 413 : 500, headers);
                res.end(JSON.stringify({ ok: false, error: isTooLarge ? 'payload_too_large' : 'save_failed' }));
            }
            return;
        }
        if (url.pathname === '/wallpaper' && req.method === 'GET') {
            const wpInfo = resolveExistingCustomWallpaper();
            if (!wpInfo) {
                res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
                res.end(JSON.stringify({ ok: false, error: 'wallpaper_not_found' }));
                return;
            }
            try {
                const data = fs.readFileSync(wpInfo.fullPath);
                res.writeHead(200, {
                    'Content-Type': wpInfo.mime,
                    'Content-Length': String(data.length),
                    'Cache-Control': 'no-store',
                    'Content-Security-Policy': "default-src 'none'",
                });
                res.end(data);
            } catch (_) {
                res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
                res.end(JSON.stringify({ ok: false, error: 'wallpaper_read_failed' }));
            }
            return;
        }
        if (url.pathname === '/wallpaper' && req.method === 'POST') {
            try {
                const rawBuf = await readRequestBody(req, MAX_WALLPAPER_BYTES);
                const result = saveCustomWallpaperBuffer(rawBuf);
                res.writeHead(result.status, {
                    'Content-Type': 'application/json; charset=utf-8',
                    'Cache-Control': 'no-store',
                });
                res.end(JSON.stringify(result.ok
                    ? { ok: true, prefs: result.prefs }
                    : { ok: false, error: result.error }
                ));
            } catch (err) {
                const isTooLarge = err && err.code === 'PAYLOAD_TOO_LARGE';
                const headers = {
                    'Content-Type': 'application/json; charset=utf-8',
                    'Cache-Control': 'no-store',
                };
                if (isTooLarge) headers.Connection = 'close';
                res.writeHead(isTooLarge ? 413 : 500, headers);
                res.end(JSON.stringify({ ok: false, error: isTooLarge ? 'wallpaper_too_large' : 'save_failed' }));
            }
            return;
        }
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: 'not_found' }));
    });
    updaterServer.on('error', () => {
        updaterServer = null;
        updaterPort = null;
    });
    updaterServer.listen(0, '127.0.0.1', () => {
        const addr = updaterServer && updaterServer.address();
        if (addr && typeof addr === 'object') {
            updaterPort = addr.port;
            for (const wc of Array.from(activeContents)) {
                if (wc && !(wc.isDestroyed && wc.isDestroyed())) {
                    wc.executeJavaScript(
                        `window.__agySetUpdater && window.__agySetUpdater(${JSON.stringify(updaterPort)}, ${JSON.stringify(updaterToken)});`,
                        true
                    ).catch(() => {});
                }
            }
        }
    });
}

function parseRuntimeFile() {
    try {
        if (fs.existsSync(TELEMETRY_RUNTIME_FILE)) {
            const parsed = JSON.parse(fs.readFileSync(TELEMETRY_RUNTIME_FILE, 'utf8'));
            const port = Number(parsed && parsed.port);
            const token = typeof (parsed && parsed.token) === 'string' ? parsed.token.trim() : '';
            if (Number.isInteger(port) && port >= 1 && port <= 65535) {
                return { port, token };
            }
        }
    } catch (_) {}

    try {
        if (!fs.existsSync(TELEMETRY_PORT_FILE)) return null;
        const raw = fs.readFileSync(TELEMETRY_PORT_FILE, 'utf8').trim();
        if (!/^\d{1,5}$/.test(raw)) return null;
        const port = Number(raw);
        if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
        return { port, token: '' };
    } catch (_) {
        return null;
    }
}

function checkHealth(port) {
    return new Promise((resolve) => {
        if (!port) { resolve(false); return; }
        let settled = false;
        const done = (ok) => {
            if (settled) return;
            settled = true;
            resolve(ok);
        };
        const req = http.get(
            { hostname: '127.0.0.1', port, path: '/healthz', timeout: 700 },
            (res) => {
                res.resume();
                done(res.statusCode === 200);
            }
        );
        req.on('timeout', () => { req.destroy(); done(false); });
        req.on('error', () => done(false));
    });
}

function pushTelemetryToAll(info) {
    if (!info || !info.port) return;
    const portLit = JSON.stringify(info.port);
    const tokLit = JSON.stringify(info.token || '');
    for (const wc of Array.from(activeContents)) {
        if (!wc || (wc.isDestroyed && wc.isDestroyed())) {
            activeContents.delete(wc);
            continue;
        }
        wc.executeJavaScript(
            `(window.__agySetTelemetry ? window.__agySetTelemetry(${portLit}, ${tokLit}) : (window.__agySetTelemetryPort && window.__agySetTelemetryPort(${portLit})));`,
            true
        ).catch(() => {});
    }
}

function stopRetry() {
    if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
    }
    retryStep = 0;
}

function scheduleProbe() {
    if (retryTimer || activeContents.size === 0) return;
    if (retryStep >= RETRY_DELAYS.length) return;
    const delay = RETRY_DELAYS[retryStep++];
    retryTimer = setTimeout(async () => {
        retryTimer = null;
        if (activeContents.size === 0) return;
        const candidate = parseRuntimeFile();
        if (candidate && await checkHealth(candidate.port)) {
            knownTelemetry = candidate;
            pushTelemetryToAll(candidate);
            stopRetry();
            return;
        }
        scheduleProbe();
    }, delay);
}

async function refreshTelemetryInfo() {
    const candidate = parseRuntimeFile();
    if (candidate && await checkHealth(candidate.port)) {
        const changed = knownTelemetry.port !== candidate.port || knownTelemetry.token !== candidate.token;
        knownTelemetry = candidate;
        stopRetry();
        if (changed) pushTelemetryToAll(candidate);
        return candidate;
    }
    knownTelemetry = { port: null, token: '' };
    scheduleProbe();
    return { port: null, token: '' };
}

function ensurePortWatcher() {
    if (portWatch) return;
    try {
        if (!fs.existsSync(TELEMETRY_DIR)) return;
        portWatch = fs.watch(TELEMETRY_DIR, { persistent: false }, (_event, filename) => {
            const name = filename ? String(filename) : '';
            if (name && name !== 'runtime.json' && name !== 'port.txt') return;
            if (watchDebounce) clearTimeout(watchDebounce);
            watchDebounce = setTimeout(() => {
                watchDebounce = null;
                void refreshTelemetryInfo();
            }, 300);
        });
        portWatch.on('error', () => {
            try { portWatch.close(); } catch (_) {}
            portWatch = null;
        });
    } catch (_) {
        portWatch = null;
    }
}

exports.attach = function attach(wc) {
    if (!wc || typeof wc !== 'object' || attached.has(wc)) return;
    attached.add(wc);
    activeContents.add(wc);
    ensureIpc();
    ensurePortWatcher();
    ensureUpdaterServer();
    if (!updatePollTimer) {
        updatePollTimer = setInterval(() => {
            if (activeContents.size > 0) void checkForKitUpdates(false);
        }, UPDATE_CHECK_TTL_MS);
        if (typeof updatePollTimer.unref === 'function') updatePollTimer.unref();
    }

    wc.once('destroyed', () => {
        activeContents.delete(wc);
        if (activeContents.size === 0) {
            stopRetry();
            if (watchDebounce) { clearTimeout(watchDebounce); watchDebounce = null; }
            if (portWatch) { try { portWatch.close(); } catch (_) {} portWatch = null; }
            if (updatePollTimer) { clearInterval(updatePollTimer); updatePollTimer = null; }
            if (updaterServer) {
                try { updaterServer.close(); } catch (_) {}
                updaterServer = null;
                updaterPort = null;
            }
        }
    });

    let css = null;
    let js = null;
    let phrases = null;
    let loadedAt = 0;

    function loadAssets() {
        if (css !== null && Date.now() - loadedAt < 3000) return true;
        css = readAsset('theme.css');
        js = readAsset('renderer.js');
        const rawDict = readAsset('localization_dict.json');
        try {
            phrases = rawDict ? JSON.parse(rawDict) : [];
        } catch (error) {
            console.error('[agy-theme] bad localization_dict.json:', error.message);
            phrases = [];
        }
        loadedAt = Date.now();
        return css !== null && js !== null;
    }

    let generation = 0;

    async function mount() {
        const gen = generation;
        if (wc.isDestroyed && wc.isDestroyed()) return;
        if (!loadAssets()) {
            console.error('[agy-theme] assets missing in', assetDirs.join(' | '));
            return;
        }
        try {
            const info = await refreshTelemetryInfo();
            if (gen !== generation) return;
            if (wc.isDestroyed && wc.isDestroyed()) return;
            const kitMeta = readLocalKitMeta();
            const savedPrefs = buildClientPrefs();
            await wc.insertCSS(css, { cssOrigin: 'user' });
            if (gen !== generation) return;
            if (wc.isDestroyed && wc.isDestroyed()) return;
            await wc.executeJavaScript(
                `(() => {
                    const AGY_PHRASES = ${JSON.stringify(phrases)};
                    const AGY_TELEMETRY_PORT = ${JSON.stringify(info.port)};
                    const AGY_TELEMETRY_TOKEN = ${JSON.stringify(info.token || '')};
                    const AGY_UPDATER_PORT = ${JSON.stringify(updaterPort)};
                    const AGY_UPDATER_TOKEN = ${JSON.stringify(updaterToken)};
                    const AGY_KIT_META = ${JSON.stringify(kitMeta)};
                    const AGY_UPDATE_STATE = ${JSON.stringify(updateState)};
                    const AGY_SAVED_PREFS = ${JSON.stringify(savedPrefs)};
                    ${js}
                })()`,
                true
            );
            // Trigger non-blocking cached/30m GitHub Release check after window mounts
            void checkForKitUpdates(false);
        } catch (error) {
            console.error('[agy-theme] mount failed:', error && error.message);
        }
    }

    wc.on('dom-ready', () => {
        generation += 1;
        void mount();
    });
};
