// Operación Horizonte. Los tres cuerpos recorren el mismo trazado. El nombre de cada
// bloque lo proporciona la partida al pintar la maqueta, igual que en la ruleta.
(function () {
  "use strict";

  // Cada tramo indica rumbo, pasos y lugar. La primera posición es la salida y la
  // última, la meta. Las demás casillas de tipo salida son controles de ascenso.
  const escenarios = [
    {
      nombre: "La academia", subtitulo: "Primer servicio", bots: 1, color: "#efb84f",
      mision: "Completa las prácticas y recoge tu primer encargo de la Operación Horizonte.",
      tramos: [["E",5,"Pista de prácticas"],["N",3,"Gimnasio"],["O",5,"Patio central"],
        ["N",3,"Biblioteca"],["E",5,"Aulas"]],
      tipos: `salida legislativo policial juzgado regalo penal
              salida trafico descanso accion ordenanzas jefatura sancion social
              tunel legislativo accion salidatunel salida regalo policial salida`
    },
    {
      nombre: "Barrio antiguo", subtitulo: "El primer aviso", bots: 1, color: "#fd9872",
      mision: "En el mercado se ha perdido la señal de radio. Cruza el barrio y localiza la última patrulla que la recibió.",
      tramos: [["N",2,"Calle Mayor"],["E",3,"Mercado"],["S",2,"Los Arcos"],["E",3,"Ronda Sur"],
        ["N",4,"Puerta del Sol"],["O",4,"Plaza Vieja"],["N",3,"El Reloj"],["E",3,"Mirador"]],
      tipos: `salida social legislativo regalo trafico juzgado accion
              policial salida ordenanzas sancion jefatura penal descanso
              tunel social regalo policial salidatunel salida
              accion trafico legislativo ordenanzas salida`
    },
    {
      nombre: "Parque del río", subtitulo: "Tras la pista", bots: 2, color: "#75d599",
      mision: "La patrulla siguió el cauce hasta el parque. Llega al embarcadero para recuperar su parte de servicio.",
      tramos: [["O",4,"Alameda"],["N",2,"Senda del lago"],["E",2,"El Bosque"],["N",2,"Pasarela"],
        ["O",4,"Los Sauces"],["N",2,"Los Pinos"],["E",6,"Puente Verde"],["N",2,"Ribera"],["O",3,"Embarcadero"]],
      tipos: `salida trafico accion policial descanso legislativo sancion
              juzgado penal salida regalo social tunel ordenanzas accion
              legislativo salidatunel jefatura policial salida trafico sancion
              regalo social penal accion ordenanzas salida`
    },
    {
      nombre: "Puerto del Este", subtitulo: "En el muelle", bots: 2, color: "#60cef0",
      mision: "El parte menciona una baliza averiada en el puerto. Recorre los muelles y recoge el informe del farero.",
      tramos: [["N",7,"Espigón"],["E",2,"Dársena"],["S",5,"Aduana"],["E",2,"La Lonja"],
        ["N",6,"Astillero"],["E",3,"El Varadero"],["S",5,"Faro"]],
      tipos: `salida ordenanzas legislativo regalo policial sancion social
              accion juzgado trafico salida jefatura tunel penal descanso
              ordenanzas salidatunel regalo sancion policial salida legislativo
              accion social penal descanso trafico regalo ordenanzas sancion salida`
    },
    {
      nombre: "Sierra Nevada", subtitulo: "Sin cobertura", bots: 3, color: "#afcbff",
      mision: "El fallo viene del repetidor de la sierra. Sube hasta la estación y restablece el enlace con la central.",
      tramos: [["E",6,"El Valle"],["N",2,"Barranco"],["O",4,"Las Rocas"],["N",2,"Refugio"],
        ["E",3,"Collado"],["N",2,"Teleférico"],["O",5,"El Pinar"],["N",2,"Sendas"],["E",5,"Mirador"],["N",2,"Cumbre"]],
      tipos: `salida penal accion ordenanzas sancion social juzgado trafico
              salida regalo policial tunel legislativo accion penal salidatunel
              jefatura salida sancion ordenanzas trafico regalo legislativo social
              descanso policial salida accion sancion social penal trafico regalo salida`
    },
    {
      nombre: "Centro de mando", subtitulo: "Horizonte en línea", bots: 3, color: "#bca2ff",
      mision: "La señal ha vuelto. Lleva el último parte a la sala de control para reconectar todas las patrullas y cerrar la operación.",
      tramos: [["E",7,"Perímetro"],["N",9,"Acceso este"],["O",7,"Comunicaciones"],
        ["S",6,"Helipuerto"],["E",4,"Paseo central"],["N",3,"Sala de control"]],
      tipos: `salida policial legislativo sancion social accion trafico regalo penal
              salida ordenanzas juzgado accion jefatura policial sancion social
              descanso salida legislativo tunel ordenanzas penal accion trafico
              salidatunel regalo salida sancion policial legislativo social accion
              ordenanzas penal trafico salida`
    }
  ];

  const nombres = {
    salida: "Comisaría", jefatura: "Jefatura", descanso: "Descanso", juzgado: "Juzgado",
    tunel: "Entrada del túnel", salidatunel: "Salida del túnel", sancion: "Sanción", regalo: "Regalo", accion: "Acción",
    legislativo: "Legislativo", policial: "Policial", ordenanzas: "Ordenanzas", social: "Social", trafico: "Tráfico", penal: "Penal"
  };
  const rumbo = {N: [0,-1], S: [0,1], E: [1,0], O: [-1,0]};
  function trazar({tramos, tipos, ...ficha}, i) {
    const puntos = [[0,0]];
    let x = 0, y = 0;
    for (const [dir, pasos, lugar] of tramos) {
      const [dx,dy] = rumbo[dir];
      for (let j = 0; j < pasos; j++) puntos.push([x += dx, y += dy, lugar]);
    }
    const xs = puntos.map(p => p[0]), ys = puntos.map(p => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    const vbW = 200 + 150 * (Math.max(...xs) - x0), vbH = 184 + 120 * (Math.max(...ys) - y0);
    const geo = {ancho: vbW / 1218, fondo: vbH / 1218, vbW, vbH};
    const lista = tipos.trim().split(/\s+/);
    if (lista.length !== puntos.length) throw new Error("Trazado incompleto en " + ficha.nombre);
    const casillas = puntos.map(([u, v, lugar], k) => {
      const t = lista[k];
      const n = !k ? "Salida" : k === puntos.length - 1 ? "Meta" :
        ["salida","jefatura","descanso","juzgado","tunel","salidatunel"].includes(t) ? nombres[t] : lugar + " · " + (k+1);
      return {n, t, f: "", x: 100 + (u - x0) * 150, y: 92 + (v - y0) * 120};
    });
    return {...ficha, id: i + 1, geo, casillas};
  }
  const niveles = escenarios.map(trazar);

  // Las baldosas comparten los motivos de la ruleta y un bisel de madera como los
  // tableros de maqueta. Las siluetas están en una retícula de 24 × 24.
  const insignias = {
    salida: '<path d="M12 1L22 5V11Q21 19 12 23Q3 19 2 11V5Z" fill="#225387"/><path d="M5 10L12 6L19 10M5 15L12 11L19 15" fill="none" stroke="#ffe483" stroke-width="2.6"/>',
    inicio: '<path d="M4 23V2M5 3Q10 1 13 3T23 3V15Q18 17 13 15T5 15Z" fill="#c6ff8e"/><path d="M4 1V23" stroke="#fff" stroke-width="2.8"/>',
    meta: '<path d="M3 23V2H23V17H3Z"/><path d="M4 2h5v5H4zm10 0h5v5h-5zM9 7h5v5H9zm10 0h4v5h-4zM4 12h5v5H4zm10 0h5v5h-5z" fill="#12284c" stroke="none"/>',
    legislativo: '<path d="M2 4Q7 2 12 5Q17 2 22 4V20Q17 18 12 21Q7 18 2 20ZM12 5V21M5 9L9 10M15 10L19 9M5 13L9 14M15 14L19 13"/>',
    policial: '<path d="M3 14L12 2L21 14L12 22Z" fill="#fa6655" stroke="none"/><path d="M4 17L6 10C7 3 17 3 18 10L20 17Z" fill="#ff6652"/><path d="M2 17H22V21H2ZM12 1V3M2 4L5 7M22 4L19 7"/><path d="M9 10L8 14" stroke="#fff"/>',
    trafico: '<path d="M10 2H14L23 22H1Z" fill="#254467"/><path d="M12 6V9M12 12V18" stroke="#fff" stroke-width="2.5"/>',
    penal: '<path d="M1 8L10 1L17 9L8 16ZM13 13L22 21M2 21H13" stroke-width="2.5"/><path d="M5 7L10 12" stroke="#cca968"/>',
    ordenanzas: '<path d="M1 8L12 1L23 8H1ZM4 10V19M9 10V19M15 10V19M20 10V19M1 21H23"/><path d="M4 10V19M9 10V19M15 10V19M20 10V19M1 21H23" stroke="#fff4dd" stroke-width="2.8"/>',
    social: '<circle cx="7" cy="8" r="4"/><path d="M1 20Q1 13 7 13T13 20Z"/><circle cx="16" cy="7" r="5" fill="#ffe383"/><path d="M9 21Q9 13 16 13T23 21Z" fill="#ffe383"/>',
    accion: '<path d="M8 7V1M18 5Q21 7 18 9M21 2Q25 7 21 12" fill="none" stroke="#fff" stroke-width="2"/><rect x="4" y="6" width="12" height="17" rx="3"/><path d="M7 10H13M7 13H13M9 18H11"/>',
    regalo: '<path d="M3 12V22H21V12M1 7H23V12H1ZM12 7C-4 5 9 -4 12 7C15 -4 28 5 12 7Z"/><path d="M12 7V22" stroke="#ed4f79" stroke-width="4"/>',
    sancion: '<path d="M12 1L23 21H1Z" fill="#ffcd52"/><path d="M12 9V14M12 17V18" stroke-width="3"/>',
    descanso: '<path d="M3 6H18V14Q18 21 11 21H10Q3 21 3 14ZM18 8H22V13L18 15M8 1V3M13 1V3"/>',
    jefatura: '<path d="M12 1L15 8L23 9L17 15L19 23L12 19L5 23L7 15L1 9L9 8Z" fill="#ffe170"/>',
    juzgado: '<path d="M12 3V21M3 6H21M6 21H18M5 6L1 15Q5 21 9 15ZM19 6L15 15Q19 21 23 15Z" stroke="#ffe798" fill="none" stroke-width="1.8"/>',
    tunel: '<path d="M2 21V12A10 10 0 0 1 22 12V21Z"/><path d="M6 21V12A6 6 0 0 1 18 12V21Z" fill="#172c48"/><path d="M9 15L12 12L15 15M12 12V20" stroke="#ffda59" fill="none"/>',
    salidatunel: '<path d="M2 21V12A10 10 0 0 1 22 12V21Z" fill="#ffdb6c"/><path d="M8 13L12 9L16 13M12 10V20" fill="none" stroke-width="2.4"/>'
  };
  const colores = {
    legislativo:"#2368b6", policial:"#243f91", trafico:"#c85918", penal:"#b72e3d", ordenanzas:"#238450", social:"#99592f",
    accion:"#803bac", regalo:"#be347a", sancion:"#3f495a", descanso:"#22695f", juzgado:"#285477", jefatura:"#785531",
    tunel:"#535672", salidatunel:"#388397", inicio:"#0d805d", salida:"#ab6914", meta:"#a85b0c"
  };
  const temas = {
    "Tecnología y Movilidad":"Tecnología", "Prevención, Entorno y Lengua":"Prevención",
    "Derechos Humanos y Sociedad":"DD. HH.", "Penal y Procesal":"Penal", "Policial y Seguridad":"Policial"
  };
  const nombresCortos = {tunel:"Túnel", salidatunel:"Salida túnel", inicio:"Salida", meta:"Meta"};
  const suelos = [
    ["#f1deb3","#bda277"],["#e5bf90","#b9734e"],["#a9cf72","#48835c"],
    ["#41c3cc","#136593"],["#d7e8ef","#718f9e"],["#355476","#172641"]
  ];
  const grupo = (x, y, contenido, escala=1) => `<g transform="translate(${x} ${y}) scale(${escala})">${contenido}</g>`;
  const texto = s => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const linea = (d, color, grosor, mas="") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${grosor}" ${mas}/>`;

  // Una copia en la partida y varias miniaturas pueden compartir documento.
  let numero = 0;
  function dibujar(nivel, nombreBloque, mini) {
    const {id, casillas, geo:{vbW:w, vbH:h}} = nivel, prefijo = "p2hist" + (++numero) + "-";
    const url = clave => `url(#${prefijo}${clave})`;
    const degradado = (clave, tonos, horizontal=false) =>
      `<linearGradient id="${prefijo}${clave}" x2="${horizontal?1:0}" y2="${horizontal?0:1}">` +
      tonos.map((color,i)=>`<stop offset="${i/(tonos.length-1)}" stop-color="${color}"/>`).join("") + "</linearGradient>";
    const banda = (margen, esquina) => {
      const a = margen, b = w-a, c = h-a, r = esquina;
      return `M${a+r} ${a}H${b-r}L${b} ${a+r}V${c-r}L${b-r} ${c}H${a+r}L${a} ${c-r}V${a+r}Z`;
    };
    const borde = banda(6,42), interior = banda(29,31);
    const defs = [
      degradado("madera",["#76452a","#c38d51","#875032","#dba566","#895333","#bc814f"],true),
      degradado("oro",["#a76420","#ffefac","#cd842e","#fff1ac","#b87539"],true),
      degradado("suelo",suelos[id-1]),
      degradado("luz",["#ffffff55","#ffffff04","#00091c12","#0a112849"]),
      `<clipPath id="${prefijo}recorte"><path d="${interior}"/></clipPath>`
    ];
    const simbolos = new Set();
    function usar(clave, dibujo, x, y, tam=1) {
      if (!simbolos.has(clave)) {
        defs.push(`<g id="${prefijo}${clave}">${dibujo}</g>`);
        simbolos.add(clave);
      }
      return `<use href="#${prefijo}${clave}" transform="translate(${x} ${y}) scale(${tam})"/>`;
    }

    const marco = `<path d="${borde}" fill="#442814" stroke="#211425" stroke-width="7" transform="translate(0 13)"/>
      <path d="${borde}" fill="${url('madera')}" stroke="#512b1a" stroke-width="5"/>
      ${linea(banda(10,41), "#ffd497", 2)}${linea(banda(20,35), "#532614", 6)}
      ${linea(banda(20,35), url("oro"), 3)}
      <path d="${interior}" fill="${url('suelo')}" stroke="#442516" stroke-width="5"/>`;
    const suelo = decorar(nivel, usar);
    const ruta = "M" + casillas.map(c => c.x+" "+c.y).join("L");
    const camino = linea(ruta,"#16254166",82)+linea(ruta,"#dda653",67)+linea(ruta,"#24354a",61);
    const baldosas = casillas.map(({x,y,t}, i) => {
      const clave = i === 0 ? "inicio" : i === casillas.length-1 ? "meta" : t;
      const hito = ["inicio","meta","salida","jefatura","juzgado","descanso"].includes(clave);
      const anterior = casillas[i-1];
      const flecha = i ? `<path d="M-6 -12L5 0L-6 12" fill="none" stroke="#ffdd86" stroke-width="6"
        transform="translate(${(x+anterior.x)/2} ${(y+anterior.y)/2}) rotate(${x===anterior.x ? (y>anterior.y ? 90 : -90) : x>anterior.x ? 0 : 180})"/>` : "";
      const bloque = nombreBloque && ["legislativo","policial","trafico","penal","ordenanzas","social"].includes(t) ? nombreBloque(t) : "";
      const rotulo = nombresCortos[clave] || temas[bloque] || bloque || nombres[t];
      const baldosa = `<rect x="-63" y="-39" width="126" height="90" rx="13" fill="#12213a" stroke="#130e20" stroke-width="3"/>
        <rect x="-63" y="-46" width="126" height="88" rx="13" fill="${colores[clave]}" stroke="${hito ? url("oro") : "#15223c"}" stroke-width="${hito?5:3}"/>
        <rect x="-59" y="-42" width="118" height="80" rx="10" fill="${url('luz')}" stroke="#ffffff66" stroke-width="2"/>`;
      const marca = `<g fill="#fff6da" stroke="#102443" stroke-width="1.5">${insignias[clave]}</g>`;
      const info = mini ? "" :
        `<circle cx="-42" cy="-25" r="14" fill="#0c1e3c9c"/>
         <text x="-42" y="-19" fill="#fff5dd" font-size="16">${i+1}</text>
         <text y="29" fill="#fff9ee" stroke="#121b3c99" stroke-width="4" paint-order="stroke"
           font-size="${rotulo.length>9?16:19}">${texto(rotulo)}</text>`;
      return flecha + grupo(x,y,
        usar("b-"+clave,baldosa,0,0) + usar("i-"+clave,marca,mini?-33:-23,mini?-34:-39,mini?2.75:1.9) + info);
    }).join("");
    const attrs = `xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" viewBox="0 0 ${w} ${h}"`;
    const base = mini ? "" : `<svg class="pn-base" ${attrs} preserveAspectRatio="none"><path d="${borde}" fill="#3b241b" stroke="#1b1423" stroke-width="7"/></svg>`;
    const vista = mini ? "" : 'class="pn-maqueta" preserveAspectRatio="none"';
    return base + `<svg ${vista} ${attrs} stroke-linejoin="round" stroke-linecap="round">
      <defs>${defs.join("")}</defs>${marco}
      <g clip-path="${url('recorte')}">${suelo}${camino}</g>
      <g text-anchor="middle" font-family="Nunito,Arial,sans-serif" font-weight="900">${baldosas}</g></svg>`;
  }

  // El origen de los edificios es la esquina delantera al nivel del suelo.
  // Las dos fachadas, las cubiertas y el pavimento comparten los mismos ejes.
  const paletas = {
    aula: ["#ffe2ac", "#c38d62", "#638ca8", "#214d74"],
    teja: ["#ffd494", "#c27854", "#e88149", "#9d3e2f"],
    casa: ["#fff0c7", "#dfb47a", "#cf5e3a", "#952b21"],
    cristal: ["#427ba2", "#2d486e", "#7594b3", "#1a314f"]
  };
  function edificio(estilo, ancho, fondo, pisos, reloj=false) {
    const [claro, sombra, teja, alero] = paletas[estilo], alto = 31*pisos+13, vidrio = estilo === "cristal";
    function fachada(w, lado) {
      const col = Math.round(w/24);
      let ventanas = "";
      for (let j=0; j<pisos; j++) {
        const y = -31*(j+1)+2;
        for (let i=0; i<col; i++) {
          const x = (i+.5)*w/col;
          if (!j && i===Math.floor(col/2)) {
            ventanas += grupo(x, 0, '<path d="M-9 0V-26H9V0" fill="#183955" stroke="#fff1d2" stroke-width="3"/><path d="M0 -26V0M-8 -21H8" stroke="#badddf" stroke-width="2"/>');
          } else if (reloj && j===pisos-1) {
            if (!i) ventanas += grupo(w/2,y+10,'<circle r="12" stroke="#a97135" stroke-width="2" fill="#fff3cd"/><path d="M0 -8V0L7 3" stroke="#233d5b" stroke-width="3" fill="none"/>');
          } else {
            const luz = vidrio && (j + i*2)%4 === 1;
            ventanas += grupo(x,y,`<rect x="-7" width="14" height="19" fill="${luz?"#ffdb7d":"#19344f"}" stroke="${vidrio?"#62b6d2":"#fff1c8"}" stroke-width="2"/>
              <path d="M-5 2H5L-5 13Z" fill="#7accdf" opacity=".6"/><path d="M-8 9H8M0 0V19" stroke="#e4ecfc80"/>`);
          }
        }
        ventanas += linea(`M0 ${y-6}h${w}`,vidrio?"#172944":"#945d45",3);
      }
      return `<g transform="matrix(${lado} -.45 0 1 0 0)"><rect y="-${alto}" width="${w}" height="${alto}" fill="${lado<0?claro:sombra}" stroke="#342234" stroke-width="2"/>
        ${ventanas}<path d="M0 -4h${w}" stroke="#17274766" stroke-width="7"/></g>`;
    }
    const losa = (a,b) => `M0 0L${-a} ${-.45*a}l${b} ${-.45*b}L${b} ${-.45*b}Z`;
    return `<path d="${losa(ancho+14,fondo+14)}" transform="translate(-10 16)" stroke="#07142b38" stroke-width="14" fill="#07142b50"/>
      <path d="${losa(ancho+13,fondo+13)}" transform="translate(0 11)" fill="#b9bfd2" stroke="#57586a" stroke-width="4"/>
      <path d="${losa(ancho+13,fondo+13)}" transform="translate(0 7)" fill="#f3d9b8"/>
      ${fachada(ancho,-1)}${fachada(fondo,1)}
      <path d="${losa(ancho+5,fondo+5)}" transform="translate(0 ${8-alto})" fill="${alero}" stroke="${alero}" stroke-width="7"/>
      <path d="${losa(ancho+5,fondo+5)}" transform="translate(0 ${1-alto})" fill="${teja}" stroke="${alero}" stroke-width="3"/>
      <path d="M0 ${-alto}l${fondo} ${-.45*fondo}l${-ancho} ${-.45*ancho}Z" fill="#17294440"/>
      <path d="M${-ancho} ${-alto-.45*ancho}l${ancho} ${.45*ancho}l${fondo} ${-.45*fondo}" fill="none" stroke="#fff4be" stroke-width="2"/>`;
  }

  const arbol = `<ellipse cy="-2" rx="33" ry="12" fill="#12243638"/>
    <path d="M0 0V-55M0 -20L-15 -38" stroke="#784b30" stroke-width="8"/>
    <path d="M-2 -3V-51" stroke="#cd944e" stroke-width="3"/>
    <path d="M-20 -34C-49 -50 -25 -85 -8 -84C16 -95 40 -68 30 -47C32 -28 6 -19 -20 -34" fill="#236445" stroke="#1b513c" stroke-width="2"/>
    <circle cx="-11" cy="-55" r="22" fill="#64a439"/><circle cx="7" cy="-68" r="18" fill="#82b942"/>
    <circle cx="-8" cy="-71" r="14" fill="#a5cb4e"/><circle cx="-17" cy="-63" r="11" fill="#afd85c"/>`;
  const pino = `<ellipse rx="32" ry="11" fill="#14244647"/><path d="M0 0V-37" stroke="#713e2e" stroke-width="8"/>
    <path d="M0 -101L-22 -63H-14L-28 -38H-19L-34 -15Q0 -1 34 -15L19 -38H28L14 -63H22Z" fill="#14504a" stroke="#153c43" stroke-width="2"/>
    <path d="M0 -101L-22 -63L0 -56L-14 -59L-28 -38L-2 -32L-19 -34L-34 -15L-3 -10Z" fill="#3b9062"/>
    <path d="M0 -101L-16 -71L-5 -74L0 -65L5 -73L15 -74Z" fill="#e1fff4"/>`;
  const cipres = `<ellipse rx="20" ry="7" fill="#26334646"/><path d="M0 0V-24" stroke="#774632" stroke-width="7"/>
    <path d="M0 -104Q39 -3 0 -12Q-39 -3 0 -104" fill="#256450" stroke="#184c39" stroke-width="2"/>
    <path d="M0 -100Q-26 -21 -7 -20Z" fill="#89ad4a"/>`;
  const bandera = `<path d="M0 0V-61" stroke="#193864" stroke-width="4"/><circle cy="-62" r="4" fill="#ffd680"/>
    <path d="M2 -57Q12 -63 23 -57T47 -57V-30Q35 -24 23 -30T2 -30Z" fill="#cf3e30"/>
    <path d="M2 -51Q12 -57 23 -51T47 -51V-36Q35 -30 23 -36T2 -36Z" fill="#ffd845"/>`;
  const fuente = `<ellipse rx="84" ry="38" fill="#5c463e5c" cy="8"/>
    <ellipse rx="80" ry="36" fill="#987961" cy="4"/><ellipse rx="74" ry="31" fill="#46b9cd" stroke="#ffe2b5" stroke-width="11"/>
    <ellipse rx="45" ry="17" stroke="#e4fffd" stroke-width="3" fill="none"/>
    <path d="M-6 0V-63H6V0Z" fill="#ad8154"/><path d="M-3 0V-63" stroke="#ffe2bb" stroke-width="5"/>
    <ellipse rx="36" ry="14" cy="-50" fill="#946547"/><ellipse rx="31" ry="10" cy="-55" fill="#38b8dc" stroke="#fff1ba" stroke-width="5"/>
    <path d="M-62 0Q-48 -69 -23 -52M62 0Q48 -69 23 -52M-23 -52Q0 -135 23 -52M-11 -50Q0 -142 11 -50" stroke="#c4fbff" stroke-width="5" fill="none"/>`;
  const pista = `<rect width="417" height="204" rx="102" fill="#b04b34" stroke="#913525" stroke-width="2"/>
    <g fill="none" stroke="#ffe7bf" stroke-width="2"><rect x="7" y="7" width="403" height="190" rx="95"/>
    <rect x="17" y="17" width="383" height="170" rx="85"/><rect x="27" y="27" width="363" height="150" rx="75"/>
    <rect x="37" y="37" width="343" height="130" rx="65" fill="#8ab14e"/>
    <path d="M208 1V36M208 167V204M123 39V165H294V39ZM208 39V165M123 79H143V126H123M294 79H274V126H294"/>
    <circle cx="208" cy="102" r="24"/></g>`;
  const cumbre = `<path d="M-220 0L-121 -128L-86 -104L-24 -210L8 -184L56 -94L87 -119L193 -13L53 5L-56 -12Z" fill="#50719b"/>
    <path d="M-24 -210L-86 -104L-121 -128L-220 0L-127 -46L-103 -31L-33 -68Z" fill="#92afc9"/>
    <path d="M-24 -210L-37 -57L-84 -12L-11 -30L53 5L23 -66L56 -94Z" fill="#416086"/>
    <path d="M-24 -210L8 -184L47 -99L10 -130L-11 -103L-29 -148L-65 -97L-71 -124Z" fill="#f8ffff"/>
    <path d="M-121 -128L-82 -101L-86 -77L-115 -93L-122 -79L-135 -96L-168 -70ZM87 -119L144 -62L97 -86L85 -71L77 -92L56 -87Z" fill="#e4f6ff"/>
    <path d="M-217 -2L-116 -31L-133 -10L-54 -26L-25 -18L14 -36L45 -13L107 -42L194 -11L54 9L-48 4Z" fill="#bfd4e4"/>`;
  const velero = `<ellipse rx="41" ry="14" fill="#1451745c"/><path d="M-50 -8L46 -8L22 8H-27Z" fill="#ad3c2d" stroke="#153f66" stroke-width="3"/>
    <path d="M-47 -5H40" stroke="#ffdda5" stroke-width="5"/><path d="M0 -8V-102" stroke="#8c4c2b" stroke-width="4"/>
    <path d="M-6 -90Q-48 -40 -43 -16L-6 -19ZM5 -84V-18L40 -16Z" fill="#fff4cc" stroke="#dfcfac" stroke-width="2"/>
    <path d="M5 -64V-50L22 -37L16 -53ZM1 -102L29 -95L1 -89Z" fill="#ef6640"/>`;
  const faro = `<ellipse rx="99" ry="34" fill="#0f305259" cy="8"/><ellipse rx="78" ry="29" fill="#8f7a64"/>
    <ellipse rx="71" ry="26" fill="#e5cfa5" cy="-9"/>
    <path d="M-51 -10L-31 -164H31L51 -10Q0 16 -51 -10" fill="#fff2cb" stroke="#903b24" stroke-width="3"/>
    <path d="M-36 -122Q0 -107 36 -122L41 -87Q0 -70 -41 -87ZM-45 -53Q0 -32 45 -53L50 -12Q0 9 -50 -12Z" fill="#d4513b"/>
    <path d="M11 -164V0L52 -10L31 -164Z" fill="#12284738"/>
    <path d="M-12 -1V-27A12 12 0 0 1 12 -27V-1" fill="#20375a"/><path d="M0 -89V-101M-17 -126V-136" stroke="#183452" stroke-width="9"/>
    <ellipse cy="-163" rx="49" ry="15" fill="#17375b"/><rect x="-29" y="-214" width="58" height="49" rx="7" fill="#ffd757" stroke="#243754" stroke-width="6"/>
    <path d="M-11 -213V-165M11 -213V-165" stroke="#764530" stroke-width="5"/>
    <path d="M-42 -211L0 -242L42 -211Q0 -196 -42 -211Z" fill="#c64532" stroke="#763020" stroke-width="4"/>
    <circle cy="-243" r="6" fill="#f6c549"/>`;


  function decorar({id, geo:{vbW:w, vbH:h}}, usar) {
    const partes = [];
    const poner = (clave, dibujo, ...lugares) => {
      for (const [x,y,tam] of lugares) partes.push(usar(clave,dibujo,x,y,tam));
    };
    const bloque = (x,y,estilo,a,b,pl,torre=false) =>
      poner([estilo,a,b,pl,torre].join("-"),edificio(estilo,a,b,pl,torre),[x,y]);
    const arboleda = (...lugares) => poner("arbol",arbol,...lugares);
    const setos = (...lugares) => poner("cipres",cipres,...lugares);
    const bosque = (...lugares) => poner("pino",pino,...lugares);
    const calle = (d, ancho=52) => partes.push(linea(d,"#f3d9ae",ancho+14),linea(d,"#65747f",ancho),
      linea(d,"#fee5ac",3,'stroke-dasharray="16 14"'));
    const prado = (x,y,rx,ry) => partes.push(`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#99b566" stroke="#fff1ce" stroke-width="8"/>`);
    // Las texturas se recortan en el canto interior de la maqueta.
    if (id===1 || id===2 || id===6) {
      let damero = "";
      for (let x=-w*2; x<w*2; x+=78) damero += `M${x} 0l${h*2} ${h}M${x} 0l${-h*2} ${h}`;
      partes.push(linea(damero,id===6?"#bedbff27":"#94573030",2));
    } else {
      const motivo = id===3 ? "M0 0l-4 -9M5 0l7 -8M-10 2l-7 -4" :
        id===4 ? "M-34 0q8 6 16 0t16 0t16 0t16 0M-6 10q8 5 16 0" : "M-14 3L-2 -3L12 3";
      let textura = "";
      for (let y=52;y<h;y+=74) for (let x=(y%3)*49;x<w;x+=146)
        textura += usar("motivo",linea(motivo,id===3?"#48723e55":"#dbffff55",3),x,y);
      partes.push(textura);
    }

    if (id===1) {
      calle("M50 716L480 510L906 304",37);
      prado(534,277,320,118);
      setos([279,290,.84],[320,275,.82],[748,293,.88],[791,313,.95]);
      bloque(489,336,"aula",152,55,2);
      bloque(566,336,"aula",55,152,2);
      bloque(527,375,"aula",72,72,3,true);
      poner("bandera",bandera,[527,235,1.3]);
      setos([335,345,.9],[386,363,.82],[425,381,.8],[632,381,.8],[674,363,.82],[725,345,.9]);
      arboleda([215,350,1.24],[253,370,.8],[839,324],[883,366,.88]);
      poner("pista",pista,[344,532]);
      prado(185,643,131,78);
      bloque(188,701,"aula",102,93,2);
      setos([94,692],[124,721,.8],[258,731,.88],[294,706]);
      arboleda([58,601],[112,586,.8],[255,605],[301,592,.7]);
    }

    if (id===2) {
      calle("M0 340L533 595L1100 280M42 681L691 374M521 938L1105 649");
      prado(779,729,136,106);
      bloque(153,277,"casa",85,106,4);
      bloque(233,377,"teja",131,70,3);
      arboleda([69,356],[126,383,.8],[280,425],[312,439,.7]);
      bloque(157,534,"casa",81,123,2);
      arboleda([94,573],[138,601,.86],[213,594,.72],[294,555,.86]);
      bloque(838,319,"casa",73,138,3);
      bloque(636,332,"teja",121,88,2);
      bloque(747,363,"casa",83,97,3);
      arboleda([502,384],[553,363,.85],[907,342,1.13],[960,321,.8],[997,268,.95],[1002,143]);
      poner("fuente",fuente,[773,742,1.13]);
      setos([659,718],[696,682,.8],[841,679,.85],[895,718]);
      arboleda([667,815,.86],[713,844],[836,835],[888,802,1.1]);
      bloque(328,963,"teja",90,85,3);
      arboleda([215,976,1.13],[402,967,.93],[458,931,.9]);
    }

    if (id===3) {
      const rio = "M-50 67C225 -14 309 182 501 207S815 238 903 389C1070 678 610 615 538 785S3 803 126 1166";
      partes.push(linea(rio,"#406e47",137),linea(rio,"#d4d18a",124),linea(rio,"#1b91af",103),linea(rio,"#46c7ce",81),
        linea(rio,"#b6f6eb",4,'stroke-dasharray="23 76"'));
      const puente = `<rect x="-49" y="-86" width="98" height="172" fill="#cd894a" stroke="#7e482c" stroke-width="5"/>
        <path d="M0 -85V85" stroke="#e5b16a" stroke-width="94" stroke-dasharray="11 4" stroke-linecap="butt"/>
        <path d="M-41 -90V90M41 -90V90" stroke="#67472f" stroke-width="9"/>
        <path d="M-42 -90V90M40 -90V90" stroke="#fcdc8f" stroke-width="3"/>`;
      poner("puente",'<g transform="rotate(-16)">'+puente+'</g>',[249,901]);
      arboleda([84,230,1.26],[143,233],[206,249,.79],[301,245],[378,237,.85]);
      bosque([308,227,.74],[375,103,.7],[433,120,.66],[461,136,.53]);
      bosque([491,489,.94],[542,472,.7],[599,499],[655,499,.92],[701,476,.73],[752,509,.94],[834,469,.87]);
      poner("fuente",fuente,[332,477,.87]);
      arboleda([216,498,.9],[455,495,.76],[1021,458,.89],[1039,521,.69]);
      arboleda([99,757,1.35],[180,735],[275,749,1.1],[360,723,.81],[396,749,.93]);
      bosque([69,870,.92],[112,840,.77],[470,727,.9]);
      bosque([209,1074,1.06],[281,1070,1.14],[316,1024,.75],[529,977,1.17],[600,940,.86],[638,971]);
      bosque([807,854,1.16],[864,784,1.3],[913,766,.91],[979,795,1.18],[1036,752,.86]);
      bloque(893,929,"casa",107,84,2);
      arboleda([755,922,1.19],[1015,908],[957,961,.79],[807,960,1.11]);
    }

    if (id===4) {
      const muelle = "M351 866H1183V1054H351Z";
      partes.push(`<path d="${muelle}" fill="#896248" stroke="#594432" stroke-width="10"/>
        <path d="M356 960H1181" stroke="#cea467" stroke-width="178" stroke-dasharray="28 6" stroke-linecap="butt"/>`);
      poner("velero",velero,[251,448,.97],[256,731,1.18],[541,259],[546,622,1.12],[916,343,1.19],[887,637,.91],[270,1059,1.27]);
      bloque(568,1047,"teja",137,124,1);
      const grua = `<path d="M-47 0L-17 -104H17L47 0M-26 -34H26M-27 -12L27 -82M27 -12L-27 -82" fill="none" stroke="#6b4d35" stroke-width="17"/>
        <path d="M-47 0L-17 -104H17L47 0M-26 -34H26M-27 -12L27 -82M27 -12L-27 -82" fill="none" stroke="#ffc339" stroke-width="10"/>
        <path d="M-124 -120L0 -179L76 -119M-106 -113V-40" fill="none" stroke="#153047" stroke-width="5"/>
        <path d="M-123 -117H74M0 -187V-117" stroke="#673b26" stroke-width="20"/>
        <path d="M-123 -117H74M0 -187V-117" stroke="#ffb01c" stroke-width="13"/>
        <rect x="-22" y="-140" width="49" height="47" rx="4" fill="#283e54" stroke="#ffd447" stroke-width="8"/>
        <rect x="-154" y="-48" width="97" height="40" rx="3" fill="#db643b" stroke="#763d30" stroke-width="4"/>
        <path d="M-148 -28H-64" stroke="#fc9758" stroke-width="26" stroke-dasharray="4 7" stroke-linecap="butt"/>`;
      poner("grua",grua,[872,1018]);
      poner("faro",faro,[1075,1000]);
    }

    if (id===5) {
      poner("montana",cumbre,[204,253,.9],[583,255,.97],[409,264,1.1],[1006,479,1.2],[82,833,1.13],[257,886,.93]);
      bosque([67,261,.82],[109,256,.94],[183,251,.6],[659,252,.74],[721,265,.9]);
      poner("repetidor",`<ellipse rx="47" ry="15" fill="#1534563d"/>
        <path d="M-36 0L0 -156L36 0M-26 -45L15 -94H-15L26 -45ZM-34 0L26 -45M34 0L-26 -45" fill="none" stroke="#354d69" stroke-width="8"/>
        <path d="M-36 0L0 -156L36 0" fill="none" stroke="#fff" stroke-dasharray="24 26" stroke-width="6"/>
        <circle cy="-156" r="10" fill="#ea5629" stroke="#fff4b1" stroke-width="4"/>`,[991,239]);
      bosque([244,502,1.02],[310,481,.83],[375,492],[569,488,.76],[627,495],[689,482,.76],[765,497]);
      bosque([326,738,.87],[401,741],[476,727,.79],[603,743],[668,722,.78],[986,595,.82],[1016,644]);
      bosque([96,1039,1.34],[148,991],[201,1031,1.11],[274,993,.84],[87,1189],[157,1193,.74],[221,1202,.96]);
      bloque(830,977,"teja",104,86,1);
      bosque([510,974],[574,989,1.19],[652,947,.9],[710,991],[934,960],[997,943,1.17],[1017,876,.87]);
      const cable = 'M-60 1319L990 994';
      partes.push(linea(cable,"#303a53",4));
      const cabina = `<path d="M0 0V22" stroke="#3a4462" stroke-width="7"/>
        <rect x="-36" y="21" width="72" height="54" rx="16" stroke="#6c2922" stroke-width="3" fill="#e24f2e"/>
        <rect x="-32" y="30" width="64" height="27" rx="8" fill="#1c415a"/>
        <path d="M-11 30V57M11 30V57" stroke="#efb25c" stroke-width="4"/>`;
      poner("cabina",cabina,[499,1146],[684,1089]);
    }

    if (id===6) {
      const callejon = "M-10 520L725 167L1194 420M200 1193L1083 759M-10 714L765 1082L1310 789";
      partes.push(linea(callejon,"#6085a4",73),linea(callejon,"#0b1c39",68),
        linea(callejon,"#ffeab3",4,'stroke-dasharray="17 21"'));
      bloque(772,373,"cristal",96,155,3);
      bloque(565,392,"cristal",148,82,3);
      bloque(363,481,"cristal",95,114,5);
      bloque(435,632,"cristal",130,128,8);
      const antena = `<path d="M-9 0L0 -108L9 0Z" fill="#bfcadd" stroke="#617c91" stroke-width="3"/>
        <circle cy="-106" r="13" fill="#ffb835" stroke="#fff5c3" stroke-width="4"/>
        <path d="M-24 -127Q-43 -106 -24 -85M24 -127Q43 -106 24 -85M-41 -141Q-70 -106 -41 -71M41 -141Q70 -106 41 -71" fill="none" stroke="#87ecff" stroke-width="7"/>`;
      poner("antena",antena,[435,310,.96],[962,490,.83]);
      bloque(942,667,"cristal",111,100,4);
      const heli = `<ellipse rx="146" ry="76" fill="#0b1e33" stroke="#6382a8" stroke-width="12"/>
        <ellipse rx="121" ry="62" fill="#374c6d" stroke="#fed175" stroke-width="7"/>
        <path d="M-43 -32V32M43 -32V32M-43 0H43" stroke="#ffe985" stroke-width="17" stroke-linecap="square"/>
        <ellipse rx="146" ry="76" stroke="#cefdff" stroke-width="9" stroke-dasharray="1 35" fill="none"/>`;
      poner("heli",heli,[334,992,1.1],[254,662,.5]);
      bloque(780,1080,"cristal",155,114,2);
      bloque(960,1009,"cristal",101,90,4);
      setos([620,1065,.85],[675,1091,.89],[885,1072],[963,1083,.9],[1028,1060]);
      setos([816,653,.82],[851,691],[994,708,.92],[1042,655,.9]);
    }
    return partes.join("");
  }

  const api = {
    niveles,
    maqueta: (id, nombreBloque) => dibujar(niveles[id - 1], nombreBloque, false),
    miniatura: id => dibujar(niveles[id - 1], null, true)
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.HistoriaTableros = api;
})();
