# Journal des décisions

## Règles du journal

- Chaque décision a un identifiant unique et croissant (D-001, D-002…).
- Une décision n'est jamais réécrite ni supprimée : si elle change, on ajoute une nouvelle décision qui indique « Remplace D-xxx », et on passe l'ancienne au statut « remplacée par D-yyy ».
- Origine « projet Claude » : décision métier ou fonctionnelle, prise avec le porteur du projet. Claude Code la recopie fidèlement et ne la modifie jamais.
- Origine « Claude Code » : décision technique. Si elle a un impact métier, elle a le statut « à valider » jusqu'à validation dans le projet Claude.
- Le cahier des charges (`docs/cahier_des_charges.md`) fait foi. Une décision validée qui le modifie y est reportée dans la même branche `docs/…` (statut « intégrée au cahier des charges vX.Y »). Toute contradiction entre une décision et le cahier des charges est signalée au porteur du projet, jamais tranchée silencieusement.
- Visibilité : le projet Claude ne lit que la branche `main`. Une décision n'est connue du projet Claude qu'après fusion dans `main` et synchronisation manuelle (« Sync now »).

## Modèle

```markdown
## D-XXX — Titre court
- **Date** : JJ/MM/AAAA
- **Origine** : projet Claude | Claude Code
- **Contexte** : question posée (renvoi au cahier des charges si possible)
- **Décision** : ce qui est retenu, sans ambiguïté
- **Conséquences** : impacts sur le code, les tests, la documentation
- **Statut** : validée | à valider | intégrée au cahier des charges vX.Y | remplacée par D-xxx
```

---

## D-001 — Ordre de développement
- **Date** : 03/11/2026
- **Origine** : projet Claude
- **Contexte** : contradiction entre les sections 10 et 12 du cahier des charges v1.1.
- **Décision** : le jalon 0 ne comporte aucune interface métier. Le jalon 1 commence par le moteur de calcul (`src/engine/`) et ses tests unitaires, avant tout écran de saisie.
- **Conséquences** : section 10 du cahier des charges.
- **Statut** : intégrée au cahier des charges v1.2

## D-002 — Environnement de test
- **Date** : 03/11/2026
- **Origine** : projet Claude
- **Contexte** : hébergement de Supabase pendant la phase de test.
- **Décision** : Supabase local via la CLI Supabase installée comme dépendance de développement npm, exécutée dans Docker sur le poste de développement.
- **Conséquences** : sections 6.3 et 10 du cahier des charges. Le test d'installation de la PWA sur smartphone (HTTPS requis) reste un point ouvert (section 11).
- **Statut** : intégrée au cahier des charges v1.2

## D-003 — Structure du dépôt
- **Date** : 05/11/2026
- **Origine** : projet Claude
- **Contexte** : l'application avait été initialisée dans un sous-dossier `spv-app/` d'un dépôt Git existant (`pompier`).
- **Décision** : l'application est à la racine du dépôt `pompier` (pas de sous-dossier). Pas de dépôt Git imbriqué.
- **Conséquences** : chemins de la section 6.3 appliqués depuis la racine.
- **Statut** : intégrée au cahier des charges v1.3

## D-004 — Clé Supabase côté client
- **Date** : 05/11/2026
- **Origine** : projet Claude
- **Contexte** : Supabase fournit désormais des clés « publishable » (`sb_publishable_…`) et « secret » (`sb_secret_…`) à la place de anon et service_role.
- **Décision** : la variable `VITE_SUPABASE_ANON_KEY` (nom conservé du cahier des charges) contient la clé publishable. La clé secret n'apparaît jamais dans le code, `.env.local`, Git ni les échanges.
- **Conséquences** : section 5 du cahier des charges.
- **Statut** : intégrée au cahier des charges v1.3

## D-005 — Organisation du travail et branches
- **Date** : 05/11/2026
- **Origine** : projet Claude
- **Contexte** : répartition des rôles entre le projet Claude et Claude Code, et visibilité du projet Claude limitée à la branche `main`.
- **Décision** :
  - Le projet Claude traite les règles métier et les spécificités fonctionnelles ; Claude Code traite uniquement le code et la mise à jour des fichiers du dépôt.
  - La communication passe par `CLAUDE.md`, `docs/cahier_des_charges.md` et `docs/decisions.md`.
  - Claude Code ne travaille jamais directement sur `main` : une branche par tâche (`feat/…`, `fix/…`, `docs/…`), fusionnée après validation du porteur.
  - Les modifications de documentation passent par des branches `docs/…` courtes, fusionnées dès validation, séparément du code.
  - Après chaque fusion dans `main` touchant `CLAUDE.md` ou `docs/`, le porteur clique sur « Sync now » dans le projet Claude.
- **Conséquences** : tant qu'une branche n'est pas fusionnée, le projet Claude ignore son contenu ; pour un avis sur un travail en cours, le porteur colle le contenu concerné dans le projet Claude.
- **Statut** : intégrée au cahier des charges v1.3 ; modifiée par D-052

## D-006 — Cahier des charges au format Markdown
- **Date** : 05/11/2026
- **Origine** : projet Claude
- **Contexte** : un PDF ne peut pas être mis à jour proprement par Claude Code, ce qui éclaterait la référence entre le PDF et le journal des décisions.
- **Décision** : `docs/cahier_des_charges.md` devient la source de référence unique. Claude Code le met à jour directement à chaque décision qui le modifie, dans la même branche `docs/…`. Les figures sont des diagrammes Mermaid. Le PDF v1.2 est archivé dans `docs/archives/` ; un PDF n'est plus qu'un export ponctuel.
- **Conséquences** : chaque modification du cahier des charges incrémente sa version et ajoute une ligne à sa section 13.
- **Statut** : intégrée au cahier des charges v1.3

## D-007 — Suivi de l'avancement du projet
- **Date** : 06/11/2026
- **Origine** : projet Claude
- **Contexte** : docs/decisions.md indique ce qui a été décidé, mais rien n'indique où en est le projet ; une nouvelle conversation (projet Claude ou Claude Code) repart sans contexte.
- **Décision** :
  - Création de docs/avancement.md, composé d'une section « État actuel » (réécrite à chaque mise à jour : jalon et étape en cours, dernière étape terminée, prochaine action, points en attente, branches ouvertes) et d'un « Journal » (entrées datées ajoutées, jamais modifiées : date, étape, ce qui a été fait, branche, décisions liées).
  - Claude Code met à jour docs/avancement.md à la fin de chaque tâche et de chaque cycle de décision.
  - Exception à D-005 : docs/avancement.md est mis à jour dans la branche de la tâche qu'il décrit (feat/…, fix/… ou docs/…), afin que main reflète toujours exactement ce qui a été fusionné.
  - En fin de séance sans décision, le projet Claude fournit le bloc « État actuel » à jour, transmis à Claude Code.
  - Toute nouvelle conversation commence par la lecture de « État actuel » puis de la fin du journal, résume au porteur où en est le projet et attend son accord avant de continuer.
- **Conséquences** : complète D-005 sans la remplacer. Cahier des charges v1.4 (sections 6.3 et 12), CLAUDE.md, instructions du projet Claude.
- **Statut** : intégrée au cahier des charges v1.4 ; modifiée par D-064 (accord en début de conversation, pour Claude Code)

## D-008 — Promotion du premier administrateur et protection du rôle
- **Date** : 07/11/2026
- **Origine** : Claude Code
- **Contexte** : étape 0.3 (migration 0001). Un trigger refuse toute modification de `role` ou `actif` dans `profiles` si l'utilisateur n'est pas administrateur (`is_admin()`). Or le premier administrateur est promu par SQL dans le Studio, où aucun utilisateur n'est connecté (`auth.uid()` nul) : sans exception, cette promotion serait impossible.
- **Décision** : le trigger `profiles_protect_role` ne contrôle que les requêtes émises par les utilisateurs de l'application (rôles `authenticated` et `anon`). Les accès d'administration de la base (rôle `postgres` via le Studio ou psql, `service_role` côté serveur) peuvent modifier `role` et `actif`. Depuis l'application, seul un administrateur actif le peut.
- **Conséquences** : migration `…_init_schema.sql` ; procédure de promotion décrite dans le README (section « Base de données ») ; cas vérifiés dans `supabase/tests/verification_0_3.sql`. La clé `service_role` restant hors du client, aucun utilisateur ne peut s'auto-promouvoir. Aucun impact métier.
- **Statut** : validée

## D-009 — Aucun droit pour le rôle anon sur les tables
- **Date** : 07/11/2026
- **Origine** : Claude Code
- **Contexte** : étape 0.3 (migration 0001). Par défaut, Supabase accorde des droits au rôle `anon` (visiteur non connecté) sur les tables du schéma `public` ; la RLS sans policy pour `anon` suffit déjà à masquer toutes les lignes.
- **Décision** : en défense en profondeur, les droits du rôle `anon` sont retirés (`revoke all … from anon`) sur les 6 tables, en plus de la RLS. Les policies sont réservées au rôle `authenticated`.
- **Conséquences** : migration `…_init_schema.sql` ; toute nouvelle table devra appliquer la même règle. Un visiteur non connecté reçoit un refus d'accès au lieu d'un résultat vide. Aucun impact métier.
- **Statut** : validée

## D-010 — Interdiction du chevauchement de deux astreintes
- **Date** : 13/11/2026
- **Origine** : projet Claude
- **Contexte** : cahier des charges section 11, « Chevauchement de deux astreintes » : comment répartir la durée nette entre deux astreintes qui se chevauchent (natures ou taux différents) pour le montant par activité (3.5). Point à trancher avant le J1.
- **Décision** :
  - Deux astreintes d'un même utilisateur ne peuvent pas se chevaucher. La saisie ou la modification d'une astreinte qui chevauche une autre astreinte est refusée (blocage, pas un simple avertissement).
  - Les plages sont semi-ouvertes [début, fin) : deux astreintes contiguës (fin de l'une = début de l'autre) ne se chevauchent pas et sont autorisées.
  - Le chevauchement d'une astreinte avec une activité d'une autre nature reste normal et attendu (règle de déduction 3.4).
  - Défense en profondeur : le refus est appliqué dans l'interface et contrôlé dans la base.
  - Si des données en chevauchement existent malgré tout (par exemple après le passage d'une nature au statut « astreinte »), le moteur de calcul signale les astreintes concernées en anomalie « chevauchement d'astreintes » et les exclut des totaux, avec une alerte visible, sur le modèle du « taux manquant ».
- **Conséquences** : moteur de calcul (étape 1.1) : statut d'anomalie et tests ; étape 1.2 : contrôle bloquant à la saisie et contrôle en base (trigger, migration dédiée) ; cahier des charges v1.5 (sections 3.2, 3.4, 9, 11, 13).
- **Statut** : intégrée au cahier des charges v1.5

## D-011 — Statuts, anomalies et totaux du moteur de calcul
- **Date** : 13/11/2026
- **Origine** : projet Claude
- **Contexte** : plan de l'étape 1.1 (moteur de calcul). Comportement non précisé par le cahier des charges : calculs d'une activité en anomalie, priorité entre deux anomalies, déduction d'une activité sans taux, contenu des totaux.
- **Décision** :
  - Une activité a un seul statut : « ok », « taux manquant » ou « chevauchement d'astreintes ». Si une astreinte est à la fois en chevauchement et sans taux, « chevauchement d'astreintes » l'emporte.
  - Pour une activité en anomalie, les durées et, s'il existe, le taux restent calculés et affichés ; le montant n'est pas calculé (null).
  - La déduction (3.4) ne dépend pas du taux : une activité en « taux manquant » est quand même déduite de l'astreinte qu'elle chevauche.
  - Pour une activité qui n'est pas une astreinte : durée déduite = 0, durée nette = durée déclarée.
  - Les totaux ne comptent que les activités au statut « ok », durées comme montants. Ils fournissent : le montant total, les durées d'astreinte (déclarée, déduite, nette) totalisées à part, un détail par nature (nombre, durée retenue, montant) et le nombre d'anomalies par statut.
- **Conséquences** : moteur `src/engine/` (ResultatActivite porte natureId et estAstreinte ; totaliser renvoie aussi un détail par nature) et ses tests ; cahier des charges v1.6 (section 3.5).
- **Statut** : intégrée au cahier des charges v1.6

## D-012 — Conventions techniques du moteur de calcul
- **Date** : 13/11/2026
- **Origine** : Claude Code
- **Contexte** : plan de l'étape 1.1.
- **Décision** :
  - Les instants entrent dans le moteur sous forme de `Date` et sont convertis en millisecondes UTC à l'intérieur.
  - Le début et la fin de chaque activité sont tronqués à la minute avant tout calcul (minutes entières, déclarée = déduite + nette).
  - Une entrée impossible (fin ≤ début, nature inconnue) lève une erreur explicite ; la base les interdit déjà.
  - Calculs en entiers : minutes et centimes ; montant = floor((minutes × centimesParHeure + 30) / 60), arrondi au centime le plus proche, demi vers le haut.
  - date-fns et @date-fns/tz sont ajoutés en dépendances d'exécution.
- **Conséquences** : moteur `src/engine/` et ses tests. Aucun impact métier.
- **Statut** : validée

## D-013 — Routeur de l'application
- **Date** : 13/11/2026
- **Origine** : projet Claude
- **Contexte** : choix d'un routeur avant les écrans du J1 (point en attente de docs/avancement.md). Options étudiées : React Router et TanStack Router.
- **Décision** : React Router est retenu. C'est le routeur le plus répandu et le mieux documenté, et le plus simple à prendre en main ; TanStack Router, mieux typé, demande plus de configuration.
- **Conséquences** : dépendance ajoutée à l'étape 1.2b ; cahier des charges v1.7 (section 6) ; CLAUDE.md (stack).
- **Statut** : intégrée au cahier des charges v1.7

## D-014 — Niveau de finition de l'interface
- **Date** : 13/11/2026
- **Origine** : projet Claude
- **Contexte** : rédaction de docs/specifications_ecrans.md avant les écrans de l'étape 1.2b. Le porteur prévoit un travail de design spécifique après la fin du projet.
- **Décision** :
  - Jusqu'au J5, les écrans visent la complétude fonctionnelle : composants shadcn/ui par défaut, mise en page simple, sans travail graphique spécifique.
  - Les exigences d'ergonomie de la section 5 restent applicables (mobile first, utilisation à une main, saisie en moins de 15 secondes).
  - docs/specifications_ecrans.md décrit le fonctionnement de chaque écran (contenu affiché, champs, actions, messages, navigation), pas son apparence. Il est rédigé dans le projet Claude, écran par écran, avant le développement de chaque écran.
  - Le design (identité visuelle, maquettes) fera l'objet d'un projet distinct après le J5.
- **Conséquences** : cahier des charges v1.7 (section 8) ; CLAUDE.md (méthode).
- **Statut** : intégrée au cahier des charges v1.7 ; modifiée par D-067

## D-015 — Choix techniques de la couche de données (étape 1.2a)
- **Date** : 14/11/2026
- **Origine** : Claude Code
- **Contexte** : étape 1.2a (couche de données entre la base et le moteur de calcul). Plan validé dans le projet Claude, avec deux corrections (security invoker, élargissement de la lecture).
- **Décision** :
  - Contrôle en base du chevauchement d'astreintes (D-010) : trigger `before insert or update of user_id, activity_type_id, debut, fin` sur `activities`. Une contrainte d'exclusion a été écartée, car l'indicateur `est_astreinte` est porté par une autre table (`activity_types`).
  - La fonction du trigger est en `security invoker` (search_path vide, noms qualifiés) : la vérification s'exécute sous la RLS de l'appelant et ne voit que ses propres lignes. En `security definer`, un utilisateur insérant une ligne au nom d'un autre aurait pu déduire le planning de cet autre de la nature de l'erreur reçue.
  - Insertions simultanées : verrou transactionnel par utilisateur (`pg_advisory_xact_lock` sur une clé dérivée du `user_id`), pris avant la vérification et libéré en fin de transaction. Les écritures d'astreintes d'un même utilisateur passent l'une après l'autre ; les autres utilisateurs ne sont pas ralentis.
  - Erreur du trigger : code SQLSTATE `23P01` et message `chevauchement_astreintes`, sans autre donnée. Côté client, elle est reconnue au code ET au message réunis, et traduite en `ErreurChevauchementAstreintes`.
  - Seed local (`supabase/seed.sql`, joué par `supabase db reset` uniquement) : le compte de test fictif `demo@example.com` est créé directement dans `auth.users` et `auth.identities`, avec un mot de passe fictif écrit en clair dans le seed et le README. Ces tables appartiennent à Supabase : le seed est à revérifier après une mise à jour de la CLI.
  - Lecture d'une période [début, fin) : on lit d'abord les astreintes qui commencent dans la période, puis toutes les activités qui chevauchent l'enveloppe [min(début de la période, débuts des astreintes), max(fin de la période, fins des astreintes)). Le moteur calcule sur cet ensemble élargi ; seuls les résultats des activités qui commencent dans la période sont conservés et totalisés.
  - Le rattachement d'une activité à la période où elle commence est provisoire pour le J1 (hypothèse de 3.8, point ouvert en section 11) ; la ventilation au prorata reste au J3.
  - `taux_horaire` (euros, 2 décimales) est converti en centimes entiers par arrondi, avec une tolérance pour les imprécisions des nombres à virgule ; un taux à plus de 2 décimales lève une erreur.
  - `@tanstack/react-query` est ajouté en dépendance d'exécution. Les requêtes de l'application sont testées contre Supabase local dans `npm run test:rls` (`tests/rls/requetes.test.ts`, `tsconfig.integration.json`).
- **Conséquences** : migration `…_chevauchement_astreintes.sql`, `supabase/seed.sql`, `src/data/`, `src/hooks/`, `tests/rls/`, README. À traiter au J4 : garantir que le seed et le compte de test ne sont jamais appliqués en production (docs/avancement.md, « En attente »). Aucun impact métier au-delà du rattachement provisoire à la période de début.
- **Statut** : validée

## D-016 — Choix techniques des écrans du J1 (étape 1.2b)
- **Date** : 14/11/2026
- **Origine** : Claude Code
- **Contexte** : étape 1.2b (écrans « Liste des activités » et « Saisie / modification », routage React Router). Plan validé dans le projet Claude ; précisions fonctionnelles intégrées à docs/specifications_ecrans.md v1.1.
- **Décision** :
  - Adresses : `/connexion`, `/mot-de-passe-oublie`, `/nouveau-mot-de-passe`, `/activites`, `/activites/nouvelle`, `/activites/:id` ; la racine et toute adresse inconnue renvoient vers `/activites`. Routage côté navigateur (`BrowserRouter`).
  - Routes protégées : sans session, redirection vers `/connexion` en mémorisant l'adresse demandée (état de navigation), à laquelle l'utilisateur revient après connexion. Seules les adresses internes sont acceptées comme destination.
  - Le mois et le filtre de la liste sont dans l'adresse (`?mois=AAAA-MM&nature=<id>`) : ils sont conservés par le bouton « retour » et au retour d'un autre écran. Un mois mal formé ou une nature inconnue sont ignorés (mois en cours, filtre « Toutes »). Le mois est le mois calendaire de Paris.
  - Lien de réinitialisation : il arrive toujours sur la racine du site (`redirectTo` inchangé, aucune modification de `supabase/config.toml`). Sa détection passe avant toute redirection. La récupération en cours est notée dans le stockage du navigateur avec l'identifiant du compte, pour rester active après un rechargement de la page ou dans un autre onglet ; la note est effacée à l'enregistrement du mot de passe, à la déconnexion, ou si le compte connecté n'est plus le même.
  - À la déconnexion, les données gardées en mémoire par TanStack Query sont vidées.
  - Contrôles de la saisie : les règles sont des fonctions pures (`regles-saisie.ts`, `etat-formulaire.ts`). Avant l'enregistrement, l'écran lit les activités qui chevauchent la plage saisie ; l'erreur de chevauchement renvoyée par la base reste traitée (message générique).
  - En modification, la date de fin enregistrée n'est jamais recalculée : la règle « fin au lendemain » ne s'applique qu'à la création.
  - Textes accordés : « et 1 autre » / « et N autres » ; « 1 activité non comptée » / « N activités non comptées », en ne citant que les anomalies présentes.
  - Messages « Activité enregistrée » et « Activité supprimée » : transmis à la liste par l'état de navigation, sans dépendance supplémentaire.
  - Nature et filtre : listes déroulantes natives ; composants shadcn/ui ajoutés : `alert-dialog`, `badge`, `textarea`.
  - Tests de parcours : chaque test d'activités crée son propre compte fictif et lui attribue le grade « Sapeur » du seed, pour pouvoir tourner en parallèle ; `npm run test:e2e` exige donc le seed (`supabase db reset`). La réinitialisation du mot de passe est testée de bout en bout par l'API de Mailpit.
- **Conséquences** : `src/App.tsx`, `src/routes/`, `src/features/activites/`, `src/lib/formats.ts`, `src/lib/temps.ts`, `src/features/auth/AuthProvider.tsx`, `tests/e2e/`, README. À traiter au J4 : l'hébergeur statique doit renvoyer `index.html` pour toute adresse (docs/avancement.md, « En attente »). Aucun impact métier.
- **Statut** : validée

## D-017 — Périmètre du jalon 2
- **Date** : 15/11/2026
- **Origine** : projet Claude
- **Contexte** : le cahier des charges est ambigu sur le contenu du J2. La section 10 cite « grades, natures, taux avec dates d'effet, écran d'administration ». La section 8 range aussi la gestion des utilisateurs dans l'écran d'administration. L'écran Paramètres (section 8, n° 7) n'est rattaché à aucun jalon. Depuis le J1, le grade du porteur est saisi à la main dans le Studio. Section 11 : « Qui renseigne le grade d'un utilisateur ».
- **Décision** :
  - Le J2 comprend : l'administration du référentiel (grades, natures d'activité, grille de taux à dates d'effet avec historique), réservée à l'administrateur ; l'écran Paramètres (grade actuel et historique des grades avec dates d'effet, consultation en lecture seule des taux applicables à son grade).
  - C'est l'utilisateur qui renseigne lui-même son grade et ses promotions (hypothèse de la section 11, confirmée).
  - La gestion des utilisateurs (création, désactivation, rôle) est reportée au J5, avec l'ouverture aux collègues.
  - Découpage : 2.0 décisions de gestion du référentiel et spécifications des écrans (projet Claude) ; 2.1 données (migration si nécessaire, tests RLS, requêtes et hooks) ; 2.2 écrans d'administration ; 2.3 écran Paramètres.
