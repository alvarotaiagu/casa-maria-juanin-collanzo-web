/* Propuesta E «La casa en maqueta» · construir.mjs: index.src.html → index.html.
   Se edita SIEMPRE index.src.html; este script pone, entre sus marcas:
   - <!--iconos-->: el sprite de img/iconos.svg (scripts/iconos.mjs, Phosphor light, MIT);
   - <!--aptos-->: los tres paneles por plantas, desde ../data/apartamentos.json (una sola fuente con B, C, D y la reserva);
   - <!--vistazo-->: la tabla «Los tres, de un vistazo» (solo en la versión Sobria del mando);
   - <!--sitios-->: «Alrededor», desde data/mundo-sitios.json (de Mundo). Mientras no exista, solo los tres sitios de
     ../ref/raw/rutas.json que ya usa la web (las mismas cifras), y lo avisa;
   - <!--minutos-->: «Llegar», los minutos en coche de ../ref/raw/rutas.json (OSRM);
   - <!--datos-fotos-->: la lista del visor (se abre por NOMBRE de foto);
   - {{veinte}}: «a veinte minutos» sale de las cifras de Fuentes de Invierno y San Isidro;
   - <img data-foto="nombre" data-sizes="…" data-ancho="…">: el <picture> con los anchos que existen (nunca amplía);
   - css/mundo.css y js/mundo.js (de Mundo): sus etiquetas solo si los ficheros existen;
   - ?v=<huella> en CSS y JS propios (la caché de Pages).
   Uso (desde e/): node construir.mjs */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const E = path.dirname(fileURLToPath(import.meta.url));
const leer = (p) => fs.readFileSync(path.join(E, p), 'utf8');
const json = (p) => JSON.parse(leer(p));
const existe = (p) => fs.existsSync(path.join(E, p));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ico = (n, w = 24) => `<svg class="ico" width="${w}" height="${w}" aria-hidden="true"><use href="#i-${n}" width="${w}" height="${w}"/></svg>`;

const DATOS = json('../data/apartamentos.json');
const FOTOS = json('../img/fotos/fotos.json');
const RUTAS = json('../ref/raw/rutas.json');
const SITIOS = existe('data/mundo-sitios.json') ? json('data/mundo-sitios.json') : null;
const foto = (n) => { const f = FOTOS.find((x) => x.nombre === n); if (!f) throw new Error('foto sin generar: ' + n); return f; };

// <picture> con los anchos que existen; «ancho» = el ancho al que se pinta como mucho (nunca más que la foto)
function picture(n, alt, sizes, { lazy = true, prioridad = false, clase = '' } = {}) {
  const f = foto(n);
  const set = (ext) => f.anchos.map((w) => `../img/fotos/${n}-${w}.${ext} ${w}w`).join(', ');
  const w0 = f.anchos.includes(800) ? 800 : f.anchos[f.anchos.length - 1];
  const alto = Math.round((f.alto / f.ancho) * w0);
  return `<picture${clase ? ` class="${clase}"` : ''}><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">`
    + `<img src="../img/fotos/${n}-${w0}.jpg" srcset="${set('jpg')}" sizes="${sizes}" width="${w0}" height="${alto}" alt="${esc(alt)}" style="--nat:${f.ancho}px"`
    + `${lazy && !prioridad ? ' loading="lazy"' : ''}${prioridad ? ' fetchpriority="high"' : ''} decoding="async"></picture>`;
}

