import type {
  EnvironmentKey,
  MorphologyKey,
  SliderValues,
} from "./types";
import { DEFAULT_SLIDERS } from "./physics";

// ============================================================================
// Famous supernova remnant presets (calibrated approximate parameters).
// ============================================================================

export interface RemnantPreset {
  key: string;
  name: string;
  fullName: string;
  ageYears: number;
  description: string;
  sliders: Partial<SliderValues>;
  environment?: EnvironmentKey;
  morphology?: MorphologyKey;
  accent: string;
}

export const REMNANT_PRESETS: RemnantPreset[] = [
  {
    key: "crab",
    name: "Crab",
    fullName: "Crab Nebula (M1)",
    ageYears: 970,
    description:
      "Young pulsar wind nebula observed in 1054 CE. Filled-center plerion with energetic central pulsar.",
    sliders: {
      energy: 1.0,
      ejectaMass: 4.6,
      density: 1.0,
      shockVelocity: 1500,
      radius: 1.7,
      temperature: 8,
      magneticField: 60,
      dust: 5,
      turbulence: 0.3,
      cooling: 0.8,
    },
    morphology: "filled",
    accent: "#22e7ff",
  },
  {
    key: "casa",
    name: "Cas A",
    fullName: "Cassiopeia A",
    ageYears: 350,
    description:
      "Youngest known galactic SNR. Dominated by bright ejecta knots; bright in X-ray and radio.",
    sliders: {
      energy: 2.0,
      ejectaMass: 15,
      density: 0.5,
      shockVelocity: 5000,
      radius: 2.5,
      temperature: 30,
      magneticField: 30,
      dust: 15,
      turbulence: 0.6,
      cooling: 1.0,
    },
    morphology: "shell",
    accent: "#ff7a3d",
  },
  {
    key: "sn1006",
    name: "SN 1006",
    fullName: "SN 1006",
    ageYears: 1019,
    description:
      "Type Ia thermonuclear SN. Bilateral morphology with prominent synchrotron rims.",
    sliders: {
      energy: 1.4,
      ejectaMass: 1.4,
      density: 0.05,
      shockVelocity: 7000,
      radius: 9,
      temperature: 20,
      magneticField: 30,
      dust: 2,
      turbulence: 0.2,
      cooling: 0.3,
    },
    morphology: "bilateral",
    environment: "lowDensity",
    accent: "#9b5cff",
  },
  {
    key: "tycho",
    name: "Tycho",
    fullName: "Tycho (SN 1572)",
    ageYears: 452,
    description:
      "Type Ia observed by Tycho Brahe in 1572. Classic shell with smooth, well-defined limb.",
    sliders: {
      energy: 1.2,
      ejectaMass: 1.4,
      density: 0.4,
      shockVelocity: 4500,
      radius: 4,
      temperature: 15,
      magneticField: 15,
      dust: 5,
      turbulence: 0.4,
      cooling: 0.9,
    },
    morphology: "shell",
    accent: "#ff3d6e",
  },
  {
    key: "veil",
    name: "Veil",
    fullName: "Veil Nebula (Cygnus Loop)",
    ageYears: 8000,
    description:
      "Mature filamentary remnant in Cygnus. Highly turbulent and wispy structure.",
    sliders: {
      energy: 1.0,
      ejectaMass: 10,
      density: 0.5,
      shockVelocity: 350,
      radius: 21,
      temperature: 1,
      magneticField: 5,
      dust: 20,
      turbulence: 0.85,
      cooling: 1.5,
    },
    morphology: "irregular",
    environment: "turbulent",
    accent: "#79c8ff",
  },
];

export function applyPreset(preset: RemnantPreset): SliderValues {
  return { ...DEFAULT_SLIDERS, ...preset.sliders };
}

// ============================================================================
// Multi-wavelength palettes. Different observation bands emphasize different
// SNR features.
// ============================================================================

export type Wavelength = "optical" | "xray" | "radio" | "infrared";

export interface WavelengthSpec {
  key: Wavelength;
  label: string;
  short: string;
  description: string;
  // Hue shifts for the visualizer (rim, mid filaments, outer, core)
  hueRim: number;
  hueMid: number;
  hueOuter: number;
  hueCore: number;
  // Feature emphasis multipliers
  rimBoost: number;
  filamentBoost: number;
  dustBoost: number;
  knotBoost: number;
  glowTint: string;
}

