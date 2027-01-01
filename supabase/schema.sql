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
  category    text not null check (category in ('general', 'history', 'geography', 'science', 'football', 'movies', 'music', 'sports', 'myths', 'games')),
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
alter table private.rounds add column if not exists revealed      boolean not null default false; -- comodín respuesta correcta
alter table private.rounds add column if not exists first_choice  smallint;                       -- primer intento fallido con ese comodín
alter table private.rounds add column if not exists removed    smallint[];                     -- comodín 50:50: posiciones tachadas
-- Solo en «Pergamino Roto» (ver private.blanks)
alter table private.rounds add column if not exists hinted  boolean  not null default false; -- comodín pista
alter table private.rounds add column if not exists letter  smallint;                        -- comodín letra: posición destapada
alter table private.rounds add column if not exists letters smallint not null default 0;     -- plata: 1 por letra que completó el jugador, 2 si fueron todas
alter table private.rounds add column if not exists whole   boolean  not null default false; -- completó la palabra entera, sin letras regaladas

-- Comodín «Prisa» y habilidades de los pergaminos (ver private.apply_scroll)
alter table private.games  add column if not exists scroll       text;                            -- pergamino que llevaba el jugador
alter table private.games  add column if not exists rival_points integer[];                       -- partida grabada: lo que hizo el rival en cada pregunta
alter table private.games  add column if not exists rival_bet    integer;
alter table private.rounds add column if not exists rushing      boolean  not null default false; -- el jugador usó «Prisa» en esta pregunta
alter table private.rounds add column if not exists rushed_by    text;                            -- quién se la lanzó a él, para esta pregunta
alter table private.rounds add column if not exists shielded     boolean  not null default false; -- pero su escudo la paró
alter table private.rounds add column if not exists shift_ms     integer  not null default 0;     -- tiempo de más o de menos
alter table private.rounds add column if not exists pin          real[];                          -- en el planeta: latitud y longitud que señaló
alter table private.rounds add column if not exists veiled       smallint;                        -- posición de una incorrecta que ya sale tachada
-- Habilidad del gladiador (ver public.use_skill)
alter table private.rounds add column if not exists skill        text;                            -- gladiador que la usó en esta pregunta
alter table private.rounds add column if not exists bonus        smallint not null default 0;     -- puntos que sumó con ella al acertar (van dentro de points)
alter table private.rounds add column if not exists spared       smallint not null default 0;     -- puntos que salvó con ella al fallar (points sigue en 0: es un fallo); negativo: los que dio Valerio
alter table private.rounds add column if not exists stolen       smallint not null default 0;     -- puntos que le quitó con ella al rival, que los pierde también en su apuesta y en el ranking (games.net); negativo: los que le dio
alter table private.rounds add column if not exists victim       uuid;                            -- en una sala de grupo, la partida a la que se los quitó
create index if not exists rounds_victim_idx on private.rounds (victim) where victim is not null;
alter table private.games  add column if not exists lost         integer  not null default 0;     -- lo que el rival le quita con ellas (negativo: lo que le da). En una sala se apunta al terminar; hasta entonces, private.lost
alter table private.rounds add column if not exists haunts       boolean  not null default false; -- Jack soltó aquí sus espíritus contra su rival…
alter table private.rounds add column if not exists haunted      boolean  not null default false; -- …y en esta pregunta le tapan las opciones a él
alter table private.rounds add column if not exists strong       boolean;                         -- en la 2 y la 5: golpe fuerte (true) o normal; null, aún no eligió
alter table private.rounds add column if not exists calm_id      integer;                         -- con el golpe fuerte, la pregunta que le tocaba y el orden de sus opciones
alter table private.rounds add column if not exists calm_order   smallint[];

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
-- Rival al azar: la sala está abierta a cualquiera y la partida cuenta para el ranking
alter table private.rooms add column if not exists open  boolean not null default false;
alter table private.rooms add column if not exists level integer not null default 0; -- nivel de quien espera
alter table private.games add column if not exists rival_game uuid references private.games (id) on delete set null; -- partida grabada a la que se enfrentó
-- Apuesta de la última pregunta: suma o resta en el duelo, pero no cuenta para el ranking
alter table private.games add column if not exists bet        integer;                    -- null: aún no eligió
alter table private.games add column if not exists bet_points integer not null default 0; -- lo ganado o perdido
alter table private.games add column if not exists total      integer generated always as (score + bet_points) stored;
create index if not exists games_rival_idx on private.games (rival_game);
-- Lo que suma al ranking: sus puntos sin la apuesta y sin lo que le quitaron
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'private' and table_name = 'games' and column_name = 'net') then
    update private.games set lost = 0 where finished_at is not null and lost > 0; -- las de antes no bajaban el ranking
    alter table private.games add column net integer generated always as (greatest(0, score - lost)) stored;
  end if;
end $$;
-- Última reacción enviada en una sala en vivo
alter table private.games add column if not exists emote    text;
alter table private.games add column if not exists emote_at timestamptz;

-- Tienda: lo que se vende y lo que tiene cada jugador
create table if not exists private.items (
  id        text primary key,
  kind      text not null check (kind in ('power', 'title', 'frame', 'name', 'avatar', 'extra', 'theme', 'effect', 'emote', 'scroll', 'shield', 'guardian', 'supply', 'fighter')),
  coins     integer check (coins > 0),    -- null: no se vende por monedas
  diamonds  integer check (diamonds > 0),
  n_half    integer not null default 0,   -- comodines que entrega
  n_time    integer not null default 0,
  n_chance  integer not null default 0,
  sort      integer not null
);
alter table private.items drop constraint if exists items_kind_check;
alter table private.items add constraint items_kind_check check (kind in ('power', 'title', 'frame', 'name', 'avatar', 'extra', 'theme', 'effect', 'emote', 'scroll', 'shield', 'guardian', 'supply', 'fighter'));
-- Los primeros marcos, de un solo color, se retiraron antes de venderse
delete from private.items where id in ('frame_bronze', 'frame_emerald', 'frame_gold', 'frame_fire');
insert into private.items (id, kind, coins, diamonds, n_half, n_time, n_chance, sort) values
  ('time',          'power', 60,   3,    0, 1, 0, 1),
  ('half',          'power', 80,   4,    1, 0, 0, 2),
  ('chance',        'power', null, null, 0, 0, 1, 3), -- no se vende: solo servía en Trivia (private.trivia_powers)
  ('pack',          'power', null, 50,   5, 5, 0, 4), -- y 5 pistas
  ('title_scribe',  'title', 500,  25,   0, 0, 0, 10),
  ('title_keeper',  'title', 500,  25,   0, 0, 0, 11),
  ('title_sage',    'title', 500,  25,   0, 0, 0, 12),
  ('title_blitz',   'title', 500,  25,   0, 0, 0, 13),
  ('frame_shield',  'frame', null, 60,   0, 0, 0, 20),
  ('frame_swords',  'frame', null, 80,   0, 0, 0, 21),
  ('frame_castle',  'frame', null, 100,  0, 0, 0, 22),
  ('frame_cannons', 'frame', null, 120,  0, 0, 0, 23),
  ('frame_dragon',  'frame', null, 150,  0, 0, 0, 24),
  ('frame_crown',   'frame', null, 200,  0, 0, 0, 25),
  ('avatar_knight', 'avatar', 2000, 100, 0, 0, 0, 40), -- como el cambio de nombre
  ('avatar_king',   'avatar', 2000, 100, 0, 0, 0, 41),
  ('avatar_queen',  'avatar', 2000, 100, 0, 0, 0, 42),
  ('avatar_wizard', 'avatar', 2000, 100, 0, 0, 0, 43),
  ('avatar_archer', 'avatar', 2000, 100, 0, 0, 0, 44),
  ('avatar_viking', 'avatar', 2000, 100, 0, 0, 0, 45),
  ('avatar_dragon', 'avatar', 2000, 100, 0, 0, 0, 46),
  ('avatar_jester', 'avatar', 2000, 100, 0, 0, 0, 47),
  ('rename',        'name',  2000, 100,  0, 0, 0, 30) -- caro a propósito: el nombre se elige pensándolo
on conflict (id) do update set kind = excluded.kind, coins = excluded.coins, diamonds = excluded.diamonds,
  n_half = excluded.n_half, n_time = excluded.n_time, n_chance = excluded.n_chance, sort = excluded.sort;

create table if not exists private.wallets (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  coins     integer not null default 0 check (coins >= 0),
  diamonds  integer not null default 0 check (diamonds >= 0),
  n_half    integer not null default 3 check (n_half >= 0),   -- regalo de bienvenida: 3 de cada
  n_time    integer not null default 3 check (n_time >= 0),
  n_chance  integer not null default 3 check (n_chance >= 0),
  hits      integer not null default 0,                       -- ya no se usa
  streak    integer not null default 0,                       -- días seguidos entrando
  last_day  date,
  owned     text[] not null default '{}',
  frame     text references private.items (id),
  title     text references private.items (id)
);

-- Plata: se gana jugando con amigos y cuesta el doble que las monedas normales
alter table private.items   add column if not exists silver integer check (silver > 0);
alter table private.items add column if not exists n_answer integer not null default 0; -- comodines de respuesta correcta
alter table private.items add column if not exists n_hint   integer not null default 0; -- comodines de «Pergamino Roto»
alter table private.items add column if not exists n_letter integer not null default 0;
alter table private.items add column if not exists n_boost integer not null default 0; -- partidas con doble de monedas
alter table private.items add column if not exists n_saver integer not null default 0; -- días de racha perdonados
insert into private.items (id, kind, coins, diamonds, n_boost, n_saver, sort) values
  ('double',           'extra',  null, 1,  5, 0, 5),
  ('saver',            'extra',  15, null, 0, 1, 6),
  ('theme_papyrus',    'theme',  1000, 50, 0, 0, 50),
  ('theme_wood',       'theme',  1000, 50, 0, 0, 51),
  ('theme_night',      'theme',  1000, 50, 0, 0, 52),
  ('theme_gold',       'theme',  1500, 75, 0, 0, 53),
  ('theme_elf',        'theme',  2000, 100, 0, 0, 54),
  ('theme_ice',        'theme',  2000, 100, 0, 0, 55),
  ('theme_arcane',     'theme',  2000, 100, 0, 0, 56),
  ('theme_joust',      'theme',  2000, 100, 0, 0, 57),
  ('theme_lava',       'theme',  3000, 150, 0, 0, 58), -- desde el nivel 10, más abajo
  ('effect_coins',     'effect', 1000, 50, 0, 0, 60),
  ('effect_fireworks', 'effect', 1500, 75, 0, 0, 61),
  ('effect_dragon',    'effect', 1500, 75, 0, 0, 62),
  ('effect_banners',   'effect', 1200, 60, 0, 0, 63),
  ('effect_runes',     'effect', 2000, 100, 0, 0, 64),
  ('effect_storm',     'effect', 2500, 125, 0, 0, 65)
on conflict (id) do update set kind = excluded.kind, coins = excluded.coins, diamonds = excluded.diamonds,
  n_boost = excluded.n_boost, n_saver = excluded.n_saver, sort = excluded.sort;
-- Da la respuesta, así que cuesta más que ninguna otra cosa: equivale a unas 700 partidas perfectas
insert into private.items (id, kind, coins, diamonds, n_answer, sort) values ('answer', 'power', 5000, 250, 1, 7)
on conflict (id) do update set coins = excluded.coins, diamonds = excluded.diamonds, n_answer = excluded.n_answer, sort = excluded.sort;
insert into private.items (id, kind, coins, diamonds, n_hint, n_letter, sort) values
  ('hint',   'power', 60, 3, 1, 0, 8),
  ('letter', 'power', 80, 4, 0, 1, 9)
on conflict (id) do update set coins = excluded.coins, diamonds = excluded.diamonds, n_hint = excluded.n_hint,
  n_letter = excluded.n_letter, sort = excluded.sort;
update private.items set n_hint = 5 where id = 'pack' and n_hint <> 5;

-- «Prisa» perjudica al rival, así que cuesta el triple que un comodín normal
alter table private.items   add column if not exists n_rush integer not null default 0;
alter table private.wallets add column if not exists n_rush integer not null default 0 check (n_rush >= 0);
alter table private.wallets add column if not exists scroll text;
alter table private.wallets add column if not exists shield text; -- escudo de duelo
alter table private.wallets add column if not exists level integer not null default 1; -- último nivel premiado
insert into private.items (id, kind, coins, diamonds, silver, n_rush, sort) values ('rush', 'power', 300, 15, 900, 1, 10)
on conflict (id) do update set coins = excluded.coins, diamonds = excluded.diamonds, silver = excluded.silver, n_rush = excluded.n_rush, sort = excluded.sort;
-- Comodines de «Conquista»: se venden desde cierto nivel. Todos reciben uno de cada uno
alter table private.items   add column if not exists level   integer not null default 1; -- nivel mínimo para comprarlo y usarlo
alter table private.items   add column if not exists n_spy   integer not null default 0;
alter table private.items   add column if not exists n_wings integer not null default 0;
alter table private.items   add column if not exists n_topic integer not null default 0;
alter table private.items   add column if not exists n_fort  integer not null default 0;
alter table private.wallets add column if not exists n_spy   integer not null default 1 check (n_spy >= 0);
alter table private.wallets add column if not exists n_wings integer not null default 1 check (n_wings >= 0);
alter table private.wallets add column if not exists n_topic integer not null default 1 check (n_topic >= 0);
alter table private.wallets add column if not exists n_fort  integer not null default 1 check (n_fort >= 0);
insert into private.items (id, kind, coins, diamonds, silver, level, n_spy, n_wings, n_topic, n_fort, sort) values
  ('spy',   'power', 100, 5,  300, 2, 1, 0, 0, 0, 11),
  ('wings', 'power', 150, 8,  450, 4, 0, 1, 0, 0, 12),
  ('topic', 'power', 150, 8,  450, 6, 0, 0, 1, 0, 13),
  ('fort',  'power', 200, 10, 600, 8, 0, 0, 0, 1, 14)
on conflict (id) do update set coins = excluded.coins, diamonds = excluded.diamonds, silver = excluded.silver, level = excluded.level,
  n_spy = excluded.n_spy, n_wings = excluded.n_wings, n_topic = excluded.n_topic, n_fort = excluded.n_fort, sort = excluded.sort;
update private.items set level = 10 where id = 'theme_lava' and level <> 10;
-- Pergaminos: se lleva uno puesto y da una habilidad en cada partida
insert into private.items (id, kind, coins, diamonds, silver, sort) values
  ('scroll_shield',  'scroll', 1000, 50,  3000, 33),
  ('scroll_seer',    'scroll', 1500, 75,  4500, 34),
  ('scroll_fortune', 'scroll', 1500, 75,  4500, 35),
  ('scroll_flame',   'scroll', 2000, 100, 6000, 36),
  ('scroll_time',    'scroll', 2000, 100, 6000, 37),
  -- Los que duplican solo se venden con diamantes: con ellos, todo lo demás sale más barato
  ('scroll_silver',  'scroll', null, 250, null, 38),
  ('scroll_gold',    'scroll', null, 500, null, 39)
on conflict (id) do update set kind = excluded.kind, coins = excluded.coins, diamonds = excluded.diamonds, silver = excluded.silver, sort = excluded.sort;

-- El creador del juego tiene todos los adornos, también los que se agreguen después.
-- La cuenta se marca a mano: update private.wallets set creator = true where user_id = …
alter table private.wallets add column if not exists creator boolean not null default false;
-- Ve los paquetes en prueba: sirve para comprobar una compra
alter table private.wallets add column if not exists tester boolean not null default false;
create or replace function private.give_creator()
returns trigger language plpgsql volatile set search_path = '' as $$
begin
  update private.wallets w set owned = w.owned || array(
    select i.id from private.items i where i.kind not in ('power', 'extra', 'name', 'supply') and not (i.id = any (w.owned)) order by i.sort)
  where w.creator;
  return null;
end $$;
drop trigger if exists give_creator on private.items;
create trigger give_creator after insert or update on private.items for each statement execute function private.give_creator();
-- Reacciones para las salas en vivo; las cuatro primeras son de todos (ver public.send_emote)
insert into private.items (id, kind, coins, diamonds, sort) values
  ('emote_king',   'emote', 300, 15, 70),
  ('emote_queen',  'emote', 300, 15, 71),
  ('emote_jester', 'emote', 300, 15, 72),
  ('emote_wizard', 'emote', 300, 15, 73),
  ('emote_knight', 'emote', 300, 15, 74),
  ('emote_snail',  'emote', 300, 15, 75),
  ('emote_viking', 'emote', 300, 15, 76),
  ('emote_dragon', 'emote', 500, 25, 77),
  -- Escudos de duelo: los más vistosos solo se venden con diamantes
  ('shield_viking',  'shield', 1500, 75, 26),
  ('shield_templar', 'shield', 1500, 75, 27),
  ('shield_oak',     'shield', 2000, 100, 28),
  ('shield_frost',   'shield', null, 120, 29),
  ('shield_lava',    'shield', null, 120, 30),
  ('shield_lion',    'shield', null, 150, 31),
  ('shield_dragon',  'shield', null, 200, 32),
  ('shield_royal',   'shield', null, 250, 33)
on conflict (id) do update set kind = excluded.kind, coins = excluded.coins, diamonds = excluded.diamonds, sort = excluded.sort;
-- Gladiadores de la arena. El primero, León o Tridente, es gratis (public.choose_fighter); los demás se compran.
-- Quienes ya jugaban conservan los dos, que antes eran de todos: solo se les dan una vez, al ponerles precio
do $$ begin
  if not exists (select 1 from private.items where id = 'fighter_lion') then
    update private.wallets set owned = owned || array['fighter_lion', 'fighter_trident'];
  end if;
end $$;
insert into private.items (id, kind, coins, diamonds, sort) values
  ('fighter_trident', 'fighter', 1500, 75, 34),
  ('fighter_lion',   'fighter', 2000, 100, 35),
  ('fighter_mace',   'fighter', 2500, 125, 36),
  ('fighter_blades', 'fighter', 2500, 125, 37)
on conflict (id) do update set kind = excluded.kind, coins = excluded.coins, diamonds = excluded.diamonds, sort = excluded.sort;
-- En plata, los comodines de cada día cuestan el doble que en oro y lo demás, el triple
update private.items set silver = coins * case when id in ('time', 'half', 'chance', 'hint', 'letter', 'saver') then 2 else 3 end
where silver is distinct from coins * case when id in ('time', 'half', 'chance', 'hint', 'letter', 'saver') then 2 else 3 end;
alter table private.wallets add column if not exists silver       integer not null default 0 check (silver >= 0);
alter table private.wallets add column if not exists silver_today integer not null default 0; -- ganada en silver_day
alter table private.wallets add column if not exists silver_day   date;
alter table private.games   add column if not exists silver       integer not null default 0; -- premio de la partida

-- Amigos. El código (#K7P2QX) es público: sirve para enviar una solicitud. La llave solo va en el
-- enlace que comparte su dueño: quien la trae queda como amigo sin esperar respuesta.
create or replace function private.new_code()
returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '') from generate_series(1, 6);
$$;
alter table private.profiles add column if not exists code    text not null default private.new_code();
alter table private.profiles add column if not exists friend_key text not null default left(replace(gen_random_uuid()::text, '-', ''), 12);
alter table private.profiles add column if not exists seen_at timestamptz;                    -- última señal con el juego abierto
alter table private.profiles add column if not exists busy    boolean not null default false; -- está en una partida
create unique index if not exists profiles_code_key on private.profiles (code);

alter table private.questions drop constraint if exists questions_category_check;
alter table private.questions add constraint questions_category_check
  check (category in ('general', 'history', 'geography', 'science', 'football', 'movies', 'music', 'sports', 'myths', 'games', 'pokemon', 'yugioh', 'digimon', 'religion', 'emojis',
    'america', 'europe', 'asia', 'africa', 'argentina', 'brazil', 'chile', 'colombia', 'cuba', 'ecuador', 'spain', 'usa', 'morocco', 'mexico',
    'peru', 'venezuela', 'words', 'elder', 'globe')); -- 'elder': las más difíciles, solo del dragón anciano
-- En 'words' («Pergamino Roto») no hay opciones: es_options y en_options solo tienen la palabra que hay que completar.
-- En 'globe' tampoco: hay que señalar un lugar en el planeta. es_options y en_options tienen su nombre y spot, su latitud y longitud
alter table private.questions add column if not exists spot real[];
alter table private.questions drop constraint if exists questions_spot_check;
alter table private.questions add constraint questions_spot_check check ((category = 'globe') = (coalesce(cardinality(spot), 0) = 2));
alter table private.questions add column if not exists es_hint text;
alter table private.questions add column if not exists en_hint text;
alter table private.questions drop constraint if exists questions_es_options_check;
alter table private.questions add constraint questions_es_options_check
  check (cardinality(es_options) = case when category in ('words', 'globe') then 1 else 4 end);
alter table private.questions drop constraint if exists questions_en_options_check;
alter table private.questions add constraint questions_en_options_check
  check (cardinality(en_options) = case when category in ('words', 'globe') then 1 else 4 end);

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
alter table private.friendships add column if not exists accepted_at timestamptz;
create or replace function private.mark_accepted()
returns trigger language plpgsql set search_path = '' as $$ begin new.accepted_at := now(); return new; end $$;
drop trigger if exists mark_accepted on private.friendships;
create trigger mark_accepted before update on private.friendships for each row when (new.accepted and not old.accepted) execute function private.mark_accepted();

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

-- Regalos por fecha: se reciben una vez al año al entrar en esos días (UTC).
-- El aniversario no tiene fechas: vale 7 días desde que la cuenta cumple un año más.
-- 'answer' tampoco: es de bienvenida y cada cuenta lo recibe una sola vez.
create table if not exists private.gifts (
  id       text primary key,
  starts   text check (starts ~ '^\d\d-\d\d$'), -- mes-día
  ends     text check (ends ~ '^\d\d-\d\d$'),
  coins    integer not null default 0,
  silver   integer not null default 0,
  n_half   integer not null default 0,
  n_time   integer not null default 0,
  n_chance integer not null default 0
);
alter table private.gifts add column if not exists n_answer integer not null default 0;
alter table private.gifts add column if not exists n_hint   integer not null default 0;
insert into private.gifts (id, n_answer) values ('answer', 1) on conflict (id) do update set n_answer = excluded.n_answer;
insert into private.gifts (id, starts, ends, coins, silver, n_half, n_time, n_hint) values
  ('newyear',     '01-01', '01-03', 300, 300, 1, 1, 1),
  ('halloween',   '10-30', '11-01', 200, 200, 1, 1, 1),
  ('christmas',   '12-24', '12-27', 500, 500, 2, 2, 2),
  ('anniversary', null,    null,    1000, 1000, 3, 3, 3)
on conflict (id) do update set starts = excluded.starts, ends = excluded.ends, coins = excluded.coins, silver = excluded.silver,
  n_half = excluded.n_half, n_time = excluded.n_time, n_hint = excluded.n_hint, n_chance = 0;
create table if not exists private.gifts_given (
  user_id uuid not null references auth.users (id) on delete cascade,
  gift    text not null references private.gifts (id) on delete cascade,
  year    integer not null,
  primary key (user_id, gift, year)
);
alter table private.gifts_given add column if not exists created_at timestamptz; -- los de antes no la tienen
alter table private.gifts_given alter column created_at set default now();
alter table private.gifts       enable row level security;
alter table private.gifts_given enable row level security;

-- Mensajes del juego para un jugador: salen al entrar, hasta que los lee
create table if not exists private.notices (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  es         text[] not null check (cardinality(es) = 2), -- título y texto
  en         text[] not null check (cardinality(en) = 2),
  created_at timestamptz not null default now(),
  read_at    timestamptz
);
create index if not exists notices_unread on private.notices (user_id) where read_at is null;
alter table private.notices add column if not exists level jsonb; -- subida de nivel: { from, to, coins, silver, powers }
alter table private.notices add column if not exists prize jsonb; -- lo que trae el mensaje: { diamonds: 5 }
create index if not exists notices_user_idx on private.notices (user_id, created_at desc);
alter table private.notices enable row level security;

-- Teléfonos que reciben avisos (ver public.save_device)
create table if not exists private.devices (
  key      text primary key,                                                   -- huella de la clave, que solo tiene el teléfono
  user_id  uuid not null references auth.users (id) on delete cascade,
  friends  boolean not null default true,                                      -- retos, invitaciones y amistades
  realm    boolean not null default true,                                      -- ataques, ayudas y daños en su reino
  news     boolean not null default true,                                      -- premios, guardianes y gladiadores nuevos
  push     text,                                                               -- dirección que da Google para avisar al instante
  told_at  timestamptz not null default now(),                                 -- hasta cuándo sabe ya lo que pasó
  rung_at  timestamptz,                                                        -- último aviso al instante
  used_at  timestamptz not null default now()
);
create index if not exists devices_user_idx on private.devices (user_id);
alter table private.devices enable row level security;
create table if not exists private.rings ( -- avisos al instante por enviar: la función «avisar» recoge aquí a quién
  id         uuid primary key default gen_random_uuid(),
  tokens     text[] not null,
  created_at timestamptz not null default now()
);
alter table private.rings enable row level security;

-- Salas de grupo: por equipos, hasta 4 contra 4, o todos contra todos, hasta 8 (melee: todos en el equipo 0)
create table if not exists private.team_rooms (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique default private.new_code(),
  category   text not null,
  n          smallint not null default 0,  -- pregunta actual; 0 = sala de espera
  starts_at  timestamptz,
  closed_at  timestamptz,
  finished   boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists private.team_players (
  game_id   uuid primary key references private.games (id) on delete cascade,
  room_id   uuid not null references private.team_rooms (id) on delete cascade,
  team      smallint not null check (team in (0, 1)),
  name      text not null,
  seen      timestamptz not null default clock_timestamp(),
  has_left  boolean not null default false,
  joined_at timestamptz not null default clock_timestamp()
);
create index if not exists team_players_room_idx on private.team_players (room_id);
alter table private.team_rooms   add column if not exists melee boolean not null default false;
alter table private.team_rooms   add column if not exists asked integer[] not null default '{}'; -- en una carrera, las preguntas que van saliendo
alter table private.team_rooms   enable row level security;
alter table private.duels add column if not exists team_id uuid references private.team_rooms (id) on delete cascade; -- reto en vivo a una carrera
create index if not exists duels_team_idx on private.duels (team_id);
alter table private.team_players enable row level security;

-- Torneos: cada inscrito paga la entrada y juega 3 partidas cuando quiera; el bote se reparte entero
create table if not exists private.tournaments (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique default private.new_code(),
  host       uuid references auth.users (id) on delete set null,
  category   text not null,
  currency   text not null check (currency in ('coins', 'silver', 'diamonds')),
  entry      integer not null check (entry > 0),
  places     smallint not null check (places between 2 and 32),
  listed     boolean not null,                -- false: solo se entra con el código
  pot        integer not null default 0,
  created_at timestamptz not null default now(),
  ends_at    timestamptz not null,
  paid_at    timestamptz,                     -- cuándo se repartió
  refunded   boolean not null default false   -- sin rivales: se devolvió la entrada
);
alter table private.tournaments add column if not exists fighters boolean not null default false; -- con gladiadores: valen los golpes fuertes y las habilidades
create table if not exists private.entrants (
  tournament uuid not null references private.tournaments (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  joined_at  timestamptz not null default clock_timestamp(),
  prize      integer not null default 0,
  primary key (tournament, user_id)
);
alter table private.games add column if not exists tournament uuid references private.tournaments (id) on delete set null;
create index if not exists games_tournament_idx on private.games (tournament) where tournament is not null;
alter table private.tournaments enable row level security;
alter table private.entrants    enable row level security;
alter table private.wallets add column if not exists rubies integer not null default 0 check (rubies >= 0); -- la divisa más cara: solo comprada o regalada por la cuenta creadora
alter table private.wallets add column if not exists inbox_at timestamptz not null default now(); -- cuándo abrió «Mensajes»: lo posterior es nuevo
alter table private.wallets add column if not exists boost  integer not null default 0 check (boost >= 0); -- partidas con doble de monedas
alter table private.wallets add column if not exists n_answer integer not null default 0 check (n_answer >= 0); -- el primero llega como regalo
alter table private.wallets alter column n_chance set default 0; -- ya no se regala: solo servía en Trivia
alter table private.wallets add column if not exists n_hint   integer not null default 3 check (n_hint >= 0); -- también 3 de bienvenida
alter table private.wallets add column if not exists n_letter integer not null default 3 check (n_letter >= 0);
-- La cuenta creadora no gasta comodines: se le reponen en cada cambio. Las monedas y los diamantes, en cambio, se los gana como todos
create or replace function private.fill_powers()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.n_half := 999; new.n_time := 999; new.n_chance := 999; new.n_answer := 999;
  new.n_hint := 999; new.n_letter := 999; new.n_rush := 999;
  new.n_spy := 999; new.n_wings := 999; new.n_topic := 999; new.n_fort := 999;
  new.bag := coalesce((select jsonb_object_agg(id, 999) from private.items where kind = 'supply'), '{}');
  return new;
end $$;
drop trigger if exists fill_powers on private.wallets;
create trigger fill_powers before insert or update on private.wallets for each row when (new.creator) execute function private.fill_powers();
update private.wallets set creator = true where creator;
alter table private.wallets add column if not exists saver  integer not null default 0 check (saver >= 0);
alter table private.wallets add column if not exists theme  text;
alter table private.wallets add column if not exists effect text;
alter table private.games   add column if not exists boosted boolean not null default false; -- gastó una partida con doble de monedas
alter table private.wallets add column if not exists lessons jsonb not null default '{}'; -- tutoriales vistos o saltados y su versión: { words: 1 }
alter table private.wallets add column if not exists fighter text; -- su gladiador en la arena; null: todavía no eligió
alter table private.wallets add column if not exists avatar text; -- retrato de la tienda en lugar de la foto de Google
-- Chat de las salas privadas. Se borra al día siguiente; lo denunciado se guarda aparte
create table if not exists private.messages (
  id      bigint generated always as identity primary key,
  room    uuid not null,  -- de private.rooms, private.team_rooms o private.realms
  user_id uuid not null references auth.users (id) on delete cascade,
  name    text not null,
  body    text not null,
  at      timestamptz not null default clock_timestamp()
);
create index if not exists messages_room_idx on private.messages (room, id);
create index if not exists messages_user_idx on private.messages (user_id, at);
create table if not exists private.reports (
  message  bigint not null,
  reporter uuid not null references auth.users (id) on delete cascade,
  user_id  uuid not null references auth.users (id) on delete cascade, -- quién lo escribió
  room     uuid not null,
  body     text not null,
  at       timestamptz not null default now(),
  primary key (message, reporter)
);
create index if not exists reports_user_idx on private.reports (user_id, at);
alter table private.messages    enable row level security;
alter table private.reports     enable row level security;
alter table private.friendships enable row level security;
alter table private.blocks      enable row level security;
alter table private.duels       enable row level security;
-- «Conquista»: un reino y sus tres puestos (las reglas están más abajo)
create table if not exists private.realms (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique default private.new_code(),
  category   text not null,                       -- 'mix': de todo un poco
  open       boolean not null,                    -- busca rivales; si no, se entra con el código
  phase      text not null default 'lobby' check (phase in ('lobby', 'choose', 'question', 'reveal', 'finished')),
  turn       smallint not null default 0,         -- de 1 a 15
  attacker   smallint,
  target     smallint,
  winged     boolean not null default false,      -- atacó con las alas
  theme      text,                                -- tema de la pregunta actual
  owner      integer[] not null default '{}',     -- de quién es cada territorio; -1, de nadie
  forts      integer[] not null default '{}',     -- territorios con fortaleza
  question   integer references private.questions (id),
  options    smallint[],
  number     integer,                             -- en los castillos: private.numbers
  asked      integer[] not null default '{}',
  numbers    integer[] not null default '{}',
  outcome    jsonb,                               -- cómo acabó el último ataque
  places     jsonb,                               -- clasificación final
  starts_at  timestamptz not null default clock_timestamp(),
  ends_at    timestamptz not null default clock_timestamp(),
  created_at timestamptz not null default now()
);
create table if not exists private.realm_players (
  id        uuid primary key default gen_random_uuid(),  -- secreto del jugador
  realm     uuid not null references private.realms (id) on delete cascade,
  seat      smallint not null check (seat between 0 and 4), -- 3 y 4: aliados del puesto 0 en una isla (private.side)
  user_id   uuid references auth.users (id) on delete set null, -- null: guardia
  name      text,
  hp        smallint not null default 3,
  score     integer not null default 0,
  hits      smallint not null default 0,
  choice    integer,                              -- opción o número de la pregunta actual
  ms        integer,                              -- lo que tardó; null: no ha respondido
  automatic boolean not null default false,       -- respondió un guardia en su lugar
  removed   smallint[],                           -- comodín 50:50
  spied     integer[],                            -- comodín catalejo: el número está entre estos dos
  frozen_ms integer not null default 0,           -- reloj detenido por un comodín en la pregunta actual
  used      text[] not null default '{}',         -- comodines gastados en la partida
  seen      timestamptz not null default clock_timestamp(),
  has_left  boolean not null default false,
  joined_at timestamptz not null default clock_timestamp(),
  unique (realm, seat)
);
create index if not exists realm_players_user on private.realm_players (user_id);
-- Preguntas de número, para los castillos: gana quien más se acerca
create table if not exists private.numbers (
  id     integer generated always as identity primary key,
  es_q   text not null unique,
  en_q   text not null,
  answer integer not null,
  low    integer not null,
  high   integer not null,
  active boolean not null default true,
  check (answer between low and high)
);
-- La Campaña: una partida por cada isla (private.isles), en solitario o con hasta dos amigos en el mismo bando
alter table private.realms        add column if not exists isle smallint; -- null: Conquista de siempre
alter table private.realms        drop column if exists loot;             -- ahora, de cada jugador
alter table private.realm_players drop constraint if exists realm_players_seat_check;
alter table private.realm_players add constraint realm_players_seat_check check (seat between 0 and 4);
alter table private.realm_players add column if not exists loot jsonb;                         -- lo que ganó en la isla, al acabar
alter table private.realm_players add column if not exists led  smallint not null default 0;   -- último turno en que eligió el ataque de su bando
alter table private.realm_players add column if not exists mined smallint not null default 0; -- plata que le dio la mina
alter table private.realm_players add column if not exists lost  smallint not null default 0; -- territorios y torres que le quitaron
create table if not exists private.campaign (
  user_id uuid not null references auth.users (id) on delete cascade,
  isle    smallint not null,
  marks   smallint not null check (marks between 1 and 7), -- estrellas: 1, la conquistó; 2, sin que le quitaran nada; 4, cumplió su encargo
  score   integer not null,                                -- su mejor marca: al ranking solo sube lo que la mejora
  primary key (user_id, isle)
);
alter table private.campaign      enable row level security;
alter table private.realms        enable row level security;
alter table private.realm_players enable row level security;
alter table private.numbers       enable row level security;
-- Modos en solitario. Cada partida es una fila que avanza de pregunta en pregunta
alter table private.questions add column if not exists level smallint not null default 2 check (level between 1 and 3); -- 1 fácil, 3 difícil
alter table private.questions add column if not exists theme text; -- en «Pergamino Roto» (category 'words'), de qué trata la palabra
alter table private.questions add column if not exists lesson text; -- nivel del modo historia que la usa; en la trivia sale como las demás
create index if not exists questions_lesson_idx on private.questions (lesson) where lesson is not null;
create table if not exists private.runs (
  id           uuid primary key default gen_random_uuid(),   -- secreto del jugador
  user_id      uuid references auth.users (id) on delete cascade,
  mode         text not null check (mode in ('survival', 'sprint')),
  n            integer not null default 0,                   -- pregunta en curso
  score        integer not null default 0,                   -- aciertos
  left_ms      integer not null,                             -- tiempo para la pregunta en curso
  asked        integer[] not null default '{}',
  option_order smallint[],
  served_at    timestamptz,
  last         jsonb,                                        -- última respuesta, por si se repite la llamada
  created_at   timestamptz not null default now(),
  finished_at  timestamptz
);
create index if not exists runs_user on private.runs (user_id, created_at);
alter table private.team_players add column if not exists run uuid references private.runs (id) on delete set null; -- su partida en una carrera
create index if not exists team_players_run_idx on private.team_players (run);
alter table private.runs add column if not exists words     boolean not null default false; -- «Pergamino Roto»
alter table private.runs add column if not exists letters   integer not null default 0;     -- plata: por letras y, con amigos, por aciertos
alter table private.runs add column if not exists wholes    integer not null default 0;     -- palabras enteras: 1 de oro más cada una
alter table private.runs add column if not exists hint_n    integer;                        -- en qué pregunta usó cada comodín
alter table private.runs add column if not exists letter_n  integer;
alter table private.runs add column if not exists letter_at smallint;
create table if not exists private.records (
  user_id uuid not null references auth.users (id) on delete cascade,
  mode    text not null,
  score   integer not null,
  at      timestamptz not null default now(),
  primary key (user_id, mode)
);
-- Misiones del día: lo que lleva hecho cada jugador (ver private.missions)
create table if not exists private.daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  counts  jsonb not null default '{}',          -- {"duels": 2, "hits": 9, "movies": 4…}
  paid    integer[] not null default '{}',      -- misiones ya cumplidas y cobradas
  primary key (user_id, day)
);
alter table private.games add column if not exists rival_score integer; -- puntos a superar contra una partida grabada
alter table private.daily     enable row level security;
-- Diamantes comprados con dinero real en la app de Android
create table if not exists private.packs (
  id       text primary key,                -- el mismo id que el producto en Google Play
  diamonds integer not null check (diamonds > 0),
  stage    text not null default 'off' check (stage in ('off', 'test', 'on')) -- 'test': solo lo ven el creador del juego y quien tenga tester
);
insert into private.packs (id, diamonds) values
  ('diamantes_100', 100), ('diamantes_300', 300), ('diamantes_700', 700), ('diamantes_1600', 1600)
on conflict (id) do update set diamonds = excluded.diamonds;
create table if not exists private.purchases (
  token      text primary key,              -- identifica la compra: cada una se entrega una sola vez
  order_id   text,
  product    text not null,
  diamonds   integer not null,
  user_id    uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists purchases_user on private.purchases (user_id);
alter table private.packs     enable row level security;
alter table private.purchases enable row level security;
alter table private.runs      enable row level security;
alter table private.records   enable row level security;
alter table private.items     enable row level security;
alter table private.wallets   enable row level security;
alter table private.questions enable row level security;
alter table private.profiles  enable row level security;
alter table private.games     enable row level security;
alter table private.rounds    enable row level security;
alter table private.rooms     enable row level security;

-- «Mi reino»: guardianes (se compran una vez) y objetos (se gastan)
alter table private.items drop constraint if exists items_kind_check;
alter table private.items add constraint items_kind_check check (kind in ('power', 'title', 'frame', 'name', 'avatar', 'extra', 'theme', 'effect', 'emote', 'scroll', 'shield', 'guardian', 'supply', 'fighter'));
alter table private.wallets add column if not exists bag jsonb not null default '{}'; -- los objetos del reino que tiene: { war: 2 }
delete from private.items where id in ('wall', 'village', 'tower', 'moat', 'farm', 'barracks'); -- los del reino de antes, de territorios
insert into private.items (id, kind, coins, diamonds, silver, sort) values
  ('raptor',    'guardian', null, null, null, 12), -- del más débil al más fuerte (private.guardian_rules); el soldado es gratis.
  ('mammoth',   'guardian', null, null, null, 13), -- estos tres no se venden: se ganan en el modo historia (private.end_story)
  ('chief',     'guardian', null, null, null, 14),
  ('jester',    'guardian', 500,  25,  null, 17),
  ('bard',      'guardian', 800,  40,  null, 18),
  ('alchemist', 'guardian', 1000, 50,  null, 19),
  ('archer',    'guardian', 1200, 60,  null, 23),
  ('viking',    'guardian', 1500, 75,  null, 25),
  ('dragon_baby',  'guardian', 1700, 85, null, 27),
  ('knight',    'guardian', 2000, 100, null, 33),
  ('sorceress', 'guardian', 2500, 125, null, 34),
  ('griffin',   'guardian', 3000, 150, null, 35),
  ('dragon_elder', 'guardian', null, 600, null, 36),
  ('dragon',    'guardian', null, 900, null, 37),
  ('war',       'supply',   40,   2,   120,  20), -- estos cinco se guardan en wallets.bag: el pergamino de guerra y la catapulta se gastan al
  ('catapult',  'supply',   200,  10,  600,  21), -- atacar (public.start_attack), y los demás, con public.city_item
  ('truce',     'supply',   100,  5,   300,  22),
  ('energy',    'supply',   40,   2,   120,  23),
  ('grain',     'supply',   30,   2,   90,   24),
  ('kingdom_name', 'name',  1000, 50,  3000, 31), -- el primero es gratis
  ('title_time', 'title',   null, null, null, 14), -- se gana al acabar la Prehistoria en el modo historia
  ('title_sea', 'title',    null, null, null, 15), -- y este, con todas las estrellas de la Campaña
  ('title_books', 'title',  null, null, null, 16) -- y este, con las 12 láminas de la Biblioteca
on conflict (id) do update set kind = excluded.kind, coins = excluded.coins, diamonds = excluded.diamonds, silver = excluded.silver, sort = excluded.sort;

-- Reinos permanentes: cada uno es una ciudad en una cuadrícula de 36×36 casillas, partida en 81 parcelas de 4×4 (de 0 a 80, por filas).
-- El castillo ocupa la parcela del centro (la 40)
create table if not exists private.kingdoms (
  id         uuid primary key default gen_random_uuid(),                 -- público
  user_id    uuid unique references auth.users (id) on delete cascade,   -- null: reino de bandidos
  bandit     smallint unique,                                            -- de 1 a 3; 4: Camelot
  title      text,                                                       -- nombre que le puso su dueño, sin la palabra «Reino»; null: aún no lo elige
  safe_until timestamptz,                                                -- los recién llegados tienen dos días de paz
  paid_at    timestamptz not null default now(),                         -- desde cuándo se deben los impuestos
  seen_at    timestamptz not null default now(),                         -- hasta cuándo vio su dueño lo que pasó
  created_at timestamptz not null default now(),
  check ((user_id is null) <> (bandit is null))
);
create unique index if not exists kingdoms_title on private.kingdoms (lower(title));
alter table private.kingdoms add column if not exists truce_at   timestamptz;                         -- última tregua comprada
alter table private.kingdoms add column if not exists xp         integer      not null default 0;     -- su nivel sale de aquí (private.city_level)
alter table private.kingdoms add column if not exists energy     numeric(6,1) not null default 20;    -- la que tenía en energy_at; la de ahora, en private.city_energy
alter table private.kingdoms add column if not exists energy_at  timestamptz  not null default now();
alter table private.kingdoms add column if not exists supplies   integer      not null default 40 check (supplies >= 0);
alter table private.kingdoms add column if not exists free_plots smallint     not null default 0 check (free_plots >= 0);     -- parcelas regaladas sin elegir
alter table private.kingdoms add column if not exists gold_day   date;                                -- oro cobrado en los comercios ese día
alter table private.kingdoms add column if not exists gold_today integer      not null default 0;
alter table private.kingdoms add column if not exists home      smallint     not null default 1 check (home between 1 and 4); -- la capital: la tierra del castillo
alter table private.kingdoms add column if not exists settled   boolean      not null default false;                          -- ya eligió cuál es

-- Las tierras de cada reino: la capital y las que abrió después. Cada una tiene su mapa, su fortaleza y su guardián
create table if not exists private.regions (
  kingdom  uuid not null references private.kingdoms (id) on delete cascade,
  land     smallint not null check (land between 1 and 4),               -- 1, pradera; 2, muelle; 3, bosque; 4, montaña
  plots    smallint[] not null,                                          -- parcelas propias
  guardian text references private.items (id),                           -- quien la defiende; null: un soldado
  taken_at timestamptz not null default now() - interval '1 day',        -- cuándo se recogió por última vez lo que da
  primary key (kingdom, land)
);
create unique index if not exists regions_guardian on private.regions (kingdom, guardian); -- cada guardián, en una sola tierra
alter table private.regions enable row level security;
alter table private.regions add column if not exists roads smallint[]; -- las calles que trazó: x + 36·y, y 2000 más si es de adoquines; null: se trazan solas
do $$ begin -- antes había una sola tierra, en private.kingdoms
  if exists (select 1 from information_schema.columns where table_schema = 'private' and table_name = 'kingdoms' and column_name = 'plots') then
    insert into private.regions (kingdom, land, plots, guardian) select id, 1, plots, guardian from private.kingdoms on conflict do nothing;
  end if;
end $$;
-- La última parcela de cada tierra (en el muelle, de ahí en adelante es mar) y lo que da su fortaleza, si no es la capital, cada tantas horas
create or replace function private.land_rules()
returns table (land integer, last_plot integer, gives text, n integer, hours integer) language sql immutable set search_path = '' as $$
  values (1, 80, 'supplies', 60, 3), (2, 53, 'silver', 40, 6), (3, 80, 'energy', 6, 6), (4, 80, 'coins', 10, 6);
$$;

-- Lo que se puede construir. Todas las cifras del juego salen de aquí: la aplicación las recibe con la ciudad
create table if not exists private.plans (
  id       text primary key,
  kind     text not null check (kind in ('home', 'shop', 'farm', 'vault', 'decor')),
  level    smallint not null,             -- nivel del reino que lo desbloquea
  size     smallint not null,             -- casillas por lado
  coins    integer,                       -- se paga con oro o con plata, nunca con las dos
  silver   integer,
  energy   smallint not null,             -- la que cuesta levantarlo
  work     integer not null,              -- minutos de obra
  people   smallint not null default 0,   -- en una vivienda, los que viven; en un comercio, los que trabajan
  supplies smallint not null default 0,   -- los que gasta un comercio o da una granja cada vez
  gold     smallint not null default 0,   -- lo que gana un comercio cada vez
  cycle    integer not null default 0,    -- minutos que tarda cada vez
  xp       smallint not null default 0,   -- experiencia al cobrar o cosechar
  bonus    smallint not null default 0,   -- % de más para los comercios y granjas que tenga cerca
  reach    smallint not null default 0,   -- hasta cuántas casillas llega
  defence  smallint not null default 0,
  sort     smallint not null,
  check ((coins is null) <> (silver is null))
);
-- Lo que rodea el castillo: va siempre en el mismo sitio de la capital y solo hay uno
alter table private.plans add column if not exists fixed smallint[]; -- casilla de más arriba
alter table private.plans add column if not exists needs text;       -- lo que tiene que estar construido antes
-- Los tesoros: suben el máximo de oro que dejan cobrar los comercios al día. Se hacen los que se quiera, cada uno más caro
alter table private.plans add column if not exists room smallint not null default 0; -- cuánto lo sube
alter table private.plans add column if not exists rise smallint not null default 0; -- % de su precio que se le suma por cada uno que ya se tiene
-- Las casas de impuestos: en ellas se juntan más, y durante más días
alter table private.plans add column if not exists tax  smallint not null default 0; -- % de más
alter table private.plans add column if not exists days smallint not null default 0; -- días de más que se pueden juntar sin cobrarlos
alter table private.plans drop constraint if exists plans_kind_check;
alter table private.plans add constraint plans_kind_check check (kind in ('home', 'shop', 'farm', 'vault', 'decor'));
insert into private.plans (id, kind, level, size, coins, silver, energy, work, people, supplies, gold, cycle, xp, bonus, reach, defence, sort) values
  ('hut',       'home',  1,   2, null, 20,   1, 1,   4,   0,   0,  0,    0,  0,  0, 0,  1),
  ('cottage',   'home',  4,   2, null, 60,   1, 5,   8,   0,   0,  0,    0,  0,  0, 0,  2),
  ('stone',     'home',  12,  2, null, 150,  2, 20,  15,  0,   0,  0,    0,  0,  0, 0,  3),
  ('timber',    'home',  25,  2, null, 300,  2, 60,  25,  0,   0,  0,    0,  0,  0, 0,  4),
  ('guild',     'home',  42,  2, null, 600,  3, 120, 40,  0,   0,  0,    0,  0,  0, 0,  5),
  ('manor',     'home',  62,  3, null, 1200, 4, 240, 75,  0,   0,  0,    0,  0,  0, 0,  6),
  ('palace',    'home',  92,  3, null, 3000, 6, 480, 150, 0,   0,  0,    0,  0,  0, 0,  7),
  ('bakery',    'shop',  1,   2, 30,   null, 1, 2,   4,   5,   4,  5,    2,  0,  0, 0,  11),
  ('tavern',    'shop',  7,   2, 70,   null, 2, 10,  8,   10,  8,  20,   4,  0,  0, 0,  12),
  ('smithy',    'shop',  16,  2, 150,  null, 2, 30,  14,  16,  12, 60,   6,  0,  0, 0,  13),
  ('tailor',    'shop',  28,  2, 260,  null, 3, 60,  20,  24,  18, 120,  8,  0,  0, 0,  14),
  ('alchemist', 'shop',  45,  2, 450,  null, 3, 120, 30,  36,  26, 240,  11, 0,  0, 0,  15),
  ('market',    'shop',  65,  3, 800,  null, 4, 240, 50,  60,  40, 480,  15, 0,  0, 0,  16),
  ('goldsmith', 'shop',  88,  2, 1500, null, 5, 360, 70,  90,  64, 720,  20, 0,  0, 0,  17),
  ('garden',    'farm',  1,   2, null, 25,   1, 1,   0,   8,   0,  5,    1,  0,  0, 0,  21),
  ('farm',      'farm',  5,   3, null, 80,   1, 5,   0,   25,  0,  20,   2,  0,  0, 0,  22),
  ('mill',      'farm',  10,  2, null, 160,  2, 15,  0,   30,  0,  40,   3,  0,  0, 0,  23),
  ('vineyard',  'farm',  22,  3, null, 300,  2, 30,  0,   55,  0,  90,   5,  0,  0, 0,  24),
  ('pond',      'farm',  34,  3, null, 450,  2, 60,  0,   70,  0,  180,  7,  0,  0, 0,  25),
  ('stable',    'farm',  50,  3, null, 800,  3, 120, 0,   100, 0,  360,  10, 0,  0, 0,  26),
  ('granary',   'farm',  70,  3, null, 1400, 4, 240, 0,   120, 0,  480,  13, 0,  0, 0,  27), -- además, caben 300 suministros más (private.city_store)
  ('flowers',   'decor', 1,   1, null, 10,   1, 0,   0,   0,   0,  0,    0,  3,  2, 0,  31),
  ('well',      'decor', 3,   1, null, 30,   1, 1,   0,   0,   0,  0,    0,  5,  2, 0,  32),
  ('wall',      'decor', 8,   1, 8,    null, 1, 1,   0,   0,   0,  0,    0,  0,  0, 2,  33),
  ('statue',    'decor', 14,  1, null, 250,  1, 10,  0,   0,   0,  0,    0,  10, 3, 0,  34),
  ('tower',     'decor', 20,  1, 120,  null, 2, 30,  0,   0,   0,  0,    0,  0,  0, 8,  35),
  ('fountain',  'decor', 38,  2, null, 600,  2, 60,  0,   0,   0,  0,    0,  15, 3, 0,  36),
  ('barracks',  'decor', 55,  2, 500,  null, 3, 120, 0,   0,   0,  0,    0,  0,  0, 15, 37), -- además, un pergamino de guerra más al día (private.wars)
  ('cathedral', 'decor', 100, 3, 2500, null, 8, 600, 0,   0,   0,  0,    0,  25, 6, 10, 38)
on conflict (id) do update set kind = excluded.kind, level = excluded.level, size = excluded.size, coins = excluded.coins, silver = excluded.silver,
  energy = excluded.energy, work = excluded.work, people = excluded.people, supplies = excluded.supplies, gold = excluded.gold, cycle = excluded.cycle,
  xp = excluded.xp, bonus = excluded.bonus, reach = excluded.reach, defence = excluded.defence, sort = excluded.sort;
insert into private.plans (id, kind, level, size, silver, energy, work, defence, sort, fixed, needs) values
  ('moat',   'decor', 5, 8, 500, 4, 180, 12, 29, '{14,14}', null),
  ('bridge', 'decor', 7, 2, 300, 3, 120, 6,  30, '{18,20}', 'moat')
on conflict (id) do update set kind = excluded.kind, level = excluded.level, size = excluded.size, silver = excluded.silver, energy = excluded.energy,
  work = excluded.work, defence = excluded.defence, sort = excluded.sort, fixed = excluded.fixed, needs = excluded.needs;
insert into private.plans (id, kind, level, size, silver, energy, work, bonus, reach, sort) values
  ('canal', 'decor', 18, 3, 350, 2, 45, 12, 3, 34),
  ('plaza', 'decor', 30, 3, 550, 3, 90, 14, 3, 35)
on conflict (id) do update set kind = excluded.kind, level = excluded.level, size = excluded.size, silver = excluded.silver, energy = excluded.energy,
  work = excluded.work, bonus = excluded.bonus, reach = excluded.reach, sort = excluded.sort;
insert into private.plans (id, kind, level, size, silver, energy, work, room, rise, sort) values
  ('chest',    'vault', 2,  1, 60,   1, 5,   6,  25, 41),
  ('treasury', 'vault', 10, 1, 200,  2, 30,  16, 25, 42),
  ('mint',     'vault', 24, 2, 600,  3, 120, 40, 25, 43),
  ('vault',    'vault', 48, 3, 1800, 5, 360, 100, 25, 44)
on conflict (id) do update set kind = excluded.kind, level = excluded.level, size = excluded.size, silver = excluded.silver, energy = excluded.energy,
  work = excluded.work, room = excluded.room, rise = excluded.rise, sort = excluded.sort;
insert into private.plans (id, kind, level, size, silver, energy, work, tax, days, rise, sort) values
  ('collector', 'vault', 6,  2, 120,  1, 15,  15, 1, 25, 45),
  ('townhall',  'vault', 19, 3, 450,  3, 90,  30, 2, 25, 46),
  ('exchequer', 'vault', 40, 3, 1500, 5, 300, 60, 4, 25, 47)
on conflict (id) do update set kind = excluded.kind, level = excluded.level, size = excluded.size, silver = excluded.silver, energy = excluded.energy,
  work = excluded.work, tax = excluded.tax, days = excluded.days, rise = excluded.rise, sort = excluded.sort;

create table if not exists private.buildings (
  id        integer generated always as identity primary key,
  kingdom   uuid not null references private.kingdoms (id) on delete cascade,
  kind      text not null references private.plans (id),
  x         smallint not null check (x between 0 and 35),    -- su casilla de más arriba; el resto se comprueba en private.spot_free
  y         smallint not null check (y between 0 and 35),
  built_at  timestamptz not null default now(),              -- cuándo acaba la obra
  ready_at  timestamptz,                                     -- cuándo se puede cobrar o cosechar; null: un comercio cerrado, sin suministros
  stolen    smallint not null default 0,                     -- oro de lo que está por cobrar que ya se llevaron
  harm      text check (harm in ('fire', 'plague')),         -- está parado hasta repararlo
  harmed_at timestamptz,
  mend_at   timestamptz                                      -- cuándo acaba la reparación gratis
);
create index if not exists buildings_kingdom_idx on private.buildings (kingdom);
alter table private.buildings add column if not exists land smallint not null default 1 check (land between 1 and 4);
alter table private.buildings add column if not exists turned boolean not null default false; -- mira hacia el otro lado
-- Lo que pasa en un reino, aparte de los ataques: ayudas de amigos (who) y desastres
create table if not exists private.city_log (
  id         bigint generated always as identity primary key,
  kingdom    uuid not null references private.kingdoms (id) on delete cascade,
  who        uuid references auth.users (id) on delete cascade,
  what       text not null check (what in ('help', 'fire', 'plague')),
  kind       text not null references private.plans (id),
  day        date not null default (now() at time zone 'America/Lima')::date,
  created_at timestamptz not null default now()
);
create index if not exists city_log_kingdom_idx on private.city_log (kingdom, created_at desc);
create index if not exists city_log_who_idx     on private.city_log (who, day);
alter table private.plans     enable row level security;
alter table private.buildings enable row level security;
alter table private.city_log  enable row level security;
create or replace function private.city_xp(p_level integer)
returns integer language sql immutable set search_path = '' as $$
  select 4 * (p_level - 1) * (p_level + 3); -- la que hace falta para llegar a ese nivel
$$;
create or replace function private.city_level(p_xp integer)
returns integer language sql immutable set search_path = '' as $$
  select least(100, floor(sqrt(p_xp / 4.0 + 4)) - 1)::integer;
$$;
-- Rondas de preguntas contra un guardián: ataques a otras ciudades ('raid'), retos para reparar un edificio propio ('cure'; at es su número),
-- niveles del modo historia ('story'; at es el nivel y no hay reino), duelos con los guardianes que se ganan con misiones ('quest')
-- niveles de la «Mina de plata» ('mine'; at es el nivel) y palabras de la Biblioteca ('page'; at es el trozo)
create table if not exists private.sieges (
  id           uuid primary key default gen_random_uuid(),               -- secreto del jugador
  kind         text not null,
  user_id      uuid not null references auth.users (id) on delete cascade, -- quien responde
  kingdom      uuid references private.kingdoms (id) on delete cascade,
  at           integer not null,                                         -- en un ataque, la tierra; en lo demás, según kind
  guardian     text,
  need         smallint not null default 0,                              -- aciertos para vencer
  limit_ms     integer not null,
  asked        integer[] not null,
  n            smallint not null default 0,
  hits         smallint not null default 0,
  option_order smallint[],
  served_at    timestamptz not null default clock_timestamp(),
  removed      smallint[],                                               -- comodines de la pregunta en curso
  hinted       boolean not null default false,
  letter       smallint,
  used         text[] not null default '{}',                             -- cada comodín, una vez por asalto
  last         jsonb,
  won          boolean,
  broken       smallint not null default 0,                              -- edificios que ardieron
  taken        smallint not null default 0,                              -- oro que se llevó de los comercios
  place        jsonb,                                                    -- lo que ganó en la historia o en un duelo de misiones
  catapult     boolean not null default false,                           -- un acierto menos
  day          date not null default (now() at time zone 'America/Lima')::date,
  created_at   timestamptz not null default now(),
  finished_at  timestamptz
);
alter table private.sieges alter column at type integer;
alter table private.sieges add column if not exists scroll boolean not null default false; -- gastó un pergamino de guerra comprado
alter table private.sieges drop constraint if exists sieges_kind_check;
alter table private.sieges add constraint sieges_kind_check check (kind in ('raid', 'cure', 'story', 'quest', 'mine', 'page')) not valid; -- quedan asaltos del reino anterior
-- Mejor marca de cada jugador en cada nivel superado del modo historia
create table if not exists private.story (
  user_id uuid not null references auth.users (id) on delete cascade,
  level   smallint not null,
  stars   smallint not null check (stars between 1 and 3),
  score   integer not null,
  primary key (user_id, level)
);
-- Minijuegos ('memory', 'ropes' y 'paths'): la mejor marca de cada nivel, los tableros y las partidas
create table if not exists private.minis (
  user_id uuid not null references auth.users (id) on delete cascade,
  game    text not null check (game in ('memory', 'ropes', 'paths')),
  level   smallint not null,
  stars   smallint not null check (stars between 1 and 3),
  ms      integer not null, -- lo menos que ha tardado
  primary key (user_id, game, level)
);
create table if not exists private.mini_boards (
  game  text not null,
  level smallint not null,
  board jsonb not null,
  primary key (game, level)
);
create table if not exists private.mini_runs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  game        text not null,
  level       smallint not null,
  deck        smallint[],                                  -- «Memoria»: qué dibujo hay en cada carta
  started_at  timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  result      jsonb                                        -- lo que se respondió al terminar, por si se pierde en el camino
);
create index if not exists mini_runs_user on private.mini_runs (user_id);
-- Bajadas a la «Mina de plata». Con siege, hay un nivel a medias; sin él, el jugador está decidiendo si sigue o sube con el pozo
create table if not exists private.mines (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  level       smallint not null default 0,  -- el último nivel superado
  hits        smallint not null default 0,
  siege       uuid references private.sieges (id) on delete set null,
  state       text not null default 'open' check (state in ('open', 'out', 'lost')),
  silver      integer not null default 0,   -- lo que cobró al subir
  created_at  timestamptz not null default now(),
  finished_at timestamptz
);
create unique index if not exists mines_open_idx on private.mines (user_id) where state = 'open';
create index if not exists mines_user_idx on private.mines (user_id, level desc);
-- «La Biblioteca perdida»: cada lámina que se está reparando, quiénes la reparan, sus 9 trozos, a quién se pidió ayuda y el álbum de cada jugador
create table if not exists private.folios (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique default private.new_code(), -- para invitar
  plate       smallint not null check (plate between 1 and 12),
  created_at  timestamptz not null default now(),
  finished_at timestamptz,
  finished_by uuid references auth.users (id) on delete set null
);
create table if not exists private.folio_players (
  folio     uuid not null references private.folios (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  seat      smallint not null default 0 check (seat between 0 and 2),
  misses    smallint not null default 0,
  prize     jsonb,                          -- lo que ganó al completarla
  seen      boolean not null default false, -- ya vio ese premio
  joined_at timestamptz not null default now(),
  primary key (folio, user_id)
);
create index if not exists folio_players_user_idx on private.folio_players (user_id);
create table if not exists private.folio_pieces (
  folio   uuid not null references private.folios (id) on delete cascade,
  at      smallint not null check (at between 1 and 9),
  theme   text not null,
  siege   uuid references private.sieges (id) on delete set null, -- la última palabra que se pidió
  done_by uuid references auth.users (id) on delete set null,
  done_at timestamptz,
  game    uuid references private.games (id) on delete set null,  -- la partida que lo reparó, si no fue aquí
  primary key (folio, at)
);
create index if not exists folio_pieces_siege_idx on private.folio_pieces (siege);
create index if not exists folio_pieces_game_idx  on private.folio_pieces (game);
create index if not exists folio_pieces_done_idx  on private.folio_pieces (done_by);
create table if not exists private.folio_invites (
  folio      uuid not null references private.folios (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  sender     uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (folio, user_id)
);
create index if not exists folio_invites_user_idx on private.folio_invites (user_id);
create table if not exists private.plates (
  user_id    uuid not null references auth.users (id) on delete cascade,
  plate      smallint not null check (plate between 1 and 12),
  seal       smallint not null check (seal between 1 and 3), -- 3, oro; 2, plata; 1, rojo
  created_at timestamptz not null default now(),
  primary key (user_id, plate)
);
-- Lo que lleva cada jugador de las misiones de un guardián, desde que le apareció
create table if not exists private.quests (
  user_id  uuid not null references auth.users (id) on delete cascade,
  guardian text not null,
  counts   jsonb not null default '{}',
  again_on date, -- la última vez que cobró por volver a vencerlo
  primary key (user_id, guardian)
);
drop index if exists private.sieges_spot_idx;
create unique index if not exists sieges_day_idx on private.sieges (user_id, kingdom, day) where kind = 'raid'; -- un ataque al día por ciudad
create index if not exists sieges_kingdom_idx on private.sieges (kingdom, created_at desc);
create index if not exists sieges_user_idx    on private.sieges (user_id, created_at desc);
alter table private.kingdoms enable row level security;
alter table private.sieges   enable row level security;
alter table private.story    enable row level security;
alter table private.quests   enable row level security;
alter table private.minis       enable row level security;
alter table private.mini_boards enable row level security;
alter table private.mini_runs   enable row level security;
alter table private.mines       enable row level security;
alter table private.folios enable row level security;
alter table private.folio_players enable row level security;
alter table private.folio_pieces enable row level security;
alter table private.folio_invites enable row level security;
alter table private.plates enable row level security;
alter table private.duels add column if not exists realm_id uuid references private.realms (id) on delete cascade; -- reto en vivo a una «Conquista»
create index if not exists duels_realm_idx on private.duels (realm_id);
-- Las misiones de la semana se guardan junto a las del día, con el lunes como fecha
alter table private.daily add column if not exists weekly boolean not null default false;
alter table private.daily drop constraint if exists daily_pkey;
alter table private.daily add constraint daily_pkey primary key (user_id, weekly, day);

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
  select coalesce((select avatar from private.wallets where user_id = p_user),
    substring(raw_user_meta_data ->> 'avatar_url' from '^https://lh[0-9]+\.googleusercontent\.com/[A-Za-z0-9_=/.-]{1,250}$'))
  from auth.users where id = p_user;
$$;

-- ---------- Billetera ----------
create or replace function private.open_wallet(p_user uuid)
returns void language sql volatile set search_path = '' as $$
  insert into private.wallets (user_id) values (p_user) on conflict do nothing;
$$;

-- Oro de una partida. Los diamantes no se ganan jugando.
drop function if exists private.reward(uuid, integer);
create or replace function private.reward(p_user uuid, p_coins integer)
returns void language plpgsql volatile set search_path = '' as $$
begin
  perform private.open_wallet(p_user);
  update private.wallets set coins = coins + p_coins where user_id = p_user;
end $$;

create or replace function private.add_silver(p_user uuid, p_silver integer)
returns void language sql volatile set search_path = '' as $$
  update private.wallets set silver = silver + p_silver,
    silver_today = p_silver + case when silver_day = (now() at time zone 'utc')::date then silver_today else 0 end,
    silver_day = (now() at time zone 'utc')::date
  where user_id = p_user;
$$;

-- Gasta comodines; error si no tiene suficientes
drop function if exists private.spend_powers(uuid, integer, integer, integer);
create or replace function private.spend_powers(p_user uuid, p_half integer, p_time integer, p_chance integer, p_hint integer, p_letter integer)
returns void language plpgsql volatile set search_path = '' as $$
begin
  perform private.open_wallet(p_user);
  update private.wallets set n_half = n_half - p_half, n_time = n_time - p_time, n_chance = n_chance - p_chance,
    n_hint = n_hint - p_hint, n_letter = n_letter - p_letter
  where user_id = p_user and n_half >= p_half and n_time >= p_time and n_chance >= p_chance
    and n_hint >= p_hint and n_letter >= p_letter;
  if not found then raise exception 'no_powerups'; end if;
end $$;

-- Puntos acumulados en el ranking: de ellos sale el rango (la escalera está en script.js)
create or replace function private.points(p_user uuid)
returns bigint language sql stable set search_path = '' as $$
  select coalesce(sum(net), 0) from private.games where user_id = p_user and ranked and finished_at is not null;
$$;

-- Nivel: sale de los mismos puntos. Pasar del nivel n al siguiente cuesta 2000 · n puntos, hasta el 100
create or replace function private.level_of(p_points bigint)
returns integer language sql immutable set search_path = '' as $$
  select least(100, floor((1 + sqrt(1 + p_points * 4 / 1000::float8)) / 2))::integer;
$$;

-- El nivel más alto que tuvo: lo que abrió sigue abierto aunque cambie la escala
create or replace function private.level_reached(p_user uuid)
returns integer language sql stable set search_path = '' as $$
  select greatest(private.level_of(private.points(p_user)), (select level from private.wallets where user_id = p_user));
$$;

-- Da los premios de los niveles alcanzados desde la última vez y deja el aviso. Los premios son los de levelPrize, en script.js
create or replace function private.level_up(p_user uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_from integer;
  v_to   integer := private.level_of(private.points(p_user));
  v_prize record;
begin
  select level into v_from from private.wallets where user_id = p_user for update;
  if v_to <= v_from then return; end if;
  select sum(case when n % 10 = 0 then 300 when n % 5 = 0 then 150 else 60 end)::integer as coins,
         sum(case when n % 10 = 0 then 2 when n % 5 = 0 then 1 else 0 end)::integer as basic, -- de 50:50, +5 segundos y Pista
         count(*) filter (where n % 10 = 0)::integer as rush,
         count(*) filter (where n % 25 = 0)::integer as answer
    into v_prize from generate_series(v_from + 1, v_to) n;
  update private.wallets set level = v_to, coins = coins + v_prize.coins, silver = silver + v_prize.coins * 2,
    n_half = n_half + v_prize.basic, n_time = n_time + v_prize.basic, n_hint = n_hint + v_prize.basic,
    n_rush = n_rush + v_prize.rush, n_answer = n_answer + v_prize.answer
  where user_id = p_user;
  insert into private.notices (user_id, es, en, level) values (p_user,
    array['¡Nivel ' || v_to || '!', 'Subiste de nivel. Tus premios ya están en tu cuenta.'],
    array['Level ' || v_to || '!', 'You leveled up. Your rewards are already in your account.'],
    jsonb_build_object('from', v_from, 'to', v_to, 'coins', v_prize.coins, 'silver', v_prize.coins * 2,
      'powers', jsonb_build_object('half', v_prize.basic, 'time', v_prize.basic, 'hint', v_prize.basic, 'rush', v_prize.rush, 'answer', v_prize.answer)));
end $$;

create or replace function private.fighter(p_user uuid)
returns text language sql stable set search_path = '' as $$
  -- Quien no ha elegido, el que tenga de León y Tridente; si son los dos o ninguno, según su cuenta
  select coalesce(fighter, case when ('fighter_lion' = any (owned)) = ('fighter_trident' = any (owned)) then
      case when get_byte(uuid_send(user_id), 15) % 2 = 0 then 'lion' else 'trident' end
    when 'fighter_lion' = any (owned) then 'lion' else 'trident' end) from private.wallets where user_id = p_user;
$$;

create or replace function private.wallet_json(p_user uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('coins', coins, 'diamonds', diamonds, 'silver', silver, 'rubies', rubies,
    'silver_today', case when silver_day = (now() at time zone 'utc')::date then silver_today else 0 end,
    'powers', jsonb_build_object('half', n_half, 'time', n_time, 'chance', n_chance, 'answer', n_answer,
      'hint', n_hint, 'letter', n_letter, 'rush', n_rush, 'spy', n_spy, 'wings', n_wings, 'topic', n_topic, 'fort', n_fort)
      || (select jsonb_object_agg(i.id, coalesce((bag ->> i.id)::integer, 0)) from private.items i where i.kind = 'supply'),
    'unlimited', creator, 'streak', streak, 'owned', to_jsonb(owned), 'frame', frame, 'title', title, 'avatar', avatar,
    'theme', theme, 'effect', effect, 'scroll', scroll, 'shield', shield, 'fighter', private.fighter(user_id), 'points', private.points(user_id), 'level', level, 'extras', jsonb_build_object('double', boost, 'saver', saver), 'lessons', lessons)
  from private.wallets where user_id = p_user;
$$;

create or replace function private.frame(p_user uuid)
returns text language sql stable set search_path = '' as $$
  select frame from private.wallets where user_id = p_user;
$$;

create or replace function private.shield(p_user uuid)
returns text language sql stable set search_path = '' as $$
  select shield from private.wallets where user_id = p_user;
$$;

-- ---------- Marcador entre amigos ----------
create or replace function private.tally(p_u uuid, p_u_score integer, p_v uuid, p_v_score integer)
returns void language sql volatile set search_path = '' as $$
  update private.friendships set
    wins_a = wins_a + (case when a = p_u then p_u_score > p_v_score else p_v_score > p_u_score end)::int,
    wins_b = wins_b + (case when b = p_u then p_u_score > p_v_score else p_v_score > p_u_score end)::int
  where a = least(p_u, p_v) and b = greatest(p_u, p_v) and accepted;
$$;

-- ---------- Misiones del día ----------
-- El día cambia a medianoche de Perú y la semana, el lunes. Todos los jugadores tienen las mismas cinco.
create or replace function private.mission_day()
returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Lima')::date;
$$;

-- Una misión por modalidad. Al agregar una modalidad nueva, darle aquí su misión del día y la de la semana.
-- kind: 'duels' (partidas terminadas), 'hits' (aciertos), 'wins' (ganadas), 'friend' (ganadas con amigos), 'survival' y
-- 'sprint' (aciertos en una sola), 'whole' (palabras sin letras regaladas), 'pieces' y 'plates' (trozos y láminas de la Biblioteca), 'conquest' (partidas de «Conquista»), 'lands' (territorios
-- conquistados en ellas), 'isles' (islas ganadas en la Campaña), 'story' (aciertos en el modo historia), 'minis' (minijuegos superados), 'mine' (niveles de la mina), 'kingdom' (al atacar otra ciudad o reparar la suya), 'raids' (ataques ganados), 'city' (cobros y cosechas), 'days' (días con todas las
-- misiones cumplidas) o una categoría (aciertos en ella). Para las de los guardianes, además: 'streak' y 'crowns' (ver private.quest_tasks)
create or replace function private.missions(p_day date)
returns table (id integer, kind text, goal integer) language sql immutable set search_path = '' as $$
  with d as (select p_day - date '2026-12-24' as n)
  select 11, (array['duels', 'hits', 'wins', 'hits'])[n % 4 + 1], (array[3, 20, 2, 15])[n % 4 + 1] from d -- trivia
  union all
  select 12, (array['movies', 'myths', 'general', 'games', 'america', 'history', 'europe', 'music', 'asia', 'geography',
    'africa', 'sports', 'science', 'football', 'pokemon', 'yugioh', 'digimon'])[n % 17 + 1], 5 from d where n < 8
  union all -- desde el 1 de enero de 2027, también religión y emojis
  select 12, (array['emojis', 'asia', 'geography', 'religion', 'africa', 'sports', 'science', 'football', 'pokemon', 'yugioh', 'digimon', 'movies',
    'myths', 'general', 'games', 'america', 'history', 'europe', 'music'])[(n - 8) % 19 + 1], 5 from d where n >= 8
  union all
  select 13, (array['words', 'whole', 'words', 'words'])[n % 4 + 1], (array[5, 2, 8, 6])[n % 4 + 1] from d where n < 7 -- «Pergamino Roto»
  union all -- desde el 31 de diciembre de 2026, también la Biblioteca
  select 13, (array['words', 'pieces', 'whole'])[(n - 7) % 3 + 1], (array[6, 3, 2])[(n - 7) % 3 + 1] from d where n >= 7
  union all
  select 14, (array['conquest', 'lands'])[n % 2 + 1], (array[1, 3])[n % 2 + 1] from d where n < 8
  union all -- desde el 1 de enero de 2027, también la Campaña
  select 14, (array['lands', 'conquest', 'isles'])[n % 3 + 1], (array[3, 1, 1])[n % 3 + 1] from d where n >= 8
  union all
  select 15, (array['survival', 'story', 'kingdom', 'sprint', 'city'])[n % 5 + 1], (array[6, 5, 8, 8, 8])[n % 5 + 1] from d where n < 6
  union all -- desde el 30 de diciembre de 2026, también los minijuegos
  select 15, (array['minis', 'survival', 'story', 'kingdom', 'sprint', 'city'])[n % 6 + 1], (array[3, 6, 5, 8, 8, 8])[n % 6 + 1] from d where n = 6
  union all -- y desde el 31, la mina
  select 15, (array['mine', 'survival', 'story', 'kingdom', 'sprint', 'city', 'minis'])[n % 7 + 1], (array[4, 6, 5, 8, 8, 8, 3])[n % 7 + 1] from d where n >= 7;
$$;

-- p_week: el lunes. Empiezan el 28 de diciembre de 2026
create or replace function private.week_missions(p_week date)
returns table (id integer, kind text, goal integer) language sql immutable set search_path = '' as $$
  with w as (select (p_week - date '2026-12-28') / 7 as n)
  select 21, (array['duels', 'wins'])[n % 2 + 1], (array[20, 8])[n % 2 + 1] from w where n >= 0
  union all
  select 22, (array['words', 'plates', 'whole'])[n % 3 + 1], (array[30, 2, 10])[n % 3 + 1] from w where n >= 0
  union all
  select 23, (array['conquest', 'isles', 'lands'])[n % 3 + 1], (array[4, 4, 12])[n % 3 + 1] from w where n >= 0
  union all
  select 24, (array['raids', 'city', 'kingdom'])[n % 3 + 1], (array[4, 40, 30])[n % 3 + 1] from w where n >= 0
  union all
  select 25, (array['days', 'minis', 'mine', 'story', 'survival', 'friend'])[n % 6 + 1], (array[4, 15, 20, 25, 15, 3])[n % 6 + 1] from w where n >= 0;
$$;

create or replace function private.mission_list(p_weekly boolean, p_start date)
returns table (id integer, kind text, goal integer) language sql immutable set search_path = '' as $$
  select * from private.missions(p_start) where not p_weekly
  union all
  select * from private.week_missions(p_start) where p_weekly;
$$;

-- money: oro y plata por cada misión; gems: diamantes al cumplirlas todas
create or replace function private.mission_prize(p_weekly boolean)
returns table (money integer, gems integer) language sql immutable set search_path = '' as $$
  select case when p_weekly then 100 else 30 end, case when p_weekly then 3 else 1 end;
$$;

-- Suma lo hecho y paga al momento cada misión cumplida. Devuelve true si con esto las cumplió todas
create or replace function private.count_missions(p_user uuid, p_counts jsonb, p_weekly boolean, p_start date)
returns boolean language plpgsql volatile set search_path = '' as $$
declare
  v_row   private.daily;
  v_done  integer[];
  v_all   boolean;
  v_prize record;
begin
  insert into private.daily (user_id, weekly, day) values (p_user, p_weekly, p_start) on conflict do nothing;
  if found then delete from private.daily where user_id = p_user and weekly = p_weekly and day < p_start; end if;
  select * into v_row from private.daily where user_id = p_user and weekly = p_weekly and day = p_start for update;
  select v_row.counts || jsonb_object_agg(c.key, case when c.key in ('survival', 'sprint') -- la mejor partida
    then greatest(c.had, c.value::integer) else c.had + c.value::integer end) into v_row.counts
  from (select key, value, coalesce((v_row.counts ->> key)::integer, 0) as had from jsonb_each_text(p_counts)) c;
  v_done := array(select m.id from private.mission_list(p_weekly, p_start) m
    where m.id <> all (v_row.paid) and coalesce((v_row.counts ->> m.kind)::integer, 0) >= m.goal);
  update private.daily set counts = v_row.counts, paid = v_row.paid || v_done where user_id = p_user and weekly = p_weekly and day = p_start;
  if cardinality(v_done) = 0 then return false; end if;
  v_all := not exists (select 1 from private.mission_list(p_weekly, p_start) m where m.id <> all (v_row.paid || v_done));
  select * into v_prize from private.mission_prize(p_weekly);
  perform private.open_wallet(p_user);
  update private.wallets set coins = coins + v_prize.money * cardinality(v_done), silver = silver + v_prize.money * cardinality(v_done),
    diamonds = diamonds + v_prize.gems * v_all::integer
  where user_id = p_user;
  return v_all;
end $$;

create or replace function private.track(p_user uuid, p_counts jsonb)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_day  date := private.mission_day();
  v_week date := date_trunc('week', v_day)::date;
begin
  if p_user is null then return; end if;
  if private.count_missions(p_user, p_counts, false, v_day) then p_counts := p_counts || '{"days": 1}'; end if;
  if exists (select 1 from private.week_missions(v_week)) then perform private.count_missions(p_user, p_counts, true, v_week); end if;
  perform private.count_quests(p_user, p_counts);
  perform private.charge_by_playing(p_user, p_counts);
end $$;

-- ---------- Guardianes que se ganan con misiones ----------
-- Cada uno aparece al llegar a un nivel y pone sus misiones; quien las cumple puede retarlo, y si lo vence se queda con él. keys: lo que
-- suma, de lo que recibe private.track. 'streak' son duelos ganados seguidos; 'again', volver a vencer a otro, y 'team', tener a otros
create or replace function private.quest_tasks()
returns table (guardian text, level integer, kind text, goal integer, keys text[]) language sql stable set search_path = '' as $$
  select m.* from (values
    ('monk',      3, 'history',   20, '{history}'::text[]),
    ('monk',      3, 'words',     10, '{words}'),
    ('cupid',     4, 'songs',     20, '{music,movies}'),
    ('cupid',     4, 'friend',    2,  '{friend}'),
    ('captain',   7, 'conquest',  5,  '{conquest}'),
    ('captain',   7, 'crowns',    2,  '{crowns}'),
    ('tamer',     5, 'creatures', 30, '{pokemon,yugioh,digimon}'),
    ('tamer',     5, 'streak',    3,  '{streak}'),
    ('tamer',     5, 'again',     1,  '{beat_monk}'),
    ('smith',     6, 'tools',     30, '{science}'),
    ('smith',     6, 'kingdom',   25, '{kingdom}'),
    ('inca',      6, 'sun',       30, '{history,america,peru}'),
    ('inca',      6, 'story',     20, '{story}'),
    ('minotaur', 10, 'raids',     10, '{raids}'),
    ('minotaur', 10, 'myths',     40, '{myths}'),
    ('minotaur', 10, 'survival',  15, '{survival}'),
    ('golem',    15, 'team',      4,  '{}'),
    ('golem',    15, 'days',      7,  '{days}'),
    ('pirate',    8, 'world',     35, '{geography,africa,america,asia,europe}'),
    ('pirate',    8, 'raids',     6,  '{raids}'),
    ('pumpkin',   5, 'monsters',  31, '{movies,myths}'),
    ('pumpkin',   5, 'survival',  13, '{survival}'),
    ('catrina',   6, 'memory',    35, '{history,music}'),
    ('catrina',   6, 'words',     20, '{words}'),
    ('nicholas',  4, 'wins',      12, '{wins}'),
    ('nicholas',  4, 'days',      5,  '{days}')) as m (guardian, level, kind, goal, keys)
  where exists (select 1 from private.items i where i.id = m.guardian); -- los que ya salieron
$$;

-- Cuándo sale cada uno: uno por mes, el día 1, según la fiesta de ese mes. Hasta entonces no están en las misiones, en la tienda, en Camelot
-- ni en la cuenta del creador
drop function if exists private.next_guardians(); -- antes daba también su tierra en Camelot
create or replace function private.next_guardians()
returns table (guardian text, day date, sort integer) language sql immutable set search_path = '' as $$
  values
    ('monk',     date '2027-01-01', 15),
    ('cupid',    date '2027-02-01', 16),      -- San Valentín
    ('captain',  date '2027-03-01', 22),    -- Día de la Mujer
    ('tamer',    date '2027-04-01', 20),    -- Día de la Tierra
    ('smith',    date '2027-05-01', 21),     -- Día del Trabajo
    ('inca',     date '2027-06-01', 24),  -- fiesta del Sol
    ('minotaur', date '2027-07-01', 30),   -- San Fermín
    ('golem',    date '2027-08-01', 32),  -- Pachamama, la madre tierra
    ('pirate',   date '2027-09-01', 26),       -- Día de Hablar como un Pirata
    ('pumpkin',  date '2027-10-01', 28),    -- Halloween
    ('catrina',  date '2027-11-01', 29), -- Día de Muertos
    ('nicholas', date '2027-12-01', 31);  -- Navidad
$$;

-- Y los gladiadores nuevos de la arena, que se venden en la tienda. Las fechas están también en arena.js
create or replace function private.next_fighters()
returns table (fighter text, day date, sort integer) language sql immutable set search_path = '' as $$
  values
    ('magus',     date '2027-01-06', 38), -- Reyes Magos: Baltasar
    ('valentine', date '2027-02-01', 39), -- San Valentín: Valerio
    ('clover',    date '2027-03-01', 40), -- San Patricio: Patricio
    ('harlequin', date '2027-04-01', 41), -- Pascua y carnaval: Arlequín
    ('bloom',     date '2027-05-01', 42), -- la primavera: Flora
    ('ember',     date '2027-06-01', 43), -- la noche de San Juan: Ignacio
    ('banner',    date '2027-07-01', 44), -- las independencias: Líbera
    ('harvest',   date '2027-08-01', 45), -- la cosecha: Ceres
    ('vine',      date '2027-09-01', 46), -- la vendimia: Baco
    ('lantern',   date '2027-10-01', 47), -- Halloween: Jack
    ('skull',     date '2027-11-01', 48), -- Día de Muertos: Macario
    ('frost',     date '2027-12-01', 49); -- Navidad: Nevio
$$;

-- Saca a los que les llegó el día; lo hace el primero que entra
create or replace function private.release_guardians()
returns void language plpgsql volatile set search_path = '' as $$
begin
  if exists (select 1 from private.next_fighters() n where n.day <= private.mission_day() and not exists (select 1 from private.items i where i.id = 'fighter_' || n.fighter)) then
    insert into private.items (id, kind, coins, diamonds, silver, sort) select 'fighter_' || n.fighter, 'fighter', 2500, 125, 7500, n.sort
    from private.next_fighters() n where n.day <= private.mission_day() on conflict do nothing;
  end if;
  if not exists (select 1 from private.next_guardians() n where n.day <= private.mission_day() and not exists (select 1 from private.items i where i.id = n.guardian)) then return; end if;
  insert into private.items (id, kind, sort) select n.guardian, 'guardian', n.sort from private.next_guardians() n where n.day <= private.mission_day() on conflict do nothing;
end $$;

-- Suma lo hecho a las misiones de los que ya le aparecieron y aún no tiene
create or replace function private.count_quests(p_user uuid, p_counts jsonb)
returns void language sql volatile set search_path = '' as $$
  insert into private.quests (user_id, guardian, counts)
  select p_user, m.guardian, jsonb_object_agg(m.kind, case when h.had >= m.goal then h.had when m.kind = 'streak' and x.n < 0 then 0
    when m.kind = 'survival' then least(m.goal, greatest(h.had, x.n)) else least(m.goal, h.had + x.n) end)
  from private.wallets w cross join private.quest_tasks() m
  left join private.quests q on q.user_id = w.user_id and q.guardian = m.guardian
  cross join lateral (select coalesce((q.counts ->> m.kind)::integer, 0) as had) h
  cross join lateral (select sum(value::integer) as n from jsonb_each_text(p_counts) where key = any (m.keys)) x
  where w.user_id = p_user and m.level <= w.level and x.n <> 0 and not (m.guardian = any (w.owned))
  group by m.guardian
  on conflict (user_id, guardian) do update set counts = quests.counts || excluded.counts;
$$;

-- Los que ya salieron, por orden de salida. turn: su puesto, que no cambia; ready: cumplió sus misiones; again: hoy todavía cobra por volver a vencerlo
create or replace function private.quest_board(p_user uuid)
returns jsonb language plpgsql stable set search_path = '' as $$
begin
  return (with me as (
    select case when w.creator then 100 else greatest(1, private.level_reached(p_user)) end as level, coalesce(w.owned, '{}') as owned
    from (select 1) one left join private.wallets w on w.user_id = p_user
  ), tasks as (
    select m.guardian, m.level, m.guardian = any (me.owned) as own, m.level <= me.level as is_open, m.kind, m.goal,
      case when m.kind = 'team' then (select count(distinct o.guardian)::integer from private.quest_tasks() o where o.guardian <> m.guardian and o.guardian = any (me.owned))
        else coalesce((q.counts ->> m.kind)::integer, 0) end as done, q.again_on
    from private.quest_tasks() m cross join me left join private.quests q on q.user_id = p_user and q.guardian = m.guardian
  ), board as (
    select guardian, level, own, is_open, again_on, bool_and(done >= goal) as done,
      jsonb_agg(jsonb_build_object('kind', kind, 'goal', goal, 'done', least(goal, done)) order by goal desc) as list
    from tasks group by guardian, level, own, is_open, again_on
  )
  select jsonb_agg(jsonb_build_object('id', b.guardian, 'level', b.level, 'open', b.own or b.is_open, 'own', b.own, 'ready', b.is_open and b.done and not b.own,
    'turn', n.turn, 'again', b.own and b.again_on is distinct from private.mission_day(), 'silver', 6 * r.prize, 'need', r.need, 'total', cardinality(r.levels), 'seconds', r.limit_ms / 1000,
    'tasks', b.list) order by n.turn)
  from board b cross join lateral private.guardian_rules(b.guardian) r
  join (select guardian, row_number() over (order by day) - 1 as turn from private.next_guardians()) n on n.guardian = b.guardian);
end $$;

create or replace function private.track_hit()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform private.track(g.user_id, jsonb_build_object('hits', 1, case q.category when 'globe' then 'geography' else q.category end, 1, 'whole', new.whole::integer))
  from private.games g, private.questions q where g.id = new.game_id and q.id = new.question_id;
  return null;
end $$;
drop trigger if exists track_hit on private.rounds;
create trigger track_hit after update on private.rounds for each row
  when (new.points > 0 and coalesce(old.points, 0) = 0) execute function private.track_hit();

create or replace function private.track_game()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform private.track(new.user_id, jsonb_build_object('duels', 1, 'wins', coalesce(greatest(0, new.total - new.lost) > new.rival_score, false)::integer,
    'streak', coalesce(sign(greatest(0, new.total - new.lost) - new.rival_score), 0)::integer)); -- un empate no corta la racha
  return null;
end $$;
drop trigger if exists track_game on private.games;
create trigger track_game after update on private.games for each row
  when (new.finished_at is not null and old.finished_at is null) execute function private.track_game();

create or replace function private.track_run()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform private.track(new.user_id, jsonb_build_object('hits', 1, new.mode, new.score, category, 1, 'whole', new.wholes - old.wholes))
  from private.questions where id = new.asked[cardinality(new.asked)];
  return null;
end $$;
drop trigger if exists track_run on private.runs;
create trigger track_run after update on private.runs for each row
  when (new.score > old.score) execute function private.track_run();

create or replace function private.mission_board(p_user uuid, p_weekly boolean, p_start date)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('day', p_start, 'coins', p.money, 'silver', p.money, 'diamonds', p.gems, -- los diamantes, al cumplirlas todas
    'left', ceil(extract(epoch from (p_start + case when p_weekly then 7 else 1 end)::timestamp at time zone 'America/Lima' - now())),
    'list', (select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'goal', m.goal,
        'done', least(m.goal, coalesce((mine.counts ->> m.kind)::integer, 0)), 'paid', coalesce(m.id = any (mine.paid), false)) order by m.id)
      from private.mission_list(p_weekly, p_start) m
      left join private.daily mine on mine.user_id = p_user and mine.weekly = p_weekly and mine.day = p_start))
  from private.mission_prize(p_weekly) p;
$$;

create or replace function public.get_missions()
returns jsonb language sql stable security definer set search_path = '' as $$
  select private.mission_board(auth.uid(), false, d.day) || jsonb_build_object('wallet', private.wallet_json(auth.uid()), 'guards', private.quest_board(auth.uid()),
    -- hasta que empiecen, solo el día en que lo harán
    'week', case when d.day >= date '2026-12-28' then private.mission_board(auth.uid(), true, date_trunc('week', d.day)::date)
      else '{"opens": "2026-12-28"}'::jsonb end)
  from (select private.mission_day() as day) d;
$$;

-- Premio por una partida terminada en una sala privada o un reto entre amigos:
-- 3 de plata por acierto, 10 más por ganar y 1 de oro por acierto
drop function if exists private.give_silver(uuid, boolean);
drop function if exists private.pay_silver(uuid, uuid);
create or replace function private.hit_count(p_game uuid)
returns integer language sql stable set search_path = '' as $$
  select count(*)::integer from private.rounds where game_id = p_game and points > 0;
$$;

-- En «Pergamino Roto» la plata es por letra completada, no por acierto
create or replace function private.silver_count(p_game uuid)
returns integer language sql stable set search_path = '' as $$
  select coalesce(sum(case when cardinality(option_order) = 1 then letters else 3 end), 0)::integer
  from private.rounds where game_id = p_game and points > 0;
$$;

-- Pergamino de la fortuna: 6 de oro por acertar 5 o más
create or replace function private.fortune(p_game uuid)
returns integer language sql stable set search_path = '' as $$
  select case when scroll = 'scroll_fortune' and private.hit_count(id) >= 5 then 6 else 0 end from private.games where id = p_game;
$$;

-- 1 por acierto y, en «Pergamino Roto», 2 más por cada palabra completada sin letras regaladas
create or replace function private.gold_count(p_game uuid)
returns integer language sql stable set search_path = '' as $$
  select (count(*) + 2 * count(*) filter (where whole))::integer
    * (select case when scroll = 'scroll_gold' then 2 else 1 end from private.games where id = p_game) + private.fortune(p_game)
  from private.rounds where game_id = p_game and points > 0;
$$;

-- Ganar a un rival al azar: 10 de oro. Por cada acierto ya cobró 3 (public.answer_question)
create or replace function private.win_gold()
returns integer language sql immutable set search_path = '' as $$ select 10; $$;

create or replace function private.pay_game(p_game uuid, p_won boolean)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_user   uuid := (select user_id from private.games where id = p_game);
  v_silver integer := (private.silver_count(p_game) + case when p_won then 10 else 0 end)
    * (select case when scroll = 'scroll_silver' then 2 else 1 end from private.games where id = p_game);
begin
  perform private.track(v_user, case when p_won then '{"wins": 1, "friend": 1, "streak": 1}'::jsonb else '{"streak": -1}' end);
  perform private.open_wallet(v_user);
  update private.wallets set coins = coins + private.gold_count(p_game) where user_id = v_user;
  perform private.add_silver(v_user, v_silver);
  update private.games set silver = v_silver where id = p_game;
end $$;

-- El oro de esas partidas; con un rival al azar se gana en cada acierto y la plata es 0
create or replace function private.friend_gold(p_game uuid)
returns integer language sql stable set search_path = '' as $$
  select case when silver > 0 then private.gold_count(id) else 0 end from private.games where id = p_game;
$$;

-- Hace falta tener cuenta y no jugar contra uno mismo
create or replace function private.pay_duel(p_game uuid, p_rival uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_game  private.games;
  v_rival private.games;
begin
  select * into v_game from private.games where id = p_game;
  select * into v_rival from private.games where id = p_rival;
  if v_game.finished_at is not null and v_game.user_id is not null and v_rival.id is not null
     and v_rival.user_id is distinct from v_game.user_id then
    perform private.pay_game(p_game, private.duel_score(v_game.total, p_rival) > private.duel_score(v_rival.total, p_game));
  else
    update private.games set silver = 0 where id = p_game;
  end if;
end $$;

-- Cierra un reto guardado, una sola vez
create or replace function private.settle_duel(p_duel uuid, p_score integer)
returns void language plpgsql volatile set search_path = '' as $$
declare v_duel private.duels;
begin
  update private.duels d set done_at = now(), receiver_score = private.duel_score(p_score, d.sender_game),
    sender_score = private.duel_score((select score from private.games where id = d.sender_game), d.receiver_game)
  where id = p_duel and done_at is null returning * into v_duel;
  if found then
    perform private.tally(v_duel.sender, v_duel.sender_score, v_duel.receiver, v_duel.receiver_score);
    perform private.pay_duel(v_duel.sender_game, v_duel.receiver_game);
    perform private.pay_duel(v_duel.receiver_game, v_duel.sender_game);
  end if;
end $$;

-- Crea una partida vacía tras comprobar la categoría y los límites contra abuso
-- Preguntas de una categoría. En «Pergamino Roto», 'words' son las palabras de todos los temas
-- y 'words_pokemon', solo las de Pokémon
-- Se pueden unir dos temas: 'games+pokemon' o, en «Pergamino Roto», 'words_games+pokemon'
create or replace function private.parts(p_category text)
returns text[] language sql immutable set search_path = '' as $$
  select case when p_category like 'words\_%' then array(select 'words_' || x from unnest(string_to_array(substr(p_category, 7), '+')) x)
    else string_to_array(p_category, '+') end;
$$;
-- 7 preguntas, o 5 de cada tema cuando son dos
create or replace function private.game_length(p_category text)
returns integer language sql immutable set search_path = '' as $$
  select case when p_category like '%+%' then 10 else 7 end;
$$;
create or replace function private.questions_of(p_category text)
returns setof private.questions language sql stable set search_path = '' as $$
  select q.* from unnest(private.parts(p_category)) p join private.questions q
    on q.active and q.category = case when p like 'words\_%' then 'words' else p end
   and (p not like 'words\_%' or q.theme = split_part(p, '_', 2));
$$;
-- Cada pareja se escribe de una sola manera: por orden alfabético, sin repetir y sin mezclar trivia con palabras
create or replace function private.valid_category(p_category text)
returns boolean language sql stable set search_path = '' as $$
  select coalesce(cardinality(p) = 1 or cardinality(p) = 2 and p[1] < p[2] collate "C"
        and (p_category like 'words\_%' or p[1] <> 'words' and p[2] <> 'words' and p[2] not like 'words\_%'), false)
    and not 'globe' = any (p) -- estas solo salen dentro de geografía
    and not exists (select 1 from unnest(p) x where not exists (select 1 from private.questions_of(x)))
  from private.parts(p_category) p;
$$;

create or replace function private.new_game(p_category text, p_ranked boolean, p_in_room boolean)
returns private.games language plpgsql volatile set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_game private.games;
begin
  if not private.valid_category(p_category) then
    raise exception 'bad_category';
  end if;
  if v_uid is not null then
    if (select count(*) from private.games where user_id = v_uid and created_at > now() - interval '1 hour') >= 60 then
      raise exception 'rate_limit';
    end if;
  elsif (select count(*) from private.games where user_id is null and created_at > now() - interval '1 minute') >= 120 then
    raise exception 'rate_limit';
  end if;

  -- El chat se borra al día siguiente
  delete from private.messages where at < now() - interval '1 day';
  delete from private.reports where at < now() - interval '90 days';
  -- Limpieza ocasional: abandonadas, salas viejas y partidas de invitados
  if random() < 0.02 then
    delete from private.games
    where ((finished_at is null or (in_room and not ranked)) and tournament is null and created_at < now() - interval '1 day')
       or (user_id is null and created_at < now() - interval '30 days');
  end if;

  insert into private.games (user_id, category, ranked, in_room, scroll)
  values (v_uid, p_category, p_ranked, p_in_room, (select scroll from private.wallets where user_id = v_uid)) returning * into v_game;
  return v_game;
end $$;

-- Habilidades que cambian la pregunta: el tiempo suma 1 segundo a todas y el vidente tacha
-- una incorrecta en la 3 y la 6 (en «Pergamino Roto» no hay opciones: enseña la pista)
create or replace function private.apply_scroll()
returns trigger language plpgsql set search_path = '' as $$
declare v_scroll text := (select scroll from private.games where id = new.game_id);
begin
  if cardinality(new.option_order) > 1 then return new; end if; -- solo en «Pergamino Roto»: en Trivia manda la habilidad del gladiador
  if v_scroll = 'scroll_time' then new.shift_ms := 1000; end if;
  if v_scroll = 'scroll_seer' and new.n in (3, 6) then new.veiled := 0; end if; -- sale la pista
  return new;
end $$;
drop trigger if exists apply_scroll on private.rounds;
create trigger apply_scroll before insert on private.rounds for each row execute function private.apply_scroll();

-- Elige las preguntas al azar, las mismas de cada tema, y baraja sus opciones
-- Preguntas que un jugador ya vio y cuándo, para no repetírselas enseguida
create or replace function private.mix()
returns text[] language sql immutable set search_path = '' as $$
  -- Los temas de «De todo un poco»
  select array['general', 'history', 'geography', 'science', 'football', 'movies', 'music', 'sports', 'myths', 'games', 'pokemon', 'yugioh', 'digimon', 'religion', 'emojis'];
$$;

-- ---------- Jugar sin internet ----------
-- El paquete de preguntas que cada jugador lleva guardado en su aparato. Como van con su respuesta,
-- cuentan como vistas: con internet salen las últimas.
create table if not exists private.offline_packs (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  made_at   timestamptz not null default now(),
  questions integer[] not null,
  before    integer[] not null default '{}' -- las del paquete anterior
);
alter table private.offline_packs enable row level security;
-- Lo que cada aparato ganó sin internet, por día. Como lo cuenta el aparato, tiene un tope (private.offline_most)
create table if not exists private.offline_purses (
  id      uuid primary key, -- lo pone el aparato: volver a pedirlo solo paga la diferencia
  user_id uuid not null references auth.users (id) on delete cascade,
  day     date not null,
  coins   integer not null,
  silver  integer not null,
  paid_at timestamptz not null default now()
);
create index if not exists offline_purses_user on private.offline_purses (user_id, day);
alter table private.offline_purses enable row level security;

create or replace function private.seen_questions(p_user uuid)
returns table (question_id integer, at timestamptz) language sql stable set search_path = '' as $$
  select id, max(served_at) from (
    select r.question_id as id, r.served_at from private.games g join private.rounds r on r.game_id = g.id
    where g.user_id = p_user and g.created_at > now() - interval '60 days' and r.served_at is not null
    union all
    select unnest(asked), served_at from private.runs
    where user_id = p_user and created_at > now() - interval '30 days'
    union all
    select unnest(r.asked), r.created_at from private.realm_players p join private.realms r on r.id = p.realm
    where p.user_id = p_user and r.created_at > now() - interval '60 days'
    union all
    select unnest(asked[:n]), created_at from private.sieges where user_id = p_user
    union all
    select unnest(questions || before), made_at from private.offline_packs where user_id = p_user and made_at > now() - interval '60 days') seen
  group by id;
$$;

-- ---------- Tiempo de cada pregunta ----------
create or replace function private.limit_ms(p_round private.rounds)
returns integer language sql immutable set search_path = '' as $$
  select case cardinality(p_round.option_order) when 1 then 25000 when 2 then 20000 else 10000 end
    + case when p_round.extra_time then 5000 else 0 end + p_round.shift_ms;
$$;

-- Tiempo que no cuenta: 3 s por comodín, 1,5 s de red tras un primer intento fallido y lo que dura la habilidad del gladiador
create or replace function private.free_ms(p_round private.rounds)
returns integer language sql immutable set search_path = '' as $$
  select 3000 * ((p_round.removed is not null)::int + p_round.extra_time::int + p_round.second_chance::int + p_round.revealed::int
                + p_round.hinted::int + (p_round.letter is not null)::int + p_round.rushing::int)
       + 1500 * (p_round.first_choice is not null)::int
       + case p_round.skill when 'trident' then 3000 when 'clover' then -1500 when 'lion' then 1500 when 'magus' then 1500 when 'harlequin' then 1500 when 'ember' then 1500 when 'harvest' then 1500 when 'lantern' then 1500 else 0 end;
$$;

-- Milisegundos de reloj que lleva una pregunta
create or replace function private.word_ms(p_round private.rounds)
returns numeric language sql volatile set search_path = '' as $$
  select extract(epoch from clock_timestamp() - p_round.served_at) * 1000 - private.free_ms(p_round);
$$;

-- ---------- Idiomas ----------
-- Las preguntas se escriben en español e inglés; aquí, sus traducciones a los demás idiomas. El juego dice en cuál juega cada uno
-- con la cabecera x-lang. Quien no tenga traducida una pregunta la recibe en inglés, y siempre le tocan antes las traducidas
create table if not exists private.translations (
  lang        text not null check (lang in ('pt', 'fr', 'zh', 'ja', 'ko')),
  question_id integer not null references private.questions (id) on delete cascade,
  q           text not null,
  options     text[] not null check (cardinality(options) in (1, 4)), -- en el orden de es_options: la correcta va primero
  hint        text,
  primary key (lang, question_id)
);
create table if not exists private.number_translations (
  lang      text not null check (lang in ('pt', 'fr', 'zh', 'ja', 'ko')),
  number_id integer not null references private.numbers (id) on delete cascade,
  q         text not null,
  primary key (lang, number_id)
);
alter table private.translations        enable row level security;
alter table private.number_translations enable row level security;

-- Idioma de quien hace la petición; null si juega en español o en inglés
create or replace function private.lang()
returns text language sql stable set search_path = '' as $$
  select substring(nullif(current_setting('request.headers', true), '')::json ->> 'x-lang' from '^(pt|fr|zh|ja|ko)$');
$$;

-- ---------- Pergamino Roto ----------
-- Hay que escribir la palabra que responde a la pregunta, con fichas de letras. En estas preguntas
-- option_order guarda un solo número, al azar y nunca 0, del que salen las fichas: así todos los
-- jugadores de una sala ven lo mismo, y ninguna opción puede contar como correcta.
create or replace function private.new_salt()
returns smallint[] language sql volatile set search_path = '' as $$
  select array[1 + floor(random() * 32000)]::smallint[];
$$;

create or replace function private.plain(p_word text)
returns text language sql immutable set search_path = '' as $$
  select upper(translate(p_word, 'áéíóúüãñÁÉÍÓÚÜÃàâäçèêëìîïòôöõùûÀÂÄÇÈÊËÌÎÏÒÔÖÕÙÛ', 'aeiouuaÑAEIOUUAaaaceeeiiioooouuAAACEEEIIIOOOOUU'));
$$;

-- Fichas de sobra para mezclar con las de la palabra, según cómo se escriba
create or replace function private.spare_tiles(p_word text)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_word ~ '[가-힣]' then '가나다라마바사아자하고노도로모보소오조호구누두루무부수우주기니디리미비시이지트스드그크프르대해제세'
    when p_word ~ '[ぁ-ん]' then 'あいうえおかきくけこさしすせそたちつてとなにのはひふまみむめもやゆよらりるれろわん'
    when p_word ~ '[ァ-ヶ]' then 'アイウエオカキクケコサシスセソタチツテトナニノハヒフマミムメモヤユヨラリルレロワンー'
    when p_word ~ '[一-龥]' then '大山水火人天地王城花木金石月星马龙海风雨云光明心书门中东南西北小长白黑红国家日田车手目鱼鸟林河江'
    else 'AEIOURSTNLCDMPBGVFHJ' end;
$$;

-- Plata por cada ficha bien puesta: un carácter chino o una sílaba coreana valen por varias letras
create or replace function private.tile_silver(p_word text)
returns integer language sql immutable set search_path = '' as $$
  select case when p_word ~ '[ぁ-んァ-ヶ]' then 1 when p_word ~ '[一-龥]' then 3 when p_word ~ '[가-힣]' then 2 else 1 end;
$$;

-- Casillas que siguen vacías. Al empezar, todas; con el tiempo se descubre hasta la mitad de la
-- palabra, una letra a los 10 segundos y otra cada 4, de derecha a izquierda para no estorbar a
-- quien va escribiendo. El comodín descubre además una.
create or replace function private.blanks(p_word text, p_round private.rounds, p_elapsed numeric)
returns integer[] language sql immutable set search_path = '' as $$
  select array_agg(i order by i) from generate_series(1, length(p_word)
    - greatest(0, least(length(p_word) / 2, floor((p_elapsed - 10000) / 4000) + 1))::integer) as i
  where i is distinct from p_round.letter;
$$;

-- shown: la palabra con «_» en lo que falta; bank: sus letras y algunas de más
create or replace function private.word_json(p_word text, p_alphabet text, p_round private.rounds)
returns jsonb language sql stable set search_path = '' as $$
  with w as (select private.plain(p_word) as word, length(p_word) as n,
    private.blanks(p_word, p_round, coalesce(private.word_ms(p_round), 0)) as b, p_round.option_order[1]::text as salt)
  select jsonb_build_object(
    'shown', (select string_agg(case when i = any (b) then '_' else substr(word, i, 1) end, '' order by i) from generate_series(1, n) as i),
    'bank', (select string_agg(c, '' order by md5(salt || c || i::text)) from (
      select substr(word, i, 1) as c, i from generate_series(1, n) as i
      union all
      (select c, 0 from string_to_table(p_alphabet, null) as c where position(c in word) = 0
       order by md5(salt || 'x' || c) limit case when n < 6 then 8 when n < 9 then 10 else 12 end - n)) t))
  from w;
$$;

create or replace function private.word_answer(p_question integer)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('es', q.es_options[1], 'en', q.en_options[1]) || case when t.lang is null then '{}' else jsonb_build_object(t.lang, t.options[1]) end
  from private.questions q left join private.translations t on t.question_id = q.id and t.lang = private.lang() where q.id = p_question;
$$;

-- La palabra que acertó, en cualquiera de los dos idiomas; null si no es ninguna
create or replace function private.word_hit(p_question integer, p_text text)
returns text language sql stable set search_path = '' as $$
  select w from (select es_options || en_options as list, 1 as i from private.questions where id = p_question
    union all select options, 2 from private.translations where question_id = p_question) x, unnest(x.list) as w
  where private.plain(w) = private.plain(p_text) order by i limit 1;
$$;

-- El comodín destapa la casilla que elige el jugador, si sigue borrada y no es la última
create or replace function private.can_open(p_round private.rounds, p_at integer)
returns boolean language sql volatile set search_path = '' as $$
  select coalesce(bool_or(p_at = any (b) and cardinality(b) > 1), false) from (
    select private.blanks(w, p_round, private.word_ms(p_round)) as b
    from private.questions q left join private.translations t on t.question_id = q.id and t.lang = private.lang(),
      unnest(q.es_options || q.en_options || coalesce(t.options, '{}')) as w where q.id = p_round.question_id) x;
$$;

-- Las cuentas que van a responder las preguntas de esta partida: la suya, la del rival o las del grupo
create or replace function private.players(p_game uuid)
returns table (user_id uuid) language sql stable set search_path = '' as $$
  select x.user_id from (
    select g.user_id from private.games g where g.id = p_game
    union select g.user_id from private.rooms r join private.games g on g.id in (r.host, r.guest)
      where p_game in (r.host, r.guest)
    union select g.user_id from private.team_players me join private.team_players p on p.room_id = me.room_id
      join private.games g on g.id = p.game_id where me.game_id = p_game
    union select d.receiver from private.duels d where d.sender_game = p_game) x
  where x.user_id is not null;
$$;

-- Mientras queden al menos 14 preguntas que nadie de la partida haya visto, sale de esas;
-- después se completa con las que hace más tiempo que vieron
create or replace function private.question_pool(p_game uuid, p_category text)
returns table (id integer, level smallint) language sql volatile set search_path = '' as $$
  with seen as materialized (
    select s.question_id, max(s.at) as at from private.players(p_game) p, private.seen_questions(p.user_id) s group by 1
  ), pool as (
    select q.id, q.level, seen.at, t.lang is null as alien -- sin traducir al idioma de quien juega
    from private.questions_of(p_category) q left join seen on seen.question_id = q.id
    left join private.translations t on t.question_id = q.id and t.lang = (select private.lang())
  ), fit as (
    select * from pool where not alien or (select count(*) from pool where not alien) < 14
  )
  select id, level from fit order by alien, at nulls first, random()
  limit (select greatest(14, count(*)) from fit where at is null);
$$;

create or replace function private.new_order(p_category text)
returns smallint[] language sql volatile set search_path = '' as $$
  select case when p_category like 'words%' then private.new_salt()
    when p_category = 'globe' then '{1,2}'::smallint[] -- dos números, ninguno 0: no hay opciones ni ninguna puede acertar
    else array(select x::smallint from generate_series(0, 3) as x order by random()) end;
$$;

create or replace function private.deal_questions(p_game uuid, p_category text)
returns void language sql volatile set search_path = '' as $$
  -- La última, la de la apuesta, sale de entre las más difíciles
  with pool as materialized (
    select part, q.id, q.level from unnest(private.parts(p_category)) part, private.question_pool(p_game, part) q
  ), hard as (
    select id, part from (select id, part from pool order by level desc, random() limit 8) h
    order by random() limit 1
  ), easy as (
    select id, part, row_number() over (partition by part order by random()) as k
    from pool where id not in (select id from hard)
  )
  insert into private.rounds (game_id, n, question_id, option_order)
  select p_game, row_number() over (order by q.last, random()), q.id, private.new_order(p_category)
  from (select id, false as last from easy
        where k <= private.game_length(p_category) / cardinality(private.parts(p_category)) - (part in (select part from hard))::integer
        union all select id, true from hard) q;
  -- En geografía, dos se responden en el planeta. Nunca la 2 y la 5 (en la arena se elige el golpe), la 3 y la 6 (las del vidente, que tacha opciones) ni la última
  update private.rounds r set question_id = p.id, option_order = private.new_order('globe')
  from (select id, row_number() over (order by random()) as k from private.question_pool(p_game, 'globe')) p,
    (select x.n, row_number() over (order by random()) as k from private.rounds x join private.questions q on q.id = x.question_id
     where x.game_id = p_game and q.category = 'geography' and x.n not in (2, 3, 5, 6, private.game_length(p_category))) s
  where p.k = s.k and s.k <= 2 and r.game_id = p_game and r.n = s.n;
$$;

-- ---------- El planeta ----------
create or replace function private.kilometers(a real[], b real[])
returns integer language sql immutable set search_path = '' as $$
  select round(12742 * asin(least(1, sqrt(sin(radians(b[1] - a[1]) / 2) ^ 2
    + cos(radians(a[1])) * cos(radians(b[1])) * sin(radians(b[2] - a[2]) / 2) ^ 2))))::integer;
$$;
-- 200 puntos a menos de 50 km y cada vez menos cuanto más lejos; a más de 3000, ninguno. Así gana quien más se acerca
create or replace function private.near_points(p_km integer)
returns integer language sql immutable set search_path = '' as $$
  select case when p_km <= 3000 then round(200 * exp(-greatest(0, p_km - 50) / 1200.0))::integer else 0 end;
$$;
-- Lo que señala el jugador, «latitud,longitud»; null si no es un lugar
create or replace function private.read_pin(p_text text)
returns real[] language sql immutable set search_path = '' as $$
  select case when p_text ~ '^-?\d{1,2}(\.\d{1,6})?,-?\d{1,3}(\.\d{1,6})?$' then string_to_array(p_text, ',')::real[] end;
$$;
-- El lugar correcto y lo lejos que quedó el jugador
create or replace function private.place_json(p_round private.rounds)
returns jsonb language sql stable set search_path = '' as $$
  select private.word_answer(id) || jsonb_build_object('at', to_jsonb(spot), 'pin', to_jsonb(p_round.pin), 'km', private.kilometers(p_round.pin, spot))
  from private.questions where id = p_round.question_id and cardinality(p_round.option_order) = 2;
$$;

-- Las mismas preguntas para los dos jugadores de una sala, contando lo que ya vio cada uno
create or replace function private.deal_room(p_host uuid, p_guest uuid, p_category text)
returns void language sql volatile set search_path = '' as $$
  delete from private.rounds where game_id in (p_host, p_guest);
  select private.deal_questions(p_host, p_category);
  insert into private.rounds (game_id, n, question_id, option_order)
  select p_guest, n, question_id, option_order from private.rounds where game_id = p_host;
$$;

-- Las opciones que tapan los espíritus de Jack: hasta que responde, el servidor no las manda
create or replace function private.hide_options(p_question jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_object_agg(key, case when jsonb_typeof(value) = 'object' and value ? 'options' then value || '{"options": ["", "", "", ""]}' else value end) from jsonb_each(p_question);
$$;

-- Pregunta en ambos idiomas, sin la respuesta
create or replace function private.question_json(p_round private.rounds)
returns jsonb language sql stable set search_path = '' as $$
  select case when p_round.haunted then jsonb_build_object('haunted', true) || case when p_round.answered_at is null then private.hide_options(x.question) else x.question end else x.question end from (
  select jsonb_build_object('n', p_round.n, 'strong', coalesce(p_round.strong, false), 'shift', p_round.shift_ms, 'rushed_by', p_round.rushed_by, 'shielded', p_round.shielded,
    'veiled', case when q.category <> 'words' then p_round.veiled end)
  || case when q.category = 'words' then jsonb_build_object(
    'es', private.word_json(q.es_options[1], 'AEIOURSTNLCDMPBGVFHJ', p_round) || jsonb_build_object(
      'q', q.es_q, 'options', '[]'::jsonb, 'hint', case when p_round.hinted or p_round.veiled is not null then q.es_hint end),
    'en', private.word_json(q.en_options[1], 'AEIOURSTNLCDMPBGHFWKY', p_round) || jsonb_build_object(
      'q', q.en_q, 'options', '[]'::jsonb, 'hint', case when p_round.hinted or p_round.veiled is not null then q.en_hint end))
  when q.category = 'globe' then jsonb_build_object('globe', true,
    'es', jsonb_build_object('q', q.es_q, 'options', '[]'::jsonb), 'en', jsonb_build_object('q', q.en_q, 'options', '[]'::jsonb))
  else jsonb_build_object(
    'es', jsonb_build_object('q', q.es_q, 'options',
      (select jsonb_agg(q.es_options[o + 1] order by i) from unnest(p_round.option_order) with ordinality as t(o, i))),
    'en', jsonb_build_object('q', q.en_q, 'options',
      (select jsonb_agg(q.en_options[o + 1] order by i) from unnest(p_round.option_order) with ordinality as t(o, i)))) end
  || coalesce((select jsonb_build_object(t.lang, case when q.category = 'words' then private.word_json(t.options[1], private.spare_tiles(t.options[1]), p_round) || jsonb_build_object(
      'q', t.q, 'options', '[]'::jsonb, 'hint', case when p_round.hinted or p_round.veiled is not null then t.hint end)
    when q.category = 'globe' then jsonb_build_object('q', t.q, 'options', '[]'::jsonb)
    else jsonb_build_object('q', t.q, 'options', (select jsonb_agg(t.options[o + 1] order by i) from unnest(p_round.option_order) with ordinality as x(o, i))) end)
    from private.translations t where t.question_id = q.id and t.lang = private.lang()), '{}') as question
  from private.questions q where q.id = p_round.question_id) x;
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
-- ---------- La arena ----------
-- En los duelos de Trivia, antes de la 2 y la 5 cada jugador elige su golpe: normal, o fuerte, que cambia su pregunta por una de las
-- más difíciles y vale el doble. También en las salas de grupo. Ni en «Pergamino Roto» ni en los torneos sin gladiadores.
create or replace function private.strike_turn(p_category text, p_n integer)
returns boolean language sql immutable set search_path = '' as $$ select p_n in (2, 5) and p_category not like 'words%'; $$;
-- Lo que esperan las salas a que elijan todos
create or replace function private.strike_ms()
returns integer language sql immutable set search_path = '' as $$ select 8000; $$;

-- Las mismas preguntas para otra partida: las que tocaban, aunque quien la jugó eligiera el golpe fuerte
create or replace function private.copy_rounds(p_from uuid, p_to uuid)
returns void language sql volatile set search_path = '' as $$
  insert into private.rounds (game_id, n, question_id, option_order)
  select p_to, n, coalesce(calm_id, question_id), coalesce(calm_order, option_order) from private.rounds where game_id = p_from;
$$;
create or replace function private.strong_blows(p_game uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(n order by n), '[]') from private.rounds where game_id = p_game and strong;
$$;

-- ¿Valen los golpes fuertes y las habilidades? En un torneo lo decide quien lo crea
create or replace function private.with_fighters(p_tournament uuid)
returns boolean language sql stable set search_path = '' as $$
  select p_tournament is null or coalesce((select fighters from private.tournaments where id = p_tournament), false);
$$;

create or replace function public.choose_strike(p_game uuid, p_n integer, p_strong boolean)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  v_room  private.rooms;
  v_team  private.team_rooms;
  v_game  private.games;
  v_round private.rounds;
  v_all   uuid[]; -- las partidas de la sala
  v_new   integer;
begin
  select * into v_room from private.rooms where host = p_game or guest = p_game for update;
  if not found then
    select r.* into v_team from private.team_rooms r join private.team_players p on p.room_id = r.id where p.game_id = p_game for update of r;
  end if;
  v_game := private.own_game(p_game);
  select * into v_round from private.rounds where game_id = p_game and n = p_n;
  if v_round.strong is not null then return v_round.strong; end if; -- ya no se cambia; también cubre un reintento de red
  if p_strong is null or v_round.game_id is null or v_round.served_at is not null or not private.with_fighters(v_game.tournament) or not private.strike_turn(v_game.category, p_n)
     or (case when v_game.in_room then coalesce(v_room.n, v_team.n, 0) <> p_n or clock_timestamp() >= coalesce(v_room.starts_at, v_team.starts_at) - interval '0.7 seconds'
       else exists (select 1 from private.rounds where game_id = p_game and n < p_n and answered_at is null) end) then
    raise exception 'strike_closed';
  end if;
  if p_strong then
    v_all := array(select p_game union select unnest(array[v_room.host, v_room.guest]) union select game_id from private.team_players where room_id = v_team.id);
    -- En una sala de grupo, la misma para todos los que den el golpe fuerte
    select r.question_id into v_new from private.rounds r
    where v_team.id is not null and r.game_id = any (v_all) and r.n = p_n and r.strong and r.calm_id is not null limit 1;
    if v_new is null then
      select h.id into v_new from (
        select p.id from private.questions q, private.question_pool(p_game, case q.category when 'globe' then 'geography' else q.category end) p
        where q.id = v_round.question_id and not exists (select 1 from private.rounds r where r.game_id = any (v_all) and p.id in (r.question_id, r.calm_id))
        order by p.level desc, random() limit 10) h
      order by random() limit 1;
    end if;
  end if;
  update private.rounds set strong = p_strong, calm_id = case when v_new is not null then question_id end, calm_order = case when v_new is not null then option_order end,
    question_id = coalesce(v_new, question_id), option_order = case when v_new is not null then private.new_order(v_game.category) else option_order end
  where game_id = p_game and n = p_n;
  return p_strong;
end $$;

-- El gladiador que lucha por el jugador: su dibujo y su habilidad (public.use_skill). El primero es gratis: León o Tridente
create or replace function public.choose_fighter(p_fighter text)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from private.items where id = 'fighter_' || p_fighter) then raise exception 'bad_fighter'; end if;
  perform private.open_wallet(auth.uid());
  update private.wallets set fighter = p_fighter, owned = case when 'fighter_' || p_fighter = any (owned) then owned else owned || ('fighter_' || p_fighter) end
  where user_id = auth.uid() and ('fighter_' || p_fighter = any (owned)
    or (p_fighter in ('lion', 'trident') and not owned && array['fighter_lion', 'fighter_trident']));
  if not found then raise exception 'not_owned'; end if;
end $$;

-- ---------- Habilidad del gladiador ----------
-- Activas (public.use_skill): cada dos aciertos se pueden usar una vez, hasta dos por duelo de Trivia (Baltasar, una).
--   lion: si acierta esa pregunta, 50 puntos más; si falla, se queda con la mitad. trident: para su reloj 3 segundos.
--   magus: cambia la pregunta por una igual de difícil del tema que elija, con el reloj de nuevo. clover: tacha dos incorrectas.
--   harlequin: 100 puntos más si su rival falla esa pregunta. ember: el doble si acierta en menos de 4 segundos.
--   harvest: si acierta, 20 puntos por cada acierto anterior. lantern: en la pregunta siguiente su rival no ve las opciones.
-- Continuas: actúan solas.
--   mace: en las preguntas del golpe (private.strike_turn), si acierta, suma un tercio más. blades: ahí le quita a su rival un tercio de lo que gana,
--     pero nunca más de lo que lleva: a quien está en 0 no le quita nada, ni se le cobra después.
--   valentine: si aciertan los dos, 30 puntos más; si falla y su rival acierta, le da 15 de los suyos.
--   bloom: por cada acierto seguido desde el segundo, 15, 30, 45… hasta 75. banner: si va perdiendo, la última vale el doble (no la apuesta).
--   vine: si falla la última, solo pierde la mitad de la apuesta. skull: en las preguntas del golpe marca dos respuestas (p_text de public.answer_question).
--   frost: si acierta la del golpe, carbón (dos de cada tres veces: su rival pierde un tercio de lo que lleva, contando esa pregunta) o regalo (lo gana).
-- Lo que depende de su rival se hace según contra quién juegue (private.facing); en una sala, al cerrar la pregunta (private.clash).
-- Los que no tienen un rival enfrente suman algo parecido. En los torneos valen solo si se crearon con gladiadores.
create or replace function private.active_skill(p_kind text)
returns boolean language sql immutable set search_path = '' as $$ select coalesce(p_kind in ('lion', 'trident', 'magus', 'clover', 'harlequin', 'ember', 'harvest', 'lantern'), false); $$;
create or replace function private.skill_uses(p_kind text)
returns integer language sql immutable set search_path = '' as $$ select case p_kind when 'magus' then 1 else 2 end; $$;
create or replace function private.coal()
returns boolean language sql volatile set search_path = '' as $$ select random() < 2 / 3.0; $$;

-- Qué puesto ocupa una partida en la lista de jugadores de su sala de grupo, desde 0
create or replace function private.seat(p_game uuid)
returns integer language sql stable set search_path = '' as $$
  select count(o.game_id)::integer from private.team_players p left join private.team_players o on o.room_id = p.room_id and o.joined_at < p.joined_at where p.game_id = p_game;
$$;

-- Las que ha usado: la última y, en list, todas. Null si ninguna. Lo que quitan los espíritus ya va en los puntos del rival
create or replace function private.skill_json(p_game uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('n', max(n), 'kind', (array_agg(skill order by n desc))[1], 'spared', sum(spared),
    'list', jsonb_agg(jsonb_build_object('n', n, 'kind', skill, 'spared', spared, 'stolen', case when skill = 'lantern' then 0 else stolen end) || case when haunts then '{"haunts": true}'::jsonb else '{}' end
      || case when victim is null then '{}' else jsonb_build_object('victim', private.seat(victim)) end order by n))
  from private.rounds where game_id = p_game and skill is not null having count(*) > 0;
$$;

-- Contra quién juega: 'live', los dos a la vez en una sala; 'past', contra una partida ya jugada; null, sin un rival enfrente
create or replace function private.facing(p_game private.games)
returns text language sql stable set search_path = '' as $$
  select case when p_game.in_room then (select 'live' from private.rooms where p_game.id in (host, guest)) when p_game.rival_points is not null then 'past' end;
$$;

-- Lo que una partida le ha quitado a la de su rival
create or replace function private.stolen(p_game uuid)
returns integer language sql stable set search_path = '' as $$
  select coalesce(sum(stolen), 0)::integer from private.rounds where game_id = p_game;
$$;
-- Lo que le han quitado a esta: su rival o, en una sala de grupo, cualquiera de los otros
create or replace function private.lost(p_game private.games)
returns integer language sql stable set search_path = '' as $$
  select case when p_game.in_room then private.stolen((select case when host = p_game.id then guest else host end from private.rooms where p_game.id in (host, guest)))
      + coalesce((select sum(stolen) from private.rounds where victim = p_game.id), 0)::integer
    else p_game.lost end;
$$;
-- El marcador de un duelo: los puntos de uno, sin lo que le quitó el otro
create or replace function private.duel_score(p_points integer, p_rival uuid)
returns integer language sql stable set search_path = '' as $$ select greatest(0, p_points - private.stolen(p_rival)); $$;
-- El mismo, tras la pregunta p_n
create or replace function private.score_at(p_game uuid, p_rival uuid, p_n integer)
returns integer language sql stable set search_path = '' as $$
  select greatest(0, coalesce((select sum(points + spared) from private.rounds where game_id = p_game and n <= p_n), 0)
    - coalesce((select sum(stolen) from private.rounds where game_id = p_rival and n <= p_n), 0))::integer;
$$;

-- La partida ya jugada de su rival, si fue con estas preguntas: null si se completó con las de otra
create or replace function private.past_game(p_game private.games)
returns uuid language sql stable set search_path = '' as $$
  select id from (select coalesce(p_game.rival_game, (select sender_game from private.duels where receiver_game = p_game.id)) as id) x
  where (select count(*) from private.rounds where game_id = x.id) = cardinality(p_game.rival_points);
$$;
-- Lo que llevaba esa partida tras la pregunta p_n, sin lo que esta le ha quitado
create or replace function private.past_score(p_game private.games, p_n integer)
returns integer language sql stable set search_path = '' as $$
  select greatest(0, coalesce((select sum(x) from unnest(p_game.rival_points[1:p_n]) x), 0)
    + coalesce((select sum(spared) from private.rounds where game_id = private.past_game(p_game) and n <= p_n), 0)
    - coalesce((select sum(stolen) from private.rounds where game_id = p_game.id and skill <> 'lantern'), 0))::integer;
$$;
-- Lo que esa partida le quita a esta en la pregunta p_n, sobre lo que lleva quien juega ahora (p_mine): lo que no tiene no se le quita
create or replace function private.past_theft(p_game private.games, p_n integer, p_mine integer)
returns integer language sql stable set search_path = '' as $$
  select coalesce((select case skill when 'frost' then round(sign(stolen) * p_mine / 3.0) when 'lantern' then 0
      when 'blades' then least(sign(stolen) * round(points / 3.0), p_mine) else stolen end from private.rounds
    where game_id = private.past_game(p_game) and n = p_n), 0)::integer;
$$;

-- Lo que se le quita a una partida ya jugada: su rival no puede apostar lo que pierde, así que su apuesta baja en la misma proporción
create or replace function private.rob(p_game private.games, p_points integer)
returns private.games language plpgsql volatile set search_path = '' as $$
declare
  v_last integer := coalesce(p_game.rival_points[cardinality(p_game.rival_points)], (select points from private.rounds where game_id = p_game.rival_game order by n desc limit 1), 0);
  v_sign integer := case when v_last > 0 then 1 else -1 end;
  v_bet  integer := coalesce(p_game.rival_bet, 0);
  v_base integer := greatest(0, p_game.rival_score - v_sign * v_bet - v_last); -- lo que tenía al apostar
  v_left integer := greatest(0, v_base - p_points);
begin
  v_bet := case when v_bet = 0 then 0 when v_bet >= v_base then v_left else v_bet * v_left / v_base / 10 * 10 end;
  update private.games set rival_bet = v_bet, rival_score = greatest(0, v_left + v_last + v_sign * v_bet) where id = p_game.id returning * into p_game;
  return p_game;
end $$;

-- Los espíritus de Jack tapan las opciones de su rival en la pregunta p_n. Contra una partida ya jugada, si la había acertado
-- solo la conserva una de cada cuatro veces, como quien responde a ciegas; y no habría apostado sin verlas
create or replace function private.haunt(p_game private.games, p_n integer)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_had  integer := p_game.rival_points[p_n];
  v_end  integer := cardinality(p_game.rival_points);
  v_bet  integer := coalesce(p_game.rival_bet, 0) * case when p_game.rival_points[v_end] > 0 then 1 else -1 end;
  v_rest integer := p_game.rival_score - v_bet - (select sum(x) from unnest(p_game.rival_points) x); -- lo que salvó o le quitaron
begin
  update private.rounds set haunts = true where game_id = p_game.id and n = p_n - 1;
  if private.facing(p_game) = 'live' then
    update private.rounds r set haunted = true from private.rooms where p_game.id in (host, guest) and r.game_id = case when host = p_game.id then guest else host end and r.n = p_n;
    return;
  end if;
  if v_had > 0 and random() < 0.75 then
    p_game.rival_points[p_n] := 0;
    if p_game.rival_score is null then -- un reto guardado: se apunta para el resultado (private.settle_duel)
      update private.rounds set stolen = v_had where game_id = p_game.id and n = p_n - 1;
    end if;
  end if;
  if p_n = v_end then v_bet := 0; end if;
  update private.games set rival_points = p_game.rival_points, rival_bet = case when rival_bet is null then null else abs(v_bet) end,
    rival_score = greatest(0, v_rest + v_bet + (select sum(x) from unnest(p_game.rival_points) x)) where id = p_game.id;
end $$;
-- Y al revés: los que soltó en su día quien ya jugó, contra quien juega ahora
create or replace function private.haunt_back(p_from uuid, p_to uuid)
returns void language sql volatile set search_path = '' as $$
  update private.rounds r set haunted = true from private.rounds h
  where h.game_id = p_from and h.haunts and r.game_id = p_to and r.n = h.n + 1 and cardinality(r.option_order) = 4;
$$;

-- Lo que hacen las que dependen de si su rival acertó (p_hit) y de cuánto llevan los dos tras la pregunta
create or replace function private.meet(p_game private.games, p_round private.rounds, p_hit boolean, p_mine integer, p_theirs integer)
returns private.rounds language plpgsql volatile set search_path = '' as $$
declare
  v_kind text := coalesce(p_round.skill, private.fighter(p_game.user_id));
  v_gift integer;
begin
  if p_round.skill = 'harlequin' and not p_hit then
    if p_round.points > 0 then p_round.bonus := 100; else p_round.spared := 100; end if;
  elsif p_round.skill is null and v_kind = 'valentine' and p_hit then
    v_gift := least(15, p_mine);
    if p_round.points > 0 then p_round.bonus := 30; else p_round.spared := -v_gift; p_round.stolen := -v_gift; end if;
    if p_round.points > 0 or v_gift > 0 then p_round.skill := v_kind; end if;
  elsif p_round.skill is null and v_kind = 'blades' and p_round.points > 0 and p_theirs > 0 and private.strike_turn(p_game.category, p_round.n) then
    p_round.skill := v_kind;
    p_round.stolen := least(round(p_round.points / 3.0), p_theirs);
  elsif p_round.skill is null and v_kind = 'frost' and p_round.points > 0 and p_theirs > 1 and private.strike_turn(p_game.category, p_round.n) then
    p_round.skill := v_kind;
    p_round.stolen := round(p_theirs / 3.0) * case when private.coal() then 1 else -1 end;
  end if;
  return p_round;
end $$;

-- Lo que hace la habilidad al responder. p_round ya lleva los puntos de la pregunta; p_elapsed y p_limit, en milisegundos
create or replace function private.apply_skill(p_game private.games, p_round private.rounds, p_elapsed numeric, p_limit integer)
returns private.rounds language plpgsql volatile set search_path = '' as $$
declare
  v_facing text := private.facing(p_game);
  v_points integer := p_round.points;
  v_hit    boolean := p_round.points > 0;
  v_mine   integer := greatest(0, p_game.score - private.lost(p_game)); -- antes de la pregunta
  v_n      integer := p_round.n;
  v_last   boolean := v_n = private.game_length(p_game.category);
  v_blow   boolean := private.strike_turn(p_game.category, v_n);
  v_kind   text := p_round.skill;
  v_rival  uuid;
begin
  if v_kind = 'lion' then
    if v_hit then p_round.bonus := 50;
    else p_round.spared := (100 + 10 * ceil(greatest(0, least(p_limit - p_elapsed, 10000)) / 1000)) / 2; end if;
  elsif v_kind = 'ember' then
    if v_hit and p_elapsed < 4000 then p_round.bonus := v_points; end if;
  elsif v_kind = 'harvest' then
    if v_hit then p_round.bonus := 20 * (select count(*) from private.rounds where game_id = p_game.id and n < v_n and points > 0); end if;
  elsif v_kind in ('harlequin', 'lantern') and v_facing is null then
    if v_hit then p_round.bonus := 50; end if;
  elsif v_kind is null and p_game.category not like 'words%' and private.with_fighters(p_game.tournament) then -- las continuas
    v_kind := private.fighter(p_game.user_id);
    if v_hit and v_blow and (v_kind = 'mace' or (v_kind = 'blades' and v_facing is null and not p_game.in_room)) then p_round.bonus := round(v_points / 3.0);
    elsif v_hit and v_blow and v_kind = 'frost' and v_facing is null then p_round.bonus := case when private.coal() then round(v_points / 2.0) else 0 end;
    elsif v_hit and v_kind = 'valentine' and v_facing is null then p_round.bonus := 10;
    elsif v_hit and v_kind = 'bloom' then
      p_round.bonus := 15 * least(5, v_n - 1 - coalesce((select max(n) from private.rounds where game_id = p_game.id and n < v_n and points = 0), 0));
    elsif v_hit and v_last and v_kind = 'banner' then
      select case when host = p_game.id then guest else host end into v_rival from private.rooms where p_game.id in (host, guest);
      p_round.bonus := case when v_facing is null then round(v_points / 2.0)
        when v_mine < case v_facing when 'live' then private.score_at(v_rival, p_game.id, v_n - 1) else private.past_score(p_game, v_n - 1) end then v_points else 0 end;
    elsif not v_hit and v_last and v_kind = 'vine' then p_round.spared := coalesce(p_game.bet, 0) / 2;
    end if;
    if p_round.bonus <> 0 or p_round.spared <> 0 then p_round.skill := v_kind; end if;
  end if;
  if v_facing = 'past' and p_game.category not like 'words%' then
    p_round := private.meet(p_game, p_round, p_game.rival_points[v_n] > 0, v_mine, private.past_score(p_game, v_n));
  end if;
  return p_round;
end $$;

-- En una sala, al cerrar la pregunta p_n: lo que dependía de la respuesta del otro
create or replace function private.clash(p_host uuid, p_guest uuid, p_n integer)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_games private.games[] := array[(select g from private.games g where id = p_host), (select g from private.games g where id = p_guest)];
  v_old   private.rounds[] := array[(select r from private.rounds r where game_id = p_host and n = p_n), (select r from private.rounds r where game_id = p_guest and n = p_n)];
  v_score integer[] := array[private.score_at(p_host, p_guest, p_n), private.score_at(p_guest, p_host, p_n)];
  v_all   private.rounds[] := '{}';
  v_new   private.rounds;
begin
  if (v_games[1]).category like 'words%' then return; end if;
  for i in 1..2 loop
    v_new := private.meet(v_games[i], v_old[i], (v_old[3 - i]).points > 0, v_score[i], v_score[3 - i]);
    if v_new.skill is null and v_new.points = 0 and p_n = private.game_length((v_games[i]).category) and private.fighter((v_games[i]).user_id) = 'vine' then -- se le acabó el tiempo
      v_new.spared := coalesce((v_games[i]).bet, 0) / 2;
      v_new.skill := case when v_new.spared > 0 then 'vine' end;
    end if;
    v_all := v_all || v_new;
  end loop;
  for i in 1..2 loop
    v_new := v_all[i];
    -- Si el otro regaló puntos en esta misma pregunta, ya no se le pueden quitar esos
    v_new.stolen := least(v_new.stolen, v_score[3 - i] + (v_all[3 - i]).bonus - (v_old[3 - i]).bonus + (v_all[3 - i]).spared - (v_old[3 - i]).spared);
    continue when v_new is not distinct from v_old[i];
    update private.rounds set skill = v_new.skill, points = points + v_new.bonus - bonus, bonus = v_new.bonus, spared = v_new.spared, stolen = v_new.stolen where game_id = v_new.game_id and n = p_n;
    update private.games set score = score + v_new.bonus - (v_old[i]).bonus + v_new.spared - (v_old[i]).spared where id = v_new.game_id;
  end loop;
  update private.games g set lost = private.lost(g) where id in (p_host, p_guest) and finished_at is not null;
end $$;

-- En una sala de grupo, al cerrar la pregunta p_n: cada Gemina que acierta el golpe le quita su tercio al rival que va primero en ese momento,
-- sin dejarlo por debajo de 0. Ella no suma nada
create or replace function private.cleave(p_room uuid, p_n integer)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_thief record;
  v_prey  record;
begin
  for v_thief in
    select r.game_id, r.points, p.team, t.melee
    from private.team_players p join private.team_rooms t on t.id = p.room_id join private.games g on g.id = p.game_id
    join private.rounds r on r.game_id = p.game_id and r.n = p_n
    where p.room_id = p_room and private.strike_turn(t.category, p_n) and r.points > 0 and r.skill is null and private.fighter(g.user_id) = 'blades'
    order by p.joined_at
  loop
    select p.game_id, g.score - private.lost(g) as score into v_prey
    from private.team_players p join private.games g on g.id = p.game_id
    where p.room_id = p_room and p.game_id <> v_thief.game_id and (v_thief.melee or p.team <> v_thief.team)
    order by 2 desc, p.joined_at limit 1;
    if v_prey.score > 0 then
      update private.rounds set skill = 'blades', stolen = least(round(v_thief.points / 3.0), v_prey.score), victim = v_prey.game_id
      where game_id = v_thief.game_id and n = p_n;
    end if;
  end loop;
end $$;

-- p_category: el tema que elige Baltasar
drop function if exists public.use_skill(uuid, integer);
create or replace function public.use_skill(p_game uuid, p_n integer, p_category text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game   private.games;
  v_round  private.rounds;
  v_kind   text;
  v_new    integer;
begin
  perform 1 from private.rooms where p_game in (host, guest) for update; -- antes que la partida, igual que en room_state
  v_game := private.own_game(p_game);
  v_kind := coalesce(private.fighter(v_game.user_id), 'lion');
  select * into v_round from private.rounds where game_id = p_game and n = p_n for update;
  if v_round.skill is null then -- si no, es un reintento de red
    if v_round.game_id is null or v_round.served_at is null or v_round.answered_at is not null or not private.with_fighters(v_game.tournament)
       or cardinality(v_round.option_order) <> 4 or not private.active_skill(v_kind)
       or (select count(skill) >= least(private.skill_uses(v_kind), count(*) filter (where points > 0) / 2) from private.rounds where game_id = p_game) then
      raise exception 'skill_unavailable';
    end if;
    if v_kind = 'magus' then
      if p_category is null or p_category like 'words%' or p_category like '%+%' or p_category = 'globe' then raise exception 'bad_category'; end if;
      select p.id into v_new from private.question_pool(p_game, p_category) p join private.questions q on q.id = p.id and q.category <> 'globe'
      where not exists (select 1 from private.rounds r where p.id in (r.question_id, r.calm_id)
        and r.game_id in (p_game, (select case when host = p_game then guest else host end from private.rooms where p_game in (host, guest))))
      order by abs(p.level - (select level from private.questions where id = v_round.question_id)), random() limit 1;
      if v_new is null then raise exception 'bad_category'; end if;
      update private.rounds set calm_id = coalesce(calm_id, question_id), calm_order = coalesce(calm_order, option_order),
        question_id = v_new, option_order = private.new_order(p_category), served_at = clock_timestamp()
      where game_id = p_game and n = p_n;
    elsif v_kind = 'clover' then
      update private.rounds set removed = array(select (i - 1)::smallint from unnest(option_order) with ordinality as t(o, i) where o <> 0 order by random() limit 2)
      where game_id = p_game and n = p_n;
    elsif v_kind = 'lantern' and private.facing(v_game) is not null then
      -- En la última no queda otra pregunta, y en el planeta no hay opciones que tapar
      if coalesce((select cardinality(option_order) from private.rounds where game_id = p_game and n = p_n + 1), 0) <> 4 then raise exception 'skill_next'; end if;
      perform private.haunt(v_game, p_n + 1);
    end if;
    update private.rounds set skill = v_kind where game_id = p_game and n = p_n returning * into v_round;
    select * into v_game from private.games where id = p_game;
  end if;
  return private.skill_json(p_game) || jsonb_strip_nulls(jsonb_build_object('removed', v_round.removed,
    'question', case when v_round.skill = 'magus' then private.question_json(v_round) end,
    'rival', case when v_round.haunts and v_game.rival_points is not null then jsonb_build_object('points', v_game.rival_points, 'bet', v_game.rival_bet, 'score', v_game.rival_score, 'cut', v_round.stolen) end));
end $$;

create or replace function public.start_game(p_category text, p_code text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_rival private.games;
  v_game  private.games;
begin
  if p_code is not null then
    select * into v_rival from private.games
    where share_code = p_code and category = p_category and finished_at is not null and (ranked or not in_room);
  end if;
  v_game := private.new_game(p_category, v_rival.id is null, false);
  update private.games set rival_game = v_rival.id, rival_score = case when v_rival.id is not null then greatest(0, v_rival.total - v_rival.lost) end, rival_bet = v_rival.bet,
    rival_points = (select array_agg(points order by n) from private.rounds where game_id = v_rival.id)
  where id = v_game.id returning * into v_game;
  if v_rival.id is null then
    perform private.deal_questions(v_game.id, p_category);
  else
    perform private.copy_rounds(v_rival.id, v_game.id);
    perform private.haunt_back(v_rival.id, v_game.id);
  end if;

  return jsonb_build_object('id', v_game.id, 'ranked', v_game.ranked, 'saved', v_game.user_id is not null,
    'rival_score', v_game.rival_score, 'rival_play', case when v_rival.id is not null then private.play_json(v_rival) end,
    'rival_name', (select nickname from private.profiles where user_id = v_rival.user_id and not hidden),
    'rival_frame', (select private.frame(user_id) from private.profiles where user_id = v_rival.user_id and not hidden),
    'rival_shield', (select private.shield(user_id) from private.profiles where user_id = v_rival.user_id and not hidden),
    'rival_avatar', (select private.avatar(user_id) from private.profiles where user_id = v_rival.user_id and not hidden),
    'rival_contact', (select private.contact(user_id) from private.profiles where user_id = v_rival.user_id and not hidden));
end $$;

-- ---------- Pedir la siguiente pregunta ----------
-- El reloj del servidor empieza aquí. Repetir la llamada no lo reinicia.
-- Lo que dura la cuenta atrás de quien no pasa por una sala. La primera pregunta ya viaja con ella, pero su tiempo
-- empieza a contar cuando termina: las funciones que empiezan una partida lo dicen en starts_in
create or replace function private.ready_ms()
returns integer language sql immutable set search_path = '' as $$ select 3000; $$;

create or replace function public.next_question(p_game uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game  private.games := private.own_game(p_game);
  v_round private.rounds;
  v_wait  integer;
begin
  if v_game.in_room then raise exception 'game_not_found'; end if; -- en vivo las reparte la sala
  select * into v_round from private.rounds
  where game_id = p_game and answered_at is null order by n limit 1;
  if not found then raise exception 'game_finished'; end if;
  update private.rounds set served_at = coalesce(served_at, clock_timestamp() + case when n = 1 then private.ready_ms() else 0 end * interval '1 millisecond')
  where game_id = p_game and n = v_round.n returning * into v_round;
  v_wait := greatest(0, round(extract(epoch from v_round.served_at - clock_timestamp()) * 1000));
  return private.question_json(v_round) || jsonb_build_object('starts_in', v_wait);
end $$;

-- ---------- Comodines: cada uno, una vez por partida ----------
--   half:   tacha dos respuestas incorrectas
--   time:   5 segundos más
--   chance: si falla, puede elegir otra opción por la mitad de los puntos
--   hint y letter: solo en «Pergamino Roto», en lugar de half y chance: una pista y una letra
-- Con cuenta se gastan los del inventario; los invitados tienen uno de cada
-- por partida. Al usar uno, el reloj se congela 3 segundos. half y chance no se pueden
-- juntar en la misma pregunta, porque asegurarían el acierto.
drop function if exists public.use_powerup(uuid, integer, text); -- antes de «Pergamino Roto»
-- «Prisa»: el rival empieza la pregunta siguiente con menos tiempo (10 → 6 segundos; 25 → 15 en «Pergamino Roto»; 20 → 12 en el planeta).
-- Entre varios rivales, al que va ganando. p_again: reintento de red, ya se aplicó.
create or replace function private.rush(p_game private.games, p_n integer, p_again boolean)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_target uuid;
  v_name   text;
  v_mine   text;
  v_round  private.rounds;
  v_bet    integer;
  v_spared integer; -- lo que le salvó al rival el Escudo del León, menos lo que le han quitado las Dos Espadas
  v_less   integer := (select case cardinality(option_order) when 1 then 10 when 2 then 8 else 4 end from private.rounds where game_id = p_game.id and n = p_n + 1);
begin
  -- Contra una partida grabada cambia lo que hizo el rival: 4 segundos menos son 40 puntos, o no llegó a tiempo
  if p_game.rival_points is not null and p_game.ranked and not p_game.in_room then
    v_bet := p_game.rival_bet * case when p_game.rival_points[cardinality(p_game.rival_points)] > 0 then 1 else -1 end;
    v_spared := p_game.rival_score - v_bet - (select sum(x) from unnest(p_game.rival_points) x);
    if not p_again then
      p_game.rival_points[p_n + 1] := case when p_game.rival_points[p_n + 1] > 140 then p_game.rival_points[p_n + 1] - 40 else 0 end;
    end if;
    v_bet := p_game.rival_bet * case when p_game.rival_points[cardinality(p_game.rival_points)] > 0 then 1 else -1 end;
    p_game.rival_score := greatest(0, v_bet + v_spared + (select sum(x) from unnest(p_game.rival_points) x));
    update private.games set rival_points = p_game.rival_points, rival_score = p_game.rival_score where id = p_game.id;
    return jsonb_build_object('blocked', false, 'seconds', v_less,
      'rival', jsonb_build_object('points', p_game.rival_points, 'bet_points', v_bet, 'score', p_game.rival_score));
  end if;

  select case when host = p_game.id then guest else host end, case when host = p_game.id then guest_name else host_name end,
    case when host = p_game.id then host_name else guest_name end
  into v_target, v_name, v_mine from private.rooms where p_game.id in (host, guest);
  if not found then
    select o.game_id, o.name, me.name into v_target, v_name, v_mine
    from private.team_players me join private.team_rooms t on t.id = me.room_id
    join private.team_players o on o.room_id = me.room_id and o.game_id <> me.game_id and (t.melee or o.team <> me.team)
    join private.games g on g.id = o.game_id
    join private.rounds r on r.game_id = o.game_id and r.n = p_n + 1
    where me.game_id = p_game.id and (case when p_again then r.rushed_by = me.name else r.rushed_by is null and not o.has_left end)
    order by g.score desc, o.joined_at limit 1;
  end if;
  if not p_again then
    update private.rounds r set rushed_by = v_mine, shielded = coalesce(g.scroll = 'scroll_shield' and cardinality(r.option_order) = 1, false),
      shift_ms = r.shift_ms - case when g.scroll = 'scroll_shield' and cardinality(r.option_order) = 1 then 0 when cardinality(r.option_order) = 1 then 10000 when cardinality(r.option_order) = 2 then 8000 else 4000 end
    from private.games g where g.id = v_target and r.game_id = g.id and r.n = p_n + 1 and r.served_at is null and r.rushed_by is null;
    if not found then raise exception 'powerup_unavailable'; end if;
  end if;
  select * into v_round from private.rounds where game_id = v_target and n = p_n + 1;
  return jsonb_build_object('name', v_name, 'seconds', v_less, 'blocked', coalesce(v_round.shielded, false));
end $$;

-- ¿Valen los comodines también fuera de Conquista y «Pergamino Roto»? En Trivia mandan las habilidades de los gladiadores (como TRIVIA_POWERS, en script.js)
create or replace function private.trivia_powers()
returns boolean language sql immutable set search_path = '' as $$ select false; $$;

create or replace function public.use_powerup(p_game uuid, p_n integer, p_kind text, p_at integer default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game  private.games := private.own_game(p_game);
  v_round private.rounds;
  v_word  boolean;
  v_rush  jsonb;
  v_free  boolean := false; -- no se gasta
  v_last  boolean := p_n = private.game_length(v_game.category);
begin
  if p_kind is null or p_kind not in ('half', 'time', 'chance', 'answer', 'hint', 'letter', 'rush') then raise exception 'bad_powerup'; end if;
  select * into v_round from private.rounds where game_id = p_game and n = p_n;
  if not found or v_round.served_at is null or v_round.answered_at is not null then
    raise exception 'powerup_unavailable';
  end if;
  v_word := cardinality(v_round.option_order) = 1;
  if not (v_word or private.trivia_powers()) or (p_kind = 'half' and v_round.second_chance) or (p_kind = 'chance' and v_round.removed is not null)
     or (p_kind in ('half', 'chance') and cardinality(v_round.option_order) < 4) or (p_kind in ('hint', 'letter') and not v_word)
     or (p_kind = 'letter' and v_round.letter is null and not private.can_open(v_round, p_at))
     or (p_kind = 'answer' and (v_game.user_id is null -- los invitados no tienen de dónde gastarlo
       or v_game.tournament is not null -- hay premio en juego
       or v_round.strong -- el golpe fuerte vale el doble por su riesgo
       -- en todo o nada sería ganar la apuesta sin riesgo
       or (v_last and (v_game.bet is not null or exists (select 1 from private.rooms where p_game in (host, guest)))))) then
    raise exception 'powerup_unavailable';
  end if;
  if exists (select 1 from private.rounds where game_id = p_game and n <> p_n
             and case p_kind when 'half' then removed is not null when 'time' then extra_time
                 when 'chance' then second_chance when 'hint' then hinted when 'letter' then letter is not null
                 when 'rush' then rushing else revealed end) then
    raise exception 'powerup_used';
  end if;
  if p_kind = 'rush' then
    if v_game.user_id is null or v_last then raise exception 'powerup_unavailable'; end if;
    v_rush := private.rush(v_game, p_n, v_round.rushing);
    v_free := (v_rush ->> 'blocked')::boolean;
  end if;
  -- Repetir la llamada (reintento de red) no gasta otro
  if v_game.user_id is not null and not (case p_kind when 'half' then v_round.removed is not null
       when 'time' then v_round.extra_time when 'chance' then v_round.second_chance
       when 'hint' then v_round.hinted when 'letter' then v_round.letter is not null when 'rush' then v_round.rushing or v_free
       else v_round.revealed end) then
    if p_kind = 'rush' then
      update private.wallets set n_rush = n_rush - 1 where user_id = v_game.user_id and n_rush > 0;
      if not found then raise exception 'no_powerups'; end if;
    elsif p_kind = 'answer' then
      update private.wallets set n_answer = n_answer - 1 where user_id = v_game.user_id and n_answer > 0;
      if not found then raise exception 'no_powerups'; end if;
    else
      perform private.spend_powers(v_game.user_id, (p_kind = 'half')::int, (p_kind = 'time')::int, (p_kind = 'chance')::int,
        (p_kind = 'hint')::int, (p_kind = 'letter')::int);
    end if;
  end if;

  update private.rounds set
    extra_time = extra_time or p_kind = 'time',
    second_chance = second_chance or p_kind = 'chance',
    revealed = revealed or p_kind = 'answer',
    hinted = hinted or p_kind = 'hint',
    rushing = rushing or p_kind = 'rush',
    letter = case when p_kind = 'letter' then coalesce(letter, p_at) else letter end,
    removed = case when p_kind = 'half' and removed is null then array(
      select (i - 1)::smallint from unnest(option_order) with ordinality as t(o, i)
      where o <> 0 order by random() limit 2) else removed end
  where game_id = p_game and n = p_n returning * into v_round;
  return jsonb_build_object('removed', v_round.removed,
    'revealed', case when v_round.revealed then array_position(v_round.option_order, 0::smallint) - 1 end,
    'question', case when v_word then private.question_json(v_round) end,
    'word', case when v_word and v_round.revealed then private.word_answer(v_round.question_id) end,
    'place', case when v_round.revealed then private.place_json(v_round) end, 'rush', v_rush);
end $$;

-- Las letras que ya reaparecieron en una pregunta en curso, sea de un duelo o de un modo en
-- solitario. En las salas en vivo llegan con cada consulta de la sala.
create or replace function public.word_letters(p_id uuid, p_n integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_run   private.runs;
  v_round private.rounds;
begin
  select * into v_run from private.runs where id = p_id;
  if found then
    if v_run.user_id is not null and v_run.user_id is distinct from auth.uid() then raise exception 'game_not_found'; end if;
    if v_run.n = p_n and v_run.finished_at is null then v_round := private.run_round(v_run); end if;
  elsif exists (select 1 from private.sieges where id = p_id) then
    select r.* into v_round from private.sieges s, private.siege_round(s) r where s.id = p_id and s.user_id = auth.uid() and s.n = p_n and s.finished_at is null;
  else
    perform private.own_game(p_id);
    select * into v_round from private.rounds where game_id = p_id and n = p_n and served_at is not null;
  end if;
  if v_round.question_id is null then raise exception 'not_served'; end if;
  return private.question_json(v_round);
end $$;

-- ---------- Responder ----------
-- El servidor mide el tiempo. Del que declara el navegador solo se acepta
-- una diferencia de hasta 1,5 s, para compensar conexiones lejanas.
-- p_text: la palabra completa, en «Pergamino Roto». Vacía si pasa; null si se acabó el tiempo. Con Macario (skull), la segunda respuesta que marca.
-- En el planeta, «latitud,longitud» de lo que señaló, aunque sea al acabarse el tiempo: ahí no cuenta la rapidez.
drop function if exists public.answer_question(uuid, integer, integer, integer);
create or replace function public.answer_question(p_game uuid, p_n integer, p_choice integer, p_elapsed_ms integer, p_text text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_game    private.games := private.own_game(p_game);
  v_round   private.rounds;
  v_correct integer;
  v_elapsed numeric;
  v_limit   integer;
  v_coins    integer := 0;
  v_silver   integer := 0;
  v_word     boolean;
  v_globe    boolean;
  v_found    text;
  v_hit      boolean;
  v_flame    integer := 0;
  v_taken    integer := 0; -- lo que le quita una partida ya jugada
  v_shine    integer := case when v_game.scroll = 'scroll_silver' then 2 else 1 end; -- plata ×2
  v_pays     boolean;
begin
  select * into v_round from private.rounds where game_id = p_game and n = p_n;
  if not found or v_round.served_at is null then raise exception 'not_served'; end if;
  v_correct := array_position(v_round.option_order, 0::smallint) - 1;
  v_word := cardinality(v_round.option_order) = 1;
  v_globe := cardinality(v_round.option_order) = 2;

  -- Si ya estaba respondida (reintento de red) se devuelve el mismo resultado
  if v_round.answered_at is null then
    v_limit := private.limit_ms(v_round);
    v_elapsed := greatest(coalesce(p_elapsed_ms, 0), 0,
      extract(epoch from clock_timestamp() - v_round.served_at) * 1000 - 1500 - private.free_ms(v_round));
    if v_globe then
      v_round.pin := private.read_pin(p_text);
      v_round.timed_out := v_round.pin is null or v_elapsed >= v_limit + 1500;
      v_round.points := private.near_points((private.place_json(v_round) ->> 'km')::integer);
    else
      v_round.timed_out := case when v_word then p_text is null else p_choice is null end or v_elapsed >= v_limit;
    end if;
    v_found := case when v_word then private.word_hit(v_round.question_id, p_text) end;
    v_hit := not v_round.timed_out and case when v_word then v_found is not null when v_globe then v_round.points > 0 else p_choice = v_correct end;
    -- Una palabra se puede volver a intentar mientras quede tiempo
    if v_word and not v_hit and not v_round.timed_out and p_text <> '' then return jsonb_build_object('retry', true); end if;

    -- Doble oportunidad: el primer fallo no cierra la pregunta ni revela la correcta.
    -- Repetir la misma opción es un reintento de red, no el segundo intento.
    if v_round.second_chance and not v_round.timed_out and p_choice <> v_correct
       and coalesce(v_round.first_choice, p_choice) = p_choice then
      update private.rounds set first_choice = p_choice where game_id = p_game and n = p_n;
      return jsonb_build_object('retry', true);
    end if;

    if not v_word and not v_globe and p_text ~ '^[0-3]$' and p_text::integer <> p_choice and v_round.skill is null and private.strike_turn(v_game.category, p_n)
       and private.with_fighters(v_game.tournament) and private.fighter(v_game.user_id) = 'skull' then
      v_round.skill := 'skull';
      if p_text::integer = v_correct and not v_round.timed_out then p_choice := v_correct; v_hit := true; end if;
    end if;

    v_round.answered_at := clock_timestamp();
    v_round.choice := case when p_choice between 0 and 3 then p_choice end;
    v_round.points := case when not v_hit then 0 when v_globe then v_round.points
      when v_word then 100 + 10 * ceil(least(v_limit - v_elapsed, 25000) / 2500)
      else (100 + 10 * ceil(least(v_limit - v_elapsed, 10000) / 1000)) / case when v_round.first_choice is null then 1 else 2 end end
      * case when v_round.strong then 2 else 1 end; -- golpe fuerte
    v_round := private.apply_skill(v_game, v_round, v_elapsed, v_limit);
    v_round.points := v_round.points + v_round.bonus;
    -- Pergamino de la Llama, en «Pergamino Roto»: 20 puntos más desde el tercer acierto seguido
    if v_hit and v_word and v_game.scroll = 'scroll_flame' and (
        select count(*) from private.rounds where game_id = p_game and n in (p_n - 1, p_n - 2) and points > 0) = 2 then
      v_flame := 20;
      v_round.points := v_round.points + v_flame;
    end if;
    if v_word and v_hit and not v_round.revealed then
      v_round.letters := cardinality(private.blanks(v_found, v_round, v_elapsed - 1000)) /* lo que tarda en verse una letra */;
      v_round.whole := v_round.letters = length(v_found);
      v_round.letters := v_round.letters * (1 + v_round.whole::integer) * private.tile_silver(v_found);
    end if;

    update private.rounds
    set answered_at = v_round.answered_at, timed_out = v_round.timed_out,
        choice = v_round.choice, pin = v_round.pin, points = v_round.points, skill = v_round.skill, bonus = v_round.bonus, spared = v_round.spared, stolen = v_round.stolen, letters = v_round.letters, whole = v_round.whole
    where game_id = p_game and n = p_n;

    if private.facing(v_game) = 'past' then
      v_taken := private.past_theft(v_game, p_n, greatest(0, v_game.score + v_round.points + v_round.spared - v_game.lost));
    end if;
    update private.games g
    set score = score + v_round.points + v_round.spared,
        lost = case when in_room and p_n = private.game_length(category) then private.lost(g) else lost + v_taken end,
        bet_points = case when p_n < private.game_length(category) then 0 when v_round.points > 0 then coalesce(bet, 0) else -coalesce(bet, 0) end,
        finished_at = case when exists (select 1 from private.rounds where game_id = p_game and answered_at is null)
                      then null else clock_timestamp() end
    where id = p_game returning * into v_game;
    if v_round.stolen <> 0 and v_round.skill <> 'lantern' and v_game.rival_score is not null then v_game := private.rob(v_game, v_round.stolen); end if;

    -- 3 de oro por acierto solo en «Iniciar duelo» y con cuenta. En las salas privadas y
    -- los retos entre amigos se paga al terminar (private.pay_game)
    -- En «Pergamino Roto», la plata es por letra y el oro, como en private.gold_count (en grupo, al terminar)
    v_pays := v_game.ranked and v_game.user_id is not null and not private.in_private_room(p_game);
    if v_round.points > 0 and v_pays then
      v_coins := case when v_word then 1 + 2 * v_round.whole::integer else 3 end;
      perform private.reward(v_game.user_id, v_coins);
      if v_word then
        v_silver := v_round.letters * v_shine;
        perform private.add_silver(v_game.user_id, v_silver);
      end if;
      if v_game.scroll = 'scroll_gold' then -- no se suma al «Doble de monedas», que se guarda para otro día
        update private.wallets set coins = coins + v_coins where user_id = v_game.user_id;
        v_coins := v_coins * 2;
      elsif v_coins > 0 and not v_game.boosted then -- el doble se gasta con el primer acierto de la partida
        update private.wallets set boost = boost - 1 where user_id = v_game.user_id and boost > 0;
        v_game.boosted := found;
        update private.games set boosted = v_game.boosted where id = p_game;
      end if;
      if v_coins > 0 and v_game.boosted then
        update private.wallets set coins = coins + v_coins where user_id = v_game.user_id;
        v_coins := v_coins * 2;
      end if;
    end if;
    if v_pays and v_game.finished_at is not null and private.fortune(p_game) > 0 then
      perform private.add_money(v_game.user_id, 'coins', private.fortune(p_game));
      v_coins := v_coins + private.fortune(p_game);
    end if;
    -- Le ganó a la partida grabada de su rival; si juegan los dos en vivo, se cobra al acabar la sala (public.room_state)
    if v_pays and v_game.finished_at is not null and not v_game.in_room and greatest(0, v_game.total - v_game.lost) > v_game.rival_score then
      perform private.reward(v_game.user_id, private.win_gold());
      v_coins := v_coins + private.win_gold();
    end if;
    if v_game.finished_at is not null and not v_game.in_room then
      perform private.settle_duel(d.id, v_game.score) from private.duels d where d.receiver_game = p_game;
    end if;
  end if;

  return jsonb_build_object('correct', v_correct, 'points', v_round.points, 'bonus', v_round.bonus, 'spared', v_round.spared, 'stolen', case when v_round.skill = 'lantern' then 0 else v_round.stolen end, 'timed_out', v_round.timed_out,
    'second', v_round.first_choice is not null, 'flame', v_flame,
    'word', case when v_word then private.word_answer(v_round.question_id) end,
    'place', private.place_json(v_round), 'rival_pin', case when v_globe then (select to_jsonb(r.pin) from private.rounds r -- contra una partida ya jugada
      where r.game_id in (v_game.rival_game, (select sender_game from private.duels where receiver_game = p_game)) and r.n = p_n and r.question_id = v_round.question_id) end,
    'letters', v_round.letters * v_shine, 'gold', case when v_game.scroll = 'scroll_gold' or v_game.boosted then 6 else 3 end, 'whole', v_round.whole, -- el de una palabra entera
    'letter_silver', v_silver, -- pagada ya; la de las salas va en silver
    'coins', v_coins + case when v_game.in_room then 0 else private.friend_gold(p_game) end,
    'silver', (select silver from private.games where id = p_game),
    'rival', case when v_round.stolen <> 0 and v_round.skill <> 'lantern' and v_game.rival_score is not null then jsonb_build_object('score', v_game.rival_score, 'bet', v_game.rival_bet) end, -- con lo que le quitaron
    'skill', v_round.skill, 'taken', v_taken, 'question', case when v_round.haunted then private.question_json(v_round) end, -- ya sin espíritus
    'score', v_game.total, 'bet_points', v_game.bet_points, 'share_code', case when v_game.finished_at is not null then v_game.share_code end);
end $$;

-- ---------- Guardar una partida jugada como invitado ----------
-- Los comodines usados se descuentan de la cuenta. Así, jugar como invitado
-- no sirve para subir al ranking con comodines gratis sin límite.
create or replace function public.claim_game(p_game uuid)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare
  v_used record;
  v_game private.games;
  v_room private.rooms;
  v_done boolean; -- null: no es de una sala de grupo
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  -- La sala se bloquea antes que la partida, igual que en room_state
  select * into v_room from private.rooms where (host = p_game or guest = p_game) and not open for update;
  update private.games set user_id = auth.uid()
  where id = p_game and user_id is null and ranked and finished_at > now() - interval '1 day' returning * into v_game;
  if not found then return false; end if;
  select count(removed)::int as half, count(*) filter (where extra_time)::int as extra,
         count(*) filter (where second_chance)::int as chance, count(*) filter (where points > 0)::int as hits,
         count(*) filter (where hinted)::int as hint, count(letter)::int as letter
  into v_used from private.rounds where game_id = p_game;
  perform private.spend_powers(auth.uid(), v_used.half, v_used.extra, v_used.chance, v_used.hint, v_used.letter);
  perform private.track(auth.uid(), jsonb_build_object('duels', 1, 'hits', v_used.hits, split_part(v_game.category, '_', 1), v_used.hits,
    'wins', coalesce(greatest(0, v_game.total - v_game.lost) > v_game.rival_score, false)::integer));
  select r.finished into v_done from private.team_rooms r join private.team_players p on p.room_id = r.id where p.game_id = p_game;
  if v_room.id is null and v_done is distinct from false then
    perform private.reward(auth.uid(), case when v_done or v_game.category like 'words%' then private.gold_count(p_game) else 3 * v_used.hits end);
    if v_done or v_game.category like 'words%' then perform private.add_silver(auth.uid(), private.silver_count(p_game)); end if;
  elsif v_room.finished then -- si no, se paga cuando termine la sala
    perform private.pay_duel(p_game, case when v_room.host = p_game then v_room.guest else v_room.host end);
  end if;
  return true;
end $$;

-- ---------- Tienda ----------
-- Artículos y, con cuenta, la billetera. También cuenta los días seguidos:
-- cada 7 se regala un comodín al azar. Los días cambian a las 00:00 UTC.
-- Entrega los regalos que tocan hoy y devuelve los nuevos. p_today solo cambia en las pruebas.
create or replace function private.give_gifts(p_user uuid, p_today date default (now() at time zone 'utc')::date)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_since date := (select (created_at at time zone 'utc')::date from private.profiles where user_id = p_user);
  v_years integer := coalesce(extract(year from age(p_today, v_since))::int, 0);
  v_list  jsonb := '[]'::jsonb;
  v_gift  private.gifts;
begin
  for v_gift in select * from private.gifts
    where to_char(p_today, 'MM-DD') between starts and ends or id = 'answer'
       or (id = 'anniversary' and v_years >= 1 and p_today < v_since + v_years * interval '1 year' + interval '7 days')
  loop
    insert into private.gifts_given (user_id, gift, year) values (p_user, v_gift.id,
      -- los 7 días del aniversario pueden pasar al año siguiente
      case v_gift.id when 'answer' then 0
        when 'anniversary' then extract(year from v_since + v_years * interval '1 year')
        else extract(year from p_today) end)
    on conflict do nothing;
    continue when not found;
    update private.wallets set coins = coins + v_gift.coins, silver = silver + v_gift.silver,
      n_half = n_half + v_gift.n_half, n_time = n_time + v_gift.n_time, n_hint = n_hint + v_gift.n_hint,
      n_answer = n_answer + v_gift.n_answer
    where user_id = p_user;
    v_list := v_list || jsonb_build_object('id', v_gift.id, 'years', v_years, 'coins', v_gift.coins, 'silver', v_gift.silver,
      'powers', jsonb_build_object('half', v_gift.n_half, 'time', v_gift.n_time, 'hint', v_gift.n_hint, 'answer', v_gift.n_answer));
  end loop;
  return v_list;
end $$;

create or replace function public.get_shop()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_today date := (now() at time zone 'utc')::date;
  v_streak integer;
  v_bonus integer := 0;
  v_gifts jsonb := '[]'::jsonb;
  v_saved boolean := false;
begin
  perform private.release_guardians();
  if v_uid is not null then
    perform private.settle_tournaments();
    perform private.open_wallet(v_uid);
    -- Faltó un solo día y lleva un salvador de racha: cuenta como si hubiera entrado
    update private.wallets set saver = saver - 1, last_day = v_today - 1
    where user_id = v_uid and last_day = v_today - 2 and saver > 0 and streak % 7 <> 0;
    v_saved := found;
    update private.wallets set streak = case when last_day = v_today - 1 then streak + 1 else 1 end, last_day = v_today
    where user_id = v_uid and last_day is distinct from v_today returning streak into v_streak;
    if found and v_streak % 7 = 0 then
      v_bonus := 1; -- 1 diamante por cada 7 días seguidos
      update private.wallets set diamonds = diamonds + v_bonus where user_id = v_uid;
    end if;
    v_gifts := private.give_gifts(v_uid);
    perform private.level_up(v_uid);
  end if;
  return jsonb_build_object(
    'items', (select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'coins', coins, 'diamonds', diamonds, 'silver', silver, 'level', level) order by sort) from private.items),
    'packs', (select jsonb_agg(p.diamonds order by p.diamonds) from private.packs p
      where p.stage = 'on' or (p.stage = 'test' and exists (select 1 from private.wallets where user_id = v_uid and (creator or tester)))),
    'rates', (select jsonb_agg(to_jsonb(r) order by r.give, r.get) from private.rates() r),
    'wallet', private.wallet_json(v_uid), 'bonus', v_bonus, 'gifts', v_gifts, 'saved', v_saved,
    'notices', coalesce((select jsonb_agg(jsonb_build_object('notice', id, 'es', es, 'en', en, 'level', level) || coalesce(prize, '{}') order by id)
      from private.notices where user_id = v_uid and read_at is null), '[]'::jsonb),
    'kingdom', (select jsonb_build_object('name', k.title, 'level', private.city_level(k.xp), 'guardian', private.defender(k, k.home), -- ready: por cobrar o cosechar
        'ready', (select count(*) from private.buildings b where b.kingdom = k.id and b.harm is null and b.ready_at <= now())
          + (select count(*) from private.regions g join private.land_rules() r on r.land = g.land where g.kingdom = k.id and g.land <> k.home and g.taken_at <= now() - r.hours * interval '1 hour'),
        'harmed', (select count(*) from private.buildings b where b.kingdom = k.id and b.harm is not null and b.mend_at is null),
        'news', (select count(*) from private.sieges where kingdom = k.id and kind = 'raid' and finished_at > k.seen_at)
          + (select count(*) from private.city_log where kingdom = k.id and created_at > k.seen_at))
      from private.kingdoms k where k.user_id = v_uid),
    'story', (select jsonb_build_object('done', count(*), 'stars', coalesce(sum(stars), 0), 'total', cardinality(private.story_path())) from private.story where user_id = v_uid),
    'minis', (select jsonb_build_object('stars', coalesce(sum(stars), 0), 'total', 3 * private.mini_levels() * 3) from private.minis where user_id = v_uid),
    'mine', (select jsonb_build_object('best', coalesce(max(level), 0), 'pot', max((private.mine_pots())[level]) filter (where state = 'open')) from private.mines where user_id = v_uid),
    'books', (select jsonb_build_object('done', count(*), 'total', 12) from private.plates where user_id = v_uid));
end $$;

create or replace function public.read_notice(p_id bigint)
returns void language sql volatile security definer set search_path = '' as $$
  update private.notices set read_at = now() where id = p_id and user_id = auth.uid() and read_at is null;
$$;

-- Apunta los tutoriales que el jugador ya vio o saltó, para que no se repitan en otro aparato. Nunca baja una versión
create or replace function public.learn(p_lessons jsonb)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if jsonb_typeof(p_lessons) is distinct from 'object' or octet_length(p_lessons::text) > 400 then raise exception 'bad_lessons'; end if;
  perform private.open_wallet(v_uid);
  update private.wallets w set lessons = w.lessons || coalesce((
    select jsonb_object_agg(key, greatest(value::integer, (w.lessons ->> key)::integer)) from jsonb_each_text(p_lessons)
    where key ~ '^[a-z]{1,12}$' and value ~ '^[1-9][0-9]{0,8}$'), '{}')
  where user_id = v_uid and (select count(*) from jsonb_object_keys(w.lessons)) < 40;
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
  if p_item in ('fighter_lion', 'fighter_trident') and not exists (select 1 from private.wallets where user_id = v_uid and owned && array['fighter_lion', 'fighter_trident']) then
    v_price := 0; -- el primero es gratis (public.choose_fighter)
  end if;
  -- El cambio de nombre se paga en set_nickname, junto con el nombre nuevo
  if v_price is null or v_item.kind = 'name' then raise exception 'not_for_sale'; end if;
  if private.level_reached(v_uid) < v_item.level then raise exception 'level_low'; end if;
  perform private.open_wallet(v_uid);
  if exists (select 1 from private.wallets where user_id = v_uid and p_item = any (owned)) then
    raise exception 'already_owned';
  end if;

  update private.wallets set
    coins = coins - case when p_currency = 'coins' then v_price else 0 end,
    diamonds = diamonds - case when p_currency = 'diamonds' then v_price else 0 end,
    silver = silver - case when p_currency = 'silver' then v_price else 0 end,
    n_half = n_half + v_item.n_half, n_time = n_time + v_item.n_time, n_chance = n_chance + v_item.n_chance,
    n_answer = n_answer + v_item.n_answer, n_hint = n_hint + v_item.n_hint, n_letter = n_letter + v_item.n_letter, n_rush = n_rush + v_item.n_rush,
    n_spy = n_spy + v_item.n_spy, n_wings = n_wings + v_item.n_wings, n_topic = n_topic + v_item.n_topic, n_fort = n_fort + v_item.n_fort,
    bag = case when v_item.kind = 'supply' then bag || jsonb_build_object(p_item, coalesce((bag ->> p_item)::integer, 0) + 1) else bag end,
    boost = boost + v_item.n_boost, saver = saver + v_item.n_saver,
    owned = case when v_item.kind in ('power', 'extra', 'supply') then owned else owned || p_item end,
    title = case when v_item.kind = 'title' then p_item else title end,
    frame = case when v_item.kind = 'frame' then p_item else frame end,
    avatar = case when v_item.kind = 'avatar' then p_item else avatar end,
    theme = case when v_item.kind = 'theme' then p_item else theme end,
    effect = case when v_item.kind = 'effect' then p_item else effect end,
    scroll = case when v_item.kind = 'scroll' then p_item else scroll end,
    shield = case when v_item.kind = 'shield' then p_item else shield end,
    fighter = case when v_item.kind = 'fighter' then substr(p_item, 9) else fighter end
  where user_id = v_uid and not (p_item = any (owned))
    and case p_currency when 'coins' then coins when 'silver' then silver else diamonds end >= v_price;
  if not found then raise exception 'not_enough'; end if;
  if v_item.kind = 'guardian' then perform private.post_guardian(v_uid, p_item); end if;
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
    frame = case when v_kind = 'frame' then nullif(p_item, frame) else frame end,
    avatar = case when v_kind = 'avatar' then nullif(p_item, avatar) else avatar end,
    theme = case when v_kind = 'theme' then nullif(p_item, theme) else theme end,
    effect = case when v_kind = 'effect' then nullif(p_item, effect) else effect end,
    scroll = case when v_kind = 'scroll' then nullif(p_item, scroll) else scroll end,
    shield = case when v_kind = 'shield' then nullif(p_item, shield) else shield end,
    fighter = case when v_kind = 'fighter' then substr(p_item, 9) else fighter end -- no se quita: siempre lucha alguno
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
  if v_name is null then
    v_name := private.clean_name(p_name);
    if char_length(v_name) not between 1 and 10 then raise exception 'nickname_length'; end if;
  end if;
  return v_name;
end $$;

create or replace function public.create_room(p_category text, p_name text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text := private.player_name(p_name);
  v_game private.games := private.new_game(p_category, true, true);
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
  from private.rooms where code = p_code and guest is null and not open and created_at > now() - interval '2 hours';
$$;

create or replace function public.join_room(p_code text, p_name text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text := private.player_name(p_name);
  v_room private.rooms;
  v_game private.games;
begin
  select * into v_room from private.rooms
  where code = p_code and guest is null and not open and created_at > now() - interval '2 hours' for update;
  if not found then raise exception 'room_unavailable'; end if;
  v_game := private.new_game(v_room.category, true, true);
  update private.rooms set guest = v_game.id, guest_name = v_name, guest_seen = clock_timestamp() where id = v_room.id;
  perform private.deal_room(v_room.host, v_game.id, v_room.category);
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
  with closed as (
    update private.rounds set answered_at = clock_timestamp(), timed_out = true, spared = case when skill = 'lion' then 50 else 0 end
    where game_id = p_game and n = p_n and answered_at is null returning spared)
  update private.games set score = score + closed.spared from closed where id = p_game and closed.spared > 0;
  update private.games g set finished_at = clock_timestamp(), lost = private.lost(g),
    bet_points = coalesce(bet, 0) * case when exists (
      select 1 from private.rounds where game_id = p_game and n = p_n and points > 0) then 1 else -1 end
  where id = p_game and p_n = private.game_length(category);
$$;

-- Aciertos (true/false) de las preguntas ya respondidas
create or replace function private.in_private_room(p_game uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from private.rooms where (host = p_game or guest = p_game) and not open)
      or exists (select 1 from private.team_players where game_id = p_game);
$$;

create or replace function private.hits(p_game uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(points > 0 order by n), '[]'::jsonb)
  from private.rounds where game_id = p_game and answered_at is not null;
$$;

-- Lo que un jugador ve de su propia partida en una sala
create or replace function private.me_json(p_game private.games, p_round private.rounds, p_now timestamptz)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'score', greatest(0, p_game.total - private.lost(p_game)), 'total', p_game.total, 'lost', private.lost(p_game), 'scroll', p_game.scroll, 'bet', p_game.bet, 'bet_points', p_game.bet_points,
    'hits', private.hits(p_game.id), 'silver', p_game.silver, 'coins', private.friend_gold(p_game.id),
    'answered', p_round.answered_at is not null, 'choice', p_round.choice, 'points', p_round.points,
    'skill', private.skill_json(p_game.id), 'bonus', p_round.bonus, 'spared', p_round.spared, 'stolen', p_round.stolen,
    'haunted', p_round.haunted, 'timed_out', p_round.timed_out, 'removed', p_round.removed, 'extra_time', p_round.extra_time,
    'second_chance', p_round.second_chance, 'first_choice', p_round.first_choice, 'second', p_round.first_choice is not null,
    'revealed', case when p_round.revealed then array_position(p_round.option_order, 0::smallint) - 1 end,
    'elapsed', greatest(0, round(extract(epoch from p_now - p_round.served_at) * 1000) - private.free_ms(p_round)),
    'correct', case when p_round.answered_at is not null then array_position(p_round.option_order, 0::smallint) - 1 end,
    'word', case when p_round.revealed or p_round.answered_at is not null then
      case when cardinality(p_round.option_order) = 1 then private.word_answer(p_round.question_id) end end,
    'place', case when p_round.revealed or p_round.answered_at is not null then private.place_json(p_round) end,
    'used', (select jsonb_build_object('hint', coalesce(bool_or(hinted), false), 'letter', coalesce(bool_or(letter is not null), false), 'half', coalesce(bool_or(removed is not null), false),
               'time', coalesce(bool_or(extra_time), false), 'chance', coalesce(bool_or(second_chance), false),
               'answer', coalesce(bool_or(revealed), false), 'rush', coalesce(bool_or(rushing), false))
             from private.rounds where game_id = p_game.id));
$$;

-- ---------- Reacciones ----------
-- La última de un jugador, mientras sea reciente. «at» la distingue de la anterior.
create or replace function private.emote_json(p_game private.games)
returns jsonb language sql volatile set search_path = '' as $$
  select case when (p_game).emote_at > clock_timestamp() - interval '6 seconds' then
    jsonb_build_object('id', (p_game).emote, 'at', (extract(epoch from (p_game).emote_at) * 1000000)::bigint::text) end;
$$;

create or replace function public.send_emote(p_game uuid, p_emote text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_game private.games := private.own_game(p_game);
begin
  if not exists (select 1 from private.rooms where p_game in (host, guest))
     and not exists (select 1 from private.team_players where game_id = p_game) then
    raise exception 'room_not_found';
  end if;
  if coalesce(p_emote, '') not in ('emote_laugh', 'emote_cry', 'emote_angry', 'emote_well') and not exists (
      select 1 from private.wallets w join private.items i on i.id = any (w.owned)
      where w.user_id = v_game.user_id and i.id = p_emote and i.kind = 'emote') then
    raise exception 'not_owned';
  end if;
  -- Como mucho una cada segundo y medio; las de más se ignoran
  update private.games set emote = p_emote, emote_at = clock_timestamp()
  where id = p_game and (emote_at is null or emote_at < clock_timestamp() - interval '1.5 seconds');
end $$;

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
  v_reveal  constant interval := '2.5 seconds'; -- lo que se ven las apuestas antes de la última pregunta
  v_breath  constant interval := '1.2 seconds'; -- pausa entre preguntas
  v_last    integer;
begin
  -- Se bloquea primero la sala para que los dos jugadores no se crucen
  select * into v_room from private.rooms where host = p_game or guest = p_game for update;
  if not found then raise exception 'room_not_found'; end if;
  v_me := private.own_game(p_game);
  v_last := private.game_length(v_room.category);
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
      if v_room.n = v_last and v_now < v_room.starts_at - v_reveal then
        -- Si ya apostaron los dos, no se espera más
        if not exists (select 1 from private.games where id in (v_room.host, v_room.guest) and bet is null) then
          v_room.starts_at := v_now + v_reveal;
        end if;
      elsif private.strike_turn(v_room.category, v_room.n) and v_now < v_room.starts_at - v_breath then
        -- Ni si los dos eligieron su golpe
        if not exists (select 1 from private.rounds where game_id in (v_room.host, v_room.guest) and n = v_room.n and strong is null) then
          v_room.starts_at := v_now + v_breath;
        end if;
      elsif v_now >= v_room.starts_at
         and private.round_done(v_room.host, v_room.n, v_room.starts_at, v_room.host_seen)
         and private.round_done(v_room.guest, v_room.n, v_room.starts_at, v_room.guest_seen) then
        perform private.close_round(v_room.host, v_room.n);
        perform private.close_round(v_room.guest, v_room.n);
        perform private.clash(v_room.host, v_room.guest, v_room.n);
        v_room.closed_at := v_now;
      end if;
    elsif v_now >= v_room.closed_at + interval '3 seconds' then
      if v_room.n = v_last then
        v_room.finished := true;
        if not v_room.open then -- con rival al azar, el oro va en cada acierto y por ganar
          perform private.tally(h.user_id, private.duel_score(h.total, g.id), g.user_id, private.duel_score(g.total, h.id))
          from private.games h, private.games g where h.id = v_room.host and g.id = v_room.guest;
          perform private.pay_duel(v_room.host, v_room.guest);
          perform private.pay_duel(v_room.guest, v_room.host);
        else
          perform private.track(a.user_id, case when private.duel_score(a.total, b.id) > private.duel_score(b.total, a.id) then '{"wins": 1, "streak": 1}'::jsonb else '{"streak": -1}' end)
          from private.games a, private.games b
          where (a.id, b.id) in ((v_room.host, v_room.guest), (v_room.guest, v_room.host)) and private.duel_score(a.total, b.id) <> private.duel_score(b.total, a.id);
          perform private.reward(a.user_id, private.win_gold()) from private.games a, private.games b where a.user_id is not null
            and (a.id, b.id) in ((v_room.host, v_room.guest), (v_room.guest, v_room.host)) and private.duel_score(a.total, b.id) > private.duel_score(b.total, a.id);
        end if;
      else
        v_room.n := v_room.n + 1;
        v_room.starts_at := v_now + v_breath + case when private.strike_turn(v_room.category, v_room.n) then private.strike_ms() else 0 end * interval '1 millisecond';
        v_room.closed_at := null;
        if v_room.n = v_last then -- hora de apostar; sin puntos no hay nada que elegir
          update private.games g set bet = 0 where id in (v_room.host, v_room.guest) and score <= private.lost(g);
          if exists (select 1 from private.games where id in (v_room.host, v_room.guest) and bet is null) then
            v_room.starts_at := v_now + interval '9 seconds' + v_reveal;
          end if;
        end if;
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
    'open', v_room.open, 'waited', round(extract(epoch from v_now - v_room.created_at) * 1000),
    'invited', case when v_room.guest is null then (
      select jsonb_build_object('name', p.nickname, 'code', p.code, 'avatar', private.avatar(p.user_id),
               'frame', private.frame(p.user_id), 'shield', private.shield(p.user_id), 'total', private.points(p.user_id), 'declined', d.declined)
      from private.duels d join private.profiles p on p.user_id = d.receiver where d.room_id = v_room.id limit 1) end,
    'chat', private.chat_json(p_game),
    'starts_in', greatest(0, round(extract(epoch from v_room.starts_at - v_now) * 1000)),
    -- Para una página abierta con la versión anterior es solo una cuenta atrás más larga
    'bet', case when v_room.n = v_last and v_now < v_room.starts_at - v_reveal then jsonb_build_object(
      'left', round(extract(epoch from v_room.starts_at - v_reveal - v_now) * 1000), 'rival', v_rival.bet is not null) end,
    'strike', case when v_phase = 'countdown' and private.strike_turn(v_room.category, v_room.n) and v_now < v_room.starts_at - v_breath then jsonb_build_object(
      'left', round(extract(epoch from v_room.starts_at - v_breath - v_now) * 1000), 'mine', v_mine.strong, 'rival', v_other.strong is not null) end,
    'question', case when v_phase in ('question', 'reveal') then private.question_json(v_mine) end,
    'me', jsonb_build_object(
      'name', case when v_is_host then v_room.host_name else v_room.guest_name end,
      'avatar', private.avatar(v_me.user_id), 'frame', private.frame(v_me.user_id), 'shield', private.shield(v_me.user_id),
      'rematch', case when v_is_host then v_room.host_rematch else v_room.guest_rematch end) || private.me_json(v_me, v_mine, v_now)
      || case when v_room.open and v_room.finished and v_me.user_id is not null and private.duel_score(v_me.total, v_rival.id) > private.duel_score(v_rival.total, p_game)
        then jsonb_build_object('coins', private.win_gold()) else '{}' end,
    'rival', case when v_rival.id is not null then jsonb_build_object(
      'name', case when v_is_host then v_room.guest_name else v_room.host_name end,
      'avatar', private.avatar(v_rival.user_id), 'frame', private.frame(v_rival.user_id), 'shield', private.shield(v_rival.user_id),
      'contact', private.contact(v_rival.user_id), 'online', v_seen > v_now - interval '8 seconds', 'emote', private.emote_json(v_rival),
      'total', case when v_room.n < 2 and v_phase in ('lobby', 'countdown') and v_rival.user_id is not null then private.points(v_rival.user_id) end, -- solo se ve en la sala
      'score', private.duel_score(v_rival.total, p_game), 'scroll', v_rival.scroll, 'hits', private.hits(v_rival.id),
      -- Su apuesta se ve cuando ya nadie puede cambiar la suya
      'bet', case when v_room.n = v_last and v_now >= v_room.starts_at - v_reveal then coalesce(v_rival.bet, 0) end,
      'answered', v_other.answered_at is not null, 'points', v_other.points, 'stolen', v_other.stolen, 'haunted', v_other.haunted,
      'strong', v_phase in ('question', 'reveal') and coalesce(v_other.strong, false), 'fighter', private.fighter(v_rival.user_id), 'skill', private.skill_json(v_rival.id),
      -- Qué eligió el rival solo se ve después de responder, si era la misma pregunta
      'choice', case when v_mine.answered_at is not null and v_other.question_id = v_mine.question_id then v_other.choice end,
      'pin', case when v_mine.answered_at is not null then to_jsonb(v_other.pin) end,
      'rematch', case when v_is_host then v_room.guest_rematch else v_room.host_rematch end) end);
end $$;

-- Apuesta una parte de los puntos (0, 25, 50 o 100 %) en la última pregunta
create or replace function public.place_bet(p_game uuid, p_share integer)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare
  v_room private.rooms;
  v_game private.games;
  v_last integer;
  v_mine integer;
begin
  if p_share is null or p_share not in (0, 25, 50, 100) then raise exception 'bad_bet'; end if;
  select * into v_room from private.rooms where host = p_game or guest = p_game for update;
  v_game := private.own_game(p_game);
  v_last := private.game_length(v_game.category);
  if v_game.bet is not null then return v_game.bet; end if; -- ya no se cambia; también cubre un reintento de red
  if v_game.in_room then
    if v_room.id is null or v_room.n <> v_last or clock_timestamp() >= v_room.starts_at - interval '2.5 seconds' then
      raise exception 'bet_closed';
    end if;
  elsif not v_game.ranked or v_game.tournament is not null
     or (select count(*) from private.rounds where game_id = p_game and answered_at is not null) <> v_last - 1
     or exists (select 1 from private.rounds where game_id = p_game and n = v_last and served_at is not null) then
    raise exception 'bet_closed'; -- la última pregunta ya se vio
  end if;
  v_mine := greatest(0, v_game.score - private.lost(v_game)); -- lo que ve en su marcador
  update private.games set bet = case p_share when 100 then v_mine else v_mine * p_share / 1000 * 10 end
  where id = p_game returning * into v_game;
  return v_game.bet;
end $$;

create or replace function public.room_rematch(p_game uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_room private.rooms;
  v_id   uuid;
  v_old  uuid;
begin
  select * into v_room from private.rooms where (host = p_game or guest = p_game) and finished and not open for update;
  if not found then raise exception 'room_not_found'; end if;
  perform private.own_game(p_game);
  v_room.host_rematch := v_room.host_rematch or v_room.host = p_game;
  v_room.guest_rematch := v_room.guest_rematch or v_room.guest = p_game;
  if v_room.host_rematch and v_room.guest_rematch then
    -- La partida que termina se guarda aparte: cuenta para el ranking
    foreach v_id in array array[v_room.host, v_room.guest] loop
      insert into private.games (user_id, category, ranked, score, lost, bet, bet_points, created_at, finished_at, rival_game)
      select user_id, category, ranked, score, lost, bet, bet_points, created_at, finished_at, v_old
      from private.games where id = v_id and user_id is not null and score > 0 returning id into v_old;
      if found then update private.rounds set game_id = v_old where game_id = v_id; end if;
    end loop;
    update private.games g set score = 0, lost = 0, bet = null, bet_points = 0, silver = 0, finished_at = null, created_at = now(),
      scroll = (select scroll from private.wallets w where w.user_id = g.user_id)
    where id in (v_room.host, v_room.guest);
    perform private.deal_room(v_room.host, v_room.guest, v_room.category);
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
-- El primer nombre de usuario es gratis; cada cambio cuesta lo que marca la tienda.
create or replace function public.get_profile()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nickname', nickname) from private.profiles where user_id = auth.uid();
$$;
drop function if exists private.next_nickname_change(timestamptz);

-- p_currency: con qué se paga el cambio ('coins', 'silver' o 'diamonds')
drop function if exists public.set_nickname(text);
create or replace function public.set_nickname(p_nickname text, p_currency text default null)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_name  text := private.clean_name(p_nickname);
  v_old   private.profiles;
  v_price integer;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if char_length(v_name) not between 2 and 10 then raise exception 'nickname_length'; end if;

  select * into v_old from private.profiles where user_id = v_uid for update;
  if not found then
    insert into private.profiles (user_id, nickname) values (v_uid, v_name);
  elsif v_old.nickname <> v_name then
    select case p_currency when 'coins' then coins when 'silver' then silver when 'diamonds' then diamonds end
    into v_price from private.items where id = 'rename';
    if v_price is null then raise exception 'nickname_price'; end if;
    -- Si el nombre está ocupado, el error deshace también el cobro
    update private.profiles set nickname = v_name, nickname_changed_at = now() where user_id = v_uid;
    perform private.open_wallet(v_uid);
    update private.wallets set
      coins = coins - case when p_currency = 'coins' then v_price else 0 end,
      silver = silver - case when p_currency = 'silver' then v_price else 0 end,
      diamonds = diamonds - case when p_currency = 'diamonds' then v_price else 0 end
    where user_id = v_uid and case p_currency when 'coins' then coins when 'silver' then silver else diamonds end >= v_price;
    if not found then raise exception 'not_enough'; end if;
  end if;
  return v_name;
exception when unique_violation then raise exception 'nickname_taken';
end $$;

create or replace function public.delete_account()
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  update private.realm_players set name = null where user_id = auth.uid(); -- en «Conquista», su puesto pasa a un guardia
  delete from auth.users where id = auth.uid(); -- borra en cascada perfil y partidas
end $$;

-- Preguntas para jugar sin internet: las mismas hasta que el juego pide otras porque ya se gastaron
create or replace function public.offline_pack(p_new boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_pack private.offline_packs;
  v_ids  integer[];
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  select * into v_pack from private.offline_packs where user_id = v_uid for update;
  if not found or (p_new and v_pack.made_at < now() - interval '2 days') then
    select array_agg(id) into v_ids from (
      select q.id, q.category, q.level, row_number() over (partition by q.category, q.theme, q.level order by s.at nulls first, random()) as i
      from private.questions q left join private.seen_questions(v_uid) s on s.question_id = q.id
      where q.active and q.category not in ('elder', 'globe')) x
    where i <= case
      when category = 'words' then (array[4, 4, 2])[level]
      when category in ('argentina', 'brazil', 'chile', 'colombia', 'cuba', 'ecuador', 'mexico', 'morocco', 'peru', 'spain', 'usa', 'venezuela') then (array[4, 6, 4])[level]
      else (array[8, 10, 6])[level] end;
    insert into private.offline_packs as p (user_id, questions) values (v_uid, v_ids)
    on conflict (user_id) do update set made_at = now(), before = p.questions, questions = excluded.questions
    returning * into v_pack;
  end if;
  return jsonb_build_object('at', round(extract(epoch from v_pack.made_at)), 'lang', private.lang(), 'list', (
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('i', q.id, 'c', case when q.category = 'words' then 'words_' || q.theme else q.category end, 'l', q.level,
        'es', jsonb_build_object('q', q.es_q, 'o', q.es_options, 'h', case when q.category = 'words' then q.es_hint end),
        'en', jsonb_build_object('q', q.en_q, 'o', q.en_options, 'h', case when q.category = 'words' then q.en_hint end))
      || case when t.lang is null then '{}' else jsonb_build_object(t.lang,
        jsonb_build_object('q', t.q, 'o', t.options, 'h', case when q.category = 'words' then t.hint end)) end))
    from private.questions q left join private.translations t on t.question_id = q.id and t.lang = private.lang()
    where q.id = any (v_pack.questions) and q.active));
end $$;

-- ---------- Compra de diamantes ----------
-- Solo la llama supabase/functions/comprar, después de comprobar la firma de Google
create or replace function public.credit_purchase(p_token text, p_order text, p_product text, p_quantity integer, p_user uuid)
returns integer language plpgsql volatile security definer set search_path = '' as $$
declare v_diamonds integer;
begin
  select diamonds * p_quantity into v_diamonds from private.packs where id = p_product;
  if v_diamonds is null or p_quantity < 1 or coalesce(p_token, '') = '' then raise exception 'bad_pack'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'unknown_user'; end if;
  insert into private.purchases (token, order_id, product, diamonds, user_id)
  values (p_token, p_order, p_product, v_diamonds, p_user) on conflict do nothing;
  if found then
    perform private.open_wallet(p_user);
    update private.wallets set diamonds = diamonds + v_diamonds where user_id = p_user;
  end if;
  return v_diamonds;
end $$;
revoke execute on function public.credit_purchase(text, text, text, integer, uuid) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.credit_purchase(text, text, text, integer, uuid) to service_role;
  end if;
end $$;

-- ---------- Modos en solitario ----------
-- Supervivencia: 10 segundos por pregunta, cada vez más difíciles; el primer error termina.
-- Contrarreloj: 60 segundos en total; cada acierto suma 2 y cada fallo resta 3.
-- Con palabras («Pergamino Roto») son 25 segundos y cada acierto suma 8; tienen sus propios récords.
-- La pregunta en curso, como si fuera de un duelo
create or replace function private.run_round(p_run private.runs)
returns private.rounds language sql stable set search_path = '' as $$
  select jsonb_populate_record(null::private.rounds, jsonb_build_object(
    'n', p_run.n, 'question_id', p_run.asked[cardinality(p_run.asked)], 'option_order', p_run.option_order,
    'served_at', p_run.served_at, 'extra_time', false, 'second_chance', false, 'revealed', false,
    'rushing', false, 'shift_ms', 0,
    'hinted', p_run.hint_n is not distinct from p_run.n, 'letter', case when p_run.letter_n = p_run.n then p_run.letter_at end));
$$;

create or replace function private.new_run(p_user uuid, p_mode text, p_words boolean)
returns private.runs language sql volatile set search_path = '' as $$
  insert into private.runs (user_id, mode, words, left_ms)
  values (p_user, p_mode, p_words, case when p_mode = 'sprint' then 60000 when p_words then 25000 else 10000 end) returning *;
$$;

create or replace function private.next_run_question(p_run uuid, p_pause_ms integer)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_run      private.runs;
  v_question integer;
  v_seat     private.team_players;
  v_users    uuid[];
begin
  select * into v_run from private.runs where id = p_run;
  v_users := array[v_run.user_id];
  -- En una carrera salen las mismas para todos y en el mismo orden: la elige quien llega primero a ese puesto
  select * into v_seat from private.team_players where run = p_run;
  if found then
    select asked[v_run.n + 1] into v_question from private.team_rooms where id = v_seat.room_id for update;
    v_users := array(select user_id from private.players(v_seat.game_id));
  end if;
  if v_question is null then
    select id into v_question from private.questions q
    left join (select x.question_id, max(x.at) as at from unnest(v_users) u, private.seen_questions(u) x group by 1) s on s.question_id = q.id
    left join private.translations t on t.question_id = q.id and t.lang = private.lang()
    where active and (category = 'words') = v_run.words and category not in ('elder', 'globe') and id <> all (v_run.asked)
    order by t.lang is null, case when v_run.mode = 'survival'
               then abs(level - case when v_run.n < 10 then 1 when v_run.n < 25 then 2 else 3 end) else 0 end,
      -- Primero las que nunca vio y luego las que hace más tiempo que vio, en cualquier modo de juego
      s.at nulls first, random()
    limit 1;
    if not found then return null; end if; -- ya respondió todas
    update private.team_rooms set asked = asked || v_question where id = v_seat.room_id;
  end if;
  update private.runs set n = n + 1, asked = asked || v_question,
    option_order = case when words then private.new_salt() else array(select x from generate_series(0, 3) as x order by random()) end,
    served_at = clock_timestamp() + p_pause_ms * interval '1 millisecond' -- mientras ve si acertó
  where id = p_run returning * into v_run;
  return private.question_json(private.run_round(v_run));
end $$;

create or replace function private.record(p_mode text)
returns integer language sql stable set search_path = '' as $$
  select coalesce((select score from private.records where user_id = auth.uid() and mode = p_mode), 0);
$$;

create or replace function public.get_records()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('survival', private.record('survival'), 'sprint', private.record('sprint'),
    'survival_words', private.record('survival_words'), 'sprint_words', private.record('sprint_words'));
$$;

drop function if exists public.start_run(text);
create or replace function public.start_run(p_mode text, p_words boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_run private.runs;
begin
  if p_mode is null or p_mode not in ('survival', 'sprint') then raise exception 'bad_mode'; end if;
  if v_uid is not null then
    if (select count(*) from private.runs where user_id = v_uid and created_at > now() - interval '1 hour') >= 120 then
      raise exception 'rate_limit';
    end if;
  elsif (select count(*) from private.runs where user_id is null and created_at > now() - interval '1 minute') >= 120 then
    raise exception 'rate_limit';
  end if;
  if random() < 0.02 then -- los récords se guardan aparte
    delete from private.runs where created_at < now() - case when user_id is null then interval '1 day' else interval '30 days' end;
  end if;
  v_run := private.new_run(v_uid, p_mode, coalesce(p_words, false));
  return jsonb_build_object('id', v_run.id, 'left', v_run.left_ms, 'best', private.record(p_mode || case when v_run.words then '_words' else '' end),
    'grand', case when p_mode = 'survival' then private.grand_prize(v_uid) else 0 end,
    'question', private.next_run_question(v_run.id, private.ready_ms()), 'starts_in', private.ready_ms());
end $$;

-- Pista o letra en una partida en solitario: una vez cada una. Los invitados no las gastan.
create or replace function public.use_run_power(p_run uuid, p_n integer, p_kind text, p_at integer default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_run  private.runs;
  v_used integer;
begin
  select * into v_run from private.runs where id = p_run for update;
  if not found or (v_run.user_id is not null and v_run.user_id is distinct from auth.uid()) then
    raise exception 'game_not_found';
  end if;
  if p_kind is null or p_kind not in ('hint', 'letter') then raise exception 'bad_powerup'; end if;
  if not v_run.words or v_run.finished_at is not null or p_n is distinct from v_run.n then raise exception 'powerup_unavailable'; end if;
  v_used := case p_kind when 'hint' then v_run.hint_n else v_run.letter_n end;
  if v_used <> p_n then raise exception 'powerup_used'; end if;
  if v_used is null then -- si no, es un reintento de red
    if p_kind = 'letter' and not private.can_open(private.run_round(v_run), p_at) then raise exception 'powerup_unavailable'; end if;
    if v_run.user_id is not null then
      perform private.spend_powers(v_run.user_id, 0, 0, 0, (p_kind = 'hint')::int, (p_kind = 'letter')::int);
    end if;
    update private.runs set hint_n = case p_kind when 'hint' then p_n else hint_n end,
      letter_n = case p_kind when 'letter' then p_n else letter_n end, letter_at = case p_kind when 'letter' then p_at else letter_at end
    where id = p_run returning * into v_run;
  end if;
  return jsonb_build_object('question', private.question_json(private.run_round(v_run)));
end $$;

drop function if exists public.answer_run(uuid, integer, integer, integer);
-- Premio en oro por llegar lejos en Supervivencia: la suma de las metas alcanzadas.
-- Las mismas metas están en script.js (GOALS)
create or replace function private.goal_prize(p_score integer)
returns integer language sql immutable set search_path = '' as $$
  select coalesce(sum(coins), 0)::integer
  from (values (5, 10), (10, 20), (15, 30), (20, 50), (30, 100)) as goal (hits, coins) where hits <= p_score;
$$;

-- Diamantes que ganaría al llegar a 100 aciertos en Supervivencia: una sola vez por jugador, en cualquiera
-- de sus dos versiones. El récord dice si ya los ganó
create or replace function private.grand_prize(p_user uuid)
returns integer language sql stable set search_path = '' as $$
  select case when p_user is null or exists (select 1 from private.records
    where user_id = p_user and mode in ('survival', 'survival_words') and score >= 100) then 0 else 500 end;
$$;

-- ¿Juega en la sala alguien más que él mismo? Sin eso no hay premios
create or replace function private.has_rivals(p_game uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from private.team_players me join private.games g on g.id = me.game_id
    join private.team_players o on o.room_id = me.room_id join private.games f on f.id = o.game_id
    where me.game_id = p_game and f.id <> g.id and f.user_id is distinct from g.user_id);
$$;

-- Lo más que se puede ganar en un día sin internet, igual que RULES.MOST en sinconexion.js
create or replace function private.offline_most(p_currency text)
returns integer language sql immutable set search_path = '' as $$ select case p_currency when 'coins' then 500 else 1000 end; $$;

-- Al volver internet, paga lo ganado sin conexión. No crea partidas: no cuenta para el ranking, los niveles ni las misiones
create or replace function public.claim_offline(p_purses jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_today  date := (now() at time zone 'utc')::date;
  v_one    record;
  v_old    private.offline_purses;
  v_coins  integer;
  v_silver integer;
  v_gold   integer := 0;
  v_shine  integer := 0;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  perform private.open_wallet(v_uid);
  perform 1 from private.wallets where user_id = v_uid for update; -- dos aparatos a la vez no pasan del tope
  for v_one in select * from jsonb_to_recordset(p_purses) as x (id uuid, day date, coins integer, silver integer) where x.id is not null order by x.day limit 40 loop
    select * into v_old from private.offline_purses where id = v_one.id;
    if found and v_old.user_id <> v_uid then continue; end if;
    -- El reloj del aparato puede estar mal: solo valen los últimos 7 días y desde que tiene cuenta
    v_one.day := coalesce(v_old.day, least(v_today, greatest(v_one.day, v_today - 7, (select created_at::date from private.profiles where user_id = v_uid))));
    select greatest(v_old.coins, 0, least(v_one.coins, private.offline_most('coins') - coalesce(sum(o.coins), 0))),
      greatest(v_old.silver, 0, least(v_one.silver, private.offline_most('silver') - coalesce(sum(o.silver), 0)))
    into v_coins, v_silver from private.offline_purses o where o.user_id = v_uid and o.day = v_one.day and o.id <> v_one.id;
    if v_coins + v_silver = coalesce(v_old.coins + v_old.silver, 0) then continue; end if;
    insert into private.offline_purses (id, user_id, day, coins, silver) values (v_one.id, v_uid, v_one.day, v_coins, v_silver)
    on conflict (id) do update set coins = excluded.coins, silver = excluded.silver, paid_at = now();
    v_gold := v_gold + v_coins - coalesce(v_old.coins, 0);
    v_shine := v_shine + v_silver - coalesce(v_old.silver, 0);
  end loop;
  perform private.reward(v_uid, v_gold);
  perform private.add_silver(v_uid, v_shine);
  return private.wallet_json(v_uid);
end $$;

create or replace function public.answer_run(p_run uuid, p_n integer, p_choice integer, p_elapsed_ms integer, p_text text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_run     private.runs;
  v_correct integer;
  v_elapsed numeric;
  v_late    boolean;
  v_hit     boolean;
  v_next    jsonb;
  v_round   private.rounds;
  v_found   text;
  v_letters integer := 0;
  v_whole   boolean := false;
  v_prize   integer := 0;
  v_gems    integer := 0;
  v_silver  integer;
  v_seat    private.team_players;
begin
  select * into v_seat from private.team_players where run = p_run;
  if found then -- carrera: se bloquea primero la sala, como en team_state
    perform 1 from private.team_rooms where id = v_seat.room_id for update;
  end if;
  select * into v_run from private.runs where id = p_run for update;
  if not found or (v_run.user_id is not null and v_run.user_id is distinct from auth.uid()) then
    raise exception 'game_not_found';
  end if;
  if (v_run.last ->> 'n')::int = p_n then return v_run.last; end if; -- reintento de red
  if v_run.finished_at is not null or p_n is distinct from v_run.n then raise exception 'not_served'; end if;

  v_correct := array_position(v_run.option_order, 0::smallint) - 1;
  v_round := private.run_round(v_run);
  v_elapsed := greatest(coalesce(p_elapsed_ms, 0), 0, private.word_ms(v_round) - 1500);
  v_late := case when v_run.words then p_text is null else p_choice is null end or v_elapsed >= v_run.left_ms;
  if v_run.words then
    v_found := private.word_hit(v_round.question_id, p_text);
    if v_found is null and not v_late and p_text <> '' then return jsonb_build_object('retry', true); end if;
    if v_found is not null and not v_late then
      v_letters := cardinality(private.blanks(v_found, v_round, v_elapsed - 1000)) /* lo que tarda en verse una letra */;
      v_whole := v_letters = length(v_found);
      v_letters := v_letters * (1 + v_whole::integer) * private.tile_silver(v_found);
    end if;
  end if;
  v_hit := not v_late and case when v_run.words then v_found is not null else p_choice = v_correct end;
  if v_run.mode = 'sprint' then
    v_run.left_ms := case when v_late then 0
      else greatest(0, v_run.left_ms - v_elapsed + case when not v_hit then -3000 when v_run.words then 8000 else 2000 end) end;
  elsif not v_hit then
    v_run.left_ms := 0;
  end if;
  v_run.score := v_run.score + v_hit::int;
  -- Con amigos, además, 3 de plata por acierto; las palabras ya la dan por letras
  v_silver := v_letters + 3 * (v_hit and not v_run.words and private.has_rivals(v_seat.game_id))::integer;
  v_run.letters := v_run.letters + v_silver;
  v_run.wholes := v_run.wholes + v_whole::integer;
  update private.runs set score = v_run.score, letters = v_run.letters, wholes = v_run.wholes, left_ms = v_run.left_ms where id = p_run;
  if v_hit and v_run.mode = 'survival' then
    v_prize := private.goal_prize(v_run.score) - private.goal_prize(v_run.score - 1);
    if v_run.score = 100 and v_run.user_id is not null then
      perform private.open_wallet(v_run.user_id);
      perform 1 from private.wallets where user_id = v_run.user_id for update; -- dos partidas a la vez no lo cobran dos veces
      v_gems := private.grand_prize(v_run.user_id);
      update private.wallets set diamonds = diamonds + v_gems where user_id = v_run.user_id;
    end if;
  end if;
  if v_hit and v_run.user_id is not null then -- se guarda en cada acierto: salir o perder la conexión no lo borra
    insert into private.records as r (user_id, mode, score) values (v_run.user_id, v_run.mode || case when v_run.words then '_words' else '' end, v_run.score)
    on conflict (user_id, mode) do update set score = excluded.score, at = now() where excluded.score > r.score;
    perform private.reward(v_run.user_id, 1 + 2 * v_whole::integer + v_prize); -- 1 de oro por acierto, 2 más por palabra entera y las metas
    if v_silver > 0 then
      perform private.open_wallet(v_run.user_id);
      perform private.add_silver(v_run.user_id, v_silver);
    end if;
  end if;

  if v_run.left_ms > 0 then
    v_next := private.next_run_question(p_run, case v_run.mode when 'sprint' then 800 else 1300 end);
  end if;
  v_run.last := jsonb_build_object('n', p_n, 'correct', v_correct, 'hit', v_hit, 'timed_out', v_late,
    'score', v_run.score, 'left', v_run.left_ms, 'question', v_next,
    'word', case when v_run.words then private.word_answer(v_round.question_id) end, 'letters', v_letters, 'whole', v_whole,
    'silver', case when v_run.user_id is not null then v_run.letters else 0 end,
    'prize', case when v_run.user_id is not null then v_prize else 0 end, 'gems', v_gems,
    'coins', case when v_run.user_id is not null then v_run.score + 2 * v_run.wholes
      + case when v_run.mode = 'survival' then private.goal_prize(v_run.score) else 0 end else 0 end); -- las de toda la partida
  update private.runs set last = v_run.last, finished_at = case when v_next is null then clock_timestamp() end
  where id = p_run;
  -- Para el ranking, cada acierto de una carrera vale 50 puntos y cada palabra, 100
  update private.games set score = v_run.score * case when v_run.words then 100 else 50 end,
    finished_at = case when v_next is null then clock_timestamp() end
  where id = v_seat.game_id;
  return v_run.last;
end $$;

-- ---------- Rival al azar, por nivel ----------
-- Supervivencia y 60 segundos con amigos: una sala de todos contra todos cuya categoría es la del récord
create or replace function private.is_race(p_category text)
returns boolean language sql immutable set search_path = '' as $$
  select p_category in ('survival', 'sprint', 'survival_words', 'sprint_words');
$$;

-- Lo bien que juega: la suma de su mejor puntaje en cada categoría de 7 preguntas. El total del
-- ranking no sirve para esto, porque también crece solo por jugar más.
create or replace function private.level(p_user uuid)
returns integer language sql stable set search_path = '' as $$
  select coalesce(sum(best), 0)::int from (
    select max(score) as best from private.games
    where user_id = p_user and ranked and finished_at is not null and not private.is_race(category) and category not in ('conquest', 'kingdom', 'story', 'minis', 'mine', 'words_library')
      and category not like '%+%' -- esas son más largas
    group by split_part(category, '_', 1)) c;
$$;

-- Entra en la sala de quien espera con el nivel más parecido; si no hay nadie, espera.
create or replace function public.find_rival(p_category text, p_name text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_name  text := private.player_name(p_name);
  v_game  private.games := private.new_game(p_category, true, true);
  v_level integer := private.level(v_uid);
  v_room  private.rooms;
begin
  -- De uno en uno: si dos buscan a la vez, el segundo encuentra al primero
  perform pg_advisory_xact_lock(hashtext('find_rival:' || p_category));
  select r.* into v_room from private.rooms r join private.games h on h.id = r.host
  where r.open and r.guest is null and r.category = p_category and r.host_seen > clock_timestamp() - interval '4 seconds'
    and (v_uid is null or h.user_id is distinct from v_uid)
    and not exists (select 1 from private.blocks b
      where (b.user_id = v_uid and b.blocked = h.user_id) or (b.user_id = h.user_id and b.blocked = v_uid))
  order by abs(r.level - v_level), r.created_at limit 1 for update of r;
  if found then
    update private.rooms set guest = v_game.id, guest_name = v_name, guest_seen = clock_timestamp() where id = v_room.id;
    perform private.deal_room(v_room.host, v_game.id, p_category);
  else
    perform private.deal_questions(v_game.id, p_category);
    insert into private.rooms (category, host, host_name, open, level) values (p_category, v_game.id, v_name, true, v_level);
  end if;
  return jsonb_build_object('id', v_game.id);
end $$;

-- Las respuestas de una partida grabada. Si faltan para llegar a p_size, las primeras salen de p_extra
create or replace function private.recorded_rounds(p_game uuid, p_extra uuid, p_size integer)
returns table (n bigint, points integer, ms integer) language sql stable set search_path = '' as $$
  select row_number() over (order by x.first desc, x.n), coalesce(x.points, 0),
    coalesce(least(private.limit_ms(x.r), greatest(800, round(extract(epoch from x.answered_at - x.served_at) * 1000))), 10000)::integer
  from (select r, r.n, r.points, r.answered_at, r.served_at, false as first from private.rounds r where r.game_id = p_game
        union all
        select r, r.n, r.points, r.answered_at, r.served_at, true from private.rounds r
        where r.game_id = p_extra and r.n <= p_size - (select count(*) from private.rounds where game_id = p_game)) x;
$$;

-- Lo que hizo en cada pregunta quien ya jugó un reto, para verlo luchar a su ritmo
create or replace function private.play_json(p_game private.games)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('points', jsonb_agg(points order by n), 'times', jsonb_agg(ms order by n), 'strong', private.strong_blows(p_game.id),
    'scroll', p_game.scroll, 'fighter', private.fighter(p_game.user_id), 'skill', private.skill_json(p_game.id))
  from private.recorded_rounds(p_game.id, null, private.game_length(p_game.category));
$$;

-- Nadie apareció: la misma partida sigue contra una que otro jugador de nivel
-- parecido ya terminó, con sus mismas preguntas. Si entretanto entró alguien, manda el vivo.
create or replace function public.play_recorded(p_game uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_room  private.rooms;
  v_game  private.games;
  v_rival private.games;
  v_level integer := private.level(v_uid);
  v_other boolean := false; -- partida con otras preguntas: solo se comparan los puntos
  v_size  integer;
  v_extra uuid;             -- si la grabada es más corta, se completa con preguntas de otra del mismo rival
begin
  select * into v_room from private.rooms where host = p_game or guest = p_game for update;
  v_game := private.own_game(p_game);
  if v_room.guest is not null then return jsonb_build_object('live', true); end if;
  if v_room.id is null or not v_room.open then raise exception 'room_not_found'; end if;
  v_size := private.game_length(v_game.category);

  -- Entre los 5 jugadores más cercanos, una partida que no haya visto y con todas las preguntas nuevas
  select g.* into v_rival from (
    select p.user_id from private.profiles p
    where not p.hidden and p.user_id is distinct from v_uid
      and not exists (select 1 from private.blocks b
        where (b.user_id = v_uid and b.blocked = p.user_id) or (b.user_id = p.user_id and b.blocked = v_uid))
      and exists (select 1 from private.games x where x.user_id = p.user_id and x.category = v_game.category
        and x.ranked and x.score > 0 and x.finished_at is not null)
    order by abs(private.level(p.user_id) - v_level), random() limit 5) near
  join private.games g on g.user_id = near.user_id
  where g.category = v_game.category and g.ranked and g.score > 0 and g.finished_at is not null
    and (select count(*) from private.rounds where game_id = g.id) = v_size
    and not exists (select 1 from private.rounds r join private.seen_questions(v_uid) s on s.question_id = coalesce(r.calm_id, r.question_id)
      where r.game_id = g.id)
    and (v_uid is null or not exists (select 1 from private.games mine where mine.user_id = v_uid
      and (mine.rival_game = g.id or mine.id = g.rival_game or mine.rival_game = g.rival_game)))
    and not exists (select 1 from private.rooms r join private.games o on o.id in (r.host, r.guest)
      where g.id in (r.host, r.guest) and o.user_id = v_uid)
  order by random() limit 1;

  delete from private.rooms where id = v_room.id;
  update private.games set in_room = false, rival_game = v_rival.id where id = p_game;
  if v_rival.id is null then
    -- Cualquier otra partida terminada de un jugador real; las preguntas siguen siendo nuevas
    v_other := true;
    select g.* into v_rival from (
      select p.user_id from private.profiles p
      where not p.hidden and p.user_id is distinct from v_uid
        and not exists (select 1 from private.blocks b
          where (b.user_id = v_uid and b.blocked = p.user_id) or (b.user_id = p.user_id and b.blocked = v_uid))
        and exists (select 1 from private.games x where x.user_id = p.user_id and x.score > 0 and x.finished_at is not null
          and (select count(*) from private.rounds where game_id = x.id) = 7)
      order by abs(private.level(p.user_id) - v_level), random() limit 5) near
    join private.games g on g.user_id = near.user_id
    where g.score > 0 and g.finished_at is not null
      and (select count(*) from private.rounds where game_id = g.id) = 7
    order by private.parts(g.category) && private.parts(v_game.category) desc, split_part(g.category, '_', 1) = split_part(v_game.category, '_', 1) desc, random() limit 1;
    select g.id into v_extra from private.games g
    where v_size > 7 and g.user_id = v_rival.user_id and g.finished_at is not null and (select count(*) from private.rounds where game_id = g.id) = 7
    order by g.id = v_rival.id, g.category = v_rival.category desc, random() limit 1;
  else
    delete from private.rounds where game_id = p_game;
    perform private.copy_rounds(v_rival.id, p_game);
  end if;
  if v_extra is null then perform private.haunt_back(v_rival.id, p_game); end if;
  with played as (select * from private.recorded_rounds(v_rival.id, v_extra, v_size))
  update private.games set rival_bet = coalesce(v_rival.bet, 0), rival_points = (select array_agg(points order by n) from played),
    rival_score = (select sum(points) from played) + v_rival.bet_points
      + case when v_extra is null then coalesce((private.skill_json(v_rival.id) ->> 'spared')::integer, 0) else 0 end
  where id = p_game and v_rival.id is not null returning * into v_game;
  return jsonb_build_object('id', p_game, 'ranked', true, 'saved', v_uid is not null,
    'rival', case when v_rival.id is not null then jsonb_build_object(
      'name', (select nickname from private.profiles where user_id = v_rival.user_id),
      'avatar', private.avatar(v_rival.user_id), 'frame', private.frame(v_rival.user_id), 'shield', private.shield(v_rival.user_id),
      'contact', private.contact(v_rival.user_id), 'score', v_game.rival_score, 'bet', coalesce(v_rival.bet, 0), 'bet_points', v_rival.bet_points, 'recorded', true, 'other', v_other,
      -- Cuánto tardó en cada respuesta, para mostrarlo a su ritmo
      'times', (select jsonb_agg(ms order by n) from private.recorded_rounds(v_rival.id, v_extra, v_size)),
      'points', v_game.rival_points, 'scroll', v_rival.scroll, 'fighter', private.fighter(v_rival.user_id),
      'strong', case when v_extra is null then private.strong_blows(v_rival.id) else '[]' end,
      'skill', case when v_extra is null then private.skill_json(v_rival.id) end) end);
end $$;

-- ---------- Chat de las salas ----------
-- Solo en salas privadas y mientras no se juega: antes de empezar o al terminar
create or replace function private.chat_room(p_id uuid)
returns uuid language sql stable set search_path = '' as $$
  select id from private.rooms where p_id in (host, guest) and not open and (n = 0 or finished)
  union all
  select r.id from private.team_players p join private.team_rooms r on r.id = p.room_id where p.game_id = p_id and (r.n = 0 or r.finished)
  union all
  select r.id from private.realm_players p join private.realms r on r.id = p.realm where p.id = p_id and r.phase = 'lobby' and not r.open
  limit 1;
$$;

-- Los últimos mensajes; no se ven los de quien bloqueaste o denunciaste. Sin chat, null
create or replace function private.chat_json(p_id uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'text', m.body, 'me', m.user_id = auth.uid()) order by m.id)
    from (select * from private.messages m where m.room = r.id
      and not exists (select 1 from private.reports x where x.room = r.id and x.reporter = auth.uid() and x.user_id = m.user_id)
      and not exists (select 1 from private.blocks b where b.user_id = auth.uid() and b.blocked = m.user_id)
      order by m.id desc limit 40) m), '[]'::jsonb)
  from private.chat_room(p_id) r(id) where r.id is not null and auth.uid() is not null;
$$;

-- Tapa insultos, enlaces, correos y teléfonos
create or replace function private.clean_text(p_text text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(regexp_replace(left(btrim(regexp_replace(
      regexp_replace(coalesce(p_text, ''), '[\u0001-\u001f\u007f-\u009f\u200b-\u200c\u200e-\u200f\u202a-\u202e\u2060-\u2069\ufeff]', ' ', 'g'), '\s+', ' ', 'g')), 120),
    '(https?:|www\.|\S+@\S+\.|\m(wa|t)\.me\M|\m[a-z0-9-]+\.(com|net|org|io|gg|ly|app|xyz|link|tv|ru)\M)\S*', '•••', 'gi'),
    '(\+?\d[ .()-]?){7,}', '•••', 'g'),
    '\m(put[ao]s?|putamadre|hij[oa]s? de put[ao]|hdp|ctm|csm|conchatumadre|concha (de )?(tu|su) madre|mierdas?|verga|pinga|maric[oó]n(es)?|marica|cabr[oó]n(es)?|cabrona|pendej[oa]s?|cojud[oa]s?|huev[oó]n(es)?|weon|gilipollas|co[ñn]o|cul[oe]r[oa]s?|perra|zorra|chinga\w*|joto|mongol(ic[oa])?|follar|polla|fuck\w*|motherfuck\w*|shit\w*|bitch(es)?|assholes?|cunts?|dick(head)?s?|pussy|slut|whore|nigg\w+|fag(got)?s?|retard(ed)?|kys)\M', '•••', 'gi');
$$;

create or replace function public.say(p_id uuid, p_text text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_room uuid;
  v_text text := private.clean_text(p_text);
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from private.games where id = p_id and user_id = v_uid)
     and not exists (select 1 from private.realm_players where id = p_id and user_id = v_uid) then raise exception 'room_not_found'; end if;
  v_room := private.chat_room(p_id);
  if v_room is null then raise exception 'chat_closed'; end if;
  if v_text = '' then return private.chat_json(p_id); end if;
  -- Tres personas distintas que denuncian dejan sin chat un día
  if (select count(distinct reporter) from private.reports where user_id = v_uid and at > now() - interval '1 day') >= 3 then raise exception 'chat_muted'; end if;
  perform pg_advisory_xact_lock(hashtext('say:' || v_uid));
  if (select count(*) from private.messages where user_id = v_uid and at > clock_timestamp() - interval '15 seconds') >= 6 then raise exception 'slow_down'; end if;
  insert into private.messages (room, user_id, name, body) values (v_room, v_uid, (select nickname from private.profiles where user_id = v_uid), v_text);
  return private.chat_json(p_id);
end $$;

-- Denuncia un mensaje: queda guardado para revisarlo y ya no se ve nada más de esa persona en la sala
create or replace function public.report_message(p_id uuid, p_message bigint)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from private.games where id = p_id and user_id = auth.uid())
     and not exists (select 1 from private.realm_players where id = p_id and user_id = auth.uid()) then raise exception 'room_not_found'; end if;
  insert into private.reports (message, reporter, user_id, room, body)
  select m.id, auth.uid(), m.user_id, m.room, m.body from private.messages m
  where m.id = p_message and m.room = private.chat_room(p_id) and m.user_id <> auth.uid()
  on conflict do nothing;
  return private.chat_json(p_id);
end $$;

-- ---------- Duelo por equipos ----------
-- Funciona como el duelo en vivo, con hasta 4 jugadores por equipo. El puntaje de
-- un equipo es el promedio de sus jugadores, para que valga jugar 2 contra 3.

-- Bloquea la sala de un jugador y comprueba que la partida es suya
create or replace function private.own_team(p_game uuid)
returns private.team_rooms language plpgsql volatile set search_path = '' as $$
declare v_room private.team_rooms;
begin
  select * into v_room from private.team_rooms
  where id = (select room_id from private.team_players where game_id = p_game) for update;
  if not found then raise exception 'room_not_found'; end if;
  perform private.own_game(p_game);
  return v_room;
end $$;

-- Manda quien lleva más tiempo en la sala, mientras siga presente
create or replace function private.team_host(p_room uuid)
returns uuid language sql stable set search_path = '' as $$
  select game_id from private.team_players where room_id = p_room
  order by has_left, seen < clock_timestamp() - interval '60 seconds', joined_at limit 1;
$$;

create or replace function private.team_score(p_room uuid, p_team integer)
returns integer language sql stable set search_path = '' as $$
  select coalesce(round(avg(g.score - private.lost(g))), 0)::int
  from private.team_players p join private.games g on g.id = p.game_id where p.room_id = p_room and p.team = p_team;
$$;

create or replace function private.new_seat(p_category text)
returns uuid language plpgsql volatile set search_path = '' as $$
declare v_id uuid := (private.new_game(case when private.is_race(p_category) then 'general' else p_category end, true, true)).id;
begin
  if private.is_race(p_category) then update private.games set category = p_category where id = v_id; end if;
  return v_id;
end $$;

drop function if exists public.create_team(text, text); -- antes de «todos contra todos»
create or replace function public.create_team(p_category text, p_name text, p_melee boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text := private.player_name(p_name);
  v_melee boolean := coalesce(p_melee, false) or private.is_race(p_category);
  v_game uuid := private.new_seat(p_category); -- cada uno suma sus puntos en el ranking
  v_room private.team_rooms;
begin
  delete from private.team_rooms where created_at < now() - interval '1 day';
  insert into private.team_rooms (category, melee) values (p_category, v_melee) returning * into v_room;
  insert into private.team_players (game_id, room_id, team, name) values (v_game, v_room.id, 0, v_name);
  return jsonb_build_object('id', v_game, 'code', v_room.code);
end $$;

create or replace function public.team_info(p_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('host', (select name from private.team_players where game_id = private.team_host(r.id)), 'category', r.category, 'melee', r.melee)
  from private.team_rooms r
  where r.code = p_code and r.n = 0 and r.created_at > now() - interval '6 hours'
    and (select count(*) from private.team_players where room_id = r.id) between 1 and 7;
$$;

create or replace function public.join_team(p_code text, p_name text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name text := private.player_name(p_name);
  v_room private.team_rooms;
  v_game uuid;
  v_team integer;
  v_size integer;
begin
  select * into v_room from private.team_rooms
  where code = p_code and n = 0 and created_at > now() - interval '6 hours' for update;
  if not found then raise exception 'room_unavailable'; end if;
  -- La misma cuenta no ocupa dos puestos: vuelve al suyo
  select p.game_id into v_game from private.team_players p join private.games g on g.id = p.game_id
  where p.room_id = v_room.id and g.user_id = auth.uid();
  if not found then
    -- Quien lleva mucho sin aparecer deja libre su puesto
    if (select count(*) from private.team_players where room_id = v_room.id) >= 8 then
      delete from private.games where id in (select game_id from private.team_players
        where room_id = v_room.id and seen < clock_timestamp() - interval '2 minutes');
    end if;
    select t, count(p.game_id) into v_team, v_size
    from generate_series(0, 1) t left join private.team_players p on p.room_id = v_room.id and p.team = t
    where t = 0 or not v_room.melee
    group by t order by 2, 1 limit 1;
    if v_size >= (case when v_room.melee then 8 else 4 end) then raise exception 'room_unavailable'; end if;
    v_game := private.new_seat(v_room.category);
    insert into private.team_players (game_id, room_id, team, name) values (v_game, v_room.id, v_team, v_name);
  end if;
  return jsonb_build_object('id', v_game, 'code', v_room.code);
end $$;

create or replace function public.switch_team(p_game uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_room private.team_rooms := private.own_team(p_game);
  v_to   integer := (select 1 - team from private.team_players where game_id = p_game);
begin
  if v_room.n <> 0 or v_room.melee then raise exception 'room_unavailable'; end if;
  if (select count(*) from private.team_players where room_id = v_room.id and team = v_to) >= 4 then
    raise exception 'team_full';
  end if;
  update private.team_players set team = v_to where game_id = p_game;
end $$;

create or replace function public.start_team(p_game uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_room private.team_rooms := private.own_team(p_game);
  v_id   uuid;
  v_run  uuid;
begin
  if v_room.n <> 0 then return; end if; -- reintento de red
  if private.team_host(v_room.id) <> p_game then raise exception 'not_host'; end if;
  if (select case when v_room.melee then count(*) else count(distinct team) end from private.team_players
      where room_id = v_room.id and (seen > clock_timestamp() - interval '15 seconds' or game_id = p_game)) < 2 then
    raise exception '%', case when v_room.melee then 'melee_empty' else 'team_empty' end;
  end if;
  -- Empiezan solo quienes están mirando la sala
  delete from private.games where id in (select game_id from private.team_players
    where room_id = v_room.id and seen <= clock_timestamp() - interval '15 seconds' and game_id <> p_game);
  if private.is_race(v_room.category) then
    for v_id in select game_id from private.team_players where room_id = v_room.id loop
      v_run := (private.new_run((select user_id from private.games where id = v_id), split_part(v_room.category, '_', 1),
        v_room.category like '%\_words')).id;
      update private.team_players set run = v_run where game_id = v_id;
      perform private.next_run_question(v_run, 4000);
    end loop;
  else
    perform private.deal_questions(p_game, v_room.category);
    insert into private.rounds (game_id, n, question_id, option_order)
    select p.game_id, r.n, r.question_id, r.option_order
    from private.team_players p, private.rounds r where p.room_id = v_room.id and p.game_id <> p_game and r.game_id = p_game;
  end if;
  update private.team_rooms set n = 1, starts_at = clock_timestamp() + interval '4 seconds' where id = v_room.id;
end $$;

-- Otra partida: vuelven todos a la sala de espera, con los mismos equipos
create or replace function public.team_again(p_game uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_room private.team_rooms := private.own_team(p_game);
  v_id   uuid;
  v_old  uuid;
begin
  if not v_room.finished then return; end if;
  if private.team_host(v_room.id) <> p_game then raise exception 'not_host'; end if;
  -- La partida que termina cuenta para el ranking: quien se fue la conserva y a los demás se les guarda aparte
  delete from private.team_players where room_id = v_room.id and has_left;
  for v_id in select game_id from private.team_players where room_id = v_room.id loop
    insert into private.games (user_id, category, ranked, score, lost, created_at, finished_at)
    select user_id, category, ranked, score, lost, created_at, finished_at
    from private.games where id = v_id and user_id is not null and score > 0 returning id into v_old;
    if found then update private.rounds set game_id = v_old where game_id = v_id; end if;
  end loop;
  update private.rounds set victim = null where victim in (select game_id from private.team_players where room_id = v_room.id); -- lo perdido ya está en games.lost
  delete from private.rounds where game_id in (select game_id from private.team_players where room_id = v_room.id);
  update private.games g set score = 0, lost = 0, silver = 0, finished_at = null, created_at = now(),
    scroll = (select scroll from private.wallets w where w.user_id = g.user_id)
  where id in (select game_id from private.team_players where room_id = v_room.id);
  update private.team_players set run = null where room_id = v_room.id;
  update private.team_rooms set n = 0, starts_at = null, closed_at = null, finished = false, asked = '{}', created_at = now() where id = v_room.id;
end $$;

create or replace function public.leave_team(p_game uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_room private.team_rooms;
begin
  if not exists (select 1 from private.team_players where game_id = p_game) then return; end if;
  v_room := private.own_team(p_game);
  if v_room.n = 0 then
    delete from private.games where id = p_game;
    delete from private.team_rooms r where id = v_room.id and not exists (select 1 from private.team_players where room_id = r.id);
  else -- sus puntos siguen contando para el equipo
    update private.team_players set has_left = true, seen = 'epoch' where game_id = p_game;
  end if;
end $$;

-- Consulta periódica: avanza la sala y devuelve lo que ve el jugador
create or replace function public.team_state(p_game uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_room   private.team_rooms := private.own_team(p_game);
  v_now    timestamptz := clock_timestamp();
  v_me     private.games;
  v_player private.team_players;
  v_round  private.rounds;
  v_phase  text;
  v_host   uuid;
  v_scores integer[];
  v_breath constant interval := '1.2 seconds'; -- pausa entre preguntas
  v_race   boolean := private.is_race(v_room.category);
  v_arena  boolean := not v_race and v_room.category not like 'words%'; -- pelean los gladiadores de todos
  v_run    private.runs;
begin
  update private.team_players set seen = v_now, has_left = false where game_id = p_game returning * into v_player;

  if v_room.n > 0 and not v_room.finished then
    if v_race then
      -- Cada uno va a su ritmo: acaba cuando nadie sigue jugando
      if v_now >= v_room.starts_at and not exists (select 1 from private.team_players p join private.runs u on u.id = p.run
          where p.room_id = v_room.id and u.finished_at is null and p.seen > v_now - interval '25 seconds') then
        v_room.finished := true;
        update private.runs set finished_at = v_now
        where finished_at is null and id in (select run from private.team_players where room_id = v_room.id);
        update private.games set finished_at = v_now
        where finished_at is null and id in (select game_id from private.team_players where room_id = v_room.id);
      end if;
    elsif v_room.closed_at is null then
      if v_arena and private.strike_turn(v_room.category, v_room.n) and v_now < v_room.starts_at - v_breath then
        -- Si ya eligieron su golpe todos los que siguen ahí, no se espera más
        if not exists (select 1 from private.team_players p join private.rounds r on r.game_id = p.game_id and r.n = v_room.n
            where p.room_id = v_room.id and r.strong is null and not p.has_left and p.seen > v_now - interval '8 seconds') then
          v_room.starts_at := v_now + v_breath;
        end if;
      elsif v_now >= v_room.starts_at and not exists (select 1 from private.team_players
          where room_id = v_room.id and not private.round_done(game_id, v_room.n, v_room.starts_at, seen)) then
        perform private.close_round(game_id, v_room.n) from private.team_players where room_id = v_room.id;
        perform private.cleave(v_room.id, v_room.n);
        v_room.closed_at := v_now;
      end if;
    elsif v_now >= v_room.closed_at + interval '1 second' * (3 + (v_arena and (select count(*) > 2 from private.team_players where room_id = v_room.id))::integer) then -- más, para ver la pelea entera
      if v_room.n = private.game_length(v_room.category) then
        v_room.finished := true;
      else
        v_room.n := v_room.n + 1;
        v_room.starts_at := v_now + v_breath + case when v_arena and private.strike_turn(v_room.category, v_room.n) then private.strike_ms() else 0 end * interval '1 millisecond';
        v_room.closed_at := null;
      end if;
    end if;
    if v_room.finished then
      v_scores := array[private.team_score(v_room.id, 0), private.team_score(v_room.id, 1)];
      -- Hay premio para quien tiene cuenta y no juega solo contra sí mismo
      perform private.pay_game(p.game_id, case when v_room.melee then g.score - private.lost(g) > (
          select max(f.score - private.lost(f)) from private.team_players o join private.games f on f.id = o.game_id
          where o.room_id = v_room.id and o.game_id <> p.game_id)
        else v_scores[p.team + 1] > v_scores[2 - p.team] end)
      from private.team_players p join private.games g on g.id = p.game_id
      where p.room_id = v_room.id and g.user_id is not null and private.has_rivals(p.game_id);
    end if;
    update private.team_rooms set n = v_room.n, starts_at = v_room.starts_at, closed_at = v_room.closed_at,
      finished = v_room.finished where id = v_room.id;
  end if;

  v_phase := case
    when v_room.finished then 'finished'
    when v_room.n = 0 then 'lobby'
    when v_room.closed_at is not null then 'reveal'
    when v_now < v_room.starts_at then 'countdown'
    when v_race then 'race'
    else 'question' end;
  if v_phase = 'question' then
    update private.rounds set served_at = coalesce(served_at, v_now) where game_id = p_game and n = v_room.n;
  end if;
  select * into v_me from private.games where id = p_game;
  select * into v_round from private.rounds where game_id = p_game and n = v_room.n;
  v_host := private.team_host(v_room.id);
  if v_race then select * into v_run from private.runs where id = v_player.run; end if;

  return jsonb_build_object(
    'phase', v_phase, 'code', v_room.code, 'category', v_room.category, 'melee', v_room.melee, 'n', v_room.n,
    'chat', private.chat_json(p_game),
    'starts_in', greatest(0, round(extract(epoch from v_room.starts_at - v_now) * 1000)),
    'strike', case when v_phase = 'countdown' and v_arena and private.strike_turn(v_room.category, v_room.n) and v_now < v_room.starts_at - v_breath then (
      select jsonb_build_object('left', round(extract(epoch from v_room.starts_at - v_breath - v_now) * 1000), 'mine', v_round.strong, 'ready', count(r.strong), 'of', count(*))
      from private.team_players p join private.rounds r on r.game_id = p.game_id and r.n = v_room.n where p.room_id = v_room.id and not p.has_left) end,
    'question', case when v_phase in ('question', 'reveal') then private.question_json(v_round) end,
    'me', jsonb_build_object('name', v_player.name, 'team', v_player.team, 'host', v_host = p_game)
      || private.me_json(v_me, v_round, v_now),
    'scores', jsonb_build_array(private.team_score(v_room.id, 0), private.team_score(v_room.id, 1)),
    'players', (select jsonb_agg(jsonb_build_object('name', p.name, 'team', p.team, 'me', p.game_id = p_game,
        'host', p.game_id = v_host, 'avatar', private.avatar(g.user_id), 'frame', private.frame(g.user_id), 'shield', private.shield(g.user_id),
        'contact', private.contact(g.user_id),
        'score', case when v_race then coalesce(u.score, 0) else g.score - private.lost(g) end, -- en una carrera, los aciertos
        'answered', case when v_race then u.finished_at is not null or p.has_left else r.answered_at is not null end, 'pin', case when v_round.answered_at is not null then to_jsonb(r.pin) end, 'online', p.seen > v_now - interval '8 seconds',
        'emote', private.emote_json(g)) || case when v_arena then jsonb_build_object('fighter', private.fighter(g.user_id), 'skill', private.skill_json(g.id),
          'hits', private.hits(g.id), 'points', r.points, 'strong', v_phase in ('question', 'reveal') and coalesce(r.strong, false)) else '{}' end order by p.joined_at)
      from private.team_players p join private.games g on g.id = p.game_id
      left join private.rounds r on r.game_id = p.game_id and r.n = v_room.n
      left join private.runs u on u.id = p.run
      where p.room_id = v_room.id),
    'invited', case when v_room.n = 0 and (select count(*) from private.team_players where room_id = v_room.id) = 1 then (
      select jsonb_build_object('name', f.nickname, 'declined', d.declined)
      from private.duels d join private.profiles f on f.user_id = d.receiver where d.team_id = v_room.id limit 1) end,
    'run', case when v_run.id is not null then jsonb_build_object(
      'id', v_run.id, 'n', v_run.n, 'score', v_run.score, 'left', v_run.left_ms, 'over', v_run.finished_at is not null,
      'best', private.record(v_room.category), 'grand', case when v_run.mode = 'survival' then private.grand_prize(auth.uid()) else 0 end,
      'silver', v_run.letters, 'coins', coalesce((v_run.last ->> 'coins')::integer, 0),
      'elapsed', greatest(0, round(extract(epoch from v_now - v_run.served_at) * 1000)),
      'question', case when v_phase = 'race' and v_run.finished_at is null then private.question_json(private.run_round(v_run)) end) end);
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
-- Código con el que se le puede pedir amistad a otro jugador con cuenta. Nulo sin sesión, para uno mismo o si nos bloqueó.
create or replace function private.contact(p_user uuid)
returns text language sql stable set search_path = '' as $$
  select code from private.profiles where user_id = p_user and p_user <> auth.uid()
    and not exists (select 1 from private.blocks where user_id = p_user and blocked = auth.uid());
$$;

create or replace function private.player_json(p_user uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('code', p.code, 'name', p.nickname, 'avatar', private.avatar(p.user_id), 'frame', w.frame, 'title', w.title, 'total', private.points(p.user_id))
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
    'key', (select friend_key from private.profiles where user_id = v_uid),
    'inbox', (select count(*) from private.wallets w, private.inbox(v_uid, greatest(w.inbox_at, now() - interval '30 days')) i where w.user_id = v_uid and not coalesce((i.entry ->> 'quiet')::boolean, false)),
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
    'requests', coalesce((select jsonb_agg(private.player_json(q.requested_by) order by q.created_at desc) from (
      select requested_by, created_at from private.friendships
      where (a = v_uid or b = v_uid) and not accepted and requested_by <> v_uid order by created_at desc limit 50) q), '[]'::jsonb),
    'sent', coalesce((select jsonb_agg(private.player_json(case when a = v_uid then b else a end) order by created_at desc)
      from private.friendships where (a = v_uid or b = v_uid) and not accepted and requested_by = v_uid), '[]'::jsonb),
    'blocked', coalesce((select jsonb_agg(private.player_json(blocked)) from private.blocks where user_id = v_uid), '[]'::jsonb),
    'challenges', coalesce((select jsonb_agg(private.player_json(d.sender) || jsonb_build_object(
        'id', d.id, 'live', coalesce(d.room_id, d.team_id, d.realm_id) is not null, 'category', d.category, 'score', g.score,
        'isle', (select isle from private.realms where id = d.realm_id)) order by d.created_at desc)
      from private.duels d
      left join private.rooms r on r.id = d.room_id
      left join private.games g on g.id = d.sender_game
      where d.receiver = v_uid and not d.declined and d.started_at is null
        and (r.guest is null and r.host_seen > now() - interval '10 seconds'
          or exists (select 1 from private.team_rooms m join private.team_players p on p.room_id = m.id
            where m.id = d.team_id and m.n = 0 and p.seen > now() - interval '10 seconds')
          or exists (select 1 from private.realms m join private.realm_players p on p.realm = m.id
            where m.id = d.realm_id and m.phase = 'lobby' and p.seen > now() - interval '10 seconds')
          or g.finished_at is not null and d.created_at > now() - interval '7 days')), '[]'::jsonb),
    'results', coalesce((select jsonb_agg(x.entry order by x.done_at desc) from (
        select d.done_at, private.player_json(case when d.sender = v_uid then d.receiver else d.sender end) || jsonb_build_object(
          'silver', (select silver from private.games where id = case when d.sender = v_uid then d.sender_game else d.receiver_game end),
          'coins', private.friend_gold(case when d.sender = v_uid then d.sender_game else d.receiver_game end),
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
-- Al salir del juego: los amigos dejan de verlo en línea enseguida, sin esperar los 35 segundos
create or replace function public.step_away()
returns void language sql volatile security definer set search_path = '' as $$
  update private.profiles set seen_at = null where user_id = auth.uid();
  update private.devices set told_at = now() where user_id = auth.uid(); -- lo de hasta ahora ya lo vio dentro
$$;

-- Con la llave del enlace, la amistad queda hecha; sin ella, se envía una solicitud
drop function if exists public.add_friend(text); -- antes de la llave
create or replace function public.add_friend(p_code text, p_key text default null)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_other uuid := private.user_by_code(p_code);
  v_row   private.friendships;
  v_open  boolean;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from private.profiles where user_id = v_uid) then raise exception 'no_username'; end if;
  if v_other = v_uid then raise exception 'own_code'; end if;
  -- A quien está bloqueado no se le dice: para él, el código no existe
  if v_other is null or exists (select 1 from private.blocks where user_id = v_other and blocked = v_uid) then
    raise exception 'friend_not_found';
  end if;
  if exists (select 1 from private.blocks where user_id = v_uid and blocked = v_other) then raise exception 'friend_blocked'; end if;
  -- Cuentan los amigos y lo que uno pidió; las solicitudes de otros no llenan la lista
  if (select count(*) from private.friendships where (a = v_uid or b = v_uid) and (accepted or requested_by = v_uid)) >= 100 then raise exception 'friends_full'; end if;

  v_open := exists (select 1 from private.profiles where user_id = v_other and friend_key = p_key)
    and (select count(*) from private.friendships where (a = v_other or b = v_other) and accepted) < 100;
  insert into private.friendships (a, b, requested_by, accepted) values (least(v_uid, v_other), greatest(v_uid, v_other), v_uid, v_open)
  on conflict (a, b) do update set accepted = private.friendships.accepted or private.friendships.requested_by <> v_uid or v_open
  returning * into v_row;
  return case when v_row.accepted then 'friends' else 'sent' end;
end $$;

-- accept | remove (también rechaza o cancela una solicitud) | block | unblock
-- Busca jugadores por su nombre (o parte de él, con o sin tildes) o por su código exacto
create or replace function public.find_players(p_text text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_text text := translate(lower(btrim(coalesce(p_text, ''))), 'áéíóúüñ', 'aeiouun');
  v_code uuid := private.user_by_code(p_text);
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if char_length(v_text) < 2 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(private.player_json(x.user_id) order by x.place, char_length(x.name), x.name) from (
    select p.user_id, n.name, case when p.user_id = v_code then 0 else strpos(n.name, v_text) end as place
    from private.profiles p cross join lateral (select translate(lower(p.nickname), 'áéíóúüñ', 'aeiouun') as name) n
    where (p.user_id = v_code or not p.hidden and strpos(n.name, v_text) > 0) and private.contact(p.user_id) is not null
    order by place, char_length(n.name), n.name limit 10) x), '[]'::jsonb);
end $$;

create or replace function public.friend_action(p_code text, p_action text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_other uuid := private.user_by_code(p_code);
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if v_other is null or v_other = v_uid then raise exception 'friend_not_found'; end if;
  if p_action = 'accept' then
    if (select count(*) from private.friendships where (a = v_uid or b = v_uid) and accepted) >= 100 then raise exception 'friends_full'; end if;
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
    delete from private.duels where sender = v_uid and receiver = v_other and coalesce(room_id, team_id, realm_id) is not null;
    if private.is_race(p_category) then
      v_room := public.create_team(p_category, null, true);
      insert into private.duels (sender, receiver, category, team_id)
      select v_uid, v_other, p_category, room_id from private.team_players where game_id = (v_room ->> 'id')::uuid;
      return v_room || jsonb_build_object('team', true);
    end if;
    if p_category = 'conquest' then
      v_room := public.start_realm('mix', false);
      perform public.invite_realm((v_room ->> 'id')::uuid, p_code);
      return v_room || jsonb_build_object('realm', true);
    end if;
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
  insert into private.duels (sender, receiver, category, sender_game) values (v_uid, v_other, p_category, v_game.id);
  perform private.deal_questions(v_game.id, p_category);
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
  where id = p_id and receiver = v_uid and not declined and done_at is null
    and (started_at is null or not exists (select 1 from private.rounds where game_id = receiver_game and served_at is not null)) for update;
  if not found or not private.are_friends(v_uid, v_duel.sender) then raise exception 'challenge_gone'; end if;

  if v_duel.room_id is not null then
    v_room := public.join_room((select code from private.rooms where id = v_duel.room_id), null);
    delete from private.duels where id = p_id;
    return v_room || jsonb_build_object('live', true);
  end if;
  if v_duel.team_id is not null then
    v_room := public.join_team((select code from private.team_rooms where id = v_duel.team_id), null);
    delete from private.duels where id = p_id;
    return v_room || jsonb_build_object('live', true, 'team', true);
  end if;
  if v_duel.realm_id is not null then
    v_room := public.join_realm((select code from private.realms where id = v_duel.realm_id));
    delete from private.duels where id = p_id;
    return v_room || jsonb_build_object('live', true, 'realm', true);
  end if;

  if not exists (select 1 from private.games where id = v_duel.sender_game and finished_at is not null) then
    raise exception 'challenge_gone';
  end if;
  if v_duel.receiver_game is null then
    v_game := private.new_game(v_duel.category, false, false);
    perform private.copy_rounds(v_duel.sender_game, v_game.id);
    perform private.haunt_back(v_duel.sender_game, v_game.id);
    update private.games set rival_points = (select array_agg(points order by n) from private.rounds where game_id = v_duel.sender_game) where id = v_game.id;
    update private.duels set started_at = now(), receiver_game = v_game.id where id = p_id;
  else -- la respuesta se perdió por el camino y lo pide otra vez, sin haber visto ninguna pregunta
    v_game.id := v_duel.receiver_game;
  end if;
  return jsonb_build_object('id', v_game.id, 'live', false, 'ranked', false, 'saved', true, 'category', v_duel.category,
    'rival', private.player_json(v_duel.sender) || (select jsonb_build_object('score', g.score) || private.play_json(g) from private.games g where g.id = v_duel.sender_game));
end $$;

create or replace function public.decline_challenge(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  -- En vivo se marca para avisar a quien espera en la sala; el guardado se borra
  update private.duels set declined = true where id = p_id and receiver = auth.uid() and coalesce(room_id, team_id, realm_id) is not null;
  delete from private.duels where id = p_id and receiver = auth.uid() and coalesce(room_id, team_id, realm_id) is null and started_at is null;
end $$;

-- ---------- Ranking ----------
-- Suma los puntos de todas las partidas (o las de una categoría, si se indica).
-- La semana empieza el lunes a las 00:00 UTC. En empate, gana quien llegó antes.
-- Modalidad de una partida, para el ranking: 'words' (Pergamino Roto), 'conquest', 'kingdom' (ataques a otros reinos), 'story' (modo historia), 'minis' (minijuegos) o 'trivia'
create or replace function private.mode_of(p_category text)
returns text language sql immutable set search_path = '' as $$
  select case when p_category in ('conquest', 'kingdom', 'story', 'minis') then p_category when p_category like '%words%' then 'words' else 'trivia' end;
$$;

-- p_category: null para todo, una modalidad de mode_of o un tema
create or replace function public.leaderboard(p_category text default null, p_weekly boolean default false)
returns jsonb language sql stable security definer set search_path = '' as $$
  with board as (
    select g.user_id, p.nickname, sum(x.score) as score,
           row_number() over (order by sum(x.score) desc, max(g.finished_at)) as pos
    from private.games g join private.profiles p on p.user_id = g.user_id and not p.hidden
    -- Una partida de dos temas suma la mitad en el ranking de cada uno
    cross join lateral (select case when g.category like '%+%' and p_category = any (private.parts(g.category)) then g.net / 2 else g.net end as score) x
    where g.ranked and g.finished_at is not null and g.net > 0
      and (p_category is null or p_category in (private.mode_of(g.category), g.category, split_part(g.category, '_', 1)) or p_category = any (private.parts(g.category)))
      and (not p_weekly or g.finished_at >= date_trunc('week', now() at time zone 'utc') at time zone 'utc')
    group by g.user_id, p.nickname
  ), shown as (
    select b.pos, b.user_id = auth.uid() as mine, jsonb_build_object('pos', b.pos, 'nickname', b.nickname, 'score', b.score,
             'avatar', private.avatar(b.user_id), 'frame', w.frame, 'title', w.title, 'total', private.points(b.user_id), 'me', coalesce(b.user_id = auth.uid(), false),
             'contact', private.contact(b.user_id), 'kingdom', case when p_category = 'kingdom' then (select jsonb_build_object('level', private.city_level(k.xp),
               'buildings', (select count(*) from private.buildings b where b.kingdom = k.id)) from private.kingdoms k where k.user_id = b.user_id) end) as entry
    from board b left join private.wallets w on w.user_id = b.user_id
    where b.pos <= 50 or b.user_id = auth.uid()
  )
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(entry order by pos) from shown where pos <= 50), '[]'::jsonb),
    'me', (select entry from shown where mine));
$$;

-- ---------- Torneos ----------
-- Las mismas dificultades para todos, de menos a más, con preguntas distintas para cada uno
create or replace function private.deal_tournament(p_game uuid, p_category text)
returns void language sql volatile set search_path = '' as $$
  with pool as materialized (
    select part, q.id, ntile(private.game_length(p_category) / cardinality(private.parts(p_category))) over (partition by part order by q.level, random()) as n
    from unnest(private.parts(p_category)) part, private.question_pool(p_game, part) q
  ), picked as (
    select distinct on (n, part) n, part, id from pool order by n, part, random()
  )
  insert into private.rounds (game_id, n, question_id, option_order)
  select p_game, row_number() over (order by n, part), id, private.new_order(p_category) from picked;
$$;

-- Hasta 3 inscritos se lo lleva todo el primero; con 4 o 5 cobran dos y desde 6, tres.
-- Solo cobra quien jugó, y lo que sobra es del primero.
create or replace function private.prizes(p_pot integer, p_entrants integer, p_played integer)
returns integer[] language sql immutable set search_path = '' as $$
  select array_remove(array[p_pot - second - third, second, third], 0) from (select
    case when p_entrants >= 4 and p_played >= 2 then p_pot * 3 / 10 else 0 end as second,
    case when p_entrants >= 6 and p_played >= 3 then p_pot / 10 else 0 end as third) x;
$$;

-- Clasificación. En un empate va antes quien tardó menos en responder
create or replace function private.standings(p_id uuid)
returns table (user_id uuid, games integer, busy boolean, score integer, prize integer, place integer)
language sql stable set search_path = '' as $$
  select e.user_id, count(g.id)::integer, coalesce(bool_or(g.finished_at is null) filter (where g.id is not null), false),
    coalesce(sum(g.score), 0)::integer, e.prize,
    (row_number() over (order by count(g.id) = 0, coalesce(sum(g.score), 0) desc, sum(r.spent), e.joined_at))::integer
  from private.entrants e
  left join private.games g on g.tournament = e.tournament and g.user_id = e.user_id
  left join lateral (select sum(answered_at - served_at) as spent from private.rounds where game_id = g.id) r on true
  where e.tournament = p_id
  group by e.user_id, e.prize, e.joined_at;
$$;

create or replace function private.money_text(p_currency text, p_n integer)
returns text[] language sql immutable set search_path = '' as $$
  select case p_currency when 'coins' then array[p_n || ' de oro', p_n || ' gold']
    when 'silver' then array[p_n || ' de plata', p_n || ' silver']
    when 'rubies' then array[p_n || case p_n when 1 then ' rubí' else ' rubíes' end, p_n || case p_n when 1 then ' ruby' else ' rubies' end]
    else array[p_n || case p_n when 1 then ' diamante' else ' diamantes' end, p_n || case p_n when 1 then ' diamond' else ' diamonds' end] end;
$$;

-- Casa de cambio: solo de la divisa más cara a la siguiente, y el cambista se queda una décima parte.
-- worth: lo que vale en la tienda; get: lo que entrega
create or replace function private.rates()
returns table (source text, target text, give integer, get integer, worth integer) language sql immutable set search_path = '' as $$
  values ('rubies', 'diamonds', 1, 9, 10), ('diamonds', 'coins', 1, 18, 20), ('coins', 'silver', 10, 27, 30);
$$;
create or replace function public.exchange_money(p_from text, p_amount integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_rate record;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  select * into v_rate from private.rates() where source = p_from;
  if not found or p_amount is null or p_amount not between v_rate.give and 100000 or p_amount % v_rate.give <> 0 then raise exception 'bad_amount'; end if;
  perform private.pay(v_uid, p_from, p_amount);
  perform private.add_money(v_uid, v_rate.target, p_amount / v_rate.give * v_rate.get);
  return private.wallet_json(v_uid);
end $$;
-- Regalo de la cuenta creadora: el dinero y su mensaje. Se llama a mano, desde el servidor
create or replace function private.present(p_user uuid, p_currency text, p_n integer, p_es text[], p_en text[])
returns void language plpgsql volatile set search_path = '' as $$
begin
  if p_currency not in ('coins', 'silver', 'diamonds', 'rubies') or p_n < 1 then raise exception 'bad_amount'; end if;
  perform private.open_wallet(p_user);
  perform private.add_money(p_user, p_currency, p_n);
  insert into private.notices (user_id, es, en, prize) values (p_user, p_es, p_en, jsonb_build_object(p_currency, p_n));
end $$;

-- Reparte los torneos que ya acabaron: al llegar la hora (con 5 minutos para terminar la partida empezada)
-- o antes, si está lleno y todos jugaron sus 3 partidas. Se llama al entrar al juego y al mirar los torneos.
create or replace function private.settle_tournaments()
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_t      private.tournaments;
  v_played integer;
  v_prizes integer[];
  v_host   text;
  v_best   record;
begin
  if not pg_try_advisory_xact_lock(hashtext('settle_tournaments')) then return; end if;
  for v_t in
    select * from private.tournaments t
    where paid_at is null and (now() >= ends_at + interval '5 minutes' or (
      (now() >= ends_at or (select count(*) from private.entrants where tournament = t.id) = places)
      and not exists (select 1 from private.standings(t.id) s where s.busy or (now() < t.ends_at and s.games < 3))))
    for update skip locked
  loop
    -- Una partida a medias se cierra con los puntos que llevaba: la tabla ya no puede cambiar
    update private.rounds set answered_at = now(), timed_out = true
    where answered_at is null and game_id in (select id from private.games where tournament = v_t.id);
    update private.games set finished_at = now() where tournament = v_t.id and finished_at is null;
    select count(*) into v_played from private.standings(v_t.id) where games > 0;
    v_t.refunded := v_played = 0 or v_t.pot = v_t.entry; -- nadie jugó o no se inscribió nadie más
    v_prizes := private.prizes(v_t.pot, v_t.pot / v_t.entry, v_played);
    update private.entrants e set prize = case when v_t.refunded then v_t.entry else coalesce(v_prizes[s.place], 0) end
    from private.standings(v_t.id) s where e.tournament = v_t.id and e.user_id = s.user_id;
    perform private.add_money(user_id, v_t.currency, prize) from private.entrants where tournament = v_t.id and prize > 0;
    update private.tournaments set paid_at = now(), refunded = v_t.refunded where id = v_t.id;

    select nickname into v_host from private.profiles where user_id = v_t.host;
    select p.nickname, s.score into v_best from private.standings(v_t.id) s join private.profiles p on p.user_id = s.user_id
    where s.place = 1;
    insert into private.notices (user_id, es, en)
    select s.user_id,
      array[coalesce('Torneo de ' || v_host, 'Torneo'), case
        when v_t.refunded then 'Faltaron rivales, así que recuperaste tu entrada: ' || m.txt[1] || '.'
        when s.prize > 0 then '¡Puesto ' || s.place || ' con ' || s.score || ' puntos! Ganaste ' || m.txt[1] || '.'
        else 'Terminaste en el puesto ' || s.place || ' con ' || s.score || ' puntos. Ganó ' || v_best.nickname || ' con ' || v_best.score || '.' end],
      array[coalesce(v_host || '’s tournament', 'Tournament'), case
        when v_t.refunded then 'There were not enough rivals, so you got your entry back: ' || m.txt[2] || '.'
        when s.prize > 0 then 'Place ' || s.place || ' with ' || s.score || ' points! You won ' || m.txt[2] || '.'
        else 'You finished in place ' || s.place || ' with ' || s.score || ' points. ' || v_best.nickname || ' won with ' || v_best.score || '.' end]
    from private.standings(v_t.id) s, lateral (select private.money_text(v_t.currency, s.prize) as txt) m;
  end loop;
end $$;

-- Suma (o resta, si p_n es negativo) a la billetera; null si no alcanza
create or replace function private.add_money(p_user uuid, p_currency text, p_n integer)
returns boolean language sql volatile set search_path = '' as $$
  update private.wallets set
    coins = coins + case p_currency when 'coins' then p_n else 0 end,
    silver = silver + case p_currency when 'silver' then p_n else 0 end,
    diamonds = diamonds + case p_currency when 'diamonds' then p_n else 0 end,
    rubies = rubies + case p_currency when 'rubies' then p_n else 0 end
  where user_id = p_user and case p_currency when 'coins' then coins when 'silver' then silver when 'rubies' then rubies else diamonds end + p_n >= 0
  returning true;
$$;

create or replace function private.tournament_json(p_t private.tournaments, p_user uuid, p_table boolean)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('code', p_t.code, 'host', (select nickname from private.profiles where user_id = p_t.host),
    'avatar', private.avatar(p_t.host), 'frame', private.frame(p_t.host), 'mine', coalesce(p_t.host = p_user, false),
    'category', p_t.category, 'currency', p_t.currency, 'entry', p_t.entry, 'places', p_t.places, 'listed', p_t.listed, 'fighters', p_t.fighters,
    'players', (select count(*) from private.entrants where tournament = p_t.id),
    'pot', p_t.pot, 'prizes', to_jsonb(private.prizes(p_t.pot, p_t.pot / p_t.entry, 3)),
    'left', greatest(0, round(extract(epoch from p_t.ends_at - now()))), 'over', p_t.paid_at is not null, 'refunded', p_t.refunded,
    'me', (select to_jsonb(s) - 'user_id' from private.standings(p_t.id) s where s.user_id = p_user),
    'table', case when p_table then (select jsonb_agg(jsonb_build_object('name', p.nickname, 'avatar', private.avatar(s.user_id),
        'frame', private.frame(s.user_id), 'me', s.user_id = p_user, 'games', s.games, 'score', s.score, 'place', s.place, 'prize', s.prize) order by s.place)
      from private.standings(p_t.id) s join private.profiles p on p.user_id = s.user_id) end,
    'wallet', case when p_table then private.wallet_json(p_user) end);
$$;

create or replace function public.list_tournaments()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  perform private.settle_tournaments();
  return jsonb_build_object(
    'mine', coalesce((select jsonb_agg(private.tournament_json(t, v_uid, false) order by t.paid_at desc nulls first, t.ends_at)
      from private.tournaments t join private.entrants e on e.tournament = t.id and e.user_id = v_uid), '[]'::jsonb),
    'open', coalesce((select jsonb_agg(private.tournament_json(t, v_uid, false) order by t.created_at desc) from (
      select t.* from private.tournaments t join private.profiles h on h.user_id = t.host and not h.hidden
      where t.listed and t.paid_at is null and t.ends_at > now()
        and (select count(*) from private.entrants where tournament = t.id) < t.places
        and not exists (select 1 from private.entrants where tournament = t.id and user_id = v_uid)
        and not exists (select 1 from private.blocks b
          where (b.user_id = v_uid and b.blocked = t.host) or (b.user_id = t.host and b.blocked = v_uid))
      order by t.created_at desc limit 30) t), '[]'::jsonb),
    'wallet', private.wallet_json(v_uid));
end $$;

create or replace function public.tournament_info(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  perform private.settle_tournaments();
  return (select private.tournament_json(t, auth.uid(), true) from private.tournaments t where code = p_code);
end $$;

-- Cobra la entrada. El torneo ya está bloqueado
create or replace function private.enter_tournament(p_t private.tournaments, p_user uuid)
returns private.tournaments language plpgsql volatile set search_path = '' as $$
begin
  if p_user is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from private.profiles where user_id = p_user) then raise exception 'no_username'; end if;
  perform private.open_wallet(p_user);
  if private.add_money(p_user, p_t.currency, -p_t.entry) is null then raise exception 'not_enough'; end if;
  insert into private.entrants (tournament, user_id) values (p_t.id, p_user);
  update private.tournaments set pot = pot + entry where id = p_t.id returning * into p_t;
  return p_t;
end $$;

drop function if exists public.create_tournament(text, text, integer, integer, integer, boolean);
create or replace function public.create_tournament(p_category text, p_currency text, p_entry integer, p_places integer, p_hours integer, p_listed boolean, p_fighters boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_t   private.tournaments;
begin
  if (p_currency in ('coins', 'silver', 'diamonds') and p_places in (4, 8, 16, 32) and p_hours in (1, 6, 24, 72)
      and p_entry between 1 and case p_currency when 'diamonds' then 1000 else 10000 end) is not true
     or not private.valid_category(p_category) then
    raise exception 'bad_tournament';
  end if;
  perform pg_advisory_xact_lock(hashtext('create_tournament:' || v_uid));
  if (select count(*) from private.tournaments where host = v_uid and paid_at is null) >= 3 then raise exception 'too_many_tournaments'; end if;
  delete from private.tournaments where paid_at < now() - interval '7 days';
  insert into private.tournaments (host, category, currency, entry, places, listed, fighters, ends_at)
  values (v_uid, p_category, p_currency, p_entry, p_places, coalesce(p_listed, true), coalesce(p_fighters, false) and p_category not like 'words%', now() + make_interval(hours => p_hours)) returning * into v_t;
  v_t := private.enter_tournament(v_t, v_uid);
  return private.tournament_json(v_t, v_uid, true);
end $$;

create or replace function public.join_tournament(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_t   private.tournaments;
begin
  select * into v_t from private.tournaments where code = p_code for update;
  if not found then raise exception 'tournament_closed'; end if;
  if not exists (select 1 from private.entrants where tournament = v_t.id and user_id = v_uid) then -- si ya está, es un reintento de red
    if v_t.paid_at is not null or now() >= v_t.ends_at
       or (select count(*) from private.entrants where tournament = v_t.id) >= v_t.places then
      raise exception 'tournament_closed';
    end if;
    v_t := private.enter_tournament(v_t, v_uid);
  end if;
  return private.tournament_json(v_t, v_uid, true);
end $$;

-- Empieza la siguiente partida, o sigue la que quedó a medias: la pregunta que ya se había visto se da por fallada
create or replace function public.play_tournament(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_t    private.tournaments;
  v_game private.games;
begin
  select * into v_t from private.tournaments where code = p_code and paid_at is null for update;
  if not found or not exists (select 1 from private.entrants where tournament = v_t.id and user_id = v_uid) then
    raise exception 'tournament_closed';
  end if;
  select * into v_game from private.games where tournament = v_t.id and user_id = v_uid and finished_at is null for update;
  if found then
    perform private.close_round(v_game.id, n) from private.rounds
    where game_id = v_game.id and served_at is not null and answered_at is null;
    select * into v_game from private.games where id = v_game.id and finished_at is null;
  end if;
  if v_game.id is null then
    if now() >= v_t.ends_at or (select count(*) from private.games where tournament = v_t.id and user_id = v_uid) >= 3 then
      raise exception 'tournament_closed';
    end if;
    v_game := private.new_game(v_t.category, true, false);
    update private.games set tournament = v_t.id, scroll = null where id = v_game.id; -- sin pergaminos: hay premio en juego
    perform private.deal_tournament(v_game.id, v_t.category);
  end if;
  return jsonb_build_object('id', v_game.id, 'ranked', true, 'saved', true, 'score', v_game.score, 'hits', private.hits(v_game.id),
    'fighters', v_t.fighters, 'skill', private.skill_json(v_game.id));
end $$;

-- El anfitrión lo cancela si sigue solo (recupera la entrada) o cierra las inscripciones
create or replace function public.close_tournament(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_t   private.tournaments;
  v_n   integer;
begin
  select * into v_t from private.tournaments where code = p_code and host = v_uid and paid_at is null for update;
  if not found then raise exception 'tournament_closed'; end if;
  if v_t.pot = v_t.entry then
    perform private.add_money(v_uid, v_t.currency, v_t.entry);
    delete from private.tournaments where id = v_t.id;
    return jsonb_build_object('wallet', private.wallet_json(v_uid));
  end if;
  select count(*) into v_n from private.entrants where tournament = v_t.id;
  update private.tournaments set places = greatest(2, v_n) where id = v_t.id;
  return public.tournament_info(p_code);
end $$;

-- ---------- Conquista ----------
-- Un reino de 12 territorios para tres señores. Los puestos libres y los de quien se va los ocupan
-- guardias, que juega el servidor. El mapa, dibujado, está en conquista.js. Las fases avanzan cuando alguien consulta.
create or replace function private.realm_near(p_at integer)
returns integer[] language sql immutable set search_path = '' as $$
  select (array['{1,8,9}', '{0,2,9}', '{1,3,10}', '{2,4,10}', '{3,5,10}', '{4,6,11}', '{5,7,11}', '{6,8,11}', '{0,7,9}',
    '{0,1,8,10,11}', '{2,3,4,9,11}', '{5,6,7,9,10}'])[p_at + 1]::integer[];
$$;

-- ---------- La Campaña ----------
-- Doce islas en tres mares, para un jugador, o hasta tres aliados, contra uno o dos señores. Cada isla es una parte del mapa. El orden de los señores es el de su
-- fuerza. owner: el reparto al empezar; -1, tierra de nadie; -2, no está en la isla. skill: cuánto aciertan los señores; slow: lo que tardan
-- en responder (ms); miss: cuánto se desvían con los números. goal: lo que pide la tercera estrella ('lands', acabar con n territorios;
-- 'mine', 'port' y 'tower', acabar con ese territorio; 'hits', acertar n; 'bare', no usar comodines; 'siege', que los castillos enemigos pierdan n torres)
create or replace function private.isles()
returns table (id integer, lords text[], category text, owner integer[], castles integer[], mine integer, port integer, tower integer,
  turns integer, skill numeric, slow integer, miss numeric, levels integer[], goal text, goal_n integer)
language sql immutable set search_path = '' as $$
  select i.id, i.lords::text[], i.category, i.owner::integer[], i.castles::integer[], i.mine, i.port, i.tower,
    i.turns, i.skill, i.slow, i.miss, i.levels::integer[], i.goal, i.goal_n
  from (values
    (1,  '{soldier}',            'mix',       '{-2,0,-1,-1,1,-2,-2,-2,-2,-2,-1,-2}',   '{1,4}',   null, null, null, 6,  0.35, 7000, 0.42, '{1,2}', 'lands', 3),
    (2,  '{jester}',             'games',     '{-2,-2,-2,-2,-2,0,-1,-1,1,-1,-2,-1}',  '{5,8}',   11,   null, null, 8,  0.42, 6300, 0.38, '{1,2}', 'mine',  0),
    (3,  '{bard}',               'music',     '{-1,-1,0,-2,-2,-2,-2,1,-1,-1,-1,-2}',  '{2,7}',   null, 0,    null, 8,  0.46, 5800, 0.35, '{1,2}', 'port',  0),
    (4,  '{alchemist}',          'science',   '{-2,-2,0,-1,-1,-1,1,-2,-2,-2,-1,-1}',  '{2,6}',   null, null, 4,    10, 0.48, 5400, 0.32, '{2}',   'tower', 0),
    (5,  '{chief}',              'general',   '{-1,-1,-1,0,-2,-2,-2,1,-1,-1,-1,-2}',  '{3,7}',   9,    null, 0,    10, 0.56, 5000, 0.30, '{2}',   'hits',  7),
    (6,  '{archer}',             'movies',    '{-2,-2,-2,0,-1,-1,-1,-1,1,-2,-1,-1}',  '{3,8}',   11,   5,    null, 10, 0.57, 4800, 0.28, '{2}',   'lands', 5),
    (7,  '{mammoth,raptor}',     'history',   '{-2,-1,-1,0,-2,-2,2,-1,1,-1,-1,-1}',   '{3,8,6}', 10,   1,    9,    12, 0.60, 4600, 0.26, '{2}',   'bare',  0),
    (8,  '{viking,archer}',      'geography', '{1,-1,2,-2,0,-1,-2,-2,-1,-1,-1,-1}',   '{4,0,2}', 10,   8,    null, 12, 0.61, 4600, 0.25, '{2}',   'mine',  0),
    (9,  '{knight,dragon_baby}', 'mix',       '{1,-1,-1,0,-1,2,-2,-2,-1,-1,-1,-1}',   '{3,0,5}', 4,    null, 9,    12, 0.62, 4400, 0.23, '{2,3}', 'tower', 0),
    (10, '{sorceress,jester}',   'myths',     '{-1,-2,-1,0,-2,2,-1,-1,1,-1,-1,-1}',   '{3,8,5}', 10,   0,    9,    12, 0.65, 4200, 0.21, '{2,3}', 'hits',  8),
    (11, '{griffin,viking}',     'mix',       '{-2,-1,2,-1,0,-1,-1,-1,1,-1,-1,-1}',   '{4,8,2}', 11,   6,    9,    15, 0.68, 3900, 0.19, '{2,3}', 'lands', 5),
    (12, '{dragon,dragon_elder}','mix',       '{1,1,-1,0,0,-1,2,-1,-1,-1,-1,-1}',     '{3,0,6}', 10,   5,    9,    15, 0.72, 3500, 0.17, '{2,3}', 'siege', 1)
  ) as i (id, lords, category, owner, castles, mine, port, tower, turns, skill, slow, miss, levels, goal, goal_n);
$$;

-- Oro del cofre de una isla: se abre con sus tres estrellas
create or replace function private.isle_chest(p_isle integer)
returns integer language sql immutable set search_path = '' as $$
  select 30 + 10 * p_isle;
$$;

-- Lo que ve el jugador de una isla
create or replace function private.isle_json(p_isle integer)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('id', id, 'lords', lords, 'category', category, 'owner', owner, 'castles', castles, 'mine', mine, 'port', port, 'tower', tower,
    'turns', turns, 'goal', goal, 'n', goal_n, 'chest', private.isle_chest(id)) from private.isles() where id = p_isle;
$$;

-- El bando de un puesto, que es también el dueño de los territorios: en una isla, el 3 y el 4 van con el 0
create or replace function private.side(p_seat integer)
returns integer language sql immutable set search_path = '' as $$
  select case when p_seat > 2 then 0 else p_seat end;
$$;

-- El castillo de cada puesto
drop function if exists private.realm_castle(integer); -- antes no había islas
create or replace function private.realm_castle(p_seat integer, p_isle integer default null)
returns integer language sql immutable set search_path = '' as $$
  select case when p_isle is null then (array[3, 6, 0])[p_seat + 1] else (select castles[p_seat + 1] from private.isles() where id = p_isle) end;
$$;

-- ¿Lo mueve el servidor? Los puestos vacíos, quien se fue y quien lleva un rato sin aparecer
create or replace function private.is_guard(p_seat private.realm_players)
returns boolean language sql volatile set search_path = '' as $$
  select p_seat.user_id is null or p_seat.has_left or p_seat.seen < clock_timestamp() - interval '15 seconds';
$$;

-- Señor cuyo castillo se ataca, o null si no es el castillo de quien lo tiene
drop function if exists private.realm_siege(integer[], integer);
create or replace function private.realm_siege(p_owner integer[], p_target integer, p_isle integer default null)
returns integer language sql immutable set search_path = '' as $$
  select s from generate_series(0, 2) s where private.realm_castle(s, p_isle) = p_target and p_owner[p_target + 1] = s;
$$;

-- Territorios que puede atacar: los vecinos; con las alas, cualquiera, y quien tiene el puerto de una isla, los que dan al mar, menos los
-- castillos. Al mar dan los del borde del mapa (de 0 a 8) y los que tienen al lado uno que no está en la isla
drop function if exists private.realm_targets(integer[], integer, boolean);
create or replace function private.realm_targets(p_owner integer[], p_seat integer, p_winged boolean, p_isle integer default null)
returns setof integer language sql immutable set search_path = '' as $$
  select t from generate_series(0, 11) t
  where p_owner[t + 1] not in (p_seat, -2)
    and (p_winged or exists (select 1 from unnest(private.realm_near(t)) n where p_owner[n + 1] = p_seat)
      or p_isle is not null and p_owner[(select port from private.isles() where id = p_isle) + 1] = p_seat
        and (t < 9 or exists (select 1 from unnest(private.realm_near(t)) n where p_owner[n + 1] = -2))
        and private.realm_siege(p_owner, t, p_isle) is null);
$$;

create or replace function private.realm_limit(p_realm private.realms)
returns integer language sql immutable set search_path = '' as $$
  select case when p_realm.number is null then 12000 else 18000 end;
$$;

-- Empieza la partida: guardias en los puestos libres y tres territorios para cada señor
create or replace function private.begin_realm(p_realm uuid)
returns void language plpgsql volatile set search_path = '' as $$
begin
  insert into private.realm_players (realm, seat)
  select p_realm, s from generate_series(0, 2) s on conflict do nothing;
  update private.realms set phase = 'choose', turn = 1, attacker = 0, target = null, winged = false, theme = null,
    owner = '{2,2,0,0,0,1,1,1,2,-1,-1,-1}', forts = '{}', asked = '{}', numbers = '{}', question = null, number = null,
    outcome = null, places = null, starts_at = clock_timestamp() + interval '3.5 seconds', ends_at = clock_timestamp() + interval '18.5 seconds'
  where id = p_realm;
end $$;

-- Lo mismo en una isla: entran sus señores y empieza el bando de los jugadores
create or replace function private.begin_isle(p_realm uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_isle  record;
  v_first integer := private.next_ally(p_realm, 0);
begin
  select i.* into v_isle from private.isles() i join private.realms r on r.isle = i.id where r.id = p_realm;
  insert into private.realm_players (realm, seat) select p_realm, s from generate_series(1, cardinality(v_isle.lords)) s;
  update private.realm_players set led = 1 where realm = p_realm and seat = v_first;
  update private.realms set phase = 'choose', turn = 1, attacker = v_first, target = null, winged = false, theme = null,
    owner = v_isle.owner, forts = array_remove(array[v_isle.tower], null), asked = '{}', numbers = '{}', question = null, number = null,
    outcome = null, places = null, starts_at = clock_timestamp() + interval '4.5 seconds', ends_at = clock_timestamp() + interval '29.5 seconds'
  where id = p_realm;
end $$;

-- Quién elige el ataque de un bando: los aliados se turnan, y quien no está se salta su vez
create or replace function private.next_ally(p_realm uuid, p_side integer)
returns integer language sql volatile set search_path = '' as $$
  select seat from private.realm_players p where realm = p_realm and private.side(seat) = p_side
  order by private.is_guard(p), led, seat limit 1;
$$;

-- Lanza un ataque: elige la pregunta y lo que van a responder los guardias
create or replace function private.open_attack(p_realm uuid, p_target integer, p_winged boolean, p_theme text)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_realm  private.realms;
  v_theme  text;
  v_skill  numeric;
  v_number private.numbers;
  v_isle   record;
  v_crew   integer;
begin
  select * into v_realm from private.realms where id = p_realm;
  select * into v_isle from private.isles() where id = v_realm.isle; -- en las demás partidas, todo null
  -- Contra varios aliados, los señores aciertan más, responden antes y se desvían menos: así ganar sigue costando
  select count(*) into v_crew from private.realm_players p where realm = p_realm and private.side(seat) = 0 and not private.is_guard(p);
  if v_isle.id is not null and v_crew > 1 then
    v_isle.skill := 1 - (1 - v_isle.skill) * power(0.8, v_crew - 1);
    v_isle.slow := greatest(2600, v_isle.slow - 600 * (v_crew - 1));
    v_isle.miss := v_isle.miss * power(0.85, v_crew - 1);
  end if;
  v_realm.question := null;
  v_realm.number := null;
  if private.realm_siege(v_realm.owner, p_target, v_realm.isle) is not null then
    select n.* into v_number from private.numbers n left join private.number_translations t on t.number_id = n.id and t.lang = private.lang()
    where n.active and n.id <> all (v_realm.numbers)
    order by t.lang is null, (select count(*) from private.realm_players me join private.realm_players was on was.user_id = me.user_id
        join private.realms r on r.id = was.realm where me.realm = p_realm and n.id = any (r.numbers)), random() limit 1;
    v_realm.number := v_number.id;
  end if;
  if v_realm.number is null then
    v_theme := coalesce(p_theme, nullif(v_realm.category, 'mix'), (private.mix())[1 + floor(random() * cardinality(private.mix()))::integer]);
    -- Medias y difíciles: las fáciles, solo si ya salieron todas. En una isla, las de su dificultad
    select q.id into v_realm.question from private.questions_of(v_theme) q left join (
      select x.question_id, max(x.at) as at from private.realm_players p, private.seen_questions(p.user_id) x
      where p.realm = p_realm and p.user_id is not null group by 1) s on s.question_id = q.id
    left join private.translations t on t.question_id = q.id and t.lang = private.lang()
    order by q.id = any (v_realm.asked), t.lang is null, case when v_isle.id is null then q.level = 1 else q.level <> all (v_isle.levels) end,
      s.at nulls first, random() limit 1;
  end if;
  update private.realms set phase = 'question', target = p_target, winged = p_winged, theme = v_theme, outcome = null,
    question = v_realm.question, number = v_realm.number, options = private.new_order('general'),
    asked = asked || array_remove(array[v_realm.question], null), numbers = numbers || array_remove(array[v_realm.number], null),
    starts_at = clock_timestamp() + interval '2.4 seconds'
  where id = p_realm returning * into v_realm;
  update private.realms set ends_at = starts_at + private.realm_limit(v_realm) * interval '1 millisecond' + interval '1.2 seconds' where id = p_realm;

  -- Los guardias aciertan más cuanto más nivel tengan los jugadores: de 5 a 7 de cada 10. Los señores de las islas, según la isla, y el
  -- segundo un poco menos. En una isla, por el aliado que no está no responde nadie mientras quede otro jugando
  select 0.5 + 0.04 * least(5, avg(private.level_of(private.points(p.user_id)))) into v_skill
  from private.realm_players p where p.realm = p_realm and p.user_id is not null;
  update private.realm_players p set choice = null, ms = null, removed = null, spied = null, frozen_ms = 0, automatic = false where p.realm = p_realm;
  update private.realm_players p set automatic = true where p.realm = p_realm and p.user_id is not null and private.is_guard(p);
  update private.realm_players p set ms = coalesce(v_isle.slow, 4000) + floor(random() * case when v_isle.id is null then 6500 else 4000 end)::integer,
    choice = case when v_realm.number is null then
        case when random() < case when p.user_id is null then coalesce(v_isle.skill - case p.seat when 2 then 0.08 else 0 end, v_skill) else v_skill end then array_position(v_realm.options, 0::smallint) - 1
          else (array_position(v_realm.options, 0::smallint) + floor(random() * 3)::integer) % 4 end
      else least(v_number.high, greatest(v_number.low, v_number.answer
        + round((random() + random() + random() - 1.5) * (v_number.high - v_number.low) * coalesce(v_isle.miss, 0.25))::integer)) end
  where p.realm = p_realm and p.hp > 0 and private.is_guard(p) and (v_isle.id is null or v_crew = 0 or private.side(p.seat) > 0);
end $$;

-- Resuelve el ataque cuando ya respondieron todos o se acabó el tiempo
create or replace function private.close_attack(p_realm uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_realm   private.realms;
  v_number  private.numbers;
  v_correct integer;
  v_a       private.realm_players;
  v_d       private.realm_players;
  v_siege   integer;
  v_won     boolean;
  v_held    boolean;
  v_kind    text;
begin
  select * into v_realm from private.realms where id = p_realm;
  select * into v_number from private.numbers where id = v_realm.number;
  v_correct := coalesce(v_number.answer, array_position(v_realm.options, 0::smallint) - 1);
  v_siege := private.realm_siege(v_realm.owner, v_realm.target, v_realm.isle);
  -- Con el Pergamino de la Llama, quien ataca responde como si hubiera tardado un segundo menos
  update private.realm_players p set ms = greatest(0, ms - 1000) where realm = p_realm and seat = v_realm.attacker and not automatic
    and exists (select 1 from private.wallets where user_id = p.user_id and scroll = 'scroll_flame');
  -- Por cada bando cuenta su mejor respuesta: la acertada (o la más cercana) y, entre iguales, la más rápida
  select * into v_a from private.realm_players where realm = p_realm and private.side(seat) = private.side(v_realm.attacker)
  order by case when v_number.id is null then (choice is distinct from v_correct)::integer else abs(choice - v_correct) end, ms, seat limit 1;
  select * into v_d from private.realm_players where realm = p_realm and private.side(seat) = v_realm.owner[v_realm.target + 1]
  order by case when v_number.id is null then (choice is distinct from v_correct)::integer else abs(choice - v_correct) end, ms, seat limit 1;

  if v_realm.number is null then
    v_won := v_a.choice = v_correct and (v_d.id is null or v_d.choice is distinct from v_correct or v_a.ms < v_d.ms);
    v_held := v_d.choice = v_correct;
  else
    v_won := v_a.choice is not null and (v_d.choice is null
      or (abs(v_a.choice - v_correct), v_a.ms) < (abs(v_d.choice - v_correct), v_d.ms));
    v_held := v_d.choice is not null;
  end if;
  v_won := coalesce(v_won, false);
  v_held := not v_won and coalesce(v_held, false);

  if not v_won then
    v_kind := case when v_d.id is null then 'fail' else 'hold' end;
  elsif v_siege is not null then
    v_d.hp := v_d.hp - 1; -- el castillo es de todo el bando
    update private.realm_players set hp = v_d.hp where realm = p_realm and private.side(seat) = private.side(v_d.seat);
    v_kind := case when v_d.hp = 0 then 'fall' else 'siege' end;
    if v_d.hp = 0 then -- todo lo suyo pasa a quien lo derrotó
      v_realm.owner := array_replace(v_realm.owner, private.side(v_d.seat), private.side(v_a.seat));
    end if;
  elsif v_realm.target = any (v_realm.forts) then
    v_kind := 'breach';
    v_realm.forts := array_remove(v_realm.forts, v_realm.target::integer);
  else
    v_kind := 'conquer';
    v_realm.owner[v_realm.target + 1] := private.side(v_a.seat);
    if v_realm.target = (select tower from private.isles() where id = v_realm.isle) then v_realm.forts := v_realm.forts || v_realm.target::integer; end if; -- quien toma la torre la repara
  end if;

  if v_kind in ('conquer', 'siege', 'fall') then update private.realm_players set lost = lost + 1 where realm = p_realm and private.side(seat) = private.side(v_d.seat); end if;

  -- Acertar da 50 puntos a cualquiera; en las de número, quedarse a menos del 5 %. Lo que gana un bando es para todos sus aliados. Lo que
  -- responde un guardia por un ausente no le suma
  update private.realm_players p set hits = hits + x.hit::integer,
    score = score + 50 * x.hit::integer
      + case when private.side(p.seat) = private.side(v_a.seat) and v_won then case v_kind when 'fall' then 150 else 40 end
        when private.side(p.seat) = private.side(v_d.seat) and v_held then 30 else 0 end
  from (select o.id, coalesce(case when v_number.id is null then o.choice = v_correct
      else abs(o.choice - v_correct) <= (v_number.high - v_number.low) * 0.05 end, false) as hit
    from private.realm_players o where o.realm = p_realm) x
  where p.id = x.id and not p.automatic;
  perform private.track(p.user_id, jsonb_build_object('hits', 1, coalesce(q.category, 'numbers'), 1))
  from private.realm_players p left join private.questions q on q.id = v_realm.question
  where p.realm = p_realm and p.user_id is not null and v_number.id is null and p.choice = v_correct and not p.automatic;
  if v_kind = 'conquer' then
    perform private.track(user_id, '{"lands": 1}') from private.realm_players
    where realm = p_realm and private.side(seat) = private.side(v_a.seat) and user_id is not null and not automatic;
  end if;

  update private.realms set phase = 'reveal', owner = v_realm.owner, forts = v_realm.forts,
    starts_at = clock_timestamp(), ends_at = clock_timestamp() + case when v_number.id is null then interval '4.5 seconds' else interval '6 seconds' end,
    outcome = jsonb_build_object('kind', v_kind, 'correct', v_correct, 'defender', private.side(v_d.seat), 'picks', (
      select jsonb_agg(jsonb_build_object('seat', seat, 'choice', choice, 'ms', ms) order by seat)
      from private.realm_players where realm = p_realm and (hp > 0 or private.side(seat) = private.side(v_d.seat))
        and (v_realm.isle is null or ms is not null or not automatic))) -- sin el aliado que se fue
  where id = p_realm;
end $$;

-- Reparte puntos y monedas: 1 de plata por acierto y 1 de oro cada 3; quien gana suma 3 de plata y 5 de oro
create or replace function private.close_realm(p_realm uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_realm private.realms;
  v_seat  record;
  v_list  jsonb := '[]';
  v_paid  boolean;
begin
  select * into v_realm from private.realms where id = p_realm;
  if v_realm.isle is not null then perform private.close_isle(p_realm); return; end if;
  for v_seat in
    select p.*, l.lands, row_number() over (order by p.hp > 0 desc, l.lands desc, p.hp desc, p.score desc, p.seat) as place
    from private.realm_players p, lateral (select count(*)::integer as lands from unnest(v_realm.owner) o where o = p.seat) l
    where p.realm = p_realm order by place
  loop
    v_seat.score := v_seat.score + 20 * v_seat.lands + case when v_seat.place = 1 then 200 else 0 end;
    update private.realm_players set score = v_seat.score where id = v_seat.id;
    v_paid := v_seat.user_id is not null and not v_seat.has_left and v_seat.hits > 0; -- quien no acertó nada no jugó
    if v_paid then
      insert into private.games (user_id, category, ranked, score, finished_at) values (v_seat.user_id, 'conquest', true, v_seat.score, clock_timestamp());
      perform private.open_wallet(v_seat.user_id);
      update private.wallets set coins = coins + 2 * v_seat.hits + case when v_seat.place = 1 then 20 else 0 end where user_id = v_seat.user_id;
      perform private.add_silver(v_seat.user_id, 2 * v_seat.hits + case when v_seat.place = 1 then 10 else 0 end);
      perform private.track(v_seat.user_id, '{"duels": 1, "conquest": 1}'::jsonb || case when v_seat.place > 1 then '{}'::jsonb
        when v_realm.open or (select count(*) from private.realm_players where realm = p_realm and user_id is not null) < 2 then '{"wins": 1, "crowns": 1}'::jsonb
        else '{"wins": 1, "crowns": 1, "friend": 1}'::jsonb end);
    end if;
    v_list := v_list || jsonb_build_object('seat', v_seat.seat, 'place', v_seat.place, 'lands', v_seat.lands, 'score', v_seat.score,
      'coins', case when v_paid then 2 * v_seat.hits + case when v_seat.place = 1 then 20 else 0 end else 0 end,
      'silver', case when v_paid then 2 * v_seat.hits + case when v_seat.place = 1 then 10 else 0 end else 0 end);
  end loop;
  update private.realms set phase = 'finished', places = v_list where id = p_realm;
end $$;

-- Fin de una isla: estrellas, cofre y premios. Cada aliado gana los suyos. Los puntos se cuentan como siempre, pero al ranking solo sube
-- lo que mejora la marca de cada uno en la isla
create or replace function private.close_isle(p_realm uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_realm  private.realms;
  v_isle   record;
  v_me     private.realm_players;
  v_old    private.campaign;
  v_places jsonb;
  v_first  boolean; -- ganó el bando de los jugadores
  v_won    boolean;
  v_lands  integer;
  v_goal   boolean;
  v_marks  integer;
  v_best   integer;
  v_stars  integer; -- las nuevas
  v_chest  integer;
  v_gems   integer;
  v_sea    boolean;
  v_all    boolean;
  v_silver integer;
  v_coins  integer;
  v_points integer;
begin
  select * into v_realm from private.realms where id = p_realm;
  select * into v_isle from private.isles() where id = v_realm.isle;
  select jsonb_agg(jsonb_build_object('seat', side, 'place', place, 'lands', lands) order by place) into v_places from (
    select t.side, l.lands, row_number() over (order by t.hp > 0 desc, l.lands desc, t.hp desc, t.score desc, t.side) as place
    from (select private.side(seat) as side, max(hp) as hp, max(score) as score from private.realm_players where realm = p_realm group by 1) t,
      lateral (select count(*)::integer as lands from unnest(v_realm.owner) o where o = t.side) l) x;
  update private.realm_players p set score = p.score + 20 * (x ->> 'lands')::integer + case when x ->> 'place' = '1' then 200 else 0 end
  from jsonb_array_elements(v_places) x where p.realm = p_realm and private.side(p.seat) = (x ->> 'seat')::integer;
  v_first := v_places -> 0 ->> 'seat' = '0';
  v_lands := (select count(*) from unnest(v_realm.owner) o where o = 0);
  for v_me in select * from private.realm_players where realm = p_realm and private.side(seat) = 0 and user_id is not null and not has_left order by seat loop
    v_won := v_first and v_me.hits > 0;
    v_goal := case v_isle.goal
      when 'lands' then v_lands >= v_isle.goal_n
      when 'hits' then v_me.hits >= v_isle.goal_n
      when 'bare' then cardinality(v_me.used) = 0
      when 'siege' then (select sum(3 - hp) from private.realm_players where realm = p_realm and private.side(seat) > 0) >= v_isle.goal_n
      else v_realm.owner[case v_isle.goal when 'mine' then v_isle.mine when 'port' then v_isle.port else v_isle.tower end + 1] = 0 end;
    v_marks := case when v_won then 1 + case when v_me.lost = 0 then 2 else 0 end + case when v_goal then 4 else 0 end else 0 end;
    v_old := null;
    select * into v_old from private.campaign where user_id = v_me.user_id and isle = v_realm.isle;
    v_best := coalesce(v_old.marks, 0) | v_marks;
    v_stars := (select sum(((v_best >> b) & 1) - ((coalesce(v_old.marks, 0) >> b) & 1)) from generate_series(0, 2) b);
    v_points := case when v_won then greatest(0, v_me.score - coalesce(v_old.score, 0)) else 0 end;
    if v_won then
      insert into private.campaign (user_id, isle, marks, score) values (v_me.user_id, v_realm.isle, v_best, v_me.score)
      on conflict (user_id, isle) do update set marks = excluded.marks, score = greatest(campaign.score, excluded.score);
    end if;
    if v_points > 0 then
      insert into private.games (user_id, category, ranked, score, finished_at) values (v_me.user_id, 'conquest', true, v_points, clock_timestamp());
    end if;
    v_chest := 0; v_sea := false; v_all := false;
    if v_best = 7 and v_old.marks is distinct from 7 then -- el cofre de la isla y, si era la que faltaba, el de su mar y el de los tres
      v_chest := private.isle_chest(v_realm.isle) + private.lucky(v_me.user_id, private.isle_chest(v_realm.isle));
      select count(*) filter (where (isle - 1) / 4 = (v_realm.isle - 1) / 4) = 4, count(*) = 12 into v_sea, v_all from private.campaign where user_id = v_me.user_id and marks = 7;
    end if;
    v_gems := 2 * v_sea::integer + 4 * v_all::integer;
    v_silver := 2 * v_me.hits + v_me.mined + 15 * v_stars;
    v_coins := 2 * v_me.hits + v_chest;
    perform private.open_wallet(v_me.user_id);
    perform private.add_silver(v_me.user_id, v_silver);
    update private.wallets set coins = coins + v_coins, diamonds = diamonds + v_gems,
      owned = case when v_all and not ('title_sea' = any (owned)) then owned || 'title_sea'::text else owned end
    where user_id = v_me.user_id;
    if v_me.hits > 0 then
      perform private.track(v_me.user_id, '{"duels": 1, "conquest": 1}'::jsonb || case when v_won then '{"wins": 1, "crowns": 1, "isles": 1}'::jsonb else '{}'::jsonb end);
    end if;
    update private.realm_players set loot = jsonb_build_object('marks', v_marks, 'best', v_best, 'stars', v_stars,
      'first', v_won and v_old.marks is null, 'silver', v_silver, 'mined', v_me.mined, 'coins', v_coins, 'chest', v_chest, 'diamonds', v_gems,
      'sea', v_sea, 'all', v_all, 'points', v_points) where id = v_me.id;
  end loop;
  update private.realms set phase = 'finished', places = v_places where id = p_realm;
end $$;

-- Pasa al siguiente turno. En cada ronda empieza uno distinto y nadie ataca dos veces seguidas; si son dos, se turnan
create or replace function private.next_turn(p_realm uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_realm private.realms;
  v_side  integer;
  v_seat  integer;
  v_isle  record;
  v_sides integer := (select count(distinct private.side(seat)) from private.realm_players where realm = p_realm);
begin
  select * into v_realm from private.realms where id = p_realm;
  select * into v_isle from private.isles() where id = v_realm.isle;
  loop
    v_realm.turn := v_realm.turn + 1;
    if v_realm.turn > coalesce(v_isle.turns, 15) or (select count(distinct private.side(seat)) from private.realm_players where realm = p_realm and hp > 0) < 2 then
      perform private.close_realm(p_realm);
      return;
    end if;
    v_side := case v_sides when 2 then (v_realm.turn - 1) % 2 else ((v_realm.turn - 1) % 3 + (v_realm.turn - 1) / 3) % 3 end;
    exit when exists (select 1 from private.realm_players where realm = p_realm and private.side(seat) = v_side and hp > 0)
      and exists (select 1 from private.realm_targets(v_realm.owner, v_side, false, v_realm.isle));
  end loop;
  v_seat := private.next_ally(p_realm, v_side);
  update private.realm_players set led = v_realm.turn where realm = p_realm and seat = v_seat;
  update private.realm_players set mined = mined + 3 where realm = p_realm and private.side(seat) = v_side and v_realm.owner[v_isle.mine + 1] = v_side; -- la mina paga a cada uno del bando que la tiene en su turno
  update private.realms set phase = 'choose', turn = v_realm.turn, attacker = v_seat, target = null, winged = false, theme = null,
    starts_at = clock_timestamp(), ends_at = clock_timestamp() + case when v_isle.id is null then interval '15 seconds' else interval '20 seconds' end where id = p_realm;
end $$;

-- Hace avanzar la partida hasta donde debería ir a esta hora
create or replace function private.sync_realm(p_realm uuid)
returns private.realms language plpgsql volatile set search_path = '' as $$
declare
  v_realm private.realms;
  v_now   timestamptz := clock_timestamp();
  v_guard boolean;
begin
  for i in 1..3 loop
    select * into v_realm from private.realms where id = p_realm for update;
    if v_realm.phase = 'lobby' then
      exit when not v_realm.open or (v_now < v_realm.ends_at and (select count(*) from private.realm_players where realm = p_realm) < 3);
      perform private.begin_realm(p_realm);
    elsif v_realm.phase = 'choose' then
      select private.is_guard(p) into v_guard from private.realm_players p where realm = p_realm and seat = v_realm.attacker;
      exit when v_now < case when v_guard then least(v_realm.ends_at, v_realm.starts_at + interval '2.2 seconds') else v_realm.ends_at end;
      -- Los guardias prefieren tierra de nadie y dejan los castillos para el final. En las islas van también a por la mina, el puerto y la torre
      perform private.open_attack(p_realm, (select t from private.realm_targets(v_realm.owner, private.side(v_realm.attacker), false, v_realm.isle) t
        order by random() * (case when v_realm.owner[t + 1] < 0 then 2 when private.realm_siege(v_realm.owner, t, v_realm.isle) is not null then 0.8 else 1 end
          + case when exists (select 1 from private.isles() where id = v_realm.isle and t in (mine, port, tower)) then 0.8 else 0 end) desc
        limit 1), false, null);
    elsif v_realm.phase = 'question' then
      -- Se espera a los jugadores; a los guardias, solo si no juega nadie más (lo que tardan ya está decidido)
      exit when v_now < v_realm.ends_at and exists (select 1 from private.realm_players p
        where p.realm = p_realm and p.hp > 0 and (p.ms is null and not private.is_guard(p)
          or v_now < v_realm.starts_at + p.ms * interval '1 millisecond' and private.is_guard(p)
            and not exists (select 1 from private.realm_players o where o.realm = p_realm and o.hp > 0 and not private.is_guard(o))));
      perform private.close_attack(p_realm);
    elsif v_realm.phase = 'reveal' then
      exit when v_now < v_realm.ends_at;
      perform private.next_turn(p_realm);
    else exit;
    end if;
  end loop;
  select * into v_realm from private.realms where id = p_realm;
  return v_realm;
end $$;

create or replace function private.own_seat(p_id uuid)
returns private.realm_players language plpgsql volatile set search_path = '' as $$
declare v_me private.realm_players;
begin
  -- Primero se bloquea el reino y después sus puestos: siempre en este orden, para que dos jugadores no se esperen entre sí
  perform 1 from private.realms r where r.id = (select realm from private.realm_players where id = p_id) for update;
  select * into v_me from private.realm_players where id = p_id;
  if not found or v_me.user_id is distinct from auth.uid() then raise exception 'room_not_found'; end if;
  return v_me;
end $$;

create or replace function private.realm_json(p_id uuid)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_me    private.realm_players;
  v_realm private.realms;
  v_now   timestamptz;
  v_shown boolean;
begin
  select * into v_me from private.realm_players where id = p_id;
  v_realm := private.sync_realm(v_me.realm);
  select * into v_me from private.realm_players where id = p_id;
  v_now := clock_timestamp();
  v_shown := v_realm.phase = 'reveal' or (v_realm.phase = 'question' and v_now >= v_realm.starts_at);
  return jsonb_build_object('phase', v_realm.phase, 'code', v_realm.code, 'open', v_realm.open, 'category', v_realm.category,
    'turn', v_realm.turn, 'turns', coalesce((select turns from private.isles() where id = v_realm.isle), 15), 'isle', private.isle_json(v_realm.isle), 'loot', v_me.loot, 'attacker', v_realm.attacker, 'target', v_realm.target, 'winged', v_realm.winged,
    'theme', v_realm.theme, 'owner', v_realm.owner, 'forts', v_realm.forts, 'number', v_realm.number is not null,
    'starts_in', round(extract(epoch from v_realm.starts_at - v_now) * 1000), 'ends_in', round(extract(epoch from v_realm.ends_at - v_now) * 1000),
    'limit', private.realm_limit(v_realm),
    'question', case when v_shown and v_realm.number is not null then (
        select jsonb_build_object('es', jsonb_build_object('q', es_q), 'en', jsonb_build_object('q', en_q), 'low', low, 'high', high)
          || coalesce((select jsonb_build_object(t.lang, jsonb_build_object('q', t.q)) from private.number_translations t where t.number_id = id and t.lang = private.lang()), '{}')
        from private.numbers where id = v_realm.number)
      when v_shown then (select jsonb_build_object(
          'es', jsonb_build_object('q', es_q, 'options', (select jsonb_agg(es_options[o + 1] order by i) from unnest(v_realm.options) with ordinality as t(o, i))),
          'en', jsonb_build_object('q', en_q, 'options', (select jsonb_agg(en_options[o + 1] order by i) from unnest(v_realm.options) with ordinality as t(o, i))))
          || coalesce((select jsonb_build_object(t.lang, jsonb_build_object('q', t.q, 'options', (select jsonb_agg(t.options[o + 1] order by i) from unnest(v_realm.options) with ordinality as x(o, i))))
            from private.translations t where t.question_id = id and t.lang = private.lang()), '{}')
        from private.questions where id = v_realm.question) end,
    'outcome', case when v_realm.phase = 'reveal' then v_realm.outcome end, 'places', v_realm.places,
    'chat', private.chat_json(p_id),
    'invited', case when v_realm.phase = 'lobby' and (select count(*) from private.realm_players where realm = v_realm.id) = 1 then (
      select jsonb_build_object('name', f.nickname, 'declined', d.declined)
      from private.duels d join private.profiles f on f.user_id = d.receiver where d.realm_id = v_realm.id order by d.created_at desc limit 1) end,
    'me', jsonb_build_object('seat', v_me.seat, 'choice', v_me.choice, 'answered', v_me.ms is not null, 'removed', v_me.removed, 'spied', v_me.spied, 'frozen', v_me.frozen_ms, 'used', v_me.used, 'mined', v_me.mined, 'lost', v_me.lost),
    'seats', (select jsonb_agg(jsonb_build_object('seat', p.seat, 'name', p.name, 'guard', p.user_id is null, 'away', private.is_guard(p) and p.user_id is not null,
        'host', p.id = private.realm_host(p.realm),
        'avatar', private.avatar(p.user_id), 'frame', private.frame(p.user_id), 'total', case when p.user_id is not null then private.points(p.user_id) end,
        'contact', private.contact(p.user_id), 'hp', p.hp, 'score', p.score, 'hits', p.hits,
        'answered', v_realm.phase = 'question' and p.ms is not null and (not private.is_guard(p) or v_now >= v_realm.starts_at + p.ms * interval '1 millisecond')) order by p.seat)
      from private.realm_players p where p.realm = v_realm.id));
end $$;

-- Busca rivales (p_open) o abre una sala para amigos
create or replace function public.start_realm(p_category text, p_open boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_name  text := private.player_name(null);
  v_realm uuid;
  v_me    private.realm_players;
begin
  if p_category <> 'mix' and (p_category = 'words' or p_category like 'words\_%' or p_category like '%+%' or not private.valid_category(p_category)) then
    raise exception 'bad_category';
  end if;
  if (select count(*) from private.realm_players where user_id = v_uid and joined_at > now() - interval '1 hour') >= 30 then
    raise exception 'rate_limit';
  end if;
  delete from private.realms where created_at < now() - case when phase = 'finished' then interval '60 days' else interval '1 day' end;
  if p_open then
    perform pg_advisory_xact_lock(hashtext('start_realm')); -- de uno en uno, para que se encuentren
    select r.id into v_realm from private.realms r
    where r.open and r.phase = 'lobby' and r.ends_at > clock_timestamp()
      and (select count(*) from private.realm_players where realm = r.id) < 3
      and not exists (select 1 from private.realm_players p where p.realm = r.id and (p.user_id = v_uid or p.seen < clock_timestamp() - interval '5 seconds'
        or exists (select 1 from private.blocks b where (b.user_id = v_uid and b.blocked = p.user_id) or (b.user_id = p.user_id and b.blocked = v_uid))))
    order by r.created_at limit 1;
  end if;
  if v_realm is null then
    insert into private.realms (category, open, ends_at) values (p_category, p_open, clock_timestamp() + interval '8 seconds') returning id into v_realm;
  end if;
  insert into private.realm_players (realm, seat, user_id, name)
  select v_realm, s, v_uid, v_name from generate_series(0, 2) s
  where not exists (select 1 from private.realm_players where realm = v_realm and seat = s) order by s limit 1
  returning * into v_me;
  return jsonb_build_object('id', v_me.id);
end $$;

-- Hasta qué isla puede jugar: la primera sin conquistar. El creador, todas
create or replace function private.isle_open(p_user uuid)
returns integer language sql stable set search_path = '' as $$
  select case when exists (select 1 from private.wallets where user_id = p_user and creator) then 12
    else coalesce((select min(n) from generate_series(1, 12) n where not exists (select 1 from private.campaign where user_id = p_user and isle = n)), 12) end;
$$;

-- Las que ganó ayudando a un amigo también las puede repetir, aunque aún no le tocaran
create or replace function private.check_isle(p_user uuid, p_isle integer)
returns void language plpgsql stable set search_path = '' as $$
begin
  if p_isle is null or p_isle not between 1 and 12 then raise exception 'bad_level'; end if;
  if p_isle > private.isle_open(p_user) and not exists (select 1 from private.campaign where user_id = p_user and isle = p_isle) then raise exception 'level_locked'; end if;
end $$;

create or replace function public.get_campaign()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  return jsonb_build_object('open', private.isle_open(auth.uid()),
    'marks', (select coalesce(jsonb_object_agg(isle, marks), '{}') from private.campaign where user_id = auth.uid()),
    'isles', (select jsonb_agg(private.isle_json(id) order by id) from private.isles()));
end $$;

create or replace function private.new_isle(p_isle integer, p_open boolean)
returns private.realm_players language plpgsql volatile set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_name  text := private.player_name(null);
  v_realm uuid;
  v_me    private.realm_players;
begin
  perform private.check_isle(v_uid, p_isle);
  if (select count(*) from private.realm_players where user_id = v_uid and joined_at > now() - interval '1 hour') >= 40 then
    raise exception 'rate_limit';
  end if;
  delete from private.realms where created_at < now() - case when phase = 'finished' then interval '60 days' else interval '1 day' end;
  insert into private.realms (category, open, isle) select category, p_open, p_isle from private.isles() where id = p_isle returning id into v_realm;
  insert into private.realm_players (realm, seat, user_id, name) values (v_realm, 0, v_uid, v_name) returning * into v_me;
  return v_me;
end $$;

-- Empieza la batalla de una isla, en solitario
create or replace function public.start_isle(p_isle integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_me private.realm_players := private.new_isle(p_isle, true);
begin
  perform private.begin_isle(v_me.realm);
  return jsonb_build_object('id', v_me.id);
end $$;

-- Abre una sala para ir a una isla con amigos: todos en el mismo bando
create or replace function public.open_isle(p_isle integer)
returns jsonb language sql volatile security definer set search_path = '' as $$
  select jsonb_build_object('id', (private.new_isle(p_isle, false)).id);
$$;

-- Cambia la isla de la sala; si acababa de terminar una, la vuelve a abrir para la siguiente
create or replace function public.pick_isle(p_id uuid, p_isle integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me    private.realm_players := private.own_seat(p_id);
  v_realm private.realms;
begin
  select * into v_realm from private.realms where id = v_me.realm;
  if v_realm.isle is null or v_realm.open then raise exception 'room_unavailable'; end if;
  if v_realm.phase = 'finished' then perform private.reopen_realm(v_me);
  elsif v_realm.phase <> 'lobby' or v_me.id <> private.realm_host(v_me.realm) then return private.realm_json(p_id); -- otro se adelantó
  end if;
  perform private.check_isle(v_me.user_id, p_isle);
  update private.realms set isle = p_isle, category = (select category from private.isles() where id = p_isle) where id = v_me.realm;
  return private.realm_json(p_id);
end $$;

create or replace function public.realm_info(p_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('host', (select name from private.realm_players where realm = r.id order by joined_at limit 1), 'category', r.category, 'isle', r.isle)
  from private.realms r
  where r.code = p_code and r.phase = 'lobby' and not r.open and r.created_at > now() - interval '6 hours'
    and exists (select 1 from private.realm_players where realm = r.id);
$$;

create or replace function public.join_realm(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_name  text := private.player_name(null);
  v_realm private.realms;
  v_id    uuid;
begin
  select * into v_realm from private.realms where code = p_code and phase = 'lobby' and created_at > now() - interval '6 hours' for update;
  if not found then raise exception 'room_unavailable'; end if;
  select id into v_id from private.realm_players where realm = v_realm.id and user_id = auth.uid();
  if not found then
    insert into private.realm_players (realm, seat, user_id, name)
    select v_realm.id, s, auth.uid(), v_name from unnest(case when v_realm.isle is null then '{0,1,2}'::integer[] else '{0,3,4}' end) s
    where not exists (select 1 from private.realm_players where realm = v_realm.id and seat = s) order by s limit 1
    returning id into v_id;
    if v_id is null then raise exception 'room_unavailable'; end if;
  end if;
  return jsonb_build_object('id', v_id);
end $$;

create or replace function public.realm_state(p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me private.realm_players := private.own_seat(p_id);
begin
  -- En una isla, en solitario, no hay nadie esperando: si vuelve tras un rato fuera y le tocaba elegir, elige él
  update private.realms set ends_at = clock_timestamp() + interval '20 seconds'
  where id = v_me.realm and isle is not null and open and phase = 'choose' and attacker = v_me.seat and ends_at < clock_timestamp() and v_me.seen < ends_at - interval '4 seconds';
  update private.realm_players set seen = clock_timestamp(), has_left = false where id = p_id;
  return private.realm_json(p_id);
end $$;

-- Quien abrió la sala o, si se fue, el que lleva más tiempo
create or replace function private.realm_host(p_realm uuid)
returns uuid language sql stable set search_path = '' as $$
  select id from private.realm_players where realm = p_realm and user_id is not null order by joined_at limit 1;
$$;

-- Tras una partida, cualquiera vuelve a abrir la sala para otra
create or replace function private.reopen_realm(p_me private.realm_players)
returns void language plpgsql volatile set search_path = '' as $$
begin
  delete from private.realm_players p where realm = p_me.realm and private.is_guard(p) and id <> p_me.id;
  update private.realm_players set hp = 3, score = 0, hits = 0, choice = null, ms = null, removed = null, spied = null, used = '{}', mined = 0, lost = 0, led = 0, loot = null
  where realm = p_me.realm;
  update private.realms set phase = 'lobby', turn = 0, created_at = now() where id = p_me.realm;
end $$;

-- La empieza quien abrió la sala
create or replace function public.begin_realm(p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me    private.realm_players := private.own_seat(p_id);
  v_realm private.realms;
begin
  select * into v_realm from private.realms where id = v_me.realm for update;
  if v_realm.phase = 'lobby' then
    if v_me.id <> private.realm_host(v_me.realm) then raise exception 'not_host'; end if;
    if v_realm.isle is null then perform private.begin_realm(v_me.realm); else perform private.begin_isle(v_me.realm); end if;
  elsif v_realm.phase = 'finished' and not v_realm.open then
    perform private.reopen_realm(v_me);
  end if;
  return private.realm_json(p_id);
end $$;

-- Invita a un amigo conectado a la sala en la que se espera
create or replace function public.invite_realm(p_id uuid, p_code text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me    private.realm_players := private.own_seat(p_id);
  v_other uuid := private.user_by_code(p_code);
begin
  if not exists (select 1 from private.realms where id = v_me.realm and phase = 'lobby' and not open) then raise exception 'room_unavailable'; end if;
  if v_other is null or not private.are_friends(v_me.user_id, v_other) then raise exception 'friend_not_found'; end if;
  if not exists (select 1 from private.profiles where user_id = v_other and not busy and seen_at > now() - interval '35 seconds') then
    raise exception 'friend_offline';
  end if;
  delete from private.duels where sender = v_me.user_id and receiver = v_other and coalesce(room_id, team_id, realm_id) is not null;
  insert into private.duels (sender, receiver, category, realm_id) values (v_me.user_id, v_other, 'conquest', v_me.realm);
end $$;

-- Comodines de «Conquista»: cada uno, una vez por partida y desde cierto nivel (private.items.level)
create or replace function private.spend_power(p_seat private.realm_players, p_kind text)
returns void language plpgsql volatile set search_path = '' as $$
begin
  if p_kind = any (p_seat.used) then raise exception 'powerup_used'; end if;
  if private.level_reached(p_seat.user_id) < (select level from private.items where id = p_kind) then raise exception 'level_low'; end if;
  perform private.open_wallet(p_seat.user_id);
  update private.wallets set n_half = n_half - (p_kind = 'half')::integer, n_spy = n_spy - (p_kind = 'spy')::integer,
    n_wings = n_wings - (p_kind = 'wings')::integer, n_topic = n_topic - (p_kind = 'topic')::integer, n_fort = n_fort - (p_kind = 'fort')::integer
  where user_id = p_seat.user_id
    and case p_kind when 'half' then n_half when 'spy' then n_spy when 'wings' then n_wings when 'topic' then n_topic when 'fort' then n_fort end > 0;
  if not found then raise exception 'no_powerups'; end if;
  update private.realm_players set used = used || p_kind where id = p_seat.id;
end $$;

create or replace function public.realm_attack(p_id uuid, p_turn integer, p_target integer, p_winged boolean default false, p_theme text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me    private.realm_players := private.own_seat(p_id);
  v_realm private.realms := private.sync_realm(v_me.realm);
  v_side  integer := private.side(v_me.seat);
  v_wings boolean;
begin
  if v_realm.phase = 'choose' and v_realm.turn = p_turn and v_realm.attacker = v_me.seat then
    if not exists (select 1 from private.realm_targets(v_realm.owner, v_side, coalesce(p_winged, false), v_realm.isle) t where t = p_target) then
      raise exception 'bad_target';
    end if;
    -- Las alas solo se gastan si hacían falta
    v_wings := not exists (select 1 from private.realm_targets(v_realm.owner, v_side, false, v_realm.isle) t where t = p_target);
    if v_wings then perform private.spend_power(v_me, 'wings'); end if;
    if p_theme is not null and private.realm_siege(v_realm.owner, p_target, v_realm.isle) is null then
      if p_theme like 'words%' or p_theme like '%+%' or not private.valid_category(p_theme) then raise exception 'bad_category'; end if;
      select * into v_me from private.realm_players where id = p_id;
      perform private.spend_power(v_me, 'topic');
    end if;
    perform private.open_attack(v_me.realm, p_target, v_wings, p_theme);
  end if;
  return private.realm_json(p_id);
end $$;

create or replace function public.realm_answer(p_id uuid, p_turn integer, p_choice integer, p_elapsed_ms integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me    private.realm_players := private.own_seat(p_id);
  v_realm private.realms := private.sync_realm(v_me.realm);
  v_ms    integer;
begin
  if v_realm.phase = 'question' and v_realm.turn = p_turn and clock_timestamp() >= v_realm.starts_at then
    v_ms := greatest(coalesce(p_elapsed_ms, 0), 0, floor(extract(epoch from clock_timestamp() - v_realm.starts_at) * 1000) - 1500 - v_me.frozen_ms);
    if v_ms < private.realm_limit(v_realm) then
      update private.realm_players set choice = p_choice, ms = v_ms where id = p_id and ms is null and hp > 0;
    end if;
  end if;
  return private.realm_json(p_id);
end $$;

create or replace function public.realm_power(p_id uuid, p_turn integer, p_kind text, p_at integer default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me     private.realm_players := private.own_seat(p_id);
  v_realm  private.realms := private.sync_realm(v_me.realm);
  v_number private.numbers;
  v_width  integer;
  v_low    integer;
begin
  if p_kind is null or p_kind not in ('half', 'spy', 'fort') then raise exception 'bad_powerup'; end if;
  select * into v_me from private.realm_players where id = p_id for update;
  if v_realm.turn = p_turn and not (p_kind = any (v_me.used)) then -- si ya lo usó, es un reintento de red
    if p_kind = 'fort' then
      if v_realm.phase <> 'choose' or v_realm.attacker <> v_me.seat or p_at is null or p_at not between 0 and 11
        or v_realm.owner[p_at + 1] <> private.side(v_me.seat) or p_at = any (v_realm.forts) or p_at = private.realm_castle(private.side(v_me.seat), v_realm.isle) then
        raise exception 'powerup_unavailable';
      end if;
      perform private.spend_power(v_me, 'fort');
      -- Con más tiempo, para que la fortaleza no le cueste el ataque
      update private.realms set forts = forts || p_at, ends_at = greatest(ends_at, clock_timestamp() + interval '8 seconds') where id = v_me.realm;
    else
      if v_realm.phase <> 'question' or v_me.ms is not null or v_me.hp = 0 or clock_timestamp() < v_realm.starts_at
        or (p_kind = 'spy') <> (v_realm.number is not null) then
        raise exception 'powerup_unavailable';
      end if;
      perform private.spend_power(v_me, p_kind);
      if p_kind = 'half' then
        update private.realm_players set removed = array(select i - 1 from unnest(v_realm.options) with ordinality as t(o, i)
          where o <> 0 order by random() limit 2) where id = p_id;
      else -- deja a la vista la cuarta parte donde está el número
        select * into v_number from private.numbers where id = v_realm.number;
        v_width := ceil((v_number.high - v_number.low) / 4.0);
        v_low := least(v_number.high - v_width, greatest(v_number.low, v_number.answer - floor(random() * (v_width + 1))::integer));
        update private.realm_players set spied = array[v_low, v_low + v_width] where id = p_id;
      end if;
      -- El reloj se detiene 3 segundos, como en los duelos: lo que tarda el comodín en llegar no cuenta
      update private.realm_players set frozen_ms = 3000 where id = p_id;
      update private.realms set ends_at = greatest(ends_at, starts_at + (private.realm_limit(v_realm) + 4200) * interval '1 millisecond') where id = v_me.realm;
    end if;
  end if;
  return private.realm_json(p_id);
end $$;

create or replace function public.leave_realm(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_me private.realm_players := private.own_seat(p_id);
begin
  if (select phase from private.realms where id = v_me.realm for update) = 'lobby' then
    delete from private.realm_players where id = p_id;
    delete from private.realms r where id = v_me.realm and not exists (select 1 from private.realm_players where realm = r.id);
  else
    update private.realm_players set has_left = true where id = p_id;
  end if;
end $$;

-- ---------- Mi reino ----------
-- Cada jugador tiene una ciudad que sigue ahí cuando no juega. Jugar da la energía para construirla, cobrarla y cosecharla. Los amigos la
-- ayudan y los rivales la atacan respondiendo las preguntas de su guardián. El mapa se dibuja en ciudad.js.
create or replace function private.energy_room(p_king private.kingdoms)
returns integer language sql immutable set search_path = '' as $$
  select 20 + private.city_level(p_king.xp) / 5;
$$;
-- Sola se recupera 1 cada 15 minutos hasta llenarse; jugando puede pasar de ahí
create or replace function private.city_energy(p_king private.kingdoms)
returns numeric language sql stable set search_path = '' as $$
  select greatest(p_king.energy, least(private.energy_room(p_king), p_king.energy + floor(extract(epoch from now() - p_king.energy_at) / 900)));
$$;
-- Gasta (en negativo) o suma energía
create or replace function private.charge(p_kingdom uuid, p_n numeric)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_king private.kingdoms;
  v_now  numeric;
begin
  select * into v_king from private.kingdoms where id = p_kingdom for update;
  v_now := private.city_energy(v_king);
  if v_now + p_n < 0 then raise exception 'city_energy'; end if;
  update private.kingdoms set energy = greatest(least(99, v_now + p_n), least(v_now, v_now + p_n)),
    energy_at = case when v_now >= private.energy_room(v_king) then now() else now() - mod(extract(epoch from now() - energy_at), 900) * interval '1 second' end
  where id = p_kingdom;
end $$;
-- Jugar a lo que sea da energía: media por acierto, 1 por partida y 3 más por ganarla
create or replace function private.charge_by_playing(p_user uuid, p_counts jsonb)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_id uuid;
  v_n  numeric := coalesce((p_counts ->> 'hits')::numeric, 0) / 2 + coalesce((p_counts ->> 'duels')::numeric, 0) + 3 * coalesce((p_counts ->> 'wins')::numeric, 0)
    + coalesce((p_counts ->> 'minis')::numeric, 0) + coalesce((p_counts ->> 'mine')::numeric, 0);
begin
  if v_n <= 0 then return; end if;
  select id into v_id from private.kingdoms where user_id = p_user for update skip locked; -- si está ocupado, no se espera: las partidas mandan
  if found then perform private.charge(v_id, v_n); end if;
end $$;
-- Suma experiencia. Devuelve el nivel nuevo si sube: entonces se llena la energía y hay plata de premio
create or replace function private.earn_xp(p_kingdom uuid, p_n integer)
returns integer language plpgsql volatile set search_path = '' as $$
declare
  v_king private.kingdoms;
  v_from integer;
  v_to   integer;
begin
  update private.kingdoms set xp = xp + p_n where id = p_kingdom returning * into v_king;
  v_from := private.city_level(v_king.xp - p_n);
  v_to := private.city_level(v_king.xp);
  if v_to = v_from then return null; end if;
  perform private.charge(p_kingdom, greatest(0, private.energy_room(v_king) - private.city_energy(v_king)));
  if v_king.user_id is not null then
    perform private.open_wallet(v_king.user_id);
    perform private.add_silver(v_king.user_id, (v_to - v_from) * 20 + 2 * v_to);
  end if;
  return v_to;
end $$;

-- Gente que vive en la ciudad (10, en el castillo) y la que ya tiene trabajo en los comercios
create or replace function private.city_people(p_kingdom uuid)
returns integer language sql stable set search_path = '' as $$
  select 10 + coalesce(sum(p.people), 0)::integer from private.buildings b join private.plans p on p.id = b.kind
  where b.kingdom = p_kingdom and p.kind = 'home' and b.built_at <= now();
$$;
create or replace function private.city_jobs(p_kingdom uuid)
returns integer language sql stable set search_path = '' as $$
  select coalesce(sum(p.people), 0)::integer from private.buildings b join private.plans p on p.id = b.kind where b.kingdom = p_kingdom and p.kind = 'shop';
$$;
drop function if exists private.city_defence(uuid);
create or replace function private.city_defence(p_kingdom uuid, p_land integer)
returns integer language sql stable set search_path = '' as $$
  select least(80, coalesce(sum(p.defence), 0)
    + case when exists (select 1 from private.kingdoms k join private.wallets w on w.user_id = k.user_id where k.id = p_kingdom and w.scroll = 'scroll_shield') then 15 else 0 end)::integer
  from private.buildings b join private.plans p on p.id = b.kind
  where b.kingdom = p_kingdom and b.land = p_land and b.built_at <= now();
$$;
-- Suministros que caben
create or replace function private.city_store(p_king private.kingdoms)
returns integer language sql stable set search_path = '' as $$
  select 100 + 10 * private.city_level(p_king.xp)
    + 300 * (select count(*) from private.buildings where kingdom = p_king.id and kind = 'granary' and built_at <= now())::integer;
$$;
-- Impuestos: 1 de plata al día por cada 2 habitantes, y se juntan hasta 3 días. Las casas de impuestos suben las dos cosas; los días, hasta 30
create or replace function private.tax_rules(p_kingdom uuid, out a_day numeric, out days integer)
returns record language sql stable set search_path = '' as $$
  select private.city_people(p_kingdom) / 2.0 * (100 + coalesce(sum(p.tax), 0)) / 100, least(30, 3 + coalesce(sum(p.days), 0))::integer
  from private.buildings b join private.plans p on p.id = b.kind where b.kingdom = p_kingdom and p.days > 0 and b.built_at <= now() and b.harm is null;
$$;
create or replace function private.city_tax(p_king private.kingdoms)
returns integer language sql stable set search_path = '' as $$
  select floor(r.a_day * least(r.days, extract(epoch from now() - p_king.paid_at) / 86400))::integer from private.tax_rules(p_king.id) r;
$$;
-- Oro que dejan cobrar los comercios cada día: 50, 4 más por nivel y lo que suban los tesoros
create or replace function private.gold_room(p_king private.kingdoms)
returns integer language sql stable set search_path = '' as $$
  select 50 + 4 * private.city_level(p_king.xp)
    + coalesce((select sum(p.room) from private.buildings b join private.plans p on p.id = b.kind where b.kingdom = p_king.id and p.room > 0 and b.built_at <= now() and b.harm is null), 0)::integer;
$$;
-- Y el que queda hoy
create or replace function private.gold_left(p_king private.kingdoms)
returns integer language sql stable set search_path = '' as $$
  select greatest(0, private.gold_room(p_king) - case when p_king.gold_day = private.mission_day() then p_king.gold_today else 0 end);
$$;
-- % de más por las decoraciones cercanas: hasta 60
create or replace function private.city_bonus(p_building private.buildings)
returns integer language sql stable set search_path = '' as $$
  select least(60, coalesce(sum(d.bonus), 0))::integer
  from private.plans p, private.buildings b join private.plans d on d.id = b.kind and d.bonus > 0
  where p.id = p_building.kind and p.kind in ('shop', 'farm') and b.kingdom = p_building.kingdom and b.land = p_building.land and b.built_at <= now()
    and greatest(b.x - p_building.x - p.size, p_building.x - b.x - d.size, b.y - p_building.y - p.size, p_building.y - b.y - d.size) < d.reach;
$$;
-- Lo que da ahora un comercio (oro) o una granja (suministros)
create or replace function private.city_yield(p_building private.buildings)
returns integer language sql stable set search_path = '' as $$
  select case p.kind when 'shop' then greatest(0, ceil(p.gold * (100 + private.city_bonus(p_building)) / 100.0) - p_building.stolen)
    when 'farm' then ceil(p.supplies * (100 + private.city_bonus(p_building)) / 100.0) else 0 end::integer
  from private.plans p where p.id = p_building.kind;
$$;

-- ¿Cabe ahí algo de ese tamaño? Dentro de las parcelas propias, sin tocar el centro de la tierra (el castillo, en la capital) ni otro edificio
-- (salvo p_but, el que se mueve)
drop function if exists private.spot_free(uuid, integer, integer, integer, integer); -- antes no tenía p_land
create or replace function private.spot_free(p_kingdom uuid, p_land integer, p_size integer, p_x integer, p_y integer, p_but integer default null)
returns boolean language sql stable set search_path = '' as $$
  select coalesce(p_x between 0 and 36 - p_size and p_y between 0 and 36 - p_size and not (p_x < 20 and p_x + p_size > 16 and p_y < 20 and p_y + p_size > 16)
    and (select bool_and((y / 4 * 9 + x / 4) = any (r.plots)) from private.regions r,
      (values (p_x, p_y), (p_x + p_size - 1, p_y), (p_x, p_y + p_size - 1), (p_x + p_size - 1, p_y + p_size - 1)) as c (x, y) where r.kingdom = p_kingdom and r.land = p_land)
    and not exists (select 1 from private.buildings b join private.plans p on p.id = b.kind where b.kingdom = p_kingdom and b.land = p_land and b.id is distinct from p_but
      and b.x < p_x + p_size and p_x < b.x + p.size and b.y < p_y + p_size and p_y < b.y + p.size), false);
$$;
-- Lleva cada edificio que ya no puede estar donde está (le pusieron un foso, o esa parcela ahora es mar) al hueco más cercano
create or replace function private.make_room(p_kingdom uuid, p_land integer)
returns void language plpgsql volatile set search_path = '' as $$
declare v record;
begin
  for v in select b.id, b.x, b.y, p.size, r.plots from private.buildings b join private.plans p on p.id = b.kind join private.regions r on r.kingdom = b.kingdom and r.land = b.land
    where b.kingdom = p_kingdom and b.land = p_land and p.fixed is null and not private.spot_free(p_kingdom, p_land, p.size, b.x, b.y, b.id) order by p.size desc, b.id loop
    update private.buildings b set x = f.x, y = f.y from (
      select x, y from generate_series(0, 36 - v.size) x, generate_series(0, 36 - v.size) y
      where (y / 4 * 9 + x / 4) = any (v.plots) and private.spot_free(p_kingdom, p_land, v.size, x, y, v.id)
      order by abs(x - v.x) + abs(y - v.y), x limit 1) f where b.id = v.id;
    if not found then raise exception 'city_room'; end if;
  end loop;
end $$;
-- Pone un edificio ya terminado en la capital de una ciudad del juego: en su sitio o, si no tiene uno fijo, en el hueco más cercano al castillo. null: no cabe
create or replace function private.put_building(p_kingdom uuid, p_kind text)
returns boolean language plpgsql volatile set search_path = '' as $$
begin
  insert into private.buildings (kingdom, kind, x, y) select p_kingdom, id, fixed[1], fixed[2] from private.plans where id = p_kind and fixed is not null;
  if found then
    perform private.make_room(p_kingdom, 1);
    return true;
  end if;
  insert into private.buildings (kingdom, kind, x, y, ready_at)
  select p_kingdom, p.id, x, y, case when p.kind in ('shop', 'farm') then now() end
  from private.plans p, generate_series(0, 35) x, generate_series(0, 35) y
  where p.id = p_kind and (p.size <> 2 or x % 2 = 0 and y % 2 = 0) and private.spot_free(p_kingdom, 1, p.size, x, y)
  order by greatest(abs(x + p.size / 2.0 - 18), abs(y + p.size / 2.0 - 18)), abs(x + y + p.size - 36), y desc limit 1; -- primero a los lados: detrás del castillo no se ven, y delante está el guardián
  return case when found then true end;
end $$;
-- Con lo que empieza una tierra: la capital o las que se abren después
drop function if exists private.starter(); -- antes no tenía p_home
create or replace function private.starter(p_home boolean)
returns jsonb language sql immutable set search_path = '' as $$
  select case when p_home then '[{"k": "hut", "x": 14, "y": 18}, {"k": "hut", "x": 12, "y": 20}, {"k": "garden", "x": 20, "y": 14}, {"k": "bakery", "x": 20, "y": 16}, {"k": "flowers", "x": 18, "y": 21}, {"k": "flowers", "x": 21, "y": 19}]'
    else '[{"k": "hut", "x": 13, "y": 18}, {"k": "garden", "x": 21, "y": 15}, {"k": "flowers", "x": 18, "y": 21}, {"k": "flowers", "x": 21, "y": 18}]' end::jsonb;
$$;
drop function if exists private.lay_out(uuid, jsonb); -- antes no tenía p_land
create or replace function private.lay_out(p_kingdom uuid, p_land integer, p_spots jsonb)
returns void language plpgsql volatile set search_path = '' as $$
declare v record;
begin
  for v in select p.id, p.kind, p.size, (s ->> 'x')::integer as x, (s ->> 'y')::integer as y, coalesce((s ->> 'turned')::boolean, false) as turned from jsonb_array_elements(p_spots) s join private.plans p on p.id = s ->> 'k' loop
    if not private.spot_free(p_kingdom, p_land, v.size, v.x, v.y) then raise exception 'city_spot'; end if;
    insert into private.buildings (kingdom, land, kind, x, y, turned, ready_at) values (p_kingdom, p_land, v.id, v.x, v.y, v.turned, case when v.kind in ('shop', 'farm') then now() end);
  end loop;
end $$;
-- Abre una tierra, si no lo estaba. La defiende el más fuerte de sus guardianes sin puesto
create or replace function private.open_land(p_kingdom uuid, p_land integer)
returns void language plpgsql volatile set search_path = '' as $$
begin
  insert into private.regions (kingdom, land, plots, guardian)
  select p_kingdom, p_land, '{30,31,32,39,40,41,48,49,50}', (select i.id from private.kingdoms k join private.wallets w on w.user_id = k.user_id join private.items i on i.id = any (w.owned)
    where k.id = p_kingdom and i.kind = 'guardian' and not exists (select 1 from private.regions o where o.kingdom = k.id and o.guardian = i.id) order by i.sort desc limit 1)
  on conflict do nothing;
  if found then perform private.lay_out(p_kingdom, p_land, private.starter(p_land = (select home from private.kingdoms where id = p_kingdom))); end if;
end $$;

-- El reino de un jugador, que se funda la primera vez; null si aún no tiene nombre de jugador
create or replace function private.open_kingdom(p_user uuid)
returns uuid language plpgsql volatile set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into private.kingdoms (user_id, safe_until)
  select user_id, created_at + interval '2 days' from private.profiles where user_id = p_user
  on conflict (user_id) do nothing returning id into v_id;
  if v_id is not null then
    perform private.open_land(v_id, 1);
  else
    select id into v_id from private.kingdoms where user_id = p_user;
  end if;
  return v_id;
end $$;
create or replace function private.new_kingdom()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform private.open_kingdom(new.user_id);
  return null;
end $$;
drop trigger if exists new_kingdom on private.profiles;
create trigger new_kingdom after insert on private.profiles for each row execute function private.new_kingdom();
create or replace function private.my_kingdom()
returns uuid language plpgsql volatile set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  v_id := private.open_kingdom(auth.uid());
  if v_id is null then raise exception 'nickname_length'; end if; -- todavía sin nombre
  return v_id;
end $$;
-- Lo que exige cada guardián, más cuanto más poderoso era en la época. levels: 1 fácil, 2 media, 3 difícil; 13, palabra difícil. prize: cada unidad son 3 de oro por vencerlo.
-- theme: el único tema del que preguntan los especialistas; null, de todos. Como no todo el mundo lo domina, un tema difícil de saber
-- (ciencia, videojuegos) lleva preguntas más fáciles, y uno medio (música, geografía) alguna; el cine, que casi todos ven, ninguna
drop function if exists private.guardian_rules(text); -- antes no tenía theme
create or replace function private.guardian_rules(p_guardian text)
returns table (need integer, levels integer[], limit_ms integer, prize integer, theme text) language sql immutable set search_path = '' as $$
  select g.need, g.levels::integer[], g.limit_ms, g.prize, g.theme from (values
    ('soldier',   3, '{2,2,2,2,2}',               10000, 1,  null),
    ('raptor',    3, '{1,2,2,2,3}',               8000,  2,  'story:m'), -- preguntan de unas eras del modo historia: las letras con que empiezan sus temas
    ('mammoth',   4, '{1,1,2,1,2,1}',             10000, 2,  'story:c'),
    ('chief',     4, '{2,2,2,2,2,2}',             10000, 2,  'story:pzmcsnkbh'),
    ('monk',      4, '{1,2,2,1,2,3}',             10000, 2,  'history'),
    ('cupid',     4, '{1,2,2,1,3,2}',             10000, 2,  'music,movies'),
    ('jester',    4, '{1,1,2,1,1,2}',             10000, 2,  'games'),
    ('bard',      4, '{1,2,3,1,2,3}',             10000, 2,  'music'),
    ('alchemist', 4, '{1,2,1,2,1,3}',             10000, 3,  'science'),
    ('tamer',     5, '{1,2,2,3,1,2,3}',           10000, 3,  'pokemon,yugioh,digimon'),
    ('smith',     5, '{1,2,2,3,2,1,3}',           10000, 3,  'science,general'),
    ('captain',   5, '{2,2,3,2,2,3,2}',           10000, 3,  'general'),
    ('archer',    5, '{2,2,3,2,2,3,2}',           10000, 3,  'movies'),
    ('inca',      5, '{2,2,1,3,2,2,3}',           10000, 3,  'history,america,peru'),
    ('viking',    5, '{1,2,3,2,2,3,2}',           10000, 4,  'geography'),
    ('pirate',    5, '{2,2,3,2,3,2,3}',           10000, 4,  'geography,africa,america,asia,europe'),
    ('dragon_baby', 5, '{2,12,3,2,13,2,3}',       10000, 4,  null),
    ('pumpkin',   5, '{2,3,1,3,2,3,3}',           10000, 4,  'movies,myths'),
    ('catrina',   5, '{2,2,3,3,2,3,3}',           10000, 4,  'history,music'),
    ('minotaur',  5, '{2,3,3,2,3,3,3}',           8000,  4,  'myths'),
    ('nicholas',  5, '{2,3,2,12,3,3,2}',          10000, 4,  null),
    ('golem',     6, '{2,3,2,12,3,2,12,3}',       10000, 4,  null),
    ('knight',    6, '{2,3,2,3,2,3,3,3}',         10000, 5,  null),
    ('sorceress', 6, '{3,3,3,3,3,3,3,3}',         8000,  6,  null),
    ('griffin',   7, '{3,3,3,3,3,3,3,3,3}',       10000, 8,  null),
    ('dragon_elder', 5, '{3,3,3,3,3,3,3}',        10000, 12, 'elder'), -- la mitad de aciertos que el adulto, pero con las suyas
    ('dragon',   10, '{3,13,3,3,13,3,13,3,3,13,3,13}', 10000, 15, null)) as g (id, need, levels, limit_ms, prize, theme)
  where g.id = coalesce(p_guardian, 'soldier');
$$;

-- Una pregunta por cada nivel pedido: primero las que nunca vio y luego las que hace más tiempo que vio
drop function if exists private.siege_questions(uuid, integer[]); -- antes no tenía p_theme
create or replace function private.siege_questions(p_user uuid, p_levels integer[], p_theme text)
returns integer[] language sql volatile set search_path = '' as $$
  with want as (
    select l, i, row_number() over (partition by l order by i) as k from unnest(p_levels) with ordinality as t(l, i)
  ), pool as (
    select q.id, q.l, row_number() over (partition by q.l order by t.lang is null, s.at nulls first, random()) as k
    from (select id, level + case when category = 'words' then 10 else 0 end as l from private.questions
      where active and case when p_theme is null then category = 'words' or category = any (private.mix())
        when p_theme like 'story:%' then lesson ~ ('^[' || substr(p_theme, 7) || ']') else category = any (string_to_array(p_theme, ',')) end) q
    left join private.seen_questions(p_user) s on s.question_id = q.id
    left join private.translations t on t.question_id = q.id and t.lang = private.lang()
    where q.l = any (p_levels)
  )
  select array_agg(pool.id order by want.i) from want join pool using (l, k);
$$;

create or replace function private.siege_round(p_siege private.sieges)
returns private.rounds language sql stable set search_path = '' as $$
  select jsonb_populate_record(null::private.rounds, jsonb_build_object(
    'n', p_siege.n, 'question_id', p_siege.asked[p_siege.n], 'option_order', p_siege.option_order, 'served_at', p_siege.served_at,
    'extra_time', false, 'second_chance', false, 'revealed', false, 'rushing', false, 'shift_ms', 0,
    'removed', p_siege.removed, 'hinted', p_siege.hinted, 'letter', p_siege.letter));
$$;

create or replace function private.siege_limit(p_siege private.sieges)
returns integer language sql immutable set search_path = '' as $$
  select case when cardinality(p_siege.option_order) = 1 then 25000 else p_siege.limit_ms end; -- las palabras llevan una sola cifra de orden
$$;

create or replace function private.next_siege_question(p_id uuid, p_pause_ms integer)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare v_siege private.sieges;
begin
  update private.sieges s set n = n + 1, removed = null, hinted = false, letter = null,
    option_order = private.new_order((select category from private.questions where id = s.asked[s.n + 1])),
    served_at = clock_timestamp() + p_pause_ms * interval '1 millisecond' -- mientras ve si acertó
  where id = p_id returning * into v_siege;
  return private.question_json(private.siege_round(v_siege)) || jsonb_build_object('limit', private.siege_limit(v_siege));
end $$;

-- Un guardián recién ganado o comprado pasa a defender la tierra peor defendida, si es más fuerte que el que estaba
create or replace function private.post_guardian(p_user uuid, p_guardian text)
returns void language sql volatile set search_path = '' as $$
  update private.regions r set guardian = p_guardian from (
    select g.kingdom, g.land, coalesce(i.sort, 0) as sort from private.kingdoms k join private.regions g on g.kingdom = k.id left join private.items i on i.id = g.guardian
    where k.user_id = p_user order by coalesce(i.sort, 0), g.land limit 1) weak
  where r.kingdom = weak.kingdom and r.land = weak.land and (select sort from private.items where id = p_guardian and kind = 'guardian') > weak.sort
    and not exists (select 1 from private.regions o where o.kingdom = r.kingdom and o.guardian = p_guardian);
$$;
drop function if exists private.defender(private.kingdoms); -- antes no tenía p_land
-- Quien defiende hoy una tierra: en las de los bandidos se turnan; en Camelot, todos los que hay en el juego
create or replace function private.defender(p_king private.kingdoms, p_land integer)
returns text language sql stable set search_path = '' as $$
  select coalesce(case when p_king.bandit is null then (select guardian from private.regions where kingdom = p_king.id and land = p_land)
    else g.list[(private.mission_day() - date '2026-12-01' + greatest(1, cardinality(g.list) / 4) * (p_land - 1)) % cardinality(g.list) + 1] end, 'soldier') -- en cuatro tierras, cuatro distintos
  from (select case p_king.bandit when 1 then '{soldier,jester,bard}'::text[] when 2 then '{viking,archer,alchemist,knight}' when 3 then '{dragon_baby,sorceress,griffin,dragon_elder}'
    else (select array_agg(id order by sort) from private.items where kind = 'guardian') end as list) g;
$$;
-- Para tomar una ciudad se responden 5 de sus preguntas: 3 aciertos vencen a los más débiles y al anciano, 4 a los fuertes y los 5 al dragón
create or replace function private.city_rules(p_guardian text)
returns table (need integer, levels integer[], limit_ms integer, prize integer) language sql immutable set search_path = '' as $$
  select case when need >= 10 then 5 when need >= 5 and theme is distinct from 'elder' then 4 else 3 end,
    case p_guardian when 'knight' then '{2,3,3,3,2}' when 'golem' then '{2,3,3,12,3}' else levels[1:5] end,
    case when p_guardian = 'griffin' then 7000 else limit_ms end, prize from private.guardian_rules(p_guardian);
$$;

-- Daña al azar hasta p_n comercios o granjas que estén funcionando, en una tierra o (null) en cualquiera. Devuelve cuántos
drop function if exists private.strike(uuid, integer, text, boolean); -- antes no tenía p_land
create or replace function private.strike(p_kingdom uuid, p_n integer, p_harm text, p_note boolean, p_land integer default null)
returns integer language plpgsql volatile set search_path = '' as $$
declare v_n integer;
begin
  with hit as (
    update private.buildings set harm = p_harm, harmed_at = now() where id in (
      select b.id from private.buildings b join private.plans p on p.id = b.kind where b.kingdom = p_kingdom and (p_land is null or b.land = p_land)
        and p.kind in ('shop', 'farm') and b.harm is null and b.built_at <= now()
      order by random() limit p_n)
    returning kind
  ), noted as (
    insert into private.city_log (kingdom, what, kind) select p_kingdom, p_harm, kind from hit where p_note -- lo de un ataque ya sale en el ataque
  )
  select count(*) into v_n from hit;
  return v_n;
end $$;
-- Vuelve a funcionar, y lo que estuvo parado no cuenta
create or replace function private.cure(p_id integer)
returns void language sql volatile set search_path = '' as $$
  update private.buildings set harm = null, harmed_at = null, mend_at = null,
    ready_at = case when ready_at > harmed_at then ready_at + (least(coalesce(mend_at, now()), now()) - harmed_at) else ready_at end
  where id = p_id and harm is not null;
$$;
create or replace function private.mend_city(p_kingdom uuid)
returns void language sql volatile set search_path = '' as $$
  select private.cure(id) from private.buildings where kingdom = p_kingdom and mend_at <= now();
$$;
-- Se lleva parte del oro que tienen por cobrar hasta 3 comercios de una tierra: el 60 %, menos lo que salve la defensa
drop function if exists private.loot_city(private.kingdoms); -- antes no tenía p_land
create or replace function private.loot_city(p_king private.kingdoms, p_land integer)
returns integer language plpgsql volatile set search_path = '' as $$
declare
  v_share numeric := 0.6 * (100 - private.city_defence(p_king.id, p_land)) / 100;
  v_sum   integer := 0;
  v_n     integer;
  v_shop  private.buildings;
begin
  if p_king.bandit is not null then return 6 + 3 * private.city_level(p_king.xp) / 5; end if;
  for v_shop in select b.* from private.buildings b join private.plans p on p.id = b.kind
    where b.kingdom = p_king.id and b.land = p_land and p.kind = 'shop' and b.harm is null and b.ready_at <= now() order by random() limit 3 loop
    v_n := ceil(private.city_yield(v_shop) * v_share);
    update private.buildings set stolen = stolen + v_n where id = v_shop.id;
    v_sum := v_sum + v_n;
  end loop;
  return v_sum;
end $$;

-- ---------- Las ciudades del juego ----------
-- Tres de bandidos y Camelot, la del rey Arturo, que tiene de todo: lo que se añada a private.plans aparece allí solo
-- Cómo está hecha cada una: edificio y casilla. Las tres últimas son el muelle, el bosque y la montaña de Camelot
drop function if exists private.bot_plan(integer);
create or replace function private.bot_plan(p_plan integer)
returns text language sql immutable set search_path = '' as $$
  select (array[
    'bakery 20 16,tavern 20 18,hut 12 12,hut 14 13,cottage 17 13,cottage 20 13,garden 12 16,garden 12 18,farm 13 20,farm 20 21,hut 17 21,well 22 17,flowers 15 16,flowers 15 19,wall 23 15,wall 23 16,' ||
    'wall 23 17,wall 23 18,wall 23 19,wall 23 20',
    'tower 13 13,tower 13 22,tower 22 13,wall 14 13,wall 14 22,wall 13 14,wall 22 14,wall 15 13,wall 15 22,wall 13 15,wall 22 15,tower 16 13,tower 16 22,tower 13 16,tower 22 16,tower 19 13,tower 19 22,' ||
    'tower 13 19,tower 22 19,wall 20 13,wall 20 22,wall 13 20,wall 22 20,wall 21 13,wall 21 22,wall 13 21,wall 22 21,tower 22 22,stone 14 14,stone 20 14,stone 14 20,timber 20 20,statue 17 14,well 18 21,' ||
    'flowers 14 17,flowers 21 18,smithy 24 14,tavern 24 17,bakery 24 20,stone 16 10,cottage 19 10,cottage 22 10,cottage 10 10,stone 13 10,farm 9 14,farm 9 18,mill 10 22,vineyard 13 24,vineyard 17 24,' ||
    'garden 22 25,garden 25 25,well 21 24',
    'tower 11 11,tower 11 24,tower 24 11,wall 12 11,wall 12 24,wall 11 12,wall 24 12,wall 13 11,wall 13 24,wall 11 13,wall 24 13,wall 14 11,wall 14 24,wall 11 14,wall 24 14,wall 15 11,wall 15 24,wall 11 15,' ||
    'wall 24 15,tower 16 11,tower 16 24,tower 11 16,tower 24 16,tower 19 11,tower 19 24,tower 11 19,tower 24 19,wall 20 11,wall 20 24,wall 11 20,wall 24 20,wall 21 11,wall 21 24,wall 11 21,wall 24 21,' ||
    'wall 22 11,wall 22 24,wall 11 22,wall 24 22,wall 23 11,wall 23 24,wall 11 23,wall 24 23,tower 24 24,manor 12 12,manor 21 12,guild 12 21,barracks 22 21,fountain 17 13,fountain 17 21,timber 12 16,' ||
    'timber 12 18,timber 22 16,timber 22 18,statue 15 15,statue 20 15,statue 15 20,statue 20 20,alchemist 26 12,tailor 26 15,smithy 26 18,tavern 26 21,smithy 26 24,bakery 29 16,tavern 29 20,timber 12 8,' ||
    'timber 15 8,stone 19 8,stone 22 8,timber 9 8,guild 25 8,stable 5 11,pond 5 15,vineyard 5 19,vineyard 5 23,mill 9 26,mill 12 26,farm 15 26,farm 19 26,pond 23 27,well 28 14,well 24 26,flowers 9 12,' ||
    'flowers 9 14,flowers 9 21,flowers 9 23',
    'tower 7 7,tower 7 28,tower 28 7,wall 8 7,wall 8 28,wall 7 8,wall 28 8,wall 9 7,wall 9 28,wall 7 9,wall 28 9,wall 10 7,wall 10 28,wall 7 10,wall 28 10,wall 11 7,wall 11 28,wall 7 11,wall 28 11,wall 12 7,' ||
    'wall 12 28,wall 7 12,wall 28 12,wall 13 7,wall 13 28,wall 7 13,wall 28 13,wall 14 7,wall 14 28,wall 7 14,wall 28 14,wall 15 7,wall 15 28,wall 7 15,wall 28 15,tower 16 7,tower 16 28,tower 7 16,' ||
    'tower 28 16,tower 19 7,tower 19 28,tower 7 19,tower 28 19,wall 20 7,wall 20 28,wall 7 20,wall 28 20,wall 21 7,wall 21 28,wall 7 21,wall 28 21,wall 22 7,wall 22 28,wall 7 22,wall 28 22,wall 23 7,' ||
    'wall 23 28,wall 7 23,wall 28 23,wall 24 7,wall 24 28,wall 7 24,wall 28 24,wall 25 7,wall 25 28,wall 7 25,wall 28 25,wall 26 7,wall 26 28,wall 7 26,wall 28 26,wall 27 7,wall 27 28,wall 7 27,wall 28 27,' ||
    'tower 28 28,cathedral 16 9,palace 12 11,palace 21 11,manor 9 16,manor 24 16,manor 9 20,manor 24 20,palace 12 22,palace 21 22,goldsmith 17 23,fountain 13 17,fountain 21 17,fountain 17 13,fountain 17 21,' ||
    'statue 15 15,statue 20 15,statue 15 20,statue 20 20,statue 15 8,statue 20 8,statue 16 26,statue 19 26,guild 9 9,guild 9 12,guild 25 9,guild 25 12,barracks 9 25,barracks 25 25,guild 12 8,guild 22 8,' ||
    'alchemist 13 26,tailor 21 26,flowers 16 12,flowers 19 12,flowers 16 23,flowers 19 23,flowers 12 15,flowers 23 15,flowers 12 20,flowers 23 20,market 31 16,smithy 30 9,tavern 30 12,tailor 33 12,' ||
    'alchemist 30 21,bakery 33 21,smithy 30 24,tavern 33 24,well 30 15,well 30 19,timber 9 3,timber 12 3,timber 15 3,timber 19 3,timber 22 3,timber 25 3,stone 28 3,stone 6 3,flowers 14 5,flowers 21 5,' ||
    'stable 2 8,stable 2 12,pond 2 20,vineyard 2 24,vineyard 2 28,granary 2 16,granary 7 31,farm 11 31,farm 15 31,farm 19 31,mill 23 31,mill 26 31,pond 29 30,garden 5 5,garden 30 28',
'timber 8 0,flowers 10 0,guild 12 0,flowers 14 2,fountain 16 0,flowers 18 2,guild 20 0,flowers 22 0,timber 24 0,flowers 24 2,stone 4 4,flowers 6 6,tavern 8 4,flowers 8 6,market 12 4,bakery 16 4,' ||
    'flowers 18 6,market 20 4,tavern 24 4,flowers 26 6,stone 28 4,flowers 30 4,timber 4 8,flowers 6 10,smithy 8 8,flowers 10 8,granary 12 8,granary 20 8,smithy 24 8,flowers 24 10,timber 28 8,' ||
    'flowers 28 10,cottage 0 12,flowers 2 14,stone 4 12,flowers 6 12,tailor 8 12,flowers 10 12,fountain 16 12,flowers 18 14,tailor 24 12,flowers 24 14,stone 28 12,flowers 30 14,cottage 32 12,' ||
    'flowers 34 14,pond 0 16,timber 4 16,flowers 4 18,tavern 8 16,flowers 8 18,tavern 24 16,flowers 26 18,timber 28 16,flowers 30 16,pond 32 16,stone 4 20,flowers 6 20,bakery 8 20,flowers 10 22,' ||
    'garden 12 20,well 14 20,tavern 20 20,flowers 22 22,smithy 24 20,flowers 24 22,stone 28 20,flowers 30 22,tower 12 12,tower 23 12,tower 8 23,tower 27 23',
    'cottage 8 4,flowers 10 6,mill 12 4,flowers 12 6,cottage 16 4,flowers 18 6,mill 20 4,flowers 20 6,cottage 24 4,flowers 26 6,cottage 4 8,flowers 6 10,alchemist 8 8,flowers 10 10,farm 12 8,' ||
    'vineyard 16 8,farm 20 8,alchemist 24 8,flowers 26 10,cottage 28 8,flowers 30 8,mill 4 12,flowers 4 14,pond 8 12,fountain 16 12,flowers 18 12,pond 24 12,mill 28 12,flowers 30 14,cottage 4 16,' ||
    'flowers 6 16,bakery 8 16,flowers 10 16,bakery 24 16,flowers 26 16,cottage 28 16,flowers 28 18,farm 4 20,vineyard 8 20,vineyard 24 20,farm 28 20,cottage 4 24,flowers 4 26,mill 8 24,flowers 10 24,' ||
    'alchemist 16 24,flowers 16 26,mill 24 24,flowers 26 26,cottage 28 24,flowers 30 24,cottage 8 28,flowers 10 30,garden 12 28,well 14 28,cottage 16 28,flowers 18 28,garden 20 28,well 22 30,' ||
    'cottage 24 28,flowers 26 28,statue 15 15,statue 20 15,tower 12 12,tower 23 12',
    'stable 8 4,barracks 12 4,flowers 12 6,stable 16 4,barracks 20 4,flowers 22 4,stable 24 4,stone 4 8,flowers 4 10,smithy 8 8,flowers 10 10,guild 16 8,flowers 18 8,smithy 24 8,flowers 26 8,' ||
    'stone 28 8,flowers 30 10,guild 4 12,flowers 6 12,goldsmith 16 12,flowers 16 14,guild 28 12,flowers 30 14,stone 4 16,flowers 6 16,tavern 8 16,flowers 10 18,tavern 24 16,flowers 26 16,stone 28 16,' ||
    'flowers 30 16,granary 4 20,barracks 8 20,flowers 10 20,barracks 24 20,flowers 24 22,granary 28 20,stone 4 24,flowers 4 26,smithy 8 24,flowers 10 24,fountain 16 24,flowers 18 24,smithy 24 24,' ||
    'flowers 26 24,stone 28 24,flowers 30 26,timber 8 28,flowers 8 30,guild 12 28,flowers 14 28,timber 16 28,flowers 18 30,guild 20 28,flowers 22 28,timber 24 28,flowers 26 28,tower 13 13,tower 22 13,' ||
    'tower 13 22,tower 22 22,wall 14 13,wall 21 13,wall 14 22,wall 21 22,wall 13 14,wall 13 15,wall 13 20,wall 13 21,wall 22 14,wall 22 15,wall 22 20,wall 22 21'])[p_plan];
$$;
create or replace function private.bot_cities()
returns void language plpgsql volatile set search_path = '' as $$
declare v record;
begin
  insert into private.kingdoms (bandit, xp) select b, private.city_xp((array[8, 25, 60, 100])[b]) from generate_series(1, 4) b on conflict (bandit) do nothing;
  insert into private.regions (kingdom, land, plots)
  select k.id, r.land, array(select n from generate_series(0, r.last_plot) n where greatest(abs(n / 9 - 4), abs(n % 9 - 4)) <= k.bandit)
  from private.kingdoms k, private.land_rules() r where k.bandit is not null and (r.land = 1 or k.bandit = 4) on conflict do nothing;
  for v in select k.id, k.bandit, r.land from private.kingdoms k join private.regions r on r.kingdom = k.id
    where k.bandit is not null and not exists (select 1 from private.buildings where kingdom = k.id and land = r.land) for update of k loop
    insert into private.buildings (kingdom, land, kind, x, y, turned, ready_at)
    select v.id, v.land, p.id, split_part(b, ' ', 2)::integer, split_part(b, ' ', 3)::integer, p.size > 1 and (split_part(b, ' ', 2)::integer * 7 + split_part(b, ' ', 3)::integer * 3) % 5 < 2, case when p.kind in ('shop', 'farm') then now() end
    from unnest(string_to_array(private.bot_plan(case when v.land = 1 then v.bandit else v.land + 3 end), ',')) b join private.plans p on p.id = split_part(b, ' ', 1);
  end loop;
  for v in select k.id, p.id as kind from private.kingdoms k, private.plans p
    where k.bandit = 4 and not exists (select 1 from private.buildings b where b.kingdom = k.id and b.kind = p.id) order by p.sort loop
    perform private.put_building(v.id, v.kind);
  end loop;
end $$;

-- ---------- Lo que ve la aplicación ----------
create or replace function private.building_json(p_building private.buildings)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('id', p_building.id, 'k', p_building.kind, 'x', p_building.x, 'y', p_building.y, 'land', p_building.land, 'turned', nullif(p_building.turned, false),
    'work', case when p_building.built_at > now() then ceil(extract(epoch from p_building.built_at - now())) end,                     -- segundos de obra que le quedan
    'left', case when p_building.ready_at is not null then greatest(0, ceil(extract(epoch from p_building.ready_at - coalesce(p_building.harmed_at, now())))) end, -- y para cobrar o cosechar
    'harm', p_building.harm, 'mend', case when p_building.mend_at is not null then greatest(0, ceil(extract(epoch from p_building.mend_at - now()))) end,
    'bonus', nullif(private.city_bonus(p_building), 0), 'gives', nullif(private.city_yield(p_building), 0)));
$$;
-- Ayudas que le quedan hoy a un amigo: 3 por ciudad y 15 en total
create or replace function private.helps_left(p_user uuid, p_kingdom uuid)
returns integer language sql stable set search_path = '' as $$
  select case when private.are_friends(p_user, (select user_id from private.kingdoms where id = p_kingdom))
    then greatest(0, least(3 - count(*) filter (where kingdom = p_kingdom), 15 - count(*)))::integer else 0 end
  from private.city_log where who = p_user and day = private.mission_day();
$$;
-- Pergaminos de guerra: 3 al día, y uno más por cada cuartel (hasta 2); los comprados se guardan
create or replace function private.wars(p_user uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('free', greatest(0, 3 + least(2, (select count(*) from private.buildings b join private.kingdoms k on k.id = b.kingdom
      where k.user_id = p_user and b.kind = 'barracks' and b.built_at <= now()))
    - (select count(*) from private.sieges where user_id = p_user and kind = 'raid' and day = private.mission_day() and not scroll)),
    'extra', coalesce((select (bag ->> 'war')::integer from private.wallets where user_id = p_user), 0));
$$;
create or replace function private.can_raid(p_user uuid, p_kingdom uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from private.kingdoms k left join private.profiles p on p.user_id = k.user_id
    where k.id = p_kingdom and k.user_id is distinct from p_user and (k.bandit is not null or not p.hidden)
      and not exists (select 1 from private.blocks b where (b.user_id = p_user and b.blocked = k.user_id) or (b.user_id = k.user_id and b.blocked = p_user)));
$$;
create or replace function private.raided(p_kingdom uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from private.sieges where kingdom = p_kingdom and user_id = auth.uid() and kind = 'raid' and day = private.mission_day());
$$;
create or replace function private.shot_today(p_user uuid)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from private.sieges where user_id = p_user and kind = 'raid' and catapult and won and day = private.mission_day());
$$;
-- Lo que pide abrir otra tierra, según cuántas tenga ya: nivel del reino y oro (o la vigésima parte en diamantes)
create or replace function private.land_price(p_kingdom uuid)
returns table (level integer, coins integer) language sql stable set search_path = '' as $$
  select (array[1, 4, 10, 18])[n], (array[0, 200, 500, 1000])[n] from (select 1 + least(3, count(*)) as n from private.regions where kingdom = p_kingdom) c;
$$;
-- Las cuatro tierras; de las que están sin abrir, lo que piden. need: aciertos para vencer a su guardián; wait: segundos hasta poder recoger lo que da
create or replace function private.lands_json(p_king private.kingdoms)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('n', r.land, 'last', r.last_plot) || case when r.land = p_king.home then '{}' else jsonb_build_object('gives', r.gives, 'amount', r.n, 'hours', r.hours) end
    || case when g.land is null then jsonb_build_object('level', o.level, 'coins', o.coins, 'diamonds', o.coins / 20)
      else jsonb_build_object('plots', to_jsonb(g.plots), 'roads', to_jsonb(g.roads), 'guardian', x.guardian, 'defence', private.city_defence(p_king.id, r.land), 'need', (select need from private.city_rules(x.guardian)),
        'wait', case when r.land <> p_king.home then greatest(0, ceil(extract(epoch from g.taken_at + r.hours * interval '1 hour' - now()))) end,
        'plot', jsonb_build_object('coins', c.n, 'diamonds', ceil(c.n / 20.0), 'level', least(100, 2 + floor((cardinality(g.plots) - 9) * 1.36)))) end) order by r.land)
  from private.land_rules() r left join private.regions g on g.kingdom = p_king.id and g.land = r.land cross join private.land_price(p_king.id) o
  cross join lateral (select private.defender(p_king, r.land) as guardian) x cross join lateral (select least(1500, 25 * (cardinality(g.plots) - 8)) as n) c;
$$;
-- La tarjeta de una ciudad
create or replace function private.city_card(p_kingdom uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(private.player_json(k.user_id) - 'code', '{}') || jsonb_build_object('id', k.id, 'bandit', k.bandit, 'realm', k.title,
    'level', private.city_level(k.xp), 'guardian', private.defender(k, k.home), 'friend', private.are_friends(auth.uid(), k.user_id),
    'safe', greatest(0, round(extract(epoch from k.safe_until - now()))),  -- segundos de paz que le quedan
    'tried', private.raided(k.id), 'helps', private.helps_left(auth.uid(), k.id))
  from private.kingdoms k where k.id = p_kingdom;
$$;
drop function if exists private.city_json(uuid); -- antes no tenía p_lands
create or replace function private.city_json(p_kingdom uuid, p_lands boolean)
returns jsonb language sql stable set search_path = '' as $$
  select (l.list -> (k.home - 1)) || private.city_card(k.id) || jsonb_build_object('people', private.city_people(k.id), 'lands', l.list, 'home', k.home, -- la capital, también suelta: la usa quien aún no actualizó
    'buildings', coalesce((select jsonb_agg(private.building_json(b) order by b.id) from private.buildings b join private.plans p on p.id = b.kind
      where b.kingdom = k.id and (p_lands or b.land = k.home and p.fixed is null)), '[]'::jsonb))
  from private.kingdoms k cross join lateral (select private.lands_json(k) as list) l where k.id = p_kingdom;
$$;
-- Las cifras de la ciudad propia
create or replace function private.city_numbers(p_kingdom uuid)
returns jsonb language sql stable set search_path = '' as $$
  select (a.list -> (k.home - 1)) || jsonb_build_object('home', k.home, 'settled', k.settled, 'level', l.n, 'xp', k.xp - private.city_xp(l.n), 'next', case when l.n < 100 then private.city_xp(l.n + 1) - private.city_xp(l.n) end,
    'energy', floor(private.city_energy(k)), 'energy_room', private.energy_room(k),
    'energy_in', case when private.city_energy(k) < private.energy_room(k) then ceil(900 - mod(extract(epoch from now() - k.energy_at), 900)) end,
    'supplies', k.supplies, 'store', private.city_store(k), 'people', private.city_people(k.id), 'jobs', private.city_jobs(k.id),
    'gold_left', private.gold_left(k), 'gold_room', private.gold_room(k), 'road_level', 5, 'tax', private.city_tax(k), 'tax_day', round((private.tax_rules(k.id)).a_day), 'tax_days', (private.tax_rules(k.id)).days, 'lands', a.list, 'free_plots', k.free_plots,
    'safe', greatest(0, round(extract(epoch from k.safe_until - now()))),
    'truce', greatest(0, ceil(extract(epoch from k.truce_at + interval '3 days' - now()))),  -- segundos hasta poder pedir otra
    'wars', private.wars(k.user_id), 'shot', private.shot_today(k.user_id))                  -- shot: ya usó hoy la catapulta
  from private.kingdoms k cross join lateral (select private.city_level(k.xp) as n) l cross join lateral (select private.lands_json(k) as list) a where k.id = p_kingdom;
$$;
-- Lo último que pasó: ataques hechos y recibidos, ayudas y desastres
create or replace function private.city_news(p_user uuid, p_kingdom uuid, p_seen timestamptz)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(x.entry order by x.at desc), '[]'::jsonb) from (
    select * from (
      select s.finished_at as at, jsonb_build_object('what', case when s.user_id = p_user then 'raid' else 'attack' end, 'new', s.user_id <> p_user and s.finished_at > p_seen,
        'kingdom', k.id, 'bandit', k.bandit, 'name', p.nickname, 'guardian', coalesce(s.guardian, 'soldier'), 'won', s.won, 'hits', s.hits, 'gold', s.taken, 'burned', s.broken, 'land', case when s.at > 0 then s.at else 1 end,
        'ago', round(extract(epoch from now() - s.finished_at)), 'open', private.can_raid(p_user, k.id)) as entry
      from private.sieges s
      join private.kingdoms k on k.id = case when s.user_id = p_user then s.kingdom else (select id from private.kingdoms where user_id = s.user_id) end
      left join private.profiles p on p.user_id = k.user_id
      where s.kind = 'raid' and s.finished_at is not null and (s.user_id = p_user or s.kingdom = p_kingdom)
      union all
      select c.created_at, jsonb_build_object('what', c.what, 'new', c.created_at > p_seen, 'kind', c.kind, 'name', p.nickname, 'ago', round(extract(epoch from now() - c.created_at)))
      from private.city_log c left join private.profiles p on p.user_id = c.who where c.kingdom = p_kingdom) u
    order by at desc limit 20) x;
$$;
-- «Mensajes»: lo que le pasó al jugador, sacado de donde ya se guarda. quiet: ya lo sabe (lo hizo él o lo vio al entrar)
create or replace function private.inbox(p_user uuid, p_since timestamptz)
returns table (at timestamptz, kind text, entry jsonb) language sql stable set search_path = '' as $$
  select g.finished_at, 'dare', private.player_json(d.sender) || jsonb_build_object('id', d.id, 'category', d.category, 'score', g.score)
  from private.duels d join private.games g on g.id = d.sender_game
  where d.receiver = p_user and not d.declined and d.started_at is null and g.finished_at > greatest(p_since, now() - interval '7 days') and private.are_friends(d.sender, p_user)
  union all -- lo invitaron en vivo y no estaba
  select d.created_at, 'missed', private.player_json(d.sender) || jsonb_build_object('category', d.category)
  from private.duels d where d.receiver = p_user and not d.declined and coalesce(d.room_id, d.team_id, d.realm_id) is not null
    and d.created_at > p_since and d.created_at < now() - interval '2 minutes'
  union all
  select d.done_at, 'duel', private.player_json(case when d.sender = p_user then d.receiver else d.sender end) || jsonb_build_object('category', d.category, 'quiet', d.receiver = p_user,
    'mine', case when d.sender = p_user then d.sender_score else d.receiver_score end, 'theirs', case when d.sender = p_user then d.receiver_score else d.sender_score end,
    'silver', (select silver from private.games where id = case when d.sender = p_user then d.sender_game else d.receiver_game end),
    'coins', private.friend_gold(case when d.sender = p_user then d.sender_game else d.receiver_game end))
  from private.duels d where (d.sender = p_user or d.receiver = p_user) and d.done_at > p_since
  union all
  select f.created_at, 'request', private.player_json(f.requested_by)
  from private.friendships f where (f.a = p_user or f.b = p_user) and not f.accepted and f.requested_by <> p_user and f.created_at > p_since
  union all
  select f.accepted_at, 'friend', private.player_json(case when f.a = p_user then f.b else f.a end) || jsonb_build_object('quiet', f.requested_by <> p_user)
  from private.friendships f where (f.a = p_user or f.b = p_user) and f.accepted and f.accepted_at > p_since
  union all
  select n.created_at, 'notice', jsonb_build_object('es', n.es, 'en', n.en, 'level', n.level, 'prize', n.prize, 'quiet', n.read_at is not null)
  from private.notices n where n.user_id = p_user and n.created_at > p_since
  union all
  select g.created_at, 'gift', jsonb_build_object('id', g.gift, 'quiet', true, 'prize', jsonb_build_object('coins', i.coins, 'silver', i.silver),
    'years', case when g.gift = 'anniversary' then g.year - extract(year from (select created_at from private.profiles where user_id = p_user)) end)
  from private.gifts_given g join private.gifts i on i.id = g.gift where g.user_id = p_user and g.created_at > p_since
  union all -- lo que ganó sin internet
  select o.paid_at, 'offline', jsonb_build_object('quiet', true, 'prize', jsonb_build_object('coins', o.coins, 'silver', o.silver))
  from private.offline_purses o where o.user_id = p_user and o.paid_at > p_since
  union all
  select s.finished_at, 'attack', jsonb_build_object('name', p.nickname, 'kingdom', a.id, 'guardian', coalesce(s.guardian, 'soldier'), 'won', s.won, 'gold', s.taken, 'burned', s.broken,
    'land', case when s.at > 0 then s.at else 1 end, 'open', private.can_raid(p_user, a.id))
  from private.kingdoms k join private.sieges s on s.kingdom = k.id left join private.kingdoms a on a.user_id = s.user_id left join private.profiles p on p.user_id = s.user_id
  where k.user_id = p_user and s.kind = 'raid' and s.finished_at > p_since
  union all
  select c.created_at, c.what, jsonb_build_object('kind', c.kind, 'name', p.nickname)
  from private.kingdoms k join private.city_log c on c.kingdom = k.id left join private.profiles p on p.user_id = c.who where k.user_id = p_user and c.created_at > p_since
  union all -- le piden ayuda con una lámina, o un amigo terminó la que reparaban juntos
  select i.created_at, 'page', private.player_json(i.sender) || jsonb_build_object('id', f.code, 'plate', f.plate, 'open', f.finished_at is null and private.are_friends(i.sender, p_user)
    and (select count(*) from private.folio_players where folio = f.id) < 3)
  from private.folio_invites i join private.folios f on f.id = i.folio where i.user_id = p_user and i.created_at > p_since
  union all
  select f.finished_at, 'plate', jsonb_build_object('id', f.id, 'name', r.nickname, 'plate', f.plate, 'prize', p.prize)
  from private.folio_players p join private.folios f on f.id = p.folio left join private.profiles r on r.user_id = f.finished_by
  where p.user_id = p_user and p.prize is not null and f.finished_by is distinct from p_user and f.finished_at > p_since
  union all -- el guardián del mes
  select n.day::timestamp at time zone 'America/Lima', 'guardian', jsonb_build_object('id', n.guardian)
  from private.next_guardians() n where n.day <= private.mission_day() and n.day::timestamp at time zone 'America/Lima' > p_since
  union all -- y el gladiador
  select n.day::timestamp at time zone 'America/Lima', 'fighter', jsonb_build_object('id', n.fighter)
  from private.next_fighters() n where n.day <= private.mission_day() and n.day::timestamp at time zone 'America/Lima' > p_since;
$$;
create or replace function public.get_inbox()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_seen timestamptz;
  v_list jsonb;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  perform private.open_wallet(v_uid);
  select inbox_at into v_seen from private.wallets where user_id = v_uid;
  select coalesce(jsonb_agg(x.entry || jsonb_build_object('what', x.kind, 'ago', round(extract(epoch from now() - x.at)), 'new', x.at > v_seen and not coalesce((x.entry ->> 'quiet')::boolean, false)) order by x.at desc), '[]'::jsonb)
  into v_list from (select * from private.inbox(v_uid, now() - interval '30 days') order by at desc limit 60) x;
  update private.wallets set inbox_at = now() where user_id = v_uid;
  return v_list;
end $$;

/* Avisos en el teléfono (app de Android): cada teléfono guarda una clave secreta y con ella pregunta qué hay de nuevo.
   El texto lo pone el teléfono, en el idioma del jugador (avisos.js). */
create or replace function private.device_hash(p_key text)
returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(p_key, 'UTF8')), 'hex') $$;

-- Apunta este teléfono a la cuenta (o lo pasa a ella) con lo que quiere saber. Hasta 5 por jugador
create or replace function public.save_device(p_key text, p_friends boolean, p_realm boolean, p_news boolean)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' then raise exception 'bad_request'; end if;
  insert into private.devices as d (key, user_id, friends, realm, news)
  values (private.device_hash(p_key), v_uid, coalesce(p_friends, true), coalesce(p_realm, true), coalesce(p_news, true))
  on conflict (key) do update set user_id = excluded.user_id, friends = excluded.friends, realm = excluded.realm, news = excluded.news, used_at = now(),
    told_at = case when d.user_id = excluded.user_id then d.told_at else now() end;
  delete from private.devices where user_id = v_uid and key in (
    select key from private.devices where user_id = v_uid order by used_at desc, key offset 5);
end $$;

-- Al cerrar sesión o apagar los avisos
create or replace function public.forget_device(p_key text)
returns void language sql volatile security definer set search_path = '' as $$
  delete from private.devices where key = private.device_hash(p_key);
$$;

create or replace function public.device_push(p_key text, p_token text)
returns void language sql volatile security definer set search_path = '' as $$
  update private.devices set push = nullif(p_token, '') where key = private.device_hash(p_key) and length(coalesce(p_token, '')) <= 1024;
$$;

-- Lo nuevo desde la última vez, para avisar. null: este teléfono ya no está apuntado. today: el jugador ya entró hoy
create or replace function public.device_news(p_key text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_device private.devices;
  v_since  timestamptz;
  v_list   jsonb;
begin
  select * into v_device from private.devices where key = private.device_hash(p_key) for update;
  if not found then return null; end if;
  v_since := greatest(v_device.told_at, (select seen_at from private.profiles where user_id = v_device.user_id), now() - interval '2 days');
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('kind', x.kind, 'name', x.entry ->> 'name', 'score', x.entry ->> 'score', 'gold', x.entry ->> 'gold')) order by x.at), '[]'::jsonb)
  into v_list from (
    select i.at, i.entry, case i.kind
        when 'duel' then case sign((i.entry ->> 'mine')::integer - (i.entry ->> 'theirs')::integer) when 1 then 'win' when -1 then 'lose' else 'tie' end
        when 'attack' then case when (i.entry ->> 'won')::boolean then 'attack' else 'held' end
        else i.kind end as kind
    from private.inbox(v_device.user_id, v_since) i
    where not coalesce((i.entry ->> 'quiet')::boolean, false) and case
      when i.kind in ('dare', 'missed', 'duel', 'request', 'friend', 'page', 'plate') then v_device.friends
      when i.kind in ('attack', 'help', 'fire', 'plague') then v_device.realm
      when i.kind in ('notice', 'guardian', 'fighter') then v_device.news else false end
    union all -- lo están invitando ahora mismo
    select d.created_at, private.player_json(d.sender), 'live'
    from private.duels d where v_device.friends and d.receiver = v_device.user_id and not d.declined and d.started_at is null
      and coalesce(d.room_id, d.team_id, d.realm_id) is not null and d.created_at > greatest(v_since, now() - interval '2 minutes')
    order by 1 desc limit 20) x;
  update private.devices set told_at = now(), used_at = now() where key = v_device.key;
  return jsonb_build_object('news', v_list, 'today', coalesce((select last_day = (now() at time zone 'utc')::date from private.wallets where user_id = v_device.user_id), false));
end $$;

/* Aviso al instante: al guardar algo que le interesa a un jugador que no está dentro, se llama a la función «avisar», que
   despierta a su teléfono por Firebase. El aviso no lleva datos: el teléfono pregunta con device_news. Si algo falla aquí,
   la partida sigue y el teléfono lo sabrá en su próxima consulta. */
create or replace function private.ring(p_user uuid, p_topic text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_tokens text[];
  v_id     uuid;
begin
  if p_user is null or to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return; end if;
  with rung as (
    update private.devices d set rung_at = now()
    where d.user_id = p_user and d.push is not null and case p_topic when 'friends' then d.friends when 'realm' then d.realm else d.news end
      and (d.rung_at is null or d.rung_at < now() - case when p_topic = 'friends' then interval '15 seconds' else interval '10 minutes' end)
      and not exists (select 1 from private.profiles p where p.user_id = p_user and p.seen_at > now() - interval '35 seconds')
    returning d.push)
  select array_agg(push) into v_tokens from rung;
  if v_tokens is null then return; end if;
  delete from private.rings where created_at < now() - interval '1 hour';
  insert into private.rings (tokens) values (v_tokens) returning id into v_id;
  execute 'select net.http_post(url := $1, body := $2)' using 'https://qtpvcwrtxgoxjgsujzvm.supabase.co/functions/v1/avisar', jsonb_build_object('id', v_id);
exception when others then null;
end $$;

create or replace function private.ring_row()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  case tg_table_name
    when 'duels' then
      if tg_op = 'UPDATE' then perform private.ring(new.sender, 'friends'); -- ya jugaron su reto
      elsif coalesce(new.room_id, new.team_id, new.realm_id) is not null then perform private.ring(new.receiver, 'friends'); end if;
    when 'games' then perform private.ring(d.receiver, 'friends') from private.duels d where d.sender_game = new.id and d.done_at is null;
    when 'friendships' then
      perform private.ring(case when tg_op = 'UPDATE' then new.requested_by when new.a = new.requested_by then new.b else new.a end, 'friends');
    when 'folio_invites' then perform private.ring(new.user_id, 'friends');
    when 'notices' then perform private.ring(new.user_id, 'news');
    else perform private.ring(k.user_id, 'realm') from private.kingdoms k where k.id = new.kingdom; -- sieges y city_log
  end case;
  return null;
end $$;
drop trigger if exists ring_live on private.duels;
create trigger ring_live after insert on private.duels for each row execute function private.ring_row();
drop trigger if exists ring_done on private.duels;
create trigger ring_done after update of done_at on private.duels for each row when (old.done_at is null and new.done_at is not null) execute function private.ring_row();
drop trigger if exists ring_dare on private.games;
create trigger ring_dare after update of finished_at on private.games for each row when (old.finished_at is null and new.finished_at is not null) execute function private.ring_row();
drop trigger if exists ring_request on private.friendships;
create trigger ring_request after insert on private.friendships for each row execute function private.ring_row();
drop trigger if exists ring_friend on private.friendships;
create trigger ring_friend after update of accepted on private.friendships for each row when (new.accepted and not old.accepted) execute function private.ring_row();
drop trigger if exists ring_page on private.folio_invites;
create trigger ring_page after insert on private.folio_invites for each row execute function private.ring_row();
drop trigger if exists ring_notice on private.notices;
create trigger ring_notice after insert on private.notices for each row execute function private.ring_row();
drop trigger if exists ring_attack on private.sieges;
create trigger ring_attack after update of finished_at on private.sieges for each row
  when (new.kind = 'raid' and old.finished_at is null and new.finished_at is not null) execute function private.ring_row();
drop trigger if exists ring_city on private.city_log;
create trigger ring_city after insert on private.city_log for each row execute function private.ring_row();

-- Para la función «avisar»: a qué teléfonos despertar (cada aviso se recoge una sola vez) y cuáles ya no existen
create or replace function public.take_ring(p_id uuid)
returns text[] language sql volatile security definer set search_path = '' as $$
  delete from private.rings where id = p_id returning tokens;
$$;
create or replace function public.drop_push(p_tokens text[])
returns void language sql volatile security definer set search_path = '' as $$
  update private.devices set push = null where push = any (p_tokens);
$$;
do $$ begin -- las llamadas a internet desde la base de datos
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then create extension if not exists pg_net with schema extensions; end if;
end $$;

-- El reino propio, listo para cambiarlo
create or replace function private.own_city()
returns private.kingdoms language plpgsql volatile set search_path = '' as $$
declare
  v_id   uuid := private.my_kingdom();
  v_king private.kingdoms;
begin
  select * into v_king from private.kingdoms where id = v_id for update;
  perform private.mend_city(v_id);
  return v_king;
end $$;
-- Lo que devuelve cada cosa que se hace en la ciudad: las cifras, la bolsa y el edificio que cambió
create or replace function private.all_buildings(p_kingdom uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('buildings', jsonb_agg(private.building_json(b) order by b.id)) from private.buildings b where b.kingdom = p_kingdom;
$$;
create or replace function private.city_change(p_kingdom uuid, p_id integer, p_gain jsonb)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('city', private.city_numbers(k.id), 'wallet', private.wallet_json(k.user_id), 'gain', jsonb_strip_nulls(p_gain),
    'building', (select private.building_json(b) from private.buildings b where b.id = p_id and b.kingdom = k.id))
  from private.kingdoms k where k.id = p_kingdom;
$$;

-- Mi ciudad (sin argumento) o la de otro jugador
drop function if exists public.get_city(uuid); -- antes no tenía p_lands
create or replace function public.get_city(p_id uuid default null, p_lands boolean default false) -- p_lands: false, quien aún no actualizó y solo sabe de la capital
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_mine uuid := private.my_kingdom();
  v_king private.kingdoms;
begin
  if p_id is not null and p_id <> v_mine then
    perform private.sweep_sieges(null, p_id);
    if not private.can_raid(v_uid, p_id) then raise exception 'kingdom_gone'; end if;
    perform private.mend_city(p_id);
    select * into v_king from private.kingdoms where id = p_id;
    return private.city_json(p_id, p_lands) || jsonb_build_object('wars', private.wars(v_uid), 'shot', private.shot_today(v_uid));
  end if;
  perform private.open_wallet(v_uid);
  perform private.sweep_sieges(v_uid, v_mine); -- antes de quedarse con la propia: cerrar un ataque toca dos ciudades
  v_king := private.own_city();
  if v_king.settled and (select creator from private.wallets where user_id = v_uid) then perform private.open_land(v_king.id, land) from private.land_rules(); end if; -- el creador, con todo abierto
  delete from private.sieges where created_at < now() - interval '60 days' and (user_id = v_uid or kingdom = v_king.id);
  delete from private.city_log where created_at < now() - interval '60 days' and kingdom = v_king.id;
  if v_king.seen_at < now() - interval '48 hours' then -- tanto tiempo sin nadie que mire…
    perform private.strike(v_king.id, case when v_king.seen_at < now() - interval '5 days' then 2 else 1 end, case when random() < 0.5 then 'fire' else 'plague' end, true);
  end if;
  update private.kingdoms set seen_at = now() where id = v_king.id;
  return private.city_json(v_king.id, p_lands) || private.city_numbers(v_king.id) || jsonb_build_object('mine', true, 'news', private.city_news(v_uid, v_king.id, v_king.seen_at),
    'plans', (select jsonb_agg(to_jsonb(p) order by p.sort, p.level) from private.plans p where p_lands or p.fixed is null), 'all', (select creator from private.wallets where user_id = v_uid),
    'wallet', private.wallet_json(v_uid));
end $$;

-- Ciudades para visitar: las de los amigos, de los más parecidos en puntos a los menos, y las del juego. A un desconocido solo se llega por la revancha
create or replace function public.list_cities()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_mine uuid := private.my_kingdom();
  v_me   bigint := private.points(auth.uid());
begin
  perform private.bot_cities();
  return jsonb_build_object('list', (
    select jsonb_agg(private.city_card(x.id) order by x.friend desc, x.bandit desc nulls last, x.away) from (
      select k.id, k.bandit, k.bandit is null as friend, abs(coalesce(private.points(k.user_id), 0) - v_me) as away
      from private.kingdoms k where k.bandit is not null or k.user_id in (
        select case when a = v_uid then b else a end from private.friendships where (a = v_uid or b = v_uid) and accepted)) x
    where private.can_raid(v_uid, x.id)));
end $$;

-- ---------- Lo que se hace en la ciudad ----------
-- Paga con su bolsa; en negativo, devuelve
create or replace function private.pay(p_user uuid, p_currency text, p_n integer)
returns void language plpgsql volatile set search_path = '' as $$
begin
  perform private.open_wallet(p_user);
  if private.add_money(p_user, p_currency, -p_n) is null then raise exception 'not_enough'; end if;
end $$;
drop function if exists public.city_build(text, integer, integer); -- antes no tenía p_land
create or replace function public.city_build(p_kind text, p_x integer, p_y integer, p_land integer default null, p_turned boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_king private.kingdoms := private.own_city();
  v_plan private.plans;
  v_id   integer;
  v_up   integer;
  v_cost integer;
begin
  select * into v_plan from private.plans where id = p_kind;
  if not found then raise exception 'bad_target'; end if;
  if private.city_level(v_king.xp) < v_plan.level and not (select creator from private.wallets where user_id = v_uid) then raise exception 'city_level'; end if;
  p_land := coalesce(p_land, v_king.home);
  if v_plan.fixed is not null then
    p_land := v_king.home; p_x := v_plan.fixed[1]; p_y := v_plan.fixed[2];
    if exists (select 1 from private.buildings where kingdom = v_king.id and kind = p_kind) then raise exception 'city_have'; end if;
    if v_plan.needs is not null and not exists (select 1 from private.buildings where kingdom = v_king.id and kind = v_plan.needs and built_at <= now()) then raise exception 'city_needs'; end if;
  elsif not private.spot_free(v_king.id, p_land, v_plan.size, p_x, p_y) then raise exception 'city_spot';
  end if;
  if v_plan.kind = 'shop' and private.city_jobs(v_king.id) + v_plan.people > private.city_people(v_king.id) then raise exception 'city_people'; end if;
  v_cost := coalesce(v_plan.coins, v_plan.silver);
  if v_plan.rise > 0 then v_cost := v_cost + v_cost * v_plan.rise * (select count(*) from private.buildings where kingdom = v_king.id and kind = p_kind)::integer / 100; end if;
  perform private.charge(v_king.id, -v_plan.energy);
  perform private.pay(v_uid, case when v_plan.coins is null then 'silver' else 'coins' end, v_cost);
  insert into private.buildings (kingdom, land, kind, x, y, turned, built_at, ready_at) values (v_king.id, p_land, p_kind, p_x, p_y, coalesce(p_turned, false), now() + v_plan.work * interval '1 minute',
    case when v_plan.kind = 'farm' then now() + (v_plan.work + v_plan.cycle) * interval '1 minute' end) returning id into v_id;
  if v_plan.fixed is not null and v_plan.needs is null then perform private.make_room(v_king.id, p_land); end if; -- lo que necesita a otro va encima de él
  v_up := private.earn_xp(v_king.id, v_plan.energy * 3);
  return private.city_change(v_king.id, v_id, jsonb_build_object('xp', v_plan.energy * 3, 'up', v_up)) || case when v_plan.fixed is null then '{}' else private.all_buildings(v_king.id) end; -- pudo apartar otros
end $$;
drop function if exists public.city_move(integer, integer, integer); -- antes no tenía p_turned
create or replace function public.city_move(p_id integer, p_x integer, p_y integer, p_turned boolean default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_king private.kingdoms := private.own_city();
  v_one  record;
begin
  select b.land, p.size, p.fixed into v_one from private.buildings b join private.plans p on p.id = b.kind where b.id = p_id and b.kingdom = v_king.id;
  if v_one.fixed is not null or not private.spot_free(v_king.id, v_one.land, v_one.size, p_x, p_y, p_id) then raise exception 'city_spot'; end if;
  update private.buildings set x = p_x, y = p_y, turned = coalesce(p_turned, turned) where id = p_id;
  return private.city_change(v_king.id, p_id, '{}');
end $$;
-- Derribar un edificio devuelve la cuarta parte de lo que costó
-- Las calles de una tierra, trazadas a mano. No cuestan nada. p_cells: x + 36·y, y 2000 más si es de adoquines; null: que se tracen solas
create or replace function public.city_roads(p_land integer, p_cells integer[])
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_king  private.kingdoms := private.own_city();
  v_plots smallint[] := (select plots from private.regions where kingdom = v_king.id and land = p_land);
begin
  if v_plots is null or cardinality(p_cells) > 1296 then raise exception 'bad_target'; end if;
  if exists (select 1 from unnest(p_cells) c where c is null or c < 0 or c % 2000 > 1295 or c > 3295 or (c % 2000 / 36 / 4 * 9 + c % 2000 % 36 / 4) <> all (v_plots) or (c % 2000 % 36 between 16 and 19 and c % 2000 / 36 between 16 and 19))
    or (select count(distinct c % 2000) <> count(*) from unnest(p_cells) c) then raise exception 'city_spot'; end if;
  if private.city_level(v_king.xp) < 5 and exists (select 1 from unnest(p_cells) c where c >= 2000) and not (select creator from private.wallets where user_id = auth.uid()) then raise exception 'city_level'; end if;
  update private.regions set roads = p_cells::smallint[] where kingdom = v_king.id and land = p_land;
  return private.city_change(v_king.id, null, '{}');
end $$;
create or replace function public.city_sell(p_id integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_king private.kingdoms := private.own_city();
  v_plan private.plans;
  v_back integer;
begin
  select p.* into v_plan from private.buildings b join private.plans p on p.id = b.kind where b.id = p_id and b.kingdom = v_king.id;
  if not found then raise exception 'bad_target'; end if;
  if exists (select 1 from private.buildings b join private.plans p on p.id = b.kind where b.kingdom = v_king.id and p.needs = v_plan.id) then raise exception 'city_first'; end if;
  delete from private.buildings where id = p_id;
  if v_plan.kind = 'home' and private.city_jobs(v_king.id) > private.city_people(v_king.id) then raise exception 'city_homes'; end if;
  v_back := coalesce(v_plan.coins, v_plan.silver) / 4;
  perform private.pay(v_king.user_id, case when v_plan.coins is null then 'silver' else 'coins' end, -v_back);
  return private.city_change(v_king.id, null, jsonb_build_object(case when v_plan.coins is null then 'silver' else 'coins' end, v_back));
end $$;
-- Con el Pergamino del Oro, un 10 % más de lo que dan los comercios, aparte del tope diario. Se cuenta sobre lo del día: da igual cobrarlos de uno en uno
create or replace function private.scroll_gold(p_king private.kingdoms, p_coins integer)
returns integer language sql stable set search_path = '' as $$
  select case when w.scroll = 'scroll_gold' then (t.before + p_coins) / 10 - t.before / 10 else 0 end
  from private.wallets w, (select case when p_king.gold_day = private.mission_day() then p_king.gold_today else 0 end as before) t where w.user_id = p_king.user_id;
$$;
-- Tocar un edificio: cobra un comercio y lo vuelve a abrir si hay suministros, lo abre si estaba cerrado, o cosecha una granja.
-- Sin número es el centro de la tierra: en la capital, el castillo, que cobra los impuestos; en las demás, lo que da su fortaleza cada tantas horas
drop function if exists public.city_tap(integer); -- antes no tenía p_land
create or replace function public.city_tap(p_id integer default null, p_land integer default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_king  private.kingdoms := private.own_city();
  v_house private.buildings;
  v_plan  private.plans;
  v_land  record;
  v_n     integer;
  v_used  integer := 0;
  v_extra integer := 0; -- del Pergamino del Oro
  v_up    integer;
begin
  if p_id is null and p_land <> v_king.home then
    select r.*, g.taken_at into v_land from private.regions g join private.land_rules() r on r.land = g.land where g.kingdom = v_king.id and g.land = p_land;
    if not found then raise exception 'bad_target'; end if;
    if v_land.taken_at > now() - v_land.hours * interval '1 hour' then raise exception 'city_early'; end if;
    v_n := v_land.n;
    if v_land.gives = 'supplies' then
      v_n := least(v_n, private.city_store(v_king) - v_king.supplies);
      if v_n <= 0 then raise exception 'city_full'; end if;
      update private.kingdoms set supplies = supplies + v_n where id = v_king.id;
    elsif v_land.gives = 'energy' then
      if private.city_energy(v_king) + v_n > 99 then raise exception 'city_full'; end if;
      perform private.charge(v_king.id, v_n);
    else
      perform private.open_wallet(v_king.user_id);
      if v_land.gives = 'silver' then perform private.add_silver(v_king.user_id, v_n);
      else update private.wallets set coins = coins + v_n where user_id = v_king.user_id; end if;
    end if;
    update private.regions set taken_at = now() where kingdom = v_king.id and land = p_land;
    perform private.track(v_king.user_id, '{"city": 1}');
    v_up := private.earn_xp(v_king.id, 5);
    return private.city_change(v_king.id, null, jsonb_build_object(v_land.gives, v_n, 'xp', 5, 'up', v_up));
  end if;
  if p_id is null then
    v_n := private.city_tax(v_king);
    if v_n = 0 then raise exception 'city_early'; end if;
    update private.kingdoms set paid_at = now() where id = v_king.id;
    perform private.open_wallet(v_king.user_id);
    perform private.add_silver(v_king.user_id, v_n);
    return private.city_change(v_king.id, null, jsonb_build_object('silver', v_n));
  end if;
  select * into v_house from private.buildings where id = p_id and kingdom = v_king.id for update;
  select * into v_plan from private.plans where id = v_house.kind;
  if v_plan.id is null or v_plan.kind not in ('shop', 'farm') then raise exception 'bad_target'; end if;
  if v_house.harm is not null then raise exception 'city_harm'; end if;
  if v_house.built_at > now() or v_house.ready_at > now() then raise exception 'city_early'; end if;
  if v_plan.kind = 'farm' then
    v_n := least(private.city_yield(v_house), private.city_store(v_king) - v_king.supplies);
    if v_n <= 0 then raise exception 'city_full'; end if;
    perform private.charge(v_king.id, -1);
    update private.kingdoms set supplies = supplies + v_n where id = v_king.id;
  else
    if v_house.ready_at is not null then
      if private.gold_left(v_king) = 0 then raise exception 'city_cap'; end if;
      v_n := least(private.city_yield(v_house), private.gold_left(v_king));
      perform private.charge(v_king.id, -1);
      v_extra := private.scroll_gold(v_king, v_n);
      perform private.pay(v_king.user_id, 'coins', -v_n - v_extra);
      update private.kingdoms set gold_today = v_n + case when gold_day = private.mission_day() then gold_today else 0 end, gold_day = private.mission_day() where id = v_king.id;
    elsif v_king.supplies < v_plan.supplies then raise exception 'city_supplies';
    end if;
    if v_king.supplies >= v_plan.supplies then v_used := v_plan.supplies; end if;
    update private.kingdoms set supplies = supplies - v_used where id = v_king.id;
  end if;
  update private.buildings set stolen = 0, ready_at = case when v_plan.kind = 'farm' or v_used > 0 then now() + v_plan.cycle * interval '1 minute' end where id = p_id;
  if v_n is null then return private.city_change(v_king.id, p_id, jsonb_build_object('used', v_used)); end if; -- solo lo abrió
  perform private.track(v_king.user_id, '{"city": 1}');
  v_up := private.earn_xp(v_king.id, v_plan.xp);
  return private.city_change(v_king.id, p_id, jsonb_build_object(case v_plan.kind when 'farm' then 'supplies' else 'coins' end, v_n + v_extra, 'used', nullif(v_used, 0),
    'xp', v_plan.xp, 'up', v_up));
end $$;
-- «Recoger todo»: de una vez y en todas sus tierras, lo mismo que tocar cada cosa lista. Primero lo que no gasta energía; luego el oro de los comercios, los que más dan
-- por delante; después, las cosechas; y abre los que estén cerrados mientras haya suministros. Lo que apenas cabría en el almacén (menos de la mitad) lo deja para otro rato.
create or replace function public.city_collect()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_king   private.kingdoms := private.own_city();
  v        record;
  v_n      integer;
  v_silver integer := private.city_tax(v_king);
  v_coins  integer := 0; -- oro de los comercios, que tiene tope
  v_extra  integer := 0; -- y el de las fortalezas, que no
  v_power  integer := 0;
  v_have   integer := v_king.supplies;
  v_got    integer := 0; -- lo cosechado
  v_store  integer := private.city_store(v_king);
  v_gold   integer := private.gold_left(v_king);
  v_energy integer;
  v_used   integer := 0;
  v_times  integer := 0;
  v_xp     integer := 0;
  v_up     integer;
  v_new    boolean := false;
  v_taken  jsonb := '[]'; -- lo que dio cada edificio
  v_city   jsonb;
begin
  if v_silver < greatest(1, private.city_people(v_king.id) / 4) then v_silver := 0; end if; -- si no, por recoger a menudo se perderían los picos
  if v_silver > 0 then update private.kingdoms set paid_at = now() where id = v_king.id; v_new := true; end if;
  for v in select g.land, r.gives, r.n from private.regions g join private.land_rules() r on r.land = g.land
    where g.kingdom = v_king.id and g.land <> v_king.home and r.gives <> 'supplies' and g.taken_at <= now() - r.hours * interval '1 hour' for update of g loop
    if v.gives = 'energy' then
      continue when private.city_energy(v_king) + v_power + v.n > 99;
      v_power := v_power + v.n;
    elsif v.gives = 'silver' then v_silver := v_silver + v.n;
    else v_extra := v_extra + v.n; end if;
    update private.regions set taken_at = now() where kingdom = v_king.id and land = v.land;
    v_times := v_times + 1; v_xp := v_xp + 5;
  end loop;
  v_energy := floor(private.city_energy(v_king) + v_power);

  for v in select b.id, p.xp, y.n from private.buildings b join private.plans p on p.id = b.kind cross join lateral (select private.city_yield(b) as n) y
    where b.kingdom = v_king.id and p.kind = 'shop' and b.harm is null and b.built_at <= now() and b.ready_at <= now()
    order by y.n > v_gold, case when y.n > v_gold then y.n else -y.n end, b.id loop
    exit when v_gold = 0 or v_energy = 0;
    v_n := least(v.n, v_gold);
    v_gold := v_gold - v_n; v_coins := v_coins + v_n; v_energy := v_energy - 1; v_used := v_used + 1; v_times := v_times + 1; v_xp := v_xp + v.xp;
    v_taken := v_taken || jsonb_build_object('id', v.id, 'coins', v_n);
    update private.buildings set stolen = 0, ready_at = null where id = v.id;
  end loop;

  for i in 1 .. 2 loop -- la segunda vuelta, por lo que dejaron libre los comercios al abrir
    for v in select g.land, r.n from private.regions g join private.land_rules() r on r.land = g.land
      where g.kingdom = v_king.id and g.land <> v_king.home and r.gives = 'supplies' and g.taken_at <= now() - r.hours * interval '1 hour' for update of g loop
      v_n := least(v.n, v_store - v_have);
      continue when v_n * 2 < v.n;
      v_have := v_have + v_n; v_got := v_got + v_n; v_times := v_times + 1; v_xp := v_xp + 5;
      update private.regions set taken_at = now() where kingdom = v_king.id and land = v.land;
    end loop;
    for v in select b.id, p.xp, p.cycle, y.n from private.buildings b join private.plans p on p.id = b.kind cross join lateral (select private.city_yield(b) as n) y
      where b.kingdom = v_king.id and p.kind = 'farm' and b.harm is null and b.built_at <= now() and (b.ready_at is null or b.ready_at <= now()) order by y.n desc, b.id loop
      exit when v_energy = 0;
      v_n := least(v.n, v_store - v_have);
      continue when v_n * 2 < v.n;
      v_have := v_have + v_n; v_got := v_got + v_n; v_energy := v_energy - 1; v_used := v_used + 1; v_times := v_times + 1; v_xp := v_xp + v.xp;
      v_taken := v_taken || jsonb_build_object('id', v.id, 'supplies', v_n);
      update private.buildings set stolen = 0, ready_at = now() + v.cycle * interval '1 minute' where id = v.id;
    end loop;
    for v in select b.id, p.supplies, p.cycle from private.buildings b join private.plans p on p.id = b.kind
      where b.kingdom = v_king.id and p.kind = 'shop' and b.harm is null and b.built_at <= now() and b.ready_at is null order by p.gold desc, b.id loop
      continue when v.supplies > v_have;
      v_have := v_have - v.supplies; v_new := true;
      update private.buildings set stolen = 0, ready_at = now() + v.cycle * interval '1 minute' where id = v.id;
    end loop;
  end loop;

  if v_times = 0 and not v_new then v_city := private.city_change(v_king.id, null, '{}');
  else
    v_extra := v_extra + private.scroll_gold(v_king, v_coins);
    update private.kingdoms set supplies = v_have, gold_today = v_coins + case when gold_day = private.mission_day() then gold_today else 0 end, gold_day = private.mission_day() where id = v_king.id;
    if v_power <> v_used then perform private.charge(v_king.id, v_power - v_used); end if;
    perform private.open_wallet(v_king.user_id);
    if v_silver > 0 then perform private.add_silver(v_king.user_id, v_silver); end if;
    if v_coins + v_extra > 0 then perform private.pay(v_king.user_id, 'coins', -v_coins - v_extra); end if;
    if v_times > 0 then
      perform private.track(v_king.user_id, jsonb_build_object('city', v_times));
      v_up := private.earn_xp(v_king.id, v_xp);
    end if;
    v_city := private.city_change(v_king.id, null, jsonb_build_object('coins', nullif(v_coins + v_extra, 0), 'silver', nullif(v_silver, 0), 'supplies', nullif(v_got, 0),
      'energy', nullif(v_power, 0), 'xp', nullif(v_xp, 0), 'up', v_up)) || private.all_buildings(v_king.id);
  end if;
  return v_city || jsonb_build_object('taken', v_taken, 'times', v_times);
end $$;
-- Una parcela pegada a las propias. Las regaladas no piden nivel ni dinero
drop function if exists public.city_plot(integer, text); -- antes no tenía p_land
create or replace function public.city_plot(p_plot integer, p_currency text default null, p_land integer default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_king  private.kingdoms := private.own_city();
  v_land  private.regions;
  v_price jsonb;
  v_up    integer;
begin
  p_land := coalesce(p_land, v_king.home);
  select * into v_land from private.regions where kingdom = v_king.id and land = p_land;
  if v_land.land is null or p_plot is null or p_plot not between 0 and (select last_plot from private.land_rules() where land = p_land) or p_plot = any (v_land.plots)
    or not exists (select 1 from unnest(v_land.plots) o where abs(o / 9 - p_plot / 9) + abs(o % 9 - p_plot % 9) = 1) then raise exception 'city_spot'; end if;
  if v_king.free_plots = 0 then
    if p_currency is null or p_currency not in ('coins', 'diamonds') then raise exception 'not_for_sale'; end if;
    v_price := private.lands_json(v_king) -> (p_land - 1) -> 'plot';
    if private.city_level(v_king.xp) < (v_price ->> 'level')::integer and not (select creator from private.wallets where user_id = v_king.user_id) then raise exception 'city_level'; end if;
    perform private.pay(v_king.user_id, p_currency, (v_price ->> p_currency)::integer);
  end if;
  update private.regions set plots = plots || p_plot::smallint where kingdom = v_king.id and land = p_land;
  update private.kingdoms set free_plots = greatest(0, free_plots - 1) where id = v_king.id;
  v_up := private.earn_xp(v_king.id, 10);
  return private.city_change(v_king.id, null, jsonb_build_object('xp', 10, 'up', v_up));
end $$;
-- Abrir otra tierra
create or replace function public.city_land(p_land integer, p_currency text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_king  private.kingdoms := private.own_city();
  v_price record;
  v_up    integer;
begin
  if p_land is null or p_land not between 1 and 4 or not v_king.settled or exists (select 1 from private.regions where kingdom = v_king.id and land = p_land) then raise exception 'bad_target'; end if;
  if p_currency is null or p_currency not in ('coins', 'diamonds') then raise exception 'not_for_sale'; end if;
  select * into v_price from private.land_price(v_king.id);
  if private.city_level(v_king.xp) < v_price.level then raise exception 'city_level'; end if;
  perform private.pay(v_king.user_id, p_currency, case p_currency when 'coins' then v_price.coins else v_price.coins / 20 end);
  perform private.open_land(v_king.id, p_land);
  v_up := private.earn_xp(v_king.id, 25);
  return private.city_change(v_king.id, null, jsonb_build_object('xp', 25, 'up', v_up)) || private.all_buildings(v_king.id);
end $$;
-- Elegir en qué tierra está el castillo: una sola vez, al principio. La ciudad se muda entera; lo que caiga en el mar, a lo más cercano que haya libre
create or replace function public.city_settle(p_land integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_king private.kingdoms := private.own_city();
  v_last integer := (select last_plot from private.land_rules() where land = p_land);
  v_list smallint[];
  v_sea  integer;
begin
  if v_king.settled or v_last is null then raise exception 'bad_target'; end if;
  update private.kingdoms set settled = true, home = p_land where id = v_king.id;
  if p_land <> v_king.home then
    select array_agg(p) filter (where p <= v_last), count(*) filter (where p > v_last) into v_list, v_sea from private.regions r, unnest(r.plots) p where r.kingdom = v_king.id;
    for i in 1 .. v_sea loop
      v_list := v_list || (select p::smallint from generate_series(0, v_last) p where p <> all (v_list) and exists (select 1 from unnest(v_list) o where abs(o / 9 - p / 9) + abs(o % 9 - p % 9) = 1)
        order by abs(p / 9 - 4) + abs(p % 9 - 4), p desc limit 1);
    end loop;
    update private.regions set land = p_land, plots = v_list, roads = null where kingdom = v_king.id;
    update private.buildings set land = p_land where kingdom = v_king.id;
    perform private.make_room(v_king.id, p_land);
  end if;
  return private.city_change(v_king.id, null, '{}') || private.all_buildings(v_king.id);
end $$;
-- Reparar un edificio: al momento, con plata, o gratis en 6 horas. También se puede con un reto (public.start_cure)
create or replace function public.city_mend(p_id integer, p_now boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_king private.kingdoms := private.own_city();
begin
  if not exists (select 1 from private.buildings where id = p_id and kingdom = v_king.id and harm is not null and (p_now or mend_at is null)) then raise exception 'bad_target'; end if;
  if p_now then
    perform private.pay(v_king.user_id, 'silver', 10 + private.city_level(v_king.xp));
    perform private.cure(p_id);
  else
    update private.buildings set mend_at = now() + interval '6 hours' where id = p_id;
  end if;
  return private.city_change(v_king.id, p_id, '{}');
end $$;
-- Ayudar a un amigo: repara lo que esté dañado o adelanta una obra, un cobro o una cosecha. Los dos ganan energía
create or replace function public.city_help(p_kingdom uuid, p_id integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_mine  uuid := private.my_kingdom();
  v_house private.buildings;
  v_up    integer;
begin
  perform 1 from private.kingdoms where id in (p_kingdom, v_mine) order by id for update; -- siempre en el mismo orden
  if private.helps_left(v_uid, p_kingdom) = 0 then raise exception 'help_limit'; end if;
  perform private.mend_city(p_kingdom);
  select * into v_house from private.buildings where id = p_id and kingdom = p_kingdom for update;
  if v_house.harm is not null then
    perform private.cure(p_id);
  elsif v_house.built_at > now() then
    update private.buildings b set built_at = built_at - x.less, ready_at = ready_at - x.less
    from (select least(v_house.built_at - now(), greatest(interval '30 minutes', p.work * interval '1 minute' / 4)) as less from private.plans p where p.id = v_house.kind) x where b.id = p_id;
  elsif v_house.ready_at > now() then
    update private.buildings b set ready_at = ready_at - greatest(interval '30 minutes', p.cycle * interval '1 minute' / 4) from private.plans p where b.id = p_id and p.id = b.kind;
  else raise exception 'help_none';
  end if;
  insert into private.city_log (kingdom, who, what, kind) values (p_kingdom, v_uid, 'help', v_house.kind);
  perform private.charge(p_kingdom, 1);
  perform private.charge(v_mine, 1);
  perform private.open_wallet(v_uid);
  perform private.add_silver(v_uid, 5);
  v_up := private.earn_xp(v_mine, 3);
  return private.city_change(v_mine, null, jsonb_build_object('silver', 5, 'energy', 1, 'xp', 3, 'up', v_up))
    || jsonb_build_object('building', (select private.building_json(b) from private.buildings b where id = p_id), 'helps', private.helps_left(v_uid, p_kingdom));
end $$;
-- Quién defiende una tierra; null, un soldado
drop function if exists public.city_guardian(text); -- antes no tenía p_land
create or replace function public.city_guardian(p_guardian text default null, p_land integer default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_king private.kingdoms := private.own_city();
  v_old  text;
begin
  p_land := coalesce(p_land, v_king.home);
  if p_guardian is not null and not exists (select 1 from private.items i join private.wallets w on w.user_id = v_king.user_id and i.id = any (w.owned)
    where i.id = p_guardian and i.kind = 'guardian') then raise exception 'not_owned'; end if;
  select guardian into v_old from private.regions where kingdom = v_king.id and land = p_land;
  if not found then raise exception 'bad_target'; end if;
  if v_old is distinct from p_guardian then
    update private.regions set guardian = null where kingdom = v_king.id and land = p_land;
    update private.regions set guardian = v_old where kingdom = v_king.id and guardian = p_guardian; -- si estaba en otra tierra, se cambian el puesto
    update private.regions set guardian = p_guardian where kingdom = v_king.id and land = p_land;
  end if;
  return private.city_change(v_king.id, null, '{}');
end $$;
-- Usar un objeto de la tienda: tregua, 20 de energía o 100 suministros
create or replace function public.city_item(p_kind text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_king private.kingdoms := private.own_city();
begin
  if p_kind = 'truce' then
    if v_king.safe_until > now() then raise exception 'truce_on'; end if;
    if v_king.truce_at > now() - interval '3 days' then raise exception 'truce_rest'; end if;
    update private.kingdoms set safe_until = now() + interval '1 day', truce_at = now() where id = v_king.id;
  elsif p_kind = 'energy' then
    if private.city_energy(v_king) > 79 then raise exception 'city_full'; end if;
    perform private.charge(v_king.id, 20);
  elsif p_kind = 'grain' then update private.kingdoms set supplies = supplies + 100 where id = v_king.id;
  else raise exception 'bad_target'; end if;
  update private.wallets set bag = bag || jsonb_build_object(p_kind, (bag ->> p_kind)::integer - 1) where user_id = v_king.user_id and (bag ->> p_kind)::integer > 0;
  if not found then raise exception 'no_powerups'; end if;
  return private.city_change(v_king.id, null, '{}');
end $$;
-- Quien diseñó su ciudad antes de registrarse la encuentra igual: coloca los edificios del comienzo donde los puso
create or replace function public.city_layout(p_spots jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_king private.kingdoms := private.own_city();
begin
  if v_king.xp > 0 or (select array_agg(kind order by kind) from private.buildings where kingdom = v_king.id and land = v_king.home) is distinct from (select array_agg(s ->> 'k' order by s ->> 'k') from jsonb_array_elements(private.starter(true)) s)
    or (select array_agg(s ->> 'k' order by s ->> 'k') from jsonb_array_elements(p_spots) s) is distinct from (select array_agg(s ->> 'k' order by s ->> 'k') from jsonb_array_elements(private.starter(true)) s) then
    raise exception 'bad_target';
  end if;
  delete from private.buildings where kingdom = v_king.id and land = v_king.home;
  perform private.lay_out(v_king.id, v_king.home, p_spots);
  return public.get_city(null, true);
end $$;

-- ---------- Ataques y retos ----------
-- Cierra lo que esté por cerrar. 'raid': ataque a otra ciudad; 'cure': reto para reparar un edificio propio (at)
create or replace function private.close_siege(p_id uuid)
returns private.sieges language plpgsql volatile set search_path = '' as $$
declare
  v_siege private.sieges;
  v_king  private.kingdoms;
  v_prize integer;
begin
  select * into v_siege from private.sieges where id = p_id for update;
  if v_siege.finished_at is not null then return v_siege; end if;
  v_siege.won := v_siege.hits >= v_siege.need;
  if v_siege.kind = 'raid' then
    perform private.lock_cities(v_siege);
    select * into v_king from private.kingdoms where id = v_siege.kingdom;
    select prize into v_prize from private.guardian_rules(v_siege.guardian);
    if v_siege.won then
      v_siege.taken := private.loot_city(v_king, greatest(1, v_siege.at));
      if v_king.user_id is not null then -- arde un edificio, o dos si está poco defendida, y queda en paz medio día
        v_siege.broken := private.strike(v_king.id, case when private.city_defence(v_king.id, greatest(1, v_siege.at)) < 30 then 2 else 1 end, 'fire', false, greatest(1, v_siege.at));
        update private.kingdoms set safe_until = now() + interval '12 hours' where id = v_king.id;
      end if;
      if v_siege.catapult then -- solo se gasta si gana
        update private.wallets set bag = bag || jsonb_build_object('catapult', greatest(0, (bag ->> 'catapult')::integer - 1)) where user_id = v_siege.user_id;
      end if;
    elsif v_king.user_id is not null then -- al dueño, 5 de plata por la defensa
      perform private.open_wallet(v_king.user_id);
      perform private.add_silver(v_king.user_id, 5);
    end if;
    if v_siege.hits > 0 then
      insert into private.games (user_id, category, ranked, score, finished_at) values (v_siege.user_id, 'kingdom', true,
        v_siege.hits * 50 + case when v_siege.won then 100 + 25 * v_prize else 0 end, clock_timestamp());
      perform private.open_wallet(v_siege.user_id);
      perform private.add_silver(v_siege.user_id, 3 * v_siege.hits);
      update private.wallets set coins = coins + private.siege_gold(v_siege) where user_id = v_siege.user_id;
    end if;
    if v_siege.won then
      perform private.track(v_siege.user_id, '{"raids": 1}');
      perform private.earn_xp((select id from private.kingdoms where user_id = v_siege.user_id), 10);
    end if;
  elsif v_siege.kind = 'cure' then
    if v_siege.won then perform private.cure(v_siege.at); end if;
  elsif v_siege.kind = 'story' then
    v_siege.place := private.end_story(v_siege);
  elsif v_siege.kind = 'quest' then
    v_siege.place := private.end_quest(v_siege);
  elsif v_siege.kind = 'mine' then
    v_siege.place := private.end_mine(v_siege);
  elsif v_siege.kind = 'page' then
    v_siege.place := private.end_page(v_siege);
  end if;
  update private.sieges set won = v_siege.won, place = v_siege.place, broken = v_siege.broken, taken = v_siege.taken, finished_at = clock_timestamp()
  where id = p_id returning * into v_siege;
  return v_siege;
end $$;
-- Las dos ciudades de un ataque, siempre en el mismo orden
create or replace function private.lock_cities(p_siege private.sieges)
returns void language plpgsql volatile set search_path = '' as $$
begin
  perform 1 from private.kingdoms where id = p_siege.kingdom or user_id = p_siege.user_id order by id for update;
end $$;
-- Oro de un ataque ganado: el premio por el guardián y lo que se llevó de los comercios
create or replace function private.siege_gold(p_siege private.sieges)
returns integer language sql stable set search_path = '' as $$
  select case when p_siege.kind = 'raid' and p_siege.won then 3 * prize + p_siege.taken else 0 end from private.guardian_rules(p_siege.guardian);
$$;
-- Los que se quedaron a medias se resuelven con lo que llevaban. Los de la mina no: el pozo espera a que vuelva el jugador
create or replace function private.sweep_sieges(p_user uuid, p_kingdom uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare v_id uuid;
begin
  for v_id in select id from private.sieges where finished_at is null and served_at < now() - interval '2 minutes' and kind <> 'mine'
    and (user_id = p_user or kingdom = p_kingdom) order by created_at
  loop
    perform private.close_siege(v_id);
  end loop;
end $$;
create or replace function private.start_siege(p_user uuid, p_kind text, p_kingdom uuid, p_at integer, p_guardian text, p_need integer, p_levels integer[], p_limit integer)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_id   uuid;
  v_list integer[] := private.siege_questions(p_user, p_levels, (select theme from private.guardian_rules(p_guardian)));
begin
  insert into private.sieges (kind, user_id, kingdom, at, guardian, need, limit_ms, asked)
  values (p_kind, p_user, p_kingdom, p_at, p_guardian, p_need, p_limit, v_list) returning id into v_id;
  return jsonb_build_object('id', v_id, 'guardian', coalesce(p_guardian, 'soldier'), 'need', p_need, 'total', cardinality(v_list),
    'question', private.next_siege_question(v_id, private.ready_ms()), 'starts_in', private.ready_ms());
end $$;
-- Atacar una tierra de una ciudad gasta un pergamino de guerra: primero los de cada día y luego los comprados
drop function if exists public.start_attack(uuid, boolean); -- antes no tenía p_land
create or replace function public.start_attack(p_kingdom uuid, p_catapult boolean default false, p_land integer default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_mine uuid := private.my_kingdom();
  v_king private.kingdoms;
  v_lost private.sieges;
  v_wars jsonb;
  v_rule record;
  v_out  jsonb;
begin
  perform private.sweep_sieges(v_uid, p_kingdom);
  if not private.can_raid(v_uid, p_kingdom) then raise exception 'kingdom_gone'; end if;
  perform 1 from private.kingdoms where id in (p_kingdom, v_mine) order by id for update; -- en el mismo orden que al resolverlo
  -- Si no le llegó la respuesta y lo intenta otra vez, el de antes no cuenta
  delete from private.sieges where user_id = v_uid and kind = 'raid' and kingdom = p_kingdom and n = 1 and last is null and used = '{}' and finished_at is null
    and created_at > now() - interval '1 minute' returning * into v_lost;
  if v_lost.scroll then update private.wallets set bag = bag || jsonb_build_object('war', coalesce((bag ->> 'war')::integer, 0) + 1) where user_id = v_uid; end if;
  select * into v_king from private.kingdoms where id = p_kingdom;
  p_land := coalesce(p_land, v_king.home);
  if not exists (select 1 from private.regions where kingdom = p_kingdom and land = p_land) then raise exception 'bad_target'; end if;
  if v_king.safe_until > now() then raise exception 'kingdom_safe'; end if;
  if private.raided(p_kingdom) then raise exception 'already_raided'; end if; -- una vez al día cada ciudad
  v_wars := private.wars(v_uid);
  if (v_wars ->> 'free')::integer = 0 then
    if (v_wars ->> 'extra')::integer = 0 then raise exception 'raid_limit'; end if;
    update private.wallets set bag = bag || jsonb_build_object('war', (bag ->> 'war')::integer - 1) where user_id = v_uid;
  end if;
  if p_catapult then
    if private.shot_today(v_uid) then raise exception 'catapult_day'; end if;
    if not exists (select 1 from private.wallets where user_id = v_uid and (bag ->> 'catapult')::integer > 0) then raise exception 'no_powerups'; end if;
  end if;
  update private.kingdoms set safe_until = null where id = v_mine and safe_until > now(); -- quien ataca deja de estar en paz
  select * into v_rule from private.city_rules(private.defender(v_king, p_land));
  v_out := private.start_siege(v_uid, 'raid', p_kingdom, p_land, private.defender(v_king, p_land), v_rule.need - coalesce(p_catapult, false)::integer, v_rule.levels, v_rule.limit_ms); -- la catapulta ahorra un acierto
  update private.sieges set created_at = coalesce(v_lost.created_at, created_at), catapult = coalesce(p_catapult, false), scroll = (v_wars ->> 'free')::integer = 0
  where id = (v_out ->> 'id')::uuid;
  return v_out;
end $$;
-- Reto para reparar un edificio propio: 2 aciertos de 3
create or replace function public.start_cure(p_id integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_king private.kingdoms := private.own_city();
begin
  if not exists (select 1 from private.buildings where id = p_id and kingdom = v_king.id and harm is not null) then raise exception 'bad_target'; end if;
  delete from private.sieges where user_id = v_king.user_id and kind = 'cure' and (finished_at is null or created_at < now() - interval '1 day');
  return private.start_siege(v_king.user_id, 'cure', v_king.id, p_id, null, 2, '{1,1,2}', 10000);
end $$;
create or replace function private.own_siege(p_id uuid)
returns private.sieges language plpgsql volatile set search_path = '' as $$
declare v_siege private.sieges;
begin
  select * into v_siege from private.sieges where id = p_id and user_id = auth.uid() for update;
  if not found then raise exception 'game_not_found'; end if;
  return v_siege;
end $$;
create or replace function public.answer_siege(p_id uuid, p_n integer, p_choice integer, p_elapsed_ms integer, p_text text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_siege   private.sieges := private.own_siege(p_id);
  v_round   private.rounds := private.siege_round(v_siege);
  v_correct integer := array_position(v_siege.option_order, 0::smallint) - 1;
  v_word    boolean := cardinality(v_siege.option_order) = 1;
  v_elapsed numeric;
  v_late    boolean;
  v_hit     boolean;
  v_next    jsonb;
begin
  if (v_siege.last ->> 'n')::int = p_n then return v_siege.last; end if; -- reintento de red
  if v_siege.kind = 'page' then perform 1 from private.folios where id = (select folio from private.folio_pieces where siege = p_id) for update; end if; -- antes que nada: puede ser de varios
  if v_siege.finished_at is not null or p_n is distinct from v_siege.n then raise exception 'not_served'; end if;
  v_elapsed := greatest(coalesce(p_elapsed_ms, 0), 0, private.word_ms(v_round) - 1500);
  v_late := case when v_word then p_text is null else p_choice is null end or v_elapsed >= private.siege_limit(v_siege);
  if v_word and not v_late and p_text <> '' and private.word_hit(v_round.question_id, p_text) is null then return jsonb_build_object('retry', true); end if;
  v_hit := not v_late and coalesce(case when v_word then private.word_hit(v_round.question_id, p_text) is not null else p_choice = v_correct end, false);
  v_siege.hits := v_siege.hits + v_hit::integer;
  update private.sieges set hits = v_siege.hits where id = p_id;
  if v_siege.kind = 'raid' then perform private.lock_cities(v_siege); end if; -- acertar da energía a la propia: se toman las dos en orden
  if v_hit then
    perform private.track(v_siege.user_id, jsonb_build_object('hits', 1, case v_siege.kind when 'story' then 'story' when 'quest' then 'quest' when 'mine' then 'digs' when 'page' then 'pieces' else 'kingdom' end, 1, category, 1)) from private.questions where id = v_round.question_id;
  end if;

  -- Acaba con la última pregunta, si ya no puede vencer al guardián, si lo vence en un duelo de misiones o en un reto, o si pasa de nivel en la mina
  if p_n = cardinality(v_siege.asked) or v_siege.hits + cardinality(v_siege.asked) - p_n < v_siege.need or v_siege.kind in ('quest', 'cure', 'mine') and v_siege.hits >= v_siege.need then
    v_siege := private.close_siege(p_id);
  else
    v_next := private.next_siege_question(p_id, 1300);
  end if;
  v_siege.last := jsonb_build_object('n', p_n, 'correct', v_correct, 'hit', v_hit, 'timed_out', v_late, 'score', v_siege.hits, 'question', v_next,
    'word', case when v_word then private.word_answer(v_round.question_id) end,
    'end', case when v_next is not null then null when v_siege.kind in ('story', 'quest', 'mine', 'page') then v_siege.place else jsonb_build_object('won', v_siege.won, 'burned', v_siege.broken, 'loot', v_siege.taken,
      'silver', case when v_siege.kind = 'raid' then 3 * v_siege.hits else 0 end, 'coins', private.siege_gold(v_siege), 'xp', case when v_siege.kind = 'raid' and v_siege.won then 10 end,
      'points', case when v_siege.kind = 'raid' then v_siege.hits * 50 + case when v_siege.won
        then 100 + 25 * (select prize from private.guardian_rules(v_siege.guardian)) else 0 end else 0 end) end);
  update private.sieges set last = v_siege.last where id = p_id;
  return v_siege.last;
end $$;
create or replace function public.siege_power(p_id uuid, p_n integer, p_kind text, p_at integer default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_siege private.sieges := private.own_siege(p_id);
  v_word  boolean := cardinality(v_siege.option_order) = 1;
begin
  if p_kind is null or p_kind not in ('half', 'hint', 'letter') then raise exception 'bad_powerup'; end if;
  if v_siege.finished_at is not null or p_n is distinct from v_siege.n or (p_kind = 'half') = v_word
    or not (v_siege.kind = 'page' or private.trivia_powers()) then raise exception 'powerup_unavailable'; end if;
  if not (case p_kind when 'half' then v_siege.removed is not null when 'hint' then v_siege.hinted else v_siege.letter is not null end) then -- si no, es un reintento de red
    if p_kind = any (v_siege.used) then raise exception 'powerup_used'; end if;
    if p_kind = 'letter' and not private.can_open(private.siege_round(v_siege), p_at) then raise exception 'powerup_unavailable'; end if;
    perform private.spend_powers(v_siege.user_id, (p_kind = 'half')::int, 0, 0, (p_kind = 'hint')::int, (p_kind = 'letter')::int);
    update private.sieges set used = used || p_kind, hinted = hinted or p_kind = 'hint', letter = case when p_kind = 'letter' then p_at else letter end,
      removed = case when p_kind = 'half' then array(select i - 1 from unnest(option_order) with ordinality as t(o, i) where o <> 0 order by random() limit 2) end
    where id = p_id returning * into v_siege;
  end if;
  return jsonb_build_object('removed', v_siege.removed, 'question', case when v_word then private.question_json(private.siege_round(v_siege)) end);
end $$;
create or replace function public.leave_siege(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  perform private.own_siege(p_id);
  perform private.close_siege(p_id);
end $$;
create or replace function public.name_kingdom(p_name text, p_currency text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_mine  uuid := private.my_kingdom();
  v_name  text := private.clean_name(p_name);
  v_old   text;
  v_price integer;
begin
  -- «Reino» ya lo pone el juego
  v_name := btrim(regexp_replace(regexp_replace(v_name, '^((el|the) )?(reino|kingdom)( of)? ', '', 'i'), ' (kingdom|reino)$', '', 'i'));
  if char_length(v_name) not between 2 and 10 then raise exception 'realm_name_length'; end if;
  select title into v_old from private.kingdoms where id = v_mine for update;
  if v_old is distinct from v_name then
    if v_old is not null then
      select case p_currency when 'coins' then coins when 'silver' then silver when 'diamonds' then diamonds end into v_price from private.items where id = 'kingdom_name';
      if v_price is null then raise exception 'realm_name_price'; end if;
      perform private.open_wallet(v_uid);
      update private.wallets set
        coins = coins - case when p_currency = 'coins' then v_price else 0 end,
        silver = silver - case when p_currency = 'silver' then v_price else 0 end,
        diamonds = diamonds - case when p_currency = 'diamonds' then v_price else 0 end
      where user_id = v_uid and case p_currency when 'coins' then coins when 'silver' then silver else diamonds end >= v_price;
      if not found then raise exception 'not_enough'; end if;
    end if;
    update private.kingdoms set title = v_name where id = v_mine; -- si está ocupado, el error deshace también el cobro
  end if;
  return public.get_city(null, true);
exception when unique_violation then raise exception 'realm_name_taken';
end $$;
-- Los que se registraron antes de que hubiera reinos, y las ciudades del juego
select private.open_kingdom(user_id) from private.profiles p where not exists (select 1 from private.kingdoms where user_id = p.user_id);
select private.bot_cities();

-- ---------- Modo historia ----------
-- Un camino de niveles desde que se formó la Tierra. Cada nivel pregunta de su tema (questions.lesson) y cada era acaba en un reto ('*')
-- con los temas de toda la era. Las eras nuevas se añaden al final, aquí y en STORY_ERAS (historia.js): los números de los niveles no cambian
create or replace function private.story_path()
returns text[] language sql immutable set search_path = '' as $$
  select '{p1,p2,*,z1,z2,z3,*,m1,m2,m3,*,c1,c2,*,s1,s2,s3,n1,n2,*,k1,b1,b2,h1,*}'::text[];
$$;

create or replace function private.story_lessons(p_level integer)
returns text[] language sql immutable set search_path = '' as $$
  select case when p[p_level] = '*' then p[coalesce((select max(i) from generate_series(1, p_level - 1) i where p[i] = '*'), 0) + 1 : p_level - 1]
    else p[p_level : p_level] end
  from private.story_path() p;
$$;

-- Hasta qué nivel puede jugar: el que sigue al último superado. El creador, todos
create or replace function private.story_open(p_user uuid)
returns integer language sql stable set search_path = '' as $$
  select least(cardinality(private.story_path()), case when exists (select 1 from private.wallets where user_id = p_user and creator) then 1000
    else coalesce((select max(level) from private.story where user_id = p_user), 0) + 1 end);
$$;

-- Con el Pergamino de la Fortuna, los cofres de estrellas traen la mitad más de oro
create or replace function private.lucky(p_user uuid, p_coins integer)
returns integer language sql stable set search_path = '' as $$
  select case when exists (select 1 from private.wallets where user_id = p_user and scroll = 'scroll_fortune') then p_coins / 2 else 0 end;
$$;

-- Resultado de un nivel: una estrella menos por fallo. Los puntos y la plata cuentan solo por lo que mejora su marca.
-- Al reunir todas las estrellas de una era se abre su premio, y con las de toda la Prehistoria (los 25 primeros niveles), otro mayor
create or replace function private.end_story(p_siege private.sieges)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_path   text[] := private.story_path();
  v_stars  integer := case when p_siege.hits >= p_siege.need then 3 - cardinality(p_siege.asked) + p_siege.hits else 0 end;
  v_score  integer := p_siege.hits * 50 + v_stars * 50;
  v_old    private.story;
  v_silver integer := 0;
  v_coins  integer := 0;
  v_gems   integer := 0;
  v_title  text;
  v_from   integer; -- primer y último nivel de la era
  v_to     integer;
  v_era    boolean := false;
  v_guards text[] := '{}';
begin
  select * into v_old from private.story where user_id = p_siege.user_id and level = p_siege.at;
  if v_stars > 0 then
    v_silver := 10 * greatest(0, v_stars - coalesce(v_old.stars, 0));
    v_score := greatest(0, v_score - coalesce(v_old.score, 0));
    insert into private.story (user_id, level, stars, score) values (p_siege.user_id, p_siege.at, v_stars, v_score)
    on conflict (user_id, level) do update set stars = greatest(story.stars, excluded.stars), score = story.score + excluded.score;
    if v_old.level is null and v_path[p_siege.at] = '*' then -- la primera vez que supera el reto de una era
      v_coins := case p_siege.at when 25 then 200 else 60 end; -- el 25 cierra la Prehistoria
      if p_siege.at = 25 then v_title := 'title_time'; end if;
    end if;
    if v_stars = 3 and coalesce(v_old.stars, 0) < 3 then
      select coalesce(max(i) filter (where i < p_siege.at), 0) + 1, min(i) filter (where i >= p_siege.at) into v_from, v_to
      from generate_subscripts(v_path, 1) i where v_path[i] = '*';
      select count(*) filter (where level between v_from and v_to) = v_to - v_from + 1,
        case when count(*) filter (where level <= 25) = 25 and p_siege.at <= 25 then 4 else 0 end into v_era, v_gems
      from private.story where user_id = p_siege.user_id and stars = 3;
      if v_gems > 0 then v_guards := '{chief}'; end if;
      if v_era then
        v_coins := v_coins + 80 + private.lucky(p_siege.user_id, 80);
        v_gems := v_gems + 1;
        v_guards := v_guards || case left(v_path[v_from], 1) when 'm' then '{raptor}'::text[] when 'c' then '{mammoth}' else '{}' end;
      end if;
    end if;
    perform private.open_wallet(p_siege.user_id);
    perform private.add_silver(p_siege.user_id, v_silver);
    update private.wallets set coins = coins + v_coins, diamonds = diamonds + v_gems,
      owned = owned || array(select x from unnest(v_guards || v_title) x where x is not null and not (x = any (owned)))
    where user_id = p_siege.user_id;
    perform private.post_guardian(p_siege.user_id, g) from unnest(v_guards) g;
    if v_score > 0 then
      insert into private.games (user_id, category, ranked, score, finished_at) values (p_siege.user_id, 'story', true, v_score, clock_timestamp());
    end if;
  else
    v_score := 0;
  end if;
  return jsonb_build_object('won', v_stars > 0, 'stars', v_stars, 'best', greatest(v_stars, coalesce(v_old.stars, 0)), 'first', v_stars > 0 and v_old.level is null,
    'silver', v_silver, 'coins', v_coins, 'diamonds', v_gems, 'points', v_score, 'title', v_title, 'era', v_era, 'guards', v_guards);
end $$;

create or replace function public.get_story()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  return jsonb_build_object('open', private.story_open(v_uid), 'total', cardinality(private.story_path()),
    'stars', coalesce((select jsonb_object_agg(level, stars) from private.story where user_id = v_uid), '{}'::jsonb));
end $$;

-- 5 preguntas de 12 segundos, de menos a más difícil; los retos, 7 y sin las fáciles. Se supera con dos fallos como mucho
create or replace function public.start_story(p_level integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_boss  boolean := (private.story_path())[p_level] = '*';
  v_id    uuid;
  v_list  integer[];
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if v_boss is null then raise exception 'bad_level'; end if;
  perform private.open_wallet(v_uid);
  perform 1 from private.wallets where user_id = v_uid for update;
  for v_id in select id from private.sieges where user_id = v_uid and kind = 'story' and finished_at is null loop
    perform private.close_siege(v_id);
  end loop;
  delete from private.sieges where user_id = v_uid and kind = 'story' and created_at < now() - interval '60 days';
  if p_level > private.story_open(v_uid) then raise exception 'level_locked'; end if;
  select array_agg(id order by level, k, random()) into v_list from (
    select id, level, k from (
      select q.id, q.level, row_number() over (partition by q.lesson order by t.lang is null, s.at nulls first, random()) as k
      from private.questions q left join private.seen_questions(v_uid) s on s.question_id = q.id
      left join private.translations t on t.question_id = q.id and t.lang = private.lang()
      where q.active and q.lesson = any (private.story_lessons(p_level)) and (q.level > 1 or not v_boss)) x
    order by k, random() limit case when v_boss then 7 else 5 end) y; -- en un reto, de todos los temas por igual
  insert into private.sieges (kind, user_id, at, need, limit_ms, asked)
  values ('story', v_uid, p_level, cardinality(v_list) - 2,
    12000 + case when exists (select 1 from private.wallets where user_id = v_uid and scroll = 'scroll_time') then 1000 else 0 end, v_list) returning id into v_id; -- Pergamino del Tiempo
  return jsonb_build_object('id', v_id, 'need', cardinality(v_list) - 2, 'total', cardinality(v_list), 'question', private.next_siege_question(v_id, private.ready_ms()), 'starts_in', private.ready_ms());
end $$;

-- ---------- Minijuegos ----------
-- Tres juegos de 30 niveles: 'memory' (parejas de cartas), 'ropes' (desenredar cuerdas) y 'paths' (unir caminos). El teléfono envía la solución
-- y aquí se comprueba. Cuanto antes, más estrellas. Los tableros se generaron con solución, de menos a más difícil
insert into private.mini_boards (game, level, board) values
  ('paths', 1, '{"w":6,"h":5,"pairs":[[0,12],[2,10],[22,18],[21,3]]}'),
  ('paths', 2, '{"w":6,"h":5,"pairs":[[24,21],[8,0],[2,10],[20,4]]}'),
  ('paths', 3, '{"w":6,"h":5,"pairs":[[6,4],[5,9],[14,27],[22,8]]}'),
  ('paths', 4, '{"w":6,"h":5,"pairs":[[15,1],[13,26],[0,24],[5,14]]}'),
  ('paths', 5, '{"w":7,"h":5,"pairs":[[29,25],[10,26],[6,0],[34,22]]}'),
  ('paths', 6, '{"w":7,"h":5,"pairs":[[33,21],[8,24],[13,34],[2,22]]}'),
  ('paths', 7, '{"w":7,"h":5,"pairs":[[28,16],[23,8],[4,30],[3,21]]}'),
  ('paths', 8, '{"w":7,"h":5,"pairs":[[16,12],[25,6],[27,31],[21,11]]}'),
  ('paths', 9, '{"w":7,"h":5,"pairs":[[7,30],[9,0],[4,31],[22,2]]}'),
  ('paths', 10, '{"w":7,"h":5,"pairs":[[29,27],[19,7],[17,28],[14,26]]}'),
  ('paths', 11, '{"w":8,"h":6,"pairs":[[14,35],[4,8],[7,30],[33,12],[11,34]]}'),
  ('paths', 12, '{"w":8,"h":6,"pairs":[[23,46],[6,8],[32,30],[36,7],[25,40]]}'),
  ('paths', 13, '{"w":8,"h":6,"pairs":[[20,7],[17,34],[19,21],[44,0],[1,38]]}'),
  ('paths', 14, '{"w":8,"h":6,"pairs":[[29,23],[19,15],[16,14],[36,24],[0,4]]}'),
  ('paths', 15, '{"w":8,"h":6,"pairs":[[23,36],[27,39],[22,17],[42,29],[3,15]]}'),
  ('paths', 16, '{"w":8,"h":6,"pairs":[[7,38],[14,28],[34,12],[6,0],[29,17],[31,32]]}'),
  ('paths', 17, '{"w":8,"h":6,"pairs":[[26,44],[38,13],[25,46],[12,43],[14,0],[7,47]]}'),
  ('paths', 18, '{"w":8,"h":6,"pairs":[[7,25],[46,31],[14,11],[9,41],[8,13],[42,37]]}'),
  ('paths', 19, '{"w":8,"h":6,"pairs":[[18,40],[14,16],[0,12],[44,41],[13,38],[39,26]]}'),
  ('paths', 20, '{"w":8,"h":6,"pairs":[[35,22],[34,5],[6,37],[18,29],[40,36],[45,39]]}'),
  ('paths', 21, '{"w":9,"h":6,"pairs":[[15,43],[3,0],[30,23],[8,4],[29,39],[44,41],[25,50]]}'),
  ('paths', 22, '{"w":9,"h":6,"pairs":[[12,33],[28,48],[43,16],[29,44],[46,9],[19,0],[31,5]]}'),
  ('paths', 23, '{"w":9,"h":6,"pairs":[[35,29],[5,16],[18,47],[3,9],[0,12],[7,32],[44,39]]}'),
  ('paths', 24, '{"w":9,"h":6,"pairs":[[24,5],[29,42],[13,18],[43,12],[33,6],[46,27],[53,7]]}'),
  ('paths', 25, '{"w":9,"h":6,"pairs":[[17,43],[33,48],[4,8],[10,38],[3,37],[23,26],[19,0]]}'),
  ('paths', 26, '{"w":10,"h":7,"pairs":[[55,8],[39,57],[59,67],[12,34],[50,27],[31,16],[13,18],[63,66]]}'),
  ('paths', 27, '{"w":10,"h":7,"pairs":[[32,66],[57,45],[69,15],[64,23],[28,24],[47,67],[14,62],[3,9]]}'),
  ('paths', 28, '{"w":10,"h":7,"pairs":[[30,0],[7,47],[2,28],[48,25],[6,23],[63,42],[53,41],[66,45]]}'),
  ('paths', 29, '{"w":10,"h":7,"pairs":[[5,36],[17,38],[0,2],[44,40],[15,19],[20,52],[59,43],[18,57]]}'),
  ('paths', 30, '{"w":10,"h":7,"pairs":[[12,27],[53,65],[51,63],[44,0],[14,39],[10,43],[61,42],[16,8]]}'),
  ('ropes', 1, '{"ropes":[[0,2],[1,4],[3,4],[1,3],[3,2],[1,0]],"at":[[848,406],[70,280],[367,76],[367,484],[848,154]]}'),
  ('ropes', 2, '{"ropes":[[3,4],[1,0],[2,4],[0,3],[3,1],[1,4],[3,2]],"at":[[848,154],[70,280],[367,76],[367,484],[848,406]]}'),
  ('ropes', 3, '{"ropes":[[1,0],[1,4],[0,4],[4,5],[5,1],[3,4],[2,1],[2,3],[2,0]],"at":[[128,172],[500,495],[872,172],[128,388],[872,388],[500,65]]}'),
  ('ropes', 4, '{"ropes":[[1,5],[2,3],[1,4],[0,3],[2,4],[3,5],[0,1],[2,0]],"at":[[128,172],[872,388],[872,172],[500,495],[128,388],[500,65]]}'),
  ('ropes', 5, '{"ropes":[[3,1],[1,0],[5,1],[0,6],[5,6],[4,2],[1,4],[4,5],[3,2],[3,6]],"at":[[596,490],[596,70],[887,187],[232,448],[70,280],[887,373],[232,112]]}'),
  ('ropes', 6, '{"ropes":[[6,2],[3,5],[4,1],[0,2],[1,0],[3,4],[5,6],[0,6],[1,5],[4,0],[4,2]],"at":[[70,280],[887,373],[232,448],[596,490],[596,70],[232,112],[887,187]]}'),
  ('ropes', 7, '{"ropes":[[3,4],[0,3],[2,6],[5,7],[5,2],[7,1],[7,0],[4,7],[0,6],[1,2],[5,0]],"at":[[665,479],[897,198],[335,479],[103,198],[897,362],[335,81],[665,81],[103,362]]}'),
  ('ropes', 8, '{"ropes":[[0,4],[0,3],[6,0],[1,6],[1,7],[5,7],[7,2],[0,2],[3,6],[6,5],[7,4],[1,2]],"at":[[103,198],[335,81],[665,479],[897,362],[897,198],[665,81],[335,479],[103,362]]}'),
  ('ropes', 9, '{"ropes":[[2,6],[4,2],[6,5],[3,2],[4,7],[1,3],[5,0],[6,4],[0,1],[5,2],[0,3],[7,2],[1,7]],"at":[[897,198],[335,81],[665,81],[335,479],[103,198],[103,362],[897,362],[665,479]]}'),
  ('ropes', 10, '{"ropes":[[0,4],[2,5],[1,4],[7,6],[7,0],[1,6],[8,6],[3,7],[2,3],[4,2],[8,0],[5,0],[4,8]],"at":[[904,354],[904,206],[715,94],[715,466],[171,418],[70,280],[425,492],[171,142],[425,68]]}'),
  ('ropes', 11, '{"ropes":[[8,7],[6,5],[3,2],[1,4],[2,1],[3,7],[5,7],[3,4],[8,2],[8,6],[7,0],[0,3],[0,2],[6,2]],"at":[[715,466],[70,280],[904,206],[171,142],[904,354],[425,492],[425,68],[715,94],[171,418]]}'),
  ('ropes', 12, '{"ropes":[[2,4],[2,5],[0,6],[1,0],[0,3],[0,5],[8,6],[2,6],[8,4],[7,1],[7,8],[1,6],[3,7],[6,7],[2,8]],"at":[[715,94],[70,280],[425,68],[171,418],[904,354],[425,492],[715,466],[904,206],[171,142]]}'),
  ('ropes', 13, '{"ropes":[[8,7],[6,0],[0,2],[6,2],[6,4],[0,4],[3,2],[3,1],[8,6],[1,7],[9,5],[5,1],[0,9],[9,3],[2,8]],"at":[[247,106],[753,106],[909,346],[91,346],[909,214],[91,214],[247,454],[500,495],[500,65],[753,454]]}'),
  ('ropes', 14, '{"ropes":[[5,8],[2,3],[0,9],[3,4],[4,8],[0,1],[1,7],[9,6],[3,7],[5,0],[3,0],[5,4],[9,1],[2,0],[6,5],[5,3]],"at":[[500,495],[247,106],[753,106],[91,214],[909,346],[500,65],[247,454],[753,454],[91,346],[909,214]]}'),
  ('ropes', 15, '{"ropes":[[4,5],[7,3],[3,0],[2,7],[6,1],[8,2],[9,4],[8,3],[9,7],[6,2],[3,2],[1,7],[3,4],[1,9],[0,5],[8,0],[8,5]],"at":[[909,346],[753,454],[909,214],[500,65],[500,495],[247,106],[91,214],[91,346],[247,454],[753,106]]}'),
  ('ropes', 16, '{"ropes":[[9,10],[7,0],[8,2],[0,10],[1,10],[0,3],[7,6],[9,1],[6,3],[1,4],[5,1],[5,4],[2,9],[3,2],[6,2],[4,8],[8,9]],"at":[[70,280],[321,84],[561,493],[782,118],[321,476],[782,442],[138,164],[913,219],[561,67],[138,396],[913,341]]}'),
  ('ropes', 17, '{"ropes":[[3,5],[9,1],[6,4],[8,10],[8,0],[6,3],[10,3],[6,5],[7,1],[10,0],[4,7],[3,7],[0,7],[2,9],[0,2],[5,10],[5,8],[1,0]],"at":[[138,396],[138,164],[561,67],[321,84],[70,280],[321,476],[913,219],[782,442],[782,118],[561,493],[913,341]]}'),
  ('ropes', 18, '{"ropes":[[2,3],[1,6],[1,3],[7,4],[1,2],[7,6],[6,5],[6,9],[9,1],[8,0],[7,0],[8,4],[0,6],[4,0],[10,5],[7,9],[2,10],[5,8],[10,3]],"at":[[321,476],[138,396],[782,442],[561,67],[913,219],[561,493],[782,118],[138,164],[321,84],[913,341],[70,280]]}'),
  ('ropes', 19, '{"ropes":[[8,9],[6,11],[10,0],[3,8],[0,4],[9,10],[2,6],[1,8],[4,3],[11,4],[0,9],[2,5],[2,7],[9,1],[7,10],[11,0],[6,5],[10,1],[11,5]],"at":[[915,336],[915,224],[611,72],[804,128],[85,336],[196,432],[804,432],[389,488],[85,224],[611,488],[196,128],[389,72]]}'),
  ('ropes', 20, '{"ropes":[[9,1],[5,6],[4,10],[3,9],[0,7],[0,8],[6,8],[7,4],[5,4],[3,2],[8,2],[5,8],[11,3],[2,11],[11,8],[10,7],[1,7],[0,5],[10,6],[11,0]],"at":[[389,72],[196,128],[804,128],[85,336],[915,224],[196,432],[611,72],[611,488],[389,488],[804,432],[85,224],[915,336]]}'),
  ('ropes', 21, '{"ropes":[[2,8],[4,9],[10,6],[0,1],[1,3],[5,2],[4,1],[8,6],[6,2],[10,7],[8,11],[0,4],[11,2],[0,9],[1,7],[10,0],[3,7],[5,6],[5,0],[0,2],[9,8]],"at":[[85,224],[915,336],[915,224],[85,336],[389,488],[611,488],[196,128],[611,72],[196,432],[804,128],[804,432],[389,72]]}'),
  ('ropes', 22, '{"ropes":[[11,4],[1,9],[7,2],[8,2],[12,11],[2,4],[4,8],[3,5],[9,0],[3,4],[0,10],[8,12],[7,12],[6,0],[10,2],[2,1],[10,6],[12,4],[1,3],[11,5],[8,7]],"at":[[448,67],[918,229],[119,180],[256,103],[652,481],[119,380],[256,457],[822,137],[918,331],[448,493],[822,423],[652,79],[70,280]]}'),
  ('ropes', 23, '{"ropes":[[0,2],[3,1],[10,4],[3,6],[8,1],[6,8],[9,0],[1,12],[7,10],[7,8],[5,9],[2,8],[12,11],[6,7],[4,7],[1,6],[12,10],[7,2],[11,5],[11,1],[3,10],[5,2]],"at":[[448,67],[256,103],[652,481],[918,331],[822,137],[652,79],[448,493],[119,180],[918,229],[119,380],[70,280],[256,457],[822,423]]}'),
  ('ropes', 24, '{"ropes":[[2,4],[0,12],[6,7],[3,9],[9,5],[5,10],[5,8],[6,8],[7,8],[12,11],[4,11],[10,3],[2,6],[0,11],[5,2],[2,9],[7,12],[3,0],[7,1],[6,11],[12,1],[6,1],[3,5]],"at":[[256,457],[822,423],[822,137],[652,79],[119,180],[70,280],[256,103],[119,380],[918,229],[448,493],[652,481],[918,331],[448,67]]}'),
  ('ropes', 25, '{"ropes":[[1,8],[5,12],[0,7],[12,6],[13,9],[12,3],[13,12],[11,8],[6,10],[7,8],[7,13],[9,0],[5,9],[9,7],[1,0],[3,10],[1,11],[4,12],[4,3],[8,10],[5,4],[8,2],[2,10]],"at":[[687,86],[164,414],[919,232],[81,232],[836,146],[81,328],[500,65],[313,474],[313,86],[919,328],[500,495],[836,414],[687,474],[164,146]]}'),
  ('ropes', 26, '{"ropes":[[0,4],[0,5],[7,5],[11,3],[8,1],[10,0],[4,2],[13,5],[9,10],[7,8],[1,13],[6,12],[1,5],[0,12],[6,3],[11,2],[7,3],[4,9],[2,13],[1,2],[5,12],[4,10],[8,11],[7,12]],"at":[[500,495],[836,146],[919,328],[836,414],[81,232],[81,328],[164,146],[500,65],[687,474],[313,474],[687,86],[313,86],[919,232],[164,414]]}'),
  ('ropes', 27, '{"ropes":[[5,12],[4,13],[4,5],[12,11],[7,2],[8,3],[6,9],[12,10],[13,5],[8,4],[9,8],[4,7],[0,10],[2,1],[6,11],[10,8],[0,12],[2,13],[7,9],[5,1],[1,12],[13,7],[6,2],[4,10],[5,0],[3,10]],"at":[[81,328],[164,414],[687,86],[313,474],[500,65],[919,328],[500,495],[836,414],[919,232],[81,232],[687,474],[836,146],[313,86],[164,146]]}'),
  ('ropes', 28, '{"ropes":[[4,5],[0,12],[1,4],[7,0],[8,2],[7,11],[9,1],[10,1],[11,2],[12,9],[8,13],[6,10],[3,13],[14,3],[13,5],[12,11],[9,4],[6,13],[14,4],[8,11],[12,7],[7,2],[6,1],[10,4],[14,0]],"at":[[848,154],[367,76],[107,367],[367,484],[212,440],[921,325],[70,280],[545,494],[715,466],[921,235],[848,406],[545,66],[107,193],[715,94],[212,120]]}'),
  ('ropes', 29, '{"ropes":[[5,1],[6,2],[4,12],[1,6],[7,13],[14,3],[8,3],[12,5],[3,0],[4,5],[7,0],[9,10],[8,11],[3,7],[14,2],[11,2],[14,8],[11,6],[7,4],[11,1],[0,8],[9,4],[1,0],[10,4],[0,11],[5,13],[9,12]],"at":[[921,325],[212,440],[367,76],[107,367],[107,193],[545,66],[70,280],[848,154],[212,120],[715,94],[545,494],[848,406],[715,466],[367,484],[921,235]]}'),
  ('ropes', 30, '{"ropes":[[10,3],[13,7],[9,13],[11,5],[14,2],[5,1],[7,12],[4,9],[2,4],[12,6],[0,2],[10,14],[14,0],[7,11],[1,11],[6,7],[8,3],[8,4],[6,0],[12,10],[9,0],[5,7],[8,2],[10,0],[14,3],[12,11],[2,9],[5,13]],"at":[[545,66],[212,120],[70,280],[107,193],[848,154],[921,235],[107,367],[367,76],[715,466],[921,325],[545,494],[367,484],[715,94],[212,440],[848,406]]}')
on conflict (game, level) do update set board = excluded.board;

create or replace function private.mini_levels()
returns integer language sql immutable set search_path = '' as $$ select 30; $$;

-- Parejas de cartas de cada nivel: de 4 a 15
create or replace function private.mini_pairs(p_level integer)
returns integer language sql immutable set search_path = '' as $$
  select (array[4, 5, 6, 6, 7, 8, 8, 8, 9, 9, 10, 10, 10, 10, 12, 12, 12, 12, 12, 12, 14, 14, 14, 14, 14, 15, 15, 15, 15, 15])[p_level];
$$;

-- Segundos para tres estrellas, para dos y hasta que se apaga la vela
create or replace function private.mini_times(p_game text, p_level integer)
returns integer[] language sql stable set search_path = '' as $$
  select array[a, round(a * 1.7), greatest(60, round(a * 2.8))]::integer[] from (select case p_game
    when 'memory' then round(private.mini_pairs(p_level) * (5 - p_level * 0.035))
    when 'ropes' then (select round(9 + 5.5 * k + 0.4 * k * k) from (select jsonb_array_length(board -> 'at') - 4 as k from private.mini_boards where game = 'ropes' and level = p_level) x)
    else 14 + 2 * p_level end as a) t;
$$;

create or replace function private.mini_open(p_user uuid, p_game text)
returns integer language sql stable set search_path = '' as $$
  select least(private.mini_levels(), case when exists (select 1 from private.wallets where user_id = p_user and creator) then 1000
    else coalesce((select max(level) from private.minis where user_id = p_user and game = p_game), 0) + 1 end);
$$;

create or replace function public.get_minis()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  return jsonb_build_object('levels', private.mini_levels(), 'games', (select jsonb_object_agg(g, jsonb_build_object('open', private.mini_open(v_uid, g),
      'stars', coalesce((select jsonb_object_agg(level, stars) from private.minis where user_id = v_uid and game = g), '{}'::jsonb),
      'best', coalesce((select jsonb_object_agg(level, ms) from private.minis where user_id = v_uid and game = g), '{}'::jsonb)))
    from unnest(array['memory', 'ropes', 'paths']) g));
end $$;

create or replace function public.start_mini(p_game text, p_level integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_id    uuid;
  v_deck  smallint[];
  v_board jsonb;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if p_game is null or p_game not in ('memory', 'ropes', 'paths') or p_level is null or p_level not between 1 and private.mini_levels() then raise exception 'bad_level'; end if;
  perform private.open_wallet(v_uid);
  if p_level > private.mini_open(v_uid, p_game) then raise exception 'level_locked'; end if;
  delete from private.mini_runs where user_id = v_uid and (finished_at is null or finished_at < now() - interval '1 day');
  if p_game = 'memory' then -- las cartas van numeradas de dos en dos: 0 y 1 son pareja
    select array_agg(c / 2 order by random()) into v_deck from generate_series(0, private.mini_pairs(p_level) * 2 - 1) c;
    v_board := jsonb_build_object('deck', v_deck);
  else
    select board into v_board from private.mini_boards where game = p_game and level = p_level;
  end if;
  insert into private.mini_runs (user_id, game, level, deck) values (v_uid, p_game, p_level, v_deck) returning id into v_id;
  return jsonb_build_object('id', v_id, 'board', v_board, 'times', private.mini_times(p_game, p_level), 'starts_in', private.ready_ms());
end $$;

-- ¿Resuelve el tablero? p_proof: 'memory' {flips: cartas que se volvieron}; 'ropes' {at: [x, y] de cada anillo}; 'paths' {paths: casillas de cada camino}
create or replace function private.mini_solved(p_run private.mini_runs, p_proof jsonb)
returns boolean language plpgsql stable set search_path = '' as $$
declare
  v_board jsonb;
  v_flips integer[];
  v_done  boolean[];
  v_at    point[];
  v_cells integer[];
  v_all   integer[] := '{}';
  v_wide  integer;
  v_n     integer;
begin
  if p_run.game = 'memory' then
    v_flips := array(select x::integer + 1 from jsonb_array_elements_text(p_proof -> 'flips') with ordinality e (x, i) order by i);
    v_n := cardinality(p_run.deck);
    if cardinality(v_flips) < v_n or cardinality(v_flips) > 2000 then return false; end if;
    v_done := array_fill(false, array[v_n]);
    for i in 1 .. cardinality(v_flips) - 1 by 2 loop
      if v_flips[i] = v_flips[i + 1] or v_done[v_flips[i]] is distinct from false or v_done[v_flips[i + 1]] is distinct from false then return false; end if;
      if p_run.deck[v_flips[i]] = p_run.deck[v_flips[i + 1]] then v_done[v_flips[i]] := true; v_done[v_flips[i + 1]] := true; end if;
    end loop;
    return true = all (v_done);
  end if;
  select board into v_board from private.mini_boards where game = p_run.game and level = p_run.level;
  if p_run.game = 'ropes' then -- ninguna cuerda toca a otra; las que salen del mismo anillo, solo en él
    v_at := array(select point((x ->> 0)::float8, (x ->> 1)::float8) from jsonb_array_elements(p_proof -> 'at') with ordinality e (x, i) order by i);
    if cardinality(v_at) <> jsonb_array_length(v_board -> 'at') or exists (select 1 from unnest(v_at) p where (p <@ box '(0,0),(1000,560)') is not true) then return false; end if;
    return not exists (
      with rope as (select i, (x ->> 0)::integer + 1 as a, (x ->> 1)::integer + 1 as b from jsonb_array_elements(v_board -> 'ropes') with ordinality e (x, i))
      select 1 from rope r join rope s on s.i > r.i
      cross join lateral (select case when r.a in (s.a, s.b) then r.b else r.a end as far, case when s.a in (r.a, r.b) then s.b else s.a end as tip) f
      where case when r.a in (s.a, s.b) or r.b in (s.a, s.b) then least(v_at[f.far] <-> lseg(v_at[s.a], v_at[s.b]), v_at[f.tip] <-> lseg(v_at[r.a], v_at[r.b]))
        else lseg(v_at[r.a], v_at[r.b]) <-> lseg(v_at[s.a], v_at[s.b]) end < 12);
  end if;
  v_wide := (v_board ->> 'w')::integer; -- 'paths': de una punta a la otra, casilla a casilla, y sin pisarse
  v_n := jsonb_array_length(v_board -> 'pairs');
  if jsonb_array_length(p_proof -> 'paths') <> v_n then return false; end if;
  for i in 0 .. v_n - 1 loop
    v_cells := array(select x::integer from jsonb_array_elements_text(p_proof -> 'paths' -> i) with ordinality e (x, k) order by k);
    if cardinality(v_cells) < 2 or v_cells[1] <> (v_board -> 'pairs' -> i ->> 0)::integer or v_cells[cardinality(v_cells)] <> (v_board -> 'pairs' -> i ->> 1)::integer then return false; end if;
    if exists (select 1 from generate_series(2, cardinality(v_cells)) k where v_cells[k] is null
      or abs(v_cells[k] % v_wide - v_cells[k - 1] % v_wide) + abs(v_cells[k] / v_wide - v_cells[k - 1] / v_wide) <> 1) then return false; end if;
    v_all := v_all || v_cells;
  end loop;
  return 0 <= all (v_all) and (v_wide * (v_board ->> 'h')::integer) > all (v_all) and cardinality(v_all) = (select count(distinct c) from unnest(v_all) c);
exception when invalid_text_representation or numeric_value_out_of_range or null_value_not_allowed or invalid_parameter_value then return false; -- lo recibido no se entiende
end $$;

-- p_ms: lo que tardó según el teléfono; se admiten 6 segundos de diferencia con el reloj del servidor. Premia solo lo que mejora la marca: 6 de plata
-- y 50 puntos por estrella, oro la primera vez que se superan los niveles 10, 20 y 30, y un cofre con las 90 estrellas del juego
create or replace function public.finish_mini(p_id uuid, p_ms integer, p_proof jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_run    private.mini_runs;
  v_old    private.minis;
  v_times  integer[];
  v_real   integer;
  v_ms     integer;
  v_stars  integer;
  v_more   integer;
  v_coins  integer := 0;
  v_gems   integer := 0;
begin
  select * into v_run from private.mini_runs where id = p_id and user_id = auth.uid() for update;
  if not found then raise exception 'game_not_found'; end if;
  if v_run.finished_at is not null then return v_run.result; end if;
  v_real := extract(epoch from clock_timestamp() - v_run.started_at) * 1000 - private.ready_ms();
  if v_real < 500 or p_ms is null or p_proof is null or not private.mini_solved(v_run, p_proof) then raise exception 'not_solved'; end if;
  v_times := private.mini_times(v_run.game, v_run.level);
  v_ms := greatest(p_ms, v_real - 6000, 500);
  if v_ms > v_times[3] * 1000 + 1000 then raise exception 'too_late'; end if;
  v_stars := case when v_ms <= v_times[1] * 1000 then 3 when v_ms <= v_times[2] * 1000 then 2 else 1 end;
  perform private.open_wallet(v_run.user_id);
  perform 1 from private.wallets where user_id = v_run.user_id for update; -- dos partidas a la vez cobran por turno
  select * into v_old from private.minis where user_id = v_run.user_id and game = v_run.game and level = v_run.level;
  v_more := greatest(0, v_stars - coalesce(v_old.stars, 0));
  insert into private.minis (user_id, game, level, stars, ms) values (v_run.user_id, v_run.game, v_run.level, v_stars, v_ms)
  on conflict (user_id, game, level) do update set stars = greatest(minis.stars, excluded.stars), ms = least(minis.ms, excluded.ms);
  if v_old.level is null and v_run.level % 10 = 0 then v_coins := 3 * v_run.level; end if;
  if v_more > 0 and (select sum(stars) from private.minis where user_id = v_run.user_id and game = v_run.game) = 3 * private.mini_levels() then
    v_coins := v_coins + 300 + private.lucky(v_run.user_id, 300);
    v_gems := 2;
  end if;
  perform private.add_silver(v_run.user_id, 6 * v_more);
  update private.wallets set coins = coins + v_coins, diamonds = diamonds + v_gems where user_id = v_run.user_id;
  if v_more > 0 then
    insert into private.games (user_id, category, ranked, score, finished_at) values (v_run.user_id, 'minis', true, 50 * v_more, clock_timestamp());
  end if;
  perform private.track(v_run.user_id, '{"minis": 1}');
  update private.mini_runs set finished_at = now(), result = jsonb_build_object('stars', v_stars, 'best', greatest(v_stars, coalesce(v_old.stars, 0)), 'first', v_old.level is null,
    'ms', v_ms, 'record', v_ms < v_old.ms, 'silver', 6 * v_more, 'coins', v_coins, 'diamonds', v_gems, 'points', 50 * v_more, 'chest', v_gems > 0) where id = p_id
  returning result into v_run.result;
  return v_run.result;
end $$;

-- ---------- Mina de plata ----------
-- Se paga por bajar. Son 20 niveles de 5 preguntas, cada vez más difíciles, y con 3 aciertos se pasa; en el último hacen falta los 5.
-- Entre nivel y nivel, el jugador sube con el pozo o arriesga por el siguiente: si no lo pasa, lo pierde todo
create or replace function private.mine_price()
returns integer language sql immutable set search_path = '' as $$ select 10; $$;
-- Lo que suma al pozo cada nivel
create or replace function private.mine_prizes()
returns integer[] language sql immutable set search_path = '' as $$
  select '{10,15,20,30,40,50,65,80,100,130,160,200,250,310,390,490,630,810,1110,3110}'::integer[];
$$;
-- El pozo después de cada nivel: la suma de los premios hasta ahí
create or replace function private.mine_pots()
returns integer[] language sql immutable set search_path = '' as $$
  select array_agg(pot order by n) from (select n, (sum(prize) over (order by n))::integer as pot from unnest(private.mine_prizes()) with ordinality as t(prize, n)) as x;
$$;
-- Dificultad de las cinco preguntas: 1 fácil, 2 media, 3 difícil y 4, las del dragón anciano
create or replace function private.mine_mix(p_level integer)
returns integer[] language sql immutable set search_path = '' as $$
  select (array['{1,1,1,1,1}', '{1,1,1,1,1}', '{1,1,1,1,2}', '{1,1,1,2,2}', '{1,1,2,2,2}', '{1,2,2,2,2}', '{2,2,2,2,2}', '{2,2,2,2,2}', '{2,2,2,2,3}', '{2,2,2,3,3}',
    '{2,2,3,3,3}', '{2,3,3,3,3}', '{3,3,3,3,3}', '{3,3,3,3,3}', '{3,3,3,3,4}', '{3,3,3,4,4}', '{3,3,4,4,4}', '{3,4,4,4,4}', '{4,4,4,4,4}', '{4,4,4,4,4}'])[p_level]::integer[];
$$;

-- De cultura general y de las regiones del mundo; las de series de cromos (Pokémon y demás) no. Primero, las que nunca vio
create or replace function private.mine_questions(p_user uuid, p_level integer)
returns integer[] language sql volatile set search_path = '' as $$
  with want as (
    select l, i, row_number() over (partition by l order by i) as k from unnest(private.mine_mix(p_level)) with ordinality as t(l, i)
  ), pool as (
    select q.id, q.l, row_number() over (partition by q.l order by t.lang is null, s.at nulls first, random()) as k
    from (select id, case category when 'elder' then 4 else level end as l from private.questions
      where active and category in ('general', 'history', 'geography', 'science', 'football', 'movies', 'music', 'sports', 'myths', 'games',
        'religion', 'emojis', 'america', 'europe', 'asia', 'africa', 'elder')) q
    left join private.seen_questions(p_user) s on s.question_id = q.id
    left join private.translations t on t.question_id = q.id and t.lang = private.lang()
    where q.l = any (private.mine_mix(p_level))
  )
  select array_agg(pool.id order by want.i) from want join pool using (l, k);
$$;

-- Fin de una bajada. Cada acierto da 100 puntos, salga como salga
create or replace function private.close_mine(p_mine private.mines, p_out boolean)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_silver integer := case when p_out then coalesce((private.mine_pots())[p_mine.level], 0) else 0 end;
  v_extra  integer := case when exists (select 1 from private.wallets where user_id = p_mine.user_id and scroll = 'scroll_silver') then v_silver / 10 else 0 end; -- Pergamino de la Plata
begin
  v_silver := v_silver + v_extra;
  update private.mines set state = case when p_out then 'out' else 'lost' end, silver = v_silver, level = p_mine.level, hits = p_mine.hits, siege = null, finished_at = clock_timestamp()
  where id = p_mine.id;
  perform private.open_wallet(p_mine.user_id);
  perform private.add_silver(p_mine.user_id, v_silver);
  if p_mine.hits > 0 then
    insert into private.games (user_id, category, ranked, score, finished_at) values (p_mine.user_id, 'mine', true, 100 * p_mine.hits, clock_timestamp());
  end if;
  return jsonb_build_object('level', p_mine.level, 'silver', v_silver, 'extra', v_extra, 'points', 100 * p_mine.hits);
end $$;

-- Resultado de un nivel. Al pasar el último, cobra sin preguntar
create or replace function private.end_mine(p_siege private.sieges)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_mine private.mines;
  v_won  boolean := p_siege.hits >= p_siege.need;
  v_best integer;
begin
  select * into v_mine from private.mines where siege = p_siege.id and state = 'open' for update;
  if not found then return null; end if;
  select coalesce(max(level), 0) into v_best from private.mines where user_id = v_mine.user_id;
  v_mine.hits := v_mine.hits + p_siege.hits;
  if not v_won then
    return private.close_mine(v_mine, false) || jsonb_build_object('won', false, 'lost', coalesce((private.mine_pots())[v_mine.level], 0));
  end if;
  v_mine.level := p_siege.at;
  perform private.track(v_mine.user_id, '{"mine": 1}');
  if v_mine.level = cardinality(private.mine_pots()) then
    return private.close_mine(v_mine, true) || jsonb_build_object('won', true, 'done', true, 'record', v_mine.level > v_best);
  end if;
  update private.mines set level = v_mine.level, hits = v_mine.hits, siege = null where id = v_mine.id;
  return jsonb_build_object('won', true, 'level', v_mine.level, 'pot', (private.mine_pots())[v_mine.level], 'record', v_mine.level > v_best);
end $$;

create or replace function public.get_mine()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  return jsonb_build_object('price', private.mine_price(), 'pots', private.mine_pots(),
    'best', (select coalesce(max(level), 0) from private.mines where user_id = v_uid),
    'run', (select jsonb_build_object('level', m.level, 'halfway', s.id is not null, 'hits', s.hits, 'n', s.n)
      from private.mines m left join private.sieges s on s.id = m.siege where m.user_id = v_uid and m.state = 'open'));
end $$;

-- Baja al siguiente nivel. Con p_enter, paga una bajada nueva si no hay ninguna. Si dejó un nivel a medias, la pregunta que tenía delante cuenta como fallo
create or replace function public.dig_mine(p_enter boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_mine  private.mines;
  v_siege private.sieges;
  v_next  jsonb;
  v_wait  integer := private.ready_ms();
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  perform private.open_wallet(v_uid);
  perform 1 from private.wallets where user_id = v_uid for update;
  select * into v_mine from private.mines where user_id = v_uid and state = 'open' for update;
  if not found then
    if not coalesce(p_enter, false) then raise exception 'no_mine'; end if;
    perform private.pay(v_uid, 'silver', private.mine_price());
    insert into private.mines (user_id) values (v_uid) returning * into v_mine;
    delete from private.sieges where user_id = v_uid and kind = 'mine' and created_at < now() - interval '60 days';
  end if;
  if v_mine.siege is null then
    insert into private.sieges (kind, user_id, at, need, limit_ms, asked)
    values ('mine', v_uid, v_mine.level + 1, case when v_mine.level + 1 = cardinality(private.mine_pots()) then 5 else 3 end, 10000, private.mine_questions(v_uid, v_mine.level + 1))
    returning * into v_siege;
    update private.mines set siege = v_siege.id where id = v_mine.id;
    v_next := private.next_siege_question(v_siege.id, v_wait);
  else
    select * into v_siege from private.sieges where id = v_mine.siege for update;
    if v_siege.served_at > clock_timestamp() - interval '4 seconds' then -- acaba de recibirla: es un reintento de red
      v_wait := greatest(0, extract(epoch from v_siege.served_at - clock_timestamp()) * 1000);
      v_next := private.question_json(private.siege_round(v_siege)) || jsonb_build_object('limit', private.siege_limit(v_siege));
    elsif v_siege.hits + cardinality(v_siege.asked) - v_siege.n < v_siege.need then
      v_siege := private.close_siege(v_siege.id);
      return jsonb_build_object('end', v_siege.place, 'at', v_siege.at, 'score', v_siege.hits);
    else
      v_next := private.next_siege_question(v_siege.id, v_wait);
    end if;
  end if;
  return jsonb_build_object('id', v_siege.id, 'at', v_siege.at, 'need', v_siege.need, 'total', cardinality(v_siege.asked), 'score', v_siege.hits, 'question', v_next, 'starts_in', v_wait,
    'silver', (select silver from private.wallets where user_id = v_uid));
end $$;

-- Sube con el pozo
create or replace function public.leave_mine()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_mine private.mines;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  select * into v_mine from private.mines where user_id = v_uid order by created_at desc limit 1 for update;
  if v_mine.state = 'out' and v_mine.finished_at > now() - interval '1 minute' then -- reintento de red
    return jsonb_build_object('level', v_mine.level, 'silver', v_mine.silver, 'extra', greatest(0, v_mine.silver - (private.mine_pots())[v_mine.level]), 'points', 100 * v_mine.hits);
  end if;
  if v_mine.state is distinct from 'open' or v_mine.siege is not null or v_mine.level = 0 then raise exception 'no_mine'; end if;
  return private.close_mine(v_mine, true);
end $$;

-- ---------- Duelos con los guardianes que se ganan con misiones ----------
-- El primer triunfo lo une al jugador; los demás dan plata, una vez al día
create or replace function private.end_quest(p_siege private.sieges)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_won    boolean := p_siege.hits >= p_siege.need;
  v_first  boolean := false;
  v_silver integer := 0;
begin
  if v_won then
    perform private.open_wallet(p_siege.user_id);
    update private.wallets set owned = owned || p_siege.guardian where user_id = p_siege.user_id and not (p_siege.guardian = any (owned));
    v_first := found;
    if v_first then
      perform private.post_guardian(p_siege.user_id, p_siege.guardian);
    else
      insert into private.quests as q (user_id, guardian, again_on) values (p_siege.user_id, p_siege.guardian, private.mission_day())
      on conflict (user_id, guardian) do update set again_on = excluded.again_on where q.again_on is distinct from excluded.again_on;
      if found then
        select 6 * prize into v_silver from private.guardian_rules(p_siege.guardian);
        perform private.add_silver(p_siege.user_id, v_silver);
      end if;
      perform private.count_quests(p_siege.user_id, jsonb_build_object('beat_' || p_siege.guardian, 1));
    end if;
  end if;
  return jsonb_build_object('won', v_won, 'first', v_first, 'silver', v_silver);
end $$;

create or replace function public.start_quest(p_guardian text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_id   uuid;
  v_rule record;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  perform private.open_wallet(v_uid);
  perform 1 from private.wallets where user_id = v_uid for update;
  for v_id in select id from private.sieges where user_id = v_uid and kind = 'quest' and finished_at is null loop
    perform private.close_siege(v_id);
  end loop;
  delete from private.sieges where user_id = v_uid and kind = 'quest' and created_at < now() - interval '60 days';
  if not exists (select 1 from jsonb_array_elements(private.quest_board(v_uid)) q
    where q ->> 'id' = p_guardian and ((q ->> 'own')::boolean or (q ->> 'ready')::boolean)) then raise exception 'quest_locked'; end if;
  select * into v_rule from private.guardian_rules(p_guardian);
  return private.start_siege(v_uid, 'quest', null, 0, p_guardian, v_rule.need, v_rule.levels, v_rule.limit_ms);
end $$;

-- ---------- La Biblioteca perdida ----------
-- 12 láminas en 3 tomos. Cada una está rota en 9 trozos, y cada trozo se repara acertando una palabra de «Pergamino Roto»: corta (1), mediana (2)
-- o larga (3), del tema que toque. Hasta 3 jugadores pueden reparar la misma, a la vez o en distintos momentos (biblioteca.js)
create or replace function private.piece_sizes()
returns integer[] language sql immutable set search_path = '' as $$ select '{3,1,2,2,3,1,1,2,3}'::integer[]; $$;

-- Corta, mediana o larga: en japonés, coreano y chino, las palabras tienen menos caracteres
create or replace function private.word_size(p_word text)
returns integer language sql immutable set search_path = '' as $$
  select case when p_word ~ '[ぁ-んァ-ヶ]' then case when n <= 3 then 1 when n = 4 then 2 else 3 end
    when p_word ~ '[一-龥가-힣]' then greatest(1, least(3, n - 1))
    when n <= 5 then 1 when n <= 7 then 2 else 3 end from (select length(p_word) as n) l;
$$;

-- p_not: el tema que no se repite
create or replace function private.piece_theme(p_not text default null)
returns text language sql volatile set search_path = '' as $$
  select x from unnest('{general,history,geography,science,myths,music,movies,sports,religion,emojis}'::text[]) x where x is distinct from p_not order by random() limit 1;
$$;

-- La palabra de un trozo, en el idioma del jugador: primero las que nunca vio y luego las que hace más tiempo que vio
create or replace function private.page_word(p_user uuid, p_size integer, p_theme text)
returns integer language sql volatile set search_path = '' as $$
  select q.id from private.questions q left join private.translations t on t.question_id = q.id and t.lang = private.lang()
  left join private.seen_questions(p_user) s on s.question_id = q.id
  where q.active and q.category = 'words' and q.theme = p_theme
  order by abs(private.word_size(coalesce(t.options[1], case when nullif(current_setting('request.headers', true), '')::json ->> 'x-lang' = 'en' then q.en_options[1] else q.es_options[1] end)) - p_size),
    s.at nulls first, random() limit 1;
$$;

-- Tomos abiertos: el siguiente se abre al completar el anterior
create or replace function private.open_tomes(p_user uuid)
returns integer language sql stable set search_path = '' as $$
  select case when exists (select 1 from private.wallets where user_id = p_user and creator) then 3
    else 1 + (n1 = 4)::integer + (n1 = 4 and n2 = 4)::integer end
  from (select count(*) filter (where plate <= 4) as n1, count(*) filter (where plate between 5 and 8) as n2 from private.plates where user_id = p_user) p;
$$;

create or replace function private.new_folio(p_user uuid, p_plate integer)
returns uuid language plpgsql volatile set search_path = '' as $$
declare v_id uuid;
begin
  delete from private.folios f where f.created_at < now() - interval '1 day' and not exists (select 1 from private.folio_players where folio = f.id); -- de cuentas borradas
  insert into private.folios (plate) values (p_plate) returning id into v_id;
  insert into private.folio_players (folio, user_id) values (v_id, p_user);
  insert into private.folio_pieces (folio, at, theme)
  select v_id, i, coalesce(t.x, private.piece_theme()) from generate_series(1, 9) i left join (
    select x, row_number() over (order by random()) as k from unnest('{general,history,geography,science,myths,music,movies,sports,religion,emojis}'::text[]) x) t on t.k = i;
  return v_id;
end $$;

-- La lámina sin acabar que tiene el jugador
create or replace function private.my_folio(p_user uuid, p_plate integer)
returns uuid language sql stable set search_path = '' as $$
  select f.id from private.folios f join private.folio_players p on p.folio = f.id
  where p.user_id = p_user and f.plate = p_plate and f.finished_at is null order by f.created_at desc limit 1;
$$;

-- Quién tiene un trozo en las manos: null si nadie. El plazo da de sobra para la cuenta atrás y los 25 segundos
create or replace function private.piece_holder(p_siege uuid)
returns uuid language sql stable set search_path = '' as $$
  select user_id from private.sieges where id = p_siege and finished_at is null and served_at > clock_timestamp() - interval '35 seconds';
$$;

create or replace function private.plate_chest(p_plate integer)
returns integer language sql immutable set search_path = '' as $$ select 30 + 5 * p_plate; $$;

create or replace function private.folio_json(p_folio uuid, p_user uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', f.id, 'code', f.code, 'plate', f.plate, 'finished', f.finished_at is not null, 'chest', private.plate_chest(f.plate::integer),
    'seal', (select seal from private.plates where user_id = p_user and plate = f.plate),
    'pieces', (select jsonb_agg(jsonb_build_object('size', (private.piece_sizes())[c.at], 'theme', c.theme, 'done', c.done_at is not null,
        'by', case when c.done_at is not null then (select seat from private.folio_players where folio = f.id and user_id = c.done_by) end,
        'held', (select seat from private.folio_players where folio = f.id and user_id = private.piece_holder(c.siege) and c.done_at is null and user_id <> p_user)) order by c.at)
      from private.folio_pieces c where c.folio = f.id),
    'players', (select jsonb_agg(jsonb_build_object('seat', p.seat, 'me', p.user_id = p_user, 'name', r.nickname, 'avatar', private.avatar(p.user_id), 'frame', private.frame(p.user_id),
        'contact', private.contact(p.user_id), 'pieces', (select count(*) from private.folio_pieces c where c.folio = f.id and c.done_by = p.user_id), 'misses', p.misses) order by p.seat)
      from private.folio_players p left join private.profiles r on r.user_id = p.user_id where p.folio = f.id),
    'prize', (select prize from private.folio_players where folio = f.id and user_id = p_user))
  from private.folios f where f.id = p_folio;
$$;

create or replace function private.own_folio(p_id uuid)
returns private.folios language plpgsql volatile set search_path = '' as $$
declare v_folio private.folios;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select * into v_folio from private.folios where id = p_id and exists (select 1 from private.folio_players where folio = p_id and user_id = auth.uid()) for update;
  if not found then raise exception 'page_gone'; end if;
  return v_folio;
end $$;

-- Una lámina recién reparada entra en el álbum. Sello: oro sin fallos, plata con uno o dos y, si no, rojo. El cofre, solo la primera vez
create or replace function private.award_plate(p_user uuid, p_plate integer, p_misses integer)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_seal  integer := case when p_misses = 0 then 3 when p_misses <= 2 then 2 else 1 end;
  v_old   integer := (select seal from private.plates where user_id = p_user and plate = p_plate);
  v_chest integer := 0;
  v_bonus integer := case when v_seal = 3 and coalesce(v_old, 0) < 3 then 30 else 0 end;
  v_tome  boolean := false;
  v_all   boolean := false;
  v_gems  integer;
begin
  insert into private.plates (user_id, plate, seal) values (p_user, p_plate, v_seal)
  on conflict (user_id, plate) do update set seal = greatest(plates.seal, excluded.seal);
  perform private.open_wallet(p_user);
  if v_old is null then
    v_chest := private.plate_chest(p_plate) + private.lucky(p_user, private.plate_chest(p_plate));
    select count(*) filter (where (plate - 1) / 4 = (p_plate - 1) / 4) = 4, count(*) = 12 into v_tome, v_all from private.plates where user_id = p_user;
  end if;
  v_gems := 2 * v_tome::integer + 4 * v_all::integer;
  update private.wallets set coins = coins + v_chest + v_bonus, diamonds = diamonds + v_gems,
    owned = case when v_all and not ('title_books' = any (owned)) then owned || 'title_books'::text else owned end
  where user_id = p_user;
  perform private.track(p_user, '{"plates": 1}');
  return jsonb_build_object('first', v_old is null, 'seal', v_seal, 'best', greatest(v_seal, coalesce(v_old, 0)), 'chest', v_chest, 'bonus', v_bonus,
    'coins', v_chest + v_bonus, 'diamonds', v_gems, 'tome', v_tome, 'all', v_all);
end $$;

-- Pone un trozo en su sitio. Con el último, la lámina es de todos los que repararon al menos 2
create or replace function private.set_piece(p_folio uuid, p_at integer, p_user uuid, p_game uuid)
returns void language plpgsql volatile set search_path = '' as $$
declare
  v_plate integer;
  v_one   record;
begin
  update private.folio_pieces set done_by = p_user, done_at = clock_timestamp(), game = p_game where folio = p_folio and at = p_at and done_at is null;
  if not found or exists (select 1 from private.folio_pieces where folio = p_folio and done_at is null) then return; end if;
  update private.folios set finished_at = clock_timestamp(), finished_by = p_user where id = p_folio returning plate into v_plate;
  for v_one in select p.user_id, p.misses from private.folio_players p where p.folio = p_folio
    and (select count(*) from private.folio_pieces c where c.folio = p_folio and c.done_by = p.user_id) >= 2 order by p.user_id
  loop
    update private.folio_players set prize = private.award_plate(v_one.user_id, v_plate, v_one.misses), seen = v_one.user_id = p_user where folio = p_folio and user_id = v_one.user_id;
  end loop;
end $$;

-- Resultado de la palabra de un trozo: la plata y los puntos, como en «Pergamino Roto». Si falla, el trozo cambia de tema
create or replace function private.end_page(p_siege private.sieges)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_piece  private.folio_pieces;
  v_round  private.rounds := private.siege_round(p_siege);
  v_word   text;
  v_ms     numeric := greatest(0, private.word_ms(v_round) - 1000);
  v_letters integer;
  v_whole  boolean;
  v_silver integer;
  v_points integer;
begin
  select * into v_piece from private.folio_pieces where siege = p_siege.id;
  if not found then return null; end if;
  if p_siege.hits = 0 then
    update private.folio_pieces set siege = null, theme = private.piece_theme(theme) where folio = v_piece.folio and at = v_piece.at and done_at is null;
    update private.folio_players set misses = misses + 1 where folio = v_piece.folio and user_id = p_siege.user_id;
    return jsonb_build_object('won', false, 'at', v_piece.at, 'folio', private.folio_json(v_piece.folio, p_siege.user_id));
  end if;
  select coalesce(t.options[1], case when nullif(current_setting('request.headers', true), '')::json ->> 'x-lang' = 'en' then q.en_options[1] else q.es_options[1] end) into v_word
  from private.questions q left join private.translations t on t.question_id = q.id and t.lang = private.lang() where q.id = v_round.question_id;
  v_letters := cardinality(private.blanks(v_word, v_round, v_ms));
  v_whole := v_letters = length(v_word);
  v_silver := v_letters * (1 + v_whole::integer) * private.tile_silver(v_word);
  v_points := 100 + 10 * ceil(greatest(0, 25000 - v_ms) / 2500);
  perform private.open_wallet(p_siege.user_id);
  perform private.add_silver(p_siege.user_id, v_silver);
  perform private.reward(p_siege.user_id, 1 + 2 * v_whole::integer);
  insert into private.games (user_id, category, ranked, score, finished_at) values (p_siege.user_id, 'words_library', true, v_points, clock_timestamp());
  if v_whole then perform private.track(p_siege.user_id, '{"whole": 1}'); end if;
  perform private.set_piece(v_piece.folio, v_piece.at, p_siege.user_id, null);
  return jsonb_build_object('won', true, 'at', v_piece.at, 'silver', v_silver, 'whole', v_whole, 'coins', 1 + 2 * v_whole::integer, 'points', v_points, 'folio', private.folio_json(v_piece.folio, p_siege.user_id));
end $$;

-- Todas las láminas del jugador. news: las que terminaron sus amigos desde la última vez que entró
create or replace function public.get_library()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_news jsonb;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  with fresh as (
    update private.folio_players p set seen = true from private.folios f where f.id = p.folio and p.user_id = v_uid and not p.seen and p.prize is not null
    returning f.plate, p.prize, f.finished_by, f.finished_at)
  select jsonb_agg(jsonb_build_object('plate', plate, 'prize', prize, 'name', (select nickname from private.profiles where user_id = finished_by)) order by finished_at) into v_news from fresh;
  return jsonb_build_object('open', private.open_tomes(v_uid), 'chests', (select jsonb_agg(private.plate_chest(n) order by n) from generate_series(1, 12) n),
    'plates', coalesce((select jsonb_object_agg(plate, seal) from private.plates where user_id = v_uid), '{}'::jsonb),
    'folios', coalesce((select jsonb_object_agg(plate, jsonb_build_object('id', id, 'done', done, 'friends', friends)) from (
      select distinct on (f.plate) f.plate, f.id, (select jsonb_agg(at order by at) from private.folio_pieces where folio = f.id and done_at is not null) as done,
        (select count(*) - 1 from private.folio_players where folio = f.id) as friends
      from private.folios f join private.folio_players p on p.folio = f.id where p.user_id = v_uid and f.finished_at is null order by f.plate, f.created_at desc) x), '{}'::jsonb),
    'news', v_news);
end $$;

-- Sigue con la lámina que tenía a medias o empieza una
create or replace function public.open_plate(p_plate integer)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if p_plate is null or p_plate not between 1 and 12 then raise exception 'bad_level'; end if;
  perform private.open_wallet(v_uid);
  perform 1 from private.wallets where user_id = v_uid for update; -- que dos toques seguidos no abran dos
  v_id := private.my_folio(v_uid, p_plate);
  if v_id is null then
    if (p_plate - 1) / 4 >= private.open_tomes(v_uid) and not exists (select 1 from private.plates where user_id = v_uid and plate = p_plate) then raise exception 'level_locked'; end if;
    v_id := private.new_folio(v_uid, p_plate);
  end if;
  return private.folio_json(v_id, v_uid);
end $$;

create or replace function public.folio_state(p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_folio private.folios := private.own_folio(p_id);
begin
  if v_folio.finished_at is not null then update private.folio_players set seen = true where folio = p_id and user_id = auth.uid() and not seen; end if;
  return private.folio_json(p_id, auth.uid());
end $$;

-- A quién ayuda quien abre un enlace
create or replace function public.folio_info(p_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('host', (select r.nickname from private.folio_players p join private.profiles r on r.user_id = p.user_id where p.folio = f.id order by p.seat limit 1), 'plate', f.plate,
    'open', (select count(*) from private.folio_players where folio = f.id) < 3 or exists (select 1 from private.folio_players where folio = f.id and user_id = auth.uid()))
  from private.folios f where f.code = upper(p_code) and f.finished_at is null;
$$;

-- Se une a la lámina de un amigo. Lo que ya hubiera reparado de la suya se suma a esta
create or replace function public.join_folio(p_code text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_folio private.folios;
  v_old   uuid;
  v_seat  integer;
  v_piece record;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  perform private.player_name(null); -- hace falta tener nombre
  select id into v_old from private.folios where code = upper(p_code);
  perform 1 from private.folios f where f.id = v_old or f.id = private.my_folio(v_uid, (select plate from private.folios where id = v_old)) order by id for update;
  select * into v_folio from private.folios where code = upper(p_code) and finished_at is null;
  if not found then raise exception 'page_gone'; end if;
  if not exists (select 1 from private.folio_players where folio = v_folio.id and user_id = v_uid) then
    select s into v_seat from generate_series(0, 2) s where not exists (select 1 from private.folio_players where folio = v_folio.id and seat = s) order by s limit 1;
    if v_seat is null then raise exception 'page_full'; end if;
    v_old := private.my_folio(v_uid, v_folio.plate);
    insert into private.folio_players (folio, user_id, seat, misses) values (v_folio.id, v_uid, v_seat, coalesce((select misses from private.folio_players where folio = v_old and user_id = v_uid), 0));
    if v_old is not null then
      for v_piece in select at, game from private.folio_pieces where folio = v_old and done_by = v_uid order by at loop
        perform private.set_piece(v_folio.id, v_piece.at, v_uid, v_piece.game);
      end loop;
      delete from private.folio_players where folio = v_old and user_id = v_uid;
      delete from private.folios f where id = v_old and not exists (select 1 from private.folio_players where folio = v_old);
    end if;
  end if;
  delete from private.folio_invites where folio = v_folio.id and user_id = v_uid;
  return private.folio_json(v_folio.id, v_uid);
end $$;

-- Pide ayuda a un amigo: le llega a «Mensajes», aunque no esté conectado
create or replace function public.invite_folio(p_id uuid, p_code text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_folio private.folios := private.own_folio(p_id);
  v_other uuid := private.user_by_code(p_code);
begin
  if v_folio.finished_at is not null then raise exception 'page_gone'; end if;
  if v_other is null or not private.are_friends(auth.uid(), v_other) then raise exception 'friend_not_found'; end if;
  if (select count(*) from private.folio_players where folio = p_id) >= 3 then raise exception 'page_full'; end if;
  if exists (select 1 from private.folio_players where folio = p_id and user_id = v_other) then return; end if;
  insert into private.folio_invites (folio, user_id, sender) values (p_id, v_other, auth.uid())
  on conflict (folio, user_id) do update set sender = excluded.sender, created_at = now() where folio_invites.created_at < now() - interval '1 hour';
end $$;

-- Toma un trozo y sirve su palabra. p_quick: sin cuenta atrás, desde el segundo trozo seguido
create or replace function public.start_page(p_id uuid, p_at integer, p_quick boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_folio private.folios := private.own_folio(p_id);
  v_piece private.folio_pieces;
  v_siege private.sieges;
  v_old   uuid;
  v_wait  integer := case when p_quick then 0 else private.ready_ms() end;
  v_next  jsonb;
begin
  if v_folio.finished_at is not null then raise exception 'page_done'; end if;
  select * into v_piece from private.folio_pieces where folio = p_id and at = p_at;
  if not found then raise exception 'bad_target'; end if;
  if v_piece.done_at is not null then raise exception 'piece_done'; end if;
  select * into v_siege from private.sieges where id = v_piece.siege and user_id = v_uid and finished_at is null and served_at > clock_timestamp() - interval '4 seconds';
  if found then -- acaba de recibirla: es un reintento de red
    v_wait := greatest(0, extract(epoch from v_siege.served_at - clock_timestamp()) * 1000);
    v_next := private.question_json(private.siege_round(v_siege)) || jsonb_build_object('limit', private.siege_limit(v_siege));
  else
    if private.piece_holder(v_piece.siege) <> v_uid then raise exception 'piece_held'; end if;
    for v_old in select id from private.sieges where user_id = v_uid and kind = 'page' and finished_at is null for update skip locked loop -- lo que dejó a medias cuenta como fallo
      perform private.close_siege(v_old);
    end loop;
    if v_piece.siege is not null then -- a otro se le pasó el tiempo. Si está respondiendo justo ahora, no se le espera: él espera a esta lámina
      perform 1 from private.sieges where id = v_piece.siege for update skip locked;
      if not found then raise exception 'piece_held'; end if;
      perform private.close_siege(v_piece.siege);
    end if;
    select * into v_piece from private.folio_pieces where folio = p_id and at = p_at;
    delete from private.sieges where user_id = v_uid and kind = 'page' and created_at < now() - interval '60 days';
    insert into private.sieges (kind, user_id, at, need, limit_ms, asked)
    values ('page', v_uid, p_at, 1, 25000, array[private.page_word(v_uid, (private.piece_sizes())[p_at], v_piece.theme)]) returning * into v_siege;
    update private.folio_pieces set siege = v_siege.id where folio = p_id and at = p_at;
    v_next := private.next_siege_question(v_siege.id, case when p_quick then 700 else v_wait end); -- sin cuenta atrás, lo que tarda en llegar
  end if;
  return jsonb_build_object('id', v_siege.id, 'at', p_at, 'theme', v_piece.theme, 'question', v_next, 'starts_in', v_wait);
end $$;

-- Una partida de «Pergamino Roto» con 3 aciertos o más también repara un trozo: el más corto que falte de la lámina que se tenía entre manos
-- o de la primera que se pueda empezar. Null si no toca
create or replace function public.claim_piece(p_game uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_folio uuid;
  v_plate integer;
  v_at    integer;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from private.games where id = p_game and user_id = v_uid and category like 'words%' and finished_at > now() - interval '15 minutes') or private.hit_count(p_game) < 3 then return null; end if;
  perform pg_advisory_xact_lock(hashtext('claim:' || p_game)); -- si se repite la llamada, de una en una
  perform private.open_wallet(v_uid);
  select folio, at into v_folio, v_at from private.folio_pieces where game = p_game;
  if found then return jsonb_build_object('at', v_at, 'folio', private.folio_json(v_folio, v_uid)); end if; -- reintento de red
  select f.id into v_folio from private.folios f join private.folio_players p on p.folio = f.id and p.user_id = v_uid where f.finished_at is null
  order by coalesce((select max(done_at) from private.folio_pieces where folio = f.id and done_by = v_uid), p.joined_at) desc limit 1;
  if v_folio is null then
    select n into v_plate from generate_series(1, 4 * private.open_tomes(v_uid)) n where not exists (select 1 from private.plates where user_id = v_uid and plate = n) order by n limit 1;
    if v_plate is null then return null; end if; -- ya las tiene todas
    v_folio := private.new_folio(v_uid, v_plate);
  end if;
  perform 1 from private.folios where id = v_folio for update;
  select at into v_at from private.folio_pieces where folio = v_folio and done_at is null and private.piece_holder(siege) is null order by (private.piece_sizes())[at], at limit 1;
  if v_at is null then return null; end if;
  perform private.track(v_uid, '{"pieces": 1}');
  perform private.set_piece(v_folio, v_at, v_uid, p_game);
  return jsonb_build_object('at', v_at, 'folio', private.folio_json(v_folio, v_uid));
end $$;

-- ---------- Permisos: solo lo imprescindible ----------
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.offline_pack(boolean), public.claim_offline(jsonb), public.start_game(text, text), public.next_question(uuid),
  public.answer_question(uuid, integer, integer, integer, text), public.use_powerup(uuid, integer, text, integer), public.word_letters(uuid, integer),
  public.claim_game(uuid), public.create_room(text, text), public.room_info(text), public.join_room(text, text),
  public.room_state(uuid), public.send_emote(uuid, text), public.room_rematch(uuid), public.leave_room(uuid), public.get_profile(),
  public.set_nickname(text, text), public.delete_account(), public.leaderboard(text, boolean),
  public.get_missions(), public.get_shop(), public.read_notice(bigint), public.learn(jsonb), public.buy_item(text, text), public.equip_item(text),
  public.get_friends(boolean, boolean), public.add_friend(text, text), public.find_players(text), public.step_away(), public.friend_action(text, text),
  public.challenge_friend(text, text, boolean), public.accept_challenge(uuid), public.decline_challenge(uuid),
  public.get_records(), public.start_run(text, boolean), public.answer_run(uuid, integer, integer, integer, text), public.use_run_power(uuid, integer, text, integer),
  public.find_rival(text, text), public.play_recorded(uuid), public.place_bet(uuid, integer), public.choose_strike(uuid, integer, boolean), public.use_skill(uuid, integer, text), public.choose_fighter(text), public.create_team(text, text, boolean), public.team_info(text), public.join_team(text, text), public.switch_team(uuid),
  public.start_team(uuid), public.team_again(uuid), public.leave_team(uuid), public.team_state(uuid),
  public.list_tournaments(), public.tournament_info(text), public.create_tournament(text, text, integer, integer, integer, boolean, boolean),
  public.join_tournament(text), public.play_tournament(text), public.close_tournament(text),
  public.start_realm(text, boolean), public.realm_info(text), public.join_realm(text), public.realm_state(uuid), public.begin_realm(uuid), public.leave_realm(uuid),
  public.realm_attack(uuid, integer, integer, boolean, text), public.realm_answer(uuid, integer, integer, integer), public.realm_power(uuid, integer, text, integer),
  public.get_city(uuid, boolean), public.list_cities(), public.city_build(text, integer, integer, integer, boolean), public.city_move(integer, integer, integer, boolean), public.city_sell(integer), public.city_tap(integer, integer),
  public.city_collect(), public.city_roads(integer, integer[]), public.city_plot(integer, text, integer), public.city_land(integer, text), public.city_settle(integer), public.city_mend(integer, boolean), public.city_help(uuid, integer), public.city_guardian(text, integer), public.city_item(text), public.city_layout(jsonb),
  public.start_attack(uuid, boolean, integer), public.start_cure(integer), public.name_kingdom(text, text),
  public.answer_siege(uuid, integer, integer, integer, text), public.siege_power(uuid, integer, text, integer), public.leave_siege(uuid), public.exchange_money(text, integer), public.get_inbox(),
  public.get_story(), public.start_story(integer), public.start_quest(text), public.say(uuid, text), public.report_message(uuid, bigint),
  public.get_minis(), public.start_mini(text, integer), public.finish_mini(uuid, integer, jsonb),
  public.get_mine(), public.dig_mine(boolean), public.leave_mine(), public.get_campaign(), public.start_isle(integer),
  public.open_isle(integer), public.pick_isle(uuid, integer), public.invite_realm(uuid, text),
  public.get_library(), public.open_plate(integer), public.folio_state(uuid), public.folio_info(text), public.join_folio(text), public.invite_folio(uuid, text),
  public.start_page(uuid, integer, boolean), public.claim_piece(uuid),
  public.save_device(text, boolean, boolean, boolean), public.forget_device(text), public.device_push(text, text), public.device_news(text), public.take_ring(uuid), public.drop_push(text[])
  from public, anon, authenticated;
grant execute on function public.next_question(uuid),
  public.answer_question(uuid, integer, integer, integer, text), public.use_powerup(uuid, integer, text, integer), public.word_letters(uuid, integer),
  public.room_info(text),
  public.room_state(uuid), public.send_emote(uuid, text), public.room_rematch(uuid), public.leave_room(uuid),
  public.leaderboard(text, boolean), public.get_shop(), public.get_missions(),
  public.get_records(), public.answer_run(uuid, integer, integer, integer, text), public.use_run_power(uuid, integer, text, integer),
  public.place_bet(uuid, integer), public.choose_strike(uuid, integer, boolean), public.use_skill(uuid, integer, text), public.team_info(text), public.switch_team(uuid),
  public.start_team(uuid), public.team_again(uuid), public.leave_team(uuid), public.team_state(uuid),
  public.list_tournaments(), public.tournament_info(text), public.realm_info(text), public.folio_info(text),
  public.forget_device(text), public.device_push(text, text), public.device_news(text) to anon, authenticated;
-- Empezar una partida pide cuenta. Para dejar jugar a invitados: estas ocho, también a anon, y CONFIG.GUESTS en script.js
grant execute on function public.start_game(text, text), public.find_rival(text, text), public.play_recorded(uuid), public.start_run(text, boolean),
  public.create_room(text, text), public.join_room(text, text), public.create_team(text, text, boolean), public.join_team(text, text) to authenticated;
grant execute on function public.offline_pack(boolean), public.claim_offline(jsonb), public.choose_fighter(text), public.claim_game(uuid), public.get_profile(),
  public.set_nickname(text, text), public.delete_account(),
  public.read_notice(bigint), public.learn(jsonb), public.buy_item(text, text), public.equip_item(text),
  public.get_friends(boolean, boolean), public.add_friend(text, text), public.find_players(text), public.step_away(), public.friend_action(text, text),
  public.challenge_friend(text, text, boolean), public.accept_challenge(uuid), public.decline_challenge(uuid),
  public.create_tournament(text, text, integer, integer, integer, boolean, boolean), public.join_tournament(text),
  public.play_tournament(text), public.close_tournament(text),
  public.start_realm(text, boolean), public.join_realm(text), public.realm_state(uuid), public.begin_realm(uuid), public.leave_realm(uuid), public.get_campaign(), public.start_isle(integer),
  public.open_isle(integer), public.pick_isle(uuid, integer), public.invite_realm(uuid, text),
  public.realm_attack(uuid, integer, integer, boolean, text), public.realm_answer(uuid, integer, integer, integer), public.realm_power(uuid, integer, text, integer),
  public.get_city(uuid, boolean), public.list_cities(), public.city_build(text, integer, integer, integer, boolean), public.city_move(integer, integer, integer, boolean), public.city_sell(integer), public.city_tap(integer, integer),
  public.city_collect(), public.city_roads(integer, integer[]), public.city_plot(integer, text, integer), public.city_land(integer, text), public.city_settle(integer), public.city_mend(integer, boolean), public.city_help(uuid, integer), public.city_guardian(text, integer), public.city_item(text), public.city_layout(jsonb),
  public.start_attack(uuid, boolean, integer), public.start_cure(integer), public.name_kingdom(text, text),
  public.answer_siege(uuid, integer, integer, integer, text), public.siege_power(uuid, integer, text, integer), public.leave_siege(uuid), public.exchange_money(text, integer), public.get_inbox(),
  public.get_story(), public.start_story(integer), public.start_quest(text), public.say(uuid, text), public.report_message(uuid, bigint),
  public.get_minis(), public.start_mini(text, integer), public.finish_mini(uuid, integer, jsonb),
  public.get_mine(), public.dig_mine(boolean), public.leave_mine(),
  public.get_library(), public.open_plate(integer), public.folio_state(uuid), public.join_folio(text), public.invite_folio(uuid, text), public.start_page(uuid, integer, boolean), public.claim_piece(uuid),
  public.save_device(text, boolean, boolean, boolean) to authenticated;
do $$ begin -- solo para la función «avisar»
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.take_ring(uuid), public.drop_push(text[]) to service_role; end if;
end $$;
