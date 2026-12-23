/* Banco independiente: no modifica los catálogos de oposición. */
const Psicos = (() => {
  "use strict";
  const LIMITE = 60000;
  const HITOS = new Set(["salida","descanso","jefatura","juzgado"]);
  const sale = azar => azar < .33;
  const puntos = ms => Math.floor(Math.max(0, Math.min(1, (LIMITE-ms)/LIMITE))*500);
  function anterior(tab, pos, lineal = false) {
    for (let n=1; n<tab.length; n++) {
      const i=pos-n;
      if (lineal && i<0) break;
      const j=(i+tab.length)%tab.length;
      if (HITOS.has(tab[j].t)) return j;
    }
    return -1;
  }
  function orden(q, rng) {
    const o=[0,1,2,3];
    if(q.imagen||q.imagenes_opciones||q.opciones.some(x=>/^figura\b/i.test(x))) return o;
    for(let i=3;i>0;i--){const j=Math.floor(rng()*(i+1));[o[i],o[j]]=[o[j],o[i]]}
    return o;
  }
  const rutaArte = (cuerpo, id = 1) => {
    const f=({municipal:"PM",guardia_civil:"GC",policia_nacional:"PN"})[cuerpo]||"PM";
    return "assets/cartas/psicotecnicos/"+f+"/"+f+"_0"+((id-1)%4+1)+".png";
  };
  const disponibles=()=>typeof BANCO_PSICOS!=="undefined"&&BANCO_PSICOS.length===4000;
  let sesion=null;
  const jugadorActivo=()=>sesion&&viva(sesion)&&estado.fase==="psico-pregunta"&&!sesion.resuelta&&!sesion.p.bot&&!sesion.p.remoto?sesion.p:null;
  const restante=s=>Math.max(0,s.deadline-Date.now());
  const premioBase=s=>puntos(LIMITE-restante(s));
  function pintarComos(s){
    const c=$("#psico-como");if(!c)return;c.innerHTML=comodinesHTML(s.p);
    c.querySelectorAll(".como[data-c]").forEach(b=>{const k=b.dataset.c;if(s.usados.has(k)||(k==="sirena"&&s.p.doble)){b.disabled=true;b.classList.add("vacio")}});
  }
  function actualizar(s){
    const r=$("#psico-reloj");if(r)r.textContent=Math.ceil(restante(s)/1000)+" s · "+premioBase(s)*(s.p.doble?2:1)+" puntos";
  }
  function usar(tipo){
    const s=sesion,p=jugadorActivo();
    if(!p||!["mitad","tiempo","sirena"].includes(tipo)||restante(s)<=0||s.usados.has(tipo)||!p.com[tipo]||(tipo==="sirena"&&p.doble))return false;
    s.usados.add(tipo);p.com[tipo]--;
    if(tipo==="mitad"){
      const falsas=s.orden.filter(i=>i!==s.q.correcta);
      for(let k=falsas.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[falsas[k],falsas[j]]=[falsas[j],falsas[k]]}
      falsas.slice(0,s.orden.length-2).forEach(i=>{s.fuera.add(i);const b=$(`#carta-extra [data-psico="${i}"]`);if(b){b.disabled=true;b.style.opacity=".25";b.setAttribute("aria-disabled","true")}});
    }else if(tipo==="tiempo")s.deadline+=10000;
    else p.doble=true;
    sfx.comodin();pintarComodines();pintarComos(s);actualizar(s);return true;
  }
  function viva(s){return sesion===s&&estado===s.estado&&estado.activa&&estado.tok===s.tok}
  function imagen(svg, alt, max=200) {
    if(typeof svg!=="string"||!svg.startsWith("<svg")) return "";
    return '<img style="display:block;width:100%;max-width:'+max+'px;max-height:150px;object-fit:contain;margin:4px auto" src="'+escapar("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg))+'" alt="'+escapar(alt)+'">';
  }
  function carta(p) {
    if(!disponibles() || estado.fase==="psico-carta" || estado.fase==="psico-pregunta" || estado.fase==="psico-resultado") return;
    estado.fase="psico-carta";
    const e=estado, tok=e.tok;
    const empezar=()=>{if(estado===e&&e.activa&&e.tok===tok&&e.fase==="psico-carta") iniciar(p,seguir)};
    panelCarta({tipo:"accion",sello:"Carta de acción",color:"var(--naranja)",tit:"Psicotécnico",
      txt:"Tienes 60 segundos. Empiezas con 500 puntos y el premio baja mientras corre el reloj. Si aciertas, sumas un acierto a tu racha. Si fallas o se acaba el tiempo, retrocedes al hito anterior y pierdes la racha, salvo que un escudo la proteja.",
      extra:'<img alt="Carta: saca una carta del mazo de psicos" style="display:block;width:min(34vw,110px);margin:0 auto" src="'+rutaArte(cuerpoPartida())+'">',
      botones:[{txt:"Sacar pregunta",fn:empezar}]});
    if(p.bot)setTimeout(empezar,1000);
  }
  function iniciar(p, continuar) {
    if(!disponibles()||!estado.activa||estado.online||estado.fase==="psico-pregunta"||estado.fase==="psico-resultado") return false;
    const pool=estado.psicosVistos??=new Set();
    if(pool.size>=BANCO_PSICOS.length)pool.clear();
    const libres=BANCO_PSICOS.filter(x=>!pool.has(x.id));
    const q=libres[Math.floor(rngJuego()*libres.length)];
    pool.add(q.id);
    const s={estado,tok:estado.tok,q,p,orden:orden(q,rngJuego),deadline:Date.now()+LIMITE,resuelta:false,usados:new Set(),fuera:new Set()};
    sesion=s; estado.fase="psico-pregunta";
    const etiqueta="Psicotécnico · "+p.nombre;
    const extra=imagen(q.imagen,"Figura del enunciado")+
      '<div style="font-weight:700;margin:4px 0" id="psico-reloj" role="timer">60 s · 500 puntos</div>'+
      (p.bot?'<p>'+escapar(p.nombre)+' está respondiendo.</p>':
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px">'+s.orden.map(i=>'<button type="button" class="btn sec" style="min-width:0;white-space:normal;overflow-wrap:anywhere" data-psico="'+i+'">'+imagen(q.imagenes_opciones?.[i],q.opciones[i],116)+escapar(q.opciones[i])+'</button>').join("")+'</div><div class="comodines enpreg" id="psico-como"></div>');
    panelCarta({tipo:"accion",sello:etiqueta,color:"var(--naranja)",tit:q.enunciado,extra,botones:[]});
    const area=$("#carta-extra");
    area.onclick=e=>{const el=e.target.closest("[data-psico]"); if(el&&area.contains(el)&&!p.bot&&!el.disabled&&!s.fuera.has(+el.dataset.psico)) resolver(+el.dataset.psico)};
    pintarComos(s);actualizar(s);
    function resolver(i){
      if(!viva(s)||s.resuelta||estado.fase!=="psico-pregunta")return;
      s.resuelta=true;
      clearInterval(s.intervalo);
      clearTimeout(s.bot);
      const queda=restante(s);
      const acierto=queda>0&&i===q.correcta;
      const premio=acierto?premioBase(s)*(p.doble?2:1):0;
      let efecto="",nota="";
      const rachaAntes=p.racha;
      if(acierto){p.doble=false;acertarRacha(p);sumar(p,premio);efecto=" +"+premio+" puntos.";if(p.racha>=3){nota=" ¡Racha ×"+p.racha+"!";sfx.racha()}}
      else {
        const tenia=p.racha;
        if(!perderRacha(p))nota=" El escudo salva la racha ×"+tenia+".";
        const tab=tableroPartida(), h=anterior(tab,p.pos,Boolean(estado.historia));
        if(h>=0){p.pos=h;p.vuelta=false;pintarFichas();pintarHud();efecto=" Retrocedes a "+tab[h].n+"."}
      }
      nota+=" Racha "+rachaAntes+" → "+p.racha+(acierto?" (+1)":p.racha===0?" (interrumpida)":" (protegida)")+".";
      estado.fase="psico-resultado";
      const fin=()=>{
        if(!viva(s)||estado.fase!=="psico-resultado")return;
        sesion=null;estado.fase="bloqueado";cerrarCarta();continuar();
      };
      panelCarta({tipo:"accion",sello:etiqueta,color:acierto?"var(--verde)":"var(--naranja)",
        tit:(acierto?"Correcto":queda<=0?"Tiempo agotado":"Incorrecto")+efecto,
        txt:"Respuesta: "+q.opciones[q.correcta]+nota,
        extra:imagen(q.imagenes_opciones?.[q.correcta],"Figura de la respuesta correcta")+ "<p>"+escapar(q.explicacion)+"</p>",
        botones:[{txt:"Continuar",fn:fin}]});
      if(p.bot)setTimeout(fin,1600);
    }
    s.intervalo=setInterval(()=>{
      if(!viva(s)||estado.fase!=="psico-pregunta"){clearInterval(s.intervalo);clearTimeout(s.bot);return}
      if(restante(s)<=0)return resolver(-1);
      actualizar(s);
    },100);
    if(p.bot)s.bot=setTimeout(()=>resolver(rngJuego()<.6?q.correcta:-1),2500);
    return true;
  }
  return { LIMITE,sale,puntos,anterior,orden,rutaArte,disponibles,imagen,carta,iniciar,jugadorActivo,usar };
})();
if(typeof module!=="undefined"&&module.exports)module.exports=Psicos;