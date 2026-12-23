(function(){
  "use strict";
  // Trazos propios para fondos claros y oscuros. Cada símbolo cabe en 32 × 32.
  const oro="#ffc440",luz="#fff4c4",azul="#378eea",hielo="#c3eaff",rojo="#f65454",verde="#44cd95",tinta="#10294f",blanco="#fff";
  const linea=(d,c=tinta,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const forma=(d,c)=>`<path d="${d}" fill="${c}"/>`;
  const caja=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const punto=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const estrella=forma("M16 3l4 8 9 1.5-6.5 6.4 1.6 9L16 24l-8.1 3.9 1.6-9L3 12.5 12 11Z",oro)+linea("m12 15 3-.8 1.4-3",luz,2.4);
  const placa=forma("M16 2Q24 6 29 6l-1 10q-2 9-12 14Q6 25 4 16L3 6Q9 6 16 2Z",azul)+forma("M16 5v21Q8 21 7 15l-.6-6Z",hielo);
  const papel=caja(6,3,20,26,3,blanco)+linea("M11 11h10M11 16h10m-10 5h6");
  const reloj=punto(16,17,12,blanco)+linea("M16 10v7l5 3",tinta,3);
  const luzTecho=caja(11,2,10,5,2,rojo)+linea("M17 4h2",hielo);
  const coche=forma("M4 15 8 7h16l4 8Z",hielo)+caja(2,14,28,12,4,azul)+linea("M6 19h3m14 0h3",luz,3)+linea("M13 21h6M7 27v1m18-1v1",tinta,3);
  const rutas={
    escudo:placa+linea("m10 15 4 4 8-9",tinta,3),
    merito:estrella,
    racha:forma("M17 2c1 9-10 10-7 17-3-1-4-4-4-6-7 14 8 20 17 14 8-6 4-15 0-19 0 3-1 5-2 6 1-5-1-9-4-12Z",rojo)+forma("M17 15c0 4-6 6-5 10 2 6 13 1 5-10Z",oro),
    efecto:forma("M15 2h12L17 13h8L9 30l4-12H5Z",oro)+linea("M6 5v5M3.5 7.5h5M25 21v6m-3-3h6",blanco),
    mitad:linea("M22 24 6 5l4 1 13 14M10 24 26 5l-4 1L9 20",tinta,2.3)+punto(8,24,5,rojo)+punto(24,24,5,azul)+punto(8,24,1.3,blanco)+punto(24,24,1.3,blanco)+punto(16,15,2.5,oro),
    tiempo:caja(11,1,10,4,1,oro)+linea("m24 9 3-3")+punto(16,18,12,azul)+punto(16,18,9,blanco)+linea("M16 12v6l4 2",rojo,2.6),
    sirena:forma("M6 24 8 13c1-8 15-8 16 0l2 11Z",rojo)+linea("m12 17 .6-4 2-1",blanco,2.6)+caja(3,23,26,5,2,azul)+linea("M16 2v2M4 6l2 2m20 0 2-2",oro,3),
    dado:caja(3,3,26,26,6,blanco)+linea("M6 23q0 3 4 3h12q4 0 4-4",hielo,3)+[[10,10],[22,10],[16,16],[10,22],[22,22]].map(([x,y])=>punto(x,y,2,tinta)).join(""),
    posicion:forma("M16 30Q4 19 4 13a12 11 0 1 1 24 0q0 6-12 17Z",rojo)+punto(16,13,5,blanco),
    meta:linea("M6 29V3",tinta,3)+forma("M6 4h23v16H6Z",blanco)+`<path d="M7 5h7v7H7zm14 0h7v7h-7zm-7 7h7v7h-7z" fill="${tinta}" stroke="none"/>`,
    bandera:linea("M6 29V3",tinta,3)+forma("M6 5q6-4 12 0t11 0v13q-6 4-11 0T6 18Z",rojo),
    sonido:forma("M3 11h6l9-7v24l-9-7H3Z",azul)+linea("M22 11q4 5 0 10m4-14q7 9 0 18",tinta,2.6),
    silencio:forma("M3 11h6l9-7v24l-9-7H3Z",hielo)+linea("m22 12 7 8m0-8-7 8",rojo,3),
    cerrar:linea("M7 7l18 18M25 7 7 25",tinta,5),
    bien:punto(16,16,13,verde)+linea("m9 16 5 5 9-11",blanco,3.8),
    mal:punto(16,16,13,rojo)+linea("m11 11 10 10m0-10L11 21",blanco,3.4),
    moneda:punto(16,16,14,oro)+punto(16,16,10,"#ea9521")+linea("M13 23V10h5a4 4 0 0 1 0 8h-5",luz,3),
    copa:linea("M9 8H2q0 10 10 10m11-10h7q0 10-10 10",tinta,3)+forma("M7 4h18l-1 9q-1 6-6 7v5h5v4H9v-4h5v-5q-5-1-6-7Z",oro)+linea("M12 8l1 5",luz,3),
    medalla:forma("M5 2h8l10 15h-9Z",azul)+forma("M27 2h-8L9 17h9Z",rojo)+punto(16,20,10,oro)+linea("m12 20 3 3 6-7",tinta,2.6),
    sobre:caja(2,6,28,20,3,luz)+linea("M3 24l10-9m16 9-10-9")+forma("M3 7l13 11L29 7Z",oro),
    regalo:forma("M16 10C-3 8 11-7 16 10c19-2 5-17 0 0",oro)+caja(4,12,24,17,3,rojo)+caja(2,9,28,7,2,"#ff7b78")+caja(13,9,6,20,1,oro),
    libro:forma("M2 5q7-3 14 2 7-5 14-2v21q-7-3-14 2-7-5-14-2Z",hielo)+linea("M16 7v20M6 10l6 1m-6 4 6 1m8-5 6-1m-6 6 6-1"),
    video:caja(2,5,28,22,4,azul)+forma("M13 10v12l10-6Z",blanco)+linea("M6 9v1m0 5v1m0 5v1m20-13v1m0 5v1m0 5v1",blanco),
    red:punto(16,16,13,azul)+linea("M4 16h24M16 4q-12 12 0 24 12-12 0-24Z",blanco),
    grupo:punto(10,11,6,oro)+punto(22,11,6,hielo)+forma("M12 27q1-18 17-5l1 5Z",azul)+forma("M2 27q0-18 17-5l1 5Z",verde),
    candado:linea("M9 15V9a7 7 0 0 1 14 0v6",tinta,4)+caja(4,13,24,16,3,oro)+linea("M16 19v4",tinta,4),
    aviso:forma("M16 2 30 28H2Z",oro)+linea("M16 12v6m0 5v.1",tinta,3.5),
    prueba:forma("M12 3h8v10l10 14q0 2-3 2H5q-3 0-3-2l10-14Z",hielo)+forma("M10 19h12l6 8H4Z",verde)+linea("M10 3h12"),
    jugar:forma("M7 3v26l22-13Z",blanco),
  };

  Object.assign(rutas,{
    parking:caja(3,3,26,26,5,azul)+linea("M12 24V9h6a5 5 0 0 1 0 10h-6",blanco,3.8),
    caja:forma("M2 9 16 2l14 7v14l-14 7-14-7Z",oro)+forma("M2 9l14 7 14-7-14-7Z",luz)+linea("M16 16v14M9 6l14 7v6"),
    coche,
    alarma:forma("M4 13Q-1 5 9 2l3 4Zm24 0q5-8-5-11l-3 4Z",rojo)+linea("M9 26l-2 3m16-3 2 3",tinta,3)+reloj,
    uniforme:forma("M2 8 11 3h10l9 5-2 8-4-1v14H8V15l-4 1Z",azul)+forma("M10 3l6 10 6-10Z",blanco)+linea("M16 13v15m3-12h3M5 10l3 1m16 0 3-1",luz),
    papel,
    verde:caja(7,1,18,30,6,tinta)+punto(16,7,3,"#a94552")+punto(16,14,3,"#bc9453")+punto(16,23,6,verde)+linea("M13 23l1-2",blanco),
    bolsa:forma("M12 10 8 3l8 1 8-1-4 7c14 10 11 19 1 19H11C1 29-2 20 12 10Z",oro)+linea("M10 10h12M16 14v11m3-9h-5q-4 2 0 4h4q4 2 0 4h-5"),
    pista:punto(13,13,10,hielo)+linea("M21 21l7 7",tinta,6)+linea("M21 21l7 7",oro,3)+linea("M10 10q3-6 6 0 1 2-3 4m0 4v.1",tinta,2.6),
    cafe:linea("M10 7q-3-1 0-5m6 5q-3-1 0-5M4 29h22")+caja(19,12,11,10,5,blanco)+forma("M3 11h20l-1 10q-1 6-9 6t-9-6Z",rojo)+linea("M8 15v4",luz,3),
    equipo:caja(11,2,10,10,4,oro)+caja(4,6,24,24,7,azul)+caja(8,17,16,10,3,hielo)+linea("M12 21h8M14 11h4",tinta,2.6),
    escribir:papel+forma("M11 24l2-6L26 5l4 4-13 13Z",oro)+linea("M23 8l4 4"),
    estallido:forma("M2 17l7-4-5-9 10 6 5-8 1 9 10-4-6 10 6 5-10-1-3 9-5-8-9 5 5-8Z",rojo)+forma("M12 17l5-4 3 5-5 3Z",oro),
    parte:caja(4,5,24,25,3,oro)+caja(7,8,18,19,1,blanco)+caja(10,2,12,8,2,azul)+linea("m11 18 3 3 7-7",verde,3),
    calendario:caja(3,5,26,24,3,blanco)+caja(3,5,26,9,2,rojo)+linea("M10 2v6m12-6v6M9 19h2m4 0h2m4 0h2m-14 5h2m4 0h2",tinta,2.6),
    patrulla:coche+luzTecho,
    llave:forma("M16 17q14 2 13-9Q24-3 14 6q-3 3-2 8L2 24v6h6v-4h5v-5Z",oro)+punto(22,9,3,blanco),
    vale:forma("M2 7h28v6q-6 3 0 6v6H2v-6q6-3 0-6Z",hielo)+linea("M21 9v2m0 4v2m0 4v2")+linea("M10 13l6 6m0-6-6 6",rojo,3)
  });
  function svg(clave,tam=20){
    if(!Object.prototype.hasOwnProperty.call(rutas,clave))return "";
    return `<svg class="simbolo" data-simbolo="${clave}" width="${tam}" height="${tam}" viewBox="0 0 32 32" fill="none" stroke="${tinta}" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-.2em;pointer-events:none;flex:none" aria-hidden="true">${rutas[clave]}</svg>`;
  }
  window.Simbolos={svg};
})();
