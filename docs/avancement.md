# Avancement du projet

> Point de reprise de toute nouvelle conversation (projet Claude ou Claude Code) : lire « État actuel », puis la fin du journal. « État actuel » est réécrit à chaque mise à jour ; le journal ne fait que s'allonger

## État actuel (mis à jour le 26/12/2026)
- **En cours** : J4, essai du porteur en recette depuis le 26/12/2026 (D-069), pour un mois environ ; la suite du J4 est suspendue pendant ce temps. Design provisoire : premier avis favorable du porteur le 26/12/2026, validation au cours de l'essai (D-069, point 4). Production prête, pas encore publiée par le workflow ; tous ses secrets et variables GitHub sont saisis depuis le 25/12/2026. Base de production : les 8 migrations (`…_init_schema.sql` à `20261225213428_droits_tables.sql`, D-062), sans seed ; inscription publique désactivée ; compte administrateur créé ; référentiel copié de la recette (7 grades et leurs tarifs, 5 coefficients, 2 natures, 1 caserne). Worker Cloudflare `spv-production` créé avec une page d'attente : https://spv-production.drapierthomas-ozanam.workers.dev ; Site URL et Redirect URLs de Supabase réglées sur cette adresse (porteur et projet Claude, 25/12/2026).
- **Dernière étape terminée** : J4 · étape 4.2, design provisoire de tous les écrans (25/12/2026, D-067, choix techniques D-068) : thème commun, menu en bas de l'écran, déconnexion et administration depuis Profil, anomalies en ambre, nouvelles icônes ; cahier des charges v1.32, spécifications des écrans v1.6. Recette en ligne : https://spv-recette.drapierthomas-ozanam.workers.dev.
- **Prochaine action** : (porteur) utiliser la recette pendant un mois, jusqu'à fin janvier 2027, puis transmettre ses retours au projet Claude ; (projet Claude) trier les retours et préparer les ajustements. Aucune étiquette de version avant la fin des cycles d'essai, sur décision explicite du porteur (D-069).
- **En attente** :
  - Exporter mes données (Profil) : J4.
  - Création des comptes avec le grade (J5, D-056).
  - D-051 à revérifier sur le premier état des indemnités du SDIS qui comportera une ligne de taux fixe.
  - Décision sur le critère « score PWA Lighthouse » (cahier des charges section 9) : la catégorie PWA a été retirée de Lighthouse.
  - Test de la PWA sur smartphone, sur la recette (D-048) : pendant l'essai (D-069).
  - Avant d'inviter des testeurs : sauvegardes automatiques, requête quotidienne contre la mise en pause, envoi des e-mails, écran d'invitation, page Confidentialité.
  - La recette n'a pas de sauvegarde automatique pendant l'essai.
  - La base de production, inutilisée, peut être mise en pause par Supabase : à relancer avant la première publication.
  - Nom de domaine de la production : à décider dans le projet Claude ; adresse provisoire en `workers.dev` d'ici là (D-065).
  - Docker Desktop (poste du porteur) ne démarrait plus : deux sockets périmés du 06/12 bloquaient le démarrage ; les dossiers `%LOCALAPPDATA%\Docker\run` et `%LOCALAPPDATA%\docker-secrets-engine` ont été renommés en `….ancien-20261208` (rien supprimé). Ils peuvent être effacés.
  - À revoir avant le J5 (D-033) : rattachement des montants d'une activité à cheval sur deux périodes et taux d'une activité qui traverse un changement de taux ou de grade ; chercher une règle du SDIS.
- **Branches ouvertes** : aucune (docs/d069-essai-recette fusionnée dans main le 26/12/2026).

## Journal

