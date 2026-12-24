# fabrique base/c0.js … (un code-barres -> un produit), base/marques.js et noms.tsv (lu ensuite par outils/mots.js, qui fait l'aide à la recherche)
# usage : python3 produits.py dossier_des_exports base noms.tsv ; exports O.tsv (alimentaire), B.tsv (hygiène, beauté), P.tsv (entretien, maison), A.tsv (animaux)
# colonnes : code, nom, nom générique, quantité, marques, F (vendu en France) ou V (pays voisins et Maghreb), scans, quantité calculée, catégorie, catégories, export
import base64,gzip,json,sys,re,html,os,collections,functools
src,out,noms=sys.argv[1:4];FICHIERS=211
U={'g':'g','gr':'g','gramme':'g','grammes':'g','kg':'kg','ml':'ml','cl':'cl','l':'L','litre':'L','litres':'L'}
def ok(c):return re.fullmatch(r'\d{8}|\d{13}',c) and c[0:1]!='2'[:len(c)==13] and sum(int(x)*(3 if i%2 else 1) for i,x in enumerate(reversed(c)))%10==0
def code(c):
    c=c.strip()
    if not c.isdigit():return None
    if len(c)==14 and c[0]=='0':c=c[1:]
    if 8<len(c)<13:c=c.zfill(13)
    return c if ok(c) else None
def nombre(x):
    x=float(x.replace(',','.'));return ('%g'%round(x,3)).replace('.',',')
def usuel(v,u):
    # comme on le dit en France : 500 g plutot que 0,5 kg, 33 cl plutot que 330 ml
    f=float(v.replace(',','.'))
    if u=='kg' and f<1:return nombre(str(f*1000)),'g'
    if u=='L' and f<1:return nombre(str(f*100)),'cl'
    if u=='ml' and f>=100 and f%10==0:return nombre(str(f/10)),'cl'
    return v,u
def poids(q):
    q=html.unescape(q).lower().strip()
    q=re.sub(r'\b(\d)\s*l(?:itres?)?\s*(\d{1,2})\b(?!\s*(?:g|cl|ml|kg|x|%))',r'\1.\2 l',q) # 1L5
    q=re.sub(r'\b(\d+(?:[.,]\d+)?\s*(?:kg|gr?|ml|cl|l))\s*[x×*]\s*(\d{1,2})\b',r'\2 x \1',q) # 33 cl x 6
    m=re.search(r'(\d+)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(kg|gr?|ml|cl|l)\b',q)
    if m and 1<int(m[1])<=100:return int(m[1]),*usuel(nombre(m[2]),U[m[3]])
    m=re.search(r'(\d+(?:[.,]\d+)?)\s*(kg|grammes?|gr?|ml|cl|litres?|l)\b',q)
    if not m or not 0<float(m[1].replace(',','.'))<100000:return 1,'',''
    v,u=nombre(m[1]),U[m[2]];f=float(m[1].replace(',','.'))
    if u=='ml' and f>=1000:v,u=nombre(str(f/1000)),'L'
    if u=='cl' and f>=100:v,u=nombre(str(f/100)),'L'
    if u=='g' and f>=1000:v,u=nombre(str(f/1000)),'kg'
    return 1,*usuel(v,u)
from unicodedata import normalize
def plat(s):return re.sub(r'[^a-z0-9]','',normalize('NFD',s.lower()))
def suites(n): # tous les groupes de 1 a 4 mots du nom, colles : « Coca-Cola zero » -> coca, cocacola, cocacolazero...
    w=re.findall(r'[a-z0-9]+',re.sub(r'[\u0300-\u036f]','',normalize('NFD',re.sub(r"['’]",'',n.lower()))))
    for z in range(4,0,-1):
        for i in range(len(w)-z+1):yield ''.join(w[i:i+z])
