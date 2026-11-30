const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m+' | got '+JSON.stringify(a)+' exp '+JSON.stringify(b));
(async()=>{const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});const ctx=await b.newContext({viewport:{width:1700,height:900},permissions:b.browserType().name()==='chromium'?['clipboard-read','clipboard-write']:[]});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
const A=(f,a)=>p.evaluate(f,a);const W=ms=>p.waitForTimeout(ms);
await p.goto('file://'+process.cwd()+'/app.html');await W(400);
await A(()=>{const a=window.GanttApp,C=a.core;a.commit('s',q=>{
 [['A',1,'04/01/27'],['B',2,'04/01/27',5],['C',2,'11/01/27',5],['D',1,'25/01/27',3],['E',1,'01/02/27',4]].forEach(r=>{const it=C.newItem(r[0]);it.level=r[1];q.items.push(it);if(r[2]&&r[3]){C.setField(q,it.uid,'start',r[2]);C.setField(q,it.uid,'dur',String(r[3]))}});
 C.setField(q,q.items[2].uid,'preds','2');C.setField(q,q.items[4].uid,'preds','3');
});a.ui.dirty=false;a.render()});await W(300);
const names=()=>A(()=>window.GanttApp.P.items.map(i=>i.name+':'+i.level));
const sel=async(nms)=>{await A(n=>{const a=window.GanttApp;a.ui.sel=n.map(x=>a.P.items.find(i=>i.name===x).uid);a.ui.anchor=a.ui.sel[0];a.ui.rowSel=true;a.ui.cell=null;a.render();document.activeElement&&document.activeElement.blur&&document.activeElement.blur()},nms);await W(120)};
eq(await names(),['A:1','B:2','C:2','D:1','E:1'],'dati iniziali');
// copia del gruppo A e incolla dopo E
await sel(['A']);await p.keyboard.press('Control+c');await W(150);
eq(await A(()=>window.GanttApp.ui.clip&&window.GanttApp.ui.clip.rows.length),3,'copia: il gruppo A porta con sé B e C');
const clip=await A(()=>navigator.clipboard.readText().catch(()=>null));
if(clip!==null)ok(/^1\t1\tGruppo\tA/.test(clip)&&clip.split('\n').length===3,'negli appunti di sistema: testo tabulato, 3 righe');
await sel(['E']);await p.keyboard.press('Control+v');await W(250);
eq(await names(),['A:1','B:2','C:2','D:1','E:1','A:1','B:2','C:2'],'incolla dopo E: stesso livello');
const ids=await A(()=>window.GanttApp.P.items.map(i=>i.uid));ok(new Set(ids).size===8,'identificativi tutti diversi');
const preds=await A(()=>{const P=window.GanttApp.P;const nb=P.items[6].uid,nc=P.items[7];return {int:(nc.predecessors||[]).map(x=>x.uid===nb),extOld:(P.items[2].predecessors||[]).length}});
eq(preds,{int:[true],extOld:1},'collegamento interno ricostruito sulle copie, originali intatti');
eq(await A(()=>window.GanttApp.ui.sel.length),3,'le righe incollate sono selezionate');
// annullamento in un solo passo
await A(()=>document.activeElement.blur());await p.keyboard.press('Control+z');await W(250);
eq((await names()).length,5,'annulla: un solo passo');
// incolla dentro un gruppo (dopo B, livello 2): il blocco scende di un livello
await sel(['B']);await p.keyboard.press('Control+v');await W(250);
eq((await names()).slice(0,6),['A:1','B:2','A:2','B:3','C:3','C:2'],'incolla dopo una riga di livello 2: livelli adattati');
await A(()=>document.activeElement.blur());await p.keyboard.press('Control+z');await W(200);
// taglia E e incolla dopo il gruppo A: spostamento con collegamenti e identificativi invariati
const eU=await A(()=>window.GanttApp.P.items.find(i=>i.name==='E').uid), eP=await A(()=>JSON.stringify(window.GanttApp.P.items.find(i=>i.name==='E').predecessors));
await sel(['E']);await p.keyboard.press('Control+x');await W(150);
await sel(['A']);await p.keyboard.press('Control+v');await W(250);
eq(await names(),['A:1','B:2','C:2','E:1','D:1'],'taglia e incolla: E è ora dopo il gruppo A');
eq(await A(()=>JSON.stringify(window.GanttApp.P.items[3].predecessors)),eP,'collegamenti di E invariati');
ok(await A(u=>window.GanttApp.P.items[3].uid===u,eU),'stesso identificativo dopo lo spostamento');
ok(await A(()=>window.GanttApp.ui.clip===null),'dopo lo spostamento gli appunti sono vuoti');
await A(()=>document.activeElement.blur());await p.keyboard.press('Control+z');await W(250);
eq(await names(),['A:1','B:2','C:2','D:1','E:1'],'annulla lo spostamento');
// taglia e incolla su sé stesso: rifiutato
await sel(['A']);await p.keyboard.press('Control+x');await W(150);await sel(['B']);await p.keyboard.press('Control+v');await W(250);
eq(await names(),['A:1','B:2','C:2','D:1','E:1'],'incolla dentro le righe tagliate: nessuna modifica');
ok(/non faccia parte|tagliate/.test(await A(()=>document.getElementById('toast').textContent)),'messaggio per destinazione non valida');
// modalità cella: Ctrl+C non tocca gli appunti di righe
await A(()=>{window.GanttApp.ui.clip=null});
await p.locator('#itemsBody .row[data-uid] .c-name').nth(1).click();await W(150);
await p.keyboard.press('Control+c');await W(150);
ok(await A(()=>window.GanttApp.ui.clip===null),'con una cella attiva Ctrl+C copia la cella, non le righe');
// voci nel menu della riga
await sel(['D']);
const menu=await A(()=>window.GanttApp.act&&0);
ok(errs.length===0,'nessun errore: '+errs.join('|'));
console.log('pass',pass,'fail',fail);await b.close()})();
