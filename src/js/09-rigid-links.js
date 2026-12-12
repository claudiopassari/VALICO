/* ===================== Collegamenti rigidi (0.12.0) =====================
   Un collegamento rigido è un predecessore con rigid:true: lega in modo esatto un estremo di una barra a un estremo di un'altra,
   a una distanza fissa in giorni lavorativi (il «ritardo» del collegamento). Spostando una barra si spostano, nei due versi, tutte quelle
   che le sono collegate in modo rigido (insieme rigido). Tutto o niente: se una barra dell'insieme ha una data bloccata, o gli scarti sono
   incompatibili, l'operazione è rifiutata con un messaggio che indica l'insieme e la barra che blocca. I file di versioni precedenti
   leggono il collegamento come flessibile (stesso tipo e ritardo). */
function rigidEdges(p){
  var out = [];
  p.items.forEach(function(it){ (it.predecessors || []).forEach(function(pr){ if(pr && pr.rigid) out.push({ a:pr.uid, b:it.uid, pr:pr }); }); });
  return out;
}
function rigidSet(p, uid_){   /* insieme rigido: uid di tutte le barre collegate in modo rigido, direttamente o no */
  var ed = rigidEdges(p), seen = {}, st = [uid_], out = [];
  if(!ed.length) return [uid_];
  seen[uid_] = 1;
  while(st.length){
    var u = st.pop(); out.push(u);
    ed.forEach(function(e){ var o = e.a === u ? e.b : e.b === u ? e.a : null; if(o && !seen[o]){ seen[o] = 1; st.push(o); } });
  }
  return out;
}
function rigidNames(p, uids, max){
  var nm = uids.map(function(u){ var it = itemByUid2(p, u); return '«' + ((it && it.name) || 'senza nome') + '»'; });
  max = max || 6;
  return nm.length > max ? nm.slice(0, max).join(', ') + ' e altre ' + (nm.length - max) : nm.join(', ');
}
function rgEnd(c){ return c.end ? toDN(c.end) : toDN(c.start); }
function rgSetStart(cal, c, S){
  if(c.type === 'milestone'){ c.start = fromDN(S); c.end = c.start; c.duration = 1; return; }
  var d = c.duration || (c.end ? workBetween(cal, toDN(c.start), toDN(c.end)) : 1);
  c.start = fromDN(S); c.end = fromDN(addWork(cal, S, d)); c.duration = d;
}
function rgSetEnd(cal, c, E){
  if(c.type === 'milestone'){ c.start = fromDN(E); c.end = c.start; c.duration = 1; return; }
  var d = c.duration || (c.end ? workBetween(cal, toDN(c.start), toDN(c.end)) : 1);
  c.end = fromDN(E); c.start = fromDN(startFromEnd(cal, E, d)); c.duration = d;
}
/* distanza con segno, in giorni lavorativi, tra due giorni lavorativi */
function wDiff(cal, a, b){ return b >= a ? Math.max(0, workBetween(cal, a, b) - 1) : -Math.max(0, workBetween(cal, b, a) - 1); }
/* ritardo che rende esatto il collegamento nella posizione attuale delle due barre */
function rigidLagNow(p, A, B, ty){
  var cal = p.calendar, as = toDN(A.start), ae = A.end ? toDN(A.end) : as, bs = toDN(B.start), be = B.end ? toDN(B.end) : bs, ref, tgt;
  if(ty === 'FS'){ ref = nextWork(cal, ae + 1); tgt = bs; }
  else if(ty === 'SS'){ ref = nextWork(cal, as); tgt = bs; }
  else if(ty === 'FF'){ ref = prevWork(cal, ae); tgt = be; }
  else { ref = prevWork(cal, as); tgt = be; }
  return wDiff(cal, ref, tgt);
}
var RG_TY = { FS:'fine → inizio', SS:'inizio → inizio', FF:'fine → fine', SF:'inizio → fine' };
function rigidBlockMsg(p, c, other, edgeA, edgeB, set){
  return 'Non si può spostare: «' + (c.name || 'senza nome') + '» ha una data bloccata ed è collegata in modo rigido a «' + ((other && other.name) || 'senza nome') + '». '
    + 'Insieme rigido (' + set.length + (set.length === 1 ? ' barra' : ' barre') + '): ' + rigidNames(p, set) + '. Sblocca il lucchetto di «' + (c.name || 'senza nome') + '» oppure rendi flessibile il collegamento.';
}
function rigidPropagate(p, before, quiet){
  var edges = rigidEdges(p); ui.rigidMoved = 0;
  if(!edges.length) return 0;
  var cal = p.calendar, bs = {}, bp = {}, fixed = {}, moved = {}, byU = {}, force = {}, k;
  before.items.forEach(function(x){ bs[x.uid] = x; (x.predecessors || []).forEach(function(pr){ bp[x.uid + '>' + pr.uid] = (pr.type || 'FS') + '|' + (pr.lag || 0) + '|' + (pr.rigid ? 1 : 0); }); });
  p.items.forEach(function(x){ byU[x.uid] = x; var b = bs[x.uid]; if(b && (b.start !== x.start || b.end !== x.end)) fixed[x.uid] = 1; });
  edges.forEach(function(e, i){ var sig = (e.pr.type || 'FS') + '|' + (e.pr.lag || 0) + '|1'; if(bp[e.b + '>' + e.a] !== sig){ force[i] = 1; } });
  function reqOf(e){ return depReq(p, byU[e.b], e.pr); }
  function ok(e){ var B = byU[e.b], A = byU[e.a]; if(!A.start || !B.start) return true; var rq = reqOf(e); if(!rq) return true; return (rq.k === 'S' ? toDN(B.start) : rgEnd(B)) === rq.d; }
  function lockCheck(c, other, e){
    if(c.lockStart || c.lockEnd){ var set = rigidSet(p, c.uid); throw new Error(rigidBlockMsg(p, c, other, e.a, e.b, set)); }
  }
  var guard = 0, again = true, i, e, A, B, rq, want;
  /* collegamenti nuovi o modificati: il predecessore è il riferimento */
  while(again && guard++ < 400){
    again = false;
    for(i = 0; i < edges.length; i++){
      e = edges[i]; A = byU[e.a]; B = byU[e.b];
      if(!A.start || !B.start || ok(e)) continue;
      if(force[i] && !(fixed[e.b] && !fixed[e.a])){
        if(fixed[e.b] && moved[e.b]) throw new Error('Collegamenti rigidi incompatibili: «' + (B.name || 'senza nome') + '» dovrebbe trovarsi in due posizioni diverse. Insieme rigido: ' + rigidNames(p, rigidSet(p, e.b)) + '.');
        rq = reqOf(e); lockCheck(B, A, e);
        if(rq.k === 'S') rgSetStart(cal, B, rq.d); else rgSetEnd(cal, B, rq.d);
        fixed[e.b] = 1; moved[e.b] = 1; fixed[e.a] = fixed[e.a] || 1; again = true; continue;
      }
      if(fixed[e.a] && !fixed[e.b]){
        rq = reqOf(e); lockCheck(B, A, e);
        if(rq.k === 'S') rgSetStart(cal, B, rq.d); else rgSetEnd(cal, B, rq.d);
        fixed[e.b] = 1; moved[e.b] = 1; again = true;
      } else if(fixed[e.b] && !fixed[e.a]){
        var ty = e.pr.type || 'FS', lag = e.pr.lag || 0;
        lockCheck(A, B, e);
        if(ty === 'FS'){ want = wShift(cal, toDN(B.start), -lag); rgSetEnd(cal, A, prevWork(cal, want - 1)); }
        else if(ty === 'SS'){ rgSetStart(cal, A, wShift(cal, toDN(B.start), -lag)); }
        else if(ty === 'FF'){ rgSetEnd(cal, A, wShift(cal, rgEnd(B), -lag)); }
        else { rgSetStart(cal, A, wShift(cal, rgEnd(B), -lag)); }
        fixed[e.a] = 1; moved[e.a] = 1; again = true;
      } else if(fixed[e.a] && fixed[e.b]){
        throw new Error('Collegamento rigido non rispettato tra «' + (A.name || 'senza nome') + '» e «' + (B.name || 'senza nome') + '» (' + RG_TY[e.pr.type || 'FS'] + ', ' + ((e.pr.lag || 0) >= 0 ? '+' : '') + (e.pr.lag || 0) + ' gg): le barre dell\'insieme sono state spostate di scarti diversi, oppure gli scarti dei collegamenti sono incompatibili. Insieme rigido: ' + rigidNames(p, rigidSet(p, e.a)) + '.');
      }
    }
  }
  var n = Object.keys(moved).length; ui.rigidMoved = n;
  return n;
}
/* percorso critico (metodo del cammino critico, CPM): passaggio in avanti al più presto dalla sola rete dei collegamenti
   (gli item senza predecessori, o con inizio bloccato, restano ancorati alla loro data), passaggio all'indietro dalla fine del
   progetto, margine totale in giorni lavorativi. Critici: margine zero. Le date inserite a mano più tardi del necessario
   non creano margine ai predecessori: il margine si misura sulla rete. */
