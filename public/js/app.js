/* Roz main app (moved out of index.html on 21 Dec 2026). The add-ons are in x-*.js. */
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const ymOf=d=>d.slice(0,7);
const inr=n=>'₹'+Math.round(n||0).toLocaleString('en-IN');
const num=n=>Math.round(n||0).toLocaleString('en-IN');
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const sum=a=>a.reduce((s,t)=>s+(+t.amt||0),0);
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const mName=ym=>{const[y,m]=ym.split('-');return['January','February','March','April','May','June','July','August','September','October','November','December'][+m-1]+' '+y};
const nice=d=>{const[y,m,dd]=d.split('-');return +dd+' '+MONTHS[+m-1]};
const prevYm=ym=>{let[y,m]=ym.split('-').map(Number);m--;if(!m){m=12;y--}return y+'-'+pad(m)};

const CATS=[
 {id:'food',name:'Food delivery',apps:['Swiggy','Zomato','EatSure','Domino\'s','McDonald\'s','KFC','Pizza Hut','Box8','Faasos']},
 {id:'grocery',name:'Groceries and quick commerce',apps:['Blinkit','Zepto','Swiggy Instamart','BigBasket','Flipkart Minutes','Amazon Fresh','JioMart','DMart','Country Delight','Milkbasket','Kirana store']},
 {id:'shop',name:'Shopping',apps:['Amazon','Flipkart','Meesho','Myntra','Ajio','Savana','Nykaa','Tata CLiQ','Snapdeal','Croma','Reliance Digital','Lenskart','FirstCry','Pepperfry','IKEA','Decathlon','Purplle','Shopsy']},
 {id:'outing',name:'Outing and entertainment',apps:['BookMyShow','District','PVR INOX','Restaurant','Cafe','Bar','EazyDiner','Swiggy Dineout','Zomato Dining','Amusement park']},
 {id:'travel',name:'Travel and commute',apps:['Uber','Ola','Rapido','Namma Yatri','Metro','Bus','Auto','Fuel','FASTag','IRCTC','MakeMyTrip','Goibibo','redBus','IndiGo','Air India','Cleartrip','Ixigo','Airbnb','OYO']},
 {id:'bills',name:'Bills and recharges',apps:['Jio','Airtel','Vi','BSNL','Electricity','Water','Gas cylinder','Piped gas','Broadband','DTH','Rent','Maintenance','CRED']},
 {id:'subs',name:'Subscriptions',apps:['Netflix','Prime Video','JioHotstar','Spotify','YouTube Premium','SonyLIV','Zee5','Apple','Google One','Claude','ChatGPT','Swiggy One','Zomato Gold','Flipkart Plus']},
 {id:'health',name:'Health and fitness',apps:['PharmEasy','Tata 1mg','Apollo 24|7','Netmeds','Practo','Cult.fit','Gym','Doctor','Hospital','Lab test','Medical store']},
 {id:'care',name:'Personal care',apps:['Urban Company','Salon','Spa','Laundry']},
 {id:'edu',name:'Education',apps:['School fees','College fees','Coaching','Udemy','Coursera','Books']},
 {id:'emi',name:'EMI and loans',apps:['Home loan','Car loan','Personal loan','Credit card bill','Bajaj Finserv','Simpl','LazyPay','Amazon Pay Later']},
 {id:'gift',name:'Gifts and donations',apps:['Gift','Donation','Temple','Wedding']},
 {id:'family',name:'Family and home',apps:['House help','Home repair','Furniture','Appliances','Kids','Pets']},
 {id:'other',name:'Other',apps:['ATM cash','Transfer to friend']}
];
const INC=[{id:'salary',name:'Salary'},{id:'business',name:'Business'},{id:'freelance',name:'Freelance'},{id:'interest',name:'Interest and dividends'},{id:'rent_in',name:'Rent received'},{id:'refund',name:'Refund'},{id:'cashback',name:'Cashback and rewards'},{id:'gift_in',name:'Gift received'},{id:'other_in',name:'Other income'}];
const SAV=[{id:'sip',name:'SIP and mutual funds'},{id:'fd',name:'FD and RD'},{id:'stocks',name:'Stocks'},{id:'gold',name:'Gold'},{id:'ppf',name:'PPF, EPF and NPS'},{id:'insurance',name:'Insurance'},{id:'emergency',name:'Emergency fund'},{id:'other_sav',name:'Other savings'}];
const QUICK=['Swiggy','Zomato','Blinkit','Zepto','Swiggy Instamart','Amazon','Flipkart','Meesho','Myntra','Savana','Uber','Rapido'];
const APPCAT={};CATS.forEach(c=>c.apps.forEach(a=>APPCAT[a.toLowerCase()]=c.id));
const catName=(id)=>([...CATS,...INC,...SAV].find(c=>c.id===id)||{name:id||'Other'}).name;
const listFor=t=>t==='inc'?INC:t==='sav'?SAV:CATS;
const MET={walk:3.5,run:9.8,cycle:7.5,gym:5,yoga:2.5,sport:7,swim:8};
const KIND={walk:'Walk',run:'Run',cycle:'Cycle',gym:'Gym',yoga:'Yoga',sport:'Sport',swim:'Swim'};

const S={sb:null,uid:null,pid:null,aiOk:false,prof:{},months:{},loaded:new Set(),type:'exp',editing:null};
const G=()=>Object.assign({budget:30000,save:10000,kcal:2000,prot:60,steps:8000,weight:70,water:2500,catBudgets:{}},S.prof.goals||{});
const list=(ym,k)=>{const m=S.months[ym];return m?Object.entries(m[k]||{}).filter(([,v])=>v&&typeof v==='object').map(([id,v])=>({...v,id})):[]};
const txOn=d=>list(ymOf(d),'tx').filter(t=>t.d===d);
const mealsOn=d=>list(ymOf(d),'meals').filter(t=>t.d===d);
const stepsOn=d=>+((S.months[ymOf(d)]||{}).steps||{})[d.slice(8)]||0;
const COLORS=['#6b8f65','#c27a5f','#b8924e','#5f9a8f','#8a7bb0','#c9839a'];
const colorFor=id=>{let h=0;for(const c of String(id||''))h=(h*31+c.charCodeAt(0))>>>0;return COLORS[h%COLORS.length]};
const lastDay=ym=>{const[y,m]=ym.split('-').map(Number);return ym+'-'+pad(new Date(y,m,0).getDate())};

/* toast */
let tt;function toast(t,btn,fn){$('#toastTxt').textContent=t;const b=$('#toastBtn');b.hidden=!btn;if(btn){b.textContent=btn;b.onclick=()=>{fn();$('#toast').classList.remove('on')}}$('#toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('#toast').classList.remove('on'),btn?7000:3000)}

/* database: Supabase tables <-> the app's month view */
const fromRow={
  tx:r=>({t:r.type,amt:+r.amount,app:r.app,cat:r.category,mode:r.mode,d:r.date,note:r.note,ts:r.created_at,pot:r.pot||'spend',srcNote:r.source_note||'',extra:r.extra||{}}),
  meals:r=>({d:r.date,m:r.meal,name:r.name,kcal:r.kcal,p:r.protein,c:r.carbs,f:r.fat,range:r.range,src:r.source,items:r.items,ts:r.created_at,order:r.order_tx||'',orderAmt:+(r.order_amount||0)}),
  runs:r=>({d:r.date,k:r.kind,km:+r.km,min:r.minutes,kcal:r.kcal,ts:r.created_at})};
const toRow={
  tx:(id,v)=>({id,user_id:S.uid,type:v.t,amount:v.amt,app:v.app||'',category:v.cat||'other',mode:v.mode||'',date:v.d,note:v.note||'',created_at:v.ts||new Date().toISOString(),pot:v.pot||'spend',source_note:v.srcNote||'',...(S.txExtraOk?{extra:v.extra||{}}:{})}),
  meals:(id,v)=>({id,user_id:S.uid,date:v.d,meal:v.m,name:v.name||'',kcal:v.kcal|0,protein:v.p|0,carbs:v.c|0,fat:v.f|0,range:v.range||'',source:v.src||'manual',items:v.items||[],created_at:v.ts||new Date().toISOString(),order_tx:v.order||'',order_amount:v.orderAmt||0}),
  runs:(id,v)=>({id,user_id:S.uid,date:v.d,kind:v.k,km:v.km||0,minutes:v.min|0,kcal:v.kcal|0,created_at:v.ts||new Date().toISOString()})};
const TABLE={tx:'transactions',meals:'meals',runs:'activities'};
async function fetchAll(table,from,to){const out=[];for(let i=0;;i+=1000){const{data,error}=await S.sb.from(table).select('*').gte('date',from).lte('date',to).order('date').range(i,i+999);if(error)throw error;out.push(...data);if(data.length<1000)break}return out}
async function loadRange(from,to){
  const [tx,meals,runs,steps,plans]=await Promise.all([fetchAll('transactions',from,to),fetchAll('meals',from,to),fetchAll('activities',from,to),fetchAll('steps',from,to),
    S.sb.from('month_plans').select('*').gte('month',from.slice(0,7)).lte('month',to.slice(0,7)).then(r=>{if(r.error){console.warn(r.error);return[]}return r.data})]);
  const months={},M=ym=>months[ym]||(months[ym]={ym,tx:{},meals:{},runs:{},steps:{},water:{}});
  tx.forEach(r=>M(ymOf(r.date)).tx[r.id]=fromRow.tx(r));meals.forEach(r=>M(ymOf(r.date)).meals[r.id]=fromRow.meals(r));
  runs.forEach(r=>M(ymOf(r.date)).runs[r.id]=fromRow.runs(r));steps.forEach(r=>{const m=M(ymOf(r.date));if(r.steps)m.steps[r.date.slice(8)]=r.steps;if(r.water)m.water[r.date.slice(8)]=r.water});
  plans.forEach(r=>M(r.month).plan={income:+r.income,save:+r.save_goal,spend:+r.spend_budget,extra:+(r.extra||0),extraNote:r.extra_note||'',carry:+(r.carry||0)});
  return months}
async function load(ym){try{const m=await loadRange(ym+'-01',lastDay(ym));S.months[ym]=m[ym]||{ym,tx:{},meals:{},runs:{},steps:{},water:{}};S.loaded.add(ym);for(const it of readQ())if(it.ym===ym)applyLocal(ym,it.patch);render();saveCache();afterLoad(ym)}
  catch(e){console.error(e);const c=readCache();if(c?.months?.[ym]){S.months[ym]=c.months[ym];for(const it of readQ())if(it.ym===ym)applyLocal(ym,it.patch);render()}else if(navigator.onLine)toast('Could not load your data. Check your connection.')}}
async function writePatch(ym,patch){
  for(const [k,m] of Object.entries(patch))for(const [id,v] of Object.entries(m)){
    let r;
    if(k==='steps')r=await S.sb.from('steps').upsert({user_id:S.uid,date:ym+'-'+id,steps:v|0});
    else if(k==='water')r=await S.sb.from('steps').upsert({user_id:S.uid,date:ym+'-'+id,water:v|0});
    else if(v===null)r=await S.sb.from(TABLE[k]).delete().eq('id',id);
    else r=await S.sb.from(TABLE[k]).upsert(toRow[k](id,v));
    if(r.error)throw r.error}}
async function put(ym,patch){
  const offline=()=>{applyLocal(ym,patch);queueAdd(ym,patch);render();toast('Saved on this phone. It will sync when you are online.');return'offline'};
  if(!navigator.onLine)return offline();
  try{await writePatch(ym,patch);await load(ym)}
  catch(e){if(netErr(e))return offline();failed(e);throw e}}
function failed(e){console.error(e);toast(/JWT|session/i.test(e?.message||'')?'Your session ended. Please sign in again.':'Could not save. Check your connection and try again.')}
function want(yms){if(!S.uid)return;for(const ym of yms)if(!S.loaded.has(ym)){S.loaded.add(ym);load(ym)}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.uid)[...S.loaded].forEach(load)});
async function savePlan(ym,pl){const{error}=await S.sb.from('month_plans').upsert({user_id:S.uid,month:ym,income:pl.income,save_goal:pl.save,spend_budget:pl.spend,extra:pl.extra||0,extra_note:pl.extraNote||'',carry:pl.carry||0,updated_at:new Date().toISOString()});if(error){failed(error);throw error}await load(ym)}
/* the month's money pots, worked out from the plan and every entry (skip = an entry being edited) */
function pots(ym,skip){
  const pl=(S.months[ym]||{}).plan,tx=list(ym,'tx').filter(t=>t.id!==skip);
  const S_=(f)=>sum(tx.filter(f));
  const expSpend=S_(t=>t.t==='exp'&&(t.pot||'spend')==='spend'),expSav=S_(t=>t.t==='exp'&&t.pot==='savings'),expOther=S_(t=>t.t==='exp'&&t.pot==='other');
  const incSpend=S_(t=>t.t==='inc'&&t.pot!=='savings'),incSav=S_(t=>t.t==='inc'&&t.pot==='savings');
  const savFromSpend=S_(t=>t.t==='sav'&&t.pot==='spend');
  const spent=expSpend+expSav+expOther;
  if(!pl)return{plan:null,spent,expSav,expOther,earned:incSpend+incSav};
  const carry=carryOf(ym),extra=pl.extra||0,fromCarry=Math.min(carry,Math.max(0,pl.save+pl.spend-pl.income-extra));
  const spendTotal=pl.spend+incSpend-savFromSpend,spendLeft=spendTotal-expSpend;
  const savTotal=carry-fromCarry+pl.save+incSav+savFromSpend,savLeft=savTotal-expSav;
  const earned=pl.income+extra+incSpend+incSav+expOther;
  return{plan:pl,spent,expSpend,expSav,expOther,spendTotal,spendLeft,savTotal,savLeft,earned,saved:earned-spent,carry,fromCarry,closing:carry+earned-spent}}
/* savings brought forward: what was left at the end of last month (0 in the first month you use a plan) */
function carryOf(ym,depth=0){
  const prev=prevYm(ym),pp=(S.months[prev]||{}).plan;if(!pp)return 0;
  const prev2=prevYm(prev),known=depth<36&&(S.months[prev2]||{}).plan;
  const c=known?carryOf(prev,depth+1):(pp.carry||0);
  const tx=list(prev,'tx'),S_=f=>sum(tx.filter(f));
  const earned=pp.income+(pp.extra||0)+S_(t=>t.t==='inc')+S_(t=>t.t==='exp'&&t.pot==='other');
  return Math.max(0,Math.round((c+earned-S_(t=>t.t==='exp'))*100)/100)}
const firstMonth=ym=>!(S.months[prevYm(ym)]||{}).plan;
function needed(){const t=ymOf(today());return[...new Set([t,prevYm(t),prevYm(prevYm(t)),$('#mMonth').value||t,$('#vMonth').value||t,ymOf($('#fDate').value||today()),$('#pMonth').value||t,prevYm($('#pMonth').value||t),ymOf($('#tDate').value||today()),$('#mrMonth').value||t])]}

/* routing */
const VIEWS=['today','money','food','move','invest','loans','calendar','reports','goals','admin'];
function route(){let v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'today';if(v==='admin'&&S.prof.role!=='superadmin')v='today';
  document.querySelectorAll('section[data-v]').forEach(s=>s.classList.toggle('on',s.dataset.v===v&&!!S.pid));
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+v));$('#moreBtn').classList.toggle('on',!!$('#navMore a.on'));navMore(false);
  $('#nav').hidden=!S.pid;$('#adminLink').hidden=S.prof.role!=='superadmin';S.view=v;if(v==='reports'&&S.pid)loadYear();if(v==='admin'&&S.pid)loadUsers();if(v==='invest'&&S.pid)refreshPrices(false);if((v==='invest'||v==='calendar')&&S.pid){if(!S.ipo||Date.now()-(S.ipoAt||0)>30*60e3){S.ipoAt=Date.now();S.ipoTries=0;loadIpos()}}render()}
addEventListener('hashchange',route);
function navMore(open){$('#nav').classList.toggle('open',open);$('#moreBtn').setAttribute('aria-expanded',open?'true':'false')}
$('#moreBtn').addEventListener('click',e=>{e.stopPropagation();navMore(!$('#nav').classList.contains('open'))});
document.addEventListener('click',e=>{if($('#nav').classList.contains('open')&&!e.target.closest('#navMore'))navMore(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')navMore(false)});
document.querySelector('.qrow').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;const k=b.dataset.q;
  const go=(h,f)=>{location.hash=h;setTimeout(f,60)};
  if(k==='exp'||k==='inc'||k==='sav')go('#money',()=>{const t=document.querySelector('#tTypeSeg [data-t="'+k+'"]');if(t)t.click();const a=$('#tAmt');a.scrollIntoView({block:'center'});a.focus()});
  else if(k==='meal')go('#food',()=>{const m=$('#tMeal');m.scrollIntoView({block:'center'});m.focus()});
  else if(k==='steps')go('#move',()=>{const m=$('#sSteps');m.scrollIntoView({block:'center'});m.focus()});
  else go('#invest',()=>scrollTo(0,0))});
addEventListener('hashchange',()=>scrollTo(0,0));


/* rendering */
function render(){if(!S.pid)return;rToday();rPlan();rMoney();rFood();rMove();rReview();rInvest();rDue();rBills();rLimits();rFamily();rWater();rTrends();rForecast();rLife();rAnom();rNet();rWhatIf();rIpo();rLoans();if(window.ROZX)ROZX.render()}

function hbars(rows,color){if(!rows.length)return'<p class="note">Nothing yet.</p>';const mx=Math.max(...rows.map(r=>r[1]),1);
  return rows.map(([k,v,extra])=>`<div class="hbar"><span>${esc(k)}</span><div><i style="width:${(v/mx*100).toFixed(1)}%;${color?'background:'+color:''}"></i></div><b>${extra??inr(v)}</b></div>`).join('')}
function group(arr,key){const o={};arr.forEach(t=>{const k=key(t);o[k]=(o[k]||0)+(+t.amt||0)});return Object.entries(o).sort((a,b)=>b[1]-a[1])}
function txRow(t,canEdit){const sign=t.t==='exp'?'−':t.t==='inc'?'+':'→';
  return `<div class="row"><div>${esc(t.app||catName(t.cat))}<small>${esc(catName(t.cat))} · ${esc(nice(t.d))}${t.t==='exp'&&t.pot==='savings'?' · from savings':''}${t.t==='exp'&&t.pot==='other'?' · from '+esc(t.srcNote||'elsewhere'):''}${t.t==='inc'&&t.pot==='savings'?' · to savings':''}${t.mode?' · '+esc(t.mode):''}${t.note?' · '+esc(t.note):''}</small></div><span class="amt ${esc(t.t)}">${sign} ${inr(t.amt)}</span><span>${canEdit?`<button class="x sm" data-edit="${esc(t.id)}" data-ym="${esc(ymOf(t.d))}" aria-label="Edit">Edit</button><button class="x sm" data-del="${esc(t.id)}" data-ym="${esc(ymOf(t.d))}" aria-label="Delete">✕</button>`:''}</span></div>`}

function rToday(){
  const t=today(),ym=ymOf(t),tx=list(ym,'tx'),g=G();
  const exp=tx.filter(x=>x.t==='exp'),spent=sum(exp),inc=sum(tx.filter(x=>x.t==='inc')),sav=sum(tx.filter(x=>x.t==='sav'));
  const hr=new Date().getHours(),fn=(S.prof.name||'').trim().split(' ')[0];$('#hello').textContent=(hr<12?'Good morning':hr<17?'Good afternoon':'Good evening')+(fn?', '+fn:'');
  $('#hMonth').textContent=mName(ym);$('#hSpent').textContent=inr(spent);
  $('#hBudgetTxt').textContent=g.budget?`spent of ${inr(g.budget)} budget (${Math.round(spent/g.budget*100)}%)`:'spent';
  const pb=g.budget?Math.min(100,spent/g.budget*100):0;$('#hBudgetBar').style.width=pb+'%';$('#hBudgetBar').style.background=spent>g.budget?'var(--red)':'var(--yel)';
  $('#hInc').textContent=inr(inc);$('#hSav').textContent=inr(sav)+(g.save?' / '+inr(g.save):'');
  const left=g.budget-spent;$('#hLeft').textContent=g.budget?(left<0?'−'+inr(-left):inr(left)):'—';$('#hLeft').style.color=left<0?'var(--red)':'var(--ink)';
  const P=pots(ym);
  if(P.plan){const sl=P.spendLeft;$('#hSpent').textContent=(sl<0?'−':'')+inr(Math.abs(sl));$('#hSpent').style.color=sl<0?'var(--red)':'';
    $('#hBudgetTxt').textContent=sl<0?`over your spending money (${inr(P.spendTotal)})`:`spending money left of ${inr(P.spendTotal)}`;
    $('#hBudgetBar').style.width=Math.max(0,Math.min(100,sl/Math.max(1,P.spendTotal)*100))+'%';$('#hBudgetBar').style.background=sl<0?'var(--red)':'var(--ok)';
    $('#hInc').textContent=inr(P.earned);$('#hSav').textContent=inr(Math.max(0,P.savLeft))+' / '+inr(P.plan.save);$('#hLeft').previousElementSibling.textContent='Spent';$('#hLeft').textContent=inr(P.spent);$('#hLeft').style.color='var(--ink)'}
  else{$('#hSpent').style.color='';$('#hLeft').previousElementSibling.textContent='Left to spend'}
  $('#tDateTxt').textContent=nice(t);
  const te=txOn(t).filter(x=>x.t==='exp');$('#tSpent').textContent=inr(sum(te));$('#tSpentN').textContent=te.length?te.length+(te.length>1?' payments':' payment'):'no spending yet';
  const kc=mealsOn(t).reduce((s,m)=>s+(+m.kcal||0),0);$('#tKcal').textContent=num(kc);$('#tKcalGoal').textContent='of '+num(g.kcal);$('#tKcalBar').style.width=Math.min(100,kc/g.kcal*100)+'%';
  const st=stepsOn(t);$('#tSteps').textContent=num(st);$('#tStepsGoal').textContent='of '+num(g.steps);$('#tStepsBar').style.width=Math.min(100,st/g.steps*100)+'%';
  $('#dCats').innerHTML=exp.length?hbars(group(exp,x=>catName(x.cat))):'<p class="note">Nothing spent yet this month. Add your first entry in Money.</p>';
  // week
  const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return dstr(d)});
  const rowsW=[['Spent','var(--yel)',d=>sum(txOn(d).filter(x=>x.t==='exp')),inr],['Calories','var(--red)',d=>mealsOn(d).reduce((s,m)=>s+(+m.kcal||0),0),num],['Steps','var(--teal)',stepsOn,num]];
  $('#dWeek').innerHTML=rowsW.map(([k,c,f,fmt])=>{const v=days.map(f),mx=Math.max(...v,1);return `<div class="week" style="margin-bottom:8px"><span class="k">${k}</span>${v.map((x,i)=>`<div class="col" title="${esc(nice(days[i]))}: ${esc(fmt(x))}"><i style="height:${(x/mx*100).toFixed(1)}%;background:${c}"></i></div>`).join('')}</div>`}).join('')+`<div class="week"><span></span>${days.map(d=>`<span class="d">${'SMTWTFS'[new Date(d+'T12:00').getDay()]}</span>`).join('')}</div>`;
  // food apps vs meals
  const fd=exp.filter(x=>x.cat==='food'),gr=exp.filter(x=>x.cat==='grocery'),meals=list(ym,'meals');
  const avg=meals.length?meals.reduce((s,m)=>s+(+m.kcal||0),0)/new Set(meals.map(m=>m.d)).size:0;
  $('#dFood').innerHTML=`<div class="trio" style="margin:0 0 10px"><div><span class="lbl">Food delivery</span><b style="color:var(--yel)">${inr(sum(fd))}</b><span class="lbl">${fd.length} orders</span></div><div><span class="lbl">Groceries</span><b style="color:var(--yel)">${inr(sum(gr))}</b><span class="lbl">${gr.length} orders</span></div><div><span class="lbl">Avg calories</span><b style="color:var(--red)">${num(avg)}</b><span class="lbl">a logged day</span></div></div>`+
   (fd.length?`<p class="note">${fd.length} delivery orders this month at ${inr(sum(fd)/fd.length)} each on average. ${meals.filter(m=>m.src==='delivery').length} of your logged meals came from delivery.</p>`:'<p class="note">When you log a Swiggy or Zomato order, Roz offers to log the meal too, so you can see what eating out costs in rupees and calories.</p>');
  // recent
  const rec=[...tx,...list(prevYm(ym),'tx')].sort((a,b)=>(b.d+b.ts)>(a.d+a.ts)?1:-1).slice(0,6);
  $('#dRecent').innerHTML=rec.length?rec.map(r=>txRow(r,false)).join(''):'<p class="note">Your latest entries show here.</p>';
}

function potCard(lbl,left,total,color,sub){const pct=total>0?Math.max(0,Math.min(100,left/total*100)):0;
  return `<div class="pot"><span class="lbl">${esc(lbl)}</span><b style="color:${left<0?'var(--red)':color}">${left<0?'−':''}${inr(Math.abs(left))}</b><div class="bar"><i style="width:${pct}%;background:${left<0?'var(--red)':color}"></i></div><span class="lbl">${esc(sub)}</span></div>`}
function rPlan(){
  const ym=$('#pMonth').value||ymOf(today()),P=pots(ym),editing=!$('#planForm').hidden&&S.planEdit;
  $('#planTitle').textContent=(ym===ymOf(today())?"This month's plan":'Plan for '+mName(ym));
  if(!P.plan){$('#planView').hidden=true;$('#planEditBtn').hidden=true;if($('#planForm').hidden||!S.planEdit){$('#planForm').hidden=false;S.planEdit=false;$('#planCancel').hidden=true;$('#planIntro').hidden=false}planNotes();return}
  if(editing)return;
  $('#planForm').hidden=true;$('#planEditBtn').hidden=false;$('#planView').hidden=false;
  $('#planView').innerHTML=`<div class="pots">${potCard('Spending money left',P.spendLeft,P.spendTotal,'var(--ok)','of '+inr(P.spendTotal)+(P.spendTotal!==P.plan.spend?' (plan '+inr(P.plan.spend)+' + extra)':''))}${potCard('Savings',P.savLeft,P.savTotal,'var(--teal)','goal '+inr(P.plan.save)+(P.carry?' · '+inr(P.carry)+' brought forward':'')+(P.fromCarry?' · '+inr(P.fromCarry)+' moved to spending':'')+(P.expSav?' · '+inr(P.expSav)+' used':''))}<div class="pot"><span class="lbl">Money in</span><b>${inr(P.earned)}</b><span class="lbl">planned ${inr(P.plan.income)}${P.plan.extra?' · '+inr(P.plan.extra)+' extra'+(P.plan.extraNote?' from '+esc(P.plan.extraNote):''):''}${P.expOther?' · '+inr(P.expOther)+' from elsewhere':''}</span></div><div class="pot"><span class="lbl">Spent so far</span><b style="color:var(--yel)">${inr(P.spent)}</b><span class="lbl">on track to save ${inr(Math.max(0,P.saved))}</span></div></div>${fcHtml(ym)}`}
function openPlan(){const ym=$('#pMonth').value||ymOf(today()),pl=(S.months[ym]||{}).plan;S.planEdit=true;
  $('#plIncome').value=pl?pl.income:'';$('#plSave').value=pl?pl.save:'';$('#plSpend').value=pl?pl.spend:'';S.spendTouched=!!pl;S.plExtra=pl&&pl.extra?{amt:pl.extra,note:pl.extraNote}:null;planNotes();
  $('#planForm').hidden=false;$('#planView').hidden=true;$('#planEditBtn').hidden=true;$('#planCancel').hidden=!pl;$('#planIntro').hidden=!!pl;$('#plMsg').textContent=''}
$('#planEditBtn').onclick=openPlan;
$('#planCancel').onclick=()=>{S.planEdit=false;$('#planForm').hidden=true;rPlan()};
const autoSpend=()=>{if(S.spendTouched)return;const v=(+$('#plIncome').value||0)+(S.plExtra?S.plExtra.amt:0)-(+$('#plSave').value||0);$('#plSpend').value=Math.max(0,v)};
function planNotes(){const ym=$('#pMonth').value||ymOf(today()),c=carryOf(ym);
  $('#plCarry').hidden=firstMonth(ym);$('#plCarry').textContent=c?`You are bringing ${inr(c)} of savings forward from ${mName(prevYm(ym))}. It is added to your savings.`:`Nothing was left over from ${mName(prevYm(ym))} to bring forward.`;
  const x=S.plExtra;$('#plExtra').hidden=!x;if(x)$('#plExtra').innerHTML=`Includes ${inr(x.amt)} extra${x.note?' from '+esc(x.note):''}. <a href="#" id="plExtraRm">Remove</a>`}
