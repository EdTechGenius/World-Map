"""Builds data/tectonics.json: the plates, their edges and how they move, for years 4 to 6.

Usage: python3 tools/build-tectonics.py CACHE_FOLDER      (needs numpy, scipy, shapely and Pillow; reads CACHE_FOLDER/tectonics)

  plates.kml                 the edges: Peter Bird, 2003, "An updated digital model of plate boundaries" (PB2002). From the pyrocko package on PyPI
  GSRM_plate_outlines.gmt    which plate is where, and
  NNR_GSRMv2.1.csv           how fast each one turns: Kreemer, Blewitt and Klein, 2014, GSRM v2.1. Both from the platemotion package on PyPI
  data.json                  OpenStreetMap volcanoes, used only to check the positions typed in js/upper.js (@worldwideview/wwv-plugin-volcanoes on npm)

Every edge is sorted by calculating how the two plates move there: apart, together or past each other. The small plates are joined to
their big neighbours, but keep their own speed in the calculation. Four things are set by hand, because the model cannot say them:
where two continents collide, the edges of the Anatolian Plate, the East African Rift, and two wide, unclear edges ("wide", drawn as dashes).
"""
import collections, csv, json, math, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); C = os.path.join(sys.argv[1], 'tectonics')
JOIN = dict(BG='NA', OK='NA', GV='CA', PR='CA', PM='CA', BC='PA', RI='CO', EA='NZ', JZ='NZ', GP='NZ', AS='EU', AM='EU', YA='EU', ON='EU', SK='EU', SU='EU', BU='EU', ST='EU', MA='PS', CL='PA', NB='PA', SB='AU', WL='AU', SS='AU', TO='AU', NI='AU', CP='AU', SL='AN', SW='SC', SI='AF', DA='AF', VI='AF', RO='SO', LW='SO')
HAND = [(-178.9, -31.5, 'AU'), (-74.9, 6.9, 'SA'), (-65.1, -17.3, 'SA'), (132.6, -5, 'EU'), (171.1, -17.6, 'PA'), (36.5, 38.6, 'AT'), (128.6, -1.2, 'AU'), (92.3, 9.4, 'EU'), (144.8, -6.9, 'AU'), (122.5, -1.1, 'EU'), (121.5, -8.6, 'EU'), (24, 37, 'EU'), (128.3, 27.2, 'EU'), (-77.6, 9.1, 'CA'), (175.3, -15.1, 'PA'), (174, -19.1, 'PA'), (137.3, -3.4, 'AU'), (-178.9, -15, 'PA')]
TINT = dict(PA='#7fb2d9', NA='#e8a15c', SA='#9bbf6a', EU='#d9b84a', AF='#d98a72', SO='#e9b7a0', AU='#b493c8', AN='#c9d6dd', IN='#7cc0a4', NZ='#e58fa5', CO='#8f9fd6', CA='#7fc7c9', AR='#c7a27a', PS='#e6cf7a', SC='#a9a7d9', JF='#b8d17e', AT='#c96f9a')

pole = {}
for r in csv.DictReader(open(f'{C}/NNR_GSRMv2.1.csv', encoding='utf-8-sig')):
    v = list(r.values()); pole[r['Ab'].strip()] = tuple(map(float, v[2:5]))
ball = lambda lo, la: np.array([math.cos(math.radians(la)) * math.cos(math.radians(lo)), math.cos(math.radians(la)) * math.sin(math.radians(lo)), math.sin(math.radians(la))])
def velocity(p, lo, la):                         # mm a year, to the east and to the north
    a, b, w = pole[p]; v = np.cross(ball(b, a) * math.radians(w) * 6371, ball(lo, la)); l, f = math.radians(lo), math.radians(la)
    return np.array([-math.sin(l) * v[0] + math.cos(l) * v[1], -math.sin(f) * math.cos(l) * v[0] - math.sin(f) * math.sin(l) * v[1] + math.cos(f) * v[2]])
