/**
 * fb0HwaForge.ts
 * Pure client-side Q16.16 / BAN3 Hardware-Widget-Application (HWA) generator
 * targeting the /dev/fb0 384x384 live framebuffer (ebbe_fb 0x9E3C).
 *
 * Bundle provenance (honestly labeled):
 * - o_ebbe_code_bundle_ecfb6de4.txt is a manifest-only index (31,117 lines,
 *   15,206 SKIPPED_BINARY paths, 176 empty BEGIN/END markers, 0 source bodies)
 *   referencing 199 HWA files and 17 /dev/fb0 files.
 * - qt_72bfeafd.txt supplies cqnl_fb0_multimodal_scratchpad.hpp (FB0_W=384,
 *   FB0_H=384, clear=0xFF060810, ebbe_fb=0x9E3C, PATCH_GRID=8) and HWA=HOLON_1.
 */

export const FB0_W = 384;
export const FB0_H = 384;
export const FB0_CLEAR_BG = 0xff060810;
export const ORGAN_EBBE_FB = 0x9e3c;
export const MAGIC_HWA_FB0 = 0x48574130; // 'HWA0'
export const TAG_HWA_HOLON = 0x9e40;
export const HWA_BAN3_Q16 = 0x00007000;
export const HWA_BAN3_Q8 = 0x70;
export const HWA_WEIGHTS_LEN = 64;
export const MAX_HWAS_ON_FB0 = 8;

export const O_EBBE_BUNDLE_STATS = {
  fileName: 'o_ebbe_code_bundle_ecfb6de4.txt',
  totalLines: 31117,
  skippedBinary: 15206,
  beginFiles: 176,
  nonMetaLines: 0,
  hwaPathCount: 199,
  fb0PathCount: 17,
  fb0Paths: [
    'cqnl_fb0_multimodal_scratchpad.hpp',
    'cqnl_fb0_circular_stream.hpp',
    'epoc_vm_fb0_native.h',
    'epoc_vm_fb0_raster.S',
    'sky130_epoc_vm_fb0_controller.v',
    'alp_qt_fb0.h',
    'Fb0Window.hpp',
    'Fb0ScratchSurface.hpp',
    'cqnl_swrast_kernel.c',
  ],
} as const;

export interface Fb0Bounds {
  w: number;
  h: number;
}

export const DEFAULT_FB0_BOUNDS: Fb0Bounds = { w: FB0_W, h: FB0_H };

export type HwaArchetype =
  | 'console_io'
  | 'paint'
  | 'text_editor'
  | 'image_editor'
  | 'graph_calc'
  | 'html_markup'
  | 'platformer'
  | 'artcraft'
  | 'gridcraft_6nf'
  | 'meshcraft'
  | 'nucleous'
  | 'custom';

export type Fb0CompositorMode = 'wave_and_hwa' | 'hwa_only' | 'wave_only';
export type HwaCodeLang = 'cpp' | 'hpp' | 'ts';

export interface HwaPreset {
  id: string;
  symbolName: string;
  shortLabel: string;
  title: string;
  archetype: HwaArchetype;
  defaultPrompt: string;
  accentHex: string;
  defaultW: number;
  defaultH: number;
}

export const HWA_PRESETS: ReadonlyArray<HwaPreset> = [
  {
    id: 'console_io',
    symbolName: 'HOLON_HWA__TEXT_IO_CONSOLE',
    shortLabel: 'TEXT_IO',
    title: 'TEXT_IO · Console HWA',
    archetype: 'console_io',
    defaultPrompt: 'Interactive Diplomat & Engineer text I/O console mounted as an HWA on /dev/fb0',
    accentHex: '#22d3ee',
    defaultW: 196,
    defaultH: 152,
  },
  {
    id: 'paint',
    symbolName: 'HOLON_HWA__PAINT',
    shortLabel: 'PAINT',
    title: 'PAINT · Raster Canvas',
    archetype: 'paint',
    defaultPrompt: 'Interactive pixel paint canvas with BAN3 palette swatches',
    accentHex: '#22d3ee',
    defaultW: 176,
    defaultH: 140,
  },
  {
    id: 'text_editor',
    symbolName: 'HOLON_HWA__TEXT_EDITOR',
    shortLabel: 'TEXT_EDITOR',
    title: 'TEXT_EDITOR · Buffer',
    archetype: 'text_editor',
    defaultPrompt: 'Monospace organ source editor with line gutter and cursor',
    accentHex: '#34d399',
    defaultW: 180,
    defaultH: 132,
  },
  {
    id: 'graph_calc',
    symbolName: 'HOLON_HWA__SIMPLE_GRAPHING_CALCULATOR',
    shortLabel: 'GRAPH_CALC',
    title: 'GRAPH_CALC · Q16 Plot',
    archetype: 'graph_calc',
    defaultPrompt: 'Simple graphing calculator plotting Q16 standing wave curves',
    accentHex: '#fbbf24',
    defaultW: 178,
    defaultH: 136,
  },
  {
    id: 'platformer',
    symbolName: 'HOLON_HWA__ME_MARIO_LIKE_1',
    shortLabel: 'MARIO_LIKE_1',
    title: 'ME_MARIO_LIKE_1 · Sprite',
    archetype: 'platformer',
    defaultPrompt: 'Side-scrolling tile platformer sprite runner on /dev/fb0',
    accentHex: '#fb7185',
    defaultW: 180,
    defaultH: 128,
  },
  {
    id: 'gridcraft_6nf',
    symbolName: 'HOLON_HWA__HOLON_ORGAN__GRIDCRAFT_6NF',
    shortLabel: 'GRIDCRAFT_6NF',
    title: 'GRIDCRAFT_6NF · Matrix',
    archetype: 'gridcraft_6nf',
    defaultPrompt: '6NF relational grid organ with cell seals and live parity',
    accentHex: '#38bdf8',
    defaultW: 176,
    defaultH: 132,
  },
  {
    id: 'artcraft',
    symbolName: 'HOLON_HWA__HOLON_ORGAN__ARTCRAFT',
    shortLabel: 'ARTCRAFT',
    title: 'ARTCRAFT · Mandala',
    archetype: 'artcraft',
    defaultPrompt: 'Generative symmetric holon vector ornament organ',
    accentHex: '#c084fc',
    defaultW: 164,
    defaultH: 144,
  },
  {
    id: 'image_editor',
    symbolName: 'HOLON_HWA__IMAGE_EDITOR',
    shortLabel: 'IMAGE_EDITOR',
    title: 'IMAGE_EDITOR · Histogram',
    archetype: 'image_editor',
    defaultPrompt: 'Framebuffer image editor with channel levels and BMP preview',
    accentHex: '#2dd4bf',
    defaultW: 176,
    defaultH: 136,
  },
  {
    id: 'html_markup',
    symbolName: 'HOLON_HWA__HTML_MARKUP_EDITOR',
    shortLabel: 'HTML_EDITOR',
    title: 'HTML_MARKUP · Split',
    archetype: 'html_markup',
    defaultPrompt: 'Markup editor with split source and /dev/fb0 DOM box preview',
    accentHex: '#f59e0b',
    defaultW: 184,
    defaultH: 136,
  },
  {
    id: 'meshcraft',
    symbolName: 'HOLON_HWA__HOLON_ORGAN__MESHCRAFT_SPORE',
    shortLabel: 'MESHCRAFT',
    title: 'MESHCRAFT · Spore Lattice',
    archetype: 'meshcraft',
    defaultPrompt: 'Spore mesh holon lattice topology visualizer',
    accentHex: '#4ade80',
    defaultW: 170,
    defaultH: 138,
  },
  {
    id: 'nucleous',
    symbolName: 'HOLON_HWA__QUORUM_8CRAFT_NUCLEOUS',
    shortLabel: 'HWANUCLEOUS',
    title: 'QUORUM_8CRAFT · Nucleous',
    archetype: 'nucleous',
    defaultPrompt: '8-craft quorum nucleous supervisor and seal ring',
    accentHex: '#60a5fa',
    defaultW: 172,
    defaultH: 142,
  },
];

