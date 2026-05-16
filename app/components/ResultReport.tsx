"use client";

import { AnimatePresence, motion } from "framer-motion";
import { formatNumber, formatYears } from "@/lib/physics";
import type { PredictionSnapshot, SliderValues } from "@/lib/types";

interface Props {
  open: boolean;
  prediction: PredictionSnapshot | null;
  values: SliderValues;
  onClose: () => void;
}

function buildNarrative(p: PredictionSnapshot, v: SliderValues): string {
  const phase = p.fadeRisk > 0.6 ? "radiative fading" : p.stageIndex >= 2 ? "cooling" : "expansion";
  const densityNote =
    v.density > 1
      ? "High ambient density caused rapid shock deceleration"
      : v.density < 0.05
      ? "Sparse ambient medium allowed long free expansion"
      : "Moderate ambient density produced a balanced Sedov phase";
  const turbNote =
    v.turbulence > 0.5
      ? "and strong turbulence fragmented the outer shell"
      : v.magneticField > 40
      ? "while a strong magnetic field locked the remnant into a bilateral structure"
      : "with a relatively coherent shell geometry preserved";

  return `The remnant entered the ${phase} phase after ${formatYears(
    p.ageYears
  )}. ${densityNote}, ${turbNote}. Final state: ${p.finalState.toLowerCase()}.`;
}

export default function ResultReport({ open, prediction, values, onClose }: Props) {
  return (
    <AnimatePresence>
      {open && prediction && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-strong max-w-3xl w-full p-8 relative"
          >
            <div className="flex items-start justify-between mb-6">
              <div>
                <div className="label-sm">Module · 10 · Final Report</div>
                <h2 className="font-display text-2xl uppercase tracking-[0.18em] text-white neon-text">
                  Simulation Complete
                </h2>
              </div>
              <button
                onClick={onClose}
                className="text-[rgba(207,226,255,0.6)] hover:text-white font-display text-sm"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                ["Final Stage", prediction.stage],
                ["Final Radius", `${prediction.radiusPc.toFixed(2)} pc`],
                ["Final Brightness", `${(prediction.brightness * 100).toFixed(0)} %`],
                ["Final Morphology", prediction.morphology],
                [
                  "Stability",
                  prediction.collapseScore < 0.3
                    ? "Stable"
                    : prediction.collapseScore < 0.7
                    ? "Cooling"
                    : "Fragmenting",
                ],
                [
                  "Visibility",
                  prediction.brightness > 0.4
                    ? "Visible"
                    : prediction.brightness > 0.1
                    ? "Faint"
                    : "Sub-threshold",
                ],
                ["Age at finish", formatYears(prediction.ageYears)],
                ["Temperature", `${formatNumber(prediction.temperatureK / 1e6, 1)} ×10⁶ K`],
                ["Shock Velocity", `${formatNumber(prediction.velocity, 0)} km/s`],
              ].map(([k, v]) => (
                <div key={k} className="glass p-3">
                  <div className="label-sm">{k}</div>
                  <div className="font-display text-base text-white mt-1">{v}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 glass p-4">
              <div className="label-sm mb-2">Scientific Explanation</div>
              <p className="text-sm leading-relaxed text-[rgba(207,226,255,0.85)]">
                {buildNarrative(prediction, values)}
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button onClick={onClose} className="btn-ghost">
                Continue Simulation
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
