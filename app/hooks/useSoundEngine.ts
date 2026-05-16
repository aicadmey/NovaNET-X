"use client";

import { useEffect, useRef } from "react";

interface SoundParams {
  enabled: boolean;
  brightness: number; // 0..1
  velocity: number; // km/s
  temperatureK: number;
  stageIndex: number;
  running: boolean;
  ageYears: number;
}

/**
 * Cinematic Web Audio score that follows the supernova life cycle.
 *
 * Layers:
 *   - Sub-bass drone:   ever-present low rumble, swells with brightness
 *   - Crystal harmonic: high singing tone, pitch tracks shock velocity
 *   - Filtered noise:   "shockwave" hiss, bright during free expansion
 *   - Fragment crackle: short noisy bursts during radiative/fragmentation
 *
 * Events:
 *   - playExplosion(): triggered on Start/Reset — sub-bass pluck + filtered
 *     noise sweep + bright transient crack. Builds, peaks, dies in ~3.5s.
 */
export function useSoundEngine(params: SoundParams) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const droneRef = useRef<{ osc: OscillatorNode; gain: GainNode } | null>(null);
  const crystalRef = useRef<{ osc: OscillatorNode; gain: GainNode } | null>(null);
  const noiseRef = useRef<{
    src: AudioBufferSourceNode;
    gain: GainNode;
    filter: BiquadFilterNode;
  } | null>(null);
  const prevRunningRef = useRef(false);
  const prevAgeRef = useRef(0);
  const lastCrackleRef = useRef(0);

  // ── Setup / teardown ──────────────────────────────────────────────
  useEffect(() => {
    if (!params.enabled) {
      try {
        droneRef.current?.osc.stop();
        crystalRef.current?.osc.stop();
        noiseRef.current?.src.stop();
      } catch {}
      droneRef.current = null;
      crystalRef.current = null;
      noiseRef.current = null;
      masterGainRef.current = null;
      ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
      return;
    }

    const Ctx =
      typeof window !== "undefined" &&
      ((window as any).AudioContext || (window as any).webkitAudioContext);
    if (!Ctx) return;
    const ctx: AudioContext = new Ctx();
    ctxRef.current = ctx;

    // Master gain — single point to tame total mix volume.
    const master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);
    masterGainRef.current = master;

    // ── Drone ────────────────────────────────
    const drone = ctx.createOscillator();
    drone.type = "sine";
    drone.frequency.value = 55;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0;
    drone.connect(droneGain).connect(master);
    drone.start();
    droneRef.current = { osc: drone, gain: droneGain };

    // ── Crystal ──────────────────────────────
    const crystal = ctx.createOscillator();
    crystal.type = "triangle";
    crystal.frequency.value = 440;
    const crystalGain = ctx.createGain();
    crystalGain.gain.value = 0;
    crystal.connect(crystalGain).connect(master);
    crystal.start();
    crystalRef.current = { osc: crystal, gain: crystalGain };

    // ── Filtered noise wash ──────────────────
    const bufferSize = 2 * ctx.sampleRate;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 600;
    filter.Q.value = 0.8;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noise.connect(filter).connect(noiseGain).connect(master);
    noise.start();
    noiseRef.current = { src: noise, gain: noiseGain, filter };

    return () => {
      try {
        drone.stop();
        crystal.stop();
        noise.stop();
      } catch {}
      ctx.close().catch(() => {});
    };
  }, [params.enabled]);

  // ── Per-frame modulation + event triggers ─────────────────────────
  useEffect(() => {
    if (!params.enabled) return;
    const ctx = ctxRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;
    const T = 0.6; // smoothing time-constant

    const wasRunning = prevRunningRef.current;
    const prevAge = prevAgeRef.current;
    prevRunningRef.current = params.running;
    prevAgeRef.current = params.ageYears;

    // ── Explosion trigger ────────────────────────────────────────
    // Fires whenever the user starts a fresh run (either non-running →
    // running, or the age has jumped backward to ~zero indicating a reset).
    const startedFreshRun =
      params.running && (!wasRunning || (params.ageYears < 80 && prevAge > 200));
    if (startedFreshRun) {
      playExplosion(ctx, masterGainRef.current ?? ctx.destination);
    }

    // ── Continuous layered modulation ────────────────────────────
    const stage = params.stageIndex;
    const age = params.ageYears;
    // Overall energy of the remnant — louder when bright + young
    const energyFactor = Math.max(
      0,
      params.brightness * 0.7 + Math.max(0, 1 - age / 80_000) * 0.3
    );

    // Sub-bass drone — pitch falls slightly with each stage (cooling), gain
    // tracks energy. Stays a bit audible even when paused so the user
    // doesn't get jarring silence.
    if (droneRef.current) {
      droneRef.current.gain.gain.setTargetAtTime(
        Math.min(0.08, energyFactor * 0.09) * (params.running ? 1 : 0.5),
        now,
        T
      );
      const dronePitch = 58 - stage * 4;
      droneRef.current.osc.frequency.setTargetAtTime(dronePitch, now, 0.8);
    }

    // Crystal harmonic — bright during free expansion (high vel),
    // fades into a softer tone as velocity drops.
    if (crystalRef.current) {
      const pitch = 300 + Math.min(params.velocity, 12_000) * 0.06;
      crystalRef.current.osc.frequency.setTargetAtTime(pitch, now, 0.4);
      const freeExpansionBonus = stage === 0 ? 1.4 : stage === 1 ? 0.7 : 0.3;
      crystalRef.current.gain.gain.setTargetAtTime(
        energyFactor * 0.014 * freeExpansionBonus * (params.running ? 1 : 0.3),
        now,
        T
      );
    }

    // Filtered noise wash — represents the shock front hissing through the
    // ISM. Filter brightens with temperature, gain rises with brightness.
    if (noiseRef.current) {
      const tempK = Math.min(params.temperatureK, 5e7);
      noiseRef.current.filter.frequency.setTargetAtTime(
        300 + (tempK / 5e7) * 1800,
        now,
        0.5
      );
      // Fragmentation stage gets extra noise (chaotic breakup)
      const fragBonus = stage === 3 ? 1.6 : stage === 4 ? 0.4 : 1;
      noiseRef.current.gain.gain.setTargetAtTime(
        energyFactor * 0.022 * fragBonus * (params.running ? 1 : 0.4),
        now,
        T
      );
    }

    // ── Stochastic "fragmentation crackle" during stage 3 ─────────
    if (
      params.running &&
      stage === 3 &&
      now - lastCrackleRef.current > 0.35 + Math.random() * 0.9
    ) {
      lastCrackleRef.current = now;
      playCrackle(ctx, masterGainRef.current ?? ctx.destination);
    }
  }, [
    params.enabled,
    params.brightness,
    params.velocity,
    params.temperatureK,
    params.stageIndex,
    params.running,
    params.ageYears,
  ]);
}

