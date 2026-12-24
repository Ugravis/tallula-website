"use client";
import { useEffect, useState } from "react";
import { Gaze } from "@/components/gaze";
import { Layers } from "@/components/layers";
import { media } from "@/lib/media";
import css from "./home.module.css";

/** The cat, close up. She turns her head to the pointer and her eyes follow it. */
export function Hero() {
  return (
    <Layers
      className={css.stage}
      ratio={[4, 3]}
      widths={[800, 1200, 1600, 2800]}
      sizes="(max-aspect-ratio: 1/1) 164vw, 134svh"
      sheets={[
        { name: "ciel", near: 10, far: 150, eager: true, over: <Sweep /> },
        { name: "buste", near: -6, far: 60 },
        { name: "tete", near: -17, far: 48, eager: true, alt: "Une chatte noire aux yeux bleus vous regarde bien en face, devant un soleil de vitrail.", over: <Gaze view={[1600, 1200]} at={[900, 550]} apart={168.56} scale={1.72} /> },
        { name: "museau", near: -30, far: 42 },
      ]}
    />
  );
}

/** Light walking behind the glass. It lights up once the page is there, so that it never delays the cat. */
function Sweep() {
  const [lit, setLit] = useState(false);
  useEffect(() => {
    let wait: ReturnType<typeof setTimeout>;
    const light = () => (wait = setTimeout(() => setLit(true), 600));
    if (document.readyState === "complete") light();
    else addEventListener("load", light, { once: true });
    return () => {
      clearTimeout(wait);
      removeEventListener("load", light);
    };
  }, []);
  return lit && <span className={css.sweep} style={{ maskImage: `url("${media("ciel-masque.avif")}")` }}><i /></span>;
}
