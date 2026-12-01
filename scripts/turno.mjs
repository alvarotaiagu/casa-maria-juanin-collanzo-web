// Turno de Playwright entre los agentes de las propuestas: una prueba a la vez en el PC.
// Uso (desde la carpeta de la propuesta):  node ../scripts/turno.mjs node verificar.mjs
// Espera a tener el cerrojo (una carpeta en el TEMP del sistema), lanza el comando y lo suelta siempre.
// Si el dueño del cerrojo ya no existe (PID muerto), lo toma. Tope de espera: 40 min.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const CERROJO = path.join(os.tmpdir(), 'juanin-playwright.lock');
const DUENO = path.join(CERROJO, 'pid');
const [cmd, ...args] = process.argv.slice(2);
if (!cmd) { console.error('Uso: node ../scripts/turno.mjs <comando> [args]'); process.exit(2); }

const vivo = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function tomar() {
  const limite = Date.now() + 40 * 60 * 1000;
  let avisado = false;
  while (Date.now() < limite) {
    try {
      fs.mkdirSync(CERROJO);
      fs.writeFileSync(DUENO, String(process.pid));
      return;
    } catch {
      let pid = 0;
      try { pid = Number(fs.readFileSync(DUENO, 'utf8')); } catch {}
      if (pid && !vivo(pid)) { fs.rmSync(CERROJO, { recursive: true, force: true }); continue; }
      if (!avisado) { console.log(`[turno] otra prueba en marcha (pid ${pid || '?'}); espero…`); avisado = true; }
      await espera(5000);
    }
  }
  console.error('[turno] 40 min esperando: no lanzo. Mira quién tiene ' + CERROJO);
  process.exit(3);
}

function soltar() {
  try { if (Number(fs.readFileSync(DUENO, 'utf8')) === process.pid) fs.rmSync(CERROJO, { recursive: true, force: true }); } catch {}
}

await tomar();
console.log('[turno] me toca: ' + [cmd, ...args].join(' '));
const hijo = spawn(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
const salir = (c) => { soltar(); process.exit(c ?? 1); };
process.on('SIGINT', () => { hijo.kill(); salir(130); });
process.on('SIGTERM', () => { hijo.kill(); salir(143); });
hijo.on('exit', (c) => salir(c));
