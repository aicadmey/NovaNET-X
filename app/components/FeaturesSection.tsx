"use client";

import { motion } from "framer-motion";

interface Feature {
  title: string;
  description: string;
  accent: string;
}

const FEATURES: Feature[] = [
  {
    title: "3D Volumetric Model",
    description:
      "Hundreds of particles, filaments, knots and RT fingers — projected with perspective. Drag to orbit, scroll to zoom.",
    accent: "#22e7ff",
  },
  {
    title: "11 Physical Parameters",
    description:
      "Tune explosion energy, ejecta mass, density, shock velocity, temperature, dust, turbulence, cooling and more.",
    accent: "#9b5cff",
  },
  {
    title: "AI-Inspired Predictions",
    description:
      "Live forecast of stage, brightness, fade risk and morphology — driven by Sedov-Taylor inspired physics.",
    accent: "#ff7a3d",
  },
  {
    title: "Multi-Waveband View",
    description:
      "Switch between optical, X-ray, radio, and infrared signatures. Each band emphasizes different features.",
    accent: "#ff3d6e",
  },
  {
    title: "Famous Remnant Presets",
    description:
      "Load calibrated parameters for Crab, Cas A, SN 1006, Tycho, and Veil to compare against history's brightest events.",
    accent: "#79c8ff",
  },
  {
    title: "Cinematic Recording",
    description:
      "Capture the entire evolution as a WebM clip. Add narration, annotations, dust, and bilateral magnetic asymmetry.",
    accent: "#6b7eff",
  },
];

export default function FeaturesSection() {
  return (
    <section className="relative max-w-7xl mx-auto px-6 lg:px-10 py-24">
      <div className="max-w-2xl">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[rgba(207,226,255,0.45)]">
          Capabilities
        </div>
        <h2 className="mt-2 font-title text-3xl md:text-4xl tracking-[0.02em] text-white">
          A complete astrophysics workbench
        </h2>
        <p className="mt-4 text-[14px] md:text-[15px] text-[rgba(207,226,255,0.65)] leading-relaxed">
          Every feature is designed for exploration first — quick presets when
          you want a tour, deep parameter control when you want a thesis.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: i * 0.06 }}
            className="relative p-5 rounded-xl bg-[rgba(120,180,255,0.03)] border border-[rgba(120,180,255,0.08)] hover:border-[rgba(120,180,255,0.2)] transition-colors group"
          >
            <div
              className="w-2 h-2 rounded-full mb-4"
              style={{
                background: f.accent,
                boxShadow: `0 0 14px ${f.accent}`,
              }}
            />
            <h3 className="font-display text-sm uppercase tracking-[0.16em] text-white">
              {f.title}
            </h3>
            <p className="mt-2 text-[12px] text-[rgba(207,226,255,0.55)] leading-relaxed">
              {f.description}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
