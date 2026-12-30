"""Builds data/upper.json, data/climate.webp and data/biomes.webp, the figures and layers for years 4 to 6.

Usage: python3 tools/build-upper.py CACHE_FOLDER      (needs numpy, Pillow and pyshp; downloads whatever is not in the folder)

Nothing here is written from memory: every number comes from one of the sources below, with its year.
  Income, population, life expectancy, factory goods: World Bank, World Development Indicators (CC BY 4.0)
  Population and life expectancy where the World Bank has none: UN World Population Prospects 2024, via Our World in Data
  Farm, fish and fuel figures: FAO and Energy Institute / Ember, via Our World in Data (CC BY 4.0)
  Where electricity comes from: Ember and others, via Our World in Data (CC BY 4.0)
  Climate: Koeppen-Geiger zones, Rubel et al., from the kgcpy package (koppen.png in the folder is its kmz_int_reshape.png)
  Biomes: RESOLVE Ecoregions 2017 (CC BY 4.0): unzip https://storage.googleapis.com/teow2016/Ecoregions2017.zip into the folder.
    Its 14 biomes are grouped into 11 for children. Deserts are split into hot and cold with the climate zones above.
  Earthquakes: US Geological Survey catalogue (public domain), magnitude 6 or more. Only whole years: change QYEARS once a year.
  Rivers, lakes and mountain ranges: Natural Earth (public domain)
"""
import csv, json, math, os, re, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); C = sys.argv[1]
OLDEST = 2021                                   # an older figure than this counts as "no data"

def get(name, url):
    f = os.path.join(C, name)
    if not os.path.exists(f):
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'WorldMapAtlas/1.0'}), timeout=90) as r: d = r.read()
        open(f, 'wb').write(d)
    return f
def bank(code):
    d = json.load(open(get(f'wb-{code}.json', f'https://api.worldbank.org/v2/country/all/indicator/{code}?format=json&per_page=20000&date=2015:2025')))
    best = {}
    for r in d[1]:
        k = 'UNK' if r['countryiso3code'] == 'XKX' else r['countryiso3code']; y = int(r['date'])
        if r['value'] is not None and y >= OLDEST and y > best.get(k, (0,))[0]: best[k] = (y, r['value'])
    return best
def owid(name):
    rows = list(csv.reader(open(get(f'{name}.csv', f'https://ourworldindata.org/grapher/{name}.csv?csvType=full&useColumnShortNames=true'))))[1:]
    out = {}
    for e, k, y, *v in rows:
        k = {'OWID_KOS': 'UNK', 'OWID_WRL': 'WLD'}.get(k, k)
        if v[0] and len(k) == 3: out.setdefault(int(y), {})[k] = float(v[0])
    y = max(out); return y, out[y]
places = json.load(open(f'{ROOT}/data/map.json')); ids = {p['id'] for p in places}

# ---- figures ----
sig = lambda v, n: float(f'%.{n}g' % v)
inc, pop, life = bank('NY.GNP.PCAP.CD'), bank('SP.POP.TOTL'), bank('SP.DYN.LE00.IN')
uy, upop = owid('population'); ly, ulife = owid('life-expectancy-unwpp')
land = {}
for i in ids:
    r = {}
    if i in inc: r['income'] = [round(sig(inc[i][1], 4)), inc[i][0]]
    if i in pop: r['people'] = [round(pop[i][1]), pop[i][0]]
    elif i in upop: r['people'] = [round(upop[i]), uy]
    if i in life: r['life'] = [round(life[i][1], 1), life[i][0]]
    elif i in ulife: r['life'] = [round(ulife[i], 1), ly]
    if r: land[i] = r
rate = bank('PA.NUS.FCRF')['EMU']                 # euros for one US dollar, the average for the year
world = {'euro': [round(rate[1], 6), rate[0]], 'income': [round(inc['WLD'][1]), inc['WLD'][0]], 'people': [round(pop['WLD'][1]), pop['WLD'][0]], 'life': [round(life['WLD'][1], 1), life['WLD'][0]]}

