# Casa María Juanín · E «La casa en maqueta» · notas del agente Mundo 3D

El Alto Aller como maqueta de escayola: el valle **de Moreda al puerto de San Isidro** (33,3 × 16,7 km, MDT25 del IGN a
60 m) con las **curvas de nivel talladas** (cada 50 m, maestras cada 250) y el río y las carreteras en **incisión**;
**Collanzo a 5 m** (MDT05, curvas cada 10 m) encajado en él con sus **746 edificios del Catastro** en blanco, y **solo la
casa en su color**: crema, bandas y marcos de ladrillo, la planta de arriba en su marrón, la galería azul como volumen y
el tejado a cuatro aguas. La base se corta como un bloque (se ve el canto). Al cargar, el tablero aparece **plano y
visto desde arriba** (es el póster) y el valle **se levanta** mientras la cámara se inclina hasta la portada (2,6 s).

## Avance

- [x] 2026-12-01 · El portal comprobado con el Catastro y la ortofoto → `data/mundo-casa.json` (**plantas: ver abajo**).
- [x] 2026-12-01 · Sitios con minutos en coche (OSRM y `../ref/raw/rutas.json`) → `data/mundo-sitios.json`.
- [x] 2026-12-01 · Escena → `data/mundo-escena.json`, `img/mundo/relieve.bin`, `detalle.bin`, `suelo-*`, `plano-*`, `poster-*`.
- [x] 2026-12-01 · `js/mundo.js` (datos, cielo, raíl, rótulos, gesto, plan B) y `js/mundo/escena.js` (Three.js r160).
- [x] 2026-12-01 · Prueba sin pintar WebGL: `node ../scripts/turno.mjs node scripts/mundo-prueba.mjs` → **110 bien, 0 mal** (2026-12-02, con los bocetos de portada).
- [ ] Que Álvaro lo vea pintado en su Chrome (nadie ha visto el 3D ni medido sus fps).

## La casa (`data/mundo-casa.json`, `scripts/mundo-casa.py`)

| | |
|---|---|
| Portal (Catastro, punto de la dirección «CR GENERAL 48», vía 409) | **43,123191 −5,563040**, en el lindero de la carretera |
| Coordenada de DATOS (43,1231988 −5,5630593) | **a 1,8 m del portal**, dentro de su parcela (0,2 m; la de al lado, 46 D, a 0,22 m). Esta vez la ficha **no** está desviada |
| Referencia catastral | **1678804TN9717N** · uso «Ocio y Hostelería» · 249 m² construidos · año 2005 (la rehabilitación de 2006) |
| Parcela y huella | 79 m², toda edificada: un trapecio de ~13,2 m de fachada y ~6–8 m de fondo |
| Fachada | al **nornordeste** (32°), a la carretera; medianera con el 46 D al oestenoroeste |
| Plantas (Catastro) | **tres sobre rasante**: 00 (79 m²), 01 (85 m²), 02 (85 m²) |
| Cota (MDT05) | 528 m |

**Las plantas NO cuadran con «La Panera 1.ª, El Capitán 2.ª, El Salao 3.ª».** El Catastro da tres niveles (baja,
primera y segunda) y la foto de la fachada también (la puerta abajo, una fila de ventanas con dintel de ladrillo y la
de arriba bajo el alero, en marrón). Con tres apartamentos, uno por nivel: la web de 2011 contaba las plantas desde la
calle. **La Panera es la planta baja** (tiene sentido: allí estaban el ultramarinos y el comedor del restaurante), El
Capitán la primera y El Salao la segunda, la de arriba (la de las vistas). La maqueta los pone así. **Para los textos
(Web):** «abajo / en medio / arriba» o «planta baja / primera / segunda»; no «1.ª, 2.ª, 3.ª», que suma una planta que
no existe. A confirmar con la dueña (va también en `mundo-casa.json`, `nota_plantas`).

Método: `Consulta_RCCOOR_Distancia` en la coordenada de DATOS → la parcela del 48; `Consulta_DNPRC` (plantas y m²);
dirección INSPIRE `wfsAD` (el punto del 48); parcela `wfsCP`; edificio `wfsBU`; ortofoto PNOA z20 con todo dibujado
encima (`../ref/raw/mundo-e/mundo-casa-orto.jpg`: la casa en su sitio, el tejado pardo a cuatro aguas, la carretera
delante y el 46 D pegado).