$('#plExtra').addEventListener('click',e=>{if(e.target.id!=='plExtraRm')return;e.preventDefault();S.plExtra=null;planNotes();autoSpend()});
$('#plIncome').addEventListener('input',autoSpend);$('#plSave').addEventListener('input',autoSpend);
$('#plSpend').addEventListener('input',()=>{S.spendTouched=true});
$('#pMonth').addEventListener('input',()=>{S.planEdit=false;S.spendTouched=false;S.plExtra=null;$('#plIncome').value=$('#plSave').value=$('#plSpend').value='';want(needed());rPlan()});
$('#planForm').addEventListener('submit',async e=>{e.preventDefault();const ym=$('#pMonth').value||ymOf(today());
  const pl={income:Math.max(0,+$('#plIncome').value||0),save:Math.max(0,+$('#plSave').value||0),spend:Math.max(0,+$('#plSpend').value||0),extra:S.plExtra?S.plExtra.amt:0,extraNote:S.plExtra?S.plExtra.note:''};
  $('#plMsg').textContent='';
  const want_=pl.save+pl.spend,have=pl.income+pl.extra,gap=Math.round((want_-have)*100)/100;
  if(gap>0.5){
    const first=firstMonth(ym),carry=carryOf(ym);
    const title=pl.save>have?'Your saving is more than what you earn':'Saving plus spending is more than what you earn';
    const text=`You earn ${inr(have)}${pl.extra?' (with extra)':''}, but you planned to save ${inr(pl.save)} and spend ${inr(pl.spend)}. That is ${inr(gap)} more than you earn. Are you getting that extra money from somewhere?`;
    const ch=[];
    if(!first&&carry>=gap)ch.push({value:'carry',label:`Use savings I brought forward`,sub:`${inr(carry)} is left over from ${mName(prevYm(ym))}`});
    ch.push({value:'other',label:'Yes, I am getting extra money',sub:'Tell us how much and where it comes from'});
    ch.push({value:'fix',label:'No, let me correct it',sub:'Change how much you save or spend'});
    const r=await ask(title,text,ch,{amount:gap});
    if(!r)return;
    if(r.pot==='fix'){$('#plMsg').textContent=`Lower saving or spending by ${inr(gap)}.`;$('#plSave').focus();return}
    if(r.pot==='other'){const amt=Math.max(0,r.amt||0);S.plExtra={amt:Math.round(((S.plExtra?S.plExtra.amt:0)+amt)*100)/100,note:[S.plExtra?.note,r.src].filter(Boolean).join(', ').slice(0,80)};planNotes();
      pl.extra=S.plExtra.amt;pl.extraNote=S.plExtra.note;
      if(pl.save+pl.spend>pl.income+pl.extra+0.5){$('#plMsg').textContent=`Still ${inr(pl.save+pl.spend-pl.income-pl.extra)} short. Add more extra money or lower saving or spending.`;return}}
  }
  pl.carry=carryOf(ym);
  try{await savePlan(ym,pl);S.plExtra=null;S.planEdit=false;$('#planForm').hidden=true;toast('Plan saved for '+mName(ym));rPlan()}catch(_){}});
function rMoney(){
  const ym=$('#mMonth').value||ymOf(today()),c=$('#mCat').value,q=$('#mQ').value.trim().toLowerCase();
  let tx=list(ym,'tx').sort((a,b)=>(b.d+(b.ts||''))>(a.d+(a.ts||''))?1:-1);
  const exp=tx.filter(x=>x.t==='exp');
  $('#mTot').innerHTML=`<div><span class="lbl">Spent</span><b style="color:var(--yel)">${inr(sum(exp))}</b></div><div><span class="lbl">Earned</span><b style="color:var(--ok)">${inr(sum(tx.filter(x=>x.t==='inc')))}</b></div><div><span class="lbl">Saved</span><b style="color:var(--teal)">${inr(sum(tx.filter(x=>x.t==='sav')))}</b></div>`;
  if(c)tx=tx.filter(x=>x.cat===c);if(q)tx=tx.filter(x=>((x.app||'')+' '+(x.note||'')+' '+catName(x.cat)).toLowerCase().includes(q));
  $('#mList').innerHTML=tx.length?tx.map(t=>txRow(t,true)).join(''):`<p class="note">No entries for ${esc(mName(ym))}${c||q?' with this filter':''}.</p>`;
  $('#mApps').innerHTML=hbars(group(exp,x=>x.app||catName(x.cat)).slice(0,10));
}

function rFood(){
  const d=$('#fDate').value||today(),g=G(),ms=mealsOn(d);
  $('#fDayTitle').textContent=(d===today()?"Today's meals":'Meals on '+nice(d));
  const tot=k=>ms.reduce((s,m)=>s+(+m[k]||0),0);
  $('#fMacro').innerHTML=`<span><b>${num(tot('kcal'))}</b> / ${num(g.kcal)} kcal</span><span>Protein <b>${num(tot('p'))}</b> / ${num(g.prot)} g</span><span>Carbs <b>${num(tot('c'))}</b> g</span><span>Fat <b>${num(tot('f'))}</b> g</span>`;
  $('#fBar').style.width=Math.min(100,tot('kcal')/g.kcal*100)+'%';
  const order=['Breakfast','Lunch','Snack','Dinner'];
  $('#fList').innerHTML=ms.length?ms.sort((a,b)=>order.indexOf(a.m)-order.indexOf(b.m)).map(m=>`<div class="row"><div>${esc(m.name)}<small>${esc(m.m)}${m.p?' · P '+num(m.p)+'g':''}${m.c?' · C '+num(m.c)+'g':''}${m.f?' · F '+num(m.f)+'g':''}${m.range?' · range '+esc(m.range):''}${m.orderAmt?' · from a '+inr(m.orderAmt)+' order'+(m.kcal?' ('+inr(m.orderAmt/m.kcal*100)+' per 100 kcal)':''):''}</small></div><span class="amt" style="color:var(--red)">${num(m.kcal)} kcal</span><button class="x sm" data-mdel="${esc(m.id)}" data-ym="${esc(ymOf(m.d))}" aria-label="Delete">✕</button></div>`).join(''):'<p class="note">No meals logged for this day yet.</p>';
}

function rMove(){
  const ym=$('#vMonth').value||ymOf(today()),g=G(),m=S.months[ym]||{},steps=m.steps||{},runs=list(ym,'runs').sort((a,b)=>b.d>a.d?1:-1);
  const vals=Object.values(steps).map(Number).filter(n=>n>0),tot=vals.reduce((a,b)=>a+b,0);
  const km=runs.reduce((s,r)=>s+(+r.km||0),0),kc=runs.reduce((s,r)=>s+(+r.kcal||0),0);
  $('#vTot').innerHTML=`<div><span class="lbl">Total steps</span><b style="color:var(--teal)">${num(tot)}</b><span class="lbl">${vals.length?num(tot/vals.length)+' a day':'—'}</span></div><div><span class="lbl">Goal days</span><b>${vals.filter(v=>v>=g.steps).length}</b><span class="lbl">of ${vals.length} logged</span></div><div><span class="lbl">Activities</span><b>${runs.length}</b><span class="lbl">${km.toFixed(1)} km · ${num(kc)} kcal</span></div>`;
  const [y,mo]=ym.split('-').map(Number),n=new Date(y,mo,0).getDate(),mx=Math.max(g.steps,...vals,1);
  $('#vDays').innerHTML=`<div style="display:grid;grid-template-columns:repeat(${n},minmax(0,1fr));gap:2px;align-items:end;height:90px">${[...Array(n)].map((_,i)=>{const v=+steps[pad(i+1)]||0;return `<div title="${i+1}: ${num(v)} steps" style="height:${Math.max(2,v/mx*100)}%;background:${v>=g.steps?'var(--teal)':v?'#b7cfb2':'var(--pan2)'};border-radius:3px 3px 0 0"></div>`}).join('')}</div><div class="note" style="display:flex;justify-content:space-between"><span>1</span><span>${n}</span></div>`;
  $('#vList').innerHTML=runs.length?runs.map(r=>`<div class="row"><div>${esc(KIND[r.k]||r.k)}<small>${esc(nice(r.d))} · ${num(r.min)} min${r.km?' · '+(+r.km).toFixed(2)+' km':''}${r.km&&r.min&&(r.k==='run'||r.k==='walk')?' · '+(r.min/r.km).toFixed(1)+' min/km':''}</small></div><span class="amt" style="color:var(--teal)">${num(r.kcal)} kcal</span><button class="x sm" data-rdel="${esc(r.id)}" data-ym="${esc(ymOf(r.d))}" aria-label="Delete">✕</button></div>`).join(''):'<p class="note">No activities this month yet.</p>';
}

/* money form */
function setType(t){S.type=t;document.querySelectorAll('#tTypeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  const l=listFor(t);$('#tCat').innerHTML=l.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
  $('#tAppLbl').textContent=t==='exp'?'App or shop':t==='inc'?'From':'Where (fund, bank, app)';
  $('#tApp').placeholder=t==='exp'?'Swiggy, Blinkit, Amazon…':t==='inc'?'Employer, client…':'Groww, Zerodha, SBI…';
  $('#tChips').hidden=t!=='exp';$('#tMode').closest('label').hidden=t!=='exp';
  const opts=t==='exp'?[['spend','My spending money'],['savings','My savings'],['other','Somewhere else']]:t==='inc'?[['spend','Spending money'],['savings','Savings']]:[['savings',"Part of this month's savings goal"],['spend','Extra, from my spending money']];
  $('#tPotLbl').textContent=t==='exp'?'Paid from':t==='inc'?'Goes to':'Comes from';
  $('#tPot').innerHTML=opts.map(([v,l])=>`<option value="${v}">${esc(l)}</option>`).join('');potField()}
function potField(){$('#tSrcWrap').hidden=!(S.type==='exp'&&$('#tPot').value==='other')}
$('#tPot').addEventListener('change',potField);
$('#tTypeSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setType(b.dataset.t)});
$('#tChips').innerHTML=QUICK.map(a=>`<button type="button" data-a="${esc(a)}">${esc(a)}</button>`).join('');
$('#tChips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('#tApp').value=b.dataset.a;autoCat();$('#tAmt').focus()});
$('#appList').innerHTML=CATS.flatMap(c=>c.apps).map(a=>`<option value="${esc(a)}">`).join('');
function autoCat(){const c=APPCAT[$('#tApp').value.trim().toLowerCase()];if(c&&S.type==='exp')$('#tCat').value=c;
  document.querySelectorAll('#tChips button').forEach(b=>b.classList.toggle('on',b.dataset.a===$('#tApp').value))}
$('#tApp').addEventListener('input',autoCat);
$('#mCat').innerHTML='<option value="">All</option>'+[...CATS,...INC,...SAV].map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
function resetTx(){S.editing=null;if(window.ROZX&&ROZX.resetTxExtra)ROZX.resetTxExtra();$('#tAmt').value='';$('#tApp').value='';$('#tNote').value='';$('#tSrc').value='';if($('#tPot').options.length)$('#tPot').selectedIndex=0;potField();$('#tTitle')&&0;$('#txTitle').textContent='Add money entry';$('#tCancel').hidden=true;$('#tSave').textContent='Save';autoCat()}
$('#tCancel').onclick=resetTx;
$('#tDate').addEventListener('input',()=>want(needed()));
/* when a pot runs out, ask where the money comes from */
function ask(title,text,choices,opt){return new Promise(res=>{const withAmt=!!(opt&&opt.amount);
  $('#askTitle').textContent=title;$('#askText').textContent=text;$('#askSrcWrap').hidden=true;$('#askSrcBtns').hidden=true;$('#askSrc').value='';$('#askAmtWrap').hidden=true;$('#askAmt').value=withAmt?opt.amount:'';
  $('#askChoices').innerHTML=choices.map((c,i)=>`<button type="button" data-i="${i}" class="${i===0?'pri':''}">${esc(c.label)}<small>${esc(c.sub||'')}</small></button>`).join('');
  const done=v=>{$('#askBox').hidden=true;res(v)};
  $('#askChoices').onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=choices[+b.dataset.i];
    if(c.value==='other'){$('#askSrcWrap').hidden=false;$('#askSrcBtns').hidden=false;$('#askAmtWrap').hidden=!withAmt;(withAmt?$('#askAmt'):$('#askSrc')).focus();return}done({pot:c.value})};
  $('#askSrcGo').onclick=()=>{const v=$('#askSrc').value.trim(),a=+$('#askAmt').value;if(withAmt&&!(a>0)){$('#askAmt').focus();return}if(!v){$('#askSrc').focus();return}done({pot:'other',src:v.slice(0,80),amt:withAmt?a:undefined})};
  $('#askCancel').onclick=()=>done(null);
  $('#askBox').hidden=false;setTimeout(()=>$('#askChoices button')?.focus(),30)})}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#askBox').hidden)$('#askCancel').click()});
/* calculator: a plain keypad; the answer can be put straight into a box */
const C={expr:'',targets:[]};
function calcEval(src){let i=0;const t=src.replace(/\s+/g,'');
  const num=()=>{const m=/^(\d*\.?\d+|\d+\.)/.exec(t.slice(i));if(!m)throw 0;i+=m[0].length;return parseFloat(m[0])};
  const atom=()=>{if(t[i]==='-'){i++;return-atom()}if(t[i]==='('){i++;const v=expr();if(t[i]!==')')throw 0;i++;return v}return num()};
  const term=()=>{let v=atom();while(t[i]==='*'||t[i]==='/'){const o=t[i++],r=atom();v=o==='*'?v*r:v/r}return v};
  const expr=()=>{let v=term();while(t[i]==='+'||t[i]==='-'){const o=t[i++],r=term();v=o==='+'?v+r:v-r}return v};
  const v=expr();if(i!==t.length||!isFinite(v))throw 0;return Math.round(v*100)/100}
function calcShow(){const sym=C.expr.replace(/\*/g,'×').replace(/\//g,'÷').replace(/-/g,'−');let v=null;try{v=calcEval(C.expr||'0')}catch(_){}
  $('#calcExpr').textContent=sym;$('#calcOut').textContent=v===null?'…':v.toLocaleString('en-IN');C.val=v;
  document.querySelectorAll('#calcPut button').forEach(b=>b.disabled=v===null||v<0)}
function calcKey(k){if(k==='C')C.expr='';else if(k==='b')C.expr=C.expr.slice(0,-1);else if(k==='='){if(C.val!==null&&C.val!==undefined)C.expr=String(C.val)}else if(C.expr.length<60)C.expr+=k;calcShow()}
$('#calcKeys').addEventListener('click',e=>{const b=e.target.closest('button');if(b)calcKey(b.dataset.k)});
function openCalc(targets){C.targets=targets;const first=$(targets[0][1]).value;C.expr=first&&+first?String(+first):'';
  $('#calcPut').innerHTML=targets.map(([l],i)=>`<button type="button" data-i="${i}" class="${i?'ghost':''}">${esc(l)}</button>`).join('');calcShow();$('#calcBox').hidden=false;setTimeout(()=>$('#calcKeys button[data-k="7"]').focus(),30)}
$('#calcPut').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||C.val===null)return;const sel=C.targets[+b.dataset.i][1],el=$(sel);
  el.value=C.val;el.dispatchEvent(new Event('input',{bubbles:true}));toast(inr(C.val)+' put in '+C.targets[+b.dataset.i][0])});
$('#calcClose').onclick=()=>{$('#calcBox').hidden=true};
addEventListener('keydown',e=>{if($('#calcBox').hidden)return;const k=e.key;
  if(k==='Escape'){$('#calcBox').hidden=true;return}
  if(/^[0-9.+\-*/()]$/.test(k)){e.preventDefault();calcKey(k)}else if(k==='Enter'||k==='='){e.preventDefault();calcKey('=')}else if(k==='Backspace'){e.preventDefault();calcKey('b')}});

/* ---------- investments ---------- */
S.inv=[];S.invDays=[];S.ik='stock';
const IKIND={stock:'Shares',mf:'Mutual fund',gold:'Gold',fd:'FD',other:'Other',cash:'Bank/cash',loan:'Loan'};
const isAsset=h=>h.kind!=='cash'&&h.kind!=='loan';
const isLive=h=>(h.kind==='stock'||h.kind==='mf')&&h.symbol&&h.units>0;
const invRow=r=>({id:r.id,kind:r.kind,name:r.name,symbol:r.symbol||'',platform:r.platform||'',units:+r.units||0,invested:+r.invested||0,d:r.buy_date||'',manual:r.manual_value==null?null:+r.manual_value,price:r.last_price==null?null:+r.last_price,prev:r.prev_close==null?null:+r.prev_close,at:r.price_at,note:r.note||'',sip:+(r.sip_amount||0),sipDay:r.sip_day||null,sipNext:r.sip_next||null,flows:Array.isArray(r.flows)?r.flows:[],goal:r.goal_id||'',sector:r.sector||''});
function hValue(h){if(isLive(h)&&h.price!=null)return h.units*h.price;if(h.manual!=null)return h.manual;return h.invested}
function hDay(h){return isLive(h)&&h.price!=null&&h.prev!=null&&h.kind==='stock'?h.units*(h.price-h.prev):0}
async function loadInv(){
  try{const[a,b]=await Promise.all([S.sb.from('investments').select('*').order('created_at'),S.sb.from('invest_days').select('*').gte('date',dstr(new Date(Date.now()-730*864e5))).order('date')]);
    if(a.error)throw a.error;S.inv=(a.data||[]).map(invRow);S.invDays=b.error?[]:(b.data||[]).map(r=>({d:r.date,inv:+r.invested,val:+r.value,nw:r.networth==null?null:+r.networth}));render();if(S.view==='invest')refreshPrices(false)}
  catch(e){console.warn('investments',e);S.invErr=true;render()}}
let priceBusy=false,priceTimer=null;
async function refreshPrices(manual){
  if(!S.pid||priceBusy)return;const live=S.inv.filter(isLive);
  if(!live.length){if(manual)toast('No shares or funds with a symbol to update.');return}
  if(!manual&&S.priceAt&&Date.now()-S.priceAt<55e3)return;
  priceBusy=true;$('#iUpd').textContent='Updating prices…';
  try{const r=await api('/api/prices',{stocks:live.filter(h=>h.kind==='stock').map(h=>h.symbol),funds:live.filter(h=>h.kind==='mf').map(h=>h.symbol)});
    S.priceAt=Date.now();const writes=[];
    for(const h of live){const q=(h.kind==='stock'?r.stocks:r.funds)?.[h.kind==='stock'?h.symbol.toUpperCase():h.symbol];if(!q)continue;
      const changed=q.price!==h.price||q.prev!==h.prev;h.price=q.price;h.prev=q.prev;h.at=q.at||new Date().toISOString();
      if(changed)writes.push(S.sb.from('investments').update({last_price:h.price,prev_close:h.prev,price_at:h.at}).eq('id',h.id))}
    await Promise.all(writes);S.priceFailed=(r.failed||[]).length;await snapDay();
    if(manual)toast(S.priceFailed?`Prices updated. ${S.priceFailed} could not be found: check the symbol.`:'Prices updated')}
  catch(e){console.warn(e);S.priceFailed=-1;if(manual)toast(e.code==='http_404'?'Live prices are not reachable right now.':'Could not get live prices right now.')}
  finally{priceBusy=false;rInvest()}}
async function snapDay(){const t=invTotals(),d=today();if(!S.inv.length)return;
  const last=S.invDays.find(x=>x.d===d);if(last&&Math.abs(last.val-t.value)<1&&Math.abs(last.inv-t.invested)<1&&Math.abs((last.nw??-1)-netWorth().total)<1)return;
  const nw=netWorth().total;const{error}=await S.sb.from('invest_days').upsert({user_id:S.uid,date:d,invested:Math.round(t.invested*100)/100,value:Math.round(t.value*100)/100,networth:Math.round(nw*100)/100});
  if(error){console.warn(error);return}if(last){last.val=t.value;last.inv=t.invested;last.nw=nw}else S.invDays.push({d,inv:t.invested,val:t.value,nw})}
setInterval(()=>{if(S.view==='invest'&&!document.hidden)refreshPrices(false)},60e3);
function invTotals(){const A=S.inv.filter(isAsset),invested=A.reduce((a,h)=>a+h.invested,0),value=A.reduce((a,h)=>a+hValue(h),0),day=A.reduce((a,h)=>a+hDay(h),0);return{invested,value,gain:value-invested,pct:invested?((value-invested)/invested*100):0,day}}
const sgn=n=>(n>=0?'+':'−')+inr(Math.abs(n));const pctTxt=n=>(n>=0?'+':'−')+Math.abs(n).toFixed(2)+'%';
function ago(iso){if(!iso)return'';const m=Math.round((Date.now()-new Date(iso))/6e4);if(m<1)return'just now';if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' h ago';return nice(String(iso).slice(0,10))}
function rInvest(){
  const t=invTotals(),liveN=S.inv.filter(isLive).length;
  if($('#tInv')){$('#tInv').textContent=inr(t.value);$('#tInvSub').innerHTML=S.inv.length?`<span class="${t.gain>=0?'gain':'loss'}">${sgn(t.gain)} (${pctTxt(t.pct)})</span>`:'add what you invest'}
  if(S.view!=='invest')return;
  $('#iUpd').innerHTML=S.priceFailed===-1?'Live prices not available right now':S.priceAt?`<span class="live"></span>Live · updated ${ago(new Date(S.priceAt).toISOString())}`:liveN?'':'';
  $('#iTot').innerHTML=`<div class="pot"><span class="lbl">Invested</span><b>${inr(t.invested)}</b><span class="lbl">${S.inv.filter(isAsset).length} holding${S.inv.filter(isAsset).length===1?'':'s'}</span></div>
   <div class="pot"><span class="lbl">Current value</span><b style="color:var(--teal)">${inr(t.value)}</b><span class="lbl">${liveN?liveN+' updating live':'values you entered'}</span></div>
   <div class="pot"><span class="lbl">Total profit or loss</span><b class="${t.gain>=0?'gain':'loss'}">${sgn(t.gain)}</b><span class="lbl ${t.gain>=0?'gain':'loss'}">${pctTxt(t.pct)}</span></div>
   <div class="pot"><span class="lbl">Yearly return (XIRR)</span>${(()=>{const x=xirr(S.inv.filter(isAsset).flatMap(hFlows));return x==null?'<b>–</b><span class="lbl">shows after a month</span>':`<b class="${x>=0?'gain':'loss'}">${pctTxt(x*100)}</b><span class="lbl">per year, counting when you put money in</span>`})()}</div>
   <div class="pot"><span class="lbl">Today (shares)</span><b class="${t.day>=0?'gain':'loss'}">${sgn(t.day)}</b><span class="lbl">change since yesterday's close</span></div>`;
  $('#iChart').innerHTML=invChart();rGoals();rPA();rNet();
  const hs=S.inv.filter(isAsset).sort((a,b)=>hValue(b)-hValue(a));
  $('#iList').innerHTML=hs.length?hs.map(h=>{const v=hValue(h),g=v-h.invested,pc=h.invested?g/h.invested*100:0,live=isLive(h)&&h.price!=null;
    return `<div class="row inv-row"><div>${esc(h.name)}<small>${esc(IKIND[h.kind])}${h.symbol&&(h.kind==='stock')?' · '+esc(h.symbol):''}${h.platform?' · '+esc(h.platform):''}${h.units&&isLive(h)?' · '+(+h.units.toFixed(4))+(h.kind==='mf'?' units':' shares'):''}${live?' · '+(h.kind==='mf'?'NAV ':'')+'₹'+h.price.toLocaleString('en-IN',{maximumFractionDigits:2})+(h.kind==='mf'&&h.at?' ('+esc(nice(String(h.at).slice(0,10)))+')':''):''}${!live&&isLive(h)?' · waiting for price':''}${!isLive(h)?' · value you entered':''}</small></div>
     <span class="amt">${inr(v)}<small class="${g>=0?'gain':'loss'}">${sgn(g)} · ${pctTxt(pc)}</small><small class="note">invested ${inr(h.invested)}</small>${(()=>{const x=xirr(hFlows(h));return x==null?'':`<small class="note">${pctTxt(x*100)} a year</small>`})()}${h.sip?`<small class="note">SIP ${inr(h.sip)} · next ${esc(nice(h.sipNext||''))}</small>`:''}</span>
     <span><button class="x sm" data-iedit="${esc(h.id)}">Edit</button><button class="x sm" data-idel="${esc(h.id)}" aria-label="Delete">✕</button></span></div>`}).join(''):'<p class="note">No investments yet. Add your first one on the left.</p>';
  const by={},byP={};S.inv.filter(isAsset).forEach(h=>{by[IKIND[h.kind]]=(by[IKIND[h.kind]]||0)+hValue(h);const p=h.platform||'Not set';byP[p]=(byP[p]||0)+hValue(h)});
  $('#iSplit').innerHTML=S.inv.length?hbars(Object.entries(by).sort((a,b)=>b[1]-a[1]),'var(--teal)')+'<p class="lbl" style="margin:10px 0 4px">By platform</p>'+hbars(Object.entries(byP).sort((a,b)=>b[1]-a[1]),'var(--blue)'):'<p class="note">Nothing yet.</p>'}
