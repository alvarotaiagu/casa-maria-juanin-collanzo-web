// Vista previa POR SOFTWARE de la maqueta (agente Mundo 3D): marcha de rayos en Node sobre el relieve real y los
// edificios del Catastro, con la cámara y la luz de js/mundo.js (el raíl, baja(), cielo() y vestir()). Sin WebGL ni
// navegador: tarda un segundo y no gasta la CPU del PC como el Chrome sin ventana (regla de WEBS NEGOCIOS/CLAUDE.md).
// Sirve para ELEGIR encuadre y luz (qué tapa a qué, dónde cae la casa, cuánta sala se ve, qué contraste da la luz);
// NO es el aspecto final: la casa va en colores planos por caras, sin texturas, ventanas ni rótulos.
// Uso (desde e/):
//   node scripts/mundo-previa.mjs salida.png portada=sala encuadre=fachada hora=2026-12-01T22:30:00Z
//   node scripts/mundo-previa.mjs salida.png s=1 formato=390x844            (cualquier s del raíl; sin portada, la de hoy)
//   node scripts/mundo-previa.mjs salida.png portada=luna pose='{"az":300,"el":9,"d":400,"dy":40}'   (probar otra cámara)
// hora: instante ISO en UTC (en invierno, Madrid = UTC + 1). formato: ancho x alto de la pantalla (se pinta a `escala`,
// 0,375 de serie). El recuadro azul es la cartela del titular; el rojo, el puerto de San Isidro.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const E = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lee = (f) => fs.readFileSync(path.join(E, f), 'utf8');
const ctx = { console, Math, Date, JSON, Float32Array, Uint16Array, Int16Array, Uint32Array, Array, Object, String, Number, isFinite, parseInt, URL, URLSearchParams, Promise };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(lee('js/mundo.js'), ctx);
const M = ctx.Juanin.mundo._;
const esc = JSON.parse(lee('data/mundo-escena.json')), sit = JSON.parse(lee('data/mundo-sitios.json'));
const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const dec = M.decodificar(esc, ab(fs.readFileSync(path.join(E, esc.tablero.bin))), ab(fs.readFileSync(path.join(E, esc.detalle.bin))));
const cs = dec.casa, loc = M.aLocalCon(esc.origen), rail = M.crearRail(dec, sit), RAD = Math.PI / 180;

// ---- opciones (clave=valor)
const args = Object.fromEntries(process.argv.slice(3).map((a) => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)]; }));
const salida = process.argv[2];
if (!salida) { console.error('Uso: node scripts/mundo-previa.mjs salida.png [portada=sala|camara|luna] [encuadre=fachada|puerto] [hora=ISO] [s=0] [formato=1280x800] [escala=0.375] [pose=JSON]'); process.exit(2); }
const [PW, PH] = (args.formato || '1280x800').split('x').map(Number), escala = +(args.escala || 0.375);
const W = Math.round(PW * escala), H = Math.round(PH * escala), apais = PW >= PH;
const portada = M.portadaDe(args.portada), encuadre = args.encuadre === 'puerto' ? 'puerto' : 'fachada', s = +(args.s || 0);
const fecha = new Date(args.hora || Date.now());

// ---- la pose: la del raíl (con la cámara baja si hay portada) o una a mano
let pose = rail.pose(s, false, portada ? rail.baja(encuadre, apais) : null);
if (args.pose) { const o = JSON.parse(args.pose); pose = { t: [cs.c[0] + (o.dx || 0), cs.base + (o.dy || 0), cs.c[1] + (o.dz || 0)], d: o.d, az: o.az, el: o.el }; }

