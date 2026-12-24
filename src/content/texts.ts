/**
 * Every editable sentence of the site, page by page: [name shown in the admin, default text].
 * `*word*` makes italics, a blank line starts a paragraph. An empty default means the block stays
 * hidden until someone writes it in the admin.
 */
type Entry = readonly [label: string, value: string];
const page = <T extends Record<string, Entry>>(label: string, path: string, entries: T) => ({ label, path, entries });

const presence = (nom: string, objet: string, odeur: string, geste: string, texte: string) => ({ nom, objet, odeur, geste, texte });
const flat = <K extends string, F extends string>(items: Record<K, Record<F, string>>, labels: Record<F, string>) =>
  Object.fromEntries(
    Object.entries<Record<F, string>>(items).flatMap(([id, fields]) =>
      Object.entries<string>(fields).map(([f, v]) => [`${id}.${f}`, [`${fields["nom" as F] || id} : ${labels[f as F]}`, v]]),
    ),
  ) as unknown as Record<`${K}.${F}`, Entry>;

export const PRESENCES = ["elle", "chatte", "lui", "biscuits", "boutique", "enfant", "sonne", "quinze", "dix"] as const;
export const OBJETS = ["barrette", "medaillon", "miroir", "cookies", "parfum", "bible"] as const;
export const LIEUX = ["grille", "suv", "parc", "boulangerie", "librairie", "quinze", "dix", "boutique"] as const;
export const ECHOS = ["nattier", "renoir", "lempicka", "cocteau", "parc", "sirene", "matrix", "griffes", "peterpan"] as const;

