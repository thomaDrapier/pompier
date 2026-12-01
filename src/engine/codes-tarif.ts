// Codes de tarif (D-041) : ordre d'affichage et totaux par code.
// Module pur, partagé par le calcul (index.ts) et les restitutions
// (regroupement.ts).

import type { CodeTarif, ResultatActivite, TotalCodeTarif } from './types'

/** Les codes de tarif, dans l'ordre des détails et de l'affichage (D-041). */
export const CODES_TARIF: readonly CodeTarif[] = ['A', 'B', 'C', 'D', 'ASTREINTE']

/** Rang d'un code dans CODES_TARIF (tri des détails). */
export function rangCode(code: CodeTarif): number {
  return CODES_TARIF.indexOf(code)
}

/**
 * Ajoute le détail par code de tarif d'un résultat aux totaux par code (une
 * ligne par code, créée à la première rencontre), dans l'ordre CODES_TARIF.
 * L'appelant ne passe que des résultats « ok » (D-011).
 */
export function ajouterParCodeTarif(totaux: TotalCodeTarif[], resultat: ResultatActivite): void {
  for (const detail of resultat.detailTarifs) {
    let total = totaux.find((element) => element.code === detail.code)
    if (total === undefined) {
      total = { code: detail.code, minutesReelles: 0, minutesPayees: 0, montantCentimes: 0 }
      totaux.push(total)
    }
    total.minutesReelles += detail.minutesReelles
    total.minutesPayees += detail.minutesPayees
    total.montantCentimes += detail.montantCentimes ?? 0
  }
  totaux.sort((a, b) => rangCode(a.code) - rangCode(b.code))
}
