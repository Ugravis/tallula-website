import { preload } from "react-dom";

type Props = { name: string; alt: string; sizes: string; ratio?: [number, number]; widths?: number[]; className?: string; eager?: boolean };

/** A picture with a night and a dawn version. Both are lazy, so the one the theme hides is not downloaded. */
export function Themed({ name, alt, sizes, ratio = [16, 9], widths = [640, 1100, 1600], className = "", eager = false }: Props) {
  const set = (mood: string) => widths.map((w) => `/media/${name}-${mood}-${w}.webp ${w}w`).join(", ");
  if (eager) preload(`/media/${name}-nuit-${widths[1]}.webp`, { as: "image", imageSrcSet: set("nuit"), imageSizes: sizes });
  const w = widths.at(-1)!;
  return (
    <>
      {(["nuit", "aube"] as const).map((mood) => (
         
        <img key={mood} src={`/media/${name}-${mood}-${widths[1] ?? w}.webp`} srcSet={set(mood)} sizes={sizes} width={w} height={Math.round((w * ratio[1]) / ratio[0])}
          alt={alt} loading="lazy" decoding="async" className={`${mood === "nuit" ? "of-night" : "of-dawn"} ${className}`} />
      ))}
    </>
  );
}