# electricity: water, wind, sun, other renewable (plants, waste, underground heat), nuclear, coal, gas, oil, as shares of all that a country generates
latest = {}
for r in csv.DictReader(open(get('share-elec-by-source.csv', 'https://ourworldindata.org/grapher/share-elec-by-source.csv?csvType=full&useColumnShortNames=true'))):
    k, y = {'OWID_KOS': 'UNK', 'OWID_WRL': 'WLD'}.get(r['code'], r['code']), int(r['year']); g = lambda *n: sum(float(r[f'{c}_share_of_electricity__pct'] or 0) for c in n)
    m = [g('hydro'), g('wind'), g('solar'), g('bioenergy', 'other_renewables_excluding_bioenergy'), g('nuclear'), g('coal'), g('gas'), g('oil')]
    if y >= OLDEST and 98 < sum(m) < 102 and y > latest.get(k, (0,))[0]: latest[k] = (y, m)
for k, (y, m) in latest.items():
    if k in ids: land.setdefault(k, {}).update(energy=[round(sum(m[:4]), 1), y], mix=[round(v, 1) for v in m])
y, m = latest['WLD']; world['energy'] = [round(sum(m[:4]), 1), y]; world['mix'] = [round(v, 1) for v in m]

make = {}
for key, src in dict(wheat='wheat-production', rice='rice-production', maize='maize-production', potatoes='potato-production', bananas='banana-production', oranges='orange-production', cocoa='cocoa-bean-production', coffee='coffee-bean-production', sugar='sugar-cane-production', milk='milk-production-tonnes', fish='fish-seafood-production', oil='oil-production-by-country', gas='gas-production-by-country', coal='coal-production-by-country').items():
    y, v = owid(src); make[key] = [y, v.get('WLD'), {k: x for k, x in v.items() if k in ids and x > 0}]
manf = bank('NV.IND.MANF.CD'); y = manf['WLD'][0]
make['factory'] = [y, manf['WLD'][1], {k: v for k, (_, v) in manf.items() if k in ids}]
for k, (y, w, v) in make.items():
    assert w and sum(v.values()) < w * 1.03, (k, w, sum(v.values()))
    make[k] = {'year': y, 'share': {i: round(100 * x / w, 2) for i, x in sorted(v.items(), key=lambda t: -t[1]) if x / w >= .00005}}

# ---- layers, in the atlas's own projection (see tools/build-map.mjs) ----
def project(lon, lat):
    l, p = np.radians(lon - 11), np.radians(lat); q = p * p; r = q * q
    return 40000 * l * (.8707 - .131979 * q + r * (-.013791 + r * (.003971 * q - .001529 * r))), -40000 * p * (1.007226 + q * (.015085 + r * (-.044475 + .028874 * q - .005916 * r)))
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
load = lambda n: json.load(open(get(n + '.geojson', NE + n + '.geojson')))['features']
def thin(pts, tol):                             # Douglas-Peucker
    if len(pts) < 3: return pts
    a, b = np.array(pts[0]), np.array(pts[-1]); P = np.array(pts[1:-1]); d = b - a; n = math.hypot(*d)
    D = np.abs(d[0] * (P[:, 1] - a[1]) - d[1] * (P[:, 0] - a[0])) / n if n else np.hypot(*(P - a).T)
    i = int(D.argmax()); return thin(pts[:i + 2], tol)[:-1] + thin(pts[i + 1:], tol) if D[i] > tol else [pts[0], pts[-1]]
