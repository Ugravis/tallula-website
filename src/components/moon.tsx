import { moonPath } from "@/lib/moon";

const SEAS = [[-3.4, -3.6, 3, 2.3], [2.6, -4.2, 1.9, 1.5], [4.2, -0.6, 1.5, 1.8], [-4.6, 1.2, 2.2, 3], [-1.6, 4.4, 2.3, 1.4], [1.6, 1.4, 1.7, 1]] as const;
const TILT = "rotate(-14)";

/** The moon at a given phase, 0 new and 0.5 full: a lit side with its seas, a dark side that stays visible. */
export function MoonShape({ phase, size = 20 }: { phase: number; size?: number }) {
  const lit = moonPath(phase, 10);
  const id = `lune-${Math.round(phase * 1000)}`;
  const seas = SEAS.map(([x, y, a, b]) => <ellipse key={x} cx={x} cy={y} rx={a} ry={b} />);
  return (
    <svg viewBox="-12 -12 24 24" width={size} height={size} aria-hidden="true">
      <clipPath id={id}><path d={lit} /></clipPath>
      <g transform={TILT}>
        <circle r="10" fill="var(--moon-dark)" />
        <g fill="var(--moon-sea)" opacity=".2">{seas}</g>
        <path d={lit} fill="var(--moon-lit)" />
        <g clipPath={`url(#${id})`} fill="var(--moon-sea)" opacity=".75">{seas}</g>
      </g>
      <circle r="10.4" fill="none" stroke="var(--mute)" strokeWidth=".8" />
    </svg>
  );
}
