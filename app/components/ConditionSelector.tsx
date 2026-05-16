"use client";

import { ENVIRONMENTS, MORPHOLOGIES } from "@/lib/physics";
import type { EnvironmentKey, MorphologyKey } from "@/lib/types";

interface Props {
  environment: EnvironmentKey | null;
  morphology: MorphologyKey | null;
  onEnvironment: (e: EnvironmentKey | null) => void;
  onMorphology: (m: MorphologyKey | null) => void;
  embedded?: boolean;
}

export default function ConditionSelector({
  environment,
  morphology,
  onEnvironment,
  onMorphology,
  embedded,
}: Props) {
  return (
    <div className={embedded ? "" : "glass p-5"}>
      {!embedded && (
        <h3 className="font-display text-[10px] uppercase tracking-[0.28em] text-[rgba(207,226,255,0.7)] mb-4">
          Conditions
        </h3>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <div className="text-[9px] uppercase tracking-[0.22em] text-[rgba(207,226,255,0.45)] mb-2">
            Environment
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ENVIRONMENTS.map((e) => {
              const active = environment === e.key;
              return (
                <button
                  key={e.key}
                  onClick={() => onEnvironment(active ? null : e.key)}
                  className={`text-left p-2.5 rounded-lg border transition-colors ${
                    active
                      ? "border-nova-cyan/50 bg-nova-cyan/8"
                      : "border-[rgba(120,180,255,0.1)] bg-[rgba(8,14,28,0.4)] hover:border-[rgba(120,180,255,0.25)]"
                  }`}
                >
                  <div className="font-display text-[10px] tracking-[0.18em] uppercase text-[rgba(207,226,255,0.9)]">
                    {e.name}
                  </div>
                  <div className="text-[9px] mt-1 text-[rgba(207,226,255,0.4)] leading-snug line-clamp-2">
                    {e.description}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[9px] uppercase tracking-[0.22em] text-[rgba(207,226,255,0.45)] mb-2">
            Morphology
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {MORPHOLOGIES.map((m) => {
              const active = morphology === m.key;
              return (
                <button
                  key={m.key}
                  onClick={() => onMorphology(active ? null : m.key)}
                  className={`text-left p-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? "border-nova-plasma/50 bg-nova-plasma/8"
                      : "border-[rgba(120,180,255,0.1)] bg-[rgba(8,14,28,0.4)] hover:border-[rgba(120,180,255,0.25)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-display text-[10px] tracking-[0.18em] uppercase text-[rgba(207,226,255,0.9)]">
                      {m.name}
                    </div>
                    <div className="text-[9px] mt-0.5 text-[rgba(207,226,255,0.4)] leading-snug line-clamp-1">
                      {m.description}
                    </div>
                  </div>
                  <div
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      active ? "bg-nova-plasma" : "bg-[rgba(120,180,255,0.15)]"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
