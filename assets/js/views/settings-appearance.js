/* ---------- SETTINGS › APPEARANCE (Dark / Light / Liquid Glass) ----------
   Three optional modes. Dark is the default (the current look).
   Liquid Glass also lets you pick one of 5 illustrated backgrounds.
   Reduce transparency makes Liquid Glass panels solid for easier reading. */
SET_TABS.splice(Math.max(1,SET_TABS.findIndex(t=>t[0]==='privacy')+1),0,['appearance','Appearance']);
function apMini(k){
  const p={dark:['#17110D','#21180F','#F6EADB'],light:['#FBF3E6','#FFF9F0','#2A1A12'],glass:[null,'rgba(255,248,238,.28)','#FFF8EE']}[k];
  const card=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${p[1]}"${k==='glass'?' stroke="#fff" stroke-opacity=".7"':''}/>`;
  return `<svg viewBox="0 0 120 90" aria-hidden="true">${p[0]?`<rect width="120" height="90" fill="${p[0]}"/>`:''}
    <rect width="28" height="90" fill="${p[1]}"/><rect x="6" y="7" width="12" height="12" rx="3" fill="#C4552D"/>
    ${[26,34,42].map(y=>`<rect x="6" y="${y}" width="16" height="3" rx="1.5" fill="${p[2]}" opacity=".55"/>`).join('')}
    ${card(34,8,80,46)}<rect x="40" y="15" width="38" height="5" rx="2.5" fill="${p[2]}"/><rect x="40" y="25" width="60" height="3" rx="1.5" fill="${p[2]}" opacity=".55"/><rect x="40" y="40" width="26" height="8" rx="4" fill="#C4552D"/>
    ${card(34,60,38,24)}${card(76,60,38,24)}</svg>`;
}
SET_EXTRA.appearance=()=>{const cur=theme.get(), solid=theme.solid();
  const opts=[['dark','Dark','The current look. Easy on the eyes at night.'],['light','Light','Warm cream background for bright daylight.'],['glass','Liquid Glass','See-through frosted panels over a travel scene you choose.']];
  return `<div class="card sec"><h2>Appearance</h2><p class="hint">Choose how Payana looks. It changes straight away and you can switch back any time.</p>
  <fieldset class="ap-opts" aria-label="Appearance mode">${opts.map(([k,l,s])=>`<label class="ap-opt"><input type="radio" name="ap-mode" value="${k}" ${cur===k?'checked':''}>
    <span class="ap-mini ${k}">${apMini(k)}</span><span class="ap-tick" aria-hidden="true">✓</span>
    <span><b>${l}${k==='glass'?' <span class="ap-new">New</span>':''}</b><small>${s}</small></span></label>`).join('')}</fieldset>
  ${cur==='glass'?`<div class="ap-bgs-box"><fieldset class="ap-bgs"><legend>Liquid Glass background</legend>${Object.entries(PAYANA_GLASS_BGS).map(([k,l])=>`<label class="ap-bg"><input type="radio" name="ap-bg" value="${k}" ${theme.bg()===k?'checked':''}><img src="img/bg/glass-${k}.svg" alt="" loading="lazy">${l}</label>`).join('')}</fieldset></div>`:''}
  <label class="setrow ${cur==='glass'?'':'is-off'}" for="ap-solid" data-ap><span><b>Reduce transparency</b><small>Makes glass panels solid so text is easier to read. Only for Liquid Glass.</small></span><span class="toggle"><input type="checkbox" id="ap-solid" ${solid?'checked':''} ${cur==='glass'?'':'disabled'}></span></label>
  <p class="hint">${IS_DEMO?'Demo: saved in this browser only. In the real app it is saved to your account.':'Saved to your account.'}</p></div>`};
SET_CLICK.push((e,draw)=>{
  const r=e.target.closest('input[name="ap-mode"]');
  if(r&&r.value!==theme.get()){theme.set(r.value); draw(); toast(PAYANA_THEMES[r.value]+' mode on'); const n=document.querySelector(`input[name="ap-mode"][value="${r.value}"]`); n&&n.focus(); return}
  const b=e.target.closest('input[name="ap-bg"]');
  if(b&&b.value!==theme.bg()){theme.setBg(b.value); toast(PAYANA_GLASS_BGS[b.value]+' background on'); return}
  const s=e.target.closest('#ap-solid'); if(s){theme.setSolid(s.checked); toast(s.checked?'Reduce transparency on':'Reduce transparency off')}
});