/* ---------- los tres paneles por plantas ---------- */
const POS = {
  panera: { donde: 'La planta de abajo', corto: 'abajo', clase: 'a' },
  capitan: { donde: 'La planta de en medio', corto: 'en medio', clase: 'b' },
  salao: { donde: 'La planta de arriba', corto: 'arriba', clase: 'c' },
};
const SUB = { panera: '2.1', capitan: '2.2', salao: '2.3' };
// lo que cada uno tiene de suyo, en una frase propia (de DATOS: web de 2011 y Turismo Asturias)
const RASGO = {
  panera: 'Aquel comedor era famoso en el concejo de Aller y entre los viajeros que cruzaban el puerto de San Isidro.',
  capitan: 'Su retrato está colgado en una de las paredes del apartamento.',
  salao: 'Es el de arriba del todo: tiene vistas al valle del río Aller y a Cuérigo, el pueblo de enfrente.',
};
const nPlazas = (a) => (a.plazas.max > a.plazas.fijas ? `${a.plazas.fijas}<small>a</small>${a.plazas.max}` : String(a.plazas.max));
let aptos = '';
DATOS.apartamentos.forEach((a) => {
  const p = POS[a.id];
  const estancias = [];
  a.fotos.forEach((f) => { if (!estancias.includes(f.estancia_texto)) estancias.push(f.estancia_texto); });
  const grupos = estancias.map((e, i) => {
    const fs_ = a.fotos.filter((f) => f.estancia_texto === e);
    return `
            <li class="galeria__grupo" id="g-${a.id}-${i}" data-estancia="${a.id}-${i}" role="group" aria-label="${esc(e)}"><ul>${fs_.map((f) => `<li><button type="button" class="galeria__foto" data-visor="${f.nombre}" aria-label="Ver en grande: ${esc(f.alt)}">${picture(f.nombre, f.alt, '(min-width: 760px) 240px, 62vw')}</button></li>`).join('')}</ul></li>`;
  }).join('');
  const indice = estancias.map((e, i) => `<a href="#g-${a.id}-${i}" data-estancia="${a.id}-${i}"${i === 0 ? ' aria-current="true"' : ' aria-current="false"'}>${esc(e)}</a>`).join('');
  const primera = a.fotos[0];
  aptos += `
    <section class="apto apto--${p.clase}" id="${a.id}" aria-labelledby="t-${a.id}" data-apto="${a.id}">
      <div class="apto__hoja cartela">
        <i class="punto" data-parada="${SUB[a.id]}" data-sub aria-hidden="true"></i>
        <header class="apto__cab">
          <p class="apto__planta"><span class="apto__marca" aria-hidden="true"><i></i><i></i><i></i></span>${p.donde}</p>
          <h3 class="apto__tit" id="t-${a.id}">${esc(a.nombre)}</h3>
          <p class="apto__porque">${esc(a.historia)}</p>
        </header>
        <figure class="apto__foto"><button type="button" class="apto__foto-btn" data-visor="${primera.nombre}" aria-label="Ver en grande: ${esc(primera.alt)}">${picture(primera.nombre, primera.alt, '(min-width: 760px) 400px, 92vw')}</button></figure>
        <div class="apto__txt">
          <p class="apto__rasgo">${esc(RASGO[a.id] || a.lo_suyo)}</p>
          <dl class="apto__cifras">
            <div><dt>Personas</dt><dd><span class="cifra">${nPlazas(a)}</span></dd></div>
            <div><dt>Dormitorios</dt><dd><span class="cifra">${a.dormitorios.numero}</span><small>dobles</small></dd></div>
            <div><dt>Baño</dt><dd><span>hidromasaje</span><small>en la ducha</small></dd></div>
          </dl>
          <p class="apto__acc"><a class="btn btn--lleno" href="#reservar" data-reservar="${a.id}">Ver fechas</a></p>
        </div>
        <div class="galeria" data-galeria>
          <nav class="galeria__indice" aria-label="Estancias de ${esc(a.nombre)}">${indice}</nav>
          <ul class="galeria__tira" role="group" aria-label="Fotos de ${esc(a.nombre)}">${grupos}
          </ul>
        </div>
        <i class="punto punto--fin" data-parada="${SUB[a.id]}" data-sub aria-hidden="true"></i>
      </div>
    </section>`;
});

