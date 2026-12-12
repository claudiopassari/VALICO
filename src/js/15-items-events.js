/* Menu contestuale e menu della riga */
function openMenuAt(x, y, entries){
  closePop();
  var m = h('div',{ class:'pop cmenu' });
  entries.forEach(function(e){
    if(e.sep){ m.appendChild(h('div',{ class:'msep' })); return; }
    if(e.el){ m.appendChild(h('div',{ class:'mcol' }, e.head ? h('div',{ class:'mhead', text:e.head }) : null, e.el)); return; }
    var it = h('div',{ class:'menuitem'+(e.disabled ? ' dis' : ''), role:'menuitem' }, h('span',{ text:e.label }), e.keys ? h('span',{ class:'k', text:e.keys }) : (e.note ? h('span',{ class:'k', text:e.note }) : null));
    if(!e.disabled) it.addEventListener('click',function(){ closePop(); e.fn(); });
    m.appendChild(it);
  });
  document.body.appendChild(m);
  m.style.left = Math.max(8, Math.min(x, window.innerWidth - m.offsetWidth - 8))+'px';
  m.style.top = Math.max(8, Math.min(y, window.innerHeight - m.offsetHeight - 8))+'px';
  popEl = m; popAnchor = null;
}
function rowMenuEntries(){
  var one = ui.sel.length === 1, it = one ? itemByUid(ui.sel[0]) : null, grp = it && it.type === 'group';
  var e = [], ccfg = colorCfgFor(ui.sel.slice());
  var tpk = ui.sel.length ? typeRow(ui.sel.slice(), null) : null;   /* tipo di item: stesso selettore del pannello Dettagli */
  if(tpk){ e.push({ el:tpk }); e.push({ sep:true }); }
  if(ccfg){ e.push({ head:'Colore'+(ui.sel.length > 1 ? ' ('+ui.sel.length+' item)' : ''), el:colorMask(Object.assign({}, ccfg, { small:true, after:closePop })) }); e.push({ sep:true }); }
  e = e.concat([
    { label:'Modifica dettagli', fn:function(){ setPanel('details', true, true); }, disabled:!one },
    { label:'Rinomina', keys:scKeys('edit'), fn:function(){ startEdit(ui.sel[ui.sel.length-1], 'name'); }, disabled:!ui.sel.length },
    { sep:true },
    { label:'Inserisci sopra', keys:scKeys('insAbove'), fn:function(){ actInsert('above'); } },
    { label:'Inserisci sotto', keys:scKeys('insBelow'), fn:function(){ actInsert('below'); } },
    { label:'Crea sottoattività', fn:function(){ actInsert('child'); }, disabled:!one },
    { label:'Nuova indicazione', fn:actNewIndication },
    { sep:true },
    { label:'Aumenta livello', keys:scKeys('indent'), fn:function(){ actLevel(1); } },
    { label:'Riduci livello', keys:scKeys('outdent'), fn:function(){ actLevel(-1); } },
    { label:'Sposta su', keys:scKeys('moveUp'), fn:function(){ actMove(-1); } },
    { label:'Sposta giù', keys:scKeys('moveDown'), fn:function(){ actMove(1); } },
    { sep:true }
  ]);
  if(grp) e.push({ label:it.collapsed ? 'Espandi il gruppo' : 'Comprimi il gruppo', fn:function(){ toggleCollapse(it.uid); } });
  var cutDN = ui.ctxDN, cit = one ? it : null, canCut = !!(cit && cit.type === 'task' && cit.start && cit.end && !grp);
  e.push({ label:cutDN != null && canCut ? 'Taglia la barra al '+fmtISO(fromDN(cutDN)) : 'Taglia la barra a metà', keys:scKeys('cut'), fn:function(){ actSplit(cutDN); }, disabled:!canCut });
  e.push({ label:'Nuova barra da disegnare', keys:scKeys('newBar'), fn:actNewBar });
  e.push({ label:ui.linkMode ? 'Esci dalla modalità collegamento' : 'Aggiungi collegamento', fn:function(){ setLinkMode(!ui.linkMode, false); } });
  if(!ui.linkMode) e.push({ label:'Aggiungi collegamento rigido', fn:function(){ setLinkMode(true, true); } });
  e.push({ label:'Blocca o sblocca le date', fn:actLock });
  e.push({ label:(one && it.hidden) ? 'Mostra la riga' : 'Nascondi la riga (solo vista)', fn:function(){ if(ui.sel.length) toggleHidden(ui.sel[ui.sel.length - 1]); }, disabled:!ui.sel.length });
  e.push({ label:'Duplica', keys:scKeys('dup'), fn:actDuplicate });
  e.push({ label:'Copia righe', keys:'Ctrl+C', fn:actCopyRows });
  e.push({ label:'Taglia righe', keys:'Ctrl+X', fn:actCutRows });
  e.push({ label:'Incolla righe', keys:'Ctrl+V', fn:actPasteRows, disabled:!ui.clip });
  e.push({ label:'Elimina', keys:scKeys('delRows'), fn:actDelete });
  e.push({ label:'Rimuovi i collegamenti' + (ui.sel.length > 1 ? ' degli item selezionati' : ''), fn:function(){ var n = 0; commit('Rimuovi collegamenti', function(p){ n = opUnlink(p, ui.sel.slice()); }); toast(n ? n + (n === 1 ? ' collegamento rimosso' : ' collegamenti rimossi') : 'Nessun collegamento da rimuovere.'); } });
  e.push({ sep:true });
  e.push({ label:'Unisci assegnatari…', fn:function(){ openMerge(document.querySelector('#itemCmds') || document.body); } });
  e.push({ label:'Report ore e maestranze…', fn:openHoursReport });
  e.push({ label:'Espandi tutti i gruppi', fn:function(){ setAllCollapsed(false); } });
  e.push({ label:'Comprimi tutti i gruppi', fn:function(){ setAllCollapsed(true); } });
  levelEntries().forEach(function(x){ e.push(x); });
  return e;
}
function openRowMenu(anchor){ var r = anchor.getBoundingClientRect(); openMenuAt(r.left, r.bottom + 4, rowMenuEntries()); }

