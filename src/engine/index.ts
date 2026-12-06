// Point d'entrée du moteur de calcul : durées, tarifs, montants et totaux.
//
// Module pur : aucune dépendance à React ni à Supabase. Les mêmes entrées
// donnent toujours les mêmes résultats, rien n'est lu ni écrit ailleurs.

import { ajouterParCodeTarif, rangCode } from './codes-tarif'
import {
  calculerDureesAstreinte,
  centiemesAstreinte,
  detecterChevauchements,
  plagesAstreinte,
} from './astreintes'
import { union } from './intervalles'
import type { Plage } from './intervalles'
import { calculerMontant, centiemesDHeure, montantDesCentiemes } from './remuneration'
import { resoudreTarifs } from './taux'
import { minutesIntervention, plagePayeeIntervention } from './tranches'
import type {
  ActiviteDetaillee,
  ActiviteEntree,
  CentiemesAstreinte,
  CodeTarif,
  DetailTarif,
  HistoriqueGrade,
  ModeCalcul,
  Nature,
  ResultatActivite,
  StatutActivite,
  Tarifs,
  TotalNature,
  Totaux,
} from './types'

export type {
  ActiviteDetaillee,
  ActiviteEntree,
  CentiemesAstreinte,
  CodeTarif,
  CodeTarifFixe,
  Coefficient,
  CompteInterventions,
  DetailTarif,
  DureesAstreinte,
  HistoriqueGrade,
  ModeCalcul,
  Nature,
  PlagesActivite,
  ResultatActivite,
  StatutActivite,
  TarifBase,
  Tarifs,
  TotalCodeTarif,
  TotalNature,
  Totaux,
} from './types'
export type { Plage } from './intervalles'

// Jours fériés (D-040), découpage des interventions et montants (D-043).
export { dimancheDePaques, estJourFerie, joursFeries } from './feries'
export {
  codeDeTranche,
  decouperIntervention,
  dureePayeeIntervention,
  minutesIntervention,
  plagePayeeIntervention,
} from './tranches'
export type { CodeTarifIntervention, MinutesIntervention, Tranche } from './tranches'
export { calculerMontant, centiemesDHeure, montantDesCentiemes } from './remuneration'
export { CODES_TARIF, ajouterParCodeTarif } from './codes-tarif'
export type { Montant, TermeMontant } from './remuneration'

// Périodes de Paris et regroupements des restitutions (J3, D-033 à D-035).
export * from './periodes'
export * from './regroupement'

// Résolution des lignes datées (grades, tarifs de base, coefficients),
// réutilisée par l'affichage des historiques (src/data/affichage-referentiel.ts).
export {
  coefficientEnVigueur,
  coefficientsDuCode,
  dateParis,
  estDateEffetPassee,
  gradeEnVigueur,
  ligneEnVigueur,
  prochaineLigne,
  resoudreTarifs,
  statutLigne,
  tarifBaseEnVigueur,
  tarifsDuGrade,
} from './taux'
export type { LigneDatee, StatutLigne, TarifsResolus } from './taux'

const MS_PAR_MINUTE = 60_000

/**
 * Mode de calcul d'une nature (D-041) : « astreinte », « intervention »,
 * sinon « taux fixe ». Une nature n'est jamais astreinte et intervention à
 * la fois (D-032).
 */
export function modeCalculDe(nature: Nature): ModeCalcul {
  if (nature.estAstreinte) return 'astreinte'
  if (nature.estIntervention) return 'intervention'
  return 'taux_fixe'
}

/** Tronque un instant à la minute (D-012) et le renvoie en millisecondes UTC. */
function tronquerALaMinute(instant: Date): number {
  return Math.floor(instant.getTime() / MS_PAR_MINUTE) * MS_PAR_MINUTE
}

/**
 * Plage d'une activité, bornes tronquées à la minute.
 * Une entrée impossible lève une erreur explicite : la base l'interdit déjà
 * (contrainte fin > début), il s'agirait donc d'une erreur de programmation.
 */
function plageDe(activite: ActiviteEntree): Plage {
  const debut = tronquerALaMinute(activite.debut)
  const fin = tronquerALaMinute(activite.fin)
  if (Number.isNaN(debut) || Number.isNaN(fin)) {
    throw new Error(`Activité ${activite.id} : date de début ou de fin invalide.`)
  }
  if (fin <= debut) {
    throw new Error(`Activité ${activite.id} : la fin doit être postérieure au début.`)
  }
  return { debut, fin }
}

