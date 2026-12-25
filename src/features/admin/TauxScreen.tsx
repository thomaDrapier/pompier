import { useState, type FormEvent } from 'react'
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  BoutonsFormulaire,
  ChampTexte,
  EtatLecture,
  EtatVide,
  MessageErreur,
  MessageReussite,
  Section,
} from '@/components/communs'
import { ConfirmationRenforcee } from '@/components/ConfirmationRenforcee'
import { SelecteurLiens } from '@/components/navigation'
import { CODES_TARIF } from '@/engine'
import type { CodeTarif } from '@/engine'
import { avecStatut, dateParis, enVigueurEtProchaine } from '@/data/affichage-referentiel'
import type { StatutLigne } from '@/data/affichage-referentiel'
import type { LigneCoefficient, LigneGrade, LigneTarifBase } from '@/data/conversions'
import { MESSAGES, messageErreur } from '@/features/admin/messages'
import {
  DESCRIPTIONS_CODES,
  formaterValeur,
  lireCodeDemande,
  lireSaisieLigne,
  lireVue,
  recapitulatif,
  valeurVersChamp,
} from '@/features/admin/regles-grille'
import type {
  ActionLigne,
  ChampLigne,
  ChampsLigne,
  LigneValeur,
  Recapitulatif,
  SaisieLigne,
  TypeSerie,
} from '@/features/admin/regles-grille'
import {
  useCoefficients,
  useCorrigerCoefficient,
  useCorrigerTarifBase,
  useCreerCoefficient,
  useCreerTarifBase,
  useGrades,
  useSupprimerCoefficient,
  useSupprimerTarifBase,
  useTarifsBase,
} from '@/hooks/useAdministrationReferentiel'
import { useEnLigne } from '@/hooks/useEnLigne'
import { formaterJour } from '@/lib/formats'
import { texteAPartirDu, texteDepuis } from '@/lib/textes'
import { adresseGrilleTaux } from '@/routes/adresses'

const LIBELLES_STATUT: Record<StatutLigne, string> = {
  a_venir: 'À venir',
  en_vigueur: 'En vigueur',
  passe: 'Passé',
}

const VARIANTES_STATUT = {
  a_venir: 'lavande',
  en_vigueur: 'menthe',
  passe: 'secondary',
} as const satisfies Record<StatutLigne, string>

/** Textes propres à chaque onglet. */
const TEXTES_SERIE: Record<
  TypeSerie,
  { libelleValeur: string; ajoute: string; corrige: string; supprime: string; aucune: string }
> = {
  tarif: {
    libelleValeur: 'Montant (€/h)',
    ajoute: MESSAGES.tarifAjoute,
    corrige: MESSAGES.tarifCorrige,
    supprime: MESSAGES.tarifSupprime,
    aucune: MESSAGES.aucunTarif,
  },
  coefficient: {
    libelleValeur: 'Coefficient',
    ajoute: MESSAGES.coefficientAjoute,
    corrige: MESSAGES.coefficientCorrige,
    supprime: MESSAGES.coefficientSupprime,
    aucune: MESSAGES.aucunCoefficient,
  },
}

