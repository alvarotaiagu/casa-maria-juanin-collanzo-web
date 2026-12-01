# Los datos de la maqueta del Alto Aller (propuesta E, agente Mundo 3D).
# Salida (todo en e/):
#   data/mundo-escena.json   origen, tablero y detalle (rejillas), edificios de Collanzo (Catastro), la casa (huella y
#                            alturas), río y carreteras (para marcarlos), vista0 (la portada) y el póster.
#   img/mundo/relieve.bin    el tablero: MDT25 del IGN a 60 m, Int16 LE en decímetros, por filas en diferencias, fila 0 = norte
#   img/mundo/detalle.bin    Collanzo a 5 m (MDT05 del IGN), con el borde fundido con el tablero
#   img/mundo/suelo-tablero.webp / suelo-detalle.webp   la escayola con el río y las carreteras en incisión (3D)
#   img/mundo/plano-tablero.webp / plano-detalle.webp    lo mismo con las curvas de nivel dibujadas (plan B y póster)
# Uso (desde e/, después de mundo-casa.py y mundo-sitios.py): python -I -X utf8 scripts/mundo-datos.py
import json, math, runpy, pathlib
import numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw, ImageFilter

C = runpy.run_path(str(pathlib.Path(__file__).with_name('mundo-comun.py')))
CACHE, DATA, E_DIR, HOY = C['CACHE'], C['DATA'], C['E_DIR'], C['HOY']
T, DT = C['TABLERO'], C['DETALLE']
IMG = E_DIR / 'img' / 'mundo'; IMG.mkdir(parents=True, exist_ok=True)

casa = json.loads((DATA / 'mundo-casa.json').read_text(encoding='utf-8'))
LAT0, LON0, COTA = casa['lat'], casa['lon'], casa['cota']
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110950
loc = lambda la, lo: ((np.asarray(lo) - LON0) * KX, (LAT0 - np.asarray(la)) * KZ)
geo = lambda x, z: (LAT0 - np.asarray(z) / KZ, LON0 + np.asarray(x) / KX)

