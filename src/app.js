// ---------- helpers
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const CAT=Object.fromEntries(CATS.map(c=>[c[0],{name:c[1],col:c[2]}]));
const PBY=Object.fromEntries(PROCS.map(p=>[p.id,p]));
let LS=null;try{LS=window.localStorage;LS.setItem('_t','1')}catch(e){LS=null}
let S={p:{},xp:0,streak:0,day:''};
try{const r=LS&&LS.getItem('pt1');if(r)S=Object.assign(S,JSON.parse(r))}catch(e){}
const save=()=>{try{LS&&LS.setItem('pt1',JSON.stringify(S))}catch(e){}};
const today=()=>new Date().toISOString().slice(0,10);
function touchDay(){const t=today();if(S.day===t)return;const y=new Date(Date.now()-864e5).toISOString().slice(0,10);S.streak=(S.day===y)?S.streak+1:1;S.day=t;save()}
const stars=id=>(S.p[id]&&S.p[id].stars)||0;
const starStr=n=>'★'.repeat(n)+'☆'.repeat(3-n);
const daysLeft=()=>Math.max(0,Math.ceil((new Date(BOARD_DATE+'T08:00:00+03:00')-new Date())/864e5));
const mastery=()=>Math.round(PROCS.reduce((a,p)=>a+stars(p.id),0)/(PROCS.length*3)*100);
const level=()=>1+Math.floor(S.xp/200);
function addXP(n){S.xp+=n;save()}
const allForms=()=>{const m={};PROCS.forEach(p=>p.forms.forEach(f=>{m[f[0]]=f[1]}));return m};
const FORMS=allForms();
function vibrate(){try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}

// ---------- question generators: {q, a, opts[], why, pid}
function mk(q,a,wr,why,pid){const w=shuffle([...new Set(wr.filter(x=>x&&x!==a))]).slice(0,3);return{q,a,opts:shuffle([a,...w]),why:why||'',pid}}
function qDec(p){return p.dec.map(d=>mk(d[0],d[1],d[2].split('|'),d[3]||p.trick,p.id))}
function qNext(p){if(p.steps.length<3)return null;const i=Math.floor(Math.random()*(p.steps.length-1));
 return mk('<span class="ctx">'+esc(p.t)+'</span>After this step, what comes NEXT?<div class="stepq">'+esc(p.steps[i][0])+'</div>',p.steps[i+1][0],p.steps.filter((s,k)=>k!==i&&k!==i+1).map(s=>s[0]),'Step '+(i+2)+' of '+p.steps.length+'. '+p.trick,p.id)}
function qFirst(p){return mk('<span class="ctx">'+esc(p.t)+'</span>'+esc(p.trig)+'<br><b>What is your FIRST step?</b>',p.steps[0][0],p.steps.slice(1).map(s=>s[0]),p.trick,p.id)}
function qForm(p){if(!p.forms.length)return null;const f=pick(p.forms);const codes=Object.keys(FORMS).filter(c=>c!==f[0]&&/^(QTR|QCAA)/.test(c));
 return mk('<span class="ctx">'+esc(p.t)+'</span>Which form / record is the <b>'+esc(f[1])+'</b>?',f[0],codes,'Where to find: '+p.ref,p.id)}
function qRef(p){return mk('Where do you find the procedure: <b>'+esc(p.t)+'</b>?',p.ref,PROCS.filter(x=>x.ref!==p.ref).map(x=>x.ref),p.trick,p.id)}
function qWho(p){const s=p.steps.filter(x=>x[1]&&x[1]!=='CS'&&x[1]!=='All'&&x[1]!=='Team');if(!s.length)return null;const st=pick(s);
 const whos=[...new Set(PROCS.flatMap(x=>x.steps.map(y=>y[1])))].filter(w=>w&&w!==st[1]&&w!=='All'&&w!=='Team');
 return mk('<span class="ctx">'+esc(p.t)+'</span>Who does this?<div class="stepq">'+esc(st[0])+'</div>',st[1],whos,p.trick,p.id)}
function qMix(p){return [qFirst(p),qNext(p),qForm(p),qRef(p),qWho(p),...qDec(p)].filter(Boolean)}

// ---------- router
let view='home',cur=null,G=null;
function go(v,arg){view=v;cur=arg||cur;G=null;render();window.scrollTo(0,0)}
function render(){touchDay();const m=$('#main');
 ({home:vHome,proc:vProc,mission:vMission,sim:vSim,board:vBoard,forms:vForms,exam:vExam,lib:vLib,regs:vRegs,paras:vParas,where:vWhere,man:vMan,defs:vDefs,leg:vLeg,past:vPast,bank:vBank})[view](m);
 document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.go===view||(view==='proc'&&b.dataset.go==='lib')||(view==='mission'&&b.dataset.go==='lib')));}

// ---------- home
function recommend(){return PROCS.slice().sort((a,b)=>{const sa=stars(a.id),sb=stars(b.id);if(sa!==sb)return sa-sb;const la=(S.p[a.id]||{}).last||'',lb=(S.p[b.id]||{}).last||'';return la<lb?-1:1})}
function vHome(m){const r=recommend().slice(0,3),d=daysLeft(),ms=mastery();
 m.innerHTML=`<div class="hero"><div><div class="big">${d}</div><div class="sub">days to the board</div></div>
 <div><div class="big">${ms}%</div><div class="sub">procedures mastered</div></div>
 <div><div class="big">${S.streak||0}🔥</div><div class="sub">day streak · Lv ${level()}</div></div></div>
 <div class="bar"><i style="width:${ms}%"></i></div>
 <h2>Today's missions</h2>
 ${r.map(p=>card(p)).join('')}
 <h2>Games</h2>
 <div class="games">
  <button class="game" data-go="sim" style="--c:#dc2626"><b>🛫 Shift Simulator</b><span>Real situations, all procedures mixed. 3 lives.</span></button>
  <button class="game" data-go="board" style="--c:#0d9488"><b>📚 Board 20</b><span>The 20 documents: where to find, what to say.</span></button>
  <button class="game" data-go="forms" style="--c:#d97706"><b>🧾 Form Match</b><span>Match every form number to its use.</span></button>
  <button class="game" data-go="past" style="--c:#be123c"><b>🎯 Board Questions</b><span>${PASTQ.length} real questions from past boards. Say it, then check.</span></button>
  <button class="game" data-go="exam" style="--c:#2563eb"><b>🎓 Mock Board</b><span>24 questions: 50% regulation, 50% procedure. Pass 75%.</span></button>
  <button class="game" data-go="bank" style="--c:#475569"><b>🗂️ Question Bank</b><span>${BANKQ.length} more questions: ICAO, laws, Part 66, 145, M, 21, MEL, AWN, procedures.</span></button>
  <button class="game" data-go="leg" style="--c:#b45309"><b>📜 Legislation (M10)</b><span>Laws, QCARs, Part-66, Part-145, findings. Board tester favourite.</span></button>
  <button class="game" data-go="where" style="--c:#dc2626"><b>📍 Where to Find</b><span>"Where can you find the MDD procedure?" Answer like the board.</span></button>
  <button class="game" data-go="defs" style="--c:#ea580c"><b>❓ What is...?</b><span>Hazard, risk, MDD, CRS... Say the meaning like the board.</span></button>
  <button class="game" data-go="man" style="--c:#0f766e"><b>📚 Manuals</b><span>MOE, CAME, CAP, TPM, LSM, RAC, MTOE: parts, sections, supplements.</span></button>
  <button class="game" data-go="regs" style="--c:#7c3aed"><b>⚖️ Regulations</b><span>Every Part: what it does, who it is for, where it is.</span></button>
  <button class="game" data-go="paras" style="--c:#0891b2"><b>🔢 Key Paragraphs</b><span>145.A.50, M.A.901 and more: what each one means.</span></button>
 </div>
 <h2>All procedures</h2>${CATS.map(c=>`<div class="cathead" style="--c:${c[2]}">${c[1]}</div>`+PROCS.filter(p=>p.cat===c[0]).map(p=>card(p)).join('')).join('')}
 <p class="foot">Progress is saved on this device.</p>`}
