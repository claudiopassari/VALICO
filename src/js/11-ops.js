/* ===================== Operazioni sulla struttura (funzioni pure su un progetto) ===================== */
function mkItem(name, level){ var it = newItem(name || ''); it.level = level || 1; return it; }
function opInsert(p, refUid, where){   /* where: 'below' | 'above' | 'child' | 'end' */
  var it, i;
  if(where === 'end' || !refUid || findIdx(p, refUid) < 0){ it = mkItem('', 1); p.items.push(it); return it; }
  i = findIdx(p, refUid);
  var ref = p.items[i];
  if(where === 'above'){ it = mkItem('', ref.level); p.items.splice(i, 0, it); }
  else if(where === 'child'){
    if(ref.level >= 5) throw new Error('Massimo cinque livelli di annidamento.');
    if(ref.type === 'milestone' || ref.type === 'indication') throw new Error('Una milestone o un\'indicazione non può contenere altri elementi.');
    it = mkItem('', ref.level+1); p.items.splice(blockEnd(p, i), 0, it); ref.collapsed = false;
  } else { it = mkItem('', ref.level); p.items.splice(blockEnd(p, i), 0, it); }
  return it;
}
function opDelete(p, uids){
  var set = {};
  topsOf(p, uids).forEach(function(i){ var e = blockEnd(p, i), j; for(j = i; j < e; j++) set[p.items[j].uid] = true; });
  p.items = p.items.filter(function(it){ return !set[it.uid]; });
  return Object.keys(set).length;
}
function opUnlink(p, uids){   /* rimuove tutti i collegamenti (in ingresso e in uscita) degli item indicati; restituisce il numero di collegamenti tolti */
  var set = {}, n = 0; uids.forEach(function(u){ set[u] = true; });
  p.items.forEach(function(x){
    if(!x.predecessors || !x.predecessors.length) return;
    var keep = x.predecessors.filter(function(pr){ return !(set[x.uid] || set[pr.uid]); });
    n += x.predecessors.length - keep.length; x.predecessors = keep;
  });
  return n;
}
function opSplit(p, u, cutISO){   /* taglia un task in due: la seconda parte inizia nel giorno lavorativo di taglio */
  var i = findIdx(p, u); if(i < 0) throw new Error('Item non trovato.');
  var it = p.items[i], cal = p.calendar;
  if(it.type !== 'task' || isGroupAt(p, i)) throw new Error('Si può tagliare solo un\'attività.');
  if(!it.start || !it.end) throw new Error('L\'attività non ha ancora le date.');
  var s = toDN(it.start), e = toDN(it.end), c = nextWork(cal, toDN(cutISO));
  if(isNaN(c) || c <= s || c > e) throw new Error('Il taglio deve cadere dopo l\'inizio e non oltre la fine della barra.');
  var e1 = prevWork(cal, c - 1); if(e1 < s) throw new Error('La prima parte sarebbe vuota: scegli un giorno più avanti.');
  var d1 = workBetween(cal, s, e1), d2 = workBetween(cal, c, e), tot = d1 + d2, done = Math.round((it.progress || 0) / 100 * tot);
  var b = JSON.parse(JSON.stringify(it)); b.uid = uid(); b.predecessors = [{ uid:it.uid, type:'FS', lag:0 }]; b.baseline = {}; b.parts = [];
  var base = String(it.name || '').replace(/\s*\(\d+\/\d+\)$/, '');
  if(base){ it.name = base+' (1/2)'; b.name = base+' (2/2)'; }
  it.end = fromDN(e1); it.duration = d1; it.progress = Math.round(100 * Math.min(d1, done) / d1);
  b.start = fromDN(c); b.end = fromDN(e); b.duration = d2; b.progress = Math.round(100 * Math.max(0, done - d1) / d2);
  b.lockStart = false; b.lockEnd = !!it.lockEnd; it.lockEnd = false;
  p.items.splice(i + 1, 0, b);
  p.items.forEach(function(x){
    if(x === b) return;
    (x.predecessors || []).forEach(function(pr){ if(pr.uid === u && (pr.type === 'FS' || pr.type === 'FF' || !pr.type)) pr.uid = b.uid; });
    if(x.type === 'indication' && x.covers && x.covers.indexOf(u) >= 0) x.covers.push(b.uid);
  });
  return b;
}
function opDuplicate(p, uids){
  var tops = topsOf(p, uids), added = [], k;
  for(k = tops.length-1; k >= 0; k--){
    var i = tops[k], e = blockEnd(p, i), map = {}, copies = [];
    for(var j = i; j < e; j++){ var c = JSON.parse(JSON.stringify(p.items[j])); map[p.items[j].uid] = c; c.uid = uid(); c.predecessors = []; c.baseline = {}; copies.push(c); }
    copies[0].name = (copies[0].name ? copies[0].name+' ' : '')+'(copia)';
    p.items.splice.apply(p.items, [e, 0].concat(copies));
    added = copies.map(function(c){ return c.uid; }).concat(added);
  }
  return added;
}
function opLevel(p, uids, dir){   /* dir: +1 aumenta, -1 riduce */
  var tops = topsOf(p, uids), moved = false;
  if(!tops.length) throw new Error('Nessun elemento selezionato.');
  var idxs = [];
  tops.forEach(function(i){ var e = blockEnd(p, i); for(var j = i; j < e; j++) idxs.push(j); });
  var set = {}; idxs.forEach(function(j){ set[j] = true; });
  if(dir > 0){
    idxs.forEach(function(j){ if(p.items[j].level >= 5) throw new Error('Massimo cinque livelli di annidamento.'); });
    /* controllo: dopo l'incremento nessun elemento deve superare il precedente + 1, e il precedente non può essere una milestone */
    var tmp = p.items.map(function(x){ return x.level; });
    idxs.forEach(function(j){ tmp[j]++; });
    for(var q = 0; q < tmp.length; q++){
      if(!set[q]) continue;
      if(q === 0) throw new Error('Il primo elemento non può essere annidato: manca un elemento precedente.');
      if(tmp[q] > tmp[q-1] + 1) throw new Error('Non è possibile annidare ulteriormente: manca un elemento di livello superiore a cui agganciarsi.');
      if(q-1 >= 0 && !set[q-1] && (p.items[q-1].type === 'milestone' || p.items[q-1].type === 'indication') && tmp[q] > tmp[q-1]) throw new Error('Una milestone o un\'indicazione non può contenere altri elementi.');
    }
    idxs.forEach(function(j){ p.items[j].level++; }); moved = true;
  } else {
    idxs.forEach(function(j){ if(p.items[j].level <= 1) throw new Error('Gli elementi sono già al livello principale.'); });
    idxs.forEach(function(j){ p.items[j].level--; }); moved = true;
  }
  return moved;
}
function siblingBlock(p, i, dir){   /* restituisce [inizio, fine) del blocco fratello adiacente, o null */
  var L = p.items[i].level, j;
  if(dir < 0){
    j = i-1;
    while(j >= 0 && p.items[j].level > L) j--;
    if(j < 0 || p.items[j].level < L) return null;
    return [j, i];
  }
  j = blockEnd(p, i);
  if(j >= p.items.length || p.items[j].level < L) return null;
  return [j, blockEnd(p, j)];
}
function opMove(p, uids, dir){   /* dir: -1 su, +1 giù (tra fratelli) */
  var selSet = {}; uids.forEach(function(u){ selSet[u] = true; });
  var tops = topsOf(p, uids).map(function(i){ return p.items[i].uid; });
  if(!tops.length) throw new Error('Nessun elemento selezionato.');
  var order = dir < 0 ? tops : tops.slice().reverse(), moved = 0, stuck = {};
  order.forEach(function(u){
    var i = findIdx(p, u), sb = siblingBlock(p, i, dir);
    if(!sb){ stuck[u] = true; return; }
    var nb = p.items[sb[0]].uid;
    if(stuck[nb] && selSet[nb]){ stuck[u] = true; return; }
    var e = blockEnd(p, i), blk = p.items.slice(i, e), other = p.items.slice(sb[0], sb[1]);
    if(dir < 0){ p.items.splice.apply(p.items, [sb[0], e - sb[0]].concat(blk, other)); }
    else { p.items.splice.apply(p.items, [i, sb[1] - i].concat(other, blk)); }
    moved++;
  });
  if(!moved) throw new Error(dir < 0 ? 'Gli elementi sono già in prima posizione tra quelli dello stesso livello.' : 'Gli elementi sono già in ultima posizione tra quelli dello stesso livello.');
  return moved;
}
/* Intervallo dei livelli ammessi per un rilascio: restituisce {min,max} come variazione di livello (delta), oppure null se la posizione non è valida. */
function dropRange(p, tops, insertAt){
  var set = {}, idxs = [];
  tops.forEach(function(i){ var e = blockEnd(p, i); for(var j = i; j < e; j++){ set[j] = true; idxs.push(j); } });
  if(!idxs.length) return null;
  /* posizione non valida solo se cade dentro un blocco spostato (stessa posizione = cambio di livello) */
  for(var k = 0; k < tops.length; k++){ if(insertAt > tops[k] && insertAt < blockEnd(p, tops[k])) return null; }
  var rest = p.items.filter(function(x, j){ return !set[j]; });
  var pos = 0; for(var q = 0; q < insertAt; q++) if(!set[q]) pos++;
  var prev = pos > 0 ? rest[pos-1] : null, next = pos < rest.length ? rest[pos] : null;
  var seq = idxs.map(function(j){ return p.items[j]; });
  var first = seq[0], last = seq[seq.length-1];
  var maxD = 5 - Math.max.apply(null, seq.map(function(x){ return x.level; }));
  var minD = 1 - Math.min.apply(null, seq.map(function(x){ return x.level; }));
  /* il primo elemento non può superare prev+1 (prev milestone: prev) */
  var maxFirst = prev ? prev.level + (prev.type === 'milestone' || prev.type === 'indication' ? 0 : 1) : 1;
  maxD = Math.min(maxD, maxFirst - first.level);
  /* gli elementi interni non devono saltare livelli: si garantisce perché il delta è uniforme */
  if(next) minD = Math.max(minD, next.level - 1 - last.level);
  if(minD > maxD) return null;
  return { min:minD, max:maxD, firstLevel:first.level };
}
function opDrop(p, uids, insertAt, delta){
  var tops = topsOf(p, uids), range = dropRange(p, tops, insertAt);
  if(!range) throw new Error('Posizione di rilascio non valida.');
  delta = Math.max(range.min, Math.min(range.max, delta | 0));
  var set = {}, seq = [];
  tops.forEach(function(i){ var e = blockEnd(p, i); for(var j = i; j < e; j++){ set[j] = true; seq.push(p.items[j]); } });
  var before = [], after = [];
  p.items.forEach(function(x, j){ if(set[j]) return; (j < insertAt ? before : after).push(x); });
  seq.forEach(function(x){ x.level += delta; });
  p.items = before.concat(seq, after);
  return delta;
}
function opLock(p, uids, lock){
  var n = 0;
  p.items.forEach(function(it, i){
    if(uids.indexOf(it.uid) < 0 || isGroupAt(p, i)) return;
    if(lock){ if(it.start && !it.lockStart){ it.lockStart = true; n++; } if(it.end && !it.lockEnd){ it.lockEnd = true; n++; } }
    else { if(it.lockStart){ it.lockStart = false; n++; } if(it.lockEnd){ it.lockEnd = false; n++; } }
  });
  return n;
}
function opMergeAssignees(p, from, to){
  var n = 0; to = canonAssignee(p, to);
  p.items.forEach(function(it){ if(it.assignee === from){ it.assignee = to; n++; } });
  return n;
}

