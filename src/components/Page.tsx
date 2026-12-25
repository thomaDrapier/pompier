import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ADRESSES } from '@/routes/adresses'
import type { EtatNavigation } from '@/routes/adresses'

const FONDS = {
  general: 'bg-background',
  astreintes: 'bg-fond-astreintes',
  remuneration: 'bg-fond-remuneration',
} as const

/**
 * Cadre d'un écran connecté : fond de la rubrique, titre, contenu centré
 * (560 px au plus, 800 px pour l'administration) et place réservée en bas
 * pour le menu fixe, plus le bouton flottant s'il y en a un.
 */
export function Page({
  titre,
  surtitre,
  fond = 'general',
  large = false,
  retourSaisie,
  children,
}: {
  titre: string
  /** Petit texte au-dessus du titre (mois en cours sur l'Accueil). */
  surtitre?: string
  fond?: keyof typeof FONDS
  large?: boolean
  /**
   * Affiche le bouton flottant « Nouvelle activité » ; valeur : adresse où
   * revenir après la saisie.
   */
  retourSaisie?: string
  children: ReactNode
}) {
  return (
    <main className={cn('min-h-svh', FONDS[fond])}>
      <div
        className={cn(
          'mx-auto flex w-full flex-col gap-4 pt-6',
          // Marges : 16 px, ou la zone de sécurité d'un téléphone à encoche tenu à l'horizontale.
          'pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]',
          large ? 'max-w-[832px]' : 'max-w-[592px]',
          retourSaisie === undefined
            ? 'pb-[calc(var(--hauteur-menu)+1.5rem)]'
            : 'pb-[calc(var(--hauteur-menu)+6rem)]',
        )}
      >
        <div>
          {surtitre && (
            <p className="text-sm font-medium text-muted-foreground first-letter:uppercase">
              {surtitre}
            </p>
          )}
          <h1 className="titre-ecran">{titre}</h1>
        </div>
        {children}
      </div>
      {retourSaisie !== undefined && <BoutonNouvelleActivite retour={retourSaisie} />}
    </main>
  )
}

/** Bouton flottant, toujours visible au-dessus du menu, à portée du pouce. */
function BoutonNouvelleActivite({ retour }: { retour: string }) {
  return (
    // Le cadre ne capte aucun toucher : seul le bouton est actif.
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--hauteur-menu)+0.75rem)] z-30">
      <div className="mx-auto flex max-w-[592px] justify-end px-4">
        <Button asChild size="lg" className="pointer-events-auto shadow-flottant">
          <Link to={ADRESSES.nouvelleActivite} state={{ retour } satisfies EtatNavigation}>
            <Plus aria-hidden="true" />
            Nouvelle activité
          </Link>
        </Button>
      </div>
    </div>
  )
}
