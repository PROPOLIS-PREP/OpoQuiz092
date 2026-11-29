# Prueba con dos cuentas: inactividad (sin pendiente en 90 s; con pendiente, igual)

Después de aplicar `20261130120000_inactividad_90s.sql` y de cambiar `BLOQUEO_MS` a 90000 en `online/partida.js`.
Dos ventanas: una normal con la cuenta A y otra de incógnito con la cuenta B (amigos entre sí), una partida 1 contra 1.
Usa un cronómetro y no toques nada salvo lo que diga cada paso.

## 1. El aviso de 60 s con algo pendiente sigue igual

1. Empieza la partida. Cuando sea el turno de A y la pantalla de A espere algo suyo (por ejemplo, «Responder» o «Tirar dado»), A deja de pulsar botones. Mover el tablero no cuenta.
2. **A los 60 s**, en A sale «Vas a perder por inactividad en 5…», que baja hasta 1.
3. **A los 65 s**, A pierde por inactividad (abandono). B ve el final con la victoria y «Tu rival ha abandonado la sala».

Resultado esperado: igual que antes del cambio. Si el aviso sale antes de 60 s o no sale, la prueba falla.

## 2. Con algo pendiente, un botón a los 30 s reinicia la cuenta

1. Nueva partida. En el turno de A, A espera 30 s y pulsa el botón de acción.
2. Vuelve a esperar sin pulsar nada: el aviso sale a los 60 s **desde ese botón** (unos 90 s desde el principio), no antes.

## 3. «Reclamar victoria» por inactividad (B reclama a A)

Para que A no pierda solo, A cierra la cuenta atrás con un botón de acción justo antes de 0 o la prueba se hace en el turno de B esperando a A. Lo que se comprueba es lo que ve B:

1. **Con algo pendiente:** en el turno de A, A no pulsa nada. En B, «Reclamar victoria» (por inactividad) aparece a los **60 s**, como antes.
2. **Sin nada pendiente:** A deja la pestaña abierta en una pantalla que no espera nada suyo (por ejemplo, mientras B juega su turno y A no tiene que hacer nada) y no pulsa nada. En B, «Reclamar victoria» aparece a los **90 s** (antes, 180 s). Al pulsarlo, gana B.
3. Si B pulsa «Reclamar victoria» antes de tiempo (no debería salir el botón), el servidor responde «Ese jugador sigue activo» o «Ese jugador no tiene ninguna acción pendiente».

## 4. Lo que no debe cambiar

- Corte de red (cerrar la pestaña de A): «Reclamar victoria» por corte de red en B a los 60 s sin latido, como antes.
- El resto de la partida, la revancha y la pantalla final.