// Administration › Grille de taux — /admin/taux (spécifications 6.4, D-041,
// D-055).
//
// Deux onglets dans l'adresse (?vue=tarifs par défaut, ?vue=coefficients ;
// valeur inconnue ignorée) : tarifs de base par grade, coefficients par code
// de tarif. Toucher une ligne ouvre son historique, lui aussi dans l'adresse
// (&grade=<id> ou &code=<code>, un élément inconnu étant ignoré) : le bouton
// « retour » ramène à la liste.
//
// Toute écriture (nouvelle ligne, correction, suppression) passe par la
// validation renforcée : récapitulatif et saisie de « JE VALIDE » (D-055).
// Valeurs en vigueur, prochaines valeurs et statuts viennent du moteur de
// calcul (src/data/affichage-referentiel.ts) : aucune règle n'est réécrite ici.
export function TauxScreen() {
  const [parametres] = useSearchParams()
  const vue = lireVue(parametres.get('vue'))
  // Date du jour à Paris, lue une seule fois à l'ouverture de l'écran.
  const [aujourdhui] = useState(() => dateParis(new Date()))

  return (
    <Section titre="Grille de taux">
      <SelecteurLiens
        libelle="Onglets de la grille de taux"
        liens={[
          {
            adresse: adresseGrilleTaux('tarifs'),
            libelle: 'Tarifs de base',
            actif: vue === 'tarifs',
          },
          {
            adresse: adresseGrilleTaux('coefficients'),
            libelle: 'Coefficients',
            actif: vue === 'coefficients',
          },
        ]}
      />
      {vue === 'tarifs' ? (
        <OngletTarifs gradeDemande={parametres.get('grade')} aujourdhui={aujourdhui} />
      ) : (
        <OngletCoefficients
          codeDemande={lireCodeDemande(parametres.get('code'))}
          aujourdhui={aujourdhui}
        />
      )}
    </Section>
  )
}

function libelleGrade(grade: LigneGrade): string {
  return grade.actif ? grade.libelle : `${grade.libelle} (Archivé)`
}

function versLigneTarif(ligne: LigneTarifBase): LigneValeur {
  return { id: ligne.id, valeur: ligne.montant_horaire, date_effet: ligne.date_effet }
}

function versLigneCoefficient(ligne: LigneCoefficient): LigneValeur {
  return { id: ligne.id, valeur: ligne.coefficient, date_effet: ligne.date_effet }
}

// ---- Onglet « Tarifs de base » ----------------------------------------------------

/**
 * Une ligne par grade (actifs par ordre hiérarchique, puis archivés,
 * signalés), ou l'historique du grade demandé dans l'adresse.
 */
function OngletTarifs({
  gradeDemande,
  aujourdhui,
}: {
  gradeDemande: string | null
  aujourdhui: string
}) {
  const grades = useGrades()
  const tarifs = useTarifsBase()
  const creer = useCreerTarifBase()
  const corriger = useCorrigerTarifBase()
  const supprimer = useSupprimerTarifBase()

  if (!grades.data || !tarifs.data) {
    return (
      <EtatLecture
        enChargement={grades.isPending || tarifs.isPending}
        erreur={grades.isError || tarifs.isError}
      />
    )
  }

  const tarifsDuGrade = (gradeId: string) =>
    tarifs.data.filter((ligne) => ligne.grade_id === gradeId).map(versLigneTarif)
  const grade = grades.data.find((element) => element.id === gradeDemande) ?? null

  if (grade) {
    return (
      <HistoriqueSerie
        // Un historique neuf (messages compris) par grade.
        key={grade.id}
        type="tarif"
        titre={libelleGrade(grade)}
        element={grade.libelle}
        lignes={tarifsDuGrade(grade.id)}
        retour={adresseGrilleTaux('tarifs')}
        aujourdhui={aujourdhui}
        occupe={creer.isPending || corriger.isPending || supprimer.isPending}
        ecritures={{
          creer: (saisie) =>
            creer.mutateAsync({
              gradeId: grade.id,
              montantHoraire: saisie.valeur,
              dateEffet: saisie.dateEffet,
            }),
          corriger: (id, saisie) =>
            corriger.mutateAsync({
              id,
              correction: { montantHoraire: saisie.valeur, dateEffet: saisie.dateEffet },
            }),
          supprimer: (id) => supprimer.mutateAsync(id),
        }}
      />
    )
  }

  if (grades.data.length === 0) return <EtatVide>Aucun grade.</EtatVide>

  return (
    <ul aria-label="Tarifs de base par grade" className="flex flex-col gap-2.5">
      {grades.data.map((element) => (
        <LigneListe
          key={element.id}
          adresse={adresseGrilleTaux('tarifs', element.id)}
          titre={element.libelle}
          badge={element.actif ? null : 'Archivé'}
          type="tarif"
          lignes={tarifsDuGrade(element.id)}
          aujourdhui={aujourdhui}
        />
      ))}
    </ul>
  )
}

