/* Appearance mode: Dark (default, the current look), Light, or Liquid Glass.
   Liquid Glass has 5 illustrated backgrounds (img/bg/glass-*.svg). They are vector art, so
   they stay sharp on any screen, 4K included.
   Loaded in <head> before the page draws, so there is no flash of the wrong mode.
   Demo: saved in this browser. Live: also save to the user's account so it follows them. */
const PAYANA_THEMES={dark:'Dark',light:'Light',glass:'Liquid Glass'};
const PAYANA_GLASS_BGS={hills:'Misty hills',beach:'Beach sunset',mountains:'Snow peaks',backwaters:'Backwaters',night:'Starry night'};
const theme={
  key:'payana-demo-theme', solidKey:'payana-demo-glass-solid', bgKey:'payana-demo-glass-bg',
  read(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},
  write(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
  get(){const t=this.read(this.key);return PAYANA_THEMES[t]?t:'dark'},
  solid(){return this.read(this.solidKey)===true},
  bg(){const b=this.read(this.bgKey);return PAYANA_GLASS_BGS[b]?b:'hills'},
  apply(){
    const r=document.documentElement, t=this.get();
    r.setAttribute('data-theme',t);
    r.setAttribute('data-glass-bg',this.bg());
    if(t==='glass'&&this.solid()) r.setAttribute('data-glass','solid'); else r.removeAttribute('data-glass');
    const m=document.querySelector('meta[name="theme-color"]'); if(m) m.content=t==='light'?'#FBF3E6':t==='glass'?'#2A1F2E':'#17110D';
  },
  set(t){this.write(this.key,t); this.apply()},
  setSolid(on){this.write(this.solidKey,!!on); this.apply()},
  setBg(b){if(PAYANA_GLASS_BGS[b]){this.write(this.bgKey,b); this.apply()}}
};
theme.apply();
