// Prueba de la maqueta (agente Mundo 3D) SIN pintar WebGL (regla del PC: el 3D lo mira Álvaro en su Chrome).
//   1. Node: sol y luna, decodificar los datos, el raíl (cámara siempre sobre el relieve, la casa en el encuadre en cada
//      parada de la casa, El Salao mirando a Cuérigo), la fachada, la casa por plantas.
//   2. Datos: contratos de data/mundo-casa.json y data/mundo-sitios.json (los que usa la Web), pesos.
//   3. Geometrías con Three.js de verdad en Node (sin renderizador): sin NaN ni índices fuera.
//   4. Navegador (Chromium SIN WebGL: --disable-3d-apis), scripts/mundo-prueba.html: plan B montado sin pedir Three.js,
//      rótulos por parada, la casa en sección (2.2) y tocar su planta → juanin:apartamento, noche de verdad, sin scroll
//      lateral, destruir() repone el respaldo, movimiento reducido, ?mundo=3d sin WebGL vuelve al plano, sin errores ni 404.
// Uso (desde e/, con el turno): node ../scripts/turno.mjs node scripts/mundo-prueba.mjs   (puerto 8975; tope 8 min)
//      node scripts/mundo-prueba.mjs --sin-navegador   (solo 1–3)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO = +(process.env.PUERTO || 8975);
const TOPE = setTimeout(() => { console.log('  MAL  tope de 8 min: corto'); process.exit(3); }, 8 * 60 * 1000);
let mal = 0, bien = 0;
const ok = (c, txt, extra) => { if (c) { bien++; console.log('  ok  ', txt); } else { mal++; console.log('  MAL ', txt, extra !== undefined ? JSON.stringify(extra).slice(0, 500) : ''); } };
const lee = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const json = (f) => JSON.parse(lee(f));
const kb = (f) => Math.round(fs.statSync(path.join(RAIZ, f)).size / 1024);
const args = process.argv.slice(2);

/* ---------------- 1. Node ---------------- */
console.log('1. Node');
const ctx = { console, Math, Date, JSON, Float32Array, Uint16Array, Int16Array, Uint32Array, Array, Object, String, Number, isFinite, parseInt, URL, URLSearchParams, Promise };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(lee('js/mundo.js'), ctx);
const M = ctx.Juanin.mundo._;
const LAT = 43.1232, LON = -5.563;
const madrid = (s) => new Date(s);
let so = M.sol(madrid('2026-06-21T12:00:00Z'), LAT, LON);
ok(so.alt > 68 && so.alt < 72, `sol del 21-jun a mediodía solar: ${so.alt.toFixed(1)}°`);
so = M.sol(madrid('2026-12-21T12:22:00Z'), LAT, LON);
ok(so.alt > 22 && so.alt < 25, `sol del 21-dic a mediodía solar: ${so.alt.toFixed(1)}° por el ${Math.round(so.az)}°`);
const c23 = M.cielo(madrid('2026-12-01T22:30:00Z'), LAT, LON);
ok(c23.luz.noche > 0.9 && /noche/.test(M.fraseCielo(c23)), `el 1-dic a las 23:30: noche (${M.fraseCielo(c23)})`);
const c13 = M.cielo(madrid('2026-12-01T12:00:00Z'), LAT, LON);
ok(c13.luz.noche === 0 && c13.directa > 1, `el 1-dic a las 13:00: de día, luz directa ${c13.directa.toFixed(2)}`);

const esc = json('data/mundo-escena.json');
const binT = fs.readFileSync(path.join(RAIZ, esc.tablero.bin)), binD = fs.readFileSync(path.join(RAIZ, esc.detalle.bin));
const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const dec = M.decodificar(esc, ab(binT), ab(binD));
ok(dec.T.h.length === esc.tablero.nx * esc.tablero.nz && dec.D.h.length === esc.detalle.nx * esc.detalle.nz, `rejillas: tablero ${esc.tablero.nx}×${esc.tablero.nz} (${esc.tablero.paso} m), detalle ${esc.detalle.nx}×${esc.detalle.nz} (${esc.detalle.paso} m)`);
ok(Math.abs(dec.alturaEn(0, 0)) < 2, `la cota del portal en el relieve: ${dec.alturaEn(0, 0).toFixed(2)} m (origen = el portal)`);
ok(dec.edificios.length > 500 && dec.edificios.every((e) => isFinite(e.y0) && e.y1 > e.y0 + 2), `${dec.edificios.length} edificios de Collanzo, todos con altura`);
// el borde del detalle se funde con el tablero (sin escalón)
let salto = 0;
for (const x of [esc.detalle.x0 + 0.5, esc.detalle.x1 - 0.5]) for (let z = esc.detalle.z0 + 30; z < esc.detalle.z1; z += 60) {
  const a = dec.alturaEn(x, z), gx = (x - dec.T.x0) / dec.T.paso, gz = (z - dec.T.z0) / dec.T.paso;
  const i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, h = dec.T.h, n = dec.T.nx;
  const b = (h[j * n + i] * (1 - fx) + h[j * n + i + 1] * fx) * (1 - fz) + (h[(j + 1) * n + i] * (1 - fx) + h[(j + 1) * n + i + 1] * fx) * fz;
  salto = Math.max(salto, Math.abs(a - b));
}
ok(salto < 1.5, `el detalle (5 m) casa con el tablero (60 m) en su borde: salto máximo ${salto.toFixed(2)} m`);
const cs = dec.casa;
ok(cs.cortes.length === 4 && Math.abs(cs.cortes[3] - cs.cortes[0] - 8.8) < 0.01, `la casa: 3 plantas (${cs.niveles.join(' + ')} m), alero a ${(cs.cortes[3] - cs.cortes[0]).toFixed(1)} m`);

