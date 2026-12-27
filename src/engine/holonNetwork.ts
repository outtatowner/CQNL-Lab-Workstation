/**
 * QCNL 1.0 Default Non-OSI Holon Network Layer (0x4D4F Stateless Transposer
 * & 7x188B Simplex Carousel) ported from qt/src/qcnl/holonNetwork.ts.
 */

import {
  QCNL10_MAGIC,
  QCNL10_VERSION_CODE,
  Q16_ONE,
  Q16_MIN,
  QuadbitOp,
  q16Mul,
  q16SatAdd,
  q16SatSub,
} from './cqnlMath';

export const TRANSPOSER_TAG_4D4F = 0x4d4f;
export const DEFAULT_BEAM_PID_0D4F = 0x0d4f;
export const SCALE_4D4F_Q16 = 0x00004d4f;
export const CORDIC_K_INV_Q16 = 0x00009b75;
export const CLAN_SIGNATURE_SIEN = 0x5349454e;
export const DEFAULT_KEY_COMMIT = 0x4d4f0001;
export const TS_SYNC_BYTE = 0x47;
export const CELLS_PER_SUPERFRAME = 7;
export const HOLON_CELL_BYTES = 188;
export const HOLON_SUPERFRAME_BYTES = 1316;
export const WIRE_8023_SHIM_BYTES = 1330;

export type DemuxVerdict = 'VALID_STEPPED' | 'IDEMPOTENT_NOP' | 'NOISE_DROPPED';

export interface Qam16Point {
  nibble: number;
  iQ16: number;
  qQ16: number;
}

const CORDIC_ATAN_LUT: readonly number[] = [
  51472, 30386, 16055, 8150, 4091, 2047, 1024, 512,
  256, 128, 64, 32, 16, 8, 4, 2,
];

export function q16CordicCircular(z0: number): { cosQ16: number; sinQ16: number } {
  let x = CORDIC_K_INV_Q16;
  let y = 0;
  let z = z0 | 0;
  for (let i = 0; i < 16; i++) {
    const xShift = x >> i;
    const yShift = y >> i;
    if (z >= 0) {
      x = q16SatSub(x, yShift);
      y = q16SatAdd(y, xShift);
      z = q16SatSub(z, CORDIC_ATAN_LUT[i]);
    } else {
      x = q16SatAdd(x, yShift);
      y = q16SatSub(y, xShift);
      z = q16SatAdd(z, CORDIC_ATAN_LUT[i]);
    }
  }
  return { cosQ16: x, sinQ16: y };
}

export function crc32Mpeg2(buf: Uint8Array, len: number = buf.length): number {
  let crc = 0xffffffff >>> 0;
  const bound = Math.min(len, buf.length);
  for (let i = 0; i < bound; i++) {
    crc = (crc ^ ((buf[i] & 0xff) << 24)) >>> 0;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x80000000) !== 0) {
        crc = (((crc << 1) >>> 0) ^ 0x04c11db7) >>> 0;
      } else {
        crc = (crc << 1) >>> 0;
      }
    }
  }
  return crc >>> 0;
}

function gray2ToPam4(twoBits: number): number {
  switch (twoBits & 0x03) {
    case 0x00:
      return -3 * Q16_ONE;
    case 0x01:
      return -1 * Q16_ONE;
    case 0x03:
      return 1 * Q16_ONE;
    default:
      return 3 * Q16_ONE;
  }
}

function pam4SlicerToGray2(levelQ16: number): number {
  if (levelQ16 < -2 * Q16_ONE) return 0x00;
  if (levelQ16 < 0) return 0x01;
  if (levelQ16 < 2 * Q16_ONE) return 0x03;
  return 0x02;
}

export function quadbitTo16Qam(nibble: number): Qam16Point {
  const nib = nibble & 0x0f;
  return {
    nibble: nib,
    iQ16: gray2ToPam4((nib >> 2) & 0x03),
    qQ16: gray2ToPam4(nib & 0x03),
  };
}

export function qam16ToQuadbit(iQ16: number, qQ16: number): number {
  return ((pam4SlicerToGray2(iQ16) << 2) | pam4SlicerToGray2(qQ16)) & 0x0f;
}

