/* ===================== Struttura, gerarchia e campi (modulo 2) ===================== */
function findIdx(p, u){ for(var i = 0; i < p.items.length; i++) if(p.items[i].uid === u) return i; return -1; }
function hidAnc(p, i){ var j = parentIdx(p, i); while(j >= 0){ if(p.items[j].hidden) return true; j = parentIdx(p, j); } return false; }   /* un antenato (gruppo) è nascosto */
function blockEnd(p, i){ var L = p.items[i].level, j = i+1; while(j < p.items.length && p.items[j].level > L) j++; return j; }   /* indice successivo all'ultimo discendente */
function parentIdx(p, i){ var L = p.items[i].level, j = i-1; while(j >= 0){ if(p.items[j].level < L) return j; j--; } return -1; }
function isGroupAt(p, i){ return i+1 < p.items.length && p.items[i+1].level > p.items[i].level; }
function topsOf(p, uids){
  var set = {}, out = [];
  uids.forEach(function(u){ set[u] = true; });
  p.items.forEach(function(it, i){
    if(!set[it.uid]) return;
    var j = parentIdx(p, i), anc = false;
    while(j >= 0){ if(set[p.items[j].uid]){ anc = true; break; } j = parentIdx(p, j); }
    if(!anc) out.push(i);
  });
  return out;   /* indici degli elementi radice della selezione, in ordine */
}
function canonAssignee(p, name){
  name = String(name || '').replace(/\s+/g,' ').trim().slice(0,80);
  if(!name) return '';
  var low = name.toLowerCase(), i;
  for(i = 0; i < p.items.length; i++){ var a = p.items[i].assignee; if(a && a.toLowerCase() === low) return a; }
  return name;
}
function finalize(p){
  calInvalidate(); ensureSysMarkers(p);
  var items = p.items, n = items.length, i, j, it, cal = p.calendar;
  for(i = 0; i < n; i++){
    it = items[i];
    var maxL = i === 0 ? 1 : items[i-1].level + (items[i-1].type === 'indication' ? 0 : 1);   /* sotto un'indicazione non si annida */
    if(!Number.isInteger(it.level)) it.level = 1;
    if(it.level > maxL) it.level = maxL;
    if(it.level < 1) it.level = 1;
    if(it.level > 5) it.level = 5;
  }
  ui.depMoved = 0;
  applyDeps(p);
  var uids = {};
  items.forEach(function(x){ if(x.type !== 'indication') uids[x.uid] = true; });
  for(i = n-1; i >= 0; i--){
    it = items[i];
    var hasChild = i+1 < n && items[i+1].level > it.level;
    if(hasChild){
      var s = null, e = null, wsum = 0, psum = 0;
      it.type = 'group';
      for(j = i+1; j < n && items[j].level > it.level; j++){
        var c = items[j];
        if(c.level === it.level+1){
          if(c.start && c.end){   /* contano gli elementi con la barra (inizio e fine), indicazioni comprese: il gruppo le contiene anche nella timeline (non pesano sull'avanzamento) */
            if(s === null || c.start < s) s = c.start;
            if(e === null || c.end > e) e = c.end;
          }
        }
        if(c.type !== 'group' && c.type !== 'indication'){ var w = Math.max(1, c.duration || 1); wsum += w; psum += w * (c.progress || 0); }
      }
      it.start = s; it.end = e;
      it.duration = (s && e) ? workBetween(cal, toDN(s), toDN(e)) : null;
      it.lockStart = false; it.lockEnd = false;
      it.progress = wsum ? Math.round(psum / wsum) : 0;
    } else {
      if(it.type === 'group') it.type = 'task';
      it.collapsed = false;
      if(it.type === 'milestone'){
        it.duration = 1;
        if(it.start) it.end = it.start; else if(it.end) it.start = it.end;
      }
    }
    if(Array.isArray(it.predecessors) && it.type !== 'indication') it.predecessors = it.predecessors.filter(function(pr){ return pr && uids[pr.uid] && pr.uid !== it.uid; });
    else it.predecessors = [];
  }
  /* indicazioni: con task coperti le date derivano da quelli (dopo il calcolo dei gruppi); senza, sono manuali */
  var byU = {}; items.forEach(function(x){ byU[x.uid] = x; });
  items.forEach(function(it){
    if(it.type !== 'indication') return;
    it.lockStart = false; it.lockEnd = false; it.progress = 0;
    if(!Array.isArray(it.covers)) it.covers = [];
    it.covers = it.covers.filter(function(u, k, a){ return byU[u] && u !== it.uid && byU[u].type !== 'indication' && a.indexOf(u) === k; });
    if(!it.covers.length){ if(it.start && !it.end) it.end = it.start; else if(it.end && !it.start) it.start = it.end; return; }
    var s2 = null, e2 = null;
    it.covers.forEach(function(u){ var c2 = byU[u]; if(!c2.start) return; var cs = c2.start, ce = c2.end || c2.start; if(s2 === null || cs < s2) s2 = cs; if(e2 === null || ce > e2) e2 = ce; });
    it.start = s2; it.end = e2; it.duration = (s2 && e2) ? workBetween(cal, toDN(s2), toDN(e2)) : null;
  });
  var seen = {}, list = [];
  items.forEach(function(x){ var a = (x.assignee || '').trim(); if(a && !seen[a.toLowerCase()]){ seen[a.toLowerCase()] = true; list.push(a); } });
  list.sort(function(a,b){ return a.localeCompare(b,'it'); });
  p.assignees = list;
  return p;
}

