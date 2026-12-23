/* AVATAR POR CAPAS (Municipal, Guardia Civil y Policía Nacional).
   Datos: juego/avatar-datos.js (AVATAR_DATOS, uno por cuerpo, sacado de su manifest.json). Capas de Municipal incrustadas en
   juego/avatar-pm-img.js (funciona también sin servidor); las de GC y PN, en assets/avatar/gc|pn/.
   Montaje (el de Probador.html de cada carpeta, sobre un lienzo de 512):
     1. La peana a tamaño completo, si se ha elegido (y se pide con peana).
     2. Un grupo de 512 con el fondo (recortado con un círculo de radioFondoConMarco en 256,256 si hay marco), el personaje y
        el marco, por ese orden. El personaje son todas sus capas juntas (uniforme, cabeza, vello, gafas, equipo), escaladas
        al rectángulo de composicion.personaje (prioridad conMarco, conFondo, soloPeana, normal), con su recorte circular
        opcional centrado en 256,256 del grupo. El marco va por delante (tapa los brazos).
     3. El grupo, en composicion.medallon.conPeana si hay peana y además fondo o marco; si no, en normal.
   Con el casco de moto, las gafas usan su capa conMoto. Una cabeza, un uniforme, un marco y una peana siempre (de serie, los más sencillos); el resto, uno por grupo como mucho,
   salvo Equipo, que admite varios. Lo que no es del personaje (bigote y barba solo para chico) se quita al cambiar.
   Cada combinación se dibuja una vez y se guarda como imagen; los <img data-avp2> se actualizan al terminar. */
