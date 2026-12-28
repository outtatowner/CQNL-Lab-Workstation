/**
 * workstationDocs.ts
 * Human-readable Document Companion for the Capabilities registry and
 * Architecture views: plain-English descriptions behind every ebbe_* organ,
 * core engine function, equation, and architectural shorthand.
 *
 * Pure TypeScript reference module — zero runtime side effects.
 */

import { CAPABILITY_DOMAINS, Capability, CapabilityDomain } from './capabilities';

export interface CapabilityDomainDoc {
  domain: CapabilityDomain;
  title: string;
  summary: string;
  mentalModel: string;
}

export interface CapabilityAnnotation {
  summary: string;
  whyItMatters: string;
}

export type DocCategory =
  | 'math_ban3'
  | 'hwa_algebra'
  | 'human_language'
  | 'pipeline'
  | 'windowing_io'
  | 'storm_wave'
  | 'capabilities';

export interface FunctionDocEntry {
  name: string;
  module: string;
  category: DocCategory;
  signature: string;
  plainEnglish: string;
  whyItMatters: string;
  constraints: string;
}

export interface GlossaryTerm {
  term: string;
  short: string;
  explanation: string;
}

export const DOC_CATEGORY_LABELS: Record<DocCategory, string> = {
  math_ban3: 'Math & BAN3',
  hwa_algebra: 'HWA Algebra',
  human_language: 'Human Language',
  pipeline: 'Amalgam Pipeline',
  windowing_io: 'Windowing I/O',
  storm_wave: 'STORM & Wave',
  capabilities: 'Capabilities',
};

export const DOMAIN_DOCS: Record<CapabilityDomain, CapabilityDomainDoc> = {
  core: {
    domain: 'core',
    title: 'Core Kernel & Bookkeeping',
    summary: 'Identity, journaling, scheduling, versioning, and deterministic algebraic glue.',
    mentalModel: 'The spine that keeps every other organ numbered, logged, and bounded.',
  },
  physics: {
    domain: 'physics',
    title: 'Physics & Derivative Continuum',
    summary: 'Position, velocity, jerk, snap, gravity, dissipation, and bounded wave math.',
    mentalModel: 'Turns discrete ticks into smooth, bounded motion without floating-point drift.',
  },
  planet: {
    domain: 'planet',
    title: 'Planet, Bio & Ecological Models',
    summary: 'Sensors, biomes, membranes, chirality, habitats, and social/speciation layers.',
    mentalModel: 'Simulated world context that supplies environmental state to agents.',
  },
  epoc: {
    domain: 'epoc',
    title: 'EPOC Hardware & Silicon Layer',
    summary: 'Virtual machines, memory tiers, drivers, rack layouts, and sentinel watchdogs.',
    mentalModel: 'Models the host substrate so higher organs know their compute envelope.',
  },
  ui_face: {
    domain: 'ui_face',
    title: 'UI, Framebuffer & Expression',
    summary: 'Qt layout surfaces, /dev/fb0 rasterization, face, voice, HID, and definable qualia.',
    mentalModel: 'How the workstation renders itself to humans and receives direct interaction.',
  },
  robotics: {
    domain: 'robotics',
    title: 'Robotics, Haptics & Fabrication',
    summary: 'Motion planning, CNC paths, CAD geometry, and biomimetic tactile feedback.',
    mentalModel: 'Bridges abstract state into physical-style actuation and feel.',
  },
  cognition: {
    domain: 'cognition',
    title: 'Cognition & Multi-Role Reasoning',
    summary: 'Professor rubric, intent routing, swarm roles, observers, and humanities framing.',
    mentalModel: 'The reasoning roles that interpret specs, critique plans, and check invariants.',
  },
  runtime: {
    domain: 'runtime',
    title: 'Runtime, Transpilers & Bridges',
    summary: 'CLI, JIT, WASM bridge, legacy emulators, and multi-generation compatibility shims.',
    mentalModel: 'Translates verified descriptors into runnable code across targets.',
  },
  net_store: {
    domain: 'net_store',
    title: 'Networking, Storage & Containment',
    summary: 'Transport framing, persistence, host scanning, guards, and consensus pipelines.',
    mentalModel: 'Moves sealed state between nodes while blocking unverified mutations.',
  },
  verify: {
    domain: 'verify',
    title: 'Verification & Testing',
    summary: 'Proof checks, end-to-end tests, stress harnesses, frame checks, and HWA libraries.',
    mentalModel: 'Confirms every organ stays inside BAN3 limits and honors its contracts.',
  },
};