def unwrap(P):
    o = [P[0]]
    for x, y in P[1:]: o.append((x + 360 * round((o[-1][0] - x) / 360), y))
    return o
R = 10; W, H = 360 * R, 180 * R
row, col = lambda y: min(H - 1, max(0, int((90 - y) * R))), lambda x: int(((x + 180) % 360) * R) % W

# ---- which plate of the movement model is where ----
outline = {}; cur = None
for l in open(f'{C}/GSRM_plate_outlines.gmt'):
    if l[0] == '>': cur = l[1:].strip(); outline[cur] = []; continue
    a = l.split()
    if len(a) > 1: outline[cur].append((float(a[0]), float(a[1])))
codes = sorted(outline); model = np.zeros((H, W), np.uint8); area = {}
for k in codes:
    P = unwrap(outline[k]); im = Image.new('1', (W, H)); d = ImageDraw.Draw(im)
    if abs(P[-1][0] - P[0][0]) > 180: P += [(P[-1][0], -90 if k == 'AN' else 90), (P[0][0], -90 if k == 'AN' else 90)]
    for s in (-720, -360, 0, 360, 720): d.polygon([((x + s + 180) * R, (90 - y) * R) for x, y in P], fill=1)
    area[k] = np.array(im)
for k in sorted(codes, key=lambda k: -area[k].sum()): model[area[k]] = codes.index(k) + 1

# ---- the whole world cut along Bird's edges, and each piece matched to its plate ----
edges = [unwrap([tuple(map(float, c.split(',')[:2])) for c in t.split()]) for t in re.findall(r'<LineString>\s*<coordinates>([^<]*)<', open(f'{C}/plates.kml').read())]
wall = Image.new('1', (W, H)); d = ImageDraw.Draw(wall)
for P in edges:
    for s in (-360, 0, 360):
        q = [((x + s + 180) * R, (90 - y) * R) for x, y in P]; d.line(q, fill=1, width=4)
        for x, y in (q[0], q[-1]): d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=1)
piece, n = ndimage.label(~np.array(wall)); same = list(range(n + 1))
def top(a):
    while same[a] != a: a = same[a]
    return a
for y in range(H):
    if piece[y, 0] and piece[y, -1]: same[top(piece[y, 0])] = top(piece[y, -1])
piece = np.array([top(i) for i in range(n + 1)])[piece]; close = ndimage.distance_transform_edt(piece == 0, return_distances=False, return_indices=True); name = {}
for x, y, k in HAND: name[piece[close[0][row(y), col(x)], close[1][row(y), col(x)]]] = k
for i in np.unique(piece):
    if i == 0 or i in name: continue
    c = np.bincount(model[piece == i], minlength=len(codes) + 1); c[0] = 0
    if c.sum(): k = codes[c.argmax() - 1]; name[i] = JOIN.get(k, k)
names = sorted(set(name.values())); lut = np.zeros(piece.max() + 1, np.uint8)
for i, k in name.items(): lut[i] = names.index(k) + 1
P = lut[piece]; P = np.concatenate([P[:, -200:], P, P[:, :200]], 1); P = P[tuple(ndimage.distance_transform_edt(P == 0, return_distances=False, return_indices=True))][:, 200:-200]
at = lambda x, y: names[P[row(y), col(x)] - 1]
def moving(big, x, y):                           # the small plate that is really there, if the model has it
    v = model[row(y), col(x)]; c = codes[v - 1] if v else None
    return velocity(c if c and JOIN.get(c, c) == big else 'EU' if big == 'AT' else big, x, y)

# ---- how the plates move at every edge ----
def kind(p, x, y, o, t):
    if p in (('AT', 'EU'), ('AR', 'AT')): return 'slide'
    if p == ('AF', 'AT'): return 'under'
    if p == ('AU', 'IN') and x < 93: return 'wide'
    if p == ('AF', 'SO'): return 'open' if y > -22 else 'wide'
    if abs(o) < .45 * t: return 'slide'
    if o > 0: return 'open'
    return 'crash' if p == ('AR', 'EU') or (p == ('EU', 'IN') and y > 21) or p == ('EU', 'NA') or (p == ('AF', 'EU') and x < 12.5) else 'under'
