/* ===================== Elenco item (modulo 2) ===================== */
var COLS = [
  { id:'name',     label:'Nome',         tip:'Nome' },
  { id:'start',    label:'Inizio',       tip:'Data di inizio', w:124, lock:'lockStart' },
  { id:'end',      label:'Fine',         tip:'Data di fine', w:124, lock:'lockEnd' },
  { id:'deadline', label:'Scadenza',     tip:'Scadenza (data limite): contrattuale o di consegna, non si sposta con i collegamenti; il ritardo rispetto alla fine prevista è segnalato in rosso. Esempio: 15/12/26', w:128, opt:true, adv:true },
  { id:'dur',      label:'Durata',       tip:'Durata in giorni lavorativi', w:82, num:true },
  { id:'hours',    label:'Ore',          tip:'Ore lavorative al giorno dell\'attività (predefinite: quelle del progetto, 8). Valori rapidi: 8, 4 (mezza giornata), 0 (non conteggiata). Non si applicano ad Attese, Milestone e Indicazioni', w:62, num:true, opt:true, adv:true },
  { id:'progress', label:'%',            tip:'Avanzamento', w:74, num:true },
  { id:'assignee', label:'Assegnatario', tip:'Assegnatario', w:150 },
  { id:'crew',     label:'Persone',      tip:'Persone impiegate sull\'attività, moltiplicano le ore (predefinito 1)', w:84, num:true, opt:true, adv:true },
  { id:'hpd',      label:'Ore/giorno tot.', tip:'Ore al giorno totali dell\'attività: ore al giorno × persone (esempio 8 ore × 3 persone = 24). Calcolata', w:100, num:true, opt:true, adv:true, calc:true },
  { id:'manh',     label:'Ore-uomo',     tip:'Ore-uomo previste, durata × ore al giorno × persone (attese e milestone escluse, i gruppi sommano le attività)', w:92, num:true, opt:true, adv:true, calc:true },
  { id:'notes',    label:'Note',         tip:'Note (fino a 150 caratteri)', w:190 },
  { id:'label',    label:'Etichetta',    tip:'Etichetta mostrata nella barra', w:150, adv:true },
  { id:'preds',    label:'Predecessori', tip:'Predecessori, esempio: 3, 5FS+2', w:142, adv:true },
  { id:'dstart',   label:'Δ inizio',     tip:'Scostamento dell\'inizio rispetto alla baseline attiva (giorni)', w:84, num:true, opt:true, dev:true, adv:true },
  { id:'dend',     label:'Δ fine',       tip:'Scostamento della fine rispetto alla baseline attiva (giorni)', w:84, num:true, opt:true, dev:true, adv:true },
  { id:'ddur',     label:'Δ durata',     tip:'Scostamento della durata rispetto alla baseline attiva (giorni lavorativi)', w:92, num:true, opt:true, dev:true, adv:true },
  { id:'margin',   label:'Margine',      tip:'Margine totale in giorni lavorativi (0 = percorso critico)', w:84, num:true, opt:true, dev:true, mg:true, adv:true }
];
var NAME_MIN = 200;
function idW(){ var n = (typeof P !== 'undefined' && P && P.items) ? P.items.length : 0; return n >= 1000 ? 62 : 54; }   /* colonna «#» stretta: lo spazio va al nome */
function colById(id){ for(var i = 0; i < COLS.length; i++) if(COLS[i].id === id) return COLS[i]; return null; }
function itemByUid(u){ for(var i = 0; i < P.items.length; i++) if(P.items[i].uid === u) return P.items[i]; return null; }
function colHidden(id){ var c = colById(id); if(id === 'name') return false; if(c && c.opt) return (P.view.shownColumns || []).indexOf(id) < 0; return P.view.hiddenColumns.indexOf(id) >= 0; }
/* ordine delle colonne (salvato nel progetto): Nome resta sempre per prima, le altre seguono P.view.colOrder */
function colOrderIds(){
  var base = COLS.filter(function(c){ return c.id !== 'name'; }).map(function(c){ return c.id; }), seen = {}, out = [];
  ((P.view && P.view.colOrder) || []).forEach(function(id){ if(base.indexOf(id) >= 0 && !seen[id]){ seen[id] = 1; out.push(id); } });
  base.forEach(function(id){ if(!seen[id]) out.push(id); });
  return out;
}
function visCols(){ var by = {}, out; COLS.forEach(function(c){ by[c.id] = c; }); out = [by.name]; colOrderIds().forEach(function(id){ if(!colHidden(id)) out.push(by[id]); }); return out; }
function visRows(){
  var out = [], hideUntil = -1, i, n = P.items.length, sh = !!ui.showHid, it;
  for(i = 0; i < n; i++){
    if(i < hideUntil) continue;
    it = P.items[i];
    if(it.hidden && !sh){ hideUntil = isGroupAt(P, i) ? blockEnd(P, i) : i + 1; continue; }   /* riga nascosta (solo vista): sparisce con i suoi figli, i dati restano */
    out.push(i);
    if(it.type === 'group' && it.collapsed) hideUntil = blockEnd(P, i);
  }
  return out;
}
function hiddenCount(){ var n = 0; P.items.forEach(function(x){ if(x.hidden) n++; }); return n; }
function toggleHidden(u){
  var it = itemByUid(u); if(!it) return;
  var tg = ui.sel.indexOf(u) >= 0 ? ui.sel.slice() : [u], v = !it.hidden;
  commit(v ? 'Nascondi righe' : 'Mostra righe', function(p){ tg.forEach(function(x){ var q = p.items.filter(function(z){ return z.uid === x; })[0]; if(q){ if(v) q.hidden = true; else delete q.hidden; } }); });
  selectedHiddenFix(); render();
}
function setShowHidden(v){ ui.showHid = !!v; selectedHiddenFix(); render(); }
function gridInfo(list, nameW, tight){
  var vc = list || visCols(), zk = Math.min(140, Math.max(80, +prefs.itemScale || 100)) / 100, nw = nameW || NAME_MIN, fx = !nameW && P && P.view && +P.view.nameW > 0;
  if(fx) nw = Math.max(120, Math.min(900, +P.view.nameW));   /* larghezza della colonna Nome impostata a mano: fissa, il pannello scorre in orizzontale */
  if(!nameW && document.documentElement.hasAttribute('data-mob')){ nw = 150; fx = true; }   /* smartphone: colonna Nome stretta e fissa, così restano visibili le date */
  document.documentElement.style.setProperty('--idw', idW()+'px');
  function sc(v){ return 'calc('+v+'px*var(--ki,1))'; }
  var tpl = sc(idW())+' '+(fx ? sc(nw) : 'minmax('+sc(nw)+',1fr)'), min = Math.round((idW() + nw) * zk);
  vc.forEach(function(c){ if(c.id !== 'name'){ var cw = tight && c.lock ? tight[c.id] : c.w; tpl += ' '+sc(cw); min += Math.round(cw * zk); } });
  return { cols:vc, tpl:tpl, min:min };
}
function applyItemsWidth(){
  var g = gridInfo(), w = prefs.itemsW || Math.min(g.min, Math.round(window.innerWidth * 0.42));
  w = Math.max(300, Math.min(w, Math.round(window.innerWidth * 0.8)));
  $('#panels').style.setProperty('--w-items-open', w+'px');
}
function whyReadOnly(i, col){
  var it = P.items[i];
  if(col === 'manh') return 'Le ore-uomo sono calcolate: durata × ore al giorno × persone.';
  if(col === 'hpd') return 'Le ore al giorno totali sono calcolate: ore al giorno × persone.';
  if(isGroupAt(P, i)) return 'Le date, la durata e l\'avanzamento di un gruppo sono calcolati dagli elementi che contiene.';
  if(it.type === 'indication') return col === 'preds' ? 'Le indicazioni non hanno dipendenze.' : col === 'progress' ? 'Le indicazioni non hanno avanzamento.' : 'Le date derivano dalle attività coperte: modifica l\'elenco delle attività coperte nei Dettagli.';
  if(it.type === 'milestone' && (col === 'end' || col === 'dur')) return 'Una milestone dura un solo giorno: si modifica solo la data di inizio.';
  if(col === 'dur' && it.lockStart && it.lockEnd) return 'Con entrambe le date bloccate la durata è calcolata e non modificabile.';
  if(col === 'start' || col === 'end') return 'La data è bloccata: sblocca il lucchetto per modificarla.';
  return 'Campo non modificabile.';
}

