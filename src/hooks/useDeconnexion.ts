import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/useAuth'
import { supabase } from '@/lib/supabase'

// Déconnexion, depuis l'écran Profil (spécifications 1 et 5.4, D-067). La
// redirection vers la connexion est faite par la garde des routes protégées,
// dès que la session disparaît.
//
// Le profil est désormais le seul endroit d'où l'on se déconnecte : sans
// précaution, toute reconnexion y ramènerait. Une déconnexion volontaire n'est
// pas une « adresse demandée » : la connexion suivante mène à l'accueil
// (spécifications 1).
export function useDeconnexion() {
  const queryClient = useQueryClient()
  const { annoncerDeconnexion } = useAuth()
  const [envoi, setEnvoi] = useState(false)

  async function seDeconnecter() {
    setEnvoi(true)
    annoncerDeconnexion()
    // scope « local » : ferme la session de CET appareil uniquement ; les
    // autres appareils de l'utilisateur restent connectés.
    await supabase.auth.signOut({ scope: 'local' })
    // Les données lues ne doivent pas rester en mémoire pour le compte suivant.
    queryClient.clear()
    setEnvoi(false)
  }

  return { seDeconnecter, envoi }
}
