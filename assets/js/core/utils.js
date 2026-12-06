/* Shared helpers used by every screen: DOM lookup, HTML escaping, icons,
   image paths, rupee formatting, avatars and the toast message. */
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I=(n,st='')=>`<svg class="i" ${st}><use href="#i-${n}"/></svg>`;
/* "Languages you speak" line shown under the bio on profiles. Takes the saved text, e.g. "Kannada, English". */
const langLine=l=>{const a=String(l||'').split(/[,/]+/).map(x=>x.trim()).filter(Boolean); return a.length?`<p class="plangs">${I('chat')}<span><b>Speaks</b> ${a.map(esc).join(' · ')}</span></p>`:''};
// Image reference → URL. Numbers/names map to img/<name>.webp; data: and blob: URLs (user uploads) pass through.
const src=x=>/^(data|blob):/.test(String(x))?x:`img/${x}.webp`;
const rupee=n=>'₹'+n.toLocaleString('en-IN');
const COL=['#F2C14E','#CFE3DC','#F3B49A','#E8D7C3','#BFD8F2','#D9C8F0'];
// Trip group role: "Host · 11 trips" -> big "Host" badge after the name, "11 trips" stays small under it.
const roleTag=r=>/^Host\b/.test(r||'')?' <span class="role-tag">Host</span>':'';
const roleSub=r=>(r||'').replace(/^Host\s*(·\s*)?/,'')||'&nbsp;';
const av=(n,i=0,size)=>`<span class="av" style="background:${COL[i%COL.length]}${size?`;width:${size}px;height:${size}px`:''}">${esc(n.split(' ').map(x=>x[0]).join('').slice(0,2))}</span>`;
function toast(t){const e=$('#toast'); e.textContent=t; e.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>e.hidden=true,2800)}
// Use for any action that is only simulated in the demo (nothing is sent, saved to a server, or charged).
function demoToast(t){toast(IS_DEMO?'Demo: '+t:t)}
// Name → address-friendly id, e.g. "Rohit S." → "rohit-s" (used for #u-<slug> profile links).
const slug=n=>String(n).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