def nom(n,b,lot,v,u,autres=()):
    n=re.sub(r'\s+',' ',re.sub(r'[<>\t\\"]',' ',html.unescape(html.unescape(n)))).strip(' -,.;:*')
    if v:n=re.sub(r'[\s,(-]*(?:\d+\s*[x×]\s*)?\b\d+(?:[.,]\d+)?\s?(?:kg|gr?|ml|cl|l|litres?)\b\.?\)?\s*$','',n,flags=re.I).strip(' -,') or n
    b=re.sub(r'\s+',' ',re.sub(r'[<>\t\\"]',' ',html.unescape(html.unescape(b.split(',')[0])))).strip()
    if len(n)>3 and n.isupper():n=n.capitalize()
    if len(b)>3 and b.isupper():b=b.title()
    if b and (len(plat(n))<3 or re.search(r'mineraa?l[ -]?wa(?:ter|sser)|agua mineral|acqua minerale|^(?:spring |natural |still )*water$',n,re.I)):n='Eau '+b if len(plat(n))>=3 else b # nom étranger : la marque est plus claire
    if n:n=n[0].upper()+n[1:]
    if b and plat(b) and plat(re.split(r'[ -]',b)[0]) not in plat(n) and not any(x in autres for x in suites(n)) and not re.search(r'\b(sas|sarl|s\.?a\.?/?n\.?v|gmbh|services|ltd|bv|inc)\b',b,re.I) and len(n)+len(b)<52:n+=' '+b
    if lot>1:n=f'{n[:46]} lot de {lot}'
    return n[:60].strip()
# mention probable, seulement quand la famille de produits ne laisse guère de doute ; le commerçant vérifie toujours
SEC=re.compile(r'en:(waters|sodas|canned-foods|canned-.*|biscuits.*|pastas|dry-pastas|rices|chocolates|candies|confectioneries|crisps|chips-and-fries|breakfast-cereals|coffees|teas|spices|vegetable-oils|olive-oils|sugars|flours|jams|honeys|crackers.*|salty-snacks|energy-drinks|syrups|uht-milks|frozen-foods|mustards|ketchup|vinegars|salts|dried-.*|chewing-gum|iced-teas|spreads)$')
FRAIS=re.compile(r'en:(fresh-.*|refrigerated-.*|yogurts|dairy-desserts|fermented-milk-products|hams|white-hams|poultries|chickens|meats|.*-meats|prepared-meats|sausages|sandwiches|smoked-.*|surimi|salads|prepared-salads|chilled-.*|cheeses|butters|eggs|milks|creams|seafood|fishes|meals|pizzas|breads.*|cakes|pastries|desserts|juices.*|fruit-juices|plant-based-milk.*|sauces|tofu.*)$')
COURT=re.compile(r'en:(fresh-meats|fresh-poultries|white-hams|cooked-hams|yogurts|sandwiches|smoked-salmons|surimi|fresh-pasta.*|fresh-meals|refrigerated-meals|prepared-salads|fresh-creams|ground-meats|ground-beef.*|fresh-fishes|chicken-breasts|cooked-chicken.*)$')
LONG=re.compile(r'en:(dried-.*|canned-.*|frozen-.*|uht-.*|sterilized-.*|shelf-stable.*)$')
JAMAIS=re.compile(r'en:(fresh-.*|refrigerated-.*|chilled-.*|fermented-.*|.*creams|tofu.*|baking-mixes|pizza-dough.*|.*-dough.*|puff-pastry.*)$') # frais ou doute : on ne propose pas « de préférence »
VIANDE=re.compile(r'en:.*(meat|\bhams?\b|poultr|chicken|turkey|\bfish|salmon|seafood|smoked|meals|sausage|sandwiches|charcuterie|egg|cheese|yogurt)|fr:.*(viande|volaille|poulet|charcuterie|plats?-)')
CONGELE=re.compile(r'en:canned-.*$')
GLACE=re.compile(r'en:ice-creams.*$')
FRAISNOM=re.compile(r'\b(frais|fra[iî]ches?|jambon|cr[eè]me (?:fra|[ée]pai|liqu|enti|fluid|l[ée]g)|p[aâ]te (?:[aà] pizza|feuillet|bris|sabl))',re.I)
def mention(c,n=''):
    if any(JAMAIS.match(x) and not GLACE.match(x) for x in c.split(',')) or FRAISNOM.search(n):sur=False
    else:sur=not any(VIANDE.match(x) for x in c.split(',')) or any(CONGELE.match(x) for x in c.split(','))
    c=c.split(',');s=any(SEC.match(x) for x in c);l=any(LONG.match(x) for x in c);f=any(FRAIS.match(x) for x in c);k=any(COURT.match(x) for x in c)
    if k and not any(CONGELE.match(x) or x.startswith('en:frozen') for x in c):return 'L'
    if sur and (l and not k or s and not f):return 'P'
    return ''
