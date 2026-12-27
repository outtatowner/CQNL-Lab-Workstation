import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  FB0_W,
  FB0_H,
  HWA_BAN3_Q8,
  HWA_BAN3_Q16,
  HWA_PRESETS,
  O_EBBE_BUNDLE_STATS,
  classifyHwaArchetype,
  createInitialHwaForgeState,
  generateHwaOnFb0,
  recombineHwas,
  stepHwaForge,
  moveHwa,
  tileHwasOnFb0,
  removeHwa,
  clearAllHwas,
  emitHwaBundleCode,
  runFb0HwaSelfTest,
} from './fb0HwaForge.ts';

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
});
