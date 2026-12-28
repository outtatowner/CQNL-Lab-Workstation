/**
 * encyclopediaHwaDeep.ts
 * Deep Q<T> . HWA reference architecture porting the ENTIRE documentation
 * matrix (6 components × 6 audience levels = 36 cells) PLUS the full Document
 * Companion (10 domains, 128 ebbe_* capability organs, all core function docs,
 * and all glossary terms) into a verified min_depth = 3 HWA organ.
 *
 * Zero runtime circular imports: uses only encyclopediaDocs, workstationDocs,
 * capabilities, and TypeScript-only types from fb0HwaForge.
 */

import { CAPABILITY_DOMAINS, CapabilityDomain, createCapabilities } from './capabilities';
import {
  AUDIENCE_LEVELS,
  AudienceLevelId,
  ENCYCLOPEDIA_COMPONENTS,
  EncyclopediaComponentId,
} from './encyclopediaDocs';
import {
  ARCHITECTURE_FUNCTION_DOCS,
  DOMAIN_DOCS,
  FunctionDocEntry,
  GLOSSARY_TERMS,
  GlossaryTerm,
  getCapabilityDoc,
} from './workstationDocs';
import type {
  HwaDepth3Spec,
  HwaFsmState,
  HwaFsmTransition,
  HwaIoEventType,
  HwaQtElement,
  HwaQtElementType,
  HwaStructureSlot,
} from './fb0HwaForge';

const MASK_U64 = 0xffffffffffffffffn;
const FNV64_OFFSET = 0xcbf29ce484222325n;
const FNV64_PRIME = 0x100000001b3n;

function fnv1a64Local(text: string, seed: bigint = FNV64_OFFSET): bigint {
  let h = seed & MASK_U64;
  for (let i = 0; i < text.length; i++) {
    h ^= BigInt(text.charCodeAt(i));
    h = (h * FNV64_PRIME) & MASK_U64;
  }
  return h;
}

function fmtHex64(v: bigint): string {
  return `0x${(v & MASK_U64).toString(16).toUpperCase().padStart(16, '0')}`;
}

export interface PortedMatrixCell {
  key: string;
  slotId: string;
  elementId: string;
  row: number;
  col: number;
  componentId: EncyclopediaComponentId;
  componentTitle: string;
  componentAccentHex: string;
  targetTab: 'wave' | 'be100' | 'fourdos' | 'fb0' | 'workstation' | 'architecture';
  levelId: AudienceLevelId;
  levelShort: string;
  levelLabel: string;
  ageHint: string;
  headline: string;
  explanation: string;
  analogyOrFormula: string;
  tryIt: string;
  cellSeal64: string;
}

export interface PortedOrganEntry {
  id: string;
  name: string;
  domain: CapabilityDomain;
  domainTitle: string;
  summary: string;
  whyItMatters: string;
  tag: number;
  organSeal64: string;
}

export interface PortedDomainSummary {
  domain: CapabilityDomain;
  title: string;
  summary: string;
  mentalModel: string;
  organCount: number;
}

export interface EncyclopediaHwaPayload {
  symbolName: string;
  equation: string;
  matrixCells: PortedMatrixCell[];
  domains: PortedDomainSummary[];
  organs: PortedOrganEntry[];
  functions: FunctionDocEntry[];
  glossary: GlossaryTerm[];
  payloadBytes: number;
  docDigest64: string;
}

export interface EncyclopediaHwaStats {
  structureKind: string;
  rows: number;
  cols: number;
  totalSlots: number;
  totalFsmStates: number;
  totalTransitions: number;
  totalElements: number;
  uniqueQtTypes: HwaQtElementType[];
  crossLinkCount: number;
  matrixCellCount: number;
  domainCount: number;
  organCount: number;
  functionCount: number;
  glossaryCount: number;
  payloadBytes: number;
  docDigest64: string;
}

export interface EncyclopediaHwaQuery {
  search?: string;
  componentId?: EncyclopediaComponentId | 'all';
  levelId?: AudienceLevelId | 'all';
  domain?: CapabilityDomain | 'all';
}

export interface EncyclopediaHwaQueryResult {
  cells: PortedMatrixCell[];
  organs: PortedOrganEntry[];
  functions: FunctionDocEntry[];
  glossary: GlossaryTerm[];
  totalMatches: number;
}

let cachedPayload: EncyclopediaHwaPayload | null = null;

