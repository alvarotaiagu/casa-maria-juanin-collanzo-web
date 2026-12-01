# La casa de Casa María Juanín (Ctra. General 48, Collanzo, Aller), comprobada con el Catastro y la ortofoto.
# Salida: data/mundo-casa.json  { lat, lon (el portal), cota, catastro, plantas, huella, fachada, partes, … }
#         ../ref/raw/mundo-e/mundo-casa-orto.jpg  (ortofoto PNOA z20 con parcela, edificio, portal y la coordenada de
#         partida dibujados: la prueba a ojo)
#
# Método (resultado en MUNDO.md, «La casa»):
#   1. Consulta_RCCOOR_Distancia en la coordenada de DATOS (43,1231988 −5,5630593): la parcela más cercana y su dirección.
#   2. Consulta_DNPRC de esa parcela: uso, año, superficie y las plantas (00, 01, 02…) con sus m².
#   3. Direcciones INSPIRE (wfsAD): el punto de acceso del 48 de la vía 409 (CR GENERAL) = el portal.
#   4. Parcela (wfsCP) y partes del edificio con sus plantas (wfsBU BuildingPart).
#   5. Ortofoto PNOA z20 (~0,15 m/px) con todo dibujado encima.
#
# Uso (desde e/): python -I -X utf8 scripts/mundo-casa.py
import json, math, re, runpy, pathlib
import numpy as np
from PIL import ImageDraw

C = runpy.run_path(str(pathlib.Path(__file__).with_name('mundo-comun.py')))
CACHE, DATA, bajar, haversine, HOY = C['CACHE'], C['DATA'], C['bajar'], C['haversine'], C['HOY']

PARTIDA = (43.1231988, -5.5630593)          # ref/DATOS-CASA-MARIA-JUANIN.md (Google / Turismo Asturias)
VIA, NUM = '409', '48'
RUMBOS = ['norte', 'nornordeste', 'nordeste', 'estenordeste', 'este', 'estesureste', 'sureste', 'sursureste', 'sur',
          'sursuroeste', 'suroeste', 'oestesuroeste', 'oeste', 'oestenoroeste', 'noroeste', 'nornoroeste']
hacia = lambda r: RUMBOS[round(r / 22.5) % 16]
g = lambda x, t: (re.search('<' + t + r'>([^<]*)', x) or [None, ''])[1].strip()

cerca = C['rccoor_distancia'](*PARTIDA, 'partida')
print('parcelas cerca de la coordenada de DATOS:', cerca[:4])
RC = cerca[0]['rc']
assert 'GENERAL 48' in cerca[0]['dir'], cerca[0]

x = C['dnprc'](RC)
plantas = []
for f in re.findall(r'<cons>(.*?)</cons>', x, re.S):
    plantas.append({'uso': g(f, 'lcd').title(), 'escalera': g(f, 'es'), 'planta': g(f, 'pt'), 'puerta': g(f, 'pu'), 'm2': int(g(f, 'stl') or 0)})
ficha = {'rc': RC, 'direccionCatastro': g(x, 'ldt'), 'uso': g(x, 'luso'), 'm2Construidos': int(g(x, 'sfc')),
         'ano': int(g(x, 'ant')), 'plantas': plantas}
print('ficha:', ficha)

# parcela
xcp = C['wfs_cp_parcela'](RC)
pl = list(map(float, re.search(r'<gml:posList[^>]*>([^<]+)', xcp).group(1).split()))
PARC = [(pl[i], pl[i + 1]) for i in range(0, len(pl), 2)]
area_parc = int(float(re.search(r'areaValue[^>]*>([\d.]+)', xcp).group(1)))
pla, plo, _ = C['centro_geo'](PARC)

# el portal: dirección INSPIRE
S0, N0, O0, E0 = pla - 0.0008, pla + 0.0008, plo - 0.0011, plo + 0.0011
xad = bajar(f'https://ovc.catastro.meh.es/INSPIRE/wfsAD.aspx?service=wfs&version=2.0.0&request=GetFeature&typenames=AD:Address'
            f'&srsname=EPSG::4258&bbox={S0:.6f},{O0:.6f},{N0:.6f},{E0:.6f}', CACHE / 'mundo-ad-casa.xml', minimo=600).decode('latin-1')
