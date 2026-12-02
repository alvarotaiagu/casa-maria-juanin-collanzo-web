/* Verificación de la propuesta E «La casa en maqueta» (agente Web). Playwright, UN navegador, escala 1, sin capturas.
   Uso (desde e/, con el turno compartido):  node ../scripts/turno.mjs node verificar.mjs
            node ../scripts/turno.mjs node verificar.mjs 3 7      (solo esos bloques, para depurar)
   Servidor propio en el puerto 8974 que sirve la RAÍZ del repo (rutas ../). El 3D NO se pinta: el navegador arranca
   con --disable-3d-apis, la página se abre con ?sin-webgl y Three.js (vendor/) se corta con route.abort(). Del mundo
   se comprueba el contrato con un MUNDO DE PRUEBA (js/mundo.js sustituido por uno que apunta cómo lo monta la Web y qué
   eventos le llegan) y una pasada con el js/mundo.js de Mundo: que su plan B sustituye al respaldo sin errores.
   Todo con movimiento reducido salvo el bloque 14, una vez y al final. Mide comportamiento, no aspecto.
   Tope propio: 8 minutos (para no quedarse con el turno). */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');

const E = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(E, '..');
const PUERTO = 8974;
const SOLO = process.argv.slice(2).map(Number).filter(Boolean);
const toca = (n) => !SOLO.length || SOLO.includes(n);
const TOPE = setTimeout(() => { console.error('\nTOPE de 8 minutos: se corta la prueba'); process.exit(4); }, 8 * 60 * 1000);
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RAIZ, p);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
servidor.on('error', (e) => { console.error(`El puerto ${PUERTO} está ocupado (¿otra sesión?): ${e.message}`); process.exit(2); });
await new Promise((r) => servidor.listen(PUERTO, r));
const BASE = `http://localhost:${PUERTO}/e/`;
const HOY = '2026-12-01';
const PAG = `${BASE}index.html?sin-webgl&fecha=${HOY}&motor-hoy=${HOY}`;

const fallos = [];
let nOk = 0;
const comprobar = (cond, m, detalle) => { if (cond) { nOk++; console.log('  ok     ' + m); } else { fallos.push(m); console.log('  FALLO  ' + m + (detalle !== undefined ? ' → ' + JSON.stringify(detalle).slice(0, 600) : '')); } };
const nota = (m) => console.log('  ·      ' + m);
const bloque = (t) => console.log('\n' + t);
const leer = (f) => fs.readFileSync(path.join(E, f), 'utf8');
const existe = (f) => fs.existsSync(path.join(E, f));
const json = (f) => JSON.parse(leer(f));
const textoDe = (h) => h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const LLAVE = 'juanin-e-cookies';
const sinCookies = `try { localStorage.setItem('${LLAVE}', '1'); } catch (e) {}`;
const SIT = existe('data/mundo-sitios.json') ? json('data/mundo-sitios.json') : null;
const RUTAS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ref/raw/rutas.json'), 'utf8'));
const MUNDO_REAL = existe('js/mundo.js') && fs.statSync(path.join(E, 'js/mundo.js')).size > 200;

// el mundo de prueba: apunta cómo lo monta la Web y qué le llega (no pinta nada)
const MUNDO_PRUEBA = `(function () {
  var J = (window.Juanin = window.Juanin || {});
  var reg = (window.__mundo = { montajes: [], destruidos: 0, s: [], sitios: [], densidad: [], portadas: [], resize: 0 });
  addEventListener('juanin:portada', function (e) { reg.portadas.push(e.detail.portada + '/' + e.detail.encuadre); });
  addEventListener('juanin:recorrido', function (e) { reg.s.push(e.detail.s); });
  addEventListener('juanin:sitio', function (e) { reg.sitios.push(e.detail.id); });
  addEventListener('juanin:densidad', function (e) { reg.densidad.push(e.detail.densidad); });
  addEventListener('juanin:resize', function () { reg.resize++; });
  J.mundo = { montar: function (el, o) {
    reg.montajes.push(o);
    el.dataset.vista = o.webgl ? '3d' : 'plano';
    var p = document.createElement('div'); p.className = 'planb-prueba'; p.textContent = 'plan B de prueba'; el.appendChild(p);
    return { destruir: function () { reg.destruidos++; if (p.parentNode) p.parentNode.removeChild(p); } };
  } };
})();`;

