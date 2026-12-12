/* ===================== 0.6.0 · Excel (.xlsx) =====================
   Scrittura e lettura di un foglio OOXML minimo, senza librerie: archivio ZIP non compresso in scrittura,
   DecompressionStream('deflate-raw') in lettura. Il foglio contiene l'elenco degli item (nessun diagramma). */
var CRC_T = null;
function crc32(u8){
  var n, k, c, i;
  if(!CRC_T){ CRC_T = []; for(n = 0; n < 256; n++){ c = n; for(k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); CRC_T[n] = c >>> 0; } }
  c = 0xFFFFFFFF; for(i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function zipStore(files){
  var enc = new TextEncoder(), parts = [], cds = [], off = 0, cdSize = 0;
  files.forEach(function(f){
    var nm = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data), n = data.length;
    var lh = new Uint8Array(30 + nm.length), dv = new DataView(lh.buffer);
    dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true); dv.setUint16(10, 0, true); dv.setUint16(12, 0x21, true);
    dv.setUint32(14, crc, true); dv.setUint32(18, n, true); dv.setUint32(22, n, true); dv.setUint16(26, nm.length, true); lh.set(nm, 30);
    var ch = new Uint8Array(46 + nm.length), cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(14, 0x21, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, n, true); cv.setUint32(24, n, true); cv.setUint16(28, nm.length, true); cv.setUint32(42, off, true); ch.set(nm, 46);
    parts.push(lh, data); cds.push(ch); off += lh.length + n; cdSize += ch.length;
  });
  var end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cdSize, true); ev.setUint32(16, off, true);
  return new Blob(parts.concat(cds, [end]), { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function xe(t){ return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
function xlCol(n){ var s = ''; n++; while(n > 0){ var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
var XL_TYPES = ['Attività', 'Milestone', 'Indicazione', 'Attesa', 'Gruppo'];
var XL_HEAD = ['N.', 'Livello', 'Tipo', 'Nome', 'Inizio', 'Fine', 'Scadenza', 'Durata (gg lav.)', 'Ore al giorno', 'Persone', '%', 'Assegnatario', 'Predecessori', 'Etichetta', 'Note'];
var XL_W = [6, 8, 13, 44, 12, 12, 12, 11, 10, 9, 6, 20, 15, 20, 32];
/* ordine delle colonne nel foglio: identificazione, pianificazione, logica, risorse, stato, testi. Le costanti e il codice di costruzione usano gli indici storici (XL_HEAD);
   XL_ORD dice quale indice storico occupa ciascuna posizione, XL_POS l'inverso. L'importazione legge le intestazioni per nome, quindi i file precedenti restano leggibili. */
var XL_ORD = [0, 1, 2, 3, 4, 7, 5, 6, 12, 11, 9, 8, 10, 13, 14];
var XL_POS = (function(){ var q = [], k; for(k = 0; k < XL_ORD.length; k++) q[XL_ORD[k]] = k; return q; })();
function xlSortRow(str){   /* Excel richiede le celle in ordine di colonna */
  var cells = str.match(/<c r="[A-Z]+\d+"[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || [];
  function ci(c){ var m = /<c r="([A-Z]+)/.exec(c)[1], n = 0, k; for(k = 0; k < m.length; k++) n = n * 26 + (m.charCodeAt(k) - 64); return n; }
  return cells.sort(function(a, b){ return ci(a) - ci(b); }).join('');
}
function xlL(old){ return xlCol(XL_POS[old]); }
var XL_CAL0 = 16;   /* indice (da 0) della prima colonna del calendario: P è un distanziatore */
/* cartella di lavoro Excel: foglio «Cronoprogramma» (tabella dei campi non calcolati + calendario con barre semplificate),
   «Guida» ed «Elenchi». tpl = modello vuoto. Le barre del calendario sono formattazione condizionale: Valico non le rilegge. */
function buildXlsx(p, tpl){
  var virt = p.calendar && p.calendar.type === 'virtual', n = p.items.length, i, j, it, grp, lv;
  var XF_NAME = 4, XF_GRP = 14, XF_D = 2, XF_DG = 3, XF_DAY = 15, XF_TTL = 16, XF_MON = 17, XF_WRAP = 18, XF_GH = 19;
  function pc(col){ return col < XL_POS.length ? XL_POS[col] : col; }
  function cs(r, col, v, s){ return '<c r="' + xlCol(pc(col)) + r + '" t="inlineStr"' + (s ? ' s="' + s + '"' : '') + '><is><t xml:space="preserve">' + xe(v) + '</t></is></c>'; }
  function cn(r, col, v, s){ return '<c r="' + xlCol(pc(col)) + r + '"' + (s ? ' s="' + s + '"' : '') + '><v>' + v + '</v></c>'; }
  function ce(r, col, s){ return '<c r="' + xlCol(pc(col)) + r + '"' + (s ? ' s="' + s + '"' : '') + '/>'; }
  var nrows = tpl ? 100 : n, last = Math.max(nrows, 1) + 2, lastV = tpl ? 300 : n + 200;   /* le tendine e le barre valgono anche per le righe aggiunte in coda */
  /* intervallo del calendario */
  var c0 = null, c1 = null, ncal = 0;
  if(!virt && !tpl){
    p.items.forEach(function(x){ var a = x.start ? toDN(x.start) : null, b = x.end ? toDN(x.end) : a; if(a === null) return; if(c0 === null || a < c0) c0 = a; if(c1 === null || b > c1) c1 = b; });
    if(c0 === null){ var t0 = todayDN(p); if(t0 === null) t0 = toDN('2026-01-05'); c0 = mondayOf(t0); c1 = c0 + 7 * 26 - 1; }
    else { c0 = mondayOf(c0); c1 = mondayOf(c1) + 6; }
    if(c1 - c0 + 1 > 730) c1 = c0 + 729;
    ncal = c1 - c0 + 1;
  }
  var cL = XL_CAL0 + ncal - 1, lastCol = xlCol(Math.max(14, ncal ? cL : 14));
  var rows = '';
  /* riga 1: titolo e mesi */
  var r1 = cs(1, 0, tpl ? 'Modello di importazione Valico' : (p.project && p.project.title ? p.project.title : 'Cronoprogramma'), XF_TTL), k, mn = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  for(k = 0; k < ncal; k++){ var dd = new Date((c0 + k) * 864e5); if(k === 0 || dd.getUTCDate() === 1) r1 += cs(1, XL_CAL0 + k, mn[dd.getUTCMonth()] + ' ' + dd.getUTCFullYear(), XF_MON); }
  rows += '<row r="1" ht="24" customHeight="1">' + r1 + '</row>';
  /* riga 2: intestazioni e giorni */
  var r2 = xlSortRow(XL_HEAD.map(function(t, q){ return cs(2, q, t, 1); }).join(''));
  for(k = 0; k < ncal; k++) r2 += cn(2, XL_CAL0 + k, c0 + k + 25569, XF_DAY);
  rows += '<row r="2" ht="22" customHeight="1">' + r2 + '</row>';
  for(i = 0; i < nrows; i++){
    j = i + 3; it = p.items[i];
    if(!it){ rows += '<row r="' + j + '">' + cn(j, 0, i + 1, 0) + '</row>'; continue; }
    grp = isGroupAt(p, i); lv = Math.max(0, Math.min(4, it.level - 1));
    var base = grp ? XF_GRP : 0, tp = grp ? 'Gruppo' : it.type === 'milestone' ? 'Milestone' : it.type === 'indication' ? 'Indicazione' : it.type === 'wait' ? 'Attesa' : 'Attività';
    var c = cn(j, 0, i + 1, base) + cn(j, 1, it.level, base) + cs(j, 2, tp, base) + cs(j, 3, it.name || '', XF_NAME + lv * 2 + (grp ? 1 : 0));
    [['start', 4], ['end', 5], ['deadline', 6]].forEach(function(q){
      var v = it[q[0]];
      if(!v) c += ce(j, q[1], grp ? XF_GRP : 0);
      else if(virt) c += cs(j, q[1], fmtISO(v), base);
      else c += cn(j, q[1], toDN(v) + 25569, grp ? XF_DG : XF_D);
    });
    c += it.duration && !grp ? cn(j, 7, it.duration, base) : ce(j, 7, grp ? XF_GRP : 0);
    c += it.type === 'task' && !grp && it.hoursPerDay != null ? cn(j, 8, it.hoursPerDay, base) : ce(j, 8, grp ? XF_GRP : 0);
    c += it.type === 'task' && !grp && it.crew != null ? cn(j, 9, it.crew, base) : ce(j, 9, grp ? XF_GRP : 0);
    c += cn(j, 10, Math.round(it.progress || 0), base);
    c += cs(j, 11, it.assignee || '', base) + cs(j, 12, it.type === 'indication' ? '' : predText(p, it), base) + cs(j, 13, it.barLabel || '', base) + cs(j, 14, it.notes || '', base);
    rows += '<row r="' + j + '">' + xlSortRow(c) + '</row>';
  }
  var cols = '<cols>' + XL_ORD.map(function(o){ return XL_W[o]; }).map(function(w, q){ return '<col min="' + (q + 1) + '" max="' + (q + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '<col min="16" max="16" width="2" customWidth="1"/>' + (ncal ? '<col min="' + (XL_CAL0 + 1) + '" max="' + (XL_CAL0 + ncal) + '" width="2.7" customWidth="1"/>' : '') + '</cols>';
  /* barre semplificate: formattazione condizionale sul calendario */
  var cf = '';
  if(ncal){
    var rng = xlCol(XL_CAL0) + '3:' + xlCol(cL) + lastV, F = xlCol(XL_CAL0) + '$2';
    cf = '<conditionalFormatting sqref="' + rng + '">'
      + '<cfRule type="expression" dxfId="0" priority="1" stopIfTrue="1"><formula>' + xe('AND($' + xlL(2) + '3="Milestone",' + F + '=$' + xlL(4) + '3)') + '</formula></cfRule>'
      + '<cfRule type="expression" dxfId="1" priority="2" stopIfTrue="1"><formula>' + xe('AND($' + xlL(2) + '3="Gruppo",' + F + '>=$' + xlL(4) + '3,' + F + '<=$' + xlL(5) + '3,$' + xlL(4) + '3<>"")') + '</formula></cfRule>'
      + '<cfRule type="expression" dxfId="2" priority="3" stopIfTrue="1"><formula>' + xe('AND($' + xlL(2) + '3="Attesa",' + F + '>=$' + xlL(4) + '3,' + F + '<=$' + xlL(5) + '3,$' + xlL(4) + '3<>"")') + '</formula></cfRule>'
      + '<cfRule type="expression" dxfId="3" priority="4" stopIfTrue="1"><formula>' + xe('AND($' + xlL(2) + '3="Indicazione",' + F + '>=$' + xlL(4) + '3,' + F + '<=$' + xlL(5) + '3,$' + xlL(4) + '3<>"")') + '</formula></cfRule>'
      + '<cfRule type="expression" dxfId="4" priority="5" stopIfTrue="1"><formula>' + xe('AND(' + F + '>=$' + xlL(4) + '3,' + F + '<=$' + xlL(5) + '3,$' + xlL(4) + '3<>"",$' + xlL(5) + '3<>"")') + '</formula></cfRule>'
      + '<cfRule type="expression" dxfId="5" priority="6"><formula>' + xe('WEEKDAY(' + F + ',2)>5') + '</formula></cfRule>'
      + '</conditionalFormatting>';
  }
  /* tendine e controlli */
  var asg = [], seenA = {};
  p.items.forEach(function(x){ var a = (x.assignee || '').trim(); if(a && !seenA[a]){ seenA[a] = 1; asg.push(a); } });
  function dv(attrs, sq, f1, f2){ return '<dataValidation ' + attrs + ' allowBlank="1" showErrorMessage="1" sqref="' + sq + '"><formula1>' + xe(f1) + '</formula1>' + (f2 !== undefined ? '<formula2>' + xe(f2) + '</formula2>' : '') + '</dataValidation>'; }
  var dvs = [
    dv('type="list" errorTitle="Tipo non valido" error="Scegli un valore dell\'elenco: Attività, Milestone, Indicazione, Attesa o Gruppo."', xlL(2) + '3:' + xlL(2) + lastV, 'Elenchi!$A$2:$A$6'),
    dv('type="whole" operator="between" errorTitle="Livello non valido" error="Il livello è un numero intero da 1 a 5."', xlL(1) + '3:' + xlL(1) + lastV, '1', '5'),
    dv('type="decimal" operator="between" errorStyle="warning" errorTitle="Ore al giorno" error="Le ore al giorno sono un numero da 0 a 24."', xlL(8) + '3:' + xlL(8) + lastV, '0', '24'),
    dv('type="whole" operator="between" errorStyle="warning" errorTitle="Persone" error="Le persone sono un numero intero da 0 a 999."', xlL(9) + '3:' + xlL(9) + lastV, '0', '999'),
    dv('type="decimal" operator="between" errorStyle="warning" errorTitle="Avanzamento" error="L\'avanzamento è un numero da 0 a 100."', xlL(10) + '3:' + xlL(10) + lastV, '0', '100')
  ];
  if(!virt) dvs.push(dv('type="date" operator="greaterThan" errorStyle="warning" errorTitle="Data non valida" error="Indica una data nel formato gg/mm/aaaa."', xlL(4) + '3:' + xlL(4) + lastV + ' ' + xlL(5) + '3:' + xlL(6) + lastV, '36526'));
  if(asg.length) dvs.push(dv('type="list" errorStyle="warning" errorTitle="Assegnatario" error="Il nome non è nell\'elenco: puoi comunque usarlo."', xlL(11) + '3:' + xlL(11) + lastV, 'Elenchi!$B$2:$B$' + (asg.length + 1)));
  var sheet1 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" showGridLines="1" tabSelected="1"><pane xSplit="4" ySplit="2" topLeftCell="E3" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="E3" sqref="E3"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>'
    + cols + '<sheetData>' + rows + '</sheetData><autoFilter ref="A2:O' + last + '"/>' + cf + '<dataValidations count="' + dvs.length + '">' + dvs.join('') + '</dataValidations><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>';
  /* Guida */
  var G = [
    [tpl ? 'Modello di importazione Valico' : 'Modello di cronoprogramma Valico', XF_TTL],
    [tpl ? 'Questo file contiene la sola tabella degli item di Valico, vuota. Si compila in Excel e si importa in Valico (Importa da Excel): l\'importazione crea sempre un nuovo progetto.' : 'Questo file contiene la tabella dei campi di Valico e, a destra, un calendario con barre semplificate. Si può compilare in Excel e importare in Valico (Importa da Excel): l\'importazione crea sempre un nuovo progetto.', XF_WRAP],
    ['Come compilare', XF_GH],
    ['1. Una riga per ogni item. La colonna Nome è obbligatoria: le righe senza nome vengono ignorate.', XF_WRAP],
    ['2. Livello (da 1 a 5) definisce la gerarchia: un item di livello maggiore appartiene al gruppo di livello inferiore che lo precede. Un gruppo non ha date proprie: si calcolano dagli item che contiene, quindi Inizio, Fine, Durata, Ore e Persone dei gruppi vanno lasciati vuoti.', XF_WRAP],
    ['3. Tipo: Attività, Milestone, Indicazione, Attesa (tendina). Il valore Gruppo è informativo: un item diventa gruppo quando contiene righe di livello maggiore.', XF_WRAP],
    ['4. Date nel formato gg/mm/aaaa. Una milestone ha solo l\'Inizio. La Scadenza è la data limite contrattuale o di consegna.', XF_WRAP],
    ['5. Durata in giorni lavorativi. Se sono indicati sia Inizio sia Fine, la durata viene ricalcolata da Valico secondo il calendario del progetto.', XF_WRAP],
    ['6. Ore al giorno (predefinito 8) e Persone (predefinito 1) sono facoltative e valgono per le sole attività. Le ore-uomo si calcolano in Valico (durata × ore al giorno × persone).', XF_WRAP],
    ['7. % è l\'avanzamento da 0 a 100.', XF_WRAP],
    ['8. Predecessori: i numeri della colonna N. delle righe precedenti, separati da virgola, con tipo e ritardo facoltativi. Esempi: 3 (fine-inizio), 5FS+2, 7SS-1. Tipi: FS, SS, FF, SF. Il ritardo è in giorni lavorativi.', XF_WRAP],
    ['9. Etichetta è il testo mostrato sulla barra; se vuota si usa il nome.', XF_WRAP],
    ['Il calendario a destra', XF_GH],
    ['Le barre colorate sono un ausilio visivo e si aggiornano da sole in base a Inizio e Fine: non vanno dipinte a mano e Valico non le legge. Contano solo i dati della tabella.', XF_WRAP],
    ['Avvertenze', XF_GH],
    ['Non rinominare né eliminare le intestazioni della riga 2 e non cambiare l\'ordine delle righe dopo aver indicato i predecessori (i numeri fanno riferimento alla colonna N.). Si possono aggiungere righe in fondo.', XF_WRAP],
    ['In Valico, prima di confermare l\'importazione compare un riepilogo con gli eventuali errori riga per riga: i valori non validi vengono lasciati vuoti.', XF_WRAP]
  ];
  if(tpl){ var gi = -1; G.forEach(function(g, q){ if(g[0] === 'Il calendario a destra') gi = q; }); if(gi >= 0) G.splice(gi, 2); }
  if(virt) G.push(['In questo progetto il calendario è virtuale (giorni numerati): le date sono scritte come testo e il calendario a barre non è presente.', XF_WRAP]);
  var sheet2 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="120" customWidth="1"/></cols><sheetData>'
    + G.map(function(g, q){ return '<row r="' + (q + 1) + '">' + cs(q + 1, 0, g[0], g[1]) + '</row>'; }).join('') + '</sheetData></worksheet>';
  /* Elenchi */
  var er = '<row r="1">' + cs(1, 0, 'Tipo', 1) + cs(1, 1, 'Assegnatari', 1) + '</row>', m = Math.max(XL_TYPES.length, asg.length);
  for(k = 0; k < m; k++) er += '<row r="' + (k + 2) + '">' + (XL_TYPES[k] ? cs(k + 2, 0, XL_TYPES[k], 0) : '') + (asg[k] ? cs(k + 2, 1, asg[k], 0) : '') + '</row>';
  var sheet3 = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="2" width="24" customWidth="1"/></cols><sheetData>' + er + '</sheetData></worksheet>';
  var xfs = '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    + '<xf numFmtId="164" fontId="1" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>';
  var g2;
  for(k = 0; k < 5; k++) for(g2 = 0; g2 < 2; g2++) xfs += '<xf numFmtId="0" fontId="' + g2 + '" fillId="' + (g2 ? 3 : 0) + '" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment indent="' + k + '"/></xf>';
  xfs += '<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>'                                                                                       /* 14 gruppo */
    + '<xf numFmtId="165" fontId="4" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center"/></xf>'            /* 15 giorno */
    + '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>'                                                                                                  /* 16 titolo */
    + '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>'                                                                                                  /* 17 mese */
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>'                                                  /* 18 testo a capo */
    + '<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1"/>';                                                                                                  /* 19 titolo sezione */
  function dx(rgb){ return '<dxf><fill><patternFill patternType="solid"><fgColor rgb="' + rgb + '"/><bgColor rgb="' + rgb + '"/></patternFill></fill></dxf>'; }
  var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="d"/></numFmts>'
    + '<fonts count="6"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><sz val="8"/><color rgb="FF595959"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts>'
    + '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2F5597"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE9EEF7"/><bgColor indexed="64"/></patternFill></fill></fills>'
    + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="20">' + xfs + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + '<dxfs count="6">' + dx('FF1F3A63') + dx('FF5B6B86') + dx('FFF2C94C') + dx('FFE5A23C') + dx('FF2F7DF6') + dx('FFEDEDED') + '</dxfs></styleSheet>';
  var NS = 'http://schemas.openxmlformats.org/', hd = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  return zipStore([
    { name:'[Content_Types].xml', text:hd + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
    { name:'_rels/.rels', text:hd + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + NS + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name:'xl/workbook.xml', text:hd + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Cronoprogramma" sheetId="1" r:id="rId1"/><sheet name="Guida" sheetId="2" r:id="rId2"/><sheet name="Elenchi" sheetId="3" r:id="rId3"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Cronoprogramma!$A$2:$O$' + last + '</definedName></definedNames></workbook>' },
    { name:'xl/_rels/workbook.xml.rels', text:hd + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + NS + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + NS + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="' + NS + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/><Relationship Id="rId4" Type="' + NS + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { name:'xl/styles.xml', text:styles },
    { name:'xl/worksheets/sheet1.xml', text:sheet1 },
    { name:'xl/worksheets/sheet2.xml', text:sheet2 },
    { name:'xl/worksheets/sheet3.xml', text:sheet3 }
  ]);
}
/* lettura */
async function zipRead(buf){
  var u8 = new Uint8Array(buf), dv = new DataView(buf), i, out = {}, dec = new TextDecoder('utf-8');
  for(i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if(dv.getUint32(i, true) === 0x06054b50) break;
  if(i < 0 || dv.getUint32(i, true) !== 0x06054b50) throw new Error('Il file non è un archivio .xlsx valido.');
  var cnt = dv.getUint16(i + 10, true), p = dv.getUint32(i + 16, true), k;
  for(k = 0; k < cnt; k++){
    if(dv.getUint32(p, true) !== 0x02014b50) throw new Error('Archivio danneggiato.');
    var method = dv.getUint16(p + 10, true), csz = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    var name = dec.decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + el + cl;
    var lnl = dv.getUint16(lo + 26, true), lel = dv.getUint16(lo + 28, true), st = lo + 30 + lnl + lel, raw = u8.subarray(st, st + csz);
    out[name] = { method:method, raw:raw };
  }
  return out;
}
async function zipText(ent){
  if(!ent) return null;
  if(ent.method === 0) return new TextDecoder('utf-8').decode(ent.raw);
  if(ent.method !== 8) throw new Error('Metodo di compressione non supportato.');
  if(typeof DecompressionStream === 'undefined') throw new Error('Il browser non supporta la lettura dei file compressi: aggiornalo.');
  var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter();
  w.write(ent.raw); w.close();
  var ab = await new Response(ds.readable).arrayBuffer();
  return new TextDecoder('utf-8').decode(ab);
}
function xlColIdx(ref){ var m = /^([A-Z]+)/.exec(ref || ''), n = 0, i; if(!m) return 0; for(i = 0; i < m[1].length; i++) n = n * 26 + m[1].charCodeAt(i) - 64; return n - 1; }
function xlText(node){ var ts = node.getElementsByTagName('t'), s = '', i; for(i = 0; i < ts.length; i++) s += ts[i].textContent; return s; }
async function readXlsx(buf){
  var z = await zipRead(buf), dp = new DOMParser();
  function xml(t){ var d = dp.parseFromString(t, 'application/xml'); if(d.getElementsByTagName('parsererror').length) throw new Error('XML non valido nel file Excel.'); return d; }
  var wb = await zipText(z['xl/workbook.xml']); if(!wb) throw new Error('Il file non contiene una cartella di lavoro Excel.');
  var path = 'xl/worksheets/sheet1.xml', rels = await zipText(z['xl/_rels/workbook.xml.rels']);
  if(rels){
    var wd = xml(wb), sh = wd.getElementsByTagName('sheet')[0], rid = sh && (sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
    var rd = xml(rels), rr = rd.getElementsByTagName('Relationship'), q;
    for(q = 0; q < rr.length; q++) if(rr[q].getAttribute('Id') === rid){ var tg = rr[q].getAttribute('Target'); path = tg.charAt(0) === '/' ? tg.slice(1) : 'xl/' + tg.replace(/^\.\//, ''); }
  }
  var sst = [], sx = await zipText(z['xl/sharedStrings.xml']);
  if(sx){ var sd = xml(sx).getElementsByTagName('si'), s; for(s = 0; s < sd.length; s++) sst.push(xlText(sd[s])); }
  var st = await zipText(z[path]); if(!st) throw new Error('Foglio di lavoro non trovato.');
  var rows = xml(st).getElementsByTagName('row'), out = [], r, c;
  for(r = 0; r < rows.length; r++){
    var cells = rows[r].getElementsByTagName('c'), row = [];
    for(c = 0; c < cells.length; c++){
      var ce = cells[c], t = ce.getAttribute('t'), v = ce.getElementsByTagName('v')[0], val = null;
      if(t === 'inlineStr') val = { s:xlText(ce) };
      else if(v){ if(t === 's') val = { s:sst[+v.textContent] || '' }; else if(t === 'str' || t === 'e') val = { s:v.textContent }; else if(t === 'b') val = { s:v.textContent === '1' ? 'sì' : 'no' }; else { var nv = parseFloat(v.textContent); val = isNaN(nv) ? { s:v.textContent } : { n:nv }; } }
      if(val) row[xlColIdx(ce.getAttribute('r'))] = val;
    }
    row._r = rows[r].getAttribute('r') ? +rows[r].getAttribute('r') : r + 1;
    out.push(row);
  }
  return out;
}
function xlNorm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9%#]+/g, ' ').trim(); }
function xlMap(head){
  var m = {};
  head.forEach(function(c, i){
    if(!c || c.s === undefined) return; var h2 = xlNorm(c.s);
    if(/ore uomo|manh/.test(h2)) return;   /* colonna calcolata: ignorata */
    if(m.name === undefined && /^(nome|attivita|task|name|descrizione|voce|lavorazione)\b/.test(h2)) m.name = i;
    else if(m.level === undefined && /^(livello|level|lvl)$/.test(h2)) m.level = i;
    else if(m.id === undefined && /^(n|n\.|#|id|nr|num|numero)$/.test(h2)) m.id = i;
    else if(m.type === undefined && /^(tipo|type)$/.test(h2)) m.type = i;
    else if(m.deadline === undefined && /(scadenza|deadline)/.test(h2)) m.deadline = i;
    else if(m.start === undefined && /(^|\s)(inizio|start|data inizio|dal)(\s|$)/.test(h2)) m.start = i;
    else if(m.end === undefined && /(^|\s)(fine|end|termine|data fine|al|finish)(\s|$)/.test(h2)) m.end = i;
    else if(m.hours === undefined && /^(ore|ore al giorno|ore giorno|hours)(\s|$)/.test(h2)) m.hours = i;
    else if(m.crew === undefined && /(^persone|squadra|crew|componenti)/.test(h2)) m.crew = i;
    else if(m.dur === undefined && /(durata|duration|giorni)/.test(h2)) m.dur = i;
    else if(m.progress === undefined && /(^%|avanzamento|progress|completamento)/.test(h2)) m.progress = i;
    else if(m.assignee === undefined && /(assegnatario|risorsa|resource|responsabile|assignee)/.test(h2)) m.assignee = i;
    else if(m.preds === undefined && /(predecessor|dipendenz|depend)/.test(h2)) m.preds = i;
    else if(m.label === undefined && /(etichetta|label)/.test(h2)) m.label = i;
    else if(m.notes === undefined && /(note|notes|commenti)/.test(h2)) m.notes = i;
  });
  return m;
}
/* Costruisce il nuovo progetto dalle righe del foglio senza toccare quello aperto (prova a secco): restituisce progetto, righe e problemi.
   Il progetto aperto, la cronologia e lo stato dell'interfaccia vengono ripristinati al termine. */
function xlBuild(data, map, name){
  var old = { P:P, u:hist.undo, r:hist.redo, render:render, toast:toast, dirty:ui.dirty, unsaved:ui.unsaved, sel:ui.sel, anchor:ui.anchor, cell:ui.cell, edit:ui.edit, acts:ACT.length };
  var issues = [], items = [], idMap = {}, np = newProject(), pv = 0, lvs = [];
  np.project.title = String(name || 'Importato').replace(/\.xlsx?$/i, '');
  function cellText(row, key){ var c = map[key] !== undefined ? row[map[key]] : null; return c ? (c.s !== undefined ? String(c.s).trim() : String(c.n)) : ''; }
  function cellDate(row, key){
    var c = map[key] !== undefined ? row[map[key]] : null; if(!c) return '';
    if(c.n !== undefined){ if(c.n > 20000 && c.n < 80000) return fmtReal(fromDN(Math.round(c.n) - 25569)); return String(Math.round(c.n)); }
    return String(c.s).trim();
  }
  var fracProg = false;
  data.forEach(function(row){ var c = map.progress !== undefined ? row[map.progress] : null; if(c && c.n !== undefined && c.n > 0 && c.n <= 1 && c.n % 1 !== 0) fracProg = true; });
  P = np; hist.undo = []; hist.redo = []; render = function(){}; toast = function(){};
  try{
    commit('Importa da Excel', function(p){
      data.forEach(function(row, k){
        var nm = row[map.name].s !== undefined ? String(row[map.name].s) : String(row[map.name].n), lead = /^\s*/.exec(nm)[0].length, lv = 1, it;
        if(map.level !== undefined && row[map.level] && row[map.level].n !== undefined) lv = Math.max(1, Math.min(5, Math.round(row[map.level].n)));
        else if(lead) lv = Math.min(5, 1 + Math.floor(lead / 2));
        if(lv > pv + 1){ issues.push({ row:row._r, col:'Livello', msg:'livello ' + lv + ' dopo il livello ' + pv + ': ridotto a ' + (pv + 1) }); lv = pv + 1; }
        pv = lv; lvs.push(lv);
        it = mkItem(nm.trim(), lv); p.items.push(it); items.push(it);
        if(map.id !== undefined && row[map.id]){ idMap[String(row[map.id].n !== undefined ? row[map.id].n : row[map.id].s).trim()] = k + 1; }
      });
      data.forEach(function(row, k){
        var it = items[k], tp = cellText(row, 'type').toLowerCase();
        function put(col, text, lab){ if(text === '' || text === undefined) return; try{ setField(p, it.uid, col, text); }catch(e){ issues.push({ row:row._r, col:lab, msg:'«' + String(text).slice(0, 40) + '»: ' + e.message }); } }
        if(/mile/.test(tp)) put('type', 'milestone', 'Tipo'); else if(/indic/.test(tp)) put('type', 'indication', 'Tipo'); else if(/attes/.test(tp)) put('type', 'wait', 'Tipo');
        else if(tp && !/^(attivit|task|gruppo|group)/.test(tp)) issues.push({ row:row._r, col:'Tipo', msg:'«' + tp.slice(0, 30) + '» non riconosciuto: trattato come attività' });
        var gp = isGroupAt(p, findIdx(p, it.uid)), msn = it.type === 'milestone';
        if(!gp){ put('start', cellDate(row, 'start'), 'Inizio'); if(!msn) put('end', cellDate(row, 'end'), 'Fine'); }
        put('deadline', cellDate(row, 'deadline'), 'Scadenza');
        var dur = (gp || msn) ? '' : cellText(row, 'dur'); if(dur && !(it.start && it.end)) put('dur', /^\d+([.,]\d+)?$/.test(dur) ? String(Math.round(parseFloat(dur.replace(',', '.')))) : dur, 'Durata');
        if(!gp && it.type === 'task'){ put('hours', cellText(row, 'hours').replace(',', '.'), 'Ore al giorno'); put('crew', cellText(row, 'crew'), 'Persone'); }
        var pc = map.progress !== undefined ? row[map.progress] : null; if(gp) pc = null;
        if(pc && pc.n !== undefined) put('progress', String(Math.round(fracProg ? pc.n * 100 : pc.n)), '%'); else if(pc && pc.s) put('progress', pc.s, '%');
        put('assignee', cellText(row, 'assignee'), 'Assegnatario'); put('label', cellText(row, 'label'), 'Etichetta'); put('notes', cellText(row, 'notes'), 'Note');
        var pr = cellText(row, 'preds');
        if(pr){
          var hasId = map.id !== undefined;
          pr = pr.split(/[;,]+/).map(function(tk){ tk = tk.trim(); var m = /^(\d+)(.*)$/.exec(tk); if(!m) return tk; var n = hasId ? idMap[m[1]] : +m[1]; if(!n){ issues.push({ row:row._r, col:'Predecessori', msg:'la riga «' + m[1] + '» non esiste nella colonna N.' }); return ''; } return n + m[2]; }).filter(Boolean).join(';');
          put('preds', pr, 'Predecessori');
        }
      });
    });
  }finally{
    var built = P;
    P = old.P; hist.undo = old.u; hist.redo = old.r; render = old.render; toast = old.toast; ui.dirty = old.dirty; ui.unsaved = old.unsaved; ui.sel = old.sel; ui.anchor = old.anchor; ui.cell = old.cell; ui.edit = old.edit; ACT.length = old.acts;
    np = built; calInvalidate();
  }
  var ng = 0, nm = 0; np.items.forEach(function(x, i){ if(isGroupAt(np, i)) ng++; else if(x.type === 'milestone') nm++; });
  return { np:np, rows:items.length, groups:ng, miles:nm, issues:issues };
}
function xlShowPreview(file, res, onOk){
  var d = $('#dlgXlPrev'), b = $('#xlpBody'); if(!d || !b) return;
  b.textContent = '';
  b.appendChild(h('p',{ class:'abp', text:'File: ' + file.name }));
  b.appendChild(h('p',{ class:'abp' }, h('b', { text:res.rows + (res.rows === 1 ? ' riga' : ' righe') }), ' da importare (' + res.groups + (res.groups === 1 ? ' gruppo' : ' gruppi') + ', ' + res.miles + (res.miles === 1 ? ' milestone' : ' milestone') + '). Verrà creato un nuovo progetto: quello aperto non viene toccato finché non confermi.'));
  if(!res.issues.length) b.appendChild(h('div',{ class:'xlp-ok', text:'Nessun problema rilevato.' }));
  else {
    b.appendChild(h('div',{ class:'xlp-warn', text:res.issues.length + (res.issues.length === 1 ? ' valore da verificare' : ' valori da verificare') + ': i valori non validi restano vuoti nel nuovo progetto.' }));
    var t = h('table',{ class:'tbl xlp-t' }, h('thead', null, h('tr', null, h('th',{ text:'Riga Excel' }), h('th',{ text:'Colonna' }), h('th',{ text:'Problema' }))));
    var tb = h('tbody'); res.issues.slice(0, 200).forEach(function(q){ tb.appendChild(h('tr', null, h('td',{ text:String(q.row || '') }), h('td',{ text:q.col }), h('td',{ text:q.msg }))); });
    t.appendChild(tb); b.appendChild(h('div',{ class:'xlp-wrap' }, t));
    if(res.issues.length > 200) b.appendChild(h('div',{ class:'xinfo', text:'Mostrati i primi 200 problemi su ' + res.issues.length + '.' }));
  }
  $('#xlpGo').onclick = function(){ d.close ? d.close() : d.removeAttribute('open'); onOk(); };
  $('#xlpNo').onclick = function(){ d.close ? d.close() : d.removeAttribute('open'); };
  if(d.showModal) d.showModal(); else d.setAttribute('open', '');
  setTimeout(function(){ $('#xlpGo').focus(); }, 30);
}
async function importXlsxFile(file){
  var rows;
  try{ rows = await readXlsx(await file.arrayBuffer()); }catch(e){ toast('Importazione non riuscita: ' + (e && e.message ? e.message : e), 6500); return; }
  var hi = -1, map = null, r;
  for(r = 0; r < Math.min(rows.length, 30); r++){ var mm = xlMap(rows[r] || []); if(mm.name !== undefined){ hi = r; map = mm; break; } }
  if(hi < 0){ toast('Importazione non riuscita: non trovo la riga di intestazione con la colonna «Nome».', 7000); return; }
  var data = rows.slice(hi + 1).filter(function(row){ return row && row[map.name] && ((row[map.name].s !== undefined && String(row[map.name].s).trim() !== '') || row[map.name].n !== undefined); });
  if(!data.length){ toast('Importazione non riuscita: nessuna riga con un nome.', 6000); return; }
  if(data.length > 5000){ toast('Il file ha più di 5000 righe: importazione annullata.', 6000); return; }
  var res = xlBuild(data, map, file.name);
  xlShowPreview(file, res, function(){
    if(!confirmDiscard('l\'importazione sostituisce il progetto attuale e queste modifiche andranno perse')) return;
    var fin = xlBuild(data, map, file.name);   /* nuova costruzione: il progetto è indipendente da quello della prova */
    P = fin.np; hist.undo.length = 0; hist.redo.length = 0; ui.px = null; ui.tlInit = false; ui.tlA = null; ui.tlHadDates = undefined;
    ui.sel = []; ui.anchor = null; ui.cell = null; ui.edit = null; ui.fileHandle = null; ui.fileName = null; ui.dirty = true; ui.unsaved = 1; ui.loadedCounter = 0;
    actLog('file', 'Importato da Excel: ' + file.name); render();
    toast('Importate ' + fin.rows + ' righe da Excel' + (fin.issues.length ? ' (' + fin.issues.length + ' valori da verificare).' : '.'), fin.issues.length ? 7000 : 4200);
  });
}
function downloadXlsxTemplate(){
  /* il modello è sempre vergine: parte da un progetto vuoto, mai da quello aperto (righe, assegnatari e calendario restano fuori) */
  var b = buildXlsx(newProjectBase(new Date().toISOString()), true); downloadBlob(b, 'Valico_modello_importazione.xlsx');
  toast('Modello scaricato: tabella degli item vuota e foglio Guida.', 5200);
}

