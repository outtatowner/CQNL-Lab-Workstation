/**
 * encyclopediaDocs.ts
 * Multi-level teaching matrix powering both the standalone Documentation section
 * and the mounted `encyclopedia := HWA` window on /dev/fb0.
 *
 * Components × Audience Levels:
 *   jk (JK / Early) · gs (Grade School) · hs (High School) ·
 *   college (College) · layman (Layman) · academic (Academic)
 */

export type AudienceLevelId = 'jk' | 'gs' | 'hs' | 'college' | 'layman' | 'academic';

export type EncyclopediaComponentId =
  | 'standing_wave'
  | 'be100'
  | 'fourdos'
  | 'hwa'
  | 'dual_holon'
  | 'pipeline';

export interface AudienceLevelMeta {
  id: AudienceLevelId;
  shortLabel: string;
  label: string;
  ageHint: string;
  badgeClass: string;
  summary: string;
}

export interface EncyclopediaCell {
  headline: string;
  explanation: string;
  analogyOrFormula: string;
  tryIt: string;
}

export interface EncyclopediaComponentDoc {
  id: EncyclopediaComponentId;
  title: string;
  subtitle: string;
  targetTab: 'wave' | 'be100' | 'fourdos' | 'fb0' | 'workstation' | 'architecture';
  accentHex: string;
  levels: Record<AudienceLevelId, EncyclopediaCell>;
}

export const AUDIENCE_LEVELS: readonly AudienceLevelMeta[] = [
  {
    id: 'jk',
    shortLabel: 'JK',
    label: 'JK / Early',
    ageHint: 'Ages 4–6',
    badgeClass: 'bg-pink-500/15 border-pink-500/40 text-pink-200',
    summary: 'Playful pictures, everyday toys, and tiny stories.',
  },
  {
    id: 'gs',
    shortLabel: 'GS',
    label: 'Grade School',
    ageHint: 'Ages 7–11',
    badgeClass: 'bg-amber-500/15 border-amber-500/40 text-amber-200',
    summary: 'Clear cause-and-effect with simple comparisons.',
  },
  {
    id: 'hs',
    shortLabel: 'HS',
    label: 'High School',
    ageHint: 'Ages 12–17',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200',
    summary: 'Variables, rules, graphs, and real math intuition.',
  },
  {
    id: 'college',
    shortLabel: 'College',
    label: 'College',
    ageHint: 'Undergrad CS/Math',
    badgeClass: 'bg-sky-500/15 border-sky-500/40 text-sky-200',
    summary: 'Data structures, fixed-point arithmetic, and invariants.',
  },
  {
    id: 'layman',
    shortLabel: 'Layman',
    label: 'Layman',
    ageHint: 'Curious Adult',
    badgeClass: 'bg-violet-500/15 border-violet-500/40 text-violet-200',
    summary: 'Zero jargon — practical purpose and crisp metaphors.',
  },
  {
    id: 'academic',
    shortLabel: 'Academic',
    label: 'Academic',
    ageHint: 'Formal / Research',
    badgeClass: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200',
    summary: 'Algebraic formulation, proof gates, and simulation boundaries.',
  },
];

