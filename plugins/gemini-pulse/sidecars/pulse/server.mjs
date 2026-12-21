import { randomBytes, timingSafeEqual } from "node:crypto";
import { chmodSync, existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeTokenBreakdown } from "./audit/tokenNormalizer.mjs";
import {
  AGY_DIR,
  BRAIN_DIR,
  CONFIG_DIR,
  DATA_DIR,
  HOME,
  buildContextMeta,
  buildFullTelemetryPayload,
  getActiveWorkspaceDir,
  getInlineSideAskStatus,
  getOfficialQuotaSnapshot,
  getRecentWorkspaces,
  resolveConversationIdByTitle,
  saveSettings,
  startInlineSideAsk
} from "./telemetry.mjs";
import {
  buildHandoffSummary,
  clearAuditBaseline,
  generateAntigravityIgnore,
  getAuditBaseline,
  getCreditsLockStatus,
  getTodaySavedTokens,
  loadControlCenterSettings,
  recordSavedTokens,
  recordTurnSavings,
  saveControlCenterSettings,
  setAuditBaseline,
  setCreditsLock,
  truncateTerminalOutput
} from "./toolbox/tokenToolbox.mjs";

const SELF_DIR = dirname(fileURLToPath(import.meta.url));
const UI_HTML_PATH = join(SELF_DIR, "ui.html");
const PORT = Number(process.env.ANTIGRAVITY_SIDECAR_WEB_PORT || 0);
const LOCAL_PORT_FILE = join(SELF_DIR, "port.txt");
const LOCAL_RUNTIME_FILE = join(SELF_DIR, "runtime.json");

const AUTH_TOKEN = randomBytes(24).toString("hex");
const AUTH_TOKEN_BUF = Buffer.from(AUTH_TOKEN, "utf8");
const ALLOWED_ORIGIN_RE = /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i;
const ALLOWED_HOST_RE = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i;
const INLINE_ASK_ID_RE = /^[0-9a-f-]{36}$/i;

let boundPort = 0;

// ---------------- Parallel Control Center Module Loader (Resilient) ----------------

let ccModsCache = {
  platformAdapter: null,
  sqliteReader: null,
  wasteDetector: null
};

async function loadControlCenterModules() {
  if (!ccModsCache.platformAdapter) {
    try {
      ccModsCache.platformAdapter = await import("./adapters/platformAdapter.mjs");
    } catch {}
  }
  if (!ccModsCache.sqliteReader) {
    try {
      ccModsCache.sqliteReader = await import("./audit/sqliteReader.mjs");
    } catch {}
  }
  if (!ccModsCache.wasteDetector) {
    try {
      ccModsCache.wasteDetector = await import("./audit/wasteDetector.mjs");
    } catch {}
  }
  return ccModsCache;
}

function createAdapterInstance(platformAdapterMod) {
  if (!platformAdapterMod || typeof platformAdapterMod.createPlatformAdapter !== "function") {
    return null;
  }
  const isolatedHome =
    process.env.AGY_TEST_ISOLATED_HOME === "1" ||
    process.env.ANTIGRAVITY_TEST_ISOLATED === "1";
  const opts = isolatedHome
    ? {
        homeDir: HOME,
        agyDir: AGY_DIR,
        configDir: CONFIG_DIR,
        brainDir: BRAIN_DIR,
        dataDir: DATA_DIR,
        isolatedHome: true
      }
    : {
        agyDir: AGY_DIR,
        brainDir: BRAIN_DIR,
        dataDir: DATA_DIR
      };
  let platform = "antigravity";
  if (typeof platformAdapterMod.detectInstalledPlatforms === "function") {
    try {
      const detected = platformAdapterMod.detectInstalledPlatforms(opts);
      if (Array.isArray(detected) && detected.length > 0) {
        const hasAgy = detected.find((p) => {
          const name = typeof p === "string" ? p : (p?.id || p?.platform || p?.name || "");
          return String(name).toLowerCase() === "antigravity";
        });
        if (!hasAgy) {
          const first = detected[0];
          const firstName = typeof first === "string" ? first : (first?.id || first?.platform || first?.name || "");
          if (firstName) platform = firstName;
        }
      }
    } catch {}
  }
  return platformAdapterMod.createPlatformAdapter(platform, opts);
}

// ---------------- Lightweight 4s Per-Conversation Control Center Summary Cache ----------------

const CC_SUMMARY_TTL_MS = 4000;
const CC_SUMMARY_MAX_ENTRIES = 12;
const ccSummaryCacheMap = new Map();
const pendingCcSummaryMap = new Map();

function computePerTurnSavedTokens(controls) {
  const totals = controls?.totals;
  if (!totals || typeof totals !== "object") return 0;
  const mcpSaved = Math.max(
    0,
    Number(totals.mcpTotalSchemaTokens || 0) - Number(totals.mcpActiveSchemaTokens || 0)
  );
  const ruleSaved = Math.max(
    0,
    Number(totals.ruleTotalTokens || 0) - Number(totals.ruleActiveTokens || 0)
  );
  return Math.round(mcpSaved + ruleSaved);
}

/**
 * Filter conversation turns and compaction events strictly after a non-invasive audit baseline.
 * Preserves snapshot.totals for the 4-color SQLite ledger while isolating turn-level waste detection.
 */
function filterSnapshotByBaseline(snapshot, baseline) {
  if (!snapshot || !baseline || typeof baseline !== "object") {
    return { auditSnapshot: snapshot, archivedTurnsCount: 0 };
  }
  const sinceStep = Number(baseline.sinceStepIndex);
  const sinceTs = Number(baseline.sinceTimestampMs);
  const hasSinceStep = Number.isFinite(sinceStep);
  const hasSinceTs = Number.isFinite(sinceTs) && sinceTs > 0;

  const keepItem = (item) => {
    if (!item || typeof item !== "object") return false;
    if (typeof item.stepIndex === "number" && Number.isFinite(item.stepIndex)) {
      return hasSinceStep ? item.stepIndex > sinceStep : true;
    }
    const ts = Number(item.timestampMs || 0);
    if (hasSinceTs && ts > 0) {
      return ts > sinceTs;
    }
    return false;
  };

  const rawTurns = Array.isArray(snapshot.turns) ? snapshot.turns : [];
  const filteredTurns = rawTurns.filter(keepItem);
  const rawCompactions = Array.isArray(snapshot.compactionEvents) ? snapshot.compactionEvents : [];
  const filteredCompactions = rawCompactions.filter(keepItem);

  return {
    auditSnapshot: {
      ...snapshot,
      turns: filteredTurns,
      compactionEvents: filteredCompactions
    },
    archivedTurnsCount: Math.max(0, rawTurns.length - filteredTurns.length)
  };
}

