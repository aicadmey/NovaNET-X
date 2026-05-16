"use client";

import { useRef } from "react";
import Link from "next/link";
import LandingHero from "./components/LandingHero";
import FeaturesSection from "./components/FeaturesSection";
import ModelPipelineSection from "./components/ModelPipelineSection";
import Footer from "./components/Footer";

export default function Page() {
  const featuresRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <TopNav />
      <main className="relative z-10">
        <LandingHero
          onExplore={() =>
            featuresRef.current?.scrollIntoView({ behavior: "smooth" })
          }
        />
        <div ref={featuresRef}>
          <FeaturesSection />
        </div>
        <ModelPipelineSection />
        <Footer />
      </main>
    </>
  );
}

function TopNav() {
  return (
    <nav className="fixed top-0 inset-x-0 z-40 h-14 px-6 md:px-10 flex items-center justify-between bg-[rgba(6,10,22,0.5)] backdrop-blur-md border-b border-[rgba(120,180,255,0.06)]">
      <Link
        href="/"
        className="font-title tracking-[0.04em] text-base text-white"
      >
        NovaNET<span className="text-nova-cyan">-X</span>
      </Link>
      <Link
        href="/simulator"
        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full font-display uppercase tracking-[0.22em] text-[10px] text-white border border-nova-cyan/35 bg-nova-cyan/5 hover:bg-nova-cyan/15 hover:border-nova-cyan/60 transition"
      >
        ▶ Enter Supernova
      </Link>
    </nav>
  );
}
