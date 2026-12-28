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

import { AUDIENCE_LEVELS, ENCYCLOPEDIA_COMPONENTS } from './encyclopediaDocs';
import {
  buildDeepEncyclopediaDepth3Spec,
  buildEncyclopediaCppMatrixBlock,
  buildEncyclopediaTsMatrixBlock,
} from './encyclopediaHwaDeep';
import {
  BeVoiceState,
  BeWaveOverlayParams,
  buildVolumetric4dForBe,
  buildVolumetric4dForHwa,
  deriveBeVoiceMetrics,
  drawVolumetric4dTesseract25d,
  evaluateTriadFaceRayBuffer,
  projectHypervolume25d,
} from './volumetric4d';

export const FB0_W = 384;
export const FB0_H = 384;
export const FB0_CLEAR_BG = 0xff060810;
export const ORGAN_EBBE_FB = 0x9e3c;
export const MAGIC_HWA_FB0 = 0x48574130; // 'HWA0'
export const TAG_HWA_HOLON = 0x9e40;
export const TAG_HWA_LISP_NIL = 0x4c495350; // 'LISP' — (. LISP ())
export const TAG_HWA_ASM_LISP = 0x41534d4c; // 'ASML' — (. ASM (. LISP ()))
export const TAG_HWA_RING = 0x48575247; // 'HWRG' — (. HWA HWA[])
export const TAG_HWA_DUAL = 0x4857444c; // 'HWDL' — ring && (. ASM (. LISP ())) as ()
export const TAG_HWA_NIL = 0x48574e4c; // 'HWNL' — base case () resolution
export const TAG_HWA_IO_WIRE = 0x4857494f; // 'HWIO' — external I/O ↔ internal HWA wire digest
export const HWA_NIL_64 = 0n; // canonical () empty-list atom
export const STAGE_LISP_NIL = 0x01;
export const STAGE_ASM_LISP = 0x02;
export const STAGE_FACTUM_DATUM = 0x04;
export const STAGE_HWA_RING = 0x08;
export const STAGE_DUAL_VERIFIED = 0x10;
export const STAGE_HWA_ALL = 0x1f;
export const HWA_BAN3_Q16 = 0x00007000;
export const HWA_BAN3_Q8 = 0x70;
export const HWA_WEIGHTS_LEN = 64;
export const MAX_HWAS_ON_FB0 = 8;
export const HWA_HEADER_H = 18;
export const HWA_FOOTER_H = 14;
export const HWA_BTN_SIZE = 12;
export const HWA_RESIZE_GRIP = 12;
export const HWA_IO_LOG_CAP = 16;
export const HWA_FORGE_IO_LOG_CAP = 32;
export const HWA_STROKE_CAP = 96;
export const HWA_MIN_DEPTH = 3;
const MASK_U64 = 0xffffffffffffffffn;
const FNV64_OFFSET = 0xcbf29ce484222325n;
const FNV64_PRIME = 0x100000001b3n;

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
  | 'be_entity'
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
  | 'tic_tac_toe'
  | 'encyclopedia'
  | 'custom';

export type Fb0CompositorMode = 'wave_and_hwa' | 'hwa_only' | 'wave_only';
export type HwaCodeLang = 'cpp' | 'hpp' | 'ts' | 'asm' | 'lisp';

export function hwaCodeExt(lang: HwaCodeLang): string {
  switch (lang) {
    case 'hpp':
      return '_organ.hpp';
    case 'ts':
      return '.ts';
    case 'asm':
      return '.asm';
    case 'lisp':
      return '.lisp';
    default:
      return '.cpp';
  }
}

export interface HwaFactum {
  asmPole64: bigint;
  seal32: number;
  ban3Hash: number;
  ban3LimitQ16: number;
  slot: number;
  x: number;
  y: number;
  w: number;
  h: number;
  energyQ16: number;
  tickCount: number;
  weightSumQ8: number;
}

export interface HwaDatum {
  lispPole64: bigint;
  lispTail64: bigint; // (. LISP ())
  symbolName: string;
  archetype: HwaArchetype;
  sExpr: string;
}

export interface HwaAdditiveStackInfo {
  depth: number; // 0-based position from base ()
  stackSize: number; // total HWAs in (. HWA HWA[])
  expr: string; // e.g. (. H1 (. S1 ()))
  prevRingArray64: bigint; // HWA[] tail before this HWA was added
  additiveFold64: bigint; // cons64(self64, prevRingArray64, TAG_HWA_RING)
  cumulativeEnergyQ16: number; // recursive sum down to ()
  cumulativeWeightQ8: number; // recursive sum down to ()
  cumulativeTicks: number; // recursive sum down to ()
  resolvesToNil: boolean; // (. ASM (. LISP ())) => ()
}

export interface HwaNilResolution {
  hwaId: string;
  symbolName: string;
  slot: number;
  resolvedToNil: boolean;
  nilAtom64: bigint; // always 0n == ()
  steps: string[]; // (. ASM (. LISP ())) -> (. LISP ()) -> ()
  asmPoleHex64: string;
  lispTailHex64: string;
  factumDatumHex64: string;
}

export interface HwaStackResolutionReport {
  expr: string; // HWA := (. HWA HWA[])
  count: number;
  ringCons64: bigint;
  ringConsHex64: string;
  baseCaseAtom: '()';
  allResolvedToNil: boolean;
  totalEnergyQ16: number;
  totalWeightQ8: number;
  totalTicks: number;
  members: HwaNilResolution[];
}

export interface HwaAlgebraicBinding {
  stageMask: number;
  self64: bigint;
  nilAtom64: bigint; // canonical () terminator (0n)
  ringArray64: bigint; // HWA[] right-fold cons ending in ()
  ringPair64: bigint; // (. HWA HWA[])
  asmPole64: bigint;
  lispPole64: bigint;
  lispTail64: bigint; // (. LISP ())
  factumDatum64: bigint; // (. ASM (. LISP ())) resolving as ()
  binding64: bigint; // (. ringPair64 factumDatum64)
  ioWireDigest64: bigint; // external I/O ↔ internal FSM/Q<T>/algebra wire seal
  resolvesToNil: boolean;
  resolutionSteps: string[];
  factum: HwaFactum;
  datum: HwaDatum;
  verified: boolean;
}

export interface HwaRecursionStep {
  depth: number;
  id: string;
  slot: number;
  symbolName: string;
  expr: string;
  termEnergyQ16: number;
  partialEnergySumQ16: number;
  clampedPartialQ16: number;
  termWeightSumQ8: number;
  partialWeightSumQ8: number;
  termTick: number;
  partialTickSum: number;
  factumHex64: string;
  datumHex64: string;
  stepConsHex64: string;
}

export interface HwaQueryEntry {
  id: string;
  slot: number;
  symbolName: string;
  archetype: HwaArchetype;
  factumHex64: string;
  datumHex64: string;
  ringPairHex64: string;
  bindingHex64: string;
  energyQ16: number;
  weightSumQ8: number;
  tickCount: number;
  stageMask: number;
  verified: boolean;
}

export interface HwaQueryAnswerSet {
  query: string;
  predicate: string;
  normalizedExpr: string;
  matchedIds: string[];
  entries: HwaQueryEntry[];
  baseCaseReached: boolean;
  reduction: {
    count: number;
    energySumQ16: number;
    clampedEnergyQ16: number;
    weightSumQ8: number;
    tickSum: number;
    factumSum64: bigint;
    factumSumHex64: string;
    datumSum64: bigint;
    datumSumHex64: string;
    ringCons64: bigint;
    ringConsHex64: string;
    answerDigest64: bigint;
    answerDigestHex64: string;
  };
  equationChecks: {
    ringEq: boolean;
    asmLispEq: boolean;
    factumDatumAs: boolean;
    resolvesToNil: boolean;
    recursiveAddIdentity: boolean;
    allVerified: boolean;
  };
  trace: HwaRecursionStep[];
  sExpr: string;
}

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
    id: 'be_entity',
    symbolName: 'HOLON_HWA__BE_ENTITY',
    shortLabel: 'BE <>',
    title: 'Be <> · 4D Triad Face',
    archetype: 'be_entity',
    defaultPrompt: 'Be <> 4D volumetric entity with Triad Replicant Face and Standing-Wave Converse vocalization projected to 2.5D+t (non-critical path)',
    accentHex: '#22d3ee',
    defaultW: 256,
    defaultH: 280,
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
  {
    id: 'tic_tac_toe',
    symbolName: 'HOLON_HWA__TIC_TAC_TOE',
    shortLabel: 'TIC_TAC_TOE',
    title: 'TIC_TAC_TOE · 3×3 Play',
    archetype: 'tic_tac_toe',
    defaultPrompt: 'Playable tic-tac-toe 3x3 board with fun interactive interface',
    accentHex: '#f472b6',
    defaultW: 196,
    defaultH: 176,
  },
  {
    id: 'encyclopedia',
    symbolName: 'HOLON_HWA__ENCYCLOPEDIA',
    shortLabel: 'ENCYCLOPEDIA',
    title: 'encyclopedia := HWA',
    archetype: 'encyclopedia',
    defaultPrompt: 'Interactive encyclopedia := HWA teaching matrix across jk, gs, hs, college, layman, academic levels',
    accentHex: '#a78bfa',
    defaultW: 240,
    defaultH: 196,
  },
];

export type HwaWindowHitZone =
  | 'none'
  | 'close'
  | 'maximize'
  | 'minimize'
  | 'title_bar'
  | 'resize_br'
  | 'body';

export type HwaIoEventType =
  | 'click'
  | 'dblclick'
  | 'pointer_down'
  | 'pointer_move'
  | 'pointer_up'
  | 'wheel'
  | 'key_down'
  | 'key_up'
  | 'input'
  | 'focus'
  | 'blur'
  | 'move'
  | 'resize'
  | 'minimize'
  | 'maximize'
  | 'restore'
  | 'close'
  | 'query'
  | 'role_change'
  | 'pipeline_emit';

export interface HwaRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface HwaIoEvent {
  seq: number;
  targetId: string;
  type: HwaIoEventType;
  timestamp: number;
  fbX?: number;
  fbY?: number;
  localX?: number;
  localY?: number;
  button?: number;
  key?: string;
  code?: string;
  text?: string;
  deltaY?: number;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  rect?: HwaRect;
}

export type HwaIoEventInput = Omit<HwaIoEvent, 'seq' | 'targetId' | 'timestamp'>;

export interface HwaIoReply {
  seq: number;
  eventSeq: number;
  sourceId: string;
  symbolName: string;
  direction: 'hwa_to_host';
  action: string;
  detail: string;
  energyQ16: number;
  timestamp: number;
}

export interface HwaPaintStroke {
  x: number;
  y: number;
  color: string;
}

export interface HwaIoMailbox {
  focused: boolean;
  maximized: boolean;
  restoreRect: HwaRect | null;
  pointerDown: boolean;
  cursorX: number;
  cursorY: number;
  keyBuffer: string;
  lastKey: string;
  clickCount: number;
  lastEventSeq: number;
  // Interactive archetype state driven directly by captured I/O
  swatchIndex: number;
  strokes: HwaPaintStroke[];
  phaseOffset: number;
  zoom: number;
  spriteXNorm: number;
  spriteJump: number;
  selectedCell: { row: number; col: number };
  cellOverrides: Record<string, string>;
  activeNodeIndex: number;
  // Playable tic-tac-toe state
  tttBoard: string[]; // 9 cells: '' | 'X' | 'O'
  tttTurn: 'X' | 'O';
  tttWinner: '' | 'X' | 'O' | 'DRAW';
  tttWinLine: number[] | null;
  tttScore: { x: number; o: number; draw: number };
  tttSolo: boolean;
  // encyclopedia := HWA matrix cursor
  encTopicIdx: number;
  encLevelIdx: number;
  // Be <> 4D volumetric entity & non-critical-path graphics state
  beYaw: number;
  beSliceW: number;
  beVoiceState: BeVoiceState;
  beShowProjection: boolean;
  beNonCriticalEnabled: boolean;
  beMuted: boolean;
  beCaptionText: string;
  beLastViseme: string;
  beLastPhoneme: string;
  beLastSpeaker: string;
  inbox: HwaIoEvent[];
  outbox: HwaIoReply[];
}

export type HwaStructureKind =
  | 'QtGrid'
  | 'QtVBox'
  | 'QtHBox'
  | 'QtSplit'
  | 'QtStack'
  | 'QtCanvasGrid'
  | 'QtDockFrame';

export interface HwaStructureSlot {
  slotId: string;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
  region: string;
  boundElementIds: string[];
}

export interface HwaStructureLayer {
  depth: 1;
  kind: HwaStructureKind;
  label: string;
  rows: number;
  cols: number;
  slots: HwaStructureSlot[];
}

export interface HwaFsmState {
  id: string;
  label: string;
  invariant: string;
  linkedElementIds: string[];
  enteredCount: number;
}

export type HwaFsmTrigger = HwaIoEventType | 'tick' | 'query' | 'init' | 'seal';

export interface HwaFsmTransition {
  from: string;
  to: string;
  onEvent: HwaFsmTrigger;
  guard: string;
  updatesElementIds: string[];
}

export interface HwaStateMachineLayer {
  depth: 2;
  id: string;
  initialState: string;
  currentState: string;
  states: HwaFsmState[];
  transitions: HwaFsmTransition[];
  transitionCount: number;
  lastTransition: string;
}

export type HwaQtElementType =
  | 'Q<Widget>'
  | 'Q<Canvas>'
  | 'Q<LineEdit>'
  | 'Q<TextEdit>'
  | 'Q<Button>'
  | 'Q<Grid>'
  | 'Q<Slider>'
  | 'Q<Label>'
  | 'Q<Table>'
  | 'Q<Plot>'
  | 'Q<Timer>'
  | 'Q<Signal>'
  | 'Q<FsmBind>';

export interface HwaQtElement {
  id: string;
  depth: 3;
  qtType: HwaQtElementType;
  label: string;
  valueType: string;
  value: string;
  structureSlotId: string;
  row: number;
  col: number;
  fsmStateIds: string[];
  triggerEvents: Array<HwaIoEventType | 'tick' | 'query'>;
  seal64: bigint;
}

export interface HwaDepth3ValidationResult {
  valid: boolean;
  minDepth: number;
  actualDepth: number;
  structureSlotCoverage: number;
  fsmStateCoverage: number;
  errors: string[];
}

export interface HwaDepth3Spec {
  minDepth: 3;
  actualDepth: number;
  structure: HwaStructureLayer;
  fsm: HwaStateMachineLayer;
  elements: HwaQtElement[];
  verified: boolean;
  depth3Seal64: bigint;
  errors: string[];
}

export type HwaAmalgamRole = 'diplomat' | 'researcher' | 'professor' | 'engineer' | 'amalgam';

export interface HwaAmalgamStepSummary {
  step: number;
  role: HwaAmalgamRole;
  title: string;
  summary: string;
  artifactTag: string;
  handoffHex64: string;
  inHandoffHex64?: string;
  chainVerified?: boolean;
  artifactFilename?: string;
  artifactCode?: string;
  passed: boolean;
}

export interface HwaAmalgamFormalSpecMeta {
  specId: string;
  equation: string;
  specSeal64: string;
  baseDefDigest64: string;
  congruenceScore01: number;
  congruentWholeVerified: boolean;
  externalSourceCount: number;
  fallbackCount: number;
  resolvedWholeSummary: string;
  baseNilDefinitions: Array<{
    term: string;
    nilAtom: string;
    source: string;
    definition: string;
    sourceUrl?: string;
  }>;
}

export interface HwaAmalgamTrace {
  specId: string;
  rawSpec: string;
  normalizedSpec: string;
  facets: HwaArchetype[];
  pipelineDigest64: bigint;
  allPassed: boolean;
  formalSpec?: HwaAmalgamFormalSpecMeta;
  steps: HwaAmalgamStepSummary[];
}

export interface HwaHumanLanguageSummary {
  equation: string;
  logicalSubject: string;
  logicalPredicates: string[];
  logicalRules: string[];
  logicalActions: string[];
  qualia: Array<{
    id: string;
    label: string;
    accentHex: string;
    energyBiasQ16: number;
    motionRate: number;
    tactileFeedback: string;
    copyTone: string;
    definition: string;
  }>;
  humanLangHex64: string;
  summary: string;
}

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
  sourceAsm: string;
  sourceLisp: string;
  algebra: HwaAlgebraicBinding;
  additiveStack: HwaAdditiveStackInfo;
  depth3: HwaDepth3Spec;
  amalgamTrace?: HwaAmalgamTrace;
  humanLanguage?: HwaHumanLanguageSummary;
  io: HwaIoMailbox;
  createdAtTick: number;
}

export interface Fb0HwaForgeState {
  hwas: HwaInstance[];
  activeHwaId: string | null;
  compositorMode: Fb0CompositorMode;
  nextSlotSeq: number;
  nextZ: number;
  forgeTick: number;
  nextIoSeq: number;
  ioLog: Array<{
    dir: 'host_to_hwa' | 'hwa_to_host';
    hwaId: string;
    symbolName: string;
    type: string;
    detail: string;
    seq: number;
  }>;
  lastEvent: string;
}

export function createEmptyHwaIoMailbox(): HwaIoMailbox {
  return {
    focused: false,
    maximized: false,
    restoreRect: null,
    pointerDown: false,
    cursorX: 0,
    cursorY: 0,
    keyBuffer: '',
    lastKey: '',
    clickCount: 0,
    lastEventSeq: 0,
    swatchIndex: 0,
    strokes: [],
    phaseOffset: 0,
    zoom: 1,
    spriteXNorm: 0.2,
    spriteJump: 0,
    selectedCell: { row: 1, col: 0 },
    cellOverrides: {},
    activeNodeIndex: 0,
    tttBoard: ['', '', '', '', '', '', '', '', ''],
    tttTurn: 'X',
    tttWinner: '',
    tttWinLine: null,
    tttScore: { x: 0, o: 0, draw: 0 },
    tttSolo: true,
    encTopicIdx: 0,
    encLevelIdx: 4, // default to Layman
    beYaw: -0.22,
    beSliceW: 0,
    beVoiceState: 'listening',
    beShowProjection: true,
    beNonCriticalEnabled: true,
    beMuted: false,
    beCaptionText: 'Ready — type, speak, or press Space. Mute keeps captions & face live.',
    beLastViseme: 'rest',
    beLastPhoneme: '',
    beLastSpeaker: 'Be <>',
    inbox: [],
    outbox: [],
  };
}

export const HWA_PAINT_SWATCHES: ReadonlyArray<string> = [
  '#22d3ee',
  '#34d399',
  '#fbbf24',
  '#fb7185',
  '#c084fc',
  '#e2e8f0',
];

/**
 * Single source of truth for title-bar window control hitboxes and body rect.
 * Used identically by hitTestHwaWindowAction and renderHwaToFb0Canvas.
 */
export function getHwaControlRects(hwa: HwaInstance): {
  titleBar: HwaRect;
  minimizeBtn: HwaRect;
  maximizeBtn: HwaRect;
  closeBtn: HwaRect;
  resizeBr: HwaRect | null;
  body: HwaRect;
} {
  const x = Math.round(hwa.x);
  const y = Math.round(hwa.y);
  const w = Math.round(hwa.w);
  const fullH = Math.round(hwa.h);
  const h = hwa.minimized ? HWA_HEADER_H : fullH;
  const btnY = y + Math.floor((HWA_HEADER_H - HWA_BTN_SIZE) / 2);
  const gap = 2;
  const closeBtn: HwaRect = { x: x + w - 4 - HWA_BTN_SIZE, y: btnY, w: HWA_BTN_SIZE, h: HWA_BTN_SIZE };
  const maximizeBtn: HwaRect = { x: closeBtn.x - gap - HWA_BTN_SIZE, y: btnY, w: HWA_BTN_SIZE, h: HWA_BTN_SIZE };
  const minimizeBtn: HwaRect = { x: maximizeBtn.x - gap - HWA_BTN_SIZE, y: btnY, w: HWA_BTN_SIZE, h: HWA_BTN_SIZE };
  const body: HwaRect = {
    x: x + 4,
    y: y + HWA_HEADER_H + 4,
    w: Math.max(16, w - 8),
    h: Math.max(16, h - HWA_HEADER_H - 20),
  };
  const resizeBr: HwaRect | null =
    hwa.minimized || hwa.io?.maximized
      ? null
      : {
          x: x + w - HWA_RESIZE_GRIP,
          y: y + fullH - HWA_RESIZE_GRIP,
          w: HWA_RESIZE_GRIP,
          h: HWA_RESIZE_GRIP,
        };

  return {
    titleBar: { x, y, w, h: HWA_HEADER_H },
    minimizeBtn,
    maximizeBtn,
    closeBtn,
    resizeBr,
    body,
  };
}