// ---- la luz: el cielo de ese instante, vestido como en mundo.js
const tapa = (alt, az) => M.tapadoEn(dec, cs.c[0], cs.c[1], cs.base + 4, alt, az);
const c = M.vestir(M.cielo(fecha, esc.origen.lat, esc.origen.lon), portada, tapa);
if (!c.fija) c.tapado = c.directa > 0 && tapa(c.alt, c.az);
const lin = (v) => v.map((x) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
const K_CIELO = 2.6, CHARCO = 13000, H_CHARCO = 110;                      // los de js/mundo/escena.js
const tap = c.tapado ? M.suave(3200, 700, pose.d) : 0;
const L = { I: c.alt > 0 ? c.directa * (1 - 0.9 * tap) : 0, col: lin(c.color), cielo: lin(c.luz.hc), suelo: lin(c.luz.hs), hemi: c.luz.hi * K_CIELO, fa: lin(c.luz.a), fb: lin(c.luz.b),
  propia: c.propia != null ? c.propia : 0.14 + 0.62 * M.lim(c.luz.noche, 0, 1) + 0.3 * tap, charco: CHARCO * (c.charco || 0), niebla: c.niebla ? [Math.max(250, pose.d * 2), Math.max(250, pose.d * 2) * 22] : null };
const dirL = [Math.sin(c.az * RAD) * Math.cos(c.alt * RAD), Math.sin(c.alt * RAD), -Math.cos(c.az * RAD) * Math.cos(c.alt * RAD)];

// ---- el terreno con los edificios (rejilla de 1 m dentro del detalle); la casa aparte (tipo 2)
const D = dec.D, T = dec.T, GW = Math.round(D.x1 - D.x0), GH = Math.round(D.z1 - D.z0);
const alt = new Float32Array(GW * GH).fill(-1e9), tipo = new Uint8Array(GW * GH);
function relleno(an, y1, tp) {
  let z0 = 1e9, z1 = -1e9; const n = an.length / 2;
  for (let i = 0; i < n; i++) { z0 = Math.min(z0, an[i * 2 + 1]); z1 = Math.max(z1, an[i * 2 + 1]); }
  for (let z = Math.ceil(z0); z <= z1; z++) {
    const xs = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, az = an[i * 2 + 1], bz = an[j * 2 + 1]; if ((az <= z && bz > z) || (bz <= z && az > z)) xs.push(an[i * 2] + (z - az) / (bz - az) * (an[j * 2] - an[i * 2])); }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k]); x <= xs[k + 1]; x++) {
      const gx = Math.round(x - D.x0), gz = Math.round(z - D.z0);
      if (gx >= 0 && gx < GW && gz >= 0 && gz < GH) { const o = gz * GW + gx; if (y1 > alt[o]) { alt[o] = y1; tipo[o] = tp; } }
    }
  }
}
const pueblo = portada ? 1 : M.suave(0.35, 0.9, s);                          // sin portada, Collanzo se levanta al bajar
if (pueblo > 0.5) { dec.edificios.forEach((e) => relleno(e.anillos[0], e.y1, 1)); relleno(Float32Array.from(cs.huella.flat()), cs.alero + 1.2, 2); }
let TP = 0;
function rej(G, x, z) { const h = G.h, gx = (x - G.x0) / G.paso, gz = (z - G.z0) / G.paso, ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz, o = iz * G.nx + ix; const a = h[o] + (h[o + 1] - h[o]) * fx, b = h[o + G.nx] + (h[o + G.nx + 1] - h[o + G.nx]) * fx; return a + (b - a) * fz; }
function altura(x, z) {
  TP = 0;
  if (x > D.x0 + 1 && x < D.x1 - 6 && z > D.z0 + 1 && z < D.z1 - 6) { let h = rej(D, x, z); const o = Math.round(z - D.z0) * GW + Math.round(x - D.x0); if (alt[o] > h) { h = alt[o]; TP = tipo[o]; } return h; }
  return rej(T, x, z);
}
const dentro = (x, z) => x > T.x0 + 1 && x < T.x1 - 61 && z > T.z0 + 1 && z < T.z1 - 61;
const enSombra = (x, y, z) => { for (let t = 2.5; t < 12000; t *= 1.07) { const px = x + dirL[0] * t, pz = z + dirL[2] * t; if (!dentro(px, pz)) return false; if (altura(px, pz) > y + dirL[1] * t + 0.6) return true; } return false; };

