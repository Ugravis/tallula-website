import { CAT, FACE, MOODS, arch, at, blob, cat, disc, glass, glazed, mix, move, n, pane, reseed, rings, sheet, shards, step, svg, tiles, town, U, R, wisteria } from "./lib.mjs";

/** name: { w, h, widths, draw(mood, name of the mood) } ; one file per mood. */
export const SCENES = {};
const add = (name, w, h, widths, draw, k) => (SCENES[name] = { w, h, widths, body: draw, draw: (mood) => svg(MOODS[mood], w, h, draw(MOODS[mood], mood), k) });

const EYE = "M-19 2Q-6-15 17-4Q8 14-8 12Q-16 10-19 2Z";
// ---- Home: the cat close up, in four sheets that slide over each other when she turns to look
const W = 1600, H = 1200, BIG = [800, 1600, 2800], HERO = [800, 1200, 1600, 2800], SCENE = [800, 1280, 1600, 2800], FX = 900, FY = 34, U1 = 1.72;
const both = (one) => [1, -1].map(one).join("");
const face = (inner) => `<g transform="translate(${FX} ${FY}) scale(${U1})">${inner}</g>`;
const half = (d) => both((s) => `<path transform="scale(${s} 1)" d="${d}"/>`);
/** Fur is dark glass: the light only catches it at the edges of the face. */
const fur = (m, poly, i, far) => { const [x, y] = [0, 1].map((k) => poly.reduce((a, p) => a + p[k], 0) / poly.length); const night = m.paper === "#05070d"; return at(night ? ["#121130", "#181843", "#22215f", "#34358f", "#5463cf"] : ["#2b2050", "#352862", "#43357d", "#5a4a9f", "#8071c9"], x / far + (i % 3) * 0.07 - 0.05 + (y < 200 ? 0.08 : 0)); };
const mirrored = (m, panes, far, g = 2.1) => both((s) => panes.map((p, i) => pane(p.map(([x, y]) => [x * s, y]), g, fur(m, p, i, far))).join(""));
add("ciel", W, H, HERO, (m) => glass(rings({ x: FX, y: 545, radii: [330, 425, 520, 625, 740, 870, 1010], count: (k) => [20, 24, 28, 32, 37, 42][k], stops: m.sky.slice(1, 8),
  gap: (r, x, y) => 9 + step(560, 1000, r) * 84 + step(170, 60, y) * 120 + step(420, 130, x) * 90, s: 31 })));
add("buste", W, H, HERO, (m) => face(sheet(`<g>${half(FACE.body)}</g>`, m.ink)) + face(glass(mirrored(m, FACE.chest, 330))));
add("tete", W, H, HERO, (m) => face(sheet(`<g stroke="${m.ink}" stroke-width="7" stroke-linejoin="round">${half(FACE.outline)}</g>`, m.ink)) +
  face(glass(mirrored(m, FACE.panes, 250) + both((s) => FACE.ears.map(([c, p]) => pane(p.map(([x, y]) => [x * s, y]), 2.4, c)).join("")))));
const WHISKERS = [[66, 398, 210, 352, 372, 348], [72, 410, 220, 392, 392, 412], [70, 422, 208, 432, 372, 482], [60, 434, 176, 470, 312, 540]];
const BROWS = [[78, 240, 116, 176, 176, 128], [92, 236, 138, 190, 206, 160]];
add("museau", W, H, HERO, (m) => {
  const strand = (w) => ([x, y, cx, cy, ex, ey]) => `<path d="M${x} ${y - w}Q${cx} ${cy - w} ${ex} ${ey}Q${cx} ${cy + w} ${x} ${y + w}Z"/>`;
  const puff = "M4 428C18 440 42 448 66 440C98 430 112 408 100 390C88 374 58 374 40 384C24 392 10 408 4 428Z";
  return face(sheet(`<g>${half("M0 380H44C70 366 104 372 112 394C118 418 96 446 62 454C36 460 14 450 0 440Z")}</g>`, m.ink)) +
    face(sheet(`<g>${both((s) => `<g transform="scale(${s} 1)">${WHISKERS.map(strand(1.9)).join("")}${BROWS.map(strand(1.1)).join("")}</g>`)}</g>`, m.paper === "#05070d" ? "#ffd9a8" : "#ffb98a")) +
    face(glass(both((s) => `<g transform="scale(${s} 1)"><path d="${puff}" fill="${m.paper === "#05070d" ? "#403a9c" : "#5f4fa8"}"/></g>`) + `<path fill="#ff8a94" d="M-33 385Q0 377 33 385C30 402 14 414 0 420C-14 414-30 402-33 385Z"/><path fill="#ffc0b8" d="M-24 388Q0 382 24 388Q0 394-24 388Z"/>`)) +
    face(`<g fill="${m.ink}">${both((s) => [[60, 398], [76, 404], [66, 414], [84, 418], [56, 426]].map(([x, y]) => `<circle cx="${x * s}" cy="${y}" r="2.4"/>`).join(""))}</g>`);
});

