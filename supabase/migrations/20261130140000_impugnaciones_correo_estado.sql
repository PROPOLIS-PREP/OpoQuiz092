-- Estado real del correo de cada impugnación.
-- Proyecto de Supabase: App PROPOLIS (auuotygakkegogssmaoy), NO patrullan2-dev.
--
-- Hasta ahora correo_enviado = true significaba «Make ha recibido la petición», no «el correo ha salido»: con el
-- escenario de Make parado, las impugnaciones n.º 7 y 8 quedaron marcadas como enviadas sin que saliera nada.
-- A partir de esta migración, la función impugnar solo marca 'enviado' cuando Make responde, después de enviar el
-- correo con Gmail, {"enviado": true, "id": …, "mensaje": …} (módulo «Webhook response» al final del escenario),
-- o cuando Resend acepta el envío.
--
-- · correo_estado: 'pendiente' (guardada, correo sin confirmar: p. ej. Make la dejó en cola con «Accepted»),
--   'enviado', 'error' (falló el envío y no hubo alternativa) o 'prueba' (impugnación de prueba: no se envía).
-- · correo_mensaje_id: id del mensaje de Gmail (vía Make) o del envío de Resend.
-- · correo_enviado_at: cuándo se confirmó el envío.
-- · correo_enviado se mantiene por compatibilidad: la función lo pone a true junto con correo_estado = 'enviado'.
-- Filas existentes, con su estado real (comprobado en Make y Gmail el 2026-11-29):
--   n.º 1 a 4: pruebas («prueba», «Prueba de funcionamiento, borrar»…), nunca se enviaron → 'prueba'.
--   n.º 5 y 6: enviadas por Make el 22/11 (ejecuciones correctas a las 18:06:54 y 18:08:58 UTC) → 'enviado'.
--   n.º 7 y 8: se quedaron en la cola de Make y salieron el 29/11 al reactivar el escenario (Gmail 08:48:36 y
--   08:48:35 UTC, mensajes 1a2267debd3cdb24 y 1a2267de8845c62f) → 'enviado'.
-- No es destructiva: añade columnas y no borra filas.

alter table public.impugnaciones
  add column correo_estado text not null default 'pendiente'
    constraint impugnaciones_correo_estado check (correo_estado in ('pendiente', 'enviado', 'error', 'prueba')),
  add column correo_mensaje_id text constraint impugnaciones_correo_mensaje_id check (char_length(correo_mensaje_id) <= 200),
  add column correo_enviado_at timestamptz;

comment on column public.impugnaciones.correo_estado is
  'pendiente | enviado (Make confirmó el envío con Gmail, o Resend lo aceptó) | error | prueba (no se envía). Lo escribe la función impugnar.';
comment on column public.impugnaciones.correo_mensaje_id is 'Id del mensaje de Gmail (vía Make) o del envío de Resend.';
comment on column public.impugnaciones.correo_enviado_at is 'Cuándo se confirmó el envío del correo.';
comment on column public.impugnaciones.correo_enviado is 'Compatibilidad: true cuando correo_estado = enviado. Antes de 2026-11-30 significaba solo «Make recibió la petición».';

-- impugnaciones con el correo sin confirmar (para un aviso automático futuro)
create index impugnaciones_correo_pendiente_idx on public.impugnaciones (creada) where correo_estado = 'pendiente';

-- estado real de las filas existentes (se comprueba también el id de la pregunta, por si acaso)
update public.impugnaciones set correo_estado = 'prueba'
 where (id, pregunta_id) in ((1, 'PRUEBA-001'), (2, 'TRA-T28-244'), (3, 'LEG-T2-120'), (4, 'POL-TEST1-18'));
update public.impugnaciones set correo_estado = 'enviado', correo_enviado = true, correo_enviado_at = '2026-11-22 18:06:54.672+00'
 where id = 5 and pregunta_id = 'PRUEBA-002';
update public.impugnaciones set correo_estado = 'enviado', correo_enviado = true, correo_enviado_at = '2026-11-22 18:08:58.219+00'
 where id = 6 and pregunta_id = 'POL-T34-015';
update public.impugnaciones set correo_estado = 'enviado', correo_enviado = true, correo_enviado_at = '2026-11-29 08:48:36+00', correo_mensaje_id = '1a2267debd3cdb24'
 where id = 7 and pregunta_id = 'TRA-TEST3-50';
update public.impugnaciones set correo_estado = 'enviado', correo_enviado = true, correo_enviado_at = '2026-11-29 08:48:35+00', correo_mensaje_id = '1a2267de8845c62f'
 where id = 8 and pregunta_id = 'LEG-T1-001';