function card(p){const c=CAT[p.cat];return `<button class="pcard" data-proc="${p.id}" style="--c:${c.col}"><span class="pt">${esc(p.t)}</span><span class="pr">${esc(p.ref)}</span><span class="st">${starStr(stars(p.id))}</span></button>`}
function vLib(m){m.innerHTML=`<h2>Procedure library</h2>`+CATS.map(c=>`<div class="cathead" style="--c:${c[2]}">${c[1]}</div>`+PROCS.filter(p=>p.cat===c[0]).map(p=>card(p)).join('')).join('')}

// ---------- learn
function vProc(m){const p=PBY[cur],c=CAT[p.cat];
 m.innerHTML=`<div class="phead" style="--c:${c.col}"><div class="pcat">${c.name}</div><h1>${esc(p.t)}</h1><div class="ref">📍 Where to find: <b>${esc(p.ref)}</b></div><div class="st">${starStr(stars(p.id))}</div></div>
 <div class="trig"><b>Situation</b>${esc(p.trig)}</div>
 <h3>Steps</h3><ol class="steps">${p.steps.map(s=>`<li><span>${esc(s[0])}</span><span class="chips">${s[1]?`<i class="who">${esc(s[1])}</i>`:''}${s[2]?`<i class="form">${esc(s[2])}</i>`:''}</span></li>`).join('')}</ol>
 ${p.forms.length?`<h3>Forms</h3><table class="ft">${p.forms.map(f=>`<tr><td><b>${esc(f[0])}</b></td><td>${esc(f[1])}</td></tr>`).join('')}</table>`:''}
 <div class="trick"><b>Memory trick</b>${esc(p.trick)}</div>
 <h3>Traps</h3><ul class="traps">${p.traps.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
 <div class="ans"><b>Board answer</b>${esc(p.board)}</div>
 <div class="ctl"><button class="btn" data-mission="${p.id}">▶ Start mission</button><button class="btn ghost" data-go="home">Home</button></div>`}

// ---------- mission: stage 1 order, stage 2 missing step, stage 3 questions
function vMission(m){const p=PBY[cur];
 if(!G){G={p,stage:1,err:0,ok:0,ord:[],pool:shuffle(p.steps.map((s,i)=>i)),miss:null,qs:shuffle(qMix(p)).slice(0,8),qi:0,ans:null}}
 const hdr=`<div class="mhead"><button class="x" data-proc="${p.id}">✕</button><div><b>${esc(p.t)}</b><div class="stg">${['','1/3 Put the steps in order','2/3 Find the missing step','3/3 Board questions'][G.stage]||'Result'}</div></div><div class="err">❌ ${G.err}</div></div>`;
 if(G.stage===1){const done=G.ord.length;
  m.innerHTML=hdr+`<div class="trig"><b>Situation</b>${esc(p.trig)}</div><p class="hint">Tap the steps in the right order.</p>
  <ol class="built">${G.ord.map(i=>`<li>${esc(p.steps[i][0])}</li>`).join('')}${done<p.steps.length?`<li class="ph">Step ${done+1}?</li>`:''}</ol>
  <div class="pool">${G.pool.filter(i=>!G.ord.includes(i)).map(i=>`<button class="chip" data-ord="${i}">${esc(p.steps[i][0])}</button>`).join('')}</div>`;
  if(done===p.steps.length){G.stage=2;setTimeout(()=>render(),500)}return}
 if(G.stage===2){if(!G.miss){const i=Math.floor(Math.random()*p.steps.length);const others=PROCS.filter(x=>x.id!==p.id).flatMap(x=>x.steps.map(s=>s[0]));G.miss={i,q:mk('',p.steps[i][0],shuffle(others).slice(0,6),'',p.id),pick:null}}
  const M=G.miss;
  m.innerHTML=hdr+`<p class="hint">One step is missing. Which one?</p><ol class="built">${p.steps.map((s,k)=>k===M.i?`<li class="ph">?</li>`:`<li>${esc(s[0])}</li>`).join('')}</ol>
  <div class="opts">${M.q.opts.map((o,k)=>`<button class="opt ${M.pick!==null?(o===M.q.a?'good':(k===M.pick?'bad':'')):''}" data-miss="${k}" ${M.pick!==null?'disabled':''}>${esc(o)}</button>`).join('')}</div>
  ${M.pick!==null?`<div class="ctl"><button class="btn" id="toQ">Next ▶</button></div>`:''}`;return}
 if(G.stage===3){if(G.qi>=G.qs.length){G.stage=4;return vMission(m)}const q=G.qs[G.qi];
  m.innerHTML=hdr+`<div class="qn">Question ${G.qi+1} of ${G.qs.length}</div><div class="q">${q.q}</div>
  <div class="opts">${q.opts.map((o,k)=>`<button class="opt ${G.ans!==null?(o===q.a?'good':(k===G.ans?'bad':'')):''}" data-qa="${k}" ${G.ans!==null?'disabled':''}>${esc(o)}</button>`).join('')}</div>
  ${G.ans!==null?`<div class="why ${q.opts[G.ans]===q.a?'g':'b'}"><b>${q.opts[G.ans]===q.a?'Correct!':'Not quite.'}</b> ${esc(q.why)}</div><div class="ctl"><button class="btn" id="nextQ">Next ▶</button></div>`:''}`;return}
 // result
 const e=G.err,st=e===0?3:e<=2?2:1;
 if(!G.saved){const prev=S.p[p.id]||{stars:0,plays:0};S.p[p.id]={stars:Math.max(prev.stars||0,st),plays:(prev.plays||0)+1,last:today()};addXP(20+st*10);G.saved=1}
 m.innerHTML=hdr+`<div class="result"><div class="stars">${starStr(st)}</div><h2>${st===3?'Perfect mission!':st===2?'Good job!':'Keep training'}</h2><p>${e} mistake${e===1?'':'s'}. +${20+st*10} XP</p></div>
 <div class="ans"><b>Say this at the board</b>${esc(p.board)}</div><div class="trick"><b>Memory trick</b>${esc(p.trick)}</div>
 <div class="ctl"><button class="btn" data-mission="${p.id}">↻ Again</button><button class="btn ghost" data-nextp="1">Next mission ▶</button><button class="btn ghost" data-go="home">Home</button></div>`}

