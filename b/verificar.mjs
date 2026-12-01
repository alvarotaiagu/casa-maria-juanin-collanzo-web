/* Verificación de la propuesta B «Como en casa» (Playwright, UN solo navegador, escala 1, sin capturas).
   Uso (desde b/, con el turno compartido):  node ../scripts/turno.mjs node verificar.mjs
   Servidor estático propio en el puerto 8971 que sirve la RAÍZ del repo (para las rutas ../).
   Todo con movimiento reducido salvo el último bloque. Las letras de Google se sirven vacías y el mapa de Google se
   simula: la prueba no depende de la red. */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');

const B = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(B, '..');
const PUERTO = 8971;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif' };
const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RAIZ, p);
  if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('no'); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
servidor.on('error', (e) => { console.error(`El puerto ${PUERTO} está ocupado: ${e.message}`); process.exit(2); });
await new Promise((r) => servidor.listen(PUERTO, r));
const BASE = `http://localhost:${PUERTO}/b/`;
const HOY = '2026-12-01';
const PAG = `${BASE}index.html?motor-hoy=${HOY}`;

const fallos = [];
let nOk = 0;
const comprobar = (cond, m, detalle) => { if (cond) { nOk++; console.log('  ok     ' + m); } else { fallos.push(m); console.log('  FALLO  ' + m + (detalle !== undefined ? ' → ' + JSON.stringify(detalle).slice(0, 400) : '')); } };
const nota = (m) => console.log('  ·      ' + m);
const bloque = (t) => console.log('\n' + t);

