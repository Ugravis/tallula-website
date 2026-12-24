"use client";
import { useRef } from "react";
import { useParallax } from "@/lib/parallax";
import css from "./layers.module.css";
import { Themed } from "./themed";

export type Sheet = {
  name: string;
  /** How far the sheet strays with the pointer, in pixels. Near sheets move more. */
  near: number;
  /** How far it lags behind the scroll, in pixels per screen. Far sheets lag more. */
  far?: number;
  alt?: string;
  eager?: boolean;
  over?: React.ReactNode;
};
type Props = { sheets: Sheet[]; ratio: [number, number]; widths: number[]; sizes: string; className?: string; children?: React.ReactNode };

/** Sheets of cut paper, one behind the other. */
export function Layers({ sheets, ratio, widths, sizes, className = "", children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useParallax(ref);
  return (
    <div ref={ref} className={`${css.stage} ${className}`} style={{ aspectRatio: `${ratio[0]} / ${ratio[1]}` }}>
      {sheets.map((s, i) => (
        <div key={s.name} className={css.sheet} style={{ "--near": s.near, "--far": s.far ?? 0, "--i": i } as React.CSSProperties}>
          <Themed name={s.name} alt={s.alt ?? ""} sizes={sizes} widths={widths} ratio={ratio} eager={s.eager} />
          {s.over}
        </div>
      ))}
      {children}
    </div>
  );
}
