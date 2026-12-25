import { WifiOff } from 'lucide-react'
import { useEnLigne } from '@/hooks/useEnLigne'

// Hors-ligne non pris en charge en v1 (cahier des charges, section 2) :
// sans réseau, l'application affiche un message clair (section 5).
// Le bandeau reste en haut pendant le défilement et pousse l'écran vers le
// bas : il ne recouvre pas le titre.
export function OfflineBanner() {
  const enLigne = useEnLigne()

  if (enLigne) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-50 flex items-center justify-center gap-2 bg-destructive-fond px-4 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] text-sm font-semibold text-destructive"
    >
      <WifiOff aria-hidden="true" className="size-5 shrink-0" />
      <span>
        Pas de connexion réseau. Les données ne peuvent être ni chargées ni
        enregistrées.
      </span>
    </div>
  )
}
