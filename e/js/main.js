/* ------------------------------------------------------------------
   Casa María Juanín · E «La casa en maqueta» · lo común de la página (Web). Copiado y adaptado de
   ../../apartantiguo-oviedo-web/js/main.js (paradas [data-parada], módulos con respaldo, «Ver en 3D / Ver plano»).
   - El recorrido: s (número continuo, 0 … 6) sale de los marcadores [data-parada] (subparadas 2.1, 2.2 y 2.3 con dos
     marcadores iguales arriba y abajo de cada panel; la hoja de «Lo de todos» con dos 3) y se emite como
     «juanin:recorrido» { s } en cada fotograma de scroll. Mundo solo escucha.
   - Monta el mundo al cargar: Juanin.mundo.montar(el, { movimiento, densidad, webgl, ligera }) → { destruir() }.
   - «Ver en 3D» / «Ver plano», cabecera, menú, galería por estancias, visor (por NOMBRE, nunca amplía), «Ver fechas»
     (lleva al simulador con su apartamento), «Alrededor» (juanin:sitio), juanin:apartamento (Mundo) → su panel, mapa a
     petición, cookies, el foco con la línea de corte y el mando de maqueta (no viaja al cliente).
   Eventos (en document con bubbles: llegan también a window): juanin:recorrido, juanin:resize (resizes de verdad, no la
   barra del móvil), juanin:densidad ({ densidad: 'maqueta' | 'sobria' }), juanin:sitio ({ id } o { id: null }).
   ------------------------------------------------------------------ */
