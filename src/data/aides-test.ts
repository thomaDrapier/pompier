// Aides réservées aux tests de la couche de données et des écrans (ce fichier
// n'est importé par aucun code de l'application).

import type { Tarifs } from '@/engine'
import { versTarifs } from '@/data/conversions'
import type { LigneCoefficient, LigneTarifBase } from '@/data/conversions'

/**
 * Tarifs de test FICTIFS, sous la forme des lignes de la base : tarif de base
 * 20,00 €/h pour le grade « sapeur » ; coefficients choisis pour des taux
 * effectifs ronds (ASTREINTE 0,1 → 2,00 €/h ; A 0,6 → 12,00 €/h ; B 1,2 →
 * 24,00 €/h ; C 0,9 → 18,00 €/h ; D 0,5 → 10,00 €/h). Ce ne sont PAS les
 * coefficients du règlement intérieur. Mêmes valeurs que tarifsTest
 * (src/engine/aides-test.ts).
 */
export const lignesTarifsBaseTest: LigneTarifBase[] = [
  { id: 'tb1', grade_id: 'sapeur', montant_horaire: 20, date_effet: '2025-01-01' },
]

export const lignesCoefficientsTest: LigneCoefficient[] = [
  { id: 'c1', code: 'A', coefficient: 0.6, date_effet: '2025-01-01' },
  { id: 'c2', code: 'B', coefficient: 1.2, date_effet: '2025-01-01' },
  { id: 'c3', code: 'C', coefficient: 0.9, date_effet: '2025-01-01' },
  { id: 'c4', code: 'D', coefficient: 0.5, date_effet: '2025-01-01' },
  { id: 'c5', code: 'ASTREINTE', coefficient: 0.1, date_effet: '2025-01-01' },
]

/** Les mêmes tarifs, convertis pour le moteur. */
export const tarifsTestDonnees: Tarifs = versTarifs(lignesTarifsBaseTest, lignesCoefficientsTest)
