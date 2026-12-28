/**
 * externalBaseDefinitions.ts
 * Grounding base definitions for the `()` atom in HWA synthesis:
 *   HWA := (. HWA HWA[]) | (. ASM (. LISP ())) as ()
 *
 * Uses public, key-free, CORS-enabled Wikipedia APIs (OpenSearch + REST Summary)
 * when online, with deterministic canonical fallbacks for offline/headless runs.
 * Every definition carries explicit provenance (`wikipedia_rest`, `wikipedia_opensearch`,
 * or `canonical_fallback`) — fallback entries never fabricate URLs or claim external fetch.
 */

import { fnv1a64Str, formatHex64 } from './fb0HwaForge';

export type BaseDefinitionSource =
  | 'wikipedia_rest'
  | 'wikipedia_opensearch'
  | 'canonical_fallback';

export type BaseNilRole = 'subject' | 'predicate' | 'qualia' | 'facet';

export interface BaseNilDefinition {
  term: string;
  normalizedTerm: string;
  nilAtom: string;
  definition: string;
  source: BaseDefinitionSource;
  sourceUrl?: string;
  fetchedAtMs: number;
  role: BaseNilRole;
  digest64: string;
}

export interface ExternalSearchTermInput {
  term: string;
  role: BaseNilRole;
}

export interface ExternalSearchOptions {
  timeoutMs?: number;
  maxTerms?: number;
  fetchImpl?: typeof fetch;
  enableNetwork?: boolean;
  bypassCache?: boolean;
}

export interface NilResolutionCongruence {
  congruenceScore01: number;
  congruentWholeVerified: boolean;
  coveredPromptTerms: string[];
  uncoveredPromptTerms: string[];
  resolvedWholeSummary: string;
  baseDefDigest64: string;
}

const STOP_WORDS = new Set<string>([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'for', 'of', 'to', 'in', 'on', 'at', 'by', 'with',
  'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must', 'that', 'this', 'these', 'those',
  'it', 'its', 'my', 'your', 'our', 'their', 'me', 'you', 'we', 'us', 'them', 'i', 'im', 'am', 'let', 'lets',
  'make', 'build', 'create', 'spawn', 'generate', 'write', 'design', 'synthesize', 'please', 'want', 'need',
  'show', 'give', 'tell', 'ask', 'play', 'try', 'just', 'very', 'really', 'some', 'any', 'all', 'one', 'two',
  'hwa', 'amalgam', 'widget', 'app', 'application', 'simple', 'quick', 'small', 'new', 'custom', 'like', 'into',
  'about', 'also', 'more', 'thing', 'interface', 'ui', 'qtgrid', 'fb0', 'dev', 'engineer', 'diplomat', 'professor',
  'researcher', 'spec', 'using', 'use', 'mode', 'style', 'feel', 'feeling', 'based', 'over', 'under', 'now',
]);

const FACET_SEARCH_LABELS: Record<string, string> = {
  console_io: 'Command-line interface',
  be_entity: 'Volumetric display',
  tic_tac_toe: 'Tic-tac-toe',
  paint: 'Raster graphics editor',
  text_editor: 'Text editor',
  image_editor: 'Image editing',
  graph_calc: 'Graphing calculator',
  html_markup: 'HTML',
  platformer: 'Platformer',
  artcraft: 'Vector graphics',
  gridcraft_6nf: 'Sixth normal form',
  meshcraft: 'Mesh networking',
  nucleous: 'Quorum (distributed computing)',
  encyclopedia: 'Encyclopedia',
  custom: 'Finite-state machine',
};