/* ================= 1. archivos (sin navegador) ================= */
if (toca(1)) {
  bloque('1. Archivos, textos, datos y contrato');
  const html = leer('index.html'), src = leer('index.src.html');
  const css = leer('css/base.css') + leer('css/estilos.css');
  comprobar(/^<!DOCTYPE html>\s*<html lang="es">\s*<head>\s*<meta charset="utf-8">\s*<meta name="robots" content="noindex, nofollow">/.test(html), 'charset lo primero, noindex, nofollow justo detrás y lang="es"');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const rep = ids.filter((x, i) => ids.indexOf(x) !== i);
  comprobar(!rep.length && !/<!--(iconos|aptos|vistazo|sitios|minutos|datos-fotos)-->/.test(html) && !/\{\{|\$\{I:/.test(html), `ids únicos (${ids.length}) y todas las marcas de construir.mjs puestas`, [...new Set(rep)]);
  const t = textoDe(html);
  comprobar(!/[—–]/.test(t), 'ni una raya (— ni –) en el texto visible', (t.match(/.{30}[—–].{30}/g) || []).slice(0, 3));
  // la página generada está al día con su fuente
  const marca = (s) => s.replace(/\?v=[0-9a-f]{8}/g, '');
  comprobar(fs.statSync(path.join(E, 'index.html')).mtimeMs >= fs.statSync(path.join(E, 'index.src.html')).mtimeMs, 'index.html generado después de su index.src.html (node construir.mjs)');
  // archivos enlazados
  const rutas = new Set();
  for (const m of html.matchAll(/(src|srcset|href)="([^"]+)"/g)) for (const parte of (m[1] === 'srcset' ? m[2].split(',') : [m[2]])) {
    const r = parte.trim().split(/\s+/)[0].split('?')[0];
    if (r && !/^(https?:|mailto:|tel:|#|data:)/.test(r)) rutas.add(r);
  }
  const faltan = [...rutas].filter((r) => !fs.existsSync(path.join(E, r)));
  comprobar(!faltan.length, `existen los ${rutas.size} archivos que enlaza la página`, faltan);
  // la letra: propia, autoalojada, y ninguna de las otras propuestas ni de Apartantiguo
  comprobar(/font-family: "SUSE"/.test(css) && /font-family: "SUSE Mono"/.test(css) && ['suse-latin.woff2', 'suse-latin-ext.woff2', 'suse-mono-latin.woff2', 'suse-mono-latin-ext.woff2'].every((f) => existe('fuentes/' + f)) && !/fonts\.(googleapis|gstatic)\.com/.test(html + css), 'la letra: SUSE y SUSE Mono, autoalojadas (sin Google Fonts)');
  const ajenas = ['Instrument Sans', 'Michroma', 'Radio Canada', 'B612', 'Libre Baskerville', 'Proza Libre', 'Rozha One', 'Besley', 'Funnel'];
  comprobar(!ajenas.some((f) => (html + css).includes(f)), 'ninguna letra de A, B, C, D ni de Apartantiguo', ajenas.filter((f) => (html + css).includes(f)));
  comprobar(html.includes('<script src="../propuestas.js" defer></script>'), 'carga el selector de propuestas (../propuestas.js)');
  // datos de DATOS, tal cual
  const datos = ['669 75 02 09', '985 487 417', 'AT0510', '14', 'Tres apartamentos en el antiguo ultramarinos de la familia', '4,9', 'de 5 en Google, con 56 reseñas', '9,6', 'de 10 en Booking, con 66 comentarios', 'Notas a 24 de noviembre de 2026', 'Entrada', '14:00', '12:00', 'Bajo petición', 'A-66, salida 97', 'AS-112', 'Feve', 'Alsa'];
  comprobar(datos.every((d) => t.includes(d)), 'los datos de DATOS: teléfonos, AT0510, plazas, notas fechadas, horarios, mascotas y cómo llegar', datos.filter((d) => !t.includes(d)));
  const frases = ['«La propietaria muy atenta, hasta te recibe con unos dulces.»', '«Lugar encantador y la dueña muy amable, muy agradecida por el trato recibido.»', '«Excelente atención por parte de los propietarios, muy atentos en todo momento.»'];
  comprobar(frases.every((f) => t.includes(f)) && (t.match(/En Google/g) || []).length >= 3, 'las tres frases de Google tal cual, sin autor');
  comprobar(!/@[a-z0-9-]+\.[a-z]{2,}/i.test(html.replace(/@media|@keyframes|@font-face|@supports/g, '')) && !/mailto:/.test(html), 'sin correo (depende del dominio caducado)');
  comprobar(!/616 857 044|616857044/.test(html), 'sin el 616 (a PENDIENTES)');
  comprobar(/a veinte minutos de Fuentes de Invierno y San Isidro/.test(t) && !/\b15 min|quince minutos/.test(t), 'manda OSRM: «a veinte minutos», nada de 15');
  comprobar(!/\d+\s*radios|radios? (Philips|Telefunken|Grundig|Iberia|Werner|Saba)/i.test(t), 'sin cifras ni marcas de radios');
  comprobar(!/\b(19|20)\d\d\b/.test(t.replace(/2006|2011|2021|2026/g, '')) && !/berrea[^.]*\d|temporada de esquí[^.]*\d/i.test(t), 'sin fechas inventadas (solo 2006, 2011, 2021 y 2026, que constan)');
  comprobar(!/Juan Pérez|nuestro restaurante/i.test(t), 'nada del relleno de su web de 2023');
  comprobar(!/TODO/.test(t) && !/lorem|ipsum|\[PENDIENTE\]/i.test(t), 'sin TODO, lorem ni [PENDIENTE]');
  // minutos: los de Mundo (data/mundo-sitios.json) en «Alrededor» y los de OSRM (rutas.json) en «Llegar»
  if (SIT) {
    const mal = SIT.sitios.filter((s) => {
      const i = html.indexOf(`data-sitio="${s.id}"`);
      if (i < 0) return true;
      const b = textoDe(html.slice(i, html.indexOf('</li>', i)));
      return s.min != null && !s.a_pie && s.id !== 'pesca' ? !b.includes(`${s.min} min`) : /\d+ min/.test(b);
    });
    comprobar(!mal.length, `«Alrededor»: los ${SIT.sitios.length} sitios de Mundo, cada uno con sus minutos (o «andando», «a pie»)`, mal.map((s) => s.id));
  } else nota('aún no está data/mundo-sitios.json');
  const D = RUTAS.destinos;
  const malR = ['mieres', 'oviedo', 'gijon', 'aeropuerto', 'leon'].filter((k) => !t.includes(`${D[k].nombre} ${D[k].min} min`));
  comprobar(!malR.length, '«Llegar»: los minutos de OSRM (../ref/raw/rutas.json)', malR);
  // contrato con Mundo
  comprobar(/<main id="contenido">\s*(<!--[\s\S]*?-->\s*)?<div data-modulo="mundo" class="mundo" id="mundo">/.test(html), 'contrato: el hueco <div data-modulo="mundo" class="mundo"> justo después de abrir <main>');
  comprobar(html.indexOf('<script src="js/ahora.js') > 0 && html.indexOf('<script src="js/ahora.js') < html.indexOf('<script src="js/main.js') && !/js\/ahora\.js[^>]*defer/.test(html) && !/three[^"]*\.js/.test(html), 'contrato: js/ahora.js antes que los demás y sin defer; la Web no carga Three.js');
  if (MUNDO_REAL) comprobar(/<script src="js\/mundo\.js[^"]*" defer><\/script>/.test(html), 'contrato: js/mundo.js (de Mundo) cargado con defer');
  if (existe('css/mundo.css')) comprobar(/href="css\/mundo\.css/.test(html), 'contrato: css/mundo.css (de Mundo) enlazado');
  else nota('aún no está css/mundo.css (Mundo)');
  const base = leer('css/base.css');
  const vars = ['--fondo', '--superficie', '--texto', '--texto-suave', '--ladrillo', '--galeria', '--crema', '--acento', '--linea', '--letra-titular', '--letra-texto', '--letra-cifras'];
  comprobar(vars.every((v) => base.includes(v + ':')) && /--ladrillo: #945F54;/.test(base) && /--galeria: #204781;/.test(base), 'contrato: las variables comunes en css/base.css, con el ladrillo #945F54 y la galería #204781', vars.filter((v) => !base.includes(v + ':')));
  const paradas = [...html.matchAll(/data-parada="([\d.]+)"/g)].map((m) => m[1]).join(' ');
  comprobar(paradas === '0 1 2 2.1 2.1 2.2 2.2 2.3 2.3 3 3 4 5 6', 'las paradas en orden: 0, 1, 2, dos 2.1, dos 2.2, dos 2.3, dos 3 (la hoja), 4, 5 y 6', paradas);
  comprobar(['panera', 'capitan', 'salao'].every((id) => new RegExp(`<section class="apto[^"]*" id="${id}"`).test(html)), 'los tres paneles con el id que manda juanin:apartamento (panera, capitan, salao)');
  // la receta de borrado del mando, sobre copias en memoria
  const quitar = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); return i < 0 || j < 0 ? null : s.slice(0, i) + s.slice(j + b.length); };
  let s1 = quitar(src, '// MANDO DE MAQUETA', '// fin del MANDO DE MAQUETA');
  s1 = s1 && quitar(s1, '<!-- MANDO DE MAQUETA (no viaja', '<!-- fin del MANDO DE MAQUETA -->');
  s1 = s1 && quitar(s1, '<!-- MANDO DE MAQUETA: la tabla', '<!-- fin del MANDO DE MAQUETA -->');
  if (s1) s1 = s1.replace('<!--vistazo-->', '');
  const j1 = quitar(leer('js/main.js'), '/* ============ 15. MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  const c1 = quitar(leer('css/estilos.css'), '/* ============ MANDO DE MAQUETA', '/* fin del MANDO DE MAQUETA */');
  comprobar(s1 && j1 && c1 && !/id="mando"|#mando|data-densidad|data-color|\.mando|revision|color-ladrillo|color-monte|class="vistazo/.test(s1 + j1 + c1), 'la receta de borrado del mando (README) no deja rastro en index.src.html, main.js ni estilos.css', [!!s1, !!j1, !!c1, ((s1 || '') + (j1 || '') + (c1 || '')).match(/.{0,40}(id="mando"|#mando|data-densidad|data-color|\.mando|revision|color-ladrillo|color-monte|class="vistazo).{0,20}/g)]);
}

const browser = await chromium.launch({ args: ['--disable-3d-apis', '--disable-gpu'] });
try {
  async function nueva({ mundo = 'prueba', cookies = false, ...opts } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce', ...opts });
    await ctx.route(/\/vendor\/three[^/]*\.js/, (r) => r.abort());
    await ctx.route(/\/js\/mundo\/escena\.js/, (r) => r.abort());
    await ctx.route('https://www.google.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>mapa</title><p>mapa</p>' }));
    if (mundo === 'prueba') await ctx.route(/\/e\/js\/mundo\.js/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MUNDO_PRUEBA }));
    if (!cookies) await ctx.addInitScript(sinCookies);
    const page = await ctx.newPage();
    const errores = [], rotos = [];
    page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    page.on('pageerror', (e) => errores.push(String(e)));
    page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(`http://localhost:${PUERTO}`)) rotos.push(r.status() + ' ' + r.url()); });
    return { ctx, page, errores, rotos };
  }
  const ir = (page, url = PAG) => page.goto(url, { waitUntil: 'load' }).then(() => page.waitForFunction(() => window.Juanin && window.Juanin.web && document.fonts.status === 'loaded', null, { timeout: 10000 }));
  // baja con la rueda en pasos hasta y (los ScrollTrigger no hacen falta: es scroll nativo)
  const bajarA = async (page, y) => { await page.evaluate((y) => window.scrollTo(0, y), y); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); };
  const sAhora = (page) => page.evaluate(() => window.Juanin.recorrido.s());

  /* ================= 2. carga, consola y el contrato con el mundo de prueba ================= */
  if (toca(2)) {
    bloque('2. Carga, consola, letra y contrato (mundo de prueba)');
    const { ctx, page, errores, rotos } = await nueva();
    await ir(page);
    const f = await page.evaluate(() => ({ suse: document.fonts.check('600 20px "SUSE"'), mono: document.fonts.check('500 20px "SUSE Mono"'), h1: getComputedStyle(document.querySelector('.portada__nombre')).fontFamily, cifra: getComputedStyle(document.querySelector('.cotas .cifra')).fontFamily }));
    comprobar(f.suse && f.mono && /^"?SUSE"?/.test(f.h1) && /SUSE Mono/.test(f.cifra), 'la letra carga: SUSE en titulares y texto, SUSE Mono en las cifras', f);
    const m = await page.evaluate(() => ({ montajes: window.__mundo.montajes, vista: document.getElementById('mundo').dataset.vista, planb: !!document.querySelector('#mundo .planb-prueba'), boton: !document.getElementById('vista').hidden, txt: document.getElementById('vista').textContent.trim() }));
    comprobar(m.montajes.length === 1 && m.montajes[0].webgl === false && m.montajes[0].movimiento === false && m.montajes[0].densidad === 'maqueta' && m.montajes[0].ligera === false, 'Juanin.mundo.montar(el, { movimiento, densidad, webgl, ligera }) una vez, con ?sin-webgl → webgl: false', m.montajes);
    comprobar(m.planb && m.boton && m.txt === 'Ver en 3D', 'el botón dice lo que de verdad se ve (plano → «Ver en 3D»)', m);
    // s a lo largo de la página
    const alto = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const ss = [];
    for (let y = 0; y <= alto; y += 160) { await bajarA(page, y); ss.push(await sAhora(page)); }
    const sube = ss.every((v, i) => i === 0 || v >= ss[i - 1] - 1e-6);
    comprobar(sube && ss[0] === 0 && Math.abs(ss[ss.length - 1] - 6) < 1e-6, `s sube de 0 a 6 sin volver atrás (${ss.length} medidas)`, ss.filter((v, i) => i && v < ss[i - 1]));
    const reg = await page.evaluate(() => window.__mundo.s.length);
    comprobar(reg > 20, `juanin:recorrido llega al mundo en cada cambio (${reg} eventos)`);
    // dentro de cada panel s se queda en su 2.x (dos marcadores iguales)
    const quieto = [];
    for (const id of ['panera', 'capitan', 'salao']) {
      const r = await page.evaluate((id) => { const p = document.querySelectorAll(`#${id} [data-parada]`); const a = p[0].getBoundingClientRect().top + scrollY, b = p[1].getBoundingClientRect().top + scrollY; return { a: a - innerHeight / 2, b: b - innerHeight / 2, k: +p[0].dataset.parada }; }, id);
      await bajarA(page, r.a + 20); const s1 = await sAhora(page);
      await bajarA(page, (r.a + r.b) / 2); const s2 = await sAhora(page);
      await bajarA(page, r.b - 20); const s3 = await sAhora(page);
      quieto.push({ id, k: r.k, s1, s2, s3, ok: [s1, s2, s3].every((v) => Math.abs(v - r.k) < 1e-6) && r.b - r.a > 100 });
    }
    comprobar(quieto.every((q) => q.ok), 'mientras se lee cada apartamento s se queda en su 2.1, 2.2 o 2.3', quieto);
    // la hoja: s = 3 y el botón se esconde
    const h = await page.evaluate(() => { const p = document.querySelectorAll('#todos > [data-parada]'); return [p[0].getBoundingClientRect().top + scrollY - innerHeight / 2, p[1].getBoundingClientRect().top + scrollY - innerHeight / 2]; });
    await bajarA(page, (h[0] + h[1]) / 2);
    const zona = await page.evaluate(() => ({ s: window.Juanin.recorrido.s(), zona: document.documentElement.dataset.zona, vis: getComputedStyle(document.getElementById('vista')).visibility, opaca: getComputedStyle(document.querySelector('#todos')).backgroundColor }));
    comprobar(zona.s === 3 && zona.zona === 'hoja' && zona.vis === 'hidden' && !/rgba\(.*, 0\)|transparent/.test(zona.opaca), 'en «Lo de todos» la hoja opaca tapa el mundo: s = 3, sin «Ver plano»', zona);
    // juanin:sitio
    await page.evaluate(() => document.getElementById('alrededor').scrollIntoView());
    const b1 = page.locator('.sitio').first();
    await b1.click(); await b1.click();
    await page.locator('.sitio').nth(1).click();
    const sit = await page.evaluate(() => ({ sitios: window.__mundo.sitios, pres: [...document.querySelectorAll('.sitio')].map((b) => b.getAttribute('aria-pressed')) }));
    const id0 = await b1.getAttribute('data-sitio'), id1 = await page.locator('.sitio').nth(1).getAttribute('data-sitio');
    comprobar(JSON.stringify(sit.sitios) === JSON.stringify([id0, null, id1]) && sit.pres.filter((p) => p === 'true').length === 1, 'tocar un sitio emite juanin:sitio { id }, tocarlo otra vez { id: null }, y solo uno queda marcado', sit);
    // juanin:apartamento → su panel
    for (const id of ['salao', 'panera']) {
      await page.evaluate((id) => document.dispatchEvent(new CustomEvent('juanin:apartamento', { detail: { id }, bubbles: true })), id);
      await page.waitForTimeout(450);
      const top = await page.evaluate((id) => document.querySelector(`#${id} .cartela`).getBoundingClientRect().top, id);
      comprobar(top > 40 && top < 140, `juanin:apartamento { id: "${id}" } lleva a su panel (arriba, bajo la cabecera)`, top);
    }
    // «Ver en 3D» / «Ver plano»
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.click('#vista');
    await page.waitForTimeout(100);
    const v2 = await page.evaluate(() => ({ m: window.__mundo.montajes.map((o) => o.webgl), d: window.__mundo.destruidos, txt: document.getElementById('vista').textContent.trim(), sin: document.documentElement.classList.contains('sin-webgl') }));
    comprobar(v2.m.join() === 'false,true' && v2.d === 1 && v2.txt === 'Ver plano', '«Ver en 3D» destruye el mundo y lo vuelve a montar con webgl: true; el botón pasa a «Ver plano»', v2);
    await page.click('#vista');
    const v3 = await page.evaluate(() => window.__mundo.montajes.map((o) => o.webgl).join());
    comprobar(v3 === 'false,true,false', '«Ver plano» lo vuelve a montar sin WebGL', v3);
    const pos = await page.evaluate(() => { const r = document.getElementById('vista').getBoundingClientRect(); return { left: r.left, bottom: innerHeight - r.bottom }; });
    comprobar(pos.left < 80 && pos.bottom < 40, '«Ver plano» abajo a la izquierda (el selector de propuestas va a la derecha)', pos);
    comprobar(!errores.length && !rotos.length, 'consola limpia y ningún 404', { errores, rotos });
    await ctx.close();
  }

  /* ================= 3. el mundo de Mundo, sin WebGL ================= */
  if (toca(3)) {
    bloque('3. El js/mundo.js de Mundo, sin WebGL (Three.js cortado)');
    if (!MUNDO_REAL) nota('aún no está js/mundo.js de Mundo: se salta');
    else {
      const { ctx, page, errores, rotos } = await nueva({ mundo: 'real' });
      await ir(page);
      await page.waitForFunction(() => { const el = document.getElementById('mundo'); return el.dataset.montado === '1' || el.classList.contains('sin-modulo'); }, null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(800);
      const r = await page.evaluate(() => { const el = document.getElementById('mundo'); return { montado: el.dataset.montado, vista: el.dataset.vista, respaldo: !!el.querySelector('.mundo__respaldo'), hijos: el.children.length, sinModulo: el.classList.contains('sin-modulo'), canvasWebgl: [...el.querySelectorAll('canvas')].some((c) => { try { return !!c.getContext && false; } catch (e) { return false; } }), boton: document.getElementById('vista').textContent.trim() }; });
      comprobar(r.montado === '1' && !r.sinModulo && r.vista === 'plano' && r.hijos > 0, 'Mundo monta su plan B (data-vista="plano") en el hueco', r);
      comprobar(r.boton === 'Ver en 3D', 'el botón dice «Ver en 3D» con el plan B de Mundo', r.boton);
      for (const y of [0.25, 0.5, 0.75, 1]) await bajarA(page, y * await page.evaluate(() => document.documentElement.scrollHeight - innerHeight));
      await page.waitForTimeout(300);
      const malos = errores.filter((e) => !/three|escena\.js|WebGL|net::ERR_FAILED|Failed to fetch dynamically/i.test(e));
      comprobar(!malos.length && !rotos.filter((x) => !/vendor\/three|escena\.js/.test(x)).length, 'sin errores ni 404 con el mundo de Mundo recorriendo la página', { malos, rotos });
      await ctx.close();
    }
  }

  /* ================= 4. cookies en cuatro pasos ================= */
  if (toca(4)) {
    bloque('4. Aviso de cookies (cuatro pasos)');
    const { ctx, page } = await nueva({ cookies: true });
    await ir(page);
    const v1 = await page.isVisible('#cookies');
    await page.click('#ck-si');
    const v2 = await page.isVisible('#cookies');
    const k = await page.evaluate((l) => localStorage.getItem(l), LLAVE);
    await ir(page);
    const v3 = await page.isVisible('#cookies');
    await page.evaluate((l) => localStorage.removeItem(l), LLAVE);
    await ir(page);
    const v4 = await page.isVisible('#cookies');
    comprobar(v1 && !v2 && k === '1' && !v3 && v4, 'sale la primera vez, «Entendido» lo cierra y lo guarda, al recargar no sale, sin la clave vuelve', { v1, v2, k, v3, v4 });
    await page.click('#ck-si');
    await page.click('#abrir-cookies');
    comprobar(await page.isVisible('#cookies'), '«Preferencias de cookies» del pie lo vuelve a abrir');
    await ctx.close();
  }

  /* ================= 5. mapa a petición ================= */
  if (toca(5)) {
    bloque('5. Mapa de Google a petición');
    const { ctx, page } = await nueva();
    await ir(page);
    const antes = await page.locator('#mapa iframe').count();
    await page.locator('#mapa-btn').scrollIntoViewIfNeeded();
    await page.click('#mapa-btn');
    const src = await page.locator('#mapa iframe').getAttribute('src');
    comprobar(antes === 0 && /^https:\/\/www\.google\.com\/maps\?q=Apartamentos\+Casa\+Mar.*Collanzo.*&output=embed$/.test(src), 'el iframe no existe hasta pulsar, y es el de output=embed sin API key', src);
    await ctx.close();
  }

  /* ================= 6. visor por nombre y fotos nunca ampliadas ================= */
  if (toca(6)) {
    bloque('6. Visor por nombre y fotos a su tamaño');
    const { ctx, page, errores } = await nueva();
    await ir(page);
    const botones = await page.locator('[data-visor]').evaluateAll((bs) => bs.map((b) => b.dataset.visor));
    const mal = [];
    for (let i = 0; i < botones.length; i++) {
      const b = page.locator('[data-visor]').nth(i);
      await b.scrollIntoViewIfNeeded();
      await b.click();
      const n = await page.evaluate(() => document.getElementById('visor-img').dataset.nombre);
      if (n !== botones[i]) mal.push([botones[i], n]);
      await page.keyboard.press('Escape');
    }
    comprobar(!mal.length && botones.length >= 15, `cada una de las ${botones.length} fotos abre el visor con ella misma`, mal);
    await page.locator('#panera .galeria__foto').first().click();
    const serie = await page.evaluate(() => window.Juanin.visor.estado().serie);
    await page.click('#visor-sig');
    const n2 = await page.evaluate(() => document.getElementById('visor-img').dataset.nombre);
    comprobar(serie.every((n) => n.startsWith('panera')) && n2 === serie[1], 'el visor recorre solo las fotos de ese apartamento', { serie, n2 });
    await page.keyboard.press('Escape');
    // ninguna foto se pinta más grande que su tamaño natural, en escritorio y en móvil
    for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(vp);
      await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; }));
      await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
      const grandes = await page.evaluate(() => [...document.querySelectorAll('main img, .referencia img')].filter((i) => i.naturalWidth && i.offsetParent).map((i) => { const nat = parseFloat(getComputedStyle(i).getPropertyValue('--nat')) || 0; return { src: i.currentSrc.split('/').pop(), w: i.getBoundingClientRect().width, nat, natural: i.naturalWidth }; }).filter((x) => x.nat && x.w > x.nat + 1));
      comprobar(!grandes.length, `${vp.width} px: ninguna foto se pinta por encima de su tamaño de origen`, grandes);
    }
    comprobar(!errores.length, 'consola limpia', errores);
    await ctx.close();
  }

  /* ================= 7. el simulador ================= */
  if (toca(7)) {
    bloque('7. Simulador de reservas (demostración)');
    const { ctx, page, errores } = await nueva();
    await ir(page);
    await page.waitForFunction(() => window.__motor && window.Juanin.motor && window.__motor.APTOS[0].fotos, null, { timeout: 8000 });
    // «Ver fechas» de El Capitán → el simulador con El Capitán
    await page.locator('#capitan [data-reservar]').click();
    await page.waitForTimeout(300);
    const e1 = await page.evaluate(() => ({ apt: window.Juanin.motor.estado.apartamento, top: document.querySelector('#reservar .cartela').getBoundingClientRect().top }));
    comprobar(e1.apt === 'capitan' && e1.top < 160, '«Ver fechas» de un panel lleva al simulador con ese apartamento elegido', e1);
    const m = await page.evaluate(() => {
      const M = window.__motor, J = window.Juanin.motor;
      const r = {};
      r.alta = [M.esAlta('2026-11-26'), M.esAlta('2026-11-25'), M.esAlta('2027-03-28'), M.esAlta('2027-03-29')]; // Pascua 2027: 28 de marzo
      r.precios = [M.precioNoche('2027-06-10'), M.precioNoche('2027-01-10'), M.precioNoche('2026-12-31')];
      r.T = M.T;
      J.apartamento('salao'); J.personas(5);
      r.aforo = !!document.querySelector('.motor__aforo');
      J.apartamento('panera');
      // busca dos noches libres en junio de 2027 para La Panera
      let ok = false;
      for (let d = 1; d < 25 && !ok; d++) { const a = `2027-06-${String(d).padStart(2, '0')}`, b = `2027-06-${String(d + 2).padStart(2, '0')}`; ok = J.fechas(a, b); }
      r.fechas = ok;
      r.total = document.querySelector('[data-total]') && document.querySelector('[data-total]').textContent;
      r.supletoria = /Cama supletoria/.test(document.querySelector('.desglose').textContent);
      r.minimo = J.fechas('2027-06-20', '2027-06-21');
      document.querySelector('[data-acc="seguir"]').click();
      r.loc = J.estado.localizador;
      r.demo = !!document.getElementById('motor-demo-hecho');
      r.planta = document.querySelector('.confirmacion').textContent.includes('la planta de abajo');
      return r;
    });
    comprobar(m.alta.join() === 'true,false,true,false', 'temporada alta del 26 de noviembre a fin de Semana Santa (Pascua incluida)', m.alta);
    comprobar(m.precios.join() === '85,115,150' && m.T.supletoria === 12 && m.T.minimo_noches === 2, 'tarifas del supuesto: 85 baja, 115 alta, 150 Nochevieja, 12 la supletoria, mínimo 2', m);
    comprobar(m.aforo, 'El Salao con 5 personas: avisa de que no caben y ofrece los otros');
    comprobar(m.fechas && /^(2\d\d|1\d\d)(,\d+)? €$/.test((m.total || '').replace(/\s/g, ' ').replace(' €', ' €')) && m.supletoria && m.minimo === false, 'dos noches de junio en La Panera para 5: total con la cama supletoria; una noche sola no vale', m);
    comprobar(/^JUANIN-\d{6}-P$/.test(m.loc) && m.demo && m.planta, 'la confirmación de muestra: localizador JUANIN-AAMMDD-P, «la planta de abajo» y el aviso de demostración', m);
    comprobar(await page.isVisible('#demo-sello') && /no se envía ni se guarda nada/.test(await page.textContent('#demo-sello')), 'el sello de «Demostración» a la vista');
    comprobar(!errores.length, 'consola limpia', errores);
    await ctx.close();
  }

  /* ================= 8. móvil: anchos, menú, portada ================= */
  if (toca(8)) {
    bloque('8. Móvil: sin scroll lateral, menú, portada');
    const { ctx, page } = await nueva({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    for (const vp of [[360, 640], [375, 667], [390, 844], [768, 1024], [1280, 800]]) {
      await page.setViewportSize({ width: vp[0], height: vp[1] });
      await ir(page);
      const r = await page.evaluate(() => {
        const ancho = document.documentElement.scrollWidth, vw = innerWidth;
        const fuera = [...document.querySelectorAll('main *, footer *')].filter((el) => { const b = el.getBoundingClientRect(); return b.width && (b.right > vw + 1) && getComputedStyle(el).position !== 'fixed' && !el.closest('.galeria__tira, .vistazo__tabla, .mundo'); }).slice(0, 4).map((el) => el.className || el.tagName);
        const ref = document.querySelector('.referencia').getBoundingClientRect(), tx = document.querySelector('.portada__in').getBoundingClientRect(), cab = document.getElementById('cab').getBoundingClientRect();
        const pisa = !(ref.bottom <= tx.top || ref.top >= tx.bottom || ref.right <= tx.left || ref.left >= tx.right);
        const cta = document.querySelector('.portada__acc .btn').getBoundingClientRect();
        const nav = document.querySelector('.cab__in'); const navAlto = nav.getBoundingClientRect().height;
        return { ancho, vw, fuera, pisa, refBajoCab: ref.top >= cab.bottom - 1, ctaVisible: cta.bottom <= innerHeight || innerWidth < 700, navAlto };
      });
      comprobar(r.ancho <= r.vw && !r.fuera.length && !r.pisa && r.refBajoCab && r.navAlto <= 80, `${vp[0]}×${vp[1]}: sin scroll lateral, la foto de la portada no pisa el texto ni la cabecera`, r);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await ir(page);
    await page.tap('#menu-btn');
    const ab = await page.evaluate(() => ({ exp: document.getElementById('menu-btn').getAttribute('aria-expanded'), vis: getComputedStyle(document.getElementById('menu-movil')).visibility, alto: document.getElementById('menu-movil').getBoundingClientRect().height }));
    await page.tap('#menu-btn');
    const ce = await page.evaluate(() => document.getElementById('menu-btn').getAttribute('aria-expanded'));
    await page.tap('#menu-btn');
    await page.tap('#menu-movil a[href="#reservar"]');
    await page.waitForTimeout(400);
    const fue = await page.evaluate(() => ({ menu: document.body.classList.contains('menu'), top: document.querySelector('#reservar .cartela').getBoundingClientRect().top }));
    comprobar(ab.exp === 'true' && ab.vis === 'visible' && ab.alto >= 800 && ce === 'false' && !fue.menu && fue.top < 160, 'menú móvil: abre a toda la pantalla, el botón lo cierra, y un enlace lleva a su sección y lo cierra', { ab, ce, fue });
    await ctx.close();
  }

  /* ================= 9. la barra del móvil no rehace nada; recargar a media página ================= */
  if (toca(9)) {
    bloque('9. Barra del móvil y recarga a media página');
    const { ctx, page } = await nueva({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await ir(page);
    // fijar los svh (Playwright sí los cambia con el alto: daría un falso salto)
    await page.addStyleTag({ content: '.portada{min-height:844px!important}.descenso{height:1266px!important}.casa,.abre,.alrededor,.reservar,.llegar,.opiniones{padding-top:439px!important}.apto{padding-top:422px!important}.hoja{margin-top:388px!important}.llegar__fin{height:523px!important;padding-bottom:59px!important}' });
    await page.evaluate(() => window.Juanin.recorrido.medir());
    await bajarA(page, 3000);
    const antes = await page.evaluate(() => ({ top: document.querySelector('#casa .cartela').getBoundingClientRect().top, res: window.__mundo.resize, p: JSON.stringify(window.Juanin.recorrido.puntos()) }));
    const tops = [];
    for (const h of [788, 844, 800, 844, 790, 844]) { await page.setViewportSize({ width: 390, height: h }); await page.waitForTimeout(260); tops.push(await page.evaluate(() => document.querySelector('#casa .cartela').getBoundingClientRect().top)); }
    const desp = await page.evaluate(() => ({ res: window.__mundo.resize, p: JSON.stringify(window.Juanin.recorrido.puntos()) }));
    comprobar(desp.res === antes.res && desp.p === antes.p && tops.every((t) => Math.abs(t - antes.top) < 1), 'la barra del móvil (±56 px de alto) no emite juanin:resize, no remide las paradas ni mueve nada', { antes: antes.top, tops, res: desp.res });
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(400);
    comprobar(await page.evaluate(() => window.__mundo.resize) === antes.res + 1, 'girar el móvil sí emite juanin:resize (una vez)');
    await page.setViewportSize({ width: 390, height: 844 });
    await bajarA(page, 2600);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(300);
    comprobar(await page.evaluate(() => scrollY) === 0, 'al recargar a media página se entra arriba');
    await ctx.close();
  }

  /* ================= 10. mando: dos versiones y tres colores (solo con ?revision) ================= */
  if (toca(10)) {
    bloque('10. Mando de maqueta (?revision)');
    const { ctx, page } = await nueva({ cookies: true });
    await ir(page);
    const sinRev = await page.evaluate(() => { const m = document.getElementById('mando'); return m.hidden && getComputedStyle(m).display === 'none'; });
    comprobar(sinRev, 'sin ?revision el mando no está (hidden y display:none)');
    await ir(page, PAG + '&revision');
    const conCk = await page.evaluate(() => document.getElementById('mando').hidden);
    await page.click('#ck-si');
    const trasCk = await page.evaluate(() => document.getElementById('mando').hidden);
    comprobar(conCk && !trasCk, 'con ?revision se aparta mientras está el aviso de cookies y aparece al cerrarlo');
    const solap = await page.evaluate(() => { const a = document.getElementById('mando').getBoundingClientRect(), b = document.getElementById('vista').getBoundingClientRect(); return !(a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right); });
    comprobar(!solap, 'el mando y «Ver plano» no se pisan');
    const nAntes = await page.evaluate(() => window.Juanin.recorrido.puntos().length);
    await page.click('[data-densidad="sobria"]');
    const so = await page.evaluate(() => ({ cls: document.documentElement.classList.contains('densidad-sobria'), tabla: getComputedStyle(document.getElementById('vistazo')).display, filas: document.querySelectorAll('#vistazo tbody tr').length, puntos: window.Juanin.recorrido.puntos().map((p) => p.k), dens: window.__mundo.densidad, url: location.search, ancho: document.documentElement.scrollWidth <= innerWidth }));
    comprobar(so.cls && so.tabla === 'block' && so.filas === 3 && so.dens.join() === 'sobria' && /densidad=sobria/.test(so.url) && so.ancho, 'Sobria: añade «Los tres, de un vistazo», emite juanin:densidad y va en la dirección', so);
    comprobar(nAntes === 14 && so.puntos.join() === '0,1,2,3,3,4,5,6', 'Sobria: sin las tres subparadas (los paneles seguidos)', { nAntes, p: so.puntos });
    const btn = async () => page.evaluate(() => getComputedStyle(document.querySelector('.portada__acc .btn--lleno')).backgroundColor);
    const c0 = await btn();
    await page.click('[data-color="ladrillo"]'); const c1 = await btn();
    await page.click('[data-color="monte"]'); const c2 = await btn();
    const casa = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--galeria').trim());
    await page.click('[data-color="galeria"]'); const c3 = await btn();
    comprobar(c0 === 'rgb(32, 71, 129)' && c1 === 'rgb(138, 86, 75)' && c2 === 'rgb(47, 93, 63)' && c3 === c0 && casa === '#204781', 'Color: Galería, Ladrillo y Monte cambian el botón de verdad; la casa (--galeria) no cambia', { c0, c1, c2, c3, casa });
    await page.click('[data-densidad="maqueta"]');
    const vu = await page.evaluate(() => ({ cls: document.documentElement.classList.contains('densidad-sobria'), dens: window.__mundo.densidad, n: window.Juanin.recorrido.puntos().length }));
    comprobar(!vu.cls && vu.dens.join() === 'sobria,maqueta' && vu.n === 14, 'se puede volver a «Maqueta»', vu);
    // BOCETOS DE PORTADA: el selector del mando (Actual, Sala, Cámara, Luna), el encuadre y el titular limpio
    const portada = () => page.evaluate(() => {
      const h = document.documentElement, ref = document.querySelector('.referencia'), tx = document.querySelector('.portada__in'), g = document.querySelector('.mando__g--boceto');
      const a = document.getElementById('mando').getBoundingClientRect(), b = document.getElementById('vista').getBoundingClientRect();
      return { cls: [...h.classList].filter((c) => /boceto|encuadre/.test(c)).join(' '), url: location.search, foto: getComputedStyle(ref).display, velo: getComputedStyle(document.querySelector('.portada'), '::before').content,
        placa: getComputedStyle(tx).backgroundColor, borde: getComputedStyle(tx).borderTopWidth, encuadre: getComputedStyle(g).display, ev: window.__mundo.portadas.join(' '),
        pulsado: [...document.querySelectorAll('#mando [data-portada][aria-pressed="true"], #mando [data-encuadre][aria-pressed="true"]')].map((x) => x.textContent).join(' '),
        pisa: !(a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right), ancho: document.documentElement.scrollWidth <= innerWidth };
    });
    const p0 = await portada();
    comprobar(p0.cls === '' && p0.foto !== 'none' && p0.velo !== 'none' && p0.encuadre === 'none' && p0.pulsado === 'Actual Fachada', 'Portada «Actual»: como estaba (la foto con cinta y el velo), sin el grupo de encuadre', p0);
    await page.click('[data-portada="sala"]');
    const p1 = await portada();
    comprobar(p1.cls === 'con-boceto boceto-sala' && /portada=sala/.test(p1.url) && !/encuadre=/.test(p1.url) && p1.ev === 'sala/fachada', 'Portada «Sala»: va en la dirección y emite juanin:portada { portada, encuadre }', p1);
    comprobar(p1.foto === 'none' && p1.velo === 'none' && p1.placa === 'rgb(248, 247, 243)' && p1.borde === '1px', 'con un boceto, el titular limpio: sin la foto con cinta, sin el velo y en una cartela', p1);
    comprobar(p1.encuadre !== 'none' && !p1.pisa && p1.ancho, 'aparece el encuadre; el mando sigue sin pisar «Ver plano» y sin scroll lateral', p1);
    await page.click('[data-encuadre="puerto"]');
    await page.click('[data-portada="luna"]');
    const p2 = await portada();
    comprobar(p2.cls === 'con-boceto encuadre-puerto boceto-luna' && /portada=luna/.test(p2.url) && /encuadre=puerto/.test(p2.url) && p2.ev === 'sala/fachada sala/puerto luna/puerto' && p2.pulsado === 'Luna Puerto', 'Encuadre «Puerto» y portada «Luna»: en la dirección, en el mando y en el evento', p2);
    await page.click('[data-portada=""]');
    const p3 = await portada();
    comprobar(p3.cls === 'encuadre-puerto' && !/portada=|encuadre=/.test(p3.url) && p3.foto !== 'none' && p3.velo !== 'none' && p3.encuadre === 'none' && /\/puerto$/.test(p3.ev) && p3.ev.split(' ').pop() === '/puerto', 'se puede volver a «Actual»: la dirección queda limpia y vuelve la portada de siempre', p3);
    // entrando con la dirección (sin el mando): la cartela del titular cabe, y en el móvil deja libre la mitad de arriba
    for (const vp of [[1280, 800], [1024, 768], [390, 844], [360, 640]]) {
      await page.setViewportSize({ width: vp[0], height: vp[1] });
      await ir(page, PAG + '&portada=camara');
      const r = await page.evaluate(() => {
        const tx = document.querySelector('.portada__in').getBoundingClientRect(), cta = document.querySelector('.portada__acc').getBoundingClientRect(), cab = document.getElementById('cab').getBoundingClientRect(), v = document.getElementById('vista');
        const vb = v.hidden ? null : v.getBoundingClientRect();
        return { cls: document.documentElement.classList.contains('boceto-camara'), top: Math.round(tx.top), bottom: Math.round(tx.bottom), right: Math.round(tx.right), cab: cab.bottom, alto: innerHeight, ancho: innerWidth, sinLateral: document.documentElement.scrollWidth <= innerWidth,
          pisaVista: !!vb && !(vb.top >= cta.bottom || vb.bottom <= cta.top || vb.left >= cta.right || vb.right <= cta.left), mando: document.getElementById('mando').hidden };
      });
      const movil = vp[0] < 760;
      comprobar(r.cls && r.mando && r.sinLateral && r.top > r.cab + 8 && r.bottom <= r.alto && (movil ? r.top > r.alto * 0.4 : r.right < r.ancho * 0.5) && !r.pisaVista,
        `${vp[0]}×${vp[1]} con ?portada=camara: la cartela del titular cabe (${movil ? 'empieza en el ' + Math.round(r.top / r.alto * 100) + ' % del alto' : 'llega al ' + Math.round(r.right / r.ancho * 100) + ' % del ancho'}), sin pisar «Ver plano»`, r);
    }
    await ctx.close();
  }

  /* ================= 11. contraste medido en el navegador ================= */
  if (toca(11)) {
    bloque('11. Contraste (WCAG) en las tres paletas');
    const { ctx, page } = await nueva();
    for (const color of ['', 'ladrillo', 'monte']) {
      await ir(page, PAG + (color ? '&revision&color=' + color : ''));
      const r = await page.evaluate(() => {
        const rgb = (s) => (s.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
        const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const fondoDe = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || (c[3] ?? 1) > 0.9) return c.slice(0, 3); } return rgb(getComputedStyle(document.body).backgroundColor); };
        const sel = ['.portada__sub', '.portada__acc .btn--lleno', '.cotas dt', '.cotas .cifra', '.capa__cuando', '.apto__planta', '.apto__rasgo', '.apto__cifras .cifra', '.galeria__indice a', '.cita figcaption', '.notas__fecha', '.notas .cifra', '.ficha__g li > span', '.condiciones__l small', '.condiciones__l .cifra', '.sitio__desc', '.sitio__min .cifra', '.alrededor__fuente', '.demo-sello', '.resumen__fino', '.motor__ley', '.llegar__nota', '.minutos .cifra', '.pie__legal', '.pie__legal a', '.sup', '.cab__lugar', '.aptos__nota', 'a.enlace, .pie__legal button'];
        const out = [];
        for (const s of sel) { const el = document.querySelector(s); if (!el) { out.push({ s, falta: true }); continue; } const c = rgb(getComputedStyle(el).color); out.push({ s, r: Math.round(ratio(c.slice(0, 3), fondoDe(el)) * 100) / 100 }); }
        return out;
      });
      const malos = r.filter((x) => x.falta || x.r < 4.5);
      comprobar(!malos.length, `paleta ${color || 'galería'}: ${r.length} textos con 4,5:1 o más (el menor, ${Math.min(...r.filter((x) => x.r).map((x) => x.r))})`, malos);
    }
    await ctx.close();
  }

  /* ================= 12. el foco con la línea de corte ================= */
  if (toca(12)) {
    bloque('12. Foco del teclado');
    const { ctx, page } = await nueva();
    await ir(page);
    const vistos = [];
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); await page.waitForTimeout(40); vistos.push(await page.evaluate(() => ({ el: document.activeElement.className || document.activeElement.tagName, vis: document.getElementById('foco').classList.contains('es-visible'), w: document.getElementById('foco').getBoundingClientRect().width }))); }
    comprobar(vistos.every((v) => v.vis && v.w > 20), 'al tabular, la línea de corte (trazo y punto con sus dos flechas) rodea lo enfocado', vistos);
    const dash = await page.evaluate(() => getComputedStyle(document.querySelector('#foco rect')).strokeDasharray);
    comprobar(/14px?,? 4px?,? 2px?,? 4/.test(dash), 'la línea es de trazo y punto', dash);
    await ctx.close();
  }

  /* ================= 13. sin JavaScript: todo se lee ================= */
  if (toca(13)) {
    bloque('13. Sin JavaScript');
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce', javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(PAG, { waitUntil: 'load' });
    const r = await page.evaluate(() => ({ sitios: [...document.querySelectorAll('.sitio')].filter((b) => b.offsetHeight && b.textContent.trim().length > 10).length, aptos: [...document.querySelectorAll('.apto .cartela')].filter((c) => getComputedStyle(c).opacity === '1').length, respaldo: !!document.querySelector('#mundo .mundo__respaldo'), sinjs: !!document.querySelector('.motor__sinjs'), cookies: document.getElementById('cookies').hidden }));
    comprobar(r.sitios >= 3 && r.aptos === 3 && r.respaldo && r.sinjs && r.cookies, 'sin JS: los sitios se leen como lista, los tres paneles a la vista, el respaldo del mundo y el teléfono en el simulador', r);
    await ctx.close();
  }

  /* ================= 14. con movimiento (una vez, al final) ================= */
  if (toca(14)) {
    bloque('14. Con movimiento');
    const { ctx, page, errores } = await nueva({ reducedMotion: 'no-preference' });
    await ir(page);
    const salen = await page.evaluate(() => document.querySelectorAll('.cartela.va-a-salir').length);
    const alto = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y <= alto; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(60); }
    await page.waitForTimeout(900);
    const r = await page.evaluate(() => ({ quedan: document.querySelectorAll('.cartela.va-a-salir').length, rotulos: [...document.querySelectorAll('.rotulo, .abre__rotulo, .llegar__fin')].every((x) => x.classList.contains('es-visto')), m: window.__mundo.montajes[0].movimiento }));
    comprobar(salen > 3 && r.quedan === 0 && r.rotulos && r.m === true, 'las cartelas se posan al llegar y los rótulos aparecen; el mundo recibe movimiento: true', { salen, ...r });
    comprobar(!errores.length, 'consola limpia con movimiento', errores);
    await ctx.close();
  }

  /* ================= 15. LCP en un móvil de gama media (solo la Web; el 3D lo mide Mundo) ================= */
  if (toca(15)) {
    bloque('15. LCP en móvil de gama media (412 × 915, CPU × 4, red 4G lenta), con el plan B de Mundo');
    const { ctx, page } = await nueva({ mundo: 'real', viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await page.addInitScript(() => { window.__lcp = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lcp.push({ t: Math.round(e.startTime), el: e.element ? (e.element.className || e.element.tagName) : '?' }))).observe({ type: 'largest-contentful-paint', buffered: true }); });
    await page.goto(PAG.replace('sin-webgl&', ''), { waitUntil: 'load' });
    await page.waitForTimeout(2500);
    const l = await page.evaluate(() => ({ lcp: window.__lcp[window.__lcp.length - 1], cls: 0, kb: Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), 0) / 1024) }));
    nota(`LCP ${l.lcp && l.lcp.t} ms (${l.lcp && l.lcp.el}); ${l.kb} KB al cargar`);
    comprobar(l.lcp && l.lcp.t < 2500, 'LCP por debajo de 2,5 s', l);
    await ctx.close();
  }
} finally {
  await browser.close();
  servidor.close();
  clearTimeout(TOPE);
}

console.log(`\n${nOk} bien, ${fallos.length} mal`);
if (fallos.length) { console.log('Fallos:\n- ' + fallos.join('\n- ')); process.exit(1); }
