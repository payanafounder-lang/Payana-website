/* Router: shows the landing page, a public page or an app screen based on the #hash in the address.
   Screens register a render function (by name) and an optional bind[name] for event wiring.
   Address forms: #feed (screen), #trip-coorg (screen + argument after the first "-"). */
/* ---------- ROUTER ---------- */
// App screens: need a (demo) session, otherwise the log-in sheet opens.
const APP=['calendar','newtrip','feed','explore','mytrips','messages','communities','profile','create','plan','settings','editprofile','notifications','admin',
  'consent','welcome','verify','review','manage','community','post','person','notfound','search','support','appeal','tripday','story'];
// Screens that take an argument after the first "-", e.g. #trip-coorg, #legal-privacy.
const PREFIXED=['trip','legal','about','review','manage','community','post','u','t','help','tripday'];
// Short address names → screen names (#u-rohit-s → person, #t-coorg → sharedTrip).
const ALIAS={u:'person',t:'sharedTrip'};
// Public pages: anyone can open them, signed in or not (rules, about, password reset).
const PUBLIC=['legal','about','reset','sharedTrip','help','paused'];
// App screens shown full width without the member menu (admin has its own menu).
const FOCUS=['admin','consent','welcome'];
function splitHash(h){const i=h.indexOf('-'); return i>0&&PREFIXED.includes(h.slice(0,i))?[h.slice(0,i),h.slice(i+1)]:[h,'']}
function screens(){return {calendar,newtrip,feed,explore,mytrips,messages,communities,profile,create,plan,settings,editprofile,notifications,admin,trip,legal,about,reset,
  consent,welcome,verify,review,manage,community,post,person,sharedTrip,help,paused,notfound,search,support,appeal,tripday,story:storyNew}}
function route(){
  const h=location.hash.slice(1)||'top', [raw,arg]=splitHash(h); let base=ALIAS[raw]||raw;
  // Team change (18 Nov): no separate Friends page. Old #friends links open the friends list on the profile.
  if(base==='friends'){S.openFriends=true; location.replace('#profile'); return}
  if(base==='saved'){S.profTab='saved'; location.replace('#profile'); return}
  if(PUBLIC.includes(base)){showPublic(base,arg); return}
  const inApp=APP.includes(base)||base==='trip';
  if(inApp&&!authed()){pending=h; showLanding(); openM('login'); return}
  if(!inApp){const el=document.getElementById(h); if(authed()&&h!=='top'&&!(el&&el.closest('#landing'))) base='notfound'; else {showLanding(); return}}
  $('#landing').hidden=true; $('#public').hidden=true; $('#app').hidden=false; document.body.classList.add('in-app');
  $('#app').classList.toggle('focus',FOCUS.includes(base));
  const u=me(); $('#mename').textContent=u.name; const ma=$('#meav'); if(u.photo) ma.innerHTML=`<img src="${u.photo}" alt="">`; else ma.textContent=u.name.split(' ').map(x=>x[0]).join('').slice(0,2).toUpperCase();
  $$('[data-nav]').forEach(a=>a.classList.toggle('on',a.dataset.nav===base||((base==='trip'||base==='communities'||base==='community')&&a.dataset.nav==='explore')||((base==='plan'||base==='newtrip'||base==='calendar')&&a.dataset.nav==='mytrips')||((base==='settings'||base==='editprofile')&&a.dataset.nav==='profile')||(base==='story'&&a.dataset.nav==='create')));
  const old=$('#view'), v=old.cloneNode(false); old.replaceWith(v);
  v.innerHTML=`<div class="page">${screens()[base](arg)}</div>`; bind[base]&&bind[base](arg);
  updateBadges(); island.refresh();
  scrollTo({top:0,behavior:'instant'});
}
/* Team change (12 Dec): switching profile tabs (Posts / Saved / Reviews / Tagged) swaps only what sits
   under the tab bar. route() redraws the whole page and jumps to the top, so it isn't used here.
   render: the screen's render function (profile or person); arg: its argument.
   The page never moves: the scroll position stays where it was, even when the new tab is shorter,
   focus stays on the tab that was clicked, and the cover, story ring and page animation don't replay. */