/* ---------- 0. el HTML sin navegador ---------- */
bloque('0. HTML y textos');
const src = fs.readFileSync(path.join(B, 'index.html'), 'utf8');
comprobar(/^<!DOCTYPE html>[\s\S]*?<head>\s*<meta charset="utf-8">\s*<meta name="robots" content="noindex, nofollow">/.test(src), 'charset primero y noindex, nofollow justo detrás');
const ids = [...src.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const repes = ids.filter((x, i) => ids.indexOf(x) !== i);
comprobar(!repes.length, `ids únicos en el HTML (${ids.length})`, repes);
comprobar(!/Michroma|Radio\+Canada|Radio Canada|B612/.test(src + fs.readFileSync(path.join(B, 'css/estilos.css'), 'utf8')), 'ninguna letra de la propuesta A');
comprobar(/family=Libre\+Baskerville/.test(src) && /family=Proza\+Libre/.test(src), 'letras: Libre Baskerville y Proza Libre');
comprobar(src.includes('<script src="../propuestas.js" defer></script>'), 'carga el selector de propuestas');
comprobar(!/@[a-z0-9-]+\.[a-z]{2,}/i.test(src.replace(/@media|@keyframes|@supports|@context|@type/g, '')), 'sin correo en la página');
comprobar(!/\b15 min/.test(src) && /a veinte minutos/.test(src), 'manda OSRM: «a veinte minutos», nada de 15');
comprobar(!/\d+\s*radios|radios? (Philips|Telefunken|Grundig|Iberia|Werner)/i.test(src), 'sin cifras ni marcas de radios');

const browser = await chromium.launch({ args: ['--disable-3d-apis'] });
try {
  async function nueva(opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce', ...opts });
    await ctx.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await ctx.route('https://fonts.gstatic.com/**', (r) => r.abort());
    await ctx.route('https://www.google.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>mapa</title><p>mapa</p>' }));
    const page = await ctx.newPage();
    const errores = [], rotos = [];
    page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    page.on('pageerror', (e) => errores.push(String(e)));
    page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(`http://localhost:${PUERTO}`)) rotos.push(r.status() + ' ' + r.url()); });
    return { ctx, page, errores, rotos };
  }
  const listo = (page) => page.waitForFunction(() => window.__motor && window.__motor.APTOS && window.__motor.APTOS[0].fotos, null, { timeout: 8000 });
  // carga todas las fotos perezosas sin bajar con la página
  const cargarFotos = (page) => page.evaluate(async () => {
    document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
    await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
  });

  /* ---------- 1. escritorio: consola, recursos, textos ---------- */
  bloque('1. Escritorio 1280×800');
  {
    const { ctx, page, errores, rotos } = await nueva();
    await page.goto(PAG, { waitUntil: 'load' });
    await listo(page);
    await cargarFotos(page);
    const domIds = await page.evaluate(() => { const v = [...document.querySelectorAll('[id]')].map((e) => e.id); return v.filter((x, i) => v.indexOf(x) !== i); });
    comprobar(!domIds.length, 'ids únicos con el motor pintado', domIds);
    const texto = await page.evaluate(() => document.body.innerText);
    comprobar(!/[—–]/.test(texto), 'sin rayas largas en el texto visible', (texto.match(/.{0,30}[—–].{0,30}/g) || []).slice(0, 3));
    for (const t of ['669 75 02 09', '985 487 417', 'AT0510', 'a 24 de noviembre de 2026', '4,9', '56 reseñas', '9,6', '66 comentarios', 'Ctra. General 48', '33680 Collanzo',
      '«La propietaria muy atenta, hasta te recibe con unos dulces.»',
      '«Lugar encantador y la dueña muy amable, muy agradecida por el trato recibido.»',
      '«Excelente atención por parte de los propietarios, muy atentos en todo momento.»',
      'A-66, salida 97', 'AS-112', 'Feve', 'Alsa', 'desde las 14:00', 'hasta las 12:00', 'bajo petición previa', 'La Panera', 'El Capitán', 'El Salao', 'Fuentes de Invierno', 'San Isidro', 'berrea',
      '85 €', '115 €', '150 €', '12 €', 'Mínimo 2 noches', 'del 26 de noviembre a fin de Semana Santa', 'Demostración']) {
      comprobar(texto.includes(t), `texto: ${t}`);
    }
    comprobar(!/\b(1|una)( sola| única)? reseña|la (primera|segunda) reseña/i.test(texto), 'sin subrayar pocas reseñas');
    comprobar(!/cientos de|clientes satisfechos/i.test(texto), 'sin prueba social inventada');
    const tels = await page.$$eval('a[href^="tel:"]', (as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
    comprobar(tels.length === 2 && tels.includes('tel:+34669750209') && tels.includes('tel:+34985487417'), 'solo los dos teléfonos de DATOS', tels);
    const fuentes = await page.evaluate(() => [...new Set([...document.querySelectorAll('h1, h2, h3, p, a, button, dd')].map((e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim()))]);
    comprobar(fuentes.every((f) => ['Libre Baskerville', 'Proza Libre', 'system-ui'].includes(f)), 'solo dos familias (más la del mando)', fuentes);
    // fotos nunca ampliadas (DPR 1): naturalWidth ≥ ancho pintado
    const amp = await page.evaluate(() => [...document.images].filter((i) => i.getBoundingClientRect().width > 0).map((i) => { const r = i.getBoundingClientRect(); return { s: i.currentSrc.split('/').pop(), nw: i.naturalWidth, nh: i.naturalHeight, w: Math.round(r.width), h: Math.round(r.height), fit: getComputedStyle(i).objectFit }; })
      .filter((x) => x.nw + 1 < x.w || (x.fit === 'cover' && x.nh + 1 < x.h)));
    comprobar(!amp.length, 'ninguna foto pintada más grande que su original (1280)', amp);
    const hero = await page.evaluate(() => { const i = document.querySelector('.portada__casa img'); return { s: i.currentSrc.split('/').pop(), w: i.getBoundingClientRect().width, nw: i.naturalWidth }; });
    comprobar(hero.w <= 1024 && hero.nw >= hero.w, 'portada: la fachada a su tamaño o menor', hero);
    const tit = await page.evaluate(() => { const h = document.querySelector('#portada-tit'); const r = h.getBoundingClientRect(); const lh = parseFloat(getComputedStyle(h).lineHeight); return { lineas: Math.round(r.height / lh), abajo: Math.round(document.querySelector('.portada__acciones').getBoundingClientRect().bottom) }; });
    comprobar(tit.lineas <= 3 && tit.abajo <= 800, 'portada: titular de hasta 3 líneas y botones sin bajar', tit);
    // legales
    const leg = await page.$$eval('.pie__legal a', (as) => as.map((a) => a.href));
    for (const u of leg) { const r = await page.request.get(u); comprobar(r.ok(), 'legal responde: ' + u.split('/').pop()); }
    comprobar(errores.length === 0, 'consola sin errores', errores);
    comprobar(rotos.length === 0, 'ningún recurso roto (404)', rotos);
    await ctx.close();
  }

  /* ---------- 2. sin scroll lateral ---------- */
  bloque('2. Anchos de móvil y tableta');
  for (const [w, h] of [[360, 740], [375, 667], [390, 844], [768, 1024]]) {
    const { ctx, page } = await nueva({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    await page.goto(PAG, { waitUntil: 'load' });
    await listo(page);
    await cargarFotos(page);
    const d = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    comprobar(d.sw <= d.iw, `sin scroll lateral a ${w}`, d);
    const amp = await page.evaluate(() => [...document.images].filter((i) => i.getBoundingClientRect().width > 0).map((i) => { const r = i.getBoundingClientRect(); return { s: i.currentSrc.split('/').pop(), nw: i.naturalWidth, nh: i.naturalHeight, w: Math.round(r.width), h: Math.round(r.height), fit: getComputedStyle(i).objectFit }; })
      .filter((x) => x.nw + 1 < x.w || (x.fit === 'cover' && x.nh + 1 < x.h)));
    comprobar(!amp.length, `fotos sin ampliar a ${w}`, amp);
    if (w === 390) {
      await page.evaluate(() => document.querySelector('#ck-si').click());
      // menú móvil con la cabecera ya bajada
      await page.mouse.wheel(0, 1600);
      await page.waitForTimeout(250);
      await page.tap('#menu-btn');
      const m = await page.evaluate(() => { const r = document.querySelector('#menu-movil').getBoundingClientRect(); const b = document.querySelector('#menu-btn').getBoundingClientRect(); const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return { vis: !document.querySelector('#menu-movil').hidden, alto: Math.round(r.height), ih: innerHeight, top: Math.round(r.top), exp: document.querySelector('#menu-btn').getAttribute('aria-expanded'), boton: !!e && !!e.closest('#menu-btn') }; });
      comprobar(m.vis && m.exp === 'true' && m.top === 0 && Math.abs(m.alto - m.ih) <= 1, 'menú móvil abre a pantalla completa', m);
      comprobar(m.boton, 'el botón del menú queda encima de la cortina del menú', m);
      await page.tap('#menu-btn');
      comprobar(await page.evaluate(() => document.querySelector('#menu-movil').hidden && document.querySelector('#menu-btn').getAttribute('aria-expanded') === 'false'), 'menú móvil cierra con su botón');
      await page.tap('#menu-btn');
      await page.tap('#menu-movil a[href="#llegar"]');
      await page.waitForTimeout(300);
      comprobar(await page.evaluate(() => document.querySelector('#menu-movil').hidden && !document.documentElement.classList.contains('menu-abierto')), 'menú móvil cierra al elegir sección');
      // visor con el dedo
      const nombres = await page.$$eval('#apto-salao .foto', (bs) => bs.map((b) => b.dataset.foto));
      let bien = 0;
      for (const n of nombres) {
        await page.locator(`#apto-salao .foto[data-foto="${n}"]`).scrollIntoViewIfNeeded();
        await page.tap(`#apto-salao .foto[data-foto="${n}"]`);
        const v = await page.evaluate(() => ({ abierto: document.querySelector('#visor').open, n: document.querySelector('#visor-img').dataset.nombre }));
        if (v.abierto && v.n === n) bien++;
        await page.tap('#visor-cerrar');
      }
      comprobar(bien === nombres.length, `visor por nombre con tap (${bien}/${nombres.length})`);
      // los botones ‹ › se pueden pulsar abajo del todo (nada encima)
      await page.tap(`#apto-salao .foto[data-foto="${nombres[0]}"]`);
      const tapado = await page.evaluate(() => ['#visor-ant', '#visor-sig'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [0.25, 0.5, 0.9].map((f) => { const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height * f); return !!e && !!e.closest(s); }).every(Boolean); }));
      comprobar(tapado.every(Boolean), 'los botones del visor no quedan tapados', tapado);
      await page.tap('#visor-sig');
      comprobar(await page.evaluate((n) => document.querySelector('#visor-img').dataset.nombre === n, nombres[1]), 'visor: «siguiente» pasa a la siguiente foto');
      await page.keyboard.press('Escape');
    }
    await ctx.close();
  }

  /* ---------- 3. cookies en cuatro pasos ---------- */
  bloque('3. Cookies');
  {
    const { ctx, page } = await nueva();
    await page.goto(PAG);
    const vis = () => page.evaluate(() => { const c = document.querySelector('#cookies'); return !c.hidden && getComputedStyle(c).display !== 'none'; });
    comprobar(await vis(), 'cookies: sale en la primera visita');
    await page.click('#ck-si');
    comprobar(!(await vis()) && (await page.evaluate(() => localStorage.getItem('juanin-cookies'))) === '1', 'cookies: «Entendido» lo cierra y guarda la marca');
    await page.reload();
    comprobar(!(await vis()), 'cookies: al recargar no vuelve');
    await page.evaluate(() => localStorage.removeItem('juanin-cookies'));
    await page.reload();
    comprobar(await vis(), 'cookies: sin la marca vuelve a salir');
    await page.click('#ck-si');
    await page.click('#abrir-cookies');
    comprobar(await vis(), 'cookies: «Preferencias de cookies» lo vuelve a abrir');
    // mapa a petición
    comprobar(await page.evaluate(() => !document.querySelector('#mapa iframe')), 'mapa: sin iframe hasta pedirlo');
    await page.click('#ck-si');
    await page.click('#mapa-btn');
    const ifr = await page.evaluate(() => { const f = document.querySelector('#mapa iframe'); return f && f.src; });
    comprobar(!!ifr && /google\.com\/maps\?q=.*output=embed/.test(ifr), 'mapa: el iframe de Google al pulsar, sin clave', ifr);
    await ctx.close();
  }

  /* ---------- 4. el simulador ---------- */
  bloque('4. Simulador de reservas (demostración)');
  {
    const { ctx, page, errores } = await nueva();
    await page.goto(PAG);
    await listo(page);
    const r = await page.evaluate(() => { const m = window.__motor; return {
      a1: m.esAlta('2026-12-10'), a2: m.esAlta('2027-03-28'), a3: m.esAlta('2027-03-29'), a4: m.esAlta('2027-11-25'), a5: m.esAlta('2027-11-26'), a6: m.esAlta('2026-11-25'),
      nv: m.precioNoche('2026-12-31'), baja: m.precioNoche('2027-06-10'), alta: m.precioNoche('2027-01-20'), pascua: m.pascua(2027), min: m.T.minimo_noches, sup: m.T.supletoria,
      plazas: m.APTOS.map((a) => a.id + ':' + a.plazas.max).join(',') }; });
    comprobar(r.a1 && r.a2 && !r.a3 && !r.a4 && r.a5 && !r.a6 && r.pascua === '2027-03-28', 'temporada alta del 26 de noviembre al Domingo de Resurrección', r);
    comprobar(r.nv === 150 && r.baja === 85 && r.alta === 115 && r.min === 2 && r.sup === 12, 'tarifas: 85, 115, Nochevieja 150, supletoria 12, mínimo 2', r);
    comprobar(r.plazas === 'panera:5,capitan:5,salao:4', 'El Salao es el de 4 plazas', r.plazas);
    // un tramo libre de 3 noches en baja para El Salao
    const tramo = (id, desde, n, pers) => page.evaluate(([id, desde, n, pers]) => {
      const J = window.Juanin; J.motor.apartamento(id); J.motor.personas(pers);
      const mas = (k, d) => { const [y, m, dd] = k.split('-').map(Number); const t = new Date(y, m - 1, dd + d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
      for (let i = 0; i < 120; i++) { const a = mas(desde, i); if (J.motor.fechas(a, mas(a, n))) return { a, total: document.querySelector('[data-total]').textContent.replace(/ /g, ' ') }; }
      return null;
    }, [id, desde, n, pers]);
    const t1 = await tramo('salao', '2027-05-03', 3, 2);
    comprobar(t1 && t1.total === '255 €', '3 noches en baja en El Salao: 255 €', t1);
    const t2 = await tramo('capitan', '2027-01-11', 2, 4);
    comprobar(t2 && t2.total === '230 €', '2 noches de nieve en El Capitán: 230 €', t2);
    const t3 = await tramo('panera', '2027-06-01', 2, 5);
    comprobar(t3 && t3.total === '194 €', 'La Panera con 5 personas, 2 noches en baja: 170 € + supletoria 24 € = 194 €', t3);
    // Nochevieja (si algún apartamento está libre esas noches)
    const nv = await page.evaluate(() => { const J = window.Juanin; J.motor.personas(2); for (const id of ['panera', 'capitan', 'salao']) { J.motor.apartamento(id); if (J.motor.fechas('2026-12-30', '2027-01-01')) return document.querySelector('[data-total]').textContent.replace(/ /g, ' '); } return null; });
    if (nv) comprobar(nv === '265 €', 'Nochevieja: 115 € + 150 € = 265 €', nv); else nota('Nochevieja ocupada en los tres (ejemplo): no se mide');
    // aforo
    await page.evaluate(() => { window.Juanin.motor.borrar(); window.Juanin.motor.apartamento('salao'); window.Juanin.motor.personas(5); });
    const af = await page.evaluate(() => ({ aviso: !!document.querySelector('.motor__aforo'), txt: (document.querySelector('.motor__aforo') || {}).textContent || '', seguir: document.querySelector('[data-acc="seguir"]').getAttribute('aria-disabled') }));
    comprobar(af.aviso && /El Salao es para 4/.test(af.txt) && af.seguir === 'true', 'aforo: El Salao no admite 5 y propone otro', af);
    await page.click('.motor__aforo button');
    comprobar(await page.evaluate(() => window.Juanin.motor.estado.apartamento !== 'salao' && !document.querySelector('.motor__aforo')), 'aforo: «Cambiar a…» cambia de apartamento');
    // mínimo de noches y flujo con clics
    await page.evaluate(() => { window.Juanin.motor.personas(2); window.Juanin.motor.apartamento('libre'); window.Juanin.motor.mes('2027-05'); });
    const dias = await page.evaluate(() => { const v = [...document.querySelectorAll('.mes:first-child .dia:not([aria-disabled])')].map((b) => b.dataset.k); for (let i = 0; i < v.length - 3; i++) { const k = v[i]; const s = [1, 2, 3].map((n) => v[i + n]); const ok = s.every((x, j) => { const [y, m, d] = k.split('-').map(Number); const t = new Date(y, m - 1, d + j + 1); return x === `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }); if (ok) return [k, s[0], s[2]]; } return null; });
    if (dias) {
      await page.click(`[data-k="${dias[0]}"]`);
      await page.click(`[data-k="${dias[1]}"]`);
      comprobar(await page.evaluate(() => /mínima es de 2 noches/.test(document.querySelector('.motor__msg').textContent) && !window.Juanin.motor.estado.salida), 'mínimo de 2 noches: una noche no vale');
      await page.click(`[data-k="${dias[2]}"]`);
      comprobar(await page.evaluate(() => !!window.Juanin.motor.estado.salida && document.querySelector('[data-acc="seguir"]').getAttribute('aria-disabled') === 'false'), 'con 3 noches se puede pedir');
      await page.click('[data-acc="seguir"]');
      const h = await page.evaluate(() => ({ loc: (document.querySelector('#motor-loc') || {}).textContent, demo: (document.querySelector('#motor-demo-hecho') || {}).textContent || '', form: !!document.querySelector('#motor input') }));
      comprobar(/^JUANIN-\d{6}-[PCS]$/.test(h.loc || '') && /no se ha enviado ni guardado nada/.test(h.demo) && !h.form, 'confirmación de muestra con localizador, sin pedir datos', h);
      await page.click('[data-acc="otra"]');
    } else comprobar(false, 'hay 3 noches seguidas libres en mayo de 2027 (ejemplo)');
    // ocupado de ejemplo existe y no se puede elegir
    const ocu = await page.evaluate(() => { const b = document.querySelector('.dia.ocupado'); return b ? b.getAttribute('aria-disabled') : null; });
    comprobar(ocu === 'true' || ocu === null, 'los días ocupados no se pueden elegir');
    comprobar(await page.evaluate(() => document.querySelector('#demo-sello').textContent.includes('no se envía ni se guarda nada') && !!document.querySelector('.supuestos[open]')), 'marcado como demostración y supuestos a la vista');
    // «Ver fechas de El Capitán»
    await page.click('[data-reservar="capitan"]');
    comprobar(await page.evaluate(() => window.Juanin.motor.estado.apartamento === 'capitan'), '«Ver fechas de El Capitán» lo elige en el motor');
    comprobar(errores.length === 0, 'consola limpia en el simulador', errores);
    await ctx.close();
  }

  /* ---------- 5. visor por nombre (escritorio) ---------- */
  bloque('5. Visor de fotos');
  {
    const { ctx, page } = await nueva();
    await page.goto(PAG);
    await page.click('#ck-si');
    const botones = await page.$$eval('.foto, .estancia', (bs) => bs.map((b, i) => ({ i, n: b.dataset.foto, cls: b.className })));
    let bien = 0; const mal = [];
    for (const b of botones) {
      const loc = page.locator('.foto, .estancia').nth(b.i);
      await loc.scrollIntoViewIfNeeded();
      await loc.click();
      await page.waitForFunction(() => document.querySelector('#visor-img').complete);
      const v = await page.evaluate(() => { const i = document.querySelector('#visor-img'); return { abierto: document.querySelector('#visor').open, n: i.dataset.nombre, src: i.currentSrc, w: i.getBoundingClientRect().width, nw: i.naturalWidth }; });
      if (v.abierto && v.n === b.n && v.src.includes(b.n + '-800') && v.w <= v.nw + 1) bien++; else mal.push({ b, v });
      await page.keyboard.press('Escape');
    }
    comprobar(bien === botones.length, `cada miniatura y cada estancia abre su foto por nombre, a su tamaño (${bien}/${botones.length})`, mal);
    comprobar(await page.evaluate(() => !document.querySelector('#visor').open), 'el visor se cierra con Escape');
    await ctx.close();
  }

  /* ---------- 6. contraste medido en el navegador (las tres paletas) ---------- */
  bloque('6. Contraste');
  {
    const { ctx, page } = await nueva();
    await page.goto(PAG + '&revision');
    await listo(page);
    await page.click('#ck-si');
    for (const color of ['prado', 'teja', 'galeria']) {
      await page.click(`[data-color="${color}"]`);
      await page.waitForTimeout(150);
      const malos = await page.evaluate(() => {
        // color-mix sale como color(srgb …) u oklab(…): se normaliza pintándolo en un canvas de 1 px
        const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); cv.canvas.width = cv.canvas.height = 1;
        const rgb = (s) => {
          if (/^rgba?\(/.test(s)) { const m = s.match(/[\d.]+/g).map(Number); return m.length < 4 ? m.concat([1]) : m; }
          cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = s; cv.fillRect(0, 0, 1, 1);
          const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
        };
        const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const fondo = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > 0.5) return c; } return [244, 239, 230]; };
        const fuera = [];
        document.querySelectorAll('body *').forEach((el) => {
          if (el.closest('.mando, .propuestas-maqueta, .visor, svg, .menu-movil, [aria-disabled="true"], :disabled, .portada__fotos picture')) return;
          const propio = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!propio) return;
          const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
          const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) return;
          const a = lum(rgb(cs.color)), b = lum(fondo(el));
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          const grande = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.66 && +cs.fontWeight >= 700);
          if (ratio < (grande ? 3 : 4.5)) fuera.push({ t: el.textContent.trim().slice(0, 30), c: cs.color, ratio: +ratio.toFixed(2) });
        });
        return fuera;
      });
      comprobar(!malos.length, `contraste AA de todo el texto (${color})`, malos.slice(0, 6));
      const boton = await page.evaluate(() => getComputedStyle(document.querySelector('.portada .btn--lleno')).backgroundColor);
      nota(`${color}: botón ${boton}`);
    }
    await ctx.close();
  }

  /* ---------- 7. mando de maqueta ---------- */
  bloque('7. Mando de maqueta (solo con ?revision)');
  {
    const { ctx, page } = await nueva();
    await page.goto(PAG);
    comprobar(await page.evaluate(() => document.querySelector('#mando').hidden), 'sin ?revision no hay mando');
    await page.goto(PAG + '&revision');
    comprobar(await page.evaluate(() => document.querySelector('#mando').hidden), 'el mando se aparta mientras está el aviso de cookies');
    await page.click('#ck-si');
    comprobar(await page.evaluate(() => !document.querySelector('#mando').hidden), 'el mando sale al cerrar las cookies');
    comprobar(await page.evaluate(() => getComputedStyle(document.querySelector('#vistazo')).display === 'none'), '«Como en casa»: sin la tabla');
    await page.click('[data-version="sobria"]');
    comprobar(await page.evaluate(() => getComputedStyle(document.querySelector('#vistazo')).display !== 'none' && document.querySelectorAll('#vistazo tbody tr').length === 3), 'Sobria: añade «Los tres, de un vistazo»');
    const c0 = await page.evaluate(() => getComputedStyle(document.querySelector('.portada .btn--lleno')).backgroundColor);
    await page.click('[data-color="teja"]');
    await page.waitForTimeout(150);
    const c1 = await page.evaluate(() => getComputedStyle(document.querySelector('.portada .btn--lleno')).backgroundColor);
    comprobar(c0 !== c1, 'el color cambia de verdad el botón', [c0, c1]);
    await page.reload();
    comprobar(await page.evaluate(() => document.documentElement.classList.contains('sobria') && document.documentElement.classList.contains('color-teja')), 'la elección se mantiene al recargar sin parpadeo (clase en el <head>)');
    const d = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    comprobar(d.sw <= d.iw, 'Sobria sin scroll lateral', d);
    await page.click('[data-version="casa"]');
    await page.click('[data-color="prado"]');
    comprobar(await page.evaluate(() => !document.documentElement.classList.contains('sobria') && !document.documentElement.className.includes('color-')), 'se puede volver a «Como en casa» y Prado');
    await ctx.close();
  }

  /* ---------- 8. recargar a media página ---------- */
  bloque('8. Recargar a media página');
  {
    const { ctx, page } = await nueva();
    await page.goto(PAG);
    await page.mouse.wheel(0, 2400);
    await page.waitForTimeout(300);
    const y0 = await page.evaluate(() => scrollY);
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(200);
    const y1 = await page.evaluate(() => scrollY);
    comprobar(y0 > 1500 && y1 === 0, 'al recargar vuelve arriba', { y0, y1 });
    await ctx.close();
  }

  /* ---------- 9. movimiento (una sola pasada) ---------- */
  bloque('9. Movimiento');
  {
    const { ctx, page, errores } = await nueva({ reducedMotion: 'no-preference' });
    await page.goto(PAG);
    await page.click('#ck-si');
    comprobar(await page.evaluate(() => document.documentElement.classList.contains('con-movimiento')), 'con movimiento: html.con-movimiento');
    const h1 = await page.evaluate(() => getComputedStyle(document.querySelector('#portada-tit')).opacity);
    comprobar(h1 === '1', 'el titular de la portada no se apaga nunca (LCP)', h1);
    for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(60); }
    await page.waitForTimeout(900);
    const sin = await page.evaluate(() => [...document.querySelectorAll('[data-aparece]')].filter((e) => !e.classList.contains('visto')).map((e) => e.className || e.tagName));
    comprobar(!sin.length, 'todo lo que aparece al bajar acaba a la vista', sin);
    const op = await page.evaluate(() => [...document.querySelectorAll('[data-aparece]')].filter((e) => +getComputedStyle(e).opacity < 1).length);
    comprobar(op === 0, 'nada se queda a medio aparecer', op);
    const par = await page.evaluate(() => { const i = document.querySelector('.entorno__marco img'); return { anim: getComputedStyle(i).animationName, tl: getComputedStyle(i).animationTimeline }; });
    nota('paralaje del monte: ' + JSON.stringify(par));
    comprobar(errores.length === 0, 'consola limpia con movimiento', errores);
    await ctx.close();
  }
  /* ---------- 10. con movimiento reducido todo se ve ---------- */
  bloque('10. Movimiento reducido');
  {
    const { ctx, page } = await nueva();
    await page.goto(PAG);
    const r = await page.evaluate(() => ({ mov: document.documentElement.classList.contains('con-movimiento'), ocultos: [...document.querySelectorAll('[data-aparece]')].filter((e) => +getComputedStyle(e).opacity < 1).length }));
    comprobar(!r.mov && r.ocultos === 0, 'con movimiento reducido: sin estados vacíos', r);
    await ctx.close();
  }
} finally {
  await browser.close();
  servidor.close();
}

console.log(`\n${nOk}/${nOk + fallos.length} comprobaciones bien.`);
if (fallos.length) { console.log('Fallos:\n - ' + fallos.join('\n - ')); process.exit(1); }