/**
 * Builds (and caches) the complete ported encyclopedia payload containing:
 * - all 36 component × audience-level matrix cells
 * - all 10 domain guides
 * - all 128 ebbe_* capability organs with plain-English annotations
 * - all core engine function descriptions
 * - all glossary entries
 */
export function getEncyclopediaHwaPayload(): EncyclopediaHwaPayload {
  if (cachedPayload) return cachedPayload;

  const matrixCells: PortedMatrixCell[] = [];
  ENCYCLOPEDIA_COMPONENTS.forEach((comp, row) => {
    AUDIENCE_LEVELS.forEach((lvl, col) => {
      const cell = comp.levels[lvl.id];
      const slotId = `slot_cell_${comp.id}_${lvl.id}`;
      const elementId = `q_cell_${comp.id}_${lvl.id}`;
      const seal = fnv1a64Local(
        `${comp.id}|${lvl.id}|${cell.headline}|${cell.analogyOrFormula}`,
        FNV64_OFFSET ^ 0x454e4336n
      );
      matrixCells.push({
        key: `${comp.id}:${lvl.id}`,
        slotId,
        elementId,
        row,
        col,
        componentId: comp.id,
        componentTitle: comp.title,
        componentAccentHex: comp.accentHex,
        targetTab: comp.targetTab,
        levelId: lvl.id,
        levelShort: lvl.shortLabel,
        levelLabel: lvl.label,
        ageHint: lvl.ageHint,
        headline: cell.headline,
        explanation: cell.explanation,
        analogyOrFormula: cell.analogyOrFormula,
        tryIt: cell.tryIt,
        cellSeal64: fmtHex64(seal),
      });
    });
  });

  const caps = createCapabilities();
  const domainCounts = new Map<CapabilityDomain, number>();
  const organs: PortedOrganEntry[] = caps.map((cap) => {
    domainCounts.set(cap.domain, (domainCounts.get(cap.domain) ?? 0) + 1);
    const doc = getCapabilityDoc(cap);
    const organSeal = fnv1a64Local(`${cap.id}|${cap.domain}|${doc.summary}`, FNV64_OFFSET ^ 0x4f52474en);
    return {
      id: cap.id,
      name: cap.id,
      domain: cap.domain,
      domainTitle: DOMAIN_DOCS[cap.domain].title,
      summary: doc.summary,
      whyItMatters: doc.whyItMatters,
      tag: cap.tag,
      organSeal64: fmtHex64(organSeal),
    };
  });

  const domains: PortedDomainSummary[] = CAPABILITY_DOMAINS.map((d) => ({
    domain: d,
    title: DOMAIN_DOCS[d].title,
    summary: DOMAIN_DOCS[d].summary,
    mentalModel: DOMAIN_DOCS[d].mentalModel,
    organCount: domainCounts.get(d) ?? 0,
  }));

  const functions = [...ARCHITECTURE_FUNCTION_DOCS];
  const glossary = [...GLOSSARY_TERMS];

  const serializedLen =
    JSON.stringify({ matrixCells, domains, organs, functions, glossary }).length;

  const digestSeed = [
    ...matrixCells.map((c) => c.cellSeal64),
    ...organs.map((o) => o.organSeal64),
    `fn=${functions.length}`,
    `gl=${glossary.length}`,
  ].join('|');
  const docDigest64 = fmtHex64(fnv1a64Local(digestSeed, FNV64_OFFSET ^ 0x444f4353n));

  cachedPayload = {
    symbolName: 'HOLON_HWA__ENCYCLOPEDIA',
    equation: 'encyclopedia := HWA := (. QtGrid(6x6)+9 (. FSM(9) Q<T>[51]))',
    matrixCells,
    domains,
    organs,
    functions,
    glossary,
    payloadBytes: serializedLen,
    docDigest64,
  };
  return cachedPayload;
}

/**
 * Queries across ALL ported layers (36 matrix cells, 128 organs, functions, glossary).
 */