L={};M=collections.defaultdict(collections.Counter);V={}
for l in (l for x in 'OBPA' for l in open(f'{src}/{x}.tsv',encoding='utf-8',errors='replace')):
    p=l.rstrip('\n').split('\t')
    if len(p)<11:continue
    c=code(p[0])
    if not c:continue
    try:s=float(p[6] or 0)
    except ValueError:s=0
    pop=s
    if p[5]=='F':s+=2
    if c[:2]<'38' and c[0]=='3':s+=1 # France d'abord, puis ce qui est beaucoup scanné ailleurs
    brut=p[1] or p[2]
    if re.match(r'\s*(chargement|loading|unknown|inconnu|produit inconnu|sans nom|undefined|null|test|xxx+)\b[\s.…]*$',brut,re.I):brut=''
    for q in (p[3],p[1],p[2]): # le poids : la case prévue, sinon dans le nom
        lot,v,u=poids(q)
        if v:break
    if not v and re.fullmatch(r'\d+(\.\d+)?',p[7]) and 0<float(p[7])<20000:v,u=usuel(nombre(p[7]),'ml' if 'en:beverages' in p[9] and 'dried' not in p[9] and 'coffees' not in p[9] and 'teas' not in p[9] else 'g')
    if u=='ml' and v and float(v.replace(',','.'))>=1000:v,u=nombre(str(float(v.replace(',','.'))/1000)),'L'
    if u=='g' and v and float(v.replace(',','.'))>=1000:v,u=nombre(str(float(v.replace(',','.'))/1000)),'kg'
    if v and len(v)>7:v=u=''
    if not brut and not p[4]:continue
    bs={}
    if 1:
        for b in html.unescape(p[4]).split(',')[:4]:
            b=re.sub(r'\s+',' ',b).strip()
            if 2<len(plat(b)) and len(b)<30:bs.setdefault(plat(b),b)
        for k,b in bs.items():V.setdefault(k,collections.Counter())[b.title() if b.isupper() or b.islower() else b]+=1
        if bs and len(c)==13:
            for z in range(7,11):
                M[c[:z]]['']+=1
                for k in bs:M[c[:z]][k]+=1
    if c not in L or s>L[c][0]:L[c]=(s,brut,p[4] if bs else '',lot,v,u,mention(p[9],brut) if p[10]=='O' else '',pop+1 if p[5]=='F' and c[:3] not in('611','613','619') else pop*.5+.5 if p[5] or '30'<=c[:2]<'38' and len(c)==13 else 0)
# --- la marque : celle qui est renseignee ; sinon une marque connue ecrite dans le nom ; sinon le debut du code-barres quand il ne laisse guere de doute
def marques(b):return [k for k in (plat(x) for x in html.unescape(b).split(',')[:4]) if k in V]
nb={k:sum(x.values()) for k,x in V.items()}
BANAL=set('bio nature frais france maison original naturel tradition gourmand premium classic fresh organic lait fromage chocolat pain eau sans sucre light zero vegan family kids sport fruits legumes boulangerie boucherie traiteur artisan inconnu aucune unknown none marque sansmarque nobrand generic sansnom divers'.split())
cand={k for k,x in nb.items() if x>=8 and len(k)>1 and k not in BANAL and not k.isdigit()}
vu=collections.Counter();juste=collections.Counter()
for t in L.values():
    if not t[2]:continue
    bs=set(marques(t[2]))
    for k in {x for x in suites(html.unescape(t[1])) if x in cand}:vu[k]+=1;juste[k]+=any(b.startswith(k) for b in bs)
# un nom de gamme vaut sa marque quand il va presque toujours avec elle : Nesquik -> Nestle, Hamoud -> Hamoud Boualem
def seuls(n):return {x for x in re.findall(r'[a-z]{5,}',re.sub(r'[\u0300-\u036f]','',normalize('NFD',html.unescape(n).lower().replace("'",''))))}
W=collections.Counter()
for t in L.values():
    if t[2]:W.update(seuls(t[1]))
W={w:collections.Counter() for w,x in W.items() if x>=12 and w not in BANAL}
for t in L.values():
    if t[2]:
        bs=set(marques(t[2]))
        for w in seuls(t[1]):
            if w in W:W[w]['']+=1;W[w].update(bs)
