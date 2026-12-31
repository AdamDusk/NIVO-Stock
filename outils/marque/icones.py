# Les icônes d'Irbah Retail : python3 outils/marque/icones.py (demande rsvg-convert)
# La tuile brune au store blanc, dessinée dans icone.svg. Le téléphone arrondit lui-même les coins : l'image va jusqu'au bord. « rond » : le store un peu plus petit, pour les téléphones qui découpent un cercle.
import os,subprocess
ici=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(ici,'..','..','icones')
for nom,source,cote in(('512','icone',512),('512-rond','icone-rond',512),('192','icone',192),('180','icone',180)):
    subprocess.run(['rsvg-convert','-w',str(cote),'-h',str(cote),os.path.join(ici,source+'.svg'),'-o',os.path.join(R,nom+'.png')],check=True)
