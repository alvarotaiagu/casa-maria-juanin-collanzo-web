/* ------------------------------------------------------------------
   Casa María Juanín · E · la maqueta en 3D (agente Mundo 3D). La carga js/mundo.js con import() solo si el aparato pasa
   la prueba; aquí no hay bucle propio: mundo.js llama a pintar() cuando algo cambia (cámara, obra, sol, gesto).

   - El tablero: el Alto Aller de Moreda al puerto de San Isidro (MDT25 a 60 m; 120 m en el móvil) en escayola, con las
     curvas de nivel talladas en el sombreador (cada 50 m, maestras cada 250) y el río y las carreteras en incisión
     (textura). Se corta como un bloque: se ve el canto. Collanzo, a 5 m (curvas cada 10 m), encajado en él.
   - Los edificios de Collanzo (Catastro) en UNA malla blanca; se levantan al bajar (uPueblo).
   - La casa: tres plantas (00, 01, 02 del Catastro) con la fachada de la foto en textura, la galería azul como volumen,
     el tejado a cuatro aguas. Al abrirse (2.x) las plantas se separan HUECO m, cada pared se corta a 1,25 m de su suelo
     (planos de corte; el canto del corte en ladrillo oscuro, como el «poché» de una maqueta de arquitecto) y el suelo
     de la planta del apartamento se ilumina. Dentro no hay nada inventado: suelo, forjado y paredes lisas.
   - Luz: el sol (o la luna) de ahora, direccional con sombras ajustadas a lo que se ve + luz de cielo ×K_CIELO (sin él,
     de noche no se veía: trampa de Apartantiguo). Si el monte tapa el sol en la casa, la luz directa se apaga de cerca.
     Sin transmission, sin RectAreaLight, sin bloom, sin tone mapping; colores en sRGB ('#hex').
   ------------------------------------------------------------------ */
import * as THREE from '../../vendor/three-0.160.0.module.min.js';

const ESCAYOLA = '#F3F0EA', CANTO = '#DCD7CC', POCHE = '#5B3A33', LUZ_PLANTA = '#FFD7A0', INTERIOR = '#F4F1EA';

/* ---------------- geometrías (puras: también las usa la prueba en Node) ---------------- */

/** Una rejilla de alturas G (de mundo.js: h, nx, nz, paso, x0, z0) como malla, con uv; `salto` se salta celdas
    (móvil) y `fuera(x0, z0, x1, z1)` quita las celdas que tapa otra rejilla. Atributo aAlt: la cota real (curvas). */