/* Ore-uomo: durata × ore al giorno × persone per i task; i gruppi sommano i task contenuti (attese, milestone e indicazioni non contano) */
var mhCache = null, mhKey = '';
function manHoursMap(p){
  var key = (ui.cpmTick || 0)+'|'+hist.undo.length+'|'+hist.redo.length+'|'+p.items.length+'|'+(p.calendar.hoursPerDay || 8);
  if(mhCache && mhCache.p === p && mhKey === key) return mhCache.m;
  var m = {}, acc = [0,0,0,0,0,0,0], hpd = p.calendar.hoursPerDay || 8, i, it, v, L;
  for(i = p.items.length - 1; i >= 0; i--){
    it = p.items[i]; L = it.level;
    if(it.type === 'group'){ v = acc[L+1]; acc[L+1] = 0; if(v > 0) m[it.uid] = v; }
    else if(it.type === 'task'){ v = (it.duration || 0) * (it.hoursPerDay != null ? it.hoursPerDay : hpd) * (it.crew || 1); if(v > 0) m[it.uid] = v; }
    else v = 0;
    acc[L] += v;
  }
  mhCache = { p:p, m:m }; mhKey = key; return m;
}
function manHoursOf(p, it){ var v = manHoursMap(p)[it.uid]; return v === undefined ? null : v; }
function fmtHours(v){ return (Math.round(v * 10) / 10).toString().replace('.', ','); }
var treeMask = [];
function computeTree(){
  var n = P.items.length, seen = [0,0,0,0,0,0,0], hn = new Array(n), cur = [0,0,0,0,0,0,0], i, L, l, m;
  for(i = n-1; i >= 0; i--){ L = P.items[i].level; hn[i] = seen[L] ? 1 : 0; seen[L] = 1; for(l = L+1; l <= 5; l++) seen[l] = 0; }
  treeMask = new Array(n);
  for(i = 0; i < n; i++){ L = P.items[i].level; cur[L] = hn[i]; m = 0; for(l = 1; l <= L; l++) if(cur[l]) m |= (1 << l); treeMask[i] = m; }
}
function guideEl(cls, d, w){
  var e = h('i',{ class:cls });
  e.style.left = 'calc(8px + '+(d-2)+' * var(--ind) + 9px)';
  if(w) e.style.width = 'calc(var(--ind) - '+w+'px)';
  return e;
}
function renderItems(){
  ui.cpmTick = (ui.cpmTick || 0) + 1;
  computeTree();
  var wrap = $('#itemsWrap'), body = $('#itemsBody'), cols = $('#itemsCols'), g = gridInfo(), vr = visRows();
  var sc = wrap.scrollTop, scl = wrap.scrollLeft, frag = document.createDocumentFragment();
  wrap.style.setProperty('--gcols', g.tpl); wrap.style.setProperty('--gmin', g.min+'px');
  $('#panels').style.setProperty('--nrows', String(Math.max(vr.length + 1, 28)));
  cols.textContent = '';
  var hcnt = hiddenCount(), hid0 = h('div',{ class:'c c-id s1', 'data-tip':'Numero di riga. Al passaggio del cursore compare la maniglia per spostare la riga.' }, h('span',{ text:'#' }));
  if(hcnt || ui.showHid) hid0.appendChild(h('span',{ class:'eyh'+(ui.showHid ? ' on' : ''), role:'button', 'aria-pressed':String(!!ui.showHid), 'aria-label':'Mostra le righe nascoste', 'data-tip':(ui.showHid ? 'Le righe nascoste sono visibili (attenuate): clic per nasconderle di nuovo' : hcnt + (hcnt === 1 ? ' riga nascosta' : ' righe nascoste') + ': clic per mostrarle (attenuate) e poterle riattivare') }, icon(ui.showHid ? 'eye' : 'eyeoff')));
  cols.appendChild(hid0);
  g.cols.forEach(function(c){
    var hc = h('div',{ class:'c c-'+c.id+(c.id === 'name' ? ' s2' : ''), text:c.label, 'data-tip':c.tip, 'data-hcol':c.id });
    if(c.id === 'name') hc.appendChild(h('span',{ class:'nres', 'data-tip':'Trascina per allargare solo la colonna Nome (il pannello scorre in orizzontale). Doppio clic: larghezza automatica.' }));
    cols.appendChild(hc);
  });
  vr.forEach(function(i){ frag.appendChild(rowEl(P.items[i], i, g.cols)); });
  var add = h('div',{ class:'row add', 'data-tip':'Aggiunge un item in fondo all\'elenco', 'data-keys':'Alt+Invio' }, h('div',{ class:'c c-id s1', text:'+' }), h('div',{ class:'c c-name s2' }, h('span',{ class:'t', text:'Nuovo item' })));
  frag.appendChild(add);
  body.textContent = ''; body.appendChild(frag);
  wrap.scrollTop = sc; wrap.scrollLeft = scl;
  sugClose();
  if(ui.edit) focusEditor();
  layoutVT();
}
function rowEl(it, i, vcols){
  var sel = ui.sel.indexOf(it.uid) >= 0, grp = it.type === 'group';
  var row = h('div',{ class:'row'+(sel ? ' sel' : '')+(grp ? ' grp' : '')+(it.hidden ? ' hid' : '')+(!it.hidden && hidAnc(P, i) ? ' hidp' : ''), 'data-uid':it.uid });
  row.appendChild(h('div',{ class:'c c-id s1' }, h('span',{ class:'n', text:String(i+1) }), h('span',{ class:'g', 'data-tip':'Trascina per spostare: in verticale cambia l\'ordine, in orizzontale il livello' }, icon('grip')),
    h('span',{ class:'eyb'+(it.hidden ? ' off' : ''), role:'button', 'aria-label':it.hidden ? 'Mostra la riga' : 'Nascondi la riga', 'aria-pressed':String(!it.hidden), 'data-tip':it.hidden ? 'Riga nascosta (solo vista): clic per mostrarla di nuovo' : 'Nascondi la riga (solo vista: date e collegamenti non cambiano)' }, icon(it.hidden ? 'eyeoff' : 'eye'))));
  vcols.forEach(function(c){ row.appendChild(cellEl(it, i, c)); });
  return row;
}
function itemRowEl(it, i, cols){ return rowEl(it, i, cols); }   /* alias: in expBuild il nome rowEl è una variabile locale */
function cellEl(it, i, col){
  var id = col.id, grp = it.type === 'group', ms = it.type === 'milestone', ind = it.type === 'indication';
  var active = !ui.rowSel && ui.cell && ui.cell.uid === it.uid && ui.cell.col === id;
  var editing = ui.edit && ui.edit.uid === it.uid && ui.edit.col === id;
  var ro = id !== 'name' && !canEdit(P, i, id);
  var c = h('div',{ class:'c c-'+id+(id === 'name' ? ' s2' : '')+(active ? ' act' : '')+(ro ? ' ro' : '')+(col.num ? ' num' : ''), 'data-col':id });
  if(id === 'name'){
    var L = it.level, msk = treeMask[i] || 0, d;
    c.style.paddingLeft = 'calc(8px + '+(L-1)+' * var(--ind))';
    for(d = 2; d < L; d++) if(msk & (1 << d)) c.appendChild(guideEl('gv', d));
    if(L >= 2){
      c.appendChild(guideEl('ge', L, (grp || ms) ? 9 : 5));
      if(msk & (1 << L)) c.appendChild(guideEl('gl', L));
    }
    if(grp && !it.collapsed) c.appendChild(guideEl('gs', L+1));
    if(grp) c.appendChild(h('button',{ class:'chev', type:'button', tabindex:'-1', 'aria-label':it.collapsed ? 'Espandi' : 'Comprimi', 'data-tip':it.collapsed ? 'Espandi il gruppo' : 'Comprimi il gruppo' }, icon(it.collapsed ? 'right' : 'down')));
    else if(ms) c.appendChild(h('span',{ class:'dia ck', 'data-tip':'Milestone · clic per cambiare il colore', style:'--tc:'+itemHex(P, i) }));
    else if(ind) c.appendChild(h('span',{ class:'idot ck', 'data-tip':'Indicazione · clic per cambiare il colore', style:'--tc:'+itemHex(P, i) }));
    else if(it.type === 'wait') c.appendChild(h('span',{ class:'tdot wdt ck', 'data-tip':'Attesa (nessuna risorsa) · clic per cambiare il colore', style:'--tc:'+itemHex(P, i) }));
    else c.appendChild(h('span',{ class:'tdot ck', 'data-tip':'Clic per cambiare il colore', style:'--tc:'+itemHex(P, i) }));
    if(grp) c.appendChild(h('span',{ class:'gsym ck', 'data-tip':'Gruppo · clic per cambiare il colore', style:'--tc:'+itemHex(P, i) }));
  }
  if(editing){ c.appendChild(editorEl(it, i, col)); return c; }
  if(col.dev && !col.mg){ var dvv = devVal(it, id); if(dvv > 0) c.classList.add('dpos'); else if(dvv < 0) c.classList.add('dneg'); }
  if(col.mg && marginOf(it) === 0) c.classList.add('dpos');
  var txt = cellText(P, it, id);
  if(id === 'progress' && !it.progress) txt = '';
  if(id === 'deadline' && dlLate(it) > 0){ c.classList.add('dlate'); c.setAttribute('data-tip', 'Scadenza superata di ' + dlLate(it) + (dlLate(it) === 1 ? ' giorno' : ' giorni') + ' (fine prevista: ' + fmtISO(it.end || it.start) + ')'); }
  if(id === 'hours' && txt && it.hoursPerDay == null) c.classList.add('dflt');
  c.appendChild(h('span',{ class:'t'+(!txt && id === 'name' ? ' blank' : ''), text: txt || (id === 'name' ? '(senza nome)' : '') }));
  if(col.lock && !grp && !ro){
    c.appendChild(h('button',{ class:'calb', type:'button', tabindex:'-1', 'data-cal':id, 'aria-label':'Scegli la data dal calendario', 'data-tip':'Scegli la data dal calendario' }, icon('calendar')));
  }
  if(col.lock && !grp && !(ms && id === 'end')){
    var on = !!it[col.lock];
    c.appendChild(h('button',{ class:'lockb'+(on ? ' on' : ''), type:'button', tabindex:'-1', 'data-lock':col.lock, 'aria-pressed':String(on),
      'data-tip':on ? 'Data bloccata: clic per sbloccare' : 'Blocca la data: non si sposta né si ridimensiona' }, icon('lock')));
  }
  if(id === 'progress' && !grp && !ro){
    c.appendChild(h('button',{ class:'ddb', type:'button', tabindex:'-1', 'data-pg':'1', 'aria-label':'Scegli la percentuale di avanzamento', 'data-tip':'Scegli la percentuale di avanzamento' }, icon('down')));
  }
  if(id === 'name') c.appendChild(h('button',{ class:'dots', type:'button', tabindex:'-1', 'aria-label':'Menu della riga', 'data-tip':'Comandi della riga' }, icon('more')));
  return c;
}
function editorEl(it, i, col){
  var inp = h('input',{ type:'text', value:(ui.edit.replace !== undefined ? ui.edit.replace : editText(P, it, col.id)), 'aria-label':col.tip, autocomplete:'off', spellcheck:'false' });
  if(col.id === 'hours'){ inp._src = HOURS_Q; inp._lbl = HOURS_L; }
  if(col.id === 'assignee' || col.id === 'hours') sugAttach(inp, function(){ endEdit('stay', true); });
  if(col.id === 'notes') inp.maxLength = 150; else if(col.id === 'name') inp.maxLength = 200; else inp.maxLength = 120;
  if(col.num) inp.style.textAlign = 'right';
  inp.addEventListener('keydown',function(ev){
    ev.stopPropagation();
    if((col.id === 'assignee' || col.id === 'hours') && sugKey(ev, inp)){ ev.preventDefault(); return; }
    if(ev.key === 'Enter'){ ev.preventDefault(); endEdit(ev.ctrlKey || ev.altKey || ev.metaKey ? 'series' : (ev.shiftKey ? 'stay' : 'down'), true); }   /* Invio conferma e passa alla riga sotto, se esiste; Ctrl/Alt+Invio crea una nuova riga */
    else if(ev.key === 'Escape'){ ev.preventDefault(); var fr = ui.edit && ui.edit.fresh, fu = ui.edit && ui.edit.uid; endEdit('stay', false); if(fr) dropFresh(fu); }
    else if(ev.key === 'Tab'){ ev.preventDefault(); endEdit(ev.shiftKey ? 'prev' : 'next', true); }
  });
  inp.addEventListener('blur',function(){ if(ui.edit && ui.edit.el === inp) endEdit('stay', true); });
  ui.edit.el = inp;
  return inp;
}
function focusEditor(){ var e = ui.edit && ui.edit.el; if(e && e.isConnected){ e.focus(); var l = e.value.length; try{ e.setSelectionRange(l, l); }catch(x){} } }

