# fabrique produits/0.js … 60.js à partir de l'export officiel d'Open Food Facts filtré sur la France
# usage : python3 produits.py fr.tsv dossier nombre
import base64,gzip,json,sys,re,html,os,collections
src,out,N=sys.argv[1],sys.argv[2],int(sys.argv[3])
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
plat=lambda s:re.sub(r'[^a-z0-9]','',__import__('unicodedata').normalize('NFD',s.lower()))
def nom(n,b,lot,v,u):
    n=re.sub(r'\s+',' ',re.sub(r'[<>\t\\"]',' ',html.unescape(html.unescape(n)))).strip(' -,.;:*')
    if v:n=re.sub(r'[\s,(-]*(?:\d+\s*[x×]\s*)?\b\d+(?:[.,]\d+)?\s?(?:kg|gr?|ml|cl|l|litres?)\b\.?\)?\s*$','',n,flags=re.I).strip(' -,') or n
    b=re.sub(r'\s+',' ',re.sub(r'[<>\t\\"]',' ',html.unescape(html.unescape(b.split(',')[0])))).strip()
    if len(n)>3 and n.isupper():n=n.capitalize()
    if len(b)>3 and b.isupper():b=b.title()
    if b and (len(plat(n))<3 or re.search(r'mineraa?l[ -]?wa(?:ter|sser)|agua mineral|acqua minerale|^(?:spring |natural |still )*water$',n,re.I)):n='Eau '+b if len(plat(n))>=3 else b # nom étranger : la marque est plus claire
    if n:n=n[0].upper()+n[1:]
    if b and plat(b) and plat(re.split(r'[ -]',b)[0]) not in plat(n) and not re.search(r'\b(sas|sarl|s\.?a\.?/?n\.?v|gmbh|services|ltd|bv|inc)\b',b,re.I) and len(n)+len(b)<44:n+=' '+b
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
for i,l in enumerate(open(src,encoding='utf-8',errors='replace')):
    if not i:continue
    p=l.rstrip('\n').split('\t')
    if len(p)<10:continue
    c=code(p[0])
    if not c:continue
    try:s=float(p[6] or 0)
    except ValueError:s=0
    pop=s
    if p[5]=='F':s+=2
    if c[:2]<'38' and c[0]=='3':s+=1 # France d'abord, puis ce qui est beaucoup scanné ailleurs
    brut=p[1] or p[2]
    for q in (p[3],p[1],p[2]): # le poids : la case prévue, sinon dans le nom
        lot,v,u=poids(q)
        if v:break
    if not v and re.fullmatch(r'\d+(\.\d+)?',p[7]) and 0<float(p[7])<20000:v,u=usuel(nombre(p[7]),'ml' if 'en:beverages' in p[9] and 'dried' not in p[9] and 'coffees' not in p[9] and 'teas' not in p[9] else 'g')
    if u=='ml' and v and float(v.replace(',','.'))>=1000:v,u=nombre(str(float(v.replace(',','.'))/1000)),'L'
    if u=='g' and v and float(v.replace(',','.'))>=1000:v,u=nombre(str(float(v.replace(',','.'))/1000)),'kg'
    if v and len(v)>7:v=u=''
    n=nom(brut,p[4],lot,v,u)
    if len(c)==13:
        bs={}
        for b in html.unescape(p[4]).split(',')[:4]:
            b=re.sub(r'\s+',' ',b).strip()
            if 2<len(plat(b)) and len(b)<30:bs.setdefault(plat(b),b)
        for k,b in bs.items():V.setdefault(k,collections.Counter())[b.title() if b.isupper() or b.islower() else b]+=1
        if bs:
            for z in range(7,11):
                M[c[:z]]['']+=1
                for k in bs:M[c[:z]][k]+=1
    if len(plat(n))<3:continue
    if c not in L or s>L[c][0]:L[c]=(s,n,v,u,mention(p[9],brut),pop if p[5]=='F' and c[:3] not in('611','613','619') else 0)
T=sorted(L.items(),key=lambda x:-x[1][0])[:N];B=collections.defaultdict(list)
for c,(s,n,v,u,m,_) in T:B[int(c)%61].append(f'{c}\t{n}\t{v}\t{u}\t{m}'.rstrip('\t'))
os.makedirs(out,exist_ok=True);tot=0
def ecrit(k,lignes):
    global tot
    b=base64.b64encode(gzip.compress(('\n'.join(lignes)+'\n').encode(),9,mtime=0)).decode();x=f'Produits.recu({json.dumps(k)},"{b}")';open(f'{out}/{k}.js','w').write(x);tot+=len(x);return len(x)
for k in range(61):ecrit(k,B[k])
# début de code -> marque, quand presque tous les produits qui commencent ainsi ont la même
G=[];pris={}
for z in range(7,11):
    for d,cn in M.items():
        if len(d)!=z or d[0]=='2':continue
        t=cn.pop('');k,x=cn.most_common(1)[0]
        if t<5 or x/t<.75:continue
        if any(pris.get(d[:y])==k for y in range(7,z)):continue
        pris[d]=k;G.append(f'{d}\t{V[k].most_common(1)[0][0]}')
print('marques',len(G),ecrit('marques',sorted(G)))
# noms les plus courants, pour proposer pendant qu'on tape
vus=set();H=[]
for c,(s,n,v,u,m,pop) in sorted(L.items(),key=lambda x:-x[1][5]):
    if pop<8 or len(H)>=15000:break
    k=plat(n)+v+u
    if k in vus or len(n)>45:continue
    vus.add(k);H.append(f'\t{n}\t{v}\t{u}\t{m}'.rstrip('\t'))
print('noms',len(H),ecrit('noms',H))
print('avec poids',round(sum(1 for c,x in T if x[2])/len(T),3),'avec mention',collections.Counter(x[4] for c,x in T))
print(len(L),'possibles,',len(T),'gardés,',round(tot/1e6,1),'Mo, seuil',T[-1][1][0])