dirs = []
for f in re.findall(r'<ad:Address (.*?)</ad:Address>', xad, re.S):
    lid = re.search(r'localId>([^<]+)', f).group(1).split('.')
    la, lo = map(float, re.search(r'<gml:pos>([^<]+)', f).group(1).split())
    dirs.append({'via': lid[2], 'num': lid[3], 'parcela': lid[4] if len(lid) > 4 else '', 'lat': la, 'lon': lo,
                 'tipo': (re.search(r'specification>([^<]+)', f) or [None, '?'])[1]})
mio = [d for d in dirs if d['via'] == VIA and d['num'] == NUM]
print('direcciones del 48:', mio)
assert mio, [(d['via'], d['num']) for d in dirs]
P = [d for d in mio if d['parcela'] == RC] or mio
P = P[0]
LAT, LON = P['lat'], P['lon']
kx = 111320 * math.cos(math.radians(LAT)); kz = 110950
loc = lambda la, lo: np.array([(lo - LON) * kx, (LAT - la) * kz])
acimut = lambda v: (math.degrees(math.atan2(v[0], -v[1])) + 360) % 360

# el edificio (partes con plantas)
xbp = C['wfs']('wfsBU', 'BU:BuildingPart', round(S0, 6), round(O0, 6), round(N0, 6), round(E0, 6), 'mundo-bp-casa.xml')
todas = C['poligonos'](xbp)
partes = [p for p in todas if p['id'].startswith(RC)]
assert partes, RC
print('partes:', [(p['id'], p['pisos'], p['bajo'], round(C['centro_geo'](p['anillos'][0])[2], 1)) for p in partes])
huella = sum(C['centro_geo'](p['anillos'][0])[2] for p in partes if (p['pisos'] or 0) > 0)
pisos = max(p['pisos'] or 0 for p in partes)

# la fachada del portal: el lado del edificio más cercano al portal, con la normal hacia fuera
princ = max(partes, key=lambda p: C['centro_geo'](p['anillos'][0])[2])
Q = np.array([loc(*q) for q in princ['anillos'][0]])
mejor = None
for i in range(len(Q) - 1):
    a, b = Q[i], Q[i + 1]; ab = b - a; L = np.linalg.norm(ab)
    if L < 0.5: continue
    t = np.clip(-a @ ab / L ** 2, 0, 1); d = np.linalg.norm(a + t * ab)
    if mejor is None or d < mejor[0] - 0.01 or (abs(d - mejor[0]) < 0.01 and L > mejor[3]): mejor = (d, a, b, L)
d_portal, A, B, LF = mejor
u = (B - A) / np.linalg.norm(B - A); n = np.array([-u[1], u[0]])
if (Q[:-1].mean(0) - A) @ n > 0: n = -n
RUMBO = acimut(n)
# lados del edificio (largo de cada lado, rumbo de su normal)
lados = []
for i in range(len(Q) - 1):
    a, b = Q[i], Q[i + 1]; ab = b - a; L = float(np.linalg.norm(ab))
    if L < 0.3: continue
    uu = ab / L; nn = np.array([-uu[1], uu[0]])
    if (Q[:-1].mean(0) - a) @ nn > 0: nn = -nn
    lados.append({'m': round(L, 2), 'normal_rumbo': round(acimut(nn)), 'hacia': hacia(acimut(nn))})

d_partida = float(haversine(LAT, LON, *PARTIDA))
cota = float(C['altura_geo']([LAT], [LON])[0])

# ortofoto con todo encima
m = 0.00045
W = 900; Hh = int(W * (2 * m * kz) / (2 * m * 1.4 * kx))
So, No, Oo, Eo = LAT - m, LAT + m, LON - m * 1.4, LON + m * 1.4
im = C['orto_geo'](So, No, Oo, Eo, 20, W, Hh)
dr = ImageDraw.Draw(im)
px = lambda la, lo: ((lo - Oo) / (Eo - Oo) * W, (No - la) / (No - So) * Hh)
for p in todas:
    for an in p['anillos'][:1]:
        es = p['id'].startswith(RC)
        dr.line([px(*q) for q in an], fill=(30, 200, 90) if es else (255, 255, 255), width=3 if es else 1)
        if es:
            cla, clo, _ = C['centro_geo'](an); dr.text(px(cla, clo), f"{p['pisos']}p", fill=(255, 255, 0))
