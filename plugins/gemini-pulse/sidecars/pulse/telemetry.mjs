import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { homedir, userInfo } from "node:os";
import { dirname, isAbsolute, join, parse, resolve } from "node:path";
import { fileURLToPath } from "node:url";

let DatabaseSync = null;
try {
  const sqliteMod = await import("node:sqlite");
  DatabaseSync = sqliteMod.DatabaseSync || null;
} catch {
  DatabaseSync = null;
}

export const HOME = homedir();
const GEMINI_DIR = join(HOME, ".gemini");
export const CONFIG_DIR = join(GEMINI_DIR, "config");

function resolveAgyDir() {
  const explicit = String(process.env.ANTIGRAVITY_APP_DATA_DIR || "").trim();
  if (explicit && existsSync(explicit)) return explicit;

  const sidecarData = String(process.env.ANTIGRAVITY_SIDECAR_DATA_DIR || "").trim();
  if (sidecarData) {
    let cur = resolve(sidecarData);
    for (let i = 0; i < 4; i++) {
      if (existsSync(join(cur, "brain")) || existsSync(join(cur, "conversation_summaries.db"))) {
        return cur;
      }
      const parent = dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }

  // Scan ~/.gemini/antigravity* so official, Insiders, and Mac Community Preview all resolve cleanly
  const candidates = [];
  if (existsSync(GEMINI_DIR)) {
    try {
      for (const ent of readdirSync(GEMINI_DIR, { withFileTypes: true })) {
        const lower = ent.name.toLowerCase();
        if (!ent.isDirectory() || !lower.startsWith("antigravity")) continue;
        if (lower.includes("backup") || lower.endsWith("-ide")) continue;
        const full = join(GEMINI_DIR, ent.name);
        const db = join(full, "conversation_summaries.db");
        const brain = join(full, "brain");
        if (!existsSync(db) && !existsSync(brain)) continue;
        let mtime = 0;
        try { if (existsSync(db)) mtime = Math.max(mtime, statSync(db).mtimeMs); } catch {}
        try { if (existsSync(brain)) mtime = Math.max(mtime, statSync(brain).mtimeMs); } catch {}
        candidates.push({ full, mtime });
      }
    } catch {}
  }
  if (candidates.length > 0) {
    candidates.sort((a, b) => b.mtime - a.mtime);
    return candidates[0].full;
  }
  return join(GEMINI_DIR, "antigravity");
}

export const AGY_DIR = resolveAgyDir();
export const BRAIN_DIR = join(AGY_DIR, "brain");
const DB_PATH = join(AGY_DIR, "conversation_summaries.db");
export const DATA_DIR = process.env.ANTIGRAVITY_SIDECAR_DATA_DIR || join(AGY_DIR, "sidecar_data", "gemini-pulse");
const SETTINGS_PATH = join(DATA_DIR, "settings.json");

const DEFAULT_SETTINGS = {
  capMode: "compact",  // "compact" (512K Antigravity auto-compaction ceiling) | "physical" (1M real model window)
  themeHint: "auto"    // "auto" | "google" | "claude" | "codex" | "dark"
};

export function loadSettings() {
  try {
    if (existsSync(SETTINGS_PATH)) {
      const raw = JSON.parse(readFileSync(SETTINGS_PATH, "utf8"));
      return { ...DEFAULT_SETTINGS, ...raw };
    }
  } catch {}
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(patch) {
  const next = { ...loadSettings(), ...(patch || {}) };
  if (next.capMode !== "compact" && next.capMode !== "physical") next.capMode = "compact";
  try {
    mkdirSync(dirname(SETTINGS_PATH), { recursive: true });
    writeFileSync(SETTINGS_PATH, JSON.stringify(next, null, 2), "utf8");
  } catch {}
  return next;
}

// ---------------- Language Server Official Quota & Models ----------------

let quotaCache = {
  ts: 0,
  lastTryTs: 0,
  pools: [],
  modelCaps: {},
  account: "",
  error: null
};

function normalizeLoopbackBaseUrl(rawAddr) {
  const s = String(rawAddr || "").trim().replace(/\/+$/, "");
  if (!s) return "";
  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      const h = u.hostname.toLowerCase();
      if (h === "127.0.0.1" || h === "localhost" || h === "::1" || h === "[::1]") return s;
    } catch {}
    return "";
  }
  if (/^(127\.0\.0\.1|localhost|\[::1\]):\d{1,5}$/i.test(s)) {
    return `http://${s}`;
  }
  return "";
}

function postLoopbackJson(fullUrl, csrfToken, bodyObj, timeoutMs = 4500) {
  return new Promise((resolvePromise, reject) => {
    let parsed;
    try {
      parsed = new URL(fullUrl);
    } catch (e) {
      reject(e);
      return;
    }
    const isHttps = parsed.protocol === "https:";
    const mod = isHttps ? https : http;
    const payload = Buffer.from(JSON.stringify(bodyObj || {}), "utf8");

    const req = mod.request(
      {
        hostname: parsed.hostname.replace(/^\[|\]$/g, ""),
        port: Number(parsed.port || (isHttps ? 443 : 80)),
        path: parsed.pathname + parsed.search,
        method: "POST",
        rejectUnauthorized: false,
        headers: {
          "Content-Type": "application/json",
          "Connect-Protocol-Version": "1",
          "Content-Length": payload.length,
          ...(csrfToken
            ? {
                "x-codeium-csrf-token": csrfToken,
                "x-antigravity-csrf-token": csrfToken
              }
            : {})
        }
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolvePromise(JSON.parse(text || "{}"));
            } catch (err) {
              reject(err);
            }
          } else {
            const detail = text ? `: ${text.replace(/\s+/g, " ").trim().slice(0, 180)}` : "";
            reject(new Error(`HTTP ${res.statusCode}${detail}`));
          }
        });
      }
    );
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error("timeout"));
    });
    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

async function callLsMethod(method, body = {}, timeoutMs = 4500) {
  const baseUrl = normalizeLoopbackBaseUrl(process.env.ANTIGRAVITY_LS_ADDRESS);
  const csrf = String(process.env.ANTIGRAVITY_CSRF_TOKEN || "").trim();
  if (!baseUrl) throw new Error("LS address unavailable");
  const url = `${baseUrl}/exa.language_server_pb.LanguageServerService/${method}`;
  try {
    return await postLoopbackJson(url, csrf, body, timeoutMs);
  } catch (err) {
    if (url.startsWith("http://")) {
      const httpsUrl = "https://" + url.slice("http://".length);
      return await postLoopbackJson(httpsUrl, csrf, body, timeoutMs);
    }
    throw err;
  }
}

async function callProductService(service, method, body = {}, timeoutMs = 8000) {
  const baseUrl = normalizeLoopbackBaseUrl(process.env.ANTIGRAVITY_LS_ADDRESS);
  const csrf = String(process.env.ANTIGRAVITY_CSRF_TOKEN || "").trim();
  if (!baseUrl) throw new Error("LS address unavailable");
  const url = `${baseUrl}/${service}/${method}`;
  try {
    return await postLoopbackJson(url, csrf, body, timeoutMs);
  } catch (err) {
    if (url.startsWith("http://")) {
      const httpsUrl = "https://" + url.slice("http://".length);
      return await postLoopbackJson(httpsUrl, csrf, body, timeoutMs);
    }
    throw err;
  }
}

