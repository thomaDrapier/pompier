import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ajouterGradeHistorique, corrigerGradeHistorique } from '@/data/requetes-referentiel'
import type { SaisieHistoriqueGrade } from '@/data/requetes-referentiel'
import { useAuth } from '@/features/auth/useAuth'
import { invaliderReferentielEtCalculs } from '@/hooks/invalidation'

// « Changer de grade » (ajout d'une ligne) et « Corriger » (correction du
// dernier changement) dans l'historique de grades de l'utilisateur connecté
// (écran Profil, D-056). La lecture est faite par useHistoriqueGrades.
//
// Une date d'effet déjà prise est refusée par la base : `error` est alors une
// ErreurDoublon de cas « date_effet_grade » (D-028).
//
// Après chaque écriture réussie, l'historique, le référentiel et les calculs
// de période sont invalidés : le grade change le taux des activités (D-021).

export function useAjouterGradeHistorique() {
  const queryClient = useQueryClient()
  const userId = useAuth().session?.user.id
  return useMutation({
    mutationFn: (saisie: SaisieHistoriqueGrade) => {
      if (userId === undefined) {
        return Promise.reject(new Error('Aucun utilisateur connecté.'))
      }
      return ajouterGradeHistorique(userId, saisie)
    },
    onSuccess: () => invaliderReferentielEtCalculs(queryClient),
  })
}

export function useCorrigerGradeHistorique() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, saisie }: { id: string; saisie: SaisieHistoriqueGrade }) =>
      corrigerGradeHistorique(id, saisie),
    onSuccess: () => invaliderReferentielEtCalculs(queryClient),
  })
}
