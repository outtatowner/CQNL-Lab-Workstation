/**
 * minGgufSet.ts
 * Minimum GGUF Set specification & deterministic client-side text I/O router
 * for:
 *  - Diplomat Sovereign (fluent high-school-level English conversation)
 *  - Engineer Burns (simple HWA generation & C++20/HPP/TS emission onto /dev/fb0)
 *
 * Honest boundary:
 *  Browser cannot mount local NVMe .gguf binary files or run llama.cpp inference.
 *  These shards represent the canonical minimum GGUF tensor manifest populated
 *  into Frontal RW (ebbe_frontal_cortex.4dos) paired with deterministic Q16/BAN3
 *  lexicon + HWA-forge handlers. Zero external LLM API calls.
 */

import { Q8_BAN3, q8ClampBan3, fnv1a32Bytes } from './cqnlMath';
import {
  DualHolonState,
  canAppendToFrontal,
  classifyTensorOrgan,
  OrganRole,
} from './stormRedux';
import {
  Fb0CompositorMode,
  Fb0HwaForgeState,
  HwaCodeLang,
  HwaInstance,
  clearAllHwas,
  emitHwaBundleCode,
  formatSealHex,
  generateHwaOnFb0,
  recombineHwas,
  setCompositorMode,
  tileHwasOnFb0,
} from './fb0HwaForge';

export type ConsoleRoleMode = 'auto' | 'diplomat' | 'engineer';
export type ConsoleSpeaker = 'user' | 'diplomat' | 'engineer' | 'system';

export interface MinGgufShardSpec {
  id: 'vocab-bridge' | 'diplomat-hs-en' | 'engineer-hwa-simple';
  filename: string;
  roleOwner: 'shared' | 'diplomat' | 'engineer';
  capability: string;
  level: string;
  quant: 'Q8_0' | 'Q4_K_M';
  sizeMB: number;
  layers: number;
  contextTokens: number;
  tensorNames: readonly string[];
  roleBreakdown: Partial<Record<OrganRole, number>>;
}

function buildLayerTensors(layerCount: number, includeVisionPatch = false): string[] {
  const names: string[] = ['token_embd.weight'];
  if (includeVisionPatch) {
    names.push('v.blk.0.patch_embed.weight');
    names.push('v.blk.0.attn_q.weight');
    names.push('v.blk.0.attn_out.weight');
  }
  for (let i = 0; i < layerCount; i++) {
    names.push(
      `blk.${i}.attn_norm.weight`,
      `blk.${i}.attn_q.weight`,
      `blk.${i}.attn_k.weight`,
      `blk.${i}.attn_v.weight`,
      `blk.${i}.attn_out.weight`,
      `blk.${i}.ffn_norm.weight`,
      `blk.${i}.ffn_gate.weight`,
      `blk.${i}.ffn_up.weight`,
      `blk.${i}.ffn_down.weight`
    );
  }
  names.push('output_norm.weight', 'output.weight');
  return names;
}

function summarizeRoles(tensorNames: readonly string[]): Partial<Record<OrganRole, number>> {
  const counts: Partial<Record<OrganRole, number>> = {};
  for (const name of tensorNames) {
    const k = classifyTensorOrgan(name, 1);
    counts[k.role] = (counts[k.role] ?? 0) + 1;
  }
  return counts;
}

const VOCAB_TENSORS = [
  'token_embd.weight',
  'blk.0.ssm_a',
  'blk.0.ssm_dt',
  'blk.0.ssm_in',
  'blk.0.ssm_out',
  'output_norm.weight',
] as const;

const DIPLOMAT_TENSORS = buildLayerTensors(12, false);
const ENGINEER_TENSORS = buildLayerTensors(8, true);

