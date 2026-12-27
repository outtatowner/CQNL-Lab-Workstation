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
    assert.ok(res.emittedCode && res.emittedCode.includes('0x00007000'));
    assert.ok(res.reply.includes('SwRast/Ray4 linked'));
  });
});
