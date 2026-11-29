const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m+' | got '+JSON.stringify(a)+' exp '+JSON.stringify(b));
(async()=>{const b=await chromium.launch();const W=ms=>new Promise(r=>setTimeout(r,ms));
const url='file://'+process.cwd()+'/app.html';
async function ctxp(prefs){const c=await b.newContext({viewport:{width:1500,height:900}});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));if(prefs)await p.addInitScript(x=>{if(!localStorage.getItem('seeded89')){localStorage.setItem('gantt.prefs.v1',JSON.stringify(x));localStorage.setItem('seeded89','1')}},prefs);return {c,p}}
const open=(p,id)=>p.evaluate(i=>document.getElementById(i).open,id);
// 1 avvio normale: prima il benvenuto, poi il menu
{const {c,p}=await ctxp();await p.goto(url+'?launch=1');await W(500);
ok(await open(p,'dlgWelcome'),'avvio: si apre il benvenuto');ok(!(await open(p,'dlgStart')),'avvio: il menu non è ancora aperto');
await p.locator('#wlStart').click();await W(300);
ok(!(await open(p,'dlgWelcome'))&&await open(p,'dlgStart'),'dopo il benvenuto compare il menu iniziale');
eq(await p.locator('#dlgStart .stact').allInnerTexts().then(a=>a.map(t=>t.split('\n')[0])),['Nuovo progetto','Apri da una cartella condivisa','Apri un file dal computer','Progetto di esempio'],'voci del menu');
await p.keyboard.press('Escape');await W(200);ok(!(await open(p,'dlgStart')),'Esc chiude il menu');
ok(p.errs.length===0,'nessun errore: '+p.errs.join('|'));await c.close();}
// 2 Esc nel benvenuto: comunque segue il menu
{const {c,p}=await ctxp();await p.goto(url+'?launch=1');await W(500);
await p.keyboard.press('Escape');await W(300);
ok(!(await open(p,'dlgWelcome'))&&await open(p,'dlgStart'),'Esc nel benvenuto: segue il menu');await c.close();}
// 3 benvenuto: Progetto di esempio, nessun menu
{const {c,p}=await ctxp();await p.goto(url+'?launch=1');await W(500);
await p.locator('#wlExample').click();await W(400);
ok(!(await open(p,'dlgWelcome'))&&!(await open(p,'dlgStart')),'esempio dal benvenuto: nessun menu');
ok(await p.evaluate(()=>window.GanttApp.P.items.length)>10,'esempio caricato');await c.close();}
// 4 «Non mostrare più» nel benvenuto: salta il benvenuto, il menu compare
{const {c,p}=await ctxp();await p.goto(url+'?launch=1');await W(500);
await p.locator('#wlNever').check();await p.locator('#wlStart').click();await W(300);
ok(await open(p,'dlgStart'),'dopo la spunta il menu compare comunque');
await p.keyboard.press('Escape');await W(200);
await p.goto(url+'?launch=1');await W(500);
ok(!(await open(p,'dlgWelcome'))&&await open(p,'dlgStart'),'secondo avvio: benvenuto saltato, menu mostrato');
// 5 «Non mostrare più» nel menu: niente all'avvio
await p.locator('#stNever').check();await p.locator('#stClose').click();await W(200);
await p.goto(url+'?launch=1');await W(500);
ok(!(await open(p,'dlgWelcome'))&&!(await open(p,'dlgStart')),'benvenuto e menu disattivati: avvio pulito');await c.close();}
// 6 migrazione: la spunta salvata dalla 0.14 non nasconde più il benvenuto (una sola volta)
{const {c,p}=await ctxp({welcomeOff:true});await p.goto(url+'?launch=1');await W(500);
ok(await open(p,'dlgWelcome'),'migrazione: benvenuto mostrato nonostante la spunta vecchia');
await p.locator('#wlNever').check();await p.locator('#wlStart').click();await W(300);await p.keyboard.press('Escape');await W(200);
await p.goto(url+'?launch=1');await W(500);
ok(!(await open(p,'dlgWelcome')),'migrazione: la nuova spunta viene rispettata');await c.close();}
// 7 menu: nuovo progetto e apertura file
{const {c,p}=await ctxp();await p.goto(url+'?launch=1');await W(500);await p.locator('#wlStart').click();await W(300);
await p.locator('#dlgStart .stact[data-st="Nuovo progetto"]').click();await W(300);
ok(await open(p,'dlgNew'),'menu: Nuovo progetto apre la scelta del tipo');await c.close();}
// 8 scheda Roadmap: avviso di sviluppo
{const {c,p}=await ctxp();await p.goto(url);await W(300);
await p.locator('#hbtns .btn',{hasText:'Nuovo'}).first().click();await W(250);
ok((await p.locator('#dlgNew .kcard',{hasText:'Roadmap'}).innerText()).includes('In sviluppo'),'scheda Roadmap: etichetta In sviluppo');
ok(!(await p.locator('#dlgNew .kcard',{hasText:'Cronoprogramma'}).innerText()).includes('In sviluppo'),'scheda Cronoprogramma: nessuna etichetta');
ok(!(await p.locator('#nwSoon').isVisible()),'Cronoprogramma: avviso nascosto');
await p.locator('#dlgNew .kcard',{hasText:'Roadmap'}).click();await W(150);
ok((await p.locator('#nwSoon').innerText()).includes('in fase di sviluppo'),'Roadmap: avviso di sviluppo visibile');
await p.screenshot({path:'nw89.png'});await c.close();}
console.log('pass',pass,'fail',fail);await b.close()})();