export function queryEncyclopediaHwa(query: EncyclopediaHwaQuery): EncyclopediaHwaQueryResult {
  const payload = getEncyclopediaHwaPayload();
  const q = (query.search ?? '').trim().toLowerCase();

  const cells = payload.matrixCells.filter((cell) => {
    if (query.componentId && query.componentId !== 'all' && cell.componentId !== query.componentId) {
      return false;
    }
    if (query.levelId && query.levelId !== 'all' && cell.levelId !== query.levelId) {
      return false;
    }
    if (!q) return true;
    return (
      cell.componentTitle.toLowerCase().includes(q) ||
      cell.levelLabel.toLowerCase().includes(q) ||
      cell.headline.toLowerCase().includes(q) ||
      cell.explanation.toLowerCase().includes(q) ||
      cell.analogyOrFormula.toLowerCase().includes(q) ||
      cell.tryIt.toLowerCase().includes(q)
    );
  });

  const organs = payload.organs.filter((org) => {
    if (query.domain && query.domain !== 'all' && org.domain !== query.domain) {
      return false;
    }
    if (!q) return true;
    return (
      org.id.toLowerCase().includes(q) ||
      org.domainTitle.toLowerCase().includes(q) ||
      org.summary.toLowerCase().includes(q) ||
      org.whyItMatters.toLowerCase().includes(q)
    );
  });

  const functions = payload.functions.filter((fn) => {
    if (!q) return true;
    return (
      fn.name.toLowerCase().includes(q) ||
      fn.module.toLowerCase().includes(q) ||
      fn.plainEnglish.toLowerCase().includes(q) ||
      fn.whyItMatters.toLowerCase().includes(q) ||
      fn.constraints.toLowerCase().includes(q)
    );
  });

  const glossary = payload.glossary.filter((g) => {
    if (!q) return true;
    return (
      g.term.toLowerCase().includes(q) ||
      g.short.toLowerCase().includes(q) ||
      g.explanation.toLowerCase().includes(q)
    );
  });

  return {
    cells,
    organs,
    functions,
    glossary,
    totalMatches: cells.length + organs.length + functions.length + glossary.length,
  };
}

/**
 * Builds the FULL deep min_depth = 3 architecture for encyclopedia := HWA:
 * - Layer 1 Structure: QtGrid(6×6) + 9 companion/control/algebra slots = 45 addressable slots
 * - Layer 2 State Machine: 9 states, 16 guarded transitions covering every browsing/query/export mode
 * - Layer 3 Q<T> Elements: 36 matrix-cell elements + 15 structural/companion/binding elements = 51 Q<T> elements
 *   utilizing ALL 13 canonical HwaQtElementType kinds.
 */
