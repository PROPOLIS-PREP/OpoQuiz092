/* Premio compartido por los tres cuerpos. Solo se guarda la propiedad en perfil.inv.
   La ficha activa sigue siendo independiente en la taquilla de cada cuerpo. */
(function () {
  "use strict";
  const id = "f_horizonte", n = "Horizonte GT", valor = 2500;
  const requisito = "Gana el nivel 6 de Historia en difícil";

  // Miniatura vectorial con la misma orientación y peana que las fichas del tablero.
  const radios = Array.from({length: 10}, (_, i) =>
    `<path transform="rotate(${i * 36})" d="M-2 -3L-2 -24L3 -26L0 -16L1 -3Z" fill="url(#metal)"/>`
  ).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
    width="320" height="254" viewBox="0 0 320 254" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient id="oro">
        <stop stop-color="#773701"/><stop offset=".14" stop-color="#ffbf09"/><stop offset=".23" stop-color="#ffeb73"/>
        <stop offset=".39" stop-color="#f49200"/><stop offset=".56" stop-color="#ffbf09"/><stop offset=".65" stop-color="#fff5a1"/>
        <stop offset=".73" stop-color="#ffa400"/><stop offset=".92" stop-color="#905000"/><stop offset="1" stop-color="#f6af00"/>
      </linearGradient>
      <linearGradient id="metal" x2=".35" y2="1">
        <stop stop-color="#ffd361"/><stop offset=".28" stop-color="#fffac6"/><stop offset=".58" stop-color="#dd8002"/>
        <stop offset=".83" stop-color="#ffca30"/><stop offset="1" stop-color="#fff3a7"/>
      </linearGradient>
      <linearGradient id="azul" x1=".7" x2=".4" y2="1">
        <stop stop-color="#85c3ff"/><stop offset=".24" stop-color="#254892"/><stop offset=".52" stop-color="#0a214d"/>
        <stop offset=".85" stop-color="#071832"/><stop offset="1" stop-color="#3456a3"/>
      </linearGradient>
      <linearGradient id="costado" x1=".46" y1=".28" x2=".63" y2=".71">
        <stop stop-color="#446dbc"/><stop offset=".36" stop-color="#0c2754"/><stop offset=".63" stop-color="#07122b"/>
        <stop offset="1" stop-color="#294278"/>
      </linearGradient>
      <linearGradient id="luna" x1=".1" x2=".83" y2=".61">
        <stop stop-color="#afedff"/><stop offset=".2" stop-color="#5191c3"/><stop offset=".48" stop-color="#1b4264"/>
        <stop offset="1" stop-color="#0a172b"/>
      </linearGradient>
      <linearGradient id="led" x2="0" y2="1">
        <stop stop-color="#8efaff"/><stop offset=".24" stop-color="#1078ff"/><stop offset=".47" stop-color="#00ffff"/>
        <stop offset=".78" stop-color="#066aff"/><stop offset="1" stop-color="#031883"/>
      </linearGradient>
      <radialGradient id="destello">
        <stop stop-color="white"/><stop offset=".25" stop-color="#00eeff" stop-opacity=".85"/>
        <stop offset="1" stop-color="#1664ff" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="goma" cx=".62" cy=".4" r=".63">
        <stop offset=".5" stop-color="#080d1a"/><stop offset=".77" stop-color="#343644"/><stop offset=".93" stop-color="#070914"/>
      </radialGradient>
      <pattern id="rejilla" width="6" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 0L6 6M6 0L0 6" stroke="#424754" stroke-width=".8"/>
      </pattern>
      <g id="rueda">
        <path d="M0 -37H-10C-43 -37 -45 39 -10 39H0Z" fill="#121321" stroke="#080919" stroke-width="2"/>
        <ellipse rx="23" ry="38" fill="url(#goma)" stroke="#050814" stroke-width="2"/>
        <g transform="scale(.56 1)">
          <circle r="28" fill="#060a13" stroke="url(#metal)" stroke-width="2.8"/>
          <circle r="19" fill="#313543" stroke="#575968"/>
          <path d="M-16 -12L-11 -7L-10 5L-18 13Q-26 0 -16 -12Z" fill="#ef4423"/>
          ${radios}
          <circle r="6" fill="url(#metal)" stroke="#111522" stroke-width="2"/>
          <circle r="2" fill="#0a1322"/>
        </g>
      </g>
      <g id="insignia" fill="#ffcf34">
        <path d="M-15 0A15 15 0 0 1 15 0L5 -6L1 -2L-5 -9L-15 0"/>
        <path d="M-18 3L-5 -6L3 1L6 -3L18 3H-18M-14 5H14L0 11Z" fill="url(#metal)"/>
      </g>
    </defs>
    <path d="M5 162H315V186A155 65 0 0 1 5 186Z" fill="url(#oro)" stroke="#361700" stroke-width="3"/>
    <ellipse cx="160" cy="162" rx="155" ry="66" fill="url(#metal)" stroke="#9e5701" stroke-width="2"/>
    <ellipse cx="160" cy="161" rx="145" ry="60" fill="#383f59" stroke="#101427" stroke-width="4"/>
    <path d="M9 174C35 248 286 246 312 174" fill="none" stroke="#fff9bc" stroke-width="2"/>
    <path d="M60 200L245 118M105 214L278 138M155 220L295 158M221 210L300 175M159 128L257 201M117 129L230 212M73 130L190 218M35 138L139 218" stroke="#202435" opacity=".55"/>
    <path d="M20 166Q14 180 56 194L148 206Q162 209 183 204L299 144L283 86Z" fill="#050814" opacity=".75"/>
    <path d="M15 133L16 166Q21 184 47 176L119 180L138 193H164L291 130L303 97Z" fill="#090a15"/>
    <use xlink:href="#rueda" transform="translate(286 103) rotate(9) scale(.86)"/>
    <use xlink:href="#rueda" transform="translate(166 160) rotate(9)"/>
    <g stroke="#060b17" stroke-width="2.6">
      <path d="M70 74Q50 68 56 58Q67 54 74 61L78 73Z" fill="url(#azul)"/>
      <path d="M267 45L271 28L304 21L315 26L305 31L298 40Z" fill="#121d35"/>
      <path d="M5 151L9 116Q16 91 73 70Q111 31 139 20Q164 12 213 12Q249 14 279 34L306 41Q316 48 314 71L309 102L306 107Q311 63 293 62Q262 60 256 128L187 162Q194 115 170 114Q143 114 134 179L112 185L31 175L5 165Z" fill="url(#azul)"/>
    </g>
    <path d="M119 126L178 84L281 42Q307 35 313 47L311 93Q310 56 293 60Q261 61 254 128L190 158Q192 108 168 112Q139 118 132 177L120 180Z" fill="url(#costado)"/>
    <path d="M7 120Q15 109 26 113L43 128L84 133Q124 113 158 109L131 135L124 170L87 175L11 156Z" fill="url(#azul)"/>
    <path d="M26 112Q45 89 78 71L179 82Q117 104 91 129L47 124Z" fill="#071530" opacity=".62"/>
    <path d="M46 124L92 72L109 74L59 126Z M63 126L114 74L119 75L68 127Z" fill="url(#metal)"/>
    <path d="M18 105Q33 89 72 75L36 94L30 110ZM104 117Q129 97 177 84Q134 95 104 117" fill="#92dfff"/>
    <path d="M34 111L52 98L62 96L44 110ZM94 113L113 99L129 99L104 112Z" fill="#061023"/>
    <path d="M47 125L90 76L51 125M95 120L116 103L152 92L118 106Z" fill="#ffffec" opacity=".6"/>
    <use xlink:href="#insignia" transform="matrix(.64 .05 -.54 .45 117 88)"/>
    <path d="M72 71Q104 36 139 22Q191 18 215 28Q198 44 179 82Z" fill="url(#luna)" stroke="#070e1c" stroke-width="5"/>
    <path d="M83 69L141 26L155 25L101 71ZM106 72L161 25L168 25L113 73Z" fill="#b9f4ff" opacity=".32"/>
    <path d="M77 72L101 62L176 70L180 81Z" fill="#061224" opacity=".39"/>
    <path d="M188 78Q207 40 225 31Q247 23 274 45Z" fill="url(#luna)" stroke="#060c18" stroke-width="4"/>
    <path d="M197 67Q218 37 230 32Q240 29 253 36L238 38Z" fill="#98d7ff" opacity=".47"/>
    <path d="M232 30L241 60L246 58L236 30Z" fill="#080c15"/>
    <path d="M77 60Q122 13 165 15L212 14M181 76Q216 9 254 30" stroke="#c6eaff" stroke-width="2" fill="none"/>
    <path d="M189 86L278 52L257 70L247 104L204 134L190 120Z" fill="none" stroke="#090f21" stroke-width="1.5"/>
    <path d="M118 145Q146 97 176 108Q141 105 118 145M192 141L221 128L193 145ZM264 61Q291 39 300 48Q289 44 264 61" fill="#6ba6f5"/>
    <path d="M141 110Q225 70 284 47M302 28L312 26" stroke="#bceaff" opacity=".68" stroke-width="1.3"/>
    <path d="M185 92L265 60L254 72L191 100Z M192 104L253 76L252 79L193 107Z" fill="url(#metal)"/>
    <path d="M193 156L254 126L255 102L247 112L216 137L192 144Z" fill="#040919"/>
    <path d="M193 149L249 120L254 110L248 125L192 152Z" fill="url(#metal)"/>
    <path d="M239 95L263 72L252 106L228 124Z" fill="#030b1a"/>
    <path d="M239 95L263 72L255 86L248 88L229 122Z" fill="#618ad0"/>
    <use xlink:href="#insignia" transform="matrix(.89 -.41 0 .99 216 110)"/>
    <path d="M179 86L200 72L222 61Q231 66 225 74Q213 82 204 79L191 86Z" fill="#060916" stroke="#060916" stroke-width="2"/>
    <path d="M203 74Q211 61 223 62L227 68L219 73Z" fill="url(#metal)"/>
    <path d="M13 104L40 126L17 124L10 117ZM83 131L149 105L129 132L97 135Z" fill="#071629" stroke="#090914" stroke-width="3"/>
    <path d="M14 110L31 123L18 120L14 116ZM96 130L142 111L127 128L103 131Z" fill="#edffff" stroke="#52deff" stroke-width="2"/>
    <path d="M311 47L301 48L313 63Z" fill="#ff333e" stroke="#821124" stroke-width="2"/>
    <path d="M10 133L28 137L39 155L21 156L7 149ZM34 136L86 141L78 162L42 158ZM90 142L124 138L122 161L85 165Z" fill="#030917" stroke="#050812" stroke-width="2"/>
    <path d="M34 136L86 141L78 162L42 158ZM90 142L124 138L122 161L85 165Z" fill="url(#rejilla)"/>
    <path d="M37 134L83 138L88 141L120 136M17 128L30 130L42 156" stroke="#7894be" fill="none" opacity=".75"/>
    <path d="M6 152L28 162L83 168L125 166L131 154L133 179L110 184L31 175L4 164Z" fill="#07132a" stroke="#060812" stroke-width="2"/>
    <path d="M7 154L31 165L85 171L125 169L128 164L127 172L84 175L30 169L6 158Z" fill="url(#metal)"/>
    <path d="M5 163L30 173L111 181L130 176L110 182L31 175Z" fill="#8dadd2"/>
    <path d="M11 144L26 149M97 155L117 153" stroke="#5599e3" stroke-width="4"/>
    <path d="M11 143L26 148M97 154L117 152" stroke="#f1ffff" stroke-width="2"/>
    <path d="M43 144L54 145M66 146L77 147" stroke="#005aff" stroke-width="6"/>
    <ellipse cx="48" cy="145" rx="14" ry="12" fill="url(#destello)"/>
    <ellipse cx="72" cy="147" rx="14" ry="12" fill="url(#destello)"/>
    <path d="M43 144L54 145M66 146L77 147" stroke="#acffff" stroke-width="2"/>
    <path d="M160 19L169 10L230 17L225 24Z" fill="#0a1020"/>
    <path d="M151 12Q152 2 164 2L225 8Q236 9 236 19L227 22L151 15Z" fill="url(#led)" stroke="#021234" stroke-width="2.5"/>
    <path d="M161 5L218 11L231 13" fill="none" stroke="#bcefff" stroke-width="1.7"/>
    <path d="M184 6L177 11L176 17M211 8L204 13L203 19" fill="none" stroke="#092778" stroke-width="2"/>
    <ellipse cx="165" cy="11" rx="15" ry="12" fill="url(#destello)"/>
    <ellipse cx="215" cy="17" rx="15" ry="12" fill="url(#destello)"/>
    <path d="M161 11L170 12M211 16L222 17" stroke="#fff" stroke-width="3"/>
  </svg>`;
  const img = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

  // Se presenta aparte del catálogo de comprables para que no pueda salir en la tienda ni por azar.
  const destino = f => f === "municipal" ? perfil.avatar : albumDe(f);
  const mia = () => perfil.inv.includes(id);
  const puesta = f => mia() && destino(f).figura === id;

  function taquilla(f) {
    const activa = puesta(f), tengo = mia();
    const accion = activa ? "Puesto" : tengo ? "Ponérselo" : (window.Simbolos?.svg("candado",16)||"") + " " + requisito;
    return `<button type="button" class="item ${activa ? "puesto" : ""}" data-act="ficha-historia" data-id="${id}"
      style="margin-top:14px;width:100%;display:grid;grid-template-columns:84px 1fr;padding:10px;gap:8px;text-align:left;background:linear-gradient(120deg,var(--oro3),var(${activa ? "--oro4" : "--crema"}))">
      <img width="84" height="67" src="${img}" alt="" draggable="false">
      <span style="display:grid;gap:4px">
        <span style="font:900 17px var(--display)">${n}</span>
        <span>Exclusivo de Historia</span>
        <span>Valor de colección · ${valor.toLocaleString("es-ES", {useGrouping:true})} monedas</span>
        <span class="est">${accion}</span>
      </span>
    </button>`;
  }

  function equipar() {
    if (!mia()) return toast(requisito);
    destino(fuerzaGuardada()).figura = id;
    guardar();
    pintarAvatar();
  }

  window.HistoriaVehiculo = Object.freeze({id, n, img, valor, puesta, taquilla, equipar});
})();
