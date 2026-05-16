"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState, type ReactNode } from "react";

export interface Tab {
  key: string;
  label: string;
  badge?: string;
  content: ReactNode;
}

interface Props {
  tabs: Tab[];
  initial?: string;
  className?: string;
}

export default function TabPanel({ tabs, initial, className }: Props) {
  const [active, setActive] = useState(initial ?? tabs[0]?.key);
  const current = tabs.find((t) => t.key === active) ?? tabs[0];

  return (
    <div className={`glass h-full flex flex-col min-h-0 overflow-hidden ${className ?? ""}`}>
      <div className="flex items-center gap-1 px-2 py-1.5 border-b border-[rgba(120,180,255,0.12)] overflow-x-auto shrink-0">
        {tabs.map((t) => {
          const isActive = t.key === active;
          return (
            <button
              key={t.key}
              onClick={() => setActive(t.key)}
              className={`relative px-3 py-1.5 rounded-md font-display uppercase tracking-[0.2em] text-[10px] transition shrink-0 ${
                isActive
                  ? "text-white"
                  : "text-[rgba(207,226,255,0.55)] hover:text-white"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId={`tab-active-${tabs[0]?.key}`}
                  className="absolute inset-0 rounded-md"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(34,231,255,0.18), rgba(155,92,255,0.18))",
                    boxShadow: "0 0 14px rgba(34,231,255,0.3)",
                  }}
                  transition={{ type: "spring", stiffness: 260, damping: 26 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {t.label}
                {t.badge && (
                  <span className="text-[8px] px-1 rounded-full bg-nova-cyan/15 text-nova-cyan border border-nova-cyan/30">
                    {t.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 min-h-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={current?.key}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="w-full"
          >
            {current?.content}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
