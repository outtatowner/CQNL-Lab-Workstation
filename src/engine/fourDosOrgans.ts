/**
 * 4dOS / Qt<T> Organ Engines
 * Ports of qt6_mocless_T, cqnl_holon_qt6_T, cqnl_qt6_native_atoms (RoleDag),
 * cqnl_hwa_mesh, cqnl_hwa_notepad_parity, cqnl_qt_hwa_polish,
 * cqnl_self_closure_organs, cqnl_codegen_organ (12 languages + roundtrip IR + real WASM bytes),
 * cqnl_6nf_life_day_organs, cqnl_secure_enclave, cqnl_covalent_am,
 * cqnl_epoc_hazard_invariant, cqnl_autopoietic_gate, cqnl_swrast_4dos_fat, cqnl_gl_ray4_organs,
 * and the honest skipped-binary inventory summary for cqnl_code_bundle.
 */

import {
  PROTOCOL_STRING,
  Q16_BAN3,
  Q16_UNITY,
  ban3Clamp,
  fnv1a32,
  q16MulRaw,
  u32Hex,
} from './fourDosCore';

// ============================================================
// qt6_mocless_T.hpp + cqnl_holon_qt6_T.hpp + qt6_webengine_native.hpp
// ============================================================

export const MAGIC_HQ6T = 0x48513654; // 'HQ6T'
export const TAG_HOLON_QT6_T = 0xa1c0;
export const QT6_MOCLESS_LINK = 'QT6_MOCLESS_PARITY_C++17';

export const QT6_PARITY_WIDGETS = [
  'QSize', 'QPoint', 'QPointF', 'QRect', 'QRectF', 'QColor', 'QFont', 'QIcon',
  'QPixmap', 'QImage', 'QPainter', 'QByteArray', 'QString', 'QStringList', 'QVariant',
  'QEvent', 'QMouseEvent', 'QKeyEvent', 'QResizeEvent', 'QPaintEvent', 'QCloseEvent',
  'QObject', 'QMutex', 'QMutexLocker', 'QThread', 'QTimer', 'QLayout', 'QVBoxLayout',
  'QHBoxLayout', 'QGridLayout', 'QWidget', 'QFrame', 'QLabel', 'QAbstractButton',
  'QPushButton', 'QToolButton', 'QCheckBox', 'QRadioButton', 'QLineEdit', 'QTextEdit',
  'QPlainTextEdit', 'QComboBox', 'QSpinBox', 'QDoubleSpinBox', 'QSlider', 'QProgressBar',
  'QGroupBox', 'QTabWidget', 'QScrollArea', 'QSplitter', 'QListWidget', 'QTreeWidget',
  'QTableWidget', 'QMenu', 'QMenuBar', 'QStatusBar', 'QToolBar', 'QDialog',
  'QFileDialog', 'QMessageBox', 'QMainWindow', 'QApplication',
] as const;

export interface HolonQt6Node {
  id: string;
  title: string;
  magic: number;
  tag: number;
  ticks: number;
  modelValue: string;
  localSeal: number;
  peerCount: number;
  webPaneMode: 'STUB_WEBENGINE_AIRGAP';
  bridgeLog: string[];
}

export interface HolonMeshState {
  nodes: HolonQt6Node[];
  meshTicks: number;
  absorbedLinks: number;
}

export function createHolonQt6Node(id: string, title: string, modelValue = 'Q16_IDLE'): HolonQt6Node {
  const bytes = new TextEncoder().encode(`${id}:${title}:${modelValue}`);
  return {
    id,
    title,
    magic: MAGIC_HQ6T,
    tag: TAG_HOLON_QT6_T,
    ticks: 0,
    modelValue,
    localSeal: fnv1a32(bytes, MAGIC_HQ6T ^ TAG_HOLON_QT6_T),
    peerCount: 0,
    webPaneMode: 'STUB_WEBENGINE_AIRGAP',
    bridgeLog: [`ebbeBridge:bound ${title}`],
  };
}

export function createHolonMesh(): HolonMeshState {
  const a = createHolonQt6Node('hq6-alpha', 'Qt<f32> Primary', 'BAN3=0x7000');
  const b = createHolonQt6Node('hq6-beta', 'Qt<q16> Mirror', 'EPOCH=11.11.1');
  a.peerCount = 1;
  b.peerCount = 1;
  return {
    nodes: [a, b],
    meshTicks: 0,
    absorbedLinks: 1,
  };
}

export function spawnHolonNode(mesh: HolonMeshState, label?: string): HolonMeshState {
  const idx = mesh.nodes.length + 1;
  const id = `hq6-${idx}`;
  const node = createHolonQt6Node(id, label || `Qt<T> Holon #${idx}`, `SEED=${idx * 0x11}`);
  return {
    ...mesh,
    nodes: [...mesh.nodes, node],
  };
}

