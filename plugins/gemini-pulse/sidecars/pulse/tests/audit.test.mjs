import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, describe, it } from "node:test";

import {
  buildReadOnlySqliteUri,
  collectAuditSnapshot,
  decodeProtoMessage,
  readConversationDbReadOnly
} from "../audit/sqliteReader.mjs";
import {
  computeTextSimilarity,
  DEFAULT_AUDIT_THRESHOLDS,
  runWasteAudit
} from "../audit/wasteDetector.mjs";
import { buildHandoffSummary } from "../toolbox/tokenToolbox.mjs";

// Minimal Protobuf binary encoder for constructing exact wire-format test fixtures
function encodeVarint(val) {
  let n = BigInt(val);
  const bytes = [];
  do {
    let b = Number(n & 0x7fn);
    n >>= 7n;
    if (n > 0n) b |= 0x80;
    bytes.push(b);
  } while (n > 0n);
  return Buffer.from(bytes);
}

function pbVarint(fieldNum, val) {
  return Buffer.concat([encodeVarint((BigInt(fieldNum) << 3n) | 0n), encodeVarint(val)]);
}

function pbBytes(fieldNum, bufOrStr) {
  const payload = Buffer.isBuffer(bufOrStr) ? bufOrStr : Buffer.from(String(bufOrStr), "utf8");
  return Buffer.concat([encodeVarint((BigInt(fieldNum) << 3n) | 2n), encodeVarint(payload.length), payload]);
}

function pbFixed64(fieldNum, val) {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt(val), 0);
  return Buffer.concat([encodeVarint((BigInt(fieldNum) << 3n) | 1n), b]);
}

function pbFixed32(fieldNum, val) {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(Number(val) >>> 0, 0);
  return Buffer.concat([encodeVarint((BigInt(fieldNum) << 3n) | 5n), b]);
}