runs = []
for r in edges:
    X = []
    for a, b in zip(r, r[1:]):                   # a point about every 20 km
        c = math.cos(math.radians(a[1])); n = max(1, int(math.hypot((b[0] - a[0]) * c, b[1] - a[1]) * 111 / 20)); X += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    X.append(r[-1]); rec = []
    for i, (x, y) in enumerate(X):
        def across(m): a, b = X[max(0, i - m)], X[min(len(X) - 1, i + m)]; c = max(.05, math.cos(math.radians(y))); t = np.array([(b[0] - a[0]) * c, b[1] - a[1]]); t /= np.linalg.norm(t) + 1e-9; return np.array([-t[1], t[0]]), t, c
        m, _, c = across(1); A, B = at(x + m[0] * .45 / c, y + m[1] * .45), at(x - m[0] * .45 / c, y - m[1] * .45)
        q, t, c = across(8); v = moving(A, x + q[0] / c, y + q[1]) - moving(B, x - q[0] / c, y - q[1]); rec.append((tuple(sorted((A, B))), float(v @ q), float(v @ t), float(np.linalg.norm(v))))
    k = []
    for i, (p, *_), (x, y) in zip(range(len(X)), rec, X):
        if p[0] == p[1]: k.append(None); continue
        w = [q for q in rec[max(0, i - 7):i + 8] if q[0] == p]; k.append(kind(p, (x + 180) % 360 - 180, y, sum(q[1] for q in w) / len(w), abs(sum(q[2] for q in w) / len(w))))
    for _ in range(3):                           # pieces under about 160 km take the kind of a longer neighbour
        cut = [0] + [i for i in range(1, len(k)) if k[i] != k[i - 1]] + [len(k)]
        for a, b in zip(cut, cut[1:]):
            if b - a < 8 and len(k) - (b - a) >= 8:
                l, u = (k[a - 1] if a else None), (k[b] if b < len(k) else None); z = l or u
                if z: k[a:b] = [z] * (b - a)
    runs.append((X, rec, k))

# ---- write it in the atlas's projection ----
def project(lon, lat):
    l, p = np.radians(np.asarray(lon) - 11), np.radians(lat); q = p * p; r = q * q
    return 40000 * l * (.8707 - .131979 * q + r * (-.013791 + r * (.003971 * q - .001529 * r))), -40000 * p * (1.007226 + q * (.015085 + r * (-.044475 + .028874 * q - .005916 * r)))
east = lambda x: (x + 169) % 360 - 169           # the map is cut at 169 degrees west
def thin(pts, tol):
    if len(pts) < 3: return pts
    a, b = np.array(pts[0]), np.array(pts[-1]); Q = np.array(pts[1:-1]); d = b - a; n = math.hypot(*d); D = np.abs(d[0] * (Q[:, 1] - a[1]) - d[1] * (Q[:, 0] - a[0])) / n if n else np.hypot(*(Q - a).T)
    i = int(D.argmax()); return thin(pts[:i + 2], tol)[:-1] + thin(pts[i + 1:], tol) if D[i] > tol else [pts[0], pts[-1]]
