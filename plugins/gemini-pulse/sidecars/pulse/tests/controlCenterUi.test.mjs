import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { runWasteAudit } from "../audit/wasteDetector.mjs";

const SELF_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SELF_DIR, "../../../../..");
const RENDERER_TEMPLATE_PATH = resolve(REPO_ROOT, "theme/renderer.template.js");
const RENDERER_DIST_PATH = resolve(REPO_ROOT, "theme/dist/renderer.js");

function extractFunctionSource(src, signature) {
  const lines = src.split(/\r?\n/);
  const startIdx = lines.findIndex((line) => line.startsWith(signature));
  assert.ok(startIdx >= 0, `Could not find top-level ${signature} in renderer.template.js`);
  for (let i = startIdx + 1; i < lines.length; i++) {
    if (lines[i] === "}") {
      return lines.slice(startIdx, i + 1).join("\n");
    }
  }
  throw new Error(`Unterminated top-level function block for ${signature}`);
}

function createControlCenterHarness({
  findings = [],
  mcpServers = [],
  plugins = [],
  activeConversationId = "conv-ui-test-123",
  activeTitle = "修复 Token 体检仪交互",
  copySucceeds = true,
  handoffResponder = null
} = {}) {
  const src = readFileSync(RENDERER_TEMPLATE_PATH, "utf8");
  const fns = [
    "function escHtml(",
    "function fmtSeverityZh(",
    "function formatToolboxCtxSummaryHtml(",
    "function renderOverviewHtml(",
    "function renderToolboxHtml(",
    "async function handleFindingFix(",
    "async function handleControlCenterAction("
  ].map((sig) => extractFunctionSource(src, sig));

  const copiedTexts = [];
  const toasts = [];
  const fetchCalls = [];
  const scrolledIds = [];
  let renderCount = 0;

  const ccState = {
    isOpen: true,
    activeTab: "overview",
    loading: false,
    sidecarV14Ready: true,
    offlineNotice: "",
    serverState: {
      activeConversationId,
      activeTitle
    },
    expandedServers: new Set(),
    highlightKey: "",
    savingPreset: false,
    ignorePreview: { visible: false, diff: "", addedCount: 0, workspacePath: "/tmp/ws", userEdited: false, loading: false },
    handoffPreview: { visible: false, text: "", copied: false, loading: false },
    cacheBustPromptPreview: { visible: false, text: "", copied: false },
    loopHandoffPreview: { visible: false, text: "", copied: false, loading: false },
    truncatorInput: "",
    truncatorOutput: "",
    autoEco: { enabled: false, longConvThreshold: 100000, terminalTruncator: true }
  };

  const vmModel = {
    viewState: {
      mode: "live",
      scoreText: "52",
      gradeLabel: "警",
      rulesSummary: `${findings.length} 项待优化`,
      billingLock: { statusLabel: "已保护", tone: "ok", buttonLabel: "已锁定", isLocked: true, risk: false }
    },
    healthScore: 52,
    grade: { code: "warn", label: "警", color: "#f59e0b" },
    todaySavedTokens: 0,
    residentToolsTokens: 0,
    estimatedPerTurnSavings: 0,
    findings,
    guardrails: {},
    quota: {},
    activePool: {},
    isOfficialQuota: false,
    tokenBreakdown: {
      totalTokens: 20000,
      freshInputTokens: 10500,
      cacheReadTokens: 9500,
      thinkingTokens: 200,
      outputTokens: 200,
      cacheHitRate: 47.5,
      hasData: true,
      isEstimated: false,
      freshPct: 52.5,
      cachePct: 47.5,
      thinkingPct: 1,
      outputPct: 1
    },
    ctxTokens: 64000,
    cumulativeTokens: 128000,
    contextLimit: 512000,
    longConvThreshold: 100000,
    longConvWarning: false,
    diagnostics: { parseErrors: [], hasErrors: false },
    workspacePath: "/tmp/ws",
    recentWorkspaces: ["/tmp/ws"],
    activeTitle,
    mcpServers,
    rules: [],
    plugins,
    skills: [],
    presets: [],
    platforms: [],
    toolbox: {
      autoEcoThinking: false,
      longConvThreshold: 100000,
      terminalTruncator: true,
      creditsRisk: false
    }
  };

  const sandbox = {
    ccState,
    window: { __agyLastTelemetry: null },
    CSS: { escape: (s) => String(s) },
    Element: class MockElement {},
    document: {
      getElementById(id) {
        return {
          id,
          value: "",
          scrollIntoView(opts) {
            scrolledIds.push({ id, opts });
          }
        };
      },
      querySelector() {
        return null;
      }
    },
    fmtCompact(n) {
      const v = Number(n || 0);
      if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
      if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
      return String(Math.round(v));
    },
    fmtResetShort: () => "",
    resolvePanelViewState: () => vmModel.viewState,
    getControlCenterViewModel: () => vmModel,
    truncateTerminalStack: () => null,
    setControlCenterTab(tab) {
      ccState.activeTab = tab;
    },
    renderControlCenter() {
      renderCount += 1;
    },
    showControlCenterToast(msg) {
      toasts.push(String(msg));
    },
    async ccCopyText(text) {
      copiedTexts.push(String(text));
      return typeof copySucceeds === "function" ? Boolean(copySucceeds(text)) : Boolean(copySucceeds);
    },
    async ccFetchJson(path, opts) {
      fetchCalls.push({ path, opts });
      if (handoffResponder && path === "/api/control-center/toolbox/handoff") {
        return await handoffResponder(opts);
      }
      return { ok: true, data: {} };
    },
    refreshControlCenterState: async () => {},
    animateRollingSavings: () => {},
    updateControlCenterStatusButton: () => {},
    writeLocalToolboxPrefs: () => {},
    setAutoEcoEnabled: async () => {},
    closeControlCenter: () => {},
    findMcpServerByKey: () => null
  };

  vm.createContext(sandbox);
  vm.runInContext(fns.join("\n\n"), sandbox, { filename: "renderer.template.js" });

  return {
    sandbox,
    ccState,
    vmModel,
    copiedTexts,
    toasts,
    fetchCalls,
    scrolledIds,
    getRenderCount: () => renderCount
  };
}