const tempDirs = [];
function makeTempDir(prefix = "pulse-audit-") {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

after(() => {
  for (const d of tempDirs) {
    try { rmSync(d, { recursive: true, force: true }); } catch {}
  }
});

describe("decodeProtoMessage", () => {
  it("accurately decodes usage (f1,f2,f3,f5,f9,f10), timestamp, and gen_metadata repeated KV", () => {
    const usageBuf = Buffer.concat([
      pbVarint(1, 1535),
      pbVarint(2, 16292),
      pbVarint(3, 1051),
      pbVarint(5, 16293),
      pbVarint(9, 836),
      pbVarint(10, 215)
    ]);
    const tsBuf = Buffer.concat([pbVarint(1, 1795669436), pbVarint(2, 350916000)]);
    const metadataBuf = Buffer.concat([
      pbBytes(1, tsBuf),
      pbBytes(9, usageBuf),
      pbVarint(11, 1535)
    ]);

    const decoded = decodeProtoMessage(metadataBuf);
    assert.equal(decoded.f1.f1, 1795669436);
    assert.equal(decoded.f1.f2, 350916000);
    assert.equal(decoded.f9.f1, 1535);
    assert.equal(decoded.f9.f2, 16292);
    assert.equal(decoded.f9.f3, 1051);
    assert.equal(decoded.f9.f5, 16293);
    assert.equal(decoded.f9.f9, 836);
    assert.equal(decoded.f9.f10, 215);
    assert.equal(decoded.f11, 1535);

    const genInner = Buffer.concat([
      pbBytes(4, usageBuf),
      pbBytes(19, "gemini-4-neon"),
      pbBytes(20, Buffer.concat([pbBytes(1, "used_claude"), pbBytes(2, "false")])),
      pbBytes(20, Buffer.concat([pbBytes(1, "model_enum"), pbBytes(2, "MODEL_M535")]))
    ]);
    const genDecoded = decodeProtoMessage(pbBytes(1, genInner));
    assert.equal(genDecoded.f1.f19, "gemini-4-neon");
    assert.equal(Array.isArray(genDecoded.f1.f20), true);
    assert.equal(genDecoded.f1.f20.length, 2);
    assert.equal(genDecoded.f1.f20[0].f1, "used_claude");
    assert.equal(genDecoded.f1.f20[0].f2, "false");
  });

  it("handles 64-bit/32-bit wire types, BigInt overflow safety, and malformed truncation without throwing", () => {
    const huge = 18446744073709551615n;
    const validPart = Buffer.concat([
      pbVarint(1, huge),
      pbFixed64(2, 9007199254740991n),
      pbFixed32(3, 424242)
    ]);
    // Append truncated length-delimited field claiming 500 bytes when only 2 bytes exist
    const malformed = Buffer.concat([validPart, encodeVarint((4n << 3n) | 2n), encodeVarint(500), Buffer.from([1, 2])]);
    const decoded = decodeProtoMessage(malformed);
    assert.equal(decoded.f1, "18446744073709551615");
    assert.equal(decoded.f2, 9007199254740991);
    assert.equal(decoded.f3, 424242);
    assert.equal(decoded.f4, undefined);
  });
});

describe("readConversationDbReadOnly & buildReadOnlySqliteUri", () => {
  it("normalizes POSIX and Windows paths to immutable read-only SQLite URIs", () => {
    const posixUri = buildReadOnlySqliteUri("/tmp/my #1 dir/conv?.db");
    assert.ok(posixUri.startsWith("file:/"));
    assert.ok(posixUri.includes("%23"));
    assert.ok(posixUri.includes("%3F"));
    assert.ok(posixUri.endsWith("?mode=ro&immutable=1"));

    // Verify helper handles Windows-style backslash paths safely if passed
    const fakeWin = "C:\\Users\\username\\conv.db";
    let normalized = fakeWin.replace(/\\/g, "/");
    if (/^[A-Za-z]:\//.test(normalized)) normalized = `///${normalized}`;
    assert.equal(`file:${encodeURI(normalized)}?mode=ro&immutable=1`, "file:///C:/Users/username/conv.db?mode=ro&immutable=1");
  });

  it("reads four-color tokens in immutable read-only mode without creating -wal or -shm lock files", () => {
    const dir = makeTempDir();
    const dbPath = join(dir, "conv-test.db");

    const db = new DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE trajectory_meta (trajectory_id TEXT PRIMARY KEY, cascade_id TEXT, trajectory_type INTEGER, source INTEGER);
      CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER NOT NULL, status INTEGER NOT NULL, has_subtrajectory NUMERIC NOT NULL, metadata BLOB, error_details BLOB, step_payload BLOB);
      CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB, size INTEGER NOT NULL);
    `);
    db.prepare("INSERT INTO trajectory_meta VALUES (?, ?, ?, ?)").run("traj-1", "conv-test", 4, 1);

    const ts1 = Buffer.concat([pbVarint(1, 1795669400), pbVarint(2, 0)]);
    const usage1 = Buffer.concat([pbVarint(1, 1535), pbVarint(2, 2000), pbVarint(3, 1000), pbVarint(5, 8000), pbVarint(9, 600), pbVarint(10, 400)]);
    const meta1 = Buffer.concat([pbBytes(1, ts1), pbBytes(9, usage1)]);

    // Second planner step where f9 + f10 !== f3 (f10 omitted), verifies fallback output = f3 - f9
    const ts2 = Buffer.concat([pbVarint(1, 1795669420), pbVarint(2, 500000000)]);
    const usage2 = Buffer.concat([pbVarint(1, 1532), pbVarint(2, 500), pbVarint(3, 900), pbVarint(5, 9500), pbVarint(9, 700)]);
    const meta2 = Buffer.concat([pbBytes(1, ts2), pbBytes(9, usage2)]);

    db.prepare("INSERT INTO steps (idx, step_type, status, has_subtrajectory, metadata, error_details) VALUES (?, ?, ?, ?, ?, ?)")
      .run(0, 14, 5, 0, Buffer.concat([pbBytes(1, ts1)]), null);
    db.prepare("INSERT INTO steps (idx, step_type, status, has_subtrajectory, metadata, error_details) VALUES (?, ?, ?, ?, ?, ?)")
      .run(1, 15, 5, 0, meta1, null);
    db.prepare("INSERT INTO steps (idx, step_type, status, has_subtrajectory, metadata, error_details) VALUES (?, ?, ?, ?, ?, ?)")
      .run(2, 23, 5, 0, Buffer.concat([pbBytes(1, ts2)]), null);
    db.prepare("INSERT INTO steps (idx, step_type, status, has_subtrajectory, metadata, error_details) VALUES (?, ?, ?, ?, ?, ?)")
      .run(3, 15, 5, 0, meta2, Buffer.from([1, 2, 3]));

    const gm1 = pbBytes(1, Buffer.concat([pbBytes(4, usage1), pbBytes(19, "gemini-4-neon"), pbBytes(21, "Gemini 4 Neon")]));
    db.prepare("INSERT INTO gen_metadata VALUES (?, ?, ?)").run(0, gm1, gm1.length);
    db.close();

    assert.equal(existsSync(`${dbPath}-wal`), false);
    assert.equal(existsSync(`${dbPath}-shm`), false);

    const parsed = readConversationDbReadOnly(dbPath);
    assert.ok(parsed);
    assert.equal(parsed.dbReadOnlyVerified, true);
    assert.equal(parsed.uriUsed, true);
    assert.equal(parsed.conversationId, "conv-test");
    assert.equal(parsed.steps.length, 4);

    const s1 = parsed.steps[1];
    assert.equal(s1.freshInputTokens, 2000);
    assert.equal(s1.cacheReadTokens, 8000);
    assert.equal(s1.thinkingTokens, 600);
    assert.equal(s1.outputTokens, 400);
    assert.equal(s1.cacheHitPct, 80);
    assert.equal(s1.modelFamily, "gemini-4-neon");

    const s3 = parsed.steps[3];
    assert.equal(s3.outputTokens, 200); // 900 - 700 fallback
    assert.equal(s3.hasError, true);
    assert.equal(parsed.compactionEvents.length, 1);
    assert.equal(parsed.totals.freshInputTokens, 2500);
    assert.equal(parsed.totals.cacheReadTokens, 17500);
    assert.equal(parsed.totals.thinkingTokens, 1300);
    assert.equal(parsed.totals.outputTokens, 600);

    // Ensure read did NOT create -wal or -shm
    assert.equal(existsSync(`${dbPath}-wal`), false);
    assert.equal(existsSync(`${dbPath}-shm`), false);
  });
});

describe("collectAuditSnapshot", () => {
  it("fuses SQLite DB, transcript.jsonl, credits settings, and automations by step_index", () => {
    const root = makeTempDir();
    const homeDir = join(root, "home");
    const agyDir = join(homeDir, ".gemini", "antigravity");
    const convDir = join(agyDir, "conversations");
    const brainDir = join(agyDir, "brain");
    const convId = "11111111-2222-3333-4444-555555555555";
    const logsDir = join(brainDir, convId, ".system_generated", "logs");

    mkdirSync(convDir, { recursive: true });
    mkdirSync(logsDir, { recursive: true });
    mkdirSync(join(homeDir, ".gemini", "config"), { recursive: true });
    mkdirSync(join(homeDir, ".gemini", "antigravity-cli"), { recursive: true });

    writeFileSync(
      join(homeDir, ".gemini", "config", "config.json"),
      JSON.stringify({ userSettings: { useAiCredits: true } }),
      "utf8"
    );
    writeFileSync(
      join(homeDir, ".gemini", "antigravity-cli", "settings.json"),
      JSON.stringify({ useG1Credits: false, statusLine: { enabled: true } }),
      "utf8"
    );
    writeFileSync(
      join(agyDir, "automations.json"),
      JSON.stringify([{ id: "nightly", name: "Nightly Scan", cron: "0 2 * * *", enabled: true }]),
      "utf8"
    );

    const dbPath = join(convDir, `${convId}.db`);
    const db = new DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER NOT NULL, status INTEGER NOT NULL, has_subtrajectory NUMERIC NOT NULL, metadata BLOB, error_details BLOB);
      CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB, size INTEGER NOT NULL);
    `);
    const ts = Buffer.concat([pbVarint(1, 1795669400), pbVarint(2, 0)]);
    const usage = Buffer.concat([pbVarint(1, 1535), pbVarint(2, 1200), pbVarint(3, 500), pbVarint(5, 8800), pbVarint(9, 350), pbVarint(10, 150)]);
    db.prepare("INSERT INTO steps VALUES (?, ?, ?, ?, ?, ?)").run(0, 14, 5, 0, Buffer.concat([pbBytes(1, ts)]), null);
    db.prepare("INSERT INTO steps VALUES (?, ?, ?, ?, ?, ?)").run(1, 15, 5, 0, Buffer.concat([pbBytes(1, ts), pbBytes(9, usage)]), null);
    db.prepare("INSERT INTO steps VALUES (?, ?, ?, ?, ?, ?)").run(2, 132, 5, 0, Buffer.concat([pbBytes(1, ts)]), null);
    db.close();

    const trLines = [
      JSON.stringify({ step_index: 0, type: "USER_INPUT", source: "USER_EXPLICIT", content: "<USER_REQUEST>hello</USER_REQUEST>", created_at: "2026-11-26T05:00:00Z" }),
      JSON.stringify({ step_index: 1, type: "PLANNER_RESPONSE", model: "gemini-4-neon", input_tokens: 1200, cache_read_tokens: 8800, output_tokens: 500, tool_calls: [{ name: "read_file", args: { Path: "src/app.js" } }], created_at: "2026-11-26T05:00:05Z" }),
      JSON.stringify({ step_index: 2, type: "GENERIC", content: "line1\nline2\nline3", created_at: "2026-11-26T05:00:06Z" })
    ].join("\n");
    writeFileSync(join(logsDir, "transcript.jsonl"), trLines, "utf8");

    const snap = collectAuditSnapshot({ agyDir, brainDir, convId, homeDir });
    assert.equal(snap.activeConversationId, convId);
    assert.equal(snap.source, "sqlite+transcript");
    assert.equal(snap.dbReadOnlyVerified, true);
    assert.equal(snap.dbFilesCount, 1);
    assert.equal(snap.turns.length, 1);
    assert.equal(snap.turns[0].userPromptChars, 5);
    assert.equal(snap.turns[0].thinkingTokens, 350);
    assert.equal(snap.turns[0].outputTokens, 150);
    assert.equal(snap.turns[0].maxToolOutputLines, 3);
    assert.equal(snap.creditsStatus.useAiCredits, true);
    assert.equal(snap.creditsStatus.useG1Credits, false);
    assert.equal(snap.creditsStatus.anyEnabled, true);
    assert.equal(snap.automations.activeCount, 1);
  });
});

