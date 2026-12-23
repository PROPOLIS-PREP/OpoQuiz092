// Monedero de la cuenta (v2, saldo único): un solo saldo por cuenta, en el servidor (public.wallets), que la tienda
// gasta también sin conexión desde UN dispositivo autorizado (reserva del servidor). Ver la migración
// supabase/migrations/20261203120000_tienda_saldo_unico.sql. Se carga después de online/cuenta.js.
//
// DESACTIVADO: index.html solo lo usa con SALDO_UNICO encendido (hoy apagado). Apagado, todo sigue con perfil.monedas.
//
// · Estado por cuenta en el móvil (clave patrullan2_monedero_v1_<id de la cuenta>): último saldo y reserva que dio el
//   servidor y las compras hechas en este dispositivo. Sobrevive a reinicios. Cada cuenta tiene el suyo.
// · Con conexión, actualizar() concilia las compras pendientes, lee el saldo y crea o renueva la reserva de este
//   dispositivo con todo el saldo (si la tiene otro dispositivo, el servidor la rechaza y aquí no se puede gastar sin
//   conexión). Así, lo ganado online pasa a poder gastarse sin conexión en cuanto el móvil se actualiza.
// · comprar(item, precio): con reserva propia y bastante, la compra se hace al momento (también sin conexión): queda
//   pendiente con un id único y el juego entrega la pieza. Sin reserva propia, hace falta conexión y la pieza se
//   entrega cuando el servidor confirma. El precio solo sirve para decidir aquí si alcanza: el servidor cobra el de su
//   catálogo y nunca recibe importes.
// · sincronizar(): manda las pendientes con sus ids; el servidor devuelve el resultado guardado si ya las tenía, así
//   que reintentar o perder una respuesta no cobra dos veces ni entrega dos veces.
(function () {
  "use strict";
  const PREFIJO = "patrullan2_monedero_v1_";
  const MAX_RESUELTAS = 100;   // compras ya resueltas que se guardan (para enseñar las rechazadas)

  // dep: { uid, dispositivo, almacen: {leer(k), escribir(k, v)}, rpc(f, args) → Promise, aplicar(item), nuevoId() }
  function crearMonedero(dep) {
    const clave = PREFIJO + dep.uid;
    const vacio = () => ({ uid: dep.uid, monedas: null, reservado: 0, mia: false, otro: false, compras: [] });
    let e = (() => {
      try {
        const x = JSON.parse(dep.almacen.leer(clave) || "null");
        if (x && x.uid === dep.uid && Array.isArray(x.compras)) return Object.assign(vacio(), x);
      } catch (err) { /* estado roto: se empieza de cero y el servidor manda */ }
      return vacio();
    })();
    const guardar = () => dep.almacen.escribir(clave, JSON.stringify(e));
    const pendientes = () => e.compras.filter(c => c.estado === "pendiente");
    const gastoPendiente = () => pendientes().reduce((s, c) => s + c.precio, 0);
    let pedidas = 0, aplicada = 0;   // el estado de una respuesta vieja no pisa al de una más nueva

    function aplicarEstado(s, n) {
      if (!s || !Number.isInteger(s.monedas) || n < aplicada) return;
      aplicada = n;
      e.monedas = s.monedas; e.reservado = Number.isInteger(s.reservado) ? s.reservado : 0;
      e.mia = !!s.reserva_mia; e.otro = !!s.reserva_otro;
    }
    function recortar() {
      const resueltas = e.compras.filter(c => c.estado !== "pendiente");
      if (resueltas.length > MAX_RESUELTAS) {
        const fuera = new Set(resueltas.slice(0, resueltas.length - MAX_RESUELTAS));
        e.compras = e.compras.filter(c => !fuera.has(c));
      }
    }

    async function sincronizar() {
      const pend = pendientes().slice(0, 50);
      if (!pend.length) return true;
      const n = ++pedidas;
      const r = await dep.rpc("sync_purchases", { p_dispositivo: dep.dispositivo, p_compras: pend.map(c => ({ id: c.id, item: c.item })) });
      const entregar = [];
      for (const res of (r && r.resultados) || []) {
        const c = e.compras.find(x => x.id === res.id);
        if (!c || c.estado !== "pendiente" || (res.estado !== "confirmada" && res.estado !== "rechazada")) continue;
        c.estado = res.estado; c.motivo = res.motivo || null;
        if (res.estado === "confirmada" && !c.entregada) { c.entregada = true; entregar.push(c.item); }
      }
      aplicarEstado(r && r.estado, n);
      recortar(); guardar();                       // primero se guarda: una pieza nunca se entrega dos veces
      entregar.forEach(item => { try { dep.aplicar(item); } catch (err) { /* el juego registra su error */ } });
      return true;
    }

    async function actualizar() {
      await sincronizar();
      const n = ++pedidas;
      let s = await dep.rpc("wallet_status", { p_dispositivo: dep.dispositivo });
      if (s && !s.reserva_otro) {
        try { s = await dep.rpc("reserve_offline", { p_dispositivo: dep.dispositivo }); } catch (err) { /* se queda el estado leído */ }
      }
      aplicarEstado(s, n); guardar();
      return true;
    }

    async function comprar(item, precio) {
      if (typeof item !== "string" || !Number.isInteger(precio) || precio <= 0) return { ok: false, motivo: "datos" };
      const id = dep.nuevoId();
      if (e.mia && precio <= gastable()) {
        // con la reserva de este dispositivo: al momento, también sin conexión
        e.compras.push({ id, item, precio, estado: "pendiente", entregada: true, t: Date.now() });
        guardar();
        sincronizar().catch(() => { /* se concilia al reconectar */ });
        return { ok: true, entregar: true, id };
      }
      // sin reserva propia: solo con conexión; la pieza se entrega cuando el servidor confirma
      e.compras.push({ id, item, precio, estado: "pendiente", entregada: false, t: Date.now() });
      guardar();
      try { await sincronizar(); }
      catch (err) { return { ok: false, motivo: "sin_conexion", pendiente: true, id }; }   // se reenvía al reconectar, con el mismo id
      const c = e.compras.find(x => x.id === id);
      return c && c.estado === "confirmada" ? { ok: true, entregar: false, id } : { ok: false, motivo: (c && c.motivo) || "datos", id };
    }

    function saldo() { return e.monedas === null ? null : Math.max(0, e.monedas - gastoPendiente()); }
    function gastable() { return e.mia ? Math.max(0, e.reservado - gastoPendiente()) : 0; }

    return {
      uid: dep.uid, comprar, sincronizar, actualizar, saldo, gastable,
      mia: () => e.mia, otro: () => e.otro,
      pendientes: () => pendientes().length,
      rechazadas: () => e.compras.filter(c => c.estado === "rechazada").map(c => ({ id: c.id, item: c.item, motivo: c.motivo })),
    };
  }

  if (typeof module !== "undefined" && module.exports) { module.exports = { crearMonedero, PREFIJO }; return; }

  // ───────────────────────────── En el juego
  const sb = window.CuentaOnline.cliente;
  const almacen = {
    leer: k => { try { return localStorage.getItem(k); } catch (err) { return null; } },
    escribir: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (err) { /* sin almacenamiento */ } },
  };
  const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function dispositivo() {   // id aleatorio de este dispositivo (no identifica a la persona)
    let d = almacen.leer("patrullan2_dispositivo");
    if (!d || !RE_UUID.test(d)) { d = crypto.randomUUID(); almacen.escribir("patrullan2_dispositivo", d); }
    return d;
  }
  const usuario = () => { const s = window.CuentaOnline.sesion(); return (s && s.user && s.user.id) || null; };
  let actual = null;
  function paraCuenta() {
    const uid = usuario();
    if (!uid) return null;
    if (!actual || actual.uid !== uid) {
      actual = crearMonedero({
        uid, dispositivo: dispositivo(), almacen, nuevoId: () => crypto.randomUUID(),
        aplicar: item => { if (typeof window.efectoCompra === "function") window.efectoCompra(item); },
        // nunca una llamada de esta cuenta con la sesión de otra
        rpc: async (f, args) => {
          if (usuario() !== uid) throw new Error("La sesión ha cambiado");
          const { data, error } = await sb.rpc(f, args);
          if (error) throw error;
          return data;
        },
      });
      almacen.escribir("patrullan2_monedero_cuenta", uid);   // para cargar el monedero al abrir el juego sin conexión
    }
    return actual;
  }
  let ultimo = usuario();
  sb.auth.onAuthStateChange((evento, sesion) => {
    const id = (sesion && sesion.user && sesion.user.id) || null;
    if (id === ultimo) return;                     // renovar el token no cambia de cuenta
    ultimo = id; actual = null;
    if (!id) almacen.escribir("patrullan2_monedero_cuenta", null);
    if (typeof pintarTop === "function") setTimeout(pintarTop, 0);
  });
  window.Monedero = { actual: paraCuenta };
})();