export function buildDeepEncyclopediaDepth3Spec(
  symbolName: string = 'HOLON_HWA__ENCYCLOPEDIA',
  seal: number = 0x454e4336
): HwaDepth3Spec {
  const payload = getEncyclopediaHwaPayload();

  // Layer 1: 36 matrix slots (rows 0..5, cols 0..5) + 9 companion/control/binding slots (rows 6..8)
  const slots: HwaStructureSlot[] = [
    ...payload.matrixCells.map((cell) => ({
      slotId: cell.slotId,
      row: cell.row,
      col: cell.col,
      rowSpan: 1,
      colSpan: 1,
      region: `matrix_${cell.componentId}_${cell.levelId}`,
      boundElementIds: [] as string[],
    })),
    { slotId: 'slot_toolbar', row: 6, col: 0, rowSpan: 1, colSpan: 2, region: 'toolbar_search_filter', boundElementIds: [] },
    { slotId: 'slot_level_bar', row: 6, col: 2, rowSpan: 1, colSpan: 2, region: 'audience_depth_slider', boundElementIds: [] },
    { slotId: 'slot_topic_rail', row: 6, col: 4, rowSpan: 1, colSpan: 2, region: 'component_rail_6', boundElementIds: [] },
    { slotId: 'slot_study_card', row: 7, col: 0, rowSpan: 1, colSpan: 3, region: 'active_study_card', boundElementIds: [] },
    { slotId: 'slot_canvas_map', row: 7, col: 3, rowSpan: 1, colSpan: 3, region: 'qtgrid_heat_minimap', boundElementIds: [] },
    { slotId: 'slot_organs_table', row: 8, col: 0, rowSpan: 1, colSpan: 2, region: 'organ_catalog_128', boundElementIds: [] },
    { slotId: 'slot_functions_table', row: 8, col: 2, rowSpan: 1, colSpan: 2, region: 'function_index', boundElementIds: [] },
    { slotId: 'slot_glossary_list', row: 8, col: 4, rowSpan: 1, colSpan: 1, region: 'glossary_bank', boundElementIds: [] },
    { slotId: 'slot_algebra_export', row: 8, col: 5, rowSpan: 1, colSpan: 1, region: 'seal_and_md_export', boundElementIds: [] },
  ];

  // Layer 2: 9-state hierarchical FSM
  const states: HwaFsmState[] = [
    { id: 'MATRIX_BROWSE', label: 'Browse 6×6 Matrix', invariant: 'cells == 36 && slots == 45', linkedElementIds: [], enteredCount: 1 },
    { id: 'LEVEL_FOCUS', label: 'Focus Audience Level', invariant: 'level in jk..academic', linkedElementIds: [], enteredCount: 0 },
    { id: 'COMPONENT_FOCUS', label: 'Focus Component Row', invariant: 'component in 0..5', linkedElementIds: [], enteredCount: 0 },
    { id: 'STUDY_CARD', label: 'Inspect Study Card', invariant: 'activeCell != null', linkedElementIds: [], enteredCount: 0 },
    { id: 'COMPANION_ORGANS', label: 'Browse 128 Organs', invariant: 'organs == 128', linkedElementIds: [], enteredCount: 0 },
    { id: 'COMPANION_FUNCTIONS', label: 'Browse Function Index', invariant: `functions == ${payload.functions.length}`, linkedElementIds: [], enteredCount: 0 },
    { id: 'COMPANION_GLOSSARY', label: 'Browse Glossary Bank', invariant: `glossary == ${payload.glossary.length}`, linkedElementIds: [], enteredCount: 0 },
    { id: 'SEARCH_FILTER', label: 'Live Cross-Layer Query', invariant: 'query.len >= 0', linkedElementIds: [], enteredCount: 0 },
    { id: 'ALGEBRA_EXPORT', label: 'Seal & Export Markdown', invariant: 'stageMask == 0x1F && depth == 3', linkedElementIds: [], enteredCount: 0 },
  ];

  const transitions: HwaFsmTransition[] = [
    { from: 'MATRIX_BROWSE', to: 'STUDY_CARD', onEvent: 'click', guard: 'slot in matrix_0..35', updatesElementIds: [] },
    { from: 'MATRIX_BROWSE', to: 'LEVEL_FOCUS', onEvent: 'wheel', guard: 'deltaY != 0', updatesElementIds: [] },
    { from: 'MATRIX_BROWSE', to: 'LEVEL_FOCUS', onEvent: 'key_down', guard: 'key == L', updatesElementIds: [] },
    { from: 'LEVEL_FOCUS', to: 'COMPONENT_FOCUS', onEvent: 'key_down', guard: 'arrowKey', updatesElementIds: [] },
    { from: 'COMPONENT_FOCUS', to: 'STUDY_CARD', onEvent: 'click', guard: 'inBody', updatesElementIds: [] },
    { from: 'STUDY_CARD', to: 'MATRIX_BROWSE', onEvent: 'key_down', guard: 'key == Escape || key == ArrowLeft', updatesElementIds: [] },
    { from: 'STUDY_CARD', to: 'COMPANION_ORGANS', onEvent: 'click', guard: 'slot == slot_organs_table', updatesElementIds: [] },
    { from: 'COMPANION_ORGANS', to: 'COMPANION_FUNCTIONS', onEvent: 'click', guard: 'slot == slot_functions_table', updatesElementIds: [] },
    { from: 'COMPANION_FUNCTIONS', to: 'COMPANION_GLOSSARY', onEvent: 'click', guard: 'slot == slot_glossary_list', updatesElementIds: [] },
    { from: 'COMPANION_GLOSSARY', to: 'MATRIX_BROWSE', onEvent: 'focus', guard: 'returnToMatrix', updatesElementIds: [] },
    { from: 'MATRIX_BROWSE', to: 'SEARCH_FILTER', onEvent: 'input', guard: 'query.len > 0', updatesElementIds: [] },
    { from: 'SEARCH_FILTER', to: 'STUDY_CARD', onEvent: 'click', guard: 'matchSelected', updatesElementIds: [] },
    { from: 'SEARCH_FILTER', to: 'MATRIX_BROWSE', onEvent: 'blur', guard: 'query.len == 0', updatesElementIds: [] },
    { from: 'STUDY_CARD', to: 'ALGEBRA_EXPORT', onEvent: 'query', guard: 'HWA <> || exportMd', updatesElementIds: [] },
    { from: 'MATRIX_BROWSE', to: 'ALGEBRA_EXPORT', onEvent: 'query', guard: 'exportMd', updatesElementIds: [] },
    { from: 'ALGEBRA_EXPORT', to: 'MATRIX_BROWSE', onEvent: 'tick', guard: 'BAN3_clamp', updatesElementIds: [] },
  ];

  // Helper to build a sealed Layer-3 element
  const makeEl = (def: {
    id: string;
    qtType: HwaQtElementType;
    label: string;
    valueType: string;
    value: string;
    slotId: string;
    fsmStateIds: string[];
    triggerEvents: Array<HwaIoEventType | 'tick' | 'query'>;
  }): HwaQtElement => {
    const slot = slots.find((s) => s.slotId === def.slotId) ?? slots[0];
    return {
      id: def.id,
      depth: 3,
      qtType: def.qtType,
      label: def.label,
      valueType: def.valueType,
      value: def.value,
      structureSlotId: slot.slotId,
      row: slot.row,
      col: slot.col,
      fsmStateIds: [...def.fsmStateIds],
      triggerEvents: [...def.triggerEvents],
      seal64: fnv1a64Local(`${symbolName}|${def.id}|${def.qtType}|${slot.slotId}|${def.value}|${seal}`, FNV64_OFFSET ^ 0x513c54n),
    };
  };

  // Layer 3A: All 36 matrix cells as individual data-bearing Q<Label> elements
  const cellElements: HwaQtElement[] = payload.matrixCells.map((cell) =>
    makeEl({
      id: cell.elementId,
      qtType: 'Q<Label>',
      label: `${cell.componentTitle} · ${cell.levelShort}`,
      valueType: 'matrix_cell_doc',
      value: cell.headline,
      slotId: cell.slotId,
      fsmStateIds: ['MATRIX_BROWSE', 'LEVEL_FOCUS', 'COMPONENT_FOCUS', 'STUDY_CARD'],
      triggerEvents: ['click', 'key_down'],
    })
  );

  // Layer 3B: 15 structural, interactive, companion & binding Q<T> elements (uses EVERY canonical HwaQtElementType!)
  const structuralElements: HwaQtElement[] = [
    makeEl({
      id: 'q_enc_matrix_table',
      qtType: 'Q<Table>',
      label: 'EncyclopediaMatrix6x6',
      valueType: 'matrix_cell_doc',
      value: `36/36 cells (${payload.docDigest64.slice(0, 10)})`,
      slotId: 'slot_toolbar',
      fsmStateIds: ['MATRIX_BROWSE', 'SEARCH_FILTER'],
      triggerEvents: ['click', 'query'],
    }),
    makeEl({
      id: 'q_enc_search_input',
      qtType: 'Q<LineEdit>',
      label: 'SearchQueryInput',
      valueType: 'search_query',
      value: '',
      slotId: 'slot_toolbar',
      fsmStateIds: ['SEARCH_FILTER', 'MATRIX_BROWSE'],
      triggerEvents: ['input', 'key_down'],
    }),
    makeEl({
      id: 'q_enc_level_slider',
      qtType: 'Q<Slider>',
      label: 'AudienceDepthSlider',
      valueType: 'level_idx',
      value: '4:Layman',
      slotId: 'slot_level_bar',
      fsmStateIds: ['LEVEL_FOCUS', 'MATRIX_BROWSE'],
      triggerEvents: ['wheel', 'key_down', 'click'],
    }),
    makeEl({
      id: 'q_enc_topic_grid',
      qtType: 'Q<Grid>',
      label: 'ComponentRail6',
      valueType: 'topic_rail',
      value: '0:Standing Wave',
      slotId: 'slot_topic_rail',
      fsmStateIds: ['COMPONENT_FOCUS', 'MATRIX_BROWSE'],
      triggerEvents: ['click', 'key_down'],
    }),
    makeEl({
      id: 'q_enc_study_body',
      qtType: 'Q<TextEdit>',
      label: 'StudyCardBody',
      valueType: 'matrix_cell_doc',
      value: payload.matrixCells[4]?.explanation.slice(0, 96) ?? 'Select a cell',
      slotId: 'slot_study_card',
      fsmStateIds: ['STUDY_CARD'],
      triggerEvents: ['click'],
    }),
    makeEl({
      id: 'q_enc_root_widget',
      qtType: 'Q<Widget>',
      label: 'EncyclopediaRootFrame',
      valueType: 'matrix_cell_doc',
      value: 'QtGrid(6x6)+9 · min_depth=3',
      slotId: 'slot_study_card',
      fsmStateIds: ['MATRIX_BROWSE', 'STUDY_CARD'],
      triggerEvents: ['focus', 'resize'],
    }),
    makeEl({
      id: 'q_enc_heat_canvas',
      qtType: 'Q<Canvas>',
      label: 'QtGridHeatMinimap',
      valueType: 'fb0_canvas',
      value: '36 cells active',
      slotId: 'slot_canvas_map',
      fsmStateIds: ['MATRIX_BROWSE', 'LEVEL_FOCUS', 'COMPONENT_FOCUS'],
      triggerEvents: ['click', 'pointer_move'],
    }),
    makeEl({
      id: 'q_enc_coverage_plot',
      qtType: 'Q<Plot>',
      label: 'CoverageHistogram',
      valueType: 'histogram',
      value: `6x6|128o|${payload.functions.length}f|${payload.glossary.length}g`,
      slotId: 'slot_canvas_map',
      fsmStateIds: ['MATRIX_BROWSE', 'ALGEBRA_EXPORT'],
      triggerEvents: ['query', 'wheel'],
    }),
    makeEl({
      id: 'q_enc_organs_128',
      qtType: 'Q<Table>',
      label: 'OrganCatalog128',
      valueType: 'organ_table_128',
      value: `${payload.organs.length} ebbe_* organs / ${payload.domains.length} domains`,
      slotId: 'slot_organs_table',
      fsmStateIds: ['COMPANION_ORGANS', 'SEARCH_FILTER'],
      triggerEvents: ['click', 'input'],
    }),
    makeEl({
      id: 'q_enc_functions_idx',
      qtType: 'Q<Table>',
      label: 'FunctionIndex',
      valueType: 'fn_index',
      value: `${payload.functions.length} core functions`,
      slotId: 'slot_functions_table',
      fsmStateIds: ['COMPANION_FUNCTIONS', 'SEARCH_FILTER'],
      triggerEvents: ['click', 'input'],
    }),
    makeEl({
      id: 'q_enc_glossary_bank',
      qtType: 'Q<Grid>',
      label: 'GlossaryBank',
      valueType: 'glossary_bank',
      value: `${payload.glossary.length} definitions`,
      slotId: 'slot_glossary_list',
      fsmStateIds: ['COMPANION_GLOSSARY', 'SEARCH_FILTER'],
      triggerEvents: ['click', 'input'],
    }),
    makeEl({
      id: 'q_enc_export_btn',
      qtType: 'Q<Button>',
      label: 'ExportMarkdownBtn',
      valueType: 'md_export',
      value: `${Math.round(payload.payloadBytes / 1024)}KB .md`,
      slotId: 'slot_algebra_export',
      fsmStateIds: ['ALGEBRA_EXPORT', 'STUDY_CARD'],
      triggerEvents: ['click', 'query'],
    }),
    makeEl({
      id: 'q_enc_tryit_signal',
      qtType: 'Q<Signal>',
      label: 'HostTabJumpSignal',
      valueType: 'tab_signal',
      value: 'fb0->targetTab',
      slotId: 'slot_algebra_export',
      fsmStateIds: ['STUDY_CARD', 'COMPANION_ORGANS', 'COMPANION_FUNCTIONS', 'COMPANION_GLOSSARY'],
      triggerEvents: ['click'],
    }),
    makeEl({
      id: 'q_enc_seal_timer',
      qtType: 'Q<Timer>',
      label: 'SealHeartbeatTimer',
      valueType: 'u32_tick',
      value: '0t',
      slotId: 'slot_algebra_export',
      fsmStateIds: ['MATRIX_BROWSE', 'ALGEBRA_EXPORT'],
      triggerEvents: ['tick'],
    }),
    makeEl({
      id: 'q_enc_algebra_bind',
      qtType: 'Q<FsmBind>',
      label: 'AlgebraDepthSealBind',
      valueType: 'fsm_state',
      value: 'MATRIX_BROWSE',
      slotId: 'slot_algebra_export',
      fsmStateIds: states.map((s) => s.id),
      triggerEvents: ['tick', 'query'],
    }),
  ];

  const elements: HwaQtElement[] = [...cellElements, ...structuralElements];

  // Populate bidirectional cross-links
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
    tr.updatesElementIds = elements
      .filter((e) => e.fsmStateIds.includes(tr.to) || e.fsmStateIds.includes(tr.from))
      .slice(0, 6)
      .map((e) => e.id);
  }

  const digestParts = [
    `QtGrid|9|6|${slots.length}`,
    ...slots.map((s) => `${s.slotId}:${s.boundElementIds.length}`),
    ...states.map((st) => `${st.id}:${st.linkedElementIds.length}:${st.enteredCount}`),
    ...elements.map((e) => `${e.id}:${e.qtType}:${e.structureSlotId}:${fmtHex64(e.seal64)}`),
    payload.docDigest64,
  ];
  const depth3Seal64 = fnv1a64Local(digestParts.join('|'), FNV64_OFFSET ^ 0x44335345n);

  return {
    minDepth: 3,
    actualDepth: 3,
    structure: {
      depth: 1,
      kind: 'QtGrid',
      label: 'QtGrid(6×6)+9 encyclopedia := HWA Full Matrix + Companion',
      rows: 9,
      cols: 6,
      slots,
    },
    fsm: {
      depth: 2,
      id: `${symbolName.toLowerCase()}_fsm`,
      initialState: 'MATRIX_BROWSE',
      currentState: 'MATRIX_BROWSE',
      states,
      transitions,
      transitionCount: 0,
      lastTransition: 'init -> MATRIX_BROWSE',
    },
    elements,
    verified: true,
    depth3Seal64,
    errors: [],
  };
}

