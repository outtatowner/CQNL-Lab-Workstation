/**
 * minGgufSet.ts
 * 4dOS GGUF Specialist Catalog, AI Studio Cloud Run Deployment Sweet-Spot
 * Profiles, and deterministic client-side text I/O router for:
 *  - Diplomat Sovereign (fluent high-school English + optional Socratic rhetoric)
 *  - Engineer Burns (simple HWA generation + optional SwRast/Ray4 & Qt/WASM)
 *  - 4dOS Quantum/6NF verifier (optional Quadbit H4/CX4, QEC, 6NF & PCR enclave)
 *
 * Honest boundary:
 *  Browser cannot mount local NVMe .gguf binary files or probe host container
 *  RAM/CPU. Deployment profiles model the target AI Studio Cloud Run envelope
 *  (1–2 vCPU, 1–2 GiB RAM) alongside deterministic Q16/BAN3 browser handlers.
 *  Zero external LLM API calls.
 */

import { Q8_BAN3, q8ClampBan3, fnv1a32Bytes } from './cqnlMath';
import {
  DualHolonState,
  canAppendToFrontal,
  classifyTensorOrgan,
  OrganRole,
} from './stormRedux';
import {
  Fb0Bounds,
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

export type GgufShardId =
  | 'vocab-bridge'
  | 'diplomat-hs-en'
  | 'diplomat-rhetoric'
  | 'engineer-hwa-simple'
  | 'engineer-fb0-swrast'
  | 'engineer-qt-wasm'
  | 'fourdos-quantum-6nf';

export type GgufProfileId = 'minimum' | 'sweet_spot' | 'conv_focus' | 'max_4dos';

export interface MinGgufShardSpec {
  id: GgufShardId;
  filename: string;
  roleOwner: 'shared' | 'diplomat' | 'engineer' | '4dos';
  capability: string;
  level: string;
  quant: 'Q8_0' | 'Q5_K_M' | 'Q4_K_M';
  sizeMB: number;
  layers: number;
  contextTokens: number;
  tensorNames: readonly string[];
  roleBreakdown: Partial<Record<OrganRole, number>>;
}

export interface GgufProfileSpec {
  id: GgufProfileId;
  label: string;
  shortLabel: string;
  description: string;
  shardIds: readonly GgufShardId[];
  recommendedVcpu: string;
  recommendedRamMB: number;
  headroomNote: string;
}

export const AI_STUDIO_ENVELOPE = {
  runtime: 'AI Studio Cloud Run (nominal target)',
  vcpuRange: '1–2 vCPU',
  containerRamMB: 2048,
  safeGgufBudgetMB: 1536, // Leaves ~512 MB for OS/Node/Vite/runtime overhead
  sweetSpotRamMB: 882,
  browserPoolNote: 'Actual browser heap holds compact Q8 Int16Array pools (zero NVMe binary mmap).',
} as const;

function buildLayerTensors(layerCount: number, includeVisionPatch = false, includeSsm = false): string[] {
  const names: string[] = ['token_embd.weight'];
  if (includeVisionPatch) {
    names.push('v.blk.0.patch_embed.weight');
    names.push('v.blk.0.attn_q.weight');
    names.push('v.blk.0.attn_out.weight');
  }
  if (includeSsm) {
    names.push('blk.0.ssm_a', 'blk.0.ssm_dt', 'blk.0.ssm_in', 'blk.0.ssm_out');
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

const DIPLOMAT_TENSORS = buildLayerTensors(12, false, false);
const RHETORIC_TENSORS = buildLayerTensors(14, false, false);
const ENGINEER_TENSORS = buildLayerTensors(8, true, false);
const SWRAST_TENSORS = buildLayerTensors(10, true, false);
const QT_WASM_TENSORS = buildLayerTensors(9, false, false);
const FOURDOS_TENSORS = buildLayerTensors(6, false, true);

export const GGUF_CATALOG: ReadonlyArray<MinGgufShardSpec> = [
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
    id: 'diplomat-rhetoric',
    filename: 'diplomat-rhetoric-socratic-q4_k_m.gguf',
    roleOwner: 'diplomat',
    capability: 'Socratic essays, synthesis & clarity',
    level: 'College / technical briefing',
    quant: 'Q4_K_M',
    sizeMB: 312,
    layers: 14,
    contextTokens: 8192,
    tensorNames: RHETORIC_TENSORS,
    roleBreakdown: summarizeRoles(RHETORIC_TENSORS),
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
  {
    id: 'engineer-fb0-swrast',
    filename: 'engineer-fb0-swrast-ray4-q4_k_m.gguf',
    roleOwner: 'engineer',
    capability: '/dev/fb0 SwRast, Ray4 & HWA tiling',
    level: 'Spatial raster specialist',
    quant: 'Q4_K_M',
    sizeMB: 246,
    layers: 10,
    contextTokens: 4096,
    tensorNames: SWRAST_TENSORS,
    roleBreakdown: summarizeRoles(SWRAST_TENSORS),
  },
  {
    id: 'engineer-qt-wasm',
    filename: 'engineer-qt-wasm-codegen-q5_k_m.gguf',
    roleOwner: 'engineer',
    capability: '12-lang polyglot, Qt<T> & WASM ABI',
    level: 'Freestanding compiler emit',
    quant: 'Q5_K_M',
    sizeMB: 228,
    layers: 9,
    contextTokens: 4096,
    tensorNames: QT_WASM_TENSORS,
    roleBreakdown: summarizeRoles(QT_WASM_TENSORS),
  },
  {
    id: 'fourdos-quantum-6nf',
    filename: 'fourdos-quadbit-6nf-core-q8_0.gguf',
    roleOwner: '4dos',
    capability: 'Quadbit H4/CX4, QEC & 6NF enclave',
    level: '4dOS verifier specialist',
    quant: 'Q8_0',
    sizeMB: 148,
    layers: 6,
    contextTokens: 4096,
    tensorNames: FOURDOS_TENSORS,
    roleBreakdown: summarizeRoles(FOURDOS_TENSORS),
  },
];

export const GGUF_PROFILES: ReadonlyArray<GgufProfileSpec> = [
  {
    id: 'sweet_spot',
    label: '4dOS Sweet Spot',
    shortLabel: 'Sweet Spot',
    description: 'Balanced Diplomat HS-EN + Engineer HWA + SwRast/Ray4 + 4dOS Quadbit/6NF inside 900 MB budget.',
    shardIds: ['vocab-bridge', 'diplomat-hs-en', 'engineer-hwa-simple', 'engineer-fb0-swrast', 'fourdos-quantum-6nf'],
    recommendedVcpu: '1–2 vCPU',
    recommendedRamMB: 1536,
    headroomNote: '~654 MB headroom inside 1.5 GB safe target (43% of 2 GB Frontal ceiling).',
  },
  {
    id: 'minimum',
    label: 'Minimum Set',
    shortLabel: 'Minimum',
    description: 'Lean baseline: vocab bridge + Diplomat HS-EN + Engineer simple HWA emitter.',
    shardIds: ['vocab-bridge', 'diplomat-hs-en', 'engineer-hwa-simple'],
    recommendedVcpu: '1 vCPU',
    recommendedRamMB: 1024,
    headroomNote: 'Ultra-safe deployment with ~1,048 MB headroom under 1.5 GB safe target.',
  },
  {
    id: 'conv_focus',
    label: 'Conversational Mix',
    shortLabel: 'Conv Mix',
    description: 'Adds Socratic rhetoric shard for deeper essays, explanations, and dialogue alongside simple HWA.',
    shardIds: ['vocab-bridge', 'diplomat-hs-en', 'diplomat-rhetoric', 'engineer-hwa-simple'],
    recommendedVcpu: '1–2 vCPU',
    recommendedRamMB: 1536,
    headroomNote: '~736 MB headroom inside 1.5 GB safe target.',
  },
  {
    id: 'max_4dos',
    label: 'Full 4dOS Stack',
    shortLabel: 'Max 4dOS',
    description: 'All 7 specialist shards (Rhetoric, SwRast/Ray4, Qt/WASM, Quadbit/6NF) within the 2 GB ceiling.',
    shardIds: [
      'vocab-bridge',
      'diplomat-hs-en',
      'diplomat-rhetoric',
      'engineer-hwa-simple',
      'engineer-fb0-swrast',
      'engineer-qt-wasm',
      'fourdos-quantum-6nf',
    ],
    recommendedVcpu: '2 vCPU',
    recommendedRamMB: 2048,
    headroomNote: '~114 MB headroom under 1.5 GB safe budget · ~626 MB under 2 GB Frontal max.',
  },
];

// Backwards-compatible exports for the minimum 3-shard set
export const MIN_GGUF_SET: ReadonlyArray<MinGgufShardSpec> = GGUF_CATALOG.filter((s) =>
  ['vocab-bridge', 'diplomat-hs-en', 'engineer-hwa-simple'].includes(s.id)
);
export const MIN_GGUF_TOTAL_MB = MIN_GGUF_SET.reduce((acc, s) => acc + s.sizeMB, 0); // 488 MB
export const MIN_GGUF_TOTAL_TENSORS = MIN_GGUF_SET.reduce((acc, s) => acc + s.tensorNames.length, 0);

export function getProfileSpec(profileId: GgufProfileId): GgufProfileSpec {
  return GGUF_PROFILES.find((p) => p.id === profileId) ?? GGUF_PROFILES[0];
}

export function getProfileShards(profileId: GgufProfileId): MinGgufShardSpec[] {
  const spec = getProfileSpec(profileId);
  return GGUF_CATALOG.filter((s) => spec.shardIds.includes(s.id));
}

export interface MinGgufMountStatus {
  profileId: GgufProfileId;
  profileLabel: string;
  mountedShardIds: GgufShardId[];
  totalMB: number;
  tensorCount: number;
  budgetPct: number;
  diplomatReady: boolean;
  rhetoricReady: boolean;
  engineerReady: boolean;
  swrastReady: boolean;
  qtWasmReady: boolean;
  fourDosReady: boolean;
  vocabReady: boolean;
  lastMountNote: string;
}

export function populateGgufProfile(
  dh: DualHolonState,
  profileId: GgufProfileId = 'sweet_spot'
): MinGgufMountStatus {
  const profile = getProfileSpec(profileId);
  const shards = getProfileShards(profileId);
  const neededMB = shards.reduce((acc, s) => acc + s.sizeMB, 0);
  const tensorCount = shards.reduce((acc, s) => acc + s.tensorNames.length, 0);
  const baselineMB = 64;

  // Check against FrontalMaxRamMB (unless 0 = unlimited NVMe)
  const effectiveMax = dh.frontalMaxRamMB;
  if (effectiveMax !== 0 && baselineMB + neededMB > effectiveMax && !canAppendToFrontal(dh, Math.max(0, baselineMB + neededMB - dh.frontal.sizeMB))) {
    return {
      profileId,
      profileLabel: profile.label,
      mountedShardIds: [],
      totalMB: dh.frontal.sizeMB,
      tensorCount: 0,
      budgetPct: Math.min(100, Math.round((dh.frontal.sizeMB / AI_STUDIO_ENVELOPE.safeGgufBudgetMB) * 100)),
      diplomatReady: false,
      rhetoricReady: false,
      engineerReady: false,
      swrastReady: false,
      qtWasmReady: false,
      fourDosReady: false,
      vocabReady: false,
      lastMountNote: `Quota blocked: ${profile.label} requires ${baselineMB + neededMB} MB (limit ${effectiveMax} MB).`,
    };
  }

  // Deterministic Q8 weight fold per mounted shard, strictly clamped to ±BAN3
  let seed = 0x46554747; // 'GGUF'
  for (let sIdx = 0; sIdx < shards.length; sIdx++) {
    const shard = shards[sIdx];
    seed = Math.imul(seed ^ (shard.sizeMB + sIdx * 131), 0x01000193) >>> 0;
    for (let i = 0; i < dh.frontal.weightsQ8.length; i++) {
      const bias = ((seed >>> (i % 16)) & 0x0f) - 8;
      const stride = (i + sIdx * 17) % 5 === 0 ? bias : 0;
      dh.frontal.weightsQ8[i] = q8ClampBan3(dh.frontal.weightsQ8[i] + stride);
    }
  }
  for (let i = 0; i < dh.frontal.weightsQ8.length; i++) {
    dh.frontal.weightsQ8[i] = q8ClampBan3(Math.max(-Q8_BAN3, Math.min(Q8_BAN3, dh.frontal.weightsQ8[i])));
  }

  const bytes = new Uint8Array(
    dh.frontal.weightsQ8.buffer,
    dh.frontal.weightsQ8.byteOffset,
    dh.frontal.weightsQ8.byteLength
  );
  dh.frontal.sizeMB = baselineMB + neededMB;
  dh.frontal.writeCount += shards.length;
  dh.frontal.lastHash = fnv1a32Bytes(bytes, 0xba4351e2);

  const ids = shards.map((s) => s.id);
  const budgetPct = Math.round((neededMB / AI_STUDIO_ENVELOPE.safeGgufBudgetMB) * 100);
  dh.lastOpNote = `GGUF profile "${profile.label}" loaded (${shards.length} shards · ${neededMB} MB / ${AI_STUDIO_ENVELOPE.safeGgufBudgetMB} MB budget · ${tensorCount} tensors). Infinity ${dh.infinity.mapping} untouched.`;

  return {
    profileId,
    profileLabel: profile.label,
    mountedShardIds: ids,
    totalMB: neededMB,
    tensorCount,
    budgetPct,
    diplomatReady: ids.includes('diplomat-hs-en'),
    rhetoricReady: ids.includes('diplomat-rhetoric'),
    engineerReady: ids.includes('engineer-hwa-simple'),
    swrastReady: ids.includes('engineer-fb0-swrast'),
    qtWasmReady: ids.includes('engineer-qt-wasm'),
    fourDosReady: ids.includes('fourdos-quantum-6nf'),
    vocabReady: ids.includes('vocab-bridge'),
    lastMountNote: dh.lastOpNote,
  };
}

export function populateMinGgufSet(dh: DualHolonState): MinGgufMountStatus {
  return populateGgufProfile(dh, 'minimum');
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
  requestedProfileId?: GgufProfileId;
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

export function createInitialConsoleMessages(
  forge: Fb0HwaForgeState,
  status?: MinGgufMountStatus
): ConsoleMessage[] {
  const profileLabel = status?.profileLabel ?? 'Minimum Set';
  const mb = status?.totalMB ?? MIN_GGUF_TOTAL_MB;
  const tensors = status?.tensorCount ?? MIN_GGUF_TOTAL_TENSORS;
  const shardCount = status?.mountedShardIds.length ?? MIN_GGUF_SET.length;
  const names = forge.hwas.map((h) => (h.slot === 0 ? `HOLON_1 (${h.symbolName})` : h.symbolName)).join(', ');

  return [
    {
      id: 'boot-sys',
      speaker: 'system',
      timestamp: nowTimeStamp(),
      text: `Console HWA folded inside screen-sized /dev/fb0 · Profile "${profileLabel}" (${shardCount} shards · ${mb} MB · ${tensors} tensors). Mounted HWAs: ${names || 'none'}.`,
    },
    {
      id: 'boot-dip',
      speaker: 'diplomat',
      timestamp: nowTimeStamp(),
      text: `Hi — I'm the Diplomat running inside this draggable HWA window. Chat with me in plain English anytime, or drag my title bar anywhere across /dev/fb0.`,
    },
    {
      id: 'boot-eng',
      speaker: 'engineer',
      timestamp: nowTimeStamp(),
      text: `Engineer ready. Ask me to build/emit a widget (e.g. "build a mario game", "make a 6NF grid"), or try /tile, /recombine, /emit cpp, /4dos, /profile max_4dos, or /help.`,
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
      hwa.archetype !== 'console_io' &&
      (lower.includes(hwa.symbolName.toLowerCase()) ||
        lower.includes(hwa.archetype.replace('_', ' ')) ||
        lower.includes(hwa.archetype))
    ) {
      return hwa;
    }
  }
  const active = forge.hwas.find((h) => h.id === forge.activeHwaId && h.archetype !== 'console_io');
  if (active) return active;
  return [...forge.hwas].reverse().find((h) => h.archetype !== 'console_io') ?? forge.hwas[0] ?? null;
}

function generateDiplomatReply(
  input: string,
  forge: Fb0HwaForgeState,
  turnCount: number,
  status?: MinGgufMountStatus
): string {
  const text = input.trim();
  const lower = text.toLowerCase();
  const activeMb = status?.totalMB ?? MIN_GGUF_TOTAL_MB;
  const activeLabel = status?.profileLabel ?? 'Minimum Set';
  const hasRhetoric = Boolean(status?.rhetoricReady);

  if (/^(hi|hey|hello|good\s+(morning|afternoon|evening)|yo|sup|greetings)\b/.test(lower)) {
    return turnCount <= 1
      ? `Hey! Good to talk with you. I'm sitting right inside /dev/fb0 as a live HWA window alongside ${Math.max(0, forge.hwas.length - 1)} other ${forge.hwas.length - 1 === 1 ? 'widget' : 'widgets'}. What's on your mind?`
      : `Hey again! Still right here on /dev/fb0. Want to talk something through, or have the Engineer build another widget?`;
  }

  if (/\b(how are you|how's it going|how is it going|doing ok|what's up|whats up)\b/.test(lower)) {
    return `Doing great, thanks for asking. We're on the "${activeLabel}" profile (${activeMb} MB / ${AI_STUDIO_ENVELOPE.safeGgufBudgetMB} MB safe budget), and every Q16 register is calm inside BAN3 bounds. How's your day going?`;
  }

  if (/\b(who are you|what are you|what can you do|introduce yourself|your name)\b/.test(lower)) {
    return `I'm the Diplomat, folded right inside /dev/fb0 as HOLON_HWA__TEXT_IO_CONSOLE. I handle everyday English conversation, explanations, and writing${hasRhetoric ? ' — plus Socratic structure since the rhetoric shard is loaded' : ''}. Beside me in the same console is the Engineer, who builds live widgets on the screen and emits their code.`;
  }

  if (/\b(dev\/fb0|fb0|framebuffer|hwa|widget)\b/.test(lower)) {
    return `/dev/fb0 is now the full-screen canvas right under the header. Everything you see — including this very text I/O console — is an HWA window sitting over the 8×8 standing wave. You can drag any title bar, tile windows side by side, or ask the Engineer to build and export more.`;
  }

  if (/\b(gguf|model|shard|tensor|weights|quant|sweet spot|profile|ai studio)\b/.test(lower)) {
    return `Right now we're running "${activeLabel}" (${activeMb} MB nominal out of a ${AI_STUDIO_ENVELOPE.safeGgufBudgetMB} MB safe Cloud Run target). The sweet spot balances fluent English conversation with HWA raster and 4dOS specialist shards while keeping ~${Math.max(0, AI_STUDIO_ENVELOPE.safeGgufBudgetMB - activeMb)} MB headroom for runtime overhead. Click the GGUF button in my header to switch profiles anytime.`;
  }

  if (/\b(4dos|quadbit|qec|6nf|enclave|wasm)\b/.test(lower)) {
    return `4dOS is the deterministic core underneath this workstation: signed Quadbit gates (H4, RZ4, CX4), BAN3-clamped fixed-point math, a monotonic 6NF ledger, and freestanding WASM codegen. ${status?.fourDosReady ? 'The Quadbit/6NF specialist shard is currently loaded in Frontal RW.' : 'Switch to Sweet Spot or Max 4dOS if you want to mount the Quadbit/6NF specialist shard.'}`;
  }

  if (/\b(ban3|q16|fixed[- ]point|clamp)\b/.test(lower)) {
    return `BAN3 is a numeric guardrail: every signal stays strictly between -0x7000 and +0x7000 in Q16.16 fixed-point math. That stops runaway values and keeps every frame predictable.`;
  }

  if (/\b(standing wave|wave|phase|converse)\b/.test(lower)) {
    return `The 8×8 phosphor grid behind every HWA is the standing wave combining what you type (ψ⁺) with the system's reflection (ψ⁻). As you type below, watch the whole screen ripple live.`;
  }

  if (/\b(thanks|thank you|thx|appreciate)\b/.test(lower)) {
    return `You're welcome! Always happy to help talk something through or pass a build idea to the Engineer.`;
  }

  if (/\b(bye|goodbye|see ya|goodnight|later)\b/.test(lower)) {
    return `Take care! All your HWAs stay right here on /dev/fb0 whenever you come back.`;
  }

  if (/\b(stressed|tired|overwhelmed|stuck|confused|frustrated|hard day)\b/.test(lower)) {
    return `That sounds rough, and it makes complete sense to feel worn out when several things pile up. The easiest reset is usually picking one small piece you can finish in five minutes. What's the one thing bugging you most right now?`;
  }

  if (/\b(happy|excited|awesome|cool|great|love|nice|good)\b/.test(lower)) {
    return `Love to hear that! Want to ride that momentum and brainstorm something new, or have the Engineer spin up a fresh HWA on /dev/fb0?`;
  }

  if (/\b(photosynthesis)\b/.test(lower)) {
    return `Photosynthesis is how plants turn sunlight into food: leaves absorb CO₂ and roots pull up water, chlorophyll captures light energy, and the plant produces glucose (sugar) while releasing oxygen.`;
  }

  if (/\b(gravity|orbit|planet)\b/.test(lower)) {
    return `Gravity is the pull between any two objects with mass — bigger mass means stronger pull. Planets stay in orbit because their sideways speed keeps them falling *around* the Sun instead of straight into it.`;
  }

  if (/\b(pythagor|triangle|hypotenuse)\b/.test(lower)) {
    return `In a right triangle, a² + b² = c², where c is the longest side across from the 90° angle. With sides 3 and 4, 9 + 16 = 25, so the hypotenuse is 5.`;
  }

  if (/\b(essay|write|paragraph|summary|argue|thesis)\b/.test(lower)) {
    return hasRhetoric
      ? `With the Socratic rhetoric shard loaded, here's a crisp framework: (1) state a debatable thesis in one sentence, (2) pair two concrete pieces of evidence with one counterargument you briefly address, and (3) close by answering "so what?" Paste your rough notes and I'll help tighten them.`
      : `A clear high-school structure is simple: one sentence stating your main point, two concrete examples that back it up, and a short wrap-up explaining why it matters.`;
  }

  if (/\?$/.test(text) || /^(what|why|how|when|where|who|can|could|should|do|does|is|are)\b/i.test(text)) {
    const keywords = text
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !['what', 'when', 'where', 'with', 'that', 'this', 'from', 'have', 'about', 'would', 'could', 'should'].includes(w.toLowerCase()))
      .slice(0, 3);
    const topic = keywords.length > 0 ? keywords.join(', ') : 'that question';
    return hasRhetoric
      ? `Let's examine ${topic} from first principles: separate what we know for certain from what we're assuming, test the simplest concrete case, and check what would change our mind. Tell me a bit more context and we'll reason through it step by step.`
      : `Good question about ${topic}. The clearest way through is to separate confirmed facts from guesses and test the simplest case first. Share a bit more detail and I'll walk through it with you.`;
  }

  const cleaned = text.replace(/\s+/g, ' ').slice(0, 90);
  const rotated = [
    `I hear you — "${cleaned}." Want to dig deeper into that idea, or ask the Engineer to build a widget on /dev/fb0 for it?`,
    `Got it. Thinking about "${cleaned}" — what part matters most to you right now?`,
    `Makes sense! I'm following you on "${cleaned}." Tell me where you want to take it next.`,
  ];
  return rotated[turnCount % rotated.length];
}

export function processFb0ConsoleInput(
  rawInput: string,
  roleMode: ConsoleRoleMode,
  forge: Fb0HwaForgeState,
  turnCount: number,
  options: { bounds?: Fb0Bounds; ggufStatus?: MinGgufMountStatus } = {}
): ProcessConsoleResult {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const nextTurnCount = turnCount + 1;
  const bounds = options.bounds;
  const ggufStatus = options.ggufStatus;

  if (!input) {
    return {
      speaker: 'system',
      reply: 'Type a message for the Diplomat or a build command for the Engineer.',
      nextForge: forge,
      nextTurnCount,
    };
  }

  if (lower === '/help' || lower === 'help') {
    return {
      speaker: 'system',
      reply:
        'Commands: /gguf (list active shards), /profile [sweet_spot|minimum|conv_focus|max_4dos], /4dos (deployment headroom & specialists), /hwas (list mounted windows), /tile (arrange across /dev/fb0), /recombine (merge top 2 graphical HWAs), /emit [cpp|hpp|ts], /mode [wave_and_hwa|hwa_only|wave_only], /clear (remove non-console HWAs).',
      nextForge: forge,
      nextTurnCount,
    };
  }

  if (lower === '/4dos' || lower === '4dos') {
    const label = ggufStatus?.profileLabel ?? 'Minimum Set';
    const mb = ggufStatus?.totalMB ?? MIN_GGUF_TOTAL_MB;
    const pct = Math.round((mb / AI_STUDIO_ENVELOPE.safeGgufBudgetMB) * 100);
    const activeFlags = [
      ggufStatus?.diplomatReady ? 'HS-EN' : null,
      ggufStatus?.rhetoricReady ? 'Rhetoric' : null,
      ggufStatus?.engineerReady ? 'HWA-Emit' : null,
      ggufStatus?.swrastReady ? 'SwRast/Ray4' : null,
      ggufStatus?.qtWasmReady ? 'Qt/WASM' : null,
      ggufStatus?.fourDosReady ? 'Quadbit/6NF' : null,
    ].filter(Boolean).join(', ');
    return {
      speaker: 'system',
      reply: `4dOS Profile: ${label} · ${mb} MB / ${AI_STUDIO_ENVELOPE.safeGgufBudgetMB} MB safe AI Studio budget (${pct}%) · Target: ${AI_STUDIO_ENVELOPE.vcpuRange}, ${AI_STUDIO_ENVELOPE.containerRamMB} MB RAM container · Active specialists: ${activeFlags || 'base'}.`,
      nextForge: forge,
      nextTurnCount,
    };
  }

  if (lower.startsWith('/profile ')) {
    const pid = lower.slice(9).trim() as GgufProfileId;
    const found = GGUF_PROFILES.find((p) => p.id === pid);
    if (!found) {
      return {
        speaker: 'system',
        reply: 'Usage: /profile sweet_spot | minimum | conv_focus | max_4dos',
        nextForge: forge,
        nextTurnCount,
      };
    }
    return {
      speaker: 'system',
      reply: `Switching GGUF profile to "${found.label}" — ${found.description}`,
      nextForge: forge,
      requestedProfileId: found.id,
      nextTurnCount,
    };
  }

  if (lower === '/gguf' || lower === 'gguf') {
    const activeIds = ggufStatus?.mountedShardIds ?? MIN_GGUF_SET.map((s) => s.id);
    const activeShards = GGUF_CATALOG.filter((s) => activeIds.includes(s.id));
    const totalMb = activeShards.reduce((acc, s) => acc + s.sizeMB, 0);
    const totalT = activeShards.reduce((acc, s) => acc + s.tensorNames.length, 0);
    const lines = activeShards
      .map((s) => `• ${s.filename} (${s.sizeMB} MB, ${s.quant}, ${s.tensorNames.length}t) — ${s.capability}`)
      .join('\n');
    return {
      speaker: 'system',
      reply: `Active GGUF Profile "${ggufStatus?.profileLabel ?? 'Minimum Set'}" (${activeShards.length} shards · ${totalMb} MB · ${totalT} tensors):\n${lines}`,
      nextForge: forge,
      nextTurnCount,
    };
  }

  if (lower === '/hwas' || lower === 'list hwas' || lower === 'list widgets') {
    if (forge.hwas.length === 0) {
      return {
        speaker: 'engineer',
        reply: 'No HWAs mounted on /dev/fb0 right now.',
        nextForge: forge,
        nextTurnCount,
      };
    }
    const list = [...forge.hwas]
      .sort((a, b) => a.slot - b.slot)
      .map((h) => `• ${h.slot === 0 ? 'HOLON_1' : `SLOT_${h.slot}`}: ${h.symbolName} (${h.w}×${h.h} @ ${h.x},${h.y})`)
      .join('\n');
    return {
      speaker: 'engineer',
      reply: `Active /dev/fb0 HWAs (${forge.hwas.length}/8):\n${list}`,
      nextForge: forge,
      nextTurnCount,
    };
  }

  if (lower === '/tile' || lower === 'tile' || lower === 'tile hwas') {
    const nextForge = tileHwasOnFb0(forge, bounds);
    return {
      speaker: 'engineer',
      reply: nextForge.lastEvent,
      nextForge,
      nextTurnCount,
    };
  }

  if (lower === '/recombine' || lower === 'recombine' || lower.startsWith('recombine ')) {
    const pool = [...forge.hwas].filter((h) => h.archetype !== 'console_io').sort((a, b) => b.z - a.z);
    const candidates = pool.length >= 2 ? pool.slice(0, 2) : [...forge.hwas].sort((a, b) => b.z - a.z).slice(0, 2);
    if (candidates.length < 2) {
      return {
        speaker: 'engineer',
        reply: 'Need at least 2 active HWAs on /dev/fb0 to recombine.',
        nextForge: forge,
        nextTurnCount,
      };
    }
    const nextForge = recombineHwas(forge, candidates[0].id, candidates[1].id);
    const child = nextForge.hwas[nextForge.hwas.length - 1];
    return {
      speaker: 'engineer',
      reply: `Recombined ${candidates[0].symbolName} + ${candidates[1].symbolName} → ${child.symbolName} (${formatSealHex(child.seal)}).`,
      nextForge,
      codeLang: 'cpp',
      emittedCode: emitHwaBundleCode(child, 'cpp'),
      emittedFilename: `${child.symbolName.toLowerCase()}.cpp`,
      spawnedHwaSymbol: child.symbolName,
      nextTurnCount,
    };
  }

  if (lower === '/clear' || lower === 'clear hwas') {
    const consoleHwa = forge.hwas.find((h) => h.archetype === 'console_io');
    const nextForge: Fb0HwaForgeState = consoleHwa
      ? {
          ...forge,
          hwas: [consoleHwa],
          activeHwaId: consoleHwa.id,
          lastEvent: 'Cleared all other HWAs; kept TEXT_IO_CONSOLE HWA mounted.',
        }
      : clearAllHwas(forge);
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

  const routeToEngineer =
    roleMode === 'engineer' || (roleMode === 'auto' && isEngineerIntent(lower));

  if (!routeToEngineer) {
    return {
      speaker: 'diplomat',
      reply: generateDiplomatReply(input, forge, turnCount, ggufStatus),
      nextForge: forge,
      nextTurnCount,
    };
  }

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

  const cleanedIntent = input
    .replace(/^(please\s+)?(can you\s+)?(generate|spawn|build|create|make|write)\s+(me\s+)?(a\s+|an\s+|the\s+)?(simple\s+)?(hwa\s+)?(for\s+)?/i, '')
    .trim();
  const spawnPrompt = cleanedIntent.length > 0 ? cleanedIntent : input;
  const lang = detectCodeLang(lower);
  const ext = lang === 'hpp' ? '_organ.hpp' : lang === 'ts' ? '.ts' : '.cpp';

  // Keep spawned graphical HWAs comfortably on the left side when wide screen-sized console HWA is open
  const wide = bounds && bounds.w >= 900;
  const spawnW = wide ? 300 : undefined;
  const spawnH = wide ? 220 : undefined;
  const spawnX = wide ? 24 + ((forge.hwas.length * 28) % Math.max(80, Math.floor(bounds.w * 0.35))) : undefined;
  const spawnY = wide ? 24 + ((forge.hwas.length * 24) % Math.max(80, bounds.h - 320)) : undefined;

  const nextForge = generateHwaOnFb0(forge, spawnPrompt, {
    bounds,
    w: spawnW,
    h: spawnH,
    x: spawnX,
    y: spawnY,
  });
  const spawned = nextForge.hwas[nextForge.hwas.length - 1];
  const swrastTag = ggufStatus?.swrastReady ? ' · SwRast/Ray4 linked' : '';

  return {
    speaker: 'engineer',
    reply: `Built ${spawned.symbolName} on /dev/fb0 @ (${spawned.x}, ${spawned.y}), ${spawned.w}×${spawned.h}, slot ${spawned.slot}${swrastTag}, seal ${formatSealHex(spawned.seal)}. Emitted ${ext} below.`,
    nextForge,
    codeLang: lang,
    emittedCode: emitHwaBundleCode(spawned, lang),
    emittedFilename: `${spawned.symbolName.toLowerCase()}${ext}`,
    spawnedHwaSymbol: spawned.symbolName,
    nextTurnCount,
  };
}
