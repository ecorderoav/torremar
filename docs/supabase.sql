-- Torremar: base de datos para cuentas y partidas online.
-- Pega todo este archivo en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.


-- ---------------------------------------------------------------- perfiles
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (char_length(username) between 3 and 20),
  avatar text,
  banner text,
  bio text not null default '' check (char_length(bio) <= 200),
  country text not null default '',
  rating int not null default 1200,
  games_played int not null default 0,
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0,
  data jsonb not null default '{}'::jsonb,           -- progreso de aprendizaje (lecciones, puzzles, aperturas)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_username_lower on public.profiles (lower(username));
alter table public.profiles enable row level security;
drop policy if exists "perfiles visibles" on public.profiles;
create policy "perfiles visibles" on public.profiles for select using (true);
drop policy if exists "editar mi perfil" on public.profiles;
create policy "editar mi perfil" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
-- el rating y las estadísticas solo los cambia el servidor
revoke update on public.profiles from anon, authenticated;
grant update (username, avatar, banner, bio, country, data, updated_at) on public.profiles to authenticated;

-- crear el perfil al registrarse (el nombre viene de los metadatos del registro)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  base text := regexp_replace(coalesce(nullif(trim(new.raw_user_meta_data->>'username'), ''), 'jugador'), '[^A-Za-z0-9_\-ÁÉÍÓÚáéíóúÑñ]', '', 'g');
  u text;
