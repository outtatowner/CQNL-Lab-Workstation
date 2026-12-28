import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ARCHETYPES,
  ARIOCH_KEYS,
  AriochTemporalKey,
  CQNL_MODES,
  CqnlModeId,
  EbbePlanetId,
  PLANET_SPECS,
  PersonalityArchetypeId,
  Q16_BAN3,
  formatHex32,
  formatHex8,
  rebuildQuire,
  createQuanta7,
  tickQuanta7,
  BAN3_WITNESS,
} from './engine/cqnlMath';
import {
  createStandingWaveState,
  injectDraftText,
  reflectFromHolon,
  stepWaveTick,
  phaseLockPinch,
  computeCongruenceQ16,
  PinchEvent,
} from './engine/standingWave';
import {
  BeSpeakerPersona,
  BeSpeechOverlayState,
  EbbeWebAudioBridge,
  SpeechPlan,
  buildSpeechOverlayState,
  compileSpeechPlan,
} from './engine/ebbeSpeechEngine';
import {
  createDualHolonState,
  appendFrontalShard,
  stepStormRedux,
  runFullStormPass,
  annealCalcifyFrontalToInfinity,
  resetFrontalHolon,
} from './engine/stormRedux';
import { HolonNetworkBus } from './engine/holonNetwork';
import {
  createCapabilities,
  tickCapabilities,
  setDomainEnabled,
  setAllCapabilitiesEnabled,
  CapabilityDomain,
} from './engine/capabilities';
import { VizCanvas } from './components/VizCanvas';
import { TriadFaceCanvas } from './components/TriadFaceCanvas';
import { Fb0Canvas } from './components/Fb0Canvas';
import { Fb0HwaForgePanel } from './components/Fb0HwaForgePanel';
import {
  clearNonConsoleHwas,
  createDesktopHwaForgeState,
  cycleHwaFocus,
  dispatchHwaIoEvent,
  ensureBeEntityHwa,
  ensureConsoleHwa,
  generateHwaOnFb0,
  recombineHwas,
  stepHwaForge,
  moveHwa,
  resizeHwa,
  toggleHwaVisibility,
  tileHwasOnFb0,
  clearAllHwas,
  setCompositorMode,
  Fb0Bounds,
  Fb0CompositorMode,
  HwaIoEventInput,
} from './engine/fb0HwaForge';
import {
  runDiplomatStep,
  runHwaAmalgamPipeline,
  runResearcherStepAsync,
  serializeResearcherArtifact,
} from './engine/hwaAmalgamPipeline';
import { parseHumanLanguageSpec } from './engine/humanLanguageSpec';
import {
  ConsoleMessage,
  ConsoleRoleMode,
  GgufProfileId,
  createInitialConsoleMessages,
  populateGgufProfile,
  processFb0ConsoleInput,
} from './engine/minGgufSet';
import { Fb0ConsoleLanding } from './components/Fb0ConsoleLanding';
import { StandingWavePanel } from './components/StandingWavePanel';
import { HolonNetworkView } from './components/HolonNetworkView';
import { CapabilitiesView } from './components/CapabilitiesView';
import { ArchitectureView } from './components/ArchitectureView';
import { DocumentationView } from './components/DocumentationView';
import { Be100View } from './components/Be100View';
import { FourDosQtView } from './components/FourDosQtView';
import {
  Pause,
  Play,
  RotateCcw,
  Layers,
  Eraser,
  Lock,
  Unlock,
  Plus,
  Zap,
  Flame,
  Grid,
  ArrowRight,
} from 'lucide-react';

