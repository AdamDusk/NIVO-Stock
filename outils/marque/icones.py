# Les icônes d'IRBAH, à partir du visuel d'origine (irbah.png) : python3 outils/marque/icones.py
# Le téléphone arrondit lui-même les coins : l'image va donc jusqu'au bord, sans le liseré du visuel.
import os
import numpy as np
from PIL import Image
ici = os.path.dirname(os.path.abspath(__file__)); sortie = os.path.join(ici, '..', '..', 'icones')
im = np.asarray(Image.open(os.path.join(ici, 'irbah.png')).convert('RGB')).astype(float)
X, Y, C, R = 625, 630.5, 571, 330                       # centre, demi-côté et rayon de la tuile sur le visuel
c = C + 1; carre = im[int(Y - c):int(Y + c), int(X - c):int(X + c)]; n = carre.shape[0]
y, x = np.mgrid[0:n, 0:n] - (n - 1) / 2; q = lambda v: np.abs(v) - (C - R)
bord = R - (np.hypot(np.maximum(q(x), 0), np.maximum(q(y), 0)) + np.minimum(np.maximum(q(x), q(y)), 0))   # distance au bord, vers l'intérieur
doux = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1))
# on garde le symbole et l'horizon ; le reste du fond devient un noir uni
m = (doux((bord - 22) / 70) * np.maximum(doux((y - 90) / 130), doux((carre.max(2) - 26) / 30) * (np.abs(x) < 330)))[..., None]
fond = np.array([5, 5, 6.]); plein = Image.fromarray(np.clip(np.maximum(carre, fond) * m + fond * (1 - m), 0, 255).round().astype('uint8'))
for nom, cote in (('512', 512), ('512-rond', 512), ('192', 192), ('180', 180)):
    f = os.path.join(sortie, nom + '.png'); plein.resize((cote, cote), Image.LANCZOS).save(f, optimize=True); print(nom, os.path.getsize(f) // 1024, 'Ko')
