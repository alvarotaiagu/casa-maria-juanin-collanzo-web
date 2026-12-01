# Utillaje común de los scripts mundo-* de Casa María Juanín, propuesta E «La casa en maqueta» (agente Mundo 3D).
# No se ejecuta solo: lo cargan mundo-casa.py, mundo-sitios.py y mundo-datos.py con runpy.
# Sale del de Apartantiguo (Oviedo): mismas fuentes, otra caja (un valle entero en vez de un casco antiguo).
#
# Fuentes (todas abiertas):
#   - MDT05 y MDT25 del IGN por WCS (servicios.idee.es/wcs-inspire/mdt)                      CC BY 4.0, © IGN
#   - Ortofoto PNOA por WMTS (www.ign.es/wmts/pnoa-ma)                                        CC BY 4.0, © IGN
#   - Catastro INSPIRE (ovc.catastro.meh.es: wfsBU, wfsCP, wfsAD) y servicios del callejero   © Dirección General del Catastro
#   - Ríos, carreteras, pueblos y sitios de OpenStreetMap (Overpass)                          ODbL, © colaboradores de OSM
#   - Minutos en coche: OSRM (router.project-osrm.org, perfil de coche) sobre OSM               ODbL
# Todo lo descargado se guarda en ../ref/raw/mundo-e/ (fuera de e/: no se publica).
import json, math, pathlib, re, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy import ndimage
import tifffile
from PIL import Image

E_DIR = pathlib.Path(__file__).resolve().parent.parent          # e/
R = E_DIR                                                        # compatibilidad con los scripts de Apartantiguo
CASA_DIR = E_DIR.parent                                          # casa-maria-juanin-collanzo-web/
CACHE = CASA_DIR / 'ref' / 'raw' / 'mundo-e'; CACHE.mkdir(parents=True, exist_ok=True)
DATA = E_DIR / 'data'; DATA.mkdir(exist_ok=True)
UA = {'User-Agent': 'datos-mapa-script/1.0 (uso puntual)'}       # genérico, sin datos personales
HOY = '2026-12-01'

# La maqueta: el valle del Aller de Moreda (oeste) al puerto de San Isidro y Fuentes de Invierno (este), con Collanzo
# en el centro. ~33,4 × 16,7 km. Si se cambia, borrar ../ref/raw/mundo-e/mdt25-tablero.tif.
TABLERO = dict(S=43.035, N=43.185, O=-5.765, E=-5.355)
# El detalle: Collanzo, Santibanes de la Fuente y Cuérigo (Cuergo) a 5 m, con los edificios del Catastro.
DETALLE = dict(S=43.1170, N=43.1295, O=-5.5730, E=-5.5525)