// ─────────────────────────────────────────────────────────────────────
// One-shot sound events
// ─────────────────────────────────────────────────────────────────────

/**
 * The opening BOOM — sub-bass pluck + noise sweep + bright transient crack.
 * About 3.5 seconds total, decaying exponentially.
 */
function playExplosion(ctx: AudioContext, dest: AudioNode) {
  const now = ctx.currentTime;

  // 1. Sub-bass pluck (sine sweep 100 → 25 Hz)
  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(110, now);
  sub.frequency.exponentialRampToValueAtTime(28, now + 1.4);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.0001, now);
  subGain.gain.exponentialRampToValueAtTime(0.55, now + 0.03);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 3.2);
  sub.connect(subGain).connect(dest);
  sub.start(now);
  sub.stop(now + 3.3);

  // 2. Low-pass filtered noise burst (the "rumble")
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1);
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.value = 1.4;
  lp.frequency.setValueAtTime(1200, now);
  lp.frequency.exponentialRampToValueAtTime(140, now + 2.6);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.3, now + 0.04);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 3.4);
  noise.connect(lp).connect(noiseGain).connect(dest);
  noise.start(now);
  noise.stop(now + 3.5);

  // 3. Bright transient crack (the initial impact)
  const crack = ctx.createOscillator();
  crack.type = "sawtooth";
  crack.frequency.setValueAtTime(2400, now);
  crack.frequency.exponentialRampToValueAtTime(140, now + 0.22);
  const crackGain = ctx.createGain();
  crackGain.gain.setValueAtTime(0.0001, now);
  crackGain.gain.exponentialRampToValueAtTime(0.08, now + 0.005);
  crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  crack.connect(crackGain).connect(dest);
  crack.start(now);
  crack.stop(now + 0.5);
}

/**
 * Short "crackle" used during fragmentation. Quick band-passed noise pop.
 */
function playCrackle(ctx: AudioContext, dest: AudioNode) {
  const now = ctx.currentTime;
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1200 + Math.random() * 1800;
  bp.Q.value = 4;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  src.connect(bp).connect(g).connect(dest);
  src.start(now);
  src.stop(now + 0.3);
}