// ---- Onglet « Coefficients » ------------------------------------------------------

/** Une ligne par code (A, B, C, D, ASTREINTE), ou l'historique du code demandé. */
function OngletCoefficients({
  codeDemande,
  aujourdhui,
}: {
  codeDemande: CodeTarif | null
  aujourdhui: string
}) {
  const coefficients = useCoefficients()
  const creer = useCreerCoefficient()
  const corriger = useCorrigerCoefficient()
  const supprimer = useSupprimerCoefficient()

  if (!coefficients.data) {
    return <EtatLecture enChargement={coefficients.isPending} erreur={coefficients.isError} />
  }

  const coefficientsDuCode = (code: CodeTarif) =>
    coefficients.data.filter((ligne) => ligne.code === code).map(versLigneCoefficient)

  if (codeDemande) {
    return (
      <HistoriqueSerie
        key={codeDemande}
        type="coefficient"
        titre={`${codeDemande} — ${DESCRIPTIONS_CODES[codeDemande]}`}
        element={codeDemande}
        lignes={coefficientsDuCode(codeDemande)}
        retour={adresseGrilleTaux('coefficients')}
        aujourdhui={aujourdhui}
        occupe={creer.isPending || corriger.isPending || supprimer.isPending}
        ecritures={{
          creer: (saisie) =>
            creer.mutateAsync({
              code: codeDemande,
              coefficient: saisie.valeur,
              dateEffet: saisie.dateEffet,
            }),
          corriger: (id, saisie) =>
            corriger.mutateAsync({
              id,
              correction: { coefficient: saisie.valeur, dateEffet: saisie.dateEffet },
            }),
          supprimer: (id) => supprimer.mutateAsync(id),
        }}
      />
    )
  }

  return (
    <ul aria-label="Coefficients par code de tarif" className="flex flex-col gap-2.5">
      {/* Ordre de la spécification 6.4 : A, B, C, D, ASTREINTE. */}
      {CODES_TARIF.map((code) => (
        <LigneListe
          key={code}
          adresse={adresseGrilleTaux('coefficients', code)}
          titre={code}
          description={DESCRIPTIONS_CODES[code]}
          badge={null}
          type="coefficient"
          lignes={coefficientsDuCode(code)}
          aujourdhui={aujourdhui}
        />
      ))}
    </ul>
  )
}

// ---- Éléments communs aux deux onglets ----------------------------------------------

/**
 * Une ligne de la liste (un grade, un code) : valeur en vigueur et sa date
 * d'effet, prochaine valeur s'il en existe une, ou « Aucun tarif » / « Aucun
 * coefficient ». Toucher la ligne ouvre l'historique.
 */
function LigneListe({
  adresse,
  titre,
  description,
  badge,
  type,
  lignes,
  aujourdhui,
}: {
  adresse: string
  titre: string
  description?: string
  badge: string | null
  type: TypeSerie
  lignes: readonly LigneValeur[]
  aujourdhui: string
}) {
  const { enVigueur, prochaine } = enVigueurEtProchaine(lignes, aujourdhui)
  return (
    <li>
      <Card
        asChild
        className="flex-row items-center text-sm transition-colors hover:border-input hover:bg-champ"
      >
        <Link to={adresse}>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 text-base font-bold wrap-anywhere">{titre}</span>
              {badge && <Badge variant="secondary">{badge}</Badge>}
            </span>
            {description && <span className="text-muted-foreground">{description}</span>}
            <span className="chiffres font-semibold">
              {enVigueur
                ? texteDepuis(formaterValeur(type, enVigueur.valeur), enVigueur.date_effet)
                : TEXTES_SERIE[type].aucune}
            </span>
            {prochaine && (
              <span className="chiffres text-secondary-foreground">
                {texteAPartirDu(formaterValeur(type, prochaine.valeur), prochaine.date_effet)}
              </span>
            )}
          </span>
          <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      </Card>
    </li>
  )
}

