"use client";

import { motion } from "framer-motion";
import { STAGES, formatYears } from "@/lib/physics";

interface Props {
  ageYears: number;
  duration: number;
  stageIndex: number;
}

/**
 * Approximate year-thresholds at which each stage begins.
 * Used to place stage breakpoint dots along the track.
 */
const STAGE_BOUNDS = [0, 300, 8000, 30000, 70000];

export default function EvolutionTimeline({
  ageYears,
  duration,
  stageIndex,
}: Props) {
  const max = Math.max(duration, ageYears, 100_000);
  const pct = Math.max(0, Math.min(1, ageYears / max));
  const currentStage = STAGES[stageIndex] ?? STAGES[0];

  return (
    <div className="glass h-full overflow-hidden flex flex-col">
      {/* ===== Header row: phase label + elapsed ===== */}
      <div className="px-5 pt-4 pb-3 flex items-start justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="text-[9px] uppercase tracking-[0.32em] text-[rgba(207,226,255,0.4)]">
            Phase 0{stageIndex + 1} / 5
          </div>
          <motion.div
            key={currentStage.name}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="font-title text-base md:text-lg text-white mt-1 tracking-[0.02em] truncate"
            style={{
              textShadow: `0 0 18px ${currentStage.color}55, 0 0 4px ${currentStage.color}33`,
            }}
          >
            {currentStage.name}
          </motion.div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[9px] uppercase tracking-[0.32em] text-[rgba(207,226,255,0.4)]">
            Elapsed
          </div>
          <div
            className="font-mono text-sm md:text-base mt-1 text-nova-cyan"
            style={{ textShadow: "0 0 10px rgba(34,231,255,0.5)" }}
          >
            {formatYears(ageYears)}
          </div>
        </div>
      </div>

      {/* ===== Track + labels ===== */}
      <div className="px-5 pb-5 flex-1 flex flex-col justify-center min-h-0">
        <div className="relative h-[2px] mb-6">
          {/* Background hairline */}
          <div className="absolute inset-0 rounded-full bg-[rgba(120,180,255,0.08)]" />

          {/* Soft outer glow underneath the entire track */}
          <div
            className="absolute inset-x-0 -top-1 -bottom-1 rounded-full opacity-40 pointer-events-none blur-md"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(34,231,255,0.15), transparent)",
            }}
          />

          {/* Filled portion with prismatic gradient + soft halo */}
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full"
            style={{
              background:
                "linear-gradient(90deg, #22e7ff 0%, #9b5cff 30%, #ff7a3d 60%, #ff3d6e 82%, #6b7eff 100%)",
              boxShadow:
                "0 0 12px rgba(34,231,255,0.6), 0 0 28px rgba(155,92,255,0.35)",
            }}
            animate={{ width: `${pct * 100}%` }}
            transition={{ type: "tween", ease: "easeOut", duration: 0.3 }}
          />

          {/* Moving scan shimmer across the filled portion */}
          {pct > 0.02 && (
            <motion.div
              className="absolute inset-y-0 w-12 pointer-events-none"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)",
                mixBlendMode: "screen",
                filter: "blur(2px)",
              }}
              animate={{ left: ["-12%", `${pct * 100}%`] }}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                ease: "easeInOut",
                repeatDelay: 0.8,
              }}
            />
          )}

          {/* Stage breakpoint nodes */}
          {STAGE_BOUNDS.map((m, i) => {
            const x = (m / max) * 100;
            if (x > 100) return null;
            const reached = ageYears >= m;
            const isCurrent = i === stageIndex;
            const color = STAGES[i]?.color ?? "#cfe2ff";
            return (
              <div
                key={m}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
                style={{ left: `${x}%` }}
              >
                <motion.div
                  className="rounded-full"
                  animate={{
                    scale: isCurrent ? [1, 1.35, 1] : 1,
                  }}
                  transition={{
                    duration: 1.8,
                    repeat: isCurrent ? Infinity : 0,
                    ease: "easeInOut",
                  }}
                  style={{
                    width: isCurrent ? 8 : 6,
                    height: isCurrent ? 8 : 6,
                    background: reached ? color : "rgba(8,14,28,1)",
                    border: reached
                      ? `1px solid ${color}`
                      : "1px solid rgba(120,180,255,0.3)",
                    boxShadow: reached
                      ? `0 0 ${isCurrent ? 14 : 6}px ${color}`
                      : "none",
                  }}
                />
              </div>
            );
          })}

          {/* Playhead — bright dot with halo */}
          <motion.div
            className="absolute top-1/2 z-10"
            animate={{ left: `${pct * 100}%` }}
            transition={{ type: "tween", ease: "easeOut", duration: 0.3 }}
            style={{ y: "-50%", x: "-50%" }}
          >
            <div className="relative">
              {/* Outer halo ring */}
              <motion.div
                className="absolute -inset-3 rounded-full pointer-events-none"
                style={{
                  background:
                    "radial-gradient(circle, rgba(255,255,255,0.55), rgba(34,231,255,0.25) 40%, transparent 70%)",
                  filter: "blur(3px)",
                }}
                animate={{ scale: [1, 1.35, 1], opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 1.6, repeat: Infinity }}
              />
              {/* Core */}
              <div
                className="relative w-2.5 h-2.5 rounded-full bg-white"
                style={{
                  boxShadow:
                    "0 0 12px 2px rgba(255,255,255,0.85), 0 0 28px 6px rgba(34,231,255,0.55)",
                }}
              />
            </div>
          </motion.div>
        </div>

        {/* ===== Stage labels row ===== */}
        <div className="grid grid-cols-5 gap-1 text-center">
          {STAGES.map((s, i) => {
            const isActive = i === stageIndex;
            const isPast = i < stageIndex;
            return (
              <motion.div
                key={s.name}
                className="relative px-1 py-1"
                animate={{
                  opacity: isActive ? 1 : isPast ? 0.55 : 0.32,
                }}
              >
                <div
                  className="text-[9px] uppercase tracking-[0.18em] leading-tight font-medium transition-colors"
                  style={{
                    color: isActive
                      ? "#fff"
                      : isPast
                      ? "rgba(207,226,255,0.8)"
                      : "rgba(207,226,255,0.6)",
                    textShadow: isActive ? `0 0 10px ${s.color}99` : "none",
                  }}
                >
                  {s.name}
                </div>
                {/* Tiny accent dot under the active label */}
                {isActive && (
                  <motion.div
                    layoutId="active-stage-underline"
                    className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 w-6 h-px rounded-full"
                    style={{
                      background: s.color,
                      boxShadow: `0 0 8px ${s.color}`,
                    }}
                  />
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