export const CAPABILITY_ANNOTATIONS: Record<string, CapabilityAnnotation> = {
  // core (17)
  ebbe_core: {
    summary: 'Primary kernel anchor that coordinates all registered capability organs.',
    whyItMatters: 'Provides the baseline tag and tick heartbeat used by the rest of the registry.',
  },
  ebbe_scribe: {
    summary: 'Append-only recorder for state transitions, hashes, and audit entries.',
    whyItMatters: 'Preserves a reproducible trail so changes can be inspected later.',
  },
  ebbe_secretary: {
    summary: 'Organizes notes, handoff briefs, and structured records between roles.',
    whyItMatters: 'Keeps conversational context tidy when routing tasks across specialists.',
  },
  ebbe_minstrel: {
    summary: 'Shapes concise, human-friendly phrasing, cadence, and narrative feedback.',
    whyItMatters: 'Turns dry telemetry into clear explanations humans actually enjoy reading.',
  },
  ebbe_organelle: {
    summary: 'Smallest composable sub-unit inside a larger capability organ.',
    whyItMatters: 'Lets complex features be assembled from predictable, reusable pieces.',
  },
  ebbe_organs: {
    summary: 'Registry manager that enumerates and indexes mounted capability organs.',
    whyItMatters: 'Ensures every organ has a unique tag and predictable lifecycle.',
  },
  ebbe_gold_complete: {
    summary: 'Tracks completion status of golden reference fixtures and baselines.',
    whyItMatters: 'Signals which reference contracts are locked and safe to compare against.',
  },
  ebbe_matrix318: {
    summary: 'Compact fixed-point matrix descriptor used for structured state transforms.',
    whyItMatters: 'Enables deterministic linear projections without unbounded float rounding.',
  },
  ebbe_semver: {
    summary: 'Semantic version tracker for organ interfaces and compatibility gates.',
    whyItMatters: 'Prevents mismatched producers and consumers from silently drifting apart.',
  },
  ebbe_meta: {
    summary: 'Self-describing metadata layer storing tags, schemas, and lineage hints.',
    whyItMatters: 'Lets tools inspect what an organ expects before invoking it.',
  },
  ebbe_loop: {
    summary: 'Fixed-cadence execution loop driver for periodic organ updates.',
    whyItMatters: 'Keeps animations and simulations advancing smoothly step by step.',
  },
  ebbe_integrate: {
    summary: 'Numerical integrator accumulating bounded rate signals over ticks.',
    whyItMatters: 'Smooths discrete impulses into continuous trajectories inside BAN3.',
  },
  ebbe_recombine: {
    summary: 'Merges weights and seals from two organs into a derived child organ.',
    whyItMatters: 'Powers autopoietic recombination without mutating either parent.',
  },
  ebbe_gk_remainder: {
    summary: 'Gauss-Kuzmin remainder helper supporting continued-fraction hashing.',
    whyItMatters: 'Feeds the deterministic quire rebuild used for state identity checks.',
  },
  ebbe_crates_gold: {
    summary: 'Reference bundle index for validated module crates and builds.',
    whyItMatters: 'Distinguishes verified reference packages from experimental drafts.',
  },
  ebbe_cqnl_species: {
    summary: 'Taxonomy tagger grouping related CQNL organ families and archetypes.',
    whyItMatters: 'Helps classifiers route intents to the right structural blueprint.',
  },
  ebbe_qcnl_covalent: {
    summary: 'Associative binding descriptor linking paired state poles together.',
    whyItMatters: 'Keeps dual representations synchronized under concurrent updates.',
  },

  // physics (16)
  ebbe_gravity_triad: {
    summary: 'Three-body style bounded attraction model for orbiting/coupled values.',
    whyItMatters: 'Gives physical systems natural restoring pull without runaway spikes.',
  },
  ebbe_libphysics_organ: {
    summary: 'Shared fixed-point physics helper library for all motion organs.',
    whyItMatters: 'Prevents duplicated math formulas across separate simulation views.',
  },
  ebbe_physics_continuum: {
    summary: 'Smooths discrete tick steps into continuous field-like behavior.',
    whyItMatters: 'Bridges integer registers with visually natural curves.',
  },
  ebbe_magnets: {
    summary: 'Polarity attraction/repulsion force primitive in Q16.16 fixed-point.',
    whyItMatters: 'Useful for snapping, alignment, and dipole-style wave interactions.',
  },
  ebbe_order0_anchor: {
    summary: 'Zeroth-order position anchor holding the base reference coordinate.',
    whyItMatters: 'Roots the derivative chain so higher-order terms stay meaningful.',
  },
  ebbe_order1_velocity: {
    summary: 'First-order rate-of-change register tracking speed per tick.',
    whyItMatters: 'Drives predictable motion and velocity damping across frames.',
  },
  ebbe_order3_jerk: {
    summary: 'Third-order derivative measuring how abruptly acceleration shifts.',
    whyItMatters: 'Catches jarring motion spikes before they destabilize a surface.',
  },
  ebbe_order4_snap: {
    summary: 'Fourth-order derivative capturing ultra-fine curvature changes.',
    whyItMatters: 'Supports smooth easing and sensitive anomaly detection.',
  },
  ebbe_kinematic: {
    summary: 'Geometry-only motion solver computing positions without force tables.',
    whyItMatters: 'Handles lightweight UI jumps, sprites, and cursor trajectories.',
  },
  ebbe_dissipative: {
    summary: 'Energy damping/friction term that bleeds excess signal back toward rest.',
    whyItMatters: 'Prevents perpetual oscillation and keeps standing waves calm.',
  },
  ebbe_quantum: {
    summary: 'Bounded discrete gate & phase helper mirroring the 4dOS Quadbit layer.',
    whyItMatters: 'Provides deterministic phase flips and superposition-style demos.',
  },
  ebbe_time_liquid: {
    summary: 'Adaptive time-step smoother regulating tick progression under load.',
    whyItMatters: 'Keeps simulations readable regardless of frame-rate jitter.',
  },
  ebbe_continuum_34d: {
    summary: 'High-dimensional state projection descriptor packed into compact vectors.',
    whyItMatters: 'Represents rich multi-axis contexts inside bounded register budgets.',
  },
  ebbe_domain_continuum: {
    summary: 'Maps neighboring parameter domains onto a continuous interpolation axis.',
    whyItMatters: 'Makes blending two presets behave smoothly instead of jumping.',
  },
  ebbe_universe: {
    summary: 'Top-level environmental envelope grouping fields and global constants.',
    whyItMatters: 'Gives all child simulations one shared set of reference bounds.',
  },
  ebbe_interplanetary: {
    summary: 'Multi-body orbital preset connector for planet-mode parameters.',
    whyItMatters: 'Ties planetary context switches directly to physics energy scaling.',
  },

  // planet (14)
  ebbe_planet: {
    summary: 'Active planetary context provider supplying baseline environmental bias.',
    whyItMatters: 'Lets the workstation switch mood and scaling across planet presets.',
  },
  ebbe_planet_airgap: {
    summary: 'Enforces strict isolation between simulated planet state and external I/O.',
    whyItMatters: 'Guarantees deterministic runs with zero accidental network coupling.',
  },
  ebbe_sensor: {
    summary: 'Abstract input adapter turning raw events into bounded Q16 readings.',
    whyItMatters: 'Gives downstream organs one uniform signal shape to read.',
  },
  ebbe_sensor_cortex: {
    summary: 'Aggregates multiple sensor feeds into a coherent situation summary.',
    whyItMatters: 'Reduces noisy individual ticks into stable triggers.',
  },
  ebbe_biome: {
    summary: 'Models habitat traits such as moisture, temperature, and density.',
    whyItMatters: 'Provides structured background parameters for ecological demos.',
  },
  ebbe_bio: {
    summary: 'Core biological state flags for growth, energy balance, and resilience.',
    whyItMatters: 'Anchors bio-inspired simulation presets in simple integer math.',
  },
  ebbe_chem_membrane: {
    summary: 'Selective boundary model controlling what crosses between state compartments.',
    whyItMatters: 'Mirrors how read-only and read-write holon tiers stay separated.',
  },
  ebbe_chirality: {
    summary: 'Tracks handedness / mirror symmetry across geometric and molecular states.',
    whyItMatters: 'Distinguishes left- and right-oriented transforms cleanly.',
  },
  ebbe_corporeality: {
    summary: 'Links abstract identity to a bounded physical or spatial form.',
    whyItMatters: 'Supports embodied rendering modes such as face and desktop widgets.',
  },
  ebbe_society: {
    summary: 'Models cooperative norms and shared signals among multiple agents.',
    whyItMatters: 'Provides context for multi-role interactions and handoffs.',
  },
  ebbe_speciation: {
    summary: 'Tracks branching divergence when derived organs specialize over time.',
    whyItMatters: 'Keeps lineage clear across recombined and amalgamated widgets.',
  },
  ebbe_symbiosis: {
    summary: 'Models mutually beneficial coupling between paired capability organs.',
    whyItMatters: 'Documents cooperative dependencies rather than isolated modules.',
  },
  ebbe_neuro: {
    summary: 'Neural-inspired weighted summation primitives clamped within BAN3.',
    whyItMatters: 'Provides compact local scoring without external model calls.',
  },
  ebbe_phom: {
    summary: 'Phenotype/homology mapping linking abstract specs to visible forms.',
    whyItMatters: 'Helps translate logical traits into recognizable visual organs.',
  },

  // epoc (14)
  ebbe_epoc_core: {
    summary: 'Core EPOC platform abstraction tracking runtime envelope and guards.',
    whyItMatters: 'Models host capabilities transparently without faking kernel hooks.',
  },
  ebbe_epoc_dc: {
    summary: 'Data-center topology descriptor for multi-node EPOC deployments.',
    whyItMatters: 'Documents intended cluster structure alongside single-box browser runs.',
  },
  ebbe_epoc_diplomat: {
    summary: 'EPOC-level liaison formatting platform specs for human operators.',
    whyItMatters: 'Keeps system messages readable when inspecting hardware limits.',
  },
  ebbe_epoc_toolkit: {
    summary: 'Standard widget/utility catalog modeled after EPOC UI primitives.',
    whyItMatters: 'Aligns window actions and layout controls across host targets.',
  },
  ebbe_epoc_v1: {
    summary: 'Legacy EPOC v1 compatibility descriptor for historical fixtures.',
    whyItMatters: 'Lets older reference manifests parse without breaking newer code.',
  },
  ebbe_epoc_v2: {
    summary: 'Updated EPOC v2 capability descriptor with refined memory metadata.',
    whyItMatters: 'Captures expanded device flags over the v1 baseline.',
  },
  ebbe_epoc_vm: {
    summary: 'Virtual machine envelope specification for sandboxed EPOC workloads.',
    whyItMatters: 'Frames CPU/RAM ceilings like the AI Studio Cloud Run profile.',
  },
  ebbe_hbm4: {
    summary: 'High-bandwidth memory tier descriptor used in target sizing models.',
    whyItMatters: 'Clarifies nominal memory bandwidth assumptions for host parity.',
  },
  ebbe_nano_sentinel: {
    summary: 'Lightweight watchdog checking invariants for unexpected drift.',
    whyItMatters: 'Flags out-of-range values early while adding minimal overhead.',
  },
  ebbe_silicon_drivers: {
    summary: 'Reference table of expected native hardware driver bindings.',
    whyItMatters: 'Shows which capabilities require native hosts vs. browser simulation.',
  },
  ebbe_silicon_stragglers: {
    summary: 'Tracks slow or lagging compute lanes in modeled parallel hardware.',
    whyItMatters: 'Highlights tail-latency bottlenecks in multi-unit schedules.',
  },
  ebbe_smm_pack: {
    summary: 'Low-level system management pack descriptor for enclave baselines.',
    whyItMatters: 'Documents sealed hardware boundary assumptions honestly.',
  },
  ebbe_rack_vm: {
    summary: 'Rack-scale VM inventory descriptor for deployment planning.',
    whyItMatters: 'Pairs local workstation runs with future cluster sizing notes.',
  },
  ebbe_all_arch: {
    summary: 'Cross-architecture target index (x86-64, WASM, Win32, Qt6, Web).',
    whyItMatters: 'Keeps parity tables aligned across all supported output targets.',
  },

  // ui_face (18)
  ebbe_qt: {
    summary: 'Qt-style layout and widget contract (QtGrid, Q<T> elements, FSM sync).',
    whyItMatters: 'Backbone for strict min_depth = 3 structured HWA interfaces.',
  },
  ebbe_face: {
    summary: 'Expressive triad replicant face renderer reacting to wave coherence.',
    whyItMatters: 'Gives immediate visual intuition for system energy and lip state.',
  },
  ebbe_fb: {
    summary: '/dev/fb0 software framebuffer surface hosting waves and HWA windows.',
    whyItMatters: 'Single unified canvas where every widget draws and receives input.',
  },
  ebbe_desktop: {
    summary: 'Window manager rules for dragging, resizing, tiling, and z-order.',
    whyItMatters: 'Turns independent HWAs into a usable multi-window workstation.',
  },
  ebbe_hid: {
    summary: 'Human interface device mapper for click, key, wheel, and focus events.',
    whyItMatters: 'Routes bi-directional user input cleanly into each HWA mailbox.',
  },
  ebbe_voice: {
    summary: 'Audio synthesis bridge (PlaySoundW / QAudioSink / WebAudio).',
    whyItMatters: 'Provides optional auditory feedback mapped to platform output.',
  },
  ebbe_personality: {
    summary: 'Archetype tone selector shaping Diplomat/Researcher/Professor/Engineer voice.',
    whyItMatters: 'Makes multi-role collaboration distinct and easy to follow.',
  },
  ebbe_qualia: {
    summary: 'Definable aesthetic & tactile parameter mapper (accent, motion, feedback).',
    whyItMatters: 'Turns words like "fun", "calm", or "retro" into exact numeric specs.',
  },
  ebbe_human_art: {
    summary: 'Human-centered aesthetic guidance for composition and readability.',
    whyItMatters: 'Balances dense technical readouts with approachable visual rhythm.',
  },
  ebbe_artcraft: {
    summary: 'Symmetric harmonic ornament and mandala vector widget archetype.',
    whyItMatters: 'Demonstrates phase-driven procedural art on /dev/fb0.',
  },
  ebbe_artcraft_prod: {
    summary: 'Production preset profile for exporting finalized ArtCraft outputs.',
    whyItMatters: 'Separates quick exploratory sketches from cleaner exported assets.',
  },
  ebbe_fractal_visualizer: {
    summary: 'Recursive self-similar pattern visualizer bound to phase parameters.',
    whyItMatters: 'Helps inspect scaling and symmetry across iteration depths.',
  },
  ebbe_3d: {
    summary: '3D projection and depth-sorting helper for spatial canvas views.',
    whyItMatters: 'Powers wireframe/tesseract overlays and spatial depth cues.',
  },
  ebbe_4096d_multipass: {
    summary: 'Multi-pass projection descriptor folding high-D state into 2D slices.',
    whyItMatters: 'Lets large state vectors be glimpsed in a standard framebuffer.',
  },
  ebbe_os_parity_wysiwyg: {
    summary: 'Cross-platform layout consistency checker between Win32, Qt6, and Web.',
    whyItMatters: 'Ensures generated widgets behave predictably across frontends.',
  },
  ebbe_volumetric_embodiment: {
    summary: 'Volumetric form descriptor for 3D embodied agent visualization.',
    whyItMatters: 'Extends flat 2D widgets into spatial signed-distance scenes.',
  },
  ebbe_volumetric_embodiment_src: {
    summary: 'Source asset descriptor paired with the volumetric embodiment organ.',
    whyItMatters: 'Tracks provenance of procedural volumetric definitions.',
  },
  ebbe_generative: {
    summary: 'Procedural surface generator creating deterministic patterns from seeds.',
    whyItMatters: 'Produces varied visuals reproducibly with zero external API calls.',
  },

  // robotics (5)
  ebbe_robotics: {
    summary: 'Kinematics and actuator safety coordinator for embodied motion.',
    whyItMatters: 'Demonstrates how BAN3 limits translate directly to safe actuation.',
  },
  ebbe_cnc: {
    summary: 'Deterministic toolpath step descriptor modeled for CNC machining.',
    whyItMatters: 'Applies strict fixed-point clamping to discrete axis moves.',
  },
  ebbe_biomimetic_haptic: {
    summary: 'Organic tactile curve generator mimicking natural touch responses.',
    whyItMatters: 'Informs tactile feel profiles like bounce_ripple and soft_glow.',
  },
  ebbe_haptic_engine: {
    summary: 'Event-to-pulse synthesizer mapping UI actions to tactile feedback.',
    whyItMatters: 'Gives consistent feel timing across clicks, drags, and ticks.',
  },
  ebbe_cadcraft: {
    summary: 'Parametric CAD geometry organ descriptor for structured shapes.',
    whyItMatters: 'Pairs exact dimensions with constraint-driven layout rules.',
  },

  // cognition (11)
  ebbe_professor: {
    summary: 'Formal rubric verifier enforcing strict min_depth = 3 and chain checks.',
    whyItMatters: 'Gates Engineer builds so shallow or mismatched specs cannot pass.',
  },
  ebbe_be: {
    summary: 'State-of-being/coherence anchor supporting the BE-1.0.0 view.',
    whyItMatters: 'Integrates identity, presence, and readiness into one snapshot.',
  },
  ebbe_llm_specialist_swarm: {
    summary: 'Catalog describing specialized GGUF shard roles and sizing targets.',
    whyItMatters: 'Documents how Diplomat, Engineer, and 4dOS share a Cloud Run budget.',
  },
  ebbe_swarm: {
    summary: 'Coordinator for parallel or sequential multi-agent task handoffs.',
    whyItMatters: 'Models cooperative pipelines like Diplomat→Researcher→Professor→Engineer.',
  },
  ebbe_intent: {
    summary: 'Deterministic intent parser distinguishing chat, build, and handoff turns.',
    whyItMatters: 'Routes everyday language cleanly without losing queued spec context.',
  },
  ebbe_second_opinion_observer: {
    summary: 'Independent audit pass checking primary outputs against invariants.',
    whyItMatters: 'Catches silent omissions like missing predicates or hash drift.',
  },
  ebbe_remote_dream: {
    summary: 'Exploratory background recombination sandbox for candidate ideas.',
    whyItMatters: 'Separates speculative variation from locked production state.',
  },
  ebbe_tri_cameral: {
    summary: 'Three-chamber governance model separating intake, critique, and execution.',
    whyItMatters: 'Prevents any single step from self-certifying its own output.',
  },
  ebbe_mazur: {
    summary: 'Peer-instruction style Socratic questioning helper for clarity.',
    whyItMatters: 'Supports step-by-step concept breakdowns inside Diplomat replies.',
  },
  ebbe_humanities: {
    summary: 'Rhetoric, framing, and ethical context support for human-facing text.',
    whyItMatters: 'Grounds technical tools in clear purpose and honest limitations.',
  },
  ebbe_covalent_entanglement: {
    summary: 'Cross-role consistency tracker binding logic and qualia hashes together.',
    whyItMatters: 'Ensures edits to one aspect propagate cleanly to linked artifacts.',
  },

  // runtime (13)
  ebbe_cli: {
    summary: 'Slash-command handler (/spec, /amalgam, /depth3, /emit, /query).',
    whyItMatters: 'Gives power users direct deterministic shortcuts in the console.',
  },
  ebbe_transpiler: {
    summary: 'Multi-target code emitter generating C++, HPP, TS, ASM, and Lisp.',
    whyItMatters: 'Expresses the exact same verified HWA across five complementary forms.',
  },
  ebbe_jit: {
    summary: 'Just-in-time codegen descriptor for target native runtimes.',
    whyItMatters: 'Documents how static HWA descriptors can lower to hot loops.',
  },
  ebbe_legacy_emu: {
    summary: 'Compatibility harness for running historical bytecode fixtures.',
    whyItMatters: 'Keeps archival demos verifiable alongside modern modules.',
  },
  ebbe_c64c: {
    summary: 'Retro 8-bit inspired constraint profile modeling compact memory budgets.',
    whyItMatters: 'Encourages lean, predictable state layouts with zero bloat.',
  },
  ebbe_v9_native: {
    summary: 'Native v9 workstation compatibility metadata descriptor.',
    whyItMatters: 'Maps earlier native module names to current v11 equivalents.',
  },
  ebbe_v9_bridge: {
    summary: 'Interoperability shim translating v9 payloads to current schemas.',
    whyItMatters: 'Prevents breakage when importing older spec snapshots.',
  },
  ebbe_v9_multires: {
    summary: 'Multi-resolution layout scaling rules inherited from v9.',
    whyItMatters: 'Adapts framebuffer widgets across compact and wide viewports.',
  },
  ebbe_v10_web_next: {
    summary: 'Web-focused runtime target profile powering this React/Vite studio.',
    whyItMatters: 'Defines the honest browser simulation boundary vs. native hosts.',
  },
  ebbe_v4_ultima: {
    summary: 'Archival v4 reference descriptor kept for lineage continuity.',
    whyItMatters: 'Documents how core fixed-point conventions evolved over versions.',
  },
  ebbe_wasm_bridge: {
    summary: 'Freestanding WebAssembly interop layer for deterministic kernels.',
    whyItMatters: 'Connects compiled numeric primitives to browser canvases.',
  },
  ebbe_ring3: {
    summary: 'Unprivileged user-space execution boundary descriptor.',
    whyItMatters: 'Keeps generated widgets isolated from privileged host state.',
  },
  ebbe_kbridge: {
    summary: 'Kernel-to-user message bridge specification for native hosts.',
    whyItMatters: 'Mirrors the browser host↔HWA mailbox protocol.',
  },

  // net_store (14)
  ebbe_net: {
    summary: 'Core Holon Network registry coordinating packet framing and buses.',
    whyItMatters: 'Connects local workstation organs with framed message transport.',
  },
  ebbe_net_beacon: {
    summary: 'Periodic presence/heartbeat frame announcer for peer discovery.',
    whyItMatters: 'Lets nodes recognize active peers without polling loops.',
  },
  ebbe_transport: {
    summary: '0x4D4F 7×188-byte superframe transport encoder and decoder.',
    whyItMatters: 'Adds MPEG-2 CRC-32 checks and idempotent sequence guards.',
  },
  ebbe_remoting_dispatch: {
    summary: 'Routes serialized remote action envelopes to local handlers.',
    whyItMatters: 'Standardizes how cross-window or remote commands enter state.',
  },
  ebbe_tricameral_remoting: {
    summary: 'Enforces intake/verify/execute separation across remote calls.',
    whyItMatters: 'Stops raw remote packets from mutating state unverified.',
  },
  ebbe_storage: {
    summary: 'Structured storage interface descriptor for saved artifacts.',
    whyItMatters: 'Documents persistence boundaries across browser and native hosts.',
  },
  ebbe_persistence: {
    summary: 'Snapshot serialization & restoration rules for repeatable sessions.',
    whyItMatters: 'Helps preserve organ configurations and seals reliably.',
  },
  ebbe_mem: {
    summary: 'Bounded memory pool accounting (Frontal RW vs. Infinity RO).',
    whyItMatters: 'Prevents unbounded allocation from exhausting the runtime envelope.',
  },
  ebbe_host_scanner: {
    summary: 'Read-only inventory descriptor for expected host capabilities.',
    whyItMatters: 'Distinguishes simulated browser features from real OS probes.',
  },
  ebbe_xdp: {
    summary: 'High-speed packet filter specification modeled for native Linux hosts.',
    whyItMatters: 'Defines early-drop rules before packets hit application logic.',
  },
  ebbe_imposter_guard: {
    summary: 'Verifies seals, magic constants, and origin tags against spoofing.',
    whyItMatters: 'Rejects forged or corrupted organ packets deterministically.',
  },
  ebbe_sovereign_containment: {
    summary: 'Isolates untrusted or plastic organs from core read-only identity.',
    whyItMatters: 'Ensures experiments cannot overwrite immutable baseline state.',
  },
  ebbe_consensus: {
    summary: 'Multi-organ quorum agreement check using deterministic seal sums.',
    whyItMatters: 'Surfaces conflicts when parallel subsystems disagree.',
  },
  ebbe_consensus_pipeline: {
    summary: 'Ordered verification chain tying consensus checks to handoff stages.',
    whyItMatters: 'Backs the CHAIN OK / MISMATCH integrity indicator in the UI.',
  },

  // verify (6)
  ebbe_proofs: {
    summary: 'Formal invariant verifier checking depth, coverage, and bounds.',
    whyItMatters: 'Turns design rules into executable pass/fail assertions.',
  },
  ebbe_e2e: {
    summary: 'End-to-end replay suite simulating user conversations and widget I/O.',
    whyItMatters: 'Catches multi-turn regressions like lost spec context early.',
  },
  ebbe_stress: {
    summary: 'High-volume boundary harness verifying clamps hold under extreme input.',
    whyItMatters: 'Guarantees no overflow or NaN escapes under rapid stimuli.',
  },
  ebbe_frame: {
    summary: 'Framebuffer bounds and clipping check for every rendered HWA.',
    whyItMatters: 'Keeps windows strictly inside /dev/fb0 dimensions.',
  },
  ebbe_hwa_lib_browser: {
    summary: 'Browser-ready HWA conformance suite verifying TypeScript emitters.',
    whyItMatters: 'Confirms generated widgets run cleanly inside the web studio.',
  },
  ebbe_hwa_lib_rf: {
    summary: 'Framed RF/superframe HWA test profile for packetized transports.',
    whyItMatters: 'Checks HWA descriptors survive CRC-guarded serialization intact.',
  },
};

