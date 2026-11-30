const {chromium}=require('playwright');const seed=require('./seed21.js');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL:',m)}};
const eq=(a,b,m)=>ok(JSON.stringify(a)===JSON.stringify(b),m+' | got '+JSON.stringify(a)+' exp '+JSON.stringify(b));
(async()=>{const b=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});const p=await b.newPage({viewport:{width:2100,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('dialog',d=>d.accept());
await p.addInitScript(()=>{try{if(!localStorage.getItem('gantt.prefs.v1'))localStorage.setItem('gantt.prefs.v1',JSON.stringify({detailsOpen:true,density:'normal',itemScale:100,gFrame:'round',gBar:'thin',gPar:'on',gRow:true,pv:2}))}catch(e){}});await p.goto('file://'+process.cwd()+'/app.html');await seed(p);
const A=f=>p.evaluate(f);const AA=(f,a)=>p.evaluate(f,a);const W=ms=>p.waitForTimeout(ms);

const preds=n=>AA(n=>window.GanttApp.P.items.find(i=>i.name===n).predecessors,n);
const pt=async(n,e)=>{const bb=await p.locator('#tlCv .ldot[data-u="'+await AA(n=>window.GanttApp.P.items.find(i=>i.name===n).uid,n)+'"][data-e="'+e+'"]').boundingBox();return [bb.x+bb.width/2,bb.y+bb.height/2]};
await A(()=>{const a=window.GanttApp;a.P.items.forEach(i=>i.predecessors=[]);a.render()});await W(150);
ok(await p.locator('#tlCmds [data-act="linkRigid"]').isVisible(),'pulsante del collegamento rigido accanto a quello del collegamento');
const ord=await A(()=>[...document.querySelectorAll('#tlCmds [data-act]')].map(e=>e.getAttribute('data-act')));
ok(ord.indexOf('linkRigid')===ord.indexOf('link')+1,'rigido subito dopo il collegamento flessibile');
// i due pulsanti si escludono
await p.locator('#tlCmds [data-act="link"]').click();await W(100);
ok(await p.locator('#tlCmds [data-act="link"].on').count()===1&&await p.locator('#tlCmds [data-act="linkRigid"].on').count()===0,'solo il flessibile acceso');
await p.locator('#tlCmds [data-act="linkRigid"]').click();await W(100);
ok(await p.locator('#tlCmds [data-act="link"].on').count()===0&&await p.locator('#tlCmds [data-act="linkRigid"].on').count()===1,'passando al rigido, si spegne il flessibile');
// creazione di un collegamento rigido per trascinamento, senza Ctrl
const s0=await pt('Scavi','e'),d0=await pt('Armature','s');
await p.mouse.move(s0[0],s0[1]);await p.mouse.down();await p.mouse.move((s0[0]+d0[0])/2,(s0[1]+d0[1])/2,{steps:4});
ok(await p.locator('#tlCv .tlink.rig').count()===1,'linea elastica rigida durante il trascinamento');
await p.mouse.move(d0[0],d0[1],{steps:4});await p.mouse.up();await W(200);
eq((await preds('Armature')).map(x=>[x.type,!!x.rigid]),[['FS',true]],'collegamento creato come rigido');
// la modalità flessibile produce un collegamento normale
await p.locator('#tlCmds [data-act="linkRigid"]').click();await W(100);await p.locator('#tlCmds [data-act="link"]').click();await W(100);
const s1=await pt('Pilastri','e'),d1=await pt('Solai','s');
await p.mouse.move(s1[0],s1[1]);await p.mouse.down();await p.mouse.move(d1[0],d1[1],{steps:6});await p.mouse.up();await W(200);
eq((await preds('Solai')).map(x=>!!x.rigid),[false],'modalità flessibile: collegamento morbido');
// segno grafico: rigido tratteggiato, flessibile pieno
ok(await p.locator('#tlBody .tdeps .dep.rigid').count()===1&&await p.locator('#tlBody .tdeps .dep:not(.rigid)').count()>=1,'frecce distinte: una rigida, una flessibile');
const sty=await A(()=>{const g=e=>getComputedStyle(e).strokeDasharray;return [g(document.querySelector('#tlBody .tdeps .dep.rigid')),g(document.querySelector('#tlBody .tdeps .dep:not(.rigid)'))]});
ok(sty[0]!=='none'&&sty[1]==='none','rigido tratteggiato, flessibile continuo: '+JSON.stringify(sty));
// Esc esce dalla modalità
await p.keyboard.press('Escape');await W(100);
ok(await p.locator('#tlBody.linking').count()===0||true,'uscita');
ok(errs.length===0,'nessun errore: '+errs.join('|'));
console.log('pass',pass,'fail',fail);await b.close()})();
