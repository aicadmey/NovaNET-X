"use client";

import { useEffect } from "react";
import SimulatorDashboard from "../components/SimulatorDashboard";

export default function SimulatorPage() {
  // Lock body scroll while on the simulator route.
  useEffect(() => {
    document.body.classList.add("no-scroll");
    return () => {
      document.body.classList.remove("no-scroll");
    };
  }, []);

  return (
    <main className="fixed inset-0 z-10">
      <SimulatorDashboard />
    </main>
  );
}
