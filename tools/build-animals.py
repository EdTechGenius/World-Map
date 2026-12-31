"""Cut the map animals out of real Pexels photos and pack them into data/animals.webp + data/animals.json.

  pip install onnxruntime numpy pillow
  python tools/build-animals.py isnet-general-use.onnx FOLDER

The model file comes from https://github.com/danielgatis/rembg/releases (v0.0.0). It only removes
the background: nothing in the animal itself is drawn or changed.
Most animals reuse photos/XXX-animal.jpg. FULL lists other Pexels photos that show the whole animal:
download those (about 1000 px wide) into FOLDER as KEY-ID.jpg, for example CHN-15073098.jpg.
"""
import json, os, sys
import numpy as np, onnxruntime as ort
from PIL import Image, ImageChops, ImageFilter

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FULL = {'CHN': 15073098, 'GRL': 6642081, 'IND': 5107270, 'ISL': 11060491, 'USA': 7824827, 'BRA': 434041, 'WHA': 16159290}
SAME = 'ALB ARE ARG AUS BEL BGR BOL CAN CHE COL CRI CYP CZE DEU DNK DZA ECU EGY ESP EST FIN FRA GBR GTM HRV IDN ITA JPN KAZ KEN KHM LBN LTU MDG MEX MLT MYS NAM NPL PER PHL POL ROU RUS SAU SEN SRB THA TUR URY WSM ZAF'.split()
SIZE, EDGE, WIDE = 230, 5, 2048   # longest side, cream paper edge, sheet width
if len(sys.argv) > 3: FULL, SAME = {'SHIP': 12685010}, []   # add the word ship to the command to make data/ship.webp instead

def photo(k):
    if k not in FULL: return Image.open(f'{HERE}/photos/{k}-animal.jpg').convert('RGB')
    return Image.open(f'{sys.argv[2]}/{k}-{FULL[k]}.jpg').convert('RGB')

def biggest(m):
    """Keep the pieces that are at least a quarter as big as the biggest one, and drop stray specks."""
    s = np.asarray(m.resize((max(1, m.width // 4), max(1, m.height // 4)))) > 128
    lab, sizes = np.zeros(s.shape, int), [0]
    for y, x in zip(*np.nonzero(s)):
        if lab[y, x]: continue
        n, todo, c = len(sizes), [(y, x)], 0; lab[y, x] = n
        while todo:
            j, i = todo.pop(); c += 1
            for q, r in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
                if 0 <= q < s.shape[0] and 0 <= r < s.shape[1] and s[q, r] and not lab[q, r]: lab[q, r] = n; todo.append((q, r))
        sizes.append(c)
    keep = np.isin(lab, [i for i, c in enumerate(sizes) if i and c >= max(sizes) / 4])
    return Image.fromarray((keep * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).resize(m.size)

net = ort.InferenceSession(sys.argv[1])
def cut(k):
    i = photo(k); a = np.asarray(i.resize((1024, 1024), Image.BILINEAR), np.float32) / 255 - .5
    m = net.run(None, {'input_image': a.transpose(2, 0, 1)[None]})[0][0, 0]; m = (m - m.min()) / (m.max() - m.min())
    m = Image.fromarray((np.clip((m - .45) / .4, 0, 1) * 255).astype('uint8')).resize(i.size, Image.LANCZOS)
    m = ImageChops.multiply(m, biggest(m)); b = m.point(lambda v: 255 if v > 128 else 0).getbbox()
    i, m = i.crop(b), m.crop(b); f = SIZE / max(i.size); z = (max(1, round(i.width * f)), max(1, round(i.height * f)))
    i, m = i.resize(z, Image.LANCZOS), m.resize(z, Image.LANCZOS); p = 2 * EDGE + 4; full = (z[0] + 2 * p, z[1] + 2 * p)
    body = Image.new('RGB', full, '#fff8e8'); body.paste(i, (p, p), m)
    edge = Image.new('L', full); edge.paste(m, (p, p))
    edge = edge.filter(ImageFilter.MaxFilter(2 * EDGE + 1)).filter(ImageFilter.GaussianBlur(2.5)).point(lambda v: max(0, min(255, (v - 100) * 5)))
    body.putalpha(edge)
    under = Image.new('RGBA', full, '#17424d'); under.putalpha(ImageChops.offset(edge, 0, 3).filter(ImageFilter.GaussianBlur(3)).point(lambda v: v * .45))
    return Image.alpha_composite(under, body)

if __name__ == '__main__':
    done = sorted(((k, cut(k)) for k in SAME + list(FULL)), key=lambda t: -t[1].height)
    if 'SHIP' in FULL: done[0][1].save(f'{HERE}/data/ship.webp', quality=88, method=6); sys.exit(print('ship', done[0][1].size))
    x = y = row = 0; at = {}
    for k, i in done:
        if x + i.width > WIDE: x, y, row = 0, y + row, 0
        at[k] = [x, y, i.width, i.height]; x += i.width; row = max(row, i.height)
    sheet = Image.new('RGBA', (WIDE, y + row))
    for k, i in done: sheet.paste(i, at[k][:2])
    sheet.save(f'{HERE}/data/animals.webp', quality=84, method=6)
    json.dump(at, open(f'{HERE}/data/animals.json', 'w'), separators=(',', ':'))
    print(len(at), 'animals', sheet.size, os.path.getsize(f'{HERE}/data/animals.webp') // 1024, 'KB')
