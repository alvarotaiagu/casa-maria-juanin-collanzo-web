# Los sitios de «Alrededor» con sus minutos en coche desde el portal (OSRM, el mismo servidor que ../ref/raw/rutas.json).
# Salida: data/mundo-sitios.json  { sitios: [{ id, nombre, tipo, lat, lon, min, km, fuente, ruta }], … }
#
# Reglas:
#   - Fuentes de Invierno, San Isidro y el puerto: los minutos y km de ../ref/raw/rutas.json (los que ya usa la web:
#     «a veinte minutos»). La ruta dibujada sale de OSRM desde el portal; si sus minutos difieren, se anota.
#   - Cuérigo (OSM «Cuergo»), Moreda, el tejo de Santibanes de la Fuente: OSRM desde el portal.
#   - La pesca: el río Aller de Collanzo al puente de Levinco (DATOS), dibujado con el río de OSM.
#   - El Picu Torres: cumbre (DATOS «el Picu Torres»), sin minutos en coche (se sube andando).
#   - La berrea: sin punto (DATOS no dice dónde); la maqueta enseña los montes del valle.
# Uso (desde e/): python -I -X utf8 scripts/mundo-sitios.py
import json, math, runpy, pathlib
import numpy as np

C = runpy.run_path(str(pathlib.Path(__file__).with_name('mundo-comun.py')))
CACHE, DATA, HOY = C['CACHE'], C['DATA'], C['HOY']
CASA_DIR = C['CASA_DIR']

casa = json.loads((DATA / 'mundo-casa.json').read_text(encoding='utf-8'))
P = (casa['lat'], casa['lon'])
rutas = json.loads((CASA_DIR / 'ref/raw/rutas.json').read_text(encoding='utf-8'))
D = rutas['destinos']


def simplificar(geom, tol_m=12):
    """Douglas-Peucker en metros (para dibujar la ruta, no para medir)."""
    if len(geom) < 3: return geom
    la0 = geom[0][0]; kx = 111320 * math.cos(math.radians(la0))
    xy = np.array([[(q[1] - geom[0][1]) * kx, (q[0] - la0) * 110950] for q in geom])
    keep = np.zeros(len(xy), bool); keep[0] = keep[-1] = True
    pila = [(0, len(xy) - 1)]
    while pila:
        a, b = pila.pop()
        if b <= a + 1: continue
        A, B = xy[a], xy[b]; ab = B - A; L = np.linalg.norm(ab) or 1
        d = np.abs(ab[0] * (xy[a + 1:b, 1] - A[1]) - ab[1] * (xy[a + 1:b, 0] - A[0])) / L
        i = int(np.argmax(d))
        if d[i] > tol_m:
            k = a + 1 + i; keep[k] = True; pila += [(a, k), (k, b)]
    return [[round(q[0], 6), round(q[1], 6)] for q, k in zip(geom, keep) if k]


SITIOS = [
    # id, nombre, tipo, lat, lon, osm, de rutas.json (clave) o None, nota
    ('fuentes-de-invierno', 'Fuentes de Invierno', 'nieve', D['fuentes-de-invierno']['lat'], D['fuentes-de-invierno']['lon'],
     D['fuentes-de-invierno']['osm'], 'fuentes-de-invierno', 'Estación de esquí; el punto es el acceso a la estación (OSM).'),
    ('san-isidro', 'San Isidro', 'nieve', D['san-isidro']['lat'], D['san-isidro']['lon'], D['san-isidro']['osm'], 'san-isidro',
     'Estación de esquí (vertiente de León); el punto es su aparcamiento (OSM).'),
    ('puerto', 'Puerto de San Isidro', 'puerto', D['puerto-san-isidro']['lat'], D['puerto-san-isidro']['lon'], D['puerto-san-isidro']['osm'],
     'puerto-san-isidro', 'Collado a 1.521 m (OSM, cota del IGN).'),
    ('cuerigo', 'Cuérigo', 'pueblo', 43.12040, -5.56866, 'node/2371407266', None,
     'En OSM, «Cuergo» (forma asturiana). Al otro lado del río, enfrente de la casa: lo que se ve desde El Salao.'),
    ('tejo', 'El tejo de Santibanes de la Fuente', 'monumento', 43.12339, -5.55993, 'node/4226586106', None,
     'Tejo de Santibañez de la Fuente (OSM). A la salida de Collanzo hacia el puerto.'),
    ('moreda', 'Moreda', 'pueblo', 43.16840, -5.73844, 'node/84763122', None,
     'Morea / Moreda (OSM, place=town). Por la AS-112, de camino a la A-66 (salida 97, Ujo-Moreda).'),
    ('picu-torres', 'Picu Torres', 'cumbre', 43.07831, -5.40856, 'node/114212459', None,
     'Cumbre de 2.098 m (OSM). Se sube andando: sin minutos en coche.'),
]

