"use client";

import { motion } from "framer-motion";

interface Annotation {
  label: string;
  // angle in radians (0 = right, π/2 = down)
  ang: number;
  // radial distance: 0=center, 1=shell, >1=outside
  r: number;
  side: "left" | "right";
  description?: string;
}

const ANNOTATIONS: Annotation[] = [
  { label: "Plasma Core", ang: Math.PI, r: 0, side: "left", description: "Hot central plasma" },
  { label: "Forward Shock", ang: -Math.PI / 2, r: 1.05, side: "right", description: "Outward-moving shock front" },
  { label: "Synchrotron Rim", ang: -Math.PI / 2.4, r: 1.0, side: "right" },
  { label: "Contact Discontinuity", ang: Math.PI / 1.4, r: 0.7, side: "left" },
  { label: "RT Finger", ang: Math.PI / 2.5, r: 0.85, side: "right", description: "Rayleigh-Taylor instability" },
  { label: "Ejecta Knot", ang: Math.PI / 6, r: 0.55, side: "right" },
  { label: "Filamentary Shell", ang: Math.PI / 1.05, r: 0.95, side: "left" },
];

interface Props {
  visible: boolean;
}

export default function AnnotationLayer({ visible }: Props) {
  if (!visible) return null;
  return (
    <motion.svg
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 w-full h-full pointer-events-none"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <defs>
        <marker
          id="anno-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 Z" fill="rgba(34,231,255,0.9)" />
        </marker>
      </defs>
      {ANNOTATIONS.map((a, i) => {
        const cx = 50;
        const cy = 50;
        const shellR = 22; // arbitrary visual fraction
        const targetX = cx + Math.cos(a.ang) * shellR * a.r;
        const targetY = cy + Math.sin(a.ang) * shellR * a.r;
        const labelX = a.side === "right" ? Math.max(targetX + 8, 70) : Math.min(targetX - 8, 30);
        const labelY = targetY;
        return (
          <motion.g
            key={a.label}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.06 }}
          >
            <line
              x1={labelX}
              y1={labelY}
              x2={targetX}
              y2={targetY}
              stroke="rgba(34,231,255,0.75)"
              strokeWidth={0.18}
              markerEnd="url(#anno-arrow)"
              vectorEffect="non-scaling-stroke"
            />
            <circle
              cx={targetX}
              cy={targetY}
              r={0.5}
              fill="rgba(34,231,255,0.9)"
            />
            <text
              x={labelX}
              y={labelY - 0.5}
              fill="rgba(207,226,255,0.92)"
              fontSize="2"
              fontFamily="JetBrains Mono, monospace"
              textAnchor={a.side === "right" ? "start" : "end"}
              style={{ letterSpacing: "0.2px", textShadow: "0 0 4px #000" }}
            >
              {a.label.toUpperCase()}
            </text>
          </motion.g>
        );
      })}
    </motion.svg>
  );
}
