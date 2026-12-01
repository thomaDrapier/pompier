import { MESSAGES_COMMUNS } from '@/lib/messages'

// Administration › Grille de taux — /admin/taux.
//
// Provisoire (J3, étape 3.6) : la grille de taux par grade et par nature a
// été remplacée dans la base par les tarifs de base par grade et les
// coefficients par code de tarif (D-041). L'écran qui les gérera sera
// spécifié dans les spécifications des écrans v1.4 ; en attendant, l'onglet
// reste accessible et affiche un message. Les tarifs se lisent et s'écrivent
// déjà par la couche de données (src/data/requetes-referentiel.ts).
export function TauxScreen() {
  return (
    <section aria-label="Grille de taux" className="flex flex-col gap-2">
      <p className="text-muted-foreground">{MESSAGES_COMMUNS.ecranEnRefonte}</p>
    </section>
  )
}
