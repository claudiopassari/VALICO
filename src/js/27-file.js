/* ===================== File di progetto ===================== */
function unsavedText(){
  var n = ui.unsaved || 0, last = hist.undo.length ? hist.undo[hist.undo.length - 1].label : '';
  return (n > 0 ? (n === 1 ? 'Hai 1 modifica non salvata' : 'Hai ' + n + ' modifiche non salvate') : 'Ci sono modifiche non salvate') + (last ? ' (l\'ultima: «' + last + '»)' : '') + '.';
}
function confirmDiscard(what){ return !ui.dirty || window.confirm(unsavedText() + '\nContinuando, ' + (what || 'andranno perse') + '. Continuare senza salvare?'); }
function newProjectFlow(){ openNewDlg('new'); }
function createProject(kind){
  P = newProject(kind); hist.undo.length = 0; hist.redo.length = 0; ui.px = null; ui.tlInit = false; ui.tlA = null; ui.tlHadDates = undefined;
  ui.sel = []; ui.anchor = null; ui.cell = null; ui.edit = null; ui.fileHandle = null; ui.fileName = null; ui.dirty = false; ui.unsaved = 0; ui.loadedCounter = 0;
  actLog('file', 'Nuovo progetto (' + kindName(projKind(P)) + ')'); render(); toast('Nuovo progetto: ' + kindName(projKind(P)));
  pulseQuick();
}
function loadText(text, handle, name){
  var obj, np;
  try{ obj = JSON.parse(text); }catch(e){ toast('Il file non è un JSON valido.',5000); return false; }
  try{ np = normalizeLoaded(obj); }catch(e2){ toast(e2.message,6500); return false; }
  P = np; hist.undo.length = 0; hist.redo.length = 0; ui.px = null; ui.tlInit = false; ui.tlA = null; ui.tlHadDates = undefined;
  ui.sel = []; ui.anchor = null; ui.cell = null; ui.edit = null;
  ui.fileHandle = handle || null; ui.fileName = name || null; ui.dirty = false; ui.unsaved = 0; ui.loadedCounter = P.saveCounter; ui.showHid = false;
  if(name && (!obj.project || !obj.project.title)) P.project.title = name.replace(/\.json$/i,'');
  actLog('file', 'Progetto aperto: '+(name || P.project.title)); render(); toast('Progetto aperto: '+(name || P.project.title));
  closeStart(true);
  return true;
}
async function openFlow(){
  if(!confirmDiscard('il progetto attuale verrà chiuso e queste modifiche andranno perse')) return;
  if(window.showOpenFilePicker){
    try{
      var hs = await window.showOpenFilePicker({ multiple:false, types:[{ description:'Progetto Valico (JSON)', accept:{ 'application/json':['.json'] } }] });
      var f = await hs[0].getFile();
      loadText(await f.text(), hs[0], f.name);
    }catch(e){ if(e && e.name!=='AbortError') toast('Apertura non riuscita: '+e.message,5000); }
  } else { $('#fileInput').click(); }
}
async function checkConflict(handle, silent){
  try{
    var f = await handle.getFile(), disk = JSON.parse(await f.text());
    var dc = disk && typeof disk.saveCounter === 'number' ? disk.saveCounter : (disk && typeof disk.revision === 'number' ? disk.revision : null);
    if(disk && disk.project && disk.project.id===P.project.id && dc !== null && dc > ui.loadedCounter){
      var r = disk.rev ? 'Rev. '+revText(disk.rev) : 'revisione non emessa';
      if(silent) return false;
      return window.confirm('Il file su disco è più recente di quello aperto (salvataggio n. '+dc+', '+r+'; aperto: salvataggio n. '+ui.loadedCounter+').\nSovrascriverlo cancellerebbe quelle modifiche. Continuare?');
    }
  }catch(e){}
  return true;
}