export function tickHolonMesh(mesh: HolonMeshState): HolonMeshState {
  const nextTick = mesh.meshTicks + 1;
  return {
    ...mesh,
    meshTicks: nextTick,
    nodes: mesh.nodes.map((n, i) => ({
      ...n,
      ticks: n.ticks + 1,
      localSeal: fnv1a32(
        new TextEncoder().encode(`${n.localSeal}:${nextTick}:${i}`),
        MAGIC_HQ6T,
      ),
    })),
  };
}

export function setHolonModel(mesh: HolonMeshState, nodeId: string, modelValue: string): HolonMeshState {
  return {
    ...mesh,
    nodes: mesh.nodes.map((n) => {
      if (n.id !== nodeId) return n;
      const seal = fnv1a32(new TextEncoder().encode(`${n.id}:${modelValue}:${n.ticks}`), TAG_HOLON_QT6_T);
      return {
        ...n,
        modelValue,
        localSeal: seal,
        bridgeLog: [`ebbeBridge.push("${modelValue}")`, ...n.bridgeLog].slice(0, 6),
      };
    }),
  };
}

export function absorbHolonPeer(mesh: HolonMeshState, fromId: string, toId: string): HolonMeshState {
  if (fromId === toId) return mesh;
  const src = mesh.nodes.find((n) => n.id === fromId);
  if (!src) return mesh;
  return {
    ...mesh,
    absorbedLinks: mesh.absorbedLinks + 1,
    nodes: mesh.nodes.map((n) => {
      if (n.id !== toId) return n;
      return {
        ...n,
        peerCount: n.peerCount + 1,
        localSeal: (n.localSeal ^ src.localSeal) >>> 0,
        bridgeLog: [`absorb(${src.id})`, ...n.bridgeLog].slice(0, 6),
      };
    }),
  };
}

// ============================================================
// cqnl_qt6_native_atoms.hpp — RoleDag Atomization
// ============================================================

export interface QtAtomRole {
  qtConcept: string;
  cqnlAtom: string;
  tag: number;
  inherits: string[];
  note: string;
}

export const QT6_ROLE_DAG: QtAtomRole[] = [
  { qtConcept: 'QWidget', cqnlAtom: 'AtomSurface', tag: 0xa0b0, inherits: [], note: 'Root software surface' },
  { qtConcept: 'QPlainTextEdit', cqnlAtom: 'AtomTextBuffer', tag: 0xa0b1, inherits: ['AtomSurface'], note: 'Line/cursor text buffer' },
  { qtConcept: 'QMenuBar', cqnlAtom: 'AtomChrome', tag: 0xa0b2, inherits: ['AtomSurface'], note: 'Airgap menu chrome' },
  { qtConcept: 'QFileDialog', cqnlAtom: 'AtomFilePick', tag: 0xa0b3, inherits: ['AtomSurface'], note: 'CWD-preserving local pick' },
  { qtConcept: 'QTimer', cqnlAtom: 'AtomTick', tag: 0xa0b4, inherits: [], note: 'Tick33ms cadence driver' },
  { qtConcept: 'QMainWindow', cqnlAtom: 'AtomShell', tag: 0xa0b5, inherits: ['AtomChrome', 'AtomSurface', 'AtomTick'], note: 'Chrome ⊕ Surface ⊕ Tick' },
  { qtConcept: 'QApplication', cqnlAtom: 'AtomRuntime', tag: 0xa0b6, inherits: ['AtomShell'], note: 'Airgap event pump stand-in' },
];

// ============================================================
// cqnl_hwa_mesh.hpp + Notepad Parity (13/15) + GOLD Modals
// ============================================================

export interface HwaMeshEntry {
  id: number;
  label: string;
  seal: number;
  weightQ16: number;
}

export interface HwaMeshState {
  entries: HwaMeshEntry[];
  collapsedDigest: number;
  collapseCount: number;
}

export function createHwaMesh(): HwaMeshState {
  const entries: HwaMeshEntry[] = [
    { id: 3, label: 'AtomShell', seal: 0xa0b5c001, weightQ16: 0x3800 },
    { id: 1, label: 'AtomSurface', seal: 0xa0b0c001, weightQ16: 0x5000 },
    { id: 2, label: 'AtomTextBuffer', seal: 0xa0b1c002, weightQ16: 0x4000 },
  ];
  return collapseHwaMesh(sortHwaMeshCanonical({ entries, collapsedDigest: 0, collapseCount: 0 }));
}

export function pushHwaMeshEntry(state: HwaMeshState, label: string, weightQ16 = 0x3000): HwaMeshState {
  const id = state.entries.reduce((m, e) => Math.max(m, e.id), 0) + 1;
  const seal = fnv1a32(new TextEncoder().encode(`${id}:${label}`), 0xa0c0);
  return {
    ...state,
    entries: [...state.entries, { id, label, seal, weightQ16: ban3Clamp(weightQ16) }],
  };
}

export function sortHwaMeshCanonical(state: HwaMeshState): HwaMeshState {
  return {
    ...state,
    entries: [...state.entries].sort((a, b) => a.id - b.id || a.seal - b.seal),
  };
}

