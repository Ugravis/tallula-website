import { moonPath } from "@/lib/moon";

const SEAS = [[-28, -34, 24, 20], [6, -40, 17, 14], [26, -22, 15, 13], [38, -4, 11, 15], [-46, 2, 26, 34], [-26, 34, 20, 13], [44, -34, 8, 7], [12, 8, 16, 9]] as const;

/** Tonight's moon, with its seas and the faint light the earth sends back on the dark side. */
export function RealMoon({ phase, label }: { phase: number; label: string }) {
  return (
    <svg viewBox="-110 -110 220 220" role="img" aria-label={label}>
      <defs>
        <radialGradient id="mg" cx=".42" cy=".4" r=".62"><stop stopColor="#fbfaf4" /><stop offset=".7" stopColor="#d9dbe0" /><stop offset="1" stopColor="#9aa3b5" /></radialGradient>
        <filter id="mr" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="5" seed="8" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 .1  0 0 0 0 .12  0 0 0 0 .2  1.6 0 0 0 -.62" result="s" />
          <feComposite in="s" in2="SourceGraphic" operator="in" result="t" /><feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="t" /></feMerge>
        </filter>
        <filter id="mb"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="3" /><feDisplacementMap in="SourceGraphic" scale="16" /><feGaussianBlur stdDeviation="2.6" /></filter>
        <filter id="ms" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" /></filter>
        <mask id="mm"><path d={moonPath(phase, 101)} fill="#fff" filter="url(#ms)" /><circle r="100" fill="#fff" opacity=".055" /></mask>
        <clipPath id="mc"><circle r="100" /></clipPath>
      </defs>
      <circle r="100" fill="#0a0f1c" />
      <g mask="url(#mm)" clipPath="url(#mc)">
        <circle r="100" fill="url(#mg)" filter="url(#mr)" />
        <g fill="#69738c" opacity=".55" filter="url(#mb)">{SEAS.map(([x, y, a, b]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={a} ry={b} />)}</g>
        <g fill="#fff" opacity=".5" filter="url(#ms)"><circle cx="-8" cy="68" r="5" /><circle cx="-34" cy="-8" r="4" /><circle cx="-60" cy="-22" r="3" /></g>
      </g>
      <circle r="100" fill="none" stroke="#c9d6ee" strokeOpacity=".22" />
    </svg>
  );
}
