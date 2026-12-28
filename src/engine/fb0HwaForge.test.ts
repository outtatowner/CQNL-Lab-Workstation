import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  FB0_W,
  FB0_H,
  HWA_BAN3_Q8,
  HWA_BAN3_Q16,
  HWA_NIL_64,
  HWA_PRESETS,
  O_EBBE_BUNDLE_STATS,
  STAGE_HWA_ALL,
  TAG_HWA_ASM_LISP,
  classifyHwaArchetype,
  cons64,
  createDesktopHwaForgeState,
  createInitialHwaForgeState,
  generateHwaOnFb0,
  recombineHwas,
  stepHwaForge,
  moveHwa,
  tileHwasOnFb0,
  removeHwa,
  clearAllHwas,
  clearNonConsoleHwas,
  cycleHwaFocus,
  dispatchHwaIoEvent,
  emitHwaBundleCode,
  getHwaControlRects,
  hitTestHwaWindowAction,
  queryHwaAnswerSet,
  resolveHwaToNil,
  resolveHwaStackRecursive,
  sumInt16Recursive,
  toggleHwaMaximized,
  validateHwaDepth3,
  HWA_MIN_DEPTH,
  runFb0HwaSelfTest,
} from './fb0HwaForge.ts';
import {
  advanceAmalgamPipelineStep,
  createAmalgamPipelineSession,
  runHwaAmalgamPipeline,
} from './hwaAmalgamPipeline.ts';
import {
  extractQualiaDefinitions,
  isQualiaOnlyUtterance,
  parseHumanLanguageSpec,
} from './humanLanguageSpec.ts';

