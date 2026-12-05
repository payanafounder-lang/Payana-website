/* =====================================================================
   CALENDAR SERVICE — trip dates and Google Calendar
   Every trip has real dates in t.start / t.end ("YYYY-MM-DD", end = last day
   of the trip). The calendar screen (views/calendar.js) and Google Calendar
   both read these; t.dates is only the human label ("Sat 7 – Sun 8 Nov").

   Three ways a trip reaches Google Calendar:
   1. "Add to Google Calendar" link: opens Google Calendar with the event
      filled in; the user taps Save. Works today, no setup, no sign-in to Payana.
   2. Connected + "Add trips automatically" on: when you create a trip, or a
      host approves your join request, the event is added for you. Leaving or
      a cancelled trip removes it; changed dates update it.
   3. "Add all my trips": one tap for every upcoming trip you're going on.

   Demo (no PAYANA_CONFIG.googleClientId): connecting is simulated and nothing
   is sent to Google; option 1 still really opens Google Calendar.
   Live: set googleClientId (Google Cloud → OAuth client, type "Web", with the
   site's address as an authorised JavaScript origin). The browser then asks
   Google for permission (scope calendar.events only) and calls the Calendar
   API directly. See docs/GOOGLE-CALENDAR.md, including why production should
   move the calls to the server (approvals happen while the traveller is away).
   ===================================================================== */
const CalendarService=(()=>{
  const SCOPE='https://www.googleapis.com/auth/calendar.events';
  const API='https://www.googleapis.com/calendar/v3/calendars/primary/events';
  const live=()=>!!PAYANA_CONFIG.googleClientId;
  let token=null, tokenExp=0, gisLoading=null;

  // ---- dates ----
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const parse=s=>{const [y,m,d]=String(s).split('-').map(Number); return new Date(y,m-1,d)};
  const addDays=(s,n)=>{const d=parse(s); d.setDate(d.getDate()+n); return iso(d)};
  const today=()=>iso(new Date());
  const has=t=>!!(t&&t.start);
  const endOf=t=>t.end||t.start;
  // Human label for a date range, same style as the rest of the app.
  const label=(a,b)=>{const f=s=>parse(s).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'}); return !b||b===a?`${f(a)} · day trip`:`${f(a)} – ${f(b)}`};

  // ---- saved state (demo: this browser; live: should be on the account) ----
  const state=()=>Object.assign({connected:false,auto:true,account:'',events:{}},store.get('gcal')||{});
  const save=s=>store.set('gcal',s);

  // ---- event content ----
  const tripUrl=t=>location.origin+location.pathname+'#trip-'+t.id;
  function details(t){
    const lines=[`Payana trip hosted by ${t.host}.`,`Budget: ${rupee(t.budget)} per person · ${t.pace} pace`];
    (t.plan||[]).forEach(d=>{lines.push('',`${d[0]}: ${d[1]}`); (d[2]||[]).forEach(x=>lines.push('• '+x))});
    lines.push('','Trip page: '+tripUrl(t));
    return lines.join('\n');
  }
  const summary=t=>`${t.name} trip · Payana`;
  // Google all-day events end the day AFTER the last day.
  function googleUrl(t){
    if(!has(t)) return '';
    const p=new URLSearchParams({action:'TEMPLATE',text:summary(t),dates:`${t.start.replace(/-/g,'')}/${addDays(endOf(t),1).replace(/-/g,'')}`,details:details(t),location:t.name+', India'});
    return 'https://calendar.google.com/calendar/render?'+p.toString();
  }
  const body=t=>({summary:summary(t),description:details(t),location:t.name+', India',
    start:{date:t.start},end:{date:addDays(endOf(t),1)},
    source:{title:'Payana',url:tripUrl(t)},reminders:{useDefault:true},
    extendedProperties:{private:{payanaTrip:t.id}}});

  // ---- Google sign-in (live only) ----
  function loadGis(){
    if(window.google&&google.accounts&&google.accounts.oauth2) return Promise.resolve();
    return gisLoading||(gisLoading=new Promise((ok,no)=>{const s=document.createElement('script'); s.src='https://accounts.google.com/gsi/client'; s.async=true; s.onload=ok; s.onerror=()=>no(new Error('Could not reach Google. Check your connection and try again.')); document.head.append(s)}));
  }
  async function getToken(prompt){
    if(token&&Date.now()<tokenExp-60e3) return token;
    await loadGis();
    return new Promise((ok,no)=>{
      const c=google.accounts.oauth2.initTokenClient({client_id:PAYANA_CONFIG.googleClientId,scope:SCOPE,
        callback:r=>{if(r.error) return no(new Error('Google Calendar permission was not given.')); token=r.access_token; tokenExp=Date.now()+(+r.expires_in||3600)*1000; ok(token)},
        error_callback:()=>no(new Error('The Google window was closed before finishing.'))});
      c.requestAccessToken({prompt});
    });
  }
  async function call(method,url,data){
    const tk=await getToken('');
    const r=await fetch(url,{method,headers:{Authorization:'Bearer '+tk,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
    if(r.status===401){token=null; return call(method,url,data)}
    if(!r.ok&&!(method==='DELETE'&&(r.status===404||r.status===410))) throw new Error('Google Calendar said no ('+r.status+'). Try again in a moment.');
    return method==='DELETE'?null:r.json();
  }

  // ---- toasts that don't hide the screen's own message ----
  function note(m){const t=$('#toast'); if(t&&!t.hidden) setTimeout(()=>toast(m),2900); else toast(m)}

  // ---- public API ----
  const api={
    iso,parse,addDays,today,label,has,endOf,googleUrl,state,
    isLive:live,
    synced(id){return !!state().events[id]},
    async connect(){
      const s=state();
      if(live()){await getToken('consent'); s.account='your Google account'}
      else s.account='Demo Google account';
      s.connected=true; save(s); return s;
    },
    // Stops Payana adding trips. Events already in Google Calendar stay there (the user owns them).
    disconnect(){const s=state(); s.connected=false; s.account=''; s.events={}; save(s);
      if(token&&window.google&&google.accounts&&google.accounts.oauth2) google.accounts.oauth2.revoke(token); token=null},
    setAuto(v){const s=state(); s.auto=!!v; save(s)},
    async add(t){
      if(!has(t)) return false; const s=state(); if(s.events[t.id]) return false;
      s.events[t.id]=live()?(await call('POST',API,body(t))).id:'demo-'+t.id; save(s); return true;
    },
    async update(t){
      const s=state(), id=s.events[t.id]; if(!id||!has(t)) return false;
      if(live()) await call('PATCH',API+'/'+encodeURIComponent(id),body(t)); return true;
    },
    async remove(t){
      const s=state(), id=s.events[t.id]; if(!id) return false;
      if(live()) await call('DELETE',API+'/'+encodeURIComponent(id));
      delete s.events[t.id]; save(s); return true;
    },
    // Hooks called by the screens. They never block the screen; errors become a message.
    async tripAdded(t){const s=state(); if(!s.connected||!s.auto||!has(t)||endOf(t)<today()) return;
      try{if(await api.add(t)) note(IS_DEMO&&!live()?`Demo: ${t.name} added to your Google Calendar`:`${t.name} added to your Google Calendar`)}catch(e){note(e.message)}},
    async tripUpdated(t){if(!state().connected) return; try{if(await api.update(t)) note(`Dates updated in your Google Calendar`)}catch(e){note(e.message)}},
    async tripRemoved(t){if(!state().connected) return; try{if(await api.remove(t)) note(`${t.name} removed from your Google Calendar`)}catch(e){note(e.message)}},
  };
  return api;
})();
