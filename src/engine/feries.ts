// Jours fériés légaux nationaux (cahier des charges 3.5, D-040).
//
// Les 11 jours fériés retenus sont écrits ici, dans le moteur : les modifier
// demande une nouvelle décision (D-040). Ils sont calculés pour chaque année :
// - 8 dates fixes : 1er janvier, 1er mai, 8 mai, 14 juillet, 15 août,
//   1er novembre, 11 novembre, 25 décembre ;
// - 3 dates mobiles, calculées depuis le dimanche de Pâques : lundi de
//   Pâques (Pâques + 1 jour), Ascension (Pâques + 39 jours), lundi de
//   Pentecôte (Pâques + 50 jours).
//
// Les dates sont des dates calendaires « AAAA-MM-JJ » (heure de Paris) : le
// découpage des interventions (src/engine/tranches.ts) passe la date de Paris
// de chaque tranche.
//
// Module pur : aucune dépendance à React ni à Supabase.

/** Dates fixes « MM-JJ ». */
const FERIES_FIXES = ['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25'] as const

/** Décalages des jours fériés mobiles, en jours après le dimanche de Pâques. */
const FERIES_MOBILES = {
  lundiDePaques: 1,
  ascension: 39,
  lundiDePentecote: 50,
} as const

const MS_PAR_JOUR = 86_400_000

function deuxChiffres(nombre: number): string {
  return String(nombre).padStart(2, '0')
}

/** Date calendaire « AAAA-MM-JJ » d'une date UTC à minuit (aucun fuseau en jeu). */
function texteDate(date: Date): string {
  return `${date.getUTCFullYear()}-${deuxChiffres(date.getUTCMonth() + 1)}-${deuxChiffres(date.getUTCDate())}`
}

/**
 * Dimanche de Pâques (calendrier grégorien), par l'algorithme anonyme
 * grégorien (dit de Meeus, Jones et Butcher), valable pour toute année du
 * calendrier grégorien. Calcul en nombres entiers.
 *
 * @returns date calendaire « AAAA-MM-JJ »
 */
export function dimancheDePaques(annee: number): string {
  if (!Number.isInteger(annee) || annee < 1583) {
    throw new Error(`Année invalide : ${annee} (calendrier grégorien, à partir de 1583).`)
  }
  const a = annee % 19
  const b = Math.floor(annee / 100)
  const c = annee % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mois = Math.floor((h + l - 7 * m + 114) / 31)
  const jour = ((h + l - 7 * m + 114) % 31) + 1
  return `${annee}-${deuxChiffres(mois)}-${deuxChiffres(jour)}`
}

/** Les 11 jours fériés légaux d'une année, « AAAA-MM-JJ », par ordre chronologique. */
export function joursFeries(annee: number): string[] {
  const [, moisPaques, jourPaques] = dimancheDePaques(annee).split('-').map(Number)
  const paques = Date.UTC(annee, moisPaques - 1, jourPaques)
  const mobiles = Object.values(FERIES_MOBILES).map((decalage) =>
    texteDate(new Date(paques + decalage * MS_PAR_JOUR)),
  )
  const fixes = FERIES_FIXES.map((jour) => `${annee}-${jour}`)
  // Les dates « AAAA-MM-JJ » se trient directement comme du texte.
  return [...fixes, ...mobiles].toSorted()
}

/** Jours fériés déjà calculés, par année. */
const cache = new Map<number, ReadonlySet<string>>()

/** Vrai si la date calendaire « AAAA-MM-JJ » est un des 11 jours fériés légaux. */
export function estJourFerie(date: string): boolean {
  const annee = Number(date.slice(0, 4))
  let feries = cache.get(annee)
  if (feries === undefined) {
    feries = new Set(joursFeries(annee))
    cache.set(annee, feries)
  }
  return feries.has(date)
}