/* Selezione senza ricostruire le righe (necessario per il doppio clic) */
function refreshSel(){
  var rows = $('#itemsBody').querySelectorAll('.row[data-uid]'), k, r, u, cells, j;
  for(k = 0; k < rows.length; k++){
    r = rows[k]; u = r.getAttribute('data-uid');
    r.classList.toggle('sel', ui.sel.indexOf(u) >= 0);
    cells = r.querySelectorAll('.c[data-col]');
    for(j = 0; j < cells.length; j++) cells[j].classList.toggle('act', !!(!ui.rowSel && ui.cell && ui.cell.uid === u && ui.cell.col === cells[j].getAttribute('data-col')));
  }
  renderToolbarState(); tlSel(); rmSyncSel();
}
function afterSelect(){ refreshSel(); if(ui.sheetOff && ui.sel[0] !== ui.sheetOff) ui.sheetOff = null; mobSheetUpdate(); renderDetails(); renderToolbarState(); if(document.activeElement && document.activeElement !== document.body && document.activeElement.blur && !(ui.edit && ui.edit.el === document.activeElement)) document.activeElement.blur(); }
function scrollToRow(u){
  var r = $('#itemsBody .row[data-uid="'+u+'"]'), w = $('#itemsWrap'); if(!r) return;
  var hh = $('#itemsCols').offsetHeight, top = r.offsetTop, bot = top + r.offsetHeight;
  if(top < w.scrollTop) w.scrollTop = top; else if(bot > w.scrollTop + w.clientHeight - hh) w.scrollTop = bot - w.clientHeight + hh + 4;
}
function navCols(){ return visCols().map(function(c){ return c.id; }); }
function setActive(u, col, mode, ev){
  var vr = visRows().map(function(i){ return P.items[i].uid; });
  if(vr.indexOf(u) < 0) return;
  if(mode === 'range' && ui.anchor && vr.indexOf(ui.anchor) >= 0){
    var a = vr.indexOf(ui.anchor), b = vr.indexOf(u), lo = Math.min(a,b), hi = Math.max(a,b);
    ui.sel = vr.slice(lo, hi+1);
  } else if(mode === 'toggle'){
    var at = ui.sel.indexOf(u); if(at >= 0) ui.sel.splice(at,1); else ui.sel.push(u);
    ui.anchor = u;
  } else { ui.sel = [u]; ui.anchor = u; }
  ui.cell = { uid:u, col:col || (ui.cell && ui.cell.col) || 'name' };
  ui.rowSel = false;
  afterSelect();
  scrollToRow(u);
}
function deselectAll(){
  if(!ui.sel.length && !ui.cell) return;
  if(ui.edit) endEdit('stay', true);
  ui.sel = []; ui.anchor = null; ui.cell = null; ui.rowSel = false;
  afterSelect();
}
function actClear(){
  var col = ui.cell && ui.cell.col, c = col && colById(col), uids = ui.sel.slice(), done = 0, ro = 0, why = '';
  if(!c || !uids.length) return;
  commit('Cancella '+c.label.toLowerCase(), function(p){
    uids.forEach(function(u){
      var i = findIdx(p, u); if(i < 0) return;
      if(!canEdit(p, i, col)){ ro++; if(!why) why = whyReadOnly(i, col); return; }
      if(editText(p, p.items[i], col) === '') return;
      setField(p, u, col, ''); done++;
    });
  });
  if(!done && ro) toast(why, 3800);
}
function actCanc(){
  if(!ui.sel.length) return;
  if(ui.rowSel === true) { actDelete(); return; }
  if(ui.rowSel === 'tl'){ toast('Per eliminare la riga seleziona il suo numero (#) nell\'elenco e premi Canc.', 3800); return; }
  actClear();
}
function selectedHiddenFix(){
  var vr = {}; visRows().forEach(function(i){ vr[P.items[i].uid] = true; });
  ui.sel = ui.sel.filter(function(u){ return vr[u]; });
  if(ui.cell && !vr[ui.cell.uid]) ui.cell = ui.sel.length ? { uid:ui.sel[0], col:ui.cell.col } : null;
}

