// Découpage d'une intervention en tranches et durée payée (cahier des
// charges 3.5, D-040, D-044 ; règlement intérieur p. 40, art. 23 et 24).
//
// Règles :
// - tarif A de 7 h à 22 h ; tarif B de 22 h à 7 h, tous les jours ; tarif C de
//   7 h à 22 h le dimanche et les jours fériés. Pas de cumul : la nuit relève
//   toujours du tarif B ;
// - une intervention à cheval sur 7 h ou 22 h est découpée en tranches, chaque
//   tranche à son tarif ; le jour (dimanche, férié) s'apprécie pour chaque
//   tranche, en heure de Paris ;
// - durée payée = max(60 min, durée réelle arrondie au quart d'heure
//   supérieur) ;
// - fin payée = début + durée payée (D-044) : c'est la plage payée
//   [début, fin payée] qui est découpée en tranches. Le temps ajouté est donc
//   payé au tarif de la tranche où il tombe (et non plus au tarif de la
//   tranche de début, D-040).
//
// Les plages 7 h / 22 h sont écrites ici, dans le moteur : les modifier
// demande une nouvelle décision (D-040).
//
// Heure de Paris : les limites 7 h et 22 h sont des heures locales. Le
// changement d'heure a lieu à 2 h ou 3 h, jamais à 7 h ni à 22 h : ces limites
// existent tous les jours, et une nuit de changement d'heure dure 8 h ou 10 h
// réelles (durées mesurées entre instants, donc exactes).
//
// Unités : plages en millisecondes UTC tronquées à la minute, durées en
// minutes entières (D-012). Module pur.

import { TZDate } from '@date-fns/tz'
import { format } from 'date-fns'
import { estJourFerie } from './feries'
import type { Plage } from './intervalles'

const FUSEAU = 'Europe/Paris'
const MS_PAR_MINUTE = 60_000
const MS_PAR_JOUR = 86_400_000

/** Début du jour (tarifs A et C) et début de la nuit (tarif B), en heures de Paris. */
const HEURE_DEBUT_JOUR = 7
const HEURE_DEBUT_NUIT = 22

/** Première heure due (minutes) et pas de l'arrondi au quart d'heure commencé. */
const DUREE_MINIMALE_PAYEE_MIN = 60
const PAS_ARRONDI_MIN = 15

/** Code de tarif d'une tranche d'intervention. */
export type CodeTarifIntervention = 'A' | 'B' | 'C'

/** Une tranche d'intervention : plage [debut, fin) et tarif. */
export interface Tranche extends Plage {
  code: CodeTarifIntervention
}

function aParis(instant: number): TZDate {
  return new TZDate(instant, FUSEAU)
}

/** Instant d'une heure pleine de Paris, pour un jour calendaire (mois de 1 à 12). */
function heureParis(annee: number, mois: number, jour: number, heure: number): number {
  return new TZDate(annee, mois - 1, jour, heure, 0, FUSEAU).getTime()
}

/**
 * Limites 7 h et 22 h de Paris strictement comprises dans la plage, par ordre
 * croissant. Les jours calendaires parcourus vont de la veille du début au
 * lendemain de la fin (marge sans effet : seules les limites internes sont
 * gardées).
 */
function limitesInternes(plage: Plage): number[] {
  const debut = aParis(plage.debut)
  const fin = aParis(plage.fin)
  // Jours calendaires de Paris, parcourus comme des dates UTC à minuit.
  const premierJour = Date.UTC(debut.getFullYear(), debut.getMonth(), debut.getDate()) - MS_PAR_JOUR
  const dernierJour = Date.UTC(fin.getFullYear(), fin.getMonth(), fin.getDate()) + MS_PAR_JOUR

  const limites: number[] = []
  for (let jour = premierJour; jour <= dernierJour; jour += MS_PAR_JOUR) {
    const date = new Date(jour)
    for (const heure of [HEURE_DEBUT_JOUR, HEURE_DEBUT_NUIT]) {
      const limite = heureParis(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), heure)
      if (limite > plage.debut && limite < plage.fin) limites.push(limite)
    }
  }
  return limites.toSorted((a, b) => a - b)
}

/**
 * Tarif d'une tranche, d'après l'heure et le jour de Paris de son début (une
 * tranche est entièrement de jour ou entièrement de nuit) :
 * - nuit (22 h → 7 h) : B, tous les jours ;
 * - jour (7 h → 22 h) : C le dimanche ou un jour férié, A sinon.
 */