export function geometriaRejilla(G, cota, salto = 1, fuera = null) {
  const nx = Math.floor((G.nx - 1) / salto) + 1, nz = Math.floor((G.nz - 1) / salto) + 1;
  const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), alt = new Float32Array(nx * nz);
  const W = (G.nx - 1) * G.paso, Hh = (G.nz - 1) * G.paso;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const gi = Math.min(G.nx - 1, i * salto), gj = Math.min(G.nz - 1, j * salto), o = j * nx + i, h = G.h[gj * G.nx + gi];
    pos[o * 3] = G.x0 + gi * G.paso; pos[o * 3 + 1] = h; pos[o * 3 + 2] = G.z0 + gj * G.paso;
    uv[o * 2] = gi * G.paso / W; uv[o * 2 + 1] = 1 - gj * G.paso / Hh;
    alt[o] = h + cota;
  }
  const idx = [];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + nx, c = a + 1, d = b + 1;
    if (fuera && fuera(pos[a * 3], pos[a * 3 + 2], pos[d * 3], pos[d * 3 + 2])) continue;
    idx.push(a, b, c, c, b, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aAlt', new THREE.BufferAttribute(alt, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** El canto del bloque: del borde del tablero hasta la base yb, con normales hacia fuera. */
export function geometriaCanto(G, yb) {
  const { nx, nz, paso, h, x0, z0 } = G, pos = [], nor = [];
  const lado = (pts, n) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay, az] = pts[i], [bx, by, bz] = pts[i + 1];
      const A0 = [ax, yb, az], B0 = [bx, yb, bz], A1 = [ax, ay, az], B1 = [bx, by, bz];
      const ex = B0[0] - A0[0], ez = B0[2] - A0[2], c = [-ez, 0, ex];
      const fuera = c[0] * n[0] + c[2] * n[2] > 0;
      const tris = fuera ? [A0, B0, A1, A1, B0, B1] : [A0, A1, B0, A1, B1, B0];
      for (const p of tris) { pos.push(...p); nor.push(n[0], 0, n[2]); }
    }
  };
  const fila = (j) => Array.from({ length: nx }, (_, i) => [x0 + i * paso, h[j * nx + i], z0 + j * paso]);
  const col = (i) => Array.from({ length: nz }, (_, j) => [x0 + i * paso, h[j * nx + i], z0 + j * paso]);
  lado(fila(0), [0, 0, -1]); lado(fila(nz - 1), [0, 0, 1]); lado(col(0), [-1, 0, 0]); lado(col(nx - 1), [1, 0, 0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** Muros y tejados planos de los edificios decodificados, en una geometría (aBase, aRetraso para que se levanten). */
export function geometriaEdificios(eds) {
  let nv = 0, ni = 0;
  for (const e of eds) for (const r of e.anillos) { const n = r.length / 2; nv += n * 4 + n; ni += n * 6 + (n - 2) * 3; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), base = new Float32Array(nv), ret = new Float32Array(nv);
  const idx = new Uint32Array(ni + 64);
  let v = 0, k = 0;
  const pon = (x, y, z, nx, ny, nz, b, r) => { pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nor[v * 3] = nx; nor[v * 3 + 1] = ny; nor[v * 3 + 2] = nz; base[v] = b; ret[v] = r; return v++; };
  for (const e of eds) {
    const y0 = e.y0, y1 = e.y1, r0 = e.r;
    for (const r of e.anillos) {
      const n = r.length / 2;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L;
        const a0 = pon(ax, y0, az, nx, 0, nz, y0, r0), b0 = pon(bx, y0, bz, nx, 0, nz, y0, r0);
        const b1 = pon(bx, y1, bz, nx, 0, nz, y0, r0), a1 = pon(ax, y1, az, nx, 0, nz, y0, r0);
        idx[k++] = a0; idx[k++] = b1; idx[k++] = b0; idx[k++] = a0; idx[k++] = a1; idx[k++] = b1;
      }
    }
    const v2 = (r) => { const out = []; for (let i = 0; i < r.length; i += 2) out.push(new THREE.Vector2(r[i], r[i + 1])); return out; };
    const cont = v2(e.anillos[0]), huecos = e.anillos.slice(1).map(v2);
    let tris;
    try { tris = THREE.ShapeUtils.triangulateShape(cont, huecos); } catch (er) { tris = []; }
    const todos = cont.concat(...huecos), primero = v;
    for (const p of todos) pon(p.x, y1, p.y, 0, 1, 0, y0, r0);
    for (const t of tris) {
      const A = todos[t[0]], B = todos[t[1]], C = todos[t[2]];
      const ny = (B.y - A.y) * (C.x - A.x) - (B.x - A.x) * (C.y - A.y);
      if (ny >= 0) { idx[k++] = primero + t[0]; idx[k++] = primero + t[1]; idx[k++] = primero + t[2]; }
      else { idx[k++] = primero + t[0]; idx[k++] = primero + t[2]; idx[k++] = primero + t[1]; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, v * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, v * 3), 3));
  g.setAttribute('aBase', new THREE.BufferAttribute(base.subarray(0, v), 1));
  g.setAttribute('aRetraso', new THREE.BufferAttribute(ret.subarray(0, v), 1));
  g.setIndex(new THREE.BufferAttribute(idx.subarray(0, k), 1));
  g.computeBoundingSphere();
  return g;
}

/** Ejes de la fachada: n (normal hacia la carretera), e (a lo largo, de la galería al otro extremo), y el tramo [u0, u1]. */
export function ejesFachada(huella, rumbo) {
  const r = rumbo * Math.PI / 180, n = [Math.sin(r), -Math.cos(r)], e = [-Math.cos(r), -Math.sin(r)];
  let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9;
  for (const p of huella) { const u = p[0] * e[0] + p[1] * e[1], w = p[0] * n[0] + p[1] * n[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w); }
  return { n, e, u0, u1, w0, w1 };
}

/** Los muros de la casa entre las cotas ya (abajo) e yb (arriba) con uv en la textura de la fachada (FACH_U de ancho para
    la fachada; las demás caras, a la franja lisa de la derecha). `alto`: la altura total de la textura (m). */
const FACH_U = 0.88;
export function geometriaMurosCasa(huella, ejes, ya, yb, base, alto) {
  const pos = [], nor = [], uv = [], n = huella.length;
  const L = ejes.u1 - ejes.u0;
  for (let i = 0; i < n; i++) {
    const a = huella[i], b = huella[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], Ln = Math.hypot(dx, dz);
    if (Ln < 0.05) continue;
    const nx = dz / Ln, nz = -dx / Ln, esF = nx * ejes.n[0] + nz * ejes.n[1] > 0.82;
    const ua = esF ? ((a[0] * ejes.e[0] + a[1] * ejes.e[1]) - ejes.u0) / L * FACH_U : 0.95;
    const ub = esF ? ((b[0] * ejes.e[0] + b[1] * ejes.e[1]) - ejes.u0) / L * FACH_U : 0.95;
    const va = Math.max(0, (ya - base) / alto), vb = (yb - base) / alto;
    const A0 = [a[0], ya, a[1]], B0 = [b[0], ya, b[1]], B1 = [b[0], yb, b[1]], A1 = [a[0], yb, a[1]];
    const U = { A0: [ua, va], B0: [ub, va], B1: [ub, vb], A1: [ua, vb] };
    for (const [P, k] of [[A0, 'A0'], [B1, 'B1'], [B0, 'B0'], [A0, 'A0'], [A1, 'A1'], [B1, 'B1']]) { pos.push(...P); nor.push(nx, 0, nz); uv.push(...U[k]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** El anillo de la huella hacia dentro d metros (vértices por la bisectriz; la huella es casi convexa). */
export function hacia_dentro(huella, d) {
  const n = huella.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = huella[(i + n - 1) % n], c = huella[i], s = huella[(i + 1) % n];
    const n1 = norm([c[1] - p[1], -(c[0] - p[0])]), n2 = norm([s[1] - c[1], -(s[0] - c[0])]);
    const bi = norm([n1[0] + n2[0], n1[1] + n2[1]]), cosm = Math.max(0.35, bi[0] * n1[0] + bi[1] * n1[1]);
    out.push([c[0] - bi[0] * d / cosm, c[1] - bi[1] * d / cosm]);
  }
  return out;
}
function norm(v) { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }

/** Polígono (x, z) plano a la altura y (normal arriba), con huecos opcionales. */
export function geometriaPlana(anillo, y, huecos = []) {
  const cont = anillo.map((p) => new THREE.Vector2(p[0], p[1])), hs = huecos.map((h) => h.map((p) => new THREE.Vector2(p[0], p[1])));
  const tris = THREE.ShapeUtils.triangulateShape(cont, hs), todos = cont.concat(...hs), pos = [];
  for (const t of tris) {
    let [a, b, c] = t.map((i) => todos[i]);
    if ((b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) < 0) [b, c] = [c, b];
    for (const p of [a, b, c]) pos.push(p.x, y, p.y);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Prisma de la huella entre ya e yb (forjados, zócalo). */
export function geometriaPrisma(anillo, ya, yb) {
  const w = geometriaMurosCasa(anillo, { n: [0, 0], e: [1, 0], u0: 0, u1: 1 }, ya, yb, ya, Math.max(0.01, yb - ya));
  const t = geometriaPlana(anillo, yb), b = geometriaPlana(anillo, ya);
  const bp = b.getAttribute('position').array;
  for (let i = 0; i < bp.length; i += 9) { for (let k = 0; k < 3; k++) { const x = bp[i + 3 + k]; bp[i + 3 + k] = bp[i + 6 + k]; bp[i + 6 + k] = x; } }
  b.computeVertexNormals();
  return unir([w, t, b]);
}
function unir(gs) {
  const pos = [], nor = [];
  for (const g of gs) {
    const p = g.getAttribute('position').array, n = g.getAttribute('normal').array;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/** Tejado a cuatro aguas sobre el rectángulo de la huella en los ejes de la fachada (con su alero) y una chimenea. */
export function geometriaTejado(ejes, y, alero, cumbrera) {
  const { n, e } = ejes, u0 = ejes.u0 - alero, u1 = ejes.u1 + alero, w0 = ejes.w0 - alero, w1 = ejes.w1 + alero;
  const P = (u, w, yy) => [u * e[0] + w * n[0], yy, u * e[1] + w * n[1]];
  const wm = (w0 + w1) / 2, mitad = (w1 - w0) / 2, ra = Math.min(u0 + mitad, (u0 + u1) / 2), rb = Math.max(u1 - mitad, (u0 + u1) / 2);
  const A = P(u0, w0, y), B = P(u1, w0, y), C = P(u1, w1, y), D = P(u0, w1, y), R1 = P(ra, wm, y + cumbrera), R2 = P(rb, wm, y + cumbrera);
  const caras = [[A, B, R2, R1], [B, C, R2], [C, D, R1, R2], [D, A, R1]];
  const pos = [];
  for (const f of caras) {
    const tri = f.length === 3 ? [f] : [[f[0], f[1], f[2]], [f[0], f[2], f[3]]];
    for (const t of tri) {
      const v1 = new THREE.Vector3(...t[1]).sub(new THREE.Vector3(...t[0])), v2 = new THREE.Vector3(...t[2]).sub(new THREE.Vector3(...t[0]));
      const ny = v1.clone().cross(v2).y;
      const tt = ny >= 0 ? t : [t[0], t[2], t[1]];
      for (const p of tt) pos.push(...p);
    }
  }
  // el canto del alero (0,22 m)
  for (const [a, b] of [[A, B], [B, C], [C, D], [D, A]]) {
    const a0 = [a[0], a[1] - 0.22, a[2]], b0 = [b[0], b[1] - 0.22, b[2]];
    const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, cx = (A[0] + C[0]) / 2, cz = (A[2] + C[2]) / 2;
    const dx = b[0] - a[0], dz = b[2] - a[2], fuera = (-dz) * (mx - cx) + dx * (mz - cz) > 0;
    const q = fuera ? [a0, b0, b, a0, b, a] : [a0, b, b0, a0, a, b];
    for (const p of q) pos.push(...p);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g.toNonIndexed ? (g.computeVertexNormals(), g) : g;
}

/** Cinta sobre el relieve a lo largo de una línea [[x, z] …], de ancho w, a +dy del suelo. */
export function geometriaCinta(linea, w, alturaEn, dy) {
  const pts = [];
  const paso = Math.max(4, w * 1.5);
  for (let i = 0; i < linea.length - 1; i++) {
    const [ax, az] = linea[i], [bx, bz] = linea[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / paso));
    for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  pts.push(linea[linea.length - 1]);
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const y = alturaEn(p[0], p[1]) + dy;
    pos.push(p[0] - dz * w / 2, y, p[1] + dx * w / 2, p[0] + dz * w / 2, y, p[1] - dx * w / 2);
    if (i) { const o = (i - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** La textura de la fachada (y la de sus luces de noche) desde la descripción de mundo.js (util.fachada). */
export function lienzosFachada(F, W = 1024, H = 512) {
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const col = mk(), luz = mk(), a = col.getContext('2d'), b = luz.getContext('2d');
  const X = (u) => u * FACH_U * W, Y = (y) => (1 - y / F.alto) * H;
  b.fillStyle = '#000'; b.fillRect(0, 0, W, H);
  for (const r of F.rect) {
    a.fillStyle = r[4]; a.fillRect(X(r[0]), Y(r[3]), X(r[1]) - X(r[0]), Y(r[2]) - Y(r[3]));
    if (r[5] && r[5] !== 'puerta') { b.fillStyle = r[5] === 'g' ? '#8a7a5a' : '#fff'; b.fillRect(X(r[0]), Y(r[3]), X(r[1]) - X(r[0]), Y(r[2]) - Y(r[3])); }
  }
  // la franja lisa (las otras caras): las mismas bandas, sin huecos
  const bandas = F.rect.filter((r) => r[0] === 0 && r[1] === 1);
  for (const r of bandas) { a.fillStyle = r[4]; a.fillRect(FACH_U * W + 8, Y(r[3]), W, Y(r[2]) - Y(r[3])); }
  return { col, luz };
}

/* ---------------- sombreadores parcheados ---------------- */
const OBRA_DECL = 'attribute float aBase;\nattribute float aRetraso;\nuniform float uObra;\n';
const OBRA_VERT = `
  float kObra = clamp((uObra - aRetraso * 0.56) / 0.44, 0.0, 1.0);
  kObra = kObra * kObra * (3.0 - 2.0 * kObra);
  transformed.y = aBase + (transformed.y - aBase) * max(kObra, 0.004);`;
function conObra(mat, uni) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uObra = uni;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + OBRA_DECL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + OBRA_VERT);
  };
  mat.customProgramCacheKey = () => 'obra';
  return mat;
}
/** El relieve: se levanta del plano (uSube) y lleva las curvas de nivel talladas (cada uEq m; maestras cada uMaestra). */
function conRelieve(mat, U, eq, maestra, clave) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSube = U.uSube; sh.uniforms.uEq = { value: eq }; sh.uniforms.uMaestra = { value: maestra };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAlt;\nvarying float vAlt;\nuniform float uSube;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vAlt = aAlt;\n  transformed.y *= max(uSube, 0.002);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlt;\nuniform float uEq;\nuniform float uMaestra;')
      .replace('#include <map_fragment>', `#include <map_fragment>
  {
    float f = vAlt / uEq, g = fwidth(f);
    float l = (1.0 - smoothstep(0.0, g * 1.25, abs(fract(f + 0.5) - 0.5))) * (1.0 - smoothstep(0.18, 0.5, g));
    float fm = vAlt / uMaestra, gm = fwidth(fm);
    float lm = (1.0 - smoothstep(0.0, gm * 1.7, abs(fract(fm + 0.5) - 0.5))) * (1.0 - smoothstep(0.2, 0.55, gm));
    float capa = fract(f) * (1.0 - smoothstep(0.08, 0.3, g));
    diffuseColor.rgb *= (1.0 - 0.2 * l - 0.26 * lm) * (0.982 + 0.03 * capa);
  }`);
  };
  mat.customProgramCacheKey = () => 'relieve-' + clave;
  return mat;
}
/** Muros de la casa: por dentro (cara de atrás) lisos y claros, más cálidos cuando su planta se ilumina. */
function conInterior(mat, uInt, U) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uInt = uInt; sh.uniforms.uBlanco = U.uBlanco; sh.uniforms.uPropia = U.uPropia;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uInt;\nuniform float uBlanco;\nuniform float uPropia;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9529, 0.9412, 0.9176), uBlanco);\n  if (!gl_FrontFacing) diffuseColor.rgb = uInt;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (!gl_FrontFacing) totalEmissiveRadiance = vec3(0.0);\n  else totalEmissiveRadiance += diffuseColor.rgb * uPropia;');
  };
  mat.customProgramCacheKey = () => 'interior';
  return mat;
}
/** La luz propia de la casa (un foco de exposición, sin bloom): suma una fracción de su propio color, también de noche. */
function conPropia(mat, U) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPropia = U.uPropia;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uPropia;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uPropia;');
  };
  mat.customProgramCacheKey = () => 'propia';
  return mat;
}

/** Caja de la huella entre ya e yb con uv por cara (u 0–1 a lo ancho de cada cara; v = altura desde `base` / `alto`),
    tapas arriba y abajo en el borde azul de la textura (la galería). */
export function geometriaCaja(anillo, ya, yb, base, alto) {
  const pos = [], nor = [], uv = [], n = anillo.length;
  const v = (y) => (y - base) / alto;
  for (let i = 0; i < n; i++) {
    const a = anillo[i], b = anillo[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L;
    const P = { A0: [a[0], ya, a[1]], B0: [b[0], ya, b[1]], B1: [b[0], yb, b[1]], A1: [a[0], yb, a[1]] };
    const T = { A0: [0, v(ya)], B0: [1, v(ya)], B1: [1, v(yb)], A1: [0, v(yb)] };
    for (const k of ['A0', 'B1', 'B0', 'A0', 'A1', 'B1']) { pos.push(...P[k]); nor.push(nx, 0, nz); uv.push(...T[k]); }
  }
  for (const [y, arriba] of [[yb, true], [ya, false]]) {
    const q = geometriaPlana(anillo, y).getAttribute('position').array;
    for (let i = 0; i < q.length; i += 9) {
      const tri = arriba ? [0, 3, 6] : [0, 6, 3];
      for (const o of tri) { pos.push(q[i + o], q[i + o + 1], q[i + o + 2]); nor.push(0, arriba ? 1 : -1, 0); uv.push(0.01, Math.min(0.99, v(y))); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** La textura de la galería (de la foto ../ref/fotos/actual/ta-exterior.jpg): abajo la mampostería de piedra hasta
    `piedra` m; encima, marcos azules vivos con dos paños de cristal claro por cara y un travesaño por cada medio piso.
    `filas`: [[y0, y1] …] de los cristales (m). La misma para todas las caras. */
export function lienzoGaleria(alto, piedra, filas, COL, W = 256, H = 1024) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), Y = (y) => (1 - y / alto) * H;
  x.fillStyle = COL.galeria; x.fillRect(0, 0, W, H);
  // la mampostería: piedras irregulares (semilla fija) sobre llaga oscura
  x.fillStyle = '#5E5045'; x.fillRect(0, Y(piedra), W, H - Y(piedra));
  let sem = 7; const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
  const tonos = ['#8F7B66', '#9C8873', '#7F6C5A', '#A69077', '#887564'];
  for (let fila = Y(piedra) + 2; fila < H; fila += 14 + rnd() * 6) {
    const alto2 = 12 + rnd() * 7;
    for (let col = 2 - rnd() * 20; col < W; col += 22 + rnd() * 26) {
      const ancho = 18 + rnd() * 26;
      x.fillStyle = tonos[Math.floor(rnd() * tonos.length)];
      x.beginPath(); x.moveTo(col + rnd() * 3, fila); x.lineTo(col + ancho - rnd() * 3, fila + rnd() * 2);
      x.lineTo(col + ancho, fila + alto2 - rnd() * 2); x.lineTo(col + rnd() * 2, fila + alto2); x.closePath(); x.fill();
    }
  }
  // los cristales: claros, con un degradado (reflejan el cielo)
  const m = W * 0.07, mm = W * 0.045, cw = (W - 2 * m - mm) / 2;
  for (const [a, b] of filas) {
    for (const x0 of [m, m + cw + mm]) {
      const g = x.createLinearGradient(0, Y(b), 0, Y(a));
      g.addColorStop(0, '#E4EEF6'); g.addColorStop(0.55, COL.vidrio); g.addColorStop(1, '#9FB6CC');
      x.fillStyle = g; x.fillRect(x0, Y(b), cw, Y(a) - Y(b));
    }
  }
  return c;
}
/** Sus luces de noche: solo los cristales. */
export function lienzoGaleriaLuz(alto, filas, W = 256, H = 1024) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), Y = (y) => (1 - y / alto) * H;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff';
  const m = W * 0.07; for (const [a, b] of filas) x.fillRect(m, Y(b), W - 2 * m, Y(a) - Y(b));
  return c;
}

/** Tejado que sigue la huella (la casa es una cuña): el alero (la huella hacia fuera `alero` m) sube hasta la huella
    encogida hacia su centro, `cumbrera` m más arriba; tapa plana arriba. Y el canto del alero (madera). */
export function geometriaTejadoHuella(huella, y, alero, cumbrera, f = 0.3) {
  const fuera = hacia_dentro(huella, -alero), n = huella.length;
  let cx = 0, cz = 0; for (const p of huella) { cx += p[0]; cz += p[1]; } cx /= n; cz /= n;
  const dentro2 = huella.map((p) => [cx + (p[0] - cx) * f, cz + (p[1] - cz) * f]);
  const pos = [];
  const tri = (A, B, C) => {
    const ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
    if (ny >= 0) pos.push(...A, ...B, ...C); else pos.push(...A, ...C, ...B);
  };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const A = [fuera[i][0], y, fuera[i][1]], B = [fuera[j][0], y, fuera[j][1]];
    const C = [dentro2[j][0], y + cumbrera, dentro2[j][1]], D = [dentro2[i][0], y + cumbrera, dentro2[i][1]];
    tri(A, B, C); tri(A, C, D);
  }
  const tapa = geometriaPlana(dentro2, y + cumbrera).getAttribute('position').array;
  for (let i = 0; i < tapa.length; i += 9) tri([tapa[i], tapa[i + 1], tapa[i + 2]], [tapa[i + 3], tapa[i + 4], tapa[i + 5]], [tapa[i + 6], tapa[i + 7], tapa[i + 8]]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // el canto del alero (0,28 m de madera)
  const ca = geometriaMurosCasa(fuera, { n: [0, 0], e: [1, 0], u0: 0, u1: 1 }, y - 0.28, y + 0.02, y - 0.28, 0.3);
  return { tejado: g, alero: ca, fuera };
}

/* ---------------- la escena ---------------- */
export async function crear(ctx) {
  const { capa, datos, util, colores, ligera, movil } = ctx;
  const dec = datos.dec, esc = dec.esc, cs = dec.casa, cota = esc.origen.cota;
  const lienzo = document.createElement('canvas');
  lienzo.className = 'mundo-lienzo';
  lienzo.setAttribute('aria-hidden', 'true');
  let perdido = false;
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdido = true; ctx.perdido && ctx.perdido(); });
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: !movil, alpha: true, powerPreference: 'high-performance', logarithmicDepthBuffer: false });
  const DPR_MAX = movil ? 1.5 : 1.75;
  let dpr = Math.min(DPR_MAX, window.devicePixelRatio || 1);
  if (ligera && !movil) dpr = Math.min(dpr, 1.25);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(30, 1, 1, 90000);
  const U = { uSube: { value: 0 }, uPueblo: { value: 0 }, uBlanco: { value: 1 }, uPropia: { value: 0.16 } };

  // ---- el tablero y el detalle
  const cargarTex = (f) => new THREE.TextureLoader().loadAsync(ctx.raiz + f + (ctx.ver || '')).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; });
  const [texT, texD] = await Promise.all([cargarTex(esc.tablero.suelo), cargarTex(esc.detalle.suelo)]);
  const D = dec.D, T = dec.T;
  const fueraD = (ax, az, bx, bz) => ax >= D.x0 - 0.01 && bx <= D.x1 + 0.01 && az >= D.z0 - 0.01 && bz <= D.z1 + 0.01;
  const salto = movil || ligera ? 2 : 1;
  const tablero = new THREE.Mesh(geometriaRejilla(T, cota, salto, salto === 1 ? fueraD : null), conRelieve(new THREE.MeshLambertMaterial({ map: texT }), U, 50, 250, 't'));
  tablero.receiveShadow = true; tablero.castShadow = true;
  // en el móvil (salto 2) el tablero no tiene hueco: el detalle va un pelo por encima
  const detalle = new THREE.Mesh(geometriaRejilla(D, cota, movil ? 2 : 1), conRelieve(new THREE.MeshLambertMaterial({ map: texD, polygonOffset: salto !== 1, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), U, 10, 50, 'd'));
  detalle.receiveShadow = true; detalle.castShadow = true;
  const YB = esc.tablero.min - 140;
  const canto = new THREE.Mesh(geometriaCanto(T, YB), new THREE.MeshLambertMaterial({ color: CANTO }));
  canto.onBeforeRender = () => { canto.scale.y = Math.max(0.002, U.uSube.value); };
  escena.add(tablero, detalle, canto);

  // ---- Collanzo (Catastro): una malla blanca que se levanta al bajar
  const uObraPueblo = { value: 0 };
  const matPueblo = conObra(new THREE.MeshLambertMaterial({ color: ESCAYOLA }), uObraPueblo);
  const pueblo = new THREE.Mesh(geometriaEdificios(dec.edificios), matPueblo);
  pueblo.castShadow = pueblo.receiveShadow = true;
  pueblo.customDepthMaterial = conObra(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), uObraPueblo);
  escena.add(pueblo);

  // ---- la casa
  const F = util.fachada(cs.cortes.map((y) => y - cs.base));
  const lz = lienzosFachada(F);
  const texF = new THREE.CanvasTexture(lz.col), texL = new THREE.CanvasTexture(lz.luz);
  texF.colorSpace = texL.colorSpace = THREE.SRGBColorSpace; texF.anisotropy = 4;
  const ejes = ejesFachada(cs.huella, esc.casa.fachada.rumbo);
  const rel = cs.cortes.map((y) => y - cs.base), y1r = rel[1], y2r = rel[2], topr = rel[3];
  const filasG = [[1.85, y1r - 0.1], [y1r + 0.1, y1r + 1.5], [y1r + 1.62, y2r - 0.1], [y2r + 0.1, y2r + 1.3], [y2r + 1.42, topr - 0.15]];
  const texG = new THREE.CanvasTexture(lienzoGaleria(F.alto, 1.75, filasG, util.COL)), texGL = new THREE.CanvasTexture(lienzoGaleriaLuz(F.alto, filasG));
  texG.colorSpace = texGL.colorSpace = THREE.SRGBColorSpace; texG.anisotropy = 4;
  const casa = new THREE.Group(); escena.add(casa);
  const blanco = new THREE.Color(ESCAYOLA), luzPlanta = new THREE.Color(LUZ_PLANTA), noche = new THREE.Color(LUZ_PLANTA);
  const dentro = hacia_dentro(cs.huella, 0.3);
  const plantas = [], galeriaMats = [], colorMats = [];   // colorMats: [material, su color] (blancos arriba, su color al bajar)
  for (let k = 0; k < 3; k++) {
    const ya = cs.cortes[k], yb = cs.cortes[k + 1], g = new THREE.Group(), plano = new THREE.Plane(new THREE.Vector3(0, -1, 0), yb + 0.02);
    const uInt = { value: new THREE.Color(INTERIOR) };
    const matM = conInterior(new THREE.MeshLambertMaterial({ map: texF, emissiveMap: texL, emissive: new THREE.Color('#000000'), side: THREE.DoubleSide, clippingPlanes: [plano] }), uInt, U);
    const muros = new THREE.Mesh(geometriaMurosCasa(cs.huella, ejes, ya, yb, cs.base, F.alto), matM);
    muros.castShadow = muros.receiveShadow = true;
    muros.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, clippingPlanes: [plano], side: THREE.DoubleSide });
    // el forjado (el de la baja, la solera) y el suelo que se ilumina
    const forjado = new THREE.Mesh(geometriaPrisma(dentro, ya - (k ? 0.26 : 0.12), ya + 0.02), new THREE.MeshLambertMaterial({ color: ESCAYOLA }));
    forjado.castShadow = forjado.receiveShadow = true;
    const matSuelo = new THREE.MeshLambertMaterial({ color: blanco.clone(), emissive: new THREE.Color('#000000') });
    const suelo = new THREE.Mesh(geometriaPlana(dentro, ya + 0.05), matSuelo); suelo.receiveShadow = true;
    // el canto del corte (poché): el anillo de la pared a la altura del corte
    const poche = new THREE.Mesh(geometriaPlana(cs.huella, 0, [dentro.slice().reverse()]), new THREE.MeshBasicMaterial({ color: POCHE, side: THREE.DoubleSide }));
    poche.visible = false;
    // la galería (volumen azul en el extremo de la fachada), cortada con su planta
    const gal = galeria(k, ya, yb, plano);
    g.add(muros, forjado, suelo, poche, ...gal);
    casa.add(g);
    plantas.push({ g, plano, matM, matSuelo, poche, uInt, ya, yb, h: yb - ya });
  }
  // zócalo bajo la casa (hasta el terreno de detrás), que no se mueve
  const yMin = Math.min(...cs.huella.map((p) => dec.alturaEn(p[0], p[1]))) - 0.4;
  if (yMin < cs.base - 0.05) {
    const z = new THREE.Mesh(geometriaPrisma(cs.huella, yMin, cs.base), conPropia(new THREE.MeshLambertMaterial({ color: util.COL.zocalo }), U));
    z.castShadow = z.receiveShadow = true; casa.add(z);
  }
  const matTeja = conPropia(new THREE.MeshLambertMaterial({ color: util.COL.teja, side: THREE.DoubleSide }), U);
  colorMats.push([matTeja, util.COL.teja]);
  const matAlero = conPropia(new THREE.MeshLambertMaterial({ color: util.COL.alero, side: THREE.DoubleSide }), U);
  colorMats.push([matAlero, util.COL.alero]);
  const tejado = new THREE.Group();
  const gt = geometriaTejadoHuella(cs.huella, cs.alero, esc.casa.alero + 0.25, esc.casa.cumbrera);
  const mt = new THREE.Mesh(gt.tejado, matTeja); mt.castShadow = mt.receiveShadow = true; tejado.add(mt);
  const ma = new THREE.Mesh(gt.alero, matAlero); ma.castShadow = true; tejado.add(ma);
  { // los canecillos: las cabezas de las vigas bajo el alero, cada ~0,62 m en las caras de fachada (en la foto, oscuros)
    const pts = [];
    for (let i = 0; i < cs.huella.length; i++) {
      const a = cs.huella[i], b = cs.huella[(i + 1) % cs.huella.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      const nx = dz / (L || 1), nz = -dx / (L || 1);
      if (L < 1 || nx * ejes.n[0] + nz * ejes.n[1] < 0.82) continue;
      for (let t = 0.31; t < L - 0.2; t += 0.62) pts.push([a[0] + dx * t / L + nx * 0.34, a[1] + dz * t / L + nz * 0.34, Math.atan2(nx, nz)]);
    }
    const can = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.16, 0.7), matAlero, Math.max(1, pts.length));
    const o = new THREE.Object3D();
    pts.forEach((q, i) => { o.position.set(q[0], cs.alero - 0.36, q[1]); o.rotation.set(0, q[2], 0); o.updateMatrix(); can.setMatrixAt(i, o.matrix); });
    can.count = pts.length; can.castShadow = true; tejado.add(can);
  }
  { // la chimenea (en la foto, a un tercio desde la galería)
    const u = ejes.u0 + (ejes.u1 - ejes.u0) * 0.6, w = ejes.w1 - 2.2;
    const mch = conPropia(new THREE.MeshLambertMaterial({ color: util.COL.alto }), U); colorMats.push([mch, util.COL.alto]);
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 0.7), mch);
    ch.position.set(u * ejes.e[0] + w * ejes.n[0], cs.alero + esc.casa.cumbrera * 0.7, u * ejes.e[1] + w * ejes.n[1]);
    ch.rotation.y = Math.atan2(ejes.e[0], ejes.e[1]); ch.castShadow = true; tejado.add(ch);
  }
  casa.add(tejado);

  function galeria(k, ya, yb, plano) {
    // la galería: una torre acristalada en el extremo de la fachada (u ∈ [0; 0,157]), que sale 0,45 m y entra 1,5 m,
    // sobre su base de mampostería (hasta 1,75 m; va en la textura); el alero le pasa por encima
    const L = ejes.u1 - ejes.u0, ua = ejes.u0 - 0.05, ub = ejes.u0 + 0.157 * L, wa = ejes.w1 - 1.5, wb = ejes.w1 + 0.45;
    let anillo = [[ua, wa], [ub, wa], [ub, wb], [ua, wb]].map(([u, w]) => [u * ejes.e[0] + w * ejes.n[0], u * ejes.e[1] + w * ejes.n[1]]);
    const ar = 0.5 * anillo.reduce((s2, p, i) => { const q = anillo[(i + 1) % 4]; return s2 + p[0] * q[1] - q[0] * p[1]; }, 0);
    if (ar < 0) anillo = anillo.slice().reverse();
    const m = new THREE.Mesh(geometriaCaja(anillo, ya, yb, cs.base, F.alto), matGaleria(plano));
    m.castShadow = m.receiveShadow = true;
    return [m];
  }
  function matGaleria(plano) {
    const m = conPropia(new THREE.MeshLambertMaterial({ map: texG, emissiveMap: texGL, emissive: new THREE.Color('#000000'), clippingPlanes: [plano], side: THREE.DoubleSide }), U);
    galeriaMats.push(m);
    return m;
  }

  // halo de la casa de noche (dibujado, sin bloom)
  const halo = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,214,150,.5)'); gr.addColorStop(0.4, 'rgba(255,200,130,.16)'); gr.addColorStop(1, 'rgba(255,200,130,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const sHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sHalo.position.set(cs.c[0], cs.base + 4, cs.c[1]); sHalo.scale.setScalar(34); sHalo.visible = false; escena.add(sHalo);

  // ---- luces
  const sol = new THREE.DirectionalLight('#ffffff', 2);
  sol.castShadow = true;
  let mapa = movil || ligera ? 1024 : 2048;
  sol.shadow.mapSize.set(mapa, mapa);
  sol.shadow.bias = -0.0005;
  escena.add(sol, sol.target);
  // Three r160 divide la luz de cielo entre π: sin este factor la maqueta sale gris de día y, de noche, del mismo azul
  // que el fondo (no se veía; trampa de Apartantiguo). 2,6 ≈ π × 0,83.
  const K_CIELO = 2.6;
  const cieloL = new THREE.HemisphereLight('#d3dce6', '#7a725f', 1.16 * K_CIELO);
  escena.add(cieloL);
  /* BOCETOS DE PORTADA (mundo.js, vestir()). Todo con piezas de serie de Three.js, sin tocar sombreadores:
     - «luna»: el charco de luz cálida sobre Collanzo, una luz puntual a 110 m sobre la casa (sin sombras). Invisible
       (no cuenta en los sombreadores) mientras no hace falta. Intensidad en candelas: 13.000 cd a 110 m dejan el suelo
       de debajo a ~0,3 (lineal) y a 200 m ya casi nada.
     - «sala»: lo lejano se funde con el fondo de la sala (niebla lineal del color del fondo; sus distancias siguen a
       la cámara en pintar()). */
  const CHARCO = 13000;
  const charco = new THREE.PointLight('#FFC98A', 0, 700, 2);
  charco.position.set(cs.c[0], cs.base + 110, cs.c[1]); charco.visible = false;
  escena.add(charco);
  const niebla = new THREE.Fog('#ECE9E2', 1e8, 2e8);

  // ---- el sitio elegido: anillo y ruta
  const tinta = new THREE.Color(colores.texto), azul = new THREE.Color(colores.galeria);
  const anillo = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: azul, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false }));
  anillo.visible = false; anillo.renderOrder = 3; escena.add(anillo);
  let sitioAct = null;
  function sitio(id) {
    const s = id && datos.sit.sitios.find((x) => x.id === id);
    sitioAct = s && s.lat != null ? s : null;
    anillo.visible = !!sitioAct;
    if (sitioAct) { const p = datos.loc(s.lat, s.lon); anillo.position.set(p[0], dec.alturaEn(p[0], p[1]) + 2, p[1]); }
    sombraPend = true;
  }
  const matRuta = new THREE.MeshBasicMaterial({ color: azul, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const rutas = new THREE.Group(); escena.add(rutas);
  let rutaClave = null, rutaAncho = 0;
  function ponerRutas(r, d) {
    const w = Math.max(3, Math.min(90, d * 0.0042));
    if (r.clave === rutaClave && Math.abs(w - rutaAncho) / rutaAncho < 0.3) return;
    rutaClave = r.clave; rutaAncho = w;
    rutas.children.slice().forEach((m) => { rutas.remove(m); m.geometry.dispose(); });
    r.lineas.forEach((l) => { if (l.length > 1) rutas.add(new THREE.Mesh(geometriaCinta(l, w, dec.alturaEn, 1.2), matRuta)); });
  }

  // ---- tamaño
  let W = 1, H = 1;
  function medir(w, h) {
    W = w; H = h;
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    camara.fov = w >= h ? 30 : 2 * Math.atan(Math.tan(15 * Math.PI / 180) / camara.aspect) * 180 / Math.PI;
    const a = w >= h ? [w * 0.6, h * 0.46] : [w * 0.5, h * 0.4];
    camara.setViewOffset(w, h, w / 2 - a[0], h / 2 - a[1], w, h);
    camara.updateProjectionMatrix();
  }

  // ---- el cielo de ahora
  let cieloAct = null, sombraPend = true, vNoche = 0;
  const vSol = new THREE.Vector3();
  function cielo(c) {
    if (!c) return;
    cieloAct = c;
    const az = c.az * Math.PI / 180, al = c.alt * Math.PI / 180;
    vSol.set(Math.sin(az) * Math.cos(al), Math.sin(al), -Math.cos(az) * Math.cos(al));
    sol.color.setRGB(c.color[0], c.color[1], c.color[2], THREE.SRGBColorSpace);
    cieloL.color.setRGB(c.luz.hc[0], c.luz.hc[1], c.luz.hc[2], THREE.SRGBColorSpace);
    cieloL.groundColor.setRGB(c.luz.hs[0], c.luz.hs[1], c.luz.hs[2], THREE.SRGBColorSpace);
    cieloL.intensity = c.luz.hi * K_CIELO;
    vNoche = util.lim((c.luz.noche - 0.3) / 0.5, 0, 1);
    // BOCETOS: el charco de «luna» y la niebla de «sala»
    charco.intensity = CHARCO * (c.charco || 0); charco.visible = charco.intensity > 1;
    if (c.niebla) niebla.color.setRGB(c.niebla[0], c.niebla[1], c.niebla[2], THREE.SRGBColorSpace);
    escena.fog = c.niebla ? niebla : null;
    sombraPend = true;
  }

  // ---- calidad automática
  const niveles = { escalon: 0, sombras: true };
  function calidad(media) {
    if (media <= 24 || niveles.escalon >= 4) return;
    niveles.escalon++;
    const e = niveles.escalon;
    if (e === 1 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); medir(W, H); }
    else if (e <= 2 && mapa > 1024) { mapa = 1024; sol.shadow.mapSize.set(mapa, mapa); sol.shadow.map && sol.shadow.map.dispose(); sol.shadow.map = null; }
    else if (e <= 3) { niveles.sombras = false; sol.castShadow = false; }
    else { dpr = 0.75; renderer.setPixelRatio(dpr); medir(W, H); }
    capa.dataset.calidad = String(e);
    sombraPend = true;
  }

  // ---- pintar
  const cPos = new THREE.Vector3(), cMira = new THREE.Vector3(), ultSombra = { x: 1e9, z: 1e9, r: 0 };
  let cuadros = 0, colorAct = -1, abreAct = -1, lucesAct = '';
  function pintar(e) {
    if (perdido) return;
    const cam = util.camaraDe(e.pose);
    cPos.fromArray(cam.pos); cMira.fromArray(cam.mira);
    const g = dec.alturaEn(cPos.x, cPos.z) + Math.min(25, 6 + e.pose.d * 0.05);
    if (cPos.y < g) cPos.y = g;
    camara.position.copy(cPos); camara.lookAt(cMira);
    camara.near = util.lim(e.pose.d * 0.02, 0.5, 400); camara.far = Math.max(4000, e.pose.d * 6 + 40000);
    camara.updateProjectionMatrix();
    camara.updateMatrixWorld();
    // el valle se levanta; Collanzo se levanta al bajar
    const sube = util.suave(0, 0.85, e.obra);
    if (Math.abs(sube - U.uSube.value) > 1e-4) { U.uSube.value = sube; sombraPend = true; }
    const proyecta = sube > 0.98;   // el mapa de sombras no sabe que el relieve está aplastado: mientras sube, no arroja
    if (tablero.castShadow !== proyecta) { tablero.castShadow = detalle.castShadow = proyecta; sombraPend = true; }
    const pu = e.baja ? e.pueblo : (e.obra < 1 ? 0 : e.pueblo);   // BOCETOS: con la cámara baja, mundo.js ya lo sube al final de la entrada
    if (Math.abs(pu - uObraPueblo.value) > 1e-4) { uObraPueblo.value = pu; sombraPend = true; }
    casa.visible = sube > 0.98;
    casa.scale.y = Math.max(0.01, util.suave(0.2, 0.75, pu));
    // la casa toma su color al bajar (blanca de escayola arriba)
    if (Math.abs(e.color - colorAct) > 0.002) {
      colorAct = e.color;
      U.uBlanco.value = 1 - e.color;
      for (const [m, c] of colorMats) m.color.set(c).lerp(blanco, 1 - e.color);
    }
    // abrir por plantas
    const ab = e.abre;
    if (Math.abs(ab - abreAct) > 1e-4) {
      abreAct = ab;
      plantas.forEach((p, k) => {
        const off = k * util.HUECO * ab;
        p.g.position.y = off;
        const corte = p.ya + off + util.lim(p.h + 0.02 + (1.25 - p.h - 0.02) * ab, 0.2, p.h + 0.02);
        p.plano.constant = corte;
        p.poche.visible = ab > 0.02; p.poche.position.y = corte - off - 0.005;
      });
      tejado.position.y = 3 * util.HUECO * ab + 0.9 * ab;
      sombraPend = true;
    }
    const lc = e.luces.map((x) => x.toFixed(3)).join(',') + '|' + vNoche.toFixed(2) + '|' + e.s.toFixed(2);
    if (lc !== lucesAct) {
      lucesAct = lc;
      // de noche de verdad: ventanas y galería encendidas (en la parada de Reservar y a lo lejos)
      const ven = vNoche * (1 - ab);
      plantas.forEach((p, k) => {
        const l = e.luces[k];
        p.matSuelo.color.copy(blanco).lerp(luzPlanta, l * 0.7);
        p.matSuelo.emissive.copy(luzPlanta).multiplyScalar(l * 0.85);
        p.uInt.value.set(INTERIOR).lerp(luzPlanta, l * 0.7).multiplyScalar(1 + l * 0.15);
        p.matM.emissive.copy(noche).multiplyScalar(ven * 0.95);
      });
      galeriaMats.forEach((m) => m.emissive.copy(noche).multiplyScalar(ven * 0.6));
      sHalo.visible = ven > 0.01; sHalo.material.opacity = ven * 0.8;
    }
    // la luz directa: si el monte tapa el sol en la casa, de cerca no hay sol (la sombra del monte no cabe en el mapa)
    if (cieloAct) {
      const tap = cieloAct.tapado ? util.suave(3200, 700, e.pose.d) : 0;
      sol.intensity = cieloAct.directa * (1 - 0.9 * tap);
      // la luz propia de la casa (foco de exposición): poca de día, más a la sombra del monte y mucha de noche; la casa se
      // lee siempre en su color (crema, ladrillo, galería azul) y no se funde con el azul de la maqueta de noche
      // (BOCETOS: en «sala» la casa ya recibe el foco; su luz propia es fija, cieloAct.propia)
      U.uPropia.value = (cieloAct.propia != null ? cieloAct.propia : 0.14 + 0.62 * util.lim(cieloAct.luz.noche, 0, 1) + 0.3 * tap) * Math.max(0.35, e.color);
      sol.castShadow = cieloAct.sombras && niveles.sombras && tap < 0.9;
    }
    // BOCETOS («sala»): la niebla del fondo empieza más allá de lo que se mira y sigue a la cámara (de lejos, nada)
    // (a 125 m de la casa: nada hasta 250 m, un 15 % a 1,5 km, un 40 % a 2,5 km y todo a 5,5 km)
    if (escena.fog) { niebla.near = Math.max(250, e.pose.d * 2); niebla.far = niebla.near * 22; }
    // el mapa de sombras alrededor de lo que se mira, del tamaño de lo que se ve
    // (BOCETOS: con la cámara baja se ve todo Collanzo desde cerca; sus sombras, hasta 380 m alrededor)
    const r = util.lim(Math.max(e.pose.d * 0.95, e.baja ? 380 * (1 - util.suave(0.3, 0.9, e.s)) : 0), 40, 24000);
    if (Math.abs(cMira.x - ultSombra.x) > r * 0.06 || Math.abs(cMira.z - ultSombra.z) > r * 0.06 || Math.abs(r - ultSombra.r) / r > 0.08) {
      ultSombra.x = cMira.x; ultSombra.z = cMira.z; ultSombra.r = r; sombraPend = true;
    }
    if (sombraPend && (cuadros % 3 === 0 || !e.mueve)) {
      const t = new THREE.Vector3(ultSombra.x, cMira.y, ultSombra.z), lejos = r * 2 + 2500;
      sol.target.position.copy(t); sol.position.copy(t).addScaledVector(vSol, lejos);
      const sc = sol.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = Math.max(1, lejos - r * 3 - 2500); sc.far = lejos + r * 3 + 2500; sc.updateProjectionMatrix();
      sol.shadow.normalBias = (2 * r / mapa) * 1.2;
      sol.target.updateMatrixWorld(); sol.updateMatrixWorld();
      renderer.shadowMap.needsUpdate = true; sombraPend = false;
    }
    if (sitioAct) anillo.scale.setScalar(util.lim(e.pose.d * 0.012, 18, 600));
    if (e.rutas) ponerRutas(e.rutas, e.pose.d);
    renderer.render(escena, camara);
    cuadros++;
  }
  const vP = new THREE.Vector3();
  function proyectar(x, y, z) {
    vP.set(x, y, z).project(camara);
    if (vP.z > 1 || vP.z < -1) return null;
    return [(vP.x + 1) / 2 * W, (1 - vP.y) / 2 * H];
  }
  /** ¿Qué planta (0–2) hay bajo el puntero? (rectángulo de su volumen en pantalla; la de más arriba gana) */
  function planta(x, y) {
    for (let k = 2; k >= 0; k--) {
      const p = plantas[k], off = p.g.position.y, y0 = p.ya + off, y1 = p.plano.constant;
      let x0 = 1e9, x1 = -1e9, ya = 1e9, yb = -1e9;
      for (const q of cs.huella) for (const yy of [y0, y1]) { const s = proyectar(q[0], yy, q[1]); if (!s) continue; x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); ya = Math.min(ya, s[1]); yb = Math.max(yb, s[1]); }
      if (x >= x0 && x <= x1 && y >= ya && y <= yb) return k;
    }
    return null;
  }
  function info(dt, ms) {
    const i = renderer.info.render;
    return `${Math.round(1 / Math.max(dt, 1e-3))} fps · ${ms.toFixed(1)} ms · calidad ${niveles.escalon} · DPR ${dpr} · sombra ${niveles.sombras && sol.castShadow ? mapa : 'no'}\n` +
      `${(i.triangles / 1000).toFixed(0)}k triángulos · ${i.calls} llamadas · relieve cada ${T.paso * salto} m` +
      (cieloAct ? ` · luz ${cieloAct.alt.toFixed(1)}° al ${Math.round(cieloAct.az)}°${cieloAct.deLuna ? ' (luna)' : ''}${cieloAct.tapado ? ' · tapado' : ''}${escena.fog ? ' · sala' : ''}${charco.visible ? ' · charco' : ''}` : '');
  }

  capa.appendChild(lienzo);
  renderer.compile(escena, camara);
  function destruir() {
    escena.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map && m.map.dispose(); m.dispose(); }); });
    texT.dispose(); texD.dispose(); texF.dispose(); texL.dispose(); texG.dispose(); texGL.dispose(); halo.dispose();
    renderer.dispose();
    renderer.forceContextLoss && renderer.forceContextLoss();
    lienzo.remove();
  }
  return { pintar, proyectar, medir, cielo, sitio, planta, calidad, info, destruir, quieta() {}, _: { renderer, escena, camara } };
}
