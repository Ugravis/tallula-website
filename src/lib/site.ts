export const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
/** False everywhere except the real deployment: search engines are kept out until then. */
export const IS_PUBLIC = process.env.PRODUCTION === "true";
export const absolute = (path: string) => `${SITE_URL}${path}`;
