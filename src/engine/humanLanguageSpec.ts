/**
 * humanLanguageSpec.ts
 * Formalizes:
 *   HWA := human_language
 *   human_language := (logical && qualia)
 *   qualia := definable
 *
 * Parses free-form human utterances into deterministic:
 *  - Logical clauses (subject, predicates, rules, actions)
 *  - Definable qualia (bounded numeric/visual/tactile definitions)
 *  - Combined 64-bit binding hash folding logicalSeal64 && qualiaSeal64
 *
 * Pure client-side TypeScript, zero external LLM calls.
 */

import {
  HWA_BAN3_Q16,
  HwaArchetype,
  clampBan3Q16,
  cons64,
  fnv1a64Str,
  formatHex64,
} from './fb0HwaForge';

export const TAG_HL_LOGICAL = 0x4c4f4743; // 'LOGC'
export const TAG_HL_QUALIA = 0x5155414c; // 'QUAL'
export const TAG_HL_BIND = 0x484c4244; // 'HLBD'

export type QualiaId =
  | 'fun'
  | 'calm'
  | 'crisp'
  | 'retro'
  | 'warm'
  | 'bold'
  | 'minimal'
  | 'snappy'
  | 'sleek'
  | 'balanced';

export interface QualiaDefinition {
  id: QualiaId;
  label: string;
  accentHex: string;
  energyBiasQ16: number;
  motionRate: number; // 0.4 .. 2.2
  tactileFeedback: 'bounce_ripple' | 'soft_glow' | 'sharp_tick' | 'scanline_pop' | 'steady_pulse';
  contrastProfile: 'vibrant' | 'balanced' | 'high_contrast' | 'muted';
  copyTone: 'playful' | 'concise' | 'analytical' | 'warm';
  definition: string;
  seal64: bigint;
}

export interface LogicalSpec {
  subject: string;
  archetypes: HwaArchetype[];
  predicates: string[];
  rules: string[];
  actions: string[];
  seal64: bigint;
}

export interface HwaHumanLanguageSpec {
  equation: 'HWA := human_language := (logical && qualia) | qualia := definable';
  utterances: string[];
  logical: LogicalSpec;
  qualia: QualiaDefinition[];
  humanLang64: bigint;
  humanLangHex64: string;
  summary: string;
}

interface QualiaLexiconEntry {
  id: QualiaId;
  keywords: readonly string[];
  label: string;
  accentHex: string;
  energyBiasQ16: number;
  motionRate: number;
  tactileFeedback: QualiaDefinition['tactileFeedback'];
  contrastProfile: QualiaDefinition['contrastProfile'];
  copyTone: QualiaDefinition['copyTone'];
  definition: string;
}

