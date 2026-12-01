/* Verificación de la propuesta D «Los colores de la fachada» (Playwright, UN navegador, ventanas pequeñas, escala 1).
   Uso, SIEMPRE con el turno compartido y desde d/:   node ../scripts/turno.mjs node verificar.mjs
   Servidor estático propio en el puerto 8973 sirviendo la RAÍZ del repo (para que valgan las rutas ../).
   Sin capturas. Todo con movimiento reducido salvo el último bloque (una pasada de movimiento). Sin 3D (no lo hay).
   Lo externo (Google Fonts, Google Maps) no se pide: la prueba no depende de la red. */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(AQUI, '..');
const PUERTO = 8973;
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
// si el puerto ya lo sirve otra copia de esta prueba (misma raíz), se reutiliza; si es otra cosa, se para
let propio = true;
await new Promise((r) => {
  servidor.once('error', async (e) => {
    propio = false;
    try { const t = await (await fetch(`http://localhost:${PUERTO}/d/verificar.mjs`)).text(); if (t.includes('Los colores de la fachada')) { console.log(`(puerto ${PUERTO} ya servido por esta misma prueba: lo reutilizo)`); return r(); } } catch {}
    console.error(`El puerto ${PUERTO} está ocupado: ${e.message}`); process.exit(2);
  });
  servidor.listen(PUERTO, r);
});
// tope: nunca más de 8 minutos (al salir, el navegador se cierra con el proceso)
setTimeout(() => { console.error('TOPE de 8 minutos: la prueba se para.'); process.exit(3); }, 8 * 60 * 1000).unref();
const BASE = `http://localhost:${PUERTO}/d/`;
const HOY = '2026-12-02';
const PAG = BASE + 'index.html?motor-hoy=' + HOY;

const fallos = [];
let nOk = 0;
const comprobar = (cond, m, detalle) => { if (cond) { nOk++; console.log('  ok     ' + m); } else { fallos.push(m); console.log('  FALLO  ' + m + (detalle !== undefined ? ' → ' + JSON.stringify(detalle).slice(0, 600) : '')); } };
const LLAVE = 'juanin-d-cookies';
const sinCookies = `try { localStorage.setItem('${LLAVE}', 'si'); } catch (e) {}`;
const leer = (f) => fs.readFileSync(path.join(AQUI, f), 'utf8');
const html = leer('index.html');
const css = leer('css/estilos.css');
const texto = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const textoJs = leer('js/reserva.js') + leer('js/main.js');