function extractControlCenterMetrics({
  audit,
  snapshot,
  controls = null,
  telemetryPayload,
  settings,
  credits,
  quotaSource,
  auditBaseline = null,
  archivedTurnsCount = 0
}) {
  const m = telemetryPayload?.metrics || null;
  const fallbackAlert = Boolean(
    (m?.contextPct || 0) >= 80 ||
      (m?.latestContextTokens || 0) >= Number(settings.longConvThreshold || 100000)
  );
  const findings = Array.isArray(audit?.findings)
    ? audit.findings
    : Array.isArray(audit?.rules)
      ? audit.rules
      : [];
  const triggeredFromFindings = findings.filter((f) => f && f.triggered !== false).length;
  const triggeredCount = Number.isFinite(Number(audit?.rulesSummary?.triggered))
    ? Number(audit.rulesSummary.triggered)
    : Number.isFinite(Number(audit?.triggeredCount))
      ? Number(audit.triggeredCount)
      : findings.length > 0
        ? triggeredFromFindings
        : (fallbackAlert ? 1 : 0) + (credits.usePaidCreditsRisk ? 1 : 0);

  const healthScore = Number.isFinite(Number(audit?.healthScore))
    ? Math.max(0, Math.min(100, Math.round(Number(audit.healthScore))))
    : Number.isFinite(Number(audit?.score))
      ? Math.max(0, Math.min(100, Math.round(Number(audit.score))))
      : Math.max(30, 94 - triggeredCount * 14);

  const grade =
    typeof audit?.grade === "string" && audit.grade
      ? audit.grade
      : healthScore >= 85
        ? "优"
        : healthScore >= 65
          ? "良"
          : healthScore >= 40
            ? "警"
            : "危";

  const snapTotals = snapshot?.totals && typeof snapshot.totals === "object" ? snapshot.totals : null;
  const hasSnapTokens = Boolean(
    snapTotals &&
      (Number(snapTotals.totalInputTokens || 0) > 0 ||
        Number(snapTotals.freshInputTokens || 0) > 0 ||
        Number(snapTotals.cacheReadTokens || 0) > 0 ||
        Number(snapTotals.thinkingTokens || 0) > 0 ||
        Number(snapTotals.outputTokens || 0) > 0)
  );
  const tokenBreakdown = normalizeTokenBreakdown(
    hasSnapTokens
      ? {
          ...snapTotals,
          explicitFresh: snapTotals.freshInputTokens,
          cached: snapTotals.cacheReadTokens,
          thinking: snapTotals.thinkingTokens,
          output: snapTotals.outputTokens,
          totalInput: snapTotals.totalInputTokens,
          reportedCacheHitRatio: snapTotals.avgCacheHitPct
        }
      : {
          explicitFresh: m?.totalInput ?? m?.latestInputTokens ?? 0,
          cached: m?.totalCacheRead ?? m?.latestCacheTokens ?? 0,
          thinking: m?.thinkingTokens ?? 0,
          output: m?.totalOutput ?? m?.latestOutputTokens ?? 0,
          reportedCacheHitRatio: m?.avgCacheHitPct ?? m?.latestCacheHitPct ?? 0
        }
  );
  if (snapTotals) {
    snapTotals.cacheHitPct = tokenBreakdown.cacheHitRate;
  }
  const cacheHitPct = tokenBreakdown.cacheHitRate;

  let hakimiAlert = null;
  if (audit?.hakimiAlert && typeof audit.hakimiAlert === "object") {
    hakimiAlert = {
      shouldAlert: Boolean(audit.hakimiAlert.shouldAlert),
      severity: audit.hakimiAlert.severity || null,
      ruleId: audit.hakimiAlert.ruleId || null,
      message: String(audit.hakimiAlert.message || "")
    };
  } else if (fallbackAlert) {
    hakimiAlert = {
      shouldAlert: true,
      severity: "high",
      ruleId: "WASTE_DIRTY_CTX",
      message: "当前会话上下文偏长，建议点击状态微标一键减肥或生成交接摘要"
    };
  } else {
    hakimiAlert = { shouldAlert: false, severity: null, ruleId: null, message: "" };
  }

  const residentToolsTokens = controls?.totals && Number.isFinite(Number(controls.totals.estimatedResidentContextTokens))
    ? Math.max(0, Math.round(Number(controls.totals.estimatedResidentContextTokens)))
    : undefined;
  const perTurnSavedTokens = controls ? computePerTurnSavedTokens(controls) : undefined;
  const activeConversationId =
    snapshot?.activeConversationId ||
    snapshot?.conversationId ||
    telemetryPayload?.activeConversationId ||
    null;

  return {
    activeConversationId,
    healthScore,
    grade,
    triggeredCount,
    cacheHitPct,
    tokenBreakdown,
    todaySavedTokens: getTodaySavedTokens(DATA_DIR),
    ...(residentToolsTokens !== undefined ? { residentToolsTokens } : {}),
    ...(perTurnSavedTokens !== undefined ? { perTurnSavedTokens } : {}),
    usePaidCreditsRisk: Boolean(credits.usePaidCreditsRisk),
    hakimiAlert,
    autoEcoThinking: Boolean(settings.autoEcoThinking),
    longConvThreshold: settings.longConvThreshold,
    quotaSource,
    auditBaseline: auditBaseline || null,
    archivedTurnsCount: Number(archivedTurnsCount || 0)
  };
}

