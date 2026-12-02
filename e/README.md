# Propuesta E · «La casa en maqueta» (Web)

Quinta propuesta para **Apartamentos Casa María Juanín** (Ctra. General 48, Collanzo, Aller), del estilo de
Apartantiguo (`../../apartantiguo-oviedo-web/`): el Alto Aller como maqueta de escayola en 3D detrás (agente Mundo,
`MUNDO.md`), la cámara sobre un raíl que mueve el scroll y el contenido encima en **cartelas**. Se publica en
`…/casa-maria-juanin-collanzo-web/e/` y usa de la raíz las fotos, los datos, la marca y los legales (rutas `../`).
`noindex, nofollow`. Solo castellano. Encargo: [`ENCARGO.md`](ENCARGO.md).

## Concepto y lectura de diseño
Lectura (skill `design-taste-frontend`): web de alojamiento de montaña para familias y esquiadores que eligen casa en
el Alto Aller, con el lenguaje de una **maqueta de arquitecto** (escayola, canto vivo, rótulos de plano, cotas), clara,
con el color solo donde está la casa. Diales: variedad 7, movimiento 6 (lo pone la maqueta; la página solo posa
cartelas), densidad 4. Tema claro único: la noche la pone la maqueta (luna y ventanas), no la página.

Lo que la hace distinta de Apartantiguo (además del valle y la casa en sección, que son de Mundo):
- **La historia en capas:** las tres épocas de la casa (ultramarinos del XIX, comedor de La Panera, 2006) apiladas como
  el cartón pluma de una maqueta, la más antigua abajo, la más ancha y en la crema de la fachada.
- **Las cifras como cotas de plano:** 3 apartamentos, 14 plazas, 2 llaves, AT0510, cada una con su línea de cota.
- **La foto de referencia clavada al tablero:** en la portada, la fachada de verdad (1024 px, nítida, pintada a 340
  como mucho) sujeta con dos tiras de cinta, como la foto que acompaña a una maqueta. Así **la casa se ve en la primera
  pantalla** (nota de memoria de 2026-12-01: a la dueña de Sierra «le faltó la foto»).
- **El filete de ladrillo:** bajo el canto de cada cartela, una línea de `#945F54`, la banda de la fachada, como el
  zócalo pintado de la base de una maqueta.
- **El borde de la hoja** de «Lo de todos»: tres capas escalonadas de cartón pluma (las curvas de nivel del valle).
- **El foco del teclado:** la **línea de corte** de un plano (trazo y punto) con sus dos flechas de sección.
- **El esquema de plantas** en cada panel: tres barras, la de su apartamento en ladrillo.

### Letra
**SUSE** (titulares y texto) y **SUSE Mono** (cifras, minutos, precios, rótulos de plano), una sola familia de René
Bieder (SIL OFL 1.1), de corte técnico y geométrico. Autoalojadas en `fuentes/` (latin y latin-ext, variables 100-800).
**0 webs** de la cartera la usan (recuento con un script sobre `*-web/**/*.{html,css}`, sin `node_modules`). No es
ninguna de las otras propuestas ni de Apartantiguo; tampoco Hubot Sans, Archivo, Sofia Sans ni las demás que ya salían.

### Color (`css/base.css`)
| Variable | Valor | Uso |
|---|---|---|
| `--fondo` | `#ECEAE4` | escayola (gris cálido, sin crema) |
| `--superficie` | `#F8F7F3` | cartelas y campos |
| `--texto` | `#1C2333` | tinta azul casi negra (el azul de la galería llevado a negro) |
| `--texto-suave` | `#4B5162` | secundario (≥ 7:1 sobre la cartela) |
| `--galeria` / `--acento` | `#204781` | el azul de la galería: botones, enlaces, iconos (8,8:1) |
| `--ladrillo` | `#945F54` | filetes, canto, esquema de plantas |
| `--ladrillo-texto` | `#7C4A40` | cifras grandes y «supuesto» (≥ 6:1) |
| `--crema` | `#E9D9B6` | la casa: capa del XIX, noches elegidas, el respaldo del mundo; nunca fondo de página |