function invChart(){const d=S.invDays.slice(-365);if(d.length<2)return'<p class="note" style="margin:0">Your value over time shows here once Roz has two or more days of prices.</p>';
  const W=800,H=160,mx=Math.max(...d.flatMap(x=>[x.val,x.inv]))*1.05,mn=Math.min(...d.flatMap(x=>[x.val,x.inv]))*0.95,X=i=>i/(d.length-1)*W,Y=v=>H-(v-mn)/(mx-mn||1)*H;
  const line=k=>d.map((x,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(x[k]).toFixed(1)).join(' ');
  return `<svg viewBox="0 0 ${W} ${H+20}" style="width:100%;height:auto" role="img" aria-label="Investment value over time"><path d="${line('inv')}" fill="none" stroke="var(--mut)" stroke-dasharray="5 5" stroke-width="2"/><path d="${line('val')}" fill="none" stroke="var(--teal)" stroke-width="3"/>
   <text x="0" y="${H+16}" font-size="12" fill="var(--mut)">${esc(nice(d[0].d))}</text><text x="${W}" y="${H+16}" font-size="12" fill="var(--mut)" text-anchor="end">${esc(nice(d[d.length-1].d))}</text></svg>
   <div class="key"><span style="--c:var(--teal)">Value</span><span style="--c:var(--mut)">Invested</span></div>`}
/* form */
function setIKind(k){S.ik=k;document.querySelectorAll('#iKindSeg button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));
  const live=k==='stock'||k==='mf';$('#iFindWrap').hidden=!live;$('#iSymWrap').hidden=!live;$('#iUnitsWrap').hidden=!live;$('#iRes').innerHTML='';
  $('#iFindLbl').textContent=k==='mf'?'Find the fund':'Find the share';$('#iFind').placeholder=k==='mf'?'Type a fund name, e.g. Parag Parikh Flexi':'Type a name, e.g. Reliance';
  $('#iSymLbl').textContent=k==='mf'?'Scheme code':'NSE symbol';$('#iSym').placeholder=k==='mf'?'122639':'RELIANCE';$('#iUnitsLbl').textContent=k==='mf'?'Units':'Quantity (shares)';
  $('#iValLbl').textContent=live?'Value now ₹ (if no symbol)':k==='cash'?'Balance now ₹':k==='loan'?'Still to repay ₹':'Current value ₹';
  document.querySelector('#iAmt').closest('label').firstChild.textContent=k==='cash'?'Amount when added ₹':k==='loan'?'Loan amount taken ₹':'Total amount invested ₹';
  $('#iSip').closest('label').hidden=k==='cash'||k==='loan';$('#iSipDay').closest('label').hidden=k==='cash'||k==='loan';
  $('#iHint').textContent=k==='stock'?'Pick the share from the search, or type its NSE symbol (add .BO for BSE). With the quantity, Roz updates the value every minute while this tab is open. Prices can be a few minutes behind the exchange.':k==='mf'?'Pick the fund from the search. Roz uses the official daily NAV, which changes once a day.':k==='cash'?'Add each bank account, wallet or cash you keep, with its balance. It counts toward your net worth.':k==='loan'?'Add home, car, personal or education loans and credit card dues. What is still to repay is taken off your net worth.':'Roz cannot fetch a live price for this, so type its current value and update it when it changes.'}
document.querySelector('#iKindSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setIKind(b.dataset.k)});
function resetInv(){S.invEdit=null;['#iFind','#iName','#iSym','#iPlat','#iUnits','#iAmt','#iVal','#iNote','#iSip','#iSipDay','#iGoal'].forEach(x=>$(x).value='');$('#iDate').value=today();$('#iFormTitle').textContent='Add an investment';$('#iCancel').hidden=true;$('#iSave').textContent='Save';$('#iMsg').textContent='';setIKind(S.invEdit?S.ik:'stock')}
$('#iCancel').onclick=resetInv;
let findT;$('#iFind').addEventListener('input',()=>{clearTimeout(findT);const q=$('#iFind').value.trim();if(q.length<2){$('#iRes').innerHTML='';return}
  findT=setTimeout(async()=>{$('#iRes').innerHTML='<p class="note">Searching…</p>';
    try{const r=await api('/api/prices',{action:'search',kind:S.ik,q});if($('#iFind').value.trim()!==q)return;
      $('#iRes').innerHTML=(r.results||[]).length?r.results.map((x,i)=>`<button type="button" data-i="${i}">${esc(x.name)}<small>${S.ik==='mf'?'Code '+esc(x.symbol):esc(x.symbol)+' · '+esc(x.exchange||'NSE')}</small></button>`).join(''):'<p class="note">Nothing found. You can type the details yourself.</p>';
      $('#iRes').onclick=e=>{const b=e.target.closest('button');if(!b)return;const x=r.results[+b.dataset.i];$('#iName').value=x.name;$('#iSym').value=x.symbol;$('#iRes').innerHTML='';$('#iFind').value='';$('#iUnits').focus()}}
    catch(e){$('#iRes').innerHTML='<p class="note">Search is not available right now. Type the name and symbol yourself.</p>'}},400)});
$('#iForm').addEventListener('submit',async e=>{e.preventDefault();const k=S.ik,live=k==='stock'||k==='mf';
  let sym=live?$('#iSym').value.trim():'';if(k==='stock')sym=sym.toUpperCase().replace(/\s+/g,'');
  if(k==='stock'&&sym&&!/^[A-Z0-9&\-]{1,20}(\.(NS|BO))?$/.test(sym)){$('#iMsg').textContent='The NSE symbol looks wrong. Use letters like RELIANCE or TATAMOTORS.';return}
  if(k==='mf'&&sym&&!/^\d{3,7}$/.test(sym)){$('#iMsg').textContent='The scheme code is a number. Pick the fund from the search to fill it in.';return}
  const units=live?Math.max(0,+$('#iUnits').value||0):0;
  if(live&&sym&&!units){$('#iMsg').textContent=k==='mf'?'Add how many units you hold, so Roz can work out the value.':'Add how many shares you hold, so Roz can work out the value.';$('#iUnits').focus();return}
  const mv=$('#iVal').value===''?null:Math.max(0,+$('#iVal').value);
  const row={kind:k,name:$('#iName').value.trim().slice(0,120),symbol:sym,platform:$('#iPlat').value.trim().slice(0,60),units,invested:Math.max(0,+$('#iAmt').value||0),buy_date:$('#iDate').value||null,manual_value:mv,note:$('#iNote').value.trim().slice(0,200)};
  const old=S.invEdit&&S.inv.find(h=>h.id===S.invEdit);
  const sip=Math.max(0,Math.round(+$('#iSip').value||0)),sipDay=Math.min(28,Math.max(1,Math.round(+$('#iSipDay').value||0)||5));
  Object.assign(row,{sip_amount:sip,sip_day:sip?sipDay:null,sip_next:sip?(old&&old.sip===sip&&old.sipDay===sipDay&&old.sipNext?old.sipNext:nextSip(sipDay)):null,goal_id:$('#iGoal').value||null});
  if(!old||Math.abs(old.invested-row.invested)>0.5||old.d!==(row.buy_date||''))row.flows=[{d:row.buy_date||today(),amt:row.invested}];
  if(old&&(old.symbol!==sym||old.kind!==k))Object.assign(row,{last_price:null,prev_close:null,price_at:null});
  $('#iSave').disabled=true;
  try{const q=old?S.sb.from('investments').update(row).eq('id',old.id).select().single():S.sb.from('investments').insert({...row,user_id:S.uid}).select().single();
    const{data,error}=await q;if(error)throw error;const h=invRow(data);
    if(old)S.inv[S.inv.indexOf(old)]=h;else S.inv.push(h);
    toast(old?'Investment updated':'Investment added');resetInv();S.priceAt=0;await refreshPrices(false);await snapDay();rInvest()}
  catch(err){failed(err)}finally{$('#iSave').disabled=false}});
$('#iList').addEventListener('click',async e=>{const ed=e.target.closest('[data-iedit]'),del=e.target.closest('[data-idel]');
  if(ed){const h=S.inv.find(x=>x.id===ed.dataset.iedit);if(!h)return;S.invEdit=h.id;setIKind(h.kind);$('#iName').value=h.name;$('#iSym').value=h.symbol;$('#iPlat').value=h.platform;$('#iUnits').value=h.units||'';$('#iAmt').value=h.invested;$('#iDate').value=h.d||'';$('#iVal').value=h.manual??'';$('#iNote').value=h.note;$('#iSip').value=h.sip||'';$('#iSipDay').value=h.sipDay||'';$('#iGoal').value=h.goal||'';
    $('#iFormTitle').textContent='Edit investment';$('#iCancel').hidden=false;$('#iSave').textContent='Save changes';$('#iForm').scrollIntoView({behavior:'smooth',block:'start'});
    if(!isLive(h))setTimeout(()=>$('#iVal').focus(),300)}
  if(del){const h=S.inv.find(x=>x.id===del.dataset.idel);if(!h)return;
    const r=await ask('Delete this investment?',`${h.name} will be removed from your holdings. Your past daily totals stay.`,[{value:'yes',label:'Delete it'},{value:'no',label:'Keep it'}]);
    if(!r||r.pot!=='yes')return;const{error}=await S.sb.from('investments').delete().eq('id',h.id);if(error){failed(error);return}
    S.inv=S.inv.filter(x=>x.id!==h.id);toast('Deleted');await snapDay();rInvest()}});

/* ---------- phone app: install, offline saving, reminders ---------- */
const APP_VERSION='23 Dec 2026 · card EMIs 2';
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;let reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!reloaded){reloaded=true;location.reload()}});
  addEventListener('load',()=>navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(r=>{r.update();setInterval(()=>r.update(),30*60e3)}).catch(e=>console.warn('sw',e)))}
document.querySelectorAll('.appVer').forEach(x=>x.textContent=APP_VERSION);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function instText(){$('#instHow').textContent=standalone()?'Roz is installed on this device. Open it from your home screen like any app.':
  isIOS?'On iPhone: open this page in Safari, tap the Share button, then "Add to Home Screen". Reminders on iPhone work only after you do this.':
  S.installEvt?'Install Roz to open it from your home screen, full screen, like a normal app.':'On Android: open the Chrome menu (⋮) and tap "Add to Home screen" or "Install app". On a computer, use the install icon in the address bar.';
  $('#installBtn2').hidden=!S.installEvt;$('#installBtn').hidden=!S.installEvt||!S.pid}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();S.installEvt=e;instText()});
addEventListener('appinstalled',()=>{S.installEvt=null;instText();toast('Roz is installed')});
const doInstall=async()=>{if(!S.installEvt)return;S.installEvt.prompt();await S.installEvt.userChoice.catch(()=>{});S.installEvt=null;instText()};
$('#installBtn').onclick=doInstall;$('#installBtn2').onclick=doInstall;
/* offline: entries wait on this phone and are saved when the internet is back */
const qKey=()=>'roz-q-'+S.uid,cKey=()=>'roz-c-'+S.uid;
const readQ=()=>{try{return JSON.parse(localStorage.getItem(qKey())||'[]')}catch(_){return[]}};
const netErr=e=>e instanceof TypeError||/fetch|network|load failed|offline/i.test(String(e?.message||e));
function queueAdd(ym,patch){const q=readQ();q.push({ym,patch});localStorage.setItem(qKey(),JSON.stringify(q));offState()}
function applyLocal(ym,patch){const m=S.months[ym]||(S.months[ym]={ym,tx:{},meals:{},runs:{},steps:{},water:{}});
  for(const[k,o]of Object.entries(patch))for(const[id,v]of Object.entries(o)){m[k]=m[k]||{};if(v===null)delete m[k][id];else m[k][id]=v}}
let flushing=false;
async function flushQueue(){if(flushing||!S.uid||!navigator.onLine)return;let q=readQ();if(!q.length)return;flushing=true;let n=0;
  try{while(q.length){await writePatch(q[0].ym,q[0].patch);q.shift();n++;localStorage.setItem(qKey(),JSON.stringify(q))}}
  catch(e){console.warn('sync later',e)}finally{flushing=false;offState()}
  if(n){toast(n===1?'1 offline entry saved':n+' offline entries saved');[...S.loaded].forEach(load)}}
function offState(){const q=S.uid?readQ().length:0;$('#offChip').hidden=navigator.onLine&&!q;$('#offChip').textContent=navigator.onLine?q+' waiting to save':'Offline'+(q?' · '+q+' waiting':'')}
addEventListener('online',()=>{offState();flushQueue()});addEventListener('offline',offState);
function saveCache(){if(!S.uid)return;try{const keep=[ymOf(today()),prevYm(ymOf(today())),prevYm(prevYm(ymOf(today())))];
  localStorage.setItem(cKey(),JSON.stringify({prof:S.prof,months:Object.fromEntries(keep.filter(k=>S.months[k]).map(k=>[k,S.months[k]])),inv:S.inv||[]}))}catch(_){}}
function readCache(){try{return JSON.parse(localStorage.getItem(cKey())||'null')}catch(_){return null}}
/* reminders */
const b64u=s=>{const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))};
$('#remHour').innerHTML=[...Array(24)].map((_,h)=>`<option value="${h}">${(h%12||12)}:00 ${h<12?'AM':'PM'}</option>`).join('');$('#remHour').value='21';
async function remState(){const ok='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
  if(!ok){$('#remOn').disabled=true;$('#remMsg').textContent=isIOS&&!standalone()?'Install Roz on your home screen first.':'This browser cannot show reminders.';return}
  if(!S.cfg?.vapidPublicKey){$('#remOn').disabled=true;$('#remMsg').textContent='Reminders are not set up yet (your admin needs to add the keys).';return}
  $('#remOn').disabled=false;const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();$('#remOn').checked=!!sub;
  if(sub){const{data}=await S.sb.from('push_subs').select('hour').eq('endpoint',sub.endpoint).maybeSingle();if(data)$('#remHour').value=String(data.hour);else $('#remOn').checked=false}
  $('#remMsg').textContent=''}
async function remSave(){const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
  if(!$('#remOn').checked){if(sub){await S.sb.from('push_subs').delete().eq('endpoint',sub.endpoint);await sub.unsubscribe().catch(()=>{})}$('#remMsg').textContent='Reminders off.';return}
  if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted'){$('#remOn').checked=false;$('#remMsg').textContent='Allow notifications for Roz in your phone settings first.';return}
  try{if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(S.cfg.vapidPublicKey)});
    const j=sub.toJSON();const{error}=await S.sb.from('push_subs').upsert({endpoint:j.endpoint,user_id:S.uid,p256dh:j.keys.p256dh,auth:j.keys.auth,hour:+$('#remHour').value});if(error)throw error;
    $('#remMsg').textContent='Reminder set for '+$('#remHour').selectedOptions[0].text+'.'}
  catch(e){console.warn(e);$('#remOn').checked=false;$('#remMsg').textContent='Could not turn reminders on here.'}}
$('#remOn').addEventListener('change',remSave);$('#remHour').addEventListener('change',()=>{if($('#remOn').checked)remSave()});
$('#remTest').onclick=async()=>{$('#remMsg').textContent='Sending…';try{const r=await api('/api/notify',{});$('#remMsg').textContent=r.sent?'Sent. Check your notifications.':'Nothing was sent.'}catch(e){$('#remMsg').textContent=e.message}};
/* admin: make VAPID keys in this browser */
$('#vapidGo').onclick=async()=>{try{const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']);
  const u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const pub=u(await crypto.subtle.exportKey('raw',k.publicKey)),priv=(await crypto.subtle.exportKey('jwk',k.privateKey)).d;
  const rows=[['VAPID_PUBLIC_KEY',pub],['VAPID_PRIVATE_KEY',priv],['VAPID_SUBJECT','mailto:'+(S.email||'admin@example.com')]];
  $('#vapidOut').innerHTML=rows.map(([n,v],i)=>`<div class="row"><div><b>${n}</b><small style="word-break:break-all">${esc(v)}</small></div><span></span><button type="button" class="ghost sm" data-cp="${i}">Copy</button></div>`).join('');
  $('#vapidOut').onclick=e=>{const b=e.target.closest('[data-cp]');if(!b)return;navigator.clipboard.writeText(rows[+b.dataset.cp][1]).then(()=>toast('Copied '+rows[+b.dataset.cp][0]))}}
  catch(e){toast('This browser cannot make keys. Try Chrome on a computer.')}};
function vapidState(){$('#vapidState').textContent=S.cfg?.vapidPublicKey?'Reminders are set up on this site.':'Reminders are not set up yet.'}

/* ---------- extras: bills, goals, family (loaded once per sign-in) ---------- */
S.rec=[];S.goals=[];S.hh={list:[],members:[],totals:[]};
const recRow=r=>({id:r.id,name:r.name,amt:+r.amount,type:r.type,cat:r.category,every:r.every,due:r.next_due,auto:r.auto_log,remind:r.remind,active:r.active});
async function loadExtras(){
  const ym=ymOf(today());
  const[a,b,c,d,e]=await Promise.all([S.sb.from('recurring').select('*').order('next_due'),S.sb.from('money_goals').select('*').order('created_at'),
    S.sb.from('households').select('*'),S.sb.from('household_members').select('*'),S.sb.from('household_totals').select('*').eq('month',ym)].map(q=>q.then(r=>r,err=>({error:err}))));
  if(!a.error)S.rec=(a.data||[]).map(recRow);if(!b.error)S.goals=b.data||[];
  if(!c.error)S.hh={list:c.data||[],members:d.data||[],totals:e.data||[]};
  render();runDue()}
function afterLoad(ym){if(ym===ymOf(today())){runDue();shareTotals(ym)}}
const addDays=(d,n)=>dstr(new Date(new Date(d+'T00:00:00').getTime()+n*864e5));
function advance(d,every){if(every==='week')return addDays(d,7);const[y,m,dd]=d.split('-').map(Number);
  if(every==='year')return`${y+1}-${pad(m)}-${pad(Math.min(dd,new Date(y+1,m,0).getDate()))}`;
  const ny=m===12?y+1:y,nm=m===12?1:m+1;return`${ny}-${pad(nm)}-${pad(Math.min(dd,new Date(ny,nm,0).getDate()))}`}
let dueBusy=false;
async function runDue(){
  if(dueBusy||!S.uid||!navigator.onLine||S.dueDay===today()||!S.loaded.has(ymOf(today())))return;dueBusy=true;S.dueDay=today();let bills=0,sips=0;
  try{
    for(const r of S.rec.filter(r=>r.active&&r.auto&&r.due<=today())){
      let due=r.due;const dates=[];while(due<=today()&&dates.length<12){dates.push(due);due=advance(due,r.every)}
      const{data,error}=await S.sb.from('recurring').update({next_due:due}).eq('id',r.id).eq('next_due',r.due).select();
      if(error||!data?.length)continue;r.due=due;
      for(const d of dates){await writePatch(ymOf(d),{tx:{[newId()]:{t:r.type,amt:r.amt,app:r.name,cat:r.cat,mode:'',d,note:'Added by itself ('+(r.every==='month'?'monthly':r.every==='week'?'weekly':'yearly')+')',ts:new Date().toISOString(),pot:r.type==='sav'?'savings':'spend',srcNote:''}}});bills++}}
    for(const h of (S.inv||[]).filter(h=>h.sip>0&&h.sipNext&&h.sipNext<=today())){
      let due=h.sipNext;const dates=[];while(due<=today()&&dates.length<12){dates.push(due);due=advance(due,'month')}
      const add=h.sip*dates.length,units=h.price?Math.round((h.units+add/h.price)*10000)/10000:h.units,flows=[...(h.flows||[]),...dates.map(d=>({d,amt:h.sip}))];
      const{data,error}=await S.sb.from('investments').update({sip_next:due,invested:h.invested+add,units,flows}).eq('id',h.id).eq('sip_next',h.sipNext).select();
      if(error||!data?.length)continue;Object.assign(h,invRow(data[0]));
      for(const d of dates){await writePatch(ymOf(d),{tx:{[newId()]:{t:'sav',amt:h.sip,app:'SIP: '+h.name,cat:h.kind==='mf'?'sip':h.kind==='stock'?'stocks':h.kind==='gold'?'gold':'other_sav',mode:'',d,note:'Added by itself',ts:new Date().toISOString(),pot:'savings',srcNote:''}}});sips++}}
    if(bills||sips){toast(`Added by itself: ${[bills?bills+' bill'+(bills>1?'s':''):'',sips?sips+' SIP'+(sips>1?'s':''):''].filter(Boolean).join(' and ')}`);[...S.loaded].forEach(load);snapDay()}
  }catch(e){console.warn('due',e);S.dueDay=null}finally{dueBusy=false}}
/* bills UI */
const daysTo=d=>Math.round((new Date(d+'T00:00:00')-new Date(today()+'T00:00:00'))/864e5);
const whenTxt=d=>{const n=daysTo(d);return n<0?(-n)+' day'+(n<-1?'s':'')+' late':n===0?'today':n===1?'tomorrow':'in '+n+' days'};
const perMonth=r=>r.every==='week'?r.amt*52/12:r.every==='year'?r.amt/12:r.amt;
$('#bCat').innerHTML=CATS.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');$('#bCat').value='bills';$('#bDue').value=today();
$('#bName').addEventListener('input',()=>{const c=APPCAT[$('#bName').value.trim().toLowerCase()];if(c)$('#bCat').value=c});
function rBills(){const act=S.rec.filter(r=>r.type==='exp');
  $('#bTot').textContent=act.length?`Your repeating costs come to about ${inr(act.filter(r=>r.active).reduce((a,r)=>a+perMonth(r),0))} a month.`:'Add rent, recharges, EMIs and subscriptions once. Roz adds them to your spending on the due date and reminds you.';
  $('#bList').innerHTML=act.map(r=>`<div class="row"><div>${esc(r.name)}<small>${esc(catName(r.cat))} · every ${r.every} · ${r.active?'next '+esc(nice(r.due))+' ('+whenTxt(r.due)+')':'paused'}${r.auto?' · adds by itself':''}</small></div><span class="amt exp">${inr(r.amt)}</span>
    <span>${r.active&&!r.auto?`<button class="x sm" data-bpay="${esc(r.id)}">Paid</button>`:''}<button class="x sm" data-bedit="${esc(r.id)}">Edit</button><button class="x sm" data-bpause="${esc(r.id)}">${r.active?'Pause':'Resume'}</button><button class="x sm" data-bdel="${esc(r.id)}" aria-label="Delete">✕</button></span></div>`).join('')}
function rDue(){const soon=S.rec.filter(r=>r.active&&r.type==='exp'&&daysTo(r.due)<=3&&(!r.auto||daysTo(r.due)>=0));
  const ln=(S.loans||[]).filter(l=>l.status==='active'&&l.bal>0&&l.next&&daysTo(l.next)<=3&&(l.kind==='card'||!l.auto||daysTo(l.next)>=0));
  $('#dueBar').innerHTML=(soon.length?`<div class="due"><b>Bills due</b>${soon.map(r=>`<span>${esc(r.name)} ${inr(r.amt)} · ${whenTxt(r.due)}</span>`).join('')}<a href="#money" class="sp" style="text-align:right">See bills</a></div>`:'')
    +(ln.length?`<div class="due"><b>Loans due</b>${ln.map(l=>`<span>${esc(l.name)} ${inr(l.kind==='card'?l.bal:l.emi)} · ${whenTxt(l.next)}</span>`).join('')}<a href="#loans" class="sp" style="text-align:right">See loans</a></div>`:'')}
function resetBill(){S.billEdit=null;$('#bName').value='';$('#bAmt').value='';$('#bCat').value='bills';$('#bEvery').value='month';$('#bDue').value=today();$('#bAuto').checked=true;$('#bRem').checked=true;$('#bFormTitle').textContent='Add a repeating bill';$('#bCancel').hidden=true;$('#bMsg').textContent=''}
$('#bCancel').onclick=resetBill;
$('#bForm').addEventListener('submit',async e=>{e.preventDefault();
  const row={name:$('#bName').value.trim().slice(0,80),amount:Math.round((+$('#bAmt').value||0)*100)/100,type:'exp',category:$('#bCat').value,every:$('#bEvery').value,next_due:$('#bDue').value||today(),auto_log:$('#bAuto').checked,remind:$('#bRem').checked};
  if(!row.name||!(row.amount>0)){$('#bMsg').textContent='Add a name and an amount.';return}
  const q=S.billEdit?S.sb.from('recurring').update(row).eq('id',S.billEdit).select().single():S.sb.from('recurring').insert({...row,user_id:S.uid}).select().single();
  const{data,error}=await q;if(error){failed(error);return}
  const r=recRow(data),i=S.rec.findIndex(x=>x.id===r.id);if(i>=0)S.rec[i]=r;else S.rec.push(r);S.rec.sort((a,b)=>a.due<b.due?-1:1);
  toast(S.billEdit?'Bill updated':'Bill added');resetBill();S.dueDay=null;render();runDue()});
$('#bList').addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;const id=t.dataset.bpay||t.dataset.bedit||t.dataset.bpause||t.dataset.bdel,r=S.rec.find(x=>x.id===id);if(!r)return;
  if(t.dataset.bedit){S.billEdit=r.id;$('#bName').value=r.name;$('#bAmt').value=r.amt;$('#bCat').value=r.cat;$('#bEvery').value=r.every;$('#bDue').value=r.due;$('#bAuto').checked=r.auto;$('#bRem').checked=r.remind;$('#bFormTitle').textContent='Edit bill';$('#bCancel').hidden=false;$('#bForm').scrollIntoView({behavior:'smooth',block:'center'});return}
  if(t.dataset.bpause){const{error}=await S.sb.from('recurring').update({active:!r.active}).eq('id',r.id);if(error){failed(error);return}r.active=!r.active;render();return}
  if(t.dataset.bdel){const ok=await ask('Delete this bill?',`${r.name} will stop repeating. Entries already added stay.`,[{value:'yes',label:'Delete it'},{value:'no',label:'Keep it'}]);if(!ok||ok.pot!=='yes')return;
    const{error}=await S.sb.from('recurring').delete().eq('id',r.id);if(error){failed(error);return}S.rec=S.rec.filter(x=>x.id!==r.id);render();return}
  if(t.dataset.bpay){const d=today(),nd=advance(r.due,r.every);const{error}=await S.sb.from('recurring').update({next_due:nd}).eq('id',r.id);if(error){failed(error);return}r.due=nd;
    await put(ymOf(d),{tx:{[newId()]:{t:'exp',amt:r.amt,app:r.name,cat:r.cat,mode:'',d,note:'Bill paid',ts:new Date().toISOString(),pot:'spend',srcNote:''}}});toast(`${r.name} ${inr(r.amt)} added to today's spending`)}});
/* category limits */
const catSpent=(ym,cat)=>sum(list(ym,'tx').filter(t=>t.t==='exp'&&t.cat===cat));
function limitWarn(ym,cat,before){const lim=+(G().catBudgets||{})[cat];if(!lim)return false;const after=catSpent(ym,cat),name=catName(cat);
  if(after>lim&&before<=lim){toast(`${name} is over your ${inr(lim)} limit by ${inr(after-lim)}`);return true}
  if(after>=lim*0.8&&before<lim*0.8){toast(`${name} has used ${Math.round(after/lim*100)}% of your ${inr(lim)} limit`);return true}return false}
function fillBudgets(){const cb=G().catBudgets||{};$('#cbList').innerHTML=CATS.map(c=>`<label style="display:grid;grid-template-columns:minmax(0,1fr) 130px;align-items:center;gap:8px">${esc(c.name)}<input type="number" min="0" step="1" inputmode="numeric" data-cb="${c.id}" value="${cb[c.id]||''}" placeholder="No limit"></label>`).join('')}
$('#cbForm').addEventListener('submit',async e=>{e.preventDefault();const cb={};document.querySelectorAll('[data-cb]').forEach(i=>{if(+i.value>0)cb[i.dataset.cb]=+i.value});
  const goals={...(S.prof.goals||{}),catBudgets:cb};const{error}=await S.sb.from('profiles').update({goals}).eq('id',S.uid);if(error){failed(error);return}S.prof.goals=goals;$('#cbMsg').textContent='Saved.';toast('Limits saved');render()});
function rLimits(){const ym=$('#mMonth').value||ymOf(today()),cb=G().catBudgets||{},ids=Object.keys(cb).filter(k=>cb[k]>0);
  $('#cbBars').innerHTML=ids.length?ids.map(id=>{const sp=catSpent(ym,id),lim=cb[id],pc=sp/lim*100,col=pc>=100?'var(--red)':pc>=80?'var(--yel)':'var(--ok)';
    return`<div class="lim"><span>${esc(catName(id))}</span><b style="color:${col}">${inr(sp)} / ${inr(lim)}</b><div class="bar"><i style="width:${Math.min(100,pc).toFixed(1)}%;background:${col}"></i></div><small class="note" style="grid-column:1/-1">${pc>=100?inr(sp-lim)+' over':inr(lim-sp)+' left · '+Math.round(pc)+'% used'}</small></div>`}).join(''):'<p class="note">No limits yet. For example, set ₹3,000 a month for food delivery in your Profile tab.</p>'}
/* water */
const waterOn=d=>+((S.months[ymOf(d)]||{}).water||{})[d.slice(8)]||0;
function rWater(){const d=$('#wDate').value||today(),w=waterOn(d),g=G().water||2500;$('#wNow').textContent=num(w)+' ml';$('#wGoal').textContent=' of '+num(g)+' ml'+(w>=g?' · goal reached':'');$('#wBar').style.width=Math.min(100,w/g*100)+'%'}
document.querySelector('section[data-v="move"]').addEventListener('click',async e=>{const b=e.target.closest('[data-w]');if(!b)return;const d=$('#wDate').value||today(),n=Math.max(0,waterOn(d)+(+b.dataset.w));
  try{await put(ymOf(d),{water:{[d.slice(8)]:n}});rWater()}catch(_){}});
$('#wDate').addEventListener('input',()=>{want([ymOf($('#wDate').value||today())]);rWater()});
/* health trends */
function weekStarts(n){const t=new Date(today()+'T00:00:00'),day=(t.getDay()+6)%7,mon=new Date(t-day*864e5);return[...Array(n)].map((_,i)=>dstr(new Date(mon-(n-1-i)*7*864e5)))}
function rTrends(){if(S.view!=='reports')return;const g=G(),ws=weekStarts(8);
  const wk=ws.map(w=>{const days=[...Array(7)].map((_,i)=>addDays(w,i)).filter(d=>d<=today());const ms=days.map(mealsOn),kc=ms.filter(x=>x.length).map(x=>x.reduce((a,m)=>a+(+m.kcal||0),0)),pr=ms.filter(x=>x.length).map(x=>x.reduce((a,m)=>a+(+m.p||0),0)),st=days.map(stepsOn).filter(n=>n>0),wa=days.map(waterOn).filter(n=>n>0);
    const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;return{w,kc:avg(kc),pr:avg(pr),st:avg(st),wa:avg(wa)}});
  const card=(title,k,goal,unit,mode)=>{const vals=wk.map(x=>x[k]),mx=Math.max(goal||0,...vals.filter(v=>v!=null),1)*1.1;
    const hit=v=>v==null?'var(--line)':mode==='near'?(Math.abs(v-goal)<=goal*0.1?'var(--ok)':'var(--red)'):(v>=goal?'var(--ok)':v>=goal*0.8?'#a8c4a0':'var(--red)');
    const vs=vals.filter(v=>v!=null),last=vals[vals.length-1],prev=vals[vals.length-2];
    return`<div class="gcard"><div class="flex"><b style="font-family:Manrope,sans-serif">${title}</b><span class="sp"></span><span class="note">goal ${num(goal)}${unit}</span></div>
     <div style="display:flex;align-items:flex-end;gap:4px;height:90px;margin:10px 0 4px;position:relative">${goal?`<i style="position:absolute;left:0;right:0;bottom:${goal/mx*100}%;border-top:1px dashed var(--mut)"></i>`:''}${vals.map((v,i)=>`<i title="Week of ${nice(ws[i])}: ${v==null?'no data':num(v)+unit}" style="flex:1;height:${v==null?2:Math.max(3,v/mx*100)}%;background:${hit(v)};border-radius:4px 4px 0 0"></i>`).join('')}</div>
     <p class="note" style="margin:0">${vs.length?`Average ${num(vs.reduce((a,b)=>a+b,0)/vs.length)}${unit}.${last!=null&&prev!=null?` This week ${last>=prev?'up':'down'} ${num(Math.abs(last-prev))}${unit} from last week.`:''}`:'No data yet.'}</p></div>`};
  $('#htOut').innerHTML=card('Calories','kc',g.kcal,' kcal','near')+card('Protein','pr',g.prot,' g','min')+card('Steps','st',g.steps,'','min')+card('Water','wa',g.water||2500,' ml','min')}
