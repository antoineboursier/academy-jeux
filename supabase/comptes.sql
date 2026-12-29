-- Comptes, profils et sauvegardes. À coller une fois dans SQL Editor, puis Run. Peut être relancé sans risque.
create table if not exists public.profils (
  id uuid primary key default gen_random_uuid(),
  compte uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pseudo text not null check (char_length(btrim(pseudo)) between 1 and 20),
  suivi boolean not null default false,
  cree timestamptz not null default now()
);
create index if not exists profils_compte on public.profils (compte);
create table if not exists public.saves (
  profil uuid not null references public.profils(id) on delete cascade,
  jeu text not null check (jeu in ('hospital','tower','ant','fleches','sudoku')),
  t bigint not null,
  rec jsonb not null check (octet_length(rec::text) < 1500000),
  appareil uuid not null,
  maj timestamptz not null default now(),
  avant jsonb,
  avant_le timestamptz,
  primary key (profil, jeu)
);
create table if not exists public.suivi_liens (
  visiteur uuid primary key,
  profil uuid not null references public.profils(id) on delete cascade,
  cree timestamptz not null default now()
);
create index if not exists suivi_liens_profil on public.suivi_liens (profil);

alter table public.profils enable row level security;
alter table public.saves enable row level security;
alter table public.suivi_liens enable row level security;
revoke all on public.profils, public.saves, public.suivi_liens from anon, authenticated;
grant select, insert, update, delete on public.profils, public.saves to authenticated;
grant select, insert, delete on public.suivi_liens to authenticated;

-- Chaque compte ne voit et ne modifie que ses profils
drop policy if exists a_moi on public.profils;
create policy a_moi on public.profils for all to authenticated
  using (compte = (select auth.uid())) with check (compte = (select auth.uid()));
drop policy if exists a_moi on public.saves;
create policy a_moi on public.saves for all to authenticated
  using (exists (select 1 from public.profils p where p.id = profil and p.compte = (select auth.uid())))
  with check (exists (select 1 from public.profils p where p.id = profil and p.compte = (select auth.uid())));
drop policy if exists a_moi on public.suivi_liens;
create policy a_moi on public.suivi_liens for all to authenticated
  using (exists (select 1 from public.profils p where p.id = profil and p.compte = (select auth.uid())))
  with check (exists (select 1 from public.profils p where p.id = profil and p.suivi and p.compte = (select auth.uid())));

-- Trois joueurs par compte ; retirer l'accord efface les liens avec les données de jeu
create or replace function public.profils_regles() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform pg_advisory_xact_lock(hashtext(new.compte::text));
    if (select count(*) from public.profils where compte = new.compte) >= 3 then raise exception 'trois_joueurs'; end if;
  elsif not new.suivi then
    delete from public.suivi_liens where profil = new.id;
  end if;
  return new;
end $$;
drop trigger if exists regles on public.profils;
create trigger regles before insert or update on public.profils for each row execute function public.profils_regles();

-- Filet de sécurité : la partie d'avant est gardée quand un autre appareil prend la suite, et une fois par jour
create or replace function public.saves_avant() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.maj := now(); new.avant := old.avant; new.avant_le := old.avant_le;
  if new.appareil <> old.appareil or old.avant_le is null or old.avant_le < now() - interval '1 day' then
    new.avant := old.rec; new.avant_le := now();
  end if;
  return new;
end $$;
drop trigger if exists avant on public.saves;
create trigger avant before update on public.saves for each row execute function public.saves_avant();

create or replace function public.effacer_compte() returns void
language sql security definer set search_path = '' as $$ delete from auth.users where id = auth.uid() $$;
revoke execute on function public.effacer_compte(), public.profils_regles(), public.saves_avant() from public, anon, authenticated;
grant execute on function public.effacer_compte() to authenticated;