describe('fb0HwaForge engine', () => {
  it('seeds HOLON_1 on slot 0 and keeps bundle provenance honest', () => {
    const state = createInitialHwaForgeState();
    assert.equal(O_EBBE_BUNDLE_STATS.nonMetaLines, 0);
    assert.equal(O_EBBE_BUNDLE_STATS.skippedBinary, 15206);
    assert.equal(O_EBBE_BUNDLE_STATS.hwaPathCount, 199);
    assert.ok(state.hwas.some((h) => h.slot === 0 && h.symbolName === 'HOLON_HWA__PAINT'));
    assert.ok(HWA_PRESETS.length >= 8);
  });

  it('classifies free-text intents into canonical HOLON_HWA__* archetypes', () => {
    assert.equal(classifyHwaArchetype('sprite mario platformer').archetype, 'platformer');
    assert.equal(classifyHwaArchetype('plot sine wave calculator').archetype, 'graph_calc');
    assert.equal(classifyHwaArchetype('6NF relational grid table').archetype, 'gridcraft_6nf');
    assert.equal(classifyHwaArchetype('html markup split view').archetype, 'html_markup');
    assert.equal(classifyHwaArchetype('quorum nucleous ring').archetype, 'nucleous');
    assert.equal(classifyHwaArchetype('quantum compass widget').archetype, 'custom');
  });

  it('clamps all Q8 weights and Q16 energy strictly within BAN3 bounds', () => {
    let state = createInitialHwaForgeState();
    state = generateHwaOnFb0(state, 'mario platformer');
    state = generateHwaOnFb0(state, 'text editor buffer');
    for (let i = 0; i < 40; i++) {
      state = stepHwaForge(state, i % 2 === 0 ? 0x00020000 : -0x00020000);
    }
    for (const hwa of state.hwas) {
      for (let i = 0; i < hwa.weightsQ8.length; i++) {
        assert.ok(hwa.weightsQ8[i] >= -HWA_BAN3_Q8 && hwa.weightsQ8[i] <= HWA_BAN3_Q8);
      }
      assert.ok(Math.abs(hwa.energyQ16) <= HWA_BAN3_Q16);
    }
    assert.equal(runFb0HwaSelfTest(state).allPassed, true);
  });

  it('recombines two distinct HWAs into AUTOPOIETIC_HOLON_HWA__* with blended seals', () => {
    let state = createInitialHwaForgeState();
    assert.ok(state.hwas.length >= 2);
    const a = state.hwas[0];
    const b = state.hwas[1];
    state = recombineHwas(state, a.id, b.id);
    const child = state.hwas[state.hwas.length - 1];
    assert.ok(child.symbolName.startsWith('AUTOPOIETIC_HOLON_HWA__'));
    assert.ok(child.symbolName.endsWith('_RECOMBINED'));
    assert.deepEqual(child.parentSeals, [a.seal, b.seal]);
    for (let i = 0; i < child.weightsQ8.length; i++) {
      assert.equal(child.weightsQ8[i], (a.weightsQ8[i] + b.weightsQ8[i]) >> 1);
    }
  });

  it('tiles and moves HWAs strictly inside 384x384 /dev/fb0 bounds', () => {
    let state = createInitialHwaForgeState();
    state = generateHwaOnFb0(state, 'artcraft');
    state = generateHwaOnFb0(state, 'meshcraft');
    state = tileHwasOnFb0(state);
    for (const h of state.hwas) {
      assert.ok(h.x >= 0 && h.y >= 0);
      assert.ok(h.x + h.w <= FB0_W);
      assert.ok(h.y + h.h <= FB0_H);
    }
    const target = state.hwas[0];
    state = moveHwa(state, target.id, 9999, -500);
    const moved = state.hwas.find((h) => h.id === target.id)!;
    assert.equal(moved.x, FB0_W - moved.w);
    assert.equal(moved.y, 0);
  });

  it('emits freestanding C++20, organ HPP, and TS code referencing BAN3 and /dev/fb0', () => {
    const state = createInitialHwaForgeState();
    const hwa = state.hwas[0];
    const cpp = emitHwaBundleCode(hwa, 'cpp');
    const hpp = emitHwaBundleCode(hwa, 'hpp');
    const ts = emitHwaBundleCode(hwa, 'ts');
    assert.ok(cpp.includes('0x00007000'));
    assert.ok(cpp.includes('fb0'));
    assert.ok(hpp.includes('0x9E3Cu'));
    assert.ok(hpp.includes('MAGIC_HWA_FB0'));
    assert.ok(ts.includes('0x00007000'));
    assert.ok(ts.includes('384, 384'));
  });

  it('removes individual HWAs and clears the forge cleanly', () => {
    let state = createInitialHwaForgeState();
    const firstId = state.hwas[0].id;
    state = removeHwa(state, firstId);
    assert.ok(!state.hwas.some((h) => h.id === firstId));
    state = clearAllHwas(state);
    assert.equal(state.hwas.length, 0);
    assert.equal(state.activeHwaId, null);
    assert.equal(runFb0HwaSelfTest(state).allPassed, true);
  });

  it('closes HWA := (. HWA HWA[]) && (. ASM (. LISP ())) as (. factum datum) with stage 0x1F', () => {
    const d1 = cons64(0x1111n, 0x2222n, TAG_HWA_ASM_LISP);
    const d2 = cons64(0x1111n, 0x2222n, TAG_HWA_ASM_LISP);
    assert.equal(d1, d2);
    assert.notEqual(d1, 0n);

    let state = createInitialHwaForgeState();
    const ringBefore = state.hwas[0].algebra.ringArray64;
    for (const h of state.hwas) {
      assert.equal(h.algebra.stageMask, STAGE_HWA_ALL);
      assert.equal(h.algebra.verified, true);
      assert.notEqual(h.algebra.asmPole64, 0n);
      assert.notEqual(h.algebra.lispTail64, 0n);
      assert.notEqual(h.algebra.factumDatum64, 0n);
      assert.notEqual(h.algebra.ringPair64, 0n);
      assert.equal(h.algebra.factum.weightSumQ8, sumInt16Recursive(h.weightsQ8, 0));
    }

    state = generateHwaOnFb0(state, 'artcraft');
    assert.notEqual(state.hwas[0].algebra.ringArray64, ringBefore);
    assert.equal(state.hwas[0].algebra.ringArray64, state.hwas[state.hwas.length - 1].algebra.ringArray64);

    const asm = emitHwaBundleCode(state.hwas[0], 'asm');
    const lisp = emitHwaBundleCode(state.hwas[0], 'lisp');
    assert.ok(asm.includes('FACTUM_ASM64'));
    assert.ok(asm.includes('_add_rec'));
    assert.ok(lisp.includes('hwa-add-rec'));
    assert.ok(lisp.includes('#x00007000'));
  });

  it('evaluates query HWA <> via recursive addition terminating at base case ()', () => {
    let state = createInitialHwaForgeState();
    state = generateHwaOnFb0(state, 'text_editor');
    state = stepHwaForge(state, 0x00003000);

    const all = queryHwaAnswerSet(state, 'HWA <>');
    assert.equal(all.baseCaseReached, true);
    assert.equal(all.reduction.count, state.hwas.length);
    assert.equal(all.trace.length, state.hwas.length);
    assert.equal(all.equationChecks.allVerified, true);
    assert.equal(all.equationChecks.recursiveAddIdentity, true);

    const expectedEnergy = state.hwas.reduce((acc, h) => acc + h.energyQ16, 0);
    const expectedTicks = state.hwas.reduce((acc, h) => acc + h.tickCount, 0);
    assert.equal(all.reduction.energySumQ16, expectedEnergy);
    assert.equal(all.reduction.tickSum, expectedTicks);
    assert.ok(all.sExpr.includes('answer-set'));

    const slot0 = queryHwaAnswerSet(state, 'HWA <slot:0>');
    assert.equal(slot0.reduction.count, 1);
    assert.equal(slot0.entries[0].slot, 0);

    const empty = queryHwaAnswerSet(clearAllHwas(state), 'HWA <>');
    assert.equal(empty.reduction.count, 0);
    assert.equal(empty.reduction.energySumQ16, 0);
    assert.equal(empty.reduction.weightSumQ8, 0);
    assert.equal(empty.reduction.ringCons64, 0n);
    assert.equal(empty.baseCaseReached, true);
    assert.equal(empty.equationChecks.recursiveAddIdentity, true);
  });

  it('maps standard windowing toolkit hit zones, maximize/restore, focus cycle, and close', () => {
    let state = createInitialHwaForgeState();
    const hwa = state.hwas[0];
    const rects = getHwaControlRects(hwa);

    assert.equal(hitTestHwaWindowAction(hwa, rects.closeBtn.x + 2, rects.closeBtn.y + 2).zone, 'close');
    assert.equal(hitTestHwaWindowAction(hwa, rects.maximizeBtn.x + 2, rects.maximizeBtn.y + 2).zone, 'maximize');
    assert.equal(hitTestHwaWindowAction(hwa, rects.minimizeBtn.x + 2, rects.minimizeBtn.y + 2).zone, 'minimize');
    assert.equal(hitTestHwaWindowAction(hwa, hwa.x + 12, hwa.y + 8).zone, 'title_bar');
    assert.ok(rects.resizeBr);
    assert.equal(hitTestHwaWindowAction(hwa, rects.resizeBr.x + 4, rects.resizeBr.y + 4).zone, 'resize_br');
    assert.equal(hitTestHwaWindowAction(hwa, rects.body.x + 20, rects.body.y + 20).zone, 'body');
    assert.equal(hitTestHwaWindowAction(hwa, hwa.x - 10, hwa.y - 10).zone, 'none');

    const orig = { x: hwa.x, y: hwa.y, w: hwa.w, h: hwa.h };
    state = toggleHwaMaximized(state, hwa.id);
    const maxd = state.hwas.find((h) => h.id === hwa.id)!;
    assert.equal(maxd.io.maximized, true);
    assert.deepEqual(maxd.io.restoreRect, orig);
    assert.ok(maxd.w > orig.w);

    state = toggleHwaMaximized(state, hwa.id);
    const rest = state.hwas.find((h) => h.id === hwa.id)!;
    assert.equal(rest.io.maximized, false);
    assert.equal(rest.x, orig.x);
    assert.equal(rest.y, orig.y);
    assert.equal(rest.w, orig.w);
    assert.equal(rest.h, orig.h);

    const prevActive = state.activeHwaId;
    state = cycleHwaFocus(state);
    assert.notEqual(state.activeHwaId, prevActive);

    const closeRes = dispatchHwaIoEvent(state, hwa.id, { type: 'close' });
    assert.equal(closeRes.reply?.action, 'wm_close');
    assert.ok(!closeRes.state.hwas.some((h) => h.id === hwa.id));
  });

  it('captures click/key/input/wheel bi-directionally into HWA inbox/outbox and keeps algebra 0x1F', () => {
    let state = createInitialHwaForgeState();
    const paint = state.hwas.find((h) => h.archetype === 'paint')!;
    const rSwatch = dispatchHwaIoEvent(state, paint.id, { type: 'click', localX: 6, localY: 20 });
    state = rSwatch.state;
    assert.equal(rSwatch.reply?.action, 'paint_swatch');
    const rStroke = dispatchHwaIoEvent(state, paint.id, { type: 'click', localX: 60, localY: 40 });
    state = rStroke.state;
    assert.equal(rStroke.reply?.action, 'paint_stroke');
    assert.equal(state.hwas.find((h) => h.id === paint.id)!.io.strokes.length, 1);

    state = generateHwaOnFb0(state, 'text_editor');
    const ed = state.hwas.find((h) => h.archetype === 'text_editor')!;
    state = dispatchHwaIoEvent(state, ed.id, { type: 'input', text: 'HI' }).state;
    state = dispatchHwaIoEvent(state, ed.id, { type: 'key_down', key: '!' }).state;
    state = dispatchHwaIoEvent(state, ed.id, { type: 'key_down', key: 'Backspace' }).state;
    const enterRes = dispatchHwaIoEvent(state, ed.id, { type: 'key_down', key: 'Enter' });
    state = enterRes.state;
    assert.equal(enterRes.reply?.action, 'text_commit');
    assert.equal(state.hwas.find((h) => h.id === ed.id)!.io.keyBuffer, 'HI\n');

    const gc = state.hwas.find((h) => h.archetype === 'graph_calc')!;
    const wheelRes = dispatchHwaIoEvent(state, gc.id, { type: 'wheel', deltaY: -120, localX: 30, localY: 30 });
    state = wheelRes.state;
    assert.equal(wheelRes.reply?.action, 'wheel_zoom');
    assert.ok(state.hwas.find((h) => h.id === gc.id)!.io.zoom > 1);

    assert.ok(state.ioLog.length >= 6);
    assert.ok(state.ioLog.some((e) => e.dir === 'host_to_hwa'));
    assert.ok(state.ioLog.some((e) => e.dir === 'hwa_to_host'));
    assert.equal(runFb0HwaSelfTest(state).allPassed, true);
  });

  it('enforces strict min_depth = 3 (L1 Structure, L2 FSM, L3 Q<T> linked) and rejects shallow specs', () => {
    let state = createInitialHwaForgeState();
    for (const hwa of state.hwas) {
      const check = validateHwaDepth3(hwa.depth3);
      assert.equal(check.valid, true, check.errors.join('; '));
      assert.equal(hwa.depth3.minDepth, HWA_MIN_DEPTH);
      assert.equal(check.structureSlotCoverage, 1);
      assert.equal(check.fsmStateCoverage, 1);
      assert.ok(hwa.depth3.elements.every((e) => /^Q<[^>]+>$/.test(e.qtType) && e.depth === 3));
    }

    // Mutate a spec to be shallow (depth 2) and verify validator + generator strictly reject it
    const bad = { ...state.hwas[0].depth3, actualDepth: 2 };
    assert.equal(validateHwaDepth3(bad).valid, false);
    assert.throws(() => generateHwaOnFb0(state, 'bad_shallow', { depth3: bad }), /min_depth=3/);

    // Verify I/O transitions the Layer 2 state machine and updates linked Q<T> elements
    const paint = state.hwas.find((h) => h.archetype === 'paint')!;
    const beforeState = paint.depth3.fsm.currentState;
    state = dispatchHwaIoEvent(state, paint.id, { type: 'pointer_down', localX: 60, localY: 40 }).state;
    const afterPaint = state.hwas.find((h) => h.id === paint.id)!;
    assert.notEqual(afterPaint.depth3.fsm.currentState, beforeState);
    assert.ok(afterPaint.depth3.fsm.transitionCount >= 1);
    assert.equal(validateHwaDepth3(afterPaint.depth3).valid, true);
  });

  it('runs multi-step Diplomat -> Researcher -> Professor -> Engineer -> Amalgam pipeline', () => {
    const forge = createInitialHwaForgeState();

    // Step-by-step progression
    let session = createAmalgamPipelineSession('amalgam paint + graphing calculator + 6NF grid');
    assert.equal(session.stage, 'idle');

    ({ session } = advanceAmalgamPipelineStep(session, forge));
    assert.equal(session.stage, 'diplomat');
    assert.ok(session.diplomat && session.diplomat.facets.length >= 2);

    ({ session } = advanceAmalgamPipelineStep(session, forge));
    assert.equal(session.stage, 'researcher');
    assert.equal(session.researcher?.recommendedStructure, 'QtGrid');

    ({ session } = advanceAmalgamPipelineStep(session, forge));
    assert.equal(session.stage, 'professor');
    assert.equal(session.professor?.allPassed, true);

    const finalStep = advanceAmalgamPipelineStep(session, forge);
    assert.equal(finalStep.session.stage, 'complete');
    const amalgam = finalStep.nextForge.hwas.find((h) => h.id === finalStep.session.spawnedHwaId)!;
    assert.ok(amalgam.symbolName.startsWith('AMALGAM_HOLON_HWA__'));
    assert.equal(amalgam.depth3.structure.kind, 'QtGrid');
    assert.equal(validateHwaDepth3(amalgam.depth3).valid, true);
    assert.equal(amalgam.algebra.stageMask, STAGE_HWA_ALL);
    assert.equal(amalgam.amalgamTrace?.steps.length, 5);
    assert.ok(amalgam.sourceCpp.includes('min_depth = 3'));
    assert.ok(amalgam.sourceOrganHpp.includes('min_depth       = 3u'));
    assert.ok(amalgam.sourceTs.includes('minDepth: 3'));
    assert.ok(amalgam.sourceAsm.includes('HWA_MIN_DEPTH   equ 3'));
    assert.ok(amalgam.sourceLisp.includes('+hwa-min-depth+  3'));

    // One-shot full pipeline
    const full = runHwaAmalgamPipeline(forge, 'build a mario game and 6NF grid');
    assert.equal(full.session.closure?.allPassed, true);
    assert.equal(runFb0HwaSelfTest(full.nextForge).allPassed, true);
  });

  it('parses HWA := human_language := (logical && qualia) with definable qualia and builds playable tic-tac-toe', () => {
    assert.equal(isQualiaOnlyUtterance('fun interface'), true);
    assert.equal(isQualiaOnlyUtterance("let's play a simple game of tic-tac-toe"), false);
    const funQualia = extractQualiaDefinitions('fun interface');
    assert.equal(funQualia[0]?.id, 'fun');
    assert.equal(funQualia[0]?.accentHex, '#f472b6');

    const parsed = parseHumanLanguageSpec(["let's play a simple game of tic-tac-toe", 'fun interface']);
    assert.equal(parsed.logical.subject, 'tic_tac_toe');
    assert.ok(parsed.logical.predicates.includes('board(3x3)'));
    assert.ok(parsed.qualia.some((q) => q.id === 'fun'));
    assert.ok(parsed.humanLangHex64.startsWith('0x'));

    const forge = createInitialHwaForgeState();
    const built = runHwaAmalgamPipeline(forge, 'tic-tac-toe', undefined, [
      "let's play a simple game of tic-tac-toe",
      'fun interface',
    ]);
    const ttt = built.hwa;
    assert.equal(ttt.archetype, 'tic_tac_toe');
    assert.equal(ttt.accentHex, '#f472b6');
    assert.equal(ttt.depth3.structure.kind, 'QtGrid');
    assert.equal(ttt.depth3.structure.rows, 3);
    assert.equal(ttt.depth3.structure.cols, 3);
    assert.equal(validateHwaDepth3(ttt.depth3).valid, true);
    assert.ok(ttt.humanLanguage && ttt.humanLanguage.qualia.some((q) => q.id === 'fun'));
    assert.ok(ttt.sourceCpp.includes('Human Language := (logical && qualia)'));
    assert.ok(ttt.sourceOrganHpp.includes('HumanLang:'));
    assert.ok(ttt.sourceTs.includes('humanLanguage:'));
    assert.ok(ttt.sourceAsm.includes('qualia['));
    assert.ok(ttt.sourceLisp.includes('human-language'));

    // Play a move in top-left cell (col 0, row 0) -> X placed & deterministic O replies to center
    const bodyH = ttt.h - 24;
    const clickCell = (state: typeof built.nextForge, row: number, col: number) =>
      dispatchHwaIoEvent(state, ttt.id, {
        type: 'click',
        localX: Math.round(((col + 0.5) / 3) * ttt.w),
        localY: Math.round(18 + ((row + 0.5) / 3) * (bodyH - 22)),
      }).state;

    let state = clickCell(built.nextForge, 0, 0);
    let board = state.hwas.find((h) => h.id === ttt.id)!.io.tttBoard;
    assert.equal(board[0], 'X');
    assert.equal(board[4], 'O'); // deterministic center reply

    // Toggle 2P mode with key M, reset with key R, verify X wins top row
    state = dispatchHwaIoEvent(state, ttt.id, { type: 'key_down', key: 'm' }).state;
    assert.equal(state.hwas.find((h) => h.id === ttt.id)!.io.tttSolo, false);
    state = dispatchHwaIoEvent(state, ttt.id, { type: 'key_down', key: 'r' }).state;
    state = clickCell(state, 0, 0); // X
    state = clickCell(state, 1, 0); // O
    state = clickCell(state, 0, 1); // X
    state = clickCell(state, 1, 1); // O
    state = clickCell(state, 0, 2); // X wins!
    const afterWin = state.hwas.find((h) => h.id === ttt.id)!;
    assert.equal(afterWin.io.tttWinner, 'X');
    assert.equal(afterWin.io.tttScore.x, 1);
    assert.equal(runFb0HwaSelfTest(state).allPassed, true);

    // Regression: custom fallback must never emit empty predicates[] and chain must match end-to-end
    const customParsed = parseHumanLanguageSpec('I am thinking of a simple gadget', ['custom']);
    assert.ok(customParsed.logical.predicates.length >= 2);
    assert.ok(customParsed.logical.rules.length >= 1);
    assert.ok(customParsed.logical.actions.length >= 1);

    const customBuilt = runHwaAmalgamPipeline(forge, 'I am thinking of a simple fun gadget');
    const dip = customBuilt.session.diplomat!;
    const res = customBuilt.session.researcher!;
    const prof = customBuilt.session.professor!;
    const eng = customBuilt.session.engineer!;
    assert.ok(dip.humanLanguage.logical.predicates.length >= 2);
    assert.equal(res.inHandoff64, dip.handoff64);
    assert.equal(prof.inHandoff64, res.handoff64);
    assert.equal(eng.inHandoff64, prof.handoff64);
    assert.equal(eng.chainVerified, true);
    assert.equal(prof.approvedDepth3.structure.kind, res.recommendedStructure);
    assert.equal(eng.qualiaEnergyBiasQ16, 0x00001800);
    assert.ok(customBuilt.session.steps[0].artifactCode?.includes('predicates'));
    assert.ok(customBuilt.session.steps[1].artifactCode?.includes('qualiaBindings'));
    assert.ok(customBuilt.session.steps[2].artifactCode?.includes('handoff_chain_match'));
  });

  it('mounts deep encyclopedia := HWA on /dev/fb0 with 45 slots, 9 states, 51 Q<T> elements, and cycles topics/levels', () => {
    const cls = classifyHwaArchetype('encyclopedia := HWA');
    assert.equal(cls.archetype, 'encyclopedia');

    const bounds = { w: 1280, h: 780 };
    let state = createDesktopHwaForgeState(bounds);
    const enc = state.hwas.find((h) => h.archetype === 'encyclopedia');
    assert.ok(enc, 'encyclopedia := HWA should be mounted on desktop /dev/fb0');
    assert.ok(enc.x >= 0 && enc.y >= 0 && enc.x + enc.w <= bounds.w && enc.y + enc.h <= bounds.h);
    assert.equal(enc.depth3.structure.kind, 'QtGrid');
    assert.equal(enc.depth3.structure.rows, 9);
    assert.equal(enc.depth3.structure.cols, 6);
    assert.equal(enc.depth3.structure.slots.length, 45);
    assert.equal(enc.depth3.fsm.states.length, 9);
    assert.equal(enc.depth3.fsm.transitions.length, 16);
    assert.equal(enc.depth3.elements.length, 51);
    const uniqueTypes = new Set(enc.depth3.elements.map((e) => e.qtType));
    assert.equal(uniqueTypes.size, 13, 'should showcase all 13 canonical Q<T> types');
    const d3Check = validateHwaDepth3(enc.depth3);
    assert.equal(d3Check.valid, true);
    assert.equal(d3Check.structureSlotCoverage, 1);
    assert.equal(d3Check.fsmStateCoverage, 1);

    // Emitted C++20 and TS embed the complete 36-cell matrix
    assert.ok(enc.sourceCpp.includes('ENCYCLOPEDIA_MATRIX[36]'));
    assert.ok(enc.sourceCpp.includes('ENCYC_ORGAN_COUNT   = 128u'));
    assert.ok(enc.sourceTs.includes('encyclopediaData:'));
    assert.ok(enc.sourceTs.includes('organs: 128'));

    assert.equal(enc.io.encTopicIdx, 0);
    assert.equal(enc.io.encLevelIdx, 4); // Layman default
    const origFirstCellVal = enc.depth3.elements.find((e) => e.id === 'q_cell_standing_wave_jk')!.value;

    // Click body cycles component topic forward
    state = dispatchHwaIoEvent(state, enc.id, { type: 'click', localX: 40, localY: 60 }).state;
    const afterClick = state.hwas.find((h) => h.id === enc.id)!;
    assert.equal(afterClick.io.encTopicIdx, 1);
    assert.equal(
      afterClick.depth3.elements.find((e) => e.id === 'q_cell_standing_wave_jk')!.value,
      origFirstCellVal,
      'ported matrix cell doc must remain intact across FSM transitions'
    );

    // Click top band cycles audience level
    state = dispatchHwaIoEvent(state, enc.id, { type: 'click', localX: 40, localY: 10 }).state;
    assert.equal(state.hwas.find((h) => h.id === enc.id)!.io.encLevelIdx, 5);

    // Key 'L' wraps audience level back to 0 (jk)
    state = dispatchHwaIoEvent(state, enc.id, { type: 'key_down', key: 'l' }).state;
    assert.equal(state.hwas.find((h) => h.id === enc.id)!.io.encLevelIdx, 0);

    // ArrowLeft wraps topic backward to 0
    state = dispatchHwaIoEvent(state, enc.id, { type: 'key_down', key: 'ArrowLeft' }).state;
    assert.equal(state.hwas.find((h) => h.id === enc.id)!.io.encTopicIdx, 0);

    // Wheel steps level forward
    state = dispatchHwaIoEvent(state, enc.id, { type: 'wheel', deltaY: 120 }).state;
    assert.equal(state.hwas.find((h) => h.id === enc.id)!.io.encLevelIdx, 1);

    // Desktop bounds exceed 384x384, so check every other self-test invariant directly,
    // and run full runFb0HwaSelfTest on a 384x384-seeded encyclopedia HWA.
    const desktopChecks = runFb0HwaSelfTest(state).checks.filter((c) => c.name !== 'fb0_dims_384');
    assert.ok(desktopChecks.every((c) => c.passed), desktopChecks.filter((c) => !c.passed).map((c) => `${c.name}: ${c.detail}`).join(', '));
    const smallEnc = generateHwaOnFb0(createInitialHwaForgeState(), 'encyclopedia', { x: 16, y: 16, w: 220, h: 176 });
    assert.equal(runFb0HwaSelfTest(smallEnc).allPassed, true);
  });

  it('resolves HWA := (. HWA HWA[]) recursively with each (. ASM (. LISP ())) => ()', () => {
    assert.equal(HWA_NIL_64, 0n);
    let state = createInitialHwaForgeState();
    const initialReport = resolveHwaStackRecursive(state);
    assert.equal(initialReport.count, state.hwas.length);
    assert.equal(initialReport.baseCaseAtom, '()');
    assert.equal(initialReport.allResolvedToNil, true);

    // Growing the stack is recursively additive
    state = generateHwaOnFb0(state, 'platformer');
    const grownReport = resolveHwaStackRecursive(state);
    assert.equal(grownReport.count, initialReport.count + 1);
    assert.equal(grownReport.allResolvedToNil, true);
    assert.notEqual(grownReport.ringCons64, initialReport.ringCons64);

    // Every HWA resolves individually to () and emitted sources document it
    for (const hwa of state.hwas) {
      const nilRes = resolveHwaToNil(hwa);
      assert.equal(nilRes.resolvedToNil, true);
      assert.equal(nilRes.nilAtom64, 0n);
      assert.equal(nilRes.steps[nilRes.steps.length - 1], '()');
      assert.equal(hwa.algebra.resolvesToNil, true);
      assert.equal(hwa.additiveStack.stackSize, state.hwas.length);
      assert.ok(hwa.sourceCpp.includes('hwa_resolve_to_nil'));
      assert.ok(hwa.sourceAsm.includes('_resolve_to_nil'));
      assert.ok(hwa.sourceLisp.includes('hwa-resolve-nil'));
      assert.ok(hwa.sourceOrganHpp.includes('resolves_to_nil = true'));
      assert.ok(hwa.sourceTs.includes('resolvesToNil: true'));
    }

    // query HWA <> verifies resolvesToNil alongside recursive addition
    const ans = queryHwaAnswerSet(state, 'HWA <>');
    assert.equal(ans.equationChecks.resolvesToNil, true);
    assert.equal(ans.equationChecks.allVerified, true);
    assert.equal(ans.reduction.energySumQ16, grownReport.totalEnergyQ16);
  });

  it('recloses HWA ring on clearNonConsoleHwas and updates ioWireDigest64 on external I/O', () => {
    const bounds = { w: 1280, h: 780 };
    let state = createDesktopHwaForgeState(bounds);
    const consoleHwa = state.hwas.find((h) => h.archetype === 'console_io')!;
    const beforeWire = consoleHwa.algebra.ioWireDigest64;
    const beforeRing = consoleHwa.algebra.ringPair64;
    assert.notEqual(beforeWire, 0n);

    // External role_change, pipeline_emit, and query events update inbox/outbox, L3 Q<T>, and wire digest
    state = dispatchHwaIoEvent(state, consoleHwa.id, { type: 'role_change', text: 'engineer' }, bounds).state;
    state = dispatchHwaIoEvent(state, consoleHwa.id, { type: 'pipeline_emit', text: 'built TEST_HWA' }, bounds).state;
    state = dispatchHwaIoEvent(state, consoleHwa.id, { type: 'query', text: 'HWA <> E=42' }, bounds).state;
    const afterIo = state.hwas.find((h) => h.id === consoleHwa.id)!;
    assert.notEqual(afterIo.algebra.ioWireDigest64, beforeWire);
    assert.equal(afterIo.io.inbox.length, 3);
    assert.equal(afterIo.io.outbox.length, 3);
    assert.equal(afterIo.depth3.elements.find((e) => e.id === 'q_role_bar')?.value, 'engineer');
    assert.equal(afterIo.depth3.fsm.currentState, 'EMITTED');

    // clearNonConsoleHwas must reclose the ring around console_io alone
    const cleared = clearNonConsoleHwas(state);
    assert.equal(cleared.hwas.length, 1);
    assert.equal(cleared.hwas[0].id, consoleHwa.id);
    assert.equal(cleared.hwas[0].additiveStack.stackSize, 1);
    assert.equal(cleared.hwas[0].additiveStack.expr, '(. H1 ())');
    assert.notEqual(cleared.hwas[0].algebra.ringPair64, beforeRing);
    assert.equal(resolveHwaStackRecursive(cleared).allResolvedToNil, true);
  });
});
