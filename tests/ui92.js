// disegno rapido: simbolo del tipo accanto al puntatore, scelto con 1-4 prima di disegnare
const {chromium}=require('playwright');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
(async()=>{const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});const p=await b.newPage({viewport:{width:1700,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('gantt.prefs.v1',JSON.stringify({detailsOpen:false,welcomeOff:true,startOff:true,flowV:2}))}catch(e){}});
await p.goto('file://'+process.cwd()+'/app.html');await p.waitForTimeout(400);const W=ms=>p.waitForTimeout(ms);const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>GanttApp.act.loadExample());await W(500);
await ev(()=>{const r=document.querySelectorAll('#tlBody .trow.emp');if(r.length)r[0].scrollIntoView({block:'center'})});await W(200);
// riga vuota in coda: ne aggiungo una per avere area di disegno libera
const geo=await ev(()=>{const rows=[...document.querySelectorAll('#tlBody .trow')];const r=rows[0].getBoundingClientRect();const cv=document.querySelector('#tlCv').getBoundingClientRect();return {x:cv.left+cv.width*0.5,y:r.top+r.height/2,n:rows.length}});
const cnt0=await ev(()=>GanttApp.P.items.length);
// 1) il simbolo compare sull'area vuota (cerco una riga priva di barre sotto il cursore)
const emptyPos=await ev(()=>{const rows=[...document.querySelectorAll('#tlBody .trow')];for(const r of rows){const bb=r.getBoundingClientRect();if(bb.height<4)continue;if(r.querySelector('.bx')||bb.top<150||bb.bottom>850)continue;return {y:bb.top+bb.height/2}}return null});
const y=emptyPos?emptyPos.y:geo.y;
await p.mouse.move(geo.x,y);await p.mouse.move(geo.x+5,y+1);await W(100);
const vis=()=>ev(()=>{const e=document.querySelector('.drawcur');return e?{d:getComputedStyle(e).display,t:e.getAttribute('data-type'),armed:e.classList.contains('armed'),x:e.getBoundingClientRect().left,y:e.getBoundingClientRect().top}:null});
let v=await vis();ok(v&&v.d!=='none'&&v.t==='task','simbolo visibile, tipo predefinito attività: '+JSON.stringify(v));
ok(v&&v.x>geo.x&&v.y>y,'posizionato in basso a destra del puntatore');
// 2) tasti 1-4 cambiano il simbolo
for(const [k,t] of [['2','milestone'],['3','indication'],['4','wait'],['1','task']]){await p.keyboard.press(k);await W(60);v=await vis();ok(v&&v.t===t&&v.armed,'tasto '+k+' -> '+t+' '+JSON.stringify(v))}
// 3) Esc annulla la scelta
await p.keyboard.press('2');await p.keyboard.press('Escape');await W(60);v=await vis();ok(v&&!v.armed&&v.t==='task','Esc annulla la scelta');
// 4) disegno con tipo armato: milestone con un clic
await p.keyboard.press('2');await W(60);
await p.mouse.down();await W(60);await p.mouse.up();await W(300);
const last=await ev(()=>{const it=GanttApp.P.items;return it[it.length-1]});
const cnt1=await ev(()=>GanttApp.P.items.length);
ok(cnt1===cnt0+1,'creato un item ('+cnt0+'->'+cnt1+')');
ok(last&&last.type==='milestone','tipo milestone: '+(last&&last.type));
await p.keyboard.press('Escape');await W(150);
v=await vis();ok(v&&!v.armed,'dopo il disegno la scelta è azzerata');
// 5) indicazione trascinando
await p.mouse.move(geo.x,y+0);await W(50);
const emp2=await ev(()=>{const rows=[...document.querySelectorAll('#tlBody .trow')];for(const r of rows){const bb=r.getBoundingClientRect();if(bb.height<4)continue;if(r.querySelector('.bx')||bb.top<150||bb.bottom>850)continue;return {y:bb.top+bb.height/2}}return null});
const y2=emp2?emp2.y:y;await p.mouse.move(geo.x,y2);await W(50);await p.keyboard.press('3');await W(50);
await p.mouse.down();await p.mouse.move(geo.x+90,y2,{steps:5});await p.mouse.up();await W(300);
const l2=await ev(()=>{const it=GanttApp.P.items;return it[it.length-1]});
ok(l2&&l2.type==='indication','indicazione disegnata: '+(l2&&l2.type));
await p.keyboard.press('Escape');await W(100);
// 6) comportamento nel disegno invariato: tasto 4 durante il trascinamento
await p.mouse.move(geo.x,y2);await W(50);
const emp3=await ev(()=>{const rows=[...document.querySelectorAll('#tlBody .trow')];for(const r of rows){const bb=r.getBoundingClientRect();if(bb.height<4)continue;if(r.querySelector('.bx')||bb.top<150||bb.bottom>850)continue;return {y:bb.top+bb.height/2}}return null});
const y3=emp3?emp3.y:y2;await p.mouse.move(geo.x,y3);await p.mouse.down();await p.mouse.move(geo.x+80,y3,{steps:4});await p.keyboard.press('4');await p.mouse.up();await W(300);
const l3=await ev(()=>{const it=GanttApp.P.items;return it[it.length-1]});
ok(l3&&l3.type==='wait','tasto 4 durante il trascinamento: '+(l3&&l3.type));
await p.keyboard.press('Escape');
// 7) il simbolo scompare fuori dalla timeline e sopra le barre
await p.mouse.move(20,20);await W(100);v=await vis();ok(v&&v.d==='none','nascosto fuori dalla timeline');
// 8) digitare 1-4 in un campo non cambia il tipo
ok(errs.length===0,'nessun errore JS '+errs.join('|'));
console.log('ui92 pass',pass,'fail',fail);await b.close()})();