function parseIsoMs(iso) {
  if (!iso || typeof iso !== "string") return 0;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

function quotaWindow(bucket) {
  const period = [bucket.window, bucket.windowType, bucket.displayName, bucket.bucketId, bucket.name]
    .filter(Boolean).join(" ").toLowerCase();
  if (/weekly|\bweek\b|7[-_ ]?(?:d\b|days?)|604800s|每周|周限/.test(period)) return "windowWeekly";
  if (/5\s*[-_]?\s*h(?:ours?)?\b|five[-_ ]?hours?|18000s|5\s*小时/.test(period)) return "window5h";
  return null;
}

function normalizeQuotaBucket(bucket, now) {
  const remaining = bucket.remaining;
  const fraction = bucket.remainingFraction ?? remaining?.remainingFraction ??
    (remaining?.case === "remainingFraction" ? remaining.value : undefined);
  let value = typeof fraction === "number" ? fraction :
    typeof bucket.remainingPercentage === "number" ? bucket.remainingPercentage / 100 : null;
  if (bucket.disabled || !Number.isFinite(value)) value = null;
  if (value !== null) value = Math.max(0, Math.min(1, value));
  const stamp = bucket.resetTime ?? bucket.refreshTime ?? bucket.expiresAt;
  const resetMs = typeof stamp === "object" && stamp?.seconds != null ?
    1000 * Number(stamp.seconds) : parseIsoMs(stamp);
  const remainingPct = value === null ? null : Math.round(100 * value);
  return {
    remainingFraction: value, remainingPct, usedPct: remainingPct === null ? null : 100 - remainingPct,
    resetTime: resetMs > 0 ? new Date(resetMs).toISOString() : null,
    resetInSec: resetMs > now ? Math.round((resetMs - now) / 1000) : null,
    disabled: Boolean(bucket.disabled)
  };
}

function quotaFamily(label) {
  if (/claude|gpt|anthropic|third[-_ ]?party|non[-_ ]?gemini|sonnet|opus/i.test(label)) return "claude_gpt";
  if (/helium/i.test(label)) return "helium";
  if (/hydrogen/i.test(label)) return "hydrogen";
  if (/carbon/i.test(label)) return "carbon";
  if (/argon/i.test(label)) return "argon";
  if (/gemini|google|orchestrat/i.test(label)) return "gemini";
  return "";
}

function readQuotaGroups(summary, now) {
  const groups = Array.isArray(summary?.groups) ? summary.groups : [];
  let source = groups;
  if (!groups.length && Array.isArray(summary?.buckets)) {
    const byGroup = new Map();
    for (const bucket of summary.buckets) {
      const id = bucket.groupId || bucket.groupName || quotaFamily(bucket.bucketId || bucket.name || "") || "quota";
      if (!byGroup.has(id)) byGroup.set(id, { groupId: id, displayName: bucket.groupName || id, buckets: [] });
      byGroup.get(id).buckets.push(bucket);
    }
    source = [...byGroup.values()];
  }
  return source.map((group, i) => {
    const label = group.displayName || group.name || group.title || group.groupId || "模型额度";
    const family = quotaFamily(label) || quotaFamily(group.groupId || group.id || "");
    const key = String(group.groupId || group.id || family || label || i);
    const pool = { key, label, family, accent: family === "claude_gpt" ? "amber" : "blue", models: [], window5h: null, windowWeekly: null };
    for (const bucket of Array.isArray(group.buckets) ? group.buckets : [group]) {
      const window = quotaWindow(bucket);
      if (window) pool[window] = normalizeQuotaBucket(bucket, now);
    }
    return pool;
  }).filter(pool => pool.window5h || pool.windowWeekly);
}

function activeQuotaPool(pools, model) {
  const family = quotaFamily(model || "");
  return pools.find(pool => family && pool.family === family) ||
    (["carbon", "argon", "hydrogen", "helium"].includes(family) ? pools.find(pool => pool.family === "gemini") : null) ||
    (pools.length === 1 ? pools[0] : null);
}

const STATIC_META_TTL_MS = 60 * 60 * 1000;
const STATIC_META_RETRY_MS = 5 * 60 * 1000;

let staticMetaCache = {
  ts: 0,
  lastTryTs: 0,
  modelCaps: {},
  modelCatalog: [],
  account: ""
};
let pendingStaticMeta = null;

let pendingQuota = null;
let pendingForcedQuota = null;

async function ensureStaticMeta(force = false) {
  const now = Date.now();
  if (pendingStaticMeta) return pendingStaticMeta;
  const hasCaps = Object.keys(staticMetaCache.modelCaps).length > 0;
  if (!force && staticMetaCache.ts > 0 && now - staticMetaCache.ts < STATIC_META_TTL_MS && hasCaps) {
    return staticMetaCache;
  }
  if (!force && staticMetaCache.lastTryTs > 0 && now - staticMetaCache.lastTryTs < STATIC_META_RETRY_MS) {
    return staticMetaCache;
  }
  pendingStaticMeta = (async () => {
    staticMetaCache.lastTryTs = Date.now();
    const [status, models] = await Promise.allSettled([
      callLsMethod("GetUserStatus", {}, 3500),
      callLsMethod("GetAvailableModels", {}, 4000)
    ]);
    const caps = { ...staticMetaCache.modelCaps };
    const modelCatalog = [];
    if (models.status === "fulfilled" && models.value) {
      const catalog = models.value?.response?.models ?? models.value?.models ?? {};
      for (const [key, info] of Object.entries(catalog)) {
        const canonicalId = String(info?.model || key || "").trim();
        if (canonicalId) {
          modelCatalog.push({
            id: canonicalId,
            key: String(key || "").trim(),
            label: String(info?.displayName || info?.label || info?.name || humanizeModelName(canonicalId)).trim()
          });
        }
        if (Number(info?.maxTokens) > 0) {
          caps[key.toLowerCase()] = Number(info.maxTokens);
          if (info.model) caps[String(info.model).toLowerCase()] = Number(info.maxTokens);
        }
      }
    }
    let account = staticMetaCache.account;
    if (status.status === "fulfilled" && status.value) {
      const user = status.value?.userStatus || status.value?.response?.userStatus || {};
      const plan = user.planStatus?.planInfo?.planName || user.tierName || user.planName || "";
      if (plan) account = String(plan);
    }
    staticMetaCache = {
      ts: Object.keys(caps).length > 0 ? Date.now() : staticMetaCache.ts,
      lastTryTs: staticMetaCache.lastTryTs,
      modelCaps: caps,
      modelCatalog: modelCatalog.length > 0 ? modelCatalog : staticMetaCache.modelCatalog,
      account
    };
    return staticMetaCache;
  })().finally(() => { pendingStaticMeta = null; });
  return pendingStaticMeta;
}

export async function fetchQuotaSnapshot(force = false) {
  const now = Date.now();
  if (pendingForcedQuota) return pendingForcedQuota;
  if (pendingQuota && !force) return pendingQuota;
  if (!force && !quotaCache.error && quotaCache.ts && now - quotaCache.ts < 12000) return { ...quotaCache, stale: false };
  if (!force && quotaCache.error && now - quotaCache.lastTryTs < 5000) return { ...quotaCache, stale: true };
  if (force) {
    pendingForcedQuota = (pendingQuota || Promise.resolve()).then(() => loadQuota(true))
      .finally(() => { pendingForcedQuota = null; });
    return pendingForcedQuota;
  }
  pendingQuota = loadQuota(false).finally(() => { pendingQuota = null; });
  return pendingQuota;
}

async function loadQuota(force) {
  quotaCache.lastTryTs = Date.now();
  const [quota, meta] = await Promise.allSettled([
    callLsMethod("RetrieveUserQuotaSummary", { forceRefresh: force }, 5000),
    ensureStaticMeta(false)
  ]);
  const resolvedMeta = meta.status === "fulfilled" ? meta.value : staticMetaCache;
  quotaCache.modelCaps = resolvedMeta.modelCaps;
  quotaCache.account = resolvedMeta.account || quotaCache.account;

  const summary = quota.status === "fulfilled" ? (quota.value?.response ?? quota.value) : null;
  const now = Date.now();
  const pools = readQuotaGroups(summary, now);
  if (pools.length) {
    quotaCache = { ...quotaCache, pools, ts: now, error: null };
    return { ...quotaCache, stale: false };
  }
  quotaCache.error = quota.status === "rejected" ? "宿主额度接口暂时不可用" : "宿主未返回五小时或每周额度";
  return { ...quotaCache, stale: true };
}

// ---------------- Local Workspace Overhead Estimation ----------------

let staticOverheadCache = { ts: 0, rulesTokens: 1200, skillsTokens: 2400, mcpTokens: 2800 };

function getStaticPromptOverhead() {
  const now = Date.now();
  if (now - staticOverheadCache.ts < 30000) return staticOverheadCache;
  let rulesChars = 0;
  let skillsCount = 0;
  let mcpToolsCount = 0;
  try {
    const geminiMd = join(GEMINI_DIR, "GEMINI.md");
    if (existsSync(geminiMd)) rulesChars += statSync(geminiMd).size;
    const rulesDir = join(CONFIG_DIR, "rules");
    if (existsSync(rulesDir)) {
      for (const f of readdirSync(rulesDir)) {
        try { rulesChars += statSync(join(rulesDir, f)).size; } catch {}
      }
    }
    const skillsDir = join(CONFIG_DIR, "skills");
    if (existsSync(skillsDir)) skillsCount += readdirSync(skillsDir).length;
    const pluginsDir = join(CONFIG_DIR, "plugins");
    if (existsSync(pluginsDir)) skillsCount += readdirSync(pluginsDir).length * 2;
    const mcpRoot = join(AGY_DIR, "mcp");
    if (existsSync(mcpRoot)) {
      for (const srv of readdirSync(mcpRoot)) {
        try { mcpToolsCount += readdirSync(join(mcpRoot, srv)).filter((x) => x.endsWith(".json")).length; } catch {}
      }
    }
  } catch {}
  staticOverheadCache = {
    ts: now,
    rulesTokens: Math.max(600, Math.round(rulesChars / 3.2)),
    skillsTokens: Math.max(900, skillsCount * 115),
    mcpTokens: Math.max(1200, 2200 + mcpToolsCount * 55)
  };
  return staticOverheadCache;
}

// ---------------- Conversation Discovery & Transcript Parsing (Cached) ----------------

const INLINE_ASK_TITLE_PREFIX_RE = /^旁注追问\s*[:：]/;
const INLINE_ASK_UUID_RE = /^[0-9a-f-]{36}$/i;
const inlineAskConvIds = new Set();
const inlineAskSessions = new Map();
const MAX_INLINE_ASK_SESSIONS = 40;

function isEphemeralSideAskConv(id, title = "") {
  if (id && inlineAskConvIds.has(id)) return true;
  if (title && INLINE_ASK_TITLE_PREFIX_RE.test(String(title).trim())) return true;
  return false;
}

let convListCache = { ts: 0, limit: 0, dbSig: "", brainSig: "", items: [] };

function statSig(path) {
  try {
    const st = statSync(path);
    return `${st.mtimeMs}:${st.size}`;
  } catch {
    return "";
  }
}

export function listConversations(limit = 16) {
  const now = Date.now();
  const dbSig = statSig(DB_PATH);
  const brainSig = statSig(BRAIN_DIR);
  if (
    convListCache.items.length > 0 &&
    convListCache.limit >= limit &&
    convListCache.dbSig === dbSig &&
    convListCache.brainSig === brainSig &&
    now - convListCache.ts < 3500
  ) {
    // Refresh only top item mtime in case the active transcript grew without touching directory mtime
    const top = convListCache.items[0];
    if (top) {
      try {
        const st = statSync(top.logPath);
        top.mtimeMs = st.mtimeMs;
        top.size = st.size;
      } catch {}
    }
    return convListCache.items.slice(0, limit);
  }

  const items = [];
  if (DatabaseSync && existsSync(DB_PATH)) {
    let db = null;
    try {
      db = new DatabaseSync(DB_PATH, { readOnly: true });
      const rows = db.prepare(`
        SELECT conversation_id, title, last_user_input_time, last_modified_time
        FROM conversation_summaries
        WHERE nesting_depth = 0
          AND source != 'CORTEX_TRAJECTORY_SOURCE_CLI'
        ORDER BY last_modified_time DESC, last_user_input_time DESC
        LIMIT ?
      `).all(limit * 2);

      for (const row of rows) {
        const id = row.conversation_id;
        if (isEphemeralSideAskConv(id, row.title)) continue;
        const logPath = join(BRAIN_DIR, id, ".system_generated", "logs", "transcript.jsonl");
        if (!existsSync(logPath)) continue;
        try {
          const st = statSync(logPath);
          items.push({ id, title: row.title || "", logPath, mtimeMs: st.mtimeMs, size: st.size });
          if (items.length >= limit) break;
        } catch {}
      }
    } catch {} finally {
      try { db?.close(); } catch {}
    }
  }

  if (items.length === 0 && existsSync(BRAIN_DIR)) {
    try {
      for (const ent of readdirSync(BRAIN_DIR, { withFileTypes: true })) {
        if (!ent.isDirectory()) continue;
        if (isEphemeralSideAskConv(ent.name)) continue;
        const logPath = join(BRAIN_DIR, ent.name, ".system_generated", "logs", "transcript.jsonl");
        if (!existsSync(logPath)) continue;
        try {
          const st = statSync(logPath);
          items.push({ id: ent.name, title: "", logPath, mtimeMs: st.mtimeMs, size: st.size });
        } catch {}
      }
    } catch {}
  }

  items.sort((a, b) => b.mtimeMs - a.mtimeMs);
  convListCache = { ts: now, limit, dbSig, brainSig, items };
  return items.slice(0, limit);
}

export function resolveModelLimits(modelId, modelCaps = {}, capMode = "compact") {
  const id = String(modelId || "").toLowerCase();
  let physicalCap = modelCaps[id] || 1048576;
  if (/gpt-oss-120b/i.test(id)) physicalCap = modelCaps[id] || 131072;
  else if (/claude|sonnet|opus/i.test(id)) physicalCap = modelCaps[id] || 1000000;
  else if (/gpt/i.test(id)) physicalCap = modelCaps[id] || 256000;

  const compactCap = Math.min(524288, physicalCap);
  const effectiveLimit = capMode === "physical" ? physicalCap : compactCap;
  return { effectiveLimit, compactCap, physicalCap, capMode };
}

export function humanizeModelName(modelId) {
  const s = String(modelId || "").trim();
  if (!s || s === "unknown") return "上下文自动压缩";
  if (/flash-worker/i.test(s)) return "Gemini Flash · 子任务";
  const bare = s.includes("/") ? s.slice(s.lastIndexOf("/") + 1) : s;
  if (/^deepseek[-_ ]?v(\d+(?:\.\d+)?)(?:[-_ ]?([a-z0-9]+))?/i.test(bare)) {
    return bare.replace(/^deepseek[-_ ]?v(\d+(?:\.\d+)?)(?:[-_ ]?([a-z0-9]+))?/i, (_, v, tier) =>
      `DeepSeek V${v}${tier ? " " + tier.charAt(0).toUpperCase() + tier.slice(1) : ""}`
    );
  }
  if (/^deepseek[-_ ]?r(\d+(?:\.\d+)?)/i.test(bare)) {
    return bare.replace(/^deepseek[-_ ]?r(\d+(?:\.\d+)?)/i, (_, v) => `DeepSeek R${v}`);
  }
  if (/^deepseek[-_ ]?(reasoner|chat|coder)/i.test(bare)) {
    return bare.replace(/^deepseek[-_ ]?(reasoner|chat|coder)/i, (_, t) =>
      `DeepSeek ${t.charAt(0).toUpperCase() + t.slice(1)}`
    );
  }
  return bare
    .replace(/^gemini-(\d(?:\.\d)?)-([a-z]+)-([a-z]+)$/i, (_, v, tier, eff) =>
      `Gemini ${v} ${tier.charAt(0).toUpperCase() + tier.slice(1)} · ${eff.toUpperCase()}`
    )
    .replace(/^claude-([a-z]+)-(\d+)-(\d+)-([a-z]+)$/i, (_, t, a, b, eff) =>
      `Claude ${t.charAt(0).toUpperCase() + t.slice(1)} ${a}.${b} · ${eff.toUpperCase()}`
    )
    .replace(/^claude-([a-z]+)-(\d+)-(\d+)$/i, (_, t, a, b) =>
      `Claude ${t.charAt(0).toUpperCase() + t.slice(1)} ${a}.${b}`
    );
}

export function classifyModelMeta(modelId) {
  const raw = String(modelId || "").trim();
  const lower = raw.toLowerCase();
  const label = humanizeModelName(raw);

  let family = "other";
  let tone = "other";
  if (/deepseek|dsh/i.test(lower)) { family = "deepseek"; tone = "deepseek"; }
  else if (/opus/i.test(lower)) { family = "anthropic"; tone = "opus"; }
  else if (/sonnet|haiku|claude/i.test(lower)) { family = "anthropic"; tone = "sonnet"; }
  else if (/neon/i.test(lower)) { family = "google"; tone = "neon"; }
  else if (/carbon/i.test(lower)) { family = "google"; tone = "carbon"; }
  else if (/argon/i.test(lower)) { family = "google"; tone = "argon"; }
  else if (/hydrogen/i.test(lower)) { family = "google"; tone = "hydrogen"; }
  else if (/flash/i.test(lower)) { family = "google"; tone = "flash"; }
  else if (/gpt|\bo[134]\b|openai|codex/i.test(lower)) { family = "openai"; tone = "gpt"; }
  else if (/gemini/i.test(lower)) { family = "google"; tone = "neon"; }

  let effort = "";
  const effMatch = label.match(/[·•]\s*(XHIGH|HIGH|MEDIUM|MED|LOW|MINIMAL|MAX)\b/i)
    || raw.match(/[-_](xhigh|high|medium|low|minimal|max)$/i);
  if (effMatch) {
    const e = effMatch[1].toUpperCase();
    effort = e === "MEDIUM" ? "MED" : (e === "MINIMAL" ? "MIN" : e);
  }

  let shortName = label.replace(/\s*[·•]\s*(?:XHIGH|HIGH|MEDIUM|MED|LOW|MINIMAL|MAX)\b/i, "").trim();
  shortName = shortName
    .replace(/^Claude\s+/i, "")
    .replace(/^Gemini\s+/i, "Gemini ")
    .trim();
  if (!shortName || shortName === "上下文自动压缩") shortName = raw || "AI 模型";

  return { model: raw, label, shortName, family, tone, effort };
}

function normalizeFpText(raw) {
  return String(raw || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~>#|]/g, " ")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function parseMaybeQuotedArg(val) {
  if (typeof val !== "string") return val == null ? "" : String(val);
  const t = val.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    try {
      const parsed = JSON.parse(t);
      if (typeof parsed === "string") return parsed;
    } catch {}
    return t.slice(1, -1);
  }
  return t;
}

function extractCliDispatchedModel(cmd) {
  const s = String(cmd || "");
  if (!s) return "";
  const m = s.match(/(?:^|[\s;&|])(?:agy|claude|codex|dsh|deepseek)\b[^\n]*?--model(?:=|\s+)["']?([a-zA-Z0-9._/-]+)["']?/i);
  return m ? m[1] : "";
}

function basenameQuick(filePath) {
  const clean = String(filePath || "").replace(/\\/g, "/").replace(/\/+$/, "");
  if (!clean) return "";
  const idx = clean.lastIndexOf("/");
  return idx >= 0 ? clean.slice(idx + 1) : clean;
}

function buildTurnTaskSummary(acc) {
  if (!acc) return "完成回复";
  const parts = [];
  if (acc.dispatched.length > 0) {
    const names = [...new Set(acc.dispatched.map((w) => w.shortName).filter(Boolean))].slice(0, 2);
    if (names.length) parts.push(`调度 ${names.join(" + ")}`);
  }
  if (acc.editedFiles.size > 0) {
    const files = [...acc.editedFiles];
    parts.push(files.length === 1 ? `修改 ${files[0]}` : `改动 ${files.length} 个文件`);
  }
  if (acc.cmdSummaries.length > 0) {
    const lastCmd = acc.cmdSummaries[acc.cmdSummaries.length - 1];
    parts.push(lastCmd.length > 16 ? lastCmd.slice(0, 15) + "…" : lastCmd);
  } else if (acc.cmdCount > 0) {
    parts.push(acc.cmdCount > 1 ? `执行 ${acc.cmdCount} 次命令` : "执行终端命令");
  }
  if (parts.length === 0) {
    if (acc.planned) parts.push("制定执行方案");
    else if (acc.searched) parts.push("联网与代码检索");
    else if (acc.readCount > 0) parts.push(`查阅 ${acc.readCount} 份文件`);
    else if (acc.asked) parts.push("确认关键细节");
    else parts.push("分析并作答");
  }
  const joined = parts.slice(0, 2).join(" · ");
  return joined.length > 34 ? joined.slice(0, 33) + "…" : joined;
}

const USER_CRITICIZE_RE = /(?:做得|做到|写得|改得|跑得|画得|表现)?(?:很差|太差|好差|不行|太烂|垃圾|糊弄|偷懒|没改好|没修好|还是报错|又报错|又错了|搞错了|完全不对|重做|重写|重新来|打.{0,3}巴掌|敲打|太慢了|卡死了)|(?:still broken|wrong answer|redo it|terrible|bad job)/i;
const USER_PRAISE_RE = /(?:做得|干得|写得|改得|画得)?(?:很棒|太棒|不错|漂亮|太强|好强|牛逼|好牛|真牛|完美|好丝滑|真丝滑|超丝滑|厉害|点赞|夸夸|满分|太好看了|真好看)|(?:awesome|great job|well done|looks great|perfect!)/i;
const TOOL_ERROR_RE = /Command exited with code [1-9]\d*|FATAL:|Traceback \(most recent|SyntaxError:|TypeError:|ReferenceError:|UnhandledPromiseRejection|EACCES:|ENOENT:|timed out|RuntimeError:|exit status [1-9]\d*/i;
const TOOL_BENIGN_RE = /Command exited with code 0|0 errors?|no errors?/i;

function createTurnAcc() {
  return {
    startedAtMs: 0,
    models: [],
    editedFiles: new Set(),
    cmdSummaries: [],
    cmdCount: 0,
    readCount: 0,
    toolCount: 0,
    planned: false,
    searched: false,
    asked: false,
    dispatched: [],
    errorCount: 0,
    fatalError: false,
    errorReason: "",
    pendingCliWorker: null
  };
}

const transcriptMemo = new Map();

export function parseConversationTranscript(logPath, modelCaps = {}, capMode = "compact") {
  let st;
  try {
    st = statSync(logPath);
  } catch {
    return null;
  }
  const memoKey = `${logPath}:${capMode}`;
  const hit = transcriptMemo.get(memoKey);
  if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) {
    return hit.data;
  }

  let raw = "";
  try {
    raw = readFileSync(logPath, "utf8");
  } catch {
    return null;
  }

  const events = [];
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    try { events.push(JSON.parse(t)); } catch {}
  }

  let turns = 0;
  let steps = 0;
  let totalInput = 0;
  let totalCacheRead = 0;
  let totalOutput = 0;
  let validDurationSec = 0;
  let validOutputTokens = 0;
  let latestContextTokens = 0;
  let latestInputTokens = 0;
  let latestCacheTokens = 0;
  let latestOutputTokens = 0;
  let latestCacheHitPct = 0;
  let latestStepTokPerSec = 0;
  let activeModel = "";
  let titlePreview = "";
  let latestResponseText = "";
  let latestResponseAt = null;
  let lastEventType = "";
  let lastEventAtMs = 0;

  let userReplyChars = 0;
  let toolIoChars = 0;
  let thinkingChars = 0;

  const stepHistory = [];
  const responseAttributions = [];
  let turnAcc = createTurnAcc();
  let lastEmittedModel = "";
  let latestFeedbackSignal = null;

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (ev && ev.type) lastEventType = String(ev.type);
    const evMs = parseIsoMs(ev?.created_at);
    if (evMs > lastEventAtMs) lastEventAtMs = evMs;

    if (ev.type === "ERROR_MESSAGE") {
      turnAcc.errorCount += 1;
      turnAcc.fatalError = true;
      turnAcc.errorReason = "模型调用异常报错";
      if (responseAttributions.length > 0 && !turnAcc.startedAtMs) {
        const lastR = responseAttributions[responseAttributions.length - 1];
        lastR.errorCount += 1;
        lastR.status = "error";
        lastR.errorReason = "接口报错";
      }
      continue;
    }

    if (ev.source === "USER_EXPLICIT" && ev.type === "USER_INPUT") {
      turns += 1;
      const c = typeof ev.content === "string" ? ev.content : JSON.stringify(ev.content || "");
      userReplyChars += c.length;
      const reqMatch = typeof ev.content === "string"
        ? ev.content.match(/<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/)
        : null;
      const cleanUserText = (reqMatch ? reqMatch[1] : (typeof ev.content === "string" ? ev.content : "")).replace(/\s+/g, " ").trim();
      if (!titlePreview && cleanUserText) {
        titlePreview = cleanUserText.slice(0, 44);
      }
      if (responseAttributions.length > 0 && cleanUserText && cleanUserText.length <= 280) {
        const prevResp = responseAttributions[responseAttributions.length - 1];
        const stepId = ev.step_index != null ? ev.step_index : i;
        if (USER_CRITICIZE_RE.test(cleanUserText)) {
          prevResp.userFeedback = "criticized";
          latestFeedbackSignal = {
            id: `fb_slap_${stepId}`,
            kind: "slap",
            targetId: prevResp.id,
            model: prevResp.model,
            shortName: prevResp.shortName,
            reason: "主人不太满意，上去拍两巴掌！"
          };
        } else if (USER_PRAISE_RE.test(cleanUserText)) {
          prevResp.userFeedback = "praised";
          latestFeedbackSignal = {
            id: `fb_praise_${stepId}`,
            kind: "praise",
            targetId: prevResp.id,
            model: prevResp.model,
            shortName: prevResp.shortName,
            reason: "主人夸干得漂亮！"
          };
        }
      }
      turnAcc = createTurnAcc();
      turnAcc.startedAtMs = evMs;
      continue;
    }

    if (ev.type === "TOOL_RESULT" || ev.type === "OBSERVATION" || ev.source === "TOOL" || ev.type === "GENERIC") {
      const c = typeof ev.content === "string" ? ev.content : JSON.stringify(ev);
      toolIoChars += c.length;
      const isErr = ev.status === "ERROR" || (TOOL_ERROR_RE.test(c) && !TOOL_BENIGN_RE.test(c));
      if (isErr) {
        turnAcc.errorCount += 1;
        if (!turnAcc.errorReason) {
          const codeM = c.match(/Command exited with code (\d+)/i);
          turnAcc.errorReason = codeM ? `命令报错退出 (${codeM[1]})` : "工具执行失败";
        }
        if (turnAcc.pendingCliWorker) {
          turnAcc.pendingCliWorker.status = "error";
          turnAcc.pendingCliWorker = null;
        }
      } else if (turnAcc.pendingCliWorker && ev.status === "DONE") {
        turnAcc.pendingCliWorker.status = "done";
        turnAcc.pendingCliWorker = null;
      }
      continue;
    }

    if (ev.type === "PLANNER_RESPONSE") {
      steps += 1;
      const inTok = Number(ev.input_tokens || 0);
      const cacheTok = Number(ev.cache_read_tokens || 0);
      const outTok = Number(ev.output_tokens || 0);
      const stepModel = String(ev.model || activeModel || "").trim();
      if (ev.model) activeModel = String(ev.model);
      if (!turnAcc.startedAtMs && evMs) turnAcc.startedAtMs = evMs;
      if (stepModel && !turnAcc.models.includes(stepModel)) {
        turnAcc.models.push(stepModel);
      }

      if (ev.thinking) thinkingChars += String(ev.thinking).length;
      const respRaw = ev.response ?? ev.content ?? ev.text ?? "";
      let respStr = "";
      if (typeof respRaw === "string") {
        respStr = respRaw;
      } else if (Array.isArray(respRaw)) {
        respStr = respRaw.map((p) => (typeof p === "string" ? p : (p && typeof p.text === "string" ? p.text : ""))).filter(Boolean).join("\n");
      } else if (respRaw && typeof respRaw === "object" && typeof respRaw.text === "string") {
        respStr = respRaw.text;
      }
      const cleanedResp = respStr.trim();
      if (cleanedResp) {
        userReplyChars += respStr.length;
        latestResponseText = cleanedResp.length > 16000 ? cleanedResp.slice(0, 16000) : cleanedResp;
        latestResponseAt = ev.created_at || null;
      }

      if (Array.isArray(ev.tool_calls) && ev.tool_calls.length > 0) {
        toolIoChars += JSON.stringify(ev.tool_calls).length * 2.2;
        for (const tc of ev.tool_calls) {
          if (!tc || typeof tc !== "object") continue;
          const tname = String(tc.name || "");
          const targs = (tc.args && typeof tc.args === "object") ? tc.args : {};
          turnAcc.toolCount += 1;
          if (tname === "write_file" || tname === "edit_file") {
            const fp = basenameQuick(parseMaybeQuotedArg(targs.Path || targs.path || ""));
            if (fp) turnAcc.editedFiles.add(fp);
          } else if (tname === "run_command") {
            turnAcc.cmdCount += 1;
            const cmdLine = parseMaybeQuotedArg(targs.CommandLine || "");
            const summary = parseMaybeQuotedArg(targs.toolSummary || "");
            if (summary) turnAcc.cmdSummaries.push(summary);
            const cliModel = extractCliDispatchedModel(cmdLine);
            if (cliModel) {
              const cm = classifyModelMeta(cliModel);
              const worker = {
                id: `cli_${ev.step_index != null ? ev.step_index : i}_${turnAcc.dispatched.length}`,
                model: cm.model,
                shortName: cm.shortName,
                family: cm.family,
                tone: cm.tone,
                effort: cm.effort,
                role: summary || "CLI 跨模型任务",
                status: "running"
              };
              turnAcc.dispatched.push(worker);
              turnAcc.pendingCliWorker = worker;
            }
          } else if (tname === "invoke_subagent") {
            const subRole = parseMaybeQuotedArg(targs.Role || targs.TypeName || "子 Agent");
            const subModelRaw = parseMaybeQuotedArg(targs.Model || "");
            const resolvedSub = (!subModelRaw || subModelRaw === "inherit") ? stepModel : subModelRaw;
            const sm = classifyModelMeta(resolvedSub);
            turnAcc.dispatched.push({
              id: `sub_${ev.step_index != null ? ev.step_index : i}_${turnAcc.dispatched.length}`,
              model: sm.model,
              shortName: sm.shortName,
              family: sm.family,
              tone: sm.tone,
              effort: sm.effort,
              role: subRole.slice(0, 18),
              status: "done"
            });
          } else if (tname === "swarm" && parseMaybeQuotedArg(targs.action || "") === "add") {
            const swName = parseMaybeQuotedArg(targs.name || "worker");
            const swModelRaw = parseMaybeQuotedArg(targs.model || "");
            const resolvedSw = swModelRaw || stepModel;
            const sm = classifyModelMeta(resolvedSw);
            turnAcc.dispatched.push({
              id: `sw_${ev.step_index != null ? ev.step_index : i}_${turnAcc.dispatched.length}`,
              model: sm.model,
              shortName: sm.shortName,
              family: sm.family,
              tone: sm.tone,
              effort: sm.effort,
              role: `Swarm · ${swName}`,
              status: "done"
            });
          } else if (tname === "read_file" || tname === "grep_search" || tname === "find_by_name") {
            turnAcc.readCount += 1;
          } else if (tname === "search_web") {
            turnAcc.searched = true;
          } else if (tname === "exit_plan_mode" || tname === "update_steps") {
            turnAcc.planned = true;
          } else if (tname === "ask_question") {
            turnAcc.asked = true;
          }
        }
      }

      totalInput += inTok;
      totalCacheRead += cacheTok;
      totalOutput += outTok;

      const promptTok = inTok + cacheTok;
      const stepCachePct = promptTok > 0 ? (cacheTok / promptTok) * 100 : 0;
      if (promptTok + outTok > 0) {
        latestContextTokens = promptTok + outTok;
        latestInputTokens = inTok;
        latestCacheTokens = cacheTok;
        latestOutputTokens = outTok;
        latestCacheHitPct = stepCachePct;
      }

      let durationSec = 0;
      const currTs = parseIsoMs(ev.created_at);
      const prevTs = i > 0 ? parseIsoMs(events[i - 1]?.created_at) : 0;
      const nextTs = i + 1 < events.length && events[i + 1]?.type !== "USER_INPUT" ? parseIsoMs(events[i + 1]?.created_at) : 0;

      if (currTs > 0 && prevTs > 0) {
        const d = (currTs - prevTs) / 1000;
        if (d >= 0.35 && d <= 180) durationSec = d;
      }
      if (durationSec === 0 && currTs > 0 && nextTs > 0) {
        const d = (nextTs - currTs) / 1000;
        if (d >= 0.35 && d <= 180) durationSec = d;
      }

      let stepTokPerSec = 0;
      if (durationSec >= 1.2 && outTok > 0) {
        const cand = outTok / durationSec;
        if (cand <= 320) {
          stepTokPerSec = cand;
          validDurationSec += durationSec;
          validOutputTokens += outTok;
          latestStepTokPerSec = stepTokPerSec;
        }
      }

      stepHistory.push({
        step: steps,
        model: stepModel,
        modelShort: humanizeModelName(stepModel),
        inputTokens: inTok,
        cacheReadTokens: cacheTok,
        outputTokens: outTok,
        contextTokens: promptTok + outTok,
        cacheHitPct: Number(stepCachePct.toFixed(1)),
        durationSec: Number(durationSec.toFixed(1)),
        tokPerSec: Number(stepTokPerSec.toFixed(1)),
        createdAt: ev.created_at || null
      });

      if (cleanedResp) {
        const meta = classifyModelMeta(stepModel);
        const norm = normalizeFpText(cleanedResp);
        const extraModels = turnAcc.models
          .filter((m) => m && m !== stepModel)
          .map((m) => {
            const cm = classifyModelMeta(m);
            return {
              id: `orch_${ev.step_index != null ? ev.step_index : i}_${cm.tone}`,
              model: cm.model,
              shortName: cm.shortName,
              family: cm.family,
              tone: cm.tone,
              effort: cm.effort,
              role: turnAcc.planned ? "规划编排" : "前置步骤",
              status: "done"
            };
          });
        const mergedDispatched = [...extraModels, ...turnAcc.dispatched].slice(-5);
        const failedWorker = mergedDispatched.find((w) => w.status === "error");
        const turnDurSec = (currTs > 0 && turnAcc.startedAtMs > 0 && currTs > turnAcc.startedAtMs)
          ? Math.min(900, Number(((currTs - turnAcc.startedAtMs) / 1000).toFixed(1)))
          : Number(durationSec.toFixed(1));
        const prevMeta = (lastEmittedModel && lastEmittedModel !== stepModel) ? classifyModelMeta(lastEmittedModel) : null;
        const stepIdNum = ev.step_index != null ? ev.step_index : steps;

        responseAttributions.push({
          id: `r_${stepIdNum}`,
          stepIndex: stepIdNum,
          model: meta.model,
          modelLabel: meta.label,
          shortName: meta.shortName,
          family: meta.family,
          tone: meta.tone,
          effort: meta.effort,
          summary: buildTurnTaskSummary(turnAcc),
          dispatched: mergedDispatched,
          prevModelShort: prevMeta ? prevMeta.shortName : "",
          tokPerSec: Number(stepTokPerSec.toFixed(1)),
          durationSec: turnDurSec,
          outputTokens: outTok,
          toolCount: turnAcc.toolCount,
          errorCount: turnAcc.errorCount,
          fatalError: Boolean(turnAcc.fatalError || failedWorker),
          errorReason: turnAcc.errorReason || (failedWorker ? `${failedWorker.shortName} 调度失败` : ""),
          status: (turnAcc.fatalError || failedWorker || turnAcc.errorCount >= 2) ? "error" : (turnAcc.errorCount > 0 ? "warn" : "done"),
          userFeedback: "none",
          fpHead: norm.slice(0, 48),
          fpTail: norm.length > 36 ? norm.slice(-28) : "",
          createdAt: ev.created_at || null
        });

        lastEmittedModel = stepModel;
        turnAcc = createTurnAcc();
        turnAcc.startedAtMs = evMs;
      }
    }
  }

  const limits = resolveModelLimits(activeModel, modelCaps, capMode);
  const contextLimit = limits.effectiveLimit;
  const contextPct = contextLimit > 0 ? Math.min(100, (latestContextTokens / contextLimit) * 100) : 0;
  const cumulativeTokens = totalInput + totalCacheRead + totalOutput;
  const totalPromptAll = totalInput + totalCacheRead;
  const avgCacheHitPct = totalPromptAll > 0 ? (totalCacheRead / totalPromptAll) * 100 : 0;
  const avgTokPerSec = validDurationSec > 0 ? validOutputTokens / validDurationSec : 0;

  const overhead = getStaticPromptOverhead();
  let breakdown = [];
  if (latestContextTokens > 0) {
    const fixedSys = Math.min(Math.round(latestContextTokens * 0.42), overhead.mcpTokens + 3200);
    const fixedRules = Math.min(Math.round(latestContextTokens * 0.26), overhead.rulesTokens + overhead.skillsTokens);
    const dynamicBudget = Math.max(0, latestContextTokens - fixedSys - fixedRules);

    const wMsg = Math.max(200, userReplyChars);
    const wTool = Math.max(200, toolIoChars * 1.4);
    const wThink = Math.max(80, thinkingChars * 0.7);
    const wSum = wMsg + wTool + wThink;

    const tokMsg = Math.round((dynamicBudget * wMsg) / wSum);
    const tokThink = Math.round((dynamicBudget * wThink) / wSum);
    const tokTool = Math.max(0, dynamicBudget - tokMsg - tokThink);

    const rawItems = [
      { key: "tools", label: "工具与终端输出", tokens: tokTool },
      { key: "messages", label: "对话与回复正文", tokens: tokMsg },
      { key: "system", label: "系统底座与 MCP", tokens: fixedSys },
      { key: "rules", label: "全局规则与技能", tokens: fixedRules },
      { key: "thinking", label: "模型思考链", tokens: tokThink }
    ];
    breakdown = rawItems.map((it) => ({
      ...it,
      pct: Number(((it.tokens / latestContextTokens) * 100).toFixed(1))
    }));
  }

  const activeMeta = classifyModelMeta(activeModel);
  const recentResponses = responseAttributions.slice(-28);

  const result = {
    turns,
    steps,
    activeModel,
    activeModelLabel: humanizeModelName(activeModel),
    titlePreview,
    totalInput,
    totalCacheRead,
    totalOutput,
    cumulativeTokens,
    avgCacheHitPct: Number(avgCacheHitPct.toFixed(1)),
    latestCacheHitPct: Number(latestCacheHitPct.toFixed(1)),
    avgTokPerSec: Number(avgTokPerSec.toFixed(1)),
    latestStepTokPerSec: Number(latestStepTokPerSec.toFixed(1)),
    latestContextTokens,
    latestInputTokens,
    latestCacheTokens,
    latestOutputTokens,
    contextLimit,
    compactCap: limits.compactCap,
    physicalCap: limits.physicalCap,
    capMode: limits.capMode,
    contextPct: Number(contextPct.toFixed(1)),
    remainingPct: Number(Math.max(0, 100 - contextPct).toFixed(1)),
    compactionWarning: contextPct >= 80 && limits.capMode === "compact",
    breakdown,
    recentSteps: stepHistory.slice(-20).reverse(),
    latestResponseText,
    latestResponseAt,
    lastEventType,
    lastEventAtMs: lastEventAtMs || st.mtimeMs,
    supervisionStatic: {
      activeMeta,
      activeTaskHint: buildTurnTaskSummary(turnAcc),
      activeErrorCount: turnAcc.errorCount,
      activeFatalError: Boolean(turnAcc.fatalError),
      activeErrorReason: turnAcc.errorReason || "",
      activeDispatched: turnAcc.dispatched.slice(-5),
      latestFeedbackSignal,
      responses: recentResponses
    },
    updatedAt: new Date().toISOString()
  };

  if (transcriptMemo.size > 40) transcriptMemo.clear();
  transcriptMemo.set(memoKey, { mtimeMs: st.mtimeMs, size: st.size, data: result });
  return result;
}

// ---------------- 7-Day Multi-Session Trend Aggregator ----------------

let sevenDayCache = { ts: 0, days: [], models: [], totals: { tokens: 0, output: 0, cacheHitPct: 0 } };
const perFileDayMemo = new Map();

export function buildSevenDayTrend() {
  const now = Date.now();
  if (now - sevenDayCache.ts < 15000 && sevenDayCache.days.length > 0) {
    return sevenDayCache;
  }

  const dayKeys = [];
  const dayBuckets = new Map();
  for (let d = 6; d >= 0; d--) {
    const dt = new Date(now - d * 86400000);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const shortLabel = d === 0 ? "今日" : `${dt.getMonth() + 1}/${dt.getDate()}`;
    dayKeys.push(key);
    dayBuckets.set(key, { date: key, label: shortLabel, input: 0, cache: 0, output: 0, total: 0 });
  }
  const cutoffMs = now - 7.5 * 86400000;
  const modelMap = new Map();

  if (existsSync(BRAIN_DIR)) {
    try {
      for (const ent of readdirSync(BRAIN_DIR, { withFileTypes: true })) {
        if (!ent.isDirectory()) continue;
        const lp = join(BRAIN_DIR, ent.name, ".system_generated", "logs", "transcript.jsonl");
        if (!existsSync(lp)) continue;
        let st;
        try { st = statSync(lp); } catch { continue; }
        if (st.mtimeMs < cutoffMs) continue;

        let fileRecords = perFileDayMemo.get(lp);
        if (!fileRecords || fileRecords.mtimeMs !== st.mtimeMs || fileRecords.size !== st.size) {
          const recs = [];
          try {
            const txt = readFileSync(lp, "utf8");
            for (const line of txt.split(/\r?\n/)) {
              if (!line.includes("PLANNER_RESPONSE")) continue;
              const ev = JSON.parse(line);
              if (ev.type !== "PLANNER_RESPONSE") continue;
              const ms = parseIsoMs(ev.created_at) || st.mtimeMs;
              const dt = new Date(ms);
              const dk = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
              recs.push({
                dk,
                model: String(ev.model || "unknown"),
                inTok: Number(ev.input_tokens || 0),
                cacheTok: Number(ev.cache_read_tokens || 0),
                outTok: Number(ev.output_tokens || 0)
              });
            }
          } catch {}
          fileRecords = { mtimeMs: st.mtimeMs, size: st.size, recs };
          perFileDayMemo.set(lp, fileRecords);
        }

        for (const r of fileRecords.recs) {
          const b = dayBuckets.get(r.dk);
          if (!b) continue;
          const tot = r.inTok + r.cacheTok + r.outTok;
          b.input += r.inTok;
          b.cache += r.cacheTok;
          b.output += r.outTok;
          b.total += tot;

          const mPrev = modelMap.get(r.model) || { model: r.model, label: humanizeModelName(r.model), total: 0, output: 0, cache: 0, steps: 0 };
          mPrev.total += tot;
          mPrev.output += r.outTok;
          mPrev.cache += r.cacheTok;
          mPrev.steps += 1;
          modelMap.set(r.model, mPrev);
        }
      }
    } catch {}
  }

  const days = dayKeys.map((k) => dayBuckets.get(k));
  const totalTok = days.reduce((s, x) => s + x.total, 0);
  const totalPrompt = days.reduce((s, x) => s + x.input + x.cache, 0);
  const totalCache = days.reduce((s, x) => s + x.cache, 0);

  const models = [...modelMap.values()]
    .sort((a, b) => b.total - a.total)
    .slice(0, 8)
    .map((m) => ({
      ...m,
      sharePct: totalTok > 0 ? Number(((m.total / totalTok) * 100).toFixed(1)) : 0
    }));

  sevenDayCache = {
    ts: now,
    days,
    models,
    totals: {
      tokens: totalTok,
      output: days.reduce((s, x) => s + x.output, 0),
      cacheHitPct: totalPrompt > 0 ? Number(((totalCache / totalPrompt) * 100).toFixed(1)) : 0
    }
  };
  return sevenDayCache;
}

export async function buildFullTelemetryPayload({ convId = "auto", forceQuota = false, compact = false } = {}) {
  const settings = loadSettings();
  const quota = await fetchQuotaSnapshot(forceQuota);
  const conversations = listConversations(compact && convId === "auto" ? 1 : 15);

  let target = conversations[0] || null;
  if (convId && convId !== "auto") {
    const found = conversations.find((c) => c.id === convId);
    if (found) target = found;
  }

  const fullMetrics = target ? parseConversationTranscript(target.logPath, quota.modelCaps, settings.capMode) : null;
  const activePool = activeQuotaPool(quota.pools, [fullMetrics?.activeModelLabel, fullMetrics?.activeModel].filter(Boolean).join(" "));
  const nowMs = Date.now();
  const recentlyModified = Boolean(target && (nowMs - target.mtimeMs) < 6000);
  const pendingTurn = Boolean(fullMetrics && (fullMetrics.lastEventType === "USER_INPUT" || fullMetrics.lastEventType === "TOOL_RESULT" || fullMetrics.lastEventType === "OBSERVATION" || fullMetrics.lastEventType === "GENERIC"));
  const isRunning = Boolean(recentlyModified || (pendingTurn && fullMetrics && (nowMs - (fullMetrics.lastEventAtMs || 0)) < 120000));

  let supervision = null;
  if (fullMetrics && fullMetrics.supervisionStatic) {
    const sup = fullMetrics.supervisionStatic;
    const lastProgressMs = Math.max(Number(fullMetrics.lastEventAtMs || 0), Number(target?.mtimeMs || 0));
    const stallSec = isRunning && lastProgressMs > 0
      ? Math.max(0, Math.round((nowMs - lastProgressMs) / 1000))
      : 0;
    const responses = Array.isArray(sup.responses) ? sup.responses : [];
    const lastResp = responses.length > 0 ? responses[responses.length - 1] : null;
    const failedActiveWorker = (sup.activeDispatched || []).find((w) => w.status === "error");

    let latestSignal = null;
    if (sup.latestFeedbackSignal && lastResp && sup.latestFeedbackSignal.targetId === lastResp.id) {
      latestSignal = sup.latestFeedbackSignal;
    } else if (sup.activeFatalError || failedActiveWorker || sup.activeErrorCount >= 2) {
      const m = failedActiveWorker || sup.activeMeta;
      latestSignal = {
        id: `act_err_${fullMetrics.steps}_${sup.activeErrorCount}`,
        kind: "slap",
        targetId: lastResp ? lastResp.id : "latest",
        model: m.model || fullMetrics.activeModel,
        shortName: m.shortName || sup.activeMeta.shortName,
        reason: sup.activeErrorReason || (failedActiveWorker ? `${failedActiveWorker.shortName} 任务报错` : "连续出错，拍醒它！")
      };
    } else if (lastResp && (lastResp.fatalError || lastResp.errorCount >= 2)) {
      latestSignal = {
        id: `resp_err_${lastResp.id}_${lastResp.errorCount}`,
        kind: "slap",
        targetId: lastResp.id,
        model: lastResp.model,
        shortName: lastResp.shortName,
        reason: lastResp.errorReason || `执行出错 ${lastResp.errorCount} 次`
      };
    } else if (isRunning && stallSec >= 15) {
      const stallBucket = Math.floor((stallSec - 15) / 25);
      latestSignal = {
        id: `stall_${fullMetrics.steps}_${stallBucket}`,
        kind: "bonk",
        targetId: lastResp ? lastResp.id : "latest",
        model: sup.activeMeta.model,
        shortName: sup.activeMeta.shortName,
        reason: `卡壳 ${stallSec}s 没新进度，敲打催更！`
      };
    }

    const stallSigBucket = stallSec >= 15 ? (1 + Math.floor((stallSec - 15) / 10)) : 0;
    supervision = {
      sig: [
        responses.length,
        lastResp ? `${lastResp.id}:${lastResp.errorCount}:${lastResp.userFeedback}` : "",
        sup.activeMeta.model,
        sup.activeErrorCount,
        stallSigBucket,
        latestSignal ? latestSignal.id : ""
      ].join("|"),
      activeModel: sup.activeMeta.model,
      activeModelLabel: sup.activeMeta.label,
      activeModelShort: sup.activeMeta.shortName,
      activeFamily: sup.activeMeta.family,
      activeTone: sup.activeMeta.tone,
      activeEffort: sup.activeMeta.effort,
      activeTaskHint: sup.activeTaskHint,
      activeErrorCount: sup.activeErrorCount,
      activeDispatched: sup.activeDispatched,
      isRunning,
      stallSec,
      latestSignal,
      responses
    };
  }

  if (compact) {
    let metrics = null;
    if (fullMetrics) {
      const { recentSteps: _omitted, latestResponseText: _omittedResp, supervisionStatic: _omittedSup, ...lite } = fullMetrics;
      metrics = lite;
    }
    return {
      activeConversationId: target ? target.id : null,
      activeTitle: (target && target.title) || fullMetrics?.titlePreview || "",
      isRunning,
      settings,
      quota: {
        activePool,
        account: quota.account,
        stale: quota.stale,
        error: quota.error,
        fetchedAt: quota.ts ? new Date(quota.ts).toISOString() : null
      },
      metrics,
      supervision
    };
  }

  const trend7d = buildSevenDayTrend();
  let publicMetrics = fullMetrics;
  if (fullMetrics) {
    const { latestResponseText: _omittedResp, supervisionStatic: _omittedSup, ...restMetrics } = fullMetrics;
    publicMetrics = restMetrics;
  }

  return {
    activeConversationId: target ? target.id : null,
    activeTitle: (target && target.title) || fullMetrics?.titlePreview || "",
    isRunning,
    mode: convId && convId !== "auto" ? "pinned" : "auto",
    conversations: conversations.map((c) => ({
      id: c.id,
      title: c.title || "",
      mtimeMs: c.mtimeMs,
      size: c.size
    })),
    settings,
    quota: {
      pools: quota.pools,
      activePool,
      account: quota.account,
      stale: quota.stale,
      error: quota.error,
      fetchedAt: quota.ts ? new Date(quota.ts).toISOString() : null
    },
    metrics: publicMetrics,
    supervision,
    trend7d
  };
}

export function buildContextMeta({ convId = "auto", includeLatest = false } = {}) {
  const settings = loadSettings();
  const conversations = listConversations(convId && convId !== "auto" ? 15 : 1);
  let target = conversations[0] || null;
  if (convId && convId !== "auto") {
    const found = conversations.find((c) => c.id === convId);
    if (found) target = found;
  }
  const parsed = target ? parseConversationTranscript(target.logPath, quotaCache.modelCaps || {}, settings.capMode) : null;
  const now = Date.now();
  const recentlyModified = Boolean(target && (now - target.mtimeMs) < 5500);
  const pendingTurn = Boolean(parsed && (parsed.lastEventType === "USER_INPUT" || parsed.lastEventType === "TOOL_RESULT" || parsed.lastEventType === "OBSERVATION"));
  const isRunning = Boolean(recentlyModified || (pendingTurn && parsed && (now - (parsed.lastEventAtMs || 0)) < 120000));

  const out = {
    conversationId: target ? target.id : null,
    title: (target && target.title) || parsed?.titlePreview || "",
    activeModel: parsed?.activeModel || "",
    activeModelLabel: parsed?.activeModelLabel || "",
    turns: parsed?.turns || 0,
    steps: parsed?.steps || 0,
    isRunning,
    updatedAt: new Date(now).toISOString()
  };

  if (includeLatest) {
    out.latestResponseText = parsed?.latestResponseText || "";
    out.latestResponseAt = parsed?.latestResponseAt || null;
  }
  return out;
}

// ---------------- Instant Parallel Side-Agent Inline Ask ----------------

function extractTextFromEventField(raw) {
  if (!raw) return "";
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw)) {
    return raw
      .map((p) => (typeof p === "string" ? p : (p && typeof p.text === "string" ? p.text : "")))
      .filter(Boolean)
      .join("\n");
  }
  if (typeof raw === "object" && typeof raw.text === "string") return raw.text;
  return "";
}

