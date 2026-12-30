// Topics in priority order: [name, pattern, question, section]
const TOPICS=[
['Main features',/order|book|sell|buy|shop|cart|contact|form|login|sign.?up|search|blog|chat|appointment/i,'What must visitors be able to do on the website?','Features'],
['Payment',/pay|upi|card|cash|checkout/i,'Should customers pay online, or pay in person?','Features'],
['Pages',/\bpages?\b|home\b|about us|gallery|menu/i,'Which pages do you need?','Deliverables'],
['Content',/content|photo|image|logo|text\b/i,'Who will provide the text, photos and logo?','Responsibilities'],
['Deadline',/deadline|\bby \w+|before |within |\d+\s*(day|week|month)s?|asap|urgent|quickly|soon/i,'What exact date do you need it by?','Dates'],
['Budget',/budget|₹|\$|rs\.?\s?\d|cost|cheap|affordable/i,'What budget should we plan for?','Constraints'],
['Design',/design|colou?r|style|look|modern|simple|beautiful|attractive|professional|mobile/i,'Can you share a website or colours you like?','Constraints'],
['Definition of done',/done|complete when|sign.?off|approval|deliver(y)? includes/i,'How will we both know the work is finished?','Constraints']];
const VAGUE=/\b(modern|simple|quickly|quick|soon|asap|urgent|nice|good|beautiful|attractive|professional|cheap|affordable|some|etc|maybe|might|something|user.?friendly)\b/gi;
const FORKS={order:[
 {n:'Order on WhatsApp',does:'Sees items and messages you',give:'Item list and WhatsApp number',work:'Reply to messages',not:'Order list, online payment',size:'Small',pay:false},
 {n:'Order form',does:'Fills a form and pays in person',give:'Item list and pickup timings',work:'Check the order list',not:'Online payment',size:'Medium',pay:false},
 {n:'Online shop',does:'Adds to cart and pays online',give:'Items, photos, payment account',work:'Manage orders, stock and payments',not:'Delivery tracking',size:'Large',pay:true}],
site:[
 {n:'One page',does:'Scrolls through everything on one page',give:'Short text and a few photos',work:'Very little',not:'Separate pages, editing screen',size:'Small'},
 {n:'Several pages',does:'Moves between pages and sends an enquiry',give:'Text and photos for each page',work:'Reply to enquiries',not:'Editing screen',size:'Medium'},
 {n:'Website you can update',does:'Sees regularly updated pages',give:'Text, photos and an editor',work:'Add and update content',not:'Online payment',size:'Large'}]};