# un mot n'est une marque que si, ecrit dans un nom, il designe bien la marque au moins 6 fois sur 10 (« Carrefour » oui, « Nature » non)
SUR={k for k in cand if vu[k]<4 and len(k)>4 or vu[k]>=4 and juste[k]/vu[k]>=.6}
GAMME={}
for w,cn in W.items():
    t=cn.pop('')
    if w in SUR or not cn:continue
    k,x=cn.most_common(1)[0]
    if juste[w]/t>=.25 and w in cand and (max(x,juste[w])/t>=.55 or nb[w]>=200):SUR.add(w) # Nutella : tantot « Nutella », tantot « Ferrero »
    elif x/t>=.8:GAMME[w]=k
def ecrite(n):return next((x for x in suites(n) if x in SUR),'') or next((GAMME[x] for x in suites(n) if x in GAMME),'')
def debut(c,moins=()):
    if len(c)!=13:return ''
    for z in range(10,6,-1):
        cn=M.get(c[:z])
        if not cn:continue
        t=cn['']-(1 if moins else 0)
        if t<8:continue
        k,x=max(((k,x-(k in moins)) for k,x in cn.most_common(5) if k),key=lambda y:y[1])
        return k if x/t>=.9 else ''
    return ''
def beau(k): # l'ecriture la plus courante, avec ses accents quand ils sont souvent mis : Président
    L=V[k].most_common();return next((b for b,x in L if not b.isascii() and x*12>=L[0][1]),L[0][0])
e=[0]*6;cpt=collections.Counter();N={}
for i,(c,(s_,brut,b,lot,v,u,m,pop)) in enumerate(L.items()):
    if b:
        bs=marques(b);cpt['renseignee']+=1
        if i%20==0 and bs: # verification sur des produits dont on connait la marque
            k=ecrite(html.unescape(brut));e[0]+=1
            if k:e[1]+=1;e[2]+=k in bs
            else:
                k=debut(c,bs)
                if k:e[3]+=1;e[4]+=k in bs
    else:
        bs=();k=ecrite(html.unescape(brut))
        if k:cpt['nom']+=1
        else:
            k=debut(c)
            if k:b=beau(k);bs=[k];cpt['code']+=1
            else:cpt['aucune']+=1
    n=nom(brut,b,lot,v,u,bs)
    if len(plat(n))>2:N[c]=(s_,n,v,u,m,pop)
L=N
print('marques trouvees',dict(cpt),'| essai sur',e[0],': dans le nom',e[1],'justes',e[2],'; par le code',e[3],'justes',e[4])
B=collections.defaultdict(list)
for c in sorted(L):s_,n,v,u,m,_=L[c];B[int(c)%FICHIERS].append(f'{c}\t{n}\t{v}\t{u}\t{m}'.rstrip('\t'))
os.makedirs(out,exist_ok=True);tot=0
def ecrit(k,lignes):
    global tot
    b=base64.b64encode(gzip.compress(('\n'.join(lignes)+'\n').encode(),9,mtime=0)).decode();x=f'Produits.recu({json.dumps(k)},"{b}")';open(f'{out}/{k}.js','w').write(x);tot+=len(x);return len(x)
for k in range(FICHIERS):ecrit(f'c{k}',B[k])
ecrit('connues',[k+'\t'+beau(k) for k in sorted(SUR,key=lambda k:-nb[k])[:22000]]+[w+'\t'+beau(k)+'\tg' for w,k in GAMME.items()])
print('marques connues',len(SUR),'gammes',len(GAMME),list(GAMME.items())[:60])
# début de code -> marque, quand presque tous les produits qui commencent ainsi ont la même
G=[];pris={}
for z in range(7,11):
    for d,cn in M.items():
        if len(d)!=z or d[0]=='2':continue
        t=cn.pop('');k,x=cn.most_common(1)[0]
        if t<5 or x/t<.75:continue
        if any(pris.get(d[:y])==k for y in range(7,z)):continue
        pris[d]=k;G.append(f'{d}\t{beau(k)}')
print('marques',len(G),ecrit('marques',sorted(G)))
# noms différents, du plus au moins scanné
H={}
for c,(s,n,v,u,m,pop) in L.items():
    if not pop or len(n)>58:continue
    k=plat(n)+v+u;x=H.get(k)
    if x:x[0]+=pop
    else:H[k]=[pop,n,v,u,m]
with open(noms,'w') as f:
    for x in sorted(H.values(),key=lambda x:-x[0]):f.write('\t'.join([f'{x[0]:g}',*x[1:]])+'\n')
print(len(L),'produits,',len(H),'noms,',round(tot/1e6,1),'Mo, poids connu',round(sum(1 for x in L.values() if x[2])/len(L),3))