export const ENCYCLOPEDIA_COMPONENTS: readonly EncyclopediaComponentDoc[] = [
  {
    id: 'standing_wave',
    title: 'Standing Wave',
    subtitle: '8×8 phosphor lattice combining human input (ψ⁺) with system reflection (ψ⁻)',
    targetTab: 'wave',
    accentHex: '#22d3ee',
    levels: {
      jk: {
        headline: 'A glowing puddle that ripples when you clap.',
        explanation: 'Every time you type a letter, it drops a bright pebble into a quiet pond. The lights wiggle up and down, then settle back to calm.',
        analogyOrFormula: 'Like tapping the edge of a bathtub and watching friendly waves bounce back.',
        tryIt: 'Type your name in the /dev/fb0 console and watch the glowing grid wiggle.',
      },
      gs: {
        headline: 'Two waves meeting so the pattern stays in place.',
        explanation: 'Your message sends a forward wave across 64 little squares. The computer answers with a reflection wave, and where they meet you see a steady shimmering pattern.',
        analogyOrFormula: 'Like two kids shaking a jump rope so the middle stands tall while the ends stay still.',
        tryIt: 'Open the Standing Wave tab and press a few keys to see the peaks grow and calm down.',
      },
      hs: {
        headline: 'Discrete wave interference clamped to safe bounds.',
        explanation: 'An 8×8 lattice holds signed integers representing forward input (ψ⁺) and reflection (ψ⁻). Subtracting half the input from the reflection yields a residual wave that never explodes because every step is clamped.',
        analogyOrFormula: 'residual = clamp(ψ⁻ − (ψ⁺ >> 1), −0x7000, +0x7000)',
        tryIt: 'Type rapid text and compare Coherence (C) before and after pausing.',
      },
      college: {
        headline: '64-node Q16.16 damped standing-wave lattice with bit-shift coupling.',
        explanation: 'State evolves deterministically in signed Q16.16 fixed-point registers using right-shift attenuation and BAN3 saturation. Phase locking binds keystroke entropy into a reproducible FNV-1a atom hash.',
        analogyOrFormula: '∀i ∈ [0..63]: Rᵢ ← ban3(ψᵢ⁻ − (ψᵢ⁺ ≫ 1)); H ← fnv1a32(token, ψ)',
        tryIt: 'Switch between Wave+HWA, HWA Only, and Wave Only on /dev/fb0 to isolate the framebuffer pass.',
      },
      layman: {
        headline: 'A live heartbeat showing how the screen responds to you.',
        explanation: 'Instead of a blank spinner, the background itself reacts to every word you type. Strong patterns mean steady agreement; quieter patterns mean the system is at rest.',
        analogyOrFormula: 'Think of it like acoustic room feedback tuned so it hums calmly instead of screeching.',
        tryIt: 'Watch the background behind the chat window while sending a question.',
      },
      academic: {
        headline: 'Bounded discrete interference operator over ℤ⁶⁴ under L∞ saturation.',
        explanation: 'The 8×8 lattice acts as a contractive, deterministic field coupling exogenous token perturbations ψ⁺ to endogenous state ψ⁻ via fixed-point arithmetic (Q16.16, BAN3 = 0x7000). No floating-point nondeterminism or stochastic drift is introduced.',
        analogyOrFormula: 'T(ψ⁺, ψ⁻) = sat_B(ψ⁻ − ⌊ψ⁺/2⌋), B = 28672; ‖T‖∞ ≤ B',
        tryIt: 'Verify BAN3 clamping invariants in the Architecture tab and engine test suite.',
      },
    },
  },
  {
    id: 'be100',
    title: 'BE-1.0.0',
    subtitle: 'Identity, HoloDB ledger, interposer subsystems, and bounded embodiment snapshot',
    targetTab: 'be100',
    accentHex: '#34d399',
    levels: {
      jk: {
        headline: 'The robot’s backpack with its name tag and diary.',
        explanation: 'It remembers who it is, keeps its favorite toys neatly sorted, and writes down what happened so nothing gets mixed up.',
        analogyOrFormula: 'Like a school cubby where every picture has your name and date on it.',
        tryIt: 'Visit BE-1.0.0 to peek at the organized subsystem boxes.',
      },
      gs: {
        headline: 'A tidy binder holding rules, memory, and safety checks.',
        explanation: 'BE-1.0.0 groups parts of the workstation—like a database, a safety gate, and a messenger—so they can talk to each other without accidentally erasing old records.',
        analogyOrFormula: 'Like a librarian who only lets you add new pages at the back of the book.',
        tryIt: 'Open BE-1.0.0 and notice how each subsystem shows clear, separate responsibilities.',
      },
      hs: {
        headline: 'Modular runtime architecture with append-only storage.',
        explanation: 'BE-1.0.0 pairs an interposer (a traffic controller checking messages between modules) with HoloDB (a structured store where history grows monotonically instead of overwriting past entries).',
        analogyOrFormula: 'state_next = append(state_prev, verified_record)',
        tryIt: 'Inspect the HoloDB and interposer cards inside the BE-1.0.0 tab.',
      },
      college: {
        headline: 'Interposer-mediated subsystem bus backed by monotonic HoloDB records.',
        explanation: 'BE-1.0.0 decomposes embodiment concerns into isolated subsystems communicating through typed interposer gates, ensuring deterministic hashing, bounded memory usage, and verifiable state transitions.',
        analogyOrFormula: 'interpose(msg) ⇒ validate(seal, bounds) ? commit_monotonic(HoloDB, msg) : reject',
        tryIt: 'Compare BE-1.0.0 subsystem boundaries against the 128 ebbe_* organ registry.',
      },
      layman: {
        headline: 'The system’s organized memory and rulebook.',
        explanation: 'Complex software breaks when everything shares one messy pile of data. BE-1.0.0 keeps each job in its own lane and insists changes are recorded cleanly instead of silently overwritten.',
        analogyOrFormula: 'Like a hospital chart: doctors add dated notes rather than using white-out on old pages.',
        tryIt: 'Click the BE-1.0.0 tab to browse the subsystem dashboard at a glance.',
      },
      academic: {
        headline: 'Reference embodiment kernel with append-only relational persistence and typed mediation.',
        explanation: 'BE-1.0.0 formalizes inter-subsystem message passing via deterministic interposer hooks paired with monotonic HoloDB commits. Simulation remains strictly client-side and self_certified = 0, honoring honest host-boundary annotations.',
        analogyOrFormula: '∀t₁ ≤ t₂: prefix(HoloDB(t₁), HoloDB(t₂)) ∧ seal_valid(interpose(e))',
        tryIt: 'Cross-reference be100.test.ts and BE-1.0.0 invariants with the Document Companion.',
      },
    },
  },
  {
    id: 'fourdos',
    title: '4dOS',
    subtitle: 'Signed Quadbit gates, QEC recovery, 6NF ledger, WASM codegen, and Qt6/HWA surface',
    targetTab: 'fourdos',
    accentHex: '#a78bfa',
    levels: {
      jk: {
        headline: 'A magic toybox that turns rules into neat blocks.',
        explanation: '4dOS has tiny switches that flip signals, fix silly mistakes, and draw tidy boxes so everything fits inside the screen.',
        analogyOrFormula: 'Like LEGO instructions that snap blocks together the exact same way every time.',
        tryIt: 'Peek at the 4dOS tab to see the little switches and colored boxes.',
      },
      gs: {
        headline: 'A mini operating system built to stay neat and fix errors.',
        explanation: '4dOS uses special 4-step math switches (Quadbit gates), double-checks for typos using error correction, and keeps a strict notebook (6NF ledger) before building tiny runnable programs.',
        analogyOrFormula: 'Like writing a math problem, checking it twice, and copying the clean answer into a binder.',
        tryIt: 'Open the 4dOS tab and run a quick gate or WASM example.',
      },
      hs: {
        headline: 'Deterministic compute core with error correction and codegen.',
        explanation: 'Instead of floating-point guesses, 4dOS models discrete signed Quadbit gates (H4, RZ4, CX4), error-correcting codes that recover flipped values, a monotonic 6NF table, and a WebAssembly emitter that outputs real runnable math.',
        analogyOrFormula: 'add_primitives(40, 2) === 42 (compiled freestanding WASM)',
        tryIt: 'Inspect the Quadbit/QEC and WASM panels inside the 4dOS tab.',
      },
      college: {
        headline: 'Signed Quadbit algebra, QEC recovery, 6NF normalization, and freestanding WASM.',
        explanation: '4dOS implements integer-exact gates (H4/RZ4/CX4/MEASURE4), error-correcting syndromes, a monotonic sixth-normal-form ledger, PCR enclave seal/unseal primitives, and multi-language IR round-tripping including minimal binary WASM emission.',
        analogyOrFormula: 'ir → {cpp, hpp, ts, asm, lisp, wasm}; verify(PCR_seal ∧ 6NF_monotonic)',
        tryIt: 'Type `/4dos` in the /dev/fb0 console to see which 4dOS specialist shards are active.',
      },
      layman: {
        headline: 'The reliable workshop engine underneath the pretty screens.',
        explanation: 'Think of 4dOS as the precision toolbox that keeps numbers accurate, catches glitches automatically, and translates designs into tidy code that computers can run consistently.',
        analogyOrFormula: 'Like a Swiss watch movement inside a modern smartwatch case.',
        tryIt: 'Switch GGUF profiles in the console with `/profile max_4dos` to inspect sizing.',
      },
      academic: {
        headline: 'Bounded discrete state calculus with QEC syndrome decoding, 6NF ledgering, and IR emission.',
        explanation: '4dOS unifies signed four-phase discrete operators (BAN3-clamped), deterministic error-correction recovery, monotonic sixth-normal-form persistence, PCR-style attestation simulation, and freestanding WebAssembly lowering within a zero-network browser envelope.',
        analogyOrFormula: 'S = ⟨Q₄, QEC, L₆ₙբ, E_PCR, Emit_IR⟩; ∀f ∈ Emit_IR: deterministic(f)',
        tryIt: 'Audit SwRast, Ray4, QEC, and WASM checks via fourDos.test.ts and the 4dOS view.',
      },
    },
  },
  {
    id: 'hwa',
    title: 'HWA & encyclopedia := HWA',
    subtitle: 'Self-contained /dev/fb0 widgets with strict min_depth = 3 and logical && qualia',
    targetTab: 'fb0',
    accentHex: '#f472b6',
    levels: {
      jk: {
        headline: 'Little living cards that live right on your desktop.',
        explanation: 'Each box—Paint, Calculator, Tic-Tac-Toe, or this Encyclopedia—is a smart toy card you can drag, tap, and play with right on the big screen.',
        analogyOrFormula: 'Like magnets on a fridge that actually light up when you tap them.',
        tryIt: 'Click inside the Encyclopedia or Paint window on /dev/fb0!',
      },
      gs: {
        headline: 'A mini app with a grid, rules, and interactive buttons.',
        explanation: 'Every HWA has 3 layers: (1) a grid to organize parts, (2) rules for what mode it is in, and (3) buttons/labels wired together. Even this Encyclopedia is an HWA!',
        analogyOrFormula: 'Like a board game: the board (1), the turn rules (2), and the game pieces (3).',
        tryIt: 'Say `"let\'s play tic-tac-toe"`, then `"fun interface"`, then `"ask the engineer"`.',
      },
      hs: {
        headline: 'Dual-pole widgets linking code, rules, and definable style.',
        explanation: 'An HWA pairs what it DOES (ASM / factum) with what it MEANS (LISP / datum), enforces strict min_depth = 3 (Layout → State Machine → Q<T>), and maps human words like "fun" or "calm" to exact colors and motion rates.',
        analogyOrFormula: 'HWA := (. HWA HWA[]) && (. ASM (. LISP ())) && (logical && qualia)',
        tryIt: 'Run `/depth3` or `HWA <>` in the /dev/fb0 console to watch it inspect itself.',
      },
      college: {
        headline: 'Typed depth-3 widget algebra with bi-directional mailboxes and 5-target emit.',
        explanation: 'Each HWA owns a validated QtGrid/layout (L1), finite state machine (L2), typed Q<T> elements bound to every slot and state (L3), HOST↔HWA event mailboxes, 64-bit factum/datum/ring seals, and emitters for C++, HPP, TS, ASM, and Lisp.',
        analogyOrFormula: '∀e ∈ L3(Q<T>): slot(e) ∈ L1 ∧ states(e) ⊆ L2 ∧ stageMask = 0x1F',
        tryIt: 'Open the Workstation tab → Forge panel to inspect L1/L2/L3 and Human Language cards.',
      },
      layman: {
        headline: 'Smart, draggable mini-apps you can describe in plain English.',
        explanation: 'An HWA is a small self-contained app inside the screen. You can tell the Diplomat what you want and how it should feel, and the team builds a live, working mini-app with viewable blueprints.',
        analogyOrFormula: 'Like ordering a custom app card where you pick both what it does and its personality.',
        tryIt: 'Drag any window title bar on /dev/fb0 or click the Encyclopedia card to cycle topics.',
      },
      academic: {
        headline: 'Co-inductive artifact calculus unifying structural depth, symbolic/imperative duality, and qualia.',
        explanation: 'HWAs instantiate the recursive pair HWA := (. HWA HWA[]) and dual pole HWA := (. ASM (. LISP ())) as (. factum datum), reduced via recursive addition under query HWA <>. Human-language specs map deterministically to logical predicates and bounded definable qualia.',
        analogyOrFormula: 'query HWA <> := recAdd(HWA[]) with base () = 0; depth(HWA) ≥ 3',
        tryIt: 'Inspect the exact emitted `.cpp`, `_organ.hpp`, `.ts`, `.asm`, and `.lisp` bundles.',
      },
    },
  },
  {
    id: 'dual_holon',
    title: 'Dual-Holon & STORM',
    subtitle: 'Plastic Frontal RW vs. frozen Infinity RO memory and tensor organ classification',
    targetTab: 'architecture',
    accentHex: '#fbbf24',
    levels: {
      jk: {
        headline: 'One chalkboard you draw on, and one poster you keep safe.',
        explanation: 'You can scribble new ideas on the chalkboard as much as you want while the favorite poster on the wall stays clean and safe.',
        analogyOrFormula: 'Like drawing on scratch paper so you never mess up your finished book.',
        tryIt: 'Check the Architecture tab to see how the two sides stay separate.',
      },
      gs: {
        headline: 'Safe memory splits plus smart name-tag sorting.',
        explanation: 'Dual-Holon keeps a writable notebook (Frontal) separate from a locked reference book (Infinity). STORM reads label names so picture parts, math biases, and experts go into separate labeled bins.',
        analogyOrFormula: 'Like separating a rough-draft folder from the locked answer-key cabinet.',
        tryIt: 'Try different sample tensor names in the Architecture tab classifier.',
      },
      hs: {
        headline: 'Read-write / read-only isolation with bitmask classification.',
        explanation: 'Frontal RW holds active changes within a RAM budget while Infinity RO stays frozen unless explicitly annealed. STORM parses tensor names to set flags: vision (+1000 layer), bias (bit 0x80), and MoE role (bits 5–6).',
        analogyOrFormula: 'Frontal (RW) ≠ Infinity (RO); vision ⇒ layer += 1000; bias ⇒ subRole |= 0x80',
        tryIt: 'Compare `blk.3.ffn_gate.weight` vs `v.blk.3.ffn_gate.weight` in Architecture.',
      },
      college: {
        headline: 'Asymmetric RW/RO memory governance and canonical GGUF tensor taxonomy.',
        explanation: 'Prevents catastrophic overwrite by gating Frontal appends on FrontalMaxRamMB and requiring explicit anneal calcification to touch Infinity. STORM maps heterogeneous GGUF names into collision-free canonical indices.',
        analogyOrFormula: 'canAppendToFrontal(sizeMB) ∧ FreezeInfinityWeights = 1',
        tryIt: 'Switch GGUF profiles in /dev/fb0 to observe Frontal RW growth vs unchanged Infinity RO.',
      },
      layman: {
        headline: 'A drafting desk next to a locked vault.',
        explanation: 'The system lets you experiment freely in the workspace without putting its core baseline at risk. Its sorting tool also files incoming parts into clear categories automatically.',
        analogyOrFormula: 'Like testing a new recipe on a sticky note before printing it in the family cookbook.',
        tryIt: 'Click through the sample tensor buttons in Architecture to watch automatic sorting.',
      },
      academic: {
        headline: 'Stratified mutability tiers with collision-free canonical organ indexing.',
        explanation: 'Dual-Holon enforces write-isolation between plastic Frontal buffers and frozen Infinity weights (thawed solely via controlled annealing T ∈ [32..128]/256). STORM performs deterministic morphological bit-tagging across attention, vision, SSM, and MoE families.',
        analogyOrFormula: 'Index(t) = (isVision(t) ? 1000 : 0) + layer(t); flags = bias | moeBits',
        tryIt: 'Verify Dual-Holon immutability assertions inside engine.test.ts.',
      },
    },
  },
  {
    id: 'pipeline',
    title: 'Amalgam Pipeline',
    subtitle: 'Diplomat → Researcher → Professor → Engineer verified handoff chain (CHAIN OK)',
    targetTab: 'workstation',
    accentHex: '#38bdf8',
    levels: {
      jk: {
        headline: 'Four friendly helpers passing a drawing down the line.',
        explanation: 'One friend listens to your wish, one looks up neat pieces, one checks that it is safe, and one snaps the toy together for you!',
        analogyOrFormula: 'Like making a sandwich together: order, gather ingredients, check allergies, build!',
        tryIt: 'Click `let\'s play tic-tac-toe` → `fun interface` → `ask the engineer` on /dev/fb0.',
      },
      gs: {
        headline: 'A four-step teamwork assembly line with secret stamps.',
        explanation: 'Diplomat writes down your idea, Researcher picks the tools, Professor checks every rule, and Engineer builds the widget. Each helper stamps the pass-off card so nothing gets dropped or mixed up.',
        analogyOrFormula: 'Like a relay race where every runner checks the baton before sprinting.',
        tryIt: 'Press `View` on Diplomat, Researcher, and Professor cards in the chat log.',
      },
      hs: {
        headline: 'Role-separated synthesis pipeline with hash-linked handoffs.',
        explanation: 'Each role does one clear job and saves a viewable JSON file. Every next stage records the previous stage’s 64-bit handoff hash so mismatches immediately light up instead of slipping through silently.',
        analogyOrFormula: 'dip.out == res.in  &&  res.out == prof.in  &&  prof.out == eng.in  ⇒  CHAIN OK',
        tryIt: 'Open `step1_diplomat_brief.json` through `step3_professor_rubric.json` after building.',
      },
      college: {
        headline: 'Deterministic 5-stage compiler pipeline with formal rubric gating.',
        explanation: 'Normalizes multi-turn human utterances into a unified brief (Step 1), binds domain patterns + definable qualia (Step 2), executes 7 rubric assertions including depth-3 and chain parity (Step 3), then blends weights and emits 5 targets (Steps 4–5).',
        analogyOrFormula: 'H_k = cons64(H_{k-1}, digest(artifact_k), TAG_k); gate(rubric.allPassed)',
        tryIt: 'Step through one stage at a time inside Workstation → Multi-Step Amalgam Pipeline.',
      },
      layman: {
        headline: 'An accountable team where you can inspect every step’s notes.',
        explanation: 'Instead of a black box spitting out a surprise, you see who heard your request, what plan they drafted, how it was double-checked, and what got built—all with Copy/Save buttons.',
        analogyOrFormula: 'Like an architect’s folder showing the sketch, blueprint, permit check, and final build.',
        tryIt: 'Look for the green `CHAIN OK` badge on every step after generating a widget.',
      },
      academic: {
        headline: 'Chained multi-role synthesis with non-self-certifying verification gates.',
        explanation: 'Separation of concerns across Intake (Diplomat), Dossier (Researcher), Formal Contract Verification (Professor), and Emission (Engineer) guarantees provenance through chained 64-bit FNV-1a cons digests and strict pre-emission satisfiability.',
        analogyOrFormula: 'Valid(Build) ⇔ ∀k ∈ {1..4}: H_in(k) = H_out(k−1) ∧ Rubric(k=3) = ⊤',
        tryIt: 'Run `npx tsx --test src/engine/*.test.ts` to inspect chain-integrity regression tests.',
      },
    },
  },
];

