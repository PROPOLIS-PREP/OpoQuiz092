// Cupo diario de partidas con anuncios recompensados (v2). SOLO DESARROLLO: index.html lo usa con el interruptor CUPO
// encendido (localhost y ?dev_cupo=1). Apagado, se juega sin límite como siempre.
//
// Reglas (Alberto, 2026-12-03): 3 partidas gratis al día, en local y online (un único contador en este dispositivo).
// Agotadas, cada vídeo COMPLETADO desbloquea 3 más, sin límite de bloques. Cerrar u omitir un vídeo disponible no da nada.
// Si no se puede servir ningún vídeo, se ofrece un desbloqueo gratis explícito (no se finge que se ha visto nada).
// Sin banners. El día es la fecha local del dispositivo, como los retos diarios. Cada premio tiene un id y se aplica una
// sola vez aunque el proveedor avise dos veces o la app se reinicie.
//
// PROVEEDOR: solo el SIMULADOR de abajo. No se carga ningún SDK ni red de anuncios ni ids reales (decisión pendiente:
// proveedor real, anuncios de prueba oficiales y consentimiento).
(function () {
  "use strict";
  const GRATIS = 3, BLOQUE = 3, CLAVE = "patrullan2_cupo_v1";

  // dep: { almacen: {leer(k), escribir(k, v)}, hoy() → "AAAA-MM-DD", proveedor: {mostrar({id}) → Promise<{estado}>}, nuevoId() }
  // estado del proveedor: "completado" | "cerrado" | "omitido" | "no_disponible" | "error"
  function crearCupo(dep) {
    let e = null;
    const vacio = () => ({ fecha: dep.hoy(), jugadas: 0, extra: 0, premios: [], ofertaGratis: null, online: [] });
    function cargar() {
      if (!e) { try { e = JSON.parse(dep.almacen.leer(CLAVE) || "null"); } catch (err) { e = null; } }
      if (!e || typeof e !== "object" || e.fecha !== dep.hoy() || !Array.isArray(e.premios)) e = vacio();   // día nuevo
      return e;
    }
    const guardar = () => dep.almacen.escribir(CLAVE, JSON.stringify(e));
    const restantes = () => { cargar(); return Math.max(0, GRATIS + e.extra - e.jugadas); };

    function premiar(id) {
      cargar();
      if (!id || e.premios.includes(id)) return false;   // nunca dos veces el mismo premio
      e.premios.push(id); e.extra += BLOQUE; e.ofertaGratis = null; guardar();
      return true;
    }

    return {
      restantes,
      puedeJugar: () => restantes() > 0,
      // al empezar una partida: false si no queda cupo (no empieza)
      consumir() { if (restantes() <= 0) return false; e.jugadas++; guardar(); return true; },
      // una partida online que ya ha empezado se cuenta siempre (el rival ya está dentro), una sola vez por partida
      // aunque se vuelva a entrar en ella (recarga, volver al tablero)
      contar(idPartida) {
        cargar(); if (!Array.isArray(e.online)) e.online = [];
        if (idPartida && e.online.includes(idPartida)) return false;
        if (idPartida) e.online.push(idPartida);
        e.jugadas++; guardar(); return true;
      },
      // vídeo recompensado: solo cuando no queda cupo
      async verVideo() {
        if (restantes() > 0) return { estado: "aun_quedan" };
        const id = dep.nuevoId();
        let r;
        try { r = await dep.proveedor.mostrar({ id }); } catch (err) { r = { estado: "error" }; }
        const est = r && r.estado;
        if (est === "completado") return { estado: premiar(id) ? "desbloqueado" : "ya_aplicado" };
        if (est === "no_disponible" || est === "error") {
          cargar(); e.ofertaGratis = { id: "gratis-" + id }; guardar();
          return { estado: "no_disponible" };                // la interfaz ofrece el desbloqueo gratis, explícito
        }
        return { estado: "sin_premio" };                     // cerrado u omitido: nada
      },
      // desbloqueo gratis: solo si el último intento no pudo servir un vídeo
      desbloquearGratis() {
        cargar();
        if (restantes() > 0 || !e.ofertaGratis) return false;
        return premiar(e.ofertaGratis.id);
      },
      hayOfertaGratis: () => { cargar(); return !!e.ofertaGratis && restantes() === 0; },
      estado: () => JSON.parse(JSON.stringify(cargar())),
    };
  }

  // ───────────────────────────── Simulador de anuncios (sin red, sin SDK, sin ids)
  // Enseña un aviso «ANUNCIO SIMULADO» con una cuenta atrás. Llegar a 0 = completado; «Cerrar» antes = cerrado;
  // «Saltar» = omitido. dev.disponible = false simula que no hay ningún vídeo que servir.
  function crearSimulador(dev) {
    dev = dev || {};
    return {
      mostrar({ id }) {
        if (dev.disponible === false) return Promise.resolve({ estado: "no_disponible" });
        return new Promise(fin => {
          const s = dev.segundos || 5;
          const v = document.createElement("div");
          v.id = "anuncio-simulado"; v.setAttribute("role", "dialog"); v.setAttribute("aria-modal", "true");
          v.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font:600 16px system-ui,sans-serif;text-align:center;padding:16px";
          v.innerHTML = `<b style="font-size:20px">ANUNCIO SIMULADO</b><span>Prueba de desarrollo: no es un anuncio real.</span>
            <span id="anuncio-cuenta">Termina en ${s} s</span>
            <span><button type="button" id="anuncio-saltar" class="btn sec peq">Saltar</button> <button type="button" id="anuncio-cerrar" class="btn sec peq">Cerrar</button></span>`;
          document.body.appendChild(v);
          let quedan = s, hecho = false;
          const acabar = estado => { if (hecho) return; hecho = true; clearInterval(t); v.remove(); fin({ estado, id }); };
          const t = setInterval(() => { quedan--; const c = v.querySelector("#anuncio-cuenta"); if (c) c.textContent = `Termina en ${quedan} s`; if (quedan <= 0) acabar("completado"); }, 1000);
          v.querySelector("#anuncio-saltar").onclick = () => acabar("omitido");
          v.querySelector("#anuncio-cerrar").onclick = () => acabar("cerrado");
        });
      },
    };
  }

  const api = { crearCupo, crearSimulador, GRATIS, BLOQUE, CLAVE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.CupoPartidasLib = api;
})();