(function () {
  'use strict';

  const raiz = document.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = !quieto;
  const sobria = () => raiz.classList.contains('densidad-sobria');
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const J = (window.Juanin = window.Juanin || {});
  const emitir = (nombre, detail) => document.dispatchEvent(new CustomEvent(nombre, { detail, bubbles: true }));

  // el resize de la barra del móvil (mismo ancho, poca altura) no rehace NADA (checklist punto 10)
  let anchoVista = innerWidth, altoVista = innerHeight;
  const esBarra = () => innerWidth === anchoVista && Math.abs(innerHeight - altoVista) < 160;

  /* ============ 1. el recorrido: s ============ */
  let puntos = [], sActual = -1;
  J.estado = J.estado || { s: 0 };
  function medirPuntos() {
    const vh = altoVista, y0 = scrollY;
    puntos = $$('[data-parada]').filter((el) => !(sobria() && el.hasAttribute('data-sub'))).map((el) => {
      const y = el.getBoundingClientRect().top + y0 - vh / 2;
      return { k: +el.dataset.parada, y: Math.max(0, y), el };
    }).sort((a, b) => a.y - b.y || a.k - b.k);
    recorrido(true);
  }
  function sDe(y) {
    if (!puntos.length) return 0;
    if (y <= puntos[0].y) return puntos[0].k;
    for (let i = 0; i < puntos.length - 1; i++) {
      const a = puntos[i], b = puntos[i + 1];
      if (y <= b.y) return a.k + (b.k - a.k) * ((y - a.y) / Math.max(1, b.y - a.y));
    }
    return puntos[puntos.length - 1].k;
  }
  const hoja = $('#todos .hoja__in');
  function recorrido(forzar) {
    const s = Math.round(sDe(scrollY) * 10000) / 10000;
    if (forzar || s !== sActual) {
      sActual = s; J.estado.s = s;
      emitir('juanin:recorrido', { s });
    }
    // ¿la hoja tapa la vista? (el botón «Ver plano» se esconde: no hay maqueta que ver)
    if (hoja) {
      const r = hoja.getBoundingClientRect();
      const zona = r.top < altoVista * 0.3 && r.bottom > altoVista * 0.7 ? 'hoja' : 'mundo';
      if (raiz.dataset.zona !== zona) raiz.dataset.zona = zona;
    }
  }
  J.recorrido = { medir: medirPuntos, s: () => sActual, puntos: () => puntos.map((p) => ({ k: p.k, y: Math.round(p.y) })) };

  /* ============ 2. ir a un sitio ============ */
  const cabAlto = () => parseFloat(getComputedStyle(raiz).getPropertyValue('--cabecera')) || 64;
  let viaje = 0, tocado = false;
  // a una sección se llega a su cartela (o a su hoja), no al hueco de maqueta que la precede
  const destinoDe = (el) => (el.matches('section') && $('.cartela, .hoja__in, .abre__rotulo', el)) || el;
  function irA(sel) {
    const el0 = typeof sel === 'string' ? $(sel) : sel;
    if (!el0) return;
    const el = el0.id === 'inicio' ? el0 : destinoDe(el0);
    const tope = cabAlto() + 12;
    const y = el0.id === 'inicio' ? 0 : el.getBoundingClientRect().top + scrollY - tope;
    scrollTo({ top: Math.max(0, y), behavior: quieto ? 'auto' : 'smooth' });
    const marca = ++viaje;
    [quieto ? 260 : 1100, quieto ? 700 : 2000].forEach((ms) => setTimeout(() => {
      if (marca !== viaje || tocado || el0.id === 'inicio') return;
      const d = el.getBoundingClientRect().top - tope;
      if (Math.abs(d) > 6) scrollTo({ top: Math.max(0, scrollY + d), behavior: 'auto' });
    }, ms));
  }
  ['wheel', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, () => { tocado = true; viaje++; setTimeout(() => { tocado = false; }, 50); }, { passive: true }));

  /* ============ 3. cabecera: fondo al bajar y el enlace de la sección que se ve ============ */
  const cab = $('#cab');
  const enlaces = $$('.cab__nav a');
  const secciones = enlaces.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  let actualNav = null;
  function pintarCabecera() {
    cab.classList.toggle('es-fija', scrollY > 24);
    const y = cabAlto() + altoVista * 0.3;
    let sec = null;
    for (const s of secciones) {
      // «Apartamentos» abarca del rótulo al último panel
      const fin = s.id === 'apartamentos' ? $('.aptos') : s;
      const r0 = s.getBoundingClientRect(), r1 = fin.getBoundingClientRect();
      if (r0.top <= y && r1.bottom > y) sec = s;
    }
    if (sec !== actualNav) {
      actualNav = sec;
      enlaces.forEach((a) => { if (sec && a.getAttribute('href') === '#' + sec.id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    }
  }

  /* ============ 4. módulos: el mundo (de Mundo) con su respaldo ============ */
  const montados = new Map();
  const esperando = new Set();
  const modulo = (el) => { const m = J[el.dataset.modulo]; return m && typeof m.montar === 'function' ? m : null; };
  let vistaPedida = raiz.classList.contains('sin-webgl') ? 'plano' : 'auto';
  const opciones = (el) => ({
    movimiento: motion, densidad: sobria() ? 'sobria' : 'maqueta',
    webgl: el && el.dataset.modulo === 'mundo' ? vistaPedida !== 'plano' : !raiz.classList.contains('sin-webgl'),
    ligera: raiz.classList.contains('ligera'),
  });
  function fallo(el, respaldo, er) {
    console.warn('Módulo ' + el.dataset.modulo + ': se queda el respaldo', er);
    if (respaldo !== null && el.innerHTML !== respaldo) el.innerHTML = respaldo;
    delete el.dataset.montado;
    el.classList.add('sin-modulo');
    raiz.classList.add('sin-' + el.dataset.modulo);
  }
  function montarModulo(el) {
    if (montados.has(el)) return;
    const mod = modulo(el);
    if (!mod) { esperando.add(el); if (document.readyState === 'complete') { el.classList.add('sin-modulo'); raiz.classList.add('sin-' + el.dataset.modulo); } return; }
    esperando.delete(el);
    el.classList.remove('sin-modulo');
    raiz.classList.remove('sin-' + el.dataset.modulo);
    const respaldo = el.innerHTML;
    try {
      const inst = mod.montar(el, opciones(el));
      montados.set(el, { inst, respaldo });
      el.dataset.montado = '1';
      if (inst && inst.listo && typeof inst.listo.catch === 'function') inst.listo.catch((er) => { try { inst.destruir && inst.destruir(); } catch (e) { /* nada */ } fallo(el, respaldo, er); });
    } catch (er) {
      fallo(el, respaldo, er);
      montados.set(el, { inst: null, respaldo });
    }
    if (el.dataset.modulo === 'mundo') requestAnimationFrame(() => { pintarVista(); recorrido(true); });
  }
  function desmontar(el) {
    const m = montados.get(el);
    if (!m) return;
    try { m.inst && m.inst.destruir && m.inst.destruir(); } catch (er) { console.warn(er); }
    if (m.respaldo !== null && el.innerHTML !== m.respaldo) el.innerHTML = m.respaldo;
    el.classList.remove('sin-modulo');
    delete el.dataset.montado;
    montados.delete(el);
  }
  const reintentar = () => { if (esperando.size) [...esperando].forEach(montarModulo); };
  addEventListener('load', () => { reintentar(); esperando.forEach((el) => { el.classList.add('sin-modulo'); raiz.classList.add('sin-' + el.dataset.modulo); }); });
  const elMundo = $('[data-modulo="mundo"]');
  if (elMundo) montarModulo(elMundo);

  /* ============ 5. «Ver en 3D» / «Ver plano» (abajo a la izquierda) ============ */
  const btnVista = $('#vista');
  // lo que se ve: si Mundo lo dice (data-vista="3d" | "plano" en su hueco) manda eso; si no, lo pedido
  const vistaActual = () => (elMundo && /^(3d|plano)$/.test(elMundo.dataset.vista || '') ? elMundo.dataset.vista : vistaPedida === 'plano' ? 'plano' : '3d');
  function pintarVista() {
    if (!btnVista) return;
    btnVista.hidden = !(elMundo && modulo(elMundo));
    const en3d = vistaActual() === '3d';
    btnVista.innerHTML = `<svg class="ico" width="20" height="20" aria-hidden="true"><use href="#i-${en3d ? 'plano' : 'cubo'}" width="20" height="20"/></svg><span>${en3d ? 'Ver plano' : 'Ver en 3D'}</span>`;
    btnVista.setAttribute('aria-label', en3d ? 'Ver la maqueta como plano, sin 3D' : 'Ver la maqueta en 3D');
  }
  if (btnVista) {
    btnVista.addEventListener('click', () => {
      vistaPedida = vistaActual() === '3d' ? 'plano' : '3d';
      if (vistaPedida === '3d') raiz.classList.remove('sin-webgl');
      desmontar(elMundo);
      montarModulo(elMundo);
      requestAnimationFrame(() => { pintarVista(); recorrido(true); });
    });
    if (elMundo && 'MutationObserver' in window) new MutationObserver(pintarVista).observe(elMundo, { attributes: true, attributeFilter: ['data-vista'] });
    addEventListener('load', pintarVista);
  }

  /* ============ 6. menú ============ */
  const btnMenu = $('#menu-btn'), menu = $('#menu-movil');
  const cerrarMenu = () => {
    document.body.classList.remove('menu');
    btnMenu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-hidden', 'true');
  };
  btnMenu.addEventListener('click', () => {
    const abierto = document.body.classList.toggle('menu');
    btnMenu.setAttribute('aria-expanded', String(abierto));
    menu.setAttribute('aria-hidden', String(!abierto));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { cerrarMenu(); btnMenu.focus(); } });

  /* ============ 7. la galería por estancias: el índice marca la que se ve (también quieto) ============ */
  const galerias = $$('[data-galeria]').map((g) => ({ g, tira: $('.galeria__tira', g), grupos: $$('.galeria__grupo', g), idx: $$('.galeria__indice a', g) }));
  function marcarEstancia(G) {
    const r0 = G.tira.getBoundingClientRect();
    let id = null, mejor = -1;
    const fin = G.tira.scrollLeft >= G.tira.scrollWidth - G.tira.clientWidth - 2;
    // la estancia pulsada en el índice manda mientras se vea: si la tira no puede llegar a ponerla al principio
    // (está cerca del final), el «fin → la última» marcaba otra (Cocina → Dormitorio de dos camas, 2026-12-01)
    const elegido = G.elegido && G.grupos.find((gr) => gr.dataset.estancia === G.elegido);
    if (elegido) {
      const r = elegido.getBoundingClientRect();
      if (Math.min(r.right, r0.right) - Math.max(r.left, r0.left) > 8) id = G.elegido;
      else G.elegido = null;
    }
    if (!id && fin && G.tira.scrollLeft > 2) id = G.grupos[G.grupos.length - 1].dataset.estancia;
    else if (!id) for (const gr of G.grupos) {
      const r = gr.getBoundingClientRect();
      const visible = Math.max(0, Math.min(r.right, r0.right) - Math.max(r.left, r0.left));
      if (visible > mejor + 1) { mejor = visible; id = gr.dataset.estancia; }
    }
    G.idx.forEach((a) => a.setAttribute('aria-current', String(a.dataset.estancia === id)));
  }
  function desbordaTira(G) {
    // focusable SOLO si desborda (PLIEGO §5)
    if (G.tira.scrollWidth > G.tira.clientWidth + 2) G.tira.setAttribute('tabindex', '0'); else G.tira.removeAttribute('tabindex');
  }
  galerias.forEach((G) => {
    let pend = 0;
    G.tira.addEventListener('scroll', () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; marcarEstancia(G); }); }, { passive: true });
    // si la persona mueve la tira a mano, vuelve el cálculo por lo que se ve
    ['wheel', 'pointerdown', 'touchstart', 'keydown'].forEach((t) => G.tira.addEventListener(t, () => { G.elegido = null; }, { passive: true }));
    G.idx.forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      const gr = document.getElementById(a.getAttribute('href').slice(1));
      if (!gr) return;
      G.elegido = gr.dataset.estancia;
      G.tira.scrollTo({ left: gr.offsetLeft - G.tira.offsetLeft, behavior: quieto ? 'auto' : 'smooth' });
      G.idx.forEach((x) => x.setAttribute('aria-current', String(x === a)));
    }));
    desbordaTira(G);
    marcarEstancia(G);
  });
  if ('IntersectionObserver' in window) {
    const ioGal = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const G = galerias.find((x) => x.g === e.target); if (G) { desbordaTira(G); marcarEstancia(G); } } }), { rootMargin: '200px 0px' });
    galerias.forEach((G) => ioGal.observe(G.g));
  }

  /* ============ 8. el visor: por NOMBRE (checklist 11); nunca más grande que la foto ============ */
  const visor = $('#visor');
  const FOTOS = (() => { try { return JSON.parse($('#datos-fotos').textContent); } catch (e) { return []; } })();
  let serie = FOTOS, pos = 0, desde = null;
  const urlFoto = (f, w) => '../img/fotos/' + f.n + '-' + w + '.jpg';
  const dos = (n) => String(n).padStart(2, '0');
  let cambio = 0;
  function pintarMinis() {
    const ol = $('#visor-minis');
    if (!ol) return;
    ol.innerHTML = serie.length < 2 ? '' : serie.map((f, k) => '<li><button type="button" data-k="' + k + '" aria-label="Foto ' + (k + 1) + ': ' + f.alt.replace(/"/g, '&quot;') + '"><img src="' + urlFoto(f, f.anchos[0]) + '" alt="" loading="lazy" decoding="async"></button></li>').join('');
  }
  function mostrar(i, primera) {
    pos = (i + serie.length) % serie.length;
    const f = serie[pos], img = $('#visor-img');
    const chica = f.anchos.find((w) => w >= 800) || f.anchos[f.anchos.length - 1], grande = f.anchos[f.anchos.length - 1];
    const poner = () => {
      img.style.setProperty('--nat', f.ancho + 'px');
      img.width = f.ancho; img.height = f.alto;
      img.src = urlFoto(f, chica);
      img.alt = f.alt;
      img.dataset.nombre = f.n;
      if (grande !== chica) { const g = new Image(); g.onload = () => { if (img.dataset.nombre === f.n) img.src = g.src; }; g.src = urlFoto(f, grande); }
      img.classList.remove('cambia');
    };
    // fundido corto entre fotos (con movimiento); el nombre se pone ya, para el visor por nombre y sus pruebas
    clearTimeout(cambio);
    if (!primera && !quieto && img.src) { img.dataset.nombre = f.n; img.classList.add('cambia'); cambio = setTimeout(poner, 160); } else poner();
    const partes = f.t.split(' · ');
    $('#visor-grupo').textContent = partes.length > 1 ? partes[0] : '';
    $('#visor-estancia').textContent = partes.length > 1 ? partes.slice(1).join(' · ') : f.t;
    $('#visor-pie').textContent = f.alt;
    $('#visor-cuenta').innerHTML = serie.length > 1 ? '<b>' + dos(pos + 1) + '</b> / ' + dos(serie.length) : '';
    $('#visor-ant').hidden = $('#visor-sig').hidden = serie.length < 2;
    $$('#visor-minis button').forEach((b) => {
      const si = +b.dataset.k === pos;
      b.setAttribute('aria-current', String(si));
      if (si) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: quieto || primera ? 'auto' : 'smooth' });
    });
  }
  function abrirVisor(nombre, origen) {
    if (!visor || !FOTOS.length) return;
    const f0 = FOTOS.find((f) => f.n === nombre);
    serie = f0 ? FOTOS.filter((f) => f.g === f0.g) : FOTOS;
    const i = serie.findIndex((f) => f.n === nombre);
    desde = origen || null;
    pintarMinis();
    if (typeof visor.showModal === 'function') visor.showModal(); else visor.setAttribute('open', '');
    mostrar(i < 0 ? 0 : i, true);
  }
  if (visor) {
    const cerrar = () => { if (visor.open && visor.close) visor.close(); else visor.removeAttribute('open'); };
    visor.addEventListener('close', () => { if (desde) desde.focus(); });
    $('#visor-cerrar').addEventListener('click', cerrar);
    $('#visor-ant').addEventListener('click', () => mostrar(pos - 1));
    $('#visor-sig').addEventListener('click', () => mostrar(pos + 1));
    $('#visor-minis').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) mostrar(+b.dataset.k); });
    // fuera de la foto y de los mandos, un clic cierra (como en las galerías de siempre)
    $('.visor__marco', visor).addEventListener('click', (e) => { if (e.target === e.currentTarget) cerrar(); });
    visor.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') mostrar(pos - 1); if (e.key === 'ArrowRight') mostrar(pos + 1); });
    visor.addEventListener('click', (e) => { if (e.target === visor) cerrar(); });
    let x0 = null;
    visor.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    visor.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50 && serie.length > 1) mostrar(pos + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  }
  J.visor = { abrir: abrirVisor, estado: () => ({ abierto: !!(visor && visor.open), nombre: $('#visor-img') && $('#visor-img').dataset.nombre, pos, serie: serie.map((f) => f.n) }) };

  /* ============ 9. «Ver fechas», enlaces internos y el visor ============ */
  J.reservar = function (id) {
    if (id && J.motor && J.motor.apartamento) J.motor.apartamento(id);
    cerrarMenu();
    irA('#reservar');
  };
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const v = e.target.closest('[data-visor]');
    if (v) { e.preventDefault(); abrirVisor(v.dataset.visor, v); return; }
    const r = e.target.closest('[data-reservar]');
    if (r) { e.preventDefault(); J.reservar(r.dataset.reservar); return; }
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.closest('.galeria__indice')) return;
    const destino = a.getAttribute('href');
    if (destino.length < 2 || !$(destino) || destino === '#contenido') return;
    e.preventDefault();
    cerrarMenu();
    irA(destino);
    setTimeout(() => {
      const t = $(destino);
      if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
      t.focus({ preventScroll: true });
    }, quieto ? 50 : 900);
  });
  // Mundo: tocar una planta de la maqueta lleva al panel de su apartamento
  addEventListener('juanin:apartamento', (e) => {
    const id = e.detail && e.detail.id;
    if (/^(panera|capitan|salao)$/.test(id || '')) irA('#' + id);
  });

  /* ============ 10. Alrededor: elegir un sitio lo marca en la maqueta (juanin:sitio) ============ */
  const sitios = $$('.sitio[data-sitio]');
  sitios.forEach((b) => b.addEventListener('click', () => {
    const ya = b.getAttribute('aria-pressed') === 'true';
    sitios.forEach((x) => x.setAttribute('aria-pressed', String(!ya && x === b)));
    emitir('juanin:sitio', { id: ya ? null : b.dataset.sitio });
  }));

  /* ============ 11. cookies (el mando se aparta mientras están) ============ */
  const ck = $('#cookies');
  const LLAVE = 'juanin-e-cookies';
  const leerCk = () => { try { return localStorage.getItem(LLAVE); } catch (e) { return null; } };
  const guardarCk = (v) => { try { localStorage.setItem(LLAVE, v); } catch (e) { /* sin almacenamiento */ } };
  let verMando = () => {};
  $('#ck-si').addEventListener('click', () => { guardarCk('1'); ck.hidden = true; verMando(); });
  $('#abrir-cookies').addEventListener('click', () => { ck.hidden = false; verMando(); $('#ck-si').focus(); });
  if (!leerCk()) ck.hidden = false;

  /* ============ 12. el mapa de Google, solo al pedirlo ============ */
  const mapaBtn = $('#mapa-btn');
  if (mapaBtn) mapaBtn.addEventListener('click', () => {
    const marco = document.createElement('iframe');
    marco.src = mapaBtn.dataset.mapSrc;
    marco.loading = 'lazy';
    marco.title = 'Mapa de Google con Casa María Juanín, en Collanzo';
    marco.referrerPolicy = 'no-referrer-when-downgrade';
    $('#mapa').appendChild(marco);
    mapaBtn.remove();
    const n = $('.mapa__nota'); if (n) n.remove();
  });

  /* ============ 13. el foco: la línea de corte de un plano (PLIEGO §5 bis) ============ */
  const foco = $('#foco');
  let enfocado = null;
  if (foco) raiz.classList.add('con-foco');
  function ponerFoco() {
    if (!foco) return;
    const el = enfocado;
    if (!el || !el.matches(':focus-visible') || !el.isConnected) { foco.classList.remove('es-visible'); return; }
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) { foco.classList.remove('es-visible'); return; }
    const m = 6, w = Math.round(r.width + 2 * m), h = Math.round(r.height + 2 * m);
    foco.style.transform = `translate(${Math.round(r.left - m)}px, ${Math.round(r.top - m)}px)`;
    foco.style.width = w + 'px';
    foco.style.height = h + 'px';
    const rect = $('rect', foco);
    rect.setAttribute('width', Math.max(2, w - 2)); rect.setAttribute('height', Math.max(2, h - 2));
    $('svg', foco).setAttribute('viewBox', `0 0 ${w} ${h}`);
    foco.classList.toggle('es-claro', !!el.closest('.tinta, .visor, [data-foco="claro"]'));
    foco.classList.add('es-visible');
  }
  document.addEventListener('focusin', (e) => { enfocado = e.target; requestAnimationFrame(ponerFoco); });
  document.addEventListener('focusout', () => { enfocado = null; requestAnimationFrame(ponerFoco); });
  if (visor && foco) { visor.addEventListener('close', () => document.body.appendChild(foco)); new MutationObserver(() => { if (visor.open) visor.appendChild(foco); }).observe(visor, { attributes: true, attributeFilter: ['open'] }); }

  /* ============ 14. apariciones: la cartela se posa (solo con movimiento; el contenido está siempre) ============ */
  if (motion && 'IntersectionObserver' in window) {
    const cartelas = $$('.cartela').filter((c) => c.getBoundingClientRect().top > altoVista);
    cartelas.forEach((c) => c.classList.add('va-a-salir'));
    const ioC = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('va-a-salir'); ioC.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    cartelas.forEach((c) => ioC.observe(c));
    const ioR = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('es-visto'); ioR.unobserve(e.target); } }), { rootMargin: '0px 0px -15% 0px' });
    $$('.rotulo, .abre__rotulo, .llegar__fin').forEach((r) => ioR.observe(r));
  } else $$('.rotulo, .abre__rotulo, .llegar__fin').forEach((r) => r.classList.add('es-visto'));

  /* ============ con el scroll (un rAF por fotograma, pasivo) ============ */
  let pend = 0;
  function alScroll() { pend = 0; recorrido(false); pintarCabecera(); reintentar(); if (enfocado) ponerFoco(); }
  addEventListener('scroll', () => { if (!pend) pend = requestAnimationFrame(alScroll); }, { passive: true });

  /* ============ 15. MANDO DE MAQUETA (no viaja al cliente) ============ */
  const mando = $('#mando');
  if (mando && raiz.classList.contains('revision')) {
    const altoMando = () => raiz.style.setProperty('--mando-alto', (mando.hidden ? 0 : mando.offsetHeight) + 'px');
    verMando = () => { mando.hidden = !ck.hidden; altoMando(); };
    const bDens = $$('button[data-densidad]', mando), bColor = $$('button[data-color]', mando);
    const colorActual = () => (raiz.classList.contains('color-ladrillo') ? 'ladrillo' : raiz.classList.contains('color-monte') ? 'monte' : 'galeria');
    // BOCETOS DE PORTADA: tres portadas para elegir, su encuadre y la hora de prueba (todo va en la dirección)
    const bPort = $$('button[data-portada]', mando), bEnc = $$('button[data-encuadre]', mando), bHora = $$('button[data-hora]', mando);
    const PORTADAS = ['sala', 'camara', 'luna'];
    const portadaActual = () => PORTADAS.find((p) => raiz.classList.contains('boceto-' + p)) || '';
    const encuadreActual = () => (raiz.classList.contains('encuadre-puerto') ? 'puerto' : 'fachada');
    const horaPedida = new URLSearchParams(location.search).get('hora') || '';
    const pintarMando = () => {
      bDens.forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.densidad === 'sobria') === sobria())));
      bColor.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === colorActual())));
      bPort.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.portada === portadaActual())));
      bEnc.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.encuadre === encuadreActual())));
      bHora.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hora === horaPedida)));
    };
    const enDireccion = (k, v) => { const u = new URL(location.href); if (v) u.searchParams.set(k, v); else u.searchParams.delete(k); history.replaceState(null, '', u); };
    const ponerPortada = () => {
      enDireccion('portada', portadaActual());
      enDireccion('encuadre', portadaActual() && encuadreActual() === 'puerto' ? 'puerto' : '');
      pintarMando();
      altoMando();
      emitir('juanin:portada', { portada: portadaActual(), encuadre: encuadreActual() });
      medirPuntos();
    };
    bPort.forEach((b) => b.addEventListener('click', () => {
      PORTADAS.forEach((p) => raiz.classList.remove('boceto-' + p));
      raiz.classList.toggle('con-boceto', !!b.dataset.portada);
      if (b.dataset.portada) raiz.classList.add('boceto-' + b.dataset.portada);
      ponerPortada();
    }));
    bEnc.forEach((b) => b.addEventListener('click', () => { raiz.classList.toggle('encuadre-puerto', b.dataset.encuadre === 'puerto'); ponerPortada(); }));
    // la hora de prueba la lee js/ahora.js al cargar: se recarga con ?hora=
    bHora.forEach((b) => b.addEventListener('click', () => { const u = new URL(location.href); if (b.dataset.hora) u.searchParams.set('hora', b.dataset.hora); else u.searchParams.delete('hora'); location.assign(u); }));
    bDens.forEach((b) => b.addEventListener('click', () => {
      const antes = sobria();
      raiz.classList.toggle('densidad-sobria', b.dataset.densidad === 'sobria');
      enDireccion('densidad', sobria() ? 'sobria' : '');
      pintarMando();
      if (antes === sobria()) return;
      emitir('juanin:densidad', { densidad: sobria() ? 'sobria' : 'maqueta' });
      medirPuntos();
    }));
    bColor.forEach((b) => b.addEventListener('click', () => {
      raiz.classList.remove('color-ladrillo', 'color-monte');
      if (b.dataset.color !== 'galeria') raiz.classList.add('color-' + b.dataset.color);
      enDireccion('color', b.dataset.color === 'galeria' ? '' : b.dataset.color);
      pintarMando();
    }));
    pintarMando();
    verMando();
    addEventListener('load', altoMando);
  }
  /* fin del MANDO DE MAQUETA */

  /* ============ 16. medir, y el resize de verdad (no el de la barra del móvil) ============ */
  medirPuntos();
  pintarCabecera();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirPuntos);
  addEventListener('load', medirPuntos);
  if ('ResizeObserver' in window) {
    let alto = document.body.scrollHeight;
    new ResizeObserver(() => { const h = document.body.scrollHeight; if (Math.abs(h - alto) > 2) { alto = h; medirPuntos(); } }).observe(document.body);
  }
  let tRes = 0;
  addEventListener('resize', () => {
    if (esBarra()) return;
    clearTimeout(tRes);
    tRes = setTimeout(() => {
      anchoVista = innerWidth; altoVista = innerHeight;
      galerias.forEach((G) => { desbordaTira(G); marcarEstancia(G); });
      medirPuntos();
      emitir('juanin:resize', { ancho: anchoVista, alto: altoVista });
      alScroll();
    }, 200);
  });
  // recargar a media página: se entra arriba (checklist 12)
  addEventListener('pageshow', () => { if (!location.hash && scrollY > 0) scrollTo(0, 0); });

  J.web = { motion, quieto, sobria, irA, montados, get altoVista() { return altoVista; } };
  emitir('juanin:web', {});
})();