Contraste medido en el navegador (`verificar.mjs`, bloque 11): 29 textos, el menor 6:1 (5,58 con «Ladrillo»).

## Las paradas (s)
| s | Sección | Contenido (Web) |
|---|---|---|
| 0 | `#inicio` | Nombre, «Tres apartamentos en el antiguo ultramarinos de la familia», «a veinte minutos», Ver fechas, Llamar. Texto abajo a la izquierda; la foto de referencia arriba a la derecha |
| 0→1 | descenso | Dos rótulos de plano con su línea de llamada |
| 1 | `#casa` | La historia en capas, las cotas (3 · 14 · 2 llaves · AT0510), el trato familiar |
| 2 | `#apartamentos` | Rótulo «Tres plantas, tres apartamentos» (aquí la casa se abre) y «toca una planta» |
| 2.1 · 2.2 · 2.3 | `#panera`, `#capitan`, `#salao` | Un panel por apartamento (izquierda, derecha, izquierda), cada uno con su composición: por qué se llama así, lo suyo, personas, dormitorios, baño, foto, galería por estancias, Ver fechas. Dos marcadores iguales: s se queda quieto mientras se lee |
| 2.3→3 | `#opiniones` | Las tres frases de Google tal cual, sin autor; 4,9 (56) y 9,6 (66) «a 24 de noviembre de 2026»; el pan casero |
| 3 | `#todos` (hoja) | Servicios con iconos en cuatro grupos (el de cada apartamento, grande; nieve y niños; ropa y limpieza; para estar, con el porche) y las condiciones aparte. Dos marcadores 3 |
| 4 | `#alrededor` | Los 9 sitios de Mundo (`data/mundo-sitios.json`) con sus minutos; tocar uno emite `juanin:sitio`. Sin JS, lista legible |
| 5 | `#reservar` | El simulador (demostración) con los supuestos |
| 6 | `#llegar` | Dirección, teléfonos, A-66 y AS-112, tren y autobús, minutos de OSRM, mapa a petición; el rótulo final «Hasta pronto» |

**Las plantas se dicen «abajo», «en medio» y «arriba».** Su web de 2011 numera La Panera 1.ª, El Capitán 2.ª y El
Salao 3.ª, pero el Catastro (`data/mundo-casa.json`, de Mundo) da **tres plantas: baja, 1.ª y 2.ª** (79, 85 y 85 m²).
El orden no cambia; el número sí. Va a PENDIENTES (que lo confirme la casa).

## Contrato con Mundo (el completo en ENCARGO)
- Hueco `<div data-modulo="mundo" class="mundo">` tras `<main>`; respaldo de la Web: un bloque crema con el nombre.
  `window.Juanin.mundo.montar(el, { movimiento, densidad, webgl, ligera })`.
- Eventos (en `document` con `bubbles`): `juanin:recorrido { s }`, `juanin:resize` (no la barra del móvil),
  `juanin:densidad { densidad: 'maqueta' | 'sobria' }`, `juanin:sitio { id }`/`{ id: null }`. La Web escucha
  `juanin:apartamento { id }` y lleva a `#panera`, `#capitan` o `#salao`.
- «Ver en 3D» / «Ver plano»: abajo a la izquierda (con el mando, encima de él); vuelve a montar el mundo con `webgl` sí
  o no y dice lo que pone Mundo en `data-vista`. Se esconde sobre la hoja.
- `js/ahora.js` (antes que los demás): `Juanin.ahora()`, `?fecha=AAAA-MM-DD&hora=HH:MM`; el simulador también lo usa.

### Para Mundo
1. **s = 2** es el rótulo «Tres plantas, tres apartamentos»: buen sitio para que la casa **se abra** antes de iluminar
   la primera planta en 2.1.
2. Paneles: **2.1 a la izquierda, 2.2 a la derecha, 2.3 a la izquierda** (48-50 rem de ancho en escritorio): la casa,
   en el tercio libre del otro lado. En móvil las cartelas van a todo el ancho y pasan por encima.
3. La Panera es la planta **de abajo** de las tres que da el Catastro (baja), El Salao la de arriba. La Web no escribe
   «1.ª/2.ª/3.ª».
