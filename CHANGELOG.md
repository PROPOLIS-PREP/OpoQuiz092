# Cambios

## v2 en desarrollo · inactividad · 2026-11-29

- Partida online: sin ninguna acción pendiente, el rival puede «Reclamar victoria» por inactividad a los 90 s (antes, 180 s). Con una acción pendiente no cambia: aviso a los 60 s y derrota a los 65 s. Migración `20261130120000_inactividad_90s.sql` aplicada en patrullan2-dev (`private.cfg_segundos_bloqueo()` = 90) y `BLOQUEO_MS` = 90000 en `online/partida.js`.

## v2 en desarrollo · revancha y 3d · 2026-11-27

- Revancha: «Otra partida» en el final de una partida online pide la revancha (`request_rematch`). Si el rival aún no la ha pedido, «Esperando a tu rival…» (la petición vale 2 minutos; al caducar, «La revancha ha caducado»); cuando la piden los dos, empieza una partida nueva entre ellos. «Jugar en local» para irse al modo local (el rival ve el aviso de siempre). Máximo de 3 partidas activas.
- 3d (solo 1 contra 1): marcador de puntos (ganador +30, perdedor −5, abandono = derrota, empate +30 para los dos, sin bajar de 0), monedas online (20 por jugar, +30 por ganar, 0 por abandonar, 20 por empate, sin límite diario, cobro único por partida) y cuatro logros online de 20 monedas (primera victoria, 10 victorias, 5 seguidas y llegar a Bronce). Ligas: sin liga 0–49, Bronce 50–99, Plata 100–199, Oro desde 200. Lo reparte el servidor al terminar la partida; `disputed` no cambia nada. La pantalla final enseña lo mismo en los dos móviles (o «Resultado en revisión»).
- Migraciones `20261127120000_revancha.sql` y `20261128120000_marcador.sql` aplicadas a mano desde el SQL Editor, así que no aparecen en el historial de migraciones de Supabase: no volver a aplicarlas.
- Partida online: el que mira ve también las preguntas de casilla (su móvil se pone al día si va por detrás); solo los botones de acción cuentan para la inactividad; el final llega aunque el motor espere un botón propio. Service worker `v14.16-online14`.

## v2 en desarrollo · 3c, correcciones tras la prueba con dos cuentas · 2026-11-26

- Arreglo: «Entrar» en la partida fallaba con «Illegal invocation» (temporizadores llamados sobre otro objeto). Diagnóstico temporal de errores (`diagnostico: true`, quitar antes de la beta).
- Quien no responde ve la misma pregunta en solo lectura, con «Tu rival está respondiendo…» y la cuenta atrás; la opción correcta sigue llegando solo al cerrarse.
- Inactividad de 60 s cuando la pantalla espera algo de ti: cuenta atrás de 5 a 1, un toque la cancela y a 0 pierdes la partida; el rival puede «Reclamar victoria» aunque tu pestaña siga abierta si tienes una acción pendiente (60 s) o, sin nada pendiente, a los 180 s. Migración `20261126120000_inactividad.sql` (versión A: `pendiente_desde`, `mark_activity(p_pendiente, p_actividad)`, `claim_inactivity`) aplicada en patrullan2-dev.
- Aviso cuando el rival se va: «Tu rival ha abandonado la sala» o «Tu rival ha decidido jugar en modo local», con «Entendido», una vez y sin tapar los puntos. Service worker `v14.16-online10`.

## v2 en desarrollo · subfase 3c · 2026-11-26 · Partida online 1 contra 1