# ------------------------------------------------------------------ el tablero (60 m)
PASO = 60.0
x0, z0 = loc(T['N'], T['O']); x1, z1 = loc(T['S'], T['E'])
x0 = math.floor(x0 / PASO) * PASO; z0 = math.floor(z0 / PASO) * PASO
nx = int((x1 - x0) // PASO) + 1; nz = int((z1 - z0) // PASO) + 1
x1 = x0 + (nx - 1) * PASO; z1 = z0 + (nz - 1) * PASO
m25 = C['mdt25']()
m25.a = ndimage.gaussian_filter(m25.a, 1.0)          # antialias antes de muestrear a 60 m
GX, GZ = np.meshgrid(x0 + np.arange(nx) * PASO, z0 + np.arange(nz) * PASO)
la, lo = geo(GX, GZ)
H = m25.muestrea(la.ravel(), lo.ravel()).reshape(nz, nx)
print('tablero', nx, 'x', nz, 'paso', PASO, 'm ·', round(x1 - x0), 'x', round(z1 - z0), 'm · cotas', H.min(), H.max())

# ------------------------------------------------------------------ el detalle (5 m), alineado con la rejilla de 60 m
P5 = 5.0
dx0, dz0 = loc(DT['N'], DT['O']); dx1, dz1 = loc(DT['S'], DT['E'])
dx0 = math.floor((dx0 - x0) / PASO) * PASO + x0; dz0 = math.floor((dz0 - z0) / PASO) * PASO + z0
dx1 = math.ceil((dx1 - x0) / PASO) * PASO + x0; dz1 = math.ceil((dz1 - z0) / PASO) * PASO + z0
dnx = int(round((dx1 - dx0) / P5)) + 1; dnz = int(round((dz1 - dz0) / P5)) + 1
DX, DZ = np.meshgrid(dx0 + np.arange(dnx) * P5, dz0 + np.arange(dnz) * P5)
m5 = C['mdt5']()
la5, lo5 = geo(DX, DZ)
H5 = m5.muestrea(la5.ravel(), lo5.ravel()).reshape(dnz, dnx)
# lo que daría el tablero en esos puntos (bilineal de la rejilla de 60 m): el borde se funde con él en 60 m
gx = (DX - x0) / PASO; gz = (DZ - z0) / PASO
Hc = ndimage.map_coordinates(H, [gz, gx], order=1, mode='nearest')
borde = np.minimum.reduce([DX - dx0, dx1 - DX, DZ - dz0, dz1 - DZ])
w = np.clip(borde / PASO, 0, 1); w = w * w * (3 - 2 * w)
H5 = Hc + (H5 - Hc) * w
print('detalle', dnx, 'x', dnz, 'paso', P5, 'm · caja', round(dx0), round(dx1), round(dz0), round(dz1), '· cotas', H5.min().round(1), H5.max().round(1))
def deltas(A):
    """Decímetros en Int16 LE, cada fila como diferencias con el de su izquierda (el primero, absoluto): comprime ~2×."""
    q = np.round(A * 10).astype(np.int32)
    d = np.diff(q, axis=1, prepend=0)
    assert np.abs(d).max() < 32767
    return d.astype('<i2').tobytes()
(IMG / 'relieve.bin').write_bytes(deltas(H))
(IMG / 'detalle.bin').write_bytes(deltas(H5))

def alt(x, z):
    """Cota absoluta en (x, z): el detalle si cae dentro, si no el tablero."""
    x = np.asarray(x, float); z = np.asarray(z, float)
    out = ndimage.map_coordinates(H, [(z - z0) / PASO, (x - x0) / PASO], order=1, mode='nearest')
    d = (x > dx0) & (x < dx1) & (z > dz0) & (z < dz1)
    if np.any(d):
        out = np.where(d, ndimage.map_coordinates(H5, [(z - dz0) / P5, (x - dx0) / P5], order=1, mode='nearest'), out)
    return out

# ------------------------------------------------------------------ edificios de Collanzo (Catastro wfsBU, 2 × 2 teselas)
partes = []
for j in range(2):
    for i in range(2):
        s1 = DT['S'] + (DT['N'] - DT['S']) * j / 2; n1 = DT['S'] + (DT['N'] - DT['S']) * (j + 1) / 2
        o1 = DT['O'] + (DT['E'] - DT['O']) * i / 2; e1 = DT['O'] + (DT['E'] - DT['O']) * (i + 1) / 2
        xml = C['wfs']('wfsBU', 'BU:BuildingPart', round(s1, 6), round(o1, 6), round(n1, 6), round(e1, 6), f'mundo-bp-detalle-{j}{i}.xml')
        partes += C['poligonos'](xml)
vistos, eds = set(), []
RC = casa['catastro']
quitadas = {'casa': 0, 'bajo_rasante': 0, 'diminutas': 0, 'fuera': 0}
for p in partes:
    if p['id'] in vistos: continue
    vistos.add(p['id'])
    if p['id'].startswith(RC): quitadas['casa'] += 1; continue
    if not p['pisos']: quitadas['bajo_rasante'] += 1; continue
    an = []
    for r in p['anillos']:
        xs, zs = loc([q[0] for q in r], [q[1] for q in r])
        pts = np.c_[xs, zs][:-1]
        # sentido: exterior con área positiva en (x, z) (como Apartantiguo: normal (dz, −dx) hacia fuera)
        a = 0.5 * np.sum(pts[:, 0] * np.roll(pts[:, 1], -1) - np.roll(pts[:, 0], -1) * pts[:, 1])
        if (len(an) == 0 and a < 0) or (len(an) > 0 and a > 0): pts = pts[::-1]
        if len(an) == 0 and abs(a) < 6: break
        an.append(pts)
    if not an: quitadas['diminutas'] += 1; continue
    c = an[0].mean(0)
    if not (dx0 + 8 < c[0] < dx1 - 8 and dz0 + 8 < c[1] < dz1 - 8): quitadas['fuera'] += 1; continue
    hs = alt(an[0][:, 0], an[0][:, 1])
    alto = p['pisos'] * 3.0 + 0.6
    y0 = float(hs.min()) - COTA - 0.6; y1 = float(np.median(hs)) - COTA + alto
    eds.append({'an': an, 'y0': y0, 'y1': y1, 'pisos': p['pisos'], 'd': float(np.hypot(*c))})
print('edificios', len(eds), 'quitadas', quitadas)
dmax = max(e['d'] for e in eds)
pp, xz, Y0, Y1, F, Rr = [], [], [], [], [], []
for e in sorted(eds, key=lambda e: e['d']):
    for k, r in enumerate(e['an']):
        q = np.round(r * 10).astype(int)
        pp.append(len(q) if k == 0 else -len(q))
        xz += [int(q[0, 0]), int(q[0, 1])]
        for t in range(1, len(q)): xz += [int(q[t, 0] - q[t - 1, 0]), int(q[t, 1] - q[t - 1, 1])]
    Y0.append(round(e['y0'] * 10)); Y1.append(round(e['y1'] * 10)); F.append(e['pisos'])
    Rr.append(round(99 * min(1, (e['d'] / dmax) ** 0.7)))

# ------------------------------------------------------------------ la casa: huella local y alturas (a ojo de la foto)
an = casa['partes'][0]['anillo']
hx, hz = loc([q[0] for q in an], [q[1] for q in an])
huella = np.c_[hx, hz][:-1]
a = 0.5 * np.sum(huella[:, 0] * np.roll(huella[:, 1], -1) - np.roll(huella[:, 0], -1) * huella[:, 1])
if a < 0: huella = huella[::-1]
hs = alt(huella[:, 0], huella[:, 1])
base_casa = float(hs.max()) - COTA       # la acera (lado de la carretera) manda; detrás el terreno baja
print('casa: cotas bajo la huella', hs.round(1), '→ base', round(base_casa, 2))

# ------------------------------------------------------------------ OSM: río y carreteras
q_t = (f'[out:json][timeout:150];(way["waterway"="river"]({T["S"]},{T["O"]},{T["N"]},{T["E"]});'
       f'way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"]({T["S"]},{T["O"]},{T["N"]},{T["E"]}););out geom;')
osm_t = C['overpass'](q_t, 'osm-tablero.json')
q_d = (f'[out:json][timeout:120];(way["waterway"]({DT["S"]},{DT["O"]},{DT["N"]},{DT["E"]});'
       f'way["highway"]({DT["S"]},{DT["O"]},{DT["N"]},{DT["E"]}););out geom;')
osm_d = C['overpass'](q_d, 'osm-detalle.json')

def lineas(osm, filtro):
    out = []
    for w in osm['elements']:
        t = w.get('tags', {})
        if not filtro(t) or 'geometry' not in w: continue
        xs, zs = loc([g['lat'] for g in w['geometry']], [g['lon'] for g in w['geometry']])
        out.append((t, np.c_[xs, zs]))
    return out

rios_t = lineas(osm_t, lambda t: t.get('waterway') == 'river')
carre_t = lineas(osm_t, lambda t: 'highway' in t)
agua_d = lineas(osm_d, lambda t: t.get('waterway') in ('river', 'stream', 'canal'))
calles_d = lineas(osm_d, lambda t: t.get('highway') in ('primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'track', 'pedestrian', 'footway', 'path', 'steps'))
print('osm: ríos', len(rios_t), 'carreteras', len(carre_t), '· detalle: agua', len(agua_d), 'calles', len(calles_d))

# ------------------------------------------------------------------ texturas (escayola, incisiones)
ESC = (243, 240, 234)
def lienzo(xa, xb, za, zb, W):
    Hh = int(round(W * (zb - za) / (xb - xa)))
    im = Image.new('RGB', (W, Hh), ESC)
    k = W / (xb - xa)
    return im, (lambda P: [((p[0] - xa) * k, (p[1] - za) * k) for p in P]), k, Hh

def incision(dr, pts, ancho, oscuro, claro):
    """Una incisión en la escayola: el surco oscuro y su labio claro desplazado (la luz viene del noroeste)."""
    if len(pts) < 2: return
    dr.line([(x + ancho * 0.45, y + ancho * 0.45) for x, y in pts], fill=claro, width=max(1, int(round(ancho))), joint='curve')
    dr.line(pts, fill=oscuro, width=max(1, int(round(ancho))), joint='curve')

def curvas(im, Hgrid, xa, za, paso_g, k, eq=50, maestra=250, oscuro=(150, 146, 138)):
    """Curvas de nivel dibujadas (para el plano): cada eq metros, más marcadas cada `maestra`."""
    W, Hh = im.size
    xs = xa + (np.arange(W) + 0.5) / k; zs = za + (np.arange(Hh) + 0.5) / k
    Z = ndimage.map_coordinates(Hgrid, [np.repeat(((zs - za) / paso_g)[:, None], W, 1), np.repeat(((xs - xa) / paso_g)[None, :], Hh, 0)], order=1, mode='nearest')
    f = Z / eq
    g = np.hypot(*np.gradient(f))
    d = np.abs(f - np.round(f)) / np.maximum(g, 1e-6)
    linea = np.clip(1.1 - d, 0, 1) * np.clip((g - 0.004) / 0.02, 0, 1)    # en lo llano (g ≈ 0) no hay curva: sin manchas
    fm = Z / maestra; gm = np.hypot(*np.gradient(fm)); dm = np.abs(fm - np.round(fm)) / np.maximum(gm, 1e-6)
    linea_m = np.clip(1.6 - dm, 0, 1) * np.clip((gm - 0.0008) / 0.004, 0, 1)
    A = np.asarray(im, np.float32)
    t = np.maximum(linea * 0.35, linea_m * 0.6)[..., None]
    A = A * (1 - t) + np.array(oscuro, np.float32) * t
    return Image.fromarray(np.clip(A, 0, 255).astype(np.uint8))

RIO_OSC, RIO_CLA = (148, 160, 170), (252, 251, 248)
CAR_OSC, CAR_CLA = (150, 143, 132), (252, 251, 248)
# tablero
TW = 2048
im, P, k, TH = lienzo(x0, x1, z0, z1, TW)
dr = ImageDraw.Draw(im)
for t, L in carre_t:
    w_ = 2.2 if t['highway'] in ('motorway', 'trunk', 'primary') else (1.6 if t['highway'] == 'secondary' else 1.1)
    incision(dr, P(L), w_, CAR_OSC, CAR_CLA)
for t, L in rios_t: incision(dr, P(L), 2.0, RIO_OSC, RIO_CLA)
# las pistas de esquí de la A (sus coordenadas locales van desde el centro de la caja de la A)
try:
    tj = json.loads((C['CASA_DIR'] / 'img/nieve/terreno.json').read_text(encoding='utf-8'))
    pj = json.loads((C['CASA_DIR'] / 'img/nieve/pistas.json').read_text(encoding='utf-8'))
    ca = tj['caja']; lonc = (ca['o'] + ca['e']) / 2; latc = (ca['s'] + ca['n']) / 2
    aGeo = lambda q: (latc - q[1] / tj['alto'] * (ca['n'] - ca['s']), lonc + q[0] / tj['ancho'] * (ca['e'] - ca['o']))
    for grp, col in (('pistas', (205, 200, 190)), ('remontes', (165, 160, 152))):
        for r in pj[grp]:
            g2 = [aGeo(q) for q in r['p']]
            xs, zs = loc([q[0] for q in g2], [q[1] for q in g2])
            dr.line(P(np.c_[xs, zs]), fill=col, width=1)
    pistas_ok = True
except Exception as e:
    print('sin pistas', e); pistas_ok = False
im = im.filter(ImageFilter.GaussianBlur(0.35))
im.save(IMG / 'suelo-tablero.webp', quality=82, method=6)
curvas(im, H, x0, z0, PASO, k).save(IMG / 'plano-tablero.webp', quality=80, method=6)
# detalle
DW = 1024
im, P, k, DH = lienzo(dx0, dx1, dz0, dz1, DW)
dr = ImageDraw.Draw(im)
# parcelas: no (no se bajan); calles y agua
for t, L in calles_d:
    hw = t['highway']
    w_ = {'primary': 5.5, 'secondary': 5, 'tertiary': 4, 'unclassified': 3.2, 'residential': 3, 'living_street': 2.6, 'service': 2}.get(hw, 1.2)
    w_ *= k
    col = CAR_OSC if hw in ('primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service') else (198, 192, 182)
    incision(dr, P(L), max(1, w_ * 0.9), col, CAR_CLA)
for t, L in agua_d:
    incision(dr, P(L), max(1.5, (9 if t.get('waterway') == 'river' else 2.5) * k), RIO_OSC, RIO_CLA)
im = im.filter(ImageFilter.GaussianBlur(0.4))
im.save(IMG / 'suelo-detalle.webp', quality=84, method=6)
curvas(im, H5, dx0, dz0, P5, k, eq=10, maestra=50).save(IMG / 'plano-detalle.webp', quality=82, method=6)

# ------------------------------------------------------------------ río y carretera principales (para marcarlos en 3D)
def simplif(L, tol):
    keep = np.zeros(len(L), bool); keep[0] = keep[-1] = True; pila = [(0, len(L) - 1)]
    while pila:
        a_, b_ = pila.pop()
        if b_ <= a_ + 1: continue
        A, B = L[a_], L[b_]; ab = B - A; Ln = np.linalg.norm(ab) or 1
        d = np.abs(ab[0] * (L[a_ + 1:b_, 1] - A[1]) - ab[1] * (L[a_ + 1:b_, 0] - A[0])) / Ln
        i = int(np.argmax(d))
        if d[i] > tol: kk = a_ + 1 + i; keep[kk] = True; pila += [(a_, kk), (kk, b_)]
    return L[keep]

# ------------------------------------------------------------------ la portada (vista0) y el póster
# s = 0 arranca CENITAL sobre el tablero plano (el póster es ese plano) y, mientras el valle se levanta, la cámara se
# inclina hasta la portada: alta sobre Collanzo, mirando valle arriba hacia el puerto (rumbo de la mirada ≈ 120°).
sit = json.loads((DATA / 'mundo-sitios.json').read_text(encoding='utf-8'))
S = {s['id']: s for s in sit['sitios']}
pu = loc(S['puerto']['lat'], S['puerto']['lon'])
t0 = [float(pu[0]) * 0.46, float(pu[1]) * 0.46]               # entre la casa y el puerto
vista0 = {'t': [round(t0[0]), round(t0[1])], 'd': 21000, 'az': 300, 'el': 27}
cenit = {'t': [round(t0[0]), round(t0[1])], 'd': 20000, 'az': 300, 'el': 89.9}

escena = {
    'version': HOY,
    'origen': {'lat': LAT0, 'lon': LON0, 'kx': round(KX, 3), 'kz': KZ, 'cota': COTA},
    'tablero': {'x0': x0, 'z0': z0, 'x1': x1, 'z1': z1, 'paso': PASO, 'nx': nx, 'nz': nz, 'min': round(float(H.min()) - COTA, 1),
                'max': round(float(H.max()) - COTA, 1), 'bin': 'img/mundo/relieve.bin',
                'suelo': 'img/mundo/suelo-tablero.webp', 'plano': 'img/mundo/plano-tablero.webp', 'tex': [TW, TH]},
    'detalle': {'x0': dx0, 'z0': dz0, 'x1': dx1, 'z1': dz1, 'paso': P5, 'nx': dnx, 'nz': dnz, 'bin': 'img/mundo/detalle.bin',
                'suelo': 'img/mundo/suelo-detalle.webp', 'plano': 'img/mundo/plano-detalle.webp', 'tex': [DW, DH]},
    'edificios': {'p': pp, 'xz': xz, 'y0': Y0, 'y1': Y1, 'f': F, 'r': Rr, 'n': len(Y0)},
    'casa': {'huella': [[round(float(q[0]), 2), round(float(q[1]), 2)] for q in huella], 'base': round(base_casa, 2),
             'niveles': [3.1, 2.9, 2.8], 'alero': 0.55, 'cumbrera': 1.7,
             'fachada': {'rumbo': casa['fachada']['rumbo'], 'largo': casa['fachada']['largo_m']},
             'nota': 'Huella y plantas del Catastro (3 sobre rasante: 00, 01, 02). Alturas de planta, alero y tejado a ojo de la foto de la fachada.'},
    'rio': [[round(float(a_), 1), round(float(b_), 1)] for a_, b_ in simplif(max(rios_t, key=lambda r: len(r[1]))[1], 6)] if rios_t else [],
    'vista0': vista0, 'cenit': cenit,
    'fuentes': 'MDT25 y MDT05 © IGN (CC BY 4.0); edificios © Dirección General del Catastro; río y carreteras © OpenStreetMap (ODbL)',
}
(DATA / 'mundo-escena.json').write_text(json.dumps(escena, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
for f in sorted(IMG.iterdir()): print(f.name, f.stat().st_size // 1024, 'KB')
print('mundo-escena.json', (DATA / 'mundo-escena.json').stat().st_size // 1024, 'KB')