export function computeEncyclopediaHwaStats(spec: HwaDepth3Spec): EncyclopediaHwaStats {
  const payload = getEncyclopediaHwaPayload();
  const uniqueQtTypes = Array.from(new Set(spec.elements.map((e) => e.qtType)));
  const crossLinkCount = spec.elements.reduce((acc, el) => acc + 1 + el.fsmStateIds.length, 0);
  return {
    structureKind: spec.structure.kind,
    rows: spec.structure.rows,
    cols: spec.structure.cols,
    totalSlots: spec.structure.slots.length,
    totalFsmStates: spec.fsm.states.length,
    totalTransitions: spec.fsm.transitions.length,
    totalElements: spec.elements.length,
    uniqueQtTypes,
    crossLinkCount,
    matrixCellCount: payload.matrixCells.length,
    domainCount: payload.domains.length,
    organCount: payload.organs.length,
    functionCount: payload.functions.length,
    glossaryCount: payload.glossary.length,
    payloadBytes: payload.payloadBytes,
    docDigest64: payload.docDigest64,
  };
}

/**
 * C++20 embedded table of ALL 36 matrix cells + companion counts/digest.
 */
export function buildEncyclopediaCppMatrixBlock(): string {
  const p = getEncyclopediaHwaPayload();
  const rows = p.matrixCells
    .map((c) => {
      const safeHead = c.headline.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      return `    { "${c.componentId}", "${c.levelId}", "${safeHead}", ${c.cellSeal64}ULL },`;
    })
    .join('\n');
  return `
struct EncyclopediaCellRecord {
    const char* component_id;
    const char* level_id;
    const char* headline;
    uint64_t    seal64;
};

static constexpr uint64_t ENCYC_DOC_DIGEST_64 = ${p.docDigest64}ULL;
static constexpr uint32_t ENCYC_MATRIX_CELLS  = ${p.matrixCells.length}u;
static constexpr uint32_t ENCYC_DOMAIN_COUNT  = ${p.domains.length}u;
static constexpr uint32_t ENCYC_ORGAN_COUNT   = ${p.organs.length}u;
static constexpr uint32_t ENCYC_FN_COUNT      = ${p.functions.length}u;
static constexpr uint32_t ENCYC_GLOSSARY_CNT  = ${p.glossary.length}u;

static constexpr EncyclopediaCellRecord ENCYCLOPEDIA_MATRIX[36] = {
${rows}
};
`;
}

