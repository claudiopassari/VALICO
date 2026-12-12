function periodLayout(ents){
  var arr = ents.slice().sort(function(x, y){ return x.pref - y.pref || x.idx - y.idx; }), lanes = [], used = [], rank = {};
  arr.forEach(function(e){
    var L = Math.max(0, Math.floor(e.pref)), q, clash;
    for(;;){
      clash = false; var ls = lanes[L] || [];
      for(q = 0; q < ls.length; q++) if(ls[q].a <= e.b && ls[q].b >= e.a){ clash = true; break; }
      if(!clash) break; L++;
    }
    (lanes[L] = lanes[L] || []).push(e); e.L = L;
  });
  arr.forEach(function(e){ if(used.indexOf(e.L) < 0) used.push(e.L); });
  used.sort(function(x, y){ return x - y; }); used.forEach(function(l, i){ rank[l] = i; });
  arr.forEach(function(e){ e.lane = Math.min(PB_MAXROWS - 1, rank[e.L]); });
  return Math.max(1, Math.min(PB_MAXROWS, used.length));
}
function periodLanes(list){   /* { map: uid → riga, rows: numero di righe } sui dati salvati (senza trascinamento in corso) */
  var save = ui.pgDrag; ui.pgDrag = null;
  var ents = periodEntries(list), rows = periodLayout(ents), map = {};
  ui.pgDrag = save;
  ents.forEach(function(e){ map[e.pr.uid] = e.lane; });
  return { map:map, rows:rows };
}
function periodSetLane(p, uid_, target){   /* porta il periodo alla riga indicata e riscrive le righe di tutti con numeri interi */
  var cur = periodLanes(p.periods).map[uid_];
  if(cur === undefined || target === cur) return;
  p.periods.forEach(function(q){ if(q.uid === uid_) q.lane = target < cur ? target - 0.5 : target + 0.5; });
  var res = periodLanes(p.periods);
  p.periods.forEach(function(q){ if(res.map[q.uid] !== undefined) q.lane = res.map[q.uid]; });
}
function tlBand(g, mkl){
  if(P.view.periodBand === false) return '';
  var out = '', ar = P.view.activeProj !== false ? activeRange() : null, gh = PALETTE.verde[1];
  var ents = periodEntries(P.periods), rows = periodLayout(ents);
  document.documentElement.style.setProperty('--pbr', String(rows));
  if(ar) out += '<div class="pseg act" title="Progetto attivo: '+fmtISO(fromDN(ar[0]))+' – '+fmtISO(fromDN(ar[1]))+'" style="left:'+((ar[0]-g.a)*g.px)+'px;width:'+((ar[1]-ar[0]+1)*g.px)+'px;background:'+gh+'55;box-shadow:inset 0 -2px 0 '+gh+';color:var(--text)">'+(((ar[1]-ar[0]+1)*g.px) > 60 ? 'Progetto' : '')+'</div>';
  ents.forEach(function(e){
    var pr = e.pr, a = e.a, b = e.b, hx = periodHex(pr);
    if(b < g.a || a > g.b) return;
    var pos = 'left:'+((a-g.a)*g.px)+'px;width:'+((b-a+1)*g.px)+'px;top:calc(17px*var(--k)*'+e.lane+');background:'+hx+';color:'+inkFor(hx);
    if(e.ghost){ out += '<div class="pseg ghost" style="'+pos+'">'+escH(pr.name)+'</div>'; return; }
    out += '<div class="pseg" data-p="'+pr.uid+'" data-lane="'+e.lane+'" title="'+escH(pr.name)+' · '+fmtISO(fromDN(a))+' – '+fmtISO(fromDN(b))+' · trascina per spostare (anche in verticale), bordi per ridimensionare" style="'+pos+'"><i class="pe l"></i><i class="pe r"></i>'+escH(pr.name)+'</div>';
  });
  return '<div class="pbnd" style="bottom:calc(var(--tlr)*'+mkl+')">'+out+'</div>';
}
function tlDnToX(g, dn){ return (dn - g.a) * g.px; }
function renderTimeline(){ ui.hovKey = null;
  var body = $('#tlBody'); if(!body) return;
  var g = tlGeom(), vr = visRows(), items = P.items, n = Math.max(vr.length + 1, 28), k, i;
  var oldSL = body.scrollLeft, oldST = body.scrollTop, hasD = P.items.some(function(x){ return !!x.start; });
  if(ui.tlA !== undefined && ui.tlA !== null && ui.tlA !== g.a && ui.tlPx) oldSL += (ui.tlA - g.a) * ui.tlPx;
  if(ui.tlForceSL !== undefined && ui.tlForceSL !== null){ oldSL = ui.tlForceSL; ui.tlForceSL = null; }
  else if(!ui.tlInit){
    var td = todayDN(); ui.tlInit = true;
    if(td === null) td = g.mn !== undefined && g.mn !== null ? g.mn : g.a;
    oldSL = (td >= g.a && td <= g.b) ? (td - g.a) * g.px + g.px / 2 - g.cw / 2 : 0;
  }
  else if(ui.tlHadDates === false && hasD){   /* primo blocco del progetto: a circa un quarto della schermata, con spazio a destra per proseguire */
    oldSL = Math.max(0, (g.mn - g.a) * g.px - g.cw / 4);
  }
  ui.tlHadDates = hasD;
  ui.geo = g; ui.tlA = g.a; ui.tlPx = g.px;
  if(P.view.breakNW){ var bok = g.px >= BRK_MIN; if(ui.brkPrev === true && !bok) toast('Zoom troppo ridotto: le barre non vengono interrotte nei giorni non lavorativi. Ingrandisci per vederle a blocchi.'); ui.brkPrev = bok; } else ui.brkPrev = null;
  var cv = h('div',{ class:'tcv', id:'tlCv', style:'width:'+g.W+'px' });
  document.documentElement.classList.toggle('hasband', P.view.periodBand !== false);
  ui.crit = P.view.showCritical ? criticalSet(P) : null;
  if(P.view.periodBand !== false && P.view.periodTint !== false) periodEntries(P.periods).slice().reverse().forEach(function(e){   /* priorità = ordine dell'elenco: il primo periodo si dipinge per ultimo e prevale nella colorazione */
    var pr = e.pr; if(e.ghost || pr.tint === false) return;
    var a = e.a, b = e.b; if(b < g.a || a > g.b) return;
    cv.appendChild(h('div',{ class:'tper', 'data-p':pr.uid, style:'left:'+((a-g.a)*g.px)+'px;width:'+((b-a+1)*g.px)+'px;background:'+periodHex(pr)+'1f' }));
  });
  var selSet = {}; ui.sel.forEach(function(u){ selSet[u] = true; });
  { var prb = document.createElement('div'); prb.style.cssText = 'position:absolute;visibility:hidden;width:1px;height:var(--row-h)'; document.body.appendChild(prb); ui.rh = prb.getBoundingClientRect().height || 32; prb.remove(); }
  ui.frames = tlFrames(vr, g);
  for(k = 0; k < n; k++){
    var row = h('div',{ class:'trow'+(k >= vr.length ? ' emp' : (P.items[vr[k]] && P.items[vr[k]].hidden ? ' hid' : (P.items[vr[k]] && hidAnc(P, vr[k]) ? ' hidp' : ''))), 'data-k':String(k) });
    if(k < vr.length){
      i = vr[k]; row.setAttribute('data-u', items[i].uid);
      if(selSet[items[i].uid]) row.classList.add('sel');
      tlBars(row, i, k, vr, g);
    }
    cv.appendChild(row);
  }
  /* griglia: linee verticali e giorni non lavorativi */
  var grid = h('div',{ class:'tgrid' }), lines = [], sizes = [];
  if(g.px >= 14){ lines.push('linear-gradient(to right,var(--vl) 1px,transparent 1px)'); sizes.push(g.px+'px 100%'); }
  if(g.px >= 2.2){ lines.push('linear-gradient(to right,var(--vl2) 1px,transparent 1px)'); sizes.push((7*g.px)+'px 100%'); }
  if(lines.length){ grid.style.backgroundImage = lines.reverse().join(','); grid.style.backgroundSize = sizes.reverse().join(','); }
  if(g.px >= 2){
    var d, run = null, cal = P.calendar;
    for(d = g.a; d <= g.b + 1; d++){
      var nw = d <= g.b && !isWork(cal, d);
      if(nw && run === null) run = d;
      if(!nw && run !== null){ grid.appendChild(h('div',{ class:'tnw', style:'left:'+((run-g.a)*g.px)+'px;width:'+((d-run)*g.px)+'px' })); run = null; }
    }
  }
  if(g.px >= 2 && P.view.holColor !== false && P.calendar.country === 'IT'){
    for(d = g.a; d <= g.b; d++){ if(isHoliday(P.calendar, d)) grid.appendChild(h('div',{ class:'thol', style:'left:'+((d-g.a)*g.px)+'px;width:'+g.px+'px' })); }
  }
  if(g.px >= 2.2){   /* inizio dei mesi: linea più marcata */
    var dm = new Date(g.a * DAYMS), ym = dm.getUTCFullYear(), mm = dm.getUTCMonth() + 1, dn1;
    while((dn1 = Math.round(Date.UTC(ym, mm, 1) / DAYMS)) <= g.b){ grid.appendChild(h('div',{ class:'tvm', style:'left:'+((dn1-g.a)*g.px)+'px' })); mm++; if(mm > 11){ mm = 0; ym++; } }
  }
  cv.appendChild(grid);
  /* marker: linee nel corpo, etichette in una fascia dedicata sotto i giorni */
  var tciH = todayColInfo(g);
  if(tciH) grid.appendChild(h('div',{ class:'ttod', style:'left:'+((tciH.dn - g.a) * g.px)+'px;width:'+g.px+'px;background:color-mix(in srgb,'+tciH.c+' 30%,transparent);box-shadow:inset 1px 0 0 color-mix(in srgb,'+tciH.c+' 60%,transparent),inset -1px 0 0 color-mix(in srgb,'+tciH.c+' 60%,transparent)' }));
  var tags = '', ex = { mn:g.mn, mx:g.mx }, ents = [], kk = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1, nl = 0;
  var dr = ui.mkDrag;
  (P.markers || []).forEach(function(m){
    if(m.hidden || P.view.markersOff) return;
    var c = colorOf(m.color) || PALETTE.blu[1], ds = mkDate(m, P, ex); if(!ds) return;
    var d1 = toDN(ds); if(isNaN(d1)) return;
    var d2 = m.dateEnd ? toDN(m.dateEnd) : null, x1, x2, off = (dr && dr.uid === m.uid) ? dr.delta : 0;
    d1 += off; if(d2 !== null && !isNaN(d2)) d2 += off;
    var lx = null, showLn = true;
    if(m.kind === 'end' && !(virtOn() && m.date)){ x1 = (d1 - g.a + 1) * g.px; }
    else x1 = (d1 - g.a) * g.px;
    if(d1 < g.a - 1 || d1 > g.b + 1) return;
    var mu = ' data-m="'+m.uid+'"';
    if(d2 !== null && !isNaN(d2) && d2 >= d1){
      x2 = (d2 - g.a + 1) * g.px;
      cv.appendChild(h('div',{ class:'tmb', 'data-m':m.uid, style:'left:'+x1+'px;width:'+(x2-x1)+'px;background:'+c+'22' }));
      cv.appendChild(h('div',{ class:'tml', 'data-m':m.uid, 'data-e':'1', style:'left:'+x2+'px;background:'+c }));
    }
    if(showLn) cv.appendChild(h('div',{ class:'tml', 'data-m':m.uid, style:'left:'+(lx !== null ? lx : x1)+'px;background:'+c }));
    var nm = String(m.name), tw = Math.min(140, textW(nm, 9.5 * kk, true) + 14);
    ents.push({ m:m, c:c, x1:x1, lo:x1 - tw / 2 - 3, hi:x1 + tw / 2 + 3, nm:nm, lane:0 });
  });
  ents.forEach(function(e, i){   /* priorità = ordine dell'elenco: chi viene prima occupa la corsia più bassa */
    var ln = 0, q, clash;
    for(; ln < 3; ln++){
      clash = false;
      for(q = 0; q < i; q++) if(ents[q].lane === ln && ents[q].lo < e.hi && ents[q].hi > e.lo){ clash = true; break; }
      if(!clash) break;
    }
    e.lane = ln; if(ln + 1 > nl) nl = ln + 1;
  });
  document.documentElement.style.setProperty('--mkl', String(nl));
  ents.forEach(function(e){
    var m = e.m, dg = mkCanDrag(m, P), tp = (m.kind === 'start' || m.kind === 'end') ? (virtOn() ? '' : !seManual(P, m.kind) ? 'Imposta «Manuale» nel Calendario per spostare questa data' : seLocked(P, m.kind) ? 'Data bloccata: sbloccala nel Calendario per spostarla' : 'Trascina per spostare la data (Calendario: modalità Manuale)') : '';
    tags += '<span class="mtag'+(dg ? ' dg' : '')+'"'+(tp ? ' data-tip="'+tp+'"' : '')+' data-m="'+m.uid+'" data-k="'+m.kind+'" style="left:'+e.x1+'px;bottom:calc(var(--tlr)*'+e.lane+' + 1px);background:'+e.c+';color:'+inkFor(e.c)+'">'+e.nm.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</span>';
  });
  if(nl) tags = '<div class="mstrip" style="height:calc(var(--tlr)*'+nl+')"></div>'+tags;
  var tdv = todayDN();
  if(P.view.dimPast && tdv !== null){ var tw = (tdv - g.a) * g.px; if(tw > 0) cv.appendChild(h('div',{ class:'tveil', style:'width:'+Math.min(tw, g.W)+'px' })); }
  body.textContent = ''; body.appendChild(cv);
  var cnt = tlBuildHeader(g);
  tlDeps(g);
  var inn = $('#tlIn'); if(inn && tags) inn.insertAdjacentHTML('beforeend', tags);
  body.scrollLeft = Math.max(0, Math.min(oldSL, g.W - g.cw)); body.scrollTop = oldST;
  tlSync();
}
var GSC = ['#4c9aff', '#34c27a', '#e8a317'];
/* scadenza: giorni di calendario di superamento (0 = rispettata o assente) e segno sulla timeline */
function dlLate(it){
  if(!it.deadline || it.type === 'indication') return 0;
  var e = it.end || it.start; if(!e) return 0;
  var d = toDN(it.deadline), f = toDN(e); return !isNaN(d) && !isNaN(f) && f > d ? f - d : 0;
}
function dlMark(row, it, g){
  if(!it.deadline || P.view.showDeadlines === false) return;
  var d = toDN(it.deadline); if(isNaN(d)) return;
  row.appendChild(h('span',{ class:'dlm'+(dlLate(it) > 0 ? ' late' : ''), 'data-dl':it.uid, style:'left:'+((d - g.a + 1) * g.px)+'px' }));
}
function blLine(row, it, g){
  var bl = activeBaselineObj(); if(!bl || P.view.showBaseline === false) return;
  var e0 = bl.d[it.uid]; if(!e0 || !e0.s) return;
  var a = toDN(e0.s), b = e0.e ? toDN(e0.e) : a;
  if(it.type === 'milestone') row.appendChild(h('div',{ class:'blln tk', 'data-bl':'1', style:'left:'+((a - g.a) * g.px + g.px / 2)+'px' }));
  else row.appendChild(h('div',{ class:'blln', 'data-bl':'1', style:'left:'+((a - g.a) * g.px)+'px;width:'+Math.max(3, (b - a + 1) * g.px)+'px' }));
}
/* riquadro (area con linee verticali) del gruppo che racchiude ciascuna riga: le barre dei figli si fermano sul bordo interno delle linee */
function tlFrames(vr, g){
  var out = new Array(vr.length), st = [], ext = P.view.groupMode === 'extended', on = prefs.gFrame !== 'none' || prefs.gPar !== 'none', k, q, cnt;
  for(k = 0; k < vr.length; k++){
    while(st.length && st[st.length - 1].end < k) st.pop();
    out[k] = st.length ? st[st.length - 1] : null;
    var i = vr[k], it = P.items[i];
    if(!on || ext || !isGroupAt(P, i) || it.level > 3 || it.collapsed || !it.start || !it.end) continue;
    for(cnt = 1, q = k + 1; q < vr.length && P.items[vr[q]].level > it.level; q++) cnt++;
    if(cnt < 2) continue;
    var x0 = (toDN(it.start) - g.a) * g.px, x1 = (toDN(it.end) - g.a + 1) * g.px, w = Math.max(x1 - x0, 3), pitch = Math.min(9, Math.floor(g.px / 2)), off = pitch >= 2 ? (it.level - 1) * pitch : 0;
    if(off * 2 > w / 3) off = 0;
    var lw = prefs.gFrame !== 'none' ? (it.level === 1 ? 2 : 1.5) : 0, pw = prefs.gPar !== 'none' ? (it.level === 1 ? 5 : 4) : 0;   /* spessore del riquadro e della parentesi */
    st.push({ end:k + cnt - 1, L:x0 + off + Math.max(lw, pw), R:x0 + off + (w - 2 * off) - lw, lvl:it.level, bw:lw });
  }
  return out;
}
function frameClamp(fr, x0, x1, ex){   /* [x0, x1] ristretto all'interno del riquadro (con l'eventuale margine ex per gli angoli); invariato se ne uscirebbe un tratto illeggibile */
  if(!fr) return [x0, x1];
  ex = ex || 0;
  var a = Math.max(x0, fr.L + ex), b = Math.min(x1, fr.R - ex);
  return b - a >= 3 ? [a, b] : [x0, x1];
}
var GVS = 3, GCORNER = 9;   /* scostamento verticale tra riquadri annidati e raggio degli angoli: devono coincidere con --gvs e con il border-radius CSS */
/* ultima riga di un riquadro: le barre non devono toccare il bordo inferiore né gli angoli arrotondati. Restituisce { sh: riduzione in px dell'altezza, ex: margine laterale in px, half: semidiagonale massima delle milestone } */
function frameFit(fr, k){
  var rh = ui.rh || 32, mb = rh * 0.19, hd = rh * 0.311;
  if(!fr || fr.end !== k) return { sh:0, ex:0, half:hd };
  var b = 2 + GVS * (fr.lvl - 1), need = b + fr.bw + 1, sh = Math.max(0, need - mb), ex = 0, d, t, q;
  sh = Math.min(sh, rh * 0.62 * 0.4);
  if((prefs.gFrame || 'round') === 'round'){
    d = mb + sh - b;
    if(d < GCORNER){ t = GCORNER - d; q = Math.pow(GCORNER - fr.bw - 0.5, 2) - t * t; ex = Math.max(0, GCORNER - (q > 0 ? Math.sqrt(q) : 0) - fr.bw); }
  }
  return { sh:sh, ex:ex, half:Math.max(rh * 0.18, rh / 2 - need) };
}
var BRK_MIN = 5;   /* px per giorno sotto i quali l'interruzione visiva delle barre è sospesa */
function brkOn(g){ return !!P.view.breakNW && !!g && g.px >= BRK_MIN; }
/* segmenti lavorativi di [s,e] in coordinate relative alla barra che va da left a left+wid; null se non c'è nulla da interrompere */
function brkSegs(s, e, g, left, wid, ei){
  var cal = P.calendar, out = [], d = s, ra = null, gap = false, a, b, l, r;
  function close(rb){
    l = (ra - g.a) * g.px; r = (rb + 1 - g.a) * g.px - (rb === e ? ei : 0);
    a = Math.max(l, left); b = Math.min(r, left + wid);
    if(b - a > 0.5) out.push([a - left, b - a]);
  }
  for(d = s; d <= e; d++){
    if(isWork(cal, d)){ if(ra === null) ra = d; }
    else { gap = true; if(ra !== null){ close(d - 1); ra = null; } }
  }
  if(ra !== null) close(e);
  return gap && out.length ? out : null;
}
function brkBuild(bar, s, e, g, left, wid, ei, col, prog){
  var old = bar.querySelectorAll('.bseg'), z, sg, el, pw;
  for(z = old.length - 1; z >= 0; z--) old[z].remove();
  sg = brkSegs(s, e, g, left, wid, ei);
  bar.classList.toggle('brk', !!sg);
  if(!sg){ bar.style.background = col; return null; }
  bar.style.background = '';
  for(z = 0; z < sg.length; z++){
    el = h('i',{ class:'bseg', style:'left:'+sg[z][0]+'px;width:'+sg[z][1]+'px;background:'+col });
    if(prog){ pw = Math.max(0, Math.min(sg[z][1], wid * prog / 100 - sg[z][0])); if(pw > 0) el.appendChild(h('i',{ class:'bp', style:'width:'+pw+'px' })); }
    bar.insertBefore(el, bar.firstChild);
  }
  return sg;
}
function tlBars(row, i, k, vr, g){
  dlMark(row, P.items[i], g);
  var it = P.items[i], s = it.start ? toDN(it.start) : null, e = it.end ? toDN(it.end) : null, grp = isGroupAt(P, i), ms = it.type === 'milestone', fs = 12 * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1);
  if(s === null) return;
  if(!ms && e === null) return;
  if(!ms && P.view.barsOff) return;   /* barre nascoste (solo vista): restano milestone, marker e periodi */
  if(ms) e = s;
  var x0 = (s - g.a) * g.px, x1 = (e - g.a + 1) * g.px, w = Math.max(x1 - x0, 3), ei = (prefs.barGap !== false && g.px >= 10) ? Math.min(3, Math.max(1.5, g.px * 0.08)) : 0, bw = Math.max(w - ei, 3), col = itemHex(P, i), ink = inkFor(col), u = it.uid;
  var text = it.barLabel || it.name || '';
  var extended = P.view.groupMode === 'extended';
  var cr = ui.crit && ui.crit.uids[u] ? ' crit' : '', lk = P.view.showLocks !== false;
  function lkm(x){ row.appendChild(h('span',{ class:'lkd', style:'left:'+x+'px' })); }
  if(ms){
    var cx = x0 + g.px / 2, fit = frameFit(ui.frames && ui.frames[k], k), fm = ui.frames && ui.frames[k], rhh = ui.rh || 32, hs = Math.min(rhh * 0.311, fit.half), msz = hs / 0.7071;
    if(fm){ if(fm.R - fm.L >= 2 * hs + 1) cx = Math.min(Math.max(cx, fm.L + hs + 0.5), fm.R - hs - 0.5); else cx = (fm.L + fm.R) / 2; }
    if(lk && it.lockStart) lkm(cx);
    row.appendChild(h('div',{ class:'bx ms'+cr, 'data-u':u, style:'left:'+cx+'px;'+(msz < rhh * 0.44 - 0.3 ? 'width:'+msz+'px;height:'+msz+'px;margin-left:'+(-msz / 2)+'px;margin-top:'+(-msz / 2)+'px;' : '')+'background:'+col+(itemColorCV(P, i).c === 'bianco' ? ';box-shadow:inset 0 0 0 1px rgba(0,0,0,.4)' : itemColorCV(P, i).c === 'nero' ? ';box-shadow:inset 0 0 0 1px rgba(255,255,255,.45)' : '') }));
    blLine(row, it, g);
    if(text) row.appendChild(h('span',{ class:'bx blab out', 'data-u':u, style:'left:'+(cx + 14)+'px', text:text }));
    row.appendChild(h('span',{ class:'ldot', 'data-u':u, 'data-e':'s', style:'left:'+(cx - 12)+'px' })); row.appendChild(h('span',{ class:'ldot', 'data-u':u, 'data-e':'e', style:'left:'+(cx + 12)+'px' }));
    return;
  }
  if(grp){
    var cnt = 1, q;
    for(q = k + 1; q < vr.length && P.items[vr[q]].level > it.level; q++) cnt++;
    if(!extended && it.level <= 3 && !it.collapsed && cnt > 1){
      var pitch = Math.min(9, Math.floor(g.px / 2)), off = pitch >= 2 ? (it.level - 1) * pitch : 0, aw;
      if(off * 2 > w / 3) off = 0;
      aw = w - 2 * off;
      var ast = 'left:'+(x0 + off)+'px;width:'+aw+'px;height:calc(var(--row-h) * '+cnt+' - 4px - var(--gvs) * '+(it.level - 1)+');--c:'+col+';--f:'+col;
      row.appendChild(h('div',{ class:'bx area', 'data-u':u, 'data-lv':String(it.level), style:ast }));
      row.appendChild(h('div',{ class:'bx aln', 'data-u':u, 'data-lv':String(it.level), style:ast }));
      if(prefs.gPar !== 'none') row.appendChild(h('div',{ class:'bx par', 'data-u':u, 'data-lv':String(it.level), style:ast }));
      if(text){
        var gtw = Math.ceil(textW(text, fs, true)) + 6;
        row.appendChild(h('span',{ class:'bx alab', 'data-u':u, style:'left:'+(x0 + off + 10)+'px;max-width:'+(gtw <= aw - 14 ? Math.max(20, aw - 14) : gtw)+'px', text:text }));   /* il nome parte sempre dall'inizio del gruppo; se è più lungo del gruppo prosegue oltre il bordo, intero */
      }
    } else {
      blLine(row, it, g);
      var cg = frameClamp(ui.frames && ui.frames[k], x0, x0 + bw, frameFit(ui.frames && ui.frames[k], k).ex);
      row.appendChild(h('div',{ class:'bx gsum', 'data-u':u, style:'left:'+cg[0]+'px;width:'+(cg[1] - cg[0])+'px;--c:'+col }));
      if(text) row.appendChild(h('span',{ class:'bx blab out', 'data-u':u, style:'left:'+(x1 + 6)+'px', text:text }));
    }
    return;
  }
  if(it.type === 'indication'){
    var ci = frameClamp(ui.frames && ui.frames[k], x0, x0 + bw, frameFit(ui.frames && ui.frames[k], k).ex);
    var iw0 = ci[1] - ci[0], imode = P.view.indLabel === 'side' ? 'side' : (P.view.indLabel === 'above' ? 'above' : 'adapt'), itw = text ? textW(text, fs, true) + 16 : 0, istyle = 'left:'+ci[0]+'px;width:'+iw0+'px;--c:'+col, icls = 'bx ind';
    if(text && imode === 'above') icls += ' lo';
    else if(text && imode === 'adapt'){
      if(itw <= iw0 - 10){ var gh2 = Math.round(itw / 2); istyle += ';background:linear-gradient(to right,var(--c) calc(50% - '+gh2+'px),transparent calc(50% - '+gh2+'px),transparent calc(50% + '+gh2+'px),var(--c) calc(50% + '+gh2+'px))'; icls += ' gap'; }
      else icls += ' lo';
    }
    row.appendChild(h('div',{ class:icls, 'data-u':u, 'data-c':itemColorCV(P, i).c, style:istyle }));
    if(text){
      if(imode === 'adapt' && itw <= iw0 - 10) row.appendChild(h('span',{ class:'bx blab inl', 'data-u':u, style:'left:'+ci[0]+'px;width:'+iw0+'px', text:text }));
      else if(imode === 'adapt' || imode === 'above') row.appendChild(h('span',{ class:'bx blab up', 'data-u':u, style:'left:'+ci[0]+'px;max-width:'+Math.max(60, Math.round(itw + 40))+'px', text:text }));
      else row.appendChild(h('span',{ class:'bx blab out', 'data-u':u, style:'left:'+(x1 + 6)+'px', text:text }));
    }
    row.appendChild(h('span',{ class:'ldot', 'data-u':u, 'data-e':'s', style:'left:'+x0+'px' })); row.appendChild(h('span',{ class:'ldot', 'data-u':u, 'data-e':'e', style:'left:'+x1+'px' }));
    return;
  }
  blLine(row, it, g);
  var fit2 = frameFit(ui.frames && ui.frames[k], k), cb = frameClamp(ui.frames && ui.frames[k], x0, x0 + bw, fit2.ex), bwc = cb[1] - cb[0];
  var bar = h('div',{ class:'bx bar'+cr+(it.type === 'wait' ? ' wait' : ''), 'data-u':u, 'data-c':itemColorCV(P, i).c, style:'left:'+cb[0]+'px;width:'+bwc+'px;'+(fit2.sh > 0.2 ? 'height:calc(62% - '+fit2.sh.toFixed(2)+'px);' : '')+'background:'+col+';color:'+ink });
  var sgs = (brkOn(g) && e >= s) ? brkBuild(bar, s, e, g, cb[0], bwc, ei, col, it.progress ? Math.min(100, it.progress) : 0) : null;
  if(!sgs && it.progress) bar.appendChild(h('i',{ class:'bp', style:'width:'+Math.min(100, it.progress)+'%' }));
  if(sgs){
    var bi = 0, zz; for(zz = 1; zz < sgs.length; zz++) if(sgs[zz][1] > sgs[bi][1]) bi = zz;
    if(text && textW(text, fs, false) + 14 <= sgs[bi][1]) bar.appendChild(h('span',{ class:'bl', style:'left:'+(sgs[bi][0] + 8)+'px;right:'+(bwc - sgs[bi][0] - sgs[bi][1] + 6)+'px', text:text }));
    else if(text) row.appendChild(h('span',{ class:'bx blab out', 'data-u':u, style:'left:'+(x1 + 6)+'px', text:text }));
  }
  else if(text && textW(text, fs, false) + 14 <= bwc) bar.appendChild(h('span',{ class:'bl', text:text }));
  else if(text) row.appendChild(h('span',{ class:'bx blab out', 'data-u':u, style:'left:'+(x1 + 6)+'px', text:text }));
  row.appendChild(bar);
  if(lk){ if(it.lockStart) lkm(x0); if(it.lockEnd) lkm(x1); }
  row.appendChild(h('span',{ class:'ldot', 'data-u':u, 'data-e':'s', style:'left:'+x0+'px' })); row.appendChild(h('span',{ class:'ldot', 'data-u':u, 'data-e':'e', style:'left:'+x1+'px' }));
}
function pathMid(d){   /* punto a metà lunghezza di un tracciato M/H/V */
  var t = d.split(/[ ,]+/), pts = [], x = 0, y = 0, i = 0, c;
  while(i < t.length){
    c = t[i];
    if(c === 'M'){ x = +t[i+1]; y = +t[i+2]; pts.push([x, y]); i += 3; }
    else if(c === 'L'){ x = +t[i+1]; y = +t[i+2]; pts.push([x, y]); i += 3; }
    else if(c.charAt(0) === 'H' && c.length > 1){ x = +c.slice(1); pts.push([x, y]); i++; }
    else if(c.charAt(0) === 'V' && c.length > 1){ y = +c.slice(1); pts.push([x, y]); i++; }
    else if(c === 'H'){ x = +t[i+1]; pts.push([x, y]); i += 2; }
    else if(c === 'V'){ y = +t[i+1]; pts.push([x, y]); i += 2; }
    else if(/^M[\d.-]/.test(c)){ x = +c.slice(1); y = +t[i+1]; pts.push([x, y]); i += 2; }
    else i++;
  }
  var tot = 0, k, seg = [];
  for(k = 1; k < pts.length; k++){ var l = Math.abs(pts[k][0] - pts[k-1][0]) + Math.abs(pts[k][1] - pts[k-1][1]); seg.push(l); tot += l; }
  var half = tot / 2;
  for(k = 0; k < seg.length; k++){
    if(half <= seg[k] || k === seg.length - 1){ var f = seg[k] ? Math.min(1, half / seg[k]) : 0; return [pts[k][0] + (pts[k+1][0] - pts[k][0]) * f, pts[k][1] + (pts[k+1][1] - pts[k][1]) * f]; }
    half -= seg[k];
  }
  return pts[0] || [0, 0];
}
function depPath(xs, ys, se, xt, yt, te, rh){
  var ds = se === 'e' ? 1 : -1, dt = te === 's' ? -1 : 1, gp = 9, x1 = xs + ds * gp, x3 = xt + dt * gp, d = 'M'+xs+' '+ys+' H'+x1, xm;
  if(ds === 1 && dt === -1 && x1 <= x3) return d+' V'+yt+' H'+xt;
  if(ds === dt){ xm = ds === 1 ? Math.max(x1, x3) : Math.min(x1, x3); return 'M'+xs+' '+ys+' H'+xm+' V'+yt+' H'+xt; }
  if(ds === -1 && dt === 1 && x1 >= x3) return d+' V'+yt+' H'+xt;
  var ym = ys + (yt >= ys ? 1 : -1) * rh / 2;
  return d+' V'+ym+' H'+x3+' V'+yt+' H'+xt;
}
function tlDeps(g){
  var cv = $('#tlCv'); if(!cv) return;
  var old = cv.querySelector('.tdeps'); if(old) old.remove();
  if(P.view.showDeps === false || P.view.barsOff) return;
  var rows = cv.querySelectorAll('.trow'), vr = visRows(), pos = {}, items = P.items, body = '', lags = '', cal = P.calendar, gpx = 9, kf = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k')) || 1;
  vr.forEach(function(i, k){ pos[items[i].uid] = { i:i, k:k }; });
  function ex(it, which){   /* x del bordo: 's' inizio, 'e' fine */
    var s = toDN(it.start), e = it.end ? toDN(it.end) : s;
    if(it.type === 'milestone') return (s - g.a) * g.px + g.px / 2 + (which === 's' ? -12 : 12);
    return which === 's' ? (s - g.a) * g.px : (e - g.a + 1) * g.px;
  }
  vr.forEach(function(i){
    var it = items[i]; if(!it.predecessors || !it.predecessors.length || !it.start || it.type === 'group') return;
    it.predecessors.forEach(function(pr){
      var a = pos[pr.uid], b = pos[it.uid]; if(!a || !b) return;
      var pa = items[a.i]; if(!pa.start || !rows[a.k] || !rows[b.k]) return;
      var ty = pr.type || 'FS', se = (ty === 'FS' || ty === 'FF') ? 'e' : 's', te = (ty === 'FS' || ty === 'SS') ? 's' : 'e';
      var xs = ex(pa, se), xt = ex(it, te), ys = rows[a.k].offsetTop + rows[a.k].offsetHeight / 2, yt = rows[b.k].offsetTop + rows[b.k].offsetHeight / 2, rh = rows[b.k].offsetHeight;
      var d = depPath(xs, ys, se, xt, yt, te, rh), bad = depViolated(P, it, pr), on = ui.depSel && ui.depSel.to === it.uid && ui.depSel.from === pr.uid;
      var tip = 'Collegamento '+(pr.rigid ? 'rigido ' : 'flessibile ')+ty+(pr.lag ? (pr.lag > 0 ? '+' : '')+pr.lag : '')+': '+(pa.name || 'item')+' → '+(it.name || 'item')+(pr.rigid ? '. Le due barre si spostano insieme (insieme rigido di '+rigidSet(P, it.uid).length+')' : '');
      if(bad) tip += '. Non rispettato: l\'item dovrebbe '+(bad.k === 'S' ? 'iniziare' : 'finire')+' non prima del '+fmtISO(fromDN(bad.d))+(it.lockStart || it.lockEnd ? ' (date bloccate: non si sposta)' : '')+'.';
      var cl = !bad && !on && ui.crit && ui.crit.links[pr.uid+'>'+it.uid], rel = !bad && !on && !cl && ui.sel && ui.sel.length && (ui.sel.indexOf(pr.uid) >= 0 || ui.sel.indexOf(it.uid) >= 0), mk = (on || rel) ? 'ahs' : (bad || cl) ? 'ahc' : 'ah';
      body += '<path class="dep'+(pr.rigid ? ' rigid' : '')+(bad ? ' bad' : '')+(on ? ' on' : '')+(cl ? ' crit' : '')+(rel ? ' rel' : '')+'" d="'+d+'" marker-end="url(#'+mk+')"/>';
      body += '<path class="dephit" d="'+d+'" data-from="'+pr.uid+'" data-to="'+it.uid+'"><title>'+tip.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</title></path>';
      if(pr.lag){   /* il collegamento rigido si riconosce dal tratteggio, senza simboli; il badge compare solo se c'è un ritardo */
        var mid = pathMid(d), lt = (pr.lag > 0 ? '+' : '') + pr.lag, lw = Math.max(20, lt.length * 6.4 + 12) * kf, lh = 14 * kf;
        lags += '<g class="lagb '+(pr.lag > 0 ? 'pos' : 'neg')+(on ? ' on' : '')+'" data-from="'+pr.uid+'" data-to="'+it.uid+'"><title>'+tip.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</title><rect x="'+(mid[0] - lw / 2)+'" y="'+(mid[1] - lh / 2)+'" width="'+lw+'" height="'+lh+'" rx="'+(lh / 2)+'"/><text x="'+mid[0]+'" y="'+(mid[1] + 3.2 * kf)+'" text-anchor="middle">'+lt+'</text></g>';
      }
    });
  });
  body += lags;
  cv.insertAdjacentHTML('beforeend', '<svg class="tdeps" width="'+g.W+'" height="'+cv.offsetHeight+'"><defs>'
    +'<marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" style="fill:var(--muted)"/></marker>'
    +'<marker id="ahc" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" style="fill:var(--danger)"/></marker>'
    +'<marker id="ahs" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" style="fill:var(--accent)"/></marker></defs>'+body+'</svg>');
}
function rigidMark(uids){   /* contorno tratteggiato sulle barre dell'insieme rigido delle barre indicate */
  var cv = $('#tlCv'); if(!cv) return;
  var old = cv.querySelectorAll('.rigm'), k; for(k = 0; k < old.length; k++) old[k].classList.remove('rigm');
  if(!uids || !uids.length || !rigidEdges(P).length) return;
  var set = {}; uids.forEach(function(u){ var st = rigidSet(P, u); if(st.length > 1) st.forEach(function(x){ set[x] = 1; }); });
  var els = cv.querySelectorAll('.bar[data-u],.ms[data-u]'); for(k = 0; k < els.length; k++) if(set[els[k].getAttribute('data-u')]) els[k].classList.add('rigm');
}
function tlSel(){
  var rows = document.querySelectorAll('#tlBody .trow[data-u]'), k;
  for(k = 0; k < rows.length; k++) rows[k].classList.toggle('sel', ui.sel.indexOf(rows[k].getAttribute('data-u')) >= 0);
  rigidMark(ui.sel);
  if(ui.geo && P.view.showDeps !== false && P.items.some(function(x){ return x.predecessors && x.predecessors.length; })) tlDeps(ui.geo);   /* i collegamenti degli item selezionati sono evidenziati */
}
function stkOff(l, w, sw, sl, vw){   /* etichetta centrata nella parte visibile del suo segmento (anno, mese) */
  var a = Math.max(l, sl), b = Math.min(l + w, sl + vw), c = (a + b) / 2, o = c - l - sw / 2;
  return Math.max(0, Math.min(o, w - sw));
}
function tlSync(){
  var body = $('#tlBody'), inn = $('#tlIn'); if(!body || !inn) return;
  inn.style.transform = 'translateX('+(-body.scrollLeft)+'px)';
  var hd = $('#tlHead'); if(hd) hd.style.marginRight = Math.max(0, body.offsetWidth - body.clientWidth)+'px';
  var st = inn.querySelectorAll('.stk'), q, sp, l, w, o, sl = body.scrollLeft;
  for(q = 0; q < st.length; q++){
    l = +st[q].getAttribute('data-l'); w = +st[q].getAttribute('data-w'); sp = st[q].firstChild; if(!sp) continue;
    o = Math.round(stkOff(l, w, sp.offsetWidth, sl, body.clientWidth));
    sp.style.transform = o ? 'translateX('+o+'px)' : '';
  }
  tlZoomPaint();
}
function tlZoomPaint(){
  var body = $('#tlBody'), g = ui.geo, th = $('#zbThumb'); if(!body || !g || !th) return;
  var f0 = body.scrollLeft / g.W, f1 = Math.min(1, (body.scrollLeft + g.cw) / g.W);
  th.style.left = (f0 * 100)+'%'; th.style.width = Math.max(1, (f1 - f0) * 100)+'%';
}
function tlFitAll(){   /* doppio clic sulla barra di scorrimento: tutta la timeline nella vista; di nuovo: ritorno alla vista precedente */
  var g = ui.geo, body = $('#tlBody'); if(!g || !body) return;
  var cur = ui.px || g.px;
  if(ui.fitPrev && Math.abs(cur - g.pxMin) < 1e-3){
    ui.px = Math.min(g.pxMax, Math.max(g.pxMin, ui.fitPrev.px)); ui.tlForceSL = ui.fitPrev.sl; ui.fitPrev = null;
  } else { ui.fitPrev = { px:cur, sl:body.scrollLeft }; ui.px = g.pxMin; ui.tlForceSL = 0; }
  renderTimeline();
}
function tlGoToday(){
  var g = ui.geo || tlGeom(), t = todayDN();
  if(t === null){ toast('Nel calendario virtuale «Oggi» esiste solo se è impostato l\'ancoraggio a una data reale (Calendario del progetto).', 4800); return; }
  if(t < g.a || t > g.b){ toast('Oggi è fuori dalla timeline: aumenta i margini nelle opzioni della timeline.', 4200); return; }
  $('#tlBody').scrollLeft = Math.max(0, (t - g.a) * g.px + g.px / 2 - g.cw / 2);
}