/* Eventi dell'elenco (delegati) */
/* Copia e incolla di celle dell'elenco (Ctrl+C / Ctrl+V): il testo passa dagli appunti di sistema, quindi anche da e verso Excel */
function cellClipActive(){
  if(!ui.cell || ui.rowSel || ui.edit) return false;
  try{ if(String(window.getSelection()).length) return false; }catch(x){}
  var ae = document.activeElement, tg = ae && ae.tagName;
  if(tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (ae && ae.isContentEditable)) return false;
  if(document.querySelector('dialog[open]')) return false;
  return ui.sel.indexOf(ui.cell.uid) >= 0;
}
function cellClipCopy(e){
  if(!cellClipActive()) return;
  var col = ui.cell.col, vr = visRows().map(function(i){ return P.items[i].uid; }), lines = [];
  vr.forEach(function(u){ if(ui.sel.indexOf(u) >= 0){ var it = itemByUid(u); if(it) lines.push(String(editText(P, it, col) === '' && col === 'hours' ? cellText(P, it, col) : editText(P, it, col)).replace(/[\r\n\t]+/g, ' ')); } });
  if(!lines.length) return;
  var txt = lines.join('\n');
  try{ e.clipboardData.setData('text/plain', txt); e.preventDefault(); }catch(x){ return; }
  toast(lines.length === 1 ? 'Cella copiata.' : lines.length + ' celle copiate.', 1800);
}
function cellClipPaste(e){
  if(!cellClipActive()) return;
  var txt = ''; try{ txt = e.clipboardData.getData('text/plain'); }catch(x){ return; }
  e.preventDefault();
  if(ui.consult){ toast(CONSULT_MSG, 3600); return; }
  var lines = String(txt).replace(/\r/g, '').split('\n'); if(lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  if(!lines.length) return;
  var col = ui.cell.col, vr = visRows().map(function(i){ return P.items[i].uid; }), targets = vr.filter(function(u){ return ui.sel.indexOf(u) >= 0; }), vals;
  if(lines.length === 1) vals = targets.map(function(){ return lines[0]; });
  else if(targets.length === 1){ var k0 = vr.indexOf(targets[0]); targets = vr.slice(k0, k0 + lines.length); vals = lines.slice(0, targets.length); }
  else if(targets.length === lines.length) vals = lines;
  else { toast('Le righe copiate (' + lines.length + ') non corrispondono alle righe selezionate (' + targets.length + ').', 4200); return; }
  var done = 0, fail = 0, firstErr = '', cdef = colById(col);
  commit('Incolla in ' + (cdef ? cdef.label.toLowerCase() : 'cella'), function(p){
    targets.forEach(function(u, k){
      var i = findIdx(p, u); if(i < 0 || !canEdit(p, i, col)){ fail++; return; }
      try{ setField(p, u, col, vals[k]); done++; }catch(err){ fail++; if(!firstErr) firstErr = err.message; }
    });
    if(!done) throw new Error(firstErr || 'La cella selezionata non è modificabile.');
    return done + (done === 1 ? ' cella incollata' : ' celle incollate') + (fail ? '; ' + fail + ' non modificabili o non valide.' : '.');
  });
}
document.addEventListener('copy', cellClipCopy);
document.addEventListener('paste', cellClipPaste);
function initItemsEvents(){
  var body = $('#itemsBody');
  /* nome completo come suggerimento quando la cella è troncata (dopo il ritardo usuale dei suggerimenti) */
  body.addEventListener('mouseover',function(e){
    var c = e.target.closest ? e.target.closest('.row[data-uid] .c-name') : null; if(!c) return;
    var t = c.querySelector('.t'); if(!t) return;
    if(t.scrollWidth > t.clientWidth + 1 && !ui.edit) c.setAttribute('data-tip', t.textContent); else c.removeAttribute('data-tip');
  });
  /* selezione ad area sulle righe (Alt+trascina): verso il basso righe contenute, verso l'alto righe toccate; Maiusc all'inizio aggiunge */
  function startRowMarquee(e0){
    var by0 = body.getBoundingClientRect(), y0 = e0.clientY - by0.top, moved = false, base = (e0.shiftKey || e0.ctrlKey || e0.metaKey) ? ui.sel.slice() : [], box = h('div',{ class:'rmq' }), prev = ui.sel.slice(), prevCell = ui.cell, prevRs = ui.rowSel;
    body.appendChild(box);
    function apply(ev){
      var r0 = body.getBoundingClientRect(), y1 = ev.clientY - r0.top;
      if(!moved && Math.abs(y1 - y0) < 4) return;
      moved = true;
      var lo = Math.min(y0, y1), hi = Math.max(y0, y1), down = y1 >= y0, rows = body.querySelectorAll('.row[data-uid]'), out = base.slice(), k, rw, tp, bt, u, inb;
      for(k = 0; k < rows.length; k++){
        rw = rows[k]; tp = rw.offsetTop; bt = tp + rw.offsetHeight; u = rw.getAttribute('data-uid');
        inb = down ? (tp >= lo && bt <= hi) : (bt > lo && tp < hi);
        if(inb && out.indexOf(u) < 0) out.push(u);
      }
      box.style.top = lo + 'px'; box.style.height = (hi - lo) + 'px'; box.className = 'rmq ' + (down ? 'win' : 'cro'); box.style.display = 'block';
      ui.sel = out; ui.rowSel = true; refreshSel();
    }
    function mv(ev){ apply(ev); }
    function fin(ev, cancel){
      document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); document.removeEventListener('keydown', kd, true);
      if(box.parentNode) box.parentNode.removeChild(box);
      if(cancel || !moved){ ui.sel = prev; ui.cell = prevCell; ui.rowSel = prevRs; refreshSel(); return; }
      if(ui.sel.length){ ui.anchor = ui.sel[0]; ui.cell = { uid:ui.sel[0], col:(prevCell && prevCell.col) || 'name' }; ui.rowSel = true; }
      afterSelect();
    }
    function up(ev){ fin(ev, false); }
    function kd(ev){ if(ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); fin(ev, true); } }
    document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true); document.addEventListener('keydown', kd, true);
  }
  body.addEventListener('mousedown',function(e){
    if(e.altKey && e.button === 0 && !(ui.edit && e.target.closest('input'))){ e.preventDefault(); if(ui.edit) endEdit('stay', true); e.stopPropagation(); startRowMarquee(e); return; }
  }, true);
  body.addEventListener('mousedown',function(e){
    ui.slow = null;
    if(e.button !== 0 && e.button !== 2) return;
    var row = e.target.closest('.row'); if(!row || row.classList.contains('add')) return;
    var u = row.getAttribute('data-uid');
    if(e.target.closest('.chev') || e.target.closest('.lockb') || e.target.closest('.dots') || e.target.closest('.calb') || e.target.closest('.ddb') || e.target.closest('.eyb')) return;
    if(ui.edit && e.target.closest('input')) return;
    if(ui.edit) endEdit('stay', true);
    if(!itemByUid(u)) return;
    var cell = e.target.closest('.c'), col = cell && cell.getAttribute('data-col');
    var grip = e.target.closest('.g');
    var nowT = Date.now();
    ui.slow = (e.button === 0 && !grip && !e.shiftKey && !e.ctrlKey && !e.metaKey && col && ui.cell && ui.cell.uid === u && ui.cell.col === col && ui.sel.length === 1 && ui.sel[0] === u && nowT - (ui.lastDown || 0) > 450) ? { uid:u, col:col } : null;
    ui.lastDown = nowT;
    if(e.button === 2 && ui.sel.indexOf(u) >= 0){ ui.cell = { uid:u, col:col || (ui.cell && ui.cell.col) || 'name' }; refreshSel(); return; }
    var mode = (e.shiftKey && !grip) ? 'range' : (e.ctrlKey || e.metaKey) && !grip ? 'toggle' : 'single';
    if(grip && ui.sel.indexOf(u) >= 0) { /* mantiene la selezione per trascinare più righe */ ui.cell = { uid:u, col:(ui.cell && ui.cell.col) || 'name' }; refreshSel(); }
    else setActive(u, col, mode, e);
    if(e.target.closest('.c-id') && !(e.button === 2 && false)){ ui.rowSel = true; refreshSel(); }
    if(grip && e.button === 0){ e.preventDefault(); startRowDrag(e, u); }
  });
  var wrapEl = $('#itemsWrap');
  wrapEl.addEventListener('mousedown',function(e){
    if(e.button !== 0 || (e.target !== wrapEl && e.target !== body)) return;
    var r = wrapEl.getBoundingClientRect();
    if(e.clientX > r.left + wrapEl.clientWidth || e.clientY > r.top + wrapEl.clientHeight) return;
    deselectAll();
  });
  body.addEventListener('dblclick',function(e){
    var row = e.target.closest('.row'); if(!row || row.classList.contains('add')) return;
    if(e.target.closest('.chev') || e.target.closest('.lockb') || e.target.closest('.dots') || e.target.closest('.calb') || e.target.closest('.ddb') || e.target.closest('.g')) return;
    var cell = e.target.closest('.c'), col = cell && cell.getAttribute('data-col');
    if(col) startEdit(row.getAttribute('data-uid'), col);
  });
  body.addEventListener('click',function(e){
    var row = e.target.closest('.row'); if(!row) return;
    if(row.classList.contains('add')){ actInsert('end'); return; }
    var u = row.getAttribute('data-uid'), b;
    if(e.target.closest('.eyb')){ toggleHidden(u); return; }
    if((b = e.target.closest('.chev'))){ toggleCollapse(u); return; }
    if((b = e.target.closest('.ck'))){ ui.slow = null; pickColorFor(b, ui.sel.indexOf(u) >= 0 ? ui.sel.slice() : [u]); return; }
    if((b = e.target.closest('.lockb'))){ toggleLockOne(u, b.getAttribute('data-lock')); return; }
    if((b = e.target.closest('.calb'))){ openDatePicker(b, u, b.getAttribute('data-cal')); return; }
    if((b = e.target.closest('.ddb'))){ openProgressMenu(b, u); return; }
    var sl = ui.slow; ui.slow = null;
    if(sl && sl.uid === u){ var si = findIdx(P, u); if(si >= 0 && canEdit(P, si, sl.col)) startEdit(u, sl.col); }
    if((b = e.target.closest('.dots'))){ if(ui.sel.indexOf(u) < 0) setActive(u, 'name', 'single'); openRowMenu(b); return; }
  });
  body.addEventListener('contextmenu',function(e){
    var row = e.target.closest('.row'); if(!row || row.classList.contains('add')) return;
    e.preventDefault();
    var u = row.getAttribute('data-uid');
    if(ui.sel.indexOf(u) < 0) setActive(u, 'name', 'single');
    var cc = e.target.closest('.c'), ck = cc && cc.getAttribute('data-col'), ents = rowMenuEntries(), qv = [];
    /* valori rapidi per il carico di lavoro: ore al giorno e persone sulle righe selezionate */
    if(ck === 'hours' || ck === 'crew'){
      (ck === 'hours' ? ['8','6','4','0'] : ['1','2','3','4','5']).forEach(function(v){
        qv.push({ label:(ck === 'hours' ? 'Ore al giorno: ' : 'Persone: ')+v, fn:function(){
          var us = ui.sel.slice();
          commit(ck === 'hours' ? 'Ore al giorno' : 'Persone', function(pp){ us.forEach(function(uu){ var it = pp.items[findIdx(pp, uu)]; if(it && it.type === 'task') setField(pp, uu, ck, v); }); });
          renderItems(); renderTimeline();
        } });
      });
      qv.push({ sep:true }); ents = qv.concat(ents);
    }
    openMenuAt(e.clientX, e.clientY, ents);
  });
}

