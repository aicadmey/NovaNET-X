"use client";

import { AnimatePresence, motion } from "framer-motion";

interface Props {
  open: boolean;
  onClose: () => void;
}

const PIPELINE = [
  { title: "Input Parameters", sub: "+ Supernova Image", color: "#22e7ff" },
  { title: "CNN Visual Encoder", sub: "Feature extraction", color: "#79c8ff" },
  { title: "FFN Physical Encoder", sub: "Parameter embedding", color: "#9b5cff" },
  { title: "Fusion Layer", sub: "Multimodal merge", color: "#ff7a3d" },
  { title: "Evolution Prediction", sub: "Sequence head", color: "#ff3d6e" },
  { title: "Remnant Visualization", sub: "Generative decoder", color: "#22e7ff" },
];

export default function AboutModal({ open, onClose }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.92, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-strong max-w-5xl w-full p-8 relative my-8"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-[rgba(207,226,255,0.6)] hover:text-white font-display text-sm"
            >
              ✕ Close
            </button>

            <div className="mb-8">
              <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-full border border-nova-cyan/30 bg-nova-cyan/5 mb-4">
                <span className="w-2 h-2 rounded-full bg-nova-cyan animate-pulse" />
                <span className="font-display text-[10px] uppercase tracking-[0.3em] text-nova-cyan">
                  Predictive Astrophysics Engine v1.0
                </span>
              </div>
              <h1 className="font-title tracking-[0.04em] text-4xl md:text-5xl text-white neon-text leading-none">
                NovaNET<span className="text-nova-cyan">-X</span>
              </h1>
              <p className="mt-3 font-display tracking-[0.32em] uppercase text-xs text-nova-violet">
                AI-Based Supernova Remnant Evolution Simulator
              </p>
              <p className="mt-6 text-sm text-[rgba(207,226,255,0.82)] max-w-3xl leading-relaxed">
                Create, control, and simulate the life cycle of a supernova remnant using real-time
                physical parameters and AI-inspired prediction logic. From cosmic explosion to
                fading remnant — observe stellar death unfold across millennia.
              </p>
            </div>

            <div className="mb-8">
              <div className="label-sm mb-3">Module · 09 · Architecture</div>
              <h2 className="font-title text-xl tracking-[0.03em] text-white neon-text mb-2">
                NovaNET-X Pipeline
              </h2>
              <p className="text-xs text-[rgba(207,226,255,0.7)] max-w-2xl mb-5">
                A multi-modal architecture combining convolutional visual encoders with feed-forward
                physical parameter encoders, fused through cross-attention to predict remnant
                evolution.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {PIPELINE.map((n, i) => (
                  <div key={n.title} className="glass p-3 relative">
                    <div
                      className="absolute -top-2.5 left-3 px-2 py-0.5 rounded-full text-[9px] font-display uppercase tracking-[0.2em]"
                      style={{
                        background: `${n.color}20`,
                        color: n.color,
                        border: `1px solid ${n.color}55`,
                      }}
                    >
                      Stage {i + 1}
                    </div>
                    <div className="font-display text-[10px] uppercase tracking-[0.18em] text-white mt-1">
                      {n.title}
                    </div>
                    <div className="text-[9px] mt-1.5 text-[rgba(207,226,255,0.6)] leading-snug">
                      {n.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-2">
              <div className="label-sm mb-2">Tagline</div>
              <p className="italic text-sm text-[rgba(207,226,255,0.7)]">
                “From cosmic explosion to fading remnant — simulate the life cycle of stellar death.”
              </p>
              <div className="mt-4 text-[10px] uppercase tracking-[0.3em] text-nova-cyan font-display">
                Created by AI Cadmey
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