// ---- Things, each in front of its own small sun
const S = 1000;
const halo = (m, stops, o = {}) => glass(`<circle cx="500" cy="500" r="98" fill="${stops[0]}"/>` + rings({ x: 500, y: 500, radii: [105, 185, 268, 350, 428, 500], count: (k) => [11, 16, 20, 25, 30][k], stops: stops.slice(1), gap: (r) => 9 + step(300, 500, r) * 44, wob: 0.02, s: 77, ...o }));
const HUES = {
  or: { nuit: ["#fff2c4", "#ffd98a", "#f7ae5b", "#d4703f", "#8c3f5c", "#4b2f78"], aube: ["#fffdf0", "#fff0b5", "#ffd894", "#ffbf96", "#f3a9b8", "#cfa9e4"] },
  nuit: { nuit: ["#e8f3ff", "#9fd2ff", "#5a97f0", "#4460d6", "#4a3db4", "#33297d"], aube: ["#ffffff", "#dff1ff", "#b8dcfb", "#a9c0f8", "#bcaaf2", "#d9b6ec"] },
  rose: { nuit: ["#ffe9dc", "#ffb9a8", "#f5789a", "#c74d9d", "#7f3da6", "#442f86"], aube: ["#fffaf5", "#ffe3d6", "#ffc5cb", "#f9acd2", "#d5a9ea", "#b9b2f4"] },
  vert: { nuit: ["#f6ffd8", "#c9ec9d", "#62c996", "#2a9a94", "#256a98", "#273f82"], aube: ["#fdfff0", "#ecf8c0", "#bfe8b5", "#a0dfcb", "#9fd0ea", "#b4bcf0"] },
};
const things = {
  barrette: ["nuit", (m) => {
    const mid = (t) => [t * 350, -88 * Math.sin(t * 3.3) * (1 - 0.25 * t)], half = (t) => 78 * Math.sqrt(Math.max(0, 1 - t * t * 0.97)) + 3;
    const side = (t, q) => { const [a, b] = [mid(t - 0.01), mid(t + 0.01)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), c = mid(t); return [c[0] - ((b[1] - a[1]) / d) * q, c[1] + ((b[0] - a[0]) / d) * q]; };
    const T = Array.from({ length: 41 }, (_, i) => -1 + i / 20), out = [...T.map((t) => side(t, half(t) + 14)), ...T.toReversed().map((t) => side(t, -half(t) - 14))];
    reseed(4); let gems = "";
    const ice = ["#ffffff", "#d9f1ff", "#a5dcff", "#bfc4ff", "#f3d5ff", "#8fb8ff"];
    for (let row = -2; row <= 2; row++) for (let i = -15; i <= 15; i++) { const t = (i + (row % 2 ? 0.5 : 0)) / 15.6, r = half(t) * 0.18; if (Math.abs(t) > 0.985 || r < 4) continue; const [x, y] = side(t, row * half(t) * 0.4); const a = U(0, 60); gems += row % 2 ? `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})" fill="${ice[Math.floor(R() * 6)]}" d="M0 ${n(-r)}L${n(r * 0.95)} 0L0 ${n(r)}L${n(-r * 0.95)} 0Z"/>` : `<path fill="${ice[Math.floor(R() * 6)]}" d="${disc(x, y, r)}"/>`; }
    return sheet(`<path d="M${out.map((p) => p.map(n).join(" ")).join("L")}Z"/>`, m.ink) + glass(gems);
  }, -8, 1.12],
  medaillon: ["rose", (m) => {
    const heart = "M0 230C-60 170-236 70-236-70C-236-176-156-214-92-214C-42-214-10-186 0-156C10-186 42-214 92-214C156-214 236-176 236-70C236 70 60 170 0 230Z";
    const flame = (x, y, s, a, c, k) => move(x, y, s, a, glazed(m, "M0 0C-44-30-40-80-12-112C-14-88 2-84 6-140C48-104 50-40 0 0Z", [-50, -145, 50, 5], { size: 44, rim: 14, colors: c, s: k }));
    const fire = ["#ffe38a", "#ffb347", "#ff7d3c"];
    return `<g filter="url(#sheet)"><circle cx="0" cy="-352" r="30" fill="none" stroke="${m.ink}" stroke-width="16"/></g>` + flame(-92, -196, 0.86, -30, fire, 3) + flame(92, -196, 0.86, 30, fire, 5) + flame(-48, -196, 1.02, -13, fire, 4) + flame(48, -196, 1.02, 13, fire, 7) + flame(0, -172, 1.25, 0, ["#fff1b0", "#ffc65a", "#ff9440"], 2) +
      glazed(m, heart, [-240, -220, 240, 235], { size: 86, gap: 9, rim: 30, colors: (x, y) => at(["#ffb35c", "#f0584e", "#c22a4e", "#8c1c4c"], Math.hypot(x, y + 40) / 250 + U(-0.12, 0.12)), s: 3 }) +
      sheet(`<path d="${heart}" transform="translate(0 -4) scale(.42)"/>`, m.ink) + glass(`<path fill="#fff0b4" d="M0 62C-36 30-32-14-8-44C-10-20 4-18 8-66C40-34 40 30 0 62Z"/>`);
  }, 0, 0.95],
  miroir: ["or", (m) => {
    reseed(8); const L = [], gold = ["#ffe9a0", "#f7c35c", "#d98f34", "#ffd77e"];
    const edge = (q) => { const p = q * 4, k = Math.floor(p), t = (p - k) * 2 - 1, [a, b] = [150, 205]; return [[t * a, -b, 0], [a, t * b, 90], [-t * a, b, 180], [-a, -t * b, 270]][k]; };
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 26; i++) { const [x, y, a] = edge(((i + ring * 0.5) / 26) % 1); L.push([x * (1.22 - ring * 0.14), y * (1.17 - ring * 0.1), a + U(-34, 34), U(1.35, 1.75) - ring * 0.25]); }
    const leaf = "M0 14C22-4 24-40 0-66C-24-40-22-4 0 14Z", split = "M-3 0C-13-10-14-34-3-52ZM3 0C13-10 14-34 3-52Z";
    return [L.slice(0, 26), L.slice(26)].map((l) => sheet(l.map(([x, y, a, s]) => `<path transform="translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(${n(s)})" d="${leaf}"/>`).join(""), m.ink) + glass(l.map(([x, y, a, s], i) => `<path fill="${gold[i % 4]}" transform="translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(${n(s)})" d="${split}"/>`).join(""))).join("") +
      glazed(m, "M-132-188H132V188H-132Z", [-132, -188, 132, 188], { size: 92, gap: 8, rim: 26, colors: (x, y) => at(["#ffffff", "#cfe9fb", "#8fbfe8", "#6d8fd0", "#8a78c8"], (x + y + 320) / 640 + U(-0.1, 0.1)), s: 11 });
  }, 0, 0.98],
  cookies: ["or", (m) => {
    const cookie = (x, y, r, s, bite) => { reseed(s); const d = bite ? smoothBite(x, y, r) : blob(x, y, r, 0.04, 16); let o = glazed(m, d, [x - r, y - r, x + r, y + r], { size: 46, gap: 6, rim: 13, colors: ["#ffd08a", "#e8a458", "#c97b3a", "#f2b768"], s }); reseed(s + 40); const chips = []; for (let i = 0; i < 7; i++) { const a = i * 0.9 + U(0, 0.4), q = r * (i ? U(0.42, 0.72) : 0); if (bite && Math.cos(a - 5.4) > 0.55 && i) continue; chips.push(`<path d="${blob(x + Math.cos(a) * q, y + Math.sin(a) * q, U(9, 14), 0.2, 7)}"/>`); } return o + sheet(chips.join(""), m.ink); };
    const smoothBite = (x, y, r) => { const p = []; for (let i = 0; i <= 26; i++) { const a = -0.45 + (i / 26) * 5.0; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return `M${p.map((v) => v.map(n).join(" ")).join("L")}` + `Q${n(x + r * 0.3)} ${n(y - r * 0.72)} ${n(x + r * 0.34)} ${n(y - r * 0.48)}Q${n(x + r * 0.52)} ${n(y - r * 0.5)} ${n(x + r * 0.58)} ${n(y - r * 0.28)}Q${n(x + r * 0.8)} ${n(y - r * 0.26)} ${p[0].map(n).join(" ")}Z`; };
    return sheet(`<path d="${disc(0, 0, 345)}"/>`, m.ink) + glass(rings({ x: 0, y: 0, radii: [262, 290, 332], count: (k) => [48, 32][k], stops: ["#4f8df0", "#eef6ff"], gap: () => 7, wob: 0, jit: 0.12, s: 5 }) + rings({ x: 0, y: 0, radii: [0.1, 90, 178, 254], count: (k) => [5, 12, 18][k], stops: ["#ffffff", "#dbe9f7", "#b8cfe8"], gap: () => 8, wob: 0.01, s: 6 })) +
      cookie(-128, -92, 88, 21) + cookie(24, -150, 84, 22) + cookie(150, -52, 90, 26, true) + cookie(118, 120, 84, 24) + cookie(-40, 156, 86, 25) + cookie(-6, 4, 92, 27);
  }, 0, 0.98],
  parfum: ["rose", (m) => {
    const body = "M-150 250C-172 250-182 236-182 214V-40C-182-104-120-128-60-134H60C120-128 182-104 182-40V214C182 236 172 250 150 250Z";
    const ribs = Array.from({ length: 9 }, (_, i) => { const x = -170 + i * 38, top = i === 0 || i === 8 ? -58 : i === 1 || i === 7 ? -96 : -114, lv = 40 + Math.sin(i * 0.9) * 5; return `<path fill="${at(["#f7fbff", "#cfe0f7", "#e9defa"], ((i * 5) % 9) / 9)}" d="M${x} ${top + 14}Q${x + 17} ${top - 6} ${x + 34} ${top + 14}V${lv - 5}H${x}Z"/>` + [0, 1, 2].map((j) => `<path fill="${at(["#ffd28a", "#f78f6c", "#d2527e", "#7d2f72"], j / 3 + ((i * 4) % 9) / 30)}" d="M${x} ${lv + 5 + j * 64}H${x + 34}V${lv + 61 + j * 64 - (j === 2 ? 0 : 0)}H${x}Z"/>`).join(""); }).join("");
    return sheet(`<path d="${body}"/><path d="M-58-128V-188H58V-128Z"/>`, m.ink) + glass(ribs + `<path fill="#ffd77e" d="M-46-150H46V-176H-46Z"/>`) +
      glazed(m, "M-78-196L-92-300L-48-352H48L92-300L78-196Z", [-94, -354, 94, -194], { size: 58, rim: 16, colors: ["#fff3cf", "#ffd98a", "#ffb7a0", "#f6a9d0"], s: 9 }) + sheet(`<path d="M-104 74H104V194H-104Z"/>`, "#f6ecd8") + `<path d="M-92 86H92V182H-92Z" fill="none" stroke="#b98f5a" stroke-width="3"/>`;
  }, 0, 1],
  bible: ["or", (m) => {
    const page = (s) => `M0 150C${s * 90} 96 ${s * 230} 96 ${s * 330} 128V-170C${s * 230}-204 ${s * 90}-200 0-146Z`;
    let lines = ""; reseed(6); for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const y = -132 + i * 23, a = 30, b = 300 - U(0, 26) - (i % 5 === 4 ? 90 : 0); const bend = (x) => y - 34 * Math.sin((x / 330) * 2.6) + 6; lines += `<path fill="${at(["#fff6dc", "#ffe2ab", "#fbd0a4"], R())}" d="M${s * a} ${n(bend(a))}Q${s * (a + b) / 2} ${n(bend((a + b) / 2) - 9)} ${s * b} ${n(bend(b))}v12Q${s * (a + b) / 2} ${n(bend((a + b) / 2) + 3)} ${s * a} ${n(bend(a) + 12)}Z"/>`; }
    return sheet(`<path d="M-362-150L-352 176Q-180 150 0 204Q180 150 352 176L362-150Z"/>`, "#0b0716") + glass([-1, 1].map((s) => shardsStrip(s)).join("")) + sheet(`<path d="${page(-1)}"/><path d="${page(1)}"/>`, m.ink) + glass(lines) +
      sheet(`<path d="M96-70L250-92L268 40L116 66Z"/>`, "#fff8e8") + `<path d="M176-82L192 53M106-4L259-26" stroke="#c9b89a" stroke-width="3" fill="none"/>` + sheet(`<path d="M-26-150L-6-150L-4 250L-20 232L-34 254Z"/>`, "#c22a4e");
  }, -4, 1.02],
  bol: ["vert", (m) => {
    reseed(17); const bits = []; for (let i = 0; i < 26; i++) { const x = U(-200, 200), q = 1 - (x / 230) ** 2; bits.push([x, -40 - q * U(0, 74), U(22, 30)]); } bits.sort((a, b) => a[1] - b[1]);
    const nib = ([x, y, r]) => `<path d="${blob(x, y, r, 0.16, 8)}" fill="${m.ink}"/>`, glow = ([x, y, r], i) => `<path d="${blob(x, y, r * 0.68, 0.16, 8)}" fill="${at(["#ffd08a", "#e08f4a", "#c26a3a", "#f0b060"], ((i * 7) % 10) / 10)}"/>`;
    const fallen = [[-330, 218, 27], [300, 226, 25], [352, 196, 22], [-262, 240, 22]];
    return sheet(`<path d="M-250-44Q0-84 250-44L250-20H-250Z"/>` + bits.map(nib).join("") + fallen.map(nib).join(""), m.ink) + glass(bits.map(glow).join("") + fallen.map(glow).join("")) +
      glazed(m, "M-262-26H262L214 196Q208 220 180 220H-180Q-208 220-214 196Z", [-262, -26, 262, 222], { size: 78, rim: 24, colors: (x, y) => at(["#c8f6e4", "#5fd3c0", "#2f9fb8", "#2c6fae"], (y + 26) / 250 + U(-0.14, 0.14)), s: 5 }) +
      sheet(`<path d="M-96 96C-50 40 50 40 92 92L140 58V136L92 100C50 152-50 152-96 96Z"/>`, m.ink) + glass(`<path fill="#fff0b4" d="${disc(-52, 88, 9)}"/>`);
  }, 0, 1.02],
  cles: ["or", (m) => {
    const gold = ["#ffe9a0", "#f7c35c", "#d98f34"];
    const key = (a, len, bits, s) => move(a > 0 ? 78 : -78, -166, 0.9, a, sheet(`<path d="M-15 40H15V${len}H-15Z"/><path d="${bits}"/>${[[0, 26], [-62, -44], [62, -44], [0, -92]].map(([x, y]) => `<path d="${disc(x, y + 90, 66)}"/>`).join("")}`, m.ink) + glass([[0, 26], [-62, -44], [62, -44], [0, -92]].map(([x, y], i) => rings({ x, y: y + 90, radii: [24, 52], count: () => 8, stops: [gold[(i + s) % 3], gold[(i + s + 1) % 3]], gap: () => 7, wob: 0, s: i + s })).join("") + Array.from({ length: Math.floor((len - 190) / 44) }, (_, i) => `<path fill="${gold[(i + s) % 3]}" d="M-7 ${190 + i * 44}H7V${226 + i * 44}H-7Z"/>`).join("") + `<path fill="#fff3c4" d="${bits}" transform="translate(${bits.includes("M15") ? 11 : 0} 0) scale(1)" clip-path="none" opacity="0"/>`));
    return key(27, 560, "M12 440H92V476H64V492H92V528H12Z", 1) + key(-27, 590, "M12 462H84V488H56V506H98V540H56V556H12Z", 2) + sheet(`<path fill-rule="evenodd" d="${disc(0, -274, 104)}${disc(0, -274, 68)}"/>`, m.ink) + glass(rings({ x: 0, y: -274, radii: [75, 97], count: () => 22, stops: ["#ffe9a0", "#e39a3c"], gap: () => 6, wob: 0, jit: 0.4, s: 3 }));
  }, 0, 0.95],
  livres: ["rose", (m) => {
    const B = [[62, 330, "#e25d5d"], [44, 290, "#f2b45c"], [80, 372, "#4e7fe0"], [38, 310, "#e9dfc6"], [66, 350, "#8a5bd0"], [52, 270, "#3fb59c"], [74, 338, "#d9487e"], [46, 300, "#f6d27a"], [58, 356, "#3f5fc0"]];
    let x = -300, back = "", lit = ""; reseed(12);
    B.forEach(([w, h, c], i) => { const lean = i === 8 ? 11 : 0, g = `transform="translate(${x + w} 210) rotate(${lean}) translate(${-w} 0)"`; back += `<path ${g} d="M-4 0V${-h - 6}H${w - 2}V0Z"/>`; const q = [0.1, 0.22, 0.74, 0.86, 1]; let y0 = 0; lit += `<g ${g}>` + q.map((t, k) => { const [a, b] = [y0 * h, t * h]; y0 = t; const col = k % 2 ? mix(c, "#fff3cf", 0.62) : mix(c, k === 2 ? "#ffffff" : "#1b1040", k === 2 ? U(0, 0.14) : 0.14); return `<path fill="${col}" d="M4 ${n(-h + a + 4)}H${w - 10}V${n(-h + b - 3)}H4Z"/>`; }).join("") + "</g>"; x += w + 5 + (i === 7 ? 12 : 0); });
    return sheet(back + `<path d="M-350 212H350V246H-350ZM-290 246H-262V300H-290ZM262 246H290V300H262Z"/>`, m.ink) + glass(lit + Array.from({ length: 11 }, (_, i) => `<path fill="${i % 2 ? "#c97b3a" : "#e8a458"}" d="M${-338 + i * 62} 221H${-284 + i * 62}V237H${-338 + i * 62}Z"/>`).join(""));
  }, 0, 1.02],
  fenetre: ["nuit", (m, mood) => {
    const d = "M-190 230V-120C-190-250-90-320 0-320C90-320 190-250 190-120V230Z", night = mood === "nuit";
    const t = town({ x0: -200, x1: 200, y: 200, lo: 90, hi: 190, w0: 80, w1: 120, s: 31, floor: 260 });
    return glazed(m, d, [-195, -325, 195, 235], { size: 84, gap: 8, rim: 40, colors: (x, y) => at(night ? ["#2c49b0", "#5b55d0", "#b665c4", "#ff9f7a", "#ffd58a"] : ["#7fb4f5", "#a9b6fa", "#f0a9d6", "#ffc39c", "#fff0b0"], (y + 320) / 540 + U(-0.08, 0.08)), s: 6 }) + `<clipPath id="fw"><path d="${d}"/></clipPath><g clip-path="url(#fw)">${sheet(`<path d="${t.d}"/>`, m.town[1])}${glass(`<g fill="${m.lamp[0]}">${t.win.map((w) => `<path d="${arch(w)}"/>`).join("")}</g>`)}</g>` +
      sheet(`<path d="M-9-320H9V230H-9ZM-190-70H190V-52H-190ZM-262 228H262V268H-262Z"/>`, m.ink) + [-1, 1].map((s) => glazed(m, `M${s * 236}-250C${s * 150}-230 ${s * 120}-60 ${s * 214} 40C${s * 196} 110 ${s * 220} 180 ${s * 200} 226H${s * 256}V-250Z`, s < 0 ? [-258, -250, -120, 228] : [120, -250, 258, 228], { size: 66, gap: 7, rim: 13, colors: ["#c25aa8", "#e88ac0", "#8d58c8"], s: 4 + s })).join("") +
      sheet(`<path d="M62 160H146C146 204 132 226 104 226C76 226 62 204 62 160ZM144 172C176 168 172 208 138 206L140 196C158 196 160 182 142 184Z"/>`, m.ink) + glass(`<path fill="#ffe0a0" d="M72 170H136C134 200 124 216 104 216C84 216 74 200 72 170Z"/>`) + `<path d="M92 146C80 128 104 118 92 98M116 146C104 128 128 118 116 98" fill="none" stroke="#fff3d8" stroke-width="5" stroke-linecap="round" opacity=".75"/>`;
  }, 0, 1],
  ongles: ["rose", (m) => {
    const F = [[-236, 66, -34, 0.74], [-122, -48, -14, 0.9], [4, -84, 2, 0.98], [128, -40, 17, 0.88], [262, 176, 50, 0.72]], cols = [["#ff9fbe", "#e8487e", "#b52a6c"], ["#ffc6d4", "#f0688f", "#c93a78"]];
    return sheet(`<path d="M-190 210C-176 84 160 84 196 230C214 300 150 350 118 380V520H-104V390C-150 350-210 290-190 210Z"/>`, m.ink) + F.map(([x, y, a, s], i) => move(x, y, s, a, sheet(`<path d="M-58-70C-58-150 58-150 58-70L62 210Q0 260-62 210Z"/>`, m.ink) + glazed(m, "M-44-30C-50-120-34-236 0-262C34-236 50-120 44-30C30-4-30-4-44-30Z", [-50, -265, 50, 0], { size: 46, gap: 6, rim: 14, colors: cols[i % 2], s: i + 2 }) + sheet(`<path d="${disc(0, -70, 26)}${disc(0, -128, 19)}${disc(0, -176, 14)}"/>`, m.ink) + glass(`<path fill="#fff" d="M0-90L18-70L0-50L-18-70Z"/><path fill="#c8ecff" d="M0-142L13-128L0-114L-13-128Z"/><path fill="#fff3b0" d="${disc(0, -176, 8)}"/>` + [-1, 1].map((q) => `<path fill="${q > 0 ? "#6e5fd6" : "#5a50cf"}" d="M${q * 24} 40Q${q * 40} 70 ${q * 36} 150Q${q * 24} 100 ${q * 24} 40Z"/>`).join("")))).join("") + glass(rings({ x: 0, y: 262, radii: [18, 52, 88], count: (k) => [8, 14][k], stops: ["#ffd98a", "#8b6be6"], gap: () => 9, wob: 0, s: 3 }) + Array.from({ length: 9 }, (_, i) => `<path fill="#ffcf70" d="${disc(-88 + i * 24, 424, 8)}"/>`).join(""));
  }, 0, 0.92],
  chat: ["nuit", (m) => `<g transform="translate(0 590) scale(2.35)">${cat(m, { belt: true })}</g>`, 0, 1],
  // The same cat without her eyes: the page draws them, so that they can look around
  "chat-couverture": ["nuit", (m) => `<g transform="translate(0 590) scale(2.35)">${cat(m, { belt: true, eyes: false })}</g>`, 0, 1],
};
const shardsStrip = (s) => { let o = ""; for (let i = 0; i < 9; i++) o += `<path fill="${i % 2 ? "#ffd46e" : "#f0a63c"}" d="M${s * (14 + i * 37)} ${n(176 - 14 * Math.sin(i / 2.9))}h${s * 31}v18h${-s * 31}Z"/>`; return o; };
for (const [name, [hue, draw, turn, scale]] of Object.entries(things)) add(name, S, S, [480, 640, 900, 1400], (m, mood) => {
  const body = move(500, 500, scale, turn, draw(m, mood));
  return halo(m, HUES[hue][mood]) + (name.startsWith("chat") ? `<clipPath id="round"><path d="M0 0H1000V640A500 500 0 0 1 0 640Z"/></clipPath><g clip-path="url(#round)">${body}</g>` : body);
});