/* Ricalcolo delle date quando cambia il calendario: la durata prevale (4.2). */
function retimeAll(p){
  calInvalidate();
  var cal = p.calendar;
  p.items.forEach(function(it, i){
    if(isGroupAt(p, i) || !it.start) return;
    var s = toDN(it.start), e = it.end ? toDN(it.end) : null, d = it.duration;
    if(it.type === 'milestone') return;
    if(it.lockStart && it.lockEnd && e !== null){ it.duration = workBetween(cal, s, e); return; }
    if(it.lockEnd && e !== null && d){ it.start = fromDN(startFromEnd(cal, e, d)); return; }
    if(d){ it.end = fromDN(addWork(cal, s, d)); }
  });
  return finalize(p);
}

function setSchedule(p, it, col, text){
  var cal = p.calendar, t = String(text == null ? '' : text).trim(), ms = it.type === 'milestone', notice = null;
  var s = it.start ? toDN(it.start) : null, e = it.end ? toDN(it.end) : null, d = it.duration || null;
  var year = (s !== null ? dnYear(s) : e !== null ? dnYear(e) : +todayISO().slice(0,4));
  if(col === 'dur'){
    if(ms) throw new Error('Una milestone dura un solo giorno.');
    if(it.lockStart && it.lockEnd) throw new Error('Con entrambe le date bloccate la durata è calcolata e non modificabile.');
    if(t === ''){
      if(s !== null && e !== null){ if(it.lockEnd) throw new Error('La fine è bloccata: sblocca il lucchetto per modificare.'); e = null; }
      d = null;
    } else {
      if(!/^\d+$/.test(t) || +t < 1 || +t > 9999) throw new Error('La durata deve essere un numero intero di giorni lavorativi (da 1 a 9999).');
      var n = +t;
      if(it.lockEnd && e !== null) s = startFromEnd(cal, e, n);
      else if(s !== null) e = addWork(cal, s, n);
      else if(e !== null) s = startFromEnd(cal, e, n);
      d = n;
    }
  } else if(col === 'start'){
    if(it.lockStart || (ms && it.lockEnd)) throw new Error('La data è bloccata: sblocca il lucchetto per modificarla.');
    if(t === ''){
      if(it.lockEnd) throw new Error('La fine è bloccata: sblocca il lucchetto per modificare.');
      s = null; e = null;
    } else {
      var iso = parseDateText(t, year, p);
      if(iso === false) throw new Error('Data non valida. '+dateHint(p));
      var S = toDN(iso), S2 = nextWork(cal, S);
      if(S2 !== S) notice = 'Giorno non lavorativo: la data è stata spostata al primo giorno lavorativo successivo ('+fmtISO(fromDN(S2))+').';
      S = S2;
      if(ms){ s = S; e = S; d = 1; }
      else if(e !== null && d !== null && !it.lockEnd){ s = S; e = addWork(cal, S, d); }
      else if(e !== null){ if(S > e) throw new Error('L\'inizio non può seguire la fine.'); s = S; d = workBetween(cal, S, e); }
      else if(d !== null){ s = S; e = addWork(cal, S, d); }
      else s = S;
    }
  } else if(col === 'end'){
    if(ms) throw new Error('Una milestone dura un solo giorno: modifica la data di inizio.');
    if(it.lockEnd) throw new Error('La data è bloccata: sblocca il lucchetto per modificarla.');
    if(t === ''){
      if(it.lockStart) throw new Error('L\'inizio è bloccato: sblocca il lucchetto per modificare.');
      s = null; e = null;
    } else {
      var iso2 = parseDateText(t, year, p);
      if(iso2 === false) throw new Error('Data non valida. '+dateHint(p));
      var E = toDN(iso2), E2 = prevWork(cal, E);
      if(E2 !== E) notice = 'Giorno non lavorativo: la data è stata spostata all\'ultimo giorno lavorativo precedente ('+fmtISO(fromDN(E2))+').';
      E = E2;
      if(s !== null){ if(E < s) throw new Error('La fine non può precedere l\'inizio.'); e = E; d = workBetween(cal, s, E); }
      else if(d !== null){ e = E; s = startFromEnd(cal, E, d); }
      else e = E;
    }
  }
  it.start = s === null ? null : fromDN(s);
  it.end = e === null ? null : fromDN(e);
  it.duration = d;
  return notice;
}

