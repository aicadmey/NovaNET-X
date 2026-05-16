"use client";

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type HTMLMotionProps,
} from "framer-motion";
import { forwardRef, type PropsWithChildren } from "react";

interface Props extends HTMLMotionProps<"div"> {
  maxTilt?: number;
  glare?: boolean;
}

const TiltCard = forwardRef<HTMLDivElement, PropsWithChildren<Props>>(
  function TiltCard(
    { children, className, maxTilt = 5, glare = true, style, ...rest },
    ref
  ) {
    const mx = useMotionValue(0);
    const my = useMotionValue(0);
    const rotX = useSpring(useTransform(my, [-0.5, 0.5], [maxTilt, -maxTilt]), {
      stiffness: 220,
      damping: 22,
    });
    const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-maxTilt, maxTilt]), {
      stiffness: 220,
      damping: 22,
    });
    const glareX = useTransform(mx, [-0.5, 0.5], ["0%", "100%"]);
    const glareY = useTransform(my, [-0.5, 0.5], ["0%", "100%"]);

    return (
      <motion.div
        ref={ref}
        className={className}
        style={{
          rotateX: rotX,
          rotateY: rotY,
          transformPerspective: 900,
          transformStyle: "preserve-3d",
          ...style,
        }}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width - 0.5);
          my.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onMouseLeave={() => {
          mx.set(0);
          my.set(0);
        }}
        {...rest}
      >
        {children}
        {glare && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-50"
            style={{
              background: useTransform(
                [glareX, glareY] as any,
                ([x, y]: any) =>
                  `radial-gradient(circle at ${x} ${y}, rgba(255,255,255,0.18), rgba(255,255,255,0) 50%)`
              ),
              mixBlendMode: "screen",
            }}
          />
        )}
      </motion.div>
    );
  }
);

export default TiltCard;
