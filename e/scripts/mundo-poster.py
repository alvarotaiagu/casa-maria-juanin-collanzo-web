# El póster de la portada (img/mundo/poster-*.webp): el tablero PLANO visto desde arriba, con sus curvas, en el mismo
# encuadre y giro que el primer fotograma del 3D (la pose «cenit» de data/mundo-escena.json) y que el plan B. Se pinta
# antes que nada; luego el valle se levanta (3D) o llega el relieve sombreado (plan B).
# Encuadre (el de mundo.js y escena.js): lo mirado cae en (60 %, 46 %) en horizontal y (50 %, 40 %) en vertical; se ve
# 2·d·tan 15° en la dimensión menor; arriba en la pantalla, el rumbo de la mirada (az + 180°).
# Uso (desde e/, después de mundo-datos.py): python -I -X utf8 scripts/mundo-poster.py
import json, math, pathlib
from PIL import Image, ImageDraw

E = pathlib.Path(__file__).resolve().parent.parent
esc = json.loads((E / 'data/mundo-escena.json').read_text(encoding='utf-8'))
T, cen = esc['tablero'], esc['cenit']
plano = Image.open(E / T['plano']).convert('RGB')
PW, PH = plano.size
k = (T['x1'] - T['x0']) / PW                      # metros por píxel del plano
FONDO = (232, 229, 222)
# el canto del tablero: un filete más oscuro alrededor del plano (como el bloque de la maqueta visto desde arriba)
base = Image.new('RGB', (PW + 8, PH + 8), (210, 205, 196)); base.paste(plano, (4, 4))
ox, oz = T['x0'] - 4 * k, T['z0'] - 4 * k

for w, h in ((1280, 720), (1920, 1080), (720, 1280), (1080, 1920)):
    ancla = (w * 0.6, h * 0.46) if w >= h else (w * 0.5, h * 0.4)
    esc_px = min(w, h) / (2 * cen['d'] * math.tan(math.radians(15)))   # píxeles por metro
    th = -math.radians((cen['az'] + 180) % 360)
    c, s = math.cos(th), math.sin(th)
    # pantalla = ancla + R(th)·esc·(p − t)  ⇒  p = t + R(−th)·(pantalla − ancla)/esc ; plano = (p − o)/k
    a = c / esc_px / k; b = s / esc_px / k            # R(−th) = [[c, s], [−s, c]]
    A = [a, b, -b, a]
    t = cen['t']
    cx = (t[0] - ox) / k - (A[0] * ancla[0] + A[1] * ancla[1])
    cz = (t[1] - oz) / k - (A[2] * ancla[0] + A[3] * ancla[1])
    im = base.transform((w, h), Image.AFFINE, (A[0], A[1], cx, A[2], A[3], cz), resample=Image.BICUBIC, fillcolor=FONDO)
    out = E / 'img' / 'mundo' / f'poster-{w}x{h}.webp'
    im.save(out, quality=52 if w * h > 1e6 else 58, method=6)
    print(out.name, out.stat().st_size // 1024, 'KB')
