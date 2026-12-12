/* Opzioni della timeline, calendario e marker */
function swRow(label, on, fn, tip){
  var sw = h('button',{ class:'switch', role:'switch', type:'button', 'aria-checked':String(!!on) });
  sw.addEventListener('click',function(){ var v = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', String(v)); fn(v); });
  return h('div',{ class:'swrow' }, h('span',{ text:label, 'data-tip':tip || null }), sw);
}
function numField(label, val, min, max, fn){
  var inp = h('input',{ type:'number', min:String(min), max:String(max), value:String(val), class:'numin', 'aria-label':label });
  inp.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key === 'Enter'){ e.preventDefault(); inp.blur(); } });
  inp.addEventListener('change',function(){ var v = Math.round(+inp.value); if(!isFinite(v)) v = val; v = Math.max(min, Math.min(max, v)); inp.value = String(v); fn(v); });
  return h('label',{ class:'fld inl' }, h('span',{ text:label }), inp);
}
/* sezione comprimibile del pannello Visualizza; lo stato (aperta o chiusa) è una preferenza personale */
function vSec(key, title, body, defOpen){
  var ts = prefs.tlsec || {}, open = ts[key] === undefined ? defOpen : !!ts[key];
  var box = h('div',{ class:'vsec' + (open ? ' open' : '') }), hd = h('button',{ type:'button', class:'vsh', 'aria-expanded':String(open), 'data-sec':key }, h('span',{ text:title }), icon('down'));
  hd.addEventListener('click', function(){ var o = !box.classList.contains('open'); box.classList.toggle('open', o); hd.setAttribute('aria-expanded', String(o)); prefs.tlsec = Object.assign({}, prefs.tlsec || {}); prefs.tlsec[key] = o; savePrefs(); });
  box.appendChild(hd); body.classList.add('vsb'); box.appendChild(body); return box;
}
function vRow(label, ctl, tip){ var l = h('span',{ text:label }); if(tip) l.setAttribute('data-tip', tip); return h('div',{ class:'vrow' }, l, ctl); }
function openTlOpts(anchor){
  var c = h('div',null, h('h3',{ text:'Visualizza' }));
  /* 1. intestazione */
  var b1 = h('div'), lv = P.view.hdrLevels || {}, chips = h('div',{ class:'xchips' });
  Object.keys(HDR_LBL).forEach(function(k){
    var on = k === 'wprog' ? lv[k] === true : lv[k] !== false, inScale = (HDR_BY_SCALE[P.view.scale] || []).indexOf(k) >= 0;
    var ch = h('button',{ type:'button', class:'xchip'+(on ? ' on' : '')+(inScale ? '' : ' dim'), 'aria-pressed':String(on), 'data-lv':k, 'data-tip':inScale ? (k === 'wprog' ? 'Settimane trascorse dall\'inizio dei lavori (data di inizio del progetto o item più precoce): 1, 2, 3… e −1, −2… prima dell\'inizio' : 'Mostra o nasconde la riga «'+HDR_LBL[k]+'» dell\'intestazione') : HDR_LBL[k]+': non usato in questa scala', text:HDR_LBL[k] });
    ch.addEventListener('click', function(){ var v = ch.getAttribute('aria-pressed') !== 'true'; ch.setAttribute('aria-pressed', String(v)); ch.classList.toggle('on', v); var o = Object.assign({}, P.view.hdrLevels || {}); o[k] = v; setView('hdrLevels', o); });
    chips.appendChild(ch);
  });
  b1.appendChild(h('div',{ class:'sub2', text:'Righe dell\'intestazione' })); b1.appendChild(chips);
  b1.appendChild(vRow('Settimane', segControl([['span','A scavalco'],['repeat','Mese e anno']], P.view.weekHdr || 'span', function(v){ setView('weekHdr', v); }), 'Nella forma «Mese e anno» ogni cella riporta mese e anno, centrati; il mese di una settimana è quello del suo giovedì (regola ISO 8601). Vale per le scale Giorni e Settimane. I livelli più fitti scompaiono da soli quando le colonne sono troppo strette.'));
  c.appendChild(vSec('hdr', 'Intestazione', b1, true));
  /* 2. gruppi e righe */
  var b2 = h('div');
  function gUp(){ prefs.gBar = prefs.gFrame === 'none' ? 'none' : 'thin'; savePrefs(); applyGroupStyle(); renderTimeline(); renderToolbarState(); }
  b2.appendChild(h('div',{ class:'sub2', text:'Gruppi' }));
  b2.appendChild(vRow('Gruppi', segControl([['compact','Compatta'],['extended','Estesa']], P.view.groupMode || 'compact', function(v){ setView('groupMode', v); }), 'Compatta: il gruppo è una sola riga; Estesa: i gruppi mostrano anche le barre dei figli. Si salva nel file di progetto.'));
  b2.appendChild(vRow('Fondo', segControl([['none','Nessuno'],['one','Colore del gruppo']], prefs.gFill || 'one', function(v){ prefs.gFill = v; gUp(); }), 'Colore del gruppo: il fondo ha il colore di ciascun gruppo; i sottogruppi si sovrappongono al fondo del padre e, a parità di colore, l\'intensità cresce a ogni livello. È una preferenza personale.'));
  b2.appendChild(vRow('Parentesi', segControl([['none','Nessuna'],['on','Visibile']], prefs.gPar || 'on', function(v){ prefs.gPar = v; gUp(); }), 'Linea di inizio del gruppo: è il bordo sinistro del riquadro, più spesso. Con il riquadro arrotondato ne segue gli angoli; con il riquadro squadrato o assente è una linea verticale con le estremità arrotondate. È una preferenza personale.'));
  b2.appendChild(vRow('Riquadro', segControl([['none','Nessuno'],['round','Arrotondato'],['square','Squadrato']], prefs.gFrame || 'round', function(v){ prefs.gFrame = v; gUp(); }), 'Contorno chiuso dei gruppi espansi, con scostamento per livello di annidamento (si annulla a zoom molto ridotti). È una preferenza personale.'));
  b2.appendChild(h('div',{ class:'sub2', text:'Barre' }));
  b2.appendChild(vRow('Terminazione delle barre', segControl([['round','Rotonda'],['soft','Stondata'],['square','Quadrata']], prefs.barEnd || 'soft', function(v){ prefs.barEnd = v; savePrefs(); applyGroupStyle(); renderTimeline(); }), 'Forma degli estremi delle barre: nei Gantt complessi la forma quadrata o stondata rende più leggibile il disegno. È una preferenza personale.'));
  b2.appendChild(swRow('Margine finale delle barre', prefs.barGap !== false, function(v){ prefs.barGap = v; savePrefs(); renderTimeline(); }, 'Le barre terminano poco prima del confine del giorno, così le linee dei gruppi e il giorno successivo restano distinguibili. Solo visivo: date e durate non cambiano; si annulla a zoom molto ridotti. È una preferenza personale.'));
  b2.appendChild(h('div',{ class:'sub2', text:'Righe' }));
  b2.appendChild(vRow('Densità righe', segControl([['compact','Compatta'],['normal','Normale'],['wide','Ampia']], prefs.density, function(v){ prefs.density = v; savePrefs(); applyDensity(); }), 'Altezza delle righe di elenco e timeline. È una preferenza personale.'));
  c.appendChild(vSec('grp', 'Gruppi e righe', b2, true));
  /* 3. evidenziazioni */
  var b3 = h('div');
  b3.appendChild(swRow('Indicatori delle date bloccate', P.view.showLocks !== false, function(v){ setView('showLocks', v); }, 'Pallini su inizio e fine delle barre con data bloccata.'));
  b3.appendChild(swRow('Percorso critico (CPM)', !!P.view.showCritical, function(v){ setView('showCritical', v); if(v && !P.items.some(function(x){ return x.predecessors && x.predecessors.length; })) toast('Il percorso critico richiede collegamenti tra le attività: senza dipendenze è critico solo l\'item che termina per ultimo.', 5200); }, 'Evidenzia le attività con margine zero, con il metodo del cammino critico (CPM).'));
  b3.appendChild(vRow('Calcolo critico', segControl([['visible','Date visibili'],['network','Rete logica']], P.view.critMode === 'network' ? 'network' : 'visible', function(v){ setView('critMode', v); }), 'Date visibili: il percorso critico si calcola sulle date effettive delle barre, quindi un intervallo tra un\'attività e la successiva dà margine. Rete logica: si ricalcola dalle sole dipendenze, come se le attività partissero il prima possibile.'));
  b3.appendChild(swRow('Scadenze sulla timeline', P.view.showDeadlines !== false, function(v){ setView('showDeadlines', v); }, 'Segno sulla data di scadenza di ogni item; rosso se la fine prevista la supera.'));
  b3.appendChild(swRow('Interrompi le barre nei giorni non lavorativi', !!P.view.breakNW, function(v){ setView('breakNW', v); }, 'Le attività sono disegnate a blocchi, con un vuoto in sabato, domenica e festività. Solo visivo: date, durate e calcoli non cambiano. Segue il calendario del progetto (un sabato lavorativo o un\'eccezione lavorativa mostra la barra). Gruppi, milestone e indicazioni restano continui. Si sospende sotto circa 5 px per giorno. Si salva nel file di progetto.'));
  b3.appendChild(vRow('Etichetta delle indicazioni', segControl([['adapt','Adattiva'],['side','A lato'],['above','Sopra']], (P.view.indLabel === 'side' || P.view.indLabel === 'above') ? P.view.indLabel : 'adapt', function(v){ setView('indLabel', v); }), 'Adattiva: se l\'indicazione è abbastanza lunga l\'etichetta si legge al centro, interrompendo la linea; altrimenti la linea scende e l\'etichetta si legge appena sopra. A lato: l\'etichetta segue sempre la fine dell\'indicazione. Sopra: l\'etichetta si legge sempre sopra la linea. Si salva nel file di progetto.'));
  b3.appendChild(swRow('Mostra le dipendenze (frecce)', P.view.showDeps !== false, function(v){ setView('showDeps', v); }));
  b3.appendChild(swRow('Evidenzia oggi', prefs.todayHl !== false, function(v){ prefs.todayHl = v; savePrefs(); renderTimeline(); renderToolbarState(); }, 'Colonna del giorno corrente evidenziata a tutta altezza. È indipendente dal marker «Oggi» e si attiva anche dal pulsante nella barra della timeline. È una preferenza personale.'));
  b3.appendChild(swRow('Evidenzia giorno, settimana o mese sotto il cursore', prefs.hoverCol !== false, function(v){ prefs.hoverCol = v; savePrefs(); if(!v){ var o = document.querySelectorAll('#tlHead .tlc.hv'), z; for(z = 0; z < o.length; z++) o[z].classList.remove('hv'); var c = document.querySelector('#tlCv > .hovcol'); if(c) c.style.display = 'none'; ui.hovKey = null; } }, 'Evidenzia nel calendario la giornata (o la settimana, o il mese, secondo il livello di zoom) sotto il cursore, con una colonna nel corpo della timeline. È una preferenza di questo browser.'));
  b3.appendChild(swRow('Mostra le righe vuote sotto l\'ultimo item', !!prefs.emptyRows, function(v){ prefs.emptyRows = v; savePrefs(); applyGroupStyle(); }, 'Righe a zebra sotto l\'ultimo item. Disattivate di default; il disegno di nuove barre sull\'area vuota funziona comunque. È una preferenza di questo browser.'));
  b3.appendChild(swRow('Attenua il passato', !!P.view.dimPast, function(v){ setView('dimPast', v); }));
  b3.appendChild(swRow('Festivi in colore distinto', P.view.holColor !== false, function(v){ setView('holColor', v); }));
  c.appendChild(vSec('evi', 'Evidenziazioni', b3, true));
  c.appendChild(h('div',{ class:'vfoot' }, h('button',{ class:'btn sm', type:'button', 'data-act':'lookLink', onclick:function(){ closePop(); var lb = document.querySelector('#hbtns [data-act="look"]'); if(lb) openLook(lb); } }, icon('sliders'), h('span',{ class:'lbl', text:'Aspetto dell\'interfaccia…' })), h('span',{ class:'xinfo', text:'Le impostazioni della vista si salvano nel file di progetto.' })));
  openPopover(anchor, c);
}
var DOWN = [[1,'L'],[2,'M'],[3,'M'],[4,'G'],[5,'V'],[6,'S'],[0,'D']];
/* calendario a comparsa per i campi data dei dialoghi: il pulsante sta dentro la casella; il calendario si apre sotto la riga */
function miniCalendar(selISO, onPick){
  var today = toDN(todayISO()), sel = selISO ? toDN(selISO) : null, base = new Date((sel !== null && !isNaN(sel) ? sel : today) * DAYMS), y = base.getUTCFullYear(), m = base.getUTCMonth(), box = h('div',{ class:'calp' });
  if(sel !== null && isNaN(sel)) sel = null;
  function draw(){
    box.textContent = '';
    var prev = h('button',{ class:'tbtn', type:'button', 'aria-label':'Mese precedente' }, icon('left')), next = h('button',{ class:'tbtn', type:'button', 'aria-label':'Mese successivo' }, icon('right'));
    prev.addEventListener('click',function(){ m--; if(m < 0){ m = 11; y--; } draw(); });
    next.addEventListener('click',function(){ m++; if(m > 11){ m = 0; y++; } draw(); });
    box.appendChild(h('div',{ class:'ch' }, prev, h('b',{ text:MESI_FULL[m]+' '+y }), next));
    var g = h('div',{ class:'grid' }), first = Math.round(Date.UTC(y, m, 1) / DAYMS), off = (dnWeekday(first) + 6) % 7, k, dn, dd, cls;
    WD.forEach(function(w){ g.appendChild(h('div',{ class:'wd', text:w })); });
    for(k = 0; k < 42; k++){
      dn = first - off + k; dd = new Date(dn * DAYMS); cls = 'd';
      if(dd.getUTCMonth() !== m) cls += ' o';
      if(!isWork(P.calendar, dn)) cls += ' nw';
      if(dn === today) cls += ' td';
      if(dn === sel) cls += ' sel';
      (function(dn2){ g.appendChild(h('button',{ class:cls, type:'button', 'data-dn':String(dn2), text:String(dd.getUTCDate()), onclick:function(){ onPick(fromDN(dn2)); } })); })(dn);
    }
    box.appendChild(g);
    var td = h('button',{ class:'btn', type:'button', text:'Oggi', onclick:function(){ onPick(fromDN(today)); } });
    box.appendChild(h('div',{ class:'cf' }, h('span',{ text:'Giorni non lavorativi in grigio' }), td));
  }
  draw();
  return box;
}
function dateBox(inp, opts){
  opts = opts || {};
  if(virtOn() && !opts.real) return inp;
  var fmt = opts.fmt || fmtReal, btn = h('button',{ class:'calb', type:'button', tabindex:'-1', 'aria-label':'Scegli la data dal calendario', 'data-tip':'Scegli la data dal calendario', disabled:!!inp.disabled }, icon('calendar'));
  var wrap = h('span',{ class:'dbox' }, inp, btn);
  btn.addEventListener('click',function(ev){
    ev.stopPropagation();
    var row = wrap.parentNode, nx = row.nextSibling, was = nx && nx.classList && nx.classList.contains('cinl') && nx._for === inp, root = row.closest('.pop') || document, old = root.querySelectorAll('.cinl'), i;
    for(i = 0; i < old.length; i++) old[i].remove();
    root.querySelectorAll('.dbox .calb.on').forEach(function(b){ b.classList.remove('on'); });
    if(was) return;
    var iso = inp.value.trim() ? parseDateReal(inp.value, +todayISO().slice(0,4)) : null;
    var blk = h('div',{ class:'cinl' }, miniCalendar(iso || null, function(v){
      inp.value = fmt(v); blk.remove(); btn.classList.remove('on');
      inp.dispatchEvent(new Event('change'));
    }));
    blk._for = inp; btn.classList.add('on'); row.parentNode.insertBefore(blk, row.nextSibling);
  });
  return wrap;
}
/* data di inizio/fine del progetto: automatica (dall'item più precoce / più tardivo sulla linea temporale) oppure manuale, con lucchetto.
   La fonte unica è il Calendario: il marker «Inizio/Fine lavori» ne è solo la rappresentazione e si trascina solo se manuale e sbloccato. */
