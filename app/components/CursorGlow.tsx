"use client";

import { useEffect } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

export default function CursorGlow() {
  const mx = useMotionValue(-1000);
  const my = useMotionValue(-1000);
  const sx = useSpring(mx, { stiffness: 70, damping: 22, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 70, damping: 22, mass: 0.6 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      mx.set(e.clientX);
      my.set(e.clientY);
    };
    const onLeave = () => {
      mx.set(-1000);
      my.set(-1000);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
    };
  }, [mx, my]);

  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed z-0 rounded-full mix-blend-screen"
        style={{
          x: sx,
          y: sy,
          width: 560,
          height: 560,
          marginLeft: -280,
          marginTop: -280,
          background:
            "radial-gradient(circle, rgba(34,231,255,0.16), rgba(155,92,255,0.08) 38%, rgba(0,0,0,0) 70%)",
          filter: "blur(34px)",
        }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none fixed z-0 rounded-full mix-blend-screen"
        style={{
          x: mx,
          y: my,
          width: 180,
          height: 180,
          marginLeft: -90,
          marginTop: -90,
          background:
            "radial-gradient(circle, rgba(255,255,255,0.10), rgba(155,92,255,0.06) 40%, rgba(0,0,0,0) 70%)",
          filter: "blur(14px)",
        }}
      />
    </>
  );
}
