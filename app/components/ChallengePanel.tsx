"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { CHALLENGES, type ChallengeKey } from "@/lib/presets";

interface Props {
  completed: Set<ChallengeKey>;
  selected: ChallengeKey | null;
  onSelect: (k: ChallengeKey | null) => void;
  embedded?: boolean;
}

export default function ChallengePanel({ completed, selected, onSelect, embedded }: Props) {
  return (
    <div className={embedded ? "" : "glass p-5"}>
      {!embedded && (
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-[10px] uppercase tracking-[0.28em] text-[rgba(207,226,255,0.7)]">
            Quests
          </h3>
          <span className="text-[9px] uppercase tracking-[0.22em] text-nova-cyan/65">
            {completed.size}/{CHALLENGES.length}
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {CHALLENGES.map((c) => {
          const done = completed.has(c.key);
          const active = selected === c.key;
          return (
            <motion.button
              key={c.key}
              whileHover={{ y: -1 }}
              onClick={() => onSelect(active ? null : c.key)}
              className={`text-left p-3 rounded-lg border transition-colors relative overflow-hidden ${
                done
                  ? "border-nova-cyan/40 bg-nova-cyan/5"
                  : active
                  ? "border-nova-violet/50 bg-nova-violet/5"
                  : "border-[rgba(120,180,255,0.1)] bg-[rgba(8,14,28,0.4)] hover:border-[rgba(120,180,255,0.25)]"
              }`}
            >
              <div className="flex items-center justify-between mb-1 gap-2">
                <div className="font-display text-[10px] uppercase tracking-[0.18em] text-[rgba(207,226,255,0.9)] truncate">
                  {c.name}
                </div>
                {done && (
                  <span className="text-[9px] text-nova-cyan/70 shrink-0">✓</span>
                )}
              </div>
              <div className="text-[10px] text-[rgba(207,226,255,0.45)] leading-snug line-clamp-2">
                {c.description}
              </div>
              <AnimatePresence>
                {active && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 text-[10px] text-nova-violet/80">
                      Hint: {c.hint}
                    </div>
                    <div className="text-[10px] text-nova-cyan/70 mt-1">
                      Reward: {c.reward}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function useCompletedChallenges() {
  const [done, setDone] = useState<Set<ChallengeKey>>(new Set());
  // Load from localStorage on mount.
  useEffect(() => {
    try {
      const raw = localStorage.getItem("novanetx_challenges");
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) setDone(new Set(arr));
      }
    } catch {}
  }, []);
  const mark = (k: ChallengeKey) => {
    setDone((prev) => {
      if (prev.has(k)) return prev;
      const next = new Set(prev);
      next.add(k);
      try {
        localStorage.setItem("novanetx_challenges", JSON.stringify([...next]));
      } catch {}
      return next;
    });
  };
  return { done, mark };
}