function calDateBlock(c, anchor, kind){
  var cal = P.calendar, isS = kind === 'start', fld = seField(kind), lkf = fld + 'Lock', val = cal[fld] || null, locked = !!cal[lkf], id = isS ? 'calStart' : 'calEnd';
  var ext = null;
  P.items.forEach(function(x){ var d = isS ? x.start : (x.end || x.start); if(!d) return; if(ext === null || (isS ? d < ext : d > ext)) ext = d; });
  c.appendChild(h('div',{ class:'sub', text:isS ? 'Data di inizio del progetto' : 'Data di fine del progetto' }));
  c.appendChild(h('div',{ class:'vrow' }, h('span',{ text:'Modalità' }), segControl([['auto', isS ? 'Dal più precoce' : 'Dal più tardivo'],['manual','Manuale']], val ? 'manual' : 'auto', function(v){
    if(v === 'auto'){ commit(isS ? 'Inizio progetto automatico' : 'Fine progetto automatica', function(p){ p.calendar[fld] = null; p.calendar[lkf] = false; }); }
    else {
      var iso0 = ext || todayISO();
      if(!isS && cal.projectStart && iso0 < cal.projectStart) iso0 = cal.projectStart;
      if(isS && cal.projectEnd && iso0 > cal.projectEnd) iso0 = cal.projectEnd;
      commit(isS ? 'Inizio progetto manuale' : 'Fine progetto manuale', function(p){ p.calendar[fld] = iso0; });
    }
    openCalendar(anchor);
  })));
  var nOut = 0;
  if(val){
    var inp = h('input',{ type:'text', class:'numin wide', id:id, value:fmtReal(val), 'aria-label':isS ? 'Data di inizio del progetto' : 'Data di fine del progetto', disabled:locked });
    var busy = false;
    function setV(){
      if(busy) return;
      var v = parseDateReal(inp.value, +todayISO().slice(0, 4));
      if(!v){ toast('Data non valida. Esempio: 24/11/26.'); inp.value = fmtReal(val); return; }
      if(v === val) return;
      if(isS && cal.projectEnd && v > cal.projectEnd){ toast('L\'inizio non può seguire la fine del progetto.'); inp.value = fmtReal(val); return; }
      if(!isS && cal.projectStart && v < cal.projectStart){ toast('La fine non può precedere l\'inizio del progetto.'); inp.value = fmtReal(val); return; }
      var out = P.items.filter(function(x){ return isS ? (x.start && x.start < v) : ((x.end || x.start) && (x.end || x.start) > v); }).length;
      busy = true;
      commit(isS ? 'Imposta l\'inizio del progetto' : 'Imposta la fine del progetto', function(p){ p.calendar[fld] = v; });
      if(out) toast(out + (isS ? (out === 1 ? ' item inizia' : ' item iniziano') + ' prima della data di inizio del progetto.' : (out === 1 ? ' item termina' : ' item terminano') + ' dopo la data di fine del progetto.'), 5200);
      openCalendar(anchor);
    }
    inp.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key === 'Enter'){ e.preventDefault(); setV(); } });
    inp.addEventListener('change', setV);
    var lb = h('button',{ class:'lockb big'+(locked ? ' on' : ''), type:'button', id:id + 'Lock', 'aria-pressed':String(locked), 'aria-label':locked ? 'Sblocca la data' : 'Blocca la data', 'data-tip':locked ? 'Data bloccata: clic per sbloccare. Il marker non si può trascinare.' : 'Blocca la data: impedisce di cambiarla e di trascinare il marker.' }, icon('lock'));
    lb.addEventListener('click',function(){ commit(locked ? 'Sblocca la data' : 'Blocca la data', function(p){ p.calendar[lkf] = !locked; }); openCalendar(anchor); });
    c.appendChild(h('div',{ class:'exadd' }, dateBox(inp, { real:true }), lb));
    nOut = P.items.filter(function(x){ return isS ? (x.start && x.start < val) : ((x.end || x.start) && (x.end || x.start) > val); }).length;
    if(nOut) c.appendChild(h('div',{ class:'note warn', text:'Attenzione: ' + nOut + (isS ? (nOut === 1 ? ' item inizia' : ' item iniziano') + ' prima della data di inizio del progetto.' : (nOut === 1 ? ' item termina' : ' item terminano') + ' dopo la data di fine del progetto.') }));
  }
  c.appendChild(h('div',{ class:'note', text: val
    ? 'Manuale: ' + (isS ? 'la timeline parte da questa data, se precede le attività, e il marker «Inizio lavori» la segue.' : 'la timeline arriva almeno a questa data e il marker «Fine lavori» la segue.') + ' Con il lucchetto la data è protetta; altrimenti il marker si trascina sulla timeline.'
    : 'Automatica: coincide con ' + (isS ? 'la data di inizio più precoce' : 'la data di fine più tardiva') + ' tra gli item' + (ext ? ' (' + fmtReal(ext) + ')' : '') + '. Per fissarla in anticipo scegli «Manuale».' }));
}
function openCalendar(anchor){
  var cal = P.calendar, c = h('div',{ class:'calset', 'data-wide':'1' }, h('h3',{ text:'Calendario del progetto' }));
  function apply(label, fn){ commit(label, function(p){ fn(p.calendar); return retimeAll(p) && null; }); openCalendar(anchor); }
  function addMargins(){
    c.appendChild(h('div',{ class:'sub', text:'Margini della timeline (settimane, da 0 a 52)' }));
    c.appendChild(numField('Prima del primo item', P.view.marginBeforeWeeks === undefined ? 1 : P.view.marginBeforeWeeks, 0, 52, function(v){ setView('marginBeforeWeeks', v); }));
    c.appendChild(numField('Dopo l\'ultimo item', P.view.marginAfterWeeks === undefined ? 2 : P.view.marginAfterWeeks, 0, 52, function(v){ setView('marginAfterWeeks', v); }));
  }
  if(cal.type === 'virtual'){
    c.appendChild(h('div',{ class:'note', style:'border-top:0;margin-top:0;padding-top:0', text:'Calendario virtuale: le date sono giorni numerati (G1, G2, …), tutti lavorativi, senza weekend né festività. Le durate sono in giorni.' }));
    c.appendChild(h('div',{ class:'sub', text:'Ancoraggio a una data reale (facoltativo)' }));
    var an = h('input',{ type:'text', class:'numin wide', value:cal.virtualAnchor ? fmtReal(cal.virtualAnchor) : '', placeholder:'data reale di G1, es. 24/11/26', 'aria-label':'Data reale del giorno 1' });
    an.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key === 'Enter'){ e.preventDefault(); setA.click(); } });
    var setA = h('button',{ class:'btn', type:'button', text:'Imposta', onclick:function(){
      var v = an.value.trim() ? parseDateReal(an.value, +todayISO().slice(0,4)) : null;
      if(v === false){ toast('Data non valida. Esempio: 24/11/26.'); return; }
      commit(v ? 'Imposta l\'ancoraggio' : 'Rimuovi l\'ancoraggio', function(p){ p.calendar.virtualAnchor = v || null; }); openCalendar(anchor);
    } });
    c.appendChild(h('div',{ class:'exadd' }, dateBox(an, { real:true }), setA));
    c.appendChild(h('div',{ class:'note', text:'Con l\'ancoraggio sono disponibili il marker Oggi e l\'attenuazione del passato (si contano i giorni feriali trascorsi dalla data indicata). Senza ancoraggio sono nascosti.' }));
    var st = h('input',{ type:'text', class:'numin wide', value:cal.virtualAnchor ? fmtReal(cal.virtualAnchor) : '', placeholder:'data reale di G1', 'aria-label':'Data di partenza' });
    st.addEventListener('keydown',function(e){ e.stopPropagation(); });
    c.appendChild(h('div',{ class:'sub', text:'Converti in calendario reale' }));
    c.appendChild(h('div',{ class:'exadd' }, dateBox(st, { real:true }), h('button',{ class:'btn', type:'button', text:'Converti…', onclick:function(){
      var iso = parseDateReal(st.value, +todayISO().slice(0,4));
      if(!iso){ toast('Indica la data reale del giorno 1. Esempio: 24/11/26.'); return; }
      var lk = P.items.filter(function(x){ return x.lockStart || x.lockEnd; }).length;
      if(!window.confirm('Il giorno G1 diventerà il '+fmtReal(iso)+' (o il primo giorno lavorativo successivo). Weekend e festività del calendario reale saranno applicati e le durate in giorni lavorativi restano invariate.'+(lk ? '\nI lucchetti delle date ('+lk+' item) saranno sbloccati.' : '')+'\nL\'operazione si può annullare. Continuare?')) return;
      ui.tlInit = false; commit('Converti in calendario reale', function(p){ opToReal(p, iso); }); closePop(); setTimeout(function(){ renderTimeline(); }, 0);
    } })));
    addMargins();
    openPopover(anchor, c);
    return;
  }
  c.appendChild(h('div',{ class:'exadd', style:'margin-bottom:6px' }, h('button',{ class:'btn', type:'button', text:'Passa al calendario virtuale…', 'data-tip':'Date come giorni numerati G1, G2, … senza date reali', onclick:function(){
    if(!window.confirm('Il progetto passa al calendario virtuale: le date diventano giorni numerati (G1 = primo giorno lavorativo), senza weekend né festività. Le durate restano invariate e G1 resta ancorato alla data reale attuale.\nL\'operazione si può annullare. Continuare?')) return;
    ui.tlInit = false; commit('Passa al calendario virtuale', function(p){ opToVirtual(p); }); openCalendar(anchor);
  } })));
  c.appendChild(h('div',{ class:'sub', text:'Giorni lavorativi' }));
  var wd = h('div',{ class:'wdays' });
  DOWN.forEach(function(d){
    var on = (cal.workingDays || []).indexOf(d[0]) >= 0;
    wd.appendChild(h('button',{ type:'button', class:'wd'+(on ? ' on' : ''), 'aria-pressed':String(on), text:d[1], onclick:function(){
      var cur = (cal.workingDays || []).slice(), at = cur.indexOf(d[0]);
      if(at >= 0){ if(cur.length === 1){ toast('Serve almeno un giorno lavorativo.'); return; } cur.splice(at, 1); } else cur.push(d[0]);
      apply('Modifica giorni lavorativi', function(cl){ cl.workingDays = cur; });
    } }));
  });
  c.appendChild(wd);
  c.appendChild(swRow('Festività italiane (non lavorative)', cal.country === 'IT', function(v){ apply('Modifica festività', function(cl){ cl.country = v ? 'IT' : ''; }); }));
  c.appendChild(numField('Ore lavorative per giorno', cal.hoursPerDay || 8, 1, 24, function(v){ commit('Modifica ore per giorno', function(p){ p.calendar.hoursPerDay = v; }); }));
  calDateBlock(c, anchor, 'start');
  calDateBlock(c, anchor, 'end');
  c.appendChild(h('div',{ class:'sub', text:'Eccezioni' }));
  var list = h('div',{ class:'exl' }), ex = (cal.exceptions || []).slice().sort(function(a,b){ return a.date < b.date ? -1 : 1; });
  if(!ex.length) list.appendChild(h('div',{ class:'empty', text:'Nessuna eccezione.' }));
  ex.forEach(function(x){
    list.appendChild(h('div',{ class:'exr' }, h('span',{ text:fmtISO(x.date) }), h('em',{ text:x.working ? 'lavorativo' : 'non lavorativo' }),
      h('button',{ class:'tbtn', type:'button', 'aria-label':'Elimina l\'eccezione', onclick:function(){ apply('Elimina eccezione', function(cl){ cl.exceptions = cl.exceptions.filter(function(y){ return y.date !== x.date; }); }); } }, icon('trash'))));
  });
  c.appendChild(list);
  var di = h('input',{ type:'text', placeholder:'es. 24/12/26', class:'numin wide', 'aria-label':'Data dell\'eccezione' });
  var ty = h('select',{ class:'selbox', 'aria-label':'Tipo' }, h('option',{ value:'0', text:'Non lavorativo' }), h('option',{ value:'1', text:'Lavorativo' }));
  di.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key === 'Enter'){ e.preventDefault(); add.click(); } });
  var add = h('button',{ class:'btn', type:'button', text:'Aggiungi', onclick:function(){
    var iso = parseDateText(di.value, +todayISO().slice(0,4));
    if(iso === false || !di.value.trim()){ toast('Data non valida. Esempio: 24/12/26.'); return; }
    apply('Aggiungi eccezione', function(cl){ cl.exceptions = cl.exceptions.filter(function(y){ return y.date !== iso; }); cl.exceptions.push({ date:iso, working:ty.value === '1' }); });
  } });
  c.appendChild(h('div',{ class:'exadd' }, dateBox(di), ty, add));
  addMargins();
  c.appendChild(h('div',{ class:'note', text:'Cambiando il calendario la durata prevale: le date di fine si ricalcolano. Le date bloccate non si spostano. Per lavorare con giorni numerati senza date reali usa il calendario virtuale.' }));
  openPopover(anchor, c);
}
function openMarkers(anchor, focusUid){
  if(!anchor || !anchor.isConnected) anchor = $('#tlCmds [data-act="mkList"]') || $('#tlCmds') || document.body;
  var c = h('div',{ class:'mkset', 'data-wide':'1' }, h('h3',{ text:'Marker' }));
  c.appendChild(swRow('Mostra tutti i marker nella timeline', !P.view.markersOff, function(v){ setView('markersOff', !v); again(); }, 'Interruttore generale: nasconde o mostra tutti i marker insieme, senza cambiare la visibilità di ciascuno. Si trova anche nella barra della timeline.'));
  var ex = { mn:ui.geo ? ui.geo.mn : null, mx:ui.geo ? ui.geo.mx : null };
  function again(){ if(ui.popClosing) return; openMarkers(anchor, null); }
  var rows = [];
  P.markers.forEach(function(m, mi){
    var fixed = m.kind !== 'custom', c0 = colorOf(m.color) || PALETTE.blu[1], isSE = m.kind === 'start' || m.kind === 'end', auto = isSE && !seManual(P, m.kind), seLk = isSE && !virtOn() && seLocked(P, m.kind);
    var nm = h('input',{ type:'text', class:'numin wide', value:m.name, maxlength:'60', 'aria-label':'Nome del marker' });
    var d1 = h('input',{ type:'text', class:'numin', value:m.kind === 'today' ? 'oggi' : (mkDate(m, P, ex) ? fmtISO(mkDate(m, P, ex)) : ''), placeholder:'data', 'aria-label':'Data', disabled:m.kind === 'today' || auto || seLk });
    var d2 = h('input',{ type:'text', class:'numin', value:m.dateEnd ? fmtISO(m.dateEnd) : '', placeholder:'fine (facolt.)', 'aria-label':'Data di fine', disabled:m.kind !== 'custom' });
    function save(){
      var y = +todayISO().slice(0,4), a = d1.value.trim() ? parseDateText(d1.value, y) : null, b = d2.value.trim() ? parseDateText(d2.value, y) : null;
      if(a === false || b === false){ toast('Data non valida. Esempio: 24/12/26.'); again(); return; }
      if(a && b && b < a){ toast('La fine non può precedere l\'inizio.'); again(); return; }
      commit('Modifica marker', function(p){
        var q = p.markers.filter(function(z){ return z.uid === m.uid; })[0]; if(!q) return;
        q.name = nm.value.trim() || q.name;
        if(q.kind === 'custom'){ q.date = a || q.date || null; q.dateEnd = b || null; }
        else if(isSE && !auto){
          var fl = seField(q.kind), cl = p.calendar;
          if(a && q.kind === 'start' && cl.projectEnd && a > cl.projectEnd) throw new Error('L\'inizio dei lavori non può seguire la fine dei lavori.');
          if(a && q.kind === 'end' && cl.projectStart && a < cl.projectStart) throw new Error('La fine dei lavori non può precedere l\'inizio dei lavori.');
          cl[fl] = a || null;
        }
      });
      again();
    }
    [nm, d1, d2].forEach(function(el){ el.addEventListener('keydown',function(e){ e.stopPropagation(); if(e.key === 'Enter'){ e.preventDefault(); save(); } }); el.addEventListener('change', save); });
    var grip = h('span',{ class:'grip', 'data-tip':'Trascina per cambiare la priorità', 'aria-label':'Trascina per riordinare' }, icon('grip'));
    var eye = h('button',{ class:'tbtn eye'+(m.hidden ? ' off' : ''), type:'button', 'aria-pressed':String(!m.hidden), 'aria-label':m.hidden ? 'Mostra il marker' : 'Nascondi il marker', 'data-tip':m.hidden ? 'Mostra nella timeline' : 'Nascondi dalla timeline', onclick:function(){ commit(m.hidden ? 'Mostra marker' : 'Nascondi marker', function(p){ var q = p.markers.filter(function(z){ return z.uid === m.uid; })[0]; if(q) q.hidden = !q.hidden; }); again(); } }, icon(m.hidden ? 'eyeoff' : 'eye'));
    var mkc = h('button',{ class:'mkc', type:'button', style:'background:'+c0, 'aria-label':'Colore del marker', 'data-tip':'Cambia colore' });
    var mrow = null;
    mkc.addEventListener('click',function(){ toggleInlineMask(mrow, { cur:m.color, onPick:function(cv){ commit('Cambia colore del marker', function(p){ var q = p.markers.filter(function(z){ return z.uid === m.uid; })[0]; if(q && cv) q.color = cv; }); setTimeout(again, 0); } }); });
    var autoEl = null;
    if(isSE){
      var asw = h('button',{ class:'switch', role:'switch', type:'button', 'aria-checked':String(auto), 'aria-label':'Data automatica dalle attività', disabled:virtOn(), 'data-tip':virtOn() ? 'Non disponibile con il calendario virtuale' : 'Automatico: la data segue le attività. Disattivato: data manuale (come nel Calendario), spostabile se non bloccata' });
      asw.addEventListener('click',function(){
        commit(auto ? 'Data manuale' : 'Data automatica', function(p){ var fl = seField(m.kind); if(auto){ p.calendar[fl] = mkDate(m, P, ex) || todayISO(); } else { p.calendar[fl] = null; p.calendar[fl + 'Lock'] = false; } });
        again();
      });
      autoEl = h('span',{ class:'auto' }, h('span',{ text:'Auto' }), asw);
    } else autoEl = h('span',{ class:'auto', 'data-tip':'Solo Inizio e Fine lavori possono seguire le attività' }, h('span',{ text:'Auto' }), h('button',{ class:'switch', role:'switch', type:'button', disabled:true, 'aria-checked':'false', 'aria-label':'Data automatica non disponibile' }));
    var dupm = h('button',{ class:'tbtn', type:'button', disabled:fixed, 'aria-label':'Duplica il marker', 'data-tip':fixed ? 'Si duplicano solo i marker personali' : 'Duplica il marker (stessa data). Nella timeline: Ctrl+Alt+trascina', onclick:function(){ markerDuplicate(m.uid); again(); } }, icon('copy'));
    var row = h('div',{ class:'mkr'+(focusUid === m.uid ? ' foc' : '')+(m.hidden ? ' hid' : '') }, grip, mkc, nm, dateBox(d1), dateBox(d2), eye, dupm,
      fixed ? h('button',{ class:'tbtn', type:'button', disabled:true, 'aria-label':'Elimina il marker (non disponibile)', 'data-tip':'I marker predefiniti non si eliminano' }, icon('trash')) : h('button',{ class:'tbtn', type:'button', 'aria-label':'Elimina il marker', onclick:function(){ commit('Elimina marker', function(p){ p.markers = p.markers.filter(function(z){ return z.uid !== m.uid; }); }); again(); } }, icon('trash')), autoEl);
    mrow = row; rows.push(row);
    grip.addEventListener('mousedown',function(ev){
      ev.preventDefault();
      var to = mi;
      function mv(e){
        rows.forEach(function(r){ r.classList.remove('dropb','dropa'); });
        to = rows.length;
        for(var q = 0; q < rows.length; q++){ var rc = rows[q].getBoundingClientRect(); if(e.clientY < rc.top + rc.height / 2){ to = q; break; } }
        if(to < rows.length) rows[to].classList.add('dropb'); else rows[rows.length - 1].classList.add('dropa');
      }
      function up(){
        document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up);
        if(to !== mi && to !== mi + 1){
          commit('Riordina marker', function(p){ var it = p.markers.splice(mi, 1)[0]; p.markers.splice(to > mi ? to - 1 : to, 0, it); });
        }
        again();
      }
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
    });
    c.appendChild(row);
  });
  c.appendChild(h('div',{ class:'mkb' },
    h('button',{ class:'btn', type:'button', text:'Nuovo marker', onclick:function(){ newMarker(anchor); again(); } }),
    h('button',{ class:'btn', type:'button', text:'Allinea Inizio e Fine alle attività', 'data-tip':'Inizio e Fine lavori tornano a seguire automaticamente le date delle attività', onclick:function(){ realignMarkers(); toast('Inizio e Fine lavori seguono di nuovo le attività.'); again(); } })));
  c.appendChild(h('div',{ class:'note', text:'L\'ordine dell\'elenco è la priorità: se le etichette si sovrappongono, quelle più in alto restano nella corsia più bassa. Inizio e Fine lavori, in modo automatico, seguono le attività; disattivando «Auto» la data diventa libera e l\'etichetta si può trascinare. Nella timeline il doppio clic sull\'etichetta di un marker personale lo rinomina.' }));
  openPopover(anchor, c);
}