**Alturas a ojo de la foto** (el Catastro no las da): planta baja 3,1 m, primera 2,9, segunda 2,8 (alero a 8,8 m),
alero de 0,55 m, cumbrera +1,7 m. La fachada (ventanas, puerta, bandas, galería) está medida en la foto
(`fachada()` en `js/mundo.js`, en fracciones del ancho); las otras caras van lisas con sus bandas, sin huecos: no se ven
en ninguna foto.

## Los sitios (`data/mundo-sitios.json`, `scripts/mundo-sitios.py`)

| id | Sitio | En coche desde el portal | Fuente |
|---|---|---|---|
| `fuentes-de-invierno` | Fuentes de Invierno | **21 min · 19,7 km** | `../ref/raw/rutas.json` (OSRM; hoy da lo mismo) |
| `san-isidro` | San Isidro | **20 min · 20,7 km** | ídem |
| `puerto` | Puerto de San Isidro (1.521 m) | 19 min · 19,7 km | ídem |
| `cuerigo` | Cuérigo (OSM «Cuergo»), enfrente, al otro lado del río | 2 min · 0,9 km (`a_pie`: a un paseo) | OSRM |
| `tejo` | El tejo de Santibanes de la Fuente | 1 min · 0,5 km (`a_pie`) | OSRM |
| `moreda` | Moreda (AS-112, hacia la A-66) | **17 min · 17,7 km** | OSRM |
| `picu-torres` | Picu Torres (cumbre; el rótulo no da cota: el MDT25 suavizado da 2.092 y OSM 2.098) | — se sube andando | OSM |
| `pesca` | El coto del Aller: el río («Ríu Ayer» en OSM) de Collanzo a Levinco | — (`tramo`, el río dibujado) | OSM |
| `berrea` | La berrea | — sin punto: DATOS no dice dónde | DATOS |

Cada sitio con su `ruta` (OSRM simplificada) para dibujarla. «Alrededor» encuadra todo el valle con el norte arriba; al
elegir un sitio la cámara encuadra la casa y el sitio, se marca con un anillo azul, su ruta y su rótulo («17 min en
coche · 17,7 km»). La berrea no tiene punto: la maqueta enseña el valle entero.

## Qué hace la maqueta

| s | Cámara | Lo demás |
|---|---|---|
| 0 | Arranca cenital sobre el tablero plano (= póster); el valle se levanta y la cámara se inclina: alta (21 km) desde el oestenoroeste, valle arriba, el cordal del puerto al fondo | «Collanzo», «Puerto de San Isidro» |
| 0→1 | Baja por el valle hasta Collanzo (lo mirado va al ritmo de la distancia: la casa no se sale); los edificios se levantan y la casa toma su color | — |
| 1 | La casa en su calle, desde la carretera (92 m, 17°) | «Casa María Juanín» |
| 2 | La casa se abre | — |
| 2.1–2.3 | **La casa en sección**: las plantas se separan 2,6 m, cada pared se corta a 1,25 m de su suelo (canto del corte en ladrillo oscuro, el «poché»), el tejado sube; se ilumina el suelo y el interior de la planta de cada apartamento. 2.1 La Panera (abajo), 2.2 El Capitán (en medio), 2.3 El Salao (arriba): la cámara se va detrás de la casa, 22 m por encima de El Salao, **mirando por encima de ella hacia Cuérigo** | Rótulo con el nombre de la planta; «Cuérigo · lo que se ve desde El Salao». **Tocar una planta → `juanin:apartamento`** |
| 3 | La casa se cierra; la hoja tapa el mundo, que no pinta | — |
| 4 | Sube a todo el valle, norte arriba (45 km) | Al elegir un sitio: encuadre casa + sitio, anillo, ruta y rótulo con minutos |
| 5 | La casa desde arriba (74 m, 63°); **de noche de verdad**: ventanas y galería encendidas y un halo | «Casa María Juanín» |
| 6–7 | Quieta: Collanzo y la carretera hacia Moreda (1,5 km, 48°) | — |

- **Dentro no hay nada inventado**: suelo, forjado y la cara de dentro de las paredes, lisos. Ni tabiques ni muebles.
- **Sol y luna de ahora** (`Juanin.ahora()`): sombras ajustadas a lo que se ve. Además, **si el monte tapa el sol en la
  casa** (se marcha por el relieve hacia el sol), de cerca se apaga la luz directa y la nota lo dice («el sol, tapado
  por el monte»): el 1 de diciembre, hasta las ~11:00 (el sol sale por detrás del monte del sudeste); a partir de ahí le
  da el sol hasta la tarde (a las 16:30 aún, con 11°). Es un cálculo sobre el MDT25: a confirmar con la dueña.
