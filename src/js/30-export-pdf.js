/* ===================== 0.9.0 · PDF vettoriale =====================
   Il documento è composto da pagine HTML che contengono lo stesso SVG dell'anteprima (foreignObject incluso) e viene stampato dal motore
   del browser: testo selezionabile, forme vettoriali, font reali incorporati. Con fit «alla larghezza» e «una pagina per fase» le pagine
   si interrompono alle righe e l'intestazione della timeline viene ripetuta. */
function expVecPlan(o, b){
  var SZ = { a4:[595.28, 841.89], a3:[841.89, 1190.55] }, chart = o.paper === 'chart', sz = SZ[o.paper] || SZ.a4, m = chart ? 0 : 24;
  var land = o.orient === 'land' || (o.orient !== 'port' && b.w >= b.h), pw0 = land ? sz[1] : sz[0], ph0 = land ? sz[0] : sz[1];
  var single = o.layout === 'perphase', meta = b.meta, pages = [], f0, k;
  function pg(f, wins){
    var hh = 0; wins.forEach(function(w){ hh += w[1] - w[0]; });
    if(chart){ var fc = Math.min(0.75, 14400 / Math.max(b.w, hh)); return { pw:b.w * fc, ph:hh * fc, f:fc, ox:0, oy:0, wins:wins }; }   /* la pagina ha le dimensioni del grafico (limite dei lettori PDF: 14.400 pt per lato) */
    return { pw:pw0, ph:ph0, f:f, ox:(pw0 - b.w * f) / 2, oy:m, wins:wins };
  }
  var aw = pw0 - 2 * m, ah = ph0 - 2 * m;
  if(!single && (chart || o.fit !== 'width')) return { pages:[pg(Math.min(aw / b.w, ah / b.h), [[0, b.h]])] };
  f0 = aw / b.w;
  if(meta && meta.rows && meta.rows.length){
    var top = meta.top, rowH = meta.rowH, n = meta.rows.length, starts = [], it, i;
    if(single){
      for(k = 0; k < n; k++){ i = findIdx(P, meta.rows[k]); it = P.items[i]; if(k === 0 || (it && it.level === 1 && it.type === 'group')) starts.push(k); }
      if(starts.length < 2) return { error:'Non ci sono fasi: servono almeno due gruppi di livello 1.' };
    } else {
      var per = Math.max(1, Math.floor((ah / f0 - top) / rowH)); for(k = 0; k < n; k += per) starts.push(k);
    }
    starts.forEach(function(a, q){
      var last = q + 1 === starts.length, e = last ? n : starts[q + 1], y0 = Math.round(top + a * rowH), y1 = last ? b.h : Math.round(top + e * rowH), hh = top + (y1 - y0);
      pages.push(pg(single ? Math.min(f0, ah / hh) : f0, top > 0 && a > 0 ? [[0, top], [y0, y1]] : [[0, y1]]));
    });
    return { pages:pages };
  }
  var sl = Math.max(1, Math.floor(ah / f0)), y;
  for(y = 0; y < b.h; y += sl) pages.push(pg(f0, [[y, Math.min(b.h, y + sl)]]));
  return { pages:pages };
}
function expVecDoc(o, b){
  var pl = expVecPlan(o, b); if(pl.error) return pl;
  var mt = /^<svg\b[^>]*>/.exec(b.svg); if(!mt) return { error:'Documento di esportazione non valido.' };
  var attrs = mt[0].slice(4, -1).replace(/\s(width|height|viewBox)="[^"]*"/g, ''), inner = b.svg.slice(mt[0].length, b.svg.lastIndexOf('</svg>')), css = '';
  inner = inner.replace(/<style>[\s\S]*?<\/style>/, function(x){ css = x; return ''; });   /* il foglio di stile è uno solo, nell'intestazione */
  var sizes = {}, names = [], body = [];
  pl.pages.forEach(function(p, i){
    var key = p.pw.toFixed(2) + 'x' + p.ph.toFixed(2); if(!(key in sizes)){ sizes[key] = 'p' + names.length; names.push('@page ' + sizes[key] + '{size:' + p.pw.toFixed(2) + 'pt ' + p.ph.toFixed(2) + 'pt;margin:0}'); }
    var w = (b.w * p.f).toFixed(2) + 'pt', svgs = p.wins.map(function(win){
      return '<svg' + attrs + ' width="' + w + '" height="' + ((win[1] - win[0]) * p.f).toFixed(2) + 'pt" viewBox="0 ' + win[0] + ' ' + b.w + ' ' + (win[1] - win[0]) + '" style="display:block;overflow:hidden;fill:none;stroke:none">' + inner + '</svg>';
    }).join('');
    body.push('<section class="vpg" style="page:' + sizes[key] + ';width:' + p.pw.toFixed(2) + 'pt;height:' + (p.ph - 1).toFixed(2) + 'pt"><div class="vin" style="left:' + p.ox.toFixed(2) + 'pt;top:' + p.oy.toFixed(2) + 'pt">' + svgs + '</div></section>');
  });
  var title = String(P.project.title || 'Progetto').replace(/[<&]/g, ' ');
  var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + title + '</title>' + css + '<style>' + names.join('') +
    'html,body{margin:0!important;padding:0!important;height:auto!important;overflow:visible!important;background:#fff!important;display:block!important}' +
    '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    '.vpg{position:relative!important;display:block!important;overflow:hidden!important;break-after:page;page-break-after:always;break-inside:avoid;margin:0!important;padding:0!important;background:#fff}' +
    '.vpg:last-child{break-after:auto;page-break-after:auto}.vin{position:absolute!important}</style></head><body>' + body.join('') + '</body></html>';
  return { html:html, pages:pl.pages.length };
}
function expPrint(html, title){
  return new Promise(function(res, rej){
    var fr = document.createElement('iframe'), old = document.title, done = false, written = false, started = false;   /* il «load» dell'iframe vuoto e quello del documento scritto non devono avviare due stampe */
    fr.setAttribute('aria-hidden', 'true'); fr.setAttribute('tabindex', '-1'); fr.setAttribute('data-exp-print', '1');
    fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
    function fin(){ if(done) return; done = true; document.title = old; setTimeout(function(){ if(fr.parentNode) fr.parentNode.removeChild(fr); }, 1500); res(); }
    fr.onload = function(){
      var w = fr.contentWindow; if(!w || done || !written || started) return;
      started = true;
      try{
        w.onafterprint = fin; document.title = title;
        var go = function(){ try{ w.focus(); w.print(); }catch(e1){ if(!done){ done = true; document.title = old; rej(e1); } return; } setTimeout(fin, 1200); };
        if(w.document.fonts && w.document.fonts.ready) w.document.fonts.ready.then(function(){ setTimeout(go, 150); }); else setTimeout(go, 400);
      }catch(e2){ done = true; document.title = old; rej(e2); }
    };
    document.body.appendChild(fr);
    var d = fr.contentDocument; d.open(); d.write(html); written = true; d.close();
  });
}
async function expRun(o, mode, bIn){
  if(mode === 'copy'){
    /* la scrittura negli appunti va avviata subito, nel gesto dell'utente: l'immagine è una promessa che si risolve a rendering concluso */
    if(!(navigator.clipboard && window.ClipboardItem && navigator.clipboard.write)) throw new Error('Il browser non consente la copia di immagini da questo contesto: usa l\'esportazione in PNG.');
    var cr = null, pBlob = expCanvas(o, bIn).then(function(rr){ cr = rr; return canvasBlob(rr.canvas, 'image/png'); });
    pBlob.catch(function(){});
    try{ await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': pBlob })]); }
    catch(ce){
      var cb = await pBlob;   /* se è fallito il rendering, l'errore risale qui */
      downloadBlob(cb, expFileName('png', o));
      return { note:cr.note, kind:'copyfail', size:cb.size, w:cr.canvas.width, h:cr.canvas.height };
    }
    var cbl = await pBlob;
    return { note:cr.note, kind:'copy', size:cbl.size, w:cr.canvas.width, h:cr.canvas.height };
  }
  if(o.fmt === 'svg'){
    var sb = bIn || expBuild(o); if(!sb) throw new Error('Non ci sono item da esportare.'); if(sb.error) throw new Error(sb.error);
    var sbl = new Blob([sb.svg], { type:'image/svg+xml;charset=utf-8' }); downloadBlob(sbl, expFileName('svg', o));
    return { note:'', kind:'svg', size:sbl.size, w:sb.w, h:sb.h };
  }
  if(o.fmt === 'xlsx'){ var xb = buildXlsx(P); downloadBlob(xb, expFileName('xlsx')); return { note:'', kind:'xlsx', size:xb.size, w:P.items.length, h:0, rows:true }; }
  if(o.fmt === 'pdfv'){
    var vb = bIn || expBuild(o); if(!vb) throw new Error('Non ci sono item da esportare.'); if(vb.error) throw new Error(vb.error);
    var vd = expVecDoc(o, vb); if(vd.error) throw new Error(vd.error);
    await expPrint(vd.html, expFileName('pdf', o).replace(/\.pdf$/, ''));
    return { note:'', kind:'pdfv', size:0, w:vb.w, h:vb.h, pages:vd.pages };
  }
  var r = await expCanvas(o, bIn), blob;
  if(o.fmt === 'pdf' && mode !== 'copy'){
    var cs = r.canvas;
    if(o.layout === 'perphase'){ var ph = expPhasePages(r); if(ph.error) throw new Error(ph.error); cs = ph.pages; }
    blob = expPdf(cs, o); downloadBlob(blob, expFileName('pdf', o));
    return { note:r.note, kind:'pdf', size:blob.size, w:r.canvas.width, h:r.canvas.height, pages:blob.pageCount };
  }
  var jpg = o.fmt === 'jpg'; blob = await canvasBlob(r.canvas, jpg ? 'image/jpeg' : 'image/png', 0.92);
  downloadBlob(blob, expFileName(jpg ? 'jpg' : 'png', o));
  return { note:r.note, kind:jpg ? 'jpg' : 'png', size:blob.size, w:r.canvas.width, h:r.canvas.height };
}
function expPages(o, b){
  if(o.fmt === 'pdfv'){ var vp = expVecPlan(o, b); return vp.pages ? vp.pages.length : 1; }
  if(o.fmt !== 'pdf') return 0;
  if(o.paper === 'chart' && o.layout !== 'perphase') return 1;
  var SZ = { a4:[595.28, 841.89], a3:[841.89, 1190.55] }, sz = SZ[o.paper] || SZ.a4, land = o.orient === 'land' || (o.orient !== 'port' && b.w >= b.h), aw = (land ? sz[1] : sz[0]) - 48, ah = (land ? sz[0] : sz[1]) - 48;
  if(o.layout === 'perphase'){ var n = 0, k, it; if(b.meta) b.meta.rows.forEach(function(u, q){ it = P.items[findIdx(P, u)]; if(q === 0 || (it && it.level === 1 && it.type === 'group')) n++; }); return Math.max(1, n); }
  if(o.fit === 'width'){ var f = aw / b.w; return Math.max(1, Math.ceil(b.h * f / ah - 0.0001)); }
  return 1;
}
function expProfSnapshot(o){ var q = {}, k; for(k in EXPD){ if(k === 'from' || k === 'to' || k === 'titleText') continue; q[k] = clone(o[k]); } return q; }
function openExport(){
  var d = $('#dlgExp'), o = expOpts(), body = $('#expBody'); if(!d || !body) return;
  var curProf = '', prevTok = 0, prevTimer = null, lastB = null;
  var cpy = h('button',{ type:'button', class:'btn', id:'expCopy', text:'Copia come immagine' }), go = h('button',{ type:'button', class:'btn primary', id:'expGo', text:'Esporta' }), cl = h('button',{ type:'button', class:'btn', id:'expCancel', text:'Chiudi', onclick:function(){ d.close(); } });
  var pr = h('div',{ class:'xprog' }), msg = h('div',{ class:'xmsg', role:'alert' });
  var S = {};   /* riferimenti agli elementi ricostruiti a ogni build() */
  function row(lab, ctl){ var r = h('div',{ class:'xrow' }, h('span',{ class:'xl', text:lab }), ctl); return r; }
  function seg(key, opts, after){
    var box = h('div',{ class:'xseg' });
    opts.forEach(function(op){
      box.appendChild(h('button',{ type:'button', class:'xsegb'+(String(o[key]) === String(op[0]) ? ' on' : ''), 'data-v':op[0], text:op[1], onclick:function(){ o[key] = op[0]; box.querySelectorAll('.xsegb').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-v') === String(op[0])); }); if(after) after(); refresh(); } }));
    });
    return box;
  }
  function chk(key, lab){ var i = h('input',{ type:'checkbox' }); i.checked = !!o[key]; i.addEventListener('change', function(){ o[key] = i.checked; refresh(); }); return h('label',{ class:'xchk' }, i, h('span',{ text:lab })); }
  function head(t){ return h('div',{ class:'xh', text:t }); }
  function sec(t){ var s = h('div',{ class:'xsec' }); s.appendChild(head(t)); return s; }
  function blk(n, t, sub){ var b = h('div',{ class:'xblk' }); b.appendChild(h('div',{ class:'xbh' }, h('span',{ class:'xbn', text:String(n) }), h('span',{ class:'xbt', text:t }), sub ? h('small',{ text:sub }) : null)); return b; }
  function build(){
    body.textContent = ''; S = {};
    var wrap = h('div',{ class:'expwrap' }), L = h('div',{ class:'expl' }), R = h('div',{ class:'expr' });
    /* viste predefinite */
    var profSel = h('select',{ id:'expProf', class:'selbox', 'aria-label':'Vista predefinita' }), pl = expProfiles(), grp1 = h('optgroup',{ label:'Predefinite' }), grp2 = h('optgroup',{ label:'Salvate nel progetto' });
    profSel.appendChild(h('option',{ value:'', text:'Impostazioni correnti' }));
    pl.forEach(function(q){ var op = h('option',{ value:q.id, text:q.name }); (q.builtin ? grp1 : grp2).appendChild(op); });
    profSel.appendChild(grp1); if(grp2.children.length) profSel.appendChild(grp2);
    profSel.value = curProf;
    profSel.addEventListener('change', function(){
      var id = profSel.value, q = pl.filter(function(x){ return x.id === id; })[0]; curProf = id; if(!q){ refresh(); return; }
      var keep = { titleText:o.titleText, from:o.from, to:o.to, period:o.period }; expApplyProfile(o, q.o); o.titleText = keep.titleText; o.from = keep.from; o.to = keep.to; o.period = keep.period; build(); refresh();
    });
    var pdel = h('button',{ type:'button', class:'btn sm', id:'expProfDel', text:'Elimina', title:'Elimina la vista salvata selezionata', onclick:function(){
      var q = pl.filter(function(x){ return x.id === curProf && !x.builtin; })[0]; if(!q) return;
      commit('Elimina vista di esportazione', function(p){ p.exportProfiles = (p.exportProfiles || []).filter(function(x){ return x.uid !== q.id; }); }); curProf = ''; build(); refresh();
    } });
    var nameIn = h('input',{ type:'text', class:'numin', id:'expProfName', style:'flex:1;min-width:0', placeholder:'Nome della vista', maxlength:'60', 'aria-label':'Nome della vista' });
    var saveRow = h('div',{ class:'xrow xsave', style:'display:none' }, nameIn, h('button',{ type:'button', class:'btn sm primary', id:'expProfOk', text:'Salva', onclick:function(){
      var nm = nameIn.value.trim(); if(!nm){ nameIn.focus(); return; }
      var snap = expProfSnapshot(o), id = uid();
      commit('Salva vista di esportazione', function(p){ if(!Array.isArray(p.exportProfiles)) p.exportProfiles = []; p.exportProfiles.push({ uid:id, name:nm, o:snap }); });
      curProf = id; build(); refresh();
    } }));
    var psave = h('button',{ type:'button', class:'btn sm', id:'expProfSave', text:'Salva vista…', onclick:function(){ saveRow.style.display = saveRow.style.display === 'none' ? '' : 'none'; if(saveRow.style.display === '') nameIn.focus(); } });
    var isSaved = pl.some(function(x){ return x.id === curProf && !x.builtin; }); if(!isSaved) pdel.style.display = 'none';
    S.b1 = blk(1, 'Cosa esportare', 'vista e layout'); S.b2 = blk(2, 'Area e contenuto', 'quali date e quali elementi'); S.b3 = blk(3, 'Formato e uscita', 'tipo di file e qualità');
    L.appendChild(S.b1); L.appendChild(S.b2); L.appendChild(S.b3);
    S.b1.appendChild(h('div',{ class:'xrow xprof' }, profSel, psave, pdel)); S.b1.appendChild(saveRow);
    /* layout */
    var tilesBox = h('div',{ class:'xlay' }), ldesc = h('div',{ class:'xinfo' });
    LAYOUTS.forEach(function(Ly){
      var b = h('button',{ type:'button', class:'xlayb', 'data-v':Ly[0], 'aria-label':Ly[1], onclick:function(){ o.layout = Ly[0]; refresh(); } });
      var ic = h('span',{ class:'xlayi' }); ic.innerHTML = '<svg viewBox="0 0 64 30" width="64" height="30" fill="currentColor" aria-hidden="true">' + Ly[3] + '</svg>';
      b.appendChild(ic); b.appendChild(h('span',{ text:Ly[1] })); tilesBox.appendChild(b);
    });
    S.rLay = h('div',{ class:'xlaybox' }, tilesBox, ldesc); S.ldesc = ldesc; S.tiles = tilesBox; S.b1.appendChild(S.rLay);
    /* intestazione */
    var ttIn = h('input',{ type:'text', class:'numin', id:'expTitle', style:'flex:1;min-width:0', placeholder:P.project.title || 'Titolo', 'aria-label':'Testo del titolo', maxlength:'120' });
    ttIn.value = o.titleText || ''; ttIn.addEventListener('input', function(){ o.titleText = ttIn.value; schedPrev(); }); ttIn.addEventListener('change', function(){ o.titleText = ttIn.value; refresh(); });
    S.sHdr = sec('Intestazione');
    S.sHdr.appendChild(h('div',{ class:'xchks xcols2' }, chk('title', 'Intestazione con titolo'), chk('hdrRev', 'Revisione'), chk('hdrDate', 'Data di esportazione')));
    S.rTT = row('Titolo', ttIn); S.sHdr.appendChild(S.rTT); S.sHdr.classList.add('xs2');
    /* elenco */
    S.sItems = sec('Elenco degli item');
    S.chItems = chk('items', 'Includi l\'elenco'); S.sItems.appendChild(S.chItems);
    var vcMain = COLS.filter(function(c){ return c.id !== 'name' && !c.adv; }), vcAdv = COLS.filter(function(c){ return c.adv; });
    var chips = h('div',{ class:'xchipsbox' }), chM = h('div',{ class:'xchips' }), chA = h('div',{ class:'xchips' }), tgA = h('button',{ type:'button', class:'xadvtg', 'data-act':'xadv' });
    var advOpen = Array.isArray(o.cols) && vcAdv.some(function(c){ return o.cols.indexOf(c.id) >= 0; });
    chips.appendChild(chM); chips.appendChild(tgA); chips.appendChild(chA);
    function colMode(){ return Array.isArray(o.cols) ? 'sel' : 'all'; }
    function chipEl(c){
      var on = o.cols.indexOf(c.id) >= 0;
      return h('button',{ type:'button', class:'xchip' + (on ? ' on' : ''), 'data-c':c.id, 'aria-pressed':on ? 'true' : 'false', 'data-tip':c.tip, text:c.label, onclick:function(){
        var ix = o.cols.indexOf(c.id); if(ix >= 0) o.cols.splice(ix, 1); else o.cols.push(c.id); drawChips(); refresh();
      } });
    }
    function drawChips(){
      if(colMode() === 'all'){ chips.style.display = 'none'; return; } chips.style.display = '';
      chM.textContent = ''; chA.textContent = '';
      chM.appendChild(h('button',{ type:'button', class:'xchip on locked', 'data-c':'name', 'aria-pressed':'true', 'aria-disabled':'true', 'data-tip':'Il nome è sempre presente', text:'Nome' }));
      vcMain.forEach(function(c){ chM.appendChild(chipEl(c)); });
      vcAdv.forEach(function(c){ chA.appendChild(chipEl(c)); });
      var n = vcAdv.filter(function(c){ return o.cols.indexOf(c.id) >= 0; }).length;
      tgA.textContent = (advOpen ? '▾ ' : '▸ ') + 'Colonne avanzate' + (n ? ' (' + n + ' attive)' : ''); tgA.setAttribute('aria-expanded', String(advOpen)); chA.style.display = advOpen ? '' : 'none';
    }
    tgA.addEventListener('click', function(){ advOpen = !advOpen; drawChips(); });
    S.rCols = row('Colonne', seg('colmode', [['all', 'Come a schermo'], ['sel', 'Scegli']], null));
    S.rCols.querySelectorAll('.xsegb').forEach(function(bt){
      bt.onclick = function(){
        var v = bt.getAttribute('data-v'); if(v === 'all') o.cols = null; else o.cols = visCols().filter(function(c){ return c.id !== 'name'; }).map(function(c){ return c.id; });
        advOpen = Array.isArray(o.cols) && vcAdv.some(function(c){ return o.cols.indexOf(c.id) >= 0; });
        S.rCols.querySelectorAll('.xsegb').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-v') === v); }); drawChips(); refresh();
      };
      bt.classList.toggle('on', bt.getAttribute('data-v') === colMode());
    });
    S.sItems.appendChild(S.rCols); S.sItems.appendChild(chips); S.chips = chips; drawChips();
    S.sItems.appendChild(h('div',{ class:'xinfo', text:'Tutte le colonne sono selezionabili, anche quelle nascoste a schermo. «Come a schermo» riproduce quelle visibili.' }));
    S.sItems.classList.add('xs2');
    /* timeline */
    var from = h('input',{ type:'text', class:'numin', id:'expFrom', placeholder:'da', 'aria-label':'Data iniziale' }), to = h('input',{ type:'text', class:'numin', id:'expTo', placeholder:'a', 'aria-label':'Data finale' });
    from.value = o.from || ''; to.value = o.to || '';
    function dchg(){ o.from = from.value; o.to = to.value; schedPrev(); }
    from.addEventListener('input', dchg); to.addEventListener('input', dchg); from.addEventListener('change', function(){ dchg(); refresh(); }); to.addEventListener('change', function(){ dchg(); refresh(); });
    S.dr = h('div',{ class:'xrow xdates' }, h('span',{ class:'xl', text:'Intervallo' }), dateBox(from), h('span',{ class:'xsep', text:'–' }), dateBox(to));
    S.sArea = sec('Area temporale'); S.sTl = sec('Contenuto della timeline');
    S.rArea = row('Area', seg('area', [['all', 'Tutta'], ['active', 'Inizio–fine lavori'], ['period', 'Periodo'], ['custom', 'Intervallo']]));
    var pSel = h('select',{ id:'expPer', class:'selbox', 'aria-label':'Periodo da esportare', style:'flex:1;min-width:0' });
    (P.periods || []).forEach(function(q){ pSel.appendChild(h('option',{ value:q.uid, text:(q.name || 'Periodo senza nome') + (q.start ? ' (' + fmtISOshort(q.start) + (q.end ? ' – ' + fmtISOshort(q.end) : '') + ')' : '') })); });
    if(!(P.periods || []).length) pSel.appendChild(h('option',{ value:'', text:'Nessun periodo nel progetto' }));
    if(!o.period || !(P.periods || []).some(function(q){ return q.uid === o.period; })) o.period = (P.periods || []).length ? P.periods[0].uid : '';
    pSel.value = o.period;
    pSel.addEventListener('change', function(){ o.period = pSel.value; refresh(); });
    S.rPer = row('Periodo', pSel);
    S.sArea.appendChild(S.rArea); S.sArea.appendChild(S.rPer); S.sArea.appendChild(S.dr);
    S.sArea.appendChild(h('div',{ class:'xinfo', text:'L\'esportazione parte sempre dal lunedì e termina alla domenica della settimana.' }));
    S.lay = h('div',{ class:'xchks xcols2' }, chk('lCal', 'Calendario (festivi, non lavorativi)'), chk('lMk', 'Marker'), chk('lPer', 'Periodi'), chk('lDep', 'Collegamenti'));
    S.chToday = chk('today', 'Giorno di oggi (linea ed evidenziazione)'); S.lay.appendChild(S.chToday);
    S.sTl.appendChild(S.lay);
    S.rSize = row('Dimensione', seg('size', [['slide', 'Slide 16:9'], ['a4', 'A4 orizz.'], ['a3', 'A3 orizz.'], ['auto', 'In base al contenuto']]));
    S.rLev = row('Livelli', seg('levels', [['all', 'Tutti'], ['1', '1'], ['2', '1–2'], ['3', '1–3'], ['4', '1–4']]));
    S.sLay = sec('Impaginazione'); S.sLay.appendChild(S.rSize); S.sLay.appendChild(S.rLev);
    [S.sArea, S.sHdr, S.sItems, S.sTl, S.sLay].forEach(function(x){ S.b2.appendChild(x); });
    S.rTheme = row('Colori', seg('theme', [['screen', 'Come a schermo'], ['light', 'Chiari (stampa)']]));
    /* risoluzione */
    var pxIn = h('input',{ type:'number', class:'numin', id:'expPx', min:'400', max:'15000', step:'100', style:'width:92px', 'aria-label':'Larghezza in pixel' }); pxIn.value = o.px;
    pxIn.addEventListener('change', function(){ var v = Math.max(400, Math.min(15000, Math.round(+pxIn.value) || 3000)); o.px = v; pxIn.value = v; S.pxSeg.querySelectorAll('.xsegb').forEach(function(x){ x.classList.toggle('on', +x.getAttribute('data-v') === v); }); refresh(); });
    S.pxSeg = seg('px', [[1600, '1600'], [3000, '3000'], [4500, '4500'], [6000, '6000']], function(){ pxIn.value = o.px; });
    S.sRes = h('div',{ class:'xsec xs3' }); S.sRes.appendChild(row('Formato', seg('fmt', [['png', 'PNG'], ['jpg', 'JPEG'], ['svg', 'SVG'], ['pdfv', 'PDF vettoriale'], ['pdf', 'PDF immagine'], ['xlsx', 'Excel']])));
    S.chTransp = chk('transp', 'Sfondo trasparente (senza colore di fondo, righe alternate e griglia)'); S.sRes.appendChild(S.chTransp);
    S.trNote = h('div',{ class:'xinfo', text:'Con lo sfondo trasparente scegli i colori in base al documento di destinazione: «Chiari» per fondi chiari, «Come a schermo» per fondi scuri. Il JPEG non supporta la trasparenza.' }); S.sRes.appendChild(S.trNote);
    S.sRes.appendChild(S.rTheme);
    S.imgBox = h('div',{ class:'ximg' }); S.imgBox.appendChild(row('Larghezza (px)', h('div',{ class:'xrowin' }, S.pxSeg, pxIn)));
    S.pdfBox = h('div',{ class:'xpdf' });
    S.pdfBox.appendChild(row('Carta', seg('paper', [['a4', 'A4'], ['a3', 'A3'], ['chart', 'Adatta al grafico']])));
    S.pdfBox.appendChild(row('Orientamento', seg('orient', [['auto', 'Automatico'], ['land', 'Orizzontale'], ['port', 'Verticale']])));
    S.pdfBox.appendChild(row('Adattamento', seg('fit', [['page', 'A una pagina'], ['width', 'Alla larghezza, più pagine']])));
    S.dpiRow = row('Risoluzione', seg('dpi', [[96, '96 dpi'], [150, '150 dpi'], [200, '200 dpi'], [300, '300 dpi'], [450, '450 dpi']])); S.pdfBox.appendChild(S.dpiRow);
    S.vecNote = h('div',{ class:'xinfo', id:'expVecNote', text:'Il PDF vettoriale usa la stampa del browser: nella finestra che si apre scegli come destinazione «Salva come PDF» (le intestazioni e i piè di pagina del browser non compaiono). Testo selezionabile, font reali, nessuna perdita di nitidezza. Il «PDF immagine» è più rapido ma non è scalabile.' }); S.pdfBox.appendChild(S.vecNote);
    S.sRes.appendChild(S.imgBox); S.sRes.appendChild(S.pdfBox);
    S.xlNote = h('div',{ class:'xinfo', text:'Il file Excel contiene la tabella di tutti i campi modificabili (non quelli calcolati), un calendario con barre semplificate come ausilio visivo e i fogli Guida ed Elenchi con le tendine. Solo i dati della tabella contano alla reimportazione (Importa da Excel crea un nuovo progetto, con anteprima degli errori).' });
    S.sRes.appendChild(S.xlNote); S.b3.appendChild(S.sRes);
    /* anteprima */
    S.prevBox = h('div',{ class:'xprev', id:'expPrev', 'aria-label':'Anteprima' }); S.prevMsg = h('div',{ class:'xprevmsg', text:'' });
    S.info = h('div',{ class:'xinfo', role:'status', id:'expInfo' });
    cpy.classList.add('xcopy'); cpy.textContent = ''; cpy.appendChild(icon('copy')); cpy.appendChild(h('span',{ text:'Copia come immagine' }));
    R.appendChild(h('div',{ class:'xrh' }, h('div',{ class:'xh', text:'Anteprima' }), cpy)); R.appendChild(S.prevBox); R.appendChild(S.info); R.appendChild(pr); R.appendChild(msg);
    wrap.appendChild(L); wrap.appendChild(R); body.appendChild(wrap);
  }
  function refresh(){
    var xl = o.fmt === 'xlsx', nat = isNativeLay(o), rep = o.layout === 'report', pph = o.layout === 'perphase';
    function sh(el, v){ if(el) el.style.display = v ? '' : 'none'; }
    var pdfAny = o.fmt === 'pdf' || o.fmt === 'pdfv'; S.pdfBox.style.display = pdfAny ? '' : 'none'; S.imgBox.style.display = (pdfAny || xl) ? 'none' : ''; if(S.dpiRow) S.dpiRow.style.display = o.fmt === 'pdf' ? '' : 'none'; if(S.vecNote) S.vecNote.style.display = o.fmt === 'pdfv' ? '' : 'none';
    sh(S.b2, !xl); sh(S.sHdr, !xl); sh(S.rTT, o.title); sh(S.sItems, !xl && !nat); S.rCols.style.display = o.items ? '' : 'none'; S.chips.style.display = o.items && Array.isArray(o.cols) ? '' : 'none';
    sh(S.sTl, !xl && !rep); sh(S.sArea, !xl && !rep); sh(S.rArea, true); sh(S.rPer, o.area === 'period'); sh(S.dr, o.area === 'custom' || (nat && o.area === 'all')); sh(S.chToday, nat && !rep ? true : !nat);
    S.lay.querySelectorAll('.xchk').forEach(function(x, i){ if(i < 4) x.style.display = nat ? 'none' : ''; });
    var tOk = o.fmt === 'png' || o.fmt === 'svg'; sh(S.chTransp, tOk); sh(S.trNote, tOk && o.transp);
    sh(S.sLay, nat && !xl); sh(S.rTheme, !xl); sh(S.xlNote, xl); sh(S.rLay, !xl);
    S.ldesc.textContent = LAYOUTS.filter(function(Ly){ return Ly[0] === o.layout; })[0][2] + (nat ? ' L\'elenco degli item e i collegamenti non fanno parte di questo layout.' : '') + (pph && o.fmt !== 'pdf' && o.fmt !== 'pdfv' ? ' Le pagine separate richiedono il formato PDF: con gli altri formati si esporta l\'immagine intera.' : '');
    S.tiles.querySelectorAll('.xlayb').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-v') === o.layout); });
    var sv = {}, k; for(k in EXPD) sv[k] = clone(o[k]); prefs.exp = sv; savePrefs();
    cpy.disabled = o.fmt === 'pdf' || o.fmt === 'pdfv' || xl || o.fmt === 'svg'; cpy.classList.toggle('is-disabled', cpy.disabled); cpy.setAttribute('data-tip', cpy.disabled ? 'La copia diretta è disponibile per PNG e JPEG' : 'Copia l\'immagine negli appunti, pronta da incollare in un\'email o in una presentazione');
    schedPrev();
  }
  function schedPrev(){ clearTimeout(prevTimer); prevTimer = setTimeout(drawPrev, 350); S.info.textContent = o.fmt === 'xlsx' ? '' : 'Aggiornamento anteprima…'; }
  function drawPrev(){
    var tok = ++prevTok;
    if(o.fmt === 'xlsx'){ S.prevBox.textContent = ''; S.prevBox.appendChild(h('div',{ class:'xprevmsg', text:'Anteprima non disponibile per il formato Excel.' })); S.info.textContent = P.items.length + ' righe nel foglio.'; lastB = null; return; }
    var b; try{ b = expBuild(o); }catch(e){ b = { error:(e && e.message) || String(e) }; }
    if(tok !== prevTok) return;
    S.prevBox.textContent = '';
    if(!b || b.error){ lastB = null; S.prevBox.appendChild(h('div',{ class:'xprevmsg', text:b ? b.error : 'Non ci sono item da esportare.' })); S.info.textContent = ''; return; }
    lastB = b;
    var im = h('img',{ alt:'Anteprima dell\'esportazione', class:'xprevimg', draggable:'false' });
    im.onload = function(){ if(tok === prevTok) S.prevBox.setAttribute('data-ready', '1'); };
    im.onerror = function(){ if(tok === prevTok){ S.prevBox.textContent = ''; S.prevBox.appendChild(h('div',{ class:'xprevmsg', text:'Anteprima non generabile in questo browser.' })); } };
    S.prevBox.classList.toggle('xck', !!o.transp && (o.fmt === 'png' || o.fmt === 'svg'));
    S.prevBox.removeAttribute('data-ready'); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(b.svg); S.prevBox.appendChild(im);
    var sc = expScale(o, b), pg = expPages(o, b);
    S.info.textContent = 'Uscita: ' + (o.fmt === 'pdfv' ? 'vettoriale' : Math.round(b.w * sc.s) + ' × ' + Math.round(b.h * sc.s) + ' px') + ((o.fmt === 'pdf' || o.fmt === 'pdfv') ? ' · ' + pg + (pg === 1 ? ' pagina' : ' pagine') + ' ' + (o.paper || 'a4').toUpperCase() : '') + '.' + (sc.note ? ' ' + sc.note : '');
  }
  async function run(mode){
    if(!P.items.length){ msg.textContent = 'Non ci sono item da esportare.'; return; }
    msg.textContent = ''; msg.classList.remove('err'); go.disabled = cpy.disabled = true; pr.textContent = 'Generazione in corso…';
    try{
      var r = await expRun(o, mode);
      pr.textContent = '';
      if(r.kind === 'pdfv'){ msg.textContent = 'Finestra di stampa aperta (' + r.pages + (r.pages === 1 ? ' pagina' : ' pagine') + '): scegli «Salva come PDF» come destinazione.'; go.disabled = false; cpy.disabled = true; return; }
      msg.textContent = (r.kind === 'copyfail' ? 'Il browser blocca la copia negli appunti in questo contesto (file aperto in un riquadro incorporato o con restrizioni): l\'immagine è stata scaricata come PNG' : mode === 'copy' ? 'Immagine copiata negli appunti' : 'File generato') + ' (' + (r.rows ? r.w + ' righe, ' : r.w + ' × ' + r.h + ' px, ') + (r.pages ? r.pages + (r.pages === 1 ? ' pagina, ' : ' pagine, ') : '') + (r.size > 1048576 ? (r.size / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.round(r.size / 1024) + ' kB') + ').' + (r.note ? ' ' + r.note : '');
    }catch(e){ pr.textContent = ''; msg.textContent = 'Esportazione non riuscita: ' + (e && e.message ? e.message : e); msg.classList.add('err'); }
    go.disabled = false; cpy.disabled = o.fmt === 'pdf' || o.fmt === 'pdfv' || o.fmt === 'xlsx' || o.fmt === 'svg';
  }
  go.onclick = function(){ run('file'); }; cpy.onclick = function(){ run('copy'); };
  var f = $('#expFoot'); f.textContent = ''; f.appendChild(cl); f.appendChild(go);
  build(); refresh();
  d.onclose = function(){ clearTimeout(prevTimer); prevTok++; };
  if(d.showModal) d.showModal(); else d.setAttribute('open', '');
}

