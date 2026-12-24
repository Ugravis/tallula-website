"use client";
import { DEFAULTS, resetPrefs, setPrefs, usePrefs } from "@/lib/prefs";
import { switchTheme } from "@/lib/switch-theme";
import { Dialog } from "./dialog";
import css from "./comfort.module.css";

function Range({ name, label, value, min, max, step, unit, onChange }: { name: string; label: string; value: number; min: number; max: number; step: number; unit: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <label className={css.range}>
      <span>{label}</span><output htmlFor={name}>{unit(value)}</output>
      <input id={name} type="range" min={min} max={max} step={step} value={value} aria-valuetext={unit(value)} onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}
const Switch = ({ label, help, checked, onChange }: { label: string; help: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <label className={css.switch}>
    <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span>{label}<small>{help}</small></span>
  </label>
);

/** Reading comfort, kept on the device. */
export function Comfort({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = usePrefs();
  return (
    <Dialog open={open} onClose={onClose} title="Confort de lecture">
      <fieldset className={css.themes}>
        <legend className="sr">Thème</legend>
        {([["nuit", "Nuit sans lune"], ["aube", "Aube"]] as const).map(([id, name]) => (
          <label key={id} data-mood={id}><input type="radio" name="theme" checked={p.theme === id} onChange={(e) => switchTheme(id, e.currentTarget)} /><span>{name}</span></label>
        ))}
      </fieldset>
      <p className={css.sample}>Elle avance, sans bruit, le long du mur.</p>
      <Range name="size" label="Taille du texte" value={p.size} min={85} max={180} step={5} unit={(v) => `${v} %`} onChange={(size) => setPrefs({ size })} />
      <Range name="leading" label="Espace entre les lignes" value={p.leading} min={140} max={240} step={5} unit={(v) => (v / 100).toLocaleString("fr-FR")} onChange={(leading) => setPrefs({ leading })} />
      <Range name="volume" label="Volume de l’ambiance" value={p.volume} min={0} max={100} step={5} unit={(v) => `${v} %`} onChange={(volume) => setPrefs({ volume })} />
      <Switch label="Police très lisible" help="Atkinson Hyperlegible, dessinée pour la basse vision" checked={p.font === "lisible"} onChange={(v) => setPrefs({ font: v ? "lisible" : "serif" })} />
      <Switch label="Contraste renforcé" help="Fond uni, textes plus francs" checked={p.contrast} onChange={(contrast) => setPrefs({ contrast })} />
      <Switch label="Mode calme" help="Arrête la pluie, les lueurs et tous les mouvements" checked={p.calm} onChange={(calm) => setPrefs({ calm })} />
      <button type="button" className="btn small" onClick={resetPrefs} disabled={p.size === DEFAULTS.size && p.leading === DEFAULTS.leading && p.font === DEFAULTS.font && p.volume === DEFAULTS.volume && !p.contrast && !p.calm}>Revenir aux réglages d’origine</button>
    </Dialog>
  );
}