def bajar(url, destino, intentos=5, minimo=2000, espera=3, datos=None, cabeceras=None):
    if destino.exists() and (destino.stat().st_size > minimo or b'No records founded' in destino.read_bytes()):
        return destino.read_bytes()
    for k in range(intentos):
        try:
            rq = urllib.request.Request(url, headers=cabeceras or UA, data=datos)
            b = urllib.request.urlopen(rq, timeout=240).read()
            if b'No records founded' in b:
                destino.write_bytes(b); return b
            if len(b) < minimo and b'<' in b[:200]:
                raise IOError(b[:160])
            destino.write_bytes(b); print('bajado', destino.name, len(b) // 1024, 'KB'); return b
        except Exception as e:
            print('falla', destino.name, str(e)[:120]); time.sleep(espera + 4 * k)
    raise SystemExit('No se pudo bajar ' + destino.name)


class Raster:
    def __init__(self, f):
        t = tifffile.TiffFile(f); p = t.pages[0]
        self.a = p.asarray().astype(np.float32)
        sx, sy = p.tags['ModelPixelScaleTag'].value[:2]
        tp = p.tags['ModelTiepointTag'].value
        self.O, self.N = tp[3], tp[4]; self.sx, self.sy = sx, sy
        self.E = self.O + sx * self.a.shape[1]; self.S = self.N - sy * self.a.shape[0]
        malo = (self.a < -100) | ~np.isfinite(self.a)
        if malo.any():
            self.a[malo] = np.nanmedian(self.a[~malo])
        t.close()

    def muestrea(self, lat, lon, orden=1):
        fil = (self.N - np.asarray(lat)) / self.sy - 0.5; col = (np.asarray(lon) - self.O) / self.sx - 0.5
        return ndimage.map_coordinates(self.a, [fil, col], order=orden, mode='nearest', prefilter=False)


def _wcs(caja, cov, nombre, m):
    url = ('https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage'
           f'&COVERAGEID={cov}&FORMAT=image/tiff&SUBSET=Lat({caja["S"] - m},{caja["N"] + m})&SUBSET=Long({caja["O"] - m},{caja["E"] + m})')
    bajar(url, CACHE / nombre)
    return Raster(CACHE / nombre)


_M = {}


def mdt25():
    """MDT25 del tablero entero (paso de 25 m)."""
    if 'm25' not in _M: _M['m25'] = _wcs(TABLERO, 'Elevacion4258_25', 'mdt25-tablero.tif', 0.01)
    return _M['m25']


def mdt5():
    """MDT05 del detalle (paso de 5 m)."""
    if 'm5' not in _M: _M['m5'] = _wcs(DETALLE, 'Elevacion4258_5', 'mdt5-detalle.tif', 0.003)
    return _M['m5']


def altura_geo(lat, lon):
    """Cota: MDT05 dentro del detalle, MDT25 fuera."""
    lat = np.asarray(lat, np.float64).ravel(); lon = np.asarray(lon, np.float64).ravel()
    out = mdt25().muestrea(lat, lon)
    d = (lat > DETALLE['S']) & (lat < DETALLE['N']) & (lon > DETALLE['O']) & (lon < DETALLE['E'])
    if d.any(): out[d] = mdt5().muestrea(lat[d], lon[d])
    return out


def haversine(lat1, lon1, lat2, lon2):
    p1, p2 = np.radians(lat1), np.radians(lat2)
    a = np.sin((p2 - p1) / 2) ** 2 + np.cos(p1) * np.cos(p2) * np.sin(np.radians(np.asarray(lon2) - lon1) / 2) ** 2
    return 2 * 6371008.8 * np.arcsin(np.sqrt(a))


# ------------------------------------------------------------------ Catastro
CALLEJERO = 'https://ovc.catastro.meh.es/ovcservweb/OVCSWLocalizacionRC/'


def dnprc(rc):
    url = CALLEJERO + 'OVCCallejero.asmx/Consulta_DNPRC?Provincia=&Municipio=&RC=' + rc
    return bajar(url, CACHE / f'mundo-dnprc-{rc}.xml', minimo=300, espera=2).decode('utf-8', 'replace')


def rccoor_distancia(lat, lon, nombre):
    url = CALLEJERO + f'OVCCoordenadas.asmx/Consulta_RCCOOR_Distancia?SRS=EPSG:4326&Coordenada_X={lon}&Coordenada_Y={lat}'
    x = bajar(url, CACHE / f'mundo-rccoor-{nombre}.xml', minimo=200).decode('utf-8', 'replace')
    out = []
    for m in re.finditer(r'<pcd>(.*?)</pcd>', x, re.S):
        f = m.group(1)
        pc = re.search(r'<pc1>(\w+)</pc1>\s*<pc2>(\w+)</pc2>', f)
        out.append({'rc': pc.group(1) + pc.group(2), 'dir': (re.search(r'<ldt>([^<]+)', f) or [None, ''])[1],
                    'dist_m': float((re.search(r'<dis>([^<]+)', f) or [None, 'nan'])[1])})
    return out


def wfs_cp_parcela(rc14):
    url = ('https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx?service=wfs&version=2.0.0&request=GetFeature'
           f'&STOREDQUERIE_ID=GetParcel&refcat={rc14}&srsname=EPSG::4258')
    return bajar(url, CACHE / f'mundo-cp-{rc14}.xml', minimo=600).decode('latin-1')


def wfs(servicio, tipo, S, O, N, E, nombre):
    url = (f'https://ovc.catastro.meh.es/INSPIRE/{servicio}.aspx?service=WFS&version=2.0.0&request=GetFeature'
           f'&typenames={tipo}&srsname=EPSG::4258&bbox={S},{O},{N},{E}')
    return bajar(url, CACHE / nombre, minimo=600).decode('latin-1')


def poligonos(xml):
    """[{id, pisos, bajo, anillos: [[(lat, lon), …]]}] de un GML de edificios (o parcelas) del Catastro."""
    out = []
    for m in re.finditer(r'<(?:gml:featureMember|wfs:member|member)>(.*?)</(?:gml:featureMember|wfs:member|member)>', xml, re.S):
        f = m.group(1)
        lid = re.search(r'localId>([^<]+)', f)
        pis = re.search(r'numberOfFloorsAboveGround>(\d+)', f); baj = re.search(r'numberOfFloorsBelowGround>(\d+)', f)
        anillos = []
        for pl in re.findall(r'<gml:posList[^>]*>([^<]+)</gml:posList>', f):
            v = list(map(float, pl.split()))
            anillos.append([(v[i], v[i + 1]) for i in range(0, len(v), 2)])
        out.append({'id': lid.group(1) if lid else '?', 'pisos': int(pis.group(1)) if pis else None,
                    'bajo': int(baj.group(1)) if baj else 0, 'anillos': anillos})
    return out


def centroide(pts):
    a = cx = cy = 0.0
    for i in range(len(pts)):
        x0, y0 = pts[i - 1]; x1, y1 = pts[i]; c = x0 * y1 - x1 * y0
        a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c
    return (cx / (3 * a), cy / (3 * a), abs(a) / 2) if abs(a) > 1e-9 else (pts[0][0], pts[0][1], 0.0)


def centro_geo(anillo):
    la0, lo0 = anillo[0]; k = math.cos(math.radians(la0))
    cy, cx, a = centroide([((q[0] - la0) * 110950, (q[1] - lo0) * 111320 * k) for q in anillo[:-1]])
    return la0 + cy / 110950, lo0 + cx / (111320 * k), a


def dentro_poligono(P, poli):
    P = np.asarray(P, np.float64); V = np.asarray(poli, np.float64)
    x, y = P[:, 0][:, None], P[:, 1][:, None]
    x0, y0 = V[:-1, 0][None], V[:-1, 1][None]; x1, y1 = V[1:, 0][None], V[1:, 1][None]
    cruza = ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / np.where(y1 == y0, 1e-12, y1 - y0) + x0)
    return (cruza.sum(1) % 2) == 1