// ---------- shift simulator
function vSim(m){
 if(!G){const qs=shuffle(PROCS).flatMap(p=>shuffle(qMix(p)).slice(0,1));G={qs:shuffle(qs).slice(0,15),qi:0,lives:3,pts:0,combo:0,ans:null,missed:new Set()}}
 const hud=`<div class="mhead"><button class="x" data-go="home">✕</button><div><b>Shift Simulator</b><div class="stg">Card ${Math.min(G.qi+1,G.qs.length)} of ${G.qs.length}</div></div><div class="err">${'❤️'.repeat(G.lives)}${'🖤'.repeat(3-G.lives)}</div></div><div class="score">⭐ ${G.pts}${G.combo>1?` · combo x${G.combo}`:''}</div>`;
 if((G.lives<=0&&G.ans===null)||G.qi>=G.qs.length){if(!G.saved){addXP(G.pts);G.saved=1;S.best=Math.max(S.best||0,G.pts);save()}
  m.innerHTML=hud+`<div class="result"><h2>${G.lives>0?'Shift complete! ✈️':'Out of lives'}</h2><p>Score ${G.pts} · Best ${S.best||0}</p></div>
  ${G.missed.size?`<h3>Review these procedures</h3>${[...G.missed].map(id=>card(PBY[id])).join('')}`:'<p class="hint">No mistakes. Excellent shift.</p>'}
  <div class="ctl"><button class="btn" data-go="sim">↻ New shift</button><button class="btn ghost" data-go="home">Home</button></div>`;return}
 const q=G.qs[G.qi];
 m.innerHTML=hud+`<div class="q">${q.q}</div><div class="opts">${q.opts.map((o,k)=>`<button class="opt ${G.ans!==null?(o===q.a?'good':(k===G.ans?'bad':'')):''}" data-sa="${k}" ${G.ans!==null?'disabled':''}>${esc(o)}</button>`).join('')}</div>
 ${G.ans!==null?`<div class="why ${q.opts[G.ans]===q.a?'g':'b'}"><b>${q.opts[G.ans]===q.a?'Correct!':'Not quite.'}</b> ${esc(q.why)}<br><small>📍 ${esc(PBY[q.pid].ref)} · ${esc(PBY[q.pid].t)}</small></div><div class="ctl"><button class="btn" id="simNext">Next ▶</button></div>`:''}`}

// ---------- board 20
function vBoard(m){
 if(!G){G={mode:'cards',i:0,flip:false,qs:null,qi:0,ans:null,ok:0}}
 const tabs=`<div class="tabs"><button class="${G.mode==='cards'?'on':''}" data-bm="cards">Flashcards</button><button class="${G.mode==='quiz'?'on':''}" data-bm="quiz">Quiz</button><button class="${G.mode==='list'?'on':''}" data-bm="list">One page</button></div>`;
 if(G.mode==='list'){m.innerHTML=`<h2>Board 20: procedure assessment</h2>${tabs}<table class="ft">${BOARD.map((b,i)=>`<tr><td>${i+1}. <b>${esc(b[0])}</b><br><small>${esc(b[3])}</small></td><td>${esc(b[1])}</td></tr>`).join('')}</table>`;return}
 if(G.mode==='cards'){const b=BOARD[G.i];
  m.innerHTML=`<h2>Board 20</h2>${tabs}<div class="flash" id="flip"><div class="fn">${G.i+1} / 20</div>${G.flip?`<div class="fb"><b>${esc(b[1])}</b><p>${esc(b[2])}</p><div class="trick"><b>Trick</b>${esc(b[3])}</div></div>`:`<div class="ff">${esc(b[0])}<small>Tap: where is it, what to say?</small></div>`}</div>
  <div class="ctl"><button class="btn ghost" data-bc="-1">◀</button><button class="btn ghost" data-bc="1">▶</button></div>`;return}
 if(!G.qs){const a=shuffle(BOARD.map(b=>mk('Where do you find / what is the reference for: <b>'+esc(b[0])+'</b>?',b[1],BOARD.filter(x=>x[1]!==b[1]).map(x=>x[1]),b[2]+' Trick: '+b[3],null)));const t=shuffle(BOARD.map(b=>mk('Which memory trick belongs to <b>'+esc(b[0])+'</b>?',b[3],BOARD.filter(x=>x!==b).map(x=>x[3]),b[1],null))).slice(0,10);G.qs=a.concat(t);G.qi=0}
 if(G.qi>=G.qs.length){m.innerHTML=`<h2>Board 20</h2>${tabs}<div class="result"><h2>${Math.round(G.ok/G.qs.length*100)}%</h2><p>${G.ok} of ${G.qs.length} correct</p></div><div class="ctl"><button class="btn" data-bm="quiz">↻ Again</button></div>`;return}
 const q=G.qs[G.qi];
 m.innerHTML=`<h2>Board 20</h2>${tabs}<div class="qn">${G.qi+1} / ${G.qs.length}</div><div class="q">${q.q}</div><div class="opts">${q.opts.map((o,k)=>`<button class="opt ${G.ans!==null?(o===q.a?'good':(k===G.ans?'bad':'')):''}" data-ba="${k}" ${G.ans!==null?'disabled':''}>${esc(o)}</button>`).join('')}</div>
 ${G.ans!==null?`<div class="why ${q.opts[G.ans]===q.a?'g':'b'}">${esc(q.why)}</div><div class="ctl"><button class="btn" id="bNext">Next ▶</button></div>`:''}`}

