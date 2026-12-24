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
  category    text not null check (category in ('general', 'history', 'geography', 'science', 'football')),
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

alter table private.rounds add column if not exists extra_time boolean not null default false; -- comodín +5 s
alter table private.rounds add column if not exists doubled    boolean not null default false; -- antiguo comodín x2, ya no se usa
alter table private.rounds add column if not exists second_chance boolean not null default false; -- comodín doble oportunidad
alter table private.rounds add column if not exists first_choice  smallint;                       -- primer intento fallido con ese comodín
alter table private.rounds add column if not exists removed    smallint[];                     -- comodín 50:50: posiciones tachadas

-- Sala de duelo en vivo: cada jugador tiene su propia partida con las mismas
-- preguntas. El avance de la sala lo decide siempre el servidor.
create table if not exists private.rooms (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 8),
  category      text not null,
  host          uuid not null references private.games (id) on delete cascade,
  guest         uuid references private.games (id) on delete cascade,
  host_name     text not null,
  guest_name    text,
  host_seen     timestamptz not null default now(),
  guest_seen    timestamptz,
  host_rematch  boolean not null default false,
  guest_rematch boolean not null default false,
  n             smallint not null default 0, -- pregunta actual; 0 = sala de espera
  starts_at     timestamptz,                 -- cuándo se muestra la pregunta actual
  closed_at     timestamptz,                 -- cuándo terminaron ambos de responderla
  finished      boolean not null default false,
  created_at    timestamptz not null default now()
);
create unique index if not exists rooms_host_key  on private.rooms (host);
create unique index if not exists rooms_guest_key on private.rooms (guest);
alter table private.games add column if not exists in_room boolean not null default false;

-- Tienda: lo que se vende y lo que tiene cada jugador
create table if not exists private.items (
  id        text primary key,
  kind      text not null check (kind in ('power', 'title', 'frame')),
  coins     integer check (coins > 0),    -- null: no se vende por monedas
  diamonds  integer check (diamonds > 0),
  n_half    integer not null default 0,   -- comodines que entrega
  n_time    integer not null default 0,
  n_chance  integer not null default 0,
  sort      integer not null
);
insert into private.items (id, kind, coins, diamonds, n_half, n_time, n_chance, sort) values
  ('time',          'power', 60,   3,    0, 1, 0, 1),
  ('half',          'power', 80,   4,    1, 0, 0, 2),
  ('chance',        'power', 100,  5,    0, 0, 1, 3),
  ('pack',          'power', null, 50,   5, 5, 5, 4),
  ('title_scribe',  'title', 500,  25,   0, 0, 0, 10),
  ('title_keeper',  'title', 500,  25,   0, 0, 0, 11),
  ('title_sage',    'title', 500,  25,   0, 0, 0, 12),
  ('title_blitz',   'title', 500,  25,   0, 0, 0, 13),
  ('frame_bronze',  'frame', null, 50,   0, 0, 0, 20),
  ('frame_emerald', 'frame', null, 80,   0, 0, 0, 21),
  ('frame_gold',    'frame', null, 120,  0, 0, 0, 22),
  ('frame_fire',    'frame', null, 150,  0, 0, 0, 23)
on conflict (id) do update set kind = excluded.kind, coins = excluded.coins, diamonds = excluded.diamonds,
  n_half = excluded.n_half, n_time = excluded.n_time, n_chance = excluded.n_chance, sort = excluded.sort;

create table if not exists private.wallets (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  coins     integer not null default 0 check (coins >= 0),
  diamonds  integer not null default 0 check (diamonds >= 0),
  n_half    integer not null default 3 check (n_half >= 0),   -- regalo de bienvenida: 3 de cada
  n_time    integer not null default 3 check (n_time >= 0),
  n_chance  integer not null default 3 check (n_chance >= 0),
  hits      integer not null default 0,                       -- aciertos premiados
  streak    integer not null default 0,                       -- días seguidos entrando
  last_day  date,
  owned     text[] not null default '{}',
  frame     text references private.items (id),
  title     text references private.items (id)
);

-- Plata: se gana jugando con amigos y cuesta el doble que las monedas normales
alter table private.items   add column if not exists silver integer check (silver > 0);
update private.items set silver = coins * 2 where silver is distinct from coins * 2;
alter table private.wallets add column if not exists silver       integer not null default 0 check (silver >= 0);
alter table private.wallets add column if not exists silver_today integer not null default 0; -- ganada en silver_day
alter table private.wallets add column if not exists silver_day   date;
alter table private.games   add column if not exists silver       integer not null default 0; -- premio de la partida

-- Amigos. El código (#K7P2QX) es público: sirve para enviar una solicitud.
create or replace function private.new_code()
returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 6);
$$;
alter table private.profiles add column if not exists code    text not null default private.new_code();
alter table private.profiles add column if not exists seen_at timestamptz;                    -- última señal con el juego abierto
alter table private.profiles add column if not exists busy    boolean not null default false; -- está en una partida
create unique index if not exists profiles_code_key on private.profiles (code);

alter table private.questions drop constraint if exists questions_category_check;
alter table private.questions add constraint questions_category_check
  check (category in ('general', 'history', 'geography', 'science', 'football'));

-- Las salas usan el mismo tipo de código, corto para poder dictarlo
alter table private.rooms alter column code set default private.new_code();

