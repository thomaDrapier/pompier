// Formats d'affichage français (spécifications des écrans, section 1).
// Dates et heures toujours en Europe/Paris. Fonctions pures.

import { TZDate } from '@date-fns/tz'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

const FUSEAU = 'Europe/Paris'

function aParis(instant: Date): TZDate {
  return new TZDate(instant.getTime(), FUSEAU)
}

/** « ven. 26/06/2026 » */
export function formaterDate(instant: Date): string {
  return format(aParis(instant), 'EEE dd/MM/yyyy', { locale: fr })
}

/** « 08:00 » (24 h) */
export function formaterHeure(instant: Date): string {
  return format(aParis(instant), 'HH:mm')
}

/**
 * Date, heure de début et heure de fin ; la date de fin n'apparaît que si elle
 * diffère de la date de début.
 * « ven. 26/06/2026 08:00 – 12:00 » ou « sam. 24/10/2026 20:00 – dim. 25/10/2026 08:00 ».
 */
export function formaterPlage(debut: Date, fin: Date): string {
  const dateDebut = formaterDate(debut)
  const dateFin = formaterDate(fin)
  const finTexte = dateFin === dateDebut ? formaterHeure(fin) : `${dateFin} ${formaterHeure(fin)}`
  return `${dateDebut} ${formaterHeure(debut)} – ${finTexte}`
}

/** Durée en minutes → « 3 h 15 », « 0 h 45 », « 13 h 00 ». */
export function formaterDuree(minutes: number): string {
  const heures = Math.floor(minutes / 60)
  const reste = minutes % 60
  return `${heures} h ${String(reste).padStart(2, '0')}`
}

/** Montant en centimes → « 15,50 € », « 1 234,05 € ». */
export function formaterMontant(centimes: number): string {
  const euros = Math.floor(centimes / 100)
  const reste = centimes % 100
  const eurosTexte = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return `${eurosTexte},${String(reste).padStart(2, '0')} €`
}

/**
 * Taux horaire en euros (tarif de base, colonne `montant_horaire`,
 * 2 décimales) → « 12,00 €/h » (spécifications des écrans, règles communes).
 */
export function formaterTaux(tauxHoraire: number): string {
  return `${formaterMontant(Math.round(tauxHoraire * 100))}/h`
}

/**
 * Coefficient d'un code de tarif (colonne `coefficient`, 4 décimales au plus,
 * D-041) sans zéros inutiles : 1,5 → « 1,5 » ; 0,09 → « 0,09 » ; 2 → « 2 »
 * (spécifications des écrans 6.4). Le calcul passe par les dix-millièmes
 * entiers : aucune imprécision des nombres à virgule.
 */
export function formaterCoefficient(coefficient: number): string {
  const dixMilliemes = Math.round(coefficient * 10_000)
  const entier = Math.floor(dixMilliemes / 10_000)
  const decimales = String(dixMilliemes % 10_000)
    .padStart(4, '0')
    .replace(/0+$/, '')
  return decimales === '' ? String(entier) : `${entier},${decimales}`
}

/**
 * Date calendaire « 2026-01-01 » (date d'effet) → « 01/01/2026 ». Aucune
 * conversion de fuseau : c'est déjà une date de Paris, pas un instant.
 */
export function formaterJour(date: string): string {
  const [annee, mois, jour] = date.split('-')
  return `${jour}/${mois}/${annee}`
}

/** Mois « 2026-06 » → « juin 2026 ». */
export function formaterMois(mois: string): string {
  const [annee, numero] = mois.split('-').map(Number)
  return format(new Date(annee, numero - 1, 1), 'MMMM yyyy', { locale: fr })
}

/**
 * Jours d'une période [debut, fin) en millisecondes, heure de Paris :
 * « du 16/11/2026 au 22/11/2026 » (le dernier jour est celui qui précède la fin).
 */
export function formaterPlageJours(debut: number, fin: number): string {
  const premier = format(aParis(new Date(debut)), 'dd/MM/yyyy')
  const dernier = format(aParis(new Date(fin - 1)), 'dd/MM/yyyy')
  return `du ${premier} au ${dernier}`
}

/** Montant signé : « +42,50 € », « -12,00 € », « 0,00 € » (écarts). */
export function formaterMontantSigne(centimes: number): string {
  const signe = centimes > 0 ? '+' : centimes < 0 ? '-' : ''
  return `${signe}${formaterMontant(Math.abs(centimes))}`
}

/** Nom d'un mois « 2026-10 » : « octobre ». */
export function formaterNomMois(mois: string): string {
  const [annee, numero] = mois.split('-').map(Number)
  return format(new Date(annee, numero - 1, 1), 'MMMM', { locale: fr })
}

/** Libellé court d'un mois « 2026-11 » pour un axe de graphique : « nov. 26 ». */
export function formaterMoisCourt(mois: string): string {
  const [annee, numero] = mois.split('-').map(Number)
  return format(new Date(annee, numero - 1, 1), 'MMM yy', { locale: fr })
}
