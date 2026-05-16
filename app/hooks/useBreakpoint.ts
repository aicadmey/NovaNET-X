"use client";

import { useEffect, useState } from "react";

export type Breakpoint = "mobile" | "tablet" | "desktop";

/**
 * Reports the current viewport size class. Updates on window resize.
 *   mobile   < 768px
 *   tablet   768..1279px
 *   desktop  >= 1280px
 */
export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>("desktop");
  useEffect(() => {
    const compute = () => {
      const w = window.innerWidth;
      if (w < 768) return "mobile";
      if (w < 1280) return "tablet";
      return "desktop";
    };
    const update = () => setBp(compute());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return bp;
}