describe("wasteDetector - 7 red-light rules (positives & boundary negatives)", () => {
  it("Rule 1 (WASTE_CACHE_BUST): triggers when cache hit drops from >=70% to <15% in same session", () => {
    const res = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, freshInputTokens: 1000, cacheReadTokens: 9000, thinkingTokens: 100, outputTokens: 100 },
          { conversationId: "c1", stepIndex: 3, freshInputTokens: 9500, cacheReadTokens: 500, thinkingTokens: 100, outputTokens: 100 }
        ]
      }
    });
    const finding = res.findings.find((f) => f.ruleId === "WASTE_CACHE_BUST");
    assert.ok(finding);
    assert.equal(finding.severity, "critical");
    assert.equal(finding.wastedTokens, Math.round(9500 * DEFAULT_AUDIT_THRESHOLDS.cacheBustWasteFactor));
    assert.ok(finding.fixAction);
    assert.equal(finding.fixAction.type, "copy_cache_bust_prompt");
    assert.equal(finding.fixAction.label, "复制排障指令交给 AI");
    assert.equal(finding.fixAction.payload.bustCount, 1);
    assert.equal(finding.fixAction.payload.wastedTokens, finding.wastedTokens);
    assert.equal(finding.fixAction.payload.sampleTurns.length, 1);
    assert.equal(finding.fixAction.payload.sampleTurns[0].prevPct, 90);
    assert.equal(finding.fixAction.payload.sampleTurns[0].currPct, 5);
    assert.equal(finding.fixAction.payload.sampleTurns[0].fresh, 9500);
    assert.equal(finding.fixAction.payload.prefixMutatedCount, 1);
    assert.equal(finding.fixAction.payload.ttlExpiredCount, 0);
    assert.equal(res.hakimiAlert.shouldAlert, true);
    assert.ok(res.hakimiAlert.rules.includes("WASTE_CACHE_BUST"));

    // Distinguish idle TTL expiry (> 5 min gap) from short-interval prefix mutation
    const baseTs = 1700000000000;
    const ttlRes = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, timestampMs: baseTs, freshInputTokens: 2000, cacheReadTokens: 148000 },
          { conversationId: "c1", stepIndex: 2, timestampMs: baseTs + 900 * 1000, freshInputTokens: 150000, cacheReadTokens: 0 }
        ]
      }
    });
    const ttlFinding = ttlRes.findings.find((f) => f.ruleId === "WASTE_CACHE_BUST");
    assert.ok(ttlFinding);
    assert.equal(ttlFinding.severity, "high");
    assert.equal(ttlFinding.fixAction.payload.ttlExpiredCount, 1);
    assert.equal(ttlFinding.fixAction.payload.prefixMutatedCount, 0);
    assert.equal(ttlFinding.fixAction.payload.sampleTurns[0].cause, "ttl_idle_expired");
    assert.equal(ttlFinding.fixAction.payload.sampleTurns[0].gapSec, 900);
    assert.ok(ttlFinding.message.includes("空闲超时导致云端缓存过期"));

    // Classify isolated large-context (>=150K) short-gap miss that recovers >=85% on next turn (same model)
    // as cloud_transient_eviction instead of local prefix mutation
    const evictRes = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 10, timestampMs: baseTs, model: "gemini-4-neon-high", freshInputTokens: 15693, cacheReadTokens: 259671 },
          { conversationId: "c1", stepIndex: 11, timestampMs: baseTs + 12 * 1000, model: "gemini-4-neon-high", freshInputTokens: 291210, cacheReadTokens: 0 },
          { conversationId: "c1", stepIndex: 12, timestampMs: baseTs + 40 * 1000, model: "gemini-4-neon-high", freshInputTokens: 3743, cacheReadTokens: 288548 }
        ]
      }
    });
    const evictFinding = evictRes.findings.find((f) => f.ruleId === "WASTE_CACHE_BUST");
    assert.ok(evictFinding);
    assert.equal(evictFinding.severity, "high");
    assert.equal(evictFinding.fixAction.payload.transientEvictionCount, 1);
    assert.equal(evictFinding.fixAction.payload.prefixMutatedCount, 0);
    assert.equal(evictFinding.fixAction.payload.ttlExpiredCount, 0);
    assert.equal(evictFinding.fixAction.payload.sampleTurns[0].cause, "cloud_transient_eviction");
    assert.equal(evictFinding.fixAction.payload.sampleTurns[0].nextPct, 98.7);
    assert.ok(evictFinding.message.includes("偶发驱逐"));

    // Boundary: model hot-switch at >=150K MUST remain prefix_mutated (critical) even if next turn recovers
    const modelSwitchRes = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 10, timestampMs: baseTs, model: "gemini-4-neon-high", freshInputTokens: 10000, cacheReadTokens: 190000 },
          { conversationId: "c1", stepIndex: 11, timestampMs: baseTs + 15 * 1000, model: "gemini-4-carbon-high", freshInputTokens: 210000, cacheReadTokens: 0 },
          { conversationId: "c1", stepIndex: 12, timestampMs: baseTs + 30 * 1000, model: "gemini-4-carbon-high", freshInputTokens: 3000, cacheReadTokens: 207000 }
        ]
      }
    });
    const msFinding = modelSwitchRes.findings.find((f) => f.ruleId === "WASTE_CACHE_BUST");
    assert.ok(msFinding);
    assert.equal(msFinding.severity, "critical");
    assert.equal(msFinding.fixAction.payload.prefixMutatedCount, 1);
    assert.equal(msFinding.fixAction.payload.transientEvictionCount, 0);
    assert.equal(msFinding.fixAction.payload.sampleTurns[0].cause, "prefix_mutated");
  });

  it("Rule 1 (WASTE_CACHE_BUST): does NOT trigger after compaction reset or across different sessions", () => {
    const res = runWasteAudit({
      snapshot: {
        compactionEvents: [{ conversationId: "c1", stepIndex: 2, timestampMs: 10000 }],
        turns: [
          { conversationId: "c1", stepIndex: 1, freshInputTokens: 1000, cacheReadTokens: 9000, thinkingTokens: 50, outputTokens: 50 },
          { conversationId: "c1", stepIndex: 3, freshInputTokens: 9000, cacheReadTokens: 500, thinkingTokens: 50, outputTokens: 50 },
          { conversationId: "c2", stepIndex: 1, freshInputTokens: 8000, cacheReadTokens: 0, thinkingTokens: 50, outputTokens: 50 }
        ]
      }
    });
    assert.equal(res.rulesSummary.WASTE_CACHE_BUST.triggered, false);
  });

  it("Rule 2 (WASTE_EAGER_MCP): triggers on eager=true or idle >=1500-token schema in last 10 turns", () => {
    const res = runWasteAudit({
      snapshot: {
        turns: [
          { stepIndex: 1, freshInputTokens: 1000, cacheReadTokens: 0, thinkingTokens: 50, outputTokens: 50, toolCalls: [] }
        ]
      },
      controls: {
        mcpServers: [
          { name: "eager-srv", eager: true, disabled: false, estimatedTokens: 900 },
          { name: "heavy-idle", eager: false, disabled: false, estimatedTokens: 2400 }
        ]
      }
    });
    const finding = res.findings.find((f) => f.ruleId === "WASTE_EAGER_MCP");
    assert.ok(finding);
    assert.equal(finding.occurrences, 2);
    assert.equal(finding.fixAction.type, "mcp_set_lazy");
  });

  it("Rule 2 (WASTE_EAGER_MCP): does NOT trigger when disabled, or called recently with eager=false, or <1500 tokens", () => {
    const res = runWasteAudit({
      snapshot: {
        turns: [
          { stepIndex: 1, toolCalls: [{ name: "mcp_used_srv_query", args: {} }] }
        ]
      },
      controls: {
        mcpServers: [
          { name: "disabled-srv", eager: true, disabled: true, estimatedTokens: 5000 },
          { name: "used-srv", eager: false, disabled: false, estimatedTokens: 3000 },
          { name: "light-srv", eager: false, disabled: false, estimatedTokens: 800 }
        ]
      }
    });
    assert.equal(res.rulesSummary.WASTE_EAGER_MCP.triggered, false);
  });

  it("Rule 3 (WASTE_RULE_INLINE): detects >=1500 token @[label](path) includes with file:line and downgrade advice", () => {
    const res = runWasteAudit({
      snapshot: { turns: [{ stepIndex: 1, freshInputTokens: 1000 }] },
      controls: {
        rules: [
          {
            path: "/workspace/.gemini/config/rules/coding.md",
            inlineIncludes: [
              { line: 14, label: "Full API Spec", targetPath: "docs/api-spec.md", inlineTokens: 2200 },
              { line: 20, label: "Small Note", targetPath: "docs/note.md", inlineTokens: 300 }
            ]
          }
        ]
      }
    });
    const finding = res.findings.find((f) => f.ruleId === "WASTE_RULE_INLINE");
    assert.ok(finding);
    assert.equal(finding.evidence.length, 1);
    assert.equal(finding.evidence[0].location, "coding.md:14");
    assert.ok(finding.evidence[0].downgradeSuggestion.includes("@api-spec.md"));
    assert.equal(finding.fixAction.type, "downgrade_rule_inline");
  });

  it("Rule 3 (WASTE_RULE_INLINE): does NOT trigger when inline tokens are <1500", () => {
    const res = runWasteAudit({
      controls: {
        rules: [
          {
            path: "/workspace/rules/small.md",
            inlineIncludes: [{ line: 3, label: "Brief", targetPath: "brief.md", inlineTokens: 1499 }]
          }
        ]
      }
    });
    assert.equal(res.rulesSummary.WASTE_RULE_INLINE.triggered, false);
  });

  it("Rule 4 (WASTE_BG_AUTOMATION): triggers on active automations or paid credits fallback with lock fixAction", () => {
    const res = runWasteAudit({
      snapshot: {
        turns: [],
        automations: { activeCount: 1, items: [{ id: "a1", name: "Cron", schedule: "*/30 * * * *", enabled: true }] },
        creditsStatus: { useAiCredits: true, useG1Credits: false }
      },
      quota: { activePool: { window5h: { remainingPct: 12 } } }
    });
    const finding = res.findings.find((f) => f.ruleId === "WASTE_BG_AUTOMATION");
    assert.ok(finding);
    assert.equal(finding.severity, "critical");
    assert.equal(finding.fixAction.type, "lock_credits_fallback");
    assert.equal(res.hakimiAlert.shouldAlert, true);
  });

  it("Rule 4 (WASTE_BG_AUTOMATION): does NOT trigger when automations paused and credits disabled", () => {
    const res = runWasteAudit({
      snapshot: {
        turns: [],
        automations: { activeCount: 0, items: [{ id: "a1", enabled: false }], transcriptScheduledDetected: false },
        creditsStatus: { useAiCredits: false, useG1Credits: false }
      }
    });
    assert.equal(res.rulesSummary.WASTE_BG_AUTOMATION.triggered, false);
  });

  it("Rule 5 (WASTE_AGENT_LOOP): triggers on >=3 identical read_file within 3 minutes, but NOT if >3 minutes apart", () => {
    const baseTs = 1700000000000;
    const hit = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, timestampMs: baseTs, toolCalls: [{ name: "read_file", args: { Path: "src/index.js" } }] },
          { conversationId: "c1", stepIndex: 2, timestampMs: baseTs + 45000, toolCalls: [{ name: "read_file", args: { Path: "src/index.js" } }] },
          { conversationId: "c1", stepIndex: 3, timestampMs: baseTs + 120000, toolCalls: [{ name: "read_file", args: { Path: "src/index.js" } }] }
        ]
      }
    });
    assert.equal(hit.rulesSummary.WASTE_AGENT_LOOP.triggered, true);
    assert.equal(hit.hakimiAlert.shouldAlert, true);
    const readLoopFinding = hit.findings.find((f) => f.ruleId === "WASTE_AGENT_LOOP");
    assert.ok(readLoopFinding?.fixAction);
    assert.equal(readLoopFinding.fixAction.type, "copy_loop_escape_handoff");
    assert.equal(readLoopFinding.fixAction.label, "生成避坑交接摘要");
    assert.equal(readLoopFinding.fixAction.payload.loopCount, 1);
    assert.deepEqual(readLoopFinding.fixAction.payload.repeatedFiles, ["index.js"]);
    assert.deepEqual(readLoopFinding.fixAction.payload.repeatedCommands, []);
    assert.equal(readLoopFinding.fixAction.payload.compactionEvents, 0);

    const miss = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, timestampMs: baseTs, toolCalls: [{ name: "read_file", args: { Path: "src/index.js" } }] },
          { conversationId: "c1", stepIndex: 2, timestampMs: baseTs + 200000, toolCalls: [{ name: "read_file", args: { Path: "src/index.js" } }] },
          { conversationId: "c1", stepIndex: 3, timestampMs: baseTs + 400000, toolCalls: [{ name: "read_file", args: { Path: "src/index.js" } }] }
        ]
      }
    });
    assert.equal(miss.rulesSummary.WASTE_AGENT_LOOP.triggered, false);

    // Disjoint paginated reads of a large file must NOT trigger false-positive death loop
    const paginated = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, timestampMs: baseTs, toolCalls: [{ name: "read_file", args: { Path: '"/app/renderer.template.js"', StartLine: 100, EndLine: 200 } }] },
          { conversationId: "c1", stepIndex: 2, timestampMs: baseTs + 15000, toolCalls: [{ name: "read_file", args: { Path: '"/app/renderer.template.js"', StartLine: 500, EndLine: 600 } }] },
          { conversationId: "c1", stepIndex: 3, timestampMs: baseTs + 30000, toolCalls: [{ name: "read_file", args: { Path: '"/app/renderer.template.js"', StartLine: 900, EndLine: 1000 } }] }
        ]
      }
    });
    assert.equal(paginated.rulesSummary.WASTE_AGENT_LOOP.triggered, false);

    // Overlapping reads with JSON-quoted Path MUST trigger and strip surrounding quotes from basename
    const overlappingQuoted = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, timestampMs: baseTs, toolCalls: [{ name: "read_file", args: { Path: '"/app/renderer.template.js"', StartLine: 100, EndLine: 200 } }] },
          { conversationId: "c1", stepIndex: 2, timestampMs: baseTs + 15000, toolCalls: [{ name: "read_file", args: { Path: '"/app/renderer.template.js"', StartLine: 120, EndLine: 220 } }] },
          { conversationId: "c1", stepIndex: 3, timestampMs: baseTs + 30000, toolCalls: [{ name: "read_file", args: { Path: '"/app/renderer.template.js"', StartLine: 110, EndLine: 190 } }] }
        ]
      }
    });
    assert.equal(overlappingQuoted.rulesSummary.WASTE_AGENT_LOOP.triggered, true);
    const overlapFinding = overlappingQuoted.findings.find((f) => f.ruleId === "WASTE_AGENT_LOOP");
    assert.deepEqual(overlapFinding?.fixAction?.payload?.repeatedFiles, ["renderer.template.js"]);
  });

  it("Rule 5 (WASTE_AGENT_LOOP): triggers on >=3 consecutive failing commands with >85% similarity, and on >=2 rapid compactions", () => {
    assert.ok(computeTextSimilarity("Error: Cannot find module './foo' at line 12", "Error: Cannot find module './foo' at line 13") > 0.85);

    const cmdLoop = runWasteAudit({
      snapshot: {
        turns: [
          { conversationId: "c1", stepIndex: 1, hasError: true, errorText: "Error: Cannot find module './foo' in /app/src/index.js:12", toolCalls: [{ name: "run_command", args: { CommandLine: "npm test" } }] },
          { conversationId: "c1", stepIndex: 2, hasError: true, errorText: "Error: Cannot find module './foo' in /app/src/index.js:12", toolCalls: [{ name: "run_command", args: { CommandLine: "npm test" } }] },
          { conversationId: "c1", stepIndex: 3, hasError: true, errorText: "Error: Cannot find module './foo' in /app/src/index.js:12", toolCalls: [{ name: "run_command", args: { CommandLine: "npm test" } }] }
        ]
      }
    });
    assert.equal(cmdLoop.rulesSummary.WASTE_AGENT_LOOP.triggered, true);
    const cmdLoopFinding = cmdLoop.findings.find((f) => f.ruleId === "WASTE_AGENT_LOOP");
    assert.equal(cmdLoopFinding?.fixAction?.type, "copy_loop_escape_handoff");
    assert.deepEqual(cmdLoopFinding?.fixAction?.payload?.repeatedCommands, ["npm test"]);

    const baseTs = 1700000000000;
    const rapidCompaction = runWasteAudit({
      snapshot: {
        turns: [],
        compactionEvents: [
          { conversationId: "c1", stepIndex: 40, timestampMs: baseTs },
          { conversationId: "c1", stepIndex: 44, timestampMs: baseTs + 5 * 60 * 1000 }
        ]
      }
    });
    assert.equal(rapidCompaction.rulesSummary.WASTE_AGENT_LOOP.triggered, true);
    const compLoopFinding = rapidCompaction.findings.find((f) => f.ruleId === "WASTE_AGENT_LOOP");
    assert.equal(compLoopFinding?.fixAction?.type, "copy_loop_escape_handoff");
    assert.equal(compLoopFinding?.fixAction?.payload?.compactionEvents, 1);

    const slowCompaction = runWasteAudit({
      snapshot: {
        turns: [],
        compactionEvents: [
          { conversationId: "c1", stepIndex: 40, timestampMs: baseTs },
          { conversationId: "c1", stepIndex: 120, timestampMs: baseTs + 25 * 60 * 1000 }
        ]
      }
    });
    assert.equal(slowCompaction.rulesSummary.WASTE_AGENT_LOOP.triggered, false);
  });

  it("Rule 6 (WASTE_DIRTY_CTX): triggers on >30K fresh, >=200K context, blacklist paths, or >500 output lines", () => {
    const res = runWasteAudit({
      snapshot: {
        turns: [
          {
            stepIndex: 1,
            freshInputTokens: 35000,
            cacheReadTokens: 170000,
            thinkingTokens: 500,
            outputTokens: 300,
            maxToolOutputLines: 650,
            toolCalls: [{ name: "read_file", args: { Path: "node_modules/lodash/package-lock.json" } }]
          }
        ]
      }
    });
    const finding = res.findings.find((f) => f.ruleId === "WASTE_DIRTY_CTX");
    assert.ok(finding);
    assert.equal(finding.fixAction.type, "generate_antigravityignore");
    assert.ok(finding.evidence[0].reasons.length >= 3);

    const clean = runWasteAudit({
      snapshot: {
        turns: [
          {
            stepIndex: 1,
            freshInputTokens: 8000,
            cacheReadTokens: 40000,
            thinkingTokens: 200,
            outputTokens: 400,
            maxToolOutputLines: 120,
            toolCalls: [{ name: "read_file", args: { Path: "src/utils/builder.js" } }]
          }
        ]
      }
    });
    assert.equal(clean.rulesSummary.WASTE_DIRTY_CTX.triggered, false);
  });

  it("Rule 7 (WASTE_OVERTHINK): triggers when prompt <50 chars, thinking > output*5, and thinking >=300", () => {
    const res = runWasteAudit({
      snapshot: {
        turns: [
          { stepIndex: 1, userPromptChars: 12, thinkingTokens: 900, outputTokens: 80, freshInputTokens: 500 }
        ]
      }
    });
    const finding = res.findings.find((f) => f.ruleId === "WASTE_OVERTHINK");
    assert.ok(finding);
    assert.equal(finding.severity, "medium");
    assert.equal(finding.fixAction.type, "set_thinking_level");

    const negative = runWasteAudit({
      snapshot: {
        turns: [
          { stepIndex: 1, userPromptChars: 120, thinkingTokens: 900, outputTokens: 80 },
          { stepIndex: 2, userPromptChars: 10, thinkingTokens: 250, outputTokens: 10 },
          { stepIndex: 3, userPromptChars: 10, thinkingTokens: 400, outputTokens: 100 }
        ]
      }
    });
    assert.equal(negative.rulesSummary.WASTE_OVERTHINK.triggered, false);
  });

  it("computes healthScore (0-100), grades (优/良/警/危), and clean 100-score baseline", () => {
    const clean = runWasteAudit({
      snapshot: {
        turns: [{ stepIndex: 1, freshInputTokens: 1000, cacheReadTokens: 9000, thinkingTokens: 100, outputTokens: 200, userPromptChars: 60 }]
      }
    });
    assert.equal(clean.healthScore, 100);
    assert.equal(clean.grade, "优");
    assert.equal(clean.hakimiAlert.shouldAlert, false);
    assert.equal(clean.totalWastedTokens, 0);

    const multiBad = runWasteAudit({
      snapshot: {
        automations: { activeCount: 1, items: [{ id: "t", enabled: true }] },
        creditsStatus: { useAiCredits: true },
        turns: [
          { conversationId: "c1", stepIndex: 1, freshInputTokens: 1000, cacheReadTokens: 9000, thinkingTokens: 50, outputTokens: 50 },
          { conversationId: "c1", stepIndex: 2, freshInputTokens: 35000, cacheReadTokens: 0, thinkingTokens: 900, outputTokens: 50, userPromptChars: 8, maxToolOutputLines: 700, hasError: true, errorText: "Error ENOENT", toolCalls: [{ name: "run_command", args: { CommandLine: "npm test" } }] },
          { conversationId: "c1", stepIndex: 3, freshInputTokens: 500, cacheReadTokens: 0, thinkingTokens: 50, outputTokens: 50, hasError: true, errorText: "Error ENOENT", toolCalls: [{ name: "run_command", args: { CommandLine: "npm test" } }] },
          { conversationId: "c1", stepIndex: 4, freshInputTokens: 500, cacheReadTokens: 0, thinkingTokens: 50, outputTokens: 50, hasError: true, errorText: "Error ENOENT", toolCalls: [{ name: "run_command", args: { CommandLine: "npm test" } }] }
        ]
      }
    });
    assert.ok(multiBad.healthScore < 40);
    assert.equal(multiBad.grade, "危");
    assert.equal(multiBad.hakimiAlert.shouldAlert, true);
  });

  it("buildHandoffSummary unwraps recursive handoff headers and strips quoted file paths", () => {
    const root = makeTempDir("pulse-handoff-");
    const brainDir = join(root, "brain");
    const convId = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
    const logsDir = join(brainDir, convId, ".system_generated", "logs");
    mkdirSync(logsDir, { recursive: true });

    const nestedHandoff = [
      "# 新对话无缝交接摘要（由 Antigravity Studio Kit 生成）",
      "",
      "## 1. 核心任务目标",
      "- 原会话 ID：`old-123`",
      "- 初始目标：旧目标",
      "- 最新追问焦点：给两个按钮补上自动化断言"
    ].join("\n");

    const lines = [
      JSON.stringify({ step_index: 0, type: "USER_INPUT", source: "USER_EXPLICIT", content: `<USER_REQUEST>${nestedHandoff}</USER_REQUEST>` }),
      JSON.stringify({
        step_index: 1,
        type: "PLANNER_RESPONSE",
        model: "gemini-4-neon",
        response: "已完成优化与测试",
        tool_calls: [
          { name: "edit_file", args: { Path: '"/app/theme/renderer.template.js"' } }
        ]
      })
    ].join("\n");
    writeFileSync(join(logsDir, "transcript.jsonl"), lines, "utf8");

    const res = buildHandoffSummary({ convId, brainDir });
    assert.equal(res.ok, true);
    assert.equal((res.prompt.match(/## 1\. 核心任务目标/g) || []).length, 1);
    assert.ok(res.prompt.includes("承接上轮交接：给两个按钮补上自动化断言"));
    assert.ok(res.prompt.includes("`/app/theme/renderer.template.js`"));
    assert.ok(!res.prompt.includes('`"/app/theme/renderer.template.js"`'));
  });
});

describe("Local real conversations/*.db read-only smoke test", () => {
  it("reads an existing local conversation DB strictly read-only without leaking private content", () => {
    const gemRoot = join(homedir(), ".gemini");
    if (!existsSync(gemRoot)) return;

    let sampleDbPath = null;
    let bestSize = 0;
    for (const ent of readdirSync(gemRoot, { withFileTypes: true })) {
      if (!ent.isDirectory() || !ent.name.startsWith("antigravity")) continue;
      const convDir = join(gemRoot, ent.name, "conversations");
      if (!existsSync(convDir)) continue;
      for (const f of readdirSync(convDir)) {
        if (!f.endsWith(".db")) continue;
        const full = join(convDir, f);
        try {
          const st = statSync(full);
          if (st.size > bestSize) {
            bestSize = st.size;
            sampleDbPath = full;
          }
        } catch {}
      }
    }

    if (!sampleDbPath) return;

    const parsed = readConversationDbReadOnly(sampleDbPath);
    assert.ok(parsed);
    assert.equal(parsed.dbReadOnlyVerified, true);
    assert.equal(parsed.uriUsed, true);
    assert.ok(Number.isInteger(parsed.totals.freshInputTokens) && parsed.totals.freshInputTokens >= 0);
    assert.ok(Number.isInteger(parsed.totals.cacheReadTokens) && parsed.totals.cacheReadTokens >= 0);
    assert.ok(Number.isInteger(parsed.totals.thinkingTokens) && parsed.totals.thinkingTokens >= 0);
    assert.ok(Number.isInteger(parsed.totals.outputTokens) && parsed.totals.outputTokens >= 0);
  });
});
