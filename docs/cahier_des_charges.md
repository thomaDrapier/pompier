# Cahier des charges — Application PWA de suivi des activités et indemnités des sapeurs-pompiers volontaires

> Saisie minimaliste · calcul automatique des astreintes · rémunération par grade et par nature

| | |
|---|---|
| **Version** | 1.33 |
| **Date** | 26/12/2026 |
| **Statut** | Brouillon à valider |
| **Statut du porteur** | Sapeur-pompier volontaire (SPV) |
| **Destinataire** | Projet de développement (projet Claude et Claude Code) |

> Les montants affichés par l'application sont indicatifs et ne remplacent pas les relevés officiels du SDIS.

**Ce document est la source de référence unique** pour les règles métier, le modèle de données et la stack. Il est complété par le journal des décisions (`docs/decisions.md`), par le fichier d'avancement (`docs/avancement.md`) et par les spécifications des écrans. Toute modification passe par une branche `docs/…` (voir section 12).

## Sommaire

1. Contexte et objectif
2. Périmètre et utilisateurs
3. Besoins fonctionnels
4. Améliorations proposées (hors MVP)
5. Exigences non fonctionnelles
6. Architecture et stack
7. Modèle de données
8. Écrans principaux
9. Critères d'acceptation et tests
10. Plan de livraison
11. Points ouverts à valider
12. Consignes pour l'équipe de développement
13. Historique des versions

---

## 1. Contexte et objectif

Un sapeur-pompier volontaire (SPV) enchaîne des activités de natures différentes (astreintes, interventions, gardes, manœuvres, tâches administratives…), chacune indemnisée selon un taux qui dépend de sa nature et du grade. Le suivi est aujourd'hui fastidieux et peu lisible, notamment pour les astreintes, dont la durée effective doit tenir compte des interventions réalisées pendant leur déroulement.

**Objectif final :** déployer une application web progressive (PWA) installable sur smartphone, qui permet de saisir ses activités en quelques secondes et de visualiser ses heures et ses indemnités calculées automatiquement.

**Principes directeurs :**

- Saisie minimaliste : début, fin, nature. Tout le reste est calculé.
- Calculs fiables, transparents et testés (c'est le cœur de la valeur de l'application).
- Architecture multi-utilisateurs dès la conception, même si l'usage initial est personnel.
- Un référentiel unique et commun : aucun utilisateur ne peut modifier un taux.
- Coûts d'hébergement nuls ou quasi nuls à terme.

*Figure 1 — Vue d'ensemble : de la saisie aux restitutions (l'utilisateur ne renseigne que l'étape 1, tout le reste est calculé)*

```mermaid
flowchart LR
    A["<b>1. Saisie</b><br/>Début · fin · nature<br/>(quelques secondes)"] --> B["<b>2. Moteur de calcul</b><br/>Déduction des astreintes<br/>Résolution des taux"]
    B --> C["<b>3. Restitutions</b><br/>Interventions · astreintes<br/>Semaine · mois"]
    style A fill:#DCE8F4,stroke:#1F4E79,stroke-width:2px
```

## 2. Périmètre et utilisateurs

**Phase 1 :** un seul utilisateur (le porteur du projet), qui est aussi administrateur.
**Phase 2 :** quelques collègues du même SDIS.

| Rôle | Droits |
|---|---|
| Utilisateur | Gère ses propres activités et son grade (avec historique), consulte ses statistiques et, en lecture seule, les taux de son grade. Ne peut modifier aucun taux. Ne voit jamais les données des autres utilisateurs. |
| Administrateur (unique) | Gère le référentiel unique : grades, natures d'activité, taux avec dates d'effet. Seul à pouvoir modifier un taux. Gère les comptes utilisateurs (création, désactivation). |

**Hors périmètre (v1) :** fonctionnement hors-ligne, saisie par chronomètre en direct, intégration avec les logiciels officiels du SDIS, fiches de paie ou déclarations fiscales, application native iOS/Android.

## 3. Besoins fonctionnels

### 3.1 Authentification et comptes

- Connexion par e-mail + mot de passe (ou lien magique par e-mail). Option ultérieure : connexion via un fournisseur externe.
- Session persistante sur mobile (pas de reconnexion à chaque ouverture).
- Réinitialisation du mot de passe.
- Isolation stricte des données par utilisateur (voir exigences de sécurité).

### 3.2 Saisie d'une activité

**Champs obligatoires :** date/heure de début, date/heure de fin, nature de l'activité (choisie dans la liste fixe du référentiel). Un champ « note » facultatif peut être ajouté (non affiché par défaut pour garder la saisie minimaliste).

**Règles de validation :**

- La fin doit être postérieure au début.
- Une activité peut s'étendre sur plusieurs jours (passage de minuit) ; une astreinte peut durer plusieurs jours.
- Les activités sont enregistrées avec le fuseau Europe/Paris ; le changement d'heure été/hiver doit être géré correctement (une astreinte de nuit lors du changement d'heure dure 1 h de plus ou de moins).
- Doublon exact (même début, fin, nature) : avertissement avant enregistrement.
- Chevauchement entre deux activités qui ne sont pas des astreintes : avertissement non bloquant, à confirmer. Le chevauchement avec une astreinte est normal et attendu.
- Chevauchement entre deux astreintes : interdit, la saisie est refusée. Deux astreintes contiguës (fin de l'une = début de l'autre) sont autorisées. Ce contrôle est aussi appliqué dans la base (D-010).
- Modification et suppression possibles à tout moment ; tous les calculs sont alors mis à jour.

