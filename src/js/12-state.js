/* ===================== Stato ===================== */
var P = newProject();
var hist = { undo:[], redo:[] };
var UNSAVED_WARN = 10;
var ui = { unsaved:0, rowSel:false, sel:[], anchor:null, cell:null, edit:null, lastErr:false, fileHandle:null, fileName:null, dirty:false, loadedCounter:0, saving:false, logEdit:false, ovf:[] };
var prefs = loadPrefs();

function loadPrefs(){
  var d = { theme:'auto', fsize:115, font:'segoe', tooltips:true, detailsOpen:false, itemsOpen:true, author:'', company:'', density:'normal', guides:true, gFill:'one', gBar:'none', gFrame:'none', gPar:'on', todayHl:true, gRow:true, barEnd:'soft', barGap:true, pv:0, itemScale:110, emptyRows:false, hoverCol:true, shortcuts:false, autosave:false, autosaveMin:1, welcomeOff:false, startOff:false, flowV:0, guideOff:false, tlsec:{}, sc:{} }, s;
  try{ s = JSON.parse(localStorage.getItem(PREF_KEY)||'null'); }catch(e){ s = null; }
  if(s && typeof s==='object') Object.keys(d).forEach(function(k){ if(k in s) d[k] = s[k]; });
  if(s && s.groupStyle && !('gFill' in s)){ var mg = { cur:['one','thin'], C:['lvl','thin'], A:['one','lvl'], B:['none','lvl'] }[s.groupStyle]; if(mg){ d.gFill = mg[0]; d.gBar = mg[1]; } }   /* migrazione dai quattro preset */
  if(d.gFill !== 'none') d.gFill = 'one'; if(d.gBar !== 'none') d.gBar = 'thin';
  if(['round','square','lines','none'].indexOf(d.gFrame) < 0) d.gFrame = 'none';
  if(s && typeof s === 'object' && !('gPar' in s)){   /* 0.9.0: «parentesi» e «riquadro» separati; «contorno» e «solo linee verticali» sono assorbiti */
    if('gBar' in s){ if(d.gBar === 'none'){ d.gFrame = 'none'; d.gPar = 'none'; } else { if(!('gFrame' in s)) d.gFrame = 'round'; if(d.gFrame === 'lines') d.gFrame = 'none'; d.gPar = 'on'; } }   /* preferenze salvate prima della 0.9.0: chi vedeva il riquadro lo mantiene */
  }
  if(d.gFrame === 'lines') d.gFrame = 'none'; if(d.gPar !== 'none') d.gPar = 'on'; d.gBar = d.gFrame === 'none' ? 'none' : 'thin'; d.todayHl = d.todayHl !== false; delete d.todayMode;   /* 0.8.9 */   /* 0.8.4: eliminati «per livello» */
  if((d.pv || 0) < 2){ d.gRow = true; d.pv = 2; }   /* 0.8.4: evidenziazione righe di gruppo attiva di default */
  d.ai = (s && s.ai && typeof s.ai === 'object') ? s.ai : {};
  return d;
}
function savePrefs(){ try{ localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); }catch(e){} }

function commit(label, fn){
  if(ui.consult){ toast(CONSULT_MSG, 3600); return false; }   /* smartphone, modalità consultazione */
  var before = JSON.parse(JSON.stringify(P)), ch = [], notice = null;
  calInvalidate();
  try{ notice = fn(P); rigidPropagate(P, before); finalize(P); }
  catch(err){ P = before; ui.lastErr = true; if(typeof diagPush === 'function') diagPush('gestito', err); toast(err && err.message ? err.message : String(err), 4500); render(); return false; }
  diff(before, P, [], ch);
  if(!ch.length){ if(ui.depMoved > 0){ var w = ui.depWhy; toast(w ? 'Spostamento annullato: «' + (w.name || 'senza nome') + '» non può ' + (w.ty === 'FF' || w.ty === 'SF' ? 'finire' : 'iniziare') + ' prima di ' + fmtISO(fromDN(w.d)) + ', perché è collegata a «' + (w.pred || 'senza nome') + '» (' + w.ty + (w.lag ? (w.lag > 0 ? '+' : '') + w.lag : '') + '). Per spostarla elimina il collegamento o sposta prima il predecessore.' : 'Spostamento annullato dai collegamenti: l\'item non può iniziare prima dei suoi predecessori.', 5200); } return false; }
  if(ui.rigidMoved > 0 && typeof notice !== 'string') notice = ui.rigidMoved === 1 ? 'Una barra collegata in modo rigido si è spostata insieme.' : ui.rigidMoved + ' barre collegate in modo rigido si sono spostate insieme.';
  else if(ui.depMoved > 0 && typeof notice !== 'string') notice = ui.depMoved === 1 ? 'Un successore è stato spostato dai collegamenti.' : ui.depMoved+' successori sono stati spostati dai collegamenti.';
  hist.undo.push({ label:label, ch:ch, t:Date.now() }); ui.unsaved = (ui.unsaved || 0) + 1; actLog('mod', label);
  if(hist.undo.length > MAX_UNDO) hist.undo.shift();
  hist.redo.length = 0;
  touched();
  if(typeof notice === 'string') toast(notice, 4500);
  return true;
}
var ACT = [];
function actLog(kind, label){ ACT.push({ t:Date.now(), kind:kind, label:label }); if(ACT.length > MAX_UNDO) ACT.shift(); }
function undoN(n){ var k; for(k = 0; k < n && hist.undo.length; k++) undo(true, true); if(k){ actLog('undo', k+(k === 1 ? ' operazione annullata' : ' operazioni annullate')); toast(k+(k === 1 ? ' operazione annullata' : ' operazioni annullate'),1600); } }
function redoN(n){ var k; for(k = 0; k < n && hist.redo.length; k++) redo(true); if(k){ actLog('redo', k+(k === 1 ? ' operazione ripristinata' : ' operazioni ripristinate')); toast(k+(k === 1 ? ' operazione ripristinata' : ' operazioni ripristinate'),1600); } }
function undo(quiet, multi){ var op = hist.undo.pop(); if(!op) return; applyChanges(P,op.ch,'rev'); hist.redo.push(op); touched(); if(quiet !== true) actLog('undo', 'Annullato: '+op.label); if(quiet !== true) toast('Annullato: '+op.label,1600); }
function redo(multi){ var op = hist.redo.pop(); if(!op) return; applyChanges(P,op.ch,'fwd'); hist.undo.push(op); touched(); if(multi !== true){ actLog('redo', 'Ripristinato: '+op.label); toast('Ripristinato: '+op.label,1600); } }
function touched(){ ui.dirty = true; cleanSel(); render(); }
function cleanSel(){
  var ids = {}; P.items.forEach(function(it){ ids[it.uid] = 1; });
  ui.sel = ui.sel.filter(function(u){ return ids[u]; });
  if(ui.edit && !ids[ui.edit.uid]) ui.edit = null;
  if(ui.cell && !ids[ui.cell.uid]) ui.cell = null;
  if(ui.anchor && !ids[ui.anchor]) ui.anchor = ui.sel.length ? ui.sel[0] : null;
}

