"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
} from "react-resizable-panels";
import SupernovaVisualizer, {
  type SupernovaVisualizerHandle,
} from "./SupernovaVisualizer";
import SliderControlPanel from "./SliderControlPanel";
import PredictionPanel from "./PredictionPanel";
import ConditionSelector from "./ConditionSelector";
import SimulationControls from "./SimulationControls";
import EvolutionTimeline from "./EvolutionTimeline";
import ScientificGraphs from "./ScientificGraphs";
import ResultReport from "./ResultReport";
import RemnantPresets from "./RemnantPresets";
import WavelengthToggle from "./WavelengthToggle";
import AnnotationLayer from "./AnnotationLayer";
import RecorderPanel from "./RecorderPanel";
import NarratorPanel from "./NarratorPanel";
import ChallengePanel, { useCompletedChallenges } from "./ChallengePanel";
import AboutModal from "./AboutModal";
import TabPanel from "./TabPanel";
import { useSoundEngine } from "../hooks/useSoundEngine";
import { useUrlState, copyShareLink } from "../hooks/useUrlState";
import { useBreakpoint } from "../hooks/useBreakpoint";
import { useCompositeCanvas } from "../hooks/useCompositeCanvas";
import {
  DEFAULT_SLIDERS,
  applyEnvironmentPresets,
  brightnessAt,
  predict,
} from "@/lib/physics";
import {
  CHALLENGES,
  applyPreset,
  type ChallengeKey,
  type RemnantPreset,
  type Wavelength,
} from "@/lib/presets";
import type {
  EnvironmentKey,
  MorphologyKey,
  PredictionSnapshot,
  SliderKey,
  SliderValues,
} from "@/lib/types";

type MobileFragment = "model" | "tune" | "output" | "explore";

