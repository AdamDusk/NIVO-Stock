// L'image qui s'affiche quand on envoie le lien (WhatsApp, Snapchat, SMS…) : node outils/vitrine/partage.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), u = (f, t) => `data:${t};base64,` + fs.readFileSync(path.join(R, f)).toString('base64');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(`<style>@font-face{font-family:Inter;src:url(${u('vitrine/inter-titre.woff2', 'font/woff2')});font-weight:100 900}*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#080808 radial-gradient(80% 90% at 90% 100%,#35260f 0,#08080800 70%);color:#f5f5f5;font-family:Inter;position:relative}
.m{position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:18px;font-size:34px;font-weight:680;letter-spacing:.09em}.m img{width:64px;border-radius:16px}h1{position:absolute;left:72px;top:186px;width:640px;font-size:76px;line-height:1.03;letter-spacing:-.046em;font-weight:620}p{position:absolute;left:72px;bottom:66px;font-size:28px;color:#d8d5cf}
.t{position:absolute;right:84px;top:60px;width:352px;height:640px;border:9px solid #34302a;border-radius:54px;overflow:hidden}.t img{width:100%;display:block}</style><div class="m"><img src="${u('icones/512.png', 'image/png')}">NIVO</div><h1>Ce qui périme demain, tu le vois aujourd’hui.</h1><p>Dates, stock, ventes et argent de ton commerce.</p><div class="t"><img src="${u('vitrine/accueil-clair.webp', 'image/webp')}"></div>`);
  await p.evaluate(async () => { await document.fonts.ready; for (const i of document.images) await i.decode(); });
  await p.screenshot({ path: path.join(R, 'vitrine/partage.jpg'), type: 'jpeg', quality: 86 }); await b.close(); console.log('partage.jpg', fs.statSync(path.join(R, 'vitrine/partage.jpg')).size >> 10, 'Ko');
})();
