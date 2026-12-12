/* ===================== 0.15.0 · Vista roadmap dal vivo (progetti di tipo Roadmap) ===================== */
function rmData(){
  var vis = {}; visRows().forEach(function(i){ vis[i] = 1; });
  return lyData({ levels:'all' }, 99).filter(function(q){ return vis[q.i]; });
}
var RM_RED = '#e5384a';
/* roadmap: asse con traguardi (dimensione secondo il livello), scadenze, attese; sotto fasce dei gruppi, attività, periodi, anni e legenda */
function rmLayout(c){
  var y = lyAxis(c, 6), BH = 18, GP = 5, lvG = 99, k, back = c.back, used = {};
  c.arr.forEach(function(q){ if(q.grp && q.lv < lvG) lvG = q.lv; });
  var ms = c.arr.filter(function(q){ return q.ms; }), ph = c.arr.filter(function(q){ return q.grp && q.lv === lvG; }),
      waits = c.arr.filter(function(q){ return !q.ms && !q.grp && q.it.type === 'wait'; }),
      acts = c.arr.filter(function(q){ return !q.ms && !q.grp && q.it.type !== 'wait'; }), flags = [];
  ms.forEach(function(q){ q.r = q.lv <= 1 ? 9 : q.lv === 2 ? 7 : 5.5; });
  c.arr.forEach(function(q){
    var d = q.it.deadline ? toDN(q.it.deadline) : NaN; if(isNaN(d) || (q.ms && d === q.s)) return;
    flags.push({ it:q.it, flag:true, name:'Scad. ' + q.name, s:d, e:d, sIso:q.it.deadline, hex:RM_RED, lv:q.lv });
  });
  /* marker personali e di sistema: etichette sotto l'asse, linee tratteggiate su tutta l'altezza */
  var ex = { mn:1e9, mx:-1e9 }, mks = [], nl = 0;
  P.items.forEach(function(it){ var a = toDN(it.start), b = toDN(it.end || it.start); if(!isNaN(a) && a < ex.mn) ex.mn = a; if(!isNaN(b) && b > ex.mx) ex.mx = b; });
  if(ex.mn > ex.mx){ ex.mn = null; ex.mx = null; }
  if(!P.view.markersOff) (P.markers || []).forEach(function(m){
    if(!m || m.hidden || (m.kind === 'today' && prefs.todayHl !== false)) return;   /* «Oggi» è già la linea rossa */
    var ds = mkDate(m, P, ex), d1 = ds ? toDN(ds) : NaN, d2 = m.dateEnd ? toDN(m.dateEnd) : NaN; if(isNaN(d1) || d1 < c.a || d1 > c.b) return;
    var col = colorOf(m.color) || PALETTE.blu[1], nm = String(m.name || ''), w = lyW(nm, 9, 1) + 10, x = c.x(d1 + (m.kind === 'end' ? 1 : 0)), lo = Math.max(c.L, Math.min(x - w / 2, c.R - w)), e = { m:m, col:col, nm:nm, x:x, lo:lo, hi:lo + w, w:w, d2:isNaN(d2) || d2 < d1 ? null : d2, lane:0 };
    mks.push(e);
  });
  mks.forEach(function(e, i){ var ln = 0, q, clash; for(; ln < 3; ln++){ clash = false; for(q = 0; q < i; q++) if(mks[q].lane === ln && mks[q].lo < e.hi + 3 && mks[q].hi > e.lo - 3){ clash = true; break; } if(!clash) break; } e.lane = ln; if(ln + 1 > nl) nl = ln + 1; });
  mks.forEach(function(e){
    var yy = y + 3 + e.lane * 15, u = e.m.uid;
    c.mk.push({ x:e.x, d2:e.d2 !== null ? c.x(e.d2 + 1) : null, col:e.col });
    c.out.push('<g><title>' + lyEsc(e.nm + (e.m.date ? ' · ' + lyDateTxt(e.m.date) : '')) + '</title><rect x="' + e.lo.toFixed(1) + '" y="' + yy + '" width="' + e.w.toFixed(1) + '" height="13" rx="6.5" fill="' + e.col + '"/>' + lyTxt(e.lo + e.w / 2, yy + 9.6, lyFit(e.nm, e.w - 8, 9, 1), { s:9, b:1, f:inkFor(e.col), a:'middle' }) + '</g>');
  });
  if(nl) y += 6 + nl * 15;
  c.fo = flags.length ? 6 : 0;
  var all = ms.concat(flags).sort(function(p, q){ return p.s - q.s; });
  var pl = lyMsPlace(c, all, ['u', 'd']), yLine = y + 14 + pl.nu * 34 + 12 + c.fo, below0 = yLine + 10;
  var ybot = pl.nd ? below0 + 12 + c.fo + (pl.nd - 1) * 34 + 24 : yLine + 14;
  c.out.push('<line x1="' + c.L + '" y1="' + yLine + '" x2="' + c.R + '" y2="' + yLine + '" stroke="' + c.T.line + '" stroke-width="2"/>');
  waits.forEach(function(q){
    var xs = c.x(q.s), w = Math.max(c.x(q.e + 1) - xs, 6), n = q.it.duration > 0 ? q.it.duration : q.e - q.s + 1, t = n + ' gg', u = lyEsc(q.it.uid);
    c.out.push('<rect class="rm-sym" data-uid="' + u + '" x="' + xs.toFixed(1) + '" y="' + (yLine - 5) + '" width="' + w.toFixed(1) + '" height="10" rx="2" fill="' + q.hex + '" fill-opacity=".3" stroke="' + q.hex + '" stroke-width="1.4" stroke-dasharray="4 2.5"><title>' + lyEsc('Attesa · ' + q.name + ' · ' + lyDateTxt(q.sIso) + ' – ' + lyDateTxt(q.eIso)) + '</title></rect>');
    if(lyW(t, 8, 1) + 6 < w) c.out.push(lyTxt(xs + w / 2, yLine + 2.9, t, { s:8, b:1, f:c.T.text, a:'middle', u:q.it.uid }));
    used.wait = 1;
  });
  lyMsDraw(c, pl, yLine, below0);
  if(ms.length) used.ms = 1; if(flags.length) used.flag = 1;
  var yb = ybot + 12, nr = 0, bandBot;
  if(ph.length){ nr = lyPack(ph, function(q){ var xs = c.x(q.s), xe = c.x(q.e + 1); return [xs, Math.max(xe, xs + 30)]; }); used.grp = 1; }
  ph.forEach(function(q){
    var xs = c.x(q.s), w = Math.max(c.x(q.e + 1) - xs, 6), by = yb + q.row * (BH + GP), u = lyEsc(q.it.uid), t = lyFit(q.name, w - 12, 9.5, 1);
    c.out.push('<rect class="rm-sym" data-uid="' + u + '" x="' + xs.toFixed(1) + '" y="' + by + '" width="' + w.toFixed(1) + '" height="' + BH + '" rx="' + (BH / 2) + '" fill="' + q.hex + '"><title>' + lyEsc(q.name + ' · ' + lyDateTxt(q.sIso) + ' – ' + lyDateTxt(q.eIso)) + '</title></rect>');
    if(t) c.out.push(lyTxt(xs + 8, by + 12.4, t, { s:9.5, b:1, f:inkFor(q.hex), u:q.it.uid }));
  });
  bandBot = ph.length ? yb + nr * (BH + GP) : ybot;
  if(acts.length){   /* attività: capsule con avanzamento, entro il livello scelto */
    var ya = bandBot + 6, AH = 16, na = lyPack(acts, function(q){ var xs = c.x(q.s), xe = c.x(q.e + 1); return [xs, Math.max(xe, xs + 24)]; });
    used.act = 1;
    acts.forEach(function(q){
      var xs = c.x(q.s), w = Math.max(c.x(q.e + 1) - xs, 6), by = ya + q.row * (AH + 4), u = lyEsc(q.it.uid), t = lyFit(q.name, w - 10, 9, 0), pw = Math.max(0, Math.min(100, q.pr)) / 100 * w;
      c.out.push('<g class="rm-sym" data-uid="' + u + '"><title>' + lyEsc(q.name + ' · ' + lyDateTxt(q.sIso) + ' – ' + lyDateTxt(q.eIso) + (q.pr ? ' · ' + Math.round(q.pr) + '%' : '')) + '</title><rect x="' + xs.toFixed(1) + '" y="' + by + '" width="' + w.toFixed(1) + '" height="' + AH + '" rx="4" fill="' + q.hex + '" fill-opacity=".28" stroke="' + q.hex + '" stroke-width="1"/>' + (pw > 0 ? '<rect x="' + xs.toFixed(1) + '" y="' + by + '" width="' + pw.toFixed(1) + '" height="' + AH + '" rx="4" fill="' + q.hex + '" fill-opacity=".75"/>' : '') + '</g>');
      if(t) c.out.push(lyTxt(xs + 5, by + 11.4, t, { s:9, f:c.T.text, u:q.it.uid }));
    });
    bandBot = ya + na * (AH + 4);
  }
  var yp = bandBot + 10;
  /* periodi: fasce sul fondo, poi la striscia degli anni */
  var pers = [];
  if(P.view.periodBand !== false) (P.periods || []).forEach(function(pr){
    if(!pr || pr.hidden || !pr.start || !pr.end) return;
    var a = toDN(pr.start), b = toDN(pr.end); if(isNaN(a) || isNaN(b) || b < c.a || a > c.b) return;
    pers.push({ pr:pr, s:Math.max(a, c.a), e:Math.min(b, c.b), hex:colorOf(pr.color) || '#9aa0aa' });
  });
  if(pers.length){
    var np = lyPack(pers, function(q){ return [c.x(q.s), Math.max(c.x(q.e + 1), c.x(q.s) + 30)]; }); used.per = 1;
    pers.forEach(function(q){
      var xs = c.x(q.s), w = Math.max(c.x(q.e + 1) - xs, 6), by = yp + q.row * 17, t = lyFit(String(q.pr.name || ''), w - 10, 9, 1);
      c.out.push('<g><title>' + lyEsc((q.pr.name || 'Periodo') + ' · ' + lyDateTxt(q.pr.start) + ' – ' + lyDateTxt(q.pr.end)) + '</title><rect x="' + xs.toFixed(1) + '" y="' + by + '" width="' + w.toFixed(1) + '" height="14" rx="3" fill="' + q.hex + '" fill-opacity=".4"/>' + (t ? lyTxt(xs + w / 2, by + 10.2, t, { s:9, b:1, f:c.T.text, a:'middle' }) : '') + '</g>');
    });
    yp += np * 17 + 2;
  }
  c.yEnd = yp - 2;
  var n0 = c.virt ? 1 : +fromDN(c.a).slice(0, 4), n1 = c.virt ? 0 : +fromDN(c.b).slice(0, 4), yy;   /* in modalità virtuale (giorni G1…) non esistono anni */
  for(yy = n0; yy <= n1; yy++){
    var xa = Math.max(c.L, c.x(toDN(yy + '-01-01'))), xb = Math.min(c.R, c.x(toDN((yy + 1) + '-01-01')));
    if(xb - xa < 4) continue;
    c.out.push('<rect x="' + xa.toFixed(1) + '" y="' + yp + '" width="' + (xb - xa - 1).toFixed(1) + '" height="15" fill="' + c.T.band + '"/>' + (xb - xa > lyW(String(yy), 9.5, 1) + 8 ? lyTxt((xa + xb) / 2, yp + 10.8, String(yy), { s:9.5, b:1, f:c.T.muted, a:'middle' }) : ''));
  }
  yp += 15 + 12;
  /* legenda dei soli simboli presenti */
  var items = [], lx = c.L, ly = yp, LH = 16;
  if(used.ms) items.push(['ms', 'Milestone (grande = livello 1)', 150]);
  if(used.flag) items.push(['flag', 'Scadenza', 60]);
  if(used.wait) items.push(['wait', 'Attesa', 50]);
  if(used.grp) items.push(['grp', 'Gruppo', 52]);
  if(used.act) items.push(['act', 'Attività', 56]);
  if(mks.length) items.push(['mk', 'Marker', 52]);
  if(used.per) items.push(['per', 'Periodo', 56]);
  items.forEach(function(it){
    var w = it[2] + 26;
    if(lx + w > c.R && lx > c.L){ lx = c.L; ly += LH; }
    var g = it[0], tx = lx + 22, cy = ly + 5;
    if(g === 'ms') c.out.push('<circle cx="' + (lx + 5) + '" cy="' + cy + '" r="5" fill="' + c.T.muted + '"/>');
    else if(g === 'flag') c.out.push('<line x1="' + (lx + 3) + '" y1="' + (cy + 5) + '" x2="' + (lx + 3) + '" y2="' + (cy - 6) + '" stroke="' + RM_RED + '" stroke-width="1.6"/><polygon points="' + (lx + 3) + ',' + (cy - 6) + ' ' + (lx + 11) + ',' + (cy - 3) + ' ' + (lx + 3) + ',' + cy + '" fill="' + RM_RED + '"/>');
    else if(g === 'wait') c.out.push('<rect x="' + lx + '" y="' + (cy - 4) + '" width="16" height="8" rx="2" fill="' + c.T.muted + '" fill-opacity=".3" stroke="' + c.T.muted + '" stroke-dasharray="3 2"/>');
    else if(g === 'grp') c.out.push('<rect x="' + lx + '" y="' + (cy - 4.5) + '" width="16" height="9" rx="4.5" fill="' + c.T.muted + '"/>');
    else if(g === 'act') c.out.push('<rect x="' + lx + '" y="' + (cy - 4.5) + '" width="16" height="9" rx="2.5" fill="' + c.T.muted + '" fill-opacity=".28" stroke="' + c.T.muted + '"/><rect x="' + lx + '" y="' + (cy - 4.5) + '" width="8" height="9" rx="2.5" fill="' + c.T.muted + '" fill-opacity=".75"/>');
    else if(g === 'mk') c.out.push('<line x1="' + (lx + 8) + '" y1="' + (cy - 6) + '" x2="' + (lx + 8) + '" y2="' + (cy + 6) + '" stroke="' + c.T.muted + '" stroke-dasharray="2 2" stroke-width="1.5"/>');
    else if(g === 'per') c.out.push('<rect x="' + lx + '" y="' + (cy - 4.5) + '" width="16" height="9" rx="2" fill="' + c.T.muted + '" fill-opacity=".4"/>');
    c.out.push(lyTxt(tx, ly + 8.6, it[1], { s:9.5, f:c.T.muted }));
    lx += w;
  });
  return ly + LH;
}
function rmBuild(W){
  var arr = rmData(), a = 1e9, b = -1e9, used = 0;
  arr.forEach(function(q){
    var d = q.it.deadline ? toDN(q.it.deadline) : NaN; used++;
    if(q.s < a) a = q.s; if(q.e > b) b = q.e;
    if(!isNaN(d)){ if(d < a) a = d; if(d > b) b = d; }
  });
  if(!used) return { empty:true };
  var xs = expExtraSpan(); if(xs){ if(xs[0] < a) a = xs[0]; if(xs[1] > b) b = xs[1]; }
  var pad = Math.max(7, Math.round((b - a) * 0.04)); a -= pad; b += pad;
  var cs = window.getComputedStyle(document.documentElement);
  function cv(n, d){ var v = (cs.getPropertyValue(n) || '').trim(); return v || d; }
  var T = { bg:cv('--panel', '#ffffff'), text:cv('--text', '#1c1c1e'), muted:cv('--muted', '#6c6c72'), line:cv('--line', '#e4e4ea'), band:cv('--bg', '#f2f2f5') };
  var M = 26, c = { arr:arr, top:1, a:a, b:b, W:W, M:M, T:T, virt:virtOn(), lw:0, out:[], gx:[], gTop:0, L:M, R:W - M, live:true, mk:[], fo:0 };
  c.x = function(dn){ return c.L + (dn - c.a) / (c.b - c.a + 1) * (c.R - c.L); };
  var bottom = rmLayout(c), H = Math.round(bottom + 14), back = [], tdn = todayDN(P), YE = Math.round(c.yEnd);
  c.gx.forEach(function(gx){ back.push('<line x1="' + gx.toFixed(1) + '" y1="' + c.gTop + '" x2="' + gx.toFixed(1) + '" y2="' + YE + '" stroke="' + T.line + '" stroke-opacity=".7"/>'); });
  c.mk.forEach(function(m){
    if(m.d2 !== null) back.push('<rect x="' + m.x.toFixed(1) + '" y="' + c.gTop + '" width="' + Math.max(1, m.d2 - m.x).toFixed(1) + '" height="' + (YE - c.gTop) + '" fill="' + m.col + '" fill-opacity=".1"/>');
    back.push('<line x1="' + m.x.toFixed(1) + '" y1="' + c.gTop + '" x2="' + m.x.toFixed(1) + '" y2="' + YE + '" stroke="' + m.col + '" stroke-width="1.3" stroke-dasharray="4 3"/>');
  });
  if(prefs.todayHl !== false && tdn !== null && tdn >= c.a && tdn <= c.b){
    var tx = c.x(tdn + 0.5);
    back.push('<line x1="' + tx.toFixed(1) + '" y1="' + c.gTop + '" x2="' + tx.toFixed(1) + '" y2="' + YE + '" stroke="' + RM_RED + '" stroke-width="1.5" stroke-dasharray="4 3"/>');
    back.push('<text x="' + (tx + 4).toFixed(1) + '" y="' + (c.gTop + 11) + '" font-size="8.5" font-weight="700" fill="' + RM_RED + '" stroke="' + T.bg + '" stroke-width="3" paint-order="stroke">Oggi</text>');
  }
  return { svg:'<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Roadmap del progetto">' + back.join('') + c.out.join('') + '</svg>', w:W, h:H };
}
function renderRoadmap(){
  var box = $('#rmView'); if(!box) return;
  if(projKind(P) !== 'roadmap'){ box.textContent = ''; return; }
  var W = Math.max(420, (box.clientWidth || 900) - 4), r;
  ui.rmW = box.clientWidth;
  try{ r = rmBuild(W); }catch(err){ r = { error:true }; setTimeout(function(){ throw err; }, 0); }
  if(r.empty || r.error){
    box.innerHTML = '<div class="rmempty"><b>' + (r.error ? 'La roadmap non può essere disegnata.' : 'Nessun traguardo da rappresentare.') + '</b><span>' + (r.error ? 'I dati del progetto non sono stati modificati.' : 'Nella tabella degli item inserisci una Milestone con la data di inizio: diventa un pallino sull\'asse. Un gruppo con date diventa una fascia sotto l\'asse.') + '</span></div>';
    return;
  }
  box.innerHTML = r.svg; rmSyncSel();
}
function rmSyncSel(){
  var box = $('#rmView'); if(!box || projKind(P) !== 'roadmap') return;
  var els = box.querySelectorAll('[data-uid]'), k;
  for(k = 0; k < els.length; k++) els[k].classList.toggle('sel', ui.sel.indexOf(els[k].getAttribute('data-uid')) >= 0);
}
function initRoadmap(){
  var box = $('#rmView'); if(!box) return;
  box.addEventListener('click', function(ev){
    var el = ev.target.closest ? ev.target.closest('[data-uid]') : null, u;
    if(!el){ if(ui.sel.length){ ui.sel = []; ui.anchor = null; ui.cell = null; afterSelect(); } return; }
    u = el.getAttribute('data-uid'); setActive(u, null, ev.shiftKey ? 'range' : (ev.ctrlKey || ev.metaKey) ? 'toggle' : 'single', ev); scrollToRow(u);
  });
  if(window.ResizeObserver) new ResizeObserver(function(){ var w = box.clientWidth; if(w && w !== ui.rmW && projKind(P) === 'roadmap') renderRoadmap(); }).observe(box);
}
function lyStatus(q, tdn){
  if(q.pr >= 100) return ['Completata', '#2fb457'];
  if(tdn !== null && tdn > q.e && !q.ms) return ['In ritardo', '#e5384a'];
  if(q.pr > 0 || (tdn !== null && tdn >= q.s && tdn <= q.e)) return ['In corso', '#2f7df6'];
  return ['Non iniziata', '#8e8e98'];
}
function lyStatusLayout(c){
  var y = lyAxis(c, c.y), RH = 27, tdn = todayDN(P), R2 = c.R + 14;
  c.out.push(lyTxt(c.R + 90 - 28, c.y + 21, '%', { s:9, b:1, f:c.T.muted, a:'end' })); c.out.push(lyTxt(c.R + 104, c.y + 21, 'Stato', { s:9, b:1, f:c.T.muted }));
  c.arr.forEach(function(q, k){
    var top = q.lv === c.top, ry = y + k * RH, yc = ry + RH / 2, xs = c.x(q.s), xe = c.x(q.e + 1), w = Math.max(xe - xs, 4);
    if(top) c.out.push('<rect x="' + c.M + '" y="' + ry + '" width="' + (c.W - 2 * c.M) + '" height="' + RH + '" fill="' + c.T.band + '"/>');
    c.out.push('<line x1="' + c.M + '" y1="' + (ry + RH) + '" x2="' + (c.W - c.M) + '" y2="' + (ry + RH) + '" stroke="' + c.T.line + '" stroke-opacity=".6"/>');
    var ind = (q.lv - c.top) * 16 + 4;
    c.out.push('<rect x="' + (c.M + ind) + '" y="' + (yc - 3.5) + '" width="7" height="7" rx="' + (top ? 1.5 : 3.5) + '" fill="' + q.hex + '"/>');
    c.out.push(lyTxt(c.M + ind + 13, yc + 3.6, lyFit(q.name, c.lw - ind - 18, 10.5, top), { s:10.5, b:top, f:c.T.text }));
    if(q.ms) c.out.push(lyDiamond(xs, yc, 6, q.hex));
    else{
      c.out.push('<rect x="' + xs.toFixed(1) + '" y="' + (yc - 5) + '" width="' + w.toFixed(1) + '" height="10" rx="5" fill="' + q.hex + '" fill-opacity=".25"/>');
      if(q.pr > 0) c.out.push('<rect x="' + xs.toFixed(1) + '" y="' + (yc - 5) + '" width="' + Math.max(8, w * Math.min(100, q.pr) / 100).toFixed(1) + '" height="10" rx="5" fill="' + q.hex + '"/>');
    }
    var st = lyStatus(q, tdn);
    c.out.push(lyTxt(c.R + 62, yc + 3.6, q.pr + ' %', { s:10, b:1, f:c.T.text, a:'end' }));
    c.out.push('<rect x="' + (c.R + 74) + '" y="' + (yc - 8.5) + '" width="82" height="17" rx="8.5" fill="' + st[1] + '" fill-opacity=".16"/>');
    c.out.push(lyTxt(c.R + 115, yc + 3.3, st[0], { s:9, b:1, f:st[1], a:'middle' }));
  });
  return y + c.arr.length * RH + 4;
}
function lyQuarters(a, b, virt){
  var out = [], dn, y, m, nx;
  if(virt){ var k = Math.floor((a - VBASE) / 91); for(dn = VBASE + k * 91; dn <= b; dn += 91, k++) out.push({ s:dn, e:dn + 90, l:'B' + (k + 1), y:'', k:k }); return out; }
  y = +fromDN(a).slice(0, 4); m = Math.floor((+fromDN(a).slice(5, 7) - 1) / 3) * 3 + 1;
  dn = toDN(y + '-' + pad(m) + '-01');
  while(dn <= b){
    nx = m + 3 > 12 ? toDN((y + 1) + '-01-01') : toDN(y + '-' + pad(m + 3) + '-01');
    out.push({ s:dn, e:nx - 1, l:'T' + ((m - 1) / 3 + 1), y:String(y), m:m, yr:y });
    dn = nx; m += 3; if(m > 12){ m = 1; y++; }
  }
  return out;
}
function lyQuarterLayout(c){
  var qs = lyQuarters(c.a, c.b, c.virt); c.a = qs[0].s; c.b = qs[qs.length - 1].e;
  var y = c.y, lanes = lyLanes(c), RH = 22;
  qs.forEach(function(q, k){
    var x0 = c.x(q.s), x1 = c.x(q.e + 1);
    c.out.push('<rect x="' + x0.toFixed(1) + '" y="' + y + '" width="' + (x1 - x0 - 2).toFixed(1) + '" height="24" rx="5" fill="' + c.T.band + '"/>');
    c.out.push(lyTxt(x0 + 8, y + 16, q.l, { s:11, b:1, f:c.T.text })); if(q.y) c.out.push(lyTxt(x1 - 10, y + 16, q.y, { s:9, f:c.T.muted, a:'end' }));
    if(!c.virt) for(var mm = 0; mm < 3; mm++){ var mx = c.x(toDN(q.yr + '-' + pad(q.m + mm) + '-01')); c.out.push(lyTxt(mx + 3, y + 36, MESI[q.m + mm - 1], { s:8.5, f:c.T.muted })); if(mm) c.gx.push(mx); }
    if(k) c.gx.push(x0);
  });
  y += 44; c.gTop = y - 4;
  y = lyPreRows(c, y);
  lanes.forEach(function(l){
    var y0 = y;
    l.kids.forEach(function(q, k){
      var xs = c.x(q.s), xe = c.x(q.e + 1), w = Math.max(xe - xs, 4), yc = y + RH / 2, tw = lyW(q.name, 10), right = xs + w + 6 + tw < c.R + c.M / 2;
      if(q.ms){ c.out.push('<circle cx="' + xs.toFixed(1) + '" cy="' + yc + '" r="5" fill="' + q.hex + '"/>'); c.out.push(lyTxt(xs + 10, yc + 3.4, q.name, { s:10, f:c.T.text })); }
      else if(q.grp){ lySummary(c, q, yc, 10); }
      else{
        c.out.push('<rect x="' + xs.toFixed(1) + '" y="' + (yc - 3.5) + '" width="' + w.toFixed(1) + '" height="7" rx="3.5" fill="' + q.hex + '"/>');
        c.out.push(right ? lyTxt(xs + w + 6, yc + 3.4, q.name, { s:10, f:c.T.text }) : lyTxt(xs - 6, yc + 3.4, q.name, { s:10, f:c.T.text, a:'end' }));
      }
      y += RH;
    });
    c.out.push(lyTxt(c.M, y0 + 14, lyFit(String(l.h.name).toUpperCase(), c.lw - 14, 9.5, 1), { s:9.5, b:1, f:l.h.hex }));
    y += 10;
  });
  return y;
}
function lyDateTxt(iso){ if(!iso) return ''; return virtOn() ? 'G' + (toDN(iso) - VBASE + 1) : fmtISO(iso); }
function lyExpected(q, tdn){
  if(tdn === null) return null;
  if(q.ms) return tdn >= q.s ? 100 : 0;
  if(tdn < q.s) return 0; if(tdn > q.e) return 100;
  var tot = workBetween(P.calendar, q.s, q.e) || 1; return Math.min(100, Math.round(100 * workBetween(P.calendar, q.s, tdn) / tot));
}
function lyReportLayout(c){
  var tdn = todayDN(P), RH = 22, y = c.y, W = c.W, M = c.M, T = c.T, tw = W - 2 * M, k;
  var tasks = c.arr.filter(function(q){ return !q.grp; }), cnt = { 'Completata':0, 'In corso':0, 'In ritardo':0, 'Non iniziata':0 }, totD = 0, doneD = 0;
  tasks.forEach(function(q){ var st = lyStatus(q, tdn)[0]; cnt[st]++; var d = q.ms ? 0 : Math.max(1, workBetween(P.calendar, q.s, q.e)); totD += d; doneD += d * Math.min(100, q.pr) / 100; });
  var overall = totD ? Math.round(100 * doneD / totD) : 0;
  var tiles = [['Avanzamento complessivo', overall + ' %', '#2f7df6'], ['Completate', String(cnt['Completata']), '#2fb457'], ['In corso', String(cnt['In corso']), '#2f7df6'], ['In ritardo', String(cnt['In ritardo']), '#e5384a'], ['Non iniziate', String(cnt['Non iniziata']), '#8e8e98']];
  var tg = 10, tl = (tw - tg * (tiles.length - 1)) / tiles.length;
  tiles.forEach(function(t, i){
    var x = M + i * (tl + tg);
    c.out.push('<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + tl.toFixed(1) + '" height="46" rx="8" fill="' + t[2] + '" fill-opacity=".12"/>');
    c.out.push(lyTxt(x + 12, y + 17, t[0], { s:9.5, f:T.muted }));
    c.out.push(lyTxt(x + 12, y + 38, t[1], { s:19, b:1, f:t[2] }));
  });
  y += 62;
  var fr = [0.30, 0.13, 0.09, 0.09, 0.05, 0.07, 0.07, 0.07, 0.13], hd = ['Voce', 'Assegnatario', 'Inizio', 'Fine', 'Giorni', 'Avanz.', 'Atteso', 'Ritardo', 'Stato'], xs = [], acc = M;
  fr.forEach(function(f){ xs.push(acc); acc += f * tw; });
  c.out.push('<rect x="' + M + '" y="' + y + '" width="' + tw + '" height="' + RH + '" fill="' + T.band + '"/>');
  hd.forEach(function(t, i){ var right = (i >= 4 && i <= 7); c.out.push(lyTxt(right ? xs[i] + fr[i] * tw - 8 : xs[i] + 8, y + 15, t, { s:9.5, b:1, f:T.muted, a:right ? 'end' : '' })); });
  y += RH;
  c.arr.forEach(function(q, n){
    var ry = y + n * RH, yc = ry + RH / 2, grp = q.grp, st = lyStatus(q, tdn), ex = lyExpected(q, tdn), late = (st[0] === 'In ritardo' && tdn !== null) ? Math.max(0, tdn - q.e) : 0;
    if(grp) c.out.push('<rect x="' + M + '" y="' + ry + '" width="' + tw + '" height="' + RH + '" fill="' + T.band + '" fill-opacity=".7"/>');
    c.out.push('<line x1="' + M + '" y1="' + (ry + RH) + '" x2="' + (W - M) + '" y2="' + (ry + RH) + '" stroke="' + T.line + '" stroke-opacity=".6"/>');
    var ind = (q.lv - c.top) * 14 + 8;
    c.out.push('<rect x="' + (xs[0] + ind) + '" y="' + (yc - 3.5) + '" width="7" height="7" rx="' + (grp ? 1.5 : 3.5) + '" fill="' + q.hex + '"/>');
    c.out.push(lyTxt(xs[0] + ind + 12, yc + 3.6, lyFit(q.name, fr[0] * tw - ind - 18, 10.5, grp), { s:10.5, b:grp, f:T.text }));
    c.out.push(lyTxt(xs[1] + 8, yc + 3.6, lyFit(q.it.assignee || '', fr[1] * tw - 14, 10, 0), { s:10, f:T.text }));
    c.out.push(lyTxt(xs[2] + 8, yc + 3.6, lyDateTxt(q.sIso), { s:10, f:T.text }));
    c.out.push(lyTxt(xs[3] + 8, yc + 3.6, q.ms ? '' : lyDateTxt(q.eIso), { s:10, f:T.text }));
    c.out.push(lyTxt(xs[4] + fr[4] * tw - 8, yc + 3.6, q.ms ? '' : String(Math.max(1, workBetween(P.calendar, q.s, q.e))), { s:10, f:T.text, a:'end' }));
    c.out.push(lyTxt(xs[5] + fr[5] * tw - 8, yc + 3.6, q.pr + ' %', { s:10, b:1, f:T.text, a:'end' }));
    c.out.push(lyTxt(xs[6] + fr[6] * tw - 8, yc + 3.6, ex === null ? '' : ex + ' %', { s:10, f:T.muted, a:'end' }));
    c.out.push(lyTxt(xs[7] + fr[7] * tw - 8, yc + 3.6, late ? '+' + late + ' gg' : '', { s:10, b:1, f:'#e5384a', a:'end' }));
    c.out.push('<rect x="' + (xs[8] + 8) + '" y="' + (yc - 8.5) + '" width="' + Math.min(86, fr[8] * tw - 14) + '" height="17" rx="8.5" fill="' + st[1] + '" fill-opacity=".16"/>');
    c.out.push(lyTxt(xs[8] + 8 + Math.min(86, fr[8] * tw - 14) / 2, yc + 3.3, st[0], { s:9, b:1, f:st[1], a:'middle' }));
  });
  c.gTop = 0;
  return y + c.arr.length * RH + 4;
}
function lyNotShown(o){   /* con «Tutti i livelli», dichiara gli item che un layout temporale non può disegnare */
  if(o.levels && o.levels !== 'all') return '';
  var ind = 0, und = 0;
  P.items.forEach(function(it){
    if(it.type === 'indication'){ ind++; return; }
    var s = toDN(it.start); if(isNaN(s)) und++;
  });
  var t = [];
  if(und) t.push(und + (und === 1 ? ' item senza date' : ' item senza date'));
  if(ind) t.push(ind + (ind === 1 ? ' indicazione' : ' indicazioni'));
  return t.length ? 'Non rappresentati in questo layout: ' + t.join(', ') + '.' : '';
}
function expExtraSpan(){   /* estensione di periodi e marker personali visibili, in giorni: [min, max] oppure null */
  var lo = 1e9, hi = -1e9;
  if(P.view.periodBand !== false) (P.periods || []).forEach(function(pr){ if(!pr || pr.hidden) return; var s0 = pr.start ? toDN(pr.start) : NaN, e0 = pr.end ? toDN(pr.end) : NaN; if(isNaN(s0) || isNaN(e0)) return; if(s0 < lo) lo = s0; if(e0 > hi) hi = e0; });
  (P.markers || []).forEach(function(m){
    if(!m || m.hidden || P.view.markersOff || m.kind !== 'custom' || !m.date) return;
    var s0 = toDN(m.date), e0 = m.dateEnd ? toDN(m.dateEnd) : s0; if(isNaN(s0)) return; if(isNaN(e0)) e0 = s0;
    if(s0 < lo) lo = s0; if(e0 > hi) hi = e0;
  });
  return hi < lo ? null : [lo, hi];
}
/* inizio al lunedì (la settimana precedente se il primo elemento parte di lunedì), fine alla domenica (la successiva se l'ultimo elemento termina di domenica) */
function expMargin(first, last){ var a = mondayOf(first), b = mondayOf(last) + 6; if(a === first) a -= 7; if(b === last) b += 7; return [a, b]; }
function expWeekSnap(a, b){ return [mondayOf(a), mondayOf(b) + 6]; }   /* ogni esportazione parte da un lunedì e termina a una domenica */
function expRange(o){   /* intervallo scelto in giorni [a, b], oppure null (tutto) oppure {error} */
  var ry, ia, ib, pr, k;
  if(o.area === 'active'){ var ar = activeRange(); return ar ? [ar[0], ar[1]] : { error:'Il progetto non ha date da esportare.' }; }
  if(o.area === 'period'){
    for(k = 0; k < (P.periods || []).length; k++) if(P.periods[k].uid === o.period) pr = P.periods[k];
    if(!pr && (P.periods || []).length && !o.period) pr = P.periods[0];
    if(!pr) return { error:'Seleziona un periodo.' };
    ia = toDN(pr.start); ib = toDN(pr.end || pr.start);
    if(isNaN(ia) || isNaN(ib)) return { error:'Il periodo selezionato non ha date.' };
    return [Math.min(ia, ib), Math.max(ia, ib)];
  }
  if(o.area === 'custom' || (o.from && o.to && isNativeLay(o))){
    ry = +todayISO().slice(0, 4); ia = parseDateText(o.from, ry, P); ib = parseDateText(o.to, ry, P);
    if(!ia || !ib) return { error:'Intervallo di date non valido.' };
    ia = toDN(ia); ib = toDN(ib); if(isNaN(ia) || isNaN(ib) || ib < ia) return { error:'Intervallo di date non valido: la data finale precede quella iniziale.' };
    return [ia, ib];
  }
  return null;
}
function expLayout(o){
  var cfg = LAY_CFG[o.layout]; if(!cfg) return null;
  var arr = lyData(o, cfg.def); if(!arr.length) return { error:'Non ci sono item da esportare con questa selezione di livelli.' };
  var dims = LAY_SIZES[o.size] || LAY_SIZES.slide, W = dims[0], Hmin = dims[1], M = 40, virt = virtOn(), a = 1e9, b = -1e9, top = 99, k, pa, pb;
  arr.forEach(function(q){ if(q.s < a) a = q.s; if(q.e > b) b = q.e; if(q.lv < top) top = q.lv; });
  var rgx = expRange(o);
  if(rgx && rgx.error) return rgx;
  if(rgx){
    a = rgx[0]; b = rgx[1];
    if(o.area === 'active'){ var xe2 = expExtraSpan(); if(xe2){ if(xe2[0] < a) a = xe2[0]; if(xe2[1] > b) b = xe2[1]; } pa = expMargin(a, b); a = pa[0]; b = pa[1]; }
    arr = arr.filter(function(q){ return q.e >= a && q.s <= b; }); if(!arr.length) return { error:'Nessun item nell\'intervallo indicato.' };
  }else{ pa = expMargin(a, b); a = pa[0]; b = pa[1]; }
  pa = expWeekSnap(a, b); a = pa[0]; b = pa[1];
  if(o.layout === 'lanes' || o.layout === 'phases' || o.layout === 'mline'){   /* livello di partenza: il primo con almeno due voci (altrimenti un unico contenitore occuperebbe tutto) */
    var cnt = {}, lvs; arr.forEach(function(q){ if(!q.ms) cnt[q.lv] = (cnt[q.lv] || 0) + 1; });
    lvs = Object.keys(cnt).map(Number).sort(function(x, y){ return x - y; });
    for(k = 0; k < lvs.length; k++) if(cnt[lvs[k]] >= 2){ top = lvs[k]; break; }
  }
  var cs = window.getComputedStyle(document.documentElement), light = o.theme === 'light';
  function cv(n, d){ var v = (cs.getPropertyValue(n) || '').trim(); return light || !v ? d : v; }
  var T = { bg:cv('--panel', '#ffffff'), text:cv('--text', '#1c1c1e'), muted:cv('--muted', '#6c6c72'), line:cv('--line', '#e4e4ea'), band:cv('--bg', '#f2f2f5') };
  var font = light ? "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif" : (cv('--font', '') || "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif").replace(/"/g, "'");
  var c = { arr:arr, top:top, a:a, b:b, W:W, M:M, T:T, virt:virt, lw:cfg.lw, out:[], gx:[], gTop:0, L:M + cfg.lw, R:W - M - cfg.rw, opt:o };
  c.x = function(dn){ return c.L + (dn - c.a) / (c.b - c.a + 1) * (c.R - c.L); };
  var y = M, ttl = o.title ? (String(o.titleText || '').trim() || P.project.title || 'Nuovo progetto') : '';
  if(o.title){
    c.out.push(lyTxt(M, y + 20, ttl, { s:24, b:1, f:T.text }));
    c.out.push(lyTxt(M, y + 40, (virt || o.layout === 'report' ? '' : lyShort(fromDN(a)) + ' ' + fromDN(a).slice(2, 4) + ' – ' + lyShort(fromDN(b)) + ' ' + fromDN(b).slice(2, 4) + ' · ') + (P.rev && o.hdrRev !== false ? 'Rev. ' + revText(P.rev) + ' · ' : '') + (o.hdrDate !== false ? 'Esportato il ' + fmtReal(todayISO()) + ' · ' : '') + arr.length + ' item', { s:11.5, f:T.muted }));
    y += 62;
  }
  c.y = y;
  var fn = { lanes:lyLanesLayout, phases:lyPhasesLayout, mline:lyMlineLayout, status:lyStatusLayout, quarter:lyQuarterLayout, report:lyReportLayout }[o.layout];
  var bottom = fn(c), nots = lyNotShown(o);
  if(nots){ bottom += 6; c.out.push(lyTxt(M, bottom + 8, nots, { s:9, f:T.muted })); bottom += 14; }
  var H = Math.max(Hmin, Math.round(bottom + M + 10)), gEnd = Math.min(H - M, Math.round(bottom + 6));
  var back = [];
  if(!o.transp) back.push('<rect width="' + W + '" height="' + H + '" fill="' + T.bg + '"/>');
  c.gx.forEach(function(gx){ back.push('<line x1="' + gx.toFixed(1) + '" y1="' + c.gTop + '" x2="' + gx.toFixed(1) + '" y2="' + gEnd + '" stroke="' + T.line + '" stroke-opacity=".7"/>'); });
  var tdn = todayDN(P);
  if(o.today !== false && o.layout !== 'report' && tdn !== null && tdn >= c.a && tdn <= c.b){
    var tx = c.x(tdn + 0.5);
    back.push('<line x1="' + tx.toFixed(1) + '" y1="' + c.gTop + '" x2="' + tx.toFixed(1) + '" y2="' + gEnd + '" stroke="#e5384a" stroke-width="1.5" stroke-dasharray="4 3"/>');
    back.push('<text x="' + (tx + 4).toFixed(1) + '" y="' + (c.gTop + 11) + '" font-size="8.5" font-weight="700" fill="#e5384a" stroke="' + T.bg + '" stroke-width="3" paint-order="stroke">Oggi</text>');
  }
  var foot = lyTxt(W - M, H - 14, (o.hdrDate !== false ? 'Esportato il ' + fmtReal(todayISO()) : ''), { s:8.5, f:T.muted, a:'end' });
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="' + lyEsc(font) + '">' + back.join('') + c.out.join('') + (o.title ? foot : '') + '</svg>';
  return { svg:svg, w:W, h:H };
}
/* dimensioni e intervallo; restituisce null se non c'è nulla da esportare */
var NAME_EXP_MAX = 560;
function exportDateWidths(vr){   /* in stampa i pulsanti calendario e lucchetto spariscono (il lucchetto resta solo se attivo): le colonne data si accorciano */
  var out = {}, locked = {};
  vr.forEach(function(i){ var it = P.items[i]; if(it.lockStart) locked.start = true; if(it.lockEnd) locked.end = true; });
  COLS.forEach(function(c){ if(c.lock) out[c.id] = locked[c.id] ? 118 : 96; });
  return out;
}
function exportNameWidth(){   /* larghezza (non scalata) della colonna Nome per mostrare per intero il nome più lungo, fino a un tetto */
  var cells = document.querySelectorAll('#itemsBody .row[data-uid] .c-name'), w = 0, i, t, tw, cl, need, rg = document.createRange(), zk = Math.min(140, Math.max(80, +prefs.itemScale || 100)) / 100;
  for(i = 0; i < cells.length; i++){
    t = cells[i].querySelector('.t'); if(!t) continue;
    rg.selectNodeContents(t); tw = rg.getBoundingClientRect().width; cl = cells[i].getBoundingClientRect();
    need = (t.getBoundingClientRect().left - cl.left) + tw + 34;
    if(need > w) w = need;
  }
  return Math.min(NAME_EXP_MAX, Math.max(NAME_MIN, Math.ceil(w / zk)));
}
function expBuild(o){   /* nei progetti Roadmap la timeline Gantt è nascosta: per i layout che la leggono dal video si mostra per il tempo del calcolo */
  if(isNativeLay(o) || projKind(P) !== 'roadmap') return expBuild0(o);
  var root = document.documentElement; root.setAttribute('data-kind', 'schedule');
  try{ return expBuild0(o); } finally{ root.setAttribute('data-kind', 'roadmap'); }
}
function expBuild0(o){
  if(isNativeLay(o)) return expLayout(o);
  var g = ui.geo, cv = $('#tlCv'), head = $('#tlHead'), vr = visRows(), n = vr.length, iw = $('#itemsWrap'), ic = $('#itemsCols'), ib = $('#itemsBody');
  if(!g || !cv || !head || !n || !iw || !ic || !ib) return null;
  var rowEl = cv.querySelector('.trow'), rowH = rowEl ? rowEl.getBoundingClientRect().height : 32, headH0 = head.getBoundingClientRect().height, bodyH = Math.round(n * rowH);
  var x0 = 0, x1 = g.W, k, ar, a, b;
  if(o.area === 'active'){
    ar = activeRange();
    if(ar){
      var f0 = ar[0], l0 = ar[1], xe = expExtraSpan();
      /* barre ed etichette (anche fuori dalla barra) devono stare per intero nell'area */
      Array.prototype.forEach.call(cv.querySelectorAll('.trow'), function(tr, ti){
        if(ti >= n) return;
        Array.prototype.forEach.call(tr.querySelectorAll('.bx'), function(el){
          if(el.classList.contains('area')) return;
          var l = el.offsetLeft, r = l + el.offsetWidth; if(!r) return;
          var dl = Math.floor(l / g.px + 1e-6) + g.a, dr2 = Math.ceil(r / g.px - 1e-6) + g.a - 1;
          if(dl < f0) f0 = dl; if(dr2 > l0) l0 = dr2;
        });
      });
      if(xe){ if(xe[0] < f0) f0 = xe[0]; if(xe[1] > l0) l0 = xe[1]; }
      var mg = expMargin(f0, l0);
      x0 = Math.max(0, (mg[0] - g.a) * g.px); x1 = Math.min(g.W, (mg[1] - g.a + 1) * g.px);
    }
  }
  else if(o.area === 'custom' || o.area === 'period'){
    ar = expRange(o); if(ar && ar.error) return ar;
    a = ar[0]; b = ar[1];
    x0 = Math.max(0, (a - g.a) * g.px); x1 = Math.min(g.W, (b - g.a + 1) * g.px);
    if(x1 <= x0) return { error:'L\'intervallo di date è esterno alla timeline.' };
  }
  { var wa = expWeekSnap(Math.floor(x0 / g.px + 1e-6) + g.a, Math.ceil(x1 / g.px - 1e-6) + g.a - 1);   /* da lunedì a domenica */
    x0 = Math.max(0, (wa[0] - g.a) * g.px); x1 = Math.min(g.W, (wa[1] - g.a + 1) * g.px); }
  x0 = Math.floor(x0); x1 = Math.ceil(x1);
  /* colonne dell'elenco: «come a schermo» oppure scelta dell'utente */
  var colList = null;
  if(Array.isArray(o.cols)){ var byC = {}; COLS.forEach(function(c){ byC[c.id] = c; }); colList = [byC.name]; colOrderIds().forEach(function(id){ if(o.cols.indexOf(id) >= 0) colList.push(byC[id]); }); }   /* tutte le colonne sono selezionabili, anche se nascoste a schermo */
  var nameW = o.items ? exportNameWidth() : NAME_MIN, Wt = x1 - x0, gi = gridInfo(colList, nameW, o.items ? exportDateWidths(vr) : null), Wi = o.items ? gi.min : 0;   /* la colonna Nome si adatta al nome più lungo (con un tetto), così in stampa non resta tagliata */
  /* intestazione della timeline: si possono omettere periodi e marker, e la fascia si accorcia di conseguenza */
  var tlrH = (head.querySelector('.tlr') ? head.querySelector('.tlr').getBoundingClientRect().height : 0), pbEl = head.querySelector('.pbnd'), msEl = head.querySelector('.mstrip');
  var pbH = pbEl ? pbEl.getBoundingClientRect().height : 0, msH = msEl ? msEl.getBoundingClientRect().height : 0, mklv = +document.documentElement.style.getPropertyValue('--mkl') || 0;
  var kindOfM = {}; (P.markers || []).forEach(function(m){ kindOfM[m.uid] = m.kind; });
  var keepM = function(el){ var kk = kindOfM[el.getAttribute('data-m')] || el.getAttribute('data-k'); return kk === 'today' ? o.today !== false : o.lMk !== false; };
  var hideBand = o.lPer === false && !!pbEl;
  var hc = head.cloneNode(true); hc.removeAttribute('id');
  if(o.today === false) Array.prototype.forEach.call(hc.querySelectorAll('.tlc.tod'), function(el){ el.classList.remove('tod'); el.style.background = ''; });
  Array.prototype.slice.call(hc.querySelectorAll('[data-m]')).forEach(function(el){ if(!keepM(el)) el.remove(); });
  var hideStrip = !!msEl && hc.querySelectorAll('.mtag').length === 0;
  var tlrs = head.querySelectorAll('.tlr'), hr0 = head.getBoundingClientRect().top, mt = 1e9, topBlank = 0;
  Array.prototype.forEach.call(tlrs, function(e){ mt = Math.min(mt, e.getBoundingClientRect().top - hr0); });
  if(tlrs.length && mt < 1e8) topBlank = Math.max(0, Math.round(mt - 8));   /* la fascia ha un'altezza minima: nell'immagine si toglie lo spazio vuoto sopra la prima riga */
  var headH = Math.round(headH0 - (hideBand ? pbH : 0) - (hideStrip ? msH : 0) - topBlank);
  var Ht = o.title ? Math.round(rowH * 2.1) : 0, W = Wi + Wt, H = Ht + headH + bodyH;
  var root = document.createElement('div'); root.className = 'exroot';
  Array.prototype.forEach.call(document.documentElement.attributes, function(at){
    if(at.name === 'class') root.className = 'exroot ' + at.value; else if(at.name === 'style') root.style.cssText = at.value; else if(at.name.indexOf('data-') === 0) root.setAttribute(at.name, at.value);
  });
  if(o.theme === 'light') root.setAttribute('data-theme', 'light');
  if(hideBand){ root.classList.remove('hasband'); root.style.setProperty('--pbh', '0px'); }
  if(hideStrip) root.style.setProperty('--mkl', '0');
  var tr = !!o.transp && (o.fmt === 'png' || o.fmt === 'svg'); if(tr) root.classList.add('extransp');
  root.style.cssText += ';position:relative;display:block;margin:0;overflow:hidden;width:' + W + 'px;height:' + H + 'px;background:' + (tr ? 'transparent' : 'var(--bg)') + ';color:var(--text)';
  if(o.title){
    var tt = document.createElement('div'); tt.style.cssText = 'height:' + Ht + 'px;box-sizing:border-box;padding:0 ' + Math.round(rowH * .5) + 'px;display:flex;flex-direction:column;justify-content:center;border-bottom:1px solid var(--line);background:' + (tr ? 'transparent' : 'var(--panel)') + '';
    var t1 = document.createElement('div'); t1.style.cssText = 'font-weight:650;font-size:calc(17px*var(--k));line-height:1.25'; t1.textContent = String(o.titleText || '').trim() || P.project.title || 'Nuovo progetto';
    var t2 = document.createElement('div'); t2.style.cssText = 'color:var(--muted);font-size:calc(10.5px*var(--k));margin-top:2px';
    t2.textContent = [(o.hdrRev !== false && P.rev ? 'Rev. ' + revText(P.rev) : ''), (o.hdrDate !== false ? 'Esportato il ' + fmtReal(todayISO()) : '')].filter(Boolean).join(' · ');   /* nessuna indicazione del software o dello sviluppatore nel documento esportato */
    tt.appendChild(t1); tt.appendChild(t2); root.appendChild(tt);
  }
  var grid = document.createElement('div'); grid.style.cssText = 'display:flex;align-items:flex-start;width:' + W + 'px;height:' + (headH + bodyH) + 'px';
  if(o.items){
    var ps = document.createElement('section'); ps.className = 'panel'; ps.id = 'pItems';
    ps.style.cssText = 'width:' + Wi + 'px;flex:none;display:block;position:relative;overflow:hidden;box-sizing:border-box;border:0;border-right:1px solid var(--line);height:' + (headH + bodyH) + 'px';
    var wr = document.createElement('div'); wr.className = 'iwrap'; wr.id = 'itemsWrap'; wr.style.cssText = iw.style.cssText + ';overflow:hidden;display:block;position:relative;flex:none;width:' + Wi + 'px';
    wr.style.setProperty('--gcols', gi.tpl); wr.style.setProperty('--gmin', gi.min + 'px');
    var cc, bc;
    if(colList){   /* elenco ricostruito con le colonne scelte (indipendente da quelle visibili a schermo) */
      cc = ic.cloneNode(false); cc.style.position = 'static';
      cc.appendChild(h('div',{ class:'c c-id s1', text:'#' }));
      colList.forEach(function(c){ cc.appendChild(h('div',{ class:'c c-' + c.id + (c.id === 'name' ? ' s2' : ''), text:c.label })); });
      bc = ib.cloneNode(false);
      vr.forEach(function(i){ bc.appendChild(itemRowEl(P.items[i], i, colList)); });
    } else { cc = ic.cloneNode(true); cc.style.position = 'static'; bc = ib.cloneNode(true); }
    Array.prototype.slice.call(bc.querySelectorAll('.row.add')).forEach(function(r){ r.remove(); });
    Array.prototype.slice.call(bc.querySelectorAll('.calb,button[data-lock],.lockb')).forEach(function(r){ if(!r.classList.contains('on') && r.getAttribute('aria-pressed') !== 'true') r.remove(); });
    Array.prototype.slice.call(bc.querySelectorAll('.sel,.cur,.active,.drop')).forEach(function(r){ r.classList.remove('sel', 'cur', 'active', 'drop'); });
    bc.style.cssText = 'position:relative;min-height:0;padding-bottom:0;height:' + bodyH + 'px;overflow:hidden';
    cc.style.height = headH + 'px';
    wr.appendChild(cc); wr.appendChild(bc); ps.appendChild(wr); grid.appendChild(ps);
  }
  var pt = document.createElement('section'); pt.className = 'panel'; pt.id = 'pTimeline';
  pt.style.cssText = 'width:' + Wt + 'px;flex:none;display:block;position:relative;overflow:hidden;box-sizing:border-box;border:0;height:' + (headH + bodyH) + 'px';
  var inner = document.createElement('div'); inner.style.cssText = 'position:relative;margin-left:' + (-x0) + 'px;width:' + g.W + 'px';
  hc.style.cssText = 'position:relative;overflow:visible;margin:0;width:' + g.W + 'px;height:' + headH + 'px';
  if(hideBand){ var pb2 = hc.querySelector('.pbnd'); if(pb2) pb2.remove(); }
  if(hideStrip){
    var ms2 = hc.querySelector('.mstrip'); if(ms2) ms2.remove();
    Array.prototype.slice.call(hc.querySelectorAll('.tlr,.pbnd')).forEach(function(r){
      var bt = r.style.bottom || '';
      if(r.classList.contains('pbnd')) r.style.bottom = '0px';
      else r.style.bottom = bt.replace(/\*(\d+)\s*\+/, function(m0, v){ return '*' + Math.max(0, (+v) - mklv) + ' +'; });
    });
  }
  if(o.lCal === false) Array.prototype.slice.call(hc.querySelectorAll('.tlc.hol,.tlc.nw')).forEach(function(r){ r.classList.remove('hol', 'nw'); });
  var inn = hc.querySelector('#tlIn'); if(inn){ inn.style.transform = ''; }
  var liveSt = head.querySelectorAll('.stk'), cloneSt = hc.querySelectorAll('.stk');
  for(k = 0; k < cloneSt.length; k++){
    var sp = cloneSt[k].firstChild, lsp = liveSt[k] && liveSt[k].firstChild; if(!sp || !lsp) continue;
    var l = +cloneSt[k].getAttribute('data-l'), w = +cloneSt[k].getAttribute('data-w'), off = Math.round(stkOff(l, w, lsp.offsetWidth, x0, Wt));
    sp.style.transform = off ? 'translateX(' + off + 'px)' : '';
  }
  var bd = document.createElement('div'); bd.className = 'body'; bd.id = 'tlBody'; bd.style.cssText = 'overflow:visible;flex:none;position:relative;width:' + g.W + 'px;height:' + bodyH + 'px';
  var cc2 = cv.cloneNode(true); cc2.style.cssText = 'position:relative;width:' + g.W + 'px;height:' + bodyH + 'px;min-height:0';
  Array.prototype.slice.call(cc2.querySelectorAll('.trow')).forEach(function(r, i){ if(i >= n) r.remove(); else r.classList.remove('sel'); });
  Array.prototype.slice.call(cc2.querySelectorAll('.ldot,.tsel,.tsnap')).forEach(function(r){ r.remove(); });
  Array.prototype.slice.call(cc2.querySelectorAll('[data-m]')).forEach(function(el){ if(!keepM(el)) el.remove(); });
  if(o.today === false) Array.prototype.slice.call(cc2.querySelectorAll('.ttod')).forEach(function(el){ el.remove(); });
  if(o.lCal === false) Array.prototype.slice.call(cc2.querySelectorAll('.tnw,.thol')).forEach(function(r){ r.remove(); });
  if(o.lDep === false) Array.prototype.slice.call(cc2.querySelectorAll('.tdeps')).forEach(function(r){ r.remove(); });
  bd.appendChild(cc2); inner.appendChild(hc); inner.appendChild(bd); pt.appendChild(inner); grid.appendChild(pt); root.appendChild(grid);
  var wrap = document.createElement('div'); wrap.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  var st = document.createElement('style'); st.textContent = expCss() + (tr ? EXP_TRANSP_CSS : ''); wrap.appendChild(st); wrap.appendChild(root);
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><foreignObject x="0" y="0" width="' + W + '" height="' + H + '">' + new XMLSerializer().serializeToString(wrap) + '</foreignObject></svg>';
  return { svg:svg, w:W, h:H, meta:{ d0:Math.round(x0 / g.px) + g.a, d1:Math.round(x1 / g.px) + g.a - 1, top:Ht + headH, rowH:rowH, rows:vr.map(function(i){ return P.items[i].uid; }) } };
}
/* scala del raster: immagini = larghezza finale in pixel; PDF = risoluzione in dpi sulla carta */
function expScale(o, b){
  var s, maxSide = 15000, maxArea = 90e6, note = '';
  try{ if(window.matchMedia && window.matchMedia('(pointer: coarse)').matches){ maxSide = 8192; maxArea = 16e6; } }catch(e0){}   /* smartphone e tablet: limiti del canvas di iOS e Android */
  if(o.fmt === 'pdf'){
    var SZ = { a4:[595.28, 841.89], a3:[841.89, 1190.55] }, sz = SZ[o.paper] || SZ.a4, land = o.orient === 'land' || (o.orient !== 'port' && b.w >= b.h), aw = (land ? sz[1] : sz[0]) - 48, ah = (land ? sz[0] : sz[1]) - 48;
    var f = o.paper === 'chart' ? 0.75 : (o.fit === 'width' || o.layout === 'perphase') ? aw / b.w : Math.min(aw / b.w, ah / b.h);   /* «come il grafico»: la pagina ha le dimensioni del grafico (1 px = 0,75 pt) */
    s = (+o.dpi || 300) / 72 * f;
  } else s = Math.max(1, +o.px || 3000) / b.w;
  var want = s;
  if(b.w * s > maxSide) s = maxSide / b.w; if(b.h * s > maxSide) s = Math.min(s, maxSide / b.h);
  if(b.w * s * b.h * s > maxArea) s = Math.sqrt(maxArea / (b.w * b.h));
  if(s < want - 0.001) note = 'La risoluzione è stata ridotta per i limiti del browser: l\'immagine è molto grande (' + Math.round(b.w * s) + ' × ' + Math.round(b.h * s) + ' px). Per un risultato leggibile comprimi i gruppi (Mostra fino al livello…), riduci le colonne oppure scegli un layout per fasi o il PDF.';
  return { s:s, note:note };
}
function expCanvas(o, bIn){
  return new Promise(function(res, rej){
    var b = bIn || expBuild(o);
    if(!b) return rej(new Error('Non ci sono item da esportare.'));
    if(b.error) return rej(new Error(b.error));
    var sc = expScale(o, b), s = sc.s, note = sc.note;
    var img = new Image();
    img.onload = function(){
      try{
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.w * s)); c.height = Math.max(1, Math.round(b.h * s));
        var ctx = c.getContext('2d'); if(!(o.transp && o.fmt === 'png')){ ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        c.__bw = b.w; c.__bh = b.h;
        res({ canvas:c, note:note, w:b.w, h:b.h, s:s, meta:b.meta });
      }catch(e){ rej(e); }
    };
    img.onerror = function(){ rej(new Error('Il browser non ha potuto generare l\'immagine.')); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b.svg);
  });
}
function canvasBlob(c, mime, q){
  return new Promise(function(res, rej){
    try{ c.toBlob(function(bl){ if(bl) res(bl); else rej(new Error('Immagine troppo grande per il browser: riduci la risoluzione.')); }, mime, q); }
    catch(e){ rej(new Error('Il browser ha bloccato la lettura dell\'immagine (' + (e && e.name || 'errore') + ').')); }
  });
}
function dataUrlBytes(u){ var bs = atob(u.split(',')[1]), a = new Uint8Array(bs.length), i; for(i = 0; i < bs.length; i++) a[i] = bs.charCodeAt(i); return a; }
function pdfHex(s){ var o = 'FEFF', i; s = String(s); for(i = 0; i < s.length; i++) o += ('0000' + s.charCodeAt(i).toString(16)).slice(-4); return '<' + o + '>'; }
function expPdf(cs, o){
  if(!Array.isArray(cs)) cs = [cs];
  var SZ = { a4:[595.28, 841.89], a3:[841.89, 1190.55] }, sz = SZ[o.paper] || SZ.a4, m = 24, pages = [], single = o.layout === 'perphase';
  cs.forEach(function(c){
    var CW = c.width, CH = c.height, land = o.orient === 'land' || (o.orient !== 'port' && CW >= CH), pw = land ? sz[1] : sz[0], ph = land ? sz[0] : sz[1], aw = pw - 2 * m, ah = ph - 2 * m, f, y, sh;
    if(o.paper === 'chart'){ var cw0 = c.__bw ? c.__bw * 0.75 : CW * 72 / (+o.dpi || 300), ch0 = c.__bh ? c.__bh * 0.75 : CH * 72 / (+o.dpi || 300); pages.push({ c:c, CW:CW, sy:0, sh:CH, w:cw0, h:ch0, pw:cw0, ph:ch0, mm:0 }); return; }
    if(o.fit === 'width' && !single){ f = aw / CW; var slice = Math.max(1, Math.floor(ah / f)); for(y = 0; y < CH; y += slice){ sh = Math.min(slice, CH - y); pages.push({ c:c, CW:CW, sy:y, sh:sh, w:aw, h:sh * f, pw:pw, ph:ph }); } }
    else { f = Math.min(aw / CW, ah / CH); pages.push({ c:c, CW:CW, sy:0, sh:CH, w:CW * f, h:CH * f, pw:pw, ph:ph }); }
  });
  var chunks = [], pos = 0, offs = [];
  function put(x){ var b = typeof x === 'string' ? (function(){ var a = new Uint8Array(x.length), i; for(i = 0; i < x.length; i++) a[i] = x.charCodeAt(i) & 255; return a; })() : x; chunks.push(b); pos += b.length; }
  function obj(n, body){ offs[n] = pos; put(n + ' 0 obj\n' + body + '\nendobj\n'); }
  var nObj = 2 + pages.length * 3 + 1, info = nObj, kids = [], i, imgs = [];
  for(i = 0; i < pages.length; i++){
    var pg = pages[i], cc = document.createElement('canvas'); cc.width = pg.CW; cc.height = pg.sh;
    var cx = cc.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cc.width, cc.height); cx.drawImage(pg.c, 0, pg.sy, pg.CW, pg.sh, 0, 0, pg.CW, pg.sh);
    imgs.push(dataUrlBytes(cc.toDataURL('image/jpeg', 0.95)));
  }
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  for(i = 0; i < pages.length; i++) kids.push((3 + i * 3) + ' 0 R');
  obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages.length + ' >>');
  for(i = 0; i < pages.length; i++){
    var pgn = 3 + i * 3, cont = pgn + 1, im = pgn + 2, p2 = pages[i], x = (p2.pw - p2.w) / 2, yy = p2.ph - (p2.mm === undefined ? m : p2.mm) - p2.h;
    obj(pgn, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + p2.pw.toFixed(2) + ' ' + p2.ph.toFixed(2) + '] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + cont + ' 0 R >>');
    var cs2 = 'q ' + p2.w.toFixed(2) + ' 0 0 ' + p2.h.toFixed(2) + ' ' + x.toFixed(2) + ' ' + yy.toFixed(2) + ' cm /Im0 Do Q';
    obj(cont, '<< /Length ' + cs2.length + ' >>\nstream\n' + cs2 + '\nendstream');
    offs[im] = pos; put(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + p2.CW + ' /Height ' + p2.sh + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + imgs[i].length + ' >>\nstream\n'); put(imgs[i]); put('\nendstream\nendobj\n');
  }
  obj(info, '<< /Title ' + pdfHex(P.project.title || 'Progetto') + ' /Creator ' + pdfHex(APP.name + ' ' + APP.version) + ' /Producer ' + pdfHex(APP.name) + ' /Author ' + pdfHex(prefs.author || APP.author) + ' >>');
  var xr = pos, total = info + 1;
  var t = 'xref\n0 ' + total + '\n0000000000 65535 f \n', q;
  for(q = 1; q < total; q++) t += ('0000000000' + offs[q]).slice(-10) + ' 00000 n \n';
  t += 'trailer\n<< /Size ' + total + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
  put(t);
  var blob = new Blob(chunks, { type:'application/pdf' }); blob.pageCount = pages.length; return blob;
}
/* una pagina per fase: ogni gruppo di livello 1 apre una pagina, con intestazione ripetuta */
function expPhasePages(r){
  var meta = r.meta, c = r.canvas, s = r.s, rows = meta.rows, starts = [], k, it, i;
  for(k = 0; k < rows.length; k++){ i = findIdx(P, rows[k]); it = P.items[i]; if(k === 0 || (it.level === 1 && it.type === 'group')) starts.push(k); }
  if(starts.length < 2) return { error:'Non ci sono fasi: servono almeno due gruppi di livello 1.' };
  var out = [], topPx = Math.round(meta.top * s);
  starts.forEach(function(a, n){
    var bEnd = n + 1 < starts.length ? starts[n + 1] : rows.length, y0 = topPx + Math.round(a * meta.rowH * s), y1 = n + 1 < starts.length ? topPx + Math.round(bEnd * meta.rowH * s) : c.height;
    var pc = document.createElement('canvas'); pc.width = c.width; pc.height = topPx + (y1 - y0);
    var cx = pc.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, pc.width, pc.height);
    cx.drawImage(c, 0, 0, c.width, topPx, 0, 0, c.width, topPx); cx.drawImage(c, 0, y0, c.width, y1 - y0, 0, topPx, c.width, y1 - y0);
    out.push(pc);
  });
  return { pages:out };
}

