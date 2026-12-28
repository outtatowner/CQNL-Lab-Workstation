/**
 * hwaAmalgamPipeline.ts
 * Multi-step deterministic HWA amalgam synthesis pipeline:
 *   Step 1: Diplomat Sovereign  — specification intake, intent & facet decomposition
 *   Step 2: Researcher          — domain patterns, primitives, I/O & BAN3 boundary dossier
 *   Step 3: Professor Socratic  — formal min_depth = 3 rubric & L1/L2/L3 contract proof
 *   Step 4: Engineer Burns      — amalgam assembly, weight blend, ring closure & 5-lang emit
 *   Step 5: Amalgam Closure     — strict min_depth = 3 + 0x1F algebra + query HWA <> gate
 *
 * Pure client-side TypeScript, zero external LLM calls.
 */

import {
  DEFAULT_FB0_BOUNDS,
  Fb0Bounds,
  Fb0HwaForgeState,
  HWA_BAN3_Q16,
  HWA_BAN3_Q8,
  HWA_MIN_DEPTH,
  HWA_PRESETS,
  HWA_WEIGHTS_LEN,
  HwaAmalgamStepSummary,
  HwaAmalgamTrace,
  HwaArchetype,
  HwaDepth3Spec,
  HwaHumanLanguageSummary,
  HwaInstance,
  HwaStructureKind,
  MAGIC_HWA_FB0,
  O_EBBE_BUNDLE_STATS,
  STAGE_HWA_ALL,
  buildDefaultDepth3Spec,
  clampBan3Q8,
  classifyHwaArchetype,
  cons64,
  fnv1a32Str,
  fnv1a64Str,
  formatHex64,
  formatSealHex,
  generateHwaOnFb0,
  queryHwaAnswerSet,
  sanitizeSymbolToken,
  validateHwaDepth3,
} from './fb0HwaForge';
import {
  HwaHumanLanguageSpec,
  parseHumanLanguageSpec,
} from './humanLanguageSpec';
import {
  BaseNilDefinition,
  ExternalSearchOptions,
  buildBaseNilDefinitionsSync,
  computeNilResolutionCongruence,
  extractPromptBaseTerms,
  fetchExternalBaseDefinitions,
} from './externalBaseDefinitions';

const TAG_PIPE_DIP = 0x4449504c; // 'DIPL'
const TAG_PIPE_RES = 0x52455343; // 'RESC'
const TAG_PIPE_PRF = 0x50524f46; // 'PROF'
const TAG_PIPE_ENG = 0x454e4752; // 'ENGR'
const TAG_PIPE_AMG = 0x414d4c47; // 'AMLG'

export interface DiplomatSpecBrief {
  specId: string;
  rawSpec: string;
  normalizedSpec: string;
  primaryArchetype: HwaArchetype;
  facets: HwaArchetype[];
  isMultiFacetAmalgam: boolean;
  userGoals: string[];
  constraints: string[];
  humanLanguage: HwaHumanLanguageSpec;
  handoff64: bigint;
}

export interface ResearcherQualiaBinding {
  id: string;
  accentHex: string;
  energyBiasQ16: number;
  motionRate: number;
  tactileFeedback: string;
  copyTone: string;
}

export interface FormalHwaSpec {
  specVersion: '1.0';
  specId: string;
  humanPrompt: string;
  equation: 'HWA := (. HWA HWA[]) | (. ASM (. LISP ())) as ()';
  formalDefinitionSexp: string;
  conceptTerms: string[];
  baseNilDefinitions: BaseNilDefinition[];
  recursiveExpansion: string;
  resolvedWholeSummary: string;
  congruenceScore01: number;
  congruentWholeVerified: boolean;
  coveredPromptTerms: string[];
  uncoveredPromptTerms: string[];
  baseDefDigest64: string;
  externalSourceCount: number;
  fallbackCount: number;
  specSeal64: string;
}

export interface ResearcherDossier {
  domainSummary: string;
  facetsAnalyzed: HwaArchetype[];
  recommendedStructure: HwaStructureKind;
  logicalPredicates: string[];
  qualiaBindings: ResearcherQualiaBinding[];
  humanLangHex64: string;
  dataStructures: string[];
  algorithms: string[];
  ioChannels: string[];
  boundaryNotes: string[];
  provenanceNote: string;
  formalSpec: FormalHwaSpec;
  inHandoff64: bigint;
  handoff64: bigint;
}

export interface ProfessorRubricCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface ProfessorRubric {
  approvedDepth3: HwaDepth3Spec;
  checks: ProfessorRubricCheck[];
  allPassed: boolean;
  formalTheorem: string;
  slotCount: number;
  stateCount: number;
  elementCount: number;
  humanLangHex64: string;
  verifiedQualiaCount: number;
  verifiedIoChannels: string[];
  formalSpecSeal64: string;
  baseDefDigest64: string;
  externalDefinitionsCount: number;
  congruenceScore01: number;
  inHandoff64: bigint;
  handoff64: bigint;
}

export interface EngineerBuildArtifact {
  hwaId: string;
  symbolName: string;
  sealHex: string;
  stageMaskHex: string;
  emittedTargets: ReadonlyArray<'cpp' | 'hpp' | 'ts' | 'asm' | 'lisp'>;
  weightBlendSummary: string;
  chainVerified: boolean;
  energyQ16: number;
  qualiaEnergyBiasQ16: number;
  formalSpecSeal64: string;
  baseDefDigest64: string;
  externalDefinitionsCount: number;
  congruenceScore01: number;
  inHandoff64: bigint;
  handoff64: bigint;
}

export interface AmalgamClosureReport {
  depth3Valid: boolean;
  algebraVerified: boolean;
  resolvesToNil: boolean;
  additiveDepth: number;
  queryBaseCaseReached: boolean;
  queryEnergySumQ16: number;
  pipelineDigest64: bigint;
  congruenceScore01: number;
  congruentWholeVerified: boolean;
  resolvedWholeSummary: string;
  externalDefinitionsCount: number;
  baseDefDigest64: string;
  allPassed: boolean;
}

export type AmalgamPipelineStage =
  | 'idle'
  | 'diplomat'
  | 'researcher'
  | 'professor'
  | 'engineer'
  | 'complete';

export interface AmalgamPipelineSession {
  spec: string;
  stage: AmalgamPipelineStage;
  diplomat: DiplomatSpecBrief | null;
  researcher: ResearcherDossier | null;
  professor: ProfessorRubric | null;
  engineer: EngineerBuildArtifact | null;
  closure: AmalgamClosureReport | null;
  steps: HwaAmalgamStepSummary[];
  spawnedHwaId: string | null;
  spawnedSymbolName: string | null;
  error: string | null;
}