function pointInRect(px: number, py: number, r: HwaRect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function hitTestHwaWindowAction(
  hwa: HwaInstance,
  fbX: number,
  fbY: number
): { zone: HwaWindowHitZone; localX: number; localY: number } {
  if (!hwa.visible) {
    return { zone: 'none', localX: 0, localY: 0 };
  }
  const rects = getHwaControlRects(hwa);
  const fullH = hwa.minimized ? HWA_HEADER_H : hwa.h;
  const localX = Math.round(fbX - rects.body.x);
  const localY = Math.round(fbY - rects.body.y);

  if (fbX < hwa.x || fbX > hwa.x + hwa.w || fbY < hwa.y || fbY > hwa.y + fullH) {
    return { zone: 'none', localX, localY };
  }
  if (pointInRect(fbX, fbY, rects.closeBtn)) {
    return { zone: 'close', localX, localY };
  }
  if (pointInRect(fbX, fbY, rects.maximizeBtn)) {
    return { zone: 'maximize', localX, localY };
  }
  if (pointInRect(fbX, fbY, rects.minimizeBtn)) {
    return { zone: 'minimize', localX, localY };
  }
  if (pointInRect(fbX, fbY, rects.titleBar)) {
    return { zone: 'title_bar', localX, localY };
  }
  if (rects.resizeBr && pointInRect(fbX, fbY, rects.resizeBr)) {
    return { zone: 'resize_br', localX, localY };
  }
  return { zone: 'body', localX, localY };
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
  customAccentHex?: string;
  depth3?: HwaDepth3Spec;
  extraFacets?: HwaArchetype[];
  amalgamTrace?: HwaAmalgamTrace;
  humanLanguage?: HwaHumanLanguageSummary;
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

export function formatHex64(v: bigint): string {
  return `0x${(v & MASK_U64).toString(16).toUpperCase().padStart(16, '0')}`;
}

export function addWrap64(a: bigint, b: bigint): bigint {
  return (a + b) & MASK_U64;
}

export function fnv1a64Str(input: string, seed: bigint = FNV64_OFFSET): bigint {
  let h = seed & MASK_U64;
  for (let i = 0; i < input.length; i++) {
    h ^= BigInt(input.charCodeAt(i) & 0xff);
    h = (h * FNV64_PRIME) & MASK_U64;
  }
  return h === 0n ? FNV64_PRIME : h;
}

/**
 * Deterministic 64-bit tagged cons pair matching Be::holon_l::cons64 semantics.
 * Encodes (car . cdr) as 16 little-endian bytes hashed with FNV-1a-64 + tag.
 */
export function cons64(car: bigint, cdr: bigint, tag: number): bigint {
  let h = (FNV64_OFFSET ^ BigInt(tag >>> 0)) & MASK_U64;
  let c = car & MASK_U64;
  let d = cdr & MASK_U64;
  for (let i = 0; i < 8; i++) {
    h ^= c & 0xffn;
    h = (h * FNV64_PRIME) & MASK_U64;
    c >>= 8n;
  }
  for (let i = 0; i < 8; i++) {
    h ^= d & 0xffn;
    h = (h * FNV64_PRIME) & MASK_U64;
    d >>= 8n;
  }
  return h === 0n ? FNV64_PRIME : h;
}

/** Pure recursive addition over an Int16Array weight vector. */
export function sumInt16Recursive(arr: Int16Array, idx = 0): number {
  if (idx >= arr.length) return 0;
  return arr[idx] + sumInt16Recursive(arr, idx + 1);
}

export function computeDepth3Seal64(
  spec: Pick<HwaDepth3Spec, 'structure' | 'fsm' | 'elements'>
): bigint {
  const s1 = fnv1a64Str(
    `L1:${spec.structure.kind}:${spec.structure.rows}x${spec.structure.cols}:${spec.structure.slots.map((s) => `${s.slotId}@${s.row},${s.col}`).join('|')}`,
    FNV64_OFFSET ^ 0x443331n
  );
  const s2 = fnv1a64Str(
    `L2:${spec.fsm.id}:${spec.fsm.currentState}:${spec.fsm.states.map((st) => st.id).join(',')}:${spec.fsm.transitions.map((t) => `${t.from}-${t.onEvent}->${t.to}`).join('|')}`,
    FNV64_OFFSET ^ 0x443332n
  );
  const s3 = fnv1a64Str(
    `L3:${spec.elements.map((e) => `${e.id}:${e.qtType}:${e.structureSlotId}:${e.fsmStateIds.join('+')}:${e.value}`).join('|')}`,
    FNV64_OFFSET ^ 0x443333n
  );
  const s12 = cons64(s1, s2, TAG_HWA_DUAL);
  return cons64(s12, s3, TAG_HWA_RING);
}

/**
 * Strictly validates that an HWA satisfies min_depth = 3:
 *  Layer 1: structure (e.g. QtGrid) with rows/cols and named slots
 *  Layer 2: state machine (states + transitions + valid currentState)
 *  Layer 3: Q<T> elements placed inside Layer 1 slots AND linked through Layer 2 states
 */
export function validateHwaDepth3(spec: HwaDepth3Spec | undefined | null): HwaDepth3ValidationResult {
  const errors: string[] = [];
  if (!spec) {
    return {
      valid: false,
      minDepth: HWA_MIN_DEPTH,
      actualDepth: 0,
      structureSlotCoverage: 0,
      fsmStateCoverage: 0,
      errors: ['Missing depth3 hierarchy; strict min_depth = 3 required.'],
    };
  }
  if (spec.minDepth !== HWA_MIN_DEPTH) {
    errors.push(`minDepth must be ${HWA_MIN_DEPTH} (got ${spec.minDepth}).`);
  }
  if (spec.actualDepth < HWA_MIN_DEPTH) {
    errors.push(`actualDepth must be >= ${HWA_MIN_DEPTH} (got ${spec.actualDepth}).`);
  }

  // Layer 1: Structure
  const structure = spec.structure;
  if (!structure || structure.depth !== 1) {
    errors.push('Layer 1 (structure) missing or depth != 1.');
  }
  const slotIds = new Set<string>();
  if (structure) {
    if (structure.rows < 1 || structure.cols < 1) {
      errors.push('Layer 1 structure must have rows >= 1 and cols >= 1.');
    }
    if (!Array.isArray(structure.slots) || structure.slots.length < 1) {
      errors.push('Layer 1 structure must define at least 1 slot.');
    } else {
      for (const slot of structure.slots) {
        if (!slot.slotId) errors.push('Layer 1 slot has empty slotId.');
        slotIds.add(slot.slotId);
      }
    }
  }

  // Layer 2: State Machine
  const fsm = spec.fsm;
  if (!fsm || fsm.depth !== 2) {
    errors.push('Layer 2 (fsm state machine) missing or depth != 2.');
  }
  const stateIds = new Set<string>();
  if (fsm) {
    if (!Array.isArray(fsm.states) || fsm.states.length < 2) {
      errors.push('Layer 2 state machine must have at least 2 states.');
    } else {
      for (const st of fsm.states) {
        if (!st.id) errors.push('Layer 2 state has empty id.');
        stateIds.add(st.id);
      }
    }
    if (!Array.isArray(fsm.transitions) || fsm.transitions.length < 1) {
      errors.push('Layer 2 state machine must have at least 1 transition.');
    }
    if (!stateIds.has(fsm.currentState)) {
      errors.push(`Layer 2 currentState "${fsm.currentState}" is not declared in fsm.states.`);
    }
    if (!stateIds.has(fsm.initialState)) {
      errors.push(`Layer 2 initialState "${fsm.initialState}" is not declared in fsm.states.`);
    }
    for (const tr of fsm.transitions ?? []) {
      if (!stateIds.has(tr.from) || !stateIds.has(tr.to)) {
        errors.push(`Layer 2 transition ${tr.from} -> ${tr.to} references undeclared state.`);
      }
    }
  }

  // Layer 3: Q<T> elements inside Layer 1 and linked through Layer 2
  const elements = spec.elements ?? [];
  const coveredSlots = new Set<string>();
  const coveredStates = new Set<string>();
  if (!Array.isArray(elements) || elements.length === 0) {
    errors.push('Layer 3 (Q<T> elements) cannot be empty.');
  } else {
    if (fsm && elements.length < fsm.states.length) {
      errors.push(`Layer 3 has ${elements.length} Q<T> element(s); must be >= ${fsm.states.length} to match Layer 2 states.`);
    }
    for (const el of elements) {
      if (el.depth !== 3) {
        errors.push(`Element "${el.id}" must have depth === 3.`);
      }
      if (!/^Q<[^>]+>$/.test(el.qtType)) {
        errors.push(`Element "${el.id}" qtType "${el.qtType}" must match Q<T>.`);
      }
      if (!slotIds.has(el.structureSlotId)) {
        errors.push(`Element "${el.id}" references missing Layer 1 slot "${el.structureSlotId}".`);
      } else {
        coveredSlots.add(el.structureSlotId);
      }
      if (!Array.isArray(el.fsmStateIds) || el.fsmStateIds.length === 0) {
        errors.push(`Element "${el.id}" must link through at least one Layer 2 state.`);
      } else {
        for (const sid of el.fsmStateIds) {
          if (!stateIds.has(sid)) {
            errors.push(`Element "${el.id}" links to undeclared Layer 2 state "${sid}".`);
          } else {
            coveredStates.add(sid);
          }
        }
      }
    }
  }

  const slotCoverage = slotIds.size > 0 ? coveredSlots.size / slotIds.size : 0;
  const stateCoverage = stateIds.size > 0 ? coveredStates.size / stateIds.size : 0;
  if (slotIds.size > 0 && coveredSlots.size < slotIds.size) {
    errors.push(`Layer 1 slot coverage incomplete (${coveredSlots.size}/${slotIds.size} slots populated by Q<T>).`);
  }
  if (stateIds.size > 0 && coveredStates.size < stateIds.size) {
    errors.push(`Layer 2 state coverage incomplete (${coveredStates.size}/${stateIds.size} states linked by Q<T>).`);
  }

  return {
    valid: errors.length === 0,
    minDepth: HWA_MIN_DEPTH,
    actualDepth: Math.min(spec.actualDepth, structure && fsm && elements.length > 0 ? HWA_MIN_DEPTH : 0),
    structureSlotCoverage: slotCoverage,
    fsmStateCoverage: stateCoverage,
    errors,
  };
}

interface Depth3ArchetypeBlueprint {
  structureKind: HwaStructureKind;
  rows: number;
  cols: number;
  structureLabel: string;
  slotDefs: Array<{ slotId: string; row: number; col: number; region: string; rowSpan?: number; colSpan?: number }>;
  stateDefs: Array<{ id: string; label: string; invariant: string }>;
  transitionDefs: Array<{ from: string; to: string; onEvent: HwaFsmTrigger; guard: string }>;
  elementDefs: Array<{
    id: string;
    qtType: HwaQtElementType;
    label: string;
    valueType: string;
    initialValue: string;
    slotId: string;
    fsmStateIds: string[];
    triggerEvents: Array<HwaIoEventType | 'tick' | 'query'>;
  }>;
}

function getArchetypeBlueprint(archetype: HwaArchetype): Depth3ArchetypeBlueprint {
  switch (archetype) {
    case 'paint':
      return {
        structureKind: 'QtGrid',
        rows: 2,
        cols: 2,
        structureLabel: 'QtGrid(2×2) Raster Studio',
        slotDefs: [
          { slotId: 'slot_palette', row: 0, col: 0, region: 'swatch_bar' },
          { slotId: 'slot_canvas', row: 0, col: 1, region: 'raster_stage' },
          { slotId: 'slot_brush', row: 1, col: 0, region: 'brush_ctrl' },
          { slotId: 'slot_seal', row: 1, col: 1, region: 'ban3_footer' },
        ],
        stateDefs: [
          { id: 'IDLE', label: 'Idle Ready', invariant: 'strokes <= 96 && BAN3' },
          { id: 'PICK_COLOR', label: 'Pick Swatch', invariant: '0 <= swatchIndex < 6' },
          { id: 'DRAWING', label: 'Active Stroke', invariant: 'pointerDown || click' },
          { id: 'MINIMIZED', label: 'Collapsed', invariant: 'minimized == true' },
        ],
        transitionDefs: [
          { from: 'IDLE', to: 'PICK_COLOR', onEvent: 'click', guard: 'localX <= 14' },
          { from: 'PICK_COLOR', to: 'DRAWING', onEvent: 'pointer_down', guard: 'localX > 14' },
          { from: 'IDLE', to: 'DRAWING', onEvent: 'pointer_down', guard: 'inBody' },
          { from: 'DRAWING', to: 'DRAWING', onEvent: 'pointer_move', guard: 'pointerDown' },
          { from: 'DRAWING', to: 'IDLE', onEvent: 'pointer_up', guard: 'true' },
          { from: 'IDLE', to: 'MINIMIZED', onEvent: 'minimize', guard: 'wm_min' },
          { from: 'MINIMIZED', to: 'IDLE', onEvent: 'restore', guard: 'wm_restore' },
          { from: 'IDLE', to: 'IDLE', onEvent: 'tick', guard: 'BAN3_clamp' },
        ],
        elementDefs: [
          { id: 'q_swatch_grid', qtType: 'Q<Grid>', label: 'SwatchMatrix', valueType: 'q8_palette', initialValue: '#22d3ee', slotId: 'slot_palette', fsmStateIds: ['PICK_COLOR', 'IDLE'], triggerEvents: ['click'] },
          { id: 'q_raster_canvas', qtType: 'Q<Canvas>', label: 'Fb0RasterCanvas', valueType: 'stroke_vec', initialValue: '0 strokes', slotId: 'slot_canvas', fsmStateIds: ['DRAWING', 'IDLE'], triggerEvents: ['pointer_down', 'pointer_move', 'pointer_up', 'click'] },
          { id: 'q_brush_slider', qtType: 'Q<Slider>', label: 'BrushZoom', valueType: 'q16_scale', initialValue: '1.00x', slotId: 'slot_brush', fsmStateIds: ['DRAWING', 'PICK_COLOR'], triggerEvents: ['wheel', 'key_down'] },
          { id: 'q_seal_status', qtType: 'Q<Label>', label: 'Ban3SealState', valueType: 'fsm_state', initialValue: 'IDLE', slotId: 'slot_seal', fsmStateIds: ['IDLE', 'MINIMIZED'], triggerEvents: ['tick', 'query'] },
        ],
      };

    case 'graph_calc':
      return {
        structureKind: 'QtGrid',
        rows: 2,
        cols: 2,
        structureLabel: 'QtGrid(2×2) Q16 Plotter',
        slotDefs: [
          { slotId: 'slot_expr', row: 0, col: 0, region: 'expr_input' },
          { slotId: 'slot_plot', row: 0, col: 1, region: 'wave_plot' },
          { slotId: 'slot_zoom', row: 1, col: 0, region: 'scale_knob' },
          { slotId: 'slot_readout', row: 1, col: 1, region: 'q16_readout' },
        ],
        stateDefs: [
          { id: 'READY', label: 'Ready', invariant: 'zoom in [0.4,3.0]' },
          { id: 'EVAL', label: 'Evaluate Expr', invariant: 'expr.len >= 0' },
          { id: 'PROBING', label: 'Phase Probe', invariant: 'abs(E) <= 0x7000' },
          { id: 'ZOOMED', label: 'Scale Zoom', invariant: 'deltaY != 0' },
        ],
        transitionDefs: [
          { from: 'READY', to: 'EVAL', onEvent: 'input', guard: 'text.len > 0' },
          { from: 'EVAL', to: 'PROBING', onEvent: 'key_down', guard: 'Enter|key' },
          { from: 'READY', to: 'PROBING', onEvent: 'click', guard: 'inPlot' },
          { from: 'PROBING', to: 'ZOOMED', onEvent: 'wheel', guard: 'deltaY != 0' },
          { from: 'ZOOMED', to: 'READY', onEvent: 'blur', guard: 'true' },
          { from: 'PROBING', to: 'READY', onEvent: 'tick', guard: 'BAN3_clamp' },
        ],
        elementDefs: [
          { id: 'q_expr_edit', qtType: 'Q<LineEdit>', label: 'EquationExpr', valueType: 'string', initialValue: 'sin(φ+ψ)', slotId: 'slot_expr', fsmStateIds: ['EVAL', 'READY'], triggerEvents: ['input', 'key_down'] },
          { id: 'q_wave_plot', qtType: 'Q<Plot>', label: 'StandingWavePlot', valueType: 'phase_q16', initialValue: 'φ=0.00', slotId: 'slot_plot', fsmStateIds: ['PROBING', 'READY'], triggerEvents: ['click', 'pointer_move'] },
          { id: 'q_zoom_slider', qtType: 'Q<Slider>', label: 'ZoomFactor', valueType: 'q16_scale', initialValue: '1.00x', slotId: 'slot_zoom', fsmStateIds: ['ZOOMED', 'PROBING'], triggerEvents: ['wheel'] },
          { id: 'q_q16_readout', qtType: 'Q<Label>', label: 'EnergyQ16', valueType: 'int32_q16', initialValue: '0 Q16', slotId: 'slot_readout', fsmStateIds: ['READY', 'EVAL'], triggerEvents: ['tick', 'query'] },
        ],
      };

    case 'gridcraft_6nf':
      return {
        structureKind: 'QtGrid',
        rows: 2,
        cols: 2,
        structureLabel: 'QtGrid(2×2) 6NF Relational Matrix',
        slotDefs: [
          { slotId: 'slot_header', row: 0, col: 0, region: 'schema_bar' },
          { slotId: 'slot_table', row: 0, col: 1, region: 'matrix_6nf' },
          { slotId: 'slot_editor', row: 1, col: 0, region: 'cell_editor' },
          { slotId: 'slot_ledger', row: 1, col: 1, region: 'ledger_seal' },
        ],
        stateDefs: [
          { id: 'BROWSE', label: 'Browse Ledger', invariant: '6NF monotonic' },
          { id: 'CELL_SELECTED', label: 'Cell Selected', invariant: 'R in 0..3, C in 0..4' },
          { id: 'EDIT_CELL', label: 'Edit Cell', invariant: 'override non-empty' },
          { id: 'VERIFIED', label: 'Seal Verified', invariant: 'stageMask == 0x1F' },
        ],
        transitionDefs: [
          { from: 'BROWSE', to: 'CELL_SELECTED', onEvent: 'click', guard: 'inGrid' },
          { from: 'CELL_SELECTED', to: 'EDIT_CELL', onEvent: 'input', guard: 'text.len > 0' },
          { from: 'CELL_SELECTED', to: 'CELL_SELECTED', onEvent: 'key_down', guard: 'ArrowKeys' },
          { from: 'EDIT_CELL', to: 'VERIFIED', onEvent: 'key_down', guard: 'Enter' },
          { from: 'VERIFIED', to: 'BROWSE', onEvent: 'tick', guard: 'seal_ok' },
        ],
        elementDefs: [
          { id: 'q_schema_lbl', qtType: 'Q<Label>', label: 'Schema6NF', valueType: 'string', initialValue: '6NF 4×5', slotId: 'slot_header', fsmStateIds: ['BROWSE', 'VERIFIED'], triggerEvents: ['query'] },
          { id: 'q_6nf_table', qtType: 'Q<Table>', label: 'LedgerMatrix', valueType: 'cell_6nf', initialValue: 'R1C0', slotId: 'slot_table', fsmStateIds: ['CELL_SELECTED', 'BROWSE'], triggerEvents: ['click', 'key_down'] },
          { id: 'q_cell_input', qtType: 'Q<LineEdit>', label: 'CellOverride', valueType: 'string', initialValue: '—', slotId: 'slot_editor', fsmStateIds: ['EDIT_CELL', 'CELL_SELECTED'], triggerEvents: ['input', 'key_down'] },
          { id: 'q_seal_bind', qtType: 'Q<FsmBind>', label: 'MonotonicSeal', valueType: 'u64_hex', initialValue: '0x1F', slotId: 'slot_ledger', fsmStateIds: ['VERIFIED', 'EDIT_CELL'], triggerEvents: ['tick', 'query'] },
        ],
      };

    case 'platformer':
      return {
        structureKind: 'QtDockFrame',
        rows: 2,
        cols: 2,
        structureLabel: 'QtDockFrame(2×2) Sprite Runner',
        slotDefs: [
          { slotId: 'slot_hud', row: 0, col: 0, region: 'hud_bar' },
          { slotId: 'slot_stage', row: 0, col: 1, region: 'tile_stage' },
          { slotId: 'slot_pad', row: 1, col: 0, region: 'input_pad' },
          { slotId: 'slot_timer', row: 1, col: 1, region: 'frame_clock' },
        ],
        stateDefs: [
          { id: 'IDLE', label: 'Standby', invariant: 'xNorm in [0.05,0.95]' },
          { id: 'RUNNING', label: 'Running', invariant: 'dx != 0' },
          { id: 'JUMPING', label: 'Airborne', invariant: 'spriteJump >= 0' },
          { id: 'PAUSED', label: 'Paused', invariant: 'minimized || blur' },
        ],
        transitionDefs: [
          { from: 'IDLE', to: 'RUNNING', onEvent: 'key_down', guard: 'ArrowLeft|ArrowRight' },
          { from: 'RUNNING', to: 'JUMPING', onEvent: 'key_down', guard: 'Space|ArrowUp' },
          { from: 'IDLE', to: 'JUMPING', onEvent: 'click', guard: 'inStage' },
          { from: 'JUMPING', to: 'IDLE', onEvent: 'tick', guard: 'spriteJump == 0' },
          { from: 'IDLE', to: 'PAUSED', onEvent: 'minimize', guard: 'wm_min' },
          { from: 'PAUSED', to: 'IDLE', onEvent: 'restore', guard: 'wm_restore' },
        ],
        elementDefs: [
          { id: 'q_hud_score', qtType: 'Q<Label>', label: 'StageHud', valueType: 'int32_q16', initialValue: 'x=20%', slotId: 'slot_hud', fsmStateIds: ['IDLE', 'RUNNING'], triggerEvents: ['tick'] },
          { id: 'q_tile_stage', qtType: 'Q<Canvas>', label: 'TileViewport', valueType: 'sprite_xy', initialValue: '0.20,0', slotId: 'slot_stage', fsmStateIds: ['RUNNING', 'JUMPING'], triggerEvents: ['click', 'key_down'] },
          { id: 'q_jump_btn', qtType: 'Q<Button>', label: 'JumpAction', valueType: 'bool', initialValue: 'ready', slotId: 'slot_pad', fsmStateIds: ['JUMPING', 'PAUSED'], triggerEvents: ['key_down', 'click'] },
          { id: 'q_frame_timer', qtType: 'Q<Timer>', label: 'TickClock', valueType: 'u32_tick', initialValue: 't=0', slotId: 'slot_timer', fsmStateIds: ['PAUSED', 'IDLE'], triggerEvents: ['tick'] },
        ],
      };

    case 'console_io':
      return {
        structureKind: 'QtVBox',
        rows: 3,
        cols: 1,
        structureLabel: 'QtVBox(3×1) Multi-Role Console HWA',
        slotDefs: [
          { slotId: 'slot_toolbar', row: 0, col: 0, region: 'role_toolbar' },
          { slotId: 'slot_transcript', row: 1, col: 0, region: 'io_transcript' },
          { slotId: 'slot_input', row: 2, col: 0, region: 'spec_line_edit' },
        ],
        stateDefs: [
          { id: 'LISTENING', label: 'Listening', invariant: 'ready for spec' },
          { id: 'INTAKE', label: 'Diplomat Intake', invariant: 'text.len > 0' },
          { id: 'PIPELINE_RUN', label: 'Role Pipeline', invariant: 'R→P→E active' },
          { id: 'EMITTED', label: 'Amalgam Emitted', invariant: 'depth == 3' },
        ],
        transitionDefs: [
          { from: 'LISTENING', to: 'INTAKE', onEvent: 'input', guard: 'text.len > 0' },
          { from: 'INTAKE', to: 'PIPELINE_RUN', onEvent: 'key_down', guard: 'Enter' },
          { from: 'INTAKE', to: 'PIPELINE_RUN', onEvent: 'pipeline_emit', guard: 'amalgam == true' },
          { from: 'LISTENING', to: 'PIPELINE_RUN', onEvent: 'pipeline_emit', guard: 'spec.valid' },
          { from: 'PIPELINE_RUN', to: 'EMITTED', onEvent: 'query', guard: 'stage == 0x1F' },
          { from: 'PIPELINE_RUN', to: 'EMITTED', onEvent: 'pipeline_emit', guard: 'depth == 3' },
          { from: 'EMITTED', to: 'LISTENING', onEvent: 'tick', guard: 'ready' },
          { from: 'LISTENING', to: 'INTAKE', onEvent: 'focus', guard: 'focused' },
          { from: 'LISTENING', to: 'INTAKE', onEvent: 'role_change', guard: 'role in D|R|P|E|auto' },
        ],
        elementDefs: [
          { id: 'q_role_bar', qtType: 'Q<Button>', label: 'PersonaRouter', valueType: 'role_mode', initialValue: 'auto', slotId: 'slot_toolbar', fsmStateIds: ['LISTENING', 'PIPELINE_RUN'], triggerEvents: ['click', 'focus', 'role_change'] },
          { id: 'q_transcript', qtType: 'Q<TextEdit>', label: 'RoleTranscript', valueType: 'stream_log', initialValue: 'ready', slotId: 'slot_transcript', fsmStateIds: ['PIPELINE_RUN', 'EMITTED'], triggerEvents: ['wheel', 'query', 'pipeline_emit'] },
          { id: 'q_spec_input', qtType: 'Q<LineEdit>', label: 'SpecInput', valueType: 'string', initialValue: '', slotId: 'slot_input', fsmStateIds: ['INTAKE', 'LISTENING'], triggerEvents: ['input', 'key_down'] },
          { id: 'q_pipeline_sig', qtType: 'Q<Signal>', label: 'HandoffSignal', valueType: 'u64_hex', initialValue: 'D→R→P→E', slotId: 'slot_toolbar', fsmStateIds: ['EMITTED', 'INTAKE'], triggerEvents: ['tick', 'query', 'pipeline_emit'] },
        ],
      };

    case 'text_editor':
    case 'html_markup':
      return {
        structureKind: 'QtSplit',
        rows: 2,
        cols: 2,
        structureLabel: archetype === 'html_markup' ? 'QtSplit(2×2) Markup Split' : 'QtSplit(2×2) Source Editor',
        slotDefs: [
          { slotId: 'slot_gutter', row: 0, col: 0, region: 'line_gutter' },
          { slotId: 'slot_buffer', row: 0, col: 1, region: 'text_buffer' },
          { slotId: 'slot_preview', row: 1, col: 0, region: 'preview_pane' },
          { slotId: 'slot_status', row: 1, col: 1, region: 'cursor_status' },
        ],
        stateDefs: [
          { id: 'VIEW', label: 'Viewing', invariant: 'buffer valid' },
          { id: 'EDITING', label: 'Editing Buffer', invariant: 'cursor inside len' },
          { id: 'PREVIEW', label: 'Sync Preview', invariant: 'dirty cleared' },
        ],
        transitionDefs: [
          { from: 'VIEW', to: 'EDITING', onEvent: 'input', guard: 'text.len > 0' },
          { from: 'VIEW', to: 'EDITING', onEvent: 'key_down', guard: 'printable|Backspace' },
          { from: 'EDITING', to: 'PREVIEW', onEvent: 'key_down', guard: 'Enter' },
          { from: 'PREVIEW', to: 'VIEW', onEvent: 'tick', guard: 'synced' },
        ],
        elementDefs: [
          { id: 'q_gutter', qtType: 'Q<Label>', label: 'LineGutter', valueType: 'u32_lines', initialValue: 'L1', slotId: 'slot_gutter', fsmStateIds: ['VIEW', 'EDITING'], triggerEvents: ['wheel'] },
          { id: 'q_text_edit', qtType: 'Q<TextEdit>', label: 'SourceBuffer', valueType: 'string', initialValue: '', slotId: 'slot_buffer', fsmStateIds: ['EDITING', 'VIEW'], triggerEvents: ['input', 'key_down', 'click'] },
          { id: 'q_preview_w', qtType: 'Q<Widget>', label: 'RenderPreview', valueType: 'dom_box', initialValue: 'synced', slotId: 'slot_preview', fsmStateIds: ['PREVIEW', 'VIEW'], triggerEvents: ['click', 'query'] },
          { id: 'q_cursor_lbl', qtType: 'Q<Label>', label: 'CursorState', valueType: 'fsm_state', initialValue: 'VIEW', slotId: 'slot_status', fsmStateIds: ['VIEW', 'EDITING', 'PREVIEW'], triggerEvents: ['tick'] },
        ],
      };

    case 'image_editor':
    case 'artcraft':
    case 'meshcraft':
    case 'nucleous': {
      const kind: HwaStructureKind = archetype === 'nucleous' ? 'QtStack' : archetype === 'image_editor' ? 'QtSplit' : 'QtCanvasGrid';
      return {
        structureKind: kind,
        rows: 2,
        cols: 2,
        structureLabel: `${kind}(2×2) ${archetype.toUpperCase()}`,
        slotDefs: [
          { slotId: 'slot_stage', row: 0, col: 0, region: 'primary_stage' },
          { slotId: 'slot_inspector', row: 0, col: 1, region: 'inspector_pane' },
          { slotId: 'slot_controls', row: 1, col: 0, region: 'param_controls' },
          { slotId: 'slot_quorum', row: 1, col: 1, region: 'seal_ring' },
        ],
        stateDefs: [
          { id: 'IDLE', label: 'Idle', invariant: 'BAN3 ±0x7000' },
          { id: 'SELECT_NODE', label: 'Select Active', invariant: 'node >= 0' },
          { id: 'TRANSFORM', label: 'Transform Phase', invariant: 'zoom in [0.4,3.0]' },
        ],
        transitionDefs: [
          { from: 'IDLE', to: 'SELECT_NODE', onEvent: 'click', guard: 'inStage' },
          { from: 'SELECT_NODE', to: 'TRANSFORM', onEvent: 'wheel', guard: 'deltaY != 0' },
          { from: 'TRANSFORM', to: 'IDLE', onEvent: 'tick', guard: 'clamped' },
          { from: 'SELECT_NODE', to: 'IDLE', onEvent: 'blur', guard: 'true' },
        ],
        elementDefs: [
          { id: 'q_stage_canvas', qtType: 'Q<Canvas>', label: 'VisualStage', valueType: 'phase_q16', initialValue: 'φ=0.00', slotId: 'slot_stage', fsmStateIds: ['IDLE', 'SELECT_NODE'], triggerEvents: ['click', 'pointer_move'] },
          { id: 'q_inspector_lbl', qtType: 'Q<Label>', label: 'NodeInspector', valueType: 'u32_idx', initialValue: 'node #0', slotId: 'slot_inspector', fsmStateIds: ['SELECT_NODE'], triggerEvents: ['click', 'key_down'] },
          { id: 'q_phase_slider', qtType: 'Q<Slider>', label: 'PhaseZoom', valueType: 'q16_scale', initialValue: '1.00x', slotId: 'slot_controls', fsmStateIds: ['TRANSFORM'], triggerEvents: ['wheel'] },
          { id: 'q_ring_bind', qtType: 'Q<FsmBind>', label: 'SealRingBind', valueType: 'u64_hex', initialValue: '0x1F', slotId: 'slot_quorum', fsmStateIds: ['IDLE', 'TRANSFORM'], triggerEvents: ['tick', 'query'] },
        ],
      };
    }

    case 'tic_tac_toe':
      return {
        structureKind: 'QtGrid',
        rows: 3,
        cols: 3,
        structureLabel: 'QtGrid(3×3) Tic-Tac-Toe Board',
        slotDefs: [
          { slotId: 'slot_board', row: 0, col: 0, region: 'grid_3x3' },
          { slotId: 'slot_turn', row: 0, col: 1, region: 'turn_banner' },
          { slotId: 'slot_score', row: 1, col: 0, region: 'score_counter' },
          { slotId: 'slot_controls', row: 2, col: 2, region: 'reset_mode' },
        ],
        stateDefs: [
          { id: 'TURN_X', label: 'Player X Turn', invariant: 'emptyCells > 0' },
          { id: 'TURN_O', label: 'Player O Turn', invariant: 'emptyCells > 0' },
          { id: 'WIN', label: 'Line Victory', invariant: 'winLine.len == 3' },
          { id: 'DRAW', label: 'Board Draw', invariant: 'emptyCells == 0' },
        ],
        transitionDefs: [
          { from: 'TURN_X', to: 'TURN_O', onEvent: 'click', guard: 'cellEmpty && !win' },
          { from: 'TURN_O', to: 'TURN_X', onEvent: 'click', guard: 'cellEmpty && !win' },
          { from: 'TURN_X', to: 'WIN', onEvent: 'click', guard: 'threeInRow(X)' },
          { from: 'TURN_O', to: 'WIN', onEvent: 'click', guard: 'threeInRow(O)' },
          { from: 'TURN_X', to: 'DRAW', onEvent: 'click', guard: 'boardFull' },
          { from: 'WIN', to: 'TURN_X', onEvent: 'key_down', guard: 'key==R' },
          { from: 'DRAW', to: 'TURN_X', onEvent: 'click', guard: 'reset' },
        ],
        elementDefs: [
          { id: 'q_board_grid', qtType: 'Q<Grid>', label: 'Board3x3', valueType: 'char[9]', initialValue: '.........', slotId: 'slot_board', fsmStateIds: ['TURN_X', 'TURN_O', 'WIN', 'DRAW'], triggerEvents: ['click', 'pointer_move'] },
          { id: 'q_turn_lbl', qtType: 'Q<Label>', label: 'TurnIndicator', valueType: 'enum', initialValue: 'X', slotId: 'slot_turn', fsmStateIds: ['TURN_X', 'TURN_O', 'WIN', 'DRAW'], triggerEvents: ['click', 'key_down'] },
          { id: 'q_score_lcd', qtType: 'Q<Label>', label: 'MatchScore', valueType: 'struct{x,o,d}', initialValue: '0:0:0', slotId: 'slot_score', fsmStateIds: ['WIN', 'DRAW'], triggerEvents: ['click'] },
          { id: 'q_mode_btn', qtType: 'Q<Button>', label: 'ModeReset', valueType: 'bool_solo', initialValue: 'SOLO/R', slotId: 'slot_controls', fsmStateIds: ['TURN_X', 'WIN', 'DRAW'], triggerEvents: ['key_down', 'click'] },
        ],
      };

    case 'encyclopedia':
      return {
        structureKind: 'QtGrid',
        rows: 6,
        cols: 6,
        structureLabel: 'QtGrid(6×6) encyclopedia := HWA Teaching Matrix',
        slotDefs: [
          { slotId: 'slot_matrix', row: 0, col: 0, region: 'components_x_levels' },
          { slotId: 'slot_level', row: 0, col: 1, region: 'audience_selector' },
          { slotId: 'slot_card', row: 1, col: 0, region: 'study_card' },
          { slotId: 'slot_export', row: 5, col: 5, region: 'md_export_bind' },
        ],
        stateDefs: [
          { id: 'BROWSE', label: 'Browse Components', invariant: 'topic in 0..5' },
          { id: 'SELECT_LEVEL', label: 'Switch Audience Level', invariant: 'level in jk..academic' },
          { id: 'STUDY', label: 'Read Study Card', invariant: 'depth == 3' },
          { id: 'EXPORT', label: 'Markdown Export Ready', invariant: 'cells == 36' },
        ],
        transitionDefs: [
          { from: 'BROWSE', to: 'SELECT_LEVEL', onEvent: 'key_down', guard: 'key==L' },
          { from: 'BROWSE', to: 'SELECT_LEVEL', onEvent: 'wheel', guard: 'deltaY!=0' },
          { from: 'SELECT_LEVEL', to: 'STUDY', onEvent: 'click', guard: 'inBody' },
          { from: 'STUDY', to: 'BROWSE', onEvent: 'key_down', guard: 'arrowKey' },
          { from: 'STUDY', to: 'EXPORT', onEvent: 'query', guard: 'exportMd' },
        ],
        elementDefs: [
          { id: 'q_enc_matrix', qtType: 'Q<Table>', label: 'TeachingMatrix6x6', valueType: 'matrix[6][6]', initialValue: 'standing_wave@layman', slotId: 'slot_matrix', fsmStateIds: ['BROWSE', 'STUDY'], triggerEvents: ['click', 'key_down'] },
          { id: 'q_enc_level', qtType: 'Q<Button>', label: 'AudienceLevel', valueType: 'enum{jk,gs,hs,college,layman,academic}', initialValue: 'layman', slotId: 'slot_level', fsmStateIds: ['SELECT_LEVEL'], triggerEvents: ['click', 'key_down', 'wheel'] },
          { id: 'q_enc_card', qtType: 'Q<Label>', label: 'StudyCard', valueType: 'utf8_doc', initialValue: 'encyclopedia := HWA', slotId: 'slot_card', fsmStateIds: ['BROWSE', 'STUDY'], triggerEvents: ['click'] },
          { id: 'q_enc_bind', qtType: 'Q<FsmBind>', label: 'MatrixExportBind', valueType: 'u32_cells', initialValue: '36/36', slotId: 'slot_export', fsmStateIds: ['EXPORT', 'STUDY'], triggerEvents: ['query'] },
        ],
      };

    case 'be_entity':
      return {
        structureKind: 'QtStack',
        rows: 3,
        cols: 1,
        structureLabel: 'QtStack(3×1) Be <> · 4D Volumetric Entity → 2.5D+t (NCP)',
        slotDefs: [
          { slotId: 'slot_face', row: 0, col: 0, region: 'triad_replicant_face' },
          { slotId: 'slot_wave', row: 1, col: 0, region: 'standing_wave_converse' },
          { slotId: 'slot_4d_slice', row: 2, col: 0, region: 'hypervolume_25d_t_ncp' },
        ],
        stateDefs: [
          { id: 'LISTENING', label: 'Listening (ψ⁺)', invariant: 'BAN3 ±0x7000' },
          { id: 'THINKING', label: 'Thinking (interference)', invariant: 'draft.len > 0' },
          { id: 'VOCALIZING', label: 'Vocalizing (model_pure_wave)', invariant: 'lipOpen > 0.1' },
          { id: 'PHASE_LOCKED', label: 'Phase Locked (ψ⁺↔ψ⁻)', invariant: 'phaseLocked == true' },
        ],
        transitionDefs: [
          { from: 'LISTENING', to: 'THINKING', onEvent: 'input', guard: 'text.len > 0' },
          { from: 'THINKING', to: 'VOCALIZING', onEvent: 'pipeline_emit', guard: 'emit' },
          { from: 'LISTENING', to: 'VOCALIZING', onEvent: 'query', guard: 'query' },
          { from: 'VOCALIZING', to: 'PHASE_LOCKED', onEvent: 'tick', guard: 'phaseLocked' },
          { from: 'PHASE_LOCKED', to: 'LISTENING', onEvent: 'click', guard: 'inBody' },
        ],
        elementDefs: [
          { id: 'q_triad_face', qtType: 'Q<Canvas>', label: 'TriadReplicantFace', valueType: 'fb0_canvas', initialValue: 'koubo_sdf_ncp', slotId: 'slot_face', fsmStateIds: ['LISTENING', 'VOCALIZING'], triggerEvents: ['click', 'pointer_move', 'key_down'] },
          { id: 'q_wave_converse', qtType: 'Q<Plot>', label: 'StandingWaveConverse', valueType: 'wave_64_q16', initialValue: 'ψ⁻-(ψ⁺>>1)', slotId: 'slot_wave', fsmStateIds: ['THINKING', 'VOCALIZING', 'PHASE_LOCKED'], triggerEvents: ['input', 'pipeline_emit', 'query'] },
          { id: 'q_4d_hypercube', qtType: 'Q<Widget>', label: 'Volumetric4Dto25Dt', valueType: 'tesseract_25d', initialValue: '2.5D+t NCP', slotId: 'slot_4d_slice', fsmStateIds: ['LISTENING', 'PHASE_LOCKED'], triggerEvents: ['wheel', 'key_down'] },
          { id: 'q_voice_state', qtType: 'Q<FsmBind>', label: 'VoiceState', valueType: 'fsm_state', initialValue: 'LISTENING', slotId: 'slot_wave', fsmStateIds: ['LISTENING', 'THINKING', 'VOCALIZING', 'PHASE_LOCKED'], triggerEvents: ['tick', 'input', 'pipeline_emit', 'query'] },
          { id: 'q_slice_w', qtType: 'Q<Slider>', label: 'HyperplaneW', valueType: 'int32_q16', initialValue: '0 Q16', slotId: 'slot_4d_slice', fsmStateIds: ['LISTENING', 'THINKING'], triggerEvents: ['wheel', 'key_down'] },
        ],
      };

    default:
      return {
        structureKind: 'QtGrid',
        rows: 2,
        cols: 2,
        structureLabel: 'QtGrid(2×2) HWA Organ',
        slotDefs: [
          { slotId: 'slot_header', row: 0, col: 0, region: 'header_bar' },
          { slotId: 'slot_main', row: 0, col: 1, region: 'organ_surface' },
          { slotId: 'slot_ctrl', row: 1, col: 0, region: 'action_ctrl' },
          { slotId: 'slot_state', row: 1, col: 1, region: 'fsm_status' },
        ],
        stateDefs: [
          { id: 'IDLE', label: 'Idle', invariant: 'BAN3 ±0x7000' },
          { id: 'ACTIVE', label: 'Active I/O', invariant: 'focused || event' },
          { id: 'UPDATED', label: 'State Updated', invariant: 'depth == 3' },
        ],
        transitionDefs: [
          { from: 'IDLE', to: 'ACTIVE', onEvent: 'click', guard: 'inBody' },
          { from: 'IDLE', to: 'ACTIVE', onEvent: 'focus', guard: 'true' },
          { from: 'ACTIVE', to: 'UPDATED', onEvent: 'input', guard: 'text.len > 0' },
          { from: 'ACTIVE', to: 'UPDATED', onEvent: 'key_down', guard: 'anyKey' },
          { from: 'UPDATED', to: 'IDLE', onEvent: 'tick', guard: 'BAN3_clamp' },
        ],
        elementDefs: [
          { id: 'q_title_lbl', qtType: 'Q<Label>', label: 'OrganHeader', valueType: 'string', initialValue: 'HWA', slotId: 'slot_header', fsmStateIds: ['IDLE'], triggerEvents: ['query'] },
          { id: 'q_main_widget', qtType: 'Q<Widget>', label: 'OrganSurface', valueType: 'int32_q16', initialValue: '0 Q16', slotId: 'slot_main', fsmStateIds: ['ACTIVE', 'IDLE'], triggerEvents: ['click', 'wheel'] },
          { id: 'q_input_ctrl', qtType: 'Q<LineEdit>', label: 'SignalInput', valueType: 'string', initialValue: '', slotId: 'slot_ctrl', fsmStateIds: ['ACTIVE', 'UPDATED'], triggerEvents: ['input', 'key_down'] },
          { id: 'q_fsm_bind', qtType: 'Q<FsmBind>', label: 'StateMonitor', valueType: 'fsm_state', initialValue: 'IDLE', slotId: 'slot_state', fsmStateIds: ['UPDATED', 'IDLE'], triggerEvents: ['tick', 'query'] },
        ],
      };
  }
}

export function buildDefaultDepth3Spec(
  archetype: HwaArchetype,
  symbolName: string,
  seal: number,
  opts?: { extraFacets?: HwaArchetype[]; energyQ16?: number }
): HwaDepth3Spec {
  const base = getArchetypeBlueprint(archetype);
  const extras = (opts?.extraFacets ?? []).filter((f) => f !== archetype);
  const isAmalgam = extras.length > 0;

  if (archetype === 'encyclopedia' && !isAmalgam) {
    return buildDeepEncyclopediaDepth3Spec(symbolName, seal);
  }

  const slots: HwaStructureSlot[] = base.slotDefs.map((s) => ({
    slotId: s.slotId,
    row: s.row,
    col: s.col,
    rowSpan: s.rowSpan ?? 1,
    colSpan: s.colSpan ?? 1,
    region: s.region,
    boundElementIds: [],
  }));

  const states: HwaFsmState[] = base.stateDefs.map((st, idx) => ({
    id: st.id,
    label: st.label,
    invariant: st.invariant,
    linkedElementIds: [],
    enteredCount: idx === 0 ? 1 : 0,
  }));

  const transitions: HwaFsmTransition[] = base.transitionDefs.map((tr) => ({
    from: tr.from,
    to: tr.to,
    onEvent: tr.onEvent,
    guard: tr.guard,
    updatesElementIds: [],
  }));

  const elements: HwaQtElement[] = base.elementDefs.map((el) => {
    const slot = slots.find((s) => s.slotId === el.slotId) ?? slots[0];
    const initialVal = el.valueType === 'int32_q16' && opts?.energyQ16 !== undefined
      ? `${opts.energyQ16} Q16`
      : el.initialValue;
    return {
      id: el.id,
      depth: 3 as const,
      qtType: el.qtType,
      label: el.label,
      valueType: el.valueType,
      value: initialVal,
      structureSlotId: slot.slotId,
      row: slot.row,
      col: slot.col,
      fsmStateIds: [...el.fsmStateIds],
      triggerEvents: [...el.triggerEvents],
      seal64: fnv1a64Str(`${symbolName}|${el.id}|${el.qtType}|${slot.slotId}|${seal}`, FNV64_OFFSET ^ 0x513c54n),
    };
  });

  // Merge extra facets for multi-facet amalgam HWAs (expand Layer 1 QtGrid, Layer 2 FSM, Layer 3 Q<T>)
  let rows = base.rows;
  if (isAmalgam) {
    extras.slice(0, 3).forEach((facet, fIdx) => {
      const fb = getArchetypeBlueprint(facet);
      const rowIdx = rows;
      rows += 1;
      const slotId = `slot_amalgam_${facet}_${fIdx}`;
      slots.push({
        slotId,
        row: rowIdx,
        col: 0,
        rowSpan: 1,
        colSpan: base.cols,
        region: `amalgam_${facet}`,
        boundElementIds: [],
      });
      const facetStateId = `${facet.toUpperCase().slice(0, 8)}_MODE`;
      if (!states.some((s) => s.id === facetStateId)) {
        states.push({
          id: facetStateId,
          label: `${facet} facet`,
          invariant: `${facet} BAN3 ±0x7000`,
          linkedElementIds: [],
          enteredCount: 0,
        });
        transitions.push(
          {
            from: states[0].id,
            to: facetStateId,
            onEvent: 'click',
            guard: `slot==${slotId}`,
            updatesElementIds: [],
          },
          {
            from: facetStateId,
            to: states[0].id,
            onEvent: 'tick',
            guard: 'BAN3_clamp',
            updatesElementIds: [],
          }
        );
      }
      const primaryEl = fb.elementDefs[1] ?? fb.elementDefs[0];
      const mergedId = `q_amalgam_${facet}_${fIdx}`;
      elements.push({
        id: mergedId,
        depth: 3,
        qtType: primaryEl.qtType,
        label: `${facet.toUpperCase()}_${primaryEl.label}`,
        valueType: primaryEl.valueType,
        value: primaryEl.initialValue,
        structureSlotId: slotId,
        row: rowIdx,
        col: 0,
        fsmStateIds: [facetStateId, states[0].id],
        triggerEvents: [...primaryEl.triggerEvents],
        seal64: fnv1a64Str(`${symbolName}|${mergedId}|${facet}|${seal}`, FNV64_OFFSET ^ 0x414d47n),
      });
    });
  }

  // Build bidirectional cross-links between Layer 1 slots, Layer 2 states, and Layer 3 Q<T> elements
  for (const el of elements) {
    const slot = slots.find((s) => s.slotId === el.structureSlotId);
    if (slot && !slot.boundElementIds.includes(el.id)) {
      slot.boundElementIds.push(el.id);
    }
    for (const sid of el.fsmStateIds) {
      const st = states.find((s) => s.id === sid);
      if (st && !st.linkedElementIds.includes(el.id)) {
        st.linkedElementIds.push(el.id);
      }
    }
  }
  for (const tr of transitions) {
    const affected = elements
      .filter((e) => e.fsmStateIds.includes(tr.to) || e.fsmStateIds.includes(tr.from))
      .map((e) => e.id);
    tr.updatesElementIds = affected.slice(0, 4);
  }

  const structure: HwaStructureLayer = {
    depth: 1,
    kind: isAmalgam ? 'QtGrid' : base.structureKind,
    label: isAmalgam
      ? `QtGrid(${rows}×${base.cols}) Amalgam [${[archetype, ...extras].join('+')}]`
      : base.structureLabel,
    rows,
    cols: base.cols,
    slots,
  };

  const fsm: HwaStateMachineLayer = {
    depth: 2,
    id: `${symbolName.toLowerCase()}_fsm`,
    initialState: states[0].id,
    currentState: states[0].id,
    states,
    transitions,
    transitionCount: 0,
    lastTransition: `init -> ${states[0].id}`,
  };

  const candidate: HwaDepth3Spec = {
    minDepth: HWA_MIN_DEPTH,
    actualDepth: HWA_MIN_DEPTH,
    structure,
    fsm,
    elements,
    verified: false,
    depth3Seal64: 0n,
    errors: [],
  };
  const check = validateHwaDepth3(candidate);
  candidate.verified = check.valid;
  candidate.errors = check.errors;
  candidate.depth3Seal64 = computeDepth3Seal64(candidate);
  return candidate;
}

export function stepHwaDepth3Fsm(
  depth3: HwaDepth3Spec,
  eventType: HwaIoEventType | 'tick',
  detailValue?: string,
  energyQ16?: number
): HwaDepth3Spec {
  const fsm = depth3.fsm;
  const matching =
    fsm.transitions.find((t) => t.from === fsm.currentState && t.onEvent === eventType) ??
    fsm.transitions.find((t) => t.onEvent === eventType);
  const nextStateId = matching ? matching.to : fsm.currentState;
  const transitioned = nextStateId !== fsm.currentState || (matching !== undefined && eventType !== 'tick');

  const states = fsm.states.map((st) =>
    st.id === nextStateId && transitioned ? { ...st, enteredCount: st.enteredCount + 1 } : st
  );

  const elements = depth3.elements.map((el) => {
    const triggered = el.triggerEvents.includes(eventType) || el.fsmStateIds.includes(nextStateId);
    if (!triggered) return el;
    let nextVal = el.value;
    const isPortedStatic =
      el.valueType === 'matrix_cell_doc' ||
      el.valueType === 'organ_table_128' ||
      el.valueType === 'fn_index' ||
      el.valueType === 'glossary_bank' ||
      el.valueType === 'fb0_canvas' ||
      el.valueType === 'histogram' ||
      el.valueType === 'md_export' ||
      el.valueType === 'tab_signal';
    if (el.valueType === 'fsm_state') {
      nextVal = nextStateId;
    } else if (el.valueType === 'int32_q16' && energyQ16 !== undefined) {
      nextVal = `${energyQ16} Q16`;
    } else if (el.valueType === 'u32_tick' && eventType === 'tick' && detailValue) {
      nextVal = detailValue;
    } else if (el.valueType === 'role_mode') {
      if (eventType === 'role_change' && detailValue) {
        nextVal = detailValue.slice(0, 22);
      }
    } else if (el.valueType === 'stream_log' && (eventType === 'pipeline_emit' || eventType === 'query') && detailValue) {
      nextVal = detailValue.slice(0, 28);
    } else if (el.id === 'q_pipeline_sig' && (eventType === 'pipeline_emit' || eventType === 'query') && detailValue) {
      nextVal = detailValue.slice(0, 28);
    } else if (el.id === 'q_spec_input' && (eventType === 'input' || eventType === 'key_down') && detailValue) {
      nextVal = detailValue.slice(0, 24);
    } else if (detailValue && eventType !== 'tick' && !isPortedStatic) {
      nextVal = detailValue.slice(0, 22);
    }
    if (nextVal === el.value) return el;
    return {
      ...el,
      value: nextVal,
      seal64: fnv1a64Str(`${el.id}|${nextStateId}|${nextVal}`, el.seal64),
    };
  });

  const nextSpec: HwaDepth3Spec = {
    ...depth3,
    fsm: {
      ...fsm,
      currentState: nextStateId,
      states,
      transitionCount: transitioned ? fsm.transitionCount + 1 : fsm.transitionCount,
      lastTransition: transitioned
        ? `${fsm.currentState} --${eventType}--> ${nextStateId}`
        : fsm.lastTransition,
    },
    elements,
  };
  nextSpec.depth3Seal64 = computeDepth3Seal64(nextSpec);
  const check = validateHwaDepth3(nextSpec);
  nextSpec.verified = check.valid;
  nextSpec.errors = check.errors;
  return nextSpec;
}

/**
 * Computes a deterministic 64-bit wire digest linking external windowing/text I/O
 * mailbox state directly to the HWA's internal L2 FSM, L3 Q<T> elements, and algebra core.
 */
function computeIoWireDigest64(
  io: HwaIoMailbox | undefined,
  depth3Seal64: bigint | undefined,
  factumDatum64: bigint
): bigint {
  const inCount = io?.inbox.length ?? 0;
  const outCount = io?.outbox.length ?? 0;
  const lastSeq = io?.lastEventSeq ?? 0;
  const focused = io?.focused ? 1 : 0;
  const maximized = io?.maximized ? 1 : 0;
  const clicks = io?.clickCount ?? 0;
  const bufLen = io?.keyBuffer.length ?? 0;
  const wireSeed = `${inCount}|${outCount}|${lastSeq}|${focused}|${maximized}|${clicks}|${bufLen}|${formatHex64(depth3Seal64 ?? 0n)}|${formatHex64(factumDatum64)}`;
  return fnv1a64Str(wireSeed, FNV64_OFFSET ^ BigInt(TAG_HWA_IO_WIRE));
}

function buildHwaFactumDatumBinding(params: {
  symbolName: string;
  archetype: HwaArchetype;
  slot: number;
  seal: number;
  ban3Hash: number;
  x: number;
  y: number;
  w: number;
  h: number;
  energyQ16: number;
  tickCount: number;
  weightsQ8: Int16Array;
  parentSeals: number[];
  ringArray64?: bigint;
  depth3Seal64?: bigint;
  io?: HwaIoMailbox;
}): HwaAlgebraicBinding {
  const weightSumQ8 = sumInt16Recursive(params.weightsQ8, 0);
  const asmSeed = `${params.seal >>> 0}|${params.ban3Hash >>> 0}|${params.slot}|${params.x}|${params.y}|${params.w}|${params.h}|${params.energyQ16}|${params.tickCount}|${weightSumQ8}|${ORGAN_EBBE_FB}`;
  const asmPole64 = fnv1a64Str(asmSeed, FNV64_OFFSET ^ BigInt(TAG_HWA_ASM_LISP));

  const parentSexpr = params.parentSeals.length
    ? `(${params.parentSeals.map((s) => formatSealHex(s)).join(' ')})`
    : '()';
  const d3Tag = params.depth3Seal64 ? formatHex64(params.depth3Seal64) : '0x0';
  const sExpr = `(hwa ${params.symbolName} (min-depth 3) (depth3-seal ${d3Tag}) (resolves-as ()) (as (factum ${formatHex64(asmPole64)} (slot ${params.slot}) (ban3 0x7000) (energy ${params.energyQ16})) (datum (${params.archetype} ${parentSexpr}))))`;
  const lispPole64 = fnv1a64Str(
    `${params.symbolName}|${params.archetype}|${parentSexpr}|${sExpr}`,
    FNV64_OFFSET ^ BigInt(TAG_HWA_LISP_NIL)
  );

  // Stage 1: (. LISP ()) — terminates explicitly at HWA_NIL_64 (0n)
  const lispTail64 = cons64(lispPole64, HWA_NIL_64, TAG_HWA_LISP_NIL);
  let stageMask = lispTail64 !== 0n ? STAGE_LISP_NIL : 0;

  // Stage 2: (. ASM (. LISP ()))
  const factumDatum64 = cons64(asmPole64, lispTail64, TAG_HWA_ASM_LISP);
  if (factumDatum64 !== 0n) stageMask |= STAGE_ASM_LISP;

  // Stage 3: as () — verify recursive cons pair terminates cleanly at canonical nil ()
  const resolvesToNil =
    HWA_NIL_64 === 0n &&
    lispTail64 === cons64(lispPole64, HWA_NIL_64, TAG_HWA_LISP_NIL) &&
    factumDatum64 === cons64(asmPole64, lispTail64, TAG_HWA_ASM_LISP);
  const resolutionSteps: string[] = [
    `(. ASM (. LISP ()))`,
    `(. ${formatHex64(asmPole64).slice(0, 10)} (. ${formatHex64(lispPole64).slice(0, 10)} ()))`,
    `(. LISP ())`,
    `()`,
  ];

  const factum: HwaFactum = {
    asmPole64,
    seal32: params.seal >>> 0,
    ban3Hash: params.ban3Hash >>> 0,
    ban3LimitQ16: HWA_BAN3_Q16,
    slot: params.slot,
    x: params.x,
    y: params.y,
    w: params.w,
    h: params.h,
    energyQ16: params.energyQ16,
    tickCount: params.tickCount,
    weightSumQ8,
  };
  const datum: HwaDatum = {
    lispPole64,
    lispTail64,
    symbolName: params.symbolName,
    archetype: params.archetype,
    sExpr,
  };
  if (factum.asmPole64 === asmPole64 && datum.lispTail64 === lispTail64 && resolvesToNil) {
    stageMask |= STAGE_FACTUM_DATUM;
  }

  // Stage 4: HWA := (. HWA HWA[])
  const self64 = factumDatum64;
  const ringArray64 = params.ringArray64 ?? cons64(self64, HWA_NIL_64, TAG_HWA_RING);
  const ringPair64 = cons64(self64, ringArray64, TAG_HWA_RING);
  if (ringPair64 !== 0n) stageMask |= STAGE_HWA_RING;

  // Wire external I/O mailbox ↔ internal L2 FSM / L3 Q<T> / algebra binding
  const ioWireDigest64 = computeIoWireDigest64(params.io, params.depth3Seal64, factumDatum64);

  // Stage 5: co-defining && binding (includes I/O wire digest)
  const binding64 = cons64(
    cons64(ringPair64, factumDatum64, TAG_HWA_DUAL),
    ioWireDigest64,
    TAG_HWA_DUAL
  );
  if (binding64 !== 0n && resolvesToNil && stageMask === (STAGE_LISP_NIL | STAGE_ASM_LISP | STAGE_FACTUM_DATUM | STAGE_HWA_RING)) {
    stageMask |= STAGE_DUAL_VERIFIED;
  }

  return {
    stageMask,
    self64,
    nilAtom64: HWA_NIL_64,
    ringArray64,
    ringPair64,
    asmPole64,
    lispPole64,
    lispTail64,
    factumDatum64,
    binding64,
    ioWireDigest64,
    resolvesToNil,
    resolutionSteps,
    factum,
    datum,
    verified: stageMask === STAGE_HWA_ALL,
  };
}

/** Right-recursive cons digest of HWA[] ending in nil (). */
function foldRingArray64Recursive(digests: readonly bigint[], idx = 0): bigint {
  if (idx >= digests.length) return HWA_NIL_64;
  const tail = foldRingArray64Recursive(digests, idx + 1);
  return cons64(digests[idx], tail, TAG_HWA_RING);
}

/**
 * Recursively computes each HWA's additive stack lineage for HWA := (. HWA HWA[]),
 * unwinding down to canonical () empty list.
 */
function buildRecursiveAdditiveStack(
  orderedBySlot: readonly HwaInstance[],
  bindingsById: ReadonlyMap<string, HwaAlgebraicBinding>,
  idx = 0
): {
  infoById: Map<string, HwaAdditiveStackInfo>;
  tailCons64: bigint;
  tailExpr: string;
  cumEnergyQ16: number;
  cumWeightQ8: number;
  cumTicks: number;
} {
  if (idx >= orderedBySlot.length) {
    return {
      infoById: new Map<string, HwaAdditiveStackInfo>(),
      tailCons64: HWA_NIL_64,
      tailExpr: '()',
      cumEnergyQ16: 0,
      cumWeightQ8: 0,
      cumTicks: 0,
    };
  }
  const head = orderedBySlot[idx];
  const tail = buildRecursiveAdditiveStack(orderedBySlot, bindingsById, idx + 1);
  const alg = bindingsById.get(head.id) ?? head.algebra;
  const slotLbl = head.slot === 0 ? 'H1' : `S${head.slot}`;
  const expr = `(. ${slotLbl} ${tail.tailExpr})`;
  const additiveFold64 = cons64(alg.self64, tail.tailCons64, TAG_HWA_RING);
  const cumEnergyQ16 = head.energyQ16 + tail.cumEnergyQ16;
  const cumWeightQ8 = alg.factum.weightSumQ8 + tail.cumWeightQ8;
  const cumTicks = head.tickCount + tail.cumTicks;

  tail.infoById.set(head.id, {
    depth: orderedBySlot.length - 1 - idx,
    stackSize: orderedBySlot.length,
    expr,
    prevRingArray64: tail.tailCons64,
    additiveFold64,
    cumulativeEnergyQ16: cumEnergyQ16,
    cumulativeWeightQ8: cumWeightQ8,
    cumulativeTicks: cumTicks,
    resolvesToNil: alg.resolvesToNil,
  });

  return {
    infoById: tail.infoById,
    tailCons64: additiveFold64,
    tailExpr: expr,
    cumEnergyQ16,
    cumWeightQ8,
    cumTicks,
  };
}

/**
 * Resolves a single HWA's cons structure (. ASM (. LISP ())) recursively down to ().
 */
export function resolveHwaToNil(hwa: HwaInstance): HwaNilResolution {
  const alg = hwa.algebra;
  const steps = alg.resolutionSteps.length > 0
    ? [...alg.resolutionSteps]
    : ['(. ASM (. LISP ()))', '(. LISP ())', '()'];
  const lastStep = steps[steps.length - 1];
  const resolvedToNil = alg.resolvesToNil && alg.nilAtom64 === HWA_NIL_64 && lastStep === '()';
  return {
    hwaId: hwa.id,
    symbolName: hwa.symbolName,
    slot: hwa.slot,
    resolvedToNil,
    nilAtom64: HWA_NIL_64,
    steps,
    asmPoleHex64: formatHex64(alg.asmPole64),
    lispTailHex64: formatHex64(alg.lispTail64),
    factumDatumHex64: formatHex64(alg.factumDatum64),
  };
}

/**
 * Recursively resolves the entire HWA := (. HWA HWA[]) stack down to (),
 * verifying that every member resolves (. ASM (. LISP ())) => ().
 */
export function resolveHwaStackRecursive(state: Fb0HwaForgeState): HwaStackResolutionReport {
  const ordered = [...state.hwas].sort((a, b) => a.slot - b.slot);
  const walk = (idx: number): {
    members: HwaNilResolution[];
    ringCons64: bigint;
    expr: string;
    totalEnergyQ16: number;
    totalWeightQ8: number;
    totalTicks: number;
  } => {
    if (idx >= ordered.length) {
      return {
        members: [],
        ringCons64: HWA_NIL_64,
        expr: '()',
        totalEnergyQ16: 0,
        totalWeightQ8: 0,
        totalTicks: 0,
      };
    }
    const head = ordered[idx];
    const tail = walk(idx + 1);
    const lbl = head.slot === 0 ? 'H1' : `S${head.slot}`;
    return {
      members: [resolveHwaToNil(head), ...tail.members],
      ringCons64: cons64(head.algebra.self64, tail.ringCons64, TAG_HWA_RING),
      expr: `(. ${lbl} ${tail.expr})`,
      totalEnergyQ16: head.energyQ16 + tail.totalEnergyQ16,
      totalWeightQ8: head.algebra.factum.weightSumQ8 + tail.totalWeightQ8,
      totalTicks: head.tickCount + tail.totalTicks,
    };
  };
  const result = walk(0);
  return {
    expr: result.expr,
    count: result.members.length,
    ringCons64: result.ringCons64,
    ringConsHex64: formatHex64(result.ringCons64),
    baseCaseAtom: '()',
    allResolvedToNil: result.members.every((m) => m.resolvedToNil),
    totalEnergyQ16: result.totalEnergyQ16,
    totalWeightQ8: result.totalWeightQ8,
    totalTicks: result.totalTicks,
    members: result.members,
  };
}

/**
 * Recloses HWA := (. HWA HWA[]) across all mounted HWAs whenever the ring
 * topology, I/O mailbox, or factum state changes. Updates per-HWA additiveStack
 * and ioWireDigest64. Source buffers are rebuilt when requested.
 */
function rebindHwaRing(hwas: HwaInstance[], rebuildSources = false): HwaInstance[] {
  if (hwas.length === 0) return hwas;
  const orderedBySlot = [...hwas].sort((a, b) => a.slot - b.slot);
  const baseDigests = orderedBySlot.map((h) => {
    const base = buildHwaFactumDatumBinding({
      symbolName: h.symbolName,
      archetype: h.archetype,
      slot: h.slot,
      seal: h.seal,
      ban3Hash: h.ban3Hash,
      x: h.x,
      y: h.y,
      w: h.w,
      h: h.h,
      energyQ16: h.energyQ16,
      tickCount: h.tickCount,
      weightsQ8: h.weightsQ8,
      parentSeals: h.parentSeals,
      depth3Seal64: h.depth3.depth3Seal64,
      io: h.io,
    });
    return base.factumDatum64;
  });
  const ringArray64 = foldRingArray64Recursive(baseDigests, 0);

  const bindingsById = new Map<string, HwaAlgebraicBinding>();
  for (const h of hwas) {
    const algebra = buildHwaFactumDatumBinding({
      symbolName: h.symbolName,
      archetype: h.archetype,
      slot: h.slot,
      seal: h.seal,
      ban3Hash: h.ban3Hash,
      x: h.x,
      y: h.y,
      w: h.w,
      h: h.h,
      energyQ16: h.energyQ16,
      tickCount: h.tickCount,
      weightsQ8: h.weightsQ8,
      parentSeals: h.parentSeals,
      ringArray64,
      depth3Seal64: h.depth3.depth3Seal64,
      io: h.io,
    });
    bindingsById.set(h.id, algebra);
  }

  const stackWalk = buildRecursiveAdditiveStack(orderedBySlot, bindingsById, 0);

  return hwas.map((h) => {
    const algebra = bindingsById.get(h.id)!;
    const additiveStack = stackWalk.infoById.get(h.id) ?? {
      depth: 0,
      stackSize: hwas.length,
      expr: '()',
      prevRingArray64: HWA_NIL_64,
      additiveFold64: algebra.ringPair64,
      cumulativeEnergyQ16: h.energyQ16,
      cumulativeWeightQ8: algebra.factum.weightSumQ8,
      cumulativeTicks: h.tickCount,
      resolvesToNil: algebra.resolvesToNil,
    };
    if (!rebuildSources) {
      return { ...h, algebra, additiveStack };
    }
    const meta = {
      symbolName: h.symbolName,
      archetype: h.archetype,
      slot: h.slot,
      seal: h.seal,
      ban3Hash: h.ban3Hash,
      w: h.w,
      h: h.h,
      prompt: h.prompt,
      algebra,
      additiveStack,
      depth3: h.depth3,
      amalgamTrace: h.amalgamTrace,
      humanLanguage: h.humanLanguage,
    };
    return {
      ...h,
      algebra,
      additiveStack,
      sourceCpp: buildHwaSourceCpp(meta),
      sourceOrganHpp: buildHwaOrganHpp(meta),
      sourceTs: buildHwaSourceTs(meta),
      sourceAsm: buildHwaSourceAsm(meta),
      sourceLisp: buildHwaSourceLisp(meta),
    };
  });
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
    { keys: ['be <>', 'be<>', 'be entity', 'replicant', 'triad face', 'koubo', 'volumetric', '4d'], presetId: 'be_entity' },
    { keys: ['encyclopedia', 'handbook', 'manual', 'teaching matrix', 'study guide', 'documentation', 'docs', 'guide'], presetId: 'encyclopedia' },
    { keys: ['tic-tac-toe', 'tic tac toe', 'tictactoe', 'noughts', 'crosses', 'xo game'], presetId: 'tic_tac_toe' },
    { keys: ['paint', 'brush', 'draw', 'sketch', 'canvas', 'mspaint'], presetId: 'paint' },
    { keys: ['mario', 'platform', 'platformer', 'sprite', 'jump', 'level', 'arcade', 'side-scroll'], presetId: 'platformer' },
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
  algebra?: HwaAlgebraicBinding;
  additiveStack?: HwaAdditiveStackInfo;
  depth3?: HwaDepth3Spec;
  amalgamTrace?: HwaAmalgamTrace;
  humanLanguage?: HwaHumanLanguageSummary;
}): string {
  const sealHex = formatSealHex(meta.seal);
  const hashHex = formatSealHex(meta.ban3Hash);
  const holonLabel = meta.slot === 0 ? 'HOLON_1 (slot 0 primary)' : `HOLON_${meta.slot + 1} (slot ${meta.slot})`;
  const safePrompt = meta.prompt.replace(/\*\//g, '* /').replace(/\r?\n/g, ' ').slice(0, 80);
  const alg = meta.algebra;
  const asmHex = alg ? formatHex64(alg.asmPole64) : '0x0000000000000000';
  const lispTailHex = alg ? formatHex64(alg.lispTail64) : '0x0000000000000000';
  const ringHex = alg ? formatHex64(alg.ringPair64) : '0x0000000000000000';
  const dualHex = alg ? formatHex64(alg.binding64) : '0x0000000000000000';
  const ioWireHex = alg ? formatHex64(alg.ioWireDigest64) : '0x0000000000000000';
  const addDepth = meta.additiveStack?.depth ?? 0;
  const stageHex = alg ? `0x${alg.stageMask.toString(16).toUpperCase().padStart(2, '0')}` : '0x1F';
  const d3 = meta.depth3;
  const d3Struct = d3 ? `${d3.structure.kind}(${d3.structure.rows}x${d3.structure.cols})` : 'QtGrid(2x2)';
  const d3States = d3 ? d3.fsm.states.map((s) => s.id).join(', ') : 'IDLE, ACTIVE';
  const d3Elements = d3
    ? d3.elements.map((e) => `//   L3 ${e.qtType} ${e.id} -> slot=${e.structureSlotId} fsm=[${e.fsmStateIds.join('|')}]`).join('\n')
    : '//   L3 Q<Widget> root -> slot=slot_0 fsm=[IDLE]';
  const traceBlock = meta.amalgamTrace
    ? meta.amalgamTrace.steps.map((st) => `//   step ${st.step} [${st.role.toUpperCase()}] ${st.title}: ${st.artifactTag}`).join('\n')
    : '//   direct synthesis (strict min_depth = 3 enforced)';
  const formalSpec = meta.amalgamTrace?.formalSpec;
  const formalSpecSealHex = formalSpec ? formalSpec.specSeal64 : '0x0000000000000000';
  const baseDefDigestHex = formalSpec ? formalSpec.baseDefDigest64 : '0x0000000000000000';
  const formalSpecBlock = formalSpec
    ? [
        `// Formal HWA Spec: ${formalSpec.specId} · ${formalSpec.equation}`,
        `//   congruence=${Math.round(formalSpec.congruenceScore01 * 100)}% (${formalSpec.congruentWholeVerified ? 'WHOLE OK' : 'PARTIAL'}) · external=${formalSpec.externalSourceCount} · fallback=${formalSpec.fallbackCount}`,
        ...formalSpec.baseNilDefinitions.map(
          (d) => `//   base () ${d.nilAtom} [${d.source}] ${d.term}: ${d.definition.replace(/\s+/g, ' ').slice(0, 120)}`
        ),
        `//   ${formalSpec.resolvedWholeSummary.replace(/\s+/g, ' ')}`,
      ].join('\n')
    : '// Formal HWA Spec: direct synthesis (no external research dossier attached)';
  const hlBlock = meta.humanLanguage
    ? `// Human Language := (logical && qualia) | qualia := definable (${meta.humanLanguage.humanLangHex64})\n//   logical: ${meta.humanLanguage.logicalSubject} · predicates=[${meta.humanLanguage.logicalPredicates.join(', ')}]\n//   qualia:  ${meta.humanLanguage.qualia.map((q) => `${q.id}(${q.definition})`).join(' | ')}`
    : '// Human Language := (logical && qualia) | qualia := definable';
  return `// ${meta.symbolName}.cpp — freestanding Q16.16/BAN3 HWA organ
// Generated for /dev/fb0 (ebbe_fb 0x9E3C) · ${holonLabel}
${hlBlock}
${formalSpecBlock}
// Strict min_depth = 3: L1 ${d3Struct} | L2 FSM [${d3States}] | L3 Q<T> elements
${d3Elements}
// Pipeline (Diplomat -> Researcher -> Professor -> Engineer -> Amalgam):
${traceBlock}
// Equations: HWA := (. HWA HWA[]) && each HWA resolves to (. ASM (. LISP ())) as ()
// Additive stack depth=${addDepth} · expr=${meta.additiveStack?.expr ?? '()'} · io_wire=${ioWireHex}
// Query: HWA <> -> recursive addition answer set (stage=${stageHex})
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
static constexpr uint32_t ADDITIVE_DEPTH = ${addDepth}u;
static constexpr uint64_t HWA_NIL_64     = 0x0000000000000000ULL; // canonical ()
static constexpr uint64_t FACTUM_ASM_64  = ${asmHex}ULL; // ASM pole
static constexpr uint64_t DATUM_LISP_64  = ${lispTailHex}ULL; // (. LISP ())
static constexpr uint64_t RING_PAIR_64   = ${ringHex}ULL; // (. HWA HWA[])
static constexpr uint64_t IO_WIRE_64     = ${ioWireHex}ULL; // externals <-> internals
static constexpr uint64_t DUAL_BIND_64   = ${dualHex}ULL; // ring && (. ASM (. LISP ())) as ()
static constexpr uint64_t FORMAL_SPEC_SEAL_64 = ${formalSpecSealHex}ULL; // Researcher formal spec seal
static constexpr uint64_t BASE_DEF_DIGEST_64  = ${baseDefDigestHex}ULL; // Grounded () base definitions

static inline int32_t ban3_clamp_q16(int32_t v) {
    if (v >  BAN3_LIMIT_Q16) return  BAN3_LIMIT_Q16;
    if (v < -BAN3_LIMIT_Q16) return -BAN3_LIMIT_Q16;
    return v;
}

// Recursive nil resolution: (. ASM (. LISP ())) => ()
static inline uint64_t hwa_resolve_to_nil(uint64_t /*asm_pole*/, uint64_t lisp_tail) {
    if (lisp_tail == HWA_NIL_64) return HWA_NIL_64;
    return hwa_resolve_to_nil(HWA_NIL_64, HWA_NIL_64);
}

// Recursive addition reduction for query HWA <>
static inline int32_t hwa_add_rec_q16(const int32_t* energies, int n, int idx) {
    if (!energies || idx >= n) return 0; // base case ()
    return energies[idx] + hwa_add_rec_q16(energies, n, idx + 1);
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

// Bi-directional windowing toolkit I/O entry point (click/key/input/wheel/wm)
extern "C" int32_t ${meta.symbolName.toLowerCase()}_on_io_event(
    uint32_t evt_type, int32_t local_x, int32_t local_y, uint32_t key_code)
{
    int32_t impulse = ((local_x ^ local_y) + (int32_t)key_code + (int32_t)evt_type) & 0x0FFFu;
    return ban3_clamp_q16(impulse);
}
${meta.archetype === 'encyclopedia' ? buildEncyclopediaCppMatrixBlock() : ''}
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
  algebra?: HwaAlgebraicBinding;
  additiveStack?: HwaAdditiveStackInfo;
  depth3?: HwaDepth3Spec;
  amalgamTrace?: HwaAmalgamTrace;
  humanLanguage?: HwaHumanLanguageSummary;
}): string {
  const guard = `${meta.symbolName.replace(/[^A-Z0-9_]/g, '_')}_ORGAN_HPP`;
  const alg = meta.algebra;
  const asmHex = alg ? formatHex64(alg.asmPole64) : '0x0000000000000000';
  const lispTailHex = alg ? formatHex64(alg.lispTail64) : '0x0000000000000000';
  const ringHex = alg ? formatHex64(alg.ringPair64) : '0x0000000000000000';
  const fdHex = alg ? formatHex64(alg.factumDatum64) : '0x0000000000000000';
  const ioWireHex = alg ? formatHex64(alg.ioWireDigest64) : '0x0000000000000000';
  const addDepth = meta.additiveStack?.depth ?? 0;
  const stageHex = alg ? `0x${alg.stageMask.toString(16).toUpperCase().padStart(2, '0')}u` : '0x1Fu';
  const d3 = meta.depth3;
  const fsmEnumVals = d3 ? d3.fsm.states.map((s) => s.id).join(', ') : 'IDLE, ACTIVE';
  const structKind = d3 ? d3.structure.kind : 'QtGrid';
  const d3SealHex = d3 ? formatHex64(d3.depth3Seal64) : '0x0000000000000000';
  return `#ifndef ${guard}
#define ${guard}

#include <cstdint>

namespace cqnl_hwa {

// HWA := (. HWA HWA[]) && each HWA resolves to (. ASM (. LISP ())) as ()
// Strict min_depth = 3: L1=${structKind}, L2=FsmState, L3=Q<T> bindings
enum class ${meta.symbolName}_FsmState : uint8_t { ${fsmEnumVals} };

struct ${meta.symbolName}_State {
    uint32_t magic           = 0x48574130u; // MAGIC_HWA_FB0
    uint32_t ebbe_fb         = 0x9E3Cu;
    uint32_t min_depth       = 3u;
    uint32_t additive_depth  = ${addDepth}u;
    uint64_t depth3_seal64   = ${d3SealHex}ULL;
    uint32_t slot            = ${meta.slot}u; // slot 0 == HOLON_1
    uint32_t seal            = ${formatSealHex(meta.seal)}u;
    uint32_t ban3_hash       = ${formatSealHex(meta.ban3Hash)}u;
    uint32_t stage_mask      = ${stageHex}; // 0x1F verified
    uint64_t nil_atom64      = 0x0000000000000000ULL; // canonical ()
    uint64_t factum_asm64    = ${asmHex}ULL;
    uint64_t datum_lisp64    = ${lispTailHex}ULL; // (. LISP ())
    uint64_t factum_datum64  = ${fdHex}ULL; // (. ASM (. LISP ())) as ()
    uint64_t ring_pair64     = ${ringHex}ULL; // (. HWA HWA[])
    uint64_t io_wire_digest64 = ${ioWireHex}ULL; // externals <-> internals
    bool     resolves_to_nil = ${alg ? String(alg.resolvesToNil) : 'true'};
    int32_t  ban3_limit      = 0x00007000;
    int16_t  w               = ${meta.w};
    int16_t  h               = ${meta.h};
    int16_t  weights_q8[64]{};
    int32_t  energy_q16      = 0;
    uint32_t tick            = 0;
    ${meta.symbolName}_FsmState fsm_state = ${meta.symbolName}_FsmState::${d3?.fsm.initialState ?? 'IDLE'};
    // L1: ${structKind} (${d3?.structure.rows ?? 2}x${d3?.structure.cols ?? 2}) · L3 Q<T> count: ${d3?.elements.length ?? 0}
    // Archetype: ${meta.archetype}${meta.humanLanguage ? `\n    // ${meta.humanLanguage.equation}\n    // HumanLang: ${meta.humanLanguage.summary} (seal64=${meta.humanLanguage.humanLangHex64})` : ''}
};

extern "C" void ${meta.symbolName.toLowerCase()}_blit_fb0(
    uint32_t* fb0, int fb_w, int fb_h,
    int x0, int y0, int32_t wave_env_q16, uint32_t tick);

extern "C" int32_t ${meta.symbolName.toLowerCase()}_on_io_event(
    uint32_t evt_type, int32_t local_x, int32_t local_y, uint32_t key_code);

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
  algebra?: HwaAlgebraicBinding;
  additiveStack?: HwaAdditiveStackInfo;
  depth3?: HwaDepth3Spec;
  amalgamTrace?: HwaAmalgamTrace;
  humanLanguage?: HwaHumanLanguageSummary;
}): string {
  const alg = meta.algebra;
  const asmHex = alg ? formatHex64(alg.asmPole64) : '0x0000000000000000';
  const lispTailHex = alg ? formatHex64(alg.lispTail64) : '0x0000000000000000';
  const ringHex = alg ? formatHex64(alg.ringPair64) : '0x0000000000000000';
  const fdHex = alg ? formatHex64(alg.factumDatum64) : '0x0000000000000000';
  const ioWireHex = alg ? formatHex64(alg.ioWireDigest64) : '0x0000000000000000';
  const addDepth = meta.additiveStack?.depth ?? 0;
  const stageHex = alg ? `0x${alg.stageMask.toString(16).toUpperCase().padStart(2, '0')}` : '0x1F';
  const d3 = meta.depth3;
  const structKind = d3?.structure.kind ?? 'QtGrid';
  const fsmStates = d3 ? d3.fsm.states.map((s) => `'${s.id}'`).join(', ') : `'IDLE', 'ACTIVE'`;
  const qtEls = d3
    ? d3.elements.map((e) => `    { id: '${e.id}', type: '${e.qtType}', slot: '${e.structureSlotId}', states: [${e.fsmStateIds.map((s) => `'${s}'`).join(', ')}] }`).join(',\n')
    : `    { id: 'q_root', type: 'Q<Widget>', slot: 'slot_0', states: ['IDLE'] }`;
  return `// ${meta.symbolName}.ts — /dev/fb0 HWA descriptor (BAN3 = 0x00007000, min_depth = 3)
// HWA := (. HWA HWA[]) && each HWA resolves to (. ASM (. LISP ())) as ()
export const ${meta.symbolName}_META = {
  magic: 0x48574130,
  ebbeFb: 0x9e3c,
  minDepth: 3,
  additiveDepth: ${addDepth},
  additiveExpr: '${meta.additiveStack?.expr ?? '()'}',
  slot: ${meta.slot}, // 0 => HOLON_1
  archetype: '${meta.archetype}',
  seal: ${formatSealHex(meta.seal)},
  ban3LimitQ16: 0x00007000,
  ban3Hash: ${formatSealHex(meta.ban3Hash)},
  stageMask: ${stageHex},
  resolvesToNil: ${alg ? String(alg.resolvesToNil) : 'true'},
  nilAtom: '()',
  factumAsm64: '${asmHex}',
  datumLispTail64: '${lispTailHex}',
  factumDatum64: '${fdHex}',
  ringPair64: '${ringHex}',
  ioWireDigest64: '${ioWireHex}',
  width: ${meta.w},
  height: ${meta.h},
  fb0Dims: [384, 384],
  depth3: {
    structure: '${structKind}(${d3?.structure.rows ?? 2}x${d3?.structure.cols ?? 2})',
    fsmStates: [${fsmStates}],
    qtElements: [
${qtEls}
    ],
  },
  pipelineRoles: ['diplomat', 'researcher', 'professor', 'engineer', 'amalgam'],${meta.humanLanguage ? `\n  humanLanguage: {\n    logicalSubject: '${meta.humanLanguage.logicalSubject}',\n    qualia: [${meta.humanLanguage.qualia.map((q) => `'${q.id}'`).join(', ')}],\n    humanLangHex64: '${meta.humanLanguage.humanLangHex64}',\n    summary: '${meta.humanLanguage.summary.replace(/'/g, "\\'")}',\n  },` : ''}
  ioHandler: 'hwa_on_io_event',
  wmActions: ['focus', 'blur', 'move', 'resize', 'minimize', 'maximize', 'restore', 'close'],${meta.archetype === 'encyclopedia' ? `\n${buildEncyclopediaTsMatrixBlock()}` : ''}
} as const;
`;
}

export function buildHwaSourceAsm(meta: {
  symbolName: string;
  archetype: HwaArchetype;
  slot: number;
  seal: number;
  ban3Hash: number;
  w: number;
  h: number;
  algebra?: HwaAlgebraicBinding;
  additiveStack?: HwaAdditiveStackInfo;
  depth3?: HwaDepth3Spec;
  amalgamTrace?: HwaAmalgamTrace;
  humanLanguage?: HwaHumanLanguageSummary;
}): string {
  const alg = meta.algebra;
  const asmHex = alg ? formatHex64(alg.asmPole64) : '0x0000000000000000';
  const lispTailHex = alg ? formatHex64(alg.lispTail64) : '0x0000000000000000';
  const ringHex = alg ? formatHex64(alg.ringPair64) : '0x0000000000000000';
  const fdHex = alg ? formatHex64(alg.factumDatum64) : '0x0000000000000000';
  const ioWireHex = alg ? formatHex64(alg.ioWireDigest64) : '0x0000000000000000';
  const addDepth = meta.additiveStack?.depth ?? 0;
  const fnPrefix = meta.symbolName.toLowerCase();
  const d3 = meta.depth3;
  return `; ${meta.symbolName}.asm — factum pole (x86-64 Intel syntax)
; HWA := (. HWA HWA[]) && each HWA resolves to (. ASM (. LISP ())) as ()
; Strict min_depth = 3: L1 ${d3?.structure.kind ?? 'QtGrid'} | L2 FSM ${d3?.fsm.states.length ?? 2} states | L3 ${d3?.elements.length ?? 2} Q<T> elements
; Additive stack depth=${addDepth} | io_wire=${ioWireHex}
; Query: HWA <> -> recursive addition answer set${meta.humanLanguage ? `\n; ${meta.humanLanguage.equation}\n; ${meta.humanLanguage.summary} (seal64=${meta.humanLanguage.humanLangHex64})` : ''}

section .rodata
    MAGIC_HWA_FB0   equ 0x48574130       ; 'HWA0'
    ORGAN_EBBE_FB   equ 0x9E3C           ; /dev/fb0 384x384
    HWA_MIN_DEPTH   equ 3                ; strict min_depth = 3
    ADDITIVE_DEPTH  equ ${addDepth}
    BAN3_LIMIT_Q16  equ 0x00007000       ; ±0.4375 Q16.16
    HWA_SLOT        equ ${meta.slot}
    HWA_SEAL        equ ${formatSealHex(meta.seal)}
    HWA_BAN3_HASH   equ ${formatSealHex(meta.ban3Hash)}
    HWA_NIL_64      dq  0x0000000000000000 ; canonical ()
    FACTUM_ASM64    dq  ${asmHex}       ; factum = ASM pole
    DATUM_LISP64    dq  ${lispTailHex}       ; datum  = (. LISP ())
    FACTUM_DATUM64  dq  ${fdHex}       ; (. ASM (. LISP ())) as ()
    RING_PAIR64     dq  ${ringHex}       ; (. HWA HWA[])
    IO_WIRE64       dq  ${ioWireHex}       ; externals <-> internals

section .text
    global ${fnPrefix}_ban3_clamp_q16
    global ${fnPrefix}_add_rec
    global ${fnPrefix}_resolve_to_nil

; int32_t ban3_clamp_q16(int32_t edi)
${fnPrefix}_ban3_clamp_q16:
    mov     eax, edi
    cmp     eax, BAN3_LIMIT_Q16
    jle     .check_lo
    mov     eax, BAN3_LIMIT_Q16
    ret
.check_lo:
    cmp     eax, -BAN3_LIMIT_Q16
    jge     .done
    mov     eax, -BAN3_LIMIT_Q16
.done:
    ret

; uint64_t hwa_resolve_to_nil(uint64_t rdi=asm, uint64_t rsi=lisp_tail)
; Resolves (. ASM (. LISP ())) recursively to () (0)
${fnPrefix}_resolve_to_nil:
    test    rsi, rsi
    jz      .nil_done
    xor     edi, edi
    xor     esi, esi
    jmp     ${fnPrefix}_resolve_to_nil
.nil_done:
    xor     eax, eax
    ret

; int32_t hwa_add_rec(const int32_t* rdi=energies, int32_t esi=count)
; Evaluates query HWA <> via pure recursive addition terminating at ()
${fnPrefix}_add_rec:
    test    esi, esi
    jle     .base_nil                    ; base case () -> 0
    mov     eax, [rdi]                   ; car = head energy_q16
    push    rax
    add     rdi, 4                       ; cdr = tail HWA[]
    dec     esi
    call    ${fnPrefix}_add_rec
    pop     rcx
    add     eax, ecx                     ; (+ car (hwa_add_rec cdr))
    ret
.base_nil:
    xor     eax, eax
    ret

; int32_t hwa_on_io_event(edi=evt_type, esi=local_x, edx=local_y, ecx=key_code)
    global ${fnPrefix}_on_io_event
${fnPrefix}_on_io_event:
    mov     eax, esi
    xor     eax, edx
    add     eax, ecx
    add     eax, edi
    and     eax, 0x0FFF
    mov     edi, eax
    jmp     ${fnPrefix}_ban3_clamp_q16
`;
}

export function buildHwaSourceLisp(meta: {
  symbolName: string;
  archetype: HwaArchetype;
  slot: number;
  seal: number;
  ban3Hash: number;
  w: number;
  h: number;
  algebra?: HwaAlgebraicBinding;
  additiveStack?: HwaAdditiveStackInfo;
  depth3?: HwaDepth3Spec;
  amalgamTrace?: HwaAmalgamTrace;
  humanLanguage?: HwaHumanLanguageSummary;
}): string {
  const alg = meta.algebra;
  const asmHex = alg ? `#x${(alg.asmPole64 & MASK_U64).toString(16).toUpperCase().padStart(16, '0')}` : '#x0000000000000000';
  const lispHex = alg ? `#x${(alg.lispPole64 & MASK_U64).toString(16).toUpperCase().padStart(16, '0')}` : '#x0000000000000000';
  const ringHex = alg ? `#x${(alg.ringPair64 & MASK_U64).toString(16).toUpperCase().padStart(16, '0')}` : '#x0000000000000000';
  const ioWireHex = alg ? `#x${(alg.ioWireDigest64 & MASK_U64).toString(16).toUpperCase().padStart(16, '0')}` : '#x0000000000000000';
  const addDepth = meta.additiveStack?.depth ?? 0;
  const energy = alg ? alg.factum.energyQ16 : 0;
  const d3 = meta.depth3;
  const d3Sexpr = d3
    ? `(depth-3 (min-depth 3) (L1-structure ${d3.structure.kind} ${d3.structure.rows} ${d3.structure.cols}) (L2-fsm (${d3.fsm.states.map((s) => s.id).join(' ')})) (L3-qt (${d3.elements.map((e) => `(${e.qtType} ${e.id} ${e.structureSlotId} (${e.fsmStateIds.join(' ')}))`).join(' ')})))`
    : `(depth-3 (min-depth 3))`;
  return `;;;; ${meta.symbolName}.lisp — datum pole (Common Lisp / Scheme S-expr)
;;;; HWA := (. HWA HWA[]) && each HWA resolves to (. ASM (. LISP ())) as ()
;;;; Strict min_depth = 3 enforced (L1 Structure · L2 FSM · L3 Q<T> elements)
;;;; Answer set to query HWA <> is recursive addition over HWA[].

(defconstant +magic-hwa-fb0+  #x48574130)
(defconstant +organ-ebbe-fb+  #x9E3C)
(defconstant +hwa-min-depth+  3)
(defconstant +ban3-limit-q16+ #x00007000)

(defparameter *depth3-spec*
  '${d3Sexpr})

(defun ban3-clamp-q16 (v)
  (cond ((> v +ban3-limit-q16+) +ban3-limit-q16+)
        ((< v (- +ban3-limit-q16+)) (- +ban3-limit-q16+))
        (t v)))

;; Co-defining cons pair constructors resolving (. ASM (. LISP ())) as ()
(defparameter *factum-asm*  ${asmHex})
(defparameter *datum-lisp*  (cons ${lispHex} '()))            ; (. LISP ())
(defparameter *hwa-pair*    (cons *factum-asm* *datum-lisp*)) ; (. ASM (. LISP ())) as ()
(defparameter *hwa-ring*    (cons ${ringHex} '()))            ; (. HWA HWA[])
(defparameter *io-wire-64*  ${ioWireHex})                     ; externals <-> internals

(defun hwa-resolve-nil (pair)
  (if (consp pair)
      (hwa-resolve-nil (cdr pair))
      '()))                                                   ; resolves to ()

(defparameter *${meta.symbolName.toLowerCase().replace(/_/g, '-')}-binding*
  '((symbol . ${meta.symbolName})
    (archetype . ${meta.archetype})
    (slot . ${meta.slot})
    (additive-depth . ${addDepth})
    (additive-expr . "${meta.additiveStack?.expr ?? '()'}")
    (resolves-as . ())
    (seal . #x${(meta.seal >>> 0).toString(16).toUpperCase().padStart(8, '0')})
    (dims . (${meta.w} . ${meta.h}))
    (factum . *factum-asm*)
    (datum . *datum-lisp*)
    (io-wire-64 . ${ioWireHex})
    (energy-q16 . ${energy})${meta.humanLanguage ? `\n    (human-language . ((logical . "${meta.humanLanguage.logicalSubject}") (qualia . (${meta.humanLanguage.qualia.map((q) => q.id).join(' ')})) (seal64 . "${meta.humanLanguage.humanLangHex64}")))` : ''}))

;; Recursive addition answer set for (query-hwa '<>)
(defun hwa-add-rec (xs)
  (if (null xs)
      0                                  ; base case ()
      (+ (car xs) (hwa-add-rec (cdr xs)))))

(defun query-hwa (hwa-ring)
  (let ((total (hwa-add-rec (mapcar (lambda (node) (cdr (assoc 'energy-q16 node))) hwa-ring))))
    (list :answer-set total
          :ban3-clamped (ban3-clamp-q16 total)
          :resolves-as (hwa-resolve-nil *hwa-pair*)
          :base-case '())))

;; Bi-directional toolkit I/O mailbox hook
(defun hwa-on-io-event (evt-type local-x local-y key-code)
  (list :direction :hwa-to-host
        :event evt-type
        :pos (cons local-x local-y)
        :key key-code
        :energy-q16 (ban3-clamp-q16 (logand (+ (logxor local-x local-y) key-code) #x0FFF))))
`;
}

