{
const $=i=>document.getElementById(i);
const num=v=>{if(v===null||v===undefined||v==='')return null;const n=parseFloat(String(v).replace(/[£\s]/g,'').replace(',','.'));return Number.isFinite(n)&&n>=0?n:null};
const gbp=n=>n===null||n===undefined?'–':(n<0?'−':'')+'£'+(Math.abs(n)%1<.005?Math.abs(n).toFixed(0):Math.abs(n).toFixed(2));
const el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const str=v=>typeof v==='string'?v.trim():'';
const keep=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
const recall=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
let photos=[],R=null,ctl=null,savedId=null,tab='check',finds=null,tt,handed=null,code=recall('code')||'',ai=!!recall('ai');
let rules={min:5,pack:.5};{const s=recall('rules');if(s&&num(s.min)!==null&&num(s.pack)!==null)rules=s}
$('minp').value=rules.min;$('pack').value=rules.pack;

const toast=(m,undo)=>{$('tmsg').textContent=m;$('undo').hidden=!undo;$('undo').onclick=()=>{$('toast').hidden=true;undo&&undo()};$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,undo?8000:4000)};
const say=m=>{$('msg').textContent=m||'';$('msg').hidden=!m};
const api=async(path,opt={})=>{let r;try{r=await fetch('/api/'+path,{...opt,headers:{'x-app-code':code,...(opt.body?{'content-type':'application/json'}:{})}})}catch(e){if(e.name==='AbortError')throw e;throw Error('No connection. Check your signal and try again.')}
 const j=await r.json().catch(()=>null);if(r.status===401){code='';keep('code',null);view()}
 if(!r.ok)throw Error(j?.error||(r.status===429?'Too many checks at once. Wait a minute and try again.':'Something went wrong. Please try again.'));return j};
const post=(p,b,signal)=>api(p,{method:'POST',body:JSON.stringify(b),signal});

/* Without a Claude key the app can't read photos, so typing leads and the photo is just for your records. */
const takeFinds=j=>{finds=j.items;if(ai!==j.photos){ai=j.photos;keep('ai',ai);mode()}};
const mode=()=>{$('taghelp').textContent=ai?'Then add the brand label and price tag':'Optional, kept with the item in My finds';$('whatlab').textContent=ai?'What is it? (blank if you’ve taken a photo)':'What is it? Brand and item';$('pricelab').textContent=ai?'Shop price, £ (blank if it’s in a photo)':'Shop price, £';$('capture').classList.toggle('typed',!ai);drawPics()};

/* access code */
$('lockf').onsubmit=async e=>{e.preventDefault();$('unlock').disabled=true;$('lockmsg').hidden=true;code=$('code').value.trim().toLowerCase();
 try{takeFinds(await api('finds'));keep('code',code);$('code').value='';drawFinds();if(handed&&!R)setTimeout(()=>$('go').click())}catch(x){code='';$('lockmsg').textContent=x.message;$('lockmsg').hidden=false}
 $('unlock').disabled=false;view()};

/* photos */
const shrink=(src,max,q)=>new Promise((ok,no)=>{const u=URL.createObjectURL(src),i=new Image();i.onload=()=>{const k=Math.min(1,max/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,i.naturalWidth*k|0);c.height=Math.max(1,i.naturalHeight*k|0);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok({blob:b,url:c.toDataURL('image/jpeg',q)}):no(Error()),'image/jpeg',q)};i.onerror=()=>{URL.revokeObjectURL(u);no(Error())};i.src=u});
const drawPics=()=>{const n=photos.length;$('bigtag').hidden=n>0;$('addlab').hidden=!n;$('more').hidden=n>=4;
 $('pics').replaceChildren(...photos.map((p,i)=>el('div',{},el('img',{src:p.url,alt:'Photo '+(i+1)}),el('button',{textContent:'×',ariaLabel:'Remove photo '+(i+1),disabled:!!ctl,onclick(){photos=photos.filter(x=>x!==p);drawPics()}}))))};
const add=async e=>{const fs=[...e.target.files];e.target.value='';say('');for(const f of fs){if(photos.length>=4){toast('Up to 4 photos per item');break}try{photos.push(await shrink(f,1400,.82))}catch{say('That photo couldn’t be opened. Try taking it again.')}drawPics()}};
for(const i of['cam-file','add-file','lib-file'])$(i).onchange=add;

