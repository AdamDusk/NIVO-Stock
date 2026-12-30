# range les captures de images.js dans vitrine/ : python3 outils/vitrine/webp.py <dossier des PNG>
# La plupart sont recadrées : sur le site, l'interface se pose directement sur la page, sans cadre.
import os, sys
from PIL import Image
S = sys.argv[1]; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vitrine', *(['en'] if os.environ.get('NIVO_LANGUE') == 'en' else [])); poids = 0; os.makedirs(D, exist_ok=True)
MODE = {'light': 'clair', 'dark': 'sombre'}
# capture : [(nom, recadrage en pixels de l'appli, largeurs)]
T, O = 3, 2  # pixels de la capture par pixel de l'appli : téléphone, ordinateur
VUES = {
    'ordi': (O, [('ordi', None, (2400, 1240))]),
    'grandstock': (O, [('grandstock', (288, 92, 1408, 900), (2240, 1240))]),
    'grandbilan': (O, [('grandbilan', (288, 92, 1408, 900), (2240, 1240))]),
    # la démonstration, en couches : l'accueil après chaque produit traité, la feuille de chaque produit, le message
    'demo0': (T, [('accueil', None, (1074,)), ('patron', (16, 171, 374, 353), (1074,))]),
    **{f'demo{i}': (T, [(f'demo{i + 1}', None, (1074,))]) for i in range(1, 5)},
    **{f'feuille{i}': (T, [(f"dates{i if i > 1 else ''}", None, (1074,))]) for i in range(1, 5)},
    **{f'mot{i}': (T, [(f'mot{i}', None, (1074,))]) for i in range(1, 5)},
    'stock': (T, [('stock', (16, 8, 374, 700), (1074,))]),
    'argent': (T, [('argent', (16, 8, 374, 700), (1074,))]),
    **{n: (T, [(n, (16, 52, 374, 744), (1074,))]) for n in ('achats', 'depenses', 'marges')},
    **{'grand' + n: (O, [('grand' + n, (288, 136, 1408, 900), (2240, 1240))]) for n in ('achats', 'depenses', 'marges')},
    'employe': (T, [('employe', (16, 171, 374, 364), (1074,))]),
    'ventes': (T, [('ventes', (0, 298, 390, 706), (1074,))]),
    'leo': (T, [('leo', (0, 0, 390, 576), (1074,))]),
    'livraison': (T, [('reconnu', (16, 217.3, 374, 307.3), (1074,))]),
}


def range_(im, nom, w):
    global poids
    o = os.path.join(D, nom + '.webp')
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(o, quality=84, method=6)
    poids += os.path.getsize(o); print(nom, im.size[0] * w // im.size[0], round(im.height * w / im.width))


for f in sorted(os.listdir(S)):
    if not f.endswith(('-light.png', '-dark.png')): continue
    n, m = f[:-4].rsplit('-', 1)
    if n not in VUES and not n.startswith('metier-'): continue
    if n == 'leo' and m == 'dark' or n in ('argent', 'grandbilan') and m == 'light': continue  # Léo et l'argent sont noirs dans les deux modes
    k, L = VUES.get(n, (T, [(n, (16, 8, 374, 610), (800,))])); im = Image.open(os.path.join(S, f)).convert('RGB')
    for nom, r, tailles in L:
        x = im.crop([round(v * k) for v in r]) if r else im
        for w in tailles: range_(x, nom if n == 'leo' else f"{nom}-{MODE[m]}{'' if w == tailles[0] else '-petit'}", w)
print(poids // 1024, 'Ko')
