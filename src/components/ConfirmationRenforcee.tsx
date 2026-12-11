import { useId, useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PHRASE_VALIDATION, estSaisieJeValide } from '@/lib/validation-renforcee'

/** Contenu de la boîte : titre, récapitulatif « libellé : valeur » et avertissements. */
export interface ContenuConfirmationRenforcee {
  titre: string
  elements: readonly { libelle: string; valeur: string }[]
  avertissements: readonly string[]
}

/**
 * Validation renforcée (D-055) : boîte de confirmation qui récapitule le
 * changement ; le bouton « Valider » n'est actif qu'après la saisie de
 * « JE VALIDE » (sans distinction de casse, espaces de début et de fin
 * ignorés). « Annuler » ferme sans rien enregistrer.
 *
 * Réutilisable pour toute écriture sensible ; sert aujourd'hui aux tarifs de
 * base et aux coefficients (spécifications des écrans 6.4).
 */
export function ConfirmationRenforcee({
  contenu,
  onValider,
  onAnnuler,
}: {
  /** Null : boîte fermée. */
  contenu: ContenuConfirmationRenforcee | null
  onValider: () => void
  onAnnuler: () => void
}) {
  // Le dernier contenu reste affiché pendant l'animation de fermeture.
  const [dernier, setDernier] = useState(contenu)
  if (contenu !== null && contenu !== dernier) setDernier(contenu)
  const affiche = contenu ?? dernier

  return (
    <AlertDialog
      open={contenu !== null}
      onOpenChange={(ouvert) => {
        if (!ouvert) onAnnuler()
      }}
    >
      <AlertDialogContent>
        {/* Démonté à la fermeture de la boîte : la saisie repart à vide. */}
        {affiche && <Contenu contenu={affiche} onValider={onValider} />}
      </AlertDialogContent>
    </AlertDialog>
  )
}

function Contenu({
  contenu,
  onValider,
}: {
  contenu: ContenuConfirmationRenforcee
  onValider: () => void
}) {
  const id = useId()
  const [saisie, setSaisie] = useState('')
  const valide = estSaisieJeValide(saisie)

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle>{contenu.titre}</AlertDialogTitle>
        <AlertDialogDescription asChild>
          <div className="flex flex-col gap-2">
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-left">
              {contenu.elements.map((element) => (
                <div key={element.libelle} className="contents">
                  <dt>{element.libelle}</dt>
                  <dd className="font-medium text-foreground">{element.valeur}</dd>
                </div>
              ))}
            </dl>
            {contenu.avertissements.map((avertissement) => (
              <p key={avertissement}>{avertissement}</p>
            ))}
          </div>
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div className="flex flex-col gap-1">
        <Label htmlFor={id}>Tapez {PHRASE_VALIDATION} pour confirmer</Label>
        <Input
          id={id}
          value={saisie}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(e) => setSaisie(e.target.value)}
        />
      </div>
      <AlertDialogFooter>
        <AlertDialogCancel>Annuler</AlertDialogCancel>
        <AlertDialogAction disabled={!valide} onClick={onValider}>
          Valider
        </AlertDialogAction>
      </AlertDialogFooter>
    </>
  )
}
