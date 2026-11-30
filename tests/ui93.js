// Invio nell'editor del nome: conferma e passa alla riga sotto (se esiste); Ctrl/Alt+Invio crea una nuova riga
const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
(async()=>{const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});const p=await b.newPage({viewport:{width:1700,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('gantt.prefs.v1',JSON.stringify({detailsOpen:false,welcomeOff:true,startOff:true,flowV:2}))}catch(e){}});
await p.goto('file://'+process.cwd()+'/app.html');await p.waitForTimeout(400);const W=ms=>p.waitForTimeout(ms);const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>GanttApp.act.loadExample());await W(500);
await ev(()=>{const r=document.querySelectorAll('#tlBody .trow.emp');if(r.length)r[0].scrollIntoView({block:'center'})});await W(200);
const n0=await ev(()=>GanttApp.P.items.length);
const ypos=()=>ev(()=>{for(const r of document.querySelectorAll('#tlBody .trow')){const bb=r.getBoundingClientRect();if(!r.querySelector('.bx')&&bb.top>150&&bb.bottom<850)return bb.top+bb.height/2}});
const cx=await ev(()=>{const c=document.querySelector('#tlCv').getBoundingClientRect();return c.left+c.width*0.5});
// 1) disegno una barra, scrivo il nome, Invio: nessuna nuova riga, editor chiuso
let y=await ypos();await p.mouse.move(cx,y);await p.mouse.down();await p.mouse.move(cx+80,y,{steps:4});await p.mouse.up();await W(300);
ok(await p.locator('#itemsBody input[type=text]').count()===1,'editor del nome aperto dopo il disegno');
await p.keyboard.type('Alfa');await p.keyboard.press('Enter');await W(300);
const n1=await ev(()=>GanttApp.P.items.length);
ok(n1===n0+1,'Invio non crea una nuova riga ('+n0+'->'+n1+')');
ok(await p.locator('#itemsBody input[type=text]').count()===0,'editor chiuso dopo Invio');
const nm=await ev(()=>GanttApp.P.items[GanttApp.P.items.length-1].name);ok(nm==='Alfa','nome confermato: '+nm);
// 2) si può disegnare ancora subito
y=await ypos();await p.mouse.move(cx,y);await p.mouse.down();await p.mouse.move(cx+60,y,{steps:4});await p.mouse.up();await W(300);
await p.keyboard.type('Beta');await p.keyboard.press('Control+Enter');await W(300);
const n2=await ev(()=>GanttApp.P.items.length);
ok(n2===n1+2,'Ctrl+Invio crea una nuova riga e la apre in modifica ('+n1+'->'+n2+')');
ok(await p.locator('#itemsBody input[type=text]').count()===1,'nuovo editor aperto');
await p.keyboard.type('Gamma');await p.keyboard.press('Alt+Enter');await W(300);
const n3=await ev(()=>GanttApp.P.items.length);ok(n3===n2+1,'Alt+Invio crea una nuova riga ('+n2+'->'+n3+')');
await p.keyboard.type('Delta');await p.keyboard.press('Enter');await W(300);
const n4=await ev(()=>GanttApp.P.items.length);ok(n4===n3,'Invio sull\'ultima riga: nessuna nuova riga');
// 3) Invio su una riga con una sotto: passa alla riga sotto (cella attiva)
const ids=await ev(()=>GanttApp.P.items.map(i=>i.uid));
await ev((u)=>GanttApp.setActive?GanttApp.setActive(u,'name','single'):0,ids[0]);
await p.locator('#itemsBody .row[data-uid="'+ids[0]+'"] .c-name .t').dblclick();await W(200);
await p.keyboard.press('Enter');await W(250);
const act=await ev(()=>{const a=document.querySelector('#itemsBody .c.act');return a?a.closest('.row').getAttribute('data-uid'):null});
ok(act===ids[1],'Invio con riga sotto: cella attiva sulla riga successiva '+act);
ok((await ev(()=>GanttApp.P.items.length))===n4,'nessuna riga creata');
ok(errs.length===0,'nessun errore JS '+errs.join('|'));
console.log('ui93 pass',pass,'fail',fail);await b.close()})();