- **Gesto**: con el ratón o el dedo la maqueta se inclina un poco (muelle). `touch-action: pan-y`.
- **Rótulos** en HTML proyectado (`aria-hidden`; lo mismo está en el texto de la Web).

### Plan B (mismo hueco) y póster

| Caso | Qué se ve |
|---|---|
| WebGL2 con tarjeta (y en móvil, `deviceMemory` ≥ 4 si existe) | póster → 3D (móvil: ligero, relieve cada 120 m, DPR ≤ 1,5) |
| Movimiento reducido, «Ver plano» (`webgl: false`), sin WebGL2, por software, ahorro de datos, `?sin-webgl` / `?sin-3d`, navegador automatizado | póster → plan B |
| Falla el 3D o se pierde el contexto | vuelve solo al plan B |

El **plan B** es el mismo valle **desde arriba, inclinado como la cámara** (girado para que arriba quede lo que se mira
y aplastado en profundidad por sen(el): una axonometría del plano): el plano con sus curvas (`plano-*.webp`) y, encima,
el **relieve sombreado con el sol (o la luna) de ahora** en un `<canvas>` (multiply), Collanzo con sus edificios y sus
sombras en SVG, la casa en crema, velo de noche y luz en la casa. En 2.x sale **la casa en sección como alzado**: la
fachada de la foto partida en sus tres plantas que se separan, la del apartamento iluminada; se puede tocar cada planta
(`juanin:apartamento`). Con movimiento reducido el plano se queda quieto en la portada y la sección sigue saliendo. El
**póster** (`scripts/mundo-poster.py`) es el tablero plano desde arriba, en el mismo encuadre y giro que el primer
fotograma del 3D.

## Rendimiento (medido en Node; el pintado no lo ha visto nadie)

- **Triángulos**: tablero 307.188 (sin las celdas que tapa el detalle) + detalle 200.448 + Collanzo 13.302 + canto
  3.332 + la casa ~150 ≈ **524.000 en escritorio**; **~145.000 en el móvil** (tablero 77.006 y detalle cada 10 m).
  Es más que Apartantiguo (~400.000): si va justo, lo primero es el detalle a 10 m (`movil ? 2 : 1` en escena.js).
- **Llamadas de dibujo**: 20 mallas visibles (tablero, detalle, canto, Collanzo, y la casa: 3 × muros, forjado, suelo,
  galería; base de piedra, zócalo, tejado, chimenea) + las del mapa de sombras; poché, anillo, ruta y halo solo cuando
  se ven.
- **Pintado bajo demanda**: solo cuando cambia algo; quieta, cero fotogramas; pestaña oculta u hoja delante, nada.
- **Calidad automática**: media de 30 fotogramas en movimiento > 24 ms → DPR −0,25 → sombra 1024 → sin sombras → DPR 0,75.
- **Sin** transmission, RectAreaLight, bloom ni tone mapping; colores en sRGB (`'#hex'`); halo dibujado; luz de cielo
  ×2,6 (`K_CIELO`, la trampa de Apartantiguo: de noche la maqueta se ve azul clara, no se funde con el fondo).
- **Pesos** (gzip): `mundo-escena.json` 49 KB (19), `mundo-sitios.json` 20 (3), `mundo-casa.json` 4 (1),
  `relieve.bin` 302 (223), `detalle.bin` 196 (82), `mundo.js` 56 (18), `escena.js` 38 (12), Three.js r160 654 (162);
  texturas del 3D 51 KB; plano del plan B 407 KB (solo en el plan B); póster 79–121 KB.
- Three.js y la escena se piden con `import()` después de `load` y en tiempo libre; nada del 3D en el plan B.

## Pruebas

`node ../scripts/turno.mjs node scripts/mundo-prueba.mjs` desde `e/` (servidor propio en el **8975**; un solo
Chromium **sin WebGL**, 1280×800 y 390×844, escala 1; tope de 8 min). `--sin-navegador`: solo Node. Última pasada
(2026-12-02): **110 bien, 0 mal**. (El commit anterior daba 76 y 2 mal: el rótulo de Moreda se miraba a los 160 ms y,
desde que Alrededor encuadra solo lo cercano, sale cuando la cámara llega; la prueba ahora lo espera.)