const FACET_KEYWORDS: ReadonlyArray<{ archetype: HwaArchetype; keys: readonly string[] }> = [
  { archetype: 'encyclopedia', keys: ['encyclopedia', 'handbook', 'manual', 'teaching matrix', 'study guide', 'documentation', 'docs'] },
  { archetype: 'tic_tac_toe', keys: ['tic-tac-toe', 'tic tac toe', 'tictactoe', 'noughts', 'crosses', 'xo game', '3x3 game'] },
  { archetype: 'paint', keys: ['paint', 'brush', 'draw', 'sketch', 'canvas', 'mspaint'] },
  { archetype: 'platformer', keys: ['mario', 'platform', 'sprite', 'jump', 'arcade'] },
  { archetype: 'graph_calc', keys: ['graph', 'calc', 'plot', 'sine', 'chart', 'equation', 'math'] },
  { archetype: 'html_markup', keys: ['html', 'markup', 'dom', 'css', 'web'] },
  { archetype: 'text_editor', keys: ['text', 'editor', 'notepad', 'buffer', 'note'] },
  { archetype: 'image_editor', keys: ['image', 'photo', 'bmp', 'pixel', 'filter', 'histogram'] },
  { archetype: 'gridcraft_6nf', keys: ['grid', '6nf', 'table', 'sheet', 'matrix', 'sql', 'spreadsheet', 'qtgrid'] },
  { archetype: 'artcraft', keys: ['art', 'mandala', 'vector', 'svg', 'ornament'] },
  { archetype: 'meshcraft', keys: ['mesh', 'spore', 'graphnet', 'lattice', 'topology'] },
  { archetype: 'nucleous', keys: ['nucleous', 'nucleus', 'quorum', 'supervisor', 'craft'] },
];

export function toHumanLanguageSummary(spec: HwaHumanLanguageSpec): HwaHumanLanguageSummary {
  return {
    equation: spec.equation,
    logicalSubject: spec.logical.subject,
    logicalPredicates: [...spec.logical.predicates],
    logicalRules: [...spec.logical.rules],
    logicalActions: [...spec.logical.actions],
    qualia: spec.qualia.map((q) => ({
      id: q.id,
      label: q.label,
      accentHex: q.accentHex,
      energyBiasQ16: q.energyBiasQ16,
      motionRate: q.motionRate,
      tactileFeedback: q.tactileFeedback,
      copyTone: q.copyTone,
      definition: q.definition,
    })),
    humanLangHex64: spec.humanLangHex64,
    summary: spec.summary,
  };
}

export function extractSpecFacets(rawSpec: string): HwaArchetype[] {
  const lower = rawSpec.toLowerCase();
  const matched: HwaArchetype[] = [];

  for (const preset of HWA_PRESETS) {
    if (
      lower === preset.id ||
      lower === preset.shortLabel.toLowerCase() ||
      lower === preset.symbolName.toLowerCase()
    ) {
      return [preset.archetype];
    }
  }

  for (const rule of FACET_KEYWORDS) {
    if (rule.keys.some((k) => lower.includes(k)) && !matched.includes(rule.archetype)) {
      matched.push(rule.archetype);
    }
  }

  if (matched.length === 0) {
    matched.push(classifyHwaArchetype(rawSpec).archetype);
  }
  return matched.slice(0, 4);
}

