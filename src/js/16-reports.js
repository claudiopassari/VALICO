/* Report degli assegnatari: giorni e ore lavorative per baseline, piano corrente ed eseguite (previste per avanzamento) */
function assigneeReport(p){
  var bl = null, cal = p.calendar, rows = {}, order = [], hpd = cal.hoursPerDay || 8;
  if(p.activeBaseline) (p.baselines || []).forEach(function(b){ if(b.uid === p.activeBaseline) bl = b; });
  function row(name){ if(!rows[name]){ rows[name] = { name:name, n:0, bd:0, cd:0, ed:0, bh:0, ch:0, eh:0 }; order.push(name); } return rows[name]; }
  (p.assignees || []).forEach(row);
  p.items.forEach(function(it, i){
    if(isGroupAt(p, i) || it.type === 'indication' || it.type === 'milestone' || it.type === 'wait') return;
    var r = row(it.assignee ? it.assignee : '(senza assegnatario)'), h0 = (it.hoursPerDay != null ? it.hoursPerDay : hpd) * (it.crew || 1), d = it.duration || 0, b = bl && bl.d[it.uid] ? (bl.d[it.uid].du || 0) : 0;
    r.n++; r.cd += d; r.ch += d * h0; r.ed += d * (it.progress || 0) / 100; r.eh += d * h0 * (it.progress || 0) / 100; r.bd += b; r.bh += b * h0;
  });
  return { bl:bl, rows:order.filter(function(k){ return rows[k].n > 0; }).map(function(k){ return rows[k]; }) };
}
function fmtN(n){ return (Math.round(n * 10) / 10).toString().replace('.', ','); }
function openAssigneeReport(anchor){
  var rp = assigneeReport(P), c = h('div',{ class:'mkset', 'data-wide':'1' }, h('h3',{ text:'Report degli assegnatari' }));
  var tbl = h('table',{ class:'rtab' }), th = h('thead'), tb = h('tbody'), txt = [];
  th.appendChild(h('tr',null, h('th',{ rowspan:'2', text:'Assegnatario' }), h('th',{ rowspan:'2', class:'num', text:'Attività' }), h('th',{ colspan:'3', class:'num', text:'Giorni lavorativi' }), h('th',{ colspan:'3', class:'num', text:'Ore lavorative' })));
  th.appendChild(h('tr',null, ['Baseline','Piano','Eseguiti','Baseline','Piano','Eseguite'].map(function(t){ return h('th',{ class:'num', text:t }); })));
  txt.push(['Assegnatario','Attività','Giorni baseline','Giorni piano','Giorni eseguiti','Ore baseline','Ore piano','Ore eseguite'].join('\t'));
  var tot = { n:0, bd:0, cd:0, ed:0, bh:0, ch:0, eh:0 };
  rp.rows.forEach(function(r){
    var bd = rp.bl ? fmtN(r.bd) : '—', bh = rp.bl ? fmtN(r.bh) : '—';
    tb.appendChild(h('tr',null, h('td',{ text:r.name }), h('td',{ class:'num', text:String(r.n) }), h('td',{ class:'num', text:bd }), h('td',{ class:'num', text:fmtN(r.cd) }), h('td',{ class:'num', text:fmtN(r.ed) }), h('td',{ class:'num', text:bh }), h('td',{ class:'num', text:fmtN(r.ch) }), h('td',{ class:'num', text:fmtN(r.eh) })));
    txt.push([r.name, r.n, bd, fmtN(r.cd), fmtN(r.ed), bh, fmtN(r.ch), fmtN(r.eh)].join('\t'));
    Object.keys(tot).forEach(function(k){ tot[k] += r[k]; });
  });
  tb.appendChild(h('tr',{ class:'tot' }, h('td',{ text:'Totale' }), h('td',{ class:'num', text:String(tot.n) }), h('td',{ class:'num', text:rp.bl ? fmtN(tot.bd) : '—' }), h('td',{ class:'num', text:fmtN(tot.cd) }), h('td',{ class:'num', text:fmtN(tot.ed) }), h('td',{ class:'num', text:rp.bl ? fmtN(tot.bh) : '—' }), h('td',{ class:'num', text:fmtN(tot.ch) }), h('td',{ class:'num', text:fmtN(tot.eh) })));
  txt.push(['Totale', tot.n, rp.bl ? fmtN(tot.bd) : '—', fmtN(tot.cd), fmtN(tot.ed), rp.bl ? fmtN(tot.bh) : '—', fmtN(tot.ch), fmtN(tot.eh)].join('\t'));
  tbl.appendChild(th); tbl.appendChild(tb); c.appendChild(tbl);
  if(!rp.rows.length) c.appendChild(h('div',{ class:'note', text:'Nessuna attività con assegnatario o durata.' }));
  c.appendChild(h('div',{ class:'note', text:'Le ore sono ore per giorno dell\'attività (o, se assenti, del progetto: '+(P.calendar.hoursPerDay || 8)+') × componenti; le attese non contano. «Eseguiti» è la quota prevista in base alla percentuale di avanzamento. '+(rp.bl ? 'Baseline: «'+rp.bl.name+'»; sono contate solo le attività ancora presenti nel piano.' : 'Nessuna baseline attiva: la colonna Baseline non è disponibile.') }));
  c.appendChild(h('div',{ class:'mkb' }, h('button',{ class:'btn', type:'button', text:'Copia la tabella come testo', onclick:function(){ copyText(txt.join('\n')); } })));
  openPopover(anchor, c);
}
/* ===================== 0.7.0 · Report ore e maestranze =====================
   Ore lavorative per assegnatario: riepilogo (baseline, piano, eseguite) e distribuzione per settimana o per mese.
   Le ore di un task sono distribuite sui suoi giorni lavorativi (calendario del progetto) × ore per giorno del task o del progetto.
   «Maestranze» = numero di assegnatari distinti che lavorano nello stesso giorno; si riporta il valore massimo nel periodo. */