### 26/12/2026 — J4 · essai du porteur en recette avant la première publication en production (D-069)
- **Fait** : D-069 recopiée ; statut de D-048 complété ; cahier des charges v1.33 (6.3, 10, 13) ; `CLAUDE.md` (environnements, aucune publication en production avant la fin des cycles d'essai) ; données de la recette précisées aussi dans le README et `docs/architecture-recette.html`. « État actuel » réécrit : la première étiquette de version n'est plus la prochaine action, et la validation du design notée le même jour (entrée suivante) devient un premier avis, à confirmer au cours de l'essai. Documentation seule : aucun code modifié, aucune étiquette posée.
- **Branche** : docs/d069-essai-recette
- **Décisions liées** : D-048, D-052, D-064, D-065, D-067, D-069

### 26/12/2026 — J4 · design provisoire validé par le porteur (D-067)
- **Fait** : validation du design par le porteur sur la recette ; la première publication en production peut avoir lieu (D-067, point 5). Vérifié avant publication : version `1.0.0-beta.1` dans `package.json`, aucune étiquette existante, tous les secrets et variables attendus par `production.yml` présents dans GitHub (noms seulement). Documentation seule : aucun code modifié, aucune étiquette posée.
- **Branche** : docs/validation-design
- **Décisions liées** : D-065, D-067

### 25/12/2026 — J4 · étape 4.2 terminée : design provisoire de tous les écrans, D-067, D-068
- **Fait** : une seule branche pour toute l'instruction (D-052). Présentation seule : moteur, requêtes, base, calculs, textes métier et adresses inchangés. Thème dans `src/index.css` (couleurs, arrondis, ombres, police Plus Jakarta Sans embarquée à la place de Geist, chiffres de même largeur). Composants shadcn/ui adaptés ; composants communs `Page`, `MenuPrincipal`, `navigation.tsx`, `NativeSelect`, `Encadre`, `EtiquetteAnomalie`, `CarteActivite`. Menu fixe en bas à cinq entrées, en-tête supprimé, « Se déconnecter » et carte « Administration » dans Profil, bouton flottant « Nouvelle activité ». Tous les écrans habillés : connexion et mots de passe, Accueil (rémunération en grand, puis astreinte nette et interventions), Activités, saisie, Astreintes (cartes Déclarée, Déduite, Nette), Rémunération (graphique à segments arrondis et séparés), Profil, Administration. Anomalies en ambre avec icône ; rouge réservé aux erreurs et aux suppressions. Après une déconnexion volontaire, la connexion suivante mène à l'Accueil (D-068, point 4). PWA : `public/logo.svg` sur fond brique, icônes régénérées, `theme_color` et `background_color` #fbf7f4. Tests adaptés : menu, déconnexion et accès à l'administration, et deux lignes de `tests/e2e/accueil.spec.ts` (classe `.text-destructive` remplacée par `.text-anomalie`, accord du porteur). Tests ajoutés : `tests/e2e/presentation.spec.ts` (menu et entrée active, carte Administration, déconnexion, cartes des astreintes, chaque écran à 360 px sans défilement horizontal ni contenu sous le menu). Contrôle visuel de chaque écran à 360, 390 et 1280 px avec de longs montants, une anomalie et un mois vide ; contrastes (4,5:1), tailles de texte et zones tactiles (44 px) mesurés dans le navigateur, sans écart. Documentation : D-067 recopiée, D-068 (choix techniques, origine Claude Code), statuts de D-014 et D-061, cahier des charges v1.32 (8, 13), spécifications des écrans v1.6 (1, 5, 7, 10), `CLAUDE.md`. Contrôles : `npm run lint` (2 avertissements préexistants de shadcn/ui), `npm run build`, `npm run test` (605), `npm run test:rls` (117), `npm run test:e2e` (124) : sans erreur. Non vérifié sur un vrai téléphone (clavier, zone de sécurité) : à faire par le porteur sur la recette. Aucune étiquette posée, rien n'a été publié en production.
- **Branche** : feat/j4-2-design-provisoire
- **Décisions liées** : D-014, D-016, D-025, D-052, D-061, D-064, D-067, D-068

### 25/12/2026 — J4 · étape 4.1 terminée : production publiée par étiquette de version, D-065, D-066
- **Fait** : une seule branche pour toute l'instruction (D-052). Repris du porteur : base de production avec les 8 migrations et sans seed, inscription publique désactivée, compte administrateur créé, référentiel copié de la recette, Worker `spv-production` avec une page d'attente, adresses réglées dans Supabase. Workflow `production.yml` : étiquette `v*` poussée seulement ; job `etiquette` (commit dans `main`, version de `package.json`), contrôles de D-025, puis vérification de la cible, migrations sans seed, build et publication ; jamais annulé par une autre exécution. Contrôles déplacés sans changement dans `controles.yml`, appelé par la recette et la production. Gardes dans `scripts/ci/gardes-production.ts` : valeurs vides, recette prise pour cible, adresse et référence différentes, clé secrète à la place de la clé publique ; la recette est reconnue par l'empreinte SHA-256 de sa référence, que `recette.yml` vérifie à chaque publication. `wrangler.production.jsonc` (`spv-production`, `workers_dev` actif, `preview_urls` inactif). Version `1.0.0-beta.1` dans `package.json` et `package-lock.json`. Tests : `tests/ci/production.test.ts` (nouveau) et `tests/ci/workflow.test.ts` ; chaque garde-fou est aussi vérifié sur un workflow volontairement fautif. Vérifié en lecture seule : les 8 migrations enregistrées en production portent les mêmes numéros que le dépôt ; les deux variables publiques de production sont cohérentes avec leur projet et différentes de celles de la recette. `wrangler deploy --dry-run` accepte la configuration. Filtre de D-052 confirmé : la fusion de D-064 (483c2bc, documentation seule) n'a lancé aucune exécution de la recette. Documentation : D-065 recopiée, D-066 (choix techniques, origine Claude Code), cahier des charges v1.31 (6.3, 12.3, 13), `CLAUDE.md`, README (secrets, publication, retour à une version précédente), `docs/architecture-recette.html`. Contrôles : `npm run lint` (2 avertissements préexistants de shadcn/ui), `npm run build`, `npm run test` (605), `npx supabase db reset` puis `npm run test:rls` (117), `npm run test:e2e` (114) : sans erreur. Aucune étiquette posée, rien n'a été publié en production.
- **Branche** : feat/j4-1-production
- **Décisions liées** : D-025, D-048, D-052, D-062, D-064, D-065, D-066

### 25/12/2026 — Méthode : autonomie de Claude Code (D-064)
- **Fait** : D-064 consignée, statut de D-007 complété ; cahier des charges v1.30 (12.1, 12.3, 13) ; `CLAUDE.md` mis en accord (lecture de l'avancement, accompagnement, méthode de travail, cas d'arrêt). « État actuel » : la migration de D-062 est appliquée en production (information du porteur). Documentation seule : aucun code modifié.
- **Branche** : docs/d064-autonomie
- **Décisions liées** : D-007, D-025, D-052, D-062, D-064

### 25/12/2026 — J4 · droits explicites sur les tables : D-062, D-063
- **Fait** : une seule branche pour toute l'instruction (D-052). Constat : aucune migration n'accordait les droits du rôle `authenticated` ; la recette les avait reçus par défaut, pas la base de production, où l'application aurait reçu « permission denied » (42501). Base : migration `20261225213428_droits_tables.sql` sur les 8 tables (`revoke all` à `anon` et `authenticated`, puis `grant select, insert, update, delete` à `authenticated`) ; aucune policy, aucune donnée, aucun droit ajouté à `service_role`, aucune migration existante modifiée. Réglage local : `auto_expose_new_tables = false` (`supabase/config.toml`), Supabase local redémarré. Test `tests/rls/droits-tables.test.ts` (6 tests) : droits lus dans le catalogue pour toutes les tables du schéma `public`, futures comprises. Preuve : avec ce réglage et sans la migration, `npm run test:rls` échoue (6 fichiers sur 6, « permission denied ») ; avec elle, il réussit, sans modification des tests existants. Migration essayée à partir de quatre états de départ (tous les droits, aucun, `TRUNCATE` et autres droits résiduels seuls, droits aussi donnés à `anon`) : droits obtenus identiques. Documentation : D-062 recopiée, D-063 (choix techniques, origine Claude Code), cahier des charges v1.29 (6.3, 7, 12.3, 13), `CLAUDE.md`, README. Contrôles : `npm run lint` (2 avertissements préexistants de shadcn/ui), `npm run build`, `npm run test` (529), `npx supabase db reset` puis `npm run test:rls` (117), `npm run test:e2e` (114) : sans erreur ; `src/types/database.ts` régénéré, sans différence. Rien n'a été appliqué à la production.
- **Branche** : fix/d062-droits-tables
- **Décisions liées** : D-008, D-009, D-048, D-052, D-062, D-063

### 11/12/2026 — J3 · étape 3.10 terminée : D-059, D-060, validation de D-058, coefficient ASTREINTE confirmé
- **Fait** : une seule branche pour toute l'instruction (D-052). Documentation : D-058 validée (points 1 à 7 acceptés tels quels) ; statut de D-032 complété (« modifiée par D-060 ») ; D-059 (durée réelle des interventions sur l'Accueil) et D-060 (une seule nature d'intervention) consignées ; D-061 (choix techniques, origine Claude Code, point 2 à valider) ; cahier des charges v1.28 (3.3 : une seule nature d'intervention, mention des natures par type d'engin retirée ; 3.6 : ASTREINTE = 0,09 confirmé par le porteur ; 3.8 : durée des interventions sur l'Accueil ; 8 et 11 : D-060 ; 13) ; spécifications des écrans v1.5 (2 : filtre « Toutes » puis chaque nature, valeur inconnue ignorée ; 7 : « 5 · 4 h 30 », pas de détail dépliable, « 0 · 0 h 00 » ; 10) ; README (seed). Moteur (`src/engine/regroupement.ts`) : `interventions.dureeMin` dans les totaux d'une période et fonction pure `dureeReelleIntervention` (durée réelle saisie, jamais la durée payée ; « ok » et « taux manquant » ; rattachement à la période de début) ; `interventions.parNature` supprimé ; montants inchangés. Accueil : ligne « Interventions » non dépliable, nombre et durée (`NombreEtDureeInterventions`, `src/components/restitutions.tsx`), anomalies en rouge avec « dont N en anomalie ». Liste des activités : filtre « Interventions » et `FILTRE_INTERVENTIONS` retirés ; `?nature=interventions` est une valeur inconnue (« Toutes ») ; étiquette « Intervention » et nombre d'interventions des totaux conservés. Seed : une seule nature fictive « Intervention » (code `INTER`) à la place de VSAV, FPT et VRID ; aucune migration. Tests : unitaires (durée totale, 45 min réelles = 0 h 45 et non 1 h payée, « taux manquant » compté, chevauchement d'astreintes sans objet, intervention à cheval sur deux mois rattachée au mois de début, mois vide = 0, astreintes et autres activités ignorées ; natures de test ramenées à une seule nature d'intervention) ; parcours sur ordinateur et Pixel 7 (« Interventions3 · 4 h 30 » sans bouton dépliable, « 2 · 1 h 50 » pour 0 h 45 et 1 h 05, intervention en « taux manquant » comptée dans le nombre et la durée « 2 (dont 1 en anomalie) · 1 h 50 », « 0 · 0 h 00 » pour un mois vide, plus d'option « Interventions » dans le filtre, `/activites?nature=interventions` affiche « Toutes » ; tests utilisant VSAV ou FPT adaptés). Contrôles : `npm run lint` (2 avertissements préexistants de shadcn/ui), `npm run build`, `npm run test` (529), `npx supabase db reset` puis `npm run test:rls` (111), `npm run test:e2e` (114) : sans erreur. Dans l'environnement de cette session, les parcours ont été lancés avec le Chromium préinstallé (configuration temporaire hors dépôt, `playwright.config.ts` inchangé) : la version de navigateur attendue par Playwright n'y était pas installée.
- **Branche** : feat/j3-10-interventions
- **Décisions liées** : D-032, D-033, D-034, D-035, D-040, D-044, D-046, D-058, D-059, D-060, D-061

### 11/12/2026 — J3 · étape 3.9 terminée : décisions D-054 à D-057, spécifications des écrans v1.4, Profil, Casernes, Natures, Grille de taux
- **Fait** : une seule branche pour toute l'instruction (D-052). Documentation : D-054 à D-057 recopiées ; statuts de D-017 et D-041 complétés ; cahier des charges v1.27 (3.3, 3.5, 3.6, 3.7 renommée « Profil utilisateur », 7 : 8 tables, figure et RLS, 8, 13) ; spécifications des écrans v1.4 (menu « Profil », Accueil, 5 Profil, 6.1, 6.3 Natures, 6.4 Grille de taux, 6.5 Casernes) ; D-058 (choix techniques, origine Claude Code, points à valider) ; `CLAUDE.md` (casernes dans le référentiel, validation « JE VALIDE », profil protégé en base, aucun coefficient affiché à l'agent) ; README. Base : migration `20261211120000_profil_casernes.sql` (table `casernes` et sa RLS, `profiles.prenom`, `profiles.nom`, `profiles.caserne_id`, suppression de `nom_affichage`, protection du profil en liste autorisée) ; seed (trois casernes fictives, identités fictives des comptes de test) ; types régénérés. Profil (`/profil`, menu « Profil », `/parametres` y renvoie) : identité et caserne, « Complétez votre profil. », grade actuel et changement programmé, « Changer de grade » et « Corriger » avec son avertissement, taux d'indemnisation sans coefficient, mot de passe, déconnexion, version lue dans `package.json` au build ; historique des grades et « Taux de mon grade » retirés ; « Exporter mes données » non affiché (J4). Administration : onglet Casernes ; Natures (code de tarif obligatoire pour une nature à taux fixe, mode de calcul dans la liste, explication unique des verrous) ; Grille de taux (onglets « Tarifs de base » et « Coefficients », historiques, validation renforcée dans le composant réutilisable `ConfirmationRenforcee`) à la place de l'écran provisoire. Règles en fonctions pures testées : saisie « JE VALIDE », date d'un changement ou d'une correction de grade, dernier changement, lecture d'un montant (2 décimales) et d'un coefficient (4 décimales), affichage d'un coefficient sans zéros inutiles, récapitulatif de la validation renforcée. Tests : unitaires ; RLS (`tests/rls/profil-casernes.test.ts` : prénom, nom et caserne modifiables, refus de modifier son rôle, son statut actif ou le profil d'un autre, casernes en lecture pour les connectés et en écriture pour l'administrateur, aucun accès anonyme, suppression d'une caserne rattachée refusée, doublon sans distinction de casse) ; parcours sur ordinateur et Pixel 7 (compléter son profil, changer de grade à une date passée avec confirmation puis nouveau taux, corriger avec l'avertissement, aucun coefficient dans le profil, nouvelle ligne de tarif avec « Valider » inactif avant « JE VALIDE », correction et suppression d'un coefficient, nature à taux fixe refusée sans code de tarif, création, archivage et suppression refusée d'une caserne, `/parametres` renvoie vers `/profil`). GitHub Actions vérifié : aucune fusion de documentation seule depuis l'arrivée du filtre `paths-ignore` (ed8cd62), son effet reste à observer. Contrôles : `npm run lint` (2 avertissements préexistants de shadcn/ui), `npm run build`, `npm run test` (523), `npx supabase db reset` puis `npm run test:rls` (111), `npm run test:e2e` (110) : sans erreur.
- **Branche** : feat/j3-9-profil-administration
- **Décisions liées** : D-008, D-009, D-017, D-018, D-019, D-020, D-021, D-022, D-041, D-050, D-052, D-054, D-055, D-056, D-057, D-058

### 08/12/2026 — J3 · étape 3.8 terminée : verrou du mode de calcul, arrondi des taux fixes, filtre de chemins ; validations D-043 et D-047 ; décisions D-050 à D-053 ; CLAUDE.md
- **Fait** : une seule branche pour toute l'instruction (D-052). Documentation : D-047 validée (code « au plus fort reste » retiré), D-043 validée ; D-050 (verrou de « est une intervention » et du code de tarif), D-051 (natures à taux fixe au centième d'heure), D-052 (filtre de chemins, une fusion par instruction) consignées ; statuts de D-005, D-025, D-032 et D-046 complétés ; D-053 (choix techniques, origine Claude Code) ; cahier des charges v1.26 (sections 3.3, 3.5, 12.2, 12.3, 13 ; 6.3 et 9 mises en cohérence) ; `CLAUDE.md` (référentiel `grade_base_rates` et `tarif_coefficients`, résumé du calcul, verrous, environnements et chaîne de recette, section Git selon D-052). Base : migration `20261208120000_verrou_mode_calcul.sql` (trigger `activity_types_verrouiller_mode_calcul`, fonction `verrouiller_mode_calcul()` en `security definer`, refus `SPV02` / `mode_calcul_verrouille`). Client : `ErreurModeCalculVerrouille` ; écran Natures : case « Est une intervention » grisée avec l'explication dès que la nature a servi. Moteur : taux fixe en centièmes d'heure (`centiemesDHeure`, `montantDesCentiemes`), `DetailTarif.centiemes` renseigné ; `calculerMontant` et ses tests retirés. Workflow « Recette » : `paths-ignore` (`docs/**`, `**.md`), lancement manuel conservé ; `tests/ci/` simule le filtre (documentation seule : pas de déclenchement ; code, tests, migration, configuration, workflow : déclenchement). README et `docs/architecture-recette.html` mis à jour. Tests : unitaires (2 h 10 = 2,17 h, 25 min = 0,42 h, montants au centime ; traduction de `SPV02`), RLS (refus sur une nature utilisée par un autre utilisateur seulement, acceptation sinon, libellé, code et ordre toujours modifiables, aucune donnée révélée, droits de la fonction), parcours (case verrouillée après usage). Tests de parcours instables corrigés à la cause, sans relance ajoutée : « doublon exact » (attente de la fermeture du dialogue, nom exact du bouton) et « réinitialisation complète » (lecture de Mailpit tolérante aux erreurs passagères), voir D-053 ; « doublon exact » passé 50 fois sur 50 après correctif. Contrôles : `npm run lint` (2 avertissements préexistants de shadcn/ui), `npm run build`, `npm run test` (464), `npx supabase db reset` puis `npm run test:rls` (98), `npm run test:e2e` trois fois d'affilée sans nouvel essai (3 × 102) : sans erreur.
- **Branche** : feat/j3-8-verrou-arrondi
- **Décisions liées** : D-005, D-022, D-025, D-032, D-040, D-041, D-043, D-044, D-046, D-047, D-048, D-050, D-051, D-052, D-053