const QUALIA_LEXICON: ReadonlyArray<QualiaLexiconEntry> = [
  {
    id: 'fun',
    keywords: ['fun', 'playful', 'joy', 'lively', 'gamey', 'exciting', 'entertaining', 'colorful', 'vibrant', 'bright', 'bouncy', 'cheerful'],
    label: 'Fun / Playful',
    accentHex: '#f472b6',
    energyBiasQ16: 0x00001800,
    motionRate: 1.65,
    tactileFeedback: 'bounce_ripple',
    contrastProfile: 'vibrant',
    copyTone: 'playful',
    definition: 'accent=#F472B6, motion=1.65×, feedback=bounce_ripple, tone=playful, energy+=0x1800 Q16',
  },
  {
    id: 'calm',
    keywords: ['calm', 'serene', 'zen', 'peaceful', 'quiet', 'soft', 'gentle', 'relax', 'ambient', 'soothing'],
    label: 'Calm / Ambient',
    accentHex: '#2dd4bf',
    energyBiasQ16: -0x00000c00,
    motionRate: 0.55,
    tactileFeedback: 'soft_glow',
    contrastProfile: 'muted',
    copyTone: 'warm',
    definition: 'accent=#2DD4BF, motion=0.55×, feedback=soft_glow, tone=warm, energy-=0x0C00 Q16',
  },
  {
    id: 'crisp',
    keywords: ['crisp', 'sharp', 'precise', 'exact', 'clean', 'technical', 'analytical', 'pro', 'scientific'],
    label: 'Crisp / Precise',
    accentHex: '#38bdf8',
    energyBiasQ16: 0x00000800,
    motionRate: 1.0,
    tactileFeedback: 'sharp_tick',
    contrastProfile: 'high_contrast',
    copyTone: 'analytical',
    definition: 'accent=#38BDF8, motion=1.00×, feedback=sharp_tick, contrast=high, tone=analytical',
  },
  {
    id: 'retro',
    keywords: ['retro', 'arcade', 'pixel', '8bit', '8-bit', 'crt', 'phosphor', 'classic', 'vintage', 'old school', 'old-school'],
    label: 'Retro / Arcade',
    accentHex: '#fbbf24',
    energyBiasQ16: 0x00001400,
    motionRate: 1.35,
    tactileFeedback: 'scanline_pop',
    contrastProfile: 'high_contrast',
    copyTone: 'playful',
    definition: 'accent=#FBBF24, motion=1.35×, feedback=scanline_pop, contrast=high, tone=playful',
  },
  {
    id: 'warm',
    keywords: ['warm', 'cozy', 'friendly', 'inviting', 'human', 'kind', 'welcoming'],
    label: 'Warm / Friendly',
    accentHex: '#fb923c',
    energyBiasQ16: 0x00000600,
    motionRate: 0.85,
    tactileFeedback: 'soft_glow',
    contrastProfile: 'balanced',
    copyTone: 'warm',
    definition: 'accent=#FB923C, motion=0.85×, feedback=soft_glow, contrast=balanced, tone=warm',
  },
  {
    id: 'bold',
    keywords: ['bold', 'dramatic', 'intense', 'strong', 'loud', 'neon', 'punchy', 'epic'],
    label: 'Bold / High-Impact',
    accentHex: '#fb7185',
    energyBiasQ16: 0x00002000,
    motionRate: 1.85,
    tactileFeedback: 'scanline_pop',
    contrastProfile: 'high_contrast',
    copyTone: 'playful',
    definition: 'accent=#FB7185, motion=1.85×, feedback=scanline_pop, contrast=high, energy+=0x2000 Q16',
  },
  {
    id: 'minimal',
    keywords: ['minimal', 'simple', 'sparse', 'bare', 'lean', 'compact', 'tidy'],
    label: 'Minimal / Simple',
    accentHex: '#94a3b8',
    energyBiasQ16: -0x00000600,
    motionRate: 0.75,
    tactileFeedback: 'sharp_tick',
    contrastProfile: 'balanced',
    copyTone: 'concise',
    definition: 'accent=#94A3B8, motion=0.75×, feedback=sharp_tick, tone=concise, energy-=0x0600 Q16',
  },
  {
    id: 'snappy',
    keywords: ['snappy', 'fast', 'quick', 'responsive', 'instant', 'tactile', 'zippy'],
    label: 'Snappy / Tactile',
    accentHex: '#34d399',
    energyBiasQ16: 0x00001000,
    motionRate: 1.5,
    tactileFeedback: 'sharp_tick',
    contrastProfile: 'vibrant',
    copyTone: 'concise',
    definition: 'accent=#34D399, motion=1.50×, feedback=sharp_tick, contrast=vibrant, tone=concise',
  },
  {
    id: 'sleek',
    keywords: ['sleek', 'modern', 'polished', 'elegant', 'smooth', 'fluid'],
    label: 'Sleek / Modern',
    accentHex: '#a78bfa',
    energyBiasQ16: 0x00000400,
    motionRate: 1.15,
    tactileFeedback: 'soft_glow',
    contrastProfile: 'balanced',
    copyTone: 'concise',
    definition: 'accent=#A78BFA, motion=1.15×, feedback=soft_glow, contrast=balanced, tone=concise',
  },
];

