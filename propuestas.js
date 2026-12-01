/* SELECTOR DE PROPUESTAS (maqueta, no viaja al cliente).
   Solo aparece con ?revision (y se recuerda en la pestaña con sessionStorage).
   Cada propuesta lo carga con <script src="../propuestas.js" defer></script>; la A (raíz), con "propuestas.js".
   Para quitarlo: borrar este fichero y su <script> en cada página. */
(function () {
  var CLAVE = 'juanin-propuestas';
  var q = location.search;
  try {
    if (/[?&]revision\b/.test(q)) sessionStorage.setItem(CLAVE, '1');
    if (sessionStorage.getItem(CLAVE) !== '1') return;
  } catch (e) { if (!/[?&]revision\b/.test(q)) return; }

  var yo = document.currentScript && document.currentScript.src;
  var base = yo ? new URL('.', yo) : new URL('./', location.href);
  var LISTA = [
    { id: 'A', ruta: '', nombre: 'Sintoniza' },
    { id: 'B', ruta: 'b/', nombre: 'Como en casa' },
    { id: 'C', ruta: 'c/', nombre: 'El ultramarinos' },
    { id: 'D', ruta: 'd/', nombre: 'La fachada' },
    { id: 'E', ruta: 'e/', nombre: 'La casa en maqueta' }
  ];
  var aqui = location.pathname.replace(/index\.html$/, '');
  var actual = 'A';
  LISTA.forEach(function (p) {
    if (p.ruta && aqui.indexOf('/' + p.ruta) === aqui.length - p.ruta.length - 1) actual = p.id;
  });

  function montar() {
    var nav = document.createElement('nav');
    nav.className = 'propuestas-maqueta';
    nav.setAttribute('aria-label', 'Propuestas de diseño');
    nav.innerHTML = '<span class="propuestas-maqueta__eti">Propuesta</span>' + LISTA.map(function (p) {
      var href = new URL(p.ruta, base).href + '?revision';
      var on = p.id === actual;
      return '<a href="' + href + '" title="' + p.nombre + '"' + (on ? ' aria-current="page"' : '') + '>' + p.id + '</a>';
    }).join('');
    var css = document.createElement('style');
    css.textContent =
      '.propuestas-maqueta{position:fixed;right:14px;bottom:14px;z-index:2147483000;display:flex;align-items:center;gap:2px;' +
      'padding:4px;border-radius:999px;background:rgba(20,20,20,.88);color:#fff;font:500 13px/1 system-ui,sans-serif;' +
      'box-shadow:0 8px 24px -8px rgba(0,0,0,.5);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}' +
      '.propuestas-maqueta__eti{padding:0 8px 0 10px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.7}' +
      '.propuestas-maqueta a{display:grid;place-items:center;min-width:36px;min-height:36px;border-radius:999px;color:#fff;text-decoration:none}' +
      '.propuestas-maqueta a:hover{background:rgba(255,255,255,.14)}' +
      '.propuestas-maqueta a[aria-current]{background:#fff;color:#111}' +
      '.propuestas-maqueta a:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
      '@media print{.propuestas-maqueta{display:none}}';
    document.head.appendChild(css);
    document.body.appendChild(nav);
  }
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
})();
