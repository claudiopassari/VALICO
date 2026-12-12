/* ===================== Copia, taglia e incolla di righe (0.17.0) =====================
   Ctrl+C, Ctrl+X e Ctrl+V con una o più righe selezionate dal numero di riga (o dalla barra), gruppi compresi con tutti i loro elementi.
   Copia: nuove righe con nuovi identificativi; i collegamenti tra le righe copiate sono mantenuti, quelli verso righe non copiate no.
   Taglia: le righe si spostano alla posizione di incolla, con identificativi e collegamenti invariati. Le righe sono incollate dopo la riga
   selezionata (dopo il suo gruppo, se è un gruppo) allo stesso livello, oppure in fondo. Negli appunti di sistema restano le righe come testo tabulato (apribile in Excel). */
function rowClipMode(){ return !!(ui.sel.length && (ui.rowSel || !ui.cell)); }
function rowClipBlocked(){
  if(ui.edit) return true;
  try{ if(String(window.getSelection()).length) return true; }catch(x){}
  var ae = document.activeElement, tg = ae && ae.tagName;
  if(tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (ae && ae.isContentEditable)) return true;
  return !!document.querySelector('dialog[open]');
}
function rowClipSnapshot(uids){
  var tops = topsOf(P, uids), rows = [];
  tops.forEach(function(i){ var e = blockEnd(P, i), j; for(j = i; j < e; j++) rows.push(JSON.parse(JSON.stringify(P.items[j]))); });
  return rows;
}
function rowClipText(rows){
  var tp = { milestone:'Milestone', indication:'Indicazione', wait:'Attesa', group:'Gruppo' };
  return rows.map(function(it, i){
    var grp = i + 1 < rows.length && rows[i + 1].level > it.level;
    return [i + 1, it.level, grp ? 'Gruppo' : (tp[it.type] || 'Attività'), it.name || '', it.start ? fmtISO(it.start) : '', it.duration || '', it.end ? fmtISO(it.end) : '', it.deadline ? fmtISO(it.deadline) : '', '', it.assignee || '', it.crew != null ? it.crew : '', it.hoursPerDay != null ? it.hoursPerDay : '', it.progress ? Math.round(it.progress) : '', it.barLabel || '', (it.notes || '').replace(/[\t\r\n]+/g, ' ')].join('\t');
  }).join('\n');
}
function rowClipDo(cut, e){
  var rows = rowClipSnapshot(ui.sel);
  if(!rows.length) return false;
  if(cut && ui.consult){ toast(CONSULT_MSG, 3600); if(e) e.preventDefault(); return true; }
  var txt = rowClipText(rows);
  ui.clip = { rows:rows, cut:!!cut, uids:rows.map(function(r){ return r.uid; }), text:txt };
  try{ if(e && e.clipboardData){ e.clipboardData.setData('text/plain', txt); e.preventDefault(); } }catch(x){}
  toast(rows.length + (rows.length === 1 ? ' riga ' : ' righe ') + (cut ? 'tagliata: scegli dove incollarla (Ctrl+V) per spostarla.' : 'copiata.'), 2600);
  return true;
}
function opPasteRows(p, clip, targetUid){
  var rows = clip.rows, here = clip.cut && clip.uids.every(function(u){ return findIdx(p, u) >= 0; }), cutSet = {}, minL = 99, moved = [], made = [], dropped = 0, k;
  rows.forEach(function(r){ if(r.level < minL) minL = r.level; });
  if(here){
    clip.uids.forEach(function(u){ cutSet[u] = 1; });
    if(targetUid && cutSet[targetUid]) throw new Error('Scegli come destinazione una riga che non faccia parte di quelle tagliate.');
    moved = p.items.filter(function(x){ return cutSet[x.uid]; });
    var rest = p.items.filter(function(x){ return !cutSet[x.uid]; }); p.items.length = 0; Array.prototype.push.apply(p.items, rest);
  } else {
    var map = {};
    moved = rows.map(function(r){ var c = JSON.parse(JSON.stringify(r)); map[r.uid] = uid(); c.uid = map[r.uid]; c.baseline = {}; return c; });
    moved.forEach(function(c){
      var keep = [], n0 = (c.predecessors || []).length;
      (c.predecessors || []).forEach(function(pr){ if(pr && map[pr.uid]){ pr.uid = map[pr.uid]; keep.push(pr); } });
      dropped += n0 - keep.length; c.predecessors = keep;
    });
  }
  var ins, base, ti = targetUid ? findIdx(p, targetUid) : -1;
  if(ti >= 0){ ins = blockEnd(p, ti); base = p.items[ti].level; } else { ins = p.items.length; base = ins ? p.items[ins - 1].level : 1; }
  var delta = base - minL;
  moved.forEach(function(c){ var l = c.level + delta; if(l > 5) throw new Error('Massimo cinque livelli di annidamento: incolla a un livello più alto.'); c.level = Math.max(1, l); });
  p.items.splice.apply(p.items, [ins, 0].concat(moved));
  made = moved.map(function(c){ return c.uid; });
  return { uids:made, dropped:dropped, moved:here };
}
function rowPaste(e){
  var clip = ui.clip; if(!clip) return false;
  if(ui.consult){ toast(CONSULT_MSG, 3600); return true; }
  var target = null, mx = -1;
  ui.sel.forEach(function(u){ var i = findIdx(P, u); if(i > mx){ mx = i; target = u; } });
  var res = null;
  commit(clip.cut ? 'Sposta righe (taglia e incolla)' : 'Incolla righe', function(p){
    res = opPasteRows(p, clip, target);
    return res.uids.length + (res.uids.length === 1 ? ' riga ' : ' righe ') + (res.moved ? 'spostata' : 'incollata') + (res.dropped ? '; ' + res.dropped + (res.dropped === 1 ? ' collegamento verso righe non copiate non è stato mantenuto.' : ' collegamenti verso righe non copiate non sono stati mantenuti.') : '.');
  });
  if(res){
    if(res.moved) ui.clip = null;
    ui.sel = res.uids.slice(); ui.anchor = res.uids[0]; ui.rowSel = true; ui.cell = null; render(); scrollToRow(res.uids[0]);
  }
  return true;
}
document.addEventListener('copy', function(e){ if(!rowClipMode() || rowClipBlocked()) return; rowClipDo(false, e); });
document.addEventListener('cut', function(e){ if(!rowClipMode() || rowClipBlocked()) return; rowClipDo(true, e); });
document.addEventListener('paste', function(e){
  if(rowClipBlocked() || (ui.cell && !ui.rowSel && ui.sel.length)) return;
  var txt = ''; try{ txt = e.clipboardData.getData('text/plain'); }catch(x){ return; }
  if(!ui.clip){ if(ui.sel.length && txt){ e.preventDefault(); toast('Negli appunti non ci sono righe copiate da Valico.', 3200); } return; }
  if(txt && txt !== ui.clip.text){ e.preventDefault(); toast('Negli appunti non ci sono righe copiate da Valico (l\'ultima copia è stata sostituita da altro contenuto).', 4200); return; }
  e.preventDefault(); rowPaste(e);
});
function actCopyRows(){ if(ui.sel.length) rowClipDo(false); }
function actCutRows(){ if(ui.sel.length) rowClipDo(true); }
function actPasteRows(){ if(!ui.clip){ toast('Nessuna riga copiata o tagliata.', 2600); return; } rowPaste(); }
function actLock(){
  if(!ui.sel.length) return;
  var any = false;
  ui.sel.forEach(function(u){ var it = itemByUid(u), i = findIdx(P, u); if(it && !isGroupAt(P, i) && ((it.start && !it.lockStart) || (it.end && !it.lockEnd))) any = true; });
  var n = 0;
  commit(any ? 'Blocca le date' : 'Sblocca le date', function(p){ n = opLock(p, ui.sel.slice(), any); });
  if(!n) toast('Nessuna data da '+(any ? 'bloccare' : 'sbloccare')+' negli elementi selezionati.', 3200);
}
function toggleLockOne(u, which){
  var it = itemByUid(u); if(!it) return;
  if(!it[which === 'lockStart' ? 'start' : 'end']){ toast('Imposta prima la data: il lucchetto agisce su una data esistente.', 3500); return; }
  commit(it[which] ? 'Sblocca la data' : 'Blocca la data', function(p){ var x = p.items[findIdx(p, u)]; x[which] = !x[which]; if(x.type === 'milestone'){ x.lockStart = x[which]; x.lockEnd = x[which]; } });
}
function toggleCollapse(u){
  var it = itemByUid(u); if(!it || it.type !== 'group') return;
  it.collapsed = !it.collapsed; ui.dirty = true;
  selectedHiddenFix();
  if(it.collapsed && ui.sel.length === 0){ ui.sel = [u]; ui.anchor = u; ui.cell = { uid:u, col:'name' }; }
  render();
}

