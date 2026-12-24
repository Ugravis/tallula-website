"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export const send = (data: object) => void navigator.sendBeacon("/api/trace", new Blob([JSON.stringify(data)], { type: "application/json" }));
let first = true;

/** Counts a page view, without a cookie or an identifier. */
export function Trace() {
  const path = usePathname();
  useEffect(() => {
    send({ type: "view", path, ref: first ? document.referrer.slice(0, 300) : location.origin, width: innerWidth });
    first = false;
  }, [path]);
  return null;
}
