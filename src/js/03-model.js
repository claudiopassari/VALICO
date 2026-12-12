/* ===================== Modello dati ===================== */
function defMarker(kind,name,color){ return { uid:uid(), kind:kind, name:name, color:{c:color,v:1}, date:null, dateEnd:null }; }
/* Inizio lavori, Fine lavori e Oggi sono funzioni del programma: esistono sempre, anche se il file non li contiene (il file ne conserva solo colore, nome e data manuale) */
function ensureSysMarkers(p){
  var want = [['start','Inizio lavori','verde'],['end','Fine lavori','rosso'],['today','Oggi','blu']], miss = [];
  if(!Array.isArray(p.markers)) p.markers = [];
  want.forEach(function(w){ if(!p.markers.some(function(m){ return m && m.kind === w[0]; })) miss.push(defMarker(w[0], w[1], w[2])); });
  if(miss.length) p.markers = miss.concat(p.markers);
}
function newProject(kind){
  var now = new Date().toISOString(), pj = newProjectBase(now);
  if(kind === 'roadmap'){   /* 0.14.0: tipo Roadmap, valori proposti: scala a mesi e colonne essenziali (Nome, Inizio, Fine, Scadenza) */
    pj.project.kind = 'roadmap';
    pj.view.scale = 'months';
    pj.view.hiddenColumns = pj.view.hiddenColumns.concat(['dur']);
    pj.view.shownColumns = ['deadline'];
  }
  return pj;
}
function newProjectBase(now){
  return {
    schemaVersion: APP.schema,
    app: { name:APP.name, version:APP.version, author:APP.author },
    project: { id:uid(), title:'Nuovo progetto', kind:'schedule' },
    saveCounter: 0,
    rev: null,
    revState: 'draft',
    revLog: [],
    createdAt: now, lastSavedAt: null,
    calendar: { type:'real', workingDays:[1,2,3,4,5], exceptions:[], country:'IT', hoursPerDay:8, virtualAnchor:null, projectStart:null, projectEnd:null, projectStartLock:false, projectEndLock:false },
    items: [], assignees: [], periods: [], baselines: [], activeBaseline: null, exportProfiles: [],
    markers: [ defMarker('start','Inizio lavori','verde'), defMarker('end','Fine lavori','rosso'), defMarker('today','Oggi','blu') ],
    view: { marginBeforeWeeks:1, marginAfterWeeks:3, scale:'weeks', groupMode:'compact', hiddenColumns:['progress','assignee','notes','label','preds'], hdrLevels:{ week:false, wprog:true } }
  };
}
function newItem(name){
  return { uid:uid(), type:'task', level:1, name:name||'', start:null, end:null, duration:null,
    lockStart:false, lockEnd:false, progress:0, assignee:'', hoursPerDay:null, crew:null, deadline:null, color:null,
    barLabel:'', notes:'', predecessors:[], parts:[], baseline:{}, collapsed:false };
}
function nextRev(r, kind){ if(!r) return { major:1, minor:0 }; return kind==='major' ? { major:r.major+1, minor:0 } : { major:r.major, minor:r.minor+1 }; }
function revText(r){ return r ? r.major+'.'+r.minor : '—'; }
function baseName(n){ return String(n||'').replace(/\.json$/i,'').replace(/_Rev\d+\.\d+$/i,''); }
function revFileName(base, r){ return safeName(baseName(base))+'_Rev'+r.major+'.'+r.minor+'.json'; }

function prepareSave(src, opts){
  var out = clone(src), now = opts.now || new Date(), iso = now.toISOString();
  out.schemaVersion = APP.schema;
  out.app = { name:APP.name, version:APP.version, author:APP.author };
  out.saveCounter = (src.saveCounter||0) + 1;
  out.lastSavedAt = iso;
  if(opts.issue){
    out.rev = nextRev(src.rev, opts.issue.kind);
    out.revLog.push({ major:out.rev.major, minor:out.rev.minor, issuedAt:iso, author:opts.issue.author||'', company:opts.issue.company||'', note:opts.issue.note||'' });
    out.revState = 'issued';
  } else if(src.rev && opts.modified){ out.revState = 'draft'; }
  return out;
}

