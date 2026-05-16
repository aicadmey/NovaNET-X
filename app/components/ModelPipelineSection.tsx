"use client";

import { motion } from "framer-motion";

const NODES = [
  { title: "Input Parameters", sub: "+ Image", color: "#22e7ff" },
  { title: "CNN Visual Encoder", sub: "Feature extraction", color: "#79c8ff" },
  { title: "FFN Physical Encoder", sub: "Parameter embedding", color: "#9b5cff" },
  { title: "Fusion Layer", sub: "Multimodal merge", color: "#ff7a3d" },
  { title: "Evolution Prediction", sub: "Sequence head", color: "#ff3d6e" },
  { title: "Remnant Visualization", sub: "Generative decoder", color: "#22e7ff" },
];

export default function ModelPipelineSection() {
  return (
    <section className="relative max-w-7xl mx-auto px-6 lg:px-10 py-24">
      <div className="max-w-2xl">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[rgba(207,226,255,0.45)]">
          Architecture
        </div>
        <h2 className="mt-2 font-title text-3xl md:text-4xl tracking-[0.02em] text-white">
          The NovaNET-X Pipeline
        </h2>
        <p className="mt-4 text-[14px] md:text-[15px] text-[rgba(207,226,255,0.65)] leading-relaxed">
          A multi-modal architecture combining a convolutional visual encoder
          with a feed-forward physical-parameter encoder, fused through
          cross-attention to predict remnant evolution.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {NODES.map((n, i) => (
          <motion.div
            key={n.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
            className="relative p-5 rounded-xl bg-[rgba(120,180,255,0.03)] border border-[rgba(120,180,255,0.08)] hover:border-[rgba(120,180,255,0.2)] transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className="font-display text-[9px] uppercase tracking-[0.22em]"
                style={{ color: n.color, opacity: 0.85 }}
              >
                Stage {i + 1}
              </span>
              <div
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  background: n.color,
                  boxShadow: `0 0 10px ${n.color}`,
                }}
              />
            </div>
            <div className="font-display text-sm uppercase tracking-[0.16em] text-white">
              {n.title}
            </div>
            <div className="text-[11px] mt-2 text-[rgba(207,226,255,0.5)]">
              {n.sub}
            </div>
          </motion.div>
        ))}
      </div>

    </section>
  );
}
