type P = [number, number];

/**
 * A cat walking to the right, drawn from the bones out. Units: the shoulder stands 0.62 above the ground,
 * the body is one unit long. `t` drives the gait, `mood` the tail and the head.
 */
export function drawCat(g: CanvasRenderingContext2D, x: number, y: number, size: number, t: number, mood: number, night: boolean): void {
  const step = t * 1.15;
  const bob = Math.sin(step * Math.PI * 4) * 0.008;
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.lineCap = g.lineJoin = "round";
  const ink = night ? "#020308" : "#0b0713";
  const rim = night ? "rgba(140,175,235,.55)" : "rgba(255,214,190,.6)";

  // Legs in the order of a walk: hind left, front left, hind right, front right
  const legs = [[0, 0.5], [0.25, 0], [0.5, 0.5], [0.75, 0]] as const;
  legs.forEach(([phase, hind], i) => leg(g, hind > 0, (step + phase) % 1, i < 2 ? shade(night) : ink, bob));
  // Tail: carried high, the tip answers a little late
  const s = (k: number) => Math.sin(t * 1.3 + mood - k * 1.5) * 0.07 * k;
  const base: P = [-0.47, -0.56 + bob];
  g.strokeStyle = ink;
  const tail: P[] = Array.from({ length: 16 }, (_, i) => {
    const k = i / 15;
    return [base[0] - 0.22 * Math.sin(k * 1.9) + 0.09 * k * k + s(k * 2.2) * 0.8, base[1] - 0.58 * k + 0.1 * Math.sin(k * 3.1)];
  });
  for (let i = 1; i < tail.length; i++) {
    g.lineWidth = 0.082 - 0.03 * (i / 15);
    g.beginPath();
    g.moveTo(...tail[i - 1]!);
    g.lineTo(...tail[i]!);
    g.stroke();
  }
  // Body: rump, soft belly, shoulder blades that rise with each step
  const blade = Math.sin(step * Math.PI * 2) * 0.012;
  const body = new Path2D();
  body.moveTo(-0.5, -0.5 + bob);
  body.bezierCurveTo(-0.5, -0.66 + bob, -0.34, -0.69 + bob, -0.2, -0.645 + bob);
  body.bezierCurveTo(-0.06, -0.605 + bob, 0.08, -0.62 + bob, 0.2, -0.675 + bob + blade);
  body.bezierCurveTo(0.3, -0.71 + bob, 0.38, -0.73 + bob, 0.48, -0.77 + bob);
  body.lineTo(0.56, -0.6 + bob);
  body.bezierCurveTo(0.5, -0.45 + bob, 0.4, -0.35 + bob, 0.28, -0.34 + bob);
  body.bezierCurveTo(0.1, -0.33 + bob, -0.1, -0.38 + bob, -0.24, -0.37 + bob);
  body.bezierCurveTo(-0.42, -0.34 + bob, -0.5, -0.4 + bob, -0.5, -0.5 + bob);
  g.fillStyle = ink;
  g.fill(body);
  // Head, seen from the side and slightly forward
  const nod = Math.sin(step * Math.PI * 4 + 0.6) * 0.01 + Math.sin(t * 0.31 + mood) * 0.02;
  g.save();
  g.translate(0.585, -0.76 + bob + nod);
  g.rotate(Math.sin(t * 0.23 + mood * 2) * 0.07);
  const head = new Path2D();
  head.moveTo(-0.115, 0.05);
  head.bezierCurveTo(-0.14, -0.05, -0.11, -0.095, -0.085, -0.115);
  head.lineTo(-0.075, -0.225);
  head.quadraticCurveTo(-0.01, -0.185, 0.012, -0.128);
  head.lineTo(0.045, -0.125);
  head.lineTo(0.072, -0.205);
  head.quadraticCurveTo(0.105, -0.15, 0.1, -0.09);
  head.bezierCurveTo(0.135, -0.055, 0.15, -0.02, 0.185, 0.012);
  head.quadraticCurveTo(0.198, 0.04, 0.17, 0.058);
  head.bezierCurveTo(0.12, 0.1, 0.02, 0.125, -0.06, 0.1);
  head.closePath();
  g.fill(head);
  g.lineWidth = 0.009;
  g.strokeStyle = rim;
  g.beginPath();
  g.moveTo(-0.085, -0.115);
  g.lineTo(-0.075, -0.225);
  g.quadraticCurveTo(-0.01, -0.185, 0.012, -0.128);
  g.lineTo(0.045, -0.125);
  g.lineTo(0.072, -0.205);
  g.quadraticCurveTo(0.105, -0.15, 0.1, -0.09);
  g.stroke();
  const wink = (t + mood * 3) % 5.3 < 0.16 ? 0.1 : 1;
  g.fillStyle = "#a8dcff";
  g.shadowColor = "#7cc4ff";
  g.shadowBlur = size * 0.1;
  g.beginPath();
  g.ellipse(0.088, -0.022, 0.017, 0.02 * wink, 0.35, 0, 7);
  g.fill();
  g.restore();
  // Starlight along the back
  g.strokeStyle = rim;
  g.lineWidth = 0.01;
  g.beginPath();
  g.moveTo(-0.485, -0.6 + bob);
  g.bezierCurveTo(-0.44, -0.67 + bob, -0.3, -0.68 + bob, -0.2, -0.645 + bob);
  g.bezierCurveTo(-0.06, -0.605 + bob, 0.08, -0.62 + bob, 0.2, -0.675 + bob + blade);
  g.bezierCurveTo(0.3, -0.71 + bob, 0.38, -0.73 + bob, 0.46, -0.8 + bob);
  g.stroke();
  g.restore();
}
const shade = (night: boolean) => (night ? "#070b16" : "#1b1428");

/** Hip or shoulder, knee, paw. On the ground two thirds of the time, then lifted and brought forward. */
function leg(g: CanvasRenderingContext2D, hind: boolean, p: number, color: string, bob: number): void {
  const top: P = hind ? [-0.36, -0.5 + bob] : [0.33, -0.5 + bob];
  const reach = 0.17;
  const down = 0.64;
  const k = p < down ? p / down : (p - down) / (1 - down);
  const px = top[0] + (hind ? 0.0 : 0.02) + (p < down ? reach - 2 * reach * k : -reach + 2 * reach * (k * k * (3 - 2 * k)));
  const lift = p < down ? 0 : Math.sin(Math.PI * k) * 0.09;
  const paw: P = [px, -0.018 - lift];
  const bend = 0.05 + lift * 0.9;
  const mid = (a: P, b: P, q: number): P => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
  g.strokeStyle = color;
  const line = (a: P, b: P, w: number) => {
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
  };
  if (hind) {
    // Knee forward, hock backward
    const knee: P = [mid(top, paw, 0.42)[0] + 0.07 + bend * 0.5, mid(top, paw, 0.42)[1]];
    const hock: P = [mid(top, paw, 0.74)[0] - 0.075, mid(top, paw, 0.74)[1] - lift * 0.3];
    line(top, knee, 0.17);
    line(knee, hock, 0.085);
    line(hock, paw, 0.06);
  } else {
    const elbow: P = [mid(top, paw, 0.42)[0] - 0.045 - bend * 0.3, mid(top, paw, 0.42)[1]];
    const wrist: P = [mid(top, paw, 0.8)[0] + bend * 0.45, mid(top, paw, 0.8)[1] - lift * 0.25];
    line(top, elbow, 0.12);
    line(elbow, wrist, 0.072);
    line(wrist, paw, 0.058);
  }
  line(paw, [paw[0] + 0.045, paw[1]], 0.045);
}
