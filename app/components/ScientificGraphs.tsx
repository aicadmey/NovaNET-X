"use client";

import { useMemo } from "react";
import {
  SLIDERS,
  brightnessAt,
  fadeRiskAt,
  radiusAt,
  temperatureAt,
  velocityAt,
} from "@/lib/physics";
import type { SliderKey, SliderValues } from "@/lib/types";

interface Props {
  values: SliderValues;
  duration: number;
  ageYears: number;
  hoveredSlider?: SliderKey | null;
  embedded?: boolean;
}

interface Series {
  label: string;
  color: string;
  unit: string;
  fn: (v: SliderValues, t: number) => number;
}

const SERIES: Series[] = [
  { label: "Radius", color: "#22e7ff", unit: "pc", fn: radiusAt },
  { label: "Shock Velocity", color: "#9b5cff", unit: "km/s", fn: velocityAt },
  { label: "Brightness", color: "#ff7a3d", unit: "norm", fn: brightnessAt },
  { label: "Temperature", color: "#79c8ff", unit: "×10⁶ K", fn: temperatureAt },
  { label: "Fade Probability", color: "#ff3d6e", unit: "p", fn: fadeRiskAt },
];

function buildPath(data: number[], w: number, h: number, min: number, max: number): string {
  return data
    .map((d, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((d - min) / (max - min || 1)) * h;
      return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
}

function MiniChart({
  label,
  color,
  unit,
  data,
  ghostMin,
  ghostMax,
  ghostKey,
  ageRatio,
}: {
  label: string;
  color: string;
  unit: string;
  data: number[];
  ghostMin?: number[];
  ghostMax?: number[];
  ghostKey?: string | null;
  ageRatio: number;
}) {
  const w = 100;
  const h = 40;
  // Shared y-range covering both primary and ghost series
  const allPts = [...data, ...(ghostMin ?? []), ...(ghostMax ?? [])];
  const max = Math.max(...allPts, 1e-6);
  const min = Math.min(...allPts, 0);
  const path = buildPath(data, w, h, min, max);
  const areaPath = `${path} L${w},${h} L0,${h} Z`;
  const ghostMinPath = ghostMin ? buildPath(ghostMin, w, h, min, max) : null;
  const ghostMaxPath = ghostMax ? buildPath(ghostMax, w, h, min, max) : null;
  // Build a band-fill between ghostMin and ghostMax
  let bandPath: string | null = null;
  if (ghostMin && ghostMax) {
    const top = buildPath(ghostMax, w, h, min, max);
    const bottom = ghostMin
      .map((d, i) => {
        const x = (i / (ghostMin.length - 1)) * w;
        const y = h - ((d - min) / (max - min || 1)) * h;
        return `L${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .reverse()
      .join(" ");
    bandPath = `${top} ${bottom} Z`;
  }
  const currentX = ageRatio * w;
  const currentIdx = Math.floor(ageRatio * (data.length - 1));
  const currentY =
    h - ((data[currentIdx] - min) / (max - min || 1)) * h;

  // Pretty number format for the current readout
  const cur = data[currentIdx];
  const display =
    cur == null
      ? "—"
      : Math.abs(cur) >= 1000
      ? `${(cur / 1000).toFixed(1)}k`
      : Math.abs(cur) < 0.01 && cur !== 0
      ? cur.toExponential(1)
      : cur.toFixed(2);

  // Slugified ID — SVG ids cannot contain spaces. Previously "Fade Probability"
  // produced an invalid gradient reference which fell back to opaque fill.
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const gradId = `grad-${slug}`;

  return (
    <div className="relative px-3 py-2.5 group">
      {/* Top row: label + readout */}
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[9px] uppercase tracking-[0.22em] text-[rgba(207,226,255,0.45)]">
          {label}
        </div>
        <div
          className="font-mono text-[10px] tabular-nums tracking-[0.02em]"
          style={{ color }}
        >
          {display}
          <span className="text-[8px] ml-1 text-[rgba(207,226,255,0.35)]">{unit}</span>
        </div>
      </div>

      {/* SVG chart — pure line + faint area, no chrome */}
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-10" preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Sensitivity band fill */}
        {bandPath && <path d={bandPath} fill={color} opacity={0.06} />}

        {/* Soft tinted fill under the line */}
        <path d={areaPath} fill={`url(#${gradId})`} />

        {/* Ghost min/max dashed lines (only when slider hover triggers them) */}
        {ghostMinPath && (
          <path
            d={ghostMinPath}
            stroke={color}
            strokeOpacity={0.4}
            strokeWidth={0.35}
            fill="none"
            strokeDasharray="0.8 0.8"
          />
        )}
        {ghostMaxPath && (
          <path
            d={ghostMaxPath}
            stroke={color}
            strokeOpacity={0.4}
            strokeWidth={0.35}
            fill="none"
            strokeDasharray="0.8 0.8"
          />
        )}

        {/* Main data line */}
        <path d={path} stroke={color} strokeWidth={0.7} fill="none" />

        {/* Current value point (no vertical playhead — keeps it clean) */}
        <circle
          cx={currentX}
          cy={currentY}
          r={1.1}
          fill="#fff"
          stroke={color}
          strokeWidth={0.4}
        />
      </svg>
    </div>
  );
}

export default function ScientificGraphs({
  values,
  duration,
  ageYears,
  hoveredSlider,
  embedded,
}: Props) {
  const horizon = Math.max(duration, ageYears);
  const series = useMemo(() => {
    const samples = 60;
    return SERIES.map((s) => {
      const data: number[] = [];
      for (let i = 0; i < samples; i++) {
        const t = (i / (samples - 1)) * horizon;
        data.push(s.fn(values, t));
      }
      return { ...s, data };
    });
  }, [values, horizon]);

  // Compute ghost min/max trajectories for the hovered slider
  const ghosts = useMemo(() => {
    if (!hoveredSlider) return null;
    const spec = SLIDERS.find((s) => s.key === hoveredSlider);
    if (!spec) return null;
    const minValues: SliderValues = { ...values, [hoveredSlider]: spec.min };
    const maxValues: SliderValues = { ...values, [hoveredSlider]: spec.max };
    const samples = 60;
    return {
      label: spec.label,
      perSeries: SERIES.map((s) => {
        const minData: number[] = [];
        const maxData: number[] = [];
        for (let i = 0; i < samples; i++) {
          const t = (i / (samples - 1)) * horizon;
          minData.push(s.fn(minValues, t));
          maxData.push(s.fn(maxValues, t));
        }
        return { minData, maxData };
      }),
    };
  }, [hoveredSlider, values, horizon]);

  const ageRatio = Math.max(0, Math.min(1, ageYears / horizon));

  return (
    <div className={embedded ? "" : "glass p-5"}>
      {!embedded && (
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="label-sm">Module · 07</div>
            <h3 className="heading text-sm text-white">Scientific Graphs</h3>
          </div>
          <span className="chip">
            {hoveredSlider ? `sensitivity: ${ghosts?.label}` : "live"}
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {series.map((s, idx) => (
          <MiniChart
            key={s.label}
            label={s.label}
            color={s.color}
            unit={s.unit}
            data={s.data}
            ghostMin={ghosts?.perSeries[idx]?.minData}
            ghostMax={ghosts?.perSeries[idx]?.maxData}
            ghostKey={ghosts ? ghosts.label : null}
            ageRatio={ageRatio}
          />
        ))}
      </div>
    </div>
  );
}