// ---- The gate and the street behind it
const G = [1080, 520];
add("rue", W, 1000, SCENE, (m) => {
  const sky = glass(`<circle cx="${G[0]}" cy="${G[1]}" r="86" fill="${m.sky[1]}"/>` + rings({ x: G[0], y: G[1], radii: [94, 160, 240, 330, 430, 540, 660, 790], count: (k) => [9, 13, 18, 23, 28, 33, 37][k], stops: m.sky.slice(2).toReversed().slice(0, 6).toReversed(), gap: (r, x, y) => 8 + step(420, 780, r) * 96 + step(130, 20, y) * 130 + step(560, 330, x) * 60, s: 31 }));
  const t = town({ x0: 520, x1: 1600, y: 760, lo: 130, hi: 330, w0: 130, w1: 230, s: 8, floor: 960, tall: (x) => step(520, 800, x) });
  return sky + sheet(`<path d="${t.d}"/>`, m.town[0]) + sheet(`<path d="M900 960V560L1080 400L1260 560V960Z"/>`, m.town[1]) + glazed(m, arch([1036, 560, 88, 130]), [1036, 540, 1124, 692], { size: 44, gap: 7, rim: 12, colors: m.lamp.concat("#fff3c4"), s: 4 }) + `<path d="M1080 540V692M1036 610H1124" stroke="${m.ink}" stroke-width="9"/>`;
});
add("grille", W, 1000, SCENE, (m) => {
  let d = ""; const top = (x) => 400 - 130 * Math.sin(((x - 680) / 800) * Math.PI);
  for (let x = 690; x <= 1475; x += 46) { const y = top(x); d += `M${x - 6} 1000V${n(y)}H${x + 6}V1000ZM${x} ${n(y - 58)}L${x + 15} ${n(y - 14)}L${x} ${n(y + 4)}L${x - 15} ${n(y - 14)}Z`; }
  const bow = (o) => Array.from({ length: 21 }, (_, i) => { const x = 680 + i * 40; return `${i ? "L" : "M"}${x} ${n(top(x) + o)}`; }).join("");
  const curls = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => disc(736 + i * 92, 715, 40) + disc(736 + i * 92, 715, 15)).join("");
  const post = (x) => `<path d="M${x - 40} 1000V330H${x - 52}V300H${x + 52}V330H${x + 40}V1000Z"/><path d="${disc(x, 262, 38)}"/>`;
  const k = m.ink;
  return sheet(`<path d="${d}"/><g fill="none" stroke="${k}" stroke-width="13"><path d="${bow(34)}"/><path d="${bow(70)}"/><path d="M690 590H1476M690 658H1476M690 772H1476M690 840H1476"/></g><g fill="none" stroke="${k}" stroke-width="10" stroke-linecap="round"><path d="${curls}"/></g>` + post(650) + post(1520), k) +
    glass([650, 1520].map((x) => `<path fill="${m.sky[3]}" d="${disc(x, 262, 24)}"/>` + [0, 1, 2, 3, 4].map((i) => `<path fill="${at(m.tiles, i / 5)}" d="M${x - 22} ${372 + i * 112}H${x + 22}V${462 + i * 112}H${x - 22}Z"/>`).join("")).join("")) +
    wisteria(m, [[610, 250, 250, 90], [720, 216, 170, 74], [830, 170, 280, 96], [945, 132, 150, 66], [1070, 128, 230, 86], [1190, 134, 150, 70], [1300, 176, 310, 100], [1420, 214, 190, 78], [1530, 240, 270, 92]], { n: 62, x0: 580, x1: 1590, y: (x) => 262 - 130 * Math.sin(((x - 620) / 940) * Math.PI) }, 12, 1.15);
});