export function emitHwaBundleCode(hwa: HwaInstance, lang: HwaCodeLang): string {
  if (lang === 'hpp') return hwa.sourceOrganHpp;
  if (lang === 'ts') return hwa.sourceTs;
  if (lang === 'asm') return hwa.sourceAsm;
  if (lang === 'lisp') return hwa.sourceLisp;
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
    nextIoSeq: 0,
    ioLog: [],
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
    nextIoSeq: 0,
    ioLog: [],
    lastEvent: 'Screen-sized /dev/fb0 initialized with folded TEXT_IO_CONSOLE HWA.',
  };

  if (isWide) {
    const consoleW = clampInt(Math.round(bw * 0.48), 460, 740);
    const consoleH = clampInt(bh - 86, 400, 780);
    const sideW = clampInt(Math.round(bw - consoleW - 56), 240, 440);
    const beH = clampInt(Math.round(consoleH * 0.46), 196, 320);
    const lowerH = clampInt(Math.round((consoleH - beH - 36) / 2), 112, 220);

    state = generateHwaOnFb0(state, 'console_io', {
      x: bw - consoleW - 18,
      y: 18,
      w: consoleW,
      h: consoleH,
      bounds: { w: bw, h: bh },
    });
    state = generateHwaOnFb0(state, 'be_entity', {
      x: 18,
      y: 18,
      w: sideW,
      h: beH,
      bounds: { w: bw, h: bh },
    });
    const halfSideW = Math.max(128, Math.floor((sideW - 12) / 2));
    state = generateHwaOnFb0(state, 'encyclopedia', {
      x: 18,
      y: 18 + beH + 18,
      w: sideW,
      h: lowerH,
      bounds: { w: bw, h: bh },
    });
    state = generateHwaOnFb0(state, 'paint', {
      x: 18,
      y: 18 + beH + 18 + lowerH + 18,
      w: halfSideW,
      h: lowerH,
      bounds: { w: bw, h: bh },
    });
    state = generateHwaOnFb0(state, 'graph_calc', {
      x: 18 + halfSideW + 12,
      y: 18 + beH + 18 + lowerH + 18,
      w: sideW - halfSideW - 12,
      h: lowerH,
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
    state = generateHwaOnFb0(state, 'be_entity', {
      x: 8,
      y: 12,
      w: Math.min(256, bw - 16),
      h: Math.min(280, bh - 76),
      bounds: { w: bw, h: bh },
    });
    state = generateHwaOnFb0(state, 'encyclopedia', {
      x: 8,
      y: 12,
      w: Math.min(240, bw - 16),
      h: 164,
      bounds: { w: bw, h: bh },
    });
    const consoleHwa = state.hwas.find((h) => h.archetype === 'console_io');
    if (consoleHwa) {
      state = focusHwa(state, consoleHwa.id);
    }
  }

  state.lastEvent = `Mounted screen-sized /dev/fb0 (${bw}×${bh}) with HOLON_1 TEXT_IO_CONSOLE + Be <> 4D Triad Face + encyclopedia := HWA + PAINT + GRAPH_CALC.`;
  return state;
}

export function ensureBeEntityHwa(state: Fb0HwaForgeState, bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS): Fb0HwaForgeState {
  const existing = state.hwas.find((h) => h.archetype === 'be_entity');
  if (existing) {
    return focusHwa(state, existing.id);
  }
  const bw = Math.max(384, bounds.w);
  const bh = Math.max(384, bounds.h);
  const w = bw >= 900 ? clampInt(Math.round(bw * 0.28), 240, 360) : Math.min(256, bw - 16);
  const h = bw >= 900 ? clampInt(Math.round(bh * 0.42), 220, 320) : Math.min(260, bh - 76);
  return generateHwaOnFb0(state, 'be_entity', {
    x: bw >= 900 ? 18 : 8,
    y: bw >= 900 ? 18 : 12,
    w,
    h,
    bounds: { w: bw, h: bh },
  });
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

  const qualiaEnergyBiasQ16 = options.humanLanguage?.qualia[0]?.energyBiasQ16 ?? 0;
  const energyQ16 = clampBan3Q16((weightsQ8[0] << 7) + (slot * 0x0400) + qualiaEnergyBiasQ16);
  const promptText =
    info.preset?.defaultPrompt &&
    (intentOrPreset === info.preset.id || intentOrPreset === info.preset.defaultPrompt)
      ? info.preset.defaultPrompt
      : intentOrPreset;

  const depth3 = options.depth3
    ? options.depth3
    : buildDefaultDepth3Spec(info.archetype, symbolName, seal, {
        extraFacets: options.extraFacets,
        energyQ16,
      });
  const d3Check = validateHwaDepth3(depth3);
  if (!d3Check.valid) {
    throw new Error(`Strict min_depth=3 violated for ${symbolName}: ${d3Check.errors.join('; ')}`);
  }

  const initialAlgebra = buildHwaFactumDatumBinding({
    symbolName,
    archetype: info.archetype,
    slot,
    seal,
    ban3Hash,
    x,
    y,
    w,
    h,
    energyQ16,
    tickCount: 0,
    weightsQ8,
    parentSeals,
    depth3Seal64: depth3.depth3Seal64,
  });

  const meta = {
    symbolName,
    archetype: info.archetype,
    slot,
    seal,
    ban3Hash,
    w,
    h,
    prompt: promptText,
    algebra: initialAlgebra,
    depth3,
    amalgamTrace: options.amalgamTrace,
    humanLanguage: options.humanLanguage,
  };

  const accentHex = options.customAccentHex || options.humanLanguage?.qualia[0]?.accentHex || info.accentHex;

  const inst: HwaInstance = {
    id,
    slot,
    symbolName,
    title: options.customSymbolName
      ? options.customSymbolName.replace(/^AMALGAM_HOLON_HWA__/, '').replace(/^AUTOPOIETIC_HOLON_HWA__/, '').replace(/^HOLON_HWA__/, '').slice(0, 26)
      : info.title,
    archetype: info.archetype,
    prompt: meta.prompt,
    accentHex,
    x,
    y,
    w,
    h,
    z,
    seal,
    ban3Hash,
    weightsQ8,
    energyQ16,
    tickCount: 0,
    visible: true,
    minimized: false,
    parentSeals,
    sourceCpp: buildHwaSourceCpp(meta),
    sourceOrganHpp: buildHwaOrganHpp(meta),
    sourceTs: buildHwaSourceTs(meta),
    sourceAsm: buildHwaSourceAsm(meta),
    sourceLisp: buildHwaSourceLisp(meta),
    algebra: initialAlgebra,
    additiveStack: {
      depth: 0,
      stackSize: hwas.length + 1,
      expr: '()',
      prevRingArray64: HWA_NIL_64,
      additiveFold64: initialAlgebra.ringPair64,
      cumulativeEnergyQ16: energyQ16,
      cumulativeWeightQ8: initialAlgebra.factum.weightSumQ8,
      cumulativeTicks: 0,
      resolvesToNil: initialAlgebra.resolvesToNil,
    },
    depth3,
    amalgamTrace: options.amalgamTrace,
    humanLanguage: options.humanLanguage,
    io: createEmptyHwaIoMailbox(),
    createdAtTick: state.forgeTick,
  };

  // Reclose HWA := (. HWA HWA[]) across the full forge ring and refresh emitted sources
  const nextHwas = rebindHwaRing([...hwas, inst], true);

  return {
    ...state,
    hwas: nextHwas,
    activeHwaId: id,
    nextSlotSeq: seq,
    nextZ: z + 1,
    lastEvent: `Spawned ${slot === 0 ? 'HOLON_1 · ' : ''}${symbolName} (${formatSealHex(seal)}) · D3 ${depth3.structure.kind}/${depth3.fsm.states.length}st/${depth3.elements.length}Q<T> @ (${x},${y}).`,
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
      extraFacets: [a.archetype, b.archetype],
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
    const nextTickCount = hwa.tickCount + 1;
    const nextDepth3 = stepHwaDepth3Fsm(hwa.depth3, 'tick', `t=${nextTickCount}`, nextEnergy);
    return {
      ...hwa,
      tickCount: nextTickCount,
      energyQ16: nextEnergy,
      depth3: nextDepth3,
    };
  });
  return {
    ...state,
    hwas: rebindHwaRing(hwas, false),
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
  const moved = state.hwas.map((h) => {
    if (h.id !== id) return h;
    const nx = clampInt(Math.round(x), 0, Math.max(0, bounds.w - h.w));
    const ny = clampInt(Math.round(y), 0, Math.max(0, bounds.h - (h.minimized ? 26 : h.h)));
    return { ...h, x: nx, y: ny };
  });
  return {
    ...state,
    hwas: rebindHwaRing(moved, false),
  };
}

export function resizeHwa(
  state: Fb0HwaForgeState,
  id: string,
  w: number,
  h: number,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS
): Fb0HwaForgeState {
  const resized = state.hwas.map((item) => {
    if (item.id !== id) return item;
    const minW = item.archetype === 'console_io' ? 320 : 128;
    const minH = item.archetype === 'console_io' ? 240 : 96;
    const nw = clampInt(Math.round(w), minW, Math.max(minW, bounds.w - item.x));
    const nh = clampInt(Math.round(h), minH, Math.max(minH, bounds.h - item.y));
    return { ...item, w: nw, h: nh };
  });
  return {
    ...state,
    hwas: rebindHwaRing(resized, false),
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
  const remaining = rebindHwaRing(
    state.hwas.filter((h) => h.id !== id),
    true
  );
  const activeHwaId =
    state.activeHwaId === id
      ? (remaining.length > 0 ? remaining[remaining.length - 1].id : null)
      : state.activeHwaId;
  return {
    ...state,
    hwas: remaining,
    activeHwaId,
    lastEvent: `Removed HWA ${id} from /dev/fb0 (${remaining.length} active; ring reclosed).`,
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
      hwas: rebindHwaRing(tiled, false),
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
    hwas: rebindHwaRing(tiled, false),
    lastEvent: `Tiled ${tiled.length} HWA surface${tiled.length === 1 ? '' : 's'} onto ${bw}×${bh} /dev/fb0.`,
  };
}

export function toggleHwaMaximized(
  state: Fb0HwaForgeState,
  id: string,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS
): Fb0HwaForgeState {
  const pad = bounds.w >= 900 ? 6 : 2;
  const bottomReserve = bounds.w >= 900 ? 48 : 0;
  const maxW = Math.max(128, bounds.w - pad * 2);
  const maxH = Math.max(96, bounds.h - bottomReserve - pad * 2);

  let eventNote = state.lastEvent;
  const nextHwas = state.hwas.map((h) => {
    if (h.id !== id) return h;
    if (h.io.maximized && h.io.restoreRect) {
      const r = h.io.restoreRect;
      eventNote = `Restored ${h.symbolName} to (${r.x},${r.y}) ${r.w}×${r.h}.`;
      return {
        ...h,
        x: clampInt(r.x, 0, Math.max(0, bounds.w - r.w)),
        y: clampInt(r.y, 0, Math.max(0, bounds.h - r.h)),
        w: clampInt(r.w, 128, Math.max(128, bounds.w)),
        h: clampInt(r.h, 96, Math.max(96, bounds.h)),
        minimized: false,
        visible: true,
        io: { ...h.io, maximized: false, restoreRect: null },
      };
    }
    const restoreRect: HwaRect = { x: h.x, y: h.y, w: h.w, h: h.h };
    eventNote = `Maximized ${h.symbolName} on /dev/fb0 (${maxW}×${maxH}).`;
    return {
      ...h,
      x: pad,
      y: pad,
      w: maxW,
      h: maxH,
      minimized: false,
      visible: true,
      io: { ...h.io, maximized: true, restoreRect },
    };
  });

  return {
    ...state,
    activeHwaId: id,
    hwas: rebindHwaRing(nextHwas, false),
    lastEvent: eventNote,
  };
}

export function cycleHwaFocus(
  state: Fb0HwaForgeState,
  reverse = false
): Fb0HwaForgeState {
  const visible = [...state.hwas]
    .filter((h) => h.visible)
    .sort((a, b) => a.slot - b.slot);
  if (visible.length === 0) return state;
  const curIdx = visible.findIndex((h) => h.id === state.activeHwaId);
  const delta = reverse ? -1 : 1;
  const nextIdx = curIdx < 0 ? 0 : (curIdx + delta + visible.length) % visible.length;
  const targetId = visible[nextIdx].id;
  return dispatchHwaIoEvent(state, targetId, { type: 'focus' }).state;
}

function appendBounded<T>(arr: readonly T[], item: T, cap: number): T[] {
  const next = [...arr, item];
  return next.length > cap ? next.slice(next.length - cap) : next;
}

function formatIoEventSummary(evt: HwaIoEvent): string {
  switch (evt.type) {
    case 'key_down':
    case 'key_up':
      return `${evt.key ?? evt.code ?? ''}`;
    case 'input':
      return `"${(evt.text ?? '').slice(0, 24)}"`;
    case 'click':
    case 'dblclick':
    case 'pointer_down':
    case 'pointer_move':
    case 'pointer_up':
      return `(${evt.localX ?? evt.fbX ?? 0},${evt.localY ?? evt.fbY ?? 0})`;
    case 'wheel':
      return `dy=${Math.round(evt.deltaY ?? 0)}`;
    case 'move':
    case 'resize':
      return evt.rect ? `${evt.rect.x},${evt.rect.y} ${evt.rect.w}×${evt.rect.h}` : '';
    case 'query':
    case 'role_change':
    case 'pipeline_emit':
      return (evt.text ?? '').slice(0, 28) || evt.type;
    default:
      return evt.type;
  }
}

/**
 * Captures any emitted toolkit windowing action or click/key/input/wheel event,
 * dispatches it to the target HWA's bi-directional mailbox, updates interactive
 * archetype state, clamps BAN3 energy, recloses algebra, and returns the HWA reply.
 */
export function dispatchHwaIoEvent(
  state: Fb0HwaForgeState,
  targetId: string,
  rawEvent: HwaIoEventInput,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS
): { state: Fb0HwaForgeState; reply: HwaIoReply | null } {
  const existing = state.hwas.find((h) => h.id === targetId);
  if (!existing) return { state, reply: null };

  const seq = state.nextIoSeq + 1;
  const timestamp = Date.now();
  const event: HwaIoEvent = {
    ...rawEvent,
    seq,
    targetId,
    timestamp,
  };

  let workingState = state;
  let action = `ack_${event.type}`;
  let detail = formatIoEventSummary(event) || event.type;
  let energyDelta = 0;

  // Apply standard windowing toolkit transitions first
  if (event.type === 'focus') {
    workingState = focusHwa(workingState, targetId);
    action = 'wm_focus';
    detail = `raised slot ${existing.slot} to z=${workingState.nextZ - 1}`;
  } else if (event.type === 'minimize') {
    workingState = toggleHwaMinimized(workingState, targetId);
    const updated = workingState.hwas.find((h) => h.id === targetId);
    action = updated?.minimized ? 'wm_minimize' : 'wm_restore';
    detail = updated?.minimized ? 'collapsed to title bar' : 'expanded body';
  } else if (event.type === 'maximize' || event.type === 'restore') {
    workingState = toggleHwaMaximized(workingState, targetId, bounds);
    const updated = workingState.hwas.find((h) => h.id === targetId);
    action = updated?.io.maximized ? 'wm_maximize' : 'wm_restore';
    detail = updated ? `${updated.w}×${updated.h}` : '';
  } else if (event.type === 'move' && event.rect) {
    workingState = moveHwa(workingState, targetId, event.rect.x, event.rect.y, bounds);
    action = 'wm_move';
    detail = `(${Math.round(event.rect.x)},${Math.round(event.rect.y)})`;
  } else if (event.type === 'resize' && event.rect) {
    workingState = resizeHwa(workingState, targetId, event.rect.w, event.rect.h, bounds);
    action = 'wm_resize';
    detail = `${Math.round(event.rect.w)}×${Math.round(event.rect.h)}`;
  }

  // Handle close cleanly: capture final reply in forge log and remove HWA
  if (event.type === 'close') {
    const closeReply: HwaIoReply = {
      seq,
      eventSeq: seq,
      sourceId: existing.id,
      symbolName: existing.symbolName,
      direction: 'hwa_to_host',
      action: 'wm_close',
      detail: `closed ${existing.symbolName} (slot ${existing.slot})`,
      energyQ16: existing.energyQ16,
      timestamp,
    };
    const nextLog: Fb0HwaForgeState['ioLog'] = appendBounded(
      appendBounded(
        workingState.ioLog,
        {
          dir: 'host_to_hwa' as const,
          hwaId: existing.id,
          symbolName: existing.symbolName,
          type: event.type,
          detail: 'close button',
          seq,
        },
        HWA_FORGE_IO_LOG_CAP
      ),
      {
        dir: 'hwa_to_host' as const,
        hwaId: existing.id,
        symbolName: existing.symbolName,
        type: closeReply.action,
        detail: closeReply.detail,
        seq,
      },
      HWA_FORGE_IO_LOG_CAP
    );
    const removed = removeHwa(workingState, targetId);
    return {
      state: {
        ...removed,
        nextIoSeq: seq,
        ioLog: nextLog,
      },
      reply: closeReply,
    };
  }

  const nextHwas = workingState.hwas.map((h) => {
    if (h.id !== targetId) {
      if (event.type === 'focus' && h.io.focused) {
        return { ...h, io: { ...h.io, focused: false } };
      }
      return h;
    }

    const io: HwaIoMailbox = {
      ...h.io,
      focused: event.type === 'blur' ? false : event.type === 'focus' ? true : h.io.focused,
      pointerDown:
        event.type === 'pointer_down'
          ? true
          : event.type === 'pointer_up' || event.type === 'blur'
            ? false
            : h.io.pointerDown,
      cursorX: event.localX ?? h.io.cursorX,
      cursorY: event.localY ?? h.io.cursorY,
      lastKey: event.key ?? h.io.lastKey,
      clickCount: event.type === 'click' || event.type === 'dblclick' ? h.io.clickCount + 1 : h.io.clickCount,
      lastEventSeq: seq,
      strokes: [...h.io.strokes],
      cellOverrides: { ...h.io.cellOverrides },
      selectedCell: { ...h.io.selectedCell },
      tttBoard: [...h.io.tttBoard],
      tttWinLine: h.io.tttWinLine ? [...h.io.tttWinLine] : null,
      tttScore: { ...h.io.tttScore },
    };

    // Archetype-specific interactive bi-directional state machine
    if (event.type === 'role_change') {
      const nextRole = (event.text ?? 'auto').slice(0, 22);
      action = 'role_routed';
      detail = nextRole;
      energyDelta = 0x00c0;
    } else if (event.type === 'pipeline_emit') {
      const label = (event.text ?? 'D→R→P→E→A').slice(0, 28);
      io.keyBuffer = label;
      if (h.archetype === 'be_entity') {
        io.beVoiceState = 'vocalizing';
        io.beCaptionText = (event.text ?? label).slice(0, 220);
      }
      action = 'pipeline_emitted';
      detail = label;
      energyDelta = 0x0280;
    } else if (event.type === 'query') {
      const qLabel = (event.text ?? 'HWA <>').slice(0, 28);
      if (h.archetype === 'be_entity') {
        io.beVoiceState = 'thinking';
        if (event.text && event.text !== 'be_inspect') {
          io.beCaptionText = event.text.slice(0, 220);
        }
      }
      action = 'query_answered';
      detail = qLabel;
      energyDelta = 0x0140;
    } else if (event.type === 'input' && event.text) {
      io.keyBuffer = (io.keyBuffer + event.text).slice(-160);
      if (h.archetype === 'be_entity') {
        io.beVoiceState = 'thinking';
        io.beCaptionText = event.text.slice(0, 220);
      }
      action = 'input_rx';
      detail = `buf=${io.keyBuffer.length}B "${event.text.slice(0, 18)}"`;
      energyDelta = 0x0240;
    } else if (event.type === 'key_down' && event.key) {
      const k = event.key;
      energyDelta = 0x0180;
      if (k === 'Backspace') {
        io.keyBuffer = io.keyBuffer.slice(0, -1);
        action = 'key_backspace';
        detail = `buf=${io.keyBuffer.length}B`;
      } else if (k === 'Enter') {
        if (h.archetype === 'text_editor' || h.archetype === 'html_markup') {
          io.keyBuffer = (io.keyBuffer + '\n').slice(-160);
          action = 'text_commit';
          detail = 'committed line';
        } else {
          action = 'key_enter';
          detail = `ack "${io.keyBuffer.slice(-18)}"`;
        }
      } else if (k.length === 1 && !event.ctrlKey && !event.altKey) {
        if (h.archetype === 'paint' && k >= '1' && k <= '6') {
          io.swatchIndex = Number(k) - 1;
          action = 'paint_swatch';
          detail = `swatch #${io.swatchIndex} (${HWA_PAINT_SWATCHES[io.swatchIndex]})`;
        } else if (h.archetype === 'paint' && k.toLowerCase() === 'c') {
          io.strokes = [];
          action = 'paint_clear';
          detail = 'cleared canvas';
        } else if (h.archetype === 'graph_calc' && k.toLowerCase() === 'r') {
          io.phaseOffset = 0;
          io.zoom = 1;
          action = 'calc_reset';
          detail = 'phase=0 zoom=1.0';
        } else if (h.archetype === 'platformer' && (k === ' ' || k.toLowerCase() === 'w')) {
          io.spriteJump = 1;
          action = 'sprite_jump';
          detail = `x=${Math.round(io.spriteXNorm * 100)}%`;
        } else if (h.archetype === 'platformer' && k.toLowerCase() === 'a') {
          io.spriteXNorm = Math.max(0.05, io.spriteXNorm - 0.08);
          action = 'sprite_left';
          detail = `x=${Math.round(io.spriteXNorm * 100)}%`;
        } else if (h.archetype === 'platformer' && k.toLowerCase() === 'd') {
          io.spriteXNorm = Math.min(0.95, io.spriteXNorm + 0.08);
          action = 'sprite_right';
          detail = `x=${Math.round(io.spriteXNorm * 100)}%`;
        } else if (h.archetype === 'gridcraft_6nf' && /[0-9a-fA-F]/.test(k)) {
          const ck = `${io.selectedCell.row}:${io.selectedCell.col}`;
          const prevCell = io.cellOverrides[ck] ?? '';
          io.cellOverrides[ck] = (prevCell + k.toUpperCase()).slice(-4);
          action = 'cell_commit';
          detail = `R${io.selectedCell.row}C${io.selectedCell.col}=${io.cellOverrides[ck]}`;
        } else if (h.archetype === 'tic_tac_toe' && k.toLowerCase() === 'r') {
          io.tttBoard = ['', '', '', '', '', '', '', '', ''];
          io.tttTurn = 'X';
          io.tttWinner = '';
          io.tttWinLine = null;
          action = 'ttt_reset';
          detail = 'board cleared';
        } else if (h.archetype === 'tic_tac_toe' && k.toLowerCase() === 'm') {
          io.tttSolo = !io.tttSolo;
          action = 'ttt_mode';
          detail = io.tttSolo ? 'vs AI' : '2-player';
        } else if (h.archetype === 'encyclopedia' && k.toLowerCase() === 'l') {
          io.encLevelIdx = (io.encLevelIdx + 1) % AUDIENCE_LEVELS.length;
          const lvl = AUDIENCE_LEVELS[io.encLevelIdx];
          action = 'enc_level';
          detail = `${lvl.shortLabel} (${lvl.label})`;
        } else if (h.archetype === 'be_entity' && k.toLowerCase() === 'v') {
          io.beShowProjection = !io.beShowProjection;
          action = 'be_projection';
          detail = io.beShowProjection ? '4D→2.5D+t ON' : '4D→2.5D+t OFF';
        } else if (h.archetype === 'be_entity' && k.toLowerCase() === 'g') {
          io.beNonCriticalEnabled = !io.beNonCriticalEnabled;
          action = 'be_ncp_gfx';
          detail = io.beNonCriticalEnabled ? 'NCP graphics ON' : 'NCP graphics OFF';
        } else if (h.archetype === 'be_entity' && k.toLowerCase() === 'm') {
          io.beMuted = !io.beMuted;
          action = 'be_mute_toggle';
          detail = io.beMuted ? 'audio MUTED (caption sync ON)' : 'audio UNMUTED (ebbe_voice)';
        } else if (h.archetype === 'be_entity' && k === ' ') {
          io.beVoiceState = io.beVoiceState === 'vocalizing' ? 'listening' : io.beVoiceState === 'thinking' ? 'vocalizing' : 'thinking';
          action = 'be_voice_pulse';
          detail = `voice=${io.beVoiceState}`;
        } else {
          io.keyBuffer = (io.keyBuffer + k).slice(-160);
          action = 'key_char';
          detail = `'${k}' buf=${io.keyBuffer.length}B`;
        }
      } else if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
        if (h.archetype === 'be_entity') {
          if (k === 'ArrowLeft') io.beYaw = Math.max(-1.1, io.beYaw - 0.14);
          if (k === 'ArrowRight') io.beYaw = Math.min(1.1, io.beYaw + 0.14);
          if (k === 'ArrowUp') io.beSliceW = Math.min(1, io.beSliceW + 0.12);
          if (k === 'ArrowDown') io.beSliceW = Math.max(-1, io.beSliceW - 0.12);
          action = 'be_orbit_4d';
          detail = `yaw=${io.beYaw.toFixed(2)} w=${io.beSliceW.toFixed(2)}`;
        } else if (h.archetype === 'platformer') {
          if (k === 'ArrowLeft') io.spriteXNorm = Math.max(0.05, io.spriteXNorm - 0.08);
          if (k === 'ArrowRight') io.spriteXNorm = Math.min(0.95, io.spriteXNorm + 0.08);
          if (k === 'ArrowUp') io.spriteJump = 1;
          action = k === 'ArrowUp' ? 'sprite_jump' : 'sprite_move';
          detail = `x=${Math.round(io.spriteXNorm * 100)}%`;
        } else if (h.archetype === 'gridcraft_6nf') {
          const r = io.selectedCell.row + (k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0);
          const c = io.selectedCell.col + (k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0);
          io.selectedCell = {
            row: clampInt(r, 0, 3),
            col: clampInt(c, 0, 4),
          };
          action = 'cell_nav';
          detail = `R${io.selectedCell.row}C${io.selectedCell.col}`;
        } else if (h.archetype === 'graph_calc') {
          io.phaseOffset += k === 'ArrowRight' ? 0.35 : k === 'ArrowLeft' ? -0.35 : 0;
          io.zoom = Math.max(0.4, Math.min(3.0, io.zoom + (k === 'ArrowUp' ? 0.15 : k === 'ArrowDown' ? -0.15 : 0)));
          action = 'calc_shift';
          detail = `φ=${io.phaseOffset.toFixed(2)} z=${io.zoom.toFixed(2)}`;
        } else if (h.archetype === 'encyclopedia') {
          const step = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1;
          io.encTopicIdx = (io.encTopicIdx + step + ENCYCLOPEDIA_COMPONENTS.length) % ENCYCLOPEDIA_COMPONENTS.length;
          const comp = ENCYCLOPEDIA_COMPONENTS[io.encTopicIdx];
          action = 'enc_topic';
          detail = `${comp.title}`;
        } else {
          io.phaseOffset += k === 'ArrowRight' ? 0.25 : k === 'ArrowLeft' ? -0.25 : 0;
          action = 'nav_key';
          detail = k;
        }
      }
    } else if (event.type === 'wheel') {
      if (h.archetype === 'be_entity') {
        const delta = (event.deltaY ?? 0) > 0 ? -0.1 : 0.1;
        io.beSliceW = Math.max(-1, Math.min(1, io.beSliceW + delta));
        action = 'be_slice_w';
        detail = `w=${io.beSliceW.toFixed(2)}`;
        energyDelta = delta > 0 ? 0x0100 : -0x0100;
      } else if (h.archetype === 'encyclopedia') {
        const step = (event.deltaY ?? 0) > 0 ? 1 : -1;
        io.encLevelIdx = (io.encLevelIdx + step + AUDIENCE_LEVELS.length) % AUDIENCE_LEVELS.length;
        const lvl = AUDIENCE_LEVELS[io.encLevelIdx];
        action = 'enc_level';
        detail = `${lvl.shortLabel} (${lvl.label})`;
        energyDelta = step > 0 ? 0x0100 : -0x0100;
      } else {
        const dir = (event.deltaY ?? 0) > 0 ? -0.12 : 0.12;
        io.zoom = Math.max(0.4, Math.min(3.0, io.zoom + dir));
        io.phaseOffset += dir * 1.5;
        action = 'wheel_zoom';
        detail = `zoom=${io.zoom.toFixed(2)}×`;
        energyDelta = dir > 0 ? 0x0120 : -0x0120;
      }
    } else if (
      event.type === 'click' ||
      event.type === 'dblclick' ||
      event.type === 'pointer_down' ||
      (event.type === 'pointer_move' && io.pointerDown)
    ) {
      const lx = event.localX ?? io.cursorX;
      const ly = event.localY ?? io.cursorY;
      const bodyW = Math.max(16, h.w - 8);
      const bodyH = Math.max(16, h.h - HWA_HEADER_H - 20);
      energyDelta = event.type === 'pointer_move' ? 0x0040 : 0x0200;

      if (h.archetype === 'be_entity') {
        io.beYaw = Math.max(-1.1, Math.min(1.1, ((lx / bodyW) - 0.5) * 2.2));
        io.beSliceW = Math.max(-1, Math.min(1, ((ly / bodyH) - 0.5) * -2));
        if (event.type === 'dblclick') {
          io.beShowProjection = !io.beShowProjection;
        }
        action = 'be_orbit_4d';
        detail = `yaw=${io.beYaw.toFixed(2)} w=${io.beSliceW.toFixed(2)}`;
      } else if (h.archetype === 'paint') {
        if (lx >= 0 && lx <= 14) {
          const idx = clampInt(Math.floor((ly - 2) / 12), 0, HWA_PAINT_SWATCHES.length - 1);
          io.swatchIndex = idx;
          action = 'paint_swatch';
          detail = `swatch #${idx} (${HWA_PAINT_SWATCHES[idx]})`;
        } else if (lx > 14 && lx <= bodyW && ly >= 0 && ly <= bodyH) {
          const color = HWA_PAINT_SWATCHES[io.swatchIndex] ?? '#22d3ee';
          io.strokes = appendBounded(io.strokes, { x: lx, y: ly, color }, HWA_STROKE_CAP);
          action = 'paint_stroke';
          detail = `(${lx},${ly}) ${color} n=${io.strokes.length}`;
        }
      } else if (h.archetype === 'gridcraft_6nf') {
        const col = clampInt(Math.floor((lx / bodyW) * 5), 0, 4);
        const row = clampInt(Math.floor((ly / bodyH) * 4), 0, 3);
        io.selectedCell = { row, col };
        action = 'cell_select';
        detail = `R${row}C${col}`;
      } else if (h.archetype === 'platformer') {
        io.spriteXNorm = Math.max(0.05, Math.min(0.95, lx / bodyW));
        io.spriteJump = 1;
        action = 'sprite_jump';
        detail = `target=${Math.round(io.spriteXNorm * 100)}%`;
      } else if (h.archetype === 'graph_calc') {
        io.phaseOffset = ((lx / bodyW) - 0.5) * Math.PI * 2;
        action = 'calc_probe';
        detail = `φ=${io.phaseOffset.toFixed(2)} @ (${lx},${ly})`;
      } else if (h.archetype === 'meshcraft' || h.archetype === 'nucleous') {
        const nodes = h.archetype === 'nucleous' ? 8 : 6;
        io.activeNodeIndex = (io.activeNodeIndex + 1) % nodes;
        action = 'node_select';
        detail = `node #${io.activeNodeIndex}`;
      } else if (h.archetype === 'artcraft') {
        io.phaseOffset += 0.45;
        action = 'orbit_shift';
        detail = `φ=${io.phaseOffset.toFixed(2)}`;
      } else if (h.archetype === 'encyclopedia') {
        if (ly < 28) {
          io.encLevelIdx = (io.encLevelIdx + 1) % AUDIENCE_LEVELS.length;
          const lvl = AUDIENCE_LEVELS[io.encLevelIdx];
          action = 'enc_level';
          detail = `${lvl.shortLabel} (${lvl.label})`;
        } else {
          io.encTopicIdx = (io.encTopicIdx + 1) % ENCYCLOPEDIA_COMPONENTS.length;
          const comp = ENCYCLOPEDIA_COMPONENTS[io.encTopicIdx];
          const lvl = AUDIENCE_LEVELS[io.encLevelIdx];
          action = 'enc_topic';
          detail = `${comp.title} @ ${lvl.shortLabel}`;
        }
      } else if (h.archetype === 'tic_tac_toe') {
        const winLines = [
          [0, 1, 2], [3, 4, 5], [6, 7, 8],
          [0, 3, 6], [1, 4, 7], [2, 5, 8],
          [0, 4, 8], [2, 4, 6],
        ];
        const findWin = (b: string[]): { mark: 'X' | 'O'; line: number[] } | null => {
          for (const line of winLines) {
            const [a, bIdx, c] = line;
            if (b[a] && b[a] === b[bIdx] && b[a] === b[c]) {
              return { mark: b[a] as 'X' | 'O', line };
            }
          }
          return null;
        };
        if (io.tttWinner) {
          io.tttBoard = ['', '', '', '', '', '', '', '', ''];
          io.tttTurn = 'X';
          io.tttWinner = '';
          io.tttWinLine = null;
          action = 'ttt_reset';
          detail = 'new round';
        } else {
          const boardTop = 18;
          const boardH = Math.max(24, bodyH - boardTop - 4);
          const col = clampInt(Math.floor((lx / bodyW) * 3), 0, 2);
          const row = clampInt(Math.floor(((ly - boardTop) / boardH) * 3), 0, 2);
          const idx = row * 3 + col;
          if (ly >= boardTop && !io.tttBoard[idx]) {
            const mark = io.tttTurn;
            io.tttBoard[idx] = mark;
            let won = findWin(io.tttBoard);
            if (won) {
              io.tttWinner = won.mark;
              io.tttWinLine = won.line;
              io.tttScore[won.mark === 'X' ? 'x' : 'o'] += 1;
              action = 'ttt_win';
              detail = `${won.mark} wins! (${io.tttScore.x}-${io.tttScore.o}-${io.tttScore.draw})`;
            } else if (!io.tttBoard.includes('')) {
              io.tttWinner = 'DRAW';
              io.tttScore.draw += 1;
              action = 'ttt_draw';
              detail = `draw (${io.tttScore.x}-${io.tttScore.o}-${io.tttScore.draw})`;
            } else if (io.tttSolo && mark === 'X') {
              // Deterministic smart O counter-move: win -> block -> center -> corner -> first
              const pickMove = (b: string[]): number => {
                for (const m of ['O', 'X']) {
                  for (const line of winLines) {
                    const vals = line.map((i) => b[i]);
                    if (vals.filter((v) => v === m).length === 2 && vals.includes('')) {
                      return line[vals.indexOf('')];
                    }
                  }
                }
                for (const pref of [4, 0, 2, 6, 8, 1, 3, 5, 7]) {
                  if (!b[pref]) return pref;
                }
                return -1;
              };
              const oIdx = pickMove(io.tttBoard);
              if (oIdx >= 0) {
                io.tttBoard[oIdx] = 'O';
                won = findWin(io.tttBoard);
                if (won) {
                  io.tttWinner = 'O';
                  io.tttWinLine = won.line;
                  io.tttScore.o += 1;
                  action = 'ttt_win';
                  detail = `O wins! (${io.tttScore.x}-${io.tttScore.o}-${io.tttScore.draw})`;
                } else if (!io.tttBoard.includes('')) {
                  io.tttWinner = 'DRAW';
                  io.tttScore.draw += 1;
                  action = 'ttt_draw';
                  detail = `draw (${io.tttScore.x}-${io.tttScore.o}-${io.tttScore.draw})`;
                } else {
                  io.tttTurn = 'X';
                  action = 'ttt_move';
                  detail = `X@${idx} O@${oIdx}`;
                }
              }
            } else {
              io.tttTurn = mark === 'X' ? 'O' : 'X';
              action = 'ttt_move';
              detail = `${mark}@${idx} → ${io.tttTurn}`;
            }
          } else {
            action = 'ttt_noop';
            detail = ly < boardTop ? 'score strip' : 'cell occupied';
          }
        }
      } else if (h.archetype === 'console_io') {
        action = event.type === 'click' ? 'console_click' : 'console_io';
        detail = `(${lx},${ly})`;
      }
    }

    const nextEnergy = clampBan3Q16(h.energyQ16 + energyDelta);
    const reply: HwaIoReply = {
      seq,
      eventSeq: seq,
      sourceId: h.id,
      symbolName: h.symbolName,
      direction: 'hwa_to_host',
      action,
      detail,
      energyQ16: nextEnergy,
      timestamp,
    };

    io.inbox = appendBounded(io.inbox, event, HWA_IO_LOG_CAP);
    io.outbox = appendBounded(io.outbox, reply, HWA_IO_LOG_CAP);
    const nextDepth3 = stepHwaDepth3Fsm(h.depth3, event.type, detail, nextEnergy);

    return {
      ...h,
      energyQ16: nextEnergy,
      depth3: nextDepth3,
      io,
    };
  });

  const targetAfter = nextHwas.find((h) => h.id === targetId);
  const reply = targetAfter?.io.outbox[targetAfter.io.outbox.length - 1] ?? null;

  let nextIoLog = appendBounded(
    workingState.ioLog,
    {
      dir: 'host_to_hwa',
      hwaId: existing.id,
      symbolName: existing.symbolName,
      type: event.type,
      detail: formatIoEventSummary(event),
      seq,
    },
    HWA_FORGE_IO_LOG_CAP
  );
  if (reply) {
    nextIoLog = appendBounded(
      nextIoLog,
      {
        dir: 'hwa_to_host',
        hwaId: existing.id,
        symbolName: existing.symbolName,
        type: reply.action,
        detail: reply.detail,
        seq,
      },
      HWA_FORGE_IO_LOG_CAP
    );
  }

  return {
    state: {
      ...workingState,
      hwas: rebindHwaRing(nextHwas, false),
      nextIoSeq: seq,
      ioLog: nextIoLog,
      lastEvent: reply ? `IO ${existing.symbolName}: ${event.type} → ${reply.action} (${reply.detail})` : workingState.lastEvent,
    },
    reply,
  };
}

export function clearAllHwas(state: Fb0HwaForgeState): Fb0HwaForgeState {
  return {
    ...state,
    hwas: [],
    activeHwaId: null,
    ioLog: [],
    lastEvent: 'Cleared all generated HWAs from /dev/fb0.',
  };
}

/**
 * Removes all non-console HWAs while keeping the folded TEXT_IO_CONSOLE HWA
 * mounted and reclosing HWA := (. HWA HWA[]) cleanly.
 */
export function clearNonConsoleHwas(state: Fb0HwaForgeState): Fb0HwaForgeState {
  const consoleHwa = state.hwas.find((h) => h.archetype === 'console_io');
  const nextHwas = consoleHwa ? rebindHwaRing([consoleHwa], true) : [];
  return {
    ...state,
    hwas: nextHwas,
    activeHwaId: consoleHwa?.id ?? null,
    lastEvent: consoleHwa
      ? 'Cleared non-console HWAs; TEXT_IO_CONSOLE ring reclosed.'
      : 'Cleared all generated HWAs from /dev/fb0.',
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

// Cached offscreen buffer for Be <> Triad Replicant Face raymarching (client-only; safe in Node tests)
let beRayCanvas: HTMLCanvasElement | null = null;
let beRayCtx: CanvasRenderingContext2D | null = null;
let beRayImageData: ImageData | null = null;
const BE_RAY_W = 96;
const BE_RAY_H = 72;

function ensureBeRayBuffer(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img: ImageData } | null {
  if (typeof document === 'undefined') return null;
  if (!beRayCanvas) {
    beRayCanvas = document.createElement('canvas');
    beRayCanvas.width = BE_RAY_W;
    beRayCanvas.height = BE_RAY_H;
    beRayCtx = beRayCanvas.getContext('2d');
    if (beRayCtx) {
      beRayImageData = beRayCtx.createImageData(BE_RAY_W, BE_RAY_H);
    }
  }
  if (!beRayCanvas || !beRayCtx || !beRayImageData) return null;
  return { canvas: beRayCanvas, ctx: beRayCtx, img: beRayImageData };
}

/**
 * Pixel-crisp software UI renderer drawing one generated HWA window directly
 * onto the /dev/fb0 HTML5 canvas, with optional non-critical-path 2.5D+t
 * volumetric strata behind every HWA and Triad Face raymarching for Be <>.
 */
export function renderHwaToFb0Canvas(
  ctx: CanvasRenderingContext2D,
  hwa: HwaInstance,
  tick: number,
  isActive: boolean,
  waveEnv01: number,
  options?: BeWaveOverlayParams
): void {
  if (!hwa.visible) return;
  const x = Math.round(hwa.x);
  const y = Math.round(hwa.y);
  const w = Math.round(hwa.w);
  const fullH = Math.round(hwa.h);
  const headerH = 18;
  const h = hwa.minimized ? headerH : fullH;
  const ncpEnabled = (options?.nonCriticalGraphics ?? true) && (hwa.io.beNonCriticalEnabled ?? true);

  ctx.save();
  // Unified 4D → 2.5D+t volumetric depth strata (strictly non-critical path)
  if (ncpEnabled && !hwa.minimized) {
    const volDesc =
      hwa.archetype === 'be_entity'
        ? buildVolumetric4dForBe(options?.wave, tick, {
            yaw: hwa.io.beYaw,
            sliceW: hwa.io.beSliceW,
          })
        : buildVolumetric4dForHwa({
            symbolName: hwa.symbolName,
            slot: hwa.slot,
            additiveDepth: hwa.additiveStack?.depth ?? hwa.slot,
            stackSize: options?.totalHwas ?? hwa.additiveStack?.stackSize ?? 1,
            energyQ16: hwa.energyQ16,
            tickCount: hwa.tickCount,
            wave: options?.wave,
            tick,
          });
    const proj = projectHypervolume25d(volDesc, x + w * 0.5, y + h * 0.5, 24);
    for (let i = proj.layers.length - 1; i >= 1; i--) {
      const layer = proj.layers[i];
      ctx.fillStyle = hwa.accentHex;
      ctx.globalAlpha = isActive ? 0.065 : 0.032;
      ctx.fillRect(
        x + layer.offsetX,
        y + layer.offsetY,
        w,
        h
      );
      ctx.strokeStyle = hwa.accentHex;
      ctx.globalAlpha = isActive ? 0.2 : 0.1;
      ctx.lineWidth = 0.75;
      ctx.strokeRect(
        x + layer.offsetX + 0.5,
        y + layer.offsetY + 0.5,
        w - 1,
        h - 1
      );
    }
    ctx.globalAlpha = 1;
  }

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
  const rects = getHwaControlRects(hwa);
  ctx.font = 'bold 9px "JetBrains Mono", monospace';
  ctx.textBaseline = 'middle';
  const slotTag = hwa.slot === 0 ? 'H1' : `S${hwa.slot}`;
  ctx.fillStyle = hwa.accentHex;
  ctx.fillText(slotTag, x + 5, y + headerH / 2 + 0.5);

  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.fillStyle = '#e2e8f0';
  const maxChars = Math.max(4, Math.floor((w - 72) / 6));
  const titleStr = hwa.title.length > maxChars ? `${hwa.title.slice(0, maxChars - 1)}…` : hwa.title;
  ctx.fillText(titleStr, x + 22, y + headerH / 2 + 0.5);

  // Standard windowing toolkit buttons: _ (min), □/❐ (max/restore), × (close)
  const drawCtrl = (r: HwaRect, kind: 'min' | 'max' | 'close') => {
    ctx.fillStyle = kind === 'close' ? 'rgba(244, 63, 94, 0.14)' : 'rgba(30, 41, 59, 0.65)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = kind === 'close' ? 'rgba(251, 113, 133, 0.55)' : 'rgba(100, 116, 139, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.strokeStyle = kind === 'close' ? '#fda4af' : '#cbd5e1';
    if (kind === 'min') {
      ctx.beginPath();
      ctx.moveTo(r.x + 3, r.y + r.h - 3.5);
      ctx.lineTo(r.x + r.w - 3, r.y + r.h - 3.5);
      ctx.stroke();
    } else if (kind === 'max') {
      if (hwa.io.maximized) {
        ctx.strokeRect(r.x + 3.5, r.y + 2.5, r.w - 6, r.h - 6);
        ctx.strokeRect(r.x + 2, r.y + 4.5, r.w - 6, r.h - 6);
      } else {
        ctx.strokeRect(r.x + 2.5, r.y + 2.5, r.w - 5, r.h - 5);
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(r.x + 3, r.y + 3);
      ctx.lineTo(r.x + r.w - 3, r.y + r.h - 3);
      ctx.moveTo(r.x + r.w - 3, r.y + 3);
      ctx.lineTo(r.x + 3, r.y + r.h - 3);
      ctx.stroke();
    }
  };
  drawCtrl(rects.minimizeBtn, 'min');
  drawCtrl(rects.maximizeBtn, 'max');
  drawCtrl(rects.closeBtn, 'close');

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
      // Swatch rail with active selection ring
      const sw = 10;
      HWA_PAINT_SWATCHES.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(bx + 2, by + 2 + i * (sw + 2), sw, sw);
        if (i === hwa.io.swatchIndex) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.25;
          ctx.strokeRect(bx + 1.5, by + 1.5 + i * (sw + 2), sw + 1, sw + 1);
        }
      });
      // Canvas region
      const cx0 = bx + 16;
      const cw = bw - 18;
      ctx.fillStyle = '#05080f';
      ctx.fillRect(cx0, by + 2, cw, bh - 4);
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.7)';
      ctx.strokeRect(cx0 + 0.5, by + 2.5, cw - 1, bh - 5);
      // Deterministic base ribbon
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = hwa.io.strokes.length > 0 ? 0.35 : 0.9;
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const t = i / 23;
        const px = cx0 + 6 + t * (cw - 12);
        const py = by + bh * 0.5 + Math.sin(t * 5 + phase) * (bh * 0.25) + (hwa.weightsQ8[i] / 112) * 8;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      // Captured user click/drag strokes
      for (const st of hwa.io.strokes) {
        ctx.fillStyle = st.color;
        ctx.fillRect(bx + st.x - 2, by + st.y - 2, 4, 4);
      }
      // Active cursor
      const dx = hwa.io.cursorX > 14 ? bx + hwa.io.cursorX : cx0 + 6 + (Math.sin(phase * 0.6) * 0.5 + 0.5) * (cw - 12);
      const dy = hwa.io.cursorY > 0 ? by + hwa.io.cursorY : by + bh * 0.5;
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
      // Standing wave curve (responds to click phaseOffset & wheel zoom)
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const px = bx + u * bw;
        const envMod = 0.55 + Math.min(0.45, Math.abs(waveEnv01) * 0.6);
        const py = by + bh / 2 - Math.sin(u * Math.PI * 3 * hwa.io.zoom + phase + hwa.io.phaseOffset) * (bh * 0.36 * envMod);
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
        const py = by + bh / 2 - Math.cos(u * Math.PI * 2 * hwa.io.zoom - phase * 0.7 + hwa.io.phaseOffset) * (bh * 0.24);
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
      const baseLines = isHtml
        ? ['<holon-fb0>', '  <div q="ban3">', '    0x7000 OK', '  </div>', '</holon-fb0>']
        : ['int32_t ban3(v)', '{ return clamp', '  (v, -0x7000,', '   +0x7000); }', '// ebbe 0x9E3C'];
      const userLines = hwa.io.keyBuffer ? hwa.io.keyBuffer.split('\n').slice(-5) : [];
      const lines = userLines.length > 0 ? userLines : baseLines;
      const splitW = isHtml ? Math.floor(bw * 0.58) : bw;
      ctx.font = '8.5px "JetBrains Mono", monospace';
      lines.forEach((ln, i) => {
        const ly = by + 9 + i * 13;
        if (ly > by + bh - 4) return;
        ctx.fillStyle = '#475569';
        ctx.fillText(String(i + 1), bx + 3, ly);
        ctx.fillStyle = i % 2 === 0 ? '#34d399' : '#cbd5e1';
        ctx.fillText(ln.slice(0, Math.max(8, Math.floor((splitW - 18) / 5.2))), bx + 13, ly);
      });
      // Blinking cursor
      if ((tick >> 2) % 2 === 0) {
        const curLine = Math.max(0, lines.length - 1);
        const curX = userLines.length > 0
          ? Math.min(bx + splitW - 8, bx + 13 + lines[curLine].length * 5.2)
          : bx + 13 + ((tick % 5) * 8);
        const curY = userLines.length > 0 ? by + 5 + curLine * 13 : by + 18;
        ctx.fillStyle = hwa.io.focused ? '#22d3ee' : hwa.accentHex;
        ctx.fillRect(curX, curY, 4, 9);
      }
      if (isHtml) {
        const px = bx + splitW + 2;
        ctx.fillStyle = '#0d1829';
        ctx.fillRect(px, by + 2, bw - splitW - 4, bh - 4);
        ctx.strokeStyle = '#f59e0b';
        ctx.strokeRect(px + 2.5, by + 8.5, bw - splitW - 10, 26);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(hwa.io.keyBuffer ? hwa.io.keyBuffer.slice(0, 8) : 'DOM BOX', px + 6, by + 24);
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
      // Runner sprite (driven by captured arrow/WASD/click I/O when interacted)
      const sx = hwa.io.lastEventSeq > 0
        ? bx + Math.max(4, Math.min(bw - 14, hwa.io.spriteXNorm * bw))
        : bx + 14 + ((tick * 2) % Math.max(24, bw - 34));
      const jump = hwa.io.spriteJump > 0
        ? 26 * (0.65 + 0.35 * Math.abs(Math.sin(phase * 2)))
        : Math.max(0, Math.sin(phase * 1.4)) * 24;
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
          const isSel = hwa.io.selectedCell.row === r && hwa.io.selectedCell.col === c;
          const hot = ((tick >> 1) + r + c) % 7 === 0;
          ctx.fillStyle = isSel
            ? 'rgba(34, 211, 238, 0.38)'
            : hot
              ? 'rgba(56, 189, 248, 0.26)'
              : (r === 0 ? 'rgba(30, 41, 59, 0.8)' : 'rgba(15, 23, 42, 0.7)');
          ctx.fillRect(bx + c * cw + 1, by + r * ch + 1, cw - 2, ch - 2);
          if (isSel) {
            ctx.strokeStyle = '#22d3ee';
            ctx.strokeRect(bx + c * cw + 1.5, by + r * ch + 1.5, cw - 3, ch - 3);
          }
          ctx.fillStyle = isSel ? '#fef08a' : (r === 0 ? '#7dd3fc' : '#cbd5e1');
          const override = hwa.io.cellOverrides[`${r}:${c}`];
          const hex = override ?? Math.abs(val).toString(16).toUpperCase().padStart(2, '0');
          ctx.fillText(override ? override : (r === 0 ? `C${c}` : hex), bx + c * cw + 4, by + r * ch + ch / 2);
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

    case 'tic_tac_toe': {
      ctx.fillStyle = '#060a14';
      ctx.fillRect(bx, by, bw, bh);
      const qMotion = hwa.humanLanguage?.qualia[0]?.motionRate ?? 1.0;
      const isFun = (hwa.humanLanguage?.qualia ?? []).some((q) => q.id === 'fun' || q.id === 'bold' || q.id === 'retro');
      const statusText = hwa.io.tttWinner === 'DRAW'
        ? `DRAW! Click/R`
        : hwa.io.tttWinner
          ? `${hwa.io.tttWinner} WINS! Click/R`
          : `${hwa.io.tttTurn}'s turn · ${hwa.io.tttSolo ? 'vs AI' : '2P'}`;
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.fillStyle = hwa.io.tttWinner ? '#fbbf24' : hwa.accentHex;
      ctx.fillText(statusText, bx + 4, by + 9);
      ctx.font = '8px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`${hwa.io.tttScore.x}-${hwa.io.tttScore.o}-${hwa.io.tttScore.draw}`, bx + bw - 30, by + 9);

      const bTop = by + 18;
      const bH = Math.max(24, bh - 22);
      const cw = bw / 3;
      const ch = bH / 3;

      // Highlight winning cells with definable qualia pulse
      if (hwa.io.tttWinLine) {
        const pulse = 0.22 + 0.14 * Math.sin(phase * qMotion * 2);
        ctx.fillStyle = isFun ? `rgba(244, 114, 182, ${pulse})` : `rgba(56, 189, 248, ${pulse})`;
        for (const wi of hwa.io.tttWinLine) {
          const wr = Math.floor(wi / 3);
          const wc = wi % 3;
          ctx.fillRect(bx + wc * cw + 1, bTop + wr * ch + 1, cw - 2, ch - 2);
        }
      }

      // Grid lines
      ctx.strokeStyle = isFun ? hwa.accentHex : 'rgba(100, 116, 139, 0.75)';
      ctx.lineWidth = isFun ? 1.5 : 1;
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(bx + i * cw, bTop + 2);
        ctx.lineTo(bx + i * cw, bTop + bH - 2);
        ctx.moveTo(bx + 2, bTop + i * ch);
        ctx.lineTo(bx + bw - 2, bTop + i * ch);
        ctx.stroke();
      }

      // Draw crisp X and O marks
      for (let i = 0; i < 9; i++) {
        const val = hwa.io.tttBoard[i];
        if (!val) continue;
        const r = Math.floor(i / 3);
        const c = i % 3;
        const cx = bx + (c + 0.5) * cw;
        const cy = bTop + (r + 0.5) * ch;
        const rad = Math.min(cw, ch) * 0.28 * (isFun && hwa.io.tttWinLine?.includes(i) ? 1 + 0.08 * Math.sin(phase * qMotion * 2.5) : 1);
        ctx.lineWidth = 2.4;
        if (val === 'X') {
          ctx.strokeStyle = hwa.accentHex;
          ctx.beginPath();
          ctx.moveTo(cx - rad, cy - rad);
          ctx.lineTo(cx + rad, cy + rad);
          ctx.moveTo(cx + rad, cy - rad);
          ctx.lineTo(cx - rad, cy + rad);
          ctx.stroke();
        } else {
          ctx.strokeStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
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

    case 'encyclopedia': {
      ctx.fillStyle = '#070a14';
      ctx.fillRect(bx, by, bw, bh);
      const tIdx = clampInt(hwa.io.encTopicIdx, 0, ENCYCLOPEDIA_COMPONENTS.length - 1);
      const lIdx = clampInt(hwa.io.encLevelIdx, 0, AUDIENCE_LEVELS.length - 1);
      const comp = ENCYCLOPEDIA_COMPONENTS[tIdx];
      const lvl = AUDIENCE_LEVELS[lIdx];
      const cell = comp.levels[lvl.id];

      // Top level band (click here cycles audience level)
      ctx.fillStyle = '#111829';
      ctx.fillRect(bx, by, bw, 22);
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx, by + 22);
      ctx.lineTo(bx + bw, by + 22);
      ctx.stroke();

      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#c4b5fd';
      ctx.fillText('encyclopedia := HWA', bx + 5, by + 14);

      const pillText = lvl.shortLabel;
      const pillW = Math.max(24, pillText.length * 6.5 + 10);
      const pillX = bx + bw - pillW - 4;
      ctx.fillStyle = 'rgba(167, 139, 250, 0.2)';
      ctx.fillRect(pillX, by + 4, pillW, 14);
      ctx.strokeStyle = '#a78bfa';
      ctx.strokeRect(pillX, by + 4, pillW, 14);
      ctx.fillStyle = '#ede9fe';
      ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
      ctx.fillText(pillText, pillX + 5, by + 14);

      // 6 component progress ticks
      const tickGap = 3;
      const tickW = Math.max(6, (bw - 10 - tickGap * 5) / 6);
      for (let i = 0; i < ENCYCLOPEDIA_COMPONENTS.length; i++) {
        ctx.fillStyle = i === tIdx ? ENCYCLOPEDIA_COMPONENTS[i].accentHex : 'rgba(100, 116, 139, 0.35)';
        ctx.fillRect(bx + 5 + i * (tickW + tickGap), by + 26, tickW, 3);
      }

      // 6x6 QtGrid live heat-minimap (shows all 36 matrix Q<Label> cells)
      const showMiniMap = bw >= 190 && bh >= 100;
      const mapSize = showMiniMap ? Math.min(54, Math.max(42, Math.floor(bw * 0.22))) : 0;
      const mapX = bx + bw - mapSize - 5;
      const mapY = by + 32;
      const textAreaW = showMiniMap ? bw - mapSize - 16 : bw - 12;

      if (showMiniMap) {
        const cellGap = 1.5;
        const cw = (mapSize - cellGap * 5) / 6;
        const ch = (mapSize - cellGap * 5) / 6;
        ctx.fillStyle = '#04070f';
        ctx.fillRect(mapX - 2, mapY - 2, mapSize + 4, mapSize + 4);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.strokeRect(mapX - 2, mapY - 2, mapSize + 4, mapSize + 4);
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 6; c++) {
            const isActive = r === tIdx && c === lIdx;
            const isRow = r === tIdx;
            const isCol = c === lIdx;
            const rx = mapX + c * (cw + cellGap);
            const ry = mapY + r * (ch + cellGap);
            if (isActive) {
              ctx.fillStyle = ENCYCLOPEDIA_COMPONENTS[r].accentHex;
            } else if (isRow) {
              ctx.fillStyle = `${ENCYCLOPEDIA_COMPONENTS[r].accentHex}55`;
            } else if (isCol) {
              ctx.fillStyle = 'rgba(167, 139, 250, 0.35)';
            } else {
              ctx.fillStyle = 'rgba(51, 65, 85, 0.55)';
            }
            ctx.fillRect(rx, ry, cw, ch);
          }
        }
        ctx.font = '7px "JetBrains Mono", monospace';
        ctx.fillStyle = '#64748b';
        ctx.fillText('QtGrid 6×6', mapX, mapY + mapSize + 10);
        ctx.fillStyle = '#a78bfa';
        ctx.fillText(`${hwa.depth3.elements.length} Q<T>`, mapX + 4, mapY + mapSize + 19);
      }

      // Component title & headline
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillStyle = comp.accentHex;
      ctx.fillText(comp.title, bx + 6, by + 43);

      const maxChars = Math.max(16, Math.floor(textAreaW / 5.4));
      const wrapLine = (text: string, limit: number): string[] => {
        const words = text.split(/\s+/);
        const out: string[] = [];
        let cur = '';
        for (const w of words) {
          const next = cur ? `${cur} ${w}` : w;
          if (next.length > limit && cur) {
            out.push(cur);
            cur = w;
          } else {
            cur = next;
          }
        }
        if (cur) out.push(cur);
        return out;
      };

      ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#e2e8f0';
      const headLines = wrapLine(cell.headline, maxChars).slice(0, 2);
      let cursorY = by + 57;
      for (const ln of headLines) {
        ctx.fillText(ln, bx + 6, cursorY);
        cursorY += 12;
      }

      // Explanation body (fits available height above hint)
      const hintReserve = bh >= 115 ? 24 : 6;
      const maxBodyY = by + bh - hintReserve;
      ctx.font = '8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      const bodyLines = wrapLine(cell.explanation, Math.max(18, Math.floor(textAreaW / 5.1)));
      for (const ln of bodyLines) {
        if (cursorY > maxBodyY) break;
        ctx.fillText(ln, bx + 6, cursorY);
        cursorY += 11;
      }

      // Deep architecture strip + hint footer
      if (bh >= 115) {
        ctx.font = '7.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#7c3aed';
        ctx.fillText(
          `${hwa.depth3.structure.slots.length} slots · ${hwa.depth3.fsm.states.length} FSM · ${hwa.depth3.elements.length} Q<T> · 128 organs`,
          bx + 6,
          by + bh - 14
        );
        ctx.fillStyle = '#64748b';
        ctx.fillText(`click: topic (${tIdx + 1}/6) · L/top: level (${lvl.ageHint})`, bx + 6, by + bh - 5);
      }
      break;
    }

    case 'be_entity': {
      ctx.fillStyle = '#050810';
      ctx.fillRect(bx, by, bw, bh);

      const wave = options?.wave;
      const speech = options?.speech;
      const isMuted = options?.muted ?? speech?.muted ?? hwa.io.beMuted ?? false;
      const isSpeaking = Boolean(speech?.active);
      const baseVoice = deriveBeVoiceMetrics(wave, hwa.io.beVoiceState);
      const voice = isSpeaking
        ? {
            ...baseVoice,
            state: 'vocalizing' as const,
            lipOpen01: Math.max(baseVoice.lipOpen01, speech!.morph.lipOpen01),
          }
        : baseVoice;
      const voiceColor =
        voice.state === 'thinking'
          ? '#fbbf24'
          : voice.state === 'phase_locked'
            ? '#34d399'
            : voice.state === 'vocalizing'
              ? '#22d3ee'
              : '#38bdf8';

      const captionFull = (speech?.captionFull && speech.captionFull.length > 0)
        ? speech.captionFull
        : hwa.io.beCaptionText || 'Ready — speak or type to converse.';
      const captionWords = (speech?.words && speech.words.length > 0)
        ? speech.words
        : captionFull.split(/\s+/).filter(Boolean);
      const activeWordIdx = isSpeaking ? speech!.activeWordIndex : -1;
      const activePhoneme = isSpeaking ? (speech!.phoneme || speech!.viseme) : hwa.io.beLastPhoneme;
      const activeViseme = isSpeaking ? speech!.viseme : hwa.io.beLastViseme;
      const speakerBadge = speech?.speakerLabel ?? hwa.io.beLastSpeaker ?? 'Be <>';

      // Helper: wrap caption text into 2 readable lines inside a bubble with active-word highlight
      const drawCaptionBubble = (cx0: number, cy0: number, cw: number, ch: number) => {
        ctx.save();
        ctx.fillStyle = isMuted ? 'rgba(30, 27, 45, 0.94)' : 'rgba(8, 16, 30, 0.93)';
        ctx.strokeStyle = isMuted ? 'rgba(251, 191, 36, 0.72)' : isSpeaking ? voiceColor : 'rgba(71, 85, 105, 0.78)';
        ctx.lineWidth = isSpeaking ? 1.2 : 0.9;
        // Rounded bubble path
        const r = 6;
        ctx.beginPath();
        ctx.moveTo(cx0 + r, cy0);
        ctx.lineTo(cx0 + cw - r, cy0);
        ctx.quadraticCurveTo(cx0 + cw, cy0, cx0 + cw, cy0 + r);
        ctx.lineTo(cx0 + cw, cy0 + ch - r);
        ctx.quadraticCurveTo(cx0 + cw, cy0 + ch, cx0 + cw - r, cy0 + ch);
        ctx.lineTo(cx0 + r, cy0 + ch);
        ctx.quadraticCurveTo(cx0, cy0 + ch, cx0, cy0 + ch - r);
        ctx.lineTo(cx0, cy0 + r);
        ctx.quadraticCurveTo(cx0, cy0, cx0 + r, cy0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Header line inside caption bubble: speaker · organ · mute/live status
        ctx.font = 'bold 7px "JetBrains Mono", monospace';
        ctx.fillStyle = isMuted ? '#fbbf24' : voiceColor;
        const modeTag = isMuted ? 'MUTED · SYNC CAPTION' : isSpeaking ? `LIVE · ${activeViseme}` : 'CAPTION READY';
        ctx.fillText(`${speakerBadge} · ${modeTag}`, cx0 + 6, cy0 + 8);

        if (isSpeaking && speech) {
          const phText = `${activePhoneme} ${speech.f1Hz}/${speech.f2Hz}Hz`;
          const phW = ctx.measureText(phText).width;
          if (cw > phW + 100) {
            ctx.fillStyle = '#94a3b8';
            ctx.fillText(phText, cx0 + cw - phW - 6, cy0 + 8);
          }
        }

        // Karaoke word-window caption (keep active word centered inside the bubble)
        ctx.font = '8.5px "JetBrains Mono", monospace';
        const maxLineW = Math.max(40, cw - 12);
        const startIdx = activeWordIdx >= 0 ? Math.max(0, activeWordIdx - 4) : 0;
        const visibleWords = captionWords.slice(startIdx, startIdx + 14);
        let lx = cx0 + 6;
        let ly = cy0 + 20;
        const lineStep = 10;
        const maxLines = Math.max(1, Math.floor((ch - 18) / lineStep));
        let lineNum = 0;

        for (let i = 0; i < visibleWords.length; i++) {
          const globalIdx = startIdx + i;
          const word = visibleWords[i];
          const wPx = ctx.measureText(`${word} `).width;
          if (lx + wPx > cx0 + 6 + maxLineW && lx > cx0 + 6) {
            lineNum += 1;
            if (lineNum >= maxLines) break;
            lx = cx0 + 6;
            ly += lineStep;
          }
          const isCurrent = globalIdx === activeWordIdx;
          if (isCurrent) {
            ctx.fillStyle = isMuted ? 'rgba(251, 191, 36, 0.28)' : 'rgba(34, 211, 238, 0.26)';
            ctx.fillRect(lx - 1, ly - 5, Math.min(wPx, maxLineW), 10);
            ctx.fillStyle = '#ffffff';
          } else if (activeWordIdx >= 0 && globalIdx < activeWordIdx) {
            ctx.fillStyle = '#cbd5e1';
          } else {
            ctx.fillStyle = isSpeaking ? '#94a3b8' : '#e2e8f0';
          }
          ctx.fillText(word, lx, ly);
          lx += wPx;
        }

        // Thin sync progress bar along bottom edge of caption bubble
        if (isSpeaking && speech) {
          const barW = Math.max(0, Math.round((cw - 8) * speech.progress01));
          ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
          ctx.fillRect(cx0 + 4, cy0 + ch - 3, cw - 8, 2);
          ctx.fillStyle = isMuted ? '#fbbf24' : voiceColor;
          ctx.fillRect(cx0 + 4, cy0 + ch - 3, barW, 2);
        }
        ctx.restore();
      };

      const captionH = Math.max(34, Math.min(44, Math.floor(bh * 0.22)));
      const waveH = Math.max(32, Math.min(54, Math.floor(bh * 0.22)));

      if (!ncpEnabled) {
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
        ctx.strokeRect(bx + 4.5, by + 4.5, bw - 9, bh - 9);
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('BE <> · NCP Graphics OFF', bx + 10, by + 18);
        ctx.font = '8px "JetBrains Mono", monospace';
        ctx.fillStyle = voiceColor;
        ctx.fillText(`voice=${voice.state}  viseme=${activeViseme}  lip=${Math.round(voice.lipOpen01 * 100)}%`, bx + 10, by + 32);
        ctx.fillStyle = '#64748b';
        ctx.fillText(`w=${hwa.io.beSliceW.toFixed(2)}  yaw=${hwa.io.beYaw.toFixed(2)}  mute=${isMuted ? 'ON' : 'OFF'}`, bx + 10, by + 46);
        ctx.fillText('core 4D/BAN3 + caption sync live (g: resume)', bx + 10, by + 60);
        // Live caption bubble stays active even when 2.5D+t NCP graphics are OFF!
        drawCaptionBubble(bx + 6, by + bh - captionH - 8, bw - 12, captionH);
        break;
      }

      const faceH = Math.max(44, bh - waveH - captionH - 18);
      const faceW = bw - 4;

      // 1) Triad Replicant Face software raymarch with live phoneme/viseme face morphism
      const rayBuf = ensureBeRayBuffer();
      if (rayBuf) {
        const yaw = hwa.io.beYaw + Math.sin(tick * 0.025) * 0.08;
        const dualityPhase01 = (Math.sin(tick * 0.06) + 1) * 0.5;
        evaluateTriadFaceRayBuffer(rayBuf.img.data, BE_RAY_W, BE_RAY_H, {
          lipOpen01: voice.lipOpen01,
          dualityPhase01,
          phase: tick * 0.07,
          yaw,
          sliceW: hwa.io.beSliceW + voice.wSliceOffset * 0.35,
          think01: voice.thinkCoherence01,
          voiceState: voice.state,
          morph: speech?.morph,
        });
        rayBuf.ctx.putImageData(rayBuf.img, 0, 0);
        const prevSmooth = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(rayBuf.canvas, bx + 2, by + 2, faceW, faceH);
        ctx.imageSmoothingEnabled = prevSmooth;
      } else {
        ctx.fillStyle = '#08101c';
        ctx.fillRect(bx + 2, by + 2, faceW, faceH);
      }

      // 2) Optional 4D → 2.5D+t volumetric tesseract overlay for Be <>
      if (hwa.io.beShowProjection) {
        const beDesc = buildVolumetric4dForBe(wave, tick, {
          yaw: hwa.io.beYaw,
          sliceW: hwa.io.beSliceW,
        });
        const tessScale = Math.max(13, Math.min(26, Math.floor(Math.min(faceW, faceH) * 0.2)));
        drawVolumetric4dTesseract25d(
          ctx,
          beDesc,
          bx + faceW - tessScale - 10,
          by + tessScale + 8,
          tessScale,
          voiceColor
        );
      }

      // Top-left voice state + mute badge
      ctx.fillStyle = 'rgba(5, 8, 16, 0.80)';
      ctx.fillRect(bx + 5, by + 5, Math.min(faceW - 10, 152), 14);
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.fillStyle = isMuted ? '#fbbf24' : voiceColor;
      ctx.fillText(
        `BE<> · ${voice.state.toUpperCase()}${isMuted ? ' · MUTE' : isSpeaking ? ` · ${activeViseme}` : ''}`,
        bx + 8,
        by + 12.5
      );

      // 3) Live Caption Bubble (sync-interactive even when speakers are muted)
      const capY = by + faceH + 3;
      drawCaptionBubble(bx + 3, capY, faceW - 2, captionH);

      // 4) Standing-Wave Converse vocalization / thinking strip
      const wy = capY + captionH + 3;
      ctx.fillStyle = 'rgba(8, 13, 24, 0.96)';
      ctx.fillRect(bx + 2, wy, faceW, waveH);
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.65)';
      ctx.lineWidth = 0.75;
      ctx.strokeRect(bx + 2.5, wy + 0.5, faceW - 1, waveH - 1);

      const midY = wy + waveH * 0.42;
      const amp = Math.max(5, waveH * 0.34);

      const plotWave = (arr: Int32Array | undefined, color: string, lw: number, phaseMul: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let i = 0; i < 64; i++) {
          const t = i / 63;
          const px = bx + 4 + t * (faceW - 8);
          const v = arr
            ? Math.max(-1, Math.min(1, arr[i] / HWA_BAN3_Q16))
            : Math.sin(t * Math.PI * 4 + tick * 0.09 * phaseMul) * (0.2 + voice.lipOpen01 * 0.45);
          const py = midY - v * amp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };

      plotWave(wave?.forwardWave, 'rgba(34, 211, 238, 0.78)', 1, 1);
      plotWave(wave?.backwardWave, 'rgba(52, 211, 153, 0.75)', 1, -1.1);
      plotWave(wave?.modelPureWave, 'rgba(251, 191, 36, 0.95)', 1.25, 0.7);

      // 8 Standing-Wave harmonic vocalization bars
      const barAreaY = wy + waveH - 11;
      const barGap = 2;
      const barW = Math.max(4, Math.floor((faceW - 10 - barGap * 7) / 8));
      for (let i = 0; i < 8; i++) {
        const energy = isSpeaking ? Math.max(voice.freqBands8[i] ?? 0.1, (speech!.morph.earPulse01 * (0.55 + 0.45 * Math.sin(tick * 0.4 + i)))) : (voice.freqBands8[i] ?? 0.1);
        const barH = Math.max(2, Math.round(Math.min(1, energy) * 9));
        ctx.fillStyle = isMuted ? '#fbbf24' : voiceColor;
        ctx.globalAlpha = 0.45 + Math.min(1, energy) * 0.5;
        ctx.fillRect(bx + 5 + i * (barW + barGap), barAreaY + (9 - barH), barW, barH);
      }
      ctx.globalAlpha = 1;

      // Footer metrics inside Be <> body
      ctx.font = '7.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(
        `ebbe_voice 0x9E3F · ${isMuted ? 'MUTED' : 'LIVE'} · w=${(hwa.io.beSliceW + voice.wSliceOffset * 0.35).toFixed(2)} · lip=${Math.round(voice.lipOpen01 * 100)}%`,
        bx + 4,
        by + bh - 5
      );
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

  // Footer seal bar + bi-directional I/O counter
  ctx.fillStyle = 'rgba(10, 15, 26, 0.96)';
  ctx.fillRect(x + 1, y + h - 14, w - 2, 13);
  ctx.font = '8px "JetBrains Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  const stageTag = hwa.algebra.verified ? '0x1F' : `0x${hwa.algebra.stageMask.toString(16).toUpperCase()}`;
  const nilTag = hwa.algebra.resolvesToNil ? 'as ()' : 'OPEN';
  const d3Tag = `D3 ${hwa.depth3.structure.kind}·${hwa.depth3.fsm.currentState}`;
  const ioTag = hwa.io.inbox.length > 0 ? ` · IO ${hwa.io.inbox.length}/${hwa.io.outbox.length}` : '';
  ctx.fillText(
    `${d3Tag} · ${stageTag} ${nilTag} · t=${hwa.tickCount}${ioTag}`,
    x + 5,
    y + h - 7
  );

  // Bottom-right corner resize grip
  if (rects.resizeBr) {
    ctx.strokeStyle = isActive ? hwa.accentHex : 'rgba(100, 116, 139, 0.75)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      const off = k * 3;
      ctx.beginPath();
      ctx.moveTo(x + w - 2 - off, y + h - 2);
      ctx.lineTo(x + w - 2, y + h - 2 - off);
      ctx.stroke();
    }
  }

  ctx.restore();
}

