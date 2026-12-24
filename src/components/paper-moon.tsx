import { moonPath } from "@/lib/moon";
import css from "./paper-moon.module.css";
import { Themed } from "./themed";

/** Tonight's moon in panes of paper: the lit part shines, the rest is only hinted at. */
export function PaperMoon({ phase, label }: { phase: number; label: string }) {
  return (
    <div className={css.moon} role="img" aria-label={label}>
      <svg width="0" height="0" aria-hidden="true"><clipPath id="lune-du-soir" clipPathUnits="objectBoundingBox"><path transform="translate(.5 .5) scale(.005)" d={moonPath(phase, 100)} /></clipPath></svg>
      <div className={css.dark}><Themed name="lune" alt="" sizes="21rem" widths={[360, 600]} /></div>
      <div style={{ clipPath: "url(#lune-du-soir)" }}><Themed name="lune" alt="" sizes="21rem" widths={[360, 600]} /></div>
    </div>
  );
}
