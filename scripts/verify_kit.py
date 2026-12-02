#!/usr/bin/env python3
"""Cross-platform open-source release self-check for Antigravity Studio Kit (Windows, macOS, Linux).

Verifies:
  1. Python 3.9+ syntax & absence of Python 3.11+-only stdlib calls.
  2. Theme CSS 120Hz static audit (zero :has(, background-attachment: fixed, mask-composite)
     and presence of all 4 scoped themes (codex, claude, google, off).
  3. Built renderer.js IIFE syntax, localization_dict.json & kit-meta.json integrity.
  4. Hardened gemini-pulse local HTTP security (401 without token, 403 foreign origin,
     200 with per-launch token + loopback origin, clean SIGTERM cleanup).
  5. Open-source privacy leak scan (no personal home paths, runtime tokens, or
     machine-specific build outputs in repository tracked/publishable files).
"""

import json
import os
import pathlib
import py_compile
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent

PY_FILES = [
    "install.py",
    "uninstall.py",
    "theme/build_pack.py",
    "injector/patch_asar_stable.py",
    "injector/launch_antigravity.pyw",
    "mac-preview/build_preview.py",
    "mac-preview/sign_preview.py",
    "mac-preview/swap_and_launch.py",
    "scripts/verify_kit.py",
    "scripts/build_release_assets.py",
]

JS_FILES = [
    "injector/custom-theme-main.js",
    "plugins/gemini-pulse/sidecars/pulse/server.mjs",
    "plugins/gemini-pulse/sidecars/pulse/telemetry.mjs",
    "plugins/gemini-pulse/sidecars/pulse/adapters/platformAdapter.mjs",
    "plugins/gemini-pulse/sidecars/pulse/audit/tokenNormalizer.mjs",
    "plugins/gemini-pulse/sidecars/pulse/audit/sqliteReader.mjs",
    "plugins/gemini-pulse/sidecars/pulse/audit/wasteDetector.mjs",
    "plugins/gemini-pulse/sidecars/pulse/toolbox/tokenToolbox.mjs",
    "core/telemetry-protocol.mjs",
    "core/hakimi-supervisor-core.js",
    "adapters/deepseek-harness/index.js",
    "adapters/deepseek-harness/client.js",
]

# Patterns that must never leak into tracked open-source files
LEAK_PATTERNS = [
    (re.compile(r"/Users/(?!<user>|username\b)[A-Za-z0-9._-]+/"), "hardcoded macOS user home path"),
    (re.compile(r"[A-Za-z]:\\\\Users\\\\(?!<user>|username\b)[A-Za-z0-9._-]+\\\\"), "hardcoded Windows user home path"),
    (re.compile(r"jetski-standalone-oauth-token"), "OAuth token filename reference"),
]

ALLOWED_PLUGINS = {"gemini-pulse", "theme-canvas"}


def check_python():
    for rel in PY_FILES:
        path = ROOT / rel
        if not path.is_file():
            raise RuntimeError(f"Missing Python script: {rel}")
        py_compile.compile(str(path), doraise=True)
        text = path.read_text(encoding="utf-8")
        if rel != "scripts/verify_kit.py" and "hashlib.file_digest" in text:
            raise RuntimeError(f"{rel} uses Python 3.11+ hashlib.file_digest (must stay Python 3.9+ compatible)")
    print(f"[ok] Python 3.9+ syntax check passed ({len(PY_FILES)} files)")


def check_css_and_dict():
    css_path = ROOT / "theme/dist/theme.css"
    raw_css = css_path.read_text(encoding="utf-8")
    stripped = re.sub(r"/\*[\s\S]*?\*/", "", raw_css)
    for forbidden in (":has(", "background-attachment: fixed", "mask-composite"):
        if forbidden in stripped:
            raise RuntimeError(f"120fps CSS regression in theme/dist/theme.css: found `{forbidden}`")
    for scope in (
        'html[data-agy-theme="codex"]',
        'html[data-agy-theme="claude"]',
        'html[data-agy-theme="google"]',
        'html[data-agy-theme="off"]',
    ):
        if scope not in stripped:
            raise RuntimeError(f"Missing theme scope in theme/dist/theme.css: {scope}")

    dict_path = ROOT / "theme/localization_dict.json"
    entries = json.loads(dict_path.read_text(encoding="utf-8"))
    if not isinstance(entries, list) or len(entries) < 200:
        raise RuntimeError("localization_dict.json appears truncated or invalid")
    for idx, pair in enumerate(entries):
        if not isinstance(pair, list) or len(pair) != 2 or not all(isinstance(x, str) and x.strip() for x in pair):
            raise RuntimeError(f"Invalid localization_dict.json entry at index {idx}: {pair!r}")

    core_css_path = ROOT / "core/hakimi-supervisor.css"
    if not core_css_path.is_file():
        raise RuntimeError("Missing shared stylesheet: core/hakimi-supervisor.css")
    core_css_stripped = re.sub(r"/\*[\s\S]*?\*/", "", core_css_path.read_text(encoding="utf-8"))
    for forbidden in (":has(", "background-attachment: fixed", "mask-composite"):
        if forbidden in core_css_stripped:
            raise RuntimeError(f"120fps CSS regression in core/hakimi-supervisor.css: found `{forbidden}`")
    print(f"[ok] CSS 120fps audit & localization_dict.json passed ({len(entries)} entries)")


