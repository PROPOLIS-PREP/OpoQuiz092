// Cuenta online de Patrullan2 (v2, fase 1): registro, inicio de sesión, perfil y cierre de sesión.
// También pinta la pestaña principal «Amigos» (pintarAmigos), con la gestión real de online/amigos.js.
// Se carga solo cuando el jugador entra en «Jugar online / Cuenta» (ver cargarOnline() en index.html),
// así el juego local no depende de este archivo ni de supabase-js.
// Usa: window.supabase (lib/supabase.min.js) y window.PATRULLAN2_ONLINE (online/config.js).
(function () {
  "use strict";

  // ───────────────────────────── Utilidades puras (se prueban con Node)
  const RE_NOMBRE = /^[A-Za-z0-9_]{3,20}$/;
  const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const MIN_CLAVE = 6; // mínimo por defecto de Supabase Auth

  function validarNombre(n) {
    n = String(n || "").trim();
    if (!n) return "Escribe un nombre de agente.";
    if (n.length < 3 || n.length > 20) return "El nombre debe tener entre 3 y 20 caracteres.";
    if (!RE_NOMBRE.test(n)) return "Solo letras sin tilde, números y guion bajo (_), sin espacios.";
    return "";
  }
  function validarCorreo(c) {
    return RE_CORREO.test(String(c || "").trim()) ? "" : "Escribe un correo válido.";
  }
  function validarClave(c, repetida, registro) {
    c = String(c || "");
    if (c.length < MIN_CLAVE) return `La contraseña debe tener al menos ${MIN_CLAVE} caracteres.`;
    if (registro && c !== String(repetida || "")) return "Las dos contraseñas no coinciden.";
    return "";
  }
  const GENERICO_REGISTRO = "No se ha podido crear la cuenta. Revisa la contraseña e inténtalo de nuevo.";
  // ¿El rechazo de contraseña de Supabase es solo por longitud? (AuthWeakPasswordError trae reasons: length, characters, pwned)
  function soloLongitud(e, msg) {
    if (Array.isArray(e.reasons) && e.reasons.length) return e.reasons.every(r => r === "length");
    return /at least \d+ characters/i.test(msg);
  }
  // Traduce los errores de Supabase (Auth y PostgREST) a mensajes para el jugador.
  // e.contexto === "registro" (lo pone registrar()): lo que no tenga mensaje propio usa el genérico de registro.
  function traducirError(e) {
    if (!e) return "";
    const cod = String(e.code || ""), msg = String(e.message || e);
    if (cod === "23505") return "Ese nombre de agente ya está en uso. Prueba otro.";
    if (cod === "23514") return "Solo letras sin tilde, números y guion bajo (_), de 3 a 20 caracteres.";
    if (cod === "invalid_credentials" || /invalid login credentials/i.test(msg)) return "Correo o contraseña incorrectos.";
    if (cod === "email_not_confirmed" || /email not confirmed/i.test(msg))
      return "Aún no has confirmado tu correo. Revisa tu bandeja de entrada (y la de spam).";
    if (cod === "user_already_exists" || /already registered/i.test(msg)) return "Ya hay una cuenta con ese correo. Inicia sesión.";
    if (cod === "weak_password" || /password should/i.test(msg))
      return soloLongitud(e, msg) ? `La contraseña debe tener al menos ${(msg.match(/at least (\d+) characters/i) || [])[1] || MIN_CLAVE} caracteres.` : GENERICO_REGISTRO;
    if (cod === "email_address_invalid" || /invalid format|email address .* invalid/i.test(msg)) return "Ese correo no es válido.";
    if (/rate limit|too many|429/i.test(cod + " " + msg) || e.status === 429) return "Demasiados intentos. Espera unos minutos y vuelve a probar.";
    if (cod === "signup_disabled") return "El registro está cerrado en este momento.";
    if (/failed to fetch|network|load failed/i.test(msg)) return "No hay conexión con el servidor. Comprueba tu internet.";
    // DIAGNÓSTICO · QUITAR ANTES DE LA BETA (ver online/config.js): código y mensaje reales del error
    if (typeof window !== "undefined" && window.PATRULLAN2_ONLINE && window.PATRULLAN2_ONLINE.diagnostico)
      return `[diagnóstico] ${e.code || e.name || "sin código"}: ${msg}`;
    return e.contexto === "registro" ? GENERICO_REGISTRO : "No se pudo completar. Inténtalo de nuevo.";
  }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // URL de la página «Cuenta verificada» a la que vuelve el enlace del correo (emailRedirectTo).
  // Se calcula desde la página actual (index.html, en la raíz de la app), así vale igual en localhost y en GitHub Pages.
  // Abierto como archivo (file://) no hay URL válida: se devuelve undefined y Supabase usa su Site URL.
  function urlConfirmado(loc) {
    if (!loc || !/^https?:$/.test(loc.protocol)) return undefined;
    return new URL("online/confirmado.html", loc.href).href;
  }

  // Borrar la cuenta (Edge Function delete_account): hay que escribir BORRAR y la contraseña.
  const CONFIRMACION_BORRAR = "BORRAR";
  function validarBorrado(texto, clave) {
    if (String(texto || "").trim() !== CONFIRMACION_BORRAR) return `Escribe ${CONFIRMACION_BORRAR} para confirmar.`;
    if (!String(clave || "")) return "Escribe tu contraseña.";
    return "";
  }
  // respuesta de delete_account (código HTTP) → mensaje para el jugador
  function errorBorrado(status) {
    if (status === 401) return "La contraseña no es correcta o la sesión ha caducado. No se ha borrado nada.";
    if (status === 400) return `Escribe ${CONFIRMACION_BORRAR} para confirmar. No se ha borrado nada.`;
    if (!status) return "No hay conexión con el servidor. No se ha borrado nada.";
    return "No se ha podido borrar la cuenta. Inténtalo más tarde.";
  }

  const util = { GENERICO_REGISTRO, urlConfirmado, validarNombre, validarCorreo, validarClave, traducirError, esc, RE_NOMBRE,
    CONFIRMACION_BORRAR, validarBorrado, errorBorrado };
  if (typeof module !== "undefined" && module.exports) { module.exports = util; return; }

  // ───────────────────────────── Cliente y estado
  const cfg = window.PATRULLAN2_ONLINE;
  const sb = window.supabase.createClient(cfg.url, cfg.clave, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "patrullan2_sesion" },
  });

  const st = {
    cont: null,          // contenedor donde se pinta (#cuenta-cont)
    sesion: null,
    perfil: null,
    modo: "entrar",      // "entrar" | "registro"
    enviado: "",         // correo al que se mandó la confirmación
    msg: "", msgTipo: "", // aviso bajo el formulario ("error" | "ok")
    ocupado: false,
    correo: "",          // se conserva al cambiar de pestaña
    pestana: "perfil",   // con sesión: "perfil" | "partidas" (los amigos están en la pestaña principal «Amigos»)
    contAmigos: null,    // contenedor de la pestaña principal «Amigos» (#amigos-cont)
    volver: "",          // "amigos": al iniciar sesión desde «Amigos», se vuelve allí
    borrar: false,       // ventana de confirmación de «Borrar mi cuenta» abierta
  };

  function aviso(txt, tipo) { st.msg = txt || ""; st.msgTipo = tipo || "error"; }

  async function cargarPerfil() {
    const { data, error } = await sb.rpc("my_profile");
    if (error) throw error;
    st.perfil = (data && data[0]) || null;
  }

  sb.auth.onAuthStateChange((evento, sesion) => {
    const antes = st.sesion && st.sesion.user.id;
    st.sesion = sesion;
    if (!sesion) {
      st.perfil = null; st.pestana = "perfil"; st.borrar = false;
      if (window.AmigosOnline) window.AmigosOnline.desmontar();
      if (window.PartidasOnline) window.PartidasOnline.desmontar();
      pintarSiVisible(); return;
    }
    if (sesion.user.id !== antes || !st.perfil) {
      // fuera del callback: supabase-js no recomienda llamar a la API dentro de él
      setTimeout(() => cargarPerfil().catch(e => aviso(traducirError(e))).finally(() => { pintarSiVisible(); volverAAmigos(); }), 0);
    } else volverAAmigos();
  });

  function pintarSiVisible() {
    if (st.cont && document.body.contains(st.cont) && !st.cont.closest(".oculto")) pintar(st.cont);
    const ca = st.contAmigos;
    if (ca && document.body.contains(ca) && !ca.closest(".oculto")) pintarAmigos(ca);
  }
  // quien fue a iniciar sesión desde «Amigos» vuelve allí en cuanto tiene sesión (también tras crear la cuenta sin confirmación)
  const LS_VOLVER = "patrullan2_volver_amigos";
  function marcarVolver(si) {
    st.volver = si ? "amigos" : "";
    try { if (si) sessionStorage.setItem(LS_VOLVER, "1"); else sessionStorage.removeItem(LS_VOLVER); } catch (e) { /* sin almacenamiento: solo en memoria */ }
  }
  try { if (sessionStorage.getItem(LS_VOLVER) === "1") st.volver = "amigos"; } catch (e) { /* idem */ }
  function volverAAmigos() {
    if (st.volver !== "amigos" || !st.sesion) return;
    marcarVolver(false);
    if (typeof window.ir === "function" && st.cont && !st.cont.closest(".oculto")) window.ir("amigos");
  }

  // ───────────────────────────── Vistas
  const CSS = `
:is(#s-cuenta,#s-amigos) .cuenta-form{display:grid;gap:8px}
:is(#s-cuenta,#s-amigos) .cuenta-form label{font-weight:700;font-size:14px;margin-top:4px}
:is(#s-cuenta,#s-amigos) .cuenta-form input{border:3px solid var(--tinta);border-radius:11px;padding:8px 10px;font-size:16px;min-height:44px;background:var(--blanco);width:100%;box-sizing:border-box}
:is(#s-cuenta,#s-amigos) .cuenta-msg{border-radius:11px;padding:8px 10px;font-size:14px;line-height:1.35;margin-top:4px}
:is(#s-cuenta,#s-amigos) .cuenta-msg.error{background:#ffe1e4;border:2px solid #b60928;color:#6d0618}
:is(#s-cuenta,#s-amigos) .cuenta-msg.ok{background:#e1f8d9;border:2px solid #058513;color:#03420a}
:is(#s-cuenta,#s-amigos) .cuenta-dato{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:4px 0;font-size:15px}
:is(#s-cuenta,#s-amigos) .cuenta-dato b{word-break:break-all}
:is(#s-cuenta,#s-amigos) .cuenta-botones{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:8px}
:is(#s-cuenta,#s-amigos) .cuenta-letra{font-size:13px;opacity:.8;line-height:1.35}
:is(#s-cuenta,#s-amigos) .seg button{flex:1}
:is(#s-cuenta,#s-amigos) .cuenta-peligro{border-color:#b60928}
:is(#s-cuenta,#s-amigos) .cuenta-peligro ul{margin:4px 0 8px 18px;padding:0;font-size:14px;line-height:1.4}`;
  if (!document.getElementById("cuenta-css")) {
    const s = document.createElement("style"); s.id = "cuenta-css"; s.textContent = CSS; document.head.appendChild(s);
  }

  const htmlMsg = () => st.msg ? `<div class="cuenta-msg ${st.msgTipo}" role="${st.msgTipo === "error" ? "alert" : "status"}">${esc(st.msg)}</div>` : "";
  const volver = `<div class="cuenta-botones"><button class="btn sec peq" data-act="ir" data-id="inicio">Volver al Cuartel</button></div>`;
  const volverAmigos = `<div class="cuenta-botones"><button class="btn sec peq" data-ol="volver-amigos">Volver a Amigos</button></div>`;
  const dis = () => st.ocupado ? " disabled" : "";

  function vistaAcceso() {
    const reg = st.modo === "registro";
    return `
<div class="seg" role="tablist">
  <button class="${reg ? "" : "on"}" data-ol="modo" data-id="entrar" role="tab" aria-selected="${!reg}">Entrar</button>
  <button class="${reg ? "on" : ""}" data-ol="modo" data-id="registro" role="tab" aria-selected="${reg}">Crear cuenta</button>
</div>
<div class="tarjeta">
  <form class="cuenta-form" data-ol-form="${reg ? "registro" : "entrar"}" novalidate>
    <label for="ol-correo">Correo</label>
    <input id="ol-correo" type="email" autocomplete="email" inputmode="email" value="${esc(st.correo)}" required>
    <label for="ol-clave">Contraseña</label>
    <input id="ol-clave" type="password" autocomplete="${reg ? "new-password" : "current-password"}" minlength="6" required>
    ${reg ? `<label for="ol-clave2">Repite la contraseña</label>
    <input id="ol-clave2" type="password" autocomplete="new-password" minlength="6" required>` : ""}
    ${htmlMsg()}
    <div class="cuenta-botones"><button class="btn verde" type="submit"${dis()}>${st.ocupado ? "Un momento…" : reg ? "Crear cuenta" : "Entrar"}</button></div>
  </form>
</div>
<p class="nota">La cuenta solo hace falta para jugar online y para tus amigos. El juego local sigue disponible sin cuenta.</p>
${st.volver === "amigos" ? volverAmigos : volver}`;
  }

  function vistaConfirmar() {
    return `
<div class="tarjeta">
  <h3 style="margin:0 0 6px">Confirma tu correo</h3>
  <p style="margin:0 0 8px">Te hemos enviado un enlace a <b>${esc(st.enviado)}</b>. Ábrelo para activar la cuenta y después inicia sesión.</p>
  <p class="cuenta-letra">Si no lo ves en unos minutos, mira en spam. Si ya existía una cuenta con ese correo, no se crea otra: inicia sesión o recupera la contraseña.</p>
  ${htmlMsg()}
  <div class="cuenta-botones">
    <button class="btn azul peq" data-ol="reenviar"${dis()}>Reenviar correo</button>
    <button class="btn verde peq" data-ol="modo" data-id="entrar">Ya lo he confirmado</button>
  </div>
</div>
${volver}`;
  }

  function vistaPerfil() {
    const p = st.perfil, u = st.sesion.user;
    if (!p) return `<div class="tarjeta centrar">${st.msg ? htmlMsg() : "Cargando tu perfil…"}
      <div class="cuenta-botones"><button class="btn azul peq" data-ol="recargar">Reintentar</button><button class="btn rojo peq" data-ol="salir">Cerrar sesión</button></div></div>${volver}`;
    const pies = `<div class="cuenta-botones"><button class="btn rojo peq" data-ol="salir"${dis()}>Cerrar sesión</button><button class="btn sec peq" data-act="ir" data-id="inicio">Volver al Cuartel</button></div>`;
    const pa = st.pestana === "partidas";
    const tab = (id, txt) => `<button class="${st.pestana === id ? "on" : ""}" data-ol="pestana" data-id="${id}" role="tab" aria-selected="${st.pestana === id}">${txt}</button>`;
    const pestanas = `<div class="seg" role="tablist">
  ${tab("perfil", "Perfil")}${tab("partidas", "Partidas")}
</div>`;
    if (pa) return `${pestanas}<div id="ol-partidas"></div>${pies}`;
    return `${pestanas}
<div class="tarjeta">
  <h3 style="margin:0 0 6px">Tu perfil online</h3>
  <div class="cuenta-dato"><span>Nombre de agente</span><b>${esc(p.username)}</b></div>
  <div class="cuenta-dato"><span>Correo</span><b>${esc(u.email || "")}</b></div>
  ${p.username_provisional ? `<p class="cuenta-letra">Este nombre es provisional. Elige el tuyo: es como te buscarán tus amigos.</p>` : ""}
  <p class="cuenta-letra">Tus amigos y solicitudes están en la pestaña <button class="btn sec peq" data-act="ir" data-id="amigos">Amigos</button></p>
  <form class="cuenta-form" data-ol-form="nombre" novalidate>
    <label for="ol-nombre">Cambiar nombre de agente</label>
    <input id="ol-nombre" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(p.username)}" pattern="[A-Za-z0-9_]{3,20}">
    <span class="cuenta-letra">De 3 a 20 caracteres: letras sin tilde, números y guion bajo (_).</span>
    ${st.borrar ? "" : htmlMsg()}
    <div class="cuenta-botones"><button class="btn azul peq" type="submit"${dis()}>${st.ocupado ? "Guardando…" : "Guardar nombre"}</button></div>
  </form>
</div>
${st.borrar ? vistaBorrar() : `<div class="cuenta-botones"><button class="btn sec peq" data-ol="borrar-abrir"${dis()}>Borrar mi cuenta</button></div>`}
${pies}`;
  }

  // Confirmación de «Borrar mi cuenta»: qué se borra, qué no, y BORRAR + contraseña para activar el botón
  function vistaBorrar() {
    return `
<div class="tarjeta cuenta-peligro" role="dialog" aria-labelledby="ol-borrar-tit">
  <h3 id="ol-borrar-tit" style="margin:0 0 6px">Borrar tu cuenta online</h3>
  <p style="margin:0 0 4px"><b>Se borra para siempre:</b></p>
  <ul><li>tu cuenta y tu nombre de agente</li><li>tus amigos, solicitudes y grupos</li><li>tus monedas, puntos y logros online</li></ul>
  <p style="margin:0 0 4px"><b>No se borra:</b></p>
  <ul><li>el juego local y tu perfil en este móvil</li><li>las partidas que ya jugaste: tu rival las sigue viendo, contigo como «Cuenta eliminada»</li></ul>
  <p class="cuenta-letra">Si tienes una partida online en curso, la pierdes por abandono. Esto no se puede deshacer.</p>
  <form class="cuenta-form" data-ol-form="borrar" novalidate>
    <label for="ol-borrar-texto">Escribe ${CONFIRMACION_BORRAR} para confirmar</label>
    <input id="ol-borrar-texto" autocomplete="off" autocapitalize="characters" spellcheck="false">
    <label for="ol-borrar-clave">Tu contraseña</label>
    <input id="ol-borrar-clave" type="password" autocomplete="current-password">
    ${htmlMsg()}
    <div class="cuenta-botones">
      <button class="btn rojo peq" type="submit" id="ol-borrar-si" disabled>${st.ocupado ? "Borrando…" : "Borrar definitivamente"}</button>
      <button class="btn sec peq" type="button" data-ol="borrar-cancelar"${dis()}>Cancelar</button>
    </div>
  </form>
</div>`;
  }

  function pintar(cont) {
    st.cont = cont;
    cont.innerHTML = st.sesion ? vistaPerfil() : st.enviado ? vistaConfirmar() : vistaAcceso();
    const ep = document.getElementById("ol-partidas");
    if (ep && window.PartidasOnline) { window.PartidasOnline.montar(sb, st.sesion.user.id); window.PartidasOnline.pintar(ep); }
  }

  // Pestaña principal «Amigos» (index.html, pintarAmigos): la gestión real de amistades (online/amigos.js).
  // Sin sesión, ofrece entrar o crear la cuenta y vuelve aquí al autenticarse. No depende de la fuerza elegida.
  function pintarAmigos(cont) {
    st.contAmigos = cont;
    if (!st.sesion) {
      if (window.AmigosOnline) window.AmigosOnline.desmontar();
      cont.innerHTML = `<div class="tarjeta centrar">
  <h3 style="margin:0 0 6px">Tus amigos online</h3>
  <p style="margin:0 0 8px">Inicia sesión para ver tu código de agente, buscar compañeros, responder solicitudes y ver tu lista de amigos.</p>
  <div class="cuenta-botones"><button class="btn verde" data-olam="entrar">Iniciar sesión</button><button class="btn azul peq" data-olam="registro">Crear cuenta</button></div>
</div>
<p class="nota">El juego local sigue disponible sin cuenta.</p>`;
      return;
    }
    const p = st.perfil;
    if (!p) {
      cont.innerHTML = `<div class="tarjeta centrar">${st.msg ? htmlMsg() : "Cargando tu perfil…"}
  <div class="cuenta-botones"><button class="btn azul peq" data-olam="recargar"${dis()}>Reintentar</button></div></div>`;
      return;
    }
    cont.innerHTML = `<div class="tarjeta centrar amigos-codigo">
  <div class="cuenta-letra">Tu nombre de agente: pásaselo a tus compañeros para que te añadan</div>
  <span class="codigo" id="am-mi-codigo">${esc(p.username)}</span>
  ${p.username_provisional ? `<p class="cuenta-letra">Es provisional: puedes cambiarlo en <button class="btn sec peq" data-act="ir" data-id="cuenta">Cuenta</button></p>` : ""}
</div>
<div id="ol-amigos"></div>`;
    if (window.AmigosOnline) {
      window.AmigosOnline.montar(sb, st.sesion.user.id);
      window.AmigosOnline.pintar(document.getElementById("ol-amigos"));
    }
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("#s-amigos [data-olam]");
    if (!b || b.disabled) return;
    const que = b.dataset.olam;
    if (que === "entrar" || que === "registro") {
      st.modo = que; st.enviado = ""; aviso(""); marcarVolver(true);
      if (typeof window.ir === "function") window.ir("cuenta");
    } else if (que === "recargar") {
      aviso(""); pintarSiVisible();
      cargarPerfil().catch(e => aviso(traducirError(e))).finally(pintarSiVisible);
    }
  });

  // ───────────────────────────── Acciones
  async function ejecutar(fn) {
    if (st.ocupado) return;
    st.ocupado = true; aviso(""); pintarSiVisible();
    try { await fn(); } catch (e) { aviso(traducirError(e)); }
    st.ocupado = false; pintarSiVisible();
  }

  function urlVuelta() { return urlConfirmado(location); }

  async function registrar(correo, clave, clave2) {
    const err = validarCorreo(correo) || validarClave(clave, clave2, true);
    if (err) { aviso(err); return; }
    const { data, error } = await sb.auth.signUp({ email: correo, password: clave, options: { emailRedirectTo: urlVuelta() } });
    if (error) { error.contexto = "registro"; throw error; }
    if (data.session) return; // confirmación desactivada: ya hay sesión (onAuthStateChange pinta el perfil)
    st.enviado = correo;
  }

  async function entrar(correo, clave) {
    const err = validarCorreo(correo) || (clave ? "" : "Escribe tu contraseña.");
    if (err) { aviso(err); return; }
    const { error } = await sb.auth.signInWithPassword({ email: correo, password: clave });
    if (error) throw error;
  }

  async function guardarNombre(nombre) {
    nombre = String(nombre || "").trim();
    const err = validarNombre(nombre);
    if (err) { aviso(err); return; }
    if (nombre === st.perfil.username) { aviso("Ese ya es tu nombre de agente.", "ok"); return; }
    const { error } = await sb.from("profiles").update({ username: nombre }).eq("id", st.sesion.user.id);
    if (error) throw error;
    await cargarPerfil();
    aviso("Nombre guardado.", "ok");
  }

  // Llama a delete_account con la sesión (supabase-js pone el token). Si sale bien, cierra la sesión solo en este
  // móvil (en el servidor ya no existe) y lo dice; el juego local no se toca.
  async function borrarCuenta(texto, clave) {
    const err = validarBorrado(texto, clave);
    if (err) { aviso(err); return; }
    const { error } = await sb.functions.invoke("delete_account", { body: { confirmacion: CONFIRMACION_BORRAR, password: clave } });
    if (error) {
      const status = error.context && typeof error.context.status === "number" ? error.context.status : 0;
      aviso(errorBorrado(status)); return;
    }
    st.borrar = false;
    try { await sb.auth.signOut({ scope: "local" }); } catch (e) { /* la sesión ya no vale en el servidor */ }
    st.modo = "entrar";
    aviso("Tu cuenta online se ha borrado. El juego local sigue en este móvil.", "ok");
  }

  // el botón «Borrar definitivamente» solo se activa con BORRAR y la contraseña escritos
  document.addEventListener("input", e => {
    if (!e.target || !["ol-borrar-texto", "ol-borrar-clave"].includes(e.target.id)) return;
    const b = document.getElementById("ol-borrar-si"), v = id => (document.getElementById(id) || {}).value || "";
    if (b) b.disabled = st.ocupado || !!validarBorrado(v("ol-borrar-texto"), v("ol-borrar-clave"));
  });

  document.addEventListener("submit", e => {
    const f = e.target.closest && e.target.closest("#s-cuenta [data-ol-form]");
    if (!f) return;
    e.preventDefault();
    const v = id => (document.getElementById(id) || {}).value || "";
    const tipo = f.dataset.olForm;
    // Leer los campos AHORA: ejecutar() vuelve a pintar el formulario (botón «Un momento…») y eso vacía los inputs.
    const correo = v("ol-correo").trim(), clave = v("ol-clave"), clave2 = v("ol-clave2"), nombre = v("ol-nombre");
    if (tipo === "borrar") { const t = v("ol-borrar-texto"), c = v("ol-borrar-clave"); ejecutar(() => borrarCuenta(t, c)); return; }
    if (tipo !== "nombre") st.correo = correo;
    if (tipo === "registro") ejecutar(() => registrar(correo, clave, clave2));
    else if (tipo === "entrar") ejecutar(() => entrar(correo, clave));
    else if (tipo === "nombre") ejecutar(() => guardarNombre(nombre));
  });

  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("#s-cuenta [data-ol]");
    if (!b || b.disabled) return;
    const que = b.dataset.ol;
    if (que === "modo") {
      const c = document.getElementById("ol-correo"); if (c) st.correo = c.value.trim();
      st.modo = b.dataset.id; st.enviado = ""; aviso(""); pintarSiVisible();
    } else if (que === "reenviar") {
      ejecutar(async () => {
        const { error } = await sb.auth.resend({ type: "signup", email: st.enviado, options: { emailRedirectTo: urlVuelta() } });
        if (error) throw error;
        aviso("Correo reenviado.", "ok");
      });
    } else if (que === "salir") {
      ejecutar(async () => { const { error } = await sb.auth.signOut(); if (error) throw error; st.modo = "entrar"; });
    } else if (que === "borrar-abrir") {
      st.borrar = true; aviso(""); pintarSiVisible();
      const t = document.getElementById("ol-borrar-texto"); if (t) t.focus();
    } else if (que === "borrar-cancelar") {
      st.borrar = false; aviso(""); pintarSiVisible();
    } else if (que === "recargar") {
      ejecutar(cargarPerfil);
    } else if (que === "pestana") {
      st.pestana = b.dataset.id === "partidas" ? "partidas" : "perfil"; aviso(""); pintarSiVisible();
    } else if (que === "volver-amigos") {
      marcarVolver(false); aviso("");
      if (typeof window.ir === "function") window.ir("amigos");
    }
  });

  window.CuentaOnline = {
    pintar,
    pintarAmigos,                      // pestaña principal «Amigos»
    cliente: sb,                       // para las fases siguientes (amigos, partidas)
    sesion: () => st.sesion,
    perfil: () => st.perfil,
    util,
    // espera a que supabase-js lea la sesión guardada (o la del enlace de confirmación) antes del primer pintado
    listo: sb.auth.getSession().then(({ data }) => { st.sesion = data.session; return st.sesion ? cargarPerfil().catch(e => aviso(traducirError(e))) : null; }),
  };
})();
