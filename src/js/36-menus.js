/* ===================== Barre e menu ===================== */
function btn(label,ic,fn,tip,keys,extra){
  var b = h('button',{ class:'btn'+(extra||''), type:'button', 'aria-label':tip||label, 'data-tip':tip||label, 'data-keys':keys||null }, icon(ic), label?h('span',{ class:'lbl', text:label }):null);
  b.addEventListener('click',fn); return b;
}
var SOON = 'Disponibile in un modulo successivo';
function buildHeader(){
  var LOGO = '<svg viewBox="0 0 32 32" role="img" aria-label="Valico"><rect width="32" height="32" rx="8" fill="var(--accent)"/><polygon points="4,21 11.5,8.5 16,15.5 21,6.5 28,21" fill="var(--onacc)"/><rect x="6" y="23.5" width="13" height="2.6" rx="1.3" fill="var(--onacc)" opacity=".9"/><rect x="12" y="27.2" width="14" height="2.6" rx="1.3" fill="var(--onacc)" opacity=".6"/></svg>';
  $('#brandIcon').innerHTML = LOGO; $('#abLogo').innerHTML = LOGO;
  $('#brandName').textContent = APP.name;
  var hb = $('#hbtns');
  var un = btn('','undo',function(){ undo(); un.blur(); },'Annulla',scKeys('undo'),' icon'); un.setAttribute('data-act','undo');
  var rd = btn('','redo',function(){ redo(); rd.blur(); },'Ripristina',scKeys('redo'),' icon'); rd.setAttribute('data-act','redo');
  function histMore(kind, anchor){
    var arr = kind === 'undo' ? hist.undo : hist.redo, c = h('div',{ class:'histl' });
    c.appendChild(h('div',{ class:'sub', text: kind === 'undo' ? 'Annulla fino a…' : 'Ripristina fino a…' }));
    if(!arr.length) c.appendChild(h('div',{ class:'empty', text:'Nessuna operazione.' }));
    arr.slice().reverse().slice(0, 40).forEach(function(op, k){
      var d = op.t ? new Date(op.t) : null;
      c.appendChild(h('div',{ class:'menuitem', onclick:function(){ closePop(); if(kind === 'undo') undoN(k + 1); else redoN(k + 1); } }, h('span',{ text:op.label }), h('span',{ class:'k', text:d ? pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()) : '' })));
    });
    openPopover(anchor, c);
  }
  var unm = h('button',{ class:'btn mini', type:'button', 'aria-label':'Elenco delle operazioni da annullare', 'data-tip':'Elenco delle operazioni da annullare', 'data-act':'undoMore' }, icon('down'));
  var rdm = h('button',{ class:'btn mini', type:'button', 'aria-label':'Elenco delle operazioni da ripristinare', 'data-tip':'Elenco delle operazioni da ripristinare', 'data-act':'redoMore' }, icon('down'));
  unm.addEventListener('click',function(){ if(popEl && popAnchor === unm){ closePop(); return; } histMore('undo', unm); });
  rdm.addEventListener('click',function(){ if(popEl && popAnchor === rdm){ closePop(); return; } histMore('redo', rdm); });
  hb.appendChild(h('span',{ class:'split' }, un, unm)); hb.appendChild(h('span',{ class:'split' }, rd, rdm));
  hb.appendChild(btn('','list',openActLog,'Registro delle attività (ultime '+MAX_UNDO+'), con data e ora','',' icon'));
  hb.appendChild(h('span',{ class:'sep' }));
  hb.appendChild(btn('Nuovo','newf',newProjectFlow,'Nuovo progetto','',' lo'));
  hb.appendChild(btn('Carica','open',openFlow,'Carica un file di progetto','',' lo'));
  var main = btn('Sovrascrivi','save',function(){ saveFlow({ mode:'overwrite' }); },'Sovrascrive il file collegato senza cambiare la revisione',scKeys('save'),''); main.setAttribute('data-act','save');
  var more = h('button',{ class:'btn', type:'button', 'aria-label':'Altre opzioni di salvataggio', 'data-tip':'Altre opzioni di salvataggio' }, icon('down'));
  more.addEventListener('click',function(){
    var c = h('div',null,
      h('div',{ class:'menuitem', onclick:function(){ closePop(); saveFlow({ mode:'overwrite' }); } }, 'Sovrascrivi', h('span',{ class:'k', text:scKeys('save') })),
      h('div',{ class:'menuitem', onclick:function(){ closePop(); openSaveAs(); } }, 'Salva con nome…'),
      h('div',{ class:'menuitem', onclick:function(){ closePop(); $('#xlsxInput').click(); } }, 'Importa da Excel (.xlsx)…'),
      h('div',{ class:'menuitem', onclick:function(){ closePop(); downloadXlsxTemplate(); } }, 'Scarica il modello Excel vuoto (con guida)'),
      h('div',{ style:'border-top:1px solid var(--line);margin:6px 0 2px;padding-top:6px' }, swRow('Salvataggio automatico', !!prefs.autosave, function(v){ setAutosave(v); }, 'Sovrascrive il file collegato a intervalli regolari. Richiede un file già salvato e Chrome o Edge.'),
        h('div',{ class:'vrow' }, h('span',{ text:'Intervallo' }), segControl([[1,'1 min'],[2,'2 min'],[5,'5 min'],[10,'10 min']], +prefs.autosaveMin || 1, function(v){ prefs.autosaveMin = v; ui.lastAuto = Date.now(); savePrefs(); renderHeader(); })),
        h('div',{ class:'xinfo', text:autoReason() || 'Il salvataggio non cambia la revisione.' })));
    openPopover(more,c,true);
  });
  hb.appendChild(h('span',{ class:'split' }, main, more));
  hb.appendChild(btn('Aggiorna revisione','seal',openRevDialog,'Emette una nuova revisione: crea un nuovo file con la revisione nel nome','',' primary lo2'));
  hb.appendChild(h('span',{ class:'sep' }));
  var ex = btn('Esporta','export',openExport,'Esporta in PNG, JPEG o PDF, oppure copia come immagine','',' lo xb'); ex.setAttribute('data-act','export');
  hb.appendChild(ex);
  hb.appendChild(h('span',{ class:'sep' }));
  var lk = btn('Aspetto','sliders',function(){ if(popEl && popAnchor === lk){ closePop(); return; } openLook(lk); },'Aspetto: tema e carattere','',' lo2'); lk.setAttribute('data-act','look'); hb.appendChild(lk);
  var hp = btn('','help',function(){ if(popEl && popAnchor === hp){ closePop(); return; } openHelp(hp); },'Guida e scorciatoie da tastiera','',' icon'); hp.setAttribute('data-act','help'); hb.appendChild(hp);
  if(document.documentElement.requestFullscreen){
    hb.appendChild(btn('','full',function(){ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); },'Schermo intero','',' icon'));
  }
  $('#autoBtn').addEventListener('click',function(){ if(!window.showSaveFilePicker){ toast(autoReason(), 4200); return; } setAutosave(!prefs.autosave); });
  $('#verPill').addEventListener('click',function(ev){ openRevInfo(ev.currentTarget); });
  $('#projTitle').appendChild(icon('edit'));
  $('#projTitle').addEventListener('click',startTitleEdit);
}
function openHelp(anchor){
  var c = h('div',{ class:'look hlp' }, h('h3',{ text:'Guida' }));
  c.appendChild(h('div',{ style:'margin-top:6px;display:flex;flex-wrap:wrap;gap:6px' },
    h('button',{ class:'btn', type:'button', 'data-act':'example', onclick:function(){ closePop(); loadExample(); } }, icon('bars'), h('span',{ class:'lbl', text:'Progetto di esempio' })),
    h('button',{ class:'btn', type:'button', 'data-act':'about', onclick:function(){ closePop(); openAbout(); } }, icon('info'), h('span',{ class:'lbl', text:'Informazioni su Valico' })),
    h('button',{ class:'btn', type:'button', 'data-act':'diag', onclick:function(){ closePop(); openDiag(); } }, icon('list'), h('span',{ class:'lbl', text:'Diagnostica' })),
    h('button',{ class:'btn', type:'button', 'data-act':'welcome', onclick:function(){ closePop(); openWelcome(); } }, icon('help'), h('span',{ class:'lbl', text:'Finestra di benvenuto' }))));
  c.appendChild(h('div',{ style:'margin-top:6px' }, h('button',{ class:'btn', type:'button', 'data-act':'scDlg', onclick:function(){ closePop(); openShortcuts(); } }, icon('kbd'), h('span',{ class:'lbl', text:'Scorciatoie da tastiera…' }))));
  c.appendChild(swRow('Riepilogo delle scorciatoie in ogni pannello', !!prefs.shortcuts, function(v){ prefs.shortcuts = v; savePrefs(); applyShortcuts(); }));
  c.appendChild(h('div',{ class:'note', text:'Sulla timeline: Alt+clic su una barra la taglia; Alt+trascina seleziona ad area; Alt+clic nell\'intestazione crea un marker; Alt+trascina nella fascia dei periodi crea un periodo; Maiusc collega; Rotella scorre in verticale; Alt+rotella in orizzontale; Ctrl+rotella ingrandisce e riduce attorno al cursore; tasto centrale trascina la vista.' }));
  openPopover(anchor, c, true);
}
function startTitleEdit(){
  var b = $('#projTitle'); if(!b || b.style.display === 'none') return;
  var inp = h('input',{ type:'text', class:'ptin', value:P.project.title, maxlength:'80', 'aria-label':'Nome del progetto', autocomplete:'off', spellcheck:'false' }), done = false;
  b.style.display = 'none'; b.parentNode.insertBefore(inp, b); inp.focus(); inp.select();
  function fin(save){
    if(done) return; done = true;
    var v = inp.value.replace(/\s+/g,' ').trim(); inp.remove(); b.style.display = '';
    if(save && v && v !== P.project.title) commit('Rinomina progetto', function(p){ p.project.title = v; }); else renderHeader();
  }
  inp.addEventListener('keydown',function(ev){ ev.stopPropagation(); if(ev.key === 'Enter'){ ev.preventDefault(); fin(true); } else if(ev.key === 'Escape'){ ev.preventDefault(); fin(false); } });
  inp.addEventListener('blur',function(){ fin(true); });
}