def check_adapters():
    dsh_root = ROOT / "adapters/deepseek-harness"
    pkg_path = dsh_root / "package.json"
    if not pkg_path.is_file():
        raise RuntimeError("Missing adapters/deepseek-harness/package.json")
    pkg = json.loads(pkg_path.read_text(encoding="utf-8"))
    if pkg.get("name") != "dsh-plugin-hakimi-studio":
        raise RuntimeError(f"Unexpected DSH plugin package name: {pkg.get('name')!r}")
    if not pkg.get("engines", {}).get("dsh"):
        raise RuntimeError("adapters/deepseek-harness/package.json must declare engines.dsh")
    if pkg.get("exports", {}).get("./client") != "./client.js":
        raise RuntimeError("adapters/deepseek-harness/package.json must export './client': './client.js'")
    if pkg.get("dsh", {}).get("bundle", {}).get("patch") != "./cordis.patch.yml":
        raise RuntimeError("adapters/deepseek-harness/package.json must declare dsh.bundle.patch")
    if pkg.get("dsh", {}).get("client", {}).get("platform") != "web":
        raise RuntimeError("adapters/deepseek-harness/package.json must declare dsh.client.platform == 'web'")

    for rel in ("cordis.patch.yml", "index.js", "client.js"):
        if not (dsh_root / rel).is_file():
            raise RuntimeError(f"Missing DeepSeek Harness plugin file: adapters/deepseek-harness/{rel}")

    index_src = (dsh_root / "index.js").read_text(encoding="utf-8")
    if re.search(r"\bexport\s+default\b", index_src):
        raise RuntimeError("adapters/deepseek-harness/index.js must not use `export default` (Cordis Loader rule)")

    client_src = (dsh_root / "client.js").read_text(encoding="utf-8")
    if "window.__ModuleLoader__.load" not in client_src:
        raise RuntimeError("adapters/deepseek-harness/client.js missing window.__ModuleLoader__.load wrapper")
    for leftover in ("__HAKIMI_POSES__", "__HAKIMI_CORE_CSS__", "__HAKIMI_TELEMETRY_INLINE__", "__HAKIMI_CORE_INLINE__"):
        if leftover in client_src:
            raise RuntimeError(f"Unreplaced template marker `{leftover}` in adapters/deepseek-harness/client.js")
    print("[ok] DeepSeek Harness (dsh) adapter manifest & bundle verification passed")