/** Minutes réelles et payées d'un code de tarif, avant le calcul du montant. */
interface MinutesCode {
  code: CodeTarif
  minutesReelles: number
  minutesPayees: number
}

/** Minutes réelles et payées d'une activité, par code de tarif, selon son mode de calcul. */
function minutesParCode(
  mode: ModeCalcul,
  nature: Nature,
  plage: Plage,
  dureeNetteMin: number,
): MinutesCode[] {
  switch (mode) {
    case 'astreinte':
      // Astreinte (règlement p. 40, art. 25) : durée nette × tarif de base ×
      // taux d'astreinte, tous les jours, sans majoration.
      return [{ code: 'ASTREINTE', minutesReelles: dureeNetteMin, minutesPayees: dureeNetteMin }]
    case 'intervention':
      // Intervention (art. 23 et 24, D-044) : première heure due, puis tout
      // quart d'heure commencé ; la plage payée [début, fin payée] est
      // découpée en tranches A, B, C (src/engine/tranches.ts).
      return minutesIntervention(plage)
    case 'taux_fixe':
      // Autre nature : durée réelle × tarif de base × coefficient de son code.
      // Sans code de tarif : aucun détail, « taux manquant » (D-040).
      return nature.codeTarif === null
        ? []
        : [{ code: nature.codeTarif, minutesReelles: dureeNetteMin, minutesPayees: dureeNetteMin }]
  }
}

/**
 * Montant de chaque code d'une activité « ok », en centimes, selon son mode
 * de calcul (src/engine/remuneration.ts) :
 * - intervention (D-044) : minutes payées du code → centièmes d'heure
 *   arrondis → montant du code arrondi au centime ;
 * - astreinte (D-046) : durée nette en centièmes → montant arrondi au centime ;
 * - taux fixe (D-040, D-043) : minutes exactes, arrondi unique.
 * Renvoie aussi les centièmes de chaque code (null pour le taux fixe).
 */
function montantsParCode(
  mode: ModeCalcul,
  minutes: readonly MinutesCode[],
  centiemes: CentiemesAstreinte | null,
  centimesParHeure: number,
  coefficients: ReadonlyMap<CodeTarif, number | null>,
): { centiemes: number | null; montantCentimes: number }[] {
  const coefficient = (code: CodeTarif) => coefficients.get(code) ?? 0
  switch (mode) {
    case 'intervention':
      return minutes.map(({ code, minutesPayees }) => {
        const c = centiemesDHeure(minutesPayees)
        return { centiemes: c, montantCentimes: montantDesCentiemes(c, centimesParHeure, coefficient(code)) }
      })
    case 'astreinte': {
      const nette = centiemes?.nette ?? 0
      return minutes.map(({ code }) => ({
        centiemes: nette,
        montantCentimes: montantDesCentiemes(nette, centimesParHeure, coefficient(code)),
      }))
    }
    case 'taux_fixe': {
      const montant = calculerMontant(
        minutes.map(({ code, minutesPayees }) => ({ code, minutesPayees, dixMilliemes: coefficient(code) })),
        centimesParHeure,
      )
      return montant.parts.map(({ montantCentimes }) => ({ centiemes: null, montantCentimes }))
    }
  }
}

/**
 * Calcule, pour chaque activité d'un même utilisateur, ses durées, ses
 * tarifs, son montant et son statut. Les résultats sont dans l'ordre des
 * activités reçues.
 *
 * Règles appliquées :
 * - astreinte : durée nette = sa plage privée de B, union de toutes les
 *   activités qui ne sont pas des astreintes (3.4) ; la plage d'une
 *   intervention y est sa plage payée [début, fin payée] (D-045), celle des
 *   autres natures leur plage réelle. Durées en minutes exactes pour
 *   l'affichage et en centièmes d'heure pour le montant (D-046). La
 *   déduction ne dépend pas des tarifs : une activité en « taux manquant »
 *   est quand même déduite, avec sa plage payée pour une intervention
 *   (D-011, D-045) ;
 * - autre nature : durée déduite = 0, durée nette = durée déclarée (D-011) ;
 * - montant selon le mode de calcul de la nature (D-040, D-041) :
 *   intervention (plage payée découpée en tranches, arrondi au centième
 *   d'heure puis au centime par code, D-044), astreinte (durée nette en
 *   centièmes, D-046) ou taux fixe (arrondi unique, D-043) ;
 * - tarif de base et coefficients en vigueur à la date de début, pour le
 *   grade de l'utilisateur à cette date (D-021, D-040) ;
 * - « taux manquant » (D-040) : aucun grade, aucun tarif de base, aucun
 *   coefficient pour un code nécessaire, ou nature à taux fixe sans code ;
 * - deux astreintes qui se chevauchent sont en anomalie « chevauchement
 *   d'astreintes » (D-010), qui l'emporte sur « taux manquant » (D-011) ;
 * - une activité en anomalie garde ses durées, son détail en minutes et son
 *   tarif de base s'il existe, mais son montant n'est pas calculé (D-011).
 *
 * @param activites activités d'un seul utilisateur
 * @param natures natures du référentiel
 * @param historiqueGrades historique des grades de cet utilisateur
 * @param tarifs tarifs de base et coefficients du référentiel unique
 */
