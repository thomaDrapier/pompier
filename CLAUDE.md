# CLAUDE.md — PWA de suivi des activités et indemnités SPV

## Projet
PWA de suivi des activités des sapeurs-pompiers volontaires : saisie minimaliste
(début, fin, nature), calcul automatique des astreintes nettes et de la rémunération.
Le porteur du projet est aussi l'unique administrateur. Niveau : intermédiaire
(architecte cloud), novice en PWA : expliquer brièvement les choix propres au web/PWA.

## Documents de référence (à lire au début de chaque session)
- `docs/avancement.md` : à lire EN PREMIER (« État actuel », puis la fin du journal). Si
  le porteur a transmis une instruction, la réaliser ensuite, sans attendre d'accord ;
  sans instruction, lui résumer où en est le projet et attendre (D-064).
- `docs/cahier_des_charges.md` : source de référence unique pour les règles métier,
  le modèle de données, la stack et l'organisation (section 12).
- `docs/decisions.md` : journal des décisions ; les décisions validées complètent le
  cahier des charges. Respecter les règles du journal (en tête du fichier).
- `docs/specifications_ecrans.md` : fait foi pour l'interface (écrans du J1 spécifiés ;
  complété écran par écran).
- En cas d'ambiguïté ou de contradiction : la signaler et demander, ne jamais trancher
  silencieusement (voir section 11 du cahier des charges).
- En cas d'écart entre ce fichier et le cahier des charges, le cahier des charges fait foi.

## Organisation avec le projet Claude
- Le projet Claude (conversation séparée) traite les règles métier et les décisions
  fonctionnelles ; Claude Code traite uniquement le code et la mise à jour des fichiers
  du dépôt.
- Les deux ne communiquent pas directement : le lien passe par le porteur du projet et
  par `CLAUDE.md`, `docs/cahier_des_charges.md`, `docs/decisions.md` et
  `docs/avancement.md`.
- Le projet Claude ne lit QUE la branche `main`, après synchronisation manuelle
  (« Sync now »). Tout ce qui est sur une autre branche lui est invisible.
- Quand le porteur transmet une décision venant du projet Claude : la recopier
  fidèlement dans `docs/decisions.md`, reporter ses effets dans
  `docs/cahier_des_charges.md` (version incrémentée + ligne dans la section 13),
  mettre à jour `docs/avancement.md` et, si besoin, ce fichier, le tout dans la
  branche unique de l'instruction (D-052, voir section Git).
- Ne jamais prendre seul une décision métier : si une règle métier manque ou est
  ambiguë, s'arrêter et demander au porteur, qui la tranchera dans le projet Claude.
- Consigner toute décision technique notable dans `docs/decisions.md`
  (origine « Claude Code », statut « à valider » si elle a un impact métier).

## Accompagnement et apprentissage
- Le projet sert aussi au porteur à progresser en gestion de projet et en développement
  agentique.
- Ne pas demander d'avis avant de coder : les options envisagées, le choix retenu et ses
  raisons sont expliqués dans le compte rendu final (D-064).
- Avancer par petites étapes. Après chaque production, expliquer chaque fichier et
  comment le tester.
- Guider sur les bonnes pratiques (branches, PR, tests, CI, sécurité) au moment où elles
  s'appliquent, et laisser le porteur faire les gestes formateurs.

## Stack imposée (ne pas en changer sans raison sérieuse)
PostgreSQL via Supabase (Auth, RLS, API) · React + TypeScript strict + Vite ·
React Router · vite-plugin-pwa · Tailwind CSS + shadcn/ui · Recharts · TanStack Query ·
date-fns (fuseau Europe/Paris) · Vitest (unitaires) · Playwright (parcours).

## Règles métier non négociables
- Référentiel unique et commun (tables `grades`, `activity_types`, `grade_base_rates`,
  `tarif_coefficients`, D-041, et `casernes`, D-057) : aucun taux personnalisé ; seul
  l'administrateur le modifie.
- Tarifs de base et coefficients à date d'effet : un changement de barème ajoute une
  ligne et n'écrase jamais l'historique ; seule la correction d'une erreur de saisie par
  l'administrateur modifie ou supprime une ligne existante (D-019). Les montants passés
  ne changent que par une date d'effet passée, une correction ou une suppression (D-021).
- Toute écriture d'un tarif de base ou d'un coefficient (ajout, correction,
  suppression) passe par la validation renforcée : récapitulatif, puis saisie de
  « JE VALIDE » (D-055).
- Profil : un utilisateur ne modifie dans `profiles` que son prénom, son nom et sa
  caserne ; jamais son rôle, son statut actif ni le profil d'un autre. Contrôle en
  base (trigger et RLS), pas seulement dans l'interface (D-008, D-057).
