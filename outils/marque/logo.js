// Le logo d'Irbah : node outils/marque/logo.js
// Un seul dessin fait foi : outils/marque/logo.svg, tracé d'après l'image choisie par Adam. Ce script en tire tout le reste : les icônes, le nom, et les images 4K. L'appli, le site et la fiche affichent icones/irbah.svg et icones/mot.svg (dans le dossier donné en plus, sinon rien).
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..','..'),lis=f=>fs.readFileSync(path.join(R,f),'utf8'),ecris=(f,t)=>fs.writeFileSync(path.join(R,f),t);
const L=lis('outils/marque/logo.svg'),trace=i=>L.match(new RegExp('id="'+i+'"[^>]* d="([^"]+)"'))[1],STORE=trace('store'),NOM=trace('nom'),LARGE=+L.match(/viewBox="0 0 ([\d.]+) /)[1];
// le dégradé terre cuite de la tuile et le crème du store sont dans logo.svg ; le nom reste d'une seule couleur
const DEFS=L.match(/<defs>.*<\/defs>/s)[0],FOND='url(#fond)',TOILE='url(#toile)',BRUN='#451a07',CLAIR='#fdeee0',TERRE='#b3451a';
// tout le tracé est en M, L, C et Z absolus : le déplacer et l'agrandir, c'est une règle de trois
const pose=(d,k,x,y,n=2)=>d.replace(/(-?[\d.]+) (-?[\d.]+)/g,(_,a,b)=>+(a*k+x).toFixed(n)+' '+ +(b*k+y).toFixed(n));
const svg=(w,h,c)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${c}</svg>\n`,p=(c,d)=>`<path fill="${c}" fill-rule="evenodd" d="${d}"/>`;
const bornes=[...NOM.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m=>[+m[1],+m[2]]),x0=Math.min(...bornes.map(b=>b[0])),y0=Math.min(...bornes.map(b=>b[1])),y1=Math.max(...bornes.map(b=>b[1])),x1=Math.max(...bornes.map(b=>b[0]));
// le nom seul : 30,24 de haut comme avant, pour ne rien déplacer dans l'appli
const e=.24,k=(30.24-2*e)/(y1-y0),lm=+((x1-x0)*k+2*e).toFixed(2),mot=pose(NOM,k,e-x0*k,e-y0*k);
const tuile=coins=>DEFS+`<rect width="100" height="100"${coins?' rx="26"':''} fill="${FOND}"/>`+p(TOILE,STORE);
const logo=c=>svg(LARGE,100,tuile(1)+p(c,NOM));
const rond=DEFS+`<rect width="100" height="100" fill="${FOND}"/>`+p(TOILE,pose(STORE,.88,6,6,3));
ecris('icones/mot.svg',svg(lm,30.24,`<path fill-rule="evenodd" d="${mot}"/>`));
ecris('icones/irbah.svg',svg(100,100,'<title>Irbah</title>'+tuile(1)));
ecris('outils/marque/nom.svg',svg(lm,30.24,'<title>Irbah</title>'+p(BRUN,mot)));
ecris('outils/marque/icone.svg',svg(100,100,tuile()));
ecris('outils/marque/icone-rond.svg',svg(100,100,rond));
// en très grand, le navigateur taille les courbes en facettes : on lui donne chaque courbe déjà découpée en 96 morceaux
const fin=s=>s.replace(/<rect width="100" height="100" rx="26"/g,()=>{const c=[[74,26,-90],[74,74,0],[26,74,90],[26,26,180]],P=[];for(const[x,y,a]of c)for(let i=0;i<=96;i++){const t=(a+i*90/96)*Math.PI/180;P.push((x+26*Math.cos(t)).toFixed(4)+' '+(y+26*Math.sin(t)).toFixed(4))}return'<path d="M'+P.join('L')+'Z"'})
  .replace(/( d=")(M[^"]*C[^"]*)"/g,(_,a,d)=>{let x=0,y=0;return a+d.replace(/([MLC])([^MLCZ]+)/g,(_,g,v)=>{const n=v.trim().split(/\s+/).map(Number);if(g!=='C'){[x,y]=n;return _}const[a,b,c,e,u,w]=n,P=[];for(let i=1;i<=96;i++){const t=i/96,q=1-t,B=(p,r,s,z)=>(q*q*q*p+3*q*q*t*r+3*q*t*t*s+t*t*t*z).toFixed(4);P.push(B(x,a,c,u)+' '+B(y,b,e,w))}x=u;y=w;return'L'+P.join('L')})+'"'});
(async()=>{
  const nav=await require('playwright').chromium.launch(),pg=await nav.newPage();
  const image=async(s,w,h,f,fond)=>{await pg.setViewportSize({width:w,height:h});await pg.setContent(`<style>*{margin:0}html,body{background:${fond||'transparent'}}body{display:grid;place-items:center;width:${w}px;height:${h}px;overflow:hidden}svg{display:block}</style>`+fin(s));await pg.screenshot({path:f,omitBackground:!fond,clip:{x:0,y:0,width:w,height:h}})};
  const t=(s,w,h)=>s.replace('<svg ',`<svg width="${w}" height="${h}" `);
  for(const[n,s,c]of[['512','icone',512],['512-rond','icone-rond',512],['192','icone',192],['180','icone',180]])await image(t(lis('outils/marque/'+s+'.svg'),c,c),c,c,path.join(R,'icones',n+'.png'),TERRE);
  const D=process.argv[2];if(D){fs.mkdirSync(D,{recursive:true});const F=n=>path.join(D,n),H=Math.round(3840/LARGE*100);
    fs.writeFileSync(F('irbah-logo-brun.svg'),logo(BRUN));fs.writeFileSync(F('irbah-logo-creme.svg'),logo(CLAIR));fs.writeFileSync(F('irbah-icone.svg'),svg(100,100,tuile(1)));
    await image(t(logo(BRUN),3840,H),3840,H,F('irbah-logo-brun-4k.png'));
    await image(t(logo(CLAIR),3840,H),3840,H,F('irbah-logo-creme-4k.png'));
    await image(t(svg(100,100,tuile(1)),4096,4096),4096,4096,F('irbah-icone-4k.png'));
    await image(t(logo(BRUN),2880,Math.round(2880/LARGE*100)),3840,2160,F('irbah-logo-fond-creme-4k.png'),'#fdf1e5');
    await image(t(logo(CLAIR),2880,Math.round(2880/LARGE*100)),3840,2160,F('irbah-logo-fond-brun-4k.png'),'#1c0d07')}
  await nav.close();console.log('logo : '+lm+' × 30.24')
})();