function cleanUserInputText(raw) {
  const s = extractTextFromEventField(raw);
  if (!s) return "";
  const reqMatch = s.match(/<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/);
  const body = reqMatch ? reqMatch[1] : s.replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/g, "");
  return body.replace(/\r\n/g, "\n").trim();
}

function clipText(str, maxLen) {
  const s = String(str || "").trim();
  if (!s || s.length <= maxLen) return s;
  return s.slice(0, Math.max(0, maxLen - 1)).trimEnd() + "…";
}

function resolveTargetConversation(convId = "auto") {
  const conversations = listConversations(convId && convId !== "auto" ? 20 : 1);
  if (convId && convId !== "auto") {
    const found = conversations.find((c) => c.id === convId);
    if (found) return found;
    if (INLINE_ASK_UUID_RE.test(convId)) {
      const directLog = join(BRAIN_DIR, convId, ".system_generated", "logs", "transcript.jsonl");
      if (existsSync(directLog)) {
        try {
          const st = statSync(directLog);
          return { id: convId, title: "", logPath: directLog, mtimeMs: st.mtimeMs, size: st.size };
        } catch {}
      }
    }
  }
  return conversations[0] || null;
}

function resolveModelIdFromHint(modelHint) {
  const raw = String(modelHint || "").trim();
  if (!raw || raw === "上下文自动压缩" || raw === "当前对话模型" || raw === "同款模型") return "";
  const lower = raw.toLowerCase();

  // Direct canonical model IDs or built-in tier aliases
  if (/^(?:flash_lite|flash|pro)$/.test(lower)) return lower;
  if (/^[a-z0-9][a-z0-9._-]{3,64}$/.test(raw) && !raw.includes(" ")) return raw;

  // Match against cached GetAvailableModels catalog
  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const hintNorm = norm(raw);
  for (const item of staticMetaCache.modelCatalog || []) {
    if (norm(item.id) === hintNorm || norm(item.key) === hintNorm || norm(item.label) === hintNorm) {
      return item.id;
    }
  }
  for (const item of staticMetaCache.modelCatalog || []) {
    if (hintNorm && (norm(item.label).includes(hintNorm) || hintNorm.includes(norm(item.label)))) {
      return item.id;
    }
  }

  // Reverse-map humanized Antigravity model labels (e.g. "Gemini 4 Neon · XHIGH" -> "gemini-4-neon-xhigh")
  const gemMatch = raw.match(/^Gemini\s+(\d(?:\.\d)?)\s+([a-z]+)(?:\s*[·•-]\s*([a-z]+))?$/i);
  if (gemMatch) {
    return ["gemini", gemMatch[1], gemMatch[2].toLowerCase(), gemMatch[3]?.toLowerCase()].filter(Boolean).join("-");
  }
  const claudeMatch = raw.match(/^Claude\s+([a-z]+)\s+(\d+)\.(\d+)(?:\s*[·•-]\s*([a-z]+))?$/i);
  if (claudeMatch) {
    return ["claude", claudeMatch[1].toLowerCase(), claudeMatch[2], claudeMatch[3], claudeMatch[4]?.toLowerCase()].filter(Boolean).join("-");
  }
  return "";
}