create table if not exists private.friendships (
  a            uuid not null references auth.users (id) on delete cascade, -- siempre a < b: una fila por pareja
  b            uuid not null references auth.users (id) on delete cascade,
  requested_by uuid not null,
  accepted     boolean not null default false,
  wins_a       integer not null default 0,
  wins_b       integer not null default 0,
  created_at   timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index if not exists friendships_b_idx on private.friendships (b);

create table if not exists private.blocks (
  user_id uuid not null references auth.users (id) on delete cascade,
  blocked uuid not null references auth.users (id) on delete cascade,
  primary key (user_id, blocked)
);

-- Retos entre amigos: en vivo (room_id) o guardados (sender_game)
create table if not exists private.duels (
  id             uuid primary key default gen_random_uuid(),
  sender         uuid not null references auth.users (id) on delete cascade,
  receiver       uuid not null references auth.users (id) on delete cascade,
  category       text not null,
  room_id        uuid references private.rooms (id) on delete cascade,
  sender_game    uuid references private.games (id) on delete cascade,
  receiver_game  uuid references private.games (id) on delete set null,
  declined       boolean not null default false,
  started_at     timestamptz,  -- cuándo empezó a jugar quien lo recibió
  done_at        timestamptz,
  sender_score   integer,
  receiver_score integer,
  sender_seen    boolean not null default false, -- ya vio el resultado
  created_at     timestamptz not null default now()
);
create index if not exists duels_sender_idx   on private.duels (sender);
create index if not exists duels_receiver_idx on private.duels (receiver);
create index if not exists duels_room_idx     on private.duels (room_id);
create index if not exists duels_sgame_idx    on private.duels (sender_game);
create index if not exists duels_rgame_idx    on private.duels (receiver_game);

alter table private.friendships enable row level security;
alter table private.blocks      enable row level security;
alter table private.duels       enable row level security;
alter table private.items     enable row level security;
alter table private.wallets   enable row level security;
alter table private.questions enable row level security;
alter table private.profiles  enable row level security;
alter table private.games     enable row level security;
alter table private.rounds    enable row level security;
alter table private.rooms     enable row level security;

-- ---------- Funciones internas ----------
create or replace function private.clean_name(p_name text)
returns text language sql immutable set search_path = '' as $$
  select btrim(left(btrim(regexp_replace(
    regexp_replace(coalesce(p_name, ''), '[\u0001-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]', '', 'g'),
    '\s+', ' ', 'g')), 40));
$$;

-- Foto de la cuenta de Google. Cada usuario puede editar sus metadatos, así
-- que solo se aceptan imágenes alojadas por Google.
create or replace function private.avatar(p_user uuid)
returns text language sql stable set search_path = '' as $$
  select substring(raw_user_meta_data ->> 'avatar_url' from '^https://lh[0-9]+\.googleusercontent\.com/[A-Za-z0-9_=/.-]{1,250}$')
  from auth.users where id = p_user;
$$;

-- ---------- Billetera ----------
create or replace function private.open_wallet(p_user uuid)
returns void language sql volatile set search_path = '' as $$
  insert into private.wallets (user_id) values (p_user) on conflict do nothing;
$$;

-- 1 moneda por acierto y 25 diamantes cada 1000. Devuelve los diamantes ganados.
create or replace function private.reward(p_user uuid, p_hits integer)
returns integer language plpgsql volatile set search_path = '' as $$
declare v_hits integer; v_diamonds integer;
begin
  perform private.open_wallet(p_user);
  update private.wallets set coins = coins + p_hits, hits = hits + p_hits
  where user_id = p_user returning hits into v_hits;
  v_diamonds := 25 * (v_hits / 1000 - (v_hits - p_hits) / 1000);
  if v_diamonds > 0 then
    update private.wallets set diamonds = diamonds + v_diamonds where user_id = p_user;
  end if;
  return v_diamonds;
end $$;

-- Gasta comodines; error si no tiene suficientes
create or replace function private.spend_powers(p_user uuid, p_half integer, p_time integer, p_chance integer)
returns void language plpgsql volatile set search_path = '' as $$
begin
  perform private.open_wallet(p_user);
  update private.wallets set n_half = n_half - p_half, n_time = n_time - p_time, n_chance = n_chance - p_chance
  where user_id = p_user and n_half >= p_half and n_time >= p_time and n_chance >= p_chance;
  if not found then raise exception 'no_powerups'; end if;
end $$;

create or replace function private.wallet_json(p_user uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('coins', coins, 'diamonds', diamonds, 'silver', silver,
    'silver_today', case when silver_day = (now() at time zone 'utc')::date then silver_today else 0 end,
    'powers', jsonb_build_object('half', n_half, 'time', n_time, 'chance', n_chance),
    'to_diamonds', 1000 - hits % 1000, 'streak', streak, 'owned', to_jsonb(owned), 'frame', frame, 'title', title)
  from private.wallets where user_id = p_user;
$$;

create or replace function private.frame(p_user uuid)
returns text language sql stable set search_path = '' as $$
  select frame from private.wallets where user_id = p_user;
$$;

-- ---------- Marcador entre amigos ----------
create or replace function private.tally(p_u uuid, p_u_score integer, p_v uuid, p_v_score integer)
returns void language sql volatile set search_path = '' as $$
  update private.friendships set
    wins_a = wins_a + (case when a = p_u then p_u_score > p_v_score else p_v_score > p_u_score end)::int,
    wins_b = wins_b + (case when b = p_u then p_u_score > p_v_score else p_v_score > p_u_score end)::int
  where a = least(p_u, p_v) and b = greatest(p_u, p_v) and accepted;
$$;

-- Premio por un duelo terminado contra un amigo: 1 de plata por acierto y 3 por
-- ganar, hasta 40 al día para que no convenga jugar contra uno mismo
create or replace function private.pay_silver(p_game uuid, p_rival uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_game  private.games;
  v_rival private.games;
  v_today date := (now() at time zone 'utc')::date;
  v_pay   integer := 0;
begin
  select * into v_game from private.games where id = p_game;
  select * into v_rival from private.games where id = p_rival;
  if v_game.finished_at is not null and private.are_friends(v_game.user_id, v_rival.user_id) then
    perform private.open_wallet(v_game.user_id);
    update private.wallets set silver_day = v_today, silver_today = 0
    where user_id = v_game.user_id and silver_day is distinct from v_today;
    select count(*) filter (where points > 0) + case when v_game.score > v_rival.score then 3 else 0 end
    into v_pay from private.rounds where game_id = p_game;
    select greatest(0, least(v_pay, 40 - silver_today)) into v_pay
    from private.wallets where user_id = v_game.user_id for update;
    update private.wallets set silver = silver + v_pay, silver_today = silver_today + v_pay where user_id = v_game.user_id;
  end if;
  update private.games set silver = v_pay where id = p_game;
end $$;

-- Cierra un reto guardado, una sola vez
create or replace function private.settle_duel(p_duel uuid, p_score integer)
returns void language plpgsql volatile set search_path = '' as $$
declare v_duel private.duels;
begin
  update private.duels d set done_at = now(), receiver_score = p_score,
    sender_score = (select score from private.games where id = d.sender_game)
  where id = p_duel and done_at is null returning * into v_duel;
  if found then
    perform private.tally(v_duel.sender, v_duel.sender_score, v_duel.receiver, v_duel.receiver_score);
    perform private.pay_silver(v_duel.sender_game, v_duel.receiver_game);
    perform private.pay_silver(v_duel.receiver_game, v_duel.sender_game);
  end if;
end $$;

-- Crea una partida vacía tras comprobar la categoría y los límites contra abuso
create or replace function private.new_game(p_category text, p_ranked boolean, p_in_room boolean)
returns private.games language plpgsql volatile set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_game private.games;
begin
  if p_category is null or p_category not in ('general', 'history', 'geography', 'science', 'football') then
    raise exception 'bad_category';
  end if;
  if v_uid is not null then
    if (select count(*) from private.games where user_id = v_uid and created_at > now() - interval '1 hour') >= 60 then
      raise exception 'rate_limit';
    end if;
  elsif (select count(*) from private.games where user_id is null and created_at > now() - interval '1 minute') >= 120 then
    raise exception 'rate_limit';
  end if;

  -- Limpieza ocasional: abandonadas, salas viejas y partidas de invitados
  if random() < 0.02 then
    delete from private.games
    where ((finished_at is null or in_room) and created_at < now() - interval '1 day')
       or (user_id is null and created_at < now() - interval '30 days');
  end if;

  insert into private.games (user_id, category, ranked, in_room)
  values (v_uid, p_category, p_ranked, p_in_room) returning * into v_game;
  return v_game;
end $$;

-- Elige 7 preguntas al azar y baraja sus opciones
create or replace function private.deal_questions(p_game uuid, p_category text)
returns void language sql volatile set search_path = '' as $$
  insert into private.rounds (game_id, n, question_id, option_order)
  select p_game, row_number() over (), q.id,
         array(select x from generate_series(0, 3) as x order by md5(random()::text || q.id::text || x::text))
  from (select id from private.questions where category = p_category and active order by random() limit 7) q;
$$;

-- Pregunta en ambos idiomas, sin la respuesta
create or replace function private.question_json(p_round private.rounds)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'n', p_round.n,
    'es', jsonb_build_object('q', q.es_q, 'options',
      (select jsonb_agg(q.es_options[o + 1] order by i) from unnest(p_round.option_order) with ordinality as t(o, i))),
    'en', jsonb_build_object('q', q.en_q, 'options',
      (select jsonb_agg(q.en_options[o + 1] order by i) from unnest(p_round.option_order) with ordinality as t(o, i))))
  from private.questions q where q.id = p_round.question_id;
$$;

-- Partida propia, bloqueada para modificarla
create or replace function private.own_game(p_game uuid)
returns private.games language plpgsql volatile set search_path = '' as $$
declare v_game private.games;
begin
  select * into v_game from private.games where id = p_game for update;
  if not found or (v_game.user_id is not null and v_game.user_id is distinct from auth.uid()) then
    raise exception 'game_not_found';
  end if;
  return v_game;
end $$;

-- ---------- Empezar partida ----------
-- Con p_code (código de un reto) se repiten las preguntas del retador; esas
-- partidas son amistosas y no puntúan, porque las preguntas ya son conocidas.
create or replace function public.start_game(p_category text, p_code text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_rival private.games;
  v_game  private.games;
begin
  if p_code is not null then
    select * into v_rival from private.games
    where share_code = p_code and category = p_category and finished_at is not null and not in_room;
  end if;
  v_game := private.new_game(p_category, v_rival.id is null, false);
  if v_rival.id is null then
    perform private.deal_questions(v_game.id, p_category);
  else
    insert into private.rounds (game_id, n, question_id, option_order)
    select v_game.id, n, question_id, option_order from private.rounds where game_id = v_rival.id;
  end if;

  return jsonb_build_object('id', v_game.id, 'ranked', v_game.ranked, 'saved', v_game.user_id is not null,
    'rival_score', v_rival.score,
    'rival_name', (select nickname from private.profiles where user_id = v_rival.user_id and not hidden),
    'rival_frame', (select private.frame(user_id) from private.profiles where user_id = v_rival.user_id and not hidden),
    'rival_avatar', (select private.avatar(user_id) from private.profiles where user_id = v_rival.user_id and not hidden));
end $$;

-- ---------- Pedir la siguiente pregunta ----------
-- El reloj del servidor empieza aquí. Repetir la llamada no lo reinicia.
create or replace function public.next_question(p_game uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game  private.games := private.own_game(p_game);
  v_round private.rounds;
begin
  if v_game.in_room then raise exception 'game_not_found'; end if; -- en vivo las reparte la sala
  select * into v_round from private.rounds
  where game_id = p_game and answered_at is null order by n limit 1;
  if not found then raise exception 'game_finished'; end if;
  update private.rounds set served_at = coalesce(served_at, clock_timestamp())
  where game_id = p_game and n = v_round.n;
  return private.question_json(v_round);
end $$;

-- ---------- Comodines: cada uno, una vez por partida ----------
--   half:   tacha dos respuestas incorrectas
--   time:   5 segundos más
--   chance: si falla, puede elegir otra opción por la mitad de los puntos
-- Con cuenta se gastan los del inventario; los invitados tienen uno de cada
-- por partida. Al usar uno, el reloj se congela 3 segundos. half y chance no se pueden
-- juntar en la misma pregunta, porque asegurarían el acierto.
create or replace function private.limit_ms(p_round private.rounds)
returns integer language sql immutable set search_path = '' as $$
  select case when p_round.extra_time then 15000 else 10000 end;
$$;

-- Tiempo que no cuenta: 3 s por comodín y 1,5 s de red tras un primer intento fallido
create or replace function private.free_ms(p_round private.rounds)
returns integer language sql immutable set search_path = '' as $$
  select 3000 * ((p_round.removed is not null)::int + p_round.extra_time::int + p_round.second_chance::int)
       + 1500 * (p_round.first_choice is not null)::int;
$$;

create or replace function public.use_powerup(p_game uuid, p_n integer, p_kind text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game  private.games := private.own_game(p_game);
  v_round private.rounds;
begin
  if p_kind is null or p_kind not in ('half', 'time', 'chance') then raise exception 'bad_powerup'; end if;
  select * into v_round from private.rounds where game_id = p_game and n = p_n;
  if not found or v_round.served_at is null or v_round.answered_at is not null then
    raise exception 'powerup_unavailable';
  end if;
  if (p_kind = 'half' and v_round.second_chance) or (p_kind = 'chance' and v_round.removed is not null) then
    raise exception 'powerup_unavailable';
  end if;
  if exists (select 1 from private.rounds where game_id = p_game and n <> p_n
             and case p_kind when 'half' then removed is not null when 'time' then extra_time else second_chance end) then
    raise exception 'powerup_used';
  end if;
  -- Repetir la llamada (reintento de red) no gasta otro
  if v_game.user_id is not null and not (case p_kind when 'half' then v_round.removed is not null
       when 'time' then v_round.extra_time else v_round.second_chance end) then
    perform private.spend_powers(v_game.user_id, (p_kind = 'half')::int, (p_kind = 'time')::int, (p_kind = 'chance')::int);
  end if;

  update private.rounds set
    extra_time = extra_time or p_kind = 'time',
    second_chance = second_chance or p_kind = 'chance',
    removed = case when p_kind = 'half' and removed is null then array(
      select (i - 1)::smallint from unnest(option_order) with ordinality as t(o, i)
      where o <> 0 order by random() limit 2) else removed end
  where game_id = p_game and n = p_n returning * into v_round;
  return jsonb_build_object('removed', v_round.removed);
end $$;

-- ---------- Responder ----------
-- El servidor mide el tiempo. Del que declara el navegador solo se acepta
-- una diferencia de hasta 1,5 s, para compensar conexiones lejanas.
create or replace function public.answer_question(p_game uuid, p_n integer, p_choice integer, p_elapsed_ms integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game    private.games := private.own_game(p_game);
  v_round   private.rounds;
  v_correct integer;
  v_elapsed numeric;
  v_limit   integer;
  v_coins    integer := 0;
  v_diamonds integer := 0;
begin
  select * into v_round from private.rounds where game_id = p_game and n = p_n;
  if not found or v_round.served_at is null then raise exception 'not_served'; end if;
  v_correct := array_position(v_round.option_order, 0::smallint) - 1;

  -- Si ya estaba respondida (reintento de red) se devuelve el mismo resultado
  if v_round.answered_at is null then
    v_limit := private.limit_ms(v_round);
    v_elapsed := greatest(coalesce(p_elapsed_ms, 0), 0,
      extract(epoch from clock_timestamp() - v_round.served_at) * 1000 - 1500 - private.free_ms(v_round));
    v_round.timed_out := p_choice is null or v_elapsed >= v_limit;

    -- Doble oportunidad: el primer fallo no cierra la pregunta ni revela la correcta.
    -- Repetir la misma opción es un reintento de red, no el segundo intento.
    if v_round.second_chance and not v_round.timed_out and p_choice <> v_correct
       and coalesce(v_round.first_choice, p_choice) = p_choice then
      update private.rounds set first_choice = p_choice where game_id = p_game and n = p_n;
      return jsonb_build_object('retry', true);
    end if;

    v_round.answered_at := clock_timestamp();
    v_round.choice := case when p_choice between 0 and 3 then p_choice end;
    v_round.points := case when not v_round.timed_out and p_choice = v_correct
      then (100 + 10 * ceil(least(v_limit - v_elapsed, 10000) / 1000)) / case when v_round.first_choice is null then 1 else 2 end
      else 0 end;

    update private.rounds
    set answered_at = v_round.answered_at, timed_out = v_round.timed_out,
        choice = v_round.choice, points = v_round.points
    where game_id = p_game and n = p_n;

    update private.games
    set score = score + v_round.points,
        finished_at = case when exists (select 1 from private.rounds where game_id = p_game and answered_at is null)
                      then null else clock_timestamp() end
    where id = p_game returning * into v_game;

    -- Solo premian las partidas normales con cuenta: en los duelos ya se
    -- conocen las preguntas o se podría jugar contra uno mismo
    if v_round.points > 0 and v_game.ranked and v_game.user_id is not null then
      v_coins := 1;
      v_diamonds := private.reward(v_game.user_id, 1);
    end if;
    if v_game.finished_at is not null and not v_game.in_room then
      perform private.settle_duel(d.id, v_game.score) from private.duels d where d.receiver_game = p_game;
    end if;
  end if;

  return jsonb_build_object('correct', v_correct, 'points', v_round.points, 'timed_out', v_round.timed_out,
    'second', v_round.first_choice is not null, 'coins', v_coins, 'diamonds', v_diamonds,
    'silver', (select silver from private.games where id = p_game),
    'score', v_game.score, 'share_code', case when v_game.finished_at is not null then v_game.share_code end);
end $$;

-- ---------- Guardar una partida jugada como invitado ----------
-- Los comodines usados se descuentan de la cuenta. Así, jugar como invitado
-- no sirve para subir al ranking con comodines gratis sin límite.
create or replace function public.claim_game(p_game uuid)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare v_used record;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  update private.games set user_id = auth.uid()
  where id = p_game and user_id is null and ranked and finished_at > now() - interval '1 day';
  if not found then return false; end if;
  select count(removed)::int as half, count(*) filter (where extra_time)::int as extra,
         count(*) filter (where second_chance)::int as chance, count(*) filter (where points > 0)::int as hits
  into v_used from private.rounds where game_id = p_game;
  perform private.spend_powers(auth.uid(), v_used.half, v_used.extra, v_used.chance);
  perform private.reward(auth.uid(), v_used.hits);
  return true;
end $$;

-- ---------- Tienda ----------
-- Artículos y, con cuenta, la billetera. También cuenta los días seguidos:
-- cada 7 se regala un comodín al azar. Los días cambian a las 00:00 UTC.
create or replace function public.get_shop()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_today date := (now() at time zone 'utc')::date;
  v_streak integer;
  v_gift  text;
begin
  if v_uid is not null then
    perform private.open_wallet(v_uid);
    update private.wallets set streak = case when last_day = v_today - 1 then streak + 1 else 1 end, last_day = v_today
    where user_id = v_uid and last_day is distinct from v_today returning streak into v_streak;
    if found and v_streak % 7 = 0 then
      v_gift := (array['half', 'time', 'chance'])[1 + floor(random() * 3)::int];
      update private.wallets set n_half = n_half + (v_gift = 'half')::int, n_time = n_time + (v_gift = 'time')::int,
        n_chance = n_chance + (v_gift = 'chance')::int where user_id = v_uid;
    end if;
  end if;
  return jsonb_build_object(
    'items', (select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'coins', coins, 'diamonds', diamonds, 'silver', silver) order by sort) from private.items),
    'wallet', private.wallet_json(v_uid), 'gift', v_gift);
end $$;

create or replace function public.buy_item(p_item text, p_currency text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_item private.items;
  v_price integer;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  select * into v_item from private.items where id = p_item;
  v_price := case p_currency when 'coins' then v_item.coins when 'diamonds' then v_item.diamonds when 'silver' then v_item.silver end;
  if v_price is null then raise exception 'not_for_sale'; end if;
  perform private.open_wallet(v_uid);
  if exists (select 1 from private.wallets where user_id = v_uid and p_item = any (owned)) then
    raise exception 'already_owned';
  end if;

  update private.wallets set
    coins = coins - case when p_currency = 'coins' then v_price else 0 end,
    diamonds = diamonds - case when p_currency = 'diamonds' then v_price else 0 end,
    silver = silver - case when p_currency = 'silver' then v_price else 0 end,
    n_half = n_half + v_item.n_half, n_time = n_time + v_item.n_time, n_chance = n_chance + v_item.n_chance,
    owned = case when v_item.kind = 'power' then owned else owned || p_item end,
    title = case when v_item.kind = 'title' then p_item else title end,
    frame = case when v_item.kind = 'frame' then p_item else frame end
  where user_id = v_uid and not (p_item = any (owned))
    and case p_currency when 'coins' then coins when 'silver' then silver else diamonds end >= v_price;
  if not found then raise exception 'not_enough'; end if;
  return private.wallet_json(v_uid);
end $$;

-- Pone (o quita, si ya estaba puesto) un título o un marco comprado
create or replace function public.equip_item(p_item text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_kind text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select kind into v_kind from private.items where id = p_item;
  update private.wallets set
    title = case when v_kind = 'title' then nullif(p_item, title) else title end,
    frame = case when v_kind = 'frame' then nullif(p_item, frame) else frame end
  where user_id = auth.uid() and p_item = any (owned);
  if not found then raise exception 'not_owned'; end if;
  return private.wallet_json(auth.uid());
end $$;

-- ---------- Duelo en vivo ----------
create or replace function private.player_name(p_name text)
returns text language plpgsql stable set search_path = '' as $$
declare v_name text;
begin
  select nickname into v_name from private.profiles where user_id = auth.uid();
  v_name := coalesce(v_name, private.clean_name(p_name));
  if char_length(v_name) not between 1 and 18 then raise exception 'nickname_length'; end if;
  return v_name;
end $$;

create or replace function public.create_room(p_category text, p_name text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text := private.player_name(p_name);
  v_game private.games := private.new_game(p_category, false, true);
  v_code text;
begin
  perform private.deal_questions(v_game.id, p_category);
  insert into private.rooms (category, host, host_name) values (p_category, v_game.id, v_name) returning code into v_code;
  return jsonb_build_object('id', v_game.id, 'code', v_code);
end $$;

-- Datos de la invitación, antes de entrar. null si la sala no existe o ya está llena.
create or replace function public.room_info(p_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('host', host_name, 'category', category)
  from private.rooms where code = p_code and guest is null and created_at > now() - interval '2 hours';
$$;

create or replace function public.join_room(p_code text, p_name text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text := private.player_name(p_name);
  v_room private.rooms;
  v_game private.games;
begin
  select * into v_room from private.rooms
  where code = p_code and guest is null and created_at > now() - interval '2 hours' for update;
  if not found then raise exception 'room_unavailable'; end if;
  v_game := private.new_game(v_room.category, false, true);
  insert into private.rounds (game_id, n, question_id, option_order)
  select v_game.id, n, question_id, option_order from private.rounds where game_id = v_room.host;
  update private.rooms set guest = v_game.id, guest_name = v_name, guest_seen = clock_timestamp() where id = v_room.id;
  return jsonb_build_object('id', v_game.id, 'code', v_room.code);
end $$;

-- ¿Terminó este jugador la pregunta? (respondió, se le acabó el tiempo o se desconectó)
create or replace function private.round_done(p_game uuid, p_n smallint, p_starts timestamptz, p_seen timestamptz)
returns boolean language sql volatile set search_path = '' as $$
  select r.answered_at is not null
      or p_seen < clock_timestamp() - interval '8 seconds'
      or clock_timestamp() > coalesce(r.served_at, p_starts)
         + (private.limit_ms(r) + private.free_ms(r) + 2500) * interval '1 millisecond'
  from private.rounds r where game_id = p_game and n = p_n;
$$;

create or replace function private.close_round(p_game uuid, p_n smallint)
returns void language sql volatile set search_path = '' as $$
  update private.rounds set answered_at = clock_timestamp(), timed_out = true
  where game_id = p_game and n = p_n and answered_at is null;
  update private.games set finished_at = clock_timestamp() where id = p_game and p_n = 7;
$$;

-- Aciertos (true/false) de las preguntas ya respondidas
create or replace function private.hits(p_game uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(points > 0 order by n), '[]'::jsonb)
  from private.rounds where game_id = p_game and answered_at is not null;
$$;

-- El juego consulta esta función cada segundo: marca presencia, hace avanzar
-- la sala si toca y devuelve lo que ese jugador puede ver.
create or replace function public.room_state(p_game uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me      private.games;
  v_rival   private.games;
  v_room    private.rooms;
  v_is_host boolean;
  v_now     timestamptz;
  v_mine    private.rounds;
  v_other   private.rounds;
  v_phase   text;
  v_seen    timestamptz;
begin
  -- Se bloquea primero la sala para que los dos jugadores no se crucen
  select * into v_room from private.rooms where host = p_game or guest = p_game for update;
  if not found then raise exception 'room_not_found'; end if;
  v_me := private.own_game(p_game);
  v_now := clock_timestamp();
  v_is_host := v_room.host = p_game;
  if v_is_host then v_room.host_seen := v_now; else v_room.guest_seen := v_now; end if;

  if v_room.guest is not null and not v_room.finished then
    if v_room.n = 0 then
      -- Empieza cuando los dos están mirando la sala
      if least(v_room.host_seen, v_room.guest_seen) > v_now - interval '4 seconds' then
        v_room.n := 1;
        v_room.starts_at := v_now + interval '4 seconds';
      end if;
    elsif v_room.closed_at is null then
      if v_now >= v_room.starts_at
         and private.round_done(v_room.host, v_room.n, v_room.starts_at, v_room.host_seen)
         and private.round_done(v_room.guest, v_room.n, v_room.starts_at, v_room.guest_seen) then
        perform private.close_round(v_room.host, v_room.n);
        perform private.close_round(v_room.guest, v_room.n);
        v_room.closed_at := v_now;
      end if;
    elsif v_now >= v_room.closed_at + interval '3 seconds' then
      if v_room.n = 7 then
        v_room.finished := true;
        perform private.tally(h.user_id, h.score, g.user_id, g.score)
        from private.games h, private.games g where h.id = v_room.host and g.id = v_room.guest;
        perform private.pay_silver(v_room.host, v_room.guest);
        perform private.pay_silver(v_room.guest, v_room.host);
      else
        v_room.n := v_room.n + 1;
        v_room.starts_at := v_now + interval '1.2 seconds';
        v_room.closed_at := null;
      end if;
    end if;
  end if;

  update private.rooms set host_seen = v_room.host_seen, guest_seen = v_room.guest_seen, n = v_room.n,
    starts_at = v_room.starts_at, closed_at = v_room.closed_at, finished = v_room.finished
  where id = v_room.id;

  v_phase := case
    when v_room.finished then 'finished'
    when v_room.n = 0 then 'lobby'
    when v_room.closed_at is not null then 'reveal'
    when v_now < v_room.starts_at then 'countdown'
    else 'question' end;

  if v_phase = 'question' then
    update private.rounds set served_at = coalesce(served_at, v_now) where game_id = p_game and n = v_room.n;
  end if;
  select * into v_me from private.games where id = p_game;
  select * into v_mine from private.rounds where game_id = p_game and n = v_room.n;
  select * into v_rival from private.games where id = case when v_is_host then v_room.guest else v_room.host end;
  select * into v_other from private.rounds where game_id = v_rival.id and n = v_room.n;
  v_seen := case when v_is_host then v_room.guest_seen else v_room.host_seen end;

  return jsonb_build_object(
    'phase', v_phase, 'code', v_room.code, 'category', v_room.category, 'n', v_room.n,
    'invited', case when v_room.guest is null then (
      select jsonb_build_object('name', p.nickname, 'code', p.code, 'avatar', private.avatar(p.user_id),
               'frame', private.frame(p.user_id), 'declined', d.declined)
      from private.duels d join private.profiles p on p.user_id = d.receiver where d.room_id = v_room.id limit 1) end,
    'starts_in', greatest(0, round(extract(epoch from v_room.starts_at - v_now) * 1000)),
    'question', case when v_phase in ('question', 'reveal') then private.question_json(v_mine) end,
    'me', jsonb_build_object(
      'name', case when v_is_host then v_room.host_name else v_room.guest_name end,
      'avatar', private.avatar(v_me.user_id), 'frame', private.frame(v_me.user_id),
      'score', v_me.score, 'hits', private.hits(p_game), 'silver', v_me.silver,
      'answered', v_mine.answered_at is not null, 'choice', v_mine.choice, 'points', v_mine.points,
      'timed_out', v_mine.timed_out, 'removed', v_mine.removed, 'extra_time', v_mine.extra_time,
      'second_chance', v_mine.second_chance, 'first_choice', v_mine.first_choice, 'second', v_mine.first_choice is not null,
      'elapsed', greatest(0, round(extract(epoch from v_now - v_mine.served_at) * 1000) - private.free_ms(v_mine)),
      'correct', case when v_mine.answered_at is not null then array_position(v_mine.option_order, 0::smallint) - 1 end,
      'used', (select jsonb_build_object('half', coalesce(bool_or(removed is not null), false),
                 'time', coalesce(bool_or(extra_time), false), 'chance', coalesce(bool_or(second_chance), false))
               from private.rounds where game_id = p_game),
      'rematch', case when v_is_host then v_room.host_rematch else v_room.guest_rematch end),
    'rival', case when v_rival.id is not null then jsonb_build_object(
      'name', case when v_is_host then v_room.guest_name else v_room.host_name end,
      'avatar', private.avatar(v_rival.user_id), 'frame', private.frame(v_rival.user_id),
      'online', v_seen > v_now - interval '8 seconds',
      'score', v_rival.score, 'hits', private.hits(v_rival.id),
      'answered', v_other.answered_at is not null, 'points', v_other.points,
      -- Qué eligió el rival solo se ve después de responder
      'choice', case when v_mine.answered_at is not null then v_other.choice end,
      'rematch', case when v_is_host then v_room.guest_rematch else v_room.host_rematch end) end);
end $$;

create or replace function public.room_rematch(p_game uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_room private.rooms;
begin
  select * into v_room from private.rooms where (host = p_game or guest = p_game) and finished for update;
  if not found then raise exception 'room_not_found'; end if;
  perform private.own_game(p_game);
  v_room.host_rematch := v_room.host_rematch or v_room.host = p_game;
  v_room.guest_rematch := v_room.guest_rematch or v_room.guest = p_game;
  if v_room.host_rematch and v_room.guest_rematch then
    delete from private.rounds where game_id in (v_room.host, v_room.guest);
    update private.games set score = 0, finished_at = null, created_at = now() where id in (v_room.host, v_room.guest);
    perform private.deal_questions(v_room.host, v_room.category);
    insert into private.rounds (game_id, n, question_id, option_order)
    select v_room.guest, n, question_id, option_order from private.rounds where game_id = v_room.host;
    update private.rooms set n = 0, starts_at = null, closed_at = null, finished = false,
      host_rematch = false, guest_rematch = false where id = v_room.id;
  else
    update private.rooms set host_rematch = v_room.host_rematch, guest_rematch = v_room.guest_rematch where id = v_room.id;
  end if;
end $$;

create or replace function public.leave_room(p_game uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_room private.rooms;
begin
  select * into v_room from private.rooms where host = p_game or guest = p_game for update;
  if not found then return; end if;
  perform private.own_game(p_game);
  if v_room.guest is null then
    delete from private.games where id = p_game; -- nadie había entrado: se borra la sala
  else
    update private.rooms set
      host_seen = case when host = p_game then 'epoch'::timestamptz else host_seen end,
      guest_seen = case when guest = p_game then 'epoch'::timestamptz else guest_seen end
    where id = v_room.id;
  end if;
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
  v_name text := private.clean_name(p_nickname);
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

-- ---------- Amigos ----------
create or replace function private.user_by_code(p_code text)
returns uuid language sql stable set search_path = '' as $$
  select user_id from private.profiles where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
$$;

create or replace function private.are_friends(p_u uuid, p_v uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from private.friendships where a = least(p_u, p_v) and b = greatest(p_u, p_v) and accepted);
$$;

-- Lo que un jugador ve de otro
create or replace function private.player_json(p_user uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('code', p.code, 'name', p.nickname, 'avatar', private.avatar(p.user_id), 'frame', w.frame, 'title', w.title)
  from private.profiles p left join private.wallets w on w.user_id = p.user_id where p.user_id = p_user;
$$;

-- El juego la consulta cada pocos segundos: marca presencia y devuelve amigos,
-- solicitudes, retos y resultados. p_seen: el jugador está viendo la lista.
create or replace function public.get_friends(p_busy boolean default false, p_seen boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  update private.profiles set seen_at = clock_timestamp(), busy = coalesce(p_busy, false) where user_id = v_uid;
  if not found then return jsonb_build_object('code', null); end if;

  -- Quien acepta un reto guardado y lo abandona se queda con los puntos que llevaba
  perform private.settle_duel(d.id, coalesce((select score from private.games where id = d.receiver_game), 0))
  from private.duels d
  where (d.sender = v_uid or d.receiver = v_uid) and d.done_at is null and d.started_at < now() - interval '15 minutes';
  delete from private.duels where (sender = v_uid or receiver = v_uid) and created_at < now() - interval '30 days';

  select jsonb_build_object(
    'code', (select code from private.profiles where user_id = v_uid),
    'friends', coalesce((select jsonb_agg(private.player_json(f.other) || jsonb_build_object(
        'status', case when p.seen_at is null or p.seen_at < now() - interval '35 seconds' then 'offline' when p.busy then 'playing' else 'online' end,
        'wins', f.mine, 'losses', f.theirs,
        'waiting', exists (select 1 from private.duels d join private.games g on g.id = d.sender_game
          where d.sender = v_uid and d.receiver = f.other and d.done_at is null and g.finished_at is not null
            and d.created_at > now() - interval '7 days'))
        order by p.seen_at is not null and p.seen_at > now() - interval '35 seconds' desc, lower(p.nickname))
      from (select case when a = v_uid then b else a end as other, case when a = v_uid then wins_a else wins_b end as mine,
              case when a = v_uid then wins_b else wins_a end as theirs
            from private.friendships where (a = v_uid or b = v_uid) and accepted) f
      join private.profiles p on p.user_id = f.other), '[]'::jsonb),
    'requests', coalesce((select jsonb_agg(private.player_json(requested_by) order by created_at desc)
      from private.friendships where (a = v_uid or b = v_uid) and not accepted and requested_by <> v_uid), '[]'::jsonb),
    'sent', coalesce((select jsonb_agg(private.player_json(case when a = v_uid then b else a end) order by created_at desc)
      from private.friendships where (a = v_uid or b = v_uid) and not accepted and requested_by = v_uid), '[]'::jsonb),
    'blocked', coalesce((select jsonb_agg(private.player_json(blocked)) from private.blocks where user_id = v_uid), '[]'::jsonb),
    'challenges', coalesce((select jsonb_agg(private.player_json(d.sender) || jsonb_build_object(
        'id', d.id, 'live', d.room_id is not null, 'category', d.category, 'score', g.score) order by d.created_at desc)
      from private.duels d
      left join private.rooms r on r.id = d.room_id
      left join private.games g on g.id = d.sender_game
      where d.receiver = v_uid and not d.declined and d.started_at is null
        and (r.guest is null and r.host_seen > now() - interval '10 seconds'
          or g.finished_at is not null and d.created_at > now() - interval '7 days')), '[]'::jsonb),
    'results', coalesce((select jsonb_agg(x.entry order by x.done_at desc) from (
        select d.done_at, private.player_json(case when d.sender = v_uid then d.receiver else d.sender end) || jsonb_build_object(
          'silver', (select silver from private.games where id = case when d.sender = v_uid then d.sender_game else d.receiver_game end),
          'id', d.id, 'category', d.category, 'new', d.sender = v_uid and not d.sender_seen,
          'mine', case when d.sender = v_uid then d.sender_score else d.receiver_score end,
          'theirs', case when d.sender = v_uid then d.receiver_score else d.sender_score end) as entry
        from private.duels d where (d.sender = v_uid or d.receiver = v_uid) and d.done_at is not null
        order by d.done_at desc limit 5) x), '[]'::jsonb))
  into v_result;

  if p_seen then
    update private.duels set sender_seen = true where sender = v_uid and done_at is not null and not sender_seen;
  end if;
  return v_result;
end $$;

-- Envía una solicitud. Si la otra persona ya había enviado la suya, quedan como amigos.
create or replace function public.add_friend(p_code text)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_other uuid := private.user_by_code(p_code);
  v_row   private.friendships;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from private.profiles where user_id = v_uid) then raise exception 'no_username'; end if;
  if v_other = v_uid then raise exception 'own_code'; end if;
  -- A quien está bloqueado no se le dice: para él, el código no existe
  if v_other is null or exists (select 1 from private.blocks where user_id = v_other and blocked = v_uid) then
    raise exception 'friend_not_found';
  end if;
  if exists (select 1 from private.blocks where user_id = v_uid and blocked = v_other) then raise exception 'friend_blocked'; end if;
  if (select count(*) from private.friendships where a = v_uid or b = v_uid) >= 100 then raise exception 'friends_full'; end if;

  insert into private.friendships (a, b, requested_by) values (least(v_uid, v_other), greatest(v_uid, v_other), v_uid)
  on conflict (a, b) do update set accepted = private.friendships.accepted or private.friendships.requested_by <> v_uid
  returning * into v_row;
  return case when v_row.accepted then 'friends' else 'sent' end;
end $$;

-- accept | remove (también rechaza o cancela una solicitud) | block | unblock
create or replace function public.friend_action(p_code text, p_action text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_other uuid := private.user_by_code(p_code);
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if v_other is null or v_other = v_uid then raise exception 'friend_not_found'; end if;
  if p_action = 'accept' then
    update private.friendships set accepted = true
    where a = least(v_uid, v_other) and b = greatest(v_uid, v_other) and requested_by = v_other;
    if not found then raise exception 'friend_not_found'; end if;
  elsif p_action in ('remove', 'block') then
    delete from private.friendships where a = least(v_uid, v_other) and b = greatest(v_uid, v_other);
    delete from private.duels where done_at is null and started_at is null
      and (sender = v_uid and receiver = v_other or sender = v_other and receiver = v_uid);
    if p_action = 'block' then
      insert into private.blocks (user_id, blocked) values (v_uid, v_other) on conflict do nothing;
    end if;
  elsif p_action = 'unblock' then
    delete from private.blocks where user_id = v_uid and blocked = v_other;
  else
    raise exception 'bad_action';
  end if;
end $$;

-- Reta a un amigo. En vivo se abre una sala; si no, quien reta juega primero y
-- el reto queda guardado 7 días. Son amistosas: no dan monedas ni ranking.
create or replace function public.challenge_friend(p_code text, p_category text, p_live boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_other uuid := private.user_by_code(p_code);
  v_room  jsonb;
  v_game  private.games;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if v_other is null or not private.are_friends(v_uid, v_other) then raise exception 'friend_not_found'; end if;

  if p_live then
    if not exists (select 1 from private.profiles where user_id = v_other and not busy and seen_at > now() - interval '35 seconds') then
      raise exception 'friend_offline';
    end if;
    delete from private.duels where sender = v_uid and receiver = v_other and room_id is not null;
    v_room := public.create_room(p_category, null);
    insert into private.duels (sender, receiver, category, room_id)
    select v_uid, v_other, p_category, id from private.rooms where host = (v_room ->> 'id')::uuid;
    return v_room;
  end if;

  if exists (select 1 from private.duels d join private.games g on g.id = d.sender_game
             where d.sender = v_uid and d.receiver = v_other and d.done_at is null
               and g.finished_at is not null and d.created_at > now() - interval '7 days') then
    raise exception 'duel_pending';
  end if;
  delete from private.duels where sender = v_uid and receiver = v_other and done_at is null and sender_game is not null;
  v_game := private.new_game(p_category, false, false);
  perform private.deal_questions(v_game.id, p_category);
  insert into private.duels (sender, receiver, category, sender_game) values (v_uid, v_other, p_category, v_game.id);
  return jsonb_build_object('id', v_game.id, 'ranked', false, 'saved', true);
end $$;

create or replace function public.accept_challenge(p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_duel private.duels;
  v_game private.games;
  v_room jsonb;
begin
  select * into v_duel from private.duels
  where id = p_id and receiver = v_uid and not declined and started_at is null for update;
  if not found or not private.are_friends(v_uid, v_duel.sender) then raise exception 'challenge_gone'; end if;

  if v_duel.room_id is not null then
    v_room := public.join_room((select code from private.rooms where id = v_duel.room_id), null);
    delete from private.duels where id = p_id;
    return v_room || jsonb_build_object('live', true);
  end if;

  if not exists (select 1 from private.games where id = v_duel.sender_game and finished_at is not null) then
    raise exception 'challenge_gone';
  end if;
  v_game := private.new_game(v_duel.category, false, false);
  insert into private.rounds (game_id, n, question_id, option_order)
  select v_game.id, n, question_id, option_order from private.rounds where game_id = v_duel.sender_game;
  update private.duels set started_at = now(), receiver_game = v_game.id where id = p_id;
  return jsonb_build_object('id', v_game.id, 'live', false, 'ranked', false, 'saved', true, 'category', v_duel.category,
    'rival', private.player_json(v_duel.sender) || jsonb_build_object('score', (select score from private.games where id = v_duel.sender_game)));
end $$;

create or replace function public.decline_challenge(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  -- En vivo se marca para avisar a quien espera en la sala; el guardado se borra
  update private.duels set declined = true where id = p_id and receiver = auth.uid() and room_id is not null;
  delete from private.duels where id = p_id and receiver = auth.uid() and room_id is null and started_at is null;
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
  ), shown as (
    select b.pos, b.user_id = auth.uid() as mine, jsonb_build_object('pos', b.pos, 'nickname', b.nickname, 'score', b.score,
             'avatar', private.avatar(b.user_id), 'frame', w.frame, 'title', w.title, 'me', coalesce(b.user_id = auth.uid(), false)) as entry
    from board b left join private.wallets w on w.user_id = b.user_id
    where b.pos <= 50 or b.user_id = auth.uid()
  )
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(entry order by pos) from shown where pos <= 50), '[]'::jsonb),
    'me', (select entry from shown where mine));
$$;

-- ---------- Permisos: solo lo imprescindible ----------
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.start_game(text, text), public.next_question(uuid),
  public.answer_question(uuid, integer, integer, integer), public.use_powerup(uuid, integer, text),
  public.claim_game(uuid), public.create_room(text, text), public.room_info(text), public.join_room(text, text),
  public.room_state(uuid), public.room_rematch(uuid), public.leave_room(uuid), public.get_profile(),
  public.set_nickname(text), public.delete_account(), public.leaderboard(text, boolean),
  public.get_shop(), public.buy_item(text, text), public.equip_item(text),
  public.get_friends(boolean, boolean), public.add_friend(text), public.friend_action(text, text),
  public.challenge_friend(text, text, boolean), public.accept_challenge(uuid), public.decline_challenge(uuid)
  from public, anon, authenticated;
grant execute on function public.start_game(text, text), public.next_question(uuid),
  public.answer_question(uuid, integer, integer, integer), public.use_powerup(uuid, integer, text),
  public.create_room(text, text), public.room_info(text), public.join_room(text, text),
  public.room_state(uuid), public.room_rematch(uuid), public.leave_room(uuid),
  public.leaderboard(text, boolean), public.get_shop() to anon, authenticated;
grant execute on function public.claim_game(uuid), public.get_profile(),
  public.set_nickname(text), public.delete_account(),
  public.buy_item(text, text), public.equip_item(text),
  public.get_friends(boolean, boolean), public.add_friend(text), public.friend_action(text, text),
  public.challenge_friend(text, text, boolean), public.accept_challenge(uuid), public.decline_challenge(uuid) to authenticated;
