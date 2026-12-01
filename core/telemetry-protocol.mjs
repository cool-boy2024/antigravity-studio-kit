/**
 * Hakimi Studio Shared Telemetry & Model Attribution Protocol
 * Zero-dependency, browser- and Node-compatible classifier & sentiment analyzer
 * shared across Antigravity, DeepSeek Harness (dsh), Claude Code, and Codex adapters.
 */

export const PROVIDER_SVGS = {
  deepseek: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4.2 14.2c1.4-4.8 6.2-7.8 11.4-6.4 2.1.6 3.7 1.8 4.6 3.4-1.2.4-2.1 1.1-2.7 2.1.6 1.4.3 3.2-1 4.2-2.6 2-7.6 1.9-10.7-.2-.8-.6-1.4-1.7-1.6-3.1Z" fill="currentColor" fill-opacity="0.18"/><path d="M4.2 14.2c-1.1-.8-1.8-2-1.8-3.4 1.3.2 2.4.7 3.2 1.5"/><circle cx="14.2" cy="11.4" r="1.2" fill="currentColor" stroke="none"/></svg>',
  anthropic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/></svg>',
  google: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.4c.6 4.7 4.9 9 9.6 9.6-4.7.6-9 4.9-9.6 9.6-.6-4.7-4.9-9-9.6-9.6 4.7-.6 9-4.9 9.6-9.6Z"/></svg>',
  openai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><polygon points="12 2.8 19.9 7.4 19.9 16.6 12 21.2 4.1 16.6 4.1 7.4"/><circle cx="12" cy="12" r="2.8" fill="currentColor" stroke="none"/></svg>',
  other: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5 19 12l-7 8.5L5 12 12 3.5Z"/></svg>'
};

export const USER_CRITICIZE_RE = /(?:做得|做到|写得|改得|跑得|画得|表现)?(?:很差|太差|好差|不行|太烂|垃圾|糊弄|偷懒|没改好|没修好|还是报错|又报错|又错了|搞错了|完全不对|重做|重写|重新来|打.{0,3}巴掌|敲打|太慢了|卡死了)|(?:still broken|wrong answer|redo it|terrible|bad job)/i;
export const USER_PRAISE_RE = /(?:做得|干得|写得|改得|画得)?(?:很棒|太棒|不错|漂亮|太强|好强|牛逼|好牛|真牛|完美|好丝滑|真丝滑|超丝滑|厉害|点赞|夸夸|满分|太好看了|真好看)|(?:awesome|great job|well done|looks great|perfect!)/i;

export function humanizeModelName(modelId) {
  const s = String(modelId || "").trim();
  if (!s || s === "unknown") return "AI 模型";
  if (/flash-worker/i.test(s)) return "Gemini Flash · 子任务";

  // Strip provider prefixes like "deepseek/deepseek-v4-pro" or "anthropic/claude-opus-5-5"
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
    )
    .replace(/^gpt-(\d+(?:\.\d+)?)(?:-([a-z0-9]+))?(?:-([a-z]+))?$/i, (_, v, sub, eff) => {
      const mid = sub ? ` ${sub.toUpperCase()}` : "";
      const tail = eff ? ` · ${eff.toUpperCase()}` : "";
      return `GPT-${v}${mid}${tail}`;
    });
}

export function classifyModelMeta(modelId, providerHint = "") {
  const raw = String(modelId || "").trim();
  const combined = `${providerHint} ${raw}`.toLowerCase();
  const label = humanizeModelName(raw);

  let family = "other";
  let tone = "other";
  if (/deepseek|dsh/i.test(combined)) { family = "deepseek"; tone = "deepseek"; }
  else if (/opus/i.test(combined)) { family = "anthropic"; tone = "opus"; }
  else if (/sonnet|haiku|claude|anthropic/i.test(combined)) { family = "anthropic"; tone = "sonnet"; }
  else if (/neon/i.test(combined)) { family = "google"; tone = "neon"; }
  else if (/carbon/i.test(combined)) { family = "google"; tone = "carbon"; }
  else if (/argon/i.test(combined)) { family = "google"; tone = "argon"; }
  else if (/hydrogen/i.test(combined)) { family = "google"; tone = "hydrogen"; }
  else if (/flash/i.test(combined)) { family = "google"; tone = "flash"; }
  else if (/codex|gpt|\bo[134]\b|openai/i.test(combined)) { family = "openai"; tone = "gpt"; }
  else if (/gemini|google/i.test(combined)) { family = "google"; tone = "neon"; }
  else if (/qwen|glm|kimi|moonshot|minimax/i.test(combined)) { family = "other"; tone = "hydrogen"; }

  let effort = "";
  const effMatch = label.match(/[·•]\s*(XHIGH|HIGH|MEDIUM|MED|LOW|MINIMAL|MAX)\b/i)
    || raw.match(/[-_](xhigh|high|medium|low|minimal|max)$/i);
  if (effMatch) {
    const e = effMatch[1].toUpperCase();
    effort = e === "MEDIUM" ? "MED" : (e === "MINIMAL" ? "MIN" : e);
  } else if (/reasoner|thinking|r1|pro\b/i.test(raw) && family === "deepseek") {
    effort = /pro\b/i.test(raw) ? "PRO" : "THINK";
  } else if (/flash\b/i.test(raw) && family === "deepseek") {
    effort = "FLASH";
  }

  let shortName = label.replace(/\s*[·•]\s*(?:XHIGH|HIGH|MEDIUM|MED|LOW|MINIMAL|MAX)\b/i, "").trim();
  shortName = shortName.replace(/^Claude\s+/i, "").trim();
  if (!shortName) shortName = raw || "AI 模型";

  return { model: raw, label, shortName, family, tone, effort };
}

export function detectUserFeedbackSentiment(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean || clean.length > 280) return "none";
  if (USER_CRITICIZE_RE.test(clean)) return "criticized";
  if (USER_PRAISE_RE.test(clean)) return "praised";
  return "none";
}

export function extractCliDispatchedModel(cmd) {
  const s = String(cmd || "");
  if (!s) return "";
  const m = s.match(/(?:^|[\s;&|])(?:agy|claude|codex|dsh|deepseek)\b[^\n]*?--model(?:=|\s+)["']?([a-zA-Z0-9._/-]+)["']?/i);
  return m ? m[1] : "";
}