export function buildConversationContextSummary({ convId = "auto", maxChars = 4200 } = {}) {
  const settings = loadSettings();
  const target = resolveTargetConversation(convId);
  if (!target) {
    return {
      conversationId: null,
      title: "",
      activeModel: "",
      activeModelLabel: "",
      initialGoal: "",
      turns: 0,
      summaryText: ""
    };
  }

  const parsed = parseConversationTranscript(target.logPath, quotaCache.modelCaps || {}, settings.capMode);
  let raw = "";
  try {
    raw = readFileSync(target.logPath, "utf8");
  } catch {
    raw = "";
  }

  let initialGoal = "";
  const dialogTurns = [];
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    let ev;
    try { ev = JSON.parse(t); } catch { continue; }
    if (ev.source === "USER_EXPLICIT" && ev.type === "USER_INPUT") {
      const txt = cleanUserInputText(ev.content);
      if (!txt) continue;
      if (!initialGoal) initialGoal = clipText(txt, 700);
      dialogTurns.push({ role: "用户", text: txt });
    } else if (ev.type === "PLANNER_RESPONSE") {
      const txt = extractTextFromEventField(ev.response ?? ev.content ?? ev.text ?? "").trim();
      if (!txt) continue;
      dialogTurns.push({ role: "助手", text: txt });
    }
  }

  const title = (target.title || parsed?.titlePreview || "").trim();
  const sections = [];
  if (title) sections.push(`会话标题：${title}`);
  if (initialGoal) sections.push(`初始任务目标：${initialGoal}`);

  const headerText = sections.join("\n");
  const budget = Math.max(800, maxChars - headerText.length - 80);
  const recent = dialogTurns.slice(-8);
  const formattedRecent = [];
  let used = 0;

  for (let i = recent.length - 1; i >= 0; i--) {
    const item = recent[i];
    const perTurnCap = i >= recent.length - 2 ? 900 : 480;
    const line = `[${item.role}] ${clipText(item.text.replace(/\n{3,}/g, "\n\n"), perTurnCap)}`;
    if (used + line.length + 2 > budget && formattedRecent.length > 0) break;
    formattedRecent.unshift(line);
    used += line.length + 2;
  }

  if (formattedRecent.length > 0) {
    sections.push("近期对话与关键结论：\n" + formattedRecent.join("\n\n"));
  }

  const activeModel = parsed?.activeModel || "";
  return {
    conversationId: target.id,
    title,
    activeModel,
    activeModelLabel: parsed?.activeModelLabel || humanizeModelName(activeModel),
    initialGoal,
    turns: parsed?.turns || 0,
    summaryText: clipText(sections.join("\n\n"), maxChars)
  };
}