const CANONICAL_BASE_DEFINITIONS: Record<string, string> = {
  'tic-tac-toe':
    'A two-player deterministic turn-based game on a 3×3 grid where players alternate marks (X and O) to achieve three in a row horizontally, vertically, or diagonally.',
  'raster graphics editor':
    'A program allowing users to create and edit pixel-based images interactively on a bounded canvas using brushes, color swatches, and stroke history.',
  paint:
    'An interactive drawing surface that maps pointer strokes and color selections onto a bounded pixel or vector canvas.',
  'text editor':
    'A program for creating and modifying plain text stored as structured lines and character buffers with cursor navigation.',
  'image editing':
    'The process of altering raster images using channel adjustments, histograms, filters, and bounded pixel intensity clamps.',
  'graphing calculator':
    'A mathematical tool capable of plotting coordinate graphs, solving equations, and visualizing functions across adjustable domains.',
  html:
    'HyperText Markup Language, the standard declarative markup language for structuring documents and visual layouts for rendering.',
  platformer:
    'An arcade game subgenre in which a player-controlled sprite navigates suspended platforms using movement, collision bounds, and jump impulses.',
  'vector graphics':
    'Geometric computer graphics defined by mathematical primitives such as points, ellipses, and curves that remain sharp across scales.',
  'sixth normal form':
    'A relational database normal form (6NF) where every relation is irreducible into smaller non-trivial join projections, supporting temporal and monotonic updates.',
  '6nf':
    'Sixth normal form (6NF), a relational structure decomposing facts into irreducible key-attribute units for clean monotonic updates.',
  'mesh networking':
    'A network topology in which nodes connect directly and cooperatively to route messages without relying on a single central hub.',
  'quorum (distributed computing)':
    'The minimum number of votes or peer acknowledgements required for a distributed system to agree on a consistent state transition.',
  encyclopedia:
    'A structured reference work organizing knowledge systematically by topic and accessible across progressive levels of detail.',
  'command-line interface':
    'A text-based interactive console accepting typed commands and natural-language input while returning structured output and history.',
  'volumetric display':
    'A graphical representation depicting entities across three or more spatial dimensions projected into a perceivable viewer surface with temporal motion.',
  'finite-state machine':
    'A mathematical model of computation consisting of a finite set of states and deterministic transitions triggered by discrete input events.',
  recursion:
    'A structural definition technique in which a whole is composed from smaller instances of itself until terminating at a well-defined base case ().',
  'fixed-point arithmetic':
    'A numerical representation storing scaled integers within strict bounds to guarantee deterministic, overflow-safe computation across hardware.',
  'lisp':
    'A family of homoiconic programming languages based on nested symbolic expressions (s-expressions) and cons pairs terminated by the empty list ().',
  'assembly language':
    'A low-level symbolic machine instruction representation providing direct correspondence to concrete execution steps and registers.',
  'framebuffer':
    'A contiguous memory region holding pixel color data representing a complete visual frame scanned out to a display surface.',
  'fun':
    'A qualium characterized by playful engagement, responsive feedback, vivid contrast, and rewarding turn-based or interactive progression.',
  'playful':
    'A qualium emphasizing lively motion, forgiving interaction rhythms, and expressive visual cues.',
  'retro':
    'A qualium evoking classic pixel/phosphor computing aesthetics with crisp geometry and disciplined palettes.',
  'crisp':
    'A qualium prioritizing high contrast, sharp edges, uncluttered layout, and immediate visual legibility.',
  'calm':
    'A qualium favoring low visual noise, smooth motion rates, balanced spacing, and gentle color contrast.',
  'bold':
    'A qualium using high-contrast accents, decisive hierarchy, and prominent interactive targets.',
  'warm':
    'A qualium anchored in amber/coral tones and inviting, approachable pacing.',
  'minimal':
    'A qualium reducing interface elements to only the essential structures required for the user goal.',
};

const definitionCache = new Map<string, BaseNilDefinition>();

export function clearExternalBaseDefinitionCache(): void {
  definitionCache.clear();
}

