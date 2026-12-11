import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const SELF_DIR = dirname(fileURLToPath(import.meta.url));
const PULSE_DIR = dirname(SELF_DIR);
const SERVER_PATH = join(PULSE_DIR, "server.mjs");

function encodeVarint(value) {
  let n = BigInt(value);
  const bytes = [];
  do {
    let b = Number(n & 0x7fn);
    n >>= 7n;
    if (n > 0n) b |= 0x80;
    bytes.push(b);
  } while (n > 0n);
  return Buffer.from(bytes);
}

function encodeVarintField(fieldNum, value) {
  return Buffer.concat([encodeVarint((fieldNum << 3) | 0), encodeVarint(value)]);
}

function encodeBytesField(fieldNum, buf) {
  return Buffer.concat([encodeVarint((fieldNum << 3) | 2), encodeVarint(buf.length), buf]);
}

function makeStepMetadataBlob({ modelId = 1532, freshIn = 2000, cacheRead = 18000, thinking = 400, completion = 200, tsSec = 1796100000 }) {
  const usage = Buffer.concat([
    encodeVarintField(1, modelId),
    encodeVarintField(2, freshIn),
    encodeVarintField(3, thinking + completion),
    encodeVarintField(5, cacheRead),
    encodeVarintField(9, thinking),
    encodeVarintField(10, completion)
  ]);
  const ts = encodeVarintField(1, tsSec);
  return Buffer.concat([encodeBytesField(1, ts), encodeBytesField(9, usage)]);
}