/* ---------- la tabla de la Sobria ---------- */
const vistazo = `
        <div class="vistazo" id="vistazo">
          <h3 class="vistazo__tit">Los tres, de un vistazo</h3>
          <div class="vistazo__tabla" role="group" aria-label="Tabla de los tres apartamentos">
            <table>
              <thead><tr><th scope="col">Apartamento</th><th scope="col">Planta</th><th scope="col">Personas</th><th scope="col">Dormitorios</th><th scope="col">Lo suyo</th><th scope="col"><span class="vh">Reservar</span></th></tr></thead>
              <tbody>${DATOS.apartamentos.map((a) => `
              <tr><th scope="row">${esc(a.nombre)}</th><td>${POS[a.id].corto}</td><td class="cifra">${a.plazas.max > a.plazas.fijas ? `${a.plazas.fijas} a ${a.plazas.max}` : a.plazas.max}</td><td>${esc(a.dormitorios.texto)}</td><td>${esc(a.lo_suyo)}</td><td><a href="#reservar" data-reservar="${a.id}">Ver fechas</a></td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;

/* ---------- Alrededor: los sitios de Mundo ---------- */
const ICO_TIPO = { nieve: 'nieve', puerto: 'monte', pueblo: 'ciudad', monumento: 'hoja', cumbre: 'monte', rio: 'pesca', zona: 'hoja' };
const TEXTO = {
  'fuentes-de-invierno': 'Estación de esquí. En casa hay guardaesquís y calientabotas.',
  'san-isidro': 'La otra estación, en lo alto del puerto, ya en la vertiente de León.',
  puerto: 'El paso hacia León por la AS-253, con las dos estaciones a un lado y a otro.',
  cuerigo: 'El pueblo de enfrente, al otro lado del río: lo que se ve desde El Salao.',
  tejo: 'A la salida de Collanzo, camino del puerto.',
  moreda: 'Por la AS-112, de camino a la A-66.',
  'picu-torres': 'Una de las cumbres del Alto Aller. Se sube andando.',
  pesca: 'Uno de los cotos más importantes del norte, desde Collanzo hasta el puente de Levinco.',
  berrea: 'En otoño, la berrea de los venados en los montes del valle.',
};
function cuando(s) {
  if (s.id === 'pesca') return '<span class="sitio__min"><span>delante de casa</span></span>';
  if (s.id === 'berrea') return '<span class="sitio__min"><span>en otoño</span></span>';
  if (s.min == null) return '<span class="sitio__min"><span>a pie</span></span>';
  if (s.a_pie) return '<span class="sitio__min"><span>andando</span></span>';
  return `<span class="sitio__min"><span class="cifra">${s.min}</span><small>min en coche</small></span>`;
}
let listaSitios;
if (SITIOS && Array.isArray(SITIOS.sitios)) listaSitios = SITIOS.sitios;
else {
  console.warn('AVISO: falta data/mundo-sitios.json (Mundo): «Alrededor» solo con los tres sitios de ../ref/raw/rutas.json');
  const D = RUTAS.destinos;
  listaSitios = [
    { id: 'fuentes-de-invierno', nombre: 'Fuentes de Invierno', tipo: 'nieve', min: D['fuentes-de-invierno'].min },
    { id: 'san-isidro', nombre: 'San Isidro', tipo: 'nieve', min: D['san-isidro'].min },
    { id: 'puerto', nombre: 'Puerto de San Isidro', tipo: 'puerto', min: D['puerto-san-isidro'].min },
  ];
}
const sitios = `
        <ul class="sitios" aria-label="Sitios alrededor de la casa">${listaSitios.map((s) => `
          <li><button type="button" class="sitio" data-sitio="${esc(s.id)}" aria-pressed="false">${ico(ICO_TIPO[s.tipo] || 'pin')}<span class="sitio__txt"><b class="sitio__nom">${esc(s.nombre)}</b><span class="sitio__desc">${esc(TEXTO[s.id] || s.nota || '')}</span></span>${cuando(s)}</button></li>`).join('')}
        </ul>`;

