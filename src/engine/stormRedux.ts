/**
 * Dual-Holon memory model (Frontal RW + Infinity RO) and STORM Redux
 * canonical tensor organ classifier ported from ARCHITECTURE_INVARIANTS.md
 * and windows/workstation/cqnl_storm_redux.hpp.
 */

import { Q8_BAN3, q8ClampBan3, fnv1a32Bytes } from './cqnlMath';

export type StormPhase =
  | 'IDLE'
  | 'SOCRATIC_SCAN'
  | 'GEODESIC_ALIGN'
  | 'BURNS_REINFORCE'
  | 'QUIRE_SEAL'
  | 'COMPLETE';

export const STORM_PHASES: readonly StormPhase[] = [
  'IDLE',
  'SOCRATIC_SCAN',
  'GEODESIC_ALIGN',
  'BURNS_REINFORCE',
  'QUIRE_SEAL',
  'COMPLETE',
];

export type OrganRole =
  | 'Unknown'
  | 'TokenEmbd'
  | 'OutputWeight'
  | 'OutputNorm'
  | 'AttnNorm'
  | 'PostAttnNorm'
  | 'AttnQKV'
  | 'AttnGate'
  | 'AttnOut'
  | 'FfnGate'
  | 'FfnUp'
  | 'FfnDown'
  | 'SsmState'
  | 'DiffusionSpatial';

export interface CanonicalOrganKey {
  layer: number;
  chamber: number;
  role: OrganRole;
  subRole: number; // bit 7: bias, bits 5..6: MoE (_exps/_shexp/_inp)
  isBias: boolean;
  moeKind: 'none' | 'exps' | 'shexp' | 'inp';
  isVision: boolean;
}

export function classifyTensorOrgan(rawName: string, chamber = 1): CanonicalOrganKey {
  const s = (rawName || '').toLowerCase();
  const lyrPats = [
    'double_blocks.',
    'single_blocks.',
    'input_blocks.',
    'output_blocks.',
    'middle_block.',
    'v.blk.',
    'blk.',
    'layers.',
    'blocks.',
  ];

  let layer = -1;
  let isVision = false;
  for (const pat of lyrPats) {
    const idx = s.indexOf(pat);
    if (idx !== -1) {
      const rest = s.slice(idx + pat.length);
      const match = /^(\d+)/.exec(rest);
      if (match) {
        layer = parseInt(match[1], 10);
        if (pat === 'v.blk.') {
          layer += 1000;
          isVision = true;
        }
        break;
      }
    }
  }

  const has = (pat: string) => s.includes(pat);
  const isBias = has('.bias');
  const biasBit = isBias ? 0x80 : 0x00;

  let moeBits = 0x00;
  let moeKind: 'none' | 'exps' | 'shexp' | 'inp' = 'none';
  if (has('_exps')) {
    moeBits = 0x20;
    moeKind = 'exps';
  } else if (has('_shexp')) {
    moeBits = 0x40;
    moeKind = 'shexp';
  } else if (has('_inp')) {
    moeBits = 0x60;
    moeKind = 'inp';
  }

  let role: OrganRole = 'Unknown';
  let subRole = biasBit;

  if (has('token_embd') || has('tok_embeddings') || has('wte') || has('img_in') || has('txt_in') || has('patch_embed')) {
    role = 'TokenEmbd';
  } else if (has('output_norm') || has('final_norm') || has('final_layer.ada')) {
    role = 'OutputNorm';
  } else if (s === 'output.weight' || has('lm_head') || has('final_layer.linear') || has('conv_out')) {
    role = 'OutputWeight';
  } else if (has('post_attention_norm') || has('ffn_norm') || has('pre_norm') || has('ln2')) {
    role = 'PostAttnNorm';
  } else if (has('attn_norm') || has('input_layernorm') || has('norm1') || has('ln1')) {
    role = 'AttnNorm';
  } else if (has('attn_gate') || has('ada_ln') || has('modulation')) {
    role = 'AttnGate';
  } else if (has('attn_out') || has('o_proj') || has('proj_out') || has('attn.proj')) {
    role = 'AttnOut';
  } else if (has('attn_q') || has('q_proj')) {
    role = 'AttnQKV';
    subRole = biasBit | 0x01;
  } else if (has('attn_k') || has('k_proj')) {
    role = 'AttnQKV';
    subRole = biasBit | 0x02;
  } else if (has('attn_v') || has('v_proj')) {
    role = 'AttnQKV';
    subRole = biasBit | 0x03;
  } else if (has('qkv')) {
    role = 'AttnQKV';
    subRole = biasBit | 0x04;
  } else if (has('ffn_gate') || has('gate_proj') || has('w1')) {
    role = 'FfnGate';
    subRole = biasBit | moeBits;
  } else if (has('ffn_up') || has('up_proj') || has('w3')) {
    role = 'FfnUp';
    subRole = biasBit | moeBits;
  } else if (has('ffn_down') || has('down_proj') || has('w2')) {
    role = 'FfnDown';
    subRole = biasBit | moeBits;
  } else if (has('ssm_a') || has('ssm_dt') || has('ssm_in') || has('ssm_norm') || has('ssm_out')) {
    role = 'SsmState';
  } else if (has('double_blocks') || has('single_blocks') || has('input_blocks') || has('output_blocks') || has('middle_block') || has('conv')) {
    role = 'DiffusionSpatial';
    isVision = true;
  }

  return { layer, chamber, role, subRole, isBias, moeKind, isVision };
}

