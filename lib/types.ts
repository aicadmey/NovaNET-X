export type SliderKey =
  | "energy"
  | "ejectaMass"
  | "density"
  | "shockVelocity"
  | "radius"
  | "temperature"
  | "magneticField"
  | "dust"
  | "turbulence"
  | "cooling"
  | "timeScale";

export interface SliderSpec {
  key: SliderKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  default: number;
  tooltip: string;
  scale?: (v: number) => string;
}

export type SliderValues = Record<SliderKey, number>;

export type EnvironmentKey =
  | "lowDensity"
  | "molecularCloud"
  | "magnetized"
  | "dustRich"
  | "turbulent"
  | "highCooling";

export type MorphologyKey =
  | "shell"
  | "bilateral"
  | "filled"
  | "composite"
  | "irregular";

export interface SimulationState {
  running: boolean;
  paused: boolean;
  speed: number;
  ageYears: number;
  durationYears: number;
}

export interface PredictionSnapshot {
  stage: string;
  stageIndex: number;
  ageYears: number;
  radiusPc: number;
  velocity: number;
  brightness: number;
  temperatureK: number;
  fadeRisk: number;
  collapseScore: number;
  morphology: string;
  finalState: string;
  remainingLifetime: number;
}