/* Trascinamento della riga: verticale = ordine, orizzontale = livello */
function startRowDrag(e0, u0){
  var body = $('#itemsBody'), wrap = $('#itemsWrap');
  var uids = ui.sel.indexOf(u0) >= 0 ? ui.sel.slice() : [u0];
  var st = { active:false, sx:e0.clientX, sy:e0.clientY, line:null, lab:null, res:null };
  function geom(ev){
    var vr = visRows(), r0 = body.getBoundingClientRect(), rh = body.querySelector('.row').offsetHeight || 32;
    var k = Math.round((ev.clientY - r0.top) / rh); k = Math.max(0, Math.min(vr.length, k));
    var insertAt = k < vr.length ? vr[k] : P.items.length;
    var tops = topsOf(P, uids), range = dropRange(P, tops, insertAt);
    var ind = 22 * Math.max(.85, Math.min(1.7, (prefs.fsize || 115) / 100));
    var delta = 0;
    if(range){ delta = Math.round((ev.clientX - st.sx) / ind); delta = Math.max(range.min, Math.min(range.max, delta)); }
    var par = -1;
    if(range){
      var lv = range.firstLevel + delta, moved = {}, j;
      tops.forEach(function(t){ var e = blockEnd(P, t), q; for(q = t; q < e; q++) moved[q] = true; });
      if(lv > 1) for(j = insertAt - 1; j >= 0; j--){ if(moved[j]) continue; if(P.items[j].level < lv){ par = j; break; } }
    }
    return { k:k, y:k * rh, insertAt:insertAt, range:range, delta:delta, rh:rh, ind:ind, mx:ev.clientX - r0.left, par:par };
  }
  function show(gm){
    if(!st.line){ st.line = h('div',{ class:'dropline' }); st.lab = h('div',{ class:'droplab' }); body.appendChild(st.line); body.appendChild(st.lab); body.classList.add('dragging'); }
    st.line.classList.toggle('bad', !gm.range);
    var lvl = gm.range ? gm.range.firstLevel + gm.delta : null;
    var left = idW() + (lvl ? (lvl - 1) * gm.ind : 0);
    st.line.style.top = (gm.y - 1)+'px'; st.line.style.left = left+'px';
    var pn = gm.par >= 0 ? P.items[gm.par].name || '(senza nome)' : '';
    if(pn.length > 26) pn = pn.slice(0, 25)+'…';
    st.lab.textContent = gm.range ? 'Livello '+lvl+(gm.par >= 0 ? ' · dentro «'+pn+'»' : ' · principale') : 'Posizione non valida';
    st.lab.style.top = (gm.y + 6)+'px'; st.lab.style.left = Math.max(idW(), Math.min(gm.mx + 16, wrap.scrollLeft + wrap.clientWidth - st.lab.offsetWidth - 8))+'px';
    if(st.hl){ st.hl.classList.remove('dtarget'); st.hl = null; }
    if(gm.par >= 0){ var hr = body.querySelector('.row[data-uid="'+P.items[gm.par].uid+'"]'); if(hr){ hr.classList.add('dtarget'); st.hl = hr; } }
    st.lab.classList.toggle('bad', !gm.range);
  }
  function onMove(ev){
    if(!st.active){ if(Math.abs(ev.clientX - st.sx) < 5 && Math.abs(ev.clientY - st.sy) < 5) return; st.active = true; }
    var wr = wrap.getBoundingClientRect();
    if(ev.clientY < wr.top + 60) wrap.scrollTop -= 14; else if(ev.clientY > wr.bottom - 24) wrap.scrollTop += 14;
    st.res = geom(ev); show(st.res);
  }
  function cleanup(){
    document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); document.removeEventListener('keydown', onKey, true);
    if(st.line){ st.line.remove(); st.lab.remove(); } if(st.hl) st.hl.classList.remove('dtarget'); body.classList.remove('dragging');
  }
  function onUp(ev){
    var res = st.res; cleanup();
    if(!st.active || !res || !res.range) return;
    commit('Sposta item', function(p){ opDrop(p, uids, res.insertAt, res.delta); });
    selectedHiddenFix(); afterSelect();
  }
  function onKey(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); st.active = false; cleanup(); } }
  document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp); document.addEventListener('keydown', onKey, true);
}

