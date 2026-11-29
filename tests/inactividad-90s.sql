-- Prueba de la inactividad con el umbral sin pendiente en 90 s (migración 20261130120000_inactividad_90s.sql).
--
-- Cómo ejecutarlo: SQL Editor de Supabase (rol postgres), todo el archivo de una vez. Si la migración aún no está
-- aplicada, pega su contenido en la línea marcada, justo después de «begin;». Termina en ROLLBACK: no deja nada.
-- Dentro de una transacción now() no avanza: los segundos sin actividad se simulan atrasando ultima_actividad_at,
-- pendiente_desde y started_at como postgres.
--
-- Usuarios: E1 (el inactivo) y E2 (reclama).

begin;
-- ↓↓↓ pega aquí la migración 20261130120000_inactividad_90s.sql (si aún no está aplicada) ↓↓↓

-- ↑↑↑ fin de la migración ↑↑↑

select set_config('test.informe', '', true);
insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-0000000000a7', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'in_uno@test.local', now(), '{}', now(), now()),
       ('00000000-0000-0000-0000-0000000000a8', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'in_dos@test.local', now(), '{}', now(), now());
create function pg_temp.ok(p text) returns void language sql as
  $$ select set_config('test.informe', current_setting('test.informe') || 'OK ' || p || ' | ', true); $$;
create function pg_temp.como(u text) returns void language sql as
  $$ select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000' || u || '","role":"authenticated"}', true); $$;
-- partida empezada entre E1 (asiento 0) y E2
create function pg_temp.partida() returns uuid language plpgsql as $$
declare r record; begin
  execute 'set local role authenticated';
  perform pg_temp.como('a7'); select * into r from public.create_match('points', 2, 5);
  perform pg_temp.como('a8'); perform public.join_match(r.code);
  perform pg_temp.como('a7'); perform public.start_match(r.match_id);
  execute 'reset role';
  return r.match_id;
end $$;
-- E1 lleva act_s segundos sin actividad; con pend_s, tiene algo pendiente desde hace pend_s segundos
create function pg_temp.fijar(m uuid, act_s int, pend_s int) returns void language sql as $$
  update public.matches set started_at = now() - make_interval(secs => greatest(act_s, coalesce(pend_s, 0)) + 5) where id = m;
  update public.match_players set ultima_actividad_at = now() - make_interval(secs => act_s),
         pendiente_desde = case when pend_s is null then null else now() - make_interval(secs => pend_s) end
   where match_id = m and user_id = '00000000-0000-0000-0000-0000000000a7';
$$;
-- E2 reclama la inactividad de E1: 'reclamada' o el mensaje de error
create function pg_temp.reclamar(m uuid) returns text language plpgsql as $$
declare v text := 'reclamada'; begin
  execute 'set local role authenticated'; perform pg_temp.como('a8');
  begin perform public.claim_inactivity(m, '00000000-0000-0000-0000-0000000000a7');
  exception when raise_exception then v := sqlerrm; end;
  execute 'reset role'; return v;
end $$;

do $$ declare m uuid; v text; begin
  if private.cfg_segundos_bloqueo() <> 90 or private.cfg_segundos_inactividad() <> 60 then
    raise exception 'FALLO 0: umbrales % (sin pendiente) y % (con pendiente)', private.cfg_segundos_bloqueo(), private.cfg_segundos_inactividad(); end if;
  if has_function_privilege('authenticated', 'private.cfg_segundos_bloqueo()', 'execute') then raise exception 'FALLO 0: el cliente ejecuta cfg_segundos_bloqueo'; end if;
  perform pg_temp.ok('0 umbrales: 90 s sin pendiente, 60 s con pendiente; el cliente no ejecuta la función');

  -- 1. con algo pendiente, igual que antes: a los 59 s no, a los 61 s sí
  m := pg_temp.partida(); perform pg_temp.fijar(m, 59, 59); v := pg_temp.reclamar(m);
  if v <> 'Ese jugador sigue activo' then raise exception 'FALLO 1: pendiente a los 59 s: %', v; end if;
  perform pg_temp.fijar(m, 61, 61); v := pg_temp.reclamar(m);
  if v <> 'reclamada' or (select finish_reason || '/' || winner_id from public.matches where id = m) <> 'forfeit/00000000-0000-0000-0000-0000000000a8' then
    raise exception 'FALLO 1: pendiente a los 61 s: %', v; end if;
  perform pg_temp.ok('1 con algo pendiente no cambia: a los 59 s «Ese jugador sigue activo»; a los 61 s se reclama y gana el rival');

  -- 2. con algo pendiente pero actividad reciente (un botón hace 30 s): no se reclama aunque lleve 120 s pendiente
  m := pg_temp.partida(); perform pg_temp.fijar(m, 30, 120); v := pg_temp.reclamar(m);
  if v <> 'Ese jugador sigue activo' then raise exception 'FALLO 2: actividad reciente: %', v; end if;
  perform pg_temp.ok('2 con algo pendiente y un botón hace 30 s: «Ese jugador sigue activo»');

  -- 3. sin nada pendiente: a los 89 s no, a los 91 s sí (antes, 180 s)
  m := pg_temp.partida(); perform pg_temp.fijar(m, 89, null); v := pg_temp.reclamar(m);
  if v <> 'Ese jugador no tiene ninguna acción pendiente' then raise exception 'FALLO 3: sin pendiente a los 89 s: %', v; end if;
  perform pg_temp.fijar(m, 91, null); v := pg_temp.reclamar(m);
  if v <> 'reclamada' or (select finish_reason from public.matches where id = m) <> 'forfeit' then raise exception 'FALLO 3: sin pendiente a los 91 s: %', v; end if;
  perform pg_temp.ok('3 sin nada pendiente: a los 89 s «Ese jugador no tiene ninguna acción pendiente»; a los 91 s se reclama (antes hacían falta 180 s)');

  -- 4. sin nada pendiente a los 61 s: no (el umbral de 60 s es solo con algo pendiente)
  m := pg_temp.partida(); perform pg_temp.fijar(m, 61, null); v := pg_temp.reclamar(m);
  if v <> 'Ese jugador no tiene ninguna acción pendiente' then raise exception 'FALLO 4: sin pendiente a los 61 s: %', v; end if;
  perform pg_temp.ok('4 sin nada pendiente a los 61 s no se reclama');
end $$;

select replace(current_setting('test.informe'), ' | ', E'\n') as informe;
rollback;
