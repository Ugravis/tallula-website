"use client";
import { useEffect, useRef, useState } from "react";
import { HiddenCat } from "@/features/cats/hidden-cat";
import { getPrefs, usePrefs } from "@/lib/prefs";
import css from "./map.module.css";

export type Place = { id: string; name: string; smell: string; text: string };
/** Position in a 100 × 100 square around the house, colour of the smell, reach and strength. */
const SPOT: Record<string, { x: number; y: number; c: string; r: number; s: number }> = {
  grille: { x: 50, y: 50, c: "#9b7bff", r: 0.17, s: 1.15 },
  suv: { x: 41, y: 57, c: "#e08a3c", r: 0.09, s: 0.85 },
  parc: { x: 24, y: 24, c: "#4fbf7a", r: 0.2, s: 0.95 },
  boulangerie: { x: 76, y: 31, c: "#ffc15e", r: 0.14, s: 1 },
  librairie: { x: 81, y: 66, c: "#d9c7a0", r: 0.13, s: 0.8 },
  quinze: { x: 60, y: 42, c: "#6cc6ff", r: 0.09, s: 0.8 },
  dix: { x: 35, y: 42, c: "#ff6f91", r: 0.085, s: 0.8 },
  boutique: { x: 30, y: 79, c: "#ff9d5c", r: 0.12, s: 0.95 },
};

export function ScentMap({ places }: { places: Place[] }) {
  const [on, setOn] = useState("grille");
  const place = places.find((p) => p.id === on) ?? places[0]!;
  return (
    <div className={css.page}>
      <div className={css.map}>
        <Field ids={places.map((p) => p.id)} on={place.id} />
        <svg viewBox="0 0 100 100" className={css.streets} aria-hidden="true">
          <circle cx="50" cy="50" r="47" />
          <path d="M4 61C24 60 38 55 50 53S78 44 97 41M50 53C49 38 40 24 37 5M50 53c5 14 16 27 34 38M37 14c14 6 28 10 47 7M41 55C36 66 30 78 24 90M72 45c4 12 10 20 21 27M8 38c10 3 20 4 34 4" />
        </svg>
        <ul>
          {places.map((p) => (
            <li key={p.id} data-flip={SPOT[p.id]!.x > 65 || undefined} style={{ left: `${SPOT[p.id]!.x}%`, top: `${SPOT[p.id]!.y}%` }}>
              <button type="button" aria-pressed={p.id === place.id} onClick={() => setOn(p.id)}><i style={{ background: SPOT[p.id]!.c }} /><span>{p.name}</span></button>
            </li>
          ))}
        </ul>
        <HiddenCat id="quartier" pose="guet" glass style={{ left: "44%", top: "61%", width: "2.6rem" }} />
        <p className={css.scale}>800 mètres, elle ne va pas plus loin</p>
      </div>
      <div className={css.card} aria-live="polite" key={place.id}>
        <h2>{place.name}</h2>
        <p className={css.smell}><i style={{ background: SPOT[place.id]!.c }} />{place.smell}</p>
        <p>{place.text}</p>
      </div>
    </div>
  );
}

const FRAGMENT = `precision highp float;
uniform vec2 res; uniform float t, dawn; uniform vec4 spot[8]; uniform vec4 tint[8];
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res;
  vec2 w = p + .055 * (vec2(fbm(p * 5. + t * .05), fbm(p * 5. + 9. - t * .04)) - .47) * 2.;
  float sum = 0.; vec3 col = vec3(0.); float weight = 0.;
  for (int i = 0; i < 8; i++) {
    vec2 d = w - spot[i].xy;
    // The wind blows from the west: every smell trails to the right
    d.x -= max(0., d.x) * .28;
    float v = spot[i].w * exp(-dot(d, d) / (spot[i].z * spot[i].z)) * (1. + tint[i].a * .5);
    sum += v; col += tint[i].rgb * v; weight += v;
  }
  col /= max(weight, .001);
  float k = sum * 9. - t * .11;
  float width = fwidth(k);
  float line = 1. - smoothstep(.0, 1.6, abs(fract(k) - .5) / width - .15);
  float ring = 1. - smoothstep(.40, .475, length(p - .5));
  float body = smoothstep(.04, 1.05, sum);
  vec3 base = mix(col * body * .55, col, dawn);
  float a = mix(body * .8 + line * smoothstep(.03, .3, sum) * .8, body * .55 + line * smoothstep(.03, .3, sum) * .65, dawn) * ring;
  vec3 c = mix(base + col * line * .75, col * mix(.78, .42, line), dawn);
  gl_FragColor = vec4(c * a, a);
}`;

/** The smells themselves: level lines drifting outward, like a weather chart. */
function Field({ ids, on }: { ids: string[]; on: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef(on);
  const { calm } = usePrefs();
  const kick = useRef(() => {});
  useEffect(() => {
    now.current = on;
    kick.current();
  }, [on]);
  useEffect(() => {
    const cv = ref.current!;
    const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true });
    if (!gl?.getExtension("OES_standard_derivatives")) return;
    const program = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }"], [gl.FRAGMENT_SHADER, `#extension GL_OES_standard_derivatives : enable\n${FRAGMENT}`]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, "p");
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(program, n);
    const [res, time, dawn, spot, tint] = [u("res"), u("t"), u("dawn"), u("spot"), u("tint")];
    const list = Array.from({ length: 8 }, (_, i) => SPOT[ids[i] ?? ""]);
    gl.uniform4fv(spot, new Float32Array(list.flatMap((s) => (s ? [s.x / 100, s.y / 100, s.r, s.s] : [9, 9, 0.01, 0]))));
    const glow = new Float32Array(8);
    let raf = 0;
    let seen = true;
    const frame = (t: number) => {
      raf = 0;
      const side = Math.min(1100, Math.round(cv.clientWidth * Math.min(devicePixelRatio, 1.5)));
      if (cv.width !== side) cv.width = cv.height = side;
      ids.forEach((id, i) => (glow[i]! += ((id === now.current ? 1 : 0) - glow[i]!) * (calm ? 1 : 0.06)));
      gl.viewport(0, 0, side, side);
      gl.uniform2f(res, side, side);
      gl.uniform1f(time, calm ? 4 : t / 1000);
      gl.uniform1f(dawn, getPrefs().theme === "aube" ? 1 : 0);
      gl.uniform4fv(tint, new Float32Array(list.flatMap((s, i) => (s ? [1, 3, 5].map((k) => (parseInt(s.c.slice(k, k + 2), 16) / 255) ** 1.15).concat(glow[i]!) : [0, 0, 0, 0]))));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (seen && !calm) raf = requestAnimationFrame(frame);
    };
    kick.current = () => void (raf ||= requestAnimationFrame(frame));
    const watch = new IntersectionObserver(([e]) => {
      seen = e!.isIntersecting;
      if (seen) kick.current();
    });
    watch.observe(cv);
    const theme = new MutationObserver(() => kick.current());
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => {
      seen = false;
      cancelAnimationFrame(raf);
      watch.disconnect();
      theme.disconnect();
    };
  }, [calm, ids]);
  return <canvas ref={ref} aria-hidden="true" />;
}