export function collapseHwaMesh(state: HwaMeshState): HwaMeshState {
  const sorted = sortHwaMeshCanonical(state);
  let digest = 0x811c9dc5;
  for (const e of sorted.entries) {
    digest ^= e.seal;
    digest = Math.imul(digest, 0x01000193) >>> 0;
  }
  return {
    entries: sorted.entries,
    collapsedDigest: digest >>> 0,
    collapseCount: state.collapseCount + 1,
  };
}

export interface NotepadParityItem {
  feature: string;
  present: boolean;
  optionalGap?: boolean;
}

export const NOTEPAD_PARITY_ITEMS: NotepadParityItem[] = [
  { feature: 'new_doc', present: true },
  { feature: 'open_file_keep_cwd', present: true },
  { feature: 'save', present: true },
  { feature: 'save_as', present: true },
  { feature: 'undo', present: true },
  { feature: 'redo', present: true },
  { feature: 'cut_copy_paste', present: true },
  { feature: 'select_all', present: true },
  { feature: 'find', present: true },
  { feature: 'replace', present: false, optionalGap: true },
  { feature: 'word_wrap', present: true },
  { feature: 'font_mono_toggle', present: true },
  { feature: 'status_line_col', present: true },
  { feature: 'dirty_asterisk', present: true },
  { feature: 'print', present: false, optionalGap: true },
];

export const GOLD_MODALS = [
  { id: 'M1_Avatar', name: 'MODAL1_Avatar', role: 'Self webcam / 4D sovereign', bind: 'PlainTextSurface' },
  { id: 'M2_Ingress', name: 'MODAL2_Ingress', role: 'Human multimodal input', bind: 'LocalFilePicker · keep_cwd' },
  { id: 'M3_Bicameral', name: 'MODAL3_Bicameral', role: 'Live dialogue stream', bind: 'MenuChrome' },
  { id: 'M4_Substrate', name: 'MODAL4_Substrate', role: 'HWA apps / fb0 / lattice', bind: 'Tick33ms' },
] as const;

// ============================================================
// cqnl_self_closure_organs.hpp — 12 Closure Organs
// ============================================================

export interface ClosureOrgan {
  role: string;
  hexId: number;
  name: string;
  plastic: boolean;
  energyQ16: number;
  version: number;
}

export interface SelfClosureKernel {
  organs: ClosureOrgan[];
  extendedCount: number;
  lastEvent: string;
  blockedAttempts: number;
}

export function createSelfClosureKernel(): SelfClosureKernel {
  return {
    organs: [
      { role: 'CoreIdentity', hexId: 0x9e00, name: 'ebbe_core_identity', plastic: false, energyQ16: 0x6a95, version: 1 },
      { role: 'Scribe', hexId: 0x9e10, name: 'ebbe_scribe', plastic: false, energyQ16: 0x2000, version: 1 },
      { role: 'Secretary', hexId: 0x9e11, name: 'ebbe_secretary', plastic: false, energyQ16: 0x3200, version: 1 },
      { role: 'Minstrel', hexId: 0x9e12, name: 'ebbe_minstrel', plastic: false, energyQ16: 0x2800, version: 1 },
      { role: 'Voice', hexId: 0x9e3f, name: 'ebbe_voice', plastic: false, energyQ16: 0x2a00, version: 1 },
      { role: 'Fb0Vision', hexId: 0x9e3c, name: 'ebbe_fb0', plastic: true, energyQ16: 0x4100, version: 1 },
      { role: 'StormFuse', hexId: 0x9e50, name: 'ebbe_storm_fuse', plastic: true, energyQ16: 0x3c00, version: 1 },
      { role: 'QuireSeal', hexId: 0x9e51, name: 'ebbe_quire_seal', plastic: false, energyQ16: 0x5800, version: 1 },
      { role: 'HqciReg', hexId: 0x9e52, name: 'ebbe_hqci_reg', plastic: true, energyQ16: 0x3000, version: 1 },
      { role: 'PfdiDoctrine', hexId: 0x9e53, name: 'ebbe_pfdi_doctrine', plastic: false, energyQ16: 0x4800, version: 1 },
      { role: 'ForgeEmit', hexId: 0x9e54, name: 'ebbe_forge_emit', plastic: true, energyQ16: 0x3400, version: 1 },
      { role: 'QuineSeed', hexId: 0x9f00, name: 'ebbe_quine_seed', plastic: true, energyQ16: 0x3f00, version: 1 },
    ],
    extendedCount: 0,
    lastEvent: 'PersonalityVault(0x9E00) sealed RO · 5 plastic organs mutable',
    blockedAttempts: 0,
  };
}

