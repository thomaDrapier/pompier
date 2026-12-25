-- =============================================================================
-- J4 — Droits explicites sur les tables (D-062, D-063)
--
-- Jusqu'ici, aucune migration n'accordait les droits du rôle authenticated
-- (utilisateur connecté) : elles comptaient sur les droits par défaut de
-- Supabase. Une base récente ne les donne plus, et l'application y reçoit
-- « permission denied » (42501).
--
-- Deux contrôles se complètent dans PostgreSQL :
--   - les DROITS (ci-dessous) disent si un rôle peut toucher à une table ;
--   - la Row Level Security (inchangée) dit quelles LIGNES il voit ou modifie.
--
-- Les droits sont d'abord tous retirés, puis accordés : le résultat est le même
-- que la base ait déjà reçu les droits par défaut (recette) ou non (production).
--
-- Aucune policy modifiée, aucun droit ajouté à service_role, aucune donnée.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Remise à zéro
--    anon (visiteur non connecté) : aucun droit, rappel de D-009.
--    authenticated : retire notamment TRUNCATE (vider une table entière), que
--    la RLS ne contrôle pas, ainsi que REFERENCES, TRIGGER et MAINTAIN, inutiles
--    à l'application (D-063).
-- -----------------------------------------------------------------------------
revoke all on table
  public.profiles, public.grades, public.casernes, public.activity_types,
  public.grade_base_rates, public.tarif_coefficients,
  public.user_grade_history, public.activities
from anon, authenticated;


-- -----------------------------------------------------------------------------
-- 2. Droits de l'utilisateur connecté
--    Accordés sur les 8 tables ; la RLS filtre ensuite les lignes et réserve
--    l'écriture du référentiel à l'administrateur. Une table sans policy pour
--    une opération (ajout ou suppression d'un profil, par exemple) la refuse
--    toujours.
-- -----------------------------------------------------------------------------
grant select, insert, update, delete on table
  public.profiles, public.grades, public.casernes, public.activity_types,
  public.grade_base_rates, public.tarif_coefficients,
  public.user_grade_history, public.activities
to authenticated;
