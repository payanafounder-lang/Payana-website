/* Appearance mode: Dark (default, the current look), Light, or Liquid Glass.
   Loaded in <head> before the page draws, so there is no flash of the wrong mode.
   Demo: saved in this browser. Live: also save to the user's account so it follows them. */
const PAYANA_THEMES={dark:'Dark',light:'Light',glass:'Liquid Glass'};
const theme={
  key:'payana-demo-theme', solidKey:'payana-demo-glass-solid',
  get(){try{const t=JSON.parse(localStorage.getItem(this.key));return PAYANA_THEMES[t]?t:'dark'}catch(e){return 'dark'}},
  solid(){try{return JSON.parse(localStorage.getItem(this.solidKey))===true}catch(e){return false}},
  apply(t,solid){
    const r=document.documentElement; t=PAYANA_THEMES[t]?t:'dark';
    r.setAttribute('data-theme',t);
    if(t==='glass'&&solid) r.setAttribute('data-glass','solid'); else r.removeAttribute('data-glass');
    const m=document.querySelector('meta[name="theme-color"]'); if(m) m.content=t==='light'?'#FBF3E6':t==='glass'?'#3a2418':'#17110D';
  },
  set(t){try{localStorage.setItem(this.key,JSON.stringify(t))}catch(e){} this.apply(t,this.solid())},
  setSolid(on){try{localStorage.setItem(this.solidKey,JSON.stringify(!!on))}catch(e){} this.apply(this.get(),on)}
};
theme.apply(theme.get(),theme.solid());