function openRevInfo(anchor){
  var ver = curRevEntry(), dl = h('dl',{ class:'vinfo' });
  dl.appendChild(h('dt',{ text:'Revisione corrente' })); dl.appendChild(h('dd',{ text:P.rev ? 'Rev. '+revText(P.rev) : 'Nessuna revisione emessa' }));
  dl.appendChild(h('dt',{ text:'Stato' })); dl.appendChild(h('dd',{ text:!P.rev ? '—' : revIsDraft() ? 'In lavorazione (modificata dopo l\'emissione)' : 'Emessa' }));
  dl.appendChild(h('dt',{ text:'Data di emissione' })); dl.appendChild(h('dd',{ text: ver ? fmtDT(ver.issuedAt) : '—' }));
  dl.appendChild(h('dt',{ text:'Autore' })); dl.appendChild(h('dd',{ text: ver && ver.author ? ver.author : '—' }));
  dl.appendChild(h('dt',{ text:'Società' })); dl.appendChild(h('dd',{ text: ver && ver.company ? ver.company : '—' }));
  dl.appendChild(h('dt',{ text:'Nota' })); dl.appendChild(h('dd',{ text: ver && ver.note ? ver.note : '—' }));
  dl.appendChild(h('dt',{ text:'Salvataggi del file (contatore tecnico)' })); dl.appendChild(h('dd',{ text:String(P.saveCounter) }));
  var c = h('div',null, h('h3',{ text:'Revisione' }), dl, h('div',{ style:'margin-top:12px' }, h('button',{ class:'btn', type:'button', onclick:function(){ closePop(); openLog(); } }, 'Registro delle revisioni…')));
  openPopover(anchor,c);
}