const DEFAULT_QUALIUM: QualiaLexiconEntry = {
  id: 'balanced',
  keywords: [],
  label: 'Balanced / Deterministic',
  accentHex: '#22d3ee',
  energyBiasQ16: 0,
  motionRate: 1.0,
  tactileFeedback: 'steady_pulse',
  contrastProfile: 'balanced',
  copyTone: 'concise',
  definition: 'accent=#22D3EE, motion=1.00×, feedback=steady_pulse, contrast=balanced, BAN3 ±0x7000',
};

function makeQualium(entry: QualiaLexiconEntry): QualiaDefinition {
  const clampedBias = clampBan3Q16(entry.energyBiasQ16);
  const seal64 = fnv1a64Str(
    `${entry.id}|${entry.accentHex}|${clampedBias}|${entry.motionRate}|${entry.tactileFeedback}|${entry.definition}`,
    BigInt(TAG_HL_QUALIA)
  );
  return {
    id: entry.id,
    label: entry.label,
    accentHex: entry.accentHex,
    energyBiasQ16: clampedBias,
    motionRate: entry.motionRate,
    tactileFeedback: entry.tactileFeedback,
    contrastProfile: entry.contrastProfile,
    copyTone: entry.copyTone,
    definition: entry.definition,
    seal64,
  };
}

export function extractQualiaDefinitions(text: string): QualiaDefinition[] {
  const lower = text.toLowerCase();
  const found: QualiaDefinition[] = [];
  for (const entry of QUALIA_LEXICON) {
    if (entry.keywords.some((kw) => new RegExp(`\\b${kw.replace('-', '[- ]?')}\\b`, 'i').test(lower))) {
      found.push(makeQualium(entry));
    }
  }
  return found;
}

