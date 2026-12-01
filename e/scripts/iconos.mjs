// Iconos (receta de ../../apartantiguo-oviedo-web/scripts/iconos.mjs): Phosphor Icons, peso «light» (licencia MIT,
// phosphoricons.com), montados en un sprite (img/iconos.svg) que construir.mjs mete en línea en index.html.
// Una sola familia y un solo peso. Lee primero la caché de Apartantiguo; si falta alguno, lo pide a unpkg (sin guardar).
//   node scripts/iconos.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(RAIZ, '../../apartantiguo-oviedo-web/ref/raw/phosphor');
// nombre en la web → nombre en Phosphor (con alternativas)
const ICONOS = {
  salon: ['couch'], cocina: ['cooking-pot'], ducha: ['shower'], calefaccion: ['thermometer-simple'], tv: ['television-simple'],
  juegos: ['puzzle-piece', 'dice-five'], telefono: ['phone'], wifi: ['wifi-high'], cama: ['bed'], cuna: ['baby'],
  biberon: ['baby-carriage', 'drop'], ropa: ['t-shirt'], lavadora: ['washing-machine', 't-shirt'], secador: ['wind'],
  esqui: ['person-simple-ski', 'snowflake'], botas: ['boot', 'sneaker'], barbacoa: ['campfire', 'fire'], jardin: ['plant'],
  porche: ['house-line', 'house'], lectura: ['book-open'], limpieza: ['broom'], recepcion: ['bell-simple', 'bell'],
  llave: ['key'], mascota: ['paw-print'], reloj: ['clock'], calendario: ['calendar-blank'], entrada: ['sign-in'], salida: ['sign-out'],
  tel: ['phone'], pin: ['map-pin'], mapa: ['map-trifold'], coche: ['car-simple', 'car'], tren: ['train'], bus: ['bus'],
  avion: ['airplane'], nieve: ['snowflake'], ruta: ['path', 'sneaker-move'], pesca: ['fish-simple', 'fish'], monte: ['mountains'],
  hoja: ['leaf'], ciudad: ['buildings'], fuera: ['arrow-square-out'], cerrar: ['x'], 'flecha-izq': ['caret-left'],
  'flecha-der': ['caret-right'], mas: ['plus'], menos: ['minus'], info: ['info'], cubo: ['cube'], plano: ['map-trifold'],
  personas: ['users'], ok: ['check'], radio: ['radio'], historia: ['clock-counter-clockwise'],
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
async function svg(n) {
  const f = path.join(CACHE, n + '-light.svg');
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  const r = await fetch(`https://unpkg.com/@phosphor-icons/core@2.1.1/assets/light/${n}-light.svg`, { headers: { 'User-Agent': 'iconos-script/1.0' }, signal: AbortSignal.timeout(30000) });
  await dormir(120);
  if (!r.ok) return null;
  const t = await r.text();
  return t.includes('<svg') ? t : null;
}
let sprite = '<!-- Iconos: Phosphor Icons «light» (MIT, phosphoricons.com). Sprite generado por scripts/iconos.mjs: no editar a mano. -->\n<svg class="sprite" xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false">\n';
const usados = {};
for (const [nombre, candidatos] of Object.entries(ICONOS)) {
  let hecho = false;
  for (const c of candidatos) {
    const t = await svg(c);
    if (!t) continue;
    const dentro = t.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<rect width="256" height="256" fill="none"\/>/g, '').trim();
    sprite += `<symbol id="i-${nombre}" viewBox="0 0 256 256">${dentro}</symbol>\n`;
    usados[nombre] = c; hecho = true; break;
  }
  if (!hecho) console.warn('  SIN ICONO:', nombre, candidatos);
}
sprite += '</svg>\n';
fs.mkdirSync(path.join(RAIZ, 'img'), { recursive: true });
fs.writeFileSync(path.join(RAIZ, 'img/iconos.svg'), sprite);
console.log(Object.keys(usados).length + ' iconos → img/iconos.svg', (sprite.length / 1024).toFixed(0) + ' KB', JSON.stringify(usados));