1. **Node**: sol (21-jun 69,7°; 21-dic 23,5°), noche del 1-dic a las 23:30, decodificar (rejillas, 746 edificios, la
   cota del portal = 0), el borde del detalle casa con el tablero (salto 0,08 m), la casa (3 plantas, 8,8 m); el raíl
   (finito, siempre ≥ 22 m sobre el relieve, sin saltos, **la casa en el encuadre en 1, 2.1, 2.2, 2.3 y 5**, Cuérigo a
   la vista en 2.3 con la cámara 26 m sobre el alero, cada 2.x ilumina solo su planta), la fachada (4 + 5 + 5 ventanas
   y la puerta).
2. **Datos**: contratos de `mundo-casa.json` y `mundo-sitios.json`, minutos de Fuentes y San Isidro = `rutas.json`,
   velocidades coherentes, todos los sitios dentro de la maqueta, `img/mundo` sin ficheros de más.
3. **Geometrías con Three.js en Node**: rejillas, canto, Collanzo, muros por planta (uv), forjado, tejado (faldones
   arriba), poché; y **la escena entera montada con un renderizador de mentira**: `crear()` y `pintar()` de 0 a 7, de
   día y de noche, con un sitio elegido, sin errores.
4. **Navegador sin WebGL**: plan B montado sin pedir Three.js; las láminas a su tamaño (el SVG no se encoge con
   `svg{max-width:100%}`); relieve sombreado; nota del cielo; rótulos en 0, 1, 2.2, 2.3, 4 + Moreda; la sección en 2.2
   con El Capitán iluminado y **tocar la planta de en medio → `juanin:apartamento { id: "capitan" }`**; casa cerrada en
   3.2; ruta a Moreda; de noche (23:30) luz en la casa; móvil 390 sin scroll lateral; movimiento reducido quieto;
   `?mundo=3d` sin WebGL vuelve al plano; `destruir()` repone el respaldo; sin errores ni 404.

**No comprobado**: nada se ha pintado con WebGL. Los sombreadores parcheados (curvas de nivel en `map_fragment`, el
relieve que sube, la obra de Collanzo, el interior de los muros con `gl_FrontFacing`) no se han compilado; ni la luz,
ni las sombras, ni los planos de corte, ni los colores, ni los fps, ni el móvil real. Un error de GLSL se vería en la
consola (`THREE.WebGLProgram: Shader Error`) y la maqueta no saldría (vuelve el plano si falla al crear; si falla al
pintar, se vería en negro o vacío: mirarlo).

## Qué mirar (Álvaro, en su Chrome)

En la carpeta `e/`: `python -m http.server 8975` y abrir `http://localhost:8975/index.html?fps` (la página) o
`http://localhost:8975/scripts/mundo-prueba.html?fps` (solo la maqueta, con un deslizador de `s` y un selector de sitio).
Luz: `?fecha=2026-12-01&hora=13:00` (a mediodía le da el sol), `?fecha=2026-12-01&hora=10:00` (el monte aún tapa el
sol: la nota lo dice), `?fecha=2026-12-01&hora=23:30` (noche: ventanas, galería y halo en s 5), `?fecha=2026-06-21&hora=14:00`.
Versión ligera: `?ligera`. Plano: `?sin-webgl`.

1. Que se pinte y la consola sin `Shader Error`; con `?fps`: fps, calidad, DPR, triángulos, llamadas.
2. La entrada: el póster (plano desde arriba) → el valle que se levanta y la cámara que se inclina, sin salto.
3. Las **curvas de nivel** talladas: que se lean de lejos y no hagan muaré; el río y las carreteras como incisiones.
4. La bajada 0→1 (¿marea?) y **la casa en su color**: la fachada de la foto, la galería azul, el tejado.
5. **La casa en sección (2.1–2.3)**: que las plantas se separen limpias, el corte a 1,25 m con su canto oscuro, el
   suelo que se ilumina, y **El Salao asomado a Cuérigo**. Tocar cada planta.
6. «Alrededor» con todo el valle y un sitio elegido (encuadre, anillo, ruta).
7. De noche (`?hora=23:30`): que la maqueta **se vea** (azul clara) y la casa encendida en s 5.
8. Móvil real: si pasa la prueba sale el 3D ligero; si no, el plano.