export function packSporeFrame64(params: {
  opcodes: number[];
  immediates: number[];
  energySnap: number;
  fnv1aSig?: number;
  regCount?: number;
}): Uint8Array {
  const buf = new Uint8Array(64);
  const dv = new DataView(buf.buffer);
  const codeLen = Math.min(params.opcodes.length, 16);
  const immCount = Math.min(params.immediates.length, 6);

  dv.setUint32(0x00, QCNL10_MAGIC >>> 0, true);
  dv.setUint16(0x04, QCNL10_VERSION_CODE & 0xffff, true);
  dv.setUint16(0x06, (params.regCount ?? 3) & 0xffff, true);
  dv.setUint16(0x08, codeLen & 0xffff, true);
  dv.setUint16(0x0a, immCount & 0xffff, true);
  dv.setUint32(0x0c, 0, true);

  for (let i = 0; i < codeLen; i++) buf[0x10 + i] = params.opcodes[i] & 0x0f;
  for (let i = 0; i < immCount; i++) dv.setInt32(0x20 + i * 4, params.immediates[i] | 0, true);

  dv.setInt32(0x38, params.energySnap | 0, true);
  dv.setUint32(0x3c, (params.fnv1aSig ?? CLAN_SIGNATURE_SIEN) >>> 0, true);
  return buf;
}

export function packSimplexCell188(params: {
  pid?: number;
  continuityCc: number;
  holonAddr: number;
  groupMask: number;
  seqNo: number;
  keyDigest?: number;
  fgSpore64: Uint8Array;
  bgSpore64: Uint8Array;
}): Uint8Array {
  const cell = new Uint8Array(HOLON_CELL_BYTES);
  const dv = new DataView(cell.buffer);
  const pid = (params.pid ?? DEFAULT_BEAM_PID_0D4F) & 0x1fff;

  cell[0] = TS_SYNC_BYTE;
  cell[1] = (pid >> 8) & 0x1f;
  cell[2] = pid & 0xff;
  cell[3] = 0x10 | (params.continuityCc & 0x0f);

  dv.setUint32(0x04, params.holonAddr >>> 0, true);
  dv.setUint32(0x08, params.groupMask >>> 0, true);
  dv.setUint32(0x0c, params.seqNo >>> 0, true);
  dv.setUint32(0x10, 1, true);

  cell.set(params.fgSpore64.subarray(0, 64), 0x14);
  cell.set(params.bgSpore64.subarray(0, 64), 0x54);

  dv.setInt32(0x94, 3 * Q16_ONE, true);
  dv.setInt32(0x98, -3 * Q16_ONE, true);
  dv.setUint32(0x9c, (params.keyDigest ?? DEFAULT_KEY_COMMIT) >>> 0, true);

  const crc = crc32Mpeg2(cell, 184);
  dv.setUint32(0xb8, crc >>> 0, true);
  return cell;
}

export function packHolonSuperframe1316(cells: Uint8Array[]): Uint8Array {
  const superframe = new Uint8Array(HOLON_SUPERFRAME_BYTES);
  for (let i = 0; i < CELLS_PER_SUPERFRAME; i++) {
    const src = cells[i % cells.length];
    superframe.set(src.subarray(0, HOLON_CELL_BYTES), i * HOLON_CELL_BYTES);
  }
  return superframe;
}

export function transposeTo8023Shim(
  pureSuperframe1316: Uint8Array,
  dstPhy: Uint8Array = new Uint8Array([0x02, 0x4d, 0x4f, 0x00, 0x00, 0x02]),
  srcPhy: Uint8Array = new Uint8Array([0x02, 0x4d, 0x4f, 0x00, 0x00, 0x01])
): Uint8Array {
  const wire = new Uint8Array(WIRE_8023_SHIM_BYTES);
  wire.set(dstPhy.subarray(0, 6), 0);
  wire.set(srcPhy.subarray(0, 6), 6);
  wire[12] = (TRANSPOSER_TAG_4D4F >> 8) & 0xff;
  wire[13] = TRANSPOSER_TAG_4D4F & 0xff;
  wire.set(pureSuperframe1316.subarray(0, HOLON_SUPERFRAME_BYTES), 14);
  return wire;
}

export function detransposeFrom8023Shim(wire1330: Uint8Array): Uint8Array | null {
  if (wire1330.length < WIRE_8023_SHIM_BYTES) return null;
  const tagBe = ((wire1330[12] & 0xff) << 8) | (wire1330[13] & 0xff);
  if (tagBe !== TRANSPOSER_TAG_4D4F) return null;
  if (wire1330[14] !== TS_SYNC_BYTE) return null;
  return wire1330.slice(14, 14 + HOLON_SUPERFRAME_BYTES);
}

