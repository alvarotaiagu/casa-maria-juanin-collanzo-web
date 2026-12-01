/* Casa María Juanín · propuesta C · reserva.js · motor de reservas de DEMOSTRACIÓN para TRES apartamentos.
   La lógica es la de la propuesta A (../js/reserva.js): calendario de 12 meses por apartamento con noches ocupadas
   DE EJEMPLO (semilla fija), «el que esté libre» según las personas, aforo y mínimo de noches. Aquí el resumen es un
   ALBARÁN de mostrador: sus líneas se imprimen al tener las fechas y, al pedirlas, lleva el sello de demostración.
   No hay servidor ni formulario: no se envía ni se guarda nada, ni se piden datos personales.
   Una sola fuente: ../data/apartamentos.json (si no se puede leer, valen los mismos valores de respaldo de abajo).
   SUPUESTOS (marcados también en la página y en el README): 85 € baja y 115 € alta por apartamento y noche; alta = la
   de la nieve, del 26 de noviembre a fin de Semana Santa (Domingo de Resurrección incluido); Nochevieja 150 €;
   supletoria 12 € la noche desde la 5.ª persona; mínimo 2 noches; El Salao es el de 4 plazas.
   API: Juanin.motor.apartamento(id), .personas(n), .fechas(entrada, salida), .mes(v), .pedir(), .borrar(), .estado
   ?motor-hoy=AAAA-MM-DD fija «hoy» para las pruebas. */