// ---------- form match
function vForms(m){
 if(!G){const all=shuffle(Object.entries(FORMS));G={set:all.slice(0,6),sel:null,done:[],err:0,right:shuffle(all.slice(0,6).map(x=>x[1]))}}
 if(G.done.length===G.set.length){if(!G.saved){addXP(30);G.saved=1}m.innerHTML=`<h2>Form Match</h2><div class="result"><h2>Matched! 🧾</h2><p>${G.err} mistakes. +30 XP</p></div><table class="ft">${G.set.map(f=>`<tr><td><b>${esc(f[0])}</b></td><td>${esc(f[1])}</td></tr>`).join('')}</table><div class="ctl"><button class="btn" data-go="forms">↻ New set</button><button class="btn ghost" data-go="home">Home</button></div>`;return}
 m.innerHTML=`<h2>Form Match</h2><p class="hint">Tap a form, then its use. Mistakes: ${G.err}</p><div class="match"><div>${G.set.map((f,i)=>`<button class="mb ${G.done.includes(f[0])?'ok':''} ${G.sel===i?'sel':''}" data-ml="${i}" ${G.done.includes(f[0])?'disabled':''}>${esc(f[0])}</button>`).join('')}</div><div>${G.right.map((u,i)=>`<button class="mb ${G.set.some(f=>f[1]===u&&G.done.includes(f[0]))?'ok':''}" data-mr="${i}">${esc(u)}</button>`).join('')}</div></div>`}

// ---------- mock board
function vExam(m){
 if(!G){const reg=shuffle(regQs()).slice(0,4).concat(shuffle(legQs()).slice(0,5),shuffle(paraQs()).slice(0,3));const pro=shuffle(PROCS.flatMap(p=>qMix(p))).slice(0,7).concat(shuffle(whereQs()).slice(0,2),shuffle(manQs()).slice(0,1),shuffle(BOARD).slice(0,2).map(b=>mk('Where do you find: <b>'+esc(b[0])+'</b>?',b[1],BOARD.filter(x=>x[1]!==b[1]).map(x=>x[1]),b[2],null)));const qs=reg.concat(pro);G={qs:shuffle(qs),qi:0,ok:0,ans:null,missed:new Set()}}
 if(G.qi>=G.qs.length){const pc=Math.round(G.ok/G.qs.length*100);if(!G.saved){addXP(G.ok*5);G.saved=1}
  m.innerHTML=`<h2>Mock Board</h2><div class="result"><div class="big">${pc}%</div><h2>${pc>=75?'PASS ✅':'Below 75% ❌'}</h2><p>${G.ok} / ${G.qs.length}. Pass mark 75% (QTR/DOC/201).</p></div>${G.missed.size?`<h3>Review</h3>${[...G.missed].map(id=>card(PBY[id])).join('')}`:''}<div class="ctl"><button class="btn" data-go="exam">↻ New exam</button><button class="btn ghost" data-go="home">Home</button></div>`;return}
 const q=G.qs[G.qi];
 m.innerHTML=`<div class="mhead"><button class="x" data-go="home">✕</button><div><b>Mock Board</b><div class="stg">${G.qi+1} / ${G.qs.length}</div></div><div class="err">✅ ${G.ok}</div></div><div class="q">${q.q}</div><div class="opts">${q.opts.map((o,k)=>`<button class="opt ${G.ans!==null?(o===q.a?'good':(k===G.ans?'bad':'')):''}" data-ea="${k}" ${G.ans!==null?'disabled':''}>${esc(o)}</button>`).join('')}</div>
 ${G.ans!==null?`<div class="why ${q.opts[G.ans]===q.a?'g':'b'}">${esc(q.why)}</div><div class="ctl"><button class="btn" id="eNext">Next ▶</button></div>`:''}`}


// ---------- regulations
function regQs(){const q=[];REGS.forEach(r=>{
 q.push(mk('What does <b>'+esc(r[0])+'</b> do?',r[3],REGS.filter(x=>x!==r).map(x=>x[3]),'Where: '+r[2]+'. Trick: '+r[5],null));
 q.push(mk('Where do you find <b>'+esc(r[0])+'</b>?',r[2],[...new Set(REGS.filter(x=>x[2]!==r[2]).map(x=>x[2]))],r[5],null));
 q.push(mk('Which Part is this?<div class="stepq">'+esc(r[3])+'</div>',r[0],REGS.filter(x=>x!==r).map(x=>x[0]),r[5],null));
 q.push(mk('<b>'+esc(r[0])+'</b> is mainly for:',r[4],[...new Set(REGS.filter(x=>x[4]!==r[4]).map(x=>x[4]))],r[5],null));
 if(r[6]){q.push(mk('Official title of <b>'+esc(r[0])+'</b>?',r[6],REGS.filter(x=>x!==r&&x[6]).map(x=>x[6]),'📍 '+r[7]+' ('+r[2]+')',null));
  q.push(mk('Which Part has the official title:<div class="stepq">'+esc(r[6])+'</div>',r[0],REGS.filter(x=>x!==r).map(x=>x[0]),'📍 '+r[7],null));}});
 q.push(mk('In each QCAR 1003 annex, <b>Section A</b> is for:','The organisation (company requirements)',['The authority (QCAA procedures)','The pilots','The passengers'],'Section A = organisation, Section B = authority.',null));
 q.push(mk('In each QCAR 1003 annex, <b>Section B</b> is for:','The authority (QCAA procedures)',['The organisation (company requirements)','The certifying staff','The manufacturer'],'Section A = organisation, Section B = authority.',null));
 return q}
function paraQs(){const q=[];PARAS.forEach(p=>{
 q.push(mk('What is <b>'+esc(p[0])+'</b>?',p[1]+': '+p[2],PARAS.filter(x=>x!==p).map(x=>x[1]+': '+x[2]),'',null));
 q.push(mk('Which paragraph covers: <b>'+esc(p[1])+'</b>?',p[0],PARAS.filter(x=>x!==p).map(x=>x[0]),p[2],null));});return q}