export function normalizeBaseTerm(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[_]+/g, ' ')
    .replace(/[^a-z0-9+\-\s()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function makeNilAtom(normalizedTerm: string): string {
  const safe = normalizedTerm.replace(/\s+/g, '-').slice(0, 28) || 'concept';
  return `(: () '${safe})`;
}

function makeDigest64(term: string, definition: string, source: BaseDefinitionSource): string {
  return formatHex64(fnv1a64Str(`${term}|${source}|${definition}`, 0x42415345n));
}

function sanitizeHttpsUrl(candidate: unknown): string | undefined {
  if (typeof candidate !== 'string') return undefined;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('https://')) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function compactSummary(text: string, maxChars = 220): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const firstSent = clean.match(/^.{40,}?[.!?](?=\s|$)/)?.[0];
  if (firstSent && firstSent.length <= maxChars) return firstSent;
  return `${clean.slice(0, maxChars - 1).trimEnd()}…`;
}

export function tokenizePromptConcepts(rawPrompt: string): string[] {
  const words = rawPrompt
    .toLowerCase()
    .replace(/[^a-z0-9\-+\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^-+|-+$/g, ''))
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

export function extractPromptBaseTerms(
  rawPrompt: string,
  subject: string,
  predicates: readonly string[],
  qualiaIds: readonly string[],
  facets: readonly string[],
  maxTerms = 4
): ExternalSearchTermInput[] {
  const out: ExternalSearchTermInput[] = [];
  const seen = new Set<string>();

  const pushUnique = (term: string, role: BaseNilRole) => {
    const norm = normalizeBaseTerm(term);
    if (!norm || norm.length < 2 || seen.has(norm)) return;
    seen.add(norm);
    out.push({ term: term.trim(), role });
  };

  // Prioritize concrete facet labels (e.g. "Tic-tac-toe", "Graphing calculator", "Sixth normal form")
  for (const facet of facets) {
    const mapped = FACET_SEARCH_LABELS[facet];
    if (mapped) pushUnique(mapped, 'facet');
    if (out.length >= maxTerms) return out;
  }

  // Include explicit subject if distinct and informative
  const subjectTokens = tokenizePromptConcepts(subject);
  if (subjectTokens.length > 0 && subjectTokens.length <= 4) {
    pushUnique(subjectTokens.join(' '), 'subject');
    if (out.length >= maxTerms) return out;
  } else {
    for (const tok of subjectTokens.slice(0, 2)) {
      pushUnique(tok, 'subject');
      if (out.length >= maxTerms) return out;
    }
  }

  // Include key concept tokens directly from the human prompt
  for (const tok of tokenizePromptConcepts(rawPrompt)) {
    pushUnique(tok, 'predicate');
    if (out.length >= maxTerms) return out;
  }

  // Include leading logical predicates / qualia if room remains
  for (const pred of predicates) {
    const cleaned = pred.replace(/_/g, ' ');
    if (!STOP_WORDS.has(cleaned.toLowerCase())) {
      pushUnique(cleaned, 'predicate');
    }
    if (out.length >= maxTerms) return out;
  }

  for (const q of qualiaIds) {
    pushUnique(q, 'qualia');
    if (out.length >= maxTerms) return out;
  }

  if (out.length === 0) {
    pushUnique('Finite-state machine', 'facet');
  }

  return out.slice(0, maxTerms);
}

export function lookupCanonicalBaseDefinition(
  term: string,
  role: BaseNilRole,
  nowMs = Date.now()
): BaseNilDefinition {
  const normalizedTerm = normalizeBaseTerm(term) || 'concept';
  let definition = CANONICAL_BASE_DEFINITIONS[normalizedTerm];

  if (!definition) {
    for (const [key, val] of Object.entries(CANONICAL_BASE_DEFINITIONS)) {
      if (normalizedTerm.includes(key) || key.includes(normalizedTerm)) {
        definition = val;
        break;
      }
    }
  }

  if (!definition) {
    definition = `Canonical base concept "${term.trim() || normalizedTerm}" grounded as a typed ${role} atom inside () so recursive HWA expansion terminates deterministically.`;
  }

  return {
    term: term.trim() || normalizedTerm,
    normalizedTerm,
    nilAtom: makeNilAtom(normalizedTerm),
    definition,
    source: 'canonical_fallback',
    fetchedAtMs: nowMs,
    role,
    digest64: makeDigest64(normalizedTerm, definition, 'canonical_fallback'),
  };
}

export function buildBaseNilDefinitionsSync(
  terms: readonly ExternalSearchTermInput[],
  nowMs = Date.now()
): BaseNilDefinition[] {
  return terms.map((item) => lookupCanonicalBaseDefinition(item.term, item.role, nowMs));
}

async function fetchJsonWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  timeoutMs: number
): Promise<unknown> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    globalThis.clearTimeout(timer);
  }
}

