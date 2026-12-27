import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Q8_BAN3 } from './cqnlMath.ts';
import { createDualHolonState } from './stormRedux.ts';
import { createInitialHwaForgeState } from './fb0HwaForge.ts';
import {
  MIN_GGUF_SET,
  MIN_GGUF_TOTAL_MB,
  MIN_GGUF_TOTAL_TENSORS,
  populateMinGgufSet,
  processFb0ConsoleInput,
  createInitialConsoleMessages,
} from './minGgufSet.ts';

describe('minGgufSet & /dev/fb0 text I/O', () => {
  it('defines minimum 3-shard GGUF set with valid tensor organ classifications', () => {
    assert.equal(MIN_GGUF_SET.length, 3);
    assert.equal(MIN_GGUF_TOTAL_MB, 488);
    assert.ok(MIN_GGUF_TOTAL_TENSORS > 150);

    const dip = MIN_GGUF_SET.find((s) => s.id === 'diplomat-hs-en')!;
    const eng = MIN_GGUF_SET.find((s) => s.id === 'engineer-hwa-simple')!;
    assert.ok(dip.roleBreakdown.TokenEmbd && dip.roleBreakdown.AttnQKV && dip.roleBreakdown.FfnDown);
    assert.ok(eng.roleBreakdown.TokenEmbd && eng.roleBreakdown.AttnQKV && eng.roleBreakdown.OutputWeight);
  });

  it('populates Frontal RW without modifying frozen Infinity RO and respects BAN3 clamp', () => {
    const dh = createDualHolonState();
    const infHashBefore = dh.infinity.lastHash;
    const status = populateMinGgufSet(dh);
    assert.equal(status.diplomatReady, true);
    assert.equal(status.engineerReady, true);
    assert.equal(status.vocabReady, true);
    assert.equal(dh.infinity.lastHash, infHashBefore);
    assert.equal(dh.infinity.mapping, 'RO');
    for (let i = 0; i < dh.frontal.weightsQ8.length; i++) {
      assert.ok(dh.frontal.weightsQ8[i] >= -Q8_BAN3 && dh.frontal.weightsQ8[i] <= Q8_BAN3);
    }
  });

  it('routes fluent English conversation to Diplomat in auto mode', () => {
    const forge = createInitialHwaForgeState();
    const r1 = processFb0ConsoleInput('Hi, how are you doing today?', 'auto', forge, 0);
    assert.equal(r1.speaker, 'diplomat');
    assert.ok(r1.reply.length > 40);

    const r2 = processFb0ConsoleInput('Can you explain photosynthesis?', 'auto', forge, 1);
    assert.equal(r2.speaker, 'diplomat');
    assert.ok(r2.reply.toLowerCase().includes('sunlight'));
  });

  it('routes HWA generation and emission commands to Engineer and spawns on /dev/fb0', () => {
    let forge = createInitialHwaForgeState();
    const beforeCount = forge.hwas.length;
    const res = processFb0ConsoleInput('make a simple mario game', 'auto', forge, 0);
    assert.equal(res.speaker, 'engineer');
    assert.equal(res.nextForge.hwas.length, beforeCount + 1);
    assert.ok(res.emittedCode && res.emittedCode.includes('0x00007000'));
    assert.ok(res.emittedFilename && res.emittedFilename.endsWith('.cpp'));

    forge = res.nextForge;
    const emitHpp = processFb0ConsoleInput('/emit hpp', 'auto', forge, 1);
    assert.equal(emitHpp.speaker, 'engineer');
    assert.equal(emitHpp.codeLang, 'hpp');
    assert.ok(emitHpp.emittedCode && emitHpp.emittedCode.includes('0x9E3Cu'));
  });

  it('supports /tile, /recombine, /gguf, /mode, /clear, and initial boot messages', () => {
    const forge = createInitialHwaForgeState();
    const boot = createInitialConsoleMessages(forge);
    assert.equal(boot.length, 3);

    const tiled = processFb0ConsoleInput('/tile', 'auto', forge, 0);
    assert.ok(tiled.reply.includes('Tiled'));

    const rec = processFb0ConsoleInput('/recombine', 'auto', tiled.nextForge, 1);
    assert.equal(rec.nextForge.hwas.length, forge.hwas.length + 1);
    assert.ok(rec.spawnedHwaSymbol?.startsWith('AUTOPOIETIC_HOLON_HWA__'));

    const mode = processFb0ConsoleInput('/mode hwa_only', 'auto', rec.nextForge, 2);
    assert.equal(mode.nextForge.compositorMode, 'hwa_only');

    const gguf = processFb0ConsoleInput('/gguf', 'auto', mode.nextForge, 3);
    assert.ok(gguf.reply.includes('diplomat-en-conv-hs-q4_k_m.gguf'));
    assert.ok(gguf.reply.includes('engineer-hwa-emit-simple-q4_k_m.gguf'));

    const cleared = processFb0ConsoleInput('/clear', 'auto', gguf.nextForge, 4);
    assert.equal(cleared.nextForge.hwas.length, 0);
  });
});
