"use client";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { setSound, toggleSound, useSound } from "@/lib/sound";
import { useWorn, wear } from "@/lib/worn";
import { SoundOff, SoundOn } from "./icons";
import css from "./sound.module.css";

/** The loudspeaker of the header and the small panel it opens: on or off, volume, perfume worn. */
export function SoundPanel() {
  const { volume } = usePrefs();
  const on = useSound();
  const worn = useWorn();
  const level = on ? volume : 0;
  return (
    <>
      <button type="button" className="icon" popoverTarget="son" aria-label="Son et volume" title="Son et volume">{level ? <SoundOn /> : <SoundOff />}</button>
      <div id="son" popover="auto" className={css.panel} role="group" aria-label="Son et volume">
        <div className={css.row}>
          <SoundSwitch />
          <input type="range" min={0} max={100} step={5} value={level} aria-label="Volume" aria-valuetext={level ? `${level} %` : "Coupé"} style={{ "--at": `${level}%` } as React.CSSProperties} onChange={(e) => { const v = +e.target.value; if (v) setPrefs({ volume: v }); if (!!v !== on) setSound(!!v); }} />
          <output>{level ? `${level} %` : "Coupé"}</output>
        </div>
        {worn && <p className={css.worn}><span>La musique suit <b>{worn.name}</b></span><button type="button" onClick={() => wear(null)}>Retirer ce parfum</button></p>}
      </div>
    </>
  );
}

export function SoundSwitch() {
  const on = useSound();
  const label = on ? "Couper le son" : "Remettre le son";
  return <button type="button" className="icon" aria-label={label} title={label} onClick={toggleSound}>{on ? <SoundOn /> : <SoundOff />}</button>;
}