export interface HolonBank {
  name: string;
  mapping: 'RW' | 'RO';
  weightsQ8: Int16Array;
  sizeMB: number;
  writeCount: number;
  lastHash: number;
}

export interface DualHolonState {
  frontal: HolonBank;
  infinity: HolonBank;
  freezeInfinityWeights: boolean;
  frontalMaxRamMB: number; // 0 = unlimited NVMe
  stormPhase: StormPhase;
  stormPasses: number;
  annealCount: number;
  lastOpNote: string;
}

function seedWeights(len: number, salt: number): Int16Array {
  const arr = new Int16Array(len);
  let x = (salt ^ 0x9e3779b9) >>> 0;
  for (let i = 0; i < len; i++) {
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
    arr[i] = q8ClampBan3(((x & 0xff) - 128));
  }
  return arr;
}

function hashWeights(arr: Int16Array): number {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  return fnv1a32Bytes(bytes, 0xba4351e2);
}

export function createDualHolonState(): DualHolonState {
  const frontalW = seedWeights(512, 0x1111);
  const infinityW = seedWeights(512, 0x2222);
  return {
    frontal: {
      name: 'ebbe_frontal_cortex.4dos',
      mapping: 'RW',
      weightsQ8: frontalW,
      sizeMB: 256,
      writeCount: 0,
      lastHash: hashWeights(frontalW),
    },
    infinity: {
      name: 'infinity_archive.4dos',
      mapping: 'RO',
      weightsQ8: infinityW,
      sizeMB: 4096,
      writeCount: 0,
      lastHash: hashWeights(infinityW),
    },
    freezeInfinityWeights: true,
    frontalMaxRamMB: 2048,
    stormPhase: 'IDLE',
    stormPasses: 0,
    annealCount: 0,
    lastOpNote: 'Dual-Holon mounted: Frontal RW + Infinity RO (FreezeInfinityWeights=1).',
  };
}

export function getMutableHolon(state: DualHolonState): HolonBank {
  if (state.frontal.mapping === 'RW') {
    return state.frontal;
  }
  if (!state.freezeInfinityWeights) {
    return state.infinity;
  }
  return state.frontal;
}

export function canAppendToFrontal(state: DualHolonState, addMB: number): boolean {
  if (state.frontalMaxRamMB === 0) return true;
  return state.frontal.sizeMB + addMB <= state.frontalMaxRamMB;
}

export function appendFrontalShard(state: DualHolonState, addMB: number): DualHolonState {
  if (!canAppendToFrontal(state, addMB)) {
    state.lastOpNote = `Quota blocked: ${state.frontal.sizeMB + addMB} MB exceeds FrontalMaxRamMB (${state.frontalMaxRamMB} MB). Set 0 for unlimited NVMe.`;
    return state;
  }
  state.frontal.sizeMB += addMB;
  state.frontal.writeCount += 1;
  for (let i = 0; i < state.frontal.weightsQ8.length; i += 4) {
    state.frontal.weightsQ8[i] = q8ClampBan3(state.frontal.weightsQ8[i] + ((i % 7) - 3));
  }
  state.frontal.lastHash = hashWeights(state.frontal.weightsQ8);
  state.lastOpNote = `Appended +${addMB} MB GGUF shard to Frontal RW (${state.frontal.sizeMB} MB). Infinity untouched.`;
  return state;
}