function normalizeLoaded(obj){
  if(!obj || typeof obj!=='object' || Array.isArray(obj)) throw new Error('Il file non è un progetto valido.');
  if(typeof obj.schemaVersion!=='number') throw new Error('Il file non è un progetto di questa applicazione (manca la versione dello schema).');
  if(obj.schemaVersion > APP.schema) throw new Error('Il file è stato creato con una versione più recente dell\'applicazione (schema '+obj.schemaVersion+').');
  if(!Array.isArray(obj.items)) throw new Error('Il file non contiene l\'elenco degli item.');
  if(obj.items.length > MAX_ITEMS) throw new Error('Il file contiene troppi item (massimo '+MAX_ITEMS+').');
  if(obj.schemaVersion < 2){   /* migrazione dallo schema 1: revisione tecnica, versione e registro */
    obj = Object.assign({}, obj);
    obj.saveCounter = obj.revision;
    obj.revLog = (Array.isArray(obj.versionLog) ? obj.versionLog : []).filter(function(e){ return e && typeof e==='object'; }).map(function(e){
      return { major:e.major, minor:e.minor, issuedAt:e.savedAt, author:e.author, note:e.note };
    });
    var le = obj.revLog.length ? obj.revLog[obj.revLog.length-1] : null;
    obj.rev = le ? { major:le.major, minor:le.minor } : null;
    obj.revState = 'draft';
    delete obj.revision; delete obj.version; delete obj.versionLog;
  }
  var base = newProject(), p = {}, k;
  for(k in base) p[k] = base[k];
  for(k in obj) p[k] = obj[k];
  p.project = Object.assign({}, base.project, obj.project||{});
  p.calendar = Object.assign({}, base.calendar, obj.calendar||{});
  if(!(typeof p.calendar.projectStart==='string' && /^\d{4}-\d{2}-\d{2}$/.test(p.calendar.projectStart))) p.calendar.projectStart = null;
  if(!(typeof p.calendar.projectEnd==='string' && /^\d{4}-\d{2}-\d{2}$/.test(p.calendar.projectEnd))) p.calendar.projectEnd = null;
  p.calendar.projectStartLock = p.calendar.projectStartLock === true; p.calendar.projectEndLock = p.calendar.projectEndLock === true;
  p.view = Object.assign({}, base.view, obj.view||{});
  p.app = { name:APP.name, version:APP.version, author:APP.author };
  var rv = obj.rev;
  p.schemaVersion = APP.schema;
  p.rev = rv && Number.isInteger(rv.major) && rv.major>=0 && Number.isInteger(rv.minor) && rv.minor>=0 ? { major:rv.major, minor:rv.minor } : null;
  p.saveCounter = Number.isInteger(obj.saveCounter) && obj.saveCounter>=0 ? obj.saveCounter : 0;
  p.revState = p.rev && obj.revState==='issued' ? 'issued' : 'draft';
  p.project.id = typeof p.project.id==='string' && p.project.id ? p.project.id : uid();
  ensureSysMarkers(p);
  p.project.title = typeof p.project.title==='string' && p.project.title ? p.project.title : 'Nuovo progetto';
  p.project.kind = p.project.kind === 'roadmap' ? 'roadmap' : 'schedule';   /* 0.14.0: i file precedenti non hanno il tipo: sono cronoprogrammi */
  ['assignees','periods','baselines','markers','exportProfiles'].forEach(function(f){ if(!Array.isArray(p[f])) p[f] = clone(base[f]); });
  p.periods.forEach(function(pr){ if(pr && pr.lane !== undefined && !(typeof pr.lane === 'number' && isFinite(pr.lane) && pr.lane >= 0)) delete pr.lane; });
  if(p.calendar.type !== 'virtual') p.markers.forEach(function(m){   /* 0.8.8: la data di inizio/fine lavori vive nel Calendario; il marker ne è solo la rappresentazione */
    if(!m || (m.kind !== 'start' && m.kind !== 'end') || !m.date) return;
    var fld = m.kind === 'start' ? 'projectStart' : 'projectEnd';
    if(!p.calendar[fld] && /^\d{4}-\d{2}-\d{2}$/.test(m.date)) p.calendar[fld] = m.date;
    m.date = null;
  });
  p.revLog = (Array.isArray(obj.revLog) ? obj.revLog : []).filter(function(e){ return e && typeof e==='object'; }).map(function(e){
    return { major:Number.isInteger(e.major)?e.major:0, minor:Number.isInteger(e.minor)?e.minor:0,
      issuedAt: typeof e.issuedAt==='string'?e.issuedAt:'', author:typeof e.author==='string'?e.author:'', company:typeof e.company==='string'?e.company:'', note:typeof e.note==='string'?e.note:'' };
  });
  var seen = {};
  p.items = obj.items.map(function(it){
    var o = Object.assign(newItem(''), (it && typeof it==='object') ? it : {});
    if(typeof o.uid!=='string' || !o.uid || seen[o.uid]) o.uid = uid();
    seen[o.uid] = true;
    o.level = Math.min(5, Math.max(1, Number.isInteger(o.level)?o.level:1));
    o.name = typeof o.name==='string' ? o.name : '';
    o.crew = Number.isInteger(o.crew) && o.crew >= 1 && o.crew <= 99 ? o.crew : null;
    o.deadline = typeof o.deadline==='string' && /^\d{4}-\d{2}-\d{2}$/.test(o.deadline) ? o.deadline : null;
    return o;
  });
  sanitizeUids(p);
  finalize(p);
  return p;
}
/* sicurezza: gli identificativi finiscono in attributi HTML; un file manipolato non può iniettarvi markup. Solo i valori non conformi vengono rigenerati, con i riferimenti allineati. */
var UID_OK = /^[A-Za-z0-9_.:-]{1,64}$/;
function sanitizeUids(p){
  var map = {}, any = false;
  p.items.forEach(function(it){ if(!UID_OK.test(it.uid)){ var n = uid(); map[it.uid] = n; it.uid = n; any = true; } });
  if(any){
    var rm = function(u){ return Object.prototype.hasOwnProperty.call(map, u) ? map[u] : u; };
    p.items.forEach(function(it){
      if(Array.isArray(it.predecessors)) it.predecessors.forEach(function(d){ if(d && typeof d.uid === 'string') d.uid = rm(d.uid); });
      if(Array.isArray(it.covers)) it.covers = it.covers.map(function(u){ return typeof u === 'string' ? rm(u) : u; });
    });
    (p.baselines || []).forEach(function(b){ if(b && b.d && typeof b.d === 'object'){ var nd = {}; Object.keys(b.d).forEach(function(k){ nd[rm(k)] = b.d[k]; }); b.d = nd; } });
  }
  [p.markers, p.periods, p.baselines].forEach(function(arr){ (arr || []).forEach(function(x){ if(x && !(typeof x.uid === 'string' && UID_OK.test(x.uid))){ var n = uid(); if(arr === p.baselines && p.activeBaseline === x.uid) p.activeBaseline = n; x.uid = n; } }); });
  if(typeof p.activeBaseline === 'string' && !UID_OK.test(p.activeBaseline)) p.activeBaseline = null;
}

