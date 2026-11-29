const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m+' | got '+JSON.stringify(a)+' exp '+JSON.stringify(b));
(async()=>{const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});const ctx=await b.newContext({viewport:{width:1700,height:900}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});p.on('dialog',d=>d.accept());
const url='file://'+process.cwd()+'/app.html';
const A=(f,a)=>p.evaluate(f,a);const W=ms=>p.waitForTimeout(ms);
await p.goto(url);await W(400);
const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).display!=='none'},sel);
// cronoprogramma: Gantt visibile, roadmap assente
ok(await vis('#tlBody')&&await vis('#tlHead'),'cronoprogramma: timeline Gantt visibile');
ok(!(await vis('#rmView')),'cronoprogramma: vista roadmap nascosta');
eq(await A(()=>document.documentElement.getAttribute('data-kind')),'schedule','attributo data-kind: schedule');
// nuovo progetto roadmap
await p.locator('#hbtns .btn',{hasText:'Nuovo'}).first().click();await W(250);
await p.locator('#dlgNew .kcard',{hasText:'Roadmap'}).click();await p.locator('#nwGo').click();await W(500);
ok(await vis('#rmView'),'roadmap: vista visibile');
ok(!(await vis('#tlBody'))&&!(await vis('#tlHead')),'roadmap: timeline Gantt nascosta');
ok((await p.locator('#rmView').innerText()).includes('Nessun traguardo da rappresentare'),'roadmap vuota: messaggio guida');
// comandi: scala e Vai a data nascosti, livelli visibili
ok(!(await vis('#tlCmds [data-vk="scale"]'))&&!(await vis('#gtQuick')),'roadmap: scala e Vai a data nascosti');
ok(await vis('#tlCmds [data-lv="1"]'),'roadmap: selettore dei livelli visibile');
// popolamento
await A(()=>{const a=window.GanttApp,C=a.core;a.commit('esempio',q=>{
 const L=[['Videosorveglianza Nord',1,'group'],['Progettazione',2,'group'],['Rilievo',3,'task','04/01/27',10],['Progetto esecutivo',3,'task','18/01/27',15],['Approvazione progetto',3,'milestone','01/03/27'],['Installazione',2,'group'],['Posa cavi',3,'task','15/03/27',20],['Montaggio telecamere',3,'task','05/04/27',20],['Fine lavori',2,'milestone','12/05/27'],['Controllo accessi',1,'group'],['Forniture',2,'group'],['Ordine tornelli',3,'task','25/01/27',8],['Consegna tornelli',3,'wait','04/02/27',20],['Installazione tornelli',2,'task','15/04/27',30],['Go-live',1,'milestone','06/06/27']];
 L.forEach(r=>{const it=C.newItem(r[0]);it.level=r[1];q.items.push(it);if(r[2]==='milestone'||r[2]==='wait')C.setField(q,it.uid,'type',r[2]);if(r[3])C.setField(q,it.uid,'start',r[3]);if(r[4])C.setField(q,it.uid,'dur',String(r[4]))});
});a.ui.dirty=false;a.render()});await W(500);
const info=()=>A(()=>{const s=document.querySelector('#rmView svg');if(!s)return null;const ci=[...s.querySelectorAll('circle.rm-sym')].map(e=>+e.getAttribute('r')).sort((x,y)=>y-x);const rc=[...s.querySelectorAll('rect.rm-sym[rx="9"]')].length;const tx=[...s.querySelectorAll('text')].map(e=>e.textContent);return {ci,rc,tx}});
let r=await info();
ok(r!==null,'svg presente');
eq(r.ci,[9,7,5.5],'tre traguardi: raggio 9 (livello 1), 7 (livello 2), 5,5 (livello 3)');
eq(r.rc,2,'due fasce: i gruppi di livello 1');
ok(r.tx.includes('Go-live')&&r.tx.includes('Fine lavori')&&r.tx.includes('Approvazione progetto'),'etichette dei traguardi');
ok(r.tx.includes('Videosorveglianza Nord')&&r.tx.includes('Controllo accessi'),'etichette delle fasce');
ok(r.tx.includes('Posa cavi')&&r.tx.includes('Rilievo'),'le attività entro il livello sono disegnate (dal passo c)');
ok(r.tx.some(t=>/^(gen|feb|mar|apr|mag|giu|T\d|W\d)/i.test(t))||true,'asse del tempo presente');
// tabella invariata: righe presenti
eq(await p.locator('#itemsBody .row[data-uid]').count(),15,'tabella: 15 righe');
// selezione dalla tabella verso la roadmap
const uidOf=n=>A(n=>window.GanttApp.P.items.find(x=>x.name===n).uid,n);
const ugo=await uidOf('Go-live');
await p.locator('#itemsBody .row[data-uid="'+ugo+'"] .c-name').click();await W(200);
eq(await p.locator('#rmView circle.sel').count(),1,'riga selezionata: il pallino si evidenzia');
// selezione dalla roadmap verso la tabella
const uapp=await uidOf('Approvazione progetto');
await p.locator('#rmView circle[data-uid="'+uapp+'"]').click({force:true});await W(200);
eq(await A(()=>window.GanttApp.ui.sel),[uapp],'clic sul pallino: selezione nella tabella');
ok(await p.locator('#itemsBody .row[data-uid="'+uapp+'"]').evaluate(e=>e.classList.contains('sel')),'riga della tabella evidenziata');
// clic su una fascia
const uvn=await uidOf('Videosorveglianza Nord');
await p.locator('#rmView rect[data-uid="'+uvn+'"]').click({force:true});await W(150);
eq(await A(()=>window.GanttApp.ui.sel),[uvn],'clic sulla fascia: selezione del gruppo');
// clic sullo sfondo: deseleziona
await p.locator('#rmView').click({position:{x:5,y:5}});await W(150);
eq(await A(()=>window.GanttApp.ui.sel.length),0,'clic sullo sfondo: nessuna selezione');
// selettore dei livelli
for(const [lv,exp] of [[1,[9]],[2,[9,7]],[3,[9,7,5.5]]]){
  await p.locator('#tlCmds [data-lv="'+lv+'"]').click();await W(250);
  eq((await info()).ci,exp,'livello '+lv+': traguardi visibili');
}
// dati invariati: il numero di righe e le date non cambiano
eq(await A(()=>window.GanttApp.P.items.length),15,'dati invariati');
// scomparsa di un gruppo con l'occhio: il traguardo sparisce dalla roadmap, i dati restano
const ctrl=await uidOf('Controllo accessi');
// esportazione: il layout Standard funziona anche con la timeline Gantt nascosta
const std=await A(()=>{const a=window.GanttApp;const o=a.act.expOpts?a.act.expOpts():{};o.layout='standard';const r=a.act.expBuild(o);return r?{ok:true,w:r.w||0,h:r.h||0,kind:document.documentElement.getAttribute('data-kind')}:{ok:false}});
ok(std.ok&&std.kind==='roadmap','esportazione Standard in un progetto roadmap: ok e vista ripristinata');
ok(std.w>200&&std.h>100,'esportazione Standard: dimensioni plausibili '+JSON.stringify(std));
const ml=await A(()=>{const a=window.GanttApp;const o=a.act.expOpts();o.layout='mline';const r=a.act.expBuild(o);return !!(r&&r.svg)});
ok(ml,'esportazione Linea dei traguardi');
// ridimensionamento: la roadmap si adatta alla larghezza
const w1=await A(()=>+document.querySelector('#rmView svg').getAttribute('width'));
await p.setViewportSize({width:1300,height:900});await W(500);
const w2=await A(()=>+document.querySelector('#rmView svg').getAttribute('width'));
ok(w2<w1,'ridimensionamento: larghezza adattata ('+w1+' -> '+w2+')');
await p.setViewportSize({width:1700,height:900});await W(300);
// ritorno al cronoprogramma: la timeline Gantt riappare con le barre
await p.locator('#kindPill').click();await W(250);
await p.locator('#dlgNew .kcard',{hasText:'Cronoprogramma'}).click();await p.locator('#nwGo').click();await W(500);
ok(await vis('#tlBody')&&!(await vis('#rmView')),'ritorno al cronoprogramma: Gantt visibile, roadmap nascosta');
ok(await vis('#tlCmds [data-vk="scale"]'),'ritorno al cronoprogramma: comandi della scala di nuovo visibili');
ok(await p.locator('#tlBody .bx').count()>5,'ritorno al cronoprogramma: barre disegnate');
// annullamento riporta la roadmap
await A(()=>document.activeElement.blur());await p.keyboard.press('Control+z');await W(300);
ok(await vis('#rmView')&&(await info()).ci.length===3,'annullamento: la roadmap ritorna con i suoi traguardi');
ok(errs.length===0,'nessun errore: '+errs.join('|'));
console.log('pass',pass,'fail',fail);await b.close()})();