# ------------------------------------------------------------------ OSM
OVERPASS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter',
            'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']


def overpass(q, nombre):
    f = CACHE / nombre
    if f.exists() and f.stat().st_size > 50:
        return json.loads(f.read_text(encoding='utf-8'))
    datos = urllib.parse.urlencode({'data': q}).encode()
    for k in range(4):
        for url in OVERPASS:
            try:
                rq = urllib.request.Request(url, headers=UA, data=datos)
                b = urllib.request.urlopen(rq, timeout=150).read()
                j = json.loads(b)
                if 'elements' not in j: raise IOError('sin elements')
                f.write_text(json.dumps(j, ensure_ascii=False), encoding='utf-8')
                print('overpass', nombre, len(j.get('elements', [])), 'elementos', url.split('/')[2])
                return j
            except Exception as e:
                print('overpass falla', url.split('/')[2], str(e)[:80])
        time.sleep(6 + 6 * k)
    raise SystemExit('Overpass no responde: ' + nombre)


# ------------------------------------------------------------------ OSRM en coche (el mismo que ../ref/raw/rutas.json)
OSRM_COCHE = 'https://router.project-osrm.org/route/v1/driving/'
FUENTE_OSRM = f'OSRM (router.project-osrm.org, perfil de coche) sobre datos de OpenStreetMap (ODbL), {HOY}; sin tráfico, nieve ni cadenas'


