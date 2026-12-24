/** Reading preferences: shape, defaults, and the script that applies them before the first paint. */
export type Prefs = {
  theme: "nuit" | "aube";
  size: number;
  leading: number;
  font: "serif" | "lisible";
  contrast: boolean;
  calm: boolean;
  volume: number;
  sound: boolean;
  traces: boolean;
};
export const DEFAULTS: Prefs = { theme: "nuit", size: 100, leading: 195, font: "serif", contrast: false, calm: false, volume: 60, sound: true, traces: false };
export const KEY = "tallula-confort";

/** Runs before the first paint so that a stored theme never flashes. Keep in step with `apply`. */
export const BOOT = `try{var p=Object.assign(${JSON.stringify(DEFAULTS)},{contrast:matchMedia("(prefers-contrast: more)").matches,calm:matchMedia("(prefers-reduced-motion: reduce)").matches},JSON.parse(localStorage.getItem("${KEY}")||"{}")),h=document.documentElement,d=h.dataset;d.theme=p.theme;d.font=p.font;d.contrast=p.contrast;d.calm=p.calm;h.style.setProperty("--size",p.size/100);h.style.setProperty("--leading",p.leading/100);if(JSON.parse(localStorage.getItem("tallula-lecture")||"{}").done)d.done="true"}catch(e){}`;

