# Propuesta C · «El ultramarinos»

Casa María Juanín contada **como el comercio que fue** (ultramarinos de finales del XIX, luego el comedor de La Panera), con maquetación de hoy: limpia, clara y con aire. Sin disfraz: nada de pergaminos, sepia ni letras del oeste. Una página, solo castellano, `noindex, nofollow`. Usa las fotos, los datos, la marca y los legales de la raíz (`../`).

## El sistema
- **El rótulo pintado** es la portada: «Ultramarinos» entre filetes, «Casa María Juanín» en letra de rótulo y el adorno de dos filetes con rombo. Se pinta una vez al cargar (barrido de pincel de izquierda a derecha). La fachada va a su tamaño, al lado.
- **El cartel colgado** «Abierto todo el año» sobre la foto: se balancea con el dedo o el ratón y vuelve a reposo (gesto táctil propio; `touch-action: pan-y`, no roba el scroll).
- **La libreta**: la historia en tres asientos con el margen rojo de un libro de cuentas. Debajo, **la ficha en cifras** (3 · 14 · 2 · AT0510) entre reglas dobles, **lo común con 8 iconos dibujados** con el mismo trazo y **el cartel de condiciones**.
- **El género de la casa**: cada apartamento es una etiqueta de estraza con su ojal (planta, nombre, personas, por qué se llama así, lo suyo). Pestañas con forma de etiqueta. Al lado, **el escaparate**: la foto grande y el índice por estancias; la grande abre el visor **por nombre de fichero**.
- **El albarán de mostrador** es el resumen de la reserva: sus líneas se imprimen al tener las fechas, el total en letra de rótulo y el sello «Demostración».
- **La lista de precios con puntos** da los minutos de OSRM en «Cómo llegar».
- **El pie cierra el objeto**: el mismo rótulo, ahora en el tablero oscuro y con el oficio de hoy, «Apartamentos», que se pinta al llegar.
- **Foco del teclado**: filete doble rojo (el del rótulo).

Quita del kit: cortina, marquesina, pila sticky, cursor propio, botones magnéticos y 3D. Añade: el rótulo que se pinta y el albarán que se imprime.

## Letras (autoalojadas en `fuentes/`, SIL OFL, ninguna en la cartera)
- **Rozha One** (rótulo y titulares): fat face de alto contraste, la de los rótulos y etiquetas de comercio del XIX. Grande se lee; no es caricatura. No tiene `ª`: los «1.ª planta» van en Besley.
- **Besley** (texto): una Clarendon, la letra comercial del XIX (latas, etiquetas, albaranes), muy legible a tamaño de texto. Variable 400-900 y cursiva.
- `grep -rlI "family=Rozha+One"` y `"family=Besley"` en `*-web`: 0 webs. Sin Google Fonts: no hay terceros al cargar.

## Paleta
`--papel #F2EBDD` (fondo), `--papel-2 #E9DFCC` (secciones alternas), `--estraza #D8C4A0` (etiquetas, cartel colgado; sin textura), `--ticket #F8F4EA` (albarán y días del calendario), `--tinta #211D19`, `--tinta-2 #574D44` (texto apagado), `--rojo #9B2619` (el rojo del rótulo: 6,6:1 sobre papel, también como texto) y `--rojo-claro #E0705B` solo sobre el tablero oscuro del pie. Un solo acento, un solo tema claro.

## Mando de maqueta (solo con `?revision`)
Abajo a la izquierda (el selector de propuestas va a la derecha): **Ultramarinos** (la cargada) y **Sobria** (sin filetes, sin cartel colgado, etiquetas y albarán lisos, y añade la tabla **«Los tres, de un vistazo»**). Se aparta mientras está el aviso de cookies.
Para borrarlo: en `index.html`, el bloque `// MANDO DE MAQUETA` del script del `<head>` y el `<div id="mando">` (hasta `fin del MANDO DE MAQUETA`); en `js/c.js`, el bloque 11; en `css/c.css`, de `MANDO DE MAQUETA` a `fin del MANDO`; y la sección `#vistazo` si se queda la cargada.

## Reserva (DEMOSTRACIÓN)
`js/reserva.js`, la lógica de la A con el albarán. Supuestos de `../README.md`, visibles junto al motor: 85 € baja, 115 € alta (26 nov a fin de Semana Santa), Nochevieja 150 €, supletoria 12 € desde la 5.ª persona, mínimo 2 noches, El Salao el de 4. Ocupación con semilla fija. No pide datos ni envía nada; el pedido da un localizador `JUANIN-AAMMDD-X`.

## Comprobado
`node ../scripts/turno.mjs node verificar.mjs` (puerto 8972, sirve la raíz; sin capturas; movimiento reducido salvo una pasada). Mira textos de DATOS, ids, recursos, letras, fotos sin ampliar, contraste medido en todos los textos, foco, cookies en cuatro pasos, motor (temporadas, tarifas, supletoria, aforo, mínimo, clics, localizador, semilla), visor por nombre en las 13 fotos, móvil a 360/375/390/768, menú, recarga a media página, barra del móvil, mando y mapa, el cartel colgado y el movimiento. Resultado (2026-12-01): **106/106**. LCP en móvil (390×844, CPU ×4, servidor local): 904 ms, la fachada (`.portada__img`). Sin canvas ni bucles: el único bucle es el balanceo del cartel, que se para solo en reposo.
`node ../plantillas-negocios-web/scripts/repeticion.mjs casa-maria-juanin-collanzo-web/c`: repite 0 de las dominantes (marca «serif editorial» y «crema + acento» en la C, que no dominan: 1/10 y 0/10).

## Qué mirar en Chrome
1. **Portada**: que el rótulo se lea como rótulo de tienda y no como disfraz; el barrido de pincel al cargar; balancear el cartel «Abierto todo el año» (con el dedo en el móvil).
2. **La casa**: la libreta de tres asientos y las cifras entre reglas dobles; los 8 iconos.
3. **Apartamentos**: las pestañas-etiqueta, la etiqueta que entra colgada al cambiar, y las fotos de 2011 a su tamaño.
4. **Fechas y precios**: elegir fechas y ver imprimirse el albarán; «Pedir estas fechas» y el sello.
5. **Pie**: el rótulo «Apartamentos» que se pinta en el tablero oscuro.
6. `?revision`: comparar Ultramarinos y Sobria.

## Pendiente (además de `../PENDIENTES.md`)
- Los legales de la raíz hablan de las letras de la A (Michroma, Radio Canada, B612 desde Google Fonts) y de Open-Meteo/jsDelivr; si se elige la C, actualizar `scripts/legales.mjs`: la C no pide nada a terceros salvo el mapa a petición.
- `og:image` es la de la A (`../img/og.jpg`).
- El cartel colgado y la ficha dicen «Abierto todo el año» (Turismo Asturias): confirmarlo con la casa.