(function () {
  'use strict';
  const raiz = document.getElementById('motor');
  if (!raiz) return;
  const J = (window.Juanin = window.Juanin || {});
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- fechas ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const clave = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const deClave = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const mas = (k, n) => { const d = deClave(k); d.setDate(d.getDate() + n); return clave(d); };
  const entre = (a, b) => Math.round((deClave(b) - deClave(a)) / 864e5);
  const hoy = (() => { try { const q = new URLSearchParams(location.search).get('motor-hoy'); if (q && /^\d{4}-\d\d-\d\d$/.test(q)) return q; } catch (e) {} return clave(new Date()); })();
  const fCorta = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
  const fLarga = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fNum = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const fEur = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const corta = (k) => fCorta.format(deClave(k));
  const eur = (n) => fEur.format(Math.round(n * 100) / 100) + ' €';
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  // Domingo de Pascua (algoritmo anónimo gregoriano)
  const cachePascua = new Map();
  function pascua(y) {
    if (cachePascua.has(y)) return cachePascua.get(y);
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    const r = clave(new Date(y, mes - 1, dia));
    cachePascua.set(y, r);
    return r;
  }

  /* ---------- los apartamentos y las tarifas (copia de respaldo de data/apartamentos.json) ---------- */
  let APTOS = [
    { id: 'panera', letra: 'P', nombre: 'La Panera', planta_texto: '1.ª planta', plazas: { fijas: 4, supletorias: 1, max: 5, texto: '4 a 5 personas' } },
    { id: 'capitan', letra: 'C', nombre: 'El Capitán', planta_texto: '2.ª planta', plazas: { fijas: 4, supletorias: 1, max: 5, texto: '4 a 5 personas' } },
    { id: 'salao', letra: 'S', nombre: 'El Salao', planta_texto: '3.ª planta', plazas: { fijas: 4, supletorias: 0, max: 4, texto: '4 personas' } },
  ];
  let T = { baja: 85, alta: 115, nochevieja: 150, supletoria: 12, minimo_noches: 2 };
  const apto = (id) => APTOS.find((a) => a.id === id);
  const MAXP = () => Math.max(...APTOS.map((a) => a.plazas.max));
  const VENTANA = 12;

  const cacheAlta = new Map();
  function esAlta(k) {
    if (cacheAlta.has(k)) return cacheAlta.get(k);
    const y = +k.slice(0, 4), md = k.slice(5);
    const v = md >= '11-26' || k <= pascua(y);
    cacheAlta.set(k, v);
    return v;
  }
  const esNochevieja = (k) => k.slice(5) === '12-31';
  const precioNoche = (k) => (esNochevieja(k) ? T.nochevieja : esAlta(k) ? T.alta : T.baja);

  /* ---------- noches ocupadas de ejemplo, por apartamento (semilla fija: siempre las mismas) ---------- */
  function azar(s) { return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const SEMILLA = { panera: 510, capitan: 1898, salao: 2006 };
  function generar(id) {
    const set = new Set();
    const tomar = (a, n) => { for (let i = 0; i < n; i++) set.add(mas(a, i)); };
    const anios = new Set();
    for (let k = mas(hoy, -40), fin = mas(hoy, 400); k <= fin; k = mas(k, 1)) anios.add(+k.slice(0, 4));
    anios.forEach((y) => {
      const r = azar(y * 1000 + (SEMILLA[id] || 7));
      for (let k = `${y}-01-01`; k <= `${y}-12-31`; k = mas(k, 1)) {
        const w = deClave(k).getDay();
        if (w === 5 && r() < (esAlta(k) ? 0.55 : 0.22)) tomar(k, 2);   // los fines de semana de nieve se llenan más
      }
      if (r() < 0.9) tomar(mas(pascua(y), -4), 4);
      [[`${y}-12-05`, 4], [`${y}-12-29`, 4], [`${y}-02-14`, 3], [`${y}-10-10`, 3], [`${y}-05-01`, 2], [`${y}-11-01`, 2]].forEach(([a, n]) => { if (r() < 0.6) tomar(a, n); });
      let k = `${y}-07-15`;
      while (k < `${y}-08-31`) { const n = 3 + Math.floor(r() * 5); if (r() < 0.7) tomar(k, n); k = mas(k, n + (r() < 0.5 ? 1 : 2)); }
      for (let i = 0; i < 6; i++) { const d = Math.floor(r() * 365); if (r() < 0.6) tomar(mas(`${y}-01-01`, d), 2 + Math.floor(r() * 3)); }
    });
    return set;
  }
  const OCUP = new Map();
  const ocupDe = (id) => { if (!OCUP.has(id)) OCUP.set(id, generar(id)); return OCUP.get(id); };
  const libreApto = (id, k) => !ocupDe(id).has(k);
  const caben = (a, p) => a.plazas.max >= p;

  /* ---------- estado ---------- */
  const b0 = deClave(hoy);
  const st = { apt: 'libre', pers: 2, y: b0.getFullYear(), m: b0.getMonth(), ini: null, fin: null, paso: 'fechas', msg: '', loc: '', asignado: null, impreso: '' };
  const minMes = st.y * 12 + st.m, maxMes = minMes + VENTANA - 1;
  const limite = clave(new Date(b0.getFullYear(), b0.getMonth() + VENTANA, 0));

  const candidatos = () => (st.apt === 'libre' ? APTOS.filter((a) => caben(a, st.pers)) : APTOS.filter((a) => a.id === st.apt));
  const ocupada = (k) => !candidatos().some((a) => libreApto(a.id, k));
  const libreEntreApto = (id, a, b) => { for (let k = a; k < b; k = mas(k, 1)) if (!libreApto(id, k)) return false; return true; };
  const aptoPara = (a, b) => candidatos().find((x) => caben(x, st.pers) && libreEntreApto(x.id, a, b)) || null;
  const noches = () => { if (!st.ini || !st.fin) return []; const r = []; for (let k = st.ini; k < st.fin; k = mas(k, 1)) r.push(k); return r; };
  function cuenta() {
    const n = noches(), a = st.ini && st.fin ? aptoPara(st.ini, st.fin) : null;
    const extra = a ? Math.max(0, st.pers - a.plazas.fijas) : 0;
    let baja = 0, alta = 0, nv = 0;
    n.forEach((k) => { if (esNochevieja(k)) nv++; else if (esAlta(k)) alta++; else baja++; });
    const sup = extra * n.length * T.supletoria;
    return { n: n.length, baja, alta, nv, extra, sup, apto: a, total: baja * T.baja + alta * T.alta + nv * T.nochevieja + sup };
  }
  const aforoMal = () => st.apt !== 'libre' && !caben(apto(st.apt), st.pers);
  const listo = () => { const c = cuenta(); return c.n >= T.minimo_noches && !!c.apto && !aforoMal(); };

  /* ---------- pintar ---------- */
  const DSEM = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const flecha = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;

  function mesHTML(y, m) {
    const primero = new Date(y, m, 1), dias = new Date(y, m + 1, 0).getDate();
    const off = (primero.getDay() + 6) % 7;
    let h = `<div class="mes"><h4 class="mes__tit">${MESES[m]} ${y}</h4><div class="dias" role="group" aria-label="${MESES[m]} de ${y}">`;
    h += DSEM.map((d) => `<span class="dsem" aria-hidden="true">${d}</span>`).join('');
    for (let i = 0; i < off; i++) h += '<span class="vacio"></span>';
    for (let d = 1; d <= dias; d++) {
      const k = `${y}-${pad(m + 1)}-${pad(d)}`;
      const c = ['dia'];
      let dis = false, et = fLarga.format(deClave(k));
      if (k < hoy || k > limite) { c.push('pasado'); dis = true; }
      else if (ocupada(k)) {
        if (st.ini && !st.fin && k > st.ini && aptoPara(st.ini, k)) { c.push('solo-salida'); et += ', libre para salir'; }
        else { c.push('ocupado'); dis = true; et += ', ocupado'; }
      } else et += ', libre';
      if (esAlta(k) && !dis) { c.push('alta'); et += ', temporada alta'; }
      if (st.ini && k === st.ini) { c.push('ini'); et += ', llegada'; }
      if (st.fin && k === st.fin) { c.push('fin'); et += ', salida'; }
      if (st.ini && st.fin && k > st.ini && k < st.fin) c.push('rango');
      h += `<button type="button" class="${c.join(' ')}" data-k="${k}" aria-label="${et}"${dis ? ' aria-disabled="true" tabindex="-1"' : ''}${(k === st.ini || k === st.fin) ? ' aria-pressed="true"' : ''}>${d}</button>`;
    }
    return h + '</div></div>';
  }

  function controles() {
    const opciones = [...APTOS.map((a) => [a.id, a.nombre, a.plazas.max > a.plazas.fijas ? `${a.plazas.fijas} a ${a.plazas.max}` : String(a.plazas.max)]), ['libre', 'El que esté libre', '']];
    const botones = opciones.map(([id, n, p]) => `<button type="button" data-apt="${id}" aria-pressed="${st.apt === id}">${esc(n)}${p ? `<small>${p} personas</small>` : '<small>según las personas</small>'}</button>`).join('');
    let aforo = '';
    if (aforoMal()) {
      const a = apto(st.apt), otros = APTOS.filter((x) => caben(x, st.pers));
      aforo = `<p class="motor__aforo" role="status"><span>${esc(a.nombre)} es para ${a.plazas.max} personas (supuesto). Para ${st.pers}:</span>${otros.map((o) => `<button type="button" data-apt="${o.id}">Cambiar a ${esc(o.nombre)}</button>`).join('')}</p>`;
    }
    const tope = MAXP();
    return `<div class="motor__ctrl"${st.paso !== 'fechas' ? ' inert' : ''}>
      <div class="motor__grupo" role="group" aria-labelledby="m-apt-eti"><span class="motor__eti" id="m-apt-eti">Apartamento</span><div class="aptos-sel">${botones}</div></div>
      <div class="motor__grupo" role="group" aria-labelledby="m-pers-eti"><span class="motor__eti" id="m-pers-eti">Personas</span>
        <div class="pers"><button type="button" data-acc="menos" aria-label="Una persona menos"${st.pers <= 1 ? ' disabled' : ''}>−</button><output id="m-pers" aria-live="polite">${st.pers}</output><button type="button" data-acc="mas" aria-label="Una persona más"${st.pers >= tope ? ' disabled' : ''}>+</button></div></div>
      ${aforo}
      ${st.pers >= tope ? `<p class="motor__mas">¿Sois más de ${tope}? La casa entera son 14 plazas: llama al <a href="tel:+34669750209">669 75 02 09</a>.</p>` : ''}
    </div>`;
  }

  /* el albarán: cabecera de la casa, los datos, las líneas (se imprimen al tener fechas), el total y el sello */
  function albaran() {
    const c = cuenta(), hecho = st.paso === 'hecho';
    const a = hecho ? st.asignado : (st.apt === 'libre' ? c.apto : apto(st.apt));
    const aTxt = a ? `${a.nombre}, ${a.planta_texto}` : 'El que esté libre';
    let lineas = '';
    if (!c.n) lineas = `<p class="albaran__nada">${st.ini ? 'Ahora, el día de salida.' : 'Elige el día de llegada en el calendario.'}</p>`;
    else {
      const fila = (n, txt, p) => `<p class="linea"><span>${n} ${n === 1 ? 'noche' : 'noches'}${txt} × ${eur(p)}</span><i aria-hidden="true"></i><b>${eur(n * p)}</b></p>`;
      if (c.baja) lineas += fila(c.baja, '', T.baja);
      if (c.alta) lineas += fila(c.alta, ' de nieve', T.alta);
      if (c.nv) lineas += fila(c.nv, ' de Nochevieja', T.nochevieja);
      if (c.sup) lineas += `<p class="linea"><span>Cama supletoria × ${c.n} ${c.n === 1 ? 'noche' : 'noches'}</span><i aria-hidden="true"></i><b>${eur(c.sup)}</b></p>`;
      lineas += `<p class="linea linea--total"><span>Total estimado</span><i aria-hidden="true"></i><b data-total>${eur(c.total)}</b></p>`;
    }
    const firma = [st.apt, st.pers, st.ini, st.fin].join('|');
    const imprime = c.n >= T.minimo_noches && firma !== st.impreso;
    if (imprime) st.impreso = firma;
    const acciones = hecho
      ? `<p class="albaran__loc" id="motor-loc">${st.loc}</p>
         <p class="albaran__fino" id="motor-demo-hecho">Pedido de demostración: no se ha enviado ni guardado nada. En la web de verdad, aquí dejarías tu nombre y tu teléfono y la casa te confirmaría la reserva.</p>
         <div class="albaran__acc"><button type="button" class="btn btn--linea" data-acc="otra">Hacer otra</button></div>`
      : `<div class="albaran__acc"><button type="button" class="btn btn--rojo" data-acc="pedir" aria-disabled="${!listo()}">Pedir estas fechas</button>
         ${st.ini ? '<button type="button" class="btn btn--linea" data-acc="borrar">Borrar las fechas</button>' : ''}</div>
         <p class="albaran__fino">Mínimo ${T.minimo_noches} noches. Precio por apartamento y noche: ${eur(T.baja)}, y ${eur(T.alta)} en la temporada de la nieve (supuestos).</p>`;
    return `<div class="albaran${hecho ? ' pedido' : ''}" id="albaran" aria-labelledby="alb-tit">
      <div class="albaran__cab">
        <p class="albaran__casa" id="alb-tit">Casa María Juanín</p>
        <p class="albaran__oficio">Apartamentos · Collanzo</p>
        <p class="albaran__doc"><span>Albarán <b>${hecho ? st.loc : 'sin número'}</b></span><span>${fNum.format(deClave(hoy))}</span></p>
      </div>
      <dl class="albaran__datos">
        <div><dt>Apartamento</dt><dd id="motor-apt">${esc(aTxt)}</dd></div>
        <div><dt>Personas</dt><dd>${st.pers}</dd></div>
        <div><dt>Llegada</dt><dd>${st.ini ? corta(st.ini) : 'por elegir'}</dd></div>
        <div><dt>Salida</dt><dd>${st.fin ? corta(st.fin) : 'por elegir'}</dd></div>
      </dl>
      <div class="albaran__lineas${imprime && !hecho ? ' imprime' : ''}" id="desglose">${lineas}</div>
      <span class="albaran__sello" aria-hidden="true">${hecho ? 'Pedido de prueba' : 'Demostración'}</span>
      ${acciones}
      <p class="motor__msg" aria-live="polite">${st.msgAlb || ''}</p>
    </div>`;
  }

  function pintar(foco) {
    const y2 = st.m === 11 ? st.y + 1 : st.y, m2 = (st.m + 1) % 12, actual = st.y * 12 + st.m;
    raiz.innerHTML = controles() + `<div class="motor__in">
      <div class="motor__cal"${st.paso !== 'fechas' ? ' inert' : ''}>
        <div class="motor__top"><h3>Noches libres${st.apt === 'libre' ? '' : ' en ' + esc(apto(st.apt).nombre)}</h3>
          <button type="button" class="motor__nav" data-acc="prev" aria-label="Mes anterior"${actual <= minMes ? ' disabled' : ''}>${flecha('M15 5l-7 7 7 7')}</button>
          <button type="button" class="motor__nav" data-acc="next" aria-label="Mes siguiente"${actual + 1 >= maxMes ? ' disabled' : ''}>${flecha('M9 5l7 7-7 7')}</button></div>
        <div class="motor__meses">${mesHTML(st.y, st.m)}${mesHTML(y2, m2)}</div>
        <div class="motor__ley"><span><i class="ley-sel"></i>Tu estancia</span><span><i class="ley-ocu"></i>Ocupado (de ejemplo)</span><span><i class="ley-alta"></i>Temporada de la nieve (alta)</span></div>
        <p class="motor__msg" aria-live="polite">${st.msg}</p>
      </div>
      ${albaran()}</div>`;
    st.msgAlb = '';
    if (foco) { const el = raiz.querySelector(foco); if (el) el.focus({ preventScroll: true }); }
  }

  function aMes(v) {
    let y, m;
    const s = String(v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
    if (/^\d{4}-\d{1,2}$/.test(s)) { [y, m] = s.split('-').map(Number); m -= 1; }
    else {
      const n = /^\d{1,2}$/.test(s) ? +s - 1 : MESES.indexOf(s);
      if (n < 0 || n > 11) return false;
      m = n; y = b0.getFullYear(); if (y * 12 + m < minMes) y++;
    }
    const idx = Math.max(minMes, Math.min(maxMes - 1, y * 12 + m));
    st.y = Math.floor(idx / 12); st.m = idx % 12;
    return true;
  }
  function revisarFechas() {
    if (!st.ini) return;
    if (st.fin && !aptoPara(st.ini, st.fin)) {
      st.msg = st.apt === 'libre' ? 'Ningún apartamento con sitio queda libre todas esas noches: elige otras.' : `${apto(st.apt).nombre} tiene noches ocupadas en esas fechas: elige otras.`;
      st.ini = st.fin = null;
    } else if (!st.fin && ocupada(st.ini)) { st.ini = null; }
  }
  function elegirApto(id) {
    if (!(id === 'libre' || apto(id))) return false;
    st.apt = id; st.msg = '';
    revisarFechas();
    return true;
  }
  function pedir() {
    if (!listo()) return false;
    st.asignado = aptoPara(st.ini, st.fin);
    // localizador JUANIN-AAMMDD-X: la llegada y la letra del apartamento (no se guarda en ningún sitio)
    st.loc = 'JUANIN-' + st.ini.slice(2).replace(/-/g, '') + '-' + st.asignado.letra;
    st.paso = 'hecho';
    return true;
  }

  /* ---------- acciones ---------- */
  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !raiz.contains(b)) return;
    if (b.dataset.k) {
      if (b.getAttribute('aria-disabled') === 'true' || st.paso !== 'fechas') return;
      const k = b.dataset.k;
      st.msg = '';
      if (!st.ini || st.fin || k <= st.ini) {
        if (ocupada(k)) return;
        st.ini = k; st.fin = null;
      } else if (!aptoPara(st.ini, k)) {
        st.msg = st.apt === 'libre' ? 'Ningún apartamento con sitio está libre todas esas noches: elige otra salida.' : 'Hay noches ocupadas entre medias: elige otra salida.';
        if (!ocupada(k)) { st.ini = k; st.fin = null; }
      } else if (entre(st.ini, k) < T.minimo_noches) {
        st.msg = `La estancia mínima es de ${T.minimo_noches} noches.`;
      } else st.fin = k;
      pintar(`[data-k="${k}"]`);
      return;
    }
    if (b.dataset.apt) { elegirApto(b.dataset.apt); pintar(`.aptos-sel [data-apt="${b.dataset.apt}"]`); return; }
    const a = b.dataset.acc;
    if (!a) return;
    if (b.getAttribute('aria-disabled') === 'true') {
      if (a === 'pedir') {
        st.msgAlb = aforoMal() ? 'Elige un apartamento donde quepáis.' : !st.ini ? 'Elige primero el día de llegada.' : !st.fin ? 'Falta el día de salida.' : 'Elige otras fechas.';
        pintar('[data-acc="pedir"]');
      }
      return;
    }
    let foco = `[data-acc="${a}"]:not(:disabled)`;
    if (a === 'prev') { if (st.y * 12 + st.m <= minMes) return; if (st.m === 0) { st.m = 11; st.y--; } else st.m--; }
    else if (a === 'next') { if (st.y * 12 + st.m + 1 >= maxMes) return; if (st.m === 11) { st.m = 0; st.y++; } else st.m++; }
    else if (a === 'menos') { st.pers = Math.max(1, st.pers - 1); revisarFechas(); }
    else if (a === 'mas') { st.pers = Math.min(MAXP(), st.pers + 1); revisarFechas(); }
    else if (a === 'borrar') { st.ini = st.fin = null; st.msg = ''; foco = '.dia:not([aria-disabled])'; }
    else if (a === 'pedir') { if (!pedir()) return; foco = '#motor-loc'; }
    else if (a === 'otra') { st.paso = 'fechas'; st.ini = st.fin = null; st.asignado = null; st.loc = ''; foco = '.dia:not([aria-disabled])'; }
    else return;
    pintar(foco);
    if (a === 'pedir') { const l = raiz.querySelector('#motor-loc'); if (l) { l.tabIndex = -1; l.focus({ preventScroll: true }); } }
  });

  /* ---------- API para la web y las pruebas ---------- */
  J.motor = {
    apartamento(id) {
      if (st.paso === 'hecho') { st.paso = 'fechas'; st.ini = st.fin = null; st.asignado = null; st.loc = ''; }
      if (!elegirApto(id)) return false;
      pintar();
      return true;
    },
    personas(n) { n = Math.round(+n); if (!(n >= 1 && n <= MAXP())) return false; st.pers = n; revisarFechas(); pintar(); return true; },
    mes(v) { if (!aMes(v)) return false; pintar(); return true; },
    fechas(entrada, salida) {
      if (!entrada || !salida || salida <= entrada || entre(entrada, salida) < T.minimo_noches) return false;
      if (entrada < hoy || salida > mas(limite, 1) || !aptoPara(entrada, salida)) return false;
      st.ini = entrada; st.fin = salida; st.paso = 'fechas'; st.msg = '';
      aMes(entrada.slice(0, 7));
      pintar();
      return true;
    },
    pedir() { const ok = pedir(); pintar(); return ok; },
    borrar() { st.ini = st.fin = null; st.paso = 'fechas'; pintar(); },
    get estado() { const c = cuenta(); return { apartamento: st.apt, personas: st.pers, entrada: st.ini, salida: st.fin, paso: st.paso, localizador: st.loc, total: c.n ? c.total : null, asignado: c.apto ? c.apto.id : null }; },
  };

  pintar();

  // una sola fuente: los datos del JSON (si se puede leer) sustituyen a la copia de respaldo
  fetch('../data/apartamentos.json').then((r) => r.json()).then((d) => {
    if (d && Array.isArray(d.apartamentos) && d.apartamentos.length) APTOS = d.apartamentos;
    if (d && d.tarifas) T = Object.assign({}, T, d.tarifas);
    if (!raiz.contains(document.activeElement)) pintar();
  }).catch(() => {});

  // para las pruebas
  window.__motor = { st, ocupDe, esAlta, precioNoche, cuenta, pascua, aptoPara, get T() { return T; }, get APTOS() { return APTOS; }, hoy, limite, quieto };
})();
