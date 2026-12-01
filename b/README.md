# Propuesta B · «Como en casa»

Web de una página para **Apartamentos Casa María Juanín** (Collanzo, Aller). Es la propuesta segura y cálida: llegar a casa de alguien que te espera. Se publica en `…/casa-maria-juanin-collanzo-web/b/` y reutiliza de la raíz las fotos, los datos, la marca y los legales (todo con rutas `../`). `noindex, nofollow`. Solo castellano.

## Concepto
Lo que más valoran los huéspedes es el **trato familiar**: la propietaria que te recibe con dulces, el pan casero, los muebles de la familia y una casa que siempre ha sido suya. La web es una revista de casa: papel, una serif clásica con su cursiva, mucho aire y las fotos a su tamaño. Sin disfraz rústico, sin 3D, sin radio, sin nieve en vivo (eso es de la A).

- **Portada:** titular en serif, la fachada a su tamaño (1024 px de origen, pintada a 600 como mucho) y la foto del **pan casero** apoyada encima como una copia en papel.
- **La casa:** tres momentos (finales del XIX, siglo XX con La Panera, 2006), la ficha en cifras (3, 14, 2 llaves, AT0510), doce iconos dibujados con el mismo trazo y los horarios aparte.
- **Los tres apartamentos:** uno por planta, con el porqué del nombre, sus datos y la **galería por estancias**. El índice de estancias y cada miniatura abren el visor **por nombre de fichero**.
- **Fechas libres:** el simulador (DEMOSTRACIÓN) con los supuestos a la vista.
- **Opiniones:** la frase de los dulces en grande, las otras dos y las notas fechadas.
- **El entorno:** una banda del monte (recorte apaisado de `monte-1200`, sin ampliar) y cuatro bloques: nieve, rutas, río, otoño.
- **Cómo llegar** y **pie** («Hasta pronto, en Collanzo», que cierra lo que abre la portada), con su logo de siempre.

## Letras
- **Libre Baskerville** (titulares, cifras y cursivas): serif de transición, la de los impresos clásicos, con una cursiva muy bonita. 0 webs de la carpeta la usan (`grep -rlI "family=Libre+Baskerville" ../../*-web/*.html`).
- **Proza Libre** (texto): sans humanista, cálida y muy legible. 0 webs la usan.

## Paleta
`--papel #F4EFE6`, `--papel-2 #ECE4D6` (bandas), `--tinta #2A231F`, `--tinta-2 #5B5047` (secundario), `--linea-fuerte #B4A690` (filetes) y **un acento, `--acento #2F5A3F` verde prado** (el del monte de la foto), con `--acento-suave` y `--acento-hondo` derivados con `color-mix`. El pie, en tinta, para que se lea el logo original (letras blancas). Contraste medido en el navegador: AA en todo el texto con las tres paletas.

## Mando de maqueta (solo con `?revision`, abajo a la izquierda)
- **Versión:** «Como en casa» (apariciones al bajar, la línea de la historia que se dibuja, el paralaje leve del monte) y **Sobria** (todo quieto y, además, la tabla **«Los tres, de un vistazo»**).
- **Color:** Prado (el real), **Teja** `#9A4630` (las bandas de ladrillo) y **Galería** `#24508A` (el azul de la galería acristalada). Solo cambia el acento; papel, tinta y logo, no.
- Se recuerda en la pestaña (`sessionStorage`), se aplica en el script del `<head>` (sin parpadeo) y se aparta mientras está el aviso de cookies.

### Receta de borrado (el mando nunca viaja al cliente)
1. `index.html`, `<head>`: borrar de `// MANDO DE MAQUETA` a `// fin del MANDO DE MAQUETA`.
2. `index.html`, final del `<body>`: borrar de `<!-- MANDO DE MAQUETA` a `<!-- fin del MANDO DE MAQUETA -->`.
3. `js/main.js`: borrar el bloque `8. MANDO DE MAQUETA` hasta `/* fin del MANDO DE MAQUETA */` (dejar la llamada `verMando()` o borrar también sus dos usos en el bloque 4).
4. `css/estilos.css`: borrar los dos bloques `MANDO DE MAQUETA` (paletas y mando). Si se queda la Sobria, quitar `html:not(.sobria) .vistazo{display:none}`; si no, borrar `<!--vistazo-->…<!--/vistazo-->` de `index.html` y su parte en `construir.mjs`.
5. Quitar `<script src="../propuestas.js" defer></script>` (selector de propuestas).

## Cómo se trabaja (desde `b/`)
```
node construir.mjs                       # galerías y tabla desde ../data/apartamentos.json (una sola fuente)
node scripts/fotos-b.mjs                 # la banda del monte (img/monte-banda-800/1200), nunca amplía
node ../scripts/turno.mjs node verificar.mjs   # la prueba (puerto 8971), con el turno compartido
node ../../plantillas-negocios-web/scripts/repeticion.mjs .
```

## El simulador (DEMOSTRACIÓN)
`js/reserva.js`, adaptado del de la A: las mismas reglas y las mismas noches ocupadas de ejemplo (semilla fija), sin la escala de radio y **sin pedir datos personales**: de las fechas pasa a «Así quedaría tu reserva» con el localizador `JUANIN-AAMMDD-X`. Supuestos, a la vista junto al motor: 85 € baja, 115 € alta (del 26 de noviembre a fin de Semana Santa), Nochevieja 150 €, supletoria 12 € desde la 5.ª persona, mínimo 2 noches, El Salao es el de 4 plazas.

## Comprobado
`verificar.mjs`: noindex, ids únicos, consola limpia, sin 404, sin rayas largas, sin correo, «a veinte minutos», sin cifras de radios, los textos de DATOS (teléfonos, AT0510, notas fechadas, las tres frases tal cual), solo dos letras, fotos nunca ampliadas (1280, 360, 375, 390, 768), sin scroll lateral, menú móvil (pantalla completa, botón encima, cierra), cookies en cuatro pasos, mapa a petición, simulador (temporadas, tarifas, supletoria, Nochevieja, aforo, mínimo, confirmación), visor por nombre (clic y tap, botones sin tapar), contraste AA en las tres paletas, mando, recargar a media página, movimiento y movimiento reducido.

`repeticion.mjs`: no domina ninguna pieza en las 10 últimas; B usa solo la serif editorial. **Repite 0 de las dominantes.**

## Qué mirar en Chrome
Ábrela con `?revision` para ver el mando y el selector de propuestas.
1. **Portada:** que el titular quede en 2-3 líneas y que la copia del pan no pise el texto (entre 860 y 1100 px de ancho es donde más se acerca).
2. **La casa:** los doce iconos (mismo trazo; el de la cuna y el de la plancha son los más dudosos) y la línea de la historia que se dibuja al llegar.
3. **Apartamentos:** las fotos de 2011 a su tamaño, el índice de estancias y el visor.
4. **El monte:** el paralaje leve (solo en Chrome reciente; sin él, la foto quieta).
5. **Mando:** Sobria con la tabla, y los colores Teja y Galería.
6. **Móvil:** menú, calendario de un mes y el pie.
