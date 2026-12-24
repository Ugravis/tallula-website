export const NAV = [
  { href: "/recit", name: "Le récit", hint: "Le texte intégral" },
  { href: "/personnages", name: "Les personnages", hint: "Un objet, une odeur, un geste" },
  { href: "/cabinet", name: "Le cabinet", hint: "Les objets à éclairer" },
  { href: "/orgue-a-parfums", name: "L’orgue à parfums", hint: "Composer une odeur unique" },
  { href: "/quartier", name: "Le quartier", hint: "Une carte à l’odorat" },
  { href: "/echos", name: "Les échos", hint: "Tableaux, films et danses" },
  { href: "/livre-d-or", name: "Le livre d’or", hint: "Laisser un mot" },
  { href: "/autrice", name: "L’autrice", hint: "Qui je suis, ou presque" },
] as const;
/** In the menu and the footer, but kept away from search engines: the page speaks to those who know the ending. */
export const ROOFS = { href: "/les-toits", name: "Les toits", hint: "Certaines nuits" } as const;
/** Columns of the footer. */
export const COLUMNS = [
  { title: "Lire", links: ["/recit", "/personnages", "/livre-d-or"] },
  { title: "Explorer", links: ["/cabinet", "/orgue-a-parfums", "/quartier", "/echos"] },
] as const;
export const LEGAL = [
  { href: "/accessibilite", name: "Accessibilité" },
  { href: "/mentions-legales", name: "Mentions légales" },
  { href: "/confidentialite", name: "Confidentialité" },
] as const;
