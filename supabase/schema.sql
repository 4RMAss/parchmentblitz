-- =========================================================
-- ParchmentBlitz · cuentas y ranking global (Supabase)
-- Se puede ejecutar varias veces sin perder datos.
--
-- Las tablas viven en el esquema "private", que la API no expone.
-- El juego solo puede usar las funciones públicas del final.
-- Las preguntas se cargan aparte: contienen las respuestas y
-- no deben subirse a este repositorio público.
-- =========================================================
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.questions (
  id          integer generated always as identity primary key,
  category    text not null check (category in ('general', 'history', 'geography', 'science')),
  es_q        text not null unique,
  en_q        text not null,
  es_options  text[] not null check (cardinality(es_options) = 4), -- la correcta va primero
  en_options  text[] not null check (cardinality(en_options) = 4), -- mismo orden que es_options
  active      boolean not null default true
);

create table if not exists private.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  nickname    text not null,
  hidden      boolean not null default false, -- true: no aparece en el ranking
  created_at  timestamptz not null default now()
);
alter table private.profiles add column if not exists nickname_changed_at timestamptz; -- null: nunca lo cambió
create unique index if not exists profiles_nickname_key on private.profiles (lower(nickname));

create table if not exists private.games (
  id          uuid primary key default gen_random_uuid(),   -- secreto del jugador
  share_code  text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  user_id     uuid references auth.users (id) on delete cascade,
  category    text not null,
  ranked      boolean not null,
  score       integer not null default 0,
  created_at  timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists games_board_idx on private.games (user_id, category, score desc)
  where ranked and finished_at is not null;
create index if not exists games_created_idx on private.games (created_at);

create table if not exists private.rounds (
  game_id      uuid not null references private.games (id) on delete cascade,
  n            smallint not null,
  question_id  integer not null references private.questions (id),
  option_order smallint[] not null,
  served_at    timestamptz,
  answered_at  timestamptz,
  choice       smallint,
  points       smallint not null default 0,
  timed_out    boolean not null default false,
  primary key (game_id, n)
);

alter table private.questions enable row level security;
alter table private.profiles  enable row level security;
alter table private.games     enable row level security;
alter table private.rounds    enable row level security;

-- Funciones de versiones anteriores que ya no se usan
drop function if exists public.claim_game(uuid);
drop function if exists public.get_nickname();

-- ---------- Empezar partida (solo con cuenta) ----------
-- Con p_code (código de un reto) se repiten las preguntas del retador; esas
-- partidas son amistosas y no puntúan, porque las preguntas ya son conocidas.
create or replace function public.start_game(p_category text, p_code text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_rival private.games;
  v_game  private.games;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if p_category is null or p_category not in ('general', 'history', 'geography', 'science') then
    raise exception 'bad_category';
  end if;

  -- Límite contra abuso
  if (select count(*) from private.games where user_id = v_uid and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'rate_limit';
  end if;

  -- Limpieza ocasional de partidas abandonadas (y de invitados, de cuando se permitían)
  if random() < 0.02 then
    delete from private.games
    where (finished_at is null and created_at < now() - interval '1 day')
       or (user_id is null and created_at < now() - interval '30 days');
  end if;

  if p_code is not null then
    select * into v_rival from private.games
    where share_code = p_code and category = p_category and finished_at is not null;
  end if;

  insert into private.games (user_id, category, ranked)
  values (v_uid, p_category, v_rival.id is null)
  returning * into v_game;

  insert into private.rounds (game_id, n, question_id, option_order)
  select v_game.id, q.n, q.id,
         array(select x from generate_series(0, 3) as x order by md5(random()::text || q.id::text || x::text))
  from (
    select r.n, r.question_id as id from private.rounds r where r.game_id = v_rival.id
    union all
    select row_number() over ()::smallint, p.id
    from (select id from private.questions
          where category = p_category and active and v_rival.id is null
          order by random() limit 7) p
  ) q;

  return jsonb_build_object('id', v_game.id, 'ranked', v_game.ranked,
    'rival_score', v_rival.score,
    'rival_name', (select nickname from private.profiles where user_id = v_rival.user_id and not hidden));
end $$;

-- ---------- Pedir la siguiente pregunta ----------
-- El reloj del servidor empieza aquí. Repetir la llamada no lo reinicia.
create or replace function public.next_question(p_game uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game  private.games;
  v_round private.rounds;
  v_q     private.questions;
begin
  select * into v_game from private.games where id = p_game for update;
  if not found or v_game.user_id is distinct from auth.uid() then
    raise exception 'game_not_found';
  end if;

  select * into v_round from private.rounds
  where game_id = p_game and answered_at is null order by n limit 1;
  if not found then raise exception 'game_finished'; end if;

  update private.rounds set served_at = coalesce(served_at, clock_timestamp())
  where game_id = p_game and n = v_round.n;
  select * into v_q from private.questions where id = v_round.question_id;

  return jsonb_build_object(
    'n', v_round.n,
    'es', jsonb_build_object('q', v_q.es_q, 'options',
      (select jsonb_agg(v_q.es_options[o + 1] order by i) from unnest(v_round.option_order) with ordinality as t(o, i))),
    'en', jsonb_build_object('q', v_q.en_q, 'options',
      (select jsonb_agg(v_q.en_options[o + 1] order by i) from unnest(v_round.option_order) with ordinality as t(o, i))));
end $$;

-- ---------- Responder ----------
-- El servidor mide el tiempo. Del que declara el navegador solo se acepta
-- una diferencia de hasta 1,5 s, para compensar conexiones lejanas.
create or replace function public.answer_question(p_game uuid, p_n integer, p_choice integer, p_elapsed_ms integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game    private.games;
  v_round   private.rounds;
  v_correct integer;
  v_elapsed numeric;
begin
  select * into v_game from private.games where id = p_game for update;
  if not found or v_game.user_id is distinct from auth.uid() then
    raise exception 'game_not_found';
  end if;
  select * into v_round from private.rounds where game_id = p_game and n = p_n;
  if not found or v_round.served_at is null then raise exception 'not_served'; end if;
  v_correct := array_position(v_round.option_order, 0::smallint) - 1;

  -- Si ya estaba respondida (reintento de red) se devuelve el mismo resultado
  if v_round.answered_at is null then
    v_elapsed := greatest(coalesce(p_elapsed_ms, 0), 0,
      extract(epoch from clock_timestamp() - v_round.served_at) * 1000 - 1500);
    v_round.answered_at := clock_timestamp();
    v_round.timed_out := p_choice is null or v_elapsed >= 10000;
    v_round.choice := case when p_choice between 0 and 3 then p_choice end;
    v_round.points := case when not v_round.timed_out and p_choice = v_correct
      then 100 + 10 * ceil((10000 - v_elapsed) / 1000) else 0 end;

    update private.rounds
    set answered_at = v_round.answered_at, timed_out = v_round.timed_out,
        choice = v_round.choice, points = v_round.points
    where game_id = p_game and n = p_n;

    update private.games
    set score = score + v_round.points,
        finished_at = case when exists (select 1 from private.rounds where game_id = p_game and answered_at is null)
                      then null else clock_timestamp() end
    where id = p_game returning * into v_game;
  end if;

  return jsonb_build_object('correct', v_correct, 'points', v_round.points, 'timed_out', v_round.timed_out,
    'score', v_game.score, 'share_code', case when v_game.finished_at is not null then v_game.share_code end);
end $$;

-- ---------- Perfil ----------
-- El nombre de usuario se puede corregir una vez; después, una vez cada 30 días.
create or replace function private.next_nickname_change(p_changed_at timestamptz)
returns timestamptz language sql immutable set search_path = '' as $$
  select p_changed_at + interval '720 hours';
$$;

-- can_change_at: null si ya puede cambiarlo
create or replace function public.get_profile()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nickname', nickname, 'can_change_at',
    case when private.next_nickname_change(nickname_changed_at) > now()
         then private.next_nickname_change(nickname_changed_at) end)
  from private.profiles where user_id = auth.uid();
$$;

create or replace function public.set_nickname(p_nickname text)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text := btrim(regexp_replace(
    regexp_replace(coalesce(p_nickname, ''), '[\u0001-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]', '', 'g'),
    '\s+', ' ', 'g'));
  v_old  private.profiles;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if char_length(v_name) not between 2 and 18 then raise exception 'nickname_length'; end if;

  select * into v_old from private.profiles where user_id = auth.uid() for update;
  if not found then
    insert into private.profiles (user_id, nickname) values (auth.uid(), v_name);
  elsif v_old.nickname <> v_name then
    if private.next_nickname_change(v_old.nickname_changed_at) > now() then
      raise exception 'nickname_cooldown';
    end if;
    update private.profiles set nickname = v_name, nickname_changed_at = now() where user_id = auth.uid();
  end if;
  return v_name;
exception when unique_violation then raise exception 'nickname_taken';
end $$;

create or replace function public.delete_account()
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  delete from auth.users where id = auth.uid(); -- borra en cascada perfil y partidas
end $$;

-- ---------- Ranking ----------
-- Suma la mejor partida de cada categoría (o una sola si se indica).
-- La semana empieza el lunes a las 00:00 UTC. En empate, gana quien llegó antes.
create or replace function public.leaderboard(p_category text default null, p_weekly boolean default false)
returns jsonb language sql stable security definer set search_path = '' as $$
  with best as (
    select distinct on (g.user_id, g.category) g.user_id, g.score, g.finished_at
    from private.games g
    where g.ranked and g.finished_at is not null and g.user_id is not null and g.score > 0
      and (p_category is null or g.category = p_category)
      and (not p_weekly or g.finished_at >= date_trunc('week', now() at time zone 'utc') at time zone 'utc')
    order by g.user_id, g.category, g.score desc, g.finished_at
  ), board as (
    select b.user_id, p.nickname, sum(b.score) as score,
           row_number() over (order by sum(b.score) desc, max(b.finished_at)) as pos
    from best b join private.profiles p on p.user_id = b.user_id and not p.hidden
    group by b.user_id, p.nickname
  )
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(jsonb_build_object('pos', pos, 'nickname', nickname, 'score', score,
              'me', coalesce(user_id = auth.uid(), false)) order by pos) from board where pos <= 50), '[]'::jsonb),
    'me', (select jsonb_build_object('pos', pos, 'nickname', nickname, 'score', score, 'me', true)
           from board where user_id = auth.uid()));
$$;

-- ---------- Permisos: solo lo imprescindible ----------
revoke all on function public.start_game(text, text), public.next_question(uuid),
  public.answer_question(uuid, integer, integer, integer), public.get_profile(),
  public.set_nickname(text), public.delete_account(), public.leaderboard(text, boolean),
  private.next_nickname_change(timestamptz) from public, anon, authenticated;
grant execute on function public.leaderboard(text, boolean) to anon, authenticated;
grant execute on function public.start_game(text, text), public.next_question(uuid),
  public.answer_question(uuid, integer, integer, integer), public.get_profile(),
  public.set_nickname(text), public.delete_account() to authenticated;