export default function SimulatorDashboard() {
  const bp = useBreakpoint();
  const [values, setValues] = useState<SliderValues>(DEFAULT_SLIDERS);
  const [environment, setEnvironment] = useState<EnvironmentKey | null>(null);
  const [morphology, setMorphology] = useState<MorphologyKey | null>(null);
  const [duration, setDuration] = useState<number>(50_000);
  const [ageYears, setAgeYears] = useState<number>(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [scientific, setScientific] = useState(false);
  const [cinematic, setCinematic] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [snapshotMsg, setSnapshotMsg] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [wavelength, setWavelength] = useState<Wavelength>("optical");
  // Independent wavelength for Compare-mode B side so you can A/B-test
  // different observation bands against the same physics.
  const [wavelengthB, setWavelengthB] = useState<Wavelength>("xray");
  const [annotationsOn, setAnnotationsOn] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [narratorOn, setNarratorOn] = useState(true);
  const [compareMode, setCompareMode] = useState(false);
  // B starts identical to A — the user tunes it via the "B Params" tab so the
  // initial frame doesn't ambush them with a different colour palette.
  const [compareValues, setCompareValues] = useState<SliderValues>(
    () => ({ ...DEFAULT_SLIDERS })
  );
  const [hoveredSlider, setHoveredSlider] = useState<SliderKey | null>(null);
  const [selectedChallenge, setSelectedChallenge] =
    useState<ChallengeKey | null>(null);
  const [peakBrightness, setPeakBrightness] = useState(0);
  const [mobileFragment, setMobileFragment] = useState<MobileFragment>("model");

  const rafRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);
  const effectiveValuesRef = useRef<SliderValues>(DEFAULT_SLIDERS);
  const visualizerRef = useRef<SupernovaVisualizerHandle | null>(null);
  const visualizerBRef = useRef<SupernovaVisualizerHandle | null>(null);

  const effectiveValues = useMemo(
    () => applyEnvironmentPresets(values, environment),
    [values, environment]
  );
  effectiveValuesRef.current = effectiveValues;

  // Safety cap only — sim is intended to terminate via brightness fading below
  // FADE_THRESHOLD. The cap is a huge fallback that should rarely be hit.
  const MAX_AGE_YEARS = 5_000_000;
  const FADE_THRESHOLD = 0.005;

  const prediction: PredictionSnapshot = useMemo(
    () => predict(effectiveValues, ageYears, morphology ?? undefined),
    [effectiveValues, ageYears, morphology]
  );

  const urlState = useMemo(
    () => ({ values, environment, morphology }),
    [values, environment, morphology]
  );
  useUrlState((s) => {
    if (s.values) setValues(s.values);
    if (s.environment !== undefined) setEnvironment(s.environment ?? null);
    if (s.morphology !== undefined) setMorphology(s.morphology ?? null);
  });

  useSoundEngine({
    enabled: soundOn,
    brightness: prediction.brightness,
    velocity: prediction.velocity,
    temperatureK: prediction.temperatureK,
    stageIndex: prediction.stageIndex,
    running: running && !paused,
    ageYears,
  });

  const { done: completedChallenges, mark: markChallenge } =
    useCompletedChallenges();

  // Composite canvas — used by RecorderPanel so the WebM captures BOTH
  // visualizers when compare mode is on. When compare is off, this just
  // mirrors the A canvas frame-by-frame.
  const compositeCanvasRef = useCompositeCanvas(
    () => visualizerRef.current?.getCanvas() ?? null,
    () => visualizerBRef.current?.getCanvas() ?? null,
    compareMode
  );
  const getRecorderCanvas = useCallback(
    () => compositeCanvasRef.current ?? visualizerRef.current?.getCanvas() ?? null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  // Apply setHighRes to BOTH visualizers so the captured composite is sharp
  // on both halves during recording.
  const setAllHighRes = useCallback((ratio: number | null) => {
    try {
      visualizerRef.current?.setHighRes(ratio);
    } catch {}
    try {
      visualizerBRef.current?.setHighRes(ratio);
    } catch {}
  }, []);
  const getCombinedHandle = useCallback(
    () =>
      ({
        getCanvas: getRecorderCanvas,
        setHighRes: setAllHighRes,
      }) as SupernovaVisualizerHandle,
    [getRecorderCanvas, setAllHighRes]
  );

  useEffect(() => {
    if (!running || paused) return;
    lastTickRef.current = performance.now();
    const tick = (now: number) => {
      const dt = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;
      const yearsPerSecond = (duration / 8) * values.timeScale;
      setAgeYears((prev) => {
        const next = prev + dt * yearsPerSecond;
        const faded =
          next > Math.max(duration, 2000) &&
          brightnessAt(effectiveValuesRef.current, next) < FADE_THRESHOLD;
        if (next >= MAX_AGE_YEARS || faded) {
          setRunning(false);
          setResultOpen(true);
          return Math.min(next, MAX_AGE_YEARS);
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running, paused, duration, values.timeScale]);

  useEffect(() => {
    if (!running) return;
    setPeakBrightness((p) => Math.max(p, prediction.brightness));
  }, [prediction.brightness, running]);

  useEffect(() => {
    if (resultOpen) {
      const result = {
        ageYears: prediction.ageYears,
        morphology: prediction.morphology,
        brightness: prediction.brightness,
        peakBrightness,
        fadeRisk: prediction.fadeRisk,
        finalTemperatureK: prediction.temperatureK,
        finalRadiusPc: prediction.radiusPc,
        finalVelocity: prediction.velocity,
      };
      for (const c of CHALLENGES) {
        if (!completedChallenges.has(c.key) && c.check(result, effectiveValues)) {
          markChallenge(c.key);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resultOpen]);

  const handleSlider = useCallback((key: SliderKey, value: number) => {
    setValues((v) => ({ ...v, [key]: value }));
    setActivePreset(null);
  }, []);

  const handleStart = () => {
    setAgeYears(0);
    setPeakBrightness(0);
    setResultOpen(false);
    setRunning(true);
    setPaused(false);
  };
  const handlePause = () => {
    if (!running) return;
    setPaused((p) => !p);
  };
  const handleReset = () => {
    setRunning(false);
    setPaused(false);
    setAgeYears(0);
    setPeakBrightness(0);
  };
  const handleFF = () => {
    setAgeYears((a) => Math.min(MAX_AGE_YEARS, a + duration * 0.15));
  };
  const handleFinal = () => {
    let t = Math.max(ageYears, duration);
    while (
      t < MAX_AGE_YEARS &&
      brightnessAt(effectiveValuesRef.current, t) >= FADE_THRESHOLD
    ) {
      t += 1000;
    }
    setAgeYears(t);
    setRunning(false);
    setResultOpen(true);
  };
  const handleExport = () => {
    const payload = {
      timestamp: new Date().toISOString(),
      sliders: effectiveValues,
      environment,
      morphology,
      duration,
      ageYears,
      wavelength,
      prediction,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `novanet-x-snapshot-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setSnapshotMsg("Snapshot exported");
    setTimeout(() => setSnapshotMsg(null), 2200);
  };
  const handleShare = () => {
    copyShareLink(urlState);
    setSnapshotMsg("Share link copied");
    setTimeout(() => setSnapshotMsg(null), 2200);
  };
  const handlePreset = (p: RemnantPreset) => {
    setValues(applyPreset(p));
    setEnvironment(p.environment ?? null);
    setMorphology(p.morphology ?? null);
    setActivePreset(p.key);
    setAgeYears(0);
    setRunning(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement | null;
      const tag = tgt?.tagName?.toLowerCase();
      if (tag === "input" || tag === "select" || tag === "textarea") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key.toLowerCase()) {
        case " ":
          e.preventDefault();
          if (!running) handleStart();
          else handlePause();
          break;
        case "r":
          handleReset();
          break;
        case "f":
          handleFF();
          break;
        case "e":
          handleFinal();
          break;
        case "c":
          setCinematic((c) => !c);
          break;
        case "s":
          setScientific((s) => !s);
          break;
        case "a":
          setAnnotationsOn((a) => !a);
          break;
        case "n":
          setNarratorOn((n) => !n);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, paused, duration, ageYears]);

  // ===== Cinematic mode (separate fullscreen layout) =====
  if (cinematic) {
    return (
      <div className="relative h-[100dvh] w-screen overflow-hidden">
        {compareMode ? (
          <div className="absolute inset-0 grid grid-cols-2 gap-0">
            <div className="relative overflow-hidden">
              <SupernovaVisualizer
                ref={visualizerRef}
                values={effectiveValues}
                ageYears={ageYears}
                cinematic
                wavelength={wavelength}
              />
              <AnnotationLayer visible={annotationsOn} />
              <div className="absolute top-4 left-4 z-10 flex items-center gap-3">
                <span className="font-display text-[10px] uppercase tracking-[0.28em] text-nova-cyan/80">
                  A · current
                </span>
                <WavelengthToggle value={wavelength} onChange={setWavelength} />
              </div>
            </div>
            <div className="relative overflow-hidden border-l border-nova-cyan/30">
              <SupernovaVisualizer
                ref={visualizerBRef}
                values={compareValues}
                ageYears={ageYears}
                cinematic
                wavelength={wavelengthB}
              />
              <div className="absolute top-4 left-4 z-10 flex items-center gap-3">
                <span className="font-display text-[10px] uppercase tracking-[0.28em] text-nova-violet/80">
                  B · compare
                </span>
                <WavelengthToggle value={wavelengthB} onChange={setWavelengthB} />
              </div>
            </div>
          </div>
        ) : (
          <div className="absolute inset-0">
            <SupernovaVisualizer
              ref={visualizerRef}
              values={effectiveValues}
              ageYears={ageYears}
              cinematic
              wavelength={wavelength}
            />
            <AnnotationLayer visible={annotationsOn} />
          </div>
        )}

        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 text-center pointer-events-none">
          <div className="text-[9px] uppercase tracking-[0.3em] text-[rgba(207,226,255,0.5)]">
            Cinematic
          </div>
          <h3 className="font-title text-base md:text-xl text-white tracking-[0.04em] mt-1">
            {prediction.stage}
          </h3>
          <p className="mt-0.5 text-[10px] md:text-xs text-[rgba(207,226,255,0.6)]">
            R = {prediction.radiusPc.toFixed(2)} pc · t = {Math.round(ageYears)} yr
          </p>
        </div>

        <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
          {/* Record IS available in cinematic mode now */}
          <RecorderPanel
            getCanvas={getRecorderCanvas}
            getHandle={getCombinedHandle}
            onStartSim={handleStart}
          />
          <button
            onClick={() => setCinematic(false)}
            className="px-3 py-1 rounded-md text-[10px] uppercase tracking-[0.2em] text-[rgba(207,226,255,0.7)] hover:text-white border border-[rgba(120,180,255,0.2)] hover:border-nova-cyan/40 bg-[rgba(8,14,28,0.4)] transition"
          >
            ✕ Exit
          </button>
        </div>

        {narratorOn && bp !== "mobile" && !compareMode && (
          <div className="absolute top-20 right-4 w-[280px] z-10">
            <NarratorPanel
              stageIndex={prediction.stageIndex}
              enabled={narratorOn}
              running={running && !paused}
            />
          </div>
        )}
        <div className="absolute bottom-4 left-4 right-4 z-10">
          <SimulationControls
            running={running}
            paused={paused}
            duration={duration}
            onStart={handleStart}
            onPause={handlePause}
            onReset={handleReset}
            onFastForward={handleFF}
            onExport={handleExport}
            onFinalState={handleFinal}
            onDuration={setDuration}
          />
        </div>
        <ResultReport
          open={resultOpen}
          prediction={prediction}
          values={effectiveValues}
          onClose={() => setResultOpen(false)}
        />
      </div>
    );
  }

  // ============================================================
  // MOBILE — fragment-based layout with bottom nav
  // ============================================================
  if (bp === "mobile") {
    return (
      <MobileShell
        fragment={mobileFragment}
        onFragmentChange={setMobileFragment}
        onAbout={() => setAboutOpen(true)}
        wavelength={wavelength}
        onWavelength={setWavelength}
      >
        <Toast msg={snapshotMsg} />

        {mobileFragment === "model" && (
          <div className="h-full flex flex-col gap-2 p-2 min-h-0">
            <div className="glass-strong p-1.5 flex-1 relative min-h-[42vh] overflow-hidden">
              <SupernovaVisualizer
                ref={visualizerRef}
                values={effectiveValues}
                ageYears={ageYears}
                wavelength={wavelength}
              />
              <AnnotationLayer visible={annotationsOn} />
              <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
                <motion.span
                  className="chip"
                  animate={{ opacity: running && !paused ? [0.6, 1, 0.6] : 1 }}
                  transition={{ duration: 1.6, repeat: Infinity }}
                >
                  {running && !paused ? "● live" : "○ idle"}
                </motion.span>
                <motion.span
                  key={prediction.stage}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="chip"
                >
                  {prediction.stage}
                </motion.span>
              </div>
            </div>
            <div className="shrink-0">
              <SimulationControls
                running={running}
                paused={paused}
                duration={duration}
                onStart={handleStart}
                onPause={handlePause}
                onReset={handleReset}
                onFastForward={handleFF}
                onExport={handleExport}
                onFinalState={handleFinal}
                onDuration={setDuration}
              />
            </div>
            <div className="shrink-0">
              <EvolutionTimeline
                ageYears={ageYears}
                duration={duration}
                stageIndex={prediction.stageIndex}
              />
            </div>
          </div>
        )}

        {mobileFragment === "tune" && (
          <div className="h-full overflow-y-auto p-2 space-y-2">
            <CompactPanel title="Physical Controls" badge="01" chip="live">
              <SliderControlPanel
                values={values}
                onChange={handleSlider}
                onHover={setHoveredSlider}
                scientific={scientific}
                embedded
              />
            </CompactPanel>
            <CompactPanel title="Conditions & Morphology" badge="04" chip="presets">
              <ConditionSelector
                environment={environment}
                morphology={morphology}
                onEnvironment={setEnvironment}
                onMorphology={setMorphology}
                embedded
              />
            </CompactPanel>
          </div>
        )}

        {mobileFragment === "output" && (
          <div className="h-full overflow-y-auto p-2 space-y-2">
            <CompactPanel title="Prediction" badge="03" chip="neural">
              <PredictionPanel
                prediction={prediction}
                scientific={scientific}
                embedded
              />
            </CompactPanel>
            <CompactPanel title="Scientific Graphs" badge="07" chip="live">
              <div className="p-1">
                <ScientificGraphs
                  values={effectiveValues}
                  duration={duration}
                  ageYears={ageYears}
                  hoveredSlider={hoveredSlider}
                  embedded
                />
              </div>
            </CompactPanel>
            {narratorOn && (
              <NarratorPanel
                stageIndex={prediction.stageIndex}
                enabled={narratorOn}
                running={running && !paused}
              />
            )}
          </div>
        )}

        {mobileFragment === "explore" && (
          <div className="h-full overflow-y-auto p-2 space-y-2">
            <CompactPanel title="Famous Remnants" badge="00">
              <RemnantPresets
                active={activePreset}
                onSelect={handlePreset}
                embedded
              />
            </CompactPanel>
            <CompactPanel title="Quests" badge="12" chip={`${completedChallenges.size}/${CHALLENGES.length}`}>
              <ChallengePanel
                completed={completedChallenges}
                selected={selectedChallenge}
                onSelect={setSelectedChallenge}
                embedded
              />
            </CompactPanel>
            <CompactPanel title="Tools" badge="∆">
              <div className="grid grid-cols-2 gap-2 p-2">
                <MobileToggle
                  label="🔊 Sound"
                  active={soundOn}
                  onClick={() => setSoundOn((s) => !s)}
                />
                <MobileToggle
                  label="✎ Narrator"
                  active={narratorOn}
                  onClick={() => setNarratorOn((n) => !n)}
                />
                <MobileToggle
                  label="⌖ Annotate"
                  active={annotationsOn}
                  onClick={() => setAnnotationsOn((a) => !a)}
                />
                <MobileToggle
                  label="∑ Scientific"
                  active={scientific}
                  onClick={() => setScientific((s) => !s)}
                />
                <MobileToggle
                  label="⇆ Compare"
                  active={compareMode}
                  onClick={() => setCompareMode((c) => !c)}
                />
                <MobileToggle
                  label="◉ Cinematic"
                  active={cinematic}
                  onClick={() => setCinematic(true)}
                />
                <MobileToggle label="↗ Share" onClick={handleShare} />
                <MobileToggle label="⬇ Export JSON" onClick={handleExport} />
                <div className="col-span-2">
                  <RecorderPanel
                    getCanvas={getRecorderCanvas}
                    getHandle={getCombinedHandle}
                    onStartSim={handleStart}
                  />
                </div>
              </div>
            </CompactPanel>
          </div>
        )}

        <ResultReport
          open={resultOpen}
          prediction={prediction}
          values={effectiveValues}
          onClose={() => setResultOpen(false)}
        />
        <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      </MobileShell>
    );
  }

  // ============================================================
  // DESKTOP / TABLET — multi-panel grid (>= 768px)
  // ============================================================
  const isTablet = bp === "tablet";

  return (
    <div className="relative h-[100dvh] w-screen flex flex-col overflow-hidden">
      {/* ===== Header ===== */}
      <header className="shrink-0 h-14 border-b border-[rgba(120,180,255,0.08)] bg-[rgba(6,10,22,0.7)] backdrop-blur-md flex items-center justify-between px-4 gap-4 z-30">
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 text-[rgba(207,226,255,0.6)] hover:text-white transition"
            title="Back to home"
          >
            <span className="text-base leading-none">←</span>
            <span className="font-title tracking-[0.04em] text-base text-white">
              NovaNET<span className="text-nova-cyan">-X</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3 flex-1 justify-center overflow-x-auto px-2 min-w-0">
          <WavelengthToggle value={wavelength} onChange={setWavelength} />
          <div className="hidden md:flex items-center gap-1">
            <HeaderToggle
              label="🔊"
              active={soundOn}
              onClick={() => setSoundOn((s) => !s)}
              title="Sound"
            />
            <HeaderToggle
              label="✎"
              active={narratorOn}
              onClick={() => setNarratorOn((n) => !n)}
              title="Narrator (N)"
            />
            <HeaderToggle
              label="⌖"
              active={annotationsOn}
              onClick={() => setAnnotationsOn((a) => !a)}
              title="Annotate (A)"
            />
            <HeaderToggle
              label="⇆"
              active={compareMode}
              onClick={() => setCompareMode((c) => !c)}
              title="Compare"
            />
            <HeaderToggle
              label="∑"
              active={scientific}
              onClick={() => setScientific((s) => !s)}
              title="Scientific (S)"
            />
            <HeaderToggle
              label="◉"
              active={cinematic}
              onClick={() => setCinematic(true)}
              title="Cinematic (C)"
            />
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <RecorderPanel
            getCanvas={getRecorderCanvas}
            getHandle={getCombinedHandle}
            onStartSim={handleStart}
          />
          <HeaderToggle label="↗" onClick={handleShare} title="Share" />
          <HeaderToggle label="⬇" onClick={handleExport} title="Export" />
          <HeaderToggle
            label="ⓘ"
            onClick={() => setAboutOpen(true)}
            title="About"
          />
        </div>
      </header>

      <Toast msg={snapshotMsg} />

      {/* ===== Resizable panel layout =====
          Drag any divider to reshape sections. Sizes persist via the
          `autoSaveId` so user preferences carry across reloads. */}
      <div className="flex-1 min-h-0 p-2">
        <PanelGroup
          direction="vertical"
          autoSaveId="novanetx-dashboard-v"
          className="h-full"
        >
          {/* TOP REGION — sliders | visualizer | prediction */}
          <Panel defaultSize={isTablet ? 56 : 60} minSize={30}>
            <PanelGroup
              direction="horizontal"
              autoSaveId="novanetx-dashboard-top-h"
              className="h-full"
            >
              <Panel defaultSize={24} minSize={14}>
                <CompactPanel title="Controls">
                  <SliderControlPanel
                    values={values}
                    onChange={handleSlider}
                    onHover={setHoveredSlider}
                    scientific={scientific}
                    embedded
                  />
                </CompactPanel>
              </Panel>
              <ResizeBar direction="horizontal" />
              <Panel defaultSize={52} minSize={28}>
                <div className="h-full flex flex-col gap-2 min-h-0">
                  <div className="glass-strong p-1.5 flex-1 relative min-h-0 min-w-0 overflow-hidden">
                    {compareMode ? (
                      <div className="grid grid-cols-2 gap-1.5 h-full">
                        <div className="relative overflow-hidden rounded-lg">
                          <SupernovaVisualizer
                            ref={visualizerRef}
                            values={effectiveValues}
                            ageYears={ageYears}
                            wavelength={wavelength}
                          />
                          <AnnotationLayer visible={annotationsOn} />
                          <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2 z-10">
                            <span className="text-[9px] font-display uppercase tracking-[0.22em] text-nova-cyan/80">
                              A · current
                            </span>
                            <WavelengthToggle
                              value={wavelength}
                              onChange={setWavelength}
                            />
                          </div>
                        </div>
                        <div className="relative overflow-hidden rounded-lg">
                          <SupernovaVisualizer
                            ref={visualizerBRef}
                            values={compareValues}
                            ageYears={ageYears}
                            wavelength={wavelengthB}
                          />
                          <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2 z-10">
                            <span className="text-[9px] font-display uppercase tracking-[0.22em] text-nova-violet/80">
                              B · compare
                            </span>
                            <WavelengthToggle
                              value={wavelengthB}
                              onChange={setWavelengthB}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <SupernovaVisualizer
                          ref={visualizerRef}
                          values={effectiveValues}
                          ageYears={ageYears}
                          wavelength={wavelength}
                        />
                        <AnnotationLayer visible={annotationsOn} />
                        <div className="absolute top-3 right-3 flex items-center gap-2 z-10 text-[10px] font-display uppercase tracking-[0.22em]">
                          <motion.span
                            className="text-[rgba(207,226,255,0.6)]"
                            animate={{
                              opacity:
                                running && !paused ? [0.5, 1, 0.5] : 0.65,
                            }}
                            transition={{ duration: 1.8, repeat: Infinity }}
                          >
                            {running && !paused ? "live" : "idle"}
                          </motion.span>
                          <span className="w-px h-3 bg-[rgba(120,180,255,0.2)]" />
                          <motion.span
                            key={prediction.stage}
                            initial={{ opacity: 0, y: 2 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-nova-cyan"
                          >
                            {prediction.stage}
                          </motion.span>
                        </div>
                      </>
                    )}
                  </div>
                  <SimulationControls
                    running={running}
                    paused={paused}
                    duration={duration}
                    onStart={handleStart}
                    onPause={handlePause}
                    onReset={handleReset}
                    onFastForward={handleFF}
                    onExport={handleExport}
                    onFinalState={handleFinal}
                    onDuration={setDuration}
                  />
                </div>
              </Panel>
              <ResizeBar direction="horizontal" />
              <Panel defaultSize={24} minSize={14}>
                <CompactPanel title="Prediction">
                  <PredictionPanel
                    prediction={prediction}
                    scientific={scientific}
                    embedded
                  />
                </CompactPanel>
              </Panel>
            </PanelGroup>
          </Panel>

          <ResizeBar direction="vertical" />

          {/* BOTTOM REGION — left stack (timeline / narrator / graphs) | right tabs */}
          <Panel defaultSize={isTablet ? 44 : 40} minSize={20}>
            <PanelGroup
              direction="horizontal"
              autoSaveId="novanetx-dashboard-bot-h"
              className="h-full"
            >
              <Panel defaultSize={66} minSize={30}>
                <PanelGroup
                  direction="vertical"
                  autoSaveId="novanetx-dashboard-bot-l-v"
                  className="h-full"
                >
                  <Panel defaultSize={45} minSize={20}>
                    <EvolutionTimeline
                      ageYears={ageYears}
                      duration={duration}
                      stageIndex={prediction.stageIndex}
                    />
                  </Panel>
                  <ResizeBar direction="vertical" />
                  <Panel defaultSize={20} minSize={10}>
                    {narratorOn ? (
                      <NarratorPanel
                        stageIndex={prediction.stageIndex}
                        enabled={narratorOn}
                        running={running && !paused}
                      />
                    ) : (
                      <div className="glass p-3 h-full flex items-center justify-center text-[10px] uppercase tracking-[0.25em] text-[rgba(207,226,255,0.4)]">
                        Narrator off · press N
                      </div>
                    )}
                  </Panel>
                  <ResizeBar direction="vertical" />
                  <Panel defaultSize={35} minSize={18}>
                    <CompactPanel title="Graphs">
                      <ScientificGraphs
                        values={effectiveValues}
                        duration={duration}
                        ageYears={ageYears}
                        hoveredSlider={hoveredSlider}
                        embedded
                      />
                    </CompactPanel>
                  </Panel>
                </PanelGroup>
              </Panel>
              <ResizeBar direction="horizontal" />
              <Panel defaultSize={34} minSize={18}>
                <TabPanel
                  tabs={[
                    {
                      key: "presets",
                      label: "Famous",
                      badge: "5",
                      content: (
                        <RemnantPresets
                          active={activePreset}
                          onSelect={handlePreset}
                          embedded
                        />
                      ),
                    },
                    {
                      key: "conditions",
                      label: "Conditions",
                      content: (
                        <ConditionSelector
                          environment={environment}
                          morphology={morphology}
                          onEnvironment={setEnvironment}
                          onMorphology={setMorphology}
                          embedded
                        />
                      ),
                    },
                    {
                      key: "challenges",
                      label: "Quests",
                      badge: `${completedChallenges.size}/${CHALLENGES.length}`,
                      content: (
                        <ChallengePanel
                          completed={completedChallenges}
                          selected={selectedChallenge}
                          onSelect={setSelectedChallenge}
                          embedded
                        />
                      ),
                    },
                    ...(compareMode
                      ? [
                          {
                            key: "compareB",
                            label: "B Params",
                            content: (
                              <div className="-m-3">
                                <SliderControlPanel
                                  values={compareValues}
                                  onChange={(k, v) =>
                                    setCompareValues((vs) => ({
                                      ...vs,
                                      [k]: v,
                                    }))
                                  }
                                  embedded
                                />
                              </div>
                            ),
                          },
                        ]
                      : []),
                  ]}
                />
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>

      <ResultReport
        open={resultOpen}
        prediction={prediction}
        values={effectiveValues}
        onClose={() => setResultOpen(false)}
      />
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}

/**
 * Mobile shell: compact header + scrollable fragment + bottom nav.
 */
function MobileShell({
  children,
  fragment,
  onFragmentChange,
  onAbout,
  wavelength,
  onWavelength,
}: {
  children: React.ReactNode;
  fragment: MobileFragment;
  onFragmentChange: (f: MobileFragment) => void;
  onAbout: () => void;
  wavelength: Wavelength;
  onWavelength: (w: Wavelength) => void;
}) {
  return (
    <div className="relative h-[100dvh] w-screen flex flex-col overflow-hidden">
      <header className="shrink-0 h-12 border-b border-[rgba(120,180,255,0.14)] bg-[rgba(8,14,28,0.7)] backdrop-blur-md flex items-center justify-between px-3 z-30">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-white"
          title="Back to home"
        >
          <span className="text-sm text-[rgba(207,226,255,0.65)]">←</span>
          <span className="font-title tracking-[0.04em] text-base">
            NovaNET<span className="text-nova-cyan">-X</span>
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <WavelengthToggle value={wavelength} onChange={onWavelength} />
          <button
            onClick={onAbout}
            className="px-2 py-1 text-[11px] text-[rgba(207,226,255,0.75)] hover:text-white"
            title="About"
          >
            ⓘ
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 overflow-hidden">{children}</main>

      <nav className="shrink-0 h-14 border-t border-[rgba(120,180,255,0.14)] bg-[rgba(8,14,28,0.7)] backdrop-blur-md grid grid-cols-4 z-30">
        {(
          [
            { key: "model", label: "Model", icon: "🌌" },
            { key: "tune", label: "Tune", icon: "🎛" },
            { key: "output", label: "Output", icon: "📊" },
            { key: "explore", label: "Explore", icon: "✦" },
          ] as { key: MobileFragment; label: string; icon: string }[]
        ).map((tab) => {
          const active = fragment === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => onFragmentChange(tab.key)}
              className="relative flex flex-col items-center justify-center gap-0.5 active:scale-95 transition"
            >
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  className="absolute inset-x-2 top-1 bottom-1 rounded-lg"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(34,231,255,0.2), rgba(155,92,255,0.2))",
                    boxShadow: "0 0 14px rgba(34,231,255,0.3)",
                  }}
                  transition={{ type: "spring", stiffness: 320, damping: 28 }}
                />
              )}
              <span className="relative z-10 text-base leading-none">{tab.icon}</span>
              <span
                className={`relative z-10 font-display text-[9px] uppercase tracking-[0.22em] ${
                  active ? "text-white" : "text-[rgba(207,226,255,0.55)]"
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function Toast({ msg }: { msg: string | null }) {
  return (
    <AnimatePresence>
      {msg && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="fixed top-16 left-1/2 -translate-x-1/2 chip z-40"
        >
          {msg}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function HeaderToggle({
  label,
  active,
  onClick,
  title,
}: {
  label: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`w-8 h-8 grid place-items-center rounded-md text-[12px] transition whitespace-nowrap ${
        active
          ? "text-white bg-nova-cyan/12 ring-1 ring-nova-cyan/40"
          : "text-[rgba(207,226,255,0.55)] hover:text-white hover:bg-white/5"
      }`}
    >
      {label}
    </button>
  );
}

function MobileToggle({
  label,
  active,
  onClick,
}: {
  label: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`p-3 rounded-lg font-display uppercase tracking-[0.18em] text-[10px] text-left transition border ${
        active
          ? "border-nova-cyan text-white bg-nova-cyan/15"
          : "border-[rgba(120,180,255,0.25)] text-[rgba(207,226,255,0.75)] hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}

/**
 * Resize handle styled to match the cosmic aesthetic. A thin gap with a subtle
 * accent line that brightens on hover and during active drag.
 */
function ResizeBar({ direction }: { direction: "horizontal" | "vertical" }) {
  const isH = direction === "horizontal";
  return (
    <PanelResizeHandle
      className={`group relative ${
        isH ? "w-1.5 cursor-col-resize" : "h-1.5 cursor-row-resize"
      } data-[resize-handle-state=drag]:bg-[rgba(34,231,255,0.05)]`}
    >
      <div
        className={`absolute pointer-events-none transition-colors ${
          isH
            ? "inset-y-2 left-1/2 -translate-x-1/2 w-px"
            : "inset-x-2 top-1/2 -translate-y-1/2 h-px"
        } bg-[rgba(120,180,255,0.1)] group-hover:bg-nova-cyan/50 group-data-[resize-handle-state=drag]:bg-nova-cyan group-data-[resize-handle-state=drag]:shadow-[0_0_8px_rgba(34,231,255,0.6)]`}
      />
      {/* Center grip dots — visible on hover */}
      <div
        className={`absolute pointer-events-none opacity-0 group-hover:opacity-70 group-data-[resize-handle-state=drag]:opacity-100 transition-opacity flex ${
          isH
            ? "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex-col gap-0.5"
            : "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex-row gap-0.5"
        }`}
      >
        <div className="w-0.5 h-0.5 rounded-full bg-nova-cyan" />
        <div className="w-0.5 h-0.5 rounded-full bg-nova-cyan" />
        <div className="w-0.5 h-0.5 rounded-full bg-nova-cyan" />
      </div>
    </PanelResizeHandle>
  );
}

/**
 * Compact wrapper for dashboard panels with a quiet header strip + scrollable body.
 * Cleaner styling: lighter title, optional chip, no module badges.
 */
function CompactPanel({
  title,
  chip,
  children,
}: {
  title: string;
  badge?: string; // accepted for backwards-compat but ignored
  chip?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass h-full flex flex-col min-h-0 overflow-hidden">
      <div className="shrink-0 flex items-center justify-between px-4 py-2.5 border-b border-[rgba(120,180,255,0.08)]">
        <h3 className="font-display text-[10px] uppercase tracking-[0.28em] text-[rgba(207,226,255,0.7)] truncate">
          {title}
        </h3>
        {chip && (
          <span className="text-[9px] uppercase tracking-[0.22em] text-[rgba(34,231,255,0.65)] shrink-0">
            {chip}
          </span>
        )}
      </div>
      <div className="flex-1 overflow-auto min-h-0">{children}</div>
    </div>
  );
}