export function getCapabilityDoc(cap: Capability): CapabilityAnnotation {
  const exact = CAPABILITY_ANNOTATIONS[cap.id];
  if (exact) return exact;
  const domainDoc = DOMAIN_DOCS[cap.domain];
  return {
    summary: `${domainDoc.title} organ (${cap.id})`,
    whyItMatters: domainDoc.mentalModel,
  };
}

export const ARCHITECTURE_FUNCTION_DOCS: readonly FunctionDocEntry[] = [
  // Math & BAN3
  {
    name: 'q16ClampBan3',
    module: 'src/engine/cqnlMath.ts',
    category: 'math_ban3',
    signature: '(value: number) => number',
    plainEnglish: 'Clamps any signed Q16.16 fixed-point integer strictly inside [-0x7000, +0x7000] (±0.4375).',
    whyItMatters: 'Acts as the numeric circuit breaker so runaway sums, stimuli, or wave pulses never overflow.',
    constraints: 'Integer output only; NaN/overflow prevented across every organ register.',
  },
  {
    name: 'q8ClampBan3',
    module: 'src/engine/cqnlMath.ts',
    category: 'math_ban3',
    signature: '(value: number) => number',
    plainEnglish: 'Clamps compact Q8.8 weights strictly inside [-0x70, +0x70].',
    whyItMatters: 'Keeps the 64-slot weight vectors bounded before hashing or blending two HWAs.',
    constraints: 'Matches C++ / ASM / Lisp emit constants byte-for-byte.',
  },
  {
    name: 'fnv1a32Bytes',
    module: 'src/engine/cqnlMath.ts',
    category: 'math_ban3',
    signature: '(bytes: Uint8Array, seed?: number) => number',
    plainEnglish: 'Computes a fast, deterministic 32-bit FNV-1a checksum over raw byte arrays.',
    whyItMatters: 'Gives reproducible seals and fingerprints across browser, Node tests, and native emitters.',
    constraints: 'Non-cryptographic integrity fingerprint (not a security signature).',
  },

  // HWA Algebra
  {
    name: 'generateHwaOnFb0',
    module: 'src/engine/fb0HwaForge.ts',
    category: 'hwa_algebra',
    signature: '(state, intentOrPreset, options?) => Fb0HwaForgeState',
    plainEnglish: 'Creates a new bounded HWA widget on /dev/fb0, applies qualia accent + energyBiasQ16, validates min_depth = 3, emits 5 languages, and recloses the ring.',
    whyItMatters: 'Single gatekeeper ensuring every mounted widget satisfies layout, algebra, and bounds rules before rendering.',
    constraints: 'Throws if an explicit depth3 spec violates strict min_depth = 3; max 8 mounted HWAs.',
  },
  {
    name: 'validateHwaDepth3',
    module: 'src/engine/fb0HwaForge.ts',
    category: 'hwa_algebra',
    signature: '(spec: HwaDepth3Spec) => HwaDepth3Validation',
    plainEnglish: 'Proves a widget has all 3 required layers: (1) Layout structure, (2) Finite State Machine, and (3) Q<T> elements linked to every slot and state.',
    whyItMatters: 'Stops flat, decorative, or unlinked widgets from entering the workspace.',
    constraints: 'Requires actualDepth >= 3, 100% L1 slot coverage, and 100% L2 FSM state coverage.',
  },
  {
    name: 'buildHwaFactumDatumBinding',
    module: 'src/engine/fb0HwaForge.ts',
    category: 'hwa_algebra',
    signature: '(input) => HwaAlgebraicBinding',
    plainEnglish: 'Constructs the dual co-defining binding HWA := (. HWA HWA[]) && (. ASM (. LISP ())) as (. factum datum) with stage mask 0x1F.',
    whyItMatters: 'Links the imperative execution pole (ASM / factum) with the symbolic description pole (LISP / datum).',
    constraints: 'All 5 stage bits must verify (stageMask === 0x1F).',
  },
  {
    name: 'queryHwaAnswerSet',
    module: 'src/engine/fb0HwaForge.ts',
    category: 'hwa_algebra',
    signature: '(state, queryStr?) => HwaQueryAnswerSet',
    plainEnglish: 'Evaluates query HWA <> by recursively adding widget energies, weights, and ticks until hitting base case ().',
    whyItMatters: 'Turns global workspace inspection into a transparent, step-by-step recursive reduction trace.',
    constraints: 'Must terminate at base case () and verify recursiveAddIdentity.',
  },
  {
    name: 'sumInt16Recursive',
    module: 'src/engine/fb0HwaForge.ts',
    category: 'hwa_algebra',
    signature: '(values, index?) => number',
    plainEnglish: 'Pure recursive addition over an array of integers returning 0 at the end of the list.',
    whyItMatters: 'Mirrors the generated Lisp (hwa-add-rec) and x86-64 ASM (_add_rec) routines directly.',
    constraints: 'Terminates deterministically when index >= values.length.',
  },

  // Human Language
  {
    name: 'parseHumanLanguageSpec',
    module: 'src/engine/humanLanguageSpec.ts',
    category: 'human_language',
    signature: '(utterances, fallbackArchetypes?) => HwaHumanLanguageSpec',
    plainEnglish: 'Turns one or more human messages into structured logical clauses (subject, predicates, rules, actions) plus definable qualia (color, energy bias, motion rate, feedback) bound by a 64-bit hash.',
    whyItMatters: 'Formalizes HWA := human_language := (logical && qualia) so casual phrasing like "fun interface" drives concrete, inspectable behavior.',
    constraints: 'Always produces non-empty predicates, rules, actions, and at least one qualium (defaulting to balanced).',
  },
  {
    name: 'extractQualiaDefinitions',
    module: 'src/engine/humanLanguageSpec.ts',
    category: 'human_language',
    signature: '(text: string) => QualiaDefinition[]',
    plainEnglish: 'Scans text for definable feel words (fun, calm, crisp, retro, warm, bold, minimal, snappy, sleek) and returns exact numeric definitions.',
    whyItMatters: 'Replaces vague adjectives with measurable, BAN3-clamped visual and tactile parameters.',
    constraints: 'Zero external LLM calls; deterministic keyword lexicon.',
  },
  {
    name: 'hasLogicalDomainKeyword',
    module: 'src/engine/humanLanguageSpec.ts',
    category: 'human_language',
    signature: '(text: string) => boolean',
    plainEnglish: 'Detects whether a message names a concrete widget or game domain (like tic-tac-toe, paint, graph calc, or 6NF grid).',
    whyItMatters: 'Lets the Diplomat tell the difference between a widget idea, a feel-only tweak, and casual chat.',
    constraints: 'Pure substring check over canonical LOGICAL_PATTERNS.',
  },
  {
    name: 'isQualiaOnlyUtterance',
    module: 'src/engine/humanLanguageSpec.ts',
    category: 'human_language',
    signature: '(text: string) => boolean',
    plainEnglish: 'Returns true when a message describes only feel/style (e.g. "fun interface") without naming a widget domain.',
    whyItMatters: 'Allows follow-up style turns to attach onto your previously queued idea instead of overwriting it.',
    constraints: 'True only if extractQualiaDefinitions finds >= 1 match and hasLogicalDomainKeyword is false.',
  },

  // Amalgam Pipeline
  {
    name: 'normalizeSpecText',
    module: 'src/engine/hwaAmalgamPipeline.ts',
    category: 'pipeline',
    signature: '(rawSpec: string) => string',
    plainEnglish: 'Strips conversational lead-ins ("I am thinking of a simple", "let\'s play", "please build me a") so every role and symbol generator works from the same clean core phrase.',
    whyItMatters: 'Prevents symbol drift like AMALGAM_HOLON_HWA__I_AM_THINKING_OF_A_SIMPLE_.',
    constraints: 'Shared by both the console router and runDiplomatStep.',
  },
  {
    name: 'runDiplomatStep',
    module: 'src/engine/hwaAmalgamPipeline.ts',
    category: 'pipeline',
    signature: '(rawSpec, utterances?) => DiplomatSpecBrief',
    plainEnglish: 'Step 1: Captures user intent, decomposes facets, parses logical && qualia, stamps specId, and emits outHandoff64.',
    whyItMatters: 'Produces step1_diplomat_brief.json so humans can audit exactly what entered the pipeline.',
    constraints: 'Must include non-empty logical predicates and qualia.',
  },
  {
    name: 'runResearcherStep',
    module: 'src/engine/hwaAmalgamPipeline.ts',
    category: 'pipeline',
    signature: '(brief: DiplomatSpecBrief) => ResearcherDossier',
    plainEnglish: 'Step 2: Maps facets and qualia onto concrete data structures, algorithms, I/O channels, and recommended layout structure while carrying inHandoff64 forward.',
    whyItMatters: 'Produces step2_researcher_dossier.json proving no logical predicates or qualia were dropped.',
    constraints: 'Records inHandoff64 === brief.handoff64 and exact qualiaBindings.',
  },
  {
    name: 'runProfessorStep',
    module: 'src/engine/hwaAmalgamPipeline.ts',
    category: 'pipeline',
    signature: '(brief, dossier) => ProfessorRubric',
    plainEnglish: 'Step 3: Builds and verifies the formal min_depth = 3 contract, checks structure parity with Researcher, confirms human_language_complete, and checks handoff_chain_match.',
    whyItMatters: 'Acts as the independent critic that blocks incomplete or mismatched specs before Engineer builds anything.',
    constraints: 'All 7 rubric checks must pass before Engineer execution is allowed.',
  },
  {
    name: 'runEngineerBuildStep',
    module: 'src/engine/hwaAmalgamPipeline.ts',
    category: 'pipeline',
    signature: '(forge, brief, dossier, rubric, bounds?) => BuildOutput',
    plainEnglish: 'Steps 4–5: Blends Q8 weights, mounts the amalgam HWA on /dev/fb0, applies qualia energy bias, runs recursive query HWA <> closure, and emits C++/HPP/TS/ASM/LISP.',
    whyItMatters: 'Closes the verified handoff chain (CHAIN OK) and gives the user a live interactive widget plus inspectable artifacts.',
    constraints: 'Throws if rubric.allPassed is false.',
  },

  // Windowing I/O
  {
    name: 'dispatchHwaIoEvent',
    module: 'src/engine/fb0HwaForge.ts',
    category: 'windowing_io',
    signature: '(state, targetId, event, bounds?) => { state, reply }',
    plainEnglish: 'Delivers standard UI events (click, key_down, input, wheel, focus, blur, minimize, maximize, restore, close) into the HWA mailbox, advances its FSM, and records the reply.',
    whyItMatters: 'Enables true bi-directional HOST ↔ HWA communication with full audit logs (inbox & outbox).',
    constraints: 'Updates keep BAN3 bounds and strict min_depth = 3 validity intact.',
  },
  {
    name: 'hitTestHwaWindowAction',
    module: 'src/engine/fb0HwaForge.ts',
    category: 'windowing_io',
    signature: '(hwa, x, y) => HwaWindowAction | null',
    plainEnglish: 'Maps pointer coordinates to standard window controls: minimize, maximize/restore, close, title-bar drag, resize grip, or client body.',
    whyItMatters: 'Gives every widget on /dev/fb0 consistent desktop window behavior.',
    constraints: 'Deterministic hit rectangles shared with canvas rendering.',
  },
  {
    name: 'tileHwasOnFb0',
    module: 'src/engine/fb0HwaForge.ts',
    category: 'windowing_io',
    signature: '(state, bounds?) => Fb0HwaForgeState',
    plainEnglish: 'Arranges all mounted HWAs cleanly in a non-overlapping grid clamped strictly inside the /dev/fb0 bounds.',
    whyItMatters: 'Lets users recover tidy layouts instantly after dragging multiple windows around.',
    constraints: 'Preserves algebra and depth-3 specs without losing widget state.',
  },

  // STORM & Wave
  {
    name: 'classifyTensorOrgan',
    module: 'src/engine/stormRedux.ts',
    category: 'storm_wave',
    signature: '(tensorName: string, layerFallback?: number) => ClassifiedTensor',
    plainEnglish: 'Parses GGUF-style tensor names to isolate vision blocks (+1000 layer offset), bias tensors (bit 0x80), and MoE routing groups (bits 5–6).',
    whyItMatters: 'Prevents heterogeneous tensor types from colliding in the same flat index space.',
    constraints: 'Pure deterministic string/bitmask classifier.',
  },
  {
    name: 'processFb0ConsoleInput',
    module: 'src/engine/minGgufSet.ts',
    category: 'storm_wave',
    signature: '(rawInput, roleMode, forge, turnCount, options?) => ProcessConsoleResult',
    plainEnglish: 'Routes user messages between slash commands, multi-turn Diplomat spec memory, typo-tolerant Engineer handoffs, and the full D→R→P→E amalgam pipeline.',
    whyItMatters: 'Keeps conversational ideas intact across turns and attaches viewable JSON step cards to every pipeline role.',
    constraints: 'Runs entirely client-side with zero external LLM API calls.',
  },
  {
    name: 'populateGgufProfile',
    module: 'src/engine/minGgufSet.ts',
    category: 'storm_wave',
    signature: '(dh: DualHolonState, profileId) => MinGgufMountStatus',
    plainEnglish: 'Models Cloud Run sizing profiles (minimum, sweet_spot, conv_focus, max_4dos) by populating Frontal RW pools without touching frozen Infinity RO.',
    whyItMatters: 'Clarifies deployment headroom honestly inside the AI Studio container envelope.',
    constraints: 'Nominal sizing simulation; browser does not mmap local NVMe .gguf files.',
  },

  // Capabilities
  {
    name: 'tickCapabilities',
    module: 'src/engine/capabilities.ts',
    category: 'capabilities',
    signature: '(caps: Capability[], stimulusQ16: number) => Capability[]',
    plainEnglish: 'Advances every enabled ebbe_* organ by one tick, adding scaled stimulus and wrapping/clamping energy safely inside BAN3.',
    whyItMatters: 'Shows live organ activity across all 10 domains without risking runaway integer growth.',
    constraints: 'Disabled organs remain untouched (0 energy delta, 0 ticks added).',
  },
  {
    name: 'setDomainEnabled',
    module: 'src/engine/capabilities.ts',
    category: 'capabilities',
    signature: '(caps, domain, enabled) => Capability[]',
    plainEnglish: 'Turns an entire capability domain on or off in one pure immutable update.',
    whyItMatters: 'Makes isolating subsystems during experiments effortless.',
    constraints: 'Does not mutate the input array.',
  },
  {
    name: 'getCapabilityEnergyRatio',
    module: 'src/engine/capabilities.ts',
    category: 'capabilities',
    signature: '(cap: Capability) => number',
    plainEnglish: 'Normalizes an organ’s signed Q16 energy into a [0..1] fraction of the BAN3 limit for bar gauges.',
    whyItMatters: 'Gives one consistent visual scale across all 128 organs.',
    constraints: 'Always bounded to [0, 1].',
  },
];

