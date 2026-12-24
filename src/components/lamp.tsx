"use client";
import { useRef } from "react";
import css from "./lamp.module.css";

/** A picture in the dark: the pointer carries the light. Without a pointer the light waits in the middle. */
export function Lamp({ children, className = "", of }: { children: React.ReactNode; className?: string; of?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const b = ref.current!.getBoundingClientRect();
    ref.current!.style.setProperty("--x", `${((e.clientX - b.left) / b.width) * 100}%`);
    ref.current!.style.setProperty("--y", `${((e.clientY - b.top) / b.height) * 100}%`);
  };
  return <div ref={ref} data-of={of} className={`${css.lamp} ${className}`} onPointerMove={move}>{children}</div>;
}