function readSideAskTranscript(askId) {
  const logsDir = join(BRAIN_DIR, askId, ".system_generated", "logs");
  const fullPath = join(logsDir, "transcript_full.jsonl");
  const compactPath = join(logsDir, "transcript.jsonl");

  const parsedCompact = existsSync(compactPath)
    ? parseConversationTranscript(compactPath, quotaCache.modelCaps || {}, "compact")
    : null;

  const preferredPath = existsSync(fullPath) ? fullPath : (existsSync(compactPath) ? compactPath : "");
  if (!preferredPath) {
    return {
      replyText: "",
      hasThinking: false,
      model: "",
      steps: 0,
      lastEventType: "",
      lastEventStatus: "",
      mtimeMs: 0
    };
  }

  let st = null;
  let raw = "";
  try {
    st = statSync(preferredPath);
    raw = readFileSync(preferredPath, "utf8");
  } catch {
    return {
      replyText: parsedCompact?.latestResponseText || "",
      hasThinking: false,
      model: parsedCompact?.activeModel || "",
      steps: parsedCompact?.steps || 0,
      lastEventType: parsedCompact?.lastEventType || "",
      lastEventStatus: "",
      mtimeMs: 0
    };
  }

  let replyText = "";
  let hasThinking = false;
  let model = parsedCompact?.activeModel || "";
  let steps = 0;
  let lastEventType = "";
  let lastEventStatus = "";

  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    let ev;
    try { ev = JSON.parse(t); } catch { continue; }
    if (ev.type) lastEventType = String(ev.type);
    if (ev.status) lastEventStatus = String(ev.status);
    if (ev.type === "PLANNER_RESPONSE") {
      steps += 1;
      if (ev.model) model = String(ev.model);
      if (ev.thinking && String(ev.thinking).trim()) hasThinking = true;
      const txt = extractTextFromEventField(ev.response ?? ev.content ?? ev.text ?? "").trim();
      if (txt) {
        replyText = txt.length > 24000 ? txt.slice(0, 24000) : txt;
      }
    }
  }

  if (!replyText && parsedCompact?.latestResponseText) {
    replyText = parsedCompact.latestResponseText;
  }

  return {
    replyText,
    hasThinking,
    model,
    steps,
    lastEventType: lastEventType || parsedCompact?.lastEventType || "",
    lastEventStatus,
    mtimeMs: st ? st.mtimeMs : 0
  };
}