const LOGICAL_PATTERNS: ReadonlyArray<{
  archetype: HwaArchetype;
  keys: readonly string[];
  predicates: readonly string[];
  rules: readonly string[];
  actions: readonly string[];
}> = [
  {
    archetype: 'tic_tac_toe',
    keys: ['tic-tac-toe', 'tic tac toe', 'tictactoe', 'noughts', 'crosses', 'xo game', '3x3 game'],
    predicates: ['board(3x3)', 'turn(X|O)', 'win_lines(8)', 'draw(full_board)'],
    rules: [
      'Cell may be placed only if empty and game not ended',
      'Win triggers on 3 identical marks in row/col/diagonal',
      'Deterministic O counter-move plays automatically in solo mode (key M toggles 2P)',
    ],
    actions: ['place_mark', 'auto_opponent', 'detect_win_draw', 'reset_board'],
  },
  {
    archetype: 'encyclopedia',
    keys: ['encyclopedia', 'handbook', 'manual', 'teaching matrix', 'study guide', 'documentation', 'docs'],
    predicates: ['components(6)', 'levels(jk..academic)', 'cells(36)'],
    rules: [
      'Click body or Arrow keys cycle between the 6 core components',
      'Click top band, wheel, or key L cycles audience level (jk/gs/hs/college/layman/academic)',
      'Every component×level cell provides headline, explanation, analogy/formula, and try-it prompt',
    ],
    actions: ['select_topic', 'switch_level', 'read_card', 'export_markdown'],
  },
  {
    archetype: 'paint',
    keys: ['paint', 'brush', 'draw', 'sketch', 'canvas', 'mspaint'],
    predicates: ['palette(6_swatches)', 'strokes(max=96)', 'canvas(fb0_body)'],
    rules: ['Left bar selects active swatch color', 'Pointer click/drag appends bounded stroke'],
    actions: ['select_swatch', 'paint_stroke', 'clear_strokes'],
  },
  {
    archetype: 'platformer',
    keys: ['mario', 'platform', 'sprite', 'jump', 'arcade', 'side-scroller'],
    predicates: ['sprite_x(0.05..0.95)', 'jump_impulse(Q16)', 'tile_ground'],
    rules: ['Space/ArrowUp/click triggers jump impulse', 'ArrowLeft/ArrowRight moves sprite inside viewport'],
    actions: ['move_x', 'jump', 'decay_gravity'],
  },
  {
    archetype: 'graph_calc',
    keys: ['graph', 'calc', 'plot', 'sine', 'chart', 'equation', 'math'],
    predicates: ['expr(string)', 'phase(Q16)', 'zoom(0.4..3.0)'],
    rules: ['Wheel scales viewport zoom', 'Click probes standing-wave phase'],
    actions: ['eval_expr', 'probe_phase', 'zoom_plot'],
  },
  {
    archetype: 'gridcraft_6nf',
    keys: ['grid', '6nf', 'table', 'sheet', 'matrix', 'sql', 'spreadsheet', 'qtgrid'],
    predicates: ['matrix(4x5)', 'monotonic_6nf', 'cell_seal'],
    rules: ['Click selects R,C cell', 'Input writes verified cell override'],
    actions: ['select_cell', 'edit_cell', 'verify_seal'],
  },
  {
    archetype: 'text_editor',
    keys: ['text', 'editor', 'notepad', 'buffer', 'note'],
    predicates: ['gutter(lines)', 'buffer(string)', 'cursor'],
    rules: ['Key/input appends or deletes text inside buffer'],
    actions: ['insert_text', 'backspace', 'commit_line'],
  },
  {
    archetype: 'html_markup',
    keys: ['html', 'markup', 'dom', 'css', 'web'],
    predicates: ['source_pane', 'preview_pane', 'tag_tree'],
    rules: ['Split panes sync source edits to preview box'],
    actions: ['edit_markup', 'sync_preview'],
  },
  {
    archetype: 'image_editor',
    keys: ['image', 'photo', 'bmp', 'pixel', 'filter', 'histogram'],
    predicates: ['channel_bins', 'ban3_levels'],
    rules: ['Channel levels remain strictly clamped within BAN3'],
    actions: ['adjust_level', 'probe_pixel'],
  },
  {
    archetype: 'artcraft',
    keys: ['art', 'mandala', 'vector', 'svg', 'ornament'],
    predicates: ['symmetry(6_fold)', 'harmonic_phase'],
    rules: ['Orbit phase advances symmetrically under click/tick'],
    actions: ['shift_phase', 'zoom_mandala'],
  },
  {
    archetype: 'meshcraft',
    keys: ['mesh', 'spore', 'graphnet', 'lattice', 'topology'],
    predicates: ['nodes(6)', 'cyclic_edges'],
    rules: ['Active node cycles across topology lattice on click'],
    actions: ['select_node', 'step_wave'],
  },
  {
    archetype: 'nucleous',
    keys: ['nucleous', 'nucleus', 'quorum', 'supervisor', 'craft'],
    predicates: ['quorum(8_crafts)', 'seal_ring'],
    rules: ['Supervisor advances quorum consensus across 8 crafts'],
    actions: ['select_craft', 'verify_quorum'],
  },
  {
    archetype: 'console_io',
    keys: ['console', 'terminal', 'chat', 'diplomat'],
    predicates: ['transcript(ring)', 'persona_router'],
    rules: ['Routes human language into logical && qualia spec'],
    actions: ['intake_spec', 'dispatch_pipeline'],
  },
  {
    archetype: 'custom',
    keys: [],
    predicates: ['ban3_signal(Q16)', 'qtgrid(2x2)', 'weights_q8(64)'],
    rules: [
      `All state transitions clamped inside ±0x${HWA_BAN3_Q16.toString(16).toUpperCase()} Q16`,
      'Every Layer 1 layout slot binds at least one Layer 3 Q<T> element',
    ],
    actions: ['click_probe', 'input_update', 'tick_clamp'],
  },
];

