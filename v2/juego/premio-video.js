// «Ver vídeo y ganar 50 monedas» en la pantalla de resultado (v2). SOLO DESARROLLO Y SIMULACIÓN: index.html lo usa con
// el interruptor PREMIO_VIDEO (localhost y ?dev_premio_video=1) y el simulador de juego/cupo.js. Es voluntario, aparte
// de «Continuar», y no es el vídeo que desbloquea 3 partidas.
//
// · Solo si el proveedor dice «completado» se apuntan 50 monedas, una sola vez por jugador y partida (clave
//   jugador:partida, guardada en el móvil). Cerrado, omitido, sin vídeo o error: nada, y se puede continuar.
// · Las monedas van a un SALDO DE PRUEBA local (patrullan2_saldo_prueba_v1), el mismo para partidas locales y online.
//   No se suman a perfil.monedas, ni a la cuenta, ni a Supabase: en la versión real el abono lo tiene que hacer el
//   SERVIDOR al recibir la verificación del proveedor (ver docs/anuncios.md), nunca porque el móvil diga que se vio.
(function () {
  "use strict";
  const CLAVE = "patrullan2_saldo_prueba_v1", CANTIDAD = 50;

  // dep: { almacen: {leer(k), escribir(k, v)}, proveedor: {mostrar({id}) → Promise<{estado}>}, nuevoId() }
  function crearPremioVideo(dep) {
    const cargar = () => {
      let e = null;
      try { e = JSON.parse(dep.almacen.leer(CLAVE) || "null"); } catch (err) { e = null; }
      if (!e || typeof e !== "object" || !Number.isInteger(e.saldo) || !e.abonos || typeof e.abonos !== "object") e = { saldo: 0, abonos: {} };
      return e;
    };
    const clave = (jugador, partida) => String(jugador) + ":" + String(partida);
    const enCurso = new Set();

    return {
      CANTIDAD,
      saldo: () => cargar().saldo,
      yaCobrado: (jugador, partida) => !!cargar().abonos[clave(jugador, partida)],
      async ver(jugador, partida) {
        if (!jugador || !partida) return { estado: "sin_partida" };
        const k = clave(jugador, partida);
        if (cargar().abonos[k]) return { estado: "ya_cobrado" };
        if (enCurso.has(k)) return { estado: "en_curso" };     // dos pulsaciones seguidas: un solo vídeo
        enCurso.add(k);
        try {
          let r;
          try { r = await dep.proveedor.mostrar({ id: dep.nuevoId() }); } catch (err) { r = { estado: "error" }; }
          const est = r && r.estado;
          if (est === "completado") {
            const e = cargar();                                 // se vuelve a leer: otra pestaña pudo cobrarlo ya
            if (e.abonos[k]) return { estado: "ya_cobrado" };
            e.abonos[k] = { cantidad: CANTIDAD, t: Date.now() }; e.saldo += CANTIDAD;
            dep.almacen.escribir(CLAVE, JSON.stringify(e));
            return { estado: "abonado", saldo: e.saldo };
          }
          if (est === "no_disponible" || est === "error") return { estado: "no_disponible" };
          return { estado: "sin_premio" };                      // cerrado u omitido
        } finally { enCurso.delete(k); }
      },
    };
  }

  const api = { crearPremioVideo, CLAVE, CANTIDAD };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.PremioVideoLib = api;
})();
