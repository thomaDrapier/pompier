// Adresses des écrans (D-013). Réunies ici pour ne jamais les réécrire à la main.

export const ADRESSES = {
  connexion: '/connexion',
  motDePasseOublie: '/mot-de-passe-oublie',
  nouveauMotDePasse: '/nouveau-mot-de-passe',
  /** Écran d'arrivée après connexion (spécifications 1 et 7). */
  accueil: '/accueil',
  activites: '/activites',
  nouvelleActivite: '/activites/nouvelle',
  activite: (id: string) => `/activites/${id}`,
  astreintes: '/astreintes',
  remuneration: '/remuneration',
  /** Profil de l'utilisateur (spécifications 5, D-057). */
  profil: '/profil',
  /** Ancienne adresse de l'écran Paramètres : renvoie vers le profil. */
  parametres: '/parametres',
  // Administration (administrateur uniquement, spécifications 6.1).
  admin: '/admin',
  adminGrades: '/admin/grades',
  adminNatures: '/admin/natures',
  adminCasernes: '/admin/casernes',
  adminTaux: '/admin/taux',
} as const

/** Onglet de la grille de taux (spécifications 6.4). */
export type VueGrille = 'tarifs' | 'coefficients'

/**
 * Adresse de la grille de taux : onglet (?vue=tarifs|coefficients) et, au
 * besoin, l'historique d'un grade (&grade=<id>, onglet des tarifs de base) ou
 * d'un code de tarif (&code=<code>, onglet des coefficients).
 */
export function adresseGrilleTaux(vue: VueGrille, selection?: string | null): string {
  const parametres = new URLSearchParams({ vue })
  if (selection) parametres.set(vue === 'tarifs' ? 'grade' : 'code', selection)
  return `${ADRESSES.adminTaux}?${parametres.toString()}`
}

/** Adresse de la liste pour un mois (« 2026-06 ») et, au besoin, un filtre de nature. */
export function adresseListe(mois: string, natureId?: string | null): string {
  const parametres = new URLSearchParams({ mois })
  if (natureId) parametres.set('nature', natureId)
  return `${ADRESSES.activites}?${parametres.toString()}`
}

/** Informations transmises d'un écran à l'autre avec la navigation. */
export interface EtatNavigation {
  /** Adresse demandée avant la redirection vers la connexion. */
  depuis?: string
  /** Adresse de la liste d'où vient l'utilisateur (mois et filtre conservés). */
  retour?: string
  /** Message à afficher en haut de la liste (« Activité enregistrée »…). */
  message?: string
}

/** Lit l'état de navigation sans lui faire confiance : seules des chaînes sont gardées. */
export function lireEtatNavigation(etat: unknown): EtatNavigation {
  if (typeof etat !== 'object' || etat === null) return {}
  const brut = etat as Record<string, unknown>
  const texte = (valeur: unknown) => (typeof valeur === 'string' ? valeur : undefined)
  // Une adresse interne commence par un seul « / » (jamais un autre site).
  const interne = (valeur: unknown) => {
    const adresse = texte(valeur)
    return adresse !== undefined && /^\/(?!\/)/.test(adresse) ? adresse : undefined
  }
  return {
    depuis: interne(brut.depuis),
    retour: interne(brut.retour),
    message: texte(brut.message),
  }
}

/** Écran Astreintes : vue Semaine (clé « 2026-W47 ») ou Mois (clé « 2026-11 »). */
export function adresseAstreintes(vue: 'semaine' | 'mois', periode: string): string {
  return `${ADRESSES.astreintes}?${new URLSearchParams({ vue, periode }).toString()}`
}

/** Écran Rémunération, vue Semaine ou Mois. */
export function adresseRemuneration(vue: 'semaine' | 'mois', periode: string): string {
  return `${ADRESSES.remuneration}?${new URLSearchParams({ vue, periode }).toString()}`
}