- Migración `20261125120000_resultado_segundos_restantes.sql` (aplicada en patrullan2-dev): la jugada `resultado` lleva los segundos restantes en décimas, para que los dos móviles calculen los mismos puntos.
- Motor (`index.html`): modo online con `iniciar("online", {semilla, online})`, `jugYo()` en lugar del jugador 0 y espera de jugadas del rival en cada decisión (dado, despliegue, examen, distrito, comisaría, lanzar, recolocar, preguntas y comodines). Preguntas del servidor: el rival solo ve «X está respondiendo…» y luego la revisión. Sin premios, retos ni estadísticas locales en las partidas online. El modo local no cambia.
- `online/partida.js`: puente lockstep con Supabase (registro de jugadas por Realtime y sondeo, latido cada 15 s, aviso de rival sin señal o inactivo, «Reclamar victoria» a los 60 s, abandono y `report_result` que solo cierra la partida). En «Partidas», «Empezar» (solo contra un amigo) y «Entrar». Service worker `v14.16-online6`.
- Pruebas: `tests/partida-online.sql` y `tests/partida-online/dos-motores.cjs` (dos motores con servidor falso).

## v2 en desarrollo · subfase 3b · 2026-11-25 · Motor con semilla

- Las decisiones de la partida (dado, bloque de la ruleta, nivel, cartas de evento, regalos, acciones y sanciones, jugador afectado por un evento, pregunta elegida y decisiones de los bots) usan `rngJuego`. En el modo local es `Math.random`, así que la partida se juega exactamente igual; `iniciar(modo, {semilla})` (vía `fijarSemilla`) lo cambia por `semilla(String(seed))` para las partidas online. Siguen con `Math.random` el 50/50, los efectos visuales, los tiempos, la liga simulada, el álbum, los avatares y los amigos simulados.

## v2 en desarrollo · subfase 3a · 2026-11-25 · Lobby de partidas online

- Pestaña «Partidas» en «Cuenta online»: crear una partida 1 contra 1 para un amigo (modo «Por puntos», 5, 10 o 15 turnos), unirse con el código de 5 letras, sala de espera en tiempo real, salir o abandonar y lista de mis partidas. Máximo 3 a la vez y las salas se cierran a los 30 minutos (controlado en la app). «Empezar» aún desactivado: el tablero online llega en la próxima versión. Nuevo `online/partidas.js` y prueba `tests/partidas.sql`; service worker `v14.16-online5`.

## v2 en desarrollo · fase 2 · 2026-11-25 · Amigos online

- En «Cuenta online», pestañas «Perfil» y «Amigos». En Amigos: buscar un agente por su nombre exacto, ver su ficha y enviarle solicitud; listas de Recibidas (aceptar o rechazar), Amigos (eliminar), Enviadas (cancelar) y Bloqueados (desbloquear); «Bloquear» desde la ficha, con confirmación.
- Las listas se actualizan solas con Realtime (cambios en `friendships`).
- Nuevo `online/amigos.js`, cargado solo al entrar en la cuenta; la pantalla de amigos del modo local no cambia. Service worker `v14.16-online4`.
- Prueba `tests/amigos.sql` (con ROLLBACK).

## v2 en desarrollo · fase 1 · 2026-11-24 · Cuenta online

- Botón «Jugar online / Cuenta» en la tarjeta del Cuartel, debajo de «Jugar». Abre la pantalla `s-cuenta`: crear cuenta o entrar con correo y contraseña, aviso de confirmar el correo (con «Reenviar correo»), perfil con el nombre de agente editable (3-20 letras sin tilde, números o _) y cerrar sesión.
- `lib/supabase.min.js` (supabase-js 2.45.4), `online/config.js` (URL y clave publicable de patrullan2-dev) y `online/cuenta.js` se cargan solo al entrar en esa pantalla: el juego local no los necesita y funciona igual sin conexión y sin cuenta.
- El service worker guarda en caché los archivos nuevos (versión `v14.16-online1`).
- Prueba `tests/cuenta.sql` (con ROLLBACK) para my_profile y el cambio de nombre.

## v14.16 · 2026-11-24 · Aviso de derechos y lema de plataforma

- Al pie del menú principal aparece el aviso «© 2026 PROPOLIS · Todos los derechos reservados…» (constante `MARCA.copyright`) y el README recoge la licencia.
- El lema del sello pasa de «Academia de oposiciones» a «Plataforma de oposiciones a Policía Municipal», porque PROPOLIS no es una academia.

## v14.15 · 2026-11-23 · Nombre Patrullan2 en todas partes