export const GLOSSARY_TERMS: readonly GlossaryTerm[] = [
  {
    term: 'HWA',
    short: 'Holo-Widget / Holon Windowed Artifact',
    explanation: 'A self-contained, bounded interactive widget rendered on /dev/fb0 with its own layout, state machine, Q<T> elements, mailbox, and 5-language emitted source.',
  },
  {
    term: 'BAN3',
    short: '±0x7000 (Q16.16) / ±0x70 (Q8.8)',
    explanation: 'The strict fixed-point numeric guardrail applied across math, wave, weight, and capability registers to guarantee bounded, deterministic behavior.',
  },
  {
    term: 'HWA := (. HWA HWA[])',
    short: 'Recursive ring co-definition',
    explanation: 'Treats every mounted HWA as the head of a ring paired with the remaining HWAs, letting global queries walk the whole list down to base case ().',
  },
  {
    term: '(. ASM (. LISP ())) as (. factum datum)',
    short: 'Execution + description duality',
    explanation: 'Binds what the widget does (ASM / factum pole) with what the widget means symbolically (LISP / datum pole) inside one 64-bit hash.',
  },
  {
    term: 'query HWA <>',
    short: 'Recursive addition answer set',
    explanation: 'Reduces all active HWAs by recursive addition terminating at (), returning energy sum, weight sum, tick count, and the full step-by-step trace.',
  },
  {
    term: 'min_depth = 3',
    short: 'L1 Structure → L2 FSM → L3 Q<T>',
    explanation: 'Mandatory structural depth enforced by the Professor: every widget must declare a layout grid, a state machine, and typed Q<T> elements linked to both.',
  },
  {
    term: 'qualia := definable',
    short: 'Measurable aesthetic & feel specs',
    explanation: 'Translates human feel words (fun, calm, retro, crisp, warm, etc.) into exact accent hex, energy bias Q16, motion rate, tactile feedback, and copy tone.',
  },
  {
    term: 'CHAIN OK / MISMATCH',
    short: 'Handoff integrity check',
    explanation: 'Confirms each pipeline role’s input 64-bit hash equals the previous role’s output hash from Diplomat → Researcher → Professor → Engineer.',
  },
  {
    term: 'Dual-Holon RW / RO',
    short: 'Plastic Frontal vs. Frozen Infinity',
    explanation: 'Separates mutable working state (Frontal RW) from protected baseline weights (Infinity RO) so live edits cannot corrupt reference state.',
  },
  {
    term: '0x4D4F Superframe',
    short: '7 × 188 B MPEG-2 framed packet',
    explanation: 'Deterministic transport envelope carrying sync byte 0x47, PID 0x0D4F, CRC-32 checksum, and idempotent sequence protection.',
  },
  {
    term: 'self_certified = 0 · H = 0',
    short: 'Honest simulation boundary',
    explanation: 'Marks that this browser workstation simulates pure fixed-point logic client-side without mounting local NVMe GGUFs, kernel drivers, or port 11435.',
  },
];