## Datos (cómo se rehacen)

Desde `e/`: `python -I -X utf8 scripts/mundo-casa.py` → `mundo-sitios.py` → `mundo-datos.py` → `mundo-poster.py`. Lo
bajado queda en `../ref/raw/mundo-e/` (fuera de `e/`, no se publica). `scripts/mundo-comun.py` es el utillaje
(Catastro, MDT25/MDT05 por WCS, Overpass con espejos, OSRM en coche, PNOA WMTS).

- Tablero: MDT25 (suavizado σ 25 m) muestreado a 60 m: 556 × 279. Detalle: MDT05 a 5 m (349 × 289, 1,74 × 1,44 km),
  alineado con la rejilla de 60 m y fundido con ella en su borde (60 m). Binarios en Int16, cada fila en diferencias.
- Edificios: `wfsBU` BuildingPart en 2 × 2 teselas; fuera la casa (va aparte), las de solo bajo rasante (23) y las
  diminutas (< 6 m², 144). Altura = plantas × 3,0 m + 0,6, sobre la mediana del relieve bajo la huella.
- Texturas: escayola con el río (OSM `waterway=river`) y las carreteras (primaria a terciaria; en Collanzo, todas las
  vías) en incisión, y las pistas de esquí de la A (`../img/nieve/pistas.json`). El plano del plan B lleva además las
  curvas dibujadas (sin manchas en lo llano).

## Trampas (de esta vez)

- **El río se llama «Ríu Ayer»** en OSM (no «Aller»): la consulta por nombre daba 0 y cogía todos los ríos.
- **Levinco** está en OSM como «Ḷḷevinco» (hamlet) con `old_name:es=Levinco`; hay también un apeadero con ese nombre.
- **Overpass**: maps.mail.ru dio 504 en la consulta del tablero y overpass-api.de respondió; con nombres por regex en
  una caja grande, tiempo agotado: mejor cajas pequeñas.
- **El plan B a 27° no cabía**: desde arriba, de Collanzo al puerto (15,7 km) no entra en 11 km de pantalla; el 3D
  inclinado sí. Solución: el plano se aplasta en profundidad por sen(el) (axonometría), como la cámara.
- **El Salao**: con la cámara pegada a la casa no caben la casa y Cuérigo a la vez (30° de campo); a ~100 m detrás y
  22 m por encima, sí (la prueba lo mide).
- **Curvas en lo llano**: la fórmula de distancia a la curva hacía manchas donde el terreno es plano justo en una cota
  redonda; se apagan con la pendiente.
- **Las sombras mientras sube el valle**: el mapa de sombras no sabe que el relieve está aplastado; el relieve no arroja
  sombra hasta que ha subido.
- Heredadas de Apartantiguo y aplicadas: luz de cielo ×2,6 (de noche no se veía), el SVG que se encogía por
  `svg{max-width:100%}` (las láminas llevan `max-width: none` y la prueba lo mide con la regla puesta), el suelo del
  plan B en `<canvas>`/`<img>` bajo el SVG.

## Ronda 2 (2026-12-02): la casa se lee y se parece

Álvaro la vio pintada de noche: la fachada salía casi negra, la galería beis o azul negra, el palo del rótulo le
cruzaba la fachada. Cambios:

- **Luz propia de la casa** (un foco de exposición, sin bloom): todos sus materiales suman una fracción de su propio
  color (`uPropia`: 0,14 de día, +0,62 de noche, +0,3 a la sombra del monte). De noche se lee crema, ladrillo y azul.
- **La fachada, otra vez con la foto** (`../ref/fotos/actual/ta-exterior.jpg`): zócalo y **banda corrida de ladrillo** a la
  altura de los dinteles, la puerta y las cuatro ventanas de la baja **enmarcadas en ladrillo hasta el suelo**, la
  primera con marco y dintel de ladrillo, la segunda en **ocre tostado** (`#A8683F`) con marcos claros, **esquinas de
  ladrillo** junto a la galería y en el canto de la derecha. **En la foto la segunda tiene cinco ventanas, no seis**
  (dos de ellas van juntas): se dejan cinco.
- **La galería**: una torre acristalada con su propia textura: **base de mampostería** (piedras irregulares, 1,75 m) y,
  encima, **marcos azul vivo** (`#2B5CC6`) con dos paños de cristal claro por cara y un travesaño por medio piso; sale
  0,45 m de la fachada y el alero le pasa por encima. De noche se encienden sus cristales.