### 08/12/2026 — Validation de D-043 et D-047
- **Fait** : D-047 consignée et validée ; D-043 validée (répartition entre codes sans objet ; effacement du code de tarif validé) ; correction 6,11 € → 6,12 € abandonnée (aucune modification).
- **Branche** : docs/d047-validation
- **Décisions liées** : D-041, D-043, D-044, D-047

### 08/12/2026 — Premier déploiement de la recette ; décision D-049
- **Fait** : la fusion de feat/recette-ci a lancé le workflow « Recette » (exécution 48026947159), réussi du premier coup : job `controles` en 3 min 24 s (443 tests unitaires, 93 tests RLS, 102 tests de parcours, aucun nouvel essai), job `deploiement` en 41 s (lien avec le projet de recette, 5 migrations appliquées de `…_init_schema.sql` à `…_tarifs_reglement.sql`, 18 fichiers publiés sur le Worker `spv-recette`). Adresse de l'application : https://spv-recette.drapierthomas-ozanam.workers.dev. Vérifié en ligne : écran de connexion affiché, service worker actif, manifeste et 4 icônes, aucune erreur dans la console ; `Cache-Control: no-cache` sur `/`, `/activites` (renvoi vers index.html), `sw.js`, `registerSW.js` et le manifeste ; `public, max-age=31536000, immutable` sur `assets/`. Base de recette vide (aucun seed) : le référentiel et les comptes restent à créer par le porteur. D-049 (choix techniques de la recette, origine Claude Code) consignée.
- **Branche** : docs/d049-recette
- **Décisions liées** : D-048, D-049