export interface HolonBusEvent {
  seqNo: number;
  verdict: DemuxVerdict;
  crc32Hex: string;
  bofhR0: number;
  pfyR0: number;
  energyQ16: number;
  detail: string;
}

export class HolonNetworkBus {
  public tunedPid = DEFAULT_BEAM_PID_0D4F;
  public holonAddr = 0xb0002939;
  public groupMask = 0x00000001;
  public seqCounter = 0;
  public lastRxSeq = 0;

  public bofhRegs = new Int32Array(32);
  public pfyRegs = new Int32Array(32);
  public bofhEnergy = Q16_ONE;
  public pfyEnergy = Q16_ONE;

  public superframesSent = 0;
  public cellsStepped = 0;
  public cellsIdempotent = 0;
  public cellsNoiseDropped = 0;
  public lastSuperframe1316: Uint8Array = new Uint8Array(HOLON_SUPERFRAME_BYTES);
  public lastSpore64: Uint8Array = new Uint8Array(64);
  public events: HolonBusEvent[] = [];

  constructor() {
    this.reset();
  }

  public reset(): void {
    this.bofhRegs.fill(Q16_ONE);
    this.pfyRegs.fill(Q16_ONE);
    this.bofhEnergy = Q16_ONE;
    this.pfyEnergy = Q16_ONE;
    this.seqCounter = 0;
    this.lastRxSeq = 0;
    this.superframesSent = 0;
    this.cellsStepped = 0;
    this.cellsIdempotent = 0;
    this.cellsNoiseDropped = 0;
    this.events = [];
    this.lastSpore64 = packSporeFrame64({
      opcodes: [QuadbitOp.STAS, QuadbitOp.SMUL, QuadbitOp.LYAP, QuadbitOp.HALT],
      immediates: [SCALE_4D4F_Q16],
      energySnap: Q16_ONE,
    });
    const seedCell = packSimplexCell188({
      pid: this.tunedPid,
      continuityCc: 0,
      holonAddr: this.holonAddr,
      groupMask: this.groupMask,
      seqNo: 0,
      fgSpore64: this.lastSpore64,
      bgSpore64: this.lastSpore64,
    });
    this.lastSuperframe1316 = packHolonSuperframe1316([seedCell]);
  }

  public projectSporeOverDefaultNet(
    scaleQ16: number = SCALE_4D4F_Q16,
    opts: { repeatCarousel?: boolean; injectBitNoise?: boolean } = {}
  ): HolonBusEvent {
    if (!opts.repeatCarousel) this.seqCounter++;
    const activeSeq = Math.max(1, this.seqCounter);

    if (!opts.repeatCarousel && !opts.injectBitNoise && Math.abs(scaleQ16) < Q16_ONE) {
      this.bofhRegs[0] = q16Mul(this.bofhRegs[0], scaleQ16);
      this.bofhRegs[1] = this.bofhRegs[0];
      this.bofhEnergy = q16SatAdd(this.bofhEnergy, -0x100);
    }

    const spore = packSporeFrame64({
      opcodes: [QuadbitOp.STAS, QuadbitOp.SMUL, QuadbitOp.LYAP, QuadbitOp.HALT],
      immediates: [scaleQ16],
      energySnap: this.bofhEnergy,
      fnv1aSig: CLAN_SIGNATURE_SIEN,
    });
    this.lastSpore64 = spore;

    const cells: Uint8Array[] = [];
    for (let i = 0; i < CELLS_PER_SUPERFRAME; i++) {
      cells.push(
        packSimplexCell188({
          pid: this.tunedPid,
          continuityCc: (activeSeq + i) & 0x0f,
          holonAddr: this.holonAddr,
          groupMask: this.groupMask,
          seqNo: activeSeq,
          fgSpore64: spore,
          bgSpore64: spore,
        })
      );
    }

    const pureTx = packHolonSuperframe1316(cells);
    const wire8023 = transposeTo8023Shim(pureTx);
    if (opts.injectBitNoise) {
      for (let i = 0; i < CELLS_PER_SUPERFRAME; i++) {
        wire8023[14 + i * HOLON_CELL_BYTES + 34] ^= 0x01;
      }
    }

    this.superframesSent++;
    const pureRx = detransposeFrom8023Shim(wire8023);
    if (!pureRx) {
      this.cellsNoiseDropped += CELLS_PER_SUPERFRAME;
      return this.recordEvent(activeSeq, 'NOISE_DROPPED', 0, '0x4D4F transposer mismatch -> dropped at ingress');
    }

    this.lastSuperframe1316 = pureRx;
    let leadVerdict: DemuxVerdict = 'IDEMPOTENT_NOP';
    let leadCrc = 0;

    for (let i = 0; i < CELLS_PER_SUPERFRAME; i++) {
      const cell = pureRx.subarray(i * HOLON_CELL_BYTES, (i + 1) * HOLON_CELL_BYTES);
      const v = this.ingestSimplexCell(cell);
      const dv = new DataView(cell.buffer, cell.byteOffset, cell.byteLength);
      if (i === 0) {
        leadVerdict = v;
        leadCrc = dv.getUint32(0xb8, true);
      }
    }

    const detail =
      leadVerdict === 'VALID_STEPPED'
        ? `7x188B superframe admitted via 0x4D4F (cell[0] stepped, cells[1..6] idempotent)`
        : leadVerdict === 'IDEMPOTENT_NOP'
        ? `Carousel repeat seq #${activeSeq} <= lastRxSeq #${this.lastRxSeq}: zero-drift stasis`
        : `Bit corruption caught by MPEG-2 CRC-32 gate: discarded with zero state mutation`;

    return this.recordEvent(activeSeq, leadVerdict, leadCrc, detail);
  }

