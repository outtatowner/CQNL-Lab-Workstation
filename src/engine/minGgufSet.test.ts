import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Q8_BAN3 } from './cqnlMath.ts';
import { createDualHolonState } from './stormRedux.ts';
import {
  createDesktopHwaForgeState,
  createInitialHwaForgeState,
  moveHwa,
  resizeHwa,
  tileHwasOnFb0,
} from './fb0HwaForge.ts';
import {
  AI_STUDIO_ENVELOPE,
  GGUF_CATALOG,
  GGUF_PROFILES,
  MIN_GGUF_SET,
  MIN_GGUF_TOTAL_MB,
  MIN_GGUF_TOTAL_TENSORS,
  populateGgufProfile,
  populateMinGgufSet,
  processFb0ConsoleInput,
  createInitialConsoleMessages,
} from './minGgufSet.ts';

describe('minGgufSet, 4dOS specialist profiles & console HWA', () => {
  it('defines minimum 3-shard set and 7-shard 4dOS catalog fitting inside AI Studio ceiling', () => {
    assert.equal(MIN_GGUF_SET.length, 3);
    assert.equal(MIN_GGUF_TOTAL_MB, 488);
    assert.ok(MIN_GGUF_TOTAL_TENSORS > 150);
    assert.equal(GGUF_CATALOG.length, 7);
    assert.equal(GGUF_PROFILES.length, 4);

    const maxTotalMB = GGUF_CATALOG.reduce((acc, s) => acc + s.sizeMB, 0);
    assert.ok(maxTotalMB < AI_STUDIO_ENVELOPE.safeGgufBudgetMB);
  });

  it('populates sweet_spot and max_4dos profiles without touching frozen Infinity RO', () => {
    const dh = createDualHolonState();
    const infHashBefore = dh.infinity.lastHash;

    const sweet = populateGgufProfile(dh, 'sweet_spot');
    assert.equal(sweet.profileId, 'sweet_spot');
    assert.equal(sweet.mountedShardIds.length, 5);
    assert.equal(sweet.diplomatReady, true);
    assert.equal(sweet.engineerReady, true);
    assert.equal(sweet.swrastReady, true);
    assert.equal(sweet.fourDosReady, true);
    assert.equal(dh.infinity.lastHash, infHashBefore);
    assert.equal(dh.infinity.mapping, 'RO');

    const max = populateGgufProfile(dh, 'max_4dos');
    assert.equal(max.mountedShardIds.length, 7);
    assert.equal(max.rhetoricReady, true);
    assert.equal(max.qtWasmReady, true);

    const min = populateMinGgufSet(dh);
    assert.equal(min.mountedShardIds.length, 3);
    for (let i = 0; i < dh.frontal.weightsQ8.length; i++) {
      assert.ok(dh.frontal.weightsQ8[i] >= -Q8_BAN3 && dh.frontal.weightsQ8[i] <= Q8_BAN3);
    }
  });

  it('mounts TEXT_IO_CONSOLE as a screen-sized HWA and clamps move/resize/tile to bounds', () => {
    const bounds = { w: 1440, h: 844 };
    let forge = createDesktopHwaForgeState(bounds);
    const consoleHwa = forge.hwas.find((h) => h.archetype === 'console_io')!;
    assert.ok(consoleHwa);
    assert.equal(consoleHwa.slot, 0);
    assert.ok(consoleHwa.x + consoleHwa.w <= bounds.w);
    assert.ok(consoleHwa.y + consoleHwa.h <= bounds.h);

    forge = moveHwa(forge, consoleHwa.id, 9999, 9999, bounds);
    const moved = forge.hwas.find((h) => h.id === consoleHwa.id)!;
    assert.equal(moved.x, bounds.w - moved.w);
    assert.equal(moved.y, bounds.h - moved.h);

    forge = resizeHwa(forge, consoleHwa.id, 200, 120, bounds);
    const resized = forge.hwas.find((h) => h.id === consoleHwa.id)!;
    assert.ok(resized.w >= 320 && resized.h >= 240);

    forge = tileHwasOnFb0(forge, bounds);
    for (const h of forge.hwas) {
      assert.ok(h.x >= 0 && h.y >= 0);
      assert.ok(h.x + h.w <= bounds.w);
      assert.ok(h.y + h.h <= bounds.h);
    }
  });

  it('routes Diplomat conversation, /profile switches, /4dos, and Engineer HWA emit', () => {
    const dh = createDualHolonState();
    const status = populateGgufProfile(dh, 'sweet_spot');
    const forge = createInitialHwaForgeState();
    const boot = createInitialConsoleMessages(forge, status);
    assert.equal(boot.length, 3);

    const r1 = processFb0ConsoleInput('Can you explain gravity simply?', 'auto', forge, 0, { ggufStatus: status });
    assert.equal(r1.speaker, 'diplomat');
    assert.ok(r1.reply.toLowerCase().includes('mass'));

    const p = processFb0ConsoleInput('/profile max_4dos', 'auto', forge, 1, { ggufStatus: status });
    assert.equal(p.requestedProfileId, 'max_4dos');

    const info = processFb0ConsoleInput('/4dos', 'auto', forge, 2, { ggufStatus: status });
    assert.ok(info.reply.includes('Quadbit/6NF'));

    const res = processFb0ConsoleInput('make a simple mario game', 'auto', forge, 3, {
      bounds: { w: 1440, h: 844 },
      ggufStatus: status,
    });
    assert.equal(res.speaker, 'engineer');
    assert.ok(res.pipelineSteps && res.pipelineSteps.length === 3);
    assert.deepEqual(
      res.pipelineSteps.map((s) => s.speaker),
      ['diplomat', 'researcher', 'professor']
    );
    assert.ok(res.emittedCode && res.emittedCode.includes('0x00007000'));
    assert.ok(res.emittedCode && res.emittedCode.includes('min_depth = 3'));
    assert.ok(res.reply.includes('SwRast/Ray4 linked'));

    const d3 = processFb0ConsoleInput('/depth3', 'auto', res.nextForge, 4, { ggufStatus: status });
    assert.equal(d3.speaker, 'professor');
    assert.ok(d3.reply.includes('min_depth=3'));
    assert.ok(d3.reply.includes('valid=YES'));

    const q = processFb0ConsoleInput('HWA <>', 'auto', res.nextForge, 5, { ggufStatus: status });
    assert.equal(q.speaker, 'engineer');
    assert.ok(q.reply.includes('Answer set for HWA <>'));
    assert.ok(q.reply.includes('0x1F OK'));
    assert.equal(q.codeLang, 'lisp');
    assert.ok(q.emittedCode && q.emittedCode.includes('answer-set'));

    const lispEmit = processFb0ConsoleInput('/emit lisp', 'auto', res.nextForge, 6, { ggufStatus: status });
    assert.equal(lispEmit.codeLang, 'lisp');
    assert.ok(lispEmit.emittedFilename && lispEmit.emittedFilename.endsWith('.lisp'));

    const asmEmit = processFb0ConsoleInput('/emit asm', 'auto', res.nextForge, 7, { ggufStatus: status });
    assert.equal(asmEmit.codeLang, 'asm');
    assert.ok(asmEmit.emittedFilename && asmEmit.emittedFilename.endsWith('.asm'));
  });

  it('remembers multi-turn logical && definable qualia specs and routes typo handoff to Engineer', () => {
    const dh = createDualHolonState();
    const status = populateGgufProfile(dh, 'sweet_spot');
    const forge = createInitialHwaForgeState();
    const bounds = { w: 1440, h: 844 };

    const t1 = processFb0ConsoleInput("let's play a simple game of tic-tac-toe", 'auto', forge, 0, {
      bounds,
      ggufStatus: status,
      specHistory: [],
    });
    assert.equal(t1.speaker, 'diplomat');
    assert.ok(t1.reply.includes('logical[tic_tac_toe]'));
    assert.equal(t1.nextSpecHistory?.length, 1);

    const t2 = processFb0ConsoleInput('fun interface', 'auto', t1.nextForge, t1.nextTurnCount, {
      bounds,
      ggufStatus: status,
      specHistory: t1.nextSpecHistory,
    });
    assert.equal(t2.speaker, 'diplomat');
    assert.ok(t2.reply.includes('fun'));
    assert.ok(t2.reply.toLowerCase().includes('#f472b6'));
    assert.equal(t2.nextSpecHistory?.length, 2);

    const specCheck = processFb0ConsoleInput('/spec', 'auto', t2.nextForge, t2.nextTurnCount, {
      bounds,
      ggufStatus: status,
      specHistory: t2.nextSpecHistory,
    });
    assert.equal(specCheck.speaker, 'diplomat');
    assert.ok(specCheck.reply.includes('logical[tic_tac_toe]'));
    assert.ok(specCheck.reply.includes('fun'));

    // Exact typo from user session: "ask the engineert"
    const t3 = processFb0ConsoleInput('ask the engineert', 'auto', t2.nextForge, specCheck.nextTurnCount, {
      bounds,
      ggufStatus: status,
      specHistory: t2.nextSpecHistory,
    });
    assert.equal(t3.speaker, 'engineer');
    assert.ok(t3.spawnedHwaSymbol?.includes('TIC_TAC_TOE'));
    assert.equal(t3.nextSpecHistory?.length, 0);
    const built = t3.nextForge.hwas.find((h) => h.symbolName === t3.spawnedHwaSymbol)!;
    assert.equal(built.archetype, 'tic_tac_toe');
    assert.ok(built.humanLanguage?.qualia.some((q) => q.id === 'fun'));

    // Verify "Make hwa" also compiles accumulated spec instead of generic [custom]
    const t4 = processFb0ConsoleInput('Make hwa', 'auto', t2.nextForge, t2.nextTurnCount, {
      bounds,
      ggufStatus: status,
      specHistory: t2.nextSpecHistory,
    });
    assert.equal(t4.speaker, 'engineer');
    assert.ok(t4.spawnedHwaSymbol?.includes('TIC_TAC_TOE'));
    assert.equal(t4.nextSpecHistory?.length, 0);

    // Every step (Diplomat, Researcher, Professor) must expose viewable JSON artifacts + linked handoff hashes
    assert.equal(t4.pipelineSteps?.length, 3);
    const [sDip, sRes, sProf] = t4.pipelineSteps!;
    assert.equal(sDip.codeLang, 'json');
    assert.equal(sDip.emittedFilename, 'step1_diplomat_brief.json');
    assert.ok(sDip.emittedCode && sDip.emittedCode.includes('board(3x3)'));
    assert.equal(sRes.emittedFilename, 'step2_researcher_dossier.json');
    assert.equal(sRes.stepHandoffIn, sDip.stepHandoffOut);
    assert.equal(sProf.emittedFilename, 'step3_professor_rubric.json');
    assert.equal(sProf.stepHandoffIn, sRes.stepHandoffOut);
    assert.equal(t4.stepHandoffIn, sProf.stepHandoffOut);
    assert.equal(t4.chainVerified, true);
    assert.equal(sDip.chainVerified, true);
    assert.equal(sRes.chainVerified, true);
    assert.equal(sProf.chainVerified, true);
    assert.ok(t4.reply.includes('CHAIN OK'));
  });

  it('supports /resolve unwinding to () and recloses ring on /clear with I/O wired to console_io', () => {
    const dh = createDualHolonState();
    const status = populateGgufProfile(dh, 'sweet_spot');
    const bounds = { w: 1280, h: 780 };
    const forge = createDesktopHwaForgeState(bounds);
    const consoleId = forge.hwas.find((h) => h.archetype === 'console_io')!.id;

    const resResolve = processFb0ConsoleInput('/resolve', 'auto', forge, 0, {
      bounds,
      ggufStatus: status,
    });
    assert.equal(resResolve.speaker, 'engineer');
    assert.ok(resResolve.reply.includes('AllResolvedToNil: YES'));
    assert.ok(resResolve.reply.includes('()'));
    const consoleAfterResolve = resResolve.nextForge.hwas.find((h) => h.id === consoleId)!;
    assert.ok(consoleAfterResolve.io.inbox.some((e) => e.type === 'query'));

    const resClear = processFb0ConsoleInput('/clear', 'auto', resResolve.nextForge, 1, {
      bounds,
      ggufStatus: status,
    });
    assert.equal(resClear.nextForge.hwas.length, 1);
    assert.equal(resClear.nextForge.hwas[0].id, consoleId);
    assert.equal(resClear.nextForge.hwas[0].additiveStack.stackSize, 1);
    assert.equal(resClear.nextForge.hwas[0].additiveStack.expr, '(. H1 ())');
  });
});