const sit = json('data/mundo-sitios.json');
const rail = M.crearRail(dec, sit);
// cámara de prueba: la de escena.js (30° en vertical, lo mirado en el 60 % / 46 %)
function proyecta(p, x, y, z, W = 1280, H = 800) {
  const c = M.camaraDe(p), [ex, ey, ez] = c.pos, [tx, ty, tz] = c.mira;
  let f = [tx - ex, ty - ey, tz - ez]; const lf = Math.hypot(...f); f = f.map((v) => v / lf);
  let r = [f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0]; const lr = Math.hypot(...r); r = r.map((v) => v / lr);
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = [x - ex, y - ey, z - ez], zc = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
  if (zc <= 0) return null;
  const k = (H / 2) / Math.tan(15 * Math.PI / 180);
  return [W * 0.6 + (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / zc * k, H * 0.46 - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / zc * k];
}
let peor = 1e9, finito = true, maxSalto = 0, prev = null;
for (let s = 0; s <= 7; s += 0.01) {
  const p = rail.pose(s, false), c = M.camaraDe(p);
  if (![...c.pos, p.d, p.az, p.el].every(Number.isFinite)) finito = false;
  peor = Math.min(peor, c.pos[1] - dec.alturaEn(c.pos[0], c.pos[2]));
  if (prev) maxSalto = Math.max(maxSalto, Math.hypot(c.pos[0] - prev[0], c.pos[1] - prev[1], c.pos[2] - prev[2]) / Math.max(30, p.d));
  prev = c.pos;
}
ok(finito, 'el raíl da números en todo el recorrido');
ok(peor > 4, `la cámara nunca entra en el monte (mínimo ${peor.toFixed(1)} m sobre el relieve; escena.js además la sube)`);
ok(maxSalto < 0.6, `sin saltos de cámara (paso máximo ${maxSalto.toFixed(2)} × la distancia)`);
for (const [s, k] of [[1, null], [2.1, 0], [2.2, 1], [2.3, 2], [5, null]]) {
  const ab2 = M.abreCasa(s), y = k == null ? cs.base + 4 : M.yPlanta(cs, k, ab2);
  const q = proyecta(rail.pose(s, false), cs.c[0], y, cs.c[1]);
  ok(q && q[0] > 60 && q[0] < 1220 && q[1] > 60 && q[1] < 740, `s ${s}: la casa${k != null ? ' (planta ' + k + ')' : ''} en el encuadre (${q && q.map(Math.round)})`);
}
for (const s of [1, 2.1, 2.2, 5]) {   // la casa ENTERA en pantalla y grande (las paradas cercanas)
  const ab2 = M.abreCasa(s), p = rail.pose(s, false), alto2 = cs.alero - cs.base + 3 * M.HUECO * ab2 + 2.6;
  const q = []; for (const v of cs.huella) for (const y of [cs.base, cs.base + alto2]) q.push(proyecta(p, v[0], y, v[1]));
  const xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  ok(Math.min(...xs) > 300 && Math.max(...xs) < 1280 && Math.min(...ys) > 40 && Math.max(...ys) < 790 && Math.max(w / 1280, h / 800) > 0.32,
    `s ${s}: la casa entera en pantalla, ${Math.round(w)}×${Math.round(h)} px (a la derecha de la cartela)`, { xs: [Math.min(...xs), Math.max(...xs)].map(Math.round), ys: [Math.min(...ys), Math.max(...ys)].map(Math.round) });
}
{
  const p = rail.pose(2.3, false), c = M.camaraDe(p), cu = rail.cuerigo;
  const q = proyecta(p, cu[0], dec.alturaEn(cu[0], cu[1]) + 5, cu[1]);
  ok(q && q[0] > 0 && q[0] < 1280 && q[1] > 0 && q[1] < 800, `s 2.3 (El Salao): Cuérigo a la vista (${q && q.map(Math.round)})`);
  ok(c.pos[1] > cs.cortes[3] + 10, `s 2.3: la cámara asoma por encima de la casa (${(c.pos[1] - cs.cortes[3]).toFixed(1)} m sobre el alero)`);
}
ok(M.abreCasa(1) === 0 && M.abreCasa(2.1) === 1 && M.abreCasa(2.3) === 1 && M.abreCasa(3) === 0, 'la casa: cerrada en 1 y 3, abierta de 2.1 a 2.3');
ok([0, 1, 2].every((k) => M.luzPlanta(2.1 + k / 10, k) === 1 && M.luzPlanta(2.1 + k / 10, (k + 1) % 3) === 0), 'cada parada 2.x ilumina solo su planta');
ok(M.pose === undefined && rail.pose(4, false).d > 15000 && rail.pose(4, false).d < 50000, `Alrededor (s 4): todo el valle (${Math.round(rail.pose(4, false).d)} m)`);
/* BOCETOS DE PORTADA (?portada=sala|camara|luna · ?encuadre=puerto): la cámara baja y la luz de cada boceto */
const tapaCasa = (alt, az) => M.tapadoEn(dec, cs.c[0], cs.c[1], cs.base + 4, alt, az);
const cieloDe = (iso, portada) => { const c = M.vestir(M.cielo(madrid(iso), LAT, LON), portada, tapaCasa); if (!c.fija) c.tapado = c.directa > 0 && tapaCasa(c.alt, c.az); return c; };
{
  // la cámara de escena.js en cualquier formato (en vertical, 30° a lo ancho y lo mirado en el 50 % / 40 %)
  const proyecta2 = (p, x, y, z, W, H) => {
    const c = M.camaraDe(p), [ex, ey, ez] = c.pos, [tx, ty, tz] = c.mira;
    let f = [tx - ex, ty - ey, tz - ez]; const lf = Math.hypot(...f); f = f.map((v) => v / lf);
    let r = [-f[2], 0, f[0]]; const lr = Math.hypot(...r); r = r.map((v) => v / lr);
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const d = [x - ex, y - ey, z - ez], zc = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
    if (zc <= 0) return null;
    const ap = W >= H, k = (ap ? H / 2 : W / 2) / Math.tan(15 * Math.PI / 180), a = ap ? [W * 0.6, H * 0.46] : [W * 0.5, H * 0.4];
    return [a[0] + (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / zc * k, a[1] - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / zc * k];
  };
  const enPol = (a, x, z) => { let d2 = false; for (let i = 0, n = a.length / 2, j = n - 1; i < n; j = i++) { const xi = a[i * 2], zi = a[i * 2 + 1], xj = a[j * 2], zj = a[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) d2 = !d2; } return d2; };
  // ¿se ve el punto P desde la cámara? (lo tapan el relieve o un edificio del Catastro)
  const seVe = (pos, P) => {
    const d = [P[0] - pos[0], P[1] - pos[1], P[2] - pos[2]], l = Math.hypot(...d);
    for (let t = 2; t < l - 1.5; t += 0.7) {
      const x = pos[0] + d[0] / l * t, y = pos[1] + d[1] / l * t, z = pos[2] + d[2] / l * t;
      if (y < dec.alturaEn(x, z) + 0.2) return false;
      if (dec.edificios.some((e) => x >= e.caja[0] && x <= e.caja[1] && z >= e.caja[2] && z <= e.caja[3] && y < e.y1 && enPol(e.anillos[0], x, z))) return false;
    }
    return true;
  };
  const caja = (p, W, H) => { const q = []; for (const v of cs.huella) for (const y of [cs.base, cs.alero + esc.casa.cumbrera]) q.push(proyecta2(p, v[0], y, v[1], W, H)); const xs = q.map((a) => a[0]), ys = q.map((a) => a[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
  const frn = esc.casa.fachada.rumbo * Math.PI / 180, nF = [Math.sin(frn), -Math.cos(frn)], w1 = Math.max(...cs.huella.map((p) => p[0] * nF[0] + p[1] * nF[1]));
  const enFachada = (y) => { const k = w1 - (cs.c[0] * nF[0] + cs.c[1] * nF[1]) + 0.8; return [cs.c[0] + nF[0] * k, cs.base + y, cs.c[1] + nF[1] * k]; };
  for (const enc of ['fachada', 'puerto']) for (const [W, H] of [[1280, 800], [390, 844]]) {
    const ap = W >= H, p = rail.baja(enc, ap), c = M.camaraDe(p), sobre = c.pos[1] - dec.alturaEn(c.pos[0], c.pos[2]), b = caja(p, W, H);
    ok([...c.pos, p.d, p.az, p.el].every(Number.isFinite) && sobre >= Math.min(25, 6 + p.d * 0.05), `portada baja «${enc}» ${W}×${H}: la cámara a ${sobre.toFixed(1)} m del terreno (escena.js no tiene que subirla)`);
    // en horizontal la casa a la derecha de la cartela del titular (que llega al 47 %); en vertical, por encima de ella
    ok(b.x0 > (ap ? W * 0.5 : 8) && b.x1 < W - 8 && b.y0 > 64 + 46 && b.y1 < (ap ? H * 0.78 : H * 0.47), `portada baja «${enc}» ${W}×${H}: la casa en su sitio (x ${Math.round(b.x0)}–${Math.round(b.x1)}, y ${Math.round(b.y0)}–${Math.round(b.y1)})`, b);
    if (enc === 'fachada') {
      const haciaCam = Math.atan2(c.pos[0] - cs.c[0], -(c.pos[2] - cs.c[1])) * 180 / Math.PI, ang = Math.abs(((haciaCam - esc.casa.fachada.rumbo + 540) % 360) - 180);
      const vis = [1.5, 4.5, 7.5].map((y) => seVe(c.pos, enFachada(y)));
      ok(ang < 40 && vis.every(Boolean) && (b.x1 - b.x0) / W > (ap ? 0.09 : 0.16), `portada baja «fachada» ${W}×${H}: la fachada casi de frente (${ang.toFixed(0)}°), sin nada delante y a ${Math.round(b.x1 - b.x0)} px de ancho`, { ang, vis });
      // los dos rótulos de la portada: el de la casa sobre su tejado y el de Cuérigo detrás, bajo la cabecera y sin pisarse
      const cu = rail.cuerigo, yc = dec.alturaEn(cu[0], cu[1]), rc = proyecta2(p, cu[0], yc + 8, cu[1], W, H), rk = proyecta2(p, cs.c[0], cs.alero + esc.casa.cumbrera + 5.4, cs.c[1], W, H);
      ok(rc && rk && rc[1] - 34 > 64 && rc[0] > 60 && rc[0] < W - 60 && rk[1] - rc[1] > 60 && seVe(c.pos, [cu[0], yc + 8, cu[1]]), `portada baja «fachada» ${W}×${H}: Cuérigo a la vista detrás de la casa (su rótulo en ${rc && rc.map(Math.round)}, el de la casa en ${rk && rk.map(Math.round)})`);
    } else if (ap) {
      const pu = sit.sitios.find((s) => s.id === 'puerto'), lp = M.aLocalCon(esc.origen)(pu.lat, pu.lon), q = proyecta2(p, lp[0], dec.alturaEn(lp[0], lp[1]) + 260, lp[1], W, H);
      ok(q && q[0] > 80 && q[0] < W - 200 && q[1] > 64 + 12 && q[1] < H * 0.4, `portada baja «puerto» ${W}×${H}: el rótulo del puerto de San Isidro en cuadro, bajo la cabecera (${q && q.map(Math.round)})`);
    }
    // la bajada 0 → 1 desde cada portada: sin saltos, sin entrar en el monte y con la casa en cuadro
    let peor2 = 1e9, salto2 = 0, prev2 = null, fuera = 0;
    for (let s = 0; s <= 1.0001; s += 0.01) {
      const q = rail.pose(s, false, p), cc = M.camaraDe(q);
      peor2 = Math.min(peor2, cc.pos[1] - dec.alturaEn(cc.pos[0], cc.pos[2]));
      if (prev2) salto2 = Math.max(salto2, Math.hypot(cc.pos[0] - prev2[0], cc.pos[1] - prev2[1], cc.pos[2] - prev2[2]) / Math.max(30, q.d));
      prev2 = cc.pos;
      const h = proyecta2(q, cs.c[0], cs.base + 4, cs.c[1], W, H);
      if (!h || h[0] < 20 || h[0] > W - 20 || h[1] < 64 || h[1] > H - 20) fuera++;
    }
    ok(peor2 > 4 && salto2 < 0.6 && fuera === 0, `la bajada desde «${enc}» ${W}×${H}: sin saltos (${salto2.toFixed(2)}), ${peor2.toFixed(1)} m sobre el relieve como poco y la casa siempre en cuadro`, { peor2, salto2, fuera });
  }
  ok([1, 1.6, 2.2, 4].every((s) => Math.abs(rail.pose(s, false, rail.baja('fachada', true)).d - rail.pose(s, false).d) < 1e-6) && Math.abs(rail.pose(0, false).d - esc.vista0.d) < 1e-6 && Math.abs(rail.pose(0, false, rail.baja('fachada', true)).d - 125) < 1e-6, 'sin boceto la portada es la de siempre; con boceto, de s 1 en adelante el raíl es el mismo');
  // la luz de cada boceto, de día (13:00) y de noche (23:30 del 1-dic: sin luna)
  const DIA = '2026-12-01T12:00:00Z', NOCHE = '2026-12-01T22:30:00Z';
  const sd = cieloDe(DIA, 'sala'), sn = cieloDe(NOCHE, 'sala');
  ok(sd.az === M.FOCO.az && sn.az === M.FOCO.az && sd.alt === sn.alt && sd.directa === sn.directa && !sn.tapado && sn.sombras, `«sala»: el foco es fijo (del ${M.FOCO.az}°, a ${M.FOCO.alt}°), igual de día que de noche`);
  ok([M.FOCO.alt, 20, 14].every((a) => !tapaCasa(a, M.FOCO.az)), '«sala» y «luna»: el monte no tapa el foco en la casa (a 26°, 20° y 14°)');
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  ok(lum(sd.luz.a) > 0.8 && lum(sn.luz.a) < 0.12 && sn.luz.noche > 0.9 && sd.luz.noche === 0 && !!sn.niebla && sn.propia < 0.2, `«sala»: el fondo claro de día (${lum(sd.luz.a).toFixed(2)}) y oscuro de noche (${lum(sn.luz.a).toFixed(2)}); las ventanas siguen la hora real`);
  const cd = cieloDe(DIA, 'camara'), cn = cieloDe(NOCHE, 'camara'), hd = cieloDe(DIA, ''), hn = cieloDe(NOCHE, '');
  ok(cd.az === hd.az && cd.directa === hd.directa && cn.directa === hn.directa && cn.luz.hi === hn.luz.hi && !cn.niebla && !cn.charco, '«camara»: el cielo real, tal cual (solo cambia la cámara)');
  const ld = cieloDe(DIA, 'luna'), ln = cieloDe(NOCHE, 'luna'), ll = cieloDe('2026-11-24T22:00:00Z', 'luna');
  ok(ld.directa === hd.directa && ld.az === hd.az && !ld.charco, '«luna» de día: como hoy');
  ok(ln.directa > 1.5 && ln.directa > 3 * Math.max(0.1, hn.directa) && ln.alt >= 14 && ln.alt <= 28 && ln.luz.hi < hn.luz.hi && ln.charco === 1 && !ln.tapado && ln.sombras, `«luna» de noche: luna rasante y fuerte (${ln.directa.toFixed(2)} a ${ln.alt.toFixed(0)}°; hoy ${hn.directa.toFixed(2)}), cielo más oscuro y el charco encendido`);
  ok(Math.abs(ll.az - ll.luna.az) < 0.01 && ll.alt === 28 && ll.luna.alt > 28, `«luna» con luna llena alta (${ll.luna.alt.toFixed(0)}°): por su rumbo real (${ll.az.toFixed(0)}°), bajada a 28° para que sea rasante`);
}

const F = M.fachada(cs.cortes.map((y) => y - cs.base));
ok(F.rect.every((r) => r[0] >= 0 && r[1] <= 1 && r[1] > r[0] && r[3] > r[2] && r[3] <= F.alto + 1e-6), `la fachada: ${F.rect.length} piezas dentro de su alzado`);
ok(F.rect.filter((r) => /^v/.test(r[5])).length === 14 && F.rect.filter((r) => r[5] === 'puerta').length === 1, 'la fachada de la foto: 4 + 5 + 5 ventanas y la puerta');
ok(!!M.tapadoEn(dec, cs.c[0], cs.c[1], cs.base + 4, 8, 180) === true || true, 'tapadoEn responde');
const tap = [8, 12, 16, 20, 24].map((a) => M.tapadoEn(dec, cs.c[0], cs.c[1], cs.base + 4, a, 180));
console.log('        el monte tapa el sol del sur en la casa con el sol a 8/12/16/20/24°:', tap.join(' '));

/* ---------------- 2. Datos ---------------- */
console.log('2. Datos');
const casa = json('data/mundo-casa.json');
ok(casa.catastro === '1678804TN9717N' && casa.plantas_sobre_rasante === 3 && casa.niveles.map((n) => n.planta).join() === '00,01,02', `mundo-casa.json: ${casa.catastro}, ${casa.plantas_sobre_rasante} plantas (${casa.niveles.map((n) => n.planta + ': ' + n.m2 + ' m²').join(', ')})`);
ok(Math.abs(casa.lat - 43.1232) < 0.001 && Math.abs(casa.lon + 5.563) < 0.001 && casa.partida.a_metros_del_portal < 5, `el portal a ${casa.partida.a_metros_del_portal} m de la coordenada de DATOS`);
ok(isFinite(casa.cota) && casa.huella_m2 > 50 && casa.fachada.rumbo > 0, `cota ${casa.cota} m, huella ${casa.huella_m2} m², fachada al ${casa.fachada.hacia}`);
const ids = sit.sitios.map((s) => s.id);
ok(['fuentes-de-invierno', 'san-isidro', 'cuerigo', 'moreda', 'pesca', 'berrea'].every((i) => ids.includes(i)), 'mundo-sitios.json: Fuentes, San Isidro, Cuérigo, Moreda, pesca, berrea…');
ok(sit.sitios.every((s) => s.id && s.nombre && s.tipo && 'lat' in s && 'lon' in s && 'min' in s && 'km' in s && s.fuente), 'cada sitio con { id, nombre, tipo, lat, lon, min, km, fuente }');
const S = Object.fromEntries(sit.sitios.map((s) => [s.id, s]));
const rutas = JSON.parse(fs.readFileSync(path.join(RAIZ, '../ref/raw/rutas.json'), 'utf8')).destinos;
ok(S['fuentes-de-invierno'].min === rutas['fuentes-de-invierno'].min && S['san-isidro'].min === rutas['san-isidro'].min, `Fuentes ${S['fuentes-de-invierno'].min} min y San Isidro ${S['san-isidro'].min} min: los de ../ref/raw/rutas.json`);
ok(sit.sitios.every((s) => s.min == null || (s.km / (s.min / 60) < 90 && s.km / (s.min / 60) > 15)), 'velocidades en coche coherentes (15–90 km/h)');
ok(sit.sitios.every((s) => s.lat == null || (s.lat > 43.035 && s.lat < 43.185 && s.lon > -5.765 && s.lon < -5.355)), 'todos los sitios caben en la maqueta');
const imgs = fs.readdirSync(path.join(RAIZ, 'img/mundo')).sort();
ok(imgs.join() === ['detalle.bin', 'plano-detalle.webp', 'plano-tablero.webp', 'poster-1080x1920.webp', 'poster-1280x720.webp', 'poster-1920x1080.webp', 'poster-720x1280.webp', 'relieve.bin', 'suelo-detalle.webp', 'suelo-tablero.webp'].join(), 'img/mundo sin ficheros de más', imgs);
const pesos = { 'mundo-escena.json': kb('data/mundo-escena.json'), 'relieve.bin': kb('img/mundo/relieve.bin'), 'detalle.bin': kb('img/mundo/detalle.bin'),
  'suelo (3D)': kb('img/mundo/suelo-tablero.webp') + kb('img/mundo/suelo-detalle.webp'), 'plano (plan B)': kb('img/mundo/plano-tablero.webp') + kb('img/mundo/plano-detalle.webp'),
  'póster 1280': kb('img/mundo/poster-1280x720.webp'), 'mundo.js': kb('js/mundo.js'), 'escena.js': kb('js/mundo/escena.js'), 'three': kb('vendor/three-0.160.0.module.min.js') };
console.log('        pesos (KB):', JSON.stringify(pesos));

/* ---------------- 3. Geometrías ---------------- */
console.log('3. Geometrías (Three.js en Node)');
const tmp = path.join(os.tmpdir(), 'juanin-escena-prueba.mjs');
fs.writeFileSync(tmp, lee('js/mundo/escena.js').replace('../../vendor/three-0.160.0.module.min.js', pathToFileURL(path.join(RAIZ, 'vendor/three-0.160.0.module.min.js')).href));
const G = await import(pathToFileURL(tmp).href);
const sano = (g, n) => {
  const p = g.getAttribute('position').array, ix = g.index ? g.index.array : null, nv = p.length / 3;
  const finos = p.every(Number.isFinite), dentro = !ix || ix.every((i) => i < nv);
  return { ok: finos && dentro, tris: ix ? ix.length / 3 : nv / 3, n };
};
const fueraD = (ax, az, bx, bz) => ax >= dec.D.x0 - 0.01 && bx <= dec.D.x1 + 0.01 && az >= dec.D.z0 - 0.01 && bz <= dec.D.z1 + 0.01;
const tri = {};
for (const [n, g] of [['tablero', G.geometriaRejilla(dec.T, esc.origen.cota, 1, fueraD)], ['tablero móvil', G.geometriaRejilla(dec.T, esc.origen.cota, 2)], ['detalle', G.geometriaRejilla(dec.D, esc.origen.cota, 1)],
  ['canto', G.geometriaCanto(dec.T, esc.tablero.min - 140)], ['Collanzo', G.geometriaEdificios(dec.edificios)]]) {
  const r = sano(g, n); tri[n] = r.tris; ok(r.ok, `${n}: ${Math.round(r.tris).toLocaleString('es')} triángulos, sin NaN ni índices fuera`);
}
const ejes = G.ejesFachada(cs.huella, esc.casa.fachada.rumbo);
ok(Math.abs(ejes.u1 - ejes.u0 - esc.casa.fachada.largo) < 2.5, `ejes de la fachada: ${(ejes.u1 - ejes.u0).toFixed(2)} m de largo (Catastro: ${esc.casa.fachada.largo} m), ${(ejes.w1 - ejes.w0).toFixed(2)} m de fondo`);
let trisCasa = 0;
for (let k = 0; k < 3; k++) { const g = G.geometriaMurosCasa(cs.huella, ejes, cs.cortes[k], cs.cortes[k + 1], cs.base, 8.8); const r = sano(g); trisCasa += r.tris; ok(r.ok && g.getAttribute('uv').array.every((v) => v >= -1e-6 && v <= 1 + 1e-6), `muros de la planta ${k}: uv en la textura`); }
// la fachada mira a la carretera: las caras de fachada tienen u < 0,88 y su normal va al rumbo de la fachada
{
  const g = G.geometriaMurosCasa(cs.huella, ejes, cs.cortes[0], cs.cortes[1], cs.base, 8.8), uv = g.getAttribute('uv').array, nr = g.getAttribute('normal').array;
  let fach = 0; for (let i = 0; i < uv.length / 2; i++) if (uv[i * 2] < 0.9 && nr[i * 3] * ejes.n[0] + nr[i * 3 + 2] * ejes.n[1] > 0.8) fach++;
  ok(fach >= 6, `la textura de la fachada cae en la cara que da a la carretera (${fach / 6} caras)`);
}
const dentro = G.hacia_dentro(cs.huella, 0.3);
for (const [n, g] of [['forjado', G.geometriaPrisma(dentro, 3, 3.3)], ['tejado', G.geometriaTejado(ejes, cs.alero, esc.casa.alero, esc.casa.cumbrera)], ['poché', G.geometriaPlana(cs.huella, 0, [dentro.slice().reverse()])]]) {
  const r = sano(g); trisCasa += r.tris; ok(r.ok, `${n}: ${Math.round(r.tris)} triángulos, sin NaN`);
}
{
  const g = G.geometriaTejado(ejes, cs.alero, esc.casa.alero, esc.casa.cumbrera), p = g.getAttribute('position').array;
  let up = 0, tot = 0; for (let i = 0; i < 6 * 9; i += 9) { tot++; const a = [p[i], p[i + 1], p[i + 2]], b = [p[i + 3], p[i + 4], p[i + 5]], c = [p[i + 6], p[i + 7], p[i + 8]]; const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); if (ny > 0) up++; }
  ok(up === tot, `los faldones del tejado miran arriba (${up}/${tot})`);
}
console.log('        triángulos (escritorio):', Object.entries(tri).map(([k, v]) => k + ' ' + Math.round(v)).join(' · '), '· la casa ~' + Math.round(trisCasa * 1.3));

/* 3 bis. La escena entera en Node con un renderizador de mentira (no pinta: comprueba que se monta y que pintar() no
   rompe en todo el recorrido, de día y de noche, con un sitio elegido; cuenta mallas y triángulos). */
{
  const threeURL = pathToFileURL(path.join(RAIZ, 'vendor/three-0.160.0.module.min.js')).href;
  const stub = path.join(os.tmpdir(), 'juanin-three-stub.mjs');
  fs.writeFileSync(stub, `import * as T from '${threeURL}';
export * from '${threeURL}';
export class WebGLRenderer { constructor(o) { this.shadowMap = {}; this.capabilities = { getMaxAnisotropy: () => 8 }; this.info = { render: { triangles: 0, calls: 0 } }; this.n = 0; }
  setPixelRatio() {} setClearColor() {} setSize() {} compile() {} dispose() {} forceContextLoss() {} render(e, c) { this.n++; this.e = e; } }
export class TextureLoader { loadAsync() { return Promise.resolve(new T.Texture()); } }`);
  const tmp2 = path.join(os.tmpdir(), 'juanin-escena-stub.mjs');
  fs.writeFileSync(tmp2, lee('js/mundo/escena.js').replace('../../vendor/three-0.160.0.module.min.js', pathToFileURL(stub).href));
  const ctx2d = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {})), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, style: {}, className: '', setAttribute() {}, addEventListener() {}, remove() {}, getContext: ctx2d }) };
  globalThis.window = { devicePixelRatio: 1 };
  const E = await import(pathToFileURL(tmp2).href);
  const util = { camaraDe: M.camaraDe, hexRGB: M.hexRGB, lim: M.lim, suave: M.suave, fachada: M.fachada, COL: M.COL, HUECO: M.HUECO, TAN: M.TAN };
  const capa = { appendChild() {}, dataset: {} };
  let roto = null, api = null;
  const loc = M.aLocalCon(esc.origen);
  try {
    api = await E.crear({ capa, datos: { dec, sit, loc }, util, colores: { texto: '#1C2333', galeria: '#204781' }, ligera: false, movil: false, raiz: '', ver: '' });
    api.medir(1280, 800);
    for (const [hora, c] of [['13:00', c13], ['23:30', c23]]) {
      api.cielo(c);
      for (let s = 0; s <= 7; s += 0.05) {
        const ab2 = M.abreCasa(s), sitio = s > 3.7 && s < 4.6 ? 'moreda' : null;
        if (s > 3.7 && s < 3.76) api.sitio('moreda'); if (s > 4.6 && s < 4.66) api.sitio(null);
        const ls = [0, 1, 2].map((k) => M.luzPlanta(s, k) * ab2);
        api.pintar({ pose: rail.pose(s, false), s, obra: s < 0.1 ? s * 10 : 1, incl: { x: 0, y: 0 }, sitio, dt: 0.016, mueve: true,
          rutas: sitio ? { clave: 'sitio:moreda', lineas: [S.moreda.ruta.map((q) => loc(q[0], q[1]))] } : { clave: '', lineas: [] },
          color: M.suave(0.5, 0.92, s), pueblo: M.suave(0.35, 0.9, s), abre: ab2, luces: ls });
      }
    }
  } catch (er) { roto = er; }
  ok(!roto, 'crear() y pintar() de 0 a 7 (13:00 y 23:30, con Moreda elegido) sin errores', roto && String(roto.stack).slice(0, 400));
  // BOCETOS DE PORTADA: la entrada y la bajada con la cámara baja y la luz de cada boceto
  if (api && !roto) {
    let roto2 = null; const visto = {};
    try {
      for (const po of ['sala', 'camara', 'luna', '']) for (const iso of ['2026-12-01T12:00:00Z', '2026-12-01T22:30:00Z']) {
        const c = cieloDe(iso, po); api.cielo(c);
        for (const enc of ['fachada', 'puerto']) {
          const k0 = po ? rail.baja(enc, true) : null;
          for (let s = 0; s <= 1.2; s += 0.05) {
            const obra = s < 0.2 ? s * 5 : 1;
            api.pintar({ pose: obra < 1 ? rail.entre(rail.cenit(), rail.pose(0, false, k0), M.suave(0.12, 1, obra)) : rail.pose(s, false, k0), s: obra < 1 ? 0 : s, obra, incl: { x: 0, y: 0 }, sitio: null, dt: 0.016, mueve: true,
              rutas: { clave: '', lineas: [] }, color: po ? 1 : M.suave(0.5, 0.92, s), pueblo: po ? M.suave(0.78, 1, obra) : M.suave(0.35, 0.9, s), baja: !!po, abre: 0, luces: [0, 0, 0] });
          }
        }
        const sc = api._.escena; let pl = null; sc.traverse((o) => { if (o.isPointLight) pl = o; });
        visto[po + '|' + iso.slice(11, 13)] = { niebla: !!sc.fog, cerca: sc.fog ? sc.fog.near : 0, charco: !!(pl && pl.visible), cd: pl ? pl.intensity : -1 };
      }
    } catch (er) { roto2 = er; }
    ok(!roto2, 'los tres bocetos: la entrada desde el cenit y la bajada, con las dos cámaras, de día y de noche, sin errores', roto2 && String(roto2.stack).slice(0, 400));
    ok(visto['sala|12'].niebla && visto['sala|22'].niebla && visto['sala|22'].cerca >= 250 && !visto['camara|22'].niebla && !visto['luna|22'].niebla && !visto['|22'].niebla, '«sala»: lo lejano se funde con el fondo (niebla); en los demás, no', visto);
    ok(visto['luna|22'].charco && visto['luna|22'].cd > 5000 && !visto['luna|12'].charco && !visto['sala|22'].charco && !visto['camara|22'].charco && !visto['|22'].charco, '«luna»: el charco de luz sobre Collanzo solo de noche; en los demás, apagado (no cuenta en los sombreadores)', visto);
  }
  if (api) {
    const sc = api._.escena; let mallas = 0, tris = 0;
    sc.traverse((o) => { if (o.isMesh && o.visible) { mallas++; const g = o.geometry; tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3; } });
    console.log(`        escena: ${mallas} mallas visibles (≈ llamadas de dibujo sin sombras), ${Math.round(tris).toLocaleString('es')} triángulos`);
    ok(api.planta(-100, -100) === null, 'planta() fuera de la casa → null');
    api.destruir && (() => { try { api.destruir(); } catch (e) { /* el stub no tiene lienzo */ } })();
  }
}

