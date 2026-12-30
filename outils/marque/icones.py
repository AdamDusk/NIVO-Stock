# Les icônes d'IRBAH : python3 outils/marque/icones.py
# Refait le visuel d'origine (irbah.png, 1254 px) en 4096 px, puis chaque taille à partir de là.
# Rien n'est agrandi bêtement : le symbole vient de son tracé (#sym dans index.html), l'horizon est déroulé, lissé, puis reposé sur sa courbe.
# Le téléphone arrondit lui-même les coins : l'image va donc jusqu'au bord, sans le liseré du visuel.
import os
import re
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ici = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(ici, '..', '..'); N = 4096
src = np.asarray(Image.open(os.path.join(ici, 'irbah.png')).convert('RGB')).astype(np.float32); H = src.shape[0]
CX, CY, C, RAY = 625., 630.5, 571., 330.                # la tuile sur le visuel : centre, demi-côté, rayon
X0, Y0, COTE = CX - C, CY - C, 2 * C; k = N / COTE
Y, X = np.mgrid[0:H, 0:H].astype(np.float32)


def gauss(im, s):
    n = int(3 * s) + 1; g = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * s * s)); g /= g.sum()
    for ax in (0, 1):
        im = np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, 'edge'), g, 'valid'), ax, im)
    return im.astype(np.float32)


def bez(p, n=60):
    t = np.linspace(0, 1, n)[:, None]; return (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]


def formes():
    d = re.search(r'<symbol id="sym"[^>]*><path d="([^"]+)"', open(os.path.join(R, 'index.html'), encoding='utf-8').read())[1]
    for f in d.split('Z')[:-1]:
        P = []; cur = None
        for op, v in re.findall(r'([MLC])([^MLC]+)', f):
            p = np.array([float(x) for x in v.split()]).reshape(-1, 2)
            if op == 'C': P.append(bez(np.vstack([cur, p])))
            else: P.append(p)
            cur = p[-1]
        yield np.concatenate(P) * 10 + ORIGINE


def masque(P, cote, e, ox, oy):
    z = 3 if cote == N else 8; im = Image.new('L', (cote * z, cote * z))
    ImageDraw.Draw(im).polygon([((x - ox) * e * z, (y - oy) * e * z) for x, y in P], fill=255)
    return np.asarray(im.resize((cote, cote), Image.BOX)).astype(np.float32) / 255


g = src.mean(2); blanc = g[380:835, 335:920] > 128; ORIGINE = np.array([344.070, 391.620])   # le coin du tracé sur le visuel
F = list(formes()); pris = np.zeros((H, H), np.float32)
for P in F: pris = np.maximum(pris, masque(P, H, 1, -.5, -.5))

# 1. le fond : le visuel sans le symbole ni le liseré, les trous comblés par leur voisinage
q = lambda v: np.abs(v) - (C - RAY)
bord = RAY - (np.hypot(np.maximum(q(X - CX), 0), np.maximum(q(Y - CY), 0)) + np.minimum(np.maximum(q(X - CX), q(Y - CY)), 0))
garde = ((gauss(pris, 3) < .004) & (bord > 26)).astype(np.float32); fond = np.zeros_like(src)
poids = [(s, gauss(garde, s)) for s in (6, 24, 90)]
for c in range(3):
    im = src[..., c]; r = None
    for s, w in poids[::-1]:
        v = gauss(im * garde, s) / np.maximum(w, 1e-4); a = np.clip(w * 4, 0, 1); r = v if r is None else r * (1 - a) + v * a
    a = gauss(garde, 3); a = np.clip((a - .5) * 2, 0, 1); fond[..., c] = im * a + r * (1 - a)
# loin de l'horizon : un noir uni, à peine éclairé en haut à gauche comme sur le visuel (sinon l'ancien coin arrondi resterait en fantôme)
doux = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))
nuit = 5 + 9 * doux(1 - np.hypot(X - X0, Y - Y0) / 900); pres = (doux((bord - 22) / 80) * doux((Y - 700) / 150))[..., None]
fond = np.maximum(fond, nuit[..., None]) * pres + (nuit[..., None] + np.array([0, 0, .8], np.float32)) * (1 - pres); fond = fond.astype(np.float32)

