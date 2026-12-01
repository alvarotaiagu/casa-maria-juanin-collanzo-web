/* La fachada de Casa María Juanín redibujada en plano (propuesta D, «Los colores de la fachada").
   Sale de la foto (img/fotos/fachada-1024.jpg) y del logo de 2011 (ref/marca/logo195.png): la galería acristalada azul
   a la izquierda sobre su zócalo de piedra, el alero de madera, la planta de arriba en ocre, la del medio en crema con
   los recercados de ladrillo y los paños blancos, la imposta de ladrillo y la planta de abajo con la puerta.
   Cada planta es un <g data-apto> con sus vidrios: la web los enciende al elegir el apartamento (fila de abajo = La Panera,
   la del medio = El Capitán, la de arriba = El Salao, como en la propuesta A). Sin ids dentro: se clona en el motor.
   Uso (desde d/): node fachada-svg.mjs   → reescribe el bloque entre <!--fachada--> y <!--/fachada--> de index.html */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const r = (x, y, w, h, c, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${c}"${extra}/>`;

const X0 = 158, X1 = 604;            // cuerpo de la casa
const COLS = [214, 296, 378, 460, 542];
const TOPE = 84, P3 = 84, P2 = 204, IMPOSTA = 316, SUELO = 442;

let s = '';
// acera y sombra
s += r(20, SUELO, 600, 10, 'fz-acera');
// cuerpo: planta de arriba (ocre), medio (crema), abajo (crema con ladrillo)
s += r(X0, P3, X1 - X0, P2 - P3, 'fz-ocre');
s += r(X0, P2, X1 - X0, SUELO - P2, 'fz-crema');
// pilastra de ladrillo junto a la galería y esquina derecha
s += r(X0, P2, 12, SUELO - P2, 'fz-ladrillo');
s += r(X1 - 10, P2, 10, SUELO - P2, 'fz-ladrillo');
// imposta de ladrillo y zócalo
s += r(X0, IMPOSTA, X1 - X0, 11, 'fz-ladrillo');
s += `<path class="fz-junta" d="M${X0} ${IMPOSTA + 5.5}H${X1}"/>`;
s += r(X0, SUELO - 20, X1 - X0, 20, 'fz-ladrillo');
s += `<path class="fz-junta" d="M${X0} ${SUELO - 13}H${X1}M${X0} ${SUELO - 6}H${X1}"/>`;
// pilares de ladrillo de la planta de abajo
COLS.forEach((cx) => { s += r(cx - 27, IMPOSTA + 11, 54, SUELO - 20 - IMPOSTA - 11, 'fz-ladrillo'); });

// alero: tejado, madera y canes
s += `<path class="fz-teja" d="M24 64 L320 54 L620 64 L620 72 L24 72 Z"/>`;
s += r(24, 72, 596, 12, 'fz-madera');
for (let x = 40; x < 612; x += 24) s += r(x, 84, 6, 7, 'fz-madera');
// bajante
s += r(X1 + 4, 90, 4, SUELO - 90, 'fz-bajante');

// galería acristalada azul sobre su zócalo de piedra
const GX = 42, GW = 116, GY = 92, GH = 270;
s += r(GX, GY + GH, GW, SUELO - GY - GH, 'fz-piedra');
s += `<path class="fz-piedra-j" d="M${GX} ${GY + GH + 22}h${GW}M${GX} ${GY + GH + 48}h${GW}M${GX + 30} ${GY + GH}v22M${GX + 78} ${GY + GH}v22M${GX + 52} ${GY + GH + 22}v26M${GX + 18} ${GY + GH + 48}v32M${GX + 92} ${GY + GH + 48}v32"/>`;
s += r(GX, GY, GW, GH, 'fz-galeria');
const M = 7, pw = (GW - 3 * M) / 2, ph = (GH - 5 * M) / 4;
for (let f = 0; f < 4; f++) for (let c = 0; c < 2; c++) {
  const x = GX + M + c * (pw + M), y = GY + M + f * (ph + M);
  s += r(x.toFixed(1), y.toFixed(1), pw.toFixed(1), ph.toFixed(1), 'fz-cristal');
  s += `<path class="fz-reflejo" d="M${(x + pw * 0.2).toFixed(1)} ${(y + ph * 0.92).toFixed(1)}L${(x + pw * 0.85).toFixed(1)} ${(y + ph * 0.1).toFixed(1)}"/>`;
}
// la galería sube hasta el alero
s += r(GX - 4, GY - 8, GW + 8, 8, 'fz-galeria');

// una ventana: marco, vidrio en dos hojas (los vidrios son lo que se enciende), alféizar y geranios
function ventana(cx, y, w, h, { recercado = false, pano = false, flores = true } = {}) {
  let v = '';
  if (recercado) v += r(cx - w / 2 - 8, y - 8, w + 16, h + 14, 'fz-ladrillo');
  v += r(cx - w / 2, y, w, h, 'fz-marco');
  const iw = (w - 9) / 2;
  v += r((cx - w / 2 + 3).toFixed(1), y + 3, iw.toFixed(1), h - 6, 'fz-vidrio');
  v += r((cx + 1.5).toFixed(1), y + 3, iw.toFixed(1), h - 6, 'fz-vidrio');
  v += `<path class="fz-cruz" d="M${cx - w / 2 + 3} ${y + h * 0.42}h${w - 6}"/>`;
  if (pano) v += `<path class="fz-pano" d="M${cx - w / 2 + 1} ${y + h + 6}h${w - 2}v20l-${(w - 2) / 2} 5l-${(w - 2) / 2} -5z"/>`;
  v += r(cx - w / 2 - 4, y + h, w + 8, 4, 'fz-alfeizar');
  if (flores) [-0.28, 0, 0.28].forEach((k, i) => { v += `<circle class="${i === 1 ? 'fz-hoja' : 'fz-flor'}" cx="${(cx + k * w).toFixed(1)}" cy="${y + h - 3}" r="4"/>`; });
  return v;
}

// planta de arriba: El Salao · del medio: El Capitán · de abajo: La Panera
const PLANTAS = [
  { id: 'salao', nombre: 'El Salao', y: P3, h: P2 - P3, html: COLS.map((cx) => ventana(cx, 112, 34, 52)).join('') },
  { id: 'capitan', nombre: 'El Capitán', y: P2, h: IMPOSTA - P2, html: COLS.map((cx) => ventana(cx, 226, 32, 50, { recercado: true, pano: true, flores: false })).join('') },
  { id: 'panera', nombre: 'La Panera', y: IMPOSTA, h: SUELO - IMPOSTA, html: COLS.map((cx, i) => i === 0
    ? r(cx - 19, 344, 38, 78, 'fz-marco') + r(cx - 15, 348, 30, 74, 'fz-puerta') + r(cx - 15, 348, 30, 14, 'fz-vidrio')
    : ventana(cx, 350, 34, 46)).join('') },
];
PLANTAS.forEach((p) => {
  s += `<g class="fz-planta" data-apto="${p.id}"><title>${p.nombre}</title>`
    + `<rect class="fz-zona" x="${X0}" y="${p.y}" width="${X1 - X0 + 16}" height="${p.h}"/>`
    + p.html
    + `<rect class="fz-marca" x="${X1 + 14}" y="${p.y + 6}" width="6" height="${p.h - 12}"/></g>`;
});

const svg = `<svg class="fachada-svg" viewBox="0 0 640 460" role="img" aria-label="La fachada de la casa dibujada: la galería acristalada azul a la izquierda, tres plantas con sus ventanas y las bandas de ladrillo" focusable="false">${s}</svg>`;

// vista previa suelta (con los colores de la web), para mirarla o rasterizarla
const CSS = `.fz-acera{fill:#d9d2c6}.fz-ocre{fill:#b08763}.fz-crema{fill:#ead8bc}.fz-ladrillo{fill:#945f54}.fz-junta{stroke:#7a4b42;stroke-width:1.2;fill:none}
.fz-teja{fill:#8a4b3c}.fz-madera{fill:#5c3a29}.fz-bajante{fill:#6b5446}.fz-piedra{fill:#8b7f6d}.fz-piedra-j{stroke:#6f6455;stroke-width:2;fill:none}
.fz-galeria{fill:#204781}.fz-cristal{fill:#c4d4ea}.fz-reflejo{stroke:#e6eef8;stroke-width:3;fill:none}.fz-marco{fill:#6e4a33}.fz-vidrio{fill:#3e4856}
.fz-cruz{stroke:#6e4a33;stroke-width:2;fill:none}.fz-pano{fill:#f6f2ea}.fz-alfeizar{fill:#7d4f44}.fz-flor{fill:#c8453a}.fz-hoja{fill:#4f7a45}
.fz-puerta{fill:#2f2a27}.fz-zona{fill:transparent}.fz-marca{fill:transparent}.fz-planta.on .fz-vidrio{fill:#fbe7b2}.fz-planta.on .fz-marca{fill:#204781}`;
const previa = (on) => svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('focusable="false">', `focusable="false"><style>${CSS}</style>`)
  .replace(`class="fz-planta" data-apto="${on}"`, `class="fz-planta on" data-apto="${on}"`);
fs.writeFileSync(path.join(AQUI, 'img/fachada.svg'), previa(null));
fs.writeFileSync(path.join(os.tmpdir(), '_previa-fachada-d.svg'), previa('capitan'));
const idx = path.join(AQUI, 'index.html');
if (fs.existsSync(idx)) {
  const h = fs.readFileSync(idx, 'utf8');
  const n = h.replace(/<!--fachada-->[\s\S]*?<!--\/fachada-->/g, `<!--fachada-->${svg}<!--/fachada-->`);
  fs.writeFileSync(idx, n);
  console.log('fachada: ' + (h.match(/<!--fachada-->/g) || []).length + ' bloque(s) en index.html');
}
console.log('img/fachada.svg escrito (' + svg.length + ' caracteres)');
