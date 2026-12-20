(() => {
  let snapshot=null, seq=0;
  window.addEventListener('planet-transits', e=>{
    snapshot={...(e.detail||{}),seq:++seq,date:document.getElementById('transitDate')?.value||''};
  });
  const id=x=>document.getElementById(x);
  window.RahuBridge={
    getSnapshot:()=>snapshot,
    refresh:()=>{window.dispatchEvent(new Event('resize'));window.refreshPlanetWheel?.();},
    setDate:async(value,live=false)=>{
      const input=id('transitDate'), calc=id('calculateTransit');
      if(!input||!calc)throw Error('တွက်ချက်စနစ် မဖွင့်ရသေးပါ');
      // All-wheel comparison uses Mandalay / Myanmar Standard Time, as the first three original wheels do.
      if(id('cityV4')){
        id('cityV4').value='21.9588,96.0891,6.5';
        id('cityV4').dispatchEvent(new Event('change'));
        id('applyV4').click();
      }
      if(id('pakkhaMode')?.getAttribute('aria-pressed')!=='true')id('pakkhaMode')?.click();
      const prior=seq;
      if(live)id('nowTransit').click();
      else {
        input.value=input.step==='60'?value.slice(0,16):value.length===16?value+':00':value;
        if(!input.value)throw Error('ရက်စွဲ မမှန်ပါ');
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new Event('change'));
        calc.click();
      }
      for(let i=0;i<100;i++){
        if(seq>prior && snapshot?.planets?.length===9)return snapshot;
        if(seq>prior && /မရရှိ|အတွင်း ရက်စွဲရွေး|မတွက်နိုင်/.test(snapshot?.status||''))return snapshot;
        await new Promise(r=>setTimeout(r,50));
      }
      return seq>prior?snapshot:{planets:[],status:'ဒေတာ မရရှိသေးပါ'};
    }
  };
})();
