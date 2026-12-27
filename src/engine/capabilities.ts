/**
 * Complete 128 ebbe_* capability organ registry ported from
 * windows/workstation/cqnl_ebbe_capability_registry.hpp.
 */

import { Q16_BAN3, q16ClampBan3 } from './cqnlMath';

export type CapabilityDomain =
  | 'core'
  | 'physics'
  | 'planet'
  | 'epoc'
  | 'ui_face'
  | 'robotics'
  | 'cognition'
  | 'runtime'
  | 'net_store'
  | 'verify';

export const CAPABILITY_DOMAINS: readonly CapabilityDomain[] = [
  'core',
  'physics',
  'planet',
  'epoc',
  'ui_face',
  'robotics',
  'cognition',
  'runtime',
  'net_store',
  'verify',
];

export interface Capability {
  id: string;
  domain: CapabilityDomain;
  tag: number;
  enabled: boolean;
  energyQ16: number;
  ticks: number;
}

const RAW_CAPS: ReadonlyArray<readonly [string, CapabilityDomain, number, boolean]> = [
  ['ebbe_core', 'core', 0x9e00, true],
  ['ebbe_scribe', 'core', 0x9e10, true],
  ['ebbe_secretary', 'core', 0x9e11, true],
  ['ebbe_minstrel', 'core', 0x9e12, true],
  ['ebbe_organelle', 'core', 0x9e01, false],
  ['ebbe_organs', 'core', 0x9e02, false],
  ['ebbe_gold_complete', 'core', 0x9e03, true],
  ['ebbe_matrix318', 'core', 0x9e04, false],
  ['ebbe_semver', 'core', 0x9e05, false],
  ['ebbe_meta', 'core', 0x9e06, false],
  ['ebbe_loop', 'core', 0x9e07, false],
  ['ebbe_integrate', 'core', 0x9e08, false],
  ['ebbe_recombine', 'core', 0x9e09, false],
  ['ebbe_gk_remainder', 'core', 0x9e0a, false],
  ['ebbe_crates_gold', 'core', 0x9e0b, false],
  ['ebbe_cqnl_species', 'core', 0x9e0c, false],
  ['ebbe_qcnl_covalent', 'core', 0x9e0d, false],
  ['ebbe_gravity_triad', 'physics', 0x9e0e, true],
  ['ebbe_libphysics_organ', 'physics', 0x9e0f, true],
  ['ebbe_physics_continuum', 'physics', 0x9e10, false],
  ['ebbe_magnets', 'physics', 0x9e11, false],
  ['ebbe_order0_anchor', 'physics', 0x9e12, false],
  ['ebbe_order1_velocity', 'physics', 0x9e13, false],
  ['ebbe_order3_jerk', 'physics', 0x9e14, false],
  ['ebbe_order4_snap', 'physics', 0x9e15, false],
  ['ebbe_kinematic', 'physics', 0x9e16, false],
  ['ebbe_dissipative', 'physics', 0x9e17, true],
  ['ebbe_quantum', 'physics', 0x9e18, true],
  ['ebbe_time_liquid', 'physics', 0x9e19, true],
  ['ebbe_continuum_34d', 'physics', 0x9e1a, false],
  ['ebbe_domain_continuum', 'physics', 0x9e1b, false],
  ['ebbe_universe', 'physics', 0x9e1c, false],
  ['ebbe_interplanetary', 'physics', 0x9e1d, false],
  ['ebbe_planet', 'planet', 0x9e1e, true],
  ['ebbe_planet_airgap', 'planet', 0x9e1f, false],
  ['ebbe_sensor', 'planet', 0x9e20, false],
  ['ebbe_sensor_cortex', 'planet', 0x9e21, false],
  ['ebbe_biome', 'planet', 0x9e22, false],
  ['ebbe_bio', 'planet', 0x9e23, false],
  ['ebbe_chem_membrane', 'planet', 0x9e24, false],
  ['ebbe_chirality', 'planet', 0x9e25, false],
  ['ebbe_corporeality', 'planet', 0x9e26, false],
  ['ebbe_society', 'planet', 0x9e27, false],
  ['ebbe_speciation', 'planet', 0x9e28, false],
  ['ebbe_symbiosis', 'planet', 0x9e29, false],
  ['ebbe_neuro', 'planet', 0x9e2a, false],
  ['ebbe_phom', 'planet', 0x9e2b, false],
  ['ebbe_epoc_core', 'epoc', 0x9e2c, true],
  ['ebbe_epoc_dc', 'epoc', 0x9e2d, false],
  ['ebbe_epoc_diplomat', 'epoc', 0x9e2e, false],
  ['ebbe_epoc_toolkit', 'epoc', 0x9e2f, false],
  ['ebbe_epoc_v1', 'epoc', 0x9e30, false],
  ['ebbe_epoc_v2', 'epoc', 0x9e31, false],
  ['ebbe_epoc_vm', 'epoc', 0x9e32, false],
  ['ebbe_hbm4', 'epoc', 0x9e33, false],
  ['ebbe_nano_sentinel', 'epoc', 0x9e34, false],
  ['ebbe_silicon_drivers', 'epoc', 0x9e35, false],
  ['ebbe_silicon_stragglers', 'epoc', 0x9e36, false],
  ['ebbe_smm_pack', 'epoc', 0x9e37, false],
  ['ebbe_rack_vm', 'epoc', 0x9e38, false],
  ['ebbe_all_arch', 'epoc', 0x9e39, false],
  ['ebbe_qt', 'ui_face', 0x9e3a, true],
  ['ebbe_face', 'ui_face', 0x9e3b, true],
  ['ebbe_fb', 'ui_face', 0x9e3c, true],
  ['ebbe_desktop', 'ui_face', 0x9e3d, false],
  ['ebbe_hid', 'ui_face', 0x9e3e, true],
  ['ebbe_voice', 'ui_face', 0x9e3f, true],
  ['ebbe_personality', 'ui_face', 0x9e40, true],
  ['ebbe_qualia', 'ui_face', 0x9e41, true],
  ['ebbe_human_art', 'ui_face', 0x9e42, false],
  ['ebbe_artcraft', 'ui_face', 0x9e43, false],
  ['ebbe_artcraft_prod', 'ui_face', 0x9e44, false],
  ['ebbe_fractal_visualizer', 'ui_face', 0x9e45, false],
  ['ebbe_3d', 'ui_face', 0x9e46, false],
  ['ebbe_4096d_multipass', 'ui_face', 0x9e47, false],
  ['ebbe_os_parity_wysiwyg', 'ui_face', 0x9e48, false],
  ['ebbe_volumetric_embodiment', 'ui_face', 0x9e49, false],
  ['ebbe_volumetric_embodiment_src', 'ui_face', 0x9e4a, false],
  ['ebbe_generative', 'ui_face', 0x9e4b, false],
  ['ebbe_robotics', 'robotics', 0x9e4c, true],
  ['ebbe_cnc', 'robotics', 0x9e4d, false],
  ['ebbe_biomimetic_haptic', 'robotics', 0x9e4e, false],
  ['ebbe_haptic_engine', 'robotics', 0x9e4f, false],
  ['ebbe_cadcraft', 'robotics', 0x9e50, false],
  ['ebbe_professor', 'cognition', 0x9e51, true],
  ['ebbe_be', 'cognition', 0x9e52, false],
  ['ebbe_llm_specialist_swarm', 'cognition', 0x9e53, false],
  ['ebbe_swarm', 'cognition', 0x9e54, false],
  ['ebbe_intent', 'cognition', 0x9e55, false],
  ['ebbe_second_opinion_observer', 'cognition', 0x9e56, false],
  ['ebbe_remote_dream', 'cognition', 0x9e57, false],
  ['ebbe_tri_cameral', 'cognition', 0x9e58, true],
  ['ebbe_mazur', 'cognition', 0x9e59, true],
  ['ebbe_humanities', 'cognition', 0x9e5a, false],
  ['ebbe_covalent_entanglement', 'cognition', 0x9e5b, false],
  ['ebbe_cli', 'runtime', 0x9e5c, false],
  ['ebbe_transpiler', 'runtime', 0x9e5d, true],
  ['ebbe_jit', 'runtime', 0x9e5e, false],
  ['ebbe_legacy_emu', 'runtime', 0x9e5f, false],
  ['ebbe_c64c', 'runtime', 0x9e60, false],
  ['ebbe_v9_native', 'runtime', 0x9e61, false],
  ['ebbe_v9_bridge', 'runtime', 0x9e62, false],
  ['ebbe_v9_multires', 'runtime', 0x9e63, false],
  ['ebbe_v10_web_next', 'runtime', 0x9e64, false],
  ['ebbe_v4_ultima', 'runtime', 0x9e65, false],
  ['ebbe_wasm_bridge', 'runtime', 0x9e66, false],
  ['ebbe_ring3', 'runtime', 0x9e67, false],
  ['ebbe_kbridge', 'runtime', 0x9e68, false],
  ['ebbe_net', 'net_store', 0x9e69, false],
  ['ebbe_net_beacon', 'net_store', 0x9e6a, false],
  ['ebbe_transport', 'net_store', 0x9e6b, false],
  ['ebbe_remoting_dispatch', 'net_store', 0x9e6c, false],
  ['ebbe_tricameral_remoting', 'net_store', 0x9e6d, false],
  ['ebbe_storage', 'net_store', 0x9e6e, false],
  ['ebbe_persistence', 'net_store', 0x9e6f, false],
  ['ebbe_mem', 'net_store', 0x9e70, false],
  ['ebbe_host_scanner', 'net_store', 0x9e71, false],
  ['ebbe_xdp', 'net_store', 0x9e72, false],
  ['ebbe_imposter_guard', 'net_store', 0x9e73, false],
  ['ebbe_sovereign_containment', 'net_store', 0x9e74, false],
  ['ebbe_consensus', 'net_store', 0x9e75, false],
  ['ebbe_consensus_pipeline', 'net_store', 0x9e76, false],
  ['ebbe_proofs', 'verify', 0x9e77, false],
  ['ebbe_e2e', 'verify', 0x9e78, false],
  ['ebbe_stress', 'verify', 0x9e79, false],
  ['ebbe_frame', 'verify', 0x9e7a, false],
  ['ebbe_hwa_lib_browser', 'verify', 0x9e7b, false],
  ['ebbe_hwa_lib_rf', 'verify', 0x9e7c, false],
];