def path(pts, tol, shut=False):
    q = [tuple(int(round(float(v))) for v in project(x, y)) for x, y, *_ in pts]
    if any(abs(a[0] - b[0]) > 40000 for a, b in zip(q, q[1:])): return ''
    q = thin(q[:len(q) // 2 + 1], tol)[:-1] + thin(q[len(q) // 2:], tol) if shut else thin(q, tol)
    if len(q) < (4 if shut else 2): return ''
    s = f'M{q[0][0]} {q[0][1]}l' + ' '.join(f'{b[0] - a[0]} {b[1] - a[1]}' for a, b in zip(q, q[1:])); return s.replace(' -', '-') + ('z' if shut else '')
lines = lambda g: [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']
polys = lambda g: [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
RIVERS = dict(nile=['Nile', 'Bahr el Jebel', 'Albert Nile', 'Victoria Nile', 'El Bahr el Abyad', 'Rosetta Branch', 'Damietta Branch'], amazon=['Amazonas', 'Ucayali', 'Amazon'], mississippi=['Mississippi'], yangtze=['Yangtze', 'Chang Jiang', 'Jinsha', 'Tongtian', 'Tuotuo'], congo=['Congo', 'Lualaba'], danube=['Danube', 'Donau', 'Bratul Chillia', 'Bratul Sulina', 'Borcea'], volga=['Volga'], ganges=['Ganges'], mekong=['Mekong', 'Lancang', 'Za'], murray=['Murray'], niger=['Niger'], zambezi=['Zambezi'], rhine=['Rhine', 'Rhein'], indus=['Indus', 'Shiquan'])
big, small = {k: '' for k in RIVERS}, ''
for f in load('ne_50m_rivers_lake_centerlines'):
    p = f['properties']; k = next((k for k, l in RIVERS.items() if p['name'] in l), None)
    if not f['geometry']: continue
    d = ''.join(path(l, 25 if k else 60) for l in lines(f['geometry']))
    if k: big[k] += d
    elif p['scalerank'] <= 4: small += d
assert all(big.values()), [k for k in big if not big[k]]
lakes = ''.join(path(r, 25, True) for f in load('ne_50m_lakes') if f['properties']['scalerank'] <= 2 for p in polys(f['geometry']) for r in p)
low = lambda f, k: f['properties'].get(k, f['properties'].get(k.upper()))
ranges = ''.join(path(r, 60, True) for f in load('ne_50m_geography_regions_polys') if low(f, 'featurecla') == 'Range/mtn' and low(f, 'scalerank') <= 4 for p in polys(f['geometry']) for r in p[:1])

# ---- climate: the five main groups, warped into the projection, and measured for every country ----
X0, Y0, X1, Y1 = BOX = (-106000, -57500, 104000, 57000); K = 50; w, h = (X1 - X0) // K, (Y1 - Y0) // K
key = [1] * 4 + [2] * 4 + [3] * 9 + [4] * 12 + [5] * 2 + [0]        # A tropical, B dry, C mild, D cold, E polar, sea
lut = np.zeros(256, np.uint8); lut[1:33] = key; src = lut[np.array(Image.open(os.path.join(C, 'koppen.png')))]
ys = Y0 + (np.arange(h) + .5) * K; lats = np.linspace(-90, 90, 20001); Y = project(np.zeros_like(lats), lats)[1]; lat = np.interp(-ys, -Y, lats)
per = project(np.full(h, 12.), lat)[0]; lon = 11 + (X0 + (np.arange(w) + .5) * K)[None, :] / per[:, None]
out = src[np.clip(((90 - lat) / 180 * src.shape[0]).astype(int), 0, src.shape[0] - 1)[:, None], (((lon + 180) % 360) / 360 * src.shape[1]).astype(int) % src.shape[1]]
for _ in range(14):                              # carry each zone a little way out to sea, so no coast is left blank
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): out = np.where(out == 0, np.roll(out, (dy, dx), (0, 1)), out)
COL = [(0, 0, 0, 0), *[tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for c in json.load(open(f'{ROOT}/data/climate-colours.json'))]]
Image.fromarray(np.array(COL, np.uint8)[out], 'RGBA').save(f'{ROOT}/data/climate.webp', lossless=True, method=6)
import shapefile
#        1 rainforest, 2 dry forest, 3 savanna, 4 hot desert, 5 cold desert, 6 Mediterranean, 7 temperate forest, 8 grassland, 9 taiga, 10 tundra, 11 ice
GROUP = {1: 1, 14: 1, 2: 2, 3: 2, 7: 3, 9: 3, 13: 4, 12: 6, 4: 7, 5: 7, 8: 8, 10: 8, 6: 9, 11: 10}
im = Image.new('L', (w, h)); dr = ImageDraw.Draw(im); im2 = np.zeros((h, w), np.uint8); wet = np.zeros((h, w), bool)
shp = shapefile.Reader(os.path.join(C, 'Ecoregions2017'), encoding='latin1')
for sr in shp.iterShapeRecords():
    b = 11 if sr.record['ECO_NAME'] == 'Rock and Ice' else GROUP[int(sr.record['BIOME_NUM'])]; q = np.array(sr.shape.points); cut = list(sr.shape.parts) + [len(q)]
    ring = [q[i:j] for i, j in zip(cut, cut[1:])]; area = [((r[:-1, 0] * r[1:, 1] - r[1:, 0] * r[:-1, 1]).sum()) for r in ring]
    lay = Image.new('1', (w, h)); ld = ImageDraw.Draw(lay)
    for r, a in sorted(zip(ring, area), key=lambda t: -abs(t[1])):          # outlines run clockwise, holes the other way
        for shift in ((0,) if r[:, 0].min() > -169 else (0, 360)):           # the map is cut at 169 degrees west
            lon_ = r[:, 0] + shift
            if lon_.max() < -169 or lon_.min() > 191: continue
            x, y = project(np.clip(lon_, -169, 191), np.clip(r[:, 1], -90, 90)); ld.polygon([(float(u), float(v)) for u, v in zip((x - X0) / K, (y - Y0) / K)], fill=1 if a < 0 else 0)
    lay = np.array(lay); im2 = np.where(lay, b, im2).astype(np.uint8); wet = np.where(lay, int(sr.record['BIOME_NUM']) == 9, wet)
im2 = np.where(wet, np.where(np.abs(lat)[:, None] < 23.5, 3, 8), im2).astype(np.uint8)   # wetlands count as savanna only in the tropics
cold = np.isin(np.where(np.arange(256) < 33, np.arange(256), 0)[np.array(Image.open(os.path.join(C, 'koppen.png')))][np.clip(((90 - lat) / 180 * src.shape[0]).astype(int), 0, src.shape[0] - 1)[:, None], (((lon + 180) % 360) / 360 * src.shape[1]).astype(int) % src.shape[1]], [6, 8, *range(13, 32)])
im2 = np.where((im2 == 4) & cold, 5, im2).astype(np.uint8)
for _ in range(30):
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): im2 = np.where(im2 == 0, np.roll(im2, (dy, dx), (0, 1)), im2)
COLB = [(0, 0, 0, 0), *[tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for c in json.load(open(f'{ROOT}/data/biome-colours.json'))]]
Image.fromarray(np.array(COLB, np.uint8)[im2], 'RGBA').save(f'{ROOT}/data/biomes.webp', lossless=True, method=6)
QYEARS = (2000, 2025); quakes = []               # in two parts, because the catalogue sends at most 20,000 rows at a time
for n, (a, b) in enumerate(((QYEARS[0], 2013), (2013, QYEARS[1] + 1)), 1):
    f = get(f'quakes-{n}.csv', f'https://earthquake.usgs.gov/fdsnws/event/1/query?format=csv&orderby=time-asc&starttime={a}-01-01&endtime={b}-01-01&minmagnitude=6')
    quakes += [(float(r['longitude']), float(r['latitude']), float(r['mag']), int(r['time'][:4])) for r in csv.DictReader(open(f)) if r['type'] == 'earthquake']
quakes.sort(key=lambda q: q[2]); Q = np.array(quakes); qlon = np.where(Q[:, 0] < -169, Q[:, 0] + 360, Q[:, 0]); qx, qy = project(qlon, Q[:, 1])
ball = lambda lo, la: np.stack([np.cos(np.radians(la)) * np.cos(np.radians(lo)), np.cos(np.radians(la)) * np.sin(np.radians(lo)), np.sin(np.radians(la))], -1)
qball = ball(Q[:, 0], Q[:, 1]); NEAR = 2 * math.sin(100 / 6371 / 2)   # "in or near" a country means within 100 km of its land
def shaken(m, x0, y0, k):
    e = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)); yy, xx = np.nonzero(e); py = yy * k + y0; la = np.interp(-py, -Y, lats); edge = ball(11 + (xx * k + x0) / np.interp(py, ys, per), la)
    near = np.zeros(len(Q), bool)
    for i in range(0, len(edge), 500): near |= (((qball[:, None] - edge[None, i:i + 500]) ** 2).sum(-1) < NEAR ** 2).any(1)
    ix, iy = ((qx - x0) / k).astype(int), ((qy - y0) / k).astype(int); ok = (qx >= x0) & (qy >= y0) & (ix < m.shape[1]) & (iy < m.shape[0]); near[ok] |= m[iy[ok], ix[ok]]
    i = np.nonzero(near)[0]; return [len(i), quakes[i[-1]][2], quakes[i[-1]][3]] if len(i) else [0]