/** Shared conversational opener stripper so Diplomat, symbol naming, and console agree. */
export function normalizeSpecText(rawSpec: string): string {
  const trimmed = rawSpec.trim();
  if (!trimmed) return 'custom qtgrid hwa widget';
  const stripped = trimmed
    .replace(/^\/amalgam\s+/i, '')
    .replace(
      /^(please\s+)?(can you\s+|could you\s+)?(i\s+(am|'m)\s+thinking\s+of\s+|i\s+want\s+(to\s+(play|build|make|try)\s+)?|let'?s\s+(play|build|make|create|try)\s+)?(design|synthesize|generate|spawn|build|create|make|write)?\s*(me\s+)?(an?\s+|the\s+)?(simple\s+|quick\s+|small\s+)?(game\s+of\s+|amalgam\s+|hwa\s+)?(for\s+|of\s+|with\s+)?/i,
      ''
    )
    .replace(/[.!?]+$/, '')
    .trim();
  return stripped.length > 0 ? stripped : trimmed;
}

function buildAmalgamSymbolName(facets: HwaArchetype[], normalizedSpec: string): string {
  if (facets.length > 1) {
    const tokens = facets.slice(0, 3).map((f) =>
      sanitizeSymbolToken(f.replace(/_6nf$/, '6NF')).slice(0, 7)
    );
    return `AMALGAM_HOLON_HWA__${tokens.join('_X_')}`;
  }
  const base = classifyHwaArchetype(normalizedSpec).symbolName;
  if (base.startsWith('AMALGAM_HOLON_HWA__')) return base;
  return `AMALGAM_${base}`;
}

export function serializeDiplomatArtifact(brief: DiplomatSpecBrief): string {
  return JSON.stringify(
    {
      step: 1,
      role: 'diplomat',
      specId: brief.specId,
      rawSpec: brief.rawSpec,
      normalizedSpec: brief.normalizedSpec,
      primaryArchetype: brief.primaryArchetype,
      facets: brief.facets,
      isMultiFacetAmalgam: brief.isMultiFacetAmalgam,
      humanLanguage: {
        equation: brief.humanLanguage.equation,
        summary: brief.humanLanguage.summary,
        humanLangHex64: brief.humanLanguage.humanLangHex64,
        logical: {
          subject: brief.humanLanguage.logical.subject,
          archetypes: brief.humanLanguage.logical.archetypes,
          predicates: brief.humanLanguage.logical.predicates,
          rules: brief.humanLanguage.logical.rules,
          actions: brief.humanLanguage.logical.actions,
        },
        qualia: brief.humanLanguage.qualia.map((q) => ({
          id: q.id,
          accentHex: q.accentHex,
          energyBiasQ16: `0x${(q.energyBiasQ16 >>> 0).toString(16).toUpperCase()}`,
          motionRate: q.motionRate,
          tactileFeedback: q.tactileFeedback,
          copyTone: q.copyTone,
          definition: q.definition,
        })),
      },
      constraints: brief.constraints,
      outHandoffHex64: formatHex64(brief.handoff64),
    },
    null,
    2
  );
}

export function serializeResearcherArtifact(
  brief: DiplomatSpecBrief,
  dossier: ResearcherDossier
): string {
  const chainMatch = dossier.inHandoff64 === brief.handoff64;
  return JSON.stringify(
    {
      step: 2,
      role: 'researcher',
      chainVerified: chainMatch,
      inHandoffHex64: formatHex64(dossier.inHandoff64),
      expectedFromDiplomatHex64: formatHex64(brief.handoff64),
      domainSummary: dossier.domainSummary,
      facetsAnalyzed: dossier.facetsAnalyzed,
      recommendedStructure: dossier.recommendedStructure,
      logicalPredicates: dossier.logicalPredicates,
      qualiaBindings: dossier.qualiaBindings,
      humanLangHex64: dossier.humanLangHex64,
      dataStructures: dossier.dataStructures,
      algorithms: dossier.algorithms,
      ioChannels: dossier.ioChannels,
      boundaryNotes: dossier.boundaryNotes,
      provenanceNote: dossier.provenanceNote,
      formalSpec: {
        specVersion: dossier.formalSpec.specVersion,
        specId: dossier.formalSpec.specId,
        humanPrompt: dossier.formalSpec.humanPrompt,
        equation: dossier.formalSpec.equation,
        formalDefinitionSexp: dossier.formalSpec.formalDefinitionSexp,
        conceptTerms: dossier.formalSpec.conceptTerms,
        recursiveExpansion: dossier.formalSpec.recursiveExpansion,
        resolvedWholeSummary: dossier.formalSpec.resolvedWholeSummary,
        congruenceScore01: dossier.formalSpec.congruenceScore01,
        congruentWholeVerified: dossier.formalSpec.congruentWholeVerified,
        coveredPromptTerms: dossier.formalSpec.coveredPromptTerms,
        uncoveredPromptTerms: dossier.formalSpec.uncoveredPromptTerms,
        baseDefDigest64: dossier.formalSpec.baseDefDigest64,
        externalSourceCount: dossier.formalSpec.externalSourceCount,
        fallbackCount: dossier.formalSpec.fallbackCount,
        specSeal64: dossier.formalSpec.specSeal64,
        baseNilDefinitions: dossier.formalSpec.baseNilDefinitions.map((d) => ({
          term: d.term,
          normalizedTerm: d.normalizedTerm,
          nilAtom: d.nilAtom,
          definition: d.definition,
          source: d.source,
          ...(d.sourceUrl ? { sourceUrl: d.sourceUrl } : {}),
          role: d.role,
          digest64: d.digest64,
        })),
      },
      outHandoffHex64: formatHex64(dossier.handoff64),
    },
    null,
    2
  );
}

export function serializeProfessorArtifact(
  dossier: ResearcherDossier,
  rubric: ProfessorRubric
): string {
  const chainMatch = rubric.inHandoff64 === dossier.handoff64;
  return JSON.stringify(
    {
      step: 3,
      role: 'professor',
      chainVerified: chainMatch && rubric.allPassed,
      inHandoffHex64: formatHex64(rubric.inHandoff64),
      expectedFromResearcherHex64: formatHex64(dossier.handoff64),
      allPassed: rubric.allPassed,
      formalTheorem: rubric.formalTheorem,
      humanLangHex64: rubric.humanLangHex64,
      verifiedQualiaCount: rubric.verifiedQualiaCount,
      verifiedIoChannels: rubric.verifiedIoChannels,
      formalSpecSeal64: rubric.formalSpecSeal64,
      baseDefDigest64: rubric.baseDefDigest64,
      externalDefinitionsCount: rubric.externalDefinitionsCount,
      congruenceScore01: rubric.congruenceScore01,
      checks: rubric.checks,
      approvedDepth3: {
        minDepth: rubric.approvedDepth3.minDepth,
        actualDepth: rubric.approvedDepth3.actualDepth,
        depth3Seal64: formatHex64(rubric.approvedDepth3.depth3Seal64),
        structure: {
          kind: rubric.approvedDepth3.structure.kind,
          rows: rubric.approvedDepth3.structure.rows,
          cols: rubric.approvedDepth3.structure.cols,
          slots: rubric.approvedDepth3.structure.slots.map((s) => s.slotId),
        },
        fsm: {
          initialState: rubric.approvedDepth3.fsm.initialState,
          states: rubric.approvedDepth3.fsm.states.map((s) => s.id),
          transitionCount: rubric.approvedDepth3.fsm.transitions.length,
        },
        elements: rubric.approvedDepth3.elements.map((e) => ({
          id: e.id,
          qtType: e.qtType,
          slot: e.structureSlotId,
          states: e.fsmStateIds,
        })),
      },
      outHandoffHex64: formatHex64(rubric.handoff64),
    },
    null,
    2
  );
}

/** Step 1: Diplomat feeds & normalizes the user specification */
export function runDiplomatStep(
  rawSpec: string,
  utterances?: readonly string[]
): DiplomatSpecBrief {
  const trimmed = rawSpec.trim() || 'custom qtgrid hwa widget';
  const normalizedSpec = normalizeSpecText(trimmed);
  const facets = extractSpecFacets(normalizedSpec);
  const humanLanguage = parseHumanLanguageSpec(
    utterances && utterances.length > 0 ? utterances : [trimmed],
    facets
  );
  const specId = `spec-${fnv1a32Str(trimmed, 0x4449504c).toString(16).toUpperCase().padStart(8, '0')}`;
  const constraints = [
    `strict min_depth = ${HWA_MIN_DEPTH} (L1 structure · L2 FSM · L3 Q<T>)`,
    `BAN3 fixed-point bounds ±0x${HWA_BAN3_Q16.toString(16).toUpperCase()} (Q16) / ±0x${HWA_BAN3_Q8.toString(16).toUpperCase()} (Q8)`,
    'bi-directional toolkit I/O (click/key/input/wheel/wm actions)',
    'HWA := (. HWA HWA[]) && (. ASM (. LISP ())) as (. factum datum)',
    `HWA := human_language := ${humanLanguage.summary}`,
  ];
  const userGoals = facets.map((f) => `Integrate ${f.replace('_', ' ')} capability into amalgam surface`);
  const handoff64 = cons64(
    fnv1a64Str(
      `${specId}|${normalizedSpec}|${facets.join(',')}|${constraints.length}`,
      BigInt(TAG_PIPE_DIP)
    ),
    humanLanguage.humanLang64,
    TAG_PIPE_DIP
  );

  return {
    specId,
    rawSpec: trimmed,
    normalizedSpec,
    primaryArchetype: facets[0],
    facets,
    isMultiFacetAmalgam: facets.length > 1,
    userGoals,
    constraints,
    humanLanguage,
    handoff64,
  };
}

function buildFormalHwaSpec(
  brief: DiplomatSpecBrief,
  recommendedStructure: HwaStructureKind,
  ioChannels: readonly string[],
  baseNilDefinitions: readonly BaseNilDefinition[]
): FormalHwaSpec {
  const conceptTerms = baseNilDefinitions.map((d) => d.term);
  const recursiveExpansion = brief.facets
    .map((f) => `(. ASM (. LISP ${f}))`)
    .reduceRight((acc, cur) => `(. ${cur} ${acc})`, '()');

  const nilBindingsSexp = baseNilDefinitions
    .map((d) => `  (${d.nilAtom} :role ${d.role} :source ${d.source} :digest ${d.digest64})`)
    .join('\n');

  const formalDefinitionSexp = [
    `(defhwa-spec ${brief.specId}`,
    `  :prompt ${JSON.stringify(brief.rawSpec)}`,
    `  :structure ${recommendedStructure}`,
    `  :min-depth ${HWA_MIN_DEPTH}`,
    `  :io (${ioChannels.join(' ')})`,
    `  :qualia (${brief.humanLanguage.qualia.map((q) => q.id).join(' ')})`,
    `  :expansion ${recursiveExpansion}`,
    `  :base-nil-definitions (`,
    nilBindingsSexp,
    `  ))`,
  ].join('\n');

  const congruence = computeNilResolutionCongruence(
    brief.rawSpec,
    baseNilDefinitions,
    recursiveExpansion,
    true
  );
  const externalSourceCount = baseNilDefinitions.filter((d) => d.source !== 'canonical_fallback').length;
  const fallbackCount = baseNilDefinitions.length - externalSourceCount;
  const specSeal64 = formatHex64(
    fnv1a64Str(
      `${brief.specId}|${recommendedStructure}|${recursiveExpansion}|${congruence.baseDefDigest64}|${brief.humanLanguage.humanLangHex64}`,
      BigInt(TAG_PIPE_RES)
    )
  );

  return {
    specVersion: '1.0',
    specId: brief.specId,
    humanPrompt: brief.rawSpec,
    equation: 'HWA := (. HWA HWA[]) | (. ASM (. LISP ())) as ()',
    formalDefinitionSexp,
    conceptTerms,
    baseNilDefinitions: [...baseNilDefinitions],
    recursiveExpansion,
    resolvedWholeSummary: congruence.resolvedWholeSummary,
    congruenceScore01: congruence.congruenceScore01,
    congruentWholeVerified: congruence.congruentWholeVerified,
    coveredPromptTerms: congruence.coveredPromptTerms,
    uncoveredPromptTerms: congruence.uncoveredPromptTerms,
    baseDefDigest64: congruence.baseDefDigest64,
    externalSourceCount,
    fallbackCount,
    specSeal64,
  };
}

function getBriefSearchTerms(brief: DiplomatSpecBrief) {
  return extractPromptBaseTerms(
    brief.rawSpec,
    brief.humanLanguage.logical.subject,
    brief.humanLanguage.logical.predicates,
    brief.humanLanguage.qualia.map((q) => q.id),
    brief.facets,
    4
  );
}

/** Step 2: Researcher synthesizes domain patterns, formal HWA spec, () base definitions & bounds */
export function runResearcherStep(
  brief: DiplomatSpecBrief,
  baseDefinitions?: readonly BaseNilDefinition[]
): ResearcherDossier {
  const facetDataMap: Record<HwaArchetype, { ds: string; alg: string; io: string }> = {
    console_io: { ds: 'Ring transcript log', alg: 'Persona intent router', io: 'input/key_down/focus' },
    be_entity: { ds: '4D hypervolume + Triad SDF + 64-bin wave', alg: 'Standing-Wave Converse → 2.5D+t projection (NCP)', io: 'pointer_move/wheel/key_down/query/pipeline_emit' },
    tic_tac_toe: { ds: '3×3 board + score + winLine', alg: '8-line win check + deterministic O AI', io: 'click/key_down/pointer_move' },
    paint: { ds: 'Bounded stroke vec (96)', alg: 'Swatch hit-test + Q8 tint', io: 'pointer_down/move/click' },
    text_editor: { ds: 'Line-gutter keyBuffer', alg: 'Cursor append/backspace', io: 'key_down/input/wheel' },
    image_editor: { ds: 'Channel level bins', alg: 'BAN3 histogram clamp', io: 'wheel/click/pointer_move' },
    graph_calc: { ds: 'Phase/zoom registers', alg: 'Q16 standing-wave plot', io: 'wheel/click/input' },
    html_markup: { ds: 'Split DOM box buffer', alg: 'Tag token preview', io: 'input/key_down/click' },
    platformer: { ds: 'Tile map + sprite XY', alg: 'Jump impulse decay', io: 'key_down/click/tick' },
    artcraft: { ds: 'Symmetric ellipse ring', alg: '6-fold harmonic phase', io: 'click/wheel/tick' },
    gridcraft_6nf: { ds: '4×5 relational matrix', alg: 'Monotonic cell override', io: 'click/key_down/input' },
    meshcraft: { ds: '6-node spore lattice', alg: 'Cyclic adjacency walk', io: 'click/wheel/tick' },
    nucleous: { ds: '8-craft quorum ring', alg: 'Seal consensus step', io: 'click/query/tick' },
    encyclopedia: { ds: '6×6 component×level matrix', alg: 'Audience level switcher + MD export', io: 'click/key_down/wheel' },
    custom: { ds: '64-slot Q8 weight vector', alg: 'Deterministic BAN3 bars', io: 'click/key_down/input' },
  };

  const dataStructures = brief.facets.map((f) => facetDataMap[f].ds);
  const algorithms = brief.facets.map((f) => facetDataMap[f].alg);
  const ioChannels = Array.from(new Set(brief.facets.flatMap((f) => facetDataMap[f].io.split('/'))));

  const recommendedStructure: HwaStructureKind = brief.isMultiFacetAmalgam
    ? 'QtGrid'
    : buildDefaultDepth3Spec(brief.primaryArchetype, 'PROBE', 1).structure.kind;

  const boundaryNotes = [
    'All Q8/Q16 updates clamp strictly to BAN3 to prevent overflow.',
    'Each Layer 1 layout slot must host >= 1 Layer 3 Q<T> element.',
    'Every Layer 2 FSM state must be linked to >= 1 Q<T> element for bidirectional sync.',
  ];
  const provenanceNote = `${O_EBBE_BUNDLE_STATS.fileName} is manifest-only (${O_EBBE_BUNDLE_STATS.hwaPathCount} HWA paths); primitives synthesized deterministically.`;

  const logicalPredicates = [...brief.humanLanguage.logical.predicates];
  const qualiaBindings: ResearcherQualiaBinding[] = brief.humanLanguage.qualia.map((q) => ({
    id: q.id,
    accentHex: q.accentHex,
    energyBiasQ16: q.energyBiasQ16,
    motionRate: q.motionRate,
    tactileFeedback: q.tactileFeedback,
    copyTone: q.copyTone,
  }));

  const resolvedBaseDefs =
    baseDefinitions && baseDefinitions.length > 0
      ? [...baseDefinitions]
      : buildBaseNilDefinitionsSync(getBriefSearchTerms(brief));

  const formalSpec = buildFormalHwaSpec(brief, recommendedStructure, ioChannels, resolvedBaseDefs);

  const handoff64 = cons64(
    brief.handoff64,
    fnv1a64Str(
      `${recommendedStructure}|${dataStructures.join(';')}|${algorithms.join(';')}|${brief.humanLanguage.humanLangHex64}|${logicalPredicates.join(',')}|${formalSpec.specSeal64}`
    ),
    TAG_PIPE_RES
  );

  return {
    domainSummary: `${brief.isMultiFacetAmalgam ? 'Multi-facet amalgam' : 'Single-organ'} (${brief.facets.join(' + ')}) mapped to ${recommendedStructure}`,
    facetsAnalyzed: [...brief.facets],
    recommendedStructure,
    logicalPredicates,
    qualiaBindings,
    humanLangHex64: brief.humanLanguage.humanLangHex64,
    dataStructures,
    algorithms,
    ioChannels,
    boundaryNotes,
    provenanceNote: `${provenanceNote} Base () definitions: ${formalSpec.externalSourceCount} external, ${formalSpec.fallbackCount} canonical fallback.`,
    formalSpec,
    inHandoff64: brief.handoff64,
    handoff64,
  };
}

/** Async Step 2: Researcher performs external search to ground () base definitions inside formal HWA spec */
export async function runResearcherStepAsync(
  brief: DiplomatSpecBrief,
  searchOptions: ExternalSearchOptions = {}
): Promise<ResearcherDossier> {
  const terms = getBriefSearchTerms(brief);
  const baseDefs = await fetchExternalBaseDefinitions(terms, searchOptions);
  return runResearcherStep(brief, baseDefs);
}

/** Step 3: Professor formalizes the min_depth = 3 architecture rubric & validates L1/L2/L3 links */
export function runProfessorStep(
  brief: DiplomatSpecBrief,
  dossier: ResearcherDossier
): ProfessorRubric {
  const symbolName = buildAmalgamSymbolName(brief.facets, brief.normalizedSpec);
  const previewSeal = fnv1a32Str(`${brief.specId}|${symbolName}|${dossier.recommendedStructure}`, MAGIC_HWA_FB0);
  const extraFacets = brief.facets.slice(1);
  const approvedDepth3 = buildDefaultDepth3Spec(brief.primaryArchetype, symbolName, previewSeal, {
    extraFacets,
  });
  const val = validateHwaDepth3(approvedDepth3);
  const handoffMatch =
    dossier.inHandoff64 === brief.handoff64 &&
    dossier.humanLangHex64 === brief.humanLanguage.humanLangHex64;
  const structureMatch = approvedDepth3.structure.kind === dossier.recommendedStructure;
  const humanLangComplete =
    brief.humanLanguage.logical.predicates.length > 0 &&
    brief.humanLanguage.logical.rules.length > 0 &&
    brief.humanLanguage.qualia.length > 0 &&
    dossier.qualiaBindings.length === brief.humanLanguage.qualia.length;

  const checks: ProfessorRubricCheck[] = [
    {
      name: 'min_depth_eq_3',
      passed: val.minDepth === HWA_MIN_DEPTH && val.actualDepth >= HWA_MIN_DEPTH,
      detail: `min_depth=${val.minDepth}, actual_depth=${val.actualDepth}`,
    },
    {
      name: 'L1_structure_coverage',
      passed: val.structureSlotCoverage === 1 && structureMatch,
      detail: `${approvedDepth3.structure.kind}(${approvedDepth3.structure.rows}×${approvedDepth3.structure.cols}) · matches researcher=${structureMatch ? 'YES' : 'NO'} · ${Math.round(val.structureSlotCoverage * 100)}% populated`,
    },
    {
      name: 'L2_fsm_state_coverage',
      passed: val.fsmStateCoverage === 1 && approvedDepth3.fsm.states.length >= 2,
      detail: `${approvedDepth3.fsm.states.length} states · ${approvedDepth3.fsm.transitions.length} transitions · ${Math.round(val.fsmStateCoverage * 100)}% linked`,
    },
    {
      name: 'L3_qt_elements_match',
      passed: approvedDepth3.elements.length >= approvedDepth3.fsm.states.length &&
        approvedDepth3.elements.every((e) => /^Q<[^>]+>$/.test(e.qtType) && e.depth === 3),
      detail: `${approvedDepth3.elements.length} Q<T> elements bound to L1 & L2`,
    },
    {
      name: 'human_language_complete',
      passed: humanLangComplete,
      detail: `predicates=${brief.humanLanguage.logical.predicates.length}, rules=${brief.humanLanguage.logical.rules.length}, qualia=${dossier.qualiaBindings.length}`,
    },
    {
      name: 'formal_spec_congruent',
      passed:
        dossier.formalSpec.baseNilDefinitions.length > 0 &&
        dossier.formalSpec.congruentWholeVerified,
      detail: `${dossier.formalSpec.specId} · ${dossier.formalSpec.baseNilDefinitions.length} base () def(s) (${dossier.formalSpec.externalSourceCount} ext/${dossier.formalSpec.fallbackCount} fallback) · congruence=${Math.round(dossier.formalSpec.congruenceScore01 * 100)}%`,
    },
    {
      name: 'handoff_chain_match',
      passed: handoffMatch,
      detail: handoffMatch
        ? `Diplomat→Researcher→Professor aligned (${brief.humanLanguage.humanLangHex64} · spec=${dossier.formalSpec.specSeal64.slice(0, 10)})`
        : `Handoff mismatch: in=${formatHex64(dossier.inHandoff64)} vs dip=${formatHex64(brief.handoff64)}`,
    },
    {
      name: 'ban3_algebra_ready',
      passed: val.valid,
      detail: val.valid ? 'Approved for Engineer emission (BAN3 ±0x7000)' : val.errors.join('; '),
    },
  ];

  const allPassed = checks.every((c) => c.passed);
  const formalTheorem = `∀e∈L3(Q<T>): slot(e)∈L1(${approvedDepth3.structure.kind}) ∧ states(e)⊆L2(FSM) ∧ depth(HWA)≥3 ∧ ()→whole`;

  const handoff64 = cons64(
    dossier.handoff64,
    cons64(
      approvedDepth3.depth3Seal64,
      fnv1a64Str(`${dossier.formalSpec.specSeal64}|${dossier.formalSpec.baseDefDigest64}|${allPassed ? '1F' : '00'}`, BigInt(TAG_PIPE_PRF)),
      TAG_PIPE_PRF
    ),
    TAG_PIPE_PRF
  );

  return {
    approvedDepth3,
    checks,
    allPassed,
    formalTheorem,
    slotCount: approvedDepth3.structure.slots.length,
    stateCount: approvedDepth3.fsm.states.length,
    elementCount: approvedDepth3.elements.length,
    humanLangHex64: dossier.humanLangHex64,
    verifiedQualiaCount: dossier.qualiaBindings.length,
    verifiedIoChannels: [...dossier.ioChannels],
    formalSpecSeal64: dossier.formalSpec.specSeal64,
    baseDefDigest64: dossier.formalSpec.baseDefDigest64,
    externalDefinitionsCount: dossier.formalSpec.externalSourceCount,
    congruenceScore01: dossier.formalSpec.congruenceScore01,
    inHandoff64: dossier.handoff64,
    handoff64,
  };
}

function buildAmalgamWeights(facets: HwaArchetype[], seed: number): Int16Array {
  const blended = new Int16Array(HWA_WEIGHTS_LEN);
  const count = Math.max(1, facets.length);
  for (let i = 0; i < HWA_WEIGHTS_LEN; i++) {
    let acc = 0;
    for (let f = 0; f < facets.length; f++) {
      const s = fnv1a32Str(`${facets[f]}|${i}`, seed);
      acc += ((s >>> 16) % (HWA_BAN3_Q8 * 2 + 1)) - HWA_BAN3_Q8;
    }
    blended[i] = clampBan3Q8(Math.round(acc / count));
  }
  return blended;
}

/** Step 4 & 5: Engineer builds the amalgam HWA and runs final closure verification */
export function runEngineerBuildStep(
  forge: Fb0HwaForgeState,
  brief: DiplomatSpecBrief,
  dossier: ResearcherDossier,
  rubric: ProfessorRubric,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS
): { nextForge: Fb0HwaForgeState; artifact: EngineerBuildArtifact; closure: AmalgamClosureReport; trace: HwaAmalgamTrace; hwa: HwaInstance } {
  if (!rubric.allPassed) {
    throw new Error(`Professor rubric rejected spec ${brief.specId}: ${rubric.checks.filter((c) => !c.passed).map((c) => c.detail).join('; ')}`);
  }

  const symbolName = buildAmalgamSymbolName(brief.facets, brief.normalizedSpec);
  const blendSeed = fnv1a32Str(`${brief.specId}|${symbolName}`, MAGIC_HWA_FB0);
  const customWeightsQ8 = buildAmalgamWeights(brief.facets, blendSeed);

  const engHandoff64 = cons64(
    rubric.handoff64,
    fnv1a64Str(
      `${symbolName}|${customWeightsQ8[0]}|${rubric.approvedDepth3.depth3Seal64}|${dossier.formalSpec.specSeal64}|${dossier.formalSpec.baseDefDigest64}`
    ),
    TAG_PIPE_ENG
  );
  const pipelineDigest64 = cons64(
    cons64(brief.handoff64, dossier.handoff64, TAG_PIPE_RES),
    cons64(rubric.handoff64, engHandoff64, TAG_PIPE_ENG),
    TAG_PIPE_AMG
  );

  const hlSummary = toHumanLanguageSummary(brief.humanLanguage);
  const qualiaIds = brief.humanLanguage.qualia.map((q) => q.id).join(', ');
  const primaryQualium = brief.humanLanguage.qualia[0];
  const dipToResOk = dossier.inHandoff64 === brief.handoff64;
  const resToProfOk = rubric.inHandoff64 === dossier.handoff64;
  const chainVerified = dipToResOk && resToProfOk && rubric.allPassed;

  const diplomatArtifact = serializeDiplomatArtifact(brief);
  const researcherArtifact = serializeResearcherArtifact(brief, dossier);
  const professorArtifact = serializeProfessorArtifact(dossier, rubric);

  const provisionalSteps: HwaAmalgamStepSummary[] = [
    {
      step: 1,
      role: 'diplomat',
      title: 'Specification Intake',
      summary: `${brief.humanLanguage.summary} · predicates [${brief.humanLanguage.logical.predicates.join(', ')}]`,
      artifactTag: brief.specId,
      handoffHex64: formatHex64(brief.handoff64),
      chainVerified: true,
      artifactFilename: 'step1_diplomat_brief.json',
      artifactCode: diplomatArtifact,
      passed: brief.humanLanguage.logical.predicates.length > 0 && brief.humanLanguage.qualia.length > 0,
    },
    {
      step: 2,
      role: 'researcher',
      title: 'Formal Spec & Base ()',
      summary: `${dossier.recommendedStructure} · ${dossier.formalSpec.baseNilDefinitions.length} base () def(s) (${dossier.formalSpec.externalSourceCount} ext/${dossier.formalSpec.fallbackCount} local) · congruence ${Math.round(dossier.formalSpec.congruenceScore01 * 100)}% · ${dossier.dataStructures.join(' + ')}`,
      artifactTag: `${dossier.facetsAnalyzed.length} facet(s) · ()=${dossier.formalSpec.baseNilDefinitions.length}`,
      inHandoffHex64: formatHex64(dossier.inHandoff64),
      handoffHex64: formatHex64(dossier.handoff64),
      chainVerified: dipToResOk,
      artifactFilename: 'step2_researcher_dossier.json',
      artifactCode: researcherArtifact,
      passed: dipToResOk,
    },
    {
      step: 3,
      role: 'professor',
      title: 'min_depth=3 Rubric',
      summary: `Approved L1 ${rubric.slotCount} slots · L2 ${rubric.stateCount} states · L3 ${rubric.elementCount} Q<T> · qualia=${rubric.verifiedQualiaCount} · hl64=${rubric.humanLangHex64.slice(0, 10)}`,
      artifactTag: rubric.allPassed ? 'depth=3 verified' : 'rubric hold',
      inHandoffHex64: formatHex64(rubric.inHandoff64),
      handoffHex64: formatHex64(rubric.handoff64),
      chainVerified: resToProfOk && rubric.allPassed,
      artifactFilename: 'step3_professor_rubric.json',
      artifactCode: professorArtifact,
      passed: rubric.allPassed,
    },
    {
      step: 4,
      role: 'engineer',
      title: 'Amalgam Assembly',
      summary: `Built ${symbolName} from ${dossier.formalSpec.specId} (${dossier.formalSpec.externalSourceCount} ext/${dossier.formalSpec.fallbackCount} fallback () defs · ${primaryQualium?.accentHex ?? '#22d3ee'}) + 5 emitters`,
      artifactTag: `C++/HPP/TS/ASM/LISP · ${dossier.formalSpec.specSeal64.slice(0, 10)}`,
      inHandoffHex64: formatHex64(rubric.handoff64),
      handoffHex64: formatHex64(engHandoff64),
      chainVerified,
      passed: chainVerified,
    },
  ];

  const trace: HwaAmalgamTrace = {
    specId: brief.specId,
    rawSpec: brief.rawSpec,
    normalizedSpec: brief.normalizedSpec,
    facets: [...brief.facets],
    pipelineDigest64,
    allPassed: chainVerified,
    formalSpec: {
      specId: dossier.formalSpec.specId,
      equation: dossier.formalSpec.equation,
      specSeal64: dossier.formalSpec.specSeal64,
      baseDefDigest64: dossier.formalSpec.baseDefDigest64,
      congruenceScore01: dossier.formalSpec.congruenceScore01,
      congruentWholeVerified: dossier.formalSpec.congruentWholeVerified,
      externalSourceCount: dossier.formalSpec.externalSourceCount,
      fallbackCount: dossier.formalSpec.fallbackCount,
      resolvedWholeSummary: dossier.formalSpec.resolvedWholeSummary,
      baseNilDefinitions: dossier.formalSpec.baseNilDefinitions.map((d) => ({
        term: d.term,
        nilAtom: d.nilAtom,
        source: d.source,
        definition: d.definition,
        ...(d.sourceUrl ? { sourceUrl: d.sourceUrl } : {}),
      })),
    },
    steps: [
      ...provisionalSteps,
      {
        step: 5,
        role: 'amalgam',
        title: 'Amalgam Closure',
        summary: `Closed HWA := (. HWA HWA[]) → () · congruence ${Math.round(dossier.formalSpec.congruenceScore01 * 100)}% (${dossier.formalSpec.congruentWholeVerified ? 'WHOLE OK' : 'PARTIAL'}) · ${dossier.formalSpec.baseNilDefinitions.length} base () def(s) (${dossier.formalSpec.externalSourceCount} external) · min_depth = 3`,
        artifactTag: '0x1F · as () + D3',
        inHandoffHex64: formatHex64(engHandoff64),
        handoffHex64: formatHex64(pipelineDigest64),
        chainVerified,
        passed: chainVerified,
      },
    ],
  };

  const wide = bounds.w >= 900;
  const spawnW = wide ? 316 : undefined;
  const spawnH = wide ? 236 : undefined;
  const spawnX = wide ? 24 + ((forge.hwas.length * 28) % Math.max(80, Math.floor(bounds.w * 0.35))) : undefined;
  const spawnY = wide ? 24 + ((forge.hwas.length * 24) % Math.max(80, Math.max(120, bounds.h - 320))) : undefined;

  const nextForgeRaw = generateHwaOnFb0(forge, brief.rawSpec, {
    presetId: brief.primaryArchetype,
    customSymbolName: symbolName,
    customAccentHex: primaryQualium?.accentHex,
    customWeightsQ8,
    depth3: rubric.approvedDepth3,
    extraFacets: brief.facets.slice(1),
    amalgamTrace: trace,
    humanLanguage: hlSummary,
    bounds,
    x: spawnX,
    y: spawnY,
    w: spawnW,
    h: spawnH,
  });

  const hwa = nextForgeRaw.hwas[nextForgeRaw.hwas.length - 1];
  const depth3Val = validateHwaDepth3(hwa.depth3);
  const queryRes = queryHwaAnswerSet(nextForgeRaw, 'HWA <>');

  const resolvesToNil = hwa.algebra.resolvesToNil && queryRes.equationChecks.resolvesToNil;
  const additiveDepth = hwa.additiveStack?.depth ?? 0;

  const finalCongruence = computeNilResolutionCongruence(
    brief.rawSpec,
    dossier.formalSpec.baseNilDefinitions,
    dossier.formalSpec.recursiveExpansion,
    resolvesToNil
  );

  const closure: AmalgamClosureReport = {
    depth3Valid: depth3Val.valid,
    algebraVerified: hwa.algebra.verified && hwa.algebra.stageMask === STAGE_HWA_ALL,
    resolvesToNil,
    additiveDepth,
    queryBaseCaseReached: queryRes.baseCaseReached && queryRes.equationChecks.recursiveAddIdentity,
    queryEnergySumQ16: queryRes.reduction.energySumQ16,
    pipelineDigest64,
    congruenceScore01: finalCongruence.congruenceScore01,
    congruentWholeVerified: finalCongruence.congruentWholeVerified,
    resolvedWholeSummary: finalCongruence.resolvedWholeSummary,
    externalDefinitionsCount: dossier.formalSpec.externalSourceCount,
    baseDefDigest64: finalCongruence.baseDefDigest64,
    allPassed:
      chainVerified &&
      depth3Val.valid &&
      hwa.algebra.verified &&
      resolvesToNil &&
      queryRes.baseCaseReached &&
      finalCongruence.congruentWholeVerified,
  };

  const artifact: EngineerBuildArtifact = {
    hwaId: hwa.id,
    symbolName: hwa.symbolName,
    sealHex: formatSealHex(hwa.seal),
    stageMaskHex: `0x${hwa.algebra.stageMask.toString(16).toUpperCase().padStart(2, '0')}`,
    emittedTargets: ['cpp', 'hpp', 'ts', 'asm', 'lisp'],
    weightBlendSummary: `blended ${brief.facets.length} facet(s) within ±0x${HWA_BAN3_Q8.toString(16).toUpperCase()}`,
    chainVerified,
    energyQ16: hwa.energyQ16,
    qualiaEnergyBiasQ16: primaryQualium?.energyBiasQ16 ?? 0,
    formalSpecSeal64: dossier.formalSpec.specSeal64,
    baseDefDigest64: dossier.formalSpec.baseDefDigest64,
    externalDefinitionsCount: dossier.formalSpec.externalSourceCount,
    congruenceScore01: dossier.formalSpec.congruenceScore01,
    inHandoff64: rubric.handoff64,
    handoff64: engHandoff64,
  };

  const nextForge: Fb0HwaForgeState = {
    ...nextForgeRaw,
    lastEvent: `Amalgam ${hwa.symbolName} mounted via D→R→P→E (${hwa.depth3.structure.kind} · ${hwa.depth3.fsm.states.length}st · ${hwa.depth3.elements.length}Q<T> · D3+0x1F ${resolvesToNil ? 'as ()' : ''}${chainVerified ? ' · CHAIN OK' : ''}).`,
  };

  return { nextForge, artifact, closure, trace, hwa };
}

export function createAmalgamPipelineSession(spec: string): AmalgamPipelineSession {
  return {
    spec: spec.trim(),
    stage: 'idle',
    diplomat: null,
    researcher: null,
    professor: null,
    engineer: null,
    closure: null,
    steps: [],
    spawnedHwaId: null,
    spawnedSymbolName: null,
    error: null,
  };
}

/** Advances the multi-step amalgam pipeline by exactly one role stage */
export function advanceAmalgamPipelineStep(
  session: AmalgamPipelineSession,
  forge: Fb0HwaForgeState,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS
): { session: AmalgamPipelineSession; nextForge: Fb0HwaForgeState } {
  if (session.stage === 'idle') {
    const diplomat = runDiplomatStep(session.spec);
    return {
      session: {
        ...session,
        stage: 'diplomat',
        diplomat,
        steps: [
          {
            step: 1,
            role: 'diplomat',
            title: 'Specification Intake',
            summary: `${diplomat.humanLanguage.summary} · predicates [${diplomat.humanLanguage.logical.predicates.join(', ')}]`,
            artifactTag: diplomat.specId,
            handoffHex64: formatHex64(diplomat.handoff64),
            chainVerified: true,
            artifactFilename: 'step1_diplomat_brief.json',
            artifactCode: serializeDiplomatArtifact(diplomat),
            passed: diplomat.humanLanguage.logical.predicates.length > 0,
          },
        ],
      },
      nextForge: forge,
    };
  }

  if (session.stage === 'diplomat' && session.diplomat) {
    const researcher = runResearcherStep(session.diplomat);
    const dipToResOk = researcher.inHandoff64 === session.diplomat.handoff64;
    return {
      session: {
        ...session,
        stage: 'researcher',
        researcher,
        steps: [
          ...session.steps,
          {
            step: 2,
            role: 'researcher',
            title: 'Formal Spec & Base ()',
            summary: `${researcher.recommendedStructure} · ${researcher.formalSpec.baseNilDefinitions.length} base () def(s) (${researcher.formalSpec.externalSourceCount} ext/${researcher.formalSpec.fallbackCount} local) · congruence ${Math.round(researcher.formalSpec.congruenceScore01 * 100)}%`,
            artifactTag: `${researcher.facetsAnalyzed.length} facet(s) · ()=${researcher.formalSpec.baseNilDefinitions.length}`,
            inHandoffHex64: formatHex64(researcher.inHandoff64),
            handoffHex64: formatHex64(researcher.handoff64),
            chainVerified: dipToResOk,
            artifactFilename: 'step2_researcher_dossier.json',
            artifactCode: serializeResearcherArtifact(session.diplomat, researcher),
            passed: dipToResOk,
          },
        ],
      },
      nextForge: forge,
    };
  }

  if (session.stage === 'researcher' && session.diplomat && session.researcher) {
    const professor = runProfessorStep(session.diplomat, session.researcher);
    const resToProfOk = professor.inHandoff64 === session.researcher.handoff64;
    return {
      session: {
        ...session,
        stage: 'professor',
        professor,
        steps: [
          ...session.steps,
          {
            step: 3,
            role: 'professor',
            title: 'min_depth=3 Rubric',
            summary: `Approved L1 ${professor.slotCount} slots · L2 ${professor.stateCount} states · L3 ${professor.elementCount} Q<T> · qualia=${professor.verifiedQualiaCount}`,
            artifactTag: professor.allPassed ? 'depth=3 verified' : 'rubric failed',
            inHandoffHex64: formatHex64(professor.inHandoff64),
            handoffHex64: formatHex64(professor.handoff64),
            chainVerified: resToProfOk && professor.allPassed,
            artifactFilename: 'step3_professor_rubric.json',
            artifactCode: serializeProfessorArtifact(session.researcher, professor),
            passed: professor.allPassed,
          },
        ],
      },
      nextForge: forge,
    };
  }

  if (session.stage === 'professor' && session.diplomat && session.researcher && session.professor) {
    const built = runEngineerBuildStep(forge, session.diplomat, session.researcher, session.professor, bounds);
    return {
      session: {
        ...session,
        stage: 'complete',
        engineer: built.artifact,
        closure: built.closure,
        steps: built.trace.steps,
        spawnedHwaId: built.hwa.id,
        spawnedSymbolName: built.hwa.symbolName,
      },
      nextForge: built.nextForge,
    };
  }

  return { session, nextForge: forge };
}

/** Async step advancer: uses external search during the Diplomat → Researcher transition */
export async function advanceAmalgamPipelineStepAsync(
  session: AmalgamPipelineSession,
  forge: Fb0HwaForgeState,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS,
  searchOptions: ExternalSearchOptions = {}
): Promise<{ session: AmalgamPipelineSession; nextForge: Fb0HwaForgeState }> {
  if (session.stage === 'diplomat' && session.diplomat) {
    const researcher = await runResearcherStepAsync(session.diplomat, searchOptions);
    const dipToResOk = researcher.inHandoff64 === session.diplomat.handoff64;
    return {
      session: {
        ...session,
        stage: 'researcher',
        researcher,
        steps: [
          ...session.steps,
          {
            step: 2,
            role: 'researcher',
            title: 'Formal Spec & Base ()',
            summary: `${researcher.recommendedStructure} · ${researcher.formalSpec.baseNilDefinitions.length} base () def(s) (${researcher.formalSpec.externalSourceCount} ext/${researcher.formalSpec.fallbackCount} local) · congruence ${Math.round(researcher.formalSpec.congruenceScore01 * 100)}%`,
            artifactTag: `${researcher.facetsAnalyzed.length} facet(s) · ()=${researcher.formalSpec.baseNilDefinitions.length}`,
            inHandoffHex64: formatHex64(researcher.inHandoff64),
            handoffHex64: formatHex64(researcher.handoff64),
            chainVerified: dipToResOk,
            artifactFilename: 'step2_researcher_dossier.json',
            artifactCode: serializeResearcherArtifact(session.diplomat, researcher),
            passed: dipToResOk,
          },
        ],
      },
      nextForge: forge,
    };
  }
  return advanceAmalgamPipelineStep(session, forge, bounds);
}

/** Runs all 5 steps deterministically from user spec to mounted Amalgam HWA */
export function runHwaAmalgamPipeline(
  forge: Fb0HwaForgeState,
  rawSpec: string,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS,
  utterances?: readonly string[],
  baseDefinitions?: readonly BaseNilDefinition[]
): { session: AmalgamPipelineSession; nextForge: Fb0HwaForgeState; hwa: HwaInstance } {
  const diplomat = runDiplomatStep(rawSpec, utterances);
  const researcher = runResearcherStep(diplomat, baseDefinitions);
  const professor = runProfessorStep(diplomat, researcher);
  const built = runEngineerBuildStep(forge, diplomat, researcher, professor, bounds);

  const session: AmalgamPipelineSession = {
    spec: rawSpec.trim(),
    stage: 'complete',
    diplomat,
    researcher,
    professor,
    engineer: built.artifact,
    closure: built.closure,
    steps: built.trace.steps,
    spawnedHwaId: built.hwa.id,
    spawnedSymbolName: built.hwa.symbolName,
    error: null,
  };

  return { session, nextForge: built.nextForge, hwa: built.hwa };
}

/** Async full 5-step pipeline performing real external searches for () base definitions in Step 2 */
export async function runHwaAmalgamPipelineAsync(
  forge: Fb0HwaForgeState,
  rawSpec: string,
  bounds: Fb0Bounds = DEFAULT_FB0_BOUNDS,
  utterances?: readonly string[],
  searchOptions: ExternalSearchOptions = {}
): Promise<{ session: AmalgamPipelineSession; nextForge: Fb0HwaForgeState; hwa: HwaInstance }> {
  const diplomat = runDiplomatStep(rawSpec, utterances);
  const researcher = await runResearcherStepAsync(diplomat, searchOptions);
  const professor = runProfessorStep(diplomat, researcher);
  const built = runEngineerBuildStep(forge, diplomat, researcher, professor, bounds);

  const session: AmalgamPipelineSession = {
    spec: rawSpec.trim(),
    stage: 'complete',
    diplomat,
    researcher,
    professor,
    engineer: built.artifact,
    closure: built.closure,
    steps: built.trace.steps,
    spawnedHwaId: built.hwa.id,
    spawnedSymbolName: built.hwa.symbolName,
    error: null,
  };

  return { session, nextForge: built.nextForge, hwa: built.hwa };
}