/* family budget: members share only monthly totals */
const myJoined=()=>S.hh.members.filter(m=>m.user_id===S.uid&&m.status==='joined').map(m=>m.household_id);
async function shareTotals(ym){const hs=myJoined();if(!hs.length)return;const tx=list(ym,'tx').filter(t=>t.t==='exp'),by={};tx.forEach(t=>by[t.cat]=(by[t.cat]||0)+t.amt);
  const spent=Math.round(sum(tx)*100)/100,key=ym+':'+spent+':'+JSON.stringify(by);if(S.lastShare===key)return;S.lastShare=key;
  for(const h of hs){const{error}=await S.sb.from('household_totals').upsert({household_id:h,user_id:S.uid,month:ym,spent,by_cat:by,updated_at:new Date().toISOString()});if(error){console.warn(error);S.lastShare=null;return}
    const i=S.hh.totals.findIndex(t=>t.household_id===h&&t.user_id===S.uid&&t.month===ym),row={household_id:h,user_id:S.uid,month:ym,spent,by_cat:by};if(i>=0)S.hh.totals[i]=row;else S.hh.totals.push(row)}
  rFamily()}
function rFamily(){const me=S.uid,inv=S.hh.members.filter(m=>m.user_id===me&&m.status==='invited'),joined=myJoined(),ym=ymOf(today());let h='';
  h+=inv.map(m=>{const hh=S.hh.list.find(x=>x.id===m.household_id);return`<div class="due"><b>You are invited to ${esc(hh?.name||'a family budget')}</b><span class="note">Only your monthly total and category totals will be shared. Your entries stay private.</span><button type="button" data-fjoin="${esc(m.household_id)}">Join</button><button type="button" class="ghost" data-fno="${esc(m.household_id)}">No thanks</button></div>`}).join('');
  for(const id of joined){const hh=S.hh.list.find(x=>x.id===id);if(!hh)continue;const owner=hh.owner===me,mem=S.hh.members.filter(m=>m.household_id===id),tot=S.hh.totals.filter(t=>t.household_id===id&&t.month===ym);
    const spent=tot.reduce((a,t)=>a+(+t.spent||0),0),by={};tot.forEach(t=>Object.entries(t.by_cat||{}).forEach(([k,v])=>by[k]=(by[k]||0)+(+v||0)));
    const pc=hh.budget?spent/hh.budget*100:0,col=pc>=100?'var(--red)':pc>=80?'var(--yel)':'var(--ok)';
    h+=`<div class="flex"><h3 style="margin:0">${esc(hh.name)}</h3><span class="sp"></span>${owner?`<button type="button" class="ghost sm" data-fdel="${esc(id)}">Delete</button>`:`<button type="button" class="ghost sm" data-fleave="${esc(id)}">Leave</button>`}</div>
     <div class="lim" style="margin-top:8px"><span>Spent together in ${esc(mName(ym))}</span><b style="color:${col}">${inr(spent)}${hh.budget?' / '+inr(hh.budget):''}</b>${hh.budget?`<div class="bar"><i style="width:${Math.min(100,pc).toFixed(1)}%;background:${col}"></i></div>`:''}</div>
     ${owner?`<form class="flex" data-fbud="${esc(id)}" style="margin:6px 0 12px"><label style="width:auto">Monthly family budget ₹<input type="number" min="0" step="1" value="${+hh.budget||''}" style="width:140px"></label><button type="submit" class="ghost sm">Save</button></form>`:''}
     <div class="grid"><div><p class="lbl">By person</p>${mem.map(m=>{const t=tot.find(x=>x.user_id===m.user_id);return`<div class="row"><div>${esc(m.name||'Member')}${m.user_id===me?' (you)':''}<small>${m.status==='invited'?'invited, not joined yet':''}</small></div><span class="amt">${m.status==='joined'?inr(t?.spent||0):''}</span><span>${owner&&m.user_id!==me?`<button class="x sm" data-frm="${esc(id)}|${esc(m.user_id)}" aria-label="Remove">✕</button>`:''}</span></div>`}).join('')}</div>
     <div><p class="lbl">By category</p>${hbars(Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>[catName(k),v]))}</div></div>
     ${owner?`<form class="flex" data-finv="${esc(id)}" style="margin-top:12px"><input type="email" placeholder="Their Roz login email" required style="flex:1"><button type="submit">Invite</button></form><p class="note">They must already have a Roz login. Each person shares only totals, never their entries.</p>`:''}`}
  if(!joined.length)h+=`<p class="note">Plan money together with family. Everyone keeps their own private entries; only each person's monthly total and category totals are shared with the group.</p>
    <form class="flex" id="famNew"><input id="famName" maxlength="60" placeholder="Name, e.g. Sharma home" style="flex:1"><input id="famBud" type="number" min="0" step="1" placeholder="Monthly budget ₹" style="width:170px"><button type="submit">Start a family budget</button></form>`;
  $('#famOut').innerHTML=h}
$('#famOut').addEventListener('submit',async e=>{e.preventDefault();const f=e.target;
  if(f.id==='famNew'){const name=$('#famName').value.trim().slice(0,60)||'Our home',budget=Math.max(0,+$('#famBud').value||0);
    const{data,error}=await S.sb.from('households').insert({name,budget,owner:S.uid}).select().single();if(error){failed(error);return}
    const m={household_id:data.id,user_id:S.uid,name:S.prof.name||S.email,status:'joined'};const r=await S.sb.from('household_members').insert(m);if(r.error){failed(r.error);return}
    S.hh.list.push(data);S.hh.members.push(m);S.lastShare=null;shareTotals(ymOf(today()));toast('Family budget started. Invite people by their Roz email.');rFamily();return}
  if(f.dataset.fbud){const v=Math.max(0,+f.querySelector('input').value||0);const{error}=await S.sb.from('households').update({budget:v}).eq('id',f.dataset.fbud);if(error){failed(error);return}S.hh.list.find(x=>x.id===f.dataset.fbud).budget=v;toast('Family budget saved');rFamily();return}
  if(f.dataset.finv){const email=f.querySelector('input').value.trim();const{data,error}=await S.sb.rpc('invite_to_household',{hh:f.dataset.finv,invite_email:email});if(error){failed(error);return}
    if(data!=='ok'){toast(data);return}toast('Invite sent. They will see it in their Money tab.');loadExtras()}});
$('#famOut').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.fjoin){const{error}=await S.sb.rpc('accept_household',{hh:b.dataset.fjoin});if(error){failed(error);return}toast('You joined the family budget');S.lastShare=null;await loadExtras();shareTotals(ymOf(today()))}
  else if(b.dataset.fno||b.dataset.fleave){const id=b.dataset.fno||b.dataset.fleave;await S.sb.from('household_totals').delete().eq('household_id',id).eq('user_id',S.uid);const{error}=await S.sb.from('household_members').delete().eq('household_id',id).eq('user_id',S.uid);if(error){failed(error);return}toast(b.dataset.fno?'Invite declined':'You left the family budget');loadExtras()}
  else if(b.dataset.frm){const[id,u]=b.dataset.frm.split('|');const{error}=await S.sb.from('household_members').delete().eq('household_id',id).eq('user_id',u);if(error){failed(error);return}toast('Removed');loadExtras()}
  else if(b.dataset.fdel){const ok=await ask('Delete this family budget?','Everyone will leave it and the shared totals are removed. Each person keeps their own entries.',[{value:'yes',label:'Delete it'},{value:'no',label:'Keep it'}]);if(!ok||ok.pot!=='yes')return;
    const{error}=await S.sb.from('households').delete().eq('id',b.dataset.fdel);if(error){failed(error);return}toast('Family budget deleted');loadExtras()}});

/* SIP dates, XIRR and money goals */
function nextSip(day){const t=today(),[y,m]=t.split('-').map(Number),cand=`${y}-${pad(m)}-${pad(day)}`;if(cand>t)return cand;const ny=m===12?y+1:y,nm=m===12?1:m+1;return`${ny}-${pad(nm)}-${pad(day)}`}
function hFlows(h){const f=(h.flows&&h.flows.length?h.flows:[{d:h.d||today(),amt:h.invested}]).filter(x=>x.amt>0).map(x=>({d:x.d,v:-x.amt}));if(!f.length)return[];return[...f,{d:today(),v:hValue(h)}]}
function xirr(fl){fl=fl.filter(f=>f.d&&isFinite(f.v)&&f.v!==0);if(fl.length<2)return null;const t0=Math.min(...fl.map(f=>Date.parse(f.d)));
  if((Date.parse(today())-t0)/864e5<30)return null;const yr=fl.map(f=>(Date.parse(f.d)-t0)/(365*864e5));
  const npv=r=>fl.reduce((a,f,i)=>a+f.v/Math.pow(1+r,yr[i]),0);let lo=-0.99,hi=10,flo=npv(lo),fhi=npv(hi);if(flo*fhi>0)return null;
  for(let i=0;i<200;i++){const mid=(lo+hi)/2,fm=npv(mid);if(Math.abs(fm)<0.01)return mid;if(flo*fm<0){hi=mid;fhi=fm}else{lo=mid;flo=fm}}return(lo+hi)/2}
function goalValue(g){return(+g.saved||0)+S.inv.filter(h=>h.goal===g.id).reduce((a,h)=>a+hValue(h),0)}
function rGoals(){$('#iGoal').innerHTML='<option value="">No goal</option>'+S.goals.map(g=>`<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');if(S.invEdit){const h=S.inv.find(x=>x.id===S.invEdit);if(h)$('#iGoal').value=h.goal||''}
  $('#gList').innerHTML=S.goals.length?S.goals.map(g=>{const have=goalValue(g),tgt=+g.target||0,pc=tgt?Math.min(100,have/tgt*100):0,months=g.by_date?Math.max(1,Math.round(daysTo(g.by_date)/30.4)):null,r=0.01;
    const need=months?Math.max(0,(tgt-have*Math.pow(1+r,months))*r/(Math.pow(1+r,months)-1)):null,linked=S.inv.filter(h=>h.goal===g.id).map(h=>h.name);
    return`<div class="lim"><span><b>${esc(g.name)}</b>${g.by_date?' · by '+esc(nice(g.by_date))+' '+g.by_date.slice(0,4):''}</span><b>${inr(have)} / ${inr(tgt)}</b><div class="bar"><i style="width:${pc.toFixed(1)}%;background:var(--teal)"></i></div>
     <small class="note" style="grid-column:1/-1">${have>=tgt?'Goal reached. Well done!':need!=null?(daysTo(g.by_date)<0?'The date has passed. ':'')+`Put in about ${inr(need)} a month to get there (at about 12% a year).`:inr(tgt-have)+' to go.'}${linked.length?' Counting: '+esc(linked.join(', '))+'.':''}
     <button class="x sm" data-gedit="${esc(g.id)}">Edit</button><button class="x sm" data-gdel="${esc(g.id)}" aria-label="Delete">✕</button></small></div>`}).join(''):'<p class="note">Set a goal like "Trip fund ₹50,000 by June". Roz shows how close you are and how much to put in each month.</p>'}
function resetGoalForm(){S.goalEdit=null;['#mgName','#mgTarget','#mgBy','#mgSaved'].forEach(x=>$(x).value='');$('#mgSave').textContent='Add goal';$('#mgCancel').hidden=true}
$('#mgCancel').onclick=resetGoalForm;
$('#mgForm').addEventListener('submit',async e=>{e.preventDefault();const row={name:$('#mgName').value.trim().slice(0,80),target:Math.max(0,+$('#mgTarget').value||0),by_date:$('#mgBy').value||null,saved:Math.max(0,+$('#mgSaved').value||0)};
  const q=S.goalEdit?S.sb.from('money_goals').update(row).eq('id',S.goalEdit).select().single():S.sb.from('money_goals').insert({...row,user_id:S.uid}).select().single();
  const{data,error}=await q;if(error){failed(error);return}const i=S.goals.findIndex(g=>g.id===data.id);if(i>=0)S.goals[i]=data;else S.goals.push(data);toast(S.goalEdit?'Goal updated':'Goal added');resetGoalForm();rInvest()});
$('#gList').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const g=S.goals.find(x=>x.id===(b.dataset.gedit||b.dataset.gdel));if(!g)return;
  if(b.dataset.gedit){S.goalEdit=g.id;$('#mgName').value=g.name;$('#mgTarget').value=g.target;$('#mgBy').value=g.by_date||'';$('#mgSaved').value=+g.saved||'';$('#mgSave').textContent='Save goal';$('#mgCancel').hidden=false;$('#mgForm').scrollIntoView({behavior:'smooth',block:'center'});return}
  const ok=await ask('Delete this goal?',`${g.name} will be removed. Linked investments stay.`,[{value:'yes',label:'Delete it'},{value:'no',label:'Keep it'}]);if(!ok||ok.pot!=='yes')return;
  const{error}=await S.sb.from('money_goals').delete().eq('id',g.id);if(error){failed(error);return}S.goals=S.goals.filter(x=>x.id!==g.id);S.inv.forEach(h=>{if(h.goal===g.id)h.goal=''});rInvest()});
/* ---------- coach and Ask Roz ---------- */
function digest(){const g=G(),t=today(),ym=ymOf(t),P=pots(ym),ws=weekStarts(8);
  const weeks=ws.map(w=>{const days=[...Array(7)].map((_,i)=>addDays(w,i)).filter(d=>d<=t),tx=days.flatMap(txOn).filter(x=>x.t==='exp'),by={},apps={};tx.forEach(x=>{by[catName(x.cat)]=(by[catName(x.cat)]||0)+x.amt;if(x.app)apps[x.app]=(apps[x.app]||0)+x.amt});
    const ms=days.map(mealsOn).filter(x=>x.length),st=days.map(stepsOn).filter(n=>n>0),wa=days.map(waterOn).filter(n=>n>0),avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):null;
    return{week_starting:w,spent:Math.round(sum(tx)),by_category:by,top_apps:Object.fromEntries(Object.entries(apps).sort((a,b)=>b[1]-a[1]).slice(0,6)),earned:Math.round(sum(days.flatMap(txOn).filter(x=>x.t==='inc'))),
      avg_kcal:avg(ms.map(x=>x.reduce((a,m)=>a+(+m.kcal||0),0))),avg_protein_g:avg(ms.map(x=>x.reduce((a,m)=>a+(+m.p||0),0))),days_food_logged:ms.length,avg_steps:avg(st),avg_water_ml:avg(wa)}});
  const months=[prevYm(prevYm(ym)),prevYm(ym),ym].filter(k=>S.months[k]).map(k=>{const tx=list(k,'tx'),by={},apps={};tx.filter(x=>x.t==='exp').forEach(x=>{by[catName(x.cat)]=(by[catName(x.cat)]||0)+x.amt;if(x.app)apps[x.app]=(apps[x.app]||0)+x.amt});
    return{month:k,spent:Math.round(sum(tx.filter(x=>x.t==='exp'))),earned:Math.round(sum(tx.filter(x=>x.t==='inc'))),saved_entries:Math.round(sum(tx.filter(x=>x.t==='sav'))),by_category:by,by_app:Object.fromEntries(Object.entries(apps).sort((a,b)=>b[1]-a[1]).slice(0,12))}});
  const it=invTotals();
  return{today:t,name:S.prof.name||'',goals:{monthly_budget:g.budget,monthly_saving:g.save,daily_kcal:g.kcal,daily_protein_g:g.prot,daily_steps:g.steps,daily_water_ml:g.water},category_limits:Object.fromEntries(Object.entries(g.catBudgets||{}).map(([k,v])=>[catName(k),v])),
    this_month_plan:P.plan?{income:P.plan.income,save_goal:P.plan.save,spending_money:P.spendTotal,spending_left:Math.round(P.spendLeft),savings_now:Math.round(P.savLeft),spent:Math.round(P.spent)}:null,
    weeks,months,bills:S.rec.filter(r=>r.active).map(r=>({name:r.name,amount:r.amt,every:r.every,next_due:r.due})),
    investments:{invested:Math.round(it.invested),value:Math.round(it.value),holdings:S.inv.map(h=>({name:h.name,type:IKIND[h.kind],invested:Math.round(h.invested),value:Math.round(hValue(h))}))},money_goals:S.goals.map(x=>({name:x.name,target:+x.target,by:x.by_date,have:Math.round(goalValue(x))}))}}
const weekKey=()=>'roz-coach-'+S.uid+'-'+weekStarts(1)[0];
function showCoach(r){$('#coachOut').innerHTML=`<p style="font-weight:700;margin:0 0 8px">${esc(r.headline)}</p><div class="ins">${(r.insights||[]).map(i=>`<div class="${esc(i.tone)}"><b>${esc(i.title)}</b>${esc(i.detail)}</div>`).join('')}</div>${r.tip?`<p class="note" style="margin-top:10px">Tip: ${esc(r.tip)}</p>`:''}`}
$('#coachGo').onclick=async()=>{if(!S.aiOk){toast('The AI coach needs the Anthropic key in Cloudflare.');return}
  $('#coachGo').disabled=true;$('#coachOut').innerHTML='<p class="note">Reading your last few weeks…</p>';
  try{const r=await ai('coach',{data:digest()});showCoach(r);try{localStorage.setItem(weekKey(),JSON.stringify(r))}catch(_){}}
  catch(e){$('#coachOut').innerHTML='<p class="note">Could not get your summary right now. Try again in a minute.</p>'}finally{$('#coachGo').disabled=false}};
function coachCached(){try{const r=JSON.parse(localStorage.getItem(weekKey())||'null');if(r)showCoach(r)}catch(_){}}
S.chat=[];
$('#chatForm').addEventListener('submit',async e=>{e.preventDefault();const q=$('#chatIn').value.trim();if(!q)return;if(!S.aiOk){toast('Ask Roz needs the Anthropic key in Cloudflare.');return}
  S.chat.push({q,a:null});$('#chatIn').value='';rChat();$('#chatGo').disabled=true;
  try{const r=await ai('chat',{question:q,history:S.chat.slice(-7,-1).filter(x=>x.a),data:digest()});S.chat[S.chat.length-1].a=r.answer}
  catch(_){S.chat[S.chat.length-1].a='Sorry, I could not answer right now. Try again in a minute.'}finally{$('#chatGo').disabled=false;rChat()}});
function rChat(){$('#chatLog').innerHTML=S.chat.map(c=>`<div class="q">${esc(c.q)}</div><div class="a">${c.a==null?'Thinking…':esc(c.a)}</div>`).join('');$('#chatLog').scrollTop=1e6}

/* ---------- batch 2 ---------- */
function fillTx(r){setType(['exp','inc','sav'].includes(r.type)?r.type:'exp');
  $('#tAmt').value=r.amount;if(/^\d{4}-\d\d-\d\d$/.test(r.date||''))$('#tDate').value=r.date;
  $('#tApp').value=String(r.merchant||'').slice(0,80);autoCat();
  if(listFor(S.type).some(c=>c.id===r.category))$('#tCat').value=r.category;
  if(r.mode&&[...$('#tMode').options].some(o=>o.value===r.mode))$('#tMode').value=r.mode;
  $('#tNote').value=String(r.note||'').slice(0,200)}
/* month-end forecast */
function forecast(ym){const t=today();if(ym!==ymOf(t))return null;const P=pots(ym),day=+t.slice(8),n=+lastDay(ym).slice(8),left=n-day;
  const tx=list(ym,'tx').filter(x=>x.t==='exp'),autoNames=new Set(S.rec.map(r=>r.name)),daily=sum(tx.filter(x=>!autoNames.has(x.app)))/day;
  const bills=S.rec.filter(r=>r.active&&r.type==='exp'&&r.due>t&&r.due<=lastDay(ym)).reduce((a,r)=>a+r.amt,0);
  const projSpent=P.spent+daily*left+bills;if(!P.plan){const b=G().budget;return{projSpent,daily,bills,budget:b,over:projSpent-b}}
  const spendProj=P.expSpend+daily*left+bills,runOut=P.spendLeft>0&&daily>0&&spendProj>P.spendTotal?Math.min(n,day+Math.floor(P.spendLeft/daily)):null;
  const projSaved=P.earned-projSpent;return{projSpent,daily,bills,plan:true,runOut,projSaved,goal:P.plan.save,short:P.plan.save-projSaved,spendProj,spendTotal:P.spendTotal}}
function fcText(ym){const f=forecast(ym);if(!f||+today().slice(8)<3)return null;const ml=MONTHS[+ym.slice(5)-1];
  if(!f.plan)return{ok:f.over<=0,text:f.over>0?`At this pace you'll spend about ${inr(f.projSpent)} this month, ${inr(f.over)} over your ${inr(f.budget)} budget.`:`At this pace you'll spend about ${inr(f.projSpent)} this month, within your ${inr(f.budget)} budget.`};
  if(f.short>0)return{ok:false,text:`At this pace${f.runOut?` your spending money runs out around ${f.runOut} ${ml}, and`:''} you'll miss your savings goal by about ${inr(f.short)}. Spending about ${inr(Math.max(0,f.daily-f.short/Math.max(1,+lastDay(ym).slice(8)-+today().slice(8))))} a day from now keeps you on track.`};
  if(f.runOut)return{ok:false,text:`At this pace your spending money runs out around ${f.runOut} ${ml}, and you'd spend about ${inr(f.spendProj-f.spendTotal)} more than planned. You'd still save about ${inr(f.projSaved)}, ${f.projSaved>=f.goal?'which meets':'short of'} your goal, if the extra comes from the money you didn't plan.`};
  return{ok:true,text:`On track: at this pace you'll save about ${inr(f.projSaved)} this month, ${f.projSaved>f.goal?inr(f.projSaved-f.goal)+' more than':'right at'} your goal.`}}
function fcHtml(ym){const f=fcText(ym);return f?`<div class="alert ${f.ok?'ok':''}" style="margin:12px 0 0"><b>Forecast:</b> ${esc(f.text)}</div>`:''}
function rForecast(){const f=fcText(ymOf(today()));$('#fcBar').innerHTML=f&&!f.ok?`<div class="alert"><b>Heads up:</b> ${esc(f.text)}</div>`:''}
/* life score */
function dayScore(d){const g=G(),ym=ymOf(d),P=pots(ym),n=+lastDay(ym).slice(8),bud=(P.plan?P.spendTotal:g.budget)/n,sp=sum(txOn(d).filter(t=>t.t==='exp'));
  const money=!bud?34:sp<=bud?34:34*Math.max(0,1-(sp-bud)/bud);const ms=mealsOn(d),k=ms.reduce((a,m)=>a+(+m.kcal||0),0);
  const food=!ms.length?0:33*Math.max(0,1-Math.max(0,Math.abs(k-g.kcal)-g.kcal*0.1)/g.kcal);const steps=33*Math.min(1,stepsOn(d)/(g.steps||8000));
  const logged=txOn(d).length||ms.length||stepsOn(d)||waterOn(d);return{score:logged?Math.round(money+food+steps):0,money:Math.round(money),food:Math.round(food),steps:Math.round(steps),logged}}
function rLife(){if(S.view!=='today')return;const days=[...Array(14)].map((_,i)=>addDays(today(),i-13)),sc=days.map(dayScore),t=sc[13];
  let streak=0;for(let i=13;i>=0;i--){if(sc[i].score>=70)streak++;else if(i===13)continue;else break}
  let best=0,run=0;const back=[...Array(60)].map((_,i)=>dayScore(addDays(today(),i-59)).score);back.forEach(v=>{run=v>=70?run+1:0;best=Math.max(best,run)});
  $('#lsStreak').textContent=streak?`🔥 ${streak}-day streak (70+)`:'Score 70 or more to start a streak';
  const g=G(),wk=days.slice(7),loggedDays=back.filter(v=>v>0).length,prev=prevYm(ymOf(today())),PP=S.months[prev]?.plan?pots(prev):null;
  const badges=[['📒 First week logged',loggedDays>=7],['🔥 7-day streak',best>=7],['🏆 30-day streak',best>=30],['🚶 10k steps day',back.some((_,i)=>stepsOn(addDays(today(),i-59))>=10000)],
    ['💧 Hydrated week',wk.filter(d=>waterOn(d)>=(g.water||2500)).length>=5],['🪙 Under budget week',wk.filter(d=>dayScore(d).logged).length>=3&&wk.every(d=>dayScore(d).money>=34)],
    ['🎯 Goal saver',!!(PP&&PP.saved>=PP.plan.save)],['📈 Investor',S.inv.some(isAsset)],['🧾 Bill boss',S.rec.length>=3]];
  $('#lsOut').innerHTML=`<div class="flex" style="align-items:flex-end;gap:18px;margin-top:10px"><div><span class="score" style="color:${t.score>=70?'var(--ok)':t.score>=40?'var(--yel)':'var(--red)'}">${t.score}</span><span class="note"> / 100 today</span>
    <p class="note" style="margin:4px 0 0">Money ${t.money}/34 · Food ${t.food}/33 · Steps ${t.steps}/33</p></div>
    <div style="flex:1;display:flex;align-items:flex-end;gap:4px;height:70px">${sc.map((x,i)=>`<i title="${nice(days[i])}: ${x.score}" style="flex:1;height:${Math.max(3,x.score)}%;border-radius:4px 4px 0 0;background:${x.score>=70?'var(--ok)':x.score>=40?'#d9c08c':x.score?'var(--red)':'var(--line)'}"></i>`).join('')}</div></div>
    <p class="note" style="margin:6px 0 0">Stay within your daily spending, eat close to your calorie goal and hit your steps to score 100. Last 14 days shown.</p>
    <div class="badges">${badges.map(([n,on])=>`<span class="badge ${on?'':'off'}">${n}</span>`).join('')}</div>`}
/* worth a look: unusual spends, duplicates, forgotten subscriptions */
function anomalies(){const t=today(),yms=[ymOf(t),prevYm(ymOf(t)),prevYm(prevYm(ymOf(t)))],all=yms.flatMap(k=>list(k,'tx')).filter(x=>x.t==='exp'),out=[];
  const med=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:0};
  const recent=all.filter(x=>daysTo(x.d)>=-30);
  for(const x of recent){const same=all.filter(y=>y.cat===x.cat&&y.id!==x.id).map(y=>y.amt);if(same.length>=5&&x.amt>=500&&x.amt>3*med(same))out.push({kind:'big',x,text:`${x.app||catName(x.cat)} ${inr(x.amt)} on ${nice(x.d)} is about ${Math.round(x.amt/med(same))}× your usual ${catName(x.cat).toLowerCase()} spend.`})}
  const seen=new Set();for(const x of recent){for(const y of recent){if(x.id>=y.id||!x.app||x.app!==y.app||x.amt!==y.amt)continue;if(Math.abs(daysTo(x.d)-daysTo(y.d))>1)continue;const k=x.id+y.id;if(seen.has(k))continue;seen.add(k);
    out.push({kind:'dup',x:y,text:`${x.app} ${inr(x.amt)} appears twice (${nice(x.d)} and ${nice(y.d)}). A double charge, or two real orders?`})}}
  const tracked=new Set(S.rec.map(r=>r.name.toLowerCase())),byApp={};all.filter(x=>x.app).forEach(x=>{(byApp[x.app.toLowerCase()]=byApp[x.app.toLowerCase()]||[]).push(x)});
  for(const[k,xs]of Object.entries(byApp)){if(tracked.has(k))continue;const months=new Set(xs.map(x=>ymOf(x.d)));const a0=xs[0].amt;
    if(months.size>=2&&xs.every(x=>Math.abs(x.amt-a0)<=a0*0.05)&&(xs[0].cat==='subs'||months.size>=3||xs.length===months.size))out.push({kind:'sub',x:xs[xs.length-1],text:`${xs[0].app} charges about ${inr(a0)} every month. Still using it? Track it as a bill so you never forget it.`})}
  return out.slice(0,12)}
function rAnom(){if(S.view!=='money')return;const a=anomalies();S.anom=a;
  $('#anOut').innerHTML=a.length?`<div class="ins">${a.map((x,i)=>`<div class="${x.kind==='sub'?'tip':'warn'}"><b>${x.kind==='big'?'Unusual spend':x.kind==='dup'?'Possible duplicate':'Repeating charge'}</b>${esc(x.text)} ${x.kind==='sub'?`<button type="button" class="ghost sm" data-antrack="${i}">Track as bill</button>`:`<button type="button" class="ghost sm" data-anedit="${i}">Check entry</button>`}</div>`).join('')}</div>`:'<p class="note">Nothing unusual in the last month. Roz checks for big one-off spends, double charges and subscriptions you may have forgotten.</p>'}
$('#anOut').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=S.anom[+(b.dataset.antrack??b.dataset.anedit)];if(!a)return;
  if(b.dataset.antrack!=null){resetBill();$('#bName').value=a.x.app;$('#bAmt').value=a.x.amt;$('#bCat').value=a.x.cat;$('#bDue').value=advance(a.x.d,'month');$('#bForm').scrollIntoView({behavior:'smooth',block:'center'});return}
  $('#mMonth').value=ymOf(a.x.d);$('#mQ').value=a.x.app||'';rMoney();$('#mList').scrollIntoView({behavior:'smooth',block:'center'})});
