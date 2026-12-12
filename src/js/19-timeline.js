/* ===================== Timeline (modulo 3) ===================== */
var PXD = { days:34, weeks:13, months:3.6 };
var HDR_LBL = { year:'Anno', month:'Mese', week:'Settimana', wprog:'Settimana dall\'inizio', day:'Giorno', num:'Numero del giorno' };
var HDR_BY_SCALE = { days:['year','month','day','num','week','wprog'], weeks:['year','month','week','wprog'], months:['year','month'] };
var DOW1 = ['D','L','M','M','G','V','S'];
var MESI3 = ['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'];
function mondayOf(dn){ return dn - ((dnWeekday(dn) + 6) % 7); }
function isoWeek(dn){
  var th = mondayOf(dn) + 3, y = dnYear(th), jan4 = Math.round(Date.UTC(y,0,4) / DAYMS), wk1 = mondayOf(jan4);
  return Math.floor((th - wk1) / 7) + 1;
}
function tlExtent(p){
  var mn = null, mx = null, v = p.view || {}, t = todayDN(p); if(t === null) t = VBASE;
  p.items.forEach(function(it){
    var s = it.start ? toDN(it.start) : null, e = it.end ? toDN(it.end) : s;
    if(s === null && e === null) return;
    if(s === null) s = e;
    if(mn === null || s < mn) mn = s;
    if(mx === null || e > mx) mx = e;
  });
  var mb = Math.max(0, Math.min(52, v.marginBeforeWeeks === undefined ? 1 : v.marginBeforeWeeks)), ma = Math.max(0, Math.min(52, v.marginAfterWeeks === undefined ? 2 : v.marginAfterWeeks));
  var ps = (!virtOn(p) && p.calendar && p.calendar.projectStart) ? toDN(p.calendar.projectStart) : NaN;
  if(!isNaN(ps) && (mn === null || ps < mn)){ mn = ps; if(mx === null) mx = ps + 7 * 8; }
  var pe = (!virtOn(p) && p.calendar && p.calendar.projectEnd) ? toDN(p.calendar.projectEnd) : NaN;
  if(!isNaN(pe)){ if(mx === null || pe > mx) mx = pe; if(mn === null) mn = Math.min(pe, todayDN(p) === null ? pe : todayDN(p)); }
  if(mn === null && ui.gotoExt && ui.gotoExt.p === p){ mn = ui.gotoExt.a; mx = ui.gotoExt.b; }
  if(mn === null){ mn = t; mx = t + 7 * 8; }
  /* 0.8.18: periodi e marker personali contano nell'estensione (non nelle date di inizio/fine usate dai marker automatici); durante un trascinamento il calendario si allunga una settimana alla volta */
  var lo = mn, hi = mx, dxe = ui.dragExt || null;
  (p.periods || []).forEach(function(pr){ var s0 = pr && pr.start ? toDN(pr.start) : NaN, e0 = pr && pr.end ? toDN(pr.end) : NaN; if(isNaN(s0) || isNaN(e0)) return; if(s0 < lo) lo = s0; if(e0 > hi) hi = e0; });
  (p.markers || []).forEach(function(m){
    if(!m || m.hidden || p.view.markersOff || m.kind !== 'custom' || !m.date) return;
    var s0 = toDN(m.date), e0 = m.dateEnd ? toDN(m.dateEnd) : s0; if(isNaN(s0)) return; if(isNaN(e0)) e0 = s0;
    if(s0 < lo) lo = s0; if(e0 > hi) hi = e0;
  });
  if(ui.gotoExt && ui.gotoExt.p === p){ lo = Math.min(lo, ui.gotoExt.a - 31); hi = Math.max(hi, ui.gotoExt.b + 31); }
  var a = mondayOf(lo - 7 * mb) - (dxe ? dxe.l : 0), b = mondayOf(hi + 7 * ma) + 6 + (dxe ? dxe.r : 0);
  return { a:a, b:b, n:b - a + 1, mn:mn, mx:mx };
}
function tlGeom(){
  var ex = tlExtent(P), body = $('#tlBody'), cw = (body && body.clientWidth) || 600;
  var pxMin = Math.max(0.4, cw / ex.n), pxMax = Math.max(pxMin, cw / 7);
  var px = ui.px || PXD[P.view.scale] || PXD.weeks;
  px = Math.min(pxMax, Math.max(pxMin, px)); ui.px = px;
  return { a:ex.a, b:ex.b, n:ex.n, px:px, W:Math.round(ex.n * px), cw:cw, pxMin:pxMin, pxMax:pxMax, mn:ex.mn, mx:ex.mx };
}
function hexRGB(x){ var n = parseInt(x.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function inkFor(hex){ var c = hexRGB(hex), l = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; return l > 0.62 ? '#1c1c1e' : '#ffffff'; }
function colorOf(cv){ return (cv && PALETTE[cv.c] && PALETTE[cv.c][cv.v]) ? PALETTE[cv.c][cv.v] : null; }
function itemHex(p, i){
  var j = i, g = 0;
  while(j >= 0 && g++ < 8){ var c = colorOf(p.items[j].color); if(c) return c; j = parentIdx(p, j); }
  return PALETTE.blu[0];
}
function itemColorCV(p, i){   /* colore effettivo come {c,v}: proprio, del gruppo padre, oppure azzurro chiaro */
  var j = i, g = 0;
  while(j >= 0 && g++ < 8){ var cv = p.items[j].color; if(cv && PALETTE[cv.c] && PALETTE[cv.c][cv.v]) return { c:cv.c, v:cv.v, own:j === i }; j = parentIdx(p, j); }
  return { c:'blu', v:0, own:false, dflt:true };
}
function opColor(p, uids, cv, cascade){
  var n = 0;
  uids.forEach(function(u){
    var i = findIdx(p, u); if(i < 0) return;
    p.items[i].color = cv ? { c:cv.c, v:cv.v } : null; n++;
    if(cascade && isGroupAt(p, i)){ var e = blockEnd(p, i), j; for(j = i + 1; j < e; j++) p.items[j].color = cv ? { c:cv.c, v:cv.v } : null; }
  });
  return n;
}
function colorMask(cfg){
  var c = h('div',{ class:'cmask'+(cfg.small ? ' sm' : '') });
  var names = Object.keys(PALETTE), grid = h('div',{ class:'cgrid' }), cas = null, v, k;
  for(v = 0; v < PAL_ORDER.length; v++) for(k = 0; k < names.length; k++){
    (function(nm, vv){
      var hex = PALETTE[nm][vv], cur = cfg.cur && cfg.cur.c === nm && cfg.cur.v === vv, lb = nm+' '+PAL_LABELS[vv];
      var b = h('button',{ class:'cdot', type:'button', 'aria-label':lb, 'aria-pressed':String(!!cur), 'data-tip':lb, style:'background:'+hex });
      b.addEventListener('click',function(e){ e.stopPropagation(); if(cfg.after) cfg.after(); cfg.onPick({ c:nm, v:vv }, cas && cas.getAttribute('aria-checked') === 'true'); });
      grid.appendChild(b);
    })(names[k], PAL_ORDER[v]);
  }
  c.appendChild(grid);
  if(cfg.cascade){ var sr = swRow('Applica anche a tutti i discendenti', !!ui.colCascade, function(x){ ui.colCascade = x; }); cas = sr.querySelector('.switch'); c.appendChild(sr); }
  if(cfg.none){
    var row = h('div',{ class:'crow' });
    row.appendChild(h('button',{ class:'btn', type:'button', onclick:function(e){ e.stopPropagation(); if(cfg.after) cfg.after(); cfg.onPick(null, cas && cas.getAttribute('aria-checked') === 'true'); } }, h('span',{ class:'cdotb', style:'background:'+(cfg.noneHex || PALETTE.blu[0]) }), cfg.none));
    c.appendChild(row);
  }
  return c;
}
function toggleInlineMask(row, cfg){
  var nx = row.nextSibling, was = nx && nx.classList && nx.classList.contains('cinl');
  var old = row.parentNode.querySelectorAll('.cinl'); for(var i = 0; i < old.length; i++) old[i].remove();
  if(was) return;
  row.parentNode.insertBefore(h('div',{ class:'cinl' }, colorMask(Object.assign({ small:true }, cfg))), row.nextSibling);
}
var TYPE_OPTS = [['task','Attività'],['milestone','Milestone'],['wait','Attesa'],['indication','Indicazione']];
function typeLoss(p, it, v){   /* che cosa si perde convertendo l'item in tipo v ('' se nulla) */
  var out = [];
  if(v === 'milestone' && it.end && it.start && it.end !== it.start) out.push('la data di fine');
  if(v === 'indication'){
    if((it.predecessors || []).length || p.items.some(function(o){ return o.predecessors && o.predecessors.some(function(pr){ return pr.uid === it.uid; }); })) out.push('i collegamenti');
    if(it.lockStart || it.lockEnd) out.push('i blocchi delle date');
  }
  if((v === 'wait' || v === 'milestone' || v === 'indication') && (it.crew || it.hoursPerDay != null)) out.push('persone e ore');
  if(v === 'wait' && it.assignee) out.push('l\'assegnatario');
  if(it.type === 'indication' && v !== 'indication' && (it.covers || []).length) out.push('le attività coperte');
  return out.join(', ');
}
function typeRow(uids, anchorEl){
  var tg = uids.filter(function(u){ var i = findIdx(P, u); return i >= 0 && !isGroupAt(P, i); });
  if(!tg.length) return null;
  var types = tg.map(function(u){ return itemByUid(u).type; }), cur = types.every(function(t){ return t === types[0]; }) ? types[0] : null, armed = null;
  var note = h('div',{ class:'note', style:'margin:4px 0 0' }), box = h('div',{ class:'tpick', 'data-act':'typepick' });
  var seg = segControl(TYPE_OPTS, cur, function(v){
    var chg = tg.filter(function(u){ return itemByUid(u).type !== v; });
    if(!chg.length){ closePop(); return; }
    var lost = chg.map(function(u){ return typeLoss(P, itemByUid(u), v); }).filter(function(x){ return x; });
    if(lost.length && armed !== v){
      armed = v;
      note.textContent = lost.length + (lost.length === 1 ? ' item perde' : ' item perdono') + ' dati (' + lost.filter(function(x, k, a){ return a.indexOf(x) === k; }).join('; ') + '). Clic di nuovo su «' + TYPE_OPTS.filter(function(o){ return o[0] === v; })[0][1] + '» per confermare; si può annullare.';
      Array.prototype.forEach.call(seg.children, function(b, k){ b.setAttribute('aria-pressed', String(TYPE_OPTS[k][0] === cur)); });
      return;
    }
    closePop();
    commit('Cambia tipo', function(p){ chg.forEach(function(u){ setField(p, u, 'type', v); }); });
  });
  box.appendChild(h('div',{ class:'sub2', text:'Tipo' + (tg.length > 1 ? ' (' + tg.length + ' item; i gruppi sono esclusi)' : '') })); box.appendChild(seg); box.appendChild(note);
  return box;
}
function opAlignAllColors(p){   /* ogni riga annidata torna al colore del proprio gruppo (colore proprio rimosso); i gruppi di primo livello restano invariati */
  var n = 0;
  p.items.forEach(function(x, i){ if(parentIdx(p, i) >= 0 && x.color){ x.color = null; n++; } });
  return n;
}
function colorPicker(anchor, cfg){
  var c = h('div',{ class:'cpick' }, h('h3',{ text:cfg.title || 'Colore' }));
  if(cfg.typeUids){ var tr = typeRow(cfg.typeUids, anchor); if(tr) c.appendChild(tr); }
  c.appendChild(colorMask(Object.assign({}, cfg, { after:closePop })));
  if(!cfg.small && P.items.some(function(x, i){ return parentIdx(P, i) >= 0; })){
    c.appendChild(h('button',{ class:'btn sm', type:'button', 'data-act':'alignAll', style:'margin-top:8px;width:100%', 'data-tip':'Tutte le righe annidate prendono il colore del proprio gruppo (si può annullare)', onclick:function(){
      closePop();
      var cnt = P.items.filter(function(x, i){ return parentIdx(P, i) >= 0 && x.color; }).length;
      if(!cnt){ toast('Tutte le righe seguono già il colore del proprio gruppo.', 3200); return; }
      commit('Allinea tutte le righe al proprio gruppo', function(q){ opAlignAllColors(q); return cnt + (cnt === 1 ? ' riga allineata al proprio gruppo.' : ' righe allineate al proprio gruppo.'); });
    } }, 'Allinea tutte le righe al proprio gruppo'));
  }
  openPopover(anchor, c);
}
function colorCfgFor(uids){
  uids = (uids || ui.sel).filter(function(u){ return findIdx(P, u) >= 0; });
  if(!uids.length) return null;
  var i0 = findIdx(P, uids[0]), grp = uids.some(function(u){ return isGroupAt(P, findIdx(P, u)); }), par = uids.length === 1 && parentIdx(P, i0) >= 0;
  var cur = itemColorCV(P, i0), pc = par ? itemColorCV(P, parentIdx(P, i0)) : null;
  return { title:'Colore'+(uids.length > 1 ? ' ('+uids.length+' item)' : ''), cur:cur.dflt ? null : cur, cascade:grp, none:par ? 'Allinea al gruppo' : 'Predefinito (azzurro)', noneHex:par ? PALETTE[pc.c][pc.v] : PALETTE.blu[0],
    onPick:function(cv, cas){ commit(cv ? 'Cambia colore' : 'Ripristina il colore', function(p){ opColor(p, uids, cv, cas); }); } };
}
function pickColorFor(anchor, uids){
  if(ui.consult){ toast(CONSULT_MSG, 3600); return; }
  var cfg = colorCfgFor(uids);
  if(!cfg){ toast('Seleziona uno o più item per cambiarne il colore.', 3000); return; }
  cfg.typeUids = (uids || ui.sel).filter(function(u){ return findIdx(P, u) >= 0; });
  colorPicker(anchor, cfg);
}
/* inizio/fine lavori manuali (dal Calendario) e relativo blocco */
function seField(kind){ return kind === 'start' ? 'projectStart' : 'projectEnd'; }
function seManual(p, kind){ return (kind === 'start' || kind === 'end') && !virtOn(p) && !!p.calendar[seField(kind)]; }
function seLocked(p, kind){ return !!p.calendar[seField(kind) + 'Lock']; }
function mkCanDrag(m, p){ return m.kind === 'custom' || (seManual(p, m.kind) && !seLocked(p, m.kind)); }
function mkDate(m, p, ex){
  if(m.kind === 'start' && !virtOn(p) && p.calendar.projectStart) return p.calendar.projectStart;
  if(m.kind === 'end' && !virtOn(p) && p.calendar.projectEnd) return p.calendar.projectEnd;
  if(m.date && !((m.kind === 'start' || m.kind === 'end') && !virtOn(p))) return m.date;
  if(m.kind === 'today'){ var tdn = todayDN(p); return tdn === null ? null : fromDN(tdn); }
  if(m.kind === 'start') return ex.mn !== null && p.items.some(function(x){ return x.start; }) ? fromDN(ex.mn) : null;
  if(m.kind === 'end') return p.items.some(function(x){ return x.end || x.start; }) ? fromDN(ex.mx) : null;
  return null;
}
var tlMeasure = null;
function textW(txt, px, bold){
  try{
    if(tlMeasure === false || /jsdom/i.test(navigator.userAgent)) return txt.length * px * 0.6;
    if(!tlMeasure){ tlMeasure = document.createElement('canvas').getContext('2d') || false; if(!tlMeasure) return txt.length * px * 0.6; }
    tlMeasure.font = (bold ? '700 ' : '400 ')+px+'px '+(getComputedStyle(document.body).fontFamily || 'sans-serif');
    return tlMeasure.measureText(txt).width;
  }catch(e){ return txt.length * px * 0.6; }
}
function tlHeaderRows(g){
  var lv = (P.view.hdrLevels || {}), out = [], base = HDR_BY_SCALE[P.view.scale] || HDR_BY_SCALE.weeks;
  if(virtOn()) base = P.view.scale === 'days' ? ['week','num'] : ['week'];
  base.forEach(function(k){
    if(lv[k] === false && !(virtOn() && k === 'week')) return;   /* calendario virtuale: la riga delle settimane (S1, S2…) è l'unica e non si spegne con le impostazioni del calendario reale */
    if(k === 'wprog' && (lv[k] !== true || virtOn())) return;   /* riga facoltativa: spenta per impostazione predefinita */
    if(k === 'num' && g.px < 17) return;
    if(k === 'day' && g.px < 13) return;
    out.push(k);
  });
  if(out.indexOf('week') >= 0 && out.indexOf('wprog') >= 0){ out.splice(out.indexOf('wprog'), 1); out.wmerge = true; }   /* settimana ISO e settimana di progetto in un'unica riga: «W48 · S2» */
  return out;
}
/* numero della settimana di progetto per il lunedì d (1, 2, 3… e −1, −2… prima dell'inizio, senza lo zero); null se il progetto non ha una data di inizio */
function wprogFn(g){
  var psd = null, m0;
  if(P.calendar.projectStart) psd = toDN(P.calendar.projectStart); else P.items.forEach(function(x){ if(x.start){ var sd = toDN(x.start); if(psd === null || sd < psd) psd = sd; } });
  if(psd === null || isNaN(psd)) return function(){ return null; };
  m0 = g.a + 7 * Math.floor((psd - g.a) / 7);
  return function(d){ var kk = Math.round((d - m0) / 7); return kk >= 0 ? kk + 1 : kk; };
}
function wnTx(nn){ return nn < 0 ? '\u2212' + (-nn) : String(nn); }
function tlBuildHeader(g){
  var head = $('#tlHead'), rows = tlHeaderRows(g), wmerge = !!rows.wmerge, cal = P.calendar, cnt, html = '', r, d, x, w, s, e, y, m, lvv = P.view.hdrLevels || {}, hol = P.view.holColor !== false, rep = !virtOn() && P.view.weekHdr === 'repeat' && P.view.scale !== 'months' && (rows.indexOf('year') >= 0 || rows.indexOf('month') >= 0 || rows.indexOf('week') >= 0);
  if(rep){   /* anno e mese in un'unica riga, ripetuti in ogni settimana */
    var rr = [], put = false;
    rows.forEach(function(k){ if(k === 'year' || k === 'month'){ if(!put){ rr.push('mw'); put = true; } } else rr.push(k); });
    rows = rr;
  }
  cnt = rows.length;
  document.documentElement.style.setProperty('--hrows', String(Math.max(document.documentElement.hasAttribute('data-mob') ? 1 : 5, cnt)));   /* l'altezza dell'intestazione segue il numero di righe: nessuna riga viene tagliata */
  var mkl = +document.documentElement.style.getPropertyValue('--mkl') || 0, tdc = todayColInfo(g);
  rows.forEach(function(k, idx){
    var cells = '';
    if(k === 'mw'){
      var sy = lvv.year !== false, sm = lvv.month !== false;
      for(d = g.a; d <= g.b; d += 7){
        var th = new Date((d + 3) * DAYMS), ty = th.getUTCFullYear(), tm = th.getUTCMonth(), lb = '';   /* regola ISO: il mese è quello del giovedì */
        w = 7 * g.px;
        if(sm && sy) lb = w >= 120 ? MESI_FULL[tm]+' '+ty : w >= 50 ? MESI3[tm]+' '+String(ty).slice(2) : w >= 34 ? MESI3[tm] : '';
        else if(sm) lb = w >= 120 ? MESI_FULL[tm] : w >= 34 ? MESI3[tm] : '';
        else lb = w >= 34 ? String(ty) : '';
        cells += '<div class="tlc ctr" style="left:'+((d-g.a)*g.px)+'px;width:'+w+'px">'+lb+'</div>';
      }
    } else if(k === 'year'){
      for(d = g.a; d <= g.b; ){ y = dnYear(d); e = Math.min(g.b, Math.round(Date.UTC(y,11,31) / DAYMS)); w = (e - d + 1) * g.px; cells += '<div class="tlc stk" data-l="'+((d-g.a)*g.px)+'" data-w="'+w+'" style="left:'+((d-g.a)*g.px)+'px;width:'+w+'px"><span>'+(w >= 34 ? y : '')+'</span></div>'; d = e + 1; }
    } else if(k === 'month'){
      for(d = g.a; d <= g.b; ){
        var dd = new Date(d * DAYMS); y = dd.getUTCFullYear(); m = dd.getUTCMonth();
        e = Math.min(g.b, Math.round(Date.UTC(y, m + 1, 1) / DAYMS) - 1); w = (e - d + 1) * g.px;
        var lab = w >= 110 ? MESI_FULL[m] : w >= 38 ? MESI3[m] : '';
        cells += '<div class="tlc stk" data-l="'+((d-g.a)*g.px)+'" data-w="'+w+'" style="left:'+((d-g.a)*g.px)+'px;width:'+w+'px;text-transform:capitalize"><span>'+lab+'</span></div>'; d = e + 1;
      }
    } else if(k === 'wprog'){   /* settimane trascorse dall'inizio dei lavori: 1, 2, 3… e −1, −2… prima (senza lo zero) */
      var wpf = wprogFn(g);
      for(d = g.a; d <= g.b; d += 7){
        var nn = wpf(d); if(nn === null) break;
        w = 7 * g.px;
        cells += '<div class="tlc ctr'+(nn === 1 ? ' wp1' : '')+'" data-wn="'+nn+'" style="left:'+((d-g.a)*g.px)+'px;width:'+w+'px">'+(w >= 40 ? 'S'+wnTx(nn) : w >= 20 ? wnTx(nn) : '')+'</div>';
      }
    } else if(k === 'week'){
      var wpm = wmerge ? wprogFn(g) : null;
      for(d = g.a; d <= g.b; d += 7){
        w = 7 * g.px;
        var wi = virtOn() ? 'S' + (Math.floor((d - VBASE) / 7) + 1) : 'W' + isoWeek(d), wnum = wi.slice(1), nm = wpm ? wpm(d) : null, lbx = '', tip = '', cls = '';
        if(nm !== null){
          cls = nm === 1 ? ' wp1' : '';
          lbx = w >= 84 ? wi+' \u00b7 <b class="wpS">S'+wnTx(nm)+'</b>' : w >= 48 ? wnum+' \u00b7 <b class="wpS">'+wnTx(nm)+'</b>' : w >= 20 ? wnum : '';
          tip = ' data-tip="'+wi+' = settimana ISO 8601 \u00b7 S'+wnTx(nm)+' = '+(nm > 0 ? 'settimana n. '+nm+' dall\'inizio del progetto' : (-nm)+'\u00aa settimana prima dell\'inizio del progetto')+'"';
        } else lbx = w >= 40 ? wi : w >= 20 ? wnum : '';
        cells += '<div class="tlc ctr'+cls+'"'+(nm !== null ? ' data-wn="'+nm+'"' : '')+tip+' style="left:'+((d-g.a)*g.px)+'px;width:'+w+'px">'+lbx+'</div>';
      }
    } else {
      for(d = g.a; d <= g.b; d++){
        var wk = !isWork(cal, d), wd = dnWeekday(d), hh = hol && isHoliday(cal, d), isT = tdc && tdc.dn === d;
        cells += '<div class="tlc c1'+(hh ? ' hol' : wk ? ' nw' : '')+(isT ? ' tod' : '')+'" style="left:'+((d-g.a)*g.px)+'px;width:'+g.px+'px'+(isT ? ';background:color-mix(in srgb,'+tdc.c+' 45%,transparent)' : '')+'">'+(virtOn() ? (d - VBASE + 1) : k === 'day' ? DOW1[wd] : new Date(d * DAYMS).getUTCDate())+'</div>';
      }
    }
    html += '<div class="tlr" style="bottom:calc(var(--tlr)*'+(cnt-1-idx+mkl)+' + var(--pbh,0px))">'+cells+'</div>';
  });
  html += tlBand(g, mkl);
  head.innerHTML = '<div class="tlin" id="tlIn" style="width:'+g.W+'px">'+html+'</div>';
  return cnt;
}
function activeRange(){
  var mn = null, mx = null;
  P.items.forEach(function(it, i){
    if(isGroupAt(P, i) || it.type === 'indication' || !it.start) return;
    var a = toDN(it.start), b = it.end ? toDN(it.end) : a;
    if(mn === null || a < mn) mn = a; if(mx === null || b > mx) mx = b;
  });
  /* con inizio/fine manuali la barra «Progetto» ne segue le date del Calendario */
  var cs = P.calendar.projectStart && !virtOn() ? toDN(P.calendar.projectStart) : NaN, ce = P.calendar.projectEnd && !virtOn() ? toDN(P.calendar.projectEnd) : NaN;
  if(!isNaN(cs)) mn = cs; if(!isNaN(ce)) mx = ce;
  if(mn === null && mx === null) return null;
  if(mn === null) mn = mx; if(mx === null) mx = mn; if(mx < mn) mx = mn;
  return [mn, mx];
}
function periodHex(pr){ return colorOf(pr.color) || PALETTE.grigio[1]; }
function escH(t){ return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
/* giorno corrente: colonna evidenziata (funzione «Evidenzia oggi», indipendente dal marker «Oggi») se attiva, visibile e abbastanza larga; null altrimenti */
function todayColInfo(g){
  if(prefs.todayHl === false || g.px < 3) return null;
  var t = todayDN(P); if(t === null || isNaN(t) || t < g.a || t > g.b) return null;
  return { dn:t, c:PALETTE.giallo[1] };
}
/* 0.8.18 · periodi su più righe: i periodi sovrapposti si dispongono in righe distinte; la riga preferita (pr.lane) si cambia trascinando in verticale */
var PB_MAXROWS = 6;
function periodEntries(list){
  var out = [], d = ui.pgDrag, ghost = null;
  (list || []).forEach(function(pr, idx){
    if(!pr || !pr.start || !pr.end) return;
    var a = toDN(pr.start), b = toDN(pr.end), pref = (typeof pr.lane === 'number' && isFinite(pr.lane)) ? pr.lane : 0;
    if(isNaN(a) || isNaN(b)) return;
    if(d && list === P.periods && d.uid === pr.uid){
      if(d.dup) ghost = { pr:pr, idx:1e6, a:d.a, b:d.b, pref:d.lane === undefined ? pref : d.lane, ghost:true };
      else { a = d.a; b = d.b; if(d.lane !== undefined) pref = d.lane; }
    }
    out.push({ pr:pr, idx:idx, a:a, b:b, pref:pref, ghost:false });
  });
  if(ghost) out.push(ghost);
  return out;
}
