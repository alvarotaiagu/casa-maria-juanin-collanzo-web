/* Casa María Juanín · propuesta B «Como en casa» · main.js
   1. cabecera con filete al bajar y sección activa · 2. menú móvil · 3. apariciones al bajar · 4. cookies
   5. mapa de Google solo al pedirlo · 6. visor de fotos que abre por NOMBRE · 7. «Ver fechas de…» → motor
   8. MANDO DE MAQUETA (solo con ?revision; no viaja al cliente)
   Sin escuchas de scroll: todo con IntersectionObserver. Sin JS la página se lee entera (los estados vacíos viven
   bajo html.con-movimiento, que pone el script del <head>). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const html = document.documentElement;
  const J = (window.Juanin = window.Juanin || {});

  /* ============ 1. cabecera ============ */
  const cab = $('#cab');
  const centinela = document.createElement('div');
  centinela.setAttribute('aria-hidden', 'true');
  centinela.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
  document.body.prepend(centinela);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => cab.classList.toggle('cab--bajada', !e.isIntersecting)).observe(centinela);
    const enlaces = $$('.cab__nav a');
    const porId = new Map(enlaces.map((a) => [a.getAttribute('href').slice(1), a]));
    const vistas = new Set();
    const ioSec = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) vistas.add(e.target.id); else vistas.delete(e.target.id); });
      const activa = [...porId.keys()].filter((id) => vistas.has(id)).pop();
      enlaces.forEach((a) => a.removeAttribute('aria-current'));
      if (activa) porId.get(activa).setAttribute('aria-current', 'true');
    }, { rootMargin: '-45% 0px -50% 0px' });
    porId.forEach((a, id) => { const s = document.getElementById(id); if (s) ioSec.observe(s); });
  }

  /* ============ 2. menú móvil ============ */
  const menuBtn = $('#menu-btn'), menu = $('#menu-movil');
  function menuAbrir(si) {
    menu.hidden = !si;
    menuBtn.setAttribute('aria-expanded', String(si));
    $('.cab__menu-txt', menuBtn).textContent = si ? 'Cerrar' : 'Menú';
    html.classList.toggle('menu-abierto', si);
    if (si) { const p = $('a', menu); if (p) p.focus(); }
  }
  menuBtn.addEventListener('click', () => menuAbrir(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menuAbrir(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { menuAbrir(false); menuBtn.focus(); } });
  let anchoVista = innerWidth;
  addEventListener('resize', () => {
    // la barra del móvil cambia solo el alto: no se rehace nada
    if (innerWidth === anchoVista) return;
    anchoVista = innerWidth;
    if (innerWidth >= 980 && !menu.hidden) menuAbrir(false);
  });

  /* ============ 3. apariciones ============ */
  const aparecen = $$('[data-aparece]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    aparecen.forEach((el) => io.observe(el));
  } else aparecen.forEach((el) => el.classList.add('visto'));

  /* ============ 4. cookies (el mando se aparta mientras están) ============ */
  const ck = $('#cookies');
  const LLAVE = 'juanin-cookies';
  const leer = () => { try { return localStorage.getItem(LLAVE); } catch (e) { return null; } };
  const guardar = (v) => { try { localStorage.setItem(LLAVE, v); } catch (e) {} };
  const mando = $('#mando');
  const verMando = () => { if (mando) mando.hidden = !html.classList.contains('revision') || !ck.hidden; };
  if (leer() !== '1') ck.hidden = false;
  $('#ck-si').addEventListener('click', () => { guardar('1'); ck.hidden = true; verMando(); });
  $('#abrir-cookies').addEventListener('click', () => { ck.hidden = false; verMando(); $('#ck-si').focus(); });

  /* ============ 5. mapa de Google solo al pedirlo ============ */
  const mapaBtn = $('#mapa-btn');
  if (mapaBtn) mapaBtn.addEventListener('click', () => {
    const marco = document.createElement('iframe');
    marco.src = mapaBtn.dataset.mapSrc;
    marco.title = 'Mapa con Casa María Juanín en Collanzo';
    marco.loading = 'lazy';
    marco.referrerPolicy = 'no-referrer-when-downgrade';
    mapaBtn.replaceWith(marco);
  });

  /* ============ 6. visor de fotos: abre por NOMBRE ============ */
  const visor = $('#visor'), vImg = $('#visor-img'), vTit = $('#visor-tit'), vPie = $('#visor-pie'), vCuenta = $('#visor-cuenta');
  const NOMBRES = { panera: 'La Panera', capitan: 'El Capitán', salao: 'El Salao' };
  let serie = [], pos = 0, origen = null, serieId = '';
  const serieDe = (id) => $$(`.foto[data-serie="${id}"]`).map((b) => ({ nombre: b.dataset.foto, alt: b.dataset.alt, estancia: b.dataset.estancia }));
  function mostrar(i) {
    pos = (i + serie.length) % serie.length;
    const f = serie[pos];
    vImg.src = `../img/fotos/${f.nombre}-800.jpg`;
    vImg.alt = f.alt;
    vImg.dataset.nombre = f.nombre;
    vTit.textContent = `${NOMBRES[serieId] || ''} · ${f.estancia}`;
    vPie.textContent = f.alt + '.';
    vCuenta.textContent = `${pos + 1} de ${serie.length}`;
  }
  function abrir(id, nombre, desde) {
    serie = serieDe(id);
    if (!serie.length) return false;
    serieId = id;
    const i = serie.findIndex((f) => f.nombre === nombre);
    if (i < 0) return false;
    origen = desde || document.activeElement;
    mostrar(i);
    if (typeof visor.showModal === 'function') { if (!visor.open) visor.showModal(); } else visor.setAttribute('open', '');
    $('#visor-cerrar').focus();
    return true;
  }
  function cerrar() { if (visor.open) visor.close(); }
  visor.addEventListener('close', () => { if (origen && origen.focus) origen.focus(); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.foto, .estancia');
    if (b && b.dataset.foto) abrir(b.dataset.serie, b.dataset.foto, b);
  });
  $('#visor-ant').addEventListener('click', () => mostrar(pos - 1));
  $('#visor-sig').addEventListener('click', () => mostrar(pos + 1));
  $('#visor-cerrar').addEventListener('click', cerrar);
  visor.addEventListener('click', (e) => { if (e.target === visor) cerrar(); });
  visor.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(pos - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(pos + 1); }
  });
  J.visor = { abrir, cerrar, get actual() { return serie[pos] && serie[pos].nombre; } };

  /* ============ 7. «Ver fechas de…» elige el apartamento en el motor ============ */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-reservar]');
    if (a && J.motor) J.motor.apartamento(a.dataset.reservar);
  });

  /* ============ 8. MANDO DE MAQUETA (no viaja al cliente; ver README) ============ */
  if (mando && html.classList.contains('revision')) {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const marcar = () => {
      const sobria = html.classList.contains('sobria');
      const color = html.classList.contains('color-teja') ? 'teja' : html.classList.contains('color-galeria') ? 'galeria' : 'prado';
      $$('[data-version]', mando).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.version === 'sobria') === sobria)));
      $$('[data-color]', mando).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === color)));
    };
    mando.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.version) {
        const sobria = b.dataset.version === 'sobria';
        html.classList.toggle('sobria', sobria);
        html.classList.toggle('con-movimiento', !sobria && !quieto);
        if (!sobria) aparecen.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add('visto'); });
        try { sessionStorage.setItem('juanin-b-version', sobria ? 'sobria' : 'casa'); } catch (er) {}
      }
      if (b.dataset.color) {
        html.classList.remove('color-teja', 'color-galeria');
        if (b.dataset.color !== 'prado') html.classList.add('color-' + b.dataset.color);
        try { sessionStorage.setItem('juanin-b-color', b.dataset.color); } catch (er) {}
      }
      marcar();
    });
    marcar();
  }
  verMando();
  /* fin del MANDO DE MAQUETA */
})();