# 2. l'horizon : sa crête, colonne par colonne, puis une courbe
xs = np.arange(170, 1081); cr = []
for x in xs:
    col = np.convolve(g[840:1040, x], [.25, .5, .25], 'same'); i = int(np.argmax(col[2:-2])) + 2; a, b, d = col[i - 1:i + 2]; cr.append(840 + i + .5 * (a - d) / (a - 2 * b + d))
t = (xs - CX) / 500; ok = np.ones(len(xs), bool)
for _ in range(6): pol = np.polyfit(t[ok], np.array(cr)[ok], 6); e = np.array(cr) - np.polyval(pol, t); ok = np.abs(e) < max(.6, 2.5 * np.std(e[ok]))
print('horizon : écart à la courbe', round(float(np.std(e[ok])), 2), 'px')
crete = lambda x: np.polyval(pol, (np.clip(x, 90, 1160) - CX) / 500)
PAS = .25; V = np.arange(-90, 90 + PAS, PAS); colX = np.arange(H); der = []
for c in range(3):
    yy = crete(colX)[None] + V[:, None]; i = np.clip(np.floor(yy).astype(int), 1, H - 3); f = yy - i; im = fond[..., c]; p = [im[i + j, colX[None]] for j in (-1, 0, 1, 2)]
    m = p[1] + .5 * f * (p[2] - p[0] + f * (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3] + f * (3 * (p[1] - p[2]) + p[3] - p[0])))   # interpolation cubique
    n = 24; gx = np.exp(-np.arange(-n, n + 1) ** 2 / (2 * 8. ** 2)); gx /= gx.sum(); der.append(np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, 'edge'), gx, 'valid'), 1, m).astype(np.float32))

# 3. tout reposer en 4096
sx = X0 + (np.arange(N) + .5) / k - .5; sy = Y0 + (np.arange(N) + .5) / k - .5; v = (sy[:, None] - crete(sx)[None]).astype(np.float32)
w = np.clip((80 - np.abs(v)) / 40, 0, 1); w = w * w * (3 - 2 * w); fi = np.clip((v + 90) / PAS, 0, len(V) - 1.001); iv = fi.astype(np.int32); fv = fi - iv; ix = np.clip(np.floor(sx).astype(int), 0, H - 2); fx = (sx - ix).astype(np.float32)[None]
sym = [masque(P, N, k, X0 - .5, Y0 - .5) for P in F]; sortie = np.zeros((N, N, 3), np.uint8); bruit = np.random.default_rng(1).random((N, N), np.float32)
for c in range(3):
    b = np.asarray(Image.fromarray(gauss(fond[..., c], 2.5), 'F').resize((N, N), Image.BICUBIC, box=(X0, Y0, X0 + COTE, Y0 + COTE))); D = der[c]
    h = (D[iv, ix[None]] * (1 - fv) + D[iv + 1, ix[None]] * fv) * (1 - fx) + (D[iv, ix[None] + 1] * (1 - fv) + D[iv + 1, ix[None] + 1] * fv) * fx; o = b * (1 - w) + h * w
    for P, m in zip(F, sym):   # le dégradé du symbole, lissé
        dans = masque(P, H, 1, -.5, -.5) > .99; dans = gauss(dans.astype(np.float32), 2) > .97; T = lambda x, y: np.stack([np.ones_like(x), x, y, x * x, x * y, y * y, x ** 3, x * x * y, x * y * y, y ** 3], -1)
        xn, yn = (X[dans] - CX) / 300, (Y[dans] - CY) / 300; co = np.linalg.lstsq(T(xn, yn), src[..., c][dans], rcond=None)[0]; z = m > 0; jj, ii = np.nonzero(z)
        val = T(((sx[ii] - CX) / 300).astype(np.float32), ((sy[jj] - CY) / 300).astype(np.float32)) @ co.astype(np.float32); o[z] = o[z] * (1 - m[z]) + np.clip(val, 0, 255) * m[z]
    sortie[..., c] = np.clip(np.floor(o + bruit), 0, 255)
grand = Image.fromarray(sortie); f = os.path.join(ici, 'irbah-4k.png'); grand.save(f, optimize=True); print('4096', os.path.getsize(f) // 1024, 'Ko')
for nom, cote in (('512', 512), ('512-rond', 512), ('192', 192), ('180', 180)):
    f = os.path.join(R, 'icones', nom + '.png'); grand.resize((cote, cote), Image.LANCZOS).save(f, optimize=True); print(nom, os.path.getsize(f) // 1024, 'Ko')
