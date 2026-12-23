/* Una sola pista ambiental por fuerza. La mezcla de efectos sigue en Sonido. */
(function(G){
  "use strict";
  const carpeta="assets/audio/patrullan2/";
  const pistas=Object.freeze({
    municipal:["menu-municipal.m4a","partida-municipal.m4a"],
    guardia_civil:["menu-guardia-civil.m4a","partida-guardia-civil.m4a"],
    policia_nacional:["menu-policia-nacional.m4a","partida-policia-nacional.m4a"]
  });
  const VICTORIA="victoria.m4a", NORMAL=.12, ATENUADA=.045, FINAL=.19;
  let audio=null, ruta="", arrancado=false, timer=0, victoria=false, vista=null;
  function volumen(v){if(audio)audio.volume=v;}
  function preparar(){
    if(audio)return audio;
    const a=audio=new G.Audio();a.preload="none";a.volume=NORMAL;
    a.addEventListener("ended",()=>{if(ruta===VICTORIA){victoria=false;seleccionar("");}});
    return a;
  }
  function seleccionar(n){
    if(n===ruta)return;
    const a=preparar();a.pause();ruta=n;
    if(!n){a.removeAttribute("src");a.load();return;}
    a.src=carpeta+n;a.loop=n!==VICTORIA;volumen(n===VICTORIA?FINAL:timer?ATENUADA:NORMAL);
  }
  function aplicar(){
    if(!vista||!arrancado||!G.Audio)return;
    const {pantalla,mudo,oculta,fuerza}=vista;
    const n=pantalla==="fin"?(victoria?VICTORIA:""):(pistas[fuerza]||pistas.municipal)[pantalla==="juego"?1:0];
    if(mudo||oculta){audio?.pause();return;}
    seleccionar(n);if(n&&audio.paused&&!audio.ended){try{audio.play()?.catch(()=>{});}catch(_){}}
  }
  function sincronizar(v){
    if(v.pantalla!=="fin"&&vista?.pantalla==="fin")victoria=false;
    vista=v;
    if(victoria&&v.pantalla!=="fin"&&v.pantalla==="juego"){audio?.pause();return;}
    aplicar();
  }
  function desbloquear(v){arrancado=true;sincronizar(v);}
  function fin(){
    victoria=true;
    if(timer){G.clearTimeout(timer);timer=0;}
    audio?.pause();
  }
  function efecto(){
    if(!audio||audio.paused||!ruta||ruta===VICTORIA)return;
    volumen(ATENUADA);if(timer)G.clearTimeout(timer);
    timer=G.setTimeout(()=>{timer=0;if(ruta!==VICTORIA)volumen(NORMAL);},190);
  }
  G.MusicaP2=Object.freeze({sincronizar,desbloquear,fin,efecto});
})(window);
