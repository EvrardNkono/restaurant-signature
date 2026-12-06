// config/event.ts
// ─────────────────────────────────────────────────────────────
//  UN SEUL FICHIER À MODIFIER pour piloter l'événement sur tout le site.
//  - enabled : false → tout disparaît immédiatement (thème, bandeau, popup…)
//  - Après `endISO`, tout se désactive automatiquement.
//  Pour un prochain événement : changez simplement les textes, les dates
//  et l'affiche ci-dessous (public/evenements/).
// ─────────────────────────────────────────────────────────────

export const EVENT = {
  enabled: true,

  // Textes
  title: "Buffet à volonté",
  subtitle: "Menu surprise",
  announce: "Venez par curiosité et restez par satisfaction",
  teaser: "Nous vous réservons une surprise…",
  tagline:
    "Une soirée gourmande au Restaurant Signature : un buffet à volonté au menu surprise, une cuisine raffinée à partager sans modération, dans une ambiance conviviale.",
  motto: "Une table, une histoire…",

  // Date & heure (heure de Paris — décembre = UTC+01:00)
  // ✔ Le 12 décembre 2026 tombe un SAMEDI.
  startISO: "2026-12-12T18:30:00+01:00",
  endISO: "2026-12-13T00:30:00+01:00", // fin de l'affichage (dimanche 0h30)
  dateLabel: "Samedi 12 décembre 2026",
  dateShort: "Sam. 12 décembre",
  timeLabel: "De 18h30 à 23h30",
  timeShort: "18h30 – 23h30",

  // Tarif
  price: "34,99 €",
  priceNote: "par personne",
  priceNumber: 34.99,

  // Atouts affichés en pastilles
  highlights: ["Cuisine raffinée", "Ambiance conviviale", "À partager sans modération"],

  // Lieu & réservation (repris de l'affiche)
  venue: "Restaurant Signature",
  cuisine: "Cuisine raffinée",
  address: "13 Rue Saint-Barthélémy, 77000 Melun",
  phoneDisplay: "01 83 86 58 12",
  phoneTel: "+33183865812",
  website: "https://www.restaurantsignature.fr",
  limitedTables: true,

  // Visuels (dossier public/evenements)
  poster: "/evenements/buffet-12-decembre.webp",
  posterSmall: "/evenements/buffet-12-decembre-640.webp",
  posterJpg: "/evenements/buffet-12-decembre.jpg",

  // Page dédiée
  path: "/evenement",

  // false = le thème bordeaux & or s'éteint après l'événement
  keepThemeAfterEvent: false,
} as const;

/** Nom complet affiché dans les titres / lecteurs d'écran. */
export const EVENT_FULL_NAME = `${EVENT.title} — ${EVENT.subtitle}`;

export function isEventActive(now: Date = new Date()): boolean {
  if (!EVENT.enabled) return false;
  return now.getTime() < new Date(EVENT.endISO).getTime();
}

export function isThemeActive(now: Date = new Date()): boolean {
  if (!EVENT.enabled) return false;
  return EVENT.keepThemeAfterEvent || isEventActive(now);
}

export function mapsUrl(): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${EVENT.venue} ${EVENT.address}`
  )}`;
}
