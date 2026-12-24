// Paper stained glass: openings cut in a dark sheet, coloured tissue behind, light through it.
// Everything is drawn on a transparent ground, so the page itself is the sheet of paper.
export const n = (v) => +v.toFixed(1);
let seed = 5;
export const reseed = (s) => void (seed = s);
export const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const U = (a, b) => a + (b - a) * R();
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v * (1 - t) + hex(b)[i] * t).toString(16).padStart(2, "0")).join("");
export const at = (stops, t) => { const k = Math.min(0.999, Math.max(0, t)) * (stops.length - 1), i = Math.floor(k); return stops.length < 2 ? stops[0] : mix(stops[i], stops[i + 1], k - i); };
export const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const MOODS = {
  nuit: { paper: "#05070d", ink: "#05040c", edge: "#8d93e6", town: ["#1a1a44", "#0c0c22"], lamp: ["#ffcf70", "#ff9f4d"], shadow: 0.85, bloom: 0.5, fold: [0.75, 0.66],
    sky: ["#fff4d0", "#ffdc8c", "#ffab68", "#f56d86", "#bd57c2", "#7449d6", "#3c55d2", "#2447a8", "#1a357c"], tiles: ["#6a50d8", "#4a4cc8", "#2f47ab", "#213683"], leaf: ["#2fa08a", "#1f7f86", "#57b98a"], petals: ["#a97bf0", "#d3aeff", "#8a5de0"] },
  aube: { paper: "#ece4f1", ink: "#21163a", edge: "#ffffff", town: ["#a08dc6", "#5f4a8c"], lamp: ["#fff0b0", "#ffe08a"], shadow: 0.3, bloom: 0.22, fold: [0.42, 0.82],
    sky: ["#fffdf0", "#ffeb9c", "#ffc27d", "#ff9399", "#e883c8", "#ae8ff0", "#7fa8f5", "#7dcbe8", "#9adfcf"], tiles: ["#d98bd0", "#b08bea", "#8ea6f2", "#8ccbea"], leaf: ["#58b893", "#3f9f92", "#8ccf9d"], petals: ["#9a6be0", "#c39cf5", "#7c50cf"] },
};

