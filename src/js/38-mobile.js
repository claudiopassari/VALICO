/* ===== Smartphone: pannello singolo con barra inferiore (attivo solo con schermo stretto) ===== */
var MOB_Q = '(pointer: coarse) and (max-width: 820px), (pointer: coarse) and (max-height: 500px)';   /* solo dispositivi touch: una finestra stretta su PC resta nel layout a tre pannelli */
var MOB_TABS = [
  ['det', 'Dettagli', '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'],
  ['items', 'Elenco', '<path d="M4 6h16M4 12h16M4 18h10"/>'],
  ['tl', 'Timeline', '<path d="M4 7h9M8 12h12M6 17h8"/>']
];
function mobTab(t){
  ui.mobTab = t;
  var r = document.documentElement; r.setAttribute('data-tab', t);
  Array.prototype.forEach.call(document.querySelectorAll('#mnav button'), function(b){ var on = b.getAttribute('data-t') === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
  setTimeout(function(){ try{ layoutItemCmds(); layoutTlCmds(); }catch(e){} }, 0);
  mobSheetUpdate();
}
function applyMob(){
  var on = !!(window.matchMedia && window.matchMedia(MOB_Q).matches), r = document.documentElement, was = r.hasAttribute('data-mob');
  if(on === was) return;
  if(on){
    r.setAttribute('data-mob', '');
    setPanel('details', true, false); setPanel('items', true, false);
    mobTab(ui.mobTab || 'items'); mobConsult(true, true);
  } else {
    r.removeAttribute('data-mob'); r.removeAttribute('data-tab'); mobConsult(false, true); mobSheetUpdate();
    setPanel('details', prefs.detailsOpen === null ? window.innerWidth >= 820 : prefs.detailsOpen, false);
    setPanel('items', prefs.itemsOpen, false);
  }
  setTimeout(function(){ try{ layoutItemCmds(); layoutTlCmds(); if(ui.geo) render(); }catch(e){} }, 30);
}
function isMob(){ return document.documentElement.hasAttribute('data-mob'); }
/* modalità consultazione (smartphone): nessuna modifica ai dati finché non si passa a «Modifica» dalla barra inferiore */
var CONSULT_MSG = 'Modalità consultazione: tocca «Modifica» nella barra inferiore per modificare il progetto.';
function mobConsult(on, quiet){
  ui.consult = !!on; var r = document.documentElement;
  if(on) r.setAttribute('data-consult', ''); else r.removeAttribute('data-consult');
  var b = $('#mnav .mmode');
  if(b){ b.classList.toggle('on', !on); b.setAttribute('aria-pressed', String(!on)); var sp = b.querySelector('span'); if(sp) sp.textContent = on ? 'Modifica' : 'Consulta'; b.setAttribute('data-tip', on ? 'Attiva la modifica' : 'Torna alla consultazione'); }
  if(!quiet && isMob()) toast(on ? 'Modalità consultazione: il progetto non può essere modificato.' : 'Modalità modifica attiva.', 2600);
}
/* riepilogo rapido dell'item toccato (solo smartphone) */
function mobSheetUpdate(){
  var el = $('#msheet'); if(!el) return;
  var u = ui.sel && ui.sel.length === 1 ? ui.sel[0] : null, it = u ? itemByUid(u) : null;
  if(!isMob() || !it || ui.mobTab === 'det' || ui.sheetOff === u){ el.classList.remove('on'); el._k = ''; return; }
  var i = P.items.indexOf(it), grp = isGroupAt(P, i), ty = it.type === 'milestone' ? 'Milestone' : it.type === 'wait' ? 'Attesa' : it.type === 'indication' ? 'Indicazione' : grp ? 'Gruppo' : 'Attività';
  var dates = it.start ? (it.type === 'milestone' || !it.end || it.end === it.start ? fmtISO(it.start) : fmtISO(it.start)+' → '+fmtISO(it.end)) : 'senza date';
  var bits = [ty, dates]; if(it.type !== 'milestone' && it.duration) bits.push(it.duration+' gg lav.'); if(it.type !== 'milestone') bits.push((it.progress || 0)+'%'); if(it.assignee) bits.push(it.assignee);
  if(it.deadline) bits.push('scadenza '+fmtISO(it.deadline)+(dlLate(it) > 0 ? ' (superata)' : ''));
  var note = (it.notes || '').replace(/\s+/g, ' ').slice(0, 140), k = u+'|'+(it.name || '')+'|'+bits.join('|')+'|'+note+'|'+(ui.consult ? 1 : 0);
  if(el._k === k && el.classList.contains('on')) return;
  el._k = k; el.textContent = '';
  var x = h('button',{ type:'button', class:'msx', 'aria-label':'Chiudi il riepilogo' }, '×');
  x.addEventListener('click', function(){ ui.sheetOff = u; mobSheetUpdate(); });
  el.appendChild(h('div',{ class:'mst' }, h('b',{ text:it.name || '(senza nome)' }), x));
  el.appendChild(h('div',{ class:'msm', text:bits.join(' · ') }));
  if(note) el.appendChild(h('div',{ class:'msn', text:note }));
  var go = h('button',{ type:'button', class:'btn' }, 'Apri i dettagli');
  go.addEventListener('click', function(){ mobTab('det'); });
  el.appendChild(h('div',{ class:'msb' }, go));
  el.classList.add('on');
}
/* gesti: scorrimento tra le schede (solo nelle zone sicure) e zoom a due dita sulla timeline */
function mobGestures(){
  var sw = null, pz = null, tb = $('#tlBody');
  document.addEventListener('touchstart', function(e){
    if(!isMob() || e.touches.length !== 1){ sw = null; return; }
    var t = e.target;
    if(!t.closest || !t.closest('.phead, #mnav, #pDetails, #msheet') || t.closest('input,select,textarea,[contenteditable],.pop,.msb')){ sw = null; return; }
    sw = { x:e.touches[0].clientX, y:e.touches[0].clientY, t:Date.now() };
  }, { passive:true });
  document.addEventListener('touchend', function(e){
    if(!sw || !isMob()) return;
    var c = e.changedTouches[0], dx = c.clientX - sw.x, dy = c.clientY - sw.y, dt = Date.now() - sw.t, i, n = -1; sw = null;
    if(dt > 700 || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.5) return;
    for(i = 0; i < MOB_TABS.length; i++) if(MOB_TABS[i][0] === ui.mobTab) n = i + (dx < 0 ? 1 : -1);
    if(n >= 0 && n < MOB_TABS.length) mobTab(MOB_TABS[n][0]);
  }, { passive:true });
  if(!tb) return;
  function dist(e){ var a = e.touches[0], b = e.touches[1], x = a.clientX - b.clientX, y = a.clientY - b.clientY; return Math.sqrt(x * x + y * y); }
  tb.addEventListener('touchstart', function(e){ pz = (e.touches.length === 2 && ui.geo) ? { d:dist(e) || 1, px:ui.px || ui.geo.px } : null; }, { passive:true });
  tb.addEventListener('touchmove', function(e){
    if(!pz || e.touches.length !== 2 || !ui.geo) return;
    e.preventDefault();
    var g = ui.geo, np = Math.min(g.pxMax, Math.max(g.pxMin, pz.px * dist(e) / pz.d)), cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, off = cx - tb.getBoundingClientRect().left, dnc = (tb.scrollLeft + off) / g.px;
    if(Math.abs(np - g.px) < 1e-6) return;
    ui.px = np; ui.tlForceSL = Math.max(0, dnc * np - off);
    if(!ui.zRaf) ui.zRaf = requestAnimationFrame(function(){ ui.zRaf = 0; renderTimeline(); });
  }, { passive:false });
  tb.addEventListener('touchend', function(e){ if(e.touches.length < 2) pz = null; }, { passive:true });
}
function initMobile(){
  var nav = $('#mnav'); if(!nav) return;
  MOB_TABS.forEach(function(t){
    var b = h('button',{ type:'button', 'data-t':t[0], 'aria-label':t[1] });
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">'+t[2]+'</svg>';
    b.appendChild(h('span',{ text:t[1] }));
    b.addEventListener('click', function(){ mobTab(t[0]); });
    nav.appendChild(b);
  });
  var md = h('button',{ type:'button', class:'mmode', 'aria-label':'Passa tra consultazione e modifica', 'aria-pressed':'false' });
  md.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16l-1 4z"/><path d="M14 7l3 3"/></svg>'; md.appendChild(h('span',{ text:'Consulta' }));
  md.addEventListener('click', function(){ mobConsult(!ui.consult); });
  nav.appendChild(md);
  mobGestures();
  if(window.matchMedia){ var mq = window.matchMedia(MOB_Q); if(mq.addEventListener) mq.addEventListener('change', applyMob); }
  window.addEventListener('resize', applyMob);
  applyMob();
}
function setPanel(which,open,persist){
  var pn = $('#panels'), sec = which==='details' ? $('#pDetails') : $('#pItems'), b = which==='details' ? $('#tgDetails') : $('#tgItems');
  pn.classList.toggle(which==='details' ? 'd-closed' : 'i-closed', !open);
  sec.classList.toggle('closed', !open);
  b.textContent = ''; b.appendChild(icon(which==='details' ? (open?'left':'right') : (open?'left':'right')));
  b.setAttribute('aria-label', (open?'Comprimi':'Apri')+' il pannello');
  b.setAttribute('data-tip', (open?'Comprimi':'Apri')+' il pannello '+(which==='details'?'Dettagli':'Item'));
  if(persist){ prefs[which==='details'?'detailsOpen':'itemsOpen'] = open; savePrefs(); }
  layoutVT(); setTimeout(layoutVT, 260);
}