// ---- The roofs: three sheets as wide as the sky
const L = 2400, LH = 900, WIDE = [1200, 2400, 3600];
add("toits-loin", L, LH, WIDE, (m, mood) => {
  const t = town({ x0: -20, x1: L + 20, y: 640, lo: 150, hi: 300, w0: 90, w1: 170, s: 64, floor: 900 }), night = mood === "nuit";
  const spire = "M1610 900V300H1626L1660 90L1694 300H1710V900Z";
  return glazed(m, t.d + spire, [-20, 80, L + 20, 900], { size: 92, gap: 6, rim: 9, ink: night ? "#0a0b22" : "#8a78b6", colors: night ? ["#25286e", "#2f3f96", "#4a3a94", "#1f3470", "#5a3f92"] : ["#d6c6f0", "#c0c8f6", "#ecc3e2", "#bfe0f2", "#cdb6ee"], s: 9 }) + sheet(t.win.map((w) => `<path d="${arch(w)}"/>`).join("") + `<path d="${disc(1660, 372, 34)}"/>`, m.ink) + glass(`<g fill="${m.lamp[0]}">${t.win.filter((_, i) => i % 3 !== 1).map(([x, y, w, h]) => `<path d="${arch([x + 3, y + 4, w - 6, h - 6])}"/>`).join("")}<path d="${disc(1660, 372, 25)}"/></g>`);
}, 1.1);
add("toits-milieu", L, LH, WIDE, (m) => {
  const t = town({ x0: -20, x1: L + 20, y: 690, lo: 170, hi: 330, w0: 170, w1: 290, s: 90, floor: 900 });
  return sheet(`<path d="${t.d}"/>`, m.town[1]) + glass(`<g fill="${m.lamp[1]}">${t.win.map(([x, y, w, h], i) => [0, 1].flatMap((a) => [0, 1].map((b) => `<path opacity="${i % 4 === 2 ? 0.35 : 1}" d="M${n(x + a * w * 0.54)} ${n(y + b * h * 0.54)}h${n(w * 0.46)}v${n(h * 0.46)}h${n(-w * 0.46)}Z"/>`)).join("")).join("")}</g>`);
}, 1.1);
export const RIDGE = 560;
add("toits-devant", L, LH, WIDE, (m) => {
  const stack = (x, w, h, k) => sheet(`<path d="M${x} ${RIDGE + 20}V${RIDGE - h}H${x - 10}V${RIDGE - h - 22}H${x + w + 10}V${RIDGE - h}H${x + w}V${RIDGE + 20}Z"/>` + Array.from({ length: k }, (_, i) => `<path d="M${n(x + (i + 0.5) * (w / k) - 11)} ${RIDGE - h - 20}l3-40h16l3 40Z"/>`).join(""), m.ink) + glass(Array.from({ length: Math.floor(h / 26) }, (_, j) => Array.from({ length: 3 }, (_, i) => `<path fill="${at(m.sky.slice(3, 7), U(0, 1))}" d="M${n(x + 9 + i * ((w - 14) / 3) + (j % 2) * 5)} ${RIDGE - h + 9 + j * 26}h${n((w - 14) / 3 - 9)}v17h${n(-(w - 14) / 3 + 9)}Z"/>`).join("")).join(""));
  reseed(6);
  const dormer = (x) => sheet(`<path d="M${x - 100} 790V680L${x} 596L${x + 100} 680V790Z"/>`, m.ink) + glazed(m, arch([x - 44, 672, 88, 106]), [x - 44, 640, x + 44, 780], { size: 42, gap: 7, rim: 10, colors: m.lamp.concat(m.sky[2]), s: Math.round(x) % 97 });
  return stack(300, 120, 150, 3) + stack(1080, 90, 110, 2) + stack(1930, 150, 180, 4) + `<path d="M0 900V${RIDGE}H${L}V900Z" fill="${m.paper}"/>` + sheet(`<path d="M0 ${RIDGE - 7}H${L}V${RIDGE + 9}H0Z"/>`, m.ink) + glass(tiles({ x0: -30, x1: L + 30, y: () => RIDGE + 8, rows: 9, w: 58, h: 38, stops: m.tiles, gap: (x, y, r) => 6 + r * 5.4 })) + dormer(700) + move(1440, 800, 1.35, 0, move(0, -790, 1, 0, sheet(`<path d="M-100 790V680L0 596L100 680V790Z"/>`, m.ink)));
}, 1.1);