- **Conséquences** : cahier des charges v1.9 (sections 10, 11 et 13). Les étapes 2.1 à 2.3 attendent les décisions de gestion du référentiel et les spécifications des écrans du J2.
- **Statut** : intégrée au cahier des charges v1.9 ; modifiée par D-056 (historique des grades conservé en base, plus affiché) et D-057 (plus de consultation des taux de son grade)

## D-018 — Suppression et archivage des grades et des natures
- **Date** : 15/11/2026
- **Origine** : projet Claude
- **Contexte** : étape 2.0 du J2. Les clés étrangères en mode « restrict » empêchent déjà de supprimer un élément du référentiel utilisé ailleurs. `activity_types` a une colonne `actif` (section 3.3), `grades` n'en a pas (section 7).
- **Décision** :
  - Un grade ou une nature ne peut être supprimé que s'il n'a jamais servi : aucune activité, aucun taux et aucune ligne d'historique de grade ne le référence. Sinon, l'administrateur l'archive.
  - Une colonne `actif` (booléen, vrai par défaut, non nulle) est ajoutée à `grades`, sur le modèle de `activity_types`.
  - Une nature archivée n'est plus proposée à la saisie d'une nouvelle activité. Un grade archivé n'est plus proposé lors de l'ajout d'une ligne d'historique de grade (écran Paramètres).
  - L'archivage n'a aucun effet sur le calcul : les activités, les historiques de grade et les taux existants qui référencent un élément archivé restent valables et sont calculés normalement.
  - Les éléments archivés restent visibles dans l'administration, signalés comme archivés, et peuvent être réactivés.
  - En modification d'une activité existante dont la nature est archivée, cette nature reste affichée et peut être conservée.
- **Conséquences** : migration à l'étape 2.1 (colonne `grades.actif`, types régénérés) ; filtres des listes de choix (saisie d'activité, Paramètres) ; tests RLS et tests de suppression refusée ; cahier des charges v1.10 (sections 3.3, 3.6, 7 et 13).
- **Statut** : intégrée au cahier des charges v1.10

## D-019 — Nouveau taux, correction et suppression d'une ligne de taux
- **Date** : 15/11/2026
- **Origine** : projet Claude
- **Contexte** : étape 2.0 du J2. Selon la section 3.6, un changement de taux se fait en ajoutant une ligne, mais l'administrateur peut corriger une erreur de saisie. Les montants n'étant jamais stockés, toute correction modifie les montants déjà affichés.
- **Décision** :
  - Action principale « Nouveau taux » : ajout d'une ligne (grade, nature, taux horaire, date d'effet). C'est le cas normal d'un changement de barème ; l'historique est préservé.
  - Action secondaire « Corriger » : modification du taux horaire ou de la date d'effet d'une ligne existante, réservée à la correction d'une erreur de saisie. Une confirmation prévient que les montants des activités concernées seront recalculés.
  - « Supprimer » une ligne de taux : autorisé, avec la même confirmation. Les activités concernées reprennent le taux précédent en vigueur ou, à défaut, passent en « taux manquant ».
  - Le message de confirmation est générique : la RLS empêche l'administrateur de lire les activités des autres utilisateurs, l'application ne peut donc pas les dénombrer.
  - Les corrections et suppressions ne sont pas tracées (administrateur unique).
  - L'unicité (grade, nature, date d'effet) s'applique aussi aux corrections.
- **Conséquences** : écran d'administration de la grille de taux (étape 2.2) et ses messages ; requêtes de modification et de suppression des taux (étape 2.1) ; cahier des charges v1.11 (sections 3.6 et 13).
- **Statut** : intégrée au cahier des charges v1.11

## D-020 — Nouveau taux avec une date d'effet passée ou future
- **Date** : 15/11/2026
- **Origine** : projet Claude
- **Contexte** : étape 2.0 du J2. Un barème peut être publié avec effet rétroactif. Un « Nouveau taux » (D-019) dont la date d'effet est passée modifie alors les montants déjà affichés.
- **Décision** :
  - Une date d'effet passée est autorisée. Est passée une date antérieure ou égale à la date du jour à Paris.
  - Elle demande une confirmation générique : « Cette date d'effet est passée : les montants des activités à partir du JJ/MM/AAAA seront recalculés. » L'application ne dénombre pas les activités concernées (RLS).
  - Une date d'effet future est autorisée sans confirmation : elle ne modifie aucun montant passé (section 9).
  - La même confirmation s'applique quand une correction (D-019) porte la date d'effet à une date passée.
- **Conséquences** : écran d'administration de la grille de taux (étape 2.2) ; cahier des charges v1.11 (sections 3.6 et 13).
- **Statut** : intégrée au cahier des charges v1.11

## D-021 — Portée rétroactive des dates d'effet
- **Date** : 15/11/2026
- **Origine** : projet Claude
- **Contexte** : contradictions relevées par Claude Code en appliquant D-019 et D-020. Selon la section 3.5 du cahier des charges, « une modification de barème ou un changement de grade n'altère jamais rétroactivement les mois passés », ce qui contredit D-020 (date d'effet passée) et D-019 (correction, suppression). Depuis D-017, l'utilisateur saisit lui-même son historique de grades, éventuellement avec une date d'effet passée. CLAUDE.md dit « on ajoute une ligne, on n'écrase jamais l'historique », ce qui contredit la correction et la suppression de D-019.
- **Décision** :
  - Le taux appliqué reste celui en vigueur à la date de début de l'activité, pour le grade de l'utilisateur à cette date.
  - Un taux ou un grade dont la date d'effet est future ne modifie aucun montant passé.
  - Les montants n'étant jamais stockés, les montants passés ne changent que par un acte explicite : ajout d'un taux avec une date d'effet passée (D-020) ; correction ou suppression d'une ligne de taux (D-019) ; ajout, correction ou suppression d'une ligne de l'historique de grades avec une date d'effet passée (D-017).
  - Un changement de barème ajoute toujours une ligne et n'écrase jamais l'historique. Seule la correction d'une erreur de saisie par l'administrateur modifie ou supprime une ligne de taux existante.
  - Une éventuelle confirmation lors de la saisie d'un grade à date d'effet passée sera traitée dans la spécification de l'écran Paramètres.
- **Conséquences** : cahier des charges v1.11 (sections 3.5 et 13) ; CLAUDE.md (règles métier non négociables). Aucun impact sur le moteur de calcul, qui applique déjà cette règle.
- **Statut** : intégrée au cahier des charges v1.11

## D-022 — Verrouillage de l'indicateur « est une astreinte »
- **Date** : 15/11/2026
- **Origine** : projet Claude
- **Contexte** : étape 2.0 du J2. Modifier l'indicateur `est_astreinte` d'une nature déjà utilisée changerait rétroactivement les déductions, les durées nettes et les montants de toutes les activités concernées. Cela pourrait aussi faire apparaître des chevauchements d'astreintes (D-010).
- **Décision** :
  - L'indicateur « est une astreinte » d'une nature est modifiable tant qu'aucune activité, de quelque utilisateur que ce soit, n'utilise cette nature. Il est ensuite verrouillé.
  - Pour changer de comportement, l'administrateur crée une nouvelle nature et archive l'ancienne (D-018). Les activités existantes et leurs calculs restent intacts.
  - Défense en profondeur : le verrou est appliqué dans l'interface (indicateur non modifiable, avec une explication) et contrôlé dans la base.
  - Le contrôle en base doit porter sur les activités de tous les utilisateurs. Il ne doit donc pas dépendre de la RLS, qui empêche l'administrateur de lire les activités des autres. Le moyen de savoir dans l'interface si une nature a servi est un choix technique de l'étape 2.1. Il ne doit révéler aucune donnée d'activité (au plus un booléen).
- **Conséquences** : migration à l'étape 2.1 (contrôle en base, tests de refus, dont le cas d'une nature utilisée seulement par un autre utilisateur) ; écran d'administration des natures (étape 2.2) ; cahier des charges v1.12 (sections 3.3 et 13). Le scénario de D-010 (passage d'une nature déjà utilisée au statut « astreinte ») devient impossible ; le signalement d'anomalie du moteur reste en place par sécurité.
- **Statut** : intégrée au cahier des charges v1.12

## D-023 — Code d'une nature d'activité
- **Date** : 15/11/2026
- **Origine** : projet Claude
- **Contexte** : étape 2.0 du J2. Chaque nature possède un code court (section 3.3), dont ni l'unicité, ni la modifiabilité, ni le rôle n'étaient définis.
- **Décision** :
  - Le code est obligatoire et unique, sans distinction entre majuscules et minuscules. L'unicité est contrôlée dans la base.
  - Il est modifiable à tout moment par l'administrateur, y compris pour une nature déjà utilisée.
  - Il est purement informatif (libellé court pour l'affichage). Aucune règle de calcul ni de restitution, présente ou future, ne doit s'appuyer sur la valeur d'un code ; le moteur et l'application utilisent l'identifiant interne. Un besoin de classement (par exemple l'identification des interventions, à trancher avant le J3) passera par un indicateur dédié, pas par un code.
- **Conséquences** : migration à l'étape 2.1 (contrainte d'unicité insensible à la casse, si elle n'existe pas déjà ; test de refus d'un doublon) ; écran d'administration des natures (étape 2.2) ; vérifier qu'aucun code existant ne dépend de la valeur d'un code (seed compris) ; cahier des charges v1.13 (sections 3.3, 7 et 13).
- **Statut** : intégrée au cahier des charges v1.13

## D-024 — Unicité du libellé des grades
- **Date** : 17/11/2026
- **Origine** : projet Claude
- **Contexte** : étape 2.0 du J2, spécification de l'écran d'administration des grades. Ni l'unicité ni la casse du libellé d'un grade n'étaient définies (section 7). Deux grades de même libellé seraient indiscernables dans les listes de choix (écran Paramètres, grille de taux).
- **Décision** :
  - Le libellé d'un grade est obligatoire et unique, sans distinction entre majuscules et minuscules, sur le modèle du code des natures (D-023).
  - L'unicité porte sur tous les grades, actifs comme archivés, afin qu'une réactivation ne crée jamais de doublon.
  - L'unicité est contrôlée dans la base ; l'interface affiche « Un grade porte déjà ce libellé. »
- **Conséquences** : migration à l'étape 2.1 (contrainte d'unicité insensible à la casse sur `grades.libelle`, test de refus d'un doublon, vérification que le seed la respecte) ; écran d'administration des grades (étape 2.2) ; cahier des charges v1.14 (sections 3.6, 7 et 13).
- **Statut** : intégrée au cahier des charges v1.14

