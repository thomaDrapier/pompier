# Spécifications des écrans

> Fait foi pour l'interface (cahier des charges section 8). Décrit le fonctionnement de chaque écran (contenu, champs, actions, messages, navigation), pas son apparence (D-014). Rédigé dans le projet Claude, écran par écran, avant le développement de chaque écran.

| | |
|---|---|
| **Version** | 1.6 |
| **Date** | 25/12/2026 |
| **Écrans spécifiés** | Liste des activités, Saisie / modification (J1) ; Profil, Administration › Grades, Natures, Grille de taux (J2) ; Accueil, Astreintes, Rémunération (J3) ; Administration › Casernes (v1.4) |

## 1. Règles communes

- **Niveau de finition :** design provisoire inspiré des maquettes Figma, commun à tous les écrans (D-067) ; mobile first, utilisable à une main (section 5 du cahier des charges). Le design complet viendra après le J5 (D-014).
- **Formats :** dates en français (« ven. 26/06/2026 »), heures sur 24 h, fuseau Europe/Paris ; durées « 3 h 15 » ; montants « 15,50 € ».
- **Hors ligne :** message clair (bandeau existant) ; aucun enregistrement possible ; le formulaire en cours conserve sa saisie.
- **Confirmations :** boîte de dialogue de l'application (composant shadcn/ui), jamais une boîte de dialogue du navigateur.
- **Menu (D-067) :** pas d'en-tête ; chaque écran affiche son titre. Un menu fixe en bas de l'écran, sur téléphone comme sur ordinateur, propose cinq entrées, dans cet ordre : « Accueil », « Activités », « Astreintes », « Rémunération » (affiché « Rémunér. »), « Profil ». L'entrée de l'écran affiché est mise en évidence ; « Profil » le reste sur les adresses `/admin/…`. Le menu ne cache ni contenu ni bouton.
- **Déconnexion et administration :** depuis Profil seulement (5.4 et 5.5). Après une déconnexion, la connexion suivante mène à l'Accueil.
- **Navigation :** un utilisateur non connecté qui ouvre une adresse protégée est renvoyé vers la connexion, puis vers l'adresse demandée après connexion. Après connexion, l'écran d'arrivée est l'Accueil (`/accueil`) ; la racine du site et toute adresse inconnue renvoient vers `/accueil`. Le bouton « retour » du téléphone fonctionne entre les écrans.
- **Administrateur :** profil dont le rôle est `admin` et qui est actif (même règle que la fonction `is_admin()` de la base).
- **Accès réservé :** un utilisateur qui n'est pas administrateur et ouvre une adresse `/admin/…` voit le message « Accès réservé à l'administrateur » et un bouton « Retour aux activités ». Masquer l'accès à l'administration n'est qu'un confort : la protection est assurée par la base (RLS).
- **Messages de réussite :** affichés en haut de l'écran concerné (« Grade ajouté », etc.).
- **Erreur réseau ou serveur :** message ; le formulaire en cours conserve sa saisie.
- **Dates d'effet :** une date est « passée » si elle est antérieure ou égale à la date du jour à Paris ; « future » sinon.
- **Taux :** affichés « 12,00 €/h » ; saisis en euros, 2 décimales au plus, positifs ou nuls (D-027).
- **Détails dépliables :** un toucher sur un chiffre ou une ligne marqué comme dépliable affiche son détail sous lui ; un second toucher le replie.
- **Anomalies :** un chiffre qui inclut des anomalies est mis en évidence comme une anomalie et précisé par « dont N en anomalie » (D-034). Toute anomalie (« Taux manquant », chevauchement d'astreintes, grade ou code de tarif manquant) est présentée en ambre avec une icône d'avertissement, jamais par la couleur seule ; le rouge est réservé aux erreurs et aux suppressions (D-067).
- **Périodes :** semaine ISO (lundi à dimanche) et mois calendaire, en heure de Paris. La vue et la période choisies sont conservées dans l'adresse ; une valeur invalide est ignorée (période en cours).
- **Ventilation (D-033) :** les durées d'astreinte sont réparties sur chaque période traversée ; les montants, et toute autre activité, sont rattachés à la période de début. Une astreinte à cheval sur deux périodes porte la mention « à cheval ».
- **Totaux :** montants : activités au statut « ok » (D-011) ; durées d'astreinte : statuts « ok » et « taux manquant » (D-035) ; nombre d'interventions : toutes (D-034).
- **Catégories de rémunération :** « Astreintes » (natures « est une astreinte »), « Interventions » (natures « est une intervention »), « Autres activités » (toutes les autres natures).

## 2. Liste des activités — `/activites`

**Objectif :** consulter les activités d'un mois et leurs montants, et accéder à la saisie.

**Contenu :**
- **Période :** mois en cours par défaut ; boutons « mois précédent » et « mois suivant ». Une activité appartient au mois où elle commence (règle provisoire, D-015).
- **Filtre par nature :** « Toutes » par défaut, puis chaque nature (D-060). Une valeur inconnue dans l'adresse est ignorée.
- Le mois et le filtre affichés sont conservés par le bouton retour et au retour d'un autre écran.
- **Totaux du mois** (règles « Totaux » et « Ventilation » de la section 1) : montant total ; astreinte nette totale, qui compte les astreintes en « taux manquant » (D-035) ; nombre d'interventions (règle « Anomalies » de la section 1) ; nombre d'activités par nature.
- **Bandeau d'anomalie**, s'il y en a au moins une : « N activité(s) non comptée(s) : taux manquant (x), chevauchement d'astreintes (y) ».
- Les totaux et le bandeau d'anomalie portent toujours sur le mois entier ; le filtre par nature ne s'applique qu'aux lignes.
- Les messages « Activité enregistrée » et « Activité supprimée » s'affichent en haut de la liste.
- **Une ligne par activité**, la plus récente en premier :
  - date, heure de début et heure de fin (avec la date de fin si elle diffère de la date de début) ;
  - nature ;
  - durée retenue ; pour une astreinte, détail « déclarée · déduite · nette » ;
  - montant, ou « — » si l'activité est en anomalie ;
  - étiquette « Taux manquant » ou « Chevauchement d'astreintes » le cas échéant.
- Les lignes d'intervention portent l'étiquette « Intervention ».

**Actions :**
- Toucher une ligne : ouvre `/activites/:id` (modification).
- Bouton « Nouvelle activité », toujours visible et accessible au pouce : ouvre `/activites/nouvelle`.

**États :** chargement ; erreur de chargement (message et bouton « Réessayer ») ; mois vide (« Aucune activité ce mois-ci » et bouton de saisie).

## 3. Saisie / modification — `/activites/nouvelle` et `/activites/:id`

**Objectif :** enregistrer une activité en moins de 15 secondes.

**Champs :**

| Champ | Obligatoire | Valeur par défaut (création) |
|---|---|---|
| Nature | oui | nature de l'activité la plus récemment créée par l'utilisateur ; à défaut, la première nature active |
| Début (date et heure) | oui | maintenant, arrondi au quart d'heure le plus proche ; à égale distance, arrondi vers le haut |
| Fin (date et heure) | oui | date de fin préremplie avec la date de début, heure de fin vide |
| Note | non | vide, champ masqué derrière le lien « Ajouter une note » |

- Seules les natures actives sont proposées à la création. En modification, si la nature de l'activité est archivée, elle reste affichée, signalée « Archivée », et peut être conservée (D-018).
- Début et fin : chacun en deux champs natifs du téléphone, date et heure.
- **Fin au lendemain :** tant que l'utilisateur n'a pas modifié lui-même la date de fin, elle suit la date de début, et passe au lendemain si l'heure de fin saisie est inférieure ou égale à l'heure de début (astreinte de nuit). La durée en direct rend ce passage visible.
- En modification, les champs sont préremplis avec les valeurs de l'activité.
- **Durée en direct** sous les champs dès que début et fin sont renseignés (« Durée : 13 h 00 »), calculée sur les instants réels, donc juste au changement d'heure.

**Contrôles à l'enregistrement :**

| Cas | Comportement |
|---|---|
| Champ obligatoire vide | Bloquant : le champ concerné est signalé. |
| Fin ≤ début | Bloquant : « La fin doit être après le début. » |
| Astreinte qui chevauche une autre astreinte (D-010) | Bloquant : « Cette astreinte chevauche celle du [date, heures]. » Si l'autre astreinte n'est connue que par l'erreur de la base : « Cette astreinte chevauche une autre astreinte. » |
| Doublon exact (même début, fin et nature) | Avertissement : « Une activité identique existe déjà. » Choix : « Enregistrer quand même » / « Annuler ». |
| Chevauchement entre deux activités qui ne sont pas des astreintes | Avertissement : « Cette activité chevauche [nature, date, heures]. » Choix : « Enregistrer quand même » / « Annuler ». |

Le chevauchement d'une activité avec une astreinte est normal et ne déclenche aucun message.

- **Chevauchement avec plusieurs activités :** l'avertissement nomme la première par ordre de début, suivie de « et N autre(s) ».
- **Astreinte déjà en anomalie « chevauchement d'astreintes » :** l'enregistrement reste bloqué tant que le chevauchement subsiste ; la modification des horaires qui le supprime et la suppression restent possibles.
- **Activité introuvable** (adresse d'une activité supprimée ou inaccessible) : message « Activité introuvable » et bouton de retour à la liste.

**Actions :**
- **Enregistrer :** retour à la liste, sur le mois de l'activité, et message « Activité enregistrée ».
- **Annuler :** retour à la liste sans enregistrer.
- **Supprimer** (modification uniquement) : confirmation « Supprimer cette activité ? », puis retour à la liste et message « Activité supprimée ».
- **Erreur réseau ou serveur :** message ; la saisie est conservée.

## 4. Écrans existants (J0)

Connexion, mot de passe oublié, nouveau mot de passe : fonctionnement inchangé ; ils reçoivent chacun une adresse propre. Le lien de réinitialisation reçu par e-mail doit continuer à fonctionner.

## 5. Profil — `/profil`

**Objectif :** consulter et tenir à jour son identité et son grade ; connaître son taux d'indemnisation ; gérer son compte. L'ancienne adresse `/parametres` renvoie vers `/profil`.

**5.1 Identité**
- Prénom, nom, caserne : affichés ; bouton « Modifier ». Prénom et nom : texte, obligatoires, espaces de début et de fin retirés, 100 caractères au plus. Caserne : liste des casernes actives ; une caserne archivée déjà choisie reste affichée, signalée « Archivée », et peut être conservée.
- Champ vide : signalé. Message : « Profil enregistré ».
- Tant que ces informations manquent : « Complétez votre profil. »
- E-mail : lecture seule.

**5.2 Mon grade (D-056)**
- Grade actuel et sa date d'effet : « Caporal depuis le 01/03/2025 ». Changement programmé éventuel : « Sergent à partir du 01/01/2027 ». Sans grade : « Aucun grade renseigné : vos montants ne peuvent pas être calculés. » et bouton « Renseigner mon grade » (même formulaire que « Changer de grade »).
- **Changer de grade** (action principale) : grade (grades actifs) et date d'effet (date du jour par défaut), obligatoires. La date doit être postérieure à la date du dernier changement : « La date doit être postérieure au JJ/MM/AAAA. » Date passée : confirmation « Les montants de vos activités à partir du JJ/MM/AAAA seront recalculés. » (D-021). Message : « Grade enregistré ».
- **Corriger** (action secondaire, discrète) : à l'ouverture, avertissement « N'utilisez cette option que si vous vous êtes trompé en saisissant votre grade. Pour une promotion, utilisez « Changer de grade ». » ; puis grade et date d'effet du dernier changement, modifiables. Même contrôle de date par rapport au changement précédent ; même confirmation si la date d'effet, ancienne ou nouvelle, est passée. Message : « Grade corrigé ».
- Une seule ligne par date d'effet (D-028) : « Un grade est déjà enregistré à cette date. »
- L'historique n'est pas affiché.

**5.3 Taux d'indemnisation**
- « Taux d'indemnisation : 10,00 €/h » : tarif de base du grade actuel, en vigueur à la date du jour. Sans grade ou sans tarif : « Non disponible ».
- Aucun coefficient ni taux par type d'activité (D-057).

**5.4 Compte**
- « Changer le mot de passe » : envoie le lien de réinitialisation (mécanisme existant) ; message « Un lien de réinitialisation vous a été envoyé par e-mail. »
- « Exporter mes données » (J4, non développé à ce stade).
- « Se déconnecter » : seul endroit de l'application où l'on se déconnecte (D-067).
- Version de l'application, en bas de l'écran.

**5.5 Administration (administrateur uniquement, D-067)**
- Carte « Administration », affichée au-dessus de « Compte » : ouvre `/admin`. Elle n'apparaît jamais pour un autre utilisateur.

## 6. Administration (administrateur uniquement)

**6.1 Règles communes à l'administration**
- Adresses : `/admin` redirige vers `/admin/grades` ; quatre onglets : Grades (`/admin/grades`), Natures (`/admin/natures`), Casernes (`/admin/casernes`), Grille de taux (`/admin/taux`).
- Les éléments archivés restent visibles, signalés « Archivé(e) », et peuvent être réactivés (D-018).
- Archiver et réactiver se font sans confirmation (aucun effet sur le calcul, D-018).
- La suppression est toujours proposée, avec confirmation. Si l'élément a déjà servi, la base la refuse et un message invite à l'archiver (D-018). L'application ne cherche pas à savoir à l'avance si un élément a servi, car l'administrateur ne peut pas lire les données des autres utilisateurs (RLS), sauf pour le mode de calcul des natures (6.3).

**6.2 Grades — `/admin/grades`**
- **Liste :** grades actifs triés par ordre hiérarchique, puis grades archivés ; libellé et ordre.
- **Ajouter :** libellé (obligatoire, unique sans distinction de casse, D-024) et ordre (nombre entier, obligatoire). Le grade est actif dès sa création.
- **Modifier :** libellé et ordre, à tout moment.
- **Archiver / Réactiver.**
- **Supprimer :** confirmation « Supprimer ce grade ? » ; refus de la base : « Ce grade a déjà servi : archivez-le plutôt. »
- **Messages :** « Grade ajouté », « Grade modifié », « Grade supprimé », « Un grade porte déjà ce libellé. »

**6.3 Natures — `/admin/natures`**
- **Liste :** natures actives triées par ordre d'affichage, puis natures archivées ; libellé, code et mode de calcul : « Astreinte », « Intervention » ou « Taux fixe · <code de tarif> ». Une nature à taux fixe sans code de tarif est signalée « Taux fixe · code de tarif manquant », mise en évidence comme une anomalie.
- **Ajouter :** libellé (obligatoire, unique sans distinction de casse, D-026), code (obligatoire, unique sans distinction de casse, D-023), ordre (entier, obligatoire), cases « Est une astreinte » et « Est une intervention », code de tarif (liste A, B, C, D, sans valeur présélectionnée). La nature est active dès sa création.
- **Code de tarif (D-041, D-054) :** affiché seulement si aucune des deux cases n'est cochée ; il est alors obligatoire (« Choisissez un code de tarif. »). Cocher une case masque le champ et la nature est enregistrée sans code ; décocher la case réaffiche le champ, vide.
- **Astreinte ou intervention :** les deux cases s'excluent : cocher l'une grise l'autre, avec « Une nature ne peut pas être à la fois une astreinte et une intervention. » ; même message si la base refuse (D-032).
- **Modifier :** libellé, code et ordre à tout moment (D-023). Les deux cases et le code de tarif ne sont modifiables que si aucune activité, de quelque utilisateur que ce soit, n'utilise la nature (D-022, D-050) ; sinon ils sont grisés et gardent leur valeur, avec une seule explication : « Cette nature a déjà été utilisée. Pour changer son mode de calcul, créez une nouvelle nature et archivez celle-ci. » Grisés pendant la vérification ; refus de la base : grisés après relecture, même explication.
- **Nature utilisée sans code de tarif (D-054) :** code vide et verrouillé, « taux manquant » ; l'enregistrement du libellé, du code ou de l'ordre n'exige pas de code de tarif.
- **Archiver / Réactiver ; Supprimer :** inchangés (confirmation « Supprimer cette nature ? » ; refus : « Cette nature a déjà servi : archivez-la plutôt. »).
- **Messages :** « Nature ajoutée », « Nature modifiée », « Nature supprimée », « Une nature porte déjà ce libellé. », « Une nature porte déjà ce code. », « Choisissez un code de tarif. »

**6.4 Grille de taux — `/admin/taux`**
Deux onglets, conservés dans l'adresse (`?vue=tarifs` par défaut, `?vue=coefficients`) ; valeur inconnue ignorée.

**Onglet « Tarifs de base » (D-041)**
- Une ligne par grade (actifs par ordre hiérarchique, puis archivés, signalés) : tarif en vigueur aujourd'hui et sa date d'effet (« 10,00 €/h depuis le 01/01/2026 »), prochain tarif s'il existe (« 10,50 €/h à partir du 01/01/2027 »), ou « Aucun tarif ».
- Toucher une ligne ouvre l'historique du grade : de la plus récente à la plus ancienne, lignes marquées « À venir », « En vigueur » ou « Passé ».
- « Nouvelle ligne » (action principale, D-019) : grade prérempli, montant en €/h (2 décimales au plus, positif ou nul, virgule ou point), date d'effet ; obligatoires. « Corriger » (montant, date d'effet) et « Supprimer » sur chaque ligne de l'historique.

**Onglet « Coefficients » (D-041)**
- Une ligne par code, ordre A, B, C, D, ASTREINTE, avec sa description : A « Interventions de jour (7 h – 22 h), jour ordinaire ; natures à taux fixe de code A » ; B « Interventions de nuit (22 h – 7 h) » ; C « Interventions de jour, dimanche et jours fériés » ; D « Natures à taux fixe de code D » ; ASTREINTE « Astreintes (durée nette) ». Coefficient en vigueur sans zéros inutiles (« 1,5 », « 0,09 ») et sa date d'effet, prochain coefficient éventuel, ou « Aucun coefficient ».
- Historique et actions comme pour les tarifs de base ; coefficient positif ou nul, 4 décimales au plus, virgule ou point.

**Validation renforcée (D-055)** — pour Nouvelle ligne, Corriger et Supprimer, dans les deux onglets :
- Boîte de confirmation avec un récapitulatif : élément (grade ou code), ancienne valeur → nouvelle valeur (ou valeur supprimée), date d'effet ; si la date d'effet (ancienne ou nouvelle) est passée : « Les montants des activités à partir du JJ/MM/AAAA seront recalculés. » (D-020) ; pour une suppression : « Les activités concernées reprendront la valeur précédente, ou passeront en « taux manquant ». »
- Champ « Tapez JE VALIDE pour confirmer » ; bouton « Valider » inactif tant que la saisie ne correspond pas (sans distinction de casse, espaces de début et de fin ignorés) ; « Annuler » ferme sans rien enregistrer.
- Messages génériques : l'application ne dénombre pas les activités concernées (RLS, D-019).
- Messages : « Tarif ajouté », « Tarif corrigé », « Tarif supprimé », « Coefficient ajouté », « Coefficient corrigé », « Coefficient supprimé », « Un tarif de base existe déjà pour ce grade à cette date d'effet. », « Un coefficient existe déjà pour ce code à cette date d'effet. », « La valeur doit être positive ou nulle. »

**6.5 Casernes — `/admin/casernes` (D-057)**
- **Liste :** casernes actives par ordre, puis archivées ; libellé et ordre.
- **Ajouter :** libellé (obligatoire, unique sans distinction de casse, actives comme archivées) et ordre (entier, obligatoire). Active dès sa création.
- **Modifier :** libellé et ordre, à tout moment. **Archiver / Réactiver :** une caserne archivée n'est plus proposée dans le profil.
- **Supprimer :** confirmation « Supprimer cette caserne ? » ; refus de la base : « Cette caserne a déjà servi : archivez-la plutôt. »
- **Messages :** « Caserne ajoutée », « Caserne modifiée », « Caserne supprimée », « Une caserne porte déjà ce libellé. »

## 7. Accueil — `/accueil`

**Objectif :** voir l'essentiel du mois en cours et saisir rapidement.

**Contenu** (mois en cours, heure de Paris, sans navigation entre les mois), dans cet ordre : la rémunération en grand ; dessous, côte à côte, l'astreinte nette et les interventions ; puis les bandeaux (D-067).
- **Rémunération totale** (activités « ok »). Dépliable : trois lignes « Astreintes », « Interventions », « Autres activités », avec leur montant ; chacune dépliable par nature (montant et nombre d'activités).
- **Astreinte nette du mois** (part des heures qui se déroule dans le mois, D-033). Toucher : ouvre l'écran Astreintes, vue Mois, sur le mois en cours.
- **Interventions :** nombre total (règle « Anomalies ») et durée réelle totale, interventions en « taux manquant » comprises, rattachées au mois où elles commencent : « 5 · 4 h 30 » (D-059). Pas de détail dépliable (D-060). Mois sans intervention : « 0 · 0 h 00 ».
- Bandeau d'anomalie, s'il y en a : « N activité(s) non comptée(s) : taux manquant (x), chevauchement d'astreintes (y) ».
- Si une astreinte du mois déborde sur un mois voisin : « N astreinte(s) à cheval sur deux mois : heures réparties, montant compté sur le mois de début. »
- Sans grade en vigueur : « Renseignez votre grade dans votre profil pour calculer vos montants. », avec un lien vers `/profil`.
- Mois sans activité : chiffres à zéro et « Aucune activité ce mois-ci. »

**Actions :** bouton « Nouvelle activité », toujours visible et accessible au pouce ; lien « Voir les activités du mois » vers `/activites`.

## 8. Astreintes — `/astreintes`

**Objectif :** consulter les durées d'astreinte déclarée, déduite et nette.

**Vues :** « Semaine » (par défaut) et « Mois », avec navigation « précédent / suivant ».
- **Semaine :** une ligne par jour, du lundi au dimanche.
- **Mois :** une ligne par semaine ISO, limitée à la part de la semaine comprise dans le mois.

**Contenu :**
- Totaux de la période : déclarée · déduite · nette (« 14 h · 1 h 30 · 12 h 30 »), avec un détail par nature d'astreinte s'il y en a plusieurs.
- Chaque ligne affiche ses trois durées. En vue Semaine, toucher un jour déplie ses astreintes (horaires, durées de la part du jour, mention « à cheval » le cas échéant) avec un lien vers leur modification (`/activites/:id`).
- Totaux : astreintes « ok » et « taux manquant » (D-035) ; les astreintes en « chevauchement d'astreintes » sont exclues, avec le bandeau d'anomalie.
- Période sans astreinte : durées à zéro et « Aucune astreinte sur cette période. »

## 9. Rémunération — `/remuneration`

**Objectif :** consulter la rémunération par activité, par semaine, par mois et son historique.

**Vues :** « Semaine », « Mois » (par défaut) et « Historique », avec navigation « précédent / suivant ».

**9.1 Semaine (ISO)**
- Total de la semaine ; détail dépliable par catégorie puis par nature (comme l'accueil).
- Liste des activités qui commencent dans la semaine : date, horaires, nature, montant, ou « — » avec l'étiquette d'anomalie. Toucher : ouvre `/activites/:id`.

**9.2 Mois**
- Total du mois et comparaison au mois précédent : écart en euros et en pourcentage (« +42,50 € (+8 %) par rapport à octobre ») ; pourcentage remplacé par « — » si le mois précédent vaut 0 €.
- Détail dépliable par catégorie puis par nature.
- Une ligne par semaine ISO (part comprise dans le mois), avec son montant.

**9.3 Historique**
- Deux modes : « 12 derniers mois » (par défaut, du mois en cours en remontant ; « précédent » recule de 12 mois) et « Année civile » (janvier à décembre, navigation d'une année à l'autre ; mois futurs vides ; total annuel affiché).
- Graphique en barres (Recharts) : un mois par barre, découpée en « Astreintes », « Interventions », « Autres activités », avec une légende.
- Tableau : mois, total, écart avec le mois précédent. Toucher un mois : ouvre la vue Mois correspondante.

**Règles de l'écran :**
- Montants des activités « ok » uniquement (D-011), bandeau d'anomalie.
- Montants rattachés à la période de début (D-033) ; une astreinte à cheval porte la mention « montant compté sur la période de début ».
- Sous chaque total : « Montants indicatifs, calculés à partir du référentiel. »

## 10. Historique

| Version | Date | Modifications |
|---|---|---|
| 1.0 | 14/11/2026 | Première version : règles communes, liste des activités, saisie / modification (J1). |
| 1.1 | 14/11/2026 | Précisions issues du plan de l'étape 1.2b : en-tête, conservation du mois et du filtre, totaux non filtrés, messages, champs date et heure séparés, valeurs par défaut (nature, arrondi, fin au lendemain), chevauchements multiples, astreinte en anomalie, activité introuvable. |
| 1.2 | 17/11/2026 | Écrans du J2 : menu de navigation et accès réservé, Paramètres, Administration (Grades, Natures, Grille de taux) ; natures archivées dans la saisie. Décisions D-017 à D-028. |
| 1.3 | 17/11/2026 | Écrans du J3 : Accueil (écran d'arrivée), Astreintes, Rémunération (semaine, mois, historique 12 mois glissants et année civile) ; menu complété ; règles communes (détails dépliables, anomalies, périodes, ventilation, totaux, catégories) ; interventions dans la liste ; case « Est une intervention ». Décisions D-032 à D-035. |
| 1.4 | 11/12/2026 | Paramètres devient Profil (`/profil`, ancienne adresse renvoyée) : identité et caserne, un seul grade visible (changer de grade, corriger), taux d'indemnisation, compte. Administration : Natures (mode de calcul, code de tarif obligatoire pour une nature à taux fixe, verrou commun), Grille de taux (tarifs de base et coefficients, validation renforcée « JE VALIDE »), nouvel onglet Casernes. Décisions D-050, D-054 à D-057. |
| 1.5 | 11/12/2026 | Accueil : durée réelle des interventions, détail par nature d'intervention retiré ; liste des activités : filtre « Interventions » retiré. Décisions D-059 et D-060. |
| 1.6 | 25/12/2026 | Design provisoire : menu en bas de l'écran, déconnexion et accès à l'administration depuis Profil, anomalies en ambre, ordre des cartes de l'Accueil. Décision D-067. |
