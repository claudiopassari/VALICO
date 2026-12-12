/* Interazione con le barre */
function tlPos(e){
  var cv = $('#tlCv'), g = ui.geo, tb = $('#tlBody'); if(!cv || !g || !tb) return null;
  var br = tb.getBoundingClientRect();
  if(e.clientX > br.left + tb.clientWidth || e.clientY > br.top + tb.clientHeight) return null;
  var rows = cv.querySelectorAll('.trow'); if(!rows.length) return null;
  var r0 = rows[0].getBoundingClientRect(), rh = r0.height, r = cv.getBoundingClientRect();
  var k = Math.floor((e.clientY - r0.top) / rh); if(k < 0) return null; if(k >= rows.length) k = rows.length - 1;
  var x = e.clientX - r.left, vr = visRows();
  if(k >= vr.length) return { none:true, k:vr.length, x:x, dn:g.a + Math.floor(x / g.px), row:rows[vr.length] };   /* sotto l'ultimo item: la nuova barra nasce sempre sulla prima riga libera */
  return { k:k, i:vr[k], x:x, dn:g.a + Math.floor(x / g.px), row:rows[k] };
}
function tlHit(pos){
  var it = P.items[pos.i], g = ui.geo, grp = isGroupAt(P, pos.i), ms = it.type === 'milestone', Z = 10;
  var s = it.start ? toDN(it.start) : null, e = it.end ? toDN(it.end) : null;
  if(s === null || (!ms && e === null)) return grp ? 'none' : 'draw';
  if(ms) e = s;
  var x0 = (s - g.a) * g.px, x1 = (e - g.a + 1) * g.px;
  if(grp || ms) return (pos.x < x0 - 2 || pos.x > x1 + 2) ? (grp ? 'none' : 'row') : 'move';
  var Zi = Math.min(7, (x1 - x0) / 3);   /* zona interna, verso il centro della barra */
  if(pos.x >= x0 + Zi && pos.x <= x1 - Zi) return 'move';
  if(pos.x < x0 + Zi && pos.x >= x0 - Z) return 'left';
  if(pos.x > x1 - Zi && pos.x <= x1 + Z) return 'right';
  return 'row';
}
function tlEditLabel(pos){
  var it = P.items[pos.i], u = it.uid, row = pos.row, g = ui.geo, s = it.start ? toDN(it.start) : null, e, x0, x1, cur, inp, done = false;
  if(s === null) return;
  if(ui.tlEdit) return;
  e = it.end ? toDN(it.end) : s; x0 = (s - g.a) * g.px; x1 = (e - g.a + 1) * g.px;
  cur = it.barLabel || it.name || '';
  inp = h('input',{ type:'text', class:'tledit', value:cur, maxlength:'200', 'aria-label':'Modifica l\'etichetta della barra', autocomplete:'off', spellcheck:'false' });
  inp.style.left = Math.max(0, x0 - 4)+'px'; inp.style.width = Math.max(180, x1 - x0 + 8)+'px';
  row.appendChild(inp); ui.tlEdit = inp; inp.focus(); inp.select();
  function fin(save){
    if(done) return; done = true; ui.tlEdit = null;
    var v = inp.value; inp.remove();
    if(save && v !== cur){ var nv = (v.trim() === (it.name || '').trim()) ? '' : v; commit('Modifica etichetta', function(p){ return setField(p, u, 'label', nv); }); }
  }
  inp.addEventListener('keydown',function(ev){ ev.stopPropagation(); if(ev.key === 'Enter'){ ev.preventDefault(); fin(true); } else if(ev.key === 'Escape'){ ev.preventDefault(); fin(false); } });
  inp.addEventListener('blur',function(){ fin(true); });
}
function mkEdit(tag, m){
  var inn = $('#tlIn'), inp = h('input',{ type:'text', class:'mtedit', value:m.name, maxlength:'60', 'aria-label':'Nome del marker', autocomplete:'off', spellcheck:'false' }), done = false;
  inp.style.left = tag.style.left; inp.style.bottom = tag.style.bottom;
  inn.appendChild(inp); inp.focus(); inp.select();
  function fin(save){
    if(done) return; done = true; var v = inp.value.trim(); inp.remove();
    if(save && v && v !== m.name) commit('Rinomina marker', function(p){ var q = p.markers.filter(function(z){ return z.uid === m.uid; })[0]; if(q) q.name = v; });
  }
  inp.addEventListener('keydown',function(ev){ ev.stopPropagation(); if(ev.key === 'Enter'){ ev.preventDefault(); fin(true); } else if(ev.key === 'Escape'){ ev.preventDefault(); fin(false); } });
  inp.addEventListener('blur',function(){ fin(true); });
  inp.addEventListener('mousedown',function(ev){ ev.stopPropagation(); });
}
var DOW_FULL = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
function dayMenu(x, y, dn){
  if(virtOn()){ toast('Nel calendario virtuale non ci sono festività né eccezioni.', 3200); return; }
  var cal = P.calendar, iso = fromDN(dn), cur = isWork(cal, dn), ex = (cal.exceptions || []).filter(function(z){ return z.date === iso; })[0], hl = isHoliday(cal, dn);
  function setDay(working){
    commit(working === null ? 'Ripristina il giorno' : working ? 'Giorno lavorativo' : 'Giorno non lavorativo', function(p){
      var cl = p.calendar, others = (cl.exceptions || []).filter(function(z){ return z.date !== iso; });
      if(working !== null){
        var def = isWork(Object.assign({}, cl, { exceptions:others }), dn);
        if(working !== def) others.push({ date:iso, working:working });
      }
      cl.exceptions = others; return retimeAll(p) && null;
    });
  }
  var tt = DOW_FULL[dnWeekday(dn)]; tt = tt.charAt(0).toUpperCase()+tt.slice(1)+' '+fmtISO(iso);
  openMenuAt(x, y, [
    { label:tt, disabled:true, note:hl ? 'festivo' : (ex ? 'eccezione' : '') },
    { sep:true },
    { label:'Giorno lavorativo', disabled:cur, fn:function(){ setDay(true); } },
    { label:'Giorno non lavorativo', disabled:!cur, fn:function(){ setDay(false); } },
    { label:'Ripristina il calendario', disabled:!ex, fn:function(){ setDay(null); } },
    { sep:true },
    { label:'Aggiungi marker qui', keys:'Alt+M', fn:function(){ addMarkerAt(dn); } },
    { label:'Aggiungi periodo qui', keys:'Alt+P', fn:function(){ addPeriodAt(dn); } },
    { label:'Vai a oggi', fn:function(){ tlGoToday(); } }
  ]);
}
function startTlReorder(e0, u0, prevSel){
  var tb = $('#tlBody'), cv = $('#tlCv'), uids = prevSel.indexOf(u0) >= 0 ? prevSel.slice() : [u0], st = { active:false, sy:e0.clientY, line:null, res:null };
  function geom(ev){
    var vr = visRows(), r0 = cv.getBoundingClientRect(), tr = cv.querySelector('.trow'), rh = (tr && tr.offsetHeight) || 32;
    var k = Math.max(0, Math.min(vr.length, Math.round((ev.clientY - r0.top) / rh)));
    var insertAt = k < vr.length ? vr[k] : P.items.length, range = dropRange(P, topsOf(P, uids), insertAt);
    return { y:k * rh, insertAt:insertAt, range:range, delta:range ? Math.max(range.min, Math.min(range.max, 0)) : 0 };
  }
  function onMove(ev){
    if(!st.active){ if(Math.abs(ev.clientY - st.sy) < 6) return; st.active = true; }
    var r = tb.getBoundingClientRect(); if(ev.clientY < r.top + 30) tb.scrollTop -= 14; else if(ev.clientY > r.bottom - 30) tb.scrollTop += 14;
    st.res = geom(ev);
    if(!st.line){ st.line = h('div',{ class:'tdrop' }); cv.appendChild(st.line); }
    st.line.classList.toggle('bad', !st.res.range); st.line.style.top = (st.res.y - 1)+'px';
  }
  function cleanup(){ document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); document.removeEventListener('keydown', onKey, true); if(st.line) st.line.remove(); }
  function onUp(){
    var res = st.res; cleanup();
    if(!st.active || !res || !res.range) return;
    commit('Sposta item', function(p){ opDrop(p, uids, res.insertAt, res.delta); });
    ui.sel = uids.filter(function(u){ return !!itemByUid(u); }); ui.anchor = u0; selectedHiddenFix(); afterSelect();
  }
  function onKey(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); st.active = false; cleanup(); } }
  document.addEventListener('mousemove', onMove); document.addEventListener('mouseup', onUp); document.addEventListener('keydown', onKey, true);
}
function setLinkMode(on, rigid){   /* rigid: i collegamenti creati sono rigidi (barre a distanza fissa, spostate insieme) */
  ui.linkMode = !!on; ui.linkRigid = !!(on && rigid); syncLinking();
  var b = $('#tlCmds [data-act="link"]'), r = $('#tlCmds [data-act="linkRigid"]');
  if(b){ b.classList.toggle('on', ui.linkMode && !ui.linkRigid); b.setAttribute('aria-pressed', String(ui.linkMode && !ui.linkRigid)); }
  if(r){ r.classList.toggle('on', ui.linkMode && ui.linkRigid); r.setAttribute('aria-pressed', String(ui.linkMode && ui.linkRigid)); }
  if(ui.linkMode) toast(ui.linkRigid ? 'Modalità collegamento rigido: trascina da un punto di una barra a un punto di un\'altra; le due barre resteranno a distanza fissa e si sposteranno insieme. Esc per uscire.' : 'Modalità collegamento: trascina da un punto di una barra a un punto di un\'altra. Esc per uscire.', 4200);
}
function syncLinking(){ var tb = $('#tlBody'); if(tb) tb.classList.toggle('linking', !!(ui.linkMode || ui.shiftDown)); }
var DEP_TYPES = [['FS','Fine-inizio'],['SS','Inizio-inizio'],['FF','Fine-fine'],['SF','Inizio-fine']];
function depEdit(anchor, from, to){
  var succ = itemByUid(to), pr = succ && (succ.predecessors || []).filter(function(x){ return x.uid === from; })[0], pa = itemByUid(from);
  if(!pr) return;
  var c = h('div',null, h('h3',{ text:'Collegamento' }), h('div',{ class:'sub', text:(pa.name || 'item')+' → '+(succ.name || 'item') }));
  c.appendChild(h('div',{ class:'sub2', text:'Natura' }));
  c.appendChild(segControl([['flex', 'Flessibile'], ['rigid', 'Rigido']], pr.rigid ? 'rigid' : 'flex', function(v){
    commit(v === 'rigid' ? 'Rendi rigido il collegamento' : 'Rendi flessibile il collegamento', function(p){ return opSetRigid(p, from, to, v === 'rigid'); });
    closePop();
  }));
  c.appendChild(h('div',{ class:'note', text:'Flessibile: il successore non può iniziare prima del predecessore, ma se questo si sposta il successore resta dov\'è (a meno che non venga superato). Rigido: le due barre sono legate a una distanza fissa e si spostano sempre insieme, nei due versi.' }));
  c.appendChild(h('div',{ class:'sub2', text:'Tipo' }));
  c.appendChild(segControl(DEP_TYPES.map(function(t){ return [t[0], t[0]]; }), pr.type || 'FS', function(v){
    commit('Cambia tipo di collegamento', function(p){ var q = itemByUid2(p, to).predecessors.filter(function(x){ return x.uid === from; })[0]; if(q){ q.type = v; if(q.rigid) q.lag = rigidLagNow(p, itemByUid2(p, from), itemByUid2(p, to), v); } });
  }));
  c.appendChild(h('div',{ class:'note', text:'FS: il successore inizia dopo la fine del predecessore. SS: iniziano insieme. FF: finiscono insieme. SF: il successore finisce dopo l\'inizio del predecessore.' }));
  c.appendChild(numField('Ritardo (giorni lavorativi, negativo = anticipo)', pr.lag || 0, -365, 365, function(v){
    commit('Modifica il ritardo del collegamento', function(p){ var q = itemByUid2(p, to).predecessors.filter(function(x){ return x.uid === from; })[0]; if(q) q.lag = v; });
  }));
  c.appendChild(h('div',{ style:'margin-top:10px' }, h('button',{ class:'btn', type:'button', onclick:function(){ closePop(); depDelete(from, to); } }, icon('trash'), h('span',{ class:'lbl', text:'Elimina il collegamento' }))));
  openPopover(anchor, c);
}
function itemByUid2(p, u){ for(var i = 0; i < p.items.length; i++) if(p.items[i].uid === u) return p.items[i]; return null; }
function depDelete(from, to){
  ui.depSel = null; closePop();
  commit('Elimina collegamento', function(p){ var q = itemByUid2(p, to); if(q) q.predecessors = (q.predecessors || []).filter(function(x){ return x.uid !== from; }); });
}
function initLinks(){
  var tb = $('#tlBody'), ld = null;
  document.addEventListener('keydown',function(e){
    if(e.key === 'Shift' && !ui.shiftDown){ ui.shiftDown = true; syncLinking(); }
    if(e.key === 'Escape'){
      if(ld){ ld.cancel(); e.stopPropagation(); return; }
      if(ui.depSel){ ui.depSel = null; tlDeps(ui.geo); }
      if(ui.linkMode && !popEl && !ui.edit){ setLinkMode(false); }
    }
    if((e.key === 'Delete' || e.key === 'Backspace') && ui.depSel){
      var t = e.target, tg = t && t.tagName;
      if(tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || document.querySelector('dialog[open]')) return;
      e.preventDefault(); e.stopImmediatePropagation(); depDelete(ui.depSel.from, ui.depSel.to);
    }
  }, true);
  document.addEventListener('keyup',function(e){ if(e.key === 'Shift'){ ui.shiftDown = false; syncLinking(); if(ld && ld.sticky) ld.cancel(); } }, true);
  window.addEventListener('blur',function(){ ui.shiftDown = false; syncLinking(); if(ld && ld.sticky) ld.cancel(); });
  function dotCenter(el){ var cv = $('#tlCv').getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left + r.width / 2 - cv.left, r.top + r.height / 2 - cv.top]; }
  tb.addEventListener('mousedown',function(e){
    if(e.button !== 0) return;
    var hit = e.target.closest && e.target.closest('.dephit,.lagb');
    if(hit){
      e.stopPropagation(); e.preventDefault();
      ui.depSel = { from:hit.getAttribute('data-from'), to:hit.getAttribute('data-to') }; tlDeps(ui.geo);
      var r = { getBoundingClientRect:function(){ return { left:e.clientX, right:e.clientX, top:e.clientY, bottom:e.clientY + 4, width:0, height:4 }; }, isConnected:true };
      depEdit(r, ui.depSel.from, ui.depSel.to); return;
    }
    if(ui.depSel){ ui.depSel = null; tlDeps(ui.geo); }
    var dot = e.target.closest && e.target.closest('.ldot');
    if(!dot || !tb.classList.contains('linking')) return;
    e.stopPropagation(); e.preventDefault();
    var cv = $('#tlCv'), c0 = dotCenter(dot), svg = document.createElementNS('http://www.w3.org/2000/svg','svg'), path = document.createElementNS('http://www.w3.org/2000/svg','path');
    svg.setAttribute('class','tlink'); svg.setAttribute('width', cv.offsetWidth); svg.setAttribute('height', cv.offsetHeight); svg.appendChild(path); cv.appendChild(svg);
    ld = { uid:dot.getAttribute('data-u'), end:dot.getAttribute('data-e'), hot:null };
    function mv(ev){
      var r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      path.setAttribute('d','M'+c0[0]+' '+c0[1]+' L'+x+' '+y); svg.setAttribute('class', 'tlink' + ((ev.ctrlKey || ev.metaKey || ui.linkRigid) ? ' rig' : ''));
      var under = document.elementFromPoint(ev.clientX, ev.clientY), d2 = under && under.closest && under.closest('.ldot');
      if(ld.hot && ld.hot !== d2) ld.hot.classList.remove('hot');
      ld.hot = d2 && d2 !== dot ? d2 : null; if(ld.hot) ld.hot.classList.add('hot');
    }
    function finish(ev){
      document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', end); document.removeEventListener('mousedown', second, true);
      placeHint(null);
      var under = document.elementFromPoint(ev.clientX, ev.clientY), tgt = null, te = null;
      if(under && under.closest){
        var d2 = under.closest('.ldot'), b2 = under.closest('.bar,.ms,.ind');
        if(d2){ tgt = d2.getAttribute('data-u'); te = d2.getAttribute('data-e'); }
        else if(b2){ var br = b2.getBoundingClientRect(); tgt = b2.getAttribute('data-u'); te = ev.clientX < br.left + br.width / 2 ? 's' : 'e'; }
      }
      cleanup();
      if(!tgt || tgt === ld.uid) { ld = null; return; }
      var src = ld, rigid = !!(ev.ctrlKey || ev.metaKey || ui.linkRigid); ld = null;
      var si = itemByUid(src.uid), ti = itemByUid(tgt);
      if(si && ti && (si.type === 'indication' || ti.type === 'indication')){
        var ind = si.type === 'indication' ? si : ti, oth = ind === si ? ti : si;
        if(oth.type === 'indication'){ toast('Un\'indicazione non può coprirne un\'altra.'); return; }
        commit('Copri un\'attività con l\'indicazione', function(p){ return opCover(p, ind.uid, oth.uid, true); }); return;
      }
      var ty = src.end === 'e' ? (te === 's' ? 'FS' : 'FF') : (te === 's' ? 'SS' : 'SF');
      commit(rigid ? 'Nuovo collegamento rigido' : 'Nuovo collegamento', function(p){ return opLink(p, src.uid, tgt, ty, rigid); });
    }
    /* rilascio del mouse: se è sopra una destinazione il collegamento è creato; se no e Maiusc è ancora premuto la freccia resta agganciata (secondo clic) */
    function end(ev){
      var under = document.elementFromPoint(ev.clientX, ev.clientY), ok = under && under.closest && under.closest('.ldot,.bar,.ms,.ind'), same = ok && ok.getAttribute('data-u') === ld.uid;
      if((!ok || same) && ui.shiftDown){
        ld.sticky = true; document.removeEventListener('mouseup', end);
        placeHint('Clic su una barra o su un punto per collegare (Ctrl: collegamento rigido). Esc o rilascio di Maiusc: annulla.');
        document.addEventListener('mousedown', second, true); return;
      }
      finish(ev);
    }
    function second(ev){
      if(ev.button !== 0){ return; }
      ev.stopPropagation(); ev.preventDefault();
      finish(ev);
    }
    function cleanup(){ svg.remove(); if(ld && ld.hot) ld.hot.classList.remove('hot'); }
    ld.cancel = function(){ document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', end); document.removeEventListener('mousedown', second, true); placeHint(null); cleanup(); ld = null; };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', end);
    mv(e);
  }, true);
  tb.addEventListener('contextmenu',function(e){
    var hit = e.target.closest && e.target.closest('.dephit,.lagb'); if(!hit) return;
    e.preventDefault(); e.stopPropagation();
    var from = hit.getAttribute('data-from'), to = hit.getAttribute('data-to'), succ = itemByUid(to), pr = succ && (succ.predecessors || []).filter(function(x){ return x.uid === from; })[0];
    if(!pr) return;
    ui.depSel = { from:from, to:to }; tlDeps(ui.geo);
    var ent = [{ label:pr.rigid ? 'Rendi flessibile il collegamento' : 'Rendi rigido il collegamento', fn:function(){ commit(pr.rigid ? 'Rendi flessibile il collegamento' : 'Rendi rigido il collegamento', function(p){ return opSetRigid(p, from, to, !pr.rigid); }); } }, { sep:true }, { label:'Modifica il ritardo…', fn:function(){ depEdit({ getBoundingClientRect:function(){ return { left:e.clientX, right:e.clientX, top:e.clientY, bottom:e.clientY + 4, width:0, height:4 }; }, isConnected:true }, from, to); } }, { sep:true }];
    DEP_TYPES.forEach(function(t){ ent.push({ label:'Tipo: '+t[0]+' ('+t[1].toLowerCase()+')', disabled:(pr.type || 'FS') === t[0], fn:function(){ commit('Cambia tipo di collegamento', function(p){ var q = itemByUid2(p, to).predecessors.filter(function(x){ return x.uid === from; })[0]; if(q) q.type = t[0]; }); } }); });
    ent.push({ sep:true }); ent.push({ label:'Elimina il collegamento', keys:'Canc', fn:function(){ depDelete(from, to); } });
    openMenuAt(e.clientX, e.clientY, ent);
  }, true);
}
function tlZoomWheel(e){
  var g = ui.geo, tb = $('#tlBody'); if(!g || !tb) return;
  var f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016)), base = ui.px || g.px, np = Math.min(g.pxMax, Math.max(g.pxMin, base * f));
  if(Math.abs(np - base) < 1e-6) return;
  var off = e.clientX - tb.getBoundingClientRect().left, dnc = (tb.scrollLeft + off) / g.px;
  ui.px = np; ui.tlForceSL = Math.max(0, dnc * np - off);
  if(!ui.zRaf) ui.zRaf = requestAnimationFrame(function(){ ui.zRaf = 0; renderTimeline(); });
}