def check_js_and_pulse():
    node = shutil.which("node")
    if not node:
        print("[warn] node not found in PATH; skipping JS syntax and gemini-pulse runtime security test")
        return

    for rel in JS_FILES:
        subprocess.run([node, "--check", str(ROOT / rel)], check=True)

    # Verify renderer.js inside the exact IIFE wrapper used by custom-theme-main.js
    check_iife = (
        'const fs = require("node:fs");'
        'const js = fs.readFileSync(process.argv[1], "utf8");'
        'new Function("AGY_PHRASES", "AGY_TELEMETRY_PORT", "AGY_TELEMETRY_TOKEN", '
        '"AGY_UPDATER_PORT", "AGY_UPDATER_TOKEN", "AGY_KIT_META", "AGY_UPDATE_STATE", '
        '"AGY_SAVED_PREFS", js);'
    )
    subprocess.run([node, "-e", check_iife, str(ROOT / "theme/dist/renderer.js")], check=True)

    meta = json.loads((ROOT / "theme/kit-meta.json").read_text(encoding="utf-8"))
    if not meta.get("version") or "/" not in str(meta.get("repo", "")):
        raise RuntimeError("Invalid theme/kit-meta.json")
    license_text = (ROOT / "LICENSE").read_text(encoding="utf-8")
    if "MIT License" not in license_text or "Antigravity Community Contributors" not in license_text:
        raise RuntimeError("LICENSE must retain MIT License text and upstream attribution")

    # Runtime security check of gemini-pulse in a temp copy so repo stays clean
    with tempfile.TemporaryDirectory(prefix="agy-pulse-verify-") as tmp:
        tmp_path = pathlib.Path(tmp)
        pulse_copy = tmp_path / "pulse"
        shutil.copytree(ROOT / "plugins/gemini-pulse/sidecars/pulse", pulse_copy)
        runtime_file = pulse_copy / "runtime.json"
        env = dict(os.environ)
        env["ANTIGRAVITY_SIDECAR_WEB_PORT"] = "0"
        env["ANTIGRAVITY_SIDECAR_DATA_DIR"] = str(tmp_path / "data")
        proc = subprocess.Popen(
            [node, str(pulse_copy / "server.mjs")],
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        try:
            rt = None
            for _ in range(50):
                if runtime_file.is_file():
                    try:
                        cand = json.loads(runtime_file.read_text(encoding="utf-8"))
                        if cand.get("port") and cand.get("token"):
                            rt = cand
                            break
                    except Exception:
                        pass
                time.sleep(0.1)
            if not rt:
                raise RuntimeError("Timed out waiting for gemini-pulse runtime.json")

            base = f"http://127.0.0.1:{rt['port']}"
            direct_opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

            def http_status(path, headers=None):
                req = urllib.request.Request(base + path, headers=headers or {})
                try:
                    with direct_opener.open(req, timeout=3) as resp:
                        return resp.status, dict(resp.headers), resp.read().decode("utf-8", "replace")
                except urllib.error.HTTPError as err:
                    return err.code, dict(err.headers), err.read().decode("utf-8", "replace")

            st, _, body = http_status("/healthz")
            if st != 200 or body.strip() != "ok":
                raise RuntimeError(f"/healthz expected 200 ok, got {st} {body!r}")

            st, _, _ = http_status("/api/metrics")
            if st != 401:
                raise RuntimeError(f"/api/metrics without token expected 401, got {st}")

            st, _, _ = http_status("/api/metrics", {"X-Gemini-Pulse-Token": "invalid-token"})
            if st != 401:
                raise RuntimeError(f"/api/metrics with invalid token expected 401, got {st}")

            st, _, _ = http_status(
                "/api/metrics",
                {"Origin": "https://evil.example", "X-Gemini-Pulse-Token": rt["token"]},
            )
            if st != 403:
                raise RuntimeError(f"/api/metrics with foreign Origin expected 403, got {st}")

            st, hdrs, body = http_status(
                "/api/metrics?view=compact",
                {"Origin": "https://127.0.0.1:45678", "X-Gemini-Pulse-Token": rt["token"]},
            )
            if st != 200:
                raise RuntimeError(f"/api/metrics with valid token expected 200, got {st}")
            acao = {k.lower(): v for k, v in hdrs.items()}.get("access-control-allow-origin")
            if acao != "https://127.0.0.1:45678":
                raise RuntimeError(f"Expected echoed loopback ACAO header, got {acao!r}")
            json.loads(body)
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=5)
    print("[ok] JS syntax & gemini-pulse security verification passed")

    check_injector_persistence(node)


