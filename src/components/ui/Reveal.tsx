// components/ui/Reveal.tsx
"use client";
import React, { useEffect, useRef, useState } from "react";

export default function Reveal({ children, delay = 0, y = 12 }:{
  children: React.ReactNode; delay?: number; y?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Respect reduced motion
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) { setVisible(true); return; }

    const obs = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setVisible(true);
    }, { rootMargin: "0px 0px -15% 0px", threshold: 0.05 });

    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}s`, transform: visible ? "translateY(0)" : `translateY(${y}px)` }}
      className={`transition-all duration-500 ease-out will-change-transform
        ${visible ? "opacity-100" : "opacity-0"}`}
    >
      {children}
    </div>
  );
}
