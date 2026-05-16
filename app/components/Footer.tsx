"use client";

import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative max-w-7xl mx-auto px-6 lg:px-10 py-12 border-t border-[rgba(120,180,255,0.08)] mt-8">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="font-title text-lg tracking-[0.04em] text-white">
            NovaNET<span className="text-nova-cyan">-X</span>
          </div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[rgba(207,226,255,0.45)] mt-1">
            Predictive Supernova Remnant Evolution System
          </div>
        </div>
        <Link
          href="/simulator"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-display uppercase tracking-[0.22em] text-[11px] text-white border border-nova-cyan/35 bg-nova-cyan/5 hover:bg-nova-cyan/15 hover:border-nova-cyan/60 transition"
        >
          ▶ Enter Supernova
        </Link>
      </div>
      <div className="mt-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-[11px] text-[rgba(207,226,255,0.45)]">
        <div className="italic">
          “From cosmic explosion to fading remnant — simulate the life cycle of
          stellar death.”
        </div>
        <div className="font-display uppercase tracking-[0.25em] text-[10px] text-nova-cyan/65 shrink-0">
          Created by AI Cadmey
        </div>
      </div>
    </footer>
  );
}