## D-025 — Fusion dans main par Claude Code
- **Date** : 17/11/2026
- **Origine** : projet Claude
- **Contexte** : le porteur souhaite réduire les interactions. Jusqu'ici, toute fusion dans `main` attendait son accord (cahier des charges, sections 12.2 et 12.3 ; CLAUDE.md, section Git).
- **Décision** :
  - Claude Code fusionne lui-même sa branche dans `main` à la fin de chaque tâche, sans attendre l'accord du porteur, puis pousse `main` et supprime la branche (locale et distante).
  - On ne committe toujours jamais directement sur `main` : une branche par tâche (`feat/…`, `fix/…`, `docs/…`).
  - Branches `docs/…` : fusion dès que les fichiers sont à jour.
  - Branches `feat/…` et `fix/…` : fusion seulement si `npm run lint`, `npm run build`, `npm run test`, `npm run test:rls` et `npm run test:e2e` passent sans erreur. Sinon, pas de fusion : Claude Code s'arrête et rend compte au porteur.
  - Après chaque fusion, Claude Code donne au porteur un compte rendu court (branche, contenu, résultat des contrôles) et lui rappelle de cliquer sur « Sync now » dans le projet Claude.
  - En cas d'incident sur un conflit de fusion, Claude Code s'arrête et demande au porteur.
- **Conséquences** : cahier des charges v1.15 (sections 12.2, 12.3 et 13) ; CLAUDE.md (section Git) ; instructions du projet Claude (mises à jour par le porteur). Si une décision antérieure exige l'accord du porteur avant la fusion, la signaler au porteur dans le compte rendu sans la modifier.
- **Statut** : intégrée au cahier des charges v1.15 ; modifiée par D-052

## D-026 — Unicité du libellé des natures d'activité
- **Date** : 17/11/2026
- **Origine** : projet Claude
- **Contexte** : étape 2.0 du J2, spécification de l'écran d'administration des natures. Seul le code des natures était unique (D-023) ; deux natures de même libellé seraient indiscernables dans la liste de saisie et dans la grille de taux.
- **Décision** :
  - Le libellé d'une nature est obligatoire et unique, sans distinction entre majuscules et minuscules, sur le modèle du libellé des grades (D-024).
  - L'unicité porte sur toutes les natures, actives comme archivées.
  - L'unicité est contrôlée dans la base ; l'interface affiche « Une nature porte déjà ce libellé. »
- **Conséquences** : migration à l'étape 2.1 (contrainte d'unicité insensible à la casse sur `activity_types.libelle`, test de refus d'un doublon, vérification que le seed la respecte) ; écran d'administration des natures (étape 2.2) ; cahier des charges v1.16 (sections 3.3, 7 et 13).
- **Statut** : intégrée au cahier des charges v1.16

## D-027 — Taux horaire nul autorisé
- **Date** : 17/11/2026
- **Origine** : projet Claude
- **Contexte** : étape 2.0 du J2, spécification de la grille de taux. Le signe autorisé d'un taux horaire n'était pas défini. Sans taux, une activité est en « taux manquant » et exclue de tous les totaux, durées comprises (D-011) ; une nature non rémunérée serait donc toujours en anomalie.
- **Décision** :
  - Un taux horaire est positif ou nul (≥ 0,00 €/h), avec 2 décimales au plus. Un taux négatif est refusé.
  - Une activité dont le taux applicable est 0,00 €/h a le statut « ok » : son montant est 0,00 € et ses durées sont comptées dans les totaux.
  - Le contrôle est appliqué dans l'interface et dans la base.
- **Conséquences** : migration à l'étape 2.1 (contrainte `taux_horaire >= 0` sur `reference_rates` si elle n'existe pas déjà, test de refus d'un taux négatif, test d'acceptation d'un taux nul) ; moteur de calcul : vérifier par un test qu'un taux nul donne le statut « ok » et un montant nul (aucune autre modification attendue) ; écran de la grille de taux (étape 2.2) ; cahier des charges v1.17 (sections 3.5, 7 et 13).
- **Statut** : intégrée au cahier des charges v1.17

## D-028 — Unicité de la date d'effet dans l'historique de grades
- **Date** : 17/11/2026
- **Origine** : projet Claude
- **Contexte** : étape 2.0 du J2, spécification de l'écran Paramètres. Rien n'interdisait deux lignes de `user_grade_history` d'un même utilisateur à la même date d'effet ; le grade en vigueur à cette date serait alors ambigu et le résultat du calcul imprévisible.
- **Décision** :
  - Pour un même utilisateur, deux lignes de l'historique de grades ne peuvent pas avoir la même date d'effet. La règle s'applique à l'ajout comme à la correction.
  - L'unicité est contrôlée dans la base ; l'interface affiche « Un grade est déjà enregistré à cette date. »
- **Conséquences** : migration à l'étape 2.1 (contrainte d'unicité sur `user_grade_history (user_id, date_effet)`, test de refus, vérification que le seed la respecte et qu'aucune donnée locale existante ne la viole avant de l'appliquer) ; écran Paramètres (étape 2.3) ; cahier des charges v1.18 (sections 3.7, 7 et 13).
- **Statut** : intégrée au cahier des charges v1.18

