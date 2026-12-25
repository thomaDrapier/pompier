import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { LigneCaserne } from '@/data/conversions'
import type { SaisieCaserne } from '@/data/requetes-referentiel'
import {
  BoutonsFormulaire,
  ChampTexte,
  Confirmation,
  EtatLecture,
  EtatVide,
  MessageErreur,
  MessageReussite,
  Section,
} from '@/components/communs'
import { MESSAGES, messageErreur } from '@/features/admin/messages'
import { lireSaisieCaserne } from '@/features/admin/regles-admin'
import type { ChampCaserne, ChampsCaserne } from '@/features/admin/regles-admin'
import {
  useCasernes,
  useChangerActifCaserne,
  useCreerCaserne,
  useModifierCaserne,
  useSupprimerCaserne,
} from '@/hooks/useAdministrationReferentiel'
import { useEnLigne } from '@/hooks/useEnLigne'

// Administration › Casernes — /admin/casernes (spécifications 6.5, D-057).
// Sur le modèle des grades. Liste : casernes actives par ordre, puis casernes
// archivées (ordre de lecture de useCasernes). Archiver et réactiver se font
// sans confirmation ; une caserne archivée n'est plus proposée dans le
// profil. La suppression est toujours proposée, avec confirmation, et la
// base la refuse pour une caserne qu'un profil utilise (clé étrangère).
export function CasernesScreen() {
  const casernes = useCasernes()
  const creer = useCreerCaserne()
  const modifier = useModifierCaserne()
  const changerActif = useChangerActifCaserne()
  const supprimer = useSupprimerCaserne()
  const enLigne = useEnLigne()

  const [ajout, setAjout] = useState(false)
  const [enModification, setEnModification] = useState<string | null>(null)
  const [reussite, setReussite] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [aSupprimer, setASupprimer] = useState<LigneCaserne | null>(null)

  /** Début d'une nouvelle action : les messages précédents disparaissent. */
  function effacerMessages() {
    setReussite(null)
    setErreur(null)
  }

  async function ajouter(saisie: SaisieCaserne) {
    await creer.mutateAsync(saisie)
    setAjout(false)
    setReussite(MESSAGES.caserneAjoutee)
  }

  async function enregistrerModification(id: string, saisie: SaisieCaserne) {
    await modifier.mutateAsync({ id, saisie })
    setEnModification(null)
    setReussite(MESSAGES.caserneModifiee)
  }

  async function basculerActif(caserne: LigneCaserne) {
    effacerMessages()
    if (!enLigne) {
      setErreur(MESSAGES.horsLigne)
      return
    }
    try {
      await changerActif.mutateAsync({ id: caserne.id, actif: !caserne.actif })
    } catch (e) {
      setErreur(messageErreur(e, 'caserne'))
    }
  }

  async function confirmerSuppression() {
    const caserne = aSupprimer
    setASupprimer(null)
    if (caserne === null) return
    if (!enLigne) {
      setErreur(MESSAGES.horsLigne)
      return
    }
    try {
      await supprimer.mutateAsync(caserne.id)
      setReussite(MESSAGES.caserneSupprimee)
    } catch (e) {
      setErreur(messageErreur(e, 'caserne'))
    }
  }

  return (
    <Section titre="Casernes">
      <MessageReussite message={reussite} />
      <MessageErreur message={erreur} />

      {ajout ? (
        <Card taille="grande">
          <FormulaireCaserne
            titre="Nouvelle caserne"
            initial={{ libelle: '', ordre: '' }}
            onEnregistrer={ajouter}
            onAnnuler={() => setAjout(false)}
          />
        </Card>
      ) : (
        <Button
          className="self-start"
          onClick={() => {
            effacerMessages()
            setEnModification(null)
            setAjout(true)
          }}
        >
          <Plus aria-hidden="true" />
          Ajouter une caserne
        </Button>
      )}

      <EtatLecture enChargement={casernes.isPending} erreur={casernes.isError} />

      {casernes.data && casernes.data.length === 0 && (
        <EtatVide>Aucune caserne.</EtatVide>
      )}

      {casernes.data && casernes.data.length > 0 && (
        <ul aria-label="Liste des casernes" className="flex flex-col gap-2.5">
          {casernes.data.map((caserne) => (
            <Card key={caserne.id} asChild className="text-sm">
              <li>
                {enModification === caserne.id ? (
                  <FormulaireCaserne
                    titre="Modifier la caserne"
                    initial={{ libelle: caserne.libelle, ordre: String(caserne.ordre) }}
                    onEnregistrer={(saisie) => enregistrerModification(caserne.id, saisie)}
                    onAnnuler={() => setEnModification(null)}
                  />
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="min-w-0 text-base font-bold wrap-anywhere">{caserne.libelle}</span>
                        {!caserne.actif && <Badge variant="secondary">Archivée</Badge>}
                      </div>
                      <span className="text-muted-foreground">Ordre : {caserne.ordre}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          effacerMessages()
                          setAjout(false)
                          setEnModification(caserne.id)
                        }}
                      >
                        Modifier
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={changerActif.isPending}
                        onClick={() => void basculerActif(caserne)}
                      >
                        {caserne.actif ? 'Archiver' : 'Réactiver'}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          effacerMessages()
                          setASupprimer(caserne)
                        }}
                      >
                        Supprimer
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            </Card>
          ))}
        </ul>
      )}

      <Confirmation
        ouverte={aSupprimer !== null}
        titre={MESSAGES.confirmationSuppressionCaserne}
        paragraphes={aSupprimer ? [aSupprimer.libelle] : []}
        action="Supprimer"
        suppression
        onConfirmer={() => void confirmerSuppression()}
        onAnnuler={() => setASupprimer(null)}
      />
    </Section>
  )
}

/**
 * Formulaire d'ajout ou de modification d'une caserne. En cas de refus
 * (doublon, réseau…), le message s'affiche et la saisie est conservée.
 */
function FormulaireCaserne({
  titre,
  initial,
  onEnregistrer,
  onAnnuler,
}: {
  titre: string
  initial: ChampsCaserne
  /** Enregistre la saisie ; une erreur levée est affichée dans le formulaire. */
  onEnregistrer: (saisie: SaisieCaserne) => Promise<void>
  onAnnuler: () => void
}) {
  const enLigne = useEnLigne()
  const [champs, setChamps] = useState(initial)
  const [erreurs, setErreurs] = useState<Partial<Record<ChampCaserne, string>>>({})
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  async function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErreur(null)
    const lecture = lireSaisieCaserne(champs)
    setErreurs(lecture.erreurs)
    if (lecture.saisie === null) return
    if (!enLigne) {
      setErreur(MESSAGES.horsLigne)
      return
    }
    setOccupe(true)
    try {
      await onEnregistrer(lecture.saisie)
    } catch (e) {
      setErreur(messageErreur(e, 'caserne'))
      setOccupe(false)
    }
  }

  return (
    <form onSubmit={soumettre} aria-label={titre} className="flex flex-col gap-4" noValidate>
      <h3 className="font-bold">{titre}</h3>
      <ChampTexte
        libelle="Libellé"
        valeur={champs.libelle}
        onChange={(libelle) => setChamps((c) => ({ ...c, libelle }))}
        erreur={erreurs.libelle}
      />
      <ChampTexte
        libelle="Ordre"
        inputMode="numeric"
        valeur={champs.ordre}
        onChange={(ordre) => setChamps((c) => ({ ...c, ordre }))}
        erreur={erreurs.ordre}
      />
      <MessageErreur message={erreur} />
      <BoutonsFormulaire occupe={occupe} onAnnuler={onAnnuler} />
    </form>
  )
}
