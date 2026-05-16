"use client";

import { useEffect, useRef } from "react";

/**
 * Maintains a single hidden canvas that mirrors `getA()` — or, when `compare`
 * is true and `getB()` returns a canvas, draws A and B side-by-side onto it
 * each frame. The returned canvas is what should be fed to MediaRecorder so a
 * single video stream can carry the comparison view.
 *
 * The RAF loop is idempotent and cheap: just two `drawImage` calls per frame.
 */
export function useCompositeCanvas(
  getA: () => HTMLCanvasElement | null,
  getB: () => HTMLCanvasElement | null,
  compare: boolean
) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef(0);
  const compareRef = useRef(compare);
  compareRef.current = compare;

  // Allocate the composite canvas once.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const c = document.createElement("canvas");
    c.width = 1;
    c.height = 1;
    ref.current = c;
    return () => {
      ref.current = null;
    };
  }, []);

  // Continuously copy A (and B when compare) onto the composite.
  useEffect(() => {
    const tick = () => {
      const composite = ref.current;
      if (composite) {
        const a = getA();
        const b = compareRef.current ? getB() : null;
        if (a) {
          if (b) {
            // Side-by-side at A's resolution. Add a thin cyan divider.
            const w = a.width;
            const h = a.height;
            const totalW = w * 2 + 4; // 4px divider
            if (composite.width !== totalW) composite.width = totalW;
            if (composite.height !== h) composite.height = h;
            const ctx = composite.getContext("2d");
            if (ctx) {
              ctx.fillStyle = "#02030a";
              ctx.fillRect(0, 0, totalW, h);
              ctx.drawImage(a, 0, 0, w, h);
              // Draw B scaled to A's dimensions so the comparison is fair
              ctx.drawImage(b, 0, 0, b.width, b.height, w + 4, 0, w, h);
              ctx.fillStyle = "rgba(34,231,255,0.4)";
              ctx.fillRect(w + 1, 0, 2, h);
            } else {
              if (composite.width !== a.width) composite.width = a.width;
              if (composite.height !== a.height) composite.height = a.height;
            }
          } else {
            if (composite.width !== a.width) composite.width = a.width;
            if (composite.height !== a.height) composite.height = a.height;
            const ctx = composite.getContext("2d");
            ctx?.drawImage(a, 0, 0);
          }
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [getA, getB]);

  return ref;
}
