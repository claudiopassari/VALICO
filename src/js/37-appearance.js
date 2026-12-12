/* ===================== Aspetto: tema e carattere ===================== */
var THEMES = [{"id":"dark","label":"Notte","group":"Scuri","dark":true,"v":{"bg":"#141416","panel":"#1f1f23","panel2":"#1a1a1d","line":"#323238","text":"#f2f2f5","muted":"#9b9ba3","accent":"#4c9aff","accent2":"#16304f","rowhov":"#2a2a30","guide":"#5d5d66","danger":"#ff6b60","onacc":"#ffffff"}},{"id":"valico","label":"Valico","group":"Scuri","dark":true,"v":{"bg":"#17191c","panel":"#22262a","panel2":"#1d2024","line":"#353b42","text":"#eef3f6","muted":"#a0abb4","accent":"#9fd8ef","accent2":"#26424f","rowhov":"#2c3237","guide":"#66717a","danger":"#ff7a70","onacc":"#0c1d26"}},{"id":"graphite","label":"Grafite","group":"Scuri","dark":true,"v":{"bg":"#151515","panel":"#202020","panel2":"#1b1b1b","line":"#363636","text":"#ececec","muted":"#a3a3a3","accent":"#8fb4d9","accent2":"#2b3947","rowhov":"#2a2a2a","guide":"#5e5e5e","danger":"#ff7a70","onacc":"#101820"}},{"id":"slate","label":"Ardesia","group":"Scuri","dark":true,"v":{"bg":"#2f3236","panel":"#3a3e43","panel2":"#353a3e","line":"#4e545a","text":"#eef0f2","muted":"#b3b8be","accent":"#8ab8e6","accent2":"#3f5469","rowhov":"#454a50","guide":"#7a8189","danger":"#ff8f85","onacc":"#0f1a26"}},{"id":"ink","label":"Inchiostro","group":"Scuri","dark":true,"v":{"bg":"#0b1020","panel":"#121a2e","panel2":"#0f1627","line":"#243049","text":"#e8edf8","muted":"#93a1bf","accent":"#5b9dff","accent2":"#17294d","rowhov":"#1a2540","guide":"#46567a","danger":"#ff7a70","onacc":"#06101f"}},{"id":"ocean","label":"Oceano","group":"Scuri","dark":true,"v":{"bg":"#0a1620","panel":"#0f2230","panel2":"#0c1b27","line":"#1d3a4e","text":"#e6f3fa","muted":"#8fb0c4","accent":"#38bdf8","accent2":"#0f3b55","rowhov":"#143048","guide":"#3f6680","danger":"#ff7a70","onacc":"#04141d"}},{"id":"forest","label":"Foresta","group":"Scuri","dark":true,"v":{"bg":"#0f1512","panel":"#16201b","panel2":"#121a16","line":"#27382f","text":"#e6f0ea","muted":"#93ac9e","accent":"#4fcf91","accent2":"#15382a","rowhov":"#1e2d25","guide":"#4d6a5b","danger":"#ff7a70","onacc":"#06150e"}},{"id":"amethyst","label":"Ametista","group":"Scuri","dark":true,"v":{"bg":"#15111c","panel":"#1e1829","panel2":"#191423","line":"#342b47","text":"#efe9f8","muted":"#aa9cc2","accent":"#b18cff","accent2":"#2b1f4a","rowhov":"#282037","guide":"#5c4d79","danger":"#ff7a70","onacc":"#150b2b"}},{"id":"tech","label":"Tecnico","group":"Scuri","dark":true,"v":{"bg":"#050807","panel":"#0b100e","panel2":"#080c0a","line":"#1f322a","text":"#d8f5e6","muted":"#7fae95","accent":"#00e5a8","accent2":"#06322a","rowhov":"#12201a","guide":"#2f5546","danger":"#ff6b60","onacc":"#001a12"}},{"id":"light","label":"Alba","group":"Chiari","dark":false,"v":{"bg":"#f2f2f5","panel":"#ffffff","panel2":"#f8f8fa","line":"#e4e4ea","text":"#1c1c1e","muted":"#6c6c72","accent":"#0a6cf0","accent2":"#e7f0fe","rowhov":"#f1f1f4","guide":"#bdbdc6","danger":"#d92d20","onacc":"#ffffff"}},{"id":"ice","label":"Ghiaccio","group":"Chiari","dark":false,"v":{"bg":"#eaf1f5","panel":"#f7fbfd","panel2":"#eff5f8","line":"#d6e2ea","text":"#14232d","muted":"#52687a","accent":"#1f78a8","accent2":"#d9edf7","rowhov":"#e6eff4","guide":"#b2c4d0","danger":"#c42b1c","onacc":"#ffffff"}},{"id":"paper","label":"Carta","group":"Chiari","dark":false,"v":{"bg":"#f1ede4","panel":"#fbf8f1","panel2":"#f5f1e8","line":"#e2dccd","text":"#2a2620","muted":"#716957","accent":"#b4500b","accent2":"#f6e6d2","rowhov":"#f0ebdf","guide":"#c4bca8","danger":"#c42b1c","onacc":"#ffffff"}},{"id":"sage","label":"Salvia","group":"Chiari","dark":false,"v":{"bg":"#eef1ec","panel":"#f8faf6","panel2":"#f1f4ee","line":"#dde3d8","text":"#1f2a22","muted":"#5f6f64","accent":"#2b7553","accent2":"#dff0e6","rowhov":"#ecf0e8","guide":"#b4c0b6","danger":"#c42b1c","onacc":"#ffffff"}},{"id":"sepia","label":"Seppia","group":"Chiari","dark":false,"v":{"bg":"#eadfc8","panel":"#f4ead6","panel2":"#eee2c9","line":"#d8c9a8","text":"#3b2f1e","muted":"#6f5d3f","accent":"#8a4b12","accent2":"#ead6b0","rowhov":"#ebdfc4","guide":"#bfae88","danger":"#b32517","onacc":"#ffffff"}},{"id":"concrete","label":"Cemento","group":"Chiari","dark":false,"v":{"bg":"#bfc2c6","panel":"#d3d6d9","panel2":"#c8cbcf","line":"#a6aab0","text":"#15171a","muted":"#42474e","accent":"#1f5fbf","accent2":"#b4c8e4","rowhov":"#c0c4c8","guide":"#8b9097","danger":"#b3261e","onacc":"#ffffff"}},{"id":"taupe","label":"Tortora","group":"Chiari","dark":false,"v":{"bg":"#bbb6ae","panel":"#cfcac2","panel2":"#c4bfb7","line":"#a29d94","text":"#1d1b18","muted":"#47433d","accent":"#8f4510","accent2":"#dcc6aa","rowhov":"#bfbab2","guide":"#8a857c","danger":"#b3261e","onacc":"#ffffff"}},{"id":"indigo","label":"Indaco","group":"Chiari","dark":false,"v":{"bg":"#f3f4f9","panel":"#ffffff","panel2":"#f7f8fc","line":"#e2e4f0","text":"#1b1c33","muted":"#5f6180","accent":"#4f46e5","accent2":"#e8e7fd","rowhov":"#f0f0fa","guide":"#bfc1da","danger":"#d92d20","onacc":"#ffffff"}},{"id":"hc","label":"Alto contrasto","group":"Accessibilità","dark":true,"v":{"bg":"#000000","panel":"#000000","panel2":"#0a0a0a","line":"#8c8c8c","text":"#ffffff","muted":"#d4d4d4","accent":"#ffd800","accent2":"#3a3000","rowhov":"#1c1c1c","guide":"#bdbdbd","danger":"#ff8a80","onacc":"#000000"}}];
var THEME_GROUPS = ['Scuri','Chiari','Accessibilità'];
function themeById(id){ for(var i = 0; i < THEMES.length; i++) if(THEMES[i].id === id) return THEMES[i]; return null; }
function buildThemeCss(){
  var css = '';
  THEMES.forEach(function(t){
    var v = t.v, d = t.dark, k, s = 'html[data-theme="'+t.id+'"]{color-scheme:'+(d ? 'dark' : 'light')+';';
    var vl = d ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.05)', vl2 = d ? 'rgba(255,255,255,.11)' : 'rgba(0,0,0,.12)', nw = d ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)';
    if(t.id === 'hc'){ vl = 'rgba(255,255,255,.16)'; vl2 = 'rgba(255,255,255,.4)'; nw = 'rgba(255,255,255,.13)'; }
    var map = { bg:v.bg, panel:v.panel, panel2:v.panel2, line:v.line, text:v.text, muted:v.muted, accent:v.accent, accent2:v.accent2, rowhov:v.rowhov, guide:v.guide, danger:v.danger, onacc:v.onacc,
      hover:d ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.05)', press:d ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.10)', stripe:d ? 'rgba(255,255,255,.03)' : 'rgba(0,0,0,.022)',
      shadow:d ? '0 10px 32px rgba(0,0,0,.55)' : '0 10px 32px rgba(20,20,40,.18)', vl:vl, vl2:vl2, nw:nw };
    for(k in map) s += '--'+k+':'+map[k]+';';
    css += s+'}\n';
  });
  var el = document.getElementById('themeCss') || document.createElement('style'); el.id = 'themeCss'; el.textContent = css; document.head.appendChild(el);
}
function applyTheme(){
  var t = prefs.theme;
  if(t === 'auto') t = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  t = ({ midnight:'ink', cream:'paper', mist:'ice' })[t] || t;
  if(!themeById(t)) t = 'dark';
  document.documentElement.setAttribute('data-theme', t);
}
function fontFor(id){ for(var i=0;i<FONTS.length;i++) if(FONTS[i].id===id) return FONTS[i]; return FONTS[0]; }
function applyFontSize(v){ var n = Number(v!==undefined ? v : prefs.fsize); if(!isFinite(n)) n = 115; n = Math.min(170,Math.max(85,Math.round(n))); document.documentElement.style.setProperty('--k', String(n/100)); document.documentElement.style.setProperty('--k0', String(n/100)); if(typeof layoutItemCmds === 'function') setTimeout(function(){ layoutItemCmds(); layoutTlCmds(); }, 0); }
var DENS = { compact:.78, normal:1, wide:1.28 };
function applyItemScale(){
  var z = Math.min(140, Math.max(80, Math.round(Number(prefs.itemScale) || 100)));
  document.documentElement.style.setProperty('--ki', String(z / 100));
  var o = $('#itemZoomV'), bm = $('#itemZoomM'), bp = $('#itemZoomP'); if(o) o.textContent = z+'%'; if(bm) bm.disabled = z <= 80; if(bp) bp.disabled = z >= 140;
}
function setItemScale(v, persist){
  v = Math.min(140, Math.max(80, Math.round(v / 5) * 5)); prefs.itemScale = v; applyItemScale(); if(persist !== false) savePrefs();
  if(ui.geo) { try{ render(); }catch(e){} } layoutItemCmds();
}
function applyShortcuts(){ document.documentElement.classList.toggle('showsc', !!prefs.shortcuts); }
function initItemScale(){
  var bm = $('#itemZoomM'), bp = $('#itemZoomP'), ov = $('#itemZoomV'), pn = $('#pItems'); if(!bm || !bp) return;
  bm.addEventListener('click',function(){ setItemScale((prefs.itemScale || 100) - 5); });
  bp.addEventListener('click',function(){ setItemScale((prefs.itemScale || 100) + 5); });
  ov.addEventListener('click',function(){ setItemScale(100); });
  $('#izoom').addEventListener('dblclick',function(){ setItemScale(100); });
  pn.addEventListener('wheel',function(e){ if(!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); setItemScale((prefs.itemScale || 100) + (e.deltaY < 0 ? 5 : -5)); }, { passive:false });
  applyItemScale();
}
function applyGroupStyle(){
  var r = document.documentElement;
  r.setAttribute('data-er', prefs.emptyRows ? '1' : '0'); r.setAttribute('data-gf', prefs.gFill || 'one'); r.setAttribute('data-gb', prefs.gFrame === 'none' ? 'none' : 'thin'); r.setAttribute('data-gp', prefs.gPar === 'none' ? 'none' : 'on'); r.setAttribute('data-gfr', prefs.gFrame || 'round'); r.setAttribute('data-be', prefs.barEnd || 'soft');
}
function currentShowLevel(){   /* livello N tale che la vista coincide con «Mostra fino al livello N»; 0 se i gruppi sono stati aperti uno a uno */
  var gs = P.items.filter(function(g){ return g.type === 'group'; }), k;
  if(!gs.length) return 0;
  for(k = 1; k <= 5; k++) if(gs.every(function(g){ return !!g.collapsed === (g.level >= k); })) return k;
  return 0;
}
function applyDensity(){ document.documentElement.style.setProperty('--dn', String(DENS[prefs.density] || 1)); }
function applyFont(css){ document.documentElement.style.setProperty('--font', css || fontFor(prefs.font).css); }
function fontInstalled(name){
  try{
    var cv = fontInstalled.cv || (fontInstalled.cv = document.createElement('canvas')), ctx = cv.getContext && cv.getContext('2d');
    if(!ctx) return true;
    var txt = 'mmmmmmmmmmlliWWiiAa0123456789';
    var w = function(f){ ctx.font = '72px '+f; return ctx.measureText(txt).width; };
    return ['monospace','serif','sans-serif'].some(function(b){ return w('"'+name+'",'+b)!==w(b); });
  }catch(e){ return true; }
}
function segControl(opts,cur,fn){
  var s = h('div',{ class:'seg', style:'margin:0' });
  opts.forEach(function(o){
    var b = h('button',{ type:'button', 'aria-pressed':String(o[0]===cur), text:o[1] });
    b.addEventListener('click',function(){ Array.prototype.forEach.call(s.children,function(x){ x.setAttribute('aria-pressed','false'); }); b.setAttribute('aria-pressed','true'); fn(o[0]); });
    s.appendChild(b);
  });
  return s;
}
function themeCard(id, label, v, sub){
  var st = '--b:'+v.bg+';--p:'+v.panel+';--a:'+v.accent+';--l:'+v.line+';--t:'+v.text;
  var b = h('button',{ class:'thc', type:'button', 'data-t':id, 'aria-pressed':'false', 'data-tip':sub || null },
    h('span',{ class:'thsw', style:st }, h('i'), h('b'), h('u')), h('span',{ class:'thl', text:label }));
  return b;
}
function openLook(anchor){
  var c = h('div',{ class:'look' }), cards = {}, grid, fprev, selFont = fontFor(prefs.font);
  function mark(){ Object.keys(cards).forEach(function(k){ cards[k].setAttribute('aria-pressed', String(k === prefs.theme)); }); }
  c.appendChild(h('h3',{ text:'Tema' }));
  var ag = h('div',{ class:'thg one' });
  var ac = themeCard('auto', 'Automatico', themeById('light').v, 'Segue il tema del sistema operativo: Alba se chiaro, Notte se scuro');
  cards.auto = ac; ag.appendChild(ac); c.appendChild(ag);
  THEME_GROUPS.forEach(function(gn){
    c.appendChild(h('div',{ class:'thgl', text:gn }));
    grid = h('div',{ class:'thg' });
    THEMES.filter(function(t){ return t.group === gn; }).forEach(function(t){
      var cd = themeCard(t.id, t.label, t.v, t.note || null); cards[t.id] = cd; grid.appendChild(cd);
    });
    c.appendChild(grid);
  });
  c.addEventListener('mouseover',function(e){ var b = e.target.closest && e.target.closest('.thc'); if(b && b.getAttribute('data-t') !== 'auto' && themeById(b.getAttribute('data-t'))) document.documentElement.setAttribute('data-theme', b.getAttribute('data-t')); });
  c.addEventListener('mouseleave',function(){ applyTheme(); });
  c.addEventListener('click',function(e){ var b = e.target.closest && e.target.closest('.thc'); if(!b) return; prefs.theme = b.getAttribute('data-t'); savePrefs(); applyTheme(); mark(); });
  mark();
  /* Carattere: l'anteprima è in un riquadro di dimensione fissa; il carattere si applica solo al clic */
  c.appendChild(h('h3',{ class:'mt', text:'Carattere' }));
  fprev = h('div',{ class:'fprev' }, h('b',{ text:'Pianificazione dei lavori' }), h('span',{ text:'Fondazioni · 24 nov – 12 dic · 35 % · 0123456789' }));
  function showPrev(f){ fprev.style.fontFamily = f.css; }
  var fTmr = null;
  function relayout(full){ setTimeout(function(){ if(typeof layoutItemCmds === 'function'){ layoutItemCmds(); layoutTlCmds(); } if(full) renderTimeline(); }, 0); }
  function liveFont(f){
    clearTimeout(fTmr);
    fTmr = setTimeout(function(){
      if(popEl) popEl.style.setProperty('--font', selFont.css);   /* il riquadro resta fermo mentre l'interfaccia cambia */
      applyFont(f ? f.css : null); relayout(false);
    }, 70);
  }
  showPrev(selFont);
  c.appendChild(fprev);
  var list = h('div',{ class:'fontlist', role:'listbox' });
  FONTS.filter(function(f){ return f.always || fontInstalled(f.label); }).forEach(function(f){
    var it = h('div',{ class:'fontitem', role:'option', 'aria-selected':String(f.id === prefs.font), style:'font-family:'+f.css }, h('span',{ text:f.label }), h('small',{ text:f.desc }));
    it.addEventListener('mouseenter',function(){ showPrev(f); });   /* anteprima solo nel riquadro: il carattere dell'interfaccia cambia al clic */
    it.addEventListener('click',function(){
      prefs.font = f.id; savePrefs(); applyFont(); selFont = f; showPrev(f); relayout(true);
      Array.prototype.forEach.call(list.children,function(x){ x.setAttribute('aria-selected','false'); }); it.setAttribute('aria-selected','true');
    });
    list.appendChild(it);
  });
  list.addEventListener('mouseleave',function(){ showPrev(selFont); });
  c.appendChild(list);
  var fsVal = h('b',{ text: prefs.fsize+' %' });
  var fs = h('input',{ type:'range', min:'85', max:'170', step:'5', value:String(prefs.fsize), 'aria-label':'Dimensione del carattere', style:'flex:1' });
  fs.addEventListener('input',function(){ prefs.fsize = Number(fs.value); fsVal.textContent = prefs.fsize+' %'; applyFontSize(); });
  fs.addEventListener('change',savePrefs);
  c.appendChild(h('div',{ class:'sub2', text:'Dimensione' }));
  c.appendChild(h('div',{ class:'swrow', style:'gap:10px' }, h('span',{ text:'A', style:'font-size:11px' }), fs, h('span',{ text:'A', style:'font-size:20px' }), fsVal));
  var sw = h('button',{ class:'switch', role:'switch', type:'button', 'aria-checked':String(prefs.tooltips) });
  sw.addEventListener('click',function(){ prefs.tooltips = !prefs.tooltips; sw.setAttribute('aria-checked',String(prefs.tooltips)); savePrefs(); hideTip(); });
  c.appendChild(h('h3',{ class:'mt', text:'Opzioni' }));
  c.appendChild(h('div',{ class:'swrow' }, h('span',{ text:'Descrizioni al passaggio (0,6 s)' }), sw));
  c.appendChild(h('div',{ style:'margin-top:12px' }, h('button',{ class:'btn', type:'button', onclick:function(){ prefs.theme='auto'; prefs.fsize=115; prefs.font='segoe'; prefs.tooltips=true; prefs.density='normal'; prefs.guides=true; prefs.gFill='one'; prefs.gBar='none'; prefs.gFrame='none'; prefs.gPar='on'; prefs.gRow=true; prefs.barEnd='soft'; prefs.itemScale=110; prefs.shortcuts=false; applyItemScale(); applyShortcuts(); applyGroupStyle(); applyGuides(); savePrefs(); applyTheme(); applyFont(); applyFontSize(); applyDensity(); closePop(); toast('Preferenze ripristinate'); } }, 'Ripristina predefiniti')));
  openPopover(anchor, c, true);
  if(popEl) popEl.style.setProperty('--font', selFont.css);
}
var popEl = null, popAnchor = null;
function closePop(){ if(popEl){ var e = popEl; popEl = null; popAnchor = null; ui.popClosing = true; try{ if(e.parentNode) e.parentNode.removeChild(e); } finally { ui.popClosing = false; } applyTheme(); applyFont(); } }
function openPopover(anchor,content,alignRight){
  /* un pannello trascinato conserva la posizione se viene ricostruito subito dopo un'interazione al suo interno */
  var keep = null;
  if(popEl && popAnchor === anchor && popEl._moved && Date.now() - (popEl._act || 0) < 2000) keep = { left:popEl.style.left, top:popEl.style.top };
  closePop();
  var isLook = content.classList && content.classList.contains('look') && !content.classList.contains('hlp'), wide = content.getAttribute && content.getAttribute('data-wide'), cp = content.classList && content.classList.contains('cpick');
  var hd = !cp && content.querySelector ? content.querySelector('h3') : null;
  var p = h('div',{ class:'pop'+(isLook ? ' lookpop' : '')+(hd && !isLook && !wide ? ' pnl' : '')+(hd ? ' drg' : '') }); if(wide) p.style.maxWidth = '96vw'; p.appendChild(content); document.body.appendChild(p);
  var r = anchor.getBoundingClientRect(), x = alignRight ? r.right-p.offsetWidth : r.left;
  p.style.left = Math.max(8, Math.min(x, window.innerWidth-p.offsetWidth-8))+'px';
  p.style.top = Math.max(8, Math.min(r.bottom+6, window.innerHeight-p.offsetHeight-8))+'px';
  if(hd) popDragSetup(p, hd);
  if(keep){ p.style.left = Math.max(8, Math.min(parseFloat(keep.left), window.innerWidth-p.offsetWidth-8))+'px'; p.style.top = Math.max(8, Math.min(parseFloat(keep.top), window.innerHeight-p.offsetHeight-8))+'px'; p._moved = true; }
  popEl = p; popAnchor = anchor;
}
/* maniglia di trascinamento sul titolo del pannello, con piccola x di chiusura */
function popDragSetup(p, hd){
  hd.classList.add('drgh'); hd.setAttribute('data-tip', 'Trascina per spostare il pannello');
  var x = h('button',{ class:'pclose', type:'button', 'aria-label':'Chiudi il pannello', 'data-tip':'Chiudi (Esc)', onclick:function(ev){ ev.stopPropagation(); closePop(); } }, icon('close'));
  hd.appendChild(x);
  ['mousedown','keydown','input','change','click'].forEach(function(t){ p.addEventListener(t, function(){ p._act = Date.now(); }, true); });
  hd.addEventListener('mousedown', function(e){
    if(e.button !== 0 || (e.target.closest && e.target.closest('.pclose'))) return;
    var sx = e.clientX, sy = e.clientY, l0 = parseFloat(p.style.left) || 0, t0 = parseFloat(p.style.top) || 0;
    e.preventDefault(); hideTip(); document.body.classList.add('popdrag');
    function mv(ev){
      p.style.left = Math.max(8 - p.offsetWidth + 80, Math.min(l0 + ev.clientX - sx, window.innerWidth - 80))+'px';
      p.style.top = Math.max(8, Math.min(t0 + ev.clientY - sy, window.innerHeight - 40))+'px';
      p._moved = true;
    }
    function up(){ document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); document.body.classList.remove('popdrag'); }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  });
}
document.addEventListener('keydown',function(e){ if(e.key === 'Escape' && popEl && !e.defaultPrevented){ closePop(); } });
document.addEventListener('mousedown',function(e){ if(popEl && !popEl.contains(e.target) && !(popAnchor && popAnchor.contains(e.target))) closePop(); });

