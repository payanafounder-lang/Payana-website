/* ---------- TRIP CALENDAR (#calendar) ----------
   My trips › Calendar. A month grid of the trips you're hosting, going on or
   waiting to join. Tap any date to see that day's trips, that day of the plan
   and the buttons to open the trip, planner or trip-day screen. An empty future
   date offers "Create a trip starting this day". The side panel connects
   Google Calendar (services/calendar.js) and lists upcoming trips. */
const CAL_ST={hosting:['Hosting','cal-host'],approved:['Going','cal-go'],requested:['Waiting for approval','cal-req']};
// Your trips that have dates: { t, st } with st = hosting | approved | requested.
function calTrips(){
  const out=Object.entries(S.joined).filter(([id,st])=>CAL_ST[st]&&T(id)&&CalendarService.has(T(id))).map(([id,st])=>({t:T(id),st}));
  // The Coorg demo trip shows in My trips as "going" unless you left it.
  if(!S.joined.coorg&&!S.left.includes('coorg')&&T('coorg')) out.push({t:T('coorg'),st:'approved'});
  return out.sort((a,b)=>a.t.start.localeCompare(b.t.start));
}
const calOn=(x,d)=>d>=x.t.start&&d<=CalendarService.endOf(x.t);
// Which month/day to open on: today's month if a trip is coming up, else the next trip's month.
function calDefaults(){
  const td=CalendarService.today(), up=calTrips().find(x=>CalendarService.endOf(x.t)>=td);
  const d=up&&up.t.start>td?up.t.start:td;
  return {month:d.slice(0,7),sel:d};
}
function calendar(){
  S.cal=calDefaults();
  return `<div class="ph"><div><h1>My trips</h1><p>Your trips by date. Tap a day to see what's planned.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-line" href="#explore">${I('compass')}Find a trip</a><a class="btn btn-primary" href="#newtrip">${I('plus')}Create a trip</a></div></div>
   ${tripViewTabs('calendar')}
   <div class="calgrid"><section class="card cal" aria-label="Trip calendar" id="calmain">${calMonth()}</section>
    <aside class="calside"><section class="card sec" id="calday" aria-live="polite">${calDay()}</section>
     <section class="card sec" id="calg">${calGoogle()}</section>
     <section class="card sec" id="calup">${calUpcoming()}</section></aside></div>`;
}
// List / Calendar switch, shared with My trips.
function tripViewTabs(on){return `<div class="segtabs" role="tablist" aria-label="View"><a role="tab" href="#mytrips" aria-selected="${on==='list'}">${I('map')}List</a><a role="tab" href="#calendar" aria-selected="${on==='calendar'}">${I('cal')}Calendar</a></div>`}
function calMonth(){
  const C=CalendarService, [y,m]=S.cal.month.split('-').map(Number), first=new Date(y,m-1,1), td=C.today(), trips=calTrips();
  const start=new Date(first); start.setDate(1-first.getDay());
  const weeks=Math.ceil((first.getDay()+new Date(y,m,0).getDate())/7);
  const title=first.toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  let cells='';
  for(let i=0;i<weeks*7;i++){
    const dt=new Date(start); dt.setDate(start.getDate()+i); const d=C.iso(dt), out=dt.getMonth()!==m-1, dow=dt.getDay();
    const on=trips.filter(x=>calOn(x,d));
    const bars=on.slice(0,2).map(x=>{const s=d===x.t.start||dow===0, e=d===C.endOf(x.t)||dow===6;
      return `<span class="calbar ${CAL_ST[x.st][1]}${s?' s':''}${e?' e':''}">${s?`<span>${esc(x.t.name)}</span>`:''}</span>`}).join('');
    const nice=dt.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'});
    cells+=`<button type="button" class="calcell${out?' out':''}${d===td?' today':''}${d===S.cal.sel?' sel':''}${d<td?' past':''}" data-cday="${d}" aria-pressed="${d===S.cal.sel}" aria-label="${nice}${on.length?', '+on.map(x=>x.t.name+' trip').join(', '):''}">
      <span class="caln">${dt.getDate()}</span><span class="calbars">${bars}${on.length>2?`<small class="calmore">+${on.length-2}</small>`:''}</span>${on.length?`<span class="caldots" aria-hidden="true">${on.slice(0,3).map(x=>`<i class="${CAL_ST[x.st][1]}"></i>`).join('')}</span>`:''}</button>`;
  }
  return `<div class="calhead"><h2>${title}</h2><div class="calnav"><button type="button" class="btn btn-line btn-sm" data-cmove="today">Today</button><button type="button" class="calarrow" data-cmove="-1" aria-label="Previous month">‹</button><button type="button" class="calarrow" data-cmove="1" aria-label="Next month">›</button></div></div>
   <div class="calwk" aria-hidden="true">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w=>`<span>${w}</span>`).join('')}</div>
   <div class="calcells">${cells}</div>
   <div class="calkey"><span><i class="cal-go"></i>Going</span><span><i class="cal-host"></i>Hosting</span><span><i class="cal-req"></i>Waiting for approval</span></div>`;
}
// The selected day: each trip on it, which day of the trip it is, and that day of the plan.
function calDay(){
  const C=CalendarService, d=S.cal.sel, td=C.today(), on=calTrips().filter(x=>calOn(x,d));
  const nice=C.parse(d).toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  if(!on.length) return `<span class="eyebrow">${d===td?'Today':'Selected day'}</span><h2 style="font-size:20px">${nice}</h2>
    <p class="hint">Nothing planned on this day.</p>${d>=td?`<button type="button" class="btn btn-primary btn-sm" data-cnew="${d}" style="justify-self:start">${I('plus')}Create a trip starting this day</button>`:''}`;
  return `<span class="eyebrow">${d===td?'Today':'Selected day'}</span><h2 style="font-size:20px">${nice}</h2>${on.map(x=>{
    const t=x.t, n=Math.round((C.parse(d)-C.parse(t.start))/864e5), len=Math.round((C.parse(C.endOf(t))-C.parse(t.start))/864e5)+1, p=(t.plan||[])[n];
    const going=x.st!=='requested';
    return `<article class="calitem"><a class="calcover" href="#trip-${t.id}"><img src="${src(t.img)}" alt=""><span class="pill ${x.st==='requested'?'p-warn':'p-ok'}">${CAL_ST[x.st][0]}</span></a>
     <div class="calinfo"><b class="calname"><a href="#trip-${t.id}">${esc(t.name)}</a></b><small>${t.dates}${len>1?` · Day ${n+1} of ${len}`:''}</small>
      <small>${rupee(t.budget)} / person · ${t.pace} pace · hosted by ${esc(t.host)}</small></div>
     ${p?`<div class="calplan"><b>${esc(p[1])}</b>${(p[2]||[]).length?`<ul>${p[2].map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`:''}</div>`:''}
     <div class="btns"><a class="btn btn-soft btn-sm" href="#trip-${t.id}">Trip details</a>${going?`<a class="btn btn-line btn-sm" href="#plan" data-plan="${t.id}">Trip planner</a>${d===td?`<a class="btn btn-line btn-sm" href="#tripday-${t.id}">Trip day</a>`:''}`:''}</div>
     ${going?calGBtn(t):'<p class="hint" style="font-size:13px;margin:0">It goes on your calendar once the host approves you.</p>'}</article>`}).join('')}`;
}
// One trip's Google Calendar line: already added, or a link that opens Google Calendar filled in.
function calGBtn(t){
  if(CalendarService.synced(t.id)) return `<p class="calsynced">${I('check')}In your Google Calendar</p>`;
  if(CalendarService.endOf(t)<CalendarService.today()) return ''; // trip is over: nothing to add
  const s=CalendarService.state();
  return `<div class="btns">${s.connected?`<button type="button" class="btn btn-line btn-sm gcal" data-gadd="${t.id}">${gIcon()}Add to Google Calendar</button>`:`<a class="btn btn-line btn-sm gcal" href="${esc(CalendarService.googleUrl(t))}" target="_blank" rel="noopener">${gIcon()}Add to Google Calendar</a>`}</div>`;
}
const gIcon=()=>`<svg class="gcal-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16.5" rx="3" fill="#fff" stroke="#4285F4" stroke-width="1.6"/><path d="M3 9h18" stroke="#4285F4" stroke-width="1.6"/><path d="M8 3v3M16 3v3" stroke="#EA4335" stroke-width="1.8" stroke-linecap="round"/><text x="12" y="18.2" text-anchor="middle" font-size="8" font-weight="700" font-family="Arial,sans-serif" fill="#34A853">31</text></svg>`;
function calGoogle(){
  const s=CalendarService.state(), up=calTrips().filter(x=>x.st!=='requested'&&CalendarService.endOf(x.t)>=CalendarService.today()), todo=up.filter(x=>!CalendarService.synced(x.t.id));
  if(!s.connected) return `<h2 style="font-size:18px;display:flex;gap:10px;align-items:center">${gIcon()}Google Calendar</h2>
    <p class="hint">Connect once and Payana adds your trips to Google Calendar by itself: when you create a trip, and when a host approves you. Leaving a trip or a cancelled trip takes it off again.</p>
    <button type="button" class="btn btn-primary" data-gconnect>Connect Google Calendar</button>
    <p class="hint" style="font-size:12.5px;margin:0">Payana can only add, change and remove its own trip events. It can't read the rest of your calendar.</p>`;
  return `<h2 style="font-size:18px;display:flex;gap:10px;align-items:center">${gIcon()}Google Calendar</h2>
    <p class="calconn"><span class="pill p-ok">${I('check')}Connected</span><small>${esc(s.account)}</small></p>
    <label class="toggle" for="gauto"><input type="checkbox" id="gauto" ${s.auto?'checked':''}>Add new trips automatically</label>
    ${todo.length?`<button type="button" class="btn btn-soft btn-sm" data-gall style="justify-self:start">Add ${todo.length===1?'my upcoming trip':`all ${todo.length} upcoming trips`}</button>`:`<p class="hint" style="margin:0;font-size:13.5px">${up.length?'All your upcoming trips are in Google Calendar.':'New trips will appear here once you create or join one.'}</p>`}
    <button type="button" class="linkbtn muted" data-gdisc style="justify-self:start;font-size:13px">Disconnect</button>`;
}
function calUpcoming(){
  const td=CalendarService.today(), up=calTrips().filter(x=>CalendarService.endOf(x.t)>=td), last=calTrips().filter(x=>CalendarService.endOf(x.t)<td).pop();
  return `<h2 style="font-size:18px">Upcoming trips</h2>${up.length?`<div class="calup">${up.map(x=>`<button type="button" class="calrow" data-cgo="${x.t.start}"><img src="${src(x.t.img)}" alt=""><span><b>${esc(x.t.name)}</b><small>${x.t.dates}</small></span><i class="calchip ${CAL_ST[x.st][1]}" title="${CAL_ST[x.st][0]}"></i></button>`).join('')}</div>`
   :`<p class="hint">No upcoming trips yet.${last?` Your last one was ${esc(last.t.name)}. <button type="button" class="linkbtn" data-cgo="${last.t.start}">Show it</button>`:''}</p><a class="btn btn-soft btn-sm" href="#explore" style="justify-self:start">${I('compass')}Find a trip</a>`}`;
}
bind.calendar=()=>{
  const v=$('#view'), redraw=()=>{$('#calmain').innerHTML=calMonth(); $('#calday').innerHTML=calDay(); $('#calg').innerHTML=calGoogle(); $('#calup').innerHTML=calUpcoming()};
  const go=d=>{S.cal.sel=d; S.cal.month=d.slice(0,7); redraw()};
  v.addEventListener('click',async e=>{
    const c=e.target.closest('[data-cday]'); if(c){go(c.dataset.cday); if(matchMedia('(max-width:960px)').matches) $('#calday').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); return}
    const mv=e.target.closest('[data-cmove]'); if(mv){if(mv.dataset.cmove==='today'){go(CalendarService.today()); return}
      const [y,m]=S.cal.month.split('-').map(Number), d=new Date(y,m-1+(+mv.dataset.cmove),1); S.cal.month=CalendarService.iso(d).slice(0,7); $('#calmain').innerHTML=calMonth(); return}
    const g=e.target.closest('[data-cgo]'); if(g){go(g.dataset.cgo); return}
    const n=e.target.closest('[data-cnew]'); if(n){S.ntPrefill={start:n.dataset.cnew}; location.hash='newtrip'; return}
    const p=e.target.closest('[data-plan]'); if(p){S.planTrip=p.dataset.plan; store.set('planTrip',S.planTrip); return}
    const b=e.target.closest('[data-gconnect],[data-gall],[data-gadd],[data-gdisc]'); if(!b) return;
    b.disabled=true;
    try{
      if(b.matches('[data-gconnect]')){await CalendarService.connect(); const up=calTrips().filter(x=>x.st!=='requested'&&CalendarService.endOf(x.t)>=CalendarService.today());
        for(const x of up) await CalendarService.add(x.t);
        toast((CalendarService.isLive()?'':'Demo: ')+'Google Calendar connected'+(up.length?` · ${up.length} upcoming trip${up.length>1?'s':''} added`:''))}
      if(b.matches('[data-gall]')){let k=0; for(const x of calTrips().filter(x=>x.st!=='requested'&&CalendarService.endOf(x.t)>=CalendarService.today())) if(await CalendarService.add(x.t)) k++; toast((CalendarService.isLive()?'':'Demo: ')+`${k} trip${k===1?'':'s'} added to Google Calendar`)}
      if(b.matches('[data-gadd]')){const t=T(b.dataset.gadd); await CalendarService.add(t); toast((CalendarService.isLive()?'':'Demo: ')+`${t.name} added to Google Calendar`)}
      if(b.matches('[data-gdisc]')){CalendarService.disconnect(); toast('Google Calendar disconnected. Trips already added stay in your calendar.')}
    }catch(err){toast(err.message)}
    redraw();
  });
  v.addEventListener('change',e=>{if(e.target.id==='gauto'){CalendarService.setAuto(e.target.checked); toast(e.target.checked?'New trips will be added to Google Calendar':'New trips won\'t be added automatically')}});
};