function vStudy(m,title,tabsKey,items,cardHtml,listHtml,qfn){
 if(!G){G={mode:'list',i:0,flip:false,qs:null,qi:0,ans:null,ok:0}}
 const tabs=`<div class="tabs"><button class="${G.mode==='list'?'on':''}" data-sm="list">Learn</button><button class="${G.mode==='cards'?'on':''}" data-sm="cards">Flashcards</button><button class="${G.mode==='quiz'?'on':''}" data-sm="quiz">Quiz</button></div>`;
 if(G.mode==='list'){m.innerHTML=`<h2>${title}</h2>${tabs}${listHtml}`;return}
 if(G.mode==='cards'){const it=items[G.i];m.innerHTML=`<h2>${title}</h2>${tabs}<div class="flash" id="flip"><div class="fn">${G.i+1} / ${items.length}</div>${G.flip?`<div class="fb">${cardHtml(it)}</div>`:`<div class="ff">${esc(it[0])}<small>${view==='where'?'Tap: where do you find it?':view==='leg'?'Tap: show the answer':view==='man'||view==='defs'?'Tap: what is it?':'Tap: what does it do?'}</small></div>`}</div><div class="ctl"><button class="btn ghost" data-sc="-1">◀</button><button class="btn ghost" data-sc="1">▶</button></div>`;return}
 if(!G.qs){G.qs=shuffle(qfn()).slice(0,20);G.qi=0;G.ok=0}
 if(G.qi>=G.qs.length){if(!G.saved){addXP(G.ok*3);G.saved=1}m.innerHTML=`<h2>${title}</h2>${tabs}<div class="result"><div class="big">${Math.round(G.ok/G.qs.length*100)}%</div><p>${G.ok} of ${G.qs.length} correct</p></div><div class="ctl"><button class="btn" data-sm="quiz">↻ New quiz</button></div>`;return}
 const q=G.qs[G.qi];
 m.innerHTML=`<h2>${title}</h2>${tabs}<div class="qn">${G.qi+1} / ${G.qs.length} · ✅ ${G.ok}</div><div class="q">${q.q}</div><div class="opts">${q.opts.map((o,k)=>`<button class="opt ${G.ans!==null?(o===q.a?'good':(k===G.ans?'bad':'')):''}" data-ra="${k}" ${G.ans!==null?'disabled':''}>${esc(o)}</button>`).join('')}</div>
 ${G.ans!==null?`<div class="why ${q.opts[G.ans]===q.a?'g':'b'}"><b>${q.opts[G.ans]===q.a?'Correct!':'Not quite.'}</b> ${esc(q.why)}</div><div class="ctl"><button class="btn" id="rNext">Next ▶</button></div>`:''}`}
function vRegs(m){const groups=[...new Set(REGS.map(r=>r[1]))];
 vStudy(m,'⚖️ Regulations','regs',REGS,r=>`<b>${esc(r[0])}</b>${r[6]?`<p><i>${esc(r[6])}</i> <small>(${esc(r[7])})</small></p>`:''}<p>${esc(r[3])}</p><p><b>For:</b> ${esc(r[4])}<br><b>Where:</b> ${esc(r[2])}</p><div class="trick"><b>Trick</b>${esc(r[5])}</div>`,
 `<div class="trick"><b>Big picture</b>Law 15 of 2002 is the law. The QCARs are the rules under it. QCAR 1003 has the maintenance Parts (M, 145, 66, 147, CAMO). In each annex, Section A = organisation, Section B = authority (QCAA).</div>`+
 groups.map(g=>`<div class="cathead" style="--c:#7c3aed">${esc(g)}</div>`+REGS.filter(r=>r[1]===g).map(r=>`<div class="rcard"><div class="rh"><b>${esc(r[0])}</b><span>${esc(r[2])}</span></div>${r[6]?`<p class="rf"><b>Official title:</b> ${esc(r[6])} <small>(${esc(r[7])})</small></p>`:''}<p>${esc(r[3])}</p><p class="rf"><b>For:</b> ${esc(r[4])}</p><p class="rt">💡 ${esc(r[5])}</p></div>`).join('')).join(''),regQs)}
function vParas(m){
 vStudy(m,'🔢 Key Paragraphs','paras',PARAS,p=>`<b>${esc(p[0])}</b><p><b>${esc(p[1])}</b></p><p>${esc(p[2])}</p>`,
 `<div class="trick"><b>How to read them</b>M.A.xxx = Part M, Section A (organisation). 145.A.xxx = Part 145, Section A. The B paragraphs are for the authority.</div><table class="ft">${PARAS.map(p=>`<tr><td><b>${esc(p[0])}</b></td><td><b>${esc(p[1])}</b><br><small>${esc(p[2])}</small></td></tr>`).join('')}</table>`,paraQs)}


function whereQs(){const q=[];WHERE.forEach(w=>{
 q.push(mk('Where can you find: <b>'+esc(w[0])+'</b>?',w[1],WHERE.filter(x=>x[1]!==w[1]).map(x=>x[1]),'Say it: "'+w[0]+' is in '+w[1]+'."',null));
 q.push(mk('What do you find in <b>'+esc(w[1])+'</b>?',w[0],WHERE.filter(x=>x[1]!==w[1]).map(x=>x[0]),'',null));});return q}
function vWhere(m){const groups=[...new Set(WHERE.map(w=>w[2]))];
 vStudy(m,'📍 Where to Find','where',WHERE,w=>`<b>${esc(w[1])}</b><p>${esc(w[0])}</p>`,
 `<div class="trick"><b>How to answer the board</b>Say the manual, then the section. Example: "MDD is raised in the tech log as per CAP 1.1.1.4.5. MOCC gives the MEL Control Number. Repair intervals are in CAP 1.1.2."</div>`+
 groups.map(g=>`<div class="cathead" style="--c:#dc2626">${esc(g)}</div><table class="ft">`+WHERE.filter(w=>w[2]===g).map(w=>`<tr><td>${esc(w[0])}</td><td><b>${esc(w[1])}</b></td></tr>`).join('')+`</table>`).join(''),whereQs)}


function manFacts(){const f=[];MANUALS.forEach(M=>{
 f.push([M.id+': what is it?',M.name+'. '+M.ref+'. '+M.who]);
 M.parts.forEach(p=>f.push([M.id+' Part '+p[0],p[1]]));
 M.keys.forEach(k=>f.push([k[0],k[1]]));
 if(M.supps.length)f.push([M.id+' supplements ('+M.supps.length+')',M.supps.join(', ')]);});return f}
function supOwner(x){const a=MANUALS[0].supps.some(s=>s===x),b=MANUALS[1].supps.some(s=>s===x);
 if(SUP_COMMON.includes(x))return 'Both MOE and CAME';return a?'MOE':b?'CAME':null}
