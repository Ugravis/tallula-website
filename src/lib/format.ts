const PARIS = { timeZone: "Europe/Paris" } as const;
export const day = (t: number | Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", ...PARIS }).format(t);
export const dayTime = (t: number | Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", ...PARIS }).format(t);
export const number = (n: number) => n.toLocaleString("fr-FR");
