// moteur de Safari : la base se charge et reconnaît
require('./wk').lance(async w=>{await w.go();for(const c of['3057640257773','3274080005003','5449000000996','3175460123457'])console.log('WebKit',c,JSON.stringify(await w.js("const t=performance.now();const p=await Produits.chercher(a[0]);return[p,Math.round(performance.now()-t)+' ms']",c)))},5)