export function stepStormRedux(state: DualHolonState): DualHolonState {
  const order = STORM_PHASES;
  const idx = order.indexOf(state.stormPhase);
  const next = idx === -1 || idx === order.length - 1 ? 'SOCRATIC_SCAN' : order[idx + 1];
  state.stormPhase = next;

  if (next === 'BURNS_REINFORCE') {
    const target = getMutableHolon(state);
    for (let i = 0; i < target.weightsQ8.length; i++) {
      const inf = state.infinity.weightsQ8[i];
      const delta = Math.trunc((inf - target.weightsQ8[i]) / 8);
      target.weightsQ8[i] = q8ClampBan3(target.weightsQ8[i] + delta);
    }
    target.writeCount += 1;
    target.lastHash = hashWeights(target.weightsQ8);
    state.lastOpNote = `BURNS_REINFORCE: In-place BAN3-clamped (±0x${Q8_BAN3.toString(16)}) update on ${target.name}.`;
  } else if (next === 'COMPLETE') {
    state.stormPasses += 1;
    state.lastOpNote = `STORM pass #${state.stormPasses} complete on Frontal RW. Infinity remained ${state.freezeInfinityWeights ? 'RO frozen' : 'RW thawed'}.`;
  } else {
    state.lastOpNote = `STORM phase advanced to ${next}.`;
  }
  return state;
}

export function runFullStormPass(state: DualHolonState): DualHolonState {
  const target = getMutableHolon(state);
  for (let i = 0; i < target.weightsQ8.length; i++) {
    const inf = state.infinity.weightsQ8[i];
    const delta = Math.trunc((inf - target.weightsQ8[i]) / 6);
    target.weightsQ8[i] = q8ClampBan3(target.weightsQ8[i] + delta);
  }
  target.writeCount += 1;
  target.lastHash = hashWeights(target.weightsQ8);
  state.stormPhase = 'COMPLETE';
  state.stormPasses += 1;
  state.lastOpNote = `STORM Redux pass #${state.stormPasses} sealed to ${target.name} (hash 0x${target.lastHash.toString(16).toUpperCase().padStart(8, '0')}).`;
  return state;
}

export function annealCalcifyFrontalToInfinity(
  state: DualHolonState,
  tempNumerator = 64 // T in [32..128]/256
): DualHolonState {
  const t = Math.max(32, Math.min(128, Math.trunc(tempNumerator)));
  const prevFreeze = state.freezeInfinityWeights;

  // Thaw -> anneal -> re-freeze -> reset frontal
  state.infinity.mapping = 'RW';
  for (let i = 0; i < state.infinity.weightsQ8.length; i++) {
    const fused = Math.trunc(
      (state.infinity.weightsQ8[i] * (256 - t) + state.frontal.weightsQ8[i] * t) / 256
    );
    state.infinity.weightsQ8[i] = q8ClampBan3(fused);
    state.frontal.weightsQ8[i] = 0;
  }
  state.infinity.writeCount += 1;
  state.infinity.lastHash = hashWeights(state.infinity.weightsQ8);
  state.infinity.mapping = prevFreeze ? 'RO' : 'RW';

  state.frontal.sizeMB = 64;
  state.frontal.lastHash = hashWeights(state.frontal.weightsQ8);
  state.annealCount += 1;
  state.stormPhase = 'IDLE';
  state.lastOpNote = `Anneal #${state.annealCount} (T=${t}/256) calcified Frontal → Infinity, re-froze Infinity (${state.infinity.mapping}), and reset Frontal.`;
  return state;
}

export function resetFrontalHolon(state: DualHolonState): DualHolonState {
  state.frontal.weightsQ8 = seedWeights(512, 0x1111 + state.annealCount);
  state.frontal.sizeMB = 64;
  state.frontal.lastHash = hashWeights(state.frontal.weightsQ8);
  state.stormPhase = 'IDLE';
  state.lastOpNote = 'Frontal RW holon reset to clean baseline; Infinity archive unchanged.';
  return state;
}
