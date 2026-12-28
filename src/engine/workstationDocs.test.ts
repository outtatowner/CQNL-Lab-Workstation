import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CAPABILITY_DOMAINS, createCapabilities } from './capabilities.ts';
import {
  ARCHITECTURE_FUNCTION_DOCS,
  CAPABILITY_ANNOTATIONS,
  DOMAIN_DOCS,
  GLOSSARY_TERMS,
  getCapabilityDoc,
  renderCompanionMarkdown,
} from './workstationDocs.ts';
import {
  AUDIENCE_LEVELS,
  ENCYCLOPEDIA_COMPONENTS,
  getAudienceLevel,
  getEncyclopediaComponent,
  renderEncyclopediaMarkdown,
} from './encyclopediaDocs.ts';
import {
  buildDeepEncyclopediaDepth3Spec,
  computeEncyclopediaHwaStats,
  emitEncyclopediaHwaFullMarkdown,
  getEncyclopediaHwaPayload,
  queryEncyclopediaHwa,
} from './encyclopediaHwaDeep.ts';

describe('workstationDocs Document Companion', () => {
  it('annotates 100% of the 128 ebbe_* capability organs and all 10 domains', () => {
    const caps = createCapabilities();
    assert.equal(caps.length, 128);

    for (const d of CAPABILITY_DOMAINS) {
      assert.ok(DOMAIN_DOCS[d]?.title.length > 0, `missing title for domain ${d}`);
      assert.ok(DOMAIN_DOCS[d]?.summary.length > 0, `missing summary for domain ${d}`);
      assert.ok(DOMAIN_DOCS[d]?.mentalModel.length > 0, `missing mentalModel for domain ${d}`);
    }

    for (const cap of caps) {
      const exact = CAPABILITY_ANNOTATIONS[cap.id];
      assert.ok(exact, `missing explicit annotation for ${cap.id}`);
      assert.ok(exact.summary.length > 10, `empty summary for ${cap.id}`);
      assert.ok(exact.whyItMatters.length > 10, `empty whyItMatters for ${cap.id}`);
      const doc = getCapabilityDoc(cap);
      assert.equal(doc.summary, exact.summary);
    }
  });

  it('provides unique function docs, glossary entries, and clean Markdown export', () => {
    assert.ok(ARCHITECTURE_FUNCTION_DOCS.length >= 20);
    const fnNames = new Set(ARCHITECTURE_FUNCTION_DOCS.map((f) => `${f.module}:${f.name}`));
    assert.equal(fnNames.size, ARCHITECTURE_FUNCTION_DOCS.length);

    assert.ok(GLOSSARY_TERMS.length >= 8);
    const md = renderCompanionMarkdown();
    assert.ok(md.includes('# CQNL Workstation — Document Companion'));
    assert.ok(md.includes('`ebbe_core`'));
    assert.ok(md.includes('`parseHumanLanguageSpec'));
    assert.ok(md.includes('min_depth = 3'));
  });

  it('populates complete 6×6 encyclopedia := HWA teaching matrix and exports Markdown', () => {
    assert.equal(AUDIENCE_LEVELS.length, 6);
    assert.deepEqual(
      AUDIENCE_LEVELS.map((l) => l.id),
      ['jk', 'gs', 'hs', 'college', 'layman', 'academic']
    );
    assert.equal(ENCYCLOPEDIA_COMPONENTS.length, 6);
    assert.deepEqual(
      ENCYCLOPEDIA_COMPONENTS.map((c) => c.id),
      ['standing_wave', 'be100', 'fourdos', 'hwa', 'dual_holon', 'pipeline']
    );

    let cellCount = 0;
    for (const comp of ENCYCLOPEDIA_COMPONENTS) {
      assert.equal(getEncyclopediaComponent(comp.id).title, comp.title);
      for (const lvl of AUDIENCE_LEVELS) {
        assert.equal(getAudienceLevel(lvl.id).label, lvl.label);
        const cell = comp.levels[lvl.id];
        assert.ok(cell.headline.length > 5, `short headline for ${comp.id}/${lvl.id}`);
        assert.ok(cell.explanation.length > 20, `short explanation for ${comp.id}/${lvl.id}`);
        assert.ok(cell.analogyOrFormula.length > 8, `short analogy/formula for ${comp.id}/${lvl.id}`);
        assert.ok(cell.tryIt.length > 8, `short tryIt for ${comp.id}/${lvl.id}`);
        cellCount += 1;
      }
    }
    assert.equal(cellCount, 36);

    const md = renderEncyclopediaMarkdown();
    assert.ok(md.includes('encyclopedia := HWA'));
    assert.ok(md.includes('## Standing Wave'));
    assert.ok(md.includes('## BE-1.0.0'));
    assert.ok(md.includes('## 4dOS'));
    assert.ok(md.includes('### JK / Early'));
    assert.ok(md.includes('### Academic'));
  });

  it('ports entire matrix + 10 domains + 128 organs + functions + glossary into deep encyclopedia HWA', () => {
    const payload = getEncyclopediaHwaPayload();
    assert.equal(payload.matrixCells.length, 36);
    assert.equal(payload.domains.length, 10);
    assert.equal(payload.organs.length, 128);
    assert.ok(payload.functions.length >= 20);
    assert.ok(payload.glossary.length >= 8);
    assert.ok(payload.payloadBytes > 40000);
    assert.ok(payload.docDigest64.startsWith('0x'));

    const d3 = buildDeepEncyclopediaDepth3Spec();
    const stats = computeEncyclopediaHwaStats(d3);
    assert.equal(stats.totalSlots, 45);
    assert.equal(stats.totalFsmStates, 9);
    assert.equal(stats.totalTransitions, 16);
    assert.equal(stats.totalElements, 51);
    assert.equal(stats.uniqueQtTypes.length, 13);

    const qRes = queryEncyclopediaHwa({ search: 'BAN3', domain: 'core' });
    assert.ok(qRes.cells.length >= 1);
    assert.ok(qRes.functions.length >= 1);
    assert.ok(qRes.totalMatches > 0);

    const fullMd = emitEncyclopediaHwaFullMarkdown(d3);
    assert.ok(fullMd.includes('# encyclopedia := HWA — Full Deep Q<T> Architecture & Data Port'));
    assert.ok(fullMd.includes('128 ebbe_* Organs'));
    assert.ok(fullMd.includes('Core Engine Functions'));
    assert.ok(fullMd.includes('Glossary'));
  });
});
