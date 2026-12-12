/* Applicazione di un valore a una cella. Solleva un'Error con un messaggio per l'utente se la modifica è rifiutata. */
function setField(p, uid_, col, text){
  var i = findIdx(p, uid_); if(i < 0) throw new Error('Elemento non trovato.');
  var it = p.items[i], t = String(text == null ? '' : text), notice = null;
  var grp = isGroupAt(p, i);
  switch(col){
    case 'name': it.name = t.trim().slice(0,200); break;
    case 'label': it.barLabel = t.trim().slice(0,100); break;
    case 'notes': it.notes = t.trim().slice(0,150); break;
    case 'assignee':
      if(grp){   /* un gruppo non ha un assegnatario proprio: il valore si applica a tutti gli item che gli appartengono (escluse le attese e le indicazioni) */
        var an = canonAssignee(p, t), ge = blockEnd(p, i), gj, gn = 0, gx;
        for(gj = i + 1; gj < ge; gj++){ gx = p.items[gj]; if(isGroupAt(p, gj)){ gx.assignee = ''; continue; } if(gx.type === 'wait' || gx.type === 'indication') continue; if(gx.assignee !== an){ gx.assignee = an; gn++; } }
        it.assignee = '';
        notice = gn ? (an ? 'Assegnatario «' + an + '» applicato a ' + gn + (gn === 1 ? ' item del gruppo.' : ' item del gruppo.') : 'Assegnatario rimosso da ' + gn + (gn === 1 ? ' item del gruppo.' : ' item del gruppo.')) : null;
      } else it.assignee = canonAssignee(p, t);
      break;
    case 'hours':
      if(t.trim() === '') it.hoursPerDay = null;
      else { var hv = parseFloat(t.replace(',','.')); if(!isFinite(hv) || hv < 0 || hv > 24) throw new Error('Le ore per giorno devono essere un numero tra 0 e 24.'); it.hoursPerDay = Math.round(hv*100)/100; }
      break;
    case 'crew':
      if(it.type !== 'task') throw new Error('Le persone si indicano solo sulle attività.');
      if(t.trim() === '') it.crew = null;
      else { if(!/^\d{1,2}$/.test(t.trim()) || +t.trim() < 1) throw new Error('I componenti sono un numero intero da 1 a 99.'); it.crew = +t.trim() === 1 ? null : +t.trim(); }
      break;
    case 'deadline':
      if(t.trim() === '') it.deadline = null;
      else { var dl = parseDateText(t, it.start ? dnYear(toDN(it.start)) : +todayISO().slice(0,4), p); if(dl === false || dl === '' || dl === null) throw new Error('Data di scadenza non valida. ' + dateHint(p)); it.deadline = dl; }
      break;
    case 'progress':
      if(grp) throw new Error('L\'avanzamento di un gruppo è calcolato dagli elementi che contiene.');
      var pv = t.replace('%','').trim();
      if(pv === '') pv = '0';
      if(!/^\d+([.,]\d+)?$/.test(pv) || parseFloat(pv.replace(',','.')) > 100) throw new Error('L\'avanzamento deve essere una percentuale da 0 a 100.');
      it.progress = Math.round(parseFloat(pv.replace(',','.')));
      break;
    case 'start': case 'end': case 'dur':
      if(grp) throw new Error('Le date e la durata di un gruppo sono ereditate dagli elementi che contiene.');
      if(it.type === 'indication' && it.covers && it.covers.length) throw new Error('Le date dell\'indicazione derivano dalle attività che copre: modifica l\'elenco delle attività coperte.');
      notice = setSchedule(p, it, col, t); break;
    case 'preds': if(it.type === 'indication') throw new Error('Le indicazioni non hanno predecessori.'); it.predecessors = parsePreds(p, it, t); break;
    case 'type':
      if(grp) throw new Error('Un gruppo si crea annidando altri elementi.');
      if(t !== 'task' && t !== 'milestone' && t !== 'indication' && t !== 'wait') throw new Error('Tipo non valido.');
      if(t !== 'indication') it.covers = [];
      it.type = t;
      if(t === 'wait' || t === 'milestone' || t === 'indication'){ it.hoursPerDay = null; it.crew = null; }
      if(t === 'wait') it.assignee = '';
      if(t === 'indication'){
        it.lockStart = false; it.lockEnd = false; it.progress = 0; it.predecessors = []; if(!Array.isArray(it.covers)) it.covers = [];
        p.items.forEach(function(o){ if(o.predecessors) o.predecessors = o.predecessors.filter(function(pr){ return pr.uid !== it.uid; }); });
        if(it.start && !it.end) it.end = it.start;
      }
      if(t === 'milestone'){
        it.lockStart = false; it.lockEnd = false;
        var base = it.start || it.end; it.start = base || null; it.end = base || null; it.duration = 1;
      }
      break;
    default: throw new Error('Campo non modificabile.');
  }
  return notice;
}
function cellText(p, it, col){
  switch(col){
    case 'name': return it.name || '';
    case 'start': return it.start ? fmtISO(it.start) : '';
    case 'end': return it.end ? fmtISO(it.end) : '';
    case 'dur': return it.duration ? String(it.duration) : '';
    case 'progress': return (it.progress || 0)+'%';
    case 'assignee': {
      var gi = p.items.indexOf(it);
      if(gi >= 0 && isGroupAt(p, gi)){
        var ge2 = blockEnd(p, gi), gj2, gv = null, gx2;
        for(gj2 = gi + 1; gj2 < ge2; gj2++){ gx2 = p.items[gj2]; if(gx2.type === 'wait' || gx2.type === 'indication' || isGroupAt(p, gj2)) continue; if(gv === null) gv = gx2.assignee || ''; else if((gx2.assignee || '') !== gv) return ''; }
        return gv || '';
      }
      return it.assignee || '';
    }
    case 'notes': return it.notes || '';
    case 'label': return it.barLabel || '';
    case 'preds': return predText(p, it);
    case 'hours': return it.type !== 'task' || isGroupAt(p, p.items.indexOf(it)) ? '' : fmtHours(it.hoursPerDay != null ? it.hoursPerDay : (p.calendar.hoursPerDay || 8));
    case 'hpd': { if(it.type !== 'task' || isGroupAt(p, p.items.indexOf(it))) return ''; var hh = it.hoursPerDay != null ? it.hoursPerDay : (p.calendar.hoursPerDay || 8); return fmtHours(hh * (it.crew != null ? it.crew : 1)); }
    case 'manh': { var mhv = manHoursOf(p, it); return mhv === null ? '' : fmtHours(mhv); }
    case 'crew': return it.crew == null ? '' : String(it.crew);
    case 'deadline': return it.deadline ? fmtISO(it.deadline) : '';
    case 'margin': { var mgv = marginOf(it); return mgv === null ? '' : String(mgv); }
    case 'dstart': case 'dend': case 'ddur': var dv = devVal(it, col); return dv === null ? '' : dv > 0 ? '+'+dv : dv < 0 ? '−'+Math.abs(dv) : '0';
  }
  return '';
}
function editText(p, it, col){   /* valore proposto nell'editor */
  if(col === 'hours') return it.hoursPerDay == null ? '' : String(it.hoursPerDay);
  if(col === 'start' || col === 'end'){ var v = it[col === 'start' ? 'start' : 'end']; if(!v) return ''; if(virtOn(p)) return 'G'+(toDN(v) - VBASE + 1); return v.slice(8,10)+'/'+v.slice(5,7)+'/'+v.slice(2,4); }
  if(col === 'progress') return String(it.progress || 0);
  if(col === 'deadline'){ if(!it.deadline) return ''; if(virtOn(p)) return 'G'+(toDN(it.deadline) - VBASE + 1); return it.deadline.slice(8,10)+'/'+it.deadline.slice(5,7)+'/'+it.deadline.slice(2,4); }
  return cellText(p, it, col);
}
function canEdit(p, i, col){
  var it = p.items[i], grp = isGroupAt(p, i);
  if(it.type === 'wait' && col === 'assignee') return false;
  if(col === 'name' || col === 'assignee' || col === 'notes' || col === 'label' || col === 'deadline') return true;
  if(grp) return false;
  if(col === 'hours' || col === 'crew') return it.type === 'task';
  if(it.type === 'indication'){ if(col === 'preds' || col === 'progress') return false; return (col === 'start' || col === 'end' || col === 'dur') && !(it.covers && it.covers.length); }
  if(col === 'preds' || col === 'progress') return true;
  if(it.type === 'milestone') return col === 'start';
  if(col === 'dur') return !(it.lockStart && it.lockEnd);
  if(col === 'start') return !it.lockStart;
  if(col === 'end') return !it.lockEnd;
  return false;
}

