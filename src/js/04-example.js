/* ===================== Progetto di esempio ===================== */
function buildExample(){
  var p = newProject(), cal = p.calendar;
  var t0 = toDN(todayISO()), dow = (new Date(t0*DAYMS).getUTCDay() + 6) % 7;
  var mon = t0 - dow - 7;                        /* lunedì della settimana scorsa: il progetto è già avviato */
  var s0 = nextWork(cal, mon);
  p.project.title = 'Esempio: allestimento di un ufficio';
  cal.projectStart = fromDN(s0);
  /* kind: g gruppo, t attività, w attesa, m milestone; st = giorni dal lunedì iniziale; pr = [riga, tipo, ritardo]; c colore */
  var R = [
    [1,'g','Preparazione',{c:'rosso'}],
    [2,'t','Definizione del budget',{st:0,dur:2,prog:100,c:'giallo'}],
    [2,'g','Autorizzazioni',{c:'rosso'}],
    [3,'g','Permessi',{c:'rosso'}],
    [4,'t','Richiesta del permesso',{st:7,dur:15,prog:30,c:'rosso'}],
    [4,'m','Permesso ottenuto',{st:14,c:'rosso'}],
    [3,'t','Comunicazione agli occupanti',{dur:10,pr:[[6]],c:'rosso'}],
    [1,'g','Fornitura',{c:'verde'}],
    [2,'t','Ordine dei materiali',{st:7,dur:5,prog:60,c:'grigio'}],
    [2,'t','Consegna dei materiali',{st:21,dur:10,c:'verde'}],
    [1,'g','Allestimento',{c:'blu'}],
    [2,'t','Rimozione dell\'arredo esistente',{st:9,dur:8,prog:20,c:'blu'}],
    [2,'t','Imbiancatura delle pareti',{dur:5,pr:[[12]],c:'blu'}],
    [2,'w','Asciugatura delle pareti',{dur:5,pr:[[13]],c:'blu'}],
    [2,'t','Montaggio degli arredi',{dur:6,pr:[[14],[10]],c:'blu'}],
    [2,'m','Consegna dell\'ufficio',{pr:[[15],[5],[7]]}]
  ];
  R.forEach(function(r){
    var it = newItem(r[2]), o = r[3], k = r[1], st = o.st !== undefined ? nextWork(cal, mon + o.st) : s0;
    it.level = r[0]; it.type = k === 'w' ? 'wait' : k === 'm' ? 'milestone' : 'task';
    if(o.c) it.color = { c:o.c, v:k === 'g' ? 1 : 0 };
    if(k !== 'g'){
      it.start = fromDN(st); it.duration = k === 'm' ? 1 : o.dur;
      it.end = k === 'm' ? it.start : fromDN(addWork(cal, st, o.dur));
    }
    it.progress = o.prog || 0;
    it._o = o; p.items.push(it);
  });
  var I = p.items;
  I.forEach(function(it){
    var o = it._o; delete it._o;
    it.predecessors = (o.pr || []).map(function(a){ return { uid:I[a[0]-1].uid, type:a[1] || 'FS', lag:a[2] || 0 }; });
  });
  finalize(p);
  p.view.hiddenColumns = ['notes','label'];
  finalize(p);
  return p;
}
function prevWorkN(cal, dn, n){ var d = dn, k = 0; while(n > 0 && k++ < 400){ d--; if(isWork(cal, d)) n--; } return fromDN(d); }

