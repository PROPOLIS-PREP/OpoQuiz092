// Solo historia difícil de Guardia Civil. Su catálogo base trae preguntas de nivel 3.
// Cada reto de nivel 4 exige resolver dos conceptos del mismo tema en una sola elección.
// Cada fila identifica los dos originales y un distractor revisado de cada uno (índices desde 0).
// Los textos y las soluciones se leen del catálogo validado para conservar una sola fuente.
(function () {
  "use strict";
  const PARES = [
    // legislativo
    ["GC-CLAUDE-T01-0002", "GC-CLAUDE-T01-0016", 1, 0],
    ["GC-CLAUDE-T01-0059", "GC-CLAUDE-T01-0140", 1, 1],
    ["GC-CLAUDE-T01-0168", "GC-CLAUDE-T01-0188", 3, 1],
    ["GC-CLAUDE-T01-0343", "GC-CLAUDE-T01-0358", 1, 0],
    ["GC-CLAUDE-T04-0001", "GC-CLAUDE-T04-0003", 0, 2],
    ["GC-CLAUDE-T04-0059", "GC-CLAUDE-T04-0075", 2, 0],
    ["GC-CLAUDE-T04-0090", "GC-CLAUDE-T04-0158", 3, 3],
    ["GC-CLAUDE-T06-0001", "GC-CLAUDE-T06-0008", 0, 0],
    ["GC-CLAUDE-T06-0057", "GC-CLAUDE-T06-0072", 2, 0],
    ["GC-CLAUDE-T06-0093", "GC-CLAUDE-T06-0123", 1, 1],
    ["GC-CLAUDE-T06-0139", "GC-CLAUDE-T06-0172", 1, 0],
    ["GC-CLAUDE-T07-0001", "GC-CLAUDE-T07-0004", 0, 1],
    ["GC-CLAUDE-T07-0012", "GC-CLAUDE-T07-0016", 3, 2],
    ["GC-CLAUDE-T07-0115", "GC-CLAUDE-T07-0117", 3, 3],
    ["GC-CLAUDE-T10-0014", "GC-CLAUDE-T10-0046", 0, 0],
    ["GC-CLAUDE-T10-0050", "GC-CLAUDE-T10-0052", 3, 2],
    ["GC-CLAUDE-T10-0095", "GC-CLAUDE-T10-0105", 0, 0],
    ["GC-CLAUDE-T11-0037", "GC-CLAUDE-T11-0038", 0, 1],
    // policial
    ["GC-CLAUDE-T14-0005", "GC-CLAUDE-T14-0020", 0, 2],
    ["GC-CLAUDE-T14-0034", "GC-CLAUDE-T14-0043", 1, 0],
    ["GC-CLAUDE-T14-0050", "GC-CLAUDE-T14-0066", 2, 0],
    ["GC-CLAUDE-T14-0078", "GC-CLAUDE-T14-0079", 0, 1],
    ["GC-CLAUDE-T14-0114", "GC-CLAUDE-T14-0118", 2, 2],
    ["GC-CLAUDE-T14-0145", "GC-CLAUDE-T14-0149", 0, 1],
    ["GC-CLAUDE-T14-0183", "GC-CLAUDE-T14-0184", 1, 3],
    ["GC-CLAUDE-T15-0049", "GC-CLAUDE-T15-0072", 0, 0],
    ["GC-CLAUDE-T15-0102", "GC-CLAUDE-T15-0103", 0, 1],
    ["GC-CLAUDE-T15-0110", "GC-CLAUDE-T15-0130", 0, 2],
    ["GC-CLAUDE-T15-0119", "GC-CLAUDE-T15-0120", 0, 0],
    ["GC-EXTRA-T15-0004", "GC-EXTRA-T15-0005", 3, 3],
    ["GC-EXTRA-T15-0006", "GC-EXTRA-T15-0008", 2, 0],
    ["GC-EXTRA-T15-0010", "GC-EXTRA-T15-0011", 1, 2],
    ["GC-EXTRA-T15-0014", "GC-EXTRA-T15-0019", 2, 3],
    ["GC-EXTRA-T15-0022", "GC-EXTRA-T15-0023", 2, 1],
    ["GC-EXTRA-T15-0028", "GC-EXTRA-T15-0029", 2, 1],
    ["GC-EXTRA-T15-0045", "GC-EXTRA-T15-0046", 0, 2],
    // trafico
    ["GC-CLAUDE-T18-0002", "GC-CLAUDE-T18-0006", 0, 0],
    ["GC-CLAUDE-T18-0009", "GC-CLAUDE-T18-0017", 2, 0],
    ["GC-CLAUDE-T18-0013", "GC-CLAUDE-T18-0023", 0, 0],
    ["GC-CLAUDE-T18-0030", "GC-CLAUDE-T18-0036", 1, 0],
    ["GC-CLAUDE-T18-0038", "GC-CLAUDE-T18-0044", 1, 2],
    ["GC-CLAUDE-T18-0040", "GC-CLAUDE-T18-0048", 1, 1],
    ["GC-CLAUDE-T18-0042", "GC-CLAUDE-T18-0050", 0, 0],
    ["GC-CLAUDE-T18-0054", "GC-CLAUDE-T18-0065", 2, 1],
    ["GC-CLAUDE-T18-0114", "GC-CLAUDE-T18-0194", 3, 1],
    ["GC-CLAUDE-T18-0120", "GC-CLAUDE-T18-0127", 2, 0],
    ["GC-CLAUDE-T18-0133", "GC-CLAUDE-T18-0136", 1, 0],
    ["GC-CLAUDE-T18-0138", "GC-CLAUDE-T18-0141", 0, 2],
    ["GC-CLAUDE-T18-0143", "GC-CLAUDE-T18-0147", 0, 3],
    ["GC-CLAUDE-T18-0155", "GC-CLAUDE-T18-0187", 1, 2],
    ["GC-R26-T18-0034", "GC-R26-T18-0041", 1, 3],
    ["GC-R26-T18-0046", "GC-R26-T18-0054", 0, 0],
    ["GC-R26-T18-0064", "GC-R26-T18-0067", 0, 2],
    ["GC-R26-T18-0085", "GC-R26-T18-0087", 1, 2],
    // penal
    ["GC-CLAUDE-T08-0048", "GC-CLAUDE-T08-0057", 0, 1],
    ["GC-CLAUDE-T08-0060", "GC-CLAUDE-T08-0066", 1, 0],
    ["GC-CLAUDE-T08-0116", "GC-CLAUDE-T08-0120", 3, 2],
    ["GC-CLAUDE-T08-0097", "GC-CLAUDE-T08-0123", 0, 3],
    ["GC-CLAUDE-T09-0031", "GC-CLAUDE-T09-0040", 0, 0],
    ["GC-EXTRA-T09-0012", "GC-EXTRA-T09-0017", 0, 0],
    ["GC-CLAUDE-T20-0006", "GC-CLAUDE-T20-0049", 3, 1],
    ["GC-CLAUDE-T20-0019", "GC-CLAUDE-T20-0389", 2, 3],
    ["GC-CLAUDE-T20-0046", "GC-CLAUDE-T20-0345", 0, 2],
    ["GC-CLAUDE-T20-0068", "GC-CLAUDE-T20-0070", 1, 0],
    ["GC-CLAUDE-T20-0071", "GC-CLAUDE-T20-0234", 0, 1],
    ["GC-CLAUDE-T20-0073", "GC-CLAUDE-T20-0093", 3, 1],
    ["GC-CLAUDE-T20-0120", "GC-CLAUDE-T20-0125", 1, 0],
    ["GC-CLAUDE-T20-0124", "GC-CLAUDE-T20-0130", 3, 1],
    ["GC-CLAUDE-T20-0158", "GC-CLAUDE-T20-0302", 2, 0],
    ["GC-CLAUDE-T20-0206", "GC-CLAUDE-T20-0217", 1, 2],
    ["GC-CLAUDE-T20-0235", "GC-CLAUDE-T20-0396", 0, 3],
    ["GC-CLAUDE-T20-0376", "GC-CLAUDE-T20-0421", 1, 1],
    // social
    ["GC-CLAUDE-T24-0001", "GC-CLAUDE-T24-0009", 1, 1],
    ["GC-CLAUDE-T24-0017", "GC-CLAUDE-T24-0106", 0, 0],
    ["GC-CLAUDE-T24-0042", "GC-CLAUDE-T24-0065", 0, 0],
    ["GC-CLAUDE-T24-0073", "GC-CLAUDE-T24-0081", 0, 2],
    ["GC-CLAUDE-T24-0099", "GC-CLAUDE-T24-0116", 1, 1],
    ["GC-CLAUDE-T24-0292", "GC-CLAUDE-T24-0205", 1, 0],
    ["GC-CLAUDE-T24-0214", "GC-CLAUDE-T24-0225", 0, 0],
    ["GC-CLAUDE-T24-0241", "GC-CLAUDE-T24-0249", 1, 0],
    ["GC-CLAUDE-T24-0285", "GC-CLAUDE-T24-0299", 0, 0],
    ["GC-CLAUDE-T25-0026", "GC-CLAUDE-T25-0027", 1, 0],
    ["GC-CLAUDE-T25-0078", "GC-CLAUDE-T25-0080", 0, 0],
    ["GC-CLAUDE-T25-0083", "GC-CLAUDE-T25-0084", 1, 3],
    ["GC-CLAUDE-T25-0092", "GC-CLAUDE-T25-0093", 1, 0],
    ["GC-CLAUDE-T25-0103", "GC-CLAUDE-T25-0107", 1, 2],
    ["GC-CLAUDE-T25-0118", "GC-CLAUDE-T25-0120", 0, 2],
    ["GC-CLAUDE-T25-0137", "GC-CLAUDE-T25-0141", 0, 1],
    ["GC-CLAUDE-T25-0150", "GC-CLAUDE-T25-0151", 0, 1],
    ["GC-CLAUDE-T25-0163", "GC-CLAUDE-T25-0166", 0, 1],
    // ordenanzas
    ["GC-CLAUDE-T03-0063", "GC-CLAUDE-T03-0144", 3, 0],
    ["GC-CLAUDE-T03-0099", "GC-CLAUDE-T03-0100", 0, 0],
    ["GC-CLAUDE-T13-0016", "GC-CLAUDE-T13-0024", 2, 3],
    ["GC-CLAUDE-T13-0025", "GC-CLAUDE-T13-0026", 2, 1],
    ["GC-CLAUDE-T13-0030", "GC-CLAUDE-T13-0033", 1, 0],
    ["GC-CLAUDE-T13-0054", "GC-CLAUDE-T13-0060", 0, 0],
    ["GC-CLAUDE-T13-0067", "GC-CLAUDE-T13-0068", 0, 0],
    ["GC-T13-Q0002", "GC-T13-Q0009", 2, 1],
    ["GC-T13-Q0008", "GC-T13-R0013", 2, 1],
    ["GC-T16-G0003", "GC-T16-G0005", 1, 0],
    ["GC-CLAUDE-T16-0009", "GC-CLAUDE-T16-0015", 2, 0],
    ["GC-CLAUDE-T16-0025", "GC-CLAUDE-T16-0040", 2, 3],
    ["GC-CLAUDE-T16-0042", "GC-CLAUDE-T16-0045", 3, 1],
    ["GC-CLAUDE-T16-0046", "GC-T16-U0004", 1, 0],
    ["GC-CLAUDE-T16-0053", "GC-CLAUDE-T16-0070", 3, 0],
    ["GC-CLAUDE-T16-0078", "GC-CLAUDE-T16-0091", 2, 3],
    ["GC-CLAUDE-T16-0089", "GC-CLAUDE-T16-0095", 2, 1],
    ["GC-CLAUDE-T16-0099", "GC-CLAUDE-T16-0103", 2, 0],
  ];

  const par = (a, b) => "① " + a + "\n② " + b;
  const enunciado = p => p.q.replace(/^Choose the correct option: /, "");
  const dato = p => p.o[p.a] + " · " + p.d;

  // Alternamos el orden usando el del original, sin intervenir en el azar de la partida.
  function opciones(p, falsa) {
    const correcta = p.o[p.a], otra = p.o[falsa];
    if (!otra || otra === correcta) return null;
    return p.a % 2 ? [otra, correcta] : [correcta, otra];
  }

  function crear(preguntas) {
    const originales = new Map(preguntas.map(p => [p.id, p]));
    const retos = [];
    for (const [id1, id2, falsa1, falsa2] of PARES) {
      const x = originales.get(id1), y = originales.get(id2);
      // Si cambia o se retira un original, nunca se sustituye por una pregunta suelta.
      if (!x || !y || x.b !== y.b || x.n < 3 || y.n < 3 || !x.d || !y.d) continue;
      const una = opciones(x, falsa1), dos = opciones(y, falsa2);
      if (!una || !dos) continue;
      const o = una.flatMap(a => dos.map(b => par(a, b)));
      retos.push({
        id: "GC-H-" + id1.slice(3) + "_" + id2.slice(3),
        b: x.b, n: 4, q: par(enunciado(x), enunciado(y)), o,
        a: o.indexOf(par(x.o[x.a], y.o[y.a])), d: par(dato(x), dato(y)),
      });
    }
    return retos;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { crear };
  else window.HistoriaGC = { crear };
})();
