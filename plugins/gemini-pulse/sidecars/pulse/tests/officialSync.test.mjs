import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import { AntigravityAdapter } from "../adapters/platformAdapter.mjs";

const SELF_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SELF_DIR, "../../../../..");
const PY_SYNC_SCRIPT = resolve(REPO_ROOT, "scripts/sync_official_config.py");
const RENDERER_TEMPLATE_PATH = resolve(REPO_ROOT, "theme/renderer.template.js");

function seedMockHomes(root) {
  const officialHome = join(root, "official");
  const previewHome = join(root, "preview");

  // Official ~/.gemini/config
  mkdirSync(join(officialHome, ".gemini/config/plugins/my-ext/scripts"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/plugins/gemini-pulse"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/skills/data-skill/references"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/skills/disabled-in-preview"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/rules"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/projects"), { recursive: true });
  // Sensitive items that MUST NEVER be copied
  mkdirSync(join(officialHome, "Library/Keychains"), { recursive: true });
  writeFileSync(join(officialHome, "Library/Keychains/login.keychain-db"), "SECRET_KEYCHAIN");

  writeFileSync(join(officialHome, ".gemini/config/plugins/my-ext/plugin.json"), JSON.stringify({ name: "my-ext" }));
  writeFileSync(join(officialHome, ".gemini/config/plugins/my-ext/scripts/run.sh"), "#!/bin/sh\necho hi\n");
  writeFileSync(join(officialHome, ".gemini/config/plugins/my-ext/runtime.json"), '{"port":9999,"token":"secret"}');
  writeFileSync(join(officialHome, ".gemini/config/plugins/gemini-pulse/plugin.json"), JSON.stringify({ name: "old-pulse" }));

  writeFileSync(join(officialHome, ".gemini/config/skills/data-skill/SKILL.md"), "---\nname: data-skill\n---\n# Data\n");
  writeFileSync(join(officialHome, ".gemini/config/skills/data-skill/references/guide.md"), "# Guide\n");
  writeFileSync(join(officialHome, ".gemini/config/skills/disabled-in-preview/SKILL.md"), "---\nname: disabled-in-preview\n---\n");

  writeFileSync(join(officialHome, ".gemini/config/rules/coding.md"), "# Coding\n");
  writeFileSync(join(officialHome, ".gemini/config/rules/muted.md"), "# Muted\n");
  writeFileSync(join(officialHome, ".gemini/AGENTS.md"), "# Root Agents\n");

  writeFileSync(
    join(officialHome, ".gemini/config/mcp_config.json"),
    JSON.stringify({
      mcpServers: {
        "official-mcp": { command: "npx", args: ["-y", "demo-mcp"], eager: false },
        "shared-mcp": { command: "old-cmd" }
      }
    }, null, 2)
  );
  writeFileSync(
    join(officialHome, ".gemini/config/hooks.json"),
    JSON.stringify({ PreToolUse: [{ matcher: "Bash", command: "echo ok" }] }, null, 2)
  );
  writeFileSync(
    join(officialHome, ".gemini/config/config.json"),
    JSON.stringify({
      plugins: {
        "my-ext": { enabled: true },
        "gemini-pulse": { enabled: false }
      }
    }, null, 2)
  );
  writeFileSync(
    join(officialHome, ".gemini/config/projects/custom-proj.json"),
    JSON.stringify({ id: "custom-proj", name: "My Workspace" })
  );
  writeFileSync(
    join(officialHome, ".gemini/config/projects/sidecar-proj.json"),
    JSON.stringify({ id: "sidecar-proj", name: "swarm/board", sidecar: { sidecarId: "swarm/board" } })
  );

  // Preview ~/.gemini/config (already has Studio Kit plugins, one shared MCP, one disabled skill & rule)
  mkdirSync(join(previewHome, ".gemini/config/plugins/gemini-pulse"), { recursive: true });
  mkdirSync(join(previewHome, ".gemini/config/plugins/theme-canvas"), { recursive: true });
  mkdirSync(join(previewHome, ".gemini/config/.skills-disabled/disabled-in-preview"), { recursive: true });
  mkdirSync(join(previewHome, ".gemini/config/rules"), { recursive: true });

  writeFileSync(join(previewHome, ".gemini/config/plugins/gemini-pulse/plugin.json"), JSON.stringify({ name: "studio-kit-pulse" }));
  writeFileSync(join(previewHome, ".gemini/config/plugins/theme-canvas/plugin.json"), JSON.stringify({ name: "theme-canvas" }));
  writeFileSync(join(previewHome, ".gemini/config/rules/muted.md.disabled"), "# Disabled in preview\n");
  writeFileSync(
    join(previewHome, ".gemini/config/mcp_config.json"),
    JSON.stringify({ mcpServers: { "shared-mcp": { command: "preview-cmd" } } }, null, 2)
  );
  writeFileSync(
    join(previewHome, ".gemini/config/config.json"),
    JSON.stringify({
      plugins: {
        "gemini-pulse": { enabled: true },
        "theme-canvas": { enabled: true }
      }
    }, null, 2)
  );

  return { officialHome, previewHome };
}

function extractFunctionSource(src, signature) {
  const lines = src.split(/\r?\n/);
  const startIdx = lines.findIndex((line) => line.startsWith(signature));
  assert.ok(startIdx >= 0, `Could not find top-level ${signature}`);
  for (let i = startIdx + 1; i < lines.length; i++) {
    if (lines[i] === "}") return lines.slice(startIdx, i + 1).join("\n");
  }
  throw new Error(`Unterminated function ${signature}`);
}

describe("macOS official-to-preview lossless config sync", () => {
  it("Node adapter merges plugins/skills/rules/MCP/hooks/projects safely and is idempotent", () => {
    const tmp = mkdtempSync(join(tmpdir(), "agy-sync-node-"));
    try {
      const { officialHome, previewHome } = seedMockHomes(tmp);
      const adapter = new AntigravityAdapter({ isolatedHome: true, homeDir: previewHome });

      const plan = adapter.getOfficialSyncPlan({ officialHome, previewHome });
      assert.equal(plan.supported, true);
      assert.deepEqual(plan.pending.plugins, ["my-ext"]);
      assert.deepEqual(plan.pending.skills, ["data-skill"]);
      assert.deepEqual(plan.pending.rules, ["coding.md"]);
      assert.deepEqual(plan.pending.rootRules, ["AGENTS.md"]);
      assert.deepEqual(plan.pending.mcpServers, ["official-mcp"]);
      assert.equal(plan.pending.hooksAdded, 1);
      assert.deepEqual(plan.pending.projects, ["custom-proj.json"]);

      const res = adapter.syncOfficialToPreview({ officialHome, previewHome, dryRun: false });
      assert.equal(res.ok, true);
      assert.equal(res.totalSynced, 7);
      assert.equal(res.needsReload, true);

      // Verify full directory copies and runtime.json exclusion
      assert.ok(existsSync(join(previewHome, ".gemini/config/plugins/my-ext/scripts/run.sh")));
      assert.equal(existsSync(join(previewHome, ".gemini/config/plugins/my-ext/runtime.json")), false);
      assert.ok(existsSync(join(previewHome, ".gemini/config/skills/data-skill/references/guide.md")));
      assert.equal(existsSync(join(previewHome, ".gemini/config/skills/disabled-in-preview")), false);
      assert.equal(existsSync(join(previewHome, ".gemini/config/rules/muted.md")), false);
      assert.ok(existsSync(join(previewHome, ".gemini/config/rules/coding.md")));
      assert.ok(existsSync(join(previewHome, ".gemini/AGENTS.md")));
      assert.ok(existsSync(join(previewHome, ".gemini/config/projects/custom-proj.json")));
      assert.equal(existsSync(join(previewHome, ".gemini/config/projects/sidecar-proj.json")), false);
      assert.equal(existsSync(join(previewHome, "Library/Keychains/login.keychain-db")), false);

      // Verify Studio Kit plugins & existing Preview MCP preserved
      const pulseManifest = JSON.parse(readFileSync(join(previewHome, ".gemini/config/plugins/gemini-pulse/plugin.json"), "utf8"));
      assert.equal(pulseManifest.name, "studio-kit-pulse");
      const preCfg = JSON.parse(readFileSync(join(previewHome, ".gemini/config/config.json"), "utf8"));
      assert.equal(preCfg.plugins["gemini-pulse"].enabled, true);
      assert.equal(preCfg.plugins["theme-canvas"].enabled, true);
      assert.equal(preCfg.plugins["my-ext"].enabled, true);
      const preMcp = JSON.parse(readFileSync(join(previewHome, ".gemini/config/mcp_config.json"), "utf8"));
      assert.equal(preMcp.mcpServers["shared-mcp"].command, "preview-cmd");
      assert.equal(preMcp.mcpServers["official-mcp"].command, "npx");

      // Idempotency check
      const secondPlan = adapter.getOfficialSyncPlan({ officialHome, previewHome });
      assert.equal(secondPlan.totalPending, 0);
      const secondRes = adapter.syncOfficialToPreview({ officialHome, previewHome, dryRun: false });
      assert.equal(secondRes.totalSynced, 0);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("Python sync_official_config.py achieves identical lossless parity and never copies keychains", () => {
    const tmp = mkdtempSync(join(tmpdir(), "agy-sync-py-"));
    try {
      const { officialHome, previewHome } = seedMockHomes(tmp);
      const dryOut = execFileSync(
        "python3",
        [PY_SYNC_SCRIPT, "--official-home", officialHome, "--preview-home", previewHome, "--dry-run", "--json"],
        { encoding: "utf8" }
      );
      const dryJson = JSON.parse(dryOut);
      assert.equal(dryJson.supported, true);
      assert.equal(dryJson.total_pending, 7);
      assert.deepEqual(dryJson.planned.plugins, ["my-ext"]);
      assert.deepEqual(dryJson.planned.mcp_servers, ["official-mcp"]);

      const runOut = execFileSync(
        "python3",
        [PY_SYNC_SCRIPT, "--official-home", officialHome, "--preview-home", previewHome, "--json"],
        { encoding: "utf8" }
      );
      const runJson = JSON.parse(runOut);
      assert.equal(runJson.ok, true);
      assert.equal(runJson.total_synced, 7);
      assert.ok(existsSync(join(previewHome, ".gemini/config/plugins/my-ext/scripts/run.sh")));
      assert.equal(existsSync(join(previewHome, ".gemini/config/plugins/my-ext/runtime.json")), false);
      assert.equal(existsSync(join(previewHome, "Library/Keychains/login.keychain-db")), false);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("Renderer v1.4.1 pure hot-update fallback migrates MCP/Rules/Skills directly and emits safe AI prompt for plugins", async () => {
    const src = readFileSync(RENDERER_TEMPLATE_PATH, "utf8");
    const fns = [
      "function escHtml(",
      "function isMacHostPlatform(",
      "function readOfficialSyncDismissSig(",
      "function writeOfficialSyncDismissSig(",
      "function computeOfficialSyncModel(",
      "function buildOfficialSyncAiPrompt(",
      "function buildOfficialSyncCliCmd(",
      "function renderOfficialSyncOverviewNoticeHtml(",
      "function renderOfficialSyncCardHtml(",
      "async function executeOfficialSyncToPreview("
    ].map((sig) => extractFunctionSource(src, sig));

    const fetchCalls = [];
    const toasts = [];
    const ccState = {
      sidecarV14Ready: true,
      officialSync: { running: false, summary: "", tone: "good", error: "", fallbackPrompt: "", cliCmd: "", remainingPlugins: [], promptCopied: false, dismissed: false }
    };
    const ctx = vm.createContext({
      window: { __agyUpdateState: { platform: "darwin" } },
      navigator: { platform: "MacIntel" },
      localStorage: { getItem: () => "", setItem: () => {} },
      ccState,
      OFFICIAL_SYNC_DISMISS_KEY: "agy-official-sync-dismissed:v1",
      renderControlCenter: () => {},
      refreshControlCenterState: async () => {},
      showControlCenterToast: (m) => toasts.push(m),
      ccFetchJson: async (url, opts) => {
        fetchCalls.push({ url, opts });
        if (url === "/api/control-center/sync-official/apply") {
          return { ok: false, status: 404, error: "not_found" };
        }
        if (url === "/api/control-center/mcp/detail") {
          return { ok: true, data: { rawConfig: { command: "npx", args: ["-y", "demo"] } } };
        }
        if (url === "/api/control-center/mcp/upsert") {
          return { ok: true, data: { ok: true } };
        }
        if (url === "/api/control-center/rule/detail") {
          return { ok: true, data: { filename: "team.md", content: "# Team" } };
        }
        if (url === "/api/control-center/rule/upsert") {
          return { ok: true, data: { ok: true } };
        }
        if (url === "/api/control-center/skill/detail") {
          return { ok: true, data: { dirName: "demo-skill", name: "demo-skill", content: "# Skill" } };
        }
        if (url === "/api/control-center/skill/upsert") {
          return { ok: true, data: { ok: true } };
        }
        return { ok: false, status: 404 };
      }
    });
    vm.runInContext(fns.join("\n\n"), ctx);

    const officialSync = ctx.computeOfficialSyncModel(
      {},
      [{ name: "off-mcp", scope: "global", configPath: "/Users/<user>/.gemini/config/mcp_config.json" }],
      [{ ruleId: "global-rule:team.md", name: "team.md", scope: "global", path: "/Users/<user>/.gemini/config/rules/team.md" }],
      [
        { dirName: "gemini-pulse", scope: "sandbox" },
        { dirName: "custom-plugin", scope: "global" }
      ],
      [
        { dirName: "demo-skill", scope: "global", path: "/Users/<user>/.gemini/config/skills/demo-skill" },
        { dirName: "claude-only", scope: "global", path: "/Users/<user>/.claude/skills/claude-only" }
      ],
      { scannedPaths: ["~/Library/Application Support/Antigravity Community Preview/Home/.gemini/config"] }
    );

    assert.equal(officialSync.isMacSandbox, true);
    assert.equal(officialSync.nativeApi, false);
    assert.deepEqual(officialSync.pending.mcpServers, ["off-mcp"]);
    assert.deepEqual(officialSync.pending.rules, ["team.md"]);
    assert.deepEqual(officialSync.pending.plugins, ["custom-plugin"]);
    assert.deepEqual(officialSync.pending.skills, ["demo-skill"]); // excludes ~/.claude/skills

    const bannerHtml = ctx.renderOfficialSyncOverviewNoticeHtml({ officialSync });
    assert.match(bannerHtml, /1 个插件/);
    assert.match(bannerHtml, /一键无损同步/);

    await ctx.executeOfficialSyncToPreview({ officialSync, workspacePath: "" });
    assert.ok(fetchCalls.some((c) => c.url === "/api/control-center/mcp/upsert" && c.opts.body.scope === "sandbox"));
    assert.ok(fetchCalls.some((c) => c.url === "/api/control-center/rule/upsert" && c.opts.body.scope === "sandbox"));
    assert.ok(fetchCalls.some((c) => c.url === "/api/control-center/skill/upsert" && c.opts.body.scope === "sandbox"));
    assert.match(ccState.officialSync.summary, /1 个 MCP、1 条 Rules、1 个 Skills/);
    assert.match(ccState.officialSync.summary, /custom-plugin/);
    assert.match(ccState.officialSync.fallbackPrompt, /pwd\.getpwuid/);
  });
});
