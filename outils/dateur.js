// la date tapée : toutes les façons de l'écrire, sans navigateur
const D=require('../dateur.js');let n=0,bad=0;const A='2026-12-27',ok=(t,w,a=A)=>{n++;const r=D.lire(t,a),g=r?.mal?'mal':r?r.e+(r.fin?' fin'+(r.fin>1?2:''):''):null;if(g!==w){bad++;console.log('RATÉ',JSON.stringify(t),'→',g,'attendu',w)}};
for(const[w,L]of Object.entries({
'2026-12-27':'271226;27/12/26;27/12/2026;27.12.26;27-12-2026;27 12 26;27122026;2712;27/12;27.12;27 DEC 26;27DEC26;27 décembre 2026;27 déc. 2026;2026-12-27;À consommer jusqu’au 27/12/26;DLC 27.12.2026 L6123 14:32;27/12/26 27/12/2026',
'2027-01-05':'0501;05/01;5/1/27;050127;05.01.27;05/01/2027;5 janvier;5 JAN 27;1er essai 05/01/27',
'2027-03-31 fin':'0327;03/27;03/2027;032027;03-2027;3/2027;MAR 2027;mars 27;fin 03/2027;À consommer de préférence avant fin 03/2027',
'2028-02-29 fin':'02/28;022028','2027-12-31 fin':'1227;12/27;12/2027','2026-12-12':'1212;12/12','2026-12-31 fin':'122026;12/2026','2027-12-31 fin2':'2027;fin 2027;À consommer de préférence avant fin 2027','2028-12-31 fin2':'2028',
'2025-12-27':'271225;27/12/25','2026-12-26':'2612;261226','2028-02-29':'290228'}))for(const t of L.split(';'))ok(t,w);
for(const t of['','  ','2','27','271','27/1','27122','27/12/2','271220','27/12/20','2712202','27/12/202','5/1','20/1','202','2099',null,undefined])ok(t,null);
for(const t of['310227','31/02/27','290227','3104','31/04/27','27/12/26 03/01/27','271326','999999','lot numéro 12345','<img src=x>1234567','27/12/1999'])ok(t,'mal');
// sans année : la plus proche, dans les deux sens
ok('0201','2027-01-02');ok('2512','2026-12-25','2027-01-02');ok('0107','2026-07-01','2026-06-20');ok('2902','2028-02-29','2028-02-10');
// aucune date valide n'est mal relue : quinze ans, sous toutes ses formes
for(let i=-300,d=new Date(2026,11,27,12);i<4000;i++){const x=new Date(d);x.setDate(x.getDate()+i);const j=String(x.getDate()).padStart(2,'0'),m=String(x.getMonth()+1).padStart(2,'0'),a=x.getFullYear(),e=a+'-'+m+'-'+j;for(const t of[j+m+String(a).slice(2),j+'/'+m+'/'+a,`${+j}.${+m}.${a}`,D.court(e)])ok(t,e);const k=D.lire(m+'/'+a,A);n++;if(!k?.fin||k.e.slice(0,7)!=e.slice(0,7)){bad++;console.log('RATÉ mois',m,a)}}
// les barres s'ajoutent en tapant, chiffre après chiffre, et on peut effacer sans rester coincé
const tape=s=>[...s].reduce((v,c)=>D.forme(v+c),'');for(const[t,w]of[['271226','27/12/26'],['27122026','27/12/2026'],['032027','03/2027'],['0327','03/27'],['5127','05/12/7'],['050127','05/01/27'],['3/1/27','03/01/27'],['2027','2027'],['20122026','20/12/2026'],['200127','20/01/27'],['5427','05/04/27'],['27/12/26','27/12/26'],['27.12.26','27/12/26'],['122026','12/2026']]){n++;if(tape(t)!=w){bad++;console.log('RATÉ tape',t,'→',tape(t),'attendu',w)}}
console.log(n+' vérifications, '+bad+' problème(s)');process.exit(bad?1:0);
