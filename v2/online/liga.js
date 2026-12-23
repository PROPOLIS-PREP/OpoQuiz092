// Liga entre jugadores reales de Patrullan2 (v2). Sustituye a la liga simulada con bots de la pestaña «Liga».
// Están todos los que tienen cuenta (se han conectado alguna vez), en todo el mundo, sin bots. Cada uno con sus puntos
// reales del marcador del servidor (public.scores), que solo cambian al acabar partidas online 1 contra 1 en
// private.finish_match (ganar, perder y empatar según game_config.puntos_1v1; nunca por debajo de 0). La liga de cada
// uno sale de sus puntos con los tramos de game_config.ligas (Sin liga, Bronce, Plata, Oro): al ganar o perder puntos
// se sube o se baja de liga, y dentro de cada liga se compara con los demás jugadores que están en ella.
// Lee scores, profiles y game_config (abiertos en lectura a usuarios con sesión por RLS). Quien tiene cuenta pero aún no
// ha jugado online no tiene fila en scores: cuenta con 0 puntos.
// Temporadas de 14 días (migración 20261207120000_temporadas_liga.sql): antes de leer los puntos llama a
// league_season_status, que cierra la temporada si ha terminado (premios y reinicio, en el servidor) y devuelve la
// temporada en curso y el último resultado del jugador. Si la migración aún no está aplicada, la liga sale sin temporada.
// Avatares: cada jugador publica el suyo en su propia fila de profiles (avatar_url «p2:…», ver avatarPublico en
// index.html) al abrir la liga, solo si ha cambiado; es la única escritura, y solo en su fila.
(function () {
  "use strict";
  const TRAMOS_DEF = [{ nombre: "Sin liga", desde: 0 }, { nombre: "Bronce", desde: 50 }, { nombre: "Plata", desde: 100 }, { nombre: "Oro", desde: 200 }];
  const PUNTOS_DEF = { ganador: 30, perdedor: -5, empate: 30 };
  const MAX_FILAS = 100;
  const LS_LIGA = "patrullan2_liga_real";      // última liga conocida (para la barra superior sin conexión)

  // ───────────────────────────── Utilidades puras (se prueban con Node)
  function tramos(cfg) {
    const t = (Array.isArray(cfg) ? cfg : []).filter(x => x && typeof x.nombre === "string" && Number.isFinite(+x.desde))
      .map(x => ({ nombre: x.nombre, desde: +x.desde })).sort((a, b) => a.desde - b.desde);
    return t.length && t[0].desde <= 0 ? t : TRAMOS_DEF.slice();
  }
  function ligaDe(puntos, t) {
    let i = 0;
    for (let k = 0; k < t.length; k++) if (puntos >= t[k].desde) i = k;
    return i;
  }
  // límites [desde, hasta) del tramo i; hasta = null en el último
  const limites = (t, i) => [t[i].desde, i + 1 < t.length ? t[i + 1].desde : null];
  // orden de la tabla: puntos, luego victorias, luego nombre; puesto compartido con los mismos puntos
  function ordenar(filas) {
    const f = filas.slice().sort((a, b) => b.puntos - a.puntos || b.ganadas - a.ganadas
      || String(a.nombre).localeCompare(String(b.nombre), "es"));
    let antes = null, puesto = 0;
    f.forEach((x, k) => { if (x.puntos !== antes) { puesto = k + 1; antes = x.puntos; } x.puesto = puesto; });
    return f;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }
  function fila(r) {
    const p = r.profiles || {};
    return { id: r.user_id || r.id, nombre: p.display_name || r.display_name || p.username || r.username || "Agente",
      usuario: p.username || r.username || "", puntos: +r.puntos || 0, partidas: +r.partidas || 0, ganadas: +r.ganadas || 0,
      avatar: p.avatar_url || r.avatar_url || null };
  }

  // ───────────────────────────── Datos (solo lecturas)
  async function q(promesa) { const { data, count, error } = await promesa; if (error) throw error; return { data, count }; }
  // publica mi avatar si el que tiene el servidor es otro (sin bloquear la liga si falla)
  async function publicarAvatar(sb, yo) {
    const mio = typeof window.avatarPublico === "function" ? window.avatarPublico() : null;
    const p = window.CuentaOnline && window.CuentaOnline.perfil && window.CuentaOnline.perfil();
    if (!mio || !p || p.avatar_url === mio) return mio;
    try { const { error } = await sb.from("profiles").update({ avatar_url: mio }).eq("id", yo); if (!error) p.avatar_url = mio; } catch (e) {}
    return mio;
  }
  async function cargar(sb, yo) {
    // primero la temporada: si ha terminado, el servidor la cierra (premios y reinicio de puntos) antes de leerlos
    const temporada = await Promise.resolve(sb.rpc("league_season_status")).then(r => r && !r.error && r.data && r.data.temporada ? r.data : null, () => null);
    const miAvatar = await publicarAvatar(sb, yo);
    const [cfg, mio] = await Promise.all([
      q(sb.from("game_config").select("clave,valor").in("clave", ["ligas", "puntos_1v1"])),
      q(sb.from("scores").select("puntos,partidas,ganadas,perdidas,empatadas").eq("user_id", yo).maybeSingle()),
    ]);
    const c = {}; (cfg.data || []).forEach(x => { c[x.clave] = x.valor; });
    const t = tramos(c.ligas), pts = Object.assign({}, PUNTOS_DEF, c.puntos_1v1 || {});
    const yoP = mio.data ? +mio.data.puntos || 0 : 0, i = ligaDe(yoP, t), [desde, hasta] = limites(t, i);
    const enTramo = b => { b = b.gte("puntos", desde); return hasta === null ? b : b.lt("puntos", hasta); };
    const sel = "user_id,puntos,partidas,ganadas,profiles(username,display_name,avatar_url)";
    const peticiones = [
      q(enTramo(sb.from("scores").select(sel)).order("puntos", { ascending: false }).order("ganadas", { ascending: false }).limit(MAX_FILAS)),
      q(enTramo(sb.from("scores").select("user_id", { count: "exact", head: true }))),
      q(sb.from("scores").select("user_id", { count: "exact", head: true }).gt("puntos", yoP)),
      q(sb.from("profiles").select("id", { count: "exact", head: true })),
      q(sb.from("scores").select(sel).order("puntos", { ascending: false }).order("ganadas", { ascending: false }).limit(MAX_FILAS)),
    ];
    // en el primer tramo entran también los que tienen cuenta y aún no han jugado online (sin fila en scores: 0 puntos)
    if (i === 0) {
      peticiones.push(q(sb.from("profiles").select("id,username,display_name,avatar_url,scores(user_id)").is("scores", null).order("username").limit(MAX_FILAS)).catch(() => null));
      peticiones.push(q(sb.from("profiles").select("id,scores(user_id)", { count: "exact", head: true }).is("scores", null)).catch(() => null));   // si fallan, la liga sale igual sin ellos
    }
    const [lista, nTramo, porEncima, nTotal, general, sinJugar, nSinJugar] = await Promise.all(peticiones);
    let filas = (lista.data || []).map(fila);
    if (i === 0 && sinJugar) filas = filas.concat((sinJugar.data || []).filter(r => !filas.some(f => f.id === r.id)).map(r => fila(Object.assign({ puntos: 0 }, r))));
    if (!filas.some(f => f.id === yo)) {   // yo siempre en mi tabla (aunque el tope de filas me deje fuera)
      const p = (window.CuentaOnline && window.CuentaOnline.perfil && window.CuentaOnline.perfil()) || {};
      filas.push({ id: yo, nombre: p.display_name || p.username || "Tú", usuario: p.username || "", puntos: yoP,
        partidas: mio.data ? +mio.data.partidas || 0 : 0, ganadas: mio.data ? +mio.data.ganadas || 0 : 0 });
    }
    const tam = (nTramo.count || 0) + (i === 0 ? (nSinJugar && nSinJugar.count) || 0 : 0);
    const enLiga = ordenar(filas), general2 = ordenar((general.data || []).map(fila));
    if (miAvatar) enLiga.concat(general2).forEach(f => { if (f.id === yo) f.avatar = miAvatar; });
    const miPuestoLiga = (enLiga.find(f => f.id === yo) || {}).puesto || 1;
    try { localStorage.setItem(LS_LIGA, t[i].nombre); } catch (e) {}
    return { tramos: t, puntos1v1: pts, liga: i, yo, mis: { puntos: yoP, partidas: mio.data ? +mio.data.partidas || 0 : 0,
        ganadas: mio.data ? +mio.data.ganadas || 0 : 0, perdidas: mio.data ? +mio.data.perdidas || 0 : 0 },
      enLiga, tamLiga: Math.max(tam, enLiga.length), puestoLiga: miPuestoLiga,
      puestoGeneral: (porEncima.count || 0) + 1, total: Math.max(nTotal.count || 0, 1), general: general2, temporada };
  }

  // ───────────────────────────── Vista
  const st = { vista: "liga", datos: null, cargando: false, error: "", cont: null, sb: null, yo: null };
  const IMG = n => { const L = window.LIGAS_IMG || {}; return L[n] ? `<img src="${L[n]}" width="56" height="56" alt="">` : ""; };
  function tabla(filas, yo, marcarTramo, bajan) {
    if (!filas.length) return `<p class="nota">Todavía no hay jugadores aquí.</p>`;
    return filas.map((f, k) => `<div class="fila-r ${f.id === yo ? "yo" : ""} ${bajan && k >= filas.length - bajan ? "descenso" : ""}" data-jugador="${esc(f.id)}"><span class="pos">${f.puesto}</span>`
      + ((typeof window.avatarJugador === "function" && window.avatarJugador(f.avatar, 28))
        || `<span class="liga-ini" aria-hidden="true">${esc((f.nombre || "?").trim().charAt(0).toUpperCase())}</span>`)
      + `<span class="nm">${esc(f.nombre)}${f.usuario ? ` <small>@${esc(f.usuario)}</small>` : ""}${marcarTramo ? ` <small>· ${esc(marcarTramo(f.puntos))}</small>` : ""}</span>`
      + `<span class="pt">${f.puntos} pts<small>${f.ganadas}/${f.partidas} ganadas</small></span></div>`).join("");
  }
  // temporada en curso, premios de mi liga, reinicio y mi último resultado (solo con la migración de temporadas)
  const LS_VISTA = "patrullan2_temporada_vista";
  function bloqueTemporada(d) {
    const T = d.temporada; if (!T) return "";
    const fin = new Date(T.temporada.fin), ms = Math.max(0, fin - new Date(T.ahora || Date.now()));
    const dias = Math.floor(ms / 864e5), horas = Math.floor(ms % 864e5 / 36e5), min = +T.minimo_partidas || 0;
    const l = d.tramos[d.liga], pr = ((T.premios || {})[l.nombre] || []).map(x => +x || 0);
    const prem = pr.length >= 4 ? `1.º ${pr[0]} · 2.º ${pr[1]} · 3.º ${pr[2]} · resto ${pr[3]} ${window.Simbolos?.svg("moneda",17)||"monedas"}` : "sin premios";
    const n = Math.max(0, +T.descienden || 0), inf = d.liga > 0 ? d.tramos[d.liga - 1] : null;
    const u = T.ultima;
    const ult = u ? `<div class="liga-ultima" id="liga-ultima"><b>Temporada ${+u.season_id}:</b> ${u.puesto_liga
      ? `quedaste ${+u.puesto_liga}.º de ${+u.jugadores_liga} en ${esc(u.liga)}${+u.monedas ? ` · <b>+${+u.monedas} ${window.Simbolos?.svg("moneda",17)||"monedas"}</b> a tu cuenta` : ""}`
      : "no jugaste partidas online, sin puesto ni premio"}.${u.desciende ? ` Quedaste entre los últimos de ${esc(u.liga)} y <b>descendiste</b>: empezaste la siguiente con ${+u.puntos_despues} pts.` : ""}</div>` : "";
    return `<div class="tarjeta" id="liga-temporada" style="font-size:13px;line-height:1.5">
  <b>Temporada ${+T.temporada.id}</b> · termina el ${fin.toLocaleDateString("es-ES", { day: "numeric", month: "long" })} <span id="liga-quedan">(quedan ${dias} d ${horas} h)</span><br>
  Premios en ${esc(l.nombre)}: ${prem}${min > 0 ? ` si juegas al menos ${min} partida${min === 1 ? "" : "s"} online en la temporada` : ""}.<br>
  ${inf && n ? `Al terminar, después de cobrar, los ${n} últimos de ${esc(l.nombre)} descienden a ${esc(inf.nombre)} (empiezan con ${inf.desde} pts); quien no juega en la temporada es el primero en bajar. Nunca baja más de la mitad de la liga.` : "Sin liga no desciende."}${ult}</div>`;
  }
  function avisarResultado(d) {
    const u = d && d.temporada && d.temporada.ultima; if (!u) return;
    let vista = 0; try { vista = +localStorage.getItem(LS_VISTA) || 0; } catch (e) {}
    if (+u.season_id <= vista) return;
    try { localStorage.setItem(LS_VISTA, String(+u.season_id)); } catch (e) {}
    if (typeof window.toast === "function") window.toast((u.puesto_liga ? `Temporada ${+u.season_id} cerrada: ${+u.puesto_liga}.º en ${u.liga}${+u.monedas ? ` · +${+u.monedas} [[moneda]]` : ""}` : `Temporada ${+u.season_id} cerrada`) + (u.desciende ? " · desciendes de liga" : ""), true);
  }
  // cuántas filas de «Mi liga» están en zona de descenso (orientativo: por puntos actuales; el cierre pone primero a
  // quienes no han jugado en la temporada)
  function zonaDescenso(d) {
    const T = d.temporada; if (!T || d.liga === 0 || d.tamLiga > d.enLiga.length) return 0;
    return Math.min(Math.max(0, +T.descienden || 0), Math.floor(d.enLiga.length / 2));
  }
  function html() {
    if (st.error) return `<div class="tarjeta centrar" id="liga-error"><b>No se pudo cargar la liga</b><p>${esc(st.error)}</p><button class="btn azul peq" data-olliga="recargar">Reintentar</button></div>`;
    const d = st.datos;
    if (!d) return `<div class="tarjeta centrar" id="liga-cargando">Cargando la liga…</div>`;
    const t = d.tramos, l = t[d.liga], sig = t[d.liga + 1], p = d.puntos1v1;
    const nombreTramo = n => t[ligaDe(n, t)].nombre;
    return `<div class="tarjeta liga-cab" id="liga-real">
  ${IMG(l.nombre)}<b>${esc(l.nombre)}</b>
  <div class="ligas-placas" aria-label="Ligas">${t.map((x, k) => `<div class="liga-placa" ${k === d.liga ? 'aria-current="true"' : ""}>${IMG(x.nombre)}<span>${esc(x.nombre)}<small>${x.desde}+ pts</small></span></div>`).join("")}</div>
  <div>Tienes <strong id="liga-mis-puntos">${d.mis.puntos} pts</strong> · ${d.mis.ganadas} ganadas de ${d.mis.partidas} partidas</div>
  <div>Puesto <strong id="liga-puesto">${d.puestoLiga} de ${d.tamLiga}</strong> en ${esc(l.nombre)} · <span id="liga-puesto-general">${d.puestoGeneral} de ${d.total}</span> en la general</div>
  <div class="cuenta-letra">${sig ? `Te faltan <strong>${sig.desde - d.mis.puntos} pts</strong> para subir a ${esc(sig.nombre)}.` : "Estás en la liga más alta."}${d.liga > 0 ? ` Si bajas de ${l.desde} pts, vuelves a ${esc(t[d.liga - 1].nombre)}.` : ""}</div>
</div>
${bloqueTemporada(d)}
<div class="seg" role="group" aria-label="Clasificación" style="margin:10px auto;max-width:320px">
  <button class="${st.vista === "liga" ? "on" : ""}" aria-pressed="${st.vista === "liga"}" data-olliga="vista" data-id="liga">Mi liga</button>
  <button class="${st.vista === "general" ? "on" : ""}" aria-pressed="${st.vista === "general"}" data-olliga="vista" data-id="general">General</button>
</div>
<h3 class="sec">${st.vista === "liga" ? `Clasificación de ${esc(l.nombre)}` : "Clasificación general"} <span><button class="btn sec peq" data-olliga="recargar">Actualizar</button></span></h3>
<div class="tarjeta" style="padding:8px" id="liga-tabla">${st.vista === "liga" ? tabla(d.enLiga, d.yo, null, zonaDescenso(d)) : tabla(d.general, d.yo, nombreTramo)}</div>
${(st.vista === "liga" ? d.tamLiga : d.total) > MAX_FILAS ? `<p class="nota">Se muestran los ${MAX_FILAS} primeros.</p>` : ""}
<div class="tarjeta" style="font-size:12.5px;line-height:1.5"><b>Liga entre jugadores reales.</b> Están todos los agentes con cuenta, de cualquier lugar, sin bots. Los puntos salen solo de las partidas online 1 contra 1: ganar ${p.ganador >= 0 ? "+" : ""}${p.ganador}, perder ${p.perdedor}, empatar ${p.empate >= 0 ? "+" : ""}${p.empate}, y nunca bajan de 0. Con tus puntos subes o bajas de liga, y en cada liga te comparas con quienes están en ella.${d.temporada ? " Cada temporada dura 14 días: al cerrar se reparten los premios y los últimos de cada liga descienden." : ""} Las partidas locales no cuentan.</div>`;
  }
  function pintarSiVisible() { if (st.cont && st.cont.isConnected) st.cont.innerHTML = html(); }
  async function recargar() {
    if (st.cargando) return;
    st.cargando = true; st.error = "";
    pintarSiVisible();
    try { st.datos = await cargar(st.sb, st.yo); avisarResultado(st.datos); }
    catch (e) { st.datos = null; st.error = e && e.code === "P0001" && e.message ? e.message : "Comprueba la conexión e inténtalo de nuevo."; }
    finally { st.cargando = false; pintarSiVisible(); }
    if (typeof window.refrescarLigaTop === "function") window.refrescarLigaTop();
  }
  function pintar(cont, sb, yo) {
    const otro = st.yo !== yo;
    st.cont = cont; st.sb = sb;
    if (otro) { st.yo = yo; st.datos = null; st.vista = "liga"; }
    pintarSiVisible();
    recargar();
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-olliga]");
    if (!b || !st.cont || !st.cont.contains(b)) return;
    if (b.dataset.olliga === "recargar") recargar();
    else if (b.dataset.olliga === "vista") { st.vista = b.dataset.id === "general" ? "general" : "liga"; pintarSiVisible(); }
  });

  window.LigaOnline = { pintar, ligaGuardada: () => { try { return localStorage.getItem(LS_LIGA); } catch (e) { return null; } },
    util: { tramos, ligaDe, limites, ordenar, esc } };
})();
