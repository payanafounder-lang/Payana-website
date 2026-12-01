/* ---------- PROFILE BANNER: photo, GIF or 10-second silent video (1 Dec 2026) ----------
   Photos stay as before (cropped JPEG in the user record). GIFs and videos are kept as files in this
   browser's IndexedDB; the user record only notes the kind (coverKind), the vertical position (coverY)
   and where the 10 seconds start (coverStart).
   Video banners always play by themselves, silent, looping the chosen 10 seconds. There is no
   play/pause button. They pause only while scrolled off-screen.
   Live: do this on the server instead: remove the audio track, cut to the chosen 10 s,
   convert to MP4 (H.264, ~720p) with a poster frame, and convert GIFs to MP4/WebP. */
const BAN_MAX=10, BAN={id:null,url:null};
function bdb(){return new Promise((res,rej)=>{const r=indexedDB.open('payana-media',1); r.onupgradeneeded=()=>r.result.createObjectStore('m'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error)})}
async function bget(k){try{const d=await bdb(); return await new Promise(res=>{const q=d.transaction('m').objectStore('m').get(k); q.onsuccess=()=>res(q.result||null); q.onerror=()=>res(null)})}catch(e){return null}}
async function bput(k,v){try{const d=await bdb(); await new Promise((res,rej)=>{const t=d.transaction('m','readwrite'), st=t.objectStore('m'); v==null?st.delete(k):st.put(v,k); t.oncomplete=res; t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error)}); return true}catch(e){return false}}
async function bannerURL(u){if(!u.coverKind||u.coverKind==='img') return null; if(BAN.id===u.cover&&BAN.url) return BAN.url;
  const b=await bget('banner'); if(!b) return null; if(BAN.url) URL.revokeObjectURL(BAN.url); BAN.id=u.cover; BAN.url=URL.createObjectURL(b); return BAN.url}
function banMedia(b,url){const pos=`object-position:50% ${b.y??50}%`;
  return b.kind==='vid'?`<video src="${url}" muted autoplay playsinline webkit-playsinline preload="auto" disablepictureinpicture data-bs="${b.start||0}" style="${pos}" aria-hidden="true" tabindex="-1"></video>`:`<img src="${url}" alt="" style="${pos}">`}
/* keep a video silent, playing and looping inside its 10-second window */
function wireBanVid(v){const st=()=>+v.dataset.bs||0, en=()=>Math.min(isFinite(v.duration)?v.duration:st()+BAN_MAX,st()+BAN_MAX);
  v.muted=true; v.defaultMuted=true; v.volume=0;
  const go=()=>{try{v.currentTime=st()}catch(e){}}; v.readyState>=1?go():v.addEventListener('loadedmetadata',go,{once:true});
  v.addEventListener('timeupdate',()=>{if(v.currentTime>=en()-.06||v.currentTime<st()-.3) v.currentTime=st()});
  v.addEventListener('ended',()=>{v.currentTime=st(); banPlay(v)});
  v.addEventListener('volumechange',()=>{if(!v.muted||v.volume){v.muted=true; v.volume=0}});
  v.addEventListener('pause',()=>{if(v.isConnected&&!document.hidden&&!v.dataset.off) setTimeout(()=>banPlay(v),150)});
  v.addEventListener('canplay',()=>banPlay(v),{once:true}); banPlay(v)}
/* start a banner video; if the browser blocks it (e.g. iPhone Low Power Mode), start on the next touch, tap, scroll or key */
function banPlay(v){if(!v.isConnected||v.dataset.off) return; const p=v.play(); if(p&&p.catch) p.catch(()=>{
  if(v.dataset.wait) return; v.dataset.wait=1; const ev=['pointerdown','touchstart','keydown','scroll'];
  const go=()=>{ev.forEach(t=>removeEventListener(t,go,true)); delete v.dataset.wait; banPlay(v)};
  ev.forEach(t=>addEventListener(t,go,{capture:true,passive:true}))})}
