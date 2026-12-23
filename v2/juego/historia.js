// Operación Horizonte. El motor local de index.html comparte ruleta, casillas, exámenes y turnos.
(function(){
  "use strict";
  let seleccionado=1, grado="facil", esperando=false;
  const grados={facil:"Fácil",dificil:"Difícil"};
  const escala=()=>typeof escalafonPartida==="function"?escalafonPartida():ESCALAFON;
  const progreso=id=>HistoriaPremios.estado(perfil,id);
  const lista=()=>HistoriaTableros.niveles;
  // En file:// los navegadores bloquean la lectura directa de los JSON. Solo se
  // descomprime el catálogo solicitado. Lo valida el mismo lector que por HTTP.
  let cargaLocal;
  async function catalogoLocal(cuerpo){
    if(typeof DecompressionStream!=="function")return null;
    if(!cargaLocal)cargaLocal=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="juego/historia-local.js";
      script.onload=resolve;
      script.onerror=()=>{cargaLocal=null;reject(new Error("Falta la copia local de los catálogos"))};
      document.head.appendChild(script);
    });
    await cargaLocal;
    const bytes=Uint8Array.from(atob(window.HistoriaLocal[cuerpo]),c=>c.charCodeAt(0));
    const json=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(json).json();
  }
  const candado=`<svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15">
    <path d="M7 10V7a5 5 0 0110 0v3" stroke="currentColor" fill="none" stroke-width="3"/>
    <rect x="4" y="9" width="16" height="13" rx="3" fill="currentColor"/><circle cx="12" cy="15" r="2" fill="#122849"/></svg>`;
  const ficha=()=>`<img width="74" height="58" alt="" src="${HistoriaVehiculo.img}">`;

  function abrir(id,dif){
    const pendiente=lista().find(n=>!progreso(n.id).superado);
    seleccionado=lista().find(n=>n.id===id)?.id||pendiente?.id||lista().length;
    grado=Object.hasOwn(grados,dif)?dif:"facil";
    ir("historia");
  }
  function elegir(id){
    if(!lista().some(n=>n.id===id))return;
    seleccionado=id;
    pintar();
    $(`[data-act="historia-nivel"][data-id="${id}"]`)?.focus({preventScroll:true});
  }
  function dificultad(dif){
    if(!Object.hasOwn(grados,dif))return;
    grado=dif;
    pintar();
    $(`[data-act="historia-dificultad"][data-id="${dif}"]`)?.focus({preventScroll:true});
  }
  function pintar(){
    const nivel=lista()[seleccionado-1], {id,nombre,subtitulo,bots,casillas,color,mision}=nivel;
    const e=progreso(id), cuerpo=fuerzaGuardada();
    const pasos=lista().map(n=>{
      const p=progreso(n.id);
      const estadoNivel=p.dificil?"superado en difícil":p.facil?"superado":p.disponible?"disponible":"bloqueado";
      return `<button type="button" class="h-paso ${p.superado?"hecho":p.disponible?"abierto":""}" data-act="historia-nivel" data-id="${n.id}"
        aria-label="Nivel ${n.id}, ${n.nombre}, ${estadoNivel}" aria-current="${id===n.id?"step":"false"}">
        ${n.id}${p.superado?`<i>${simbolo(p.dificil?"merito":"bien",16)}</i>`:p.disponible?"":`<i>${candado}</i>`}</button>`;
    }).join("");
    const sel=Object.entries(grados).map(([k,v])=>`<button data-act="historia-dificultad" data-id="${k}"
      class="${grado===k?"on":""}" aria-pressed="${grado===k}">${v}${e[k]?" "+simbolo("bien",16):""}</button>`).join("");
    const premio=HistoriaPremios.pendiente(perfil,id,grado);
    const especial=HistoriaPremios.pendiente(perfil,id,"dificil");
    const final=id===lista().length;
    const detalle=grado==="dificil"?(cuerpo==="guardia_civil"?
      "Nivel 4 o superior. En los retos dobles elige la pareja que resuelve ambas preguntas.":
      "Solo preguntas de nivel 4 o superior, también en los exámenes."):
      cuerpo==="guardia_civil"?"Preguntas individuales de nivel 3.":"Preguntas de nivel 1 a 3.";
    $("#s-historia").innerHTML=`
      <div class="h-cab">
        <button type="button" class="ico" data-act="ir" data-id="inicio" aria-label="Volver al cuartel">‹</button>
        <div><small>Historia local</small><h2>Operación Horizonte</h2></div>
        <strong aria-label="Niveles superados">${lista().filter(n=>progreso(n.id).superado).length}/${lista().length}</strong>
      </div>
      <nav class="h-ruta" aria-label="Escenarios de historia">${pasos}</nav>
      <article class="h-ficha tarjeta" style="--nivel:${color}" aria-live="polite">
        <div class="h-escena">
          <small>${id===1?"Tutorial":"Nivel "+id} · ${subtitulo}</small>
          <h3>${nombre}</h3>
          <div class="h-mapa" aria-hidden="true">${HistoriaTableros.miniatura(id)}</div>
          <div class="h-datos">${casillas.length} casillas <span>◆</span> ${bots===1?"1 rival":bots+" rivales"} de la máquina</div>
        </div>
        <div class="h-orden">
          <p>${mision}</p>
          <div class="h-cuerpo">${FUERZAS[cuerpo].n}</div>
          <div class="seg" role="group" aria-label="Dificultad">${sel}</div>
          <p class="h-niveles">${detalle}</p>
          <div class="h-recompensa">
            ${final?ficha():icono("medalla",35)}
            <div><b>${premio.mon?"Primera victoria · +"+premio.mon+" monedas":simbolo("bien",16)+" Premio de primera victoria cobrado"}</b>
            ${especial.sobres?"<span>En difícil · 2 sobres adicionales</span>":especial.acc?
              `<span>En difícil · ${HistoriaVehiculo.n} exclusivo</span>`:
              id>=lista().length-1?`<span>${simbolo("bien",16)} Premio de difícil obtenido</span>`:""}</div>
          </div>
          <button type="button" class="btn verde h-jugar" data-act="historia-jugar" ${e.disponible?"":"disabled"}>
            ${!e.disponible?`Supera el nivel ${id-1} para jugar`:e[grado]?"Repetir nivel":id===1?"Empezar tutorial":"Empezar misión"}</button>
        </div>
      </article>
      <p class="nota">La primera llegada cierra la partida. Gana quien tenga más puntos. Al ganar en cualquier dificultad, abres el siguiente nivel para los tres cuerpos.</p>`;
  }

  // El filtro se aplica al banco completo antes del sorteo y sus posibles reintentos.
  // El perfil, la configuración de partida local y los catálogos se mantienen independientes.
  const dobles=new WeakMap();
  function preparar(id,dif,cuerpo){
    const nivel=lista().find(n=>n.id===id);
    if(!nivel||!Object.hasOwn(grados,dif)||!progreso(id).disponible)return null;
    const preguntas=catalogo(cuerpo).preguntas;
    const dificil=dif==="dificil", permitido=n=>dificil?n>=4:n<=3;
    let banco=preguntas.filter(q=>permitido(q.n));
    if(cuerpo==="guardia_civil"&&dificil&&!banco.length){
      if(!dobles.has(preguntas))dobles.set(preguntas,HistoriaGC.crear(preguntas));
      banco=dobles.get(preguntas);
    }
    if(!banco.length){
      toast("Todavía no hay preguntas de esta dificultad para el cuerpo elegido.");
      return null;
    }
    const eventos=cartas(EVENTOS.filter(e=>e.tipo!=="nivel"||banco.some(q=>q.n===e.n)));
    return {nivel,dificultad:dif,banco,eventos};
  }
  async function jugar(id=seleccionado,dif=grado){
    if(esperando||estado.activa||!progreso(id).disponible)return;
    const cuerpo=fuerzaGuardada(), origen=pantalla;
    esperando=true;
    try{
      if(catalogo(cuerpo).estado!=="listo"){
        toast(`Cargando el temario de ${FUERZAS[cuerpo].n}…`);
        await cargarCatalogoFuerza(cuerpo);
      }
      if(pantalla!==origen||estado.activa||fuerzaGuardada()!==cuerpo)return;
      if(origen==="historia"&&(seleccionado!==id||grado!==dif))return;
      if(!temarioLocalListo(cuerpo)||!preparar(id,dif,cuerpo))return;
      jugarConCupo(()=>iniciar("historia",{nivel:id,dificultad:dif,cuerpo}),cuerpo);
    }finally{esperando=false}
  }
  function ajustarNivel(n){
    // Conserva variedad en el tramo alto incluso con el escalafón inicial de Policía.
    if(estado.historia.dificultad==="dificil")return n<4?n+3:n;
    return Math.min(n,3);
  }
  // Mantiene los efectos del juego y evita situar las rutas en el tablero de otra partida.
  function cartas(mazo){
    const adaptar=t=>t.replace("en el BOAM","en Jefatura").replace("en Madrid","en la ruta")
      .replace("la otra punta de Madrid","el otro extremo de la ruta").replace("la M-30","la carretera")
      .replace("el Manzanares","el río").replace("Mención del Ayuntamiento","Mención de Jefatura");
    return mazo.map(c=>({...c,t:adaptar(c.t),x:adaptar(c.x)}));
  }
  const orden=(a,b)=>b.puntos-a.puntos||b.pos-a.pos||b.cat-a.cat||b.meritos-a.meritos;
  const objetivo=total=>`En cuanto una ficha alcanza la casilla ${total}, termina la partida. Gana quien tenga más puntos. En caso de empate, cuenta quién ha avanzado más.`;
  function regalo(){
    const mazo=mazoPartida("REGALOS",REGALOS);
    if(tutorial())return mazo.find(c=>c.t==="Dotación completa");
    // Los cambios de nivel no son compatibles con todos los bancos de historia.
    return sacarPesada(mazo.filter(c=>!["Servicio tranquilo","Parte de novedades"].includes(c.t)));
  }
  function detalle(c){
    const ruta=tableroPartida();
    if(c===ruta[0])return "Inicio del recorrido";
    if(c===ruta[ruta.length-1])return "Fin de la partida. Gana quien tenga más puntos";
    if(c.t==="salida")return "Tienda y examen de ascenso";
    return BLOQUES[c.t]?nombreBloque(c.t):TIPO_CAS[c.t][2];
  }
  function rotulo(){
    const {nivel,dificultad}=estado.historia;
    $("#historia-mision").innerHTML=`<b>${nivel.nombre}</b> Nivel ${nivel.id} · ${grados[dificultad]}`;
  }
  function marcador(barra){
    const {nivel,dificultad}=estado.historia, total=nivel.casillas.length;
    const yo=jugYo();
    $("#ronda").innerHTML=`${estado.ronda} · ${simbolo("meta",16)} ${yo.pos+1}/${total}`;
    const chip=$("#ronda-chip");
    chip.classList.remove("ultimo");
    chip.title=`${nivel.nombre} · ${grados[dificultad]} · Casilla ${yo.pos+1} de ${total}`;
    barra.style.transform=`scaleX(${yo.pos/(total-1)})`;
  }

  const tutorial=()=>estado.historia.nivel.id===1&&estado.ronda<=3;
  const pasos=[
    {
      titulo:"Tu primera tirada", accion:"Ver el tablero",
      intro:"Suma más puntos que tu rival. La partida termina en cuanto uno llegue a la meta. Hasta el turno 3, ambos dados sacan un 2 y puedes repetir la pregunta de turno si fallas.",
      filas:[
        ["radio","Ruleta","Pulsa Responder. La ruleta elige un bloque de tu cuerpo. Si aciertas, ganas un mérito y puedes tirar el dado. Fuera de las prácticas, un fallo te deja sin tirada."],
        ["medalla","Puntos","Al valor de la pregunta se añaden 8 puntos por segundo restante. Tu rango y la racha multiplican el total. Un escudo protege una racha de dos o más."],
        ["libro","Casilla de temario","Hoy caerás en una. Acepta la pregunta extra para sumar puntos y otro mérito, o pasa para proteger tu racha."]
      ]
    },{
      titulo:"Lee el recorrido", accion:"Buscar el regalo",
      intro:"Cada ronda juegan todas las patrullas. Arrastra para explorar el mapa, usa + y − para acercarte o alejarte y toca una casilla para ver qué hace.",
      filas:[
        ["regalo","Regalos y comodines","Hoy recibirás un regalo. El 50/50 deja dos opciones, el reloj añade 10 segundos y la sirena duplica los puntos. Úsalos antes de responder."],
        ["sancion","Acción y sanción","La radio da cartas de acción, como un radar a doble puntuación o una tirada extra. Una sanción resta puntos. En Juzgado, aciertas y cobras ×1,5 o fallas y pierdes 100."],
        ["tunel","Atajos y paradas","El túnel te adelanta hasta su salida. Descanso da un reloj y Jefatura suma 100 puntos y dos méritos."]
      ]
    },{
      titulo:"Tu primer ascenso", accion:"Ir a Comisaría",
      intro:"Este turno llegarás a Comisaría. Si caes allí, cobras 100 puntos y puedes gastarlos en comodines y escudos. Si pasas de largo, sumas 150.",
      filas:[
        ["comisaria","Méritos y examen",()=>`Al salir de la tienda, con 3 méritos puedes optar a ${escala()[1].n}. Acierta las dos preguntas sin comodines para subir a ×1,1. Si suspendes, pierdes 2 méritos.`],
        ["divisa","Efectivos","Al ascender recibes agentes. En Despliegue, toca un efectivo y después una casilla libre. Te dan un multiplicador allí y 60 puntos si cae un rival. Toca tu divisa o tu plantilla para consultarlas."],
        ["radio","Desde el turno 4","El dado vuelve a ser aleatorio. Cada ronda comienza con un evento. También puedes examinarte por convocatoria o carta de acción. Pulsa ? para consultar la guía."]
      ]
    }
  ];
  const consejos=filas=>`<div class="h-consejos">${filas.map(([ico,titulo,txt])=>
    `<div>${icono(ico,28)}<p><b>${titulo}</b>${typeof txt==="function"?txt():txt}</p></div>`).join("")}</div>`;
  function leccion(){
    const {nivel,dificultad}=estado.historia;
    if(nivel.id!==1){
      panelCarta({sello:`Misión ${nivel.id} · ${grados[dificultad]}`,color:"var(--azul2)",ico:"radio",
        tit:nivel.subtitulo,txt:nivel.mision,
        extra:consejos([["medalla",nivel.nombre,objetivo(nivel.casillas.length)]]),
        botones:[{txt:"Empezar turno",cls:"verde",fn:()=>{cerrarCarta();nucleoEspera()}}]});
      return;
    }
    const paso=pasos[estado.ronda-1];
    panelCarta({tipo:"academia",sello:`La academia · Turno ${estado.ronda} de 3`,color:"var(--azul2)",
      tit:paso.titulo,txt:paso.intro,extra:consejos(paso.filas),
      botones:[{txt:paso.accion,cls:"verde",fn:()=>{cerrarCarta();nucleoEspera()}}]});
  }
  function reglas(){
    const {nivel,dificultad}=estado.historia;
    const fase=tutorial()?" En los tres turnos de prácticas el dado vale 2 y puedes repetir tu pregunta de turno.":"";
    panelInfo({sello:`Historia · Nivel ${nivel.id} · ${grados[dificultad]}`,color:"var(--azul2)",
      tit:nivel.nombre,txt:`${objetivo(nivel.casillas.length)} Si también empatan en posición, cuentan la categoría y después los méritos. No hay límite de turnos.${fase}`,
      extra:consejos(pasos.flatMap(p=>p.filas).map(([ico,t,s])=>[ico,t,
        typeof s==="function"?s:s.replace("Hoy caerás en una. ","").replace("Hoy recibirás un regalo. ","")
      ]).concat([["comisaria","Comisaría","Al cruzarla puedes examinarte si tienes méritos. Si caes allí, cambia puntos de partida por comodines y escudos."]]))});
  }

  const cierres=[
    "Prácticas superadas. Una patrulla pide ayuda desde el mercado.",
    "Has localizado a la patrulla. Su última pista apunta al río.",
    "El parte recuperado menciona una baliza en el puerto.",
    "El farero confirma la avería del repetidor de la sierra.",
    "La central vuelve a recibir la señal. Lleva el parte al centro de mando.",
    "Todas las patrullas están conectadas. ¡Operación Horizonte completada!"
  ];
  function finalizar(primero){
    const h=estado.historia, {nivel,dificultad}=h, {id,casillas}=nivel;
    if(h.terminada||!primero||primero.pos!==casillas.length-1)return;
    h.terminada=true;
    const clasificacion=estado.jugadores.slice().sort(orden);
    const yo=jugYo(), ganador=clasificacion[0], gana=ganador===yo;
    seleccion=null;
    pintarBandeja();
    sfx.fin();
    if(gana)confeti(70);
    revisarFechas();
    reg("partidas");reg("partidas_"+estado.cuerpo);
    if(gana){reg("victorias");reg("victorias_"+estado.cuerpo)}
    regMax("maxCat",yo.cat);regMax("mejorRacha",yo.mejorRacha);
    const pr=gana?HistoriaPremios.ganar(perfil,id,dificultad,estado.cuerpo,sumarSobres):{};
    guardar();
    $("#ganador").textContent=gana?`¡Nivel ${id} superado!`:`Gana ${ganador.nombre}`;
    $("#logros").innerHTML=logrosHTML(clasificacion);
    $("#podio").innerHTML=clasificacion.map((p,i)=>`<li style="--i:${i}"><span class="pos">${i+1}º</span>${avatarHTML(p.av,34)}
      <span class="n"><b>${escapar(p.nombre)}</b><span>${escala()[p.cat].n} · ${p.puntos} pts</span></span>
      <span class="p">${p===primero?simbolo("meta",16)+" Meta":"Casilla "+(p.pos+1)}<br>${p.aciertos}/${p.aciertos+p.fallos} aciertos</span></li>`).join("");
    const premios=[];
    if(pr.mon)premios.push(`<div><b>+${pr.mon}</b>monedas</div>`);
    if(pr.sobres)premios.push(`<div><b>+${pr.sobres}</b>Sobres de ${FUERZAS[estado.cuerpo].n}</div>`);
    if(pr.acc)premios.push(`<div>${ficha()}<b>${HistoriaVehiculo.n}</b>Disponible en Avatar · Ficha</div>`);
    $("#premios").innerHTML=premios.join("")||`<div>${gana?"Ya habías cobrado las recompensas de este nivel.":"Consigue la puntuación más alta para superar el nivel."}</div>`;
    const siguiente=gana&&id<lista().length?id+1:id;
    const segundo=clasificacion[1];
    const criterio=ganador.pos!==segundo.pos?"posición":ganador.cat!==segundo.cat?"categoría":"méritos";
    const empate=ganador.puntos===segundo.puntos?` Desempate por ${criterio}.`:"";
    const llegada=primero===yo?"Cruzaste la meta":escapar(primero.nombre)+" cruzó la meta";
    const victoria=gana?"Has ganado":escapar(ganador.nombre)+" ha ganado";
    $("#historia-fin").innerHTML=`<p>${llegada}. <b>${victoria} con ${ganador.puntos} ${ganador.puntos===1?"punto":"puntos"}.</b>${empate}${gana?" "+cierres[id-1]:""}</p>
      <button class="btn azul" data-act="historia-seguir" data-id="${siguiente}">${siguiente>id?"Siguiente nivel":"Ver niveles"}</button>`;
    $("#premio-video")?.remove();
    ir("fin");
  }

  window.Historia={catalogoLocal,abrir,elegir,dificultad,pintar,jugar,preparar,ajustarNivel,cartas,orden,regalo,detalle,rotulo,marcador,tutorial,leccion,reglas,finalizar};
})();