// ---- Under the roofs, a song
// The concert under the roof. Reds only, and nobody in particular: five players cut in paper, cats in the front row
const RED = (m) => (m.paper === "#05070d" ? { deep: "#1c0508", wood: "#4a1019", beams: ["#fff0c8", "#ffc27a", "#ff7a4d", "#f03a3a", "#c01530", "#7d0d28", "#42081d"], cloth: ["#ff5a45", "#e02438", "#a81030", "#ff8f5c"] } : { deep: "#f6d3d0", wood: "#8f2f3c", beams: ["#fffaf0", "#ffe2b8", "#ffb48f", "#ff8a7a", "#f0606c", "#dd5a78", "#d98aa4"], cloth: ["#ff6a55", "#e23a4c", "#b8203e", "#ff9f70"] });
const limb = (pts, w0, w1) => pts.slice(1).map((q, i) => { const p = pts[i], k = pts.length - 1, a = w0 + ((w1 - w0) * i) / k, b = w0 + ((w1 - w0) * (i + 1)) / k, t = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2, [c, v] = [Math.cos(t), Math.sin(t)]; return `<path d="M${n(p[0] + c * a)} ${n(p[1] + v * a)}L${n(q[0] + c * b)} ${n(q[1] + v * b)}L${n(q[0] - c * b)} ${n(q[1] - v * b)}L${n(p[0] - c * a)} ${n(p[1] - v * a)}Z"/><path d="${disc(q[0], q[1], b)}"/>`; }).join("");
/** legs, arms: polylines; hair: path around the head, whose centre is `head`. */
const player = (m, { head, hair, neck, torso, legs, arms, cuts = "", more = "", over = "", boots = "" }) => sheet(`<path d="${disc(...head, 27)}"/><path d="${hair}"/>${limb([neck, head], 11, 9)}<path d="${torso}"/>${legs.map((l) => limb(l, 24, 12)).join("")}${boots}${more}`, m.ink) + glass(cuts) + sheet(arms.map((l) => limb(l, 14, 9)).join(""), m.ink) + over;
const boot = (x, y, s) => `<path d="M${x - 14} ${y - 26}H${x + 14}L${x + 14 + 22 * Math.max(0, s)} ${y}H${x - 14 - 22 * Math.max(0, -s)}Z"/>`;
const GUITAR = "M-66 4C-74-34-38-46-14-26C4-14 18-34 42-26C62-18 58 0 40 6C60 20 48 44 22 38C2 34-8 26-24 38C-46 50-62 34-66 4Z";
const guitar = (m, x, y, a, long, c) => move(x, y, 1, a, sheet(`<path d="${GUITAR}"/><path d="M30-7H${long}V7H30ZM${long - 4}-13L${long + 40}-17L${long + 46} 3L${long - 4} 11Z"/>`, m.ink) + glass(`<path fill="${c[0]}" d="M-56 2C-62-26-36-36-16-18C-14-4-20 12-26 28C-42 38-54 26-56 2Z"/><path fill="${c[1]}" d="M-8-16C6-8 18-24 40-17C50-12 46-2 34 2L-6 8C-10 0-10-8-8-16Z"/><path fill="${c[2]}" d="M-14 26C-8 16-6 14 0 14L34 12C48 22 40 34 24 30C8 26 0 20-14 26Z"/>`) + `<path d="M-30-2H${long + 6}M-30 3H${long + 6}" stroke="#ffd9a8" stroke-width="1.3" stroke-opacity=".8"/>`);
const PW = 480, PH = 560, on = (inner) => `<g transform="translate(240 540)">${inner}</g>`;
add("scene-chant", PW, PH, [480, 1000], (m) => { const c = RED(m).cloth; return on(player(m, {
  head: [6, -414], neck: [2, -372], hair: "M-24-398C-40-430-26-462 6-458C34-464 50-438 40-412C36-420 30-430 22-434C6-428-12-426-18-414Z",
  torso: "M-46-366L-6-378L46-366L38-292L34-212H-32L-38-292Z", legs: [[[-16, -214], [-50, -112], [-84, -14]], [[18, -214], [48, -116], [66, -14]]], boots: boot(-86, 0, -1) + boot(68, 0, 1),
  arms: [[[42, -354], [92, -414], [84, -500]], [[-42, -354], [-84, -296], [-28, -372]]],
  cuts: `<path fill="${c[0]}" d="M-38-358L-10-368L-6-300L-10-222H-26L-32-292Z"/><path fill="${c[1]}" d="M38-358L12-368L6-300L10-222H28L32-292Z"/><path fill="${c[2]}" d="M-14-204L-28-200L-52-122L-42-116ZM16-204L28-200L50-122L40-118Z"/>`,
  over: sheet(`<path d="M-32-396L-22-404L-16-394L-26-386ZM-28-388L-92 0H-86L-22-384ZM-128 0H-50V8H-128Z"/>`, m.ink) })); });
