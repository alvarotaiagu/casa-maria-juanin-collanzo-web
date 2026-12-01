# Propuesta D · «Los colores de la fachada»

La propuesta moderna, luminosa y práctica para Apartamentos Casa María Juanín. Una página (`index.html`), solo castellano, `noindex, nofollow`. Reutiliza de la raíz las fotos, los datos, la marca y los legales (rutas `../`). En local, sin commits.

## Concepto
La casa se reconoce por su fachada: **crema, bandas de ladrillo y la galería acristalada azul**, que es también su logo de 2011. Aquí la fachada es el sistema gráfico de la web:
- **Las bandas de ladrillo** (dos hiladas a matajunta, en CSS) son los filetes entre secciones y los dinteles de las cifras, de la historia y de las condiciones.
- **La galería azul** es el color que manda: botones, selección y la reserva. **El buscador de la portada es la galería**: marco azul, vidrios claros con su reflejo y montantes.
- **La fachada redibujada en SVG plano** (`fachada-svg.mjs`, desde la foto y el logo) es el selector de apartamentos: cada planta es un apartamento y **sus ventanas se encienden al elegirlo**. No se construye ni se dibuja sola (eso fue Casa Benito). Un clon pequeño va en el resumen del simulador con la planta de tu apartamento encendida.
- **La reserva en primer plano**: fechas, personas y apartamento en la portada, que llevan al simulador ya rellenado.

Secciones: portada con buscador · la casa (historia en tres momentos, cifras, lo común con iconos propios, condiciones) · un apartamento en cada planta (fachada, pestañas, porqué del nombre, galería por estancias con visor por nombre) · simulador (DEMOSTRACIÓN, con los supuestos al lado) · opiniones · el Alto Aller en breve · cómo llegar · pie.

## Letras
**Funnel Display** (titulares, 700-800) y **Funnel Sans** (texto). Grotesca contemporánea con carácter en las curvas, muy legible para una persona mayor y ninguna serif. Sale en una sola web de la carpeta (plantilla-imprenta): `grep -lI "family=Funnel" *-web/*.html`.

## Paleta
`--papel #f7f1e7` (fondo, el crema claro) · `--crema #ecdcc3` (paneles, el crema de la fachada) · `--galeria #204781` (el azul medido, acento y botones; blanco encima con Lc APCA ≈ 90) · `--ladrillo #945f54` (bandas y detalles; `--ladrillo-texto` con `color-mix` para texto pequeño) · `--tinta #1c2027` · `--apagado #555960` · `--luz #fbe7b2` (solo las ventanas encendidas). Radio de esquina 2 px en todo, como la casa.

## Movimiento
Ligero y con motivo: la portada entra (texto escalonado, la foto se destapa de arriba abajo), las ventanas de una planta se encienden una tras otra al elegir su apartamento, la ficha y las fotos cambian con un fundido corto, el paso de personas salta, y los bloques aparecen al entrar en pantalla. Todo bajo `html.mov`: con `prefers-reduced-motion` no hay clase y todo se ve quieto y entero. Sin 3D, sin radio, sin nieve, sin cortina.

## Mando de maqueta (solo con `?revision`, abajo a la izquierda)
**Fachada** (la cargada) y **Sobria**: quita los dibujos (bandas de ladrillo como filete fino, vidrios sin reflejo, sin la fachada) y **añade la tabla «Los tres, de un vistazo»**. No se guarda en ningún sitio. Receta de borrado: en `index.html`, el bloque `// MANDO DE MAQUETA` del `<script>` del `<head>`, el `<div class="mando">` entre sus comentarios y la sección `#vistazo` si se queda la cargada; en `css/estilos.css`, de `MANDO DE MAQUETA` a `fin del MANDO`; en `js/main.js`, el bloque 9.

## Cómo se trabaja
```
node fachada-svg.mjs                      # rehace el dibujo y lo mete en index.html (entre <!--fachada--> y <!--/fachada-->)
node img/recortar-monte.mjs               # el valle apaisado (recorte del original de 1920 px, sin ampliar)
node ../scripts/turno.mjs node verificar.mjs   # la prueba (puerto 8973), una a la vez en el PC
```
`js/reserva.js` es la de la raíz adaptada (misma lógica, semilla y supuestos; sin la escala de radio). Los supuestos del simulador están en el README y `PENDIENTES.md` de la raíz.

## Qué mirar en Chrome
1. **Portada** a 1280 y en móvil: el buscador azul como galería (¿se lee como la galería o como un formulario más?), el titular en dos líneas y la foto de la fachada.
2. **Apartamentos:** pulsar las plantas en el dibujo y las pestañas; que las ventanas se enciendan una a una. Los rótulos de planta a la derecha del dibujo.
3. **Simulador:** desde el buscador con fechas, que llegue relleno; la fachada pequeña del resumen.
4. **Bandas de ladrillo:** que se lean como ladrillo y no como una raya marrón.
5. `?revision` → «Sobria», con la tabla.

## Comprobado (2026-12-01)
- `verificar.mjs`: **94/94**. Mira noindex, ids únicos, consola y 404, cookies en cuatro pasos, buscador → simulador (también con noches ocupadas), tarifas, temporada (26 nov a Domingo de Resurrección), supletoria, aforo de El Salao, mínimo de 2 noches, localizador, visor por nombre (escritorio y táctil), menú móvil, scroll lateral a 360/375/390/768, mapa a petición, fotos nunca más grandes que su archivo, contraste AA de cada texto visible a 1280 y 390, mando, una pasada con movimiento y recargar a media página.
- `node scripts/repeticion.mjs ../casa-maria-juanin-collanzo-web/d` (desde `plantillas-negocios-web/`): no usa ninguna pieza del kit, 0 de las dominantes (no domina ninguna). Con la ruta `casa-maria-juanin-collanzo-web/d` escrita desde `d/` no la encuentra: hay que dársela relativa a la carpeta del script.