def ruta_coche(a, b, nombre):
    """a, b = (lat, lon). {m, s, min, km, geom: [[lat, lon], …]} de OSRM en coche (en caché; el punto va en el nombre)."""
    f = CACHE / f'mundo-osrm-{nombre}-{b[0]:.5f}_{b[1]:.5f}.json'
    if not (f.exists() and f.stat().st_size > 50):
        url = f'{OSRM_COCHE}{a[1]:.6f},{a[0]:.6f};{b[1]:.6f},{b[0]:.6f}?overview=full&geometries=geojson&alternatives=false'
        for k in range(5):
            try:
                j = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read())
                if j.get('code') == 'Ok':
                    f.write_text(json.dumps(j), encoding='utf-8'); break
            except Exception as e:
                print('osrm falla', nombre, str(e)[:80])
            time.sleep(2.5 * (k + 1))
        else:
            raise SystemExit('OSRM no responde: ' + nombre)
        time.sleep(1.1)
    j = json.loads(f.read_text(encoding='utf-8'))
    r = j['routes'][0]
    return {'m': r['distance'], 's': r['duration'], 'min': max(1, round(r['duration'] / 60)), 'km': round(r['distance'] / 1000, 1),
            'geom': [[c[1], c[0]] for c in r['geometry']['coordinates']],
            'desde_osrm': j['waypoints'][0]['distance'], 'hasta_osrm': j['waypoints'][1]['distance']}


# ------------------------------------------------------------------ ortofotos (WMTS del PNOA, teselas en caché)
def tesela(zoom, c, r):
    f = CACHE / f'wmts{zoom}' / f'{c}-{r}.jpg'
    if f.exists() and f.stat().st_size > 300:
        return f
    f.parent.mkdir(exist_ok=True)
    url = ('https://www.ign.es/wmts/pnoa-ma?layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible'
           f'&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix={zoom}&TileCol={c}&TileRow={r}')
    bajar(url, f, minimo=300, espera=1)
    return f


def orto_geo(S, N, O, E, zoom, W, H):
    n = 2 ** zoom
    tx = lambda lon: (np.asarray(lon, np.float64) + 180) / 360 * n
    ty = lambda lat: (1 - np.arcsinh(np.tan(np.radians(np.asarray(lat, np.float64)))) / np.pi) / 2 * n
    tx0, tx1, ty0, ty1 = float(tx(O)), float(tx(E)), float(ty(N)), float(ty(S))
    cols = range(int(tx0), int(tx1) + 1); filas = range(int(ty0), int(ty1) + 1)
    pares = [(cc, rr) for cc in cols for rr in filas]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda p: tesela(zoom, *p), pares))
    lienzo = Image.new('RGB', (len(cols) * 256, len(filas) * 256))
    for i, cc in enumerate(cols):
        for j, rr in enumerate(filas):
            lienzo.paste(Image.open(tesela(zoom, cc, rr)).convert('RGB'), (i * 256, j * 256))
    A = np.asarray(lienzo, np.float32)
    lat = N - (np.arange(H) + 0.5) / H * (N - S); lon = O + (np.arange(W) + 0.5) / W * (E - O)
    py = (ty(lat) - int(ty0)) * 256 - 0.5; px = (tx(lon) - int(tx0)) * 256 - 0.5
    PY, PX = np.meshgrid(py, px, indexing='ij')
    out = np.stack([ndimage.map_coordinates(A[..., k], [PY, PX], order=1, mode='nearest') for k in range(3)], -1)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))
