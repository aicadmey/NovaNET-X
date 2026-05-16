"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import type { SliderValues } from "@/lib/types";
import { brightnessAt, radiusAt, temperatureAt, velocityAt } from "@/lib/physics";
import { WAVELENGTH_MAP, type Wavelength } from "@/lib/presets";

interface Props {
  values: SliderValues;
  ageYears: number;
  cinematic?: boolean;
  wavelength?: Wavelength;
  enableOrbit?: boolean;
}

export interface SupernovaVisualizerHandle {
  getCanvas: () => HTMLCanvasElement | null;
  /**
   * Override the canvas backing-store pixel ratio. Useful for recording at
   * higher-than-display resolution. Pass `null` to restore the device DPR.
   */
  setHighRes: (ratio: number | null) => void;
}

// ============================================================================
// 3D primitives
// ============================================================================

interface Filament {
  theta0: number;
  phi0: number;
  theta1: number;
  phi1: number;
  rFrac: number;
  thick: number;
  phase: number;
  freq: number;
  amp: number;
  hueShift: number;
  alpha: number;
  survival: number;
  band: number;
}
interface Knot {
  theta: number;
  phi: number;
  dist: number;
  size: number;
  speed: number;
  hue: number;
  bri: number;
  trail: number; // radial trail length 0..1
}
interface Star {
  x: number;
  y: number;
  z: number;
  size: number;
  bri: number;
  twinkle: number;
  hue: number;
}
interface RTFinger {
  theta: number;
  phi: number;
  length: number;
  width: number;
  phase: number;
  layer: number; // 0=core 1=mid 2=outer
}
interface VolumeParticle {
  theta: number;
  phi: number;
  rFrac: number;     // 0.65..1.08 within shell volume
  drift: number;     // azimuthal drift speed
  driftV: number;    // polar drift speed
  size: number;
  hueShift: number;
  intrinsic: number; // baseline brightness
  noisePhase: number;
}
interface InnerCloud {
  x: number;
  y: number;
  z: number;
  size: number;
  hueShift: number;
  intrinsic: number;
  drift: number;
}

const FILAMENT_COUNT = 180;
const KNOT_COUNT = 48;
const STAR_COUNT = 220;
const RT_COUNT = 28;
const VOLUME_PARTICLES = 650;
const INNER_CLOUDS = 50;

function rand(a: number, b: number) {
  return a + Math.random() * (b - a);
}
function clamp(x: number, lo: number, hi: number) {
  return x < lo ? lo : x > hi ? hi : x;
}

// Uniform spherical sampling: cos(theta) uniform in [-1,1]
function uniformTheta() {
  return Math.acos(rand(-1, 1));
}

function spherePoint(theta: number, phi: number, r: number) {
  const st = Math.sin(theta);
  return {
    x: r * st * Math.cos(phi),
    y: r * Math.cos(theta),
    z: r * st * Math.sin(phi),
  };
}