/* check: 1. what is it, 2. live Vinted prices */
const busy=b=>{$('go').disabled=b;$('go').textContent=b?'Checking…':'Check it';$('stop').hidden=!b;$('price').disabled=$('what').disabled=b;for(const i of['add-file','lib-file'])$(i).disabled=b;drawPics()};
const save=()=>keep('last',R?{R,savedId}:null);
const getPrices=async(r,signal)=>{const j=await post('prices',{name:r.name,condition:r.condition,search:r.search,search_wider:r.wider},signal);
 Object.assign(r,{search:j.search||r.search,m:{stats:j.stats,scanned:j.scanned,listings:j.listings.slice(0,24)},demand:j.demand,why:str(j.why),err:''})};
$('go').onclick=async()=>{if(ctl)return;const what=$('what').value.trim();if(!what&&!(ai&&photos.length)){say(ai?'Take a photo or type what it is.':'Type the brand and item, such as Barbour Bedale jacket.');$('what').focus();return}
 const typed=$('price').value.trim(),p=num(typed);if(typed&&p===null){say('That price isn’t a number. Try something like 3.50.');return}
 const c=ctl=new AbortController();busy(true);say(what?'Checking live Vinted prices…':'Working out what it is…');
 try{const h=handed?.q===what?handed:null,j=what?{identified:true,name:h?.n||what,shop_price:null,condition:'',search:what,search_wider:'',allowed:true,not_allowed_reason:'',checks:[],title:h?.t||what,description:h?.d||''}:await post('identify',{images:photos.map(x=>x.url.split(',')[1])},c.signal);
  if(!j.identified){say(str(j.problem)||'Couldn’t tell what this is. Add a clearer photo or the brand label.');return}
  const t=photos.length?await shrink(photos[0].blob,120,.6).catch(()=>null):null;
  const r={name:str(j.name)||'Unnamed item',price:p??num(j.shop_price),read:p===null&&num(j.shop_price)!==null,allowed:j.allowed,banned:str(j.not_allowed_reason),condition:str(j.condition),checks:j.checks.filter(x=>str(x)).slice(0,4),search:str(j.search)||str(j.name),wider:str(j.search_wider),title:str(j.title),desc:str(j.description),thumb:t?t.url:'',m:null,demand:'steady',why:'',err:''};
  if(r.allowed){if(!what)say(r.name+'. Now checking live Vinted prices…');try{await getPrices(r,c.signal)}catch(e){if(e.name==='AbortError')throw e;r.err=e.message}}
  if(c.signal.aborted)return;
  R=r;savedId=null;say('');save();showResult();scrollTo(0,0);
 }catch(e){say(e.name==='AbortError'?'':e.message)}
 finally{ctl=null;busy(false)}};
$('stop').onclick=()=>ctl?.abort();
for(const i of['what','price'])$(i).onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur();$('go').click()}};
$('again').onsubmit=async e=>{e.preventDefault();const r=R,w=$('words').value.trim();if(!w){toast('Add some search words first');return}
 $('research').disabled=true;$('research').textContent='Searching…';const old=r.wider;r.search=w;r.wider='';
 try{await getPrices(r)}catch(x){r.wider=old;toast(x.message)}
 $('research').disabled=false;$('research').textContent='Search again';if(R===r){save();showResult()}};

/* the verdict is worked out here, so a new shop price updates it at once */
const judge=r=>{const s=r.m?.stats;
 if(!r.allowed)return{k:'leave',w:'Leave it',m:r.banned||'Vinted doesn’t allow this kind of item.',top:null,profit:null};
 if(!s)return{k:'',w:'Can’t tell',m:r.err||'No similar items are listed on Vinted for those words. Change the search words below and try again.',top:null,profit:null};
 const top=Math.max(0,Math.floor((s.likely-rules.pack-rules.min)*2)/2);
 if(r.price===null)return top>0?{k:'',w:'Up to '+gbp(top),m:'Add the shop price below for a yes or no.',top,profit:null}:{k:'leave',w:'Leave it',m:'It’s unlikely to make '+gbp(rules.min)+' even if it’s nearly free.',top,profit:null};
 const profit=s.likely-r.price-rules.pack,best=s.high-r.price-rules.pack;
 if(profit>=rules.min&&r.demand!=='slow'&&s.confidence!=='low')return{k:'buy',w:'Buy it',m:'About '+gbp(profit)+' profit if it sells at the likely price.',top,profit};
 if(profit>=rules.min)return{k:'',w:'Maybe',m:'Could make about '+gbp(profit)+', but '+(s.confidence==='low'?'there are only '+s.count+' similar on Vinted to go by.'.replace('there are only 1 ','there is only 1 '):'it may take a long time to sell.'),top,profit};
 if(best>=rules.min)return{k:'',w:'Maybe',m:'Only makes '+gbp(rules.min)+' or more if it sells near the top price.',top,profit};
 return{k:'leave',w:'Leave it',m:profit>0?'Only about '+gbp(profit)+' profit, below your '+gbp(rules.min)+' minimum.':profit<0?'You’d probably lose about '+gbp(-profit)+'.':'You’d probably only break even.',top,profit}};
