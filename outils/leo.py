import json
g={}
for n in 'pouce accueil aide bilan alerte parle icone'.split():g[n]=json.load(open(f'up/meta-{n}.json'))
G=json.dumps(g,separators=(',',':'))
open('../leo.js','w').write(open('leo.src.js').read().replace('/*G*/',G))
