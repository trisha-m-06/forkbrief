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
   out.push(`- ${p.name}: ${p.status==='Confirmed'?q:'To be confirmed'+(q?` (client wrote: ${q})`:'')}`);
  }
 }
 out.push('\nCHECKLIST (confirmed only)');
 const done=points.filter(p=>p.status==='Confirmed').flatMap(p=>p.quotes);
 out.push(...(done.length?[...new Set(done)].map(q=>`[ ] ${q}`):['To be confirmed']));
 out.push('\nCLIENT CHOICE\nTo be confirmed');
 return out.join('\n');
}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 const el=(tag,text,cls)=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e};
 const choose=(f,card)=>{
  document.querySelectorAll('.fork').forEach(c=>c.classList.toggle('on',c===card));
  const t=f?`${f.n}\n[ ] Visitor: ${f.does}\n[ ] Client provides: ${f.give}\nNot included: ${f.not}`:'To be confirmed';
  $('brief').value=$('brief').value.split('\nCLIENT CHOICE')[0]+'\nCLIENT CHOICE\n'+t;
 };
 $('ex').onclick=()=>{$('req').value='I need a simple website for my bakery, with online orders. It should have a menu page. I need it quickly.'};
 $('go').onclick=async()=>{
  const text=$('req').value.trim();
  if(text.length<10){$('msg').textContent='Paste a request of at least 10 characters.';return}
  $('msg').textContent='Reading the request...';$('go').disabled=true;
  let points=analyse(text),mode='Basic keyword analysis (AI not available).';
  try{
   const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:AbortSignal.timeout(20000)});
   if(r.ok){const ai=await r.json();if(Array.isArray(ai)){points=verify(points,ai,text);mode='AI analysis, with every quote checked against the request.'}}
  }catch{}
  $('msg').textContent=mode;$('go').disabled=false;$('out').hidden=false;$('orig').textContent=text;
  $('points').replaceChildren(...points.map(p=>el('div',`${p.status}: ${p.name}. ${p.quotes.length?p.quotes.map(q=>`“${q}”`).join(' '):'Not stated in the request.'}`,'row '+p.status)));
  $('qs').textContent=points.filter(p=>p.status!=='Confirmed').map((p,i)=>`${i+1}. ${p.question}`).join('\n')||'No open questions found. Check the brief with the client.';
  $('brief').value=briefFor(points);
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