- Aucun coefficient ni taux par type d'activité n'est affiché à l'agent : seul son
  taux d'indemnisation (tarif de base horaire de son grade actuel) l'est (D-057).
- Ne JAMAIS coder un taux en dur, ni en inventer un, ni inventer une règle du SDIS.
- Durée nette d'astreinte = durée de (union des astreintes) privée de
  (union de toutes les autres activités, quelle que soit leur nature).
  Pas de double déduction.
- Deux astreintes ne se chevauchent jamais (refus à la saisie et en base) ; anomalie
  signalée sinon (D-010).
- Calcul (cahier des charges, section 3.5) : seule référence, le règlement intérieur du
  SDIS du Nord (D-040). Montant = durée × tarif de base horaire du grade de
  l'utilisateur à la date de début × coefficient d'un code de tarif (A, B, C, D ou
  ASTREINTE), tarifs et coefficients en vigueur à cette date (D-041). Le mode de calcul
  découle de la nature : intervention (première heure due, puis tout quart d'heure
  commencé ; tarifs A, B, C selon l'heure et le jour, D-040, D-044), astreinte (durée
  nette × ASTREINTE, D-046) ou taux fixe (code de tarif de la nature, D-051). Durées
  payées en centièmes d'heure arrondis au plus proche, puis montant arrondi au centime,
  demi vers le haut (D-044, D-046, D-051). Les gardes sont hors périmètre (D-042).
- Grade, tarif de base ou coefficient manquant à la date, ou nature à taux fixe sans
  code de tarif : « taux manquant », activité exclue des totaux avec alerte visible
  (D-011, D-040).
- « Est une astreinte », « est une intervention » et le code de tarif d'une nature sont
  verrouillés dès qu'une activité l'utilise, dans l'interface et dans la base (D-022,
  D-050).
- Montants et durées nettes : calculés à la lecture, jamais stockés.
- Le moteur de calcul est un module pur (`src/engine/`), sans dépendance à React ni à
  Supabase, écrit une seule fois et couvert par des tests Vitest.
- Fuseau Europe/Paris ; le changement d'heure doit être géré et testé.
- Isolation des données par utilisateur appliquée dans la base (Row Level Security).

