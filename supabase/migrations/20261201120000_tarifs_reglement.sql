-- =============================================================================
-- Migration 0005 — tarifs de base et coefficients (D-040, D-041, J3 étape 3.6)
--
-- * grade_base_rates : tarif de base horaire par grade, à date d'effet ;
-- * tarif_coefficients : coefficient par code de tarif (A, B, C, D,
--   ASTREINTE), à date d'effet ;
-- * activity_types.code_tarif : code de tarif d'une nature à taux fixe
--   (A, B, C ou D) ; nul pour une astreinte ou une intervention ;
-- * suppression de reference_rates (taux par grade et par nature), qui ne
--   contenait que des données fictives (aucune mise en production, D-041).
--
-- Aucune valeur n'est écrite ici : tarifs de base et coefficients sont saisis
-- par l'administrateur (le seed local n'insère que des valeurs de test).
--
-- Chaque contrainte porte un nom explicite : l'application reconnaît une
-- erreur à son code SQLSTATE et au nom de la contrainte (src/data/erreurs.ts).
-- Les choix techniques sont consignés dans D-043.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Tarifs de base par grade (D-041)
--    Montant horaire en euros à 2 décimales, positif ou nul (D-027) ; une
--    seule ligne par grade et par date d'effet. Un changement de barème ajoute
--    une ligne, jamais n'écrase l'historique (D-019).
-- -----------------------------------------------------------------------------
create table public.grade_base_rates (
  id              uuid primary key default gen_random_uuid(),
  grade_id        uuid not null
                    constraint grade_base_rates_grade_id_fkey
                    references public.grades (id) on delete restrict,
  montant_horaire numeric(10, 2) not null
                    constraint grade_base_rates_montant_positif_ou_nul check (montant_horaire >= 0),
  date_effet      date not null,
  constraint grade_base_rates_grade_date_unique unique (grade_id, date_effet)
);

-- L'index unique (grade_id, date_effet) couvre la clé étrangère grade_id et la
-- recherche du tarif en vigueur d'un grade : aucun autre index n'est utile.


-- -----------------------------------------------------------------------------
-- 2. Coefficients par code de tarif (D-041)
--    Code parmi A, B, C, D et ASTREINTE ; coefficient positif ou nul à
--    4 décimales ; une seule ligne par code et par date d'effet.
--    numeric(8, 4) : jusqu'à 9 999,9999.
-- -----------------------------------------------------------------------------
create table public.tarif_coefficients (
  id          uuid primary key default gen_random_uuid(),
  code        text not null
                constraint tarif_coefficients_code_valide
                check (code in ('A', 'B', 'C', 'D', 'ASTREINTE')),
  coefficient numeric(8, 4) not null
                constraint tarif_coefficients_coefficient_positif_ou_nul check (coefficient >= 0),
  date_effet  date not null,
  constraint tarif_coefficients_code_date_unique unique (code, date_effet)
);

-- L'index unique (code, date_effet) couvre la recherche du coefficient en
-- vigueur d'un code.


-- -----------------------------------------------------------------------------
-- 3. Code de tarif des natures à taux fixe (D-041)
--    Mode de calcul : « astreinte » (est_astreinte), « intervention »
--    (est_intervention), sinon « taux fixe » avec un code de tarif choisi par
--    l'administrateur. Une astreinte ou une intervention n'a pas de code.
--    Facultatif : une nature à taux fixe sans code donne « taux manquant ».
-- -----------------------------------------------------------------------------
alter table public.activity_types
  add column code_tarif text
    constraint activity_types_code_tarif_valide
    check (code_tarif in ('A', 'B', 'C', 'D'));

alter table public.activity_types
  add constraint activity_types_code_tarif_mode
  check (code_tarif is null or not (est_astreinte or est_intervention));


-- -----------------------------------------------------------------------------
-- 4. Suppression de reference_rates (D-041)
--    Ses policies, son index, ses contraintes et ses clés étrangères sont
--    supprimés avec elle. Aucune fonction, vue ni trigger n'en dépend.
-- -----------------------------------------------------------------------------
drop table public.reference_rates;


-- -----------------------------------------------------------------------------
-- 5. Droits et Row Level Security (D-009, D-041)
--    Référentiel unique et commun : lecture pour tout utilisateur connecté,
--    écriture réservée à l'administrateur, aucun droit pour anon. Supabase
--    accorde par défaut les droits des nouvelles tables à anon : on les retire.
-- -----------------------------------------------------------------------------
revoke all on table public.grade_base_rates, public.tarif_coefficients from anon;

alter table public.grade_base_rates   enable row level security;
alter table public.tarif_coefficients enable row level security;

create policy "grade_base_rates : lecture pour les connectés"
  on public.grade_base_rates for select to authenticated
  using (true);
create policy "grade_base_rates : ajout par l'admin"
  on public.grade_base_rates for insert to authenticated
  with check ((select public.is_admin()));
create policy "grade_base_rates : modification par l'admin"
  on public.grade_base_rates for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "grade_base_rates : suppression par l'admin"
  on public.grade_base_rates for delete to authenticated
  using ((select public.is_admin()));

create policy "tarif_coefficients : lecture pour les connectés"
  on public.tarif_coefficients for select to authenticated
  using (true);
create policy "tarif_coefficients : ajout par l'admin"
  on public.tarif_coefficients for insert to authenticated
  with check ((select public.is_admin()));
create policy "tarif_coefficients : modification par l'admin"
  on public.tarif_coefficients for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "tarif_coefficients : suppression par l'admin"
  on public.tarif_coefficients for delete to authenticated
  using ((select public.is_admin()));
