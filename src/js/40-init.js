/* ===================== Avvio ===================== */
function init(){
  buildHeader(); buildTlCmds(); buildItemCmds();
  $('#xlsxInput').addEventListener('change',function(e){ var f = e.target.files[0]; e.target.value = ''; if(f) importXlsxFile(f); });
  $('#fileInput').addEventListener('change',function(e){
    var f = e.target.files[0]; e.target.value = ''; if(!f) return;
    if(confirmDiscard()) f.text().then(function(t){ loadText(t,null,f.name); });
  });
  $('#tgDetails').addEventListener('click',function(e){ setPanel('details', $('#panels').classList.contains('d-closed'), true); e.currentTarget.blur(); });
  $('#tgItems').addEventListener('click',function(e){ setPanel('items', $('#panels').classList.contains('i-closed'), true); e.currentTarget.blur(); });
  var narrow = window.innerWidth < 820;
  setPanel('details', prefs.detailsOpen===null ? !narrow : prefs.detailsOpen, false);
  setPanel('items', prefs.itemsOpen, false);
  initItemsEvents(); initItemsResizer(); initNameResizer(); applyItemsWidth(); initTimelineEvents(); initLinks(); initHeaderDrag(); initItemScale(); initMobile();
  var ib = $('#itemsWrap'), tb = $('#tlBody'), lock = false;
  /* Rotella: asse dominante. Verticale = scorre l'elenco; orizzontale solo con Alt (o, nella timeline, con gesto nettamente orizzontale) */
  function wheelLock(el, allowHoriz){
    el.addEventListener('wheel',function(e){
      if(e.ctrlKey || e.metaKey){ if(el === tb){ e.preventDefault(); tlZoomWheel(e); } return; }
      var k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1, dx = e.deltaX * k, dy = e.deltaY * k;
      if(e.altKey){ var d = dx || dy; e.preventDefault(); el.scrollLeft += d; return; }   /* Alt (non Maiusc: Maiusc mostra i punti di collegamento) */
      if(Math.abs(dy) >= Math.abs(dx) || !allowHoriz || Math.abs(dx) < 2 * Math.abs(dy)){ e.preventDefault(); if(dy) el.scrollTop += dy; return; }
    }, { passive:false });
  }
  wheelLock(ib, false); wheelLock(tb, true);
  ib.addEventListener('scroll',function(){ if(lock) return; lock = true; tb.scrollTop = ib.scrollTop; requestAnimationFrame(function(){ lock = false; }); });
  tb.addEventListener('scroll',function(){ if(lock) return; lock = true; ib.scrollTop = tb.scrollTop; requestAnimationFrame(function(){ lock = false; }); });
  $('#frmVer').addEventListener('submit',function(e){
    e.preventDefault();
    var f = e.target.elements, kind = f.kind.value, author = $('#vAuthor').value.trim(), company = $('#vCompany').value.trim(), note = $('#vNote').value.split('\n').slice(0,10).join('\n').trim();
    prefs.author = author; prefs.company = company; savePrefs();
    var d = $('#dlgVer'); if(d.close) d.close(); else d.removeAttribute('open');
    saveFlow({ mode:'issue', bump:{ kind:kind, author:author, company:company, note:note } });
  });
  $('#vNote').addEventListener('input',function(e){ var t = e.target, ls = t.value.split('\n'); if(ls.length>10) t.value = ls.slice(0,10).join('\n'); });
  $('#vCancel').addEventListener('click',function(){ var d = $('#dlgVer'); if(d.close) d.close(); else d.removeAttribute('open'); });
  Array.prototype.forEach.call(document.querySelectorAll('#dlgSaveAs input[name="saMode"]'), function(r){ r.addEventListener('change', function(){ var dv = document.querySelector('#dlgSaveAs input[value="derive"]').checked; $('#saDer').hidden = !dv; if(dv){ var t = $('#saTitleIn'); t.focus(); t.select(); } }); });
  $('#saCancel').addEventListener('click', function(){ var d = $('#dlgSaveAs'); if(d.close) d.close(); else d.removeAttribute('open'); });
  $('#saGo').addEventListener('click', function(){
    var d = $('#dlgSaveAs'), dv = d.querySelector('input[value="derive"]').checked, t = $('#saTitleIn').value.trim();
    if(dv && !t){ toast('Indica il titolo del nuovo progetto.', 2800); $('#saTitleIn').focus(); return; }
    if(d.close) d.close(); else d.removeAttribute('open');
    saveFlow(dv ? { mode:'saveas', derive:{ title:t, reset:$('#saReset').checked } } : { mode:'saveas' });
  });
  $('#dgCopy').addEventListener('click', diagCopy);
  $('#dgClear').addEventListener('click', function(){ DIAG.errs.length = 0; diagRefresh(); toast('Errori azzerati.', 2000); });
  $('#abClose').addEventListener('click',function(){ var d = $('#dlgAbout'); if(d.close) d.close(); else d.removeAttribute('open'); });
  $('#actClose').addEventListener('click',function(){ var d = $('#dlgAct'); if(d.close) d.close(); else d.removeAttribute('open'); });
  $('#logClose').addEventListener('click',function(){ var d = $('#dlgLog'); if(d.close) d.close(); else d.removeAttribute('open'); });
  $('#logEdit').addEventListener('click',function(e){ ui.logEdit = !ui.logEdit; e.currentTarget.setAttribute('aria-checked',String(ui.logEdit)); buildLog(); });
  if(window.matchMedia){ var mq = window.matchMedia('(prefers-color-scheme: dark)'); var cb = function(){ if(prefs.theme==='auto') applyTheme(); }; if(mq.addEventListener) mq.addEventListener('change',cb); }
  initWelcome(); initStart(); initRoadmap();
  setInterval(autoSaveTick, 60000);
  buildThemeCss(); applyTheme(); applyFont(); applyFontSize(); applyDensity(); applyGroupStyle(); applyItemScale(); applyShortcuts(); scRefreshLabels();
  render(); layoutTlCmds();
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ layoutTlCmds(); });
  layoutItemCmds();
  if(typeof ResizeObserver !== 'undefined'){
    new ResizeObserver(function(){ layoutItemCmds(); }).observe($('#pItems'));
    new ResizeObserver(function(){ layoutTlCmds(); }).observe($('#pTimeline'));
    var tlRaf = 0; new ResizeObserver(function(){ if(tlRaf) return; tlRaf = requestAnimationFrame(function(){ tlRaf = 0; renderTimeline(); }); }).observe($('#pTimeline'));
  }
  setInterval(renderStatus, 30000);
}

