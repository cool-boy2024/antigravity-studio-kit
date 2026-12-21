import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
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
const RENDERER_DIST_PATH = resolve(REPO_ROOT, "theme/dist/renderer.js");
const THEME_DIST_CSS_PATH = resolve(REPO_ROOT, "theme/dist/theme.css");

function resolvePythonBin() {
  const candidates = process.platform === "win32"
    ? ["python", "py", "python3"]
    : ["python3", "python"];
  for (const bin of candidates) {
    try {
      const args = bin === "py" ? ["-3", "--version"] : ["--version"];
      const out = execFileSync(bin, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      if (/Python\s+3\./i.test(out)) return bin;
    } catch {}
  }
  return process.platform === "win32" ? "python" : "python3";
}

function seedMockHomes(root) {
  const officialHome = join(root, "official");
  const previewHome = join(root, "preview");

  // Official ~/.gemini/config + plugin_bin + local tool binary for ~/ relocation test
  mkdirSync(join(officialHome, ".gemini/config/plugins/my-ext/scripts"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/plugins/gemini-pulse"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/antigravity/plugin_bin/my-ext"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/antigravity/plugin_data/my-ext"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/skills/data-skill/references"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/skills/partial-skill/scripts"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/skills/disabled-in-preview"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/rules"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/projects"), { recursive: true });
  mkdirSync(join(officialHome, ".gemini/config/sidecars/daily-brief"), { recursive: true });
  mkdirSync(join(officialHome, ".local/bin"), { recursive: true });
  // Sensitive items that MUST NEVER be copied
  mkdirSync(join(officialHome, "Library/Keychains"), { recursive: true });
  writeFileSync(join(officialHome, "Library/Keychains/login.keychain-db"), "SECRET_KEYCHAIN");
  writeFileSync(join(officialHome, ".gemini/antigravity/plugin_data/my-ext/secret.db"), "SECRET_PLUGIN_DATA");

  // Local binary under officialHome for ~/ relocation check
  writeFileSync(join(officialHome, ".local/bin/demo-mcp-bin"), "#!/bin/sh\necho ok\n");
  chmodSync(join(officialHome, ".local/bin/demo-mcp-bin"), 0o755);

  writeFileSync(join(officialHome, ".gemini/config/plugins/my-ext/plugin.json"), JSON.stringify({ name: "my-ext" }));
  writeFileSync(join(officialHome, ".gemini/config/plugins/my-ext/scripts/run.sh"), "#!/bin/sh\necho hi\n");
  writeFileSync(join(officialHome, ".gemini/config/plugins/my-ext/runtime.json"), '{"port":9999,"token":"secret"}');
  writeFileSync(join(officialHome, ".gemini/config/plugins/gemini-pulse/plugin.json"), JSON.stringify({ name: "old-pulse" }));

  const binPath = join(officialHome, ".gemini/antigravity/plugin_bin/my-ext/my-ext-cli");
  writeFileSync(binPath, "#!/bin/sh\necho cli\n");
  chmodSync(binPath, 0o755);

  writeFileSync(join(officialHome, ".gemini/config/skills/data-skill/SKILL.md"), "---\nname: data-skill\n---\n# Data\n");
  writeFileSync(join(officialHome, ".gemini/config/skills/data-skill/references/guide.md"), "# Guide\n");
  // Partial skill (simulates v1.4.1 pure hot-update that copied SKILL.md only; scripts/ must be backfilled without overwriting SKILL.md!)
  writeFileSync(join(officialHome, ".gemini/config/skills/partial-skill/SKILL.md"), "# Official SKILL.md\n");
  writeFileSync(join(officialHome, ".gemini/config/skills/partial-skill/scripts/helper.py"), "print('helper')\n");
  writeFileSync(join(officialHome, ".gemini/config/skills/disabled-in-preview/SKILL.md"), "---\nname: disabled-in-preview\n---\n");

  writeFileSync(join(officialHome, ".gemini/config/rules/coding.md"), "# Coding\n");
  writeFileSync(join(officialHome, ".gemini/config/rules/muted.md"), "# Muted\n");
  writeFileSync(join(officialHome, ".gemini/AGENTS.md"), "# Root Agents\n");

  writeFileSync(
    join(officialHome, ".gemini/config/mcp_config.json"),
    JSON.stringify({
      mcpServers: {
        "official-mcp": {
          command: "~/.local/bin/demo-mcp-bin",
          args: ["--config", "~/nonexistent-stays-tilde.json"],
          eager: false
        },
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
        "builtin-swarm": { enabled: true },
        "disabled-builtin": { enabled: false },
        "gemini-pulse": { enabled: false }
      },
      sidecars: {
        "daily-brief": { enabled: true, projectId: "official-machine-proj-id" }
      }
    }, null, 2)
  );
  writeFileSync(
    join(officialHome, ".gemini/config/sidecars/daily-brief/sidecar.json"),
    JSON.stringify({
      builtin: "schedule",
      restart_policy: "always",
      display_name: "Daily Brief",
      args: ["CRON_TZ=Asia/Shanghai 0 9 * * *", "~/.local/bin/demo-mcp-bin", "--flag"],
      env: { HELPER_BIN: "~/.local/bin/demo-mcp-bin", UNCHANGED: "~/nonexistent-stays-tilde.json" }
    }, null, 2)
  );
  writeFileSync(join(officialHome, ".gemini/config/sidecars/daily-brief/helper.py"), "print('brief')\n");
  writeFileSync(join(officialHome, ".gemini/config/sidecars/daily-brief/runtime.json"), '{"token":"secret"}');
  writeFileSync(
    join(officialHome, ".gemini/config/projects/custom-proj.json"),
    JSON.stringify({ id: "custom-proj", name: "My Workspace" })
  );
  writeFileSync(
    join(officialHome, ".gemini/config/projects/sidecar-proj.json"),
    JSON.stringify({ id: "sidecar-proj", name: "swarm/board", sidecar: { sidecarId: "swarm/board" } })
  );

  // Preview ~/.gemini/config (already has Studio Kit plugins, partial-skill SKILL.md only, shared MCP, disabled skill & rule)
  mkdirSync(join(previewHome, ".gemini/config/plugins/gemini-pulse"), { recursive: true });
  mkdirSync(join(previewHome, ".gemini/config/plugins/theme-canvas"), { recursive: true });
  mkdirSync(join(previewHome, ".gemini/config/skills/partial-skill"), { recursive: true });
  mkdirSync(join(previewHome, ".gemini/config/.skills-disabled/disabled-in-preview"), { recursive: true });
  mkdirSync(join(previewHome, ".gemini/config/rules"), { recursive: true });

  writeFileSync(join(previewHome, ".gemini/config/plugins/gemini-pulse/plugin.json"), JSON.stringify({ name: "studio-kit-pulse" }));
  writeFileSync(join(previewHome, ".gemini/config/plugins/theme-canvas/plugin.json"), JSON.stringify({ name: "theme-canvas" }));
  writeFileSync(join(previewHome, ".gemini/config/skills/partial-skill/SKILL.md"), "# Customized Preview SKILL.md\n");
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
  it("Node adapter merges plugins/plugin_bin/skills/backfills/rules/MCP(with ~/ relocation)/hooks/projects safely and is idempotent", () => {
    const tmp = mkdtempSync(join(tmpdir(), "agy-sync-node-"));
    try {
      const { officialHome, previewHome } = seedMockHomes(tmp);
      const adapter = new AntigravityAdapter({ isolatedHome: true, homeDir: previewHome });

      const plan = adapter.getOfficialSyncPlan({ officialHome, previewHome });
      assert.equal(plan.supported, true);
      assert.deepEqual(plan.pending.plugins, ["my-ext"]);
      assert.deepEqual(plan.pending.pluginBins, ["my-ext"]);
      assert.deepEqual(plan.pending.builtinPluginEnables, ["builtin-swarm"]); // excludes disabled-builtin
      assert.deepEqual(plan.pending.skills, ["data-skill"]);
      assert.deepEqual(plan.pending.skillBackfills, ["partial-skill"]);
      assert.deepEqual(plan.pending.rules, ["coding.md"]);
      assert.deepEqual(plan.pending.rootRules, ["AGENTS.md"]);
      assert.deepEqual(plan.pending.mcpServers, ["official-mcp"]);
      assert.equal(plan.pending.hooksAdded, 1);
      assert.deepEqual(plan.pending.projects, ["custom-proj.json"]);
      assert.deepEqual(plan.pending.sidecars, ["daily-brief"]);
      assert.equal(plan.totalPending, 10);

      const res = adapter.syncOfficialToPreview({ officialHome, previewHome, dryRun: false });
      assert.equal(res.ok, true);
      assert.equal(res.totalSynced, 10);
      assert.equal(res.needsReload, true);

      // Verify full directory copies, plugin_bin copy, backfill preservation, and strict exclusions
      assert.ok(existsSync(join(previewHome, ".gemini/config/plugins/my-ext/scripts/run.sh")));
      assert.equal(existsSync(join(previewHome, ".gemini/config/plugins/my-ext/runtime.json")), false);
      const copiedBin = join(previewHome, ".gemini/antigravitycommunitypreview/plugin_bin/my-ext/my-ext-cli");
      assert.ok(existsSync(copiedBin));
      if (process.platform !== "win32") {
        assert.ok((statSync(copiedBin).mode & 0o111) !== 0, "plugin_bin executable bit must be preserved");
      }
      assert.equal(existsSync(join(previewHome, ".gemini/antigravitycommunitypreview/plugin_data/my-ext/secret.db")), false);

      assert.ok(existsSync(join(previewHome, ".gemini/config/skills/data-skill/references/guide.md")));
      assert.ok(existsSync(join(previewHome, ".gemini/config/skills/partial-skill/scripts/helper.py")));
      assert.equal(
        readFileSync(join(previewHome, ".gemini/config/skills/partial-skill/SKILL.md"), "utf8"),
        "# Customized Preview SKILL.md\n",
        "Skill backfill must never overwrite existing Preview SKILL.md"
      );
      assert.equal(existsSync(join(previewHome, ".gemini/config/skills/disabled-in-preview")), false);
      assert.equal(existsSync(join(previewHome, ".gemini/config/rules/muted.md")), false);
      assert.ok(existsSync(join(previewHome, ".gemini/config/rules/coding.md")));
      assert.ok(existsSync(join(previewHome, ".gemini/AGENTS.md")));
      assert.ok(existsSync(join(previewHome, ".gemini/config/projects/custom-proj.json")));
      assert.equal(existsSync(join(previewHome, ".gemini/config/projects/sidecar-proj.json")), false);
      assert.equal(existsSync(join(previewHome, "Library/Keychains/login.keychain-db")), false);

      // Verify Studio Kit plugins & MCP ~/ path relocation
      const pulseManifest = JSON.parse(readFileSync(join(previewHome, ".gemini/config/plugins/gemini-pulse/plugin.json"), "utf8"));
      assert.equal(pulseManifest.name, "studio-kit-pulse");
      const preCfg = JSON.parse(readFileSync(join(previewHome, ".gemini/config/config.json"), "utf8"));
      assert.equal(preCfg.plugins["gemini-pulse"].enabled, true);
      assert.equal(preCfg.plugins["theme-canvas"].enabled, true);
      assert.equal(preCfg.plugins["my-ext"].enabled, true);
      assert.equal(preCfg.plugins["builtin-swarm"].enabled, true);
      // Automations (sidecars) must sync with helper scripts & ~/ relocation, forced DISABLED and without projectId
      assert.ok(existsSync(join(previewHome, ".gemini/config/sidecars/daily-brief/helper.py")));
      assert.equal(existsSync(join(previewHome, ".gemini/config/sidecars/daily-brief/runtime.json")), false);
      const copiedSidecar = JSON.parse(readFileSync(join(previewHome, ".gemini/config/sidecars/daily-brief/sidecar.json"), "utf8"));
      assert.equal(copiedSidecar.args[1], join(officialHome, ".local/bin/demo-mcp-bin"));
      assert.equal(copiedSidecar.env.HELPER_BIN, join(officialHome, ".local/bin/demo-mcp-bin"));
      assert.equal(copiedSidecar.env.UNCHANGED, "~/nonexistent-stays-tilde.json");
      assert.deepEqual(preCfg.sidecars["daily-brief"], { enabled: false });
      const preMcpPath = join(previewHome, ".gemini/config/mcp_config.json");
      const preMcp = JSON.parse(readFileSync(preMcpPath, "utf8"));
      if (process.platform !== "win32") {
        assert.equal(statSync(preMcpPath).mode & 0o777, 0o600, "mcp_config.json must be 0600 on POSIX");
      }
      assert.equal(preMcp.mcpServers["shared-mcp"].command, "preview-cmd");
      assert.equal(preMcp.mcpServers["official-mcp"].command, join(officialHome, ".local/bin/demo-mcp-bin"));
      assert.equal(preMcp.mcpServers["official-mcp"].args[1], "~/nonexistent-stays-tilde.json");

      // Idempotency check
      const secondPlan = adapter.getOfficialSyncPlan({ officialHome, previewHome });
      assert.equal(secondPlan.totalPending, 0);
      const secondRes = adapter.syncOfficialToPreview({ officialHome, previewHome, dryRun: false });
      assert.equal(secondRes.totalSynced, 0);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("Python sync_official_config.py achieves 100% parity (plugin_bin, sidecars disabled, backfill, ~/ relocation, zero keychain/plugin_data)", () => {
    const tmp = mkdtempSync(join(tmpdir(), "agy-sync-py-"));
    try {
      const { officialHome, previewHome } = seedMockHomes(tmp);
      const pyBin = resolvePythonBin();
      const dryOut = execFileSync(
        pyBin,
        [PY_SYNC_SCRIPT, "--official-home", officialHome, "--preview-home", previewHome, "--dry-run", "--json"],
        { encoding: "utf8" }
      );
      const dryJson = JSON.parse(dryOut);
      assert.equal(dryJson.supported, true);
      assert.equal(dryJson.total_pending, 10);
      assert.deepEqual(dryJson.planned.plugins, ["my-ext"]);
      assert.deepEqual(dryJson.planned.plugin_bins, ["my-ext"]);
      assert.deepEqual(dryJson.planned.builtin_plugin_enables, ["builtin-swarm"]);
      assert.deepEqual(dryJson.planned.skill_backfills, ["partial-skill"]);
      assert.deepEqual(dryJson.planned.mcp_servers, ["official-mcp"]);
      assert.deepEqual(dryJson.planned.sidecars, ["daily-brief"]);

      const runOut = execFileSync(
        pyBin,
        [PY_SYNC_SCRIPT, "--official-home", officialHome, "--preview-home", previewHome, "--json"],
        { encoding: "utf8" }
      );
      const runJson = JSON.parse(runOut);
      assert.equal(runJson.ok, true);
      assert.equal(runJson.total_synced, 10);
      assert.ok(existsSync(join(previewHome, ".gemini/config/plugins/my-ext/scripts/run.sh")));
      assert.ok(existsSync(join(previewHome, ".gemini/antigravitycommunitypreview/plugin_bin/my-ext/my-ext-cli")));
      assert.ok(existsSync(join(previewHome, ".gemini/config/skills/partial-skill/scripts/helper.py")));
      assert.ok(existsSync(join(previewHome, ".gemini/config/sidecars/daily-brief/helper.py")));
      assert.equal(existsSync(join(previewHome, ".gemini/config/sidecars/daily-brief/runtime.json")), false);
      const copiedSc = JSON.parse(readFileSync(join(previewHome, ".gemini/config/sidecars/daily-brief/sidecar.json"), "utf8"));
      assert.equal(copiedSc.args[1], join(officialHome, ".local/bin/demo-mcp-bin"));
      assert.equal(copiedSc.env.HELPER_BIN, join(officialHome, ".local/bin/demo-mcp-bin"));
      const preCfg = JSON.parse(readFileSync(join(previewHome, ".gemini/config/config.json"), "utf8"));
      assert.deepEqual(preCfg.sidecars["daily-brief"], { enabled: false });
      assert.equal(
        readFileSync(join(previewHome, ".gemini/config/skills/partial-skill/SKILL.md"), "utf8"),
        "# Customized Preview SKILL.md\n"
      );
      const preMcp = JSON.parse(readFileSync(join(previewHome, ".gemini/config/mcp_config.json"), "utf8"));
      assert.equal(preMcp.mcpServers["official-mcp"].command, join(officialHome, ".local/bin/demo-mcp-bin"));
      assert.equal(existsSync(join(previewHome, ".gemini/config/plugins/my-ext/runtime.json")), false);
      assert.equal(existsSync(join(previewHome, ".gemini/antigravitycommunitypreview/plugin_data/my-ext/secret.db")), false);
      assert.equal(existsSync(join(previewHome, "Library/Keychains/login.keychain-db")), false);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("Renderer v1.4.1 fallback skips disabled rules, migrates MCP/Rules/Skills, and emits safe AI prompt for plugins", async () => {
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
          return { ok: true, data: { filename: "team.md", content: "# Team", enabled: true } };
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
      [
        { ruleId: "global-rule:team.md", name: "team.md", scope: "global", enabled: true, path: "/Users/<user>/.gemini/config/rules/team.md" },
        { ruleId: "global-rule:legacy.md", name: "legacy.md.disabled", scope: "global", enabled: false, path: "/Users/<user>/.gemini/config/rules/legacy.md.disabled" }
      ],
      [
        { dirName: "gemini-pulse", scope: "sandbox" },
        { dirName: "custom-plugin", scope: "global" }
      ],
      [
        { dirName: "demo-skill", scope: "global", enabled: true, path: "/Users/<user>/.gemini/config/skills/demo-skill" },
        { dirName: "claude-only", scope: "global", enabled: true, path: "/Users/<user>/.claude/skills/claude-only" }
      ],
      { scannedPaths: ["~/Library/Application Support/Antigravity Community Preview/Home/.gemini/config"] }
    );

    assert.equal(officialSync.isMacSandbox, true);
    assert.equal(officialSync.nativeApi, false);
    assert.deepEqual(officialSync.pending.mcpServers, ["off-mcp"]);
    assert.deepEqual(officialSync.pending.rules, ["team.md"]); // strictly skips legacy.md.disabled!
    assert.deepEqual(officialSync.pending.plugins, ["custom-plugin"]);
    assert.deepEqual(officialSync.pending.skills, ["demo-skill"]); // excludes ~/.claude/skills

    assert.equal(officialSync.pending.sidecars.length, 0);
    const bannerHtml = ctx.renderOfficialSyncOverviewNoticeHtml({ officialSync });
    assert.match(bannerHtml, /1 个插件/);
    assert.match(bannerHtml, /一键无损同步/);

    // Also verify native backend payload reporting sidecars renders automation badge + disabled safety note
    const nativeWithSidecars = ctx.computeOfficialSyncModel(
      { officialSync: { supported: true, isMacSandbox: true, totalPending: 2, pending: { plugins: ["p1"], sidecars: ["daily-brief"] } } },
      [], [], [], [], {}
    );
    const scBanner = ctx.renderOfficialSyncOverviewNoticeHtml({ officialSync: nativeWithSidecars });
    const scCard = ctx.renderOfficialSyncCardHtml({ officialSync: nativeWithSidecars }, "controls");
    assert.match(scBanner, /1 个自动化/);
    assert.match(scCard, /自动化任务 ×1/);
    assert.match(scCard, /默认保持禁用/);

    await ctx.executeOfficialSyncToPreview({ officialSync, workspacePath: "" });
    assert.ok(fetchCalls.some((c) => c.url === "/api/control-center/mcp/upsert" && c.opts.body.scope === "sandbox"));
    assert.ok(fetchCalls.some((c) => c.url === "/api/control-center/rule/upsert" && c.opts.body.filename === "team.md"));
    assert.equal(fetchCalls.some((c) => c.url === "/api/control-center/rule/upsert" && String(c.opts.body.filename).includes("disabled")), false);
    assert.ok(fetchCalls.some((c) => c.url === "/api/control-center/skill/upsert" && c.opts.body.scope === "sandbox"));
    assert.match(ccState.officialSync.summary, /1 个 MCP、1 条 Rules、1 个 Skills/);
    assert.match(ccState.officialSync.summary, /custom-plugin/);
    assert.match(ccState.officialSync.fallbackPrompt, /pwd\.getpwuid/);
  });

  it("Renderer v1.4.1 fallback avoids HTTP freeze on >15 bulk skills and hands them cleanly to lossless directory sync", async () => {
    const src = readFileSync(RENDERER_TEMPLATE_PATH, "utf8");
    const fns = [
      "function escHtml(",
      "function isMacHostPlatform(",
      "function readOfficialSyncDismissSig(",
      "function writeOfficialSyncDismissSig(",
      "function computeOfficialSyncModel(",
      "function buildOfficialSyncAiPrompt(",
      "function buildOfficialSyncCliCmd(",
      "async function executeOfficialSyncToPreview("
    ].map((sig) => extractFunctionSource(src, sig));

    const fetchCalls = [];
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
      showControlCenterToast: () => {},
      ccFetchJson: async (url, opts) => {
        fetchCalls.push({ url, opts });
        if (url === "/api/control-center/sync-official/apply") return { ok: false, status: 404 };
        if (url === "/api/control-center/mcp/detail") return { ok: true, data: { rawConfig: { command: "uvx" } } };
        if (url === "/api/control-center/mcp/upsert") return { ok: true, data: { ok: true } };
        return { ok: false, status: 404 };
      }
    });
    vm.runInContext(fns.join("\n\n"), ctx);

    const bulkSkills = Array.from({ length: 25 }, (_, i) => ({
      dirName: `skill-${i + 1}`,
      scope: "global",
      enabled: true,
      path: `/Users/<user>/.gemini/config/skills/skill-${i + 1}`
    }));

    const officialSync = ctx.computeOfficialSyncModel(
      {},
      [{ name: "bulk-mcp", scope: "global", configPath: "/Users/<user>/.gemini/config/mcp_config.json" }],
      [],
      [{ dirName: "gemini-pulse", scope: "sandbox" }],
      bulkSkills,
      { scannedPaths: ["~/Library/Application Support/Antigravity Community Preview/Home/.gemini/config"] }
    );

    await ctx.executeOfficialSyncToPreview({ officialSync, workspacePath: "" });
    assert.ok(fetchCalls.some((c) => c.url === "/api/control-center/mcp/upsert"), "MCP should still migrate immediately");
    assert.equal(fetchCalls.some((c) => c.url === "/api/control-center/skill/upsert"), false, "Bulk >15 skills must NOT spam sequential skill/upsert");
    assert.match(ccState.officialSync.summary, /25 个 Skills/);
    assert.match(ccState.officialSync.fallbackPrompt, /25 个多文件 Skills/);
  });

  it("Windows host strictly hides all macOS sandbox sync banners and cards", () => {
    const src = readFileSync(RENDERER_TEMPLATE_PATH, "utf8");
    const fns = [
      "function escHtml(",
      "function isMacHostPlatform(",
      "function readOfficialSyncDismissSig(",
      "function writeOfficialSyncDismissSig(",
      "function computeOfficialSyncModel(",
      "function renderOfficialSyncOverviewNoticeHtml(",
      "function renderOfficialSyncCardHtml("
    ].map((sig) => extractFunctionSource(src, sig));

    const ctx = vm.createContext({
      window: { __agyUpdateState: { platform: "win32" } },
      navigator: { platform: "Win32" },
      localStorage: { getItem: () => "", setItem: () => {} },
      ccState: { officialSync: {} },
      OFFICIAL_SYNC_DISMISS_KEY: "agy-official-sync-dismissed:v1"
    });
    vm.runInContext(fns.join("\n\n"), ctx);

    const officialSync = ctx.computeOfficialSyncModel(
      { officialSync: { supported: true, isMacSandbox: true, totalPending: 5, pending: { plugins: ["p1"] } } },
      [],
      [],
      [{ dirName: "p1", scope: "global" }],
      [],
      {}
    );
    assert.equal(officialSync.supported, false);
    assert.equal(officialSync.isMacSandbox, false);
    assert.equal(ctx.renderOfficialSyncOverviewNoticeHtml({ officialSync }), "");
    assert.equal(ctx.renderOfficialSyncCardHtml({ officialSync }, "controls"), "");
    assert.equal(ctx.renderOfficialSyncCardHtml({ officialSync }, "toolbox"), "");
  });

  it("Control Center version badge check-kit-update triggers immediate /check and opens update popover", async () => {
    const src = readFileSync(RENDERER_TEMPLATE_PATH, "utf8");
    const actionSrc = extractFunctionSource(src, "async function handleControlCenterAction(");

    const apiCalls = [];
    const toasts = [];
    let pillSynced = false;
    let popoverAnchor = null;
    const removedKeys = [];

    const ctx = vm.createContext({
      window: { __agyUpdateState: null },
      AGY_KIT_META: { version: "1.6.0" },
      UPDATE_DISMISS_STORE: "agy-kit-update-dismissed:v1",
      localStorage: { removeItem: (k) => removedKeys.push(k) },
      ccState: { isOpen: true },
      getControlCenterViewModel: () => ({ workspacePath: "" }),
      showControlCenterToast: (m) => toasts.push(m),
      syncSidebarUpdatePill: () => { pillSynced = true; },
      openUpdatePopover: (el) => { popoverAnchor = el; },
      callUpdaterApi: async (ep, method) => {
        apiCalls.push({ ep, method });
        return { available: true, currentVersion: "1.5.0", latestVersion: "1.6.0", canHotApply: true };
      }
    });
    vm.runInContext(actionSrc, ctx);

    const fakeBtn = { dataset: { ccAct: "check-kit-update" } };
    await ctx.handleControlCenterAction(fakeBtn, {});

    assert.deepEqual(apiCalls, [{ ep: "/check", method: "POST" }]);
    assert.equal(pillSynced, true);
    assert.equal(popoverAnchor, fakeBtn);
    assert.deepEqual(removedKeys, ["agy-kit-update-dismissed:v1"]);
    assert.ok(toasts.some((t) => t.includes("1.6.0")));
  });

  it("v1.6.0 bundles auto-sync hooks, quiet-luxury comet-trail Pulse + Control Center UI, and Gemini Helium tones", () => {
    const distJs = readFileSync(RENDERER_DIST_PATH, "utf8");
    const distCss = readFileSync(THEME_DIST_CSS_PATH, "utf8");
    const pulseUiHtml = readFileSync(resolve(REPO_ROOT, "plugins/gemini-pulse/sidecars/pulse/ui.html"), "utf8");
    const serverMjs = readFileSync(resolve(REPO_ROOT, "plugins/gemini-pulse/sidecars/pulse/server.mjs"), "utf8");
    const installPy = readFileSync(resolve(REPO_ROOT, "install.py"), "utf8");

    for (const marker of [
      "agy-cc-ring-grad",
      "agy-cc-bar-skeleton",
      "maybeAutoSyncOfficialToPreview",
      "#agy-pulse-drawer::before",
      "helium",
      "自动化任务 ×"
    ]) {
      assert.ok(distJs.includes(marker), `dist/renderer.js missing v1.6.0 marker: ${marker}`);
    }
    assert.equal(distJs.includes("agy-cc-comet-sweep"), false, "v1.6.0 quiet luxury removes noisy rainbow sweep on ticker");
    assert.ok(pulseUiHtml.includes(".meter-fill::after"), "Pulse ui.html missing glowing pinpoint trail tip");
    assert.ok(pulseUiHtml.includes(".topbar::after"), "Pulse ui.html missing fading comet topbar hairline");
    assert.ok(serverMjs.includes("runStartupOfficialAutoSync"), "server.mjs missing startup auto-sync");
    assert.ok(installPy.includes("--no-sync-official"), "install.py should auto-sync by default with --no-sync-official opt-out");
    assert.ok(distCss.includes('[data-agy-model-tone="helium"]'), "dist/theme.css missing helium model tone");
    const strippedCss = distCss.replace(/\/\*[\s\S]*?\*\//g, "");
    assert.equal(strippedCss.includes(":has("), false, "120Hz CSS must never introduce :has(");
  });

  it("v1.6.1 translates effort levels, model inline effort labels, and welcome hero cleanly with zero dict duplicates", () => {
    const dict = JSON.parse(readFileSync(resolve(REPO_ROOT, "theme/localization_dict.json"), "utf8"));
    const keys = dict.map((p) => p[0].trim());
    assert.equal(new Set(keys).size, keys.length, "localization_dict.json must have zero duplicate keys");
    const dictMap = new Map(dict);
    for (const [en, zh] of [["Low", "低"], ["Medium", "中"], ["High", "高"], ["Extra High", "极高"], ["Minimal", "极低"], ["Max", "最大"], ["Off", "关闭"]]) {
      assert.equal(dictMap.get(en), zh, `Expected ${en} -> ${zh}`);
    }

    const src = readFileSync(RENDERER_TEMPLATE_PATH, "utf8");
    const regexBlockStart = src.indexOf("const REGEX_RULES = [");
    const regexBlockEnd = src.indexOf("const RAW_PHRASES =", regexBlockStart);
    const translateSrc = extractFunctionSource(src, "function escapeRegex(") + "\n" + extractFunctionSource(src, "function translateText(");
    const effortSpecsStart = src.indexOf("const EFFORT_SPECS = [");
    const effortSpecsEnd = src.indexOf("const MODEL_NAME_STRICT_RX =", effortSpecsStart);
    const effortHelpers = [
      src.slice(effortSpecsStart, effortSpecsEnd),
      extractFunctionSource(src, "function parseEffortSpec("),
      extractFunctionSource(src, "function extractInlineEffortSpec("),
      extractFunctionSource(src, "function stripEffortAndBadges(")
    ].join("\n\n");

    const ctx = vm.createContext({ AGY_PHRASES: dict });
    vm.runInContext(src.slice(regexBlockStart, regexBlockEnd) + "\nconst RAW_PHRASES = AGY_PHRASES;\n" +
      src.slice(src.indexOf("const exactMap = new Map();"), src.indexOf("const translateCache = new Map();")) +
      "\nconst translateCache = new Map();\n" +
      translateSrc + "\n" + effortHelpers, ctx);

    assert.equal(ctx.translateText("Low"), "低");
    assert.equal(ctx.translateText("Medium"), "中");
    assert.equal(ctx.translateText("High"), "高");
    assert.equal(ctx.translateText("Extra High"), "极高");
    assert.equal(ctx.translateText("Gemini Neon Medium"), "Gemini Neon 中");
    assert.equal(ctx.translateText("Gemini Neon Medium New"), "Gemini Neon 中 新");
    assert.equal(ctx.translateText("Orchestrator Gemini Neon High"), "调度模型 Gemini Neon 高");
    assert.equal(ctx.translateText("Orchestrator (Neon)"), "调度模型 (Neon)");
    assert.equal(ctx.translateText("Claude Opus 5.5 Medium"), "Claude Opus 5.5 中");
    assert.equal(ctx.translateText("Gemini Helium Extra High"), "Gemini Helium 极高");
    assert.equal(ctx.translateText("Good to see you, Alice. What's next?"), "很高兴见到你，Alice。接下来想做什么？");
    assert.equal(ctx.translateText("Build me a web app"), "帮我做一个 Web 应用");
    assert.equal(ctx.translateText("Local Checkout"), "本地检出");
    assert.equal(ctx.translateText("Extended Thinking"), "扩展思考");
    assert.equal(ctx.translateText("Copy link"), "复制链接");
    assert.equal(ctx.translateText("copy link"), "复制链接");

    assert.equal(ctx.parseEffortSpec("Extra High").label, "极高");
    assert.equal(ctx.parseEffortSpec("Extra High").short, "极高");
    assert.equal(ctx.parseEffortSpec("Low").label, "低");
    assert.equal(ctx.parseEffortSpec("Medium").short, "中");
    assert.equal(ctx.extractInlineEffortSpec("Gemini Helium 极高").rank, 5);
    assert.equal(ctx.stripEffortAndBadges("Gemini Helium 极高 新"), "gemini helium");

    const distCss = readFileSync(resolve(REPO_ROOT, "theme/dist/theme.css"), "utf8");
    assert.ok(distCss.includes('data-wp-tone="dark"'), "dist/theme.css missing polarity-aware wallpaper veil");
    assert.ok(distCss.includes("--agy-wp-cross-alpha"), "dist/theme.css missing cross-polarity veil alpha variable");
  });

  it("v1.6.2 enables living aurora ribbons, seamless full-app glass, and faster update checks", () => {
    const tpl = readFileSync(RENDERER_TEMPLATE_PATH, "utf8");
    const injector = readFileSync(resolve(REPO_ROOT, "injector/custom-theme-main.js"), "utf8");
    const distCss = readFileSync(resolve(REPO_ROOT, "theme/dist/theme.css"), "utf8");
    assert.ok(tpl.includes("ambientState.ribbons"), "ambient living aurora ribbons missing");
    assert.ok(tpl.includes("triggerSoftUpdateCheck") || tpl.includes("maybeTriggerAutoUpdateCheck"), "renderer auto update check hook missing");
    assert.ok(injector.includes("2 * 60 * 1000") || injector.includes("5 * 60 * 1000"), "injector UPDATE_CHECK_TTL_MS should be <= 5 minutes");
    assert.ok(distCss.includes('[data-testid*="header"]'), "seamless header glass rule missing");
    assert.ok(distCss.includes('div[data-testid="conversation-row-sidebar"][data-selected="true"]'), "seamless sidebar glass row rule missing");
    const strippedCss = distCss.replace(/\/\*[\s\S]*?\*\//g, "");
    assert.equal(strippedCss.includes(":has("), false, "120Hz CSS must never introduce :has(");
  });

  it("v1.6.3 delivers comet-trail update UI, idle auto-apply hot-update, and ETag soft-check", () => {
    const tpl = readFileSync(RENDERER_TEMPLATE_PATH, "utf8");
    const injector = readFileSync(resolve(REPO_ROOT, "injector/custom-theme-main.js"), "utf8");
    assert.ok(tpl.includes("agy-upd-ver-chip"), "quiet-luxury update card version chip missing");
    assert.ok(tpl.includes("agyUpdAutoSwitch"), "auto hot-update toggle switch missing");
    assert.ok(tpl.includes("startAutoUpdateWatcher"), "periodic + focus update watcher missing");
    assert.ok(tpl.includes("maybeAutoApplyHotUpdate"), "idle auto-apply hot-update missing");
    assert.ok(tpl.includes("/check?soft=1"), "ETag-friendly soft check call missing");
    assert.ok(injector.includes("2 * 60 * 1000"), "injector UPDATE_CHECK_TTL_MS should be 2 minutes");
    assert.ok(injector.includes("url.searchParams.get('soft') === '1'"), "injector /check?soft=1 ETag reuse missing");
    assert.ok(tpl.includes("cubic-bezier(0.34, 1.38, 0.50, 1)"), "liquid-spring switch easing missing");
    assert.ok(tpl.includes(".agy-cc-switch:active::after"), "liquid press-stretch missing on .agy-cc-switch");
    assert.ok(tpl.includes(".agy-wuhun-switch:active::after"), "liquid press-stretch missing on .agy-wuhun-switch");
    assert.ok((tpl.match(/actEl\.dataset\.busy = '1'/g) || []).length >= 6, "all 6 Control Center toggles must use optimistic transition lock");
  });

  it("v1.6.4 anchors sprint rail and Hakimi onto the outer composer dock top edge", () => {
    const tpl = readFileSync(RENDERER_TEMPLATE_PATH, "utf8");
    assert.ok(tpl.includes("function getComposerOuterAnchorEl("), "outer composer anchor helper missing");
    assert.ok(tpl.includes("const outerAnchor = getComposerOuterAnchorEl(composer) || composer;"), "layoutMuseStageNow must anchor to outer composer wrapper");
    assert.ok(tpl.includes("height: 1.5px;") && tpl.includes("width: 108px;"), "quiet-luxury comet rail refinement missing");
  });
});
