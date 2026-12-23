/* Iniciativa online (Desafío): manos, mazo y descartes a la vista de los dos jugadores.
   Independiente de Iniciativa (local): no aplica reglas, no decide nada y no envía jugadas por su cuenta.
   Solo pinta lo que dicen el servidor y el registro público:
     · get_online_desafio_hand → {own:[ids propios], rival_count, deck_count}. Del rival solo se conoce el número.
     · jugada pública desafio_carta {turn, card, target} → la carta jugada (target) o descartada (sin target).
     · desafio_pasar / desafio_fin → cierre de la ventana.
   Nunca bloquea el avance: las animaciones van aparte y se omiten con movimiento reducido, durante el repaso del
   registro (reconexión), con la pestaña oculta o si falta el DOM. Al acabar el repaso se consulta la mano actual. */
const DesafioOnlineUI = (() => {
  "use strict";
  const RUTA = "assets/cartas/iniciativa/";
  const VIGIA_MS = 400, REINTENTO_MS = 1500;
  let S = null;                                   // sesión: una por partida (estado.online + estado.tok)
  let catalogoMap = null;
  const D = () => (typeof Desafio !== "undefined" ? Desafio : null);
  const q = s => (typeof document !== "undefined" ? document.querySelector(s) : null);
  const esc = s => (typeof escapar === "function" ? escapar(s) : String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";"));
  const espera = ms => new Promise(r => setTimeout(r, ms));
  function carta(id) {
    if (!catalogoMap) { const d = D(); if (!d) return null; catalogoMap = new Map(d.catalogo(true).map(c => [c.id, c])); }
    return typeof id === "string" ? catalogoMap.get(id) || null : null;
  }
  const cuerpo = () => (typeof cuerpoPartida === "function" ? cuerpoPartida() : "municipal");
  const fuerza = p => p && typeof cuerpoDe === "function" ? cuerpoDe(p) : (p && p.cuerpo) || cuerpo();
  const nombre = (c, p) => { const d = D(); return d ? d.nombre(c, fuerza(p)) : c.id; };
  function imagen(c, p) {
    if (c.tipo === "ascenso") return RUTA+"ascenso/"+c.id+".png";
    if (c.tipo === "psico") {
      const n = Number(c.id.split("-")[1]) || 1;
      return typeof Psicos !== "undefined" && Psicos.rutaArte ? Psicos.rutaArte(fuerza(p), n) : "assets/cartas/psicotecnicos/PM/PM_0" + ((n - 1) % 4 + 1) + ".png";
    }
    return RUTA + (c.b ? "preguntas/" + c.b + "-" + c.n : "efectos/" + c.id) + ".webp";
  }
  const cara = (c, p) => '<span class="ini-arte ini-' + (c.b || c.tipo) + '"><img draggable="false" alt="" decoding="async" src="' + esc(imagen(c, p)) + '"></span>';
  const dorso = '<span class="ini-insignia">I</span>';
  const texto = c => c.b ? "Pregunta de este bloque y nivel. Puedes jugarla sobre ti o sobre tu rival. Un fallo o tiempo agotado rompe la racha de quien responde, salvo que un escudo la proteja." : (D()?.efectos[c.tipo]?.texto || "");

  const jugadores = () => (typeof estado !== "undefined" && estado.jugadores) || [];
  const yo = () => jugadores().find(j => !j.remoto) || null;
  const rivales=()=>jugadores().filter(j=>j.remoto); const grupoJugador=p=>p===yo()?"propia":jugadores().length>2?"rival-"+p.id:"rival";
  const vivo = s => !!s && S === s && typeof estado !== "undefined" && estado.online === s.on && estado.activa && estado.tok === s.tok;
  const atrasado = s => { try { return !!((s.on.poniendoAlDia && s.on.poniendoAlDia()) || (s.on.atrasado && s.on.atrasado())); } catch (e) { return false; } };
  const repasando = s => s.replay || atrasado(s);
  const reducida = () => { try { return typeof Anim !== "undefined" && Anim.reducida(); } catch (e) { return false; } };
  const animable = s => vivo(s) && !repasando(s) && !reducida() && !(typeof document !== "undefined" && document.hidden);
  const conectado = n => !!n && n.isConnected !== false;
  const aviso = t => { if (typeof toast === "function") toast(t); };

  // ───────────── montaje y limpieza
  function montar(on) {
    if (!on || !on.desafioOnline || typeof estado === "undefined" || !estado.activa) return false;
    if (S && S.on === on && S.tok === estado.tok) return true;
    limpiar();
    const s = S = {
      on, tok: estado.tok, own: null, rival: null, rivales: null, deck: null, pila: null, enJuego: null,
      pet: 0, aplicada: 0, ventana: null, replay: atrasado({ on }), cadena: Promise.resolve(),
      ocultos: null, reparto: null, mazoExtra: 0, reintento: null, vigia: null
    };
    if (typeof document !== "undefined" && document.body) document.body.classList.add("en-desafio");
    pilas(s);
    s.vigia = setInterval(() => vigilar(s), VIGIA_MS);
    if (s.replay) { pintar(s); return true; }   // reconexión: sin reparto ni consulta hasta acabar el repaso
    if (animable(s)) repartir(s); else pintar(s);
    refrescar(s);
    return true;
  }
  function vigilar(s) {
    if (!vivo(s)) { if (S === s) limpiar(); else clearInterval(s.vigia); return; }
    if(s.modal&&(s.replay||s.modal.turno!==estado.turno||s.modal.ronda!==estado.ronda||s.modal.fase!==estado.fase||!(s.own||[]).includes(s.modal.id)))cerrarDetalle(s,false);
    if (s.replay && !atrasado(s)) { s.replay = false; refrescar(s); }
  }
  function limpiar() {
    const s = S; S = null;
    if (!s) return;
    clearInterval(s.vigia); clearTimeout(s.reintento); cancelarPulso(s); cerrarDetalle(s,false);
    soltarArrastre(s); if(typeof document!=="undefined")document.body?.classList.remove("dol-eligiendo");
    if (typeof document === "undefined") return;
    for (const z of [q("#ini-propia"), q("#ini-otras")]) {
      if (!z || !z.children) continue;
      for (const el of [...z.children]) if (el.dataset && el.dataset.dol) el.remove();
    }
    if (s.nodos) s.nodos.pilas.remove();
    for (const el of [...(document.body?.children || [])]) if (el.dataset && el.dataset.dol === "vuelo") el.remove();
    const caja = q("#iniciativa"); if (caja && caja.dataset && caja.dataset.dol) { caja.replaceChildren(); delete caja.dataset.dol; }
    if (!(typeof estado !== "undefined" && estado.desafio)) document.body?.classList.remove("en-desafio");
  }

  // ───────────── mano (servidor), con protección de carreras
  async function refrescar(s, op = {}) {
    if (!vivo(s) || s.replay || typeof s.on.desafioMano !== "function") return;
    const ord = ++s.pet;
    let m;
    try { m = await s.on.desafioMano(); }
    catch (e) {
      if (vivo(s) && !s.reintento) s.reintento = setTimeout(() => { s.reintento = null; refrescar(s, op); }, REINTENTO_MS);
      return;
    }
    aplicar(s, m, ord, op);
  }
  function valida(m) {
    return !!m && Array.isArray(m.own) && m.own.length <= 3 && m.own.every(id => carta(id)) &&
      Number.isInteger(+m.rival_count) && +m.rival_count >= 0 && Number.isInteger(+m.deck_count) && +m.deck_count >= 0;
  }
  function aplicar(s, m, ord, op = {}) {
    if (!vivo(s) || s.replay || ord <= s.aplicada || !valida(m)) return false;
    s.aplicada = ord;
    const antes = { own: s.own, rival: s.rival, deck: s.deck };
    s.own = m.own.slice(); s.rival = +m.rival_count; s.rivales = m.rivals && typeof m.rivals==="object"?{...m.rivals}:null; s.deck = +m.deck_count;   // del rival: solo el número
    const robo = op.robo != null && antes.deck != null && s.deck < antes.deck ? op.robo : null;
    if (robo != null && animable(s)) {
      const mio = robo === yo()?.id;
      const nuevas = mio ? s.own.filter(id => !(antes.own || []).includes(id)) : [];
      s.ocultos = { ids: new Set(nuevas), rival: mio ? 0 : 1, jugador:robo };
      s.mazoExtra = 1;
      pintar(s);
      const t = Promise.resolve(vuelo(s, "robo", mazoNodo(s), grupo(grupoJugador(jugadores().find(j=>j.id===robo))), null, null)).then(() => {
        if (S !== s) return;
        s.ocultos = null; s.mazoExtra = 0; pintar(s);
      });
      return t;
    }
    pintar(s);
    return true;
  }

  // ───────────── pintado (solo con DOM)
  function grupo(cual) {
    const z = q(cual === "propia" ? "#ini-propia" : "#ini-otras");
    return z && z.children ? [...z.children].find(el => el.dataset && el.dataset.dol === cual) || null : null;
  }
  // Mazo y descartes sobre el tablero (mismo sitio y estilo que en local). Se guardan las referencias en la sesión.
  function pilas(s) {
    const plano = q("#plano");
    if (!plano || !plano.children || typeof document.createElement !== "function") return;
    const previas = [...plano.children].filter(el => el.id === "ini-pilas");
    if (previas.some(el => !(el.dataset && el.dataset.online === "1"))) return;   // las de una partida local: no se tocan
    previas.forEach(el => el.remove());
    const el = document.createElement("div");
    el.id = "ini-pilas"; el.className = "ini-" + cuerpo(); el.dataset.online = "1";
    const mazo = document.createElement("button"); mazo.type = "button"; mazo.id = "ini-mazo";
    const pila = document.createElement("button"); pila.type = "button"; pila.id = "ini-pila";
    mazo.onclick = () => { if (S === s) aviso("Iniciativa · " + (s.deck ?? "?") + " en mazo"); };
    pila.onclick = () => { if (S === s) aviso(s.pila ? "Última carta · " + nombre(carta(s.pila.id), s.pila.p) : "Sin descartes"); };
    el.append(mazo, pila);
    plano.append(el);
    s.nodos = { pilas: el, mazo, pila };
  }
  const mazoNodo = s => s.nodos && s.nodos.mazo;
  const pilaNodo = s => s.nodos && s.nodos.pila;
  function pintar(s) {
    if (!vivo(s) || typeof document === "undefined") return;
    const propia = q("#ini-propia"), otras = q("#ini-otras");
    const pYo = yo();
    if (propia && pYo) { if(s.arrastre)s.repintarMano=true; else zona(propia,"propia",seccionPropia(s,pYo)); }
    if(otras) for(const p of rivales()) zona(otras,grupoJugador(p),seccionRival(s,p));
    tablero(s);
  }
  function zona(z, cual, nueva) {
    const vieja = [...(z.children || [])].find(el => el.dataset && el.dataset.dol === cual);
    if (vieja) vieja.remove();
    z.append(nueva);
  }
  function seccion(cual, p) {
    const el = document.createElement("section");
    el.className = "ini-grupo dol-grupo" + (typeof jugActual === "function" && jugActual() === p ? " de-turno" : "");
    el.dataset.dol = cual;
    el.style.setProperty("--jugador", p.color || "#fff");
    const cab = document.createElement("header");
    cab.innerHTML = "<i></i>" + esc(p.nombre);
    const cartas = document.createElement("div"); cartas.className = "ini-cartas";
    el.append(cab, cartas);
    return [el, cartas, cab];
  }
  function seccionPropia(s, p) {
    const [el, cartas] = seccion("propia", p);
    el.setAttribute("aria-label", "Tu mano de Iniciativa");
    const lista = (s.own || []).filter(id => !(s.ocultos && s.ocultos.ids.has(id))).slice(0, s.reparto ? s.reparto.propia : undefined);
    if (s.own == null || !lista.length) {
      const sin = document.createElement("span"); sin.className = "ini-sin";
      sin.textContent = s.replay && s.own == null ? "Sincronizando…" : s.reparto || s.own == null ? "Repartiendo…" : "Sin cartas";
      cartas.append(sin);
    }
    lista.forEach((id, i) => {
      const c = carta(id), b = document.createElement("button");
      b.type = "button"; b.className = "ini-carta"; b.dataset.indice = String(i); b.dataset.carta = id;
      b.setAttribute("aria-label", "Tu carta · " + nombre(c, p));
      b.innerHTML = cara(c, p);
      b.classList.toggle("dol-elegida", s.ventana?.carta === id);
      b.setAttribute("aria-pressed", String(s.ventana?.carta === id));
      b.onclick = e => { if(b.dolSuprimirClick&&e?.detail!==0){b.dolSuprimirClick=false;return;}b.dolSuprimirClick=false;cancelarPulso(s);tocar(s,id); };
      b.onpointerdown = e => tomarCarta(s,id,b,e);
      cartas.append(b);
    });
    return el;
  }
  function seccionRival(s, p) {
    const [el, cartas, cab] = seccion(grupoJugador(p), p);
    let n = s.rivales ? +(s.rivales[p.uid]||0) : jugadores().length===2?(s.rival||0):0; if(s.ocultos?.jugador===p.id)n-=s.ocultos.rival;
    if (s.reparto) n = s.reparto[grupoJugador(p)]||0;                 // durante el reparto: las que ya han llegado (siempre 3 al final)
    n = Math.max(0, Math.min(n, 12));
    cab.innerHTML = "<i></i>" + esc(p.nombre) + " · " + (s.rival == null && !s.reparto ? "?" : n);
    el.setAttribute("aria-label", "Mano de " + p.nombre + ": " + (s.rival == null ? "desconocida" : n + (n === 1 ? " carta oculta" : " cartas ocultas")));
    if (!n) { const sin = document.createElement("span"); sin.className = "ini-sin"; sin.textContent = s.rival == null ? "…" : "Sin cartas"; cartas.append(sin); }
    for (let i = 0; i < n; i++) {
      const d = document.createElement("span");
      d.className = "ini-carta dol-dorso"; d.setAttribute("aria-hidden", "true"); d.innerHTML = dorso;
      cartas.append(d);
    }
    return el;
  }
  function tablero(s) {
    const mazo = mazoNodo(s), pila = pilaNodo(s);
    if (!mazo || !pila) return;
    const restan = s.deck == null ? null : s.deck + s.mazoExtra;
    mazo.classList.toggle("vacia", restan === 0);
    mazo.innerHTML = restan === 0 ? "Agotado" : dorso + "<b>" + (restan == null ? "…" : restan) + "</b>";
    mazo.setAttribute("aria-label", "Mazo de Iniciativa · " + (restan == null ? "sin datos" : restan));
    const c = s.pila && carta(s.pila.id);
    pila.classList.toggle("vacia", !c);
    pila.innerHTML = c ? cara(c, s.pila.p) : "Descartes";
    pila.setAttribute("aria-label", c ? "Descarte · " + nombre(c, s.pila.p) : "Descartes vacíos");
  }
  function presentar(s, t) {
    const caja = q("#iniciativa");
    if (!caja || !vivo(s)) return;
    caja.dataset.dol = "1";
    caja.innerHTML = t ? '<div class="ini-mensaje" role="status">' + esc(t) + "</div>" : "";
    caja.onclick = null;
  }

  // ───────────── animaciones (no bloquean; se omiten en repaso, movimiento reducido o sin DOM)
  function vuelo(s, tipo, origen, destino, c, p, ms = 490) {
    if (!animable(s) || !conectado(origen) || !conectado(destino) || typeof requestAnimationFrame !== "function") return;
    return new Promise(resolve => {
      const el = document.createElement("div");
      el.className = "ini-vuelo"; el.dataset.vuelo = tipo; el.dataset.dol = "vuelo";
      el.setAttribute("aria-hidden", "true"); document.body.append(el);
      let raf, limite, anverso = null;
      const ultimo = new Map();
      const centro = n => {
        if (conectado(n)) { const r = n.getBoundingClientRect(); ultimo.set(n, [r.left + r.width / 2, r.top + r.height / 2]); }
        return ultimo.get(n) || [0, 0];
      };
      function fin() {
        clearTimeout(limite); cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange", fin); el.remove(); resolve();
      }
      const inicio = performance.now();
      function paso(ahora) {
        if (!vivo(s)) return fin();
        const t = Math.min(1, Math.max(0, (ahora - inicio) / ms)), f = t * t * (3 - 2 * t);
        const [x, y] = centro(origen), [u, v] = centro(destino), arco = Math.sin(Math.PI * f);
        const arriba = !!c && (tipo !== "descarte" || f >= .5);
        if (arriba !== anverso) { anverso = arriba; el.classList.toggle("frente", arriba); el.innerHTML = arriba ? cara(c, p) : dorso; }
        const giro = tipo === "descarte" ? Math.abs(Math.cos(Math.PI * f)) : 1, escala = .52 + arco * .65;
        el.style.transform = "translate3d(" + (x + (u - x) * f) + "px," + (y + (v - y) * f - 44 * arco) + "px,0) translate(-50%,-50%) rotate(" +
          (tipo === "rival" ? 18 : -9) * arco + "deg) scale(" + giro * escala + "," + escala + ")";
        raf = requestAnimationFrame(t === 1 ? fin : paso);
      }
      limite = setTimeout(fin, ms + 140);
      document.addEventListener("visibilitychange", fin);
      paso(inicio);
    });
  }
  // Como en local: 3 rondas, una carta a cada jugador por orden de asiento (la del jugador 0 primero).
  async function repartir(s) {
    s.reparto=Object.fromEntries(jugadores().map(p=>[grupoJugador(p),0]));
    const cuantos=jugadores().length*3; s.mazoExtra=cuantos;
    pintar(s);
    await espera(380);
    for (let k = 0; k < cuantos; k++) {
      if (!vivo(s) || !s.reparto) return;
      const cual = grupoJugador(jugadores()[k%jugadores().length]);
      await vuelo(s, "reparto", mazoNodo(s), grupo(cual), null, null, 210);
      if (!vivo(s) || !s.reparto) return;
      s.reparto[cual]++; s.mazoExtra--;
      pintar(s);
    }
    terminarReparto(s);
  }
  function terminarReparto(s) {
    if (!s.reparto) return;
    s.reparto = null; s.mazoExtra = 0;
    pintar(s);
  }
  // Las jugadas públicas se encadenan para animarse en orden; el estado se fija igual sin animación.
  function encadenar(s, fn) {
    s.cadena = s.cadena.then(() => (vivo(s) ? fn() : null)).catch(() => {});
    return s.cadena;
  }

  // ───────────── eventos del motor
  // kind: "desafio_carta" | "desafio_pasar"; payload público: {turn, card, target}; p: jugador del turno
  function jugada(kind, payload, p) {
    const s = S;
    if (!vivo(s) || !p) return;
    cerrarEleccion(s);
    terminarReparto(s);
    if (kind !== "desafio_carta") { if (!s.replay) presentar(s, p.nombre + " pasa"); return; }
    const c = carta(payload && payload.card);
    if (!c) return;
    const target = payload.target ? jugadores().find(j => j.uid === payload.target) || null : null;
    if (payload.target && !target) return;
    const mio = p === yo();
    const descarte = !target;
    // Reproducir historia sin colas asíncronas ni cambios sobre la mano actual del servidor.
    // La última jugada puede cerrar el repaso antes de que se ejecute una microtarea.
    if (s.replay) {
      if (descarte) s.pila = { id: c.id, p };
      else s.enJuego = { id: c.id, p: target, target };
      pintar(s);
      return;
    }
    presentar(s, descarte ? p.nombre + " descarta · " + nombre(c, p) : p.nombre + " juega " + nombre(c, target) + " · " + (target === p ? "para sí" : "contra " + target.nombre));
    return encadenar(s, async () => {
      const g = grupo(grupoJugador(p));
      const origen = g ? (mio ? [...g.querySelectorAll("[data-carta]")].find(b => b.dataset.carta === c.id) : [...g.querySelectorAll(".dol-dorso")].pop()) || g : null;
      origen?.classList?.add("ini-origen");
      const hud = target && q('#hud .jug[data-id="' + target.id + '"]');
      const destino = descarte ? pilaNodo(s) : (hud || grupo(grupoJugador(target)));
      await vuelo(s, descarte ? "descarte" : target === p ? "propia" : "rival", origen, destino, c, descarte ? p : target);
      if (!vivo(s)) return;
      // la carta ya no está en la mano del que la juega (el servidor la movió en la misma transacción)
      if (mio && s.own) s.own = s.own.filter(id => id !== c.id);
      else if (!mio && s.rival != null) { s.rival=Math.max(0,s.rival-1);if(s.rivales)s.rivales[p.uid]=Math.max(0,(s.rivales[p.uid]||0)-1); }
      if (descarte) s.pila = { id: c.id, p }; else s.enJuego = { id: c.id, p: target, target };
      pintar(s);
      // el que juega roba si queda mazo: se anima cuando el servidor lo confirme (aplicar compara el mazo)
      if (!repasando(s)) refrescar(s, { robo: p.id });
    });
  }
  function fin(turno) {
    const s = S;
    if (!vivo(s)) return;
    cerrarEleccion(s);
    if (s.replay) {
      const j = s.enJuego; s.enJuego = null;
      if (j) s.pila = { id: j.id, p: j.p };
      pintar(s);
      return;
    }
    return encadenar(s, async () => {
      const j = s.enJuego; s.enJuego = null;
      if (j) {
        const hud = q('#hud .jug[data-id="' + j.target.id + '"]');
        await vuelo(s, "a-pila", hud || grupo(grupoJugador(j.target)), pilaNodo(s), carta(j.id), j.p);
        if (!vivo(s)) return;
        s.pila = { id: j.id, p: j.p };
      }
      if(!s.ventana)presentar(s, "");
      pintar(s);
      if (!repasando(s)) refrescar(s);
    });
  }


  // Iniciativa en el tablero: solo la mano propia es interactiva, autoridad siempre del servidor.
  function elegir(p, mano, emitir) {
    const s = S;
    if (!vivo(s) || !p || p.remoto || typeof emitir !== "function" || !valida(mano)) return false;
    terminarReparto(s);
    if (s.replay && !atrasado(s)) s.replay = false;
    soltarArrastre(s); cancelarPulso(s); cerrarDetalle(s,false);
    s.ventana = { p, emitir, carta: null, enviando: false };
    if (typeof cerrarCarta === "function") cerrarCarta();
    document.body?.classList.add("dol-eligiendo");
    aplicar(s, mano, ++s.pet);
    seleccion(s);
    // La iniciativa online conserva el encuadre elegido por el jugador.
    return true;
  }
  function esperar(p) {
    if (!vivo(S) || repasando(S)) return;
    presentar(S, "Iniciativa de " + p.nombre);
  }
  const actividad = () => { try { window.PartidaOnline && window.PartidaOnline.actividad && window.PartidaOnline.actividad(); } catch (_) {} };
  const seleccionable = s => vivo(s) && !!s.ventana && !s.ventana.enviando && !s.replay &&
    (typeof jugActual !== "function" || jugActual() === s.ventana.p);
  function objetivoValido(s,c,j) { if(j&&(j.abandonado||s.on?.abandonado?.(j.uid)))return false;
    const p=s.ventana?.p;
    if(!p||!j?.uid||!D().destinatario(c,p,j))return false;
    if(c.b||c.tipo==="psico")return true;
    return !D().motivo(c,p,j,tableroPartida(),()=>[],puedeAscender);
  }
  function cerrarEleccion(s) {
    soltarArrastre(s); cancelarPulso(s); cerrarDetalle(s,false); s.ventana=null; document.body?.classList.remove("dol-eligiendo");
  }
  function enviar(s,id,uid) {
    if(!seleccionable(s))return;
    const v=s.ventana;
    if(id!==null) {
      const c=carta(id);
      if(!c||!(s.own||[]).includes(id))return;
      if(uid!==null&&!objetivoValido(s,c,jugadores().find(j=>j.uid===uid)))return;
    }
    v.enviando=true; soltarArrastre(s); cancelarPulso(s); cerrarDetalle(s,false); actividad();
    document.body?.classList.remove("dol-eligiendo");
    if(typeof accionBoton==="function")accionBoton("Enviando…",true);
    presentar(s,"Enviando iniciativa…");
    v.emitir(id,uid);
  }
  function botonTray(txt,fn,cl="") {
    const b=document.createElement("button"); b.type="button"; b.className="dol-tray-btn "+cl; b.textContent=txt; b.onclick=fn;
    return b;
  }
  function tray(s,mensaje,botones) {
    const caja=q("#iniciativa"); if(!caja||!vivo(s))return;
    caja.dataset.dol="1"; caja.onclick=null; caja.replaceChildren();
    const label=document.createElement("span"); label.className="dol-tray-label";
    label.setAttribute("role","status"); label.textContent=mensaje;
    caja.append(label,...botones);
    // La bandeja conserva altura; seleccionar/cerrar no modifica cámara manual ni panorámica.
  }
  function seleccion(s) {
    if(!seleccionable(s))return;
    s.ventana.carta=null; pintar(s);
    tray(s,(s.own||[]).length?"Tu iniciativa · Toca o arrastra una carta al tablero":"Tu iniciativa · Sin cartas",[]);
    if(typeof accionBoton==="function")accionBoton("No usar carta",false,()=>enviar(s,null,null));
  }
  function detalle(s,c) {
    if(!seleccionable(s)||!(s.own||[]).includes(c.id))return;
    const p=s.ventana.p;
    s.ventana.carta=c.id; pintar(s);
    const objetivos=jugadores().filter(j=>j.uid&&!j.abandonado&&D().destinatario(c,p,j));
    const botones=objetivos.map(j=>{
      const b=botonTray(j===p?"Jugar para mí":"Jugar contra "+j.nombre,()=>enviar(s,c.id,j.uid),"dol-destinatario");
      b.disabled=!objetivoValido(s,c,j); b.setAttribute("aria-label",nombre(c,j)+" · "+b.textContent);
      return b;
    });
    botones.push(botonTray("Descartar",()=>enviar(s,c.id,null),"dol-descartar"),botonTray("Volver",()=>seleccion(s)));
    tray(s,nombre(c,p)+" · "+texto(c),botones);
    if(typeof accionBoton==="function")accionBoton("No usar carta",false,()=>enviar(s,null,null));
  }
  function tocar(s,id) {
    if(!vivo(s))return;
    const c=carta(id); if(!c)return;
    if((s.own||[]).includes(id)&&!s.replay&&!s.ventana?.enviando){actividad();dialogoDetalle(s,c);}
  }


  // Inspección explícita de una carta propia: nunca se abre automáticamente.
  function cerrarDetalle(s, restaurar=true) {
    const m=s?.modal;if(!m)return;
    s.modal=null; const d=m.el;
    d.onclose=null;d.oncancel=null;d.onclick=null;
    if(d.open&&typeof d.close==="function")d.close();
    d.remove();
    if(restaurar&&vivo(s)){
      const g=grupo("propia"),b=g&&[...g.querySelectorAll("[data-carta]")].find(x=>x.dataset.carta===m.id);
      b?.focus?.();
    }
  }
  function dialogoDetalle(s,c,objetivos=false) {
    if(!vivo(s)||!(s.own||[]).includes(c.id)||s.replay||s.ventana?.enviando)return;
    const p=yo();if(!p)return;
    let m=s.modal;
    if(!m||m.id!==c.id){
      cerrarDetalle(s,false);
      const el=document.createElement("dialog");el.id="dol-dialogo";
      el.setAttribute("aria-labelledby","dol-titulo");
      el.setAttribute("aria-describedby","dol-descripcion");
      m=s.modal={el,id:c.id,turno:estado.turno,ronda:estado.ronda,fase:estado.fase};
      el.oncancel=e=>{e.preventDefault?.();cerrarDetalle(s)};
      el.onclose=()=>cerrarDetalle(s);
      el.onclick=e=>{if(e.target===el)cerrarDetalle(s)};
      document.body.append(el);
    }
    const el=m.el,art=document.createElement("article");
    const h=document.createElement("h2");h.id="dol-titulo";h.textContent=objetivos?"¿A quién se la lanzas?":nombre(c,p);
    const figura=document.createElement("div");figura.className="dol-modal-arte";figura.innerHTML=cara(c,p);
    const desc=document.createElement("p");desc.id="dol-descripcion";desc.textContent=texto(c);
    art.append(h,figura,desc);
    const activo=seleccionable(s),v=s.ventana;
    const valida=()=>vivo(s)&&s.modal===m&&seleccionable(s)&&s.ventana===v&&(s.own||[]).includes(c.id);
    const botones=document.createElement("div");botones.className="dol-modal-botones";
    if(objetivos&&activo){
      jugadores().filter(j=>j.uid&&!j.abandonado&&D().destinatario(c,p,j)).forEach(j=>{
        const b=botonTray(j===p?"Jugar para mí":"Jugar contra "+j.nombre,()=>{if(valida())enviar(s,c.id,j.uid)},"dol-destinatario");
        b.disabled=!objetivoValido(s,c,j);b.setAttribute("aria-label",nombre(c,j)+" · "+b.textContent);botones.append(b);
      });
      botones.append(botonTray("Volver",()=>{if(s.modal===m)dialogoDetalle(s,c)}));
    }else{
      const usar=botonTray("Utilizar esta carta",()=>{if(valida())dialogoDetalle(s,c,true)},"dol-destinatario");
      usar.disabled=!activo||!jugadores().some(j=>objetivoValido(s,c,j));
      botones.append(usar);
      if(activo)botones.append(botonTray("Descartar",()=>{if(valida())enviar(s,c.id,null)},"dol-descartar"));
      if(activo&&c.tipo==="ascenso"&&!objetivoValido(s,c,p)){const nota=document.createElement("p");nota.textContent="No reúnes los méritos exigidos o ya tienes el máximo rango.";art.append(nota);}
      if(!activo){const nota=document.createElement("p");nota.textContent="Puedes verla, pero solo utilizarla en tu turno de Iniciativa.";art.append(nota);}
    }
    botones.append(botonTray("No utilizar",()=>cerrarDetalle(s)));
    art.append(botones);el.replaceChildren();el.append(art);
    if(!el.open){
      if(typeof el.showModal==="function")el.showModal();
      else el.setAttribute("open","");
    }
    const primero=[...botones.children].find(b=>!b.disabled);
    primero?.focus?.();
  }

  // Arrastre táctil/ratón opcional: centro del tablero abre destinos; HUD destino confirma.
  function soltarArrastre(s) {
    const a=s?.arrastre; if(!a)return;
    s.arrastre=null;
    a.el.onpointermove=a.el.onpointerup=a.el.onpointercancel=a.el.onlostpointercapture=null;
    if(a.el.hasPointerCapture?.(a.id))a.el.releasePointerCapture(a.id);
    a.el.classList.remove("ini-origen"); a.ghost?.remove(); a.centro?.remove();
    if(s.repintarMano){s.repintarMano=false;pintar(s);}
  }
  const dentro=(ev,el)=>{
    if(!el?.getBoundingClientRect)return false;
    const r=el.getBoundingClientRect();
    return r.width>0&&r.height>0&&ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom;
  };

  function cancelarPulso(s){if(s?.pulso){clearTimeout(s.pulso.timer);s.pulso=null;}}
  function pulsoPendiente(s,id){
    cancelarPulso(s);const p={id,turno:estado.turno,ronda:estado.ronda,fase:estado.fase};s.pulso=p;
    p.timer=setTimeout(()=>{if(S!==s||s.pulso!==p)return;s.pulso=null;
      if(vivo(s)&&!s.modal&&!s.replay&&p.turno===estado.turno&&p.ronda===estado.ronda&&p.fase===estado.fase&&(s.own||[]).includes(id))tocar(s,id);
    },320);
  }
  function tomarCarta(s,id,el,e) {
    cancelarPulso(s);el.dolSuprimirClick=false; // un nuevo pulso nunca hereda la supresión del anterior
    if(!vivo(s)||s.replay||s.modal||s.arrastre||s.ventana?.enviando||e.button!==0||e.isPrimary===false)return;
    const c=carta(id);if(!c||!(s.own||[]).includes(id))return;
    const umbral=e.pointerType==="touch"?14:e.pointerType==="pen"?10:7;
    const a={el,id:e.pointerId,x:e.clientX,y:e.clientY,ghost:null,centro:null,dist:0,umbral};
    s.arrastre=a;el.setPointerCapture?.(a.id);
    el.onpointermove=ev=>{
      if(ev.pointerId!==a.id)return;
      if(!vivo(s)||s.replay||s.modal)return soltarArrastre(s);
      a.dist=Math.max(a.dist,Math.hypot(ev.clientX-a.x,ev.clientY-a.y));
      if(a.dist<a.umbral||!seleccionable(s))return;
      if(!a.ghost){
        el.classList.add("ini-origen");a.centro=document.createElement("div");a.centro.id="ini-destino";
        a.centro.textContent="Suelta en el tablero o sobre un jugador";a.centro.setAttribute("aria-hidden","true");
        a.centro.style.top="46%";a.centro.style.left="50%";
        a.ghost=document.createElement("div");a.ghost.id="ini-fantasma";a.ghost.innerHTML=el.innerHTML;
        document.body.append(a.centro,a.ghost);
      }
      a.ghost.style.transform="translate("+ev.clientX+"px,"+ev.clientY+"px) translate(-50%,-55%) rotate(5deg)";
      const sobreJugador=jugadores().some(j=>objetivoValido(s,c,j)&&dentro(ev,q('#hud .jug[data-id="'+j.id+'"]')));
      a.centro.classList.toggle("dentro",sobreJugador||dentro(ev,a.centro));
    };
    el.onpointerup=ev=>{
      if(ev.pointerId!==a.id)return;
      const movido=!!a.ghost,habilitado=seleccionable(s);
      const target=movido&&habilitado?jugadores().find(j=>objetivoValido(s,c,j)&&dentro(ev,q('#hud .jug[data-id="'+j.id+'"]'))):null;
      const centro=movido&&habilitado&&dentro(ev,a.centro);
      a.dist=Math.max(a.dist,Math.hypot(ev.clientX-a.x,ev.clientY-a.y));
      const pulso=!movido&&a.dist<a.umbral&&vivo(s)&&!s.replay&&(s.own||[]).includes(id);
      el.dolSuprimirClick=!pulso; // solo el click sintético de un arrastre de este mismo nodo
      soltarArrastre(s);
      if(target)enviar(s,id,target.uid);
      else if(centro)detalle(s,c);
      // El click nativo debe ocurrir ANTES de abrir un diálogo. Si se pierde por un movimiento pequeño,
      // una consulta diferida abre el detalle sin aprovechar ni redirigir ese click a sus botones.
      else if(pulso)pulsoPendiente(s,id);
    };
    el.onpointercancel=el.onlostpointercapture=()=>soltarArrastre(s);
  }


  return {
    montar, limpiar, elegir, esperar, fin,
    carta: jugada,
    // para pruebas y diagnóstico: nunca incluye cartas del rival (no se conocen)
    _estado: () => S && { own: S.own && S.own.slice(), rival: S.rival, deck: S.deck, pila: S.pila && S.pila.id, enJuego: S.enJuego && S.enJuego.id,
      replay: S.replay, ventana: !!S.ventana, peticiones: S.pet },
    _refrescar: () => (S ? refrescar(S) : null),
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = DesafioOnlineUI;