## Sécurité
- Aucune clé secrète dans le code, les commits ou les messages.
- La clé secret / `service_role` de Supabase n'est JAMAIS côté client.
- Seules `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (qui contient la clé
  publishable) vont dans `.env.local` (non versionné).
- Secrets et variables de la recette et de la production : au niveau du dépôt GitHub,
  sous des noms distincts (`PROD_…` pour la production, D-065) ; la clé secrète
  (`service_role`) n'est jamais utilisée ; jamais le seed sur une base en ligne, recette
  ou production (D-048, D-065).
- Aucune donnée personnelle réelle dans les exemples, jeux de test ou seeds.
- Toute migration qui crée une table accorde explicitement les droits du rôle
  `authenticated` (sans `TRUNCATE`), active la RLS et retire les droits du rôle `anon`
  (D-062).

## Environnements (D-048, D-065, D-069)
- Local (Supabase local, seed et comptes fictifs), recette (projet Supabase en ligne et
  Cloudflare, données fictives, plus les activités réelles du seul porteur pendant
  l'essai, aucun seed) et production (projet Supabase et Worker `spv-production`
  séparés, données réelles, aucun seed).
- Essai du porteur en recette depuis le 26/12/2026 (D-069) : aucune publication en
  production avant la fin des cycles d'essai, de retours et d'ajustements, sur décision
  explicite du porteur. Jamais de donnée réelle d'une autre personne en recette, note
  comprise. Une anomalie grave (montant ou durée faux, perte de données, connexion
  impossible) est corrigée sans attendre la fin de l'essai.
- Chaîne `.github/workflows/recette.yml` à chaque mise à jour de `main` : contrôles de
  D-025 contre un Supabase local, puis seulement s'ils réussissent, migrations de la
  base de recette et publication sur Cloudflare. Une mise à jour qui ne touche que de
  la documentation (`docs/**`, `*.md`) ne la déclenche pas (D-052).
- Chaîne `.github/workflows/production.yml` : uniquement sur une étiquette de version
  `v*` posée par le porteur sur un commit de `main` (D-065). Mêmes contrôles que la
  recette (`controles.yml`, commun aux deux), puis vérification de la cible
  (`scripts/ci/gardes-production.ts`), migrations et publication.
- Toute modification de `recette.yml`, de `controles.yml`, de `wrangler.jsonc`, de
  `public/_headers` ou des secrets de la recette met à jour
  `docs/architecture-recette.html` ; toute modification de `production.yml`, de
  `wrangler.production.jsonc` ou des secrets de la production met à jour le README.

## Méthode de travail
- Suivre les jalons J0 à J5 dans l'ordre ; au J1, moteur de calcul et tests AVANT l'interface.
- Une instruction transmise par le porteur vaut accord : la réaliser de bout en bout,
  fusion comprise, sans présenter de plan ni d'options pour accord (D-064). S'arrêter et
  interroger le porteur seulement si :
  - une règle métier manque ou est ambiguë ;
  - l'instruction contredit les documents de référence ;
  - un contrôle de D-025 échoue sans pouvoir être corrigé dans le périmètre de
    l'instruction.
- Code complet (jamais de « ... »), chemin de chaque fichier, et indication de la
  façon de le tester.
- Migrations SQL versionnées dans `supabase/migrations/` ; respecter exactement les
  noms de tables et de colonnes du cahier des charges.
- Si une information métier manque : poser une seule question à la fois.
- Interface : fonctionnalités d'abord ; chaque écran suit docs/specifications_ecrans.md.
  Design provisoire (D-067), à respecter pour tout nouvel écran :
  - thème dans `src/index.css` ; n'utiliser que ses variables (`bg-peche`, `text-lien`,
    `rounded-2xl`, `titre-ecran`, `montant-principal`, `chiffres`…), jamais une couleur
    en dur dans un écran ;
  - composants communs d'abord : `Page`, `communs.tsx`, `restitutions.tsx`,
    `navigation.tsx`, `ui/` ; pas de mode sombre ;
  - anomalies en ambre avec une icône (`Encadre`, `EtiquetteAnomalie`) ; rouge
    (`destructive`) pour les erreurs et les suppressions seulement ;
  - zones tactiles de 44 px au moins, texte de 12 px au moins, contraste de 4,5:1 au
    moins, aucun défilement horizontal à 360 px (`tests/e2e/presentation.spec.ts`).

## Git
- Ne jamais committer directement sur `main`. Une branche par tâche :
  `feat/<jalon>-<sujet>` (ex. `feat/j0-2-pwa`), `fix/<sujet>`, `docs/<sujet>`.
- Une instruction du projet Claude = une seule branche (`feat/…` ou `fix/…`, ou
  `docs/…` si elle ne touche que la documentation), qui regroupe documentation et code
  et qui est fusionnée une seule fois dans `main` ; la décision technique éventuelle de
  Claude Code est consignée dans cette même branche (D-052).
- En fin de tâche : mettre à jour `docs/avancement.md` (« État actuel » réécrit, entrée
  ajoutée au journal) dans la branche de la tâche, puis commit, push et fusion dans
  `main` sans attendre l'accord du porteur (D-025). Pour `feat/…` et `fix/…`, ne
  fusionner que si `npm run lint`, `npm run build`, `npm run test`,
  `npm run test:rls` et `npm run test:e2e` passent ; sinon s'arrêter et rendre
  compte. Après la fusion : pousser `main`, supprimer la branche, donner un compte
  rendu court. Après une fusion qui touche `CLAUDE.md` ou `docs/`, rappeler au
  porteur de cliquer sur « Sync now » dans le projet Claude.
- `docs/avancement.md` est toujours mis à jour dans la branche de la tâche qu'il décrit.
- Ne JAMAIS créer ni pousser d'étiquette de version (`v*`) : c'est le geste du porteur,
  et elle publie la production (D-065). Changer de version :
  `npm version X.Y.Z --no-git-tag-version` (sans cette option, npm crée l'étiquette),
  dans la branche de la tâche.

## Style
- Réponses en français, concises.
- TypeScript strict ; règles métier commentées en français dans le code.

## Structure du dépôt
- `src/engine/` : moteur de calcul pur + tests (`*.test.ts`)
- `src/` : application React
- `supabase/migrations/` : migrations SQL
- `tests/e2e/` : tests Playwright
- `tests/ci/`, `scripts/ci/` : garde-fous et gardes des workflows de publication
- `docs/` : cahier des charges, journal des décisions, avancement, spécifications des écrans
- `docs/archives/` : anciennes versions figées (PDF)

## Commandes utiles
- `npx supabase start` / `npx supabase stop` : Supabase local (Docker)
- `npx supabase db reset` : recrée la base locale et rejoue toutes les migrations
- `npm run dev` : serveur de développement
- `npm run test` : tests unitaires (Vitest)
- `npm run build && npm run preview` : tester la PWA (le service worker n'est actif
  qu'en build)