### 08/12/2026 — Mise en place de l'environnement de recette (D-048)
- **Fait** : `.github/workflows/recette.yml` : déclenché par une mise à jour de `main` ou à la main, une exécution à la fois ; job `controles` sans secret (lint, build, tests unitaires, Supabase local du job avec seed, tests RLS et de parcours), job `deploiement` seulement s'il réussit (`supabase link`, `supabase db push --remote` sans seed, build avec les variables de recette, `wrangler deploy`). `wrangler.jsonc` (Worker `spv-recette` sans script, fichiers de `dist/`, mode application d'une seule page) ; `wrangler` en dépendance de développement ; `public/_headers` (no-cache par défaut, `assets/` gardés un an) ; `.wrangler/` ignoré. Contrôle du workflow : `tests/ci/workflow.test.ts` et `tests/ci/verifier-workflow.ts` (seed, `db reset` distant, secret dans `controles`, valeur en clair, dépendance des jobs), inclus dans `npm run test` (`vitest.config.ts`). Vérifié sans modification : lien de réinitialisation sur `window.location.origin` (D-016), service worker `autoUpdate` sans mise en cache des appels Supabase, manifeste et icônes (dont apple-touch-icon) après compilation, `wrangler deploy --dry-run`. README : section « Environnement de recette » (environnements, chaîne, secrets et variables par leur nom, réglages du porteur dans Supabase, installation sur Android et iPhone, mise en pause, règle de mise à jour de la page d'architecture). `docs/architecture-recette.html` : schéma cliquable (briques, 13 flux), tableau des secrets, déroulé d'une mise à jour avec la branche « échec des tests » ; rendu vérifié sur ordinateur (1400 px) et téléphone simulé (375 px), thèmes clair et sombre. Contrôles locaux : `npm run lint` (2 avertissements préexistants de shadcn/ui), `npm run build`, `npm run test` (443), `npm run test:rls` (93), `npm run test:e2e` (102) sans erreur ; deux passages précédents de la suite de parcours avaient chacun un échec isolé (voir « En attente »).
- **Branche** : feat/recette-ci
- **Décisions liées** : D-008, D-016, D-025, D-048, D-049

### 08/12/2026 — Décision : environnement de recette et déploiement continu
- **Fait** : D-048 consignée : trois environnements (local avec seed et comptes fictifs ; recette sur le projet Supabase `svp-recette-project`, sans seed ; production créée au J4) ; interface hébergée sur Cloudflare (Workers avec fichiers statiques, mode application d'une seule page) ; à chaque mise à jour de `main`, GitHub Actions exécute les contrôles de D-025, puis seulement s'ils réussissent applique les migrations à la recette (`supabase db push`, jamais le seed) et publie l'interface sur Cloudflare ; intégration Git de Cloudflare non utilisée ; secrets et variables au niveau du dépôt, clé `service_role` jamais utilisée ; inscription publique désactivée en recette ; `index.html` et service worker sans cache durable ; page `docs/architecture-recette.html` prévue. Cahier des charges v1.25 (sections 6, 6.2, 6.3, 10, 11 et 13 ; point ouvert « test sur smartphone » tranché). Le numéro D-047 reste réservé à la décision technique de l'étape 3.7 (non consignée). `CLAUDE.md` inchangé. Documentation uniquement, aucun code modifié.
- **Branche** : docs/d048-recette
- **Décisions liées** : D-025, D-048

### 06/12/2026 — J3 · étape 3.7 terminée : calcul aligné sur l'état des indemnités du SDIS
- **Fait** : `src/engine/tranches.ts` : `plagePayeeIntervention` (fin payée = début + durée payée, sur les instants) ; `minutesIntervention` découpe la plage payée aux limites 7 h / 22 h (minutes payées par code), les minutes réelles restent celles de la plage réelle ; le temps ajouté n'est plus affecté au code de début. `src/engine/remuneration.ts` : `centiemesDHeure` (⌊(min × 100 + 30) / 60⌋, aucun cas d'égalité possible) et `montantDesCentiemes` (⌊(c × centimes/h × dix-millièmes + 500 000) / 1 000 000⌋, en BigInt) ; `calculerMontant` (arrondi unique) ne sert plus qu'au taux fixe. `src/engine/astreintes.ts` : `centiemesAstreinte` (déclarée, chaque morceau continu déduit arrondi, nette ≥ 0). `src/engine/index.ts` : B contient la plage payée des interventions (même en « taux manquant ») ; montant d'une intervention = somme des codes arrondis ; montant d'une astreinte sur la nette en centièmes. `src/engine/types.ts` : `ResultatActivite.finPayee` et `centiemesAstreinte`, `DetailTarif.centiemes`. Tests : cas de référence SDIS (8 interventions, 8 cas d'astreinte), cas limites de 3.4 et tests des nouvelles fonctions dans `reglement.test.ts`, `astreintes.test.ts`, `remuneration.test.ts`, `tranches.test.ts` ; exemple de référence ramené à 3 h 00 (`index.test.ts`, `regroupement.test.ts`, parcours e2e a d'`activites.spec.ts` : déduite 1 h 00, 2,70 €, total 12,70 €). `npm run test` (431), `npm run test:rls` (93), `npm run test:e2e` (102), `npm run lint` (2 avertissements préexistants de shadcn/ui) et `npm run build` sans erreur. README inchangé (la règle n'y figure pas).
- **Écarts visibles** : les écrans affichent toujours les durées en minutes exactes ; le montant d'une astreinte est calculé sur la nette en centièmes (ex. 827 min affichées « 13 h 47 », payées 13,78 h = 826,8 min). Une intervention de 45 min sur une astreinte affiche « déduite 1 h 00 ». Aucun écran n'affiche encore le détail par code.
- **Écart avec la consigne** : astreinte « vendredi 02/10 18:30 → samedi 03/10 06:30 » : la consigne attendait 6,11 €, la règle de D-046 donne 6,12 € (7,75 h × 8,77 € × 0,09 = 6,117 €). Le porteur a retenu 6,12 € (06/12/2026), conformément à D-046 : la valeur de la consigne est à corriger dans le projet Claude.
- **Branche** : feat/j3-7-calcul-sdis
- **Décisions liées** : D-011, D-012, D-033, D-040, D-043, D-044, D-045, D-046 ; D-047 proposée (non consignée)