function openLog(){
  var d = $('#dlgLog'); ui.logEdit = false; $('#logEdit').setAttribute('aria-checked','false'); buildLog();
  if(d.showModal) d.showModal(); else d.setAttribute('open','');
}
function buildLog(){
  var w = $('#logBody'); w.textContent = '';
  if(!P.revLog.length){ w.appendChild(h('div',{ class:'empty', text:'Nessuna revisione emessa. La prima (Rev. 1.0) si emette con «Aggiorna revisione».' })); return; }
  var t = h('table',{ class:'tbl' }, h('thead',null,h('tr',null,h('th',{ text:'Rev.' }),h('th',{ text:'Data di emissione' }),h('th',{ text:'Autore' }),h('th',{ text:'Società' }),h('th',{ text:'Nota' }))));
  var tb = h('tbody');
  P.revLog.slice().reverse().forEach(function(e){
    var a, n, co;
    if(ui.logEdit){
      a = h('input',{ type:'text', value:e.author, maxlength:'80' }); a.addEventListener('change',function(){ e.author = a.value; ui.dirty = true; renderHeader(); renderStatus(); });
      co = h('input',{ type:'text', value:e.company || '', maxlength:'80' }); co.addEventListener('change',function(){ e.company = co.value; ui.dirty = true; renderHeader(); renderStatus(); });
      n = h('textarea',{ maxlength:'1500' }); n.value = e.note; n.addEventListener('change',function(){ e.note = n.value.split('\n').slice(0,10).join('\n'); ui.dirty = true; renderHeader(); renderStatus(); });
    } else { a = document.createTextNode(e.author||'—'); co = document.createTextNode(e.company||'—'); n = h('span',{ style:'white-space:pre-wrap', text:e.note||'—' }); }
    tb.appendChild(h('tr',null,h('td',{ text:e.major+'.'+e.minor }),h('td',{ text:fmtDT(e.issuedAt) }),h('td',null,a),h('td',null,co),h('td',null,n)));
  });
  t.appendChild(tb); w.appendChild(t);
}


