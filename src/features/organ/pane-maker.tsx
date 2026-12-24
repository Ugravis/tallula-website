"use client";
import { useEffect, useRef, useState } from "react";
import { Field } from "@/components/field";
import type { Recipe } from "@/lib/perfume";
import { usePrefs } from "@/lib/prefs";
import { drawPane, H, W } from "./pane";
import css from "./pane.module.css";

type Props = { recipe: Recipe; name: string; phrases: { label: string; text: string }[]; sign: string };

/** The perfume as a stained-glass window, with a sentence, ready to be shared as a picture. */
export function PaneMaker({ recipe, name: given, phrases, sign }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { theme } = usePrefs();
  const [name, setName] = useState(given);
  const [phrase, setPhrase] = useState(phrases[0]?.text ?? "");
  const [say, setSay] = useState("");
  useEffect(() => {
    const cv = canvas.current!;
    const style = getComputedStyle(cv.closest("dialog")!.querySelector("h2")!);
    const fonts = { title: style.fontFamily, body: getComputedStyle(cv).fontFamily };
    const draw = () => drawPane(cv, { recipe, name: name.trim() || "Sans nom", phrase, sign, night: theme === "nuit", fonts });
    draw();
    let on = true;
    void Promise.all([document.fonts.load(`40px ${fonts.title}`), document.fonts.load(`italic 40px ${fonts.body}`)]).then(() => on && draw());
    return () => void (on = false);
  }, [recipe, name, phrase, sign, theme]);

  const file = async () => new File([await new Promise<Blob>((ok) => canvas.current!.toBlob((b) => ok(b!), "image/png"))], "mon-vitrail-tallula.png", { type: "image/png" });
  const save = async () => {
    const url = URL.createObjectURL(await file());
    Object.assign(document.createElement("a"), { href: url, download: "mon-vitrail-tallula.png" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setSay("L’image est enregistrée, au format d’une publication Instagram.");
  };
  const share = async () => {
    const f = await file();
    if (!navigator.canShare?.({ files: [f] })) return save();
    // Closing the sheet without choosing anything is not an error
    await navigator.share({ files: [f], title: name || "Mon vitrail" }).catch(() => {});
  };
  return (
    <div className={css.maker}>
      <canvas ref={canvas} width={W} height={H} role="img" aria-label={`Vitrail du parfum ${name || "sans nom"}. ${phrase}`} />
      <Field><label htmlFor="vitrail-nom">Son nom</label><input id="vitrail-nom" value={name} maxLength={50} onChange={(e) => setName(e.target.value)} autoComplete="off" /></Field>
      <Field><label htmlFor="vitrail-phrase">Votre phrase</label><textarea id="vitrail-phrase" rows={2} value={phrase} maxLength={130} onChange={(e) => setPhrase(e.target.value)} /></Field>
      <div className={css.row}>{phrases.map((p) => <button key={p.label} type="button" className="btn small" aria-pressed={phrase === p.text} onClick={() => setPhrase(p.text)}>{p.label}</button>)}</div>
      <div className={css.row}>
        <button type="button" className="btn full" onClick={share}>Partager</button>
        <button type="button" className="btn" onClick={save}>Enregistrer l’image</button>
      </div>
      <p role="status" className="note">{say}</p>
    </div>
  );
}
