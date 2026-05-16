"use client";

import { motion } from "framer-motion";
import { formatYears, formatNumber } from "@/lib/physics";
import type { PredictionSnapshot } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

interface Props {
  prediction: PredictionSnapshot;
  scientific?: boolean;
  embedded?: boolean;
}

function Card({
  title,
  children,
  sub,
}: {
  title: string;
  children: React.ReactNode;
  sub?: string;
  accent?: string;
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="p-3 rounded-lg bg-[rgba(120,180,255,0.04)] border border-[rgba(120,180,255,0.08)] hover:border-[rgba(120,180,255,0.18)] transition-colors"
    >
      <div className="text-[9px] uppercase tracking-[0.22em] text-[rgba(207,226,255,0.45)]">
        {title}
      </div>
      <div className="font-display text-lg text-white mt-1">{children}</div>
      {sub && (
        <div className="text-[9px] mt-0.5 text-[rgba(207,226,255,0.4)] uppercase tracking-[0.15em]">
          {sub}
        </div>
      )}
    </motion.div>
  );
}

function Gauge({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <div className="px-3 py-2">
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[9px] uppercase tracking-[0.22em] text-[rgba(207,226,255,0.55)]">
          {label}
        </div>
        <div className="font-display text-[11px] text-white">
          <AnimatedNumber value={pct * 100} decimals={0} />%
        </div>
      </div>
      <div className="h-px rounded-full bg-[rgba(120,180,255,0.1)] overflow-hidden relative">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color, boxShadow: `0 0 10px ${color}66` }}
          initial={{ width: 0 }}
          animate={{ width: `${pct * 100}%` }}
          transition={{ type: "spring", stiffness: 60, damping: 18 }}
        />
      </div>
    </div>
  );
}

export default function PredictionPanel({ prediction, scientific, embedded }: Props) {
  const wrapper = embedded
    ? "p-3 flex flex-col gap-2.5"
    : "glass p-5 h-full flex flex-col gap-4 overflow-y-auto";
  return (
    <div className={wrapper}>
      {!embedded && (
        <div className="flex items-center justify-between">
          <div>
            <div className="label-sm">AI Module · 03</div>
            <h3 className="heading text-sm text-white">Prediction Output</h3>
          </div>
          <span className="chip">neural</span>
        </div>
      )}

      <Card
        title="Current Evolution Stage"
        sub={`Stage ${prediction.stageIndex + 1} / 5`}
        accent="linear-gradient(90deg,#22e7ff,#ff7a3d)"
      >
        <motion.span
          key={prediction.stage}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {prediction.stage}
        </motion.span>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card title="Estimated Age">
          <AnimatedNumber
            value={prediction.ageYears}
            format={(n) => formatYears(n)}
          />
        </Card>
        <Card
          title="Expansion Radius"
          sub={`v = ${formatNumber(prediction.velocity, 0)} km/s`}
        >
          <AnimatedNumber value={prediction.radiusPc} decimals={2} /> pc
        </Card>
        <Card
          title="Remaining Lifetime"
          accent="linear-gradient(90deg,#9b5cff,#22e7ff)"
        >
          <AnimatedNumber
            value={prediction.remainingLifetime}
            format={(n) => formatYears(n)}
          />
        </Card>
        <Card
          title="Temperature"
          accent="linear-gradient(90deg,#ff7a3d,#ff3d6e)"
        >
          <AnimatedNumber
            value={prediction.temperatureK / 1e6}
            decimals={1}
          />
          <span className="text-[10px] ml-1 text-[rgba(207,226,255,0.6)]">×10⁶ K</span>
        </Card>
      </div>

      <Gauge label="Fade Risk" value={prediction.fadeRisk} color="#ff3d6e" />
      <Gauge label="Collapse / Fading Score" value={prediction.collapseScore} color="#ff7a3d" />
      <Gauge label="Brightness" value={prediction.brightness} color="#22e7ff" />

      <Card
        title="Morphology Type"
        sub="inferred from B-field · turbulence · dust"
        accent="linear-gradient(90deg,#9b5cff,#ff3d6e)"
      >
        <motion.span
          key={prediction.morphology}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {prediction.morphology}
        </motion.span>
      </Card>

      <Card
        title="Final Remnant State"
        accent="linear-gradient(90deg,#22e7ff,#9b5cff,#ff7a3d)"
      >
        <motion.span
          key={prediction.finalState}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-base leading-snug"
        >
          {prediction.finalState}
        </motion.span>
      </Card>

      {scientific && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass p-3 text-[10px] font-mono text-[rgba(207,226,255,0.7)] leading-relaxed"
        >
          <div className="label-sm mb-1">Equations</div>
          R(t) ≈ R₀ + 0.31·(E/n)^(1/5)·(t/10³)^(2/5)
          <br />
          v(t) = v₀·(100/(t+100))^(3/5)
          <br />
          T(t) = T₀·exp(−Λt/8×10⁴)·(10³/(t+10³))^(1/4)
          <br />
          L(t) = L₀·exp(−t/τ),  τ = 8×10⁴/(0.85Λ+0.15)
        </motion.div>
      )}
    </div>
  );
}