async function computeControlCenterSummary(convId, telemetryPayload) {
  const settings = loadControlCenterSettings(DATA_DIR);
  const credits = getCreditsLockStatus({ homeDir: HOME });
  const fallbackQuotaSource =
    telemetryPayload?.quota?.pools?.length > 0 && !telemetryPayload?.quota?.error
      ? "official_rpc"
      : "local_fallback";

  let snapshot = null;
  let controls = null;
  let audit = null;
  let quotaSource = fallbackQuotaSource;
  let auditBaseline = null;
  let archivedTurnsCount = 0;

  try {
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    const collectAuditSnapshot = mods.sqliteReader?.collectAuditSnapshot;
    const runWasteAudit = mods.wasteDetector?.runWasteAudit;

    if (typeof collectAuditSnapshot === "function" && typeof runWasteAudit === "function") {
      const workspaceDir = getActiveWorkspaceDir(convId || "auto");
      const [snapRes, ctrlRes, quotaSnap] = await Promise.allSettled([
        Promise.resolve(
          collectAuditSnapshot({
            agyDir: AGY_DIR,
            brainDir: BRAIN_DIR,
            convId: convId || "auto",
            homeDir: HOME,
            maxConversations: 8
          })
        ),
        adapter ? Promise.resolve(adapter.scanAllControls(workspaceDir, DATA_DIR)) : Promise.resolve(null),
        getOfficialQuotaSnapshot(false)
      ]);
      snapshot = snapRes.status === "fulfilled" ? snapRes.value : null;
      controls = ctrlRes.status === "fulfilled" ? ctrlRes.value : null;
      const q = quotaSnap.status === "fulfilled" ? quotaSnap.value : null;
      if (q?.quotaSource) quotaSource = q.quotaSource;
      const targetConvId =
        snapshot?.activeConversationId ||
        snapshot?.conversationId ||
        (convId && convId !== "auto" && convId !== "all" ? convId : null);
      const stepCount = Number(
        snapshot?.totals?.turnsCount ||
        (Array.isArray(snapshot?.turns) ? snapshot.turns.length : 0)
      );
      if (targetConvId && stepCount > 0 && controls) {
        recordTurnSavings(DATA_DIR, {
          convId: targetConvId,
          stepCount,
          perTurnSavedTokens: computePerTurnSavedTokens(controls)
        });
      }
      auditBaseline = targetConvId ? getAuditBaseline(DATA_DIR, targetConvId) : null;
      const filtered = filterSnapshotByBaseline(snapshot, auditBaseline);
      archivedTurnsCount = filtered.archivedTurnsCount;
      audit = await Promise.resolve(
        runWasteAudit({
          snapshot: filtered.auditSnapshot,
          controls,
          quota: q,
          thresholds: settings.customThresholds
        })
      );
    }
  } catch {
    // Graceful fallback keeps /api/metrics & /api/events rock-solid even if audit/adapters throw
  }

  return extractControlCenterMetrics({
    audit,
    snapshot,
    controls,
    telemetryPayload,
    settings,
    credits,
    quotaSource,
    auditBaseline,
    archivedTurnsCount
  });
}

async function getControlCenterSummary({ convId = "auto", telemetryPayload = null, nonBlocking = false } = {}) {
  const effectiveConv = telemetryPayload?.activeConversationId || convId || "auto";
  const now = Date.now();
  const settings = loadControlCenterSettings(DATA_DIR);
  const credits = getCreditsLockStatus({ homeDir: HOME });

  const withFreshLocal = (cached) => ({
    ...cached,
    todaySavedTokens: getTodaySavedTokens(DATA_DIR),
    usePaidCreditsRisk: Boolean(credits.usePaidCreditsRisk),
    autoEcoThinking: Boolean(settings.autoEcoThinking),
    longConvThreshold: settings.longConvThreshold
  });

  const cachedEntry = ccSummaryCacheMap.get(effectiveConv) || null;
  if (cachedEntry?.data && now - cachedEntry.ts < CC_SUMMARY_TTL_MS) {
    return withFreshLocal(cachedEntry.data);
  }

  const triggerRefresh = () => {
    let inflight = pendingCcSummaryMap.get(effectiveConv);
    if (!inflight) {
      inflight = computeControlCenterSummary(effectiveConv, telemetryPayload)
        .then((data) => {
          if (ccSummaryCacheMap.size >= CC_SUMMARY_MAX_ENTRIES && !ccSummaryCacheMap.has(effectiveConv)) {
            const oldestKey = ccSummaryCacheMap.keys().next().value;
            if (oldestKey !== undefined) ccSummaryCacheMap.delete(oldestKey);
          }
          ccSummaryCacheMap.set(effectiveConv, { ts: Date.now(), convId: effectiveConv, data });
          return data;
        })
        .catch(() => ccSummaryCacheMap.get(effectiveConv)?.data || null)
        .finally(() => {
          pendingCcSummaryMap.delete(effectiveConv);
        });
      pendingCcSummaryMap.set(effectiveConv, inflight);
    }
    return inflight;
  };

  if (nonBlocking && cachedEntry?.data) {
    void triggerRefresh();
    return withFreshLocal(cachedEntry.data);
  }

  try {
    const timed = await Promise.race([
      triggerRefresh(),
      new Promise((resolve) => setTimeout(() => resolve(null), 900))
    ]);
    if (timed) return withFreshLocal(timed);
  } catch {}

  if (cachedEntry?.data) return withFreshLocal(cachedEntry.data);

  const fallbackQuotaSource =
    telemetryPayload?.quota?.pools?.length > 0 && !telemetryPayload?.quota?.error
      ? "official_rpc"
      : "local_fallback";
  return extractControlCenterMetrics({
    audit: null,
    snapshot: null,
    controls: null,
    telemetryPayload,
    settings,
    credits,
    quotaSource: fallbackQuotaSource
  });
}

function invalidateControlCenterCache() {
  ccSummaryCacheMap.clear();
}

// ---------------- Runtime Discovery & HTTP Security ----------------

function publishRuntime(actualPort) {
  boundPort = actualPort;
  const payload = JSON.stringify({
    port: actualPort,
    token: AUTH_TOKEN,
    pid: process.pid,
    startedAt: new Date().toISOString()
  });
  try {
    const tmp = LOCAL_RUNTIME_FILE + `.tmp.${process.pid}`;
    writeFileSync(tmp, payload + "\n", { encoding: "utf8", mode: 0o600 });
    if (process.platform !== "win32") {
      try { chmodSync(tmp, 0o600); } catch {}
    }
    try {
      renameSync(tmp, LOCAL_RUNTIME_FILE);
    } catch {
      // On Windows, concurrent watcher reads can briefly lock renameSync; fall back cleanly.
      writeFileSync(LOCAL_RUNTIME_FILE, payload + "\n", { encoding: "utf8", mode: 0o600 });
      try { unlinkSync(tmp); } catch {}
    }
  } catch {}
  try {
    writeFileSync(LOCAL_PORT_FILE, String(actualPort), { encoding: "utf8", mode: 0o600 });
  } catch {}
}