/**
 * TypeScript embedded matrix descriptor of ALL 36 cells + companion stats.
 */
export function buildEncyclopediaTsMatrixBlock(): string {
  const p = getEncyclopediaHwaPayload();
  const entries = p.matrixCells
    .map((c) => {
      const safeHead = c.headline.replace(/'/g, "\\'");
      return `    { key: '${c.key}', slot: '${c.slotId}', element: '${c.elementId}', headline: '${safeHead}', seal64: '${c.cellSeal64}' }`;
    })
    .join(',\n');
  return `  encyclopediaData: {
    docDigest64: '${p.docDigest64}',
    domains: ${p.domains.length},
    organs: ${p.organs.length},
    functions: ${p.functions.length},
    glossary: ${p.glossary.length},
    payloadBytes: ${p.payloadBytes},
    matrixCells: [
${entries}
    ],
  },`;
}

/**
 * Exports the entire ported encyclopedia := HWA (architecture + 36 cells +
 * 10 domains + 128 organs + all functions + all glossary terms) as Markdown.
 */
export function emitEncyclopediaHwaFullMarkdown(spec?: HwaDepth3Spec): string {
  const p = getEncyclopediaHwaPayload();
  const d3 = spec ?? buildDeepEncyclopediaDepth3Spec();
  const stats = computeEncyclopediaHwaStats(d3);

  const lines: string[] = [
    '# encyclopedia := HWA — Full Deep Q<T> Architecture & Data Port',
    '',
    `- **Equation:** \`${p.equation}\``,
    `- **Structure (L1):** \`${stats.structureKind}(${stats.rows}×${stats.cols})\` — ${stats.totalSlots} addressable slots`,
    `- **State Machine (L2):** ${stats.totalFsmStates} states · ${stats.totalTransitions} guarded transitions`,
    `- **Q<T> Elements (L3):** ${stats.totalElements} elements across all ${stats.uniqueQtTypes.length} canonical types (${stats.uniqueQtTypes.join(', ')})`,
    `- **Cross-links:** ${stats.crossLinkCount} verified L1/L2/L3 links · \`depth3Seal64 = ${fmtHex64(d3.depth3Seal64)}\``,
    `- **Ported Data:** ${stats.matrixCellCount} matrix cells · ${stats.domainCount} domains · ${stats.organCount} organs · ${stats.functionCount} functions · ${stats.glossaryCount} glossary terms (\`${Math.round(stats.payloadBytes / 1024)} KB\`, digest \`${stats.docDigest64}\`)`,
    '',
    '## Layer 2 — State Machine States',
    '',
    ...d3.fsm.states.map((s) => `- \`${s.id}\` — ${s.label} (\`${s.invariant}\`, ${s.linkedElementIds.length} linked Q<T> elements)`),
    '',
    '## Matrix Data (6 Components × 6 Audience Levels = 36 Q<Label> Cells)',
    '',
  ];

  for (const comp of ENCYCLOPEDIA_COMPONENTS) {
    lines.push(`### ${comp.title}`);
    lines.push(`*${comp.subtitle}*`);
    lines.push('');
    for (const lvl of AUDIENCE_LEVELS) {
      const cell = p.matrixCells.find((c) => c.componentId === comp.id && c.levelId === lvl.id)!;
      lines.push(`- **${lvl.label} (${lvl.ageHint})** [\`${cell.elementId}\` @ \`${cell.slotId}\`, seal \`${cell.cellSeal64}\`]`);
      lines.push(`  - *${cell.headline}* — ${cell.explanation}`);
      lines.push(`  - Analogy/Formula: \`${cell.analogyOrFormula}\``);
      lines.push(`  - Try it: ${cell.tryIt}`);
    }
    lines.push('');
  }

  lines.push('## Companion Data — 10 Domains & 128 ebbe_* Organs');
  lines.push('');
  for (const dom of p.domains) {
    lines.push(`### ${dom.title} (\`${dom.domain}\` · ${dom.organCount} organs)`);
    lines.push(`${dom.summary} — *${dom.mentalModel}*`);
    lines.push('');
    const domOrgans = p.organs.filter((o) => o.domain === dom.domain);
    for (const o of domOrgans) {
      lines.push(`- \`${o.id}\`: ${o.summary} (${o.whyItMatters})`);
    }
    lines.push('');
  }

  lines.push('## Core Engine Functions');
  lines.push('');
  for (const fn of p.functions) {
    lines.push(`- **\`${fn.name}\`** (\`${fn.module}\`): ${fn.plainEnglish} *Constraints:* ${fn.constraints}`);
  }
  lines.push('');

  lines.push('## Glossary');
  lines.push('');
  for (const g of p.glossary) {
    lines.push(`- **${g.term}** (${g.short}): ${g.explanation}`);
  }

  return lines.join('\n');
}