/** Écritures d'une série, fournies par l'onglet (tarifs de base ou coefficients). */
interface EcrituresSerie {
  creer: (saisie: SaisieLigne) => Promise<unknown>
  corriger: (id: string, saisie: SaisieLigne) => Promise<unknown>
  supprimer: (id: string) => Promise<unknown>
}

/**
 * Historique d'un grade ou d'un code : lignes de la plus récente à la plus
 * ancienne, marquées « À venir », « En vigueur » ou « Passé » ; « Nouvelle
 * ligne » (action principale, D-019), « Corriger » et « Supprimer ». Chaque
 * écriture passe par la validation renforcée (D-055).
 */
function HistoriqueSerie({
  type,
  titre,
  element,
  lignes,
  retour,
  aujourdhui,
  occupe,
  ecritures,
}: {
  type: TypeSerie
  titre: string
  element: string
  lignes: readonly LigneValeur[]
  retour: string
  aujourdhui: string
  occupe: boolean
  ecritures: EcrituresSerie
}) {
  const enLigne = useEnLigne()
  const textes = TEXTES_SERIE[type]

  const [ajout, setAjout] = useState(false)
  const [enCorrection, setEnCorrection] = useState<string | null>(null)
  const [reussite, setReussite] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  // Erreur d'un enregistrement validé, renvoyée au formulaire resté ouvert.
  const [erreurFormulaire, setErreurFormulaire] = useState<string | null>(null)
  const [aValider, setAValider] = useState<{
    action: ActionLigne
    recapitulatif: Recapitulatif
  } | null>(null)

  function effacerMessages() {
    setReussite(null)
    setErreur(null)
    setErreurFormulaire(null)
  }

  /** Toute écriture passe par la validation renforcée. Lit l'horloge au moment de l'action. */
  function demander(action: ActionLigne) {
    setAValider({
      action,
      recapitulatif: recapitulatif(action, { type, element, lignes, maintenant: new Date() }),
    })
  }

  async function executer(action: ActionLigne) {
    setAValider(null)
    setErreur(null)
    setErreurFormulaire(null)
    if (!enLigne) {
      if (action.type === 'suppression') setErreur(MESSAGES.horsLigne)
      else setErreurFormulaire(MESSAGES.horsLigne)
      return
    }
    try {
      if (action.type === 'nouvelle') {
        await ecritures.creer(action.saisie)
        setAjout(false)
        setReussite(textes.ajoute)
      } else if (action.type === 'correction') {
        await ecritures.corriger(action.ligne.id, action.saisie)
        setEnCorrection(null)
        setReussite(textes.corrige)
      } else {
        await ecritures.supprimer(action.ligne.id)
        setReussite(textes.supprime)
      }
    } catch (e) {
      // Doublon, valeur refusée, réseau… : le formulaire reste ouvert avec sa saisie.
      if (action.type === 'suppression') setErreur(messageErreur(e))
      else setErreurFormulaire(messageErreur(e))
    }
  }

  const lignesAvecStatut = avecStatut(lignes, aujourdhui)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Button asChild variant="link" size="sm" className="self-start px-0">
          <Link to={retour}>
            <ArrowLeft aria-hidden="true" />
            Retour à la liste
          </Link>
        </Button>
        <h3 className="font-bold wrap-anywhere">{titre}</h3>
      </div>

      <MessageReussite message={reussite} />
      <MessageErreur message={erreur} />

      {ajout ? (
        <Card taille="grande">
          <FormulaireLigne
            titre="Nouvelle ligne"
            type={type}
            element={element}
            initial={{ valeur: '', dateEffet: '' }}
            occupe={occupe}
            erreurExterne={erreurFormulaire}
            onValider={(saisie) => demander({ type: 'nouvelle', saisie })}
            onAnnuler={() => {
              setAjout(false)
              setErreurFormulaire(null)
            }}
          />
        </Card>
      ) : (
        <Button
          className="self-start"
          onClick={() => {
            effacerMessages()
            setEnCorrection(null)
            setAjout(true)
          }}
        >
          <Plus aria-hidden="true" />
          Nouvelle ligne
        </Button>
      )}

      {lignesAvecStatut.length === 0 && <EtatVide>{textes.aucune}</EtatVide>}

      {lignesAvecStatut.length > 0 && (
        <ul aria-label="Historique" className="flex flex-col gap-2.5">
          {lignesAvecStatut.map(({ ligne, statut }) => (
            <Card key={ligne.id} asChild className="text-sm">
              <li>
                {enCorrection === ligne.id ? (
                  <FormulaireLigne
                    titre="Corriger la ligne"
                    type={type}
                    element={element}
                    initial={{ valeur: valeurVersChamp(type, ligne.valeur), dateEffet: ligne.date_effet }}
                    occupe={occupe}
                    erreurExterne={erreurFormulaire}
                    onValider={(saisie) => demander({ type: 'correction', ligne, saisie })}
                    onAnnuler={() => {
                      setEnCorrection(null)
                      setErreurFormulaire(null)
                    }}
                  />
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="chiffres text-base font-bold">
                          {formaterValeur(type, ligne.valeur)}
                        </span>
                        <Badge variant={VARIANTES_STATUT[statut]}>{LIBELLES_STATUT[statut]}</Badge>
                      </div>
                      <span className="chiffres text-muted-foreground">
                        Date d’effet : {formaterJour(ligne.date_effet)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          effacerMessages()
                          setAjout(false)
                          setEnCorrection(ligne.id)
                        }}
                      >
                        Corriger
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          effacerMessages()
                          demander({ type: 'suppression', ligne })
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

      <ConfirmationRenforcee
        contenu={aValider?.recapitulatif ?? null}
        onValider={() => {
          if (aValider) void executer(aValider.action)
        }}
        onAnnuler={() => setAValider(null)}
      />
    </div>
  )
}

/**
 * Formulaire d'une ligne (nouvelle ligne ou correction) : valeur et date
 * d'effet, obligatoires ; le grade ou le code est fixé par l'historique
 * ouvert. La validation renforcée et l'enregistrement sont faits par
 * l'historique ; la saisie reste affichée tant que l'enregistrement n'a pas
 * réussi.
 */
function FormulaireLigne({
  titre,
  type,
  element,
  initial,
  occupe,
  erreurExterne,
  onValider,
  onAnnuler,
}: {
  titre: string
  type: TypeSerie
  element: string
  initial: ChampsLigne
  occupe: boolean
  erreurExterne: string | null
  onValider: (saisie: SaisieLigne) => void
  onAnnuler: () => void
}) {
  const [champs, setChamps] = useState(initial)
  const [erreurs, setErreurs] = useState<Partial<Record<ChampLigne, string>>>({})

  function soumettre(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const lecture = lireSaisieLigne(champs, type)
    setErreurs(lecture.erreurs)
    if (lecture.saisie !== null) onValider(lecture.saisie)
  }

  return (
    <form onSubmit={soumettre} aria-label={titre} className="flex flex-col gap-4" noValidate>
      <h4 className="font-bold">{titre}</h4>
      <p className="text-sm">
        {type === 'tarif' ? 'Grade' : 'Code'} : <span className="font-bold">{element}</span>
      </p>
      <ChampTexte
        libelle={TEXTES_SERIE[type].libelleValeur}
        inputMode="decimal"
        valeur={champs.valeur}
        onChange={(valeur) => setChamps((c) => ({ ...c, valeur }))}
        erreur={erreurs.valeur}
      />
      <ChampTexte
        libelle="Date d’effet"
        type="date"
        valeur={champs.dateEffet}
        onChange={(dateEffet) => setChamps((c) => ({ ...c, dateEffet }))}
        erreur={erreurs.dateEffet}
      />
      <MessageErreur message={erreurExterne} />
      <BoutonsFormulaire occupe={occupe} onAnnuler={onAnnuler} />
    </form>
  )
}