def check_injector_persistence(node):
    """End-to-end test of injector/custom-theme-main.js disk persistence & cold restart."""
    test_script = r"""
const assert = require('node:assert/strict');
const EventEmitter = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const Module = require('node:module');
const path = require('node:path');

const injectorPath = path.resolve(process.argv[1]);
const tempHome = path.resolve(process.argv[2]);
const customRoot = path.join(tempHome, '.gemini', 'antigravity', 'custom_theme');
const appDir = path.join(customRoot, 'app');

fs.mkdirSync(appDir, { recursive: true });
fs.writeFileSync(path.join(appDir, 'theme.css'), '/* test */\n', 'utf8');
fs.writeFileSync(path.join(appDir, 'renderer.js'), '/* test renderer */\n', 'utf8');
fs.writeFileSync(path.join(appDir, 'localization_dict.json'), '[]\n', 'utf8');
fs.writeFileSync(
  path.join(appDir, 'kit-meta.json'),
  JSON.stringify({ version: '1.4.1', injectorVersion: 5, repo: 'cool-boy2024/antigravity-studio-kit', channel: 'github-releases' }),
  'utf8'
);
// Seed fresh update cache so mount() never makes outbound GitHub API requests during test
fs.writeFileSync(
  path.join(customRoot, 'update-cache.json'),
  JSON.stringify({ repo: 'cool-boy2024/antigravity-studio-kit', latestVersion: '1.4.1', checkedAt: Date.now() }),
  'utf8'
);

// Mock electron module before loading custom-theme-main.js
const origLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === 'electron') {
    return {
      ipcMain: { handle() {} },
      shell: { openExternal: async () => {} },
    };
  }
  return origLoad.apply(this, arguments);
};

function createMockWebContents() {
  const wc = new EventEmitter();
  wc.destroyed = false;
  wc.scripts = [];
  wc.updaterPort = null;
  wc.updaterToken = '';
  wc.savedPrefs = null;
  wc.isDestroyed = () => wc.destroyed;
  wc.insertCSS = async () => 'css-key';
  wc.reload = () => {};
  wc.executeJavaScript = async (code) => {
    wc.scripts.push(code);
    const setUpd = code.match(/__agySetUpdater\((\d+),\s*"([^"]+)"\)/);
    if (setUpd) {
      wc.updaterPort = Number(setUpd[1]);
      wc.updaterToken = setUpd[2];
    }
    const portMatch = code.match(/const AGY_UPDATER_PORT = ([^;]+);/);
    const tokMatch = code.match(/const AGY_UPDATER_TOKEN = ([^;]+);/);
    const prefsMatch = code.match(/const AGY_SAVED_PREFS = ([^;]+);/);
    if (portMatch) {
      const p = JSON.parse(portMatch[1]);
      if (typeof p === 'number' && p > 0) wc.updaterPort = p;
    }
    if (tokMatch) {
      const t = JSON.parse(tokMatch[1]);
      if (typeof t === 'string' && t) wc.updaterToken = t;
    }
    if (prefsMatch) {
      wc.savedPrefs = JSON.parse(prefsMatch[1]);
    }
    return 'OK';
  };
  return wc;
}

function waitFor(condFn, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      if (condFn()) { resolve(); return; }
      if (Date.now() - start > timeoutMs) { reject(new Error('Timed out waiting for condition')); return; }
      setTimeout(tick, 20);
    };
    tick();
  });
}

function httpReq(port, method, reqPath, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const reqHeaders = { Host: `127.0.0.1:${port}`, ...headers };
    if (body !== null && reqHeaders['Content-Length'] === undefined) {
      reqHeaders['Content-Length'] = Buffer.byteLength(body);
    }
    const req = http.request(
      { hostname: '127.0.0.1', port, method, path: reqPath, headers: reqHeaders },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks),
        }));
      }
    );
    req.on('error', reject);
    if (body !== null) req.write(body);
    req.end();
  });
}

(async () => {
  // --- Session 1 ---
  const mod1 = require(injectorPath);
  const wc1 = createMockWebContents();
  mod1.attach(wc1);
  wc1.emit('dom-ready');
  await waitFor(() => wc1.updaterPort && wc1.updaterToken && wc1.savedPrefs !== null);

  const port1 = wc1.updaterPort;
  const tok1 = wc1.updaterToken;
  const origin1 = 'https://127.0.0.1:41234';
  assert.equal(wc1.savedPrefs.hasCustomWallpaper, false);

  // 1. Missing token -> 401
  let r = await httpReq(port1, 'GET', '/prefs');
  assert.equal(r.status, 401, 'expected 401 without token');

  // 2. Foreign Origin -> 403
  r = await httpReq(port1, 'GET', '/prefs', {
    headers: { Origin: 'https://evil.example', 'X-Agy-Kit-Token': tok1 },
  });
  assert.equal(r.status, 403, 'expected 403 for foreign origin');

  // 3. Empty wallpaper -> 404
  r = await httpReq(port1, 'GET', '/wallpaper', {
    headers: { Origin: origin1, 'X-Agy-Kit-Token': tok1 },
  });
  assert.equal(r.status, 404, 'expected 404 when no custom wallpaper exists');

  // 4. Non-image payload -> 400
  r = await httpReq(port1, 'POST', '/wallpaper', {
    headers: { Origin: origin1, 'X-Agy-Kit-Token': tok1, 'Content-Type': 'image/png' },
    body: Buffer.from('not-an-image-payload', 'utf8'),
  });
  assert.equal(r.status, 400, 'expected 400 for spoofed non-image payload');

  // 5. Upload valid PNG & read back verbatim
  const pngBytes = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
    0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
    0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00,
    0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
    0x42, 0x60, 0x82,
  ]);
  r = await httpReq(port1, 'POST', '/wallpaper', {
    headers: { Origin: origin1, 'X-Agy-Kit-Token': tok1, 'Content-Type': 'image/png' },
    body: pngBytes,
  });
  assert.equal(r.status, 200, 'expected 200 for PNG upload');
  assert.ok(fs.existsSync(path.join(customRoot, 'custom-wallpaper.png')));

  r = await httpReq(port1, 'GET', '/wallpaper', {
    headers: { Origin: origin1, 'X-Agy-Kit-Token': tok1 },
  });
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'image/png');
  assert.equal(r.headers['cache-control'], 'no-store');
  assert.equal(r.headers['content-security-policy'], "default-src 'none'");
  assert.ok(r.body.equals(pngBytes), 'PNG read-back bytes mismatch');

  // 6. Switch to GIF -> auto-clean old .png
  const gifBytes = Buffer.from([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00,
    0x01, 0x00, 0x80, 0x00, 0x00, 0x00, 0x00, 0x00,
    0xff, 0xff, 0xff, 0x2c, 0x00, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02, 0x44,
    0x01, 0x00, 0x3b,
  ]);
  r = await httpReq(port1, 'POST', '/wallpaper', {
    headers: { Origin: origin1, 'X-Agy-Kit-Token': tok1, 'Content-Type': 'image/gif' },
    body: gifBytes,
  });
  assert.equal(r.status, 200, 'expected 200 for GIF upload');
  assert.ok(fs.existsSync(path.join(customRoot, 'custom-wallpaper.gif')));
  assert.equal(fs.existsSync(path.join(customRoot, 'custom-wallpaper.png')), false, 'old .png must be removed');

  // 7. POST /prefs merge & whitelist validation
  r = await httpReq(port1, 'POST', '/prefs', {
    headers: { Origin: origin1, 'X-Agy-Kit-Token': tok1, 'Content-Type': 'application/json' },
    body: Buffer.from(JSON.stringify({
      theme: 'claude',
      wallpaperAlpha: 84,
      ambientEnabled: false,
      supervisorEnabled: false,
      wuhunEnabled: false,
      museCollapsed: true,
      customWallpaperFile: '../../../etc/passwd',
      unexpectedKey: 'drop-me',
    }), 'utf8'),
  });
  assert.equal(r.status, 200, 'expected 200 for POST /prefs');
  const prefsDisk = JSON.parse(fs.readFileSync(path.join(customRoot, 'user-prefs.json'), 'utf8'));
  assert.equal(prefsDisk.theme, 'claude');
  assert.equal(prefsDisk.wallpaper, 'custom');
  assert.equal(prefsDisk.wallpaperAlpha, 84);
  assert.equal(prefsDisk.ambientEnabled, false);
  assert.equal(prefsDisk.supervisorEnabled, false);
  assert.equal(prefsDisk.wuhunEnabled, false);
  assert.equal(prefsDisk.museCollapsed, true);
  assert.equal(prefsDisk.customWallpaperFile, 'custom-wallpaper.gif');
  assert.equal(prefsDisk.unexpectedKey, undefined);

  r = await httpReq(port1, 'GET', '/prefs', {
    headers: { Origin: origin1, 'X-Agy-Kit-Token': tok1 },
  });
  assert.equal(r.status, 200);
  const prefsGet = JSON.parse(r.body.toString('utf8'));
  assert.equal(prefsGet.ok, true);
  assert.equal(prefsGet.prefs.theme, 'claude');
  assert.equal(prefsGet.prefs.hasCustomWallpaper, true);

  // Oversized /prefs (> 16 KB) -> 413
  r = await httpReq(port1, 'POST', '/prefs', {
    headers: { Origin: origin1, 'X-Agy-Kit-Token': tok1, 'Content-Type': 'application/json' },
    body: Buffer.from(JSON.stringify({ theme: 'codex', pad: 'x'.repeat(20 * 1024) }), 'utf8'),
  });
  assert.equal(r.status, 413, 'expected 413 for oversized /prefs payload');

  // Destroy session 1 cleanly (closes updaterServer)
  wc1.destroyed = true;
  wc1.emit('destroyed');
  await new Promise((r) => setTimeout(r, 40));

  // --- Session 2: simulate cold restart (fresh require + new random port/token) ---
  delete require.cache[require.resolve(injectorPath)];
  const mod2 = require(injectorPath);
  const wc2 = createMockWebContents();
  mod2.attach(wc2);
  wc2.emit('dom-ready');
  await waitFor(() => wc2.updaterPort && wc2.updaterToken && wc2.savedPrefs !== null);

  assert.notEqual(wc2.updaterToken, tok1, 'restarted session should mint a new random token');
  assert.equal(wc2.savedPrefs.theme, 'claude');
  assert.equal(wc2.savedPrefs.wallpaper, 'custom');
  assert.equal(wc2.savedPrefs.wallpaperAlpha, 84);
  assert.equal(wc2.savedPrefs.ambientEnabled, false);
  assert.equal(wc2.savedPrefs.supervisorEnabled, false);
  assert.equal(wc2.savedPrefs.wuhunEnabled, false);
  assert.equal(wc2.savedPrefs.museCollapsed, true);
  assert.equal(wc2.savedPrefs.hasCustomWallpaper, true);
  assert.equal(wc2.savedPrefs.customWallpaperMime, 'image/gif');

  const origin2 = 'https://127.0.0.1:59876';
  r = await httpReq(wc2.updaterPort, 'GET', '/wallpaper', {
    headers: { Origin: origin2, 'X-Agy-Kit-Token': wc2.updaterToken },
  });
  assert.equal(r.status, 200);
  assert.equal(r.headers['content-type'], 'image/gif');
  assert.ok(r.body.equals(gifBytes), 'restarted session must read back exact GIF bytes');

  wc2.destroyed = true;
  wc2.emit('destroyed');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
"""
    with tempfile.TemporaryDirectory(prefix="agy-injector-verify-") as tmp:
        env = dict(os.environ)
        env["HOME"] = tmp
        env["USERPROFILE"] = tmp
        subprocess.run(
            [node, "-e", test_script, str(ROOT / "injector/custom-theme-main.js"), tmp],
            env=env,
            check=True,
        )
    print("[ok] Injector disk persistence, wallpaper validation & cold-restart test passed")