/* ===================== Comandi del pannello Timeline ===================== */
var TLC = [
 { seg:true, tip:'Scala della timeline', label:'Scala', opts:['Giorni','Settimane','Mesi'], vk:'scale', vv:['days','weeks','months'] },
 { ic:'target', tip:'Vai a oggi', label:'Vai a oggi', act:'today' },
 { goto:true, tip:'Vai a una data', label:'Vai a data…', act:'gotoDay' },
 { sep:true },
 { seg:true, ico:true, tip:'Gruppi: compatti (una riga) o estesi (con le barre dei figli)', label:'Gruppi', names:['Gruppi compatti','Gruppi estesi'], vk:'groupMode', vv:['compact','extended'],
   opts:['<path d="M4 12h16" stroke-width="3.2"/>','<path d="M4 6h16M4 12h11M4 18h14" stroke-width="2.2"/>'] },
 { seg:true, lv:true, tip:'Mostra i gruppi fino al livello', label:'Livelli dei gruppi', opts:['1','2','3','4','5'], names:['Mostra fino al livello 1','Mostra fino al livello 2','Mostra fino al livello 3','Mostra fino al livello 4','Mostra fino al livello 5'], vv:[1,2,3,4,5] },
 { sep:true },
 { ic:'layers', tip:'Visualizza: intestazione, gruppi e righe, evidenziazioni (date bloccate, percorso critico, dipendenze, passato)', label:'Visualizza…', act:'tlopts' },
 { ic:'calendar', tip:'Calendario del progetto: giorni lavorativi, festività, eccezioni', label:'Calendario del progetto…', act:'calendar' },
 { ic:'eye', tip:'Mostra: barre, marker, periodi, evidenziazioni (passa il cursore per un\'anteprima, clic per applicare)', label:'Mostra', act:'mostra', mostra:true },
 { sep:true },
 { ic:'mklist', tip:'Elenco dei marker (nuovo marker: Alt+clic nell\'intestazione)', label:'Elenco dei marker…', act:'mkList' },
 { ic:'bandlist', tip:'Fascia dei periodi (nuovo periodo: Alt+trascina nella fascia)', label:'Fascia dei periodi…', act:'band' },
 { sep:true },
 { ic:'link', tip:'Modalità collegamento (dipendenze), flessibile: il successore può avere margine. Tenendo premuto Maiusc compaiono i punti di collegamento', label:'Collegamento (dipendenze)', act:'link' },
 { ic:'linkrigid', tip:'Modalità collegamento rigido: le due barre restano a distanza fissa e si spostano insieme (tratteggio sottile). Si crea anche con Ctrl al rilascio', label:'Collegamento rigido', act:'linkRigid' },
 { sep:true, far:true },
 { ic:'bars', tip:'Baseline: confronto tra il piano salvato e il piano corrente', label:'Baseline…', act:'baseline' }
];
/* ===== Pannello «Mostra»: interruttori di sola vista, con anteprima al passaggio del cursore ===== */
var MOSTRA = [
  { act:'barsVis', ic:'gantt', label:'Barre', tip:'Barre (attività, attese, intervalli e gruppi) e collegamenti; restano marker, periodi e milestone', key:'barsOff', inv:true, dflt:true },
  { act:'mkVis', ic:'marker', label:'Marker', tip:'Tutti i marker (la visibilità di ciascun marker resta invariata)', key:'markersOff', inv:true, dflt:true },
  { act:'perVis', ic:'band', label:'Periodi', tip:'Fascia dei periodi', key:'periodBand', dflt:true },
  { act:'perTint', ic:'tint', label:'Tinta dei periodi', tip:'Colorazione della timeline in corrispondenza dei periodi', key:'periodTint', dflt:true },
  { act:'breakNW', ic:'brk', label:'Interruzione nei giorni non lavorativi', tip:'Interrompe le barre nei giorni non lavorativi (solo visivo)', key:'breakNW', dflt:false },
  { act:'todayHl', ic:'todayhl', label:'Evidenzia oggi', tip:'Colonna del giorno corrente evidenziata a tutta altezza', pref:'todayHl', dflt:true },
  { act:'hoverCol', ic:'cursorhl', label:'Evidenzia sotto il cursore', tip:'Evidenzia giorno, settimana e mese sotto il cursore', pref:'hoverCol', dflt:true },
  { act:'depsVis', ic:'deps', label:'Frecce delle dipendenze', tip:'Frecce delle dipendenze tra le barre', key:'showDeps', dflt:true }
];
function mosGet(m){
  var v = m.pref ? prefs[m.pref] : P.view[m.key];
  if(m.inv) return !v;
  if(m.dflt) return v !== false;
  return !!v;
}
function mosSetRaw(m, on){
  if(m.pref) prefs[m.pref] = on; else P.view[m.key] = m.inv ? !on : on;
  if(m.pref === 'hoverCol' && !on){ var o = document.querySelector('.hovcol, .tlc.hv'); if(o && typeof hoverClear === 'function') hoverClear(); }
}
var mosPrev = null, mosTimer = 0, mosClose = 0, mosPinned = false;
function mosRefresh(){
  var fl = document.getElementById('mostraFly'), diff = false;
  MOSTRA.forEach(function(m){
    var on = mosGet(m); if(on !== m.dflt) diff = true;
    if(fl){ var b = fl.querySelector('[data-act="'+m.act+'"]'); if(b){ b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } }
  });
  var mb = document.querySelector('#tlCmds [data-act="mostra"]'); if(mb) mb.classList.toggle('mod', diff);
}
function mosApply(m, on, final){
  mosSetRaw(m, on);
  if(final){ if(m.pref) savePrefs(); else ui.dirty = true; renderHeader(); renderStatus(); }
  renderTimeline(); renderToolbarState();
}
function mosPreviewEnd(){
  clearTimeout(mosTimer);
  if(!mosPrev) return;
  var pv = mosPrev; mosPrev = null; mosSetRaw(pv.m, pv.old); renderTimeline(); renderToolbarState();
}
function mosToggle(m){
  clearTimeout(mosTimer);
  if(mosPrev && mosPrev.m === m){ mosPrev = null; mosApply(m, mosGet(m), true); return; }
  mosPreviewEnd(); mosApply(m, !mosGet(m), true);
}
function mosOpen(btn){
  var fl = document.getElementById('mostraFly'); if(!fl) return;
  clearTimeout(mosClose);
  var r = btn.getBoundingClientRect();
  fl.classList.add('open'); fl.style.top = (r.bottom + 6) + 'px';
  fl.style.left = Math.max(8, Math.min(r.left, window.innerWidth - fl.offsetWidth - 8)) + 'px';
  btn.setAttribute('aria-expanded', 'true');
  mosRefresh();
}
function mosShut(){
  var fl = document.getElementById('mostraFly'); mosPreviewEnd(); mosPinned = false;
  if(fl) fl.classList.remove('open');
  var mb = document.querySelector('#tlCmds [data-act="mostra"]'); if(mb){ mb.setAttribute('aria-expanded', 'false'); mb.classList.remove('pinned'); }
}
function buildMostra(btn){
  var old = document.getElementById('mostraFly'); if(old) old.remove();
  var fl = h('div',{ id:'mostraFly', class:'mostrafly', role:'toolbar', 'aria-label':'Mostra' });
  MOSTRA.forEach(function(m){
    var b = h('button',{ type:'button', class:'tbtn', 'data-act':m.act, 'data-tip':m.label+' — '+m.tip, 'aria-label':m.label, 'aria-pressed':'false' }, icon(m.ic));
    b.addEventListener('mouseenter',function(){
      clearTimeout(mosTimer);
      mosTimer = setTimeout(function(){ if(mosPrev) mosPreviewEnd(); mosPrev = { m:m, old:mosGet(m) }; mosApply(m, !mosPrev.old, false); }, 120);
    });
    b.addEventListener('mouseleave',function(){ mosPreviewEnd(); });
    b.addEventListener('click',function(e){ e.stopPropagation(); mosToggle(m); });
    fl.appendChild(b);
  });
  document.body.appendChild(fl);
  var wrapEnter = function(){ clearTimeout(mosClose); mosOpen(btn); };
  var wrapLeave = function(){ clearTimeout(mosClose); if(mosPinned) return; mosClose = setTimeout(mosShut, 250); };
  btn.addEventListener('mouseenter', wrapEnter); btn.addEventListener('mouseleave', wrapLeave);
  fl.addEventListener('mouseenter',function(){ clearTimeout(mosClose); }); fl.addEventListener('mouseleave', wrapLeave);
  btn.addEventListener('focus', wrapEnter);
  btn.addEventListener('click',function(){
    if(mosPinned){ mosShut(); } else { mosPinned = true; btn.classList.add('pinned'); mosOpen(btn); }
  });
  fl.addEventListener('focusout',function(e){ if(!mosPinned && !fl.contains(e.relatedTarget) && e.relatedTarget !== btn) mosClose = setTimeout(mosShut, 250); });
  btn.addEventListener('keydown',function(e){ if(e.key === 'Escape') mosShut(); });
  fl.addEventListener('keydown',function(e){ if(e.key === 'Escape'){ mosShut(); btn.focus(); } });
  document.addEventListener('mousedown',function(e){ if(!mosPinned) return; if(fl.contains(e.target) || btn.contains(e.target)) return; mosShut(); });
}
function tlcSeg(it, i){
  if(it.lv){ setShowLevel(it.vv[i]); return; }
  if(it.pk){ prefs[it.pk] = it.vv[i]; savePrefs(); applyGroupStyle(); renderTimeline(); renderToolbarState(); return; }
  if(it.vk === 'scale') setScale(it.vv[i]); else setView(it.vk, it.vv[i]);
}
function tlcAct(it, el){
  if(it.soon){ toast('Disponibile nel '+it.soon); return; }
  if(it.act === 'today') tlGoToday(); else if(it.act === 'gotoDay') openGotoDay(el); else if(it.act === 'tlopts') openTlOpts(el); else if(it.act === 'calendar') openCalendar(el);
  else if(it.act === 'mkNew') newMarker(el); else if(it.act === 'mkList') openMarkers(el);
  else if(it.act === 'color') pickColorFor(el, ui.sel.slice());
  else if(it.act === 'mostra'){ /* gestito dal pulsante */ }
  else if(it.act === 'link') setLinkMode(!(ui.linkMode && !ui.linkRigid), false);
  else if(it.act === 'linkRigid') setLinkMode(!(ui.linkMode && ui.linkRigid), true);
  else if(it.act === 'locks') setView('showLocks', P.view.showLocks === false);
  else if(it.act === 'critical'){ setView('showCritical', !P.view.showCritical); if(P.view.showCritical && !P.items.some(function(x){ return x.predecessors && x.predecessors.length; })) toast('Il percorso critico richiede collegamenti tra le attività: senza dipendenze è critico solo l\'item che termina per ultimo.', 5200); }
  else if(it.act === 'band') openPeriods(el, null);
  else if(it.act === 'baseline') openBaselines(el, null);
  else if(it.act === 'mkSync'){ realignMarkers(); toast('Inizio e Fine lavori seguono di nuovo le attività.'); }
}
function buildTlCmds(){
  var box = $('#tlCmds'); if(!box) return; box.textContent = '';
  var cap = null;
  function flush(){ if(cap){ box.appendChild(cap); cap = null; } }
  TLC.forEach(function(it){
    var el;
    if(it.sep){ flush(); el = h('span',{ class:'vgap'+(it.far ? ' far' : '') }); it.el = el; box.appendChild(el); return; }
    if(it.goto){
      var gi = h('input',{ type:'text', class:'gtin', id:'gtQuick', 'aria-label':'Vai a una data', placeholder:virtOn() ? 'G12' : 'gg/mm/aa', 'data-tip':'Data da raggiungere (gg/mm/aa, 19 nov 26, aaaa-mm-gg). Invio per andare' });
      var gg = h('button',{ type:'button', class:'gtgo', 'data-tip':'Centra la timeline sulla data indicata' }, 'Vai');
      var gdo = function(){ gotoQuick(gi); };
      gg.addEventListener('click', gdo); gi.addEventListener('keydown',function(e){ if(e.key === 'Enter'){ e.preventDefault(); gdo(); } e.stopPropagation(); });
      gi.addEventListener('focus', function(){ gi.classList.remove('pulse'); }); gi.addEventListener('input', function(){ gi.classList.remove('pulse'); });
      var gfit = h('button',{ class:'tbtn', type:'button', 'data-act':'fitall', 'aria-label':'Mostra tutto il progetto', 'data-tip':'Mostra tutto il progetto: adatta lo zoom (come il doppio clic sulla barra di scorrimento). Di nuovo: torna alla vista precedente' }, icon('fitall'));
      gfit.addEventListener('click',function(){ tlFitAll(); if(gfit.blur) gfit.blur(); });
      var gib = h('button',{ class:'gtcal', type:'button', 'data-act':'gotoDay', 'aria-label':'Calendario: un giorno o un intervallo di date', 'data-tip':'Calendario: scegli un giorno o un intervallo e vedi i giorni solari e lavorativi' }, icon('calendar'));
      gib.addEventListener('click',function(){ gi.classList.remove('pulse'); openGotoDay(gib); if(gib.blur) gib.blur(); });
      el = h('div',{ class:'gtbox' }, gfit, h('span',{ class:'gtwrap' }, gi, gib), gg);
      it.el = el; if(!cap) cap = h('div',{ class:'tcap' }); cap.appendChild(el); return;
    }
    if(it.seg){
      el = h('div',{ class:'seg', 'data-tip':it.tip });
      it.opts.forEach(function(o, i){
        var bt = h('button',{ type:'button', 'aria-pressed':'false', 'data-vk':it.vk || null, 'data-pk':it.pk || null, 'data-lv':it.lv ? String(it.vv[i]) : null, 'data-vv':String(it.vv[i]), 'data-tip':it.names ? it.names[i] : null, 'aria-label':it.names ? it.names[i] : null, onclick:function(ev){ tlcSeg(it, i); ev.currentTarget.blur(); } });
        if(it.ico) bt.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + o + '</svg>'; else bt.textContent = o;
        el.appendChild(bt);
      });
    } else {
      el = h('button',{ class:'tbtn'+(it.soon ? ' is-disabled' : ''), type:'button', 'aria-label':it.tip, 'data-tip':it.tip, 'data-soon':it.soon || null, 'data-act':it.act || null, 'data-vt':it.vt || null, 'data-ph':it.ph ? '1' : null }, icon(it.ic));
      if(it.mostra){ el.setAttribute('aria-haspopup','true'); el.setAttribute('aria-expanded','false'); buildMostra(el); }
      else el.addEventListener('click',function(){ tlcAct(it, el); if(el.blur) el.blur(); });
    }
    it.el = el; if(!cap) cap = h('div',{ class:'tcap' }); cap.appendChild(el);
  });
  flush();
  var mb = h('button',{ class:'tbtn tlmore ov', type:'button', 'aria-label':'Altri comandi della timeline', 'data-tip':'Altri comandi della timeline' }, icon('more'));
  mb.addEventListener('click',function(){
    var r = mb.getBoundingClientRect(), ent = [];
    (ui.tlcHidden || []).forEach(function(it){
      if(it.seg){ it.opts.forEach(function(o, i){ var cur = it.pk ? prefs[it.pk] === it.vv[i] : it.lv ? currentShowLevel() === it.vv[i] : (P.view[it.vk] || (it.vk === 'groupMode' ? 'compact' : 'weeks')) === it.vv[i]; ent.push({ label:it.lv ? it.names[i] : it.ico ? it.names[i] : it.label+': '+o, note:cur ? 'attivo' : null, fn:function(){ tlcSeg(it, i); } }); }); }
      else if(it.mostra) MOSTRA.forEach(function(m){ ent.push({ label:'Mostra: '+m.label, note:mosGet(m) ? 'attivo' : 'spento', fn:function(){ mosToggle(m); } }); });
      else ent.push({ label:it.label, note:it.soon || null, disabled:!!it.soon, fn:function(){ tlcAct(it, mb); } });
    });
    openMenuAt(r.left, r.bottom + 6, ent);
  });
  box.appendChild(mb);
}
/* i comandi che non entrano passano nel menu «Altri comandi», per gruppi interi (l'ultimo gruppo per primo) */
function layoutTlCmds(){
  var box = $('#tlCmds'), head = box && box.parentNode, mb, k, n, ends = [];
  if(!box || !head || !head.clientWidth || !TLC[0].el) return;
  mb = box.querySelector('.tlmore'); ui.tlcHidden = [];
  function apply(cnt){
    var q, j, more;
    for(q = 0; q < TLC.length; q++){
      if(TLC[q].sep){ more = false; for(j = q + 1; j < cnt; j++) if(!TLC[j].sep){ more = true; break; } TLC[q].el.classList.toggle('ov', !(q < cnt && more)); }
      else TLC[q].el.classList.toggle('ov', q >= cnt);
    }
    mb.classList.toggle('ov', cnt >= TLC.length);
  }
  function fits(){ return box.scrollWidth <= box.clientWidth + 1; }
  head.classList.remove('notitle'); apply(TLC.length); if(fits()) return;
  head.classList.add('notitle'); if(fits()) return;   /* se i comandi non entrano, il titolo della sezione cede lo spazio */
  for(k = TLC.length - 1; k > 0; k--) if(TLC[k].sep) ends.push(k);
  for(k = 0; k < ends.length; k++){ apply(ends[k]); if(fits()){ n = ends[k]; break; } }
  if(n === undefined){ n = ends.length ? ends[ends.length - 1] : TLC.length; while(n > 0){ n--; apply(n); if(fits()) break; } }
  for(k = n; k < TLC.length; k++) if(!TLC[k].sep) ui.tlcHidden.push(TLC[k]);
}

