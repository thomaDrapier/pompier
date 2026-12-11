import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

// Déconnexion, partagée par l'en-tête et l'écran Profil (spécifications 1 et
// 5.4). La redirection vers la connexion est faite par la garde des routes
// protégées, dès que la session disparaît.
export function useDeconnexion() {
  const queryClient = useQueryClient()
  const [envoi, setEnvoi] = useState(false)

  async function seDeconnecter() {
    setEnvoi(true)
    // scope « local » : ferme la session de CET appareil uniquement ; les
    // autres appareils de l'utilisateur restent connectés.
    await supabase.auth.signOut({ scope: 'local' })
    // Les données lues ne doivent pas rester en mémoire pour le compte suivant.
    queryClient.clear()
    setEnvoi(false)
  }

  return { seDeconnecter, envoi }
}