## D-029 — Choix techniques des données du référentiel (étape 2.1)
- **Date** : 17/11/2026
- **Origine** : Claude Code
- **Contexte** : J2, étape 2.1 (migration du référentiel, verrou de « est une astreinte », couche de données, tests). Plan validé dans le projet Claude. Le verrou et `nature_utilisee` s'écartent du choix `security invoker` de D-015.
- **Décision** :
  - Migration `…_referentiel_j2.sql` : colonne `grades.actif` (D-018). Unicités insensibles à la casse par des index uniques sur `lower(...)`, sans filtre sur `actif` (archivés compris) : `grades_libelle_unique_ci` (D-024), `activity_types_libelle_unique_ci` (D-026), `activity_types_code_unique_ci` (D-023). Les contraintes `unique` de la migration 0001, sensibles à la casse (`grades_libelle_key`, `activity_types_code_key`), sont supprimées.
  - Le taux positif ou nul (D-027) et la date d'effet unique de l'historique de grades (D-028) existaient depuis la migration 0001 : ces contraintes sont seulement renommées, comme l'unicité des taux : `reference_rates_taux_positif_ou_nul`, `reference_rates_grade_nature_date_unique`, `user_grade_history_user_date_unique`. Chaque contrainte et chaque index du référentiel a ainsi un nom explicite, reconnu par l'application.
  - Verrou de « est une astreinte » (D-022) : trigger `activity_types_verrouiller_est_astreinte` (`before update of est_astreinte`), fonction `verrouiller_est_astreinte()`. Si la valeur change et qu'une activité utilise la nature, refus avec le code SQLSTATE `SPV01` (classe propre à l'application, hors des codes de PostgreSQL) et le message `est_astreinte_verrouille`, sans autre donnée. Avant la vérification, la fonction verrouille la ligne de la nature (`select … for update`) : une activité en cours d'écriture sur cette nature est attendue puis vue, et les écritures suivantes attendent la fin de la modification.
  - Le verrou et la fonction `nature_utilisee(p_activity_type_id uuid) returns boolean` sont en `security definer`, avec `search_path` vide et des noms qualifiés. Justification : ils doivent voir les activités de tous les utilisateurs, que la RLS cache à l'administrateur ; une nature utilisée par les seuls autres utilisateurs serait sinon jugée libre. Ils n'en révèlent aucune : le verrou ne renvoie qu'un refus au code et au message fixes, `nature_utilisee` qu'un booléen. D-015 reste valable pour le trigger de chevauchement, qui ne doit voir que les lignes de l'appelant.
  - Droits : la fonction du verrou n'est exécutable ni par `anon` ni par `authenticated`. `nature_utilisee` lève une erreur `42501` si l'appelant n'est pas administrateur (`is_admin()`) ; l'exécution est accordée à `authenticated` seulement et retirée explicitement à `anon` et `public` (D-009), Supabase l'accordant par défaut.
  - RLS : vérifiée sans modification (référentiel en lecture pour les connectés et en écriture pour l'administrateur ; historique de grades limité à ses lignes, avec `with check` ; lecture de son propre profil).
  - Conversion des erreurs (`src/data/erreurs.ts`) : reconnaissance au code SQLSTATE et au nom de la contrainte (lu dans le message de PostgreSQL), ou au code et au message fixe d'un trigger, jamais au seul texte. `ErreurDoublon` (cas `libelle_grade`, `libelle_nature`, `code_nature`, `taux`, `date_effet_grade`, avec les messages des spécifications), `ErreurTauxNegatif`, `ErreurAstreinteVerrouillee`. `ErreurDejaServi` n'est produite que par `traduireErreurSuppression`, utilisée par la suppression d'un grade ou d'une nature : une violation de clé étrangère à l'insertion aurait un autre sens.
  - Couche de données : requêtes du référentiel, de l'historique de grades et du profil dans `src/data/requetes-referentiel.ts` ; hooks `useAdministrationReferentiel.ts`, `useEcritureHistoriqueGrades.ts`, `useProfil.ts`. `estAdmin` = rôle `admin` ET actif (règle de `is_admin()`).
  - Invalidations TanStack Query : toutes les clés du référentiel commencent par `['referentiel']`. Après toute écriture du référentiel ou de l'historique de grades, `invaliderReferentielEtCalculs` invalide `['referentiel']`, `['historique-grades']` et `['activites']`, c'est-à-dire toutes les lectures des calculs de période : les montants affichés se recalculent.
  - Moteur (`src/engine/taux.ts`) : la règle de la ligne en vigueur est extraite dans `ligneEnVigueur`, réutilisée par `gradeEnVigueur` et `tauxEnVigueur` (comportement inchangé). Fonctions ajoutées, avec leurs tests : `prochaineLigne`, `statutLigne` (« à venir », « en vigueur », « passé »), `estDateEffetPassee` (antérieure ou égale à la date du jour à Paris), `tauxDuCouple`. L'affichage (`src/data/affichage-referentiel.ts`) ne fait que les appeler.
  - Tests : les libellés fixes des natures de test (« TEST », « TEST astreinte »…) sont suffixés, pour respecter l'unicité des libellés (D-026).
- **Conséquences** : migration `…_referentiel_j2.sql`, `src/types/database.ts`, `src/engine/`, `src/data/`, `src/hooks/`, `tests/rls/referentiel.test.ts`, README. Aucun impact métier.
- **Statut** : validée

## D-030 — Choix techniques des écrans d'administration (étape 2.2)
- **Date** : 17/11/2026
- **Origine** : Claude Code
- **Contexte** : J2, étape 2.2 (menu, garde d'accès, écrans Administration › Grades, Natures, Grille de taux, natures archivées dans la saisie). Plan validé dans le projet Claude ; docs/specifications_ecrans.md v1.2 fait foi pour l'interface.
- **Décision** :
  - Menu : rangée de liens toujours visible sous la barre de titre de l'en-tête (« Activités », puis « Administration » pour l'administrateur seulement, selon `useProfil`), sans menu déroulant à ouvrir. L'entrée de la rubrique affichée porte `aria-current="page"`.
  - Garde d'accès : un composant enveloppe (`AdministrationLayout`) commun aux routes `/admin/…`, placé sous les routes protégées. Pendant la lecture du profil, il n'affiche que « Chargement… » ; un non-administrateur voit « Accès réservé à l'administrateur » et « Retour aux activités ». La garde n'est qu'un confort : la protection reste la RLS.
  - Routes : routes imbriquées sous `/admin` ; `/admin` redirige vers `/admin/grades`. Les onglets Grades, Natures, Grille de taux sont des liens, un par adresse (le bouton « retour » fonctionne entre eux), et non des onglets ARIA. Grille de taux : grade dans l'adresse (`?grade=<id>`, identifiant inconnu ignoré, premier grade de la liste sinon) ; l'historique d'un couple s'ouvre par `&nature=<id>`, pour que « retour » ramène à la grille.
  - Formulaires : ajout en haut de la liste, modification à la place de la ligne concernée. Contrôles en fonctions pures testées (`src/features/admin/regles-admin.ts`) : textes obligatoires après suppression des espaces de début et de fin, ordre entier dans les bornes d'un `int`, date d'effet existante au calendrier. La base reste la référence (doublons, verrou, taux négatif) ; ses refus sont traduits par `messageErreur` (`src/features/admin/messages.ts`), qui reprend les messages des spécifications.
  - Analyse de la saisie d'un taux : espaces retirés ; virgule ou point acceptés ; nombre positif ou nul, chiffres seuls (pas de signe, d'espace ni d'exposant), 2 décimales au plus ; plafond de `numeric(10, 2)`. Le calcul passe par les centimes entiers (« 12,5 » donne exactement 12.5). Un signe « - » donne le message de taux négatif. En correction, le champ est prérempli au format « 12,50 ».
  - Confirmations (D-019, D-020) : boîte `alert-dialog`, titre court et texte exact des spécifications. Nouveau taux : confirmation seulement si la date d'effet est passée (`estDateEffetPassee`). Correction : toujours, complétée par le message de D-020 si la nouvelle date d'effet est passée. Le texte est calculé au moment de l'action, jamais pendant l'affichage.
  - Case « Est une astreinte » : relue par `nature_utilisee` à chaque ouverture de la modification ; grisée pendant la lecture, puis libre ou grisée avec l'explication. Si la base refuse quand même (`ErreurAstreinteVerrouillee`, nature utilisée entre-temps), la lecture est relancée et l'explication s'affiche ; une case grisée garde toujours la valeur d'origine.
  - Messages : réussites des spécifications en haut de l'écran ; archiver et réactiver n'affichent aucun message (la mention « Archivé(e) » change), les spécifications n'en prévoyant pas. Erreur réseau ou serveur : message générique, saisie conservée ; hors ligne : aucune écriture tentée, message.
  - Saisie d'une activité : en modification, une nature archivée est affichée « <libellé> (Archivée) ». Le filtre de la liste des activités proposait déjà toutes les natures ; les archivées y sont signalées de la même façon.
  - Composants : shadcn/ui existants (`button`, `badge`, `input`, `label`, `alert-dialog`) ; listes déroulantes et case à cocher natives, comme pour les écrans du J1 (D-016). Aucun nouveau composant ni nouvelle dépendance.
  - Seed : compte administrateur fictif `admin@example.com` / `admin-spv-local` (uuid fixe), créé comme `demo@example.com` dans `auth.users` et `auth.identities`, puis promu (`role = 'admin'`, `actif = true`) par le seed, joué par le rôle postgres (D-008). Il est couvert par le point J4 « seed jamais appliqué en production ».
  - Tests de parcours : chaque test d'administration crée ses propres comptes (administrateur promu par SQL) et un référentiel fictif suffixé, d'ordre élevé (900 et plus), supprimé à la fin ; aucun élément du seed n'est modifié. Le compte `admin@example.com` n'est utilisé qu'en lecture (connexion et menu).
- **Conséquences** : `src/components/EnTete.tsx`, `src/App.tsx`, `src/routes/adresses.ts`, `src/features/admin/`, `src/features/activites/`, `src/lib/formats.ts`, `supabase/seed.sql`, `tests/e2e/`, README. Aucun impact métier.
- **Statut** : validée

## D-031 — Choix techniques de l'écran Paramètres (étape 2.3)
- **Date** : 17/11/2026
- **Origine** : Claude Code
- **Contexte** : J2, étape 2.3 (écran Paramètres, docs/specifications_ecrans.md v1.2, section 5). Plan validé dans le projet Claude. La spécification demande, en correction d'une ligne de l'historique de grades, la confirmation de D-021 « si la date d'effet résultante, ancienne ou nouvelle, est passée », sans dire quelle date citer dans « à partir du JJ/MM/AAAA ».
- **Décision** :
  - Date citée dans la confirmation d'une correction : la plus ancienne des dates passées parmi l'ancienne et la nouvelle date d'effet, puisque c'est à partir d'elle que les montants changent (une date future ne modifie aucun montant déjà affiché). Ajout : la date d'effet saisie, si elle est passée. Fonction pure `dateAConfirmer` (`src/features/parametres/regles-parametres.ts`), testée. **Point à valider dans le projet Claude.** Validé par le porteur dans le projet Claude le 17/11/2026.
  - Formulaire de grade : liste déroulante native, sans grade présélectionné à l'ajout (« Choisir… »), la spécification ne fixant pas de valeur par défaut ; date d'effet préremplie avec la date du jour à Paris. En correction, le grade de la ligne est proposé même s'il est archivé, signalé « (Archivé) ».
  - Grade actuel, statuts « Actuel » / « À venir » et taux du grade : fonctions de `src/data/affichage-referentiel.ts` (moteur de calcul), lues avec la date du jour à Paris fixée à l'ouverture de l'écran. Taux : une ligne par nature active, dans l'ordre du référentiel.
  - « Changer le mot de passe » : même appel que « Mot de passe oublié » (`envoyerLienReinitialisation`, `src/features/auth/reinitialisation.ts`, `redirectTo` inchangé, D-016). L'utilisateur étant connecté, un échec d'envoi est signalé, contrairement à « Mot de passe oublié », qui reste neutre.
  - Messages : réussites de « Mon grade » en haut de l'écran ; message du lien envoyé dans la section « Compte », à côté du bouton.
  - Mutualisation, sans changement de comportement : éléments d'interface communs déplacés de `src/features/admin/` vers `src/components/communs.tsx` ; messages hors ligne, d'erreur serveur et de chargement dans `src/lib/messages.ts` ; textes « … depuis le … » et « … à partir du … » des taux dans `src/data/affichage-referentiel.ts`, utilisés par la grille de taux et par Paramètres ; lecture de Mailpit dans `tests/e2e/aides.ts`.
  - Recalcul des montants : les invalidations de D-029 suffisent (après une écriture de l'historique, le référentiel, les historiques de grades et les activités sont relus). Vérifié par un test de parcours : une activité en « taux manquant » prend son montant après l'ajout d'un grade, sans recharger la page.
- **Conséquences** : `src/features/parametres/`, `src/components/EnTete.tsx`, `src/App.tsx`, `src/routes/adresses.ts`, `src/features/auth/`, `tests/e2e/parametres.spec.ts`, README. Seul impact métier possible : la date citée dans la confirmation d'une correction (texte affiché, sans effet sur le calcul).
- **Statut** : validée

## D-032 — Identification des interventions
- **Date** : 17/11/2026
- **Origine** : projet Claude
- **Contexte** : ouverture du J3. L'accueil affiche le nombre d'interventions du mois et la liste des activités met les interventions en avant (sections 3.8 et 8), mais rien dans le modèle ne distingue une intervention ; D-023 interdit de s'appuyer sur le code d'une nature. Le porteur distingue trois types d'interventions selon l'engin (VSAV, le plus courant ; FPT ; VRID), qui ont aujourd'hui le même taux horaire.
- **Décision** :
  - Un indicateur « Est une intervention » (`activity_types.est_intervention`, booléen, non nul, faux par défaut) est ajouté aux natures. Il est géré par l'administrateur.
  - Les types d'interventions sont des natures distinctes du référentiel (par exemple « Intervention VSAV », « Intervention FPT », « Intervention VRID »), chacune cochée « Est une intervention ». La saisie d'une activité reste inchangée (une seule nature).
  - Chaque nature a ses propres lignes de taux : un changement de barème commun aux trois types s'enregistre par une ligne par nature. Des taux différents par engin restent possibles sans modification.
  - Une nature ne peut pas être à la fois une astreinte et une intervention ; la base le contrôle.
  - L'indicateur est modifiable à tout moment, y compris pour une nature déjà utilisée : il ne sert qu'aux restitutions (comptage, mise en avant, regroupement) et n'a aucun effet sur les durées ni sur les montants.
  - Les restitutions comptent les interventions ensemble, avec un détail par nature.
  - Aucune nature n'est fixée par cette décision : elles sont créées par l'administrateur depuis l'écran d'administration (en production, au J4). Le seed peut en créer avec des taux fictifs.
- **Conséquences** : migration au J3 (colonne, contrainte d'exclusion astreinte / intervention, tests) ; écran d'administration des natures (case « Est une intervention ») et restitutions, à décrire dans docs/specifications_ecrans.md v1.3 ; seed et jeu de démonstration (étape 3.1) ; cahier des charges v1.19 (sections 3.3, 7, 8, 11 et 13).
- **Statut** : intégrée au cahier des charges v1.19 ; modifiée par D-050 (indicateur verrouillé dès qu'une activité utilise la nature) ; modifiée par D-060 (une seule nature d'intervention)

## D-033 — Ventilation des activités à cheval sur plusieurs périodes
- **Date** : 17/11/2026
- **Origine** : projet Claude
- **Contexte** : J3, étape 3.0. Section 3.8 (hypothèse de ventilation) et point ouvert de la section 11. Depuis le J1, une activité est rattachée en entier à la période où elle commence (règle provisoire, D-015). Le porteur ne connaît pas de règle du SDIS sur ce point.
- **Décision** :
  - Durées d'astreinte : les durées déclarée, déduite et nette d'une astreinte sont ventilées sur chaque période qu'elle traverse, par découpage exact de ses plages aux limites de période en heure de Paris : minuit pour le jour, lundi 0 h pour la semaine ISO, le 1er à 0 h pour le mois. Chaque période reçoit les heures qui s'y déroulent (changement d'heure compris).
  - Montants (règle PROVISOIRE) : le montant d'une activité, astreinte comprise, est rattaché en entier à la période de sa date de début et calculé avec le taux en vigueur à cette date (section 3.5).
  - Autres activités : rattachées en entier à la période de leur date de début (nombre, durée, montant).
  - Les écrans de restitution signalent les astreintes dont les heures sont réparties sur plusieurs périodes alors que le montant est rattaché à la période de début.
  - À revoir en fin de projet, au plus tard avant l'ouverture aux collègues (J5), si possible avec une règle du SDIS : rattachement des montants à cheval sur deux périodes, et taux appliqué à une activité qui traverse une date de changement de taux ou de grade.
- **Conséquences** : module de regroupement par période (étape 3.1, module pur et tests, dont le changement d'heure) ; spécifications des écrans v1.3 ; précise la règle provisoire de D-015 pour les durées d'astreinte ; cahier des charges v1.20 (sections 3.8, 11 et 13) ; docs/avancement.md (point en attente).
- **Statut** : intégrée au cahier des charges v1.20

## D-034 — Comptage des interventions en anomalie
- **Date** : 17/11/2026
- **Origine** : projet Claude
- **Contexte** : J3, étape 3.0, spécification de l'accueil. D-011 : les totaux, durées comme montants, ne comptent que les activités au statut « ok ». Une intervention en anomalie (par exemple « taux manquant ») a pourtant bien eu lieu : l'exclure fausserait le nombre d'interventions.
- **Décision** :
  - Le nombre d'interventions (natures « est une intervention », D-032) compte toutes les interventions de la période, quel que soit leur statut.
  - Les interventions en anomalie sont identifiables visuellement partout où ce nombre est affiché (accueil, détail par nature, restitutions) : chiffre mis en évidence comme une anomalie (par exemple en rouge) et nombre d'anomalies indiqué (« dont 1 en anomalie »).
  - Exception limitée au comptage : les durées et les montants des interventions en anomalie restent exclus des totaux (D-011).
- **Conséquences** : module de regroupement (étape 3.1) ; spécifications des écrans v1.3 ; cahier des charges v1.21 (sections 3.5, 3.8 et 13).
- **Statut** : intégrée au cahier des charges v1.21

## D-035 — Durées d'astreinte des activités en « taux manquant »
- **Date** : 17/11/2026
- **Origine** : projet Claude
- **Contexte** : J3, étape 3.0, spécification de l'écran Astreintes. D-011 exclut des totaux, durées comme montants, toute activité qui n'est pas au statut « ok ». Or un taux manquant n'enlève rien à la durée réellement effectuée d'une astreinte ; un écran consacré aux durées ne doit pas la masquer.
- **Décision** :
  - Les totaux de durées d'astreinte (déclarée, déduite, nette) comptent les astreintes au statut « taux manquant ». Seul leur montant reste exclu des totaux de rémunération (D-011).
  - Les astreintes au statut « chevauchement d'astreintes » restent exclues de tous les totaux (D-010, D-011) : leur durée nette n'est pas fiable.
  - La règle s'applique à tous les totaux de durées d'astreinte, pour qu'un même chiffre soit identique partout : accueil, écran Astreintes, et totaux de la liste des activités (comportement du J1 à adapter).
- **Conséquences** : moteur ou module de regroupement (fonction de totalisation : durées d'astreinte « ok » et « taux manquant » ; tests) ; liste des activités (J1) ; spécifications des écrans v1.3 ; cahier des charges v1.22 (sections 3.5, 3.8 et 13).
- **Statut** : intégrée au cahier des charges v1.22

## D-036 — Choix techniques des regroupements des restitutions (étape 3.1)
- **Date** : 17/11/2026
- **Origine** : Claude Code
- **Contexte** : J3, étape 3.1 (migration « est une intervention », module de regroupement par période, couche de données, jeu de démonstration). Plan validé dans le projet Claude.
- **Décision** :
  - Migration `…_interventions.sql` : colonne `activity_types.est_intervention` (non nulle, faux par défaut) et contrainte check nommée `activity_types_astreinte_ou_intervention` (code `23514`), traduite côté client en `ErreurAstreinteEtIntervention` avec le message de la spécification § 6.3. L'indicateur n'est pas soumis au verrou de D-022. Dans `SaisieNature`, `estIntervention` est facultatif : absent, la valeur enregistrée est conservée (la case arrive à l'étape 3.4).
  - Extension du moteur, sans changer ses résultats : `calculerActivitesDetaillees` renvoie, pour chaque activité, le résultat de `calculerActivites` et ses plages (déclarée ; pour une astreinte, parties déduites et nettes, via `plagesAstreinte`). `calculerActivites` en est désormais la projection. Le type `Nature` du moteur reçoit `estIntervention`.
  - `totaliser` (liste des activités) prend les natures en paramètre ; ses durées d'astreinte comptent les statuts « ok » et « taux manquant » (D-035) ; il fournit le nombre d'interventions, anomalies comprises (D-034). Les durées d'astreinte de la liste restent rattachées au mois de début : la ventilation (D-033) y sera appliquée avec l'écran à l'étape 3.2.
  - Module pur `src/engine/periodes.ts` : périodes nommées par une clé (« 2026-11-17 », « 2026-W47 » en année ISO, « 2026-11 ») et des limites [début, fin) en millisecondes, calculées en heure de Paris avec `@date-fns/tz` (semaines de 167 h et 169 h au changement d'heure). Fonctions de validation des clés (paramètres d'adresse), sous-périodes (jours d'une semaine, semaines ISO d'un mois limitées au mois), décalages, 12 mois glissants, année civile.
  - Module pur `src/engine/regroupement.ts` : `totaliserPeriode` et `regrouper` répartissent les activités déjà calculées, sans recalcul. Durées d'astreinte : intersection exacte de leurs plages avec la période (D-033). Montants, nombre d'interventions, anomalies et liste des activités : rattachés à la période qui contient le début (D-033). Catégorie : astreinte, intervention ou autre (`categorieDe`). Détails « par nature » dans l'ordre du référentiel. Calculs en minutes et en centimes entiers.
  - Astreinte « à cheval » : astreinte comptée dans les durées de la période (statut « ok » ou « taux manquant ») dont la plage déclarée commence avant la période ou finit après elle. Une astreinte en « chevauchement d'astreintes » n'est jamais signalée « à cheval » (elle est déjà exclue et signalée comme anomalie).
  - Écart avec la période précédente : en centimes ; pourcentage arrondi à l'unité, le demi vers le haut, calculé en entiers (⌊(200 × écart + précédent) / (2 × précédent)⌋) : +0,5 % donne 1, −0,5 % donne 0 ; null si la période précédente vaut 0 €.
  - Historique : `historiqueMensuel` renvoie null pour un mois postérieur au mois courant (« à vide ») ; le mois qui précède le premier mois affiché est lu aussi, pour l'écart du premier mois.
  - Lecture : une seule lecture par plage affichée (une semaine ; le mois et le mois précédent ; l'historique et le mois qui le précède), par `lireActivitesPourPeriode` (élargissement de D-015), puis un seul calcul et le regroupement (`src/data/restitutions.ts`). Hooks `useRestitutionSemaine`, `useRestitutionMois`, `useRestitutionHistorique` (`src/hooks/useRestitutions.ts`).
  - Clés de cache : aucune nouvelle famille ; les hooks réutilisent `cles.activitesPeriode` (préfixe `['activites']`), `cles.referentiel` et `cles.historiqueGrades`. Elles sont donc relancées par `invaliderReferentielEtCalculs` (D-029) et par les écritures d'activités ; vérifié par un test.
  - Seed : la nature « Intervention » devient « Intervention VSAV » (code `VSAV`, mêmes taux fictifs) ; « Intervention FPT » et « Intervention VRID » reçoivent des taux copiés de VSAV ; nature « Réunion (démo, sans taux) » (code `DEMO`), sans taux. Les tests de parcours sont adaptés à ce renommage.
  - Jeu de démonstration de `demo@example.com` : bloc `do` en PL/pgSQL, dates relatives au jour du reset en heure de Paris (`(date + heure) at time zone 'Europe/Paris'`), période du 1er du mois M-3 jusqu'au moment du reset (aucune activité future). L'historique de grade fixe de ce compte (Sapeur au 01/01/2025, Caporal au 01/07/2026) est remplacé par un historique relatif : aucun grade les 7 premiers jours (« taux manquant », astreintes et interventions comprises), Sapeur, puis Caporal au 15 du mois M-1. Motif hebdomadaire d'activités, plus une astreinte à cheval sur les mois M-2 et M-1 ; chaque astreinte n'est créée que si elle ne chevauche aucune astreinte existante, ce qui rend le seed rejouable à toute date.
- **Conséquences** : `supabase/migrations/`, `src/engine/`, `src/data/`, `src/hooks/`, `src/types/database.ts`, `supabase/seed.sql`, `tests/`, README. Points à valider dans le projet Claude : (1) le signalement « à cheval » limité aux astreintes comptées dans les durées ; (2) le rattachement des interventions et des anomalies à la période de leur début ; (3) l'arrondi du pourcentage négatif (−0,5 % affiché 0 %) ; (4) le report de la ventilation des durées d'astreinte de la liste des activités à l'étape 3.2.
- **Statut** : à valider

## D-037 — Choix techniques de l'Accueil et de la liste des activités (étape 3.2)
- **Date** : 17/11/2026
- **Origine** : Claude Code
- **Contexte** : J3, étape 3.2 (écran Accueil, navigation, liste des activités alignée sur D-033, D-034 et D-035). Plan validé dans le projet Claude ; docs/specifications_ecrans.md v1.3 fait foi.
- **Décision** :
  - Les totaux du mois de la liste des activités sont lus par le même hook que l'accueil (`useRestitutionMois`) ; les lignes restent lues par `useCalculPeriode`. Un même mois donne ainsi, par construction, les mêmes chiffres sur les deux écrans (astreinte nette ventilée, interventions, montant). Le nombre d'activités par nature reste celui des activités « ok » (D-011), dans l'ordre du référentiel.
  - Filtre « Interventions » de la liste : valeur `interventions` dans l'adresse (`?nature=interventions`), qui ne peut pas être confondue avec l'identifiant (uuid) d'une nature.
  - Arrivée sur `/accueil` après connexion (sauf adresse demandée, toujours prioritaire, D-016) et après le choix d'un nouveau mot de passe ; la racine et toute adresse inconnue y renvoient. Le nom de l'application dans l'en-tête mène aussi à l'accueil.
  - Détails dépliables : composant `Depliable` (`src/components/restitutions.tsx`), un bouton portant `aria-expanded`, le détail affiché dessous ; un second toucher le replie. Les dépliables vides affichent « Aucune intervention. » ou « Aucune activité. ».
  - Règle « Anomalies » (D-034) : chiffre en rouge suivi de « (dont N en anomalie) » (composant `NombreAvecAnomalies`). Textes et accords singulier / pluriel en fonctions pures testées (`src/lib/textes.ts`), dont le bandeau d'anomalie, désormais partagé avec la liste.
  - Accueil : « sans grade » = aucun grade en vigueur à la date du jour à Paris ; le mot « Paramètres » du message est le lien vers `/parametres`. « Mois sans activité » : aucune activité ne commence dans le mois et aucune heure d'astreinte n'y tombe. Le bouton « Nouvelle activité » transmet l'accueil comme adresse de retour (« Annuler » y ramène).
  - Composants : shadcn/ui existants et HTML natif, sans nouvelle dépendance.
- **Conséquences** : `src/features/accueil/`, `src/features/activites/ListeActivitesScreen.tsx`, `src/components/`, `src/lib/textes.ts`, `src/routes/`, `src/App.tsx`, `tests/e2e/`. Aucun impact métier.
- **Statut** : validée

## D-038 — Choix techniques de l'écran Astreintes (étape 3.3)
- **Date** : 17/11/2026
- **Origine** : Claude Code
- **Contexte** : J3, étape 3.3 (écran Astreintes, docs/specifications_ecrans.md v1.3, section 8). Plan validé dans le projet Claude.
- **Décision** :
  - Adresse : `/astreintes?vue=semaine&periode=2026-W47` ou `?vue=mois&periode=2026-11`, clés de `src/engine/periodes.ts`. Vue inconnue : « Semaine » ; période invalide : période en cours. Précédent / suivant et changement de vue ajoutent une entrée d'historique : le bouton retour les parcourt.
  - Changement de vue : la période est conservée autant que possible, en passant au mois qui contient le lundi de la semaine affichée, ou à la semaine qui contient le 1er du mois affiché.
  - Détail d'un jour : la part de chaque astreinte dans une période est un calcul ; il est fait par une nouvelle fonction du module de regroupement, `astreintesDeLaPeriode` (testée : la somme des parts est égale aux durées de la période), exposée par `restituerSemaine` (`astreintesParJour`). L'écran ne fait qu'afficher. Le détail ne liste que les astreintes comptées dans les durées (« ok » et « taux manquant ») ; « à cheval » y signale une astreinte qui commence avant le jour ou finit après lui.
  - Bandeau : seules les astreintes en « chevauchement d'astreintes » y sont citées (« N activité(s) non comptée(s) : chevauchement d'astreintes (N) »), puisque les astreintes en « taux manquant » sont comptées dans les durées (D-035).
  - Durées affichées avec le format commun « 14 h 00 · 1 h 30 · 12 h 30 » (`texteDureesAstreinte`, `formaterDuree`), sous l'intitulé « Déclarée · déduite · nette » ; l'exemple « 14 h » de la spécification est écrit « 14 h 00 », comme toutes les durées de l'application.
  - Titres de période : « novembre 2026 » ; « Semaine 47, du 16/11/2026 au 22/11/2026 » ; lignes de la vue Mois : « Semaine 44 » et « du 01/11/2026 au 01/11/2026 » pour une semaine limitée au mois.
  - Accueil : la ligne « Astreinte nette » devient un lien vers la vue Mois du mois en cours.
  - Menu : la rangée de liens de l'en-tête passe à la ligne sur un écran étroit (`flex-wrap`) ; avec cinq entrées, elle débordait de la largeur du Pixel 7. Les tests de parcours vérifient l'absence de défilement horizontal (utilisateur et administrateur).
  - Tests de parcours : les aides SQL (activité à des heures de Paris, jours du mois en cours) sont réunies dans `tests/e2e/aides.ts`.
- **Conséquences** : `src/features/astreintes/`, `src/engine/regroupement.ts`, `src/data/restitutions.ts`, `src/lib/`, `src/routes/adresses.ts`, `src/App.tsx`, `src/components/EnTete.tsx`, `src/features/accueil/`, `tests/e2e/`. Aucun impact métier.
- **Statut** : validée

## D-039 — Choix techniques de l'écran Rémunération et de la case « Est une intervention » (étape 3.4)
- **Date** : 17/11/2026
- **Origine** : Claude Code
- **Contexte** : J3, étape 3.4 (écran Rémunération, docs/specifications_ecrans.md v1.3, sections 1, 6.3 et 9). Plan validé dans le projet Claude.
- **Décision** :
  - Adresse : `/remuneration?vue=semaine|mois|historique&periode=…`, plus `mode=glissant|annee` pour l'historique (période : mois de fin « 2026-11 » ou année « 2026 »). Vue inconnue : « Mois » ; mode inconnu : « 12 derniers mois » ; période invalide : période en cours. « Précédent / suivant » recule ou avance d'une semaine, d'un mois, de 12 mois (glissant) ou d'une année (année civile). En changeant de vue, la période est gardée autant que possible (mois du lundi de la semaine, semaine du 1er du mois) ; l'historique s'ouvre en « 12 derniers mois » finissant au mois affiché.
  - Écart : « +42,50 € (+8 %) par rapport à octobre » ; une baisse s'écrit « -12,00 € (-5 %) », un écart nul « 0,00 € (0 %) » ; le pourcentage devient « (—) » si le mois précédent vaut 0 €. Dans le tableau de l'historique, l'écart est écrit sans « par rapport à … ». Fonctions pures `texteEcart`, `texteEcartCourt`, `formaterMontantSigne`.
  - Astreintes à cheval : sous le total, « N astreinte(s) à cheval : montant compté sur la période de début. » ; dans la liste des activités de la semaine, une astreinte qui finit après la semaine porte « à cheval : montant compté sur la période de début ».
  - Historique : le bandeau d'anomalie additionne les anomalies des mois affichés ; le total annuel n'est affiché qu'en « Année civile » (spécifications 9.3). Graphique Recharts : barres empilées (Astreintes, Interventions, Autres activités), légende, montants en euros convertis des centimes pour l'affichage seulement (`donneesGraphique`, testée) ; mois futurs sans barre ; couleurs prises dans les variables de thème shadcn/ui (`--chart-2`, `--chart-5`, `--chart-1`), sans travail graphique (D-014) ; animation désactivée.
  - Liste des activités de la semaine : `restituerSemaine` fournit désormais les activités qui commencent dans la semaine, avec leur résultat (aucun calcul dans l'écran).
  - Composants communs : `DetailRemuneration` (total dépliable par catégorie puis par nature, utilisé par l'accueil et la rémunération) et `MentionIndicative`.
  - Administration › Natures : case « Est une intervention » (case à cocher native, comme « Est une astreinte »), toujours modifiable ; les deux cases s'excluent : cocher l'une grise l'autre, avec l'explication « Une nature ne peut pas être à la fois une astreinte et une intervention. » ; `ErreurAstreinteEtIntervention` affiche le même message. La saisie d'une nature transmet toujours les deux indicateurs.
  - Dépendance : `recharts` 3.10.1 (stack imposée). Le fichier JavaScript principal atteint 1,09 Mo (317 ko compressé) et Vite le signale ; un découpage (chargement différé de l'écran Rémunération) pourra être envisagé au J4.
- **Conséquences** : `src/features/remuneration/`, `src/features/admin/`, `src/components/restitutions.tsx`, `src/features/accueil/`, `src/data/restitutions.ts`, `src/lib/`, `src/routes/adresses.ts`, `src/App.tsx`, `src/components/EnTete.tsx`, `package.json`, `tests/e2e/`. Aucun impact métier.
- **Statut** : validée

## D-040 — Règles de calcul de la rémunération (règlement intérieur du SDIS)
- **Date** : 01/12/2026
- **Origine** : projet Claude
- **Contexte** : le porteur a fourni le règlement intérieur du SDIS du Nord, édition février 2014 (section VII, p. 40 à 42), qu'il désigne comme seule référence pour la rémunération. Le calcul « durée × taux horaire par grade et par nature » (section 3.5) ne le respecte pas (majorations de nuit, de dimanche, première heure due). Points ouverts de la section 11 sur les majorations et l'arrondi.
- **Décision** :
  - Source unique des règles : règlement intérieur, édition février 2014. Le tarif de base par grade et le taux d'astreinte, qu'il ne chiffre pas, sont saisis par l'administrateur dans le référentiel (D-041), jamais codés en dur.
  - Interventions (p. 40, art. 23) : tarif A (coefficient du code A) de 7 h à 22 h ; tarif B de 22 h à 7 h, tous les jours ; tarif C de 7 h à 22 h le dimanche et les jours fériés. Pas de cumul : la nuit relève toujours du tarif B.
  - Une intervention à cheval sur 7 h ou 22 h est découpée par tranche, chaque tranche à son tarif ; le jour (dimanche, férié) s'apprécie pour chaque tranche, en heure de Paris.
  - Durée payée d'une intervention (p. 40, art. 24) : la première heure est due ; au-delà, tout quart d'heure commencé est dû. Durée payée = max(60 min, durée réelle arrondie au quart d'heure supérieur). Le temps ajouté est payé au tarif de la tranche où l'intervention commence. Les durées affichées et la déduction sur les astreintes restent les durées réelles.
  - Astreintes (p. 40, art. 25) : durée nette (règle de déduction inchangée, section 3.4) × tarif de base × taux d'astreinte, tous les jours, sans majoration.
  - Autres natures : durée réelle × tarif de base × coefficient du code de tarif choisi pour la nature (par exemple D pour manœuvres, stages, tâches administratives ; A pour un formateur, p. 41 et 42).
  - Jours fériés : les 11 jours fériés légaux nationaux, calculés pour chaque année (1er janvier, lundi de Pâques, 1er mai, 8 mai, Ascension, lundi de Pentecôte, 14 juillet, 15 août, 1er novembre, 11 novembre, 25 décembre).
  - Les plages horaires (7 h / 22 h) et la liste des jours fériés sont des règles écrites dans le moteur de calcul, testées et documentées ; les modifier demande une nouvelle décision.
  - Le tarif de base et les coefficients appliqués sont ceux en vigueur à la date de début de l'activité, pour le grade de l'utilisateur à cette date (règle inchangée, D-021).
  - Montant d'une activité : somme exacte de ses tranches, arrondie une seule fois au centime le plus proche (demi vers le haut).
  - « Taux manquant » (D-011) : aucun grade à la date, aucun tarif de base pour ce grade à la date, aucun coefficient pour un code nécessaire à la date, ou nature à taux fixe sans code de tarif.
- **Conséquences** : moteur de calcul et tests ; restitutions (détail des montants par tarif) ; cahier des charges v1.23 (sections 3.3, 3.5, 3.6, 3.7, 9, 11 et 13). Remplace l'hypothèse de proratisation à la minute pour les interventions (section 11). D-033 (rattachement des montants) inchangée.
- **Statut** : intégrée au cahier des charges v1.23 ; modifiée par D-044, D-045 et D-046

## D-041 — Modèle du référentiel : tarifs de base et coefficients
- **Date** : 01/12/2026
- **Origine** : projet Claude
- **Contexte** : D-040 exprime tous les montants comme un tarif de base par grade multiplié par un coefficient. La table `reference_rates` (taux par grade et par nature) ne permet pas ce calcul. Elle ne contient que des données fictives (aucune mise en production).
- **Décision** :
  - Tarif de base par grade (`grade_base_rates` : grade, montant horaire en euros à 2 décimales, positif ou nul, date d'effet ; unicité grade + date d'effet).
  - Coefficient par code de tarif (`tarif_coefficients` : code parmi A, B, C, D et ASTREINTE, coefficient positif ou nul à 4 décimales, date d'effet ; unicité code + date d'effet). Valeurs du règlement : A = 1 ; B = 2 ; C = 1,5 ; D = 0,75 ; ASTREINTE : saisie par l'administrateur (9 % selon la dernière mention du règlement, p. 40).
  - Mode de calcul d'une nature : « astreinte » (est_astreinte), « intervention » (est_intervention), sinon « taux fixe » avec un code de tarif (`activity_types.code_tarif`, parmi A, B, C, D) choisi par l'administrateur ; une astreinte ou une intervention n'a pas de code de tarif.
  - La table `reference_rates` est supprimée.
  - Règles reconduites sur les nouvelles lignes : date d'effet, « Nouvelle ligne » comme action normale, correction et suppression avec confirmation (D-019, D-020), écriture réservée à l'administrateur, lecture pour tout utilisateur connecté, aucun droit pour anon (D-009).
- **Conséquences** : migration ; seed ; couche de données ; écrans « Grille de taux » et « Taux de mon grade » à respécifier (docs/specifications_ecrans.md v1.4) ; cahier des charges v1.23 (sections 3.6, 3.7 et 7).
- **Statut** : intégrée au cahier des charges v1.23 ; modifiée par D-057 (aucun coefficient affiché à l'agent)

## D-042 — Suppression des gardes
- **Date** : 01/12/2026
- **Origine** : projet Claude
- **Contexte** : le règlement intérieur prévoit des gardes au centre (p. 41, art. 26 : 75 % de jour, 35 % de nuit, interventions déduites). Le porteur décide de ne pas les gérer.
- **Décision** : l'application ne gère pas les gardes. Seules sont prises en compte les interventions (pendant une astreinte ou en dehors), les astreintes et les autres natures à taux fixe. Aucune nature de type « garde » ; les règles de la p. 41 ne sont pas mises en œuvre.
- **Conséquences** : seed et jeu de démonstration (nature « Garde » retirée) ; spécifications des écrans v1.4 ; cahier des charges v1.23 (sections 3.3 et 11).
- **Statut** : intégrée au cahier des charges v1.23

## D-043 — Choix techniques du référentiel et du moteur selon le règlement intérieur (étape 3.6)
- **Date** : 01/12/2026
- **Origine** : Claude Code
- **Contexte** : J3, étape 3.6 (mise en œuvre de D-040, D-041 et D-042). Plan validé dans le projet Claude ; cahier des charges v1.23.
- **Décision** :
  - Unités et arithmétique : durées en minutes entières ; tarif de base en centimes entiers par heure ; coefficient en dix-millièmes entiers (1,5 = 15 000 ; 0,09 = 900). Un terme vaut minutes payées × centimes par heure × dix-millièmes / 600 000 centimes : les numérateurs des tranches sont additionnés exactement, puis divisés une seule fois avec l'arrondi au centime le plus proche, demi vers le haut (⌊(N + 300 000) / 600 000⌋). Les numérateurs sont calculés en BigInt, car ils peuvent dépasser 2^53 pour des valeurs extrêmes. La conversion depuis la base tolère l'imprécision des nombres à virgule et refuse une valeur à plus de 2 décimales (tarif) ou 4 décimales (coefficient).
  - Structure des tranches (`src/engine/tranches.ts`) : une intervention est coupée aux limites 7 h et 22 h de Paris, calculées pour chaque jour calendaire (le changement d'heure, à 2 h ou 3 h, ne touche jamais ces limites) ; le code de chaque tranche (A, B ou C) est déterminé par l'heure et le jour de Paris de son début ; les tranches sont regroupées par code, avec leurs minutes réelles et payées ; le temps ajouté (première heure due, quart d'heure commencé) va au code de la tranche de début.
  - Résultat d'une activité : mode de calcul, durées réelles (déclarée, déduite, nette), durée payée (intervention : durée payée ; astreinte : durée nette ; taux fixe : durée réelle), tarif de base appliqué, détail par code de tarif (minutes réelles, minutes payées, montant ; ordre A, B, C, D, ASTREINTE), montant et statut. Les totaux par code de tarif (`parCodeTarif`) sont disponibles dans `totaliser` et dans les totaux de période (rattachés à la période de début, D-033).
  - Répartition du montant entre les codes de tarif (impact métier) : le montant d'une activité est arrondi une seule fois (D-040) ; ses parts par code sont tronquées au centime, puis les centimes manquants vont aux parts dont la fraction de centime est la plus grande (méthode du plus fort reste ; à égalité, dans l'ordre des codes). La somme des parts est ainsi toujours égale au montant ; une part peut différer d'un centime de son arrondi séparé.
  - Jours fériés (`src/engine/feries.ts`) : 8 dates fixes, et lundi de Pâques, Ascension et lundi de Pentecôte à 1, 39 et 50 jours du dimanche de Pâques, calculé par l'algorithme anonyme grégorien (Meeus, Jones et Butcher) ; résultat mis en cache par année ; testé sur 2024 à 2028 et sur les dates extrêmes de Pâques.
  - Migration `20261201120000_tarifs_reglement.sql` : colonnes `grade_base_rates.montant_horaire` (numeric(10, 2)) et `tarif_coefficients.coefficient` (numeric(8, 4), jusqu'à 9 999,9999) ; contraintes nommées `grade_base_rates_grade_date_unique`, `grade_base_rates_montant_positif_ou_nul`, `grade_base_rates_grade_id_fkey` (restrict), `tarif_coefficients_code_date_unique`, `tarif_coefficients_code_valide`, `tarif_coefficients_coefficient_positif_ou_nul`, `activity_types_code_tarif_valide`, `activity_types_code_tarif_mode` ; les index uniques couvrent les recherches et la clé étrangère ; RLS : lecture `authenticated`, écriture administrateur, droits retirés à `anon` (D-009) ; `reference_rates` supprimée avec ses policies et index.
  - Couche de données : le référentiel lu contient `tarifsBase` et `coefficients`, convertis par `versTarifs` ; requêtes et hooks des tarifs de base et des coefficients (lecture, nouvelle ligne, correction, suppression), sous les clés `['referentiel', 'tarifs-base']` et `['referentiel', 'coefficients']`, invalidées avec le reste du référentiel et des calculs (D-029) ; erreurs typées `ErreurDoublon` (cas `tarif_base`, `coefficient`), `ErreurValeurNegative` (remplace `ErreurTauxNegatif`), `ErreurCodeTarifInvalide`, `ErreurCodeTarifInterdit`.
  - Code de tarif à l'enregistrement d'une nature (impact métier) : une nature enregistrée comme astreinte ou intervention reçoit `code_tarif` nul, puisqu'elle ne peut pas en avoir (D-041) ; sinon le code enregistré est conservé tant que l'écran Natures ne propose pas ce champ (spécifications v1.4).
  - Écrans provisoires : `/admin/taux` et la section « Taux de mon grade » de Paramètres affichent « Écran en cours de refonte. » ; les fonctions d'affichage et de saisie de l'ancienne grille (taux d'un couple, textes « €/h depuis le… », lecture du champ « Taux », choix du grade de la grille) sont retirées.
  - Tests : les tests existants utilisent des coefficients de test fictifs (A 0,6, B 1,2, C 0,9, D 0,5, ASTREINTE 0,1, tarif de base 20,00 €/h), choisis pour des taux effectifs ronds ; les scénarios du règlement (`src/engine/reglement.test.ts`) utilisent les coefficients du règlement et un tarif de base fictif de 10,00 €/h. Les parcours e2e placent les interventions de jour un jour ordinaire du mois en cours (`jourOrdinaireDuMois`), pour rester justes quel que soit le mois ; les tests RLS créent leurs coefficients à des dates d'effet de 1901 et 1902, propres à chaque fichier.
- **Conséquences** : `supabase/migrations/20261201120000_tarifs_reglement.sql`, `supabase/seed.sql`, `src/engine/` (`feries.ts`, `tranches.ts`, `remuneration.ts`, `codes-tarif.ts`, `taux.ts`, `index.ts`, `regroupement.ts`, `types.ts`), `src/data/`, `src/hooks/`, `src/features/admin/`, `src/features/parametres/`, `src/types/database.ts`, `tests/`, `README.md`. Impact métier : répartition du montant entre les codes de tarif ; effacement du code de tarif d'une nature qui devient astreinte ou intervention.
- **Statut** : validée par le porteur dans le projet Claude le 08/12/2026 ; modifiée par D-044, D-045 et D-046. Répartition du montant entre les codes de tarif : sans objet depuis D-044 et D-047. Effacement du code de tarif d'une nature qui devient astreinte ou intervention : validé (D-041).

## D-044 — Durée payée, placement du temps ajouté et arrondi des interventions
- **Date** : 06/12/2026
- **Origine** : projet Claude
- **Contexte** : comparaison avec un état des indemnités réel du SDIS du Nord (octobre 2026). Une intervention à cheval sur 22 h (vendredi 21:51–22:51 : 0,15 h au tarif A, 0,85 h au tarif B, 16,23 €) n'est pas reproduite par D-040 et D-043 (16,22 €). La feuille montre que le SDIS repousse l'heure de fin à la fin payée et arrondit les durées au centième d'heure (vendredi 21:04–22:19 : 0,93 h + 0,32 h, 13,77 €, contre 13,74 € en minutes exactes).
- **Décision** :
  - Durée payée d'une intervention (inchangée) : max(60 min, durée réelle arrondie au quart d'heure supérieur).
  - Fin payée = début + durée payée. Le découpage en tranches (limites 7 h et 22 h de Paris, jour apprécié pour chaque tranche) s'applique à la plage [début, fin payée] : le temps ajouté est payé au tarif de la tranche où il tombe, et non plus au tarif de la tranche de début.
  - Les minutes de la plage payée sont regroupées par code de tarif (A, B, C). Pour chaque code : durée convertie en centièmes d'heure arrondis au plus proche ; montant du code = centièmes × tarif de base × coefficient, arrondi au centime le plus proche (demi vers le haut). Montant de l'intervention = somme des montants des codes.
  - Réengagement (intervention qui commence à la fin d'une autre) : aucune règle particulière ; chaque intervention a sa propre première heure due. Écart accepté avec le SDIS.
  - Les durées affichées des interventions restent les durées réelles.
- **Conséquences** : moteur (`src/engine/tranches.ts`, `src/engine/remuneration.ts`) et tests ; cahier des charges v1.24 (sections 3.5, 9 et 13). Remplace dans D-040 le paiement du temps ajouté au tarif de la tranche de début et l'arrondi unique des interventions ; remplace dans D-043 l'affectation du temps ajouté au code de la tranche de début et la somme exacte des numérateurs pour les interventions.
- **Statut** : intégrée au cahier des charges v1.24

## D-045 — Déduction des interventions sur l'astreinte : plage payée
- **Date** : 06/12/2026
- **Origine** : projet Claude
- **Contexte** : sur le même état, la colonne « Déduit » retire la durée payée des interventions (1,00 h pour une intervention payée une heure), et non leur durée réelle. Le cahier des charges (3.4, 3.5) retenait la durée réelle.
- **Décision** :
  - Dans la règle de déduction (3.4), la plage d'une intervention est sa plage payée [début, fin payée] (D-044). La plage des autres natures reste leur plage réelle.
  - Règle d'union inchangée : durée nette = durée de (A privé de B), B étant l'union de ces plages ; seule la partie commune avec l'astreinte est déduite ; pas de double déduction, plages payées qui se chevauchent comprises.
  - La plage payée ne dépend pas du taux : une intervention en « taux manquant » est déduite avec sa plage payée.
- **Conséquences** : moteur (déduction) et tests ; l'exemple de référence du 26/06/2026 donne 3 h 00 nettes (au lieu de 3 h 15) ; cahier des charges v1.24 (sections 3.4, 3.5, 9). Remplace, dans D-040, la déduction par la durée réelle des interventions.
- **Statut** : intégrée au cahier des charges v1.24

## D-046 — Arrondi des durées d'astreinte au centième d'heure
- **Date** : 06/12/2026
- **Origine** : projet Claude
- **Contexte** : sur le même état, durée déduite et durée nette d'une astreinte sont exprimées en centièmes d'heure arrondis (une intervention de 05:47 à 06:47 à cheval sur deux astreintes est déduite 0,22 h de la première, 13 min, et 0,28 h de la seconde, 17 min) ; le montant est calculé sur la durée nette arrondie (13,78 h × 8,77 € × 9 % = 10,88 €).
- **Décision** :
  - Pour chaque astreinte : durée déclarée en centièmes d'heure arrondis au plus proche.
  - Partie déduite = astreinte ∩ B (D-045). Chaque morceau continu de cette partie (intervalle maximal, morceaux contigus fusionnés) est converti en centièmes d'heure arrondis au plus proche ; durée déduite = somme de ces centièmes. Sans chevauchement entre activités, cela revient à arrondir la part de chaque activité, comme le SDIS.
  - Durée nette (centièmes) = max(0, déclarée − déduite).
  - Montant = durée nette (centièmes) × tarif de base × coefficient ASTREINTE, arrondi au centime le plus proche (demi vers le haut).
  - Inchangé : la ventilation des durées d'astreinte par période (D-033) reste calculée en minutes exactes pour les restitutions ; les natures à taux fixe gardent la durée réelle en minutes et un arrondi unique (points à réexaminer).
- **Conséquences** : moteur (astreintes) et tests ; cahier des charges v1.24 (sections 3.4, 3.5, 9). Remplace l'arrondi unique en minutes exactes de D-040 et D-043 pour les astreintes.
- **Statut** : intégrée au cahier des charges v1.24 ; modifiée par D-051 (natures à taux fixe)

## D-047 — Choix techniques de l'étape 3.7 (calcul aligné sur l'état des indemnités du SDIS)
- **Date** : 06/12/2026
- **Origine** : Claude Code
- **Contexte** : étape 3.7, application de D-044 (fin payée, découpage sur la plage payée, arrondi par code), D-045 (déduction par la plage payée) et D-046 (durées d'astreinte en centièmes d'heure) dans le moteur (`src/engine/`).
- **Décision** :
  - Nouvelles valeurs ajoutées au résultat du moteur, sans rien changer d'autre :
    - `finPayee` : heure de fin payée (vide hors intervention) ;
    - `centiemesAstreinte` : durées déclarée, déduite et nette en centièmes d'heure (vide hors astreinte) ;
    - `DetailTarif.centiemes` : centièmes payés par code pour une intervention, durée nette pour une astreinte, vide pour le taux fixe.
    Les écrans ne changent pas.
  - Les durées d'astreinte en minutes (affichage, totaux, ventilation par période de D-033) utilisent elles aussi la plage payée des interventions, mais en minutes exactes, pour rester cohérentes avec la déduction.
  - La répartition « au plus fort reste » de D-043 n'a plus d'effet (chaque code d'intervention est arrondi séparément ; une astreinte ou une nature à taux fixe n'a qu'un code). Elle reste dans le code, sans effet ; le point « à valider » correspondant de D-043 ne se pose plus.
- **Conséquences** : `src/engine/types.ts`, `index.ts`, `astreintes.ts`, `tranches.ts`, `remuneration.ts` et leurs tests. Écarts visibles : les durées restent affichées en minutes exactes alors que le paiement porte sur des centièmes (ex. 827 min affichées « 13 h 47 », astreinte payée 13,78 h) ; une intervention de 45 min sur une astreinte affiche « déduite 1 h 00 ». Aucun écran n'affiche encore le détail par code.
- **Statut** : validée par le porteur dans le projet Claude le 08/12/2026. Le code de la répartition « au plus fort reste », devenu sans effet, est retiré (étape 3.8).

## D-048 — Environnement de recette et déploiement continu
- **Date** : 08/12/2026
- **Origine** : projet Claude
- **Contexte** : le porteur veut utiliser la PWA sur son téléphone pendant les corrections, mise à jour automatiquement à chaque évolution de `main`. Point ouvert de la section 11 (test sur smartphone, HTTPS exigé) ; intégration continue en attente ; choix de l'hébergeur prévu au J4.
- **Décision** :
  - Trois environnements : local (poste de développement, seed et comptes fictifs) ; recette (projet Supabase en ligne `svp-recette-project`, données fictives saisies à la main, aucun seed) ; production (créée au J4, séparée de la recette).
  - Hébergeur de l'interface : Cloudflare, en Workers avec fichiers statiques, mode application d'une seule page (toute adresse renvoie `index.html`).
  - À chaque mise à jour de `main`, GitHub Actions : 1) exécute les contrôles de D-025 (lint, build, tests unitaires, tests RLS et de parcours contre un Supabase local lancé dans le job) ; 2) seulement s'ils réussissent, applique les migrations à la base de recette (`supabase db push`, jamais le seed) ; 3) compile l'interface avec l'adresse et la clé publique de la recette, puis la publie sur Cloudflare. Un échec arrête la chaîne : rien n'est publié.
  - L'intégration Git de Cloudflare n'est pas utilisée (elle publierait sans attendre les tests).
  - Secrets et variables au niveau du dépôt GitHub ; la clé secrète (service_role) n'est jamais utilisée.
  - Inscription publique désactivée en recette ; comptes de test créés par le porteur.
  - Mise à jour sur le téléphone par le service worker existant (mode `autoUpdate`) ; `index.html` et le service worker ne sont jamais mis en cache durablement par l'hébergeur.
  - Une page interactive `docs/architecture-recette.html` documente les liens entre GitHub, Cloudflare, Supabase et le téléphone, les requêtes et les secrets (noms seulement).
- **Conséquences** : workflow GitHub Actions, configuration Cloudflare, en-têtes de cache, README et page d'architecture ; avance une partie du J4 (hébergeur, intégration continue) ; cahier des charges v1.25 (sections 6, 6.3, 10, 11 et 13).
- **Statut** : intégrée au cahier des charges v1.25 ; modifiée par D-069 (données réelles du porteur admises en recette pendant l'essai)

## D-049 — Choix techniques de l'environnement de recette
- **Date** : 08/12/2026
- **Origine** : Claude Code
- **Contexte** : mise en place de la recette décidée par D-048 (branche feat/recette-ci).
- **Décision** :
  - Workflow unique `.github/workflows/recette.yml`, déclenché par une mise à jour de `main` et à la demande (`workflow_dispatch`) ; `concurrency` (groupe `recette`, `cancel-in-progress`) : une exécution plus récente annule celle en cours ; jeton GitHub en lecture seule (`permissions: contents: read`).
  - Job `controles` sans aucun secret ni variable du dépôt : Node 24 (LTS, comme le poste), `npm ci`, lint, build, tests unitaires, `npx supabase start -x studio,imgproxy,logflare,vector,edge-runtime` (services inutiles aux tests non démarrés), `npx supabase db reset`, variables locales tirées de `supabase status -o env` (clé publishable, à défaut anon), tests RLS, Chromium de Playwright, tests de parcours ; rapport Playwright joint en cas d'échec (7 jours).
  - Job `deploiement` (`needs: controles`) : CLI Supabase du projet (version figée par `package.json`) ; `supabase link --project-ref`, puis `supabase db push --remote --password … --yes` (la CLI v3 vise la base locale sans `--remote`) ; `npm run build` avec les variables du dépôt ; `npx wrangler deploy`. Chaque secret n'est donné qu'à l'étape qui l'utilise.
  - Contrôle du workflow par un test Vitest (`tests/ci/`, exécuté par `npm run test`) : échec si `--include-seed`, un `db reset` distant ou hors du job `controles`, un secret ou une variable dans le job `controles`, une valeur de clé, de jeton, d'adresse de projet ou d'identifiant de compte en clair, ou un déploiement qui n'attend pas les contrôles ; le test vérifie aussi qu'il détecte chacun de ces écarts.
  - Cloudflare : `wrangler.jsonc` (Worker `spv-recette` sans script, `assets.directory` = `./dist`, `not_found_handling` = `single-page-application`, observabilité désactivée, aucun `account_id` dans le fichier) ; `wrangler` en dépendance de développement (version figée par `package-lock.json`).
  - Cache (`public/_headers`, copié dans `dist/`) : `Cache-Control: no-cache` pour tous les fichiers par défaut (index.html, `sw.js`, `workbox-*.js`, `registerSW.js`, manifeste, icônes) ; fichiers de `assets/` (nom versionné par Vite) en `public, max-age=31536000, immutable`.
  - Application : lien de réinitialisation déjà construit sur `window.location.origin` (D-016) ; service worker inchangé (`autoUpdate`, precache des seuls fichiers de l'interface, aucun `runtimeCaching`) ; manifeste et icônes vérifiés après compilation.
  - Page `docs/architecture-recette.html` : fichier HTML unique sans ressource externe, données (briques, flux, secrets, étapes du déroulé) décrites en JavaScript dans la page, schéma SVG cliquable, panneau de détail, déroulé animé avec branche « échec des tests », tableau des secrets, thème clair ou sombre ; sur téléphone, le schéma défile horizontalement et le panneau passe sous le schéma. Aucune valeur réelle. À tenir à jour à chaque modification du workflow, de `wrangler.jsonc`, de `public/_headers` ou des secrets (règle du README).
- **Conséquences** : `.github/workflows/recette.yml`, `wrangler.jsonc`, `public/_headers`, `tests/ci/`, `vitest.config.ts`, `package.json`, `.gitignore`, README, `docs/architecture-recette.html`. Aucun impact métier.
- **Statut** : validée

## D-050 — Verrouillage du mode de calcul d'une nature
- **Date** : 08/12/2026
- **Origine** : projet Claude
- **Contexte** : depuis D-040 et D-041, « est une intervention » et le code de tarif décident du calcul d'une nature (intervention, astreinte, ou taux fixe et son coefficient). D-032 laissait « est une intervention » modifiable à tout moment, au motif qu'il n'avait aucun effet sur les montants ; ce n'est plus vrai. Les modifier sur une nature déjà utilisée changerait rétroactivement les montants de tous les utilisateurs.
- **Décision** :
  - Sur le modèle de D-022, « est une intervention » et le code de tarif d'une nature sont modifiables tant qu'aucune activité, de quelque utilisateur que ce soit, n'utilise cette nature ; ils sont ensuite verrouillés.
  - Pour changer le calcul d'une nature utilisée, l'administrateur crée une nouvelle nature et archive l'ancienne (D-018) ; les activités existantes et leurs montants restent inchangés.
  - Défense en profondeur : verrou dans l'interface (champs non modifiables, avec une explication) et contrôle dans la base, indépendant de la RLS, sans révéler aucune donnée d'activité (même principe que D-022 et D-029).
  - Le libellé, le code et l'ordre restent modifiables à tout moment (D-023).
- **Conséquences** : migration (extension du verrou de D-022 à `est_intervention` et `code_tarif`) et tests ; écran Natures (spécifications v1.4) ; remplace, dans D-032, la règle « modifiable à tout moment » ; cahier des charges v1.26 (sections 3.3 et 13).
- **Statut** : intégrée au cahier des charges v1.26

## D-051 — Arrondi des natures à taux fixe au centième d'heure
- **Date** : 08/12/2026
- **Origine** : projet Claude
- **Contexte** : D-046 laisse les natures à taux fixe (manœuvre, formation, administratif) en minutes exactes avec un arrondi unique, « à réexaminer ». Les interventions et les astreintes sont arrondies au centième d'heure, comme sur l'état des indemnités du SDIS (D-044, D-046).
- **Décision** :
  - Durée payée d'une nature à taux fixe = durée réelle convertie en centièmes d'heure, arrondie au plus proche (même règle que D-044 et D-046).
  - Montant = centièmes × tarif de base × coefficient du code de tarif, arrondi au centime le plus proche (demi vers le haut).
  - À revérifier sur le premier état des indemnités du SDIS qui comportera une ligne de taux fixe.
- **Conséquences** : moteur (taux fixe) et tests ; cahier des charges v1.26 (sections 3.5 et 13). Remplace, pour les natures à taux fixe, la durée en minutes et l'arrondi unique de D-040, D-043 et D-046.
- **Statut** : intégrée au cahier des charges v1.26

## D-052 — Réduction des publications : filtre de chemins et une fusion par instruction
- **Date** : 08/12/2026
- **Origine** : projet Claude
- **Contexte** : depuis D-048, chaque fusion dans `main` relance les contrôles et republie la recette, même pour une modification de documentation seule ; une instruction produit souvent plusieurs fusions (branche `docs/…`, branche `feat/…`, décision technique).
- **Décision** :
  - Le workflow « Recette » ne se déclenche pas quand une mise à jour de `main` ne touche que de la documentation : `docs/**`, `CLAUDE.md`, `README.md` et les autres fichiers `*.md`. Toute autre modification (code, tests, migrations, configuration, workflow) le déclenche. Le lancement manuel reste possible.
  - Une instruction du projet Claude se réalise dans une seule branche (`feat/…` ou `fix/…`, ou `docs/…` si elle ne touche que la documentation), qui regroupe documentation et code, et qui est fusionnée une seule fois dans `main` après les contrôles de D-025. La décision technique éventuelle de Claude Code est consignée dans cette même branche.
- **Conséquences** : `.github/workflows/recette.yml` (filtre de chemins) et son test de contrôle ; remplace, dans D-005 et D-025, la séparation obligatoire des branches `docs/…` et du code ; cahier des charges v1.26 (sections 12.2, 12.3 et 13) ; `CLAUDE.md` (section Git).
- **Statut** : intégrée au cahier des charges v1.26

## D-053 — Choix techniques de l'étape 3.8 (verrou du calcul, arrondi des taux fixes, filtre de chemins)
- **Date** : 08/12/2026
- **Origine** : Claude Code
- **Contexte** : étape 3.8, application de D-050, D-051 et D-052, retrait du code sans effet (D-047) et stabilisation de deux tests de parcours (branche `feat/j3-8-verrou-arrondi`).
- **Décision** :
  - Verrou de D-050 : fonction sœur `verrouiller_mode_calcul()` et trigger `activity_types_verrouiller_mode_calcul` (avant modification de `est_intervention` ou `code_tarif`), sur le modèle exact de D-022 : `security definer`, `search_path` vide, verrou de ligne `for update` sur la nature, exécution retirée à `public`, `anon` et `authenticated`. Seul un changement effectif est refusé (renvoyer la même valeur est accepté). Refus au code SQLSTATE dédié `SPV02` et au message fixe `mode_calcul_verrouille` (D-022 garde `SPV01`), reconnus ensemble par le client (`ErreurModeCalculVerrouille`). La fonction de D-022 reste inchangée.
  - Écran Natures : la case « Est une intervention » est grisée comme « Est une astreinte » dès que `nature_utilisee()` répond vrai (et pendant la vérification), avec l'explication de D-022, affichée une seule fois sous les deux cases. En cas de refus de la base (nature utilisée entre-temps), les cases se grisent après relecture. L'écran n'a pas encore de champ « code de tarif » (spécifications v1.4) : le verrou de ce champ est assuré par la base.
  - Taux fixe (D-051) : même calcul que les autres modes, `centiemesDHeure` puis `montantDesCentiemes` ; `DetailTarif.centiemes` est désormais renseigné pour le taux fixe. Retrait de `calculerMontant` (répartition « au plus fort reste », sans effet depuis D-044 et D-047), de ses types et de ses tests.
  - Filtre de D-052 : `paths-ignore` (`docs/**`, `**.md`) sur l'événement `push` ; `workflow_dispatch` conservé. Le test `tests/ci/workflow.test.ts` simule le filtre de GitHub sur le workflow réel (documentation seule : pas de déclenchement ; code, tests, migration, configuration, workflow : déclenchement) et échoue si le lancement manuel disparaît.
  - Tests de parcours instables, corrigés à la cause (aucune relance ajoutée) : « doublon exact » (échec reproduit : 1 sur 30 passages) cliquait sur « Enregistrer » pendant l'animation de fermeture du dialogue, quand le nom non exact désignait « Enregistrer quand même » du dialogue sortant : le test attend la fermeture du dialogue et utilise le nom exact. « Réinitialisation complète » : la lecture de Mailpit se faisait dans `expect.poll`, qui ne relance pas une fonction qui lève une erreur ; une réponse non JSON ou une connexion interrompue sous charge faisait donc échouer le test au lieu d'attendre (cause la plus probable : l'échec n'a pas pu être reproduit, 30 passages isolés et deux suites complètes réussis). La lecture traite désormais toute erreur comme « pas encore », vérifie le code de réponse, recherche l'adresse exacte du compte et exige un lien de type « recovery ».
- **Conséquences** : migration `20261208120000_verrou_mode_calcul.sql` ; `src/data/erreurs.ts`, `src/features/admin/messages.ts`, `NaturesScreen.tsx` ; `src/engine/` ; `.github/workflows/recette.yml`, `tests/ci/` ; tests RLS, unitaires et de parcours (`tests/e2e/aides.ts`, `activites.spec.ts`, `remuneration.spec.ts`) ; README et `docs/architecture-recette.html`. Aucun impact métier.
- **Statut** : validée

## D-054 — Code de tarif obligatoire pour une nature à taux fixe
- **Date** : 09/12/2026
- **Origine** : projet Claude
- **Contexte** : spécifications des écrans v1.4 (écran Natures). Depuis D-041, une nature qui n'est ni une astreinte ni une intervention est à taux fixe et porte un code de tarif (A, B, C ou D). L'écran Natures ne propose pas encore ce champ ; une nature à taux fixe créée par l'écran est en « taux manquant » (D-043, D-053).
- **Décision** :
  - Le code de tarif est obligatoire à l'enregistrement d'une nature à taux fixe (création, ou modification d'une nature encore modifiable au sens de D-050). Il n'est proposé que si ni « Est une astreinte » ni « Est une intervention » n'est cochée ; une astreinte ou une intervention est enregistrée sans code de tarif (D-041).
  - Contrôle dans l'interface seulement : une contrainte en base rendrait non modifiable une nature déjà utilisée sans code, puisque le verrou de D-050 refuse d'y ajouter un code.
  - Une nature à taux fixe déjà utilisée et sans code reste en « taux manquant » ; son libellé, son code et son ordre restent modifiables. Pour la corriger : nouvelle nature et archivage de l'ancienne (D-018, D-050).
  - Le cas « nature à taux fixe sans code de tarif » de la section 3.5 est conservé.
- **Conséquences** : specifications_ecrans.md v1.4 (6.3) ; cahier des charges v1.27 (3.3, 3.5) ; écran Natures.
- **Statut** : intégrée au cahier des charges v1.27

## D-055 — Validation renforcée des tarifs de base et des coefficients
- **Date** : 11/12/2026
- **Origine** : projet Claude
- **Contexte** : le porteur a envisagé de supprimer l'écran d'administration et de modifier le référentiel dans Supabase Studio. Écarté : sans interface, aucun garde-fou contre une erreur de saisie, qui fausserait les montants de tous les utilisateurs. L'administration est conservée, avec un garde-fou renforcé sur les opérations qui modifient les montants.
- **Décision** :
  - L'écran d'administration est conservé (grades, natures, casernes, grille de taux).
  - Ajouter, corriger ou supprimer un tarif de base ou un coefficient demande une validation renforcée : une boîte de confirmation récapitule le changement (élément, ancienne et nouvelle valeur, date d'effet, recalcul des montants si la date est passée) ; le bouton « Valider » n'est actif qu'après la saisie de « JE VALIDE » (sans distinction de casse, espaces de début et de fin ignorés).
  - Les grades, natures et casernes gardent la confirmation simple existante.
  - Pas de confirmation par e-mail (traitement côté serveur disproportionné pour un administrateur unique).
- **Conséquences** : specifications_ecrans.md v1.4 (6.4) ; cahier des charges v1.27 (3.6) ; écran Grille de taux (remplace l'écran provisoire « Écran en cours de refonte »).
- **Statut** : intégrée au cahier des charges v1.27

## D-056 — Un seul grade visible, changement et correction
- **Date** : 11/12/2026
- **Origine** : projet Claude
- **Contexte** : les agents changent rarement de grade ; l'historique affiché dans Paramètres (D-017) alourdit l'écran. Les montants étant calculés et jamais stockés, supprimer l'historique ferait recalculer tout le passé au nouveau grade.
- **Décision** :
  - L'agent ne voit qu'un grade : le grade actuel et sa date d'effet, et, s'il existe, le changement programmé (« Sergent à partir du 01/01/2027 »). L'historique (`user_grade_history`) est conservé en base et continue de servir au calcul ; il n'est plus affiché.
  - « Changer de grade » (promotion) : nouveau grade (grades actifs) et date d'effet (date du jour par défaut), postérieure à la date du dernier changement ; date passée : confirmation de D-021.
  - « Corriger » : réservé à une erreur de saisie ; modifie le dernier changement (grade et date d'effet), en cours ou programmé. À l'ouverture, avertissement : l'option ne sert qu'en cas d'erreur de saisie ; une promotion se fait par « Changer de grade ». Date passée : confirmation de D-021.
  - Le grade sera demandé à la création du compte ; modalités de création des comptes à spécifier au J5.
- **Conséquences** : remplace, dans D-017, l'affichage de l'historique des grades ; D-021 et D-028 inchangées ; specifications_ecrans.md v1.4 (5) ; cahier des charges v1.27 (3.7).
- **Statut** : intégrée au cahier des charges v1.27

## D-057 — Écran Profil et casernes
- **Date** : 11/12/2026
- **Origine** : projet Claude
- **Contexte** : redéfinition de l'écran Paramètres par le porteur. L'agent n'a pas besoin de connaître le détail du calcul ; afficher des taux par type d'activité alourdit l'application.
- **Décision** :
  - L'écran Paramètres devient « Profil » (`/profil` ; `/parametres` y renvoie).
  - Contenu : prénom, nom, caserne (modifiables, obligatoires à l'enregistrement), e-mail (lecture seule), grade (D-056), taux d'indemnisation = tarif de base horaire du grade actuel à la date du jour (« 10,00 €/h »), changement du mot de passe, exporter mes données (J4), se déconnecter, version de l'application.
  - Aucun coefficient ni aucun taux par type d'activité n'est affiché à l'agent (remplace la consultation des coefficients de D-041 et de la section 3.7). La ventilation des montants par nature (Accueil, Rémunération) est conservée. Les coefficients restent lisibles par tout utilisateur connecté (nécessaires au calcul dans le navigateur) : ils sont masqués, pas secrets.
  - Caserne : liste gérée par l'administrateur (nouvelle table `casernes`, onglet « Casernes » de l'administration), sur le modèle des grades : libellé obligatoire et unique sans distinction de casse, ordre, archivage, suppression seulement si jamais utilisée (D-018).
  - Minimisation des données (RGPD) : aucune autre donnée personnelle collectée (téléphone, adresse, date de naissance, matricule).
- **Conséquences** : migration (`casernes`, colonnes `profiles.nom`, `profiles.prenom`, `profiles.caserne_id`) ; specifications_ecrans.md v1.4 (1, 5, 6) ; cahier des charges v1.27 (3.6, 3.7, 7, 8).
- **Statut** : intégrée au cahier des charges v1.27

## D-058 — Choix techniques de l'étape 3.9 (Profil, casernes, Natures, Grille de taux)
- **Date** : 11/12/2026
- **Origine** : Claude Code
- **Contexte** : étape 3.9, application de D-054 à D-057 et des spécifications des écrans v1.4 (sections 5, 6.3, 6.4 et 6.5), branche `feat/j3-9-profil-administration`. Plan validé par le porteur.
- **Décision** :
  - Base (migration `20261211120000_profil_casernes.sql`) : table `casernes` (libellé unique sans distinction de casse, index `casernes_libelle_unique_ci` ; ordre ; `actif`) ; colonnes `profiles.prenom` et `profiles.nom` (100 caractères au plus, contraintes check nommées) et `profiles.caserne_id` (clé étrangère `profiles_caserne_id_fkey`, `on delete restrict`). La colonne `profiles.nom_affichage`, jamais utilisée, est supprimée (validé par le porteur avec le plan).
  - Protection du profil : le trigger de D-008 passe en liste autorisée. Hors administrateur, une modification du profil qui touche autre chose que `prenom`, `nom` ou `caserne_id` est refusée en entier (code `42501`), y compris pour une colonne ajoutée plus tard. L'administrateur peut modifier tout profil (validé avec le plan).
  - RLS de `casernes` : lecture pour tout utilisateur connecté (casernes archivées comprises, pour afficher celle d'un profil) ; ajout, modification et suppression par l'administrateur seul ; aucun droit pour `anon` (D-009). La suppression d'une caserne rattachée à un profil est refusée par la clé étrangère, traduite en « Cette caserne a déjà servi : archivez-la plutôt. ».
  - Cache : les casernes sont lues sous le préfixe du référentiel ; leurs écritures ne relisent que la liste des casernes (aucun effet sur les calculs). L'enregistrement de l'identité ne relit que le profil.
  - Profil : version de l'application lue dans `package.json` au build (`define` de Vite) et affichée telle quelle (« Version 0.0.0 » aujourd'hui) ; listes déroulantes natives pour la caserne et le grade (composant commun `ChampListe`, comme D-016) ; la caserne ou le grade archivé déjà choisi reste proposé, signalé « (Archivée) » ou « (Archivé) » ; prénom et nom comptés comme dans la base (un caractère accentué ou un emoji compte pour un).
  - Mon grade : « Changer de grade » exige une date postérieure au dernier changement, même programmé ; « Corriger » modifie le dernier changement et exige une date postérieure au changement précédent. Tous les changements programmés sont affichés (un seul en pratique). L'avertissement de « Corriger » est affiché en tête de son formulaire. La suppression d'une ligne de l'historique n'est plus proposée : `supprimerGradeHistorique` et son hook sont retirés.
  - Natures : champ « Code de tarif » (A, B, C, D) affiché seulement pour une nature à taux fixe ; cocher ou décocher une case le vide ; exigé seulement si le mode de calcul est modifiable (D-054). « Enregistrer » est désactivé pendant la vérification du verrou. Une seule explication pour les verrous de D-022 et D-050 (texte de la spécification 6.3). La liste affiche le mode de calcul ; une nature à taux fixe sans code est signalée « Taux fixe · code de tarif manquant ».
  - Grille de taux : onglet et élément ouvert conservés dans l'adresse (`?vue=tarifs` ou `?vue=coefficients`, `&grade=<id>` ou `&code=<code>` ; une valeur inconnue est ignorée), pour que le bouton « retour » ramène à la liste. Validation renforcée de D-055 dans un composant réutilisable (`src/components/ConfirmationRenforcee.tsx`), demandée pour toute écriture d'un tarif de base ou d'un coefficient. Saisie avec virgule ou point ; montant à 2 décimales, coefficient à 4 ; lecture en entiers (centimes, dix-millièmes), sans imprécision des nombres à virgule. L'écran provisoire et son message « Écran en cours de refonte. » sont retirés.
  - Tests : RLS du profil et des casernes (`tests/rls/profil-casernes.test.ts`). Les coefficients étant communs à tous, les tests de parcours qui en écrivent utilisent une année du XIXe siècle propre à leur projet Playwright (1850 sur ordinateur, 1851 sur smartphone), sans effet sur aucune activité, puis la nettoient.
- **Conséquences** : migration et seed ; `src/types/database.ts` ; `src/data/`, `src/hooks/`, `src/lib/`, `src/components/` ; `src/features/profil/` (remplace `src/features/parametres/`), `src/features/admin/` ; `vite.config.ts`, `vitest.config.ts` ; tests unitaires, RLS et de parcours ; README et CLAUDE.md. Points à valider dans le projet Claude (textes et comportements non spécifiés, sans effet sur le calcul) :
  1. Récapitulatif d'une nouvelle ligne de la grille : l'« ancienne valeur » est celle en vigueur à la date d'effet saisie, sinon « Aucun tarif » ou « Aucun coefficient ». Le recalcul cite la plus ancienne date d'effet passée (ancienne ou nouvelle), comme D-031.
  2. Suppression d'un tarif de base ou d'un coefficient : message de recalcul si la date d'effet est passée, puis « Les activités concernées reprendront la valeur précédente, ou passeront en « taux manquant ». ».
  3. Validation renforcée demandée même pour une date d'effet future, alors qu'aucun montant affiché ne change.
  4. Si le seul grade renseigné est programmé (date future), « Changer de grade » exige une date postérieure : seul « Corriger » peut avancer sa date.
  5. Caserne « jamais utilisée » : aucun profil ne la référence aujourd'hui ; une caserne quittée par tous ses agents redevient supprimable.
  6. Formulations non spécifiées, reprises de l'ancienne grille ou ajoutées : « Le montant doit être un nombre, par exemple 12,50. », « Le montant a au plus 2 décimales. », « Le montant est trop élevé. », « Le coefficient doit être un nombre, par exemple 1,5. », « Le coefficient a au plus 4 décimales. », « Le coefficient est trop élevé. », « Ce champ ne doit pas dépasser 100 caractères. ».
  7. En « Corriger », un grade archivé déjà choisi peut être conservé ; « Exporter mes données » n'est pas affiché avant le J4.
- **Statut** : validée par le porteur dans le projet Claude le 11/12/2026 (points 1 à 7 acceptés tels quels)

## D-059 — Durée des interventions sur l'Accueil
- **Date** : 11/12/2026
- **Origine** : projet Claude
- **Contexte** : l'Accueil affiche le nombre d'interventions du mois (D-034), sans le temps passé. Le porteur souhaite le voir, sans alourdir l'écran.
- **Décision** :
  - À côté du nombre d'interventions du mois, l'Accueil affiche leur durée réelle totale : « 5 · 4 h 30 ».
  - Durée réelle (début → fin saisis), jamais la durée payée (D-044).
  - Les interventions en « taux manquant » sont comptées, une durée ne dépendant pas des taux (même logique que D-035).
  - Comme toute activité qui n'est pas une astreinte, une intervention est rattachée à la période où elle commence (D-033).
- **Conséquences** : specifications_ecrans.md v1.5 (7) ; cahier des charges v1.28 (3.8) ; Accueil ; totaux du moteur si la durée des interventions n'y figure pas.
- **Statut** : intégrée au cahier des charges v1.28

## D-060 — Une seule nature d'intervention
- **Date** : 11/12/2026
- **Origine** : projet Claude
- **Contexte** : D-032 prévoyait une nature par type d'intervention (VSAV, FPT, VRID) et un filtre de regroupement « Interventions » dans la liste des activités. Le porteur ne distinguera pas les types d'engin : le référentiel ne compte qu'une nature « Intervention », et le filtre « Interventions » fait doublon avec le filtre de cette nature.
- **Décision** :
  - Une seule nature d'intervention ; aucune nature par type d'engin.
  - Le filtre de regroupement « Interventions » est supprimé de la liste des activités ; le filtre par nature (dont « Intervention ») reste. Une ancienne adresse `?nature=interventions` est traitée comme une valeur inconnue (filtre « Toutes »).
  - Le détail dépliable « une ligne par nature d'intervention » de l'Accueil est supprimé ; nombre et durée (D-059) tiennent sur une ligne.
  - L'indicateur « est une intervention » est conservé : il détermine le mode de calcul « intervention » (D-041), le comptage des interventions (D-034) et la catégorie de rémunération « Interventions ».
- **Conséquences** : remplace, dans D-032, la règle « une nature par type d'intervention » et le filtre « Interventions » ; specifications_ecrans.md v1.5 (2, 7) ; cahier des charges v1.28 (3.3, 8, 11 et toute autre mention de VSAV, FPT, VRID) ; liste des activités, Accueil ; seed.
- **Statut** : intégrée au cahier des charges v1.28

## D-061 — Choix techniques de l'étape 3.10 (durée des interventions, une seule nature d'intervention)
- **Date** : 11/12/2026
- **Origine** : Claude Code
- **Contexte** : étape 3.10, application de D-059 et D-060 et des spécifications des écrans v1.5 (sections 2 et 7), branche `feat/j3-10-interventions`. Plan validé par le porteur.
- **Décision** :
  1. Moteur : la durée réelle des interventions est ajoutée aux totaux d'une période (`totaliserPeriode`, champ `interventions.dureeMin`, en minutes), avec la fonction pure `dureeReelleIntervention` : durée réelle saisie (`dureeDeclareeMin`), jamais la durée payée ; statuts « ok » et « taux manquant ». Le statut « chevauchement d'astreintes », sans objet pour une intervention, est exclu par prudence. Le calcul des montants n'est pas modifié. Le détail des interventions par nature (`interventions.parNature`), qui ne servait qu'au dépliable retiré de l'Accueil, est supprimé.
  2. Accueil : quand le nombre d'interventions comprend des anomalies, toute la ligne est en rouge et seul le nombre est précisé : « 3 (dont 1 en anomalie) · 2 h 50 ». La durée comprend aussi ces interventions (D-059), d'où la mise en évidence commune.
  3. Seed : une seule nature d'intervention, code `INTER`, libellé « Intervention » (les natures VSAV, FPT et VRID sont retirées ; l'ordre des natures suivantes est décalé). Aucune migration : le schéma ne change pas, et la base de recette, sans seed (D-048), n'est pas concernée.
  4. Liste des activités : le filtre ne connaît plus que « Toutes » et les natures ; toute autre valeur de `?nature=`, dont `interventions`, est ignorée.
- **Statut** : validée ; point 2 modifié par D-067 (anomalies en ambre)

## D-062 — Droits explicites sur les tables
- **Date** : 25/12/2026
- **Origine** : projet Claude
- **Contexte** : J4, création de la base de production. Les migrations n'accordaient pas explicitement les droits du rôle `authenticated` (utilisateur connecté) et comptaient sur les droits par défaut de Supabase. La recette les a reçus, pas la production : l'application n'y aurait eu accès à aucune table.
- **Décision** :
  1. Une migration accorde explicitement à `authenticated` la lecture, l'ajout, la modification et la suppression sur les 8 tables. La RLS continue de filtrer les lignes et de réserver l'écriture du référentiel à l'administrateur.
  2. Le droit `TRUNCATE` (vider une table entière) est retiré à `authenticated` : la RLS ne le contrôle pas et l'application n'en a pas besoin. Le rôle `anon` n'a toujours aucun droit (D-009).
  3. Le Supabase local n'accorde plus de droits par défaut aux nouvelles tables (`auto_expose_new_tables = false`), pour que les tests détectent un oubli.
  4. Toute migration qui crée une table accorde explicitement ses droits, active la RLS et retire les droits de `anon`.
- **Conséquences** : nouvelle migration ; `supabase/config.toml` ; test des droits dans `tests/rls/` ; cahier des charges v1.29 (sections 6.3, 7, 12.3 et 13) ; CLAUDE.md ; README. Aucun impact sur les règles métier ni sur les écrans.
- **Statut** : intégrée au cahier des charges v1.29

## D-063 — Choix techniques de D-062 (droits remis à zéro avant d'être accordés)
- **Date** : 25/12/2026
- **Origine** : Claude Code
- **Contexte** : application de D-062, branche `fix/d062-droits-tables`. L'instruction prévoyait d'accorder les 4 droits et de retirer `TRUNCATE`, avec le même résultat sur la recette et sur la production. Or les anciens droits par défaut de Supabase comprennent aussi `REFERENCES`, `TRIGGER` et `MAINTAIN` : ne retirer que `TRUNCATE` les laisserait sur une base qui les a reçus. Constat en local : `auto_expose_new_tables = false` retire lecture et écriture des droits par défaut, mais laisse ces trois droits et `TRUNCATE`. Plan validé par le porteur.
- **Décision** :
  1. La migration retire d'abord tous les droits de `authenticated` sur les 8 tables (`revoke all`), puis accorde les 4 droits de D-062. Le résultat est identique quel que soit l'état de départ. `TRUNCATE` est retiré comme prévu ; `REFERENCES`, `TRIGGER` et `MAINTAIN`, inutiles à l'application et non contrôlés par la RLS, le sont aussi.
  2. Le test des droits (`tests/rls/droits-tables.test.ts`) vérifie en plus que `authenticated` n'a aucun autre droit que ces 4-là, et que `anon` n'en a aucun, même accordé sur une seule colonne.
- **Conséquences** : pour une future table, écrire `revoke all … from anon, authenticated`, puis `grant select, insert, update, delete … to authenticated`. Aucun impact sur les règles métier ni sur les écrans.
- **Statut** : validée

## D-064 — Autonomie de Claude Code
- **Date** : 25/12/2026
- **Origine** : projet Claude
- **Contexte** : Claude Code présentait un plan et attendait l'accord du porteur avant chaque tâche (cahier des charges, sections 12.1 et 12.3 ; CLAUDE.md). Le porteur ne souhaite plus cette étape.
- **Décision** :
  1. Une instruction transmise par le porteur vaut accord : Claude Code la réalise de bout en bout, fusion comprise (D-025), sans présenter de plan ni d'options pour accord.
  2. Il explique ses choix dans le compte rendu final et consigne les choix techniques notables dans le journal.
  3. Il s'arrête et interroge le porteur seulement si une règle métier manque ou est ambiguë, si l'instruction contredit les documents de référence, ou si un contrôle de D-025 échoue sans qu'il puisse le corriger dans le périmètre de l'instruction.
  4. En début de conversation, si le porteur a transmis une instruction, Claude Code lit docs/avancement.md puis la réalise. Sans instruction, il résume l'état du projet et attend.
- **Conséquences** : modifie D-007 (dernier point de la décision, pour Claude Code) ; cahier des charges v1.30 (sections 12.1, 12.3 et 13) ; CLAUDE.md. Aucun impact sur le code.
- **Statut** : intégrée au cahier des charges v1.30

## D-065 — Publication de la production par étiquette de version
- **Date** : 25/12/2026
- **Origine** : projet Claude
- **Contexte** : J4. D-048 prévoit une production séparée de la recette, sans dire quand elle est publiée. Claude Code fusionne seul dans `main` (D-025, D-064).
- **Décision** :
  1. La production n'est publiée que par une étiquette de version `vX.Y.Z` (ou `vX.Y.Z-beta.N`) posée par le porteur sur un commit de `main`, après vérification sur la recette. Une fusion dans `main` ne publie que la recette. Claude Code ne pose jamais d'étiquette de version.
  2. L'étiquette correspond à la version de `package.json`, affichée dans le Profil.
  3. Les contrôles de D-025 sont rejoués avant la publication ; les migrations sont appliquées par le workflow, jamais le seed.
  4. La production a son Worker (`spv-production`), sa base et ses propres secrets, aux noms distincts de ceux de la recette.
  5. Adresse provisoire en `workers.dev`, en attendant la décision sur le nom de domaine.
- **Conséquences** : complète D-048 ; `production.yml`, `wrangler.production.jsonc`, `tests/ci/` ; cahier des charges v1.31 (sections 6.3, 12.3 et 13) ; CLAUDE.md ; README.
- **Statut** : intégrée au cahier des charges v1.31

## D-066 — Choix techniques de la publication en production
- **Date** : 25/12/2026
- **Origine** : Claude Code
- **Contexte** : application de D-065 (branche `feat/j4-1-production`).
- **Décision** :
  1. Contrôles mutualisés : le job `controles` de la recette est déplacé sans changement dans `.github/workflows/controles.yml` (`workflow_call`), appelé par `recette.yml` et `production.yml`. Une version passe donc les mêmes contrôles en recette et en production, et chaque publication de la recette vérifie aussi ce fichier. Option écartée : recopier le job dans `production.yml`, au risque que les deux copies divergent.
  2. Gardes dans un script testé, `scripts/ci/gardes-production.ts`, exécuté par Node seul avant `npm ci` : `etiquette` (forme de D-065, version de `package.json`, commit présent dans `main`), `cible` (valeurs vides, recette, adresse et référence qui ne correspondent pas) et `recette`. Option écartée : des commandes shell dans le workflow, que les tests ne pourraient pas exécuter.
  3. La recette est reconnue par l'empreinte SHA-256 de sa référence, écrite dans ce script. Le workflow de production refuse ainsi la recette sans lire aucun de ses secrets ni variables. Le workflow de recette vérifie à chaque publication que l'empreinte est à jour ; si le projet de recette est recréé, il s'arrête et demande de la mettre à jour.
  4. Garde ajoutée : la publication est refusée si `PROD_VITE_SUPABASE_ANON_KEY` contient une clé secrète, qui serait sinon publiée dans l'interface.
  5. `concurrency` (groupe `production`, `cancel-in-progress: false`) : une publication en cours n'est jamais annulée. Si plusieurs étiquettes attendent, GitHub ne garde que la plus récente en attente.
  6. Les références de secrets et de variables sont contrôlées par liste autorisée, propre à chaque workflow (`tests/ci/verifier-workflow.ts`) : tout autre nom fait échouer les tests.
- **Conséquences** : `.github/workflows/controles.yml`, `.github/workflows/recette.yml`, `.github/workflows/production.yml`, `scripts/ci/`, `tests/ci/`, `tsconfig.tests.json`, `docs/architecture-recette.html`, README. Aucun impact métier.
- **Statut** : validée

## D-067 — Design provisoire avant la première mise en production
- **Date** : 25/12/2026
- **Origine** : projet Claude
- **Contexte** : D-014 reportait tout travail graphique après le J5. Le porteur veut une interface présentable avant la première publication en production et l'arrivée des testeurs.
- **Décision** :
  1. Un design provisoire, inspiré des maquettes Figma (Connexion A, Accueil A, Rémunération, Astreintes), est appliqué à tous les écrans. Il ne change ni les fonctions ni les règles de calcul.
  2. Le menu passe en bas de l'écran, avec cinq entrées. La déconnexion et l'accès à l'administration se font depuis Profil.
  3. Les anomalies sont présentées en ambre avec une icône ; le rouge d'erreur est réservé aux erreurs et aux suppressions. Remplace la présentation en rouge du point 2 de D-061 ; le texte « 3 (dont 1 en anomalie) · 2 h 50 » est validé.
  4. Les éléments des maquettes absents des spécifications ne sont pas développés.
  5. La première publication en production attend la validation du design par le porteur sur la recette.
  6. Le design complet reste un projet distinct après le J5.
- **Conséquences** : modifie D-014 et D-061 ; cahier des charges v1.32 (sections 8 et 13) ; spécifications des écrans v1.6 (1, 5, 7 et 10) ; CLAUDE.md. Aucun impact sur le moteur ni sur la base.
- **Statut** : intégrée au cahier des charges v1.32

## D-068 — Choix techniques du design provisoire
- **Date** : 25/12/2026
- **Origine** : Claude Code
- **Contexte** : application de D-067 (branche `feat/j4-2-design-provisoire`).
- **Décision** :
  1. Tout le thème est dans `src/index.css` (couleurs, arrondis, ombres, hauteur du menu, styles de titres et de montants). Les écrans n'utilisent que ces variables, jamais une couleur en dur. Le bloc du mode sombre, jamais activé, est supprimé.
  2. Les composants shadcn/ui existants sont adaptés sur place, et les éléments répétés sont écrits une seule fois : `Page` (fond, titre, largeur, place du menu, bouton flottant), `MenuPrincipal`, `navigation.tsx` (sélecteurs en pilule, périodes), `communs.tsx` et `restitutions.tsx`. Option écartée : habiller chaque écran séparément, au risque que les écrans divergent.
  3. Clavier du téléphone : `interactive-widget=resizes-visual` dans `index.html`. Le clavier recouvre le menu au lieu de le remonter au-dessus des champs.
  4. Reconnexion : la déconnexion ne se fait plus que depuis Profil, et l'application ramène après connexion à l'écran quitté ; toute reconnexion aurait donc mené à Profil. Après une déconnexion volontaire, la connexion suivante mène à l'Accueil, comme le prévoient les spécifications (section 1). Une session expirée ramène toujours à l'écran demandé (D-016).
  5. Astreintes : les trois cartes Déclarée, Déduite et Nette sont masquées aux lecteurs d'écran, qui lisent les trois durées en une seule phrase.
  6. Graphique : deux des trois couleurs demandées ont moins de 3:1 de contraste avec le blanc et se distinguent mal pour certains daltoniens. La séparation blanche entre les segments, la légende et le tableau portent la même information.
- **Conséquences** : `src/index.css`, `src/components/`, `src/features/`, `src/routes/gardes.tsx`, `src/hooks/useDeconnexion.ts`, `src/features/auth/`, `index.html`, `vite.config.ts`, `public/` (icônes), `tests/e2e/presentation.spec.ts`. Aucun impact métier.
- **Statut** : validée

## D-069 — Essai du porteur en recette avant la première publication en production
- **Date** : 26/12/2026
- **Origine** : projet Claude
- **Contexte** : J4. La production est prête (D-065) et le design provisoire est en recette (D-067). Le porteur veut éprouver l'application à l'usage avant de la publier.
- **Décision** :
  1. Le porteur utilise l'application en recette pendant un mois environ, du 26/12/2026 à fin janvier 2027, et recueille son propre avis d'utilisateur. La suite du J4 est suspendue pendant ce temps.
  2. Il transmet ses retours au projet Claude, qui les trie (anomalie, amélioration, nouvelle fonction), fait trancher les règles métier et prépare les instructions pour Claude Code.
  3. Les ajustements sont publiés en recette, puis éprouvés à leur tour. Plusieurs cycles d'essai, de retours et d'ajustements sont prévus.
  4. La première publication en production attend la fin de ces cycles, sur décision explicite du porteur. La validation du design (D-067, point 5) se fait au cours de l'essai.
  5. Une anomalie grave (montant ou durée faux, perte de données, connexion impossible) est corrigée sans attendre la fin de l'essai.
  6. Pendant l'essai, le porteur peut saisir en recette ses propres activités réelles. Aucune donnée réelle d'une autre personne n'y est saisie, note comprise.
- **Conséquences** : complète D-065 et D-067 ; modifie D-048 (données de la recette) ; cahier des charges v1.33 (sections 6.3, 10 et 13) ; CLAUDE.md. Aucun impact sur le code.
- **Statut** : intégrée au cahier des charges v1.33
