import type {
  EnvironmentKey,
  MorphologyKey,
  PredictionSnapshot,
  SliderSpec,
  SliderValues,
} from "./types";

export const SLIDERS: SliderSpec[] = [
  {
    key: "energy",
    label: "Explosion Energy",
    unit: "×10⁵¹ erg",
    min: 0.1,
    max: 5,
    step: 0.05,
    default: 1.0,
    tooltip: "Total kinetic energy released by the supernova. Higher = larger, brighter, faster shock.",
  },
  {
    key: "ejectaMass",
    label: "Ejecta Mass",
    unit: "M☉",
    min: 1,
    max: 30,
    step: 0.5,
    default: 5,
    tooltip: "Mass of stellar material ejected. Higher mass = denser remnant, slower late-stage expansion.",
  },
  {
    key: "density",
    label: "Ambient Density",
    unit: "particles/cm³",
    min: 0.001,
    max: 10,
    step: 0.001,
    default: 0.1,
    tooltip: "Density of the interstellar medium. Higher density decelerates the shock faster.",
  },
  {
    key: "shockVelocity",
    label: "Shock Velocity",
    unit: "km/s",
    min: 100,
    max: 20000,
    step: 50,
    default: 5000,
    tooltip: "Initial speed of the outward-moving shock wave.",
  },
  {
    key: "radius",
    label: "Initial Radius",
    unit: "pc",
    min: 0.01,
    max: 5,
    step: 0.01,
    default: 0.3,
    tooltip: "Starting radius of the supernova ejecta shell.",
  },
  {
    key: "temperature",
    label: "Plasma Temperature",
    unit: "×10⁶ K",
    min: 0.5,
    max: 100,
    step: 0.5,
    default: 10,
    tooltip: "Initial plasma temperature. Higher = bluer/whiter glow.",
  },
  {
    key: "magneticField",
    label: "Magnetic Field",
    unit: "µG",
    min: 0,
    max: 100,
    step: 1,
    default: 5,
    tooltip: "Ambient magnetic field strength. High values produce bilateral/asymmetric structure.",
  },
  {
    key: "dust",
    label: "Dust Concentration",
    unit: "%",
    min: 0,
    max: 100,
    step: 1,
    default: 20,
    tooltip: "Dust density along the line of sight. Higher = cloudier, foggier appearance.",
  },
  {
    key: "turbulence",
    label: "Turbulence Level",
    unit: "σ",
    min: 0,
    max: 1,
    step: 0.01,
    default: 0.25,
    tooltip: "Interstellar medium turbulence. Higher produces irregular shell boundaries.",
  },
  {
    key: "cooling",
    label: "Radiation Cooling Rate",
    unit: "Λ-norm",
    min: 0,
    max: 5,
    step: 0.05,
    default: 1,
    tooltip: "Cooling efficiency. Higher accelerates fading and fragmentation.",
  },
  {
    key: "timeScale",
    label: "Simulation Time Scale",
    unit: "×",
    min: 0.25,
    max: 8,
    step: 0.25,
    default: 1,
    tooltip: "Playback speed multiplier for the evolution timeline.",
  },
];

export const DEFAULT_SLIDERS: SliderValues = SLIDERS.reduce((acc, s) => {
  acc[s.key] = s.default;
  return acc;
}, {} as SliderValues);

export const ENVIRONMENTS: { key: EnvironmentKey; name: string; description: string }[] = [
  { key: "lowDensity", name: "Low Density Space", description: "Sparse ISM. Shock expands freely; long visible lifetime." },
  { key: "molecularCloud", name: "Dense Molecular Cloud", description: "Heavy gas; rapid deceleration, strong compression shell." },
  { key: "magnetized", name: "Magnetized Region", description: "Bilateral morphology, polarized synchrotron emission." },
  { key: "dustRich", name: "Dust-Rich Environment", description: "Heavy obscuration; infrared-bright, optically dim." },
  { key: "turbulent", name: "Turbulent ISM", description: "Irregular shells; rapid fragmentation." },
  { key: "highCooling", name: "High Radiation Cooling", description: "Fast radiative phase; quick fade." },
];

export const MORPHOLOGIES: { key: MorphologyKey; name: string; description: string }[] = [
  { key: "shell", name: "Shell Type", description: "Classic limb-brightened shell remnant." },
  { key: "bilateral", name: "Bilateral Type", description: "Two-lobed symmetry from magnetic field alignment." },
  { key: "filled", name: "Filled-Center", description: "Pulsar-driven plerion with bright core." },
  { key: "composite", name: "Composite Type", description: "Shell + central pulsar wind nebula." },
  { key: "irregular", name: "Irregular Type", description: "Asymmetric remnant from turbulent ISM." },
];

export const STAGES = [
  { name: "Free Expansion", color: "#22e7ff" },
  { name: "Sedov-Taylor", color: "#9b5cff" },
  { name: "Radiative Cooling", color: "#ff7a3d" },
  { name: "Fragmentation", color: "#ff3d6e" },
  { name: "Fading / Merging", color: "#6b7eff" },
];

export const TIMELINE_OPTIONS = [1000, 5000, 10000, 50000, 100000];

function stageFor(ageYears: number): number {
  if (ageYears < 300) return 0;
  if (ageYears < 8_000) return 1;
  if (ageYears < 30_000) return 2;
  if (ageYears < 70_000) return 3;
  return 4;
}

