// L'image qui s'affiche quand on envoie le lien (WhatsApp, Snapchat, SMS…) : node outils/vitrine/partage.js (NIVO_LANGUE=en : la version anglaise)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), u = (f, t) => `data:${t};base64,` + fs.readFileSync(path.join(R, f)).toString('base64');
const EN = process.env.NIVO_LANGUE == 'en', D = 'vitrine/' + (EN ? 'en/' : ''), TITRE = EN ? 'A shop that’s easier to run.' : 'Un commerce plus simple à gérer.', SOUS = EN ? 'The app for running a small food shop' : 'L’application de gestion des commerces alimentaires';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<style>@font-face{font-family:Inter;src:url(${u('vitrine/inter-titre.woff2', 'font/woff2')});font-weight:100 900}*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#f3f1ed;color:#141414;font-family:Inter;position:relative}
.m{position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:18px;font-size:34px;font-weight:680;letter-spacing:.09em}.m img{width:64px;border-radius:16px}h1{position:absolute;left:72px;top:186px;width:640px;font-size:76px;line-height:1.03;letter-spacing:-.046em;font-weight:620}p{position:absolute;left:72px;bottom:66px;font-size:27px;color:#66635e}
.t{position:absolute;right:84px;top:60px;width:352px;height:640px;border:9px solid #141414;border-radius:54px;overflow:hidden}.t img{width:100%;display:block}</style><div class="m"><img src="${u('icones/512.png', 'image/png')}">IRBAH</div><h1>${TITRE}</h1><p>${SOUS}</p><div class="t"><img src="${u(D + 'accueil-clair.webp', 'image/webp')}"></div>`);
  await p.evaluate(async () => { await document.fonts.ready; for (const i of document.images) await i.decode(); });
  await p.screenshot({ path: path.join(R, D + 'partage.jpg'), type: 'jpeg', quality: 86 }); await b.close(); console.log('partage.jpg', fs.statSync(path.join(R, D + 'partage.jpg')).size >> 10, 'Ko');
})();
