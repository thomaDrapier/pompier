// Aides réservées aux tests du moteur (ce fichier n'est importé par aucun
// code de l'application).

import { TZDate } from '@date-fns/tz'
import type { Plage } from './intervalles'
import type { Tarifs } from './types'

/**
 * Construit un instant à partir d'une heure locale de Paris, écrite
 * « AAAA-MM-JJ HH:MM ». Les tests donnent ainsi le même résultat quel que
 * soit le fuseau de la machine qui les exécute.
 */
export function paris(texte: string): Date {
  const morceaux = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(texte)
  if (morceaux === null) {
    throw new Error(`Format attendu « AAAA-MM-JJ HH:MM », reçu « ${texte} ».`)
  }
  const [annee, mois, jour, heure, minute] = morceaux.slice(1).map(Number)
  return new Date(new TZDate(annee, mois - 1, jour, heure, minute, 'Europe/Paris').getTime())
}

/** Plage [debut, fin) à partir de deux heures locales de Paris. */
export function plageParis(debut: string, fin: string): Plage {
  return { debut: paris(debut).getTime(), fin: paris(fin).getTime() }
}

/**
 * Tarifs de test, FICTIFS (D-041) : tarif de base 20,00 €/h pour le grade
 * « sapeur » depuis le 01/01/2025 ; coefficients choisis pour que les taux
 * effectifs soient ronds : ASTREINTE 0,1 (2,00 €/h), A 0,6 (12,00 €/h),
 * B 1,2 (24,00 €/h), C 0,9 (18,00 €/h), D 0,5 (10,00 €/h). Ces coefficients
 * ne sont PAS ceux du règlement intérieur (voir tarifsReglement).
 */
export const tarifsTest: Tarifs = {
  tarifsBase: [{ gradeId: 'sapeur', centimesParHeure: 2000, dateEffet: '2025-01-01' }],
  coefficients: [
    { code: 'A', dixMilliemes: 6000, dateEffet: '2025-01-01' },
    { code: 'B', dixMilliemes: 12000, dateEffet: '2025-01-01' },
    { code: 'C', dixMilliemes: 9000, dateEffet: '2025-01-01' },
    { code: 'D', dixMilliemes: 5000, dateEffet: '2025-01-01' },
    { code: 'ASTREINTE', dixMilliemes: 1000, dateEffet: '2025-01-01' },
  ],
}

/**
 * Coefficients du règlement intérieur (D-041) : A = 1, B = 2, C = 1,5,
 * D = 0,75, ASTREINTE = 0,09, au 01/01/2025 ; tarif de base FICTIF de
 * 10,00 €/h pour le grade « sapeur ».
 */
export const tarifsReglement: Tarifs = {
  tarifsBase: [{ gradeId: 'sapeur', centimesParHeure: 1000, dateEffet: '2025-01-01' }],
  coefficients: [
    { code: 'A', dixMilliemes: 10000, dateEffet: '2025-01-01' },
    { code: 'B', dixMilliemes: 20000, dateEffet: '2025-01-01' },
    { code: 'C', dixMilliemes: 15000, dateEffet: '2025-01-01' },
    { code: 'D', dixMilliemes: 7500, dateEffet: '2025-01-01' },
    { code: 'ASTREINTE', dixMilliemes: 900, dateEffet: '2025-01-01' },
  ],
}