function criticalSet(p){
  var vis = !(p.view && p.view.critMode === 'network');   /* predefinito: sulle date visibili */
  var cal = p.calendar, items = p.items, idx = {}, res = { uids:{}, links:{}, end:null, float:{} };
  items.forEach(function(it, i){ idx[it.uid] = i; });
  function isNode(i){ var it = items[i]; return !!it.start && !isGroupAt(p, i) && it.type !== 'indication'; }
  function dur(it){ if(it.type === 'milestone') return 1; var s0 = toDN(it.start), e0 = it.end ? toDN(it.end) : s0; return Math.max(1, it.duration || workBetween(cal, s0, e0) || 1); }
  function kids(i){ var out = [], j, e = blockEnd(p, i); for(j = i + 1; j < e; j++) if(isNode(j)) out.push(j); return out; }
  var es = {}, ef = {}, busy = {};
  function fwd(i){
    var it = items[i], u = it.uid; if(es[u] !== undefined || busy[u]) return; busy[u] = true;
    var d = dur(it), ms = it.type === 'milestone', s0 = toDN(it.start), best = null;
    if(vis){ es[u] = s0; ef[u] = ms ? s0 : (it.end ? toDN(it.end) : addWork(cal, s0, d)); busy[u] = false; return; }
    if(!it.lockStart){
      (it.predecessors || []).forEach(function(pr){
        var ai = idx[pr.uid]; if(ai === undefined || items[ai].type === 'indication') return;
        var ae = dates(ai); if(!ae) return;
        var lag = pr.lag || 0, ty = pr.type || 'FS', c;
        if(ty === 'FS') c = wShift(cal, nextWork(cal, ae.e + 1), lag);
        else if(ty === 'SS') c = wShift(cal, nextWork(cal, ae.s), lag);
        else if(ty === 'FF') c = startFromEnd(cal, wShift(cal, prevWork(cal, ae.e), lag), d);
        else c = startFromEnd(cal, wShift(cal, prevWork(cal, ae.s), lag), d);
        if(best === null || c > best) best = c;
      });
    }
    es[u] = best === null ? s0 : best;
    ef[u] = ms ? es[u] : addWork(cal, es[u], d);
    busy[u] = false;
  }
  function dates(i){
    if(isNode(i)){ fwd(i); var u = items[i].uid; return es[u] === undefined ? null : { s:es[u], e:ef[u] }; }
    if(isGroupAt(p, i)){ var ks = kids(i), mn = null, mx = null; ks.forEach(function(k){ fwd(k); var q = items[k].uid; if(es[q] === undefined) return; if(mn === null || es[q] < mn) mn = es[q]; if(mx === null || ef[q] > mx) mx = ef[q]; }); return mn === null ? null : { s:mn, e:mx }; }
    return null;
  }
  var nodes = [], F = null;
  items.forEach(function(it, i){ if(isNode(i)) nodes.push(i); });
  if(!nodes.length) return res;
  nodes.forEach(fwd);
  nodes.forEach(function(i){ var e = ef[items[i].uid]; if(F === null || e > F) F = e; });
  res.end = F;
  /* successori diretti e, per i gruppi, estesi ai discendenti (solo vincoli di fine) */
  var succ = {};
  function addS(predUid, sIdx, pr, onlyEnd){ (succ[predUid] = succ[predUid] || []).push({ s:sIdx, ty:pr.type || 'FS', lag:pr.lag || 0, onlyEnd:!!onlyEnd }); }
  nodes.forEach(function(si){ (items[si].predecessors || []).forEach(function(pr){
    var ai = idx[pr.uid]; if(ai === undefined) return;
    if(isNode(ai)) addS(pr.uid, si, pr, false);
    else if(isGroupAt(p, ai)) kids(ai).forEach(function(k){ addS(items[k].uid, si, pr, true); });
  }); });
  var lfv = {}, lbusy = {};
  function lsOf(i){ var it = items[i]; return it.type === 'milestone' ? lf(i) : startFromEnd(cal, lf(i), dur(it)); }
  function lf(i){
    var it = items[i], u = it.uid; if(lfv[u] !== undefined) return lfv[u]; if(lbusy[u]) return F; lbusy[u] = true;
    var v = F, d = dur(it), ms = it.type === 'milestone';
    (succ[u] || []).forEach(function(l){
      var sl = l.lag, b;
      if(l.ty === 'FS'){ b = prevWork(cal, wShift(cal, lsOf(l.s), -sl) - 1); }
      else if(l.ty === 'FF'){ b = wShift(cal, lf(l.s), -sl); }
      else if(l.onlyEnd) return;
      else if(l.ty === 'SS'){ b = ms ? wShift(cal, lsOf(l.s), -sl) : addWork(cal, wShift(cal, lsOf(l.s), -sl), d); }
      else { b = ms ? wShift(cal, lf(l.s), -sl) : addWork(cal, wShift(cal, lf(l.s), -sl), d); }
      if(b < v) v = b;
    });
    lbusy[u] = false; lfv[u] = v; return v;
  }
  nodes.forEach(function(i){
    var u = items[i].uid, fl = workBetween(cal, ef[u] + 1, lf(i));
    if(lf(i) < ef[u]) fl = -workBetween(cal, lf(i) + 1, ef[u]);
    res.float[u] = fl;
    if(fl <= 0) res.uids[u] = 1;
  });
  nodes.forEach(function(si){ (items[si].predecessors || []).forEach(function(pr){
    var ai = idx[pr.uid], u = items[si].uid; if(ai === undefined || !isNode(ai) || !res.uids[pr.uid] || !res.uids[u]) return;
    var ae = { s:es[pr.uid], e:ef[pr.uid] }, lag = pr.lag || 0, ty = pr.type || 'FS', ms = items[si].type === 'milestone', d = dur(items[si]), c;
    if(ty === 'FS') c = wShift(cal, nextWork(cal, ae.e + 1), lag);
    else if(ty === 'SS') c = wShift(cal, nextWork(cal, ae.s), lag);
    else if(ty === 'FF') c = startFromEnd(cal, wShift(cal, prevWork(cal, ae.e), lag), d);
    else c = startFromEnd(cal, wShift(cal, prevWork(cal, ae.s), lag), d);
    if(c === es[u]) res.links[pr.uid+'>'+u] = 1;
  }); });
  return res;
}
var cpmKey = null, cpmVal = null;
function marginOf(it){
  var key = ui.dirty+'|'+hist.undo.length+'|'+hist.redo.length+'|'+P.items.length+'|'+(ui.cpmTick || 0)+'|'+(P.view.critMode || '');
  if(!cpmVal || cpmKey !== key || cpmVal.p !== P){ cpmVal = { p:P, r:criticalSet(P) }; cpmKey = key; }
  var v = cpmVal.r.float[it.uid]; return v === undefined ? null : v;
}
function devVal(it, id){
  var bl = activeBaselineObj(); if(!bl || !it.start) return null;
  var b = bl.d[it.uid]; if(!b || !b.s) return null;
  if(id === 'dstart') return dnDiff(b.s, it.start);
  if(id === 'dend') return dnDiff(b.e || b.s, it.end || it.start);
  return (it.duration || 1) - (b.du || 1);
}
function depViolated(p, it, pr){
  if(!it.start) return null;
  var rq = depReq(p, it, pr); if(!rq) return null;
  var s = toDN(it.start), e = it.end ? toDN(it.end) : s;
  if(rq.k === 'S' && s < rq.d) return rq;
  if(rq.k === 'E' && e < rq.d) return rq;
  return null;
}
/* spinge in avanti i successori che violano un collegamento (mai indietro). Le date bloccate non si muovono: il conflitto resta visibile. */
function applyDeps(p){
  var items = p.items, byUid = {}, order = [], state = {}, cal = p.calendar, moved = 0, rig = rigidEdges(p).length > 0, pass = 0, again;
  items.forEach(function(x){ byUid[x.uid] = x; });
  function visit(it){
    if(state[it.uid]) return; state[it.uid] = 1;
    (it.predecessors || []).forEach(function(pr){ var a = byUid[pr.uid]; if(a) visit(a); });
    state[it.uid] = 2; order.push(it);
  }
  items.forEach(visit);
  ui.depWhy = null;
  do{
    again = false; pass++;
    order.forEach(function(it){
      var i = findIdx(p, it.uid);
      if(!it.predecessors || !it.predecessors.length || !it.start || it.type === 'group' || it.type === 'indication' || isGroupAt(p, i)) return;
      var ms = it.type === 'milestone', s = toDN(it.start), e = it.end ? toDN(it.end) : s, dur = ms ? 1 : (it.end ? Math.max(1, workBetween(cal, s, e)) : Math.max(1, it.duration || 1));
      var need = s, why = null;
      it.predecessors.forEach(function(pr){
        if(pr.rigid) return;   /* i collegamenti rigidi sono gestiti a parte: non spingono, vincolano in modo esatto */
        var rq = depReq(p, it, pr); if(!rq) return;
        var ns = rq.k === 'S' ? rq.d : (e < rq.d ? startFromEnd(cal, rq.d, dur) : s);
        if(ns > need){ need = ns; why = pr; }
      });
      if(need > s){
        if(it.lockStart || it.lockEnd) return;
        var set = rig ? rigidSet(p, it.uid) : [it.uid];
        if(set.length > 1){
          /* l'item fa parte di un insieme rigido: si sposta l'insieme intero, o nessuna barra */
          var nsh = workBetween(cal, s, need) - 1, blocked = false;
          set.forEach(function(u){ var c = byUid[u]; if(c.start && (c.lockStart || c.lockEnd)) blocked = true; });
          if(blocked) return;
          set.forEach(function(u){
            var c = byUid[u]; if(!c.start) return;
            rgSetStart(cal, c, wShift(cal, toDN(c.start), nsh)); moved++;
          });
          again = true;
        } else {
          it.start = fromDN(need);
          if(ms) it.end = it.start; else if(it.end){ it.end = fromDN(addWork(cal, need, dur)); it.duration = dur; }
          moved++;
        }
        if(why){ var pa = byUid[why.uid]; ui.depWhy = { name:it.name, pred:pa ? pa.name : '', ty:why.type || 'FS', lag:why.lag || 0, d:need }; }
      }
    });
  }while(again && pass < 25);
  ui.depMoved = (ui.depMoved || 0) + moved;
  return moved;
}
function wouldCycle(p, predUid, succUid){   /* collegare predUid -> succUid crea un ciclo se predUid dipende già da succUid */
  var byUid = {}, stack = [predUid], seen = {};
  p.items.forEach(function(x){ byUid[x.uid] = x; });
  while(stack.length){
    var u = stack.pop(); if(u === succUid) return true; if(seen[u]) continue; seen[u] = true;
    (byUid[u] && byUid[u].predecessors || []).forEach(function(pr){ stack.push(pr.uid); });
  }
  return false;
}
function opCover(p, indUid, tUid, on){
  var ind = null, t = null;
  p.items.forEach(function(x){ if(x.uid === indUid) ind = x; if(x.uid === tUid) t = x; });
  if(!ind || ind.type !== 'indication') throw new Error('L\'item non è un\'indicazione.');
  if(!t) throw new Error('Item non trovato.');
  if(t.type === 'indication') throw new Error('Un\'indicazione non può coprirne un\'altra.');
  if(!Array.isArray(ind.covers)) ind.covers = [];
  var k = ind.covers.indexOf(tUid);
  if(on && k < 0) ind.covers.push(tUid); else if(!on && k >= 0) ind.covers.splice(k, 1);
  return null;
}
function opLink(p, predUid, succUid, type, rigid){
  var ai = findIdx(p, predUid), bi = findIdx(p, succUid);
  if(ai < 0 || bi < 0) throw new Error('Item non trovato.');
  if(predUid === succUid) throw new Error('Un item non può essere collegato a se stesso.');
  if(isGroupAt(p, ai) || isGroupAt(p, bi)) throw new Error('I gruppi non si collegano: collega le attività che contengono.');
  if(p.items[ai].type === 'indication' || p.items[bi].type === 'indication') throw new Error('Le indicazioni non si collegano come predecessori o successori.');
  if(wouldCycle(p, predUid, succUid)) throw new Error('Il collegamento creerebbe un ciclo tra le dipendenze.');
  var succ = p.items[bi], ex = (succ.predecessors || []).filter(function(x){ return x.uid === predUid; })[0];
  var lk = ex;
  if(ex) ex.type = type; else { lk = { uid:predUid, type:type, lag:0 }; (succ.predecessors = succ.predecessors || []).push(lk); }
  if(rigid){
    var A = p.items[ai], B = succ;
    if(!A.start || !B.start) throw new Error('Un collegamento rigido richiede che entrambe le barre abbiano le date.');
    lk.rigid = true; lk.lag = rigidLagNow(p, A, B, type);
    return 'Collegamento rigido creato (' + RG_TY[type] + ', ' + (lk.lag >= 0 ? '+' : '') + lk.lag + ' gg lavorativi): le due barre si spostano insieme.';
  } else if(ex && ex.rigid){ delete ex.rigid; }
  return null;
}
/* trasforma un collegamento da flessibile a rigido o viceversa; passando a rigido il ritardo è aggiornato in modo che le barre restino dove sono */
function opSetRigid(p, from, to, on){
  var B = itemByUid2(p, to), A = itemByUid2(p, from), pr = B && (B.predecessors || []).filter(function(x){ return x.uid === from; })[0];
  if(!pr || !A) throw new Error('Collegamento non trovato.');
  if(on){
    if(!A.start || !B.start) throw new Error('Un collegamento rigido richiede che entrambe le barre abbiano le date.');
    var old = pr.lag || 0; pr.rigid = true; pr.lag = rigidLagNow(p, A, B, pr.type || 'FS');
    return pr.lag !== old ? 'Collegamento reso rigido: il ritardo è ora ' + (pr.lag >= 0 ? '+' : '') + pr.lag + ' gg lavorativi, per mantenere le barre dove sono.' : 'Collegamento reso rigido.';
  }
  delete pr.rigid; return 'Collegamento reso flessibile.';
}
var PTYPE = { FS:'FS', SS:'SS', FF:'FF', SF:'SF', FI:'FS', II:'SS', IF:'SF' };
function parsePreds(p, it, text){
  var out = [], seen = {}, me = findIdx(p, it.uid), parts = String(text || '').split(/[;,]+/), k;
  if(isGroupAt(p, me)) throw new Error('I gruppi non possono avere predecessori.');
  if(it.type === 'indication') throw new Error('Le indicazioni non hanno predecessori.');
  for(k = 0; k < parts.length; k++){
    var tok = parts[k].trim(); if(!tok) continue;
    var m = /^(\d+)\s*([A-Za-z]{2})?\s*([+-]\s*\d+)?\s*(!)?$/.exec(tok);
    if(!m) throw new Error('Predecessore non valido: "'+tok+'". Esempio: 3, 5FS+2, 7SS-1! (il punto esclamativo rende il collegamento rigido).');
    var row = +m[1], ty = m[2] ? PTYPE[m[2].toUpperCase()] : 'FS', lag = m[3] ? parseInt(m[3].replace(/\s+/g,''), 10) : 0;
    if(!ty) throw new Error('Tipo di collegamento non valido: "'+m[2]+'". Usa FS, SS, FF o SF.');
    if(row < 1 || row > p.items.length) throw new Error('La riga '+row+' non esiste.');
    var target = p.items[row-1];
    if(target.uid === it.uid) throw new Error('Un item non può essere predecessore di se stesso.');
    if(isGroupAt(p, row-1)) throw new Error('La riga '+row+' è un gruppo: i gruppi non si collegano.');
    if(target.type === 'indication') throw new Error('La riga '+row+' è un\'indicazione: non si collega come predecessore.');
    if(seen[target.uid]) throw new Error('La riga '+row+' è indicata più volte.');
    seen[target.uid] = true;
    var ent = { uid:target.uid, type:ty, lag:lag }; if(m[4]) ent.rigid = true; out.push(ent);
  }
  /* ciclo: partendo dai nuovi predecessori non si deve poter risalire a it */
  var byUid = {}; p.items.forEach(function(x){ byUid[x.uid] = x; });
  var stack = out.map(function(x){ return x.uid; }), visited = {};
  while(stack.length){
    var u = stack.pop();
    if(u === it.uid) throw new Error('Il collegamento creerebbe un ciclo tra le dipendenze.');
    if(visited[u]) continue; visited[u] = true;
    (byUid[u] && byUid[u].predecessors || []).forEach(function(pr){ stack.push(pr.uid); });
  }
  return out;
}
function predText(p, it){
  return (it.predecessors || []).map(function(pr){
    var r = findIdx(p, pr.uid) + 1, lag = pr.lag || 0;
    return r + ((pr.type && pr.type !== 'FS') || lag || pr.rigid ? (pr.type || 'FS') : '') + (lag ? (lag > 0 ? '+' : '') + lag : '') + (pr.rigid ? '!' : '');
  }).join(', ');
}