4. «Alrededor» pinta los sitios en el orden de `data/mundo-sitios.json` y con su `id`; `pesca` dice «delante de casa»,
   `berrea` «en otoño», `picu-torres` «a pie» y los que llevan `a_pie` «andando». Si cambias ids o minutos, basta
   `node construir.mjs`.

## Simulador (DEMOSTRACIÓN)
`js/reserva.js`, copiado de `../b/js/reserva.js` (que adapta el de la A): las mismas reglas y las mismas noches ocupadas
de ejemplo, sin pedir datos personales; el día de hoy sale de `Juanin.ahora()`. «Ver fechas» de cada panel abre el
simulador con ese apartamento. Supuestos a la vista: 85 € baja, 115 € alta (del 26 de noviembre a fin de Semana Santa),
Nochevieja 150 €, supletoria 12 € desde la 5.ª persona, mínimo 2 noches, El Salao es el de 4 plazas.

## Mando de maqueta (solo con `?revision`, abajo a la izquierda; NUNCA viaja al cliente)
- **Versión:** «Maqueta» (todo) y **Sobria**: la maqueta ya abierta y quieta, sin las tres subparadas (los paneles
  seguidos), sin el segundo rótulo del descenso y **con «Los tres, de un vistazo»** (tabla) en la hoja. Emite
  `juanin:densidad`.
- **Color:** Galería `#204781` (la real), Ladrillo `#8A564B` y Monte `#2F5D3F`: solo cambia el acento de la interfaz;
  la casa no cambia de color.
- No guarda nada en el navegador: la elección va en la dirección (`&densidad=sobria`, `&color=ladrillo`).

- **Portada (bocetos, 2026-12-02):** «Actual», **Sala**, **Cámara** y **Luna**; con un boceto elegido aparece
  **Encuadre** (Fachada o Puerto). **Hora** (Real, Día 13:00, Noche 22:30) recarga la página con `&hora=`. Emite
  `juanin:portada { portada, encuadre }`. También sin el mando: `?portada=sala|camara|luna` y `&encuadre=puerto`.

### Bocetos de portada (para elegir uno; luego se borran los otros)
Tres portadas en la misma página (la luz y la cámara, en `MUNDO.md`, «Ronda 3»). En la Web, con cualquiera de las tres,
**el titular va limpio**: sin el velo blanquecino (`.portada::before`), sin la foto con cinta (`.referencia`) y en una
cartela como las demás, abajo a la izquierda (en el móvil, abajo y a todo el ancho, por encima de «Ver plano»); la casa
de la maqueta queda a su derecha (en el móvil, encima). Va marcado con «BOCETOS DE PORTADA» en `index.src.html`
(el `<head>` pone `con-boceto`, `boceto-<nombre>` y `encuadre-puerto` en `<html>`; los tres grupos del mando),
`css/estilos.css` y `js/main.js` (dentro del mando). **Al elegir:** las reglas `.con-boceto …` pasan a ser las de serie
(sin el prefijo), se borran el velo y la figura `.referencia` (y su comprobación en `verificar.mjs`, bloque 8) y los
grupos Portada y Encuadre del mando. Pendiente: el primer rótulo del descenso ya no describe la bajada.

### Receta de borrado
1. `index.src.html`, `<head>`: de `// MANDO DE MAQUETA` a `// fin del MANDO DE MAQUETA`.
2. `index.src.html`, final del `<body>`: de `<!-- MANDO DE MAQUETA (no viaja` a `<!-- fin del MANDO DE MAQUETA -->`.
3. `index.src.html`, en la hoja: de `<!-- MANDO DE MAQUETA: la tabla` a `<!-- fin del MANDO DE MAQUETA -->` (con la
   marca `<!--vistazo-->`), y en `construir.mjs` la tabla `vistazo` y su `poner('<!--vistazo-->', …)`.
4. `js/main.js`: de `/* ============ 15. MANDO DE MAQUETA` a `/* fin del MANDO DE MAQUETA */`.
5. `css/estilos.css`: de `/* ============ MANDO DE MAQUETA` a `/* fin del MANDO DE MAQUETA */`.
6. Quitar `<script src="../propuestas.js" defer></script>` (selector de propuestas). Y `node construir.mjs`.