export function renderCompanionMarkdown(): string {
  const lines: string[] = [
    '# CQNL Workstation — Document Companion',
    '',
    'Plain-English reference for the 10 capability domains, 128 `ebbe_*` organs, core engine functions, and architectural terms.',
    '',
    '## Core Glossary',
    '',
    ...GLOSSARY_TERMS.map((g) => `- **${g.term}** (${g.short}): ${g.explanation}`),
    '',
    '## Architecture & Engine Functions',
    '',
  ];

  const categories = Object.keys(DOC_CATEGORY_LABELS) as DocCategory[];
  for (const cat of categories) {
    lines.push(`### ${DOC_CATEGORY_LABELS[cat]}`);
    lines.push('');
    for (const fn of ARCHITECTURE_FUNCTION_DOCS.filter((f) => f.category === cat)) {
      lines.push(`- **\`${fn.name}${fn.signature}\`** (*${fn.module}*)`);
      lines.push(`  - What it does: ${fn.plainEnglish}`);
      lines.push(`  - Why it matters: ${fn.whyItMatters}`);
      lines.push(`  - Constraints: ${fn.constraints}`);
    }
    lines.push('');
  }

  lines.push('## Capability Domains & 128 `ebbe_*` Organs');
  lines.push('');
  for (const d of CAPABILITY_DOMAINS) {
    const doc = DOMAIN_DOCS[d];
    lines.push(`### ${doc.title} (\`${d}\`)`);
    lines.push(`${doc.summary} — *${doc.mentalModel}*`);
    lines.push('');
  }
  lines.push('### Organ Reference Index');
  lines.push('');
  for (const [id, note] of Object.entries(CAPABILITY_ANNOTATIONS)) {
    lines.push(`- **\`${id}\`**: ${note.summary} *(${note.whyItMatters})*`);
  }

  return lines.join('\n');
}