/* net worth */
function netWorth(){const cash=S.inv.filter(h=>h.kind==='cash').reduce((a,h)=>a+hValue(h),0),loans=S.inv.filter(h=>h.kind==='loan').reduce((a,h)=>a+(h.manual??h.invested),0)+loansOwed(),inv=invTotals().value;return{cash,loans,inv,total:cash+inv-loans}}
function rNet(){if(S.view!=='invest')return;const n=netWorth(),cashL=S.inv.filter(h=>h.kind==='cash'),loanL=S.inv.filter(h=>h.kind==='loan');
  const row=h=>`<div class="row"><div>${esc(h.name)}<small>${esc(h.platform||IKIND[h.kind])}</small></div><span class="amt ${h.kind==='loan'?'loss':''}">${h.kind==='loan'?'−':''}${inr(h.kind==='loan'?(h.manual??h.invested):hValue(h))}</span><span><button class="x sm" data-iedit="${esc(h.id)}">Edit</button><button class="x sm" data-idel="${esc(h.id)}" aria-label="Delete">✕</button></span></div>`;
  $('#nwTot').innerHTML=`<div class="pot"><span class="lbl">Net worth</span><b style="color:${n.total>=0?'var(--teal)':'var(--red)'}">${n.total<0?'−':''}${inr(Math.abs(n.total))}</b><span class="lbl">what you own minus what you owe</span></div>
    <div class="pot"><span class="lbl">Bank and cash</span><b>${inr(n.cash)}</b><span class="lbl">${cashL.length?cashL.length+' account'+(cashL.length>1?'s':''):'add with Bank/cash below'}</span></div>
    <div class="pot"><span class="lbl">Investments</span><b>${inr(n.inv)}</b><span class="lbl">shares, funds, gold, FDs</span></div>
    <div class="pot"><span class="lbl">Loans</span><b class="loss">${n.loans?'−'+inr(n.loans):inr(0)}</b><span class="lbl">${n.loans?'still to repay · <a href="#loans">see Loans</a>':'add them in <a href="#loans">Loans</a>'}</span></div>`;
  const pts=S.invDays.filter(x=>x.nw!=null),bym={};pts.forEach(x=>bym[x.d.slice(0,7)]=x.nw);const ms=Object.keys(bym).sort().slice(-24);
  $('#nwChart').innerHTML=(cashL.length||loanL.length?`<div class="rows">${[...cashL,...loanL].map(row).join('')}</div>`:'')+(ms.length>=2?`<p class="lbl" style="margin:12px 0 4px">Net worth by month</p><div style="display:flex;align-items:flex-end;gap:4px;height:90px">${(()=>{const mx=Math.max(...ms.map(m=>Math.abs(bym[m])),1);return ms.map(m=>`<i title="${mName(m)}: ${inr(bym[m])}" style="flex:1;height:${Math.max(3,Math.abs(bym[m])/mx*100)}%;background:${bym[m]>=0?'var(--teal)':'var(--red)'};border-radius:4px 4px 0 0"></i>`).join('')})()}</div>`:'<p class="note">Your net worth trend appears here month by month.</p>')}
document.querySelector('#nwChart').addEventListener('click',e=>{const b=e.target.closest('[data-iedit],[data-idel]');if(!b)return;const ev=new MouseEvent('click',{bubbles:true});const fake=document.createElement('span');Object.assign(fake.dataset,b.dataset);$('#iList').append(fake);fake.dispatchEvent(ev);fake.remove()});
/* portfolio check-up: Nifty 50, sectors, risk, tax */
const equity=h=>h.kind==='stock'||h.kind==='mf';
async function fillSectors(){if(S.secBusy||!S.aiOk)return;const need=S.inv.filter(h=>equity(h)&&!h.sector);if(!need.length)return;S.secBusy=true;
  try{const r=await ai('sectors',{names:need.map(h=>h.name)});for(const it of r.items||[]){const h=need.find(x=>x.name===it.name);if(!h||!it.sector)continue;h.sector=String(it.sector).slice(0,40);await S.sb.from('investments').update({sector:h.sector}).eq('id',h.id)}rPA()}
  catch(e){console.warn('sectors',e)}finally{S.secBusy=false}}
function rPA(){const A=S.inv.filter(isAsset),tot=A.reduce((a,h)=>a+hValue(h),0);if(!A.length){$('#paOut').innerHTML='<p class="note">Add investments to see your risk, sectors, tax estimate and a comparison with the Nifty 50.</p>';return}
  const eq=A.filter(equity),eqV=eq.reduce((a,h)=>a+hValue(h),0),top=Math.max(...A.map(hValue))/tot,stocksV=A.filter(h=>h.kind==='stock').reduce((a,h)=>a+hValue(h),0);
  const risk=Math.max(1,Math.min(10,Math.round(1+5*(eqV/tot)+3*Math.max(0,top-0.2)/0.8+(stocksV/tot>0.5?1:0))));const rl=risk<=3?'Low':risk<=6?'Moderate':'High';
  const sec={};eq.forEach(h=>{const k=h.sector||(S.aiOk?'Finding…':'Not set');sec[k]=(sec[k]||0)+hValue(h)});
  let st=0,lt=0;const rows=eq.map(h=>{const f=h.flows&&h.flows.length?h.flows:[{d:h.d||today(),amt:h.invested}],first=f.map(x=>x.d).sort()[0]||today(),days=-daysTo(first),g=hValue(h)-h.invested;if(days<365)st+=g;else lt+=g;return{h,days,g}});
  const stTax=Math.max(0,st)*0.20,ltTax=Math.max(0,lt-125000)*0.125;
  let nifty='';if(S.nifty){const{closes,latest}=S.nifty;let units=0,put=0;eq.forEach(h=>(h.flows&&h.flows.length?h.flows:[{d:h.d||today(),amt:h.invested}]).forEach(x=>{const c=closes[x.d];if(c){units+=x.amt/c;put+=x.amt}}));
    const nv=units*latest,mine=eq.reduce((a,h)=>a+hValue(h),0);nifty=put?`<div class="alert ${mine>=nv?'ok':''}" style="margin:0 0 12px"><b>Versus Nifty 50:</b> the same ${inr(put)}, put into the Nifty 50 on the same dates, would be worth about ${inr(nv)} now. Your shares and funds are worth ${inr(mine)}, which is ${mine>=nv?inr(mine-nv)+' ahead':inr(nv-mine)+' behind'}.</div>`:''}
  $('#paOut').innerHTML=nifty+`<div class="grid"><div><p class="lbl">Risk level</p><b style="font:700 30px Manrope,sans-serif;color:${risk<=3?'var(--ok)':risk<=6?'var(--yel)':'var(--red)'}">${risk}/10 · ${rl}</b>
    <p class="note">${Math.round(eqV/tot*100)}% in shares and equity funds. Your biggest holding is ${Math.round(top*100)}% of everything.${top>0.4?' Spreading money across more holdings lowers risk.':''}</p>
    <p class="lbl" style="margin-top:12px">Tax if you sold everything today (estimate)</p>
    <p class="note" style="margin:0">Short-term gains (held under 1 year): ${inr(st)} → about ${inr(stTax)} tax at 20%.<br>Long-term gains: ${inr(lt)} → about ${inr(ltTax)} tax at 12.5% after the ₹1.25 lakh yearly exemption.<br>Counts shares and equity funds only, without cess or surcharge, and treats every fund as equity. Debt funds, gold and FDs are taxed differently. Check with a tax adviser before selling.</p></div>
    <div><p class="lbl">Sectors and fund types</p>${hbars(Object.entries(sec).sort((a,b)=>b[1]-a[1]),'var(--teal)')}</div></div>`;fillSectors()}
$('#paGo').onclick=async()=>{const eq=S.inv.filter(h=>equity(h));if(!eq.length){toast('Add shares or mutual funds first.');return}
  const dates=[...new Set(eq.flatMap(h=>(h.flows&&h.flows.length?h.flows:[{d:h.d||today()}]).map(x=>x.d)))];$('#paGo').disabled=true;
  try{S.nifty=await api('/api/prices',{action:'index',dates});rPA()}catch(e){toast('Nifty 50 data is not available right now.')}finally{$('#paGo').disabled=false}};
/* what if */
function rWhatIf(){if(S.view!=='invest')return;const m=Math.max(0,+$('#wiMonth').value||0),st=Math.max(0,+$('#wiStart').value||0),y=Math.min(40,Math.max(1,Math.round(+$('#wiYears').value||1))),r=Math.max(0,+$('#wiRate').value||0)/100/12;
  const pts=[...Array(y+1)].map((_,yr)=>{const n=yr*12,f=Math.pow(1+r,n);return{yr,put:st+m*n,val:st*f+(r?m*(f-1)/r*(1+r):m*n)}}),end=pts[y],mx=Math.max(end.val,1),W=1000,H=200;
  const X=i=>i/y*W,Y=v=>H-v/mx*H,line=k=>pts.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p[k]).toFixed(1)).join(' ');
  $('#wiOut').innerHTML=`<div class="trio" style="margin:0 0 10px"><div><span class="lbl">You put in</span><b>${inr(end.put)}</b></div><div><span class="lbl">It could become</span><b style="color:var(--teal)">${inr(end.val)}</b></div><div><span class="lbl">Growth</span><b class="gain">${inr(end.val-end.put)}</b></div></div>
   <svg viewBox="0 0 ${W} ${H+18}" style="width:100%;height:auto" role="img" aria-label="Growth over ${y} years"><path d="${line('put')}" fill="none" stroke="var(--mut)" stroke-dasharray="5 5" stroke-width="2"/><path d="${line('val')}" fill="none" stroke="var(--teal)" stroke-width="3"/><text x="0" y="${H+14}" font-size="12" fill="var(--mut)">Now</text><text x="${W}" y="${H+14}" font-size="12" fill="var(--mut)" text-anchor="end">${y} years</text></svg>
   <p class="note" style="margin:4px 0 0">Growth is not guaranteed: share-market returns go up and down from year to year. This assumes the same growth every year.</p>`}
['#wiMonth','#wiStart','#wiYears','#wiRate'].forEach(x=>$(x).addEventListener('input',rWhatIf));
$('#wiPre').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b){$('#wiRate').value=b.dataset.r;rWhatIf()}});
/* voice entry */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function quickParse(t){const m=t.replace(/,/g,'').match(/(\d+(?:\.\d+)?)/);if(!m)return null;const low=t.toLowerCase();let app='';for(const a of Object.keys(APPCAT))if(low.includes(a)&&a.length>app.length)app=a;
  const inc=/(earn|got|received|salary|mila|mile|credit)/i.test(t);return{type:inc?'inc':'exp',amount:+m[1],merchant:app?CATS.flatMap(c=>c.apps).find(a=>a.toLowerCase()===app):'',category:app?APPCAT[app]:'',date:/(yesterday|kal)/i.test(t)?addDays(today(),-1):today(),note:t.slice(0,200)}}
$('#micGo').onclick=()=>{if(!SR){$('#micMsg').textContent='Voice typing is not available in this browser. Try Chrome, or use the mic on your phone keyboard in the SMS box above.';return}
  const rec=new SR();rec.lang=$('#micLang').value;rec.interimResults=false;rec.maxAlternatives=1;$('#micGo').disabled=true;$('#micMsg').textContent='Listening…';
  rec.onresult=async ev=>{const said=ev.results[0][0].transcript;$('#micMsg').textContent='Heard: "'+said+'"';let r=null;
    if(S.aiOk){try{r=await ai('sms',{text:said,today:today()})}catch(_){}}if(!r||!(r.amount>0))r=quickParse(said);
    if(!r||!(r.amount>0)){$('#micMsg').textContent='Heard "'+said+'" but found no amount. Try again with the amount.';return}
    fillTx(r);$('#micMsg').textContent='Filled in from "'+said+'". Check it and press Save.';$('#txForm').scrollIntoView({behavior:'smooth'})};
  rec.onerror=e=>{$('#micMsg').textContent=e.error==='not-allowed'?'Allow the microphone for Roz in your browser settings.':'Did not catch that. Try again.'};
  rec.onend=()=>{$('#micGo').disabled=false};rec.start()};
/* scan a bill or statement */
function fileB64(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]);fr.onerror=rej;fr.readAsDataURL(file)})}
async function shrinkImage(file){const url=URL.createObjectURL(file);try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
  const sc=Math.min(1,2000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',0.85).split(',')[1]}finally{URL.revokeObjectURL(url)}}
$('#scanFile').addEventListener('change',async()=>{const f=$('#scanFile').files[0];$('#scanFile').value='';if(!f)return;
  if(!S.aiOk){$('#scanMsg').textContent='Scanning needs the Anthropic key in Cloudflare.';return}
  const pdf=f.type==='application/pdf';if(pdf&&f.size>3*1024*1024){$('#scanMsg').textContent='That PDF is over 3 MB. Download a shorter date range from your bank.';return}
  $('#scanMsg').textContent=pdf?'Reading the statement… this can take up to a minute.':'Reading the bill…';$('#scanOut').innerHTML='';
  try{const data=pdf?await fileB64(f):await shrinkImage(f);const r=await ai('scan',{file:data,mediaType:pdf?'application/pdf':'image/jpeg',today:today()});
    const es=(r.entries||[]).filter(e=>e.amount>0&&/^\d{4}-\d\d-\d\d$/.test(e.date||''));if(!es.length){$('#scanMsg').textContent='No payments found in that file.';return}
    S.scan=es.map(e=>{const dup=txOn(e.date).some(t=>Math.abs(t.amt-e.amount)<0.01);return{...e,keep:!dup,dup}});rScan();$('#scanMsg').textContent=`Found ${es.length} entr${es.length>1?'ies':'y'}. Untick any you don't want, then add them.`}
  catch(e){$('#scanMsg').textContent=e?.message&&e.message!=='Request failed'?e.message:'Could not read that file. Try a clearer photo or a smaller PDF.'}});
function rScan(){const es=S.scan||[];$('#scanOut').innerHTML=es.length?`<div class="rows" style="margin-top:10px;max-height:360px;overflow:auto">${es.map((e,i)=>`<label class="row" style="grid-template-columns:auto minmax(0,1fr) auto;cursor:pointer"><input type="checkbox" data-sk="${i}" ${e.keep?'checked':''} style="width:auto"><div>${esc(e.merchant||catName(e.category))}<small>${esc(catName(e.category))} · ${esc(nice(e.date))}${e.dup?' · maybe already added':''}</small></div><span class="amt ${e.type==='inc'?'inc':e.type==='sav'?'sav':'exp'}">${e.type==='inc'?'+':'−'} ${inr(e.amount)}</span></label>`).join('')}</div>
   <div class="flex" style="margin-top:10px"><button type="button" id="scanAdd">Add ${es.filter(e=>e.keep).length} entries</button><button type="button" class="ghost" id="scanCancel">Cancel</button></div>`:''}
$('#scanOut').addEventListener('change',e=>{const c=e.target.closest('[data-sk]');if(c){S.scan[+c.dataset.sk].keep=c.checked;rScan()}});
$('#scanOut').addEventListener('click',async e=>{if(e.target.id==='scanCancel'){S.scan=null;rScan();$('#scanMsg').textContent='';return}if(e.target.id!=='scanAdd')return;
  const es=S.scan.filter(x=>x.keep);e.target.disabled=true;const byYm={};
  for(const x of es){const ym=ymOf(x.date);(byYm[ym]=byYm[ym]||{})[newId()]={t:['exp','inc','sav'].includes(x.type)?x.type:'exp',amt:Math.round(x.amount*100)/100,app:String(x.merchant||'').slice(0,80),cat:x.category||'other',mode:x.mode||'',d:x.date,note:String(x.note||'Scanned').slice(0,200),ts:new Date().toISOString(),pot:x.type==='sav'?'savings':'spend',srcNote:''}}
  try{for(const[ym,txs]of Object.entries(byYm)){await put(ym,{tx:txs})}S.scan=null;rScan();$('#scanMsg').textContent='';toast(`Added ${es.length} entr${es.length>1?'ies':'y'}`)}catch(_){e.target.disabled=false}});
$('#plCalc').onclick=()=>openCalc([['Earn','#plIncome'],['Save','#plSave'],['Spend','#plSpend']]);
$('#tCalc').onclick=()=>openCalc([['Amount','#tAmt']]);

async function choosePot(ym,amt,pot,skip){
  const P=pots(ym,skip);if(!P.plan||S.type!=='exp')return{pot};
  if(pot==='spend'&&amt>P.spendLeft+0.001){
    const left=Math.max(0,P.spendLeft),c=[];
    if(P.savLeft>=amt)c.push({value:'savings',label:'Take it from my savings',sub:inr(P.savLeft)+' in savings now'});
    c.push({value:'other',label:'I got this money from somewhere else',sub:'Gift, borrowed, bonus or anything outside the plan'});
    if(P.savLeft<amt&&P.savLeft>0)c.push({value:'savings',label:'Take it from my savings anyway',sub:'Savings will go below zero ('+inr(P.savLeft)+' left)'});
    c.push({value:'spend',label:'Spend it anyway',sub:'Go over my spending money'});
    return ask(left>0?'Not enough spending money':'Your spending money is used up',`You have ${inr(left)} of spending money left for ${mName(ym)}, and this payment is ${inr(amt)}. Where is the money coming from?`,c)}
  if(pot==='savings'&&amt>P.savLeft+0.001){
    return ask('Not enough in savings',`Your savings for ${mName(ym)} have ${inr(Math.max(0,P.savLeft))} left, and this payment is ${inr(amt)}. Where is the money coming from?`,
      [{value:'other',label:'I got this money from somewhere else',sub:'Gift, borrowed, bonus or anything outside the plan'},{value:'savings',label:'Take it from savings anyway',sub:'Savings will go below zero'}])}
  return{pot}}
$('#txForm').addEventListener('submit',async e=>{e.preventDefault();
  const amt=parseFloat($('#tAmt').value);if(!(amt>0)){$('#tMsg').textContent='Enter an amount.';return}
  const d=$('#tDate').value||today(),ym=ymOf(d),id=S.editing?.id||newId();
  let pot=$('#tPot').value||'spend',srcNote=pot==='other'?$('#tSrc').value.trim().slice(0,80):'';
  if(S.type==='exp'&&pot==='other'&&!srcNote){$('#tMsg').textContent='Say where this money came from.';$('#tSrc').focus();return}
  $('#tMsg').textContent='';
  const choice=await choosePot(ym,Math.round(amt*100)/100,pot,S.editing?.id);if(!choice)return;
  if(choice.pot!==pot){pot=choice.pot;srcNote=choice.src||''}
  const entry={t:S.type,amt:Math.round(amt*100)/100,app:$('#tApp').value.trim().slice(0,80),cat:$('#tCat').value,mode:S.type==='exp'?$('#tMode').value:'',d,note:$('#tNote').value.trim().slice(0,200),ts:S.editing?.ts||new Date().toISOString(),pot,srcNote,extra:(window.ROZX&&ROZX.txExtra)?ROZX.txExtra(S.type):{}};
  $('#tSave').disabled=true;
  try{
    if(S.editing&&S.editing.ym!==ym)await put(S.editing.ym,{tx:{[id]:null}});
    const limBefore=entry.t==='exp'?catSpent(ym,entry.cat):0;
    const res=await put(ym,{tx:{[id]:entry}});
    const wasEdit=!!S.editing;resetTx();
    if(window.ROZX&&ROZX.afterTx)try{ROZX.afterTx(entry,id,wasEdit)}catch(_){}
    if(res==='offline')return;
    if(entry.t==='exp'&&!wasEdit&&limitWarn(ym,entry.cat,limBefore))return;
    if(entry.t==='exp'&&entry.cat==='food'&&!wasEdit)toast(`Saved ${inr(entry.amt)} at ${entry.app||'food delivery'}`,'Log the meal',()=>{$('#mName').value=entry.app?entry.app+' order':'';S.pendingSrc='delivery';S.pendingOrder={tx:id,amt:entry.amt};$('#fDate').value=d;location.hash='food';setTimeout(()=>$('#mName').focus(),50)});
    else toast(wasEdit?'Entry updated':'Saved '+inr(entry.amt));
  }catch(_){}finally{$('#tSave').disabled=false}
});
$('#mList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.del){const ym=b.dataset.ym,id=b.dataset.del,old=(S.months[ym]?.tx||{})[id];put(ym,{tx:{[id]:null}}).then(()=>toast('Entry deleted','Undo',()=>put(ym,{tx:{[id]:old}}))).catch(()=>{})}
  if(b.dataset.edit){const t=(S.months[b.dataset.ym]?.tx||{})[b.dataset.edit];if(!t)return;S.editing={id:b.dataset.edit,ym:b.dataset.ym,ts:t.ts};setType(t.t);
    $('#tAmt').value=t.amt;$('#tDate').value=t.d;$('#tApp').value=t.app||'';$('#tCat').value=t.cat;if(t.mode)$('#tMode').value=t.mode;$('#tNote').value=t.note||'';autoCat();$('#tPot').value=t.pot||(t.t==='sav'?'savings':'spend');if(!$('#tPot').value)$('#tPot').selectedIndex=0;$('#tSrc').value=t.srcNote||'';potField();
    if(window.ROZX&&ROZX.fillTxExtra)ROZX.fillTxExtra(t);$('#txTitle').textContent='Edit entry';$('#tCancel').hidden=false;$('#tSave').textContent='Update';$('#txForm').scrollIntoView({behavior:'smooth',block:'start'})}
});
['mMonth','mCat','mQ'].forEach(i=>$('#'+i).addEventListener('input',()=>{want(needed());rMoney()}));

/* SMS parse */
$('#smsGo').onclick=async()=>{const txt=$('#smsIn').value.trim();if(!txt){$('#smsMsg').textContent='Paste a message first.';return}
  if(!S.aiOk){$('#smsMsg').textContent='Reading messages is not set up yet.';return}
  $('#smsGo').disabled=true;$('#smsMsg').textContent='Reading…';
  try{const r=await ai('sms',{text:txt,today:today()});
    if(!r||!(r.amount>0)){$('#smsMsg').textContent='No amount found in that message.';return}
    fillTx(r);$('#smsMsg').textContent='Filled in. Check it and press Save.';$('#smsIn').value='';$('#txForm').scrollIntoView({behavior:'smooth'});return;
    setType(['exp','inc','sav'].includes(r.type)?r.type:'exp');
    $('#tAmt').value=r.amount;if(/^\d{4}-\d\d-\d\d$/.test(r.date||''))$('#tDate').value=r.date;
    $('#tApp').value=String(r.merchant||'').slice(0,80);autoCat();
    if(listFor(S.type).some(c=>c.id===r.category))$('#tCat').value=r.category;
    if(r.mode&&[...$('#tMode').options].some(o=>o.value===r.mode))$('#tMode').value=r.mode;
    $('#tNote').value=String(r.note||'').slice(0,200);
    $('#smsMsg').textContent='Filled in. Check it and press Save.';$('#smsIn').value='';$('#txForm').scrollIntoView({behavior:'smooth'});
  }catch(e){$('#smsMsg').textContent=e?.code==='rate_limited'?'Too many requests, try again in a minute.':'Could not read that message.'}
  finally{$('#smsGo').disabled=false}};

/* food */
let photoItems=null;
const toB64=b=>new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]);fr.onerror=rej;fr.readAsDataURL(b)});
async function authHeader(){const{data}=await S.sb.auth.getSession();return{authorization:'Bearer '+(data.session?.access_token||''),'content-type':'application/json'}}
// ===== IPOs: list from /api/ipos (refreshed on the server every 6 h), with a transparent "good ones" filter =====
const IPO_DEF={gmp:15,sub:10,qib:5,list:10,sme:false,mode:'good'};
function ipoRules(){try{return{...IPO_DEF,...JSON.parse(localStorage.getItem('roz-ipo')||'{}')}}catch{return{...IPO_DEF}}}
function setIpoRules(p){localStorage.setItem('roz-ipo',JSON.stringify({...ipoRules(),...p}));rIpo()}
function ipoChecks(o,R){const c=[],top=o.priceHigh;
  c.push(o.board==='mainboard'?{ok:true,t:'Mainboard IPO'}:{ok:R.sme,t:R.sme?'SME IPO (you chose to include SME)':'SME IPO (smaller and riskier; SME is turned off)'});
  const pct=o.gmp!=null&&top?o.gmp/top*100:null;
  if(o.status==='listed'&&o.listPrice!=null&&top){const g=(o.listPrice-top)/top*100;c.push({ok:g>=R.list,t:`Listed at ${inr(o.listPrice)}, ${g>=0?'+':''}${g.toFixed(1)}% over issue price (rule: at least ${R.list}%)`})}
  else c.push(pct==null?{ok:false,t:'No GMP found'}:{ok:pct>=R.gmp,t:`GMP ${inr(o.gmp)} = ${pct.toFixed(1)}% of ${inr(top)} (rule: at least ${R.gmp}%)`});
  if(o.subTotal==null)c.push({ok:null,t:o.status==='upcoming'?'Subscription: bidding has not started':'Subscription: not known'});
  else{const ok=o.subTotal>=R.sub&&(o.subQib==null||o.subQib>=R.qib);c.push({ok,t:`Subscribed ${o.subTotal}x overall`+(o.subQib!=null?`, QIB ${o.subQib}x`:'')+(o.subRetail!=null?`, retail ${o.subRetail}x`:'')+` (rule: ${R.sub}x, QIB ${R.qib}x)`})}
  return c}