`verificar.mjs` (bloque 1) aplica la receta sobre copias en memoria y comprueba que no queda rastro.

## Cómo se trabaja (desde `e/`)
```
node scripts/iconos.mjs                          # el sprite img/iconos.svg (Phosphor light, MIT), solo si cambian
node construir.mjs                               # index.src.html → index.html (paneles, sitios, minutos, fotos, ?v=)
node ../scripts/turno.mjs node verificar.mjs     # la prueba (puerto 8974), con el turno compartido
node ../../plantillas-negocios-web/scripts/repeticion.mjs ../casa-maria-juanin-collanzo-web/e   (desde plantillas-negocios-web/)
```
Se edita SIEMPRE `index.src.html`. Una sola fuente: `../data/apartamentos.json` (paneles, tabla y simulador),
`data/mundo-sitios.json` (Alrededor) y `../ref/raw/rutas.json` (Llegar y «a veinte minutos»: OSRM da 21 y 20 min).

## PLIEGO (§3 bis y §5 bis)
- `repeticion.mjs ../casa-maria-juanin-collanzo-web/e`: **no domina ninguna pieza; E no usa ninguna** (sin marquesina,
  letra a letra, cursor propio, cortina ni serif; crema de fondo no: escayola). Repite 0 de las dominantes.
- Quitados del kit: pila sticky, marquesina, botones magnéticos, cursor propio y cortina. Pieza propia: la casa
  seccionada por plantas que se iluminan (Mundo) y, en la Web, la historia en capas y las cotas.
- Gesto táctil: el de la maqueta (Mundo). El objeto se completa al final: la maqueta terminada y quieta en `#llegar`.
- Menú §5 bis: dato real en vivo, el sol y la luna de ahora y las ventanas encendidas solo de noche de verdad (Mundo).

## Medido (2026-12-01)
- `node ../scripts/turno.mjs node verificar.mjs`: **95 bien, 0 mal** el 2026-12-02 con los bocetos de portada; el día 1, **85 bien, 0 mal** (con el `js/mundo.js` y el `css/mundo.css` de
  Mundo de esa hora, sin WebGL).
- `repeticion.mjs`: no domina ninguna pieza; **E repite 0** de las dominantes.
- **LCP en móvil de gama media** (412 × 915, CPU × 4, 4G lenta, con el plan B de Mundo): **2,03 s**, una imagen;
  ~910 KB al cargar (la mayor parte, los pósteres y láminas del plan B de Mundo). Sin GSAP ni Lenis: scroll nativo, la
  Web solo posa cartelas (transición CSS + IntersectionObserver). El presupuesto del 3D lo mide Mundo (`MUNDO.md`).

`verificar.mjs` tiene 15 bloques (archivos y textos de DATOS, contrato con mundo de
prueba, el mundo de Mundo sin WebGL, cookies en cuatro pasos, mapa, visor por nombre y fotos sin ampliar, simulador,
móvil a 360/375/390/768/1280, barra del móvil y recarga, mando, contraste en las tres paletas, foco, sin JS, con
movimiento, y LCP en móvil de gama media).

## Qué mirar en Chrome (nadie lo ha visto pintado)
1. **Portada:** la foto de referencia con su cinta junto a la maqueta (¿tapa el puerto?), el nombre en SUSE a tamaño
   grande, y que el texto no tape el valle.
2. **La casa:** las tres capas (¿se leen como cartón pluma?) y las cotas sobre las cifras.
3. **Por plantas:** que cada panel deje ver la casa abierta al otro lado; el esquema de plantas en ladrillo.
4. **Lo de todos:** el borde escalonado de la hoja y la ficha en cuatro grupos.
5. **Alrededor:** tocar sitios y ver cómo los marca la maqueta.
6. **Móvil (390 px):** la foto de referencia arriba a la derecha, las cartelas a todo el ancho, el menú.
7. `?revision`: Sobria (con la tabla) y los colores Ladrillo y Monte.