addEventListener('visibilitychange',()=>{if(!document.hidden) document.querySelectorAll('.pcover video,.ep-cmed video,.bnp-frame video').forEach(banPlay)});
/* profile page: fill in a GIF / video banner once it's read from IndexedDB */
async function hydrateBanner(){const box=$('.pcover'); if(!box) return; const u=me(), k=u.coverKind;
  if((k==='gif'||k==='vid')&&!box.querySelector('img,video')){const url=await bannerURL(u); if(!box.isConnected) return;
    if(!url){box.insertAdjacentHTML('afterbegin',`<img src="${src(S.profile.cover)}" alt="">`); return}
    box.insertAdjacentHTML('afterbegin',banMedia({kind:k,y:u.coverY,start:u.coverStart},url))}
  const v=box.querySelector('video'); if(!v) return; wireBanVid(v);
  if('IntersectionObserver' in window){const io=new IntersectionObserver(([en])=>{if(!v.isConnected){io.disconnect(); return} if(en.isIntersecting){delete v.dataset.off; banPlay(v)} else {v.dataset.off=1; v.pause()}}); io.observe(v)}}
/* position a GIF / choose the 10 seconds of a video */
function openBannerPicker(it,onDone){
  const vid=it.kind==='vid', d=vid&&isFinite(it.dur)?it.dur:0, maxS=d>BAN_MAX?d-BAN_MAX:0; let y=50, s=0, used=false;
  const fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+Math.floor((t%1)*10);
  const o=openModal(`<div class="sheet bnp"><div class="sheet-top"><h2 style="font-size:22px">${vid?'Choose your 10 seconds':'Position your GIF'}</h2><button type="button" class="x" data-close aria-label="Close">×</button></div>
    <div class="bnp-frame" id="bnpf">${banMedia({kind:it.kind,y,start:s},it.url)}<span class="bnp-chip" style="left:10px;top:10px">Drag up or down to position</span>${vid?`<span class="bnp-chip" style="right:10px;bottom:10px">${I('mute')}No sound</span>`:''}</div>
    ${vid?(maxS>0?`<div class="bnp-tl" aria-hidden="true"><span id="bnpwin"></span></div><label class="in" for="bnps">Start at<output id="bnpo"></output><input type="range" id="bnps" min="0" max="${maxS.toFixed(1)}" step="0.1" value="0"></label>`:'')+`<p class="bnp-info" id="bnpinfo"></p>`:`<p class="bnp-info">GIFs play on a loop on your profile.</p>`}
    <div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn btn-line btn-sm" data-close>Cancel</button><button type="button" class="btn btn-primary btn-sm" data-ok>Use as banner</button></div></div>`,
    {label:vid?'Choose banner video section':'Position banner GIF',onClose:()=>{if(!used) URL.revokeObjectURL(it.url)}});
  const m=o.m, fr=m.querySelector('#bnpf'), media=fr.querySelector('img,video'), v=fr.querySelector('video');
  const info=()=>{if(!vid) return; const w=m.querySelector('#bnpwin'); if(w){w.style.left=s/d*100+'%'; w.style.width=BAN_MAX/d*100+'%'}
    const ou=m.querySelector('#bnpo'); if(ou) ou.textContent=fmt(s);
    m.querySelector('#bnpinfo').textContent=maxS>0?`Plays ${fmt(s)} to ${fmt(s+BAN_MAX)} on a loop, with no sound.`:`Your video is ${d.toFixed(1)} seconds, so all of it plays on a loop, with no sound.`};
  if(v){wireBanVid(v); m.querySelector('#bnps')?.addEventListener('input',e=>{s=+e.target.value; v.dataset.bs=s; v.currentTime=s; info()})}
  info();
  let drag=null; const setY=val=>{y=Math.max(0,Math.min(100,val)); media.style.objectPosition=`50% ${y}%`};
  fr.addEventListener('pointerdown',e=>{fr.setPointerCapture(e.pointerId); drag={y0:e.clientY,v0:y}});
  fr.addEventListener('pointermove',e=>{if(drag) setY(drag.v0-(e.clientY-drag.y0)/fr.clientHeight*60)});
  const up=()=>{drag=null}; fr.addEventListener('pointerup',up); fr.addEventListener('pointercancel',up);
  fr.tabIndex=0; fr.setAttribute('aria-label','Banner position. Use the up and down arrow keys to move it.');
  fr.addEventListener('keydown',e=>{if(e.key==='ArrowUp'){e.preventDefault(); setY(y+5)} else if(e.key==='ArrowDown'){e.preventDefault(); setY(y-5)}});
  m.querySelector('[data-ok]').onclick=()=>{used=true; o.close(); onDone({y,start:+s.toFixed(1)})};
  m.querySelector('[data-ok]').focus();
}