dr.line([px(*q) for q in PARC], fill=(255, 60, 200), width=2)
for d in dirs:
    X, Y = px(d['lat'], d['lon']); dr.ellipse([X - 3, Y - 3, X + 3, Y + 3], outline=(255, 255, 255))
    dr.text((X + 4, Y - 6), d['num'], fill=(255, 255, 255))
X, Y = px(LAT, LON); dr.ellipse([X - 7, Y - 7, X + 7, Y + 7], outline=(255, 0, 0), width=3)
X, Y = px(*PARTIDA); dr.line([X - 8, Y - 8, X + 8, Y + 8], fill=(0, 200, 255), width=3); dr.line([X - 8, Y + 8, X + 8, Y - 8], fill=(0, 200, 255), width=3)
im.save(CACHE / 'mundo-casa-orto.jpg', quality=88)

salida = {
    'nombre': 'Casa María Juanín', 'direccion': 'Ctra. General 48 · 33680 Collanzo (Aller)',
    'lat': round(LAT, 7), 'lon': round(LON, 7), 'cota': round(cota, 1),
    'que_es': 'el portal (punto de acceso de la dirección en el Catastro, en el lindero de la carretera)',
    'catastro': RC,
    'fuente': f'Dirección General del Catastro: Consulta_RCCOOR_Distancia y Consulta_DNPRC, dirección INSPIRE (wfsAD, punto '
              f'«{P["tipo"]}» de CR GENERAL 48), parcela (wfsCP) y edificio (wfsBU), {HOY}; ortofoto PNOA (© IGN, CC BY 4.0); '
              'cota del MDT05 del IGN (CC BY 4.0). Comprobación en MUNDO.md, «La casa».',
    'catastroFicha': ficha,
    'plantas_sobre_rasante': pisos,
    'niveles': [{'planta': p['planta'], 'm2': p['m2']} for p in plantas],
    'huella_m2': round(huella),
    'parcela': {'rc': RC, 'm2': area_parc, 'anillo': [[round(q[0], 7), round(q[1], 7)] for q in PARC]},
    'partes': [{'id': p['id'], 'pisos': p['pisos'], 'bajo': p['bajo'],
                'anillo': [[round(q[0], 7), round(q[1], 7)] for q in p['anillos'][0]]} for p in partes],
    'fachada': {'rumbo': round(RUMBO), 'hacia': hacia(RUMBO), 'largo_m': round(float(LF), 2), 'portal_a_fachada_m': round(float(d_portal), 2),
                'lados': lados},
    'partida': {'lat': PARTIDA[0], 'lon': PARTIDA[1], 'de': 'ref/DATOS-CASA-MARIA-JUANIN.md (GPS)',
                'parcela_catastro': RC, 'a_metros_del_portal': round(d_partida, 1),
                'parcela_mas_cercana_m': cerca[0]['dist_m'], 'siguiente': cerca[1] if len(cerca) > 1 else None},
    'vecinos': sorted({d['num'] for d in dirs if d['via'] == VIA}, key=lambda s: (len(s), s)),
    'nota_plantas': ('El Catastro da TRES niveles sobre rasante (planta 00 de 79 m², 01 de 85 m² y 02 de 85 m²; uso hotelero, '
                     'reforma de 2005), y la foto de la fachada también: planta baja con la puerta, primera y segunda bajo el alero. '
                     'Con tres apartamentos, uno por nivel: la web de 2011 («La Panera 1.ª, El Capitán 2.ª, El Salao 3.ª») cuenta '
                     'las plantas desde la calle, así que La Panera es la planta baja (donde estaban la tienda y el comedor del '
                     'restaurante), El Capitán la primera y El Salao la segunda, la de arriba. La maqueta los pone así: abajo, en '
                     'medio y arriba. Para los textos: «abajo / en medio / arriba» o «planta baja / primera / segunda» (no '
                     '«1.ª, 2.ª, 3.ª», que suma una planta que no existe). A confirmar con la dueña.'),
    'licencias': 'Catastro: © Dirección General del Catastro (reutilización libre con cita de la fuente). Ortofoto PNOA y MDT: © IGN, CC BY 4.0.',
}
print(json.dumps({k: v for k, v in salida.items() if k not in ('parcela', 'partes')}, ensure_ascii=False, indent=1))
(DATA / 'mundo-casa.json').write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding='utf-8')
print('escrito data/mundo-casa.json')