paths = collections.defaultdict(str); signs = []; fast = collections.defaultdict(list)
for X, rec, k in runs:
    i = 0
    while i < len(X) - 1:
        j = i
        while j < len(X) - 1 and k[j] == k[i] and abs(east(X[j + 1][0]) - east(X[j][0])) < 180: j += 1
        if j == i: i += 1; continue
        if k[i]:
            for side in (-360, 360):             # the bit of sea past the cut, at both sides of the map
                q = [tuple(int(round(float(v))) for v in project(east(x) + side, y)) for x, y in X[i:j + 1]]
                if any(-107000 < v[0] < 105000 for v in q): q = thin(q, 40); paths[k[i]] += (f'M{q[0][0]} {q[0][1]}l' + ' '.join(f'{b[0] - a[0]} {b[1] - a[1]}' for a, b in zip(q, q[1:]))).replace(' -', '-')
            q = [tuple(int(round(float(v))) for v in project(east(x), y)) for x, y in X[i:j + 1]]; q = thin(q, 40)
            paths[k[i]] += (f'M{q[0][0]} {q[0][1]}l' + ' '.join(f'{b[0] - a[0]} {b[1] - a[1]}' for a, b in zip(q, q[1:]))).replace(' -', '-')
            m = (i + j) // 2; fast['-'.join(rec[m][0])] += [r[3] for r in rec[i:j]]
            for m in ([m] if j - i > 24 else []) + ([i + (j - i) // 5, j - (j - i) // 5] if j - i > 130 else []):   # a pair of arrows for each long stretch
                a, b = (project(east(X[v][0]), X[v][1]) for v in (max(i, m - 9), min(j, m + 9))); x, y = project(east(X[m][0]), X[m][1])
                if k[i] != 'wide' and all(math.hypot(x - s[0], y - s[1]) > 4200 for s in signs): signs.append([int(x), int(y), round(math.atan2(b[1] - a[1], b[0] - a[0]), 2), k[i], 1 if rec[m][2] > 0 else -1])
        i = j
arrows = []; lots = {}
for lo in range(-160, 191, 20):
    for la in range(-64, 78, 16):
        k = at(lo, la)
        if all(at(lo + a, la + b) == k for a in (-5, 5) for b in (-5, 5)): arrows.append((lo, la, k))
have = {a[2] for a in arrows}
for lo, la, k in [(-104, 8, 'CO'), (-90, 8, 'CO'), (-68, 15, 'CA'), (45, 24, 'AR'), (134, 18, 'PS'), (-45, -57, 'SC'), (78, 20, 'IN'), (50, 2, 'SO')]:
    if k not in have and at(lo, la) == k: arrows.append((lo, la, k))
moves = []
for lo, la, k in arrows:
    if k == 'AT': continue
    v = moving(k, lo, la); s = float(np.linalg.norm(v)); x, y = project(east(lo), la); step = 2; x2, y2 = project(east(lo) + v[0] / s * step / math.cos(math.radians(la)), la + v[1] / s * step); moves.append([int(x), int(y), round(math.atan2(y2 - y, x2 - x), 2), round(s), k])
yy = np.arange(H); area = {k: float(((P == i + 1) * np.cos(np.radians(90 - (yy + .5) / R))[:, None]).sum()) for i, k in enumerate(names)}; whole = sum(area.values())
def mean(k):
    yy, xx = np.nonzero(P == names.index(k) + 1); s = np.random.default_rng(1).choice(len(yy), 400); w = np.cos(np.radians(90 - yy[s] / R)); return float((np.array([np.linalg.norm(velocity('EU' if k == 'AT' else k, x / R - 180, 90 - y / R)) for x, y in zip(xx[s], yy[s])]) * w).sum() / w.sum())
info = {k: [round(510 * area[k] / whole, 1), None if k == 'AT' else round(mean(k) / 10, 1)] for k in names}     # million square km, cm a year

# ---- the plates as shapes: the map's own rectangle cut along every edge, and the pieces that belong together joined ----
from shapely.geometry import LineString, Polygon, box
from shapely.ops import polygonize, unary_union
BOX = (-106000, -57500, 104000, 57000); frame = box(*BOX); lats = np.linspace(-90, 90, 20001); Y = project(np.zeros_like(lats), lats)[1]
def where(x, y):
    la = float(np.interp(-y, -Y, lats)); return at(11 + x / float(project(12., la)[0]), la)
cuts = [frame.exterior]
for r in edges:
    for s in (-720, -360, 0, 360, 720):
        q = [tuple(map(float, project(x + s, y))) for x, y in r]
        if max(x for x, _ in q) > BOX[0] and min(x for x, _ in q) < BOX[2] and len(q) > 1: cuts.append(LineString(q))
net = unary_union(cuts); ends = collections.Counter(c for l in net.geoms for c in (l.coords[0], l.coords[-1])); loose = [c for c, n in ends.items() if n == 1 and frame.contains(LineString([c, (c[0] + 1, c[1])]))]
ties = []                                        # close the small gaps that rounding leaves between two edges
for c in loose:
    o = min((LineString([c, e]) for e in ends if e != c), key=lambda l: l.length)
    if o.length < 900: ties.append(o)
lots = collections.defaultdict(list)
for f in polygonize(unary_union([net, *ties])):
    c = f.representative_point(); lots[where(c.x, c.y)].append(f)
def ring(q):
    q = [tuple(int(round(v)) for v in c) for c in q]; return (f'M{q[0][0]} {q[0][1]}l' + ' '.join(f'{b[0] - a[0]} {b[1] - a[1]}' for a, b in zip(q, q[1:]))).replace(' -', '-') + 'z'
shape = {}
for k, l in lots.items():
    u = unary_union([f.buffer(1) for f in l]).simplify(25); shape[k] = ''.join(ring(r.coords) for g in getattr(u, 'geoms', [u]) for r in (g.exterior, *g.interiors) if Polygon(r).area > 2e5)
print('loose ends', len(loose), 'tied', len(ties), 'covered', round(sum(f.area for l in lots.values() for f in l) / frame.area, 4))

# ---- the plates under every country, biggest share first ----
under = {}
for p in json.load(open(f'{ROOT}/data/map.json')):
    if not p['real']: continue
    x0, y0, x1, y1 = p['full']; z = max(2, max(x1 - x0, y1 - y0) / 220); im = Image.new('1', (int((x1 - x0) / z) + 2, int((y1 - y0) / z) + 2)); d = ImageDraw.Draw(im)
    for part in re.findall(r'M([^z]*)z', p['hi']):
        a, b = part.split('l'); q = np.cumsum(np.array([int(v) for v in re.findall(r'-?\d+', a + ' ' + b)]).reshape(-1, 2), 0); d.polygon([((x - x0) / z, (y - y0) / z) for x, y in q], fill=1)
    yy, xx = np.nonzero(np.array(im)); la = np.interp(-(yy * z + y0), -Y, lats); lo = 11 + (xx * z + x0) / project(np.full(len(la), 12.), la)[0]
    c = np.bincount(P[np.clip(((90 - la) * R).astype(int), 0, H - 1), (((lo + 180) % 360) * R).astype(int) % W], minlength=len(names) + 1); under[p['id']] = [names[i - 1] for i in np.argsort(-c) if c[i] / max(1, c.sum()) > .04]
json.dump({'edges': paths, 'signs': signs, 'moves': moves, 'plates': info, 'tints': {k: TINT[k] for k in names}, 'shapes': shape, 'under': under}, open(f'{ROOT}/data/tectonics.json', 'w'), separators=(',', ':'))
print(info); print({k: round(float(np.mean(v)) / 10, 1) for k, v in fast.items()}); print({k: len(v) for k, v in paths.items()}, len(signs), 'signs', len(moves), 'arrows', os.path.getsize(f'{ROOT}/data/tectonics.json') // 1024, 'KB')
print('plate under', {n: at(*q) for n, q in dict(Nicosia=(33.4, 35.2), Paphos=(32.4, 34.8), Istanbul=(29, 41.2), Ankara=(32.9, 39.9), Athens=(23.7, 38), Tokyo=(139.7, 35.7), LosAngeles=(-118.4, 33.9), Wellington=(174.8, -41.3), Reykjavik=(-21.9, 64.1), Delhi=(77, 28)).items()})
print({i: under[i] for i in ('CYP', 'TUR', 'GRC', 'JPN', 'NZL', 'USA', 'ISL', 'IND', 'KEN', 'IDN', 'GTM', 'RUS', 'ISR', 'LBN', 'GBR')}, [i for i, v in under.items() if not v])
