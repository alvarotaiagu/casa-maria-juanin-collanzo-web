/* Propuesta B · recorte apaisado del monte para «El entorno».
   Sale de ../img/fotos/monte-1200.jpg (ya con la gradación de la web) y NUNCA amplía: banda de 1200 px de ancho
   (la foto de origen tiene 1200) y su versión de 800. Uso: node scripts/fotos-b.mjs (desde b/). */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const sharp = require('sharp');
const B = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGEN = path.join(B, '../img/fotos/monte-1200.jpg');
const SAL = path.join(B, 'img');
const meta = await sharp(ORIGEN).metadata();
const top = Number(process.argv[2] || 700), alto = Number(process.argv[3] || 720);
console.log('origen', meta.width, meta.height, 'recorte', top, alto);
for (const w of [800, 1200]) {
  const base = sharp(ORIGEN).extract({ left: 0, top, width: meta.width, height: alto }).resize({ width: w, withoutEnlargement: true });
  await base.clone().jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(SAL, `monte-banda-${w}.jpg`));
  await base.clone().webp({ quality: 80 }).toFile(path.join(SAL, `monte-banda-${w}.webp`));
  await base.clone().avif({ quality: 58 }).toFile(path.join(SAL, `monte-banda-${w}.avif`));
}
console.log('hecho');