export const WAVELENGTHS: WavelengthSpec[] = [
  {
    key: "optical",
    label: "Optical",
    short: "OPT",
    description: "Hα + [O III] emission. Cool filaments dominate.",
    hueRim: 195,
    hueMid: 280,
    hueOuter: 340,
    hueCore: 200,
    rimBoost: 1,
    filamentBoost: 1,
    dustBoost: 0.6,
    knotBoost: 1,
    glowTint: "rgba(120,180,255,0.06)",
  },
  {
    key: "xray",
    label: "X-ray",
    short: "X",
    description: "Hot plasma + synchrotron. Bright forward shock.",
    hueRim: 200,
    hueMid: 220,
    hueOuter: 260,
    hueCore: 210,
    rimBoost: 1.8,
    filamentBoost: 0.4,
    dustBoost: 0.05,
    knotBoost: 1.6,
    glowTint: "rgba(80,140,255,0.12)",
  },
  {
    key: "radio",
    label: "Radio",
    short: "R",
    description: "Synchrotron emission from accelerated electrons.",
    hueRim: 320,
    hueMid: 290,
    hueOuter: 270,
    hueCore: 280,
    rimBoost: 1.5,
    filamentBoost: 0.7,
    dustBoost: 0.1,
    knotBoost: 0.8,
    glowTint: "rgba(180,80,220,0.12)",
  },
  {
    key: "infrared",
    label: "Infrared",
    short: "IR",
    description: "Dust thermal emission. Dust lanes glow.",
    hueRim: 28,
    hueMid: 15,
    hueOuter: 355,
    hueCore: 25,
    rimBoost: 0.4,
    filamentBoost: 0.8,
    dustBoost: 2.6,
    knotBoost: 0.6,
    glowTint: "rgba(255,140,80,0.10)",
  },
];

export const WAVELENGTH_MAP: Record<Wavelength, WavelengthSpec> =
  WAVELENGTHS.reduce((acc, w) => {
    acc[w.key] = w;
    return acc;
  }, {} as Record<Wavelength, WavelengthSpec>);

// ============================================================================
// Narrator scripts — per evolution stage.
// ============================================================================

export const NARRATION: Record<number, string[]> = {
  0: [
    "Stellar core collapse complete. Ejecta racing outward at thousands of kilometers per second.",
    "The fireball expands freely into the surrounding interstellar medium.",
    "Forward shock dominates. X-ray and gamma emission peak.",
    "Ejecta knots stream outward — heavy elements forged in the explosion.",
  ],
  1: [
    "The Sedov-Taylor phase has begun. Swept-up mass now exceeds ejecta mass.",
    "Shock velocity is decelerating; thermal energy drives expansion.",
    "Rayleigh-Taylor fingers form at the contact discontinuity.",
    "The remnant is a powerful particle accelerator.",
  ],
  2: [
    "Radiative cooling overtakes adiabatic expansion. The shell brightens optically.",
    "Hα filaments emerge. Magnetic fields amplify in the cooling layer.",
    "The remnant enters its visually most stunning phase.",
  ],
  3: [
    "Cooling instabilities fragment the shell. Arcs and wisps replace the smooth ring.",
    "Magnetic turbulence shapes asymmetric structure.",
    "Energy is no longer enough to maintain a coherent boundary.",
  ],
  4: [
    "The remnant merges with the interstellar medium.",
    "Heavy elements seed future generations of stars.",
    "Cosmic ray production declines as the shock fades.",
    "Stellar death completes — and the cycle continues.",
  ],
};

// ============================================================================
// Discovery quests / challenges.
// ============================================================================

export type ChallengeKey =
  | "survivor"
  | "blueGiant"
  | "bilateral"
  | "earlyFade"
  | "filamentary"
  | "dustyEnvelope"
  | "stellarMaximum"
  | "ancientLight"
  | "typeIa"
  | "massiveEjecta"
  | "frozenEcho"
  | "hyperluminous";

export interface ChallengeResult {
  ageYears: number;
  morphology: string;
  brightness: number;
  peakBrightness: number;
  fadeRisk: number;
  finalTemperatureK: number;
  finalRadiusPc: number;
  finalVelocity: number;
}