export const MIN_GGUF_SET: ReadonlyArray<MinGgufShardSpec> = [
  {
    id: 'vocab-bridge',
    filename: 'cqnl-ban3-vocab-bridge-q8_0.gguf',
    roleOwner: 'shared',
    capability: 'Tokenizer & standing-wave bridge',
    level: '32k vocab · BAN3 ±0x7000',
    quant: 'Q8_0',
    sizeMB: 36,
    layers: 1,
    contextTokens: 4096,
    tensorNames: VOCAB_TENSORS,
    roleBreakdown: summarizeRoles(VOCAB_TENSORS),
  },
  {
    id: 'diplomat-hs-en',
    filename: 'diplomat-en-conv-hs-q4_k_m.gguf',
    roleOwner: 'diplomat',
    capability: 'Fluent English conversation',
    level: 'High school (grades 9–12)',
    quant: 'Q4_K_M',
    sizeMB: 268,
    layers: 12,
    contextTokens: 4096,
    tensorNames: DIPLOMAT_TENSORS,
    roleBreakdown: summarizeRoles(DIPLOMAT_TENSORS),
  },
  {
    id: 'engineer-hwa-simple',
    filename: 'engineer-hwa-emit-simple-q4_k_m.gguf',
    roleOwner: 'engineer',
    capability: 'Generate & emit simple HWAs on /dev/fb0',
    level: 'Simple (C++20 / HPP / TS)',
    quant: 'Q4_K_M',
    sizeMB: 184,
    layers: 8,
    contextTokens: 2048,
    tensorNames: ENGINEER_TENSORS,
    roleBreakdown: summarizeRoles(ENGINEER_TENSORS),
  },
];

export const MIN_GGUF_TOTAL_MB = MIN_GGUF_SET.reduce((acc, s) => acc + s.sizeMB, 0); // 488 MB
export const MIN_GGUF_TOTAL_TENSORS = MIN_GGUF_SET.reduce((acc, s) => acc + s.tensorNames.length, 0);

export interface MinGgufMountStatus {
  mountedShardIds: string[];
  totalMB: number;
  tensorCount: number;
  diplomatReady: boolean;
  engineerReady: boolean;
  vocabReady: boolean;
  lastMountNote: string;
}

export function populateMinGgufSet(dh: DualHolonState): MinGgufMountStatus {
  const neededMB = MIN_GGUF_TOTAL_MB;
  const baselineMB = 64;
  // Reset Frontal RW size to base before mounting if we already have shards mounted
  const targetAddMB = Math.max(0, baselineMB + neededMB - dh.frontal.sizeMB);

  if (targetAddMB > 0 && !canAppendToFrontal(dh, targetAddMB)) {
    return {
      mountedShardIds: [],
      totalMB: dh.frontal.sizeMB,
      tensorCount: 0,
      diplomatReady: false,
      engineerReady: false,
      vocabReady: false,
      lastMountNote: `Quota blocked: requires ${neededMB} MB on Frontal RW (limit ${dh.frontalMaxRamMB} MB).`,
    };
  }

  // Deterministic Q8 weight fold for each shard in the minimum set (clamped to ±BAN3)
  let seed = 0x46554747; // 'GGUF'
  for (let sIdx = 0; sIdx < MIN_GGUF_SET.length; sIdx++) {
    const shard = MIN_GGUF_SET[sIdx];
    seed = (Math.imul(seed ^ (shard.sizeMB + sIdx * 131), 0x01000193)) >>> 0;
    for (let i = 0; i < dh.frontal.weightsQ8.length; i++) {
      const bias = ((seed >>> (i % 16)) & 0x0f) - 8;
      const stride = (i + sIdx * 17) % 5 === 0 ? bias : 0;
      dh.frontal.weightsQ8[i] = q8ClampBan3(dh.frontal.weightsQ8[i] + stride);
    }
  }

  // Guarantee exact BAN3 clamp on every element
  for (let i = 0; i < dh.frontal.weightsQ8.length; i++) {
    dh.frontal.weightsQ8[i] = q8ClampBan3(
      Math.max(-Q8_BAN3, Math.min(Q8_BAN3, dh.frontal.weightsQ8[i]))
    );
  }

  const bytes = new Uint8Array(
    dh.frontal.weightsQ8.buffer,
    dh.frontal.weightsQ8.byteOffset,
    dh.frontal.weightsQ8.byteLength
  );
  dh.frontal.sizeMB = Math.max(dh.frontal.sizeMB, baselineMB + neededMB);
  dh.frontal.writeCount += MIN_GGUF_SET.length;
  dh.frontal.lastHash = fnv1a32Bytes(bytes, 0xba4351e2);
  dh.lastOpNote = `Min GGUF set populated (${MIN_GGUF_SET.length} shards, ${MIN_GGUF_TOTAL_MB} MB, ${MIN_GGUF_TOTAL_TENSORS} tensors): Diplomat HS-EN + Engineer HWA-Simple ready. Infinity ${dh.infinity.mapping} untouched.`;

  return {
    mountedShardIds: MIN_GGUF_SET.map((s) => s.id),
    totalMB: MIN_GGUF_TOTAL_MB,
    tensorCount: MIN_GGUF_TOTAL_TENSORS,
    diplomatReady: true,
    engineerReady: true,
    vocabReady: true,
    lastMountNote: dh.lastOpNote,
  };
}