add("scene-guitare", PW, PH, [480, 1000], (m) => { const c = RED(m).cloth; return on(player(m, {
  head: [22, -398], neck: [10, -360], hair: "M-4-384C-22-404-22-440 10-448C40-454 66-432 60-398C58-372 66-352 78-340C54-338 40-356 42-380C36-400 26-414 12-416C6-404 0-394-4-384Z",
  torso: "M-38-352L4-366L50-346L34-280L30-204H-36L-32-280Z", legs: [[[-16, -206], [-30, -106], [-52, -14]], [[14, -206], [66, -124], [84, -14]]], boots: boot(-54, 0, -1) + boot(86, 0, 1),
  cuts: `<path fill="${c[3]}" d="M-30-344L-2-354L-2-284L-8-216H-28L-24-280Z"/><path fill="${c[1]}" d="M40-342L8-354L8-284L8-216H22L26-280Z"/><path fill="${c[2]}" d="M12-196L26-198L66-128L56-118Z"/>`,
  more: `<path d="M-34-352L44-206L36-200L-42-346Z"/>`, arms: [],
  over: guitar(m, 6, -226, -152, 150, [c[1], c[0], c[2]]) + sheet(limb([[46, -338], [84, -262], [22, -222]], 14, 9) + limb([[-36, -340], [-84, -286], [-104, -296]], 14, 9), m.ink) })); });
// The second guitar also plays the keys and runs the machines: one hand on the neck, the other on the keyboard
add("scene-claviers", 680, PH, [680, 1360], (m) => { const c = RED(m).cloth, f = RED(m).beams;
  const keys = Array.from({ length: 15 }, (_, i) => `<path fill="${i % 5 === 3 ? f[2] : f[i % 2]}" d="M${-262 + i * 15} -214h12v26h-12Z"/>`).join("");
  const black = Array.from({ length: 14 }, (_, i) => (i % 7 === 2 || i % 7 === 6 ? "" : `<path d="M${-252 + i * 15} -215h8v15h-8Z"/>`)).join("");
  const rack = [[-236, 2], [-184, 0], [-132, 1], [-80, 3]].map(([y, k]) => glass(k % 2 ? Array.from({ length: 6 }, (_, i) => `<path fill="${at([f[0], f[1], f[2], c[1]], ((i * 7 + k) % 4) / 3)}" d="M${136 + i * 18} ${y + 10}h12v${12 + ((i * 5 + k * 3) % 4) * 6}h-12Z"/>`).join("") : [148, 182, 216].map((x, i) => `<path fill="${[f[1], c[0], f[3]][(i + k) % 3]}" d="${disc(x, y + 24, 12)}"/>`).join("") + `<path fill="${f[0]}" d="M232 ${y + 12}h8v24h-8Z"/>`)).join("");
  return `<g transform="translate(340 540)">${player(m, {
    head: [18, -404], neck: [12, -364], hair: "M-14-392C-34-424-22-456 8-458C38-462 62-438 54-404C60-392 58-380 50-372C46-392 40-410 26-420C10-416-4-410-8-398C-8-388-10-380-14-372C-20-378-20-386-14-392Z",
    torso: "M-32-354L8-368L54-350L42-284L40-204H-26L-26-284Z", legs: [[[-6, -206], [-14, -108], [-24, -14]], [[28, -206], [62, -112], [78, -14]]], boots: boot(-26, 0, -1) + boot(80, 0, 1),
    cuts: `<path fill="${c[1]}" d="M-24-346L2-356L4-286L-2-216H-18L-18-284Z"/><path fill="${c[0]}" d="M46-344L14-356L12-286L14-216H32L34-284Z"/><path fill="${c[3]}" d="M26-196L40-198L62-126L52-120Z"/>`,
    more: `<path d="M44-354L-34-206L-42-212L36-358Z"/>`, arms: [],
    over: guitar(m, 22, -232, -52, 142, [c[2], c[0], c[3]]) + sheet(limb([[48, -340], [122, -284], [104, -330]], 14, 9), m.ink) })}` +
    sheet(`<path d="M-272-196H-30V-178H-272ZM-276-222H-26V-184H-276Z"/><path d="M-238-184L-84 0H-98L-252-184ZM-64-184L-218 0H-204L-50-184ZM-244-4H-64V6H-244Z"/><path d="M-226-268H-96L-88-224H-234Z"/>`, m.ink) + glass(`<path fill="${f[2]}" d="M-218-261H-164L-166-231H-226ZM-157-261H-103L-97-231H-159Z"/>` + keys) + sheet(black, m.ink) +
    sheet(limb([[-28, -342], [-86, -288], [-128, -222]], 14, 9), m.ink) +
    sheet(`<path d="M118-246H258V-30H118ZM128-32H144V6H128ZM232-32H248V6H232Z"/><path d="M130-150C120-120 130-20 60-6C20 2-20-2-70-6L-70 0C-20 6 24 8 64 0C140-16 116-110 136-142Z"/>`, m.ink) + rack + "</g>"; });
