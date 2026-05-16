"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect } from "react";

interface Props {
  value: number;
  decimals?: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}

export default function AnimatedNumber({
  value,
  decimals = 0,
  format,
  duration = 0.7,
  className,
}: Props) {
  const mv = useMotionValue(value);
  const display = useTransform(mv, (v) =>
    format ? format(v) : v.toFixed(decimals)
  );

  useEffect(() => {
    const controls = animate(mv, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
    });
    return controls.stop;
  }, [value, mv, duration]);

  return <motion.span className={className}>{display}</motion.span>;
}