function requestJson(port, path, { method = "GET", token = "", body = null, origin = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body !== null ? JSON.stringify(body) : null;
    const headers = {
      Host: `127.0.0.1:${port}`,
      Origin: origin || `http://127.0.0.1:${port}`
    };
    if (token) headers["X-Gemini-Pulse-Token"] = token;
    if (payload !== null) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(payload);
    }
    const req = http.request({ hostname: "127.0.0.1", port, path, method, headers }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const raw = Buffer.concat(chunks).toString("utf8");
        try {
          resolve({ status: res.statusCode, data: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode, raw });
        }
      });
    });
    req.on("error", reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

describe("Token Control Center E2E (Sandboxed Sidecar HTTP)", () => {
  let rootTmp;
  let fakeHome;
  let fakeAgy;
  let fakeWorkspace;
  let fakeDataDir;
  let serverProc;
  let port = 0;
  let token = "";

  before(async () => {
    rootTmp = mkdtempSync(join(tmpdir(), "agy-cc-e2e-"));
    fakeHome = join(rootTmp, "home");
    fakeAgy = join(fakeHome, ".gemini", "antigravity");
    const fakeConfig = join(fakeHome, ".gemini", "config");
    fakeWorkspace = join(rootTmp, "workspace");
    fakeDataDir = join(rootTmp, "sidecar-data");

    mkdirSync(join(fakeAgy, "conversations"), { recursive: true });
    mkdirSync(join(fakeAgy, "brain", "conv-e2e", ".system_generated", "logs"), { recursive: true });
    mkdirSync(join(fakeAgy, "mcp", "heavy-mcp"), { recursive: true });
    mkdirSync(join(fakeConfig, "plugins", "demo-plugin", "rules"), { recursive: true });
    mkdirSync(join(fakeConfig, "skills", "demo-skill"), { recursive: true });
    mkdirSync(join(fakeWorkspace, ".agents", "rules"), { recursive: true });
    mkdirSync(fakeDataDir, { recursive: true });

    // Seed MCP config with eager: true and custom env keys to test lossless edits
    writeFileSync(
      join(fakeConfig, "mcp_config.json"),
      JSON.stringify(
        {
          mcpServers: {
            "heavy-mcp": {
              command: "node",
              args: ["server.js"],
              env: { CUSTOM_KEEP: "preserve-me" },
              eager: true
            }
          }
        },
        null,
        2
      ),
      "utf8"
    );

    // Seed 3 cached tool schemas (~2400+ tokens total)
    for (const toolName of ["tool_alpha", "tool_beta", "tool_gamma"]) {
      writeFileSync(
        join(fakeAgy, "mcp", "heavy-mcp", `${toolName}.json`),
        JSON.stringify({ name: toolName, description: "x".repeat(3200), inputSchema: { type: "object" } }),
        "utf8"
      );
    }

    // Seed config.json with useAiCredits: true and plugin state
    writeFileSync(
      join(fakeConfig, "config.json"),
      JSON.stringify(
        {
          plugins: { "demo-plugin": { enabled: true } },
          userSettings: { useAiCredits: true, themeMode: "dark" }
        },
        null,
        2
      ),
      "utf8"
    );

    // Seed plugin with hooks + rules
    writeFileSync(join(fakeConfig, "plugins", "demo-plugin", "plugin.json"), JSON.stringify({ name: "demo-plugin" }), "utf8");
    writeFileSync(
      join(fakeConfig, "plugins", "demo-plugin", "hooks.json"),
      JSON.stringify({ PreToolUse: [{ command: "echo ok" }], Stop: [{ command: "echo bye" }] }),
      "utf8"
    );
    writeFileSync(join(fakeConfig, "plugins", "demo-plugin", "rules", "AGENTS.md"), "# Demo Plugin Rule\nKeep concise.\n", "utf8");
    writeFileSync(join(fakeConfig, "skills", "demo-skill", "SKILL.md"), "---\nname: demo-skill\n---\n# Demo Skill\n", "utf8");

    // Seed workspace rule with an @[label](path) inline bomb (>1500 tokens)
    writeFileSync(join(fakeWorkspace, "big-doc.md"), "测试中文长文档内容".repeat(600), "utf8");
    writeFileSync(join(fakeWorkspace, ".agents", "rules", "team.md"), "# Team Rules\n@[BigDoc](../../big-doc.md)\n", "utf8");

    // Seed conversation_summaries.db
    const sumDb = new DatabaseSync(join(fakeAgy, "conversation_summaries.db"));
    sumDb.exec(`
      CREATE TABLE conversation_summaries (
        conversation_id TEXT PRIMARY KEY, title TEXT, preview TEXT, step_count INTEGER,
        last_modified_time TEXT, workspace_uris TEXT, status TEXT, source TEXT,
        nesting_depth INTEGER DEFAULT 0
      );
    `);
    sumDb
      .prepare("INSERT INTO conversation_summaries VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(
        "conv-e2e",
        "E2E 联调测试会话",
        "测试缓存击穿与四色账单",
        4,
        new Date().toISOString(),
        JSON.stringify([`file://${fakeWorkspace}`]),
        "CASCADE_RUN_STATUS_IDLE",
        "CORTEX_TRAJECTORY_SOURCE_CASCADE_CLIENT",
        0
      );
    sumDb.close();

    // Seed real-format conversations/conv-e2e.db (Turn 1 high cache 90%, Turn 2 cache bust 4%!)
    const convDb = new DatabaseSync(join(fakeAgy, "conversations", "conv-e2e.db"));
    convDb.exec(`
      CREATE TABLE trajectory_meta (trajectory_id TEXT PRIMARY KEY, cascade_id TEXT, trajectory_type INTEGER, source INTEGER);
      CREATE TABLE steps (
        idx INTEGER PRIMARY KEY, step_type INTEGER NOT NULL, status INTEGER NOT NULL,
        has_subtrajectory NUMERIC NOT NULL, metadata BLOB, error_details BLOB, step_payload BLOB
      );
      CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB, size INTEGER NOT NULL DEFAULT 0);
    `);
    const ins = convDb.prepare("INSERT INTO steps (idx, step_type, status, has_subtrajectory, metadata) VALUES (?, ?, ?, ?, ?)");
    ins.run(1, 15, 2, 0, makeStepMetadataBlob({ freshIn: 2000, cacheRead: 28000, thinking: 300, completion: 250, tsSec: 1796100010 }));
    ins.run(3, 15, 2, 0, makeStepMetadataBlob({ freshIn: 32000, cacheRead: 1000, thinking: 1800, completion: 120, tsSec: 1796100060 }));
    convDb.close();

    // Seed matching transcript.jsonl
    const trLines = [
      JSON.stringify({ step_index: 0, type: "USER_INPUT", content: "先检查一下架构", created_at: "2026-12-01T05:00:00Z" }),
      JSON.stringify({ step_index: 1, type: "PLANNER_RESPONSE", model: "gemini-4-neon-high", input_tokens: 2000, cache_read_tokens: 28000, output_tokens: 550, created_at: "2026-12-01T05:00:10Z" }),
      JSON.stringify({ step_index: 2, type: "USER_INPUT", content: "好的", created_at: "2026-12-01T05:00:50Z" }),
      JSON.stringify({ step_index: 3, type: "PLANNER_RESPONSE", model: "gemini-4-neon-high", input_tokens: 32000, cache_read_tokens: 1000, output_tokens: 1920, created_at: "2026-12-01T05:01:00Z" })
    ];
    writeFileSync(join(fakeAgy, "brain", "conv-e2e", ".system_generated", "logs", "transcript.jsonl"), trLines.join("\n") + "\n", "utf8");

    // Copy pulse dir to temp so runtime.json doesn't pollute repo
    const pulseCopy = join(rootTmp, "pulse-run");
    mkdirSync(pulseCopy, { recursive: true });
    // Run server directly from PULSE_DIR? No — copy pulse dir cleanly using fs.cpSync!
    const { cpSync } = await import("node:fs");
    cpSync(PULSE_DIR, pulseCopy, {
      recursive: true,
      filter: (src) => !src.endsWith("runtime.json") && !src.endsWith("port.txt") && !src.includes("/tests")
    });

    serverProc = spawn(process.execPath, [join(pulseCopy, "server.mjs")], {
      env: {
        ...process.env,
        HOME: fakeHome,
        USERPROFILE: fakeHome,
        AGY_TEST_ISOLATED_HOME: "1",
        ANTIGRAVITY_APP_DATA_DIR: fakeAgy,
        ANTIGRAVITY_SIDECAR_DATA_DIR: fakeDataDir,
        ANTIGRAVITY_SIDECAR_WEB_PORT: "0",
        ANTIGRAVITY_LS_ADDRESS: "",
        ANTIGRAVITY_CSRF_TOKEN: ""
      },
      stdio: "ignore"
    });

    const rtPath = join(pulseCopy, "runtime.json");
    for (let i = 0; i < 60; i++) {
      if (existsSync(rtPath)) {
        try {
          const rt = JSON.parse(readFileSync(rtPath, "utf8"));
          if (rt.port && rt.token) {
            port = rt.port;
            token = rt.token;
            break;
          }
        } catch {}
      }
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.ok(port > 0 && token.length > 10, "Sandboxed sidecar should publish port & token");
  });

  after(() => {
    if (serverProc && !serverProc.killed) {
      serverProc.kill("SIGTERM");
    }
    if (rootTmp && existsSync(rootTmp)) {
      rmSync(rootTmp, { recursive: true, force: true });
    }
  });

  it("returns full overview with 4-color SQLite breakdown, Chinese grade, and triggered red-light findings", async () => {
    const res = await requestJson(port, `/api/control-center/overview?conv=conv-e2e&workspace=${encodeURIComponent(fakeWorkspace)}`, { token });
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
    assert.equal(res.data.quotaSource, "local_fallback");
    assert.equal(res.data.snapshot.dbReadOnlyVerified, true);
    assert.equal(res.data.snapshot.totals.freshInputTokens, 34000);
    assert.equal(res.data.snapshot.totals.cacheReadTokens, 29000);
    assert.equal(res.data.snapshot.totals.thinkingTokens, 2100);
    assert.equal(res.data.snapshot.totals.outputTokens, 370);
    assert.ok(["优", "良", "警", "危"].includes(res.data.audit.grade));

    const ruleIds = new Set(res.data.audit.findings.map((f) => f.ruleId));
    assert.ok(ruleIds.has("WASTE_CACHE_BUST"), "Should detect cache bust");
    assert.ok(ruleIds.has("WASTE_EAGER_MCP"), "Should detect eager MCP");
    assert.ok(ruleIds.has("WASTE_RULE_INLINE"), "Should detect @[label](path) inline bomb");
    assert.ok(ruleIds.has("WASTE_BG_AUTOMATION"), "Should detect useAiCredits paid fallback risk");
    assert.ok(ruleIds.has("WASTE_OVERTHINK"), "Should detect short prompt overthinking");
    assert.equal(res.data.audit.hakimiAlert.shouldAlert, true);

    // Verify immutable read-only SQLite created zero lock files
    assert.equal(existsSync(join(fakeAgy, "conversations", "conv-e2e.db-wal")), false);
    assert.equal(existsSync(join(fakeAgy, "conversations", "conv-e2e.db-shm")), false);
  });

  it("embeds structured controlCenter & hakimiAlert inside /api/metrics?view=compact", async () => {
    const res = await requestJson(port, "/api/metrics?conv=conv-e2e&view=compact", { token });
    assert.equal(res.status, 200);
    assert.ok(res.data.controlCenter, "metrics should attach controlCenter summary");
    assert.ok(res.data.controlCenter.triggeredCount >= 4);
    assert.equal(typeof res.data.controlCenter.hakimiAlert, "object");
    assert.equal(res.data.controlCenter.hakimiAlert.shouldAlert, true);
    assert.ok(res.data.controlCenter.hakimiAlert.message.length > 0);
  });

  it("losslessly updates MCP eager/enabledTools/disabled with .bak backup and tracks todaySavedTokens", async () => {
    const ctrl = await requestJson(port, `/api/control-center/controls?workspace=${encodeURIComponent(fakeWorkspace)}`, { token });
    assert.equal(ctrl.status, 200);
    assert.equal(ctrl.data.mcpServers.length, 1);
    assert.equal(ctrl.data.mcpServers[0].allTools.length, 3);
    assert.equal(ctrl.data.mcpServers[0].eager, true);
    assert.ok(ctrl.data.platforms.length >= 5);
    assert.ok(ctrl.data.diagnostics && ctrl.data.diagnostics.scannedDirCount > 0, "diagnostics.scannedDirCount should be > 0");
    assert.ok(Array.isArray(ctrl.data.diagnostics.scannedPaths));
    assert.equal(ctrl.data.diagnostics.scannedPaths.length, ctrl.data.diagnostics.scannedDirCount);
    assert.ok(Array.isArray(ctrl.data.diagnostics.parseErrors));
    assert.ok(Array.isArray(ctrl.data.diagnostics.homes));
    assert.ok(Array.isArray(ctrl.data.recentWorkspaces) && ctrl.data.recentWorkspaces.length >= 1, "recentWorkspaces should be returned");

    // 1. Switch eager -> lazy
    const lazyRes = await requestJson(port, "/api/control-center/mcp/eager", {
      method: "POST",
      token,
      body: { scope: "global", serverName: "heavy-mcp", eager: false, workspaceDir: fakeWorkspace }
    });
    assert.equal(lazyRes.status, 200);
    assert.ok(lazyRes.data.savedTokensDelta > 0);
    assert.ok(lazyRes.data.todaySavedTokens > 0);

    // 2. Narrow enabledTools to 1 tool
    const toolsRes = await requestJson(port, "/api/control-center/mcp/tools", {
      method: "POST",
      token,
      body: { scope: "global", serverName: "heavy-mcp", enabledTools: ["tool_alpha"], workspaceDir: fakeWorkspace }
    });
    assert.equal(toolsRes.status, 200);

    // 3. Disable server
    const disRes = await requestJson(port, "/api/control-center/mcp/toggle", {
      method: "POST",
      token,
      body: { scope: "global", serverName: "heavy-mcp", disabled: true, workspaceDir: fakeWorkspace }
    });
    assert.equal(disRes.status, 200);

    // Verify lossless JSON preservation + .bak created
    const mcpPath = join(fakeHome, ".gemini", "config", "mcp_config.json");
    assert.equal(existsSync(`${mcpPath}.bak`), true);
    const saved = JSON.parse(readFileSync(mcpPath, "utf8"));
    assert.equal(saved.mcpServers["heavy-mcp"].env.CUSTOM_KEEP, "preserve-me");
    assert.equal(saved.mcpServers["heavy-mcp"].eager, false);
    assert.deepEqual(saved.mcpServers["heavy-mcp"].enabledTools, ["tool_alpha"]);
    assert.equal(saved.mcpServers["heavy-mcp"].disabled, true);
  });

  it("supports toolbox .antigravityignore merge, credits lock, settings, handoff & terminal truncator", async () => {
    const igPrev = await requestJson(port, "/api/control-center/toolbox/ignore", {
      method: "POST",
      token,
      body: { workspaceDir: fakeWorkspace, previewOnly: true }
    });
    assert.equal(igPrev.status, 200);
    assert.ok(igPrev.data.addedCount > 10);

    const igApply = await requestJson(port, "/api/control-center/toolbox/ignore", {
      method: "POST",
      token,
      body: { workspaceDir: fakeWorkspace, previewOnly: false }
    });
    assert.equal(igApply.status, 200);
    assert.equal(existsSync(join(fakeWorkspace, ".antigravityignore")), true);

    const lockRes = await requestJson(port, "/api/control-center/toolbox/credits-lock", {
      method: "POST",
      token,
      body: { lockPaidCredits: true }
    });
    assert.equal(lockRes.status, 200);
    const cfg = JSON.parse(readFileSync(join(fakeHome, ".gemini", "config", "config.json"), "utf8"));
    assert.equal(cfg.userSettings.useAiCredits, false);
    assert.equal(cfg.userSettings.themeMode, "dark");

    const handoff = await requestJson(port, "/api/control-center/toolbox/handoff", {
      method: "POST",
      token,
      body: { convId: "conv-e2e" }
    });
    assert.equal(handoff.status, 200);
    assert.ok(handoff.data.prompt.includes("交接"));

    const bigLog = Array.from({ length: 120 }, (_, i) => `line-${i + 1}: stack frame detail`).join("\n");
    const trunc = await requestJson(port, "/api/control-center/toolbox/truncate-preview", {
      method: "POST",
      token,
      body: { text: bigLog }
    });
    assert.equal(trunc.status, 200);
    assert.equal(trunc.data.truncated, true);
    assert.equal(trunc.data.keptLines, 80);
  });

  it("parses JSONC mcp_config.json (BOM, comments, trailing commas, 'servers' key) and records malformed JSON in diagnostics.parseErrors", async () => {
    const previewDir = join(fakeHome, ".gemini", "antigravitycommunitypreview");
    const ideDir = join(fakeHome, ".gemini", "antigravity-ide");
    const claudeSkillDir = join(fakeHome, ".claude", "skills", "claude-ext-skill");
    mkdirSync(previewDir, { recursive: true });
    mkdirSync(ideDir, { recursive: true });
    mkdirSync(claudeSkillDir, { recursive: true });

    writeFileSync(
      join(previewDir, "mcp_config.json"),
      `\uFEFF/* JSONC preview MCP config */\n{\n  // Top-level 'servers' key with trailing commas & URL string preserved\n  "servers": {\n    "jsonc-srv": {\n      "url": "https://example.com/mcp",\n      "args": ["--mode", "fast",],\n      "eager": false,\n    },\n  },\n}\n`,
      "utf8"
    );

    // Malformed JSON should be surfaced in diagnostics.parseErrors rather than silently dropped
    writeFileSync(join(ideDir, "mcp_config.json"), '{ "mcpServers": { "broken": ', "utf8");
    writeFileSync(join(claudeSkillDir, "SKILL.md"), "---\nname: claude-ext-skill\n---\n# External Skill\n", "utf8");

    const res = await requestJson(port, `/api/control-center/controls?workspace=${encodeURIComponent(fakeWorkspace)}`, { token });
    assert.equal(res.status, 200);
    assert.ok(res.data.diagnostics.scannedDirCount > 0);

    const jsoncServer = res.data.mcpServers.find((s) => s.name === "jsonc-srv");
    assert.ok(jsoncServer, "Should parse JSONC mcp_config.json with 'servers' top-level key");
    assert.equal(jsoncServer.url, "https://example.com/mcp");
    assert.deepEqual(jsoncServer.args, ["--mode", "fast"]);

    const extSkill = res.data.standaloneSkills.find((sk) => sk.name === "claude-ext-skill");
    assert.ok(extSkill, "Should scan ~/.claude/skills");

    const brokenErr = res.data.diagnostics.parseErrors.find((e) => e.file.includes("antigravity-ide/mcp_config.json"));
    assert.ok(brokenErr, "Should report malformed JSON in diagnostics.parseErrors");
    assert.ok(brokenErr.error.length > 0);
    assert.equal(
      res.data.diagnostics.parseErrors.some((e) => e.file.includes("antigravitycommunitypreview/mcp_config.json")),
      false,
      "Valid JSONC file should not produce parseErrors"
    );
  });

  it("supports non-invasive audit baseline reset (archives historical turns) and clear (restores full history)", async () => {
    // 1. Reset baseline for conv-e2e
    const resetRes = await requestJson(port, "/api/control-center/audit/baseline", {
      method: "POST",
      token,
      body: { action: "reset", convId: "conv-e2e" }
    });
    assert.equal(resetRes.status, 200);
    assert.equal(resetRes.data.ok, true);
    assert.equal(resetRes.data.action, "reset");
    assert.equal(resetRes.data.convId, "conv-e2e");
    assert.ok(resetRes.data.baseline && resetRes.data.baseline.sinceStepIndex >= 3);

    // Partial settings patch must not wipe auditBaselines
    const patchRes = await requestJson(port, "/api/control-center/toolbox/settings", {
      method: "POST",
      token,
      body: { autoEcoThinking: true }
    });
    assert.equal(patchRes.status, 200);
    assert.ok(patchRes.data.settings.auditBaselines["conv-e2e"]);

    // 2. Fetch overview and verify historical turn rules cleared while static/totals preserved
    const ovAfterReset = await requestJson(
      port,
      `/api/control-center/overview?conv=conv-e2e&workspace=${encodeURIComponent(fakeWorkspace)}`,
      { token }
    );
    assert.equal(ovAfterReset.status, 200);
    assert.ok(ovAfterReset.data.auditBaseline, "auditBaseline should be present after reset");
    assert.ok(ovAfterReset.data.archivedTurnsCount >= 2, "archivedTurnsCount should be >= 2");
    assert.equal(ovAfterReset.data.snapshot.totals.freshInputTokens, 34000);

    const resetRuleIds = new Set(ovAfterReset.data.audit.findings.map((f) => f.ruleId));
    assert.equal(resetRuleIds.has("WASTE_CACHE_BUST"), false, "Historical WASTE_CACHE_BUST should be cleared");
    assert.equal(resetRuleIds.has("WASTE_OVERTHINK"), false, "Historical WASTE_OVERTHINK should be cleared");

    // Verify immutable read-only SQLite still created zero lock files
    assert.equal(existsSync(join(fakeAgy, "conversations", "conv-e2e.db-wal")), false);
    assert.equal(existsSync(join(fakeAgy, "conversations", "conv-e2e.db-shm")), false);

    // 3. Clear baseline and verify full history rules are restored
    const clearRes = await requestJson(port, "/api/control-center/audit/baseline", {
      method: "POST",
      token,
      body: { action: "clear", convId: "conv-e2e" }
    });
    assert.equal(clearRes.status, 200);
    assert.equal(clearRes.data.ok, true);
    assert.equal(clearRes.data.action, "clear");
    assert.equal(clearRes.data.baseline, null);

    const ovAfterClear = await requestJson(
      port,
      `/api/control-center/overview?conv=conv-e2e&workspace=${encodeURIComponent(fakeWorkspace)}`,
      { token }
    );
    assert.equal(ovAfterClear.status, 200);
    assert.equal(ovAfterClear.data.auditBaseline, null);
    assert.equal(ovAfterClear.data.archivedTurnsCount, 0);

    const restoredRuleIds = new Set(ovAfterClear.data.audit.findings.map((f) => f.ruleId));
    assert.ok(restoredRuleIds.has("WASTE_CACHE_BUST"), "Historical WASTE_CACHE_BUST should be restored");
    assert.ok(restoredRuleIds.has("WASTE_OVERTHINK"), "Historical WASTE_OVERTHINK should be restored");
  });

  it("supports full CRUD lifecycle for MCP, Rules, Skills, and Plugins with backups and safety guards", async () => {
    // 1. MCP CRUD (create -> detail -> update/rename -> delete)
    const mcpCreate = await requestJson(port, "/api/control-center/mcp/upsert", {
      method: "POST",
      token,
      body: {
        mode: "create",
        scope: "global",
        serverName: "crud-mcp",
        config: { transport: "stdio", command: "npx", args: ["-y", "@example/crud-mcp"], env: { API_KEY: "demo" }, eager: false },
        workspaceDir: fakeWorkspace
      }
    });
    assert.equal(mcpCreate.status, 200);
    assert.equal(mcpCreate.data.ok, true);

    const mcpDetail = await requestJson(port, "/api/control-center/mcp/detail", {
      method: "POST",
      token,
      body: { scope: "global", serverName: "crud-mcp", workspaceDir: fakeWorkspace }
    });
    assert.equal(mcpDetail.status, 200);
    assert.equal(mcpDetail.data.command, "npx");
    assert.deepEqual(mcpDetail.data.args, ["-y", "@example/crud-mcp"]);
    assert.equal(mcpDetail.data.env.API_KEY, "demo");

    const mcpUpdate = await requestJson(port, "/api/control-center/mcp/upsert", {
      method: "POST",
      token,
      body: {
        mode: "update",
        scope: "global",
        serverName: "crud-mcp-v2",
        originalServerName: "crud-mcp",
        configPath: mcpDetail.data.configPath,
        config: { transport: "http", url: "https://example.com/mcp", eager: true },
        workspaceDir: fakeWorkspace
      }
    });
    assert.equal(mcpUpdate.status, 200);
    assert.equal(mcpUpdate.data.serverName, "crud-mcp-v2");

    const mcpDel = await requestJson(port, "/api/control-center/mcp/delete", {
      method: "POST",
      token,
      body: { scope: "global", serverName: "crud-mcp-v2", configPath: mcpDetail.data.configPath, workspaceDir: fakeWorkspace }
    });
    assert.equal(mcpDel.status, 200);
    assert.equal(mcpDel.data.deleted, true);

    // 2. Rule CRUD (create -> detail -> update -> delete + .bak backup)
    const ruleCreate = await requestJson(port, "/api/control-center/rule/upsert", {
      method: "POST",
      token,
      body: { mode: "create", scope: "global", filename: "crud-style", content: "# Style\nKeep code clean.\n", workspaceDir: fakeWorkspace }
    });
    assert.equal(ruleCreate.status, 200);
    assert.equal(ruleCreate.data.filename, "crud-style.md");

    const ruleDetail = await requestJson(port, "/api/control-center/rule/detail", {
      method: "POST",
      token,
      body: { ruleId: "global-rule:crud-style.md", scope: "global", path: ruleCreate.data.path, workspaceDir: fakeWorkspace }
    });
    assert.equal(ruleDetail.status, 200);
    assert.match(ruleDetail.data.content, /Keep code clean/);

    const ruleUpdate = await requestJson(port, "/api/control-center/rule/upsert", {
      method: "POST",
      token,
      body: { mode: "update", scope: "global", filename: "crud-style.md", originalPath: ruleDetail.data.path, content: "# Updated\nZero clutter.\n", workspaceDir: fakeWorkspace }
    });
    assert.equal(ruleUpdate.status, 200);
    assert.equal(existsSync(`${ruleDetail.data.path}.bak`), true);

    const ruleDel = await requestJson(port, "/api/control-center/rule/delete", {
      method: "POST",
      token,
      body: { ruleId: ruleDetail.data.ruleId, scope: "global", path: ruleDetail.data.path, workspaceDir: fakeWorkspace }
    });
    assert.equal(ruleDel.status, 200);
    assert.equal(ruleDel.data.deleted, true);
    assert.equal(existsSync(ruleDetail.data.path), false);

    // 3. Skill CRUD (create -> detail -> update -> safe delete to .skills-trash)
    const skCreate = await requestJson(port, "/api/control-center/skill/upsert", {
      method: "POST",
      token,
      body: { mode: "create", scope: "global", dirName: "crud-skill", name: "CRUD 技能", description: "测试技能", content: "# Guide\nStep 1", workspaceDir: fakeWorkspace }
    });
    assert.equal(skCreate.status, 200);
    assert.equal(skCreate.data.dirName, "crud-skill");

    const skDetail = await requestJson(port, "/api/control-center/skill/detail", {
      method: "POST",
      token,
      body: { id: "global:crud-skill", scope: "global", path: skCreate.data.path, workspaceDir: fakeWorkspace }
    });
    assert.equal(skDetail.status, 200);
    assert.match(skDetail.data.content, /CRUD 技能/);

    const skUpdate = await requestJson(port, "/api/control-center/skill/upsert", {
      method: "POST",
      token,
      body: { mode: "update", scope: "global", dirName: "crud-skill", originalPath: skDetail.data.path, content: "---\nname: CRUD 技能 v2\ndescription: 已更新\n---\n\n# v2\n", workspaceDir: fakeWorkspace }
    });
    assert.equal(skUpdate.status, 200);

    const skDel = await requestJson(port, "/api/control-center/skill/delete", {
      method: "POST",
      token,
      body: { id: "global:crud-skill", scope: "global", path: skDetail.data.path, workspaceDir: fakeWorkspace }
    });
    assert.equal(skDel.status, 200);
    assert.equal(skDel.data.deleted, true);
    assert.match(skDel.data.trashPath, /\.skills-trash/);
    assert.equal(existsSync(skDetail.data.path), false);

    // 4. Plugin CRUD (create -> detail -> update -> safe delete to .plugins-trash + protected core plugin guard)
    const plCreate = await requestJson(port, "/api/control-center/plugin/upsert", {
      method: "POST",
      token,
      body: { mode: "create", scope: "global", dirName: "crud-plugin", displayName: "自定义测试插件", version: "1.0.0", description: "初版", workspaceDir: fakeWorkspace }
    });
    assert.equal(plCreate.status, 200);
    assert.equal(plCreate.data.dirName, "crud-plugin");

    const plDetail = await requestJson(port, "/api/control-center/plugin/detail", {
      method: "POST",
      token,
      body: { id: "crud-plugin", scope: "global", path: plCreate.data.path, workspaceDir: fakeWorkspace }
    });
    assert.equal(plDetail.status, 200);
    assert.equal(plDetail.data.displayName, "自定义测试插件");
    assert.equal(plDetail.data.canDelete, true);

    const plUpdate = await requestJson(port, "/api/control-center/plugin/upsert", {
      method: "POST",
      token,
      body: { mode: "update", scope: "global", dirName: "crud-plugin", originalPath: plDetail.data.path, displayName: "自定义测试插件 v2", version: "1.1.0", description: "已升级", workspaceDir: fakeWorkspace }
    });
    assert.equal(plUpdate.status, 200);
    assert.equal(plUpdate.data.manifest.version, "1.1.0");

    const plDel = await requestJson(port, "/api/control-center/plugin/delete", {
      method: "POST",
      token,
      body: { id: "crud-plugin", scope: "global", path: plDetail.data.path, workspaceDir: fakeWorkspace }
    });
    assert.equal(plDel.status, 200);
    assert.equal(plDel.data.deleted, true);
    assert.match(plDel.data.trashPath, /\.plugins-trash/);
    assert.equal(existsSync(plDetail.data.path), false);

    // Protected path traversal rejection
    const badPathRes = await requestJson(port, "/api/control-center/rule/upsert", {
      method: "POST",
      token,
      body: { mode: "update", scope: "global", filename: "evil.md", originalPath: "/etc/hosts", content: "nope", workspaceDir: fakeWorkspace }
    });
    assert.equal(badPathRes.status, 400);
    assert.equal(badPathRes.data.ok, false);
  });

  it("secures /api/control-center/sync-official/* routes and handles dry-run cleanly", async () => {
    // 401 without token
    const noTok = await requestJson(port, "/api/control-center/sync-official/status", { token: "" });
    assert.equal(noTok.status, 401);

    // 403 foreign origin
    const badOrigin = await requestJson(port, "/api/control-center/sync-official/status", {
      token,
      origin: "https://evil.example"
    });
    assert.equal(badOrigin.status, 403);

    // 200 status with valid token (in isolatedHome mode, supported is false safely)
    const statusRes = await requestJson(port, "/api/control-center/sync-official/status", { token });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.data.ok, true);
    assert.equal(typeof statusRes.data.supported, "boolean");
    assert.equal(typeof statusRes.data.totalPending, "number");

    // 200 dry-run apply does not fail or mutate disk
    const dryRes = await requestJson(port, "/api/control-center/sync-official/apply", {
      method: "POST",
      token,
      body: { dryRun: true }
    });
    assert.equal(dryRes.status, 200);
    assert.equal(dryRes.data.ok, true);
    assert.equal(dryRes.data.dryRun, true);
  });
});
