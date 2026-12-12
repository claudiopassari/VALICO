/* ===================== Pannello Dettagli ===================== */
var dRefs = null, dUid = null;
function detailField(label, col, opts){
  opts = opts || {};
  var inp = opts.area ? h('textarea',{ rows:'3', maxlength:'150' }) : h('input',{ type:'text', autocomplete:'off', spellcheck:'false' });
  inp.setAttribute('data-f', col);
  if(col === 'hours'){ inp._src = HOURS_Q; inp._lbl = HOURS_L; }
  if(col === 'assignee' || col === 'hours') sugAttach(inp, function(){ inp.dispatchEvent(new Event('change')); inp.blur(); });
  if(opts.max) inp.maxLength = opts.max;
  inp.addEventListener('keydown',function(ev){ ev.stopPropagation(); if((col === 'assignee' || col === 'hours') && sugKey(ev, inp)){ ev.preventDefault(); return; } if(ev.key === 'Enter' && !opts.area){ ev.preventDefault(); if(col === 'assignee' || col === 'hours') inp.dispatchEvent(new Event('change')); inp.blur(); } else if(ev.key === 'Escape'){ var it = itemByUid(dUid); if(it) inp.value = editText(P, it, col); inp.blur(); } });
  inp.addEventListener('change',function(){
    var u = dUid, it = itemByUid(u); if(!it) return;
    if(inp.value === editText(P, it, col)) return;
    ui.lastErr = false;
    var cd = colById(col), val = inp.value;
    commit('Modifica '+(cd ? cd.label.toLowerCase() : col), function(p){ return setField(p, u, col, val); });
    if(ui.lastErr){ var it2 = itemByUid(u); if(it2) inp.value = editText(P, it2, col); }
  });
  var lb = null, cb = null;
  if(opts.cal && !opts.lock){
    cb = h('button',{ class:'calb big', type:'button', 'aria-label':'Scegli la data dal calendario', 'data-tip':'Scegli la data dal calendario' }, icon('calendar'));
    cb.addEventListener('click',function(){ if(!cb.disabled) openDatePicker(cb, dUid, col); });
  }
  if(opts.lock){
    cb = h('button',{ class:'calb big', type:'button', 'aria-label':'Scegli la data dal calendario', 'data-tip':'Scegli la data dal calendario' }, icon('calendar'));
    cb.addEventListener('click',function(){ if(!cb.disabled) openDatePicker(cb, dUid, col); });
    lb = h('button',{ class:'lockb big', type:'button', 'data-lock':opts.lock, 'data-tip':'Blocca o sblocca la data' }, icon('lock'));
    lb.addEventListener('click',function(){ toggleLockOne(dUid, opts.lock); });
  }
  var wrap = h('label',{ class:'fld' }, h('span',{ text:label }), lb ? h('div',{ class:'frow' }, inp, cb, lb) : cb ? h('div',{ class:'frow' }, inp, cb) : inp);
  dRefs[col] = { inp:inp, lock:lb, cal:cb, wrap:wrap };
  return wrap;
}
function buildDetails(it){
  var b = $('#detailsBody'); b.textContent = ''; dRefs = {}; dUid = it.uid;
  b.appendChild(detailField('Nome', 'name', { max:200 }));
  b.appendChild(detailField('Etichetta della barra', 'label', { max:100 }));
  var tsel = h('select',{ class:'selbox', 'aria-label':'Tipo' }, h('option',{ value:'task', text:'Attività' }), h('option',{ value:'milestone', text:'Milestone' }), h('option',{ value:'wait', text:'Attesa' }), h('option',{ value:'indication', text:'Indicazione' }), h('option',{ value:'group', text:'Gruppo' }));
  tsel.addEventListener('change',function(){ var u = dUid, v = tsel.value; commit('Cambia tipo', function(p){ return setField(p, u, 'type', v); }); var x = itemByUid(u); if(x) tsel.value = x.type; });
  dRefs.type = { inp:tsel };
  b.appendChild(h('label',{ class:'fld' }, h('span',{ text:'Tipo' }), tsel));
  var cbox = h('div',{ class:'fld' });
  dRefs.color = { box:cbox };
  b.appendChild(cbox);
  var cvBox = h('div',{ class:'fld', style:'display:none' }), cvSel = h('select',{ class:'selbox', 'aria-label':'Aggiungi un\'attività coperta' });
  cvSel.addEventListener('change',function(){ var u = dUid, v = cvSel.value; if(!v) return; commit('Aggiungi attività coperta', function(p){ return opCover(p, u, v, true); }); cvSel.value = ''; });
  dRefs.covers = { box:cvBox, sel:cvSel };
  b.appendChild(cvBox);
  b.appendChild(detailField('Inizio', 'start', { lock:'lockStart' }));
  b.appendChild(detailField('Fine', 'end', { lock:'lockEnd' }));
  b.appendChild(detailField('Durata (giorni lavorativi)', 'dur'));
  b.appendChild(detailField('Avanzamento (%)', 'progress'));
  b.appendChild(detailField('Assegnatario', 'assignee', { max:80 }));
  b.appendChild(detailField('Scadenza (data limite)', 'deadline', { cal:true }));
  b.appendChild(detailField('Persone sull\'attività (maestranze)', 'crew'));
  b.appendChild(detailField('Ore lavorative per giorno', 'hours'));
  dRefs.manh = h('div',{ class:'note', 'data-tip':'Durata × ore al giorno × persone. Per un gruppo: somma delle attività contenute.' });
  b.appendChild(dRefs.manh);
  b.appendChild(detailField('Predecessori', 'preds', { max:120 }));
  b.appendChild(detailField('Note (fino a 150 caratteri)', 'notes', { area:true }));
  dRefs.info = h('div',{ class:'note' });
  b.appendChild(dRefs.info);
}
function updateDetails(it){
  var i = findIdx(P, it.uid), ae = document.activeElement;
  Object.keys(dRefs).forEach(function(col){
    var r = dRefs[col]; if(col === 'info' || col === 'manh') return;
    if(col === 'color'){
      var ec = itemColorCV(P, i), cf = colorCfgFor([it.uid]);
      r.box.textContent = ''; r.box.appendChild(h('span',{ text:'Colore: '+ec.c+(ec.dflt ? ' (predefinito)' : ec.own ? '' : ' (dal gruppo)') }));
      if(cf) r.box.appendChild(colorMask(Object.assign({}, cf, { small:true })));
      return;
    }
    if(col === 'type'){ r.inp.value = it.type; r.inp.disabled = it.type === 'group'; return; }
    if(col === 'covers'){
      var isI = it.type === 'indication'; r.box.style.display = isI ? '' : 'none'; if(!isI) return;
      r.box.textContent = ''; r.box.appendChild(h('span',{ text:'Attività coperte (le date dell\'indicazione ne derivano)' }));
      var chips = h('div',{ class:'chips' });
      (it.covers || []).forEach(function(cu){ var ci = itemByUid(cu); if(!ci) return; chips.appendChild(h('span',{ class:'chip' }, h('span',{ text:(findIdx(P, cu) + 1)+' · '+(ci.name || '(senza nome)') }), h('button',{ type:'button', 'aria-label':'Rimuovi dalla copertura', onclick:function(){ var u = it.uid; commit('Rimuovi attività coperta', function(p){ return opCover(p, u, cu, false); }); } }, '×'))); });
      if(!(it.covers || []).length) chips.appendChild(h('span',{ class:'note', text:'Nessuna attività coperta: le date sono manuali.' }));
      r.box.appendChild(chips);
      r.sel.textContent = ''; r.sel.appendChild(h('option',{ value:'', text:'Aggiungi un\'attività coperta…' }));
      P.items.forEach(function(x, xi){ if(x.type === 'indication' || (it.covers || []).indexOf(x.uid) >= 0) return; r.sel.appendChild(h('option',{ value:x.uid, text:(xi + 1)+' · '+(x.name || '(senza nome)') })); });
      r.box.appendChild(r.sel); return;
    }
    if(r.inp !== ae){ r.inp.value = editText(P, it, col); }
    r.inp.disabled = !canEdit(P, i, col);
    if(col === 'hours') r.inp.placeholder = 'Predefinito: '+(P.calendar.hoursPerDay || 8);
    if(col === 'crew') r.inp.placeholder = it.type === 'task' ? 'Predefinito: 1' : 'Solo per le attività';
    if(col === 'hours' && it.type !== 'task') r.inp.placeholder = 'Solo per le attività';
    if(r.cal){ r.cal.style.display = it.type === 'group' ? 'none' : ''; r.cal.disabled = !canEdit(P, i, col); }
    if(r.lock){
      var on = !!it[r.lock.getAttribute('data-lock')];
      r.lock.classList.toggle('on', on); r.lock.style.display = it.type === 'group' ? 'none' : '';
    }
  });
  var mh = manHoursOf(P, it);
  dRefs.manh.textContent = it.type === 'task' || it.type === 'group' ? 'Ore-uomo: ' + (mh === null ? '0' : fmtHours(mh)) + (it.type === 'group' ? ' (somma delle attività contenute)' : ' (durata × ore al giorno × persone)') : 'Ore-uomo: non applicabili a questo tipo di item.';
  dRefs.info.textContent = 'Riga '+(i+1)+'  ·  Livello '+it.level+'  ·  ID '+it.uid;
}
function renderDetails(){
  var b = $('#detailsBody');
  if(!ui.sel.length){ b.textContent = ''; dRefs = null; dUid = null; b.appendChild(h('div',{ class:'empty', text:'Nessun elemento selezionato.' })); return; }
  if(ui.sel.length > 1){ b.textContent = ''; dRefs = null; dUid = null; b.appendChild(h('div',{ class:'empty', text:ui.sel.length+' elementi selezionati. La modifica collettiva dei campi arriva con un modulo successivo; i comandi della barra e del menu agiscono sull\'intera selezione.' })); return; }
  var it = itemByUid(ui.sel[0]); if(!it) return;
  if(!dRefs || dUid !== it.uid) buildDetails(it);
  updateDetails(it);
}