/* ================= 1. archivos (sin navegador) ================= */
console.log('\n1. Archivos y textos');
comprobar(/^<!DOCTYPE html>\s*<html lang="es">\s*<head>\s*<meta charset="utf-8">\s*<meta name="robots" content="noindex, nofollow">/.test(html), 'charset lo primero y noindex, nofollow justo detrás');
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
comprobar(ids.filter((x, i) => ids.indexOf(x) !== i).length === 0, 'ningún id repetido en el HTML', [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))]);
comprobar(html.includes('<script src="../propuestas.js" defer></script>'), 'carga el selector de propuestas (../propuestas.js)');
comprobar(!/[—–]/.test(texto) && !/[—–]/.test(textoJs.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'sin rayas (— ni –) en los textos');
comprobar(/family=Funnel\+Display/.test(html) && /family=Funnel\+Sans/.test(html), 'letras: Funnel Display y Funnel Sans');
comprobar(!/Michroma|Radio\+Canada|Radio Canada|B612/.test(html + css), 'ninguna letra de la propuesta A');
comprobar(!/serif['"]?\s*[;,)]/.test(css.replace(/sans-serif/g, '')), 'ninguna serif en el CSS');
comprobar(texto.includes('669 75 02 09') && texto.includes('985 487 417'), 'teléfonos: 669 75 02 09 y 985 487 417');
comprobar(!/616 ?857 ?044/.test(texto), 'el 616 no sale');
comprobar(!/@casamariajuanin|info@/.test(html), 'sin correo');
comprobar(/AT0510/.test(texto), 'registro AT0510');
comprobar(/4,9/.test(texto) && /56 reseñas/.test(texto) && /9,6/.test(texto) && /66 comentarios/.test(texto), 'notas de Google (4,9, 56) y Booking (9,6, 66)');
comprobar(/a 24 de noviembre de 2026/.test(texto), 'notas fechadas «a 24 de noviembre de 2026»');
['La propietaria muy atenta, hasta te recibe con unos dulces.', 'Lugar encantador y la dueña muy amable, muy agradecida por el trato recibido.', 'Excelente atención por parte de los propietarios, muy atentos en todo momento.']
  .forEach((f) => comprobar(texto.includes('«' + f + '»'), 'frase de Google tal cual: ' + f.slice(0, 32) + '…'));
comprobar(/a veinte minutos/.test(texto) && !/15 minutos|quince minutos/.test(texto), 'nieve «a veinte minutos» (OSRM), nunca 15');
comprobar(!/\d+\s+radios|cientos de radios|decenas de radios/i.test(texto), 'ninguna cifra de radios');
comprobar(!/\b(1|una)( sola| única)? reseña\b|la (primera|segunda) reseña/i.test(texto), 'sin recuentos de reseñas sueltas');
const RUTAS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ref/raw/rutas.json'), 'utf8')).destinos;
comprobar(Object.values(RUTAS).every((d) => texto.includes(d.min + ' min')), 'minutos de OSRM en Cómo llegar', Object.values(RUTAS).map((d) => d.nombre + ' ' + d.min));
comprobar(/\.cookies:not\(\[hidden\]\)\s*\{\s*display:\s*flex/.test(css) && !/\.cookies\s*\{[^}]*display:\s*flex/.test(css), 'cookies: display:flex solo con :not([hidden])');
comprobar(/\[hidden\]\s*\{\s*display:\s*none\s*!important/.test(css), '[hidden] siempre oculta');
comprobar(/\.menu-movil\s*\{[^}]*height:\s*calc\(100dvh/.test(css), 'menú móvil con altura explícita en dvh');
comprobar(!/<iframe/.test(html), 'el mapa no está en el HTML (solo al pedirlo)');
comprobar(!/cursor:\s*none/.test(css), 'sin cursor propio');
comprobar(/data-foto/.test(html) && /findIndex\(\(b\) => b\.dataset\.foto === boton\.dataset\.foto\)/.test(leer('js/main.js')), 'el visor busca por NOMBRE');
comprobar(!/scroll['"],/.test(leer('js/main.js')), 'sin escuchas de scroll');

/* ================= navegador ================= */
const navegador = await chromium.launch({ args: ['--disable-3d-apis'] });
try {
  async function nuevaPagina(opc = {}) {
    const ctx = await navegador.newContext({ viewport: opc.viewport || { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: opc.mov ? 'no-preference' : 'reduce', hasTouch: !!opc.tactil, isMobile: !!opc.tactil });
    if (!opc.conCookies) await ctx.addInitScript(sinCookies);
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => {
      const u = r.request().url();
      if (u.startsWith('https://fonts.googleapis.com/')) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
      return r.abort();
    });
    const p = await ctx.newPage();
    const errores = [], malos = [];
    p.on('pageerror', (e) => errores.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/google|gstatic|ERR_FAILED|net::/i.test(m.text())) errores.push(m.text()); });
    p.on('response', (r) => { if (r.status() >= 400 && r.url().includes('localhost')) malos.push(r.status() + ' ' + r.url()); });
    return { ctx, p, errores, malos };
  }

  /* ---------- 2. carga, errores y recursos ---------- */
  console.log('\n2. Carga (1280×800)');
  {
    const { ctx, p, errores, malos } = await nuevaPagina();
    await p.goto(PAG, { waitUntil: 'load' });
    await p.waitForFunction(() => window.Juanin && window.Juanin.motor && document.querySelector('#motor .dia'));
    comprobar(await p.$eval('meta[name="robots"]', (m) => m.content) === 'noindex, nofollow', 'noindex en la página servida');
    const idsDom = await p.evaluate(() => { const v = [...document.querySelectorAll('[id]')].map((e) => e.id); return v.filter((x, i) => v.indexOf(x) !== i); });
    comprobar(idsDom.length === 0, 'ids únicos también con el motor y la fachada clonada pintados', idsDom);
    // bajar por toda la página para que pidan sus fotos perezosas
    for (let y = 0; y < 12000; y += 700) { await p.mouse.wheel(0, 700); await p.waitForTimeout(40); }
    await p.waitForLoadState('networkidle');
    comprobar(errores.length === 0, 'sin errores de consola', errores);
    comprobar(malos.length === 0, 'sin 404 de recursos', malos);
    const legales = await p.evaluate(async () => Promise.all(['../aviso-legal.html', '../privacidad.html', '../cookies.html', '../accesibilidad.html', '../data/apartamentos.json', '../marca/logo-original.png'].map(async (u) => (await fetch(u)).status)));
    comprobar(legales.every((s) => s === 200), 'legales, datos y logo de la raíz responden', legales);
    const fz = await p.evaluate(() => ({ plantas: document.querySelectorAll('#fachada .fz-planta').length, galeria: document.querySelectorAll('#fachada .fz-galeria').length }));
    comprobar(fz.plantas === 3 && fz.galeria >= 1, 'la fachada dibujada: tres plantas y la galería', fz);
    const sinMando = await p.$eval('#mando', (m) => m.hidden);
    comprobar(sinMando, 'sin ?revision el mando de maqueta no se ve');
    await ctx.close();
  }

  /* ---------- 3. cookies en cuatro pasos ---------- */
  console.log('\n3. Cookies');
  {
    const { ctx, p } = await nuevaPagina({ conCookies: true });
    await p.goto(PAG);
    comprobar(await p.isVisible('#cookies'), 'contexto limpio: el aviso se ve');
    await p.click('#ck-si');
    comprobar(!(await p.isVisible('#cookies')) && await p.evaluate((k) => localStorage.getItem(k), LLAVE) === 'si', '«Entendido» lo cierra y guarda la marca');
    await p.reload();
    comprobar(!(await p.isVisible('#cookies')), 'al recargar sigue cerrado');
    await p.evaluate((k) => localStorage.removeItem(k), LLAVE);
    await p.reload();
    comprobar(await p.isVisible('#cookies'), 'sin la marca vuelve a salir');
    await p.click('#ck-no');
    await p.click('#abrir-cookies');
    comprobar(await p.isVisible('#cookies'), '«Preferencias de cookies» lo vuelve a abrir');
    await ctx.close();
  }

  /* ---------- 4. buscador de portada → simulador ---------- */
  console.log('\n4. Buscador de la portada');
  {
    const { ctx, p } = await nuevaPagina();
    await p.goto(PAG);
    await p.waitForFunction(() => window.__motor && document.querySelector('#motor .dia'));
    await p.waitForTimeout(150);
    const libres = await p.evaluate(() => {
      const M = window.__motor; const mas = (k, n) => { const [y, m, d] = k.split('-').map(Number); const x = new Date(y, m - 1, d + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
      const libre = (id, a, b) => { for (let k = a; k < b; k = mas(k, 1)) if (M.ocupDe(id).has(k)) return false; return true; };
      let ok = null, ocu = null;
      for (let i = 10; i < 200 && (!ok || !ocu); i++) {
        const a = mas(M.hoy, i), b = mas(a, 3);
        if (!ok && libre('capitan', a, b)) ok = [a, b];
        if (!ocu && ['panera', 'capitan', 'salao'].every((id) => !libre(id, a, b))) ocu = [a, b];
      }
      return { ok, ocu };
    });
    await p.fill('#b-llegada', libres.ok[0]);
    await p.fill('#b-salida', libres.ok[1]);
    await p.selectOption('#b-apto', 'capitan');
    await p.click('[data-paso="1"]');
    await p.click('[data-paso="1"]');
    comprobar(await p.textContent('#b-pers') === '4', 'el paso de personas sube a 4');
    await p.click('.buscador__ir');
    await p.waitForTimeout(250);
    const est = await p.evaluate(() => window.Juanin.motor.estado);
    comprobar(est.apartamento === 'capitan' && est.personas === 4 && est.entrada === libres.ok[0] && est.salida === libres.ok[1], 'el buscador pasa apartamento, personas y fechas al simulador', est);
    const top = await p.$eval('#reservar', (s) => s.getBoundingClientRect().top);
    comprobar(Math.abs(top) < 120, 'y lleva a la sección de reservar', top);
    const total = await p.$eval('[data-total]', (e) => e.textContent);
    comprobar(/\d/.test(total), 'el resumen ya da el total', total);
    // fechas ocupadas en los tres → aviso en el motor, sin fechas puestas
    if (libres.ocu) {
      await p.evaluate(() => scrollTo(0, 0));
      await p.selectOption('#b-apto', 'libre');
      await p.fill('#b-llegada', libres.ocu[0]);
      await p.fill('#b-salida', libres.ocu[1]);
      await p.click('.buscador__ir');
      await p.waitForTimeout(200);
      const msg = await p.textContent('#motor-msg');
      comprobar(/no están libres/.test(msg) && (await p.evaluate(() => window.Juanin.motor.estado.entrada)) === null, 'con noches ocupadas avisa y deja elegir en el calendario', msg);
    } else console.log('  ·      (no hay tramo ocupado en los tres en la ventana: sin prueba de aviso)');
    await ctx.close();
  }

  /* ---------- 5. simulador: tarifas, temporada, aforo, mínimo de noches ---------- */
  console.log('\n5. Simulador');
  {
    const { ctx, p } = await nuevaPagina();
    await p.goto(PAG);
    await p.waitForFunction(() => window.__motor && document.querySelector('#motor .dia'));
    await p.waitForTimeout(200);
    const r = await p.evaluate(() => {
      const M = window.__motor, J = window.Juanin.motor;
      const mas = (k, n) => { const [y, m, d] = k.split('-').map(Number); const x = new Date(y, m - 1, d + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
      const out = {};
      out.T = M.T;
      out.baja = M.precioNoche('2027-06-15'); out.alta = M.precioNoche('2027-01-20'); out.nv = M.precioNoche('2026-12-31');
      out.altaDesde = M.esAlta('2026-11-26') && !M.esAlta('2026-11-25');
      const p27 = M.pascua(2027); out.pascua = p27; out.altaPascua = M.esAlta(p27) && !M.esAlta(mas(p27, 1));
      // un tramo libre en baja para La Panera con 5 personas → supletoria
      const buscar = (id, desde, n, pred) => { for (let i = 0; i < 300; i++) { const a = mas(desde, i), b = mas(a, n); let ok = true; for (let k = a; k < b; k = mas(k, 1)) if (M.ocupDe(id).has(k) || !pred(k)) ok = false; if (ok) return [a, b]; } return null; };
      J.apartamento('panera'); J.personas(5);
      const tb = buscar('panera', '2027-05-03', 3, (k) => !M.esAlta(k));
      out.tb = tb; out.okTb = J.fechas(tb[0], tb[1]); out.cuentaBaja = M.cuenta();
      J.personas(2);
      const ta = buscar('panera', '2027-01-08', 2, (k) => M.esAlta(k) && k.slice(5) !== '12-31');
      out.okTa = J.fechas(ta[0], ta[1]); out.cuentaAlta = M.cuenta();
      out.minimo = J.fechas(ta[0], mas(ta[0], 1));
      J.borrar();
      J.apartamento('salao'); J.personas(5);
      out.aforo = !!document.querySelector('.motor__aforo');
      out.aforoTxt = (document.querySelector('.motor__aforo') || {}).textContent || '';
      J.personas(2); J.apartamento('libre');
      return out;
    });
    comprobar(r.baja === 85 && r.alta === 115 && r.nv === 150, 'tarifas: 85 baja, 115 alta, 150 Nochevieja', [r.baja, r.alta, r.nv]);
    comprobar(r.altaDesde, 'la alta empieza el 26 de noviembre');
    comprobar(r.altaPascua, 'y acaba el Domingo de Resurrección', r.pascua);
    comprobar(r.okTb && r.cuentaBaja.total === 3 * 85 + 3 * 12 && r.cuentaBaja.sup === 36, '5 personas en La Panera: 3 noches de baja + supletoria 12 €/noche', r.cuentaBaja);
    comprobar(r.okTa && r.cuentaAlta.total === 2 * 115, '2 noches de nieve: 230 €', r.cuentaAlta);
    comprobar(r.minimo === false, 'una sola noche no vale (mínimo 2)');
    comprobar(r.aforo && /El Salao es para 4/.test(r.aforoTxt), '5 personas en El Salao: avisa y propone otro', r.aforoTxt);
    // por clic en el calendario: una noche → mensaje de mínimo
    await p.evaluate(() => { window.Juanin.motor.apartamento('libre'); window.Juanin.motor.mes('2027-06'); });
    const dias = await p.$$eval('#motor .dia:not([aria-disabled="true"])', (b) => b.map((x) => x.dataset.k));
    let par = null;
    for (let i = 0; i < dias.length - 1 && !par; i++) { const a = new Date(dias[i]), b = new Date(dias[i + 1]); if ((b - a) / 864e5 === 1) par = [dias[i], dias[i + 1]]; }
    await p.click(`#motor [data-k="${par[0]}"]`);
    await p.click(`#motor [data-k="${par[1]}"]`);
    comprobar(/mínima es de 2 noches/.test(await p.textContent('#motor-msg')), 'clic en dos días seguidos: avisa del mínimo de 2 noches');
    const supuestos = await p.textContent('.supuestos');
    comprobar(['85 €', '115 €', '150 €', '12 €', '2 noches', 'El Salao', '26 de noviembre'].every((s) => supuestos.includes(s)), 'los supuestos se ven junto al motor');
    comprobar(/Demostración/i.test(await p.textContent('.reservar__cab')), 'marcado como DEMOSTRACIÓN');
    // pedir la reserva de demostración: localizador y sin envío
    await p.evaluate(() => { window.Juanin.motor.apartamento('capitan'); window.Juanin.motor.personas(2); });
    const okF = await p.evaluate(() => { const M = window.__motor; const mas = (k, n) => { const [y, m, d] = k.split('-').map(Number); const x = new Date(y, m - 1, d + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
      for (let i = 20; i < 200; i++) { const a = mas(M.hoy, i), b = mas(a, 2); if (window.Juanin.motor.fechas(a, b)) return [a, b]; } return null; });
    let peticiones = 0;
    p.on('request', (q) => { if (q.method() !== 'GET') peticiones++; });
    await p.click('[data-acc="seguir"]');
    await p.fill('#m-nombre', 'Prueba Demo');
    await p.fill('#m-correo', 'prueba@ejemplo.es');
    await p.fill('#m-tel', '600000000');
    await p.check('#m-ok');
    await p.click('#motor-form button[type="submit"]');
    const loc = await p.textContent('#motor-loc');
    comprobar(new RegExp('^JUANIN-' + okF[0].slice(2).replace(/-/g, '') + '-C$').test(loc) && peticiones === 0, 'reserva de demostración: localizador JUANIN-AAMMDD-C y nada enviado', [loc, peticiones]);
    await p.click('[data-acc="otra"]');
    const fzOn = await p.evaluate(() => { const g = document.querySelector('#motor .fz-planta.on'); return g && g.dataset.apto; });
    comprobar(fzOn === 'capitan', 'la fachada pequeña del resumen enciende la planta del apartamento', fzOn);
    await ctx.close();
  }

  /* ---------- 6. apartamentos: pestañas, fachada y visor por nombre ---------- */
  console.log('\n6. Apartamentos y visor');
  for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844, tactil: true }]) {
    const { ctx, p } = await nuevaPagina({ viewport: { width: vp.width, height: vp.height }, tactil: vp.tactil });
    await p.goto(PAG);
    await p.waitForFunction(() => document.querySelector('.fachada__pl'));
    await p.click('#tab-capitan');
    const st = await p.evaluate(() => ({ on: [...document.querySelectorAll('#fachada .fz-planta.on')].map((g) => g.dataset.apto), panel: [...document.querySelectorAll('.apto.on')].map((a) => a.id), vis: getComputedStyle(document.querySelector('#apto-panera')).display }));
    comprobar(st.on.join() === 'capitan' && st.panel.join() === 'apto-capitan' && st.vis === 'none', `${vp.width}: la pestaña enciende su planta y enseña su ficha`, st);
    if (vp.width > 900) {
      await p.click('#fachada .fz-planta[data-apto="salao"] .fz-zona', { force: true });
      comprobar(await p.getAttribute('#tab-salao', 'aria-selected') === 'true', `${vp.width}: pulsar la planta en el dibujo elige su apartamento`);
      const luz = await p.$eval('#fachada .fz-planta[data-apto="salao"] .fz-vidrio', (v) => getComputedStyle(v).fill);
      comprobar(/251, 231, 178/.test(luz), `${vp.width}: sus ventanas se encienden`, luz);
    }
    let malos = [];
    for (const art of ['panera', 'capitan', 'salao']) {
      await p.click('#tab-' + art);
      const ests = await p.$$eval(`#apto-${art} .estancias button`, (b) => b.map((x) => x.dataset.est));
      for (const est of ests) {
        await p.click(`#apto-${art} .estancias [data-est="${est}"]`);
        const fotos = await p.$$eval(`#apto-${art} .fotos li.ver .foto`, (b) => b.map((x) => x.dataset.foto));
        for (const f of fotos) {
          const sel = `#apto-${art} .foto[data-foto="${f}"]`;
          if (vp.tactil) await p.tap(sel); else await p.click(sel);
          const v = await p.$eval('#visor-img', (i) => i.dataset.foto);
          if (v !== f) malos.push(f + '→' + v);
          await p.click('#visor-cerrar');
        }
      }
    }
    comprobar(malos.length === 0, `${vp.width}: cada miniatura abre SU foto en el visor`, malos);
    // anterior/siguiente recorre la serie del apartamento
    await p.click('#tab-panera');
    await p.click('#apto-panera .estancias [data-est="panera-salon"]');
    await p.click('#apto-panera .foto[data-foto="panera-salon"]');
    await p.click('#visor-sig');
    comprobar(await p.$eval('#visor-img', (i) => i.dataset.foto) === 'panera-dormitorio-rayas', `${vp.width}: «siguiente» pasa a la siguiente del apartamento`);
    await p.keyboard.press('Escape');
    comprobar(!(await p.$eval('#visor', (d) => d.open)), `${vp.width}: Escape cierra el visor`);
    await ctx.close();
  }

  /* ---------- 7. móvil: menú, sin scroll lateral, mapa a petición ---------- */
  console.log('\n7. Móvil y mapa');
  for (const w of [360, 375, 390, 768]) {
    const { ctx, p } = await nuevaPagina({ viewport: { width: w, height: 800 } });
    await p.goto(PAG);
    await p.waitForFunction(() => document.querySelector('#motor .dia'));
    const ancho = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
    comprobar(ancho.sw <= ancho.iw, `${w}: sin scroll lateral`, ancho);
    const anchos = await p.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('.vistazo__marco'); }).slice(0, 5).map((e) => e.className || e.tagName));
    comprobar(anchos.length === 0, `${w}: nada se sale por la derecha`, anchos);
    await ctx.close();
  }
  {
    const { ctx, p } = await nuevaPagina({ viewport: { width: 390, height: 844 }, tactil: true });
    await p.goto(PAG);
    await p.evaluate(() => scrollTo(0, 1500));
    await p.tap('#btn-menu');
    const m = await p.evaluate(() => { const r = document.querySelector('#menu-movil').getBoundingClientRect(); return { vis: !document.querySelector('#menu-movil').hidden, top: r.top, bottom: r.bottom, ih: innerHeight, exp: document.querySelector('#btn-menu').getAttribute('aria-expanded') }; });
    comprobar(m.vis && m.exp === 'true' && Math.abs(m.bottom - m.ih) < 2 && m.top >= 60, 'menú móvil: se abre a pantalla completa bajo la cabecera', m);
    await p.tap('#menu-movil a[href="#llegar"]');
    await p.waitForTimeout(300);
    comprobar(await p.evaluate(() => document.querySelector('#menu-movil').hidden && !document.body.classList.contains('menu')), 'al pulsar un enlace se cierra');
    comprobar(!(await p.$('#mapa iframe')), 'el mapa no carga hasta pedirlo');
    await p.tap('#mapa-btn');
    comprobar(!!(await p.$('#mapa iframe[src*="output=embed"]')), 'al pulsar, el mapa de Google (sin clave)');
    // la portada en móvil: el buscador entra en la primera pantalla
    await p.evaluate(() => scrollTo(0, 0));
    const b = await p.$eval('.buscador__panel', (e) => e.getBoundingClientRect().top);
    comprobar(b < 844, 'móvil: el buscador empieza en la primera pantalla', b);
    await ctx.close();
  }

  /* ---------- 8. fotos nunca ampliadas y contraste medido ---------- */
  console.log('\n8. Fotos y contraste');
  for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    const { ctx, p } = await nuevaPagina({ viewport: vp });
    await p.goto(PAG);
    for (let y = 0; y < 12000; y += 700) { await p.mouse.wheel(0, 700); await p.waitForTimeout(40); }
    await p.waitForLoadState('networkidle');
    // solo las que se ven (las de pestañas ocultas son perezosas y no cargan nunca), con tope de 5 s
    await p.evaluate(() => Promise.race([new Promise((r) => setTimeout(r, 5000)), Promise.all([...document.images].filter((i) => i.offsetParent && !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; })))]));
    // con srcset, naturalWidth es el de «sizes»: se mide el ARCHIVO cargándolo aparte; y la caja sin el relleno
    const amp = await p.evaluate(async () => (await Promise.all([...document.querySelectorAll('main img, footer img')].filter((i) => i.offsetParent && i.naturalWidth > 1).map(async (i) => {
      const f = new Image(); f.src = i.currentSrc || i.src; await f.decode().catch(() => {});
      const cs = getComputedStyle(i);
      const w = i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), h = i.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const k = cs.objectFit === 'cover' ? Math.max(w / f.naturalWidth, h / f.naturalHeight) : w / f.naturalWidth;
      return { src: f.src.split('/').pop(), archivo: f.naturalWidth, caja: Math.round(w), k: +k.toFixed(3) };
    }))).filter((x) => x.k > 1.02));
    comprobar(amp.length === 0, `${vp.width}: ninguna foto se pinta más grande que su archivo`, amp);
    // contraste: cada texto visible contra su fondo efectivo (colores resueltos con un canvas: vale para color-mix)
    const malos = await p.evaluate(() => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
      const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = 'rgba(0,0,0,0)'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
      const fondo = (el) => { const capas = []; for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; const v = rgba(c); if (v[3] > 0) { capas.push(v); if (v[3] >= 1) break; } } let r = [247, 241, 231]; for (const c of capas.reverse()) r = r.map((x, i) => x * (1 - c[3]) + c[i] * c[3]); return r; };
      const L = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
      const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const out = [];
      const vistos = new Set();
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement;
        if (!el || vistos.has(el) || el.closest('svg, .propuestas-maqueta, .mando, [hidden], dialog:not([open]), .vh, .sprite')) continue;
        vistos.add(el);
        const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        const fg = rgba(cs.color), bg = fondo(el);
        const col = fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]));
        const k = ratio(col, bg), px = parseFloat(cs.fontSize), grande = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
        if (k < (grande ? 3 : 4.5)) out.push({ t: n.textContent.trim().slice(0, 30), cls: el.className && el.className.baseVal === undefined ? el.className : el.tagName, k: +k.toFixed(2) });
      }
      return out;
    });
    comprobar(malos.length === 0, `${vp.width}: contraste AA en todos los textos visibles`, malos);
    await ctx.close();
  }

  /* ---------- 9. mando de maqueta (con ?revision) ---------- */
  console.log('\n9. Mando de maqueta');
  {
    const { ctx, p } = await nuevaPagina();
    await p.goto(PAG + '&revision');
    comprobar(await p.isVisible('#mando'), 'con ?revision y las cookies aceptadas, el mando se ve (abajo a la izquierda)');
    const sel = await p.evaluate(() => { const m = document.querySelector('#mando').getBoundingClientRect(), s = document.querySelector('.propuestas-maqueta'); const r = s && s.getBoundingClientRect(); return { mando: [m.left, m.right], sel: r ? [r.left, r.right] : null }; });
    comprobar(sel.sel && sel.mando[1] < sel.sel[0], 'el mando no choca con el selector de propuestas', sel);
    comprobar(!(await p.isVisible('#vistazo')), 'en «Fachada», sin la tabla');
    await p.click('[data-densidad="sobria"]');
    comprobar(await p.isVisible('#vistazo') && !(await p.isVisible('#fachada')), '«Sobria»: la tabla de los tres en vez del dibujo');
    await p.click('[data-densidad="fachada"]');
    comprobar(!(await p.isVisible('#vistazo')) && await p.isVisible('#fachada'), 'y vuelve a «Fachada»');
    await ctx.close();
  }
  {
    const { ctx, p } = await nuevaPagina({ conCookies: true });
    await p.goto(PAG + '&revision');
    comprobar(await p.isVisible('#cookies') && !(await p.isVisible('#mando')), 'el mando se aparta mientras está el aviso de cookies');
    await ctx.close();
  }

  /* ---------- 10. movimiento (una pasada) y recargar a media página ---------- */
  console.log('\n10. Movimiento');
  {
    const { ctx, p, errores } = await nuevaPagina({ mov: true });
    await p.goto(PAG);
    comprobar(await p.evaluate(() => document.documentElement.classList.contains('mov')), 'html.mov solo sin movimiento reducido');
    for (let y = 0; y < 12000; y += 500) { await p.mouse.wheel(0, 500); await p.waitForTimeout(60); }
    await p.waitForTimeout(900);
    const sinVer = await p.$$eval('.aparece:not(.visto)', (v) => v.map((e) => e.className + ' ' + (e.textContent || '').trim().slice(0, 20)));
    comprobar(sinVer.length === 0, 'al bajar, todo lo que aparece termina a la vista', sinVer);
    // recargar a media página: lo que queda en pantalla se ve
    await p.evaluate(() => scrollTo(0, document.querySelector('#opiniones').offsetTop));
    await p.reload();
    await p.waitForTimeout(1400);
    const ocultos = await p.evaluate(() => [...document.querySelectorAll('.aparece')].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).filter((e) => +getComputedStyle(e).opacity < 0.99).length);
    comprobar(ocultos === 0, 'recargar a media página: nada en pantalla se queda invisible', ocultos);
    comprobar(errores.length === 0, 'sin errores con movimiento', errores);
    await ctx.close();
  }
  {
    const { ctx, p } = await nuevaPagina();
    await p.goto(PAG);
    const est = await p.evaluate(() => [...document.querySelectorAll('.aparece')].filter((e) => +getComputedStyle(e).opacity < 1).length);
    comprobar(est === 0 && !(await p.evaluate(() => document.documentElement.classList.contains('mov'))), 'con movimiento reducido todo se ve quieto y entero desde el principio');
    await ctx.close();
  }
} finally {
  await navegador.close();
  if (propio) servidor.close();
}

console.log(`\n${nOk}/${nOk + fallos.length} comprobaciones bien.` + (fallos.length ? `\nFALLAN (${fallos.length}):\n- ` + fallos.join('\n- ') : ''));
process.exit(fallos.length ? 1 : 0);
