-- Linu Games : suivi anonyme. A coller une fois dans SQL Editor, puis Run.
create table public.events (
  k uuid primary key,
  ts timestamptz not null,
  visiteur uuid not null,
  seance uuid not null,
  nom text not null,
  jeu text not null,
  version text,
  appareil text,
  installe boolean,
  data jsonb not null default '{}'
);
create index events_ts on public.events (ts);
create index events_visiteur on public.events (visiteur, ts);
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;

-- Seule porte d'entree : valide, plafonne, efface apres 13 mois.
create function public.track(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare e jsonb;
begin
  if jsonb_typeof(p) is distinct from 'array' or jsonb_array_length(p) > 50 then return; end if;
  if (select count(*) from public.events where ts > now() - interval '1 day') > 30000 then return; end if;
  for e in select value from jsonb_array_elements(p) loop
    begin
      if e->>'n' not in ('app_open','game_open','session_end','tuto_step','tuto_done','tuto_skip','panel_open','refus','rage','error','settings_change','fenetre','progres')
         or e->>'j' not in ('menu','hospital','tower','ant','fleches','sudoku')
         or octet_length(coalesce(e->>'d','')) > 2000 then continue; end if;
      if (select count(*) from public.events where visiteur = (e->>'v')::uuid and ts > now() - interval '1 hour') >= 600 then continue; end if;
      insert into public.events values (
        (e->>'k')::uuid,
        now() - make_interval(secs => least(greatest((e->>'age')::numeric, 0), 2592000)),
        (e->>'v')::uuid, (e->>'s')::uuid, e->>'n', e->>'j',
        left(e->>'ver', 12), left(e->>'a', 10), (e->>'i')::boolean, coalesce(e->'d', '{}'))
      on conflict (k) do nothing;
    exception when others then continue;
    end;
  end loop;
  if random() < 0.01 then delete from public.events where ts < now() - interval '13 months'; end if;
end $$;
revoke execute on function public.track(jsonb) from public, anon, authenticated;
grant execute on function public.track(jsonb) to anon;