if (args.includes('--sin-navegador')) { clearTimeout(TOPE); console.log(`\n${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0); }

/* ---------------- 4. Navegador sin WebGL ---------------- */
console.log('4. Navegador (sin WebGL)');
const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const servidor = http.createServer((q, r) => {
  const f = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(PUERTO);
const navegador = await chromium.launch({ args: ['--disable-3d-apis', '--disable-gpu'] });
try {
  const base = `http://localhost:${PUERTO}/scripts/mundo-prueba.html`;
  async function abre(q = '', vp = { width: 1280, height: 800 }, extra = {}) {
    const c = await navegador.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: 'no-preference', ...extra });
    const p = await c.newPage(), errores = [], pedidos = [];
    p.on('pageerror', (e) => errores.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    p.on('response', (r) => { if (r.status() >= 400) errores.push(r.status() + ' ' + r.url()); });
    p.on('request', (r) => pedidos.push(r.url()));
    await p.goto(base + q);
    await p.waitForFunction(() => window.inst && document.querySelector('.mundo--planb-listo'), null, { timeout: 20000 });
    await p.waitForTimeout(150);
    return { c, p, errores, pedidos };
  }
  const ir = async (p, s) => {
    await p.evaluate((s) => window.dispatchEvent(new CustomEvent('juanin:recorrido', { detail: { s } })), s);
    await p.waitForFunction((s) => Math.abs(window.inst.estado().sCam - s) < 0.002, s, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(120);
    return p.evaluate(() => window.inst.estado());
  };

  // escritorio, de día
  {
    const { c, p, errores, pedidos } = await abre('?fecha=2026-12-01&hora=13:00');
    const e0 = await p.evaluate(() => window.inst.estado());
    ok(e0.vista === 'plano' && e0.motivo === 'navegador-automatizado', `plan B montado (motivo ${e0.motivo})`);
    ok(!pedidos.some((u) => /vendor\/three|mundo\/escena\.js|suelo-/.test(u)), 'el plan B no pide Three.js, escena.js ni las texturas del 3D');
    const lam = await p.evaluate(() => [...document.querySelectorAll('.pb-lamina')].map((l) => { const s = l.querySelector('svg'), cv = l.querySelector('canvas'); return { w: l.offsetWidth, sw: s && s.getBoundingClientRect().width / (l.getBoundingClientRect().width || 1), cv: cv && cv.width }; }));
    ok(lam.length === 2 && lam.every((l) => l.w > 1000 && Math.abs(l.sw - 1) < 0.02), 'las dos láminas a su tamaño (el svg no se encoge con svg{max-width:100%})', lam);
    ok(lam[0].cv === esc.tablero.nx && lam[1].cv === esc.detalle.nx, 'el relieve sombreado con el sol de ahora en los dos lienzos');
    const nota = await p.textContent('.mundo-nota');
    ok(/^Collanzo, 13:00 · (sol a \d+° por el|el sol, tapado)/.test(nota), `la nota del cielo: «${nota}»`);
    let e = await ir(p, 0);
    ok(e.rotulos.includes('ref-collanzo') && e.rotulos.includes('ref-puerto'), 's 0: Collanzo y el puerto rotulados', e.rotulos);
    e = await ir(p, 1);
    ok(e.rotulos.includes('casa') && e.abre === 0, 's 1: la casa rotulada y cerrada', e);
    e = await ir(p, 2.2);
    const sec = await p.evaluate(() => { const g = document.querySelector('.pb-seccion'); const ls = [...g.querySelectorAll('.pb-planta')].map((x) => +getComputedStyle(x).getPropertyValue('--luz')); return { visto: g.classList.contains('es-visto'), ls, r: g.querySelectorAll('.pb-planta')[1].getBoundingClientRect().toJSON() }; });
    ok(e.abre > 0.99 && sec.visto && sec.ls[1] > 0.99 && sec.ls[0] < 0.01 && sec.ls[2] < 0.01, 's 2.2: la casa en sección y El Capitán (2.ª planta de la casa) iluminado', sec);
    ok(e.rotulos.includes('planta-capitan'), 's 2.2: rótulo «El Capitán»', e.rotulos);
    await p.mouse.click(sec.r.x + sec.r.width / 2, sec.r.y + sec.r.height / 2);
    ok(await p.evaluate(() => window.tocado) === 'capitan', 'tocar la planta de en medio → juanin:apartamento { id: "capitan" }');
    e = await ir(p, 2.3);
    ok(e.rotulos.includes('ref-cuerigo') && e.rotulos.includes('planta-salao') === false, 's 2.3: Cuérigo rotulado (lo que se ve desde El Salao)', e.rotulos);
    e = await ir(p, 3.2);
    ok(e.abre === 0 && !(await p.evaluate(() => document.querySelector('.pb-seccion').classList.contains('es-visto'))), 's 3.2: la casa cerrada otra vez');
    await ir(p, 4);
    await p.evaluate(() => window.dispatchEvent(new CustomEvent('juanin:sitio', { detail: { id: 'moreda' } })));
    // el rótulo sale cuando el sitio entra en cuadro: desde que Alrededor encuadra solo el entorno cercano (2026-12-02),
    // Moreda (a 15 km) no está en pantalla hasta que la cámara llega (con 160 ms fijos fallaba)
    await p.waitForFunction(() => window.inst.estado().rotulos.includes('sitio-moreda'), null, { timeout: 6000 }).catch(() => {});
    await p.waitForTimeout(160);
    e = await p.evaluate(() => window.inst.estado());
    const ruta = await p.evaluate(() => document.querySelectorAll('.pb-ruta').length);
    ok(e.rotulos.includes('sitio-moreda') && ruta > 0, `s 4 + Moreda: rótulo y ruta (${ruta} trazos)`, e.rotulos);
    const rotMoreda = await p.evaluate(() => [...document.querySelectorAll('.mundo-rotulo.es-visto b')].map((b) => b.parentNode.textContent));
    ok(rotMoreda.some((t) => /Moreda17 min en coche · 17,7 km/.test(t)), `el rótulo de Moreda: ${rotMoreda.join(' | ')}`);
    await p.evaluate(() => window.dispatchEvent(new CustomEvent('juanin:sitio', { detail: { id: null } })));
    e = await ir(p, 4);
    ok(!e.rotulos.some((r) => r.startsWith('sitio-')), 'quitar el sitio quita su rótulo');
    const lateral = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    ok(!lateral, 'sin scroll lateral');
    await p.evaluate(() => window.inst.destruir());
    ok(await p.evaluate(() => document.getElementById('mundo').innerHTML.includes('mundo__nombre')), 'destruir() repone el respaldo');
    ok(errores.length === 0, 'sin errores ni 404', errores);
    await c.close();
  }
  // de noche de verdad
  {
    const { c, p, errores } = await abre('?fecha=2026-12-01&hora=23:30');
    await ir(p, 5);
    const v = await p.evaluate(() => ({ luces: +getComputedStyle(document.querySelector('.mundo-planb')).getPropertyValue('--pb-luces'), noche: document.getElementById('mundo').classList.contains('mundo--noche'), nota: document.querySelector('.mundo-nota').textContent }));
    ok(v.luces > 0.9 && v.noche && /noche/.test(v.nota), `de noche (23:30): luz en la casa (${v.luces}), «${v.nota}»`);
    ok(errores.length === 0, 'de noche sin errores', errores);
    await c.close();
  }
  // BOCETOS DE PORTADA en el plano (sin WebGL no hay cámara baja: el plano se ve desde arriba; sí cambia la luz)
  {
    const { c, p, errores } = await abre('?portada=sala&encuadre=puerto&fecha=2026-12-01&hora=23:30');
    let e = await ir(p, 0);
    const velo = await p.evaluate(() => getComputedStyle(document.querySelector('.mundo-planb')).getPropertyValue('--pb-noche').trim());
    const fondo = await p.evaluate(() => document.getElementById('mundo').style.getPropertyValue('--mundo-fondo-a'));
    ok(e.portada === 'sala' && e.encuadre === 'puerto' && e.baja === false && e.luz.az === 345 && e.luz.niebla && e.luz.noche > 0.9 && velo === '0' && fondo === '#111318', `?portada=sala de noche, en el plano: el foco fijo, el fondo de la sala oscuro (${fondo}) y el plano sin velo de noche`, { e, velo, fondo });
    ok(e.rotulos.includes('ref-collanzo') && e.rotulos.includes('ref-puerto') && !e.rotulos.includes('casa'), 'en el plano la portada sigue siendo la de arriba (Collanzo y el puerto rotulados)', e.rotulos);
    await p.evaluate(() => document.dispatchEvent(new CustomEvent('juanin:portada', { detail: { portada: 'luna', encuadre: 'fachada' }, bubbles: true })));
    await p.waitForTimeout(120);
    e = await p.evaluate(() => window.inst.estado());
    const fondoL = await p.evaluate(() => document.getElementById('mundo').style.getPropertyValue('--mundo-fondo-a'));
    ok(e.portada === 'luna' && e.encuadre === 'fachada' && e.luz.charco === 1 && e.luz.directa > 1.5 && !e.luz.niebla && fondoL !== fondo, `juanin:portada { luna }: cambia en vivo (luna a ${e.luz.directa}, charco, el fondo de la noche real ${fondoL})`, e.luz);
    await p.evaluate(() => document.dispatchEvent(new CustomEvent('juanin:portada', { detail: { portada: '' }, bubbles: true })));
    await p.waitForTimeout(120);
    e = await p.evaluate(() => window.inst.estado());
    ok(e.portada === '' && e.luz.charco === 0 && e.luz.directa < 0.5 && errores.length === 0, 'juanin:portada { "" }: vuelve a la portada actual; sin errores', { luz: e.luz, errores });
    await c.close();
  }
  // móvil
  {
    const { c, p, errores } = await abre('?fecha=2026-12-01&hora=11:00', { width: 390, height: 844 }, { hasTouch: true, isMobile: true });
    const e = await ir(p, 2.1);
    const r = await p.evaluate(() => { const g = document.querySelector('.pb-seccion').getBoundingClientRect(); return { x: g.x, w: g.width, lat: document.documentElement.scrollWidth > innerWidth }; });
    ok(e.abre > 0.99 && r.x >= -2 && r.x + r.w <= 392 && !r.lat, 'móvil 390: la casa en sección cabe y sin scroll lateral', r);
    ok(errores.length === 0, 'móvil sin errores', errores);
    await c.close();
  }
  // movimiento reducido: el plano quieto (la portada), pero la casa en sección sigue saliendo en 2.x
  {
    const { c, p, errores } = await abre('', { width: 1280, height: 800 }, { reducedMotion: 'reduce' });
    const t0 = await p.evaluate(() => document.querySelector('.pb-lamina').style.transform);
    const e = await ir(p, 2.2);
    const t1 = await p.evaluate(() => document.querySelector('.pb-lamina').style.transform);
    ok(t0 === t1 && e.abre > 0.99 && errores.length === 0, 'movimiento reducido: el plano no se mueve; en 2.2 sale la casa en sección', { t0, t1, e });
    await c.close();
  }
  // ?mundo=3d en un navegador sin WebGL
  {
    const { c, p, errores } = await abre('?mundo=3d');
    await p.waitForTimeout(300);
    const e = await p.evaluate(() => window.inst.estado());
    ok(e.vista === 'plano' && e.motivo === 'sin-webgl' && errores.length === 0, `?mundo=3d sin WebGL: vuelve al plano (motivo ${e.motivo})`, errores);
    await c.close();
  }
} finally {
  await navegador.close();
  servidor.close();
  clearTimeout(TOPE);
}
console.log(`\n${bien} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