export function calculerActivites(
  activites: readonly ActiviteEntree[],
  natures: readonly Nature[],
  historiqueGrades: readonly HistoriqueGrade[],
  tarifs: Tarifs,
): ResultatActivite[] {
  return calculerActivitesDetaillees(activites, natures, historiqueGrades, tarifs).map(
    ({ resultat }) => resultat,
  )
}

/**
 * Même calcul que calculerActivites, avec en plus les plages de chaque
 * activité : plage déclarée et, pour une astreinte, ses parties déduites et
 * nettes. Ces plages servent à ventiler les durées d'astreinte sur plusieurs
 * périodes (D-033, src/engine/regroupement.ts). Les résultats sont
 * strictement ceux de calculerActivites.
 */
export function calculerActivitesDetaillees(
  activites: readonly ActiviteEntree[],
  natures: readonly Nature[],
  historiqueGrades: readonly HistoriqueGrade[],
  tarifs: Tarifs,
): ActiviteDetaillee[] {
  const naturesParId = new Map(natures.map((nature) => [nature.id, nature]))

  // Préparation : plage et nature de chaque activité, dans l'ordre reçu.
  const preparees = activites.map((activite) => {
    const nature = naturesParId.get(activite.natureId)
    if (nature === undefined) {
      throw new Error(`Activité ${activite.id} : nature inconnue (${activite.natureId}).`)
    }
    return { activite, nature, plage: plageDe(activite) }
  })

  // B = union des plages de toutes les activités qui ne sont pas des
  // astreintes : plage payée pour une intervention (D-045), plage réelle
  // sinon. Le mode de calcul décide : une nature « intervention » (D-041).
  const autres = union(
    preparees
      .filter(({ nature }) => !nature.estAstreinte)
      .map(({ nature, plage }) =>
        modeCalculDe(nature) === 'intervention' ? plagePayeeIntervention(plage) : plage,
      ),
  )

  const enChevauchement = detecterChevauchements(
    preparees
      .filter(({ nature }) => nature.estAstreinte)
      .map(({ activite, plage }) => ({ id: activite.id, plage })),
  )

  return preparees.map(({ activite, nature, plage }) => {
    const dureeDeclareeMin = (plage.fin - plage.debut) / MS_PAR_MINUTE
    const durees = nature.estAstreinte
      ? calculerDureesAstreinte(plage, autres)
      : { dureeDeclareeMin, dureeDeduiteMin: 0, dureeNetteMin: dureeDeclareeMin }
    const plages = nature.estAstreinte
      ? plagesAstreinte(plage, autres)
      : { declaree: { ...plage }, deduites: [], nettes: [{ ...plage }] }
    const centiemes = nature.estAstreinte ? centiemesAstreinte(plage, autres) : null

    const modeCalcul = modeCalculDe(nature)
    const finPayee = modeCalcul === 'intervention' ? plagePayeeIntervention(plage).fin : null
    const minutes = minutesParCode(modeCalcul, nature, plage, durees.dureeNetteMin).toSorted(
      (a, b) => rangCode(a.code) - rangCode(b.code),
    )
    // Durée payée : celle de l'intervention (D-040) ; sinon la durée nette.
    const dureePayeeMin =
      modeCalcul === 'intervention'
        ? minutes.reduce((total, detail) => total + detail.minutesPayees, 0)
        : durees.dureeNetteMin

    // Tarif de base et coefficients en vigueur à la date de début (3.5).
    const resolus = resoudreTarifs(
      activite.debut,
      minutes.map(({ code }) => code),
      historiqueGrades,
      tarifs,
    )
    const centimesParHeure = resolus.centimesParHeure
    const coefficientsComplets = minutes.every(({ code }) => resolus.coefficients.get(code) != null)
    const tarifsComplets = centimesParHeure !== null && minutes.length > 0 && coefficientsComplets

    let statut: StatutActivite = 'ok'
    if (enChevauchement.has(activite.id)) {
      statut = 'chevauchement_astreintes'
    } else if (!tarifsComplets) {
      statut = 'taux_manquant'
    }

    // Centièmes de chaque code, connus même sans tarif (affichage du détail).
    const centiemesDuCode = (detail: MinutesCode): number | null => {
      if (modeCalcul === 'intervention') return centiemesDHeure(detail.minutesPayees)
      if (modeCalcul === 'astreinte') return centiemes?.nette ?? null
      return null
    }
    let montantCentimes: number | null = null
    let detailTarifs: DetailTarif[] = minutes.map((detail) => ({
      ...detail,
      centiemes: centiemesDuCode(detail),
      montantCentimes: null,
    }))
    if (statut === 'ok' && centimesParHeure !== null) {
      const montants = montantsParCode(
        modeCalcul,
        minutes,
        centiemes,
        centimesParHeure,
        resolus.coefficients,
      )
      // Montant de l'activité = somme des montants de ses codes (D-044).
      montantCentimes = montants.reduce((total, { montantCentimes: m }) => total + m, 0)
      detailTarifs = minutes.map((detail, index) => ({ ...detail, ...montants[index] }))
    }

    return {
      resultat: {
        id: activite.id,
        natureId: nature.id,
        estAstreinte: nature.estAstreinte,
        modeCalcul,
        ...durees,
        centiemesAstreinte: centiemes,
        finPayee,
        dureePayeeMin,
        tarifBaseCentimesParHeure: centimesParHeure,
        detailTarifs,
        montantCentimes,
        statut,
      },
      plages,
    }
  })
}