/* Larghezza del pannello Item */
function initNameResizer(){
  var cols = $('#itemsCols');
  cols.addEventListener('dblclick',function(e){ if(!e.target.closest('.nres')) return; e.preventDefault(); if(P.view.nameW){ delete P.view.nameW; ui.dirty = true; applyItemsWidth(); renderItems(); } });
  cols.addEventListener('click',function(e){ if(e.target.closest('.eyh')){ e.preventDefault(); setShowHidden(!ui.showHid); } });
  cols.addEventListener('mousedown',function(e){
    var hd = e.target.closest('.nres'); if(!hd || e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    var zk = Math.min(140, Math.max(80, +prefs.itemScale || 100)) / 100, g0 = gridInfo(), cur = (P.view.nameW > 0 ? +P.view.nameW : Math.max(NAME_MIN, Math.round($('#itemsCols .c-name').getBoundingClientRect().width / zk))), sx = e.clientX, wrap = $('#itemsWrap'), moved = false;
    if(!prefs.itemsW){ prefs.itemsW = $('#pItems').offsetWidth; savePrefs(); }   /* il pannello non cambia larghezza: cambia solo la colonna */
    function mv(ev){ moved = true; P.view.nameW = Math.round(Math.max(120, Math.min(900, cur + (ev.clientX - sx) / zk))); var g = gridInfo(); wrap.style.setProperty('--gcols', g.tpl); wrap.style.setProperty('--gmin', g.min+'px'); }
    function up(){ document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); if(moved){ ui.dirty = true; renderItems(); } }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  });
}
function initItemsResizer(){
  var rz = $('#itemsResizer');
  rz.addEventListener('mousedown',function(e){
    e.preventDefault();
    var pn = $('#panels'), start = $('#pItems').offsetWidth, sx = e.clientX;
    pn.classList.add('resizing');
    function mv(ev){ prefs.itemsW = Math.round(start + ev.clientX - sx); applyItemsWidth(); }
    function up(){ document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); pn.classList.remove('resizing'); savePrefs(); }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  });
  rz.addEventListener('dblclick',function(){ prefs.itemsW = null; savePrefs(); applyItemsWidth(); });
  window.addEventListener('resize', applyItemsWidth);
  window.addEventListener('resize', layoutVT);
}

