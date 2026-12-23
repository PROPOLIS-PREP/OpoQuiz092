// Service worker de Patrullan2: hace la app instalable y la deja abrir sin conexión.
// Estrategia: la página y los iconos se sirven de la red y se guardan; sin red, se usa lo guardado.
// Si cambias algo que deba renovarse a la fuerza, sube VERSION.
const VERSION = "v14.30-online25-reconexion1-fuerzas1-pn3d9-gc1-divisas3-pnciudad4-retrato2-retos2-sobre1-iconos1-logo7-historia1-musica2-simbolos2-moneda1-laurel2-desafio4-cartas-online2-panorama1-detalle2-clic1-zoom1-fichas1-psicos1-armas1-racha1-despliegue1-escalafon1-multiqa1-psicocomodin1-camararonda1-iniciativafija1-racharesultado1-ascenso1-privacidad1";
const CACHE = "propolis-patrullan2-v2-" + VERSION;
const BASE = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png",
  "./lib/supabase.min.js", "./online/config.js", "./online/cuenta.js", "./online/amigos.js", "./online/partidas.js", "./online/partida.js", "./online/monedero.js", "./juego/cupo.js", "./juego/premio-video.js", "./online/confirmado.html",
  "./assets/fuerzas/tablero-pn-textura-2248.jpg",
  "./juego/avatar-datos.js", "./juego/avatar-pm-img.js", "./juego/avatar.js", "./assets/fuerzas/tablero-gc-textura.webp"];

BASE.push("./juego/desafio.js", "./juego/desafio-ui.js", "./juego/desafio.css","./juego/psicotecnicos.js","./data/psicotecnicos/banco.js");
BASE.push("./juego/desafio-online-ui.js", "./online/liga.js", "./juego/historia-local.js", "./data/fuerzas/guardia_civil/catalogo.json", "./data/fuerzas/policia_nacional/catalogo.json", "./privacidad.html", "./eliminar-cuenta.html");
for(let i=1;i<=8;i++)BASE.push("./assets/cartas/iniciativa/ascenso/ascenso-"+i+".png");
for(const f of ["PM","GC","PN"])for(let i=1;i<=4;i++)BASE.push("./assets/cartas/psicotecnicos/"+f+"/"+f+"_0"+i+".png");
// Cartas de Iniciativa: una imagen por bloque y nivel, y una por copia de cada efecto (mismo reparto que Desafio.efectos).
for (const b of ["legislativo", "policial", "trafico", "penal", "ordenanzas", "social"])
  for (let n = 1; n <= 7; n++) BASE.push("./assets/cartas/iniciativa/preguntas/" + b + "-" + n + ".webp");
for (const [t, n] of [["aviso", 8], ["cuartel", 1], ["robo", 7], ["perdida", 2], ["puntos", 12]])
  for (let i = 1; i <= n; i++) BASE.push("./assets/cartas/iniciativa/efectos/" + t + "-" + i + ".webp");
BASE.push("./juego/historia.css", "./juego/simbolos.js", "./juego/historia.js", "./juego/historia-tableros.js",
  "./juego/historia-gc.js", "./juego/historia-vehiculo.js", "./juego/historia-premios.js");
BASE.push("./assets/fuerzas/policia_nacional/edificios/congreso.png", "./assets/fuerzas/policia_nacional/edificios/escuela-avila.png", "./assets/fuerzas/policia_nacional/edificios/sede-pn.png", "./assets/fuerzas/policia_nacional/edificios/moncloa.png");

BASE.push("./juego/musica.js", "./assets/audio/patrullan2/menu-policia-nacional.m4a", "./assets/audio/patrullan2/partida-guardia-civil.m4a", "./assets/audio/patrullan2/menu-guardia-civil.m4a", "./assets/audio/patrullan2/menu-municipal.m4a", "./assets/audio/patrullan2/partida-municipal.m4a", "./assets/audio/patrullan2/partida-policia-nacional.m4a", "./assets/audio/patrullan2/victoria.m4a");

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("propolis-patrullan2-v2-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  if (url.origin !== location.origin) return; // fuentes, Supabase, etc.: directo a la red
  // la página se revalida siempre con el servidor (no la sirve la caché HTTP del navegador aunque no haya caducado)
  // la página y los scripts propios se revalidan siempre (un .js viejo de la caché del navegador con la página nueva la rompe)
  const red = r.mode === "navigate" ? fetch(r.url, { cache: "no-cache", credentials: "same-origin" }) : url.pathname.endsWith(".js") ? fetch(r, { cache: "no-cache" }) : fetch(r);
  e.respondWith(
    red.then(res => {
      if (res.ok && res.status !== 206) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)); }
      return res;
    }).catch(() => caches.open(CACHE).then(cache => cache.match(r, {ignoreSearch:true}).then(c=>c||(r.mode==="navigate"?cache.match("./index.html"):Response.error()))))
  );
});