// Drawn facing the same way as the guitar player: the page turns this one around
add("scene-basse", PW, PH, [480, 1000], (m) => { const c = RED(m).cloth; return on(player(m, {
  head: [-4, -412], neck: [0, -372], hair: "M-34-400C-44-436-20-462 6-456C34-452 42-424 34-398L46-330C28-334 22-350 24-392C16-410-2-418-16-420C-22-404-22-372-30-338C-48-344-48-366-34-400Z",
  torso: "M-42-364L0-376L42-364L34-290L48-196H-46L-34-290Z", legs: [[[-18, -200], [-22, -104], [-26, -14]], [[20, -200], [34, -104], [44, -14]]], boots: boot(-28, 0, -1) + boot(46, 0, 1),
  cuts: `<path fill="${c[2]}" d="M-34-356L-4-366L-4-290L-10-206H-36L-26-290Z"/><path fill="${c[0]}" d="M34-356L4-366L4-290L8-206H38L26-290Z"/>`,
  more: "", arms: [],
  over: guitar(m, 8, -232, -146, 190, [c[0], c[3], c[1]]) + sheet(limb([[40, -350], [80, -278], [26, -230]], 14, 9) + limb([[-40, -350], [-92, -300], [-118, -318]], 14, 9), m.ink) })); });
