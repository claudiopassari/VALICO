/* Barre: disegno, ridimensionamento e spostamento (modulo 3) */
function opBarRange(p, uid_, sISO, eISO){
  var i = findIdx(p, uid_); if(i < 0) throw new Error('Item non trovato.');
  var it = p.items[i], cal = p.calendar;
  if(isGroupAt(p, i)) throw new Error('I gruppi non si ridimensionano: le loro date derivano dai figli.');
  if(it.type === 'milestone') throw new Error('Le milestone si spostano ma non si ridimensionano.');
  if(it.type === 'indication' && it.covers && it.covers.length) throw new Error('Le date dell\'indicazione derivano dalle attività che copre.');
  var s0 = it.start ? toDN(it.start) : null, e0 = it.end ? toDN(it.end) : null;
  var S = toDN(sISO), E = toDN(eISO), t;
  if(isNaN(S) || isNaN(E)) throw new Error('Data non valida.');
  if(E < S){ t = S; S = E; E = t; }
  var ns = nextWork(cal, S), ne = prevWork(cal, E);
  if(ne < ns) ne = ns;
  if(it.lockStart && s0 !== null && ns !== s0) throw new Error('L\'inizio è bloccato: sblocca il lucchetto per modificarlo.');
  if(it.lockEnd && e0 !== null && ne !== e0) throw new Error('La fine è bloccata: sblocca il lucchetto per modificarla.');
  it.start = fromDN(ns); it.end = fromDN(ne); it.duration = workBetween(cal, ns, ne);
  return (ns !== S || ne !== E) ? 'Estremi agganciati ai giorni lavorativi.' : null;
}
function opBarMove(p, uid_, delta){
  var i = findIdx(p, uid_); if(i < 0) throw new Error('Item non trovato.');
  var cal = p.calendar, grp = isGroupAt(p, i), idx = [], j, snapped = false;
  if(!delta) return null;
  if(p.items[i].type === 'indication' && p.items[i].covers && p.items[i].covers.length) throw new Error('Le date dell\'indicazione derivano dalle attività che copre.');
  if(grp){ for(j = i+1; j < blockEnd(p, i); j++) if(!isGroupAt(p, j)) idx.push(j); } else idx.push(i);
  idx.forEach(function(q){ var c = p.items[q]; if(c.start && (c.lockStart || c.lockEnd)) throw new Error('Una data è bloccata: '+(grp ? 'il gruppo' : 'la barra')+' non si sposta.'); });
  idx.forEach(function(q){
    var c = p.items[q]; if(!c.start) return;
    var s = toDN(c.start) + delta, S = nextWork(cal, s);
    if(S !== s) snapped = true;
    if(c.type === 'milestone'){ c.start = fromDN(S); c.end = c.start; c.duration = 1; return; }
    c.start = fromDN(S);
    if(c.end){ var d = c.duration || workBetween(cal, toDN(c.start), toDN(c.end)); c.end = fromDN(addWork(cal, S, d)); c.duration = d; }
  });
  return snapped ? 'Inizio agganciato al primo giorno lavorativo.' : null;
}

/* Sposta più barre (e il contenuto dei gruppi selezionati) dello stesso scarto: in giorni di calendario (trascinamento) o in giorni lavorativi (tastiera) */
function opBarMoveMany(p, uids, delta, work){
  var cal = p.calendar, idx = {}, keys, j, snapped = false;
  if(!delta) return null;
  uids.forEach(function(u){
    var i = findIdx(p, u); if(i < 0) return;
    if(isGroupAt(p, i)){ for(j = i + 1; j < blockEnd(p, i); j++) if(!isGroupAt(p, j)) idx[j] = 1; } else idx[i] = 1;
  });
  keys = Object.keys(idx).map(Number).filter(function(q){ var c = p.items[q]; return c.start && !(c.type === 'indication' && c.covers && c.covers.length); });
  if(!keys.length) return 'Nessun item spostabile nella selezione.';
  keys.forEach(function(q){ var c = p.items[q]; if(c.lockStart || c.lockEnd) throw new Error('Una data è bloccata: «' + (c.name || 'senza nome') + '» non si sposta, quindi non si sposta la selezione.'); });
  keys.forEach(function(q){
    var c = p.items[q], s = work ? wShift(cal, toDN(c.start), delta) : toDN(c.start) + delta, S = work ? s : nextWork(cal, s);
    if(S !== s) snapped = true;
    if(c.type === 'milestone'){ c.start = fromDN(S); c.end = c.start; c.duration = 1; return; }
    c.start = fromDN(S);
    if(c.end){ var d = c.duration || workBetween(cal, toDN(c.start), toDN(c.end)); c.end = fromDN(addWork(cal, S, d)); c.duration = d; }
  });
  return snapped ? 'Alcuni inizi sono stati agganciati al primo giorno lavorativo.' : null;
}

/* Predecessori: "3, 5FS+2, 7SS-1". Tipi: FS, SS, FF, SF (anche FI, II, IF). Restituisce l'elenco di collegamenti. */
function wShift(cal, dn, n){   /* sposta di n giorni lavorativi (anche negativi) */
  var d = dn, st = n >= 0 ? 1 : -1, k = Math.abs(n), g = 0;
  while(k > 0 && g++ < 20000){ d += st; if(isWork(cal, d)) k--; }
  return d;
}
/* vincolo imposto da un predecessore: { k:'S', d } = inizio non prima di d; { k:'E', d } = fine non prima di d */
function depReq(p, it, pr){
  var ai = findIdx(p, pr.uid); if(ai < 0) return null;
  var a = p.items[ai], cal = p.calendar, lag = pr.lag || 0, ty = pr.type || 'FS';
  var as = a.start ? toDN(a.start) : null, ae = a.end ? toDN(a.end) : as;
  if(ty === 'FS'){ if(ae === null) return null; return { k:'S', d:wShift(cal, nextWork(cal, ae + 1), lag) }; }
  if(ty === 'SS'){ if(as === null) return null; return { k:'S', d:wShift(cal, nextWork(cal, as), lag) }; }
  if(ty === 'FF'){ if(ae === null) return null; return { k:'E', d:wShift(cal, prevWork(cal, ae), lag) }; }
  if(ty === 'SF'){ if(as === null) return null; return { k:'E', d:wShift(cal, prevWork(cal, as), lag) }; }
  return null;
}