/* Modifica di cella */
function startEdit(u, col, opt){
  if(ui.consult){ toast(CONSULT_MSG, 3600); return; }
  var i = findIdx(P, u); if(i < 0) return;
  col = col || (ui.cell && ui.cell.col) || 'name';
  var c = colById(col); if(!c || colHidden(col)) return;
  if(!canEdit(P, i, col)){ toast(whyReadOnly(i, col), 3800); return; }
  if(ui.edit) endEdit('stay', true);
  ui.edit = { uid:u, col:col, el:null, replace:opt && opt.replace, fresh:!!(opt && opt.fresh) };
  ui.cell = { uid:u, col:col }; ui.rowSel = false;
  if(ui.sel.indexOf(u) < 0 || ui.sel.length > 1){ ui.sel = [u]; ui.anchor = u; }
  renderItems(); renderDetails(); renderToolbarState(); scrollToRow(u); focusEditor();
}
function neighborEditable(u, col, dir){
  var vr = visRows(), nc = navCols(), seq = [], k;
  vr.forEach(function(i){ nc.forEach(function(c){ seq.push({ i:i, c:c }); }); });
  var pos = -1;
  for(k = 0; k < seq.length; k++) if(P.items[seq[k].i].uid === u && seq[k].c === col){ pos = k; break; }
  if(pos < 0) return null;
  for(k = pos + dir; k >= 0 && k < seq.length; k += dir){ if(canEdit(P, seq[k].i, seq[k].c)) return { uid:P.items[seq[k].i].uid, col:seq[k].c }; }
  return null;
}
function dropFresh(u){
  var it = itemByUid(u), op = hist.undo[hist.undo.length-1];
  if(!it || it.name.trim() || !op || !/^Nuov/.test(op.label)) return;
  var vr = visRows().map(function(i){ return P.items[i].uid; }), k = vr.indexOf(u);
  undo(true);
  var vr2 = visRows().map(function(i){ return P.items[i].uid; });
  if(vr2.length){ var t = vr2[Math.max(0, Math.min(vr2.length-1, k-1))]; setActive(t, 'name', 'single'); }
}
/* Suggerimenti dinamici per l'assegnatario */
var sug = { el:null, inp:null, items:[], hi:-1 };
function normS(x){ x = String(x).toLowerCase(); try{ x = x.normalize('NFD').replace(/[\u0300-\u036f]/g,''); }catch(e){} return x; }
var HOURS_Q = ['8','4','0'], HOURS_L = { '8':'8 · giornata intera', '4':'4 · mezza giornata', '0':'0 · non conteggiata' };
function sugClose(){ if(sug.el){ sug.el.remove(); } sug.el = null; sug.inp = null; sug.items = []; sug.hi = -1; }
function sugMark(){
  if(!sug.el) return; var k, ch = sug.el.children;
  for(k = 0; k < ch.length; k++) ch[k].classList.toggle('on', k === sug.hi);
  if(sug.hi >= 0 && ch[sug.hi].scrollIntoView) ch[sug.hi].scrollIntoView({ block:'nearest' });
}
function sugRender(inp, all, full){
  var q = full ? '' : normS(inp.value.trim()), cur = normS(inp.value.trim()), pre = [], con = [];
  (inp._src || P.assignees || []).forEach(function(a){ var nm = normS(a), at = nm.indexOf(q); if(!q){ if(all) pre.push(a); } else if(at === 0) pre.push(a); else if(at > 0) con.push(a); });
  var list = pre.concat(con);
  if(list.length === 1 && normS(list[0]) === q) list = [];
  sugClose();
  if(!list.length || !inp.isConnected) return;
  var el = h('div',{ class:'sug', role:'listbox' });
  list.forEach(function(a, k){
    var nm = normS(a), at = q ? nm.indexOf(q) : -1, it = h('div',{ class:'sugi', role:'option', 'data-i':String(k) });
    if(at >= 0){ it.appendChild(document.createTextNode(a.slice(0, at))); it.appendChild(h('b',{ text:a.slice(at, at + q.length) })); it.appendChild(document.createTextNode(a.slice(at + q.length))); }
    else it.textContent = (inp._lbl && inp._lbl[a]) || a;
    el.appendChild(it);
  });
  document.body.appendChild(el);
  var r = inp.getBoundingClientRect(), w = Math.max(r.width, 180);
  el.style.minWidth = w+'px';
  var top = r.bottom + 4;
  if(top + el.offsetHeight > window.innerHeight - 8) top = Math.max(8, r.top - el.offsetHeight - 4);
  el.style.top = top+'px'; el.style.left = Math.max(8, Math.min(r.left, window.innerWidth - el.offsetWidth - 8))+'px';
  sug.el = el; sug.inp = inp; sug.items = list; sug.hi = q ? 0 : -1;
  if(full && cur){ for(var z = 0; z < list.length; z++) if(normS(list[z]) === cur){ sug.hi = z; break; } }
  sugMark();   /* con testo digitato il primo suggerimento è già selezionato */
}
function sugKey(ev, inp){
  var k = ev.key;
  if(!sug.el || sug.inp !== inp){
    if(k === 'ArrowDown' && !ev.altKey){ sugRender(inp, true, true); if(sug.el){ if(sug.hi < 0) sug.hi = 0; sugMark(); return true; } }
    return false;
  }
  var nn = sug.items.length;
  if(k === 'ArrowDown'){ sug.hi = (sug.hi + 1) % nn; sugMark(); return true; }
  if(k === 'ArrowUp'){ sug.hi = sug.hi <= 0 ? nn - 1 : sug.hi - 1; sugMark(); return true; }
  if(k === 'Escape'){ sugClose(); return true; }
  if(k === 'Enter' || k === 'Tab'){ if(sug.hi >= 0) inp.value = sug.items[sug.hi]; sugClose(); return false; }
  return false;
}
function sugAttach(inp, onPick){
  inp._pick = onPick;
  inp.addEventListener('input',function(){ sugRender(inp, true); });
  inp.addEventListener('focus',function(){ sugRender(inp, true, !(ui.edit && ui.edit.replace !== undefined)); });
  inp.addEventListener('blur',function(){ sugClose(); });
}
document.addEventListener('mousedown',function(e){
  var it = e.target.closest && e.target.closest('.sugi'); if(!it || !sug.el) return;
  e.preventDefault();
  var inp = sug.inp, v = sug.items[+it.getAttribute('data-i')], cb = inp && inp._pick;
  if(inp){ inp.value = v; sugClose(); if(cb) cb(); }
}, true);
function endEdit(mode, save){
  var ed = ui.edit; if(!ed) return;
  var val = ed.el ? ed.el.value : '', it = itemByUid(ed.uid), okc = true;
  ui.edit = null;
  if(save && it && val !== editText(P, it, ed.col)){
    ui.lastErr = false;
    var col = colById(ed.col);
    commit('Modifica '+(col ? col.label.toLowerCase() : 'cella'), function(p){ return setField(p, ed.uid, ed.col, val); });
    okc = !ui.lastErr;
  } else renderItems();
  if(!okc){ renderItems(); return; }
  if(mode === 'down'){
    var vrd = visRows().map(function(i){ return P.items[i].uid; }), kd = vrd.indexOf(ed.uid);
    if(kd >= 0 && kd < vrd.length - 1) setActive(vrd[kd + 1], ed.col, 'single');
  }
  if(mode === 'series'){
    var its = itemByUid(ed.uid);
    if(its && its.name.trim()){ ui.cell = { uid:ed.uid, col:'name' }; actInsert('below'); }
    else if(its) dropFresh(ed.uid);
  }
  if(mode === 'next' || mode === 'prev'){
    var nx = neighborEditable(ed.uid, ed.col, mode === 'next' ? 1 : -1);
    if(nx) startEdit(nx.uid, nx.col);
  }
  if(!ui.edit && document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
}

/* Operazioni (interfaccia) */
function refUid(){ return ui.cell && itemByUid(ui.cell.uid) ? ui.cell.uid : (ui.sel.length ? ui.sel[ui.sel.length-1] : null); }
function actInsert(where){
  var ref = where === 'end' ? null : refUid(), created = null, w = where;
  if(!ref) w = 'end';
  var ok = commit(where === 'child' ? 'Nuova sottoattività' : 'Nuovo item', function(p){ created = opInsert(p, ref, w); });
  if(!ok || !created) return null;
  ui.sel = [created.uid]; ui.anchor = created.uid; ui.cell = { uid:created.uid, col:'name' };
  selectedHiddenFix(); tlSel();
  startEdit(created.uid, 'name', { fresh:true });
  return created;
}
function addItem(){ return actInsert('end'); }
function actDelete(){
  if(!ui.sel.length) return;
  var tops = topsOf(P, ui.sel), total = 0;
  tops.forEach(function(i){ total += blockEnd(P, i) - i; });
  if(total > tops.length && !window.confirm('Eliminare '+(tops.length === 1 ? 'il gruppo' : 'i gruppi selezionati')+' e tutti gli elementi che contengono ('+total+' righe in totale)?')) return;
  var first = findIdx(P, P.items[tops[0]].uid);
  commit(total > 1 ? 'Elimina '+total+' righe' : 'Elimina item', function(p){ opDelete(p, ui.sel.slice()); });
  var vr = visRows();
  if(P.items.length){ var k = Math.min(first, P.items.length-1); var u = P.items[k].uid; ui.sel = [u]; ui.anchor = u; ui.cell = { uid:u, col:(ui.cell && ui.cell.col) || 'name' }; ui.rowSel = false; selectedHiddenFix(); } else { ui.sel = []; ui.cell = null; ui.rowSel = false; }
  render();
}
var deleteSelected = actDelete;
function actLevel(dir){ if(!ui.sel.length) return; commit(dir > 0 ? 'Aumenta livello' : 'Riduci livello', function(p){ opLevel(p, ui.sel.slice(), dir); }); selectedHiddenFix(); }
function actMove(dir){ if(!ui.sel.length) return; commit(dir < 0 ? 'Sposta su' : 'Sposta giù', function(p){ opMove(p, ui.sel.slice(), dir); }); if(ui.cell) scrollToRow(ui.cell.uid); }
function actSplit(dn){
  if(ui.sel.length !== 1){ toast('Seleziona una sola barra da tagliare.', 3200); return; }
  var u = ui.sel[0], it = itemByUid(u), i = findIdx(P, u);
  if(!it || it.type !== 'task' || isGroupAt(P, i) || !it.start || !it.end){ toast('Si può tagliare solo un\'attività con inizio e fine.', 3400); return; }
  var cal = P.calendar, s = toDN(it.start), e = toDN(it.end), cut, d = workBetween(cal, s, e);
  if(d < 2){ toast('La barra dura un solo giorno lavorativo: non si può tagliare.', 3400); return; }
  if(dn === undefined || dn === null){ cut = nextWork(cal, addWork(cal, s, Math.ceil(d / 2)) + 1); }
  else cut = nextWork(cal, dn);
  var created = null, ok = commit('Taglia la barra', function(p){ created = opSplit(p, u, fromDN(cut)); });
  if(!ok || !created) return;
  ui.sel = [created.uid]; ui.anchor = created.uid; ui.cell = { uid:created.uid, col:'name' };
  selectedHiddenFix(); render(); scrollToRow(created.uid);
}
function actNewIndication(){
  var ref = refUid(), rit = ref ? itemByUid(ref) : null, rg = rit ? isGroupAt(P, findIdx(P, ref)) : false, where = !ref ? 'end' : (rg && !rit.collapsed ? 'child' : 'below'), created = null;
  var ok = commit('Nuova indicazione', function(p){ created = opInsert(p, ref, where); setField(p, created.uid, 'type', 'indication'); });
  if(!ok || !created) return;
  ui.sel = [created.uid]; ui.anchor = created.uid; ui.cell = { uid:created.uid, col:'name' };
  selectedHiddenFix(); render(); scrollToRow(created.uid); tlSel();
  toast('Indicazione creata: trascina nella sua riga della timeline per disegnarla, oppure collegala alle attività che deve coprire. F2 per dare un nome.', 5200);
}
function actNewBar(){
  var ref = refUid(), created = null, ok = commit('Nuovo item da disegnare', function(p){ created = opInsert(p, ref, ref ? 'below' : 'end'); });
  if(!ok || !created) return;
  ui.sel = [created.uid]; ui.anchor = created.uid; ui.cell = { uid:created.uid, col:'name' };
  selectedHiddenFix(); render(); scrollToRow(created.uid); tlSel();
  toast('Trascina nella riga selezionata della timeline per disegnare la barra. F2 per dare un nome.', 4800);
}
function actDuplicate(){
  if(!ui.sel.length) return; var added = [];
  commit('Duplica', function(p){ added = opDuplicate(p, ui.sel.slice()); });
  if(added.length){ ui.sel = added.slice(); ui.anchor = added[0]; ui.cell = { uid:added[0], col:(ui.cell && ui.cell.col) || 'name' }; render(); scrollToRow(added[0]); }
}