function cleanupRuntime() {
  for (const file of [LOCAL_RUNTIME_FILE, LOCAL_PORT_FILE]) {
    try {
      if (existsSync(file)) unlinkSync(file);
    } catch {}
  }
}

function isValidToken(candidate) {
  if (typeof candidate !== "string" || !candidate) return false;
  const buf = Buffer.from(candidate, "utf8");
  if (buf.length !== AUTH_TOKEN_BUF.length) return false;
  return timingSafeEqual(buf, AUTH_TOKEN_BUF);
}

function isLoopbackHost(hostHeader) {
  const host = String(hostHeader || "").trim();
  if (!host || !ALLOWED_HOST_RE.test(host)) return false;
  if (boundPort > 0 && host.includes(":")) {
    const m = host.match(/:(\d{1,5})$/);
    if (m && Number(m[1]) !== boundPort) return false;
  }
  return true;
}

function applySecurityHeaders(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Vary", "Origin");

  const origin = req.headers.origin;
  if (typeof origin === "string" && ALLOWED_ORIGIN_RE.test(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Gemini-Pulse-Token");
    return true;
  }
  return !origin;
}

function readJsonBody(req, maxBytes = 1048576) {
  return new Promise((resolve) => {
    const chunks = [];
    let len = 0;
    req.on("data", (c) => {
      len += c.length;
      if (len <= maxBytes) chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
  });
}

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}

function resolveWorkspaceParam(explicit, convId = "auto", recentWorkspaces = null) {
  const s = String(explicit || "").trim();
  if (s) return s;
  const fromDb = getActiveWorkspaceDir(convId || "auto");
  if (fromDb) return fromDb;
  const list = Array.isArray(recentWorkspaces) ? recentWorkspaces : getRecentWorkspaces(1);
  return list[0] || "";
}

function resolveConvByParams(url, body = null) {
  const rawConv = String(
    body?.convId || body?.conv || url?.searchParams?.get("convId") || url?.searchParams?.get("conv") || "auto"
  ).trim() || "auto";
  const convTitle = String(body?.convTitle || url?.searchParams?.get("convTitle") || "").trim();
  if (rawConv === "auto" && convTitle) {
    const matched = resolveConversationIdByTitle(convTitle);
    if (matched?.id) {
      return {
        convId: matched.id,
        activeTitle: matched.title || "",
        matchedWorkspaceDir: matched.workspaceDir || ""
      };
    }
  }
  return {
    convId: rawConv,
    activeTitle: "",
    matchedWorkspaceDir: ""
  };
}

// ---------------- Control Center Route Handler ----------------

async function handleControlCenterRoute(req, res, url) {
  const path = url.pathname;

  if (path === "/api/control-center/overview" && req.method === "GET") {
    const { convId, activeTitle: matchedTitle, matchedWorkspaceDir } = resolveConvByParams(url);
    const forceRefresh = url.searchParams.get("refresh") === "1";
    const recentWorkspaces = getRecentWorkspaces(8);
    const explicitWs = String(url.searchParams.get("workspace") || "").trim();
    const workspaceDir =
      explicitWs ||
      matchedWorkspaceDir ||
      resolveWorkspaceParam("", convId, recentWorkspaces);
    const ctxMeta = !matchedTitle ? buildContextMeta({ convId }) : null;
    const activeTitle = matchedTitle || ctxMeta?.title || "";
    const settings = loadControlCenterSettings(DATA_DIR);
    const creditsStatus = getCreditsLockStatus({ homeDir: HOME });
    const todaySavedTokens = getTodaySavedTokens(DATA_DIR);

    const quotaSnap = await getOfficialQuotaSnapshot(forceRefresh);
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    const collectAuditSnapshot = mods.sqliteReader?.collectAuditSnapshot;
    const runWasteAudit = mods.wasteDetector?.runWasteAudit;

    if (!adapter || typeof collectAuditSnapshot !== "function" || typeof runWasteAudit !== "function") {
      sendJson(res, 503, {
        ok: false,
        error: "control_center_modules_unavailable",
        message: "控制中心审计或适配器模块尚未就绪",
        activeConversationId: convId !== "auto" ? convId : null,
        activeTitle,
        workspaceDir,
        recentWorkspaces,
        tokenBreakdown: normalizeTokenBreakdown({}),
        snapshot: null,
        audit: null,
        quota: quotaSnap,
        quotaSource: quotaSnap.quotaSource,
        todaySavedTokens,
        settings,
        creditsStatus
      });
      return true;
    }

    try {
      const [snapshot, controls] = await Promise.all([
        Promise.resolve(
          collectAuditSnapshot({
            agyDir: AGY_DIR,
            brainDir: BRAIN_DIR,
            convId,
            homeDir: HOME,
            maxConversations: 15
          })
        ),
        Promise.resolve(adapter.scanAllControls(workspaceDir, DATA_DIR))
      ]);

      const rawTotals = snapshot?.totals && typeof snapshot.totals === "object" ? snapshot.totals : {};
      const tokenBreakdown = normalizeTokenBreakdown({
        ...rawTotals,
        explicitFresh: rawTotals.freshInputTokens,
        cached: rawTotals.cacheReadTokens,
        thinking: rawTotals.thinkingTokens,
        output: rawTotals.outputTokens,
        totalInput: rawTotals.totalInputTokens,
        reportedCacheHitRatio: rawTotals.avgCacheHitPct
      });
      if (snapshot && snapshot.totals) {
        snapshot.totals.cacheHitPct = tokenBreakdown.cacheHitRate;
      }

      const activeConversationId =
        snapshot?.activeConversationId || snapshot?.conversationId || (convId !== "auto" ? convId : null);
      const targetConvId =
        snapshot?.activeConversationId ||
        snapshot?.conversationId ||
        (convId && convId !== "auto" && convId !== "all" ? convId : null);
      const auditBaseline = targetConvId ? getAuditBaseline(DATA_DIR, targetConvId) : null;
      const { auditSnapshot, archivedTurnsCount } = filterSnapshotByBaseline(snapshot, auditBaseline);

      const perTurnSavedTokens = computePerTurnSavedTokens(controls);
      const residentToolsTokens = controls?.totals && Number.isFinite(Number(controls.totals.estimatedResidentContextTokens))
        ? Math.max(0, Math.round(Number(controls.totals.estimatedResidentContextTokens)))
        : 0;
      const stepCount = Number(
        snapshot?.totals?.turnsCount ||
        (Array.isArray(snapshot?.turns) ? snapshot.turns.length : 0)
      );
      const liveTodaySavedTokens = (targetConvId && stepCount > 0)
        ? recordTurnSavings(DATA_DIR, { convId: targetConvId, stepCount, perTurnSavedTokens })
        : todaySavedTokens;

      const audit = await Promise.resolve(
        runWasteAudit({
          snapshot: auditSnapshot,
          controls,
          quota: quotaSnap,
          thresholds: settings.customThresholds
        })
      );
      const finalActiveTitle =
        matchedTitle ||
        (activeConversationId ? buildContextMeta({ convId: activeConversationId })?.title || "" : "") ||
        activeTitle;

      const guardrails = {
        antigravityIgnoreExists: Boolean(workspaceDir && existsSync(join(workspaceDir, ".antigravityignore"))),
        autoEcoThinking: Boolean(settings.autoEcoThinking),
        creditsLocked: Boolean(creditsStatus.locked)
      };

      sendJson(res, 200, {
        ok: true,
        activeConversationId,
        activeTitle: finalActiveTitle,
        workspaceDir,
        recentWorkspaces,
        tokenBreakdown,
        snapshot,
        audit,
        auditBaseline: auditBaseline || null,
        archivedTurnsCount,
        guardrails,
        controlsSummary: controls?.totals || null,
        residentToolsTokens,
        perTurnSavedTokens,
        quota: quotaSnap,
        quotaSource: quotaSnap.quotaSource,
        todaySavedTokens: liveTodaySavedTokens,
        settings,
        creditsStatus
      });
    } catch (err) {
      sendJson(res, 500, {
        ok: false,
        error: "overview_failed",
        message: String(err?.message || err),
        activeTitle,
        workspaceDir,
        recentWorkspaces,
        quota: quotaSnap,
        quotaSource: quotaSnap.quotaSource,
        todaySavedTokens,
        settings,
        creditsStatus
      });
    }
    return true;
  }

  if (path === "/api/control-center/controls" && req.method === "GET") {
    const { convId, matchedWorkspaceDir } = resolveConvByParams(url);
    const recentWorkspaces = getRecentWorkspaces(8);
    const explicitWs = String(url.searchParams.get("workspace") || "").trim();
    const workspaceDir =
      explicitWs ||
      matchedWorkspaceDir ||
      resolveWorkspaceParam("", convId, recentWorkspaces);
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter) {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable", workspaceDir, recentWorkspaces });
      return true;
    }
    try {
      const controls = await Promise.resolve(adapter.scanAllControls(workspaceDir, DATA_DIR));
      let presets = controls?.presets;
      if (!presets && typeof adapter.listPresets === "function") {
        presets = await Promise.resolve(adapter.listPresets(DATA_DIR));
      }
      sendJson(res, 200, {
        ok: true,
        workspaceDir,
        recentWorkspaces,
        ...controls,
        ...(presets ? { presets } : {})
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: String(err?.message || err), workspaceDir, recentWorkspaces });
    }
    return true;
  }

  if (path === "/api/control-center/mcp/toggle" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter) {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = await Promise.resolve(
        adapter.setMcpServerDisabled({
          scope: body.scope,
          pluginName: body.pluginName,
          serverName: body.serverName,
          configPath: body.configPath || null,
          disabled: Boolean(body.disabled),
          workspaceDir
        })
      );
      if (Number(result?.savedTokensDelta) > 0) recordSavedTokens(DATA_DIR, result.savedTokensDelta);
      invalidateControlCenterCache();
      sendJson(res, result?.ok === false ? 400 : 200, {
        ok: result?.ok !== false,
        ...result,
        todaySavedTokens: getTodaySavedTokens(DATA_DIR)
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/mcp/tools" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter) {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = await Promise.resolve(
        adapter.setMcpEnabledTools({
          scope: body.scope,
          pluginName: body.pluginName,
          serverName: body.serverName,
          configPath: body.configPath || null,
          enabledTools: body.enabledTools,
          workspaceDir
        })
      );
      if (Number(result?.savedTokensDelta) > 0) recordSavedTokens(DATA_DIR, result.savedTokensDelta);
      invalidateControlCenterCache();
      sendJson(res, result?.ok === false ? 400 : 200, {
        ok: result?.ok !== false,
        ...result,
        todaySavedTokens: getTodaySavedTokens(DATA_DIR)
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/mcp/eager" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter) {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = await Promise.resolve(
        adapter.setMcpEager({
          scope: body.scope,
          pluginName: body.pluginName,
          serverName: body.serverName,
          configPath: body.configPath || null,
          eager: Boolean(body.eager),
          workspaceDir
        })
      );
      if (Number(result?.savedTokensDelta) > 0) recordSavedTokens(DATA_DIR, result.savedTokensDelta);
      invalidateControlCenterCache();
      sendJson(res, result?.ok === false ? 400 : 200, {
        ok: result?.ok !== false,
        ...result,
        todaySavedTokens: getTodaySavedTokens(DATA_DIR)
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/rule/toggle" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter) {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = await Promise.resolve(
        adapter.setRuleEnabled({
          ruleId: body.ruleId,
          scope: body.scope || null,
          configPath: body.configPath || null,
          path: body.path || null,
          enabled: Boolean(body.enabled),
          workspaceDir
        })
      );
      if (Number(result?.savedTokensDelta) > 0) recordSavedTokens(DATA_DIR, result.savedTokensDelta);
      invalidateControlCenterCache();
      sendJson(res, result?.ok === false ? 400 : 200, {
        ok: result?.ok !== false,
        ...result,
        todaySavedTokens: getTodaySavedTokens(DATA_DIR)
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/plugin/toggle" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter) {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = await Promise.resolve(
        adapter.setPluginOrSkillEnabled({
          kind: body.kind || "plugin",
          id: body.id || body.pluginName || body.name,
          scope: body.scope || null,
          configPath: body.configPath || null,
          path: body.path || null,
          enabled: Boolean(body.enabled),
          workspaceDir
        })
      );
      if (Number(result?.savedTokensDelta) > 0) recordSavedTokens(DATA_DIR, result.savedTokensDelta);
      invalidateControlCenterCache();
      sendJson(res, result?.ok === false ? 400 : 200, {
        ok: result?.ok !== false,
        ...result,
        todaySavedTokens: getTodaySavedTokens(DATA_DIR)
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  // ---------------- CRUD Routes: MCP / Rules / Skills / Plugins ----------------

  if (path === "/api/control-center/mcp/detail" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.getMcpServerDetail !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.getMcpServerDetail({
        scope: body.scope || null,
        pluginName: body.pluginName || null,
        serverName: body.serverName,
        configPath: body.configPath || null,
        workspaceDir
      });
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/mcp/upsert" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.upsertMcpServer !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.upsertMcpServer({
        mode: body.mode || "upsert",
        scope: body.scope || null,
        serverName: body.serverName,
        originalServerName: body.originalServerName || null,
        configPath: body.configPath || null,
        config: body.config || {},
        replaceRaw: Boolean(body.replaceRaw),
        workspaceDir
      });
      invalidateControlCenterCache();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/mcp/delete" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.deleteMcpServer !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.deleteMcpServer({
        scope: body.scope || null,
        pluginName: body.pluginName || null,
        serverName: body.serverName,
        configPath: body.configPath || null,
        workspaceDir
      });
      invalidateControlCenterCache();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/rule/detail" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.getRuleDetail !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.getRuleDetail({
        ruleId: body.ruleId || "",
        scope: body.scope || null,
        configPath: body.configPath || null,
        path: body.path || null,
        workspaceDir
      });
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/rule/upsert" && req.method === "POST") {
    const body = await readJsonBody(req, 2097152);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.upsertRule !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.upsertRule({
        mode: body.mode || "upsert",
        scope: body.scope || null,
        filename: body.filename,
        originalPath: body.originalPath || null,
        content: body.content ?? "",
        workspaceDir
      });
      invalidateControlCenterCache();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/rule/delete" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.deleteRule !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.deleteRule({
        ruleId: body.ruleId || "",
        scope: body.scope || null,
        configPath: body.configPath || null,
        path: body.path || null,
        workspaceDir
      });
      invalidateControlCenterCache();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/skill/detail" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.getSkillDetail !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.getSkillDetail({
        id: body.id || "",
        scope: body.scope || null,
        configPath: body.configPath || null,
        path: body.path || null,
        workspaceDir
      });
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/skill/upsert" && req.method === "POST") {
    const body = await readJsonBody(req, 2097152);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.upsertSkill !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.upsertSkill({
        mode: body.mode || "upsert",
        scope: body.scope || null,
        dirName: body.dirName,
        originalPath: body.originalPath || null,
        name: body.name || "",
        description: body.description || "",
        content: body.content ?? "",
        workspaceDir
      });
      invalidateControlCenterCache();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/skill/delete" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.deleteSkill !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.deleteSkill({
        id: body.id || "",
        scope: body.scope || null,
        configPath: body.configPath || null,
        path: body.path || null,
        workspaceDir
      });
      invalidateControlCenterCache();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/plugin/detail" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.getPluginDetail !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.getPluginDetail({
        id: body.id || "",
        scope: body.scope || null,
        configPath: body.configPath || null,
        path: body.path || null,
        workspaceDir
      });
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/plugin/upsert" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.upsertPlugin !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.upsertPlugin({
        mode: body.mode || "upsert",
        scope: body.scope || null,
        dirName: body.dirName,
        originalPath: body.originalPath || null,
        name: body.name || "",
        displayName: body.displayName || "",
        version: body.version || "1.0.0",
        description: body.description || "",
        workspaceDir
      });
      invalidateControlCenterCache();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/plugin/delete" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.deletePlugin !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.deletePlugin({
        id: body.id || "",
        scope: body.scope || null,
        configPath: body.configPath || null,
        path: body.path || null,
        workspaceDir
      });
      invalidateControlCenterCache();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/preset/apply" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter) {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = await Promise.resolve(
        adapter.applyPreset({
          presetId: body.presetId,
          workspaceDir,
          dataDir: DATA_DIR
        })
      );
      const delta = Number(result?.savedTokensDelta || 0);
      if (delta > 0) {
        recordSavedTokens(DATA_DIR, delta);
      }
      invalidateControlCenterCache();
      sendJson(res, result?.ok === false ? 400 : 200, {
        ok: result?.ok !== false,
        ...result,
        todaySavedTokens: getTodaySavedTokens(DATA_DIR)
      });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/preset/save" && req.method === "POST") {
    const body = await readJsonBody(req);
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter) {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      let snapshot = body.snapshot;
      if (!snapshot && typeof adapter.scanAllControls === "function") {
        const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
        snapshot = await Promise.resolve(adapter.scanAllControls(workspaceDir, DATA_DIR));
      }
      const result = await Promise.resolve(
        adapter.saveCustomPreset({
          name: body.name,
          description: body.description,
          snapshot,
          dataDir: DATA_DIR
        })
      );
      sendJson(res, result?.ok === false ? 400 : 200, { ok: result?.ok !== false, ...result });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/preset/delete" && req.method === "POST") {
    const body = await readJsonBody(req);
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter) {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = await Promise.resolve(
        adapter.deleteCustomPreset({
          presetId: body.presetId,
          dataDir: DATA_DIR
        })
      );
      sendJson(res, result?.ok === false ? 400 : 200, { ok: result?.ok !== false, ...result });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/toolbox/ignore" && req.method === "POST") {
    const body = await readJsonBody(req);
    const workspaceDir = resolveWorkspaceParam(body.workspaceDir || body.workspace, body.conv || "auto");
    const result = generateAntigravityIgnore({
      workspaceDir,
      previewOnly: Boolean(body.previewOnly),
      extraPatterns: Array.isArray(body.extraPatterns) ? body.extraPatterns : []
    });
    sendJson(res, result.ok ? 200 : 400, result);
    return true;
  }

  if (path === "/api/control-center/toolbox/credits-lock") {
    if (req.method === "GET") {
      sendJson(res, 200, getCreditsLockStatus({ homeDir: HOME }));
      return true;
    }
    if (req.method === "POST") {
      const body = await readJsonBody(req);
      const lockPaidCredits = body.lockPaidCredits !== undefined ? Boolean(body.lockPaidCredits) : true;
      const result = setCreditsLock({ lockPaidCredits, opts: { homeDir: HOME } });
      invalidateControlCenterCache();
      sendJson(res, result.ok ? 200 : 400, result);
      return true;
    }
  }

  if (path === "/api/control-center/toolbox/settings") {
    if (req.method === "GET") {
      sendJson(res, 200, { ok: true, settings: loadControlCenterSettings(DATA_DIR) });
      return true;
    }
    if (req.method === "POST") {
      const body = await readJsonBody(req);
      const settings = saveControlCenterSettings(DATA_DIR, body);
      invalidateControlCenterCache();
      sendJson(res, 200, { ok: true, settings });
      return true;
    }
  }

  if (path === "/api/control-center/toolbox/handoff") {
    const body = req.method === "POST" ? await readJsonBody(req) : {};
    const convId = String(body.convId || body.conv || url.searchParams.get("conv") || "auto");
    let snapshot = body.snapshot || null;
    if (!snapshot) {
      try {
        const mods = await loadControlCenterModules();
        if (typeof mods.sqliteReader?.collectAuditSnapshot === "function") {
          snapshot = await Promise.resolve(
            mods.sqliteReader.collectAuditSnapshot({
              agyDir: AGY_DIR,
              brainDir: BRAIN_DIR,
              convId,
              homeDir: HOME,
              maxConversations: 5
            })
          );
        }
      } catch {}
    }
    const result = buildHandoffSummary({ convId, agyDir: AGY_DIR, brainDir: BRAIN_DIR, snapshot });
    sendJson(res, result.ok ? 200 : 404, result);
    return true;
  }

  if (path === "/api/control-center/audit/baseline" && req.method === "POST") {
    const body = await readJsonBody(req);
    const action = String(body.action || "").trim().toLowerCase();
    if (action !== "reset" && action !== "clear") {
      sendJson(res, 400, { ok: false, error: "invalid_action", message: "action 必须为 reset 或 clear" });
      return true;
    }

    const { convId: resolvedConvId } = resolveConvByParams(url, body);
    const mods = await loadControlCenterModules();
    const collectAuditSnapshot = mods.sqliteReader?.collectAuditSnapshot;

    let snapshot = null;
    if (typeof collectAuditSnapshot === "function") {
      try {
        snapshot = await Promise.resolve(
          collectAuditSnapshot({
            agyDir: AGY_DIR,
            brainDir: BRAIN_DIR,
            convId: resolvedConvId,
            homeDir: HOME,
            maxConversations: 15
          })
        );
      } catch {}
    }

    const targetConvId =
      snapshot?.activeConversationId ||
      snapshot?.conversationId ||
      (resolvedConvId && resolvedConvId !== "auto" && resolvedConvId !== "all" ? resolvedConvId : "");

    if (!targetConvId) {
      sendJson(res, 400, {
        ok: false,
        error: "conversation_not_found",
        message: "未定位到当前活跃会话，无法更新体检基线"
      });
      return true;
    }

    if (action === "reset") {
      let maxStepIndex = 0;
      const turns = Array.isArray(snapshot?.turns) ? snapshot.turns : [];
      for (let i = 0; i < turns.length; i++) {
        const idx = typeof turns[i]?.stepIndex === "number" && Number.isFinite(turns[i].stepIndex)
          ? turns[i].stepIndex
          : i;
        if (idx > maxStepIndex) maxStepIndex = idx;
      }
      const compactions = Array.isArray(snapshot?.compactionEvents) ? snapshot.compactionEvents : [];
      for (const ce of compactions) {
        if (typeof ce?.stepIndex === "number" && Number.isFinite(ce.stepIndex) && ce.stepIndex > maxStepIndex) {
          maxStepIndex = ce.stepIndex;
        }
      }
      const baseline = setAuditBaseline(DATA_DIR, targetConvId, {
        sinceStepIndex: maxStepIndex,
        sinceTimestampMs: Date.now()
      });
      invalidateControlCenterCache();
      sendJson(res, 200, { ok: true, action: "reset", convId: targetConvId, baseline });
      return true;
    }

    clearAuditBaseline(DATA_DIR, targetConvId);
    invalidateControlCenterCache();
    sendJson(res, 200, { ok: true, action: "clear", convId: targetConvId, baseline: null });
    return true;
  }

  if (path === "/api/control-center/sync-official/status" && req.method === "GET") {
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.getOfficialSyncPlan !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const plan = adapter.getOfficialSyncPlan();
      sendJson(res, 200, { ...plan, lastAutoSync: lastAutoOfficialSync });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/sync-official/apply" && req.method === "POST") {
    const body = await readJsonBody(req);
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.syncOfficialToPreview !== "function") {
      sendJson(res, 503, { ok: false, error: "platform_adapter_unavailable" });
      return true;
    }
    try {
      const result = adapter.syncOfficialToPreview({
        dryRun: Boolean(body.dryRun)
      });
      if (!body.dryRun) invalidateControlCenterCache();
      sendJson(res, result?.ok === false ? 400 : 200, result);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err?.message || err) });
    }
    return true;
  }

  if (path === "/api/control-center/toolbox/truncate-preview" && req.method === "POST") {
    const body = await readJsonBody(req, 2097152);
    const settings = loadControlCenterSettings(DATA_DIR);
    const headLines = body.headLines !== undefined ? body.headLines : settings.headLines;
    const tailLines = body.tailLines !== undefined ? body.tailLines : settings.tailLines;
    const result = truncateTerminalOutput(body.text || "", { headLines, tailLines });
    sendJson(res, 200, { ok: true, ...result });
    return true;
  }

  return false;
}