const ipoGood=c=>c.every(x=>x.ok!==false);
function ipoCard(o,R){const c=ipoChecks(o,R),pass=ipoGood(c),d=x=>x?nice(x):'?';
  const min=o.lot&&o.priceHigh?o.lot*o.priceHigh:null,pct=o.gmp!=null&&o.priceHigh?o.gmp/o.priceHigh*100:null;
  const src=(o.sources||[]).filter(u=>/^https:\/\//.test(u)).map(u=>{let h='';try{h=new URL(u).hostname.replace(/^www\./,'')}catch{}return`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(h)}</a>`}).join(' · ');
  return`<div class="ipo${pass?' pass':''}"><div class="flex w"><h4>${esc(o.name)}</h4><span class="pill">${o.board==='sme'?'SME':'Mainboard'}</span>${o.sector?`<span class="pill">${esc(o.sector)}</span>`:''}<span class="sp"></span>${pass?'<span class="pill" style="background:var(--blue);color:#fff">Passes your filter</span>':''}</div>
  ${o.about?`<p class="note" style="margin:6px 0 0">${esc(o.about)}</p>`:''}
  <div class="g"><div><span>Bidding</span>${d(o.open)} to ${d(o.close)}</div><div><span>Listing</span>${d(o.listing)}</div>
  <div><span>Price band</span>${o.priceLow&&o.priceHigh&&o.priceLow!==o.priceHigh?inr(o.priceLow)+' to '+inr(o.priceHigh):o.priceHigh?inr(o.priceHigh):'?'}</div>
  <div><span>Lot</span>${o.lot?o.lot+' shares':'?'}${min?` · min ${inr(min)}`:''}</div>
  <div><span>GMP (unofficial)</span>${o.gmp!=null?inr(o.gmp)+(pct!=null?` (${pct.toFixed(1)}%)`:'')+(o.gmpDate?` · ${nice(o.gmpDate)}`:''):'not found'}</div>
  <div><span>${o.status==='listed'?'Listed at':'Expected listing (from GMP)'}</span>${o.status==='listed'&&o.listPrice!=null?inr(o.listPrice):o.gmp!=null&&o.priceHigh?'≈ '+inr(o.priceHigh+o.gmp):'?'}</div>
  ${o.sizeCr?`<div><span>Issue size</span>₹${o.sizeCr.toLocaleString('en-IN')} cr</div>`:''}</div>
  <ul>${c.map(x=>`<li class="${x.ok===true?'y':x.ok===false?'n':'q'}">${esc(x.t)}</li>`).join('')}</ul>
  ${window.ROZX&&ROZX.ipoExtra?ROZX.ipoExtra(o):''}
  ${src?`<p class="note" style="margin:6px 0 0">Sources: ${src}</p>`:''}</div>`}
async function loadIpos(){if(S.ipoBusy)return;S.ipoBusy=true;
  try{const r=await api('/api/ipos',{});S.ipo=r;S.ipoErr='';
    clearTimeout(S.ipoT);if(r.refreshing&&(S.ipoTries=(S.ipoTries||0)+1)<=10)S.ipoT=setTimeout(()=>{if(S.view==='invest')loadIpos()},90e3)}
  catch(e){S.ipoErr=e.message||'The IPO list is not available right now.'}finally{S.ipoBusy=false;rIpo();if(window.ROZX&&ROZX.ipoLoaded)ROZX.ipoLoaded()}}
function rIpo(){if(S.view!=='invest'||!$('#ipoOut'))return;const R=ipoRules(),I=S.ipo;
  $('#ipoSme').checked=R.sme;for(const[k,id]of[['gmp','#ipoGmp'],['sub','#ipoSub'],['qib','#ipoQib'],['list','#ipoList']])if(document.activeElement!==$(id))$(id).value=R[k];
  document.querySelectorAll('#ipoMode button').forEach(b=>b.classList.toggle('on',b.dataset.m===R.mode));
  if(!I){$('#ipoStat').textContent=S.ipoErr||'Loading IPOs…';$('#ipoOut').innerHTML='';return}
  $('#ipoStat').textContent=[I.updatedAt?'Updated '+ago(I.updatedAt):'',I.refreshing?'Looking for the latest IPOs and GMP (takes a few minutes)…':'',I.problem,S.ipoErr,I.note].filter(Boolean).join(' · ');
  const all=I.ipos||[];if(!all.length){$('#ipoOut').innerHTML=`<p class="note">${I.refreshing?'The first IPO list is being made. Check back in a few minutes.':'No IPOs to show yet.'}</p>`;return}
  const show=R.mode==='good'?all.filter(o=>ipoGood(ipoChecks(o,R))):all;
  const G=[['open','Open now'],['upcoming','Coming soon'],['closed','Closed, waiting to list'],['listed','Recently listed']];
  let h='';for(const[k,t]of G){const L=show.filter(o=>o.status===k).sort((a,b)=>(a.open||'9').localeCompare(b.open||'9'));if(L.length)h+=`<h3 style="margin:16px 0 0">${t} <span class="note">(${L.length})</span></h3>`+L.map(o=>ipoCard(o,R)).join('')}
  $('#ipoOut').innerHTML=h||`<p class="note">None of the ${all.length} IPOs pass your filter right now. Tap <b>All</b> to see them, or loosen the rules above.</p>`;
  if(R.mode==='good'&&h&&show.length<all.length)$('#ipoOut').insertAdjacentHTML('beforeend',`<p class="note">${all.length-show.length} more did not pass. Tap <b>All</b> to see them with the reasons.</p>`)}
$('#ipoMode').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setIpoRules({mode:b.dataset.m})});
$('#ipoSme').addEventListener('change',e=>setIpoRules({sme:e.target.checked}));
for(const[k,id]of[['gmp','#ipoGmp'],['sub','#ipoSub'],['qib','#ipoQib'],['list','#ipoList']])$(id).addEventListener('change',e=>{const v=+e.target.value;setIpoRules({[k]:Number.isFinite(v)&&v>=0?v:IPO_DEF[k]})});
async function api(path,body){const r=await fetch(path,{method:'POST',headers:await authHeader(),body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||'Request failed'),{code:r.status===429?'rate_limited':'http_'+r.status});return j}
const ai=(task,payload)=>api('/api/ai',{task,...payload,...((window.ROZX&&ROZX.aiExtra)?ROZX.aiExtra(task):{})});
async function shrink(file){try{const bmp=await createImageBitmap(file);const k=Math.min(1,1024/Math.max(bmp.width,bmp.height));const c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',.85))}catch(_){return file}}
$('#fPhoto').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;e.target.value='';
  const img=$('#fPrev');img.src=URL.createObjectURL(f);img.hidden=false;
  if(!S.aiOk){$('#fOut').innerHTML='<p class="msg err">Photo reading is not set up yet. Add the meal by hand.</p>';return}
  $('#fOut').innerHTML='<p class="msg">Looking at your plate…</p>';
  try{const blob=await shrink(f);
    const r=await ai('photo',{image:await toB64(blob),mediaType:blob.type||'image/jpeg'});
    photoItems=(r?.items||[]).map(i=>({name:String(i.name||'Food').slice(0,80),portion:String(i.portion||'').slice(0,60),kcal:Math.max(0,Math.round(+i.kcal||0)),lo:Math.round(+i.kcal_low||0),hi:Math.round(+i.kcal_high||0),p:+i.protein_g||0,c:+i.carbs_g||0,f:+i.fat_g||0}));
    if(!photoItems.length){$('#fOut').innerHTML=`<p class="msg">${esc(r?.tip||'No food found in the photo.')}</p>`;return}
    drawItems(r.confidence,r.tip);
  }catch(e){$('#fOut').innerHTML=`<p class="msg err">${e?.code==='rate_limited'?'Too many requests. Try again in a minute.':'Could not read the photo. Try another or add it by hand.'}</p>`}
});
function drawItems(conf,tip){
  const tot=photoItems.reduce((s,i)=>s+i.kcal,0),lo=photoItems.reduce((s,i)=>s+(i.lo||i.kcal),0),hi=photoItems.reduce((s,i)=>s+(i.hi||i.kcal),0);
  $('#fOut').innerHTML=`<div class="flex"><span class="big" style="font-size:40px;color:var(--red)" id="fTot">${num(tot)}</span><span class="note">kcal estimated<br>range ${num(lo)}–${num(hi)} · ${esc(conf||'medium')} confidence</span></div>
  <div class="rows items">${photoItems.map((i,n)=>`<div class="row"><div>${esc(i.name)}<small>${esc(i.portion)} · P ${num(i.p)}g · C ${num(i.c)}g · F ${num(i.f)}g</small></div><input type="number" min="0" value="${i.kcal}" data-i="${n}" aria-label="Calories for ${esc(i.name)}"><button class="x sm" data-rm="${n}" aria-label="Remove">✕</button></div>`).join('')}</div>
  ${tip?`<p class="note">${esc(tip)}</p>`:''}<div class="flex"><button type="button" id="fSave">Save meal</button><button type="button" class="ghost" id="fDiscard">Discard</button></div>`;
  S.photoRange=num(lo)+'–'+num(hi);
}
$('#fOut').addEventListener('input',e=>{const i=e.target.dataset.i;if(i==null)return;photoItems[i].kcal=Math.max(0,Math.round(+e.target.value||0));$('#fTot').textContent=num(photoItems.reduce((s,x)=>s+x.kcal,0))});
$('#fOut').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.rm!=null){photoItems.splice(+b.dataset.rm,1);photoItems.length?drawItems():$('#fOut').innerHTML='<p class="note">All items removed.</p>';return}
  if(b.id==='fDiscard'){photoItems=null;$('#fOut').innerHTML='<p class="note">Discarded.</p>';$('#fPrev').hidden=true;return}
  if(b.id==='fSave'){const d=$('#fDate').value||today(),t=k=>Math.round(photoItems.reduce((s,i)=>s+(+i[k]||0),0));
    const meal={d,m:$('#fMeal').value,name:photoItems.map(i=>i.name).join(', ').slice(0,200),kcal:t('kcal'),p:t('p'),c:t('c'),f:t('f'),range:S.photoRange||'',src:S.pendingSrc||'photo',items:photoItems.map(i=>({n:i.name,q:i.portion,k:i.kcal})),ts:new Date().toISOString()};
    b.disabled=true;try{await put(ymOf(d),{meals:{[newId()]:{...meal,order:S.pendingOrder?.tx||'',orderAmt:S.pendingOrder?.amt||0}}});photoItems=null;S.pendingSrc=null;S.pendingOrder=null;$('#tMeal').value='';$('#fOut').innerHTML='<p class="msg">Saved to your log.</p>';$('#fPrev').hidden=true;toast('Meal saved: '+num(meal.kcal)+' kcal')}catch(_){b.disabled=false}}
});
// ===== Meal by text: type what you ate, answer the brand questions, get calories =====
// Free fallback when no AI is set up or the free limit is used: Roz's own list of common Indian foods (rough values).
const FOODS=[['aloo paratha',300,'1 paratha'],['paratha',260,'1 paratha'],['roti',120,'1 roti'],['chapati',120,'1 chapati'],['phulka',90,'1 phulka'],['naan',260,'1 naan'],['puri',100,'1 puri'],
 ['biryani',500,'1 plate'],['khichdi',250,'1 bowl'],['pulao',300,'1 plate'],['rice',200,'1 katori'],['rajma',210,'1 katori'],['chole',240,'1 katori'],['dal',150,'1 katori'],['sambar',130,'1 katori'],
 ['paneer',300,'1 katori curry'],['chicken',260,'1 katori curry'],['fish',220,'1 piece curry'],['mutton',320,'1 katori curry'],['sabzi',120,'1 katori'],['curd',100,'1 katori'],['dahi',100,'1 katori'],['raita',90,'1 katori'],['salad',50,'1 bowl'],
 ['masala dosa',350,'1 dosa'],['dosa',170,'1 dosa'],['idli',60,'1 idli'],['vada',140,'1 vada'],['uttapam',250,'1 uttapam'],['poha',250,'1 plate'],['upma',250,'1 plate'],['oats',150,'1 bowl'],['cornflakes',180,'1 bowl with milk'],
 ['omelette',150,'2-egg omelette'],['egg',78,'1 egg'],['bread',75,'1 slice'],['toast',110,'1 slice with butter'],['sandwich',300,'1 sandwich'],['pizza',285,'1 slice'],['burger',450,'1 burger'],['momos',40,'1 piece'],
 ['maggi',350,'1 pack'],['noodles',350,'1 plate'],['samosa',260,'1 samosa'],['kachori',190,'1 kachori'],['pakora',75,'1 piece'],['pakoda',75,'1 piece'],['bhel',200,'1 plate'],['pav bhaji',400,'1 plate'],['vada pav',290,'1 vada pav'],
 ['biscuit',45,'1 biscuit'],['chips',150,'1 small pack'],['namkeen',150,'1 small bowl'],['peanuts',170,'1 handful'],['ladoo',180,'1 ladoo'],['gulab jamun',150,'1 piece'],['jalebi',150,'2 pieces'],['ice cream',200,'1 cup'],['chocolate',150,'1 small bar'],
 ['chai',90,'1 cup with milk and sugar'],['tea',90,'1 cup with milk and sugar'],['coffee',100,'1 cup with milk and sugar'],['lassi',220,'1 glass'],['milk',150,'1 glass'],['juice',120,'1 glass'],['cold drink',130,'300 ml'],['coke',130,'300 ml'],
 ['banana',105,'1 banana'],['apple',95,'1 apple'],['mango',150,'1 mango'],['orange',60,'1 orange'],['grapes',70,'1 cup'],['papaya',60,'1 cup']];
const QTYW={half:.5,adha:.5,aadha:.5,one:1,ek:1,a:1,an:1,two:2,do:2,three:3,teen:3,four:4,char:4,chaar:4,five:5,paanch:5};
function splitMeal(t){return t.split(/,|\+|\band\b|\baur\b|\n/i).map(x=>x.trim()).filter(Boolean).slice(0,20)}
function localItem(part){const low=part.toLowerCase();let q=1;const m=low.match(/^(\d+(?:\.\d+)?)\s*/);if(m)q=+m[1];else{const w=low.split(/\s+/)[0];if(QTYW[w]!=null)q=QTYW[w]}
  const f=FOODS.find(([k])=>low.includes(k));if(!f)return{name:part,portion:'',kcal:0,lo:0,hi:0,p:0,c:0,f:0,unknown:true};
  const k=Math.round(f[1]*q);return{name:part,portion:(q===1?'':q+' × ')+f[2],kcal:k,lo:Math.round(k*.8),hi:Math.round(k*1.25),p:0,c:0,f:0}}
function mealFromAi(r){return(r?.items||[]).map(i=>({name:String(i.name||'Food').slice(0,80),portion:String(i.portion||'').slice(0,60),kcal:Math.max(0,Math.round(+i.kcal||0)),lo:Math.round(+i.kcal_low||0),hi:Math.round(+i.kcal_high||0),p:+i.protein_g||0,c:+i.carbs_g||0,f:+i.fat_g||0}))}
function showLocal(text,why){photoItems=splitMeal(text).map(localItem);S.pendingSrc='text';$('#tQ').innerHTML='';
  drawItems('low',(why?why+' ':'')+'Rough values from Roz\'s food list. Type the calories for anything showing 0.');$('#fOut').scrollIntoView({block:'nearest',behavior:'smooth'})}
async function mealCalc(items){$('#tMsg').textContent='Working out calories…';
  try{const r=await ai('meal_calc',{items});photoItems=mealFromAi(r);S.pendingSrc='text';$('#tQ').innerHTML='';$('#tMsg').textContent='';
    if(!photoItems.length){$('#tMsg').textContent='Could not find any food in that. Try rewording it.';return}
    $('#fPrev').hidden=true;drawItems(r.confidence,r.tip);$('#fOut').scrollIntoView({block:'nearest',behavior:'smooth'})}
  catch(e){$('#tMsg').textContent='';showLocal(S.tMealText||'',e?.code==='rate_limited'?'The free AI limit is used up for now.':'The AI is not reachable right now.')}}
$('#tGo').addEventListener('click',async()=>{const text=$('#tMeal').value.trim();if(!text){$('#tMsg').textContent='Type what you ate first.';return}
  S.tMealText=text;if(!S.aiOk){showLocal(text,'');return}
  $('#tGo').disabled=true;$('#tMsg').textContent='Reading your meal…';$('#tQ').innerHTML='';
  try{const r=await ai('meal_ask',{text});const items=(r?.items||[]).slice(0,20).map(i=>({name:String(i.name||'').slice(0,80),qty:String(i.qty||'').slice(0,40),question:String(i.question||'').slice(0,80),options:(Array.isArray(i.options)?i.options:[]).map(o=>String(o).slice(0,40)).slice(0,6),brand:''})).filter(i=>i.name);
    if(!items.length){$('#tMsg').textContent='Could not find any food in that. Try rewording it.';return}
    S.tItems=items;const qs=items.filter(i=>i.question);
    if(!qs.length){await mealCalc(items);return}
    $('#tMsg').textContent='';
    $('#tQ').innerHTML=`<p class="note" style="margin:10px 0 4px">A quick question so the calories are right:</p>`+items.map((i,n)=>i.question?`<div class="tq" data-n="${n}"><b>${esc(i.question)}</b> <span class="note">${esc(i.name)}${i.qty?' · '+esc(i.qty):''}</span>
      <div class="chips" style="margin-top:6px">${i.options.map(o=>`<button type="button" data-b="${esc(o)}">${esc(o)}</button>`).join('')}<button type="button" data-b="homemade">Homemade</button><button type="button" data-b="">Not sure</button></div>
      <input class="tqOther" placeholder="Other brand" maxlength="60" style="margin-top:6px"></div>`:'').join('')+`<div class="flex" style="margin-top:10px"><button type="button" id="tMealCalc">Work out calories</button></div>`;
    $('#tQ').scrollIntoView({block:'nearest',behavior:'smooth'})}
  catch(e){showLocal(text,e?.code==='rate_limited'?'The free AI limit is used up for now.':'The AI is not reachable right now.')}
  finally{$('#tGo').disabled=false;if($('#tMsg').textContent==='Reading your meal…')$('#tMsg').textContent=''}});
$('#tQ').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='tMealCalc'){$('#tQ').querySelectorAll('.tq').forEach(q=>{const it=S.tItems[+q.dataset.n],o=q.querySelector('.tqOther').value.trim(),on=q.querySelector('button.on');it.brand=o||(on?on.dataset.b:'')});b.disabled=true;mealCalc(S.tItems.map(({name,qty,brand})=>({name,qty,brand})));return}
  const q=b.closest('.tq');if(!q)return;q.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));q.querySelector('.tqOther').value=''});
$('#mForm').addEventListener('submit',async e=>{e.preventDefault();const d=$('#fDate').value||today();
  const meal={d,m:$('#fMeal').value,name:$('#mName').value.trim().slice(0,200),kcal:Math.round(+$('#mKcal').value||0),p:Math.round(+$('#mP').value||0),c:Math.round(+$('#mC').value||0),f:Math.round(+$('#mF').value||0),src:S.pendingSrc||'manual',ts:new Date().toISOString(),order:S.pendingOrder?.tx||'',orderAmt:S.pendingOrder?.amt||0};
  try{await put(ymOf(d),{meals:{[newId()]:meal}});['mName','mKcal','mP','mC','mF'].forEach(i=>$('#'+i).value='');S.pendingSrc=null;S.pendingOrder=null;$('#mMsg').textContent='';toast('Meal added')}catch(_){}
});
$('#mGuess').onclick=async()=>{const n=$('#mName').value.trim();if(!n){$('#mMsg').textContent='Type what you ate first.';return}
  if(!S.aiOk){$('#mMsg').textContent='Estimating is not set up yet.';return}
  $('#mGuess').disabled=true;$('#mMsg').textContent='Estimating…';
  try{const r=await ai('estimate',{text:n});
    $('#mKcal').value=Math.round(+r.kcal||0);$('#mP').value=Math.round(+r.protein_g||0);$('#mC').value=Math.round(+r.carbs_g||0);$('#mF').value=Math.round(+r.fat_g||0);$('#mMsg').textContent='Estimated. Adjust if needed.'}
  catch(_){$('#mMsg').textContent='Could not estimate right now.'}finally{$('#mGuess').disabled=false}};
$('#fList').addEventListener('click',e=>{const b=e.target.closest('[data-mdel]');if(!b)return;const ym=b.dataset.ym,id=b.dataset.mdel,old=(S.months[ym]?.meals||{})[id];put(ym,{meals:{[id]:null}}).then(()=>toast('Meal deleted','Undo',()=>put(ym,{meals:{[id]:old}}))).catch(()=>{})});
$('#fDate').addEventListener('input',()=>{want(needed());rFood()});

/* move */
$('#sForm').addEventListener('submit',async e=>{e.preventDefault();const d=$('#sDate').value||today(),n=Math.max(0,Math.round(+$('#sSteps').value||0));
  try{await put(ymOf(d),{steps:{[d.slice(8)]:n}});$('#sSteps').value='';toast(num(n)+' steps saved for '+nice(d))}catch(_){}});
$('#aForm').addEventListener('submit',async e=>{e.preventDefault();const d=$('#aDate').value||today(),k=$('#aKind').value,min=Math.round(+$('#aMin').value||0),km=Math.round((+$('#aKm').value||0)*100)/100;
  const kcal=Math.round((MET[k]||4)*(G().weight||70)*min/60);
  try{await put(ymOf(d),{runs:{[newId()]:{d,k,km,min,kcal,ts:new Date().toISOString()}}});$('#aKm').value='';$('#aMin').value='';toast(KIND[k]+' saved, about '+kcal+' kcal')}catch(_){}});
$('#vList').addEventListener('click',e=>{const b=e.target.closest('[data-rdel]');if(!b)return;const ym=b.dataset.ym,id=b.dataset.rdel,old=(S.months[ym]?.runs||{})[id];put(ym,{runs:{[id]:null}}).then(()=>toast('Activity deleted','Undo',()=>put(ym,{runs:{[id]:old}}))).catch(()=>{})});
$('#vMonth').addEventListener('input',()=>{want(needed());rMove()});

/* goals */
function fillGoals(){const g=G();$('#ppName').value=S.prof.name||'';$('#ppEmail').textContent='Signed in as '+(S.email||'');$('#gBudget').value=g.budget;$('#gSave').value=g.save;$('#gKcal').value=g.kcal;$('#gProt').value=g.prot;$('#gSteps').value=g.steps;$('#gWeight').value=g.weight;$('#gWater').value=g.water;fillBudgets()}
$('#gForm').addEventListener('submit',async e=>{e.preventDefault();
  const goals={...(S.prof.goals||{}),water:+$('#gWater').value||2500,budget:+$('#gBudget').value||0,save:+$('#gSave').value||0,kcal:+$('#gKcal').value||2000,prot:+$('#gProt').value||0,steps:+$('#gSteps').value||8000,weight:+$('#gWeight').value||70};
  const{error}=await S.sb.from('profiles').update({goals}).eq('id',S.uid);if(error){failed(error);return}S.prof.goals=goals;$('#gMsg').textContent='Saved.';toast('Goals saved');render()});

/* ===== Loans: credit cards, personal loans and home loans ===== */
S.loans=[];S.lpay=[];S.lk='card';S.lnEdit=null;
const LKIND={card:'Credit card',personal:'Personal loan',home:'Home loan',card_emi:'Card EMI'};
const loanRow=r=>({id:r.id,kind:r.kind,name:r.name,lender:r.lender||'',prin:+r.principal,rate:+r.rate,tenure:r.tenure_months,start:r.start_date,emi:+r.emi,dueDay:r.due_day,next:r.next_due,bal:+r.outstanding,limit:+r.credit_limit,min:+r.min_due,auto:!!r.auto_emi,money:!!r.log_money,card:r.card_id||'',status:r.status,note:r.note||''});
const payRow=r=>({id:r.id,loan:r.loan_id,d:r.date,amt:+r.amount,kind:r.kind,int:+r.interest,prin:+r.principal,bal:+r.balance_after,tx:r.tx_id||'',ts:r.created_at});
const r2=n=>Math.round((+n||0)*100)/100;
const mRate=l=>l.rate/1200;/* rate is kept as % a year, for cards too */
function emiFor(P,rate,n){const r=rate/1200;if(!(P>0)||!(n>0))return 0;return r?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n}
/* months and interest needed to clear a balance with a fixed monthly payment (plus an optional one-time payment now) */
function payoff(bal,rate,pay,once=0){const r=rate/1200;let b=Math.max(0,bal-once),m=0,int=0;if(b<=0.005)return{m:0,int:0};if(!(pay>0)||pay<=b*r+0.01)return{m:Infinity,int:Infinity};
  while(b>1&&m<1200){const i=b*r;int+=i;b=b+i-pay;m++}return{m,int}}/* under ₹1 left counts as cleared (EMIs are rounded) */
function balAfter(P,rate,emi,k){const r=rate/1200;if(!r)return Math.max(0,P-emi*k);const g=Math.pow(1+r,k);return Math.max(0,P*g-emi*(g-1)/r)}
const addMonths=(d,n,day)=>{const[y,m,dd]=d.split('-').map(Number);const t=(m-1)+n,ny=y+Math.floor(t/12),nm=((t%12)+12)%12+1,D=day||dd;return`${ny}-${pad(nm)}-${pad(Math.min(D,new Date(ny,nm,0).getDate()))}`};
function dueFrom(day,from){const[y,m]=from.split('-').map(Number);const d=`${y}-${pad(m)}-${pad(Math.min(day,new Date(y,m,0).getDate()))}`;return d>=from?d:addMonths(d,1,day)}
function emisPaid(start,day,upto){let d=dueFrom(day||+start.slice(8),addDays(start,1)),k=0;while(d<=upto&&k<600){k++;d=addMonths(d,1,day||+start.slice(8))}return k}
const monLbl=d=>{const[y,m]=d.split('-');return MONTHS[+m-1]+' '+y};
const yrsTxt=m=>m>=24?Math.floor(m/12)+' years'+(m%12?' '+m%12+' mo':''):m+' month'+(m===1?'':'s');
const fyStart=()=>{const t=today(),y=+t.slice(0,4);return(+t.slice(5,7)>=4?y:y-1)+'-04-01'};
const loansOwed=()=>S.loans.filter(l=>l.status==='active').reduce((a,l)=>a+l.bal,0);
function loanInfo(l){const card=l.kind==='card';
  if(card)return{card,util:l.limit>0?l.bal/l.limit:null,intMonth:r2(l.bal*mRate(l))};
  const p=payoff(l.bal,l.rate,l.emi),first=l.next||(l.dueDay?dueFrom(l.dueDay,today()):addMonths(today(),1));
  return{card,left:p.m,intLeft:p.int,freeBy:isFinite(p.m)&&p.m>0?addMonths(first,p.m-1,l.dueDay):null,paidPct:l.prin>0?Math.min(1,Math.max(0,(l.prin-l.bal)/l.prin)):null}}
async function loadLoans(){
  try{const[a,b]=await Promise.all([S.sb.from('loans').select('*').order('created_at'),S.sb.from('loan_payments').select('*').order('date',{ascending:false}).order('created_at',{ascending:false}).limit(3000)]);
    if(a.error)throw a.error;S.loans=(a.data||[]).map(loanRow);S.lpay=b.error?[]:(b.data||[]).map(payRow);S.loansErr=null;render();runLoans()}
  catch(e){console.warn('loans',e);S.loansErr=/does not exist|could not find the table|PGRST205|42P01/i.test((e.code||'')+' '+(e.message||''))?'setup':'net';rLoans()}}
/* EMIs on auto-debit are counted as paid on their due date */
let lnBusy=false;
async function runLoans(){
  if(lnBusy||!S.uid||!navigator.onLine||S.lnDay===today())return;lnBusy=true;S.lnDay=today();let n=0;
  try{
    for(const l of S.loans.filter(l=>l.status==='active'&&l.kind!=='card'&&l.auto&&l.emi>0&&l.next&&l.next<=today()&&l.bal>0)){
      let due=l.next,bal=l.bal;const rows=[],r=mRate(l);
      while(due<=today()&&rows.length<12&&bal>0){const int=r2(bal*r),amt=r2(Math.min(l.emi,bal+int)),pr=r2(Math.max(0,amt-int));bal=r2(Math.max(0,bal-pr));rows.push({d:due,amt,int,pr,bal});due=addMonths(due,1,l.dueDay)}
      const upd={outstanding:bal,next_due:due,updated_at:new Date().toISOString()};if(bal<=0)upd.status='closed';
      const{data,error}=await S.sb.from('loans').update(upd).eq('id',l.id).eq('next_due',l.next).select();
      if(error||!data?.length)continue;Object.assign(l,loanRow(data[0]));
      for(const x of rows){let tx='';
        if(l.money){tx=newId();await writePatch(ymOf(x.d),{tx:{[tx]:{t:'exp',amt:x.amt,app:l.name,cat:'emi',mode:'Bank transfer',d:x.d,note:'EMI (added by itself)',ts:new Date().toISOString(),pot:'spend',srcNote:''}}})}
        const p=await S.sb.from('loan_payments').insert({user_id:S.uid,loan_id:l.id,date:x.d,amount:x.amt,kind:'emi',interest:x.int,principal:x.pr,balance_after:x.bal,tx_id:tx}).select().single();
        if(!p.error)S.lpay.unshift(payRow(p.data));n++}}
    if(n){toast(`Counted ${n} EMI${n>1?'s':''} as paid`);[...S.loaded].forEach(load)}
  }catch(e){console.warn('loans due',e);S.lnDay=null}finally{lnBusy=false;rLoans()}}

