/* ===================== Interfaccia: render ===================== */
function render(){ applyKind(); applyItemsWidth(); renderHeader(); renderToolbarState(); renderItems(); renderDetails(); renderTimeline(); renderRoadmap(); renderStatus(); mobSheetUpdate(); }
/* tipo di progetto: la roadmap sostituisce la timeline Gantt (che resta nascosta e non perde il suo stato); i comandi del Gantt non pertinenti spariscono */
var RM_KEEP = ['Livelli dei gruppi'];
function applyKind(){
  var k = projKind(P), root = document.documentElement;
  var ch = root.getAttribute('data-kind') !== k;
  if(ch){
    if(ui.kindPrev === 'roadmap' && k !== 'roadmap') ui.tlInit = false;   /* tornando al Gantt la timeline si ricentra su oggi con la larghezza reale */
    root.setAttribute('data-kind', k);
  }
  ui.kindPrev = k;
  if(typeof TLC !== 'undefined') TLC.forEach(function(it){ if(it.el) it.el.classList.toggle('rmx', k === 'roadmap' && RM_KEEP.indexOf(it.label) < 0); });
  if(ch && typeof layoutTlCmds === 'function') layoutTlCmds();
}
function curRevEntry(){ return P.revLog.length ? P.revLog[P.revLog.length-1] : null; }
function revIsDraft(){ return !!P.rev && (P.revState === 'draft' || ui.dirty); }
function fmtDM(iso){ var d = new Date(iso); return isNaN(d) ? '—' : fmtDate(d)+', '+pad(d.getHours())+':'+pad(d.getMinutes()); }
function renderHeader(){
  var nm = P.project.title || 'Nuovo progetto';
  $('#fileName').textContent = nm;
  var dn = ui.unsaved || 0, dd = $('#dirty');
  dd.className = 'dirty'+(ui.dirty ? (dn >= UNSAVED_WARN ? ' many' : ' few') : (ui.fileName ? ' saved' : ''));
  dd.setAttribute('data-tip', ui.dirty ? (dn >= UNSAVED_WARN ? 'Attenzione: ' : '')+(dn > 0 ? dn+(dn === 1 ? ' modifica non salvata' : ' modifiche non salvate') : 'Modifiche non salvate')+(prefs.autosave && ui.fileHandle ? ' · salvataggio automatico attivo' : '') : ui.fileName ? 'Tutte le modifiche sono salvate' : 'Nessuna modifica');
  renderAuto();
  $('#verPill').textContent = P.rev ? 'Rev. '+revText(P.rev)+(revIsDraft() ? ' · in lavorazione' : '') : 'Nessuna revisione emessa';
  document.title = (ui.dirty?'● ':'')+nm+' — '+APP.name;
}

function renderToolbarState(){
  var u = $('[data-act="undo"]'), r = $('[data-act="redo"]'), l = $('#itemCmds [data-act="lock"]');
  if(u) u.classList.toggle('is-disabled', !hist.undo.length);
  if(r) r.classList.toggle('is-disabled', !hist.redo.length);
  var um = $('[data-act="undoMore"]'), rm = $('[data-act="redoMore"]');
  if(um) um.classList.toggle('is-disabled', !hist.undo.length);
  if(rm) rm.classList.toggle('is-disabled', !hist.redo.length);
  if(l) l.classList.toggle('is-disabled', !ui.sel.length);
  ['del','indent','outdent'].forEach(function(a){ var b = $('#itemCmds [data-act="'+a+'"]'); if(b) b.classList.toggle('is-disabled', !ui.sel.length); });
  var vt = document.querySelectorAll('#tlCmds [data-vt]'), z;
  for(z = 0; z < vt.length; z++){ var kk = vt[z].getAttribute('data-vt'), on = kk === 'showLocks' ? P.view.showLocks !== false : kk === 'periodBand' ? P.view.periodBand !== false : kk === 'periodTint' ? P.view.periodTint !== false : kk === 'markersOn' ? !P.view.markersOff : kk === 'barsOn' ? !P.view.barsOff : !!P.view[kk]; vt[z].classList.toggle('on', on); vt[z].setAttribute('aria-pressed', String(on)); }
  mosRefresh();
  var ph = document.querySelectorAll('#tlCmds [data-ph]'), q;
  for(q = 0; q < ph.length; q++){ var po = prefs.todayHl !== false; ph[q].classList.toggle('on', po); ph[q].setAttribute('aria-pressed', String(po)); }
  var sp = document.querySelectorAll('#tlCmds [data-pk]');
  for(q = 0; q < sp.length; q++) sp[q].setAttribute('aria-pressed', String(prefs[sp[q].getAttribute('data-pk')] === sp[q].getAttribute('data-vv')));
  var sl = document.querySelectorAll('#tlCmds [data-lv]'), cl = currentShowLevel(), mx = Math.min(5, maxGroupLevel() + 1);
  for(q = 0; q < sl.length; q++){ var ln = +sl[q].getAttribute('data-lv'); sl[q].setAttribute('aria-pressed', String(ln === cl)); sl[q].classList.toggle('dim', ln > mx); }
  var sv = document.querySelectorAll('#tlCmds [data-vk]');
  for(q = 0; q < sv.length; q++){ var vk = sv[q].getAttribute('data-vk'), cur = P.view[vk] || (vk === 'groupMode' ? 'compact' : 'weeks'); sv[q].setAttribute('aria-pressed', String(cur === sv[q].getAttribute('data-vv'))); }
}