- **Tejado**: sigue la huella (la cuña), con un **alero ancho de madera oscura** y **canecillos** bajo el alero de la
  fachada; teja rojiza oscura.
- **Planta iluminada más clara** (suelo y paredes de dentro).
- **El rótulo** de la casa sale del tejado (palo de 5 m por encima de la cumbrera): ya no cruza la fachada.
- **Más cerca**: s 1 a 48 m (antes 92), 2.1–2.2 a 61–62 m con la casa abierta entera (antes 50, se salía al abrirse),
  s 5 a 46 m (antes 74). La prueba mide que la casa entera cabe a la derecha de la cartela y ocupa ≥ 32 % de la pantalla.

### La huella: ¿es de verdad una cuña?

Sí, y con el fondo al revés de lo que parecía: **la parte honda (~8,5 m) es el extremo oestenoroeste**, la medianera con
el 46 D; **el extremo estesureste, el de la galería, solo tiene ~1,8 m** de fondo (lados del Catastro: 6,01 + 1,97 +
0,51 m al oestenoroeste; 1,79 m al este). La galería está en ese extremo estrecho: en la foto queda a la izquierda,
junto al paso de cebra, que en la ortofoto está al estesureste de la casa. En la ortofoto PNOA z20
(`../ref/raw/mundo-e/mundo-casa-orto.jpg`, y un recorte a 3 cm/px) el tejado pardo de la casa también es una cuña:
~8 m de fondo junto al 46 D y ~2,5–3 m en el extremo de la galería (la foto es borrosa y los tejados se inclinan: ±1 m).
La parte oeste del polígono del Catastro pisa un poco el tejado rosado del vecino. **Se mantiene la huella del Catastro.**

## Ronda 3 (2026-12-02): tres bocetos de portada para elegir

Álvaro vio la portada de noche: todo azul marino plano, el relieve no se lee, la casa no aparece (solo el rótulo
«Collanzo») y el velo blanco del titular ensucia. Hay tres bocetos **en la misma página**, con `?portada=sala|camara|luna`
(y `?encuadre=puerto`) o con el mando (`?revision`: Portada, Encuadre y Hora). **Sin el parámetro, todo queda como
estaba.** El código va marcado con «BOCETOS» en `js/mundo.js` (`vestir()`, `baja()`, `bajaActiva()`) y `js/mundo/escena.js`.

| Boceto | Luz | Qué cambia con la hora |
|---|---|---|
| `sala` | Un **foco de exposición fijo** (del 345°, a 26°; directa 3, cielo 1,3): la escayola siempre blanca cálida, con sombra de lado. La casa, en su color con luz propia fija (0,12). | Solo el **fondo de la sala** (claro `#ECE9E2` de día, oscuro `#111318` de noche), en el que **se funde lo lejano** (niebla lineal del color del fondo, desde 250 m o 2 × la distancia de la cámara), y las ventanas. |
| `camara` | El cielo real, tal cual (como hoy). | Todo, como hoy. Sirve para comparar: solo cambian la cámara y el titular. |
| `luna` | De noche: **luna rasante y fuerte** (directa 1,7 en vez de ≤ 0,45; a 14–28°, por su rumbo real si el monte no la tapa en la casa y, si no hay luna o la tapa, por el del foco), cielo más oscuro (0,55) y **un charco de luz cálida** sobre Collanzo (luz puntual `#FFC98A` de 13.000 cd a 110 m sobre la casa, sin sombras). De día, como hoy. | Entra entre el sol a −4° y a −10°. |

**La cámara baja** (solo en 3D; el plano se sigue viendo desde arriba). Al cargar baja desde el cenit (el póster) en
3,6 s; Collanzo se levanta al final y la casa ya está en su color y rotulada. Dos encuadres, porque **no caben las dos
cosas a la vez**: la fachada mira al nornordeste (32°), a la calle, y el valle del puerto se va al estesureste (~110°);
con 30° de campo, o se ve la fachada o se ve el valle del puerto detrás. Además, desde el oeste la casa queda detrás del
46 D, que es igual de alto.