export const defs = (m, W, H, k = 1) => {
  const box = `filterUnits="userSpaceOnUse" x="${-W}" y="${-H}" width="${2 * W}" height="${2 * H}" color-interpolation-filters="sRGB"`;
  const grey = (a, b) => `<feColorMatrix values="${a} 0 0 0 ${b} ${a} 0 0 0 ${b} ${a} 0 0 0 ${b} 0 0 0 0 1"`;
  return `<filter id="glass" ${box}><feTurbulence type="fractalNoise" baseFrequency="${n(100 * 0.014 / k) / 100} ${n(100 * 0.03 / k) / 100}" numOctaves="3" seed="8"/>${grey(...m.fold)} result="n"/><feBlend in="SourceGraphic" in2="n" mode="multiply" result="m"/><feComposite in="m" in2="SourceAlpha" operator="in" result="m"/>
<feFlood flood-color="#05030f" flood-opacity="${m.shadow * 0.7}"/><feComposite in2="SourceAlpha" operator="out"/><feGaussianBlur stdDeviation="${1.6 * k}"/><feOffset dx="${1.6 * k}" dy="${2.8 * k}"/><feComposite in2="SourceAlpha" operator="in" result="s"/>
<feGaussianBlur in="SourceGraphic" stdDeviation="${20 * k}"/><feComponentTransfer result="b"><feFuncA type="linear" slope="${m.bloom * 0.8}"/></feComponentTransfer><feMerge><feMergeNode in="b"/><feMergeNode in="m"/><feMergeNode in="s"/></feMerge></filter>
<filter id="sheet" ${box}><feTurbulence type="fractalNoise" baseFrequency=".6 .45" numOctaves="3" seed="4" result="n"/><feDiffuseLighting in="n" surfaceScale=".5" lighting-color="#fff"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting><feComposite in="SourceGraphic" operator="arithmetic" k1="1.12" result="p"/><feComposite in="p" in2="SourceAlpha" operator="in" result="p"/>
<feOffset in="SourceAlpha" dx="${1.3 * k}" dy="${1.7 * k}" result="o"/><feFlood flood-color="${m.edge}" flood-opacity=".5"/><feComposite in2="SourceAlpha" operator="in"/><feComposite in2="o" operator="out" result="e"/>
<feDropShadow in="SourceAlpha" dx="${3 * k}" dy="${8 * k}" stdDeviation="${7 * k}" flood-color="#05030f" flood-opacity="${m.shadow * 0.8}" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="p"/><feMergeNode in="e"/></feMerge></filter>`;
};
export const glass = (x) => `<g filter="url(#glass)">${x}</g>`;
export const sheet = (x, fill) => `<g filter="url(#sheet)"${fill ? ` fill="${fill}"` : ""}>${x}</g>`;
export const move = (x, y, s, a, inner) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${a}) scale(${s})">${inner}</g>`;
export const svg = (m, W, H, body, k) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs(m, W, H, k)}</defs>${body}</svg>`;

/** Rings of panes around a centre. `gap(r, x, y)` is the paper left between two panes; past a point the pane is gone. */
export function rings({ x, y, radii, count, stops, gap, wob = 0.022, jit = 0.08, s = 123 }) {
  reseed(s);
  let o = "";
  const P = (r, a) => { const q = r * (1 + wob * Math.sin(a * 3 + r * 0.011) + wob * 0.6 * Math.sin(a * 5 - r * 0.02)); return `${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`; };
  for (let k = 0; k < radii.length - 1; k++) {
    const m = count(k), cut = Array.from({ length: m }, (_, i) => ((i + U(-0.2, 0.2) + (k % 2) / 2) / m) * 6.2832);
    for (let i = 0; i < m; i++) {
      let [a, b] = [cut[i], i + 1 < m ? cut[i + 1] : cut[0] + 6.2832];
      const c = (a + b) / 2, mid = (radii[k] + radii[k + 1]) / 2, t = k / Math.max(1, radii.length - 2) + U(-jit, jit);
      const g = gap(mid, x + Math.cos(c) * mid, y + Math.sin(c) * mid) / 2;
      const [r, q] = [radii[k] + g, radii[k + 1] - g];
      if (q - r < 3 || (b - a) * r - 2 * g < 4) continue;
      const [ia, ib, oa, ob] = [a + g / r, b - g / r, a + g / q, b - g / q];
      o += `<path fill="${at(stops, t)}" d="M${P(r, ia)}Q${P(r / Math.cos((ib - ia) / 2) ** 0.5, c)} ${P(r, ib)}L${P(q, ob)}Q${P(q / Math.cos((ob - oa) / 2) ** 0.9, c)} ${P(q, oa)}Z"/>`;
    }
  }
  return o;
}

/** Irregular panes filling a box: the cells of scattered points, each drawn back by half the gap. */
export function shards([x0, y0, x1, y1], size, gap, color, s = 1, squash = 1) {
  reseed(s * 7919 + 3);
  const nx = Math.max(1, Math.round((x1 - x0) / size)), ny = Math.max(1, Math.round((y1 - y0) / (size * squash)));
  const pts = [];
  for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) pts.push([x0 + ((i + 0.5 + U(-0.36, 0.36)) / nx) * (x1 - x0), y0 + ((j + 0.5 + U(-0.36, 0.36)) / ny) * (y1 - y0)]);
  let o = "";
  for (const p of pts) {
    let poly = [[x0 - size, y0 - size], [x1 + size, y0 - size], [x1 + size, y1 + size], [x0 - size, y1 + size]];
    for (const q of pts) {
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]], d = Math.hypot(dx, dy);
      if (!d || d > size * 3.2) continue;
      const side = (v) => ((v[0] - p[0]) * dx + (v[1] - p[1]) * dy) / d - d / 2 + gap / 2;
      poly = poly.flatMap((v, i) => { const w = poly[(i + 1) % poly.length], [a, b] = [side(v), side(w)]; const cut = [v[0] + ((w[0] - v[0]) * a) / (a - b), v[1] + ((w[1] - v[1]) * a) / (a - b)]; return a <= 0 ? (b <= 0 ? [v] : [v, cut]) : b <= 0 ? [cut] : []; });
    }
    if (poly.length > 2) o += `<path fill="${typeof color === "function" ? color(...p) : at(color, R())}" d="M${poly.map((v) => `${n(v[0])} ${n(v[1])}`).join("L")}Z"/>`;
  }
  return o;
}
let clip = 0;
/** A shape cut in paper and glazed: panes inside, a rim of paper around. */
export function glazed(m, d, box, { size = 60, gap = 7, rim = 16, colors, s = 1, squash = 1, ink = m.ink }) {
  const id = `c${++clip}`;
  return sheet(`<path d="${d}" fill="${ink}" stroke="${ink}" stroke-width="${rim}" stroke-linejoin="round"/>`) + `<clipPath id="${id}"><path d="${d}"/></clipPath>` + glass(`<g clip-path="url(#${id})">${shards(box, size, gap, colors, s, squash)}</g>`);
}
export const smooth = (p) => { let d = ""; const N = p.length; for (let i = 0; i < N; i++) { const a = p[(i - 1 + N) % N], b = p[i], c = p[(i + 1) % N], e = p[(i + 2) % N]; if (!i) d += `M${n(b[0])} ${n(b[1])}`; d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`; } return d + "Z"; };
export const blob = (x, y, r, k = 0.05, m = 14) => smooth(Array.from({ length: m }, (_, i) => { const a = (i / m) * 6.283, q = r * (1 + U(-k, k)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
export const disc = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
export const arch = ([x, y, w, h]) => `M${n(x)} ${n(y + h)}V${n(y + w * 0.4)}Q${n(x + w / 2)} ${n(y - w * 0.3)} ${n(x + w)} ${n(y + w * 0.4)}V${n(y + h)}Z`;

/** Houses side by side. `tall(x)` between 0 and 1 lowers them where the picture must fade. */
export function town({ x0, x1, y, lo, hi, w0, w1, s, tall = () => 1, floor }) {
  reseed(s);
  let x = x0, d = `M${x0} ${floor}`;
  const ground = y;
  const win = [], tops = [];
  while (x < x1) {
    const w = U(w0, w1), k = tall(x + w / 2), h = U(lo, hi) * k;
    y = ground + (1 - k) * (floor - ground);
    if (R() < 0.58) {
      const c = x + w * 0.66, q = h * 0.34 * (tall(x) > 0.2 ? 1 : 0);
      d += `L${n(x)} ${n(y - h * 0.45)}L${n(x + w / 2)} ${n(y - h)}L${n(c)} ${n(y - h * 0.824)}L${n(c)} ${n(y - h * 0.824 - q)}L${n(c + w * 0.12)} ${n(y - h * 0.824 - q)}L${n(c + w * 0.12)} ${n(y - h * 0.69)}L${n(x + w)} ${n(y - h * 0.45)}`;
      if (q > 8) tops.push([c + w * 0.06, y - h * 0.824 - q]);
    } else d += `L${n(x + w * 0.09)} ${n(y - h * 0.8)}L${n(x + w * 0.91)} ${n(y - h * 0.8)}L${n(x + w)} ${n(y - h * 0.4)}`;
    for (let i = 0; i < 2; i++) if (R() < 0.6 && h > lo * 0.7) win.push([x + w * (0.22 + 0.32 * i), y - h * 0.34, w * 0.17, h * 0.2]);
    x += w;
  }
  return { d: d + `L${n(x)} ${floor}Z`, win, tops };
}

const eyeShape = "M-19 2Q-6-15 17-4Q8 14-8 12Q-16 10-19 2Z";
export const CAT = {
  tail: "M44-22C120-34 170 8 158 66C150 104 106 108 108 78C109 62 126 62 124 74", body: "M-66 0C-94-18-98-84-76-136C-62-168-50-184-46-204L46-204C50-184 62-168 76-136C98-84 94-18 66 0Z",
  head: "M-64-226C-72-262-66-288-62-304L-60-352C-42-340-28-322-20-308C-7-312 7-312 20-308C28-322 42-340 60-352L62-304C66-288 72-262 64-226C56-192 26-178 0-178C-26-178-56-192-64-226Z",
  ears: "M-54-308L-54-338C-44-328-36-318-32-308Q-44-306-54-308ZM54-308L54-338C44-328 36-318 32-308Q44-306 54-308Z", nose: "M-8-222Q0-227 8-222L0-212Z",
  whiskers: [-1, 1].flatMap((s) => [-6, 0, 7].map((a) => `M${s * 30} ${-212 + a}Q${s * 70} ${-220 + a * 2} ${s * 104} ${-208 + a * 3.2}Q${s * 70} ${-212 + a * 2} ${s * 30} ${-209 + a}Z`)).join(""),
};
export const catEyes = (m) => glass([[-27, 1], [27, -1]].map(([x, s]) => `<g transform="translate(${x} -248) scale(${s} 1)"><path d="${eyeShape}" fill="#58c8ff"/><path d="M-11 4Q-2-9 11-2Q5 9-4 9Z" fill="#d2f3ff"/></g>`).join("")) + [-27, 27].map((x) => `<ellipse cx="${x}" cy="-248" rx="3" ry="9.5" fill="${m.ink}"/>`).join("");
/** The cat, seated and facing us; its feet at 0 0, about 350 high. */
export function cat(m, { eyes = true, belt = false } = {}) {
  const w = m.paper === "#05070d" ? "#ffc487" : "#ffb27a";
  return sheet(`<path d="${CAT.tail}" fill="none" stroke="${m.ink}" stroke-width="27" stroke-linecap="round"/><path d="${CAT.body}"/><path d="${CAT.head}"/>`, m.ink) + `<path d="${CAT.whiskers}" fill="${w}"/>` +
    glass(`<path d="${CAT.ears}" fill="#e0608e" transform="translate(0 -4)"/><path d="${CAT.nose}" fill="#ff8f8a"/><g fill="#5a50cf"><path transform="translate(0 6)" d="M-24-172L-6-166L-10-128L-22-146ZM24-172L6-166L10-128L22-146Z"/><path d="M-5-150L0-164L5-150L0-104Z" fill="#8b6be6"/><path d="M-56-40C-66-60-64-78-58-88C-50-72-50-50-52-34ZM56-40C66-60 64-78 58-88C50-72 50-50 52-34Z" fill="#3f51bd"/><path d="M-26-14C-30-44-26-66-22-76C-16-62-14-38-16-14ZM26-14C30-44 26-66 22-76C16-62 14-38 16-14Z" fill="#4a55cc"/><path d="M0-292C5-282 5-272 0-262C-5-272-5-282 0-292Z" fill="#8b6be6"/></g>`) + (eyes ? catEyes(m) : "") + (belt ? `<path d="M-50-196Q0-160 50-196" fill="none" stroke="#ffcf70" stroke-width="6" stroke-dasharray="7 4"/>` : "");
}

const PETAL = "M0-10C9-9 12 0 0 11C-12 0-9-9 0-10Z", LEAF = "M0 0C14-10 16-34 0-54C-16-34-14-10 0 0Z", HALVES = "M-3-9C-11-18-11-32-3-43ZM3-9C11-18 11-32 3-43Z";
/** Wisteria hanging from a branch. bunches: [x, y, length, width]; leaves along [x0, x1] at y(x). */
export function wisteria(m, bunches, leaves, s = 9, k = 1) {
  reseed(s);
  const all = bunches.flatMap(([x, y, L, w]) => { const o = [], rows = Math.round(L / (15 * k)); for (let i = 0; i < rows; i++) { const q = i / rows, c = Math.max(1, Math.round((w * (1 - q * 0.85)) / (15 * k))); for (let j = 0; j < c; j++) o.push([x + (j - (c - 1) / 2) * 15 * k + U(-3, 3) * k + Math.sin(q * 3) * 6 * k, y + i * 15 * k + U(-3, 3) * k, (11.5 - q * 5) * k, U(-40, 40), i + j]); } return o; });
  const lv = Array.from({ length: leaves.n }, (_, i) => { const x = leaves.x0 + ((i + U(-0.4, 0.4)) / leaves.n) * (leaves.x1 - leaves.x0); return [x, leaves.y(x) + U(-14, 14) * k, U(110, 250), U(0.8, 1.4) * k]; });
  const put = (d, x, y, a, q) => `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(${n(q * 100) / 100})" d="${d}"/>`;
  return sheet(lv.map(([x, y, a, q]) => put(LEAF, x, y, a, q)).join("") + all.map(([x, y, r, a]) => put(PETAL, x, y, a, r * 0.125)).join(""), m.ink) +
    glass(lv.map(([x, y, a, q], i) => put(HALVES, x, y, a, q).replace("<path", `<path fill="${m.leaf[i % 3]}"`)).join("") + all.map(([x, y, r, a, c]) => put(PETAL, x, y, a, r * 0.078).replace("<path", `<path fill="${m.petals[c % 3]}"`)).join(""));
}
/** Rows of tiles following a slope. */
export function tiles({ x0, x1, y, rows, stops, gap, w = 44, h = 30, s = 40 }) {
  reseed(s);
  let o = "";
  for (let r = 0; r < rows; r++) for (let x = x0 + (r % 2) * (w / 2); x < x1; x += w) {
    const cx = x + w / 2, cy = y(cx) + r * h + 12, g = gap(cx, cy, r) / 2, a = w / 2 - g;
    if (a < 3) { R(); continue; }
    const q = a / (w / 2);
    o += `<path fill="${at(stops, r / rows + U(-0.16, 0.16))}" d="M${n(cx - a)} ${n(cy)}Q${n(cx - a * 0.9)} ${n(cy + 26 * q * h / 30)} ${n(cx)} ${n(cy + 28 * q * h / 30)}Q${n(cx + a * 0.9)} ${n(cy + 26 * q * h / 30)} ${n(cx + a)} ${n(cy)}Q${n(cx)} ${n(cy + 11 * q * h / 30)} ${n(cx - a)} ${n(cy)}Z"/>`;
  }
  return o;
}

/** A straight-edged pane drawn back from its outline by half the gap, corners included. */
export function inset(poly, g) {
  const N = poly.length, area = poly.reduce((a, p, i) => { const q = poly[(i + 1) % N]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), way = Math.sign(area);
  const lines = poly.map((p, i) => { const q = poly[(i + 1) % N], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; return { p: [p[0] - u[1] * g * way, p[1] + u[0] * g * way], u }; });
  return lines.map((b, i) => { const a = lines[(i - 1 + N) % N], x = a.u[0] * b.u[1] - a.u[1] * b.u[0]; if (Math.abs(x) < 0.02) return b.p; const t = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / x; return [a.p[0] + a.u[0] * t, a.p[1] + a.u[1] * t]; });
}
export const pane = (poly, g, fill) => `<path fill="${fill}" d="M${inset(poly, g).map((p) => `${n(p[0])} ${n(p[1])}`).join("L")}Z"/>`;

/** The cat's face, close up. Right half only, in its own units: 0 is the middle of the face, the page mirrors it. */
export const FACE = {
  outline: "M0 112C30 108 62 112 96 121C132 62 188 18 248 6C262 62 250 132 230 188C250 226 256 270 246 306C254 348 232 396 206 424C186 452 150 474 118 486C80 502 40 506 0 506",
  ears: [["#e0608e", [[132, 124], [186, 66], [198, 146], [168, 152]]], ["#f58aa6", [[186, 66], [238, 28], [232, 104], [198, 146]]], ["#b8478c", [[168, 152], [198, 146], [232, 104], [218, 172]]]],
  panes: [[[0, 118], [50, 118], [38, 196], [0, 208]], [[50, 118], [98, 127], [90, 196], [38, 196]], [[98, 127], [162, 164], [150, 215], [90, 196]], [[162, 164], [226, 192], [208, 246], [150, 215]], [[0, 208], [38, 196], [46, 250], [0, 270]], [[38, 196], [90, 196], [98, 238], [46, 250]], [[90, 196], [150, 215], [152, 252], [98, 238]], [[150, 215], [208, 246], [176, 284], [152, 252]], [[0, 270], [46, 250], [38, 290], [28, 334], [0, 334]], [[38, 290], [56, 330], [64, 370], [34, 386], [28, 334]],
    [[56, 330], [104, 346], [102, 382], [64, 370]], [[104, 346], [150, 322], [168, 360], [102, 382]], [[176, 284], [208, 246], [240, 302], [192, 324]], [[150, 322], [176, 284], [192, 324], [168, 360]], [[192, 324], [240, 302], [230, 366], [168, 360]], [[168, 360], [230, 366], [202, 420], [142, 402]], [[102, 382], [168, 360], [142, 402], [108, 424]], [[142, 402], [202, 420], [150, 458], [112, 478], [108, 424]], [[0, 334], [28, 334], [34, 386], [0, 386]], [[58, 458], [108, 424], [112, 478], [52, 494]]],
  chest: [[[0, 512], [58, 506], [50, 566], [0, 596]], [[58, 506], [118, 492], [146, 546], [50, 566]], [[118, 492], [178, 466], [232, 524], [146, 546]], [[0, 596], [50, 566], [64, 660], [0, 672]], [[50, 566], [146, 546], [162, 660], [64, 660]], [[146, 546], [232, 524], [246, 660], [162, 660]], [[232, 524], [296, 596], [324, 660], [246, 660]]],
  body: "M0 470H176C214 494 262 530 296 580C322 618 336 650 342 690H0Z",
};