window.GanttApp = {
  core:{ aiParse:aiParse, opSetRigid:opSetRigid, rigidSet:rigidSet, rigidLagNow:rigidLagNow, buildExample:buildExample, expScale:expScale, opToVirtual:opToVirtual, opToReal:opToReal, todayDN:todayDN, virtOn:virtOn, VBASE:VBASE, parseDateText:parseDateText, criticalSet:criticalSet, devVal:devVal, calInvalidate:calInvalidate, toDN:toDN, fromDN:fromDN, isWork:isWork, nextWork:nextWork, prevWork:prevWork, addWork:addWork, startFromEnd:startFromEnd, workBetween:workBetween, easterDN:easterDN, holidaysIT:holidaysIT, parseDateText:parseDateText, fmtISO:fmtISO, finalize:finalize, retimeAll:retimeAll, setField:setField, cellText:cellText, canEdit:canEdit, parsePreds:parsePreds, predText:predText, opInsert:opInsert, opDelete:opDelete, opDuplicate:opDuplicate, opLevel:opLevel, opMove:opMove, opDrop:opDrop, dropRange:dropRange, opLock:opLock, opBarRange:opBarRange, opBarMove:opBarMove, tlExtent:tlExtent, isoWeek:isoWeek, mondayOf:mondayOf, opMergeAssignees:opMergeAssignees, topsOf:topsOf, blockEnd:blockEnd, findIdx:findIdx, diff:diff, applyChanges:applyChanges, prepareSave:prepareSave, normalizeLoaded:normalizeLoaded, nextRev:nextRev, baseName:baseName, revFileName:revFileName, newProject:newProject, newItem:newItem, loadText:loadText, PALETTE:PALETTE, opLink:opLink, opSplit:opSplit, opUnlink:opUnlink, opCover:opCover, assigneeReport:assigneeReport, opSaveBaseline:opSaveBaseline, baselineReport:baselineReport, snapBaseline:snapBaseline, wouldCycle:wouldCycle, applyDeps:applyDeps },
  get P(){ return P; }, hist:hist, ui:ui, commit:commit, undo:undo, redo:redo, addItem:addItem, deleteSelected:deleteSelected, render:render, MAX_UNDO:MAX_UNDO, renderItems:renderItems, renderTimeline:renderTimeline,
  act:{ expCanvas:expCanvas, expVecDoc:expVecDoc, expVecPlan:expVecPlan, expPrint:expPrint, expOpts:expOpts, expBuild:expBuild, expRun:expRun, tlFitAll:tlFitAll, loadExample:loadExample, openWelcome:openWelcome, closeWelcome:closeWelcome, pickColorFor:pickColorFor, openShortcuts:openShortcuts, openLog:openLog, setScale:setScale, setView:setView, tlGoToday:tlGoToday, openCalendar:openCalendar, openMarkers:openMarkers, openTlOpts:openTlOpts, openDatePicker:openDatePicker, pickDate:pickDate, saveFlow:saveFlow, layoutItemCmds:layoutItemCmds, layoutTlCmds:layoutTlCmds, deselectAll:deselectAll, tlEditLabel:tlEditLabel, startTitleEdit:startTitleEdit, insert:actInsert, del:actDelete, level:actLevel, move:actMove, dup:actDuplicate, lock:actLock, startEdit:startEdit, endEdit:endEdit, visRows:visRows }
};
init();
statsPing();