  private ingestSimplexCell(cell: Uint8Array): DemuxVerdict {
    if (cell.length !== HOLON_CELL_BYTES || cell[0] !== TS_SYNC_BYTE) {
      this.cellsNoiseDropped++;
      return 'NOISE_DROPPED';
    }
    const rxPid = (((cell[1] & 0x1f) << 8) | (cell[2] & 0xff)) & 0x1fff;
    if (rxPid !== this.tunedPid) {
      this.cellsNoiseDropped++;
      return 'NOISE_DROPPED';
    }

    const dv = new DataView(cell.buffer, cell.byteOffset, cell.byteLength);
    const expectedCrc = dv.getUint32(0xb8, true) >>> 0;
    if (crc32Mpeg2(cell, 184) !== expectedCrc) {
      this.cellsNoiseDropped++;
      return 'NOISE_DROPPED';
    }

    const pilotI = dv.getInt32(0x94, true);
    const pilotQ = dv.getInt32(0x98, true);
    const keyDig = dv.getUint32(0x9c, true) >>> 0;
    if (pilotI !== 3 * Q16_ONE || pilotQ !== -3 * Q16_ONE || keyDig !== DEFAULT_KEY_COMMIT) {
      this.cellsNoiseDropped++;
      return 'NOISE_DROPPED';
    }

    const seqNo = dv.getUint32(0x0c, true) >>> 0;
    if (seqNo <= this.lastRxSeq) {
      this.cellsIdempotent++;
      return 'IDEMPOTENT_NOP';
    }

    const magic = dv.getUint32(0x14, true) >>> 0;
    const sig = dv.getUint32(0x14 + 0x3c, true) >>> 0;
    const scaleQ16 = dv.getInt32(0x14 + 0x20, true);
    const energySnap = dv.getInt32(0x14 + 0x38, true);

    if (
      magic !== (QCNL10_MAGIC >>> 0) ||
      sig !== CLAN_SIGNATURE_SIEN ||
      scaleQ16 === Q16_MIN ||
      Math.abs(scaleQ16) >= Q16_ONE ||
      energySnap > this.pfyEnergy
    ) {
      this.cellsNoiseDropped++;
      return 'NOISE_DROPPED';
    }

    this.pfyRegs[0] = q16Mul(this.pfyRegs[0], scaleQ16);
    this.pfyRegs[1] = q16Mul(this.pfyRegs[1], scaleQ16);
    this.pfyEnergy = q16SatAdd(this.pfyEnergy, -0x100);
    this.lastRxSeq = seqNo;
    this.cellsStepped++;
    return 'VALID_STEPPED';
  }

  private recordEvent(seqNo: number, verdict: DemuxVerdict, crc: number, detail: string): HolonBusEvent {
    const ev: HolonBusEvent = {
      seqNo,
      verdict,
      crc32Hex: `0x${(crc >>> 0).toString(16).toUpperCase().padStart(8, '0')}`,
      bofhR0: this.bofhRegs[0],
      pfyR0: this.pfyRegs[0],
      energyQ16: this.pfyEnergy,
      detail,
    };
    this.events = [ev, ...this.events].slice(0, 24);
    return ev;
  }
}
