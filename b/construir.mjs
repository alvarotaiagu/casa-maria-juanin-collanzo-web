/* Propuesta B · escribe en index.html, entre sus marcas, lo que sale de ../data/apartamentos.json (una sola fuente):
   - <!--apartamentos--> … <!--/apartamentos-->: los tres apartamentos con su galería por estancias;
   - <!--vistazo--> … <!--/vistazo-->: la tabla «Los tres, de un vistazo» (solo se ve en la versión Sobria del mando).
   Las fotos se piden por NOMBRE (../img/fotos/<nombre>-<ancho>.<ext>) y solo a los anchos que existen (fotos.json).
   Uso (desde b/): node construir.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const B = path.dirname(fileURLToPath(import.meta.url));
const DATOS = JSON.parse(fs.readFileSync(path.join(B, '../data/apartamentos.json'), 'utf8'));
const FOTOS = JSON.parse(fs.readFileSync(path.join(B, '../img/fotos/fotos.json'), 'utf8'));
const anchos = (n) => { const f = FOTOS.find((x) => x.nombre === n); if (!f) throw new Error('foto sin generar: ' + n); return f; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ORD = { 1: 'Primera planta', 2: 'Segunda planta', 3: 'Tercera planta' };
// «Lo suyo» de La Panera repite el porqué del nombre: no se pinta dos veces
const SIN_LO_SUYO = new Set(['panera']);

function picture(nombre, alt, sizes, i) {
  const f = anchos(nombre);
  const set = (ext) => f.anchos.map((w) => `../img/fotos/${nombre}-${w}.${ext} ${w}w`).join(', ');
  const alto = Math.round((f.alto / f.ancho) * 480);
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">`
    + `<img src="../img/fotos/${nombre}-480.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="480" height="${alto}" alt="${esc(alt)}" loading="lazy" decoding="async"></picture>`;
}

const SIZES = '(min-width: 1100px) 232px, (min-width: 700px) 30vw, 44vw';
let aptos = '';
DATOS.apartamentos.forEach((a) => {
  const estancias = [];
  a.fotos.forEach((f) => { if (!estancias.includes(f.estancia_texto)) estancias.push(f.estancia_texto); });
  const indice = estancias.map((e) => {
    const primera = a.fotos.find((f) => f.estancia_texto === e);
    const n = a.fotos.filter((f) => f.estancia_texto === e).length;
    return `<li><button type="button" class="estancia" data-foto="${primera.nombre}" data-serie="${a.id}">${esc(e)}${n > 1 ? ` <span>${n} fotos</span>` : ''}</button></li>`;
  }).join('');
  const fotos = a.fotos.map((f) => `
          <li><figure>
            <button type="button" class="foto" data-foto="${f.nombre}" data-serie="${a.id}" data-estancia="${esc(f.estancia_texto)}" data-alt="${esc(f.alt)}" aria-label="Ver en grande: ${esc(f.alt)}">${picture(f.nombre, f.alt, SIZES)}</button>
            <figcaption>${esc(f.estancia_texto)}</figcaption>
          </figure></li>`).join('');
  const loSuyo = SIN_LO_SUYO.has(a.id) ? '' : `
          <div><dt>Lo suyo</dt><dd>${esc(a.lo_suyo)}</dd></div>`;
  aptos += `
    <article class="apto" id="apto-${a.id}" aria-labelledby="apto-${a.id}-tit">
      <div class="apto__texto" data-aparece>
        <p class="apto__planta">${ORD[a.planta] || esc(a.planta_texto)}</p>
        <h3 class="apto__nombre" id="apto-${a.id}-tit">${esc(a.nombre)}</h3>
        <p class="apto__porque">${esc(a.historia)}</p>
        <dl class="apto__datos">
          <div><dt>Plazas</dt><dd>${esc(a.plazas.texto)}<a class="llamada" href="#nota-plazas" aria-label="Nota sobre las plazas">*</a></dd></div>
          <div><dt>Dormitorios</dt><dd>${esc(a.dormitorios.texto)}</dd></div>${loSuyo}
        </dl>
        <a class="btn btn--linea" href="#reservar" data-reservar="${a.id}">Ver fechas de ${esc(a.nombre)}</a>
      </div>
      <div class="apto__galeria" data-aparece>
        <ul class="apto__indice" aria-label="Estancias de ${esc(a.nombre)}">${indice}</ul>
        <ul class="apto__fotos" data-serie-lista="${a.id}">${fotos}
        </ul>
      </div>
    </article>`;
});
aptos += `
    <p class="nota-plazas" id="nota-plazas">* Turismo Asturias da dos apartamentos de 4 a 5 plazas y uno de 4, sin decir cuál. Que El Salao sea el de 4 es un supuesto, a confirmar con la casa.</p>
`;

const filas = DATOS.apartamentos.map((a) => `
          <tr><th scope="row">${esc(a.nombre)}</th><td>${esc(a.planta_texto)}</td><td>${esc(a.plazas.texto)}</td><td>${esc(a.dormitorios.texto)}</td><td>${esc(a.lo_suyo)}</td></tr>`).join('');
const vistazo = `
    <div class="vistazo" id="vistazo">
      <h3>Los tres, de un vistazo</h3>
      <div class="vistazo__tabla" role="group" aria-label="Tabla de los tres apartamentos">
        <table>
          <thead><tr><th scope="col">Apartamento</th><th scope="col">Planta</th><th scope="col">Plazas*</th><th scope="col">Dormitorios</th><th scope="col">Lo suyo</th></tr></thead>
          <tbody>${filas}
          </tbody>
        </table>
      </div>
    </div>
`;

const F = path.join(B, 'index.html');
let html = fs.readFileSync(F, 'utf8');
const lineas0 = html.split('\n').length;
function poner(marca, contenido) {
  const a = `<!--${marca}-->`, z = `<!--/${marca}-->`;
  const i = html.indexOf(a), j = html.indexOf(z);
  if (i < 0 || j < i || html.indexOf(a, i + 1) >= 0) throw new Error('marca mal puesta: ' + marca);
  html = html.slice(0, i + a.length) + contenido + html.slice(j);
}
poner('apartamentos', aptos);
poner('vistazo', vistazo);
if (/[—–]/.test(aptos + vistazo)) throw new Error('raya larga en lo generado');
fs.writeFileSync(F, html);
console.log(`index.html: ${lineas0} → ${html.split('\n').length} líneas; ${DATOS.apartamentos.length} apartamentos, ${DATOS.apartamentos.reduce((n, a) => n + a.fotos.length, 0)} fotos`);