export const TEXTS = {
  accueil: page("Accueil", "/", {
    accroche: ["Accroche sous le titre", "Une femme accepte de devenir chatte pour approcher l’homme qu’elle aime. Il lui reste quelques lunes avant d’oublier pourquoi."],
    heureTitre: ["L’heure du chat (minuit à 4 h) : titre", "L’heure du chat"],
    heureTexte: ["L’heure du chat (minuit à 4 h) : texte. Aperçu à toute heure : ajoutez ?heure=chat à l’adresse de l’accueil", "Entre minuit et quatre heures, la rue change de propriétaire.\n\nLes fenêtres s’éteignent une à une, en commençant par les plus sages. Il en reste toujours une. Je la connais : elle a la couleur du miel, et elle ne dit jamais pourquoi elle veille.\n\nLe trottoir sent le fer de la grille et la glycine mouillée. Très loin, quelqu’un rentre chez lui, d’un pas que je reconnaîtrais entre mille.\n\nJe ne dors pas non plus. Je m’assieds là où le mur garde la chaleur du jour, je plie mes pattes sous moi et j’attends que la lumière bouge.\n\nSi vous lisez ceci, c’est que vous veillez aussi. Restez un peu, ne faites pas de bruit. À quatre heures, je n’aurai jamais écrit ces lignes."],
    bouton: ["Bouton de lecture", "Commencer la lecture"],
    pacte: ["Grand texte", "Un corps de chat, un quartier à traverser, un regard à soutenir. S’il s’y perd, elle est sauvée. Sinon, lune après lune, elle oubliera son but, puis son nom, puis qu’elle en avait un."],
    citation: ["Citation du récit", ""],
    quartierTitre: ["Quartier : titre", "Une grille, une glycine, personne ne passe"],
    quartierTexte: ["Quartier : texte", "Elle connaît son heure de course, sa boulangerie, sa librairie. Elle a dessiné huit cents mètres de rues avec son nez. La carte est ouverte."],
    cabinetTitre: ["Cabinet : titre", "Six objets qui en savent long"],
    cabinetTexte: ["Cabinet : texte", "Une barrette, un cœur en laiton, un miroir trop doré. Approchez la lumière, chacun mène à une page du récit."],
    orgueTitre: ["Orgue : titre", "Composez une odeur qui n’existera qu’une fois"],
    orgueTexte: ["Orgue : texte", "Douze flacons, douze notes. Chaque goutte change la couleur et l’accord. Quand le mélange vous plaît, donnez-lui un nom : personne d’autre ne pourra le prendre."],
    luneTitre: ["Lune : titre", "La lune de ce soir"],
    luneTexte: ["Lune : texte", "Ce site suit la vraie lune. Certaines choses ne se voient que lorsqu’elle disparaît."],
    motsTitre: ["Livre d’or : titre", "Le livre d’or"],
    motsTexte: ["Livre d’or : texte", "Une impression, une question, un merci. Lisez ce que les autres ont écrit, puis signez à votre tour."],
  }),
  recit: page("Le récit", "/recit", {
    intro: ["Texte d’ouverture", "À lire d’une traite ou en plusieurs nuits. Votre page sera gardée sur cet appareil."],
    finTitre: ["Fin : titre", "La lune est pleine"],
    fin: ["Fin : texte", "Vous connaissez l’histoire. Certains personnages ont levé leur voile, et une porte s’est ouverte vers les toits."],
  }),
  presences: page("Les personnages", "/personnages", {
    intro: ["Introduction", "Neuf personnages, et aucun visage. Chacun est venu avec un objet, une odeur et un geste. Promenez la lumière pour les approcher."],
    voile: ["Texte des personnages voilés", "Une part de ce personnage reste dans l’ombre jusqu’à la dernière page."],
    ...flat(
      {
        elle: presence("Elle", "Une barrette en forme de vague", "Une peau au réveil, des draps tièdes", "Compter les billets sur la table", "Brune, les yeux bleus, une rougeur au décolleté quand elle a peur. Au collège, elle voulait être un persan blanc. Elle a payé pour être un chat noir, avec l’argent d’un beau voyage qu’elle n’aurait fait avec personne."),
        chatte: presence("La chatte", "Une chaîne trop chaude autour du cou", "Le bitume mouillé et le gasoil", "Se faire toute petite sous une voiture", "Quatre kilos, une épaule qui guérit mal et une intelligence qui s’efface. Elle suit un homme à la trace, dans un rayon de huit cents mètres. Elle ne va jamais plus loin."),
        lui: presence("Lui", "Une étagère de livres d’art", "Cacao, patchouli, puis l’effort", "Courir tous les soirs à dix-sept heures trente", "Il court pour semer le temps. On le croit froid, il est à vif. Depuis peu, il rêve d’une femme dont il ne connaît pas le nom, et il se retourne sur les longues chevelures brunes."),
        biscuits: presence("La femme aux biscuits", "Une assiette de cookies ni bons ni mauvais", "Encens, bougies, cèdre et santal", "Énumérer des noms de chats", "Elle n’est pas la seule à savoir le faire, mais elle est la meilleure. Elle a une éthique, un tarif et un service après-vente."),
        boutique: presence("La gamine de la boutique", "Un miroir encadré de feuilles d’or", "Tous les parfums de sa mère à la fois", "Froncer les sourcils pour dire : j’ai le droit", "Une dizaine d’années et le droit de tout faire. Elle vend, elle conseille, elle emballe. Ses questions sont trop directes pour un client qui n’aime pas parler."),
        enfant: presence("Le petit garçon", "Une poignée de croquettes lancées trop court", "Le savon et la serviette tiède", "Repasser un gant humide sur une fourrure", "Il ne la trouve pas très belle, il le dit, et il s’en occupe mieux que personne. Il explique les choses importantes, comme le velours noir et les poils."),
        sonne: presence("Celle qui sonne", "Un trousseau dont elle ne se sert pas", "L’air du dehors", "Tendre les doigts pour les présentations", "Elle a les clefs, et pourtant elle sonne. Parfois elle reste la nuit, parfois elle ne fait que passer. La chatte cherche encore le mot pour ça."),
        quinze: presence("La voisine du 15", "Une fenêtre qui donne sur les toits", "Le thé, sans doute", "Rendre service sans poser de question", "Discrète, gentille, toujours prête à recueillir un chat de plus. Elle voit des choses que les autres ne voient pas, et ne les raconte qu’une fois."),
        dix: presence("La fille du 10", "Des ongles à incrustations", "Un sillage qui arrive avant elle", "Tenir la jambe, et la laisse", "Un chien à quatre mille euros et des strass au bout des doigts. Il garde ses distances, au cas où elle griffe."),
      },
      { nom: "nom", objet: "objet", odeur: "odeur", geste: "geste", texte: "texte" },
    ),
    ...(Object.fromEntries(PRESENCES.map((p) => [`${p}.apres`, [`${p} : visible après la lecture`, ""]])) as unknown as Record<`${(typeof PRESENCES)[number]}.apres`, Entry>),
  }),
  cabinet: page("Le cabinet", "/cabinet", {
    intro: ["Introduction", "Rien n’est à vendre. Éclairez les vitrines, et suivez chaque objet jusqu’à la page où il attend."],
    ...flat(
      {
        barrette: { nom: "La barrette", cartel: "Métal argenté, strass. Forme de vague.", texte: "Portée d’un seul côté, dans des cheveux longs. À la bonne lumière, on jurerait un ciel d’été. Ce ne sont pas de vrais diamants, elle ne s’en cache pas.", citation: "" },
        medaillon: { nom: "Le médaillon", cartel: "Laiton estampé, ex-voto artisanal. S’ouvre.", texte: "Un cœur couronné de flammes, comme on en accroche aux murs des chapelles pour demander, ou pour remercier. Celui-ci contient un papier plié très serré.", citation: "" },
        miroir: { nom: "Le miroir", cartel: "Bois, feuilles dorées. Petit format.", texte: "Les feuilles se chevauchent jusqu’à l’excès et restent légères comme du tulle. On s’attend à y voir passer une bête en habit de velours.", citation: "" },
        cookies: { nom: "L’assiette de cookies", cartel: "Faïence, farine, chocolat. Une pièce entamée.", texte: "Ni bons, ni mauvais. Ils accompagnent les grandes décisions, celles qu’on prend dans une salle à manger inconnue.", citation: "" },
        parfum: { nom: "Le parfum sans nom", cartel: "Mélange d’une enfant. Formule perdue.", texte: "Amande et vanille d’abord, puis l’ombre : patchouli, rose noire, encens. Une chaleur trop grande pour celle qui la portait. L’étiquette est restée vierge.", citation: "" },
        bible: { nom: "La relique", cartel: "Bible à tranche dorée, feuille pliée en quatre.", texte: "Étagère du haut, un peu de poussière. Entre deux gravures, une écriture d’enfant garde une suite de chiffres et un prénom.", citation: "" },
      },
      { nom: "nom", cartel: "cartel", texte: "texte", citation: "citation exacte du récit" },
    ),
  }),
  orgue: page("L’orgue à parfums", "/orgue-a-parfums", {
    intro: ["Introduction", "Un orgue, chez les parfumeurs, c’est un meuble en gradins où les flacons attendent. Celui-ci joue vraiment. Touchez un flacon pour verser une goutte."],
    mur: ["Titre du mur de parfums", "Les parfums qui n’existent qu’une fois"],
    ...flat(
      {
        "avis.elle": { nom: "Avis d’Elle", leger: "Je le porterais à même la peau, sous les draps. Pas ailleurs.", fort: "C’est trop pour moi. Je rougirais avant d’avoir dit bonsoir." },
        "avis.chatte": { nom: "Avis de la chatte", leger: "Ça sent la rue après l’averse. J’y dormirais une heure.", fort: "J’éternue. Puis je reviens sentir, pour vérifier." },
        "avis.lui": { nom: "Avis de Lui", leger: "Je ne dirais rien. Je me retournerais, c’est tout.", fort: "Il me faudrait dix kilomètres de course pour l’oublier." },
        "avis.biscuits": { nom: "Avis de la femme aux biscuits", leger: "Propre, honnête. Il manque une bougie.", fort: "Avec ça, on obtient ce qu’on demande. Réfléchissez bien à ce que vous demandez." },
        "avis.boutique": { nom: "Avis de la gamine de la boutique", leger: "C’est joli, mais il manque tout le reste. Moi, j’aurais vidé les douze flacons.", fort: "Là, d’accord. Maman dirait que c’est trop. C’est pour ça que c’est bien." },
        "avis.enfant": { nom: "Avis du petit garçon", leger: "Ça sent presque le gâteau. Le chat va aimer, je crois.", fort: "Ça pique le nez. Il faut passer un gant humide." },
        "avis.sonne": { nom: "Avis de Celle qui sonne", leger: "On dirait que quelqu’un a laissé la fenêtre ouverte. J’aime bien.", fort: "Je l’ai senti depuis le palier. J’ai sonné quand même." },
        "avis.quinze": { nom: "Avis de la voisine du 15", leger: "Discret. Je ne vous demanderai pas pour qui il est.", fort: "Il est monté jusqu’aux toits. Je n’en parlerai qu’une fois." },
        "avis.dix": { nom: "Avis de la fille du 10", leger: "Mignon. Mais le mien arrive avant moi, lui.", fort: "Enfin quelqu’un qui comprend. On devrait vous sentir depuis le trottoir d’en face." },
      },
      { nom: "nom affiché", leger: "parfum léger", fort: "parfum chargé" },
    ),
  }),
  quartier: page("Le quartier", "/quartier", {
    intro: ["Introduction", "Voici la carte telle que la chatte la garde en tête : pas de noms de rues, des odeurs. Plus une tache est vive, plus elle s’y attarde."],
    ...flat(
      {
        grille: { nom: "La grille", odeur: "Glycine, fer rouillé", texte: "La glycine tient la grille, ou la grille tient la glycine, plus personne ne sait. Un portail motorisé s’ouvre pour la voiture et gronde comme une bête." },
        suv: { nom: "Sous le SUV du voisin", odeur: "Caoutchouc, moteur tiède", texte: "Le meilleur poste de guet de la rue. On y voit des chaussures, des roues, et une porte." },
        parc: { nom: "Le parc", odeur: "Terre, feuilles, effort", texte: "Quand la nuit tombe, il en fait le tour, toujours dans le même sens. On pourrait régler une montre sur son pas." },
        boulangerie: { nom: "La boulangerie", odeur: "Beurre, vanille, croûte", texte: "Une baguette, chaque fois. Et un regard aux saint-honoré, qu’il n’achète jamais." },
        librairie: { nom: "La librairie", odeur: "Papier, poussière, colle", texte: "Il y disparaît longtemps. Depuis le trottoir, on ne peut qu’imaginer ce qu’il choisit." },
        quinze: { nom: "Le 15", odeur: "Lait, laine, plusieurs chats", texte: "Une voisine discrète. On dit qu’elle sait ce qui se passe au-dessus des gouttières." },
        dix: { nom: "Le 10", odeur: "Vernis, chien de race", texte: "Territoire ennemi. Le chien a l’air d’une peluche, mais une peluche avec un avis sur tout." },
        boutique: { nom: "Une boutique", odeur: "Encens, bois ciré, amande", texte: "Entre brocante et antiquités. Elle n’était pas là hier. Ne comptez pas la retrouver demain." },
      },
      { nom: "nom", odeur: "odeur", texte: "texte" },
    ),
  }),
  echos: page("Les échos", "/echos", {
    intro: ["Introduction", "Le récit convoque des tableaux, des films, une danse. Les voici comme la mémoire les garde : une couleur, un flou, une phrase."],
    ...flat(
      {
        nattier: { nom: "Portrait de dame", auteur: "Jean-Marc Nattier, XVIIIe siècle", texte: "Un teint de lait, des bleus de ciel après la pluie. Pour composer un visage rêvé, il lui emprunte la peau." },
        renoir: { nom: "En été", auteur: "Pierre-Auguste Renoir, 1868", texte: "Une bohémienne aux cheveux défaits, assise devant des feuillages. Il lui emprunte la chevelure." },
        lempicka: { nom: "Saint-Moritz", auteur: "Tamara de Lempicka, 1929", texte: "Un pull rouge, un visage levé, une neige dure comme du métal. Il lui emprunte le regard." },
        cocteau: { nom: "La Belle et la Bête", auteur: "Jean Cocteau, 1946", texte: "Des bras qui portent les chandeliers, des miroirs qui répondent, Jean Marais sous la fourrure. Un homme aimé malgré son corps de bête." },
        parc: { nom: "Le Parc", auteur: "Angelin Preljocaj, 1994, sur des musiques de Mozart", texte: "Deux danseurs tournent sans rompre leur baiser. Elle ne touche plus le sol. Si des étoiles devaient danser, ce serait ainsi." },
        sirene: { nom: "La Petite Sirène", auteur: "Hans Christian Andersen, 1837", texte: "Elle a donné sa voix pour des jambes, et s’est changée en écume. Le conte que l’on se raconte sous une voiture, quand les vagues emportent les souvenirs." },
        matrix: { nom: "Matrix", auteur: "Lana et Lilly Wachowski, 1999", texte: "Une vieille dame, des biscuits sortis du four, un choix qui était déjà fait. Et un téléphone qu’il faudrait décrocher pour revenir." },
        griffes: { nom: "Les Griffes de la nuit", auteur: "Wes Craven, 1984", texte: "Des ongles trop longs, une voisine trop bavarde. L’humour aussi peut griffer." },
        peterpan: { nom: "Peter Pan", auteur: "J. M. Barrie, 1904", texte: "Une ombre qui se détache et qu’il faudrait recoudre. En courant devant une vitrine, on aperçoit parfois la sienne." },
      },
      { nom: "titre", auteur: "auteur et date", texte: "texte" },
    ),
  }),
  mots: page("Le livre d’or", "/livre-d-or", {
    intro: ["Introduction", "Ce qui vous reste du récit, une question, un merci. Un pseudo suffit, votre mot rejoint aussitôt les autres."],
    vide: ["Quand il n’y a aucun mot", "La première page est encore blanche. Elle est pour vous."],
  }),
  toits: page("Les toits", "/les-toits", {
    ferme: ["Avant la fin de la lecture", "On n’arrive pas ici par hasard. Le chemin passe par la dernière page du récit."],
    attente: ["Quand la lune est visible", "Il y a trop de lumière. Ils ne sortent que les nuits sans lune."],
    scene: ["Quand la nuit est sans lune", "Ne bougez pas. Ils sont là."],
    constellation: ["Phrase sur la constellation", "Chaque mot du livre d’or allume une étoile."],
    choeur: ["Quand les neuf chats cachés ont été trouvés", "Neuf vies, neuf chats, et vous les avez tous trouvés. Touchez-les, ou jouez avec les chiffres 1 à 9 du clavier : chacun tient une note."],
    grenierTitre: ["Grenier secret : titre", "Il y a une autre Talulla"],
    grenierTexte: ["Grenier secret : texte", "Elle s’écrit avec deux l au bout, et elle chante. Elle est arrivée un soir de décembre 2005, sur *Alice & June*, un disque d’Indochine.\n\nCe récit ne la cite nulle part. Il lui est pourtant dédié, à voix basse, sous les toits, là où l’on garde ce qu’on aime."],
  }),
  autrice: page("L’autrice", "/autrice", {
    titre: ["Titre", "J’écris sans dire mon nom"],
    texte: ["Texte", "J’ai écrit *Tallula* et j’ai choisi de rester anonyme. Je préfère que mes personnages fassent les présentations."],
    instagram: ["Phrase devant le lien Instagram", "Je publie d’autres textes sur Instagram."],
  }),
  accessibilite: page("Accessibilité", "/accessibilite", {
    texte: ["Texte", "Ce site a été conçu pour être lu par le plus grand nombre. Il se parcourt au clavier et au lecteur d’écran, le texte s’agrandit, les contrastes se renforcent et les mouvements s’arrêtent.\n\nIl vise le niveau AA des règles internationales WCAG 2.2. Des contrôles automatiques et manuels ont été menés pendant sa fabrication, mais il n’a pas fait l’objet d’un audit officiel."],
  }),
  mentions: page("Mentions légales", "/mentions-legales", {
    edition: ["Édition", "J’édite ce site à titre non professionnel et j’ai choisi de garder l’anonymat, comme la loi pour la confiance dans l’économie numérique le permet. Mon identité est connue de l’hébergeur."],
    droits: ["Droits d’auteur", "Le texte de *Tallula* est protégé par le droit d’auteur. Il est offert à la lecture sur ce site uniquement. Toute reproduction, diffusion, adaptation ou utilisation pour entraîner un système d’intelligence artificielle est interdite sans mon accord écrit. Une courte citation reste permise, avec la mention du titre et un lien vers ce site."],
    images: ["Images et sons", "Les images ont été créées pour ce site, comme des papiers découpés éclairés par-derrière, et elles sont dessinées par du code. La musique et les ambiances sonores ont été composées pour lui."],
  }),
  introuvable: page("Page introuvable", "/boutique-introuvable", {
    titre: ["Titre", "Boutique introuvable"],
    texte: ["Texte", "Vous avez pourtant poussé cette porte hier. Il y avait de l’encens, un miroir, une petite fille qui avait tous les droits. Ce soir, il n’y a qu’un mur."],
  }),
};

export type PageKey = keyof typeof TEXTS;
export type TextsOf<P extends PageKey> = Record<keyof (typeof TEXTS)[P]["entries"] & string, string>;