| Encuadre | Cámara | Qué se ve |
|---|---|---|
| `fachada` (de serie) | En la ladera de enfrente, al nordeste (60°), a 125 m y 14 m sobre el terreno | **La fachada casi de frente** (28°) a 160 px de ancho en 1280, los tejados de Collanzo delante y, detrás, el valle del Aller con **Cuérigo** (rotulado). No se ve la sala: solo lo lejano fundido con ella. |
| `puerto` | Valle abajo (290°), a 520 m y 56 m sobre el terreno | Collanzo delante y **el valle subiendo hacia el puerto de San Isidro** (rotulado), con la sala por encima del cordal (4 % de la pantalla; 5 % en vertical). La casa, de canto y pequeña (24 × 39 px): se reconoce por el color, la luz y el rótulo. |

Elegido con una **vista previa por software**, `scripts/mundo-previa.mjs`: marcha de rayos en Node sobre el relieve y
los edificios con la cámara y la luz de `js/mundo.js`, sin WebGL ni navegador (un segundo por imagen; la casa, en
colores planos). Por ejemplo, desde `e/`:
`node scripts/mundo-previa.mjs salida.png portada=luna encuadre=puerto hora=2026-12-02T21:30:00Z`. Sirve para elegir
encuadre y luz, no para ver el aspecto final. **Nadie ha visto los bocetos pintados con WebGL**: los números de luz
salen de la cuenta (Lambert en r160: luz × albedo / π) y de esa vista previa.

Qué no se toca: `huecoLibre()` y `encuadreLibre()` (Alrededor) y la luz propia de la casa, que sigue igual salvo en
`sala` (allí la casa ya recibe el foco; con la de noche se quemaba). Sin sombreadores nuevos: la niebla y la luz puntual
son las de serie de Three.js, y la luz puntual es invisible (no cuenta en los sombreadores) mientras no hace falta. Al
cambiar de boceto los sombreadores se recompilan una vez (un tirón corto).

**Al elegir:** dejar en `vestir()` solo la rama elegida y quitar el parámetro (que sea la de serie), fijar el encuadre en
`baja()`, borrar los grupos Portada y Encuadre del mando y, en la Web, lo que dice su README. Si gana `puerto` como
encuadre, repasar en móvil (la casa mide 12 px). Pendiente en cualquier caso: el primer rótulo del descenso («Valle
abajo desde el puerto de San Isidro…») ya no describe la bajada con la cámara de fachada.

### Qué mirar (bocetos)

1. La entrada: del póster (cenital) a la cámara baja, ¿marea el giro? (120° en 3,6 s con `fachada`).
2. `sala` de día y de noche (`&hora=13:00`, `&hora=22:30`): que la escayola no se queme en las laderas que miran al foco,
   que las sombras marquen el relieve y que de noche lo lejano se pierda en lo oscuro sin que se pierda el valle.
3. `luna` de noche: que el charco sea un charco (unos 150 m de radio) y no una mancha naranja; la luna en las laderas.
4. La casa en `fachada`: que no la tape nada, y los dos rótulos («Casa María Juanín» y «Cuérigo») sin pisarse.
5. La bajada 0 → 1 desde cada encuadre.

## Fuentes y licencias

- Parcela, edificio, plantas, portal y edificios de Collanzo: © **Dirección General del Catastro** (Sede Electrónica del
  Catastro, servicios INSPIRE y callejero), reutilización con cita de la fuente.
- MDT25, MDT05 y ortofoto PNOA: © **Instituto Geográfico Nacional, CC BY 4.0** (scne.es / ign.es).
- Río, carreteras, pueblos, cumbres, el tejo, Levinco, pistas: © **colaboradores de OpenStreetMap, ODbL 1.0**.
- Minutos en coche: OSRM (router.project-osrm.org) sobre datos de OSM (ODbL); los de Fuentes, San Isidro y el puerto,
  de `../ref/raw/rutas.json` (mismo servidor, 2026-11-24).
- Sol y luna: fórmulas de SunCalc (V. Agafonkin, BSD-2). Three.js 0.160.0 (MIT), copia en `vendor/`.

## Pendiente

- Que Álvaro lo vea pintado (nadie ha visto el 3D) y anotar aquí los fps de su portátil y de un móvil.
- **Las plantas**: confirmar con la dueña que La Panera es la planta baja (Catastro y foto: tres niveles).
- Alturas de planta, alero y tejado a ojo de la foto; el tejado es un cuatro aguas sobre el rectángulo de la huella.
- La galería: su fondo (1,5 m hacia dentro, 0,45 m fuera) es a ojo; en la foto solo se ve de frente.
