"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect, useRef } from "react";

interface Props {
  onStart: () => void;
  onExplore: () => void;
}

interface FloatingDot {
  x: number;
  y: number;
  z: number; // depth 0..1
  size: number;
  hue: number;
  phase: number;
  speed: number;
}

const DOT_COUNT = 70;

export default function HeroSection({ onStart, onExplore }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dotsRef = useRef<FloatingDot[]>([]);
  const rafRef = useRef(0);
  const lastTs = useRef(0);

  // Parallax for the supernova orb
  const orbMX = useMotionValue(0);
  const orbMY = useMotionValue(0);
  const orbX = useSpring(orbMX, { stiffness: 30, damping: 18 });
  const orbY = useSpring(orbMY, { stiffness: 30, damping: 18 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const dx = e.clientX / window.innerWidth - 0.5;
      const dy = e.clientY / window.innerHeight - 0.5;
      orbMX.set(dx * -28);
      orbMY.set(dy * -28);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [orbMX, orbMY]);

  // Floating dots canvas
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
            size: 0.4 + (1 - z) * 2.2,
            hue: 190 + Math.random() * 80,
            phase: Math.random() * Math.PI * 2,
            speed: 0.04 + (1 - z) * 0.18,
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
          (0.35 + 0.55 * (1 - d.z)) *
          (0.6 + 0.4 * Math.sin(t * 1.4 + d.phase));
        ctx.fillStyle = `hsla(${d.hue}, 100%, 75%, ${a})`;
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

  const orbScale = useTransform(orbX, [-30, 30], [1.02, 0.98]);

  return (
    <section className="relative min-h-[92vh] flex items-center justify-center overflow-hidden">
      <div className="starfield" />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Glowing supernova orb with mouse-parallax */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
        className="absolute right-[-10%] top-1/2 -translate-y-1/2 pointer-events-none"
        style={{ x: orbX, y: orbY, scale: orbScale }}
      >
        <div className="relative w-[640px] h-[640px] max-w-[80vw] max-h-[80vw] animate-floaty">
          <div
            className="absolute inset-0 rounded-full"
            style={{
              background:
                "radial-gradient(circle at center, rgba(255,255,255,0.95) 0%, rgba(255,180,90,0.6) 12%, rgba(255,80,40,0.45) 28%, rgba(155,92,255,0.4) 50%, rgba(34,231,255,0.18) 70%, rgba(2,3,10,0) 80%)",
              filter: "blur(2px)",
            }}
          />
          <motion.div
            className="absolute inset-[18%] rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
            style={{
              background:
                "conic-gradient(from 0deg, rgba(34,231,255,0.4), rgba(155,92,255,0.4), rgba(255,122,61,0.5), rgba(34,231,255,0.4))",
              filter: "blur(20px)",
              opacity: 0.75,
            }}
          />
          <motion.div
            className="absolute inset-[34%] rounded-full bg-white"
            animate={{ opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 3, repeat: Infinity }}
            style={{ boxShadow: "0 0 120px 30px rgba(255,200,140,0.85)" }}
          />
          <motion.div
            className="absolute inset-[8%] rounded-full border border-nova-cyan/40"
            animate={{ rotate: -360 }}
            transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
            style={{ boxShadow: "inset 0 0 60px rgba(34,231,255,0.2)" }}
          />
          {/* Faint outer ring */}
          <motion.div
            className="absolute inset-[-4%] rounded-full border border-nova-violet/20"
            animate={{ rotate: 360 }}
            transition={{ duration: 90, repeat: Infinity, ease: "linear" }}
          />
        </div>
      </motion.div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 w-full">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.35 }}
            className="inline-flex items-center gap-3 px-3 py-1.5 rounded-full border border-nova-cyan/30 bg-nova-cyan/5 mb-6"
          >
            <span className="relative flex w-2 h-2">
              <span className="absolute inset-0 rounded-full bg-nova-cyan animate-ping opacity-75" />
              <span className="relative w-2 h-2 rounded-full bg-nova-cyan" />
            </span>
            <span className="font-display text-[10px] uppercase tracking-[0.3em] text-nova-cyan">
              Predictive Astrophysics Engine v1.0
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="font-display uppercase tracking-[0.18em] text-5xl md:text-7xl text-white neon-text leading-none"
          >
            NovaNET<span className="text-nova-cyan">-X</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-4 font-display tracking-[0.32em] uppercase text-xs md:text-sm text-nova-violet"
          >
            AI-Based Supernova Remnant Evolution Simulator
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.7 }}
            className="mt-8 text-base md:text-lg text-[rgba(207,226,255,0.78)] max-w-2xl leading-relaxed"
          >
            Create, control, and simulate the life cycle of a supernova remnant using real-time
            physical parameters and AI-inspired prediction logic. From cosmic explosion to fading
            remnant — observe stellar death unfold across millennia.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0, duration: 0.7 }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <button onClick={onStart} className="btn-primary">
              ▶ Start Simulation
            </button>
            <button onClick={onExplore} className="btn-ghost">
              ✦ Explore Model
            </button>
          </motion.div>

          <motion.div
            initial="hidden"
            animate="show"
            variants={{
              hidden: { opacity: 0 },
              show: { opacity: 1, transition: { delayChildren: 1.2, staggerChildren: 0.1 } },
            }}
            className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl"
          >
            {[
              ["11", "Real-time controls"],
              ["5", "Evolution phases"],
              ["6", "Environments"],
              ["∞", "Cosmic outcomes"],
            ].map(([n, l]) => (
              <motion.div
                key={l}
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
                }}
                whileHover={{ y: -4 }}
                className="glass p-3"
              >
                <div className="data-num">{n}</div>
                <div className="label-sm mt-1">{l}</div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, y: [0, 6, 0] }}
        transition={{ delay: 1.4, y: { repeat: Infinity, duration: 2.2 } }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.4em] uppercase text-[rgba(207,226,255,0.55)]"
      >
        scroll · initiate · simulate ↓
      </motion.div>
    </section>
  );
}
