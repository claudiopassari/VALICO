/* ===================== Baseline ===================== */
var BL_MAX = 10;
function activeBaselineObj(){
  if(!P.activeBaseline) return null;
  for(var i = 0; i < (P.baselines || []).length; i++) if(P.baselines[i].uid === P.activeBaseline) return P.baselines[i];
  return null;
}
function snapBaseline(p){
  var d = {}, n = 0;
  p.items.forEach(function(it, i){
    if(!it.start) return;
    d[it.uid] = { s:it.start, e:it.end || it.start, du:it.duration || 1, n:it.name || '', t:isGroupAt(p, i) ? 'group' : it.type }; n++;
  });
  return { d:d, n:n };
}
function mapAllDates(p, mp){
  p.items.forEach(function(it){ if(it.start) it.start = mp(it.start); if(it.end) it.end = mp(it.end); });
  (p.baselines || []).forEach(function(bl){ Object.keys(bl.d || {}).forEach(function(u){ var b = bl.d[u]; if(b.s) b.s = mp(b.s); if(b.e) b.e = mp(b.e); }); });
  (p.periods || []).forEach(function(pr){ if(pr.start) pr.start = mp(pr.start); if(pr.end) pr.end = mp(pr.end); });
  (p.markers || []).forEach(function(m){ if(m.date) m.date = mp(m.date); if(m.dateEnd) m.dateEnd = mp(m.dateEnd); });
  ['projectStart', 'projectEnd'].forEach(function(f){ if(p.calendar && p.calendar[f]) p.calendar[f] = mp(p.calendar[f]); });
}
/* reale -> virtuale: G1 è il primo giorno lavorativo del progetto; le durate in giorni lavorativi restano invariate */
function opToVirtual(p){
  var cal = p.calendar; if(cal.type === 'virtual') return;
  calInvalidate();
  var mn = null; p.items.forEach(function(it){ if(it.start){ var a = toDN(it.start); if(mn === null || a < mn) mn = a; } });
  var s0 = mn === null ? null : nextWork(cal, mn);
  function mp(iso){
    var d = toDN(iso), idx;
    if(s0 === null || isNaN(d)) return iso;
    idx = d >= s0 ? workBetween(cal, s0, d) - (isWork(cal, d) ? 1 : 0) : -workBetween(cal, d, s0 - 1);
    return fromDN(VBASE + idx);
  }
  mapAllDates(p, mp);
  cal.type = 'virtual'; cal.virtualAnchor = s0 === null ? null : fromDN(s0); calInvalidate();
}
/* virtuale -> reale: il giorno G1 diventa startISO (o il primo giorno lavorativo successivo); i lucchetti sono sbloccati */
function opToReal(p, startISO){
  var cal = p.calendar; if(cal.type !== 'virtual') return;
  var st = toDN(startISO); if(isNaN(st)) throw new Error('Data di partenza non valida.');
  cal.type = 'real'; calInvalidate();
  var s0 = nextWork(cal, st);
  function mp(iso){
    var n = toDN(iso) - VBASE;
    return n >= 0 ? fromDN(addWork(cal, s0, n + 1)) : fromDN(startFromEnd(cal, s0, -n + 1));
  }
  mapAllDates(p, mp);
  p.items.forEach(function(it){ it.lockStart = false; it.lockEnd = false; });
  cal.virtualAnchor = null; calInvalidate();
}
function opSaveBaseline(p, name, date){
  if(p.baselines.length >= BL_MAX) throw new Error('Sono consentite al massimo '+BL_MAX+' baseline: eliminane una.');
  var sn = snapBaseline(p), bl = { uid:uid(), name:name || ('Baseline '+(p.baselines.length + 1)), date:date || todayISO(), d:sn.d };
  p.baselines.push(bl);
  if(!p.activeBaseline) p.activeBaseline = bl.uid;
  return bl;
}
function dnDiff(a, b){ return toDN(b) - toDN(a); }
function sgn(n){ return (n > 0 ? '+' : n < 0 ? '−' : '±')+Math.abs(n); }
function baselineReport(bl){
  var p = P, cur = {}, rows = {}, nw = [], rm = [], md = [], same = 0, k;
  p.items.forEach(function(it, i){ if(isGroupAt(p, i)) return; cur[it.uid] = it; rows[it.uid] = i + 1; });
  p.items.forEach(function(it, i){
    if(isGroupAt(p, i) || !it.start) return;
    var b = bl.d[it.uid];
    if(!b){ nw.push('  '+rows[it.uid]+' · '+(it.name || '(senza nome)')+' — '+fmtISO(it.start)+(it.end && it.end !== it.start ? ' → '+fmtISO(it.end) : '')); return; }
    var ds = dnDiff(b.s, it.start), de = dnDiff(b.e, it.end || it.start), dd = (it.duration || 1) - (b.du || 1);
    if(!ds && !de && !dd){ same++; return; }
    md.push('  '+rows[it.uid]+' · '+(it.name || '(senza nome)')+': inizio '+sgn(ds)+' gg ('+fmtISO(b.s)+' → '+fmtISO(it.start)+'), fine '+sgn(de)+' gg ('+fmtISO(b.e)+' → '+fmtISO(it.end || it.start)+'), durata '+sgn(dd)+' gg lavorativi ('+b.du+' → '+(it.duration || 1)+')');
  });
  Object.keys(bl.d).forEach(function(u){ var b = bl.d[u]; if(b.t === 'group') return; if(!cur[u]) rm.push('  '+(b.n || '(senza nome)')+' — era '+fmtISO(b.s)+(b.e && b.e !== b.s ? ' → '+fmtISO(b.e) : '')); else if(!cur[u].start) rm.push('  '+(b.n || '(senza nome)')+' — date rimosse (era '+fmtISO(b.s)+(b.e && b.e !== b.s ? ' → '+fmtISO(b.e) : '')+')'); });
  var L = ['Rapporto modifiche rispetto alla baseline «'+bl.name+'» (congelata il '+fmtReal(bl.date)+')', (virtOn() ? 'Piano corrente' : 'Piano corrente al '+fmtReal(todayISO())), 'Scostamenti in giorni di calendario; la durata in giorni lavorativi.', ''];
  L.push('NUOVI ('+nw.length+')'); if(nw.length) L = L.concat(nw); else L.push('  nessuno');
  L.push('', 'RIMOSSI ('+rm.length+')'); if(rm.length) L = L.concat(rm); else L.push('  nessuno');
  L.push('', 'MODIFICATI ('+md.length+')'); if(md.length) L = L.concat(md); else L.push('  nessuno');
  L.push('', 'INVARIATI: '+same);
  return { text:L.join('\n'), nw:nw.length, rm:rm.length, md:md.length, same:same };
}
function copyText(t){
  try{ if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(function(){ toast('Copiato negli appunti.'); }, function(){ copyFallback(t); }); return; } }catch(e){}
  copyFallback(t);
}
function copyFallback(t){
  var ta = h('textarea',{ style:'position:fixed;left:-999px;top:0' }); ta.value = t; document.body.appendChild(ta); ta.select();
  var ok = false; try{ ok = document.execCommand('copy'); }catch(e){}
  ta.remove(); toast(ok ? 'Copiato negli appunti.' : 'Copia non riuscita: seleziona il testo e usa Ctrl+C.');
}
function openBaselines(anchor, rep){
  if(!anchor || !anchor.isConnected) anchor = $('#tlCmds [data-act="baseline"]') || $('#tlCmds') || document.body;
  var c = h('div',{ class:'mkset', 'data-wide':'1' });
  function again(){ if(ui.popClosing) return; openBaselines(anchor, null); }
  if(rep){
    var bl = P.baselines.filter(function(z){ return z.uid === rep; })[0]; if(!bl){ again(); return; }
    var r = baselineReport(bl), ta = h('textarea',{ class:'blrep', readonly:'readonly', 'aria-label':'Rapporto modifiche' }); ta.value = r.text;
    c.appendChild(h('h3',{ text:'Rapporto modifiche' }));
    c.appendChild(ta);
    c.appendChild(h('div',{ class:'mkb' }, h('button',{ class:'btn', type:'button', text:'Copia il testo', onclick:function(){ copyText(r.text); } }), h('button',{ class:'btn', type:'button', text:'Indietro', onclick:again })));
    openPopover(anchor, c); return;
  }
  c.appendChild(h('h3',{ text:'Baseline' }));
  c.appendChild(swRow('Mostra la baseline attiva nella timeline (linea grigia sotto le barre)', P.view.showBaseline !== false, function(v){ setView('showBaseline', v); }));
  var n = (P.baselines || []).length;
  P.baselines.forEach(function(bl, bi){
    var on = P.activeBaseline === bl.uid, cnt = Object.keys(bl.d || {}).length;
    var rd = h('button',{ class:'radio', type:'button', role:'radio', 'aria-checked':String(on), 'aria-label':'Baseline attiva', 'data-tip':on ? 'Baseline attiva: clic per disattivarla' : 'Imposta come baseline attiva' });
    rd.addEventListener('click',function(){ if(on) commit('Nessuna baseline attiva', function(p){ p.activeBaseline = null; }); else commit('Baseline attiva: '+bl.name, function(p){ p.activeBaseline = bl.uid; }); again(); });
    var nm = h('input',{ type:'text', class:'numin wide', value:bl.name, maxlength:'60', 'aria-label':'Nome della baseline' });
    var dt = h('input',{ type:'text', class:'numin', value:fmtReal(bl.date), 'aria-label':'Data di congelamento' });
    function save(){
      var d = parseDateReal(dt.value, +todayISO().slice(0,4));
      if(!d){ toast('Data non valida. Esempio: 24/11/26.'); again(); return; }
      var v = nm.value.trim() || bl.name;
      commit('Modifica baseline', function(p){ var q = p.baselines.filter(function(z){ return z.uid === bl.uid; })[0]; if(q){ q.name = v; q.date = d; } });
      again();
    }
    [nm, dt].forEach(function(el){ el.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key === 'Enter'){ e.preventDefault(); save(); } }); el.addEventListener('change', save); });
    var redo = h('button',{ class:'btn', type:'button', text:'Rifai', 'data-tip':'Congela di nuovo con lo stato attuale del piano (la baseline non si modifica: si rifà per intero)', onclick:function(){
      if(!window.confirm('Rifare la baseline «'+bl.name+'»? Sarà sostituita per intero dallo stato attuale del piano, con data di oggi.')) return;
      commit('Rifai baseline', function(p){ var q = p.baselines.filter(function(z){ return z.uid === bl.uid; })[0]; if(q){ q.d = snapBaseline(p).d; q.date = todayISO(); } }); again();
    } });
    var rp = h('button',{ class:'btn', type:'button', text:'Rapporto', 'data-tip':'Elenca item nuovi, rimossi e modificati rispetto a questa baseline', onclick:function(){ openBaselines(anchor, bl.uid); } });
    var del = h('button',{ class:'tbtn', type:'button', 'aria-label':'Elimina la baseline', onclick:function(){
      if(!window.confirm('Eliminare la baseline «'+bl.name+'»?')) return;
      commit('Elimina baseline', function(p){ p.baselines = p.baselines.filter(function(z){ return z.uid !== bl.uid; }); if(p.activeBaseline === bl.uid) p.activeBaseline = null; }); again();
    } }, icon('trash'));
    c.appendChild(h('div',{ class:'bdr'+(on ? ' act' : '') }, rd, nm, dateBox(dt), h('span',{ class:'cnt', text:cnt+' item' }), rp, redo, del));
  });
  if(!n) c.appendChild(h('div',{ class:'note', text:'Nessuna baseline. Una baseline è la fotografia congelata delle date previste di tutti gli item: serve a confrontare il piano corrente con quello approvato.' }));
  c.appendChild(h('div',{ class:'mkb' }, h('button',{ class:'btn', type:'button', disabled:n >= BL_MAX, text:'Salva baseline del piano corrente ('+n+'/'+BL_MAX+')', onclick:function(){
    commit('Salva baseline', function(p){ opSaveBaseline(p, '', todayISO()); }); again();
  } })));
  c.appendChild(h('div',{ class:'note', text:'La baseline attiva è quella mostrata nella timeline e usata dal rapporto. Gli scostamenti non sono memorizzati: si calcolano ogni volta. Gli item aggiunti dopo il congelamento sono segnalati come nuovi, non come ritardo zero.' }));
  openPopover(anchor, c);
}
function defPeriod(startISO){
  var s = startISO || todayV(), e = fromDN(toDN(s) + 6);
  return { uid:uid(), name:'Nuovo periodo', start:s, end:e, color:{ c:'grigio', v:1 } };
}
function addPeriodAt(dn, anchor){
  var pr = null;
  commit('Nuovo periodo', function(p){ pr = defPeriod(fromDN(dn)); p.periods.push(pr); });
  if(pr) setTimeout(function(){ var seg = $('#tlHead .pseg[data-p="'+pr.uid+'"]'); if(seg) periodEdit(seg, pr); }, 0);
}
function addMarkerAt(dn){
  var mk = null;
  commit('Nuovo marker', function(p){ mk = defMarker('custom', 'Nuovo marker', 'arancio'); mk.date = fromDN(dn); p.markers.push(mk); });
  if(mk) setTimeout(function(){ var tag = $('#tlHead .mtag[data-m="'+mk.uid+'"]'); if(tag) mkEdit(tag, mk); }, 0);
}