export interface HwaInstance {
  id: string;
  slot: number;
  symbolName: string;
  title: string;
  archetype: HwaArchetype;
  prompt: string;
  accentHex: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  seal: number;
  ban3Hash: number;
  weightsQ8: Int16Array;
  energyQ16: number;
  tickCount: number;
  visible: boolean;
  minimized: boolean;
  parentSeals: number[];
  sourceCpp: string;
  sourceOrganHpp: string;
  sourceTs: string;
  createdAtTick: number;
}

export interface Fb0HwaForgeState {
  hwas: HwaInstance[];
  activeHwaId: string | null;
  compositorMode: Fb0CompositorMode;
  nextSlotSeq: number;
  nextZ: number;
  forgeTick: number;
  lastEvent: string;
}

export interface GenerateHwaOptions {
  presetId?: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  bounds?: Fb0Bounds;
  parentSeals?: number[];
  customWeightsQ8?: Int16Array;
  customSymbolName?: string;
}

export interface Fb0HwaSelfTestResult {
  allPassed: boolean;
  checks: ReadonlyArray<{
    name: string;
    passed: boolean;
    detail: string;
  }>;
}

export function clampInt(v: number, lo: number, hi: number): number {
  if (v < lo) return lo;
  if (v > hi) return hi;
  return v | 0;
}

export function clampBan3Q16(v: number): number {
  return clampInt(v | 0, -HWA_BAN3_Q16, HWA_BAN3_Q16);
}

export function clampBan3Q8(v: number): number {
  return clampInt(v | 0, -HWA_BAN3_Q8, HWA_BAN3_Q8);
}

export function fnv1a32Str(input: string, seed = 0x811c9dc5): number {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i) & 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h === 0 ? 0x01000193 : h) >>> 0;
}