export interface Challenge {
  key: ChallengeKey;
  name: string;
  description: string;
  hint: string;
  reward: string;
  check: (r: ChallengeResult, values: SliderValues) => boolean;
}

export const CHALLENGES: Challenge[] = [
  {
    key: "survivor",
    name: "Cosmic Survivor",
    description: "Build a remnant that remains visible past 200,000 years.",
    hint: "Lower cooling rate and density help the shell linger.",
    reward: "+ Endurance Badge",
    check: (r) => r.ageYears >= 200_000 && r.brightness > 0.005,
  },
  {
    key: "blueGiant",
    name: "Blue Giant",
    description: "Reach a peak brightness above 80%.",
    hint: "High explosion energy and moderate density boost luminosity.",
    reward: "+ Luminary Badge",
    check: (r) => r.peakBrightness >= 0.8,
  },
  {
    key: "bilateral",
    name: "Magnetic Symmetry",
    description: "Produce a Bilateral Type remnant.",
    hint: "Strong magnetic field aligns the shell into two lobes.",
    reward: "+ Polar Badge",
    check: (r) => r.morphology.toLowerCase().includes("bilateral"),
  },
  {
    key: "filamentary",
    name: "Filament Weaver",
    description: "Produce an Irregular morphology remnant.",
    hint: "High turbulence shatters the shell into filaments.",
    reward: "+ Veil Badge",
    check: (r) => r.morphology.toLowerCase().includes("irregular"),
  },
  {
    key: "earlyFade",
    name: "Brief Candle",
    description: "Fade the remnant completely before 25,000 years.",
    hint: "Crank cooling rate and density to maximum.",
    reward: "+ Ephemeral Badge",
    check: (r) => r.ageYears <= 25_000 && r.brightness < 0.02,
  },
  {
    key: "dustyEnvelope",
    name: "Dusty Veil",
    description: "Form a Composite remnant with dust > 70%.",
    hint: "Heavy dust + composite morphology criteria.",
    reward: "+ Cocoon Badge",
    check: (r, v) =>
      r.morphology.toLowerCase().includes("composite") && v.dust >= 70,
  },
  // ---- New tier ----
  {
    key: "stellarMaximum",
    name: "Stellar Maximum",
    description: "Run a hypernova-scale explosion (energy ≥ 4 × 10⁵¹ erg).",
    hint: "Push the Explosion Energy slider near max before starting.",
    reward: "+ Hypernova Badge",
    check: (_r, v) => v.energy >= 4,
  },
  {
    key: "ancientLight",
    name: "Ancient Light",
    description: "Keep a remnant visible past 500,000 years.",
    hint: "Very low cooling rate + sparse ambient density stretch the lifetime.",
    reward: "+ Methuselah Badge",
    check: (r) => r.ageYears >= 500_000 && r.brightness > 0.005,
  },
  {
    key: "typeIa",
    name: "Type Ia Signature",
    description:
      "Recreate a thermonuclear SN: ejecta < 2 M☉, density < 0.1, v > 5,000 km/s.",
    hint: "Tycho and SN 1006 are the canonical examples.",
    reward: "+ White-Dwarf Badge",
    check: (_r, v) =>
      v.ejectaMass < 2 && v.density < 0.1 && v.shockVelocity > 5000,
  },
  {
    key: "massiveEjecta",
    name: "Massive Progenitor",
    description: "Run a remnant with ejecta mass above 20 M☉.",
    hint: "Massive stars eject ≫10 M☉ of material when they collapse.",
    reward: "+ Titan Badge",
    check: (_r, v) => v.ejectaMass >= 20,
  },
  {
    key: "frozenEcho",
    name: "Frozen Echo",
    description: "Cool the remnant below 0.5 × 10⁶ K by the end of the run.",
    hint: "Long age + high cooling rate drops the temperature.",
    reward: "+ Cryo Badge",
    check: (r) => r.finalTemperatureK > 0 && r.finalTemperatureK < 0.5e6,
  },
  {
    key: "hyperluminous",
    name: "Hyperluminous",
    description: "Achieve peak brightness above 95%.",
    hint: "High explosion energy + moderate density gives peak luminosity.",
    reward: "+ Beacon Badge",
    check: (r) => r.peakBrightness >= 0.95,
  },
];
