/* Vai al giorno: un giorno (centrato) o un intervallo (adatta lo zoom); il periodo raggiunto è evidenziato per qualche secondo */
function tlGoRange(fromISO, toISO){
  var g = ui.geo || tlGeom(), body = $('#tlBody'); if(!g || !body) return false;
  var a = toDN(fromISO), b = toISO ? toDN(toISO) : a, t;
  if(b < a){ t = a; a = b; b = t; }
  if(b < g.a || a > g.b){
    /* data fuori dal calendario: la timeline si estende (solo vista, non salvata) di un mese oltre la data richiesta */
    var ge = ui.gotoExt && ui.gotoExt.p === P ? ui.gotoExt : null;
    ui.gotoExt = { p:P, a:Math.min(a, ge ? ge.a : a), b:Math.max(b, ge ? ge.b : b) };
    renderTimeline(); g = ui.geo || tlGeom(); body = $('#tlBody');
  }
  var ca = Math.max(a, g.a), cb = Math.min(b, g.b), n = cb - ca + 1, np;
  if(a === b){
    body.scrollLeft = Math.max(0, (a - g.a) * g.px + g.px / 2 - g.cw / 2);
  } else {
    np = Math.min(g.pxMax, Math.max(g.pxMin, g.cw * 0.94 / n));
    ui.px = np; ui.tlForceSL = Math.max(0, (ca - g.a) * np - (g.cw - n * np) / 2);
    renderTimeline();
    g = ui.geo;
  }
  tlFlashRange(ca, cb);
  return true;
}
function tlFlashRange(a, b){
  var g = ui.geo, grid = document.querySelector('#tlCv .tgrid'); if(!g || !grid) return;
  var old = grid.querySelector('.tgo'); if(old) old.remove();
  var el = h('div',{ class:'tgo', style:'left:'+((a - g.a) * g.px)+'px;width:'+((b - a + 1) * g.px)+'px' });
  grid.appendChild(el);
  setTimeout(function(){ if(el.parentNode) el.remove(); }, 3600);
}
function gotoQuick(inp){
  var a = inp.value.trim(), pa = parseDateText(a, new Date().getFullYear());
  if(!a){ openGotoDay(inp); return; }
  if(pa === false || pa === ''){ toast('Data non valida. ' + dateHint(), 3600); inp.focus(); return; }
  if(tlGoRange(pa, null)) inp.select();
}
/* calendario con selezione di un giorno (clic) o di un intervallo (trascinamento); chiama onSet(da, a) al rilascio, a = null per un solo giorno */
function rangeCalendar(startISO, onSet, virt, onLive){
  var vpg = 0, VP = 35;
  if(virt && startISO){ vpg = Math.max(0, Math.floor((toDN(startISO) - VBASE) / VP)); }
  var today = toDN(todayISO()), base = new Date((startISO ? toDN(startISO) : today) * DAYMS), y = base.getUTCFullYear(), m = base.getUTCMonth(), box = h('div',{ class:'calp rngcal' }), a0 = null, a1 = null, drag = false;
  function paint(){
    var lo = a0 === null ? null : Math.min(a0, a1), hi = a0 === null ? null : Math.max(a0, a1), els = box.querySelectorAll('button.d'), k, dn;
    for(k = 0; k < els.length; k++){ dn = +els[k].getAttribute('data-dn'); els[k].classList.toggle('rg', lo !== null && dn >= lo && dn <= hi); els[k].classList.toggle('rge', lo !== null && (dn === lo || dn === hi)); }
  }
  function draw(){
    box.textContent = '';
    var prev = h('button',{ class:'tbtn', type:'button', 'aria-label':virt ? 'Pagina precedente' : 'Mese precedente' }, icon('left')), next = h('button',{ class:'tbtn', type:'button', 'aria-label':virt ? 'Pagina successiva' : 'Mese successivo' }, icon('right'));
    if(virt){
      prev.addEventListener('click',function(){ if(vpg > 0){ vpg--; draw(); } });
      next.addEventListener('click',function(){ vpg++; draw(); });
      box.appendChild(h('div',{ class:'ch' }, prev, h('b',{ text:'G' + (vpg * VP + 1) + ' – G' + (vpg + 1) * VP }), next));
    } else {
      prev.addEventListener('click',function(){ m--; if(m < 0){ m = 11; y--; } draw(); });
      next.addEventListener('click',function(){ m++; if(m > 11){ m = 0; y++; } draw(); });
      box.appendChild(h('div',{ class:'ch' }, prev, h('b',{ text:MESI_FULL[m]+' '+y }), next));
    }
    var g = h('div',{ class:'grid' }), first = Math.round(Date.UTC(y, m, 1) / DAYMS), off = (dnWeekday(first) + 6) % 7, k, dn, dd, cls;
    if(virt){
      for(k = 0; k < VP; k++){ dn = VBASE + vpg * VP + k; g.appendChild(h('button',{ class:'d', type:'button', 'data-dn':String(dn), text:'G' + (dn - VBASE + 1) })); }
    } else {
      WD.forEach(function(w){ g.appendChild(h('div',{ class:'wd', text:w })); });
      for(k = 0; k < 42; k++){
        dn = first - off + k; dd = new Date(dn * DAYMS); cls = 'd';
        if(dd.getUTCMonth() !== m) cls += ' o';
        if(!isWork(P.calendar, dn)) cls += ' nw';
        if(dn === today) cls += ' td';
        g.appendChild(h('button',{ class:cls, type:'button', 'data-dn':String(dn), text:String(dd.getUTCDate()) }));
      }
    }
    g.addEventListener('mousedown',function(e){ var b = e.target.closest && e.target.closest('button.d'); if(!b || e.button !== 0) return; e.preventDefault(); drag = true; a0 = a1 = +b.getAttribute('data-dn'); paint(); if(onLive) onLive(fromDN(a0), null); });
    g.addEventListener('mouseover',function(e){ if(!drag) return; var b = e.target.closest && e.target.closest('button.d'); if(!b) return; a1 = +b.getAttribute('data-dn'); paint(); if(onLive){ var l2 = Math.min(a0, a1), h2 = Math.max(a0, a1); onLive(fromDN(l2), h2 > l2 ? fromDN(h2) : null); } });
    g.addEventListener('keydown',function(e){ if((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('button.d')){ e.preventDefault(); var d1 = +e.target.getAttribute('data-dn'); a0 = a1 = d1; paint(); onSet(fromDN(d1), null); } });
    box.appendChild(g);
    box.appendChild(h('div',{ class:'cf' }, h('span',{ text:'Clic su un giorno, o trascina per un intervallo' })));
    paint();
  }
  function up(){
    if(!box.isConnected){ document.removeEventListener('mouseup', up); return; }
    if(!drag) return; drag = false;
    var lo = Math.min(a0, a1), hi = Math.max(a0, a1); onSet(fromDN(lo), hi > lo ? fromDN(hi) : null);
  }
  document.addEventListener('mouseup', up);
  box._dispose = function(){ document.removeEventListener('mouseup', up); };
  draw();
  return box;
}
/* riordino delle colonne trascinando le intestazioni del pannello Item (la colonna Nome resta fissa); l'ordine delle colonne nascoste è conservato */
function initHeaderDrag(){
  var cols = $('#itemsCols') || document.querySelector('#panels .cols'); if(!cols || cols._hd) return; cols._hd = 1;
  cols.addEventListener('mousedown',function(e){
    if(e.button !== 0) return;
    var hc = e.target.closest && e.target.closest('.c[data-hcol]'); if(!hc || hc.getAttribute('data-hcol') === 'name' || (e.target.closest && e.target.closest('.nres'))) return;
    var id = hc.getAttribute('data-hcol'), x0 = e.clientX, moving = false, mark = null, to = -1, hs;
    function heads(){ return Array.prototype.filter.call(cols.querySelectorAll('.c[data-hcol]'), function(x){ return x.getAttribute('data-hcol') !== 'name'; }); }
    function mv(ev){
      if(!moving){ if(Math.abs(ev.clientX - x0) < 6) return; moving = true; hc.classList.add('hdrag'); mark = h('div',{ class:'hdmark' }); cols.appendChild(mark); document.body.classList.add('hdragging'); }
      hs = heads(); to = hs.length;
      var k, r, cr = cols.getBoundingClientRect(), mx = 0;
      for(k = 0; k < hs.length; k++){ r = hs[k].getBoundingClientRect(); if(ev.clientX < r.left + r.width / 2){ to = k; break; } }
      if(to < hs.length){ r = hs[to].getBoundingClientRect(); mx = r.left - cr.left + cols.scrollLeft; } else { r = hs[hs.length - 1].getBoundingClientRect(); mx = r.right - cr.left + cols.scrollLeft; }
      mark.style.left = mx + 'px';
    }
    function up(){
      document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); document.body.classList.remove('hdragging');
      if(!moving) return;
      hc.classList.remove('hdrag'); if(mark) mark.remove();
      ui.suppressHeadClick = Date.now();
      var ids = heads().map(function(x){ return x.getAttribute('data-hcol'); }), from = ids.indexOf(id), full, pos = [], k;
      if(from < 0 || to < 0 || to === from || to === from + 1) return;
      ids.splice(from, 1); ids.splice(to > from ? to - 1 : to, 0, id);
      full = colOrderIds(); full.forEach(function(c, i){ if(ids.indexOf(c) >= 0) pos.push(i); });
      pos.forEach(function(q, kk){ full[q] = ids[kk]; });
      P.view.colOrder = full; ui.dirty = true; applyItemsWidth(); renderItems(); renderHeader(); renderStatus();
      toast('Colonna spostata. L\'ordine è salvato nel progetto.', 2400);
    }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  });
}
function openGotoDay(anchor){
  var virt = virtOn(), t = todayDN();
  var c = h('div',{ class:'look gotop' }, h('h3',{ text:'Vai al giorno' }));
  function field(label, id){
    var inp = h('input',{ type:virt ? 'text' : 'date', class:'inp', id:id, 'aria-label':label, placeholder:virt ? 'G12' : 'gg/mm/aa' });
    return h('label',{ class:'gtf' }, h('span',{ text:label }), inp);
  }
  var f1 = field('Dal giorno', 'gtFrom'), f2 = field('Al giorno (facoltativo)', 'gtTo');
  c.appendChild(f1); c.appendChild(f2);
  var rcal = null, sum = h('div',{ class:'note gtsum', id:'gtSum', 'aria-live':'polite' });
  c.appendChild(h('div',{ class:'note', text:'Un solo giorno: la timeline lo porta al centro. Con un intervallo adatta lo zoom per mostrarlo per intero. Scegli le date sul calendario, poi premi Vai. ' + (virt ? dateHint() : '') }));
  var i1 = f1.querySelector('input'), i2 = f2.querySelector('input');
  if(!virt && t !== null) i1.value = fromDN(t);
  function toDNv(v){ if(!v) return null; if(virt){ var m = /^G(\d+)$/i.exec(v.trim()); return m ? VBASE + (+m[1]) - 1 : null; } var pd = parseDateText(v, new Date().getFullYear()); return pd && pd !== '' ? toDN(pd) : null; }
  function showSum(){   /* giorni solari, lavorativi e non lavorativi (fine settimana, festività, chiusure del calendario di progetto) della selezione */
    var d1 = toDNv(i1.value), d2 = toDNv(i2.value), lo, hi, sol, lav, k;
    if(d1 === null){ sum.textContent = ''; return; }
    if(d2 === null) d2 = d1; lo = Math.min(d1, d2); hi = Math.max(d1, d2); sol = hi - lo + 1; lav = 0;
    for(k = lo; k <= hi && k - lo < 40000; k++) if(isWork(P.calendar, k)) lav++;
    sum.textContent = 'Selezione: ' + sol + (sol === 1 ? ' giorno solare' : ' giorni solari') + ' · ' + lav + (lav === 1 ? ' lavorativo' : ' lavorativi') + ' · ' + (sol - lav) + ' non lavorativi';
  }
  function go(){
    var a = i1.value.trim(), b = i2.value.trim(), pa = parseDateText(a, new Date().getFullYear()), pb = b ? parseDateText(b, new Date().getFullYear()) : '';
    if(!a || pa === false || pa === ''){ toast('Indica un giorno valido nel campo «Dal giorno». ' + dateHint(), 3600); i1.focus(); return; }
    if(b && (pb === false || pb === '')){ toast('Il giorno finale non è valido. ' + dateHint(), 3600); i2.focus(); return; }
    if(tlGoRange(pa, pb || null)) closePop();
  }
  [i1, i2].forEach(function(i){ i.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); go(); } }); });
  var gb = h('button',{ type:'button', class:'btn primary', 'data-g':'go' }, 'Vai');
  gb.addEventListener('click', go);
  var tb = h('button',{ type:'button', class:'btn' }, 'Oggi');
  tb.addEventListener('click', function(){ if(t === null){ toast('Nel calendario virtuale «Oggi» richiede l\'ancoraggio a una data reale.', 3800); return; } if(tlGoRange(fromDN(t), null)) closePop(); });
  c.appendChild(h('div',{ style:'display:flex;gap:8px;margin-top:10px' }, gb, tb));
  var first0 = null; P.items.forEach(function(x){ if(x.start && (first0 === null || x.start < first0)) first0 = x.start; });
  function fill(a, b){ if(virt){ i1.value = 'G' + (toDN(a) - VBASE + 1); i2.value = b ? 'G' + (toDN(b) - VBASE + 1) : ''; } else { i1.value = a; i2.value = b || ''; } showSum(); }
  [i1, i2].forEach(function(i){ i.addEventListener('input', showSum); i.addEventListener('change', showSum); });
  rcal = rangeCalendar(virt ? first0 : (i1.value || null), fill, virt, fill);   /* la selezione compila i campi e il riepilogo; «Vai» (o Invio) raggiunge il periodo */
  rcal.style.marginTop = '10px'; c.appendChild(rcal); c.appendChild(sum); showSum();
  openPopover(anchor, c);
  setTimeout(function(){ if(!virt) i1.focus(); else i1.focus(); }, 30);
}
function setView(key, val){
  P.view[key] = val; ui.dirty = true;
  renderHeader(); renderStatus(); renderToolbarState(); renderTimeline();
}
function setScale(sc){
  if(P.view.scale === sc) return;
  var body = $('#tlBody'), g = ui.geo, cdn = null;
  if(g && body) cdn = g.a + (body.scrollLeft + g.cw / 2) / g.px;
  P.view.scale = sc; ui.px = PXD[sc]; ui.dirty = true;
  var g2 = tlGeom();
  if(cdn !== null) ui.tlForceSL = Math.max(0, (cdn - g2.a) * g2.px - g2.cw / 2);
  renderHeader(); renderStatus(); renderToolbarState(); renderTimeline();
}

