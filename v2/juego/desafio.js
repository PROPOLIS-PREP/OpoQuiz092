/* Reglas puras de Iniciativa. Una baraja por partida, incluso si cambia el destinatario. */
const Desafio = (() => {
  "use strict";
  // Cada clave de fila es el identificador b en los tres catálogos.
  const bloques = {
    legislativo: {municipal:"Legislativo", guardia_civil:"Legislativo", policia_nacional:"Legislativo"},
    policial: {municipal:"Policial", guardia_civil:"Policial", policia_nacional:"Policial y Seguridad"},
    trafico: {municipal:"Tráfico", guardia_civil:"Técnico", policia_nacional:"Tecnología y Movilidad"},
    penal: {municipal:"Penal", guardia_civil:"Penal", policia_nacional:"Penal y Procesal"},
    ordenanzas: {municipal:"Ordenanzas", guardia_civil:"Seguridad", policia_nacional:"Derechos Humanos y Sociedad"},
    social: {municipal:"Social", guardia_civil:"Idiomas", policia_nacional:"Prevención, Entorno y Lengua"}
  };
  const efectos = {
    ascenso: {cantidad:8, nombre:"Convocatoria de ascenso", texto:"Preséntate a tu examen de ascenso si reúnes los méritos. Solo puedes jugarla para ti; no contra un rival.", marca:"ASC"},
    psico: {cantidad:12, nombre:"Psicotécnico", texto:"Saca una carta del mazo de psicos. Puedes jugarla sobre ti o un rival.", marca:"PS"},
    aviso: {cantidad:8, nombre:"Aviso de Central", texto:"Envía a un rival al hito anterior.", marca:"AV"},
    cuartel: {cantidad:1, nombre:"Vuelta al Cuartel", texto:"Devuelve a un rival a la salida sin cobrar ni examinarse.", marca:"HQ"},
    robo: {cantidad:7, nombre:"Robo de comodín", texto:"Toma un comodín de un rival.", marca:"+1"},
    perdida: {cantidad:2, nombre:"Pierde tus comodines", texto:"Quita todos los comodines de un rival.", marca:"×0"},
    puntos: {cantidad:12, nombre:"Pierde 100 puntos", texto:"Resta hasta 100 puntos a un rival.", marca:"−100"}
  };
  function catalogo(incluirPsicos=true) {
    const cartas = [];
    for (const b of Object.keys(bloques)) {
      for (let n=1; n<=7; n++) cartas.push({id:b+"-"+n, tipo:"pregunta", b, n});
    }
    for (const [tipo,e] of Object.entries(efectos)) {
      if(tipo==="psico"&&!incluirPsicos)continue;
      for (let i=1; i<=e.cantidad; i++) cartas.push({id:tipo+"-"+i, tipo});
    }
    return cartas;
  }
  function crear(num, rng) {
    const mazo = catalogo(typeof Psicos==="undefined"||Psicos.disponibles()), manos = Array.from({length:num}, () => []);
    for (let i=mazo.length-1; i>0; i--) {
      const j = Math.floor(rng()*(i+1));
      [mazo[i],mazo[j]] = [mazo[j],mazo[i]];
    }
    for (let i=0; i<3; i++) for (const mano of manos) mano.push(mazo.pop());
    return {mazo, manos, pila:[], pendiente:null, usado:null, vistas:{}};
  }
  const esHito = c => ["salida","descanso","jefatura","juzgado"].includes(c.t);
  function anterior(tablero,pos) {
    for (let i=1; i<=tablero.length; i++) {
      const j=(pos-i+tablero.length)%tablero.length;
      if (esHito(tablero[j])) return j;
    }
    return -1;
  }
  function paradas(tablero,pos,pasos) {
    const lista=[];
    for (let coste=1; coste<pasos; coste++) {
      const i=(pos+coste)%tablero.length;
      if (esHito(tablero[i])) lista.push({i,coste});
    }
    return lista;
  }
  const fuerza = (p, cuerpo) => p.cuerpo || cuerpo;
  const nombre = (c,f) => c.b ? bloques[c.b][f]+" · N"+c.n : efectos[c.tipo].nombre;
  function candidatas(banco,c) {
    const indices=[];
    banco.forEach((q,i) => {if (q.b===c.b && q.n===c.n) indices.push(i)});
    return indices;
  }
  // No reciclar la combinación mientras quede una pregunta o grupo de gemelas sin ver.
  function elegir(banco,indices,vistas,azar) {
    if (!indices.length) return null;
    const usadas=new Set(vistas), libres=indices.filter(i=>!usadas.has(i));
    if (!libres.length) {
      for (const i of indices) usadas.delete(i);
      vistas.splice(0,vistas.length,...usadas);
    }
    const i=azar(libres.length?libres:indices);
    const q=banco[i];
    if (q.g) banco.forEach((x,j)=>{if(x.g===q.g&&!vistas.includes(j)) vistas.push(j)});
    else vistas.push(i);
    return q;
  }
  // Mismo orden y contadores acumulables que la carta de acción del juego.
  const robable = p => ["sirena","tiempo","mitad"].find(k=>p.com[k]>0);
  const destinatario=(c,p,o)=>!!o&&(c.tipo==="ascenso"?o===p:!!c.b||c.tipo==="psico"||o!==p);
  function motivo(c,p,o,tablero,banco,puedeAscenso=()=>false) {
    if (!o) return "Elige destinatario";
    if (c.tipo==="ascenso") return o!==p?"Solo para ti":puedeAscenso(p)?"":"No reúnes los méritos de ascenso o ya estás en el máximo rango";
    if (c.b) return candidatas(banco(o),c).length ? "" : "Sin preguntas de este nivel";
    if (c.tipo==="psico") return typeof Psicos==="undefined"||Psicos.disponibles() ? "" : "Banco no disponible";
    if (o===p) return "Solo rivales";
    if (["robo","perdida"].includes(c.tipo)&&!robable(o)) return "Sin comodines";
    if (c.tipo==="puntos"&&!o.puntos) return "Sin puntos";
    if (c.tipo==="cuartel"&&tablero[o.pos].t==="salida") return "Ya está en la salida";
    return "";
  }
  function confirmar(e,p,accion,id,o,tablero,banco,puedeAscenso) {
    const d=e.desafio, turno=e.ronda+":"+e.turno;
    if (!d || e.online || e.historia || !e.activa || e.jugadores[e.turno]!==p ||
        d.pendiente || d.usado===turno) return false;
    const mano=d.manos[p.id], i=mano.findIndex(c=>c.id===id);
    if (accion==="pasar") {d.usado=turno; return true}
    if (i<0 || !["jugar","descartar"].includes(accion)) return false;
    if (accion==="jugar" && (!e.jugadores.includes(o) || motivo(mano[i],p,o,tablero,banco,puedeAscenso))) return false;
    d.usado=turno;
    d.pendiente={carta:mano.splice(i,1)[0], actor:p.id, objetivo:o?.id, accion, aplicada:false};
    return true;
  }
  function aplicar(d,t,jugadores,tablero,sumar) {
    if (!t || t!==d.pendiente || t.aplicada || t.accion!=="jugar" || t.carta.b || ["psico","ascenso"].includes(t.carta.tipo)) return;
    t.aplicada=true;
    const p=jugadores[t.actor], o=jugadores[t.objetivo];
    switch(t.carta.tipo) {
      case "aviso": case "cuartel":
        o.pos=t.carta.tipo==="aviso"?anterior(tablero,o.pos):tablero.findIndex(c=>c.t==="salida");
        o.vuelta=false;
        return "Destino · "+tablero[o.pos].n;
      case "robo": {
        const k=robable(o);
        o.com[k]--; p.com[k]++;
        return "Recibes "+({mitad:"50/50",sirena:"sirena",tiempo:"+10 s"})[k];
      }
      case "perdida":
        for (const k of Object.keys(o.com)) o.com[k]=0;
        return "Sin comodines";
      case "puntos": {
        const n=Math.min(100,o.puntos);
        sumar(o,-n);
        return "−"+n+" puntos";
      }
    }
  }
  function cerrar(d,t) {
    if (!t || d.pendiente!==t || (t.accion==="jugar"&&!t.aplicada)) return false;
    d.pila.push(t.carta);
    d.pendiente=null;
    if (d.mazo.length) {d.manos[t.actor].push(d.mazo.pop()); return true}
    return false;
  }
  return {bloques,efectos,catalogo,crear,anterior,paradas,fuerza,nombre,candidatas,elegir,destinatario,motivo,confirmar,aplicar,cerrar};
})();
if (typeof module!=="undefined" && module.exports) module.exports=Desafio;
