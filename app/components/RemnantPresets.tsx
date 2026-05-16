"use client";

import { motion } from "framer-motion";
import { REMNANT_PRESETS, type RemnantPreset } from "@/lib/presets";

interface Props {
  active: string | null;
  onSelect: (p: RemnantPreset) => void;
  embedded?: boolean;
}

function MiniRemnant({ accent }: { accent: string }) {
  return (
    <div className="relative w-12 h-12 rounded-full overflow-hidden bg-[#02030a] shrink-0">
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(circle at center, ${accent} 0%, ${accent}99 20%, ${accent}33 50%, transparent 75%)`,
          filter: "blur(1px)",
        }}
      />
      <div
        className="absolute inset-[35%] rounded-full bg-white"
        style={{ boxShadow: `0 0 12px 2px ${accent}` }}
      />
      <div
        className="absolute inset-[5%] rounded-full border opacity-60"
        style={{ borderColor: accent }}
      />
    </div>
  );
}

export default function RemnantPresets({ active, onSelect, embedded }: Props) {
  return (
    <div className={embedded ? "" : "glass p-5"}>
      {!embedded && (
        <h3 className="font-display text-[10px] uppercase tracking-[0.28em] text-[rgba(207,226,255,0.7)] mb-4">
          Famous Remnants
        </h3>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {REMNANT_PRESETS.map((p) => {
          const isActive = active === p.key;
          return (
            <motion.button
              key={p.key}
              onClick={() => onSelect(p)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className={`relative p-3 rounded-lg border text-left transition-colors ${
                isActive
                  ? "border-nova-cyan/50 bg-nova-cyan/5"
                  : "border-[rgba(120,180,255,0.1)] bg-[rgba(8,14,28,0.4)] hover:border-[rgba(120,180,255,0.25)]"
              }`}
              style={{
                boxShadow: isActive ? `0 0 24px ${p.accent}33` : undefined,
              }}
            >
              <div className="flex items-center gap-3">
                <MiniRemnant accent={p.accent} />
                <div className="min-w-0">
                  <div className="font-display text-[11px] uppercase tracking-[0.2em] text-white truncate">
                    {p.name}
                  </div>
                  <div className="text-[9px] text-[rgba(207,226,255,0.6)] mt-0.5">
                    {p.ageYears.toLocaleString()} yr
                  </div>
                </div>
              </div>
              <div className="text-[10px] mt-2 text-[rgba(207,226,255,0.45)] leading-snug line-clamp-2">
                {p.description}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