function openActLog(){
  var d = $('#dlgAct'), b = $('#actBody'), t = h('table'), r, k;
  b.textContent = '';
  r = h('tr',null, h('th',{ text:'Data e ora' }), h('th',{ text:'Attività' })); t.appendChild(r);
  if(!ACT.length) t.appendChild(h('tr',null, h('td',{ class:'t', text:'' }), h('td',{ text:'Nessuna attività registrata.' })));
  for(k = ACT.length - 1; k >= 0; k--){
    var a = ACT[k], dt = new Date(a.t);
    t.appendChild(h('tr',{ class:a.kind === 'mod' ? '' : (a.kind === 'file' ? 'f' : 'u') }, h('td',{ class:'t', text:fmtDate(dt)+', '+pad(dt.getHours())+':'+pad(dt.getMinutes())+':'+pad(dt.getSeconds()) }), h('td',{ text:a.label })));
  }
  b.appendChild(t);
  if(d.showModal) d.showModal(); else d.setAttribute('open','');
}
function loadExample(){
  if(!confirmDiscard('l\'esempio sostituisce il progetto attuale e queste modifiche andranno perse')) return false;
  var np;
  try{ np = buildExample(); }catch(e){ toast('Esempio non disponibile: '+e.message, 5000); return false; }
  P = np; hist.undo.length = 0; hist.redo.length = 0; ui.px = null; ui.tlInit = false; ui.tlA = null; ui.tlHadDates = undefined;
  ui.sel = []; ui.anchor = null; ui.cell = null; ui.edit = null; ui.fileHandle = null; ui.fileName = null; ui.dirty = false; ui.unsaved = 0; ui.loadedCounter = 0;
  actLog('file', 'Aperto il progetto di esempio'); render();
  try{ tlGoToday(); }catch(e2){}
  toast('Progetto di esempio: modificalo liberamente, non è collegato ad alcun file.', 5200);
  closeStart(true);
  return true;
}
function openWelcome(){
  var d = $('#dlgWelcome'); if(!d) return;
  $('#wlPill').textContent = 'v'+APP.version; $('#wlNever').checked = !!prefs.welcomeOff;
  if(d.showModal) d.showModal(); else d.setAttribute('open','');
  var b = d.querySelector('.dlg-b'); if(b) b.scrollTop = 0;
  Array.prototype.forEach.call(document.querySelectorAll('#wlRows .wl-track'), function(t){ t.scrollLeft = 0; }); wlNavState(); var nm = $('#wlName'); if(nm) nm.removeAttribute('open');
  var st = $('#wlStart'); if(st) st.focus();
}
var WL_SVG = function(inner){ return '<svg class="wl-ani" viewBox="0 0 160 84" aria-hidden="true">'+inner+'</svg>'; };
var WL_ROWS = [
  { title:'Per iniziare', sub:'quattro gesti per lavorare subito', cards:[
  ['Disegna e annota', WL_SVG('<line class="w-ax" x1="0" y1="78" x2="160" y2="78"/><rect x="14" y="8" width="72" height="5" rx="2.5" fill="#f5b301" opacity=".75"/><rect class="w-bar a-b1" x="14" y="26" width="86" height="13" rx="4"/><polygon class="a-cur" points="98,36 98,52 103,48 108,56 111,54 106,46 112,45" fill="var(--text)"/><rect class="w-bar2 a-b2" x="44" y="56" width="60" height="12" rx="4"/><g class="a-flag"><line x1="128" y1="10" x2="128" y2="70" stroke="#f58220" stroke-width="1.5"/><polygon points="128,10 146,15 128,21" fill="#f58220"/></g>'),
    'Trascina sulla riga vuota per disegnare una barra. I tasti 1, 2, 3 e 4 scelgono il tipo (attività, milestone, indicazione, attesa) prima o durante il disegno; il simbolo accanto al puntatore mostra quale stai per disegnare.'],
  ['Seleziona', WL_SVG('<line class="w-ax" x1="0" y1="78" x2="160" y2="78"/><rect class="w-bar2" x="14" y="12" width="60" height="11" rx="4"/><rect class="w-bar" x="40" y="30" width="70" height="11" rx="4"/><rect class="w-bar" x="70" y="48" width="64" height="11" rx="4"/><rect class="m-q" x="30" y="24" width="112" height="42" rx="3" fill="var(--accent)" fill-opacity=".14" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="4 3"/>'),
    'Trascina su un\'area vuota della timeline per selezionare più barre. Nel pannello Item, Alt+trascina seleziona più righe.'],
  ['Collega', WL_SVG('<line class="w-ax" x1="0" y1="78" x2="160" y2="78"/><rect class="w-bar" x="12" y="14" width="58" height="12" rx="4"/><rect class="w-bar2" x="86" y="50" width="62" height="12" rx="4"/><path class="w-lnk l-d" d="M70 20 H78 V56 H86" marker-end="url(#wlar)"/><text class="w-tx" x="84" y="22">Maiusc + trascina</text>'),
    'Tieni premuto Maiusc e trascina da una barra a un\'altra: nasce una dipendenza. Tipo e ritardo si regolano in seguito.'],
  ['Cambia l\'etichetta', WL_SVG('<line class="w-ax" x1="0" y1="78" x2="160" y2="78"/><rect class="w-bar" x="20" y="30" width="120" height="16" rx="5"/><text class="w-tx rv-a" x="30" y="41" style="fill:#fff">Posa cavi</text><text class="w-tx rv-b" x="30" y="41" style="fill:#fff">Fase A</text><text class="w-tx" x="20" y="64">nome dell\'item: Posa cavi</text>'),
    'Doppio clic su una barra o sulla sua etichetta: cambi il testo mostrato sulla timeline senza modificare il nome dell\'item.'],
  ['Esporta e copia', WL_SVG('<rect class="w-pg" x="22" y="8" width="56" height="68" rx="5"/><rect class="w-bar2" x="30" y="20" width="30" height="6" rx="2"/><rect class="w-bar2" x="38" y="32" width="30" height="6" rx="2"/><rect class="w-bar2" x="30" y="44" width="22" height="6" rx="2"/><g class="e-ar"><path d="M112 20 V44 M102 36 L112 46 L122 36" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g><text class="w-tx" x="92" y="64">PNG · PDF · copia</text>'),
    'Copia l\'immagine con un clic e incollala in un\'email o in una presentazione. Oppure PNG, JPEG, SVG, PDF ed Excel, con otto layout e sfondo trasparente.']
  ]},
  { title:'Per andare più a fondo', sub:'funzioni che fanno risparmiare tempo', cards:[
  ['Date bloccate', WL_SVG('<line class="w-ax" x1="0" y1="78" x2="160" y2="78"/><line x1="96" y1="8" x2="96" y2="72" stroke="#e5384a" stroke-width="1.5" stroke-dasharray="3 2"/><rect class="w-bar s-k" x="20" y="28" width="76" height="14" rx="4"/><g transform="translate(100 24)" fill="none" stroke="var(--text)" stroke-width="1.6"><rect x="0" y="8" width="14" height="11" rx="2" fill="var(--panel)"/><path d="M3 8 V5 a4 4 0 0 1 8 0 V8"/></g><rect class="w-bar2" x="40" y="54" width="60" height="11" rx="4"/>'),
    'Blocca l\'inizio o la fine di un\'attività con il lucchetto: quella data resta ferma anche se trascini o colleghi altre barre.'],
  ['Ore e persone', WL_SVG('<line class="w-ax" x1="0" y1="78" x2="160" y2="78"/><rect class="w-bar" x="14" y="16" width="70" height="12" rx="4"/><text class="w-tx" x="92" y="26">8 h × 3 pers.</text><rect class="w-bar r-1" x="14" y="40" width="110" height="9" rx="3" fill="#2fb457"/><text class="w-tx" x="14" y="68" style="fill:var(--text);font-weight:700">ore-uomo: giorni × ore × pers.</text>'),
    'Indica ore al giorno e persone per ogni attività: le ore-uomo si calcolano da sole. L\'ordine delle colonne si sceglie dal pannello Colonne.'],
  ['Excel in andata e ritorno', WL_SVG('<rect class="w-pg" x="14" y="8" width="132" height="62" rx="5"/><rect x="14" y="8" width="132" height="12" rx="5" fill="#1f7a46"/><line x1="52" y1="20" x2="52" y2="70" stroke="var(--line)"/><rect class="w-bar2" x="20" y="28" width="26" height="5" rx="2"/><rect class="w-bar2" x="20" y="42" width="22" height="5" rx="2"/><rect class="w-bar2" x="20" y="56" width="26" height="5" rx="2"/><rect class="w-bar a-b1" x="58" y="27" width="46" height="7" rx="2"/><rect class="w-bar a-b2" x="76" y="41" width="50" height="7" rx="2"/><rect class="w-bar a-b3" x="96" y="55" width="40" height="7" rx="2"/>'),
    'Esporta in Excel la tabella con un calendario a barre, oppure scarica il modello dal menu di salvataggio: compilato da altri, si reimporta come nuovo progetto, con l\'elenco degli errori prima di confermare.'],
  ['Calendario rispettato', WL_SVG('<line class="w-ax" x1="0" y1="78" x2="160" y2="78"/><rect x="62" y="6" width="24" height="68" fill="var(--muted)" opacity=".16"/><text class="w-tx" x="64" y="82">sab dom</text><rect class="w-bar" x="12" y="28" width="50" height="14" rx="4"/><rect class="w-bar" x="86" y="28" width="56" height="14" rx="4"/><path d="M62 35 H86" stroke="var(--muted)" stroke-width="1.4" stroke-dasharray="3 3"/>'),
    'Le barre possono interrompersi nei giorni non lavorativi (fine settimana, festività) seguendo il calendario del progetto. Si attiva dal pannello Mostra.'],
  ['Su smartphone', WL_SVG('<rect x="58" y="4" width="44" height="76" rx="8" fill="var(--panel)" stroke="var(--muted)" stroke-width="1.6"/><g class="ph-s"><rect class="w-bar" x="64" y="16" width="26" height="6" rx="2"/><rect class="w-bar2" x="72" y="28" width="24" height="6" rx="2"/><rect class="w-bar" x="66" y="40" width="22" height="6" rx="2"/><rect class="w-bar2" x="76" y="52" width="20" height="6" rx="2"/><rect class="w-bar" x="68" y="64" width="24" height="6" rx="2"/><rect class="w-bar2" x="64" y="76" width="26" height="6" rx="2"/></g>'),
    'Dal telefono il progetto si consulta: scorri le barre e leggi le date. La modifica è pensata per il computer.'],
  ['Scorciatoie da tastiera', WL_SVG('<g stroke="var(--muted)" stroke-width="1.4"><rect class="k-1" x="18" y="22" width="36" height="30" rx="6" fill="var(--panel)"/><rect class="k-2" x="62" y="22" width="36" height="30" rx="6" fill="var(--panel)"/><rect class="k-3" x="106" y="22" width="36" height="30" rx="6" fill="var(--panel)"/></g><g class="w-tx" text-anchor="middle" style="fill:var(--text);font-weight:700"><text x="36" y="42">Ctrl</text><text x="80" y="42">Alt</text><text x="124" y="42">Z</text></g><text class="w-tx" x="18" y="72">Guida (?) › Scorciatoie</text>'),
    'Le scorciatoie sono elencate e personalizzabili: apri la Guida (?) in alto e scegli «Scorciatoie da tastiera».'],
  ['Gruppi leggibili', WL_SVG('<rect class="g-tint" x="8" y="6" width="144" height="72" rx="8" fill="var(--accent)"/><rect x="8" y="6" width="3" height="72" rx="1.5" fill="var(--accent)"/><text class="w-tx" x="18" y="19" style="font-weight:700;fill:var(--text)">Fase 1</text><rect class="w-bar a-b1" x="20" y="28" width="60" height="11" rx="4"/><rect class="w-bar a-b2" x="52" y="46" width="56" height="11" rx="4"/><rect class="w-bar a-b3" x="94" y="64" width="46" height="9" rx="4"/>'),
    'Gruppi a più livelli con date e avanzamento calcolati, quattro stili grafici, colore e tinta di fondo.'],
  ['Controlla il piano', WL_SVG('<rect class="w-ghost" x="22" y="12" width="70" height="13" rx="4"/><rect class="w-bar b-act" x="22" y="32" width="70" height="13" rx="4"/><text class="w-tx" x="24" y="9">baseline</text><text class="w-tx a-l" x="122" y="43" style="fill:#e5384a">+3 g</text><rect class="w-bar c-1" x="22" y="58" width="96" height="12" rx="4"/><text class="w-tx" x="24" y="80">scadenza</text>'),
    'Baseline con scostamenti e scadenze segnalate quando la fine prevista le supera.'],
  ['Calendari su misura', WL_SVG('<g class="w-tx"><text x="6" y="14">Sett.</text></g><rect class="k-sw" x="6" y="18" width="20" height="24" rx="4" fill="var(--accent)" opacity=".28"/><g class="w-tx" text-anchor="middle"><text x="16" y="34">&#8722;1</text><text x="38" y="34">1</text><text x="60" y="34">2</text><text x="82" y="34">3</text><text x="104" y="34">4</text><text x="126" y="34">5</text><text x="148" y="34">6</text></g><g fill="none" stroke="var(--line)"><rect x="6" y="18" width="20" height="24" rx="4"/><rect x="28" y="18" width="20" height="24" rx="4"/><rect x="50" y="18" width="20" height="24" rx="4"/><rect x="72" y="18" width="20" height="24" rx="4"/><rect x="94" y="18" width="20" height="24" rx="4"/><rect x="116" y="18" width="20" height="24" rx="4"/><rect x="138" y="18" width="20" height="24" rx="4"/></g><g fill="var(--muted)"><rect x="6" y="54" width="9" height="9" rx="2" opacity=".85"/><rect x="18" y="54" width="9" height="9" rx="2" opacity=".85"/><rect x="30" y="54" width="9" height="9" rx="2" opacity=".85"/><rect x="42" y="54" width="9" height="9" rx="2" opacity=".85"/><rect x="54" y="54" width="9" height="9" rx="2" opacity=".85"/><rect x="66" y="54" width="9" height="9" rx="2" opacity=".25"/><rect x="78" y="54" width="9" height="9" rx="2" opacity=".25"/><rect x="90" y="54" width="9" height="9" rx="2" opacity=".85"/><rect x="102" y="54" width="9" height="9" rx="2" opacity=".85"/><rect x="114" y="54" width="9" height="9" rx="2" opacity=".85"/></g><text class="w-tx" x="6" y="76">calendario reale o virtuale (G1, G2…)</text>'),
    'Calendario lavorativo con festività ed eccezioni, o virtuale a giorni numerati; settimane dall\'inizio lavori.'],
  ['Progetti in file e revisioni', WL_SVG('<path class="w-pg" d="M30 8 H58 L72 22 V74 H30 Z"/><path d="M58 8 V22 H72" fill="none" stroke="var(--muted)" stroke-width="1.5"/><rect class="w-bar2" x="38" y="34" width="26" height="5" rx="2"/><rect class="w-bar2" x="38" y="44" width="20" height="5" rx="2"/><text class="w-tx" x="30" y="82" style="font-size:8px">progetto.json</text><rect x="88" y="30" width="58" height="24" rx="12" fill="var(--accent2)" stroke="var(--accent)"/><text class="w-tx rv-a" x="117" y="46" text-anchor="middle" style="fill:var(--accent);font-weight:700;font-size:11px">Rev. 1.0</text><text class="w-tx rv-b" x="117" y="46" text-anchor="middle" style="fill:var(--accent);font-weight:700;font-size:11px">Rev. 1.1</text>'),
    'Ogni progetto è un file JSON tuo; le revisioni emesse (Rev. 1.0, 1.1…) restano nel registro.'],
  ['Personalizza', WL_SVG('<rect class="w-bar p-bar" x="10" y="12" width="96" height="12" rx="4"/><rect class="w-bar p-bar d2" x="34" y="32" width="84" height="12" rx="4"/><rect class="w-bar p-bar d3" x="62" y="52" width="80" height="12" rx="4"/><circle cx="16" cy="76" r="4" fill="#2f7df6"/><circle cx="30" cy="76" r="4" fill="#f58220"/><circle cx="44" cy="76" r="4" fill="#2fb457"/><circle cx="58" cy="76" r="4" fill="#8b5cf6"/><circle cx="72" cy="76" r="4" fill="#e5384a"/>'),
    '40 colori in quattro livelli ordinati per tonalità, temi chiaro e scuro, carattere, densità e scorciatoie da tastiera personalizzabili.']
  ]}
];
function closeWelcome(){
  var d = $('#dlgWelcome'); if(!d) return;
  prefs.welcomeOff = !!$('#wlNever').checked; savePrefs();
  if(d.close) d.close(); else d.removeAttribute('open');
  wlAfter();
}
/* all'avvio la finestra di benvenuto è seguita dal menu iniziale (nuovo, cartella condivisa, file del computer); aperta dal menu ? non concatena nulla */
function wlAfter(){
  if(ui.wlChain){ ui.wlChain = false; if(!prefs.startOff){ openStart(); return; } }
  pulseQuick();
}
/* progetto nuovo o vuoto: il campo «Vai a data» lampeggia finché non viene usato (massimo 10 s) */
function pulseQuick(){
  var gq = $('#gtQuick');
  if(gq && !P.items.some(function(x){ return x.start; })){ gq.classList.add('pulse'); setTimeout(function(){ gq.classList.remove('pulse'); }, 10000); }
}
function wlNavState(){
  var trs = document.querySelectorAll('#wlRows .wl-track'), k;
  for(k = 0; k < trs.length; k++){ var tr = trs[k]; if(!tr._pv) continue; tr._pv.disabled = tr.scrollLeft < 4; tr._nx.disabled = tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 4; }
}
function initWelcome(){
  $('#wlLogo').innerHTML = $('#abLogo').innerHTML;
  var rows = $('#wlRows'); rows.textContent = '';
  WL_ROWS.forEach(function(rw, k){
    var tr = h('div',{ class:'wl-track', tabindex:'0', role:'region', 'aria-label':rw.title, 'data-wlt':String(k) });
    var pv = h('button',{ type:'button', class:'wl-nav pv', 'aria-label':'Scheda precedente: '+rw.title }), nx = h('button',{ type:'button', class:'wl-nav nx', 'aria-label':'Scheda successiva: '+rw.title });
    pv.innerHTML = '<svg viewBox="0 0 16 16"><path d="M10 3 L5 8 L10 13"/></svg>'; nx.innerHTML = '<svg viewBox="0 0 16 16"><path d="M6 3 L11 8 L6 13"/></svg>';
    rw.cards.forEach(function(c){ var d = h('div',{ class:'wl-card', role:'group', 'aria-label':c[0] }); d.innerHTML = c[1]; d.appendChild(h('h4',{ text:c[0] })); d.appendChild(h('p',{ text:c[2] })); tr.appendChild(d); });
    function go(dir){ var cw = (tr.firstChild ? tr.firstChild.offsetWidth : 260) + 12; tr.scrollBy({ left:dir * cw, behavior:'smooth' }); }
    pv.addEventListener('click', function(){ go(-1); }); nx.addEventListener('click', function(){ go(1); });
    tr.addEventListener('scroll', wlNavState);
    tr._pv = pv; tr._nx = nx;
    rows.appendChild(h('div',{ class:'wl-rt' }, rw.title, h('small',{ text:rw.sub })));
    rows.appendChild(h('div',{ class:'wl-car' }, pv, tr, nx));
  });
  window.addEventListener('resize', wlNavState);
  $('#wlStart').addEventListener('click', closeWelcome);
  $('#wlExample').addEventListener('click', function(){ ui.wlChain = false; closeWelcome(); loadExample(); });
  $('#wlPriv').addEventListener('click', function(){ openAbout(true); });
  $('#dlgWelcome').addEventListener('cancel', function(){ prefs.welcomeOff = !!$('#wlNever').checked; savePrefs(); setTimeout(wlAfter, 0); });
  /* all'avvio: non nei browser automatizzati (test), salvo ?welcome=1 */
  var force = /[?&]welcome=1\b/.test(location.search), forceS = /[?&]start=1\b/.test(location.search);
  if(!prefs.flowV){ prefs.welcomeOff = false; prefs.flowV = 2; savePrefs(); }   /* 0.16.1: una tantum, la casella «non mostrare più» salvata dalla 0.14 non nasconde più il benvenuto */
  if(force){ if(!prefs.welcomeOff) openWelcome(); }
  else if(forceS){ if(!prefs.startOff) openStart(); }
  else if(!navigator.webdriver || /[?&]launch=1\b/.test(location.search)){ if(!prefs.welcomeOff){ ui.wlChain = true; openWelcome(); } else if(!prefs.startOff) openStart(); }   /* benvenuto, poi menu iniziale */
}