export interface ConsoleMessage {
  id: string;
  speaker: ConsoleSpeaker;
  text: string;
  timestamp: string;
  codeLang?: HwaCodeLang;
  emittedCode?: string;
  emittedFilename?: string;
  spawnedHwaSymbol?: string;
}

export interface ProcessConsoleResult {
  speaker: 'diplomat' | 'engineer' | 'system';
  reply: string;
  nextForge: Fb0HwaForgeState;
  codeLang?: HwaCodeLang;
  emittedCode?: string;
  emittedFilename?: string;
  spawnedHwaSymbol?: string;
  nextTurnCount: number;
}

function nowTimeStamp(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

export function createInitialConsoleMessages(forge: Fb0HwaForgeState): ConsoleMessage[] {
  const names = forge.hwas.map((h) => (h.slot === 0 ? `HOLON_1 (${h.symbolName})` : h.symbolName)).join(', ');
  return [
    {
      id: 'boot-sys',
      speaker: 'system',
      timestamp: nowTimeStamp(),
      text: `Minimum GGUF set mounted on Frontal RW (${MIN_GGUF_TOTAL_MB} MB · ${MIN_GGUF_TOTAL_TENSORS} tensors · 3 shards): vocab-bridge, diplomat-en-conv-hs, engineer-hwa-emit-simple. Live HWAs on /dev/fb0: ${names || 'none'}.`,
    },
    {
      id: 'boot-dip',
      speaker: 'diplomat',
      timestamp: nowTimeStamp(),
      text: `Hi there — I'm the Diplomat. Ask me anything in plain English, whether you want to talk through an idea, get help explaining a concept, or see how this workstation works.`,
    },
    {
      id: 'boot-eng',
      speaker: 'engineer',
      timestamp: nowTimeStamp(),
      text: `Engineer ready. Tell me what widget to build (like "make a paint app" or "build a mario game"), or try /tile, /recombine, /emit cpp, /gguf, or /help.`,
    },
  ];
}

const ENGINEER_TRIGGERS = [
  'generate hwa',
  'spawn hwa',
  'emit',
  'create a ',
  'create an ',
  'build a ',
  'build an ',
  'make a ',
  'make an ',
  'make me ',
  'spawn ',
  'generate ',
  'paint app',
  'text editor',
  'notepad',
  'graph calc',
  'calculator',
  'mario',
  'platformer',
  'html editor',
  'markup editor',
  'image editor',
  'gridcraft',
  '6nf',
  'artcraft',
  'mandala',
  'meshcraft',
  'nucleous',
  'tile',
  'recombine',
  'clear hwa',
  'c++',
  'cpp',
  'hpp',
  'header file',
  'source code',
];

function isEngineerIntent(lower: string): boolean {
  if (lower.startsWith('/')) return true;
  if (ENGINEER_TRIGGERS.some((t) => lower.includes(t))) return true;
  if (/\b(hwa|fb0|blitter|framebuffer|codegen|compile)\b/.test(lower) && /\b(make|build|create|emit|spawn|show|generate|write|code|tile|clear|remove|list)\b/.test(lower)) {
    return true;
  }
  return false;
}

function detectCodeLang(lower: string): HwaCodeLang {
  if (lower.includes('hpp') || lower.includes('header')) return 'hpp';
  if (lower.includes('typescript') || /\bts\b/.test(lower) || lower.includes('.ts')) return 'ts';
  return 'cpp';
}

function findTargetHwa(forge: Fb0HwaForgeState, lower: string): HwaInstance | null {
  for (const hwa of forge.hwas) {
    if (
      lower.includes(hwa.symbolName.toLowerCase()) ||
      lower.includes(hwa.archetype.replace('_', ' ')) ||
      lower.includes(hwa.archetype)
    ) {
      return hwa;
    }
  }
  return (
    forge.hwas.find((h) => h.id === forge.activeHwaId) ??
    forge.hwas[forge.hwas.length - 1] ??
    null
  );
}

function generateDiplomatReply(input: string, forge: Fb0HwaForgeState, turnCount: number): string {
  const text = input.trim();
  const lower = text.toLowerCase();

  // Direct greetings
  if (/^(hi|hey|hello|good\s+(morning|afternoon|evening)|yo|sup|greetings)\b/.test(lower)) {
    return turnCount <= 1
      ? `Hey! Good to talk with you. Everything here is running smoothly — we have ${forge.hwas.length} live ${forge.hwas.length === 1 ? 'widget' : 'widgets'} on /dev/fb0 right now. What's on your mind today?`
      : `Hey again! Still right here and following along. Want to chat about something new, or build another widget with the Engineer?`;
  }

  // How are you / status
  if (/\b(how are you|how's it going|how is it going|doing ok|what's up|whats up)\b/.test(lower)) {
    return `I'm doing great, thanks for asking. Both the Diplomat and Engineer shards are loaded in Frontal RW (${MIN_GGUF_TOTAL_MB} MB total), and the standing wave is steady inside BAN3 bounds. How is your day going so far?`;
  }

  // Who are you / what can you do
  if (/\b(who are you|what are you|what can you do|introduce yourself|your name)\b/.test(lower)) {
    return `I'm the Diplomat half of this workstation. My job is to talk clearly in plain, everyday English — explain ideas, brainstorm with you, or help organize your thoughts. Right next to me is the Engineer, who turns simple descriptions into live widgets on the /dev/fb0 screen and writes their C++, header, or TypeScript code.`;
  }

  // Explain /dev/fb0 or HWA
  if (/\b(dev\/fb0|fb0|framebuffer|hwa|widget)\b/.test(lower)) {
    return `Think of /dev/fb0 as a shared 384×384 digital chalkboard. The green and amber pulses underneath are the live standing wave reacting to every keystroke you type. Whenever the Engineer creates an HWA — short for a lightweight Hardware Widget Application — it gets drawn right on top of that chalkboard so you can drag it around, tile it neatly, or export its code.`;
  }

  // Explain GGUF / BAN3 / Q16 / standing wave
  if (/\b(gguf|model|shard|tensor|weights|quant)\b/.test(lower)) {
    return `The minimum GGUF set here holds three compact pieces totaling ${MIN_GGUF_TOTAL_MB} MB: a shared vocab bridge (${MIN_GGUF_SET[0].sizeMB} MB), my high-school-level English conversation shard (${MIN_GGUF_SET[1].sizeMB} MB), and the Engineer's simple HWA generator shard (${MIN_GGUF_SET[2].sizeMB} MB). Since we're running inside a web browser, those shards are tracked honestly as a simulated manifest with deterministic math instead of loading local hard-drive files.`;
  }

  if (/\b(ban3|q16|fixed[- ]point|clamp)\b/.test(lower)) {
    return `BAN3 is basically a safety guardrail for numbers. Instead of letting calculations spiral out of control to infinity, every signal stays clamped between -0x7000 and +0x7000 in fixed-point math. That keeps the whole system predictable, calm, and easy to verify.`;
  }

  if (/\b(standing wave|wave|phase|converse)\b/.test(lower)) {
    return `The standing wave mixes what you type (the forward wave, ψ⁺) with the system's reflection (ψ⁻). As you type below, you can actually watch the 8×8 grid on /dev/fb0 pulse in real time. Pressing Send locks that moment in like saving a chord progression.`;
  }

  // Gratitude / farewell
  if (/\b(thanks|thank you|thx|appreciate)\b/.test(lower)) {
    return `You're very welcome! Anytime you want to think through a question or spin up a quick widget, just type it in.`;
  }

  if (/\b(bye|goodbye|see ya|goodnight|later)\b/.test(lower)) {
    return `Take care! Everything stays right here on /dev/fb0 whenever you come back.`;
  }

  // Feelings / advice / everyday topics
  if (/\b(stressed|tired|overwhelmed|stuck|confused|frustrated|hard day)\b/.test(lower)) {
    return `That sounds tough, and it makes sense to feel that way when a lot is piled up at once. Usually the easiest move is to shrink the problem down to one small step you can finish in five minutes. What's the one piece that feels most annoying right now?`;
  }

  if (/\b(happy|excited|awesome|cool|great|love|nice|good)\b/.test(lower)) {
    return `Love to hear that! Momentum makes everything twice as fun. If you want to build on that energy, we can test out a fresh idea or ask the Engineer to put something new on /dev/fb0.`;
  }

  if (/\b(weather|time|day|today)\b/.test(lower)) {
    const now = new Date();
    return `I don't have a live weather feed in this offline browser setup, so I can't peek outside your window. I can tell you the local clock reads ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} on ${now.toLocaleDateString()}. Want to work on something inside the workstation?`;
  }

  // Math / science / school-level explanations
  if (/\b(photosynthesis)\b/.test(lower)) {
    return `Photosynthesis is how plants make their own food using sunlight. They take in carbon dioxide from the air and water through their roots, then use chlorophyll in their leaves to turn that into glucose (sugar) and release oxygen back out.`;
  }

  if (/\b(gravity|orbit|planet)\b/.test(lower)) {
    return `Gravity is the pull between any two objects that have mass — the bigger the mass, the stronger the pull. Planets stay in orbit because they're moving sideways fast enough that as gravity pulls them toward the Sun, they keep curving around it instead of falling straight in.`;
  }

  if (/\b(pythagor|triangle|hypotenuse)\b/.test(lower)) {
    return `The Pythagorean theorem says that in a right triangle, a² + b² = c², where c is the longest side across from the right angle. So if the two shorter sides are 3 and 4, then 9 + 16 = 25, and the longest side is 5.`;
  }

  if (/\b(democracy|constitution|history|essay|write|paragraph|summary)\b/.test(lower)) {
    return `That's a solid topic to break down clearly. A reliable high-school-level structure is simple: state your main claim in one clear sentence, back it up with two concrete examples or facts, and wrap up by explaining why it matters. If you paste the exact prompt or notes, I can help you tighten the wording right here.`;
  }

  // Questions starting with why/how/what/can you/should
  if (/\?$/.test(text) || /^(what|why|how|when|where|who|can|could|should|do|does|is|are)\b/i.test(text)) {
    const keywords = text
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !['what', 'when', 'where', 'with', 'that', 'this', 'from', 'have', 'about', 'would', 'could', 'should'].includes(w.toLowerCase()))
      .slice(0, 3);
    const topic = keywords.length > 0 ? keywords.join(', ') : 'that question';
    return `Good question about ${topic}. In plain terms, the clearest way to look at it is to separate what is definitely true from what we are still guessing, then test the simplest case first. Since I'm running offline on the compact high-school conversation shard (no live web search), give me a bit more detail on what you're trying to decide and I'll walk through the reasoning step by step with you.`;
  }

  // Natural conversational echo for general statements
  const cleaned = text.replace(/\s+/g, ' ').slice(0, 90);
  const rotated = [
    `I hear you — "${cleaned}." That makes sense to think about. If you want to unpack the details or compare two options, tell me what matters most to you here.`,
    `Got it. When you say "${cleaned}," are you hoping to explore the idea in conversation, or should I hand it over to the Engineer to build a simple widget on /dev/fb0?`,
    `Makes sense! I'm following you on "${cleaned}." What would be the most helpful next step from here?`,
  ];
  return rotated[turnCount % rotated.length];
}

