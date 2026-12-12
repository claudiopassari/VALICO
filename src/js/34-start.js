/* ===================== 0.14.0 · Schermata iniziale e tipo di progetto ===================== */
var KINDS = [
  ['schedule', 'Cronoprogramma', 'Diagramma di Gantt: attività con durata, collegamenti, avanzamento, ore e persone. Per programmare e controllare i lavori.',
    '<svg viewBox="0 0 160 72" aria-hidden="true"><line x1="6" y1="66" x2="154" y2="66" stroke="var(--line)"/><rect x="10" y="8" width="70" height="9" rx="4" fill="var(--accent)"/><rect x="40" y="24" width="62" height="9" rx="4" fill="var(--accent)" opacity=".7"/><rect x="74" y="40" width="54" height="9" rx="4" fill="var(--accent)" opacity=".5"/><path d="M80 17 V21 H40 M102 33 V37 H74" fill="none" stroke="var(--muted)" stroke-width="1.2" stroke-dasharray="2 2"/><polygon points="132,54 138,60 132,66 126,60" fill="#7a5bd6"/></svg>'],
  ['roadmap', 'Roadmap', 'Traguardi, fasi e scadenze lungo il tempo, senza il dettaglio delle attività. Per una presentazione direzionale.',
    '<svg viewBox="0 0 160 72" aria-hidden="true"><line x1="6" y1="34" x2="154" y2="34" stroke="var(--muted)" stroke-width="2"/><line x1="30" y1="28" x2="30" y2="18" stroke="var(--muted)" stroke-dasharray="2 2"/><rect x="16" y="9" width="28" height="6" rx="3" fill="var(--muted)" opacity=".5"/><line x1="76" y1="40" x2="76" y2="50" stroke="var(--muted)" stroke-dasharray="2 2"/><line x1="128" y1="27" x2="128" y2="17" stroke="var(--muted)" stroke-dasharray="2 2"/><rect x="112" y="8" width="32" height="6" rx="3" fill="var(--muted)" opacity=".5"/><circle cx="30" cy="34" r="6" fill="#7a5bd6"/><circle cx="76" cy="34" r="4.5" fill="#1f9d6b"/><circle cx="128" cy="34" r="7" fill="#d9822b"/><rect x="62" y="50" width="30" height="6" rx="3" fill="var(--muted)" opacity=".5"/><rect x="6" y="60" width="52" height="8" rx="3" fill="var(--muted)" opacity=".35"/><rect x="61" y="60" width="93" height="8" rx="3" fill="var(--muted)" opacity=".35"/></svg>']
];
function projKind(p){ return p && p.project && p.project.kind === 'roadmap' ? 'roadmap' : 'schedule'; }
function kindName(k){ return k === 'roadmap' ? 'Roadmap' : 'Cronoprogramma'; }
function dlgShow(d){ if(d.showModal) d.showModal(); else d.setAttribute('open',''); }
function dlgHide(d){ if(d.close) d.close(); else d.removeAttribute('open'); }
var nwMode = 'new';
function nwCards(){
  var box = $('#nwCards'); if(!box || box.firstChild) return;
  KINDS.forEach(function(k){
    var lb = h('label',{ class:'kcard' }, h('input',{ type:'radio', name:'nwKind', value:k[0] }), h('b',{ text:k[1] }), k[0] === 'roadmap' ? h('span',{ class:'devtag', text:'In sviluppo' }) : null, h('small',{ text:k[2] }));
    lb.insertBefore((function(){ var w = document.createElement('div'); w.innerHTML = k[3]; return w.firstChild; })(), lb.querySelector('b'));
    lb.querySelector('input').addEventListener('change', nwSoon);
    box.appendChild(lb);
  });
}
function nwSoon(){ var r = document.querySelector('#dlgNew input[name="nwKind"]:checked'), n = $('#nwSoon'); if(n) n.style.display = r && r.value === 'roadmap' ? '' : 'none'; }
function openNewDlg(mode){
  var d = $('#dlgNew'); if(!d) return;
  nwCards(); nwMode = mode === 'change' ? 'change' : 'new';
  var cur = nwMode === 'change' ? projKind(P) : 'schedule', ch = nwMode === 'change';
  $('#nwTitle').textContent = ch ? 'Tipo di progetto' : 'Nuovo progetto';
  $('#nwInfo').textContent = ch ? 'Il cambio non modifica né cancella alcun dato: cambiano solo la rappresentazione e i valori proposti. Si può annullare con Ctrl+Z.' : 'Scegli il tipo di progetto. Si può cambiare in seguito senza perdere dati: i due tipi usano lo stesso file e gli stessi strumenti.';
  $('#nwGo').textContent = ch ? 'Applica' : 'Crea progetto';
  Array.prototype.forEach.call(d.querySelectorAll('input[name="nwKind"]'), function(r){ r.checked = r.value === cur; });
  nwSoon(); dlgShow(d);
  var c = d.querySelector('input[name="nwKind"]:checked'); if(c) c.focus();
}
function nwGo(){
  var r = document.querySelector('#dlgNew input[name="nwKind"]:checked'), k = r && r.value === 'roadmap' ? 'roadmap' : 'schedule', d = $('#dlgNew');
  if(nwMode === 'change'){
    dlgHide(d);
    if(k !== projKind(P)){ commit('Tipo di progetto: ' + kindName(k), function(p){ p.project.kind = k; }); toast('Tipo di progetto: ' + kindName(k), 3000); }
    return;
  }
  if(!confirmDiscard('il progetto attuale verrà sostituito da uno nuovo')) return;
  dlgHide(d); closeStart(true); createProject(k);
}
function openStart(){
  var d = $('#dlgStart'); if(!d) return;
  $('#stPill').textContent = 'v' + APP.version; $('#stNever').checked = !!prefs.startOff;
  dlgShow(d);
  var b = d.querySelector('.stact'); if(b) b.focus();
}
function closeStart(silent){
  var d = $('#dlgStart'); if(!d || !d.open) return;
  prefs.startOff = !!$('#stNever').checked; savePrefs(); dlgHide(d);
  if(!silent) pulseQuick();
}
function initStart(){
  var logo = $('#stLogo'); if(logo) logo.innerHTML = $('#abLogo').innerHTML;
  var list = $('#stList'); if(!list) return;
  [['plus','Nuovo progetto','Cronoprogramma o roadmap', function(){ openNewDlg('new'); }],
   ['layers','Apri da una cartella condivisa','Unità di rete o cartella sincronizzata (SharePoint, OneDrive): si sceglie il file dal selettore del sistema', function(){ openFlow(); }],
   ['open','Apri un file dal computer','Un progetto salvato su questo computer', function(){ openFlow(); }],
   ['bars','Progetto di esempio','Un cronoprogramma già compilato, per esplorare le funzioni', function(){ loadExample(); }]
  ].forEach(function(a){
    var b = h('button',{ type:'button', class:'stact', 'data-st':a[1] }, h('span',{ class:'sti' }, icon(a[0])), h('span',null, h('b',{ text:a[1] }), h('small',{ text:a[2] })));
    b.addEventListener('click', a[3]); list.appendChild(b);
  });
  $('#stClose').addEventListener('click', function(){ closeStart(false); });
  $('#dlgStart').addEventListener('cancel', function(){ prefs.startOff = !!$('#stNever').checked; savePrefs(); pulseQuick(); });
  $('#nwCancel').addEventListener('click', function(){ dlgHide($('#dlgNew')); });
  $('#nwGo').addEventListener('click', nwGo);
}

