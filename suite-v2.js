(() => {
'use strict';
const names={dwi:'ဒွိဒင်္ဂ',satthanga:'ဆဋ္ဌင်္ဂ',pakkha:'ပက္ခ',dina:'ဒိန',khana:'ခဏ'};
const keys=Object.keys(names),frames={}, $=id=>document.getElementById(id), mm=x=>String(x).replace(/[0-9]/g,d=>'၀၁၂၃၄၅၆၇၈၉'[+d]), en=x=>String(x).replace(/[၀-၉]/g,d=>'၀၁၂၃၄၅၆၇၈၉'.indexOf(d));
let active='dwi',busy=false, sharedDate=null, lastResults=null;
const now=()=>new Date(Date.now()+23400000).toISOString().slice(0,16);
$('commonDate').value=now();
function make(key){
 if(frames[key])return frames[key];
 const f=document.createElement('iframe');f.title=names[key];f.hidden=true;f.src='./wheel-v2-'+key+'.html';
 const promise=new Promise((resolve,reject)=>{let timeout=setTimeout(()=>reject(Error(names[key]+' ဖွင့်မရပါ')),45000);
 f.addEventListener('load',()=>{clearTimeout(timeout);try{if(!f.contentWindow.RahuBridge)throw Error(names[key]+' တွက်ချက်စနစ် မရပါ');resolve(f.contentWindow.RahuBridge);}catch(e){reject(e);}}, {once:true});});
 // Avoid unhandled rejection until a caller awaits this frame.
 promise.catch(()=>{});
 frames[key]={f,promise};$('stage').append(f);return frames[key];
}
async function show(key){
 if(!keys.includes(key))key='dwi';
 active=key;$('analysis').hidden=true;$('stage').hidden=false;
 for(const button of document.querySelectorAll('[data-wheel]'))button.setAttribute('aria-selected',String(button.dataset.wheel===key));
 for(const obj of Object.values(frames))obj.f.hidden=true;
 const existed=!!frames[key],o=make(key);o.f.hidden=false;
 $('loading').hidden=existed;$('loading').textContent='စက် ဖွင့်နေပါသည်…';
 try{const bridge=await o.promise;if(sharedDate&&!existed)await bridge.setDate(sharedDate);
 if(active===key){$('loading').hidden=true;requestAnimationFrame(()=>bridge.refresh());}}
 catch(e){if(active===key){$('loading').hidden=false;$('loading').textContent='စက် မဖွင့်နိုင်ပါ။ စာမျက်နှာ Refresh လုပ်ပါ။';}}
}
function nav(key){if(location.hash!=='#'+key)location.hash=key;else show(key);}
for(const b of document.querySelectorAll('[data-wheel]'))b.onclick=()=>nav(b.dataset.wheel);
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
$('compareBtn').onclick=()=>{$('stage').hidden=true;$('analysis').hidden=false;for(const b of document.querySelectorAll('[data-wheel]'))b.setAttribute('aria-selected','false');};
$('nowDate').onclick=()=>{$('commonDate').value=now();};
function selectedDate(){const value=$('commonDate').value;if(!$('commonDate').checkValidity()||!value)throw Error('ရက်စွဲနှင့် အချိန် စစ်ပါ။');return value.slice(0,16);}
function lock(on){busy=on;for(const b of [$('runCompare'),$('calendarBtn'),$('nowDate'),$('commonDate')])b.disabled=on;}
async function collect(date){
 const out={};
 // Load one new frame at a time to limit peak memory / concurrent decoding on phones.
 for(const key of keys){
  try{let bridge=await make(key).promise;out[key]=await bridge.setDate(date);}
  catch(e){out[key]={planets:[],status:String(e.message||e)};}
 }
 return out;
}
function cell(row,value,tag='td',cls=''){let e=document.createElement(tag);e.textContent=value??'—';if(cls)e.className=cls;row.append(e);return e;}
function table(el,headers){el.replaceChildren();const tr=el.createTHead().insertRow();headers.forEach(h=>cell(tr,h,'th'));return el.createTBody();}
function rahu(result){return result?.planets?.find(p=>p.key==='rahu');}
function parse(t){
 t=en(t||'').trim();let m=t.match(/^(\d{2})-(\d{2})-(\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
 if(m)return Date.parse(m[3]+'-'+m[2]+'-'+m[1]+'T'+m[4]+':'+m[5]+':'+(m[6]||'00')+'Z')-23400000;
 m=t.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
 return m?Date.parse(m[1]+'-'+m[2]+'-'+m[3]+'T'+m[4]+':'+m[5]+':'+(m[6]||'00')+'Z')-23400000:NaN;
}
function duration(ms){if(!Number.isFinite(ms))return '—';if(ms<0)return 'ပြီးဆုံး';let s=Math.floor(ms/1000),d=Math.floor(s/86400);s%=86400;return mm((d?d+' ရက် ':'')+[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':'));}
const planets={sun:'သူရိယ',moon:'စန္ဒြာ',mars:'အင်္ဂါ',mercury:'ဗုဒ္ဓ',jupiter:'ဂုရု',venus:'သောကြာ',saturn:'စနေ',rahu:'ရာဟု',ketu:'ကိတ်'};
function display(results,date){
 lastResults=results;
 const body=table($('compareTable'),['ဂြိုဟ်',...keys.map(k=>names[k])]);let same=0;
 for(const p of Object.keys(planets)){
  const row=body.insertRow();cell(row,planets[p]);const items=keys.map(k=>results[k]?.planets?.find(q=>q.key===p));
  const freq={};items.forEach(q=>{if(q)freq[q.nak]=(freq[q.nak]||0)+1;});if(items.every(q=>q&&q.nak===items[0]?.nak))same++;
  items.forEach(q=>cell(row,q?mm(q.nak)+'။ '+q.nakName:'—','td',q&&freq[q.nak]>1?'same':''));
 }
 $('matchStatus').textContent=mm(same)+' / ၉ ဂြိုဟ် စက်အားလုံး တူညီသည် · အစိမ်းရောင် = အနည်းဆုံး ၂ စက် တူညီသည်';
 const changes=table($('changes'),['စက်','ရာဟုနက္ခတ်','နောက်အချိန်','ကွာခြားချိန်']);
 const dateMs=Date.parse(date+':00Z')-23400000;
 for(const k of keys){const q=rahu(results[k]),r=changes.insertRow();cell(r,names[k]);cell(r,q?.nakName);cell(r,q?.exits);cell(r,duration(parse(q?.exits)-dateMs),'td','count');}
 const data=window.RahuData?.['transits.json'];$('audit').replaceChildren();
 const line=x=>{let p=document.createElement('p');p.textContent=x;$('audit').append(p);};
 line('ဒေတာကာလ — '+mm(data?.from||'—')+' မှ '+mm(data?.to||'—'));line(data?.system||'');
 for(const k of keys){let result=results[k],list=result?.planets||[],valid=list.length===9&&new Set(list.map(p=>p.key)).size===9&&list.every(p=>Number.isInteger(p.nak)&&p.nak>=1&&p.nak<=27);line(names[k]+' — '+(valid?'ဂြိုဟ် ၉ လုံး · နက္ခတ်အမှတ် စစ်ဆေးမှု အောင်မြင်':'ဒေတာ မပြည့်စုံ')+' · '+(result?.status||''));}
}
$('runCompare').onclick=async()=>{if(busy)return;lock(true);try{let date=selectedDate();sharedDate=date;$('status').textContent='စက်ငါးမျိုး တွက်နေပါသည်…';let r=await collect(date);display(r,date);$('status').textContent='တွက်ချက်ပြီး · '+mm(date.replace('T',' '));}catch(e){$('status').textContent=e.message;}finally{lock(false);}};
$('calendarBtn').onclick=async()=>{if(busy)return;lock(true);try{const date=selectedDate();sharedDate=date;let d=Date.parse(date+':00Z');$('calendarPanel').hidden=false;let body=table($('calendarTable'),['ရက်စွဲ',...keys.map(k=>names[k])]);for(let i=0;i<7;i++){let value=new Date(d+i*86400000).toISOString().slice(0,16);$('status').textContent=mm(i+1)+' / ၇ ရက် တွက်နေပါသည်…';let results=await collect(value);let row=body.insertRow();cell(row,mm(value.slice(0,10)));for(const k of keys){let q=rahu(results[k]);cell(row,q?q.exits:'—');}}$('status').textContent='ရွေးထားသော ရက်စွဲ ပြန်ထားနေပါသည်…';display(await collect(date),date);$('status').textContent='၇ ရက် တွက်ချက်ပြီး';}catch(e){$('status').textContent=e.message;}finally{lock(false);}};
async function offline(){
 const status=$('cacheStatus');
 if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol)){status.textContent='Offline သိမ်းရန် HTTPS လိုပါသည်';return;}
 try{
  status.textContent='သိမ်းဆည်းနေပါသည်…';$('offlineBtn').disabled=true;
  const reg=await navigator.serviceWorker.register('./sw.js');
  const active=await navigator.serviceWorker.ready;
  const channel=new MessageChannel();
  channel.port1.onmessage=e=>{status.textContent=e.data.ok?'Offline အသင့်ဖြစ်ပြီ':'သိမ်းမရပါ၊ ပြန်စမ်းပါ';$('offlineBtn').disabled=false;};
  (reg.active||active.active).postMessage({type:'CACHE_ALL'},[channel.port2]);
  setTimeout(()=>{if($('offlineBtn').disabled){$('offlineBtn').disabled=false;status.textContent='Offline အခြေအနေ ပြန်စစ်ပါ';}},60000);
 }catch(e){status.textContent='Offline မသိမ်းနိုင်ပါ';$('offlineBtn').disabled=false;}
}
$('offlineBtn').onclick=offline;
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
 navigator.serviceWorker.register('./sw.js').catch(()=>{});
 if('caches' in window)caches.open('rahu-fast-v2').then(c=>c.match('./offline-ready')).then(r=>{if(r)$('cacheStatus').textContent='Offline အသင့်';}).catch(()=>{});
}
show(location.hash.slice(1)||'dwi');
})();
