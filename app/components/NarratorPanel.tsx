"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { NARRATION } from "@/lib/presets";

interface Props {
  stageIndex: number;
  enabled: boolean;
  running: boolean;
}

const ROTATE_MS = 6500;

export default function NarratorPanel({ stageIndex, enabled, running }: Props) {
  const [lineIdx, setLineIdx] = useState(0);
  const lines = NARRATION[stageIndex] ?? [""];

  useEffect(() => {
    setLineIdx(0);
  }, [stageIndex]);

  useEffect(() => {
    if (!enabled || !running) return;
    const id = setInterval(() => {
      setLineIdx((i) => (i + 1) % lines.length);
    }, ROTATE_MS);
    return () => clearInterval(id);
  }, [enabled, running, lines.length]);

  if (!enabled) return null;
  const line = lines[lineIdx] ?? "";

  return (
    <div className="glass p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-2 shrink-0">
        <h3 className="font-display text-[10px] uppercase tracking-[0.28em] text-[rgba(207,226,255,0.7)]">
          Narration
        </h3>
        <motion.span
          className="text-[9px] uppercase tracking-[0.22em] text-nova-cyan/60"
          animate={{ opacity: running ? [0.4, 0.9, 0.4] : 0.4 }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          ● live
        </motion.span>
      </div>
      <div className="flex-1 min-h-0 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${stageIndex}-${lineIdx}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.5 }}
            className="text-[13px] leading-relaxed text-[rgba(207,226,255,0.85)] italic"
          >
            {line}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-3 flex gap-1 shrink-0">
        {lines.map((_, i) => (
          <div
            key={i}
            className={`h-px flex-1 rounded-full transition ${
              i === lineIdx ? "bg-nova-cyan/70" : "bg-[rgba(120,180,255,0.12)]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