// ---- la cámara de escena.js: 30° en vertical (a lo ancho en vertical), lo mirado en el 60 % / 46 % (50 % / 40 %)
const cam = M.camaraDe(pose), e = cam.pos.slice(), tg = cam.mira;
const gmin = dec.alturaEn(e[0], e[2]) + Math.min(25, 6 + pose.d * 0.05); if (e[1] < gmin) e[1] = gmin;
let f = [tg[0] - e[0], tg[1] - e[1], tg[2] - e[2]]; const lf = Math.hypot(...f); f = f.map((v) => v / lf);
let r = [-f[2], 0, f[0]]; const lr = Math.hypot(...r); r = r.map((v) => v / lr);
const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
const K = (apais ? H / 2 : W / 2) / Math.tan(15 * RAD), A = apais ? [W * 0.6, H * 0.46] : [W * 0.5, H * 0.4];
const proy = (x, y, z) => { const d = [x - e[0], y - e[1], z - e[2]], zc = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (zc <= 0) return null; return [A[0] + (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / zc * K, A[1] - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / zc * K]; };

// ---- pintar
const srgb = (v) => { v = Math.max(0, Math.min(1, v)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); };
const hex = (h) => lin([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
const ESC = hex('#F3F0EA'), COLC = { teja: hex(M.COL.teja), galeria: hex(M.COL.galeria), crema: hex(M.COL.crema), alto: hex(M.COL.alto), lado: hex('#DCC9A8') }, CCH = hex('#FFC98A');
const frn = esc.casa.fachada.rumbo * RAD, nF = [Math.sin(frn), -Math.cos(frn)], eF = [-Math.cos(frn), -Math.sin(frn)];
const us = cs.huella.map((p) => p[0] * eF[0] + p[1] * eF[1]), u0 = Math.min(...us), u1 = Math.max(...us);
const px = Buffer.alloc(W * H * 3);
let nSala = 0, nCasa = 0;
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const a = (i + 0.5 - A[0]) / K, b = -(j + 0.5 - A[1]) / K;
  let dir = [f[0] + r[0] * a + u[0] * b, f[1] + r[1] * a + u[1] * b, f[2] + r[2] * a + u[2] * b]; const ld = Math.hypot(...dir); dir = dir.map((v) => v / ld);
  let hit = null, tp = 0;
  const tIni = e[1] > 1700 && dir[1] < 0 ? Math.max(2, (e[1] - 1700) / -dir[1]) : 2;
  let tAnt = tIni;
  for (let t = tIni; t < 60000; t += Math.max(t < 500 ? 0.8 : 2, t * 0.012)) {
    const x = e[0] + dir[0] * t, y = e[1] + dir[1] * t, z = e[2] + dir[2] * t;
    if (!dentro(x, z)) break;
    if (dir[1] > 0 && y > 1650) break;
    if (y <= altura(x, z)) {
      let p = tAnt, q = t;
      for (let k = 0; k < 12; k++) { const m = (p + q) / 2; if (e[1] + dir[1] * m <= altura(e[0] + dir[0] * m, e[2] + dir[2] * m)) q = m; else p = m; }
      const X = e[0] + dir[0] * q, Z = e[2] + dir[2] * q; altura(X, Z); tp = TP; hit = [X, e[1] + dir[1] * q, Z, q]; break;
    }
    tAnt = t;
  }
  let col;
  if (!hit) { nSala++; const g = Math.min(1, j / (H * 0.7)); col = [0, 1, 2].map((k) => L.fa[k] + (L.fb[k] - L.fa[k]) * g); }
  else {
    const [x, y, z, t] = hit, paso = tp ? 1 : Math.max(2.5, t * 0.004);
    let n;
    if (tp) { // edificio: tejado plano o pared (la normal, del gradiente de la rejilla)
      if (Math.abs(y - altura(x, z)) < 0.5) n = [0, 1, 0]; else { const gx = altura(x + 1.2, z) - altura(x - 1.2, z), gz = altura(x, z + 1.2) - altura(x, z - 1.2), l = Math.hypot(gx, gz) || 1; n = [-gx / l, 0, -gz / l]; }
    } else { const hx = altura(x + paso, z) - altura(x - paso, z), hz = altura(x, z + paso) - altura(x, z - paso); n = [-hx / (2 * paso), 1, -hz / (2 * paso)]; const ln = Math.hypot(...n); n = n.map((v) => v / ln); }
    const nl = Math.max(0, n[0] * dirL[0] + n[1] * dirL[1] + n[2] * dirL[2]);
    const som = L.I > 0 && nl > 0 && c.sombras && enSombra(x, y + 0.3, z) ? 0 : 1, w = 0.5 * n[1] + 0.5;
    let alb = ESC;
    if (tp === 2) { nCasa++; const U = (x * eF[0] + z * eF[1] - u0) / (u1 - u0);
      alb = y > cs.alero + 0.3 ? COLC.teja : U < 0.19 ? COLC.galeria : n[0] * nF[0] + n[2] * nF[1] > 0.5 ? ((y - cs.base) > 6 ? COLC.alto : COLC.crema) : COLC.lado; }
    // las curvas de nivel (cada 10 m cerca, cada 50 lejos), a ojo
    const eq = t < 2500 ? 10 : 50, cota = dec.alturaEn(x, z) + esc.origen.cota, frc = Math.abs((((cota / eq) % 1) + 1.5) % 1 - 0.5) * eq;
    const curva = tp === 0 && frc < Math.max(0.5, t * 0.0013) * Math.min(1, Math.hypot(n[0], n[2]) * 4) ? 0.78 : 1;
    let ch = 0;
    if (L.charco) { const hx2 = x - cs.c[0], hz2 = z - cs.c[1], hy = H_CHARCO - (y - cs.base), dd = hx2 * hx2 + hz2 * hz2 + hy * hy; ch = L.charco / dd * Math.max(0, (n[1] * hy - n[0] * hx2 - n[2] * hz2) / Math.sqrt(dd)); }
    col = [0, 1, 2].map((k) => alb[k] * (curva * ((L.suelo[k] * (1 - w) + L.cielo[k] * w) * L.hemi + L.col[k] * L.I * nl * som + CCH[k] * ch) / Math.PI + (tp === 2 ? L.propia : 0)));
    if (L.niebla) { const g = Math.max(0, Math.min(1, (t - L.niebla[0]) / (L.niebla[1] - L.niebla[0]))), gg = g * g * (3 - 2 * g); col = col.map((v, k) => v + (L.fa[k] - v) * gg); }
  }
  const q = (j * W + i) * 3; px[q] = srgb(col[0]); px[q + 1] = srgb(col[1]); px[q + 2] = srgb(col[2]);
}
// ---- marcas: el puerto (rojo) y la cartela del titular (azul; en vertical, la mitad de abajo)
const punto = (p, cl) => { if (!p) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = Math.round(p[0]) + dx, y = Math.round(p[1]) + dy; if (x >= 0 && x < W && y >= 0 && y < H && (Math.abs(dx) === 2 || Math.abs(dy) === 2)) { const q = (y * W + x) * 3; px[q] = cl[0]; px[q + 1] = cl[1]; px[q + 2] = cl[2]; } } };
const pu = sit.sitios.find((x) => x.id === 'puerto'), lp = loc(pu.lat, pu.lon), pPu = proy(lp[0], dec.alturaEn(lp[0], lp[1]), lp[1]);
punto(pPu, [255, 0, 0]);
if (s < 0.3) { const [X0, X1, Y0, Y1] = (apais ? [0.03, 0.47, 0.5, 0.89] : [0.04, 0.96, 0.53, 0.92]).map((v, k) => Math.round(v * (k < 2 ? W : H))); for (let x = X0; x <= X1; x++) for (const y of [Y0, Y1]) { const q = (y * W + x) * 3; px[q] = 32; px[q + 1] = 71; px[q + 2] = 129; } for (let y = Y0; y <= Y1; y++) for (const x of [X0, X1]) { const q = (y * W + x) * 3; px[q] = 32; px[q + 1] = 71; px[q + 2] = 129; } }
const caja = []; for (const v of cs.huella) for (const y of [cs.base, cs.alero + esc.casa.cumbrera]) caja.push(proy(v[0], y, v[1]));
const xs = caja.filter(Boolean).map((p) => p[0] / escala), ys = caja.filter(Boolean).map((p) => p[1] / escala);
console.log(JSON.stringify({ portada: portada || '(hoy)', encuadre: portada ? encuadre : null, s, pantalla: PW + 'x' + PH, pose: { t: pose.t.map((v) => +v.toFixed(1)), d: +pose.d.toFixed(1), az: +pose.az.toFixed(1), el: +pose.el.toFixed(1) },
  camaraSobreElTerreno: +(e[1] - dec.alturaEn(e[0], e[2])).toFixed(1), casaPx: xs.length ? { x: [Math.min(...xs), Math.max(...xs)].map(Math.round), y: [Math.min(...ys), Math.max(...ys)].map(Math.round), vistaPct: +(100 * nCasa / (W * H)).toFixed(2) } : null,
  puertoPx: pPu && pPu.map((v) => Math.round(v / escala)), salaPct: +(100 * nSala / (W * H)).toFixed(1), cielo: M.fraseCielo(c),
  luz: { az: +c.az.toFixed(0), alt: +c.alt.toFixed(0), directa: +L.I.toFixed(2), cielo: +L.hemi.toFixed(2), propia: +L.propia.toFixed(2), charco: L.charco, niebla: L.niebla, tapado: c.tapado } }));
// ---- PNG (sin dependencias)
const crcT = new Int32Array(256).map((_, n) => { let k = n; for (let i = 0; i < 8; i++) k = k & 1 ? 0xedb88320 ^ (k >>> 1) : k >>> 1; return k; });
const crc = (b) => { let k = -1; for (const v of b) k = crcT[(k ^ v) & 255] ^ (k >>> 8); return (k ^ -1) >>> 0; };
const trozo = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
const raw = Buffer.alloc((W * 3 + 1) * H); for (let j = 0; j < H; j++) px.copy(raw, j * (W * 3 + 1) + 1, j * W * 3, (j + 1) * W * 3);
fs.writeFileSync(salida, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', ih), trozo('IDAT', zlib.deflateSync(raw)), trozo('IEND', Buffer.alloc(0))]));
