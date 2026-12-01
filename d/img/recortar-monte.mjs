/* Recorte apaisado del monte al amanecer (original vertical 1920×3401) para la sección del entorno.
   Nunca amplía: sale a 800, 1280 y 1600 px de ancho desde un recorte de 1920×1200.
   Uso (desde d/): node img/recortar-monte.mjs */
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire('C:/Users/alvar/Desktop/WEBS NEGOCIOS/alvarotaiagu.github.io/');
const sharp = require('sharp');
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ORIGEN = path.join(AQUI, '../../ref/fotos/actual/img_20220923_073355-high.jpg');
const meta = await sharp(ORIGEN).metadata();
console.log('original', meta.width, meta.height);
const recorte = { left: 0, top: 980, width: 1920, height: 1200 };
for (const w of [800, 1280, 1600]) {
  const base = sharp(ORIGEN).rotate().extract(recorte).resize({ width: w, withoutEnlargement: true });
  await base.clone().avif({ quality: 52 }).toFile(path.join(AQUI, `valle-${w}.avif`));
  await base.clone().webp({ quality: 78 }).toFile(path.join(AQUI, `valle-${w}.webp`));
  await base.clone().jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(AQUI, `valle-${w}.jpg`));
  console.log('valle', w, Math.round(w * 1200 / 1920));
}