/* screen */
function rLoans(){
  if(!$('#lnList'))return;
  const act=S.loans.filter(l=>l.status==='active'),closed=S.loans.filter(l=>l.status!=='active'&&l.kind!=='card_emi'),loansA=act.filter(l=>l.kind!=='card'),cards=act.filter(l=>l.kind==='card'),cEmis=act.filter(l=>l.kind==='card_emi'),plainL=loansA.filter(l=>l.kind!=='card_emi');
  rDue();if(S.view!=='loans')return;
  if(S.loansErr==='setup'){$('#lnTot').innerHTML='';$('#lnAdvice').innerHTML='<div class="alert"><b>One step left:</b> the Loans tab needs its database table. In Supabase, open <b>SQL Editor</b>, paste in everything from <code>supabase/update-3-loans.sql</code>, click <b>Run</b>, then reload Roz.</div>';$('#lnList').innerHTML='';$('#lnDue').innerHTML='';return}
  const infos=new Map(S.loans.map(l=>[l.id,loanInfo(l)]));
  const emis=loansA.reduce((a,l)=>a+l.emi,0),cardDue=cards.reduce((a,l)=>a+l.bal,0),intLeft=loansA.reduce((a,l)=>{const i=infos.get(l.id).intLeft;return a+(isFinite(i)?i:0)},0);
  const frees=loansA.map(l=>infos.get(l.id).freeBy).filter(Boolean).sort(),freeBy=frees[frees.length-1];
  $('#lnTot').innerHTML=`<div class="pot"><span class="lbl">Total you owe</span><b class="loss">${inr(loansOwed())}</b><span class="lbl">${act.length?act.length+' active · '+[plainL.length?plainL.length+' loan'+(plainL.length>1?'s':''):'',cards.length?cards.length+' card'+(cards.length>1?'s':''):'',cEmis.length?cEmis.length+' card EMI'+(cEmis.length>1?'s':''):''].filter(Boolean).join(', '):'nothing added yet'}</span></div>
    <div class="pot"><span class="lbl">EMIs each month</span><b>${inr(emis)}</b><span class="lbl">${cEmis.length?'incl. card EMIs '+inr(cEmis.reduce((a,l)=>a+l.emi,0))+' · ':''}${cardDue?'plus card bills '+inr(cardDue):'no card bill due'}</span></div>
    <div class="pot"><span class="lbl">Interest still to pay</span><b>${inr(intLeft)}</b><span class="lbl">on loans, if you pay just the EMI</span></div>
    <div class="pot"><span class="lbl">Debt-free by</span><b>${freeBy?esc(monLbl(freeBy)):'–'}</b><span class="lbl">${freeBy?'when the last loan ends':'add a loan with its EMI'}</span></div>`;
  const order=act.filter(l=>l.bal>0).sort((a,b)=>b.rate-a.rate),tips=[];
  if(order.length>1)tips.push(`<div><b>Got extra money? Pay in this order</b>${order.map(l=>`${esc(l.name)} (${l.kind==='card_emi'&&!l.rate?'no-cost EMI, 0%':l.kind==='card'?r2(l.rate/12)+'% a month, about '+Math.round(l.rate)+'% a year':r2(l.rate)+'% a year'})`).join(' → ')}. The highest interest costs you the most, so clearing it first saves the most.</div>`);
  if(cards.some(l=>l.bal>0))tips.push(`<div class="warn"><b>Pay card bills in full</b>A card bill that is not paid in full is charged interest on the whole bill, not just the unpaid part, and you lose the interest-free days on new spends. Paying only the minimum keeps you in debt for years.</div>`);
  $('#lnAdvice').innerHTML=tips.length?`<div class="ins">${tips.join('')}</div>`:'';
  const due=act.filter(l=>l.bal>0&&l.next&&daysTo(l.next)<=7&&!(l.auto&&daysTo(l.next)>=0&&l.kind!=='card')).sort((a,b)=>a.next<b.next?-1:1);
  $('#lnDue').innerHTML=due.length?`<div class="due"><b>Coming up</b>${due.map(l=>`<span>${esc(l.name)} ${inr(l.kind==='card'?l.bal:l.emi)} · ${whenTxt(l.next)}</span>`).join('')}</div>`:'';
  if(!S.loans.length){$('#lnList').innerHTML=`<div class="pan ln-empty"><h3>Add your loans</h3><p class="note" style="margin-top:0">Start with each one you are paying off. Roz keeps track of what is left, your EMIs and the interest.</p><div class="ln-start">${Object.entries(LKIND).map(([k,n])=>`<button type="button" class="ghost" data-lnew="${k}"><b>${n}</b><small>${k==='card'?'bill, minimum due, limit':k==='home'?'e.g. LIC Housing Finance':'EMI, rate, months left'}</small></button>`).join('')}</div></div>`;rWhatIfLoan();return}
  const fy=fyStart();
  const card=l=>{const i=infos.get(l.id),isCard=l.kind==='card',done=l.status!=='active';
    const paysFY=S.lpay.filter(p=>p.loan===l.id&&p.d>=fy&&(p.kind==='emi'||p.kind==='extra'));
    const fact=(k,v,s)=>`<div><span class="lbl">${k}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`;
    let facts='',extra='',bar='';
    if(isCard){const kids=S.loans.filter(x=>x.kind==='card_emi'&&x.card===l.id),kA=kids.filter(x=>x.status==='active'),blocked=kA.reduce((a,x)=>a+x.bal,0),u=l.limit>0?(l.bal+blocked)/l.limit:null;
      bar=u!=null?`<div class="bar"><i class="${u>.3?'hi':''}" style="width:${Math.min(100,u*100).toFixed(1)}%"></i></div><div class="lbl">Using ${Math.round(u*100)}% of your ${inr(l.limit)} limit${blocked?' (EMIs hold '+inr(blocked)+' of it)':''}${u>.3?' · keeping it under 30% is better for your credit score':''}</div>`:'';
      facts=fact('Pay by',l.next?esc(nice(l.next)):'–',l.next?whenTxt(l.next):'')+fact('Minimum due',inr(l.min))+fact('Interest',r2(l.rate/12)+'% a month','about '+Math.round(l.rate)+'% a year');
      extra=l.bal>0?`<p class="note">Pay ${inr(l.bal)} in full and you pay no interest. Pay less and the bank charges about ${inr(i.intMonth)} a month in interest, plus GST, until it is cleared.</p>`:'<p class="note">No bill right now. When your next statement comes, tap <b>New bill</b>.</p>'
      {const emiNow=kA.filter(x=>x.next&&l.next&&x.next<=l.next).reduce((q,x)=>q+Math.min(x.emi,x.bal),0);
        if(blocked>0&&l.bal>=blocked)extra+=`<div class="alert">Your bill of ${inr(l.bal)} looks like it includes the full EMI amounts (${inr(blocked)} still to repay). This month only ${inr(emiNow||kA.reduce((q,x)=>q+Math.min(x.emi,x.bal),0))} of EMIs is due. <button type="button" class="ghost sm" data-lpay="${esc(l.id)}" data-m="statement">Fix the bill</button></div>`;
        else if(emiNow>0&&l.bal>0)extra+=`<p class="note">This bill: spends ${inr(Math.max(0,l.bal-emiNow))} + EMIs ${inr(emiNow)}.</p>`}
      extra+=`<div class="ce-box"><div class="flex"><b>EMIs on this card</b><span class="sp"></span>${done?'':`<button type="button" class="ghost sm" data-cenew="${esc(l.id)}">+ Add EMI</button>`}</div>${kids.length?kids.map(x=>{const xi=infos.get(x.id),fin=x.status!=='active'||x.bal<=0,paidN=x.tenure&&isFinite(xi.left)?Math.max(0,x.tenure-xi.left):null;
        return`<div class="row ce${fin?' fin':''}"><div>${esc(x.name)}<small>${fin?'finished':`${inr(x.emi)} a month · ${isFinite(xi.left)?num(xi.left)+(x.tenure?' of '+x.tenure:'')+' left':'–'}${xi.freeBy?' · ends '+esc(monLbl(xi.freeBy)):''} · ${x.rate?r2(x.rate)+'% a year':'no-cost'}`}</small>${x.tenure&&!fin&&paidN!=null?`<div class="bar sm"><i style="width:${(paidN/x.tenure*100).toFixed(1)}%"></i></div>`:''}</div><span class="amt ${fin?'gain':'loss'}">${fin?'done':inr(x.bal)}</span><span><button type="button" class="x sm" data-ceedit="${esc(x.id)}">Edit</button><button type="button" class="x sm" data-ldel="${esc(x.id)}" aria-label="Delete ${esc(x.name)}">✕</button></span></div>`}).join(''):'<p class="note" style="margin:6px 0 0">Bought something on EMI with this card? Add it here. Roz counts one EMI on each card bill and shows how many are left.</p>'}${kA.length?`<p class="note" style="margin:8px 0 0">These EMIs come on your card bill, so pay them with <b>Pay bill</b>. They still owe ${inr(blocked)}, and ${inr(kA.reduce((a,x)=>a+Math.min(x.emi,x.bal),0))} of each bill is EMIs.</p>`:''}</div>`;}
    else{
      bar=i.paidPct!=null?`<div class="bar"><i style="width:${(i.paidPct*100).toFixed(1)}%"></i></div><div class="lbl">${Math.round(i.paidPct*100)}% paid off of ${inr(l.prin)}</div>`:'';
      facts=fact('EMI',inr(l.emi),l.auto?'auto-debit':'')+fact('Next EMI',l.next&&!done?esc(nice(l.next)):'–',l.next&&!done?whenTxt(l.next):'')+fact('EMIs left',done?'0':isFinite(i.left)?num(i.left):'–',done?'':isFinite(i.left)?yrsTxt(i.left):'EMI is too low to clear it')+fact('Debt-free by',i.freeBy&&!done?esc(monLbl(i.freeBy)):'–')+fact('Interest still to pay',done?inr(0):isFinite(i.intLeft)?inr(i.intLeft):'–')+fact('Rate',r2(l.rate)+'% a year');
      const fyInt=paysFY.reduce((a,p)=>a+p.int,0),fyPr=paysFY.reduce((a,p)=>a+p.prin,0);
      if(l.kind==='home')extra=`<p class="note">This financial year (from 1 Apr): interest paid ${inr(fyInt)}, principal paid ${inr(fyPr)}. For a home you live in, the old tax regime lets you claim interest up to ₹2 lakh a year, and principal within the ₹1.5 lakh savings limit. The new tax regime gives no deduction for it. Ask your lender for the yearly interest certificate when you file.</p>`;
      else if(paysFY.length)extra=`<p class="note">Paid this financial year: ${inr(fyInt+fyPr)} (interest ${inr(fyInt)}).</p>`}
    const btns=done?`<button type="button" class="ghost sm" data-lhist="${esc(l.id)}">History</button>`:isCard?`<button type="button" class="sm" data-lpay="${esc(l.id)}" data-m="card_pay">Pay bill</button><button type="button" class="ghost sm" data-lpay="${esc(l.id)}" data-m="statement">New bill</button><button type="button" class="ghost sm" data-lhist="${esc(l.id)}">History</button>`
      :`<button type="button" class="sm" data-lpay="${esc(l.id)}" data-m="emi">Pay EMI</button><button type="button" class="ghost sm" data-lpay="${esc(l.id)}" data-m="extra">Extra payment</button><button type="button" class="ghost sm" data-lhist="${esc(l.id)}">History</button>`;
    return`<div class="pan ln ${esc(l.kind)}${done?' closed':''}"><div class="flex"><span class="ln-tag">${esc(LKIND[l.kind]||'Loan')}</span>${done?'<span class="ln-tag ok">Paid off</span>':''}<span class="sp"></span><span class="note">${esc(l.lender)}</span></div>
      <h3 style="margin:10px 0 0">${esc(l.name)}</h3><div class="ln-big"><b class="${l.bal>0?'loss':'gain'}">${inr(l.bal)}</b><span class="lbl">${isCard?'bill to pay':'still to repay'}</span></div>${bar}
      <div class="ln-facts">${facts}</div>${extra}${l.note?`<p class="note">${esc(l.note)}</p>`:''}
      <div class="flex ln-act">${btns}<span class="sp"></span><button type="button" class="x sm" data-ledit="${esc(l.id)}">Edit</button><button type="button" class="x sm" data-ldel="${esc(l.id)}" aria-label="Delete ${esc(l.name)}">✕</button></div></div>`};
  $('#lnList').innerHTML=[...act.filter(l=>l.kind!=='card_emi'),...closed].map(card).join('');rWhatIfLoan()}
function rWhatIfLoan(){if(S.view!=='loans')return;const opts=S.loans.filter(l=>l.status==='active'&&l.kind!=='card'&&l.bal>0),sel=$('#wfLoan'),cur=sel.value;
  sel.innerHTML=opts.length?opts.map(l=>`<option value="${esc(l.id)}">${esc(l.name)}${l.kind==='card_emi'?' (card EMI)':''}</option>`).join(''):'<option value="">Add a loan first</option>';if(opts.some(l=>l.id===cur))sel.value=cur;
  const l=opts.find(x=>x.id===sel.value);if(!l){$('#wfOut').innerHTML='<p class="note">Works for personal and home loans once they have an EMI.</p>';return}
  const once=Math.max(0,+$('#wfOnce').value||0),em=Math.max(0,+$('#wfMonth').value||0),a=payoff(l.bal,l.rate,l.emi),b=payoff(l.bal,l.rate,l.emi+em,once);
  if(!isFinite(a.m)){$('#wfOut').innerHTML='<p class="note">The EMI for this loan is lower than its monthly interest. Check the EMI and rate with Edit.</p>';return}
  if(!once&&!em){$('#wfOut').innerHTML=`<p class="note">Right now: ${yrsTxt(a.m)} to go and ${inr(a.int)} interest. Type an extra amount above to compare.</p>`;return}
  const first=l.next||today(),endB=b.m?addMonths(first,b.m-1,l.dueDay):null;
  $('#wfOut').innerHTML=`<div class="pots"><div class="pot"><span class="lbl">Finishes</span><b class="gain">${num(a.m-b.m)} months sooner</b><span class="lbl">${endB?'in '+esc(monLbl(endB)):'right away'} instead of ${yrsTxt(a.m)} from now</span></div><div class="pot"><span class="lbl">Interest saved</span><b class="gain">${inr(a.int-b.int)}</b><span class="lbl">you'd pay ${inr(b.int)} instead of ${inr(a.int)}</span></div></div><p class="note" style="margin-top:8px">Assumes the same rate and that the lender cuts the loan period, not the EMI. Most banks charge no fee for prepaying a floating-rate home loan; check your loan terms.</p>`}
['#wfLoan','#wfOnce','#wfMonth'].forEach(s=>$(s).addEventListener('input',rWhatIfLoan));

/* add and edit */
function setLKind(k){S.lk=k;const card=k==='card';document.querySelectorAll('#lnKindSeg button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));
  document.querySelectorAll('#lnForm [data-ln]').forEach(el=>el.hidden=(el.dataset.ln==='card')!==card);
  $('#lnRateLbl').textContent=card?'Interest % per month':'Interest % per year';$('#lnRate').placeholder=card?'3.5':k==='home'?'8.5':'12';
  $('#lnBalLbl').textContent=card?'Bill amount (what you owe now) ₹':'Still to repay now ₹';$('#lnBal').placeholder=card?'':'empty = Roz works it out';
  $('#lnDueLbl').textContent=card?'Pay by (day of month)':'EMI date (day of month)';$('#lnLenderLbl').textContent=card?'Bank':'Lender';
  $('#lnLender').placeholder=k==='home'?'LIC Housing Finance':card?'HDFC Bank':'Bajaj Finance';$('#lnName').placeholder=card?'e.g. HDFC Millennia card':k==='home'?'e.g. LIC home loan':'e.g. Bajaj personal loan';
  $('#lnMoneyLbl').textContent=card?'Add bill payments to Money as a spend':'Add each EMI to Money as a spend (EMI and loans)';if(!S.lnEdit)$('#lnMoney').checked=!card;
  $('#lnHint').textContent=card?'Your card spends are usually already in Money, so bill payments are not added again unless you tick the box. Tap New bill each month when the statement comes.'
    :(k==='home'?'Your lender\'s app or yearly statement shows the rate, EMI and amount left (for LIC Housing Finance, its customer portal). ':'Your loan app or agreement shows these. ')+'If you leave "Still to repay" empty, Roz works it out from the amount, rate, start date and period.'}
document.querySelector('#lnKindSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setLKind(b.dataset.k)});
$('#lnEmiCalc').onclick=()=>{const card=S.lk==='card',P=+$('#lnPrin').value||0,n=+$('#lnTenure').value||0,rate=+$('#lnRate').value||0;
  if(card||!P||!n){$('#lnMsg').textContent='Fill in the loan amount, interest and period first.';return}$('#lnEmi').value=Math.round(emiFor(P,rate,n));$('#lnMsg').textContent=''};
function resetLoan(){S.lnEdit=null;['#lnName','#lnLender','#lnLimit','#lnPrin','#lnRate','#lnStart','#lnTenure','#lnEmi','#lnBal','#lnMin','#lnDueDay','#lnNote'].forEach(s=>$(s).value='');
  $('#lnAuto').checked=false;$('#lnFormTitle').textContent='Add a loan';$('#lnCancel').hidden=true;$('#lnSave').textContent='Save';$('#lnMsg').textContent='';setLKind(S.lk||'card')}
$('#lnCancel').onclick=resetLoan;
$('#lnForm').addEventListener('submit',async e=>{e.preventDefault();const k=S.lk,card=k==='card',v=s=>Math.max(0,+$(s).value||0),old=S.lnEdit?S.loans.find(x=>x.id===S.lnEdit):null,msg=t=>{$('#lnMsg').textContent=t};
  const lender=$('#lnLender').value.trim().slice(0,80),name=($('#lnName').value.trim()||(lender?lender+' '+(card?'card':LKIND[k].toLowerCase()):LKIND[k])).slice(0,80);
  const rate=r2(card?v('#lnRate')*12:v('#lnRate'));if(rate>=99){msg(card?'Interest per month looks too high. Cards charge about 3 to 4% a month.':'Interest looks too high. Type the yearly rate, e.g. 8.5.');return}
  const dueDay=Math.min(31,Math.round(v('#lnDueDay')))||null,prin=card?0:v('#lnPrin'),tenure=card?null:(Math.min(600,Math.round(v('#lnTenure')))||null),start=card?null:($('#lnStart').value||null);
  let emi=card?0:v('#lnEmi');if(!card&&!emi&&prin&&tenure)emi=r2(emiFor(prin,rate,tenure));
  let bal=$('#lnBal').value===''?null:v('#lnBal');
  if(!card&&bal==null){if(prin&&emi&&start)bal=r2(balAfter(prin,rate,emi,emisPaid(start,dueDay,today())));else if(prin)bal=prin}
  if(card&&bal==null)bal=0;
  if(!card&&bal==null){msg('Type what is still to repay, or the loan amount with its start date.');return}
  if(!card&&bal>0&&!(emi>0)){msg('Add the monthly EMI, or the loan period so Roz can work it out.');return}
  const keepNext=old&&old.dueDay===dueDay&&old.next;
  const next=keepNext?old.next:dueDay?dueFrom(dueDay,addDays(today(),card?0:1)):null;
  const row={kind:k,name,lender,principal:r2(prin),rate,tenure_months:tenure,start_date:start,emi:r2(emi),due_day:dueDay,next_due:next,outstanding:r2(bal),credit_limit:card?r2(v('#lnLimit')):0,min_due:card?r2(v('#lnMin')):0,
    auto_emi:!card&&$('#lnAuto').checked,log_money:$('#lnMoney').checked,status:!card&&bal<=0?'closed':'active',note:$('#lnNote').value.trim().slice(0,200),updated_at:new Date().toISOString()};
  $('#lnSave').disabled=true;
  try{const q=old?S.sb.from('loans').update(row).eq('id',old.id).select().single():S.sb.from('loans').insert({...row,user_id:S.uid}).select().single();
    const{data,error}=await q;if(error){if(/does not exist|could not find the table/i.test(error.message||'')){S.loansErr='setup';rLoans();msg('Run update-3-loans.sql in Supabase first.');return}failed(error);return}
    const l=loanRow(data),i=S.loans.findIndex(x=>x.id===l.id);if(i>=0)S.loans[i]=l;else S.loans.push(l);
    toast(old?'Loan updated':(card?'Card added':'Loan added'));resetLoan();rLoans();snapDay();scrollTo({top:0,behavior:'smooth'})}
  finally{$('#lnSave').disabled=false}});
function editLoan(l){S.lnEdit=l.id;setLKind(l.kind);const set=(s,x)=>$(s).value=x??'';
  set('#lnName',l.name);set('#lnLender',l.lender);set('#lnLimit',l.limit||'');set('#lnPrin',l.prin||'');set('#lnRate',l.kind==='card'?r2(l.rate/12):l.rate);set('#lnStart',l.start||'');set('#lnTenure',l.tenure||'');set('#lnEmi',l.emi||'');
  set('#lnBal',l.bal);set('#lnMin',l.min||'');set('#lnDueDay',l.dueDay||'');set('#lnNote',l.note);$('#lnAuto').checked=l.auto;$('#lnMoney').checked=l.money;
  $('#lnFormTitle').textContent='Edit '+l.name;$('#lnCancel').hidden=false;$('#lnSave').textContent='Save changes';$('#lnMsg').textContent='';$('#lnFormPan').scrollIntoView({behavior:'smooth',block:'start'})}

/* EMIs on a credit card (a purchase turned into monthly EMIs). Each is a row in loans with kind card_emi and card_id = the card. */
let ceCard=null,ceEdit=null;
function ceCalc(){const f=$('#ceForm'),P=+f.amt.value||0,n=Math.round(+f.n.value||0),rate=+f.rate.value||0,paid=Math.min(n,Math.max(0,Math.round(+f.paid.value||0)));
  const emi=+f.emi.value||r2(emiFor(P,rate,n)),bal=f.bal.value!==''?+f.bal.value:(P&&n&&emi?r2(balAfter(P,rate,emi,paid)):null);
  $('#ceOut').textContent=P&&n?`EMI about ${inr(emi)} a month · ${n-paid} left · still to repay ${bal==null?'–':inr(bal)}`+(rate?` · interest in total about ${inr(Math.max(0,emi*n-P))}`:' · no extra interest'):'';
  f.emi.placeholder=P&&n?String(Math.round(emiFor(P,rate,n))):'worked out for you';return{P,n,rate,paid,emi,bal}}
function openCe(card,x){ceCard=card;ceEdit=x||null;const f=$('#ceForm');f.reset();
  $('#ceTitle').textContent=x?'Edit card EMI':'Add EMI on '+card.name;
  if(x){f.what.value=x.name;f.amt.value=x.prin||'';f.rate.value=x.rate||'';f.n.value=x.tenure||'';f.emi.value=x.emi||'';f.bal.value=x.bal;const i=loanInfo(x);f.paid.value=x.tenure&&isFinite(i.left)?Math.max(0,x.tenure-i.left):''}
  $('#ceMsg').textContent='';$('#ceBox').hidden=false;ceCalc();setTimeout(()=>f.what.focus(),30)}
$('#ceForm').addEventListener('input',e=>{if(e.target.name!=='bal'&&e.target.name!=='what'&&!ceEdit)$('#ceForm').bal.value='';ceCalc()});
$('#ceCancel').onclick=()=>{$('#ceBox').hidden=true;ceCard=ceEdit=null};
$('#ceForm').addEventListener('submit',async e=>{e.preventDefault();const f=$('#ceForm'),card=ceCard,old=ceEdit;if(!card)return;const c=ceCalc(),msg=t=>$('#ceMsg').textContent=t;
  if(!(c.P>0)||!(c.n>0)){msg('Add the amount and the number of EMIs.');return}if(c.rate>=60){msg('Type the yearly rate, e.g. 15. Use 0 for a no-cost EMI.');return}
  const emi=r2(c.emi),bal=r2(c.bal??c.P);if(!(emi>0)){msg('Add the monthly EMI.');return}
  const next=old?.next||card.next||(card.dueDay?dueFrom(card.dueDay,addDays(today(),1)):addMonths(today(),1));
  const row={kind:'card_emi',card_id:card.id,name:(f.what.value.trim()||'EMI on '+card.name).slice(0,80),lender:card.name.slice(0,80),principal:r2(c.P),rate:r2(c.rate),tenure_months:Math.min(600,c.n),start_date:null,emi,due_day:card.dueDay||+next.slice(8),next_due:next,outstanding:bal,credit_limit:0,min_due:0,auto_emi:true,log_money:false,status:bal>0?'active':'closed',note:'',updated_at:new Date().toISOString()};
  $('#ceGo').disabled=true;
  try{const q=old?S.sb.from('loans').update(row).eq('id',old.id).select().single():S.sb.from('loans').insert({...row,user_id:S.uid}).select().single();
    const{data,error}=await q;if(error){if(/card_id|loans_kind_check|violates check|column/i.test(error.message||'')){msg('One step left: run supabase/update-8-card-emi.sql in Supabase SQL Editor, then try again.');return}failed(error);return}
    const l=loanRow(data),i=S.loans.findIndex(x=>x.id===l.id);if(i>=0)S.loans[i]=l;else S.loans.push(l);
    $('#ceBox').hidden=true;ceCard=ceEdit=null;toast(old?'Card EMI updated':'Card EMI added');rLoans();snapDay()}
  finally{$('#ceGo').disabled=false}});
$('#lnList').addEventListener('click',e=>{const b=e.target.closest('[data-cenew],[data-ceedit]');if(!b)return;
  if(b.dataset.cenew){const c=S.loans.find(x=>x.id===b.dataset.cenew);if(c)openCe(c)}else{const x=S.loans.find(y=>y.id===b.dataset.ceedit),c=x&&S.loans.find(y=>y.id===x.card);if(x)openCe(c||{id:x.card,name:x.lender,next:x.next,dueDay:x.dueDay},x)}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#ceBox').hidden)$('#ceCancel').click()});

/* payments */
let lpCur=null;
function lpPreview(){if(!lpCur)return;const{l,m}=lpCur,a=Math.max(0,+$('#lpAmt').value||0),r=mRate(l);let t='';
  if(m==='emi'){const int=Math.min(a,l.bal*r),pr=Math.min(l.bal,a-int);t=a?`About ${inr(int)} goes to interest and ${inr(pr)} to the loan. Left to repay after this: ${inr(l.bal-pr)}.`:''}
  else if(m==='extra'){const pr=Math.min(l.bal,a),x=payoff(l.bal,l.rate,l.emi),y=payoff(l.bal,l.rate,l.emi,pr);t=a?`All of it goes to the loan. Left to repay: ${inr(l.bal-pr)}.`+(isFinite(x.m)&&isFinite(y.m)?` That is about ${num(x.m-y.m)} fewer EMIs and ${inr(x.int-y.int)} less interest, if the lender cuts the period.`:''):''}
  else if(m==='card_pay')t=!a?'':a>=l.bal?'That clears the bill, so no interest.':`${inr(l.bal-a)} stays unpaid. The bank charges interest on the whole bill, about ${inr(l.bal*r)} a month, until it is cleared.`+(l.min&&a<l.min?' This is below the minimum due, so a late fee may apply too.':'');
  $('#lpSplit').textContent=t}
function openPay(l,m){lpCur={l,m};const isCard=l.kind==='card';
  $('#lpTitle').textContent=m==='emi'?'Pay EMI':m==='extra'?'Extra payment':m==='card_pay'?'Pay card bill':'New card bill';
  $('#lpText').textContent=m==='statement'?`Type the "Total amount due" on your new ${l.name} statement. It already includes this month's card EMIs. Don't use "total outstanding", which also counts EMI amounts that are not billed yet.`:`${l.name} · ${inr(l.bal)} ${isCard?'bill':'left to repay'}`;
  $('#lpAmt').value=m==='emi'?Math.min(l.emi,r2(l.bal*(1+mRate(l))))||'':m==='card_pay'?(l.bal||''):'';
  $('#lpDate').value=m==='emi'&&l.next&&l.next<=today()?l.next:today();
  $('#lpMinWrap').hidden=$('#lpDueWrap').hidden=m!=='statement';$('#lpMin').value='';$('#lpDue').value=l.dueDay?dueFrom(l.dueDay,addDays(today(),1)):'';
  $('#lpMoneyWrap').hidden=m==='statement';$('#lpMoney').checked=l.money;
  $('#lpQuick').innerHTML=m==='card_pay'?[['Full bill',l.bal],['Minimum',l.min]].filter(x=>x[1]>0).map(([k,a])=>`<button type="button" data-a="${a}">${k} ${inr(a)}</button>`).join(''):'';
  $('#lpGo').textContent=m==='statement'?'Save bill':'Save payment';$('#lpBox').hidden=false;lpPreview();setTimeout(()=>$('#lpAmt').focus(),30)}
$('#lpQuick').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b){$('#lpAmt').value=b.dataset.a;lpPreview()}});
$('#lpAmt').addEventListener('input',lpPreview);
$('#lpCancel').onclick=()=>{$('#lpBox').hidden=true;lpCur=null};
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#lpBox').hidden)$('#lpCancel').click();if(!$('#lhBox').hidden)$('#lhClose').click()}});
$('#lpForm').addEventListener('submit',async e=>{e.preventDefault();if(!lpCur)return;const{l,m}=lpCur,amt=r2(Math.max(0,+$('#lpAmt').value||0)),d=$('#lpDate').value||today();
  if(!(amt>0)&&m!=='statement'){$('#lpAmt').focus();return}
  if(!navigator.onLine){toast('Loans need an internet connection to save.');return}
  const r=mRate(l);let int=0,pr=0,bal=l.bal,next=l.next;
  if(m==='emi'){int=r2(Math.min(amt,bal*r));pr=r2(Math.min(bal,amt-int));bal=r2(bal-pr)}
  else if(m==='extra'||m==='card_pay'){pr=r2(Math.min(bal,amt));bal=r2(bal-pr)}
  else bal=amt;
  if((m==='emi'||(m==='card_pay'&&(amt>=l.min||bal<=0)))&&l.dueDay){const base=l.next||dueFrom(l.dueDay,d);if(base<=addDays(d,25))next=addMonths(base,1,l.dueDay)}
  if(m==='statement'&&$('#lpDue').value)next=$('#lpDue').value;
  $('#lpGo').disabled=true;
  try{let tx='';
    if($('#lpMoney').checked&&m!=='statement'){tx=newId();await writePatch(ymOf(d),{tx:{[tx]:{t:'exp',amt,app:l.name,cat:'emi',mode:'Bank transfer',d,note:m==='emi'?'EMI':m==='extra'?'Extra loan payment':'Card bill paid',ts:new Date().toISOString(),pot:'spend',srcNote:''}}})}
    const upd={outstanding:bal,next_due:next,updated_at:new Date().toISOString()};if(m==='statement')upd.min_due=r2(+$('#lpMin').value||0);if(l.kind!=='card'&&bal<=0)upd.status='closed';
    const{data,error}=await S.sb.from('loans').update(upd).eq('id',l.id).select().single();if(error){failed(error);return}
    const p=await S.sb.from('loan_payments').insert({user_id:S.uid,loan_id:l.id,date:d,amount:amt,kind:m,interest:int,principal:pr,balance_after:bal,tx_id:tx}).select().single();
    if(p.error)console.warn(p.error);else S.lpay.unshift(payRow(p.data));
    Object.assign(l,loanRow(data));$('#lpBox').hidden=true;lpCur=null;
    toast(m==='statement'?'New bill saved':bal<=0&&l.kind!=='card'?'Loan paid off. Well done!':'Payment saved'+(tx?' and added to Money':''));
    if(tx)load(ymOf(d));rLoans();snapDay()}
  catch(err){failed(err)}finally{$('#lpGo').disabled=false}});
/* history, with undo for the latest entry */
const PKIND={emi:'EMI',extra:'Extra payment',card_pay:'Bill paid',statement:'New bill'};
function openHist(l){const ps=S.lpay.filter(p=>p.loan===l.id);$('#lhTitle').textContent=l.name;
  $('#lhOut').innerHTML=ps.length?ps.map((p,i)=>`<div class="row"><div>${PKIND[p.kind]||p.kind}<small>${esc(nice(p.d))} ${p.d.slice(0,4)}${p.int?' · interest '+inr(p.int):''}${p.kind!=='statement'?' · left '+inr(p.bal):''}${p.tx?' · in Money':''}</small></div><span class="amt ${p.kind==='statement'?'exp':'sav'}">${inr(p.amt)}</span><span>${i===0?`<button type="button" class="x sm" data-lundo="${esc(p.id)}">Undo</button>`:''}</span></div>`).join(''):'<p class="note">No payments yet.</p>';
  $('#lhBox').hidden=false}
$('#lhClose').onclick=()=>{$('#lhBox').hidden=true};
$('#lhOut').addEventListener('click',async e=>{const b=e.target.closest('[data-lundo]');if(!b)return;const p=S.lpay.find(x=>x.id===b.dataset.lundo),l=p&&S.loans.find(x=>x.id===p.loan);if(!l)return;
  const prev=S.lpay.find(x=>x.loan===l.id&&x.id!==p.id);
  const bal=p.kind==='statement'?(prev?prev.bal:l.bal):r2(l.bal+p.prin);
  const next=(p.kind==='emi'||p.kind==='card_pay')&&l.next&&l.dueDay?addMonths(l.next,-1,l.dueDay):l.next;
  const{data,error}=await S.sb.from('loans').update({outstanding:bal,next_due:next,status:'active',updated_at:new Date().toISOString()}).eq('id',l.id).select().single();if(error){failed(error);return}
  const del=await S.sb.from('loan_payments').delete().eq('id',p.id);if(del.error){failed(del.error);return}
  if(p.tx){try{await writePatch(ymOf(p.d),{tx:{[p.tx]:null}});load(ymOf(p.d))}catch(err){console.warn(err)}}
  Object.assign(l,loanRow(data));S.lpay=S.lpay.filter(x=>x.id!==p.id);toast('Undone'+(p.tx?', and removed from Money':''));openHist(l);rLoans();snapDay()});
$('#lnList').addEventListener('click',async e=>{const b=e.target.closest('[data-lpay],[data-lhist],[data-ledit],[data-ldel],[data-lnew]');if(!b)return;
  if(b.dataset.lnew){resetLoan();setLKind(b.dataset.lnew);$('#lnFormPan').scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>$('#lnName').focus(),300);return}
  const id=b.dataset.lpay||b.dataset.lhist||b.dataset.ledit||b.dataset.ldel,l=S.loans.find(x=>x.id===id);if(!l)return;
  if(b.dataset.lpay)openPay(l,b.dataset.m);else if(b.dataset.lhist)openHist(l);else if(b.dataset.ledit)editLoan(l);
  else{const r=await ask('Delete '+l.name+'?','This removes it'+(l.kind==='card'&&S.loans.some(x=>x.card===l.id)?', the EMIs on it':'')+' and its payment history from Loans. Entries already added to Money stay there.',[{label:'Delete it',value:'yes'},{label:'Keep it',value:'no'}]);
    if(!r||r.pot!=='yes')return;const{error}=await S.sb.from('loans').delete().eq('id',l.id);if(error){failed(error);return}
    S.loans=S.loans.filter(x=>x.id!==l.id&&x.card!==l.id);S.lpay=S.lpay.filter(x=>x.loan!==l.id);if(S.lnEdit===l.id)resetLoan();toast('Deleted');rLoans();snapDay()}});
