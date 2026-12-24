"use client";
import { useEffect, useRef } from "react";
import { getPrefs } from "@/lib/prefs";
import { FRAGMENT, VERTEX } from "./cat-shader";
import css from "./home.module.css";

const SRC = [800, 1280, 1600];
const SIZES = "(max-width: 700px) 36rem, (max-width: 760px) 180vw, 110vw";

/** The cat of the first screen. The picture alone is enough; WebGL adds the light, the gaze and the blinking. */
export function Cat() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const cv = canvas.current!;
    const im = img.current!;
    const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const program = build(gl);
    if (!program) return;
    const at = (n: string) => gl.getUniformLocation(program, n);
    const u = { res: at("res"), light: at("light"), gaze: at("gaze"), px: at("px"), box: at("box"), dawn: at("dawn"), lid: at("lid"), wake: at("wake"), time: at("time") };

    let raf = 0;
    let visible = true;
    let ready = false;
    let start = 0;
    let pointer: [number, number] | null = null;
    let seen = -1e9;
    let blinkAt = 3600;
    let dawn = getPrefs().theme === "aube" ? 1 : 0;
    const light = { x: 0.2, y: 0.1 };
    const gaze = { x: 0, y: 0 };

    const load = () => {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.uniform2f(u.px, 1 / im.naturalWidth, 1 / im.naturalHeight);
      ready = true;
      raf = requestAnimationFrame(frame);
    };

    const frame = (now: number) => {
      raf = 0;
      if (!ready || gl.isContextLost()) return;
      start ||= now;
      const t = now - start;
      const calm = getPrefs().calm;
      const dpr = Math.min(devicePixelRatio, 1.6);
      const c = cv.getBoundingClientRect();
      const b = im.getBoundingClientRect();
      const [w, h] = [Math.round(c.width * dpr), Math.round(c.height * dpr)];
      if (cv.width !== w || cv.height !== h) [cv.width, cv.height] = [w, h];

      const followed = pointer && now - seen < 7000;
      const [tx, ty] = calm ? [0.3, 0.1] : followed ? [(pointer![0] - b.left) / b.width, (pointer![1] - b.top) / b.height] : [0.5 + 0.34 * Math.sin(t / 3300), 0.34 + 0.26 * Math.sin(t / 2350 + 1)];
      const k = calm ? 1 : 0.075;
      light.x += (tx - light.x) * k;
      light.y += (ty - light.y) * k;
      const [dx, dy] = [light.x - 0.5, light.y - 0.487];
      const far = Math.hypot(dx * 1.78, dy) || 1;
      const pull = calm ? 0 : Math.min(1, far * 2.4);
      // Looks jump, then hold: closer to a real cat than a smooth glide
      const [gx, gy] = [((dx * 1.78) / far) * 0.0092 * pull, (dy / far) * 0.0095 * pull];
      if (Math.hypot(gx - gaze.x, gy - gaze.y) > 0.0016) {
        gaze.x += (gx - gaze.x) * 0.35;
        gaze.y += (gy - gaze.y) * 0.35;
      }
      const target = getPrefs().theme === "aube" ? 1 : 0;
      dawn += (target - dawn) * (calm ? 1 : 0.06);
      let lid = calm ? 0 : Math.max(0, 1 - Math.max(0, t - 500) / 900);
      if (!calm && t > blinkAt) {
        const q = (t - blinkAt) / 260;
        lid = Math.max(lid, Math.sin(Math.PI * Math.min(1, q)) ** 0.7);
        if (q >= 1) blinkAt = t + (Math.random() < 0.18 ? 180 : 2600 + Math.random() * 5200);
      }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.res, w, h);
      gl.uniform4f(u.box, (b.left - c.left) * dpr, (b.top - c.top) * dpr, b.width * dpr, b.height * dpr);
      gl.uniform2f(u.light, light.x, light.y);
      gl.uniform2f(u.gaze, gaze.x, gaze.y);
      gl.uniform1f(u.dawn, dawn);
      gl.uniform1f(u.lid, lid);
      gl.uniform1f(u.wake, calm ? 1 : Math.min(1, Math.max(0, (t - 1100) / 2400)));
      gl.uniform1f(u.time, calm ? 0 : (t / 1000) % 10);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      cv.parentElement!.dataset.live = "true";
      if (visible) raf = requestAnimationFrame(frame);
    };
    const move = (e: PointerEvent) => {
      pointer = [e.clientX, e.clientY];
      seen = performance.now();
    };
    const watch = new IntersectionObserver(([e]) => {
      visible = e!.isIntersecting;
      if (visible && !raf && ready) raf = requestAnimationFrame(frame);
    });
    watch.observe(cv);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", move, { passive: true });
    if (im.complete && im.naturalWidth) load();
    else im.addEventListener("load", load, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      visible = ready = false;
      watch.disconnect();
      im.removeEventListener("load", load);
      removeEventListener("pointermove", move);
      removeEventListener("pointerdown", move);
      delete cv.parentElement?.dataset.live;
    };
  }, []);

  return (
    <div className={css.cat}>
      <img ref={img} src="/media/chat-1280.webp" srcSet={SRC.map((w) => `/media/chat-${w}.webp ${w}w`).join(", ")} sizes={SIZES} width={1600} height={900} alt="Un chat noir aux yeux bleu glacier vous regarde, de face, dans la pénombre." fetchPriority="high" />
      <canvas ref={canvas} aria-hidden="true" />
    </div>
  );
}

function build(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      if (!gl.isContextLost()) console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  return program;
}