export async function startInlineSideAsk({ convId = "auto", excerpt = "", question = "", history = [], modelHint = "" } = {}) {
  const cleanQuestion = String(question || "").trim().slice(0, 3000);
  if (!cleanQuestion) {
    return { ok: false, statusCode: 400, error: "empty_question" };
  }

  const ctx = buildConversationContextSummary({ convId, maxChars: 4200 });
  if (!ctx.activeModel && modelHint && staticMetaCache.modelCatalog.length === 0) {
    try { await ensureStaticMeta(false); } catch {}
  }

  const preferredModel = ctx.activeModel || resolveModelIdFromHint(modelHint);
  const cleanExcerpt = clipText(String(excerpt || "").replace(/\s+/g, " ").trim(), 1200);
  const cleanHistory = Array.isArray(history)
    ? history
        .filter((h) => h && typeof h === "object" && (h.question || h.answer))
        .slice(-4)
        .map((h) => {
          const q = clipText(String(h.question || "").trim(), 320);
          const a = clipText(String(h.answer || "").trim(), 600);
          return `用户追问：${q}${a ? `\n助手回复：${a}` : ""}`;
        })
    : [];

  const promptParts = [
    "你正在作为当前主任务的实时并行旁注助手，直接结合以下主任务全局上下文与锚点摘录简明清晰地回答用户追问；不要修改任何文件或运行破坏性命令，直接回答问题即可。"
  ];
  if (ctx.summaryText) {
    promptParts.push(`【主任务全局上下文】\n${ctx.summaryText}`);
  }
  if (cleanExcerpt) {
    promptParts.push(`【锚点摘录】\n> ${cleanExcerpt.replace(/\n+/g, "\n> ")}`);
  }
  if (cleanHistory.length > 0) {
    promptParts.push(`【此前旁注追问记录】\n${cleanHistory.join("\n---\n")}`);
  }
  promptParts.push(`【用户追问】\n${cleanQuestion}`);
  promptParts.push("请直接给出清晰、准确、简洁的回答（优先使用用户提问的语言，避免多余寒暄，不要执行文件写入或破坏性命令）。");

  const titleSnippet = cleanQuestion.replace(/\s+/g, " ").slice(0, 28);
  const createBody = {
    title: `旁注追问: ${titleSnippet}`,
    tags: ["inline-side-ask"],
    prompt: [{ text: promptParts.join("\n\n") }]
  };
  if (preferredModel) {
    createBody.model = preferredModel;
  }

  let usedModel = preferredModel;
  let resp;
  try {
    resp = await callProductService("product.v1.ConversationService", "CreateConversation", createBody, 10000);
  } catch (err) {
    // If LS rejected a hinted/unknown model ID with HTTP 400, retry once without explicit model so the user still gets an instant reply
    if (createBody.model && /HTTP 400/i.test(String(err?.message || ""))) {
      const retryBody = { ...createBody };
      delete retryBody.model;
      try {
        resp = await callProductService("product.v1.ConversationService", "CreateConversation", retryBody, 10000);
        usedModel = "";
      } catch (retryErr) {
        return { ok: false, statusCode: 502, error: String(retryErr?.message || "create_conversation_failed") };
      }
    } else {
      return { ok: false, statusCode: 502, error: String(err?.message || "create_conversation_failed") };
    }
  }

  const convObj = resp?.conversation ?? resp ?? {};
  const sideConvId = String(convObj?.id || "").trim();
  if (!sideConvId || !INLINE_ASK_UUID_RE.test(sideConvId)) {
    return { ok: false, statusCode: 502, error: "invalid_side_conversation_id" };
  }

  inlineAskConvIds.add(sideConvId);
  convListCache.ts = 0;

  // Archive immediately in background so the sidebar stays 100% clean
  const session = {
    id: sideConvId,
    parentConversationId: ctx.conversationId || null,
    parentTitle: ctx.title || "",
    model: usedModel || ctx.activeModel || "",
    modelHint: String(modelHint || "").trim(),
    createdAt: Date.now(),
    sawRunning: false,
    archivedConfirmed: false
  };
  if (inlineAskSessions.size >= MAX_INLINE_ASK_SESSIONS) {
    const oldestKey = inlineAskSessions.keys().next().value;
    if (oldestKey) inlineAskSessions.delete(oldestKey);
  }
  inlineAskSessions.set(sideConvId, session);

  callProductService(
    "product.v1.ConversationService",
    "UpdateConversation",
    { conversationId: sideConvId, annotations: { archived: true } },
    5000
  ).then(() => {
    session.archivedConfirmed = true;
  }).catch(() => {});

  const resolvedModel = session.model;
  const humanized = resolvedModel ? humanizeModelName(resolvedModel) : "";
  const modelLabel = (humanized && humanized !== "上下文自动压缩")
    ? humanized
    : (session.modelHint || "同款模型");

  return {
    ok: true,
    askId: sideConvId,
    model: resolvedModel,
    modelLabel,
    parentConversationId: session.parentConversationId,
    parentTitle: session.parentTitle
  };
}

