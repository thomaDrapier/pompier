// Sélecteurs de vue et navigation entre périodes (D-067). Présentation seule :
// l'écran garde la vue et la période dans l'adresse.

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const CLASSES_PILULE = 'flex w-full gap-0.5 rounded-full bg-foreground/6 p-1'

function classesOption(active: boolean): string {
  return cn(
    'flex min-h-11 min-w-0 flex-auto items-center justify-center rounded-full px-1.5 text-center text-sm leading-tight transition-colors',
    active
      ? 'bg-card font-bold text-foreground'
      : 'font-semibold text-secondary-foreground hover:text-foreground',
  )
}

/** Choix d'une vue dans l'écran (Semaine / Mois / Historique) : boutons à bascule. */
export function Selecteur<Valeur extends string>({
  libelle,
  options,
  valeur,
  onChange,
}: {
  /** Nom du groupe, lu par les lecteurs d'écran. */
  libelle: string
  options: readonly { valeur: Valeur; libelle: string }[]
  valeur: Valeur
  onChange: (valeur: Valeur) => void
}) {
  return (
    <div role="group" aria-label={libelle} className={CLASSES_PILULE}>
      {options.map((option) => (
        <button
          key={option.valeur}
          type="button"
          aria-pressed={option.valeur === valeur}
          className={cn(classesOption(option.valeur === valeur), 'basis-0')}
          onClick={() => onChange(option.valeur)}
        >
          {option.libelle}
        </button>
      ))}
    </div>
  )
}

/** Onglets dont chacun a sa propre adresse (administration) : des liens. */
export function SelecteurLiens({
  libelle,
  liens,
}: {
  libelle: string
  liens: readonly { adresse: string; libelle: string; actif: boolean }[]
}) {
  return (
    <nav aria-label={libelle} className={CLASSES_PILULE}>
      {liens.map((lien) => (
        <Link
          key={lien.adresse}
          to={lien.adresse}
          aria-current={lien.actif ? 'page' : undefined}
          className={classesOption(lien.actif)}
        >
          {lien.libelle}
        </Link>
      ))}
    </nav>
  )
}

/** Période affichée, entre deux boutons ronds « précédent » et « suivant ». */
export function NavigationPeriode({
  libelle,
  titre,
  precedent,
  suivant,
  onPrecedent,
  onSuivant,
}: {
  /** Nom de la zone de navigation (« Mois », « Période »). */
  libelle: string
  titre: string
  /** Noms des boutons (« Mois précédent »…), lus par les lecteurs d'écran. */
  precedent: string
  suivant: string
  onPrecedent: () => void
  onSuivant: () => void
}) {
  return (
    <nav aria-label={libelle} className="flex items-center justify-between gap-2">
      <Button variant="outline" size="icon" aria-label={precedent} onClick={onPrecedent}>
        <ChevronLeft aria-hidden="true" />
      </Button>
      <h2 className="min-w-0 text-center font-bold text-balance first-letter:uppercase">{titre}</h2>
      <Button variant="outline" size="icon" aria-label={suivant} onClick={onSuivant}>
        <ChevronRight aria-hidden="true" />
      </Button>
    </nav>
  )
}
