/** Why a reader reports a message. The last one asks for a few words. */
export const REASONS = {
  haine: "Propos injurieux ou haineux",
  pub: "Publicité ou message indésirable",
  prive: "Informations personnelles",
  fin: "Dévoile la fin du récit",
  autre: "Autre raison",
} as const;
export type Reason = keyof typeof REASONS;
export const REASON_MAX = 200;
