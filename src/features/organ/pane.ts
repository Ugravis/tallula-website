import { blend, NOTES, type Recipe } from "@/lib/perfume";

/** A picture in the shape Instagram shows whole in its feed. */
export const [W, H] = [1080, 1350];
const [CX, CY, R] = [540, 492, 404];
const BODY = "M-66 0C-94-18-98-84-76-136C-62-168-50-184-46-204L46-204C50-184 62-168 76-136C98-84 94-18 66 0Z";
const HEAD = "M-64-226C-72-262-66-288-62-304L-60-352C-42-340-28-322-20-308C-7-312 7-312 20-308C28-322 42-340 60-352L62-304C66-288 72-262 64-226C56-192 26-178 0-178C-26-178-56-192-64-226Z";
const TAIL = "M44-22C120-34 170 8 158 66C150 104 106 108 108 78C109 62 126 62 124 74";
const EYES = "M-46-250Q-28-268-10-250Q-28-234-46-250ZM46-250Q28-268 10-250Q28-234 46-250Z";

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const mix = (a: Rgb, b: Rgb, k: number): Rgb => a.map((v, i) => Math.round(v + (b[i]! - v) * k)) as Rgb;
const css = (c: Rgb, a = 1) => `rgb(${c.join(" ")} / ${a})`;

export type Pane = { recipe: Recipe; name: string; phrase: string; sign: string; night: boolean; fonts: { title: string; body: string } };

/**
 * A rose window made from a perfume: base notes around the cat, heart notes in the middle ring, head notes outside.
 * The recipe decides everything (colours, number of petals, cut of the glass), so the same perfume always gives the same window.
 */
