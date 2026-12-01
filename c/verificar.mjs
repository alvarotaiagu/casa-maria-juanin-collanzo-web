/* Verificación de la propuesta C «El ultramarinos» (Playwright, UN solo navegador, ventanas pequeñas, escala 1).
   Uso, desde c/ y con el turno compartido:  node ../scripts/turno.mjs node verificar.mjs
   Sirve la RAÍZ del repo en el puerto 8972 (para que valgan las rutas ../). Sin capturas. Todo con movimiento
   reducido salvo el último bloque. Lo que no es de localhost se corta (la prueba no depende de la red). */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const { chromium } = require('playwright');

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.dirname(AQUI);
const PUERTO = 8972;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2' };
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
const BASE = `http://localhost:${PUERTO}/c/`;
const HOY = '2026-12-01';
const PAG = BASE + 'index.html?motor-hoy=' + HOY;

const fallos = [];
let nOk = 0;
const comprobar = (cond, m, detalle) => { if (cond) { nOk++; console.log('  ok     ' + m); } else { fallos.push(m); console.log('  FALLO  ' + m + (detalle !== undefined ? ' → ' + JSON.stringify(detalle).slice(0, 600) : '')); } };
const nota = (m) => console.log('  ·      ' + m);
const LLAVE = 'juanin-cookies';
const sinCookies = `try { localStorage.setItem('${LLAVE}', 'si'); } catch (e) {}`;
const leer = (f) => fs.readFileSync(path.join(AQUI, f), 'utf8');
const html = leer('index.html');
const texto = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const RUTAS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ref/raw/rutas.json'), 'utf8'));