begin
  if char_length(base) < 3 then base := 'jugador'; end if;
  base := left(base, 15);
  u := base;
  while exists (select 1 from public.profiles where lower(username) = lower(u)) loop
    u := base || floor(random() * 10000)::int;
  end loop;
  insert into public.profiles (id, username) values (new.id, u);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- partidas
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  white uuid references public.profiles(id) on delete set null,
  black uuid references public.profiles(id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished', 'aborted')),
  result text check (result in ('1-0', '0-1', '1/2-1/2')),
  reason text,
  moves text[] not null default '{}',
  ply int not null default 0,
  time_ms int not null default 600000,      -- 0 = sin reloj
  inc_ms int not null default 0,
  wtime int,
  btime int,
  last_move_at timestamptz,
  draw_offer text check (draw_offer in ('w', 'b')),
  rating_change int,                        -- puntos que gana (o pierde) el blanco
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists games_status on public.games (status);
create index if not exists games_white on public.games (white);
create index if not exists games_black on public.games (black);
alter table public.games enable row level security;
drop policy if exists "partidas visibles" on public.games;
create policy "partidas visibles" on public.games for select using (true);
-- no hay políticas de insert/update: todo pasa por las funciones de abajo
revoke insert, update, delete on public.games from anon, authenticated;

-- tiempo real
do $$ begin
  alter publication supabase_realtime add table public.games;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- color del jugador en una partida
create or replace function public._color(g public.games, uid uuid) returns text language sql immutable as $$
  select case when g.white = uid then 'w' when g.black = uid then 'b' else null end
$$;

-- cerrar una partida y actualizar el Elo de los dos jugadores
create or replace function public._close_game(p_id uuid, p_result text, p_reason text) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games; rw int; rb int; ew float; sw float; k int := 32; d int;
begin
  select * into g from games where id = p_id for update;
  if g.status <> 'playing' then return g; end if;
  if g.ply < 2 then
    update games set status = 'aborted', reason = 'partida cancelada', updated_at = now() where id = p_id returning * into g;
    return g;
  end if;
  select rating into rw from profiles where id = g.white;
  select rating into rb from profiles where id = g.black;
  ew := 1 / (1 + power(10, (rb - rw) / 400.0));
  sw := case p_result when '1-0' then 1 when '0-1' then 0 else 0.5 end;
  d := round(k * (sw - ew));
  update profiles set rating = greatest(100, rating + d), games_played = games_played + 1,
    wins = wins + (sw = 1)::int, losses = losses + (sw = 0)::int, draws = draws + (sw = 0.5)::int where id = g.white;
  update profiles set rating = greatest(100, rating - d), games_played = games_played + 1,
    wins = wins + (sw = 0)::int, losses = losses + (sw = 1)::int, draws = draws + (sw = 0.5)::int where id = g.black;
  update games set status = 'finished', result = p_result, reason = p_reason, rating_change = d, draw_offer = null, updated_at = now()
    where id = p_id returning * into g;
  return g;
end $$;
revoke execute on function public._close_game(uuid, text, text) from public, anon, authenticated;

-- crear un reto: p_color 'w', 'b' o 'r' (aleatorio)
create or replace function public.create_game(p_time int, p_inc int, p_color text) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games; c text := p_color;
begin
  if auth.uid() is null then raise exception 'Inicia sesión para jugar online.'; end if;
  if c not in ('w', 'b') then c := case when random() < 0.5 then 'w' else 'b' end; end if;
  -- solo un reto abierto por jugador
  update games set status = 'aborted', updated_at = now() where created_by = auth.uid() and status = 'waiting';
  insert into games (created_by, white, black, time_ms, inc_ms)
    values (auth.uid(), case when c = 'w' then auth.uid() end, case when c = 'b' then auth.uid() end,
            greatest(0, least(p_time, 3 * 3600000)), greatest(0, least(p_inc, 60000)))
    returning * into g;
  return g;
end $$;

create or replace function public.join_game(p_id uuid) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games;
begin
  if auth.uid() is null then raise exception 'Inicia sesión para jugar online.'; end if;
  select * into g from games where id = p_id for update;
  if g is null then raise exception 'La partida no existe.'; end if;
  if g.status <> 'waiting' then raise exception 'Este reto ya no está disponible.'; end if;
  if g.created_by = auth.uid() then raise exception 'No puedes aceptar tu propio reto.'; end if;
  update games set white = coalesce(white, auth.uid()), black = coalesce(black, auth.uid()), status = 'playing',
    wtime = time_ms, btime = time_ms, last_move_at = now(), updated_at = now()
    where id = p_id returning * into g;
  return g;
end $$;

-- hacer una jugada (p_ply = número de jugadas que ya había, para evitar duplicados)
create or replace function public.make_move(p_id uuid, p_uci text, p_ply int) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games; side text; left_ms int; elapsed int;
begin
  select * into g from games where id = p_id for update;
  if g is null or g.status <> 'playing' then raise exception 'La partida no está en juego.'; end if;
  if g.ply <> p_ply then raise exception 'out of sync'; end if;
  side := case when g.ply % 2 = 0 then 'w' else 'b' end;
  if public._color(g, auth.uid()) is distinct from side then raise exception 'No es tu turno.'; end if;
  if p_uci !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' then raise exception 'Jugada no válida.'; end if;
  if g.time_ms > 0 and g.ply >= 2 then
    elapsed := floor(extract(epoch from (now() - g.last_move_at)) * 1000);
    left_ms := (case when side = 'w' then g.wtime else g.btime end) - elapsed;
    if left_ms <= 0 then
      return public._close_game(p_id, case when side = 'w' then '0-1' else '1-0' end, 'tiempo');
    end if;
    left_ms := left_ms + g.inc_ms;
    if side = 'w' then g.wtime := left_ms; else g.btime := left_ms; end if;
  end if;
  update games set moves = array_append(moves, p_uci), ply = ply + 1, wtime = g.wtime, btime = g.btime,
    last_move_at = now(), draw_offer = null, updated_at = now()
    where id = p_id returning * into g;
  return g;
end $$;

-- final detectado por los clientes (jaque mate, ahogado, repetición...)
create or replace function public.finish_game(p_id uuid, p_result text, p_reason text) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games;
begin
  select * into g from games where id = p_id;
  if public._color(g, auth.uid()) is null then raise exception 'No juegas esta partida.'; end if;
  if p_result not in ('1-0', '0-1', '1/2-1/2') then raise exception 'Resultado no válido.'; end if;
  if p_reason not in ('jaque mate', 'ahogado', 'triple repetición', 'material insuficiente', 'regla de las 50 jugadas') then raise exception 'Motivo no válido.'; end if;
  return public._close_game(p_id, p_result, p_reason);
end $$;

create or replace function public.resign_game(p_id uuid) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games; c text;
begin
  select * into g from games where id = p_id;
  c := public._color(g, auth.uid());
  if c is null then raise exception 'No juegas esta partida.'; end if;
  return public._close_game(p_id, case when c = 'w' then '0-1' else '1-0' end, 'abandono');
end $$;

create or replace function public.offer_draw(p_id uuid) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games; c text;
begin
  select * into g from games where id = p_id;
  c := public._color(g, auth.uid());
  if c is null or g.status <> 'playing' then raise exception 'No puedes ofrecer tablas ahora.'; end if;
  update games set draw_offer = c, updated_at = now() where id = p_id returning * into g;
  return g;
end $$;

create or replace function public.answer_draw(p_id uuid, p_accept boolean) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games; c text;
begin
  select * into g from games where id = p_id;
  c := public._color(g, auth.uid());
  if c is null or g.draw_offer is null or g.draw_offer = c then raise exception 'No hay oferta de tablas.'; end if;
  if p_accept then return public._close_game(p_id, '1/2-1/2', 'acuerdo'); end if;
  update games set draw_offer = null, updated_at = now() where id = p_id returning * into g;
  return g;
end $$;

-- reclamar la victoria si al rival se le ha acabado el tiempo
create or replace function public.claim_timeout(p_id uuid) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games; side text; left_ms int;
begin
  select * into g from games where id = p_id;
  if g.status <> 'playing' or g.time_ms = 0 then return g; end if;
  side := case when g.ply % 2 = 0 then 'w' else 'b' end;
  left_ms := (case when side = 'w' then g.wtime else g.btime end) - floor(extract(epoch from (now() - g.last_move_at)) * 1000);
  if g.ply >= 2 and left_ms <= 0 then
    return public._close_game(p_id, case when side = 'w' then '0-1' else '1-0' end, 'tiempo');
  end if;
  return g;
end $$;

-- cancelar un reto o una partida que aún no ha empezado de verdad
create or replace function public.abort_game(p_id uuid) returns public.games
language plpgsql security definer set search_path = public as $$
declare g public.games;
begin
  select * into g from games where id = p_id for update;
  if g.status = 'waiting' and g.created_by = auth.uid() then
    update games set status = 'aborted', updated_at = now() where id = p_id returning * into g;
  elsif g.status = 'playing' and g.ply < 2 and public._color(g, auth.uid()) is not null then
    update games set status = 'aborted', reason = 'partida cancelada', updated_at = now() where id = p_id returning * into g;
  else
    raise exception 'Esta partida ya no se puede cancelar.';
  end if;
  return g;
end $$;

grant execute on function public.create_game(int, int, text), public.join_game(uuid), public.make_move(uuid, text, int),
  public.finish_game(uuid, text, text), public.resign_game(uuid), public.offer_draw(uuid), public.answer_draw(uuid, boolean),
  public.claim_timeout(uuid), public.abort_game(uuid) to authenticated;
