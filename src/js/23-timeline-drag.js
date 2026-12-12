/* ===================== 0.8.18 · estensione elastica del calendario e trascinamenti con duplicazione ===================== */
var EXT_MAX = 104 * 7;   /* circa due anni per lato, oltre l'estensione dei dati */
function extWeek(dir){
  var x = ui.dragExt || (ui.dragExt = { l:0, r:0 });
  if(dir < 0){ if(x.l >= EXT_MAX) return false; x.l += 7; } else { if(x.r >= EXT_MAX) return false; x.r += 7; }
  return true;
}
/* scorrimento automatico ai bordi della timeline durante un trascinamento; se si è già in fondo (o all'inizio) il calendario si allunga di una settimana */
function dragAssist(getX, onTick){
  var tmr = setInterval(function(){
    var x = getX(); if(x === null || x === undefined) return;
    var tb = $('#tlBody'); if(!tb) return;
    var r = tb.getBoundingClientRect(), dx = 0, ext = false;
    if(x < r.left + 28) dx = -Math.ceil((r.left + 28 - x) / 3); else if(x > r.right - 28) dx = Math.ceil((x - (r.right - 28)) / 3);
    if(!dx) return;
    if(dx > 0 && tb.scrollLeft >= Math.max(0, ui.geo.W - tb.clientWidth) - 1) ext = extWeek(1);
    else if(dx < 0 && tb.scrollLeft <= 0) ext = extWeek(-1);
    if(ext) renderTimeline();
    tb = $('#tlBody'); tb.scrollLeft += dx; onTick(ext);
  }, 30);
  return function(){ clearInterval(tmr); };
}
function dnAtClientX(x){ var cv = $('#tlCv'), g = ui.geo; if(!cv || !g) return null; return g.a + Math.floor((x - cv.getBoundingClientRect().left) / g.px); }
function dnFloatAtClientX(x){ var cv = $('#tlCv'), g = ui.geo; if(!cv || !g) return null; return g.a + (x - cv.getBoundingClientRect().left) / g.px; }
function bandRowH(){ var el = $('#tlHead .pbnd'), rows = +document.documentElement.style.getPropertyValue('--pbr') || 1; return el ? Math.max(8, el.getBoundingClientRect().height / rows) : 17; }
function warnBeyondEnd(what, endISO){
  if(virtOn() || !P.calendar.projectEnd || !endISO || endISO <= P.calendar.projectEnd) return;
  toast(what + ' termina dopo la fine lavori (' + fmtISO(P.calendar.projectEnd) + '): il calendario mostra comunque l\'intero intervallo.', 5200);
}
function dragCleanup(){ ui.dragExt = null; ui.pgDrag = null; ui.dupBusy = false; document.body.removeAttribute('data-dup'); placeHint(''); ui.dupHint = false; }
function startPeriodDrag(e, seg, dup){
  var uid_ = seg.getAttribute('data-p'), pr = (P.periods || []).filter(function(z){ return z.uid === uid_; })[0]; if(!pr) return;
  var pe = e.target.closest && e.target.closest('.pe'), mode = dup ? 'm' : (pe ? (pe.classList.contains('l') ? 'l' : 'r') : 'm');
  var a0 = toDN(pr.start), b0 = toDN(pr.end), dn0 = dnFloatAtClientX(e.clientX), x0 = e.clientX, y0 = e.clientY, last = e, moved = false, na = a0, nb = b0;
  var lay0 = periodLanes(P.periods), lane0 = lay0.map[uid_] || 0, rowH = bandRowH(), tgt = lane0, lastKey = '', stopA = null;
  if(dup){ ui.dupBusy = true; placeHint('Rilascia per duplicare il periodo · Esc annulla'); }
  function recompute(){
    var dn = dnFloatAtClientX(last.clientX), d = Math.round(dn - dn0), half = Math.floor((b0 - a0) / 2);
    if(mode === 'm'){ na = a0 + d; nb = b0 + d; tgt = Math.max(0, Math.min(PB_MAXROWS - 1, Math.min(lay0.rows, Math.round(lane0 + (last.clientY - y0) / rowH)))); }
    else if(last.ctrlKey || last.metaKey){ if(mode === 'l'){ var dl = Math.min(d, half); na = a0 + dl; nb = b0 - dl; } else { var dr = Math.max(d, -half); nb = b0 + dr; na = a0 - dr; } }
    else if(mode === 'l'){ na = Math.min(a0 + d, b0); nb = b0; } else { na = a0; nb = Math.max(b0 + d, a0); }
    var key = na + '|' + nb + '|' + tgt; if(key === lastKey) return; lastKey = key;
    ui.pgDrag = { uid:uid_, a:na, b:nb, dup:!!dup, lane:dup ? tgt + 0.25 : (tgt === lane0 ? undefined : (tgt < lane0 ? tgt - 0.5 : tgt + 0.5)) };
    renderTimeline();
  }
  function fin(ok){
    document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); document.removeEventListener('keydown', kd, true);
    if(stopA) stopA();
    dragCleanup();
    if(moved){ ui.pgMoved = true; setTimeout(function(){ ui.pgMoved = false; }, 0); }
    if(!moved) return;   /* nessun trascinamento: il clic e il doppio clic seguono normalmente */
    if(!ok || (na === a0 && nb === b0 && tgt === lane0)){ renderTimeline(); return; }
    if(dup){
      var cp = null;
      commit('Duplica periodo', function(p){
        var q = p.periods.filter(function(z){ return z.uid === uid_; })[0]; if(!q) return;
        cp = JSON.parse(JSON.stringify(q)); cp.uid = uid(); cp.name = (q.name ? q.name + ' ' : '') + '(copia)'; cp.start = fromDN(na); cp.end = fromDN(nb); cp.lane = tgt + 0.25; p.periods.push(cp);
        var res = periodLanes(p.periods); p.periods.forEach(function(z){ if(res.map[z.uid] !== undefined) z.lane = res.map[z.uid]; });
      });
      if(cp) warnBeyondEnd('Il periodo duplicato', fromDN(nb));
      return;
    }
    commit(mode === 'm' ? (tgt !== lane0 && na === a0 ? 'Sposta periodo in verticale' : 'Sposta periodo') : 'Ridimensiona periodo', function(p){
      var q = p.periods.filter(function(z){ return z.uid === uid_; })[0]; if(!q) return;
      q.start = fromDN(na); q.end = fromDN(nb);
      if(tgt !== lane0) periodSetLane(p, uid_, tgt);
    });
    if(nb !== b0) warnBeyondEnd('Il periodo', fromDN(nb));
  }
  function mv(ev){ last = ev; if(!moved && Math.abs(ev.clientX - x0) < 4 && Math.abs(ev.clientY - y0) < 4) return; moved = true; recompute(); }
  function up(ev){ last = ev; fin(true); }
  function kd(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); ev.preventDefault(); fin(false); } }
  document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true); document.addEventListener('keydown', kd, true);
  stopA = dragAssist(function(){ return moved ? last.clientX : null; }, function(){ recompute(); });
}
function startMarkerDrag(e, mt, dup){
  var uidm = mt.getAttribute('data-m'), m = (P.markers || []).filter(function(z){ return z.uid === uidm; })[0]; if(!m) return;
  if(dup && m.kind !== 'custom'){ toast('Si duplicano solo i marker personali.', 2600); return; }
  var dn0 = dnFloatAtClientX(e.clientX), x0 = e.clientX, last = e, moved = false, delta = 0, els = [], base = [], stopA = null;
  if(dup){ ui.dupBusy = true; placeHint('Rilascia per duplicare il marker · Esc annulla'); }
  function collect(){
    els.forEach(function(el){ if(dup && el.parentNode) el.remove(); });
    var all = Array.prototype.slice.call(document.querySelectorAll('[data-m="'+uidm+'"]'));
    els = dup ? all.map(function(el){ var c = el.cloneNode(true); c.removeAttribute('data-m'); c.classList.add('dupghost'); el.parentNode.appendChild(c); return c; }) : all;
    base = els.map(function(el){ return parseFloat(el.style.left) || 0; });
  }
  function apply(){ els.forEach(function(el, i){ el.style.left = (base[i] + delta * ui.geo.px) + 'px'; }); }
  function recompute(){ delta = Math.round(dnFloatAtClientX(last.clientX) - dn0); apply(); }
  collect();
  function fin(ok){
    document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); document.removeEventListener('keydown', kd, true);
    if(stopA) stopA();
    dragCleanup();
    if(moved){ ui.mkMoved = true; setTimeout(function(){ ui.mkMoved = false; }, 0); }
    if(!moved) return;
    if(!ok || !delta){ renderTimeline(); return; }
    var d = delta;
    if(dup){
      var cp = null;
      commit('Duplica marker', function(p){
        var q = p.markers.filter(function(z){ return z.uid === uidm; })[0]; if(!q) return;
        var cur = q.date || mkDate(q, p, { mn:ui.geo.mn, mx:ui.geo.mx }); if(!cur) return;
        cp = JSON.parse(JSON.stringify(q)); cp.uid = uid(); cp.name = (q.name ? q.name + ' ' : '') + '(copia)'; cp.date = fromDN(toDN(cur) + d); if(q.dateEnd) cp.dateEnd = fromDN(toDN(q.dateEnd) + d); p.markers.push(cp);
      });
      if(cp) warnBeyondEnd('Il marker duplicato', cp.dateEnd || cp.date);
      return;
    }
    var seN = 0, seK = null, newEnd = null;
    commit('Sposta marker', function(p){
      var q = p.markers.filter(function(z){ return z.uid === uidm; })[0]; if(!q) return;
      if(q.kind === 'start' || q.kind === 'end'){
        if(!mkCanDrag(q, p)) return;
        var fld = seField(q.kind), cl = p.calendar, nv = fromDN(toDN(cl[fld]) + d);
        if(q.kind === 'start' && cl.projectEnd && nv > cl.projectEnd) throw new Error('L\'inizio dei lavori non può seguire la fine dei lavori.');
        if(q.kind === 'end' && cl.projectStart && nv < cl.projectStart) throw new Error('La fine dei lavori non può precedere l\'inizio dei lavori.');
        cl[fld] = nv; seK = q.kind;
        seN = p.items.filter(function(x){ return q.kind === 'start' ? (x.start && x.start < nv) : ((x.end || x.start) && (x.end || x.start) > nv); }).length;
        return;
      }
      var cur = q.date || mkDate(q, p, { mn:ui.geo.mn, mx:ui.geo.mx }); if(!cur) return;
      q.date = fromDN(toDN(cur) + d); if(q.dateEnd) q.dateEnd = fromDN(toDN(q.dateEnd) + d); newEnd = q.dateEnd || q.date;
    });
    if(seN) toast(seN + (seN === 1 ? (seK === 'start' ? ' item inizia' : ' item termina') : (seK === 'start' ? ' item iniziano' : ' item terminano')) + (seK === 'start' ? ' prima della data di inizio dei lavori.' : ' dopo la data di fine dei lavori.'), 5200);
    else if(newEnd && d > 0) warnBeyondEnd('Il marker', newEnd);
  }
  function mv(ev){ last = ev; if(!moved && Math.abs(ev.clientX - x0) < 4) return; moved = true; recompute(); }
  function up(ev){ last = ev; fin(true); }
  function kd(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); ev.preventDefault(); fin(false); } }
  document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true); document.addEventListener('keydown', kd, true);
  stopA = dragAssist(function(){ return moved ? last.clientX : null; }, function(ext){ if(ext) collect(); recompute(); });
}
function startBarDup(e, pos){
  var it = P.items[pos.i]; if(!it) return;
  var uids = (ui.sel.indexOf(it.uid) >= 0 && ui.sel.length > 1) ? ui.sel.slice() : [it.uid];
  var vr = visRows(), vIdx = {}, rk = {}, dn0 = pos.dn, x0 = e.clientX, last = e, moved = false, delta = 0, ghosts = [], stopA = null;
  vr.forEach(function(ri, ki){ vIdx[P.items[ri].uid] = ki; });
  uids.forEach(function(su){ var si = findIdx(P, su), kk = vIdx[su], q; if(si < 0 || kk === undefined) return; rk[kk] = 1; if(isGroupAt(P, si)) for(q = kk + 1; q < vr.length && P.items[vr[q]].level > P.items[si].level; q++) rk[q] = 1; });
  var rowsK = Object.keys(rk).map(Number);
  ui.dupBusy = true; placeHint('Rilascia per duplicare la barra · Esc annulla');
  function collect(){
    ghosts.forEach(function(g0){ if(g0.parentNode) g0.remove(); }); ghosts = [];
    var rows = document.querySelectorAll('#tlBody .trow');
    rowsK.forEach(function(k){
      var row = rows[k]; if(!row) return;
      Array.prototype.slice.call(row.querySelectorAll('.bx')).forEach(function(el){
        var c = el.cloneNode(true); c.removeAttribute('data-u'); c.classList.add('dupghost'); row.appendChild(c); ghosts.push(c);
      });
    });
  }
  function apply(){ var px = ui.geo.px; ghosts.forEach(function(c){ c.style.transform = c.classList.contains('ms') ? 'translate(' + (delta * px) + 'px,-50%) rotate(45deg)' : 'translateX(' + (delta * px) + 'px)'; }); }
  function recompute(){ delta = dnAtClientX(last.clientX) - dn0; apply(); }
  collect();
  function fin(ok){
    document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); document.removeEventListener('keydown', kd, true);
    if(stopA) stopA();
    dragCleanup();
    if(!moved) return;
    if(!ok || !delta){ renderTimeline(); return; }
    var added = [], d = delta, ended = null;
    var done = commit('Duplica trascinando', function(p){
      added = opDuplicate(p, uids);
      added.forEach(function(u){ var c = itemByUid2(p, u); if(c){ c.lockStart = false; c.lockEnd = false; } });
      var msg = opBarMoveMany(p, added, d, false);
      added.forEach(function(u){ var c = itemByUid2(p, u); if(c){ var en = c.end || c.start; if(en && (!ended || en > ended)) ended = en; } });
      return msg;
    });
    if(done && added.length){
      ui.sel = added.slice(); ui.anchor = added[0]; ui.cell = { uid:added[0], col:(ui.cell && ui.cell.col) || 'name' }; ui.rowSel = 'tl'; selectedHiddenFix(); render(); scrollToRow(added[0]);
      warnBeyondEnd(added.length > 1 ? 'Una barra duplicata' : 'La barra duplicata', ended);
    }
  }
  function mv(ev){ last = ev; if(!moved && Math.abs(ev.clientX - x0) < 4) return; moved = true; recompute(); }
  function up(ev){ last = ev; fin(true); }
  function kd(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); ev.preventDefault(); fin(false); } }
  document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true); document.addEventListener('keydown', kd, true);
  stopA = dragAssist(function(){ return moved ? last.clientX : null; }, function(ext){ if(ext) collect(); recompute(); });
}
function dupTarget(x, y){
  var el = document.elementFromPoint(x, y); if(!el || !el.closest) return null;
  var mt = el.closest('#tlHead .mtag'); if(mt) return { kind:'marker', el:mt };
  var ps = el.closest('#tlHead .pseg[data-p]'); if(ps) return { kind:'period', el:ps };
  if(el.closest('#tlBody') && !el.closest('.tledit')){
    var pos = tlPos({ clientX:x, clientY:y });
    if(pos && !pos.none){ var hit = tlHit(pos); if(hit === 'move' || hit === 'left' || hit === 'right') return { kind:'bar', pos:pos }; }
  }
  return null;
}
function dupRefresh(){
  if(ui.dupBusy) return;
  var on = !!(ui.ctrlDown && ui.altDown && ui.mx != null && !ui.place && !ui.edit && !document.querySelector('dialog[open]') && dupTarget(ui.mx, ui.my));
  if(on) document.body.setAttribute('data-dup', '1'); else document.body.removeAttribute('data-dup');
  if(on) placeHint('Ctrl+Alt+trascina: duplica (barra, periodo o marker)'); else if(ui.dupHint && !ui.place) placeHint('');
  ui.dupHint = on;
}
document.addEventListener('mousedown',function(e){
  if(e.button !== 0 || !e.altKey || !(e.ctrlKey || e.metaKey) || e.shiftKey || ui.place || ui.edit || ui.altBusy || ui.dupBusy) return;
  if(document.querySelector('dialog[open]')) return;
  if(e.target.closest && (e.target.closest('.tledit') || e.target.closest('.ptedit') || e.target.closest('.mtedit'))) return;
  var z = dupTarget(e.clientX, e.clientY); if(!z) return;
  e.preventDefault(); e.stopPropagation(); closePop(); eatClick();
  if(z.kind === 'marker') startMarkerDrag(e, z.el, true);
  else if(z.kind === 'period') startPeriodDrag(e, z.el, true);
  else startBarDup(e, z.pos);
}, true);
(function(){
  var cur = "url(\"data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 24 24' fill='none' stroke-linecap='round' stroke-linejoin='round'><g stroke='#fff' stroke-width='4.2'><rect x='9' y='9' width='11' height='11' rx='2'/><path d='M5 15V6a2 2 0 0 1 2-2h8'/><path d='M4 20h6M7 17v6'/></g><g stroke='#111' stroke-width='2'><rect x='9' y='9' width='11' height='11' rx='2'/><path d='M5 15V6a2 2 0 0 1 2-2h8'/><path d='M4 20h6M7 17v6'/></g></svg>") + "\") 7 20, copy";
  var st = document.createElement('style'); st.id = 'dupCss'; st.textContent = 'body[data-dup] #tlBody,body[data-dup] #tlBody *,body[data-dup] #tlHead,body[data-dup] #tlHead *{cursor:' + cur + ' !important}'; document.head.appendChild(st);
})();
function initTimelineEvents(){
  var tb = $('#tlBody'), drag = null, tmr = null, last = null;
  function cursorFor(hit){ return hit === 'draw' ? 'crosshair' : hit === 'move' ? 'grab' : (hit === 'left' || hit === 'right') ? 'ew-resize' : ''; }
  /* evidenziazione della giornata / settimana / mese sotto il cursore: celle del calendario in alto e colonna nel corpo */
  function hoverClear(){
    var o = document.querySelectorAll('#tlHead .tlc.hv'), z; for(z = 0; z < o.length; z++) o[z].classList.remove('hv');
    var c = document.querySelector('#tlCv > .hovcol'); if(c) c.style.display = 'none';
    ui.hovKey = null;
  }
  function hoverAt(e){
    if(prefs.hoverCol === false || !ui.geo){ if(ui.hovKey) hoverClear(); return; }
    var cv = $('#tlCv'); if(!cv) return;
    var x = e.clientX - cv.getBoundingClientRect().left, g = ui.geo, dn = Math.floor(x / g.px) + g.a;
    if(x < 0 || dn > g.b || dn < g.a){ if(ui.hovKey) hoverClear(); return; }
    var key = dn + '|' + g.px + '|' + P.view.scale + '|' + (P.view.hdrLevels ? JSON.stringify(P.view.hdrLevels) : '');
    if(ui.hovKey === key) return;
    ui.hovKey = key;
    var cells = document.querySelectorAll('#tlHead .tlc'), z, l, w, best = null, bw = 1e9, prev = document.querySelectorAll('#tlHead .tlc.hv');
    for(z = 0; z < prev.length; z++) prev[z].classList.remove('hv');
    for(z = 0; z < cells.length; z++){
      l = parseFloat(cells[z].style.left); w = parseFloat(cells[z].style.width);
      if(l <= x && x < l + w){ cells[z].classList.add('hv'); if(w < bw){ bw = w; best = [l, w]; } }
    }
    var hc = cv.querySelector(':scope > .hovcol');
    if(!hc){ hc = document.createElement('div'); hc.className = 'hovcol'; cv.insertBefore(hc, cv.firstChild); }
    if(best){ hc.style.display = 'block'; hc.style.left = best[0] + 'px'; hc.style.width = best[1] + 'px'; } else hc.style.display = 'none';
  }
  tb.addEventListener('mouseleave', hoverClear);
  var thead = $('#tlHead'); if(thead){ thead.addEventListener('mousemove', hoverAt); thead.addEventListener('mouseleave', hoverClear); }
  tb.addEventListener('mousemove',function(e){
    hoverAt(e);
    if(drag || e.altKey || ui.altBusy) return;
    var pos = tlPos(e), hit = pos && !pos.none ? tlHit(pos) : (pos && pos.none ? 'draw' : '');
    tb.style.cursor = cursorFor(hit);
    drawCurMove(e, hit === 'draw');
  });
  /* simbolo del tipo che si sta per disegnare: segue il puntatore (in basso a destra) sull'area vuota; i tasti 1-4 lo cambiano prima di disegnare */
  var dcEl = null, dcOn = false, dcX = 0, dcY = 0;
  var DC_SVG = {
    task:'<svg viewBox="0 0 24 24"><rect x="2" y="8" width="20" height="8" rx="3" fill="currentColor"/></svg>',
    milestone:'<svg viewBox="0 0 24 24"><path d="M12 3 21 12 12 21 3 12Z" fill="currentColor"/></svg>',
    indication:'<svg viewBox="0 0 24 24"><path d="M3 7v10M21 7v10M3 12h18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    wait:'<svg viewBox="0 0 24 24"><rect x="2.5" y="8.5" width="19" height="7" rx="2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 2.5"/></svg>'
  };
  function drawCurEl(){
    if(!dcEl){ dcEl = h('div',{ class:'drawcur', 'aria-hidden':'true' }); document.body.appendChild(dcEl); }
    return dcEl;
  }
  function drawCurPaint(){
    var el = drawCurEl(), ty = ui.drawType || 'task', pos = DRAW_TYPES.indexOf(ty) + 1;
    el.innerHTML = DC_SVG[ty] + '<i>' + pos + '</i>';
    el.setAttribute('data-type', ty); el.classList.toggle('armed', !!ui.drawType);
    var x = dcX + 16, y = dcY + 18;
    if(x + 34 > window.innerWidth) x = dcX - 34;
    if(y + 28 > window.innerHeight) y = dcY - 28;
    el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.display = dcOn ? 'flex' : 'none';
  }
  function drawCurMove(e, on){
    dcOn = !!on && !drag && !e.altKey; dcX = e.clientX; dcY = e.clientY;
    if(dcOn || dcEl) drawCurPaint();
  }
  tb.addEventListener('mouseleave',function(){ dcOn = false; if(dcEl) dcEl.style.display = 'none'; });
  document.addEventListener('keydown',function(e){
    if(!dcOn || drag || e.ctrlKey || e.altKey || e.metaKey) return;
    var t = e.target, tg = t && t.tagName;
    if(tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (t && t.isContentEditable)) return;
    var mk = /^(?:Digit|Numpad)([1-4])$/.exec(e.code || '');
    if(mk){ e.preventDefault(); ui.drawType = DRAW_TYPES[+mk[1] - 1]; drawCurPaint(); return; }
    if(e.key === 'Escape' && ui.drawType){ ui.drawType = null; drawCurPaint(); }
  });
  function curDN(){
    var cv = $('#tlCv'), g = ui.geo, r = cv.getBoundingClientRect();
    return g.a + Math.floor((last.clientX - r.left) / g.px);
  }
  function paint(){
    if(!drag) return;
    var g = ui.geo, dn = curDN(), d = dn - drag.dn0, rows = document.querySelectorAll('#tlBody .trow'), q, els, z;
    drag.delta = d;
    if(drag.kind === 'move'){
      var tk = drag.rowsK || null, nq = tk ? tk.length : drag.cnt, qi;
      for(qi = 0; qi < nq; qi++){ q = tk ? tk[qi] : drag.k + qi; els = rows[q] ? rows[q].querySelectorAll('.bx') : []; for(z = 0; z < els.length; z++) els[z].style.transform = (els[z].classList.contains('ms') ? 'translate('+(d * g.px)+'px,-50%) rotate(45deg)' : 'translateX('+(d * g.px)+'px)'); }
    } else if(drag.kind === 'left' || drag.kind === 'right'){
      var ns = drag.s0, ne = drag.e0, half = Math.floor((drag.e0 - drag.s0) / 2);
      if(last && (last.ctrlKey || last.metaKey)){   /* Ctrl: simmetrico, da entrambi i lati */
        if(drag.kind === 'left'){ var dl = Math.min(d, half); ns = drag.s0 + dl; ne = drag.e0 - dl; }
        else { var dr = Math.max(d, -half); ne = drag.e0 + dr; ns = drag.s0 - dr; }
      } else if(drag.kind === 'left') ns = Math.min(drag.s0 + d, drag.e0); else ne = Math.max(drag.e0 + d, drag.s0);
      drag.ns = ns; drag.ne = ne;
      if(!drag.el) return;
      drag.el.style.left = ((ns - g.a) * g.px)+'px'; drag.el.style.width = ((ne - ns + 1) * g.px)+'px';
      if(drag.el.classList.contains('ind') && drag.el.parentNode){   /* indicazione: etichetta e maniglie seguono l'estensione, come nelle barre */
        var ix0 = (ns - g.a) * g.px, ix1 = (ne - g.a + 1) * g.px, iw = ix1 - ix0, lbs = drag.el.parentNode.querySelectorAll('.blab[data-u="'+drag.uid+'"], .ldot[data-u="'+drag.uid+'"]'), lz, le;
        for(lz = 0; lz < lbs.length; lz++){
          le = lbs[lz];
          if(le.classList.contains('ldot')) le.style.left = (le.getAttribute('data-e') === 's' ? ix0 : ix1)+'px';
          else if(le.classList.contains('out')) le.style.left = (ix1 + 6)+'px';
          else if(le.classList.contains('inl')){ le.style.left = ix0+'px'; le.style.width = iw+'px'; }
          else le.style.left = ix0+'px';
        }
      }
      if(brkOn(g) && drag.el.classList.contains('bar') && P.items[drag.i] && P.items[drag.i].type !== 'indication') brkBuild(drag.el, ns, ne, g, (ns - g.a) * g.px, (ne - ns + 1) * g.px, 0, itemHex(P, drag.i), P.items[drag.i].progress ? Math.min(100, P.items[drag.i].progress) : 0);
    } else if(drag.kind === 'draw' || drag.kind === 'new'){
      var a1 = Math.min(drag.dn0, dn), b1 = Math.max(drag.dn0, dn), gty = drag.kind === 'new' ? (drag.type || 'task') : 'task';
      if(gty === 'milestone'){ a1 = b1 = dn; }   /* la milestone ha una sola data: quella sotto il cursore */
      drag.ns = a1; drag.ne = b1;
      if(!drag.el){ drag.el = h('div',{ class:'bx bar ghost', style:'background:'+(drag.kind === 'new' ? PALETTE.blu[0] : itemHex(P, drag.i)) }); drag.row.appendChild(drag.el); }
      drag.el.className = 'bx bar ghost' + (gty !== 'task' ? ' gt-' + gty : '');
      drag.el.style.left = ((a1 - g.a) * g.px)+'px'; drag.el.style.width = ((b1 - a1 + 1) * g.px)+'px';
      if(drag.kind === 'new'){
        if(!drag.tag){ drag.tag = h('span',{ class:'gtag' }); drag.row.appendChild(drag.tag); }
        drag.tag.textContent = DRAW_NAMES[gty] + ' · tasti 1-4';
        drag.tag.style.left = ((b1 - g.a + 1) * g.px + 8)+'px';
      }
    }
  }
  function edge(){
    if(!drag || !last) return;
    var r = tb.getBoundingClientRect(), dx = 0;
    if(last.clientX < r.left + 28) dx = -Math.ceil((r.left + 28 - last.clientX) / 3);
    else if(last.clientX > r.right - 28) dx = Math.ceil((last.clientX - (r.right - 28)) / 3);
    if(dx){
      if(drag.moved){
        var ext = false;
        if(dx > 0 && tb.scrollLeft >= Math.max(0, ui.geo.W - tb.clientWidth) - 1) ext = extWeek(1);
        else if(dx < 0 && tb.scrollLeft <= 0) ext = extWeek(-1);
        if(ext){ renderTimeline(); rebind(); }
      }
      tb.scrollLeft += dx; paint();
    }
  }
  function rebind(){   /* dopo il ridisegno dovuto all'estensione del calendario, si riagganciano gli elementi del trascinamento */
    var rows = document.querySelectorAll('#tlBody .trow');
    if(drag.kind === 'left' || drag.kind === 'right') drag.el = rows[drag.k] ? rows[drag.k].querySelector('.bar[data-u="'+drag.uid+'"], .ind[data-u="'+drag.uid+'"]') : null;
    else if(drag.kind === 'draw' || drag.kind === 'new'){ drag.row = rows[drag.k]; drag.el = null; }
  }
  function stop(){
    document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); document.removeEventListener('keydown', onKey, true);
    clearInterval(tmr); tmr = null; tb.classList.remove('tldrag'); tb.style.cursor = ''; ui.dragExt = null; if(drag && drag.kind === 'new'){ ui.drawType = null; if(dcEl) drawCurPaint(); }
  }
  function onMove(e){ last = e; hoverAt(e); if(!drag.moved && Math.abs(e.clientX - drag.x0) < 4) return; drag.moved = true; tb.classList.add('tldrag'); paint(); }
  function onKey(e){
    if(e.key === 'Escape'){ e.stopPropagation(); e.preventDefault(); stop(); drag = null; renderTimeline(); return; }
    if(drag && drag.kind === 'new'){   /* tipo dell'item scelto durante il disegno: 1 attività, 2 milestone, 3 intervallo, 4 attesa */
      var mk = /^(?:Digit|Numpad)([1-4])$/.exec(e.code || '');
      if(mk && !e.ctrlKey && !e.altKey && !e.metaKey){ e.preventDefault(); e.stopPropagation(); drag.type = DRAW_TYPES[+mk[1] - 1]; if(last) paint(); }
    }
  }
  function onCtl(e){ if(drag && drag.moved && last && (e.key === 'Control' || e.key === 'Meta')){ last = { clientX:last.clientX, clientY:last.clientY, ctrlKey:e.type === 'keydown' }; paint(); } }
  document.addEventListener('keydown', onCtl); document.addEventListener('keyup', onCtl);
  function onUp(){
    var d = drag; stop(); drag = null; if(d && !d.moved && d.multi){ setActive(d.uid, (ui.cell && ui.cell.col) || 'name', 'single', null); return; } if(!d || (!d.moved && !(d.kind === 'new' && d.type && d.ns !== undefined))){ return; }
    var u = d.uid;
    if(d.kind === 'move'){ if(d.delta) commit(d.multi ? 'Sposta barre' : 'Sposta barra', function(p){ return d.multi ? opBarMoveMany(p, d.uids, d.delta, false) : opBarMove(p, u, d.delta); }); else renderTimeline(); }
    else if(d.kind === 'left' || d.kind === 'right'){ commit('Ridimensiona barra', function(p){ return opBarRange(p, u, fromDN(d.ns), fromDN(d.ne)); }) || renderTimeline(); }
    else if(d.kind === 'new'){
      var nu = null, dty = d.type || 'task', okn = commit(dty === 'task' ? 'Nuova barra' : 'Nuovo item (' + DRAW_NAMES[dty].toLowerCase() + ')', function(p){ var c = opInsert(p, null, 'end'); nu = c.uid; if(dty !== 'task') setField(p, c.uid, 'type', dty); if(dty === 'milestone') return setSchedule(p, p.items[findIdx(p, c.uid)], 'start', fromDN(d.ns)); return opBarRange(p, c.uid, fromDN(d.ns), fromDN(d.ne)); });
      if(okn && nu){ ui.sel = [nu]; ui.anchor = nu; ui.cell = { uid:nu, col:'name' }; selectedHiddenFix(); render(); scrollToRow(nu); startEdit(nu, 'name', { fresh:true }); } else renderTimeline();
    }
    else if(d.kind === 'draw'){
      var it = P.items[d.i], okd;
      if(it.type === 'milestone') okd = commit('Imposta data', function(p){ return setSchedule(p, p.items[findIdx(p, u)], 'start', fromDN(d.ns)); });
      else okd = commit('Disegna barra', function(p){ return opBarRange(p, u, fromDN(d.ns), fromDN(d.ne)); });
      var itd = okd ? itemByUid(u) : null;
      if(itd && !itd.name){   /* riga senza nome: si può digitare subito; Esc annulla, un nuovo disegno o un clic altrove conferma */
        ui.sel = [u]; ui.anchor = u; ui.cell = { uid:u, col:'name' }; selectedHiddenFix(); render(); startEdit(u, 'name', { fresh:true });
      }
    }
  }
  tb.addEventListener('mousedown',function(e){
    if(e.button !== 0 || drag) return;
    if(e.target.closest && e.target.closest('.tledit')) return;
    var pos = tlPos(e); if(!pos) return;
    if(pos.none){
      deselectAll();
      if(pos.row){ drag = { kind:'new', row:pos.row, k:pos.k, dn0:pos.dn, x0:e.clientX, moved:false }; if(ui.drawType) drag.type = ui.drawType; last = e; e.preventDefault(); dcOn = false; if(dcEl) dcEl.style.display = 'none'; if(drag.type) paint(); document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp); document.addEventListener('keydown', onKey, true); tmr = setInterval(edge, 30); }
      return;
    }
    var it = P.items[pos.i], hit = tlHit(pos);
    if(ui.edit) endEdit('stay', true);
    var ctrlEdge = (e.ctrlKey || e.metaKey) && !e.shiftKey && (hit === 'left' || hit === 'right');
    var prevSel = ui.sel.slice();
    var multi = hit === 'move' && !e.shiftKey && !e.ctrlKey && !e.metaKey && ui.sel.length > 1 && ui.sel.indexOf(it.uid) >= 0;   /* barra già nella selezione: si trascinano tutte */
    if(!multi) setActive(it.uid, (ui.cell && ui.cell.col) || 'name', e.shiftKey ? 'range' : ctrlEdge ? 'single' : (e.ctrlKey || e.metaKey) ? 'toggle' : 'single', e);
    ui.rowSel = 'tl'; refreshSel();
    if(!e.shiftKey && (e.ctrlKey || e.metaKey) && hit === 'move'){ startTlReorder(e, it.uid, prevSel); return; }
    if(e.shiftKey || ((e.ctrlKey || e.metaKey) && hit !== 'left' && hit !== 'right')) return;
    var g = ui.geo, vr = visRows(), cnt = 1, q;
    if(hit === 'move' || hit === 'left' || hit === 'right'){
      if(isGroupAt(P, pos.i)) for(q = pos.k + 1; q < vr.length && P.items[vr[q]].level > it.level; q++) cnt++;
      var bar = pos.row.querySelector('.bar[data-u="'+it.uid+'"], .ind[data-u="'+it.uid+'"]');
      drag = { kind:hit, uid:it.uid, i:pos.i, k:pos.k, cnt:cnt, dn0:pos.dn, x0:e.clientX, s0:it.start ? toDN(it.start) : null, e0:it.end ? toDN(it.end) : null, el:bar, moved:false, delta:0 };
      if(multi){
        var vIdx = {}, rk = {}, qq;
        vr.forEach(function(ri, ki){ vIdx[P.items[ri].uid] = ki; });
        ui.sel.forEach(function(su){ var si = findIdx(P, su), kk = vIdx[su]; if(si < 0 || kk === undefined) return; rk[kk] = 1; if(isGroupAt(P, si)) for(qq = kk + 1; qq < vr.length && P.items[vr[qq]].level > P.items[si].level; qq++) rk[qq] = 1; });
        drag.multi = true; drag.uids = ui.sel.slice(); drag.rowsK = Object.keys(rk).map(Number);
      }
    } else if(hit === 'draw'){
      drag = { kind:'draw', uid:it.uid, i:pos.i, k:pos.k, row:pos.row, dn0:pos.dn, x0:e.clientX, moved:false };
    } else return;
    last = e; e.preventDefault();
    document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp); document.addEventListener('keydown', onKey, true);
    tmr = setInterval(edge, 30);
  });
  tb.addEventListener('dblclick',function(e){
    if(e.target.closest && e.target.closest('.tledit')) return;
    var pos = tlPos(e); if(!pos || pos.none) return;
    var hit = tlHit(pos), onLab = false, labs = pos.row.querySelectorAll('.blab,.alab'), q, r;
    for(q = 0; q < labs.length; q++){ r = labs[q].getBoundingClientRect(); if(e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) onLab = true; }
    if(hit === 'move' || onLab) tlEditLabel(pos);
  });
  tb.addEventListener('mousedown',function(e){
    if(e.button !== 1) return;
    e.preventDefault(); var x0 = e.clientX, y0 = e.clientY, sl = tb.scrollLeft, st = tb.scrollTop;
    tb.classList.add('panning');
    function mv(ev){ tb.scrollLeft = sl - (ev.clientX - x0); tb.scrollTop = st - (ev.clientY - y0); }
    function up(){ document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); tb.classList.remove('panning'); }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  });
  tb.addEventListener('auxclick',function(e){ if(e.button === 1) e.preventDefault(); });
  var thd = $('#tlHead'), mkd = null;
  thd.addEventListener('mousedown',function(e){
    var seg = e.target.closest && e.target.closest('.pseg[data-p]'); if(!seg || e.button !== 0) return;
    e.preventDefault(); startPeriodDrag(e, seg, false);
  });
  thd.addEventListener('click',function(e){ var ps = e.target.closest && e.target.closest('.pseg[data-p]'); if(ps){ if(ui.pgMoved){ ui.pgMoved = false; return; } openPeriods(ps, ps.getAttribute('data-p')); return; } var mt = e.target.closest && e.target.closest('.mtag'); if(!mt) return; if(ui.mkMoved){ ui.mkMoved = false; return; } openMarkers(mt, mt.getAttribute('data-m')); });
  thd.addEventListener('mousedown',function(e){
    var mt = e.target.closest && e.target.closest('.mtag'); if(!mt || e.button !== 0 || !mt.classList.contains('dg')) return;
    e.preventDefault(); startMarkerDrag(e, mt, false);
  });
  thd.addEventListener('dblclick',function(e){
    var ps = e.target.closest && e.target.closest('.pseg[data-p]');
    if(ps){ var pr = P.periods.filter(function(z){ return z.uid === ps.getAttribute('data-p'); })[0]; if(pr){ closePop(); periodEdit(ps, pr); } return; }
    var mt = e.target.closest && e.target.closest('.mtag'); if(!mt) return;
    var m = P.markers.filter(function(z){ return z.uid === mt.getAttribute('data-m'); })[0];
    if(!m || m.kind !== 'custom'){ toast('Solo i marker personali si possono rinominare.', 2200); return; }
    closePop(); mkEdit(mt, m);
  });
  function dayAt(e, el){ var r = el.getBoundingClientRect(), x = e.clientX - r.left + $('#tlBody').scrollLeft; return ui.geo.a + Math.floor(x / ui.geo.px); }
  thd.addEventListener('contextmenu',function(e){
    var ps = e.target.closest && e.target.closest('.pseg[data-p]');
    if(ps){ e.preventDefault(); e.stopPropagation(); var pr = P.periods.filter(function(z){ return z.uid === ps.getAttribute('data-p'); })[0]; if(pr) periodMenu(e.clientX, e.clientY, pr, ps); return; }
    if(e.target.closest && e.target.closest('.pbnd')){ e.preventDefault(); e.stopPropagation(); var dn0 = dayAt(e, thd); openMenuAt(e.clientX, e.clientY, [{ label:'Aggiungi periodo qui', fn:function(){ addPeriodAt(dn0); } }, { label:'Modifica i periodi…', fn:function(){ openPeriods($('#tlCmds [data-act="band"]'), null); } }]); return; }
    if(!e.target.closest || !e.target.closest('.tlc.c1')) return;
    e.preventDefault(); dayMenu(e.clientX, e.clientY, dayAt(e, thd));
  });
  tb.addEventListener('contextmenu',function(e){
    if(e.target.closest && e.target.closest('.tledit')) return;
    var pos = tlPos(e);
    e.preventDefault();
    if(pos && !pos.none){
      var it = P.items[pos.i], hit = tlHit(pos);
      if(e.target.closest('.bx') || hit === 'move' || hit === 'left' || hit === 'right'){
        if(ui.sel.indexOf(it.uid) < 0) setActive(it.uid, 'name', 'single');
        ui.ctxDN = pos.dn; var ent2 = rowMenuEntries(); ui.ctxDN = null;
        openMenuAt(e.clientX, e.clientY, ent2); return;
      }
    }
    dayMenu(e.clientX, e.clientY, dayAt(e, tb));
  });
  thd.addEventListener('contextmenu',function(e){
    var mt = e.target.closest && e.target.closest('.mtag'); if(!mt) return;
    e.preventDefault(); e.stopPropagation();
    var m = P.markers.filter(function(z){ return z.uid === mt.getAttribute('data-m'); })[0]; if(!m) return;
    var r = mt.getBoundingClientRect();
    openMenuAt(e.clientX, e.clientY, [
      { label:m.name, disabled:true },
      { sep:true },
      { label:'Modifica…', fn:function(){ openMarkers(mt, m.uid); } },
      { label:'Duplica', disabled:m.kind !== 'custom', fn:function(){ markerDuplicate(m.uid); } },
      { label:'Cambia colore…', fn:function(){ colorPicker({ getBoundingClientRect:function(){ return r; }, isConnected:true }, { title:'Colore del marker', cur:m.color, onPick:function(cv){ commit('Cambia colore del marker', function(p){ var q = p.markers.filter(function(z){ return z.uid === m.uid; })[0]; if(q && cv) q.color = { c:cv.c, v:cv.v }; }); } }); } },
      { label:'Elimina', disabled:m.kind !== 'custom', fn:function(){ commit('Elimina marker', function(p){ p.markers = p.markers.filter(function(z){ return z.uid !== m.uid; }); }); } }
    ]);
  });
  tb.addEventListener('scroll', tlSync);
  /* barra di scorrimento e zoom */
  var track = $('#zbTrack'), th = $('#zbThumb'), zd = null;
  function zdown(e, mode){
    e.preventDefault(); e.stopPropagation();
    var body = $('#tlBody'), g = ui.geo;
    zd = { mode:mode, x0:e.clientX, sl:body.scrollLeft, g:g, tw:track.getBoundingClientRect().width };
    th.setPointerCapture && th.setPointerCapture(e.pointerId);
  }
  th.addEventListener('pointerdown',function(e){ zdown(e, e.target.closest('.zh') ? (e.target.closest('.zh').classList.contains('zl') ? 'l' : 'r') : 'move'); });
  th.addEventListener('pointermove',function(e){
    if(!zd) return;
    var body = $('#tlBody'), g = zd.g, dx = e.clientX - zd.x0, W = g.W, cw = g.cw, f0 = zd.sl / W, f1 = (zd.sl + cw) / W, df = dx / zd.tw;
    if(zd.mode === 'move'){ body.scrollLeft = Math.max(0, Math.min(W - cw, zd.sl + df * W)); return; }
    var nl = f0, nr = f1;
    if(e.ctrlKey || e.metaKey){   /* Ctrl: simmetrico, la maniglia opposta si muove in senso contrario */
      var sh = zd.mode === 'l' ? df : -df;
      sh = Math.max(-Math.min(f0, 1 - f1), Math.min((f1 - f0 - 0.001) / 2, sh));
      nl = f0 + sh; nr = f1 - sh;
    } else if(zd.mode === 'l') nl = Math.max(0, Math.min(f1 - 0.001, f0 + df)); else nr = Math.min(1, Math.max(f0 + 0.001, f1 + df));
    var days = (nr - nl) * g.n, npx = Math.min(g.pxMax, Math.max(g.pxMin, g.cw / days));
    ui.px = npx; ui.tlForceSL = nl * g.n * npx;
    if(!zd.raf){ var zq = zd; zq.raf = requestAnimationFrame(function(){ zq.raf = 0; renderTimeline(); }); }   /* il rilascio può azzerare zd prima del fotogramma: si usa il riferimento locale */
  });
  function zup(){ if(zd){ zd = null; } }
  th.addEventListener('pointerup', zup); th.addEventListener('pointercancel', zup);
  var zbar = track.parentNode; if(zbar) zbar.addEventListener('dblclick', function(e){ e.preventDefault(); tlFitAll(); });
  track.addEventListener('pointerdown',function(e){
    if(e.target !== track) return;
    var body = $('#tlBody'), g = ui.geo, r = track.getBoundingClientRect(), f = (e.clientX - r.left) / r.width;
    body.scrollLeft = Math.max(0, Math.min(g.W - g.cw, f * g.W - g.cw / 2));
  });
}