- La clave de guardado pasa a `patrullan2_perfil_v7`; si existe la antigua (`patrulla092_perfil_v7`) se lee una vez, así nadie pierde su partida.
- El escenario y el webhook de Make se renombran a «Patrullan2 - …», y la documentación y la función `impugnar` usan el nombre nuevo. Solo queda «OpoQuiz092» en la ruta del repositorio y en los textos históricos de este registro.

## v14.14 · 2026-11-23 · Nombre Patrullan2 y 25 segundos por pregunta

- La app pasa a llamarse **Patrullan2** (título, pantalla de inicio, icono instalado, manifiesto, reglas, README y comentarios). Se mantienen la clave de guardado `patrulla092_perfil_v7`, para no perder las partidas, y la ruta `OpoQuiz092/` del repositorio.
- El tiempo base por pregunta es de 25 segundos en todos los niveles (antes bajaba de 21 a 15 según el nivel). Radar, examen y comodines siguen sumando o restando sobre esa base.

## v14.13 · 2026-11-22 · Descripciones de las unidades del álbum

- 17 emblemas que tenían una descripción de una línea («Emblema de…») pasan a tener 20-30 palabras con las funciones de la unidad, basadas en la memoria CAF 2018 de la Dirección General de la Policía Municipal, el anexo de funciones FE-PM 02-2024 y la revista del Cuerpo. Grupo Cosmos, Respuesta Temprana, Relaciones Internacionales y la Unidad Móvil no aparecen descritos en esas fuentes: su texto es genérico y conviene revisarlo.

## v14.12 · 2026-11-22 · Texto legible en los cromos del álbum

- Al abrir un emblema del álbum, el texto salía en blanco sobre el panel crema. Ahora los paneles emergentes usan el color de tinta oscuro dentro del Cuartel.

## v14.11 · 2026-11-22 · Logo de la pantalla de inicio

- El logo antiguo (placa con dado y tablero) de la pantalla de inicio se sustituye por la ficha azul con gorra de policía. Se elimina del juego.

## v14.10 · 2026-11-22 · Nuevo icono

- Icono de la app, favicon y `store/icono-512.png`: ahora la ficha azul con gorra de policía sobre fondo azul.

## v14.9 · 2026-11-22 · App instalable en el móvil

- Nuevos `manifest.webmanifest`, `sw.js` (service worker, también permite abrir sin conexión lo ya visitado) e `icons/` (192, 512, maskable y apple-touch). Con ello Chrome ofrece «Instalar app» en lugar de solo «Añadir acceso directo», y Safari usa el icono propio al añadir a la pantalla de inicio.
- Para forzar la renovación de lo guardado en los móviles, sube `VERSION` en `sw.js`.

## v14.8 · 2026-11-22 · Bancos de tráfico, ordenanzas y social, y correo de impugnaciones

- Nuevos bancos: `bloque-trafico.json` (773 activas, temas 28 a 32), `bloque-ordenanzas.json` (885, temas 13 a 19) y `bloque-social.json` (685, temas 35 a 40). Los seis bloques de la ruleta tienen ya preguntas: 6254 activas en total. Las casillas de Ordenanzas y Social dejan de usar preguntas de otro bloque.
- 1691 enunciados de tráfico, ordenanzas y social citan ahora la norma («Según la Ordenanza del Taxi, …», «Según la LPRL (Ley 31/1995…), …»). Las normas están en `tools/lib/normas.mjs`. Quedan sin cita 405 preguntas de contenido de estudio sin una norma única (tipos de accidente, fisiología del alcohol, conceptos de Derecho Administrativo…).
- 110 preguntas marcadas `revisar` quedan fuera del juego hasta revisarlas (15 legislativo, 8 policial, 8 tráfico, 20 penal, 7 ordenanzas y 52 social).
- Las impugnaciones llegan por correo: la función `impugnar` avisa a un webhook de Make y un escenario envía el correo desde la cuenta de Gmail de la academia. Resend queda como alternativa.

## v14.7 · 2026-11-21 · Banco de preguntas del bloque penal