function hoursByPeriod(p, unit){
  var cal = p.calendar, hpd = cal.hoursPerDay || 8, virt = virtOn(p), buckets = {}, keys = [], rows = {}, order = [], days = {};
  function key(dn){ return unit === 'month' && !virt ? fromDN(dn).slice(0, 7) : String(mondayOf(dn)); }
  function ensure(k, dn){ if(!buckets[k]){ buckets[k] = { k:k, dn:dn, peak:0, hours:0 }; keys.push(k); } return buckets[k]; }
  p.items.forEach(function(it, i){
    if(isGroupAt(p, i) || it.type === 'indication' || it.type === 'milestone' || it.type === 'wait') return;
    var s = toDN(it.start), e = toDN(it.end || it.start), nm = it.assignee ? it.assignee : '(senza assegnatario)', h0 = (it.hoursPerDay != null ? it.hoursPerDay : hpd) * (it.crew || 1), cw = it.crew || 1, dn, k, r;
    if(isNaN(s) || isNaN(e)) return;
    r = rows[nm] || (rows[nm] = { name:nm, tot:0, n:0, h:{} }); if(!rows[nm].c){ rows[nm].c = true; order.push(nm); } r.n++;
    for(dn = s; dn <= e; dn++){
      if(!isWork(cal, dn)) continue;
      k = key(dn); ensure(k, dn);
      r.h[k] = (r.h[k] || 0) + h0; r.tot += h0; buckets[k].hours += h0;
      if(it.assignee){ days[dn] = days[dn] || {}; days[dn][nm] = Math.max(days[dn][nm] || 0, cw); }
    }
  });
  Object.keys(days).forEach(function(d){ var k = key(+d), n = Object.keys(days[d]).reduce(function(a, q){ return a + days[d][q]; }, 0); if(buckets[k] && n > buckets[k].peak) buckets[k].peak = n; });
  keys.sort(function(a, b){ return buckets[a].dn - buckets[b].dn; });
  var peak = 0; keys.forEach(function(k){ if(buckets[k].peak > peak) peak = buckets[k].peak; });
  order.sort(function(a, b){ return a === '(senza assegnatario)' ? 1 : b === '(senza assegnatario)' ? -1 : a.localeCompare(b); });
  return { unit:unit, keys:keys, buckets:buckets, rows:order.map(function(k){ return rows[k]; }), peak:peak, virt:virt };
}
function periodLabel(hp, k){
  var b = hp.buckets[k];
  if(hp.unit === 'month' && !hp.virt){ var y = k.slice(0, 4), m = +k.slice(5, 7); return [MESI[m - 1], y.slice(2)]; }
  if(hp.virt) return ['S' + (Math.round((b.dn - VBASE) / 7) + 1), ''];
  var iso = fromDN(b.dn); return ['W' + isoWeek(b.dn), iso.slice(8, 10) + '/' + iso.slice(5, 7)];
}
function openHoursReport(){
  var d = $('#dlgRep'), body = $('#repBody'), foot = $('#repFoot'); if(!d || !body) return;
  var view = 'sum', txt = '', csv = '';
  var tabs = h('div',{ class:'xseg', role:'tablist' }), wrap = h('div',{ class:'repwrap' }), note = h('div',{ class:'xinfo' });
  function csvEsc(v){ v = String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function build(){
    wrap.textContent = ''; var tbl = h('table',{ class:'rtab' }), th = h('thead'), tb = h('tbody'), L = [];
    if(view === 'sum'){
      var rp = assigneeReport(P), tot = { n:0, bd:0, cd:0, ed:0, bh:0, ch:0, eh:0 };
      th.appendChild(h('tr',null, h('th',{ rowspan:'2', text:'Assegnatario' }), h('th',{ rowspan:'2', class:'num', text:'Attività' }), h('th',{ colspan:'3', class:'num', text:'Giorni lavorativi' }), h('th',{ colspan:'3', class:'num', text:'Ore lavorative' })));
      th.appendChild(h('tr',null, ['Baseline','Piano','Eseguiti','Baseline','Piano','Eseguite'].map(function(t){ return h('th',{ class:'num', text:t }); })));
      L.push(['Assegnatario','Attività','Giorni baseline','Giorni piano','Giorni eseguiti','Ore baseline','Ore piano','Ore eseguite']);
      rp.rows.forEach(function(r){
        var bd = rp.bl ? fmtN(r.bd) : '—', bh = rp.bl ? fmtN(r.bh) : '—', v = [r.name, r.n, bd, fmtN(r.cd), fmtN(r.ed), bh, fmtN(r.ch), fmtN(r.eh)];
        tb.appendChild(h('tr',null, v.map(function(x, i){ return h('td',{ class:i ? 'num' : '', text:String(x) }); })));
        L.push(v); Object.keys(tot).forEach(function(k){ tot[k] += r[k]; });
      });
      var tv = ['Totale', tot.n, rp.bl ? fmtN(tot.bd) : '—', fmtN(tot.cd), fmtN(tot.ed), rp.bl ? fmtN(tot.bh) : '—', fmtN(tot.ch), fmtN(tot.eh)];
      tb.appendChild(h('tr',{ class:'tot' }, tv.map(function(x, i){ return h('td',{ class:i ? 'num' : '', text:String(x) }); }))); L.push(tv);
      note.textContent = 'Le ore sono ore per giorno dell\'attività (o, se assenti, del progetto: ' + (P.calendar.hoursPerDay || 8) + ') × componenti; le attese non contano. «Eseguiti» è la quota prevista in base alla percentuale di avanzamento.' + (rp.bl ? ' Baseline: «' + rp.bl.name + '».' : ' Senza baseline attiva le colonne «Baseline» restano vuote.');
      if(!rp.rows.length) note.textContent = 'Nessuna attività con assegnatario o durata.';
    }else{
      var hp = hoursByPeriod(P, view === 'month' ? 'month' : 'week'), hd = ['Assegnatario', 'Attività', 'Ore totali'], hd2 = ['', '', ''], mx = 0;
      hp.rows.forEach(function(r){ hp.keys.forEach(function(k){ if((r.h[k] || 0) > mx) mx = r.h[k]; }); });
      var tr1 = h('tr',null, h('th',{ text:'Assegnatario' }), h('th',{ class:'num', text:'Attività' }), h('th',{ class:'num', text:'Ore totali' }));
      hp.keys.forEach(function(k){ var lb = periodLabel(hp, k); hd.push(lb[0] + (lb[1] ? ' ' + lb[1] : '')); tr1.appendChild(h('th',{ class:'num pcol', title:lb[1] }, lb[0], lb[1] ? h('small',{ text:lb[1] }) : null)); });
      th.appendChild(tr1); L.push(hd);
      hp.rows.forEach(function(r){
        var tr = h('tr',null, h('td',{ text:r.name }), h('td',{ class:'num', text:String(r.n) }), h('td',{ class:'num', text:fmtN(r.tot) })), v = [r.name, r.n, fmtN(r.tot)];
        hp.keys.forEach(function(k){
          var x = r.h[k] || 0, td = h('td',{ class:'num hz', text:x ? fmtN(x) : '' });
          if(x) td.style.background = 'rgba(10,108,240,' + (0.08 + 0.32 * x / (mx || 1)).toFixed(2) + ')';
          tr.appendChild(td); v.push(x ? fmtN(x) : '');
        });
        tb.appendChild(tr); L.push(v);
      });
      var gt = 0; hp.rows.forEach(function(r){ gt += r.tot; });
      var trt = h('tr',{ class:'tot' }, h('td',{ text:'Totale ore' }), h('td'), h('td',{ class:'num', text:fmtN(gt) })), vt = ['Totale ore', '', fmtN(gt)];
      var trp = h('tr',{ class:'tot' }, h('td',{ text:'Maestranze (max contemporanee)' }), h('td'), h('td',{ class:'num', text:String(hp.peak) })), vp = ['Maestranze (max contemporanee)', '', hp.peak];
      hp.keys.forEach(function(k){ var b = hp.buckets[k]; trt.appendChild(h('td',{ class:'num', text:fmtN(b.hours) })); vt.push(fmtN(b.hours)); trp.appendChild(h('td',{ class:'num', text:String(b.peak) })); vp.push(b.peak); });
      tb.appendChild(trt); tb.appendChild(trp); L.push(vt); L.push(vp);
      note.textContent = 'Le ore di ogni attività sono distribuite sui suoi giorni lavorativi (calendario del progetto) per le ore per giorno dell\'attività o del progetto (' + (P.calendar.hoursPerDay || 8) + '). «Maestranze» = numero massimo di assegnatari distinti che lavorano nello stesso giorno del periodo; le attività senza assegnatario non sono contate come persone.';
      if(!hp.rows.length) note.textContent = 'Nessuna attività con date e durata.';
    }
    tbl.appendChild(th); tbl.appendChild(tb); wrap.appendChild(tbl);
    txt = L.map(function(r){ return r.join('\t'); }).join('\n'); csv = '﻿' + L.map(function(r){ return r.map(csvEsc).join(';'); }).join('\r\n');
  }
  [['sum', 'Riepilogo'], ['week', 'Ore per settimana']].concat(virtOn() ? [] : [['month', 'Ore per mese']]).forEach(function(t){
    tabs.appendChild(h('button',{ type:'button', class:'xsegb' + (t[0] === view ? ' on' : ''), 'data-v':t[0], text:t[1], onclick:function(){ view = t[0]; tabs.querySelectorAll('.xsegb').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-v') === view); }); build(); } }));
  });
  body.textContent = ''; body.appendChild(tabs); body.appendChild(wrap); body.appendChild(note);
  foot.textContent = '';
  foot.appendChild(h('button',{ type:'button', class:'btn', id:'repCopy', text:'Copia come testo', onclick:function(){ copyText(txt); } }));
  foot.appendChild(h('button',{ type:'button', class:'btn', id:'repCsv', text:'Scarica CSV (Excel)', onclick:function(){ downloadBlob(new Blob([csv], { type:'text/csv;charset=utf-8' }), (String(P.project.title || 'Progetto').replace(/[\\\/:*?"<>|]+/g, ' ').trim().replace(/\s+/g, '_') || 'Progetto') + '_Ore_' + (view === 'sum' ? 'riepilogo' : view === 'week' ? 'settimane' : 'mesi') + '.csv'); } }));
  foot.appendChild(h('button',{ type:'button', class:'btn primary', id:'repClose', text:'Chiudi', onclick:function(){ d.close(); } }));
  build();
  if(d.showModal) d.showModal(); else d.setAttribute('open', '');
}
/* Unisci assegnatari */
function openMerge(anchor){
  var list = P.assignees.slice();
  var c = h('div',null, h('h3',{ text:'Unisci assegnatari' }));
  if(list.length < 2){ c.appendChild(h('div',{ class:'empty', text:'Servono almeno due assegnatari diversi.' })); openPopover(anchor, c); return; }
  var a = h('select',{ class:'selbox' }), b = h('select',{ class:'selbox' });
  list.forEach(function(n){ a.appendChild(h('option',{ value:n, text:n })); b.appendChild(h('option',{ value:n, text:n })); });
  b.selectedIndex = 1;
  c.appendChild(h('label',{ class:'fld' }, h('span',{ text:'Sostituisci' }), a));
  c.appendChild(h('label',{ class:'fld' }, h('span',{ text:'Con' }), b));
  c.appendChild(h('button',{ class:'btn primary', type:'button', onclick:function(){
    if(a.value === b.value){ toast('Scegli due voci diverse.'); return; }
    var n = 0; commit('Unisci assegnatari', function(p){ n = opMergeAssignees(p, a.value, b.value); });
    closePop(); toast(n+' assegnazioni aggiornate');
  } }, 'Unisci'));
  openPopover(anchor, c);
}
function openMore(anchor){
  var r = anchor.getBoundingClientRect(), has = ui.sel.length > 0, ov = ui.ovf || [], list = [];
  ICMDS.forEach(function(c){
    if(ov.indexOf(c.id) < 0 || c.id === 'del') return;
    list.push({ label:c.label, keys:c.kid ? scKeys(c.kid) : c.keys, fn:function(){ c.fn(anchor); }, disabled:!!(c.sel && !has) });
  });
  if(list.length) list.push({ sep:true });
  openMenuAt(r.left, r.bottom + 6, list.concat([
    { label:'Elimina', keys:scKeys('delRows'), fn:actDelete, disabled:!has },
    { label:'Duplica', keys:scKeys('dup'), fn:actDuplicate, disabled:!has },
    { label:'Nuova indicazione', fn:actNewIndication },
    { sep:true },
    { label:'Sposta su', keys:scKeys('moveUp'), fn:function(){ actMove(-1); }, disabled:!has },
    { label:'Sposta giù', keys:scKeys('moveDown'), fn:function(){ actMove(1); }, disabled:!has },
    { sep:true },
    { label:'Unisci assegnatari…', fn:function(){ openMerge(anchor); } },
    { label:'Report ore e maestranze…', fn:openHoursReport },
    { sep:true },
    { label:'Espandi tutti i gruppi', fn:function(){ setAllCollapsed(false); } },
    { label:'Comprimi tutti i gruppi', fn:function(){ setAllCollapsed(true); } }
  ].concat(levelEntries())));
}

/* Comandi di riga nell'intestazione del pannello Item */
var ICMDS = [
  { id:'add', ic:'plus', tip:'Nuovo item sotto la riga selezionata (in fondo se non c\'è selezione)', kid:'insBelow', label:'Nuovo item', fn:function(){ actInsert('below'); } },
  { id:'del', ic:'trash', tip:'Elimina gli item selezionati. Con il numero di riga selezionato si elimina anche con Canc', label:'Elimina', fn:function(){ actDelete(); }, sel:true },
  { id:'ai', ic:'sparkle', tip:'Assistente AI: trasforma un testo (appunti, email, verbale) in righe del progetto', label:'Assistente AI…', fn:function(){ openAssistant(); } },
  { id:'outdent', ic:'outdent', tip:'Riduci livello', kid:'outdent', label:'Riduci livello', fn:function(){ actLevel(-1); }, sel:true },
  { id:'indent', ic:'indent', tip:'Aumenta livello', kid:'indent', label:'Aumenta livello', fn:function(){ actLevel(1); }, sel:true },
  { id:'lock', ic:'lock', tip:'Blocca o sblocca le date degli item selezionati', label:'Blocca o sblocca le date', fn:function(){ actLock(); }, sel:true },
  { id:'cut', ic:'scissors', tip:'Taglia la barra selezionata in due: a metà, oppure al giorno scelto con il tasto destro sulla barra', kid:'cut', label:'Taglia la barra', fn:function(){ actSplit(); }, sel:true },
  { id:'guides', ic:'tree', tip:'Mostra o nasconde le guide dell\'albero', label:'Guide dell\'albero', fn:function(){ toggleGuides(); }, toggle:true },
  { id:'grow', ic:'rowhl', tip:'Evidenzia le righe dei gruppi con una tinta', label:'Evidenzia i gruppi', fn:function(){ toggleGroupRows(); }, toggle:true },
  { id:'hours', ic:'users', tip:'Report ore lavorative e maestranze per assegnatario, settimana e mese', label:'Report ore e maestranze…', fn:function(){ openHoursReport(); } },
  { id:'cols', ic:'columns', tip:'Colonne visibili nell\'elenco', label:'Colonne…', fn:function(a){ openColumns(a); }, pop:true },
  { id:'more', ic:'more', tip:'Altro: duplica, sposta, unisci assegnatari, gruppi', label:'Altro', fn:function(a){ openMore(a); }, pop:true }
];
function applyGuides(){
  $('#panels').classList.toggle('noguides', !prefs.guides);
  var b = $('#itemCmds [data-act="guides"]'); if(b){ b.setAttribute('aria-pressed', String(!!prefs.guides)); b.classList.toggle('on', !!prefs.guides); }
  applyGroupRows();
}
function toggleGuides(){ prefs.guides = !prefs.guides; savePrefs(); applyGuides(); }
function applyGroupRows(){
  document.documentElement.setAttribute('data-gr', prefs.gRow ? '1' : '0');
  var b = $('#itemCmds [data-act="grow"]'); if(b){ b.setAttribute('aria-pressed', String(!!prefs.gRow)); b.classList.toggle('on', !!prefs.gRow); }
}
function toggleGroupRows(){ prefs.gRow = !prefs.gRow; savePrefs(); applyGroupRows(); }
var ICGRP = { add:0, ind:0, del:0, ai:0, outdent:1, indent:1, lock:1, cut:1, guides:2, grow:2, hours:2, cols:2, more:2 };
function buildItemCmds(){
  var box = $('#itemCmds'), caps = {}; ui.ibtns = [];
  ICMDS.forEach(function(c){
    var b = h('button',{ class:'tbtn', type:'button', 'aria-label':c.tip, 'data-tip':c.tip, 'data-keys':c.kid ? scKeys(c.kid) : (c.keys||null), 'data-act':c.id }, icon(c.ic));
    b.addEventListener('click',function(){
      if(b.classList.contains('is-disabled')) return;
      c.fn(b);
      if(!c.pop && b.blur) b.blur();
    });
    var gi = ICGRP[c.id] || 0; if(!caps[gi]){ caps[gi] = h('div',{ class:'tcap' }); box.appendChild(caps[gi]); }
    caps[gi].appendChild(b); ui.ibtns.push(b);
  });
  applyGuides();
}
function layoutItemCmds(){
  var box = $('#itemCmds'), head = box && box.parentNode, tg = $('#tgItems'), btns = ui.ibtns, k, bw, avail, vis, caps;
  if(!box || !head || !head.clientWidth || !btns || !btns.length) return;
  for(k = 0; k < btns.length; k++) btns[k].classList.remove('ov');
  bw = btns[0].offsetWidth + 2; if(!bw) return;
  caps = box.querySelectorAll('.tcap').length;
  avail = head.clientWidth - tg.offsetWidth - (head.querySelector('.izoom') ? head.querySelector('.izoom').offsetWidth + 8 : 0) - head.querySelector('h2').offsetWidth - head.querySelector('.vsep').offsetWidth - 18 - 32 - 10 - caps * 14;
  vis = Math.max(0, Math.min(btns.length - 2, Math.floor(avail / bw) - 2));
  ui.ovf = [];
  for(k = vis; k < btns.length - 2; k++){ btns[k].classList.add('ov'); ui.ovf.push(ICMDS[k].id); }
  btns[btns.length - 1].classList.toggle('ov', !ui.ovf.length);   /* con spazio sufficiente il menu «Altro» scompare: i suoi comandi restano nel menu della riga */
}

function maxGroupLevel(){ var m = 0; P.items.forEach(function(it){ if(it.type === 'group' && it.level > m) m = it.level; }); return m; }
function setShowLevel(n){ P.items.forEach(function(it){ if(it.type === 'group') it.collapsed = it.level >= n; }); ui.dirty = true; selectedHiddenFix(); render(); toast('Mostrati i livelli fino al ' + n + '.'); }
function levelEntries(){
  var m = Math.min(5, maxGroupLevel() + 1), out = [], k;
  for(k = 1; k <= m; k++) (function(n){ out.push({ label:'Mostra fino al livello ' + n, keys:scKeys('lvl' + n), fn:function(){ setShowLevel(n); } }); })(k);
  return out;
}
function setAllCollapsed(v){ P.items.forEach(function(it){ if(it.type === 'group') it.collapsed = v; }); ui.dirty = true; selectedHiddenFix(); render(); }

