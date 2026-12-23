// Campaña local compartida por los tres cuerpos. El juego llama a guardar() al cerrar
// la partida para persistir la victoria y los premios juntos en el perfil habitual.
(function () {
  "use strict";
  const NIVELES = 6, MONEDAS = 200, FICHA = "f_horizonte";
  const valido = nivel => Number.isInteger(nivel) && nivel >= 1 && nivel <= NIVELES;
  const sinPremio = () => ({ mon: 0, sobres: 0, acc: null });

  function estado(perfil, nivel) {
    const historia = perfil.historia || {};
    const actual = historia[nivel], previo = historia[nivel - 1];
    const facil = actual?.facil === true, dificil = actual?.dificil === true;
    const disponible = valido(nivel) && (nivel === 1 || previo?.facil === true || previo?.dificil === true);
    return { facil, dificil, superado: facil || dificil, disponible };
  }

  // La selección de escenario también puede mostrar el premio de un nivel bloqueado.
  function pendiente(perfil, nivel, dificultad) {
    if (!valido(nivel) || !["facil", "dificil"].includes(dificultad)) return sinPremio();
    const e = estado(perfil, nivel);
    const extra = dificultad === "dificil" && !e.dificil;
    return {
      mon: e.superado ? 0 : MONEDAS,
      sobres: extra && nivel === NIVELES - 1 ? 2 : 0,
      acc: extra && nivel === NIVELES && !perfil.inv.includes(FICHA) ? FICHA : null,
    };
  }

  function ganar(perfil, nivel, dificultad, cuerpo, sumarSobres) {
    const e = estado(perfil, nivel);
    if (!e.disponible || !["facil", "dificil"].includes(dificultad) || e[dificultad]) return sinPremio();
    const premio = pendiente(perfil, nivel, dificultad);
    if (premio.sobres) sumarSobres(premio.sobres, cuerpo);
    if (premio.acc) perfil.inv.push(premio.acc);
    perfil.monedas += premio.mon;
    if (!perfil.historia || typeof perfil.historia !== "object") perfil.historia = {};
    perfil.historia[nivel] = { facil: e.facil, dificil: e.dificil, [dificultad]: true };
    return premio;
  }

  const api = { NIVELES, MONEDAS, FICHA, estado, pendiente, ganar };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.HistoriaPremios = api;
})();