/* 0.7.0 · creazione rapida di marker e periodi: scorciatoia (Alt+M, Alt+P) e clic sulla timeline */
function placeHint(txt){
  var el = document.getElementById('placeHint');
  if(!txt){ if(el) el.remove(); return; }
  if(!el){ el = h('div',{ id:'placeHint', class:'placehint', role:'status' }); document.body.appendChild(el); }
  el.textContent = txt;
}
function placeEnd(){ ui.place = null; document.body.classList.remove('placing'); placeHint(''); }
function placeStart(kind){
  if(ui.edit) return;
  if(ui.place && ui.place.kind === kind){ placeEnd(); return; }
  ui.place = { kind:kind, step:0, s:null }; document.body.classList.add('placing');
  placeHint(kind === 'marker' ? 'Marker: clicca sul giorno della timeline · Esc annulla' : 'Periodo: clicca sul giorno di inizio · Esc annulla');
}
function placeDN(e){
  var cv = $('#tlCv'), g = ui.geo; if(!cv || !g) return null;
  var r = cv.getBoundingClientRect(); return g.a + Math.floor((e.clientX - r.left) / g.px);
}
function addPeriodRange(a, b){
  var pr = null;
  commit('Nuovo periodo', function(p){ pr = defPeriod(fromDN(a)); pr.end = fromDN(b); p.periods.push(pr); });
  if(pr) setTimeout(function(){ var seg = $('#tlHead .pseg[data-p="'+pr.uid+'"]'); if(seg) periodEdit(seg, pr); }, 0);
}
document.addEventListener('mousedown',function(e){
  if(!ui.place || e.button !== 0) return;
  var tl = e.target.closest && e.target.closest('#pTimeline'); if(!tl) return;
  e.preventDefault(); e.stopPropagation(); ui.placeEat = true;
  var dn = placeDN(e); if(dn === null) return;
  if(ui.place.kind === 'marker'){ placeEnd(); addMarkerAt(dn); return; }
  if(ui.place.step === 0){ ui.place.s = dn; ui.place.step = 1; placeHint('Periodo: clicca sul giorno di fine (inizio: ' + fmtISO(fromDN(dn)) + ') · Esc annulla'); return; }
  var a = Math.min(ui.place.s, dn), b = Math.max(ui.place.s, dn); placeEnd(); addPeriodRange(a, b);
}, true);
document.addEventListener('click',function(e){ if(ui.placeEat){ ui.placeEat = false; e.preventDefault(); e.stopPropagation(); } }, true);

