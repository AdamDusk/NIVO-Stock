# range les captures de images.js dans vitrine/ : python3 outils/vitrine/webp.py <dossier des PNG>
import glob, os, sys
from PIL import Image
S = sys.argv[1]; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vitrine'); poids = 0
MODE = {'light': 'clair', 'dark': 'sombre'}
LARGEURS = {'ordi': (2400, 1240), 'metier': (640,)}  # les écrans de téléphone : 780


def range_(im, nom, w):
    global poids
    o = os.path.join(D, nom + '.webp')
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(o, quality=84, method=6)
    poids += os.path.getsize(o)


for f in sorted(glob.glob(os.path.join(S, '*-light.png')) + glob.glob(os.path.join(S, '*-dark.png'))):
    n, m = os.path.basename(f)[:-4].rsplit('-', 1)
    if n.split('-')[0] in ('pl', 's'): continue  # planches de contrôle, pas des captures
    im = Image.open(f).convert('RGB')
    if n == 'leo':  # la discussion avec Léo est noire dans les deux modes : une image suffit
        if m == 'light': range_(im, 'leo', 780)
        continue
    L = LARGEURS.get(n.split('-')[0], (780,))
    for w in L: range_(im, f"{n}-{MODE[m]}{'' if w == L[0] else '-petit'}", w)
    if n == 'livraison':  # la carte « Produit reconnu », seule
        range_(im.crop((48, 652, 1122, 922)), 'reconnu-' + MODE[m], 1074)
print(poids // 1024, 'Ko')