export function createCapabilities(): Capability[] {
  return RAW_CAPS.map(([id, domain, tag, enabled]) => ({
    id,
    domain,
    tag,
    enabled,
    energyQ16: enabled ? 0x00001800 : 0,
    ticks: 0,
  }));
}

export function tickCapabilities(caps: Capability[], stimulusQ16: number): Capability[] {
  return caps.map((c) => {
    if (!c.enabled) return c;
    const raw = c.energyQ16 + (stimulusQ16 >> 4) + (c.tag & 0xff);
    // Gentle wrap-clamp inside BAN3 so telemetry stays alive and bounded
    const nextEnergy = raw >= Q16_BAN3 ? (raw & 0x1fff) : q16ClampBan3(raw);
    return {
      ...c,
      ticks: c.ticks + 1,
      energyQ16: nextEnergy,
    };
  });
}

export function setDomainEnabled(
  caps: Capability[],
  domain: CapabilityDomain,
  enabled: boolean
): Capability[] {
  return caps.map((c) => (c.domain === domain ? { ...c, enabled } : c));
}

export function setAllCapabilitiesEnabled(caps: Capability[], enabled: boolean): Capability[] {
  return caps.map((c) => ({ ...c, enabled }));
}

export function getCapabilityEnergyRatio(cap: Capability): number {
  return Math.max(0, Math.min(1, Math.abs(cap.energyQ16) / Q16_BAN3));
}