const TK=[/release to service/i,/occurrence report/i,/critical maintenance/i,/handover/i,/technical log/i,/quality notice/i,/technical notice/i,/documents (on board|carried)/i,/etops/i,/cabin (discrepancy|deferred)? ?log|cabin discrepancy/i,/mor criteria|reportable occurrences/i,/deferred defect/i];
function tk(t){const i=TK.findIndex(r=>r.test(t));return i<0?t:'#'+i}
function manQs(){const q=[];const owners=['MOE','CAME','Both MOE and CAME','MTOE'];
 MANUALS.forEach(M=>{
  q.push(mk('What is the <b>'+M.id+'</b>?',M.name,MANUALS.filter(x=>x!==M).map(x=>x.name),M.trick,null));
  M.parts.forEach(p=>{q.push(mk('In the <b>'+M.id+'</b>, Part '+esc(p[0])+' is:',p[1],M.parts.filter(x=>x!==p).map(x=>x[1]),M.trick,null));
   q.push(mk('Which part of the <b>'+M.id+'</b> is:<div class="stepq">'+esc(p[1])+'</div>','Part '+p[0],M.parts.filter(x=>x!==p).map(x=>'Part '+x[0]),M.trick,null));});
  M.keys.forEach(k=>{const all=MANUALS.flatMap(x=>x.keys);
   const ok=all.filter(x=>tk(x[1])!==tk(k[1]));
   q.push(mk('What is in <b>'+esc(k[0])+'</b>?',k[1],ok.map(x=>x[1]),M.trick,null));
   q.push(mk('Where do you find: <b>'+esc(k[1])+'</b>?',k[0],ok.map(x=>x[0]),M.trick,null));});
  if(M.supOf!=='Main manual (Part 145)'&&!M.supOf.startsWith('Main'))q.push(mk('The <b>'+M.id+'</b> is a supplement of:',M.supOf,owners.filter(o=>o!==M.supOf),M.trick,null));
 });
 const allS=[...new Set(MANUALS[0].supps.concat(MANUALS[1].supps))];
 allS.forEach(x=>{const o=supOwner(x);q.push(mk('<b>'+esc(x)+'</b> is a supplement of:',o,owners.filter(y=>y!==o),'MOE supplements: TPM, Shelf Life, NDT, Capability Registers, Authorised Staff List. CAME supplements: CTRL RJS. Common: RAC, Forms register, Technical SMS.',null));});
 const meOnly=MANUALS[0].supps.filter(x=>supOwner(x)==='MOE'),caOnly=MANUALS[1].supps.filter(x=>supOwner(x)==='CAME');
 caOnly.forEach(x=>q.push(mk('Which one is a <b>CAME</b> supplement (not MOE)?',x,meOnly,'CAME supplements: CTRL RJS.',null)));
 meOnly.forEach(x=>q.push(mk('Which one is an <b>MOE</b> supplement (not CAME)?',x,caOnly,'TPM is the main MOE supplement.',null)));
 q.push(mk('How many parts and supplements does the <b>CAME</b> have?','7 parts, 7 supplements',['8 parts, 9 supplements','5 parts, 7 supplements','7 parts, 4 supplements'],'CAME: 7 / 7.',null));
 q.push(mk('How many supplements does the <b>MOE</b> have?','9',['7','5','12'],'TPM, Shelf Life, NDT, Capability Registers, Authorised Staff List, RAC, Forms register, Technical SMS, SMS Procedure.',null));
 return q}