export function formatSealHex(v: number): string {
  return `0x${(v >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

export function sanitizeSymbolToken(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.length > 0 ? cleaned.slice(0, 26) : 'CUSTOM_WIDGET';
}

export function classifyHwaArchetype(intent: string): {
  archetype: HwaArchetype;
  preset: HwaPreset | null;
  symbolName: string;
  title: string;
  accentHex: string;
  w: number;
  h: number;
} {
  const trimmed = intent.trim();
  const lower = trimmed.toLowerCase();

  // Exact preset id or symbol match first
  const exactPreset = HWA_PRESETS.find(
    (p) =>
      p.id === lower ||
      p.shortLabel.toLowerCase() === lower ||
      p.symbolName.toLowerCase() === lower
  );
  if (exactPreset) {
    return {
      archetype: exactPreset.archetype,
      preset: exactPreset,
      symbolName: exactPreset.symbolName,
      title: exactPreset.title,
      accentHex: exactPreset.accentHex,
      w: exactPreset.defaultW,
      h: exactPreset.defaultH,
    };
  }

  const rules: Array<{ keys: string[]; presetId: string }> = [
    { keys: ['paint', 'brush', 'draw', 'sketch', 'canvas', 'mspaint'], presetId: 'paint' },
    { keys: ['mario', 'platform', 'game', 'sprite', 'jump', 'level', 'arcade'], presetId: 'platformer' },
    { keys: ['graph', 'calc', 'plot', 'sine', 'chart', 'equation', 'math'], presetId: 'graph_calc' },
    { keys: ['html', 'markup', 'dom', 'css', 'web', 'tag'], presetId: 'html_markup' },
    { keys: ['text', 'editor', 'code', 'note', 'notepad', 'buffer'], presetId: 'text_editor' },
    { keys: ['image', 'photo', 'bmp', 'pixel', 'filter', 'histogram'], presetId: 'image_editor' },
    { keys: ['grid', '6nf', 'table', 'sheet', 'matrix', 'sql', 'spreadsheet'], presetId: 'gridcraft_6nf' },
    { keys: ['art', 'mandala', 'vector', 'svg', 'ornament', 'design'], presetId: 'artcraft' },
    { keys: ['mesh', 'spore', 'graphnet', 'lattice', 'topology', 'node'], presetId: 'meshcraft' },
    { keys: ['nucleous', 'nucleus', 'quorum', 'supervisor', 'craft', 'self'], presetId: 'nucleous' },
  ];

  for (const r of rules) {
    if (r.keys.some((k) => lower.includes(k))) {
      const p = HWA_PRESETS.find((pr) => pr.id === r.presetId)!;
      const customToken = sanitizeSymbolToken(trimmed);
      const shortTitle = trimmed.length > 0 && trimmed.length <= 22 ? trimmed : p.shortLabel;
      return {
        archetype: p.archetype,
        preset: p,
        symbolName: lower === r.presetId ? p.symbolName : `${p.symbolName}__${customToken.slice(0, 12)}`,
        title: `${p.shortLabel} · ${shortTitle}`,
        accentHex: p.accentHex,
        w: p.defaultW,
        h: p.defaultH,
      };
    }
  }

  const token = sanitizeSymbolToken(trimmed);
  return {
    archetype: 'custom',
    preset: null,
    symbolName: `HOLON_HWA__${token}`,
    title: trimmed.length > 0 ? trimmed.slice(0, 24) : 'Custom HWA',
    accentHex: '#22d3ee',
    w: 174,
    h: 132,
  };
}

function buildDeterministicWeights(seed: number): Int16Array {
  const arr = new Int16Array(HWA_WEIGHTS_LEN);
  let s = seed >>> 0;
  for (let i = 0; i < HWA_WEIGHTS_LEN; i++) {
    s = (Math.imul(s ^ (i + 1), 1664525) + 1013904223) >>> 0;
    const raw = ((s >>> 16) % (HWA_BAN3_Q8 * 2 + 1)) - HWA_BAN3_Q8;
    arr[i] = clampBan3Q8(raw);
  }
  return arr;
}

function computeBan3WeightsHash(weights: Int16Array, seal: number): number {
  let h = seal >>> 0;
  for (let i = 0; i < weights.length; i++) {
    h ^= (weights[i] & 0xff) >>> 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h & 0x00007fff) >>> 0;
}

export function buildHwaSourceCpp(meta: {
  symbolName: string;
  archetype: HwaArchetype;
  slot: number;
  seal: number;
  ban3Hash: number;
  w: number;
  h: number;
  prompt: string;
}): string {
  const sealHex = formatSealHex(meta.seal);
  const hashHex = formatSealHex(meta.ban3Hash);
  const holonLabel = meta.slot === 0 ? 'HOLON_1 (slot 0 primary)' : `HOLON_${meta.slot + 1} (slot ${meta.slot})`;
  const safePrompt = meta.prompt.replace(/\*\//g, '* /').replace(/\r?\n/g, ' ').slice(0, 80);
  return `// ${meta.symbolName}.cpp — freestanding Q16.16/BAN3 HWA organ
// Generated for /dev/fb0 (ebbe_fb 0x9E3C) · ${holonLabel}
// Intent: ${safePrompt}
// Provenance: deterministic synthesis (o_ebbe bundle is manifest-only).

#include <cstdint>
#include "${meta.symbolName.toLowerCase()}_organ.hpp"

namespace cqnl_hwa {

static constexpr int32_t  BAN3_LIMIT_Q16 = 0x00007000;
static constexpr uint32_t MAGIC_HWA_FB0  = 0x48574130u; // 'HWA0'
static constexpr uint32_t ORGAN_EBBE_FB  = 0x9E3Cu;
static constexpr uint32_t HWA_SEAL       = ${sealHex}u;
static constexpr uint32_t HWA_BAN3_HASH  = ${hashHex}u;

static inline int32_t ban3_clamp_q16(int32_t v) {
    if (v >  BAN3_LIMIT_Q16) return  BAN3_LIMIT_Q16;
    if (v < -BAN3_LIMIT_Q16) return -BAN3_LIMIT_Q16;
    return v;
}

extern "C" void ${meta.symbolName.toLowerCase()}_blit_fb0(
    uint32_t* fb0, int fb_w, int fb_h,
    int x0, int y0, int32_t wave_env_q16, uint32_t tick)
{
    if (!fb0 || fb_w <= 0 || fb_h <= 0) return;
    const int32_t env = ban3_clamp_q16(wave_env_q16);
    const int win_w = ${meta.w};
    const int win_h = ${meta.h};
    const uint32_t bg = 0xFF0A0F1Au;
    const uint32_t title_bg = 0xFF132033u;
    const uint32_t energy = (uint32_t)((env < 0 ? -env : env) >> 7);

    for (int dy = 0; dy < win_h; ++dy) {
        int py = y0 + dy;
        if (py < 0 || py >= fb_h) continue;
        for (int dx = 0; dx < win_w; ++dx) {
            int px = x0 + dx;
            if (px < 0 || px >= fb_w) continue;
            uint32_t c = (dy < 16) ? title_bg : bg;
            if (dx == 0 || dy == 0 || dx == win_w - 1 || dy == win_h - 1) {
                c = 0xFF22D3EEu;
            } else if (dy >= 16) {
                uint32_t p = (uint32_t)((dx * 3 + dy * 5 + tick + energy) & 0x1F);
                if (p == 0) c = 0xFF103242u;
            }
            fb0[py * fb_w + px] = c;
        }
    }
}

} // namespace cqnl_hwa
`;
}

export function buildHwaOrganHpp(meta: {
  symbolName: string;
  archetype: HwaArchetype;
  slot: number;
  seal: number;
  ban3Hash: number;
  w: number;
  h: number;
}): string {
  const guard = `${meta.symbolName.replace(/[^A-Z0-9_]/g, '_')}_ORGAN_HPP`;
  return `#ifndef ${guard}
#define ${guard}

#include <cstdint>

namespace cqnl_hwa {

struct ${meta.symbolName}_State {
    uint32_t magic      = 0x48574130u; // MAGIC_HWA_FB0
    uint32_t ebbe_fb    = 0x9E3Cu;
    uint32_t slot       = ${meta.slot}u; // slot 0 == HOLON_1
    uint32_t seal       = ${formatSealHex(meta.seal)}u;
    uint32_t ban3_hash  = ${formatSealHex(meta.ban3Hash)}u;
    int32_t  ban3_limit = 0x00007000;
    int16_t  w          = ${meta.w};
    int16_t  h          = ${meta.h};
    int16_t  weights_q8[64]{};
    int32_t  energy_q16 = 0;
    uint32_t tick       = 0;
    // Archetype: ${meta.archetype}
};

extern "C" void ${meta.symbolName.toLowerCase()}_blit_fb0(
    uint32_t* fb0, int fb_w, int fb_h,
    int x0, int y0, int32_t wave_env_q16, uint32_t tick);

} // namespace cqnl_hwa

#endif // ${guard}
`;
}

export function buildHwaSourceTs(meta: {
  symbolName: string;
  archetype: HwaArchetype;
  slot: number;
  seal: number;
  ban3Hash: number;
  w: number;
  h: number;
}): string {
  return `// ${meta.symbolName}.ts — /dev/fb0 HWA descriptor (BAN3 = 0x00007000)
export const ${meta.symbolName}_META = {
  magic: 0x48574130,
  ebbeFb: 0x9e3c,
  slot: ${meta.slot}, // 0 => HOLON_1
  archetype: '${meta.archetype}',
  seal: ${formatSealHex(meta.seal)},
  ban3LimitQ16: 0x00007000,
  ban3Hash: ${formatSealHex(meta.ban3Hash)},
  width: ${meta.w},
  height: ${meta.h},
  fb0Dims: [384, 384],
} as const;
`;
}

export function emitHwaBundleCode(hwa: HwaInstance, lang: HwaCodeLang): string {
  if (lang === 'hpp') return hwa.sourceOrganHpp;
  if (lang === 'ts') return hwa.sourceTs;
  return hwa.sourceCpp;
}

function defaultPositionForSlot(
  slot: number,
  w: number,
  h: number,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS
): { x: number; y: number } {
  const bw = Math.max(FB0_W, bounds.w);
  const bh = Math.max(FB0_H, bounds.h);
  const spots = [
    { x: 10, y: 12 },
    { x: Math.max(8, bw - w - 12), y: 12 },
    { x: 10, y: Math.max(8, bh - h - 12) },
    { x: Math.max(8, bw - w - 12), y: Math.max(8, bh - h - 12) },
    { x: Math.floor((bw - w) / 2), y: Math.floor((bh - h) / 2) },
    { x: 26, y: 38 },
    { x: Math.max(8, bw - w - 26), y: 44 },
    { x: 28, y: Math.max(8, bh - h - 28) },
  ];
  const p = spots[slot % spots.length];
  return {
    x: clampInt(p.x, 4, Math.max(4, bw - w - 4)),
    y: clampInt(p.y, 4, Math.max(4, bh - h - 4)),
  };
}

export function createInitialHwaForgeState(bounds?: Fb0Bounds): Fb0HwaForgeState {
  let state: Fb0HwaForgeState = {
    hwas: [],
    activeHwaId: null,
    compositorMode: 'wave_and_hwa',
    nextSlotSeq: 0,
    nextZ: 1,
    forgeTick: 0,
    lastEvent: 'Forge ready — spawn any HOLON_HWA__* onto /dev/fb0.',
  };
  // Seed HOLON_1 (slot 0) as the folded TEXT_IO_CONSOLE HWA, alongside PAINT & GRAPH_CALC
  state = generateHwaOnFb0(state, 'paint', { x: 12, y: 14, bounds });
  state = generateHwaOnFb0(state, 'graph_calc', { x: 196, y: 232, bounds });
  state.lastEvent = 'Seeded HOLON_1 (PAINT) + GRAPH_CALC on /dev/fb0 (ebbe_fb 0x9E3C).';
  return state;
}

export function createDesktopHwaForgeState(bounds: Fb0Bounds): Fb0HwaForgeState {
  const bw = Math.max(384, bounds.w);
  const bh = Math.max(384, bounds.h);
  const isWide = bw >= 900;

  let state: Fb0HwaForgeState = {
    hwas: [],
    activeHwaId: null,
    compositorMode: 'wave_and_hwa',
    nextSlotSeq: 0,
    nextZ: 1,
    forgeTick: 0,
    lastEvent: 'Screen-sized /dev/fb0 initialized with folded TEXT_IO_CONSOLE HWA.',
  };

  if (isWide) {
    const consoleW = clampInt(Math.round(bw * 0.5), 480, 760);
    const consoleH = clampInt(bh - 86, 400, 780);
    const sideW = clampInt(Math.round(bw - consoleW - 56), 240, 440);
    const sideH = clampInt(Math.round((consoleH - 18) / 2), 180, 340);

    state = generateHwaOnFb0(state, 'console_io', {
      x: bw - consoleW - 18,
      y: 18,
      w: consoleW,
      h: consoleH,
      bounds: { w: bw, h: bh },
    });
    state = generateHwaOnFb0(state, 'paint', {
      x: 18,
      y: 18,
      w: sideW,
      h: sideH,
      bounds: { w: bw, h: bh },
    });
    state = generateHwaOnFb0(state, 'graph_calc', {
      x: 18,
      y: 18 + sideH + 18,
      w: sideW,
      h: sideH,
      bounds: { w: bw, h: bh },
    });
    // Focus console_io HWA on boot
    const consoleHwa = state.hwas.find((h) => h.archetype === 'console_io');
    if (consoleHwa) {
      state = focusHwa(state, consoleHwa.id);
    }
  } else {
    state = generateHwaOnFb0(state, 'console_io', {
      x: 8,
      y: 12,
      w: Math.max(260, bw - 16),
      h: clampInt(bh - 76, 300, 560),
      bounds: { w: bw, h: bh },
    });
    state = generateHwaOnFb0(state, 'paint', {
      x: 8,
      y: 12,
      w: 176,
      h: 132,
      bounds: { w: bw, h: bh },
    });
    const consoleHwa = state.hwas.find((h) => h.archetype === 'console_io');
    if (consoleHwa) {
      state = focusHwa(state, consoleHwa.id);
    }
  }

  state.lastEvent = `Mounted screen-sized /dev/fb0 (${bw}×${bh}) with HOLON_1 TEXT_IO_CONSOLE + PAINT + GRAPH_CALC.`;
  return state;
}

export function ensureConsoleHwa(state: Fb0HwaForgeState, bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS): Fb0HwaForgeState {
  const existing = state.hwas.find((h) => h.archetype === 'console_io');
  if (existing) {
    return focusHwa(state, existing.id);
  }
  const bw = Math.max(384, bounds.w);
  const bh = Math.max(384, bounds.h);
  const w = bw >= 900 ? clampInt(Math.round(bw * 0.48), 460, 720) : Math.max(260, bw - 16);
  const h = bw >= 900 ? clampInt(bh - 90, 380, 760) : clampInt(bh - 80, 300, 560);
  return generateHwaOnFb0(state, 'console_io', {
    x: bw >= 900 ? bw - w - 18 : 8,
    y: 18,
    w,
    h,
    bounds: { w: bw, h: bh },
  });
}

export function generateHwaOnFb0(
  state: Fb0HwaForgeState,
  intentOrPreset: string,
  options: GenerateHwaOptions = {}
): Fb0HwaForgeState {
  const input = (options.presetId || intentOrPreset || '').trim() || 'custom widget';
  const info = classifyHwaArchetype(input);
  const bounds = options.bounds ?? DEFAULT_FB0_BOUNDS;
  const maxW = Math.max(360, bounds.w - 16);
  const maxH = Math.max(300, bounds.h - 64);

  const w = clampInt(options.w ?? info.w, 128, maxW);
  const h = clampInt(options.h ?? info.h, 96, maxH);

  // Determine slot: reuse lowest freed slot 0..MAX_HWAS_ON_FB0-1 so HOLON_1 stays bound to slot 0
  const usedSlots = new Set(state.hwas.map((item) => item.slot));
  let slot = 0;
  while (usedSlots.has(slot) && slot < MAX_HWAS_ON_FB0) slot++;

  let hwas = state.hwas;
  if (hwas.length >= MAX_HWAS_ON_FB0) {
    // Drop lowest-z non-slot-0 and non-console window if full
    const dropCandidate = [...hwas]
      .sort((a, b) => a.z - b.z)
      .find((item) => item.slot !== 0 && item.archetype !== 'console_io') ?? hwas[0];
    hwas = hwas.filter((item) => item.id !== dropCandidate.id);
    slot = dropCandidate.slot;
  }

  const pos = defaultPositionForSlot(slot, w, h, bounds);
  const x = clampInt(options.x ?? pos.x, 4, Math.max(4, bounds.w - w - 4));
  const y = clampInt(options.y ?? pos.y, 4, Math.max(4, bounds.h - h - 4));

  const symbolName = options.customSymbolName || info.symbolName;
  const seq = state.nextSlotSeq + 1;
  const parentSeals = options.parentSeals ? [...options.parentSeals] : [];
  const sealSeed = `${symbolName}|${input}|${slot}|${seq}|${parentSeals.join(',')}`;
  const seal = fnv1a32Str(sealSeed, MAGIC_HWA_FB0);

  const weightsQ8 = options.customWeightsQ8
    ? Int16Array.from(options.customWeightsQ8, (val) => clampBan3Q8(val))
    : buildDeterministicWeights(seal);
  const ban3Hash = computeBan3WeightsHash(weightsQ8, seal);

  const id = `hwa-${slot}-${seq}`;
  const z = state.nextZ;

  const meta = {
    symbolName,
    archetype: info.archetype,
    slot,
    seal,
    ban3Hash,
    w,
    h,
    prompt:
      info.preset?.defaultPrompt &&
      (intentOrPreset === info.preset.id || intentOrPreset === info.preset.defaultPrompt)
        ? info.preset.defaultPrompt
        : intentOrPreset,
  };

  const inst: HwaInstance = {
    id,
    slot,
    symbolName,
    title: options.customSymbolName
      ? options.customSymbolName.replace(/^AUTOPOIETIC_HOLON_HWA__/, '').replace(/^HOLON_HWA__/, '').slice(0, 26)
      : info.title,
    archetype: info.archetype,
    prompt: meta.prompt,
    accentHex: info.accentHex,
    x,
    y,
    w,
    h,
    z,
    seal,
    ban3Hash,
    weightsQ8,
    energyQ16: clampBan3Q16((weightsQ8[0] << 7) + (slot * 0x0400)),
    tickCount: 0,
    visible: true,
    minimized: false,
    parentSeals,
    sourceCpp: buildHwaSourceCpp(meta),
    sourceOrganHpp: buildHwaOrganHpp(meta),
    sourceTs: buildHwaSourceTs(meta),
    createdAtTick: state.forgeTick,
  };

  return {
    ...state,
    hwas: [...hwas, inst],
    activeHwaId: id,
    nextSlotSeq: seq,
    nextZ: z + 1,
    lastEvent: `Spawned ${slot === 0 ? 'HOLON_1 · ' : ''}${symbolName} (${formatSealHex(seal)}) on /dev/fb0 @ (${x},${y}).`,
  };
}

export function recombineHwas(
  state: Fb0HwaForgeState,
  idA: string,
  idB: string
): Fb0HwaForgeState {
  const a = state.hwas.find((x) => x.id === idA);
  const b = state.hwas.find((x) => x.id === idB);
  if (!a || !b || a.id === b.id) {
    return {
      ...state,
      lastEvent: 'Recombine requires two distinct active HWAs on /dev/fb0.',
    };
  }

  const blended = new Int16Array(HWA_WEIGHTS_LEN);
  for (let i = 0; i < HWA_WEIGHTS_LEN; i++) {
    const wa = a.weightsQ8[i] ?? 0;
    const wb = b.weightsQ8[i] ?? 0;
    blended[i] = clampBan3Q8((wa + wb) >> 1);
  }

  const shortA = sanitizeSymbolToken(
    a.symbolName
      .replace(/^AUTOPOIETIC_HOLON_HWA__/, '')
      .replace(/^HOLON_HWA__/, '')
      .replace(/^HOLON_ORGAN__/, '')
  ).slice(0, 8);
  const shortB = sanitizeSymbolToken(
    b.symbolName
      .replace(/^AUTOPOIETIC_HOLON_HWA__/, '')
      .replace(/^HOLON_HWA__/, '')
      .replace(/^HOLON_ORGAN__/, '')
  ).slice(0, 8);
  const combinedSymbol = `AUTOPOIETIC_HOLON_HWA__${shortA}_X_${shortB}_RECOMBINED`;

  return generateHwaOnFb0(
    state,
    `recombined ${a.archetype} + ${b.archetype}`,
    {
      presetId: a.archetype === 'custom' ? b.archetype : a.archetype,
      parentSeals: [a.seal, b.seal],
      customWeightsQ8: blended,
      customSymbolName: combinedSymbol,
      x: clampInt(Math.floor((a.x + b.x) / 2), 6, FB0_W - 184),
      y: clampInt(Math.floor((a.y + b.y) / 2), 6, FB0_H - 142),
    }
  );
}

export function stepHwaForge(
  state: Fb0HwaForgeState,
  waveNodeQ16 = 0
): Fb0HwaForgeState {
  const clampedWave = clampBan3Q16(waveNodeQ16);
  const nextTick = state.forgeTick + 1;
  const hwas = state.hwas.map((hwa) => {
    const w0 = (hwa.weightsQ8[(nextTick + hwa.slot) % HWA_WEIGHTS_LEN] ?? 0) << 6;
    const nextEnergy = clampBan3Q16(((hwa.energyQ16 * 3) + clampedWave + w0) >> 2);
    return {
      ...hwa,
      tickCount: hwa.tickCount + 1,
      energyQ16: nextEnergy,
    };
  });
  return {
    ...state,
    hwas,
    forgeTick: nextTick,
  };
}

export function focusHwa(state: Fb0HwaForgeState, id: string): Fb0HwaForgeState {
  if (!state.hwas.some((h) => h.id === id)) return state;
  const z = state.nextZ;
  return {
    ...state,
    activeHwaId: id,
    nextZ: z + 1,
    hwas: state.hwas.map((h) => (h.id === id ? { ...h, z, visible: true, minimized: false } : h)),
  };
}

export function moveHwa(
  state: Fb0HwaForgeState,
  id: string,
  x: number,
  y: number,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS
): Fb0HwaForgeState {
  return {
    ...state,
    hwas: state.hwas.map((h) => {
      if (h.id !== id) return h;
      const nx = clampInt(Math.round(x), 0, Math.max(0, bounds.w - h.w));
      const ny = clampInt(Math.round(y), 0, Math.max(0, bounds.h - (h.minimized ? 26 : h.h)));
      return { ...h, x: nx, y: ny };
    }),
  };
}

export function resizeHwa(
  state: Fb0HwaForgeState,
  id: string,
  w: number,
  h: number,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS
): Fb0HwaForgeState {
  return {
    ...state,
    hwas: state.hwas.map((item) => {
      if (item.id !== id) return item;
      const minW = item.archetype === 'console_io' ? 320 : 128;
      const minH = item.archetype === 'console_io' ? 240 : 96;
      const nw = clampInt(Math.round(w), minW, Math.max(minW, bounds.w - item.x));
      const nh = clampInt(Math.round(h), minH, Math.max(minH, bounds.h - item.y));
      return { ...item, w: nw, h: nh };
    }),
  };
}

export function toggleHwaVisibility(state: Fb0HwaForgeState, id: string): Fb0HwaForgeState {
  return {
    ...state,
    hwas: state.hwas.map((h) => (h.id === id ? { ...h, visible: !h.visible } : h)),
  };
}

export function toggleHwaMinimized(state: Fb0HwaForgeState, id: string): Fb0HwaForgeState {
  return {
    ...state,
    hwas: state.hwas.map((h) => (h.id === id ? { ...h, minimized: !h.minimized } : h)),
  };
}

export function removeHwa(state: Fb0HwaForgeState, id: string): Fb0HwaForgeState {
  const remaining = state.hwas.filter((h) => h.id !== id);
  const activeHwaId =
    state.activeHwaId === id
      ? (remaining.length > 0 ? remaining[remaining.length - 1].id : null)
      : state.activeHwaId;
  return {
    ...state,
    hwas: remaining,
    activeHwaId,
    lastEvent: `Removed HWA ${id} from /dev/fb0 (${remaining.length} active).`,
  };
}

export function tileHwasOnFb0(
  state: Fb0HwaForgeState,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS
): Fb0HwaForgeState {
  const count = state.hwas.length;
  if (count === 0) return state;

  const bw = bounds.w;
  const bh = bounds.h;
  const pad = bw >= 900 ? 12 : 6;
  const bottomReserve = bw >= 900 ? 54 : 0;
  const usableH = Math.max(200, bh - bottomReserve);

  // Special smart tiling on wide screen-sized /dev/fb0 when console_io HWA is mounted
  const consoleHwa = bw >= 900 ? state.hwas.find((h) => h.archetype === 'console_io') : undefined;
  if (consoleHwa && count >= 2) {
    const others = state.hwas.filter((h) => h.id !== consoleHwa.id);
    const consoleW = clampInt(Math.round(bw * 0.48), 460, 740);
    const leftW = bw - consoleW - pad * 3;
    const oCols = others.length >= 4 ? 2 : 1;
    const oRows = Math.ceil(others.length / oCols);
    const cellW = Math.floor((leftW - pad * (oCols - 1)) / oCols);
    const cellH = Math.floor((usableH - pad * (oRows + 1)) / oRows);

    const tiled = state.hwas.map((hwa) => {
      if (hwa.id === consoleHwa.id) {
        return {
          ...hwa,
          x: bw - consoleW - pad,
          y: pad,
          w: consoleW,
          h: usableH - pad * 2,
          visible: true,
          minimized: false,
        };
      }
      const idx = others.indexOf(hwa);
      const col = idx % oCols;
      const row = Math.floor(idx / oCols);
      return {
        ...hwa,
        x: pad + col * (cellW + pad),
        y: pad + row * (cellH + pad),
        w: Math.max(120, cellW),
        h: Math.max(96, cellH),
        visible: true,
        minimized: false,
      };
    });

    return {
      ...state,
      hwas: tiled,
      lastEvent: `Tiled ${tiled.length} HWAs across ${bw}×${bh} /dev/fb0 with TEXT_IO_CONSOLE docked right.`,
    };
  }

  const cols = count === 1 ? 1 : (bw >= 900 && count >= 5 ? 3 : 2);
  const rows = Math.ceil(count / cols);
  const cellW = Math.floor((bw - pad * (cols + 1)) / cols);
  const cellH = Math.floor((usableH - pad * (rows + 1)) / rows);

  const tiled = state.hwas.map((hwa, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const w = clampInt(cellW, 96, bw - pad * 2);
    const h = clampInt(cellH, 76, usableH - pad * 2);
    const x = clampInt(pad + col * (cellW + pad), 0, bw - w);
    const y = clampInt(pad + row * (cellH + pad), 0, usableH - h);
    return {
      ...hwa,
      x,
      y,
      w,
      h,
      visible: true,
      minimized: false,
    };
  });

  return {
    ...state,
    hwas: tiled,
    lastEvent: `Tiled ${tiled.length} HWA surface${tiled.length === 1 ? '' : 's'} onto ${bw}×${bh} /dev/fb0.`,
  };
}

export function clearAllHwas(state: Fb0HwaForgeState): Fb0HwaForgeState {
  return {
    ...state,
    hwas: [],
    activeHwaId: null,
    lastEvent: 'Cleared all generated HWAs from /dev/fb0.',
  };
}

export function setCompositorMode(
  state: Fb0HwaForgeState,
  mode: Fb0CompositorMode
): Fb0HwaForgeState {
  return {
    ...state,
    compositorMode: mode,
  };
}

/**
 * Pixel-crisp software UI renderer drawing one generated HWA window directly
 * onto the 384x384 /dev/fb0 HTML5 canvas.
 */
export function renderHwaToFb0Canvas(
  ctx: CanvasRenderingContext2D,
  hwa: HwaInstance,
  tick: number,
  isActive: boolean,
  waveEnv01: number
): void {
  if (!hwa.visible) return;
  const x = Math.round(hwa.x);
  const y = Math.round(hwa.y);
  const w = Math.round(hwa.w);
  const fullH = Math.round(hwa.h);
  const headerH = 18;
  const h = hwa.minimized ? headerH : fullH;

  ctx.save();
  // Window backdrop
  ctx.fillStyle = isActive ? 'rgba(9, 14, 24, 0.94)' : 'rgba(7, 11, 20, 0.90)';
  ctx.fillRect(x, y, w, h);

  // Title bar
  ctx.fillStyle = isActive ? 'rgba(20, 34, 54, 0.98)' : 'rgba(13, 21, 35, 0.95)';
  ctx.fillRect(x, y, w, headerH);

  // Accent top hairline
  ctx.fillStyle = hwa.accentHex;
  ctx.fillRect(x, y, w, isActive ? 2 : 1);

  // Border
  ctx.strokeStyle = isActive ? hwa.accentHex : 'rgba(71, 85, 105, 0.85)';
  ctx.lineWidth = isActive ? 1.5 : 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  // Slot badge + title text
  ctx.font = 'bold 9px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  const slotTag = hwa.slot === 0 ? 'H1' : `S${hwa.slot}`;
  ctx.fillStyle = hwa.accentHex;
  ctx.fillText(slotTag, x + 5, y + headerH / 2 + 0.5);

  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillStyle = '#e2e8f0';
  const maxChars = Math.max(6, Math.floor((w - 58) / 6));
  const titleStr = hwa.title.length > maxChars ? `${hwa.title.slice(0, maxChars - 1)}…` : hwa.title;
  ctx.fillText(titleStr, x + 22, y + headerH / 2 + 0.5);

  // Mini status dot on right
  ctx.fillStyle = hwa.energyQ16 >= 0 ? '#34d399' : '#f59e0b';
  ctx.fillRect(x + w - 10, y + 7, 4, 4);

  if (hwa.minimized) {
    ctx.restore();
    return;
  }

  // Body clip region
  const bx = x + 4;
  const by = y + headerH + 4;
  const bw = Math.max(16, w - 8);
  const bh = Math.max(16, h - headerH - 20);

  ctx.save();
  ctx.beginPath();
  ctx.rect(bx, by, bw, bh);
  ctx.clip();

  const phase = tick * 0.08 + hwa.slot * 0.9;

  switch (hwa.archetype) {
    case 'paint': {
      // Swatch rail
      const colors = ['#22d3ee', '#34d399', '#fbbf24', '#fb7185', '#c084fc', '#e2e8f0'];
      const sw = 10;
      colors.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(bx + 2, by + 2 + i * (sw + 2), sw, sw);
      });
      // Canvas region
      const cx0 = bx + 16;
      const cw = bw - 18;
      ctx.fillStyle = '#05080f';
      ctx.fillRect(cx0, by + 2, cw, bh - 4);
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
      ctx.strokeRect(cx0 + 0.5, by + 2.5, cw - 1, bh - 5);
      // Deterministic painted brush ribbon
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const t = i / 23;
        const px = cx0 + 6 + t * (cw - 12);
        const py = by + bh * 0.5 + Math.sin(t * 5 + phase) * (bh * 0.25) + (hwa.weightsQ8[i] / 112) * 8;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      // Active cursor
      const dotT = (Math.sin(phase * 0.6) * 0.5 + 0.5);
      const dx = cx0 + 6 + dotT * (cw - 12);
      const dy = by + bh * 0.5 + Math.sin(dotT * 5 + phase) * (bh * 0.25);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(dx - 2, dy - 2, 4, 4);
      break;
    }

    case 'graph_calc': {
      ctx.fillStyle = '#05080f';
      ctx.fillRect(bx, by, bw, bh);
      // Grid axes
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.85)';
      ctx.lineWidth = 1;
      for (let gx = bx; gx <= bx + bw; gx += 16) {
        ctx.beginPath(); ctx.moveTo(gx + 0.5, by); ctx.lineTo(gx + 0.5, by + bh); ctx.stroke();
      }
      for (let gy = by; gy <= by + bh; gy += 16) {
        ctx.beginPath(); ctx.moveTo(bx, gy + 0.5); ctx.lineTo(bx + bw, gy + 0.5); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.beginPath();
      ctx.moveTo(bx, by + bh / 2);
      ctx.lineTo(bx + bw, by + bh / 2);
      ctx.moveTo(bx + bw / 2, by);
      ctx.lineTo(bx + bw / 2, by + bh);
      ctx.stroke();
      // Standing wave curve
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const px = bx + u * bw;
        const envMod = 0.55 + Math.min(0.45, Math.abs(waveEnv01) * 0.6);
        const py = by + bh / 2 - Math.sin(u * Math.PI * 3 + phase) * (bh * 0.36 * envMod);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      // Secondary harmonic
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const px = bx + u * bw;
        const py = by + bh / 2 - Math.cos(u * Math.PI * 2 - phase * 0.7) * (bh * 0.24);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      break;
    }

    case 'text_editor':
    case 'html_markup': {
      ctx.fillStyle = '#05080f';
      ctx.fillRect(bx, by, bw, bh);
      const isHtml = hwa.archetype === 'html_markup';
      const lines = isHtml
        ? ['<holon-fb0>', '  <div q="ban3">', '    0x7000 OK', '  </div>', '</holon-fb0>']
        : ['int32_t ban3(v)', '{ return clamp', '  (v, -0x7000,', '   +0x7000); }', '// ebbe 0x9E3C'];
      const splitW = isHtml ? Math.floor(bw * 0.58) : bw;
      ctx.font = '8.5px "JetBrains Mono", monospace';
      lines.forEach((ln, i) => {
        const ly = by + 9 + i * 13;
        if (ly > by + bh - 4) return;
        ctx.fillStyle = '#475569';
        ctx.fillText(String(i + 1), bx + 3, ly);
        ctx.fillStyle = i % 2 === 0 ? '#34d399' : '#cbd5e1';
        ctx.fillText(ln, bx + 13, ly);
      });
      // Blinking cursor
      if ((tick >> 2) % 2 === 0) {
        ctx.fillStyle = hwa.accentHex;
        ctx.fillRect(bx + 13 + ((tick % 5) * 8), by + 18, 4, 9);
      }
      if (isHtml) {
        const px = bx + splitW + 2;
        ctx.fillStyle = '#0d1829';
        ctx.fillRect(px, by + 2, bw - splitW - 4, bh - 4);
        ctx.strokeStyle = '#f59e0b';
        ctx.strokeRect(px + 2.5, by + 8.5, bw - splitW - 10, 26);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('DOM BOX', px + 6, by + 24);
      }
      break;
    }

    case 'platformer': {
      // Sky gradient bands
      ctx.fillStyle = '#0b1428';
      ctx.fillRect(bx, by, bw, bh);
      const groundY = by + bh - 16;
      // Floor brick tiles
      for (let tx = bx; tx < bx + bw; tx += 12) {
        ctx.fillStyle = '#9f1239';
        ctx.fillRect(tx, groundY, 11, 14);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(tx, groundY, 11, 2);
      }
      // Floating blocks
      const blkY = groundY - 34;
      ctx.fillStyle = '#d97706';
      ctx.fillRect(bx + bw * 0.25, blkY, 14, 12);
      ctx.fillRect(bx + bw * 0.25 + 16, blkY, 14, 12);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(bx + bw * 0.25 + 32, blkY, 14, 12);
      // Runner sprite
      const sx = bx + 14 + ((tick * 2) % Math.max(24, bw - 34));
      const jump = Math.max(0, Math.sin(phase * 1.4)) * 24;
      const sy = groundY - 12 - jump;
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(sx, sy, 9, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx + 1, sy + 6, 7, 6);
      // Coin sparkle
      ctx.fillStyle = '#fde047';
      ctx.fillRect(bx + bw * 0.25 + 37, blkY - 10 - (Math.sin(phase * 2) * 3), 4, 6);
      break;
    }

    case 'gridcraft_6nf': {
      ctx.fillStyle = '#05080f';
      ctx.fillRect(bx, by, bw, bh);
      const cols = 5;
      const rows = 4;
      const cw = bw / cols;
      const ch = bh / rows;
      ctx.font = '8px "JetBrains Mono", monospace';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const val = hwa.weightsQ8[(r * cols + c) % HWA_WEIGHTS_LEN];
          const hot = ((tick >> 1) + r + c) % 7 === 0;
          ctx.fillStyle = hot
            ? 'rgba(56, 189, 248, 0.32)'
            : (r === 0 ? 'rgba(30, 41, 59, 0.8)' : 'rgba(15, 23, 42, 0.7)');
          ctx.fillRect(bx + c * cw + 1, by + r * ch + 1, cw - 2, ch - 2);
          ctx.fillStyle = r === 0 ? '#7dd3fc' : '#cbd5e1';
          const hex = Math.abs(val).toString(16).toUpperCase().padStart(2, '0');
          ctx.fillText(r === 0 ? `C${c}` : hex, bx + c * cw + 4, by + r * ch + ch / 2);
        }
      }
      break;
    }

    case 'image_editor': {
      const topH = Math.floor(bh * 0.58);
      for (let i = 0; i < 8; i++) {
        const px = bx + (i * bw) / 8;
        ctx.fillStyle = `hsl(${(175 + i * 24 + tick * 2) % 360}, 62%, 38%)`;
        ctx.fillRect(px, by, bw / 8 + 1, topH);
      }
      // Histogram bars
      ctx.fillStyle = '#05080f';
      ctx.fillRect(bx, by + topH + 2, bw, bh - topH - 2);
      const bars = 14;
      const barW = (bw - 4) / bars;
      for (let i = 0; i < bars; i++) {
        const mag = Math.abs(hwa.weightsQ8[i * 3]) / 112;
        const barH = Math.max(3, mag * (bh - topH - 8) * (0.7 + 0.3 * Math.sin(phase + i)));
        ctx.fillStyle = i % 2 === 0 ? '#2dd4bf' : '#22d3ee';
        ctx.fillRect(bx + 2 + i * barW, by + bh - barH - 2, Math.max(2, barW - 2), barH);
      }
      break;
    }

    case 'artcraft': {
      const cx = bx + bw / 2;
      const cy = by + bh / 2;
      const maxR = Math.min(bw, bh) * 0.44;
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 6; k++) {
        const ang = phase * 0.4 + (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.ellipse(cx, cy, maxR, maxR * 0.35, ang, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx, cy, 4 + Math.abs(waveEnv01) * 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'meshcraft':
    case 'nucleous': {
      const cx = bx + bw / 2;
      const cy = by + bh / 2;
      const r = Math.min(bw, bh) * 0.36;
      const nodes = hwa.archetype === 'nucleous' ? 8 : 6;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < nodes; i++) {
        const ang = phase * 0.35 + (i * Math.PI * 2) / nodes;
        pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
      }
      ctx.strokeStyle = hwa.accentHex;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes; i++) {
        const next = pts[(i + 1) % nodes];
        const opp = pts[(i + 2) % nodes];
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(next.x, next.y);
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(opp.x, opp.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      pts.forEach((p, i) => {
        ctx.fillStyle = i === 0 ? '#fbbf24' : hwa.accentHex;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'console_io': {
      ctx.fillStyle = '#060a14';
      ctx.fillRect(bx, by, bw, bh);
      ctx.font = '8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#34d399';
      ctx.fillText('DIP> ready (HS-EN)', bx + 4, by + 11);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('ENG> /emit cpp OK', bx + 4, by + 24);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('GGUF sweet_spot', bx + 4, by + 37);
      ctx.fillStyle = '#22d3ee';
      ctx.fillText('> _', bx + 4, by + bh - 8);
      if ((tick >> 2) % 2 === 0) {
        ctx.fillRect(bx + 18, by + bh - 12, 5, 7);
      }
      break;
    }

    default: {
      // Custom deterministic Q8 waveform bars
      ctx.fillStyle = '#05080f';
      ctx.fillRect(bx, by, bw, bh);
      const bars = 16;
      const barW = bw / bars;
      for (let i = 0; i < bars; i++) {
        const val = hwa.weightsQ8[i * 2] / 112;
        const barH = Math.max(4, Math.abs(val) * (bh * 0.72) * (0.7 + 0.3 * Math.sin(phase + i * 0.6)));
        ctx.fillStyle = val >= 0 ? '#22d3ee' : '#f59e0b';
        ctx.fillRect(bx + i * barW + 1, by + bh - barH - 2, Math.max(2, barW - 2), barH);
      }
      break;
    }
  }

  ctx.restore();

  // Footer seal bar
  ctx.fillStyle = 'rgba(10, 15, 26, 0.96)';
  ctx.fillRect(x + 1, y + h - 14, w - 2, 13);
  ctx.font = '8px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(
    `${formatSealHex(hwa.seal)} · t=${hwa.tickCount}`,
    x + 5,
    y + h - 7
  );

  ctx.restore();
}

export function runFb0HwaSelfTest(state: Fb0HwaForgeState): Fb0HwaSelfTestResult {
  const allClamped = state.hwas.every((hwa) => {
    for (let i = 0; i < hwa.weightsQ8.length; i++) {
      if (hwa.weightsQ8[i] < -HWA_BAN3_Q8 || hwa.weightsQ8[i] > HWA_BAN3_Q8) return false;
    }
    return Math.abs(hwa.energyQ16) <= HWA_BAN3_Q16;
  });

  const boundsOk = state.hwas.every(
    (hwa) => hwa.x >= 0 && hwa.y >= 0 && hwa.x + hwa.w <= FB0_W && hwa.y + (hwa.minimized ? 18 : hwa.h) <= FB0_H
  );

  const hasHolon1 = state.hwas.length === 0 || state.hwas.some((h) => h.slot === 0);
  const sealsValid = state.hwas.every((h) => (h.seal >>> 0) !== 0);
  const codegenOk = state.hwas.every(
    (h) =>
      h.sourceCpp.includes('0x00007000') &&
      h.sourceCpp.includes('fb0') &&
      h.sourceOrganHpp.includes('0x9E3Cu') &&
      h.sourceTs.includes('0x00007000')
  );

  const checks = [
    {
      name: 'fb0_dims_384',
      passed: FB0_W === 384 && FB0_H === 384 && boundsOk,
      detail: `${FB0_W}×${FB0_H} bounds ${boundsOk ? 'OK' : 'CLIPPED'}`,
    },
    {
      name: 'ban3_clamped',
      passed: allClamped,
      detail: allClamped ? `All weights within ±0x${HWA_BAN3_Q8.toString(16).toUpperCase()}` : 'Overflow detected',
    },
    {
      name: 'holon1_slot0',
      passed: hasHolon1,
      detail: hasHolon1 ? 'slot 0 bound to HOLON_1' : 'slot 0 missing',
    },
    {
      name: 'seals_nonzero',
      passed: sealsValid,
      detail: `${state.hwas.length} FNV-1a seals verified`,
    },
    {
      name: 'codegen_has_ban3',
      passed: codegenOk,
      detail: 'C++ / HPP / TS emitters contain BAN3 + ebbe_fb',
    },
  ];

  return {
    allPassed: checks.every((c) => c.passed),
    checks,
  };
}