interface RecursiveAddAcc {
  count: number;
  energySumQ16: number;
  weightSumQ8: number;
  tickSum: number;
  factumSum64: bigint;
  datumSum64: bigint;
  ringCons64: bigint;
  trace: HwaRecursionStep[];
}

function evalHwaListRecursive(list: readonly HwaInstance[], depth = 0): RecursiveAddAcc {
  // Base case: () empty list returns additive identity
  if (depth >= list.length) {
    return {
      count: 0,
      energySumQ16: 0,
      weightSumQ8: 0,
      tickSum: 0,
      factumSum64: 0n,
      datumSum64: 0n,
      ringCons64: 0n,
      trace: [],
    };
  }

  const head = list[depth];
  const tailAns = evalHwaListRecursive(list, depth + 1);
  const headWeightSum = head.algebra.factum.weightSumQ8;

  const count = 1 + tailAns.count;
  const energySumQ16 = head.energyQ16 + tailAns.energySumQ16;
  const weightSumQ8 = headWeightSum + tailAns.weightSumQ8;
  const tickSum = head.tickCount + tailAns.tickSum;
  const factumSum64 = addWrap64(head.algebra.asmPole64, tailAns.factumSum64);
  const datumSum64 = addWrap64(head.algebra.lispTail64, tailAns.datumSum64);
  const ringCons64 = cons64(head.algebra.binding64, tailAns.ringCons64, TAG_HWA_RING);

  const headLabel = head.slot === 0 ? 'H1' : `S${head.slot}`;
  const tailLabel = tailAns.count === 0 ? '()' : `(+ … ${tailAns.count})`;

  const step: HwaRecursionStep = {
    depth,
    id: head.id,
    slot: head.slot,
    symbolName: head.symbolName,
    expr: `(+ ${headLabel} ${tailLabel})`,
    termEnergyQ16: head.energyQ16,
    partialEnergySumQ16: energySumQ16,
    clampedPartialQ16: clampBan3Q16(energySumQ16),
    termWeightSumQ8: headWeightSum,
    partialWeightSumQ8: weightSumQ8,
    termTick: head.tickCount,
    partialTickSum: tickSum,
    factumHex64: formatHex64(head.algebra.asmPole64),
    datumHex64: formatHex64(head.algebra.lispTail64),
    stepConsHex64: formatHex64(ringCons64),
  };

  return {
    count,
    energySumQ16,
    weightSumQ8,
    tickSum,
    factumSum64,
    datumSum64,
    ringCons64,
    trace: [...tailAns.trace, step],
  };
}

