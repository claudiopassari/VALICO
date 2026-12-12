/* ===================== 0.7.1 · Livello Alt della timeline ===================== */
function svgCur(inner, hx, hy, fb){
  var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 24 24' fill='none' stroke-linecap='round' stroke-linejoin='round'><g stroke='#fff' stroke-width='4.2'>" + inner + "</g><g stroke='#111' stroke-width='2'>" + inner + "</g></svg>";
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") ' + hx + ' ' + hy + ', ' + fb;
}
var ALT_CUR = {
  cut:svgCur("<circle cx='6' cy='19' r='2.8'/><circle cx='18' cy='19' r='2.8'/><path d='M8 16.8L18 3M16 16.8L6 3'/>", 14, 8, 'crosshair'),
  area:'crosshair',
  marker:svgCur("<path d='M7 3V21'/><path d='M7 4H19L15 8L19 12H7'/>", 8, 14, 'crosshair'),
  period:svgCur("<path d='M4 7V17M20 7V17M4 12H20'/>", 14, 14, 'crosshair'),
  unlink:svgCur("<path d='M6 6L18 18M18 6L6 18'/>", 14, 14, 'crosshair')
};
var ALT_HINT = {
  cut:'Alt+clic: taglia la barra nel giorno indicato',
  area:'Alt+trascina: selezione ad area (verso destra: barre contenute · verso sinistra: barre toccate · Maiusc o Ctrl all\'inizio: aggiunge alla selezione)',
  marker:'Alt+clic: nuovo marker in questo giorno',
  period:'Alt+trascina: nuovo periodo',
  unlink:'Alt+clic: elimina il collegamento'
};
(function(){
  var css = '', k;
  for(k in ALT_CUR){ var sel = (k === 'marker' || k === 'period') ? '#tlHead,body[data-alt="' + k + '"] #tlHead *' : '#tlBody,body[data-alt="' + k + '"] #tlBody *'; css += 'body[data-alt="' + k + '"] ' + sel + '{cursor:' + ALT_CUR[k] + ' !important}'; }
  var st = document.createElement('style'); st.id = 'altCss'; st.textContent = css; document.head.appendChild(st);
})();
function altZone(x, y){
  var el = document.elementFromPoint(x, y); if(!el || !el.closest) return null;
  if(el.closest('#tlHead')) return el.closest('.pbnd') ? { kind:'period' } : { kind:'marker' };
  if(!el.closest('#tlBody')) return null;
  var dh = el.closest('.dephit,.lagb');
  if(dh) return { kind:'unlink', from:dh.getAttribute('data-from'), to:dh.getAttribute('data-to') };
  var pos = tlPos({ clientX:x, clientY:y }); if(!pos) return null;
  if(!pos.none){
    var it = P.items[pos.i], hit = tlHit(pos);
    if(it.type === 'task' && !isGroupAt(P, pos.i) && it.start && it.end && (hit === 'move' || hit === 'left' || hit === 'right')) return { kind:'cut', uid:it.uid, dn:pos.dn };
  }
  return { kind:'area' };
}
function altRefresh(){
  if(ui.altBusy) return;
  var z = null;
  if(ui.altDown && !ui.ctrlDown && ui.mx != null && !ui.place && !ui.edit && !document.querySelector('dialog[open]')) z = altZone(ui.mx, ui.my);
  ui.altZ = z;
  if(z) document.body.setAttribute('data-alt', z.kind); else document.body.removeAttribute('data-alt');
  if(z) placeHint(ALT_HINT[z.kind]); else if(!ui.place && ui.altHintOn) placeHint('');
  ui.altHintOn = !!z;
}
function eatClick(){
  ui.placeEat = true;
  document.addEventListener('mouseup', function f(){ document.removeEventListener('mouseup', f, true); setTimeout(function(){ ui.placeEat = false; }, 0); }, true);
}
document.addEventListener('mousemove',function(e){
  ui.mx = e.clientX; ui.my = e.clientY;
  if(e.altKey !== !!ui.altDown) ui.altDown = e.altKey;
  ui.ctrlDown = !!(e.ctrlKey || e.metaKey);
  if(ui.altDown || ui.altZ) altRefresh();
  if((ui.ctrlDown && ui.altDown) || ui.dupHint) dupRefresh();
}, true);
document.addEventListener('keydown',function(e){
  if(e.key === 'Control' || e.key === 'Meta'){ ui.ctrlDown = true; altRefresh(); dupRefresh(); }
  if(e.key === 'Alt' && !ui.altDown){ ui.altDown = true; altRefresh(); dupRefresh(); }
}, true);
document.addEventListener('keyup',function(e){
  if(e.key === 'Control' || e.key === 'Meta'){ ui.ctrlDown = false; altRefresh(); dupRefresh(); }
  if(e.key === 'Alt'){ ui.altDown = false; altRefresh(); dupRefresh(); if(ui.altUsed){ e.preventDefault(); ui.altUsed = false; } }
}, true);
window.addEventListener('blur',function(){ ui.altDown = false; ui.ctrlDown = false; altRefresh(); dupRefresh(); });
function altPeriod(e0){
  var band = $('#tlHead .pbnd'), g = ui.geo, a0 = placeDN(e0), cur = a0, ghost = null, moved = false;
  if(!band || a0 === null) return;
  ui.altBusy = true; placeHint('Periodo: trascina fino al giorno di fine · Esc annulla');
  function mv(ev){
    var dn = placeDN(ev); if(dn === null) return; cur = dn;
    if(!moved && Math.abs(ev.clientX - e0.clientX) < 4) return; moved = true;
    var a = Math.min(a0, dn), b = Math.max(a0, dn);
    if(!ghost){ ghost = h('div',{ class:'pseg ghost' }); band.appendChild(ghost); }
    ghost.style.left = ((a - g.a) * g.px) + 'px'; ghost.style.width = ((b - a + 1) * g.px) + 'px';
  }
  function fin(ok){
    document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); document.removeEventListener('keydown', kd, true);
    if(ghost) ghost.remove(); ui.altBusy = false; placeHint(''); ui.altHintOn = false;
    if(ok && moved) addPeriodRange(Math.min(a0, cur), Math.max(a0, cur));
  }
  function up(ev){ mv(ev); fin(true); }
  function kd(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); ev.preventDefault(); fin(false); } }
  document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true); document.addEventListener('keydown', kd, true);
}
function altArea(e0){
  var cv = $('#tlCv'), tb = $('#tlBody'), r0 = cv.getBoundingClientRect(), sx = e0.clientX - r0.left, sy = e0.clientY - r0.top, add = !!(e0.shiftKey || e0.ctrlKey || e0.metaKey), last = e0, moved = false, box = null, hits = [], tmr = null;
  var base = add ? ui.sel.slice() : [];
  ui.altBusy = true; placeHint('Selezione ad area' + (add ? ' (si aggiunge)' : '') + ' · verso destra: barre contenute · verso sinistra: barre toccate · Esc annulla');
  function rect(){ var r = cv.getBoundingClientRect(), cx = last.clientX - r.left, cy = last.clientY - r.top; return { l:Math.min(sx, cx), r:Math.max(sx, cx), t:Math.min(sy, cy), b:Math.max(sy, cy), win:cx >= sx, cr:r }; }
  function pick(q){
    var els = cv.querySelectorAll('.bar[data-u],.ms[data-u],.ind[data-u],.gsum[data-u]'), map = {}, k, el, b, u, m, out = [], L, R, T, B;
    for(k = 0; k < els.length; k++){
      el = els[k]; u = el.getAttribute('data-u'); b = el.getBoundingClientRect(); m = map[u] || (map[u] = { all:true, any:false, els:[] }); m.els.push(el);
      L = b.left - q.cr.left; R = b.right - q.cr.left; T = b.top - q.cr.top; B = b.bottom - q.cr.top;
      if(!(L >= q.l && R <= q.r && T >= q.t && B <= q.b)) m.all = false;
      if(L <= q.r && R >= q.l && T <= q.b && B >= q.t) m.any = true;
    }
    Object.keys(map).forEach(function(u2){ var hit = q.win ? map[u2].all : map[u2].any; map[u2].els.forEach(function(el2){ el2.classList.toggle('mqhit', hit); }); if(hit) out.push(u2); });
    return out;
  }
  function paint(){
    if(!moved) return; var q = rect();
    if(!box){ box = h('div',{ class:'mqbox' }); cv.appendChild(box); }
    box.className = 'mqbox ' + (q.win ? 'win' : 'cross');
    box.style.left = q.l + 'px'; box.style.top = q.t + 'px'; box.style.width = (q.r - q.l) + 'px'; box.style.height = (q.b - q.t) + 'px';
    hits = pick(q);
  }
  function mv(ev){ last = ev; if(!moved && Math.abs(ev.clientX - e0.clientX) < 4 && Math.abs(ev.clientY - e0.clientY) < 4) return; moved = true; paint(); }
  function edge(){
    if(!moved) return; var r = tb.getBoundingClientRect(), dx = 0, dy = 0;
    if(last.clientX < r.left + 24) dx = -Math.ceil((r.left + 24 - last.clientX) / 3); else if(last.clientX > r.right - 24) dx = Math.ceil((last.clientX - (r.right - 24)) / 3);
    if(last.clientY < r.top + 24) dy = -Math.ceil((r.top + 24 - last.clientY) / 3); else if(last.clientY > r.bottom - 24) dy = Math.ceil((last.clientY - (r.bottom - 24)) / 3);
    if(dx || dy){ tb.scrollLeft += dx; tb.scrollTop += dy; paint(); }
  }
  function fin(apply){
    document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); document.removeEventListener('keydown', kd, true);
    clearInterval(tmr); if(box) box.remove();
    var hl = cv.querySelectorAll('.mqhit'), k; for(k = 0; k < hl.length; k++) hl[k].classList.remove('mqhit');
    ui.altBusy = false; placeHint(''); ui.altHintOn = false;
    if(!apply || !moved) return;
    var set = base.slice(); hits.forEach(function(u){ if(set.indexOf(u) < 0) set.push(u); });
    var vr = visRows().map(function(i){ return P.items[i].uid; }); set = vr.filter(function(u){ return set.indexOf(u) >= 0; });
    if(!set.length){ if(!add) deselectAll(); return; }
    ui.sel = set; ui.anchor = set[0]; ui.cell = { uid:set[set.length - 1], col:(ui.cell && ui.cell.col) || 'name' }; ui.rowSel = 'tl'; afterSelect();
  }
  function up(ev){ last = ev; paint(); fin(true); }
  function kd(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); ev.preventDefault(); fin(false); } }
  document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true); document.addEventListener('keydown', kd, true);
  tmr = setInterval(edge, 30);
}
document.addEventListener('mousedown',function(e){
  if(e.button !== 0 || !e.altKey || ui.place || ui.edit || ui.altBusy) return;
  if((e.ctrlKey || e.metaKey) && dupTarget(e.clientX, e.clientY)) return;   /* Ctrl+Alt su una barra, un periodo o un marker: duplicazione; altrove: selezione ad area che si aggiunge */
  if(document.querySelector('dialog[open]')) return;
  if(e.target.closest && (e.target.closest('.tledit') || e.target.closest('.ptedit') || e.target.closest('.mtedit'))) return;
  var z = altZone(e.clientX, e.clientY); if(!z) return;
  e.preventDefault(); e.stopPropagation(); ui.altUsed = true; closePop(); eatClick();
  if(z.kind === 'unlink'){ depDelete(z.from, z.to); toast('Collegamento eliminato.', 1800); return; }
  if(z.kind === 'cut'){ setActive(z.uid, 'name', 'single'); ui.rowSel = 'tl'; refreshSel(); actSplit(z.dn); return; }
  if(z.kind === 'marker'){ var dn = placeDN(e); if(dn !== null) addMarkerAt(dn); return; }
  if(z.kind === 'period'){ altPeriod(e); return; }
  altArea(e);
}, true);
function periodEdit(seg, pr){
  var inn = $('#tlIn'), inp = h('input',{ type:'text', class:'ptedit', value:pr.name, maxlength:'60', 'aria-label':'Nome del periodo', autocomplete:'off', spellcheck:'false' }), done = false;
  var pbr = +document.documentElement.style.getPropertyValue('--pbr') || 1, ln = +seg.getAttribute('data-lane') || 0;
  inp.style.left = seg.style.left; inp.style.bottom = 'calc(' + seg.parentNode.style.bottom.replace(/^calc\((.*)\)$/, '$1') + ' + 17px*var(--k)*' + (pbr - 1 - ln) + ')'; inp.style.height = 'calc(17px*var(--k))'; inp.style.width = Math.max(130, parseFloat(seg.style.width) || 0)+'px';
  inn.appendChild(inp); inp.focus(); inp.select();
  function fin(save){
    if(done) return; done = true; var v = inp.value.trim(); inp.remove();
    if(save && v && v !== pr.name) commit('Rinomina periodo', function(p){ var q = p.periods.filter(function(z){ return z.uid === pr.uid; })[0]; if(q) q.name = v; });
  }
  inp.addEventListener('keydown',function(ev){ ev.stopPropagation(); if(ev.key === 'Enter'){ ev.preventDefault(); fin(true); } else if(ev.key === 'Escape'){ ev.preventDefault(); fin(false); } });
  inp.addEventListener('blur',function(){ fin(true); });
  inp.addEventListener('mousedown',function(ev){ ev.stopPropagation(); });
}
function periodDuplicate(uid_){
  var cp = null;
  commit('Duplica periodo', function(p){
    var q = p.periods.filter(function(z){ return z.uid === uid_; })[0]; if(!q) return;
    var at = p.periods.indexOf(q); cp = JSON.parse(JSON.stringify(q)); cp.uid = uid(); cp.name = (q.name ? q.name + ' ' : '') + '(copia)'; cp.lane = (periodLanes(p.periods).map[uid_] || 0) + 0.25;
    p.periods.splice(at + 1, 0, cp);
    var res = periodLanes(p.periods); p.periods.forEach(function(z){ if(res.map[z.uid] !== undefined) z.lane = res.map[z.uid]; });
  });
  return cp;
}
function markerDuplicate(uid_){
  var cp = null;
  commit('Duplica marker', function(p){
    var q = p.markers.filter(function(z){ return z.uid === uid_; })[0]; if(!q || q.kind !== 'custom') return;
    var at = p.markers.indexOf(q); cp = JSON.parse(JSON.stringify(q)); cp.uid = uid(); cp.name = (q.name ? q.name + ' ' : '') + '(copia)'; p.markers.splice(at + 1, 0, cp);
  });
  return cp;
}
function periodMenu(x, y, pr, anchor){
  var r = anchor.getBoundingClientRect();
  openMenuAt(x, y, [
    { label:pr.name, disabled:true }, { sep:true },
    { label:'Modifica…', fn:function(){ openPeriods(anchor, pr.uid); } },
    { label:'Duplica', fn:function(){ periodDuplicate(pr.uid); } },
    { label:'Porta su di una riga', disabled:(periodLanes(P.periods).map[pr.uid] || 0) <= 0, fn:function(){ commit('Sposta periodo in verticale', function(p){ periodSetLane(p, pr.uid, (periodLanes(p.periods).map[pr.uid] || 0) - 1); }); } },
    { label:'Porta giù di una riga', fn:function(){ commit('Sposta periodo in verticale', function(p){ periodSetLane(p, pr.uid, Math.min(PB_MAXROWS - 1, (periodLanes(p.periods).map[pr.uid] || 0) + 1)); }); } },
    { label:'Cambia colore…', fn:function(){ colorPicker({ getBoundingClientRect:function(){ return r; }, isConnected:true }, { title:'Colore del periodo', cur:pr.color, onPick:function(cv){ commit('Cambia colore del periodo', function(p){ var q = p.periods.filter(function(z){ return z.uid === pr.uid; })[0]; if(q && cv) q.color = cv; }); } }); } },
    { label:pr.tint === false ? 'Attiva la tinta di sfondo' : 'Solo linea (senza tinta di sfondo)', fn:function(){ commit('Tinta del periodo', function(p){ var q = p.periods.filter(function(z){ return z.uid === pr.uid; })[0]; if(q) q.tint = q.tint === false; }); } },
    { label:'Elimina', fn:function(){ commit('Elimina periodo', function(p){ p.periods = p.periods.filter(function(z){ return z.uid !== pr.uid; }); }); } }
  ]);
}
function openPeriods(anchor, focusUid){
  if(!anchor || !anchor.isConnected) anchor = $('#tlCmds [data-act="band"]') || $('#tlCmds') || document.body;
  var c = h('div',{ class:'mkset', 'data-wide':'1' }, h('h3',{ text:'Fascia dei periodi' }));
  function again(){ if(ui.popClosing) return; openPeriods(anchor, null); }
  c.appendChild(swRow('Mostra tutti i periodi (fascia e colorazione della timeline)', P.view.periodBand !== false, function(v){ setView('periodBand', v); again(); }));
  c.appendChild(swRow('Colora la timeline in corrispondenza dei periodi', P.view.periodTint !== false, function(v){ setView('periodTint', v); again(); }, 'Interruttore generale della colorazione di sfondo: la fascia dei periodi resta visibile e la colorazione di ciascun periodo resta invariata.'));
  (function(){
    var apOn = P.view.activeProj !== false, ar0 = activeRange(), gh0 = PALETTE.verde[1];
    var apEye = h('button',{ class:'tbtn eye'+(apOn ? '' : ' off'), type:'button', 'aria-pressed':String(apOn), 'aria-label':apOn ? 'Nascondi il periodo Progetto' : 'Mostra il periodo Progetto', 'data-tip':apOn ? 'Nascondi dalla fascia dei periodi' : 'Mostra nella fascia dei periodi', onclick:function(){ setView('activeProj', !apOn); again(); } }, icon(apOn ? 'eye' : 'eyeoff'));
    var apNm = h('input',{ type:'text', class:'numin wide', value:'Progetto (dal primo all\'ultimo item)', disabled:true, 'aria-label':'Periodo Progetto, calcolato dagli item' });
    var apA = h('input',{ type:'text', class:'numin', value:ar0 ? fmtISO(fromDN(ar0[0])) : '', disabled:true, 'aria-label':'Inizio del progetto' }), apB = h('input',{ type:'text', class:'numin', value:ar0 ? fmtISO(fromDN(ar0[1])) : '', disabled:true, 'aria-label':'Fine del progetto' });
    c.appendChild(h('div',{ class:'pdx apj'+(apOn ? '' : ' hid'), 'data-tip':'Periodo calcolato dall\'item che inizia per primo a quello che finisce per ultimo: non si modifica, si mostra o si nasconde.' }, h('span',{ class:'grip', style:'visibility:hidden' }, icon('grip')), h('span',{ class:'pc', style:'background:'+gh0, 'aria-hidden':'true' }), apNm, dateBox(apA), dateBox(apB), apEye));
  })();
  var lanesNow = periodLanes(P.periods), prows = [];
  (P.periods || []).forEach(function(pr, pi){
    var hx = periodHex(pr);
    var pgrip = h('span',{ class:'grip', 'data-tip':'Trascina per cambiare la priorità', 'aria-label':'Trascina per riordinare' }, icon('grip'));
    var sw = h('button',{ class:'pc', type:'button', 'aria-label':'Colore del periodo', style:'background:'+hx });
    var nm = h('input',{ type:'text', class:'numin wide', value:pr.name, maxlength:'60', 'aria-label':'Nome del periodo' });
    var d1 = h('input',{ type:'text', class:'numin', value:pr.start ? fmtISO(pr.start) : '', placeholder:'inizio', 'aria-label':'Inizio del periodo' });
    var d2 = h('input',{ type:'text', class:'numin', value:pr.end ? fmtISO(pr.end) : '', placeholder:'fine', 'aria-label':'Fine del periodo' });
    function save(){
      var y = +todayISO().slice(0,4), a = parseDateText(d1.value, y), b = parseDateText(d2.value, y);
      if(!a || !b){ toast('Data non valida. Esempio: 24/12/26.'); again(); return; }
      if(b < a){ toast('La fine non può precedere l\'inizio.'); again(); return; }
      commit('Modifica periodo', function(p){ var q = p.periods.filter(function(z){ return z.uid === pr.uid; })[0]; if(!q) return; q.name = nm.value.trim() || q.name; q.start = a; q.end = b; });
      again();
    }
    [nm, d1, d2].forEach(function(el){ el.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key === 'Enter'){ e.preventDefault(); save(); } }); el.addEventListener('change', save); });
    var prow = null;
    sw.addEventListener('click',function(){ toggleInlineMask(prow, { cur:pr.color, onPick:function(cv){ commit('Cambia colore del periodo', function(p){ var q = p.periods.filter(function(z){ return z.uid === pr.uid; })[0]; if(q && cv) q.color = cv; }); setTimeout(again, 0); } }); });
    var del = h('button',{ class:'tbtn', type:'button', 'aria-label':'Elimina il periodo', onclick:function(){ commit('Elimina periodo', function(p){ p.periods = p.periods.filter(function(z){ return z.uid !== pr.uid; }); }); again(); } }, icon('trash'));
    var tn = pr.tint !== false;
    var tint = h('button',{ class:'tbtn tintb'+(tn ? ' on' : ''), type:'button', 'aria-pressed':String(tn), 'aria-label':'Tinta di sfondo nella timeline', 'data-tip':tn ? 'Tinta di sfondo nella timeline: attiva. Clic per lasciare solo la linea nella fascia' : 'Tinta di sfondo nella timeline: disattivata. Clic per attivarla',
      onclick:function(){ commit(tn ? 'Periodo senza tinta di sfondo' : 'Periodo con tinta di sfondo', function(p){ var q = p.periods.filter(function(z){ return z.uid === pr.uid; })[0]; if(q) q.tint = !tn; }); again(); } }, icon('layers'));
    var lnNow = lanesNow.map[pr.uid] || 0;
    var upb = h('button',{ class:'tbtn', type:'button', disabled:lnNow <= 0, 'aria-label':'Porta il periodo su di una riga', 'data-tip':'Porta su di una riga nella fascia (trascinabile anche dalla timeline)', onclick:function(){ commit('Sposta periodo in verticale', function(p){ periodSetLane(p, pr.uid, (periodLanes(p.periods).map[pr.uid] || 0) - 1); }); again(); } }, icon('chup'));
    var dnb = h('button',{ class:'tbtn', type:'button', 'aria-label':'Porta il periodo giù di una riga', 'data-tip':'Porta giù di una riga nella fascia (trascinabile anche dalla timeline)', onclick:function(){ commit('Sposta periodo in verticale', function(p){ periodSetLane(p, pr.uid, Math.min(PB_MAXROWS - 1, (periodLanes(p.periods).map[pr.uid] || 0) + 1)); }); again(); } }, icon('chdn'));
    var dpb = h('button',{ class:'tbtn', type:'button', 'aria-label':'Duplica il periodo', 'data-tip':'Duplica il periodo (stesse date: si dispone su una nuova riga). Nella timeline: Ctrl+Alt+trascina', onclick:function(){ periodDuplicate(pr.uid); again(); } }, icon('copy'));
    prow = h('div',{ class:'pdr'+(focusUid === pr.uid ? ' foc' : '') }, pgrip, sw, nm, dateBox(d1), dateBox(d2), upb, dnb, tint, dpb, del); c.appendChild(prow); prows.push(prow);
    pgrip.addEventListener('mousedown',function(ev){
      ev.preventDefault();
      var to = pi;
      function mv(e){
        prows.forEach(function(r){ r.classList.remove('dropb', 'dropa'); });
        to = prows.length;
        for(var q = 0; q < prows.length; q++){ var rc = prows[q].getBoundingClientRect(); if(e.clientY < rc.top + rc.height / 2){ to = q; break; } }
        if(to < prows.length) prows[to].classList.add('dropb'); else prows[prows.length - 1].classList.add('dropa');
      }
      function up(){
        document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up);
        if(to !== pi && to !== pi + 1){
          commit('Riordina periodi', function(p){ var it = p.periods.splice(pi, 1)[0]; p.periods.splice(to > pi ? to - 1 : to, 0, it); });
        }
        again();
      }
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
    });
  });
  if(!(P.periods || []).length) c.appendChild(h('div',{ class:'note', text:'Nessun periodo definito. Un periodo è un intervallo di date con nome e colore (per esempio una fase o un\'interruzione) che compare nella fascia sotto i giorni e come tinta leggera nella griglia.' }));
  c.appendChild(h('div',{ class:'mkb' }, h('button',{ class:'btn', type:'button', text:'Nuovo periodo', onclick:function(){
    var base = ui.geo ? fromDN(Math.round(ui.geo.a + (($('#tlBody').scrollLeft + ui.geo.cw / 2) / ui.geo.px))) : todayV();
    commit('Nuovo periodo', function(p){ p.periods.push(defPeriod(base)); }); again();
  } })));
  c.appendChild(h('div',{ class:'note', text:'Se due periodi si sovrappongono si dispongono su righe distinte e la fascia si alza. La riga si cambia con le frecce o trascinando il periodo in verticale nella timeline. Ctrl+Alt+trascina duplica. L\'ordine dell\'elenco è la priorità (si cambia trascinando la maniglia a sinistra): il primo periodo occupa la riga più bassa della fascia e, dove due periodi si sovrappongono, prevale nella colorazione della timeline. Date nel formato gg/mm/aa.' }));
  openPopover(anchor, c);
}
function newMarker(anchor){
  var base = ui.geo ? fromDN(Math.round(ui.geo.a + (($('#tlBody').scrollLeft + ui.geo.cw / 2) / ui.geo.px))) : todayV(), mk = null;
  commit('Nuovo marker', function(p){ mk = defMarker('custom', 'Nuovo marker', 'arancio'); mk.date = base; p.markers.push(mk); });
  if(mk) setTimeout(function(){ var tag = $('#tlHead .mtag[data-m="'+mk.uid+'"]'); if(tag) mkEdit(tag, mk); }, 0);
}
function realignMarkers(){
  commit('Riallinea i marker alle attività', function(p){ p.calendar.projectStart = null; p.calendar.projectEnd = null; p.calendar.projectStartLock = false; p.calendar.projectEndLock = false; p.markers.forEach(function(m){ if(m.kind === 'start' || m.kind === 'end') m.date = null; }); });
}

