-- Linu Games : temps a battre. A coller une fois dans SQL Editor, puis Run.
-- Ne renvoie que des chiffres agreges, et rien sous 10 joueurs.
-- Grille commune (niveau, defi du jour) : la premiere reussite de chacun, ecartee si elle a eu de l'aide.
-- Sudoku libre : la mediane de chacun sur ses grilles sans aide, par difficulte.
create index if not exists events_reussites on public.events (jeu, (data->>'g')) where nom = 'progres' and data ? 'fin';

create or replace function public.defi(p_jeu text, p_g text, p_niveau text default '') returns jsonb
language sql stable security definer set search_path = '' as $$
  with r as (
    select visiteur, ts, (data->>'temps')::numeric as t, data->>'aide' as aide from public.events
    where nom = 'progres' and data ? 'fin' and jeu = p_jeu and data->>'g' = p_g
      and (p_g <> 'libre' or data->>'niveau' = p_niveau)
      and case when data->>'temps' ~ '^[0-9]{1,5}$' then (data->>'temps')::int >= 3 else false end
  ), j as (
    select t from (select distinct on (visiteur) t, aide from r where p_g <> 'libre' order by visiteur, ts) premier where aide = '0'
    union all
    select (percentile_cont(0.5) within group (order by t))::numeric from r where p_g = 'libre' and aide = '0' group by visiteur
  )
  select case when count(*) >= 10 then jsonb_build_object(
    'n', count(*), 'med', round((percentile_cont(0.5) within group (order by t))::numeric),
    'top', round((percentile_cont(0.1) within group (order by t))::numeric), 'min', round(min(t))) end
  from j
$$;
revoke execute on function public.defi(text, text, text) from public, anon, authenticated;
grant execute on function public.defi(text, text, text) to anon;
