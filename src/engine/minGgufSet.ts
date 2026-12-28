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
  clearNonConsoleHwas,
  dispatchHwaIoEvent,
  emitHwaBundleCode,
  ensureBeEntityHwa,
  formatSealHex,
  generateHwaOnFb0,
  hwaCodeExt,
  queryHwaAnswerSet,
  recombineHwas,
  resolveHwaStackRecursive,
  setCompositorMode,
  tileHwasOnFb0,
  validateHwaDepth3,
} from './fb0HwaForge';
import {
  normalizeSpecText,
  runDiplomatStep,
  runHwaAmalgamPipeline,
  runHwaAmalgamPipelineAsync,
  runResearcherStepAsync,
  serializeDiplomatArtifact,
  serializeProfessorArtifact,
  serializeResearcherArtifact,
} from './hwaAmalgamPipeline';
import {
  extractQualiaDefinitions,
  hasLogicalDomainKeyword,
  isQualiaOnlyUtterance,
  parseHumanLanguageSpec,
} from './humanLanguageSpec';

export type ConsoleRoleMode = 'auto' | 'diplomat' | 'engineer';
export type ConsoleSpeaker = 'user' | 'diplomat' | 'researcher' | 'professor' | 'engineer' | 'system';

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
  codeLang?: HwaCodeLang | 'json';
  emittedCode?: string;
  emittedFilename?: string;
  stepHandoffIn?: string;
  stepHandoffOut?: string;
  chainVerified?: boolean;
  spawnedHwaSymbol?: string;
}

export interface ProcessConsoleResult {
  speaker: 'diplomat' | 'researcher' | 'professor' | 'engineer' | 'system';
  reply: string;
  nextForge: Fb0HwaForgeState;
  requestedProfileId?: GgufProfileId;
  requestedNcpGraphics?: boolean;
  requestedSpeechText?: string;
  requestedSpeechMuted?: boolean;
  requestedResearchPrompt?: string;
  requestedResearchUtterances?: string[];
  codeLang?: HwaCodeLang | 'json';
  emittedCode?: string;
  emittedFilename?: string;
  stepHandoffIn?: string;
  stepHandoffOut?: string;
  chainVerified?: boolean;
  spawnedHwaSymbol?: string;
  pipelineSteps?: Array<{
    speaker: 'diplomat' | 'researcher' | 'professor' | 'engineer';
    text: string;
    codeLang?: HwaCodeLang | 'json';
    emittedCode?: string;
    emittedFilename?: string;
    stepHandoffIn?: string;
    stepHandoffOut?: string;
    chainVerified?: boolean;
  }>;
  nextSpecHistory?: string[];
  nextLastSpecContext?: string;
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
  'hwa <',
  'query hwa',
  'factum',
  'datum',
  'lisp',
  'asm',
  'amalgam',
  'min_depth',
  'depth3',
  'qtgrid',
  'tic-tac-toe',
  'tic tac toe',
  'tictactoe',
];