size = {}                                        # how much of each biome every country holds
def rings(d):
    for part in re.findall(r'M([^z]*)z', d):
        a, b = part.split('l'); n = np.array([int(v) for v in re.findall(r'-?\d+', a + ' ' + b)]).reshape(-1, 2); yield np.cumsum(n, 0)
for p in places:
    x0, y0, x1, y1 = p['full']; k = min(K, max(2, (max(x1 - x0, y1 - y0)) / 400)); im = Image.new('1', (int((x1 - x0) / k) + 2, int((y1 - y0) / k) + 2)); dr = ImageDraw.Draw(im)
    for r in rings(p['hi']): dr.polygon([((x - x0) / k, (y - y0) / k) for x, y in r], fill=1)
    if p['real']: land.setdefault(p['id'], {})['quakes'] = shaken(np.array(im), x0, y0, k)
    yy, xx = np.nonzero(np.array(im)); gx, gy = ((xx * k + x0 - X0) / K).astype(int), ((yy * k + y0 - Y0) / K).astype(int); ok = (gx >= 0) & (gx < w) & (gy >= 0) & (gy < h)
    n = np.bincount(out[gy[ok], gx[ok]], minlength=6)[1:]
    if n.sum(): land.setdefault(p['id'], {})['climate'] = [int(round(v)) for v in 100 * n / n.sum()]
    n = np.bincount(im2[gy[ok], gx[ok]], minlength=12)[1:]
    if n.sum(): land.setdefault(p['id'], {})['biomes'] = [int(round(v)) for v in 100 * n / n.sum()]; size[p['id']] = n * k * k