out = []
for sid, nombre, tipo, la, lo, osm, clave, nota in SITIOS:
    s = {'id': sid, 'nombre': nombre, 'tipo': tipo, 'lat': round(la, 6), 'lon': round(lo, 6), 'osm': osm, 'nota': nota}
    s['cota'] = round(float(C['altura_geo']([la], [lo])[0]))
    s['linea_recta_km'] = round(float(C['haversine'](P[0], P[1], la, lo)) / 1000, 1)
    if tipo == 'cumbre':
        s.update({'min': None, 'km': None, 'fuente': 'OpenStreetMap (ODbL); cota del MDT25 del IGN (CC BY 4.0)', 'ruta': None})
    else:
        r = C['ruta_coche'](P, (la, lo), sid)
        s['ruta'] = simplificar(r['geom'], 10 if r['km'] < 3 else 25)
        if clave:
            s['min'] = D[clave]['min']; s['km'] = D[clave]['km']
            s['fuente'] = rutas['fuente'] + ', ' + rutas['fecha'] + ' (../ref/raw/rutas.json, las cifras que ya usa la web)'
            if abs(r['min'] - s['min']) > 1:
                s['aviso'] = f'OSRM desde el portal hoy: {r["min"]} min · {r["km"]} km'
        else:
            s['min'] = r['min']; s['km'] = r['km']
            s['fuente'] = C['FUENTE_OSRM']
        s['a_pie'] = s['km'] is not None and s['km'] < 1.5
        if s['a_pie']:
            s['nota'] += ' Tan cerca que se va andando (el coche da la vuelta por la carretera).'
        print(f'{sid}: {s["min"]} min · {s["km"]} km (OSRM desde el portal: {r["min"]} min · {r["km"]} km; ajuste {r["hasta_osrm"]:.0f} m)')
    out.append(s)

# La pesca: el río Aller desde Collanzo aguas abajo hasta el puente de Levinco (si OSM lo sitúa).
rio = C['overpass']('[out:json][timeout:120];way["waterway"="river"](43.10,-5.66,43.17,-5.54);out geom;', 'osm-rios-pesca.json')
rio['elements'] = [w for w in rio['elements'] if any(k in w.get('tags', {}).get('name', '') for k in ('Aller', 'Ayer'))] or rio['elements']
print('río para la pesca:', sorted({w.get('tags', {}).get('name', '?') for w in rio['elements']}))
lev = C['overpass']('[out:json][timeout:60];nwr["name"~"evinco"](43.12,-5.66,43.18,-5.55);out tags center;', 'osm-levinco.json')
levinco = None
for e in sorted(lev['elements'], key=lambda e: 'place' not in e.get('tags', {})):
    c = e.get('center', e)
    if 'lat' in c: levinco = {'lat': round(c['lat'], 6), 'lon': round(c['lon'], 6), 'osm': f"{e['type']}/{e['id']}", 'nombre': e['tags'].get('old_name:es') or e['tags'].get('name')}; break
pesca = {'id': 'pesca', 'nombre': 'El coto del Aller', 'tipo': 'rio', 'lat': None, 'lon': None, 'min': None, 'km': None,
         'nota': 'DATOS: «uno de los cotos más importantes del norte, desde Collanzo hasta el puente de Levinco». El río pasa por delante.',
         'fuente': 'Río Aller de OpenStreetMap (ODbL)' + (f'; Levinco: OSM {levinco["osm"]} («{levinco["nombre"]}»)' if levinco else '; Levinco no aparece en OSM: el tramo llega hasta el borde de la maqueta'),
         'levinco': levinco}
# el tramo: puntos del río al norte/oeste de Collanzo (aguas abajo), hasta Levinco
kx = 111320 * math.cos(math.radians(P[0]))
pts = []
for w in rio['elements']:
    for g in w.get('geometry', []):
        pts.append((g['lat'], g['lon']))
pesca['rio_osm_puntos'] = len(pts)
if pts and levinco:
    # tramo: puntos del río entre la casa y Levinco (en la proyección sobre la recta casa→Levinco, 0 ≤ t ≤ 1, a < 600 m)
    A = np.array([0.0, 0.0]); B = np.array([(levinco['lon'] - P[1]) * kx, (P[0] - levinco['lat']) * 110950])
    ab = B - A; L2 = ab @ ab
    tramo = []
    for la, lo in pts:
        q = np.array([(lo - P[1]) * kx, (P[0] - la) * 110950]); t = (q @ ab) / L2
        if -0.02 <= t <= 1.02 and abs(ab[0] * q[1] - ab[1] * q[0]) / math.sqrt(L2) < 700: tramo.append((t, la, lo))
    tramo.sort()
    pesca['tramo'] = [[round(la, 6), round(lo, 6)] for _, la, lo in tramo]
    if tramo:
        pesca['lat'], pesca['lon'] = tramo[len(tramo) // 2][1], tramo[len(tramo) // 2][2]
        pesca['tramo_km_aprox'] = round(sum(float(C['haversine'](tramo[i][1], tramo[i][2], tramo[i + 1][1], tramo[i + 1][2])) for i in range(len(tramo) - 1)) / 1000, 1)
out.append(pesca)
out.append({'id': 'berrea', 'nombre': 'La berrea', 'tipo': 'zona', 'lat': None, 'lon': None, 'min': None, 'km': None,
            'nota': 'DATOS: «Berrea de los venados en otoño» (y la reserva de caza de Aller). No dice dónde: la maqueta no pone '
                    'un punto, enseña los montes del valle.', 'fuente': 'ref/DATOS-CASA-MARIA-JUANIN.md'})

salida = {'portal': {'lat': P[0], 'lon': P[1], 'cota': casa['cota']},
          'fuente': C['FUENTE_OSRM'] + '. Fuentes, San Isidro y el puerto: ../ref/raw/rutas.json.',
          'aviso': rutas['aviso'], 'fecha': HOY, 'sitios': out,
          'licencias': 'Rutas y sitios: © colaboradores de OpenStreetMap, ODbL. Cotas: MDT del IGN, CC BY 4.0.'}
(DATA / 'mundo-sitios.json').write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding='utf-8')
for s in out: print(s['id'], s.get('min'), s.get('km'), s.get('cota'), s.get('aviso', ''), 'tramo' in s and len(s['tramo']))
print('escrito data/mundo-sitios.json')