/* ================= 1. archivos (sin navegador) ================= */
console.log('\n1. Archivos y textos');
comprobar(/^<!doctype html>\s*<html lang="es">\s*<head>\s*<meta charset="utf-8">\s*<meta name="robots" content="noindex, nofollow">/i.test(html), 'charset lo primero y noindex, nofollow justo detrás');
{
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const rep = ids.filter((x, i) => ids.indexOf(x) !== i);
  comprobar(rep.length === 0, 'ningún id repetido en el HTML', [...new Set(rep)]);
  const refs = [...html.matchAll(/(?:href|src)="([^"#:]+?)"/g)].map((m) => m[1]).concat([...html.matchAll(/srcset="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().split(' ')[0])));
  const faltan = [...new Set(refs)].filter((r) => !r.startsWith('tel') && !fs.existsSync(path.resolve(AQUI, r.split('?')[0])));
  comprobar(faltan.length === 0, `los ${new Set(refs).size} ficheros que cita el HTML existen`, faltan);
}
comprobar(html.includes('<script src="../propuestas.js" defer></script>'), 'carga el selector de propuestas (../propuestas.js)');
const todo = html + leer('css/c.css') + leer('js/c.js') + leer('js/reserva.js');
comprobar(!/[—–]/.test(texto) && !/[—–]/.test(leer('js/reserva.js')), 'sin rayas largas ni medias en los textos');
comprobar(!/Michroma|Radio Canada|B612/i.test(todo), 'ninguna letra de la propuesta A (Michroma, Radio Canada, B612)');
comprobar(!/fonts\.googleapis|fonts\.gstatic/.test(html), 'letras autoalojadas (sin Google Fonts)');
for (const t of ['669 75 02 09', '985 487 417', 'AT0510', 'a 24 de noviembre de 2026', '14 plazas', 'veinte minutos', 'Ctra. General 48', '33680 Collanzo', 'salida 97', 'AS-112'])
  comprobar(texto.includes(t) || texto.toLowerCase().includes(t.toLowerCase()) || (t === '14 plazas' && /<b>14<\/b><span>2 de ellas supletorias/.test(html)) || (t === 'a 24 de noviembre de 2026' && texto.includes('Notas a 24 de noviembre de 2026')), `el texto dice «${t}»`);
for (const f of ['«La propietaria muy atenta, hasta te recibe con unos dulces.»', '«Lugar encantador y la dueña muy amable, muy agradecida por el trato recibido.»', '«Excelente atención por parte de los propietarios, muy atentos en todo momento.»'])
  comprobar(texto.includes(f), 'la frase de Google, tal cual: ' + f.slice(0, 32) + '…');
comprobar(/4,9/.test(texto) && /56 reseñas/.test(texto) && /9,6/.test(texto) && /66 comentarios/.test(texto), 'las notas: Google 4,9 (56) y Booking 9,6 (66)');
comprobar(!/@|mailto:|info@/.test(texto + html.match(/href="mailto[^"]*"/g)), 'sin correo (el dominio caducó)');
comprobar(!/\d+\s+radios|\bradios\s+de\s+\d/i.test(texto), 'sin cifras de radios');
comprobar(!/15 minutos|quince minutos|35 minutos/i.test(texto), 'sin los minutos viejos de la ficha (manda OSRM)');
comprobar(!/\b(1|una)( sola| única)? reseña|la (primera|segunda) reseña/i.test(texto), 'sin subrayar pocas reseñas');
comprobar(!/clientes satisfechos|cientos de/i.test(texto), 'sin prueba social inventada');
{
  const pares = { 'Estación de San Isidro': 'san-isidro', 'Fuentes de Invierno': 'fuentes-de-invierno', 'Mieres': 'mieres', 'Oviedo': 'oviedo', 'Gijón': 'gijon', 'Aeropuerto de Asturias': 'aeropuerto', 'León': 'leon' };
  const mal = Object.entries(pares).filter(([n, k]) => !new RegExp(`<span>${n}</span><i aria-hidden="true"></i><b>${RUTAS.destinos[k].min} min</b>`).test(html));
  comprobar(mal.length === 0, 'los minutos de «Cómo llegar» son los de OSRM (ref/raw/rutas.json)', mal);
}
comprobar(/\.cookies:not\(\[hidden\]\)\s*\{\s*display:\s*flex/.test(leer('css/c.css')) && !/\.cookies\s*\{[^}]*display:\s*flex/.test(leer('css/c.css')), 'cookies: el display va solo en :not([hidden])');
comprobar(!/addEventListener\(\s*['"]scroll['"]/.test(leer('js/c.js') + leer('js/reserva.js')), 'sin escuchar el scroll');
comprobar(/height:\s*100dvh/.test(leer('css/c.css').match(/\.menu-movil\s*\{[^}]*\}/)[0]) && !/\.menu-movil\s*\{[^}]*inset:\s*0/.test(leer('css/c.css')), 'menú móvil con alto explícito 100dvh, sin inset:0');

/* ================= navegador ================= */
const browser = await chromium.launch();
try {
  const externos = new Set();
  async function contexto(opc = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce', ...opc });
    await ctx.route((u) => !u.href.startsWith(`http://localhost:${PUERTO}/`), (r) => { externos.add(new URL(r.request().url()).host); r.abort(); });
    return ctx;
  }
  async function pagina(ctx, url = PAG, cookiesVistas = true) {
    const p = await ctx.newPage();
    p.errores = []; p.rotos = [];
    p.on('pageerror', (e) => p.errores.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) p.errores.push(m.text()); });
    p.on('response', (r) => { if (r.url().startsWith(`http://localhost:${PUERTO}/`) && r.status() >= 400) p.rotos.push(r.status() + ' ' + r.url()); });
    if (cookiesVistas) await p.addInitScript(sinCookies);
    await p.goto(url, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    return p;
  }
  // recorre la página para que carguen las perezosas
  async function recorrer(p) {
    await p.evaluate(async () => {
      const alto = document.documentElement.scrollHeight;
      for (let y = 0; y < alto; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
      window.scrollTo(0, 0);
    });
    await p.waitForFunction(() => [...document.images].filter((i) => i.offsetParent && i.loading === 'lazy').every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
  }

  /* ---------- 2. escritorio: consola, recursos, letras, fotos, contraste ---------- */
  console.log('\n2. Escritorio 1280×800');
  {
    const ctx = await contexto();
    const p = await pagina(ctx);
    await recorrer(p);
    comprobar(await p.evaluate(() => document.querySelector('meta[name=robots]').content === 'noindex, nofollow'), 'noindex, nofollow en la página servida');
    comprobar(await p.evaluate(() => { const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); return ids.length === new Set(ids).size; }), 'ids únicos también con el motor pintado');
    const letras = await p.evaluate(() => ({ rozha: document.fonts.check('40px "Rozha One"'), besley: document.fonts.check('16px "Besley"'),
      h1: getComputedStyle(document.querySelector('h1')).fontFamily, cuerpo: getComputedStyle(document.body).fontFamily,
      familias: [...new Set([...document.querySelectorAll('body *')].map((e) => getComputedStyle(e).fontFamily.split(',')[0].replace(/"/g, '').trim()))] }));
    comprobar(letras.rozha && letras.besley && /Rozha One/.test(letras.h1) && /Besley/.test(letras.cuerpo), 'Rozha One en el rótulo y Besley en el texto, cargadas', letras);
    comprobar(letras.familias.every((f) => ['Rozha One', 'Besley', 'system-ui'].includes(f)), 'solo esas dos letras (y system-ui en el mando de maqueta)', letras.familias);
    comprobar(!(await p.$('#mapa iframe')), 'el mapa de Google no existe hasta pedirlo');
    // fotos nunca ampliadas: escala pintada ≤ 1 respecto al fichero cargado (DPR 1)
    const ampliadas = await p.evaluate(() => [...document.images].filter((i) => i.offsetParent && i.complete && i.naturalWidth && i.id !== 'visor-img').map((i) => {
      const r = i.getBoundingClientRect(); const of = getComputedStyle(i).objectFit;
      const esc = of === 'cover' ? Math.max(r.width / i.naturalWidth, r.height / i.naturalHeight) : Math.min(r.width / i.naturalWidth, r.height / i.naturalHeight) || r.width / i.naturalWidth;
      return { f: (i.currentSrc || i.src).split('/').pop(), esc: +esc.toFixed(3) };
    }).filter((x) => x.esc > 1.01));
    comprobar(ampliadas.length === 0, 'ninguna foto ampliada sobre su fichero', ampliadas);
    // contraste medido: cada elemento con texto propio, contra su fondo real (capas compuestas)
    const malos = await p.evaluate(() => {
      const parse = (c) => {
        let m = c.match(/rgba?\(([^)]+)\)/);
        if (m) { const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v[3] === undefined ? 1 : v[3]]; }
        m = c.match(/color\(srgb ([^)]+)\)/);
        if (m) { const v = m[1].split(/[ /]+/).filter(Boolean).map(Number); return [v[0] * 255, v[1] * 255, v[2] * 255, v[3] === undefined ? 1 : v[3]]; }
        return [0, 0, 0, 0];
      };
      const sobre = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
      const fondo = (el) => {
        const capas = [];
        for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c[3] > 0) { capas.push(c); if (c[3] >= 1) break; } }
        let f = [242, 235, 221, 1];
        for (let i = capas.length - 1; i >= 0; i--) f = sobre(capas[i], f);
        return f;
      };
      const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const out = [];
      document.querySelectorAll('body *').forEach((el) => {
        if (el.closest('.propuestas-maqueta, .mando, dialog:not([open]), [hidden], script, style, svg')) return;
        if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
        const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        if (!r.width || !r.height || cs.visibility === 'hidden' || +cs.opacity === 0) return;
        const col = parse(cs.color); const bg = fondo(el);
        const k = ratio(sobre(col, bg), bg);
        const grande = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700);
        if (k < (grande ? 3 : 4.5)) out.push({ el: el.tagName.toLowerCase() + '.' + [...el.classList].join('.'), txt: el.textContent.trim().slice(0, 30), k: +k.toFixed(2) });
      });
      return out;
    });
    comprobar(malos.length === 0, 'contraste AA medido en todos los textos (con el fondo real)', malos);
    // el foco: filete doble del rótulo
    await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    const foco = await p.evaluate(() => { const cs = getComputedStyle(document.activeElement); return { st: cs.outlineStyle, w: cs.outlineWidth }; });
    comprobar(foco.st === 'double' && parseFloat(foco.w) >= 3, 'el foco del teclado es un filete doble', foco);
    comprobar(p.errores.length === 0, 'consola sin errores', p.errores);
    comprobar(p.rotos.length === 0, 'ningún recurso propio da 404', p.rotos);
    await ctx.close();
  }

  /* ---------- 3. cookies en sus cuatro pasos ---------- */
  console.log('\n3. Aviso de cookies');
  {
    const ctx = await contexto();
    const p = await pagina(ctx, PAG, false);
    const visible = () => p.evaluate(() => { const c = document.getElementById('cookies'); return !c.hidden && getComputedStyle(c).display !== 'none'; });
    comprobar(await visible(), 'contexto limpio: el aviso se ve');
    await p.click('#ck-si');
    comprobar(!(await visible()) && (await p.evaluate((k) => localStorage.getItem(k), LLAVE)) === 'si', '«Entendido» lo cierra y guarda la marca');
    await p.reload(); await p.waitForLoadState('load');
    comprobar(!(await visible()), 'al recargar sigue cerrado');
    await p.evaluate((k) => localStorage.removeItem(k), LLAVE); await p.reload(); await p.waitForLoadState('load');
    comprobar(await visible(), 'sin la marca vuelve a salir');
    await p.click('#ck-no');
    await p.click('#abrir-cookies');
    comprobar(await visible(), '«Preferencias de cookies» lo vuelve a abrir');
    await ctx.close();
  }

  /* ---------- 4. el motor de reservas ---------- */
  console.log('\n4. Simulador de reservas (hoy = ' + HOY + ')');
  {
    const ctx = await contexto();
    const p = await pagina(ctx);
    const M = (f, ...a) => p.evaluate(([f, a]) => { const r = window.Juanin.motor[f](...a); return { r, e: window.Juanin.motor.estado }; }, [f, a]);
    comprobar(await p.evaluate(() => { const d = document.getElementById('demo-aviso'); return !!d && d.offsetHeight > 0 && /no se envía ni se guarda nada/.test(d.textContent); }), 'marcado como DEMOSTRACIÓN junto al motor');
    comprobar(await p.evaluate(() => /85 €/.test(document.querySelector('.supuestos').textContent) && /26 de noviembre/.test(document.querySelector('.supuestos').textContent)), 'los supuestos se ven junto al motor');
    const temp = await p.evaluate(() => { const m = window.__motor; return [m.esAlta('2026-11-25'), m.esAlta('2026-11-26'), m.pascua(2027), m.esAlta('2027-03-28'), m.esAlta('2027-03-29'), m.precioNoche('2026-12-31'), m.precioNoche('2027-06-10'), m.precioNoche('2027-01-10')]; });
    comprobar(JSON.stringify(temp) === JSON.stringify([false, true, '2027-03-28', true, false, 150, 85, 115]), 'temporadas: alta del 26-nov al Domingo de Resurrección; Nochevieja 150, baja 85, alta 115', temp);
    // busca dos noches libres en un apartamento desde una fecha
    const libres = (id, desde, n) => p.evaluate(([id, desde, n]) => {
      const m = window.__motor, oc = m.ocupDe(id);
      const mas = (k, d) => { const [y, mm, dd] = k.split('-').map(Number); const x = new Date(y, mm - 1, dd + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
      for (let k = desde, i = 0; i < 120; i++, k = mas(k, 1)) { let ok = true; for (let j = 0; j < n; j++) if (oc.has(mas(k, j))) ok = false; if (ok) return [k, mas(k, n)]; }
      return null;
    }, [id, desde, n]);
    await M('personas', 2); await M('apartamento', 'panera');
    let r = await libres('panera', '2027-05-04', 2);
    let e = (await M('fechas', ...r)).e;
    comprobar(e.total === 170, `baja: 2 noches en La Panera = 170 € (${r})`, e);
    comprobar(await p.evaluate(() => /170 €/.test(document.getElementById('albaran').textContent)), 'el albarán lo pinta');
    r = await libres('panera', '2027-01-11', 2);
    e = (await M('fechas', ...r)).e;
    comprobar(e.total === 230, `alta (nieve): 2 noches = 230 € (${r})`, e);
    await M('personas', 5);
    r = await libres('panera', '2027-05-04', 2);
    e = (await M('fechas', ...r)).e;
    comprobar(e.total === 194, `5 personas en La Panera: 170 + supletoria 2 × 12 = 194 € (${r})`, e);
    await M('apartamento', 'salao');
    comprobar(await p.evaluate(() => !!document.querySelector('.motor__aforo') && document.querySelector('[data-acc="pedir"]').getAttribute('aria-disabled') === 'true'), 'aforo: 5 personas en El Salao avisa y no deja pedir');
    await M('apartamento', 'libre');
    comprobar(await p.evaluate(() => [...document.querySelectorAll('.aptos-sel [data-apt]')].length === 4), '«El que esté libre» además de los tres');
    await M('personas', 2); await M('apartamento', 'capitan');
    r = await libres('capitan', '2027-05-04', 1);
    comprobar((await M('fechas', r[0], r[1])).r === false, 'mínimo de noches: 1 noche no vale por la API');
    // y con clics en el calendario
    await M('mes', r[0].slice(0, 7));
    await p.click(`.dia[data-k="${r[0]}"]`);
    await p.click(`.dia[data-k="${r[1]}"]`);
    comprobar(await p.evaluate(() => /mínima es de 2 noches/.test(document.querySelector('.motor__cal .motor__msg').textContent)), 'mínimo de noches: el calendario lo dice al elegir 1 noche');
    r = await libres('capitan', '2027-05-04', 3);
    await M('mes', r[0].slice(0, 7));
    await p.click(`.dia[data-k="${r[0]}"]`);
    await p.click(`.dia[data-k="${r[1]}"]`).catch(async () => { await p.click('[data-acc="next"]'); await p.click(`.dia[data-k="${r[1]}"]`); });
    e = await p.evaluate(() => window.Juanin.motor.estado);
    comprobar(e.entrada === r[0] && e.salida === r[1] && e.total === 255, `clics: 3 noches en El Capitán = 255 € (${r})`, e);
    comprobar(await p.evaluate(() => document.querySelectorAll('.dia.ocupado').length > 0), 'hay noches ocupadas de ejemplo en el calendario');
    const ocupadasA = await p.evaluate(() => [...window.__motor.ocupDe('salao')].slice(0, 12).join());
    await p.click('[data-acc="pedir"]');
    e = await p.evaluate(() => window.Juanin.motor.estado);
    comprobar(/^JUANIN-\d{6}-C$/.test(e.localizador) && e.paso === 'hecho', 'pedir: localizador JUANIN-AAMMDD-C', e);
    comprobar(await p.evaluate(() => /no se ha enviado ni guardado nada/.test(document.getElementById('motor-demo-hecho').textContent) && !document.querySelector('#motor input')), 'el pedido dice que es de demostración y no pide datos');
    await p.reload(); await p.waitForLoadState('load');
    comprobar(ocupadasA === (await p.evaluate(() => [...window.__motor.ocupDe('salao')].slice(0, 12).join())), 'ocupación con semilla fija (igual al recargar)');
    comprobar(p.errores.length === 0, 'consola sin errores en el motor', p.errores);
    await ctx.close();
  }

  /* ---------- 5. escaparate y visor por NOMBRE ---------- */
  console.log('\n5. Galería por estancias y visor');
  {
    const ctx = await contexto();
    const p = await pagina(ctx);
    let malos = [], total = 0;
    for (const id of ['panera', 'capitan', 'salao']) {
      await p.click(`#tab-${id}`);
      comprobar(await p.evaluate((id) => !document.getElementById('panel-' + id).hidden && [...document.querySelectorAll('.apto')].filter((x) => !x.hidden).length === 1, id), `pestaña ${id}: se ve su ficha y solo esa`);
      const nombres = await p.$$eval(`#panel-${id} .mini`, (ms) => ms.map((m) => m.dataset.foto));
      for (const n of nombres) {
        total++;
        await p.click(`#panel-${id} .mini[data-foto="${n}"]`);
        const esc = await p.evaluate((id) => { const a = document.querySelector(`#panel-${id} .escaparate__foto`); return { f: a.dataset.foto, img: a.querySelector('img').src.split('/').pop(), cur: document.querySelector(`#panel-${id} .mini[aria-current]`).dataset.foto }; }, id);
        await p.click(`#panel-${id} .escaparate__foto`);
        await p.waitForSelector('#visor[open]');
        const v = await p.evaluate(() => document.getElementById('visor-img').dataset.nombre);
        if (esc.f !== n || esc.cur !== n || !esc.img.startsWith(n + '-') || v !== n) malos.push({ n, esc, v });
        await p.keyboard.press('Escape');
        await p.waitForSelector('#visor:not([open])', { state: 'attached' });
      }
    }
    comprobar(malos.length === 0, `las ${total} miniaturas ponen su foto y el visor abre esa misma, por nombre`, malos);
    await p.click('#tab-panera'); await p.click('#panel-panera .mini[data-foto="panera-salon"]'); await p.click('#panel-panera .escaparate__foto');
    await p.click('#visor-next');
    comprobar(await p.evaluate(() => document.getElementById('visor-img').dataset.nombre === 'panera-dormitorio-rayas'), 'el visor pasa a la siguiente de la serie');
    await p.keyboard.press('Escape');
    await p.waitForSelector('#visor:not([open])', { state: 'attached' }); await p.waitForTimeout(50);
    await p.focus('#tab-panera'); await p.keyboard.press('ArrowRight');
    comprobar(await p.evaluate(() => document.activeElement.id === 'tab-capitan' && !document.getElementById('panel-capitan').hidden), 'las pestañas se mueven con las flechas');
    await p.click('#tab-salao'); await p.click('[data-reservar="salao"]');
    comprobar(await p.evaluate(() => window.Juanin.motor.estado.apartamento === 'salao'), '«Ver fechas de El Salao» lo elige en el motor');
    await ctx.close();
  }

  /* ---------- 6. móvil: scroll lateral, menú, toques, recarga ---------- */
  console.log('\n6. Móvil');
  for (const [w, h] of [[360, 640], [375, 667], [390, 844], [768, 1024]]) {
    const ctx = await contexto({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true });
    const p = await pagina(ctx);
    await recorrer(p);
    const lado = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, anchos: [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 && r.width > 0 && !e.closest('.vistazo__marco, dialog'); }).slice(0, 5).map((e) => e.className) }));
    comprobar(lado.sw <= lado.iw && lado.anchos.length === 0, `${w}×${h}: sin scroll lateral`, lado);
    const amp = await p.evaluate(() => [...document.images].filter((i) => i.offsetParent && i.complete && i.naturalWidth).map((i) => { const r = i.getBoundingClientRect(); const of = getComputedStyle(i).objectFit; return { f: i.currentSrc.split('/').pop(), esc: of === 'cover' ? Math.max(r.width / i.naturalWidth, r.height / i.naturalHeight) : r.width / i.naturalWidth }; }).filter((x) => x.esc > 1.01));
    comprobar(amp.length === 0, `${w}×${h}: ninguna foto ampliada`, amp);
    if (w === 390) {
      // menú con la cabecera ya fija
      await p.evaluate(() => window.scrollTo(0, 1500));
      await p.tap('#menu-btn');
      const m = await p.evaluate(() => { const r = document.getElementById('menu-movil').getBoundingClientRect(); return { vis: getComputedStyle(document.getElementById('menu-movil')).visibility, top: r.top, h: r.height, ih: innerHeight, exp: document.getElementById('menu-btn').getAttribute('aria-expanded') }; });
      comprobar(m.vis === 'visible' && Math.abs(m.top) < 1 && m.h >= m.ih - 1 && m.exp === 'true', 'menú móvil: abre a pantalla completa con la cabecera fija', m);
      await p.tap('#menu-btn');
      comprobar(await p.evaluate(() => getComputedStyle(document.getElementById('menu-movil')).visibility === 'hidden' || document.getElementById('menu-btn').getAttribute('aria-expanded') === 'false'), 'el mismo botón lo cierra (queda por encima del panel)');
      await p.tap('#menu-btn');
      await p.tap('#menu-movil a[href="#opiniones"]');
      await p.waitForTimeout(300);
      comprobar(await p.evaluate(() => !document.body.classList.contains('menu') && document.getElementById('opiniones').getBoundingClientRect().top < 120), 'un enlace del menú lleva a su sección y lo cierra');
      // visor con toques en móvil
      await p.evaluate(() => document.getElementById('apartamentos').scrollIntoView());
      await p.tap('#tab-salao');
      await p.tap('#panel-salao .mini[data-foto="salao-cocina"]');
      await p.tap('#panel-salao .escaparate__foto');
      await p.waitForSelector('#visor[open]');
      comprobar(await p.evaluate(() => document.getElementById('visor-img').dataset.nombre === 'salao-cocina'), 'móvil: tocar la miniatura y la foto abre esa misma en el visor');
      const btn = await p.evaluate(() => { const b = document.getElementById('visor-next').getBoundingClientRect(); return [0.25, 0.5, 0.75, 0.9].every((f) => document.elementFromPoint(b.left + b.width / 2, b.top + b.height * f)?.closest('#visor-next')); });
      comprobar(btn, 'móvil: nada tapa el botón «siguiente» del visor');
      await p.tap('#visor-cerrar');
      // recargar a media página: vuelve arriba
      await p.evaluate(() => window.scrollTo(0, 2200));
      await p.reload(); await p.waitForLoadState('load'); await p.waitForTimeout(150);
      comprobar(await p.evaluate(() => window.scrollY) === 0, 'recargar a media página entra arriba');
      // la barra del móvil (cambia solo el alto) no mueve nada
      await p.evaluate(() => window.scrollTo(0, 1800));
      const antes = await p.evaluate(() => document.getElementById('reservar').getBoundingClientRect().top);
      await p.setViewportSize({ width: 390, height: 900 }); await p.setViewportSize({ width: 390, height: 844 });
      const despues = await p.evaluate(() => document.getElementById('reservar').getBoundingClientRect().top);
      comprobar(Math.abs(antes - despues) < 1, 'el cambio de alto de la barra del móvil no mueve la página', { antes, despues });
    }
    comprobar(p.errores.length === 0, `${w}×${h}: consola sin errores`, p.errores);
    await ctx.close();
  }

  /* ---------- 7. mando de maqueta y mapa ---------- */
  console.log('\n7. Mando de maqueta (dos versiones) y mapa');
  {
    const ctx = await contexto();
    let p = await pagina(ctx);
    comprobar(await p.evaluate(() => document.getElementById('mando').hidden && getComputedStyle(document.getElementById('mando')).display === 'none' && !document.querySelector('.propuestas-maqueta')), 'sin ?revision: ni mando ni selector de propuestas');
    await p.click('#mapa-btn');
    comprobar(await p.evaluate(() => { const f = document.querySelector('#mapa iframe'); return !!f && /google\.com\/maps\?q=.*output=embed/.test(f.src); }), 'el mapa de Google se crea al pulsar (sin API key)');
    await p.close();
    p = await pagina(ctx, PAG + '&revision');
    comprobar(await p.evaluate(() => !document.getElementById('mando').hidden && !!document.querySelector('.propuestas-maqueta')), 'con ?revision: el mando y el selector de propuestas');
    const solapan = await p.evaluate(() => { const a = document.getElementById('mando').getBoundingClientRect(), b = document.querySelector('.propuestas-maqueta').getBoundingClientRect(); return !(a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top); });
    comprobar(!solapan, 'el mando (abajo a la izquierda) no choca con el selector (abajo a la derecha)');
    await p.click('#mando [data-version="sobria"]');
    const s = await p.evaluate(() => ({ cl: document.documentElement.classList.contains('sobria'), vistazo: getComputedStyle(document.getElementById('vistazo')).display, colg: getComputedStyle(document.getElementById('colgante')).display, sw: document.documentElement.scrollWidth <= innerWidth }));
    comprobar(s.cl && s.vistazo === 'block' && s.colg === 'none' && s.sw, 'Sobria: quita el atrezo y añade «Los tres, de un vistazo», sin scroll lateral', s);
    await p.click('#mando [data-version="cargada"]');
    comprobar(await p.evaluate(() => !document.documentElement.classList.contains('sobria') && getComputedStyle(document.getElementById('vistazo')).display === 'none'), 'se puede volver a «Ultramarinos»');
    await p.close();
    const ctx2 = await contexto();
    p = await pagina(ctx2, PAG + '&revision', false);
    comprobar(await p.evaluate(() => !document.getElementById('cookies').hidden && document.getElementById('mando').hidden), 'el mando se aparta mientras está el aviso de cookies');
    await p.click('#ck-si');
    comprobar(await p.evaluate(() => !document.getElementById('mando').hidden), 'y vuelve al cerrarlo');
    // los legales responden
    const legales = await p.$$eval('.pie__legal a', (as) => as.map((a) => a.href));
    const estados = await Promise.all(legales.map((u) => p.request.get(u).then((r) => r.status())));
    comprobar(estados.every((x) => x === 200), 'los cuatro legales responden', estados);
    await ctx2.close();
    await ctx.close();
  }

  /* ---------- 8. gesto de la portada (sin movimiento: vuelve al sitio sin balanceo) ---------- */
  console.log('\n8. El cartel colgado');
  {
    const ctx = await contexto();
    const p = await pagina(ctx);
    comprobar(await p.evaluate(() => getComputedStyle(document.getElementById('colgante')).touchAction === 'pan-y'), 'el gesto no roba el scroll vertical (touch-action: pan-y)');
    const b = await p.locator('#colgante .colgante__carton').boundingBox();
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down();
    await p.mouse.move(b.x + b.width / 2 + 90, b.y + b.height / 2, { steps: 6 });
    const durante = await p.evaluate(() => window.Juanin.colgante.estado().ang);
    await p.mouse.up();
    const tras = await p.evaluate(() => window.Juanin.colgante.estado().ang);
    comprobar(durante < -15 && tras === 4, 'arrastrar lo gira y, con movimiento reducido, vuelve a su sitio sin balanceo', { durante, tras });
    await ctx.close();
  }

  /* ---------- 9. movimiento (una sola pasada, al final) ---------- */
  console.log('\n9. Movimiento (una pasada)');
  {
    const ctx = await contexto({ reducedMotion: 'no-preference' });
    const p = await pagina(ctx);
    await p.waitForTimeout(250);
    const medio = await p.evaluate(() => getComputedStyle(document.querySelector('.portada .rotulo__linea + .rotulo__linea')).clipPath);
    await p.waitForFunction(() => document.getAnimations().filter((a) => a.effect?.target?.closest?.('.portada')).every((a) => a.playState === 'finished'), null, { timeout: 5000 }).catch(() => {});
    const fin = await p.evaluate(() => getComputedStyle(document.querySelector('.portada .rotulo__linea + .rotulo__linea')).clipPath);
    comprobar(/inset\(-12% (100|[1-9]\d)%/.test(medio) && !/100%/.test(fin), 'el rótulo se pinta de izquierda a derecha y acaba entero', { medio, fin });
    comprobar(await p.evaluate(() => document.documentElement.classList.contains('con-movimiento')), 'con movimiento: clase con-movimiento');
    // el cartel: un toque lo balancea y vuelve a reposo
    const b = await p.locator('#colgante .colgante__carton').boundingBox();
    await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await p.waitForTimeout(120);
    const mueve = await p.evaluate(() => window.Juanin.colgante.estado());
    await p.waitForFunction(() => window.Juanin.colgante.estado().quieto, null, { timeout: 6000 }).catch(() => {});
    const quieto = await p.evaluate(() => window.Juanin.colgante.estado());
    comprobar(Math.abs(mueve.ang - 4) > 1 && quieto.quieto && quieto.ang === 4, 'un toque balancea el cartel y vuelve a reposo (el bucle se para)', { mueve, quieto });
    // el albarán se imprime al tener las fechas
    await p.evaluate(() => {
      window.Juanin.motor.apartamento('panera');
      const oc = window.__motor.ocupDe('panera');
      const mas = (k, d) => { const [y, mm, dd] = k.split('-').map(Number); const x = new Date(y, mm - 1, dd + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
      let k = '2027-05-04';
      while (oc.has(k) || oc.has(mas(k, 1))) k = mas(k, 1);
      window.Juanin.motor.fechas(k, mas(k, 2));
    });
    comprobar(await p.evaluate(() => document.querySelector('.albaran__lineas').classList.contains('imprime')), 'las líneas del albarán se imprimen al tener las fechas');
    // el rótulo del pie se pinta al llegar (el objeto se completa)
    const antes = await p.evaluate(() => document.querySelector('[data-rotulo-pie]').classList.contains('pinta'));
    await p.evaluate(() => document.getElementById('pie').scrollIntoView());
    await p.waitForFunction(() => document.querySelector('[data-rotulo-pie]').classList.contains('pinta'), null, { timeout: 3000 }).catch(() => {});
    comprobar(!antes && await p.evaluate(() => document.querySelector('[data-rotulo-pie]').classList.contains('pinta')), 'el rótulo del pie («Apartamentos») se pinta al llegar');
    // todo lo de [data-entra] acaba visible al recorrer
    await recorrer(p);
    await p.evaluate(async () => { for (const el of document.querySelectorAll('[data-entra]')) { if (el.closest('[hidden]')) continue; el.parentElement.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 60)); } });
    const sinVer = await p.evaluate(() => [...document.querySelectorAll('[data-entra]')].filter((el) => !el.closest('[hidden]') && !el.classList.contains('es-visto')).map((el) => el.textContent.trim().slice(0, 30)));
    comprobar(sinVer.length === 0, 'todo lo que entra al llegar acaba visible', sinVer);
    comprobar(p.errores.length === 0, 'consola sin errores con movimiento', p.errores);
    await ctx.close();
  }

  /* ---------- 10. LCP en móvil con la CPU frenada (nota, no prueba) ---------- */
  console.log('\n10. LCP (móvil, CPU ×4)');
  {
    const ctx = await contexto({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.addInitScript(sinCookies);
    await p.addInitScript(() => { window.__lcp = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lcp.push({ t: e.startTime, el: e.element ? e.element.tagName + (e.element.id ? '#' + e.element.id : '') + '.' + e.element.className : '' }))).observe({ type: 'largest-contentful-paint', buffered: true }); });
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.goto(PAG, { waitUntil: 'load' });
    await p.waitForTimeout(1500);
    const lcp = await p.evaluate(() => window.__lcp.at(-1));
    nota(`LCP ${lcp ? Math.round(lcp.t) + ' ms en ' + lcp.el : 'sin dato'} (sin red frenada, servidor local)`);
    await ctx.close();
  }
  if (externos.size) nota('cortado (fuera de localhost): ' + [...externos].join(', '));
} finally {
  await browser.close();
  servidor.close();
}

console.log(`\n${nOk}/${nOk + fallos.length} comprobaciones bien` + (fallos.length ? `; FALLAN ${fallos.length}:\n- ` + fallos.join('\n- ') : '.'));
process.exit(fallos.length ? 1 : 0);