const pairs=a=>a.map(([d,t])=>el('div',{},el('dt',{textContent:t}),el('dd',{textContent:d})));
const drawVerdict=()=>{if(!R)return;const v=judge(R),s=R.m?.stats;$('vtag').className='tag '+v.k;$('vname').textContent=R.name;$('vword').textContent=v.w;$('vwhy').textContent=v.m;
 $('sum').hidden=!s||!R.allowed;if(s)$('sum').replaceChildren(...pairs([[gbp(s.likely),'Likely sale ('+gbp(s.low)+' to '+gbp(s.high)+')'],[gbp(v.profit),'Likely profit'],[gbp(v.top),'Most to pay']]))};
const links=()=>{const q=encodeURIComponent($('words').value.trim());$('lv').href='https://www.vinted.co.uk/catalog?search_text='+q;$('le').href='https://www.ebay.co.uk/sch/i.html?_nkw='+q+'&LH_Sold=1&LH_Complete=1'};
const safe=(u,h)=>typeof u==='string'&&u.startsWith('https://')&&new URL(u).hostname.endsWith(h)?u:'';
const showResult=()=>{const s=R.m?.stats;
 $('rprice').value=R.price??'';$('words').value=R.search;links();
 $('mt').textContent=s?`${s.count} similar out of ${R.m.scanned} listings checked. Asking ${s.min===s.max?gbp(s.min):gbp(s.min)+' to '+gbp(s.max)}, middle price ${gbp(s.middle)}. These are asking prices, so the likely sale is usually a bit lower.`:R.err||(R.m?'Nothing similar found.':'Prices weren’t checked.');
 $('hits').hidden=!s;$('hits').replaceChildren(...(R.m?.listings||[]).map(l=>{const a=el('a',{target:'_blank',rel:'noopener'},safe(l.thumb,'vinted.net')?el('img',{src:l.thumb,alt:'',loading:'lazy',referrerPolicy:'no-referrer'}):el('div',{className:'no'}),el('b',{textContent:gbp(l.price)}),el('span',{textContent:l.title}));const h=safe(l.link,'vinted.co.uk');if(h)a.href=h;return a}));
 $('whybox').hidden=!s||!(R.why||R.demand||R.read);$('why').textContent=R.why;$('conf').textContent=({fast:'Should sell quickly.',steady:'Should sell at a steady pace.',slow:'Likely to be slow to sell.'}[R.demand]||'')+(R.read?' The shop price was read from your photo, so check it’s right.':'');
 $('checks').replaceChildren(...R.checks.map(t=>el('li',{textContent:t})));$('checkbox').hidden=!R.checks.length;
 $('ltitle').value=R.title;$('ldesc').value=R.desc;$('bought').disabled=!!savedId;$('bought').textContent=savedId?'Saved':'I bought it';
 drawVerdict();view()};
$('rprice').oninput=()=>{R.price=num($('rprice').value);R.read=false;drawVerdict();save()};
$('words').oninput=links;$('ltitle').oninput=()=>{R.title=$('ltitle').value;save()};$('ldesc').oninput=()=>{R.desc=$('ldesc').value;save()};
for(const i of['minp','pack'])$(i).oninput=()=>{const a=num($('minp').value),b=num($('pack').value);if(a===null||b===null)return;rules={min:a,pack:b};keep('rules',rules);drawVerdict()};
const copy=async t=>{try{await navigator.clipboard.writeText(t);toast('Listing copied')}catch{toast('Couldn’t copy. Select the text instead.')}};
$('copy').onclick=()=>copy(R.title+'\n\n'+R.desc);
$('next').onclick=()=>{R=null;savedId=null;photos=[];$('price').value=$('what').value='';say('');save();drawPics();view();scrollTo(0,0)};

