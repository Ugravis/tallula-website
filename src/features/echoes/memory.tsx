type Shape = [cx: number, cy: number, rx: number, ry: number, color: string, turn?: number];
/** Each work reduced to what memory keeps: a ground, a few masses of colour, no line. */
const WORKS: Record<string, { ground: [string, string]; shapes: Shape[]; grain: number }> = {
  nattier: { ground: ["#6f7f92", "#39424f"], grain: 14, shapes: [[50, 118, 46, 40, "#7d9dc4"], [34, 122, 22, 30, "#c9d8e6", 20], [70, 126, 24, 26, "#3f6496", -20], [50, 78, 19, 20, "#efd3c1"], [50, 46, 14, 19, "#f4dccb"], [50, 28, 17, 12, "#cfc8bd"], [45, 50, 4, 3, "#dd9d8f"], [56, 50, 4, 3, "#dd9d8f"], [66, 84, 7, 5, "#d98a95"]] },
  renoir: { ground: ["#4f6b35", "#8aa354"], grain: 26, shapes: [[20, 30, 26, 24, "#a9bb63"], [80, 24, 24, 26, "#3d5a2c"], [84, 80, 20, 34, "#6f8c45"], [50, 112, 34, 30, "#e9e4da"], [50, 122, 30, 20, "#c25a4a"], [50, 48, 24, 28, "#3a2418"], [50, 52, 14, 18, "#eebfa3"], [32, 74, 9, 24, "#2f1c13", 8], [68, 74, 9, 24, "#2f1c13", -8], [50, 40, 15, 4, "#b8402f"]] },
  lempicka: { ground: ["#dfe8f1", "#7f9bbd"], grain: 6, shapes: [[16, 40, 24, 34, "#f6fafc", 24], [84, 52, 26, 40, "#5877a3", -22], [50, 116, 46, 38, "#c4131c"], [30, 104, 16, 34, "#7f0a13", 14], [66, 108, 14, 32, "#ea3b34", -12], [52, 48, 17, 22, "#eec4a4", -14], [44, 34, 16, 13, "#c98a35", -20], [60, 42, 5, 3, "#33424f", -14], [54, 60, 6, 3, "#b01620", -14]] },
  cocteau: { ground: ["#0c0c0e", "#24242a"], grain: 18, shapes: [[50, 132, 60, 14, "#3b3b42"], [18, 40, 5, 9, "#fdf6dc"], [18, 40, 16, 20, "#77715f"], [82, 34, 5, 9, "#fdf6dc"], [82, 34, 16, 20, "#77715f"], [38, 92, 17, 38, "#d9d8d6"], [38, 50, 9, 11, "#eceae6"], [68, 88, 20, 42, "#17171a"], [68, 46, 14, 16, "#4a4642"], [68, 64, 13, 6, "#aeaaa2"]] },
  parc: { ground: ["#0d1322", "#1f2d4d"], grain: 12, shapes: [[50, 24, 50, 24, "#33466f"], [50, 132, 56, 12, "#4a5f8c"], [46, 76, 8, 34, "#e9e6e0", -10], [58, 62, 28, 7, "#f4f1ea", 26], [78, 84, 20, 4, "#dcd8d0", 40], [48, 36, 7, 8, "#d8b195"], [55, 34, 7, 8, "#ecc9ae"], [38, 110, 5, 20, "#c9c6c2", 12]] },
  sirene: { ground: ["#0e3b4a", "#05161f"], grain: 34, shapes: [[50, 12, 60, 14, "#8fd0cf"], [24, 44, 9, 34, "#1f7480", 22], [78, 58, 10, 44, "#185a68", -16], [50, 74, 15, 32, "#3f9a96", 12], [52, 48, 10, 13, "#d9d0bd"], [46, 34, 17, 12, "#a24b2c", -20], [36, 104, 7, 7, "#e4f7f2"], [62, 116, 5, 5, "#e4f7f2"], [56, 98, 3, 3, "#ffffff"], [30, 122, 11, 4, "#cdeee8"]] },
  matrix: { ground: ["#020603", "#06210f"], grain: 10, shapes: [[20, 60, 3, 60, "#0f8a3c"], [38, 40, 2, 44, "#35e06d"], [52, 84, 3, 50, "#0b6a2d"], [70, 50, 2, 56, "#2bc45d"], [86, 76, 3, 60, "#0f8a3c"], [50, 108, 28, 8, "#d8d6c4"], [42, 102, 9, 5, "#a86a2c"], [58, 103, 9, 5, "#8f5520"], [50, 98, 9, 5, "#b97a37"]] },
  griffes: { ground: ["#2b0e0b", "#0b0505"], grain: 20, shapes: [[74, 40, 26, 44, "#7a1d14"], [50, 60, 60, 7, "#8c2016"], [50, 84, 60, 7, "#2c5a35"], [50, 108, 60, 7, "#8c2016"], [30, 62, 2, 44, "#f3ead9", 18], [42, 60, 2, 48, "#f3ead9", 18], [54, 60, 2, 48, "#f3ead9", 18], [66, 64, 2, 42, "#f3ead9", 18]] },
  peterpan: { ground: ["#1c2b5a", "#0a1230"], grain: 14, shapes: [[76, 24, 13, 13, "#f7efd2"], [76, 24, 26, 26, "#4b5f9c"], [26, 116, 34, 22, "#121a3a"], [48, 70, 9, 18, "#4f7d3f", 34], [58, 52, 7, 7, "#e2b48f"], [36, 86, 13, 5, "#4f7d3f", -30], [24, 98, 9, 24, "#060a1c", 34], [40, 126, 7, 3, "#ffd98a"], [70, 130, 6, 3, "#ffd98a"]] },
};

export function Memory({ id }: { id: string }) {
  const w = WORKS[id]!;
  return (
    <svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`g-${id}`} x1="0" y1="0" x2=".3" y2="1"><stop stopColor={w.ground[0]} /><stop offset="1" stopColor={w.ground[1]} /></linearGradient>
        <filter id={`f-${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".045 .06" numOctaves="4" seed={id.length * 7} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={w.grain} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation="2.4" result="b" />
          <feTurbulence type="fractalNoise" baseFrequency=".5 .9" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .55 0 0 0 -.2" result="c" />
          <feBlend in="c" in2="b" mode="soft-light" />
        </filter>
      </defs>
      <rect width="100" height="140" fill={`url(#g-${id})`} />
      <g filter={`url(#f-${id})`}>{w.shapes.map(([cx, cy, rx, ry, c, r = 0], i) => <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={c} transform={`rotate(${r} ${cx} ${cy})`} />)}</g>
    </svg>
  );
}