// ---------------- Main HTTP Server ----------------

async function handleRequest(req, res) {
  if (!isLoopbackHost(req.headers.host)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    res.end("forbidden host");
    return;
  }

  const originAllowed = applySecurityHeaders(req, res);
  if (!originAllowed) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    res.end("forbidden origin");
    return;
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || "/", "http://127.0.0.1");

  if (url.pathname === "/healthz") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    res.end("ok");
    return;
  }

  const headerTok = String(req.headers["x-gemini-pulse-token"] || "").trim();
  const queryTok = url.searchParams.get("token") || "";
  if (!isValidToken(headerTok) && !isValidToken(queryTok)) {
    res.writeHead(401, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ ok: false, error: "unauthorized" }));
    return;
  }

  if (url.pathname.startsWith("/api/control-center/")) {
    const handled = await handleControlCenterRoute(req, res, url);
    if (handled) return;
    sendJson(res, 404, { ok: false, error: "not_found" });
    return;
  }

  if (url.pathname === "/api/settings" && req.method === "POST") {
    const body = await readJsonBody(req);
    const saved = saveSettings(body);
    const payload = await buildFullTelemetryPayload({ convId: body.conv || "auto", forceQuota: false, compact: false });
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ ok: true, settings: saved, payload }));
    return;
  }

  if (url.pathname === "/api/context-meta" && req.method === "GET") {
    const convId = url.searchParams.get("conv") || "auto";
    const includeLatest = url.searchParams.get("includeLatest") === "1";
    const meta = buildContextMeta({ convId, includeLatest });
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(meta));
    return;
  }

  if (url.pathname === "/api/inline-ask" && req.method === "POST") {
    const body = await readJsonBody(req);
    const result = await startInlineSideAsk(body);
    res.writeHead(result.ok ? 200 : (result.statusCode || 400), {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(JSON.stringify(result));
    return;
  }

  if (url.pathname === "/api/inline-ask/status" && req.method === "GET") {
    const id = String(url.searchParams.get("id") || "").trim();
    if (!INLINE_ASK_ID_RE.test(id)) {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ ok: false, error: "invalid_ask_id" }));
      return;
    }
    const status = await getInlineSideAskStatus(id);
    res.writeHead(status.ok ? 200 : (status.statusCode || 400), {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(JSON.stringify(status));
    return;
  }

  if (url.pathname === "/api/metrics") {
    const { convId } = resolveConvByParams(url);
    const forceQuota = url.searchParams.get("refresh") === "1";
    const compact = url.searchParams.get("view") === "compact";
    const payload = await buildFullTelemetryPayload({ convId, forceQuota, compact });
    try {
      payload.controlCenter = await getControlCenterSummary({
        convId,
        telemetryPayload: payload,
        nonBlocking: false
      });
    } catch {}
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(payload));
    return;
  }

  if (url.pathname === "/api/events") {
    const { convId } = resolveConvByParams(url);
    const compact = url.searchParams.get("view") === "compact";
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-store",
      "Connection": "keep-alive"
    });

    let closed = false;
    let lastSig = "";

    const pushUpdate = async () => {
      if (closed) return;
      try {
        const payload = await buildFullTelemetryPayload({ convId, forceQuota: false, compact });
        if (closed) return;
        try {
          payload.controlCenter = await getControlCenterSummary({
            convId,
            telemetryPayload: payload,
            nonBlocking: true
          });
        } catch {}
        if (closed) return;
        const ap = payload.quota?.activePool;
        const cc = payload.controlCenter;
        const sig = JSON.stringify([
          payload.activeConversationId,
          Boolean(payload.isRunning),
          payload.metrics?.steps,
          payload.metrics?.turns,
          payload.metrics?.cumulativeTokens,
          payload.metrics?.contextLimit,
          payload.metrics?.contextPct,
          payload.settings?.capMode,
          payload.quota?.fetchedAt,
          payload.quota?.account,
          ap?.window5h?.remainingPct,
          ap?.windowWeekly?.remainingPct,
          payload.supervision?.sig || "",
          compact ? 1 : (payload.trend7d?.totals?.tokens || 0),
          cc?.healthScore,
          cc?.triggeredCount,
          cc?.cacheHitPct,
          cc?.todaySavedTokens,
          cc?.residentToolsTokens,
          cc?.perTurnSavedTokens,
          cc?.usePaidCreditsRisk,
          cc?.hakimiAlert,
          cc?.autoEcoThinking,
          cc?.longConvThreshold,
          cc?.quotaSource
        ]);
        if (sig !== lastSig) {
          lastSig = sig;
          res.write("data: " + JSON.stringify(payload) + "\n\n");
        }
      } catch {}
    };

    void pushUpdate();
    const timer = setInterval(() => { void pushUpdate(); }, compact ? 2000 : 1500);
    req.on("close", () => {
      closed = true;
      clearInterval(timer);
    });
    return;
  }

  // Serve UI HTML fresh from disk for zero-restart UI iteration
  try {
    const html = existsSync(UI_HTML_PATH) ? readFileSync(UI_HTML_PATH, "utf8") : "<h1>UI missing</h1>";
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    res.end(html);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(String(err?.message || err));
  }
}