function isHandoffToEngineer(lower: string): boolean {
  return (
    /\b(ask|tell|have|send|pass|hand\s*(it\s*)?off\s*to|give\s*(it\s*)?to|route\s*to|let)\s+(the\s+)?engine+r\w*/i.test(lower) ||
    /\b(build|make|create|spawn|generate|ship|do|run)\s+(it|that|this|one|hwa|the\s+hwa|an\s+hwa|amalgam)\b/i.test(lower) ||
    /^(go ahead|ship it|let'?s build|make hwa|build hwa|build it|make it)$/i.test(lower.trim())
  );
}

function isEngineerIntent(lower: string): boolean {
  if (lower.startsWith('/')) return true;
  if (isHandoffToEngineer(lower)) return true;
  if (ENGINEER_TRIGGERS.some((t) => lower.includes(t))) return true;
  if (/\b(hwa|fb0|blitter|framebuffer|codegen|compile)\b/.test(lower) && /\b(make|build|create|emit|spawn|show|generate|write|code|tile|clear|remove|list|query)\b/.test(lower)) {
    return true;
  }
  return false;
}

function detectCodeLang(lower: string): HwaCodeLang {
  if (lower.includes('lisp') || lower.includes('scheme') || lower.includes('sexp') || lower.includes('.lisp')) return 'lisp';
  if (lower.includes('assembly') || /\basm\b/.test(lower) || lower.includes('.asm') || lower.includes('.s')) return 'asm';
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

  if (/\b(be\s*<>|be<>|replicant|triad face|koubo|2\.5d|volumetric|4d)\b/.test(lower)) {
    return `Be <> is mounted on /dev/fb0 as a 4D volumetric entity alongside every HWA. Its Triad Replicant Face and Standing-Wave Converse vocalization project down to 2.5D+t on a non-critical graphics path, so core BAN3/Q16 state keeps running even when graphics are toggled off (/gfx off).`;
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

export interface ProcessConsoleOptions {
  bounds?: Fb0Bounds;
  ggufStatus?: MinGgufMountStatus;
  specHistory?: readonly string[];
  lastSpecContext?: string;
  fetchImpl?: typeof fetch;
  enableNetwork?: boolean;
}

function isBareFollowUpIntent(cleanedIntent: string): boolean {
  return /^(the\s+)?(hwa|it|that|this|amalgam|widget|one|game|app|tool)$/i.test(cleanedIntent.trim());
}

function formatAmalgamBuildResult(
  pipeline: ReturnType<typeof runHwaAmalgamPipeline>,
  forge: Fb0HwaForgeState,
  spawnPrompt: string,
  utterancesForBuild: string[],
  usePendingHistory: boolean,
  lang: HwaCodeLang,
  ggufStatus: MinGgufMountStatus | undefined,
  nextTurnCount: number
): ProcessConsoleResult {
  const notifyConsoleHwa = (
    targetForge: Fb0HwaForgeState,
    type: 'query' | 'pipeline_emit',
    text: string
  ): Fb0HwaForgeState => {
    const ch = targetForge.hwas.find((h) => h.archetype === 'console_io');
    return ch
      ? dispatchHwaIoEvent(targetForge, ch.id, { type, text }).state
      : targetForge;
  };
  const ext = hwaCodeExt(lang);
  const spawned = pipeline.hwa;
  const dip = pipeline.session.diplomat!;
  const res = pipeline.session.researcher!;
  const prof = pipeline.session.professor!;
  const eng = pipeline.session.engineer!;
  const hl = dip.humanLanguage;
  const fs = res.formalSpec;
  const swrastTag = ggufStatus?.swrastReady ? ' · SwRast/Ray4 linked' : '';
  const fmt64 = (v: bigint) => `0x${(v & 0xffffffffffffffffn).toString(16).toUpperCase().padStart(16, '0')}`;
  const dipToResOk = res.inHandoff64 === dip.handoff64;
  const resToProfOk = prof.inHandoff64 === res.handoff64;
  const profToEngOk = eng.inHandoff64 === prof.handoff64;
  const chainVerified = dipToResOk && resToProfOk && profToEngOk && prof.allPassed;

  const baseDefSummary = fs.baseNilDefinitions
    .map((d) => `${d.term} [${d.source === 'canonical_fallback' ? 'fallback' : d.source}]`)
    .join(', ');

  const pipelineSteps: NonNullable<ProcessConsoleResult['pipelineSteps']> = [
    {
      speaker: 'diplomat',
      text: `Step 1 (Intake · ${dip.specId}): ${hl.summary} · predicates [${hl.logical.predicates.join(', ')}] · qualia [${hl.qualia.map((q) => `${q.id}:${q.accentHex}`).join(', ')}]${usePendingHistory ? ` (folded ${utterancesForBuild.length} turn${utterancesForBuild.length === 1 ? '' : 's'})` : ''}. Passing brief to Researcher.`,
      codeLang: 'json',
      emittedFilename: 'step1_diplomat_brief.json',
      emittedCode: serializeDiplomatArtifact(dip),
      stepHandoffOut: fmt64(dip.handoff64),
      chainVerified: hl.logical.predicates.length > 0 && hl.qualia.length > 0,
    },
    {
      speaker: 'researcher',
      text: `Step 2 (Formal Spec · ${res.recommendedStructure} · ${fs.externalSourceCount} ext/${fs.fallbackCount} fallback): ${fs.baseNilDefinitions.length} base () def(s) [${baseDefSummary}] · congruence ${Math.round(fs.congruenceScore01 * 100)}% (${fs.congruentWholeVerified ? 'WHOLE OK' : 'PARTIAL'}) · specSeal=${fs.specSeal64.slice(0, 10)}. Passing grounded dossier to Professor.`,
      codeLang: 'json',
      emittedFilename: 'step2_researcher_dossier.json',
      emittedCode: serializeResearcherArtifact(dip, res),
      stepHandoffIn: fmt64(res.inHandoff64),
      stepHandoffOut: fmt64(res.handoff64),
      chainVerified: dipToResOk,
    },
    {
      speaker: 'professor',
      text: `Step 3 (Rubric · min_depth=3 + ()→whole ${prof.allPassed ? 'APPROVED' : 'HOLD'}): ${prof.formalTheorem} (${prof.slotCount} L1 slots · ${prof.stateCount} L2 states · ${prof.elementCount} L3 Q<T> · ext=${prof.externalDefinitionsCount} · spec=${prof.formalSpecSeal64.slice(0, 10)}). Handing verified contract to Engineer.`,
      codeLang: 'json',
      emittedFilename: 'step3_professor_rubric.json',
      emittedCode: serializeProfessorArtifact(res, prof),
      stepHandoffIn: fmt64(prof.inHandoff64),
      stepHandoffOut: fmt64(prof.handoff64),
      chainVerified: resToProfOk && prof.allPassed,
    },
  ];

  // Keep references to unused imports compatible if referenced elsewhere
  void generateHwaOnFb0;
  void forge;

  return {
    speaker: 'engineer',
    reply: `Step 4–5 (Amalgam Built · ${chainVerified ? 'CHAIN OK' : 'CHAIN MISMATCH'}): ${spawned.symbolName} on /dev/fb0 @ (${spawned.x}, ${spawned.y}), ${spawned.w}×${spawned.h}, slot ${spawned.slot}${swrastTag}, seal ${formatSealHex(spawned.seal)}, spec ${fs.specId} (${fs.externalSourceCount} ext/${fs.fallbackCount} fallback () defs · congruence ${Math.round(fs.congruenceScore01 * 100)}%), strict min_depth=3 (${spawned.depth3.structure.kind}/${spawned.depth3.fsm.states.length}st/${spawned.depth3.elements.length}Q<T>), stage 0x${spawned.algebra.stageMask.toString(16).toUpperCase().padStart(2, '0')}, as (). Emitted ${ext} below.`,
    nextForge: notifyConsoleHwa(pipeline.nextForge, 'pipeline_emit', `built ${spawned.symbolName}`),
    codeLang: lang,
    emittedCode: emitHwaBundleCode(spawned, lang),
    emittedFilename: `${spawned.symbolName.toLowerCase()}${ext}`,
    stepHandoffIn: fmt64(eng.inHandoff64),
    stepHandoffOut: fmt64(eng.handoff64),
    chainVerified,
    spawnedHwaSymbol: spawned.symbolName,
    pipelineSteps,
    nextSpecHistory: [],
    nextLastSpecContext: spawnPrompt,
    nextTurnCount,
  };
}

function resolveConsoleBuildPlan(
  rawInput: string,
  roleMode: ConsoleRoleMode,
  specHistory: readonly string[],
  lastSpecContext?: string
): {
  shouldBuild: boolean;
  spawnPrompt: string;
  utterancesForBuild: string[];
  usePendingHistory: boolean;
  lang: HwaCodeLang;
} {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const hasDomain = hasLogicalDomainKeyword(input);
  const foundQualia = extractQualiaDefinitions(input);
  const isQualiaTurn = isQualiaOnlyUtterance(input);
  const explicitHandoff = isHandoffToEngineer(lower);
  const isBuildVerb =
    lower.startsWith('/amalgam') ||
    explicitHandoff ||
    /\b(make|build|create|spawn|generate|emit|write)\b/i.test(lower);
  const isPassiveSpecIdea =
    roleMode !== 'engineer' &&
    !lower.startsWith('/') &&
    !isBuildVerb &&
    (hasDomain || isQualiaTurn);
  const routeToEngineer =
    roleMode === 'engineer' ||
    (roleMode === 'auto' && !isPassiveSpecIdea && isEngineerIntent(lower));
  const isPureEmit =
    lower.startsWith('/emit') ||
    (/\b(emit|export|show code|print code|get code)\b/.test(lower) &&
      !/\b(make|build|create|spawn|generate|new)\b/.test(lower));

  const isSlashNonBuild =
    lower.startsWith('/') &&
    !lower.startsWith('/amalgam');

  const cleanedIntent = normalizeSpecText(input);
  const currentIsBareTrigger =
    !hasDomain &&
    (explicitHandoff || cleanedIntent.length === 0 || isBareFollowUpIntent(cleanedIntent));

  const usePendingHistory =
    !lower.startsWith('/amalgam ') &&
    specHistory.length > 0 &&
    (currentIsBareTrigger || isQualiaTurn);

  const priorQualiaTurns = specHistory.filter((u) => isQualiaOnlyUtterance(u));
  const reuseLastContext =
    !lower.startsWith('/amalgam ') &&
    !usePendingHistory &&
    currentIsBareTrigger &&
    Boolean(lastSpecContext && lastSpecContext.trim().length > 0);

  const utterancesForBuild: string[] = usePendingHistory
    ? [...specHistory, ...(foundQualia.length > 0 && !specHistory.includes(input) ? [input] : [])]
    : reuseLastContext
      ? [...priorQualiaTurns, lastSpecContext!.trim()]
      : hasDomain || foundQualia.length > 0
        ? [...priorQualiaTurns, input]
        : [cleanedIntent.length > 0 ? cleanedIntent : input];

  const spawnPrompt =
    usePendingHistory || (priorQualiaTurns.length > 0 && hasDomain)
      ? utterancesForBuild.join(' · ')
      : reuseLastContext
        ? lastSpecContext!.trim()
        : cleanedIntent.length > 0
          ? cleanedIntent
          : input;

  return {
    shouldBuild: routeToEngineer && !isPureEmit && !isSlashNonBuild,
    spawnPrompt,
    utterancesForBuild,
    usePendingHistory: usePendingHistory || reuseLastContext,
    lang: detectCodeLang(lower),
  };
}

export function willRunAsyncConsoleResearch(
  rawInput: string,
  roleMode: ConsoleRoleMode,
  specHistory: readonly string[] = [],
  lastSpecContext?: string
): boolean {
  const lower = rawInput.trim().toLowerCase();
  if (lower === '/research' || lower.startsWith('/research ')) return true;
  if (lower === '/help' || lower === 'help' || lower === '/spec' || lower === '/spec clear') return false;
  if (lower === '/be' || lower === 'be <>' || lower === 'be<>' || lower.startsWith('/be ')) return false;
  if (lower.startsWith('/mute') || lower.startsWith('/unmute') || lower.startsWith('/sound ') || lower.startsWith('/audio ')) return false;
  if (lower.startsWith('/speak') || lower.startsWith('/say ') || lower.startsWith('/gfx') || lower.startsWith('/ncp')) return false;
  if (lower === '/resolve' || lower === 'resolve' || lower === '/nil' || lower === '/depth3' || lower === '/depth' || lower === 'depth3' || lower === 'min_depth') return false;
  if (lower.startsWith('/query') || lower.startsWith('query hwa') || /^hwa\s*<[^>]*>$/i.test(rawInput.trim())) return false;
  if (lower === '/4dos' || lower === '4dos' || lower.startsWith('/profile ') || lower === '/gguf' || lower === 'gguf') return false;
  if (lower === '/hwas' || lower === 'list hwas' || lower === 'list widgets' || lower === '/tile' || lower === 'tile' || lower === 'tile hwas') return false;
  if (lower === '/recombine' || lower === 'recombine' || lower.startsWith('recombine ') || lower === '/clear' || lower === 'clear hwas' || lower.startsWith('/mode ')) return false;
  return resolveConsoleBuildPlan(rawInput, roleMode, specHistory, lastSpecContext).shouldBuild;
}

export function processFb0ConsoleInput(
  rawInput: string,
  roleMode: ConsoleRoleMode,
  forge: Fb0HwaForgeState,
  turnCount: number,
  options: ProcessConsoleOptions = {}
): ProcessConsoleResult {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const nextTurnCount = turnCount + 1;
  const bounds = options.bounds;
  const ggufStatus = options.ggufStatus;
  const specHistory = options.specHistory ? [...options.specHistory] : [];
  const lastSpecContext = options.lastSpecContext;
  const notifyConsoleHwa = (
    targetForge: Fb0HwaForgeState,
    type: 'query' | 'pipeline_emit',
    text: string
  ): Fb0HwaForgeState => {
    let next = targetForge;
    const consoleHwa = next.hwas.find((h) => h.archetype === 'console_io');
    if (consoleHwa) {
      next = dispatchHwaIoEvent(next, consoleHwa.id, { type, text }, bounds).state;
    }
    const beHwa = next.hwas.find((h) => h.archetype === 'be_entity');
    if (beHwa) {
      next = dispatchHwaIoEvent(next, beHwa.id, { type, text }, bounds).state;
    }
    return next;
  };

  if (!input) {
    return {
      speaker: 'system',
      reply: 'Type a message for the Diplomat or a build command for the Engineer.',
      nextForge: forge,
      nextSpecHistory: specHistory,
      nextTurnCount,
    };
  }

  if (lower === '/spec clear' || lower === '/spec reset') {
    return {
      speaker: 'diplomat',
      reply: 'Cleared pending human-language spec buffer. Start a fresh idea anytime.',
      nextForge: forge,
      nextSpecHistory: [],
      nextTurnCount,
    };
  }

  if (lower === '/spec') {
    if (specHistory.length === 0) {
      return {
        speaker: 'diplomat',
        reply: 'No pending spec queued. Mention a widget/game (e.g. "let\'s play tic-tac-toe") and optional definable qualia (e.g. "fun interface", "retro crisp").',
        nextForge: forge,
        nextSpecHistory: specHistory,
        nextTurnCount,
      };
    }
    const parsed = parseHumanLanguageSpec(specHistory);
    return {
      speaker: 'diplomat',
      reply: `Pending spec (${specHistory.length} turn${specHistory.length === 1 ? '' : 's'}): ${parsed.summary}\n• Logical predicates: [${parsed.logical.predicates.join(', ')}]\n• Definable qualia: ${parsed.qualia.map((q) => `${q.id}(${q.definition})`).join('; ')}\nSay "ask the engineer" or "make hwa" to build it, or "/spec clear" to reset.`,
      nextForge: forge,
      nextSpecHistory: specHistory,
      nextTurnCount,
    };
  }

  if (lower === '/help' || lower === 'help') {
    return {
      speaker: 'system',
      reply:
        'Commands: /be (focus/spawn Be <> 4D Triad Face), /speak <text> (native ebbe_voice synthesis + face morphism), /mute | /unmute (captions stay synced), /gfx [on|off], /research <prompt> (formal HWA spec + external () base definitions), /spec [clear], /amalgam <spec>, /resolve, /depth3, HWA <>, /gguf, /profile [sweet_spot|minimum|conv_focus|max_4dos], /4dos, /hwas, /tile, /recombine, /emit [cpp|hpp|ts|asm|lisp], /mode [wave_and_hwa|hwa_only|wave_only], /clear.',
      nextForge: forge,
      nextSpecHistory: specHistory,
      nextTurnCount,
    };
  }

  if (lower === '/research' || lower.startsWith('/research ')) {
    const targetPrompt = input.replace(/^\/research\s*/i, '').trim() ||
      (specHistory.length > 0 ? specHistory.join(' · ') : 'amalgam graphing calculator + 6NF grid');
    return {
      speaker: 'researcher',
      reply: `Researching external base () definitions for formal HWA spec: "${targetPrompt}"…`,
      nextForge: notifyConsoleHwa(forge, 'query', `research ${targetPrompt.slice(0, 20)}`),
      requestedResearchPrompt: targetPrompt,
      requestedResearchUtterances: [targetPrompt],
      nextSpecHistory: specHistory,
      nextTurnCount,
    };
  }

  if (lower === '/mute' || lower === '/sound off' || lower === '/audio off') {
    const be = forge.hwas.find((h) => h.archetype === 'be_entity');
    const nextForge = be
      ? dispatchHwaIoEvent(forge, be.id, { type: 'key_down', key: 'm' }, bounds).state
      : forge;
    return {
      speaker: 'system',
      reply: 'Speakers muted (ebbe_hid 0x9E3E). Be <> live caption bubble, face morphism, and Standing-Wave Converse remain 100% sync-interactive.',
      nextForge,
      requestedSpeechMuted: true,
      nextSpecHistory: specHistory,
      nextTurnCount,
    };
  }

  if (lower === '/unmute' || lower === '/sound on' || lower === '/audio on') {
    const be = forge.hwas.find((h) => h.archetype === 'be_entity');
    const nextForge = be && be.io.beMuted
      ? dispatchHwaIoEvent(forge, be.id, { type: 'key_down', key: 'm' }, bounds).state
      : forge;
    return {
      speaker: 'system',
      reply: 'Speakers unmuted — native ebbe_voice (0x9E3F) 3-formant speech engine active alongside live captions.',
      nextForge,
      requestedSpeechMuted: false,
      nextSpecHistory: specHistory,
      nextTurnCount,
    };
  }

  if (lower === '/speak' || lower.startsWith('/speak ') || lower.startsWith('/say ')) {
    const phrase = input.replace(/^\/(speak|say)\s*/i, '').trim() ||
      'Hello! I am Be, running natively on ebbe voice and face organs with live synced captions.';
    const mounted = ensureBeEntityHwa(forge, bounds);
    const be = mounted.hwas.find((h) => h.archetype === 'be_entity');
    const nextForge = be
      ? dispatchHwaIoEvent(mounted, be.id, { type: 'pipeline_emit', text: phrase }, bounds).state
      : mounted;
    return {
      speaker: 'diplomat',
      reply: phrase,
      nextForge,
      requestedSpeechText: phrase,
      nextSpecHistory: specHistory,
      nextTurnCount,
    };
  }

  if (lower === '/be' || lower === 'be <>' || lower === 'be<>' || lower.startsWith('/be ')) {
    const mounted = ensureBeEntityHwa(forge, bounds);
    const be = mounted.hwas.find((h) => h.archetype === 'be_entity');
    const nextForge = be
      ? dispatchHwaIoEvent(mounted, be.id, { type: 'query', text: 'be_inspect' }, bounds).state
      : mounted;
    const beNow = nextForge.hwas.find((h) => h.archetype === 'be_entity');
    const reply = beNow
      ? `Be <> active on /dev/fb0 (slot ${beNow.slot}, ${beNow.w}×${beNow.h}) · Triad Replicant Face + ebbe_voice 0x9E3F + Live Caption Bubble\n• voice=${beNow.io.beVoiceState} · mute=${beNow.io.beMuted ? 'ON (sync caption)' : 'OFF'} · yaw=${beNow.io.beYaw.toFixed(2)} · w=${beNow.io.beSliceW.toFixed(2)} · ncpGfx=${beNow.io.beNonCriticalEnabled ? 'ON' : 'OFF'}\n• Controls: /speak <text> · /mute · /unmute · drag/arrows orbit 4D · wheel scrubs w · V wireframe · G NCP · M mute · Space pulse.`
      : 'Could not mount Be <> (all 8 /dev/fb0 slots full). Run /clear or close a window first.';
    return {
      speaker: 'system',
      reply,
      nextForge,
      nextSpecHistory: specHistory,
      nextTurnCount,
    };
  }

  if (lower === '/gfx' || lower === '/gfx on' || lower === '/gfx off' || lower === '/ncp' || lower === '/ncp on' || lower === '/ncp off') {
    const off = lower.endsWith('off');
    const on = lower.endsWith('on');
    const requestedNcpGraphics = off ? false : on ? true : undefined;
    const reply =
      requestedNcpGraphics === false
        ? 'Non-critical-path 2.5D+t graphics disabled. Core 4D/BAN3/Q16 state, HWA algebra, and I/O mailboxes continue unaffected.'
        : requestedNcpGraphics === true
          ? 'Non-critical-path 2.5D+t graphics enabled (Triad Replicant Face raymarch + volumetric depth strata live).'
          : 'Usage: /gfx on | /gfx off — toggles the non-critical-path 2.5D+t projection & raymarch layer without affecting deterministic HWA logic.';
    return {
      speaker: 'system',
      reply,
      nextForge: forge,
      requestedNcpGraphics,
      nextSpecHistory: specHistory,
      nextTurnCount,
    };
  }

  if (lower === '/resolve' || lower === 'resolve' || lower === '/nil') {
    const report = resolveHwaStackRecursive(forge);
    const nextForge = notifyConsoleHwa(
      forge,
      'query',
      `resolve n=${report.count} as=${report.allResolvedToNil ? '()' : 'OPEN'}`
    );
    const memberLines = report.members
      .map((m) => `  • ${m.slot === 0 ? 'HOLON_1' : `SLOT_${m.slot}`} ${m.symbolName}: ${m.steps.join(' → ')}`)
      .join('\n');
    const replyLines = [
      `Recursive stack resolution: HWA := (. HWA HWA[]) => ${report.expr}`,
      `• Count: ${report.count} · RingCons64: ${report.ringConsHex64} · BaseCase: ${report.baseCaseAtom} · AllResolvedToNil: ${report.allResolvedToNil ? 'YES' : 'NO'}`,
      `• Additive sums: E=${report.totalEnergyQ16} Q16 · W=${report.totalWeightQ8} Q8 · T=${report.totalTicks}`,
      memberLines || '  • ()',
    ].join('\n');
    return {
      speaker: 'engineer',
      reply: replyLines,
      nextForge,
      nextTurnCount,
    };
  }

  if (lower === '/depth3' || lower === '/depth' || lower === 'depth3' || lower === 'min_depth') {
    const target = findTargetHwa(forge, lower);
    if (!target) {
      return {
        speaker: 'professor',
        reply: 'No active HWA mounted to inspect for min_depth = 3.',
        nextForge: forge,
        nextTurnCount,
      };
    }
    const v = validateHwaDepth3(target.depth3);
    const l1 = `L1 Structure: ${target.depth3.structure.kind}(${target.depth3.structure.rows}×${target.depth3.structure.cols}) · ${target.depth3.structure.slots.length} slots`;
    const l2 = `L2 FSM: state=${target.depth3.fsm.currentState} (${target.depth3.fsm.states.map((s) => s.id).join(' | ')}) · ${target.depth3.fsm.transitions.length} transitions`;
    const l3 = `L3 Q<T> (${target.depth3.elements.length}): ${target.depth3.elements.map((e) => `${e.qtType}:${e.id}@${e.structureSlotId}[${e.fsmStateIds.join(',')}]`).join('; ')}`;
    return {
      speaker: 'professor',
      reply: `${target.symbolName} — strict min_depth=${v.minDepth} (actual=${v.actualDepth}, valid=${v.valid ? 'YES' : 'NO'})\n• ${l1}\n• ${l2}\n• ${l3}`,
      nextForge: notifyConsoleHwa(forge, 'query', `depth3 ${target.symbolName}`),
      nextTurnCount,
    };
  }

  if (
    lower.startsWith('/query') ||
    lower.startsWith('query hwa') ||
    /^hwa\s*<[^>]*>$/i.test(input.trim())
  ) {
    const rawQuery = input.replace(/^\/query\s*/i, '').trim() || 'HWA <>';
    const ans = queryHwaAnswerSet(forge, rawQuery);
    const nextForge = notifyConsoleHwa(forge, 'query', `${ans.query} E=${ans.reduction.energySumQ16}`);
    const traceLines = ans.trace
      .map((s) => `  d=${s.depth}: ${s.expr} => E=${s.partialEnergySumQ16} Q16 (clamp ${s.clampedPartialQ16})`)
      .join('\n');
    const checksOk = ans.equationChecks.allVerified ? '0x1F OK' : 'CHECK';
    const nilFlag = ans.equationChecks.resolvesToNil ? 'as ()' : 'OPEN';
    const replyLines = [
      `Answer set for ${ans.query} [${checksOk}, ${nilFlag}, base=()]`,
      `• Matched: ${ans.reduction.count} · EnergySum: ${ans.reduction.energySumQ16} Q16 (BAN3: ${ans.reduction.clampedEnergyQ16}) · Weights: ${ans.reduction.weightSumQ8} Q8 · Ticks: ${ans.reduction.tickSum}`,
      `• FactumSum64: ${ans.reduction.factumSumHex64} · DatumSum64: ${ans.reduction.datumSumHex64}`,
      `• RingCons64: ${ans.reduction.ringConsHex64} · Digest: ${ans.reduction.answerDigestHex64}`,
      traceLines ? `Trace (recursive addition):\n${traceLines}` : 'Trace: () -> 0',
    ].join('\n');
    return {
      speaker: 'engineer',
      reply: replyLines,
      nextForge,
      codeLang: 'lisp',
      emittedCode: ans.sExpr,
      emittedFilename: 'hwa_query_answer_set.lisp',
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
    const nextForge = notifyConsoleHwa(
      recombineHwas(forge, candidates[0].id, candidates[1].id),
      'pipeline_emit',
      `recombine ${candidates[0].slot}+${candidates[1].slot}`
    );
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
    const nextForge: Fb0HwaForgeState = forge.hwas.some((h) => h.archetype === 'console_io')
      ? clearNonConsoleHwas(forge)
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

  const hasDomain = hasLogicalDomainKeyword(input);
  const foundQualia = extractQualiaDefinitions(input);
  const isQualiaTurn = isQualiaOnlyUtterance(input);
  const explicitHandoff = isHandoffToEngineer(lower);
  const isBuildVerb =
    lower.startsWith('/amalgam') ||
    explicitHandoff ||
    /\b(make|build|create|spawn|generate|emit|write)\b/i.test(lower);

  // Capture conversational logical/qualia ideas (e.g. "let's play a simple game of tic-tac-toe")
  // in Diplomat's pending spec buffer instead of immediately treating them as one-shot build commands.
  const isPassiveSpecIdea =
    roleMode !== 'engineer' &&
    !lower.startsWith('/') &&
    !isBuildVerb &&
    (hasDomain || isQualiaTurn);

  const routeToEngineer =
    roleMode === 'engineer' ||
    (roleMode === 'auto' && !isPassiveSpecIdea && isEngineerIntent(lower));

  if (!routeToEngineer) {
    let nextSpecHistory = specHistory;
    if (hasDomain || foundQualia.length > 0) {
      nextSpecHistory = [...specHistory, input].slice(-6);
      const parsed = parseHumanLanguageSpec(nextSpecHistory);
      const qDesc =
        foundQualia.length > 0
          ? `Defined qualia: ${foundQualia.map((q) => `${q.id} (${q.definition})`).join(' · ')}. `
          : '';
      const reply = isQualiaTurn && specHistory.length === 0
        ? `Got that qualium — ${qDesc}Current spec: ${parsed.summary}. Tell me what widget or game to apply it to (e.g. "tic-tac-toe", "graph calc", "paint"), then say "ask the engineer" or "make hwa".`
        : `${qDesc}Queued in spec (${nextSpecHistory.length} turn${nextSpecHistory.length === 1 ? '' : 's'}): ${parsed.summary}. Add more feel/qualia (like "fun", "retro", "calm", "snappy") or say "ask the engineer" / "make hwa" to build it on /dev/fb0.`;
      return {
        speaker: 'diplomat',
        reply,
        nextForge: forge,
        nextSpecHistory,
        nextTurnCount,
      };
    }

    return {
      speaker: 'diplomat',
      reply: generateDiplomatReply(input, forge, turnCount, ggufStatus),
      nextForge: forge,
      nextSpecHistory,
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
    const ext = hwaCodeExt(lang);
    return {
      speaker: 'engineer',
      reply: `Emitted ${target.symbolName}${ext} (slot ${target.slot}${target.slot === 0 ? ' · HOLON_1' : ''}, seal ${formatSealHex(target.seal)}, BAN3 ±0x7000, stage 0x${target.algebra.stageMask.toString(16).toUpperCase().padStart(2, '0')}).`,
      nextForge: notifyConsoleHwa(forge, 'pipeline_emit', `emit ${target.symbolName}${ext}`),
      codeLang: lang,
      emittedCode: emitHwaBundleCode(target, lang),
      emittedFilename: `${target.symbolName.toLowerCase()}${ext}`,
      nextTurnCount,
    };
  }

  const plan = resolveConsoleBuildPlan(input, roleMode, specHistory, lastSpecContext);
  const pipeline = runHwaAmalgamPipeline(forge, plan.spawnPrompt, bounds, plan.utterancesForBuild);
  return formatAmalgamBuildResult(
    pipeline,
    forge,
    plan.spawnPrompt,
    plan.utterancesForBuild,
    plan.usePendingHistory,
    plan.lang,
    ggufStatus,
    nextTurnCount
  );
}

/**
 * Async console processor executing ONE strictly unbroken pipeline:
 *   Diplomat -> (await) Researcher [external () search] -> Professor -> Engineer -> Amalgam
 * Guarantees zero hash forks between Researcher and Professor/Engineer.
 */
export async function processFb0ConsoleInputAsync(
  rawInput: string,
  roleMode: ConsoleRoleMode,
  forge: Fb0HwaForgeState,
  turnCount: number,
  options: ProcessConsoleOptions = {}
): Promise<ProcessConsoleResult> {
  const input = rawInput.trim();
  const lower = input.toLowerCase();
  const bounds = options.bounds;
  const ggufStatus = options.ggufStatus;
  const specHistory = options.specHistory ? [...options.specHistory] : [];
  const lastSpecContext = options.lastSpecContext;
  const nextTurnCount = turnCount + 1;
  const searchOptions = {
    fetchImpl: options.fetchImpl,
    enableNetwork: options.enableNetwork,
  };

  if (lower === '/research' || lower.startsWith('/research ')) {
    const targetPrompt =
      input.replace(/^\/research\s*/i, '').trim() ||
      (specHistory.length > 0
        ? specHistory.join(' · ')
        : lastSpecContext || 'amalgam graphing calculator + 6NF grid');
    const dipBrief = runDiplomatStep(targetPrompt, [targetPrompt]);
    const dossier = await runResearcherStepAsync(dipBrief, searchOptions);
    const fs = dossier.formalSpec;
    const fmt64 = (v: bigint) =>
      `0x${(v & 0xffffffffffffffffn).toString(16).toUpperCase().padStart(16, '0')}`;
    const defLines = fs.baseNilDefinitions
      .map(
        (d) =>
          `• ${d.term} ${d.nilAtom} [${d.source === 'canonical_fallback' ? 'fallback' : d.source}]: ${d.definition}`
      )
      .join('\n');
    const ch = forge.hwas.find((h) => h.archetype === 'console_io');
    const nextForge = ch
      ? dispatchHwaIoEvent(forge, ch.id, { type: 'query', text: `research ${targetPrompt.slice(0, 20)}` }, bounds).state
      : forge;

    return {
      speaker: 'researcher',
      reply: `Formal HWA Spec (${fs.specId}) · ${fs.externalSourceCount} external / ${fs.fallbackCount} canonical base () def(s) · congruence ${Math.round(fs.congruenceScore01 * 100)}% (${fs.congruentWholeVerified ? 'WHOLE OK' : 'PARTIAL'})\n${defLines}\n${fs.resolvedWholeSummary}\nSay "generate the game" or "make hwa" to continue this exact spec through Professor → Engineer → Amalgam.`,
      nextForge,
      codeLang: 'json',
      emittedFilename: 'step2_researcher_dossier.json',
      emittedCode: serializeResearcherArtifact(dipBrief, dossier),
      stepHandoffIn: fmt64(dossier.inHandoff64),
      stepHandoffOut: fmt64(dossier.handoff64),
      chainVerified: dossier.inHandoff64 === dipBrief.handoff64,
      nextSpecHistory: [targetPrompt],
      nextLastSpecContext: targetPrompt,
      nextTurnCount,
    };
  }

  if (!willRunAsyncConsoleResearch(input, roleMode, specHistory, lastSpecContext)) {
    return processFb0ConsoleInput(rawInput, roleMode, forge, turnCount, options);
  }

  const plan = resolveConsoleBuildPlan(input, roleMode, specHistory, lastSpecContext);
  const pipeline = await runHwaAmalgamPipelineAsync(
    forge,
    plan.spawnPrompt,
    bounds,
    plan.utterancesForBuild,
    searchOptions
  );
  return formatAmalgamBuildResult(
    pipeline,
    forge,
    plan.spawnPrompt,
    plan.utterancesForBuild,
    plan.usePendingHistory,
    plan.lang,
    ggufStatus,
    nextTurnCount
  );
}