async function lookupWikipediaBaseDefinition(
  term: string,
  role: BaseNilRole,
  fetchImpl: typeof fetch,
  timeoutMs: number
): Promise<BaseNilDefinition | null> {
  const normalizedTerm = normalizeBaseTerm(term);
  if (!normalizedTerm) return null;

  // Step 1: Try Wikipedia OpenSearch to resolve fuzzy prompt phrases to an exact article title.
  let resolvedTitle = term.trim();
  let opensearchDesc = '';
  let opensearchUrl: string | undefined;

  try {
    const osUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
      term.trim()
    )}&limit=1&namespace=0&format=json&origin=*`;
    const osJson = await fetchJsonWithTimeout(fetchImpl, osUrl, timeoutMs);
    if (Array.isArray(osJson) && osJson.length >= 4) {
      const titles = osJson[1];
      const descs = osJson[2];
      const urls = osJson[3];
      if (Array.isArray(titles) && typeof titles[0] === 'string' && titles[0].trim()) {
        resolvedTitle = titles[0].trim();
      }
      if (Array.isArray(descs) && typeof descs[0] === 'string') {
        opensearchDesc = descs[0].trim();
      }
      if (Array.isArray(urls)) {
        opensearchUrl = sanitizeHttpsUrl(urls[0]);
      }
    }
  } catch {
    // OpenSearch failed; try direct REST Summary with the original term below.
  }

  // Step 2: Fetch clean summary extract via Wikipedia REST v1 Summary API (CORS enabled).
  try {
    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      resolvedTitle.replace(/\s+/g, '_')
    )}`;
    const sumJson = (await fetchJsonWithTimeout(fetchImpl, summaryUrl, timeoutMs)) as {
      title?: unknown;
      extract?: unknown;
      description?: unknown;
      content_urls?: { desktop?: { page?: unknown } };
    } | null;

    if (sumJson && typeof sumJson.extract === 'string' && sumJson.extract.trim().length >= 20) {
      const cleanExtract = compactSummary(sumJson.extract);
      const sourceUrl = sanitizeHttpsUrl(sumJson.content_urls?.desktop?.page) ?? opensearchUrl;
      return {
        term: typeof sumJson.title === 'string' && sumJson.title.trim() ? sumJson.title.trim() : resolvedTitle,
        normalizedTerm,
        nilAtom: makeNilAtom(normalizedTerm),
        definition: cleanExtract,
        source: 'wikipedia_rest',
        sourceUrl,
        fetchedAtMs: Date.now(),
        role,
        digest64: makeDigest64(normalizedTerm, cleanExtract, 'wikipedia_rest'),
      };
    }
  } catch {
    // Fall through to OpenSearch description if present.
  }

  if (opensearchDesc.length >= 20) {
    const cleanDesc = compactSummary(opensearchDesc);
    return {
      term: resolvedTitle,
      normalizedTerm,
      nilAtom: makeNilAtom(normalizedTerm),
      definition: cleanDesc,
      source: 'wikipedia_opensearch',
      sourceUrl: opensearchUrl,
      fetchedAtMs: Date.now(),
      role,
      digest64: makeDigest64(normalizedTerm, cleanDesc, 'wikipedia_opensearch'),
    };
  }

  return null;
}

