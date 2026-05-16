"use client";

import { TIMELINE_OPTIONS, formatYears } from "@/lib/physics";

interface Props {
  running: boolean;
  paused: boolean;
  duration: number;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onFastForward: () => void;
  onExport: () => void;
  onFinalState: () => void;
  onDuration: (years: number) => void;
}

/**
 * Unified pill button used across the sim-control bar. Single, clean visual
 * vocabulary — all buttons share the same rhythm, only the active state and
 * the "primary" CTA differ.
 */
function CtrlBtn({
  label,
  icon,
  onClick,
  variant = "ghost",
  active,
}: {
  label: string;
  icon?: string;
  onClick: () => void;
  variant?: "primary" | "ghost" | "danger";
  active?: boolean;
}) {
  const base =
    "inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[10px] font-medium uppercase tracking-[0.2em] transition-colors whitespace-nowrap select-none";

  let style = "";
  if (variant === "primary") {
    style =
      "text-white border border-nova-cyan/40 bg-gradient-to-r from-nova-cyan/15 via-nova-violet/15 to-nova-plasma/15 hover:from-nova-cyan/25 hover:via-nova-violet/25 hover:to-nova-plasma/25 shadow-[0_0_18px_rgba(34,231,255,0.18)]";
  } else if (variant === "danger") {
    style =
      "text-nova-ember/85 border border-nova-ember/25 bg-nova-ember/4 hover:bg-nova-ember/10 hover:border-nova-ember/45";
  } else if (active) {
    style =
      "text-white border border-nova-cyan/50 bg-nova-cyan/10";
  } else {
    style =
      "text-[rgba(207,226,255,0.65)] border border-[rgba(120,180,255,0.12)] bg-transparent hover:text-white hover:border-[rgba(120,180,255,0.32)] hover:bg-[rgba(120,180,255,0.04)]";
  }

  return (
    <button onClick={onClick} className={`${base} ${style}`}>
      {icon && (
        <span
          className="text-[11px] leading-none"
          style={
            variant === "primary"
              ? { color: "#fff", textShadow: "0 0 10px rgba(34,231,255,0.7)" }
              : undefined
          }
        >
          {icon}
        </span>
      )}
      <span>{label}</span>
    </button>
  );
}

export default function SimulationControls({
  running,
  paused,
  duration,
  onStart,
  onPause,
  onReset,
  onFastForward,
  onExport,
  onFinalState,
  onDuration,
}: Props) {
  return (
    <div className="glass px-3 py-2.5 flex flex-wrap items-center gap-2 justify-between">
      <div className="flex flex-wrap items-center gap-1.5">
        <CtrlBtn
          icon="▶"
          label={running ? "Restart" : "Start"}
          onClick={onStart}
          variant="primary"
        />
        <CtrlBtn
          label={paused ? "Resume" : "Pause"}
          onClick={onPause}
          active={running && paused}
        />
        <CtrlBtn label="Reset" onClick={onReset} variant="danger" />

        <div className="w-px h-5 bg-[rgba(120,180,255,0.12)] mx-1" />

        <CtrlBtn icon="≫" label="Fast Fwd" onClick={onFastForward} />
        <CtrlBtn icon="◎" label="Snapshot" onClick={onExport} />
        <CtrlBtn icon="✦" label="Final" onClick={onFinalState} />
      </div>

      <div className="flex items-center gap-2">
        <span className="text-[9px] uppercase tracking-[0.3em] text-[rgba(207,226,255,0.4)]">
          Duration
        </span>
        <div className="relative">
          <select
            value={duration}
            onChange={(e) => onDuration(parseInt(e.target.value, 10))}
            className="appearance-none bg-[rgba(8,14,28,0.7)] border border-[rgba(120,180,255,0.16)] text-white font-mono text-[11px] tracking-[0.05em] rounded-full pl-3.5 pr-7 h-9 hover:border-nova-cyan/40 focus:outline-none focus:border-nova-cyan transition-colors cursor-pointer"
          >
            {TIMELINE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {formatYears(t)}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[rgba(207,226,255,0.5)] text-[10px]">
            ▾
          </span>
        </div>
      </div>
    </div>
  );
}
