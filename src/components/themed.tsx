import { preload } from "react-dom";
import { media } from "@/lib/media";

type Props = { name: string; alt: string; sizes: string; ratio?: [number, number]; widths?: number[]; className?: string; eager?: boolean };

/** A picture with a night and a dawn version. Both are lazy, so the one the theme hides is not downloaded. */
export function Themed({ name, alt, sizes, ratio = [1, 1], widths = [480, 640, 900, 1400], className = "", eager = false }: Props) {
  const set = (mood: string) => widths.map((w) => `${media(`${name}-${mood}-${w}.avif`)} ${w}w`).join(", ");
  const w = widths.at(-1)!;
  if (eager) preload(media(`${name}-nuit-${w}.avif`), { as: "image", type: "image/avif", imageSrcSet: set("nuit"), imageSizes: sizes, fetchPriority: "high" });
  return (
    <>
      {(["nuit", "aube"] as const).map((mood) => (
        <img key={mood} src={media(`${name}-${mood}-${w}.avif`)} srcSet={set(mood)} sizes={sizes} width={w} height={Math.round((w * ratio[1]) / ratio[0])}
          alt={alt} loading="lazy" decoding="async" className={`${mood === "nuit" ? "of-night" : "of-dawn"} ${className}`} />
      ))}
    </>
  );
}