- Nuevo `data/preguntas/bloque-penal.json`: 1394 preguntas de los temas 20 a 27 y del Anexo PMM (Poder Judicial y proceso penal, y Código Penal). Entran 1374 en el juego; las 20 marcadas `revisar` (organización judicial de la LO 1/2025) quedan fuera.
- El sector Penal de la ruleta y sus casillas (Chamartín y Usera) ya sacan preguntas propias. Aparece el objetivo diario «Acierta 3 de Penal».
- 1230 enunciados penales citan ahora la norma (Código Penal, LOPJ, LECrim, LO del Jurado, de habeas corpus, de menores…); 113 ya la citaban. No se cita en 11 preguntas cuya respuesta es la propia norma ni en 40 de doctrina o sin norma concreta.
- `tools/citar-ley.mjs` reconoce las normas penales, las fuentes de examen («Examen PROPOLIS · Tema N · …») y los temas que son siempre de una misma norma.

## v14.6 · 2026-11-21 · Los enunciados citan la ley

- Botón «Impugnar pregunta» en el panel de resultado, tras acertar o fallar. Pide el motivo y lo envía sin salir del juego a la función `impugnar` de Supabase (proyecto App PROPOLIS), que lo guarda en la tabla `impugnaciones` y lo manda a oposicionesmunicipal@gmail.com con Resend: motivo, id, bloque, nivel, enunciado, opciones (con la correcta y la marcada) y explicación. Si no hay conexión, abre el correo del jugador con el mensaje escrito. Detalles en `docs/impugnaciones.md`.
- 1754 enunciados de los bloques legislativo y policial dicen ahora la norma a la que se refieren («Según la LOPSC (LO 4/2015), …», «Según el temario de la LOTC (LO 2/1979), …»). 552 ya la citaban.
- No se cita en 64 preguntas cuya respuesta es la propia norma o un artículo suyo, para no darla, ni en 190 cuya fuente es genérica (sobre todo de los temas 3, 4, 6 y 7) y no consta una norma concreta. Para verlas: `node tools/citar-ley.mjs`.
- Nueva herramienta `tools/citar-ley.mjs`, para aplicar lo mismo a los próximos bloques.

## v14.5 · 2026-11-20 · Banco de preguntas del bloque policial

- Las preguntas de casilla (distrito, Juzgado y cartas de acción) tienen nivel al azar, del 1 al 7. Solo la pregunta obligatoria del turno depende de la categoría del jugador (y el examen, de la categoría a la que se opta). Si no quedan preguntas del nivel sorteado en el bloque de la casilla, sale el nivel más cercano.
- Nuevo `data/preguntas/bloque-policial.json`: 1253 preguntas de los temas 8 a 12, 33 y 34 (Reglamento PMM, LO 4/2010, Ley 1/2018, Reglamento Marco, LOFCS y LO 4/2015). Entran 1245 en el juego; las 8 marcadas `revisar` quedan fuera.
- El sector Policial de la ruleta y sus casillas (Gran Vía y Vallecas) ya sacan preguntas propias. Aparece el objetivo diario "Acierta 3 de Policial".
- Nuevo campo `gemela`: marca dos preguntas que preguntan lo mismo. En una partida solo sale una de cada grupo, igual que las de enunciado idéntico, y el validador ya no avisa de que repitan enunciado.

## v14.4 · 2026-11-20 · Ruleta y tablero con los seis bloques

- La ruleta tiene un sector por bloque del temario: Legislativo, Policial, Tráfico, Penal, Ordenanzas y Social, cada uno con su color e icono.
- El tablero tiene 2 casillas por bloque (12). La casilla que sobraba, Chamberí, pasa a ser de acción (ahora hay 4).
- La casilla de la ruleta y del tablero la decide el bloque de la pregunta (el campo `bloque` del archivo). El campo `b` (CE, EAM, LRBRL) queda como materia informativa.
- Mientras un bloque no tenga preguntas, la ruleta lo avisa y sale una pregunta de otro bloque; en su casilla, la pregunta extra también sale de otro bloque.
- Los objetivos diarios de bloque se generan solos para los bloques que tienen preguntas (hoy, "Acierta 3 de Legislativo").

