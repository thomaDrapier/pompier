// Éléments communs à tous les écrans : messages, champs, sections et boîte de
// confirmation. Couleurs et tailles viennent du thème (src/index.css, D-067).

import { useId, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { MESSAGES_COMMUNS } from '@/lib/messages'
import { cn } from '@/lib/utils'

const ENCADRES = {
  reussite: { classes: 'bg-menthe text-menthe-texte', Icone: CircleCheck },
  information: { classes: 'bg-lavande text-lavande-texte', Icone: Info },
  anomalie: { classes: 'bg-anomalie-fond text-anomalie', Icone: TriangleAlert },
  erreur: { classes: 'bg-destructive-fond text-destructive', Icone: CircleAlert },
} as const

/**
 * Encadré de message : couleur et icône selon le type, jamais la couleur
 * seule (D-067). « anomalie » (ambre) : anomalies et avertissements ;
 * « erreur » (rouge) : erreurs de saisie, de réseau ou refus de la base.
 */
export function Encadre({
  type,
  role,
  children,
}: {
  type: keyof typeof ENCADRES
  role?: 'status' | 'alert'
  children: ReactNode
}) {
  const { classes, Icone } = ENCADRES[type]
  return (
    <div
      role={role}
      className={cn('flex items-start gap-2.5 rounded-lg px-3.5 py-3 text-sm font-medium', classes)}
    >
      <Icone aria-hidden="true" className="size-5 shrink-0" />
      <p className="min-w-0 flex-1 text-pretty">{children}</p>
    </div>
  )
}

/** Message de réussite, en haut de l'écran (spécifications, règles communes). */
export function MessageReussite({ message }: { message: string | null | undefined }) {
  if (message === null || message === undefined) return null
  return (
    <Encadre type="reussite" role="status">
      {message}
    </Encadre>
  )
}

/** Message d'erreur (refus de la base, réseau…). */
export function MessageErreur({ message }: { message: string | null | undefined }) {
  if (message === null || message === undefined) return null
  return (
    <Encadre type="erreur" role="alert">
      {message}
    </Encadre>
  )
}

/** Erreur d'un champ de saisie, sous le champ. */
export function ErreurChamp({ message }: { message: string | undefined }) {
  if (message === undefined) return null
  return (
    <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-destructive">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  )
}

/** Liste vide, sur une carte (« Aucune activité ce mois-ci »…). */
export function EtatVide({ children }: { children: ReactNode }) {
  return (
    <Card className="items-center py-6 text-center text-secondary-foreground">
      <p>{children}</p>
    </Card>
  )
}

/** États de chargement et d'erreur d'une lecture. */
export function EtatLecture({ enChargement, erreur }: { enChargement: boolean; erreur: boolean }) {
  const queryClient = useQueryClient()
  if (erreur) {
    return (
      <div className="flex flex-col gap-3">
        <MessageErreur message={MESSAGES_COMMUNS.erreurChargement} />
        <Button variant="outline" className="self-start" onClick={() => queryClient.refetchQueries()}>
          Réessayer
        </Button>
      </div>
    )
  }
  if (enChargement) {
    return (
      <p role="status" className="text-muted-foreground">
        Chargement…
      </p>
    )
  }
  return null
}

/** Champ de saisie texte avec son libellé et son erreur. */
export function ChampTexte({
  libelle,
  valeur,
  onChange,
  erreur,
  type = 'text',
  inputMode,
}: {
  libelle: string
  valeur: string
  onChange: (valeur: string) => void
  erreur?: string
  type?: 'text' | 'date'
  inputMode?: 'text' | 'numeric' | 'decimal'
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{libelle}</Label>
      <Input
        id={id}
        type={type}
        inputMode={inputMode}
        value={valeur}
        aria-invalid={erreur !== undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      <ErreurChamp message={erreur} />
    </div>
  )
}

/** Une option d'une liste déroulante. */
export interface OptionListe {
  valeur: string
  libelle: string
}

/**
 * Liste déroulante native (grade, caserne, code de tarif), avec son libellé et
 * son erreur. Tant qu'aucune valeur n'est choisie, l'option vide `invite`
 * (« Choisir… ») est proposée.
 */
export function ChampListe({
  libelle,
  valeur,
  options,
  onChange,
  erreur,
  invite = 'Choisir…',
  desactive = false,
  idDescription,
}: {
  libelle: string
  valeur: string
  options: readonly OptionListe[]
  onChange: (valeur: string) => void
  erreur?: string
  invite?: string
  desactive?: boolean
  /** Identifiant d'une explication liée au champ (aria-describedby). */
  idDescription?: string
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{libelle}</Label>
      <NativeSelect
        id={id}
        value={valeur}
        disabled={desactive}
        aria-invalid={erreur !== undefined}
        aria-describedby={idDescription}
        onChange={(e) => onChange(e.target.value)}
      >
        {valeur === '' && <option value="">{invite}</option>}
        {options.map((option) => (
          <option key={option.valeur} value={option.valeur}>
            {option.libelle}
          </option>
        ))}
      </NativeSelect>
      <ErreurChamp message={erreur} />
    </div>
  )
}

/**
 * Boîte de confirmation de l'application (jamais celle du navigateur).
 * `paragraphes` : le texte de la confirmation, tel que dans les spécifications.
 * `suppression` : bouton de confirmation en rouge, distinct du bouton principal.
 */
export function Confirmation({
  ouverte,
  titre,
  paragraphes,
  action,
  suppression = false,
  onConfirmer,
  onAnnuler,
}: {
  ouverte: boolean
  titre: string
  paragraphes: readonly string[]
  /** Libellé du bouton de confirmation (« Supprimer », « Confirmer »). */
  action: string
  suppression?: boolean
  onConfirmer: () => void
  onAnnuler: () => void
}) {
  return (
    <AlertDialog
      open={ouverte}
      onOpenChange={(ouvert) => {
        if (!ouvert) onAnnuler()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titre}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="flex flex-col gap-1">
              {paragraphes.map((paragraphe) => (
                <p key={paragraphe}>{paragraphe}</p>
              ))}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction
            variant={suppression ? 'destructive' : 'default'}
            onClick={onConfirmer}
          >
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * Boutons « Enregistrer » et « Annuler » d'un formulaire. `desactive` :
 * enregistrement momentanément impossible (vérification en cours).
 */
export function BoutonsFormulaire({
  occupe,
  onAnnuler,
  desactive = false,
}: {
  occupe: boolean
  onAnnuler: () => void
  desactive?: boolean
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" className="flex-auto" disabled={occupe || desactive}>
        {occupe ? 'Enregistrement…' : 'Enregistrer'}
      </Button>
      <Button type="button" variant="outline" className="flex-auto" onClick={onAnnuler}>
        Annuler
      </Button>
    </div>
  )
}

/**
 * Section d'écran, avec son titre. `carte` : la section entière est une carte
 * (Profil : une carte par rubrique) ; sinon, le titre est posé sur le fond et
 * le contenu apporte ses propres cartes (administration).
 */
export function Section({
  titre,
  carte = false,
  children,
}: {
  titre: string
  carte?: boolean
  children: ReactNode
}) {
  const contenu = (
    <>
      <h2 className="titre-section">{titre}</h2>
      {children}
    </>
  )
  if (carte) {
    return (
      <Card asChild taille="grande">
        <section aria-label={titre}>{contenu}</section>
      </Card>
    )
  }
  return (
    <section aria-label={titre} className="flex flex-col gap-4">
      {contenu}
    </section>
  )
}