function parseHwaQueryPredicate(rawQuery: string): string {
  const cleaned = rawQuery.trim();
  const angleMatch = cleaned.match(/<([^>]*)>/);
  if (angleMatch) {
    return angleMatch[1].trim();
  }
  const stripped = cleaned.replace(/^(\/query\s+|query\s+)?hwa\s*/i, '').trim();
  return stripped;
}

/**
 * Evaluates query `HWA <>` (with optional predicate inside `<>`) using pure
 * recursive addition over the ordered cons list `(. HWA HWA[])` terminating at `()`.
 */
export function queryHwaAnswerSet(
  state: Fb0HwaForgeState,
  rawQuery = 'HWA <>'
): HwaQueryAnswerSet {
  const query = rawQuery.trim() || 'HWA <>';
  const predicate = parseHwaQueryPredicate(query);
  const predLower = predicate.toLowerCase();

  const ordered = [...state.hwas].sort((a, b) => a.slot - b.slot);
  const matched = ordered.filter((hwa) => {
    if (!predLower || predLower === '*') return true;
    const slotMatch = predLower.match(/^slot\s*:\s*(\d+)$/);
    if (slotMatch) return hwa.slot === Number(slotMatch[1]);
    if (predLower === 'factum') return (hwa.algebra.stageMask & STAGE_ASM_LISP) !== 0;
    if (predLower === 'datum') return (hwa.algebra.stageMask & STAGE_LISP_NIL) !== 0;
    if (predLower === 'verified' || predLower === 'ring') return hwa.algebra.verified;
    return (
      hwa.symbolName.toLowerCase().includes(predLower) ||
      hwa.archetype.toLowerCase().includes(predLower) ||
      hwa.title.toLowerCase().includes(predLower) ||
      hwa.prompt.toLowerCase().includes(predLower)
    );
  });

  const rec = evalHwaListRecursive(matched, 0);

  // Independent iterative cross-check proving recursive addition identity
  let iterEnergy = 0;
  let iterWeight = 0;
  let iterTick = 0;
  let iterFactum = 0n;
  let iterDatum = 0n;
  for (const h of matched) {
    iterEnergy += h.energyQ16;
    iterWeight += h.algebra.factum.weightSumQ8;
    iterTick += h.tickCount;
    iterFactum = addWrap64(iterFactum, h.algebra.asmPole64);
    iterDatum = addWrap64(iterDatum, h.algebra.lispTail64);
  }

  const recursiveAddIdentity =
    rec.count === matched.length &&
    rec.energySumQ16 === iterEnergy &&
    rec.weightSumQ8 === iterWeight &&
    rec.tickSum === iterTick &&
    rec.factumSum64 === iterFactum &&
    rec.datumSum64 === iterDatum;

  const ringEq = matched.every(
    (h) => (h.algebra.stageMask & STAGE_HWA_RING) !== 0 && h.algebra.ringPair64 !== 0n
  );
  const asmLispEq = matched.every(
    (h) => (h.algebra.stageMask & STAGE_ASM_LISP) !== 0 && h.algebra.factumDatum64 !== 0n
  );
  const factumDatumAs = matched.every(
    (h) => (h.algebra.stageMask & STAGE_FACTUM_DATUM) !== 0 && h.algebra.verified
  );
  const resolvesToNil = matched.every(
    (h) => h.algebra.resolvesToNil && h.algebra.nilAtom64 === HWA_NIL_64
  );

  const clampedEnergyQ16 = clampBan3Q16(rec.energySumQ16);
  const answerDigest64 = cons64(rec.factumSum64, rec.datumSum64, TAG_HWA_DUAL);
  const normalizedExpr = `HWA <${predicate}> := (+ (. ASM (. LISP ())) HWA[]) as ()`;

  const entries: HwaQueryEntry[] = matched.map((h) => ({
    id: h.id,
    slot: h.slot,
    symbolName: h.symbolName,
    archetype: h.archetype,
    factumHex64: formatHex64(h.algebra.asmPole64),
    datumHex64: formatHex64(h.algebra.lispTail64),
    ringPairHex64: formatHex64(h.algebra.ringPair64),
    bindingHex64: formatHex64(h.algebra.binding64),
    energyQ16: h.energyQ16,
    weightSumQ8: h.algebra.factum.weightSumQ8,
    tickCount: h.tickCount,
    stageMask: h.algebra.stageMask,
    verified: h.algebra.verified,
  }));

  const sExprList = matched.length === 0
    ? '()'
    : `(${matched.map((h) => `(cons ${h.symbolName} (resolves-as () ${formatHex64(h.algebra.asmPole64)} ${formatHex64(h.algebra.lispTail64)}))`).join(' ')})`;
  const sExpr = `(query-hwa '<${predicate}> (answer-set (count ${rec.count}) (resolves-as ()) (energy-sum-q16 ${rec.energySumQ16}) (ban3-clamped ${clampedEnergyQ16}) (weight-sum-q8 ${rec.weightSumQ8}) (tick-sum ${rec.tickSum}) (factum-sum ${formatHex64(rec.factumSum64)}) (datum-sum ${formatHex64(rec.datumSum64)}) (ring-cons ${formatHex64(rec.ringCons64)}) (digest ${formatHex64(answerDigest64)}) (terms ${sExprList})))`;

  return {
    query,
    predicate,
    normalizedExpr,
    matchedIds: matched.map((h) => h.id),
    entries,
    baseCaseReached: true,
    reduction: {
      count: rec.count,
      energySumQ16: rec.energySumQ16,
      clampedEnergyQ16,
      weightSumQ8: rec.weightSumQ8,
      tickSum: rec.tickSum,
      factumSum64: rec.factumSum64,
      factumSumHex64: formatHex64(rec.factumSum64),
      datumSum64: rec.datumSum64,
      datumSumHex64: formatHex64(rec.datumSum64),
      ringCons64: rec.ringCons64,
      ringConsHex64: formatHex64(rec.ringCons64),
      answerDigest64,
      answerDigestHex64: formatHex64(answerDigest64),
    },
    equationChecks: {
      ringEq,
      asmLispEq,
      factumDatumAs,
      resolvesToNil,
      recursiveAddIdentity,
      allVerified: ringEq && asmLispEq && factumDatumAs && resolvesToNil && recursiveAddIdentity,
    },
    trace: rec.trace,
    sExpr,
  };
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
      h.sourceTs.includes('0x00007000') &&
      h.sourceAsm.includes('FACTUM_ASM64') &&
      h.sourceLisp.includes('hwa-add-rec')
  );

  const ringEqOk = state.hwas.every(
    (h) => (h.algebra.stageMask & STAGE_HWA_RING) !== 0 && h.algebra.ringPair64 !== 0n
  );
  const dualEqOk = state.hwas.every(
    (h) => h.algebra.verified && h.algebra.stageMask === STAGE_HWA_ALL
  );
  const answer = queryHwaAnswerSet(state, 'HWA <>');
  const queryOk = answer.baseCaseReached && answer.equationChecks.recursiveAddIdentity;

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
      name: 'codegen_5_targets',
      passed: codegenOk,
      detail: 'C++ / HPP / TS / ASM / LISP emitters verified',
    },
    {
      name: 'hwa_ring_eq',
      passed: ringEqOk,
      detail: ringEqOk ? 'HWA := (. HWA HWA[]) closed' : 'Ring digest missing',
    },
    {
      name: 'hwa_asm_lisp_factum_datum',
      passed: dualEqOk,
      detail: dualEqOk ? '(. ASM (. LISP ())) as (. factum datum) stage 0x1F' : 'Stage mask incomplete',
    },
    {
      name: 'hwa_query_recursive_add',
      passed: queryOk,
      detail: queryOk
        ? `query HWA <> = ${answer.reduction.energySumQ16} Q16 (n=${answer.reduction.count}, base=())`
        : 'Recursive addition mismatch',
    },
    {
      name: 'hwa_io_mailbox',
      passed: state.hwas.every(
        (h) => Array.isArray(h.io?.inbox) && Array.isArray(h.io?.outbox) && h.sourceCpp.includes('_on_io_event')
      ),
      detail: 'Bi-directional toolkit I/O mailboxes bound',
    },
    {
      name: 'hwa_min_depth_3',
      passed: state.hwas.every((h) => validateHwaDepth3(h.depth3).valid),
      detail: state.hwas.every((h) => validateHwaDepth3(h.depth3).valid)
        ? 'All HWAs satisfy strict min_depth = 3 (L1 Structure · L2 FSM · L3 Q<T>)'
        : 'min_depth = 3 validation failed',
    },
    {
      name: 'hwa_human_language',
      passed: state.hwas.every(
        (h) => !h.humanLanguage || (h.humanLanguage.qualia.length > 0 && h.humanLanguage.logicalPredicates.length > 0)
      ),
      detail: 'Human Language (logical && qualia := definable) verified',
    },
    {
      name: 'hwa_resolves_to_nil',
      passed: resolveHwaStackRecursive(state).allResolvedToNil,
      detail: resolveHwaStackRecursive(state).allResolvedToNil
        ? 'All HWAs resolve (. ASM (. LISP ())) => ()'
        : 'Nil resolution check failed',
    },
    {
      name: 'hwa_additive_stack',
      passed: state.hwas.every(
        (h) => h.additiveStack && h.additiveStack.stackSize === state.hwas.length && h.additiveStack.resolvesToNil
      ),
      detail: state.hwas.length > 0
        ? `HWA := (. HWA HWA[]) stack depth=${state.hwas.length} closed`
        : 'Empty stack () valid',
    },
    {
      name: 'hwa_io_wire_digest',
      passed: state.hwas.every((h) => h.algebra.ioWireDigest64 !== 0n),
      detail: 'External I/O ↔ internal FSM/Q<T>/algebra wire digest live',
    },
    {
      name: 'hwa_volumetric_4d',
      passed: state.hwas.every((h) => {
        const d =
          h.archetype === 'be_entity'
            ? buildVolumetric4dForBe(undefined, 0, { yaw: h.io.beYaw, sliceW: h.io.beSliceW })
            : buildVolumetric4dForHwa({
                symbolName: h.symbolName,
                slot: h.slot,
                additiveDepth: h.additiveStack?.depth ?? h.slot,
                stackSize: state.hwas.length || 1,
                energyQ16: h.energyQ16,
                tickCount: h.tickCount,
                tick: 0,
              });
        return d.criticalPath === false && d.ban3Bounded === true && d.projectionMode === '2.5d+t';
      }),
      detail: 'All HWAs & Be <> expose 4D → 2.5D+t non-critical-path descriptors',
    },
  ];

  return {
    allPassed: checks.every((c) => c.passed),
    checks,
  };
}
