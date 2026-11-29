-- Inactividad sin nada pendiente: de 180 s a 90 s.
--
-- claim_inactivity (20261126120000_inactividad.sql) no lee game_config: usa dos funciones fijas,
--   private.cfg_segundos_inactividad() = 60   → con una acción pendiente (NO cambia)
--   private.cfg_segundos_bloqueo()     = 180  → sin nada pendiente (umbral de seguridad contra bloqueos)
-- Esta migración solo recrea la segunda para que devuelva 90. claim_inactivity no cambia.
-- En la app hay que cambiar a la vez BLOQUEO_MS (online/partida.js), para que «Reclamar victoria» salga a los 90 s.

create or replace function private.cfg_segundos_bloqueo() returns integer
language sql immutable set search_path = '' as $$ select 90 $$;

revoke execute on function private.cfg_segundos_bloqueo() from public, anon, authenticated;