total = sum(size.values()); print('biomes', [int(round(v)) for v in 100 * total / total.sum()])
where = [[i for i, v in sorted(size.items(), key=lambda t: -t[1][b])[:6] if v[b] / total[b] > .01] for b in range(11)]; print(where)

json.dump({'land': land, 'world': world, 'make': make, 'rivers': big, 'streams': small, 'lakes': lakes, 'ranges': ranges, 'climateBox': BOX, 'quakes': [int(round(v)) for x, y, q in zip(qx, qy, quakes) for v in (x, y, q[2] * 10)], 'biomes': {'share': [int(round(v)) for v in 100 * total / total.sum()], 'where': where}}, open(f'{ROOT}/data/upper.json', 'w'), ensure_ascii=False, separators=(',', ':'))
real = [p['id'] for p in places if p['real']]
bands = re.search(r'income: \{.*?bands: (\[\[.*?\]\])', open(f'{ROOT}/js/upper.js').read(), re.S).group(1)
for d, e in re.findall(r', (\d+), (\d+)\]', bands):   # the groups must hold the same countries in dollars and in euros, also after rounding
    d, e = int(d), int(e)
    for i, r in land.items():
        v = r.get('income', [0])[0]
        if len({sig(v, 3) >= d, v >= d, v * rate[1] >= e, sig(v * rate[1], 3) >= e}) > 1: print('CHECK the income groups in js/upper.js:', i, 'changes group at', d, e)
print('electricity', world['energy'], world['mix'], {i: (land[i]['energy'], land[i]['mix']) for i in ('CYP', 'ISL', 'NOR', 'GBR', 'KEN')})
for k in ('income', 'people', 'life', 'energy', 'climate', 'biomes', 'quakes'): print(k, 'no data for', [i for i in real if k not in land.get(i, {})])
for i in ('CYP', 'EGY', 'KEN', 'GBR', 'RUS', 'BRA', 'IND'): print(i, land[i])
print(len(quakes), 'earthquakes', {i: land[i]['quakes'] for i in ('CYP', 'JPN', 'GBR', 'IDN', 'NPL', 'NZL', 'CHL', 'TUR', 'HTI', 'KEN', 'USA', 'FJI', 'MLT', 'GRC')})
for k, v in make.items(): print(k, v['year'], list(v['share'].items())[:4])
print(world, {k: len(v) for k, v in big.items()}, len(small), len(lakes), len(ranges), os.path.getsize(f'{ROOT}/data/upper.json') // 1024, 'KB', os.path.getsize(f'{ROOT}/data/climate.webp') // 1024, 'KB')