def check_privacy_and_hygiene():
    plugins_root = ROOT / "plugins"
    actual_plugins = {p.name for p in plugins_root.iterdir() if p.is_dir()}
    extra_plugins = actual_plugins - ALLOWED_PLUGINS
    if extra_plugins:
        raise RuntimeError(f"Unexpected plugin directories found (possible personal plugins): {sorted(extra_plugins)}")

    # Check git-visible files (tracked + untracked non-ignored) for private leaks
    git = shutil.which("git")
    if git and (ROOT / ".git").exists():
        out = subprocess.check_output(
            [git, "-C", str(ROOT), "ls-files", "--cached", "--others", "--exclude-standard"],
            text=True,
        )
        candidate_files = [ROOT / line for line in out.splitlines() if line.strip()]
    else:
        candidate_files = [p for p in ROOT.rglob("*") if p.is_file() and ".git" not in p.parts]

    binary_exts = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".pyc", ".zip"}
    for path in candidate_files:
        rel = path.relative_to(ROOT).as_posix()
        if rel.startswith("mac-preview/output/"):
            raise RuntimeError(f"Machine-specific output must not be tracked/unignored: {rel}")
        if rel.endswith(("runtime.json", "port.txt", "settings.json")):
            raise RuntimeError(f"Runtime state file must not be tracked/unignored: {rel}")
        if path.suffix.lower() in binary_exts or not path.is_file():
            continue
        if rel == "scripts/verify_kit.py":
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        for rx, reason in LEAK_PATTERNS:
            m = rx.search(text)
            if m:
                raise RuntimeError(f"Privacy leak check failed in {rel}: {reason} ({m.group(0)!r})")

    print(f"[ok] Open-source privacy & hygiene scan passed ({len(candidate_files)} publishable files)")


def main():
    check_python()
    check_css_and_dict()
    check_adapters()
    check_js_and_pulse()
    check_privacy_and_hygiene()
    print("\nALL ANTIGRAVITY STUDIO KIT CHECKS PASSED!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
