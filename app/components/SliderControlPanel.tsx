"use client";

import { useState } from "react";
import { SLIDERS } from "@/lib/physics";
import type { SliderKey, SliderValues } from "@/lib/types";

interface Props {
  values: SliderValues;
  onChange: (key: SliderKey, value: number) => void;
  onHover?: (key: SliderKey | null) => void;
  scientific?: boolean;
  embedded?: boolean;
}

export default function SliderControlPanel({ values, onChange, onHover, scientific, embedded }: Props) {
  const [hovered, setHovered] = useState<SliderKey | null>(null);

  const wrapperClass = embedded
    ? "p-4 flex flex-col gap-3.5"
    : "glass p-5 h-full flex flex-col gap-4 overflow-y-auto";

  return (
    <div className={wrapperClass}>
      {!embedded && (
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[10px] uppercase tracking-[0.28em] text-[rgba(207,226,255,0.7)]">
            Controls
          </h3>
        </div>
      )}

      <div className="space-y-4">
        {SLIDERS.map((s) => {
          const val = values[s.key];
          const pct = ((val - s.min) / (s.max - s.min)) * 100;
          const isHover = hovered === s.key;
          return (
            <div
              key={s.key}
              className="relative"
              onMouseEnter={() => {
                setHovered(s.key);
                onHover?.(s.key);
              }}
              onMouseLeave={() => {
                setHovered(null);
                onHover?.(null);
              }}
              onFocus={() => onHover?.(s.key)}
              onBlur={() => onHover?.(null)}
            >
              <div className="flex items-baseline justify-between mb-1.5">
                <label className="text-[10px] uppercase tracking-[0.2em] text-[rgba(207,226,255,0.65)]">
                  {s.label}
                </label>
                <div className="font-display text-[11px] text-nova-cyan/85">
                  {val.toFixed(s.step < 0.1 ? 3 : s.step < 1 ? 2 : 0)}
                  <span className="text-[9px] ml-1 text-[rgba(207,226,255,0.4)]">{s.unit}</span>
                </div>
              </div>
              <input
                type="range"
                className="nova-slider"
                min={s.min}
                max={s.max}
                step={s.step}
                value={val}
                onChange={(e) => onChange(s.key, parseFloat(e.target.value))}
              />
              <div className="flex justify-between text-[9px] mt-1 text-[rgba(207,226,255,0.28)]">
                <span>{s.min}</span>
                <span>{s.max}</span>
              </div>
              {scientific && (
                <div className="mt-1 text-[9px] font-mono text-nova-violet/70">
                  {s.tooltip.split(".")[0]}.
                </div>
              )}
              {isHover && !scientific && (
                <div className="absolute z-20 left-0 right-0 top-full mt-1 p-2 rounded-lg bg-[rgba(8,14,28,0.95)] border border-nova-cyan/30 text-[10px] text-[rgba(207,226,255,0.85)] shadow-glow">
                  {s.tooltip}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