export function getEncyclopediaComponent(id: EncyclopediaComponentId): EncyclopediaComponentDoc {
  return ENCYCLOPEDIA_COMPONENTS.find((c) => c.id === id) ?? ENCYCLOPEDIA_COMPONENTS[0];
}

export function getAudienceLevel(id: AudienceLevelId): AudienceLevelMeta {
  return AUDIENCE_LEVELS.find((l) => l.id === id) ?? AUDIENCE_LEVELS[4];
}

export function renderEncyclopediaMarkdown(): string {
  const lines: string[] = [
    '# CQNL Workstation — Encyclopedia Teaching Matrix (encyclopedia := HWA)',
    '',
    'Multi-level explanations for every core component across 6 audiences: JK, GS, HS, College, Layman, and Academic.',
    '',
  ];

  for (const comp of ENCYCLOPEDIA_COMPONENTS) {
    lines.push(`## ${comp.title}`);
    lines.push(`*${comp.subtitle}*`);
    lines.push('');
    for (const lvl of AUDIENCE_LEVELS) {
      const cell = comp.levels[lvl.id];
      lines.push(`### ${lvl.label} (${lvl.ageHint})`);
      lines.push(`- **Headline:** ${cell.headline}`);
      lines.push(`- **Explanation:** ${cell.explanation}`);
      lines.push(`- **Analogy / Formula:** \`${cell.analogyOrFormula}\``);
      lines.push(`- **Try it:** ${cell.tryIt}`);
      lines.push('');
    }
  }

  return lines.join('\n');
}
