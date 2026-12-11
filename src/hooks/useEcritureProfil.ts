import { useMutation, useQueryClient } from '@tanstack/react-query'
import { cles } from '@/data/cles'
import { modifierIdentite } from '@/data/requetes-referentiel'
import type { SaisieIdentite } from '@/data/requetes-referentiel'
import { useAuth } from '@/features/auth/useAuth'

// Enregistrement de l'identité de l'utilisateur connecté : prénom, nom et
// caserne (écran Profil, D-057). La base refuse toute autre modification du
// profil par un utilisateur non administrateur.
//
// Après l'enregistrement, le profil est relu : l'écran Profil et l'en-tête
// (menu « Administration ») partagent la même lecture (useProfil).
export function useModifierIdentite() {
  const queryClient = useQueryClient()
  const userId = useAuth().session?.user.id
  return useMutation({
    mutationFn: (saisie: SaisieIdentite) => {
      if (userId === undefined) {
        return Promise.reject(new Error('Aucun utilisateur connecté.'))
      }
      return modifierIdentite(userId, saisie)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cles.profil(userId) }),
  })
}
