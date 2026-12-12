/* ===================== Tastiera e uscita ===================== */
function moveActive(k, shift){
  var vr = visRows().map(function(i){ return P.items[i].uid; }), nc = navCols();
  if(!vr.length) return;
  var cur = ui.cell && vr.indexOf(ui.cell.uid) >= 0 ? ui.cell : null;
  if(!cur){ setActive(k === 'ArrowUp' ? vr[vr.length-1] : vr[0], 'name', 'single'); return; }
  var ri = vr.indexOf(cur.uid), ci = nc.indexOf(cur.col); if(ci < 0) ci = 0;
  if(k === 'ArrowLeft' || k === 'ArrowRight'){
    ci = k === 'ArrowLeft' ? Math.max(0, ci-1) : Math.min(nc.length-1, ci+1);
    ui.cell = { uid:cur.uid, col:nc[ci] }; ui.rowSel = false; refreshSel(); return;   /* le frecce orizzontali non cambiano l'elemento mostrato nei Dettagli */
  }
  ri = Math.max(0, Math.min(vr.length-1, ri + (k === 'ArrowDown' ? 1 : -1)));
  setActive(vr[ri], nc[ci], shift ? 'range' : 'single');
}
/* ===================== 0.7.1 · Registro dei comandi e scorciatoie personalizzabili ===================== */
var SC_DEFS = [
  { id:'undo', g:'Generale', label:'Annulla', def:'Ctrl+Z' },
  { id:'redo', g:'Generale', label:'Ripristina', def:'Ctrl+Y' },
  { id:'save', g:'Generale', label:'Sovrascrivi il file', def:'Ctrl+S' },
  { id:'edit', g:'Elenco', label:'Modifica la cella attiva', def:'F2' },
  { id:'insAbove', g:'Elenco', label:'Inserisci sopra', def:'Ctrl+Shift+Enter' },
  { id:'insBelow', g:'Elenco', label:'Inserisci sotto', def:'Ctrl+Enter' },
  { id:'insEnd', g:'Elenco', label:'Inserisci in fondo', def:'Alt+Enter' },
  { id:'indent', g:'Elenco', label:'Aumenta livello', def:'Alt+ArrowRight' },
  { id:'outdent', g:'Elenco', label:'Riduci livello', def:'Alt+ArrowLeft' },
  { id:'moveUp', g:'Elenco', label:'Sposta su', def:'Alt+ArrowUp' },
  { id:'moveDown', g:'Elenco', label:'Sposta giù', def:'Alt+ArrowDown' },
  { id:'delRows', g:'Elenco', label:'Elimina le righe selezionate', def:'Ctrl+Delete' },
  { id:'selAll', g:'Elenco', label:'Seleziona tutte le righe', def:'Ctrl+A' },
  { id:'dup', g:'Elenco', label:'Duplica', def:'Ctrl+D' },
  { id:'shiftL', g:'Timeline', label:'Sposta la selezione di un giorno lavorativo indietro', def:'Alt+Shift+ArrowLeft' },
  { id:'shiftR', g:'Timeline', label:'Sposta la selezione di un giorno lavorativo avanti', def:'Alt+Shift+ArrowRight' },
  { id:'lvl1', g:'Elenco', label:'Mostra i gruppi fino al livello 1', def:'Alt+Shift+1' },
  { id:'lvl2', g:'Elenco', label:'Mostra i gruppi fino al livello 2', def:'Alt+Shift+2' },
  { id:'lvl3', g:'Elenco', label:'Mostra i gruppi fino al livello 3', def:'Alt+Shift+3' },
  { id:'lvl4', g:'Elenco', label:'Mostra i gruppi fino al livello 4', def:'Alt+Shift+4' },
  { id:'lvl5', g:'Elenco', label:'Mostra i gruppi fino al livello 5', def:'Alt+Shift+5' },
  { id:'newBar', g:'Timeline', label:'Nuova barra da disegnare', def:'Alt+B' },
  { id:'cut', g:'Timeline', label:'Taglia la barra a metà', def:'Alt+T' },
  { id:'marker', g:'Timeline', label:'Nuovo marker (poi clic sul giorno)', def:'Alt+M' },
  { id:'period', g:'Timeline', label:'Nuovo periodo (due clic)', def:'Alt+P' }
];
var SC_FIXED = ['Ctrl+C','Ctrl+V','Ctrl+X','Ctrl+Shift+Z','Ctrl+Shift+Y'];
var SC_BROWSER = ['Ctrl+T','Ctrl+W','Ctrl+N','Ctrl+Shift+N','Ctrl+Shift+T','Ctrl+Shift+W','Ctrl+Tab','Ctrl+Shift+Tab','Ctrl+R','Ctrl+Shift+R','Ctrl+L','Ctrl+Q','Ctrl+P','Ctrl+F','Ctrl+O','Ctrl+H','Ctrl+J','Ctrl+K','Ctrl+E','Ctrl+U','Ctrl+G','Ctrl+Shift+I','Ctrl+Shift+J','Ctrl+Shift+C','Ctrl+Shift+Delete','Ctrl+PageUp','Ctrl+PageDown','Ctrl+0','Ctrl+1','Ctrl+2','Ctrl+3','Ctrl+4','Ctrl+5','Ctrl+6','Ctrl+7','Ctrl+8','Ctrl+9','Alt+F4','Alt+Home','Alt+Tab','Alt+Space','Alt+D','Alt+E','Alt+F','F1','F3','F5','F6','F7','F10','F11','F12'];
function comboOf(e){
  var k = e.key, c = e.code || '', key;
  if(!k || k === 'Control' || k === 'Shift' || k === 'Alt' || k === 'Meta' || k === 'AltGraph' || k === 'Dead') return '';
  if(/^Key[A-Z]$/.test(c)) key = c.charAt(3); else if(/^Digit\d$/.test(c)) key = c.charAt(5); else key = k.length === 1 ? k.toUpperCase() : k;
  if(key === ' ') key = 'Space';
  return (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + key;
}
function scCombo(id){ var s = prefs.sc && prefs.sc[id]; if(s) return s; for(var i = 0; i < SC_DEFS.length; i++) if(SC_DEFS[i].id === id) return SC_DEFS[i].def; return ''; }
function scMap(){ var m = {}; SC_DEFS.forEach(function(c){ m[scCombo(c.id)] = c.id; }); return m; }
var SC_NAMES = { ArrowLeft:'←', ArrowRight:'→', ArrowUp:'↑', ArrowDown:'↓', Enter:'Invio', Delete:'Canc', Space:'Spazio', Shift:'Maiusc', Escape:'Esc' };
function scLabel(combo){ return combo ? combo.split('+').map(function(p){ return SC_NAMES[p] || p; }).join('+') : ''; }
function scKeys(id){ return scLabel(scCombo(id)); }
function scValid(cmb, id){
  var parts = cmb.split('+'), key = parts[parts.length - 1], hasCA = parts.indexOf('Ctrl') >= 0 || parts.indexOf('Alt') >= 0;
  if(/^(Tab|Escape|Backspace|Delete|ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End|PageUp|PageDown|Space|Enter)$/.test(key) && !hasCA && cmb !== 'Shift+Enter') return 'Questo tasto da solo non può essere una scorciatoia: aggiungi Ctrl o Alt.';
  if(!hasCA && !/^F([1-9]|1[0-2])$/.test(key) && cmb !== 'Shift+Enter') return 'Serve almeno Ctrl o Alt (oppure un tasto funzione).';
  if(SC_FIXED.indexOf(cmb) >= 0) return 'Combinazione riservata alle funzioni di sistema (copia, incolla, taglia, ripristina).';
  var def = null; SC_DEFS.forEach(function(c){ if(c.id === id) def = c; });
  if(SC_BROWSER.indexOf(cmb) >= 0 && !(def && def.def === cmb)) return 'Combinazione riservata dal browser: non sarebbe intercettabile.';
  var other = null; SC_DEFS.forEach(function(c){ if(c.id !== id && scCombo(c.id) === cmb) other = c; });
  if(other) return 'Già assegnata a «' + other.label + '». Cambia prima quella.';
  return '';
}
function scSet(id, cmb){
  var def = ''; SC_DEFS.forEach(function(c){ if(c.id === id) def = c.def; });
  if(!prefs.sc || typeof prefs.sc !== 'object') prefs.sc = {};
  if(!cmb || cmb === def) delete prefs.sc[id]; else prefs.sc[id] = cmb;
  savePrefs(); scRefreshLabels();
}
function selectAllRows(){
  var vr = visRows().map(function(i){ return P.items[i].uid; }); if(!vr.length) return;
  ui.sel = vr; ui.anchor = vr[0]; ui.cell = { uid:vr[vr.length - 1], col:(ui.cell && ui.cell.col) || 'name' }; ui.rowSel = false; afterSelect();
}
function actShift(n){ var uids = ui.sel.slice(); if(!uids.length){ toast('Seleziona uno o più item da spostare.', 2500); return; } commit('Sposta selezione', function(p){ return opBarMoveMany(p, uids, n, true); }); }
var SC_RUN = {
  undo:function(){ undo(); }, redo:function(){ redo(); }, save:function(){ saveFlow(); },
  edit:function(){ if(ui.sel.length) startEdit(ui.cell ? ui.cell.uid : ui.sel[ui.sel.length - 1], ui.cell ? ui.cell.col : 'name'); },
  insAbove:function(){ actInsert('above'); }, insBelow:function(){ actInsert('below'); }, insEnd:function(){ actInsert('end'); },
  indent:function(){ actLevel(1); }, outdent:function(){ actLevel(-1); }, moveUp:function(){ actMove(-1); }, moveDown:function(){ actMove(1); },
  delRows:function(){ if(ui.sel.length) actDelete(); }, selAll:selectAllRows, dup:function(){ actDuplicate(); },
  shiftL:function(){ actShift(-1); }, shiftR:function(){ actShift(1); },
  lvl1:function(){ setShowLevel(1); }, lvl2:function(){ setShowLevel(2); }, lvl3:function(){ setShowLevel(3); }, lvl4:function(){ setShowLevel(4); }, lvl5:function(){ setShowLevel(5); },
  newBar:function(){ actNewBar(); }, cut:function(){ actSplit(); }, marker:function(){ placeStart('marker'); }, period:function(){ placeStart('period'); }
};
var SC_ANYFOCUS = { newBar:1, cut:1, marker:1, period:1, indent:1, outdent:1, moveUp:1, moveDown:1 };
function scRefreshLabels(){
  var b, k;
  ICMDS.forEach(function(c){ if(!c.kid) return; b = document.querySelector('#itemCmds [data-act="'+c.id+'"]'); if(b) b.setAttribute('data-keys', scKeys(c.kid)); });
  [['undo','undo'],['redo','redo'],['save','save']].forEach(function(p){ b = document.querySelector('[data-act="'+p[0]+'"]'); if(b) b.setAttribute('data-keys', scKeys(p[1])); });
  var a = $('#scItems'), t = $('#scTl'), d = $('#scDet');
  if(a) a.textContent = 'Invio o ' + scKeys('edit') + ': modifica · ' + scKeys('insAbove') + ': inserisce sopra · ' + scKeys('insBelow') + ': sotto · ' + scKeys('insEnd') + ': in fondo · ' + scKeys('moveUp') + ' / ' + scKeys('moveDown') + ': sposta · ' + scKeys('outdent') + ' / ' + scKeys('indent') + ': livello · Canc: svuota la cella · ' + scKeys('delRows') + ': elimina le righe · ' + scKeys('selAll') + ': seleziona tutto · ' + scKeys('dup') + ': duplica · ' + scKeys('undo') + ' / ' + scKeys('redo') + ': annulla e ripristina · ' + scKeys('save') + ': salva';
  if(t) t.textContent = 'Trascina la barra: sposta (con più barre selezionate le sposta tutte; Alt+Maiusc+←/→: un giorno lavorativo) · bordi: ridimensiona (Ctrl: simmetrico) · Ctrl+trascina in verticale: riordina · Maiusc: punti di collegamento · Alt+clic su una barra: taglia · Alt+trascina: selezione ad area · Alt+clic nell\'intestazione: marker · Alt+trascina nella fascia dei periodi: periodo · Alt+clic su un collegamento: elimina · Ctrl+rotella: zoom · tasto centrale: scorri · Esc: annulla';
  if(d) d.textContent = 'Invio o uscita dal campo: applica la modifica · ' + scKeys('undo') + ': annulla · le regole dei lucchetti sono quelle dell\'elenco';
}
function openShortcuts(){
  var d = $('#dlgSc'), body = $('#scBody'), foot = $('#scFoot'); if(!d || !body) return;
  var msg = h('div',{ class:'xinfo scmsg', role:'status' }), tab = h('div',{ class:'sctab' });
  ui.scRec = null;
  function draw(){
    tab.textContent = ''; var g = null;
    SC_DEFS.forEach(function(c){
      if(c.g !== g){ g = c.g; tab.appendChild(h('div',{ class:'scg', text:g })); }
      var cur = scCombo(c.id), rec = ui.scRec === c.id;
      var kb = h('button',{ class:'btn sckey' + (rec ? ' rec' : ''), type:'button', 'data-sc':c.id, text:rec ? 'Premi la combinazione…' : scLabel(cur) });
      kb.addEventListener('click',function(){ ui.scRec = rec ? null : c.id; msg.textContent = ''; draw(); });
      var rs = h('button',{ class:'btn mini', type:'button', 'data-scr':c.id, text:'Ripristina', disabled:cur === c.def });
      rs.addEventListener('click',function(){ var e2 = null; SC_DEFS.forEach(function(o){ if(o.id !== c.id && scCombo(o.id) === c.def) e2 = o; }); if(e2){ msg.textContent = 'La combinazione predefinita è ora usata da «' + e2.label + '».'; return; } scSet(c.id, c.def); msg.textContent = ''; draw(); });
      tab.appendChild(h('div',{ class:'scrow' }, h('span',{ text:c.label }), kb, rs));
    });
  }
  ui.scRecCb = function(e){
    if(!ui.scRec) return;
    if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); ui.scRec = null; draw(); return; }
    var cmb = comboOf(e); if(!cmb) return;
    e.preventDefault(); e.stopPropagation();
    var err = scValid(cmb, ui.scRec);
    if(err){ msg.textContent = err; return; }
    scSet(ui.scRec, cmb); ui.scRec = null; msg.textContent = ''; draw();
  };
  body.textContent = '';
  body.appendChild(h('div',{ class:'note', text:'Clic sulla combinazione e poi premi i nuovi tasti. Servono Ctrl o Alt (o un tasto funzione); le combinazioni riservate dal browser o già in uso sono rifiutate. I gesti con il mouse (Alt, Maiusc, Ctrl sulla timeline) sono fissi. Le preferenze restano in questo browser.' }));
  body.appendChild(tab); body.appendChild(msg); draw();
  foot.textContent = '';
  foot.appendChild(h('button',{ class:'btn', type:'button', id:'scResetAll', text:'Ripristina tutte', onclick:function(){ prefs.sc = {}; savePrefs(); scRefreshLabels(); msg.textContent = ''; ui.scRec = null; draw(); } }));
  foot.appendChild(h('button',{ class:'btn primary', type:'button', id:'scClose', text:'Chiudi', onclick:function(){ if(d.close) d.close(); else d.removeAttribute('open'); } }));
  d.onclose = function(){ ui.scRec = null; };
  if(d.showModal) d.showModal(); else d.setAttribute('open','');
}
document.addEventListener('keydown',function(e){ if(ui.scRec && ui.scRecCb) ui.scRecCb(e); }, true);