/* ---------- Llegar: minutos de OSRM ---------- */
const D = RUTAS.destinos;
const minutos = `
          <ul class="minutos">${['mieres', 'oviedo', 'gijon', 'aeropuerto', 'leon'].map((k) => `
            <li><span>${esc(D[k].nombre)}</span><span><span class="cifra">${D[k].min}</span> min</span></li>`).join('')}
          </ul>`;
const NUM = { 19: 'diecinueve', 20: 'veinte', 21: 'veinte', 22: 'veintidós', 15: 'quince' };
const veinte = NUM[Math.round((D['fuentes-de-invierno'].min + D['san-isidro'].min) / 2)] || String(D['san-isidro'].min);

/* ---------- el visor: la lista por nombre ---------- */
const NOMBRE_G = { panera: 'La Panera', capitan: 'El Capitán', salao: 'El Salao', casa: 'La casa' };
const lista = [];
DATOS.apartamentos.forEach((a) => a.fotos.forEach((f) => { const x = foto(f.nombre); lista.push({ n: f.nombre, g: a.id, t: NOMBRE_G[a.id] + ' · ' + f.estancia_texto, alt: f.alt, ancho: x.ancho, alto: x.alto, anchos: x.anchos }); }));
[['fachada', 'La fachada de Casa María Juanín a pleno sol: crema, bandas de ladrillo y la galería acristalada azul'], ['porche', 'El porche de la casa con hortensias en flor']]
  .forEach(([n, alt]) => { const x = foto(n); lista.push({ n, g: 'casa', t: 'La casa', alt, ancho: x.ancho, alto: x.alto, anchos: x.anchos }); });
const datosFotos = `<script type="application/json" id="datos-fotos">${JSON.stringify(lista)}</script>`;

/* ---------- montar ---------- */
let html = leer('index.src.html');
const poner = (marca, valor) => {
  if (!html.includes(marca)) throw new Error('falta la marca ' + marca);
  html = html.split(marca).join(valor);
};
poner('<!--iconos-->', leer('img/iconos.svg').trim());
poner('<!--aptos-->', aptos);
poner('<!--vistazo-->', vistazo);
poner('<!--sitios-->', sitios);
poner('<!--minutos-->', minutos);
poner('<!--datos-fotos-->', datosFotos);
poner('{{veinte}}', veinte);
html = html.replace(/\$\{I:([a-z-]+)(?::(\d+))?\}/g, (_, n, w) => ico(n, w ? +w : 24));
// <img data-foto="nombre" data-alt="…" data-sizes="…" [data-prioridad]> → <picture>
html = html.replace(/<img data-foto="([^"]+)" data-alt="([^"]*)" data-sizes="([^"]+)"( data-prioridad)?( data-clase="[^"]*")?>/g,
  (_, n, alt, sizes, pri, cl) => picture(n, alt, sizes, { prioridad: !!pri, clase: cl ? cl.slice(9, -1) : '' }));
// lo de Mundo, solo si ya está
if (!existe('css/mundo.css')) html = html.replace(/\s*<link rel="stylesheet" href="css\/mundo\.css">/, '');
if (!existe('js/mundo.js')) html = html.replace(/\s*<script src="js\/mundo\.js" defer><\/script>/, '');
// ?v=<huella> (la caché de Pages)
html = html.replace(/(href|src)="((?:css|js)\/[a-z0-9-]+\.(?:css|js))"/g, (m, at, p) => {
  if (!existe(p)) throw new Error('no existe ' + p);
  const h = crypto.createHash('sha1').update(fs.readFileSync(path.join(E, p))).digest('hex').slice(0, 8);
  return `${at}="${p}?v=${h}"`;
});
if (/\{\{|\$\{I:|<!--(aptos|sitios|minutos|vistazo|iconos)-->/.test(html)) throw new Error('queda alguna marca sin poner');
fs.writeFileSync(path.join(E, 'index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB', SITIOS ? `· ${listaSitios.length} sitios de Mundo` : '· SIN los sitios de Mundo');