/* finds */
const put=async f=>{await api('finds',{method:'PUT',body:JSON.stringify(f)});finds=[...(finds||[]).filter(x=>x.id!==f.id),f];drawFinds()};
const sig=l=>JSON.stringify([...l].sort((a,b)=>a.id<b.id?-1:1));
const load=async()=>{try{const was=finds;takeFinds(await api('finds'));if(!was||sig(was)!==sig(finds))drawFinds()}catch(e){if(!finds)$('fnote').textContent='Your finds couldn’t be loaded. '+e.message}};
$('bought').onclick=async()=>{const r=R;if(r.price===null){toast('Add the shop price first');$('rprice').focus();return}
 const id=crypto.randomUUID(),s=r.m?.stats;$('bought').disabled=true;$('bought').textContent='Saving…';
 try{await put({id,name:r.name,paid:r.price,likely:s?s.likely:null,pack:rules.pack,title:r.title,desc:r.desc,thumb:r.thumb,sold:null,at:Date.now()});if(R===r){savedId=id;save();$('bought').textContent='Saved'}toast('Saved to My finds')}
 catch(e){if(R===r){$('bought').disabled=false;$('bought').textContent='I bought it'}toast(e.message)}};
const attempt=async(fn,ok,undo)=>{try{await fn();toast(ok,undo)}catch(e){toast(e.message)}};
const rowFor=f=>{const sold=num(f.sold),paid=num(f.paid)??0,g=sold===null?0:sold-paid-(num(f.pack)??0);
 const inp=el('input',{id:'sold-'+f.id,inputMode:'decimal',placeholder:String(num(f.likely)??''),autocomplete:'off'});
 const act=sold===null?[el('div',{className:'row w'},el('label',{className:'f'},'Sold for, £',inp),el('button',{textContent:'Mark sold',onclick(){const n=num(inp.value);if(n===null){toast('Enter what it sold for');inp.focus();return}attempt(()=>put({...f,sold:n,soldAt:Date.now()}),'Marked as sold')}}))]:[];
 const more=el('details',{className:'w'},el('summary',{textContent:'Listing and options'}),el('p',{textContent:str(f.title),style:'font-weight:600'}),el('p',{textContent:str(f.desc),style:'white-space:pre-line'}),
  el('div',{className:'row'},el('button',{className:'quiet',textContent:'Copy listing',onclick:()=>copy(str(f.title)+'\n\n'+str(f.desc))}),
  ...(sold!==null?[el('button',{className:'quiet',textContent:'Mark unsold',onclick:()=>attempt(()=>put({...f,sold:null}),'Marked as unsold')})]:[]),
  el('button',{className:'quiet',textContent:'Delete',onclick:()=>attempt(async()=>{await api('finds?id='+encodeURIComponent(f.id),{method:'DELETE'});finds=finds.filter(x=>x.id!==f.id);drawFinds()},'Deleted',()=>attempt(()=>put(f),'Restored'))})));
 return el('article',{className:'item'},/^data:image\//.test(f.thumb||'')?el('img',{src:f.thumb,alt:''}):el('div',{className:'no'}),el('div',{},el('b',{textContent:str(f.name)}),el('div',{className:'soft',textContent:sold===null?'Paid '+gbp(paid)+(num(f.likely)!==null?', likely to sell for '+gbp(num(f.likely)):''):`Paid ${gbp(paid)}, sold for ${gbp(sold)}, ${g<0?'loss':'profit'} ${gbp(Math.abs(g))}`})),...act,more)};
const drawFinds=()=>{if(!finds)return;const s=[...finds].sort((a,b)=>(num(a.sold)!==null)-(num(b.sold)!==null)||(b.at||0)-(a.at||0)),done=s.filter(f=>num(f.sold)!==null);
 $('fnote').textContent=s.length?'Enter what each item sold for to track your real profit.':'Nothing here yet. Check an item, tap “I bought it”, and it will appear here with its listing draft.';
 $('totals').replaceChildren(...(s.length?pairs([[gbp(done.reduce((t,f)=>t+num(f.sold)-(num(f.paid)??0)-(num(f.pack)??0),0)),'Profit on '+done.length+' sold'],[gbp(s.reduce((t,f)=>t+(num(f.paid)??0),0)),'Spent in shops'],[String(s.length-done.length),'Still to sell']]):[]));
 $('list').replaceChildren(...s.map(rowFor))};
const view=()=>{const l=!code||(!finds&&!recall('code')),c=tab==='check';for(const[i,on]of[['tab-check',c],['tab-ideas',tab==='ideas'],['tab-finds',tab==='finds']])on?$(i).setAttribute('aria-current','page'):$(i).removeAttribute('aria-current');
 $('lock').hidden=!l;$('tab-check').hidden=$('tab-ideas').hidden=$('tab-finds').hidden=l;$('capture').hidden=l||!c||!!R;$('verdict').hidden=$('result').hidden=l||!c||!R;$('settings').hidden=l||!c;$('finds').hidden=l||tab!=='finds';$('ideas').hidden=l||tab!=='ideas'};
$('tab-check').onclick=()=>{tab='check';view()};$('tab-finds').onclick=()=>{tab='finds';view();load()};
{const l=recall('last');if(l?.R?.name){R=l.R;savedId=l.savedId}}
/* what to look for: a weekly list, refreshed only when this tab is opened */
let ideas=null,looking=false;
const drawIdeas=()=>{const all=(ideas?.ideas||[]).map(i=>({...i,top:Math.floor((i.likely-rules.pack-rules.min)*2)/2})),good=all.filter(i=>i.liked>=30&&i.top>=1);
 $('ilist').replaceChildren(...good.map(i=>el('article',{className:'idea'},el('h2',{textContent:str(i.name)}),el('p',{className:'hot',textContent:(i.liked>=50?'In demand: ':'Steady interest: ')+i.liked+'% of the newest adverts already have likes'}),el('p',{textContent:`Pay up to ${gbp(i.top)}. Sellers typically ask about ${gbp(i.middle)}.`}),el('p',{textContent:str(i.why)+' '+str(i.tip)}),el('a',{href:'https://www.vinted.co.uk/catalog?search_text='+encodeURIComponent(i.search),target:'_blank',rel:'noopener',textContent:'See on Vinted'}))));
 if(ideas&&!looking)$('inote').textContent=(good.length?'Most wanted first. Prices vary, so still check each item before you buy.':'Nothing passed your profit rules this week. Lower the least profit you want on the Check tab to see more.')+' Updated '+new Date(ideas.at).toLocaleDateString('en-GB',{day:'numeric',month:'long'})+'.'};
const loadIdeas=async()=>{if(looking)return;looking=true;$('iretry').hidden=true;
 try{if(!ideas)ideas=(await api('ideas')).list;drawIdeas();
  if(!ideas||Date.now()-ideas.at>7*864e5){$('inote').textContent='Making this week’s list. It takes about a minute, so keep the app open.';
   for(let n=0;n<20;n++){const j=await post('ideas',{});if(j.list){ideas=j.list;break}$('inote').textContent=`Checking live demand on Vinted: ${j.done} of ${j.total} done.`}}
  looking=false;if(ideas)drawIdeas();else throw Error('The list isn’t finished yet.')
 }catch(e){$('inote').textContent=e.message+(ideas?' Showing the last list for now.':'');$('iretry').hidden=false}
 finally{looking=false}};
$('iretry').onclick=loadIdeas;$('tab-ideas').onclick=()=>{tab='ideas';view();loadIdeas()};

/* An item can arrive in the address (#q=words&p=price&n=name&t=title&d=description) from the photo page */
const take=()=>{const h=new URLSearchParams(location.hash.slice(1)),g=(k,n)=>(h.get(k)||'').trim().slice(0,n);if(!g('q',100))return false;
 handed={q:g('q',100),n:g('n',200),t:g('t',150),d:g('d',1500)};history.replaceState(null,'',location.pathname);R=null;tab='check';$('what').value=handed.q;$('price').value=g('p',12);view();if(!$('lock').hidden)return true;$('go').click();return true};
addEventListener('hashchange',take);
mode();if(!take())R?showResult():view();if(code)load();
}