export async function getInlineSideAskStatus(askId) {
  const id = String(askId || "").trim();
  if (!INLINE_ASK_UUID_RE.test(id)) {
    return { ok: false, statusCode: 400, error: "invalid_ask_id" };
  }

  const session = inlineAskSessions.get(id) || {
    id,
    model: "",
    modelHint: "",
    createdAt: Date.now(),
    sawRunning: false,
    archivedConfirmed: false
  };

  let conv = null;
  let runState = "";
  try {
    const res = await callProductService(
      "product.v1.ConversationService",
      "GetConversation",
      { conversationId: id },
      4500
    );
    conv = res?.conversation ?? res ?? null;
    runState = String(conv?.state?.runState || "");
    if (conv?.annotations?.archived === true) {
      session.archivedConfirmed = true;
    } else if (!session.archivedConfirmed) {
      callProductService(
        "product.v1.ConversationService",
        "UpdateConversation",
        { conversationId: id, annotations: { archived: true } },
        4000
      ).then(() => { session.archivedConfirmed = true; }).catch(() => {});
    }
  } catch {
    runState = "";
  }

  if (runState === "RUN_STATE_RUNNING") {
    session.sawRunning = true;
  }

  const tr = readSideAskTranscript(id);
  const now = Date.now();
  const elapsedMs = Math.max(0, now - (session.createdAt || now));
  const replyText = tr.replyText || "";
  const model = tr.model || session.model || "";
  if (model && !session.model) session.model = model;

  let done = false;
  if (runState === "RUN_STATE_IDLE" || runState === "RUN_STATE_CANCELLING") {
    if (replyText || session.sawRunning || elapsedMs > 8000) {
      done = true;
    }
  } else if (!runState && replyText && tr.lastEventType === "PLANNER_RESPONSE" && tr.lastEventStatus === "DONE" && (now - tr.mtimeMs) > 1600) {
    done = true;
  }

  const humanized = model ? humanizeModelName(model) : "";
  const modelLabel = (humanized && humanized !== "上下文自动压缩")
    ? humanized
    : (session.modelHint || "同款模型");

  return {
    ok: true,
    id,
    runState: runState || (done ? "RUN_STATE_IDLE" : "RUN_STATE_RUNNING"),
    done,
    hasThinking: Boolean(tr.hasThinking),
    replyText,
    model,
    modelLabel,
    elapsedMs
  };
}

// ---------------- Control Center Shared Path, Quota & Workspace Helpers ----------------

export function getRuntimePaths() {
  return {
    HOME,
    GEMINI_DIR,
    CONFIG_DIR,
    AGY_DIR,
    BRAIN_DIR,
    DATA_DIR,
    DB_PATH
  };
}

