/* ------------------------------------------------------------------
   Casa María Juanín · propuesta E «La casa en maqueta» · mundo.js (agente Mundo 3D)
   window.Juanin.mundo.montar(el, { movimiento, densidad, webgl, ligera }) → { destruir(), listo, vista(), estado() }

   El Alto Aller como maqueta de escayola: el valle de Moreda al puerto de San Isidro (MDT25 del IGN a 60 m) con las
   curvas de nivel talladas y el río y las carreteras en incisión; Collanzo a 5 m (MDT05) con sus edificios del Catastro
   en blanco y SOLO la casa en su color (crema, ladrillo, galería azul). Al llegar a los apartamentos la casa se abre por
   plantas (2.1 La Panera, 2.2 El Capitán, 2.3 El Salao) y se ilumina la de cada uno; no se inventa la distribución.
   El sol y la luna son los de ahora (Juanin.ahora(), con ?fecha= y ?hora=); de noche de verdad, las ventanas.

   Este fichero (sin Three.js): datos, sol y luna, raíl de la cámara, rótulos HTML proyectados, gesto, y el PLAN B: el
   mismo valle visto desde arriba (relieve sombreado con el sol de ahora en un <canvas> + el plano con las curvas) que se
   mueve con las mismas paradas, Collanzo con sus edificios en SVG y la casa en sección como alzado (2.x).
   El 3D está en js/mundo/escena.js (Three.js 0.160.0, vendor/), pedido con import() solo si el aparato pasa la prueba.
   El HTML que trae `el` es el respaldo de la Web: se guarda y se repone al destruir.
   Parámetros: ?fps · ?ligera · ?sin-webgl / ?sin-3d · ?mundo=3d (fuerza el 3D en un navegador automatizado; pruebas).
   Datos: data/mundo-escena.json, data/mundo-sitios.json, data/mundo-casa.json, img/mundo/*.bin (scripts/mundo-*.py).
   Ver MUNDO.md.
   ------------------------------------------------------------------ */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var J = (W.Juanin = W.Juanin || {});
  if (J.mundo && J.mundo.montar) return;

  var DOC = typeof document !== 'undefined' ? document : null;
  var SCRIPT = (DOC && DOC.currentScript && DOC.currentScript.src) || '';
  var RAIZ = SCRIPT ? new URL('../', SCRIPT).href : (W.location ? new URL('./', W.location.href).href : './');
  var VER = SCRIPT.indexOf('?') > 0 ? SCRIPT.slice(SCRIPT.indexOf('?')) : '';
  var RAD = Math.PI / 180;
  var NS = 'http://www.w3.org/2000/svg';
  var APS = ['panera', 'capitan', 'salao'];
  var NOMBRES = { panera: 'La Panera', capitan: 'El Capitán', salao: 'El Salao' };

  /* ================= utilidades ================= */
  var lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var suave = function (a, b, x) { var t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var suavisimo = function (t) { t = lim(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
  var hexRGB = function (h) { h = String(h).trim(); if (h[0] === '#' && h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; }); };
  var rgbHex = function (c) { return '#' + c.map(function (v) { return ('0' + Math.round(lim(v, 0, 1) * 255).toString(16)).slice(-2); }).join(''); };
  var mezcla = function (a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); };
  var angDif = function (a, b) { return ((b - a + 540) % 360) - 180; };
  var miles = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var coma = function (n) { return String(n).replace('.', ','); };

  /* ================= el sol y la luna (fórmulas de SunCalc, V. Agafonkin, BSD-2) ================= */
  var eps = RAD * 23.4397;
  var dias = function (d) { return d.valueOf() / 864e5 - 0.5 + 2440588 - 2451545; };
  var ar = function (l, b) { return Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l)); };
  var dc = function (l, b) { return Math.asin(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l)); };
  var sideral = function (d, lw) { return RAD * (280.16 + 360.9856235 * d) - lw; };
  var acimutH = function (H, phi, dec) { return Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)); };
  var alturaH = function (H, phi, dec) { return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)); };
  function solCoord(d) {
    var M = RAD * (357.5291 + 0.98560028 * d);
    var L = M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
    return { dec: dc(L, 0), ra: ar(L, 0) };
  }
  /** Sol: { az (grados desde el norte, sentido horario), alt (grados) } */
  function sol(fecha, lat, lon) {
    var lw = RAD * -lon, phi = RAD * lat, d = dias(fecha), c = solCoord(d), H = sideral(d, lw) - c.ra;
    var alt = alturaH(H, phi, c.dec) / RAD;
    if (alt > -1) alt += 1.02 / Math.tan(RAD * (alt + 10.3 / (alt + 5.11))) / 60;   // refracción (Bennett)
    return { az: (acimutH(H, phi, c.dec) / RAD + 180 + 360) % 360, alt: alt };
  }
  /** Luna: { az, alt, fraccion (0–1 iluminada), fase (0 nueva … 0,5 llena … 1) } */
  function luna(fecha, lat, lon) {
    var lw = RAD * -lon, phi = RAD * lat, d = dias(fecha);
    var L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d);
    var l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F), dist = 385001 - 20905 * Math.cos(M);
    var c = { ra: ar(l, b), dec: dc(l, b) }, H = sideral(d, lw) - c.ra, s = solCoord(d), sd = 149598000;
    var fi = Math.acos(Math.sin(s.dec) * Math.sin(c.dec) + Math.cos(s.dec) * Math.cos(c.dec) * Math.cos(s.ra - c.ra));
    var inc = Math.atan2(sd * Math.sin(fi), dist - sd * Math.cos(fi));
    var ang = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - c.ra), Math.sin(s.dec) * Math.cos(c.dec) - Math.cos(s.dec) * Math.sin(c.dec) * Math.cos(s.ra - c.ra));
    return { az: (acimutH(H, phi, c.dec) / RAD + 180 + 360) % 360, alt: alturaH(H, phi, c.dec) / RAD,
      fraccion: (1 + Math.cos(inc)) / 2, fase: 0.5 + 0.5 * inc * (ang < 0 ? -1 : 1) / Math.PI };
  }

  /* ================= la luz según la altura del sol (la comparten 3D y plan B) =================
     a/b: el fondo del hueco (arriba / abajo); sol: color e intensidad i de la luz directa; hc/hs/hi: luz de cielo, de
     suelo y su intensidad (escena.js la multiplica por K_CIELO: sin eso, de noche no se veía; trampa de Apartantiguo);
     noche: 0–1 (ventanas). Intensidades para Three.js r160 sin tone mapping. */
  var TABLA = [
    { alt: -18, a: '#0c1422', b: '#1b2840', sol: '#9fb2dc', i: 0, hc: '#4a5a86', hs: '#10131a', hi: 0.95, noche: 1 },
    { alt: -8, a: '#16223a', b: '#33405e', sol: '#9fb2dc', i: 0, hc: '#58668f', hs: '#16171c', hi: 1.0, noche: 0.88 },
    { alt: -2, a: '#3a4870', b: '#b08d84', sol: '#ff9a66', i: 0.35, hc: '#8590b4', hs: '#2a2420', hi: 1.0, noche: 0.4 },
    { alt: 3, a: '#cfd5da', b: '#e9cdb0', sol: '#ffb27a', i: 1.3, hc: '#b6c2d6', hs: '#5a4c3c', hi: 1.05, noche: 0.04 },
    { alt: 10, a: '#e2e6e6', b: '#efe7da', sol: '#ffe0bd', i: 1.7, hc: '#c8d2df', hs: '#6b6250', hi: 1.12, noche: 0 },
    { alt: 25, a: '#e9ecea', b: '#f0efe9', sol: '#fff3e2', i: 1.9, hc: '#d3dce6', hs: '#7a725f', hi: 1.16, noche: 0 },
    { alt: 60, a: '#eceeeb', b: '#f2f2ed', sol: '#fffaf1', i: 2.0, hc: '#d8e0e8', hs: '#7e7763', hi: 1.18, noche: 0 },
  ].map(function (k) { return { alt: k.alt, a: hexRGB(k.a), b: hexRGB(k.b), sol: hexRGB(k.sol), i: k.i, hc: hexRGB(k.hc), hs: hexRGB(k.hs), hi: k.hi, noche: k.noche }; });
  function luz(alt) {
    var i = 0;
    while (i < TABLA.length - 2 && alt > TABLA[i + 1].alt) i++;
    var a = TABLA[i], b = TABLA[i + 1], f = lim((alt - a.alt) / (b.alt - a.alt), 0, 1);
    return { a: mezcla(a.a, b.a, f), b: mezcla(a.b, b.b, f), sol: mezcla(a.sol, b.sol, f), i: lerp(a.i, b.i, f),
      hc: mezcla(a.hc, b.hc, f), hs: mezcla(a.hs, b.hs, f), hi: lerp(a.hi, b.hi, f), noche: lerp(a.noche, b.noche, f) };
  }
  /** Todo lo del cielo de un instante: sol, luna, luz y de dónde viene la luz directa (el sol o, de noche, la luna). */
  function cielo(fecha, lat, lon) {
    var so = sol(fecha, lat, lon), lu = luna(fecha, lat, lon), L = luz(so.alt);
    var deLuna = so.alt < -4 && lu.alt > 3;
    var dirAz = deLuna ? lu.az : so.az, dirAlt = deLuna ? lu.alt : so.alt;
    var directa = deLuna ? 0.1 + 0.35 * lu.fraccion : (so.alt > -1 ? L.i : 0);
    return { sol: so, luna: lu, luz: L, deLuna: deLuna, az: dirAz, alt: dirAlt, directa: directa, tapado: false,
      color: deLuna ? hexRGB('#a9b8de') : L.sol, sombras: directa > 0.08 && dirAlt > 2.5 };
  }
  /* ================= BOCETOS DE PORTADA (?portada=sala|camara|luna · ?encuadre=puerto) =================
     Tres bocetos en vivo de la portada (s = 0 y la bajada) para que Álvaro elija uno (2026-12-02). Sin el parámetro todo
     queda como estaba. Los tres comparten la cámara baja de crearRail().baja() (solo en 3D); aquí, la luz de cada uno:
     - «sala»: la maqueta en su sala. Escayola siempre, con un foco de exposición rasante y FIJO (no es el sol); la hora
       real solo cambia el fondo de la sala (claro de día, oscuro de noche), en el que se funde lo lejano, y las ventanas.
     - «camara»: el cielo real tal cual (como hoy); solo cambian la cámara y el titular.
     - «luna»: la noche real con más contraste: luna rasante y fuerte (por su rumbo real si no la tapa el monte; si no,
       por el del foco), cielo más oscuro y un charco de luz cálida sobre Collanzo. De día, como hoy.
     vestir() cambia el cielo de un instante; `tapada(alt, az)` dice si el monte tapa esa luz en la casa. */
  var PORTADAS = ['sala', 'camara', 'luna'];
  var FOCO = { az: 345, alt: 26 };          // de valle abajo: luz de lado para la cámara baja, da en la fachada y no la tapa el monte
  function portadaDe(v) { return PORTADAS.indexOf(v) >= 0 ? v : ''; }
  function vestir(c, portada, tapada) {
    var L = c.luz;
    if (portada === 'sala') {
      var n = lim(L.noche, 0, 1), a = mezcla(hexRGB('#ECE9E2'), hexRGB('#111318'), n), b = mezcla(hexRGB('#DAD6CC'), hexRGB('#23252B'), n);
      c.luz = { a: a, b: b, sol: hexRGB('#FFF1DC'), i: 3, hc: hexRGB('#E1E4EA'), hs: hexRGB('#8A8275'), hi: 0.5, noche: L.noche };
      c.az = FOCO.az; c.alt = FOCO.alt; c.directa = 3; c.color = c.luz.sol; c.sombras = true; c.deLuna = false;
      c.tapado = false; c.fija = true;      // el foco no es el sol: el monte no lo tapa
      c.propia = 0.12;                      // la casa ya recibe el foco: su luz propia, la justa (no se quema de noche)
      c.niebla = a;                         // lo lejano se funde con el fondo de la sala (ahí se nota la hora)
      c.velo = 0;                           // el plano (plan B) tampoco se oscurece de noche
    } else if (portada === 'luna') {
      var w = suave(-4, -10, c.sol.alt);    // 0 con el sol a −4°, 1 a −10°
      if (w > 0) {
        var az = FOCO.az, alt = 20;
        if (c.luna.alt > 4) { var al = lim(c.luna.alt, 14, 28); if (!tapada || !tapada(al, c.luna.az)) { az = c.luna.az; alt = al; } }
        c.az = az; c.alt = alt; c.deLuna = true;
        c.directa = lerp(c.directa, 1.7, w); c.color = hexRGB('#BFD0F5'); c.sombras = c.directa > 0.08;
        c.luz = { a: L.a, b: L.b, sol: L.sol, i: L.i, hc: mezcla(L.hc, hexRGB('#3A4A78'), w), hs: mezcla(L.hs, hexRGB('#0B0D14'), w), hi: lerp(L.hi, 0.55, w), noche: L.noche };
        c.tapado = false; c.fija = true;
        c.charco = w;                       // el charco de luz cálida sobre Collanzo (escena.js)
      }
    }
    return c;
  }
  /* fin de BOCETOS DE PORTADA (el resto va marcado con «BOCETOS») */

  var RUMBOS = ['norte', 'nordeste', 'este', 'sudeste', 'sur', 'suroeste', 'oeste', 'noroeste'];
  /** «sol a 23° por el sur» / «el sol ya no llega: lo tapa el monte» / «noche · luna creciente» */
  function fraseCielo(c) {
    if (c.sol.alt > 0.5) return c.tapado ? 'el sol, tapado por el monte' : 'sol a ' + Math.round(c.sol.alt) + '° por el ' + RUMBOS[Math.round(c.sol.az / 45) % 8];
    if (c.sol.alt > -6) return 'el sol en el horizonte';
    if (c.luna.alt > 0) return 'noche · luna ' + (c.luna.fraccion > 0.95 ? 'llena' : c.luna.fraccion < 0.05 ? 'nueva' : (c.luna.fase < 0.5 ? 'creciente' : 'menguante'));
    return 'noche cerrada';
  }
  /** ¿Tapa el monte la luz directa en (x, z)? Marcha por el relieve hacia el sol (o la luna) hasta 9 km. */
  function tapadoEn(dec, x, z, y, alt, az) {
    if (alt <= 0) return true;
    var sx = Math.sin(az * RAD), sz = -Math.cos(az * RAD), t = Math.tan(alt * RAD);
    for (var r = 30; r < 9000; r *= 1.06) {
      var px = x + sx * r, pz = z + sz * r;
      if (px < dec.T.x0 || px > dec.T.x1 || pz < dec.T.z0 || pz > dec.T.z1) return false;
      if (dec.alturaEn(px, pz) > y + r * t) return true;
    }
    return false;
  }

  /* ================= los datos ================= */
  /** img/mundo/*.bin: decímetros en Int16, cada fila en diferencias con el de su izquierda (scripts/mundo-datos.py). */
  function rejilla(buf, g, cota) {
    var u = new Int16Array(buf), h = new Float32Array(u.length);
    for (var j = 0; j < g.nz; j++) { var acc = 0; for (var i = 0; i < g.nx; i++) { var o = j * g.nx + i; acc += u[o]; h[o] = acc / 10 - cota; } }
    return { h: h, nx: g.nx, nz: g.nz, paso: g.paso, x0: g.x0, z0: g.z0, x1: g.x1, z1: g.z1 };
  }
  function muestra(G, x, z) {
    var gx = lim((x - G.x0) / G.paso, 0, G.nx - 1.0001), gz = lim((z - G.z0) / G.paso, 0, G.nz - 1.0001);
    var ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz, o = iz * G.nx + ix, h = G.h;
    return lerp(lerp(h[o], h[o + 1], fx), lerp(h[o + G.nx], h[o + G.nx + 1], fx), fz);
  }
  /** Decodifica la escena: edificios [{anillos, y0, y1, pisos, r, c, caja}], tablero T, detalle D y alturaEn(x, z). */
  function decodificar(esc, binT, binD) {
    var E = esc.edificios, p = E.p, xz = E.xz, k = 0, n = -1, eds = [];
    for (var i = 0; i < p.length; i++) {
      var c = Math.abs(p[i]), r = new Float32Array(c * 2), x = xz[k++], z = xz[k++];
      r[0] = x / 10; r[1] = z / 10;
      for (var j = 1; j < c; j++) { x += xz[k++]; z += xz[k++]; r[j * 2] = x / 10; r[j * 2 + 1] = z / 10; }
      if (p[i] > 0) { n++; eds.push({ i: n, anillos: [r], y0: E.y0[n] / 10, y1: E.y1[n] / 10, pisos: E.f[n], r: E.r[n] / 99 }); }
      else eds[n].anillos.push(r);
    }
    eds.forEach(function (e) {
      var a = e.anillos[0], sx = 0, sz = 0, m = a.length / 2, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (var q = 0; q < m; q++) { var X = a[q * 2], Z = a[q * 2 + 1]; sx += X; sz += Z; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z; }
      e.c = [sx / m, sz / m]; e.caja = [x0, x1, z0, z1];
    });
    var cota = esc.origen.cota;
    var T = rejilla(binT, esc.tablero, cota), D = rejilla(binD, esc.detalle, cota);
    function alturaEn(x, z) {
      if (x > D.x0 && x < D.x1 && z > D.z0 && z < D.z1) return muestra(D, x, z);
      return muestra(T, x, z);
    }
    var hu = esc.casa.huella, cx = 0, cz = 0;
    hu.forEach(function (q) { cx += q[0]; cz += q[1]; });
    var casa = { huella: hu, c: [cx / hu.length, cz / hu.length], base: esc.casa.base, niveles: esc.casa.niveles };
    var y = casa.base, cortes = [y];
    casa.niveles.forEach(function (h) { y += h; cortes.push(y); });
    casa.cortes = cortes; casa.alero = y;
    return { edificios: eds, T: T, D: D, alturaEn: alturaEn, casa: casa, esc: esc };
  }
  function aLocalCon(o) { return function (lat, lon) { return [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz]; }; }

  /* ================= la casa por plantas: cuánto se abre y qué planta se ilumina ================= */
  var HUECO = 2.6;      // metros que se separa cada planta al abrirse
  function abreCasa(s) { return suave(1.55, 2.04, s) * (1 - suave(2.58, 2.92, s)); }
  function luzPlanta(s, k) { return 1 - suave(0.032, 0.07, Math.abs(s - (2.1 + k / 10))); }
  /** Altura (sobre el origen) del centro de la planta k con la casa abierta a `abre`. */
  function yPlanta(casa, k, abre) { return casa.cortes[k] + k * HUECO * abre + casa.niveles[k] * 0.5; }

  /* ================= el raíl: una pose por parada =================
     pose = { t: [x, y, z] (lo que se mira), d (distancia), az (rumbo DESDE el que se mira), el (altura en grados) }.
     0 portada (alta sobre el Alto Aller, valle arriba hacia el puerto) · 1 la casa en su calle · 2 se abre ·
     2.1–2.3 cada planta (El Salao: asoma al valle, hacia Cuérigo) · 3 hoja · 4 Alrededor (todo el valle, norte
     arriba) · 5 la casa desde arriba · 6 quieta, Collanzo y la carretera. Entre paradas, curva suave; al acercarse
     mucho, lo mirado se acerca al ritmo de la distancia (la casa no se sale del encuadre). */
  var TAN = Math.tan(15 * RAD);
  function crearRail(dec, sit) {
    var esc0 = dec.esc, loc = aLocalCon(esc0.origen), cs = dec.casa, C0 = cs.c, V = esc0.vista0;
    var porId = {}; sit.sitios.forEach(function (s) { porId[s.id] = s; });
    var cu = porId.cuerigo ? loc(porId.cuerigo.lat, porId.cuerigo.lon) : [C0[0] - 450, C0[1] + 310];
    var fr = esc0.casa.fachada.rumbo;
    var yc = function (k, ab) { return yPlanta(cs, k, ab); };
    var K = [
      { s: 0, t: [V.t[0], null, V.t[1]], d: V.d, az: V.az, el: V.el },
      { s: 1, t: [C0[0], cs.base + 4.8, C0[1]], d: 48, az: fr + 18, el: 14 },
      { s: 2, t: [C0[0], yc(1, 1), C0[1]], d: 54, az: fr + 30, el: 22 },
      // la casa abierta entera en pantalla, un poco centrada en la planta que se ilumina
      { s: 2.1, t: [C0[0], yc(1, 1) + 0.4, C0[1]], d: 62, az: fr + 34, el: 22, sub: true },
      { s: 2.2, t: [C0[0], yc(1, 1) + 0.6, C0[1]], d: 61, az: fr + 24, el: 24, sub: true },
    ];
    // El Salao: detrás de la casa, mirando por encima de ella hacia Cuérigo (al otro lado del río)
    var hacia = Math.atan2(cu[0] - C0[0], -(cu[1] - C0[1])) / RAD;      // rumbo casa → Cuérigo
    // la cámara, ~100 m detrás de la casa y ~22 m por encima de El Salao abierto: la casa abajo y Cuérigo enfrente
    var mitad = [C0[0] + (cu[0] - C0[0]) * 0.5, C0[1] + (cu[1] - C0[1]) * 0.5];
    var dS = Math.hypot(mitad[0] - C0[0], mitad[1] - C0[1]) + 100, elS = 9;
    K.push({ s: 2.3, t: [mitad[0], yc(2, 1) + 22 - dS * Math.sin(elS * RAD), mitad[1]], d: dS, az: (hacia + 180 + 360) % 360, el: elS, sub: true });
    K.push({ s: 3, t: [C0[0], cs.base + 5, C0[1]], d: 140, az: fr + 10, el: 30 });
    // Alrededor: todo lo que tiene sitio, con el norte arriba (rumbo 182: la cámara al sur)
    var pts = [[C0[0], C0[1]]];
    sit.sitios.forEach(function (s) { if (s.lat != null) pts.push(loc(s.lat, s.lon)); });
    var e4 = encuadre(pts, 900);
    K.push({ s: 4, t: [e4.t[0], null, e4.t[1]], d: e4.d, az: 182, el: 52, alrededor: true });
    K.push({ s: 5, t: [C0[0], cs.base + 4, C0[1]], d: 46, az: fr + 8, el: 58 });
    K.push({ s: 6, t: [C0[0] - 60, null, C0[1] - 40], d: 1500, az: 318, el: 48 });
    K.push({ s: 7, t: [C0[0] - 60, null, C0[1] - 40], d: 1500, az: 318, el: 48 });
    K.forEach(function (k) { if (k.t[1] == null) k.t[1] = dec.alturaEn(k.t[0], k.t[2]); });

    function encuadre(P, extra) {
      var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      P.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
      var R = Math.max((x1 - x0) / 1.55, z1 - z0) / 2 + (extra || 60);   // a lo ancho cabe ~1,55 veces más (pantalla apaisada)
      return { t: [(x0 + x1) / 2, (z0 + z1) / 2], d: R / (0.86 * TAN) };
    }
    function entre(a, b, f) {
      var e = suavisimo(f);
      var d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), e));
      // si la distancia cambia mucho, lo mirado va al ritmo de la distancia (si no, la casa se sale del encuadre)
      var ft = Math.abs(b.d - a.d) > 4 * Math.min(a.d, b.d) ? lim((d - a.d) / (b.d - a.d), 0, 1) : e;
      var vuela = (a.sub && b.sub) ? 0.1 * Math.sin(Math.PI * f) : 0;
      return { t: [lerp(a.t[0], b.t[0], ft), lerp(a.t[1], b.t[1], ft), lerp(a.t[2], b.t[2], ft)], d: d * (1 + vuela),
        az: a.az + angDif(a.az, b.az) * e, el: lerp(a.el, b.el, e) };
    }
    /* BOCETOS: la cámara baja de la portada (solo en 3D), en lugar de la clave 0.
       - «fachada» (la de serie): en la ladera de enfrente, al nordeste, a 125 m y unos 12 m sobre el terreno; la fachada
         casi de frente (28°), los tejados de Collanzo delante y, detrás, el valle del Aller con Cuérigo.
       - «puerto»: valle abajo, a 520 m, sobre los tejados de Collanzo, mirando valle arriba hacia el puerto de San
         Isidro (se ve la sala por encima del cordal); la casa queda pequeña y de canto.
       No caben las dos cosas a la vez: la fachada mira al nornordeste (32°) y el valle del puerto se va al estesureste
       (~110°); con 30° de campo, o se ve la fachada o se ve el valle del puerto detrás (medido con el relieve, 2026-12-02).
       En vertical la casa va un poco más arriba (la cartela del titular ocupa la mitad de abajo). */
    function baja(encuadre, apaisado) {
      if (encuadre === 'puerto') return { s: 0, t: [C0[0], cs.base + (apaisado ? 70 : -10), C0[1]], d: 520, az: 290, el: apaisado ? 7 : 12.8 };
      return { s: 0, t: [C0[0], cs.base + (apaisado ? 8 : 0), C0[1]], d: 125, az: fr + 28, el: apaisado ? 12 : 15.5 };
    }
    function pose(s, sobria, k0) {
      var L = sobria ? K.filter(function (k) { return !k.sub; }) : K;
      if (k0) L = [k0].concat(L.slice(1));
      s = lim(s, 0, 7);
      var i = 0;
      while (i < L.length - 2 && s > L[i + 1].s) i++;
      var a = L[i], b = L[i + 1];
      return entre(a, b, lim((s - a.s) / (b.s - a.s), 0, 1));
    }
    /** La portada cenital (como el póster): el tablero plano visto desde arriba. */
    function cenit() { var c = esc0.cenit; return { t: [c.t[0], 0, c.t[1]], d: c.d, az: c.az, el: c.el }; }
    /** «Alrededor» con un sitio elegido: la casa y el sitio en el mismo encuadre. */
    function conSitio(s) {
      var p = loc(s.lat, s.lon), e = encuadre([[C0[0], C0[1]], p], 260);
      return { t: [e.t[0], dec.alturaEn(e.t[0], e.t[1]), e.t[1]], d: Math.max(1400, e.d), az: 182, el: 50 };
    }
    /** La vista quieta (movimiento reducido en el plan B). */
    function fija() { return K[0]; }
    return { pose: pose, baja: baja, cenit: cenit, conSitio: conSitio, entre: entre, fija: fija, claves: K, C0: C0, cuerigo: cu };
  }
  /** Cámara de una pose: posición y punto mirado (x este, y arriba, z sur). */
  function camaraDe(p) {
    var a = p.az * RAD, e = p.el * RAD;
    return { pos: [p.t[0] + p.d * Math.sin(a) * Math.cos(e), p.t[1] + p.d * Math.sin(e), p.t[2] - p.d * Math.cos(a) * Math.cos(e)], mira: p.t };
  }

  /* ================= la fachada (de la foto, ../ref/fotos/actual/ta-exterior.jpg y ../img/fotos/fachada-1024.jpg) ======
     u: 0 en el extremo de la galería (estesureste) … 1 en el otro (oestenoroeste); y: metros desde la acera.
     Medida en la foto: planta baja crema con zócalo y banda corrida de ladrillo a la altura de los dinteles, cada hueco
     (la puerta y cuatro ventanas) enmarcado en ladrillo hasta el suelo; primera crema con cinco ventanas con marco y
     dintel de ladrillo; segunda en ocre tostado con cinco ventanas pequeñas de marco claro (en la foto son cinco: dos de
     ellas, juntas); esquinas de ladrillo junto a la galería y en el canto de la derecha. Lo que no se ve en la foto no
     se dibuja (las otras caras van lisas, con sus bandas). Lo comparten el 3D (textura) y el plan B (alzado en SVG). */
  var COL = { crema: '#ECD9B8', alto: '#A8683F', ladrillo: '#A65B4B', zocalo: '#8C4A40', galeria: '#2B5CC6', vidrio: '#CFE1EE',
    piedra: '#8A7663', teja: '#8C3D2F', alero: '#4B3427', ventana: '#2F3644', marco: '#F0EADF', luz: '#FFD9A0' };
  function fachada(cortes) {
    var h0 = cortes[1] - cortes[0], h1 = cortes[2] - cortes[1], h2 = cortes[3] - cortes[2], y1 = h0, y2 = h0 + h1, top = y2 + h2;
    var R = [];   // [u0, u1, y0, y1, color, tipo]
    var r = function (u0, u1, a, b, c, t) { R.push([u0, u1, a, b, c, t || '']); };
    var G = 0.157;   // donde acaba la galería
    // paños de cada planta (la de arriba, en su ocre)
    r(0, 1, 0, y1, COL.crema); r(0, 1, y1, y2, COL.crema); r(0, 1, y2, top, COL.alto);
    // esquinas de ladrillo (junto a la galería y en el canto de la derecha), en baja y primera
    r(G, G + 0.024, 0, y2, COL.ladrillo); r(0.975, 1, 0, y2, COL.ladrillo);
    // planta baja: zócalo, banda corrida a la altura de los dinteles, la puerta y cuatro ventanas enmarcadas hasta el suelo
    r(G, 1, 0, 0.4, COL.zocalo); r(G, 1, 1.98, 2.2, COL.ladrillo);
    r(0.274, 0.408, 0, 2.95, COL.ladrillo); r(0.296, 0.366, 0.06, 2.55, COL.ventana, 'puerta');
    [[0.447, 0.585, 0.477, 0.557], [0.619, 0.713, 0.643, 0.685], [0.739, 0.848, 0.762, 0.816], [0.871, 0.968, 0.893, 0.942]].forEach(function (w) {
      r(w[0], w[1], 0, 2.95, COL.ladrillo); r(w[2] - 0.006, w[3] + 0.006, 0.8, 0.86, COL.marco); r(w[2], w[3], 0.86, 2.4, COL.ventana, 'v0');
    });
    // primera: cinco ventanas con marco de ladrillo y dintel más alto
    [[0.30, 0.40, 0.315, 0.376], [0.475, 0.568, 0.49, 0.546], [0.623, 0.71, 0.641, 0.69], [0.752, 0.831, 0.768, 0.81], [0.88, 0.953, 0.894, 0.936]].forEach(function (w) {
      r(w[0], w[1], y1 + 0.5, y1 + 2.55, COL.ladrillo); r(w[2] - 0.004, w[3] + 0.004, y1 + 0.62, y1 + 0.68, COL.marco);
      r(w[2], w[3], y1 + 0.68, y1 + 2.12, COL.ventana, 'v1');
    });
    // segunda (bajo el alero, en ocre): cinco ventanas pequeñas de marco claro
    [[0.325, 0.389], [0.53, 0.604], [0.635, 0.70], [0.784, 0.835], [0.867, 0.929]].forEach(function (w) {
      r(w[0] - 0.009, w[1] + 0.009, y2 + 0.5, y2 + 1.86, COL.marco); r(w[0], w[1], y2 + 0.6, y2 + 1.78, COL.ventana, 'v2');
    });
    // la galería acristalada: base de mampostería y la torre azul con sus cristales
    r(0, G, 0, 1.75, COL.piedra); r(0, G, 1.75, top, COL.galeria);
    var filas = [[1.85, y1 - 0.1], [y1 + 0.1, y1 + 1.5], [y1 + 1.62, y2 - 0.1], [y2 + 0.1, y2 + 1.3], [y2 + 1.42, top - 0.15]];
    filas.forEach(function (f) { r(0.011, 0.074, f[0], f[1], COL.vidrio, 'g'); r(0.083, 0.146, f[0], f[1], COL.vidrio, 'g'); });
    return { rect: R, alto: top };
  }

  /* ================= textos de los rótulos ================= */
  function textosSitio(s) {
    if (s.tipo === 'cumbre') return { nombre: s.nombre, linea: 'cumbre · se sube andando' };   // sin cota: el MDT25 suavizado la rebaja
    if (s.tipo === 'rio') return { nombre: s.nombre, linea: 'el río pasa por delante de casa' };
    if (s.tipo === 'zona') return { nombre: s.nombre, linea: '' };
    if (s.a_pie) return { nombre: s.nombre, linea: 'a un paseo de casa' };
    return { nombre: s.nombre, linea: s.min + ' min en coche · ' + coma(s.km) + ' km' };
  }

  /* ================= ¿3D o plano? ================= */
  function hayWebGL2() { try { var c = DOC.createElement('canvas'), g = c.getContext('webgl2'); if (g) { var x = g.getExtension('WEBGL_lose_context'); x && x.loseContext(); } return !!g; } catch (e) { return false; } }
  function sinTarjeta() {
    try {
      var g = DOC.createElement('canvas').getContext('webgl2'), x = g && g.getExtension('WEBGL_debug_renderer_info');
      var r = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
      g && g.getExtension('WEBGL_lose_context') && g.getExtension('WEBGL_lose_context').loseContext();
      return /swiftshader|llvmpipe|software|basic render|microsoft basic/i.test(r);
    } catch (e) { return false; }
  }
  var pedido3d = false, ultimaVista = null;
  function decidir(o) {
    var q = new URLSearchParams(W.location.search);
    var movil = W.matchMedia('(pointer: coarse)').matches || W.innerWidth < 760;
    var forzar = q.get('mundo') === '3d' || (pedido3d && o.webgl !== false);
    if (q.has('sin-3d') || q.has('sin-webgl')) return { modo: 'plano', motivo: 'pedido' };
    if (o.webgl === false) return { modo: 'plano', motivo: 'pedido' };
    if (!forzar && W.navigator.webdriver) return { modo: 'plano', motivo: 'navegador-automatizado' };
    if (!forzar && o.movimiento === false) return { modo: 'plano', motivo: 'movimiento-reducido' };
    if (!forzar && W.navigator.connection && W.navigator.connection.saveData) return { modo: 'plano', motivo: 'ahorro-de-datos' };
    if (!hayWebGL2()) return { modo: 'plano', motivo: 'sin-webgl' };
    if (!forzar && sinTarjeta()) return { modo: 'plano', motivo: 'sin-tarjeta-grafica' };
    if (!forzar && movil && W.navigator.deviceMemory && W.navigator.deviceMemory < 4) return { modo: 'plano', motivo: 'poca-memoria' };
    return { modo: '3d', ligera: !!(o.ligera || q.has('ligera') || movil), movil: movil };
  }

  /* ================= carga ================= */
  var cache = null;
  function cargar() {
    if (cache) return cache;
    var j = function (f) { return fetch(RAIZ + 'data/' + f + VER).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }); };
    var b = function (f) { return fetch(RAIZ + f + VER).then(function (r) { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); }); };
    cache = Promise.all([j('mundo-escena.json'), j('mundo-sitios.json'), j('mundo-casa.json')]).then(function (x) {
      return Promise.all([b(x[0].tablero.bin), b(x[0].detalle.bin)]).then(function (bins) {
        var dec = decodificar(x[0], bins[0], bins[1]);
        return { dec: dec, sit: x[1], cas: x[2], rail: crearRail(dec, x[1]), loc: aLocalCon(x[0].origen) };
      });
    });
    cache.catch(function () { cache = null; });
    return cache;
  }

  /* ================= montar ================= */
  function montar(el, o) {
    o = o || {};
    var raiz = DOC.documentElement, q = new URLSearchParams(W.location.search);
    var respaldo = el.innerHTML;
    var movimiento = o.movimiento !== false && !W.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var sobria = o.densidad === 'sobria';
    // BOCETOS: qué portada y con qué encuadre (de la dirección; el mando los cambia con juanin:portada)
    var portada = portadaDe(o.portada != null ? o.portada : q.get('portada'));
    var encuadre = (o.encuadre != null ? o.encuadre : q.get('encuadre')) === 'puerto' ? 'puerto' : 'fachada';
    if (ultimaVista === 'plano' && o.webgl !== false) pedido3d = true;   // «Ver en 3D» pulsado: se intenta aunque la prueba no lo diera
    var dec0 = decidir(o);
    var colores = leerColores();
    var vivo = true, quitar = [];
    var escucha = function (t, ev, fn, op) { t.addEventListener(ev, fn, op); quitar.push(function () { t.removeEventListener(ev, fn, op); }); };

    // ---- lo que hay en el hueco: fondo, póster, plan B, lienzo del 3D, rótulos, nota del cielo, medidor
    el.innerHTML = '';
    el.classList.add('mundo--montado');
    var fondo = mk('div', 'mundo-fondo');
    var poster = mkPoster();
    var capaB = mk('div', 'mundo-planb'); capaB.hidden = true;
    var capa3d = mk('div', 'mundo-3d'); capa3d.hidden = true;
    var rotulos = mk('div', 'mundo-rotulos'); rotulos.setAttribute('aria-hidden', 'true');
    var nota = mk('p', 'mundo-nota'); nota.setAttribute('aria-live', 'off');
    el.append(fondo, poster, capaB, capa3d, rotulos, nota);
    var medidor = q.has('fps') ? mk('pre', 'mundo-fps') : null;
    if (medidor) el.appendChild(medidor);
    el.dataset.vista = dec0.modo === '3d' ? '3d' : 'plano';
    el.dataset.motivo = dec0.motivo || '';
    el.dataset.portada = portada;
    ultimaVista = el.dataset.vista;

    function mk(t, c) { var x = DOC.createElement(t); x.className = c; return x; }
    function mkPoster() {
      var pic = DOC.createElement('picture'); pic.className = 'mundo-poster';
      var s1 = DOC.createElement('source'); s1.media = '(orientation: portrait)'; s1.type = 'image/webp';
      s1.srcset = RAIZ + 'img/mundo/poster-720x1280.webp 720w, ' + RAIZ + 'img/mundo/poster-1080x1920.webp 1080w'; s1.sizes = '100vw';
      var im = DOC.createElement('img'); im.alt = ''; im.decoding = 'async'; im.setAttribute('fetchpriority', 'high');
      im.srcset = RAIZ + 'img/mundo/poster-1280x720.webp 1280w, ' + RAIZ + 'img/mundo/poster-1920x1080.webp 1920w'; im.sizes = '100vw';
      im.src = RAIZ + 'img/mundo/poster-1280x720.webp'; im.width = 1280; im.height = 720;
      pic.append(s1, im);
      return pic;
    }

    // ---- estado
    var datos = null, sObj = (J.estado && J.estado.s) || 0, sCam = sObj, sitioId = null, kSitio = 0;
    var cielo0 = null, obra = sobria || !movimiento ? 1 : 0, obraInicio = 0, ancho = el.clientWidth, alto = el.clientHeight;
    var incl = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
    var vista = null, planB = null, escena3d = null;
    var bucle = false, tUlt = 0, tiempos = [];
    var ahora = function () { return (J.ahora && J.ahora()) || new Date(); };

    function leerColores() {
      var cs = W.getComputedStyle(el), v = function (n, d) { var x = cs.getPropertyValue(n).trim(); return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(x) ? x : d; };
      return { texto: v('--texto', '#1C2333'), galeria: v('--galeria', '#204781'), ladrillo: v('--ladrillo', '#945F54'), crema: v('--crema', '#E9D9B6'),
        fondo: v('--fondo', '#ECEAE4'), superficie: v('--superficie', '#F8F7F3'), linea: v('--linea', '#CDCAC1'), escayola: '#F3F0EA' };
    }

    // ---- el cielo de ahora (se rehace cada minuto)
    function ponerCielo() {
      if (!datos) return;
      var o2 = datos.dec.esc.origen, cs = datos.dec.casa;
      cielo0 = cielo(ahora(), o2.lat, o2.lon);
      var tapa = function (alt, az) { return tapadoEn(datos.dec, cs.c[0], cs.c[1], cs.base + 4, alt, az); };
      vestir(cielo0, portada, tapa);        // BOCETOS: la luz de cada portada
      if (!cielo0.fija) cielo0.tapado = cielo0.directa > 0 && tapa(cielo0.alt, cielo0.az);
      el.style.setProperty('--mundo-fondo-a', rgbHex(cielo0.luz.a));
      el.style.setProperty('--mundo-fondo-b', rgbHex(cielo0.luz.b));
      el.classList.toggle('mundo--noche', cielo0.luz.noche > 0.5);
      var hm = '';
      try { hm = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ahora()); } catch (e) { /* sin Intl */ }
      nota.textContent = (hm ? 'Collanzo, ' + hm + ' · ' : '') + fraseCielo(cielo0);
      if (vista) vista.cielo(cielo0);
      pedir();
    }
    var reloj = W.setInterval(function () { if (!DOC.hidden) ponerCielo(); }, 60000);
    quitar.push(function () { W.clearInterval(reloj); });

    // ---- rótulos (HTML proyectado)
    var R = {};
    function rotulo(id, tipo, nombre, linea, x, z, alto2, y) {
      var r = R[id];
      if (!r) {
        var d = mk('div', 'mundo-rotulo mundo-rotulo--' + tipo);
        d.innerHTML = '<span class="mundo-rotulo__caja"><b></b><span></span></span><i class="mundo-rotulo__palo"></i>';
        rotulos.appendChild(d);
        r = R[id] = { el: d, tipo: tipo, visto: false };
      }
      r.el.querySelector('b').textContent = nombre;
      var sp = r.el.querySelector('.mundo-rotulo__caja > span'); sp.textContent = linea || ''; sp.hidden = !linea;
      r.x = x; r.z = z; r.y = y != null ? y : datos.dec.alturaEn(x, z); r.alto = alto2; r.w = 0;
      return r;
    }
    function prepararRotulos() {
      var d = datos, cs = d.dec.casa, porId = {};
      d.sit.sitios.forEach(function (s) { porId[s.id] = s; });
      rotulo('casa', 'casa', 'Casa María Juanín', '', cs.c[0], cs.c[1], 5, cs.alero + d.dec.esc.casa.cumbrera + 0.4);   // el palo sale del tejado, no cruza la fachada
      var pu = porId.puerto && d.loc(porId.puerto.lat, porId.puerto.lon);
      if (pu) rotulo('ref-puerto', 'ref', 'Puerto de San Isidro', '', pu[0], pu[1], 260);
      rotulo('ref-collanzo', 'ref', 'Collanzo', '', cs.c[0], cs.c[1], 380);
      APS.forEach(function (id, k) {
        var r = rotulo('planta-' + id, 'planta', NOMBRES[id], '', cs.c[0], cs.c[1], 0, 0);
        r.planta = k;
      });
      if (porId.cuerigo) rotulo('ref-cuerigo', 'ref', 'Cuérigo', 'lo que se ve desde El Salao', d.rail.cuerigo[0], d.rail.cuerigo[1], 24);
      if (porId.cuerigo) rotulo('ref-cuerigo0', 'ref', 'Cuérigo', '', d.rail.cuerigo[0], d.rail.cuerigo[1], 8);   // BOCETOS: el pueblo de enfrente, detrás de la casa (palo corto: con más, el rótulo se mete bajo la cabecera)
      d.sit.sitios.forEach(function (s) {
        if (s.lat == null) return;
        var p = d.loc(s.lat, s.lon), t = textosSitio(s);
        rotulo('sitio-' + s.id, 'sitio', t.nombre, t.linea, p[0], p[1], s.tipo === 'pueblo' || s.tipo === 'monumento' || s.tipo === 'rio' ? 90 : 220).sitio = s.id;
      });
    }
    function quiereRotulo(id, r, s) {
      var b3 = bajaActiva();   // BOCETOS: con la cámara baja la casa va rotulada desde la portada (y Cuérigo, detrás)
      if (id === 'casa') return (b3 && s <= 0.62 && obra > 0.92) || (s > 0.62 && s < 1.5) || (s > 4.2 && s < 4.8 && !!sitioId) || (s > 4.7 && s < 5.4);
      if (id === 'ref-puerto') return s < 0.3 && obra > 0.9;
      if (id === 'ref-collanzo') return !b3 && s < 0.3 && obra > 0.9;
      if (id === 'ref-cuerigo0') return b3 && encuadre === 'fachada' && s < 0.3 && obra > 0.92;
      if (r.planta != null) return !sobria && luzPlanta(s, r.planta) > 0.6 && abreCasa(s) > 0.7 && !(r.planta === 2 && s > 2.27);
      if (id === 'ref-cuerigo') return !sobria && Math.abs(s - 2.3) < 0.05;
      if (r.sitio) return r.sitio === sitioId && s > 3.6 && s < 4.8;
      return false;
    }
    function pintarRotulos(proy) {
      if (!datos) return;
      var s = sCam, cs = datos.dec.casa, ab = abreCasa(s);
      for (var id in R) {
        var r = R[id], quiere = quiereRotulo(id, r, s), cabe = false;
        if (r.planta != null && quiere) {
          // el rótulo de la planta, junto a su canto (la esquina de la fachada que da a la cámara)
          r.y = cs.cortes[r.planta] + r.planta * HUECO * ab + 0.3; r.alto = cs.niveles[r.planta] * 0.45;
        }
        if (quiere) {
          var a = proy(r.x, r.y + r.alto, r.z), b = proy(r.x, r.y, r.z);
          cabe = a && b && a[0] > -40 && a[0] < ancho + 40 && a[1] > -40 && a[1] < alto + 40;
          if (cabe) {
            var palo = Math.max(0, b[1] - a[1]);
            r.el.style.transform = 'translate3d(' + a[0].toFixed(1) + 'px,' + a[1].toFixed(1) + 'px,0)';
            r.el.style.setProperty('--palo', palo.toFixed(1) + 'px');
            if (!r.w) r.w = r.el.firstChild.offsetWidth || 120;
            var izq = a[0] - r.w / 2, desvio = lim(izq, 8, ancho - r.w - 8) - izq;
            r.el.style.setProperty('--desvio', desvio.toFixed(1) + 'px');
          }
        }
        var ver = quiere && cabe;
        if (ver !== r.visto) { r.visto = ver; r.el.classList.toggle('es-visto', ver); }
      }
    }

    // ---- la ruta dibujada: al sitio elegido (Alrededor); el tramo del río (pesca)
    var rutaClave = '', rutaLineas = [];
    function rutasDe(s) {
      var cl = sitioId && s > 3.55 && s < 4.85 ? 'sitio:' + sitioId : '';
      if (cl === rutaClave) return { clave: rutaClave, lineas: rutaLineas };
      var L = [];
      if (cl) {
        var st = datos.sit.sitios.find(function (x) { return x.id === sitioId; });
        if (st && st.ruta) L = [st.ruta];
        else if (st && st.tramo) L = [st.tramo];
      }
      rutaClave = cl;
      rutaLineas = L.map(function (r) { return r.map(function (q2) { return datos.loc(q2[0], q2[1]); }); });
      return { clave: rutaClave, lineas: rutaLineas };
    }

    // ---- «Alrededor»: encuadrar en el hueco que deja libre su cartela (no en toda la pantalla)
    /* El 3D pone lo mirado en ancla() (60 % del ancho en apaisado), pero la cartela de Alrededor tapa la mitad
       izquierda: con el encuadre centrado, la casa caía debajo de la cartela y el sitio se salía por la derecha
       (visto por Álvaro, 2026-12-01). Aquí se mide la cartela, se encuadran TODOS los puntos (casa, sitio y su
       ruta, que se aparta de la recta) en el hueco libre y se desplaza lo mirado para que caigan en su centro. */
    function huecoLibre() {
      var L = 16, R2 = ancho - 16, T = 96, B = alto - 56;
      var hoja = DOC && DOC.querySelector('.alrededor__hoja');
      if (hoja && ancho >= alto) {
        var r = hoja.getBoundingClientRect();
        if (r.width < ancho * 0.66 && r.left < ancho * 0.5) L = r.right + 24;
      }
      var cab = DOC && DOC.querySelector('header');
      if (cab) T = Math.max(T, cab.getBoundingClientRect().bottom + 24);
      return { L: L, R: R2, T: T, B: B };
    }
    function encuadreLibre(P, az, el, minD) {
      var a = az * RAD, e = el * RAD, se = Math.sin(e);
      var rx = -Math.cos(a), rz = -Math.sin(a);     // derecha de la pantalla, sobre el suelo
      var fx = -Math.sin(a), fz = Math.cos(a);      // arriba de la pantalla, sobre el suelo
      var u0 = 1e12, u1 = -1e12, v0 = 1e12, v1 = -1e12;
      P.forEach(function (p) {
        var u = p[0] * rx + p[1] * rz, v = p[0] * fx + p[1] * fz;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      });
      // dónde pone el 3D lo mirado (lo mismo que medir() en js/mundo/escena.js y ancla() del plano)
      var h = huecoLibre(), an = ancho >= alto ? [ancho * 0.6, alto * 0.46] : [ancho * 0.5, alto * 0.4];
      // margen para los rótulos (van por encima de su punto) y el anillo
      var hx = Math.max(80, (h.R - h.L) / 2 - 70), hy = Math.max(80, (h.B - h.T) / 2 - 60);
      var tanV = ancho >= alto ? TAN : TAN / (ancho / alto);
      var k = 2 * tanV / alto;                        // metros por píxel = k · d (a la distancia de lo mirado)
      var d = Math.max(minD || 0, (u1 - u0) / (2 * hx * k), (v1 - v0) * se / (2 * hy * k)) * 1.08;
      var mpp = k * d;
      var cx = (h.L + h.R) / 2, cy = (h.T + h.B) / 2;
      var tu = (u0 + u1) / 2 - (cx - an[0]) * mpp;
      var tv = (v0 + v1) / 2 + (cy - an[1]) * mpp / se;
      var x = tu * rx + tv * fx, z = tu * rz + tv * fz;
      return { t: [x, datos.dec.alturaEn(x, z), z], d: d, az: az, el: el };
    }
    /* La vista general de Alrededor (sin sitio elegido): el entorno CERCANO de la casa, no todo el valle. Con todos
       los sitios (Moreda y las estaciones, a ~15 km a cada lado) el tablero entero quedaba pequeño y lejano (visto
       por Álvaro, 2026-12-02). Los sitios lejanos se encuadran al tocarlos. */
    var RADIO_CERCA = 3200;
    function puntosAlrededor() {
      var C0 = datos.rail.C0, pts = [[C0[0], C0[1]]];
      for (var k = 0; k < 12; k++) { var a = k * Math.PI / 6; pts.push([C0[0] + Math.cos(a) * RADIO_CERCA, C0[1] + Math.sin(a) * RADIO_CERCA]); }
      datos.sit.sitios.forEach(function (s) {
        if (s.lat == null) return;
        var p = datos.loc(s.lat, s.lon);
        if (Math.hypot(p[0] - C0[0], p[1] - C0[1]) <= RADIO_CERCA * 1.4) pts.push(p);
      });
      return pts;
    }
    function puntosSitio(st) {
      var C0 = datos.rail.C0, pts = [[C0[0], C0[1]], datos.loc(st.lat, st.lon)];
      (st.ruta || st.tramo || []).forEach(function (q2) { pts.push(datos.loc(q2[0], q2[1])); });
      return pts;
    }

    // ---- BOCETOS: la cámara baja de la portada solo existe en 3D (el plano es un plano: se ve desde arriba)
    function bajaActiva() { return !!portada && !!escena3d && vista === escena3d; }

    // ---- la pose de este fotograma
    function poseAhora() {
      var rl = datos.rail, p = rl.pose(sCam, sobria, bajaActiva() ? rl.baja(encuadre, ancho >= alto) : null);
      var w4 = 1 - suave(0.45, 0.85, Math.abs(sCam - 4));
      // Alrededor sin sitio: todo el valle, en el hueco libre de la cartela
      if (w4 > 0.001) {
        var k4 = rl.claves.find(function (k) { return k.alrededor; });
        // un poco más tendida que la del raíl (52°) para que el relieve cercano se lea como relieve
        if (k4) p = rl.entre(p, encuadreLibre(puntosAlrededor(), k4.az, 44, 0), w4);
      }
      // con un sitio elegido: la casa, el sitio y su ruta, en el mismo hueco
      if (kSitio > 0.001 && sitioId) {
        var st = datos.sit.sitios.find(function (x) { return x.id === sitioId; });
        if (st && st.lat != null) {
          var w = kSitio * w4;
          if (w > 0.001) p = rl.entre(p, encuadreLibre(puntosSitio(st), 182, 50, 900), w);
        }
      }
      // al cargar: del tablero plano visto desde arriba (el póster) a la portada, mientras el valle se levanta
      if (obra < 1) p = rl.entre(rl.cenit(), p, suave(0.12, 1, obra));
      return p;
    }

    // ---- el bucle (solo cuando algo cambia)
    function pedir() { if (vivo && !bucle && !DOC.hidden) { bucle = true; tUlt = performance.now(); W.requestAnimationFrame(cuadro); } }
    function cuadro(t) {
      if (!vivo) { bucle = false; return; }
      var dt = Math.min(0.1, (t - tUlt) / 1000); tUlt = t;
      var mueve = false;
      if (movimiento) {
        var k = 1 - Math.exp(-dt * 3.2);
        sCam += (sObj - sCam) * k;
        if (Math.abs(sObj - sCam) < 1e-4) sCam = sObj; else mueve = true;
        var objS = sitioId ? 1 : 0, ks = 1 - Math.exp(-dt * 2.4);
        kSitio += (objS - kSitio) * ks; if (Math.abs(objS - kSitio) < 1e-3) kSitio = objS; else mueve = true;
        var kk = 60, am = 11;
        incl.vx += (incl.tx - incl.x) * kk * dt - incl.vx * am * dt; incl.vy += (incl.ty - incl.y) * kk * dt - incl.vy * am * dt;
        incl.x += incl.vx * dt; incl.y += incl.vy * dt;
        if (Math.abs(incl.tx - incl.x) + Math.abs(incl.ty - incl.y) + Math.abs(incl.vx) + Math.abs(incl.vy) > 1e-3) mueve = true;
        else { incl.x = incl.tx; incl.y = incl.ty; incl.vx = incl.vy = 0; }
      } else { sCam = sObj; kSitio = sitioId ? 1 : 0; }
      if (obra < 1) {
        if (!obraInicio) obraInicio = t;
        obra = lim((t - obraInicio) / (bajaActiva() ? 3600 : 2600), 0, 1); mueve = true;   // BOCETOS: del cenit al fondo del valle, algo más despacio
      }
      var hoja = raiz.dataset.zona === 'hoja';
      if (vista && datos && !hoja) {
        var p = vista.fija ? datos.rail.fija() : poseAhora();
        p.az += incl.x * 5; p.el = lim(p.el + incl.y * 3.5, 4, 89.9);
        var t0 = performance.now(), ab = sobria ? 0 : abreCasa(sCam), b3 = bajaActiva();
        // BOCETOS: con la cámara baja Collanzo ya está levantado y la casa en su color desde la portada (el pueblo
        // sube al final de la entrada, cuando el valle ya se ha levantado)
        vista.pintar({ pose: p, s: sCam, obra: obra, incl: incl, sitio: sitioId, dt: dt, mueve: mueve, rutas: rutasDe(sCam),
          color: b3 ? 1 : suave(0.5, 0.92, sCam), pueblo: b3 ? suave(0.78, 1, obra) : suave(0.35, 0.9, sCam), baja: b3, abre: ab,
          luces: APS.map(function (id, k2) { return sobria ? 0 : luzPlanta(sCam, k2) * ab; }) });
        pintarRotulos(vista.proyectar);
        if (mueve) { tiempos.push(dt * 1000); if (tiempos.length >= 30) { var med = tiempos.reduce(function (a, b) { return a + b; }) / tiempos.length; tiempos.length = 0; if (vista.calidad) vista.calidad(med); } }
        if (medidor && vista.info) medidor.textContent = vista.info(dt, performance.now() - t0) + '\n' + (nota.textContent || '');
      }
      if (mueve && vivo && !DOC.hidden) W.requestAnimationFrame(cuadro);
      else { bucle = false; tiempos.length = 0; if (vista && vista.quieta) vista.quieta(); }
    }

    // ---- lo que llega de la página
    escucha(W, 'juanin:recorrido', function (e) { if (e.detail && isFinite(e.detail.s)) { sObj = +e.detail.s; pedir(); } });
    escucha(W, 'juanin:sitio', function (e) { sitioId = (e.detail && e.detail.id) || null; if (vista && vista.sitio) vista.sitio(sitioId); pedir(); });
    escucha(W, 'juanin:densidad', function (e) { var d = e.detail && (e.detail.densidad || e.detail); sobria = d === 'sobria'; if (sobria) obra = 1; pedir(); });
    // BOCETOS: el mando cambia de portada o de encuadre en vivo; en la portada, la entrada (del cenit a la cámara) se repite
    escucha(W, 'juanin:portada', function (e) {
      var d = e.detail || {};
      if ('portada' in d) portada = portadaDe(d.portada);
      if ('encuadre' in d) encuadre = d.encuadre === 'puerto' ? 'puerto' : 'fachada';
      el.dataset.portada = portada;
      if (escena3d && vista === escena3d && movimiento && !sobria && sObj < 0.2) { obra = 0; obraInicio = 0; }
      ponerCielo();
      pedir();
    });
    escucha(W, 'juanin:resize', function () { medir(true); });
    escucha(DOC, 'visibilitychange', function () { if (!DOC.hidden) { ponerCielo(); pedir(); } });
    if (W.ResizeObserver) { var ro = new W.ResizeObserver(function () { medir(false); }); ro.observe(el); quitar.push(function () { ro.disconnect(); }); }
    if (W.MutationObserver) { var mo = new W.MutationObserver(function () { pedir(); }); mo.observe(raiz, { attributes: true, attributeFilter: ['data-zona'] }); quitar.push(function () { mo.disconnect(); }); }
    function medir(forzar) {
      var w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      if (!forzar && w === ancho && Math.abs(h - alto) < 160) return;   // la barra del móvil no rehace nada
      ancho = w; alto = h;
      if (vista) vista.medir(w, h);
      pedir();
    }

    // ---- gesto: la maqueta se inclina un poco; tocar una planta de la casa abierta → juanin:apartamento
    var toque = null;
    function plantaEn(x, y) { return vista && vista.planta && abreCasa(sCam) > 0.5 && !sobria ? vista.planta(x, y) : null; }
    escucha(el, 'pointermove', function (e) {
      if (e.pointerType === 'mouse') el.classList.toggle('mundo--sobre', plantaEn(e.clientX, e.clientY) != null);
      if (!movimiento) return;
      if (e.pointerType === 'mouse') { incl.tx = lim(e.clientX / ancho * 2 - 1, -1, 1); incl.ty = lim(-(e.clientY / alto * 2 - 1), -1, 1); }
      else if (toque) { incl.tx = lim((e.clientX - toque.x) / 160, -1, 1); incl.ty = lim(-(e.clientY - toque.y) / 160, -1, 1); }
      pedir();
    }, { passive: true });
    escucha(el, 'pointerdown', function (e) { if (e.pointerType !== 'mouse') toque = { x: e.clientX, y: e.clientY }; }, { passive: true });
    var suelta = function () { toque = null; incl.tx = 0; incl.ty = 0; pedir(); };
    escucha(el, 'pointerup', suelta, { passive: true });
    escucha(el, 'pointercancel', suelta, { passive: true });
    escucha(el, 'pointerleave', function (e) { if (e.pointerType === 'mouse') { incl.tx = 0; incl.ty = 0; el.classList.remove('mundo--sobre'); pedir(); } }, { passive: true });
    escucha(el, 'click', function (e) {
      var k = plantaEn(e.clientX, e.clientY);
      if (k != null) DOC.dispatchEvent(new CustomEvent('juanin:apartamento', { detail: { id: APS[k] }, bubbles: true }));
    });

    // ---- arranque: datos → plan B (si toca) → 3D (si toca)
    var listo = cargar().then(function (d) {
      if (!vivo) return;
      datos = d;
      prepararRotulos();
      ponerCielo();
      if (dec0.modo === '3d') return arrancar3d().catch(function (er) { console.warn('El 3D no ha podido cargar; queda el plano.', er); return arrancarPlanB('error-3d'); });
      return arrancarPlanB(dec0.motivo);
    });
    listo.catch(function (er) { console.warn('Mundo: sin datos, queda el póster.', er); });

    function arrancarPlanB(motivo) {
      if (!vivo) return;
      el.dataset.vista = 'plano'; el.dataset.motivo = motivo || ''; ultimaVista = 'plano';
      if (escena3d) { try { escena3d.destruir(); } catch (e) { /* nada */ } escena3d = null; capa3d.hidden = true; capa3d.innerHTML = ''; }
      return new Promise(function (ok) {
        var hazlo = function () {
          if (!vivo) return ok();
          planB = crearPlanB();
          vista = planB;
          capaB.hidden = false;
          vista.medir(ancho, alto);
          W.setTimeout(function () { if (vivo && vista === planB) { planB.cielo(cielo0); pedir(); } }, 0);
          el.classList.add('mundo--plano');
          W.requestAnimationFrame(function () { el.classList.add('mundo--planb-listo'); });
          obra = 1;
          pedir();
          ok();
        };
        if (W.requestIdleCallback) W.requestIdleCallback(hazlo, { timeout: 600 }); else W.setTimeout(hazlo, 30);
      });
    }

    function arrancar3d() {
      var url = new URL('mundo/escena.js' + VER, SCRIPT || (RAIZ + 'js/mundo.js')).href;
      return new Promise(function (ok, mal) {
        var ir = function () { import(url).then(ok, mal); };
        if (DOC.readyState === 'complete') (W.requestIdleCallback ? W.requestIdleCallback(ir, { timeout: 1200 }) : W.setTimeout(ir, 60));
        else W.addEventListener('load', function () { W.requestIdleCallback ? W.requestIdleCallback(ir, { timeout: 1200 }) : W.setTimeout(ir, 60); }, { once: true });
      }).then(function (m) {
        if (!vivo) return;
        return m.crear({ capa: capa3d, datos: datos, util: { camaraDe: camaraDe, hexRGB: hexRGB, lim: lim, suave: suave, fachada: fachada, COL: COL, HUECO: HUECO, TAN: TAN },
          colores: colores, ligera: dec0.ligera, movil: dec0.movil, raiz: RAIZ, ver: VER,
          perdido: function () { arrancarPlanB('contexto-perdido'); } });
      }).then(function (api) {
        if (!vivo || !api) { api && api.destruir(); return; }
        escena3d = api; vista = api;
        capa3d.hidden = false;
        api.medir(ancho, alto);
        api.cielo(cielo0);
        if (sitioId) api.sitio(sitioId);
        obra = sobria || !movimiento || sObj > 0.2 ? 1 : 0; obraInicio = 0;
        pedir();
        W.requestAnimationFrame(function () { W.requestAnimationFrame(function () { el.classList.add('mundo--3d-listo'); }); });
      });
    }

    /* ================= el plan B: el valle desde arriba =================
       Dos láminas con su propia escala: el tablero (2048 px = 33 km) y el detalle de Collanzo (1024 px = 1,7 km, con los
       edificios en SVG). Cada una lleva el plano (las curvas dibujadas) y, encima, el relieve sombreado con el sol de
       ahora en un <canvas> (multiply). La vista: arriba, lo que mira la cámara (la misma rotación que el 3D). En 2.x, la
       casa en sección como alzado (SVG) en el hueco de la cámara: se separa por plantas y se ilumina la suya. */
    function crearPlanB() {
      var d = datos, esc0 = d.dec.esc, T = esc0.tablero, Dd = esc0.detalle, cs = d.dec.casa;
      function lamina(G, img) {
        var L = mk('div', 'pb-lamina'), w = G.tex[0], h = G.tex[1];
        L.style.width = w + 'px'; L.style.height = h + 'px';
        var im = new Image(); im.className = 'pb-plano'; im.alt = ''; im.decoding = 'async'; im.width = w; im.height = h; im.src = RAIZ + img;
        var cv = DOC.createElement('canvas'); cv.className = 'pb-relieve'; cv.setAttribute('aria-hidden', 'true');
        L.append(im, cv);
        capaB.appendChild(L);
        return { el: L, cv: cv, k: (G.x1 - G.x0) / w, o: [G.x0, G.z0], w: w, h: h };
      }
      var LT = lamina(T, T.plano), LD = lamina(Dd, Dd.plano);
      // los edificios de Collanzo y la casa (planta), con sus sombras
      var svgD = DOC.createElementNS(NS, 'svg');
      svgD.setAttribute('class', 'pb-svg'); svgD.setAttribute('viewBox', Dd.x0 + ' ' + Dd.z0 + ' ' + (Dd.x1 - Dd.x0) + ' ' + (Dd.z1 - Dd.z0));
      svgD.setAttribute('width', LD.w); svgD.setAttribute('height', LD.h); svgD.setAttribute('aria-hidden', 'true'); svgD.setAttribute('focusable', 'false');
      var pathD = function (an) { var t = ''; for (var i = 0; i < an.length; i += 2) t += (i ? 'L' : 'M') + an[i].toFixed(1) + ',' + an[i + 1].toFixed(1); return t + 'Z'; };
      var tejados = '';
      d.dec.edificios.forEach(function (e) { e.anillos.forEach(function (r) { tejados += pathD(r); }); });
      var hu = cs.huella.map(function (q2) { return q2[0].toFixed(2) + ',' + q2[1].toFixed(2); }).join('L');
      svgD.innerHTML = '<path class="pb-sombra" d=""/><path class="pb-t" fill-rule="evenodd" d="' + tejados + '"/>' +
        '<path class="pb-casa" d="M' + hu + 'Z"/><circle class="pb-luz" cx="' + cs.c[0].toFixed(1) + '" cy="' + cs.c[1].toFixed(1) + '" r="26"/>' +
        '<g class="pb-rutas"></g><g class="pb-marca"></g>';
      LD.el.appendChild(svgD);
      var svgT = DOC.createElementNS(NS, 'svg');
      svgT.setAttribute('class', 'pb-svg'); svgT.setAttribute('viewBox', T.x0 + ' ' + T.z0 + ' ' + (T.x1 - T.x0) + ' ' + (T.z1 - T.z0));
      svgT.setAttribute('width', LT.w); svgT.setAttribute('height', LT.h); svgT.setAttribute('aria-hidden', 'true'); svgT.setAttribute('focusable', 'false');
      svgT.innerHTML = '<circle class="pb-punto" cx="' + cs.c[0].toFixed(0) + '" cy="' + cs.c[1].toFixed(0) + '" r="90"/><g class="pb-rutas"></g><g class="pb-marca"></g>';
      LT.el.appendChild(svgT);
      var noche = mk('div', 'pb-noche');
      capaB.appendChild(noche);
      // la casa en sección (alzado)
      var sec = crearSeccion();
      capaB.appendChild(sec.el);

      // el plano se ve inclinado como la cámara: girado (arriba, lo que se mira) y aplastado en profundidad por sen(el)
      // (una axonometría del plano: a 27° cabe de Collanzo al puerto, como en el 3D)
      var fija = !movimiento, act = { s: 1, rot: 0, t: [0, 0], esc: 1, kEl: 1 };
      function ancla() { return ancho >= alto ? [ancho * 0.6, alto * 0.46] : [ancho * 0.5, alto * 0.4]; }
      function proyectar(x, y, z) {
        var a = ancla(), dx = (x - act.t[0]) * act.esc, dz = (z - act.t[1]) * act.esc, c = Math.cos(act.rot), s2 = Math.sin(act.rot);
        var lev = Math.min(70, (y - (act.y || 0)) * act.esc * 0.5 * Math.sqrt(1 - act.kEl * act.kEl + 0.04));
        return [a[0] + dx * c - dz * s2, a[1] + (dx * s2 + dz * c) * act.kEl - Math.max(0, lev)];
      }
      function ponLamina(L) {
        var c = Math.cos(act.rot) * act.esc * L.k, s2 = Math.sin(act.rot) * act.esc * L.k, o = proyectar(L.o[0], act.y || 0, L.o[1]);
        L.el.style.transform = 'matrix(' + [c, s2 * act.kEl, -s2, c * act.kEl, o[0], o[1]].map(function (v) { return +v.toFixed(5); }).join(',') + ')';
      }
      function pintar(e) {
        var p = e.pose, m = Math.min(ancho, alto);
        act.t = [p.t[0], p.t[2]]; act.y = p.t[1];
        act.esc = m / (2 * p.d * TAN * (fija ? 1 : 1));
        act.rot = -((p.az + 180) % 360) * RAD;
        act.kEl = Math.max(0.3, Math.sin(lim(p.el, 1, 90) * RAD));
        ponLamina(LT); ponLamina(LD);
        // el detalle solo cuando se ve (y el tablero se va cuando el detalle llena la pantalla)
        var verD = act.esc * LD.k * LD.w > 120, verT = act.esc * 1700 < ancho * 1.4;
        LD.el.hidden = !verD; LT.el.hidden = !verT && verD;
        capaB.style.transform = fija ? '' : 'perspective(1400px) rotateX(' + (-e.incl.y * 4).toFixed(2) + 'deg) rotateY(' + (e.incl.x * 5).toFixed(2) + 'deg)';
        sec.pintar(e, ancla(), m);
        if (e.rutas.clave !== ultC) {
          ultC = e.rutas.clave;
          var html = e.rutas.lineas.map(function (l) { return '<polyline class="pb-ruta" points="' + l.map(function (q2) { return q2[0].toFixed(1) + ',' + q2[1].toFixed(1); }).join(' ') + '"/>'; }).join('');
          svgT.querySelector('.pb-rutas').innerHTML = html; svgD.querySelector('.pb-rutas').innerHTML = html;
        }
      }
      var ultC = '';
      // relieve sombreado con la luz de ahora (también la luna), en los dos lienzos
      function sombrear(L, G, c) {
        var nx = G.nx, nz = G.nz, h = G.h, cv = L.cv, cx = cv.getContext('2d');
        if (!cx) return;
        cv.width = nx; cv.height = nz;
        var img = cx.createImageData(nx, nz), px = img.data;
        var a = c.alt * RAD, z = c.az * RAD, lx = Math.sin(z) * Math.cos(a), ly = Math.sin(a), lz = -Math.cos(z) * Math.cos(a);
        var dir = c.directa > 0 && c.alt > 0 ? lim(c.directa / 2, 0, 1) : 0, Lz = c.luz;
        var amb = mezcla(Lz.hs, Lz.hc, 0.75), so = c.color;
        for (var j = 0; j < nz; j++) for (var i = 0; i < nx; i++) {
          var o = j * nx + i, hx = h[o + (i < nx - 1 ? 1 : 0)] - h[o - (i > 0 ? 1 : 0)], hz = h[o + (j < nz - 1 ? nx : 0)] - h[o - (j > 0 ? nx : 0)];
          var nx2 = -hx / (2 * G.paso), nz2 = -hz / (2 * G.paso), nl = Math.sqrt(nx2 * nx2 + 1 + nz2 * nz2);
          var dif = Math.max(0, (nx2 * lx + ly + nz2 * lz) / nl), cielo2 = 0.55 + 0.45 / nl;
          for (var k = 0; k < 3; k++) px[o * 4 + k] = Math.round(255 * lim(amb[k] * cielo2 * 0.92 + so[k] * dif * dir * 0.62, 0, 1));
          px[o * 4 + 3] = 255;
        }
        cx.putImageData(img, 0, 0);
      }
      function sombras(c) {
        if (!c || c.alt < 2.5 || c.directa <= 0) return '';
        var k = 1 / Math.tan(c.alt * RAD), sx = -Math.sin(c.az * RAD), sz = Math.cos(c.az * RAD), out = '';
        d.dec.edificios.forEach(function (E) {
          var hgt = Math.max(2, E.pisos * 3), Lg = Math.min(hgt * k, hgt * 9), r = E.anillos[0], n = r.length / 2, pts = [];
          for (var i = 0; i < n; i++) { pts.push([r[i * 2], r[i * 2 + 1]]); pts.push([r[i * 2] + sx * Lg, r[i * 2 + 1] + sz * Lg]); }
          out += 'M' + envolvente(pts).map(function (q2) { return q2[0].toFixed(1) + ',' + q2[1].toFixed(1); }).join('L') + 'Z';
        });
        return out;
      }
      function cielo2(c) {
        if (!c) return;
        sombrear(LT, d.dec.T, c); sombrear(LD, d.dec.D, c);
        svgD.querySelector('.pb-sombra').setAttribute('d', sombras(c));
        svgD.style.setProperty('--pb-sombra', String(c.sombras && !c.tapado ? (c.deLuna ? 0.16 : 0.24) : 0));
        capaB.style.setProperty('--pb-noche', String(c.velo != null ? c.velo : c.luz.noche * 0.6));   // BOCETOS: en «sala» el plano no se oscurece
        capaB.style.setProperty('--pb-luces', String(lim((c.luz.noche - 0.3) / 0.5, 0, 1)));
        sec.cielo(c);
      }
      function sitio2(id) {
        var s = id && d.sit.sitios.find(function (x) { return x.id === id; }), html = '';
        if (s && s.lat != null) { var p = d.loc(s.lat, s.lon); html = '<circle class="pb-anillo" cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="260"/>'; }
        svgT.querySelector('.pb-marca').innerHTML = html;
      }
      return {
        fija: fija, proyectar: proyectar, pintar: pintar, cielo: cielo2, sitio: sitio2, planta: sec.planta,
        medir: function () { }, quieta: function () { },
        info: function () { return 'plano · ' + d.dec.edificios.length + ' edificios · relieve ' + d.dec.T.nx + '×' + d.dec.T.nz; },
        destruir: function () { capaB.innerHTML = ''; },
      };
    }

    /* La casa en sección para el plan B: el alzado de la fachada (de la foto) partido por sus tres plantas; se separan
       al llegar a 2.x y se ilumina la del apartamento. Cada planta se puede tocar (juanin:apartamento). */
    function crearSeccion() {
      var cs = datos.dec.casa, F = fachada(cs.cortes.map(function (y) { return y - cs.base; })), Hm = F.alto, ANCHO = 13.2;
      var g = DOC.createElement('div'); g.className = 'pb-seccion'; g.setAttribute('aria-hidden', 'true');
      var plantas = '';
      for (var k = 0; k < 3; k++) {
        var y0 = cs.cortes[k] - cs.base, y1 = cs.cortes[k + 1] - cs.base, rects = '';
        F.rect.forEach(function (r) {
          var a = Math.max(r[2], y0), b = Math.min(r[3], y1);
          if (b - a < 0.01) return;
          rects += '<rect x="' + (r[0] * ANCHO).toFixed(2) + '" y="' + (Hm - b).toFixed(2) + '" width="' + ((r[1] - r[0]) * ANCHO).toFixed(2) + '" height="' + (b - a).toFixed(2) + '" fill="' + r[4] + '"' + (r[5] && r[5] !== 'g' ? ' class="pb-ventana"' : '') + '/>';
        });
        plantas += '<g class="pb-planta" data-k="' + k + '"><rect class="pb-planta__luz" x="-0.3" y="' + (Hm - y1).toFixed(2) + '" width="' + (ANCHO + 0.6) + '" height="' + (y1 - y0).toFixed(2) + '"/>' + rects +
          '<rect class="pb-forjado" x="-0.15" y="' + (Hm - y0 - 0.12).toFixed(2) + '" width="' + (ANCHO + 0.3) + '" height="0.24"/></g>';
      }
      var tejado = '<g class="pb-tejado"><path d="M-0.6,' + (Hm - Hm).toFixed(2) + 'L' + (ANCHO + 0.6) + ',0L' + (ANCHO - 2.6) + ',-1.7L2.6,-1.7Z" fill="' + COL.teja + '"/><rect x="-0.6" y="-0.05" width="' + (ANCHO + 1.2) + '" height="0.32" fill="' + COL.alero + '"/></g>';
      g.innerHTML = '<svg viewBox="-2 -5 ' + (ANCHO + 4) + ' ' + (Hm + 3 * HUECO + 7) + '" class="pb-seccion__svg">' + '<g class="pb-seccion__casa">' + tejado + plantas + '</g>' +
        '<line class="pb-seccion__suelo" x1="-2" x2="' + (ANCHO + 2) + '" y1="' + Hm + '" y2="' + Hm + '"/></svg>';
      var svg = g.firstChild, gs = svg.querySelectorAll('.pb-planta'), te = svg.querySelector('.pb-tejado'), caja = null;
      function pintar(e, a, m) {
        var ab = e.abre, vis = ab > 0.02;
        g.classList.toggle('es-visto', vis);
        if (!vis) return;
        var alto2 = m * 0.62, ancho2 = alto2 * (ANCHO + 4) / (Hm + 3 * HUECO + 7);
        g.style.width = ancho2.toFixed(0) + 'px'; g.style.height = alto2.toFixed(0) + 'px';
        g.style.transform = 'translate(' + (a[0] - ancho2 / 2).toFixed(0) + 'px,' + (a[1] - alto2 * 0.55).toFixed(0) + 'px)';
        for (var k = 0; k < 3; k++) {
          gs[k].setAttribute('transform', 'translate(0,' + (-(k * HUECO * ab) + 2 * HUECO * ab * 0).toFixed(2) + ')');
          gs[k].style.setProperty('--luz', e.luces[k].toFixed(3));
        }
        te.setAttribute('transform', 'translate(0,' + (-(3 * HUECO * ab + 0.8 * ab)).toFixed(2) + ')');
        caja = null;
      }
      function planta(x, y) {
        if (!g.classList.contains('es-visto')) return null;
        for (var k = 0; k < 3; k++) { var r = gs[k].getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return k; }
        void caja;
        return null;
      }
      function cielo3(c) { g.style.setProperty('--noche', String(lim((c.luz.noche - 0.3) / 0.5, 0, 1))); }
      return { el: g, pintar: pintar, planta: planta, cielo: cielo3 };
    }

    var api = {
      listo: listo,
      vista: function () { return el.dataset.vista; },
      estado: function () { return { s: sObj, sCam: sCam, obra: obra, sitio: sitioId, vista: el.dataset.vista, motivo: el.dataset.motivo, abre: abreCasa(sCam), portada: portada, encuadre: encuadre, baja: bajaActiva(),
        luz: cielo0 ? { az: cielo0.az, alt: cielo0.alt, directa: cielo0.directa, noche: cielo0.luz.noche, charco: cielo0.charco || 0, niebla: !!cielo0.niebla } : null, rotulos: Object.keys(R).filter(function (k) { return R[k].visto; }) }; },
      /** Para la prueba: dónde cae en pantalla el centro de la planta k (0–2) con la casa como esté. */
      _proyectarPlanta: function (k) {
        if (!vista || !datos) return null;
        var cs = datos.dec.casa; return vista.proyectar(cs.c[0], yPlanta(cs, k, abreCasa(sCam)), cs.c[1]);
      },
      destruir: function () {
        if (!vivo) return;
        vivo = false;
        quitar.forEach(function (f) { try { f(); } catch (e) { /* nada */ } });
        if (escena3d) { try { escena3d.destruir(); } catch (e) { /* nada */ } }
        if (planB) planB.destruir();
        el.classList.remove('mundo--montado', 'mundo--plano', 'mundo--planb-listo', 'mundo--3d-listo', 'mundo--noche', 'mundo--sobre');
        el.style.removeProperty('--mundo-fondo-a'); el.style.removeProperty('--mundo-fondo-b');
        delete el.dataset.vista; delete el.dataset.motivo; delete el.dataset.portada;
        el.innerHTML = respaldo;
      },
    };
    J.mundo.ultimo = api;
    return api;
  }

  /** Envolvente convexa (monótona de Andrew) de puntos [x, z]. */
  function envolvente(pts) {
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (pts.length < 3) return pts;
    var cruz = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); };
    var lo = [], hi = [];
    pts.forEach(function (p) { while (lo.length >= 2 && cruz(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    for (var i = pts.length - 1; i >= 0; i--) { var p = pts[i]; while (hi.length >= 2 && cruz(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    hi.pop(); lo.pop();
    return lo.concat(hi);
  }

  J.mundo = {
    montar: montar,
    // para las pruebas (node scripts/mundo-prueba.mjs): funciones puras
    _: { sol: sol, luna: luna, luz: luz, cielo: cielo, fraseCielo: fraseCielo, tapadoEn: tapadoEn, decodificar: decodificar, crearRail: crearRail,
      camaraDe: camaraDe, fachada: fachada, textosSitio: textosSitio, aLocalCon: aLocalCon, abreCasa: abreCasa, luzPlanta: luzPlanta,
      yPlanta: yPlanta, envolvente: envolvente, COL: COL, HUECO: HUECO, TAN: TAN, lim: lim, suave: suave, hexRGB: hexRGB,
      vestir: vestir, portadaDe: portadaDe, FOCO: FOCO },
  };
})();
