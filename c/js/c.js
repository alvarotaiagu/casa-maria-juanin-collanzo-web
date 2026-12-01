/* Casa María Juanín · propuesta C «El ultramarinos» · c.js
   Entradas al llegar, el rótulo del pie que se pinta, cabecera, menú móvil, anclas, las fichas de los tres
   apartamentos (pestañas), el escaparate y el visor por NOMBRE, el cartel colgado de la portada (gesto),
   cookies, mapa a petición y el mando de maqueta (?revision). El motor va en reserva.js (Juanin.motor). */
(function () {
  'use strict';
  const raiz = document.documentElement;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const J = (window.Juanin = window.Juanin || {});

  /* 1. entradas al llegar: se observa el CONTENEDOR (checklist punto 13); sin IO o con movimiento reducido, todo visible */
  const entran = $$('[data-entra]');
  if (!quieto && 'IntersectionObserver' in window) {
    raiz.classList.add('con-movimiento');
    const deCaja = new Map();
    entran.forEach((el) => { const c = el.parentElement || el; if (!deCaja.has(c)) deCaja.set(c, []); deCaja.get(c).push(el); });
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      (deCaja.get(e.target) || []).forEach((el, i) => { el.style.transitionDelay = (i * 70) + 'ms'; el.classList.add('es-visto'); });
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    deCaja.forEach((_, c) => io.observe(c));
    // el rótulo del pie se pinta al llegar (lo que la portada abrió, el pie lo cierra)
    const pie = $('[data-rotulo-pie]');
    if (pie) {
      const iop = new IntersectionObserver((es) => { if (es[0].isIntersecting) { pie.classList.add('pinta'); iop.disconnect(); } }, { threshold: .35 });
      iop.observe(pie);
    }
  } else entran.forEach((el) => el.classList.add('es-visto'));

  /* 2. la cabecera enseña su raya al dejar arriba la portada (IO sobre un testigo, sin escuchar el scroll) */
  const cab = $('#cab');
  const testigo = document.createElement('div');
  testigo.setAttribute('aria-hidden', 'true');
  testigo.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none';
  document.body.prepend(testigo);
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => cab.classList.toggle('con-linea', !es[0].isIntersecting)).observe(testigo);

  /* 3. menú móvil */
  const btnMenu = $('#menu-btn'), menu = $('#menu-movil');
  const cerrarMenu = () => { document.body.classList.remove('menu'); btnMenu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true'); };
  btnMenu.addEventListener('click', () => {
    const abierto = document.body.classList.toggle('menu');
    btnMenu.setAttribute('aria-expanded', String(abierto));
    menu.setAttribute('aria-hidden', String(!abierto));
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { cerrarMenu(); btnMenu.focus(); } });
  // al girar o ensanchar, el menú abierto se cierra (solo si cambia el ancho: la barra del móvil no rehace nada)
  let anchoVista = innerWidth;
  addEventListener('resize', () => { if (innerWidth === anchoVista) return; anchoVista = innerWidth; if (innerWidth > 1120) cerrarMenu(); });

  /* 4. anclas y «reservar este» */
  const irA = (dest) => {
    const t = typeof dest === 'string' ? $(dest) : dest;
    if (!t) return;
    t.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
  };
  J.irA = irA;
  document.addEventListener('click', (e) => {
    const r = e.target.closest('[data-reservar]');
    if (r) {
      e.preventDefault(); cerrarMenu();
      if (J.motor) J.motor.apartamento(r.getAttribute('data-reservar'));
      irA('#reservar');
      return;
    }
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const destino = a.getAttribute('href');
    if (destino.length < 2 || !$(destino)) return;
    e.preventDefault(); cerrarMenu(); irA(destino);
    history.replaceState(null, '', destino);
    const t = $(destino);
    setTimeout(() => { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }, quieto ? 30 : 700);
  });

  /* 5. las fichas de los tres apartamentos (pestañas con flechas) */
  const tabs = $$('.ficha-tab');
  const paneles = $$('.apto');
  function elegirFicha(id, foco) {
    tabs.forEach((t) => { const on = t.dataset.apto === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && foco) t.focus(); });
    paneles.forEach((p) => {
      const on = p.dataset.apto === id;
      p.hidden = !on;
      if (on) { p.classList.remove('entra'); void p.offsetWidth; p.classList.add('entra'); p.querySelectorAll('[data-entra]').forEach((el) => el.classList.add('es-visto')); }
    });
  }
  if (tabs.length) {
    elegirFicha(tabs[0].dataset.apto);
    paneles.forEach((p) => p.classList.remove('entra'));
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => elegirFicha(t.dataset.apto));
      t.addEventListener('keydown', (e) => {
        let j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j === null) return;
        e.preventDefault(); elegirFicha(tabs[j].dataset.apto, true);
      });
    });
  }
  J.ficha = elegirFicha;

  /* 6. escaparate: la miniatura cambia la foto grande; la grande abre el visor por NOMBRE (checklist punto 11) */
  const F = '../img/fotos/';
  const serieDe = (gal) => $$('.mini', gal).map((m) => ({ nombre: m.dataset.foto, alt: m.dataset.alt, estancia: m.dataset.estancia }));
  function ponerEnEscaparate(gal, nombre) {
    const f = serieDe(gal).find((x) => x.nombre === nombre);
    if (!f) return;
    const enlace = $('.escaparate__foto', gal), img = $('img', enlace);
    $$('source', enlace).forEach((s) => { const ext = s.type.split('/')[1]; s.srcset = `${F}${nombre}-480.${ext} 480w, ${F}${nombre}-800.${ext} 800w`; });
    img.srcset = `${F}${nombre}-480.jpg 480w, ${F}${nombre}-800.jpg 800w`;
    img.src = `${F}${nombre}-800.jpg`;
    img.alt = f.alt;
    enlace.href = `${F}${nombre}-800.jpg`;
    enlace.dataset.foto = nombre;
    enlace.setAttribute('aria-label', 'Ampliar la foto: ' + f.alt);
    $('.escaparate__estancia', gal).textContent = f.estancia;
    $('.escaparate__alt', gal).textContent = f.alt + '.';
    $$('.mini', gal).forEach((m) => { if (m.dataset.foto === nombre) m.setAttribute('aria-current', 'true'); else m.removeAttribute('aria-current'); });
  }
  $$('[data-galeria]').forEach((gal) => {
    gal.addEventListener('click', (e) => {
      const mini = e.target.closest('.mini');
      if (mini) { e.preventDefault(); ponerEnEscaparate(gal, mini.dataset.foto); return; }
      const grande = e.target.closest('.escaparate__foto');
      if (grande) { e.preventDefault(); abrirVisor(serieDe(gal), grande.dataset.foto); }
    });
  });

  /* 7. visor */
  const visor = $('#visor'), vImg = $('#visor-img'), vPie = $('#visor-pie');
  let serie = [], pos = 0, volverA = null;
  function pintarVisor() {
    const f = serie[pos];
    vImg.src = `${F}${f.nombre}-800.jpg`;
    vImg.alt = f.alt;
    vImg.dataset.nombre = f.nombre;
    vPie.innerHTML = `<b>${f.estancia}</b> · ${f.alt}. <span>${pos + 1} de ${serie.length}</span>`;
  }
  function abrirVisor(lista, nombre) {
    serie = lista; pos = Math.max(0, lista.findIndex((x) => x.nombre === nombre));
    volverA = document.activeElement;
    pintarVisor();
    if (typeof visor.showModal === 'function') visor.showModal(); else visor.setAttribute('open', '');
  }
  J.visor = { abrir: abrirVisor };
  const mover = (d) => { pos = (pos + d + serie.length) % serie.length; pintarVisor(); };
  $('#visor-prev').addEventListener('click', () => mover(-1));
  $('#visor-next').addEventListener('click', () => mover(1));
  $('#visor-cerrar').addEventListener('click', () => visor.close());
  visor.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') mover(1); else if (e.key === 'ArrowLeft') mover(-1); });
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target.classList.contains('visor__in')) visor.close(); });
  visor.addEventListener('close', () => { if (volverA && volverA.focus) volverA.focus({ preventScroll: true }); });

  /* 8. el cartel colgado de la portada: se balancea con el dedo o el ratón y vuelve a su sitio */
  const colg = $('#colgante');
  if (colg) {
    const REPOSO = 4, TOPE = 55;
    let ang = REPOSO, vel = 0, arrastra = false, ultimo = 0, bucle = 0, px = 0, py = 0, movido = false, x0 = 0;
    const poner = () => colg.style.setProperty('--giro', ang.toFixed(2) + 'deg');
    const paso = (t) => {
      const dt = Math.min(0.033, (t - ultimo) / 1000 || 0.016); ultimo = t;
      vel += (-62 * (ang - REPOSO) - 3.2 * vel) * dt;
      ang += vel * dt; poner();
      if (Math.abs(ang - REPOSO) < 0.05 && Math.abs(vel) < 0.5) { ang = REPOSO; vel = 0; poner(); bucle = 0; return; }
      bucle = requestAnimationFrame(paso);
    };
    const soltar = () => {
      if (quieto) { ang = REPOSO; vel = 0; poner(); return; }
      if (!bucle) { ultimo = performance.now(); bucle = requestAnimationFrame(paso); }
    };
    colg.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      const fig = colg.offsetParent.getBoundingClientRect();
      px = fig.left + colg.offsetLeft + colg.offsetWidth / 2; py = fig.top + colg.offsetTop;
      arrastra = true; movido = false; x0 = e.clientX;
      colg.classList.add('agarrado');
      cancelAnimationFrame(bucle); bucle = 0;
      try { colg.setPointerCapture(e.pointerId); } catch (er) {}
    });
    colg.addEventListener('pointermove', (e) => {
      if (!arrastra) return;
      if (Math.abs(e.clientX - x0) > 3) movido = true;
      const nuevo = Math.max(-TOPE, Math.min(TOPE, -Math.atan2(e.clientX - px, Math.max(20, e.clientY - py)) * 180 / Math.PI));
      const t = performance.now();
      vel = (nuevo - ang) / Math.max(0.008, (t - (ultimo || t)) / 1000) * 0.5; ultimo = t;
      ang = nuevo; poner();
    });
    const fin = () => {
      if (!arrastra) return;
      arrastra = false; colg.classList.remove('agarrado');
      if (!movido && !quieto) vel += 160;     // un toque lo empuja
      vel = Math.max(-500, Math.min(500, vel));
      soltar();
    };
    colg.addEventListener('pointerup', fin);
    colg.addEventListener('pointercancel', fin);
    colg.addEventListener('lostpointercapture', fin);
    J.colgante = { estado: () => ({ ang, vel, quieto: !bucle }) };
  }

  /* 9. cookies (y el mando se aparta mientras están) */
  const ck = $('#cookies');
  const LLAVE = 'juanin-cookies';
  const leer = () => { try { return localStorage.getItem(LLAVE); } catch (e) { return null; } };
  const guardar = (v) => { try { localStorage.setItem(LLAVE, v); } catch (e) {} };
  const mando = $('#mando');
  const verMando = () => { if (mando && raiz.classList.contains('revision')) mando.hidden = !ck.hidden; };
  if (!leer()) ck.hidden = false;
  const cerrarCk = (v) => { guardar(v); ck.hidden = true; verMando(); };
  $('#ck-si').addEventListener('click', () => cerrarCk('si'));
  $('#ck-no').addEventListener('click', () => cerrarCk('no'));
  $('#abrir-cookies').addEventListener('click', () => { ck.hidden = false; verMando(); $('#ck-si').focus(); });

  /* 10. mapa de Google solo al pedirlo (sin API key) */
  const mapaBtn = $('#mapa-btn');
  if (mapaBtn) mapaBtn.addEventListener('click', () => {
    const marco = document.createElement('iframe');
    marco.src = 'https://www.google.com/maps?q=' + encodeURIComponent('Apartamentos Casa María Juanín, Ctra. General 48, 33680 Collanzo, Asturias') + '&z=15&output=embed';
    marco.loading = 'lazy';
    marco.title = 'Mapa con Casa María Juanín en Collanzo';
    marco.referrerPolicy = 'no-referrer-when-downgrade';
    $('#mapa').appendChild(marco);
    mapaBtn.remove();
  });

  /* 11. MANDO DE MAQUETA (no viaja al cliente): solo con ?revision */
  if (mando && raiz.classList.contains('revision')) {
    const pintarMando = () => $$('button', mando).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.version === 'sobria') === raiz.classList.contains('sobria'))));
    mando.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-version]');
      if (!b) return;
      raiz.classList.toggle('sobria', b.dataset.version === 'sobria');
      pintarMando();
      try { const u = new URL(location.href); if (b.dataset.version === 'sobria') u.searchParams.set('version', 'sobria'); else u.searchParams.delete('version'); history.replaceState(null, '', u); } catch (er) {}
    });
    pintarMando(); verMando();
  }
  /* fin del MANDO DE MAQUETA */
})();
