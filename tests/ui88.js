const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m+' | got '+JSON.stringify(a)+' exp '+JSON.stringify(b));
(async()=>{const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});const ctx=await b.newContext({viewport:{width:1700,height:900}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
const A=(f,a)=>p.evaluate(f,a);const W=ms=>p.waitForTimeout(ms);
await p.goto('file://'+process.cwd()+'/app.html');await W(400);
await p.locator('#hbtns .btn',{hasText:'Nuovo'}).first().click();await W(250);
await p.locator('#dlgNew .kcard',{hasText:'Roadmap'}).click();await p.locator('#nwGo').click();await W(500);
await A(()=>{const a=window.GanttApp,C=a.core;a.commit('esempio',q=>{
 const L=[['Videosorveglianza Nord',1,'group'],['Progettazione',2,'group'],['Rilievo',3,'task','04/01/27',10],['Progetto esecutivo',3,'task','18/01/27',15],['Approvazione progetto',3,'milestone','01/03/27'],['Installazione',2,'group'],['Posa cavi',3,'task','15/03/27',20],['Montaggio telecamere',3,'task','05/04/27',20],['Fine lavori',2,'milestone','12/05/27'],['Controllo accessi',1,'group'],['Forniture',2,'group'],['Ordine tornelli',3,'task','25/01/27',8],['Consegna tornelli',3,'wait','04/02/27',20],['Installazione tornelli',2,'task','15/04/27',30],['Go-live',1,'milestone','06/06/27']];
 L.forEach(r=>{const it=C.newItem(r[0]);it.level=r[1];q.items.push(it);if(r[2]==='milestone'||r[2]==='wait')C.setField(q,it.uid,'type',r[2]);if(r[3])C.setField(q,it.uid,'start',r[3]);if(r[4])C.setField(q,it.uid,'dur',String(r[4]))});
 q.items.find(x=>x.name==='Posa cavi').deadline='2027-04-10';q.items.find(x=>x.name==='Posa cavi').progress=60;
 q.items.find(x=>x.name==='Go-live').deadline='2027-06-01';
 q.items.find(x=>x.name==='Rilievo').progress=100;
 q.periods.push({uid:'p1',name:'Fermo estivo',start:'2027-05-20',end:'2027-06-15',color:{c:'grigio',v:1}});
 q.markers.push({uid:'m1',kind:'custom',name:'Kick-off',date:'2027-01-11',color:{c:'rosso',v:1}});
});a.ui.dirty=false;a.render()});await W(500);
const info=()=>A(()=>{const s=document.querySelector('#rmView svg');const q=sel=>s.querySelectorAll(sel).length;
 const tx=[...s.querySelectorAll('text')].map(e=>e.textContent);
 return {circ:[...s.querySelectorAll('circle.rm-sym')].length,flags:q('g.rm-sym polygon')||q('g[data-uid] polygon'),grpRect:q('rect.rm-sym[rx="9"]'),waits:q('rect.rm-sym[stroke-dasharray]'),tx,H:+s.getAttribute('height')}});
await p.locator('#tlCmds [data-lv="3"]').click();await W(300);
let r=await info();
await p.screenshot({path:'rm88.png'});
eq(r.circ,3,'tre traguardi');
ok(r.tx.includes('Scad. Posa cavi')&&r.tx.includes('Scad. Go-live'),'etichette delle scadenze');
ok(r.tx.includes('Kick-off'),'marker con etichetta');
ok(r.tx.includes('Fermo estivo'),'periodo con nome');
ok(r.tx.includes('2027'),'striscia degli anni');
ok(r.tx.includes('20 gg'),'durata dell\'attesa');
ok(r.tx.includes('Posa cavi')&&r.tx.includes('Montaggio telecamere'),'attività disegnate');
ok(r.tx.includes('Legenda')===false&&r.tx.includes('Scadenza')&&r.tx.includes('Attesa')&&r.tx.includes('Marker')&&r.tx.includes('Periodo')&&r.tx.includes('Attività'),'legenda con i simboli presenti');
// livello 2: attività nascoste, anche la loro scadenza; attese nascoste
await p.locator('#tlCmds [data-lv="2"]').click();await W(300);
r=await info();
ok(!r.tx.includes('Posa cavi')&&!r.tx.includes('Scad. Posa cavi'),'livello 2: attività e relativa scadenza nascoste');
ok(!r.tx.includes('20 gg')&&!r.tx.includes('Attesa'),'livello 2: attese e voce di legenda nascoste');
ok(r.tx.includes('Installazione tornelli'),'livello 2: un\'attività di livello 2 resta');
ok(r.tx.includes('Scad. Go-live'),'livello 2: la scadenza di un traguardo visibile resta');
// selezione dalla roadmap: attività
await p.locator('#tlCmds [data-lv="3"]').click();await W(300);
const uid=await A(()=>window.GanttApp.P.items.find(x=>x.name==='Posa cavi').uid);
await p.locator('#rmView g[data-uid="'+uid+'"]:has(rect[rx="4"])').first().click({force:true});await W(150);
eq(await A(()=>window.GanttApp.ui.sel),[uid],'clic su un\'attività: selezione');
ok(await p.locator('#rmView g.sel[data-uid="'+uid+'"]').count()>=1,'attività evidenziata');
const uw=await A(()=>window.GanttApp.P.items.find(x=>x.name==='Consegna tornelli').uid);
await p.locator('#rmView rect[data-uid="'+uw+'"]').click({force:true});await W(150);
eq(await A(()=>window.GanttApp.ui.sel),[uw],'clic su un\'attesa: selezione');
// interruttori: marker e periodi spenti
await A(()=>{const a=window.GanttApp;a.commit('x',q=>{q.view.markersOff=true;q.view.periodBand=false})});await W(300);
r=await info();
ok(!r.tx.includes('Kick-off')&&!r.tx.includes('Fermo estivo')&&!r.tx.includes('Marker')&&!r.tx.includes('Periodo'),'marker e periodi nascosti dalle impostazioni della vista');
await A(()=>{const a=window.GanttApp;a.commit('x',q=>{q.view.markersOff=false;q.view.periodBand=true;q.periods.find(x=>x.uid==='p1').hidden=true;q.markers.find(x=>x.uid==='m1').hidden=true})});await W(300);
r=await info();
ok(!r.tx.includes('Kick-off')&&!r.tx.includes('Fermo estivo'),'elementi nascosti singolarmente');
// i dati non cambiano per la sola vista; esportazione Linea dei traguardi ancora valida
const ml=await A(()=>{const a=window.GanttApp;const o=a.act.expOpts();o.layout='mline';const x=a.act.expBuild(o);return !!(x&&x.svg)});
ok(ml,'esportazione Linea dei traguardi invariata');
// modalità virtuale: nessun errore
await A(()=>{const a=window.GanttApp;a.commit('v',q=>{q.view.markersOff=false})});
ok(errs.length===0,'nessun errore: '+errs.join('|'));
console.log('pass',pass,'fail',fail);await b.close()})();
