/* ------------------------------------------------------------------
   Casa María Juanín · propuesta D «Los colores de la fachada» · main.js
   1. menú móvil · 2. apariciones · 3. la fachada como selector de apartamentos y su galería por estancias
   4. el buscador de la portada → el simulador · 5. visor de fotos por NOMBRE · 6. cookies · 7. mapa a petición
   8. el enlace de la cabecera de la sección que se ve · 9. MANDO DE MAQUETA (solo con ?revision)
   Sin GSAP ni librerías: CSS + IntersectionObserver. Con movimiento reducido no hay clase html.mov y todo se ve quieto.
   ------------------------------------------------------------------ */
(function () {
  'use strict';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const raiz = document.documentElement;
  const J = (window.Juanin = window.Juanin || {});
  const mov = () => raiz.classList.contains('mov');

  /* ============ 1. menú móvil ============ */
  const btnMenu = $('#btn-menu'), menu = $('#menu-movil');
  function abrirMenu(si) {
    btnMenu.setAttribute('aria-expanded', String(si));
    btnMenu.querySelector('.vh').textContent = si ? 'Cerrar el menú' : 'Abrir el menú';
    menu.hidden = !si;
    document.body.classList.toggle('menu', si);
  }
  btnMenu.addEventListener('click', () => abrirMenu(btnMenu.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) abrirMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { abrirMenu(false); btnMenu.focus(); } });
  matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) abrirMenu(false); });

  /* ============ 2. apariciones al entrar en pantalla (solo con movimiento) ============ */
  const aparecen = $$('.aparece');
  // escalonado dentro de cada grupo
  aparecen.forEach((el) => { const hermanos = $$(':scope > .aparece', el.parentElement); el.style.setProperty('--i', String(Math.min(hermanos.indexOf(el), 8))); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting || en.boundingClientRect.bottom < 0) { en.target.classList.add('visto'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    aparecen.forEach((el) => io.observe(el));
  } else aparecen.forEach((el) => el.classList.add('visto'));

  /* ============ 3. los apartamentos: pestañas, la fachada que se enciende y la galería por estancias ============ */
  const tabs = $$('.pestanas [role="tab"]');
  const panels = $$('.apto');
  const plantas = $$('#fachada .fz-planta');
  const fachada = $('#fachada');
  const NOMBRES = { panera: ['1.ª', 'La Panera'], capitan: ['2.ª', 'El Capitán'], salao: ['3.ª', 'El Salao'] };
  // los rótulos de planta, a la derecha del dibujo, a la altura de cada planta
  const rotulos = [];
  if (fachada && plantas.length) {
    const svg = $('svg', fachada);
    const alto = svg.viewBox.baseVal.height;
    plantas.forEach((g) => {
      const z = $('.fz-zona', g), id = g.dataset.apto;
      const y = +z.getAttribute('y') + +z.getAttribute('height') / 2;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'fachada__pl'; b.dataset.apto = id; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true');
      b.style.top = (y / alto * 100).toFixed(2) + '%';
      b.innerHTML = `<span>${NOMBRES[id][0]} planta<b>${NOMBRES[id][1]}</b></span>`;
      fachada.appendChild(b);
      rotulos.push(b);
      $$('.fz-vidrio', g).forEach((v, i) => v.style.setProperty('--v', String(i)));
      g.addEventListener('click', () => elegirApto(id, true));
    });
    rotulos.forEach((b) => b.addEventListener('click', () => elegirApto(b.dataset.apto, true)));
  }

  function elegirEstancia(art, est) {
    $$('.estancias button', art).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.est === est)));
    const lis = $$('.fotos li', art);
    const ver = lis.filter((li) => li.dataset.est === est);
    lis.forEach((li) => { li.classList.toggle('ver', ver.includes(li)); li.classList.remove('solo'); });
    if (ver.length === 1) ver[0].classList.add('solo');
  }
  panels.forEach((art) => {
    const primera = $('.estancias button', art);
    if (primera) elegirEstancia(art, primera.dataset.est);
    $$('.estancias button', art).forEach((b) => b.addEventListener('click', () => elegirEstancia(art, b.dataset.est)));
  });

  function elegirApto(id, conFoco) {
    tabs.forEach((t) => { const si = t.dataset.apto === id; t.setAttribute('aria-selected', String(si)); t.tabIndex = si ? 0 : -1; if (si && conFoco === 'tab') t.focus(); });
    panels.forEach((p) => p.classList.toggle('on', p.dataset.apto === id));
    plantas.forEach((g) => g.classList.toggle('on', g.dataset.apto === id));
    rotulos.forEach((b) => b.classList.toggle('on', b.dataset.apto === id));
    J.aptoVisto = id;
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => elegirApto(t.dataset.apto));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); elegirApto(tabs[e.key === 'Home' ? 0 : tabs.length - 1].dataset.apto, 'tab'); return; }
      if (!d) return;
      e.preventDefault();
      elegirApto(tabs[(i + d + tabs.length) % tabs.length].dataset.apto, 'tab');
    });
  });
  if (tabs.length) elegirApto('panera');

  /* ============ 4. el buscador de la portada lleva al simulador ============ */
  const fb = $('#buscador');
  const pad = (n) => String(n).padStart(2, '0');
  const clave = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const sumar = (k, n) => { const [y, m, d] = k.split('-').map(Number); const x = new Date(y, m - 1, d + n); return clave(x); };
  function irAReservar() {
    const r = $('#reservar');
    r.scrollIntoView({ behavior: mov() ? 'smooth' : 'auto', block: 'start' });
    const t = $('#motor-tit-paso') || $('#t-reservar');
    if (t) setTimeout(() => { t.focus({ preventScroll: true }); }, mov() ? 700 : 30);
  }
  J.irAReservar = irAReservar;
  if (fb) {
    const fLleg = $('#b-llegada'), fSal = $('#b-salida'), out = $('#b-pers'), selApto = $('#b-apto'), nota = $('#b-nota');
    const hoy = (() => { try { const q = new URLSearchParams(location.search).get('motor-hoy'); if (q && /^\d{4}-\d\d-\d\d$/.test(q)) return q; } catch (e) {} return clave(new Date()); })();
    fLleg.min = hoy; fSal.min = sumar(hoy, 2);
    fLleg.addEventListener('change', () => {
      if (!fLleg.value) return;
      fSal.min = sumar(fLleg.value, 2);
      if (!fSal.value || fSal.value < fSal.min) fSal.value = sumar(fLleg.value, 2);
    });
    let pers = 2;
    const pintarPers = () => {
      out.textContent = String(pers);
      out.classList.remove('salta'); void out.offsetWidth; if (mov()) out.classList.add('salta');
      $$('[data-paso]', fb).forEach((b) => { b.disabled = (+b.dataset.paso < 0 && pers <= 1) || (+b.dataset.paso > 0 && pers >= 5); });
    };
    $$('[data-paso]', fb).forEach((b) => b.addEventListener('click', () => { pers = Math.max(1, Math.min(5, pers + +b.dataset.paso)); pintarPers(); }));
    pintarPers();
    fb.addEventListener('submit', (e) => {
      e.preventDefault();
      nota.classList.remove('aviso');
      const a = fLleg.value, s = fSal.value, apt = selApto.value;
      const M = J.motor;
      if (!M) { irAReservar(); return; }
      M.borrar(); // cada búsqueda empieza limpia: si las fechas nuevas no valen, no quedan las de antes
      M.apartamento(apt);
      M.personas(pers);
      let aviso = '';
      if (a && s) {
        if (s <= a) aviso = 'La salida tiene que ser después de la llegada.';
        else if (!M.fechas(a, s)) {
          M.mes(a.slice(0, 7));
          aviso = (Math.round((new Date(s) - new Date(a)) / 864e5) < 2) ? 'La estancia mínima es de 2 noches: elige la salida en el calendario.'
            : 'Esas noches no están libres para ' + pers + (pers === 1 ? ' persona' : ' personas') + ': elige otras en el calendario.';
        }
      } else if (a) { M.mes(a.slice(0, 7)); aviso = 'Elige la salida en el calendario.'; }
      if (aviso) M.aviso(aviso);
      irAReservar();
    });
  }
  // los botones «Ver noches libres en …» de cada apartamento
  $$('[data-reservar]').forEach((b) => b.addEventListener('click', () => { if (J.motor) J.motor.apartamento(b.dataset.reservar); irAReservar(); }));

  /* ============ 5. visor de fotos: se abre por el NOMBRE de la foto ============ */
  const visor = $('#visor'), vImg = $('#visor-img'), vPie = $('#visor-pie'), vN = $('#visor-n');
  let serie = [], pos = 0;
  function poner(i) {
    pos = (i + serie.length) % serie.length;
    const b = serie[pos], img = $('img', b);
    vImg.src = '../img/fotos/' + b.dataset.foto + '-800.jpg';
    vImg.alt = img.alt;
    vImg.dataset.foto = b.dataset.foto;
    vPie.textContent = img.alt + '.';
    vN.textContent = '(' + (pos + 1) + ' de ' + serie.length + ')';
  }
  function abrirVisor(boton) {
    const art = boton.closest('.galeria');
    serie = $$('.foto', art);
    // por NOMBRE, no por posición en la rejilla
    const i = serie.findIndex((b) => b.dataset.foto === boton.dataset.foto);
    poner(i < 0 ? 0 : i);
    if (typeof visor.showModal === 'function') visor.showModal(); else visor.setAttribute('open', '');
    $('#visor-cerrar').focus();
  }
  J.visor = { abrir: (nombre) => { const b = $('.foto[data-foto="' + nombre + '"]'); if (b) abrirVisor(b); } };
  $$('.foto').forEach((b) => b.addEventListener('click', () => abrirVisor(b)));
  $('#visor-ant').addEventListener('click', () => poner(pos - 1));
  $('#visor-sig').addEventListener('click', () => poner(pos + 1));
  $('#visor-cerrar').addEventListener('click', () => visor.close());
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target.classList.contains('visor__in')) visor.close(); });
  visor.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') poner(pos - 1); if (e.key === 'ArrowRight') poner(pos + 1); });

  /* ============ 6. cookies (el mando se aparta mientras están) ============ */
  const ck = $('#cookies');
  const LLAVE = 'juanin-d-cookies';
  const leer = () => { try { return localStorage.getItem(LLAVE); } catch (e) { return null; } };
  const guardar = (v) => { try { localStorage.setItem(LLAVE, v); } catch (e) {} };
  const mando = $('#mando');
  const verMando = () => { if (mando && raiz.classList.contains('revision')) mando.hidden = !ck.hidden; };
  if (!leer()) ck.hidden = false;
  const cerrarCk = (v) => { guardar(v); ck.hidden = true; verMando(); };
  $('#ck-si').addEventListener('click', () => cerrarCk('si'));
  $('#ck-no').addEventListener('click', () => cerrarCk('no'));
  $('#abrir-cookies').addEventListener('click', () => { ck.hidden = false; verMando(); $('#ck-si').focus(); });

  /* ============ 7. mapa de Google solo al pedirlo ============ */
  const mapaBtn = $('#mapa-btn');
  if (mapaBtn) mapaBtn.addEventListener('click', () => {
    const marco = document.createElement('iframe');
    marco.src = 'https://www.google.com/maps?q=' + encodeURIComponent('Apartamentos Casa María Juanín, Ctra. General 48, 33680 Collanzo, Asturias') + '&z=15&output=embed';
    marco.loading = 'lazy';
    marco.title = 'Mapa con Casa María Juanín en Collanzo';
    marco.referrerPolicy = 'no-referrer-when-downgrade';
    $('#mapa').appendChild(marco);
    $('#mapa-consent').remove();
  });

  /* ============ 8. la cabecera marca la sección que se ve ============ */
  const enlaces = $$('.cab__nav a');
  if ('IntersectionObserver' in window && enlaces.length) {
    const io2 = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      enlaces.forEach((a) => { if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }), { rootMargin: '-45% 0px -50% 0px' });
    enlaces.forEach((a) => { const s = $(a.getAttribute('href')); if (s) io2.observe(s); });
  }

  /* ============ 9. MANDO DE MAQUETA: Fachada / Sobria (solo con ?revision; no viaja al cliente) ============ */
  if (mando && raiz.classList.contains('revision')) {
    verMando();
    $$('[data-densidad]', mando).forEach((b) => b.addEventListener('click', () => {
      const sobria = b.dataset.densidad === 'sobria';
      raiz.classList.toggle('sobria', sobria);
      $$('[data-densidad]', mando).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
  }
  /* fin del MANDO DE MAQUETA */
})();
