/* Integración local. No se monta en Historia ni en el puente online. */
const Iniciativa = (() => {
  "use strict";
  const D=Desafio;
  const caja=()=>$("#iniciativa");
  const jugador=id=>$('#hud .jug[data-id="'+id+'"]');
  const fuerza=p=>D.fuerza(p,cuerpoPartida());
  const banco=p=>CATALOGOS[fuerza(p)]?.preguntas || [];
  const titulo=(c,p)=>D.nombre(c,fuerza(p));
  const sigue=d=>estado.activa && estado.desafio===d && !estado.historia && !estado.online;
  const actual=d=>sigue(d)&&estado.fase==="iniciativa";
  const espera=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const dorso='<span class="ini-insignia">I</span>';
  // Cada carta del mazo tiene su propio diseño. Las de pregunta van por bloque y nivel;
  // las copias de un mismo efecto (aviso-1, aviso-2…) llevan ilustraciones distintas.
  const RUTA="assets/cartas/iniciativa/";
  const imagen=(c,p)=>c.tipo==="ascenso"?RUTA+"ascenso/"+c.id+".png":c.tipo==="psico"?Psicos.rutaArte(fuerza(p||jugActual()),Number(c.id.split("-")[1])):RUTA+(c.b?"preguntas/"+c.b+"-"+c.n:"efectos/"+c.id)+".webp";
  function cara(c,p) {
    return '<span class="ini-arte ini-'+(c.b||c.tipo)+'"><img draggable="false" alt="" decoding="async" src="' +imagen(c,p)+'"></span>';
  }
  const ficha=(p,i)=>document.querySelector('#s-juego [data-mano="'+p.id+'"] [data-indice="'+i+'"]');
  const zonas=()=>[$("#ini-otras"),$("#ini-propia"),$("#ini-lados")];
  const ancho=()=>matchMedia("(min-width:920px) and (min-height:600px)").matches;
  function manos(d,repartidas=Infinity) {
    if(!sigue(d))return;
    const [otras,propia,lados]=zonas();
    for(const z of [otras,propia,lados])z.replaceChildren();
    for(const p of estado.jugadores){
      if(p.bot)continue;
      const activa=p===jugActual(), seccion=document.createElement("section");
      seccion.className="ini-grupo"+(activa?" de-turno":"");
      seccion.dataset.mano=p.id;
      seccion.style.setProperty("--jugador",p.color);
      const mostrar=d.manos[p.id].filter((_,i)=>i*d.manos.length+p.id<repartidas);
      seccion.innerHTML='<header><i></i>'+escapar(p.nombre)+'</header><div class="ini-cartas">'+
        (mostrar.map((c,i)=>'<button type="button" class="ini-carta" data-indice="'+i+'" aria-label="'+
          escapar(p.nombre+" · "+titulo(c,p))+'">'+cara(c,p)+'</button>').join("")||
          '<span class="ini-sin">'+(repartidas===Infinity?"Sin cartas":"Repartiendo")+'</span>')+'</div>';
      for(const el of seccion.querySelectorAll("button")){
        const i=+el.dataset.indice;
        el.onclick=()=>{if(sigue(d)&&!arrastrando&&performance.now()>ignorarHasta) detalle(d,p,i)};
        el.onpointerdown=e=>tomar(e,d,p,i,el);
      }
      (ancho()?lados:activa||estado.modo==="rapida"?propia:otras).append(seccion);
    }
    if(cam.general&&!["iniciativa","resolviendoIniciativa","devolucion"].includes(estado.fase))aplicarCam();
  }
  let arrastrando=null, ignorarHasta=0, observador=null;
  function soltar(){
    if(!arrastrando)return;
    const {el,id}=arrastrando;
    arrastrando=null;
    el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=null;
    if(el.hasPointerCapture(id))el.releasePointerCapture(id);
    el.classList.remove("ini-origen");
    $("#ini-fantasma")?.remove();$("#ini-destino")?.remove();
  }
  function tomar(e,d,p,i,el){
    if(!actual(d)||p!==jugActual()||e.button!==0||arrastrando||!e.isPrimary)return;
    const id=e.pointerId, x=e.clientX,y=e.clientY;
    arrastrando={el,id};
    el.setPointerCapture(id);
    let centro,ghost;
    const dentro=ev=>{
      const r=centro.getBoundingClientRect();
      return ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom;
    };
    el.onpointermove=ev=>{
      if(ev.pointerId!==id||!actual(d))return;
      if(!ghost){
        if(Math.hypot(ev.clientX-x,ev.clientY-y)<7)return;
        el.classList.add("ini-origen");
        centro=document.createElement("div");centro.id="ini-destino";centro.textContent="Suelta aquí";
        const r=$("#plano").getBoundingClientRect();
        centro.style.top=clamp(r.top+r.height/2,innerHeight*.32,innerHeight*.62)+"px";
        centro.style.left=clamp(r.left+r.width/2,innerWidth*.32,innerWidth*.68)+"px";
        ghost=document.createElement("div");ghost.id="ini-fantasma";ghost.innerHTML=el.innerHTML;
        document.body.append(centro,ghost);
      }
      ghost.style.transform="translate("+ev.clientX+"px,"+ev.clientY+"px) translate(-50%,-55%) rotate(5deg)";
      centro.classList.toggle("dentro",dentro(ev));
    };
    el.onpointerup=ev=>{
      if(ev.pointerId!==id)return;
      const jugar=ghost&&dentro(ev)&&actual(d);
      if(ghost)ignorarHasta=performance.now()+240;
      soltar();
      if(jugar)detalle(d,p,i,true);
    };
    el.onpointercancel=el.onlostpointercapture=soltar;
  }
  function ventana(tit,contenido) {
    let v=$("#ini-dialogo");
    if(v&&!v.open){v.remove();v=null}
    if(!v){
      v=document.createElement("dialog");v.id="ini-dialogo";
      v.setAttribute("aria-labelledby","ini-titulo");
      v.onclick=ev=>{if(ev.target===v)v.close()};
      v.onclose=()=>v.remove();
      document.body.append(v);
    }
    v.innerHTML='<article><h2 id="ini-titulo">'+escapar(tit)+'</h2>'+contenido+
      '<button class="ini-cancelar" type="button">Cancelar</button></article>';
    v.querySelector(".ini-cancelar").onclick=()=>v.close();
    if(!v.open)v.showModal();
    return v;
  }
  function elegir(d,p){
    if(!actual(d)||jugActual()!==p)return;
    const v=ventana("Elige una carta",'<div class="ini-elegir">'+d.manos[p.id].map((c,i)=>
      '<button type="button" data-elegir="'+i+'">'+cara(c,p)+'</button>').join("")+'</div>');
    v.querySelectorAll("[data-elegir]").forEach(b=>b.onclick=()=>detalle(d,p,+b.dataset.elegir,true));
  }
  function detalle(d,p,i,elegirObjetivo=false){
    const c=d.manos[p.id][i];
    if(!sigue(d)||!c||d.pendiente)return;
    const turno=actual(d)&&jugActual()===p;
    const rivales=estado.jugadores.filter(j=>D.destinatario(c,p,j));
    const motivo=j=>D.motivo(c,p,j,tableroPartida(),banco,puedeAscender);
    const hay=rivales.some(j=>!motivo(j));
    const texto=c.b?"Acierto con puntuación normal. Un fallo o tiempo agotado rompe la racha de quien responde, salvo que un escudo la proteja.":D.efectos[c.tipo].texto;
    const aviso=!turno?(jugActual()!==p?"Solo puede jugarla "+p.nombre+".":"Se juega al terminar el movimiento, antes del despliegue."):
      hay?"":c.tipo==="ascenso"?motivo(p):c.b?("No hay preguntas de ese nivel y bloque."):
      c.tipo==="puntos"?"Todos los rivales tienen 0 puntos.":c.tipo==="cuartel"?"Todos los rivales están en la salida.":"Ningún rival tiene comodines.";
    const objetivos=turno&&elegirObjetivo;
    const lista=rivales.map(j=>{
      const razon=motivo(j);
      const info=razon||(c.tipo==="ascenso"?"Iniciar examen":c.b||c.tipo==="psico"?"Responde":c.tipo==="puntos"?"−"+Math.min(100,j.puntos)+" pts":c.tipo==="aviso"?tableroPartida()[D.anterior(tableroPartida(),j.pos)].n:
        c.tipo==="cuartel"?tableroPartida().find(x=>x.t==="salida").n:Object.values(j.com).reduce((a,b)=>a+b,0)+" comodines");
      return '<button type="button" data-objetivo="'+j.id+'" '+(razon?"disabled":"")+'><i style="background:'+j.color+'"></i>'+
        escapar(j.nombre)+'<small>'+escapar(c.tipo!=="ascenso"&&j===p&&!razon?"Autodesafío":info)+'</small></button>';
    }).join("");
    const v=ventana(objetivos?(c.tipo==="ascenso"?"Convocatoria propia":c.b||c.tipo==="psico"?"¿Quién responde?":"¿A quién se la lanzas?"):titulo(c,p),
      '<div class="ini-detalle"><div>'+cara(c,p)+'</div><p>'+(objetivos?'<b>'+escapar(titulo(c,p))+'</b>':"")+texto+'</p></div>'+
      (aviso?'<p class="ini-razon">'+escapar(aviso)+'</p>':"")+
      (objetivos?'<p>Toca un jugador para confirmar.</p><div class="ini-objetivos">'+lista+'</div>':
        '<button type="button" class="ini-jugar" '+(!turno||!hay?"disabled":"")+'>Utilizar carta</button>')+
      (turno&&(!objetivos||!hay)?'<button type="button" class="ini-descartar">Descartar carta</button>':""));
    function confirmar(accion,o){
      if(!v.open||!actual(d)||jugActual()!==p||d.manos[p.id][i]!==c)return;
      if(!D.confirmar(estado,p,accion,c.id,o,tableroPartida(),banco,puedeAscender))return detalle(d,p,i);
      v.close();resolver(d,p,d.pendiente,i);
    }
    const usar=v.querySelector(".ini-jugar"), descartar=v.querySelector(".ini-descartar");
    if(usar)usar.onclick=()=>detalle(d,p,i,true);
    if(descartar)descartar.onclick=()=>confirmar("descartar");
    v.querySelectorAll("[data-objetivo]").forEach(b=>b.onclick=()=>confirmar("jugar",estado.jugadores[+b.dataset.objetivo]));
  }
  function tablero(d,restan=d.mazo.length) {
    const c=d.pila.at(-1), mazo=$("#ini-mazo"), pila=$("#ini-pila");
    mazo.classList.toggle("vacia",!restan);
    mazo.innerHTML=restan?dorso+'<b>'+restan+'</b>':"Agotado";
    mazo.setAttribute("aria-label","Mazo de Iniciativa · "+restan);
    pila.classList.toggle("vacia",!c);
    pila.innerHTML=c?cara(c,jugActual()):"Descartes";
    pila.setAttribute("aria-label",c?"Descarte · "+titulo(c,jugActual()):"Descartes vacíos");
  }
  function limpiar() {
    soltar();
    observador?.abort();observador=null;
    $("#ini-dialogo")?.remove();
    zonas().forEach(z=>z?.replaceChildren());
    $("#ini-lados")?.remove();
    caja().replaceChildren();caja().onclick=null;
    document.body.classList.remove("en-desafio");
    $("#ini-pilas")?.remove();
    $$(".ini-vuelo").forEach(el=>el.remove());
  }
  // Las anclas se vuelven a proyectar en cada fotograma, incluso durante el zoom.
  // El límite de tiempo y visibilitychange permiten continuar si se interrumpe el dibujo.
  function vuelo(d,tipo,origen,destino,c,p,ms=490) {
    if (Anim.reducida() || document.hidden || !origen || !destino) return;
    return new Promise(resolve=>{
      const el=document.createElement("div");
      el.className="ini-vuelo"; el.dataset.vuelo=tipo;
      el.setAttribute("aria-hidden","true"); document.body.append(el);
      let raf,limite,anverso=null;
      function fin() {
        clearTimeout(limite); cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange",fin); el.remove(); resolve();
      }
      const centro=n=>{const r=n.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
      const inicio=performance.now();
      function paso(ahora) {
        if (!sigue(d)||!origen.isConnected||!destino.isConnected) return fin();
        const t=Math.min(1,Math.max(0,(ahora-inicio)/ms)), f=t*t*(3-2*t);
        const [x,y]=centro(origen), [u,v]=centro(destino), arco=Math.sin(Math.PI*f);
        const caraArriba=!!c && (tipo!=="descarte" || f>=.5);
        if (caraArriba!==anverso) {
          anverso=caraArriba; el.classList.toggle("frente",anverso);
          el.innerHTML=anverso?cara(c,p):dorso;
        }
        const giro=tipo==="descarte"?Math.abs(Math.cos(Math.PI*f)):1;
        const escala=.52+arco*.65;
        el.style.transform="translate3d("+(x+(u-x)*f)+"px,"+(y+(v-y)*f-44*arco)+"px,0) translate(-50%,-50%) rotate("+(tipo==="rival"?18:-9)*arco+"deg) scale("+giro*escala+","+escala+")";
        raf=requestAnimationFrame(t===1?fin:paso);
      }
      limite=setTimeout(fin,ms+140);
      document.addEventListener("visibilitychange",fin);
      paso(inicio);
    });
  }
  async function repartir(d) {
    document.body.classList.add("en-desafio");
    const lados=document.createElement("div");lados.id="ini-lados";$("#s-juego").append(lados);
    let visibles=0;
    observador=new AbortController();
    const opciones={signal:observador.signal};
    window.addEventListener("blur",soltar,opciones);
    window.addEventListener("keydown",ev=>{if(ev.key==="Escape")soltar()},opciones);
    window.addEventListener("resize",()=>{soltar();if(sigue(d))manos(d,visibles)},opciones);
    manos(d,0);
    const pilas=document.createElement("div");
    pilas.id="ini-pilas";pilas.className="ini-"+cuerpoPartida();
    pilas.innerHTML='<button type="button" id="ini-mazo"></button><button type="button" id="ini-pila"></button>';
    pilas.onclick=ev=>{
      if (!sigue(d)||camMovida||estado.fase==="resolviendoIniciativa") return;
      const ultima=d.pila.at(-1);
      if(ev.target.closest("#ini-mazo")) toast("Iniciativa · "+d.mazo.length+" en mazo · "+d.pila.length+" en descartes");
      else if(ev.target.closest("#ini-pila")) toast(ultima?"Última carta · "+titulo(ultima,jugActual()):"Sin descartes");
    };
    $("#plano").append(pilas);
    vistaGeneral(true);
    const orden=d.manos.map((_,i)=>i);
    let quedan=d.mazo.length+orden.length*3;
    tablero(d,quedan);
    accionBoton("Repartiendo…",true);
    if (!Anim.reducida()) await espera(380);
    for (let ronda=0; ronda<3; ronda++) for(const id of orden) {
      if (!sigue(d)) return;
      const destino=$('[data-mano="'+id+'"]')||jugador(id);
      await vuelo(d,"reparto",$("#ini-mazo"),destino,null,null,210);
      if (!sigue(d)) return;
      tablero(d,--quedan);manos(d,++visibles);
    }
    visibles=Infinity;
    inicioDeRonda();
  }
  function limpiarMano() {
    caja().replaceChildren();caja().onclick=null;
    $("#aviso").textContent="";
  }
  function continuar(p) {
    limpiarMano();
    restaurarPanoramaTemporal();
    estado.fase="bloqueado";
    if (puedeDesplegar(p)) faseDespliegue(p); else siguienteTurno();
  }
  function ofrecer(p) {
    const d=estado.desafio;
    if (d.pendiente||actual(d)||estado.fase==="devolucion") return true;
    if (d.usado===estado.ronda+":"+estado.turno) return false;
    if (!d.manos[p.id].length || p.bot) {
      D.confirmar(estado,p,"pasar");
      return false;
    }
    estado.fase="iniciativa";
    accionBoton("No usar carta",false,()=>{
      if (actual(d)&&D.confirmar(estado,p,"pasar")) {soltar();continuar(p)}
    });
    caja().innerHTML='<button class="ini-abrir" type="button">Utilizar carta</button><span>O arrástrala al centro del tablero</span>';
    caja().onclick=ev=>{if(ev.target.closest("button"))elegir(d,p)};
    $("#aviso").textContent="";
    manos(d); // La iniciativa no modifica la cámara elegida por el jugador.
    return true;
  }
  function presentar(texto) {
    caja().innerHTML='<div class="ini-mensaje" role="status">'+escapar(texto)+'</div>';
    caja().onclick=null;
  }
  async function resolver(d,p,t,i) {
    estado.fase="resolviendoIniciativa";accionBoton("Iniciativa",true);
    const c=t.carta, o=estado.jugadores[t.objetivo], descarte=t.accion==="descartar";
    const origen=ficha(p,i);
    caja().onclick=null;
    origen?.classList.add("ini-origen");
    presentar(descarte?"Descartando…":"Jugando carta…");
    await vuelo(d,descarte?"descarte":p===o?"propia":"rival",origen,descarte?$("#ini-pila"):jugador(o.id),c,o||p);
    if (!sigue(d)||t!==d.pendiente) return;
    manos(d);
    if (descarte) {presentar("Descarte · "+titulo(c,p));return reponer(d,p,t)}
    const texto=titulo(c,o)+" · "+o.nombre;
    presentar(texto);
    if (c.b) {
      const B=banco(o), f=fuerza(o), vistas=d.vistas[f]??=[];
      const q=D.elegir(B,D.candidatas(B,c),vistas,azarJ);
      if (f===cuerpoPartida()) marcarUsada(B.indexOf(q));
      const preguntar=()=>{
        if (!sigue(d)||estado.fase!=="resolviendoIniciativa"||t!==d.pendiente) return;
        limpiarMano();
        lanzarPregunta(o,{iniciativa:t,bloque:c.b,tema:D.bloques[c.b][f]},q);
      };
      if (o===p||o.bot) preguntar();
      else accionBoton("Responde "+o.nombre,false,preguntar);
      return;
    }
    if(c.tipo==="ascenso"){
      limpiarMano();
      if(o!==p||!puedeAscender(o))return respuesta(t);
      ofrecerExamen(o,"iniciativa",()=>respuesta(t));
      return;
    }
    if(c.tipo==="psico"){
      const preguntar=()=>{
        if(!sigue(d)||estado.fase!=="resolviendoIniciativa"||t!==d.pendiente)return;
        limpiarMano();
        if(!Psicos.iniciar(o,()=>respuesta(t)))respuesta(t);
      };
      if(o===p||o.bot)preguntar();
      else accionBoton("Responde "+o.nombre,false,preguntar);
      return;
    }
    const resultado=D.aplicar(d,t,estado.jugadores,tableroPartida(),sumar);
    pintarFichas();pintarHud();pintarComodines();
    presentar(texto+" · "+resultado);
    if (!Anim.reducida()) await espera(880);
    if (sigue(d)) await finalizar(d,p,t);
  }
  function respuesta(t) {
    const d=estado.desafio;
    if (!sigue(d)||d.pendiente!==t||t.aplicada) return;
    t.aplicada=true;
    estado.fase="resolviendoIniciativa";
    const p=estado.jugadores[t.actor];
    presentar("Continúa "+p.nombre);
    finalizar(d,p,t);
  }
  async function finalizar(d,p,t) {
    await vuelo(d,"a-pila",jugador(t.objetivo),$("#ini-pila"),t.carta,p);
    if (sigue(d)) await reponer(d,p,t);
  }
  async function reponer(d,p,t) {
    if (d.pendiente!==t) return;
    const roba=D.cerrar(d,t);
    tablero(d,d.mazo.length+Number(roba));
    if (roba) {
      const resumen=caja().textContent;
      presentar("Mano · "+p.nombre+" · "+d.manos[p.id].length+" cartas");
      await vuelo(d,"robo",$("#ini-mazo"),$('[data-mano="'+p.id+'"]')||caja(),null,null);
      if (!sigue(d)) return;
      manos(d);
      tablero(d);
      presentar(resumen);
    }
    if (!t.carta.b || t.accion==="descartar") toast(caja().textContent);
    if (t.accion==="jugar"&&(t.carta.b||t.carta.tipo==="psico")&&p.id!==t.objetivo&&!estado.jugadores[t.objetivo].bot) {
      presentar("Devuelve el dispositivo al lanzador · "+p.nombre);
      estado.fase="devolucion";
      accionBoton("Continuar",false,()=>{if(sigue(d)&&estado.fase==="devolucion") continuar(p)});
    } else if(t.carta.tipo==="ascenso"&&t.accion==="jugar"&&estado.objetivoAscenso&&p.cat>=estado.objetivoAscenso){limpiarMano();restaurarPanoramaTemporal();finPartida(p)}
    else continuar(p);
  }
  function tirada(p,n) {
    const d=estado.desafio,tab=tableroPartida(),lista=D.paradas(tab,p.pos,n);
    if (!lista.length||p.bot) return mover(p,n);
    estado.fase="parada";
    const ir=pasos=>{
      if (!sigue(d)||estado.fase!=="parada")return;
      cerrarCarta();mover(p,pasos,pasos<n);
    };
    const opcion=(nombre,k)=>nombre+" · "+k+(k===1?" paso":" pasos")+" · +"+k*PUNTOS_PASO_LOCAL+" pts";
    panelCarta({tipo:"esquina",dibujo:"dado",sello:"Desafío · "+p.nombre,color:"var(--azul)",tit:"¿Dónde terminas la tirada?",
      txt:"Al parar renuncias a los pasos restantes y respondes una pregunta en lugar del efecto del hito.",
      botones:[...lista.map(({i,coste})=>({txt:opcion(tab[i].n,coste),sec:true,fn:()=>ir(coste)})),
        {txt:opcion("Seguir",n),fn:()=>ir(n)}]});
  }
  function anchoLibre(w){
    const mano=$("#ini-lados .ini-grupo");
    return w-(mano?2*(mano.offsetWidth+20):60);
  }
  return {limpiar,repartir,ofrecer,respuesta,tirada,manos,anchoLibre};
})();