export async function getOfficialQuotaSnapshot(forceRefresh = false) {
  const quota = await fetchQuotaSnapshot(Boolean(forceRefresh));
  const pools = Array.isArray(quota?.pools) ? quota.pools : [];
  const isOfficial = pools.length > 0 && !quota?.error;
  const quotaSource = isOfficial ? "official_rpc" : "local_fallback";
  const fallbackNotice = isOfficial
    ? ""
    : quota?.error
      ? `${quota.error}（已自动切换为本地会话估算与缓存兜底）`
      : "官方语言服务配额暂未连接，已优雅降级为本地会话估算";

  return {
    quotaSource,
    pools,
    modelCaps: quota?.modelCaps || {},
    account: quota?.account || "",
    stale: Boolean(quota?.stale),
    error: quota?.error || null,
    fallbackNotice,
    fetchedAt: quota?.ts ? new Date(quota.ts).toISOString() : null
  };
}

function parseWorkspaceUriToLocalPath(rawUri) {
  const s = String(rawUri || "").trim();
  if (!s) return "";
  let localPath = s;
  if (/^file:\/\//i.test(s)) {
    try {
      localPath = fileURLToPath(s);
    } catch {
      return "";
    }
  }
  if (!isAbsolute(localPath)) return "";
  const resolved = resolve(localPath);
  if (!resolved || parse(resolved).root === resolved) return "";
  try {
    if (existsSync(resolved) && statSync(resolved).isDirectory()) {
      return resolved;
    }
  } catch {}
  return "";
}

function parseWorkspaceUrisField(rawField) {
  if (!rawField) return [];
  let uris = [];
  if (Array.isArray(rawField)) {
    uris = rawField;
  } else {
    try {
      const parsed = JSON.parse(rawField);
      uris = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      uris = [rawField];
    }
  }
  const out = [];
  for (const u of uris) {
    const p = parseWorkspaceUriToLocalPath(u);
    if (p) out.push(p);
  }
  return out;
}

function queryRecentSummaryRows(db, limit = 40) {
  try {
    return db
      .prepare(`
        SELECT conversation_id, title, workspace_uris, last_modified_time
        FROM conversation_summaries
        WHERE nesting_depth = 0
          AND source != 'CORTEX_TRAJECTORY_SOURCE_CLI'
        ORDER BY last_modified_time DESC, last_user_input_time DESC
        LIMIT ?
      `)
      .all(limit);
  } catch {
    return db
      .prepare(`
        SELECT conversation_id, title, workspace_uris, last_modified_time
        FROM conversation_summaries
        WHERE nesting_depth = 0
          AND source != 'CORTEX_TRAJECTORY_SOURCE_CLI'
        ORDER BY last_modified_time DESC
        LIMIT ?
      `)
      .all(limit);
  }
}

function collectTelemetryHomeDirs() {
  const isIsolated =
    process.env.AGY_TEST_ISOLATED_HOME === "1" ||
    process.env.ANTIGRAVITY_TEST_ISOLATED === "1";
  const dirs = [];
  const seen = new Set();
  const add = (p) => {
    const s = String(p || "").trim();
    if (!s) return;
    const r = resolve(s);
    if (!seen.has(r)) {
      seen.add(r);
      dirs.push(r);
    }
  };
  add(HOME);
  add(process.env.HOME);
  add(process.env.USERPROFILE);
  if (!isIsolated) {
    try {
      add(userInfo()?.homedir);
    } catch {}
  }
  return dirs;
}

/**
 * Resolve the active conversation ID & workspace from a UI title hint
 * (e.g. truncated with `…` / `...`), querying recent non-CLI root sessions
 * in `conversation_summaries.db` strictly read-only.
 *
 * @param {string} titleHint
 * @returns {{ id: string, title: string, workspaceDir: string } | null}
 */
export function resolveConversationIdByTitle(titleHint) {
  const cleanHint = String(titleHint || "")
    .trim()
    .replace(/(?:\.\.\.|…)+$/g, "")
    .trim();
  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
  const hintNorm = norm(cleanHint);

  let rows = [];
  if (DatabaseSync && existsSync(DB_PATH)) {
    let db = null;
    try {
      db = new DatabaseSync(DB_PATH, { readOnly: true });
      rows = queryRecentSummaryRows(db, 40).filter(
        (r) => !isEphemeralSideAskConv(r.conversation_id, r.title)
      );
    } catch {
      rows = [];
    } finally {
      try { db?.close(); } catch {}
    }
  }

  const formatRow = (row) => {
    if (!row || !row.conversation_id) return null;
    const workspaces = parseWorkspaceUrisField(row.workspace_uris);
    return {
      id: String(row.conversation_id),
      title: String(row.title || ""),
      workspaceDir: workspaces[0] || ""
    };
  };

  if (rows.length > 0) {
    if (hintNorm) {
      // 1. Exact match
      const exact = rows.find((r) => norm(r.title) === hintNorm);
      if (exact) return formatRow(exact);

      // 2. Prefix match (row title starts with hint, or hint starts with row title)
      const prefix =
        rows.find((r) => {
          const t = norm(r.title);
          return t && t.startsWith(hintNorm);
        }) ||
        rows.find((r) => {
          const t = norm(r.title);
          return t.length >= 4 && hintNorm.startsWith(t);
        });
      if (prefix) return formatRow(prefix);

      // 3. Substring / contains match
      const contains =
        rows.find((r) => {
          const t = norm(r.title);
          return t && t.includes(hintNorm);
        }) ||
        rows.find((r) => {
          const t = norm(r.title);
          return t.length >= 4 && hintNorm.includes(t);
        });
      if (contains) return formatRow(contains);
    }

    // Fallback to latest active conversation in DB
    return formatRow(rows[0]);
  }

  const latest = listConversations(1)[0];
  if (latest) {
    return {
      id: latest.id,
      title: latest.title || "",
      workspaceDir: getActiveWorkspaceDir(latest.id)
    };
  }
  return null;
}

/**
 * Collect recently active local workspace directories across `conversation_summaries.db`,
 * `<home>/.gemini/projects.json` (dual-Home aware), and `<home>/.gemini/config/projects/*.json`.
 *
 * @param {number} [limit=8]
 * @returns {string[]}
 */
export function getRecentWorkspaces(limit = 8) {
  const maxItems = Math.max(1, Math.min(50, Math.floor(Number(limit) || 8)));
  const recencyMap = new Map();

  const recordPath = (rawCandidate, scoreMs) => {
    const resolved = parseWorkspaceUriToLocalPath(rawCandidate);
    if (!resolved) return;
    const prev = recencyMap.get(resolved) ?? -1;
    if (scoreMs > prev) {
      recencyMap.set(resolved, scoreMs);
    }
  };

  // 1. conversation_summaries.db (workspace_uris)
  if (DatabaseSync && existsSync(DB_PATH)) {
    let db = null;
    try {
      db = new DatabaseSync(DB_PATH, { readOnly: true });
      const rows = queryRecentSummaryRows(db, 60);
      const now = Date.now();
      rows.forEach((row, idx) => {
        const ts = parseIsoMs(row?.last_modified_time) || (now - idx * 1000);
        for (const ws of parseWorkspaceUrisField(row?.workspace_uris)) {
          recordPath(ws, ts);
        }
      });
    } catch {
    } finally {
      try { db?.close(); } catch {}
    }
  }

  // 2. Dual-Home <home>/.gemini/projects.json and <home>/.gemini/config/projects/*.json
  const homeDirs = collectTelemetryHomeDirs();
  for (const hDir of homeDirs) {
    const geminiDir = join(hDir, ".gemini");

    const projectsJsonPath = join(geminiDir, "projects.json");
    if (existsSync(projectsJsonPath)) {
      try {
        const st = statSync(projectsJsonPath);
        const parsed = JSON.parse(readFileSync(projectsJsonPath, "utf8"));
        const entries = [];
        if (Array.isArray(parsed)) {
          entries.push(...parsed);
        } else if (parsed && typeof parsed === "object") {
          const mapObj =
            parsed.projects && typeof parsed.projects === "object" && !Array.isArray(parsed.projects)
              ? parsed.projects
              : Array.isArray(parsed.projects)
                ? parsed.projects
                : parsed;
          if (Array.isArray(mapObj)) {
            entries.push(...mapObj);
          } else if (mapObj && typeof mapObj === "object") {
            for (const [k, v] of Object.entries(mapObj)) {
              entries.push(k);
              if (v && typeof v === "object") entries.push(v);
            }
          }
        }
        entries.forEach((item, idx) => {
          const baseScore = Math.max(0, st.mtimeMs - idx * 10);
          if (typeof item === "string") {
            recordPath(item, baseScore);
          } else if (item && typeof item === "object") {
            const candTs = parseIsoMs(item.lastOpenedAt || item.updatedAt || item.lastModified) || baseScore;
            for (const field of [item.path, item.workspaceDir, item.workspacePath, item.rootPath, item.rootUri, item.uri, item.name]) {
              if (typeof field === "string") recordPath(field, candTs);
            }
          }
        });
      } catch {}
    }

    const projectsDir = join(geminiDir, "config", "projects");
    if (existsSync(projectsDir)) {
      try {
        for (const ent of readdirSync(projectsDir, { withFileTypes: true })) {
          if (!ent.isFile() || !ent.name.endsWith(".json")) continue;
          const full = join(projectsDir, ent.name);
          try {
            const st = statSync(full);
            const doc = JSON.parse(readFileSync(full, "utf8"));
            if (!doc || typeof doc !== "object") continue;
            const cands = [
              doc.workspaceDir,
              doc.workspacePath,
              doc.path,
              doc.rootPath,
              doc.rootUri,
              doc.name,
              ...(Array.isArray(doc.uris) ? doc.uris : []),
              ...(Array.isArray(doc.workspaceUris) ? doc.workspaceUris : []),
              ...(Array.isArray(doc.directories) ? doc.directories : [])
            ];
            for (const c of cands) {
              if (typeof c === "string") recordPath(c, st.mtimeMs);
            }
          } catch {}
        }
      } catch {}
    }
  }

  return Array.from(recencyMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxItems)
    .map(([dirPath]) => dirPath);
}

export function getActiveWorkspaceDir(convId = "auto") {
  if (!DatabaseSync || !existsSync(DB_PATH)) return "";
  let targetId = String(convId || "").trim();
  if (!targetId || targetId === "auto") {
    const active = listConversations(1)[0];
    targetId = active?.id || "";
  }

  let db = null;
  try {
    db = new DatabaseSync(DB_PATH, { readOnly: true });
    let rows = [];
    if (targetId) {
      rows = db
        .prepare("SELECT workspace_uris FROM conversation_summaries WHERE conversation_id = ? LIMIT 1")
        .all(targetId);
    }
    if (!rows.length) {
      rows = queryRecentSummaryRows(db, 5);
    }

    for (const row of rows) {
      const paths = parseWorkspaceUrisField(row?.workspace_uris);
      if (paths.length > 0) return paths[0];
    }
  } catch {
  } finally {
    try {
      db?.close();
    } catch {}
  }
  return "";
}
