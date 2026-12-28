# range les captures de images.js dans vitrine/ : python3 outils/vitrine/webp.py <dossier des PNG>
import os, sys
from PIL import Image
S = sys.argv[1]; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'vitrine'); os.makedirs(D, exist_ok=True)
for m in ('light', 'dark'):
    for n, L in (('accueil', (780,)), ('dates', (780,)), ('stock', (780,)), ('argent', (780,)), ('ordi', (2000, 1000))):
        im = Image.open(os.path.join(S, f'{n}-{m}.png')).convert('RGB')
        for w in L:
            f = os.path.join(D, f"{n}-{'clair' if m == 'light' else 'sombre'}{'' if w == L[0] else '-petit'}.webp")
            im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f, quality=84, method=6); print(os.path.basename(f), os.path.getsize(f) // 1024, 'Ko')