add("scene-batterie", 620, PH, [620, 1240], (m) => { const c = RED(m).cloth, f = RED(m).beams;
  const cymbal = (x, y, a) => `<path d="M${x - 3} ${y}H${x + 3}L${x + 5} -10H${x - 5}Z"/><g transform="translate(${x} ${y}) rotate(${a})"><path d="M-66 0Q0-20 66 0Q0 8-66 0Z"/></g>`, shine = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path fill="${f[1]}" d="M-56-1Q0-15 56-1Q0 3-56-1Z"/></g>`;
  const drum = (x, y, w, h) => [`<path d="M${x - w} ${y}Q${x} ${y - 16} ${x + w} ${y}L${x + w * 0.92} ${y + h}Q${x} ${y + h + 14} ${x - w * 0.92} ${y + h}Z"/>`, Array.from({ length: 4 }, (_, i) => { const [a, b] = [x - w * 0.88 + (i * w * 1.76) / 4 + 3, x - w * 0.88 + ((i + 1) * w * 1.76) / 4 - 3]; return `<path fill="${c[(i + (x > 0 ? 1 : 0)) % 4]}" d="M${n(a)} ${y + 8}H${n(b)}V${y + h - 5}H${n(a)}Z"/>`; }).join("")];
  const toms = [drum(-70, -262, 54, 62), drum(62, -266, 54, 62), drum(-178, -176, 58, 120), drum(180, -186, 50, 62)];
  return `<g transform="translate(310 540)">${sheet(`<path d="${disc(0, -426, 27)}"/><path d="M-32-420C-44-458-16-474 4-468C34-472 46-440 32-418C24-434 10-440-4-438C-18-438-26-432-32-420Z"/><path d="M-12-404H12V-376H-12ZM-50-376L0-388L50-376L42-230H-42Z"/>`, m.ink)}${glass(`<path fill="${c[1]}" d="M-40-368L-6-377V-280H-34Z"/><path fill="${c[3]}" d="M40-368L6-377V-280H34Z"/>`)}${sheet(limb([[-46, -364], [-108, -330], [-90, -402]], 14, 9) + limb([[46, -364], [104, -318], [86, -300]], 14, 9) + `<path d="M-94-408L-150-476L-145-480L-86-406ZM84-306L46-286L44-290L82-312Z"/>` + cymbal(-222, -372, 10) + cymbal(224, -388, -12), m.ink)}${glass(shine(-222, -372, 10) + shine(224, -388, -12))}${sheet(toms.map((t) => t[0]).join("") + `<path d="${disc(0, -104, 108)}"/><path d="M-250 0H250V10H-250ZM-92-20L-120 4H-106L-80-14ZM92-20L120 4H106L80-14Z"/>`, m.ink)}${glass(toms.map((t) => t[1]).join("") + rings({ x: 0, y: -104, radii: [24, 58, 94], count: (k) => [9, 15][k], stops: [f[2], f[3], f[4]], gap: () => 6, wob: 0, s: 5 }) + `<path fill="${f[0]}" d="${disc(0, -104, 18)}"/>`)}</g>`; });
add("scene-fond", W, 1000, BIG, (m) => { const c = RED(m);
  const beam = (x1, y1, x2, y2, w) => { const d = Math.hypot(x2 - x1, y2 - y1), a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI; return move(x1, y1, 1, n(a), sheet(`<path d="M${-w * 0.3} ${-w / 2}H${n(d + w * 0.3)}V${w / 2}H${-w * 0.3}Z"/>`, c.wood)); };
  const attic = "M800 22L1290 268L1560 880H40L310 268Z";
  const amp = (x, y, w, h, s) => glazed(m, `M${x} ${y}h${w}v${h}h${-w}Z`, [x, y, x + w, y + h], { size: 44, gap: 6, rim: 16, colors: [c.beams[5], c.beams[6], c.beams[4]], s });
  return sheet(`<path d="${attic}"/>`, c.deep) + `<clipPath id="toit"><path d="${attic}"/></clipPath>` + glass(`<g clip-path="url(#toit)">${rings({ x: 800, y: 560, radii: [60, 150, 250, 360, 480, 620, 780], count: (k) => [14, 18, 22, 26, 32, 38][k], stops: c.beams.slice(1), gap: (r) => 9 + step(420, 780, r) * 16, wob: 0.012, s: 61 })}<path fill="${c.beams[0]}" d="${disc(800, 560, 52)}"/></g>`) +
    [[800, 34, 300, 276], [800, 34, 1300, 276], [306, 262, 44, 880], [1294, 262, 1556, 880], [306, 270, 1294, 270]].map((b, i) => beam(...b, i === 4 ? 26 : 40)).join("") +
    amp(150, 700, 130, 170, 3) + amp(1320, 700, 130, 170, 4) + sheet(`<path d="M10 872H1590V1000H10Z"/>`, m.ink) + glass(Array.from({ length: 12 }, (_, i) => `<path fill="${at(c.beams.slice(3), R())}" d="M${40 + i * 128} 888h116v26h-116Z"/>`).join("")); });
/** Two sets of beams, lit in turn on the beat. */
for (const [name, odd] of [["scene-feux-a", 0], ["scene-feux-b", 1]]) add(name, W, 1000, [800, 1600], (m) => { const c = RED(m); return `<defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.beams[0]}" stop-opacity=".75"/><stop offset="1" stop-color="${c.beams[2]}" stop-opacity="0"/></linearGradient></defs>` + [420, 610, 800, 990, 1180].filter((_, i) => i % 2 === odd).map((x) => { const to = 800 + (800 - x) * 0.55; return `<path fill="url(#f)" d="M${x - 13} 292L${x + 13} 292L${to + 120} 880H${to - 120}Z"/>`; }).join("") + sheet([420, 610, 800, 990, 1180].filter((_, i) => i % 2 === odd).map((x) => `<path d="M${x - 20} 262H${x + 20}L${x + 26} 300H${x - 26}Z"/>`).join(""), m.ink) + glass([420, 610, 800, 990, 1180].filter((_, i) => i % 2 === odd).map((x) => `<path fill="${c.beams[0]}" d="M${x - 19} 291H${x + 19}V299H${x - 19}Z"/>`).join("")); });
add("scene-public", W, 420, BIG, (m) => { reseed(8); const c = RED(m); const heads = Array.from({ length: 9 }, (_, i) => [90 + i * 178 + U(-24, 24), 330 + (i % 2) * 56 + U(-14, 14), U(0.86, 1.12), U(-7, 7)]).sort((a, b) => a[1] - b[1]);
  return heads.map(([x, y, s, a]) => move(x, y + 180 * s, s, n(a), sheet(`<path d="${CAT.head}"/><path d="M-104 20C-104-120-62-200 0-200C62-200 104-120 104 20Z"/>`, m.ink) + glass(`<path fill="${c.cloth[2]}" d="${CAT.ears}"/><path fill="${c.beams[4]}" d="M-6-176L-44-160L-70-90L-10-110ZM6-176L44-160L70-90L10-110Z"/>`))).join(""); });

// ---- The moon, the vanished door, the echoes
add("lune", 600, 600, [360, 600], (m) => { reseed(3); const sea = [[-80, -100, 74], [30, -118, 50], [110, -40, 48], [-130, 20, 86], [-60, 110, 62], [50, 40, 50]]; return `<clipPath id="ln"><circle cx="300" cy="300" r="284"/></clipPath>` + glass(`<g clip-path="url(#ln)">${shards([0, 0, 600, 600], 74, 7, (x, y) => (sea.some(([a, b, r]) => Math.hypot(x - 300 - a, y - 300 - b) < r) ? at(["#b9bfdc", "#a5b3dd", "#c9b8dc"], R()) : at(m.paper === MOODS.nuit.paper ? ["#fffdf2", "#fff3d0", "#f3ecff"] : ["#fff3b8", "#ffe28c", "#ffd9a8"], R())), 6)}</g>`); }, 0.9);
add("porte", 700, 1000, [350, 700], (m) => { const d = "M90 960V330C90 150 210 50 350 50C490 50 610 150 610 330V960Z"; return glazed(m, d, [80, 40, 620, 960], { size: 96, gap: 10, rim: 34, squash: 1.25, colors: (x, y) => at(["#fff0b4", "#ffc56a", "#ff8f5a", "#d8527e", "#7a3fa8"], Math.hypot(x - 350, (y - 420) * 0.7) / 420 + U(-0.08, 0.08)), s: 8 }) + sheet(`<path d="M340 60H360V960H340ZM96 560H604V580H96Z"/><path d="${disc(404, 620, 20)}"/>`, m.ink) + glass(`<path fill="#ffe9a0" d="${disc(404, 620, 11)}"/>`); });
/** Each work reduced to a ground and a few masses of colour, then cut into panes. */
const WORKS = {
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
for (const [id, w] of Object.entries(WORKS)) { add(`echo-${id}`, 1000, 1200, [420, 840], () => { const K = [10, 1200 / 140]; return glass(shards([10, 10, 990, 1190], 74, 9, (x, y) => { let c = at(w.ground, y / 1200 + U(-0.16, 0.16)); for (const [cx, cy, rx, ry, q, turn = 0] of w.shapes) { const a = (-turn * Math.PI) / 180, [dx, dy] = [x / K[0] - cx, y / K[1] - cy], [px, py] = [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; if ((px / rx) ** 2 + (py / ry) ** 2 < 1.08) c = q; } const v = mix(c, "#ffffff", 0.1 + U(0, 0.12)); return mix(v, "#3a2f8a", U(0, 0.08)); }, id.length + 3)); }); SCENES[`echo-${id}`].moods = ["nuit"]; }

// ---- Sharing picture and icons
const bigEyes = (m) => face(both((s) => `<g transform="translate(${98 * s} 300) scale(${s * 2.25} 2.25)">${glass(`<path d="${EYE}" fill="#58c8ff"/><path d="M-13 3Q-3-10 12-3Q5 10-5 9Z" fill="#c9f0ff"/>`)}<ellipse cx="0" cy="0" rx="3" ry="10" fill="${m.ink}"/></g>`));
const hero = (m) => ["ciel", "buste", "tete", "museau"].map((k) => SCENES[k].body(m)).join("") + bigEyes(m);
SCENES.og = { w: 1200, h: 630, widths: [1200], moods: ["nuit"], file: "../og.jpg", type: "image/jpeg", font: true, draw: () => { const m = MOODS.nuit; return svg(m, W, H, `<rect width="1600" height="1200" fill="${m.paper}"/><g transform="translate(242 -14) scale(.66)">${hero(m)}</g><text x="66" y="430" font-family="Titre" font-size="190" fill="#f3efff" letter-spacing="-3">Tallula</text><text x="76" y="496" font-family="Titre" font-size="42" fill="#c9c3ea">Une nouvelle à lire en ligne</text>`, 1).replace(`viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"`, 'viewBox="0 0 1200 630" width="1200" height="630"'); } };
const icon = (full) => () => { const m = MOODS.nuit; return svg(m, 512, 512, `<rect width="512" height="512" ${full ? "" : 'rx="112"'} fill="${m.paper}"/>` + glass(`<circle cx="256" cy="256" r="90" fill="${m.sky[0]}"/>` + rings({ x: 256, y: 256, radii: [98, 160, 226], count: (k) => [10, 15][k], stops: [m.sky[2], m.sky[4]], gap: () => 11, wob: 0, s: 5 })) + `<clipPath id="ic"><path d="M0 0H512V512H0Z"/></clipPath><g clip-path="url(#ic)"><g transform="translate(256 640) scale(1.42)">${cat(m)}</g></g>`, 0.8); };
SCENES.icon = { w: 512, h: 512, widths: [192, 512], moods: ["nuit"], file: "../icon-{w}.png", type: "image/png", draw: icon(false) };
SCENES["apple-icon"] = { w: 512, h: 512, widths: [180], moods: ["nuit"], file: "../../src/app/apple-icon.png", type: "image/png", draw: icon(true) };
