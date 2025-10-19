// Shared small client-side logic used by all pages
(function(){
  const STORAGE = 'stash_multi_v1';
  const DEFAULT = {
    settings:{roundUps:true,notifications:true},
    goals:[
      {id:1,name:'New Laptop',icon:'💻',current:12500,target:80000,milestones:{25:false,50:false}},
      {id:2,name:'Goa Trip',icon:'✈️',current:7000,target:20000,milestones:{25:false,50:false}},
      {id:3,name:'Concert Tickets',icon:'🎟️',current:1500,target:5000,milestones:{25:false,50:false}}
    ],
    activities:[
      {id:1,text:'🏦 Monthly auto-stash',amount:1500,ts:Date.now()-300000},
      {id:2,text:'🍽️ Food delivery saved',amount:120,ts:Date.now()-200000},
      {id:3,text:'🛒 Round-up',amount:12.5,ts:Date.now()-100000}
    ]
  };

  function load(){try{const raw=localStorage.getItem(STORAGE);if(!raw){localStorage.setItem(STORAGE,JSON.stringify(DEFAULT));return JSON.parse(JSON.stringify(DEFAULT))}return Object.assign(JSON.parse(JSON.stringify(DEFAULT)),JSON.parse(raw))}catch(e){localStorage.removeItem(STORAGE);return JSON.parse(JSON.stringify(DEFAULT))}}
  function save(state){localStorage.setItem(STORAGE,JSON.stringify(state));}
  window.stashStore = { load, save };

  // helper used on profile page only
  function pct(g){return Math.round(Math.max(0,Math.min(100,(g.current/g.target)*100)))}
  function fmt(v){return (v%1===0)?'₹'+v.toLocaleString('en-IN'):'₹'+v.toFixed(2)}

  // If we're on profile.html, wire up UI
  if(location.pathname.endsWith('profile.html') || location.pathname.endsWith('/profile.html')){
    const state = load();
    const goalsContainer = document.getElementById('goalsContainer');
    const activity = document.getElementById('activity');
    const insightsEl = document.getElementById('insights');
    const nudgeBtn = document.getElementById('nudgeBtn');
    const stashBtn = document.getElementById('stashBtn');
    const downloadAll = document.getElementById('downloadAll');
    const modal = document.getElementById('modal');
    const modalClose = document.getElementById('modalClose');
    const modalTitle = document.getElementById('modalTitle');
    const modalText = document.getElementById('modalText');
    const modalIcon = document.getElementById('modalIcon');

    function renderGoals(){goalsContainer.innerHTML='';state.goals.forEach(g=>{const el=document.createElement('div');el.className='goal-card';el.innerHTML=`<div class="goal-title"><div style="font-size:1.1rem">${g.icon}</div><div><div style="font-weight:700">${g.name}</div><div class="muted">${fmt(g.current)} of ${fmt(g.target)}</div></div></div><div class="progress-track"><div class="progress-fill" style="width:${pct(g)}%"></div></div>`;el.addEventListener('click',()=>{state.active=g.id;save(state);el.style.boxShadow='0 6px 18px rgba(0,191,166,0.12)';setTimeout(()=>el.style.boxShadow='',380)});goalsContainer.appendChild(el)})}

    function renderActivities(){activity.innerHTML='';state.activities.slice().sort((a,b)=>b.ts-a.ts).forEach(a=>{const li=document.createElement('li');li.innerHTML=`<span>${a.text}</span><span style="font-weight:700">${fmt(a.amount)}</span>`;activity.appendChild(li)})}

    function generateInsights(){const r=[];const delivery=state.activities.filter(a=>a.text.toLowerCase().includes('food')).reduce((s,x)=>s+x.amount,0);if(delivery>200){const saveAmt=Math.round(Math.min(1500,delivery*0.35));r.push({id:'i1',text:`Cutting a couple of food deliveries could save ~${fmt(saveAmt)}/month.`})}if(state.settings.roundUps){const rnd=30+Math.round(Math.random()*60);r.push({id:'i2',text:`Round-ups added about ${fmt(rnd)} last month.`})}const top=state.goals.reduce((a,b)=> (a.current/a.target)>(b.current/b.target)?a:b);r.push({id:'i3',text:`You're ${pct(top)}% toward ${top.name}. Small weekly stashes help.`});return r}

    function renderInsights(){insightsEl.innerHTML='';generateInsights().forEach(i=>{const li=document.createElement('li');li.style.padding='8px 0';li.style.borderBottom='1px dashed rgba(0,0,0,0.04)';li.style.color='var(--muted)';li.textContent=i.text;insightsEl.appendChild(li)})}

    function checkMilestones(g){const p=(g.current/g.target)*100;if(p>=25 && !g.milestones[25]){g.milestones[25]=true;save(state);showModal('🏆','25% Complete!',`You've saved ${Math.round(p)}% toward ${g.name}.`)}if(p>=50 && !g.milestones[50]){g.milestones[50]=true;save(state);showModal('🚀','Halfway There!',`You're ${Math.round(p)}% of the way to ${g.name}.`)}}

    function showModal(icon,title,text){modal.style.display='flex';modal.setAttribute('aria-hidden','false');modalIcon.textContent=icon;modalTitle.textContent=title;modalText.textContent=text;modalClose.focus()}
    function hideModal(){modal.style.display='none';modal.setAttribute('aria-hidden','true')}

    nudgeBtn.addEventListener('click',()=>{const active=state.goals.find(x=>x.id===state.active) || state.goals[0];const remaining=Math.max(0,active.target-active.current);const nudge=Math.max(50,Math.round(Math.min(1500,remaining*0.03)));active.current=+(active.current+nudge);state.activities.push({id:Date.now(),text:`💡 AI Nudge: +${nudge}`,amount:nudge,ts:Date.now()});save(state);renderGoals();renderActivities();renderInsights();checkMilestones(active)})

    stashBtn.addEventListener('click',()=>{const stash=1500;const per=+(stash/state.goals.length).toFixed(2);state.goals.forEach(g=>g.current=+(g.current+per));state.activities.push({id:Date.now(),text:'🏦 Auto-stash (demo)',amount:stash,ts:Date.now()});save(state);renderGoals();renderActivities();renderInsights();state.goals.forEach(g=>checkMilestones(g))})

    modalClose.addEventListener('click',hideModal);modal.addEventListener('click',e=>{if(!e.target.closest('.modal'))hideModal()});document.addEventListener('keydown',e=>{if(e.key==='Escape')hideModal()})

    downloadAll.addEventListener('click',()=>{const html='<!doctype html>\n'+document.documentElement.outerHTML;const blob=new Blob([html],{type:'text/html'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='stash-profile.html';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)})

    // initial render
    renderGoals();renderActivities();renderInsights();
  }

  // If we're on settings page
  if(location.pathname.endsWith('settings.html')||location.pathname.endsWith('/settings.html')){
    const state=load();
    const roundups=document.getElementById('roundups');const notifications=document.getElementById('notifications');const saveBtn=document.getElementById('saveSettings');const resetBtn=document.getElementById('resetDemo');
    roundups.checked=!!state.settings.roundUps;notifications.checked=!!state.settings.notifications;
    saveBtn.addEventListener('click',()=>{state.settings.roundUps=roundups.checked;state.settings.notifications=notifications.checked;save(state);alert('Saved (demo)')});
    resetBtn.addEventListener('click',()=>{if(confirm('Reset demo data?')){localStorage.removeItem(STORAGE);location.reload()}})
  }

})();
