"use client";

import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef } from "react";

interface Props {
  onExplore?: () => void;
}

interface FloatingDot {
  x: number;
  y: number;
  z: number;
  size: number;
  hue: number;
  phase: number;
  speed: number;
}

const DOT_COUNT = 60;

export default function LandingHero({ onExplore }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsRef = useRef<FloatingDot[]>([]);
  const rafRef = useRef(0);
  const lastTs = useRef(0);

  // Parallax for the orb
  const orbMX = useMotionValue(0);
  const orbMY = useMotionValue(0);
  const orbX = useSpring(orbMX, { stiffness: 26, damping: 18 });
  const orbY = useSpring(orbMY, { stiffness: 26, damping: 18 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX / window.innerWidth - 0.5;
      const dy = e.clientY / window.innerHeight - 0.5;
      orbMX.set(dx * -24);
      orbMY.set(dy * -24);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [orbMX, orbMY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      w = rect.width;
      h = rect.height;
      if (!dotsRef.current.length) {
        const dots: FloatingDot[] = [];
        for (let i = 0; i < DOT_COUNT; i++) {
          const z = Math.random();
          dots.push({
            x: Math.random() * w,
            y: Math.random() * h,
            z,
            size: 0.4 + (1 - z) * 1.8,
            hue: 195 + Math.random() * 70,
            phase: Math.random() * Math.PI * 2,
            speed: 0.03 + (1 - z) * 0.14,
          });
        }
        dotsRef.current = dots;
      }
    };
    resize();
    const obs = new ResizeObserver(resize);
    obs.observe(canvas);

    const render = (ts: number) => {
      const dt = Math.min(0.05, (ts - (lastTs.current || ts)) / 1000);
      lastTs.current = ts;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      const t = ts / 1000;
      for (const d of dotsRef.current) {
        d.y -= d.speed;
        if (d.y < -10) {
          d.y = h + 10;
          d.x = Math.random() * w;
        }
        const a =
          (0.3 + 0.5 * (1 - d.z)) *
          (0.55 + 0.45 * Math.sin(t * 1.4 + d.phase));
        ctx.fillStyle = `hsla(${d.hue}, 90%, 78%, ${a * 0.5})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
      rafRef.current = requestAnimationFrame(render);
    };
    rafRef.current = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafRef.current);
      obs.disconnect();
    };
  }, []);

  const orbScale = useTransform(orbX, [-24, 24], [1.02, 0.98]);

  return (
    <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden">
      <div className="starfield" />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Cosmic orb */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
        className="absolute right-[-12%] top-1/2 -translate-y-1/2 pointer-events-none"
        style={{ x: orbX, y: orbY, scale: orbScale }}
      >
        <div className="relative w-[600px] h-[600px] max-w-[80vw] max-h-[80vw] animate-floaty">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "radial-gradient(circle at center, rgba(255,255,255,0.92) 0%, rgba(255,180,90,0.5) 12%, rgba(255,80,40,0.4) 28%, rgba(155,92,255,0.35) 50%, rgba(34,231,255,0.15) 70%, rgba(2,3,10,0) 80%)",
              filter: "blur(2px)",
            }}
          />
          <motion.div
            className="absolute inset-[20%] rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 70, repeat: Infinity, ease: "linear" }}
            style={{
              background:
                "conic-gradient(from 0deg, rgba(34,231,255,0.35), rgba(155,92,255,0.35), rgba(255,122,61,0.45), rgba(34,231,255,0.35))",
              filter: "blur(22px)",
              opacity: 0.7,
            }}
          />
          <motion.div
            className="absolute inset-[36%] rounded-full bg-white"
            animate={{ opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 3.2, repeat: Infinity }}
            style={{ boxShadow: "0 0 100px 22px rgba(255,200,140,0.8)" }}
          />
          <motion.div
            className="absolute inset-[8%] rounded-full border border-nova-cyan/30"
            animate={{ rotate: -360 }}
            transition={{ duration: 36, repeat: Infinity, ease: "linear" }}
            style={{ boxShadow: "inset 0 0 50px rgba(34,231,255,0.15)" }}
          />
        </div>
      </motion.div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 w-full">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-nova-cyan/20 bg-nova-cyan/4 mb-7">
            <span className="w-1.5 h-1.5 rounded-full bg-nova-cyan animate-pulse" />
            <span className="font-display text-[9px] uppercase tracking-[0.3em] text-nova-cyan/85">
              Predictive Astrophysics
            </span>
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.7 }}
            className="font-title tracking-[0.04em] text-5xl md:text-7xl text-white leading-[0.95]"
          >
            NovaNET<span className="text-nova-cyan">-X</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-3 font-display tracking-[0.32em] uppercase text-[11px] md:text-xs text-nova-violet/85"
          >
            Supernova Remnant Evolution Simulator
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-8 text-[15px] md:text-base text-[rgba(207,226,255,0.7)] max-w-xl leading-relaxed"
          >
            Create, control, and simulate the full life cycle of a supernova
            remnant using real-time physical parameters and AI-inspired prediction
            logic — from cosmic explosion to fading remnant.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <Link
              href="/simulator"
              className="group relative inline-flex items-center gap-3 px-6 py-3 rounded-full overflow-hidden font-display uppercase tracking-[0.22em] text-[11px] text-white"
              style={{
                background:
                  "linear-gradient(135deg, #1d3aff 0%, #9b5cff 55%, #22e7ff 100%)",
                boxShadow:
                  "0 0 22px rgba(34,231,255,0.32), 0 0 60px rgba(155,92,255,0.22)",
              }}
            >
              <span className="relative z-10">▶ Enter Supernova</span>
              <span
                className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700"
                style={{
                  background:
                    "linear-gradient(110deg, transparent 38%, rgba(255,255,255,0.35) 50%, transparent 62%)",
                }}
              />
            </Link>
            {onExplore && (
              <button
                onClick={onExplore}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full font-display uppercase tracking-[0.22em] text-[11px] text-[rgba(207,226,255,0.75)] hover:text-white border border-[rgba(120,180,255,0.18)] hover:border-nova-cyan/40 transition"
              >
                Explore Model ↓
              </button>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0 }}
            className="mt-16 flex flex-wrap items-center gap-x-8 gap-y-3 text-[10px] uppercase tracking-[0.3em] text-[rgba(207,226,255,0.4)]"
          >
            <div>11 controls</div>
            <span className="text-nova-cyan/40">·</span>
            <div>5 stages</div>
            <span className="text-nova-cyan/40">·</span>
            <div>4 wavebands</div>
            <span className="text-nova-cyan/40">·</span>
            <div>6 famous remnants</div>
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, y: [0, 6, 0] }}
        transition={{ delay: 1.3, y: { repeat: Infinity, duration: 2.4 } }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.4em] uppercase text-[rgba(207,226,255,0.35)]"
      >
        scroll ↓
      </motion.div>
    </section>
  );
}