const server = createServer((req, res) => {
  void handleRequest(req, res);
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    cleanupRuntime();
    try { server.close(); } catch {}
    process.exit(0);
  });
}
process.on("exit", cleanupRuntime);

let lastAutoOfficialSync = null;

async function runStartupOfficialAutoSync() {
  if (process.platform !== "darwin") return null;
  if (process.env.AGY_DISABLE_AUTO_SYNC_OFFICIAL === "1") return null;
  try {
    const mods = await loadControlCenterModules();
    const adapter = createAdapterInstance(mods.platformAdapter);
    if (!adapter || typeof adapter.getOfficialSyncPlan !== "function" || typeof adapter.syncOfficialToPreview !== "function") {
      return null;
    }
    const plan = adapter.getOfficialSyncPlan();
    if (!plan || !plan.supported || !(Number(plan.totalPending) > 0)) {
      return null;
    }
    const result = adapter.syncOfficialToPreview({ dryRun: false });
    lastAutoOfficialSync = {
      at: new Date().toISOString(),
      totalSynced: Number(result?.totalSynced || 0),
      sidecars: Array.isArray(result?.synced?.sidecars) ? result.synced.sidecars : [],
      ok: Boolean(result?.ok),
      errors: Array.isArray(result?.errors) ? result.errors : []
    };
    if (lastAutoOfficialSync.totalSynced > 0) {
      invalidateControlCenterCache();
      const scNote = lastAutoOfficialSync.sidecars.length > 0
        ? ` (incl. ${lastAutoOfficialSync.sidecars.length} automation(s), kept disabled for permission review)`
        : "";
      console.log(`[gemini-pulse] auto-synced ${lastAutoOfficialSync.totalSynced} official item(s) into Preview${scNote}`);
    }
    return lastAutoOfficialSync;
  } catch (err) {
    console.warn(`[gemini-pulse] auto-sync skipped: ${err?.message || err}`);
    return null;
  }
}

server.listen(PORT, "127.0.0.1", () => {
  const addr = server.address();
  const actualPort = typeof addr === "object" && addr ? addr.port : PORT;
  publishRuntime(actualPort);
  console.log(`[gemini-pulse] listening on http://127.0.0.1:${actualPort} (token auth enabled)`);
  setImmediate(() => { void runStartupOfficialAutoSync(); });
});