export function drawPane(cv: HTMLCanvasElement, { recipe, name, phrase, sign, night, fonts }: Pane): void {
  const g = cv.getContext("2d")!;
  [cv.width, cv.height] = [W, H];
  const poured = NOTES.filter((n) => recipe[n.id]);
  let seed = NOTES.reduce((h, n) => (h * 31 + (recipe[n.id] ?? 0) + 7) % 2147483647, 17);
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) rnd();
  const heart = rgb(blend(recipe));
  const paper: Rgb = night ? [5, 7, 13] : [236, 228, 241];
  const ink = night ? "#05070d" : "#21163a";
  const white: Rgb = [255, 250, 236];
  const text = night ? "#eef1fa" : "#221a35";

  g.fillStyle = css(paper);
  g.fillRect(0, 0, W, H);
  const halo = g.createRadialGradient(CX, CY, R * 0.6, CX, CY, R * 1.75);
  halo.addColorStop(0, css(heart, night ? 0.55 : 0.6));
  halo.addColorStop(1, css(heart, 0));
  g.fillStyle = halo;
  g.fillRect(0, 0, W, H);

  const pane = (path: Path2D, c: Rgb, x: number, y: number, r: number) => {
    const tone = mix(c, rnd() > 0.5 ? white : [12, 6, 30], rnd() * 0.24);
    const light = g.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, css(mix(tone, white, night ? 0.3 : 0.26)));
    light.addColorStop(1, css(mix(tone, white, 0.02)));
    g.fillStyle = light;
    g.fill(path);
    g.strokeStyle = ink;
    g.lineWidth = 6;
    g.lineJoin = "round";
    g.stroke(path);
  };
  const at = (r: number, a: number): [number, number] => [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
  const drops = (f: string) => poured.filter((n) => n.family === f).flatMap((n) => Array.from({ length: recipe[n.id]! }, () => rgb(n.color)));

  const petals = 7 + (seed % 7);
  const cut = seed % 4;
  const rings = [
    { f: "tete", from: 0.72, to: 1, n: petals * 2 },
    { f: "coeur", from: 0.45, to: 0.72, n: petals * 2 },
    { f: "fond", from: 0.3, to: 0.45, n: petals },
  ];
  rings.forEach(({ f, from, to, n }, ring) => {
    const mine = drops(f);
    // A family left out keeps clear glass, tinted by the rest of the mix
    const colors: Rgb[] = mine.length ? mine : [mix(heart, white, 0.62), mix(heart, white, 0.4)];
    const [r0, r1] = [from * R, to * R];
    const step = 6.28319 / n;
    const shift = ring % 2 ? step / 2 : 0;
    for (let i = 0; i < n; i++) {
      const [a, b] = [i * step + shift - 1.5708, (i + 1) * step + shift - 1.5708];
      const m = (a + b) / 2;
      const c = colors[i % colors.length]!;
      const d = mix(colors[(i + 1) % colors.length]!, [30, 14, 60], 0.34);
      const [x, y] = at((r0 + r1) / 2, m);
      const cell = new Path2D();
      cell.arc(CX, CY, r1, a, b);
      cell.arc(CX, CY, r0, b, a, true);
      cell.closePath();
      if (n < 9 && ring === 2) { pane(cell, c, x, y, r1 - r0); continue; }
      pane(cell, d, x, y, r1 - r0);
      const inner = new Path2D();
      if ((cut + ring) % 4 === 0) {
        // Petal
        inner.moveTo(...at(r0, a));
        inner.quadraticCurveTo(...at(r1 * 1.0, a + step * 0.06), ...at(r1 * 0.985, m));
        inner.quadraticCurveTo(...at(r1 * 1.0, b - step * 0.06), ...at(r0, b));
        inner.arc(CX, CY, r0, b, a, true);
      } else if ((cut + ring) % 4 === 1) {
        // Lozenge
        inner.moveTo(...at(r0, m));
        inner.lineTo(...at((r0 + r1) / 2, b));
        inner.lineTo(...at(r1, m));
        inner.lineTo(...at((r0 + r1) / 2, a));
      } else if ((cut + ring) % 4 === 2) {
        // Drop
        inner.moveTo(...at(r0, m));
        inner.bezierCurveTo(...at(r0 + (r1 - r0) * 0.5, b + step * 0.08), ...at(r1 * 1.02, b - step * 0.05), ...at(r1 * 0.97, m));
        inner.bezierCurveTo(...at(r1 * 1.02, a + step * 0.05), ...at(r0 + (r1 - r0) * 0.5, a - step * 0.08), ...at(r0, m));
      } else {
        // Ray
        inner.moveTo(...at(r0, a));
        inner.lineTo(...at(r1, m));
        inner.lineTo(...at(r0, b));
        inner.arc(CX, CY, r0, b, a, true);
      }
      inner.closePath();
      pane(inner, c, x, y, (r1 - r0) * 0.8);
    }
  });
  g.lineWidth = 13;
  g.strokeStyle = ink;
  for (const k of [1, 0.72, 0.45]) {
    g.beginPath();
    g.arc(CX, CY, R * k, 0, 7);
    g.stroke();
  }
  // Pearls around the window: one for each drop
  const pearls = poured.flatMap((n) => Array.from({ length: recipe[n.id]! }, () => rgb(n.color)));
  pearls.forEach((c, i) => {
    const p = new Path2D();
    const [x, y] = at(R * 1.085, (i / pearls.length) * 6.28319 - 1.5708);
    p.arc(x, y, 14, 0, 7);
    pane(p, c, x - 4, y - 4, 16);
  });
  // The moon, and her in front of it
  const moon = new Path2D();
  moon.arc(CX, CY, R * 0.3, 0, 7);
  pane(moon, mix(heart, white, 0.78), CX, CY - 30, R * 0.3);
  g.save();
  g.translate(CX - 4, CY + 98);
  g.scale(0.53, 0.53);
  g.fillStyle = g.strokeStyle = ink;
  g.fill(new Path2D(BODY));
  g.fill(new Path2D(HEAD));
  g.lineWidth = 26;
  g.lineCap = "round";
  g.save();
  g.translate(0, -30);
  g.scale(1, 0.55);
  g.stroke(new Path2D(TAIL));
  g.restore();
  g.fillStyle = "#6fd0ff";
  g.fill(new Path2D(EYES));
  g.fillStyle = ink;
  for (const x of [-28, 28]) {
    g.beginPath();
    g.ellipse(x, -250, 3, 9, 0, 0, 7);
    g.fill();
  }
  g.restore();

  g.textAlign = "center";
  g.fillStyle = text;
  let size = 104;
  do g.font = `400 ${(size -= 4)}px ${fonts.title}`;
  while (g.measureText(name).width > W - 150 && size > 40);
  g.fillText(name, CX, 1052);
  g.font = `italic 400 37px ${fonts.body}`;
  const lines = wrap(g, phrase, W - 210).slice(0, 3);
  lines.forEach((l, i) => g.fillText(l, CX, 1122 + i * 50));
  g.globalAlpha = 0.72;
  g.font = `400 29px ${fonts.body}`;
  g.fillText(sign, CX, H - 48);
  g.globalAlpha = 1;
}

function wrap(g: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  for (const w of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && g.measureText(`${last} ${w}`).width <= max) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  return lines;
}
