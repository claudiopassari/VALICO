/* ===================== Calendario, date e durata (modulo 2) ===================== */
var DAYMS = 86400000;
var MESI_FULL = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
function toDN(iso){
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? Math.round(Date.UTC(+m[1], +m[2]-1, +m[3]) / DAYMS) : NaN;
}
function fromDN(n){ var d = new Date(n*DAYMS); return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate()); }
function dnWeekday(n){ return new Date(n*DAYMS).getUTCDay(); }
function dnYear(n){ return new Date(n*DAYMS).getUTCFullYear(); }
function todayISO(){ var d = new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
var VBASE = Math.round(Date.UTC(2001, 0, 1) / DAYMS);   /* giorno tecnico G1 del calendario virtuale (un lunedì) */
function virtOn(p){ p = p || (typeof P !== 'undefined' ? P : null); return !!(p && p.calendar && p.calendar.type === 'virtual'); }
function fmtReal(iso){
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? (+m[3])+' '+MESI[+m[2]-1]+' '+m[1].slice(2) : '';
}
function fmtISO(iso){
  if(virtOn() && /^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return 'G'+(toDN(iso) - VBASE + 1);
  return fmtReal(iso);
}
/* giorno di oggi nella timeline: nel calendario virtuale esiste solo con l'ancoraggio a una data reale (giorni feriali trascorsi) */
function todayDN(p){
  p = p || P;
  if(!virtOn(p)) return toDN(todayISO());
  var an = p.calendar.virtualAnchor; if(!an) return null;
  var a = toDN(an), t = toDN(todayISO()), n = 0, d, w;
  if(isNaN(a) || t < a) return null;
  for(d = a; d < t; d++){ w = dnWeekday(d); if(w !== 0 && w !== 6) n++; }
  return VBASE + n;
}
function todayV(){ var t = todayDN(); return t === null ? fromDN(VBASE) : fromDN(t); }
/* Pasqua: algoritmo di Meeus/Jones/Butcher (calendario gregoriano). */
function easterDN(y){
  var a = y%19, b = Math.floor(y/100), c = y%100, d = Math.floor(b/4), e = b%4, f = Math.floor((b+8)/25), g = Math.floor((b-f+1)/3),
      hh = (19*a+b-d-g+15)%30, i = Math.floor(c/4), k = c%4, l = (32+2*e+2*i-hh-k)%7, m = Math.floor((a+11*hh+22*l)/451),
      month = Math.floor((hh+l-7*m+114)/31), day = ((hh+l-7*m+114)%31)+1;
  return Math.round(Date.UTC(y, month-1, day)/DAYMS);
}
var holCache = {};
function holidaysIT(y){
  if(holCache[y]) return holCache[y];
  var s = {}, e = easterDN(y);
  [[0,1],[0,6],[3,25],[4,1],[5,2],[7,15],[10,1],[11,8],[11,25],[11,26]].forEach(function(md){ s[Math.round(Date.UTC(y,md[0],md[1])/DAYMS)] = true; });
  s[e] = true; s[e+1] = true;
  holCache[y] = s; return s;
}
var calRef = null, calKey = null, calCtxVal = null, calDirty = true;
function calInvalidate(){ calDirty = true; }
function calCtx(cal){
  if(!calDirty && cal === calRef) return calCtxVal;
  var key = JSON.stringify([cal.type, cal.workingDays, cal.exceptions, cal.country]);
  calDirty = false; calRef = cal;
  if(key === calKey) return calCtxVal;
  var days = {}, wd = Array.isArray(cal.workingDays) && cal.workingDays.length ? cal.workingDays : [1,2,3,4,5], ex = {};
  wd.forEach(function(d){ days[d] = true; });
  (cal.exceptions || []).forEach(function(x){ if(x && typeof x.date==='string'){ var n = toDN(x.date); if(!isNaN(n)) ex[n] = !!x.working; } });
  calKey = key; calCtxVal = { days:days, ex:ex, hol: cal.country==='IT', virt: cal.type==='virtual' };
  return calCtxVal;
}
function isHoliday(cal, dn){
  var c = calCtx(cal);
  if(c.virt || c.ex[dn] !== undefined) return false;
  return !!(c.hol && holidaysIT(dnYear(dn))[dn]);
}
function isWork(cal, dn){
  var c = calCtx(cal);
  if(c.virt) return true;
  if(c.ex[dn] !== undefined) return c.ex[dn];
  if(c.hol && holidaysIT(dnYear(dn))[dn]) return false;
  return c.days[dnWeekday(dn)] === true;
}
function nextWork(cal, dn){ var k = 0; while(!isWork(cal,dn) && k++ < 4000) dn++; return dn; }
function prevWork(cal, dn){ var k = 0; while(!isWork(cal,dn) && k++ < 4000) dn--; return dn; }
function addWork(cal, s, n){ var cur = s, rem = n-1, k = 0; while(rem > 0 && k++ < 400000){ cur++; if(isWork(cal,cur)) rem--; } return cur; }
function startFromEnd(cal, e, n){ var cur = e, rem = n-1, k = 0; while(rem > 0 && k++ < 400000){ cur--; if(isWork(cal,cur)) rem--; } return cur; }
function workBetween(cal, s, e){ var c = 0, d; if(e < s) return 0; for(d = s; d <= e; d++) if(isWork(cal,d)) c++; return c; }

/* Lettura delle date digitate: GG/MM/AA, GG-MM-AAAA, G mmm AA, AAAA-MM-GG. Restituisce 'AAAA-MM-GG', '' se vuoto, false se non valida. */
function parseDateText(t, refYear, p){
  if(virtOn(p)){
    t = String(t == null ? '' : t).trim().toLowerCase();
    if(!t) return '';
    var vm = /^g?\s*(\d{1,4})$/.exec(t);
    return vm && +vm[1] >= 1 ? fromDN(VBASE + (+vm[1]) - 1) : false;
  }
  return parseDateReal(t, refYear);
}
function dateHint(p){ return virtOn(p) ? 'Formato accettato: G12 oppure 12.' : 'Formati accettati: GG/MM/AA, 19 nov 26, AAAA-MM-GG.'; }
function parseDateReal(t, refYear){
  t = String(t == null ? '' : t).trim().toLowerCase();
  if(!t) return '';
  var m, d, mo, y, i, nm;
  if((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))){ y = +m[1]; mo = +m[2]; d = +m[3]; }
  else if((m = /^(\d{1,2})[\/\-.\s](\d{1,2})(?:[\/\-.\s](\d{4}|\d{2}))?$/.exec(t))){ d = +m[1]; mo = +m[2]; y = m[3] !== undefined ? +m[3] : refYear; }
  else if((m = /^(\d{1,2})\s+([a-zà]{3,9})\.?(?:\s+(\d{4}|\d{2}))?$/.exec(t))){
    d = +m[1]; nm = m[2]; mo = 0;
    for(i = 0; i < 12; i++){ if(MESI_FULL[i].indexOf(nm) === 0 || MESI[i] === nm){ mo = i+1; break; } }
    y = m[3] !== undefined ? +m[3] : refYear;
  } else return false;
  if(!mo || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  if(y < 100) y += 2000;
  var dt = new Date(Date.UTC(y, mo-1, d));
  if(dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo-1 || dt.getUTCDate() !== d) return false;
  return y+'-'+pad(mo)+'-'+pad(d);
}