export function hasLogicalDomainKeyword(text: string): boolean {
  const lower = text.toLowerCase();
  return LOGICAL_PATTERNS.some((p) => p.keys.some((k) => lower.includes(k)));
}

export function isQualiaOnlyUtterance(text: string): boolean {
  const q = extractQualiaDefinitions(text);
  const hasLogic = hasLogicalDomainKeyword(text);
  return q.length > 0 && !hasLogic;
}

export function parseHumanLanguageSpec(
  utterancesInput: string | readonly string[],
  fallbackArchetypes?: HwaArchetype[]
): HwaHumanLanguageSpec {
  const utterances = (Array.isArray(utterancesInput) ? utterancesInput : [utterancesInput])
    .map((u) => u.trim())
    .filter((u) => u.length > 0);
  const combined = utterances.join(' · ') || 'custom qtgrid widget';
  const lower = combined.toLowerCase();

  // Logical extraction
  const archetypes: HwaArchetype[] = [];
  const predicates: string[] = [];
  const rules: string[] = [];
  const actions: string[] = [];

  for (const pat of LOGICAL_PATTERNS) {
    if (pat.keys.some((k) => lower.includes(k))) {
      if (!archetypes.includes(pat.archetype)) archetypes.push(pat.archetype);
      predicates.push(...pat.predicates);
      rules.push(...pat.rules);
      actions.push(...pat.actions);
    }
  }

  if (archetypes.length === 0 && fallbackArchetypes && fallbackArchetypes.length > 0) {
    for (const fa of fallbackArchetypes) {
      if (!archetypes.includes(fa)) archetypes.push(fa);
      const found = LOGICAL_PATTERNS.find((p) => p.archetype === fa);
      if (found) {
        predicates.push(...found.predicates);
        rules.push(...found.rules);
        actions.push(...found.actions);
      }
    }
  }

  if (archetypes.length === 0) {
    archetypes.push('custom');
  }
  if (predicates.length === 0 || rules.length === 0 || actions.length === 0) {
    const customPat = LOGICAL_PATTERNS.find((p) => p.archetype === 'custom')!;
    if (predicates.length === 0) predicates.push(...customPat.predicates);
    if (rules.length === 0) rules.push(...customPat.rules);
    if (actions.length === 0) actions.push(...customPat.actions);
  }

  const uniquePredicates = Array.from(new Set(predicates));
  const uniqueRules = Array.from(new Set(rules));
  const uniqueActions = Array.from(new Set(actions));
  const subject = archetypes.join(' + ');

  const logicalSeal64 = fnv1a64Str(
    `L:${subject}|${uniquePredicates.join(',')}|${uniqueActions.join(',')}`,
    BigInt(TAG_HL_LOGICAL)
  );

  // Qualia extraction (definable)
  const extractedQualia = extractQualiaDefinitions(combined);
  const qualia = extractedQualia.length > 0 ? extractedQualia : [makeQualium(DEFAULT_QUALIUM)];
  const qualiaSeal64 = qualia.reduce(
    (acc, q) => cons64(acc, q.seal64, TAG_HL_QUALIA),
    BigInt(TAG_HL_QUALIA)
  );

  const humanLang64 = cons64(logicalSeal64, qualiaSeal64, TAG_HL_BIND);

  return {
    equation: 'HWA := human_language := (logical && qualia) | qualia := definable',
    utterances,
    logical: {
      subject,
      archetypes,
      predicates: uniquePredicates,
      rules: uniqueRules,
      actions: uniqueActions,
      seal64: logicalSeal64,
    },
    qualia,
    humanLang64,
    humanLangHex64: formatHex64(humanLang64),
    summary: `logical[${subject}] && qualia[${qualia.map((q) => q.id).join(', ')}]`,
  };
}