## v14.3 · 2026-11-20 · Avatar con imágenes

- El avatar pasa a ser una sola imagen compuesta con 32 piezas ilustradas: 2 agentes, 6 fondos de Madrid, 6 gorras y cascos, 6 accesorios, 6 marcos y 6 peanas. La cabeza asoma por encima del marco.
- El hueco "Peinado" se sustituye por "Agente" (agente con gorra de plato o agente con boina).
- Se retiran las piezas antiguas dibujadas en SVG que no tienen imagen: peinados, barba, gafas de estudio, medalla, gorra de faena, gorra de gala, sin gorra, casco de caballería, fondos de cielo, damero, noche y dorado, marco diamante y peanas de mármol y de mérito. Quien las tuviera recupera su precio una vez; las de recompensa se cambian por su equivalente (marco de temporada → marco damero, peana de mérito → holográfica, marco de oro → peana dorada).
- Recompensas: "Plaza en propiedad" da la peana holográfica, "Número uno de la promoción" la peana dorada y la pista de temporada el marco damero. "Compañerismo dudoso" y "Álbum completo" dan monedas y sobres.
- Imágenes originales en `assets/avatar/`, posiciones en `data/avatar.json` y herramienta de optimización `tools/avatar.py`.

## v14.2 · 2026-11-19 · Banco de preguntas del bloque legislativo

- Nuevo `data/preguntas/bloque-legislativo.json`: 1307 preguntas de los temas 1 a 7 (Constitución, Estatuto CM, Derecho Administrativo, Régimen local y ROGA), en las categorías CE (630), EAM (201) y LRBRL (461).
- Se actualizan las preguntas sobre las cuatro reformas constitucionales y la representación separada de Ibiza y Formentera.
- Las preguntas extra de distrito conservan su categoría y bajan al nivel inferior disponible más cercano cuando se agota el nivel sorteado.
- Las 15 preguntas marcadas `revisar` se validan pero no entran en el juego: quedan 1292 activas.
- Se eliminan las 63 preguntas de prueba de la v14 (Constitución, Estatuto CM y Régimen local).
- Nombre, color y orden de las categorías se definen en `data/categorias.json`. Los archivos de preguntas son ahora un archivo por bloque del temario, preparado para los bloques policial, tráfico, penal, ordenanzas y social.
- El juego admite preguntas de 3 opciones. El 50/50 deja siempre dos opciones (quita una falsa si hay tres) y los rivales simulados ya no eligen una opción inexistente.
- El validador acepta 3 o 4 opciones, comprueba que los `id` no se repitan y que cada `b` exista en `categorias.json`.

## v14.1 · 2026-11-19 · Reorganización del repositorio

- `patrulla-092-v14.html` pasa a llamarse `index.html`.
- Los datos salen del código a `data/`:
  - Preguntas, un archivo por bloque en `data/preguntas/` (`constitucion.json`, `estatuto-cm.json`, `lrbrl.json`).
  - Tablero en `data/casillas.json`, escalafón en `data/escalafon.json` y cartas de evento en `data/cartas-evento.json`.
- Lo que hace cada carta de evento sigue en el código (`EFECTOS_EVENTO`), enlazado por el campo `efecto` de la carta.
- `tools/build.mjs` copia `data/` dentro de `index.html`, que sigue siendo un único archivo que se abre sin servidor.
- `tools/validar.mjs` revisa las preguntas: 4 opciones, respuesta de 0 a 3, nivel de 1 a 7, duplicados y cobertura por nivel.
- Tests de datos y partidas simuladas de sorteo de preguntas en `tests/`.
- Documentación en `docs/`: reglas, guía de preguntas, fuentes legales y política de privacidad (borrador).
- Validación automática en GitHub Actions.
- Sin cambios de juego: los datos generados son idénticos a los de v14.

## v14

- Identidad de PROPOLIS en la pantalla de inicio.
- 63 preguntas provisionales (21 por bloque, 3 por nivel).

Las versiones anteriores a v14 no están documentadas.
