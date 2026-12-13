/* ---------- SOMEONE ELSE'S PROFILE (v1.4, re-laid out 5 Dec) ----------
   #u-<slug>. Laid out like your own profile: banner, photo, name and buttons, the stats row,
   bio / languages / tags / upcoming trip, then the same tabs: Posts / Saved / Reviews / Tagged.
   Team change (17 Nov): reviews from travel mates are ALWAYS visible, even on private accounts,
   with no option to hide them, so people can decide before joining a trip.
   Posts and Tagged can be friends-only; you can still request to join their trips.
   Saved is PRIVATE: only the profile owner sees what they saved. Here the tab only says so.
   Live: the server must never send another person's saved items to the browser.
   Team follow-up: every review can be reported, and the person reviewed can post one reply. */
// Sample photos for people who have no grid in the demo data, picked from the name so they stay the same.
const P_POOL=[6046,[6064,6066],6047,6058,[6074,6075],6071,6056,[6045,6044],6073,6054,6084,6062];
const P_TAG_POOL=[6054,[6062,6063],6084,6058,6071];
function personGrid(sl,pool,n){let h=0; for(const c of sl) h=(h*31+c.charCodeAt(0))>>>0; return Array.from({length:n},(_,i)=>pool[(h+i*5)%pool.length]).filter((x,i,a)=>a.indexOf(x)===i)}
function personData(sl){
  if(S.people[sl]){const P=S.people[sl]; P.grid=P.grid||personGrid(sl,P_POOL,6); P.tagged=P.tagged||personGrid(sl,P_TAG_POOL,3); return P}
  const f=[...S.friends,...S.suggest,...S.requests].find(p=>slug(p[0])===sl), name=f?f[0]:sl.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
  const fr=!!f&&S.friends.some(x=>x[0]===f[0]), grid=fr?personGrid(sl,P_POOL,5):[];
  return S.people[sl]={name,user:sl.replace(/-/g,'.'),area:f?f[1]:'Bengaluru',v:'Phone verified',cover:6074,bio:'',tags:[],posts:grid.length,friends:0,trips:0,mutual:[],upcoming:null,postsPrivate:true,reviews:[],grid,tagged:fr?personGrid(sl,P_TAG_POOL,2):[]};
}
const isFriend=n=>S.friends.some(f=>f[0]===n);
const P_TABS=['Posts','Saved','Reviews','Tagged'];
function person(sl){
  const P=personData(sl), fr=isFriend(P.name), req=(S.friendReq||[]).includes(P.name), first=P.name.split(' ')[0];
  if(S.pTabFor!==sl){S.pTabFor=sl; S.pTab='posts'}
  if(!['posts','saved','reviews','tagged'].includes(S.pTab)) S.pTab='posts';
  const avg=P.reviews.length?(P.reviews.reduce((a,r)=>a+r.stars,0)/P.reviews.length):0, again=P.reviews.filter(r=>r.stars>=4).length;
  const t=P.upcoming&&T(P.upcoming), blocked=(S.blocked||[]).some(b=>b[0]===P.name), locked=P.postsPrivate&&!fr;
  if(blocked) return `<div class="card empty" style="max-width:560px;margin:40px auto"><h2 style="font-size:22px;color:var(--fg)">You blocked ${esc(P.name)}</h2><p>They can't see your profile or message you.</p><button class="btn btn-line btn-sm" data-unblock style="margin-top:12px">Unblock</button></div>`;
  const lockCard=(h,p,btn)=>`<div class="card sec op-lock"><span class="vf-ic" style="background:var(--chip);color:var(--muted)">${I('lock')}</span><div><b>${h}</b><p class="hint">${p}</p></div>${btn?`<button class="btn btn-primary btn-sm" data-addf ${req?'disabled':''}>${req?'Requested':'Add friend'}</button>`:''}</div>`;
  const empty=m=>`<div class="card empty"><p>${m}</p></div>`;
  let body='';
  if(S.pTab==='posts') body=locked?lockCard('Posts are for friends only',`You can still request to join ${esc(first)}'s trips without being friends. Reviews are always visible.`,true):P.grid.length?postGrid(P.grid,P.name):empty(`${esc(first)} hasn't posted yet.`);
  else if(S.pTab==='saved') body=lockCard('Saved is private',`Only ${esc(first)} can see the trips and posts they save. Your own saved items are private too.`);
  else if(S.pTab==='reviews') body=`<div style="display:grid;gap:14px">
     ${P.reviews.length?`<section class="card sec op-score"><div><b>${avg.toFixed(1)}</b><span class="stars-ro">${'★'.repeat(Math.round(avg))}${'☆'.repeat(5-Math.round(avg))}</span></div><p>From ${P.reviews.length} review${P.reviews.length>1?'s':''} · ${again} of ${P.reviews.length} would travel with ${esc(first)} again</p></section>`:''}
     <section class="card sec" aria-labelledby="rvh"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h2 id="rvh" style="font-size:20px">Reviews from travel mates</h2><span class="pill p-mut">Always visible</span></div>
      <p class="hint">Reviews show on every profile, even private ones, so you can decide before joining a trip with someone. The person reviewed can post one reply, and anyone can report a false or abusive review.</p>
      ${P.reviews.length?P.reviews.map((r,i)=>`<div class="op-rev"><div class="person">${av(r.who,i)}<div><b><a href="#u-${slug(r.who)}">${esc(r.who)}</a></b><small>${esc(r.trip)} · ${r.when}</small></div><span class="stars-ro" aria-label="${r.stars} out of 5 stars">${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)}</span></div>
        <p>${esc(r.text)}</p>${r.reply?`<div class="op-reply"><b>Reply from ${esc(first)}</b><p>${esc(r.reply)}</p></div>`:''}${r.removed?'<p class="hint"><i>Reported. Our team is checking this review.</i></p>':`<button class="linkbtn muted" data-revrep="${i}" style="font-size:13px">Report review</button>`}</div>`).join(''):`<p class="hint"><i>No reviews yet. ${esc(first)} gets reviews after their first trip on Payana.</i></p>`}</section></div>`;
  else {const tg=[...(P.mutual||[]),...S.friends.map(f=>f[0])].filter(n=>n!==P.name); body=locked?lockCard(`Photos ${esc(first)} is tagged in are for friends only`,'Add them as a friend to see these.',true):P.tagged.length?postGrid(P.tagged,i=>tg[i%tg.length]||me().name):empty(`No one has tagged ${esc(first)} yet.`)}
  return `<div class="pcover"><img src="${src(P.cover)}" alt=""></div>
   <div class="phead"><div class="bigav" style="background:#E8D7C3">${esc(P.name.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase())}</div><div class="who"><h1>${esc(P.name)}${/selfie|ID/.test(P.v)?'<span class="vf" style="width:22px;height:22px;font-size:13px">✓</span>':''}</h1><small>@${esc(P.user)} · ${esc(P.area)} · ${esc(P.v)}</small></div>
    <div class="btns">${fr?'<span class="btn btn-soft btn-sm" aria-disabled="true">Friends ✓</span>':`<button class="btn btn-primary btn-sm" data-addf ${req?'disabled':''}>${req?'Requested':'Add friend'}</button>`}<a class="btn btn-soft btn-sm" href="#messages">Message</a>
     <details class="mmore"><summary class="btn btn-line btn-sm" aria-label="More options" style="list-style:none">⋯</summary><div class="mmenu"><button data-pshare>Share profile</button><button class="danger" data-prep>Report ${esc(first)}</button><button class="danger" data-pblock>Block ${esc(first)}</button></div></details></div></div>
   <div class="stats"><button class="stat" data-pstat="posts"><b>${P.posts}</b><small>Posts</small></button><div class="stat" style="cursor:default;background:none"><b>${P.friends}</b><small>Friends</small></div><div class="stat" style="cursor:default;background:none"><b>${P.trips}</b><small>Trips done</small></div></div>
   <div style="display:grid;gap:14px;padding:0 20px 20px">${P.mutual.length?`<p class="hint">Friends with ${P.mutual.slice(0,2).map(esc).join(', ')}${P.mutual.length>2?` and ${P.mutual.length-2} other`:''}</p>`:''}${P.bio?`<p style="max-width:60ch">${esc(P.bio)}</p>`:''}${langLine(P.langs)}
    ${P.tags.length?`<div class="tags">${P.tags.map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</div>`:''}
    ${t?`<a class="upbanner" href="#trip-${t.id}"><img src="${src(t.img)}" alt=""><div><span class="eyebrow">Upcoming trip</span><br><b style="font-size:17px">${t.name}</b><br><small style="color:var(--muted)">${t.dates} · ${t.seats} seats</small></div><span class="btn btn-primary btn-sm">Request to join</span></a>`:''}</div>
   <div class="subtabs" role="tablist">${P_TABS.map(x=>{const k=x.toLowerCase(); return `<button role="tab" data-ptab="${k}" aria-selected="${S.pTab===k}">${x}${k==='saved'?` <span aria-label="private" style="display:inline-flex;vertical-align:-2px;opacity:.7">${I('lock')}</span>`:''}</button>`}).join('')}</div>${body}`;
}
bind.person=sl=>{const P=personData(sl);
  $('#view').addEventListener('click',e=>{
    const tb=e.target.closest('[data-ptab]'); if(tb){e.preventDefault(); if(S.pTab!==tb.dataset.ptab){S.pTab=tb.dataset.ptab; swapTab(person,sl)} return}
    const st=e.target.closest('[data-pstat]'); if(st){S.pTab=st.dataset.pstat; swapTab(person,sl); const s=$('.subtabs'); if(s) s.scrollIntoView({behavior:'smooth',block:'start'}); return}
    if(e.target.closest('[data-addf]')){S.friendReq=S.friendReq||[]; S.friendReq.push(P.name); route(); demoToast('no request was sent. In the real app they need to accept it.'); return}
    const rv=e.target.closest('[data-revrep]'); if(rv){const r=P.reviews[+rv.dataset.revrep]; openReport({what:'review',name:'review by '+r.who,onSent:()=>{r.removed=true; route()}}); return}
    if(e.target.closest('[data-prep]')){e.target.closest('details').open=false; openReport({what:'person',name:P.name}); return}
    if(e.target.closest('[data-pblock]')){S.blocked=S.blocked||[]; S.blocked.unshift([P.name,'Blocked just now']); route(); demoToast(P.name+' blocked on this page only.'); return}
    if(e.target.closest('[data-unblock]')){S.blocked=S.blocked.filter(b=>b[0]!==P.name); route(); return}
    if(e.target.closest('[data-pshare]')){e.target.closest('details').open=false; demoToast('sharing isn\'t connected yet. No link was copied.')}
  });
};