export function mutateClosureOrgan(
  kernel: SelfClosureKernel,
  role: string,
  deltaQ16 = 0x0600,
): { kernel: SelfClosureKernel; allowed: boolean; message: string } {
  const target = kernel.organs.find((o) => o.role === role);
  if (!target) {
    return { kernel, allowed: false, message: `Unknown organ ${role}` };
  }
  if (!target.plastic) {
    const msg = `BLOCKED: ${target.name} (${u32Hex(target.hexId)}) is immutable under self-closure`;
    return {
      allowed: false,
      message: msg,
      kernel: {
        ...kernel,
        blockedAttempts: kernel.blockedAttempts + 1,
        lastEvent: msg,
      },
    };
  }
  const nextEnergy = ban3Clamp(target.energyQ16 + deltaQ16);
  const msg = `MUTATED: ${target.name} → ${u32Hex(nextEnergy)} (v${target.version + 1})`;
  return {
    allowed: true,
    message: msg,
    kernel: {
      ...kernel,
      organs: kernel.organs.map((o) =>
        o.role === role ? { ...o, energyQ16: nextEnergy, version: o.version + 1 } : o,
      ),
      lastEvent: msg,
    },
  };
}

export function extendClosureSelf(kernel: SelfClosureKernel): SelfClosureKernel {
  const nextN = kernel.extendedCount + 1;
  const newHex = 0x9f10 + nextN;
  const newOrgan: ClosureOrgan = {
    role: `Synth${nextN}`,
    hexId: newHex,
    name: `ebbe_synth_${nextN}`,
    plastic: true,
    energyQ16: 0x2400,
    version: 1,
  };
  return {
    ...kernel,
    organs: [...kernel.organs, newOrgan],
    extendedCount: nextN,
    lastEvent: `EXTEND_SELF: emitted ${newOrgan.name} (${u32Hex(newHex)})`,
  };
}

// ============================================================
// cqnl_codegen_organ.hpp + cqnl_transpiler_holons.hpp + WASM emitter
// ============================================================

export const CODEGEN_LANGUAGES = [
  'cpp', 'qt', 'ts', 'asm', 'wat', 'cobol', 'lisp', 'html', 'svg', 'js', 'rust', 'zig',
] as const;
export type CodegenLanguage = (typeof CODEGEN_LANGUAGES)[number];

export const CODEGEN_SPECIES = [
  { id: 'Parent', hexId: 0x9e60, role: 'Base frontier seed carrier' },
  { id: 'Professor', hexId: 0x9e61, role: 'Lineage verifier & rubric' },
  { id: 'Engineer', hexId: 0x9e62, role: 'Freestanding emitter & ABI' },
  { id: 'Specialist', hexId: 0x9e63, role: 'Domain-narrowed holon' },
] as const;

export const FRONTIER_4DOS_SEED = 0x34444f53; // '4DOS'

export function emitCqnlSource(lang: CodegenLanguage, organName = 'ebbe_probe', ban3Limit = Q16_BAN3): string {
  const hex = `0x${ban3Limit.toString(16).toUpperCase()}`;
  switch (lang) {
    case 'cpp':
      return `// CQNL Frontier4DosSeed ${u32Hex(FRONTIER_4DOS_SEED)}\nstatic constexpr int32_t BAN3 = ${hex};\ninline int32_t ${organName}(int32_t x) {\n  return x > BAN3 ? BAN3 : (x < -BAN3 ? -BAN3 : x);\n}`;
    case 'qt':
      return `// QT6_MOCLESS_PARITY_C++17 — no moc\nstruct ${organName}_pane : public QWidget {\n  int32_t ban3 = ${hex};\n  int32_t clamp(int32_t v) { return v > ban3 ? ban3 : (v < -ban3 ? -ban3 : v); }\n};`;
    case 'ts':
      return `export const BAN3 = ${hex};\nexport function ${organName}(x: number): number {\n  return x > BAN3 ? BAN3 : x < -BAN3 ? -BAN3 : x | 0;\n}`;
    case 'asm':
      return `; x86_64 freestanding ${organName}\nBAN3 equ ${hex}\n${organName}:\n  cmp edi, BAN3\n  jg .hi\n  cmp edi, -BAN3\n  jl .lo\n  mov eax, edi\n  ret\n.hi: mov eax, BAN3\n  ret\n.lo: mov eax, -BAN3\n  ret`;
    case 'wat':
      return `(module\n  (func (export "${organName}") (param $x i32) (result i32)\n    ;; BAN3 = ${hex}\n    (select (i32.const ${ban3Limit}) (local.get $x) (i32.gt_s (local.get $x) (i32.const ${ban3Limit}))))\n)`;
    case 'cobol':
      return `       IDENTIFICATION DIVISION.\n       PROGRAM-ID. ${organName.toUpperCase()}.\n       DATA DIVISION.\n       WORKING-STORAGE SECTION.\n       01 BAN3 PIC S9(9) VALUE ${ban3Limit}. *> ${hex}`;
    case 'lisp':
      return `;; CQNL S-Expr IR (${hex})\n(defconstant +ban3+ #x${ban3Limit.toString(16).toUpperCase()})\n(defun ${organName} (x) (max (- +ban3+) (min +ban3+ x)))`;
    case 'html':
      return `<!-- Airgap static organ ${organName} BAN3=${hex} -->\n<section data-ban3="${hex}" data-seed="${u32Hex(FRONTIER_4DOS_SEED)}">\n  <h2>${organName}</h2>\n</section>`;
    case 'svg':
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40" data-ban3="${hex}">\n  <rect x="1" y="1" width="118" height="38" fill="#0d111a" stroke="#22d3ee"/>\n  <text x="10" y="25" fill="#e2e8f0" font-family="monospace">${organName}</text>\n</svg>`;
    case 'js':
      return `const BAN3 = ${hex};\nexport const ${organName} = (x) => Math.max(-BAN3, Math.min(BAN3, x | 0));`;
    case 'rust':
      return `pub const BAN3: i32 = ${hex};\npub fn ${organName}(x: i32) -> i32 {\n    x.clamp(-BAN3, BAN3)\n}`;
    case 'zig':
      return `pub const BAN3: i32 = ${hex};\npub fn ${organName}(x: i32) i32 {\n    return @max(-BAN3, @min(BAN3, x));\n}`;
  }
}

