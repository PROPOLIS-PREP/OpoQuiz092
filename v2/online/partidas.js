// Partidas online de Patrullan2 (v2, subfases 3a y 3c): lobby 1 contra 1 por código de 5 letras.
// Crear partida para un amigo, unirse con código, sala de espera en tiempo real, salir y lista de mis partidas.
// 3c: el anfitrión empieza (start_match) cuando el rival está en la sala y es su amigo; los dos entran en la
// partida (online/partida.js). Quien está mirando la sala cuando empieza entra solo; si no, con «Entrar».
// Solo usa RPCs existentes: create_match, join_match, leave_match y start_match. Lee matches, match_players,
// friendships y profiles (RLS: cada uno solo ve sus partidas y sus amistades).
//
// Reglas que controla SOLO la app (pendientes de backend, ver docs/backend-v2.md):
//   · máximo 3 partidas simultáneas por jugador (en sala de espera o en curso);
//   · solo se crean partidas para jugar contra un amigo;
//   · las salas de espera de más de 30 minutos se cierran (cada jugador sale al abrir la lista).
(function () {
  "use strict";

  // ───────────────────────────── Utilidades puras (se prueban con Node)
  const LIMITE = 3;
  const CADUCA_MS = 30 * 60 * 1000;
  const TURNOS = [5, 10, 15];
  const TURNOS_DEFECTO = 10; const JUGADORES=[2,3,4]; const jugadoresValidos=(n,habilitado)=>habilitado&&JUGADORES.includes(+n)?+n:2; const salaCompleta=(m,js)=>!!m&&js.length===m.max_players&&js.length>=2&&js.length<=4&&(m.max_players<=2||js.every(j=>j.online_multi_v1===true&&j.fuerzas_v1===true&&j.psico_action_v1===true));
  const RE_CODIGO = /^[A-HJKMNP-Z2-9]{5}$/;

  const normalizarCodigo = c => String(c || "").replace(/\s+/g, "").toUpperCase();
  const codigoValido = c => RE_CODIGO.test(normalizarCodigo(c));
  const turnosValidos = t => TURNOS.includes(+t) ? +t : TURNOS_DEFECTO;
  const caducada = (m, ahora) => m.status === "lobby" && ahora - Date.parse(m.created_at) > CADUCA_MS;

  // Reparte mis partidas: las que cuentan (sala de espera vigente o en curso) y las salas caducadas.
  function repartir(partidas, ahora) {
    const activas = [], caducadas = [];
    for (const m of partidas || []) {
      if (m.status === "lobby" && caducada(m, ahora)) caducadas.push(m);
      else if (m.status === "lobby" || m.status === "in_progress") activas.push(m);
    }
    return { activas, caducadas, lleno: activas.length >= LIMITE };
  }
  // ¿Puedo entrar en otra partida? (si ya estoy en ella, sí: join_match devuelve la misma)
  const puedoEntrar = (activas, matchId) => activas.length < LIMITE || activas.some(m => m.id === matchId);

  function minutosRestantes(m, ahora) {
    return Math.max(0, Math.ceil((Date.parse(m.created_at) + CADUCA_MS - ahora) / 60000));
  }

  const util = { LIMITE, CADUCA_MS, TURNOS, TURNOS_DEFECTO, normalizarCodigo, codigoValido, turnosValidos, caducada, repartir, puedoEntrar, minutosRestantes, jugadoresValidos, salaCompleta };
  if (typeof module !== "undefined" && module.exports) { module.exports = util; return; }

  // ───────────────────────────── Estado
  const st = {
    sb: null, yo: null, cont: null, canal: null, reloj: null,
    partidas: [], jugadores: {}, perfiles: {}, amigos: new Set(),
    cargado: false, cargando: false,
    vista: "lista",            // "lista" | "crear" | "unirse" | "sala"
    desafioDisponible:false, multiDisponible:false, maxJugadores:2, variante:"classic",
    sala: null,                // id de la partida abierta
    turnos: TURNOS_DEFECTO, codigo: "",
    confirmar: false,          // confirmación de «Abandonar» en una partida en curso
    jugadoresSala: null,       // quién estaba en la sala abierta (para avisar si el rival se va)
    avisados: new Set(),       // un aviso por sala y rival
    msg: "", msgTipo: "", ocupado: false,
  };
  let temporizador = null;
  const LS_PARA = "patrullan2_partida_para"; // { match_id: id del amigo invitado } (solo para mostrar «para X»)
  const leerPara = () => { try { return JSON.parse(localStorage.getItem(LS_PARA) || "{}"); } catch (e) { return {}; } };

  const esc = s => window.CuentaOnline.util.esc(s);
  const traducir = e => window.CuentaOnline.util.traducirError(e);
  const mensajeError = e => (e && e.code === "P0001" && e.message) ? e.message.replace(/\.?$/, ".") : traducir(e);
  const aviso = (t, tipo) => { st.msg = t || ""; st.msgTipo = tipo || "error"; };
  const rpc = async (f, args) => { const { data, error } = await st.sb.rpc(f, args); if (error) throw error; return data; };

  async function cargar() {
    if (!st.sb || !st.yo) return;
    st.cargando = true;
    try {
      const { data: ms, error } = await st.sb.from("matches")
        .select("id, code, host_id, status, mode, max_players, turns, created_at, started_at")
        .in("status", ["lobby", "in_progress"]).order("created_at", { ascending: false });
      if (error) throw error;
      const r = repartir(ms, Date.now());
      // salas de espera de más de 30 minutos: salgo de ellas (cuando salen todos, la sala se borra)
      for (const m of r.caducadas) { try { await rpc("leave_match", { p_match: m.id }); } catch (e) { /* se reintentará */ } }
      st.partidas = r.activas;
      const ids = st.partidas.map(m => m.id);
      st.jugadores = {};
      if (ids.length) {
        const { data: js, error: e2 } = await st.sb.from("match_players").select("match_id, user_id, seat, forfeited"+(st.partidas.some(m=>m.max_players>2)?", online_multi_v1, fuerzas_v1, psico_action_v1":"")).in("match_id", ids).order("seat");
        if (e2) throw e2;
        (js || []).forEach(j => (st.jugadores[j.match_id] = st.jugadores[j.match_id] || []).push(j));
        st.partidas=st.partidas.filter(m=>!(st.jugadores[m.id]||[]).some(j=>j.user_id===st.yo&&j.forfeited));
      }
      const { data: fs, error: e3 } = await st.sb.from("friendships").select("requester_id, addressee_id").eq("status", "accepted");
      if (e3) throw e3;
      st.amigos = new Set((fs || []).map(f => f.requester_id === st.yo ? f.addressee_id : f.requester_id));
      const faltan = [...new Set([...st.amigos, ...Object.values(st.jugadores).flat().map(j => j.user_id)])].filter(id => id && !st.perfiles[id]);
      if (faltan.length) {
        const { data: ps, error: e4 } = await st.sb.from("profiles").select("id, username").in("id", faltan);
        if (e4) throw e4;
        (ps || []).forEach(p => { st.perfiles[p.id] = p; });
        // sin perfil: la cuenta se ha borrado
        faltan.forEach(id => { if (!st.perfiles[id]) st.perfiles[id] = { id, username: null, eliminada: true }; });
      }
      const abierta = st.vista === "sala" && st.partidas.find(m => m.id === st.sala);
      if (abierta && abierta.status === "in_progress" && st.estadoSala === "lobby" && !st.entrando) {
        st.entrando = true; setTimeout(() => entrarPartida(abierta.id), 0);
      }
      st.estadoSala = abierta ? abierta.status : null;
      // el rival sale de la sala de espera: ventana «Tu rival ha abandonado la sala», una vez por sala y rival
      if (abierta && abierta.status === "lobby") {
        const ids = (st.jugadores[abierta.id] || []).map(j => j.user_id);
        const antes = st.jugadoresSala && st.jugadoresSala.id === abierta.id ? st.jugadoresSala.ids : [];
        const ido = antes.find(u => u !== st.yo && !ids.includes(u));
        if (ido && !st.avisados.has(abierta.id + ":" + ido)) { st.avisados.add(abierta.id + ":" + ido); avisarSalidaSala(nombre(ido)); }
        st.jugadoresSala = { id: abierta.id, ids };
      } else st.jugadoresSala = null;
      if (st.vista === "sala" && !st.partidas.some(m => m.id === st.sala)) {
        st.vista = "lista"; st.sala = null;
        if (!st.msg) aviso("La sala ya no existe: se cerró o saliste de ella.", "ok");
      }
      st.cargado = true;
    } catch (e) { aviso(mensajeError(e)); }
    st.cargando = false;
    pintarSiVisible();
  }
  function recargarPronto() { clearTimeout(temporizador); temporizador = setTimeout(cargar, 250); }

  function montar(sb, yo) {
    if (st.yo === yo && st.canal) return;
    desmontar();
    Object.assign(st, { sb, yo, partidas: [], jugadores: {}, perfiles: {}, amigos: new Set(), cargado: false, vista: "lista", sala: null, msg: "", confirmar: false, jugadoresSala: null, avisados: new Set() });
    // Realtime: cualquier cambio en mis partidas o en sus jugadores recarga la lista (los DELETE llegan sin filtrar).
    st.canal = sb.channel("partidas-" + yo)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches" }, recargarPronto)
      .on("postgres_changes", { event: "*", schema: "public", table: "match_players" }, recargarPronto)
      .subscribe();
    // respaldo por si se pierde algún aviso, y para cerrar salas caducadas y actualizar los minutos
    st.reloj = setInterval(() => { if (st.cont && document.body.contains(st.cont) && !st.cont.closest(".oculto")) cargar(); }, 15000);
    cargar();
  }
  function desmontar() {
    clearTimeout(temporizador); clearInterval(st.reloj); st.reloj = null;
    if (st.canal && st.sb) { try { st.sb.removeChannel(st.canal); } catch (e) { /* sin conexión */ } }
    st.canal = null; st.yo = null; st.cont = null;
  }

  // ───────────────────────────── Vistas
  // user_id vacío (cuenta borrada) o sin perfil: «Cuenta eliminada»
  const ELIMINADA = "Cuenta eliminada";
  const nombre = id => !id || (st.perfiles[id] && st.perfiles[id].eliminada) ? ELIMINADA : (st.perfiles[id] && st.perfiles[id].username) || "…";
  const dis = () => st.ocupado ? " disabled" : "";
  const htmlMsg = () => st.msg ? `<div class="cuenta-msg ${st.msgTipo}" role="${st.msgTipo === "error" ? "alert" : "status"}">${esc(st.msg)}</div>` : "";
  const boton = (pa, txt, color, id = "", extra = "") => `<button class="btn ${color} peq" data-pa="${pa}" data-id="${esc(id)}"${extra}${dis()}>${txt}</button>`;

  function vistaLista() {
    const n = st.partidas.length, lleno = n >= LIMITE;
    const filas = st.partidas.map(m => {
      const js = st.jugadores[m.id] || [], rivales = js.filter(j => j.user_id !== st.yo), rival=rivales[0], para = leerPara()[m.id];
      const quien = rivales.length>1 ? "con "+rivales.map(j=>"<b>"+esc(nombre(j.user_id))+"</b>").join(", ") : rival ? `contra <b>${esc(nombre(rival.user_id))}</b>` : para ? `esperando a <b>${esc(nombre(para))}</b>` : "esperando rival";
      const estado = m.status === "lobby" ? `Sala de espera · ${minutosRestantes(m, Date.now())} min` : "En curso";
      return `<li><span><b class="partida-cod">${esc(m.code)}</b> ${quien}<br><span class="cuenta-letra">${estado} · ${m.turns} turnos</span></span>
        <span class="amigo-acc">${m.status === "in_progress" ? boton("entrar", "Entrar", "verde", m.id) : ""}${boton("abrir", m.status === "in_progress" ? "Ver" : "Abrir", "azul", m.id)}</span></li>`;
    }).join("");
    return `
<div class="tarjeta">
  <h3 class="amigos-tit">Mis partidas <span>${n}/${LIMITE}</span></h3>
  ${n ? `<ul class="amigos-lista">${filas}</ul>` : `<p class="cuenta-letra">No tienes partidas online. Crea una para un amigo o únete con el código que te pase.</p>`}
  ${lleno ? `<p class="cuenta-letra">Has llegado al máximo de ${LIMITE} partidas a la vez. Sal de alguna para crear o unirte a otra.</p>` : ""}
  ${htmlMsg()}
  <div class="cuenta-botones">${boton("vista", "Crear partida", "verde", "crear", lleno ? " disabled" : "")}${boton("vista", "Unirme con código", "azul", "unirse", lleno ? " disabled" : "")}</div>
</div>
<p class="nota">Partidas de 2 a 4 jugadores (piloto) · modo «Por puntos». Las salas de espera se cierran a los 30 minutos.</p>`;
  }

  function vistaCrear() {
    if (!st.amigos.size) return `<div class="tarjeta"><h3 style="margin:0 0 6px">Crear partida</h3>
      <p>Para crear una partida necesitas al menos un amigo online. Añádelo en la pestaña «Amigos».</p>
      <div class="cuenta-botones"><button class="btn azul peq" data-act="ir" data-id="amigos">Ir a Amigos</button>${boton("vista", "Volver", "sec", "lista")}</div></div>`;
    return `<div class="tarjeta">
  <h3 style="margin:0 0 6px">Crear partida</h3>
  <form class="cuenta-form" data-pa-form="crear" novalidate>

    <span>Jugadores</span><div class="ops-sel pa-jugadores" role="group" aria-label="Jugadores">${(st.multiDisponible?JUGADORES:[2]).map(n=>`<button type="button" class="sel${n===st.maxJugadores?" on":""}" data-pa="jugadores" data-id="${n}" aria-pressed="${n===st.maxJugadores}"${dis()}>${n}</button>`).join("")}</div><span>Turnos</span>
    <div class="ops-sel pa-turnos" role="group" aria-label="Número de turnos">${TURNOS.map(t => `<button type="button" class="sel${t === st.turnos ? " on" : ""}" data-pa="turnos" data-id="${t}" aria-pressed="${t === st.turnos}">${t}</button>`).join("")}</div>
    ${st.desafioDisponible ? `<span>Modo</span><div class="ops-sel pa-modos" role="group" aria-label="Modo de juego">${[["classic","Clásico"],["challenge","Desafío"]].map(([id,label]) => `<button type="button" class="sel${id === st.variante ? " on" : ""}" data-pa="variante" data-id="${id}" aria-pressed="${id === st.variante}"${dis()}>${label}</button>`).join("")}</div>` : ""}
    <span class="cuenta-letra">Al crearla verás un código de 5 letras para compartir con los otros jugadores.</span>
    ${htmlMsg()}
    <div class="cuenta-botones"><button class="btn verde peq" type="submit"${dis()}>${st.ocupado ? "Creando…" : "Crear y ver código"}</button>${boton("vista", "Cancelar", "sec", "lista")}</div>
  </form>
</div>`;
  }

  function vistaUnirse() {
    return `<div class="tarjeta">
  <h3 style="margin:0 0 6px">Unirme a una partida</h3>
  <form class="cuenta-form" data-pa-form="unirse" novalidate>
    <label for="pa-codigo">Código de la partida</label>
    <input id="pa-codigo" class="pa-codigo-in" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(st.codigo)}" placeholder="ABCDE">
    <span class="cuenta-letra">5 letras o números (sin I, L, O, 0 ni 1).</span>
    ${htmlMsg()}
    <div class="cuenta-botones"><button class="btn verde peq" type="submit"${dis()}>${st.ocupado ? "Entrando…" : "Unirme"}</button>${boton("vista", "Cancelar", "sec", "lista")}</div>
  </form>
</div>`;
  }

  function vistaSala() {
    const m = st.partidas.find(x => x.id === st.sala);
    if (!m) return vistaLista();
    const js = st.jugadores[m.id] || [], soyHost = m.host_id === st.yo, para = leerPara()[m.id];
    const filas = js.map(j => {
      const yo = j.user_id === st.yo, amigo = st.amigos.has(j.user_id);
      const marca = yo ? "tú" : amigo ? `${window.Simbolos?.svg("bien",16)||""} amigo` : `${window.Simbolos?.svg("aviso",16)||""} no es tu amigo`;
      return `<li><span><b>${esc(nombre(j.user_id))}</b>${j.user_id === m.host_id ? " · anfitrión" : ""}</span><span class="cuenta-letra">${marca}</span></li>`;
    }).join("");
    const extrano = soyHost&&js.some(j => j.user_id !== st.yo && !st.amigos.has(j.user_id));
    const rivalSala = js.find(j => j.user_id !== st.yo);
    const puedeEmpezar = soyHost && salaCompleta(m,js) && js.every(j=>j.user_id===st.yo||st.amigos.has(j.user_id));   /* solo en la app (ver docs) */
    if (m.status === "in_progress") return `<div class="tarjeta">
  <h3 style="margin:0 0 6px">Partida ${esc(m.code)} · en curso</h3>
  <ul class="amigos-lista">${filas}</ul>
  ${htmlMsg()}
  <div class="cuenta-botones">${boton("entrar", "Entrar en la partida", "verde", m.id)}</div>
  <div class="cuenta-botones">${st.confirmar
      ? `${boton("abandonar", "Sí, abandonar (pierdes la partida)", "rojo", m.id)}${boton("noabandonar", "Cancelar", "sec")}`
      : `${boton("pedirabandono", "Abandonar", "rojo")}`}${boton("vista", "Volver a la lista", "sec", "lista")}</div>
</div>`;
    return `<div class="tarjeta">
  <h3 style="margin:0 0 6px">Sala de espera</h3>
  <p class="centrar" style="margin:0 0 4px">Código de la partida</p>
  <p class="centrar" style="margin:0 0 6px"><span class="codigo">${esc(m.code)}</span></p>
  <p class="cuenta-letra centrar">${soyHost && para ? `Pásaselo a <b>${esc(nombre(para))}</b> para que se una.` : soyHost ? "Pásaselo a tu amigo para que se una." : "Esperando a que el anfitrión empiece."}
    ${m.turns} turnos · se cierra en ${minutosRestantes(m, Date.now())} min.</p>
  <h3 class="amigos-tit">Jugadores <span>${js.length}/${m.max_players}</span></h3>
  <ul class="amigos-lista">${filas}</ul>
  ${extrano ? `<p class="cuenta-msg error">En la sala hay alguien que no está en tu lista de amigos.${soyHost ? " Sal de la sala y crea otra si no lo conoces." : ""}</p>` : ""}
  ${htmlMsg()}
  <div class="cuenta-botones">${soyHost ? boton("empezar", "Empezar", "verde", m.id, puedeEmpezar ? "" : " disabled") : ""}${boton("salir", "Salir de la sala", "rojo", m.id)}</div>
  ${soyHost && !puedeEmpezar ? `<p class="cuenta-letra centrar">${js.length < m.max_players ? "«Empezar» se activa al completar las plazas." : js.some(j=>j.user_id!==st.yo&&!st.amigos.has(j.user_id))?"Todos los invitados deben estar en tu lista de amigos.":"Esperando que todos registren la versión compatible."}</p>` : ""}
  <div class="cuenta-botones">${boton("vista", "Volver a la lista", "sec", "lista")}</div>
</div>`;
  }

  function pintar(cont) {
    st.cont = cont;
    if (!st.cargado) { cont.innerHTML = `<div class="tarjeta centrar">${st.cargando || !st.msg ? "Cargando tus partidas…" : htmlMsg() + boton("recargar", "Reintentar", "azul")}</div>`; return; }
    cont.innerHTML = { lista: vistaLista, crear: vistaCrear, unirse: vistaUnirse, sala: vistaSala }[st.vista]();
  }
  function pintarSiVisible() {
    if (st.cont && document.body.contains(st.cont) && !st.cont.closest(".oculto")) pintar(st.cont);
  }

  // ───────────────────────────── Acciones
  async function ejecutar(fn) {
    if (st.ocupado) return;
    st.ocupado = true; aviso(""); pintarSiVisible();
    try { await fn(); } catch (e) { aviso(mensajeError(e)); }
    st.ocupado = false; await cargar();
  }

  // Fuerza del perfil al crear/unirse; queda congelada en el servidor al empezar.
  const fuerzaActual = () => window.FuerzaOnline?.fuerza ? window.FuerzaOnline.fuerza() : "municipal";
  async function fuerzaPermitida() {
    if (!window.FuerzaOnline) return true;
    if (window.FuerzaOnline.comprobar ? await window.FuerzaOnline.comprobar(st.sb) : window.FuerzaOnline.permitido()) return true;
    window.FuerzaOnline.avisar(); return false;
  }
  async function estadoReal(matchId) {
    const { data,error } = await st.sb.from("matches").select("status").eq("id",matchId);
    if(error) throw error;
    return data?.[0]?.status || null;
  }
  async function fijarFuerza(matchId) {
    if(await estadoReal(matchId)!=="lobby") return; // reentrada: no cambia la fuerza ni abandona partida iniciada
    const { data,error }=await st.sb.from("match_players").select("*").eq("match_id",matchId).eq("user_id",st.yo);
    if(error)throw error;
    const fila=data?.[0],ya=!!fila?.fuerzas_v1;
    if(ya&&fila.ficha_online)return; // instantánea ya congelada, no depende del perfil actual
    const f=ya?(fila.fuerza||"municipal"):fuerzaActual();
    const ficha=typeof window.fichaOnlineEquipada==="function"?window.fichaOnlineEquipada(f):null;
    try {
      if(ficha) {
        try { await rpc("set_match_fuerza_ficha", {p_match:matchId,p_fuerza:f,p_ficha:ficha}); return; }
        catch(e) { if(!["PGRST202","42883"].includes(e?.code))throw e; } // servidor anterior
      }
      if(!ya)await rpc("set_match_fuerza", {p_match:matchId,p_fuerza:f});
    }
    catch(e) {
      if(f==="municipal"&&["PGRST202","42883"].includes(e?.code))return; // servidor anterior
      const stReal=await estadoReal(matchId).catch(()=>null);
      if(stReal==="in_progress")return; // el anfitrión empezó entre consulta y RPC
      if(stReal==="lobby")try{await rpc("leave_match",{p_match:matchId})}catch(e2){}
      throw e;
    }
  }

  async function habilitarPsico(matchId) {
    try { await rpc("enable_psico_action_v1", {p_match:matchId}); }
    catch (e) { if (!["PGRST202","42883"].includes(e?.code)) console.warn("Capacidad de psicotécnicos no registrada en la sala"); }
  }

  async function habilitarAscenso(matchId) {
    try { if(await estadoReal(matchId)==="lobby")await rpc("enable_ascenso_v1",{p_match:matchId}); }
    catch(e){if(!["PGRST202","42883"].includes(e?.code))console.warn("Capacidad de ascenso no registrada en la sala",e?.code);}
  }

  async function crear(turnos, variante) {
    if (!(await fuerzaPermitida())) return;
    st.turnos = turnosValidos(turnos);
    if (!st.amigos.size) { aviso("Necesitas al menos un amigo para jugar."); pintarSiVisible(); return; }
    variante = st.desafioDisponible && variante === "challenge" ? "challenge" : "classic";
    if (!puedoEntrar(st.partidas)) { aviso(`Ya tienes ${LIMITE} partidas a la vez.`); pintarSiVisible(); return; }
    // cupo diario (solo desarrollo, ver juego/cupo.js): sin partidas disponibles, se ofrece desbloquearlas
    if (window.CupoPartidas && !window.CupoPartidas.puedeJugar()) { window.CupoPartidas.ofrecer(); return; }
    await ejecutar(async () => {
      const data = await rpc("create_match", { p_mode: "points", p_max_players: jugadoresValidos(st.maxJugadores,st.multiDisponible), p_turns: st.turnos });
      const fila = Array.isArray(data) ? data[0] : data;
      if(variante==="challenge"){
        try { await rpc("online_desafio_configure",{p_match:fila.match_id}); }
        catch(e) { await rpc("leave_match",{p_match:fila.match_id});throw e; }
      }
      await fijarFuerza(fila.match_id);
      await habilitarPsico(fila.match_id); if(variante==="challenge")await habilitarAscenso(fila.match_id); if(st.maxJugadores>2)await rpc("enable_online_multi_v1",{p_match:fila.match_id});
      st.sala = fila.match_id; st.vista = "sala";
    });
  }

  async function unirse(codigo) {
    const conocida=st.partidas.find(m=>m.code===normalizarCodigo(codigo));
    if(conocida?.status!=="in_progress" && !(await fuerzaPermitida()))return;
    st.codigo = normalizarCodigo(codigo);
    if (!codigoValido(st.codigo)) { aviso("El código tiene 5 letras o números (sin I, L, O, 0 ni 1)."); pintarSiVisible(); return; }
    // cupo diario (solo desarrollo, ver juego/cupo.js): sin partidas disponibles, se ofrece desbloquearlas
    if (window.CupoPartidas && !window.CupoPartidas.puedeJugar()) { window.CupoPartidas.ofrecer(); return; }
    await ejecutar(async () => {
      // el límite se comprueba con la partida ya identificada: si ya estoy dentro, no cuenta como nueva
      const ya = st.partidas.find(m => m.code === st.codigo);
      if (!ya && !puedoEntrar(st.partidas)) throw { code: "P0001", message: `Ya tienes ${LIMITE} partidas a la vez. Sal de alguna para unirte` };
      const id = await rpc("join_match", { p_code: st.codigo });
      await fijarFuerza(id);
      await habilitarPsico(id); await habilitarAscenso(id); if(await estadoReal(id)==="lobby"&&await rpc("online_multi_available",{}).catch(()=>false))await rpc("enable_online_multi_v1",{p_match:id});
      st.codigo = ""; st.sala = id; st.vista = "sala";
    });
  }

  function avisarSalidaSala(quien) {
    // panelInfo y cerrarInfo son constantes de index.html (no propiedades de window)
    if (typeof panelInfo === "function") {
      panelInfo({ sello: "Partida online", color: "var(--naranja)", tit: "Tu rival ha abandonado la sala",
        txt: `${quien} ha salido de la sala de espera. Puedes esperar a que vuelva con el mismo código o salir de la sala.`,
        botones: [{ txt: "Entendido", fn: () => cerrarInfo() }] });
    } else aviso("Tu rival ha abandonado la sala.", "ok");
  }

  async function entrarPartida(id) {
    try { await window.PartidaOnline.entrar(st.sb, id, st.yo); }
    catch (e) { aviso(mensajeError(e)); pintarSiVisible(); }
    st.entrando = false;
  }

  function accion(que, id) {
    switch (que) {
      case "empezar": // el servidor valida las fuerzas ya fijadas de los jugadores
        return ejecutar(async () => {
        const m = st.partidas.find(x => x.id === id), js = (m && st.jugadores[id]) || [], rival = js.find(j => j.user_id !== st.yo);
        if (!m || m.host_id !== st.yo || !salaCompleta(m,js) || !js.every(j=>j.user_id===st.yo||st.amigos.has(j.user_id))) throw { code: "P0001", message: "Solo puedes empezar con tu amigo en la sala" };
        await habilitarPsico(id);
        await habilitarAscenso(id);
        await rpc("start_match", { p_match: id });
        st.estadoSala = "in_progress"; st.entrando = true; setTimeout(() => entrarPartida(id), 0);
      });
      case "entrar": entrarPartida(id); return;
      case "vista": st.vista = id; st.confirmar = false; aviso("");
        if (id === "crear") { st.multiDisponible=false;st.maxJugadores=2;rpc("online_multi_available",{}).then(d=>{st.multiDisponible=d===true;if(st.vista==="crear")pintarSiVisible()}).catch(()=>{}); st.desafioDisponible = false; st.variante = "classic"; rpc("online_desafio_available",{}).then(d=>{st.desafioDisponible=d===true;if(st.vista==="crear")pintarSiVisible()}).catch(()=>{st.desafioDisponible=false; st.variante="classic"; if(st.vista==="crear")pintarSiVisible();}); }
        pintarSiVisible(); return;
      case "abrir": st.sala = id; st.vista = "sala"; st.confirmar = false; aviso(""); pintarSiVisible(); habilitarAscenso(id); return;
      case "turnos": {
        st.turnos = turnosValidos(id); pintarSiVisible(); return;
      }
      case "jugadores": st.maxJugadores=jugadoresValidos(id,st.multiDisponible);pintarSiVisible();return;
      case "variante": st.variante = st.desafioDisponible && id === "challenge" ? "challenge" : "classic"; pintarSiVisible(); return;
      case "recargar": aviso(""); cargar(); return;
      case "salir": return ejecutar(async () => { await rpc("leave_match", { p_match: id }); st.vista = "lista"; st.sala = null; aviso("Has salido de la sala.", "ok"); });
      case "pedirabandono": st.confirmar = true; pintarSiVisible(); return;
      case "noabandonar": st.confirmar = false; pintarSiVisible(); return;
      case "abandonar": return ejecutar(async () => { await rpc("leave_match", { p_match: id }); st.confirmar = false; st.vista = "lista"; st.sala = null; aviso("Has abandonado la partida.", "ok"); });
    }
  }

  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("#s-cuenta [data-pa]");
    if (!b || b.disabled) return;
    accion(b.dataset.pa, b.dataset.id);
  });
  document.addEventListener("submit", e => {
    const f = e.target.closest && e.target.closest("#s-cuenta [data-pa-form]");
    if (!f) return;
    e.preventDefault();
    const v = id => (document.getElementById(id) || {}).value || "";
    if (f.dataset.paForm === "crear") crear(st.turnos, st.variante);
    else unirse(v("pa-codigo"));
  });

  const CSS = `
#s-cuenta .partida-cod{font-family:var(--display);letter-spacing:.08em}
#s-cuenta .pa-codigo-in{text-transform:uppercase;letter-spacing:.2em;font-family:var(--display);text-align:center}
#s-cuenta .pa-turnos,#s-cuenta .pa-modos,#s-cuenta .pa-jugadores{display:flex;gap:8px}
#s-cuenta .pa-turnos .sel,#s-cuenta .pa-modos .sel,#s-cuenta .pa-jugadores .sel{flex:1;min-width:0;min-height:44px}`;
  if (!document.getElementById("partidas-css")) {
    const s = document.createElement("style"); s.id = "partidas-css"; s.textContent = CSS; document.head.appendChild(s);
  }

  // un cambio de amistades en la pestaña «Amigos» recarga la lista (para «Crear partida» contra un amigo)
  document.addEventListener("patrullan2:amigos", () => { if (st.yo) recargarPronto(); });

  window.PartidasOnline = { montar, desmontar, pintar, util, _accion: accion, _crear: crear, _unirse: unirse, _estado: st, _cargar: cargar };
})();
