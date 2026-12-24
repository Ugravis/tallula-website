import { moonPath } from "@/lib/moon";

/** The moon drawn at a given phase: 0 is new, 0.5 is full. */
export const MoonShape = ({ phase, size = 20 }: { phase: number; size?: number }) => (
  <svg viewBox="-11 -11 22 22" width={size} height={size} aria-hidden="true">
    <circle r="10" fill="currentColor" fillOpacity=".1" stroke="currentColor" strokeOpacity=".55" strokeWidth=".6" />
    <path d={moonPath(phase, 10)} fill="currentColor" />
  </svg>
);