function swapTab(render,arg){
  const view=$('#view'), bar=view&&view.querySelector('.page > .subtabs');
  const tmp=document.createElement('div'); tmp.innerHTML=render(arg);
  const nbar=tmp.querySelector('.subtabs');
  if(!bar||!nbar){route(); return}   // page changed shape (e.g. person just got blocked): full redraw
  const page=bar.parentNode, y=scrollY;
  // Tab buttons stay in place; only their selected state changes.
  const nb=nbar.querySelectorAll('[role="tab"]');
  bar.querySelectorAll('[role="tab"]').forEach((b,i)=>nb[i]&&b.setAttribute('aria-selected',nb[i].getAttribute('aria-selected')));
  // Replace the old tab content with the new one.
  page.style.minHeight='';
  while(bar.nextSibling) bar.nextSibling.remove();
  const added=[...tmp.childNodes].slice([...tmp.childNodes].indexOf(nbar)+1);
  // While the new content settles, the browser must not anchor the scroll to it (photo tiles move as
  // they pack, and scroll anchoring would follow them up the page). The tab bar stays the anchor.
  added.forEach(n=>n.nodeType===1&&(n.style.overflowAnchor='none'));
  const frag=document.createDocumentFragment(); added.forEach(n=>frag.append(n)); page.append(frag);
  // Pack photo grids now (normally done right after drawing) so their final height is known below.
  if(typeof masLayout==='function') page.querySelectorAll('.pgridimg.masonry:not([data-mas])').forEach(g=>{g.dataset.mas=1; masLayout(g); masRO&&masRO.observe(g)});
  // Hand anchoring back once the tab's photos have loaded (or after 3s at most).
  const imgs=page.querySelectorAll('.subtabs ~ * img'), wait=[...imgs].filter(i=>!i.complete).map(i=>new Promise(r=>{i.addEventListener('load',r,{once:true}); i.addEventListener('error',r,{once:true})}));
  Promise.race([Promise.all(wait),new Promise(r=>setTimeout(r,3000))]).then(()=>requestAnimationFrame(()=>added.forEach(n=>n.nodeType===1&&(n.style.overflowAnchor=''))));
  // A shorter tab (or a photo grid that shrinks as its photos load) would leave the page too short for
  // where we are, and the browser would pull it upward. Give the page a floor just tall enough for the
  // current scroll position; it only adds space when the content is shorter (cleared on the next swap or page).
  const top=page.getBoundingClientRect().top+scrollY, below=document.documentElement.scrollHeight-(top+page.offsetHeight);
  page.style.minHeight=Math.max(0,Math.ceil(y+innerHeight-top-below))+'px';
  if(scrollY!==y) scrollTo({top:y,behavior:'instant'});
}
function showPublic(base,arg){
  $('#landing').hidden=true; $('#app').hidden=true; $('#public').hidden=false; document.body.classList.remove('in-app'); island.refresh();
  $('#pubcta').innerHTML=authed()?`<a class="btn btn-primary btn-sm" href="#feed">Open Payana</a>`:`<button class="btn btn-line btn-sm" data-open="login">Log in</button><button class="btn btn-primary btn-sm" data-open="signup">Sign up free</button>`;
  $$('#pubcta [data-open]').forEach(b=>b.addEventListener('click',()=>openM(b.dataset.open)));
  const old=$('#pview'), v=old.cloneNode(false); old.replaceWith(v);
  v.innerHTML=screens()[base](arg); bind[base]&&bind[base](arg);
  scrollTo({top:0,behavior:'instant'});
}
function showLanding(){$('#app').hidden=true; $('#public').hidden=true; $('#landing').hidden=false; document.body.classList.remove('in-app'); island.refresh();
  $('#navcta').innerHTML=authed()?`<a class="btn btn-primary" href="#feed">Open Payana</a>`:`<button class="btn btn-glass login" data-open="login">Log in</button><button class="btn btn-primary" data-open="signup">Sign up free</button>`;
  $$('#navcta [data-open]').forEach(b=>b.addEventListener('click',()=>openM(b.dataset.open)));
  const h=location.hash.slice(1); if(h&&h!=='top'){const el=document.getElementById(h); el&&el.closest('#landing')&&setTimeout(()=>el.scrollIntoView(),0)}
}
// Counters in the member menu (unread notifications, etc.)
function updateBadges(){const n=S.notifs.filter(x=>!x.read).length, b=$('#ntbadge'); if(b){b.textContent=n; b.hidden=!n}}
// Close any open sheet (report, friends list, feedback...) when the page changes, e.g. with the Back button.
addEventListener('hashchange',()=>document.querySelectorAll('.modal:not(#modal)').forEach(m=>m.remove()));
addEventListener('hashchange',route);
const bind={};
/* Team change (25 Nov): tapping Home (menu, phone tab bar or the Payana logo) always refreshes the feed.
   From another page it opens a fresh feed at the top. Already on the feed: jump to the top, show a
   short "Refreshing" spinner, then draw the feed again. Live: this is where the app fetches new posts. */
document.addEventListener('click',e=>{
  const a=e.target.closest('#app a[href="#feed"]'); if(!a||e.ctrlKey||e.metaKey||e.shiftKey) return;
  const h=location.hash.slice(1); if(h!=='feed') return;
  e.preventDefault(); refreshFeed();
});
let feedBusy=false;
function refreshFeed(){if(feedBusy) return; feedBusy=true;
  scrollTo({top:0,behavior:'smooth'});
  const sp=document.createElement('div'); sp.className='feed-refresh'; sp.setAttribute('role','status');
  sp.innerHTML='<span class="fr-spin" aria-hidden="true"></span>Refreshing'; document.body.append(sp);
  setTimeout(()=>{route(); sp.remove(); feedBusy=false},700);
}