export function processFb0ConsoleInput(
  rawInput: string,
  roleMode: ConsoleRoleMode,
  forge: Fb0HwaForgeState,
  turnCount: number
): ProcessConsoleResult {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const nextTurnCount = turnCount + 1;

  if (!input) {
    return {
      speaker: 'system',
      reply: 'Type a message for the Diplomat or a build command for the Engineer.',
      nextForge: forge,
      nextTurnCount,
    };
  }

  // Slash commands always handled deterministically
  if (lower === '/help' || lower === 'help') {
    return {
      speaker: 'system',
      reply:
        'Commands: /gguf (show minimum GGUF set), /hwas (list active widgets), /tile (arrange cleanly on /dev/fb0), /recombine (merge top 2 HWAs), /emit [cpp|hpp|ts] (show source code), /mode [wave_and_hwa|hwa_only|wave_only], /clear (remove all HWAs). Or just chat naturally with the Diplomat, or say "make a mario game" / "build a calculator" for the Engineer.',
      nextForge: forge,
      nextTurnCount,
    };
  }

  if (lower === '/gguf' || lower === 'gguf') {
    const lines = MIN_GGUF_SET.map(
      (s) => `• ${s.filename} (${s.sizeMB} MB, ${s.quant}, ${s.tensorNames.length} tensors) — ${s.capability} [${s.level}]`
    ).join('\n');
    return {
      speaker: 'system',
      reply: `Minimum GGUF Set (${MIN_GGUF_TOTAL_MB} MB · ${MIN_GGUF_TOTAL_TENSORS} canonical tensors):\n${lines}`,
      nextForge: forge,
      nextTurnCount,
    };
  }

  if (lower === '/hwas' || lower === 'list hwas' || lower === 'list widgets') {
    if (forge.hwas.length === 0) {
      return {
        speaker: 'engineer',
        reply: 'No HWAs mounted on /dev/fb0 right now. Try "make a paint app" or "spawn a calculator".',
        nextForge: forge,
        nextTurnCount,
      };
    }
    const list = [...forge.hwas]
      .sort((a, b) => a.slot - b.slot)
      .map((h) => `• ${h.slot === 0 ? 'HOLON_1' : `SLOT_${h.slot}`}: ${h.symbolName} (${h.w}×${h.h} @ ${h.x},${h.y}, seal ${formatSealHex(h.seal)})`)
      .join('\n');
    return {
      speaker: 'engineer',
      reply: `Active /dev/fb0 HWAs (${forge.hwas.length}/8):\n${list}`,
      nextForge: forge,
      nextTurnCount,
    };
  }

  if (lower === '/tile' || lower === 'tile' || lower === 'tile hwas') {
    const nextForge = tileHwasOnFb0(forge);
    return {
      speaker: 'engineer',
      reply: nextForge.lastEvent,
      nextForge,
      nextTurnCount,
    };
  }

  if (lower === '/recombine' || lower === 'recombine' || lower.startsWith('recombine ')) {
    if (forge.hwas.length < 2) {
      return {
        speaker: 'engineer',
        reply: 'Need at least 2 active HWAs on /dev/fb0 to recombine. Spawn another one first.',
        nextForge: forge,
        nextTurnCount,
      };
    }
    const top = [...forge.hwas].sort((a, b) => b.z - a.z).slice(0, 2);
    const nextForge = recombineHwas(forge, top[0].id, top[1].id);
    const child = nextForge.hwas[nextForge.hwas.length - 1];
    return {
      speaker: 'engineer',
      reply: `Recombined ${top[0].symbolName} + ${top[1].symbolName} → ${child.symbolName} (${formatSealHex(child.seal)}).`,
      nextForge,
      codeLang: 'cpp',
      emittedCode: emitHwaBundleCode(child, 'cpp'),
      emittedFilename: `${child.symbolName.toLowerCase()}.cpp`,
      spawnedHwaSymbol: child.symbolName,
      nextTurnCount,
    };
  }

  if (lower === '/clear' || lower === 'clear hwas') {
    const nextForge = clearAllHwas(forge);
    return {
      speaker: 'engineer',
      reply: nextForge.lastEvent,
      nextForge,
      nextTurnCount,
    };
  }

  if (lower.startsWith('/mode ')) {
    const target = lower.slice(6).trim();
    const map: Record<string, Fb0CompositorMode> = {
      wave_and_hwa: 'wave_and_hwa',
      both: 'wave_and_hwa',
      hwa_only: 'hwa_only',
      hwa: 'hwa_only',
      wave_only: 'wave_only',
      wave: 'wave_only',
    };
    const mode = map[target];
    if (!mode) {
      return {
        speaker: 'system',
        reply: 'Usage: /mode wave_and_hwa | hwa_only | wave_only',
        nextForge: forge,
        nextTurnCount,
      };
    }
    return {
      speaker: 'engineer',
      reply: `Switched /dev/fb0 compositor mode to ${mode}.`,
      nextForge: setCompositorMode(forge, mode),
      nextTurnCount,
    };
  }

  // Decide speaker based on explicit mode or auto intent routing
  const routeToEngineer =
    roleMode === 'engineer' || (roleMode === 'auto' && isEngineerIntent(lower));

  if (!routeToEngineer) {
    return {
      speaker: 'diplomat',
      reply: generateDiplomatReply(input, forge, turnCount),
      nextForge: forge,
      nextTurnCount,
    };
  }

  // Engineer: emit code for existing HWA without spawning if user explicitly only asked to emit/show code
  const isPureEmit =
    lower.startsWith('/emit') ||
    (/\b(emit|export|show code|print code|get code)\b/.test(lower) &&
      !/\b(make|build|create|spawn|generate|new)\b/.test(lower));

  if (isPureEmit) {
    const target = findTargetHwa(forge, lower);
    if (!target) {
      return {
        speaker: 'engineer',
        reply: 'No HWA is mounted on /dev/fb0 yet. Try "make a calculator" first.',
        nextForge: forge,
        nextTurnCount,
      };
    }
    const lang = detectCodeLang(lower);
    const ext = lang === 'hpp' ? '_organ.hpp' : lang === 'ts' ? '.ts' : '.cpp';
    return {
      speaker: 'engineer',
      reply: `Emitted ${target.symbolName}${ext} (slot ${target.slot}${target.slot === 0 ? ' · HOLON_1' : ''}, seal ${formatSealHex(target.seal)}, BAN3 ±0x7000).`,
      nextForge: forge,
      codeLang: lang,
      emittedCode: emitHwaBundleCode(target, lang),
      emittedFilename: `${target.symbolName.toLowerCase()}${ext}`,
      nextTurnCount,
    };
  }

  // Engineer: generate & emit a new simple HWA onto /dev/fb0
  const cleanedIntent = input
    .replace(/^(please\s+)?(can you\s+)?(generate|spawn|build|create|make|write)\s+(me\s+)?(a\s+|an\s+|the\s+)?(simple\s+)?(hwa\s+)?(for\s+)?/i, '')
    .trim();
  const spawnPrompt = cleanedIntent.length > 0 ? cleanedIntent : input;
  const lang = detectCodeLang(lower);
  const ext = lang === 'hpp' ? '_organ.hpp' : lang === 'ts' ? '.ts' : '.cpp';

  const nextForge = generateHwaOnFb0(forge, spawnPrompt);
  const spawned = nextForge.hwas[nextForge.hwas.length - 1];

  return {
    speaker: 'engineer',
    reply: `Built and mounted ${spawned.symbolName} on /dev/fb0 at (${spawned.x}, ${spawned.y}), size ${spawned.w}×${spawned.h}, slot ${spawned.slot}${spawned.slot === 0 ? ' (HOLON_1)' : ''}, seal ${formatSealHex(spawned.seal)}. Emitted ${ext} below.`,
    nextForge,
    codeLang: lang,
    emittedCode: emitHwaBundleCode(spawned, lang),
    emittedFilename: `${spawned.symbolName.toLowerCase()}${ext}`,
    spawnedHwaSymbol: spawned.symbolName,
    nextTurnCount,
  };
}
