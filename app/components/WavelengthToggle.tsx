"use client";

import { motion } from "framer-motion";
import { WAVELENGTHS, type Wavelength } from "@/lib/presets";

interface Props {
  value: Wavelength;
  onChange: (w: Wavelength) => void;
}

export default function WavelengthToggle({ value, onChange }: Props) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-md bg-[rgba(120,180,255,0.04)] border border-[rgba(120,180,255,0.1)] p-0.5">
      {WAVELENGTHS.map((w) => {
        const active = value === w.key;
        return (
          <button
            key={w.key}
            onClick={() => onChange(w.key)}
            className={`relative px-2.5 py-1 rounded-[5px] font-display uppercase tracking-[0.18em] text-[10px] transition ${
              active ? "text-white" : "text-[rgba(207,226,255,0.5)] hover:text-white"
            }`}
            title={w.description}
          >
            {active && (
              <motion.span
                layoutId="wavelength-pill"
                className="absolute inset-0 rounded-[5px]"
                style={{
                  background: "rgba(34,231,255,0.15)",
                  boxShadow: "inset 0 0 0 1px rgba(34,231,255,0.4)",
                }}
                transition={{ type: "spring", stiffness: 320, damping: 28 }}
              />
            )}
            <span className="relative z-10">{w.short}</span>
          </button>
        );
      })}
    </div>
  );
}