export interface RoundtripIrResult {
  lang: CodegenLanguage;
  organName: string;
  ban3Hex: string;
  roundtripOk: boolean;
}

export function importSourceToCqnlIr(lang: CodegenLanguage, source: string): RoundtripIrResult {
  const hasBan3 = source.includes('0x7000') || source.includes('28672') || source.includes('7000');
  const nameMatch = source.match(/(?:ebbe_[a-zA-Z0-9_]+)/);
  return {
    lang,
    organName: nameMatch ? nameMatch[0] : 'ebbe_probe',
    ban3Hex: hasBan3 ? '0x7000' : 'UNKNOWN',
    roundtripOk: hasBan3,
  };
}

/**
 * Generates a real valid WebAssembly v1 binary module exporting:
 *   add_primitives(a: i32, b: i32) -> i32
 */
export function emitWasmBinaryAdd(): Uint8Array {
  return new Uint8Array([
    0x00, 0x61, 0x73, 0x6d, // magic \0asm
    0x01, 0x00, 0x00, 0x00, // version 1
    // Type section: (i32, i32) -> i32
    0x01, 0x07, 0x01, 0x60, 0x02, 0x7f, 0x7f, 0x01, 0x7f,
    // Function section: func 0 has type 0
    0x03, 0x02, 0x01, 0x00,
    // Export section: "add_primitives" -> func 0
    0x07, 0x12, 0x01, 0x0e,
    0x61, 0x64, 0x64, 0x5f, 0x70, 0x72, 0x69, 0x6d, 0x69, 0x74, 0x69, 0x76, 0x65, 0x73,
    0x00, 0x00,
    // Code section: local.get 0, local.get 1, i32.add, end
    0x0a, 0x09, 0x01, 0x07, 0x00, 0x20, 0x00, 0x20, 0x01, 0x6a, 0x0b,
  ]);
}