/* Colonne visibili */
var COLS_ESSENTIAL = ['progress','assignee','notes','label','preds'];
function openColumns(anchor){
  var c = h('div',null, h('h3',{ text:'Colonne dell\'elenco' }));
  function mk(col){
    var sw = h('button',{ class:'switch', role:'switch', type:'button', 'aria-checked':String(!colHidden(col.id)), 'aria-label':col.label });
    sw.addEventListener('click',function(){
      var hc = col.opt ? (P.view.shownColumns = P.view.shownColumns || []) : P.view.hiddenColumns, at = hc.indexOf(col.id);
      if(at >= 0) hc.splice(at,1); else hc.push(col.id);
      sw.setAttribute('aria-checked', String(col.opt ? at < 0 : at >= 0)); ui.dirty = true;
      applyItemsWidth(); renderItems(); renderHeader(); renderStatus(); if(advTg) advLabel();
    });
    return h('div',{ class:'swrow', 'data-col':col.id }, h('span',{ class:'cgrip', tabindex:'0', role:'button', 'aria-label':'Trascina per cambiare l\'ordine della colonna ' + col.label + ' (Alt+↑ o Alt+↓)', 'data-tip':'Trascina per cambiare l\'ordine (Alt+↑/↓)' }, icon('grip')), h('span',{ text:col.tip.replace(/,.*$/,'') }), sw);
  }
  var byId = {}; COLS.forEach(function(x){ byId[x.id] = x; });
  var ordC = colOrderIds().map(function(id){ return byId[id]; }), main = ordC.filter(function(x){ return !x.adv; }), adv = ordC.filter(function(x){ return x.adv; });
  /* riordino: si trascina la maniglia (o Alt+↑/↓ con la maniglia a fuoco); le colonne dell'altro gruppo restano al loro posto */
  function commitOrder(cont){
    var ids = Array.prototype.map.call(cont.querySelectorAll(':scope > .swrow'), function(x){ return x.getAttribute('data-col'); }), full = colOrderIds(), pos = [];
    full.forEach(function(id, i){ if(ids.indexOf(id) >= 0) pos.push(i); });
    pos.forEach(function(q, k){ full[q] = ids[k]; });
    P.view.colOrder = full; ui.dirty = true; applyItemsWidth(); renderItems(); renderHeader(); renderStatus();
  }
  function reorderIn(cont){
    cont.addEventListener('mousedown',function(e){
      var g = e.target.closest('.cgrip'); if(!g || e.button !== 0) return;
      e.preventDefault();
      var row = g.closest('.swrow'); row.classList.add('dragging');
      function mv(ev){
        var rows = Array.prototype.filter.call(cont.children, function(x){ return x.classList.contains('swrow') && x !== row; }), tgt = null, k, r;
        for(k = 0; k < rows.length; k++){ r = rows[k].getBoundingClientRect(); if(ev.clientY < r.top + r.height / 2){ tgt = rows[k]; break; } }
        cont.insertBefore(row, tgt);
      }
      function up(){ document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); row.classList.remove('dragging'); commitOrder(cont); }
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
    });
    cont.addEventListener('keydown',function(e){
      var g = e.target.closest ? e.target.closest('.cgrip') : null; if(!g || !e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault(); e.stopPropagation();
      var row = g.closest('.swrow'), sib = e.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling;
      if(!sib || !sib.classList.contains('swrow')) return;
      if(e.key === 'ArrowUp') cont.insertBefore(row, sib); else cont.insertBefore(sib, row);
      commitOrder(cont); g.focus();
    });
  }
  c.appendChild(h('h3',{ class:'sub', text:'Principali' }));
  var mainBox = h('div',{ class:'cbox' });
  main.forEach(function(col){ mainBox.appendChild(mk(col)); });
  c.appendChild(mainBox); reorderIn(mainBox);
  var box = h('div',{ class:'advbox' }), advTg = null;
  var advRows = h('div',{ class:'cbox' });
  adv.forEach(function(col){ advRows.appendChild(mk(col)); });
  box.appendChild(advRows); reorderIn(advRows);
  var open = adv.some(function(x){ return !colHidden(x.id); });
  function advLabel(){
    var n = adv.filter(function(x){ return !colHidden(x.id); }).length;
    advTg.textContent = (open ? '▾ ' : '▸ ') + 'Avanzate' + (n ? ' (' + n + ' attive)' : '');
    advTg.setAttribute('aria-expanded', String(open)); box.hidden = !open;
  }
  advTg = h('button',{ class:'advtg', type:'button', 'data-act':'advcols' });
  advTg.addEventListener('click',function(){ open = !open; advLabel(); if(popEl){ var t0 = parseFloat(popEl.style.top) || 8; popEl.style.top = Math.max(8, Math.min(t0, window.innerHeight - popEl.offsetHeight - 8)) + 'px'; } });
  c.appendChild(advTg); c.appendChild(box); advLabel();
  c.appendChild(h('div',{ class:'note', text:'Le colonne Δ confrontano il piano corrente con la baseline attiva: positivo = ritardo (rosso), negativo = anticipo (verde). Senza baseline attiva restano vuote.' }));
  c.appendChild(h('div',{ class:'note', text:'La scelta riguarda solo la vista: non filtra gli item e non cancella valori. Si salva nel file di progetto.' }));
  c.appendChild(h('button',{ class:'btn sm', type:'button', 'data-act':'loadCols', style:'margin-top:8px;margin-right:6px', 'data-tip':'Mostra insieme Durata, Ore al giorno, Persone e Ore-uomo', text:'Carico di lavoro', onclick:function(){
    P.view.shownColumns = P.view.shownColumns || [];
    ['dur','hours','crew','manh'].forEach(function(id){ var cd = byId[id], hc, at; if(!cd) return; if(cd.opt){ if(P.view.shownColumns.indexOf(id) < 0) P.view.shownColumns.push(id); } else { at = P.view.hiddenColumns.indexOf(id); if(at >= 0) P.view.hiddenColumns.splice(at, 1); } });
    ui.dirty = true; applyItemsWidth(); renderItems(); renderHeader(); renderStatus(); closePop();
  } }));
  c.appendChild(h('button',{ class:'btn sm', type:'button', 'data-act':'resetOrd', style:'margin-top:8px;margin-right:6px', text:'Ordine predefinito', onclick:function(){ delete P.view.colOrder; ui.dirty = true; applyItemsWidth(); renderItems(); renderHeader(); renderStatus(); closePop(); } }));
  c.appendChild(h('button',{ class:'btn sm', type:'button', 'data-act':'essCols', style:'margin-top:8px', text:'Solo colonne essenziali', onclick:function(){
    P.view.hiddenColumns = COLS_ESSENTIAL.slice(); P.view.shownColumns = []; ui.dirty = true;
    applyItemsWidth(); renderItems(); renderHeader(); renderStatus(); closePop();
  } }));
  openPopover(anchor, c);
}
