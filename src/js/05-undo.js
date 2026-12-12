/* ===================== Annulla e ripeti (differenze) ===================== */
function kindOf(v){ return v===null ? 'null' : Array.isArray(v) ? 'array' : typeof v; }
function diff(a,b,path,out){
  if(a===b) return;
  var ka = kindOf(a), kb = kindOf(b), i, m, keys;
  if(ka!==kb || (ka!=='object' && ka!=='array')){ out.push({ p:path.slice(), o:clone(a), n:clone(b) }); return; }
  if(ka==='array'){
    m = Math.min(a.length,b.length);
    for(i=0;i<m;i++){ path.push(i); diff(a[i],b[i],path,out); path.pop(); }
    for(i=m;i<Math.max(a.length,b.length);i++) out.push({ p:path.concat(i), o:clone(a[i]), n:clone(b[i]) });
    if(a.length!==b.length) out.push({ p:path.slice(), len:true, o:a.length, n:b.length });
    return;
  }
  keys = Object.keys(a);
  keys.forEach(function(k){
    if(!(k in b)) out.push({ p:path.concat(k), o:clone(a[k]), n:undefined });
    else { path.push(k); diff(a[k],b[k],path,out); path.pop(); }
  });
  Object.keys(b).forEach(function(k){ if(!(k in a)) out.push({ p:path.concat(k), o:undefined, n:clone(b[k]) }); });
}
function getAt(root,path){ var o = root, i; for(i=0;i<path.length;i++) o = o[path[i]]; return o; }
function setAt(root,path,val){
  var parent = getAt(root,path.slice(0,-1)), k = path[path.length-1];
  if(val===undefined) delete parent[k]; else parent[k] = val;
}
function applyChanges(root,changes,dir){
  var list = dir==='fwd' ? changes : changes.slice().reverse();
  list.forEach(function(c){
    var v = dir==='fwd' ? c.n : c.o;
    if(c.len) getAt(root,c.p).length = v; else setAt(root,c.p,clone(v));
  });
}