document.addEventListener('keydown',function(e){
  var mod = e.ctrlKey || e.metaKey, k = e.key, t = e.target, tag = t && t.tagName;
  var typing = t && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable);
  if(e.altKey && !mod && (k === 'ArrowLeft' || k === 'ArrowRight')) e.preventDefault();   /* Alt+frecce: niente navigazione del browser */
  if(k === 'Escape'){ if(ui.place){ placeEnd(); return; } if(popEl){ closePop(); return; } if(!typing && !e.defaultPrevented && !document.querySelector('dialog[open]')) deselectAll(); return; }   /* Esc = clic sull'area vuota */
  var cmb = comboOf(e), id = cmb ? scMap()[cmb] : null;
  if(id === 'save'){ e.preventDefault(); SC_RUN.save(); return; }
  if(typing) return;
  if(document.querySelector('dialog[open]')) return;
  if(id === 'undo'){ e.preventDefault(); undo(); return; }
  if(id === 'redo' || cmb === 'Ctrl+Shift+Z'){ e.preventDefault(); redo(); return; }
  if(id && SC_ANYFOCUS[id]){ e.preventDefault(); SC_RUN[id](); return; }
  if(tag === 'BUTTON' || tag === 'A') return;
  if(k.length === 1 && k !== ' ' && !mod && !e.altKey && ui.sel.length === 1 && ui.cell && itemByUid(ui.cell.uid)){
    var ti = findIdx(P, ui.cell.uid);
    if(ti >= 0 && !colHidden(ui.cell.col) && canEdit(P, ti, ui.cell.col)){ e.preventDefault(); startEdit(ui.cell.uid, ui.cell.col, { replace:k }); }
    return;
  }
  if(id && SC_RUN[id]){ e.preventDefault(); SC_RUN[id](); return; }
  if(k === 'Delete'){ if(!mod && !e.altKey && ui.sel.length){ e.preventDefault(); actCanc(); } return; }
  if(k === 'Enter'){
    if(!mod && !e.altKey && !e.shiftKey && ui.sel.length){ e.preventDefault(); startEdit(ui.cell ? ui.cell.uid : ui.sel[ui.sel.length-1], ui.cell ? ui.cell.col : 'name'); }
    return;
  }
  if(k === 'ArrowDown' || k === 'ArrowUp' || k === 'ArrowLeft' || k === 'ArrowRight'){
    if(mod || e.altKey) return;
    e.preventDefault(); moveActive(k, e.shiftKey);
  }
});
document.addEventListener('contextmenu',function(e){
  var t = e.target;
  if(t && t.closest && t.closest('input:not([type="range"]):not([type="checkbox"]):not([type="radio"]),textarea,[contenteditable="true"]')) return;
  e.preventDefault();
});
window.addEventListener('beforeunload',function(e){ if(ui.dirty){ e.preventDefault(); e.returnValue = ''; return ''; } });
window.addEventListener('dragover',function(e){ e.preventDefault(); });
window.addEventListener('drop',function(e){
  e.preventDefault();
  var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if(f && confirmDiscard('il progetto attuale verrà sostituito dal file trascinato')) f.text().then(function(t){ loadText(t,null,f.name); });
});

