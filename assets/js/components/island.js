/* ---------- Payana Island (phones only) ----------
   A Dynamic Island-style pill under the phone top bar, in the Liquid Glass style.
   Compact: one live thing at a time (upcoming trip, unread messages, new notifications);
   when there is more than one it changes every few seconds. Tap: it opens into a glass card
   with all of them and quick actions. Tap outside, swipe up or press Esc to close.
   Scrolling down tucks it away; scrolling up brings it back.
   PHONES ONLY: it starts only when the screen is 860 px wide or less, and the CSS hides it on
   anything wider, so the desktop / laptop layout and behaviour don't change.
   Demo: the live things come from the sample data. Live: the same three sources from the API,
   refreshed by push (new message, request approved, trip starting). */
const island=(()=>{
  const MQ=matchMedia('(max-width:860px)');
  let el=null, scrim=null, items=[], idx=0, timer=0, open=false, lastY=0, sig='';

  const ic=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const short=d=>String(d||'').split(/\s[–-]\s|·/)[0].trim();          // "Sat 7 – Sun 8 Nov" → "Sat 7"
  const mon=d=>(String(d||'').match(/[A-Z][a-z]{2}(?!.*[A-Z][a-z]{2})/)||[''])[0]; // last month name in the dates
  const inApp=()=>document.body.classList.contains('in-app')&&!$('#app').classList.contains('focus');

  // What the island can show, most important first.
  function collect(){
    const out=[];
    const t=typeof T==='function'&&!S.left.includes('coorg')?T('coorg'):null;
    if(t) out.push({k:'trip', title:t.name, right:`<span class="isl-dot"></span>${esc(short(t.dates))}${/\d$/.test(short(t.dates))?' '+mon(t.dates):''}`,
      lead:`<img src="${src(t.img)}" alt="">`, t});
    const dms=(S.dms||[]).map((d,i)=>[d,i]).filter(([d])=>d.unread), dn=dms.reduce((s,[d])=>s+d.unread,0);
    if(dn) out.push({k:'msg', title:dn===1?'1 new message':`${dn} new messages`, right:`<span class="isl-dot warm"></span>${esc(dms[0][0].name.split(' ')[0])}`, lead:ic('chat'), dms});
    const ns=(S.notifs||[]).filter(n=>!n.read);
    if(ns.length) out.push({k:'notif', title:ns.length===1?'1 notification':`${ns.length} notifications`, right:esc((ns[0].who||'Payana').split(' ')[0]), lead:ic('bell'), ns});
    return out;
  }

  const ntext=n=>!n.who&&n.trip&&T(n.trip)?`${T(n.trip).name} ${n.text}`:`${n.text.charAt(0).toUpperCase()+n.text.slice(1)}${n.trip&&T(n.trip)&&/of$|to$|join$/.test(n.text)?' '+T(n.trip).name:''}`;
  const dmLast=d=>d.msgs&&d.msgs.length?d.msgs[d.msgs.length-1][1]:d.sub||'';

  function compactHTML(a){
    return `<div class="isl-c"><span class="isl-l">${a.lead}</span><span class="isl-t">${esc(a.title)}</span><span class="isl-r">${a.right}</span></div>
      ${items.length>1?`<span class="isl-pager" aria-hidden="true">${items.map((_,i)=>`<i class="${i===idx?'on':''}"></i>`).join('')}</span>`:''}`;
  }
  function expandedHTML(){
    const t=items.find(a=>a.k==='trip'), rest=items.filter(a=>a.k!=='trip');
    const hero=t?`<div class="isl-hero"><img src="${src(t.t.img)}" alt=""><div><span class="eyebrow">Upcoming trip</span><b>${esc(t.t.name)}</b><small>${esc(t.t.dates)} · ${esc(t.t.seats)} going · Host ${esc(t.t.host)}</small></div></div>
      <div class="isl-acts"><a class="isl-btn pri" href="#plan" data-isl-plan>${ic('map')}Trip plan</a><a class="isl-btn" href="#tripday-${t.t.id}">${ic('pin')}Trip day</a><a class="isl-btn" href="#messages" data-isl-dm="0">${ic('chat')}Chat</a></div>`:'';
    const rows=rest.flatMap(a=>a.k==='msg'
      ? a.dms.slice(0,2).map(([d,i])=>`<a class="isl-row" href="#messages" data-isl-dm="${i}"><span class="isl-l">${ic(d.kind==='trip'?'users':'chat')}</span><span><b>${esc(d.name)}</b><small>${esc(dmLast(d))}</small></span><span class="isl-n">${d.unread}</span></a>`)
      : a.ns.slice(0,2).map(n=>`<a class="isl-row" href="#notifications"><span class="isl-l">${ic('bell')}</span><span><b>${esc(n.who||'Payana')}</b><small>${esc(ntext(n))}</small></span><span class="isl-n" style="background:rgba(255,248,238,.18)">${esc(n.time.replace(' ago',''))}</span></a>`)).join('');
    return `<div class="isl-x" role="region" aria-label="Live activity">${hero}${rows?`<div class="isl-rows" ${hero?'':'style="border:0;padding:0"'}>${rows}</div>`:''}<span class="isl-grab" aria-hidden="true"></span></div>`;
  }

  // Size the glass to its content so width/height can animate (CSS can't animate to "auto").
  function size(){
    if(!el) return;
    if(open){const x=el.querySelector('.isl-x'); el.style.setProperty('--iw',x.offsetWidth+'px'); el.style.setProperty('--ih',x.offsetHeight+'px'); el.style.borderRadius='30px'; return}
    el.style.borderRadius='';
    const c=el.querySelector('.isl-c'); if(!c) return;
    const w=Math.ceil([...c.children].reduce((s,n)=>s+n.scrollWidth,0)+8*2+12);
    el.style.setProperty('--iw',Math.min(Math.max(w,150),window.innerWidth-48)+'px'); el.style.setProperty('--ih','40px');
  }

  function draw(swap){
    if(!el) return;
    const a=items[idx]; if(!a){el.hidden=true; document.body.classList.remove('has-island'); return}
    el.hidden=false; document.body.classList.add('has-island');
    el.innerHTML=compactHTML(a)+expandedHTML();
    el.setAttribute('aria-label',`${a.title}. Tap to see more.`);
    if(swap) el.querySelector('.isl-c').classList.add('swap');
    size();
  }

  function cycle(){clearInterval(timer); if(items.length>1&&!open) timer=setInterval(()=>{if(document.hidden||open) return; idx=(idx+1)%items.length; draw(true)},4500)}

  function setOpen(v){
    if(!el||open===v) return; open=v;
    el.classList.toggle('open',v); el.classList.remove('away'); scrim.classList.toggle('on',v);
    el.setAttribute('aria-expanded',String(v)); size(); cycle();
    if(v){const f=el.querySelector('.isl-x a'); f&&setTimeout(()=>f.focus({preventScroll:true}),260)}
  }

  // Called after every screen change (router.js). Cheap: does nothing on desktop.
  function refresh(){
    if(!MQ.matches){unmount(); return}
    mount();
    if(!inApp()){setOpen(false); el.hidden=true; document.body.classList.remove('has-island'); return}
    const next=collect(), s=next.map(a=>a.k+a.title+a.right).join('|');
    if(open) setOpen(false);
    items=next; if(idx>=items.length) idx=0;
    if(s!==sig){const first=!sig; sig=s; draw(); if(!first){el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop')}}
    else draw();
    cycle();
  }

  function onScroll(){
    if(!el||open) return; const y=scrollY;
    if(y>lastY+6&&y>60) el.classList.add('away'); else if(y<lastY-6||y<60) el.classList.remove('away');
    lastY=y;
  }

  function mount(){
    if(el) return;
    scrim=document.createElement('div'); scrim.className='island-scrim'; scrim.setAttribute('aria-hidden','true');
    el=document.createElement('div'); el.className='island'; el.id='island'; el.hidden=true;
    el.setAttribute('role','button'); el.tabIndex=0; el.setAttribute('aria-expanded','false');
    document.body.append(scrim,el);
    el.addEventListener('click',e=>{
      if(!open){e.preventDefault(); setOpen(true); return}
      const dm=e.target.closest('[data-isl-dm]'); if(dm){S.msgSel=+dm.dataset.islDm; S.msgOpen=true}
      if(e.target.closest('[data-isl-plan]')) S.planTrip='coorg';
      if(e.target.closest('a')) setOpen(false);
    });
    el.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!open&&e.target===el){e.preventDefault(); setOpen(true)}});
    scrim.addEventListener('click',()=>setOpen(false));
    // swipe up on the open card closes it, like pushing the island back up
    let y0=null; el.addEventListener('touchstart',e=>{y0=e.touches[0].clientY},{passive:true});
    el.addEventListener('touchend',e=>{if(open&&y0!=null&&y0-e.changedTouches[0].clientY>40) setOpen(false); y0=null},{passive:true});
    addEventListener('scroll',onScroll,{passive:true});
  }
  function unmount(){
    if(!el) return; clearInterval(timer); removeEventListener('scroll',onScroll);
    el.remove(); scrim.remove(); el=scrim=null; open=false; sig=''; document.body.classList.remove('has-island');
  }

  // Page-wide listeners, added once. They do nothing while the island isn't mounted.
  addEventListener('keydown',e=>{if(e.key==='Escape'&&open&&el){setOpen(false); el.focus()}});
  addEventListener('resize',()=>{if(el&&!open) size()},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(el) cycle()});
  // Phone-size screens only. If the window grows past 860 px the island is removed completely.
  MQ.addEventListener?MQ.addEventListener('change',refresh):MQ.addListener(refresh);
  return {refresh, close:()=>setOpen(false)};
})();