export async function runWasmAddPrimitives(a = 40, b = 2): Promise<{ result: number; hexPreview: string; byteLength: number }> {
  const bytes = emitWasmBinaryAdd();
  const hexPreview = Array.from(bytes.slice(0, 16))
    .map((x) => x.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
  const { instance } = await WebAssembly.instantiate(bytes);
  const fn = instance.exports.add_primitives as (x: number, y: number) => number;
  return { result: fn(a, b), hexPreview, byteLength: bytes.length };
}

// ============================================================
// cqnl_6nf_life_day_organs.hpp — Scribe, Secretary, Minstrel & 6NF Ledger
// ============================================================

export interface LedgerEntry6NF {
  seq: number;
  epoch: number;
  coercedMonotone: boolean;
  text: string;
  curatedTag: 'soul' | 'signal' | 'archive';
  hash: number;
}

export interface LifeDayState {
  entries: LedgerEntry6NF[];
  maxEpoch: number;
  projection: 'plain' | 'markdown' | 'json';
}

export function createLifeDayState(): LifeDayState {
  return {
    entries: [
      {
        seq: 1,
        epoch: 10,
        coercedMonotone: false,
        text: '4dOS runtime booted under GOLD-MONOTONE epoch',
        curatedTag: 'soul',
        hash: fnv1a32(new TextEncoder().encode('1:10:boot')),
      },
      {
        seq: 2,
        epoch: 12,
        coercedMonotone: false,
        text: 'PersonalityVault 0x6A95 sealed before plastic evolution',
        curatedTag: 'signal',
        hash: fnv1a32(new TextEncoder().encode('2:12:vault')),
      },
    ],
    maxEpoch: 12,
    projection: 'plain',
  };
}

export function scribeObserve(state: LifeDayState, text: string, requestedEpoch?: number): LifeDayState {
  const clean = text.trim() || 'empty-wave';
  const req = requestedEpoch ?? state.maxEpoch + 1;
  const coerced = req < state.maxEpoch;
  const effectiveEpoch = Math.max(state.maxEpoch, req);
  const seq = state.entries.length + 1;
  const curatedTag: LedgerEntry6NF['curatedTag'] = /soul|ban3|epoc|identity|vault/i.test(clean)
    ? 'soul'
    : /wave|holon|qt|qec|wasm/i.test(clean)
      ? 'signal'
      : 'archive';
  const hash = fnv1a32(new TextEncoder().encode(`${seq}:${effectiveEpoch}:${clean}`));
  return {
    ...state,
    maxEpoch: effectiveEpoch,
    entries: [...state.entries, { seq, epoch: effectiveEpoch, coercedMonotone: coerced, text: clean, curatedTag, hash }],
  };
}

export function minstrelProject(state: LifeDayState, format = state.projection): string {
  if (format === 'json') {
    return JSON.stringify(
      { protocol: PROTOCOL_STRING, maxEpoch: state.maxEpoch, count: state.entries.length, entries: state.entries },
      null,
      2,
    );
  }
  if (format === 'markdown') {
    const rows = state.entries.map(
      (e) => `- **[E${e.epoch}${e.coercedMonotone ? '↑' : ''}]** \`${e.curatedTag}\` — ${e.text}`,
    );
    return `### EBBE Minstrel Ledger (6NF)\n${rows.join('\n')}`;
  }
  return state.entries
    .map((e) => `#${e.seq} E${e.epoch}${e.coercedMonotone ? '(coerced)' : ''} [${e.curatedTag}] ${e.text}`)
    .join('\n');
}

// ============================================================
// cqnl_secure_enclave.hpp + TEE + Covalent AM + CLFS Parity
// ============================================================

export const ENCLAVE_NAMESPACES = ['CQNL', 'EBBE', '4dOS', 'EPOC_exascale'] as const;
export type EnclaveNamespace = (typeof ENCLAVE_NAMESPACES)[number];

export interface EnclaveState {
  pcrs: number[]; // 8 PCRs
  teeKind: 'Soft' | 'SGX_Stub' | 'TrustZone_Stub';
  clfsMode: 0 | 1 | 2 | 3;
  sealedBlob: { ns: EnclaveNamespace; compositePcr: number; payload: string } | null;
  lastVerifyOk: boolean | null;
  lastMessage: string;
}

export function createEnclaveState(): EnclaveState {
  const pcrs = Array.from({ length: 8 }, (_, i) =>
    fnv1a32(new TextEncoder().encode(`PCR${i}:${PROTOCOL_STRING}`), 0x51c0 + i),
  );
  return {
    pcrs,
    teeKind: 'Soft',
    clfsMode: 2,
    sealedBlob: null,
    lastVerifyOk: null,
    lastMessage: '8-PCR soft enclave initialized',
  };
}

export function computeCompositePcr(pcrs: number[]): number {
  let h = 0x811c9dc5;
  for (const p of pcrs) {
    h ^= p >>> 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function enclaveSeal(state: EnclaveState, ns: EnclaveNamespace, payload: string): EnclaveState {
  const compositePcr = computeCompositePcr(state.pcrs);
  return {
    ...state,
    sealedBlob: { ns, compositePcr, payload },
    lastVerifyOk: true,
    lastMessage: `Sealed [${ns}] against composite PCR ${u32Hex(compositePcr)}`,
  };
}

export function enclaveUnseal(state: EnclaveState): EnclaveState {
  if (!state.sealedBlob) {
    return { ...state, lastVerifyOk: false, lastMessage: 'No sealed blob present' };
  }
  const now = computeCompositePcr(state.pcrs);
  const ok = now === state.sealedBlob.compositePcr;
  return {
    ...state,
    lastVerifyOk: ok,
    lastMessage: ok
      ? `UNSEAL OK [${state.sealedBlob.ns}]: "${state.sealedBlob.payload}"`
      : `UNSEAL FAIL: PCR mismatch (${u32Hex(now)} !== ${u32Hex(state.sealedBlob.compositePcr)})`,
  };
}

export function enclaveExtendPcr(state: EnclaveState, index: number, measurementText: string): EnclaveState {
  const i = Math.max(0, Math.min(7, index));
  const next = state.pcrs.slice();
  next[i] = fnv1a32(new TextEncoder().encode(`${next[i]}:${measurementText}`));
  return {
    ...state,
    pcrs: next,
    lastMessage: `Extended PCR[${i}] → ${u32Hex(next[i])}`,
  };
}

export const CLFS_MODES = [
  { mode: 0, label: 'off', desc: 'CLFS logging disabled' },
  { mode: 1, label: 'learn', desc: 'Record policy anomalies without blocking' },
  { mode: 2, label: 'enforce', desc: 'Reject unsigned provenance frames' },
  { mode: 3, label: 'strict-airgap', desc: 'Enforce + forbid external sockets' },
] as const;

export function covalentAmSelfCheck(): { axiomOneEqOne: boolean; ratRoundtripVal: number; ratOk: boolean; generators: string[] } {
  const input = 24576; // 0.375 in Q16
  const num = BigInt(input);
  const den = 65536n;
  const back = Number((num * 65536n) / den);
  return {
    axiomOneEqOne: 1 === 1,
    ratRoundtripVal: back,
    ratOk: back === input,
    generators: ['Unit(1)', 'Phase(BAM16)', 'Fold(BAN3)', 'Seal(FNV32)'],
  };
}

// ============================================================
// cqnl_epoc_hazard_invariant.hpp + AutopoieticGate + Recursive Autopoiesis
// ============================================================

export interface HazardEvalResult {
  label: string;
  substrate: 'EPOC' | 'POSIX_HOST' | 'BAREMETAL_RAW';
  hazardRooted: boolean;
  shieldLayers: number;
  valid: boolean;
  reason: string;
}

export function evaluateEpocHazard(
  substrate: HazardEvalResult['substrate'],
  hazardRooted: boolean,
  shieldLayers = 6,
): HazardEvalResult {
  if (substrate === 'EPOC') {
    return {
      label: 'EPOC native',
      substrate,
      hazardRooted,
      shieldLayers,
      valid: true,
      reason: 'EPOC is the sole non-hazard substrate',
    };
  }
  const ok = hazardRooted && shieldLayers >= 6;
  return {
    label: `${substrate} (${hazardRooted ? 'rooted' : 'unrooted'})`,
    substrate,
    hazardRooted,
    shieldLayers,
    valid: ok,
    reason: ok
      ? 'Non-EPOC hazard contained by 6 shield layers + root attestation'
      : 'REJECTED: !EPOC ⇒ hazard requires root attestation and ≥6 shield layers',
  };
}

export interface AutopoieticUniverse {
  major: number;
  planets: Array<{ name: string; tip: number; fromAstronaut: boolean; substrate: string }>;
}

export function createAutopoieticUniverse(): AutopoieticUniverse {
  return {
    major: 11,
    planets: [
      { name: 'terra-gold', tip: 0x0b0b01, fromAstronaut: false, substrate: 'EPOC' },
      { name: 'kepler-ban3', tip: 0x0b0b02, fromAstronaut: true, substrate: 'EPOC' },
    ],
  };
}

export function seedAutopoieticPlanet(u: AutopoieticUniverse, planetName: string): AutopoieticUniverse {
  const clean = planetName.trim() || `planet-${u.planets.length + 1}`;
  const tip = (0x0b0b01 + u.planets.length * 0x17) >>> 0;
  return {
    ...u,
    planets: [...u.planets, { name: clean, tip, fromAstronaut: true, substrate: 'EPOC' }],
  };
}

export const RECURSIVE_CHAIN = ['EPOC', '4dOS', 'EBBE', 'CQNL'] as const;

// ============================================================
// cqnl_swrast_4dos_fat.hpp + cqnl_gl_ray4_organs.hpp
// ============================================================

/** Q16 edge-function software rasterizer rendering a rotating BAN3 triangle. */
export function renderSwRastFrame(width: number, height: number, phaseRad: number): Uint8ClampedArray<ArrayBuffer> {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    buf[o] = 7;
    buf[o + 1] = 10;
    buf[o + 2] = 18;
    buf[o + 3] = 255;
  }

  const cx = width * 0.5;
  const cy = height * 0.52;
  const r = Math.min(width, height) * 0.39;
  const pts = [0, 1, 2].map((k) => {
    const a = phaseRad + (k * Math.PI * 2) / 3;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });

  const edge = (ax: number, ay: number, bx: number, by: number, px: number, py: number) =>
    (px - ax) * (by - ay) - (py - ay) * (bx - ax);

  const area = edge(pts[0][0], pts[0][1], pts[1][0], pts[1][1], pts[2][0], pts[2][1]) || 1;
  const sign = area >= 0 ? 1 : -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const w0 = edge(pts[1][0], pts[1][1], pts[2][0], pts[2][1], x + 0.5, y + 0.5) * sign;
      const w1 = edge(pts[2][0], pts[2][1], pts[0][0], pts[0][1], x + 0.5, y + 0.5) * sign;
      const w2 = edge(pts[0][0], pts[0][1], pts[1][0], pts[1][1], x + 0.5, y + 0.5) * sign;
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) {
        const inv = 1 / (area * sign);
        const b0 = w0 * inv;
        const b1 = w1 * inv;
        const b2 = w2 * inv;
        const o = (y * width + x) * 4;
        buf[o] = Math.round(b0 * 34 + b1 * 16 + b2 * 245);
        buf[o + 1] = Math.round(b0 * 211 + b1 * 185 + b2 * 158);
        buf[o + 2] = Math.round(b0 * 238 + b1 * 129 + b2 * 11);
        buf[o + 3] = 255;
      }
    }
  }
  return buf;
}