type ActiveTab = 'fb0' | 'workstation' | 'wave' | 'network' | 'be100' | 'fourdos' | 'capabilities' | 'docs' | 'architecture';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('fb0');
  const [running, setRunning] = useState<boolean>(true);
  const [mode, setMode] = useState<CqnlModeId>('mode_i');
  const [planetId, setPlanetId] = useState<EbbePlanetId>('terra');
  const [archetypeId, setArchetypeId] = useState<PersonalityArchetypeId>('diplomat');
  const [ariochKey, setAriochKey] = useState<AriochTemporalKey>('Now');
  const [tesseract, setTesseract] = useState<boolean>(true);
  const [faceWireframe, setFaceWireframe] = useState<boolean>(false);
  const [nonCriticalGraphics, setNonCriticalGraphics] = useState<boolean>(true);
  const [speechMuted, setSpeechMuted] = useState<boolean>(false);
  const [liveCaption, setLiveCaption] = useState<string>('');
  const [fb0ClearToken, setFb0ClearToken] = useState<number>(0);

  const [draft, setDraft] = useState<string>('');
  const [history, setHistory] = useState<PinchEvent[]>([]);
  const [lipOpen01, setLipOpen01] = useState<number>(0.04);

  const quire = useMemo(() => rebuildQuire(), []);
  const waveRef = useRef(createStandingWaveState());
  const initialBounds: Fb0Bounds = useMemo(() => {
    if (typeof window === 'undefined') return { w: 1280, h: 780 };
    return {
      w: Math.max(360, window.innerWidth),
      h: Math.max(480, window.innerHeight - 56),
    };
  }, []);
  const fb0BoundsRef = useRef<Fb0Bounds>(initialBounds);

  const dualHolonInit = useMemo(() => {
    const dh = createDualHolonState();
    const status = populateGgufProfile(dh, 'sweet_spot');
    return { dh, status };
  }, []);
  const dualHolonRef = useRef(dualHolonInit.dh);
  const weightsQ8Ref = useRef(dualHolonRef.current.frontal.weightsQ8);
  const netBusRef = useRef(new HolonNetworkBus());
  const quantaRef = useRef(createQuanta7());

  const [capabilities, setCapabilities] = useState(() => createCapabilities());
  const [ggufStatus, setGgufStatus] = useState(() => dualHolonInit.status);
  const [hwaForge, setHwaForge] = useState(() => createDesktopHwaForgeState(initialBounds));
  const [consoleMessages, setConsoleMessages] = useState<ConsoleMessage[]>(() =>
    createInitialConsoleMessages(createDesktopHwaForgeState(initialBounds), dualHolonInit.status)
  );
  const [consoleRoleMode, setConsoleRoleMode] = useState<ConsoleRoleMode>('auto');
  const [consoleInput, setConsoleInput] = useState<string>('');
  const [pendingSpecTurns, setPendingSpecTurns] = useState<string[]>([]);
  const consoleTurnRef = useRef<number>(0);
  const [quickHwaIntent, setQuickHwaIntent] = useState<string>('');
  const [, setVersion] = useState(0);
  const [hud, setHud] = useState({
    tickN: 0,
    congruenceQ16: 0x00004800,
    peakEnvQ16: 0,
    coherenceQ16: 0,
    atomHash: 0x811c9dc5,
    phaseLocked: false,
    quantaAnchor: 0,
    quantaVel: 0,
  });

  const activePlanet = PLANET_SPECS.find((p) => p.id === planetId) ?? PLANET_SPECS[0];
  const activeArchetype = ARCHETYPES.find((a) => a.id === archetypeId) ?? ARCHETYPES[0];

  const speakTimeoutRef = useRef<number | null>(null);
  const audioBridgeRef = useRef<EbbeWebAudioBridge | null>(null);
  const speechPlanRef = useRef<SpeechPlan | null>(null);
  const speechStartMsRef = useRef<number>(0);
  const speechOverlayRef = useRef<BeSpeechOverlayState | null>(null);
  const speechMutedRef = useRef<boolean>(false);
  speechMutedRef.current = speechMuted;

  useEffect(() => {
    audioBridgeRef.current = new EbbeWebAudioBridge();
    return () => {
      audioBridgeRef.current?.stop();
    };
  }, []);

  const toggleSpeechMuted = useCallback((forced?: boolean) => {
    setSpeechMuted((prev) => {
      const next = forced !== undefined ? forced : !prev;
      audioBridgeRef.current?.setMuted(next);
      speechMutedRef.current = next;
      if (speechOverlayRef.current) {
        speechOverlayRef.current = { ...speechOverlayRef.current, muted: next };
      }
      setHwaForge((forgePrev) => ({
        ...forgePrev,
        hwas: forgePrev.hwas.map((h) =>
          h.archetype === 'be_entity'
            ? { ...h, io: { ...h.io, beMuted: next } }
            : h
        ),
      }));
      return next;
    });
  }, []);

  const speakWithEbbe = useCallback((text: string, persona: BeSpeakerPersona = 'diplomat') => {
    const clean = text.trim();
    if (!clean) return;
    const nowMs = Date.now();
    const plan = compileSpeechPlan(clean, persona, nowMs);
    speechPlanRef.current = plan;
    speechStartMsRef.current = nowMs;
    const initialOverlay = buildSpeechOverlayState(plan, 0, speechMutedRef.current);
    speechOverlayRef.current = initialOverlay;
    setLiveCaption(plan.cleanText);
    setLipOpen01(initialOverlay.morph.lipOpen01);
    if (!speechMutedRef.current) {
      audioBridgeRef.current?.playPlan(plan);
    }
    setHwaForge((prev) => {
      const be = prev.hwas.find((h) => h.archetype === 'be_entity');
      if (!be) return prev;
      return {
        ...prev,
        hwas: prev.hwas.map((h) =>
          h.id === be.id
            ? {
                ...h,
                io: {
                  ...h.io,
                  beVoiceState: 'vocalizing',
                  beCaptionText: plan.cleanText,
                  beLastSpeaker: initialOverlay.speakerLabel,
                  beMuted: speechMutedRef.current,
                },
              }
            : h
        ),
      };
    });
  }, []);

  const bump = useCallback(() => {
    weightsQ8Ref.current = dualHolonRef.current.frontal.weightsQ8;
    setVersion((v) => v + 1);
  }, []);

  // Main live organ tick (~16 Hz UI cadence; canvas loops render smoothly at 60 Hz)
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const wave = waveRef.current;
      const dh = dualHolonRef.current;

      // Advance native ebbe_voice SpeechPlan in lockstep (even when muted!)
      const activePlan = speechPlanRef.current;
      if (activePlan) {
        const elapsedMs = Date.now() - speechStartMsRef.current;
        const overlay = buildSpeechOverlayState(activePlan, elapsedMs, speechMutedRef.current);
        speechOverlayRef.current = overlay;
        if (overlay.active) {
          setLipOpen01(overlay.morph.lipOpen01);
          // Inject live syllable energy into Standing-Wave Converse forward wave ψ+
          const pulse = overlay.energyQ16;
          if (pulse !== 0) {
            const idx = (wave.tickN * 3) % 32;
            wave.forwardWave[idx] = Math.max(-Q16_BAN3, Math.min(Q16_BAN3, wave.forwardWave[idx] + (pulse >> 2)));
            wave.forwardWave[idx + 1] = Math.max(-Q16_BAN3, Math.min(Q16_BAN3, wave.forwardWave[idx + 1] + (pulse >> 3)));
          }
        } else {
          setLipOpen01(0.05);
          speechPlanRef.current = null;
        }
      }

      reflectFromHolon(wave, dh.frontal.weightsQ8, quire.stateHash);
      stepWaveTick(wave);

      const stim = wave.modelPureWave[wave.tickN % 64];
      quantaRef.current = tickQuanta7(quantaRef.current, stim, 0x00001000);
      const cong = computeCongruenceQ16(wave, quire.stateHash);

      setHud({
        tickN: wave.tickN,
        congruenceQ16: cong,
        peakEnvQ16: wave.peakEnvQ16,
        coherenceQ16: wave.coherenceQ16,
        atomHash: wave.atomHash,
        phaseLocked: wave.phaseLocked,
        quantaAnchor: quantaRef.current.anchor,
        quantaVel: quantaRef.current.velocity,
      });

      if (wave.tickN % 4 === 0) {
        setCapabilities((prev) => tickCapabilities(prev, wave.coherenceQ16));
        setHwaForge((prev) => stepHwaForge(prev, wave.peakEnvQ16));
      }
    }, 64);

    return () => window.clearInterval(id);
  }, [running, quire.stateHash]);

  const handleDraftChange = useCallback((value: string) => {
    setDraft(value);
    injectDraftText(waveRef.current, value, activeArchetype.biasQ16);
  }, [activeArchetype.biasQ16]);

  const triggerFormantPulse = useCallback(() => {
    if (speakTimeoutRef.current !== null) {
      window.clearTimeout(speakTimeoutRef.current);
    }
    const sample =
      draft.trim() ||
      `I am Be, speaking natively through ebbe voice zero x 9 E 3 F as ${activeArchetype.label}.`;
    const persona: BeSpeakerPersona =
      archetypeId === 'diplomat' ||
      archetypeId === 'engineer' ||
      archetypeId === 'professor'
        ? archetypeId
        : 'diplomat';
    speakWithEbbe(sample, persona);
  }, [draft, activeArchetype.label, archetypeId, speakWithEbbe]);

  const handleSend = useCallback(() => {
    if (!draft.trim()) return;
    const ev = phaseLockPinch(
      waveRef.current,
      draft,
      activeArchetype.code,
      activePlanet.code
    );
    setHistory([...waveRef.current.pinchHistory]);
    setDraft('');
    setLipOpen01(0.85);
    window.setTimeout(() => setLipOpen01(0.05), 550);
    setHud((prev) => ({
      ...prev,
      atomHash: waveRef.current.atomHash,
      coherenceQ16: ev.coherenceQ16,
      peakEnvQ16: ev.peakEnvQ16,
      phaseLocked: true,
    }));
  }, [draft, activeArchetype.code, activePlanet.code]);

  const handleResetAll = useCallback(() => {
    waveRef.current = createStandingWaveState();
    const freshDh = createDualHolonState();
    const freshStatus = populateGgufProfile(freshDh, 'sweet_spot');
    dualHolonRef.current = freshDh;
    weightsQ8Ref.current = dualHolonRef.current.frontal.weightsQ8;
    setGgufStatus(freshStatus);
    netBusRef.current.reset();
    quantaRef.current = createQuanta7();
    setCapabilities(createCapabilities());
    const freshForge = createDesktopHwaForgeState(fb0BoundsRef.current);
    setHwaForge(freshForge);
    setConsoleMessages(createInitialConsoleMessages(freshForge, freshStatus));
    setConsoleRoleMode('auto');
    setConsoleInput('');
    consoleTurnRef.current = 0;
    setQuickHwaIntent('');
    setHistory([]);
    setDraft('');
    setMode('mode_i');
    setPlanetId('terra');
    setArchetypeId('diplomat');
    setAriochKey('Now');
    setTesseract(true);
    setFb0ClearToken((t) => t + 1);
    setVersion((v) => v + 1);
  }, []);

  const handleBoundsChange = useCallback((bounds: Fb0Bounds) => {
    fb0BoundsRef.current = bounds;
  }, []);

  const handleSelectProfile = useCallback((profileId: GgufProfileId) => {
    const status = populateGgufProfile(dualHolonRef.current, profileId);
    setGgufStatus(status);
    setHwaForge((prev) => {
      const consoleHwa = prev.hwas.find((h) => h.archetype === 'console_io');
      if (!consoleHwa) return prev;
      return dispatchHwaIoEvent(
        prev,
        consoleHwa.id,
        { type: 'role_change', text: `profile:${profileId}` },
        fb0BoundsRef.current
      ).state;
    });
    setConsoleMessages((prev) => [
      ...prev,
      {
        id: `sys-gguf-${Date.now()}`,
        speaker: 'system',
        timestamp: new Date().toTimeString().slice(0, 8),
        text: status.lastMountNote,
      },
    ]);
    bump();
  }, [bump]);

  const handleConsoleInputChange = useCallback((value: string) => {
    setConsoleInput(value);
    setDraft(value);
    injectDraftText(waveRef.current, value, activeArchetype.biasQ16);
  }, [activeArchetype.biasQ16]);

  const handleConsoleSend = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const stamp = new Date().toTimeString().slice(0, 8);
    const idBase = `${Date.now()}-${consoleTurnRef.current}`;

    const ev = phaseLockPinch(
      waveRef.current,
      trimmed,
      activeArchetype.code,
      activePlanet.code
    );
    setHistory([...waveRef.current.pinchHistory]);
    setHud((prev) => ({
      ...prev,
      atomHash: waveRef.current.atomHash,
      coherenceQ16: ev.coherenceQ16,
      peakEnvQ16: ev.peakEnvQ16,
      phaseLocked: true,
    }));

    const result = processFb0ConsoleInput(trimmed, consoleRoleMode, hwaForge, consoleTurnRef.current, {
      bounds: fb0BoundsRef.current,
      ggufStatus,
      specHistory: pendingSpecTurns,
    });
    consoleTurnRef.current = result.nextTurnCount;
    const wiredForge = (() => {
      let next = result.nextForge;
      const evtType = result.spawnedHwaSymbol ? 'pipeline_emit' : 'query';
      const summary = result.spawnedHwaSymbol
        ? `built ${result.spawnedHwaSymbol}`
        : `${result.speaker}: ${result.reply.slice(0, 24)}`;
      const consoleHwa = next.hwas.find((h) => h.archetype === 'console_io');
      if (consoleHwa) {
        next = dispatchHwaIoEvent(next, consoleHwa.id, { type: evtType, text: summary }, fb0BoundsRef.current).state;
      }
      const beHwa = next.hwas.find((h) => h.archetype === 'be_entity');
      if (beHwa) {
        next = dispatchHwaIoEvent(next, beHwa.id, { type: evtType, text: summary }, fb0BoundsRef.current).state;
      }
      return next;
    })();
    setHwaForge(wiredForge);
    if (result.requestedNcpGraphics !== undefined) {
      setNonCriticalGraphics(result.requestedNcpGraphics);
    }
    if (result.requestedSpeechMuted !== undefined) {
      toggleSpeechMuted(result.requestedSpeechMuted);
    }
    if (result.nextSpecHistory !== undefined) {
      setPendingSpecTurns(result.nextSpecHistory);
    }
    if (result.requestedProfileId) {
      const nextStatus = populateGgufProfile(dualHolonRef.current, result.requestedProfileId);
      setGgufStatus(nextStatus);
      bump();
    }
    // Speak reply via native ebbe_voice organ engine (captions stay synced even when muted)
    const speechText = result.requestedSpeechText ?? result.reply;
    const speechPersona: BeSpeakerPersona =
      result.speaker === 'diplomat' ||
      result.speaker === 'researcher' ||
      result.speaker === 'professor' ||
      result.speaker === 'engineer' ||
      result.speaker === 'system'
        ? result.speaker
        : 'diplomat';
    if (speechText) {
      speakWithEbbe(speechText, speechPersona);
    }
    setConsoleInput('');
    setDraft('');
    const stepMsgs: ConsoleMessage[] = (result.pipelineSteps ?? []).map((st, idx) => ({
      id: `p-${idBase}-${idx}`,
      speaker: st.speaker,
      timestamp: stamp,
      text: st.text,
      codeLang: st.codeLang,
      emittedCode: st.emittedCode,
      emittedFilename: st.emittedFilename,
      stepHandoffIn: st.stepHandoffIn,
      stepHandoffOut: st.stepHandoffOut,
      chainVerified: st.chainVerified,
    }));
    setConsoleMessages((prev) => [
      ...prev,
      {
        id: `u-${idBase}`,
        speaker: 'user',
        timestamp: stamp,
        text: trimmed,
      },
      ...stepMsgs,
      {
        id: `r-${idBase}`,
        speaker: result.speaker,
        timestamp: stamp,
        text: result.reply,
        codeLang: result.codeLang,
        emittedCode: result.emittedCode,
        emittedFilename: result.emittedFilename,
        stepHandoffIn: result.stepHandoffIn,
        stepHandoffOut: result.stepHandoffOut,
        chainVerified: result.chainVerified,
        spawnedHwaSymbol: result.spawnedHwaSymbol,
      },
    ]);

    if (result.requestedResearchPrompt) {
      const researchPrompt = result.requestedResearchPrompt;
      const researchUtterances = result.requestedResearchUtterances;
      const spawnedSym = result.spawnedHwaSymbol;
      const fmt64 = (v: bigint) =>
        `0x${(v & 0xffffffffffffffffn).toString(16).toUpperCase().padStart(16, '0')}`;

      void (async () => {
        try {
          const dipBrief = runDiplomatStep(researchPrompt, researchUtterances);
          const dossier = await runResearcherStepAsync(dipBrief);
          const fs = dossier.formalSpec;
          const resJson = serializeResearcherArtifact(dipBrief, dossier);
          const extCount = fs.externalSourceCount;
          const fallbackCount = fs.fallbackCount;
          const defLines = fs.baseNilDefinitions
            .map(
              (d) =>
                `• ${d.term} ${d.nilAtom} [${d.source === 'canonical_fallback' ? 'fallback' : d.source}]: ${d.definition}`
            )
            .join('\n');

          if (spawnedSym) {
            setHwaForge((prev) => ({
              ...prev,
              hwas: prev.hwas.map((h) => {
                if (h.symbolName !== spawnedSym || !h.amalgamTrace) return h;
                const nextSteps = h.amalgamTrace.steps.map((st) => {
                  if (st.role === 'researcher') {
                    return {
                      ...st,
                      title: 'Formal Spec & Base ()',
                      summary: `${dossier.recommendedStructure} · ${fs.baseNilDefinitions.length} base () def(s) (${extCount} ext/${fallbackCount} local) · congruence ${Math.round(fs.congruenceScore01 * 100)}%`,
                      artifactTag: `${dossier.facetsAnalyzed.length} facet(s) · ()=${fs.baseNilDefinitions.length}`,
                      artifactFilename: 'step2_researcher_dossier_external.json',
                      artifactCode: resJson,
                    };
                  }
                  if (st.role === 'amalgam') {
                    return {
                      ...st,
                      summary: `Closed HWA := (. HWA HWA[]) → () · congruence ${Math.round(fs.congruenceScore01 * 100)}% (${fs.congruentWholeVerified ? 'WHOLE OK' : 'PARTIAL'}) · ${fs.baseNilDefinitions.length} base () def(s) (${extCount} external) · min_depth = 3`,
                    };
                  }
                  return st;
                });
                return {
                  ...h,
                  amalgamTrace: { ...h.amalgamTrace, steps: nextSteps },
                };
              }),
            }));
          }

          setConsoleMessages((prev) => [
            ...prev,
            {
              id: `res-${idBase}`,
              speaker: 'researcher',
              timestamp: new Date().toTimeString().slice(0, 8),
              text: `Formal HWA Spec (${fs.specId}) · ${extCount} external / ${fallbackCount} canonical base () def(s) · congruence ${Math.round(fs.congruenceScore01 * 100)}% (${fs.congruentWholeVerified ? 'WHOLE OK' : 'PARTIAL'})\n${defLines}\n${fs.resolvedWholeSummary}`,
              codeLang: 'json',
              emittedFilename: 'step2_researcher_dossier_external.json',
              emittedCode: resJson,
              stepHandoffIn: fmt64(dossier.inHandoff64),
              stepHandoffOut: fmt64(dossier.handoff64),
              chainVerified: dossier.inHandoff64 === dipBrief.handoff64,
            },
          ]);
        } catch {
          // Graceful non-blocking fallback: synchronous spec remains mounted.
        }
      })();
    }
  }, [activeArchetype.code, activePlanet.code, bump, consoleRoleMode, ggufStatus, hwaForge, pendingSpecTurns]);

  const pendingSpecSummary = useMemo(
    () => (pendingSpecTurns.length > 0 ? parseHumanLanguageSpec(pendingSpecTurns).summary : undefined),
    [pendingSpecTurns]
  );

  const handleGenerateHwa = useCallback((intent: string, presetId?: string) => {
    const spec = presetId ?? intent;
    void (async () => {
      try {
        const dipBrief = runDiplomatStep(spec);
        const dossier = await runResearcherStepAsync(dipBrief);
        setHwaForge(
          (prev) =>
            runHwaAmalgamPipeline(
              prev,
              spec,
              fb0BoundsRef.current,
              undefined,
              dossier.formalSpec.baseNilDefinitions
            ).nextForge
        );
      } catch {
        setHwaForge((prev) => runHwaAmalgamPipeline(prev, spec, fb0BoundsRef.current).nextForge);
      }
    })();
    void generateHwaOnFb0;
  }, []);

  const handleOpenEncyclopediaHwa = useCallback((bounds?: Fb0Bounds) => {
    const targetBounds = bounds ?? fb0BoundsRef.current;
    setActiveTab('fb0');
    setHwaForge((prev) => {
      const existing = prev.hwas.find((h) => h.archetype === 'encyclopedia');
      if (existing) {
        let next = existing.minimized
          ? dispatchHwaIoEvent(prev, existing.id, { type: 'minimize' }, targetBounds).state
          : prev;
        if (!existing.visible) {
          next = toggleHwaVisibility(next, existing.id);
        }
        return dispatchHwaIoEvent(next, existing.id, { type: 'focus' }, targetBounds).state;
      }
      const next = generateHwaOnFb0(prev, 'encyclopedia', {
        x: 18,
        y: 18,
        w: Math.min(340, Math.max(220, Math.round(targetBounds.w * 0.28))),
        h: Math.min(240, Math.max(176, Math.round(targetBounds.h * 0.3))),
        bounds: targetBounds,
      });
      const created = next.hwas.find((h) => h.archetype === 'encyclopedia');
      return created
        ? dispatchHwaIoEvent(next, created.id, { type: 'focus' }, targetBounds).state
        : next;
    });
  }, []);

  const handleHwaIoEvent = useCallback((targetId: string, event: HwaIoEventInput, boundsOverride?: Fb0Bounds) => {
    const targetHwa = hwaForge.hwas.find((h) => h.id === targetId);
    if (targetHwa?.archetype === 'be_entity' && event.type === 'key_down') {
      const k = (event.key ?? '').toLowerCase();
      if (k === 'm') {
        toggleSpeechMuted();
        return;
      }
      if (k === ' ' || k === 's') {
        speakWithEbbe(
          'Be online. Native ebbe voice and Triad face morphism are synced with live captions.',
          'system'
        );
      }
    }
    setHwaForge((prev) => dispatchHwaIoEvent(prev, targetId, event, boundsOverride ?? fb0BoundsRef.current).state);
  }, [hwaForge.hwas, toggleSpeechMuted, speakWithEbbe]);

  const handleCycleHwaFocus = useCallback((reverse: boolean) => {
    setHwaForge((prev) => cycleHwaFocus(prev, reverse));
  }, []);

  const handleRecombineTopHwas = useCallback(() => {
    setHwaForge((prev) => {
      const pool = [...prev.hwas].filter((h) => h.archetype !== 'console_io').sort((a, b) => b.z - a.z);
      const topTwo = pool.length >= 2 ? pool.slice(0, 2) : [...prev.hwas].sort((a, b) => b.z - a.z).slice(0, 2);
      if (topTwo.length < 2) return prev;
      return recombineHwas(prev, topTwo[0].id, topTwo[1].id);
    });
  }, []);

  const handleQuickHwaSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickHwaIntent.trim();
    if (!cleaned) return;
    handleGenerateHwa(cleaned);
    setQuickHwaIntent('');
  }, [quickHwaIntent, handleGenerateHwa]);

  const handleArioch = (key: AriochTemporalKey) => {
    setAriochKey(key);
    const seed = key.charCodeAt(0) * 0x1337;
    injectDraftText(waveRef.current, key, seed);
    stepWaveTick(waveRef.current);
  };

  const dh = dualHolonRef.current;
  const dualityPhase01 = Math.max(0.2, Math.min(1, 1 - Math.abs(hud.peakEnvQ16 - hud.coherenceQ16) / (Q16_BAN3 * 1.6)));
  const enabledCapCount = capabilities.filter((c) => c.enabled).length;

  const navItems: ReadonlyArray<{ id: ActiveTab; label: string }> = [
    { id: 'fb0', label: '/dev/fb0' },
    { id: 'workstation', label: 'Workstation' },
    { id: 'wave', label: 'Standing Wave' },
    { id: 'network', label: 'Holon Net' },
    { id: 'be100', label: 'BE-1.0.0' },
    { id: 'fourdos', label: '4dOS' },
    { id: 'capabilities', label: 'Capabilities' },
    { id: 'docs', label: 'Docs' },
    { id: 'architecture', label: 'Architecture' },
  ];

  return (
    <div
      className={`min-h-screen lab-starfield text-slate-200 flex flex-col ${
        activeTab === 'fb0' ? 'lg:h-screen lg:overflow-hidden' : ''
      }`}
    >
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#07090e]/95 backdrop-blur-xs">
        <div className="max-w-[1440px] mx-auto px-5 h-14 flex items-center justify-between gap-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('fb0');
            }}
            className="text-base font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            CQNL Workstation
          </a>

          <nav aria-label="Primary workstation views" className="hidden md:flex items-center gap-5">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                    active
                      ? 'text-cyan-300 border-b border-cyan-400'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-xs font-medium border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset State</span>
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile workstation views"
          className="flex md:hidden items-center gap-4 px-5 py-2 border-t border-slate-800/70 overflow-x-auto"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id ? 'text-cyan-300' : 'text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {activeTab === 'fb0' ? (
        <main id="top" className="flex-1 w-full flex flex-col min-w-0 min-h-0 lg:overflow-hidden">
          <Fb0ConsoleLanding
            waveRef={waveRef}
            weightsQ8Ref={weightsQ8Ref}
            clearToken={fb0ClearToken}
            running={running}
            forge={hwaForge}
            ggufStatus={ggufStatus}
            frontalSizeMB={dh.frontal.sizeMB}
            frontalMaxRamMB={dh.frontalMaxRamMB}
            atomHash={hud.atomHash}
            coherenceQ16={hud.coherenceQ16}
            messages={consoleMessages}
            roleMode={consoleRoleMode}
            inputValue={consoleInput}
            onBoundsChange={handleBoundsChange}
            onInputChange={handleConsoleInputChange}
            onSendMessage={handleConsoleSend}
            onSetRoleMode={setConsoleRoleMode}
            onSelectProfile={handleSelectProfile}
            onSelectHwa={(id) => handleHwaIoEvent(id, { type: 'focus' })}
            onMoveHwa={(id, x, y, b) => setHwaForge((prev) => moveHwa(prev, id, x, y, b))}
            onResizeHwa={(id, w, h, b) => setHwaForge((prev) => resizeHwa(prev, id, w, h, b))}
            onToggleMinimizeHwa={(id) => handleHwaIoEvent(id, { type: 'minimize' })}
            onToggleMaximizeHwa={(id, b) => handleHwaIoEvent(id, { type: 'maximize' }, b)}
            onCloseHwa={(id) => handleHwaIoEvent(id, { type: 'close' })}
            onHwaIoEvent={handleHwaIoEvent}
            onCycleFocus={handleCycleHwaFocus}
            onEnsureConsoleHwa={(b) => setHwaForge((prev) => ensureConsoleHwa(prev, b))}
            onSetMode={(m: Fb0CompositorMode) => setHwaForge((prev) => setCompositorMode(prev, m))}
            onTile={(b) => setHwaForge((prev) => tileHwasOnFb0(prev, b))}
            onRecombineTop={handleRecombineTopHwas}
            onClearWave={() => setFb0ClearToken((t) => t + 1)}
            onClearHwas={() =>
              setHwaForge((prev) =>
                prev.hwas.some((h) => h.archetype === 'console_io')
                  ? clearNonConsoleHwas(prev)
                  : clearAllHwas(prev)
              )
            }
            pendingSpecSummary={pendingSpecSummary}
            pendingSpecTurns={pendingSpecTurns.length}
            onClearPendingSpec={() => setPendingSpecTurns([])}
            onOpenDocs={() => setActiveTab('docs')}
            onOpenEncyclopediaHwa={handleOpenEncyclopediaHwa}
            onEnsureBeEntityHwa={(b) => setHwaForge((prev) => ensureBeEntityHwa(prev, b))}
            nonCriticalGraphics={nonCriticalGraphics}
            onToggleNonCriticalGraphics={() => setNonCriticalGraphics((v) => !v)}
            speechRef={speechOverlayRef}
            speechMuted={speechMuted}
            onToggleSpeechMuted={() => toggleSpeechMuted()}
            onSpeakSample={() =>
              speakWithEbbe(
                'Hello! I am Be, running on native ebbe voice organs. Even if your speakers are muted, my face and caption bubble stay in sync.',
                'diplomat'
              )
            }
            liveCaption={liveCaption}
          />
        </main>
      ) : (
      <main id="top" className="flex-1 max-w-[1440px] w-full mx-auto px-5 py-5 space-y-5">
        {activeTab === 'workstation' && (
          <>
            {/* Workspace Control Toolbar */}
            <section
              aria-label="Simulation controls"
              className="bg-[#0d111a] border border-slate-800 rounded-md p-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {running ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pause Tick</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Resume Tick</span>
                    </>
                  )}
                </button>

                <label htmlFor="planet-select" className="sr-only">
                  Planet gravity context
                </label>
                <select
                  id="planet-select"
                  value={planetId}
                  onChange={(e) => setPlanetId(e.target.value as EbbePlanetId)}
                  className="bg-[#070a12] border border-slate-700 rounded-sm px-2.5 py-1.5 text-xs font-mono text-slate-200"
                >
                  {PLANET_SPECS.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.label} ({pl.note})
                    </option>
                  ))}
                </select>

                <label htmlFor="mode-select" className="sr-only">
                  Visualizer mode
                </label>
                <select
                  id="mode-select"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as CqnlModeId)}
                  className="bg-[#070a12] border border-slate-700 rounded-sm px-2.5 py-1.5 text-xs font-mono text-slate-200"
                >
                  {CQNL_MODES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <label htmlFor="archetype-select" className="sr-only">
                  Personality archetype
                </label>
                <select
                  id="archetype-select"
                  value={archetypeId}
                  onChange={(e) => setArchetypeId(e.target.value as PersonalityArchetypeId)}
                  className="bg-[#070a12] border border-slate-700 rounded-sm px-2.5 py-1.5 text-xs font-mono text-slate-200"
                >
                  {ARCHETYPES.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setTesseract((t) => !t)}
                  aria-pressed={tesseract}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tesseract
                      ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                      : 'bg-[#070a12] border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>4D Tesseract</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Arioch temporal coordinates">
                {ARIOCH_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleArioch(k)}
                    aria-pressed={ariochKey === k}
                    className={`px-2 py-1 text-[11px] font-mono rounded-sm border transition-colors cursor-pointer ${
                      ariochKey === k
                        ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                        : 'bg-[#070a12] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            </section>

            {/* Dual-Holon Memory Ribbon */}
            <section
              aria-label="Dual-Holon memory banks"
              className="bg-[#0d111a] border border-slate-800 rounded-md px-4 py-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 text-xs font-mono tabular-nums">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <div>
                    <span className="text-slate-400">Frontal RW · </span>
                    <span className="text-cyan-300 font-semibold">{dh.frontal.sizeMB} MB</span>
                    <span className="text-slate-500"> / {dh.frontalMaxRamMB === 0 ? '∞ NVMe' : `${dh.frontalMaxRamMB} MB`}</span>
                    <span className="text-slate-600 mx-1.5">·</span>
                    <span className="text-slate-400">{formatHex32(dh.frontal.lastHash)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Infinity {dh.infinity.mapping} · </span>
                    <span className="text-emerald-400 font-semibold">{dh.infinity.sizeMB} MB</span>
                    <span className="text-slate-600 mx-1.5">·</span>
                    <span className="text-slate-400">{formatHex32(dh.infinity.lastHash)}</span>
                  </div>
                </div>
                <div className="text-slate-400">
                  STORM <span className="text-amber-300">{dh.stormPhase}</span> · passes {dh.stormPasses} · anneals {dh.annealCount}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-2.5">
                <p className="text-[11px] font-mono text-slate-400 truncate max-w-full lg:max-w-xl min-w-0" title={dh.lastOpNote}>
                  {dh.lastOpNote}
                </p>

                <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
                  <label htmlFor="ram-quota-select" className="sr-only">
                    FrontalMaxRamMB limit
                  </label>
                  <select
                    id="ram-quota-select"
                    value={dh.frontalMaxRamMB}
                    onChange={(e) => {
                      dh.frontalMaxRamMB = Number(e.target.value);
                      bump();
                    }}
                    className="bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1 text-[11px] font-mono text-slate-300"
                  >
                    <option value={2048}>Max 2048 MB</option>
                    <option value={512}>Max 512 MB</option>
                    <option value={0}>0 (Unlimited NVMe)</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      dh.freezeInfinityWeights = !dh.freezeInfinityWeights;
                      dh.infinity.mapping = dh.freezeInfinityWeights ? 'RO' : 'RW';
                      dh.lastOpNote = `FreezeInfinityWeights=${dh.freezeInfinityWeights ? 1 : 0} (Infinity mapped ${dh.infinity.mapping}).`;
                      bump();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs border border-slate-700 bg-[#070a12] text-slate-200 hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    {dh.freezeInfinityWeights ? (
                      <Lock className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Unlock className="w-3 h-3 text-amber-400" aria-hidden="true" />
                    )}
                    <span>{dh.freezeInfinityWeights ? 'Infinity Frozen' : 'Infinity Thawed'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      appendFrontalShard(dh, 128);
                      bump();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-cyan-400" aria-hidden="true" />
                    <span>Append GGUF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      stepStormRedux(dh);
                      bump();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    <Zap className="w-3 h-3 text-amber-400" aria-hidden="true" />
                    <span>STORM Step</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      runFullStormPass(dh);
                      bump();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs border border-cyan-700/70 bg-cyan-950/50 text-cyan-200 hover:bg-cyan-900/50 whitespace-nowrap cursor-pointer"
                  >
                    <span>Run STORM</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      annealCalcifyFrontalToInfinity(dh, 64);
                      bump();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm text-xs border border-amber-700/70 bg-amber-950/40 text-amber-200 hover:bg-amber-900/40 whitespace-nowrap cursor-pointer"
                  >
                    <Flame className="w-3 h-3 text-amber-400" aria-hidden="true" />
                    <span>Anneal → Infinity</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      resetFrontalHolon(dh);
                      bump();
                    }}
                    className="px-2.5 py-1 rounded-sm text-xs border border-slate-700 bg-[#070a12] text-slate-400 hover:text-slate-200 whitespace-nowrap cursor-pointer"
                  >
                    Reset Frontal
                  </button>
                </div>
              </div>
            </section>

            {/* Primary Asymmetric Split Console */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8 space-y-5">
                <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-100">
                        {CQNL_MODES.find((m) => m.id === mode)?.label}
                      </h2>
                      <p className="text-xs text-slate-400">
                        {CQNL_MODES.find((m) => m.id === mode)?.description} · Frontal Q8 weight-field underlay
                      </p>
                    </div>
                    <div className="text-xs font-mono text-slate-400 tabular-nums">
                      tick {hud.tickN} · {enabledCapCount}/{capabilities.length} organs
                    </div>
                  </div>
                  <VizCanvas
                    mode={mode}
                    planetId={planetId}
                    tesseract={tesseract}
                    running={running}
                    congruenceQ16={hud.congruenceQ16}
                    archetypeCode={activeArchetype.code}
                    weightsQ8Ref={weightsQ8Ref}
                  />
                </section>

                <StandingWavePanel
                  waveRef={waveRef}
                  draft={draft}
                  onDraftChange={handleDraftChange}
                  onSend={handleSend}
                  onSpeak={triggerFormantPulse}
                  history={history}
                  peakEnvQ16={hud.peakEnvQ16}
                  coherenceQ16={hud.coherenceQ16}
                  atomHash={hud.atomHash}
                  phaseLocked={hud.phaseLocked}
                />
              </div>

              <aside className="lg:col-span-4 space-y-5">
                <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <h2 className="text-sm font-semibold text-slate-100">Triad Replicant Face</h2>
                    <button
                      type="button"
                      onClick={() => setFaceWireframe((w) => !w)}
                      aria-pressed={faceWireframe}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-cyan-300 cursor-pointer"
                    >
                      <Grid className="w-3 h-3" aria-hidden="true" />
                      <span>Grid</span>
                    </button>
                  </div>
                  <TriadFaceCanvas
                    lipOpen01={lipOpen01}
                    dualityPhase01={dualityPhase01}
                    running={running}
                    wireframe={faceWireframe}
                  />
                </section>

                <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-2.5">
                  <h2 className="text-sm font-semibold text-slate-100">Quire &amp; BAN3 Registers</h2>
                  <dl className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs font-mono tabular-nums">
                    <dt className="text-slate-400">BAN3 Limit</dt>
                    <dd className="text-right text-cyan-300">±0x{Q16_BAN3.toString(16).toUpperCase()}</dd>
                    <dt className="text-slate-400">BAN3 Witness</dt>
                    <dd className="text-right text-slate-200">{formatHex32(BAN3_WITNESS)}</dd>
                    <dt className="text-slate-400">Quire Hash</dt>
                    <dd className="text-right text-emerald-400">0x{formatHex8(quire.stateHash)}</dd>
                    <dt className="text-slate-400">Congruence C(t)</dt>
                    <dd className="text-right text-slate-200">{formatHex32(hud.congruenceQ16)}</dd>
                    <dt className="text-slate-400">Quanta Anchor</dt>
                    <dd className="text-right text-slate-200">{formatHex32(hud.quantaAnchor)}</dd>
                    <dt className="text-slate-400">Arioch Frame</dt>
                    <dd className="text-right text-amber-300">{ariochKey}</dd>
                  </dl>
                </section>

                <section className="bg-[#0d111a] border border-slate-800 rounded-md p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-100">/dev/fb0 Scratchpad</h2>
                      <p className="text-[11px] font-mono text-slate-400">
                        384×384 · {hwaForge.hwas.length} HWA{hwaForge.hwas.length === 1 ? '' : 's'} mounted
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFb0ClearToken((t) => t + 1)}
                      aria-label="Clear /dev/fb0 scratchpad"
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded-sm border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 cursor-pointer"
                    >
                      <Eraser className="w-3 h-3" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  </div>
                  <div className="flex justify-center">
                    <Fb0Canvas
                      waveRef={waveRef}
                      weightsQ8Ref={weightsQ8Ref}
                      clearToken={fb0ClearToken}
                      running={running}
                      compact
                      fitToCanvas
                      hwas={hwaForge.hwas}
                      activeHwaId={hwaForge.activeHwaId}
                      compositorMode={hwaForge.compositorMode}
                      nonCriticalGraphics={nonCriticalGraphics}
                      speechRef={speechOverlayRef}
                      speechMuted={speechMuted}
                      onSelectHwa={(id) => handleHwaIoEvent(id, { type: 'focus' })}
                      onMoveHwa={(id, x, y) => setHwaForge((prev) => moveHwa(prev, id, x, y))}
                      onHwaIoEvent={handleHwaIoEvent}
                      onCycleFocus={handleCycleHwaFocus}
                    />
                  </div>
                  <form onSubmit={handleQuickHwaSubmit} className="flex items-center gap-1.5">
                    <label htmlFor="quick-hwa-input" className="sr-only">
                      Quick generate HWA on /dev/fb0
                    </label>
                    <input
                      id="quick-hwa-input"
                      type="text"
                      value={quickHwaIntent}
                      onChange={(e) => setQuickHwaIntent(e.target.value)}
                      placeholder="Spawn HWA (paint, mario, grid)…"
                      className="flex-1 min-w-0 bg-[#070a12] border border-slate-700 rounded-sm px-2 py-1.5 text-[11px] font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm text-[11px] font-medium bg-cyan-500 text-slate-950 hover:bg-cyan-400 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>HWA</span>
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => setActiveTab('wave')}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-sm text-[11px] font-mono border border-slate-800 bg-[#070a12] text-cyan-300 hover:border-cyan-500/60 cursor-pointer"
                  >
                    <span>Open HWA /dev/fb0 Forge</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </section>
              </aside>
            </div>
          </>
        )}

        {activeTab === 'wave' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7">
                <StandingWavePanel
                  waveRef={waveRef}
                  draft={draft}
                  onDraftChange={handleDraftChange}
                  onSend={handleSend}
                  onSpeak={triggerFormantPulse}
                  history={history}
                  peakEnvQ16={hud.peakEnvQ16}
                  coherenceQ16={hud.coherenceQ16}
                  atomHash={hud.atomHash}
                  phaseLocked={hud.phaseLocked}
                  expanded
                />
              </div>
              <div className="lg:col-span-5 bg-[#0d111a] border border-slate-800 rounded-md p-5 flex flex-col items-center gap-3">
                <div className="w-full flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-100">/dev/fb0 Multimodal Accumulator</h2>
                    <p className="text-xs font-mono text-slate-400">
                      ebbe_fb 0x9E3C · {hwaForge.hwas.length} active HWA{hwaForge.hwas.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFb0ClearToken((t) => t + 1)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs border border-slate-700 bg-[#070a12] text-slate-300 hover:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear Wave</span>
                  </button>
                </div>
                <Fb0Canvas
                  waveRef={waveRef}
                  weightsQ8Ref={weightsQ8Ref}
                  clearToken={fb0ClearToken}
                  running={running}
                  fitToCanvas
                  hwas={hwaForge.hwas}
                  activeHwaId={hwaForge.activeHwaId}
                  compositorMode={hwaForge.compositorMode}
                  nonCriticalGraphics={nonCriticalGraphics}
                  speechRef={speechOverlayRef}
                  speechMuted={speechMuted}
                  onSelectHwa={(id) => handleHwaIoEvent(id, { type: 'focus' })}
                  onMoveHwa={(id, x, y) => setHwaForge((prev) => moveHwa(prev, id, x, y))}
                  onHwaIoEvent={handleHwaIoEvent}
                  onCycleFocus={handleCycleHwaFocus}
                />
                <p className="text-[11px] font-mono text-slate-500 text-center">
                  Click/type/scroll inside HWAs · Drag title bar to move · Drag corner to resize · Tab cycles focus
                </p>
              </div>
            </div>

            <Fb0HwaForgePanel
              forge={hwaForge}
              onGenerate={handleGenerateHwa}
              onFocus={(id) => handleHwaIoEvent(id, { type: 'focus' })}
              onToggleVisible={(id) => setHwaForge((prev) => toggleHwaVisibility(prev, id))}
              onToggleMinimize={(id) => handleHwaIoEvent(id, { type: 'minimize' })}
              onToggleMaximize={(id) => handleHwaIoEvent(id, { type: 'maximize' })}
              onRemove={(id) => handleHwaIoEvent(id, { type: 'close' })}
              onTile={() => setHwaForge((prev) => tileHwasOnFb0(prev))}
              onRecombineTop={handleRecombineTopHwas}
              onClearAll={() => setHwaForge((prev) => clearAllHwas(prev))}
              onSetMode={(m: Fb0CompositorMode) => setHwaForge((prev) => setCompositorMode(prev, m))}
              onHwaIoEvent={handleHwaIoEvent}
              onCommitForge={setHwaForge}
            />
          </div>
        )}

        {activeTab === 'network' && (
          <HolonNetworkView bus={netBusRef.current} onUpdate={bump} />
        )}

        {activeTab === 'be100' && <Be100View />}

        {activeTab === 'fourdos' && <FourDosQtView />}

        {activeTab === 'capabilities' && (
          <CapabilitiesView
            capabilities={capabilities}
            onToggleOne={(id) =>
              setCapabilities((prev) =>
                prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c))
              )
            }
            onToggleDomain={(d: CapabilityDomain, enabled: boolean) =>
              setCapabilities((prev) => setDomainEnabled(prev, d, enabled))
            }
            onToggleAll={(enabled: boolean) =>
              setCapabilities((prev) => setAllCapabilitiesEnabled(prev, enabled))
            }
          />
        )}

        {activeTab === 'docs' && (
          <DocumentationView
            onNavigateTab={(t) => setActiveTab(t)}
            onOpenEncyclopediaOnFb0={() => handleOpenEncyclopediaHwa()}
            encyclopediaHwa={hwaForge.hwas.find((h) => h.archetype === 'encyclopedia') ?? null}
            onHwaIoEvent={handleHwaIoEvent}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureView />}
      </main>
      )}

      {activeTab !== 'fb0' && (
        <footer className="border-t border-slate-800/80 bg-[#07090e] py-4 px-5 mt-6">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 font-mono">
            <span>
              CQNL / EBBE Dual-Holon Workstation · Client-side Q16.16 simulation · Zero AI runtime
            </span>
            <span>
              self_certified = 0 · H = 0 · Not kernel/NVMe or Lean proof output
            </span>
          </div>
        </footer>
      )}
    </div>
  );
}
