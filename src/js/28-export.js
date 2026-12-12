/* ===================== 0.6.0 · Esportazione (PNG, JPEG, PDF, copia come immagine) =====================
   Il disegno è una copia fedele di ciò che si vede (elenco + timeline) serializzata in SVG con foreignObject e
   rasterizzata su canvas; il PDF incorpora la stessa immagine (JPEG) in pagine scritte a mano. Nessuna libreria esterna. */
var EXPD = { fmt:'png', area:'all', items:true, title:true, theme:'screen', px:3000, dpi:300, paper:'chart', orient:'auto', fit:'page', from:'', to:'', period:'', layout:'standard', size:'slide', levels:'all', titleText:'', transp:false, today:true, hdrRev:true, hdrDate:true, cols:null, lCal:true, lMk:true, lPer:true, lDep:true };
function expOpts(){ var o = {}, k, sv = prefs.exp || {}; for(k in EXPD) o[k] = sv[k] !== undefined ? sv[k] : EXPD[k]; return o; }
function isNativeLay(o){ return !!(o && LAY_CFG[o.layout]); }
var EXP_PROFILES = [
  { id:'full', name:'Completo (come a schermo)', o:{ layout:'standard', fmt:'png', cols:null } },
  { id:'client', name:'Committente: sintesi per fasi (PDF A3)', o:{ layout:'phases', fmt:'pdfv', paper:'a3', orient:'land', fit:'page', theme:'light', size:'a3', title:true } },
  { id:'status', name:'Avanzamento (report PDF A4)', o:{ layout:'report', fmt:'pdfv', paper:'a4', orient:'land', fit:'width', theme:'light', size:'a4', title:true } },
  { id:'site', name:'Cantiere: elenco ridotto e barre (PDF A3)', o:{ layout:'standard', fmt:'pdfv', paper:'a3', orient:'land', fit:'width', theme:'light', cols:['start','end','dur','assignee'], lDep:false, title:true } },
  { id:'phases', name:'Una pagina per fase (PDF A4)', o:{ layout:'perphase', fmt:'pdfv', paper:'a4', orient:'land', fit:'page', theme:'light', title:true } },
  { id:'deck', name:'Presentazione: corsie (PNG 16:9)', o:{ layout:'lanes', fmt:'png', size:'slide', px:3000, theme:'light', title:true } }
];
function expProfiles(){ return EXP_PROFILES.map(function(q){ return { id:q.id, name:q.name, o:q.o, builtin:true }; }).concat((P.exportProfiles || []).map(function(q){ return { id:q.uid, name:q.name, o:q.o, builtin:false }; })); }
function expApplyProfile(o, po){ var k; for(k in EXPD) o[k] = (po && po[k] !== undefined) ? po[k] : EXPD[k]; return o; }
function expFileName(ext, o){
  var nm = String(P.project.title || 'Progetto').replace(/[\\\/:*?"<>|]+/g, ' ').trim().replace(/\s+/g, '_') || 'Progetto';
  var tag = o && o.layout && o.layout !== 'standard' ? ({ perphase:'fasi', report:'report' }[o.layout] || o.layout) : '';
  return nm + (P.rev ? '_Rev' + revText(P.rev) : '') + (tag ? '_' + tag : '') + '.' + ext;
}
function downloadBlob(blob, name){
  var a = h('a',{ href:URL.createObjectURL(blob), download:name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2500);
}
var EXP_TRANSP_CSS = '\n.exroot.extransp,.exroot.extransp .panel,.exroot.extransp .iwrap,.exroot.extransp .body,.exroot.extransp .cols,.exroot.extransp .row,.exroot.extransp .trow,.exroot.extransp .tlr,.exroot.extransp #tlHead,.exroot.extransp .tlin,.exroot.extransp .tlc,.exroot.extransp .mstrip,.exroot.extransp .tcv,.exroot.extransp .tlc.nw,.exroot.extransp .tlc.hol{background:transparent!important}'
  + '\n.exroot.extransp .tgrid,.exroot.extransp .tnw,.exroot.extransp .thol,.exroot.extransp .tper{display:none!important}';
function expCss(){
  var out = [], i, j, rules;
  for(i = 0; i < document.styleSheets.length; i++){
    try{ rules = document.styleSheets[i].cssRules; }catch(e){ continue; }
    for(j = 0; j < rules.length; j++) out.push(rules[j].cssText);
  }
  return out.join('\n').replace(/:root/g, '.exroot').replace(/(^|[\s,{}])html(?=[\[.:\s{,])/g, '$1.exroot').replace(/(^|[\s,{}])body(?=[\s{,.:\[])/g, '$1.exroot')
    + '\n.exroot .row[data-uid]{content-visibility:visible!important;contain-intrinsic-size:none!important}.exroot *{animation:none!important;transition:none!important}';
}
/* ===================== 0.7.0 · Layout di esportazione =====================
   Oltre al layout «Standard» (copia fedele della vista) si disegnano direttamente in SVG cinque impaginazioni
   pensate per presentazioni e report: corsie, fasi, linea dei traguardi, stato avanzamento, trimestri. */
var LAYOUTS = [
  ['standard', 'Standard', 'Elenco degli item e timeline come nella vista, con collegamenti e marker.',
    '<rect x="4" y="6" width="14" height="3" rx="1.5" opacity=".35"/><rect x="4" y="13" width="10" height="3" rx="1.5" opacity=".35"/><rect x="4" y="20" width="16" height="3" rx="1.5" opacity=".35"/><rect x="24" y="6" width="22" height="4" rx="2"/><rect x="32" y="13" width="18" height="4" rx="2"/><rect x="40" y="20" width="16" height="4" rx="2" opacity=".55"/>'],
  ['perphase', 'Una pagina per fase', 'Come lo standard, ma ogni gruppo di livello 1 apre una pagina PDF con l\'intestazione ripetuta.',
    '<rect x="3" y="3" width="18" height="24" rx="2" opacity=".25"/><rect x="23" y="3" width="18" height="24" rx="2" opacity=".25"/><rect x="43" y="3" width="18" height="24" rx="2" opacity=".25"/><rect x="6" y="8" width="12" height="3" rx="1.5"/><rect x="26" y="12" width="12" height="3" rx="1.5"/><rect x="46" y="16" width="12" height="3" rx="1.5"/>'],
  ['lanes', 'Corsie', 'Il primo livello con più voci diventa una corsia; tutti gli item sottostanti sono barre, i gruppi annidati barre riepilogative. Adatto a roadmap.',
    '<rect x="3" y="4" width="58" height="9" rx="2" opacity=".18"/><rect x="3" y="16" width="58" height="9" rx="2" opacity=".18"/><rect x="14" y="6" width="22" height="5" rx="2.5"/><rect x="40" y="6" width="16" height="5" rx="2.5" opacity=".6"/><rect x="26" y="18" width="30" height="5" rx="2.5"/>'],
  ['phases', 'Fasi', 'Il livello 1 come frecce di fase, con i traguardi su una linea e il dettaglio di tutti gli altri item sotto.',
    '<polygon points="4,5 24,5 29,11 24,17 4,17"/><polygon points="26,5 46,5 51,11 46,17 26,17 31,11" opacity=".55"/><line x1="4" y1="27" x2="60" y2="27" stroke="currentColor" stroke-width="1" opacity=".4"/><circle cx="14" cy="27" r="2"/><circle cx="40" cy="27" r="2"/>'],
  ['mline', 'Linea dei traguardi', 'I traguardi lungo una linea del tempo, con le fasi sotto la linea e il dettaglio degli altri item.',
    '<line x1="4" y1="14" x2="60" y2="14" stroke="currentColor" stroke-width="1.5" opacity=".5"/><circle cx="12" cy="14" r="2.6"/><circle cx="32" cy="14" r="2.6"/><circle cx="50" cy="14" r="2.6"/><rect x="8" y="3" width="10" height="2.5" rx="1" opacity=".4"/><rect x="28" y="22" width="12" height="2.5" rx="1" opacity=".4"/><rect x="10" y="18" width="36" height="3" rx="1.5" opacity=".7"/>'],
  ['status', 'Stato avanzamento', 'Avanzamento, linea di oggi e stato per ogni riga. Livelli 1–2.',
    '<rect x="4" y="5" width="30" height="4" rx="2" opacity=".3"/><rect x="4" y="5" width="18" height="4" rx="2"/><rect x="14" y="13" width="34" height="4" rx="2" opacity=".3"/><rect x="14" y="13" width="6" height="4" rx="2"/><rect x="24" y="21" width="30" height="4" rx="2" opacity=".3"/><line x1="30" y1="2" x2="30" y2="28" stroke="#e5384a" stroke-width="1.2"/><rect x="52" y="5" width="9" height="4" rx="2" opacity=".5"/>'],
  ['report', 'Report di avanzamento', 'Tabella con riepilogo, avanzamento atteso e ritardo per ogni voce. Nessuna timeline.',
    '<rect x="3" y="3" width="10" height="6" rx="1.5" opacity=".35"/><rect x="15" y="3" width="10" height="6" rx="1.5" opacity=".35"/><rect x="27" y="3" width="10" height="6" rx="1.5" opacity=".35"/><rect x="3" y="13" width="58" height="2" rx="1" opacity=".6"/><rect x="3" y="19" width="58" height="2" rx="1" opacity=".4"/><rect x="3" y="25" width="58" height="2" rx="1" opacity=".4"/>'],
  ['quarter', 'Trimestri', 'Trimestri come colonne e barre sottili con etichetta. Livelli 1–2.',
    '<rect x="3" y="3" width="28" height="5" rx="1.5" opacity=".25"/><rect x="33" y="3" width="28" height="5" rx="1.5" opacity=".25"/><rect x="8" y="12" width="20" height="2.6" rx="1.3"/><rect x="22" y="18" width="24" height="2.6" rx="1.3" opacity=".7"/><rect x="38" y="24" width="18" height="2.6" rx="1.3" opacity=".7"/>']
];
var LAY_SIZES = { slide:[1280, 720], a4:[1123, 794], a3:[1587, 1123], auto:[1280, 0] };
var LAY_CFG = { lanes:{ lw:150, rw:0, def:99 }, phases:{ lw:0, rw:0, def:99 }, mline:{ lw:0, rw:0, def:99 }, status:{ lw:230, rw:170, def:2 }, quarter:{ lw:160, rw:0, def:2 }, report:{ lw:0, rw:0, def:99 } };
function lyEsc(t){ return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function lyW(t, sz, bold){ return String(t).length * sz * (bold ? 0.6 : 0.54); }
function lyFit(t, maxW, sz, bold){ t = String(t); if(lyW(t, sz, bold) <= maxW) return t; var n = Math.floor(maxW / (sz * (bold ? 0.6 : 0.54))) - 1; return n <= 1 ? '' : t.slice(0, n) + '…'; }
function lyShort(iso){ if(virtOn()) return fmtISO(iso); var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? (+m[3]) + ' ' + MESI[+m[2] - 1] : ''; }
function lyHex(p, i){ var cv = itemColorCV(p, i), c = cv.c === 'bianco' ? 'grigio' : cv.c; return PALETTE[c][cv.v === 0 ? 1 : cv.v]; }
function lyTxt(x, y, t, o){
  o = o || {};
  return '<text' + (o.u ? ' class="rm-sym" data-uid="' + lyEsc(o.u) + '"' : '') + ' x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + (o.s || 11) + '"' + (o.b ? ' font-weight="700"' : '') + (o.a ? ' text-anchor="' + o.a + '"' : '') + ' fill="' + (o.f || '#000') + '"' + (o.op ? ' fill-opacity="' + o.op + '"' : '') + '>' + lyEsc(t) + '</text>';
}
function lyData(o, def){
  var p = P, maxLv = o.levels && o.levels !== 'all' ? +o.levels : 99, arr = [], i, it, s, e;   /* «Tutti» include ogni livello (il valore predefinito del layout non limita più) */
  for(i = 0; i < p.items.length; i++){
    it = p.items[i]; if(it.type === 'indication' || it.level > maxLv) continue;
    s = toDN(it.start); e = toDN(it.end || it.start); if(isNaN(s)) continue; if(isNaN(e) || e < s) e = s;
    arr.push({ i:i, it:it, lv:it.level, name:it.barLabel || it.name || '(senza nome)', s:s, e:it.type === 'milestone' ? s : e, grp:isGroupAt(p, i), ms:it.type === 'milestone', pr:it.progress || 0, hex:lyHex(p, i), sIso:it.start, eIso:it.end || it.start });
  }
  return arr;
}
function lyPack(list, ext){
  var rows = [], r; list.sort(function(a, b){ return a.s - b.s || a.e - b.e; });
  list.forEach(function(q){
    var ex = ext(q);
    for(r = 0; r < rows.length && rows[r] + 6 > ex[0]; r++){}
    if(r === rows.length) rows.push(-1e9);
    rows[r] = ex[1]; q.row = r;
  });
  return rows.length;
}
function lyLanes(c){
  var lanes = [], cur = null;
  c.arr.forEach(function(q){
    if(q.lv === c.top){ cur = { h:q, kids:[] }; lanes.push(cur); }
    else if(q.lv > c.top){ if(!cur){ cur = { h:q, kids:[] }; lanes.push(cur); } else cur.kids.push(q); }   /* tutti i discendenti, a qualunque profondità */
  });
  lanes.forEach(function(l){ if(!l.kids.length){ l.kids = [l.h]; l.solo = true; } });
  return lanes;
}
/* intestazione del tempo: settimane, mesi o trimestri secondo la durata; registra le linee della griglia */
function lyAxis(c, y){
  var n = c.b - c.a + 1, px = (c.R - c.L) / n, dn, iso, m, st, step, last = -1e9;
  if(c.virt || n <= 140){
    step = Math.max(1, Math.ceil(36 / (px * 7)));
    for(dn = mondayOf(c.a), st = 0; dn <= c.b; dn += 7, st++){
      if(dn < c.a) continue; c.gx.push(c.x(dn));
      if(st % step) continue;
      c.out.push(lyTxt(c.x(dn) + 3, y + 10, (c.virt ? 'S' + (Math.round((dn - VBASE) / 7) + 1) : 'W' + isoWeek(dn)), { s:9.5, b:1, f:c.T.text }));
      if(!c.virt){ iso = fromDN(dn); c.out.push(lyTxt(c.x(dn) + 3, y + 21, iso.slice(8, 10) + '/' + iso.slice(5, 7), { s:8.5, f:c.T.muted })); }
    }
  }else{
    var q = n > 420;
    for(dn = c.a; dn <= c.b; dn++){
      iso = fromDN(dn); if(iso.slice(8) !== '01') continue; m = +iso.slice(5, 7);
      if(q && (m - 1) % 3) continue;
      c.gx.push(c.x(dn));
      c.out.push(lyTxt(c.x(dn) + 3, y + 10, q ? 'T' + ((m - 1) / 3 + 1) : MESI[m - 1], { s:9.5, b:1, f:c.T.text }));
      if(m === 1 || last < 0){ c.out.push(lyTxt(c.x(dn) + 3, y + 21, iso.slice(0, 4), { s:8.5, f:c.T.muted })); last = dn; }
    }
  }
  c.out.push('<line x1="' + c.L + '" y1="' + (y + 28) + '" x2="' + c.R + '" y2="' + (y + 28) + '" stroke="' + c.T.line + '"/>');
  c.gTop = y + 28;
  return y + 34;
}
/* etichette dei traguardi su più livelli, senza sovrapposizioni */
function lyMsPlace(c, ms, sides){
  var tiers = { u:[], d:[] }, res = [];
  ms.forEach(function(q, k){
    var side = sides.length > 1 ? sides[k % 2] : sides[0], xs = c.x(q.s), nm = lyFit(q.name, 170, 10.5, 1), w = Math.max(lyW(nm, 10.5, 1), lyW(lyShort(q.sIso), 9)) + 4, flip = xs + 5 + w > c.W - c.M, x0 = flip ? xs - 5 - w : xs, x1 = flip ? xs : xs + 5 + w, t = 0, arr = tiers[side];
    while(arr[t] !== undefined && arr[t] + 8 > x0) t++;
    arr[t] = x1; res.push({ q:q, side:side, tier:t, x:xs, flip:flip, nm:nm });
  });
  return { list:res, nu:tiers.u.length, nd:tiers.d.length };
}
function lyMsDraw(c, pl, yLine, below0){
  var TH = 34;
  pl.list.forEach(function(r){
    var xs = r.x, up = r.side === 'u', ty, y1, y2, u = c.live && r.q.it ? r.q.it.uid : null, ua = u ? ' class="rm-sym" data-uid="' + lyEsc(u) + '"' : '';
    if(up){ ty = yLine - 12 - (c.fo || 0) - r.tier * TH; y1 = yLine; y2 = ty - 24; }
    else { ty = below0 + 12 + (c.fo || 0) + r.tier * TH; y1 = yLine; y2 = ty - 12; }
    c.out.push('<line' + ua + ' x1="' + xs.toFixed(1) + '" y1="' + y1 + '" x2="' + xs.toFixed(1) + '" y2="' + (up ? y2 : ty + 10) + '" stroke="' + r.q.hex + '" stroke-opacity=".55" stroke-dasharray="2 2"/>');
    var ax = r.flip ? 'end' : 'start', tx = r.flip ? xs - 5 : xs + 5;
    if(up){ c.out.push(lyTxt(tx, ty - 12, r.nm, { s:10.5, b:1, f:c.T.text, a:ax, u:u })); c.out.push(lyTxt(tx, ty, lyShort(r.q.sIso), { s:9, f:c.T.muted, a:ax, u:u })); }
    else { c.out.push(lyTxt(tx, ty, r.nm, { s:10.5, b:1, f:c.T.text, a:ax, u:u })); c.out.push(lyTxt(tx, ty + 12, lyShort(r.q.sIso), { s:9, f:c.T.muted, a:ax, u:u })); }
  });
  pl.list.forEach(function(r){
    var u = c.live && r.q.it ? r.q.it.uid : null, ua = u ? ' class="rm-sym" data-uid="' + lyEsc(u) + '"' : '', rr = r.q.r || 5.5;
    if(r.q.flag){   /* scadenza: bandierina rossa sull'asse, rivolta dal lato dell'etichetta */
      var d = r.side === 'u' ? -1 : 1, fx = r.x.toFixed(1), fy = yLine;
      c.out.push('<g' + ua + '><title>' + lyEsc(r.q.name + ' · ' + lyDateTxt(r.q.sIso)) + '</title><line x1="' + fx + '" y1="' + fy + '" x2="' + fx + '" y2="' + (fy + d * 13) + '" stroke="' + r.q.hex + '" stroke-width="1.6"/><polygon points="' + fx + ',' + (fy + d * 13) + ' ' + (r.x + 9).toFixed(1) + ',' + (fy + d * 9.5) + ' ' + fx + ',' + (fy + d * 6) + '" fill="' + r.q.hex + '"/><circle cx="' + fx + '" cy="' + fy + '" r="2.6" fill="' + r.q.hex + '" stroke="' + c.T.bg + '" stroke-width="1.5"/></g>');
      return;
    }
    c.out.push('<circle' + ua + ' cx="' + r.x.toFixed(1) + '" cy="' + yLine + '" r="' + rr + '" fill="' + r.q.hex + '" stroke="' + c.T.bg + '" stroke-width="2">' + (u ? '<title>' + lyEsc(r.q.name + ' · ' + lyDateTxt(r.q.sIso)) + '</title>' : '') + '</circle>');
  });
}
function lyDiamond(x, y, r, fill, stroke){ return '<polygon points="' + (x - r) + ',' + y + ' ' + x + ',' + (y - r) + ' ' + (x + r) + ',' + y + ' ' + x + ',' + (y + r) + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="1.5"' : '') + '/>'; }

function lyLanesLayout(c){
  var lanes = lyLanes(c), y = lyPreRows(c, lyAxis(c, c.y)), bh = 26, gap = 6, pad = 10, LW = c.lw;
  lanes.forEach(function(l){
    var kids = l.kids.slice(), nr = lyPack(kids, function(q){
      var xs = c.x(q.s), xe = c.x(q.e + 1), w = Math.max(xe - xs, 8), tw = lyW(q.name, 10.5, 1);
      if(q.ms) return [xs - 7, xs + 7 + tw + 6];
      if(q.grp) return [xs, xs + w + 6 + tw];
      return [xs, w < tw + 16 ? xs + w + 6 + tw : xs + w];
    }), lh = pad * 2 + nr * bh + (nr - 1) * gap, hex = l.h.hex;
    c.out.push('<rect x="' + c.M + '" y="' + y + '" width="' + (c.W - 2 * c.M) + '" height="' + lh + '" rx="4" fill="' + hex + '" fill-opacity=".11"/>');
    c.out.push('<rect x="' + c.M + '" y="' + y + '" width="3" height="' + lh + '" fill="' + hex + '"/>');
    var words = String(l.h.name).toUpperCase(), ln = [], cur = '';
    words.split(' ').forEach(function(w){ if(lyW(cur + ' ' + w, 10, 1) > LW - 24 && cur){ ln.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); if(cur) ln.push(cur);
    ln = ln.slice(0, 3); ln.forEach(function(t, k){ c.out.push(lyTxt(c.M + 12, y + lh / 2 + 3.5 - (ln.length - 1) * 6.5 + k * 13, lyFit(t, LW - 18, 10, 1), { s:10, b:1, f:hex })); });
    kids.forEach(function(q){
      var xs = c.x(q.s), xe = c.x(q.e + 1), w = Math.max(xe - xs, 8), by = y + pad + q.row * (bh + gap), yc = by + bh / 2, tw = lyW(q.name, 10.5, 1);
      if(q.ms){ var fl = xs + 12 + tw > c.W - c.M; c.out.push(lyDiamond(xs, yc, 7, q.hex)); c.out.push(lyTxt(fl ? xs - 12 : xs + 12, yc + 3.7, q.name, { s:10.5, b:1, f:c.T.text, a:fl ? 'end' : 'start' })); return; }
      if(q.grp){ lySummary(c, q, yc, 10.5); return; }
      c.out.push('<rect x="' + xs.toFixed(1) + '" y="' + by + '" width="' + w.toFixed(1) + '" height="' + bh + '" rx="' + (bh / 2) + '" fill="' + q.hex + '"/>');
      if(w >= tw + 16) c.out.push(lyTxt(xs + 10, yc + 3.7, q.name, { s:10.5, b:1, f:inkFor(q.hex) }));
      else if(xs + w + 6 + tw > c.W - c.M) c.out.push(lyTxt(xs - 6, yc + 3.7, q.name, { s:10.5, b:1, f:c.T.text, a:'end' }));
      else c.out.push(lyTxt(xs + w + 6, yc + 3.7, q.name, { s:10.5, b:1, f:c.T.text }));
    });
    y += lh + 8;
  });
  return y;
}
/* barra riepilogativa: asta con due estremità */
function lySummary(c, q, yc, sz){
  var xs = c.x(q.s), w = Math.max(c.x(q.e + 1) - xs, 6), tw = lyW(q.name, sz, 1);
  c.out.push('<rect x="' + xs.toFixed(1) + '" y="' + (yc - 3) + '" width="' + w.toFixed(1) + '" height="6" fill="' + q.hex + '"/>');
  c.out.push('<rect x="' + xs.toFixed(1) + '" y="' + (yc - 3) + '" width="3" height="11" fill="' + q.hex + '"/><rect x="' + (xs + w - 3).toFixed(1) + '" y="' + (yc - 3) + '" width="3" height="11" fill="' + q.hex + '"/>');
  if(xs + w + 6 + tw > c.W - c.M) c.out.push(lyTxt(xs - 6, yc + 3.7, q.name, { s:sz, b:1, f:c.T.text, a:'end' })); else c.out.push(lyTxt(xs + w + 6, yc + 3.7, q.name, { s:sz, b:1, f:c.T.text }));
}
/* riga sottile per un item qualunque (usata per i contenitori e per il dettaglio) */
function lyThinRow(c, q, yc){
  if(q.grp){ lySummary(c, q, yc, 10); return; }
  var xs = c.x(q.s), w = Math.max(c.x(q.e + 1) - xs, 4), tw = lyW(q.name, 10);
  if(q.ms){ c.out.push(lyDiamond(xs, yc, 5.5, q.hex)); c.out.push(lyTxt(xs + 10, yc + 3.6, q.name, { s:10, f:c.T.text })); return; }
  c.out.push('<rect x="' + xs.toFixed(1) + '" y="' + (yc - 3.5) + '" width="' + w.toFixed(1) + '" height="7" rx="3.5" fill="' + q.hex + '"/>');
  if(xs + w + 6 + tw > c.W - c.M) c.out.push(lyTxt(xs - 6, yc + 3.6, q.name, { s:10, f:c.T.text, a:'end' })); else c.out.push(lyTxt(xs + w + 6, yc + 3.6, q.name, { s:10, f:c.T.text }));
}
function lyPreRows(c, y){   /* gli item sopra il primo livello usato (per esempio il contenitore dell'intero progetto) */
  c.arr.forEach(function(q){ if(q.lv < c.top){ lyThinRow(c, q, y + 9); y += 20; } });
  return y;
}
function lyDetailRows(c, y, skip){   /* tutti gli item non già disegnati dal layout, nell'ordine dell'elenco */
  var list = c.arr.filter(function(q){ return skip.indexOf(q) < 0; });
  if(!list.length) return y;
  c.out.push(lyTxt(c.M, y + 10, 'DETTAGLIO', { s:9.5, b:1, f:c.T.muted }));
  y += 20;
  list.forEach(function(q){ lyThinRow(c, q, y + 9); y += 19; });
  return y + 6;
}
function lyChev(x0, y, w, h, notch, tip, fill){
  var p = [[x0, y], [x0 + w - tip, y], [x0 + w, y + h / 2], [x0 + w - tip, y + h], [x0, y + h]];
  if(notch) p.push([x0 + notch, y + h / 2]);
  return '<polygon points="' + p.map(function(q){ return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '" fill="' + fill + '"/>';
}
function lyPhasesLayout(c){
  var ph = c.arr.filter(function(q){ return q.lv === c.top && !q.ms; }), ms = c.arr.filter(function(q){ return q.ms; }), y = lyAxis(c, c.y), H = 60, gap = 10;
  if(!ph.length) ph = c.arr.filter(function(q){ return !q.ms; });
  var nr = lyPack(ph, function(q){ var xs = c.x(q.s), xe = c.x(q.e + 1); return [xs, Math.max(xe, xs + 40)]; });
  ph.forEach(function(q){
    var xs = c.x(q.s), w = Math.max(c.x(q.e + 1) - xs, 40), by = y + 6 + q.row * (H + gap), tip = Math.min(H * 0.45, w * 0.4), notch = q.row >= 0 && q.s > c.a + 3 ? Math.min(H * 0.3, w * 0.2) : 0, ink = inkFor(q.hex), tx = xs + notch + 12, tw = w - notch - tip - 12;
    c.out.push(lyChev(xs, by, w, H, notch, tip, q.hex));
    if(lyFit(q.name, tw, 13.5, 1) !== q.name) q.tr = true;   /* nome troncato: l'item compare per intero nel dettaglio */
    c.out.push(lyTxt(tx, by + 22, lyFit(q.name, tw, 13.5, 1), { s:13.5, b:1, f:ink }));
    c.out.push(lyTxt(tx, by + 38, lyFit(lyShort(q.sIso) + ' – ' + lyShort(q.eIso), tw, 10), { s:10, f:ink, op:.9 }));
    c.out.push(lyTxt(tx, by + 51, lyFit(q.pr + ' % completato', tw, 10), { s:10, f:ink, op:.8 }));
  });
  y += 6 + nr * (H + gap) + 8;
  if(ms.length){
    var pl = lyMsPlace(c, ms, ['u']), yLine = y + 14 + pl.nu * 34 + 4;
    c.out.push('<line x1="' + c.L + '" y1="' + yLine + '" x2="' + c.R + '" y2="' + yLine + '" stroke="' + c.T.line + '" stroke-width="2"/>');
    lyMsDraw(c, pl, yLine, yLine); y = yLine + 14;
  }
  return lyDetailRows(c, y + 4, ph.filter(function(q){ return !q.tr; }).concat(ms));
}
function lyMlineLayout(c){
  var y = lyAxis(c, c.y), ms = c.arr.filter(function(q){ return q.ms; }), ph = c.arr.filter(function(q){ return q.lv === c.top && !q.ms; });
  if(!ph.length) ph = c.arr.filter(function(q){ return !q.ms; });
  if(!ms.length) ms = ph.map(function(q){ return { name:'Fine ' + q.name, s:q.e, e:q.e, sIso:q.eIso, hex:q.hex, ms:true }; });
  var pl = lyMsPlace(c, ms, ['u', 'd']), yLine = y + 12 + pl.nu * 34 + 8, prow = 0;
  var nr = lyPack(ph, function(q){ var xs = c.x(q.s), xe = c.x(q.e + 1); return [xs, Math.max(xe, xs + 30)]; }), BH = 16;
  var below0 = yLine + 14 + nr * (BH + 5) + 4;
  c.out.push('<line x1="' + c.L + '" y1="' + yLine + '" x2="' + c.R + '" y2="' + yLine + '" stroke="' + c.T.line + '" stroke-width="2"/>');
  var dots = c.out.length;
  lyMsDraw(c, pl, yLine, below0);
  /* le fasi si disegnano sopra le linee di richiamo dei traguardi inferiori */
  ph.forEach(function(q){
    var xs = c.x(q.s), w = Math.max(c.x(q.e + 1) - xs, 6), by = yLine + 14 + q.row * (BH + 5);
    c.out.push('<rect x="' + xs.toFixed(1) + '" y="' + by + '" width="' + w.toFixed(1) + '" height="' + BH + '" rx="' + (BH / 2) + '" fill="' + q.hex + '"/>');
    var t = lyFit(q.name, w - 12, 9, 1); if(t !== q.name) q.tr = true; if(t) c.out.push(lyTxt(xs + 7, by + 11.3, t, { s:9, b:1, f:inkFor(q.hex) }));
  });
  return lyDetailRows(c, Math.max(below0 + (pl.nd ? pl.nd * 34 + 6 : 0), yLine + 14 + nr * (BH + 5) + 10), ph.filter(function(q){ return !q.tr; }).concat(ms.filter(function(q){ return q.it; })));
}