/** Sedov-like radius (simplified): R ~ (E/n)^(1/5) * t^(2/5) */
export function radiusAt(values: SliderValues, ageYears: number): number {
  const E = values.energy;
  const n = Math.max(values.density, 0.001);
  const t = Math.max(ageYears, 1);
  const r0 = values.radius;
  const sedov = 0.31 * Math.pow(E / n, 1 / 5) * Math.pow(t / 1000, 2 / 5);
  return r0 + sedov;
}

/** Velocity decays: v(t) = v0 * (t0/t)^(3/5) approximately */
export function velocityAt(values: SliderValues, ageYears: number): number {
  const v0 = values.shockVelocity;
  const t = Math.max(ageYears, 1);
  return v0 * Math.pow(100 / (t + 100), 0.6);
}

export function temperatureAt(values: SliderValues, ageYears: number): number {
  const T0 = values.temperature; // ×10^6 K
  const cool = values.cooling;
  const t = Math.max(ageYears, 1);
  return Math.max(T0 * Math.exp(-cool * t / 80_000) * Math.pow(1000 / (t + 1000), 0.25), 0.001);
}

/** Brightness: 0..1. Peaks shortly after the explosion and decays exponentially
 *  on a cooling/density-dependent timescale. Calibrated so default parameters
 *  fade below ~1% around 300–400 kyr; high cooling fades within ~100 kyr. */
export function brightnessAt(values: SliderValues, ageYears: number): number {
  const E = values.energy;
  const n = Math.max(values.density, 0.001);
  const cool = values.cooling;
  const t = Math.max(ageYears, 1);
  // Peak luminosity scales with explosion energy and (weakly) ambient density.
  const peak = Math.min(1, 0.35 + E * 0.32 + Math.log10(1 + n * 10) * 0.1);
  // e-folding lifetime in years: high cooling and high density shorten it.
  const tau = 80_000 / (cool * 0.85 + 0.15) / (1 + n * 0.08);
  const decay = Math.exp(-t / tau);
  return Math.max(0, Math.min(1, peak * decay));
}

export function fadeRiskAt(values: SliderValues, ageYears: number): number {
  const t = ageYears;
  const cool = values.cooling;
  const v = velocityAt(values, ageYears);
  const f = (t / 100_000) * (0.5 + cool * 0.2) + (1 - Math.min(v / 5000, 1)) * 0.4;
  return Math.max(0, Math.min(1, f));
}

export function inferMorphology(values: SliderValues, morphChoice?: MorphologyKey): string {
  if (morphChoice) {
    const m = MORPHOLOGIES.find((x) => x.key === morphChoice);
    if (m) return m.name;
  }
  if (values.magneticField > 40) return "Bilateral Type";
  if (values.turbulence > 0.6) return "Irregular Type";
  if (values.dust > 60) return "Composite Type";
  if (values.density > 3) return "Filled-Center Type";
  return "Shell Type";
}

export function predict(
  values: SliderValues,
  ageYears: number,
  morph?: MorphologyKey
): PredictionSnapshot {
  const stageIdx = stageFor(ageYears);
  const stage = STAGES[stageIdx].name;
  const radiusPc = radiusAt(values, ageYears);
  const velocity = velocityAt(values, ageYears);
  const brightness = brightnessAt(values, ageYears);
  const temperatureK = temperatureAt(values, ageYears) * 1e6;
  const fadeRisk = fadeRiskAt(values, ageYears);
  const collapseScore = Math.min(1, fadeRisk * 0.7 + (values.cooling / 5) * 0.3);
  const morphology = inferMorphology(values, morph);
  const finalState =
    fadeRisk > 0.8
      ? "Faint diffuse remnant merging with ISM"
      : fadeRisk > 0.5
      ? "Cooling, fragmenting shell"
      : stageIdx >= 3
      ? "Stable cooled shell remnant"
      : "Young, expanding luminous remnant";
  const remainingLifetime = Math.max(0, 120_000 - ageYears) * (1 - values.cooling / 8);
  return {
    stage,
    stageIndex: stageIdx,
    ageYears,
    radiusPc,
    velocity,
    brightness,
    temperatureK,
    fadeRisk,
    collapseScore,
    morphology,
    finalState,
    remainingLifetime,
  };
}

export function applyEnvironmentPresets(
  values: SliderValues,
  env: EnvironmentKey | null
): SliderValues {
  if (!env) return values;
  const v = { ...values };
  switch (env) {
    case "lowDensity":
      v.density = 0.01;
      v.cooling = 0.5;
      break;
    case "molecularCloud":
      v.density = 5;
      v.cooling = 1.5;
      break;
    case "magnetized":
      v.magneticField = 60;
      v.turbulence = 0.2;
      break;
    case "dustRich":
      v.dust = 75;
      v.cooling = 1.2;
      break;
    case "turbulent":
      v.turbulence = 0.8;
      v.magneticField = 20;
      break;
    case "highCooling":
      v.cooling = 3;
      v.temperature = 5;
      break;
  }
  return v;
}

export function formatYears(y: number): string {
  if (y < 1000) return `${Math.round(y)} yr`;
  if (y < 1_000_000) return `${(y / 1000).toFixed(1)}k yr`;
  return `${(y / 1_000_000).toFixed(2)}M yr`;
}

export function formatNumber(n: number, digits = 2): string {
  if (!isFinite(n)) return "—";
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(digits)}M`;
  if (Math.abs(n) >= 1e3) return `${(n / 1e3).toFixed(digits)}k`;
  if (Math.abs(n) < 0.01 && n !== 0) return n.toExponential(2);
  return n.toFixed(digits);
}