(function () {
  "use strict";
  const D = window.AVATAR_DATOS || {}, PMIMG = window.AVATAR_PM_IMG || {};
  const GRUPOS = ["cabeza", "uniforme", "vello", "gafas", "equipo", "fondo", "marco", "peana"];
  const OBLIGATORIOS = ["cabeza", "uniforme", "marco", "peana"], OPCIONALES = ["vello", "gafas", "fondo"];
  const PERSONAJE = ["uniforme", "cabeza", "vello", "gafas", "equipo"];
  const SEXOS = ["chico", "chica"];
  const indice = {};
  for (const c in D) { indice[c] = {}; for (const a of D[c].articulos) indice[c][a.id] = a; }
  const cuerpoOk = c => (typeof c === "string" && Object.hasOwn(D, c)) ? c : "municipal";
  const articulo = (c, id) => { c = cuerpoOk(c); return typeof id === "string" && indice[c] && Object.hasOwn(indice[c], id) ? indice[c][id] : null; };
  const valeSexo = (a, s) => !a.solo || a.solo.includes(s);
  const PREFIJOS = { gca_: "guardia_civil", pna_: "policia_nacional" };
  const cuerpoDeArticulo = id => { for (const p in PREFIJOS) if (typeof id === "string" && id.startsWith(p)) return PREFIJOS[p]; return "municipal"; };

  function inicio(c, sexo) {
    c = cuerpoOk(c);
    const r = { sexo: SEXOS.includes(sexo) ? sexo : "chico", cabeza: "", uniforme: "", vello: "", gafas: "", equipo: [], fondo: "", marco: "", peana: "" };
    if (D[c]) for (const id of D[c].inicio) { const a = articulo(c, id); if (a) r[a.g] = id; }
    return r;
  }
  /* deja solo piezas que existen, de su grupo y válidas para el personaje; cabeza, uniforme, marco y peana nunca quedan vacíos */
  function normalizar(c, av) {
    c = cuerpoOk(c); av = av && typeof av === "object" ? av : {};
    const s = SEXOS.includes(av.sexo) ? av.sexo : "chico", r = inicio(c, s);
    for (const g of GRUPOS) {
      if (g === "equipo") {
        const l = Array.isArray(av.equipo) ? av.equipo : [];
        r.equipo = [...new Set(l)].filter(id => { const a = articulo(c, id); return a && a.g === "equipo" && valeSexo(a, s); }).slice(0, 4);
        continue;
      }
      const a = articulo(c, av[g]);
      if (a && a.g === g && valeSexo(a, s)) r[g] = a.id; else if (OPCIONALES.includes(g)) r[g] = "";
    }
    if (typeof av.figura === "string") r.figura = av.figura;
    return r;
  }
  /* equipar una pieza: en Equipo se añade o se quita; en los opcionales, la misma pieza otra vez la quita */
  function aplicar(c, av, id) {
    c = cuerpoOk(c); av = normalizar(c, av);
    const a = articulo(c, id); if (!a || !valeSexo(a, av.sexo)) return av;
    const r = Object.assign({}, av, { equipo: av.equipo.slice() });
    if (a.g === "equipo") { const i = r.equipo.indexOf(id); if (i >= 0) r.equipo.splice(i, 1); else r.equipo.push(id); }
    else if (OBLIGATORIOS.includes(a.g)) r[a.g] = id;
    else r[a.g] = r[a.g] === id ? "" : id;
    return r;
  }
  /* probarse una pieza (vista previa de la tienda): se pone, nunca se quita */
  function poner(c, av, id) {
    c = cuerpoOk(c); av = normalizar(c, av);
    const a = articulo(c, id); if (!a) return av;
    const r = Object.assign({}, av, { equipo: av.equipo.slice() });
    if (!valeSexo(a, r.sexo)) r.sexo = a.solo[0];
    if (a.g === "equipo") { if (!r.equipo.includes(id)) r.equipo.push(id); } else r[a.g] = id;
    return normalizar(c, r);
  }

  /* avatar antiguo de Municipal (agente_m/agente_f + gorra, extra, fondo, marco, base) → el nuevo */
  const ANT = {
    gorra: { plato: "plato", boina: "boina", lana: "lana", casco_bici: "bici", casco_moto: "moto", intervencion: "tactico" },
    extra: { gafas: "aviador", bigote: "bigote", radio: "walkie", pinganillo: "microfono" },
    fondo: { retiro: "fondo_parque_retiro", granvia: "fondo_gran_via", alcala: "fondo_puerta_alcala", atardecer: "fondo_templo_de_debod", cibeles: "fondo_palacio_cibeles", kio: "fondo_cuatro_torres" },
    marco: { bronce: "marco_bronce_clasico", plata: "marco_plata_pulida", platino: "marco_platino_estrellas", laureles: "marco_oro_laureles", marco_damero: "marco_damero_azul" },
    base: { b_clasica: "peana_asfalto", b_damero: "peana_damero", b_adoquin: "peana_adoquin_madrileno", b_cesped: "peana_cesped", b_neon: "peana_marmol_neon", b_oro: "peana_ladrillo_rojo" },
  };
  const idAntiguo = k => { for (const t in ANT) if (Object.hasOwn(ANT[t], k)) return ANT[t][k]; return null; };
  const esAntiguo = av => !!(av && typeof av === "object" && !SEXOS.includes(av.sexo) && ("agente" in av || "gorra" in av || "extra" in av || "base" in av));
  function desdeAntiguo(av) {
    if (!av || typeof av !== "object") return inicio("municipal");
    if (!esAntiguo(av)) return av;
    const de = (t, k) => typeof k === "string" && Object.hasOwn(ANT[t], k) ? ANT[t][k] : "";   // solo claves propias
    const ex = de("extra", av.extra);
    const r = { sexo: av.agente === "agente_f" ? "chica" : "chico", cabeza: de("gorra", av.gorra) || "plato", uniforme: "local",
      vello: ex === "bigote" && av.agente !== "agente_f" ? "bigote" : "", gafas: ex === "aviador" ? "aviador" : "",
      equipo: ex === "walkie" || ex === "microfono" ? [ex] : [], fondo: de("fondo", av.fondo), marco: de("marco", av.marco), peana: de("base", av.base) };
    if (typeof av.figura === "string") r.figura = av.figura;
    return r;
  }

  /* azar para los bots: personaje, cabeza, uniforme, marco y peana siempre (a veces los de serie); lo demás, a veces */
  function azar(c, rnd) {
    c = cuerpoOk(c); rnd = typeof rnd === "function" ? rnd : Math.random;
    const s = rnd() < .5 ? "chico" : "chica", del = g => D[c].articulos.filter(a => a.g === g && valeSexo(a, s));
    const uno = g => { const l = del(g); return l.length ? l[Math.floor(rnd() * l.length)].id : ""; };
    const r = inicio(c, s);
    r.cabeza = uno("cabeza") || r.cabeza; r.uniforme = uno("uniforme") || r.uniforme;
    if (rnd() < .5) r.marco = uno("marco") || r.marco;
    if (rnd() < .5) r.peana = uno("peana") || r.peana;
    for (const g of OPCIONALES) if (rnd() < (g === "peana" ? .35 : .45)) r[g] = uno(g);
    if (rnd() < .3) { const e = uno("equipo"); if (e) r.equipo = [e]; }
    return normalizar(c, r);
  }

  // ───────────────────────────── Dibujo
  const imagenes = new Map(), cache = new Map(), pendientes = new Map();
  const ruta = (c, r) => (c === "municipal" && PMIMG[r]) ? PMIMG[r] : (D[c] ? D[c].base + r : r);
  function cargar(src) {
    if (!imagenes.has(src)) imagenes.set(src, new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }));
    return imagenes.get(src);
  }
  function capasPersonaje(c, av) {
    const moto = av.cabeza === D[c].casco, l = [];
    for (const g of PERSONAJE) {
      const ids = g === "equipo" ? av.equipo : av[g] ? [av[g]] : [];
      for (const id of ids) { const a = articulo(c, id); if (a) l.push(((moto && a.moto) ? a.moto : a.capa).replace("{sexo}", av.sexo)); }
    }
    return l;
  }
  const clave = (c, av, peana) => [c, av.sexo, av.cabeza, av.uniforme, av.vello, av.gafas, av.equipo.join("+"), av.fondo, av.marco, peana ? av.peana : ""].join("|");
  const lienzo = n => { const x = document.createElement("canvas"); x.width = x.height = n; return x; };
  async function componer(c, av, peana, lado) {
    const M = D[c].composicion, K = lado / 512, base = peana && av.peana ? articulo(c, av.peana) : null, bg = articulo(c, av.fondo), fr = articulo(c, av.marco);
    const capas = capasPersonaje(c, av);
    const [ib, ibg, ifr, ...ips] = await Promise.all([base && cargar(ruta(c, base.capa)), bg && cargar(ruta(c, bg.capa)), fr && cargar(ruta(c, fr.capa)), ...capas.map(r => cargar(ruta(c, r)))]);
    const out = lienzo(lado), o = out.getContext("2d"); o.imageSmoothingQuality = "high";
    if (ib) o.drawImage(ib, 0, 0, lado, lado);
    const grupo = lienzo(lado), g = grupo.getContext("2d"); g.imageSmoothingQuality = "high";
    if (ibg) { g.save(); if (ifr) { g.beginPath(); g.arc(256 * K, 256 * K, M.radioFondoConMarco * K, 0, Math.PI * 2); g.clip(); } g.drawImage(ibg, 0, 0, lado, lado); g.restore(); }
    const per = lienzo(lado), pc = per.getContext("2d"); pc.imageSmoothingQuality = "high";
    for (const im of ips) if (im) pc.drawImage(im, 0, 0, lado, lado);
    const caja = M.personaje[ifr ? "conMarco" : ibg ? "conFondo" : ib ? "soloPeana" : "normal"];
    g.save();
    if (caja[3]) { g.beginPath(); g.arc(256 * K, 256 * K, caja[3] * K, 0, Math.PI * 2); g.clip(); }
    g.drawImage(per, caja[0] * K, caja[1] * K, caja[2] * K, caja[2] * K);
    g.restore();
    if (ifr) g.drawImage(ifr, 0, 0, lado, lado);
    const med = M.medallon[ib && (ibg || ifr) ? "conPeana" : "normal"];
    o.drawImage(grupo, med[0] * K, med[1] * K, med[2] * K, med[2] * K);
    try { const u = out.toDataURL("image/webp", .9); return u.startsWith("data:image/webp") ? u : out.toDataURL("image/png"); }
    catch (e) { return null; }   // lienzo «contaminado» (imágenes de otro origen sin servidor): se queda la imagen vacía
  }
  function repintar(k, u) { document.querySelectorAll("img[data-avp2]").forEach(el => { if (el.dataset.avp2 === k) el.src = u; }); }
  /* imagen del avatar: {url, k}. url es null si aún se está dibujando; al terminar se actualizan los <img data-avp2="k"> */
  function imagen(c, av, op) {
    c = cuerpoOk(c); av = normalizar(c, av); op = op || {};
    const lado = op.lado > 200 ? 384 : 192, k = clave(c, av, !!op.peana) + "@" + lado;
    if (cache.has(k)) return { url: cache.get(k), k };
    if (!pendientes.has(k) && D[c]) pendientes.set(k, componer(c, av, !!op.peana, lado).then(u => { pendientes.delete(k); if (u) { cache.set(k, u); repintar(k, u); } }));
    return { url: null, k };
  }
  const icono = (c, a, sexo) => { c = cuerpoOk(c); return D[c].base + a.icono.replace("{sexo}", SEXOS.includes(sexo) ? sexo : "chico"); };
  const retrato = (c, sexo) => { c = cuerpoOk(c); return D[c] ? ruta(c, D[c].retratos[SEXOS.includes(sexo) ? sexo : "chico"]) : ""; };

  window.AvatarP2 = { cuerpos: Object.keys(D), grupos: GRUPOS, obligatorios: OBLIGATORIOS, opcionales: OPCIONALES, articulo, articulos: c => (D[cuerpoOk(c)] || { articulos: [] }).articulos,
    cuerpoDeArticulo, inicio, normalizar, aplicar, poner, desdeAntiguo, esAntiguo, idAntiguo, azar, imagen, icono, retrato, valeSexo };
})();