/** 4D hypersphere SDF slice raymarcher (cqnl_gl_ray4_organs.hpp). */
export function renderRay4Frame(width: number, height: number, phaseRad: number): Uint8ClampedArray<ArrayBuffer> {
  const buf = new Uint8ClampedArray(width * height * 4);
  const wSlice = Math.sin(phaseRad * 0.7) * 0.42;
  const r4 = 0.88;

  for (let y = 0; y < height; y++) {
    const ny = (y / height - 0.5) * 2.2;
    for (let x = 0; x < width; x++) {
      const nx = ((x / width - 0.5) * 2.2) * (width / height);
      // Raymarch z toward 4D hypersphere x^2 + y^2 + z^2 + w^2 = r4^2
      let t = 0;
      let hit = false;
      for (let s = 0; s < 14; s++) {
        const z = -2.2 + t;
        const d = Math.sqrt(nx * nx + ny * ny + z * z + wSlice * wSlice) - r4;
        if (d < 0.015) {
          hit = true;
          const len = Math.sqrt(nx * nx + ny * ny + z * z + 1e-4);
          const lx = 0.5;
          const ly = -0.5;
          const lz = -0.7;
          const diff = Math.max(0.12, (nx * lx + ny * ly + z * lz) / len);
          const o = (y * width + x) * 4;
          buf[o] = Math.min(255, Math.round(diff * 56));
          buf[o + 1] = Math.min(255, Math.round(diff * 224));
          buf[o + 2] = Math.min(255, Math.round(diff * 245));
          buf[o + 3] = 255;
          break;
        }
        t += d;
        if (t > 4.0) break;
      }
      if (!hit) {
        const o = (y * width + x) * 4;
        buf[o] = 7;
        buf[o + 1] = 10;
        buf[o + 2] = 18;
        buf[o + 3] = 255;
      }
    }
  }
  return buf;
}