export function codeDeTranche(debut: number): CodeTarifIntervention {
  const local = aParis(debut)
  const heure = local.getHours()
  if (heure < HEURE_DEBUT_JOUR || heure >= HEURE_DEBUT_NUIT) return 'B'
  const estDimanche = local.getDay() === 0
  return estDimanche || estJourFerie(format(local, 'yyyy-MM-dd')) ? 'C' : 'A'
}

/**
 * Découpe une intervention aux limites 7 h et 22 h de Paris. Les tranches se
 * suivent sans trou ni recouvrement et couvrent toute la plage.
 */
export function decouperIntervention(plage: Plage): Tranche[] {
  const bornes = [plage.debut, ...limitesInternes(plage), plage.fin]
  const tranches: Tranche[] = []
  for (let index = 0; index < bornes.length - 1; index += 1) {
    const debut = bornes[index]
    tranches.push({ debut, fin: bornes[index + 1], code: codeDeTranche(debut) })
  }
  return tranches
}

/**
 * Durée payée d'une intervention (règlement p. 40, art. 24) : la première
 * heure est due ; au-delà, tout quart d'heure commencé est dû.
 * Durée payée = max(60 min, durée réelle arrondie au quart d'heure supérieur).
 */
export function dureePayeeIntervention(dureeReelleMin: number): number {
  if (!Number.isInteger(dureeReelleMin) || dureeReelleMin <= 0) {
    throw new Error(`Durée invalide : ${dureeReelleMin} (minutes entières strictement positives attendues).`)
  }
  const arrondie = Math.ceil(dureeReelleMin / PAS_ARRONDI_MIN) * PAS_ARRONDI_MIN
  return Math.max(DUREE_MINIMALE_PAYEE_MIN, arrondie)
}

/**
 * Plage payée d'une intervention (D-044) : [début, fin payée], avec
 * fin payée = début + durée payée. Le calcul porte sur les instants : une
 * nuit de changement d'heure est mesurée en durée réelle. La plage payée
 * contient toujours la plage réelle. Elle ne dépend pas des tarifs : une
 * intervention en « taux manquant » a la même plage payée (D-045).
 */
export function plagePayeeIntervention(plage: Plage): Plage {
  const dureeReelle = (plage.fin - plage.debut) / MS_PAR_MINUTE
  return { debut: plage.debut, fin: plage.debut + dureePayeeIntervention(dureeReelle) * MS_PAR_MINUTE }
}

/** Minutes réelles et payées d'un code de tarif d'intervention. */
export interface MinutesIntervention {
  code: CodeTarifIntervention
  /** Minutes de la plage réelle tombant dans ce code (affichage). */
  minutesReelles: number
  /** Minutes de la plage payée tombant dans ce code (D-044). */
  minutesPayees: number
}

/** Minutes de chaque code de tarif dans une plage découpée en tranches. */
function minutesParCode(plage: Plage): Map<CodeTarifIntervention, number> {
  const parCode = new Map<CodeTarifIntervention, number>()
  for (const tranche of decouperIntervention(plage)) {
    const minutes = (tranche.fin - tranche.debut) / MS_PAR_MINUTE
    parCode.set(tranche.code, (parCode.get(tranche.code) ?? 0) + minutes)
  }
  return parCode
}

/**
 * Minutes réelles et payées d'une intervention, par code de tarif (ordre A,
 * B, C ; seuls les codes présents dans la plage payée).
 *
 * D-044 : les minutes payées sont celles de la plage payée [début, fin
 * payée], découpée aux limites 7 h et 22 h ; le temps ajouté est donc payé
 * au tarif de la tranche où il tombe. Un code peut n'avoir que des minutes
 * payées (temps ajouté après 22 h, par exemple) : ses minutes réelles valent
 * alors 0.
 */
export function minutesIntervention(plage: Plage): MinutesIntervention[] {
  const reelles = minutesParCode(plage)
  const payees = minutesParCode(plagePayeeIntervention(plage))
  const ordre: CodeTarifIntervention[] = ['A', 'B', 'C']
  return ordre.flatMap((code) => {
    const minutesPayees = payees.get(code)
    return minutesPayees === undefined
      ? []
      : [{ code, minutesReelles: reelles.get(code) ?? 0, minutesPayees }]
  })
}