### 06/12/2026 — Décisions : calcul aligné sur l'état des indemnités du SDIS
- **Fait** : D-044 (fin payée = début + durée payée, découpage de la plage payée aux limites 7 h / 22 h, temps ajouté au tarif de la tranche où il tombe, arrondi des interventions au centième d'heure puis au centime par code, pas de règle de réengagement), D-045 (déduction des interventions sur l'astreinte par leur plage payée ; exemple de référence ramené à 3,00 h) et D-046 (durées déclarée, déduite et nette d'astreinte en centièmes d'heure, montant sur la durée nette arrondie) consignées ; statuts de D-040 et D-043 complétés (« modifiée par D-044, D-045 et D-046 ») ; cahier des charges v1.24 (sections 3.4, 3.5, 9 et 13). `CLAUDE.md` inchangé (aucune règle sur l'arrondi, le temps ajouté ou la déduction par la durée réelle). Documentation uniquement, aucun code modifié.
- **Branche** : docs/d044-d046-calcul-sdis
- **Décisions liées** : D-040, D-043, D-044, D-045, D-046

### 01/12/2026 — J3 · étape 3.6 terminée : référentiel et moteur de calcul selon le règlement intérieur
- **Fait** : migration `supabase/migrations/20261201120000_tarifs_reglement.sql` : tables `grade_base_rates` (tarif de base par grade) et `tarif_coefficients` (coefficient par code A, B, C, D, ASTREINTE), à date d'effet, contraintes nommées, RLS (lecture pour les connectés, écriture par l'administrateur, aucun droit pour anon) ; colonne `activity_types.code_tarif` (A, B, C ou D ; nul pour une astreinte ou une intervention) ; suppression de `reference_rates`. Types régénérés. Seed : tarifs de base fictifs (Sapeur 10,00 puis 12,00 €/h au 01/07/2026, Caporal 11,00 puis 13,00, Sergent 12,00 puis 14,00), coefficients du règlement (A 1, B 2, C 1,5, D 0,75, ASTREINTE 0,09), code D pour Manœuvre, Formation et Administratif, « Réunion » sans code (« taux manquant »), nature « Garde » retirée (D-042) ; jeu de démonstration avec interventions de nuit, du dimanche, des jours fériés fixes et de moins d'une heure. Moteur (`src/engine/`) : jours fériés (`feries.ts`, Pâques par l'algorithme grégorien), découpage des interventions aux limites 7 h / 22 h de Paris et durée payée (`tranches.ts`), montant en entiers (centimes, dix-millièmes, BigInt), somme exacte puis arrondi unique (`remuneration.ts`), résolution du tarif de base et des coefficients à la date de début (`taux.ts`), résultat par activité avec mode de calcul, durée payée, tarif de base et détail par code de tarif ; totaux par code de tarif dans `totaliser` et les restitutions. Couche de données : conversions, lectures et écritures des tarifs de base et des coefficients, hooks, erreurs typées (doublons, valeur négative, code de tarif invalide ou interdit), invalidations sous le préfixe `referentiel` (D-029). Provisoire : `/admin/taux` et la section « Taux de mon grade » affichent « Écran en cours de refonte. ». README mis à jour. Tests : `npm run test` (398, dont les scénarios du règlement dans `src/engine/reglement.test.ts`), `npm run test:rls` (93), `npm run test:e2e` (102 ; montants recalculés, interventions de jour placées un jour ordinaire du mois), `npm run lint` et `npm run build` sans erreur.
- **Branche** : feat/j3-6-moteur-ri
- **Décisions liées** : D-009, D-011, D-019, D-021, D-029, D-033, D-034, D-035, D-040, D-041, D-042, D-043 (choix techniques de l'étape, consignée par la branche docs/d043-moteur-ri)

### 01/12/2026 — Décisions : rémunération selon le règlement intérieur
- **Fait** : D-040 (règles de calcul du règlement intérieur du SDIS, édition février 2014 : tarifs A, B, C des interventions, découpage par tranche, première heure due puis quart d'heure commencé, astreinte au taux d'astreinte, natures à taux fixe, jours fériés, arrondi unique, cas de « taux manquant »), D-041 (tarifs de base par grade et coefficients par code de tarif, `activity_types.code_tarif`, suppression de `reference_rates`) et D-042 (gardes non gérées) consignées ; cahier des charges v1.23 (sections 3.3, 3.5, 3.6, 3.7, 7, 9, 11 et 13). Documentation uniquement, aucun code modifié.
- **Branche** : docs/d040-d042-remuneration-ri
- **Décisions liées** : D-040, D-041, D-042

### 17/11/2026 — J3 · étape 3.4 terminée : écran Rémunération et case « Est une intervention » (J3 terminé)
- **Fait** : écran Rémunération `/remuneration` (`src/features/remuneration/RemunerationScreen.tsx`) : vues « Semaine », « Mois » (par défaut) et « Historique », précédent / suivant, vue, période et mode dans l'adresse (`?vue=historique&mode=annee&periode=2026`), valeurs invalides ignorées. Semaine : total dépliable par catégorie puis par nature, activités qui commencent dans la semaine (montant ou « — » avec l'étiquette d'anomalie, lien de modification). Mois : total, écart avec le mois précédent (« +42,50 € (+8 %) par rapport à octobre », « — » si le mois précédent vaut 0 €), une ligne par semaine ISO. Historique : « 12 derniers mois » et « Année civile » (total annuel, mois futurs vides), graphique en barres Recharts empilées par catégorie avec légende, tableau mois / total / écart, toucher un mois ouvre la vue Mois. Bandeau d'anomalie, mention des astreintes à cheval (« montant compté sur la période de début »), « Montants indicatifs, calculés à partir du référentiel. ». Entrée « Rémunération » du menu après « Astreintes ». Administration › Natures : case « Est une intervention » (toujours modifiable), exclusion avec « Est une astreinte » et son explication, refus de la base traduit par le même message, mention « Intervention » dans la liste. Composant commun `DetailRemuneration` (accueil et rémunération) ; données du graphique et anomalies de l'historique dans `src/data/restitutions.ts` ; textes de l'écart dans `src/lib/textes.ts`. Dépendance ajoutée : `recharts` 3.10.1 (stack imposée). Tests : `npm run test` (364), `npm run test:rls` (85), `npm run test:e2e` (102, dont 12 nouveaux dans `tests/e2e/remuneration.spec.ts`, parcours a à f sur ordinateur et Pixel 7), `npm run lint` et `npm run build` sans erreur (avertissement de Vite : fichier JavaScript principal de 1,09 Mo, 317 ko compressé). Vérification visuelle du graphique sur téléphone simulé (375 × 812).
- **Branche** : feat/j3-4-remuneration
- **Décisions liées** : D-011, D-014, D-032, D-033, D-034, D-036, D-039 (choix techniques de l'étape, consignée par la branche docs/d039-remuneration)

### 17/11/2026 — J3 · étape 3.3 terminée : écran Astreintes
- **Fait** : écran Astreintes `/astreintes` (`src/features/astreintes/AstreintesScreen.tsx`) : vues « Semaine » (par défaut) et « Mois », précédent / suivant, vue et période dans l'adresse (`?vue=semaine&periode=2026-W47`, `?vue=mois&periode=2026-11`), valeurs invalides ignorées ; totaux « déclarée · déduite · nette » avec détail par nature d'astreinte s'il y en a plusieurs ; une ligne par jour (dépliable en astreintes : horaires, part du jour, « à cheval », lien de modification) ou par semaine ISO limitée au mois ; bandeau des astreintes en chevauchement ; période vide. Entrée « Astreintes » du menu après « Activités » ; le menu passe à la ligne sur un écran étroit (il débordait du Pixel 7 avec cinq entrées), vérifié par les tests de parcours ; sur l'accueil, l'astreinte nette ouvre la vue Mois du mois en cours. Moteur : `astreintesDeLaPeriode` (part de chaque astreinte dans une période), exposée par `restituerSemaine`. Aides : `texteDureesAstreinte`, `formaterPlageJours` ; aides SQL des tests de parcours réunies dans `tests/e2e/aides.ts`. Tests : `npm run test` (355), `npm run test:rls` (85), `npm run test:e2e` (90, dont 10 nouveaux dans `tests/e2e/astreintes.spec.ts`, parcours a à e sur ordinateur et Pixel 7), `npm run lint` et `npm run build` sans erreur.
- **Branche** : feat/j3-3-astreintes
- **Décisions liées** : D-033, D-035, D-036, D-038 (choix techniques de l'étape, consignée par la branche docs/d038-astreintes)

### 17/11/2026 — J3 · étape 3.2 terminée : Accueil et liste des activités
- **Fait** : écran Accueil `/accueil` (`src/features/accueil/AccueilScreen.tsx`) : mois en cours via `useRestitutionMois`, astreinte nette ventilée (D-033, D-035), interventions avec la règle « Anomalies » et détail dépliable par nature (D-034), rémunération dépliable par catégorie puis par nature, bandeau d'anomalie, mention des astreintes à cheval sur deux mois, message sans grade avec lien vers Paramètres, mois vide, bouton « Nouvelle activité » et lien « Voir les activités du mois ». Navigation : « Accueil » en tête du menu, `/accueil` écran d'arrivée après connexion et après le choix d'un nouveau mot de passe, racine et adresses inconnues renvoyées vers `/accueil`, adresse demandée toujours prioritaire. Liste des activités : totaux du mois lus par le même hook que l'accueil (mêmes chiffres), nombre d'interventions, étiquette « Intervention », filtre « Interventions » (`?nature=interventions`). Éléments communs : `src/components/restitutions.tsx` (détail dépliable, nombre avec anomalies, bandeau), textes et accords dans `src/lib/textes.ts`. Tests : `npm run test` (351), `npm run test:rls` (85), `npm run test:e2e` (80, dont 12 nouveaux dans `tests/e2e/accueil.spec.ts`, parcours a à f sur ordinateur et Pixel 7 ; tests d'authentification adaptés à l'arrivée sur l'accueil), `npm run lint` et `npm run build` sans erreur.
- **Branche** : feat/j3-2-accueil
- **Décisions liées** : D-016, D-032, D-033, D-034, D-035, D-036, D-037 (choix techniques de l'étape, consignée par la branche docs/d037-accueil)

### 17/11/2026 — J3 · étape 3.1 terminée : données et regroupements des restitutions
- **Fait** : migration `supabase/migrations/20261117140000_interventions.sql` (colonne `activity_types.est_intervention`, contrainte `activity_types_astreinte_ou_intervention`), erreur `ErreurAstreinteEtIntervention` (`src/data/erreurs.ts`), saisie d'une nature avec `estIntervention` facultatif (`src/data/requetes-referentiel.ts`), types régénérés. Moteur : `calculerActivitesDetaillees` expose les plages déclarée, déduites et nettes (résultats identiques à `calculerActivites`) ; `totaliser` aligné sur D-035 (durées d'astreinte « ok » et « taux manquant ») et complété du nombre d'interventions (D-034) ; la liste des activités en hérite. Modules purs `src/engine/periodes.ts` (jour, semaine ISO, mois de Paris, changement d'heure compris ; jours d'une semaine, semaines d'un mois, mois glissants, année civile) et `src/engine/regroupement.ts` (ventilation des durées d'astreinte, rattachement des montants et des autres activités à la période de début, catégories, totaux par catégorie et par nature, interventions et anomalies, astreintes « à cheval », écart et pourcentage, historique mensuel). Couche de données `src/data/restitutions.ts` (une lecture élargie par plage, calcul unique, regroupement) et hooks `src/hooks/useRestitutions.ts` (semaine, mois avec le mois précédent, historique glissant ou année civile), invalidés par `invaliderReferentielEtCalculs` (vérifié par un test). Seed : natures Intervention VSAV, FPT, VRID (taux fictifs identiques), nature « Réunion (démo, sans taux) », jeu de démonstration à dates relatives pour `demo@example.com` (README) ; tests e2e adaptés au renommage de la nature d'intervention. Tests : `npm run test` (344), `npm run test:rls` (85), `npm run test:e2e` (68), `npm run lint` et `npm run build` sans erreur. Aucun nouvel écran.
- **Branche** : feat/j3-1-regroupements
- **Décisions liées** : D-011, D-012, D-015, D-029, D-032, D-033, D-034, D-035, D-036 (choix techniques de l'étape, consignée par la branche docs/d036-regroupements)

### 17/11/2026 — J3 · étape 3.0 terminée : spécifications des écrans v1.3
- **Fait** : docs/specifications_ecrans.md v1.3 (Accueil, Astreintes, Rémunération, menu, règles communes, interventions dans la liste, case « Est une intervention »).
- **Branche** : docs/specifications-ecrans-v1-3
- **Décisions liées** : D-032, D-033, D-034, D-035

### 17/11/2026 — Décision : durées d'astreinte en « taux manquant »
- **Fait** : D-035 consignée ; cahier des charges v1.22 (sections 3.5, 3.8, 13).
- **Branche** : docs/d035-durees-astreinte
- **Décisions liées** : D-035

### 17/11/2026 — Décision : comptage des interventions en anomalie
- **Fait** : D-034 consignée ; cahier des charges v1.21 (sections 3.5, 3.8, 13).
- **Branche** : docs/d034-comptage-interventions
- **Décisions liées** : D-034

### 17/11/2026 — Décision : ventilation des activités à cheval sur plusieurs périodes
- **Fait** : D-033 consignée ; cahier des charges v1.20 (sections 3.8, 11, 13).
- **Branche** : docs/d033-ventilation
- **Décisions liées** : D-033

### 17/11/2026 — Décision : identification des interventions
- **Fait** : D-032 consignée ; cahier des charges v1.19 (sections 3.3, 7, 8, 11, 13).
- **Branche** : docs/d032-interventions
- **Décisions liées** : D-032

### 17/11/2026 — Validation de D-031
- **Fait** : choix de la date citée dans la confirmation d'une correction de l'historique de grades validé par le porteur.
- **Branche** : docs/d031-validation
- **Décisions liées** : D-031

### 17/11/2026 — J2 · étape 2.3 terminée : écran Paramètres (J2 terminé)
- **Fait** : écran Paramètres `/parametres` (`src/features/parametres/ParametresScreen.tsx`), entrée « Paramètres » du menu entre « Activités » et « Administration », visible pour tout utilisateur connecté (`src/components/EnTete.tsx`, `src/App.tsx`, `src/routes/adresses.ts`). Mon grade : grade actuel ou « Aucun grade renseigné… », historique du plus récent au plus ancien (« Actuel », « À venir », « Archivé »), ajout (grades actifs, date du jour par défaut), correction (grade archivé conservable), suppression, confirmations de D-021 et doublon de date (D-028). Taux de mon grade en lecture seule, une ligne par nature active. Compte : e-mail en lecture seule, « Changer le mot de passe » par le lien de réinitialisation existant (`src/features/auth/reinitialisation.ts`, partagé avec « Mot de passe oublié », même `redirectTo`). Règles en fonctions pures (`regles-parametres.ts` : date à confirmer, contrôle du formulaire, grades proposés, messages). Mutualisation : éléments d'interface communs déplacés dans `src/components/communs.tsx`, messages communs dans `src/lib/messages.ts`, textes des taux (« depuis le », « à partir du ») dans `src/data/affichage-referentiel.ts`, lecture de Mailpit dans `tests/e2e/aides.ts`. Invalidations de D-029 vérifiées : après l'ajout d'un grade, la liste des activités se recalcule sans rechargement (test e2e b). README : le grade se renseigne dans Paramètres, plus dans le Studio. Tests : `npm run test` (285), `npm run test:rls` (81), `npm run test:e2e` (68, dont 16 nouveaux dans `tests/e2e/parametres.spec.ts`, parcours a à h sur ordinateur et Pixel 7), `npm run lint` et `npm run build` sans erreur. Vérification visuelle sur téléphone simulé (375 × 812).
- **Branche** : feat/j2-3-parametres
- **Décisions liées** : D-016, D-017, D-018, D-021, D-028, D-029, D-031 (choix techniques de l'étape, consignée par la branche docs/d031-parametres)

### 17/11/2026 — J2 · étape 2.2 terminée : écrans d'administration
- **Fait** : menu de navigation dans l'en-tête (`src/components/EnTete.tsx` : « Activités », « Administration » pour l'administrateur seulement). Routes `/admin` (redirige vers `/admin/grades`), `/admin/grades`, `/admin/natures`, `/admin/taux` (`src/App.tsx`, `src/routes/adresses.ts`), reliées par des onglets ; garde d'accès (`src/features/admin/AdministrationLayout.tsx` : chargement, puis « Accès réservé à l'administrateur » et « Retour aux activités »). Écrans `GradesScreen.tsx`, `NaturesScreen.tsx` (case « Est une astreinte » grisée selon `nature_utilisee`, avec l'explication de D-022), `TauxScreen.tsx` (grade dans l'adresse, une ligne par nature, historique d'un couple, nouveau taux, correction et suppression avec les confirmations de D-019 et D-020). Contrôles des formulaires en fonctions pures (`regles-admin.ts`), messages des spécifications et traduction des erreurs (`messages.ts`), éléments communs (`communs.tsx`) ; formats `formaterTaux` et `formaterJour` (`src/lib/formats.ts`). Saisie d'une activité : nature archivée signalée « (Archivée) » et conservée en modification ; filtre de la liste : toutes les natures, archivées signalées. Seed : compte administrateur fictif `admin@example.com` ; README (seed, adresses, tests). Tests : `npm run test` (270), `npm run test:rls` (81), `npm run test:e2e` (52, dont 14 nouveaux dans `tests/e2e/administration.spec.ts`, parcours a à f sur ordinateur et Pixel 7), `npm run lint` et `npm run build` sans erreur. Vérification visuelle sur téléphone simulé (375 × 812). Aucun écran Paramètres (étape 2.3).
- **Branche** : feat/j2-2-admin
- **Décisions liées** : D-014, D-016, D-018, D-019, D-020, D-022, D-023, D-024, D-026, D-027, D-030 (choix techniques de l'étape, consignée par la branche docs/d030-ecrans-admin)

### 17/11/2026 — J2 · étape 2.1 terminée : données du référentiel
- **Fait** : migration `supabase/migrations/20261117120000_referentiel_j2.sql` : colonne `grades.actif` ; unicités insensibles à la casse (index sur `lower(...)`, archivés compris) du libellé des grades, du libellé et du code des natures ; contraintes du taux positif ou nul, de l'unicité des taux et de la date d'effet unique de l'historique de grades renommées (elles existaient depuis la migration 0001) ; trigger de verrou de « est une astreinte » (code `SPV01`, message `est_astreinte_verrouille`) et fonction `nature_utilisee()`, tous deux en `security definer` ; RLS vérifiée, sans modification. Seed vérifié : il respecte toutes les contraintes, sans changement. Moteur (`src/engine/taux.ts`) : règle de la ligne en vigueur extraite dans `ligneEnVigueur` (réutilisée par `gradeEnVigueur` et `tauxEnVigueur`), fonctions `prochaineLigne`, `statutLigne`, `estDateEffetPassee`, `tauxDuCouple` ; test du taux nul (statut « ok », montant nul, durées comptées). Données : `src/data/requetes-referentiel.ts` (grades, natures, taux, historique de grades, profil), `src/data/affichage-referentiel.ts` (taux en vigueur et prochain taux, statuts, grade à une date), erreurs typées dans `src/data/erreurs.ts` (`ErreurDoublon`, `ErreurDejaServi`, `ErreurAstreinteVerrouillee`, `ErreurTauxNegatif`), clés dans `src/data/cles.ts`. Hooks : `useAdministrationReferentiel.ts`, `useEcritureHistoriqueGrades.ts`, `useProfil.ts`, `invalidation.ts` (référentiel et calculs de période invalidés après chaque écriture). Types régénérés (`src/types/database.ts`) ; README, section « Base de données ». Tests : `npm run test` (234), `npm run test:rls` (81, dont `tests/rls/referentiel.test.ts`), `npm run test:e2e` (38), `npm run lint` et `npm run build` sans erreur ; libellés des natures de test suffixés pour respecter D-026. Aucun écran (étapes 2.2 et 2.3).
- **Branche** : feat/j2-1-donnees
- **Décisions liées** : D-018, D-022, D-023, D-024, D-026, D-027, D-028, D-029 (choix techniques de l'étape, consignée par la branche docs/d029-donnees-referentiel)

### 17/11/2026 — J2 · étape 2.0 terminée : spécifications des écrans v1.2
- **Fait** : docs/specifications_ecrans.md v1.2 (navigation et accès réservé, Paramètres, Administration › Grades, Natures, Grille de taux ; natures archivées dans la saisie).
- **Branche** : docs/specifications-ecrans-v1-2
- **Décisions liées** : D-017 à D-028

### 17/11/2026 — Décision : date d'effet unique dans l'historique de grades
- **Fait** : D-028 consignée ; cahier des charges v1.18 (sections 3.7, 7, 13).
- **Branche** : docs/d028-date-effet-grade
- **Décisions liées** : D-028

### 17/11/2026 — Décision : taux horaire nul
- **Fait** : D-027 consignée ; cahier des charges v1.17 (sections 3.5, 7, 13).
- **Branche** : docs/d027-taux-nul
- **Décisions liées** : D-027

### 17/11/2026 — Décision : unicité du libellé des natures
- **Fait** : D-026 consignée ; cahier des charges v1.16 (sections 3.3, 7, 13).
- **Branche** : docs/d026-libelle-nature
- **Décisions liées** : D-026

### 17/11/2026 — Décisions : libellé des grades et fusion par Claude Code
- **Fait** : D-024 et D-025 consignées ; cahier des charges v1.15 (sections 3.6, 7, 12.2, 12.3, 13) ; CLAUDE.md (section Git).
- **Branche** : docs/d024-d025-libelle-grade-fusion
- **Décisions liées** : D-024, D-025

### 15/11/2026 — Décision : code des natures
- **Fait** : D-023 consignée ; cahier des charges v1.13 (sections 3.3, 7, 13).
- **Branche** : docs/d023-code-nature
- **Décisions liées** : D-023

### 15/11/2026 — Décision : verrouillage de « est une astreinte »
- **Fait** : D-022 consignée ; cahier des charges v1.12 (sections 3.3, 13).
- **Branche** : docs/d022-verrou-astreinte
- **Décisions liées** : D-022

### 15/11/2026 — Décisions : gestion des lignes de taux et portée des dates d'effet
- **Fait** : D-019, D-020 et D-021 consignées ; cahier des charges v1.11 (sections 3.5, 3.6, 13) ; CLAUDE.md (règle des taux à date d'effet).
- **Branche** : docs/d019-d020-taux
- **Décisions liées** : D-019, D-020, D-021

### 15/11/2026 — Décision : suppression et archivage du référentiel
- **Fait** : D-018 consignée ; cahier des charges v1.10 (sections 3.3, 3.6, 7, 13).
- **Branche** : docs/d018-archivage-referentiel
- **Décisions liées** : D-018

### 15/11/2026 — Décision : périmètre du J2
- **Fait** : D-017 consignée ; cahier des charges v1.9 (sections 10, 11, 13).
- **Branche** : docs/d017-perimetre-j2
- **Décisions liées** : D-017

### 14/11/2026 — J1 · étape 1.2b terminée (J1 terminé)
- **Fait** : React Router (`src/App.tsx`, `src/routes/`) : adresses `/connexion`, `/mot-de-passe-oublie`, `/nouveau-mot-de-passe`, `/activites`, `/activites/nouvelle`, `/activites/:id` ; routes protégées avec retour à l'adresse demandée ; le retour par le lien de réinitialisation passe avant toute redirection et reste actif après un rechargement de la page (récupération notée dans le stockage du navigateur, `AuthProvider`) ; écran connecté temporaire du J0 supprimé, en-tête avec déconnexion. Liste des activités (`src/features/activites/ListeActivitesScreen.tsx`) : mois et filtre dans l'adresse, paramètres invalides ignorés, totaux et bandeau d'anomalie sur le mois entier, lignes filtrées, états de chargement, d'erreur et de mois vide. Saisie / modification (`FormulaireActiviteScreen.tsx`) : valeurs par défaut, date et heure en champs natifs séparés, fin au lendemain, durée en direct, contrôles bloquants (champs, fin ≤ début, chevauchement d'astreintes côté client et erreur de la base), avertissements (doublon, chevauchement hors astreinte) dans une boîte de dialogue, suppression confirmée, activité introuvable. Fonctions pures testées : `src/lib/formats.ts`, `src/lib/temps.ts`, `regles-saisie.ts`, `etat-formulaire.ts`. Données : `lireActivite`, `lireDerniereActivite`, `lireActivitesChevauchant`, hooks `useActivite`, `useDerniereActivite`, `useEnLigne`. Composants shadcn/ui `alert-dialog`, `badge`, `textarea` ; dépendance `react-router`. Tests : `npm run test` (182), `npm run test:rls` (46), `npm run test:e2e` (38 : parcours a à g sur ordinateur et Pixel 7, dont la réinitialisation complète via Mailpit), `npm run build` et `npm run lint` sans erreur. Vérification manuelle sur téléphone simulé (375 × 812) : une saisie demande trois gestes (ouvrir le formulaire, saisir l'heure de fin, enregistrer), nature, début et date de fin étant préremplis ; l'enregistrement et le retour à la liste prennent environ une seconde.
- **Branche** : feat/j1-2b-ecrans
- **Décisions liées** : D-010, D-011, D-013, D-014, D-015, D-016 (choix techniques de l'étape, consignée par la branche docs/d016-ecrans)

### 14/11/2026 — Spécifications des écrans v1.1
- **Fait** : docs/specifications_ecrans.md v1.1, précisions issues du plan de l'étape 1.2b (en-tête, conservation du mois et du filtre, totaux non filtrés, messages, champs date et heure séparés, valeurs par défaut, fin au lendemain, chevauchements multiples, astreinte en anomalie, activité introuvable) ; point J4 sur l'hébergement ajouté à « En attente ».
- **Branche** : docs/specifications-ecrans-v1-1
- **Décisions liées** : D-010, D-013, D-014

### 14/11/2026 — Spécifications des écrans du J1
- **Fait** : création de docs/specifications_ecrans.md v1.0 (règles communes, liste des activités, saisie / modification) ; cahier des charges v1.8 (section 6.3).
- **Branche** : docs/specifications-ecrans-j1
- **Décisions liées** : D-010, D-011, D-014, D-015

### 14/11/2026 — J1 · étape 1.2a terminée
- **Fait** : migration `supabase/migrations/20261113235000_chevauchement_astreintes.sql` (trigger `before insert or update` sur `activities`, `security invoker`, verrou transactionnel par utilisateur, erreur de code `23P01` et de message `chevauchement_astreintes`, astreintes contiguës acceptées) ; `tests/rls/chevauchement-astreintes.test.ts` (11 tests : les 9 cas demandés, dont les insertions simultanées et l'insertion au nom d'un autre utilisateur) ; `supabase/seed.sql` (6 natures, 3 grades, grille de taux FICTIFS à deux dates d'effet, compte de test `demo@example.com` avec historique de grade), documenté dans le README ; `src/data/` : `conversions.ts` (lignes de la base → types du moteur, taux en centimes avec tolérance), `periode.ts` (enveloppe de calcul et lecture élargie), `calcul.ts` (`calculerPeriode` : moteur sur l'ensemble élargi, résultats et totaux des seules activités qui commencent dans la période), `erreurs.ts` (`ErreurChevauchementAstreintes`, reconnue au code et au message réunis), `requetes.ts`, `cles.ts` ; `src/hooks/` : `useReferentiel`, `useHistoriqueGrades`, `useActivitesPeriode`, `useCalculPeriode`, `useCreerActivite`, `useModifierActivite`, `useSupprimerActivite` ; `QueryClientProvider` dans `src/main.tsx` ; `tests/rls/requetes.test.ts` (requêtes de l'application contre Supabase local) avec `tsconfig.integration.json` et l'alias `@/` dans `vitest.rls.config.ts`. Dépendance `@tanstack/react-query` ajoutée. `npm run test` (115 tests), `npm run test:rls` (46 tests), `npm run build`, `npm run lint` et `npx supabase db reset` sans erreur ; types générés inchangés. Rattachement d'une activité à la période où elle commence : provisoire pour le J1 (hypothèse de 3.8).
- **Branche** : feat/j1-2a-donnees
- **Décisions liées** : D-010, D-011, D-012, D-015 (choix techniques de l'étape, consignée par la branche docs/d015-donnees)

### 13/11/2026 — Décisions : routeur et niveau de finition de l'interface
- **Fait** : D-013 (React Router) et D-014 (interface fonctionnelle minimale, design reporté) consignées ; cahier des charges v1.7 (sections 6 et 8) ; CLAUDE.md mis à jour.
- **Branche** : docs/d013-d014-interface
- **Décisions liées** : D-013, D-014

### 13/11/2026 — J1 · étape 1.1 terminée
- **Fait** : moteur de calcul pur dans `src/engine/`, sans import de React, de Supabase ni de `src/types/database.ts` : `types.ts` (types d'entrée et de résultat propres au moteur), `intervalles.ts` (union, intersection, soustraction, durée sur des plages semi-ouvertes en millisecondes UTC), `astreintes.ts` (durée nette, détection des astreintes qui se chevauchent), `taux.ts` (date calendaire en Europe/Paris, grade et taux en vigueur), `remuneration.ts` (montant en centimes entiers, demi vers le haut), `index.ts` (`calculerActivites`, `totaliser` avec astreintes à part et détail par nature) ; `aides-test.ts` (instants en heure de Paris pour les tests) ; un fichier de tests par module, 82 tests couvrant les 13 cas demandés, plus le cas miroir de la frontière de fuseau (01/01 à 00:30 à Paris). Dépendances `date-fns` et `@date-fns/tz` ajoutées. Tests du moteur vérifiés aussi sous un autre fuseau machine ; `npm run test`, `npm run build` et `npm run lint` sans erreur. Aucun taux en dur (taux fictifs dans les tests uniquement).
- **Branche** : feat/j1-1-engine
- **Décisions liées** : D-010, D-011, D-012

### 13/11/2026 — Décisions : précisions du moteur de calcul
- **Fait** : D-011 (statuts, anomalies, totaux) et D-012 (conventions techniques) consignées ; cahier des charges v1.6 (section 3.5).
- **Branche** : docs/d011-d012-moteur
- **Décisions liées** : D-011, D-012

### 13/11/2026 — Décision : chevauchement de deux astreintes
- **Fait** : D-010 consignée ; cahier des charges v1.5 (sections 3.2, 3.4, 9, 11, 13).
- **Branche** : docs/d010-chevauchement-astreintes
- **Décisions liées** : D-010

### 07/11/2026 — J0 · étape 0.4 terminée (J0 terminé)
- **Fait** : types `src/types/database.ts` régénérés par `npx supabase gen types typescript --local` (remplacent la version écrite à la main en 0.3 ; aucun écart de colonne, de type ni de nullabilité ; fichier figé en LF par `.gitattributes`) ; client Supabase typé (`src/lib/supabase.ts`, clé publishable seule) ; AuthProvider et useAuth (session, chargement, retour par le lien de réinitialisation) ; écrans connexion, mot de passe oublié, nouveau mot de passe et écran connecté temporaire (shadcn/ui Input, Label, Card), sans routeur ; `supabase/config.toml` (URLs de redirection 5173 et 4173, mot de passe de 8 caractères minimum) ; Vitest (3 tests de l'écran de connexion) ; tests RLS automatisés (32 cas, `tests/rls/`) remplaçant `supabase/tests/verification_0_3.sql`, supprimé ; Playwright (6 parcours × ordinateur et Pixel 7) ; README (Tests, Créer un compte en local, génération des types). Réinitialisation du mot de passe vérifiée de bout en bout avec Mailpit.
- **Branche** : feat/j0-4-auth-tests
- **Décisions liées** : D-008, D-009

### 07/11/2026 — Décisions techniques de l'étape 0.3
- **Fait** : consignation dans docs/decisions.md des choix techniques de la migration 0001 (promotion du premier administrateur et protection du rôle ; aucun droit pour le rôle anon).
- **Branche** : docs/decisions-j0-3
- **Décisions liées** : D-008, D-009

### 07/11/2026 — J0 · étape 0.3 terminée
- **Fait** : migration `supabase/migrations/20261107135551_init_schema.sql` (6 tables de la section 7, fin > début, unicité des taux par grade, nature et date d'effet, clés étrangères en restrict vers le référentiel, index sur (user_id, debut) et sur les clés étrangères, trigger modifie_le, fonction is_admin(), création automatique du profil à l'inscription, protection de role / actif, RLS sur les 6 tables, aucun droit pour anon) ; types `src/types/database.ts` écrits au format de `supabase gen types` (Docker indisponible dans l'environnement de Claude Code, à régénérer par le porteur) ; script `supabase/tests/verification_0_3.sql` ; section « Base de données » du README. Aucun seed.
- **Branche** : feat/j0-3-database
- **Décisions liées** : aucune (choix techniques à consigner, voir « En attente »)

### 06/11/2026 — J0 · étape 0.2 terminée
- **Fait** : Tailwind CSS v4 (plugin Vite) ; alias d'import @/ ; shadcn/ui (Radix, preset Nova) et composant Button ; vite-plugin-pwa (manifeste « SPV Activités », icônes générées depuis public/logo.svg, service worker autoUpdate limité au precache de l'interface, aucune mise en cache des appels Supabase) ; composant OfflineBanner ; page temporaire « en construction » ; fichiers de démonstration Vite supprimés.
- **Branche** : feat/j0-2-pwa
- **Décisions liées** : aucune

### 06/11/2026 — Méthode : suivi de l'avancement
- **Fait** : création de docs/avancement.md ; cahier des charges v1.4 ; CLAUDE.md mis à jour.
- **Branche** : docs/avancement
- **Décisions liées** : D-007

### 05/11/2026 — Méthode : organisation et documentation
- **Fait** : journal des décisions créé ; cahier des charges converti en Markdown (v1.3), PDF v1.2 archivé ; CLAUDE.md réécrit ; application déplacée à la racine du dépôt.
- **Branche** : docs/cahier-markdown
- **Décisions liées** : D-003, D-004, D-005, D-006

### 05/11/2026 — J0 · étape 0.1 terminée
- **Fait** : projet Vite React TypeScript, CLI Supabase en dépendance de développement, Supabase local lancé, .env.local (clé publishable), CLAUDE.md et cahier des charges dans le dépôt.
- **Branche** : main (avant la mise en place de la règle des branches)
- **Décisions liées** : D-002, D-003, D-004

### 03/11/2026 — Cahier des charges v1.2
- **Fait** : plan de livraison précisé (J0 en quatre étapes, moteur de calcul en tête du J1), environnement de développement, gestion des clés.
- **Branche** : —
- **Décisions liées** : D-001, D-002