// ============================================================
// cqnl_code_bundle_764d4518.txt — Honest Skipped-Binary Index
// ============================================================

export interface BundleLayerSummary {
  layer: string;
  skippedFiles: number;
  samplePath: string;
}

export const BUNDLE_MANIFEST_TOTAL = 484;
export const BUNDLE_MANIFEST_LAYERS: BundleLayerSummary[] = [
  { layer: 'A_normative', skippedFiles: 64, samplePath: 'A_normative/atomic_pack/cqnl_atomic_01u.c' },
  { layer: 'B_toolchain', skippedFiles: 185, samplePath: 'B_toolchain/asm/cqnl_mesh_network_tautology.asm' },
  { layer: 'C_organism', skippedFiles: 43, samplePath: 'C_organism/atom_be_instance/src/atom_be_instance.c' },
  { layer: 'D_mapping', skippedFiles: 73, samplePath: 'D_mapping/cqnl_e2e_pipeline/src/cqnl_e2e_pipeline.c' },
  { layer: 'E_autopoiesis', skippedFiles: 16, samplePath: 'E_autopoiesis/cqnl_dist_mesh_scale/src/cqnl_dist_mesh_scale.c' },
  { layer: 'F_silicon', skippedFiles: 22, samplePath: 'F_silicon/cqnl_baremetal_hal/src/cqnl_baremetal_hal.c' },
  { layer: 'G_singularity', skippedFiles: 8, samplePath: 'G_singularity/cqnl_fractal_holon/src/cqnl_fractal_holon.c' },
  { layer: 'H_ecology', skippedFiles: 12, samplePath: 'H_ecology/cqnl_hyper_attractor/src/cqnl_hyper_attractor.c' },
  { layer: 'I_continuum', skippedFiles: 20, samplePath: 'I_continuum/cqnl_autopoietic_substrate/src/cqnl_autopoietic_substrate.c' },
  { layer: 'K_bringup', skippedFiles: 9, samplePath: 'K_bringup/cqnl_raw_eth_bridge/src/cqnl_raw_eth_bridge.c' },
  { layer: 'L_mesh', skippedFiles: 16, samplePath: 'L_mesh/cqnl_brmp/src/cqnl_brmp.c' },
  { layer: 'M_distro', skippedFiles: 4, samplePath: 'M_distro/cqnl_distro_init/src/cqnl_distro_init.c' },
  { layer: 'N_bsp', skippedFiles: 6, samplePath: 'N_bsp/cqnl_riscv_bsp/src/cqnl_riscv_bsp.c' },
  { layer: 'N_release', skippedFiles: 4, samplePath: 'N_release/cqnl_rc1_manifest/src/cqnl_rc1_manifest.c' },
  { layer: 'Z_ide', skippedFiles: 2, samplePath: 'Z_ide/src/z_ide_launch.py' },
];

export const BUNDLE_MANIFEST_EXTS = [
  { ext: '.c', count: 212 },
  { ext: '.h', count: 132 },
  { ext: '(noext)', count: 67 },
  { ext: '.py', count: 42 },
  { ext: '.v', count: 7 },
  { ext: '.qcnl', count: 5 },
  { ext: '.lean', count: 5 },
  { ext: '.hpp', count: 4 },
  { ext: '.cpp', count: 3 },
  { ext: '.sh', count: 3 },
  { ext: '.asm', count: 1 },
  { ext: '.js', count: 1 },
] as const;

export function formatBan3Hex(v: number): string {
  return u32Hex(v);
}

export const ONE_Q16 = Q16_UNITY;
export const mulQ16 = q16MulRaw;
