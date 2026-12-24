import type { PRESENCES } from "@/content/texts";

/** The object that stands for each character: picture and description. */
export const VIEW: Record<(typeof PRESENCES)[number], [name: string, alt: string]> = {
  elle: ["barrette", "Une barrette argentée en forme de vague, couverte de strass."],
  chatte: ["chat", "Une chatte noire aux yeux bleus, de face."],
  lui: ["livres", "Une étagère de livres d’art, l’un d’eux penché."],
  biscuits: ["cookies", "Une assiette de cookies dont un est entamé."],
  boutique: ["miroir", "Un petit miroir au cadre couvert de feuilles dorées."],
  enfant: ["bol", "Un bol de croquettes et quelques-unes tombées à côté."],
  sonne: ["cles", "Deux grosses clefs anciennes sur un anneau."],
  quinze: ["fenetre", "Une fenêtre à rideaux qui donne sur des toits, une tasse fumante au bord."],
  dix: ["ongles", "Une main aux longs ongles incrustés de pierres."],
};
