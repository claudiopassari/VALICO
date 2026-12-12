/* ===================== Selettore calendario ===================== */
var WD = ['L','M','M','G','V','S','D'];
function openVirtPicker(anchor, u, colId){
  var it = itemByUid(u); if(!it) return;
  var cur = it[colId] ? toDN(it[colId]) - VBASE + 1 : '';
  var inp = h('input',{ type:'text', class:'numin wide', value:cur === '' ? '' : 'G'+cur, placeholder:'es. G12', 'aria-label':'Giorno del progetto' });
  function go(){ var iso = parseDateText(inp.value, 0); if(iso === false || iso === ''){ toast('Giorno non valido. '+dateHint()); return; } pickDate(u, colId, iso); }
  inp.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key === 'Enter'){ e.preventDefault(); go(); } });
  var c = h('div',null, h('h3',{ text:colId === 'start' ? 'Giorno di inizio' : 'Giorno di fine' }),
    h('div',{ class:'exadd' }, inp, h('button',{ class:'btn', type:'button', text:'Imposta', onclick:go })),
    h('div',{ class:'note', text:'Calendario virtuale: G1 è il primo giorno del progetto; ogni giorno è lavorativo. La durata è in giorni.' }));
  openPopover(anchor, c);
  setTimeout(function(){ inp.focus(); inp.select(); }, 0);
}
var DRAW_TYPES = ['task','milestone','indication','wait'], DRAW_NAMES = { task:'Attività', milestone:'Milestone', indication:'Intervallo', wait:'Attesa' };
function openDatePicker(anchor, u, colId){
  var it = itemByUid(u); if(!it || (colId !== 'start' && colId !== 'end' && colId !== 'deadline')) return;
  if(popEl && popAnchor === anchor){ closePop(); return; }
  if(virtOn()){ openVirtPicker(anchor, u, colId); return; }
  var cur = it[colId] ? toDN(it[colId]) : NaN, sel = isNaN(cur) ? null : cur, today = toDN(todayISO());
  var base = new Date((sel !== null ? sel : today) * DAYMS), y = base.getUTCFullYear(), m = base.getUTCMonth();
  var box = h('div',{ class:'calp' }), dragA = null;
  function draw(){
    box.textContent = '';
    var prev = h('button',{ class:'tbtn', type:'button', 'aria-label':'Mese precedente' }, icon('left')), next = h('button',{ class:'tbtn', type:'button', 'aria-label':'Mese successivo' }, icon('right'));
    prev.addEventListener('click',function(){ m--; if(m < 0){ m = 11; y--; } draw(); });
    next.addEventListener('click',function(){ m++; if(m > 11){ m = 0; y++; } draw(); });
    box.appendChild(h('div',{ class:'ch' }, prev, h('b',{ text:MESI_FULL[m]+' '+y }), next));
    var rs = null, re = null;
    if(it.type !== 'milestone' && it.start && it.end){ rs = toDN(it.start); re = toDN(it.end); }
    var g = h('div',{ class:'grid' }), first = Math.round(Date.UTC(y, m, 1) / DAYMS), off = (dnWeekday(first) + 6) % 7, k, dn, dd, cls, hol;
    WD.forEach(function(w){ g.appendChild(h('div',{ class:'wd', text:w })); });
    hol = holidaysIT(y);
    for(k = 0; k < 42; k++){
      dn = first - off + k; dd = new Date(dn * DAYMS);
      cls = 'd';
      if(dd.getUTCMonth() !== m) cls += ' o';
      if(!isWork(P.calendar, dn)){ cls += ' nw'; if(P.calendar.country === 'IT' && (holidaysIT(dd.getUTCFullYear())[dn])) cls += ' hl'; }
      if(rs !== null && dn >= rs && dn <= re){ cls += ' in'; if(dn === rs) cls += ' rs'; if(dn === re) cls += ' re'; if(dn === rs || dn === re) cls += ' ep'; }
      if(dn === today) cls += ' td';
      if(dn === sel) cls += ' sel';
      (function(dn2){
        var b = h('button',{ class:cls, type:'button', 'data-dn':String(dn2), text:String(dd.getUTCDate()) });
        b.addEventListener('click',function(){ pickDate(u, colId, fromDN(dn2)); });
        /* trascinando da un giorno all'altro si inseriscono insieme inizio e fine */
        b.addEventListener('mousedown',function(ev){
          if(ev.button !== 0 || it.type === 'milestone' || it.type === 'group' || it.type === 'indication' || colId === 'deadline') return;
          dragA = dn2;
          var stop = function(){ dragA = null; document.removeEventListener('mouseup', stop); };
          document.addEventListener('mouseup', stop);
        });
        b.addEventListener('mouseup',function(){
          if(dragA === null || dragA === dn2) return;
          var A = Math.min(dragA, dn2), B = Math.max(dragA, dn2); dragA = null;
          closePop();
          if(ui.sel.length !== 1 || ui.sel[0] !== u) setActive(u, colId, 'single'); else { ui.cell = { uid:u, col:colId }; refreshSel(); }
          commit('Modifica inizio e fine', function(pp){ setField(pp, u, 'start', fromDN(A)); return setField(pp, u, 'end', fromDN(B)); });
        });
        b.addEventListener('mouseenter',function(){
          var r = null;
          if(dragA !== null){ r = [Math.min(dragA, dn2), Math.max(dragA, dn2)]; paintPreview(g, r); g._cs(r, dn2); return; }
          if(it.type !== 'milestone'){ try{ var cc = clone(it); setSchedule(P, cc, colId, fromDN(dn2)); if(cc.start && cc.end) r = [toDN(cc.start), toDN(cc.end)]; }catch(x){} }
          paintPreview(g, r); g._cs(r, dn2);
        });
        g.appendChild(b);
      })(dn);
    }
    g.addEventListener('mouseleave',function(){ paintPreview(g, null); g._cs(null); });
    box.appendChild(g);
    var cnt = h('div',{ class:'cnt' });
    function dtx(n){ var d = new Date(n * DAYMS); return d.getUTCDate()+' '+MESI[d.getUTCMonth()]+' '+String(d.getUTCFullYear()).slice(2); }
    function cntSet(r, one){
      var a, b, w, c;
      if(it.type === 'milestone'){ cnt.textContent = one !== null && one !== undefined ? 'Data: '+dtx(one) : (it.start ? 'Data: '+fmtISOshort(it.start) : ''); return; }
      if(r){ a = r[0]; b = r[1]; } else if(rs !== null){ a = rs; b = re; } else { cnt.textContent = 'Scegli una data'; return; }
      w = workBetween(P.calendar, a, b); c = b - a + 1;
      cnt.textContent = 'dal '+dtx(a)+' al '+dtx(b)+' · '+w+(w === 1 ? ' giorno lavorativo' : ' giorni lavorativi')+' ('+c+' di calendario)';
    }
    cntSet(null);
    g._cs = cntSet;
    box.appendChild(cnt);
    var td = h('button',{ class:'btn', type:'button', text:'Oggi' });
    td.addEventListener('click',function(){ pickDate(u, colId, fromDN(today)); });
    box.appendChild(h('div',{ class:'cf' }, h('span',{ text:(it.type === 'milestone' || it.type === 'group' || it.type === 'indication' || colId === 'deadline') ? 'Giorni non lavorativi in grigio' : 'Trascina da un giorno all\'altro per inserire inizio e fine · non lavorativi in grigio' }), td));
  }
  draw();
  openPopover(anchor, box);
}
function fmtISOshort(iso){ var d = new Date(toDN(iso) * DAYMS); return d.getUTCDate()+' '+MESI[d.getUTCMonth()]+' '+String(d.getUTCFullYear()).slice(2); }
function paintPreview(g, r){
  var bs = g.querySelectorAll('.d'), k, v;
  for(k = 0; k < bs.length; k++){ v = +bs[k].getAttribute('data-dn'); bs[k].classList.toggle('pv', !!r && v >= r[0] && v <= r[1]); }
}
function openProgressMenu(anchor, u){
  var it = itemByUid(u); if(!it) return;
  var cur = it.progress || 0, m = h('div',{ class:'pgm' }), first = null, v;
  function pick(val){ closePop(); commit('Modifica avanzamento', function(p){ return setField(p, u, 'progress', String(val)); }); }
  for(v = 0; v <= 100; v += 10){
    (function(val){
      var b = h('div',{ class:'menuitem'+(val === cur ? ' cur' : ''), role:'menuitem', tabindex:'0', text:val+'%' });
      b.addEventListener('click',function(){ pick(val); });
      b.addEventListener('keydown',function(ev){
        var nx = null; ev.stopPropagation();
        if(ev.key === 'ArrowDown') nx = b.nextSibling || m.firstChild; else if(ev.key === 'ArrowUp') nx = b.previousSibling || m.lastChild;
        else if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); pick(val); return; }
        else if(ev.key === 'Escape'){ ev.preventDefault(); closePop(); return; }
        if(nx){ ev.preventDefault(); nx.focus(); }
      });
      m.appendChild(b); if(val === cur || (first === null && cur % 10 && val === Math.round(cur / 10) * 10)) first = b;
    })(v);
  }
  openPopover(anchor, m, true);
  popEl.classList.add('pgm-pop');
  var ar = anchor.getBoundingClientRect();
  popEl.style.left = Math.max(8, Math.min(ar.right - popEl.offsetWidth, window.innerWidth - popEl.offsetWidth - 8))+'px';
  popEl.style.top = Math.max(8, Math.min(ar.bottom + 4, window.innerHeight - popEl.offsetHeight - 8))+'px';
  (first || m.firstChild).focus();
}
function pickDate(u, colId, iso){
  var it = itemByUid(u); if(!it) return;
  closePop();
  if(ui.sel.length !== 1 || ui.sel[0] !== u) setActive(u, colId, 'single'); else { ui.cell = { uid:u, col:colId }; refreshSel(); }
  commit('Modifica '+(colId === 'start' ? 'inizio' : colId === 'end' ? 'fine' : 'scadenza'), function(p){ return setField(p, u, colId, iso); });
}

