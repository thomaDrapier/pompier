-- =============================================================================
-- Étape 3.8 : verrou du mode de calcul d'une nature (D-050)
--
-- « Est une intervention » et le code de tarif décident du calcul d'une nature
-- (D-040, D-041). Comme « est une astreinte » (D-022), ils sont modifiables
-- tant qu'aucune activité, de QUELQUE utilisateur que ce soit, n'utilise la
-- nature ; ils sont verrouillés ensuite. Pour changer le calcul d'une nature
-- utilisée : créer une nouvelle nature et archiver l'ancienne (D-018).
-- Le libellé, le code et l'ordre restent modifiables à tout moment (D-023).
--
-- Fonction sœur de verrouiller_est_astreinte() (D-022), et non extension de
-- celle-ci : code et message distincts (SPV02), pour que l'interface sache
-- quel indicateur est en cause ; la règle de D-022 reste intacte.
-- nature_utilisee() reste le moyen pour l'interface de savoir si une nature a
-- servi (case grisée avant toute tentative).
-- =============================================================================

-- security definer (comme D-022) : sous la RLS, l'administrateur ne voit pas
-- les activités des autres utilisateurs, et une nature utilisée par eux seuls
-- serait jugée libre. La fonction ne renvoie AUCUNE donnée d'activité :
-- seulement un refus, au code et au message fixes (D-022, D-029).
-- search_path vide : tous les noms sont entièrement qualifiés.
create function public.verrouiller_mode_calcul()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.est_intervention is distinct from old.est_intervention
     or new.code_tarif is distinct from old.code_tarif then
    -- Verrou exclusif sur la nature, tenu jusqu'à la fin de la transaction,
    -- pour la même raison qu'en D-022 : une activité créée au même instant ne
    -- doit pas échapper à la vérification.
    perform 1
    from public.activity_types t
    where t.id = old.id
    for update;

    if exists (
      select 1
      from public.activities a
      where a.activity_type_id = old.id
    ) then
      -- Code dédié (classe « SPV », propre à l'application) et message stable,
      -- reconnus ensemble par l'interface. Aucune autre donnée.
      raise exception 'mode_calcul_verrouille' using errcode = 'SPV02';
    end if;
  end if;
  return new;
end;
$$;

-- Fonction de trigger : jamais appelée directement par un utilisateur.
revoke execute on function public.verrouiller_mode_calcul() from public, anon, authenticated;

create trigger activity_types_verrouiller_mode_calcul
  before update of est_intervention, code_tarif on public.activity_types
  for each row execute function public.verrouiller_mode_calcul();