export async function fetchExternalBaseDefinitions(
  terms: readonly ExternalSearchTermInput[],
  options: ExternalSearchOptions = {}
): Promise<BaseNilDefinition[]> {
  const maxTerms = options.maxTerms ?? 4;
  const timeoutMs = options.timeoutMs ?? 3500;
  const enableNetwork = options.enableNetwork !== false;
  const fetchImpl = options.fetchImpl ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch : undefined);
  const bounded = terms.slice(0, maxTerms);

  const results = await Promise.all(
    bounded.map(async (item): Promise<BaseNilDefinition> => {
      const norm = normalizeBaseTerm(item.term);
      const cacheKey = `${item.role}:${norm}`;

      if (!options.bypassCache && definitionCache.has(cacheKey)) {
        return definitionCache.get(cacheKey)!;
      }

      if (enableNetwork && fetchImpl) {
        const external = await lookupWikipediaBaseDefinition(item.term, item.role, fetchImpl, timeoutMs);
        if (external) {
          definitionCache.set(cacheKey, external);
          return external;
        }
      }

      const fallback = lookupCanonicalBaseDefinition(item.term, item.role);
      if (enableNetwork && !fetchImpl) {
        return fallback;
      }
      // Do not cache transient network failures indefinitely so a later online turn can retry.
      return fallback;
    })
  );

  return results;
}

export function computeNilResolutionCongruence(
  humanPrompt: string,
  definitions: readonly BaseNilDefinition[],
  resolvedWholeExpr: string,
  resolvesToNil: boolean
): NilResolutionCongruence {
  const promptTokens = tokenizePromptConcepts(humanPrompt);
  const corpus = definitions
    .map((d) => `${d.term} ${d.normalizedTerm} ${d.definition}`)
    .join(' ')
    .toLowerCase();

  const coveredPromptTerms: string[] = [];
  const uncoveredPromptTerms: string[] = [];

  for (const tok of promptTokens) {
    const stem = tok.length > 5 ? tok.slice(0, 5) : tok;
    if (corpus.includes(tok) || corpus.includes(stem)) {
      coveredPromptTerms.push(tok);
    } else {
      uncoveredPromptTerms.push(tok);
    }
  }

  const coverageRatio =
    promptTokens.length === 0
      ? definitions.length > 0
        ? 1
        : 0
      : coveredPromptTerms.length / promptTokens.length;

  const defRichness =
    definitions.length === 0
      ? 0
      : definitions.reduce((acc, d) => acc + (d.definition.trim().length >= 30 ? 1 : 0.5), 0) /
        definitions.length;

  const nilBonus = resolvesToNil ? 0.15 : 0;
  const rawScore = coverageRatio * 0.6 + defRichness * 0.25 + nilBonus;
  const congruenceScore01 = Math.max(0, Math.min(1, Number(rawScore.toFixed(3))));

  const externalCount = definitions.filter((d) => d.source !== 'canonical_fallback').length;
  const headTerm = definitions[0]?.term ?? (humanPrompt.trim() || 'HWA');
  const termList = definitions.map((d) => `${d.term} [${d.nilAtom}]`).join(' · ');

  const resolvedWholeSummary =
    definitions.length > 0
      ? `Resolved ${resolvedWholeExpr} → () as a congruent whole for "${humanPrompt.trim()}": anchored in ${headTerm} (${definitions.length} base () def${definitions.length === 1 ? '' : 's'}, ${externalCount} external) — ${termList}.`
      : `Resolved ${resolvedWholeExpr} → () for "${humanPrompt.trim()}".`;

  const baseDefDigest64 = formatHex64(
    definitions.reduce(
      (acc, d) => fnv1a64Str(`${acc.toString(16)}|${d.digest64}`, 0x4e494c36n),
      fnv1a64Str(humanPrompt.trim(), 0x4e494c30n)
    )
  );

  return {
    congruenceScore01,
    congruentWholeVerified: definitions.length > 0 && resolvesToNil && congruenceScore01 >= 0.4,
    coveredPromptTerms,
    uncoveredPromptTerms,
    resolvedWholeSummary,
    baseDefDigest64,
  };
}
