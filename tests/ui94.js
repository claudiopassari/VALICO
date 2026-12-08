// conteggio anonimo delle aperture: spento per impostazione; quando attivo invia una sola richiesta minima, con le esclusioni dichiarate
const {chromium}=require('playwright');const fs=require('fs');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const html=fs.readFileSync(process.cwd()+'/app.html','utf8');
const ON=html.replace("stats:{ on:false, site:'' }","stats:{ on:true, site:'prova' }");
const BAD=html.replace("stats:{ on:false, site:'' }","stats:{ on:true, site:'A B' }");
ok(ON!==html&&BAD!==html,'sostituzione configurazione');
async function run(src,opts){
  opts=opts||{};const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});const ctx=await b.newContext({viewport:{width:1500,height:900}});const p=await ctx.newPage();
  const hits=[];const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript((o)=>{try{localStorage.setItem('gantt.prefs.v1',JSON.stringify({detailsOpen:false,welcomeOff:true,startOff:true,flowV:2}))}catch(e){}
    Object.defineProperty(navigator,'webdriver',{get:()=>false});
    if(o.dnt)Object.defineProperty(navigator,'doNotTrack',{get:()=>'1'});},opts);
  await p.route('**/*goatcounter.com/**',r=>{hits.push({url:r.request().url(),ref:r.request().headers()['referer']||''});r.fulfill({status:200,contentType:'image/gif',body:Buffer.from('R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==','base64')})});
  if(opts.file){fs.writeFileSync('/tmp/_app_on.html',src);await p.goto('file:///tmp/_app_on.html')}
  else{await p.route('http://valico.test/**',r=>r.fulfill({status:200,contentType:'text/html',body:src}));await p.goto('http://valico.test/')}
  await p.waitForTimeout(700);
  await p.locator('[data-act="help"]').click();await p.waitForTimeout(200);await p.locator('.pop [data-act="about"]').click();await p.waitForTimeout(200);const about=await p.locator('#abLocal').textContent();
  await b.close();return {hits,errs,about};
}
(async()=>{
let r=await run(html);ok(r.hits.length===0,'predefinito: nessuna richiesta ('+r.hits.length+')');ok(/non si collega ad alcun server/.test(r.about),'predefinito: dichiarazione originale');ok(r.errs.length===0,'nessun errore JS '+r.errs);
r=await run(ON);ok(r.hits.length===1,'attivo: una sola richiesta ('+r.hits.length+')');
const u=r.hits[0]&&r.hits[0].url||'';ok(/^https:\/\/prova\.goatcounter\.com\/count\?p=%2F&t=Valico%200\.\d+\.\d+&rnd=\d+$/.test(u),'attivo: indirizzo minimo '+u);
ok(r.hits[0]&&r.hits[0].ref==='','attivo: nessun referrer ('+(r.hits[0]&&r.hits[0].ref)+')');
ok(/conteggio anonimo/.test(r.about)&&!/non si collega ad alcun server/.test(r.about),'attivo: dichiarazione aggiornata');
r=await run(ON,{dnt:true});ok(r.hits.length===0,'Do Not Track: nessuna richiesta');
r=await run(ON,{file:true});ok(r.hits.length===0,'file locale: nessuna richiesta');
r=await run(BAD);ok(r.hits.length===0,'codice non valido: nessuna richiesta');
console.log('ui94 pass',pass,'fail',fail)})();
