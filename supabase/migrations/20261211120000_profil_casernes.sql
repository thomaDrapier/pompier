-- =============================================================================
-- Migration 0007 — profil et casernes (D-057, J3 étape 3.9)
--
-- * casernes : nouveau référentiel, sur le modèle des grades (libellé unique
--   sans distinction de casse, ordre, archivage ; suppression seulement si
--   aucune utilisation, D-018) ;
-- * profiles : prénom, nom et caserne de l'utilisateur, facultatifs en base
--   (l'interface les exige à l'enregistrement) ; suppression de nom_affichage,
--   que l'application n'a jamais utilisé (remplacé par prénom et nom) ;
-- * protection du profil : un utilisateur non administrateur ne peut modifier
--   dans son profil que son prénom, son nom et sa caserne ; jamais son rôle,
--   son statut actif ni son identifiant (contrôle en base, pas seulement dans
--   l'interface).
--
-- Aucune autre donnée personnelle n'est collectée (minimisation, D-057).
-- Chaque contrainte et chaque index porte un nom explicite : l'application
-- reconnaît une erreur à son code SQLSTATE et au nom de la contrainte
-- (src/data/erreurs.ts). Les choix techniques sont consignés dans D-058.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Référentiel des casernes (D-057)
--    Une caserne archivée n'est plus proposée dans le profil, mais reste
--    affichée pour un utilisateur qui l'a déjà choisie. Le filtre est fait par
--    l'interface, pas par la base (comme pour les grades, D-018).
-- -----------------------------------------------------------------------------
create table public.casernes (
  id      uuid    primary key default gen_random_uuid(),
  libelle text    not null,
  ordre   int     not null,
  actif   boolean not null default true
);

-- Unicité du libellé sans distinction de casse, actives comme archivées : une
-- réactivation ne crée jamais de doublon (même principe que D-024 et D-026).
create unique index casernes_libelle_unique_ci
  on public.casernes (lower(libelle));


-- -----------------------------------------------------------------------------
-- 2. Identité de l'utilisateur (D-057)
--    Prénom et nom : texte libre de 100 caractères au plus (l'interface retire
--    les espaces de début et de fin et refuse un champ vide). Caserne : clé
--    étrangère en mode restrict, une caserne choisie par un utilisateur ne peut
--    donc pas être supprimée (« archivez-la plutôt »).
-- -----------------------------------------------------------------------------
alter table public.profiles
  add column prenom text
    constraint profiles_prenom_longueur check (char_length(prenom) <= 100),
  add column nom text
    constraint profiles_nom_longueur check (char_length(nom) <= 100),
  add column caserne_id uuid
    constraint profiles_caserne_id_fkey
    references public.casernes (id) on delete restrict;

-- Index de la clé étrangère : la suppression d'une caserne vérifie qu'aucun
-- profil ne la référence.
create index profiles_caserne_id_idx
  on public.profiles (caserne_id);

-- nom_affichage : jamais lu ni écrit par l'application (seulement par le seed
-- et un test de sécurité, mis à jour avec cette migration).
alter table public.profiles drop column nom_affichage;


-- -----------------------------------------------------------------------------
-- 3. Protection du profil : liste autorisée (D-057)
--    Avant : seuls role et actif étaient protégés. Désormais, un utilisateur de
--    l'application qui n'est pas administrateur ne peut modifier QUE prenom,
--    nom et caserne_id : toute autre colonne (role, actif, id, et toute colonne
--    ajoutée plus tard) est refusée, avec le code 42501. Liste autorisée plutôt
--    que liste interdite : une nouvelle colonne est protégée sans y penser.
--    L'administrateur garde le droit de modifier tout profil (D-008). Les accès
--    d'administration de la base (postgres via le Studio ou psql, seed) restent
--    autorisés : c'est ainsi qu'est promu le premier administrateur.
--    Pas de security definer : current_user doit refléter l'appelant.
--    Le profil d'un autre utilisateur reste hors d'atteinte par la RLS : la
--    policy « profiles : modification de son profil ou admin » (migration 0001)
--    ne laisse voir à un utilisateur que son propre profil ; elle est inchangée.
-- -----------------------------------------------------------------------------
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon')
     and (to_jsonb(new) - array['prenom', 'nom', 'caserne_id'])
         is distinct from (to_jsonb(old) - array['prenom', 'nom', 'caserne_id'])
     and not public.is_admin()
  then
    raise exception 'Un utilisateur ne peut modifier dans son profil que son prénom, son nom et sa caserne'
      using errcode = '42501';
  end if;
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- 4. Droits et Row Level Security (D-009, D-057)
--    Référentiel unique et commun : lecture pour tout utilisateur connecté
--    (archivées comprises, pour afficher la caserne déjà choisie), écriture
--    réservée à l'administrateur, aucun droit pour anon. Supabase accorde par
--    défaut les droits des nouvelles tables à anon : on les retire.
-- -----------------------------------------------------------------------------
revoke all on table public.casernes from anon;

alter table public.casernes enable row level security;

create policy "casernes : lecture pour les connectés"
  on public.casernes for select to authenticated
  using (true);
create policy "casernes : ajout par l'admin"
  on public.casernes for insert to authenticated
  with check ((select public.is_admin()));
create policy "casernes : modification par l'admin"
  on public.casernes for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "casernes : suppression par l'admin"
  on public.casernes for delete to authenticated
  using ((select public.is_admin()));