describe("Control Center UI interactions for WASTE_CACHE_BUST & WASTE_AGENT_LOOP", () => {
  it("renders 1-click AI troubleshoot buttons for both cards (including degraded fallback without fixAction)", () => {
    const audit = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, timestampMs: 1700000000000, freshInputTokens: 1000, cacheReadTokens: 9000, toolCalls: [{ name: "read_file", args: { Path: "src/app.js" } }] },
          { conversationId: "c1", stepIndex: 2, timestampMs: 1700000030000, freshInputTokens: 9500, cacheReadTokens: 500, toolCalls: [{ name: "read_file", args: { Path: "src/app.js" } }] },
          { conversationId: "c1", stepIndex: 3, timestampMs: 1700000060000, freshInputTokens: 500, cacheReadTokens: 0, toolCalls: [{ name: "read_file", args: { Path: "src/app.js" } }] }
        ]
      }
    });

    const h = createControlCenterHarness({ findings: audit.findings });
    const html = h.sandbox.renderOverviewHtml(h.vmModel);
    assert.ok(html.includes('data-cc-act="fix-finding" data-finding-idx="0"'));
    assert.ok(html.includes("复制排障指令交给 AI"));
    assert.ok(html.includes("生成避坑交接摘要"));

    // Degraded payload where fixAction is null should still render resilient fallback buttons
    const degradedFindings = audit.findings.map((f) => ({ ...f, fixAction: null }));
    const h2 = createControlCenterHarness({ findings: degradedFindings });
    const html2 = h2.sandbox.renderOverviewHtml(h2.vmModel);
    assert.ok(html2.includes("复制排障指令交给 AI"));
    assert.ok(html2.includes("生成避坑交接摘要"));
  });

  it("WASTE_CACHE_BUST click copies prompt with audit evidence (incl. TTL vs prefix cause), shows inline preview, handles copy failure & close", async () => {
    const baseTs = 1700000000000;
    const audit = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, timestampMs: baseTs, freshInputTokens: 1000, cacheReadTokens: 9000 },
          { conversationId: "c1", stepIndex: 3, timestampMs: baseTs + 900 * 1000, freshInputTokens: 9500, cacheReadTokens: 500 }
        ]
      }
    });
    const finding = audit.findings.find((f) => f.ruleId === "WASTE_CACHE_BUST");
    assert.ok(finding);

    let allowCopy = true;
    const h = createControlCenterHarness({
      findings: [finding],
      mcpServers: [
        { name: "github", eager: true, disabled: false },
        { name: "disabled-one", eager: false, disabled: true }
      ],
      plugins: [
        { name: "theme-canvas", enabled: true, hooks: ["SessionStart"] }
      ],
      copySucceeds: () => allowCopy
    });

    await h.sandbox.handleFindingFix(finding);

    assert.equal(h.copiedTexts.length, 1);
    const copied = h.copiedTexts[0];
    assert.ok(copied.includes("Prompt Cache 前缀缓存击穿"));
    assert.ok(copied.includes("90% → 5%"));
    assert.ok(copied.includes("疑似空闲超 5 分钟 TTL 过期"));
    assert.ok(copied.includes("github[eager]"));
    assert.ok(!copied.includes("disabled-one"));
    assert.ok(copied.includes("theme-canvas(SessionStart)"));

    // Verify cloud_transient_eviction cause formatting in copied prompt
    const evictAudit = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c2", stepIndex: 1, timestampMs: baseTs, model: "gemini-4-neon-high", freshInputTokens: 15000, cacheReadTokens: 260000 },
          { conversationId: "c2", stepIndex: 2, timestampMs: baseTs + 12 * 1000, model: "gemini-4-neon-high", freshInputTokens: 290000, cacheReadTokens: 0 },
          { conversationId: "c2", stepIndex: 3, timestampMs: baseTs + 40 * 1000, model: "gemini-4-neon-high", freshInputTokens: 3500, cacheReadTokens: 288000 }
        ]
      }
    });
    const evictFinding = evictAudit.findings.find((f) => f.ruleId === "WASTE_CACHE_BUST");
    assert.ok(evictFinding);
    await h.sandbox.handleFindingFix(evictFinding);
    const evictCopied = h.copiedTexts.at(-1);
    assert.ok(evictCopied.includes("大上下文云端偶发驱逐 1 次"));
    assert.ok(evictCopied.includes("下轮已恢复 98.8%"));
    // Restore original finding preview state for subsequent assertions
    await h.sandbox.handleFindingFix(finding);

    assert.equal(h.ccState.cacheBustPromptPreview.visible, true);
    assert.equal(h.ccState.cacheBustPromptPreview.copied, true);
    assert.equal(h.scrolledIds[0]?.id, "agy-cc-cache-bust-preview");
    assert.ok(h.toasts.at(-1).includes("已复制排障指令"));

    const htmlOk = h.sandbox.renderOverviewHtml(h.vmModel);
    assert.ok(htmlOk.includes('id="agy-cc-cache-bust-preview"'));
    assert.ok(htmlOk.includes("✓ 已复制到剪贴板"));
    assert.ok(htmlOk.includes('data-cc-act="copy-cache-bust-prompt"'));
    assert.ok(htmlOk.includes('data-cc-act="close-cache-bust-prompt"'));

    // Simulate clipboard failure: UI must stay honest and offer manual copy fallback
    allowCopy = false;
    await h.sandbox.handleFindingFix(finding);
    assert.equal(h.ccState.cacheBustPromptPreview.visible, true);
    assert.equal(h.ccState.cacheBustPromptPreview.copied, false);
    assert.ok(h.toasts.at(-1).includes("请在卡片下方点击复制"));

    const htmlFail = h.sandbox.renderOverviewHtml(h.vmModel);
    assert.ok(!htmlFail.includes("✓ 已复制到剪贴板"));
    assert.ok(htmlFail.includes("请点击右侧按钮或手动全选复制"));

    // Re-copy & collapse actions via handleControlCenterAction
    allowCopy = true;
    await h.sandbox.handleControlCenterAction({ dataset: { ccAct: "copy-cache-bust-prompt" } }, {});
    assert.equal(h.ccState.cacheBustPromptPreview.copied, true);
    assert.ok(h.toasts.at(-1).includes("已再次复制排障指令"));

    await h.sandbox.handleControlCenterAction({ dataset: { ccAct: "close-cache-bust-prompt" } }, {});
    assert.equal(h.ccState.cacheBustPromptPreview.visible, false);
    assert.ok(!h.sandbox.renderOverviewHtml(h.vmModel).includes('id="agy-cc-cache-bust-preview"'));
  });

  it("WASTE_AGENT_LOOP click stays on overview tab, expands inline preview with top guardrails, passes active convId & recovers from fetch error", async () => {
    const baseTs = 1700000000000;
    const audit = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, timestampMs: baseTs, hasError: true, errorText: "Error: ENOENT missing config file at /app/config.json", toolCalls: [{ name: "read_file", args: { Path: "src/router.mjs" } }, { name: "run_command", args: { CommandLine: "npm test" } }] },
          { conversationId: "c1", stepIndex: 2, timestampMs: baseTs + 20000, hasError: true, errorText: "Error: ENOENT missing config file at /app/config.json", toolCalls: [{ name: "read_file", args: { Path: "src/router.mjs" } }, { name: "run_command", args: { CommandLine: "npm test" } }] },
          { conversationId: "c1", stepIndex: 3, timestampMs: baseTs + 40000, hasError: true, errorText: "Error: ENOENT missing config file at /app/config.json", toolCalls: [{ name: "read_file", args: { Path: "src/router.mjs" } }, { name: "run_command", args: { CommandLine: "npm test" } }] }
        ],
        compactionEvents: [
          { conversationId: "c1", stepIndex: 10, timestampMs: baseTs },
          { conversationId: "c1", stepIndex: 14, timestampMs: baseTs + 120000 }
        ]
      }
    });
    const finding = audit.findings.find((f) => f.ruleId === "WASTE_AGENT_LOOP");
    assert.ok(finding);

    let shouldThrow = false;
    let allowCopy = true;
    const h = createControlCenterHarness({
      findings: [finding],
      activeConversationId: "conv-exact-42",
      copySucceeds: () => allowCopy,
      handoffResponder: async () => {
        if (shouldThrow) throw new Error("network down");
        return { ok: true, data: { prompt: '# 基础交接摘要\n- 含引号字段 "foo"' } };
      }
    });

    await h.sandbox.handleFindingFix(finding);

    // Must remain on overview tab (no surprise jump to toolbox)
    assert.equal(h.ccState.activeTab, "overview");
    assert.equal(h.ccState.loopHandoffPreview.loading, false);
    assert.equal(h.ccState.loopHandoffPreview.visible, true);
    assert.equal(h.ccState.loopHandoffPreview.copied, true);
    assert.equal(h.fetchCalls.length, 1);
    assert.equal(h.fetchCalls[0].opts.body.convId, "conv-exact-42");
    assert.equal(h.scrolledIds.at(-1)?.id, "agy-cc-loop-handoff-preview");

    const text = h.ccState.loopHandoffPreview.text;
    assert.ok(text.startsWith("## 避坑约束（来自 Token 体检仪死循环审计，请优先遵守）"));
    assert.ok(text.includes("# 基础交接摘要"));
    assert.ok(text.includes("router.mjs"));
    assert.ok(text.includes("npm test"));
    assert.ok(text.includes("高频触发 1 次自动上下文压缩"));

    const overviewHtml = h.sandbox.renderOverviewHtml(h.vmModel);
    assert.ok(overviewHtml.includes('id="agy-cc-loop-handoff-preview"'));
    assert.ok(overviewHtml.includes('data-cc-act="copy-loop-handoff-preview"'));
    assert.ok(overviewHtml.includes('data-cc-act="close-loop-handoff-preview"'));
    assert.ok(overviewHtml.includes("✓ 已复制到剪贴板"));

    // Verify fetch throw + clipboard fail still clears loading, falls back cleanly, and stays honest
    shouldThrow = true;
    allowCopy = false;
    await h.sandbox.handleFindingFix(finding);
    assert.equal(h.ccState.loopHandoffPreview.loading, false);
    assert.equal(h.ccState.loopHandoffPreview.visible, true);
    assert.equal(h.ccState.loopHandoffPreview.copied, false);
    assert.ok(h.ccState.loopHandoffPreview.text.includes("# 新对话交接摘要"));
    assert.ok(h.ccState.loopHandoffPreview.text.startsWith("## 避坑约束"));

    const overviewFailHtml = h.sandbox.renderOverviewHtml(h.vmModel);
    assert.ok(!overviewFailHtml.includes("✓ 已复制到剪贴板"));
    assert.ok(overviewFailHtml.includes("已生成避坑交接摘要，请点击右侧按钮或手动全选复制"));

    // Re-copy & collapse via inline actions
    allowCopy = true;
    await h.sandbox.handleControlCenterAction({ dataset: { ccAct: "copy-loop-handoff-preview" } }, {});
    assert.equal(h.ccState.loopHandoffPreview.copied, true);
    assert.ok(h.toasts.at(-1).includes("已再次复制避坑交接摘要"));

    await h.sandbox.handleControlCenterAction({ dataset: { ccAct: "close-loop-handoff-preview" } }, {});
    assert.equal(h.ccState.loopHandoffPreview.visible, false);
    assert.ok(!h.sandbox.renderOverviewHtml(h.vmModel).includes('id="agy-cc-loop-handoff-preview"'));
  });

  it("dist/renderer.js stays in sync with renderer.template.js for new preview & copy actions", () => {
    const dist = readFileSync(RENDERER_DIST_PATH, "utf8");
    for (const marker of [
      "copy_cache_bust_prompt",
      "copy_loop_escape_handoff",
      "agy-cc-cache-bust-preview",
      "agy-cc-loop-handoff-preview",
      "agy-cc-handoff-card",
      "copy-cache-bust-prompt",
      "close-cache-bust-prompt",
      "copy-loop-handoff-preview",
      "close-loop-handoff-preview",
      "copy-handoff-preview"
    ]) {
      assert.ok(dist.includes(marker), `dist/renderer.js missing marker: ${marker}`);
    }
  });
});
