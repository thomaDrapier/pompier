// Règles propres aux astreintes : durée nette (cahier des charges 3.4),
// durées en centièmes d'heure (D-046) et détection des astreintes qui se
// chevauchent (D-010).
//
// Les « autres » plages reçues ici forment B (3.4) : la plage payée
// [début, fin payée] pour une intervention (D-045), la plage réelle pour les
// autres natures. C'est l'appelant (index.ts) qui les prépare.

import { duree, intersection, soustraire } from './intervalles'
import type { Plage } from './intervalles'
import { centiemesDHeure } from './remuneration'
import type { CentiemesAstreinte, DureesAstreinte, PlagesActivite } from './types'

/**
 * Plages d'une astreinte (règle 3.4) : la plage déclarée, ses parties
 * déduites (couvertes par une autre activité) et ses parties nettes (le
 * reste). Déduites et nettes sont disjointes et forment ensemble la plage
 * déclarée : leurs durées sont celles de calculerDureesAstreinte.
 *
 * @param astreinte plage de l'astreinte
 * @param autres plages de toutes les activités qui ne sont pas des astreintes
 *   (plage payée pour une intervention, D-045)
 */
export function plagesAstreinte(astreinte: Plage, autres: readonly Plage[]): PlagesActivite {
  return {
    declaree: { debut: astreinte.debut, fin: astreinte.fin },
    deduites: intersection([astreinte], autres),
    nettes: soustraire([astreinte], autres),
  }
}

const MS_PAR_MINUTE = 60_000

/**
 * Durées d'une astreinte, en minutes exactes (affichage, totaux et
 * ventilation par période, D-033). Le montant utilise les centièmes
 * (centiemesAstreinte, D-046).
 *
 * Règle 3.4 : la durée nette d'une astreinte est sa plage privée de l'union
 * de toutes les autres activités (celles qui ne sont pas des astreintes),
 * quelle que soit leur nature. Travailler sur l'union évite de déduire deux
 * fois un même créneau quand deux activités se recouvrent.
 *
 * @param astreinte plage de l'astreinte
 * @param autres plages de toutes les activités qui ne sont pas des astreintes
 *   (plage payée pour une intervention, D-045)
 */
export function calculerDureesAstreinte(
  astreinte: Plage,
  autres: readonly Plage[],
): DureesAstreinte {
  const declareeMs = duree([astreinte])
  const netteMs = duree(soustraire([astreinte], autres))

  // Les bornes étant des minutes entières (D-012), ces divisions tombent juste.
  const dureeDeclareeMin = declareeMs / MS_PAR_MINUTE
  const dureeNetteMin = netteMs / MS_PAR_MINUTE
  return {
    dureeDeclareeMin,
    dureeDeduiteMin: dureeDeclareeMin - dureeNetteMin,
    dureeNetteMin,
  }
}

/**
 * Durées d'une astreinte en centièmes d'heure (D-046), comme sur l'état des
 * indemnités du SDIS :
 * - déclarée : durée de l'astreinte, en centièmes arrondis au plus proche ;
 * - déduite : la partie déduite (astreinte ∩ B, D-045) est faite de morceaux
 *   continus (intervalles maximaux, morceaux contigus fusionnés) ; chaque
 *   morceau est converti en centièmes arrondis au plus proche, et la durée
 *   déduite est la somme de ces centièmes ;
 * - nette : max(0, déclarée − déduite).
 *
 * Exemple : astreinte 15:00 → 06:00, interventions 04:15–05:15 et
 * 05:47–06:47 → déduite 1,00 + 0,22 (13 min) = 1,22 h ; nette 13,78 h.
 *
 * @param astreinte plage de l'astreinte
 * @param autres plages de toutes les activités qui ne sont pas des astreintes
 *   (plage payée pour une intervention, D-045)
 */
export function centiemesAstreinte(astreinte: Plage, autres: readonly Plage[]): CentiemesAstreinte {
  const declaree = centiemesDHeure((astreinte.fin - astreinte.debut) / MS_PAR_MINUTE)
  // intersection() renvoie des intervalles maximaux : les plages de B sont
  // d'abord réunies, plages contiguës comprises (src/engine/intervalles.ts).
  const deduite = intersection([astreinte], autres).reduce(
    (total, morceau) => total + centiemesDHeure((morceau.fin - morceau.debut) / MS_PAR_MINUTE),
    0,
  )
  return { declaree, deduite, nette: Math.max(0, declaree - deduite) }
}

/**
 * Renvoie les identifiants des astreintes qui chevauchent au moins une autre
 * astreinte (D-010). Deux astreintes contiguës (fin de l'une = début de
 * l'autre) ne se chevauchent pas.
 *
 * Méthode : on parcourt les astreintes par début croissant en retenant celle
 * qui se termine le plus tard. Si l'astreinte courante commence avant cette
 * fin, les deux se chevauchent. Un seul passage suffit après le tri.
 */
export function detecterChevauchements(
  astreintes: readonly { id: string; plage: Plage }[],
): Set<string> {
  const enChevauchement = new Set<string>()
  const triees = astreintes.toSorted((a, b) => a.plage.debut - b.plage.debut)

  // Astreinte déjà parcourue dont la fin est la plus tardive.
  let plusTardive: { id: string; plage: Plage } | undefined
  for (const astreinte of triees) {
    if (plusTardive !== undefined && astreinte.plage.debut < plusTardive.plage.fin) {
      enChevauchement.add(astreinte.id)
      enChevauchement.add(plusTardive.id)
    }
    if (plusTardive === undefined || astreinte.plage.fin > plusTardive.plage.fin) {
      plusTardive = astreinte
    }
  }
  return enChevauchement
}