**Ergonomie :** formulaire en un seul écran, valeurs par défaut intelligentes (date du jour, dernière nature utilisée, heure de début pré-remplie à l'heure courante arrondie), sélecteurs de date et d'heure natifs mobiles.

### 3.3 Natures d'activité

Liste fixe, gérée uniquement par l'administrateur dans le référentiel. Liste initiale proposée (à valider) : astreinte, intervention (une seule nature, D-060), manœuvre, formation, administratif. L'application ne gère pas les gardes : aucune nature de type « garde » (D-042). Chaque nature possède :

- un libellé obligatoire et unique (sans distinction de casse, D-026) et un code court, obligatoire, unique (sans distinction de casse) et modifiable à tout moment ; le code est purement informatif : aucune règle ne s'appuie sur sa valeur (D-023) ;
- un indicateur « est une astreinte » (c'est lui qui déclenche la règle de déduction). Il n'est modifiable que tant qu'aucune activité n'utilise la nature ; il est ensuite verrouillé, dans l'interface et dans la base. Pour changer de comportement, on crée une nouvelle nature et on archive l'ancienne (D-022) ;
- un indicateur « est une intervention », qui sert aux restitutions (comptage et mise en avant des interventions) et détermine le mode de calcul « intervention » (D-041) ; il ne peut pas être coché avec « est une astreinte ». Comme « est une astreinte », il n'est modifiable que tant qu'aucune activité, de quelque utilisateur que ce soit, n'utilise la nature ; il est ensuite verrouillé, dans l'interface et dans la base (D-050). ;
- un mode de calcul, qui découle des indicateurs (D-041) : « astreinte » si la nature est une astreinte, « intervention » si elle est une intervention, sinon « taux fixe ». Une nature à taux fixe porte un code de tarif (`code_tarif`, parmi A, B, C et D) choisi par l'administrateur, par exemple D pour les manœuvres, les stages et les tâches administratives, A pour un formateur (règlement intérieur, p. 41 et 42) ; une astreinte ou une intervention n'a pas de code de tarif. Le code de tarif est obligatoire à l'enregistrement d'une nature à taux fixe ; ce contrôle est fait dans l'interface (D-054). Une nature à taux fixe déjà utilisée sans code de tarif reste en « taux manquant ». Le code de tarif est verrouillé de la même façon, dans l'interface et dans la base, dès qu'une activité utilise la nature (D-050). Pour changer le calcul d'une nature utilisée, on crée une nouvelle nature et on archive l'ancienne (D-018) ; les activités existantes et leurs montants restent inchangés. Le calcul de chaque mode est décrit en 3.5 ;
- un indicateur « actif / archivé » : une nature archivée n'est plus proposée à la saisie d'une nouvelle activité, mais reste visible dans l'historique, conservable en modification d'une activité existante et calculée normalement (D-018).

### 3.4 Règle de calcul des heures d'astreinte

**La durée nette d'astreinte est la durée des astreintes moins la durée de toutes les autres activités, quelle que soit leur nature, qui se déroulent pendant les astreintes.**

**Formulation rigoureuse :** soit A l'union des plages d'astreinte et B l'union des plages de toutes les autres activités, la plage d'une intervention étant sa plage payée [début, fin payée] (3.5, D-045) et celle des autres natures leur plage réelle. Durée nette d'astreinte = durée de (A privé de B). Utiliser l'union des plages évite de déduire deux fois un même créneau lorsque deux activités se recouvrent. Deux astreintes ne pouvant pas se chevaucher (3.2), la durée nette de chaque astreinte est sa plage privée de B, et la durée nette totale est la somme des durées nettes des astreintes. Une astreinte en chevauchement avec une autre astreinte, si une telle donnée existe malgré le contrôle, est signalée « chevauchement d'astreintes » et exclue des totaux, avec une alerte visible. Durées en centièmes d'heure (D-046) : la durée déclarée et chaque morceau continu de la partie déduite sont arrondis au centième d'heure le plus proche ; durée nette = max(0, déclarée − somme des morceaux déduits).

*Figure 2 — Exemple de référence du 26/06/2026 : astreinte 08h00–12h00, intervention 08h00–08h45 payée jusqu'à 09h00, astreinte nette 3 h 00*

```mermaid
gantt
    dateFormat HH:mm
    axisFormat %H:%M
    section Astreinte déclarée
    08h00–12h00 · 4 h 00        :a1, 08:00, 12:00
    section Activité pendant l'astreinte
    Intervention · payée 1 h 00 :crit, i1, 08:00, 09:00
    section Astreinte nette
    09h00–12h00 · 3 h 00        :done, n1, 09:00, 12:00
```

**Cas limites à couvrir par des tests automatisés :**

- activité qui commence avant l'astreinte et se termine pendant (seule la partie commune est déduite) ;
- activité qui dépasse la fin de l'astreinte ;
- plusieurs activités dans une même astreinte, avec ou sans chevauchement entre elles ;
- astreinte sur plusieurs jours ;
- astreinte intégralement consommée par une intervention (durée nette = 0) ;
- astreinte à cheval sur le changement d'heure ;
- deux astreintes contiguës (autorisées, aucune déduction mutuelle) ;
- deux astreintes qui se chevauchent (anomalie signalée, exclues des totaux) ;
- intervention dont la plage payée dépasse la fin de l'astreinte (seule la partie commune est déduite) ;
- intervention dont la plage réelle finit avant l'astreinte mais dont la plage payée y entre ;
- intervention à cheval sur deux astreintes séparées par un intervalle (chaque partie commune arrondie au centième).

### 3.5 Calcul de la rémunération

**Source des règles (D-040) :** le règlement intérieur du SDIS du Nord, édition février 2014 (section VII, p. 40 à 42), est la seule référence pour la rémunération. Le tarif de base par grade et le taux d'astreinte, qu'il ne chiffre pas, sont saisis par l'administrateur dans le référentiel (3.6, D-041), jamais codés en dur.

**Principe :** chaque montant est le produit d'une durée (en heures), du tarif de base horaire du grade de l'utilisateur et du coefficient d'un code de tarif (A, B, C, D ou ASTREINTE, 3.6). Le calcul dépend du mode de calcul de la nature (3.3).

**Interventions (mode « intervention », règlement p. 40, art. 23 et 24) :**

- **Tarifs :** tarif A (coefficient du code A) de 7 h à 22 h ; tarif B de 22 h à 7 h, tous les jours ; tarif C de 7 h à 22 h le dimanche et les jours fériés. Pas de cumul : la nuit relève toujours du tarif B, y compris un dimanche ou un jour férié.
- **Durée payée :** la première heure est due ; au-delà, tout quart d'heure commencé est dû. Durée payée = max(60 min, durée réelle arrondie au quart d'heure supérieur).
- **Fin payée et découpage (D-044) :** fin payée = début + durée payée. La plage [début, fin payée] est découpée aux limites 7 h et 22 h, chaque tranche étant payée à son tarif ; le jour (dimanche, jour férié) s'apprécie pour chaque tranche, en heure de Paris. Le temps ajouté est donc payé au tarif de la tranche où il tombe.
- **Arrondi des interventions (D-044) :** les minutes sont regroupées par code de tarif ; la durée de chaque code est convertie en centièmes d'heure arrondis au plus proche ; le montant de chaque code (centièmes × tarif de base × coefficient) est arrondi au centime le plus proche (demi vers le haut) ; le montant de l'intervention est la somme des montants des codes.
- Les durées affichées restent les durées réelles ; la déduction sur les astreintes (3.4) utilise la plage payée (D-045).
- Réengagement : aucune règle particulière, chaque intervention a sa propre première heure due (D-044).

**Astreintes (mode « astreinte », règlement p. 40, art. 25) :** montant = durée nette en centièmes d'heure (3.4, D-046) × tarif de base × coefficient ASTREINTE, arrondi au centime le plus proche (demi vers le haut), tous les jours, sans majoration. La durée utilisée est la durée nette, et non la durée déclarée.

**Autres natures (mode « taux fixe ») :** durée payée = durée réelle convertie en centièmes d'heure, arrondie au plus proche (D-051, même règle que D-044 et D-046) ; montant = centièmes × tarif de base × coefficient du code de tarif choisi pour la nature (par exemple D pour les manœuvres, les stages et les tâches administratives ; A pour un formateur, règlement p. 41 et 42), arrondi au centime le plus proche (demi vers le haut). À revérifier sur le premier état des indemnités du SDIS qui comportera une ligne de taux fixe.

**Jours fériés :** les 11 jours fériés légaux nationaux, calculés pour chaque année : 1er janvier, lundi de Pâques, 1er mai, 8 mai, Ascension, lundi de Pentecôte, 14 juillet, 15 août, 1er novembre, 11 novembre, 25 décembre.

**Règles écrites dans le moteur de calcul :** les plages horaires (7 h / 22 h) et la liste des jours fériés sont écrites dans le moteur de calcul, testées et documentées ; les modifier demande une nouvelle décision. Les montants (tarifs de base) et les coefficients restent dans le référentiel.

**Arrondi :** voir ci-dessus pour chaque mode : interventions (D-044), astreintes (D-046) et natures à taux fixe (D-051) sont toutes payées en centièmes d'heure arrondis au plus proche, puis au centime le plus proche (demi vers le haut).

**Résolution du tarif et des coefficients** pour une activité de nature N, de début D, pour un utilisateur de grade G à la date D :

1. déterminer le grade G de l'utilisateur à la date D (historique des grades) ;
2. chercher dans le référentiel unique le tarif de base de G en vigueur à la date D ;
3. chercher les coefficients nécessaires en vigueur à la date D : ASTREINTE pour une astreinte ; A, B ou C selon les tranches d'une intervention ; le code de tarif de la nature pour une nature à taux fixe ;
4. en cas de « taux manquant » : l'activité est enregistrée mais signalée « taux manquant » et exclue des totaux, avec un bandeau d'alerte visible.

**Cas de « taux manquant » (D-011, D-040) :** aucun grade à la date ; aucun tarif de base pour ce grade à la date ; aucun coefficient à la date pour un code nécessaire ; nature à taux fixe sans code de tarif (nature antérieure à D-054).

**Valeur nulle (D-027, D-041) :** un tarif de base de 0,00 €/h ou un coefficient de 0 est une valeur valide : l'activité a le statut « ok », un montant de 0,00 € et ses durées sont comptées dans les totaux. Une valeur négative est refusée.

**Statuts d'une activité (D-011) :** chaque activité a un seul statut : « ok », « taux manquant » ou « chevauchement d'astreintes » (3.4). Si une astreinte est à la fois en chevauchement et sans taux, « chevauchement d'astreintes » l'emporte. Pour une activité en anomalie, les durées et, s'il existe, le taux restent affichés, mais le montant n'est pas calculé. La déduction d'une activité sur une astreinte ne dépend pas de son taux : une activité en « taux manquant » est quand même déduite. Les totaux, durées comme montants, ne comptent que les activités au statut « ok » ; les durées d'astreinte y sont totalisées à part, avec un détail par nature. Exception (D-034) : le nombre d'interventions compte toutes les interventions, quel que soit leur statut ; celles en anomalie sont identifiables visuellement. Exception (D-035) : les totaux de durées d'astreinte comptent aussi les astreintes en « taux manquant » ; celles en « chevauchement d'astreintes » restent exclues.

Les tarifs de base et les coefficients sont fixés pour tous les agents : aucun utilisateur ne peut les modifier ni créer de tarif ou de coefficient personnalisé.

*Figure 3 — Calcul du montant d'une activité*

```mermaid
flowchart TD
    A["Activité : nature N, début D"] --> B{"Grade G de l'utilisateur<br/>à la date D ?"}
    B -- non --> E["<b>Taux manquant</b><br/>Alerte visible<br/>activité exclue des totaux"]
    B -- oui --> C{"Tarif de base de G<br/>en vigueur à la date D ?"}
    C -- non --> E
    C -- oui --> M{"Mode de calcul<br/>de la nature N"}
    M -- astreinte --> AS["Durée nette<br/>× coefficient ASTREINTE"]
    M -- intervention --> IN["Tranches A · B · C<br/>(7 h / 22 h, dimanche, jour férié)<br/>Durée payée : 1re heure due,<br/>puis quart d'heure commencé"]
    M -- taux fixe --> TF{"Code de tarif<br/>de la nature ?"}
    TF -- non --> E
    TF -- oui --> TFC["Durée réelle<br/>× coefficient du code"]
    AS --> K{"Coefficients nécessaires<br/>en vigueur à la date D ?"}
    IN --> K
    TFC --> K
    K -- non --> E
    K -- oui --> R["<b>Montant</b><br/>intervention, astreinte : centièmes d'heure<br/>× tarif de base, arrondi au centime par code ;<br/>taux fixe : arrondi une fois au centime"]
    style R fill:#DFF0E0,stroke:#2E7D32
    style E fill:#F8DEDC,stroke:#B3261E
```

**Dates d'effet :** chaque tarif de base, chaque coefficient et chaque ligne de l'historique de grades d'un utilisateur possède une date d'effet. Le tarif de base et les coefficients appliqués sont ceux en vigueur à la date de début de l'activité, pour le grade de l'utilisateur à cette date (D-021, D-040). Un tarif de base, un coefficient ou un grade dont la date d'effet est future ne modifie aucun montant passé. Les montants n'étant jamais stockés, les montants passés ne changent que par un acte explicite : ajout d'un tarif de base ou d'un coefficient avec une date d'effet passée (D-020), correction ou suppression d'une telle ligne (D-019), ajout, correction ou suppression d'une ligne de l'historique de grades avec une date d'effet passée (D-021).

**Exemple chiffré** (tarif de base et coefficient ASTREINTE fictifs, à ne pas reprendre : tarif de base 10,00 €/h ; coefficients A = 1, B = 2, C = 1,5, D = 0,75, ASTREINTE = 0,09) :

| Activité | Tarif | Durée payée | Calcul | Montant |
|---|---|---|---|---|
| Vendredi 26/06/2026, astreinte 08h00–12h00 | ASTREINTE | 3,00 h (durée nette) | 3,00 h × 10,00 € × 0,09 = 2,70 € | 2,70 € |
| Vendredi 26/06/2026, intervention 08h00–08h45 | A | 1 h 00 (0 h 45 réelles : première heure due) | 1 h × 10,00 € × 1 | 10,00 € |
| Vendredi 26/06/2026, intervention 14h05–15h22 | A | 1 h 30 (1 h 17 réelles : quart d'heure commencé dû) | 1,5 h × 10,00 € × 1 | 15,00 € |
| Dimanche 28/06/2026, intervention 21h50–22h20 | C puis B | 1 h 00 (0 h 30 réelles) : fin payée 22h50 ; tranche C 21h50–22h00 = 0,17 h ; tranche B 22h00–22h50 = 0,83 h | 0,17 h × 10,00 € × 1,5 = 2,55 € ; 0,83 h × 10,00 € × 2 = 16,60 € | 19,15 € |
| Lundi 29/06/2026, manœuvre 09h00–11h00 (taux fixe, code D) | D | 2 h 00 (durée réelle) | 2 h × 10,00 € × 0,75 | 15,00 € |

L'astreinte nette (3,00 h, exemple de référence de 3.4) est calculée avec la plage payée de l'intervention de 08h00 (08h00–09h00), et non avec sa durée réelle (0 h 45) (D-045). Pour l'intervention du dimanche, les 30 minutes ajoutées tombent après 22 h et sont payées au tarif B ; chaque code est arrondi au centième d'heure puis au centime avant la somme (D-044).

### 3.6 Référentiel unique (espace administrateur)

- Création, modification, archivage et réactivation des grades (libellé obligatoire et unique sans distinction de casse, ordre hiérarchique, actif / archivé) (D-024).
- Création, modification, archivage et réactivation des natures d'activité (voir 3.3).
- Casernes : création, modification, archivage, réactivation ; libellé obligatoire et unique sans distinction de casse, ordre ; suppression seulement si jamais utilisée (D-057).
- Un grade ou une nature ne peut être supprimé que s'il n'a jamais servi (aucune activité, aucun tarif de base, aucun historique de grade) ; sinon il est archivé. L'archivage n'a aucun effet sur le calcul (D-018).
- Tarifs de base (D-041) : un montant horaire par grade, en euros à 2 décimales, positif ou nul, avec date d'effet et historique consultable ; une seule ligne par grade et par date d'effet.
- Coefficients (D-041) : un coefficient par code de tarif (A, B, C, D et ASTREINTE), positif ou nul, à 4 décimales, avec date d'effet et historique consultable ; une seule ligne par code et par date d'effet. Valeurs du règlement intérieur : A = 1 ; B = 2 ; C = 1,5 ; D = 0,75 ; ASTREINTE : 0,09 (9 %, règlement p. 40, confirmé par le porteur le 11/12/2026), saisi par l'administrateur.
- Code de tarif des natures à taux fixe (A, B, C ou D), choisi par l'administrateur (3.3).
- Gestion des utilisateurs : création, désactivation, rôle.
- Le référentiel est unique et commun à tous les utilisateurs : aucun agent ne peut modifier un tarif de base ou un coefficient, ni en créer de personnalisé. Écriture réservée à l'administrateur, lecture pour tout utilisateur connecté, aucun droit pour un visiteur non connecté (D-009, D-041).
- Un changement de barème (tarif de base ou coefficient) se fait en ajoutant une nouvelle ligne avec sa date d'effet (« Nouvelle ligne », action normale), jamais en écrasant l'ancienne, afin de préserver l'historique.
- La date d'effet d'une nouvelle ligne peut être future (sans confirmation) ou passée, c'est-à-dire antérieure ou égale à la date du jour (effet rétroactif). Dans ce cas, une confirmation prévient que les montants des activités à partir de cette date seront recalculés (D-020).
- Pour corriger une erreur de saisie, l'administrateur peut modifier le montant, le coefficient ou la date d'effet d'une ligne (« Corriger »), ou la supprimer. Une confirmation prévient que les montants des activités concernées seront recalculés ; après une suppression, elles reprennent la ligne précédente ou passent en « taux manquant ». Ces opérations ne sont pas tracées (D-019).
- Ajouter, corriger ou supprimer un tarif de base ou un coefficient demande une validation renforcée : récapitulatif du changement et saisie de « JE VALIDE » (D-055).

### 3.7 Profil utilisateur

- Identité : prénom, nom et caserne (choisie dans la liste de l'administrateur), modifiables par l'utilisateur ; e-mail en lecture seule (D-057).
- Un seul grade visible : grade actuel et sa date d'effet, changement programmé éventuel. « Changer de grade » pour une promotion ; « Corriger » réservé à une erreur de saisie. L'historique des grades est conservé en base pour le calcul, mais n'est plus affiché ; une seule ligne par date d'effet (D-028, D-056).
- Taux d'indemnisation : tarif de base horaire du grade actuel, en lecture seule. Aucun coefficient ni taux par type d'activité n'est affiché (D-057).
- Aucun tarif de base ni aucun coefficient n'est modifiable par l'utilisateur.

### 3.8 Visualisations et restitutions

L'utilisateur doit pouvoir consulter :

1. **Les interventions effectuées** : liste chronologique filtrable (période, nature), avec date, durée, montant.
2. **Les heures d'astreinte effectuées** : durée déclarée, durée déduite, durée nette, par jour, par semaine et par mois ; les astreintes en « taux manquant » y sont comptées (D-035).
3. **La rémunération par intervention** (et plus généralement par activité).
4. **La rémunération par semaine** : semaine ISO (lundi à dimanche), avec détail par nature.
5. **L'historique de rémunération par mois** : tableau et graphique, avec total par nature et comparaison au mois précédent.

**Écran d'accueil :** synthèse du mois en cours (heures d'astreinte nettes, nombre d'interventions (anomalies comprises et signalées, D-034), rémunération cumulée) et accès direct à la saisie. Sur l'Accueil, le nombre d'interventions du mois est accompagné de leur durée réelle totale, interventions en « taux manquant » comprises (D-059).

**Règle de ventilation temporelle (D-033) :** les durées déclarée, déduite et nette d'une astreinte sont ventilées sur chaque période qu'elle traverse, par découpage exact aux limites de période en heure de Paris (minuit ; lundi 0 h ; le 1er à 0 h). Le montant d'une activité, et toute autre activité, sont rattachés en entier à la période de la date de début (règle provisoire, à revoir avant le J5). Les écrans signalent les astreintes dont les heures sont réparties sur plusieurs périodes.

## 4. Améliorations proposées (hors MVP, par ordre de priorité)

1. Export CSV et PDF du mois (pour rapprocher des relevés officiels).
2. Vue calendrier mensuelle avec les activités en couleur par nature.
3. Rapprochement avec le relevé officiel : saisie du montant réellement perçu pour un mois, affichage de l'écart.
4. Modèles de saisie rapide (ex. « astreinte de nuit 18h–08h ») pour saisir en un tap.
5. Rappel de saisie (notification push ou e-mail hebdomadaire si aucune activité n'a été saisie).
6. Verrouillage d'un mois une fois validé, pour éviter les modifications involontaires.
7. Statistiques annuelles (cumul, répartition par nature, mois les plus chargés).
8. Mode sombre et réglages d'accessibilité (utile en usage nocturne).
9. Saisie par chronomètre (« je pars en intervention » / « retour »), écartée en v1 mais pertinente plus tard.

## 5. Exigences non fonctionnelles

**PWA :** manifeste web, icônes, service worker pour la mise en cache de l'interface (chargement rapide et installation sur l'écran d'accueil), HTTPS obligatoire. Le fonctionnement hors-ligne n'est pas exigé : sans réseau, l'application affiche un message clair.

**Ergonomie :** conception mobile first, utilisable à une main, saisie complète en moins de 15 secondes, textes en français, formats de date et d'heure français, montants en euros.

**Performance :** premier affichage en moins de 2 s sur 4G, calculs des totaux mensuels instantanés pour plusieurs milliers d'activités.

**Sécurité :** mots de passe hachés (jamais stockés en clair), isolation des données par utilisateur appliquée au niveau de la base de données (Row Level Security), accès administrateur protégé, validation des entrées côté serveur, sauvegardes automatiques régulières.

**Gestion des clés et secrets :** l'application n'utilise que la clé publique de Supabase (clé « publishable », anciennement « anon »), placée dans la variable `VITE_SUPABASE_ANON_KEY` ; son usage est sans risque puisque la RLS protège les données. La clé « secret » (anciennement « service_role ») contourne la RLS : elle n'est jamais côté client, jamais dans le code, jamais versionnée ni communiquée dans les échanges. Les variables d'environnement sont placées dans un fichier `.env.local` exclu du dépôt Git. Aucune donnée personnelle réelle n'est utilisée dans les exemples, jeux de test ou données d'amorçage.

**Protection des données (RGPD) :** les données (horaires d'activité, grade, rémunération) sont des données personnelles. Prévoir un hébergement dans l'Union européenne, un droit d'export et de suppression du compte, une politique de confidentialité minimale. Prévenir les collègues lors de la phase 2 de ce qui est stocké et par qui il est accessible (l'administrateur, techniquement).

**Fiabilité des calculs :** le moteur de calcul est isolé dans un module pur, couvert par des tests unitaires (voir section 9).

**Sauvegardes :** l'offre gratuite ne comprenant pas de sauvegarde automatique, l'administrateur réalise un export régulier (au minimum hebdomadaire) de la base et le stocke en local (voir 6.2).

**Avertissement d'usage :** les montants affichés sont indicatifs et ne remplacent pas les relevés officiels du SDIS.

## 6. Architecture et stack

**Principe :** rester sur des technologies standard et portables. Cette stack a été validée par le porteur du projet le 31/10/2026.

*Figure 4 — Architecture cible et trajectoire d'hébergement*

```mermaid
flowchart TB
    U["<b>Utilisateur</b><br/>PWA installée sur smartphone"]
    AD["<b>Administrateur</b><br/>Espace d'administration (même PWA)"]
    subgraph SB["Supabase — local pendant les tests, puis service cloud gratuit (région UE)"]
        AUTH["<b>Authentification</b><br/>Comptes, sessions, réinitialisation"]
        API["<b>API</b><br/>REST générée à partir du schéma"]
        DB["<b>PostgreSQL</b><br/>Row Level Security : isolation par utilisateur"]
    end
    U -- HTTPS --> SB
    AD -- HTTPS --> SB
    T["<b>Phase test</b><br/>Supabase local (CLI + Docker)<br/>sur le poste de développement"] -. migration .-> P["<b>Phase cible</b><br/>Service managé gratuit (région UE)"]
```

| Couche | Choix validé | Justification |
|---|---|---|
| Base de données | PostgreSQL | Standard, gratuit, gère bien les intervalles de temps et les fuseaux, Row Level Security natif. |
| Backend / Auth / API | Supabase (Postgres + authentification + API générée) | Exécuté en local via la CLI Supabase (Docker) pendant la phase de test, puis offre cloud gratuite avec la même base. |
| Frontend | React + TypeScript + Vite | Écosystème large, bonne prise en charge PWA (vite-plugin-pwa). |
| UI | Tailwind CSS + composants shadcn/ui | Rapide à mettre en œuvre, adapté au mobile. |
| Graphiques | Recharts | Intégration simple avec React. |
| Données côté client | TanStack Query | Gère le chargement des données depuis Supabase : cache, rafraîchissement automatique des listes et totaux après chaque saisie, états de chargement et d'erreur ; limite les requêtes répétées. |
| Navigation | React Router | Routeur le plus répandu et documenté : associe chaque adresse à un écran et gère le bouton « retour » (D-013). |
| Dates | date-fns (ou Temporal), fuseau Europe/Paris | Gestion fiable du changement d'heure. |
| Tests | Vitest (unitaires), Playwright (parcours) | Couverture du moteur de calcul et des écrans clés. |
| Hébergement de l'interface | Cloudflare, en Workers avec fichiers statiques, mode application d'une seule page (D-048) | Toute adresse renvoie `index.html`, ce qui permet le routage côté navigateur ; publication par GitHub Actions seulement après réussite des contrôles (6.3). |

**Où faire les calculs :** la logique de déduction des astreintes et de résolution des taux est écrite une seule fois dans un module TypeScript testé, utilisé par l'application ; les agrégats (semaine, mois) sont calculés à partir de ses résultats. Alternative à étudier : vues SQL pour les agrégats mensuels si les volumes augmentent.

### 6.1 Offre gratuite Supabase : viabilité pour une trentaine d'utilisateurs

**Limites de l'offre gratuite relevées en octobre 2026** (à revérifier sur la page de tarifs de Supabase avant la mise en production) : 500 Mo de base de données par projet, 5 Go de trafic sortant par mois, 50 000 utilisateurs actifs par mois, 2 projets actifs, mise en pause après une semaine d'inactivité, absence de sauvegarde automatique.

**Hypothèses de dimensionnement** (volontairement hautes) : 30 utilisateurs, 60 activités par mois chacun, environ 0,5 Ko par activité (index compris), 3 ouvertures de l'application par jour pour environ 50 Ko de données chacune.

| Limite gratuite | Besoin estimé | Verdict |
|---|---|---|
| Base de données : 500 Mo | environ 11 Mo par an, soit environ 110 Mo en 10 ans | Large marge |
| Trafic sortant : 5 Go par mois | environ 0,15 Go par mois | Marge d'environ 30 fois |
| Utilisateurs actifs : 50 000 | 30 | Aucun souci |
| Projets actifs : 2 | 1 en production, 1 de test | OK |
| Mise en pause après 1 semaine d'inactivité | possible en période creuse | À traiter (6.2) |
| Sauvegardes automatiques | aucune | À traiter (6.2) |

**Conclusion :** l'offre gratuite est suffisante pour une trentaine d'utilisateurs, sous réserve de traiter la mise en pause et les sauvegardes.

### 6.2 Exploitation : sauvegardes et mise en pause

- **Sauvegarde :** export complet de la base (outil pg_dump ou commande d'export de la CLI Supabase), planifié sur le poste de l'administrateur, au minimum chaque semaine ; conservation de plusieurs versions successives (par exemple les 8 dernières) ; idéalement une seconde copie sur un autre support. L'export compte dans le trafic sortant, de façon négligeable ici.
- **Test de restauration :** vérifier à chaque jalon qu'une sauvegarde se restaure correctement sur une base vide.
- **Mise en pause :** un projet gratuit sans activité pendant une semaine est mis en pause et doit être relancé manuellement. Parade : une requête planifiée quotidienne très légère (par exemple une tâche GitHub Actions) ; à défaut, passage à l'offre payante.
- **Hébergement de l'interface :** les fichiers de la PWA sont servis par Cloudflare, en Workers avec fichiers statiques, en mode application d'une seule page : toute adresse renvoie `index.html` (D-048). `index.html` et le service worker ne sont jamais mis en cache durablement par l'hébergeur.
- **Taille de la base :** la surveiller dans le tableau de bord Supabase ; au-delà de 500 Mo, la base passe en lecture seule.

### 6.3 Environnement de développement

- **Poste de développement :** VS Code avec l'extension Claude Code, Node.js en version LTS (22 ou 24), Git, Docker Desktop.
- **Supabase local :** la CLI Supabase est installée comme dépendance de développement du projet (npm), ce qui fige sa version. Elle lance dans Docker PostgreSQL, l'authentification, l'API, le Studio (interface web d'administration de la base) et une boîte mail de test (Mailpit) qui reçoit les e-mails de réinitialisation de mot de passe. Il n'accorde aucun droit par défaut aux nouvelles tables (D-062).
- **Variables d'environnement :** `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans `.env.local` (non versionné, voir section 5).
- **Test de la PWA :** le service worker n'est actif qu'après une compilation de production (`npm run build` puis `npm run preview`). L'installation sur smartphone exige le HTTPS : elle se teste sur l'environnement de recette (D-048, section 11).
- **Dépôt :** l'application est à la racine du dépôt Git `pompier`, sans sous-dossier ni dépôt imbriqué.
- **Environnements (D-048) :**
  - local : poste de développement, Supabase local, seed et comptes fictifs ;
  - recette : projet Supabase en ligne `svp-recette-project`, données fictives saisies à la main, et données réelles du seul porteur pendant l'essai (D-069), aucun seed ; inscription publique désactivée, comptes de test créés par le porteur ; interface publiée sur Cloudflare ;
  - production : séparée de la recette (D-065) : projet Supabase en ligne propre, données réelles, aucun seed, inscription publique désactivée ; interface publiée sur Cloudflare (Worker `spv-production`), à une adresse provisoire en `workers.dev` en attendant la décision sur le nom de domaine.
- **Chaîne de recette, GitHub Actions (D-048) :** à chaque mise à jour de `main`, sauf si elle ne touche que de la documentation (`docs/**`, `CLAUDE.md`, `README.md` et les autres fichiers `*.md`, D-052 ; lancement manuel toujours possible) : 1) contrôles de D-025 (lint, build, tests unitaires, tests RLS et de parcours contre un Supabase local lancé dans le job) ; 2) seulement s'ils réussissent, application des migrations à la base de recette (`supabase db push`, jamais le seed) ; 3) compilation de l'interface avec l'adresse et la clé publique de la recette, puis publication sur Cloudflare. Un échec arrête la chaîne : rien n'est publié. L'intégration Git de Cloudflare n'est pas utilisée (elle publierait sans attendre les tests). Secrets et variables sont stockés au niveau du dépôt GitHub ; la clé secrète (`service_role`) n'est jamais utilisée. Le téléphone reçoit la nouvelle version par le service worker (mode `autoUpdate`). La page interactive `docs/architecture-recette.html` documente les liens entre GitHub, Cloudflare, Supabase et le téléphone, les requêtes et les secrets (noms seulement).
- **Chaîne de production, GitHub Actions (D-065) :** la production n'est publiée que par une étiquette de version `vX.Y.Z` (ou `vX.Y.Z-beta.N`) posée par le porteur sur un commit de `main`, après vérification sur la recette ; une fusion dans `main` ne publie que la recette, et le lancement manuel n'existe pas. 1) L'étiquette est refusée si son commit n'est pas dans `main` ou si elle ne correspond pas à la version de `package.json`, affichée dans le Profil ; 2) les contrôles de D-025, communs avec la recette, sont rejoués ; 3) seulement s'ils réussissent, la cible est vérifiée (aucune valeur vide, jamais la recette), les migrations sont appliquées à la base de production (jamais le seed), puis l'interface est compilée et publiée. Une publication en cours n'est jamais annulée par une autre. La production a ses propres secrets et variables, aux noms distincts de ceux de la recette (`PROD_…`). Le retour à une version précédente de l'interface n'annule pas les migrations (procédure dans le README).

**Structure du dépôt :**

| Dossier / fichier | Contenu |
|---|---|
| `src/engine/` | Moteur de calcul pur (sans React ni Supabase) et ses tests unitaires (`*.test.ts`). |
| `src/` | Application React. |
| `supabase/migrations/` | Migrations SQL versionnées. |
| `tests/e2e/` | Tests de parcours Playwright. |
| `docs/cahier_des_charges.md` | Le présent document : source de référence unique. |
| `docs/decisions.md` | Journal des décisions (métier et techniques). |
| `docs/avancement.md` | État d'avancement du projet et journal des étapes ; point de reprise de toute nouvelle conversation. |
| `docs/specifications_ecrans.md` | Spécifications fonctionnelles des écrans (D-014), complétées écran par écran avant leur développement. |
| `docs/archives/` | Anciennes versions figées (PDF). |
| `CLAUDE.md` | Synthèse des règles du projet, lue automatiquement par Claude Code (voir section 12). |
| `README.md` | Décisions d'architecture, installation locale, sauvegarde, restauration, migration. |

## 7. Modèle de données (proposition)

Le modèle comporte 8 tables. Le référentiel est unique et commun à tous : il n'existe aucune table de taux personnalisés. Il se compose des tables `grades`, `activity_types`, `grade_base_rates`, `tarif_coefficients` et `casernes` (D-057), que seul l'administrateur peut modifier. La table `reference_rates` (taux par grade et par nature) est supprimée (D-041).

*Figure 5 — Schéma des tables et de leurs relations. Les montants et durées nettes d'astreinte sont calculés à la lecture, jamais stockés.*

```mermaid
erDiagram
    profiles ||--o{ activities : "saisit"
    profiles ||--o{ user_grade_history : "a pour grades"
    grades ||--o{ user_grade_history : "attribué"
    grades ||--o{ grade_base_rates : "tarifé"
    activity_types ||--o{ activities : "nature de"
    casernes |o--o{ profiles : "rattache"

    profiles {
        uuid id PK
        text nom
        text prenom
        uuid caserne_id FK
        text role
        boolean actif
    }
    casernes {
        uuid id PK
        text libelle
        int ordre
        boolean actif
    }
    activities {
        uuid id PK
        uuid user_id FK
        uuid activity_type_id FK
        timestamptz debut
        timestamptz fin
        text note
        timestamptz cree_le
        timestamptz modifie_le
    }
    activity_types {
        uuid id PK
        text code
        text libelle
        boolean est_astreinte
        boolean est_intervention
        text code_tarif
        boolean actif
        int ordre
    }
    user_grade_history {
        uuid id PK
        uuid user_id FK
        uuid grade_id FK
        date date_effet
    }
    grades {
        uuid id PK
        text libelle
        int ordre
        boolean actif
    }
    grade_base_rates {
        uuid id PK
        uuid grade_id FK
        numeric montant_horaire
        date date_effet
    }
    tarif_coefficients {
        uuid id PK
        text code
        numeric coefficient
        date date_effet
    }
```

> Les types indiqués dans la figure sont indicatifs ; ils sont arrêtés dans la migration SQL.

| Table | Rôle | Colonnes |
|---|---|---|
| `profiles` | Un utilisateur | id (lié au compte d'authentification), nom, prenom, caserne_id (facultatifs en base), role (user \| admin), actif |
| `grades` | Référentiel : les grades | id, libelle, ordre, actif |
| `casernes` | Référentiel : les casernes (D-057) | id, libelle, ordre, actif |
| `activity_types` | Référentiel : les natures d'activité | id, code, libelle, est_astreinte (booléen), est_intervention (booléen), code_tarif (A, B, C ou D ; seulement pour une nature à taux fixe), actif, ordre |
| `grade_base_rates` | Référentiel : tarif de base horaire par grade (D-041) | id, grade_id, montant_horaire (euros, 2 décimales), date_effet |
| `tarif_coefficients` | Référentiel : coefficient par code de tarif (D-041) | id, code (A, B, C, D ou ASTREINTE), coefficient (4 décimales), date_effet |
| `user_grade_history` | Grade d'un utilisateur au fil du temps | id, user_id, grade_id, date_effet |
| `activities` | Les activités saisies | id, user_id, activity_type_id, debut (timestamptz), fin (timestamptz), note (facultatif), cree_le, modifie_le |

**Contraintes :** fin > début ; unicité des tarifs de base sur (grade, date d'effet) et des coefficients sur (code, date d'effet) (D-041) ; code d'un coefficient parmi A, B, C, D et ASTREINTE ; code de tarif d'une nature parmi A, B, C et D, absent pour une astreinte ou une intervention (D-041) ; unicité du code des natures, sans distinction de casse ; unicité du libellé des grades, sans distinction de casse (D-024) ; unicité du libellé des natures, sans distinction de casse (D-026) ; tarif de base et coefficient positifs ou nuls (D-027, D-041) ; unicité de la date d'effet dans l'historique de grades d'un utilisateur (D-028) ; une nature n'est pas à la fois astreinte et intervention (D-032) ; unicité du libellé des casernes sans distinction de casse ; clé étrangère `profiles.caserne_id` en mode restrict (D-057) ; index sur (user_id, début).

**Sécurité (Row Level Security) :** un utilisateur ne lit et n'écrit que ses lignes dans `activities` et `user_grade_history` ; le référentiel (dont `grade_base_rates`, `tarif_coefficients` et `casernes`) est en lecture seule pour tout utilisateur connecté, sans aucun droit pour un visiteur non connecté (D-009) ; son écriture est réservée à l'administrateur. Un utilisateur ne modifie dans `profiles` que ses propres nom, prénom et caserne, jamais son rôle ni son statut actif (D-057). Les droits sur les tables sont accordés explicitement par les migrations, jamais hérités des réglages par défaut de Supabase ; aucun utilisateur de l'application ne peut vider une table (`TRUNCATE`) (D-062).

Les montants et durées nettes sont calculés, pas stockés, afin de rester cohérents après toute modification de saisie. Les dates d'effet protègent l'historique.

## 8. Écrans principaux

Cette section donne la liste des écrans. Le détail de chaque écran fait l'objet d'un document séparé, « Spécifications des écrans ».

**Niveau de finition (D-014, D-067) :** les écrans visent d'abord la complétude fonctionnelle. Un design provisoire, inspiré des maquettes Figma, est appliqué à tous les écrans avant la première mise en production : composants shadcn/ui adaptés à un thème commun, menu en bas de l'écran, anomalies en ambre. Il ne change ni les fonctions ni les règles de calcul ; les éléments des maquettes absents des spécifications ne sont pas développés. Les exigences d'ergonomie de la section 5 restent applicables. Le document « Spécifications des écrans » décrit le fonctionnement de chaque écran (contenu, champs, actions, messages, navigation), pas son apparence. Le design complet fera l'objet d'un projet distinct après le J5.

1. Connexion / inscription.
2. Accueil : synthèse du mois, bouton de saisie rapide.
3. Saisie / modification d'une activité.
4. Liste des activités (filtres par période et nature), avec les interventions mises en avant (natures « est une intervention », D-032 ; une seule nature d'intervention, D-060).
5. Astreintes : déclarée, déduite, nette, par période.
6. Rémunération : par activité, par semaine, historique mensuel avec graphique.
7. Profil : identité, caserne, grade (un seul visible), taux d'indemnisation, mot de passe, export de ses données (J4).
8. Administration (admin uniquement) : grades, natures, casernes, grille de taux (tarifs de base et coefficients), utilisateurs (J5).

## 9. Critères d'acceptation et tests

- L'exemple du 26/06/2026 (astreinte 08h00–12h00, intervention 08h00–08h45 payée jusqu'à 09h00) donne une astreinte nette de 3,00 h (D-045).
- Tous les cas limites listés en 3.4 passent en test unitaire.
- La saisie d'une astreinte qui chevauche une autre astreinte est refusée, dans l'interface comme dans la base (test automatisé).
- Le tarif de base et les coefficients appliqués sont ceux du référentiel en vigueur à la date de début, pour le grade de l'utilisateur à cette date ; à défaut, « taux manquant » dans chacun des cas de 3.5 (aucun grade, aucun tarif de base, aucun coefficient pour un code nécessaire, nature à taux fixe sans code de tarif).
- Majorations des interventions (D-040, tests unitaires) : une intervention entre 7 h et 22 h est payée au tarif A un jour ordinaire et au tarif C un dimanche ou un jour férié ; entre 22 h et 7 h, elle est payée au tarif B tous les jours, dimanche et jours fériés compris (pas de cumul).
- Découpage (D-040, tests unitaires) : une intervention à cheval sur 7 h ou 22 h est découpée en tranches payées chacune à son tarif ; le jour (dimanche, jour férié) est apprécié pour chaque tranche en heure de Paris, y compris lors d'un changement d'heure.
- Jours fériés (D-040, tests unitaires) : les 11 jours fériés légaux nationaux sont reconnus sur plusieurs années, y compris les jours mobiles (lundi de Pâques, Ascension, lundi de Pentecôte).
- Première heure et quart d'heure (D-040, D-044, tests unitaires) : une intervention de moins d'une heure est payée une heure ; au-delà, tout quart d'heure commencé est payé ; la plage [début, fin payée] est découpée en tranches, le temps ajouté étant payé au tarif de la tranche où il tombe ; les durées affichées restent les durées réelles ; la déduction sur les astreintes utilise la plage payée (D-045).
- Une astreinte est payée durée nette × tarif de base × coefficient ASTREINTE, sans majoration ; une nature à taux fixe, durée réelle en centièmes d'heure × tarif de base × coefficient de son code de tarif (D-051).
- Arrondi (D-040, D-044, D-046, D-051) : interventions, astreintes et natures à taux fixe au centième d'heure puis au centime par code de tarif ; toujours demi vers le haut ; l'exemple chiffré de 3.5 donne les montants indiqués.
- Conformité à l'état des indemnités du SDIS (D-044, D-045, D-046, tests unitaires) : les cas de référence de la partie B de la consigne d'étape 3.7 sont reproduits au centime.
- Changer un tarif de base ou un coefficient avec une date d'effet future ne modifie pas les montants des activités antérieures.
- Un utilisateur non administrateur ne peut modifier ni grade du référentiel, ni nature, ni tarif de base, ni coefficient (test automatisé).
- Deux utilisateurs ne peuvent jamais lire les données l'un de l'autre (test automatisé sur les règles de sécurité).
- Une sauvegarde complète exportée se restaure correctement sur une base vide.
- L'application est installable sur Android et iOS, et obtient un bon score PWA dans Lighthouse.
- La saisie complète d'une activité prend moins de 15 secondes.

## 10. Plan de livraison

*Figure 6 — Jalons de livraison*

```mermaid
flowchart LR
    J0["<b>J0 · Socle</b><br/>Dépôt, Supabase local,<br/>schéma + RLS, auth,<br/>PWA vide (sans interface métier)"] --> J1["<b>J1 · MVP personnel</b><br/>Moteur de calcul + tests<br/>d'abord, puis saisie et liste"]
    J1 --> J2["<b>J2 · Référentiel</b><br/>Grades, natures,<br/>taux à dates d'effet,<br/>écran d'administration"]
    J2 --> J3["<b>J3 · Restitutions</b><br/>Synthèses par semaine,<br/>historique mensuel,<br/>graphiques"]
    J3 --> J4["<b>J4 · Mise en production</b><br/>Supabase gratuit,<br/>sauvegardes planifiées,<br/>confidentialité"]
    J4 --> J5["<b>J5 · Ouverture</b><br/>Comptes des collègues,<br/>isolation validée,<br/>retours d'usage"]
```

**Ordre de développement :** le jalon 0 ne comporte aucune interface métier ; le moteur de calcul et ses tests ouvrent le jalon 1, avant tout écran de saisie.

1. **Jalon 0 – Socle** (sans interface métier), découpé en quatre étapes :
   - **0.1 Initialisation :** projet Vite React TypeScript strict à la racine du dépôt, CLI Supabase installée dans le projet, Supabase local (Docker), fichier `.env.local`, fichier `CLAUDE.md`, documents de référence dans `docs/`.
   - **0.2 Socle d'interface :** Tailwind CSS, shadcn/ui, vite-plugin-pwa (manifeste, icônes provisoires, service worker) ; PWA installable vide.
   - **0.3 Base de données :** migration 0001 avec les 6 tables, contraintes, index et règles de sécurité (RLS).
   - **0.4 Authentification et tests :** connexion e-mail et mot de passe, session persistante, réinitialisation ; configuration de Vitest et de Playwright avec un test d'exemple.
2. **Jalon 1 – MVP personnel :** d'abord le moteur de calcul (module pur `src/engine/` : déduction des astreintes, résolution des taux) et ses tests unitaires couvrant les cas de 3.4 et 3.5 ; ensuite seulement les écrans de saisie et de liste ; taux saisis dans la base.
3. **Jalon 2 – Référentiel** (D-017), découpé en quatre étapes :
   - **2.0 Décisions et spécifications :** règles de gestion du référentiel et spécifications des écrans du J2, dans le projet Claude.
   - **2.1 Données :** migration si nécessaire, tests de sécurité (un non-administrateur ne peut écrire ni grade, ni nature, ni taux), requêtes et hooks.
   - **2.2 Administration :** écrans de gestion des grades, des natures et de la grille de taux à dates d'effet, avec historique ; accès réservé à l'administrateur.
   - **2.3 Paramètres :** grade actuel et historique des grades, saisis par l'utilisateur ; consultation en lecture seule des taux de son grade.
4. **Jalon 3 – Restitutions :** synthèses par semaine, historique mensuel, graphiques.
5. **Jalon 4 – Mise en production :** déploiement sur l'offre gratuite Supabase, sauvegardes planifiées et test de restauration, politique de confidentialité. L'hébergeur (Cloudflare), l'intégration continue et le déploiement automatique sont déjà en place pour la recette (D-048) ; l'environnement de production est prêt, séparé de la recette (D-065). La première publication est précédée d'un essai d'un mois par le porteur en recette, puis d'autres cycles de retours et d'ajustements (D-069).
6. **Jalon 5 – Ouverture aux collègues :** gestion des utilisateurs (création, désactivation, rôle ; reportée du J2, D-017), validation des isolations de données, retours d'usage, puis améliorations de la section 4.

## 11. Points ouverts à valider

- Liste définitive des natures d'activité et lesquelles sont considérées comme « astreinte ». Interventions : une seule nature, aucune nature par type d'engin (D-060).
- ~~Qui renseigne le grade d'un utilisateur et ses promotions~~ : tranché par D-017, c'est l'utilisateur lui-même.
- ~~Gardes au centre~~ : hors périmètre, l'application ne gère pas les gardes (D-042).
- ~~Règle d'arrondi~~ : tranchée par D-040 (interventions : première heure due, puis tout quart d'heure commencé ; montant d'une activité arrondi une seule fois au centime, demi vers le haut). La proratisation à la minute ne s'applique plus aux interventions.
- Rattachement des montants d'une activité à cheval sur deux périodes, et taux d'une activité qui traverse une date de changement de taux ou de grade : règle provisoire (D-033), à revoir avant le J5, si possible avec une règle du SDIS.
- ~~Majorations (nuit, dimanche, jours fériés)~~ : tranchées par D-040 (tarifs A, B et C du règlement intérieur, édition février 2014).
- Existence de plafonds, forfaits par intervention ou autres règles propres au SDIS qui ne seraient pas de simples taux horaires : le règlement intérieur (D-040) est désormais la seule référence.
- Traitement des montants affichés (bruts, indicatifs) et information éventuelle sur leur régime fiscal et social : à vérifier auprès du SDIS, l'application n'en fait pas de calcul.
- Revérification des limites de l'offre gratuite Supabase au moment de la mise en production.
- Mode de création des comptes des collègues (invitation par l'administrateur recommandée).
- ~~Moyen de tester l'installation de la PWA sur smartphone pendant la phase de test, le HTTPS étant exigé~~ : tranché par D-048, le test d'installation sur smartphone se fait sur l'environnement de recette (interface sur Cloudflare reliée au projet Supabase de recette).

## 12. Consignes pour l'équipe de développement

### 12.1 Organisation : projet Claude et Claude Code

- **Projet Claude** (conversation) : règles métier, spécificités fonctionnelles, décisions, validation. Il ne produit pas le code du dépôt.
- **Claude Code** (extension VS Code) : uniquement le code et la mise à jour des fichiers du dépôt.
- **Les deux ne communiquent pas directement.** Le lien passe par le porteur du projet et par quatre fichiers versionnés : `CLAUDE.md`, `docs/cahier_des_charges.md`, `docs/decisions.md` et `docs/avancement.md`.
- **Visibilité :** le projet Claude est synchronisé manuellement (« Sync now ») sur la branche `main` uniquement. Il ne voit rien de ce qui se trouve sur une autre branche tant qu'elle n'est pas fusionnée dans `main`.
- **Durabilité :** une décision prise dans une conversation n'existe que dans cette conversation tant qu'elle n'est pas écrite dans les fichiers de référence et fusionnée dans `main`.
- **Reprise :** toute nouvelle conversation, côté projet Claude comme côté Claude Code, commence par la lecture de la section « État actuel » de `docs/avancement.md`, puis de la fin de son journal ; elle résume au porteur où en est le projet et attend son accord avant de continuer. Exception : si le porteur a transmis une instruction à Claude Code, celui-ci la réalise sans attendre d'accord (D-064).

### 12.2 Cycle d'une décision

1. **Projet Claude :** discussion, puis validation par le porteur.
2. **Projet Claude :** production d'un bloc prêt à transmettre à Claude Code : entrée `D-xxx` pour `docs/decisions.md`, modification du cahier des charges et de `CLAUDE.md` si nécessaire, mise à jour de `docs/avancement.md`.
3. **Claude Code :** dans une seule branche par instruction (`feat/…` ou `fix/…`, ou `docs/…` si elle ne touche que la documentation), qui regroupe documentation et code : mise à jour des fichiers, commit, push, puis une seule fusion dans `main` par Claude Code, après les contrôles de D-025 (D-052). La décision technique éventuelle de Claude Code est consignée dans cette même branche.
4. **Projet Claude :** le porteur clique sur « Sync now ».

Ce cycle est réalisé juste après chaque décision, sans en accumuler plusieurs.

En fin de séance dans le projet Claude, si la discussion a avancé sans produire de décision, le projet Claude fournit le bloc « État actuel » à jour, transmis à Claude Code selon le même cycle.

### 12.3 Règles de développement

- Développer par jalons, dans l'ordre J0 à J5. Le jalon 0 ne comporte aucune interface métier ; le jalon 1 commence par le moteur de calcul et ses tests, avant tout écran de saisie.
- Ne jamais committer directement sur `main` : une branche par tâche (`feat/…`, `fix/…`, `docs/…`), fusionnée dans `main` par Claude Code, après réussite des contrôles pour le code (D-025). Une instruction du projet Claude se réalise dans une seule branche, qui regroupe documentation et code et qui est fusionnée une seule fois dans `main` (D-052).
- Le workflow « Recette » ne se déclenche pas quand une mise à jour de `main` ne touche que de la documentation (`docs/**`, `CLAUDE.md`, `README.md` et les autres fichiers `*.md`) ; toute autre modification le déclenche ; le lancement manuel reste possible (D-052).
- La production est publiée uniquement par une étiquette de version posée par le porteur, D-065.
- Toute tâche se termine par la mise à jour de `docs/avancement.md` (« État actuel » réécrit, entrée ajoutée au journal). Ce fichier est mis à jour dans la branche de la tâche qu'il décrit, afin que `main` reflète toujours exactement ce qui a été fusionné.
- Une instruction transmise par le porteur vaut accord : Claude Code la réalise de bout en bout sans présenter de plan pour accord, et ne s'arrête que dans les cas prévus par D-064.
- Fournir du code complet (jamais de « ... »), le chemin de chaque fichier et la façon de le tester.
- Écrire le code en TypeScript strict, commenté en français pour les règles métier.
- Ne jamais coder en dur un taux de rémunération : tout passe par le référentiel unique, modifiable par l'administrateur seul. Ne jamais inventer un taux ni une règle du SDIS.
- Migrations SQL versionnées dans `supabase/migrations/`, en respectant les noms de tables et de colonnes de la section 7. Toute migration qui crée une table accorde explicitement les droits du rôle `authenticated`, sans `TRUNCATE`, active la RLS et retire les droits du rôle `anon` (D-062).
- Documenter dans un fichier README les décisions d'architecture, l'installation locale, la procédure de sauvegarde et de restauration, et la procédure de migration de la base.
- Le présent cahier des charges fait foi pour les règles métier et le modèle de données ; le document « Spécifications des écrans » fait foi pour l'interface ; le journal des décisions les complète.
- Signaler toute ambiguïté ou contradiction plutôt que de la trancher silencieusement, en s'appuyant sur la section 11 ; si une information métier manque, poser une seule question à la fois. Claude Code ne prend jamais seul une décision métier.

## 13. Historique des versions

| Version | Date | Modifications |
|---|---|---|
| 1.0 | 30/10/2026 | Première version du cahier des charges. |
| 1.1 | 31/10/2026 | Suppression des taux personnalisés : référentiel unique et commun à tous (table user_rate_overrides retirée, règles de calcul, écrans, tests et schémas mis à jour). Stack validée. Ajout de l'analyse de viabilité de l'offre gratuite Supabase et des consignes de sauvegarde. Ajout de la référence au document « Spécifications des écrans ». |
| 1.2 | 03/11/2026 | Plan de livraison précisé : jalon 0 découpé en quatre étapes et sans interface métier ; le jalon 1 commence par le moteur de calcul et ses tests. Phase de test : Supabase local via la CLI (Docker). Ajout de la section 6.3 (environnement de développement) et des règles de gestion des clés Supabase (section 5). Section 12 : rôles projet Claude / Claude Code, fichier CLAUDE.md. Section 11 : deux nouveaux points ouverts. |
| 1.3 | 05/11/2026 | Conversion au format Markdown (`docs/cahier_des_charges.md`), qui devient la source de référence unique ; figures converties en diagrammes Mermaid ; PDF v1.2 archivé. Intégration des décisions D-003 (application à la racine du dépôt) et D-004 (clé publishable dans `VITE_SUPABASE_ANON_KEY`). Section 6.3 : structure du dépôt mise à jour (journal des décisions, archives). Section 12 réorganisée : organisation projet Claude / Claude Code, visibilité limitée à `main`, cycle d'une décision, règles de branches. |
| 1.4 | 06/11/2026 | Intégration de la décision D-007 : fichier `docs/avancement.md` (état actuel et journal des étapes) comme point de reprise de toute nouvelle conversation ; mise à jour en fin de chaque tâche, dans la branche de la tâche (exception à la règle des branches `docs/…`). Sections 6.3, 12.1, 12.2 et 12.3 mises à jour. |
| 1.5 | 13/11/2026 | Intégration de la décision D-010 : chevauchement de deux astreintes interdit à la saisie et contrôlé en base, astreintes contiguës autorisées, anomalie « chevauchement d'astreintes » exclue des totaux. Sections 3.2, 3.4, 9 et 11 mises à jour. |
| 1.6 | 13/11/2026 | Intégration de la décision D-011 : statuts d'une activité, priorité des anomalies, déduction indépendante du taux, contenu des totaux. Section 3.5 mise à jour. |
| 1.7 | 13/11/2026 | Intégration des décisions D-013 (routeur React Router, section 6) et D-014 (interface fonctionnelle minimale jusqu'au J5, spécifications des écrans fonctionnelles, design reporté à un projet distinct, section 8). |
| 1.8 | 14/11/2026 | Création de `docs/specifications_ecrans.md` (v1.0 : écrans du J1). Section 6.3 mise à jour. |
| 1.9 | 15/11/2026 | Intégration de la décision D-017 : périmètre et découpage du J2 (référentiel et écran Paramètres ; gestion des utilisateurs reportée au J5) ; le grade est renseigné par l'utilisateur. Sections 10 et 11 mises à jour. |
| 1.10 | 15/11/2026 | Intégration de la décision D-018 : suppression d'un grade ou d'une nature seulement s'il n'a jamais servi, archivage sinon ; colonne `actif` ajoutée à `grades` ; l'archivage n'a aucun effet sur le calcul. Sections 3.3, 3.6 et 7 mises à jour. |
| 1.11 | 15/11/2026 | Intégration des décisions D-019 (« Nouveau taux » comme action normale ; correction et suppression d'une ligne de taux avec confirmation, sans traçabilité), D-020 (date d'effet passée autorisée avec confirmation, date d'effet future sans confirmation) et D-021 (portée rétroactive des dates d'effet des taux et des grades). Sections 3.5 et 3.6 mises à jour. |
| 1.12 | 15/11/2026 | Intégration de la décision D-022 : l'indicateur « est une astreinte » est verrouillé dès qu'une activité utilise la nature, contrôle en base indépendant de la RLS. Section 3.3 mise à jour. |
| 1.13 | 15/11/2026 | Intégration de la décision D-023 : code des natures obligatoire, unique sans distinction de casse, modifiable et purement informatif. Sections 3.3 et 7 mises à jour. |
| 1.14 | 17/11/2026 | Intégration de la décision D-024 : libellé des grades obligatoire et unique sans distinction de casse, actifs comme archivés, contrôlé en base. Sections 3.6 et 7 mises à jour. |
| 1.15 | 17/11/2026 | Intégration de la décision D-025 : fusion dans `main` par Claude Code sans accord préalable du porteur ; pour le code, après réussite de lint, build et tests. Sections 12.2 et 12.3 mises à jour. |
| 1.16 | 17/11/2026 | Intégration de la décision D-026 : libellé des natures obligatoire et unique sans distinction de casse, actives comme archivées, contrôlé en base. Sections 3.3 et 7 mises à jour. |
| 1.17 | 17/11/2026 | Intégration de la décision D-027 : taux horaire positif ou nul ; un taux nul donne le statut « ok » et un montant nul. Sections 3.5 et 7 mises à jour. |
| 1.18 | 17/11/2026 | Intégration de la décision D-028 : une seule ligne par date d'effet dans l'historique de grades d'un utilisateur, contrôlée en base. Sections 3.7 et 7 mises à jour. |
| 1.19 | 17/11/2026 | Intégration de la décision D-032 : indicateur « est une intervention » sur les natures, une nature par type d'intervention (VSAV, FPT, VRID), exclusif de « est une astreinte », sans effet sur le calcul. Sections 3.3, 7, 8 et 11 mises à jour. |
| 1.20 | 17/11/2026 | Intégration de la décision D-033 : durées d'astreinte ventilées par découpage exact aux limites de période ; montants rattachés à la période de début (provisoire, à revoir avant le J5). Sections 3.8 et 11 mises à jour. |
| 1.21 | 17/11/2026 | Intégration de la décision D-034 : le nombre d'interventions compte aussi les interventions en anomalie, signalées visuellement ; durées et montants restent exclus des totaux. Sections 3.5 et 3.8 mises à jour. |
| 1.22 | 17/11/2026 | Intégration de la décision D-035 : les totaux de durées d'astreinte comptent les astreintes en « taux manquant » (accueil, écran Astreintes, liste des activités) ; le chevauchement reste exclu. Sections 3.5 et 3.8 mises à jour. |
| 1.23 | 01/12/2026 | Intégration des décisions D-040 (règles de calcul du règlement intérieur), D-041 (tarifs de base et coefficients) et D-042 (suppression des gardes). Sections 3.3, 3.5, 3.6, 3.7, 7, 9 et 11 mises à jour. |
| 1.24 | 06/12/2026 | Intégration des décisions D-044 (fin payée, découpage sur la plage payée, arrondi des interventions au centième d'heure puis au centime par code), D-045 (déduction des interventions par leur plage payée ; exemple de référence ramené à 3,00 h) et D-046 (durées d'astreinte en centièmes d'heure). Sections 3.4, 3.5 et 9 mises à jour. |
| 1.25 | 08/12/2026 | Intégration de la décision D-048 : environnements local, recette et production ; Cloudflare ; déploiement continu par GitHub Actions après les contrôles. Sections 6, 6.3, 10 et 11 mises à jour. |
| 1.26 | 08/12/2026 | Intégration des décisions D-050 (verrou de « est une intervention » et du code de tarif dès qu'une activité utilise la nature) et D-051 (natures à taux fixe au centième d'heure). Sections 3.3 et 3.5 mises à jour. Intégration de la décision D-052 (filtre de chemins du workflow de recette ; une seule branche et une seule fusion par instruction) : sections 12.2 et 12.3 mises à jour ; sections 6.3 et 9 mises en cohérence avec D-051 et D-052. |
| 1.27 | 11/12/2026 | Intégration des décisions D-054 (code de tarif obligatoire pour une nature à taux fixe), D-055 (validation renforcée des tarifs de base et des coefficients), D-056 (un seul grade visible, changement et correction) et D-057 (écran Profil, casernes, aucun coefficient affiché à l'agent). Sections 3.3, 3.5, 3.6, 3.7, 7 et 8 mises à jour. |
| 1.28 | 11/12/2026 | Intégration des décisions D-059 (durée réelle des interventions sur l'Accueil) et D-060 (une seule nature d'intervention, suppression du filtre « Interventions »). Coefficient ASTREINTE de 0,09 confirmé par le porteur. Sections 3.3, 3.6, 3.8, 8 et 11 mises à jour. |
| 1.29 | 25/12/2026 | Intégration de la décision D-062 : droits sur les tables accordés explicitement par les migrations, `TRUNCATE` retiré aux utilisateurs connectés, aucun droit par défaut en local. Sections 6.3, 7 et 12.3 mises à jour. |
| 1.30 | 25/12/2026 | Intégration de la décision D-064 : Claude Code réalise une instruction de bout en bout, sans plan soumis à accord. Sections 12.1 et 12.3 mises à jour. |
| 1.31 | 25/12/2026 | Intégration de la décision D-065 : production publiée par étiquette de version, avec son Worker, sa base et ses secrets. Sections 6.3 et 12.3 mises à jour. |
| 1.32 | 25/12/2026 | Intégration de la décision D-067 : design provisoire de tous les écrans avant la première mise en production, menu en bas de l'écran, anomalies en ambre. Section 8 mise à jour. |
| 1.33 | 26/12/2026 | Intégration de la décision D-069 : essai du porteur en recette et cycles de retours avant la première publication en production. Sections 6.3 et 10 mises à jour. |