function vMan(m){const F=manFacts();
 vStudy(m,'📚 Manuals','man',F,f=>`<b>${esc(f[0])}</b><p>${esc(f[1])}</p>`,
 `<div class="trick"><b>Big picture</b>MOE = HOW we fix (Part 145). CAME = WHEN to fix (CAMO). TPM is under the MOE. CAP and LSM are under the CAME. RAC, Forms register and Technical SMS are under both.</div>`+
 MANUALS.map(M=>`<div class="rcard" style="border-left-color:#0f766e"><div class="rh"><b>${M.id}</b><span>${esc(M.ref)}</span></div><p><b>${esc(M.name)}</b></p><p>${esc(M.who)}</p><p class="rf"><b>${M.supOf.startsWith('Main')?'Level':'Supplement of'}:</b> ${esc(M.supOf)}</p><p class="rt">💡 ${esc(M.trick)}</p>`+
 (M.parts.length?`<p><b>Table of contents</b></p><table class="ft">${M.parts.map(p=>`<tr><td><b>${esc(p[0])}</b></td><td>${esc(p[1])}</td></tr>`).join('')}</table>`:'')+
 (M.keys.length?`<p><b>Key sections</b></p><table class="ft">${M.keys.map(k=>`<tr><td><b>${esc(k[0])}</b></td><td>${esc(k[1])}</td></tr>`).join('')}</table>`:'')+
 (M.supps.length?`<p><b>Supplements (${M.supps.length})</b></p><ol>${M.supps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'')+`</div>`).join(''),manQs)}


function defQs(){const q=[];DEFS.forEach(d=>{
 q.push(mk('What is <b>'+esc(d[0])+'</b>?',d[1],DEFS.filter(x=>x!==d).map(x=>x[1]),'Where: '+d[2],null));
 q.push(mk('Which term is this?<div class="stepq">'+esc(d[1])+'</div>',d[0],DEFS.filter(x=>x!==d).map(x=>x[0]),'Where: '+d[2],null));});
 q.push(mk('Oil on the hangar floor is a:','Hazard',['Risk','Occurrence','Concession'],'Hazard = WHAT can cause harm. Risk = how likely and how bad.',null));
 return q}
function vDefs(m){
 vStudy(m,'❓ What is...?','defs',DEFS,d=>`<b>${esc(d[0])}</b><p>${esc(d[1])}</p><p class="rf">📍 ${esc(d[2])}</p>`,
 `<div class="trick"><b>How to answer</b>Say what it is in one line, give one example, then say where to find it. Example: "A hazard is what can cause harm, like oil on the floor. Risk is how likely and how bad. It is in the Safety Procedures Manual 8.3."</div><table class="ft">${DEFS.map(d=>`<tr><td><b>${esc(d[0])}</b></td><td>${esc(d[1])}<br><small>📍 ${esc(d[2])}</small></td></tr>`).join('')}</table>`,defQs)}


function legQs(){return LEG.map(l=>mk(esc(l[0]),l[1],l[2],'📍 '+l[3],null))}
function vLeg(m){
 vStudy(m,'📜 Legislation (M10)','leg',LEG,l=>`<p><small>${esc(l[0])}</small></p><p><b>${esc(l[1])}</b></p><p class="rf">📍 ${esc(l[3])}</p>`,
 `<div class="trick"><b>Ladder</b>Law 15 of 2002 (the law) &gt; QCARs (hard law: WHAT) &gt; AMC and GM (soft law: HOW) &gt; company manuals (MOE, CAME) &gt; procedures (TPM, CAP).</div><table class="ft">${LEG.map(l=>`<tr><td><b>${esc(l[0])}</b></td><td>${esc(l[1])}<br><small>📍 ${esc(l[3])}</small></td></tr>`).join('')}</table>`,legQs)}


// ---------- question bank (moved from Board Quiz)
const BT=Object.fromEntries(BANK_TOPICS.map(t=>[t[0],{name:t[1],col:t[2]}]));
const bid=r=>{let h=5381;const s=r[0]+':'+r[1];for(let i=0;i<s.length;i++)h=(h*33+s.charCodeAt(i))|0;return 'b'+(h>>>0).toString(36)};
const BIDS=BANKQ.map(bid);
function bankPool(t){return BANKQ.map((r,i)=>i).filter(i=>t==='all'||(t==='missed'?S.bm[BIDS[i]]:BANKQ[i][0]===t))}
function bankWhy(r){return (r[5]?r[5]+' ':'')+'📍 '+r[4]+(r[6]?'':' (page not checked)')}
function vBank(m){vBank2(m);const r=document.getElementById('kChips'),c=r&&r.querySelector('.pchip.on');if(r&&c)r.scrollLeft=Math.max(0,c.offsetLeft-r.offsetLeft-20)}
function vBank2(m){
 if(!S.bm||typeof S.bm!=='object')S.bm={};if(!S.bs||typeof S.bs!=='object')S.bs={};
 if(!G)G={mode:'quiz',t:'all',qs:null,qi:0,ans:null,ok:0};
 const nMiss=BIDS.filter(id=>S.bm[id]).length;
 const tabs=`<div class="tabs"><button class="${G.mode==='quiz'?'on':''}" data-km="quiz">Quiz</button><button class="${G.mode==='learn'?'on':''}" data-km="learn">Learn</button></div>`;
 const chips=`<div class="pchips row" id="kChips">${[['all','All ('+BANKQ.length+')'],['missed','Missed ('+nMiss+')'],...BANK_TOPICS.map(t=>[t[0],t[1]+' ('+BANKQ.filter(r=>r[0]===t[0]).length+')'])].map(([k,n])=>`<button class="pchip ${G.t===k?'on':''}" data-kt="${k}">${esc(n)}</button>`).join('')}</div>`;
 const head=`<h2>🗂️ Question Bank</h2>${tabs}${chips}`;
 const pool=bankPool(G.t);
 if(G.mode==='learn'){m.innerHTML=head+(pool.length?pool.map(i=>{const r=BANKQ[i];return `<div class="rcard" style="border-left-color:${BT[r[0]].col}"><p><b>${esc(r[1])}</b></p><p>${esc(r[2])}</p>${r[5]?`<p class="rt">💡 ${esc(r[5])}</p>`:''}<p class="rf">📍 ${esc(r[4])}${r[6]?'':' <span class="warn">⚠ page not checked</span>'}</p></div>`}).join(''):'<p class="rf">No missed questions. Well done.</p>');return}
 if(!pool.length&&!G.qs){m.innerHTML=head+'<p class="rf">No missed questions. Well done.</p>';return}
 if(!G.qs){const fresh=shuffle(pool.filter(i=>!S.bs[BIDS[i]])),seen=shuffle(pool.filter(i=>S.bs[BIDS[i]]));G.qs=[...fresh,...seen].slice(0,20).map(i=>{const r=BANKQ[i];const q=mk(esc(r[1]),r[2],r[3],bankWhy(r),null);q.bi=i;return q});G.qi=0;G.ok=0;G.ans=null;G.saved=0}
 if(G.qi>=G.qs.length){if(!G.saved){addXP(G.ok*3);G.saved=1}m.innerHTML=head+`<div class="result"><div class="big">${Math.round(G.ok/G.qs.length*100)}%</div><p>${G.ok} of ${G.qs.length} correct</p></div><div class="ctl"><button class="btn" data-kr="1">↻ New quiz</button></div>`;return}
 const q=G.qs[G.qi];
 m.innerHTML=head+`<div class="qn">${G.qi+1} / ${G.qs.length} · ✅ ${G.ok} · ${esc(BT[BANKQ[q.bi][0]].name)}</div><div class="q">${q.q}</div><div class="opts">${q.opts.map((o,k)=>`<button class="opt ${G.ans!==null?(o===q.a?'good':(k===G.ans?'bad':'')):''}" data-ka="${k}" ${G.ans!==null?'disabled':''}>${esc(o)}</button>`).join('')}</div>
 ${G.ans!==null?`<div class="why ${q.opts[G.ans]===q.a?'g':'b'}"><b>${q.opts[G.ans]===q.a?'Correct!':'Not quite.'}</b> ${esc(q.why)}</div><div class="ctl"><button class="btn" id="kNext">Next ▶</button></div>`:''}`}

// ---------- past board questions (self-check drill)
function vPast(m){
 const groups=[...new Set(PASTQ.map(x=>x[0]))];
 if(!G)G={mode:'drill',grp:'All',q:null,i:0,show:false,ok:0,again:0};
 const tabs=`<div class="tabs"><button class="${G.mode==='drill'?'on':''}" data-pm="drill">Drill</button><button class="${G.mode==='learn'?'on':''}" data-pm="learn">Learn</button></div>`;
 const chips=`<div class="pchips">${['All',...groups].map(g=>`<button class="pchip ${G.grp===g?'on':''}" data-pg="${esc(g)}">${esc(g)}</button>`).join('')}</div>`;
 const pool=PASTQ.filter(x=>G.grp==='All'||x[0]===G.grp);
 const ans=x=>`<p>${esc(x[2])}</p><p class="rf">📍 ${esc(x[3])}${x[4]?'':' <span class="warn">⚠ check in the manual</span>'}</p>`;
 if(G.mode==='learn'){m.innerHTML=`<h2>🎯 Board Questions</h2>${tabs}${chips}`+pool.map((x,k)=>`<div class="rcard" style="border-left-color:#be123c"><p><b>${k+1}. ${esc(x[1])}</b></p>${ans(x)}</div>`).join('');return}
 if(!G.q){G.q=shuffle(pool.map(x=>PASTQ.indexOf(x)));G.i=0;G.ok=0;G.again=0;G.show=false}
 if(G.i>=G.q.length){if(!G.saved){addXP(G.ok*2);G.saved=1}m.innerHTML=`<h2>🎯 Board Questions</h2>${tabs}${chips}<div class="result"><div class="big">✅ ${G.ok}</div><p>Knew it first time: ${G.ok}. Repeated: ${G.again}.</p></div><div class="ctl"><button class="btn" data-pr="1">↻ Again</button></div>`;return}
 const x=PASTQ[G.q[G.i]];
 m.innerHTML=`<h2>🎯 Board Questions</h2>${tabs}${chips}<div class="qn">${G.i+1} / ${G.q.length} · ${esc(x[0])}</div><div class="q">${esc(x[1])}</div>
 ${G.show?`<div class="why g">${ans(x)}</div><div class="ctl"><button class="btn ghost" data-pk="0">🔁 Again</button><button class="btn" data-pk="1">✅ I knew it</button></div>`:`<p class="rf">Say your answer out loud like at the board, then tap.</p><div class="ctl"><button class="btn" data-ps="1">Show answer</button></div>`}`}

// ---------- events
document.addEventListener('click',e=>{const t=e.target.closest('button,#flip');if(!t)return;const d=t.dataset;
 if(view==='past'&&G){
  if(d.pm){G.mode=d.pm;render();return}
  if(d.pg){G.grp=d.pg;G.q=null;G.saved=0;render();return}
  if(d.pr){G.q=null;G.saved=0;render();return}
  if(d.ps){G.show=true;render();return}
  if(d.pk!==undefined){if(d.pk==='1'){if(!G.rep||!G.rep.has(G.q[G.i]))G.ok++}else{G.again++;G.rep=G.rep||new Set();G.rep.add(G.q[G.i]);G.q.push(G.q[G.i])}G.i++;G.show=false;render();window.scrollTo(0,0);return}}
 if(view==='bank'&&G){
  if(d.km){G={mode:d.km,t:G.t,qs:null,qi:0,ans:null,ok:0};render();return}
  if(d.kt){G={mode:G.mode,t:d.kt,qs:null,qi:0,ans:null,ok:0};render();return}
  if(d.kr){G.qs=null;render();return}
  if(d.ka!==undefined&&G.qs&&G.ans===null){G.ans=+d.ka;const q=G.qs[G.qi],id=BIDS[q.bi];S.bs[id]=1;if(q.opts[G.ans]===q.a){G.ok++;delete S.bm[id]}else{S.bm[id]=1;vibrate()}save();render();return}
  if(t.id==='kNext'){G.qi++;G.ans=null;render();window.scrollTo(0,0);return}}
 if((view==='regs'||view==='paras'||view==='where'||view==='man'||view==='defs'||view==='leg')&&G){const n=(view==='regs'?REGS:view==='paras'?PARAS:view==='man'?manFacts():view==='defs'?DEFS:view==='leg'?LEG:WHERE).length;
  if(d.sm){G={mode:d.sm,i:0,flip:false,qs:null,qi:0,ans:null,ok:0};render();return}
  if(t.id==='flip'){G.flip=!G.flip;render();return}
  if(d.sc){G.i=(G.i+(+d.sc)+n)%n;G.flip=false;render();return}
  if(d.ra!==undefined){G.ans=+d.ra;const q=G.qs[G.qi];if(q.opts[G.ans]===q.a)G.ok++;else vibrate();render();return}
  if(t.id==='rNext'){G.qi++;G.ans=null;render();window.scrollTo(0,0);return}}
 if(d.go){go(d.go);return}
 if(d.proc){go('proc',d.proc);return}
 if(d.mission){cur=d.mission;view='mission';G=null;render();window.scrollTo(0,0);return}
 if(d.nextp){const r=recommend().filter(p=>p.id!==cur);cur=r[0].id;view='proc';G=null;render();window.scrollTo(0,0);return}
 if(d.ord!==undefined){const i=+d.ord,need=G.ord.length;if(i===need){G.ord.push(i)}else{G.err++;vibrate();t.classList.add('shake');setTimeout(()=>t.classList.remove('shake'),400);$('.err').textContent='❌ '+G.err;return}render();return}
 if(d.miss!==undefined){const M=G.miss;M.pick=+d.miss;if(M.q.opts[M.pick]!==M.q.a){G.err++;vibrate()}render();return}
 if(t.id==='toQ'){G.stage=3;G.ans=null;render();return}
 if(d.qa!==undefined){G.ans=+d.qa;const q=G.qs[G.qi];if(q.opts[G.ans]!==q.a){G.err++;vibrate()}render();return}
 if(t.id==='nextQ'){G.qi++;G.ans=null;render();window.scrollTo(0,0);return}
 if(d.sa!==undefined){G.ans=+d.sa;const q=G.qs[G.qi];if(q.opts[G.ans]===q.a){G.combo++;G.pts+=10*Math.min(G.combo,5)}else{G.combo=0;G.lives--;G.missed.add(q.pid);vibrate()}render();return}
 if(t.id==='simNext'){G.qi++;G.ans=null;render();window.scrollTo(0,0);return}
 if(d.bm){G={mode:d.bm,i:0,flip:false,qs:null,qi:0,ans:null,ok:0};render();return}
 if(t.id==='flip'){G.flip=!G.flip;render();return}
 if(d.bc){G.i=(G.i+(+d.bc)+20)%20;G.flip=false;render();return}
 if(d.ba!==undefined){G.ans=+d.ba;const q=G.qs[G.qi];if(q.opts[G.ans]===q.a)G.ok++;else vibrate();render();return}
 if(t.id==='bNext'){G.qi++;G.ans=null;render();return}
 if(d.ml!==undefined){G.sel=+d.ml;render();return}
 if(d.mr!==undefined){if(G.sel===null)return;const f=G.set[G.sel];if(f[1]===G.right[+d.mr]){G.done.push(f[0]);G.sel=null}else{G.err++;vibrate()}render();return}
 if(d.ea!==undefined){G.ans=+d.ea;const q=G.qs[G.qi];if(q.opts[G.ans]===q.a)G.ok++;else{vibrate();q.pid&&G.missed.add(q.pid)}render();return}
 if(t.id==='eNext'){G.qi++;G.ans=null;render();window.scrollTo(0,0);return}
});
render();
if('serviceWorker' in navigator&&location.protocol==='https:'){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