/**
 * Totalise des résultats (liste des activités, cahier des charges 3.5).
 * - Montants, nombre « ok », détail par nature et par code de tarif :
 *   activités au statut « ok » seulement (D-011).
 * - Durées d'astreinte : astreintes « ok » et « taux manquant » (D-035) ;
 *   celles en « chevauchement d'astreintes » restent exclues (D-010).
 * - Interventions : toutes, quel que soit leur statut, avec le nombre en
 *   anomalie (D-034).
 * - Anomalies : nombre d'activités par statut.
 *
 * @param natures natures du référentiel (pour reconnaître les interventions)
 */
export function totaliser(
  resultats: readonly ResultatActivite[],
  natures: readonly Nature[],
): Totaux {
  const interventions = new Set(
    natures.filter((nature) => nature.estIntervention).map((nature) => nature.id),
  )
  const totaux: Totaux = {
    montantCentimes: 0,
    astreintes: { dureeDeclareeMin: 0, dureeDeduiteMin: 0, dureeNetteMin: 0 },
    parNature: [],
    parCodeTarif: [],
    nbOk: 0,
    interventions: { nombre: 0, enAnomalie: 0 },
    anomalies: { taux_manquant: 0, chevauchement_astreintes: 0 },
  }
  const parNature = new Map<string, TotalNature>()

  for (const resultat of resultats) {
    // D-034 : toute intervention est comptée, anomalies comprises.
    if (interventions.has(resultat.natureId)) {
      totaux.interventions.nombre += 1
      if (resultat.statut !== 'ok') totaux.interventions.enAnomalie += 1
    }

    // D-035 : un taux manquant n'enlève rien à la durée effectuée d'une astreinte.
    if (resultat.estAstreinte && resultat.statut !== 'chevauchement_astreintes') {
      totaux.astreintes.dureeDeclareeMin += resultat.dureeDeclareeMin
      totaux.astreintes.dureeDeduiteMin += resultat.dureeDeduiteMin
      totaux.astreintes.dureeNetteMin += resultat.dureeNetteMin
    }

    if (resultat.statut !== 'ok') {
      totaux.anomalies[resultat.statut] += 1
      continue
    }

    const montant = resultat.montantCentimes ?? 0
    totaux.nbOk += 1
    totaux.montantCentimes += montant

    let detail = parNature.get(resultat.natureId)
    if (detail === undefined) {
      detail = { natureId: resultat.natureId, nombre: 0, dureeRetenueMin: 0, montantCentimes: 0 }
      parNature.set(resultat.natureId, detail)
      totaux.parNature.push(detail)
    }
    detail.nombre += 1
    // Durée retenue : nette pour une astreinte, déclarée sinon (égales hors astreinte).
    detail.dureeRetenueMin += resultat.dureeNetteMin
    detail.montantCentimes += montant

    ajouterParCodeTarif(totaux.parCodeTarif, resultat)
  }

  return totaux
}