// ============================================================================
// Cheap 3D value noise — hash + trilinear smoothstep interpolation. Returns
// values in roughly [-0.5, 0.5].
// ============================================================================
function hash3(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function fade(t: number): number {
  return t * t * (3 - 2 * t);
}
function noise3(x: number, y: number, z: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = x - xi;
  const yf = y - yi;
  const zf = z - zi;
  const u = fade(xf);
  const v = fade(yf);
  const w = fade(zf);
  const c000 = hash3(xi, yi, zi);
  const c100 = hash3(xi + 1, yi, zi);
  const c010 = hash3(xi, yi + 1, zi);
  const c110 = hash3(xi + 1, yi + 1, zi);
  const c001 = hash3(xi, yi, zi + 1);
  const c101 = hash3(xi + 1, yi, zi + 1);
  const c011 = hash3(xi, yi + 1, zi + 1);
  const c111 = hash3(xi + 1, yi + 1, zi + 1);
  const x00 = c000 * (1 - u) + c100 * u;
  const x10 = c010 * (1 - u) + c110 * u;
  const x01 = c001 * (1 - u) + c101 * u;
  const x11 = c011 * (1 - u) + c111 * u;
  const y0 = x00 * (1 - v) + x10 * v;
  const y1 = x01 * (1 - v) + x11 * v;
  return (y0 * (1 - w) + y1 * w) - 0.5;
}

// ============================================================================

const SupernovaVisualizer = forwardRef<SupernovaVisualizerHandle, Props>(
  function SupernovaVisualizer(
    { values, ageYears, cinematic, wavelength = "optical", enableOrbit = true },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const bloomCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const filamentsRef = useRef<Filament[]>([]);
    const knotsRef = useRef<Knot[]>([]);
    const starsRef = useRef<Star[]>([]);
    const fingersRef = useRef<RTFinger[]>([]);
    const volumeRef = useRef<VolumeParticle[]>([]);
    const innerCloudsRef = useRef<InnerCloud[]>([]);
    const valuesRef = useRef(values);
    const ageRef = useRef(ageYears);
    const cinematicRef = useRef(cinematic);
    const wlRef = useRef(wavelength);
    const enableOrbitRef = useRef(enableOrbit);
    const rafRef = useRef<number>(0);
    const tRef = useRef(0);
    const lastFrameRef = useRef(0);

    const cameraRef = useRef({
      rotX: 0.22,
      rotY: 0.0,
      distance: 2.05,
      autoRotate: true,
    });
    const draggingRef = useRef(false);
    const lastPtRef = useRef<{ x: number; y: number } | null>(null);
    const pinchDistRef = useRef<number | null>(null);
    const pixelRatioOverrideRef = useRef<number | null>(null);
    const resizeRef = useRef<() => void>(() => {});
    const prevAgeRef = useRef(0);

    valuesRef.current = values;
    ageRef.current = ageYears;
    cinematicRef.current = cinematic;
    wlRef.current = wavelength;
    enableOrbitRef.current = enableOrbit;

    useImperativeHandle(ref, () => ({
      getCanvas: () => canvasRef.current,
      setHighRes: (ratio: number | null) => {
        pixelRatioOverrideRef.current = ratio;
        resizeRef.current();
      },
    }));

    // ====== Seed primitives once ======
    if (!filamentsRef.current.length) {
      // Filaments (great-circle arcs of varying length on multiple shell layers)
      const fils: Filament[] = [];
      for (let i = 0; i < FILAMENT_COUNT; i++) {
        const lengthClass = Math.random();
        const isLong = lengthClass > 0.9;
        const isShort = lengthClass < 0.55;
        const band = Math.random() < 0.55 ? 0 : Math.random() < 0.6 ? 1 : 2;
        const rFrac =
          band === 0
            ? rand(0.95, 1.02)
            : band === 1
            ? rand(0.74, 0.92)
            : rand(0.4, 0.68);
        const theta0 = uniformTheta();
        const phi0 = rand(0, Math.PI * 2);
        const dir = rand(0, Math.PI * 2);
        const spread = isLong ? rand(0.45, 0.95) : isShort ? rand(0.05, 0.2) : rand(0.18, 0.4);
        const sinT0 = Math.max(Math.sin(theta0), 0.18);
        fils.push({
          theta0,
          phi0,
          theta1: clamp(theta0 + Math.cos(dir) * spread, 0.04, Math.PI - 0.04),
          phi1: phi0 + (Math.sin(dir) * spread) / sinT0,
          rFrac,
          thick: band === 0 ? rand(0.55, 1.3) : rand(0.7, 2.2),
          phase: Math.random() * Math.PI * 2,
          freq: rand(2, 9),
          amp: rand(0.008, 0.035),
          hueShift: rand(-30, 40),
          alpha: rand(0.45, 0.95),
          survival: Math.random(),
          band,
        });
      }
      filamentsRef.current = fils;

      // Volumetric particles distributed in shell volume
      const vol: VolumeParticle[] = [];
      for (let i = 0; i < VOLUME_PARTICLES; i++) {
        // Bias toward the outer shell where emission is brightest
        const u = Math.random();
        const rFrac = Math.pow(u, 0.5) * 0.5 + 0.6; // 0.6 .. 1.1 distribution
        vol.push({
          theta: uniformTheta(),
          phi: rand(0, Math.PI * 2),
          rFrac,
          drift: rand(-0.02, 0.02),
          driftV: rand(-0.01, 0.01),
          size: rand(0.35, 1.4),
          hueShift: rand(-30, 30),
          intrinsic: rand(0.25, 1),
          noisePhase: Math.random() * 100,
        });
      }
      volumeRef.current = vol;

      // Inner volumetric clouds (interior to the shell — pulsar wind / hot plasma)
      const inner: InnerCloud[] = [];
      for (let i = 0; i < INNER_CLOUDS; i++) {
        const r = rand(0.05, 0.5);
        const th = uniformTheta();
        const ph = rand(0, Math.PI * 2);
        inner.push({
          x: r * Math.sin(th) * Math.cos(ph),
          y: r * Math.cos(th),
          z: r * Math.sin(th) * Math.sin(ph),
          size: rand(2, 7),
          hueShift: rand(-20, 30),
          intrinsic: rand(0.2, 0.7),
          drift: rand(-0.4, 0.4),
        });
      }
      innerCloudsRef.current = inner;

      // Knots with trails
      const knots: Knot[] = [];
      for (let i = 0; i < KNOT_COUNT; i++) {
        knots.push({
          theta: uniformTheta(),
          phi: rand(0, Math.PI * 2),
          // Start clustered near the core — the supernova ejects them all
          // at t=0 and they fly outward from there.
          dist: Math.random() * 0.18,
          size: rand(1.5, 4.5),
          speed: rand(0.18, 1.0),
          hue: rand(-25, 45),
          bri: rand(0.6, 1.1),
          trail: rand(0.06, 0.22),
        });
      }
      knotsRef.current = knots;

      // RT fingers across multiple layers
      const fingers: RTFinger[] = [];
      for (let i = 0; i < RT_COUNT; i++) {
        fingers.push({
          theta: uniformTheta(),
          phi: rand(0, Math.PI * 2),
          length: rand(0.12, 0.34),
          width: rand(0.04, 0.11),
          phase: Math.random() * Math.PI * 2,
          layer: Math.random() < 0.5 ? 1 : 2,
        });
      }
      fingersRef.current = fingers;

      // Stars in 3D space (large dome around the remnant)
      const stars: Star[] = [];
      for (let i = 0; i < STAR_COUNT; i++) {
        const r = rand(2.4, 7.5);
        const th = uniformTheta();
        const ph = rand(0, Math.PI * 2);
        stars.push({
          x: r * Math.sin(th) * Math.cos(ph),
          y: r * Math.cos(th),
          z: r * Math.sin(th) * Math.sin(ph),
          size: Math.random() < 0.84 ? rand(0.35, 1.0) : rand(1.1, 2.3),
          bri: rand(0.3, 1),
          twinkle: Math.random() * Math.PI * 2,
          hue: Math.random() < 0.85 ? rand(200, 230) : rand(20, 45),
        });
      }
      starsRef.current = stars;
    }

    // ====== Render loop ======
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Offscreen bloom canvas (low-res for performance, then blurred and
      // composited additively).
      const bloomCanvas =
        bloomCanvasRef.current ?? document.createElement("canvas");
      bloomCanvasRef.current = bloomCanvas;
      const bloomCtx = bloomCanvas.getContext("2d");
      if (!bloomCtx) return;

      let w = 0;
      let h = 0;
      let bw = 0;
      let bh = 0;
      const BLOOM_SCALE = 0.45;

      const resize = () => {
        const dpr =
          pixelRatioOverrideRef.current ?? (window.devicePixelRatio || 1);
        const rect = canvas.getBoundingClientRect();
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        w = rect.width;
        h = rect.height;
        bw = Math.max(1, Math.floor(w * BLOOM_SCALE));
        bh = Math.max(1, Math.floor(h * BLOOM_SCALE));
        bloomCanvas.width = bw;
        bloomCanvas.height = bh;
      };
      resizeRef.current = resize;
      resize();
      const obs = new ResizeObserver(resize);
      obs.observe(canvas);

      const render = (ts: number) => {
        const dt = Math.min(0.05, (ts - (lastFrameRef.current || ts)) / 1000);
        lastFrameRef.current = ts;
        tRef.current += dt;
        const t = tRef.current;

        const values = valuesRef.current;
        const ageYears = ageRef.current;
        const cinematic = cinematicRef.current;
        const wl = WAVELENGTH_MAP[wlRef.current] ?? WAVELENGTH_MAP.optical;
        const cam = cameraRef.current;

        if (cam.autoRotate) cam.rotY += dt * 0.05;

        const sY = Math.sin(cam.rotY);
        const cY = Math.cos(cam.rotY);
        const sX = Math.sin(cam.rotX);
        const cX = Math.cos(cam.rotX);

        const cx = w / 2;
        const cy = h / 2;
        const baseR = Math.min(w, h) * 0.36;
        const focal = 1.6;

        function project(x: number, y: number, z: number) {
          const rx = x * cY - z * sY;
          const rz0 = x * sY + z * cY;
          const ry = y * cX - rz0 * sX;
          const rz = y * sX + rz0 * cX;
          const zc = rz + cam.distance;
          if (zc < 0.1) return null;
          const f = focal / zc;
          return {
            sx: cx + rx * f * baseR,
            sy: cy + ry * f * baseR,
            depth: rz,
            scale: f,
          };
        }

        // Physical quantities
        const rPc = radiusAt(values, ageYears);
        const vel = velocityAt(values, ageYears);
        const temp = temperatureAt(values, ageYears);
        const bri = brightnessAt(values, ageYears);

        const normR = Math.min(rPc / 30, 1);
        const physScale = 0.55 + normR * 0.7;

        // Wavelength palette
        const tNorm = Math.min(temp / 30, 1);
        const hueRim = wl.hueRim + tNorm * 12 - 6;
        const hueMid = wl.hueMid + (1 - tNorm) * 8;
        const hueOuter = wl.hueOuter;
        const hueCore = wl.hueCore + (tNorm > 0.5 ? 0 : 10);

        const asym = Math.min(values.magneticField / 100, 1);
        const turb = values.turbulence;
        const dust = values.dust / 100;
        const cool = values.cooling;

        const fragFrac = Math.max(0, Math.min(0.85, (ageYears - 18000) / 80000));
        const rimStrength =
          Math.max(0, Math.min(1, (vel - 1000) / 7000)) *
          (bri * 0.6 + 0.4) *
          wl.rimBoost;
        // RT-finger growth (monotonically increasing) — tips extend outward
        // from age 500yr onward, asymptotically approaching full reach.
        const rtGrowth =
          ageYears < 500 ? 0 : Math.min(1, (ageYears - 500) / 8000);
        // RT-finger visibility — appears once instability sets in, peaks
        // around 6kyr, fades out completely during fragmentation.
        const rtVisibility =
          ageYears < 500
            ? 0
            : ageYears < 1500
            ? (ageYears - 500) / 1000 // fade-in window
            : Math.max(0, 1 - Math.max(0, (ageYears - 20_000) / 8_000)) *
              (1 - fragFrac);
        // Combined factor used for any contribution that involves the fingers.
        const rtStrength = rtVisibility;
        const elongX = 1 + asym * 0.32;
        const elongY = 1 - asym * 0.12;

        // ============================================================
        // PASS 1: main scene
        // ============================================================
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = cinematic ? "rgba(2,3,10,0.15)" : "rgba(2,3,10,0.24)";
        ctx.fillRect(0, 0, w, h);

        // --- Reset bloom canvas ---
        bloomCtx.setTransform(1, 0, 0, 1, 0, 0);
        bloomCtx.globalCompositeOperation = "source-over";
        bloomCtx.fillStyle = "rgba(0,0,0,0)";
        bloomCtx.clearRect(0, 0, bw, bh);
        bloomCtx.globalCompositeOperation = "lighter";
        // Scale bloom drawing so we can use the same projected coords
        bloomCtx.scale(BLOOM_SCALE, BLOOM_SCALE);

        // Helper that draws to BOTH the main and bloom contexts. Pull non-null
        // aliases so TypeScript keeps narrowing inside this nested closure.
        const c = ctx as CanvasRenderingContext2D;
        const b = bloomCtx as CanvasRenderingContext2D;
        function drawBlob(
          x: number,
          y: number,
          radius: number,
          colorInner: string,
          colorMid: string,
          alpha: number,
          bloomFactor: number
        ) {
          c.globalCompositeOperation = "lighter";
          const g = c.createRadialGradient(x, y, 0, x, y, radius);
          g.addColorStop(0, colorInner);
          g.addColorStop(0.4, colorMid);
          g.addColorStop(1, "rgba(0,0,0,0)");
          c.fillStyle = g;
          c.globalAlpha = alpha;
          c.beginPath();
          c.arc(x, y, radius, 0, Math.PI * 2);
          c.fill();
          c.globalAlpha = 1;
          if (bloomFactor > 0) {
            const bg = b.createRadialGradient(x, y, 0, x, y, radius * 1.4);
            bg.addColorStop(0, colorInner);
            bg.addColorStop(0.4, colorMid);
            bg.addColorStop(1, "rgba(0,0,0,0)");
            b.fillStyle = bg;
            b.globalAlpha = alpha * bloomFactor;
            b.beginPath();
            b.arc(x, y, radius * 1.4, 0, Math.PI * 2);
            b.fill();
            b.globalAlpha = 1;
          }
        }

        // ===== 1. Stars (far half) =====
        ctx.globalCompositeOperation = "lighter";
        const starsFar: Array<{
          s: Star;
          p: NonNullable<ReturnType<typeof project>>;
        }> = [];
        const starsNear: typeof starsFar = [];
        for (const s of starsRef.current) {
          const p = project(s.x, s.y, s.z);
          if (!p) continue;
          (p.depth > 0 ? starsFar : starsNear).push({ s, p });
        }
        const drawStar = (s: Star, p: NonNullable<ReturnType<typeof project>>) => {
          const a = s.bri * (0.55 + 0.35 * Math.sin(t * 1.2 + s.twinkle));
          ctx.fillStyle = `hsla(${s.hue}, 60%, 90%, ${a * 0.5})`;
          ctx.beginPath();
          ctx.arc(
            p.sx,
            p.sy,
            Math.max(0.3, s.size * p.scale * 1.4),
            0,
            Math.PI * 2
          );
          ctx.fill();
        };
        for (const { s, p } of starsFar) drawStar(s, p);

        // ===== 2. Outer halo (centered billboard) =====
        const centerProj = project(0, 0, 0);
        if (centerProj) {
          const haloR = physScale * baseR * centerProj.scale * 1.85;
          const halo = ctx.createRadialGradient(
            centerProj.sx,
            centerProj.sy,
            haloR * 0.18,
            centerProj.sx,
            centerProj.sy,
            haloR
          );
          halo.addColorStop(0, `hsla(${hueCore},100%,72%,${0.32 * bri + 0.06})`);
          halo.addColorStop(0.35, `hsla(${hueMid},90%,55%,${0.2 * bri + 0.04})`);
          halo.addColorStop(0.75, `hsla(${hueOuter},80%,45%,${0.1 * bri + 0.03})`);
          halo.addColorStop(1, "hsla(260,80%,15%,0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(centerProj.sx, centerProj.sy, haloR, 0, Math.PI * 2);
          ctx.fill();
          // Also bloom
          bloomCtx.fillStyle = halo;
          bloomCtx.beginPath();
          bloomCtx.arc(centerProj.sx, centerProj.sy, haloR, 0, Math.PI * 2);
          bloomCtx.fill();
        }

        // ===== 3. Project volume particles =====
        // Each particle gets a noise-perturbed radial position and a small drift
        // in (theta, phi). We compute alpha based on perspective scale and a
        // limb-brightening factor proportional to 1 - |rotated z| / r.
        type Proj = NonNullable<ReturnType<typeof project>>;
        type VPRender = {
          p: Proj;
          alpha: number;
          hue: number;
          size: number;
          depth: number;
          rOnSphere: number;
        };
        const vpFar: VPRender[] = [];
        const vpNear: VPRender[] = [];
        const driftSpeed = 0.02 + (vel / 18000) * 0.08;
        for (const vp of volumeRef.current) {
          // Slow azimuthal/polar drift
          vp.phi += vp.drift * dt * driftSpeed;
          vp.theta = clamp(vp.theta + vp.driftV * dt * driftSpeed, 0.05, Math.PI - 0.05);
          // 3D noise perturbation on radial position
          const nx = Math.sin(vp.theta) * Math.cos(vp.phi);
          const ny = Math.cos(vp.theta);
          const nz = Math.sin(vp.theta) * Math.sin(vp.phi);
          const n =
            noise3(nx * 2.7, ny * 2.7, nz * 2.7 + vp.noisePhase + t * 0.05) *
              0.5 +
            noise3(nx * 6, ny * 6, nz * 6 - t * 0.03) * 0.25;
          const rPerturbed = vp.rFrac * (1 + (n * (1 + turb * 1.8) * 0.08));
          const r = physScale * rPerturbed;
          const sp = spherePoint(vp.theta, vp.phi, r);
          sp.x *= elongX;
          sp.y *= elongY;
          const p = project(sp.x, sp.y, sp.z);
          if (!p) continue;
          // Limb brightening factor
          const rz = p.depth;
          const limb = 1 - Math.min(1, Math.abs(rz) / Math.max(r, 0.001));
          const alpha = vp.intrinsic *
            (0.18 + limb * 0.65) *
            (0.5 + bri * 0.6) *
            wl.filamentBoost *
            (1 - fragFrac * 0.3);
          const hue =
            (vp.rFrac > 0.95
              ? hueRim
              : vp.rFrac > 0.8
              ? hueOuter
              : hueMid) + vp.hueShift;
          const size = Math.max(0.4, vp.size * p.scale * 1.6);
          const entry: VPRender = {
            p,
            alpha,
            hue,
            size,
            depth: rz,
            rOnSphere: rPerturbed,
          };
          (rz > 0 ? vpFar : vpNear).push(entry);
        }

        const drawVolumeParticle = (e: VPRender) => {
          if (e.alpha <= 0.01) return;
          ctx.fillStyle = `hsla(${e.hue}, 95%, 70%, ${e.alpha})`;
          ctx.beginPath();
          ctx.arc(e.p.sx, e.p.sy, e.size, 0, Math.PI * 2);
          ctx.fill();
          // Brightest particles contribute to bloom
          if (e.alpha > 0.25) {
            bloomCtx.fillStyle = `hsla(${e.hue}, 95%, 70%, ${e.alpha * 0.4})`;
            bloomCtx.beginPath();
            bloomCtx.arc(e.p.sx, e.p.sy, e.size * 1.8, 0, Math.PI * 2);
            bloomCtx.fill();
          }
        };
        // Far particles first
        ctx.globalCompositeOperation = "lighter";
        for (const e of vpFar) drawVolumeParticle(e);

        // ===== 4. Filaments — split far/near with noise wobble =====
        type FilamentRender = {
          f: Filament;
          midDepth: number;
          path: Array<{ sx: number; sy: number }>;
        };
        const filamentRenders: FilamentRender[] = [];
        for (const f of filamentsRef.current) {
          if (f.survival < fragFrac) continue;
          const points = 22;
          const path: { sx: number; sy: number }[] = [];
          let midDepth = 0;
          for (let i = 0; i <= points; i++) {
            const u = i / points;
            const theta = f.theta0 + (f.theta1 - f.theta0) * u;
            const phi = f.phi0 + (f.phi1 - f.phi0) * u;
            // Noise-based radial wobble
            const nx = Math.sin(theta) * Math.cos(phi);
            const ny = Math.cos(theta);
            const nz = Math.sin(theta) * Math.sin(phi);
            const n =
              noise3(nx * 3 + f.phase, ny * 3, nz * 3 + t * 0.06) * 0.6 +
              Math.sin(u * Math.PI * f.freq + t * 0.15 + f.phase) * f.amp;
            const r =
              f.rFrac * physScale * (1 + n * (1 + turb * 1.8) * 0.08);
            const sp = spherePoint(theta, phi, r);
            sp.x *= elongX;
            sp.y *= elongY;
            const p = project(sp.x, sp.y, sp.z);
            if (!p) continue;
            path.push({ sx: p.sx, sy: p.sy });
            if (i === Math.floor(points / 2)) midDepth = p.depth;
          }
          if (path.length < 2) continue;
          filamentRenders.push({ f, midDepth, path });
        }

        const drawFilament = (fr: FilamentRender) => {
          const { f, midDepth, path } = fr;
          const baseHue =
            f.band === 0 ? hueRim : f.band === 1 ? hueOuter : hueMid;
          const hue = baseHue + f.hueShift + (1 - bri) * 10;
          const depthVis = 0.35 + (1 - clamp(midDepth, -1, 1)) * 0.45;
          const alpha =
            f.alpha *
            (0.35 + 0.65 * bri) *
            (1 - fragFrac * 0.4) *
            depthVis *
            wl.filamentBoost;
          // Stroke once on main
          ctx.beginPath();
          ctx.moveTo(path[0].sx, path[0].sy);
          for (let i = 1; i < path.length; i++)
            ctx.lineTo(path[i].sx, path[i].sy);
          ctx.strokeStyle = `hsla(${hue}, 95%, 68%, ${alpha})`;
          ctx.lineWidth = f.thick;
          ctx.stroke();
          // Brighter filaments contribute to bloom
          if (alpha > 0.35) {
            bloomCtx.beginPath();
            bloomCtx.moveTo(path[0].sx, path[0].sy);
            for (let i = 1; i < path.length; i++)
              bloomCtx.lineTo(path[i].sx, path[i].sy);
            bloomCtx.strokeStyle = `hsla(${hue}, 95%, 70%, ${alpha * 0.45})`;
            bloomCtx.lineWidth = f.thick * 1.6;
            bloomCtx.stroke();
          }
        };
        const farFils = filamentRenders
          .filter((x) => x.midDepth > 0)
          .sort((a, b) => b.midDepth - a.midDepth);
        for (const fr of farFils) drawFilament(fr);

        // ===== 5. RT fingers (back half) =====
        type FingerRender = {
          poly: Array<{ sx: number; sy: number }>;
          tip: { sx: number; sy: number };
          base: { sx: number; sy: number };
          depth: number;
          hueOffset: number;
        };
        const fingerRenders: FingerRender[] = [];
        if (rtStrength > 0.05) {
          for (const fg of fingersRef.current) {
            const wob = Math.sin(t * 0.3 + fg.phase) * 0.02;
            const baseLayer = fg.layer === 1 ? 0.7 : 0.86;
            const baseR3 = baseLayer * physScale;
            // Tip extends outward as the finger ages — never retracts.
            // It's locked to rtGrowth (monotonic) so the visible length
            // only ever increases or holds steady.
            const tipR3 =
              baseR3 + physScale * fg.length * (0.35 + rtGrowth * 1.05);
            const theta = fg.theta + wob;
            const phi = fg.phi;
            const basePt = spherePoint(theta, phi, baseR3);
            const tipPt = spherePoint(theta, phi, tipR3);
            const tangentPt = spherePoint(theta + 0.01, phi, baseR3);
            const dx = tangentPt.x - basePt.x;
            const dy = tangentPt.y - basePt.y;
            const dz = tangentPt.z - basePt.z;
            const w0 = physScale * fg.width * 0.5;
            const norm = Math.hypot(dx, dy, dz) || 1;
            const wx = (dx / norm) * w0;
            const wy = (dy / norm) * w0;
            const wz = (dz / norm) * w0;
            const p1 = project(
              basePt.x * elongX + wx,
              basePt.y * elongY + wy,
              basePt.z + wz
            );
            const p2 = project(
              basePt.x * elongX - wx,
              basePt.y * elongY - wy,
              basePt.z - wz
            );
            const pt = project(tipPt.x * elongX, tipPt.y * elongY, tipPt.z);
            const pb = project(basePt.x * elongX, basePt.y * elongY, basePt.z);
            if (!p1 || !p2 || !pt || !pb) continue;
            fingerRenders.push({
              poly: [p1, p2, pt],
              tip: pt,
              base: pb,
              depth: pb.depth,
              hueOffset: fg.phase * 3,
            });
          }
        }
        const drawFinger = (fr: FingerRender) => {
          const depthVis = 0.35 + (1 - clamp(fr.depth, -1, 1)) * 0.45;
          const grad = ctx.createLinearGradient(
            fr.base.sx,
            fr.base.sy,
            fr.tip.sx,
            fr.tip.sy
          );
          grad.addColorStop(
            0,
            `hsla(${hueOuter + fr.hueOffset}, 95%, 65%, ${0.55 * rtStrength * bri * depthVis})`
          );
          grad.addColorStop(
            0.65,
            `hsla(${hueMid}, 85%, 60%, ${0.28 * rtStrength * bri * depthVis})`
          );
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(fr.poly[0].sx, fr.poly[0].sy);
          ctx.lineTo(fr.poly[1].sx, fr.poly[1].sy);
          ctx.lineTo(fr.poly[2].sx, fr.poly[2].sy);
          ctx.closePath();
          ctx.fill();
          // Tip cap glow
          drawBlob(
            fr.tip.sx,
            fr.tip.sy,
            8 * (0.6 + rtStrength),
            `hsla(${hueOuter + fr.hueOffset}, 100%, 80%, ${0.5 * rtStrength * bri * depthVis})`,
            `hsla(${hueMid}, 100%, 60%, ${0.2 * rtStrength * bri * depthVis})`,
            1,
            0.7
          );
        };
        const farFingers = fingerRenders
          .filter((f) => f.depth > 0)
          .sort((a, b) => b.depth - a.depth);
        for (const fr of farFingers) drawFinger(fr);

        // ===== 6. Knots with trails (back half) =====
        type KnotRender = {
          k: Knot;
          p: Proj;
          tailStart?: Proj;
          depth: number;
        };
        const knotRenders: KnotRender[] = [];
        const knotSpeed = (0.02 + (vel / 18000) * 0.15) * dt;
        const youngFactor = Math.max(0.15, 1 - ageYears / 25000);

        // If the age has jumped backward (user hit Reset / Start), seed all
        // knots back near the core as a fresh ejecta burst. After that they
        // only ever travel outward — no respawning at center during the run.
        if (ageYears + 50 < prevAgeRef.current) {
          for (const k of knotsRef.current) {
            k.dist = Math.random() * 0.18;
            k.theta = uniformTheta();
            k.phi = rand(0, Math.PI * 2);
            k.speed = rand(0.18, 1.0);
          }
        }
        prevAgeRef.current = ageYears;

        // One-way ejecta: knots fly outward, fade as they go, and die at the
        // outer edge. They never come back. As the remnant ages, the visible
        // knot population naturally thins out — which is what real SNRs do.
        for (const k of knotsRef.current) {
          if (k.dist < 0) continue; // already vented into ISM
          k.dist += k.speed * knotSpeed;
          if (k.dist > 1.4) {
            k.dist = -1; // vented — never come back
            continue;
          }
          const wob =
            Math.sin(k.theta * 4 + t * 0.3) * turb * 0.06 +
            Math.cos(k.phi * 9 - t * 0.2) * turb * 0.03;
          const r = physScale * (k.dist + wob);
          const sp = spherePoint(k.theta, k.phi, r);
          sp.x *= elongX;
          sp.y *= elongY;
          const p = project(sp.x, sp.y, sp.z);
          if (!p) continue;
          // Tail start (slightly inward)
          const rTail = physScale * Math.max(0.02, k.dist - k.trail);
          const sp2 = spherePoint(k.theta, k.phi, rTail);
          sp2.x *= elongX;
          sp2.y *= elongY;
          const pTail = project(sp2.x, sp2.y, sp2.z) ?? undefined;
          knotRenders.push({ k, p, tailStart: pTail, depth: p.depth });
        }
        const drawKnot = (kr: KnotRender) => {
          const { k, p, tailStart, depth } = kr;
          const depthVis = 0.4 + (1 - clamp(depth, -1, 1)) * 0.45;
          // Smooth exit fade: full brightness while inside the shell (dist≤1),
          // tapers to 0 between dist 1.0 and 1.4 so the knot dissolves into
          // the ISM instead of popping out.
          const exitFade =
            k.dist <= 1
              ? 1
              : Math.max(0, 1 - (k.dist - 1) / 0.4);
          const alpha =
            k.bri *
            youngFactor *
            (0.4 + bri * 0.6) *
            depthVis *
            wl.knotBoost *
            exitFade;
          // Trail (taper outward)
          if (tailStart) {
            const dx = p.sx - tailStart.sx;
            const dy = p.sy - tailStart.sy;
            const dist = Math.hypot(dx, dy);
            if (dist > 1) {
              const grad = ctx.createLinearGradient(
                tailStart.sx,
                tailStart.sy,
                p.sx,
                p.sy
              );
              grad.addColorStop(0, `hsla(${hueCore + k.hue}, 100%, 80%, 0)`);
              grad.addColorStop(1, `hsla(${hueCore + k.hue}, 100%, 88%, ${alpha * 0.55})`);
              ctx.strokeStyle = grad;
              ctx.lineWidth = Math.max(1, k.size * p.scale * 1.0);
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(tailStart.sx, tailStart.sy);
              ctx.lineTo(p.sx, p.sy);
              ctx.stroke();
            }
          }
          // Head blob
          const rad = k.size * 4 * p.scale;
          drawBlob(
            p.sx,
            p.sy,
            rad,
            `hsla(${hueCore + k.hue}, 100%, 92%, ${alpha})`,
            `hsla(${hueCore + k.hue + 20}, 100%, 68%, ${alpha * 0.55})`,
            1,
            1.0
          );
        };
        const farKnots = knotRenders
          .filter((x) => x.depth > 0)
          .sort((a, b) => b.depth - a.depth);
        const nearKnots = knotRenders
          .filter((x) => x.depth <= 0)
          .sort((a, b) => b.depth - a.depth);
        for (const kr of farKnots) drawKnot(kr);

        // ===== 7. Inner clouds (interior turbulent plasma) =====
        ctx.globalCompositeOperation = "lighter";
        for (const ic of innerCloudsRef.current) {
          // Slowly orbit + drift
          const speed = ic.drift * dt;
          const cosS = Math.cos(speed);
          const sinS = Math.sin(speed);
          const x2 = ic.x * cosS - ic.z * sinS;
          const z2 = ic.x * sinS + ic.z * cosS;
          ic.x = x2;
          ic.z = z2;
          const p = project(ic.x, ic.y, ic.z);
          if (!p) continue;
          const depthVis = 0.45 + (1 - clamp(p.depth, -1, 1)) * 0.3;
          const innerStrength =
            Math.max(0.05, 1 - ageYears / 35000) * (0.4 + bri * 0.6);
          const a = ic.intrinsic * 0.18 * innerStrength * depthVis;
          if (a < 0.005) continue;
          drawBlob(
            p.sx,
            p.sy,
            ic.size * p.scale * 6,
            `hsla(${hueCore + ic.hueShift}, 100%, 85%, ${a * 1.4})`,
            `hsla(${hueMid + ic.hueShift}, 100%, 60%, ${a * 0.5})`,
            1,
            0.6
          );
        }

        // ===== 8. Plasma core + pulsar lens flare =====
        if (centerProj) {
          const coreStrength =
            Math.max(0.05, 1 - ageYears / 40000) * (0.5 + bri * 0.6);
          const coreR =
            physScale * baseR * centerProj.scale * (0.14 + coreStrength * 0.18);
          drawBlob(
            centerProj.sx,
            centerProj.sy,
            coreR,
            `hsla(${hueCore}, 100%, 98%, ${coreStrength})`,
            `hsla(${hueCore + 30}, 100%, 70%, ${coreStrength * 0.6})`,
            1,
            1.4
          );

          // Pulsar lens flare (filled-center young remnant)
          const pulsar =
            (values.magneticField > 25 && ageYears < 12000) ||
            (morphology(values) === "filled");
          if (pulsar) {
            const flareLen = coreR * 4 * (0.6 + coreStrength);
            const ang0 = cam.rotY * 0.5 + t * 0.05;
            ctx.globalCompositeOperation = "lighter";
            for (let i = 0; i < 4; i++) {
              const a = ang0 + (i * Math.PI) / 2;
              const dx = Math.cos(a) * flareLen;
              const dy = Math.sin(a) * flareLen;
              const grad = ctx.createLinearGradient(
                centerProj.sx,
                centerProj.sy,
                centerProj.sx + dx,
                centerProj.sy + dy
              );
              grad.addColorStop(0, `hsla(${hueRim}, 100%, 95%, ${0.75 * coreStrength})`);
              grad.addColorStop(0.5, `hsla(${hueRim}, 100%, 80%, ${0.25 * coreStrength})`);
              grad.addColorStop(1, "rgba(0,0,0,0)");
              ctx.strokeStyle = grad;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(centerProj.sx, centerProj.sy);
              ctx.lineTo(centerProj.sx + dx, centerProj.sy + dy);
              ctx.stroke();
            }
            // Pulsar torus
            ctx.save();
            ctx.translate(centerProj.sx, centerProj.sy);
            ctx.rotate(cam.rotY * 0.4 + Math.PI / 6);
            ctx.scale(1, 0.32);
            ctx.beginPath();
            ctx.arc(0, 0, coreR * 1.8, 0, Math.PI * 2);
            ctx.strokeStyle = `hsla(${hueRim}, 100%, 80%, ${0.5 * coreStrength})`;
            ctx.lineWidth = 1.3;
            ctx.shadowColor = ctx.strokeStyle;
            ctx.shadowBlur = 12;
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();
          }
        }

        // ===== 9. Near knots / fingers / filaments / volume particles =====
        for (const kr of nearKnots) drawKnot(kr);
        const nearFingers = fingerRenders
          .filter((f) => f.depth <= 0)
          .sort((a, b) => b.depth - a.depth);
        for (const fr of nearFingers) drawFinger(fr);
        const nearFils = filamentRenders
          .filter((x) => x.midDepth <= 0)
          .sort((a, b) => b.midDepth - a.midDepth);
        for (const fr of nearFils) drawFilament(fr);
        for (const e of vpNear) drawVolumeParticle(e);

        // ===== 10. Synchrotron silhouette rim =====
        // Sample 220 points on the outer shell and draw a fine dot where the
        // rotated z is near zero — this produces a real perspective-correct
        // limb without faking it.
        if (rimStrength > 0.05) {
          ctx.globalCompositeOperation = "lighter";
          const samples = 140;
          for (let i = 0; i < samples; i++) {
            const theta = uniformThetaCached(i, samples);
            const phi = (i * 12.39 + t * 0.05) % (Math.PI * 2);
            const sp = spherePoint(theta, phi, physScale * 1.0);
            sp.x *= elongX;
            sp.y *= elongY;
            const p = project(sp.x, sp.y, sp.z);
            if (!p) continue;
            const limb = 1 - Math.min(1, Math.abs(p.depth) / physScale);
            if (limb < 0.35) continue;
            const a = rimStrength * Math.pow(limb, 4) * 0.85;
            if (a < 0.02) continue;
            ctx.fillStyle = `hsla(${hueRim}, 100%, 86%, ${a})`;
            ctx.beginPath();
            ctx.arc(p.sx, p.sy, Math.max(0.6, 1.2 * p.scale), 0, Math.PI * 2);
            ctx.fill();
            if (a > 0.2) {
              bloomCtx.fillStyle = `hsla(${hueRim}, 100%, 86%, ${a * 0.5})`;
              bloomCtx.beginPath();
              bloomCtx.arc(p.sx, p.sy, Math.max(1.4, 2 * p.scale), 0, Math.PI * 2);
              bloomCtx.fill();
            }
          }
        }

        // ===== 11. Compression shell =====
        const compression = Math.min(values.density / 5, 1);
        if (compression > 0.15) {
          const seg = 100;
          ctx.beginPath();
          let firstValid = true;
          for (let i = 0; i <= seg; i++) {
            const phi = (i / seg) * Math.PI * 2;
            const sp = spherePoint(Math.PI / 2, phi, physScale * 0.93);
            sp.x *= elongX;
            sp.y *= elongY;
            const p = project(sp.x, sp.y, sp.z);
            if (!p) continue;
            if (firstValid) {
              ctx.moveTo(p.sx, p.sy);
              firstValid = false;
            } else ctx.lineTo(p.sx, p.sy);
          }
          ctx.closePath();
          ctx.strokeStyle = `hsla(18, 100%, 70%, ${compression * 0.5 * bri})`;
          ctx.lineWidth = 1.4;
          ctx.shadowColor = "rgba(255,150,80,0.5)";
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // ===== 12. Late-stage fragmented blobs =====
        if (fragFrac > 0.15) {
          const blobs = 18;
          for (let i = 0; i < blobs; i++) {
            const phi = (i / blobs) * Math.PI * 2 + Math.sin(t * 0.05 + i) * 0.1;
            const r = physScale * (0.86 + Math.sin(i * 2.3) * 0.1);
            const sp = spherePoint(
              Math.PI / 2 + Math.sin(i) * 0.3,
              phi,
              r
            );
            sp.x *= elongX;
            sp.y *= elongY;
            const p = project(sp.x, sp.y, sp.z);
            if (!p) continue;
            const depthVis = 0.4 + (1 - clamp(p.depth, -1, 1)) * 0.45;
            const sz = baseR * 0.08 * p.scale * (0.5 + Math.sin(i * 1.7) * 0.5);
            drawBlob(
              p.sx,
              p.sy,
              sz,
              `hsla(${hueOuter}, 80%, 70%, ${fragFrac * 0.45 * bri * depthVis})`,
              `hsla(${hueOuter}, 80%, 50%, ${fragFrac * 0.2 * bri * depthVis})`,
              1,
              0.5
            );
          }
        }

        // ===== 13. Near stars =====
        ctx.globalCompositeOperation = "lighter";
        for (const { s, p } of starsNear) drawStar(s, p);

        // ===== 14. Composite the bloom layer back onto the main canvas =====
        // Single blurred additive pass for the bloom glow.
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.6;
        ctx.filter = "blur(10px)";
        ctx.drawImage(bloomCanvas, 0, 0, w, h);
        ctx.filter = "none";
        ctx.restore();

        // ===== 15. Dust haze (screen-space) =====
        ctx.globalCompositeOperation = "source-over";
        if (dust > 0.05 && centerProj) {
          const dr = physScale * baseR * centerProj.scale * 2;
          const dustGrad = ctx.createRadialGradient(
            centerProj.sx + Math.cos(t * 0.05) * dr * 0.05,
            centerProj.sy + Math.sin(t * 0.05) * dr * 0.05,
            dr * 0.25,
            centerProj.sx,
            centerProj.sy,
            dr
          );
          const dAlpha = dust * 0.24 * wl.dustBoost;
          dustGrad.addColorStop(0, `rgba(80,60,50,${dAlpha})`);
          dustGrad.addColorStop(0.6, `rgba(40,30,40,${dAlpha * 0.7})`);
          dustGrad.addColorStop(1, "rgba(10,8,16,0)");
          ctx.fillStyle = dustGrad;
          ctx.beginPath();
          ctx.arc(centerProj.sx, centerProj.sy, dr, 0, Math.PI * 2);
          ctx.fill();
        }

        // Cooling tint — fades in with age so a high cooling slider doesn't
        // ambush the very first frame with a red overlay. Reaches full strength
        // only after the remnant has aged into the cooling phase.
        const ageFactor = Math.min(1, ageYears / 20_000);
        const tintAlpha = Math.min(
          0.15,
          (Math.max(0, cool - 0.5) * 0.025 + ageYears / 250_000) * ageFactor
        );
        if (tintAlpha > 0.005) {
          ctx.fillStyle = `rgba(80,20,40,${tintAlpha})`;
          ctx.fillRect(0, 0, w, h);
        }

        // ===== HUD =====
        ctx.fillStyle = "rgba(180,220,255,0.6)";
        ctx.font = "10px 'JetBrains Mono', monospace";
        ctx.fillText(`R = ${rPc.toFixed(2)} pc`, 14, 18);
        ctx.fillText(`v = ${vel.toFixed(0)} km/s`, 14, 32);
        ctx.fillText(`T = ${temp.toFixed(2)} ×10⁶ K`, 14, 46);
        ctx.fillText(`L = ${(bri * 100).toFixed(0)} %`, 14, 60);
        ctx.fillText(`${wl.label.toUpperCase()}`, 14, 76);

        rafRef.current = requestAnimationFrame(render);
      };
      rafRef.current = requestAnimationFrame(render);
      return () => {
        cancelAnimationFrame(rafRef.current);
        obs.disconnect();
      };
    }, []);

    // Pinning helper for evenly distributed silhouette samples
    function uniformThetaCached(i: number, n: number) {
      // Fibonacci-ish sphere-distribution for stable rim sampling
      const u = (i + 0.5) / n;
      return Math.acos(1 - 2 * u);
    }

    function morphology(v: SliderValues): string {
      if (v.magneticField > 40) return "bilateral";
      if (v.turbulence > 0.6) return "irregular";
      if (v.dust > 60) return "composite";
      if (v.density > 3) return "filled";
      return "shell";
    }

    // Native non-passive wheel listener
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const onWheel = (e: WheelEvent) => {
        if (!enableOrbitRef.current) return;
        e.preventDefault();
        const cam = cameraRef.current;
        cam.autoRotate = false;
        cam.distance = clamp(
          cam.distance * Math.exp(e.deltaY * 0.0015),
          1.4,
          7
        );
      };
      canvas.addEventListener("wheel", onWheel, { passive: false });
      return () => canvas.removeEventListener("wheel", onWheel);
    }, []);

    const onPointerDown = (e: React.PointerEvent) => {
      if (!enableOrbit) return;
      (e.target as Element).setPointerCapture?.(e.pointerId);
      draggingRef.current = true;
      cameraRef.current.autoRotate = false;
      lastPtRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: React.PointerEvent) => {
      if (!enableOrbit || !draggingRef.current || !lastPtRef.current) return;
      const dx = e.clientX - lastPtRef.current.x;
      const dy = e.clientY - lastPtRef.current.y;
      lastPtRef.current = { x: e.clientX, y: e.clientY };
      const cam = cameraRef.current;
      cam.rotY += dx * 0.01;
      cam.rotX = clamp(cam.rotX + dy * 0.01, -1.45, 1.45);
    };
    const onPointerUp = (e: React.PointerEvent) => {
      draggingRef.current = false;
      lastPtRef.current = null;
      (e.target as Element).releasePointerCapture?.(e.pointerId);
    };
    const onTouchStart = (e: React.TouchEvent) => {
      if (!enableOrbit) return;
      if (e.touches.length === 2) {
        const a = e.touches[0];
        const b = e.touches[1];
        pinchDistRef.current = Math.hypot(
          a.clientX - b.clientX,
          a.clientY - b.clientY
        );
      }
    };
    const onTouchMove = (e: React.TouchEvent) => {
      if (!enableOrbit) return;
      if (e.touches.length === 2 && pinchDistRef.current) {
        const a = e.touches[0];
        const b = e.touches[1];
        const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        const ratio = pinchDistRef.current / d;
        pinchDistRef.current = d;
        const cam = cameraRef.current;
        cam.distance = clamp(cam.distance * ratio, 1.4, 7);
      }
    };
    const onTouchEnd = () => {
      pinchDistRef.current = null;
    };
    const reset = () => {
      const cam = cameraRef.current;
      cam.rotX = 0.22;
      cam.rotY = 0;
      cam.distance = 2.05;
      cam.autoRotate = true;
    };

    return (
      <div className="relative w-full h-full">
        <canvas
          ref={canvasRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          className="relative w-full h-full rounded-2xl select-none"
          style={{
            display: "block",
            background: "#02030a",
            cursor: enableOrbit ? "grab" : "default",
            touchAction: "none",
          }}
        />
        {enableOrbit && (
          <button
            onClick={reset}
            className="absolute bottom-3 left-3 text-[9px] font-display uppercase tracking-[0.2em] text-[rgba(207,226,255,0.6)] hover:text-white px-2 py-1 rounded-full border border-[rgba(120,180,255,0.2)] bg-[rgba(8,14,28,0.6)]"
            title="Reset camera"
          >
            ⟲ recenter
          </button>
        )}
      </div>
    );
  }
);

export default SupernovaVisualizer;