setLKind('card');

/* sign-in, profile and admin */
const initial=n=>(String(n||'?').trim()[0]||'?').toUpperCase();
function showWho(){$('#whoAv').textContent=initial(S.prof.name||S.email);$('#whoAv').style.background=colorFor(S.uid);$('#who').textContent=S.prof.name||S.email||'';$('#whoBox').hidden=false}
function showLogin(recovery){$('#gate').hidden=true;$('#login').hidden=false;$('#signin').hidden=!!recovery;$('#newpass').hidden=!recovery;
  $('#loginTitle').textContent=recovery?'Set a new password':'Welcome to Roz';$('#loginSub').textContent=recovery?'Choose a password you will remember.':'Sign in with the email and password your admin gave you.'}
async function enter(user){
  if(S.uid===user.id)return;
  if(window.ROZX&&!(await ROZX.gate(user)))return;if(S.uid===user.id)return;
  S.uid=user.id;S.email=user.email;S.months={};S.loaded=new Set();yearData=[];
  const{data,error}=await S.sb.from('profiles').select('full_name,role,goals').eq('id',user.id).maybeSingle();
  if(error)console.error(error);
  const cached=error?readCache():null;
  S.prof=cached?.prof||{name:data?.full_name||'',role:data?.role||'user',goals:data?.goals||{}};if(cached?.inv)S.inv=cached.inv;
  S.pid=user.id;$('#login').hidden=true;$('#gate').hidden=true;showWho();fillGoals();resetTx();resetInv();loadInv();loadLoans();loadExtras();coachCached();instText();remState();vapidState();offState();flushQueue();want(needed());if(!location.hash)location.hash='today';route();if(window.ROZX)ROZX.enter()}
function leave(){try{if(S.uid)localStorage.removeItem(cKey())}catch(_){}S.uid=S.pid=null;S.prof={};S.inv=[];S.invDays=[];S.loans=[];S.lpay=[];S.lnDay=null;S.loansErr=null;S.months={};S.loaded=new Set();yearData=[];$('#whoBox').hidden=true;$('#lPass').value='';if(window.ROZX)ROZX.leave();showLogin(false);route()}
$('#switchBtn').onclick=async()=>{await S.sb.auth.signOut();leave()};
$('#signin').addEventListener('submit',async e=>{e.preventDefault();$('#lGo').disabled=true;$('#lMsg').textContent='Signing in…';
  const{data,error}=await S.sb.auth.signInWithPassword({email:$('#lEmail').value.trim(),password:$('#lPass').value});
  $('#lGo').disabled=false;
  if(error){$('#lMsg').textContent=/banned/i.test(error.message)?'This login has been turned off. Ask your admin.':'Wrong email or password.';return}
  $('#lMsg').textContent='';$('#lPass').value='';enter(data.user)});
$('#lForgot').onclick=async()=>{const email=$('#lEmail').value.trim();if(!email){$('#lMsg').textContent='Type your email above first.';return}
  const{error}=await S.sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin});
  $('#lMsg').textContent=error?'Could not send the email. Ask your admin to reset your password.':'If that email has a login, a reset link is on its way. You can also ask your admin to reset it.'};
$('#newpass').addEventListener('submit',async e=>{e.preventDefault();const a=$('#nPass').value,b=$('#nPass2').value;
  if(a.length<8||a!==b){$('#nMsg').textContent=a!==b?'The two passwords do not match.':'Use at least 8 characters.';return}
  const{data,error}=await S.sb.auth.updateUser({password:a});if(error){$('#nMsg').textContent=error.message;return}
  $('#nPass').value=$('#nPass2').value='';toast('Password saved');enter(data.user)});
$('#ppForm').addEventListener('submit',async e=>{e.preventDefault();const name=$('#ppName').value.trim().slice(0,60);
  const{error}=await S.sb.from('profiles').update({full_name:name}).eq('id',S.uid);if(error){failed(error);return}
  S.prof.name=name;showWho();render();$('#ppMsg').textContent='Saved.'});
$('#pwForm').addEventListener('submit',async e=>{e.preventDefault();const a=$('#pw1').value,b=$('#pw2').value;
  if(a.length<8||a!==b){$('#pwMsg').textContent=a!==b?'The two passwords do not match.':'Use at least 8 characters.';return}
  const{error}=await S.sb.auth.updateUser({password:a});$('#pwMsg').textContent=error?error.message:'Password changed.';if(!error)$('#pw1').value=$('#pw2').value=''});

/* admin */
let users=[];
const fmtDate=d=>d?new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'never';
async function loadUsers(){if(S.prof.role!=='superadmin')return;$('#uCount').textContent='Loading…';$('#uErr').hidden=true;
  try{users=(await api('/api/admin',{action:'list'})).users.sort((a,b)=>(a.name||a.email).localeCompare(b.name||b.email));drawUsers()}
  catch(e){$('#uCount').textContent='';$('#uErr').textContent='Could not load users. '+e.message;$('#uErr').hidden=false}}
function drawUsers(){$('#uCount').textContent=users.length+(users.length===1?' user':' users');
  $('#uTable tbody').innerHTML=users.map(u=>`<tr><td><span class="flex" style="gap:8px"><span class="av" style="width:30px;height:30px;font-size:14px;box-shadow:none;background:${colorFor(u.id)}">${esc(initial(u.name||u.email))}</span>${esc(u.name||'—')}${u.me?' <span class="pill">you</span>':''}</span></td><td>${esc(u.email)}</td><td>${u.role==='superadmin'?'<span class="pill on">Superadmin</span>':'User'}</td><td>${esc(fmtDate(u.lastSignIn))}</td><td>${u.disabled?'<span class="pill off">Turned off</span>':'<span class="pill on">Active</span>'}</td><td>${u.me?'':`<span class="flex" style="gap:4px;flex-wrap:nowrap"><button class="ghost sm" data-act="disable" data-id="${esc(u.id)}" data-v="${u.disabled?0:1}">${u.disabled?'Turn on':'Turn off'}</button><button class="ghost sm" data-act="role" data-id="${esc(u.id)}" data-v="${u.role==='superadmin'?'user':'superadmin'}">${u.role==='superadmin'?'Make user':'Make admin'}</button><button class="x sm" data-act="delete" data-id="${esc(u.id)}" aria-label="Delete user">Delete</button></span>`}</td></tr>`).join('');
  $('#rUser').innerHTML=users.map(u=>`<option value="${esc(u.id)}">${esc((u.name?u.name+' · ':'')+u.email)}</option>`).join('')}
$('#uRefresh').onclick=loadUsers;
$('#uGen').onclick=()=>{const c='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';const a=new Uint32Array(10);crypto.getRandomValues(a);$('#uPass').value=[...a].map(x=>c[x%c.length]).join('')};
$('#uForm').addEventListener('submit',async e=>{e.preventDefault();$('#uGo').disabled=true;$('#uMsg').textContent='Creating…';
  try{await api('/api/admin',{action:'create',name:$('#uName').value,email:$('#uEmail').value,password:$('#uPass').value,role:$('#uRole').value});
    $('#uMsg').textContent='Created '+$('#uEmail').value.trim()+'. Share the email and password with them.';$('#uName').value=$('#uEmail').value=$('#uPass').value='';$('#uRole').value='user';loadUsers()}
  catch(er){$('#uMsg').textContent=er.message}finally{$('#uGo').disabled=false}});
$('#rForm').addEventListener('submit',async e=>{e.preventDefault();$('#rMsg').textContent='Saving…';
  try{await api('/api/admin',{action:'password',id:$('#rUser').value,password:$('#rPass').value});$('#rMsg').textContent='Password changed.';$('#rPass').value=''}catch(er){$('#rMsg').textContent=er.message}});
$('#uTable').addEventListener('click',async e=>{const b=e.target.closest('button[data-act]');if(!b)return;const u=users.find(x=>x.id===b.dataset.id);if(!u)return;
  const act=b.dataset.act;
  if(act==='delete'&&!confirm('Delete '+(u.name||u.email)+' and all of their data? This cannot be undone.'))return;
  if(act==='role'&&!confirm((b.dataset.v==='superadmin'?'Make ':'Remove admin rights from ')+(u.name||u.email)+'?'))return;
  b.disabled=true;
  try{await api('/api/admin',{action:act,id:u.id,disabled:b.dataset.v==='1',role:b.dataset.v});toast('Done');loadUsers()}catch(er){toast(er.message);b.disabled=false}});

/* month review */
function rReview(){
  const ym=$('#mrMonth').value||ymOf(today()),P=pots(ym),tx=list(ym,'tx'),exp=tx.filter(t=>t.t==='exp');
  const cur=ym===ymOf(today());$('#mrTitle').textContent=(cur?mName(ym)+' so far':mName(ym)+' review');
  if(!S.loaded.has(ym)){$('#mrBody').innerHTML='<p class="note">Loading…</p>';return}
  const [y,m]=ym.split('-').map(Number),n=new Date(y,m,0).getDate(),days=[...Array(n)].map((_,i)=>sum(exp.filter(t=>+t.d.slice(8)===i+1)));
  const mx=Math.max(...days,0),top=mx>0?days.indexOf(mx):-1,active=days.filter(v=>v>0).length;
  const goal=P.plan?P.plan.save:0,saved=P.plan?P.saved:P.earned-P.spent;
  const gmx=Math.max(goal,Math.abs(saved),1);
  const verdict=!P.plan?'Set a plan in the Money tab to compare your savings with a goal.':saved>=goal?`You ${cur?'are on track to save':'saved'} ${inr(saved)}, which meets your goal of ${inr(goal)}.`:`You ${cur?'are on track to save':'saved'} ${inr(Math.max(0,saved))}, which is ${inr(goal-Math.max(0,saved))} short of your goal of ${inr(goal)}.`;
  const byDow=[0,0,0,0,0,0,0];exp.forEach(t=>byDow[new Date(t.d+'T12:00').getDay()]+=+t.amt||0);const dmx=Math.max(...byDow);const dn=['Sundays','Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays'];
  $('#mrBody').innerHTML=`<p style="margin:0 0 12px;font-size:18px">${esc(verdict)}</p>
  <div class="grid">
   <div><h3>Savings goal vs saved</h3><div class="gvs">
     <div class="hbar"><span>Goal</span><div><i style="width:${goal/gmx*100}%;background:var(--teal)"></i></div><b>${inr(goal)}</b></div>
     <div class="hbar"><span>${cur?'On track':'Saved'}</span><div><i style="width:${Math.max(0,saved)/gmx*100}%;background:${saved>=goal?'var(--ok)':'var(--yel)'}"></i></div><b>${saved<0?'−':''}${inr(Math.abs(saved))}</b></div>
     <div class="hbar"><span>Spent</span><div><i style="width:${Math.min(100,P.spent/Math.max(gmx,P.spent,1)*100)}%;background:var(--red)"></i></div><b>${inr(P.spent)}</b></div></div>
     <div class="trio" style="margin-top:12px"><div><span class="lbl">Money in</span><b style="color:var(--ok)">${inr(P.earned)}</b></div><div><span class="lbl">From savings</span><b style="color:var(--teal)">${inr(P.expSav||0)}</b></div><div><span class="lbl">From elsewhere</span><b>${inr(P.expOther||0)}</b></div></div></div>
   <div><h3>Spending day by day</h3>
     <div class="daybars" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${days.map((v,i)=>`<i class="${i===top?'top':''}" style="height:${mx?Math.max(2,v/mx*100):2}%" title="${i+1} ${MONTHS[m-1]}: ${inr(v)}"></i>`).join('')}</div>
     <div class="note" style="display:flex;justify-content:space-between"><span>1</span><span>${n}</span></div>
     <p style="margin:8px 0 0">${top>=0?`You spent the most on <b>${top+1} ${MONTHS[m-1]}</b>: ${inr(mx)}. You spent money on ${active} of ${cur?new Date().getDate():n} days${dmx>0?`, and most on ${dn[byDow.indexOf(dmx)]}`:''}.`:'No spending recorded yet.'}</p></div>
  </div>
  <h3 style="margin-top:22px">Your goals, day by day</h3>
  <p class="note" style="margin:0">Goals come from your Profile tab and this month's plan. Dark outline = best day, dashed red = worst day.</p>
  <div class="goals">${goalCards(ym,n,m,cur)}</div>`}
/* one chart per goal: which days you hit it, came close, or missed, plus the best and worst day */
function goalCard(title,unit,vals,goal,mode,fmt,m){
  // mode: 'min' (reach at least), 'max' (stay under), 'near' (within 10% either way)
  const score=v=>v==null?null:mode==='min'?v/goal:mode==='max'?(v<=goal?1+(goal-v)/goal:goal/v):1-Math.abs(v-goal)/goal;
  const state=v=>{if(v==null)return'none';if(mode==='min')return v>=goal?'hit':v>=goal*.85?'near':'miss';if(mode==='max')return v<=goal?'hit':v<=goal*1.15?'near':'miss';const r=Math.abs(v-goal)/goal;return r<=.1?'hit':r<=.2?'near':'miss'};
  const logged=vals.map((v,i)=>[v,i]).filter(([v])=>v!=null);
  if(!goal)return `<div class="gcard"><h4>${esc(title)}</h4><p class="note">Set this goal in the Profile tab.</p></div>`;
  if(!logged.length)return `<div class="gcard"><h4>${esc(title)}</h4><p class="note">Goal ${esc(fmt(goal))}${esc(unit)}. Nothing logged this month yet.</p></div>`;
  const sc=logged.map(([v,i])=>[score(v),i]),best=sc.reduce((a,b)=>b[0]>a[0]?b:a)[1],worst=sc.reduce((a,b)=>b[0]<a[0]?b:a)[1];
  const hits=logged.filter(([v])=>state(v)==='hit').length,nears=logged.filter(([v])=>state(v)==='near').length;
  const top=Math.max(goal*1.25,...logged.map(([v])=>v));
  const avg=logged.reduce((a,[v])=>a+v,0)/logged.length;
  const day=i=>(i+1)+' '+MONTHS[m-1];
  return `<div class="gcard"><div class="flex"><h4>${esc(title)}</h4><span class="sp"></span><span class="lbl">goal ${esc(fmt(goal))}${esc(unit)}${mode==='max'?' max':mode==='min'?'':' ±10%'}</span></div>
   <div class="gchart" style="grid-template-columns:repeat(${vals.length},minmax(0,1fr))"><div class="gline" style="bottom:${goal/top*100}%"><span>goal</span></div>${vals.map((v,i)=>`<i class="${state(v)}${i===best?' best':''}${i===worst&&worst!==best?' worst':''}" style="height:${v==null?2:Math.max(2,v/top*100)}%" title="${esc(day(i))}: ${v==null?'nothing logged':esc(fmt(v))+esc(unit)}"></i>`).join('')}</div>
   <div class="note" style="display:flex;justify-content:space-between;font-size:12px"><span>1</span><span>${vals.length}</span></div>
   <div class="gkey"><span style="--c:var(--ok)">hit</span><span style="--c:#b7cfb2">close</span><span style="--c:#d9a48f">missed</span></div>
   <div class="gstats"><div><span class="lbl">Goal hit</span><b>${hits} of ${logged.length} days</b>${nears?`<span class="lbl">${nears} close</span>`:''}</div><div><span class="lbl">Best day</span><b>${esc(day(best))}</b><span class="lbl">${esc(fmt(vals[best]))}${esc(unit)}</span></div><div><span class="lbl">Worst day</span><b>${esc(day(worst))}</b><span class="lbl">${esc(fmt(vals[worst]))}${esc(unit)}</span></div></div>
   <p class="note" style="margin:8px 0 0">Average ${esc(fmt(avg))}${esc(unit)} on logged days.</p></div>`}
function goalCards(ym,n,m,cur){
  const g=G(),P=pots(ym),lastDay=cur?new Date().getDate():n;
  const upto=(arr)=>arr.map((v,i)=>i<lastDay?v:null);
  const ds=[...Array(n)].map((_,i)=>ym+'-'+pad(i+1));
  const tx=list(ym,'tx').filter(t=>t.t==='exp'),meals=list(ym,'meals'),st=(S.months[ym]||{}).steps||{};
  const spend=upto(ds.map(d=>sum(tx.filter(t=>t.d===d))));
  const kcal=ds.map(d=>{const ms=meals.filter(x=>x.d===d);return ms.length?ms.reduce((a,x)=>a+(+x.kcal||0),0):null});
  const prot=ds.map(d=>{const ms=meals.filter(x=>x.d===d);return ms.length?ms.reduce((a,x)=>a+(+x.p||0),0):null});
  const steps=ds.map((d,i)=>+st[pad(i+1)]>0?+st[pad(i+1)]:null);
  const monthly=P.plan?P.spendTotal:g.budget,daily=monthly?monthly/n:0;
  return goalCard('Daily spending','',spend,Math.round(daily),'max',v=>inr(v),m)
    +goalCard('Calories',' kcal',kcal,g.kcal,'near',v=>num(v),m)
    +goalCard('Protein',' g',prot,g.prot,'min',v=>num(v),m)
    +goalCard('Steps','',steps,g.steps,'min',v=>num(v),m)}
$('#mrMonth').addEventListener('input',()=>{want(needed());rReview()});
/* reports */
let yearData=[];
async function loadYear(){
  const y=$('#rYear').value||String(new Date().getFullYear());$('#rTitle').textContent='Your '+y;$('#rMsg').textContent='Loading '+y+'…';
  try{const m=await loadRange(y+'-01-01',y+'-12-31');yearData=Object.values(m);$('#rMsg').textContent=yearData.length?'':'No data saved for '+y+' yet.';drawYear(y)}
  catch(e){console.error(e);$('#rMsg').textContent='Could not load this year right now.'}
}
function drawYear(y){
  const by={};yearData.forEach(m=>by[m.ym]=m);
  const ent=(m,k)=>m?Object.values(m[k]||{}).filter(v=>v&&typeof v==='object'):[];
  const rows=MONTHS.map((_,i)=>{const m=by[y+'-'+pad(i+1)],tx=ent(m,'tx'),ml=ent(m,'meals'),st=Object.values(m?.steps||{}).map(Number).filter(n=>n>0),md=new Set(ml.map(x=>x.d)).size;
    const pl=m?.plan,exp=sum(tx.filter(t=>t.t==='exp')),inc=sum(tx.filter(t=>t.t==='inc'))+(pl?pl.income+sum(tx.filter(t=>t.t==='exp'&&t.pot==='other')):0);
    return{exp,inc,sav:pl?Math.max(0,inc-exp):sum(tx.filter(t=>t.t==='sav')),kc:md?ml.reduce((s,x)=>s+(+x.kcal||0),0)/md:0,st:st.length?st.reduce((a,b)=>a+b,0)/st.length:0,steps:st.reduce((a,b)=>a+b,0)}});
  const T=k=>rows.reduce((s,r)=>s+r[k],0);
  $('#rTot').innerHTML=`<div><span class="lbl">Spent</span><b style="color:var(--yel)">${inr(T('exp'))}</b></div><div><span class="lbl">Earned</span><b style="color:var(--ok)">${inr(T('inc'))}</b></div><div><span class="lbl">Saved · steps</span><b style="color:var(--teal)">${inr(T('sav'))}</b><span class="lbl">${num(T('steps'))} steps</span></div>`;
  const mx=Math.max(1,...rows.flatMap(r=>[r.exp,r.inc,r.sav]));
  $('#rMoney').innerHTML=rows.map((r,i)=>`<div title="${MONTHS[i]}: spent ${inr(r.exp)}, earned ${inr(r.inc)}, saved ${inr(r.sav)}" style="flex-direction:row;align-items:flex-end;gap:1px"><i style="flex:1;height:${r.exp/mx*100}%;background:var(--yel)"></i><i style="flex:1;height:${r.inc/mx*100}%;background:var(--ok)"></i><i style="flex:1;height:${r.sav/mx*100}%;background:var(--teal)"></i></div>`).join('');
  const lab=MONTHS.map(m=>`<span>${m[0]}</span>`).join('');$('#rLab1').innerHTML=lab;$('#rLab2').innerHTML=lab;
  const mh=Math.max(1,...rows.flatMap(r=>[r.kc,r.st/5]));
  $('#rHealth').innerHTML=rows.map((r,i)=>`<div title="${MONTHS[i]}: ${num(r.kc)} kcal, ${num(r.st)} steps a day" style="flex-direction:row;align-items:flex-end;gap:1px"><i style="flex:1;height:${r.kc/mh*100}%;background:var(--red)"></i><i style="flex:1;height:${r.st/5/mh*100}%;background:var(--teal)"></i></div>`).join('');
  const all=yearData.flatMap(m=>ent(m,'tx')).filter(t=>t.t==='exp');
  $('#rCats').innerHTML=hbars(group(all,t=>catName(t.cat)));
  $('#rApps').innerHTML=hbars(group(all,t=>t.app||catName(t.cat)).slice(0,12));
}
$('#rYear').addEventListener('change',loadYear);
$('#rCsv').onclick=async()=>{const y=$('#rYear').value;const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const lines=[['kind','date','type','amount_inr','app_or_item','category','mode','note','kcal','protein_g','carbs_g','fat_g','steps','km','minutes'].join(',')];
  yearData.slice().sort((a,b)=>a.ym>b.ym?1:-1).forEach(m=>{
    Object.values(m.tx||{}).filter(Boolean).forEach(t=>lines.push(['money',t.d,t.t,t.amt,t.app,catName(t.cat),t.mode,t.note,'','','','','','',''].map(q).join(',')));
    Object.values(m.meals||{}).filter(Boolean).forEach(t=>lines.push(['meal',t.d,t.m,'',t.name,'','','',t.kcal,t.p,t.c,t.f,'','',''].map(q).join(',')));
    Object.entries(m.steps||{}).forEach(([dd,n])=>lines.push(['steps',m.ym+'-'+dd,'','','','','','','','','','',n,'',''].map(q).join(',')));
    Object.values(m.runs||{}).filter(Boolean).forEach(t=>lines.push(['activity',t.d,t.k,'','','','','',t.kcal,'','','','',t.km,t.min].map(q).join(',')));
  });
  const csv=lines.join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='roz-'+y+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};

/* the add-on features in /js/ use these */
window.ROZ={pots,savePlan,payoff,emiFor,advance,perMonth,ipoRules,ipoChecks,ipoGood,isLive,setIKind,resetInv,goalValue,S,$,esc,pad,dstr,today,ymOf,inr,num,newId,sum,MONTHS,mName,nice,prevYm,lastDay,addDays,daysTo,whenTxt,CATS,INC,SAV,catName,list,txOn,mealsOn,stepsOn,G,toast,put,load,want,render,route,failed,api,ai,authHeader,fetchAll,shrink,hValue,isAsset,loansOwed,fyStart,netWorth,invTotals,colorFor,APP_VERSION,VIEWS,leave,enter};
/* boot */
const now=today();['tDate','fDate','sDate','aDate','wDate'].forEach(i=>$('#'+i).value=now);['mMonth','vMonth','pMonth','mrMonth'].forEach(i=>$('#'+i).value=ymOf(now));
const cy=new Date().getFullYear();$('#rYear').innerHTML=[...Array(cy-2019)].map((_,i)=>`<option>${cy-i}</option>`).join('');
setType('exp');route();
const gate=(t,m)=>{$('#gate').hidden=false;$('#gate h2').textContent=t;$('#gateMsg').textContent=m};
(async()=>{
  let cfg;
  try{cfg=await (await fetch('/api/config')).json();localStorage.setItem('roz-cfg',JSON.stringify(cfg))}catch(_){try{cfg=JSON.parse(localStorage.getItem('roz-cfg')||'null')}catch(_){}}
  if(!cfg?.url||!cfg?.anonKey){gate('Almost ready','The app is not connected to its database yet. Add SUPABASE_URL and SUPABASE_ANON_KEY as secrets in Cloudflare, then deploy again.');return}
  if(!window.supabase){gate('Could not load','Check your internet connection and reload.');return}
  S.aiOk=!!cfg.ai;S.cfg=cfg;
  S.sb=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  let recovering=false;
  S.sb.auth.onAuthStateChange((ev,session)=>{
    if(ev==='PASSWORD_RECOVERY'){recovering=true;showLogin(true);return}
    if(ev==='SIGNED_OUT'){if(S.uid)leave();return}
    if(session?.user&&!recovering&&(ev==='INITIAL_SESSION'||ev==='SIGNED_IN'))setTimeout(()=>enter(session.user),0);
    if(ev==='INITIAL_SESSION'&&!session)showLogin(false);
  });
})();
}

document.addEventListener('focusin',e=>{if(innerWidth<=820&&e.target.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select'))document.body.classList.add('kb')});
document.addEventListener('focusout',()=>setTimeout(()=>{const a=document.activeElement;if(!a||!a.matches('input,textarea,select'))document.body.classList.remove('kb')},50));
