// fabrique icones.js à partir de Lucide (licence ISC). Avant : npm i lucide-static dans un dossier à part, puis
// node outils/icones.js <dossier>/node_modules/lucide-static
const fs=require('fs'),path=require('path'),D=process.argv[2];if(!D){console.log('Donne le dossier de lucide-static.');process.exit(1)}
const N={mic:'mic',plus:'plus',moins:'minus',go:'chevron-right',retour:'chevron-left',fleche:'arrow-right',code:'scan-barcode',euro:'euro',poub:'trash-2',plus4:'layout-grid',shop:'store',carte:'credit-card',liste:'clipboard-list',disque:'download',camion:'truck',cmd:'package',loupe:'search',impr:'printer',ok:'check',lune:'moon',baisse:'trending-down',sable:'hourglass',x:'x',
maison:'house',cloche:'bell',reglages:'settings',profil:'user-round',cal:'calendar-clock',bulle:'message-circle',mail:'mail',courbe:'chart-column',bas:'package-minus',mouv:'arrow-down-up',compte:'circle-user-round',equipe:'users',aide:'circle-question-mark',info:'info',caddie:'shopping-cart',vente:'shopping-basket',utilise:'circle-check-big',recette:'wallet',nuage:'cloud-check',horsligne:'cloud-off',copie:'shield-check',taux:'percent',flash:'zap',stop:'square',partage:'share',ecran:'square-plus',points:'ellipsis-vertical',facture:'receipt',alerte:'triangle-alert',idee:'lightbulb',crayon:'pencil',boites:'boxes',histo:'history',photo:'camera',lien:'link',assiette:'utensils',
// un dessin par métier
burger:'hamburger',toque:'chef-hat',croissant:'croissant',tasse:'coffee',viande:'beef',carotte:'carrot',fromage:'cheese',marmite:'cooking-pot',etiq:'tag'};
const n=(x,k,d=0)=>{const m=x.match(new RegExp(`\\s${k}="([^"]*)"`));return m?+m[1]:d},f=v=>String(+v.toFixed(3));
// chaque forme devient un tracé : une icône tient en une seule ligne
const forme=t=>{if(/^<path/.test(t)){const d=t.match(/\sd="([^"]*)"/)[1];return d.replace(/^m\s*(-?[\d.]+)[\s,]*(-?[\d.]+)\s*(.*)$/s,(_,x,y,r)=>`M${x} ${y}${/^[-\d.]/.test(r)?'l':''}${r}`)}
 if(/^<circle/.test(t)){const x=n(t,'cx'),y=n(t,'cy'),r=n(t,'r');return`M${f(x-r)} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`}
 if(/^<rect/.test(t)){const x=n(t,'x'),y=n(t,'y'),w=n(t,'width'),h=n(t,'height'),r=n(t,'rx',n(t,'ry'));return r?`M${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w-2*r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h-2*r)}a${r} ${r} 0 0 1 ${r} ${-r}z`:`M${x} ${y}h${w}v${h}h${-w}z`}
 if(/^<line/.test(t))return`M${n(t,'x1')} ${n(t,'y1')}L${n(t,'x2')} ${n(t,'y2')}`;
 if(/^<polyline/.test(t))return'M'+t.match(/points="([^"]*)"/)[1].trim();throw Error('forme inconnue : '+t)};
const O=Object.entries(N).map(([k,v])=>{const s=fs.readFileSync(path.join(D,'icons',v+'.svg'),'utf8');return` ${k}:'${[...s.matchAll(/<(path|circle|rect|line|polyline)\b[^>]*>/g)].map(m=>forme(m[0])).join('')}'`});
fs.writeFileSync(path.join(__dirname,'..','icones.js'),`/* Les icônes d’Irbah : une seule famille, Lucide (lucide.dev, licence ISC, © Lucide Icons and Contributors).\n   Fabriqué par outils/icones.js : pour en ajouter une, l'écrire là-bas. Chaque icône est un tracé pour une grille de 24. */\nconst Icones={\n${O.join(',\n')}};\n`);
console.log(O.length+' icônes');