/* ===================== Descrizioni al passaggio (0,6 s) ===================== */
var tipEl = null, tipTimer = null;
function hideTip(){ clearTimeout(tipTimer); tipTimer = null; tipEl = null; $('#tip').classList.remove('on'); }
function showTip(t){
  var tip = $('#tip'); tip.textContent = '';
  tip.appendChild(document.createTextNode(t.getAttribute('data-tip')));
  if(t.getAttribute('data-keys')) tip.appendChild(h('kbd',{ text:t.getAttribute('data-keys') }));
  if(t.getAttribute('data-soon')) tip.appendChild(h('em',{ text:'Disponibile nel '+t.getAttribute('data-soon') }));
  var r = t.getBoundingClientRect();
  tip.style.left = '0px'; tip.style.top = '0px'; tip.classList.add('on');
  tip.style.left = Math.max(8, Math.min(r.left, window.innerWidth-tip.offsetWidth-8))+'px';
  tip.style.top = Math.min(r.bottom+8, window.innerHeight-tip.offsetHeight-8)+'px';
}
document.addEventListener('mouseover',function(e){
  var t = e.target.closest ? e.target.closest('[data-tip]') : null;
  if(!t){ hideTip(); return; }
  if(t===tipEl) return;
  hideTip(); tipEl = t;
  if(prefs.tooltips) tipTimer = setTimeout(function(){ if(tipEl===t) showTip(t); },600);
});
document.addEventListener('mouseout',function(e){ var t = e.target.closest ? e.target.closest('[data-tip]') : null; if(t && !t.contains(e.relatedTarget)) hideTip(); });
document.addEventListener('mousedown',hideTip);
window.addEventListener('scroll',hideTip,true);

var toastT = null;
function toast(msg,ms){
  var t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(function(){ t.classList.remove('on'); }, ms||2600);
}

/* ===================== Pannelli comprimibili ===================== */
function layoutVT(){
  var pi = $('#pItems'), v = $('#vtItems'); if(!pi || !v || !pi.classList.contains('closed')) return;
  v.style.top = (pi.querySelector('.phead').offsetHeight + 16)+'px'; v.style.left = ((pi.clientWidth - v.offsetWidth) / 2)+'px';
}

