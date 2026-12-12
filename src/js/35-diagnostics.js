/* ===================== Diagnostica (0.8.13): errori e ambiente, senza contenuti del progetto ===================== */
var DIAG = { errs:[], max:50, lastToast:0 };
function diagClean(t, n){   /* toglie testo libero tra virgolette, percorsi di file e indirizzi: nessun contenuto del progetto deve uscire */
  var x = String(t === undefined || t === null ? '' : t);
  x = x.replace(/«[^»]*»|"[^"]*"|“[^”]*”|'[^']*'/g, '«…»').replace(/(file|https?):\/\/[^\s)]*?([^\/\s)]*:\d+:\d+)/g, '$2').replace(/(file|https?):\/\/[^\s)]*/g, '').replace(/\s+/g, ' ').trim();
  return x.length > (n || 160) ? x.slice(0, n || 160) + '…' : x;
}
function diagStack(st){
  if(!st) return '';
  var out = [], ls = String(st).split('\n'), i, m;
  for(i = 0; i < ls.length && out.length < 4; i++){
    m = /(?:at\s+)?([A-Za-z_$][\w$.<>]*)?[^\n]*?:(\d+):(\d+)\)?\s*$/.exec(ls[i]);
    if(m) out.push((m[1] && m[1] !== 'at' ? m[1] : '?') + ':' + m[2] + ':' + m[3]);
  }
  return out.join(' < ');
}
function diagPush(kind, err, extra){
  var e = (err && typeof err === 'object') ? err : { message:String(err) };
  DIAG.errs.push({ t:Date.now(), kind:kind, name:diagClean(e.name || 'Error', 40), msg:diagClean(e.message || e, 160), at:extra && extra.line ? extra.line + ':' + extra.col : '', stack:diagStack(e.stack) });
  if(DIAG.errs.length > DIAG.max) DIAG.errs.shift();
  try{ if(typeof diagRefresh === 'function') diagRefresh(); }catch(e0){}
}
window.addEventListener('error', function(ev){
  diagPush('errore', ev.error || { name:'Error', message:ev.message }, { line:ev.lineno, col:ev.colno });
  var now = Date.now();
  if(now - DIAG.lastToast > 30000){ DIAG.lastToast = now; try{ toast('Si è verificato un errore imprevisto. Per segnalarlo: Informazioni › Diagnostica › Copia.', 6000); }catch(e1){} }
});
window.addEventListener('unhandledrejection', function(ev){ diagPush('promessa', ev.reason || { name:'Error', message:'Promessa rifiutata' }); });
function diagReport(){
  var n = (typeof navigator !== 'undefined') ? navigator : {}, sc = window.screen || {}, L = [], i, k, kinds = {}, ls = [];
  var mob = document.documentElement.hasAttribute('data-mob'), it = (P && P.items) || [];
  var grp = 0, deps = 0, ev = ACT.slice(-15).map(function(a){ return a.kind; });
  it.forEach(function(x, j){ if(it[j + 1] && it[j + 1].level > x.level) grp++; deps += (x.predecessors || []).length; });
  L.push('Valico · diagnostica');
  L.push('Versione: ' + APP.version + ' (' + APP.date + ') · schema ' + APP.schema);
  L.push('Browser: ' + diagClean(n.userAgent || '?', 220));
  L.push('Schermo: ' + (sc.width || '?') + '×' + (sc.height || '?') + ' · finestra ' + window.innerWidth + '×' + window.innerHeight + ' · densità ' + (window.devicePixelRatio || 1));
  L.push('Touch: ' + ((n.maxTouchPoints || 0) > 0 ? 'sì' : 'no') + ' · modalità ' + (mob ? 'smartphone' + (ui.consult ? ' (consultazione)' : ' (modifica)') : 'PC') + ' · lingua ' + (n.language || '?'));
  L.push('Archiviazione locale: ' + (function(){ try{ localStorage.setItem('gantt.diag', '1'); localStorage.removeItem('gantt.diag'); return 'disponibile'; }catch(e){ return 'non disponibile'; } })());
  L.push('Progetto: ' + it.length + ' righe · ' + grp + ' gruppi · ' + deps + ' collegamenti · calendario ' + (P && P.calendar && P.calendar.type) + ' · scala ' + (P && P.view && P.view.scale) + ' · ' + (ui.dirty ? 'modifiche non salvate' : 'salvato'));
  L.push('Preferenze: tema ' + prefs.theme + ' · carattere ' + prefs.fsize + '% · densità ' + prefs.density + ' · riquadro gruppi ' + prefs.gFrame + ' · parentesi ' + prefs.gPar);
  L.push('Ultime azioni (tipo): ' + (ev.length ? ev.join(', ') : 'nessuna'));
  L.push('Errori registrati: ' + DIAG.errs.length);
  DIAG.errs.forEach(function(e, j){
    var d = new Date(e.t), p2 = function(v){ return (v < 10 ? '0' : '') + v; };
    L.push('  ' + (j + 1) + ') ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + ' · ' + e.kind + ' · ' + e.name + ': ' + e.msg + (e.at ? ' · riga ' + e.at : '') + (e.stack ? ' · ' + e.stack : ''));
  });
  L.push('Nota: nomi di item, assegnatari, note e altri contenuti del progetto non sono inclusi.');
  return L.join('\n');
}
function diagRefresh(){ var t = document.getElementById('dgText'); if(t) t.value = diagReport(); }
function diagCopy(){
  var txt = diagReport(), ta = document.getElementById('dgText');
  function done(ok){ toast(ok ? 'Diagnostica copiata negli appunti.' : 'Copia non riuscita: seleziona il testo e copialo manualmente.', 3200); }
  try{
    if(navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext){ navigator.clipboard.writeText(txt).then(function(){ done(true); }, function(){ fallback(); }); return; }
  }catch(e){}
  fallback();
  function fallback(){ try{ if(ta){ ta.value = txt; ta.focus(); ta.select(); done(document.execCommand('copy')); } else done(false); }catch(e2){ done(false); } }
}
function openDiag(){
  var d = $('#dlgAbout'), dd = $('#abDiag'); if(!d) return;
  openAbout(false); if(dd) dd.setAttribute('open', ''); diagRefresh();
  var b = d.querySelector('.dlg-b'); if(b && dd) setTimeout(function(){ b.scrollTop = dd.offsetTop - 10; }, 30);
}

/* Conteggio anonimo delle aperture (disattivato per impostazione): si attiva con APP.stats = { on:true, site:'codice' } e invia solo pagina e versione a un contatore senza cookie né archivio nel browser; mai da file locale, né con «Do Not Track», né senza connessione */
function statsConfigured(){ return !!(APP.stats && APP.stats.on && /^[a-z0-9][a-z0-9-]{0,38}$/.test(APP.stats.site || '')); }
function statsActive(){
  if(!statsConfigured()) return false;
  try{
    if(!/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return false;
    if(navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.msDoNotTrack === '1' || navigator.onLine === false || navigator.webdriver) return false;
  } catch(e){ return false; }
  return true;
}
function statsPing(){
  if(!statsActive()) return;
  try{
    var i = new Image(); i.referrerPolicy = 'no-referrer'; i.alt = '';
    i.src = 'https://' + APP.stats.site + '.goatcounter.com/count?p=%2F&t=' + encodeURIComponent('Valico ' + APP.version) + '&rnd=' + Date.now();
  } catch(e){}
}
function statsAboutText(){
  var li = $('#abLocal'); if(!li) return;
  if(!statsConfigured()){ if(li._orig) li.innerHTML = li._orig; return; }
  if(!li._orig) li._orig = li.innerHTML;
  li.innerHTML = '<b>Funzionamento locale.</b> Valico non richiede account né registrazione, non usa cookie e non salva nulla nel browser per le statistiche. Il lavoro sui progetti avviene sul computer dell&rsquo;utente. Unica eccezione, solo nella copia pubblicata sul web: a ogni apertura della pagina viene inviato un conteggio anonimo (pagina e numero di versione; nessun dato personale, nessun indirizzo IP conservato, nessun contenuto dei progetti). Non viene inviato nulla se il browser segnala &laquo;Do Not Track&raquo; o se il programma è aperto da un file locale.';
}
function openAbout(openPriv){
  statsAboutText();
  var d = $('#dlgAbout'); var pv = $('#abPriv'); if(pv){ if(openPriv) pv.setAttribute('open',''); else pv.removeAttribute('open'); } var ml = $('#abMailLi'); if(ml){ ml.style.display = APP.contact ? '' : 'none'; if(APP.contact){ var mm = $('#abMail'); mm.textContent = ''; mm.appendChild(h('a',{ href:'mailto:'+APP.contact, text:APP.contact })); } } $('#abVer').textContent = APP.version+' ('+fmtDate(new Date(APP.date))+')'; $('#abAuth').textContent = APP.author; $('#abPill').textContent = 'v'+APP.version; var nw = $('#abNews'); if(nw) nw.removeAttribute('open'); $('#abSch').textContent = String(APP.schema);
  var ul = $('#abNotes'); ul.textContent = ''; APP.notes.forEach(function(n){ ul.appendChild(h('li',{ text:n })); });
  diagRefresh();
  if(d.showModal) d.showModal(); else d.setAttribute('open','');
}
function renderStatus(){
  var s = $('#status'), ver = curRevEntry();
  s.textContent = '';
  s.appendChild(h('span',null, h('b',{ text:APP.name }), '  ·  Software '+APP.version+' ('+fmtDate(new Date(APP.date))+')'));
  s.appendChild(h('button',{ type:'button', id:'kindPill', class:'stkind', 'data-tip':'Tipo di progetto: ' + kindName(projKind(P)) + '. Clic per cambiarlo (nessun dato viene modificato)', onclick:function(){ openNewDlg('change'); } }, kindName(projKind(P))));
  s.appendChild(h('span',null, 'File: ', h('b',{ text: ui.fileName || 'non ancora salvato' })));
  s.appendChild(h('span',null, P.rev ? ['Rev. ', h('b',{ text:revText(P.rev) }), revIsDraft() ? ' · in lavorazione' : '', ver && ver.issuedAt ? ' (emessa il '+fmtDM(ver.issuedAt)+')' : ''] : 'Nessuna revisione emessa'));
  s.appendChild(h('span',null, 'Ultimo salvataggio: '+ago(P.lastSavedAt)+(ui.dirty?'  ·  modifiche non salvate':'')));
  var hc = hiddenCount();
  if(hc){ var hs = h('span',{ class:'stnote', role:'button', 'data-tip':'Righe nascoste (solo vista). Clic per mostrarle o nasconderle di nuovo. Escluse dalle esportazioni finché sono nascoste.' }, hc + (hc === 1 ? ' riga nascosta' : ' righe nascoste') + (ui.showHid ? ' (visibili)' : '')); hs.addEventListener('click', function(){ setShowHidden(!ui.showHid); }); s.appendChild(hs); }
  var wl = P.items.filter(function(x){ return dlLate(x) > 0; }).length, wp = (!virtOn() && P.calendar.projectStart) ? P.items.filter(function(x){ return x.start && x.start < P.calendar.projectStart; }).length : 0;
  var wq = (!virtOn() && P.calendar.projectEnd) ? P.items.filter(function(x){ var e = x.end || x.start; return e && e > P.calendar.projectEnd; }).length : 0;
  if(wl) s.appendChild(h('span',{ class:'stwarn', 'data-tip':'Item la cui fine prevista supera la scadenza' }, wl + (wl === 1 ? ' scadenza superata' : ' scadenze superate')));
  if(wp) s.appendChild(h('span',{ class:'stwarn', 'data-tip':'Item che iniziano prima della data di inizio del progetto' }, wp + (wp === 1 ? ' item prima dell\'inizio progetto' : ' item prima dell\'inizio progetto')));
  if(wq) s.appendChild(h('span',{ class:'stwarn', 'data-tip':'Item che terminano dopo la data di fine del progetto' }, wq + ' item dopo la fine progetto'));
  var wz = (!virtOn() && P.calendar.projectEnd) ? (P.periods || []).filter(function(x){ return x.end && x.end > P.calendar.projectEnd; }).length + (P.markers || []).filter(function(x){ return x.kind === 'custom' && !x.hidden && x.date && (x.dateEnd || x.date) > P.calendar.projectEnd; }).length : 0;
  if(wz) s.appendChild(h('span',{ class:'stwarn', 'data-tip':'Periodi o marker personali che terminano dopo la data di fine lavori (solo un avviso: il calendario li mostra comunque)' }, wz + (wz === 1 ? ' periodo o marker dopo la fine lavori' : ' periodi o marker dopo la fine lavori')));
  var mw = $('#mwarn');
  if(mw){ var wt = []; Array.prototype.forEach.call(s.querySelectorAll('.stwarn'), function(e){ wt.push(e.textContent); }); if(ui.dirty) wt.push('modifiche non salvate'); mw.textContent = wt.join('  ·  '); }
  s.appendChild(h('span',{ class:'sp' }));
}

