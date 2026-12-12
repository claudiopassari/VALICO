/* ===================== Utilità ===================== */
function $(s,r){ return (r||document).querySelector(s); }
function h(tag, attrs){
  var e = document.createElement(tag), i, k, v;
  if(attrs){ for(k in attrs){ v = attrs[k]; if(v==null || v===false) continue;
    if(k==='class') e.className = v;
    else if(k==='text') e.textContent = v;
    else if(k.slice(0,2)==='on') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v===true ? '' : v); } }
  for(i=2;i<arguments.length;i++) append(e, arguments[i]);
  return e;
}
function append(e,c){
  if(c==null || c===false) return;
  if(Array.isArray(c)){ c.forEach(function(x){ append(e,x); }); return; }
  e.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
}
var iconCache = {};
function icon(name){
  var t = iconCache[name];
  if(!t){ var w = document.createElement('span'); w.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[name]+'</svg>'; t = iconCache[name] = w.firstChild; }
  return t.cloneNode(true);
}
function uid(){
  if(typeof crypto!=='undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){ var r=Math.random()*16|0; return (c==='x'?r:(r&3|8)).toString(16); });
}
function pad(n){ return (n<10?'0':'')+n; }
function fmtDate(d){ return d.getDate()+' '+MESI[d.getMonth()]+' '+String(d.getFullYear()).slice(2); }
function fmtTime(d){ return pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()); }
function fmtDT(iso){ var d = new Date(iso); return isNaN(d) ? '—' : fmtDate(d)+', '+fmtTime(d); }
function ago(iso){
  if(!iso) return 'mai';
  var s = Math.max(0, Math.round((Date.now()-new Date(iso).getTime())/1000));
  if(isNaN(s)) return '—';
  if(s<60) return 'meno di un minuto fa';
  if(s<3600) return Math.floor(s/60)+' min fa';
  if(s<86400) return Math.floor(s/3600)+' h fa';
  return Math.floor(s/86400)+' g fa';
}
function safeName(t){ return String(t||'Progetto').replace(/[\\\/:*?"<>|]+/g,'_').trim() || 'Progetto'; }
var clone = function(v){ return v===undefined ? undefined : JSON.parse(JSON.stringify(v)); };