const PREVIEW={'Order on WhatsApp':['Shop name','Item list','Order on WhatsApp button'],'Order form':['Shop name','Item list','Name and pickup time','Place order button'],'Online shop':['Shop name and cart','Product photos','Add to cart','Pay online'],'One page':['Name','About','Photos','Contact'],'Several pages':['Home | About | Contact','Page content','Enquiry form'],'Website you can update':['Menu of pages','Latest updates','Owner: add new post']};
function analyse(text){
 const parts=text.split(/(?<=[.!?;])\s+|\n+|,\s*(?=(?:and|but|with)\b)|\s+(?=but\b)/i).map(s=>s.trim()).filter(Boolean);
 return TOPICS.map(([name,re,q,section])=>{
  const quotes=parts.filter(p=>re.test(p));
  const vague=[...new Set(quotes.join(' ').match(VAGUE)||[])];
  const status=!quotes.length?'Missing':vague.length?'Unclear':'Confirmed';
  const question=vague.length?`You said “${vague.join('”, “')}”. ${q}`:q;
  return{name,section,status,quotes,question};
 });
}
// Code check: AI quotes must really be in the request, otherwise they are rejected.
function verify(rules,ai,text){
 if(!Array.isArray(ai))return rules;
 return rules.map(p=>{
  const x=ai.find(a=>a&&a.name===p.name);
  if(!x||!['Confirmed','Unclear','Missing'].includes(x.status))return p;
  const quotes=(Array.isArray(x.quotes)?x.quotes:[]).filter(q=>typeof q==='string'&&q.trim()&&text.includes(q));
  let status=quotes.length?x.status:'Missing';
  if(status==='Confirmed'&&quotes.join(' ').match(VAGUE))status='Unclear';
  return{...p,status,quotes:status==='Missing'?[]:quotes,question:String(x.question||p.question)};
 });
}
function forksFor(text){
 let list=FORKS[/order|sell|buy|shop|cart|book/i.test(text)?'order':'site'];
 if(/(no|without|don.?t (need|want))\s+(\w+\s)?(online\s)?pay|cash only/i.test(text))list=list.filter(f=>!f.pay);
 else if(/online pay|pay(ment)?s? online|upi|checkout/i.test(text))list=list.filter(f=>f.pay!==false);
 return list;
}
function briefFor(points){
 const out=['PROJECT BRIEF'];
 for(const s of['Deliverables','Features','Constraints','Dates','Responsibilities']){
  out.push('\n'+s.toUpperCase());
  for(const p of points.filter(p=>p.section===s)){
   const q=p.quotes.map(x=>`“${x}”`).join(' ');
   if(p.answer){out.push(`- ${p.name}: ${p.answer} (client’s answer)`);continue}
   out.push(`- ${p.name}: ${p.status==='Confirmed'?q:'To be confirmed'+(q?` (client wrote: ${q})`:'')}`);
  }
 }
 out.push('\nCHECKLIST (confirmed only)');
 const done=points.filter(p=>p.status==='Confirmed').flatMap(p=>p.answer?[`${p.name}: ${p.answer}`]:p.quotes);
 out.push(...(done.length?[...new Set(done)].map(q=>`[ ] ${q}`):['To be confirmed']));
 out.push('\nCLIENT CHOICE\nTo be confirmed');
 return out.join('\n');
}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 const el=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
 let current=[],original='',picked=null,built='';
 const choiceText=()=>picked?`${picked.n}\n[ ] Visitor: ${picked.does}\n[ ] Client provides: ${picked.give}\nNot included: ${picked.not}`:'To be confirmed';
 const render=()=>{
  // highlight quoted words inside the original request
  const marks=current.flatMap(p=>p.quotes.map(q=>({at:original.indexOf(q),len:q.length,cls:p.status}))).filter(m=>m.at>=0).sort((x,y)=>x.at-y.at);
  const box=$('orig');box.replaceChildren();let pos=0;
  for(const m of marks){if(m.at<pos)continue;box.append(original.slice(pos,m.at),el('mark',original.slice(m.at,m.at+m.len),m.cls));pos=m.at+m.len}
  box.append(original.slice(pos));
  const agreed=current.filter(p=>p.status==='Confirmed').length;
  $('score').textContent=`${agreed} of ${current.length} points agreed`;$('bar').value=agreed;$('bar').max=current.length;
  $('points').replaceChildren(...current.map((p,i)=>{
   const row=el('div',`${p.status}: ${p.name}. ${p.answer?'Client’s answer: '+p.answer:p.quotes.length?p.quotes.map(q=>`“${q}”`).join(' '):'Not stated in the request.'}`,'row '+p.status);
   const input=el('input','');input.placeholder='Type the client’s answer';input.value=p.answer||'';input.setAttribute('aria-label','Client answer for '+p.name);
   const save=el('button',p.answer?'Update':'Save answer');
   save.onclick=()=>{const v=input.value.trim();if(!mayRebuild())return;const old=current[i].before||{status:p.status};current[i]=v?{...p,before:old,answer:v,status:'Confirmed'}:{...p,answer:'',status:old.status};render()};
   if(p.status!=='Confirmed'||p.answer)row.append(el('br',''),input,save);
   return row;
  }));
  $('qs').textContent=current.filter(p=>p.status!=='Confirmed').map((p,i)=>`${i+1}. ${p.question}`).join('\n')||'All points are agreed. Ask the client to approve the brief.';
  built=briefFor(current).split('\nCLIENT CHOICE')[0]+'\nCLIENT CHOICE\n'+choiceText();
  $('brief').value=built;
 };
 const mayRebuild=()=>$('brief').value===built||confirm('This rebuilds the brief and removes your typed edits. Continue?');
 const choose=(f,card)=>{
  document.querySelectorAll('.fork').forEach(c=>c.classList.toggle('on',c===card));
  picked=f;
  $('brief').value=$('brief').value.split('\nCLIENT CHOICE')[0]+'\nCLIENT CHOICE\n'+choiceText();
  built=$('brief').value;
 };
 $('ex').onclick=()=>{$('req').value='I need a simple website for my bakery, with online orders. It should have a menu page. I need it quickly.'};
 $('go').onclick=async()=>{
  const text=$('req').value.trim();
  if(text.length<10){$('msg').textContent='Paste a request of at least 10 characters.';return}
  $('msg').textContent='Reading the request. This can take up to a minute...';$('go').disabled=true;
  let points=analyse(text),mode='Basic keyword analysis (AI not available).';
  try{
   const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:AbortSignal.timeout(55000)});
   if(r.ok){const ai=await r.json();if(Array.isArray(ai)){points=verify(points,ai,text);mode='AI analysis, with every quote checked against the request.'}}
  }catch{}
  $('msg').textContent=mode;$('go').disabled=false;$('out').hidden=false;$('orig').textContent=text;
  current=points;original=text;picked=null;render();
  $('forks').replaceChildren(...forksFor(text).map(f=>{
   const card=el('div','','fork');
   const screen=el('div','','screen');screen.setAttribute('aria-label','Rough screen preview');
   screen.append(...PREVIEW[f.n].map(t=>el('div',t)));
   card.append(el('h3',f.n),screen,el('p','Visitor: '+f.does),el('p','You provide: '+f.give),el('p','Your regular work: '+f.work),el('p','Not included: '+f.not),el('p','Build effort: '+f.size));
   const b=el('button','Client chose this');b.onclick=()=>choose(f,card);card.append(b);return card;
  }));
 };
 $('unsure').onclick=()=>choose(null);
 document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{
  const s=$(b.dataset.copy),t=s.value??s.textContent;
  try{await navigator.clipboard.writeText(t);$('msg').textContent='';b.textContent='Copied'}catch{b.textContent='Select the text and copy it'}
 });
} else module.exports={verify,analyse,forksFor,briefFor};
