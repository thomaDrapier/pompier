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
import { Encadre } from '@/components/communs'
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
      {/* Boîte avec un champ : placée en haut sur un téléphone, pour que le
          clavier ne cache pas « Valider ». */}
      <AlertDialogContent className="top-4 translate-y-0 sm:top-1/2 sm:-translate-y-1/2">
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
          <div className="flex flex-col gap-3">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg bg-muted px-3.5 py-3">
              {contenu.elements.map((element) => (
                <div key={element.libelle} className="contents">
                  <dt>{element.libelle}</dt>
                  <dd className="font-bold text-foreground">{element.valeur}</dd>
                </div>
              ))}
            </dl>
            {contenu.avertissements.map((avertissement) => (
              <Encadre key={avertissement} type="anomalie">
                {avertissement}
              </Encadre>
            ))}
          </div>
        </AlertDialogDescription>
      </AlertDialogHeader>
      <div className="flex flex-col gap-1.5">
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
