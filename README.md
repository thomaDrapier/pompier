# PWA SPV — suivi des activités et indemnités des sapeurs-pompiers volontaires

Saisie minimaliste (début, fin, nature) et calcul automatique des astreintes nettes
et de la rémunération.

Documents de référence :
- [`docs/cahier_des_charges.md`](docs/cahier_des_charges.md) : cahier des charges, source de référence unique ;
- [`docs/decisions.md`](docs/decisions.md) : journal des décisions ;
- [`docs/architecture-recette.html`](docs/architecture-recette.html) : schéma interactif de l'environnement de recette (GitHub, Cloudflare, Supabase, téléphone) ;
- [`docs/Methode_projet_Claude_Claude_Code.pdf`](docs/Methode_projet_Claude_Claude_Code.pdf) :
  méthode de travail entre le projet Claude et Claude Code ;
- [`docs/archives/`](docs/archives/) : anciennes versions figées (cahier des charges v1.2 en PDF).

> Les montants affichés sont indicatifs et ne remplacent pas les relevés officiels du SDIS.

## Décisions d'architecture

- **Base / Auth / API** : Supabase (PostgreSQL + Row Level Security). En local via la
  CLI (Docker) pendant la phase de test, puis offre cloud gratuite en région UE.
- **Frontend** : React + TypeScript strict + Vite, packagé en PWA (vite-plugin-pwa).
- **UI** : Tailwind CSS + shadcn/ui ; graphiques Recharts ; données via TanStack Query.
- **Dates** : date-fns, fuseau Europe/Paris (changement d'heure géré et testé).
- **Calculs** : moteur pur dans `src/engine/` (sans React ni Supabase), testé avec
  Vitest. Montants et durées nettes calculés à la lecture, jamais stockés.
- **Référentiel unique** (`grades`, `activity_types`, `grade_base_rates`,
  `tarif_coefficients`) : aucun montant ni coefficient en dur ni personnalisé ;
  tarifs de base par grade et coefficients par code de tarif, à date d'effet,
  modifiables par l'administrateur seul (D-041). Règles de calcul du règlement
  intérieur (D-040) : tarifs A, B, C des interventions, première heure due puis
  quart d'heure commencé, astreinte au taux d'astreinte, natures à taux fixe.
- **Hébergement et déploiement** (D-048) : interface sur Cloudflare (Workers avec
  fichiers statiques, mode application d'une seule page), publiée par GitHub Actions
  après réussite de tous les contrôles ; voir « Environnement de recette ».

## Installation locale

Prérequis : Node.js LTS (22 ou 24), Git, Docker Desktop démarré.

```bash
npm install
npx supabase start          # lance Postgres, Auth, API, Studio, boîte mail de test
cp .env.example .env.local  # puis y coller la clé anon affichée par la commande précédente
npm run dev
```

`.env.local` n'est pas versionné. Il ne contient que `VITE_SUPABASE_URL` et
`VITE_SUPABASE_ANON_KEY` ; la clé `service_role` / secret n'est jamais côté client.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build && npm run preview` | Tester la PWA (service worker actif seulement en build) |
| `npm run lint` | Analyse statique (oxlint) |
| `npm run test` / `test:watch` | Tests unitaires (Vitest) |
| `npm run test:rls` | Tests de sécurité de la base (Supabase local requis) |
| `npm run test:e2e` | Tests de parcours (Playwright, Supabase local requis) |
| `npx supabase start` / `stop` | Supabase local |
| `npx supabase db reset` | Recrée la base locale, rejoue les migrations puis le seed (données fictives) |

## Créer un compte en local

L'application n'a pas d'écran d'inscription (création des comptes : point ouvert,
cahier des charges section 11). En local, créer un compte dans le Studio
(http://127.0.0.1:54323) : **Authentication > Users > Add user > Create new user**,
avec une adresse fictive (par exemple `prenom@example.test`) et un mot de passe
d'au moins 8 caractères, en cochant « Auto Confirm User ». Se connecter ensuite sur
http://localhost:5173 (`npm run dev`).

**Profil de l'utilisateur** : prénom, nom, caserne et grade se renseignent dans
l'application, écran **Profil** (`/profil`, menu « Profil » ; l'ancienne adresse
`/parametres` y renvoie, D-057). « Changer de grade » sert aux promotions,
« Corriger » aux erreurs de saisie (D-056) ; l'historique des grades reste en base
pour le calcul, mais n'est plus affiché. Il n'est plus nécessaire de saisir
`user_grade_history` dans le Studio. Tant qu'aucun grade n'est renseigné, les
activités sont en « taux manquant ».

Les e-mails envoyés par Supabase local (réinitialisation du mot de passe, y compris
« Changer le mot de passe » dans le Profil) ne partent pas : ils arrivent dans
**Mailpit**, http://127.0.0.1:54324.

## Base de données

Migrations SQL versionnées dans `supabase/migrations/` (nom horodaté généré par
`npx supabase migration new <nom>`), noms de tables et colonnes conformes à la
section 7 du cahier des charges. La première, `…_init_schema.sql`, est la
« migration 0001 » : 6 tables, contraintes, index, triggers et Row Level Security.
Les migrations ne contiennent aucune donnée de référence (ni nature, ni grade, ni
taux) : en production, le référentiel a été copié de la recette au J4 ; l'administrateur
le tient ensuite à jour dans l'application.

La seconde, `…_chevauchement_astreintes.sql`, ajoute le contrôle en base de la
décision D-010 : un trigger refuse l'enregistrement d'une astreinte qui chevauche
une autre astreinte du même utilisateur (les astreintes contiguës sont acceptées).
L'erreur porte le code `23P01` et le message `chevauchement_astreintes`.

La troisième, `…_referentiel_j2.sql` (J2, étape 2.1), complète le référentiel :

- **archivage des grades** : colonne `grades.actif` (vrai par défaut, D-018). Le
  filtre « archivés non proposés » est fait par l'interface, pas par la base ;
- **contraintes nommées**, que l'application reconnaît à leur code SQLSTATE et à
  leur nom (`src/data/erreurs.ts`) :

  | Règle | Nom | Code |
  | --- | --- | --- |
  | Libellé de grade unique, sans distinction de casse, archivés compris (D-024) | `grades_libelle_unique_ci` | `23505` |
  | Libellé de nature unique, sans distinction de casse (D-026) | `activity_types_libelle_unique_ci` | `23505` |
  | Code de nature unique, sans distinction de casse (D-023) | `activity_types_code_unique_ci` | `23505` |
  | Une seule date d'effet par utilisateur dans l'historique de grades (D-028) | `user_grade_history_user_date_unique` | `23505` |

  Les unicités insensibles à la casse sont des index uniques sur `lower(...)`. La
  suppression d'un grade ou d'une nature déjà utilisé est refusée par les clés
  étrangères (`23503`) : il faut l'archiver (D-018) ;
- **verrou de « est une astreinte »** (D-022) : le trigger
  `activity_types_verrouiller_est_astreinte` refuse de changer `est_astreinte`
  dès qu'une activité, de n'importe quel utilisateur, utilise la nature. Erreur :
  code `SPV01` (propre à l'application), message `est_astreinte_verrouille`, sans
  autre donnée. Libellé, code et ordre restent modifiables ;
- **fonction `nature_utilisee(p_activity_type_id uuid) returns boolean`** : vraie si
  une activité utilise la nature. Réservée à l'administrateur (refus `42501`
  sinon), exécutable par `authenticated` seulement, jamais par `anon`. Elle ne
  renvoie qu'un booléen.

Le verrou et `nature_utilisee` sont en `security definer` (search_path vide) : ils
doivent voir les activités de tous les utilisateurs, que la RLS cache à
l'administrateur, sans en révéler aucune (D-029). Le trigger de D-010, lui, reste
en `security invoker` (D-015).

La quatrième, `…_interventions.sql` (J3, étape 3.1), ajoute l'indicateur
`activity_types.est_intervention` (faux par défaut, D-032). Il ne sert qu'aux
restitutions et reste modifiable à tout moment. La contrainte
`activity_types_astreinte_ou_intervention` (code `23514`) interdit qu'une nature
soit à la fois une astreinte et une intervention.

La cinquième, `…_tarifs_reglement.sql` (J3, étape 3.6, D-040, D-041), remplace la
grille de taux par grade et par nature :

- **`grade_base_rates`** : tarif de base horaire par grade (euros, 2 décimales),
  à date d'effet ; **`tarif_coefficients`** : coefficient par code de tarif (A, B,
  C, D, ASTREINTE ; 4 décimales), à date d'effet. Lecture pour tout utilisateur
  connecté, écriture par l'administrateur, aucun droit pour `anon` (D-009) ;
- **`activity_types.code_tarif`** : code de tarif (A, B, C ou D) d'une nature à
  taux fixe, nul pour une astreinte ou une intervention ;
- suppression de `reference_rates` (données fictives seulement) ;
- contraintes nommées :

  | Règle | Nom | Code |
  | --- | --- | --- |
  | Un seul tarif de base par (grade, date d'effet) | `grade_base_rates_grade_date_unique` | `23505` |
  | Un seul coefficient par (code, date d'effet) | `tarif_coefficients_code_date_unique` | `23505` |
  | Tarif de base positif ou nul (D-027) | `grade_base_rates_montant_positif_ou_nul` | `23514` |
  | Coefficient positif ou nul | `tarif_coefficients_coefficient_positif_ou_nul` | `23514` |
  | Code de coefficient parmi A, B, C, D, ASTREINTE | `tarif_coefficients_code_valide` | `23514` |
  | Code de tarif d'une nature parmi A, B, C, D | `activity_types_code_tarif_valide` | `23514` |
  | Pas de code de tarif pour une astreinte ou une intervention | `activity_types_code_tarif_mode` | `23514` |

  Un grade utilisé par un tarif de base ne peut pas être supprimé
  (`grade_base_rates_grade_id_fkey`, `23503`, D-018).

La sixième, `…_verrou_mode_calcul.sql` (J3, étape 3.8, D-050, D-053), verrouille
`est_intervention` et `code_tarif` d'une nature dès qu'une activité l'utilise, sur
le modèle du verrou de D-022 (code `SPV02`, message `mode_calcul_verrouille`).

La septième, `…_profil_casernes.sql` (J3, étape 3.9, D-057, D-058), ajoute
l'identité du profil et les casernes :

- **`casernes`** : libellé, ordre et archivage (`actif`), sur le modèle des grades.
  Lecture pour tout utilisateur connecté (casernes archivées comprises), écriture
  par l'administrateur, aucun droit pour `anon` (D-009) ;
- **`profiles.prenom`**, **`profiles.nom`** (100 caractères au plus) et
  **`profiles.caserne_id`** ; la colonne `nom_affichage`, inutilisée, est supprimée ;
- **protection du profil en liste autorisée** : hors administrateur, une
  modification qui touche autre chose que le prénom, le nom ou la caserne est
  refusée en entier (code `42501`) ; l'administrateur peut modifier tout profil ;
- contraintes nommées :

  | Règle | Nom | Code |
  | --- | --- | --- |
  | Libellé de caserne unique, sans distinction de casse, archivées comprises | `casernes_libelle_unique_ci` | `23505` |
  | Prénom de 100 caractères au plus | `profiles_prenom_longueur` | `23514` |
  | Nom de 100 caractères au plus | `profiles_nom_longueur` | `23514` |

  Une caserne rattachée à un profil ne peut pas être supprimée
  (`profiles_caserne_id_fkey`, `23503`, D-018) : il faut l'archiver.

La huitième, `…_droits_tables.sql` (J4, D-062, D-063), accorde explicitement les droits
sur les 8 tables, au lieu de compter sur les droits par défaut de Supabase, qu'une base
récente ne donne plus :

- **`authenticated`** (utilisateur connecté) : lecture, ajout, modification et
  suppression, rien d'autre. La RLS filtre ensuite les lignes et réserve l'écriture du
  référentiel à l'administrateur. `TRUNCATE` (vider une table entière), que la RLS ne
  contrôle pas, est retiré ;
- **`anon`** (visiteur non connecté) : aucun droit (D-009) ;
- les droits sont retirés puis accordés : le résultat est le même que la base ait déjà
  reçu les droits par défaut ou non. Ni donnée, ni policy modifiée.

**Réglage local** : `auto_expose_new_tables = false` (`supabase/config.toml`, section
`[api]`). Le Supabase local ne donne plus par défaut ni lecture ni écriture sur les
nouvelles tables : une migration qui oublie d'accorder ses droits fait échouer
`npm run test:rls`. Ce réglage laisse en revanche `TRUNCATE`, `REFERENCES`, `TRIGGER` et
`MAINTAIN` aux nouvelles tables, d'où le `revoke all` ci-dessous. Après une modification
de `config.toml`, relancer `npx supabase stop`, `npx supabase start`, puis
`npx supabase db reset`.

**Toute migration qui crée une table** contient donc :

```sql
revoke all on table public.ma_table from anon, authenticated;
grant select, insert, update, delete on table public.ma_table to authenticated;
alter table public.ma_table enable row level security;
-- puis les policies de la table
```

### Données de test (seed)

`supabase/seed.sql` est joué après les migrations par `npx supabase db reset`,
**sur la base locale uniquement**. Il ne doit jamais être appliqué en production.
Tout y est **fictif** :

- 6 natures : Astreinte (seule astreinte) ; Intervention (code `INTER`, seule
  nature cochée « est une intervention », D-060) ; Manœuvre,
  Formation, Administratif (taux fixe, code de tarif D) ; « Réunion (démo, sans
  taux) », volontairement sans code de tarif, pour produire des « taux
  manquant ». Aucune garde (D-042) ;
- 3 grades : Sapeur, Caporal, Sergent ;
- 3 casernes : Caserne Alpha et Caserne Bravo (actives), Caserne Charlie
  (archivée) ;
- des tarifs de base au 01/01/2025 (Sapeur 10,00 €/h, Caporal 11,00 €/h, Sergent
  12,00 €/h), puis au 01/07/2026 (12,00, 13,00 et 14,00 €/h). **Ces tarifs sont
  inventés** (valeurs rondes) et ne correspondent à aucun barème réel ;
- les coefficients du règlement intérieur au 01/01/2025 : A = 1, B = 2, C = 1,5,
  D = 0,75, ASTREINTE = 0,09 (D-041) ;
- un compte de test, `demo@example.com` / `demo-spv-local` (Camille Exemple,
  Caserne Alpha), avec un **jeu de démonstration** (ci-dessous) ;
- un compte administrateur de test, `admin@example.com` / `admin-spv-local`
  (Dominique Exemple, Caserne Bravo ; rôle `admin`, actif, sans historique de
  grade), pour les écrans d'administration.

Après un `db reset`, on peut donc se connecter directement avec ces comptes sur
http://localhost:5173. Comme le reste du seed, ils ne doivent **jamais** exister en
production : les workflows n'appliquent que les migrations, et `tests/ci/` échoue si
l'un d'eux applique le seed.

**Jeu de démonstration de `demo@example.com`** (section 6 du seed). Les dates sont
calculées à partir du jour du `db reset`, en heure de Paris : il couvre les 3 mois
précédents et le mois en cours, jusqu'au moment du reset (rien dans le futur), et
se rejoue sans erreur à toute date. Il contient :

- un historique de grade relatif : aucun grade pendant les 7 premiers jours (ces
  activités, astreintes et interventions comprises, sont en « taux manquant »),
  puis Sapeur, puis promotion Caporal au 15 du mois précédent ;
- chaque semaine : astreintes de nuit (mardi et jeudi, 18 h → 8 h), de week-end
  (samedi 8 h → dimanche 8 h, donc la nuit d'un changement d'heure si la période
  en contient un) et du dimanche 18 h au lundi 8 h (à cheval sur deux semaines) ;
  interventions pendant et hors astreinte, de jour, de nuit et le dimanche, dont
  plusieurs de moins d'une heure ;
  formation, manœuvre, administratif ; une réunion sans code de tarif toutes les
  trois semaines ;
- une intervention de 45 min chaque jour férié fixe de la période (tarif C) ;
- une astreinte à cheval sur deux mois (la nuit du dernier jour du mois M-2) ;
- aucune astreinte en chevauchement : une astreinte n'est créée que si elle ne
  chevauche aucune astreinte déjà créée.

Les tests automatisés ne dépendent pas de ces données : ils créent leurs propres
comptes.

```bash
npx supabase db reset       # recrée la base locale et rejoue toutes les migrations
npx supabase gen types typescript --local > src/types/database.ts   # régénère les types
npx supabase gen types typescript --local | diff - src/types/database.ts  # contrôle : ne doit rien afficher
```

**Après chaque migration**, relancer `db reset` puis la génération des types, et
committer `src/types/database.ts` avec la migration. Le fichier est généré tel quel
(non reformaté) et figé en fins de ligne LF (`.gitattributes`).

> Lancer ces commandes dans **Git Bash** (ou un terminal bash), pas dans Windows
> PowerShell : la redirection `>` de PowerShell 5.1 écrit le fichier en UTF-16, que
> TypeScript et git ne lisent pas correctement.

### Promotion du premier administrateur

Tout compte créé reçoit le rôle `user` (profil créé automatiquement à l'inscription).
Pour promouvoir le premier administrateur, après sa première inscription, exécuter
dans le Studio (SQL Editor, http://127.0.0.1:54323 en local) :

```sql
update profiles set role = 'admin' where id = '<uuid du compte>';
```

L'uuid se lit dans Authentication > Users. Côté base, un utilisateur ne modifie
dans son profil que son prénom, son nom et sa caserne (D-057) ; seul un
administrateur peut modifier le rôle, le statut actif ou le profil d'un autre.

Les contraintes et la RLS sont vérifiées automatiquement par `npm run test:rls`
(voir « Tests »).

## Tests

Prérequis pour `test:rls` et `test:e2e` : **Docker Desktop démarré** et **Supabase
local lancé** (`npx supabase start`), `.env.local` rempli. Ces tests créent leurs
propres comptes fictifs (`…@example.test`) et les suppriment à la fin ; ils refusent
de s'exécuter si l'API ou la base visée n'est pas locale (127.0.0.1 / localhost).

| Commande | Contenu |
| --- | --- |
| `npm run test` | Tests unitaires Vitest (`src/**/*.test.ts(x)`), dans un DOM simulé, sans Supabase. |
| `npm run test:rls` | Sécurité de la base (`tests/rls/`) : isolation des données entre utilisateurs, référentiel en lecture seule, rôle protégé, visiteur non connecté refusé, contraintes, refus du chevauchement de deux astreintes (D-010), requêtes de l'application (`src/data/requetes.ts`), règles du référentiel (`tests/rls/referentiel.test.ts` : doublons, taux négatif, suppression d'un élément utilisé, verrou de « est une astreinte », `nature_utilisee`, historique de grades, lecture du rôle, indicateur « est une intervention »), profil et casernes (`tests/rls/profil-casernes.test.ts` : prénom, nom et caserne modifiables par l'utilisateur, rôle, statut actif et profil d'un autre protégés, casernes en lecture pour les connectés et en écriture pour l'administrateur, suppression d'une caserne rattachée refusée). Passe par l'API avec la clé publique, comme l'application. Droits sur les tables (`tests/rls/droits-tables.test.ts`, D-062) : lus dans le catalogue pour toutes les tables du schéma `public`, futures comprises (4 droits pour `authenticated`, aucun pour `anon`, RLS active). |
| `npm run test:e2e` | Parcours Playwright (`tests/e2e/`) sur l'application buildée (`vite preview`, port 4173), en format ordinateur et smartphone (Pixel 7) : authentification, réinitialisation du mot de passe par le lien reçu dans Mailpit, liste des activités, saisie, modification et suppression ; administration (menu et accès réservé, grades, natures et code de tarif, casernes, grille de taux avec la validation « JE VALIDE », natures archivées dans la saisie) ; profil (identité et caserne, changer de grade et corriger, recalcul des montants, taux d'indemnisation, « Changer le mot de passe » vérifié dans Mailpit, ancienne adresse `/parametres`). Les coefficients étant communs à tous, le test qui en écrit utilise l'année 1850 (ordinateur) ou 1851 (smartphone), sans effet sur aucune activité, puis la nettoie. Les tests d'activités créent leurs comptes et leur attribuent le grade « Sapeur » du seed ; les tests d'administration créent leurs propres comptes administrateurs et un référentiel fictif suffixé, supprimé à la fin, et vérifient la connexion du compte `admin@example.com` : **le seed doit être présent** (`npx supabase db reset`). Première fois : `npx playwright install chromium`. Rapport : `npx playwright show-report`. |

La base des tests RLS est lue dans `SUPABASE_DB_URL`, à défaut
`postgresql://postgres:postgres@127.0.0.1:54322/postgres` (valeur de
`npx supabase status`).

**Réinitialisation du mot de passe** : le parcours complet est testé par
`npm run test:e2e`. Pour le refaire à la main : sur l'écran de connexion,
« Mot de passe oublié », saisir l'e-mail d'un compte local ; ouvrir l'e-mail dans
Mailpit (http://127.0.0.1:54324) et cliquer sur le lien ; choisir un nouveau mot
de passe ; la liste des activités s'affiche. Vérifier ensuite, après déconnexion,
que l'ancien mot de passe est refusé et le nouveau accepté.

## Adresses de l'application

Routage côté navigateur avec React Router (D-013) :

| Adresse | Écran |
| --- | --- |
| `/connexion`, `/mot-de-passe-oublie`, `/nouveau-mot-de-passe` | Authentification |
| `/activites?mois=AAAA-MM&nature=<id>` | Liste des activités d'un mois, filtre facultatif |
| `/activites/nouvelle`, `/activites/<id>` | Saisie, modification |
| `/profil` | Profil : identité et caserne, grade, taux d'indemnisation, compte |
| `/parametres` | Ancienne adresse de l'écran Paramètres : renvoie vers `/profil` |
| `/admin` | Administration : redirige vers `/admin/grades` |
| `/admin/grades`, `/admin/natures`, `/admin/casernes` | Administration des grades, des natures, des casernes |
| `/admin/taux?vue=tarifs&grade=<id>` | Grille de taux, onglet « Tarifs de base » ; avec `grade`, historique du grade |
| `/admin/taux?vue=coefficients&code=<code>` | Grille de taux, onglet « Coefficients » ; avec `code`, historique du code |

Les adresses d'activités, du profil et d'administration sont protégées : sans session,
l'application renvoie vers `/connexion`, puis ramène à l'adresse demandée. Les
adresses `/admin/…` affichent « Accès réservé à l'administrateur » à tout autre
utilisateur (la base refuse de toute façon ses écritures, RLS). En recette et en
production, Cloudflare renvoie `index.html` pour toute adresse (`wrangler.jsonc`,
`wrangler.production.jsonc`, D-048, D-065).

## Environnement de recette

Décision D-048. La recette permet d'utiliser l'application sur un téléphone pendant
les corrections : elle est mise à jour automatiquement à chaque évolution de `main`,
après réussite de tous les contrôles.

**Schéma interactif** : [`docs/architecture-recette.html`](docs/architecture-recette.html)
(à ouvrir dans un navigateur, depuis le dépôt cloné) : briques, flux, secrets et
déroulé d'une mise à jour.

> **Règle** : toute modification de `.github/workflows/recette.yml`, de
> `.github/workflows/controles.yml`, de `wrangler.jsonc`, de `public/_headers` ou des
> secrets et variables de la recette s'accompagne de la mise à jour de
> `docs/architecture-recette.html` et de cette section, dans la même branche.

### Trois environnements

| Environnement | Base Supabase | Interface | Données |
| --- | --- | --- | --- |
| Local | Supabase local (Docker, `npx supabase start`) | `npm run dev` ou `npm run preview` | seed et comptes fictifs (`npx supabase db reset`) |
| Recette | projet Supabase en ligne de recette | Cloudflare Workers : `https://spv-recette.<sous-domaine>.workers.dev` | données fictives saisies à la main, et données réelles du seul porteur pendant l'essai (D-069), **jamais de seed** |
| Production | projet Supabase en ligne de production, séparé de la recette | Cloudflare Workers : `https://spv-production.<sous-domaine>.workers.dev` (adresse provisoire) | données réelles, **jamais de seed** ; voir [Environnement de production](#environnement-de-production) |

### Chaîne de déploiement (`.github/workflows/recette.yml`)

Déclenchée à chaque mise à jour de `main` et à la demande (onglet **Actions** >
**Recette** > **Run workflow**), sauf quand la mise à jour ne touche que de la
documentation : `docs/**`, `CLAUDE.md`, `README.md` et les autres fichiers `*.md`
(filtre `paths-ignore`, D-052). Toute autre modification (code, tests, migrations,
configuration, workflow) la déclenche. Une seule exécution à la fois : une
exécution plus récente annule celle en cours.

1. **Job `controles`** (`.github/workflows/controles.yml`, commun avec la production ;
   aucun secret) : `npm ci`, `npm run lint`, `npm run build`,
   `npm run test` (dont le contrôle du workflow lui-même, `tests/ci/`), Supabase
   local lancé dans le job (`npx supabase start`, puis `npx supabase db reset` pour
   le seed), `npm run test:rls`, navigateur Playwright, `npm run test:e2e`.
   L'adresse et la clé publique utilisées sont celles du Supabase local du job
   (`supabase status`).
2. **Job `deploiement`**, seulement si `controles` réussit : vérification de
   l'empreinte du projet de recette (voir « Garde-fous » de la production),
   `supabase link` puis `supabase db push --remote` (nouvelles migrations seulement,
   jamais le seed ni de remise à zéro), `npm run build` avec l'adresse et la clé
   publique de la recette, `wrangler deploy` (Worker `spv-recette`, configuré par
   `wrangler.jsonc` : fichiers statiques de `dist/`, toute adresse inconnue renvoie
   `index.html`).

Un échec arrête la chaîne : rien n'est publié, la version précédente reste en ligne.
L'intégration Git de Cloudflare n'est pas utilisée (elle publierait sans attendre
les tests). `tests/ci/workflow.test.ts` échoue si le workflow contient
`--include-seed`, un `db reset` distant, un secret dans le job `controles`, un secret
d'un autre environnement ou une valeur de clé en clair.

**Cache** (`public/_headers`, copié dans `dist/`) : `index.html`, le service worker
(`sw.js`, `workbox-*.js`, `registerSW.js`) et le manifeste sont servis en
`no-cache` (le navigateur revérifie à chaque fois) ; les fichiers de `assets/`, dont
le nom change à chaque version, sont gardés un an.

### Secrets et variables de la recette (dépôt GitHub)

Créés par le porteur dans **Settings** > **Secrets and variables** > **Actions**.
Les valeurs ne figurent nulle part dans le dépôt.

| Nom | Type | Utilisé par | Rôle |
| --- | --- | --- | --- |
| `SUPABASE_ACCESS_TOKEN` | secret | job `deploiement` | jeton d'accès personnel Supabase : autorise `supabase link` et `db push` |
| `SUPABASE_DB_PASSWORD` | secret | job `deploiement` | mot de passe de la base de recette, pour appliquer les migrations |
| `SUPABASE_PROJECT_REF` | secret | job `deploiement` | identifiant du projet de recette |
| `CLOUDFLARE_API_TOKEN` | secret | job `deploiement` | jeton Cloudflare limité à la publication de Workers |
| `CLOUDFLARE_ACCOUNT_ID` | secret | job `deploiement` | identifiant du compte Cloudflare |
| `VITE_SUPABASE_URL` | variable (publique) | job `deploiement`, build | adresse de l'API Supabase de recette, incluse dans l'application |
| `VITE_SUPABASE_ANON_KEY` | variable (publique) | job `deploiement`, build | clé publique (publishable) de la recette, incluse dans l'application |

La clé secrète (`service_role` / secret) n'est jamais utilisée, ni dans le
workflow, ni dans l'application. Le détail (fuite, renouvellement) est dans la page
d'architecture.

### Réglages à faire par le porteur dans Supabase (après le premier déploiement)

Dans le tableau de bord du projet de recette :

1. **Authentication** > **URL Configuration** : **Site URL** =
   `https://spv-recette.<sous-domaine>.workers.dev` (l'adresse affichée par le job
   `deploiement`, étape « Publier sur Cloudflare ») ; ajouter la même adresse dans
   **Redirect URLs**. Sans ce réglage, le lien de réinitialisation du mot de passe
   est refusé ou renvoie vers `localhost`. L'application demande toujours un retour
   vers l'adresse du site courant (`window.location.origin`, D-016).
2. **Authentication** > **Sign In / Providers** : désactiver **Allow new users to
   sign up** (inscription publique désactivée en recette, D-048).
3. **Authentication** > **Users** > **Add user** > **Create new user** : créer les
   comptes de test (adresses fictives ou personnelles, mot de passe choisi, « Auto
   Confirm User » coché). Le profil est créé automatiquement avec le rôle `user`.
4. **Promotion administrateur** (D-008) : **SQL Editor** du projet de recette,
   `update profiles set role = 'admin' where id = '<uuid du compte>';` (uuid lu dans
   **Authentication** > **Users**).
5. **Référentiel** : aucun seed en recette. Saisir grades, natures, tarifs de base et
   coefficients depuis l'écran d'administration de l'application.

E-mails : le service d'envoi fourni par Supabase est limité (quelques messages par
heure) et peut n'envoyer qu'aux adresses des membres de l'organisation Supabase ; pour
tester la réinitialisation du mot de passe, utiliser l'adresse du porteur.

### Installer la PWA sur le téléphone

L'installation exige le HTTPS : c'est le cas de l'adresse `workers.dev`.

- **Android (Chrome)** : ouvrir l'adresse de recette, se connecter, puis menu **⋮** >
  **Installer l'application** (ou **Ajouter à l'écran d'accueil**).
- **iPhone (Safari obligatoire)** : ouvrir l'adresse de recette, bouton **Partager**
  > **Sur l'écran d'accueil** > **Ajouter**.

Mises à jour : le service worker (mode `autoUpdate`) télécharge la nouvelle version
en arrière-plan ; elle s'affiche à la réouverture suivante de l'application (la
fermer complètement puis la rouvrir). Les données Supabase ne sont jamais mises en
cache : l'application a besoin du réseau.

### Si le projet Supabase gratuit est mis en pause

Un projet gratuit sans activité pendant une semaine est mis en pause : l'application
affiche des erreurs de connexion et le job `deploiement` échoue à `supabase link`.

1. Tableau de bord Supabase > projet de recette > **Restore project** (les données
   sont conservées ; quelques minutes).
2. Relancer le workflow : **Actions** > **Recette** > **Run workflow** (branche
   `main`), pour appliquer les migrations éventuellement en attente.

### Suivre un déploiement

**Actions** > **Recette** : chaque exécution montre les deux jobs. En cas d'échec
des tests de parcours, le rapport Playwright est joint à l'exécution
(`rapport-playwright`, conservé 7 jours).

## Environnement de production

Décision D-065. La production n'est publiée **que** par une étiquette de version posée
par le porteur sur un commit de `main`, après vérification sur la recette. Une fusion
dans `main` ne publie que la recette. Claude Code ne pose jamais d'étiquette.

Adresse provisoire : https://spv-production.drapierthomas-ozanam.workers.dev.

### Chaîne de publication (`.github/workflows/production.yml`)

Déclenchée uniquement par une étiquette `v*` poussée ; pas de lancement manuel.

1. **Job `etiquette`** : refuse l'étiquette si son commit n'est pas dans `main`, si elle
   ne correspond pas à la version de `package.json` précédée de `v`, ou si elle n'a pas
   la forme `vX.Y.Z` ou `vX.Y.Z-beta.N`.
2. **Job `controles`** : exactement ceux de la recette (`controles.yml`), sans secret.
3. **Job `deploiement`**, seulement si `controles` réussit : vérification de la cible,
   `supabase link`, `supabase db push --remote` (nouvelles migrations seulement, jamais
   le seed), `npm run build` avec l'adresse et la clé publique de la production,
   `wrangler deploy --config wrangler.production.jsonc`.

Une publication en cours n'est jamais annulée par une autre. Si plusieurs étiquettes
sont posées pendant ce temps, GitHub ne garde en attente que la plus récente.

**Garde-fous** (`scripts/ci/gardes-production.ts`, testés par
`tests/ci/production.test.ts`) : avant toute écriture, le job s'arrête si une valeur est
vide, si la référence ou l'adresse est celle de la recette, si l'adresse ne correspond
pas à la référence, ou si une clé secrète a été saisie à la place de la clé publique.
La recette est reconnue par une empreinte (SHA-256) de sa référence : si le projet
Supabase de recette est recréé, le workflow de recette s'arrête et demande de mettre à
jour `EMPREINTE_RECETTE`. Nouvelle empreinte, dans Git Bash :

```bash
printf %s "<référence du projet de recette>" | sha256sum
```

### Secrets et variables de la production

À saisir par le porteur dans **Settings** > **Secrets and variables** > **Actions** du
dépôt GitHub. Les noms sont distincts de ceux de la recette.

| Nom | Type | Où trouver la valeur |
| --- | --- | --- |
| `PROD_SUPABASE_PROJECT_REF` | secret | Supabase, projet de production : **Project Settings** > **General** > identifiant du projet (20 lettres) |
| `PROD_SUPABASE_DB_PASSWORD` | secret | mot de passe de la base, choisi à la création du projet ; s'il est perdu, **Project Settings** > **Database** > **Reset database password** |
| `PROD_VITE_SUPABASE_URL` | variable (publique) | `https://<identifiant du projet>.supabase.co`, sans `/` final |
| `PROD_VITE_SUPABASE_ANON_KEY` | variable (publique) | **Project Settings** > **API Keys** > clé **publishable** (`sb_publishable_…`), jamais la clé secrète |

`SUPABASE_ACCESS_TOKEN`, `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` sont communs
à la recette et à la production. Une fuite de l'un des deux jetons toucherait donc aussi
la production : le révoquer aussitôt.

### Publier une version

1. **Version** : elle est changée dans la branche de la tâche (Claude Code), par
   `npm version 1.0.0-beta.2 --no-git-tag-version`, puis fusionnée dans `main`.
2. **Recette** : attendre la fin du workflow **Recette**, puis vérifier l'application à
   l'adresse de recette (la version est affichée dans **Profil**).
3. **Étiquette** (porteur), sur le dernier commit de `main` :

   ```bash
   git switch main
   git pull
   git tag -a v1.0.0-beta.1 -m "Version 1.0.0-beta.1"
   git push origin v1.0.0-beta.1
   ```

4. **Suivi** : **Actions** > **Production**. En cas d'échec, rien n'est publié et la
   version précédente reste en ligne ; le message d'erreur est affiché en tête de
   l'exécution.
5. **Vérification** : ouvrir l'adresse de production et contrôler la version dans
   **Profil**. Un téléphone déjà installé l'affiche à la réouverture suivante.

**Étiquette refusée ou publication en échec** : si la cause est extérieure au code
(secret manquant, service indisponible), la corriger puis **Re-run failed jobs** dans
l'exécution. Si le code doit changer, fusionner la correction avec un nouveau numéro de
version et poser une nouvelle étiquette. Ne jamais déplacer ni réutiliser une étiquette
déjà publiée.

### Revenir à une version précédente

> **Les migrations ne sont pas annulées.** Revenir en arrière ne change que l'interface :
> la base garde son schéma et ses données. Avant de revenir en arrière, vérifier que
> l'ancienne interface fonctionne avec la base actuelle. Une migration fautive se corrige
> par une nouvelle migration, jamais en modifiant ou en supprimant l'ancienne.

1. **Tout de suite** (interface seulement) : tableau de bord Cloudflare > **Workers &
   Pages** > `spv-production` > **Deployments** > menu **⋯** de la version voulue >
   **Rollback**. Les téléphones reçoivent l'ancienne version à la réouverture suivante.
2. **Durablement** : dans une branche, annuler le changement fautif (`git revert`),
   donner un **nouveau** numéro de version, fusionner, vérifier sur la recette, puis
   poser la nouvelle étiquette. Sans cette étape, la prochaine publication remettrait le
   changement fautif en ligne.

Relancer l'ancienne exécution du workflow ne convient pas : dès qu'une migration a été
ajoutée depuis, `supabase db push` refuse un dépôt plus ancien que la base.

## Sauvegarde et restauration

*(À compléter au jalon 4 : export hebdomadaire `pg_dump`, conservation des 8 dernières
versions, test de restauration sur base vide.)*

## Jalons

- [x] J0 · Socle — 0.1 initialisation ✔ · 0.2 UI + PWA ✔ · 0.3 schéma + RLS ✔ · 0.4 auth + tests ✔
- [ ] J1 · MVP personnel (moteur de calcul et tests d'abord)
- [ ] J2 · Référentiel et administration
- [ ] J3 · Restitutions
- [ ] J4 · Mise en production
- [ ] J5 · Ouverture aux collègues
