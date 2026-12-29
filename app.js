new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,b-1,c)};
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const dd=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const GG=['dom','lun','mar','mer','gio','ven','sab'];
const fmt=s=>{const d=pd(s);return `${GG[d.getDay()]} ${d.getDate()}/${d.getMonth()+1}`};
const KIND={c:'concetto',n:'numeri',x:'calcolo',s:'caso',e:'evidenza'};
let TODAY=ymd(new Date());
const S={ess:new Set(),extra:0,db:null,decks:[],cards:[],byId:{},deck:{},prog:{},lez:[],note:{},log:{},cfg:{nuove:8},sess:null,ready:false};

let toastT;function flash(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3200)}
let wq=Promise.resolve();
function save(path,data){wq=wq.then(()=>S.db.doc(path).set(data)).catch(e=>{console.warn(e);flash('Salvataggio non riuscito: il telefono non ha registrato la risposta.')});return wq}
const seen=c=>{const p=S.prog[c.id];return !!(p&&p.reps>0)};
const isDue=c=>{const p=S.prog[c.id];return !!(p&&p.reps>0&&p.due<=TODAY)};
const excl=()=>S.cfg.esclusi||[];
const inOggi=c=>!excl().includes(c.deck);
const saveCfg=()=>save('config/utente',{nuove:S.cfg.nuove||8,esclusi:excl()});
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const hash=s=>{let h=0;for(const ch of s)h=(h*31+ch.charCodeAt(0))>>>0;return h};
const L=()=>S.log[TODAY]||(S.log[TODAY]={tot:0,nuove:0,no:0,fatica:0,si:0,allen:0,allenNo:0});
let logT=null,logDirty=false;
function bumpLog(){logDirty=true;clearTimeout(logT);logT=setTimeout(flushLog,3000)}
function flushLog(){if(!logDirty||!S.db)return;logDirty=false;clearTimeout(logT);save('log/'+TODAY,{...L()})}

function schedule(id,p0,g){
  const p=Object.assign({ivl:0,ease:2.5,reps:0,lapses:0},p0||{});
  const first=!p.reps;
  // giorni di ritardo reale oltre l'intervallo previsto: una carta ricordata dopo una pausa riceve credito
  const late=p.ivl>0&&p.last?Math.max(0,dd(p.last,TODAY)-p.ivl):0;
  const good=()=>p.ivl===0?(first?3:1):Math.max(p.ivl+1,Math.round((p.ivl+late/2)*p.ease));
  if(g===0){p.no=(p.no||0)+1;if(p.ivl>0)p.lapses++;p.ease=Math.max(1.3,+(p.ease-0.2).toFixed(2));p.ivl=0}
  else if(g===1){p.ivl=p.ivl===0?1:Math.max(p.ivl+1,Math.round((p.ivl+late/4)*1.2));p.ease=Math.max(1.3,+(p.ease-0.15).toFixed(2))}
  else if(g===2){p.ivl=good()}
  else{const gd=good();p.ivl=p.ivl===0?gd+2:Math.max(gd+1,Math.round((p.ivl+late)*p.ease*1.3));p.ease=Math.min(3,+(p.ease+0.15).toFixed(2))}
  if(p.ivl>4)p.ivl=Math.round(p.ivl*(0.95+(hash(id+p.reps)%11)/100));
  p.ivl=Math.min(p.ivl,180);p.reps++;p.last=TODAY;p.g=g;p.due=addDays(TODAY,p.ivl);
  return p;
}
const ivlTxt=(c,g)=>{if(g===0)return 'di nuovo oggi';const p=schedule(c.id,S.prog[c.id],g);return p.ivl===1?'domani':`tra ${p.ivl} g`};

async function load(){
  const t=setTimeout(()=>{if(!S.ready)msgAll('Il caricamento sta impiegando troppo: controlla la connessione e riapri la pagina.')},10000);
  const db=S.db=DB; // db.js: i dati stanno solo su questo telefono
  try{
    const getJ=f=>fetch(f).then(r=>r.ok?r.json():null).catch(()=>null);
    const [fd,fp,dk,pr,cf,lg,nt]=await Promise.all([getJ('decks.json'),getJ('piano.json'),...['decks','progress','config','log','note'].map(c=>db.collection(c).get())]);
    clearTimeout(t);
    const dm={};for(const d of (fd||[]))dm[d.id]=d;// carte private, importate solo su questo telefono: con «aggiungi» si uniscono al mazzo pubblico, altrimenti sono un mazzo a sé
    for(const d of dk.docs){const x=d.data(),m=dm[d.id];dm[d.id]=x.aggiungi&&m?{...m,cards:[...m.cards,...x.cards.filter(c=>!m.cards.some(y=>y.id===c.id))]}:{id:d.id,...x}}
    S.decks=Object.values(dm).sort((a,b)=>(a.ordine||0)-(b.ordine||0));
    S.ess=new Set((fp&&fp.essenziali)||[]);
    if(fp)S.lez=(fp.lezioni||[]).map(l=>({...l,mazzi:[...(l.mazzi||[])]})).sort((a,b)=>a.data.localeCompare(b.data));
    S.cards=[];S.byId={};S.deck={};
    for(const d of S.decks){S.deck[d.id]=d;for(const c of (d.cards||[])){const x={...c,deck:d.id,target:c.d||d.target||'2099-12-31',ord:d.ordine||0,ess:!!c.ess||S.ess.has(c.id)};S.cards.push(x);S.byId[x.id]=x}}
    for(const d of pr.docs){const v=d.data();S.prog[d.id]={...v,pz:v.pz?{...v.pz}:undefined};if(!S.prog[d.id].pz)delete S.prog[d.id].pz}
    for(const d of cf.docs){const v=d.data();if(d.id==='piano')S.lez=(v.lezioni||[]).map(l=>({...l,mazzi:[...(l.mazzi||[])]})).sort((a,b)=>a.data.localeCompare(b.data));if(d.id==='utente')S.cfg={...S.cfg,...v}}
    for(const d of lg.docs)S.log[d.id]={...d.data()};
    for(const d of nt.docs)S.note[d.id]={...d.data()};
    S.ready=true;route();
  }catch(e){clearTimeout(t);console.warn(e);msgAll('Non riesco a leggere i dati. Riapri la pagina tra poco.')}
}
function msgAll(m){for(const id of ['#stage','#piano','#prog','#allen'])$(id).innerHTML=`<p class="msg">${esc(m)}</p>`}

/* ---------- lezioni e quota ---------- */
const over=l=>{const e=l.data2||l.data;return e<TODAY||(e===TODAY&&new Date().getHours()>=13)};
const lezFuture=()=>S.lez.filter(l=>!over(l));
function ready(l){const cs=S.cards.filter(c=>l.mazzi.includes(c.deck)),es=cs.filter(c=>c.ess);const ok=es.filter(c=>{const p=S.prog[c.id];return p&&p.reps>0&&p.g>0}).length;return{tot:cs.length,ess:es.length,vis:cs.filter(seen).length,pct:es.length?Math.round(ok/es.length*100):0}}
const CAP=25; // ripassi al giorno durante un rientro
const arretrato=()=>S.cards.filter(c=>isDue(c)&&inOggi(c)).length;
const ripLeft=()=>Math.max(0,CAP+(S.extra||0)-(L().rip||0));
function quota(){
  const base=S.cfg.nuove||8,ess=S.cards.filter(c=>!seen(c)&&inOggi(c)&&c.ess);let need=0,why=null,nEss=0;
  for(const l of lezFuture()){const n=ess.filter(c=>c.target<=l.data).length;if(!n)continue;const q=Math.ceil(n/Math.max(1,dd(TODAY,l.data)));if(q>need){need=q;why=l;nEss=n}}
  const ar=arretrato(),rientro=ar>CAP;
  const tot=rientro?0:Math.min(15,Math.max(base,need));
  return{n:Math.max(0,tot-(L().nuove||0)),tot,need,base,why,nEss,ar,rientro};
}
const when=l=>{const n=dd(TODAY,l.data);return n<=0?'oggi':n===1?'domani':`tra ${n} giorni`};

/* ---------- sessione ---------- */
function buildDaily(filtro){
  const sc=filtro?c=>filtro.includes(c.deck):inOggi;
  const q=quota(),rientro=!filtro&&q.rientro;
  // rischio: quanto la carta ha superato il suo intervallo (giorni passati / intervallo)
  const risk=c=>{const p=S.prog[c.id];return (dd(p.last||TODAY,TODAY)+1)/Math.max(1,p.ivl||0)};
  let due=S.cards.filter(c=>isDue(c)&&sc(c));
  due=rientro?shuffle(due.sort((a,b)=>risk(b)-risk(a)).slice(0,ripLeft())):shuffle(due);
  const ord=(a,b)=>(b.ess?1:0)-(a.ess?1:0)||a.target.localeCompare(b.target)||a.ord-b.ord||a.id.localeCompare(b.id);
  const nu=rientro?[]:S.cards.filter(c=>!seen(c)&&sc(c)).sort(ord).slice(0,filtro?Math.max(q.n,q.base):q.n);
  const out=[];
  if(!nu.length)out.push(...due);
  else{const k=Math.max(1,Math.floor(due.length/nu.length));let i=0;for(const c of nu){for(let t=0;t<k&&i<due.length;t++)out.push(due[i++]);out.push(c)}while(i<due.length)out.push(due[i++])}
  const label=filtro?(filtro.length===1?'Solo questo mazzo':`Solo ${filtro.length} mazzi`):null;
  return{mode:'oggi',q:out.map(c=>c.id),pos:0,flip:false,res:[0,0,0,0],shown:new Set(),isNew:new Set(nu.map(c=>c.id)),quota:filtro?null:q,filtro:filtro||null,label};
}
function startDaily(){S.sess=buildDaily(null)}
function startPractice(ids,label){
  if(!ids.length){flash('Nessuna carta con questi criteri.');return}
  flushLog();S.sess={mode:'allen',label,q:shuffle([...ids]),pos:0,flip:false,res:[0,0,0,0],shown:new Set(),isNew:new Set()};
  if(location.hash!=='#oggi')location.hash='#oggi';else renderOggi();
}
function startPre(l){
  const cs=S.cards.filter(c=>l.mazzi.includes(c.deck));
  const pri=c=>{const p=S.prog[c.id];return (!p||!p.reps?1:p.g>=2?2:0)*2+(c.ess?0:1)};
  const pick=shuffle(cs).sort((a,b)=>pri(a)-pri(b)).slice(0,20).map(c=>c.id);
  startPractice(pick,`Pre-test · ${l.giorno}`);
}

function strip(){
  const s=S.sess;
  const rest=s?s.q.slice(s.pos):[];const uniq=[...new Set(rest)];
  const nNew=s&&s.mode==='oggi'?uniq.filter(id=>s.isNew.has(id)&&!s.shown.has(id)).length:0;
  $('#lRip').textContent=s&&s.mode==='allen'?'In allenamento':'Ripassi';
  $('#sRip').textContent=s&&s.mode==='allen'?uniq.length:uniq.length-nNew;
  $('#sNew').textContent=s&&s.mode==='oggi'?nNew:'–';
  const l=lezFuture()[0],h=$('#sHint');
  if(l){const r=ready(l);$('#sLez').innerHTML=`<b>${esc(l.giorno)} · ${esc(when(l))}</b><div class="bar"><i style="width:${r.pct}%"></i></div><small>essenziali pronte al ${r.pct}% · ${r.vis}/${r.tot} carte viste</small>`}
  else $('#sLez').innerHTML='<b>nessuna in calendario</b>';
  const q=s&&s.quota;
  if(q&&q.rientro){h.hidden=false;h.textContent=`Rientro: ${q.ar} ripassi in arretrato. Oggi ne fai al massimo ${CAP}, prima quelli più a rischio. Le carte nuove ripartono quando l'arretrato scende a ${CAP} o meno.`}
  else if(q&&q.why&&q.need>15){h.hidden=false;h.textContent=`Per la lezione di ${q.why.giorno} ti mancano ${q.nEss} carte essenziali: servirebbero ${q.need} nuove al giorno, la pagina ne mette al massimo 15. Usa anche il pre-test.`}
  else if(q&&q.why&&q.need>q.base){h.hidden=false;h.textContent=`Oggi le nuove sono ${q.tot} invece di ${q.base}: ti mancano ${q.nEss} carte essenziali per la lezione di ${q.why.giorno}.`}
  else if(q&&q.why){h.hidden=false;h.textContent=`Per la lezione di ${q.why.giorno} ti mancano ${q.nEss} carte essenziali: con ${q.tot} nuove al giorno ci arrivi.`}
  else h.hidden=true;
}

function renderOggi(){
  if(!S.cards.length){strip();$('#stage').innerHTML='<p class="msg">Le carte non sono ancora state caricate. Chiedi a Claude di caricarle.</p>';return}
  if(!S.sess)startDaily();
  strip();
  const s=S.sess,st=$('#stage');
  if(s.pos>=s.q.length){renderDone();return}
  const c=S.byId[s.q[s.pos]];s.flip=false;
  const pct=Math.round(s.pos/s.q.length*100);
  st.innerHTML=`<div class="track"><i style="width:${pct}%"></i></div>
  <article class="card">
    <div class="meta">${s.label?`<span class="mode">${esc(s.label)}</span>`:''}<span>${esc((S.deck[c.deck]||{}).titolo||c.deck)}</span><span>${esc(KIND[c.k]||'concetto')}</span>${c.ess?'<span class="ess">essenziale</span>':''}${s.mode==='oggi'&&s.isNew.has(c.id)&&!s.shown.has(c.id)?'<span class="new">nuova</span>':''}${c.v?'<span class="ver">da verificare</span>':''}</div>
    <h2 class="q" id="cq"></h2>
    <p class="say" id="say">Rispondi a voce, senza guardare. Poi gira la carta.</p>
    <div class="ans" id="ans" hidden><p class="a" id="ca"></p><p class="p" id="cp" hidden></p><p class="src" id="cs"></p></div>
    <div class="act" id="act"><button class="main" id="flip">Mostra la risposta</button></div>
    <div class="grades" id="grades" hidden>
      <button class="g g0" data-g="0">Non sapevo<small>${s.mode==='oggi'?esc(ivlTxt(c,0)):'la ripeto'}</small></button>
      <button class="g g1" data-g="1">A fatica<small>${s.mode==='oggi'?esc(ivlTxt(c,1)):'&nbsp;'}</small></button>
      <button class="g g2" data-g="2">Sapevo<small>${s.mode==='oggi'?esc(ivlTxt(c,2)):'&nbsp;'}</small></button>
      <button class="g g3" data-g="3">Facile<small>${s.mode==='oggi'?esc(ivlTxt(c,3)):'&nbsp;'}</small></button>
    </div>
    <p class="keys">Spazio gira la carta · da 1 a 4 per rispondere · S salta</p>
  </article>
  <div class="row"><button id="skip" title="Passa alla prossima senza registrare nulla">Salta, non contarla</button><button id="stop">${s.mode==='allen'?'Chiudi l\'allenamento':'Basta per ora'}</button></div>`;
  $('#cq').textContent=c.q;$('#ca').textContent=c.a;
  if(c.p){const p=$('#cp');p.hidden=false;p.innerHTML='<b>Perché conta: </b>';p.append(document.createTextNode(c.p))}
  $('#cs').textContent='Fonte: '+(c.src||'guida')+(c.v?' · verifica il dato sulla fonte originale prima di usarlo':'');
}
function flip(){const s=S.sess;if(!s||s.flip||s.pos>=s.q.length)return;s.flip=true;$('#ans').hidden=false;$('#grades').hidden=false;$('#act').hidden=true;$('#say').hidden=true}
function rate(g){
  const s=S.sess;if(!s||!s.flip)return;
  const id=s.q[s.pos],c=S.byId[id],lg=L();
  if(s.mode==='oggi'){
    const wasNew=!seen(c);
    const p=schedule(id,S.prog[id],g);S.prog[id]=p;save('progress/'+id,p);
    if(wasNew)lg.nuove++;else if(!s.shown.has(id))lg.rip=(lg.rip||0)+1;
    lg.tot++;const kk=['no','fatica','si','facile'][g];lg[kk]=(lg[kk]||0)+1;
  }else{
    let p={...(S.prog[id]||{})};
    if(!seen(c)){p=schedule(id,p,g);lg.nuove++}
    p.pz={ok:(p.pz?.ok||0)+(g>0?1:0),ko:(p.pz?.ko||0)+(g===0?1:0)};S.prog[id]=p;save('progress/'+id,p);
    lg.allen++;if(g===0)lg.allenNo++;
  }
  bumpLog();
  if(!s.shown.has(id))s.res[g]++;
  s.shown.add(id);
  if(g===0)s.q.splice(Math.min(s.q.length,s.pos+4),0,id);
  s.pos++;
  if(s.shown.size%5===0)flushLog();
  renderOggi();
  const st=$('#stage');if(st.getBoundingClientRect().top<0)st.scrollIntoView({block:'start'});
}
function skip(){
  const s=S.sess;if(!s||s.pos>=s.q.length)return;
  s.skipped=(s.skipped||0)+1;s.pos++;renderOggi();
  if(s.skipped===1)flash('Saltata: non è registrato nulla. La ritrovi al prossimo ripasso.');
}
function nextStep(){
  const rec=S.lez.filter(l=>over(l)&&dd(l.data2||l.data,TODAY)<=2&&!S.note[l.id]);
  if(rec.length)return{t:`Entro 24 ore dalla lezione «${rec[0].titolo}», scrivi a memoria 5 punti chiave e i dubbi: li trasformo in carte nuove.`,b:'Scrivi i punti',go:()=>{location.hash='#piano'}};
  const n=lezFuture()[0];
  if(n&&dd(TODAY,n.data)<=3)return{t:`La lezione di ${n.giorno} è ${when(n)}: fai il pre-test, circa 10 minuti. Sbagliare adesso aiuta a fissare quello che sentirai.`,b:'Fai il pre-test',go:()=>startPre(n)};
  return{t:'Per oggi hai finito. Domani trovi i ripassi in scadenza.'};
}
function renderDone(){
  flushLog();const s=S.sess,st=$('#stage'),tot=s.res.reduce((a,b)=>a+b,0);
  const glob=s.mode==='oggi'&&!s.filtro;
  const ns=glob?nextStep():null,q=glob?quota():null;
  const dueLeft=glob?arretrato():0;
  const left=!glob?0:q.rientro?Math.min(dueLeft,ripLeft()):dueLeft+Math.min(q.n,S.cards.filter(c=>!seen(c)&&inOggi(c)).length);
  const extra=glob&&q.rientro&&!left&&dueLeft>0;
  st.innerHTML=`<div class="done"><h2>${s.mode==='allen'?'Allenamento finito':s.filtro?(tot?'Fatto per questi mazzi':'Niente da ripassare in questi mazzi'):tot?'Fatto per oggi':'Niente da ripassare adesso'}</h2>
  ${tot?`<div class="res"><span><b style="color:var(--ok)">${s.res[2]+s.res[3]}</b>sapevo${s.res[3]?` (${s.res[3]} facili)`:''}</span><span><b style="color:var(--amb)">${s.res[1]}</b>a fatica</span><span><b style="color:var(--red)">${s.res[0]}</b>non sapevo</span></div>`:''}
  ${s.skipped?`<p class="small mut">Saltate senza registrarle: ${s.skipped}.</p>`:''}
  ${glob&&q.rientro?`<p class="small mut">Arretrato ancora da smaltire: ${dueLeft}. Domani la pagina riparte dalle carte più a rischio; le nuove tornano quando l'arretrato scende a ${CAP} o meno.</p>`:''}
  ${ns?`<div class="box"><p style="margin:0">${esc(ns.t)}</p>${ns.b?`<div class="row"><button class="main" id="ns">${esc(ns.b)}</button></div>`:''}</div>`:''}
  <div class="row">${left?`<button id="again">Riprendi (${left} carte)</button>`:''}${extra?`<button id="extra">Fanne altre 10</button>`:''}${!glob?'<button id="back">Torna ai ripassi di oggi</button>':''}<button id="more">Altro allenamento</button></div></div>`;
  if(ns&&ns.go)$('#ns').onclick=ns.go;
  if($('#back'))$('#back').onclick=()=>{S.sess=null;renderOggi()};
  if($('#again'))$('#again').onclick=()=>{S.sess=null;renderOggi()};
  $('#more').onclick=()=>{location.hash='#allenamento'};
}
$('#stage').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='flip')flip();else if(b.dataset.g)rate(+b.dataset.g);else if(b.id==='skip')skip();
  else if(b.id==='extra'){S.extra=(S.extra||0)+10;S.sess=null;renderOggi()}
  else if(b.id==='stop'){flushLog();if(S.sess.mode==='allen'){S.sess=null;renderOggi()}else{S.sess.q=S.sess.q.slice(0,S.sess.pos);renderOggi()}}
});
document.addEventListener('keydown',e=>{
  if($('#v-oggi').hidden||!S.sess||/TEXTAREA|INPUT|SELECT|BUTTON/.test(e.target.tagName)&&(e.key===' '||e.key==='Enter'))return;
  if((e.key===' '||e.key==='Enter')&&!S.sess.flip){e.preventDefault();flip()}
  else if(S.sess.flip&&['1','2','3','4'].includes(e.key))rate(+e.key-1);
  else if((e.key==='s'||e.key==='S')&&!e.ctrlKey&&!e.metaKey&&!/TEXTAREA|INPUT|SELECT/.test(e.target.tagName))skip();
});

/* ---------- piano ---------- */
function renderPiano(){
  const nx=lezFuture()[0];
  const short=id=>((S.deck[id]||{}).titolo||id).split(' · ')[0];
  $('#piano').innerHTML=`<div class="metodo">
   <div><b>Ogni giorno, 20 minuti</b><p>Le carte di «Oggi»: rispondi a voce prima di girarle. Le sbagliate tornano presto, le facili più avanti.</p></div>
   <div><b>2-3 giorni prima della lezione</b><p>Pre-test di 10 minuti sulle carte collegate, e la domanda da portare in aula.</p></div>
   <div><b>Entro 24 ore dopo</b><p>Scrivi qui sotto, a memoria, 5 punti chiave e i dubbi. Li leggo e li trasformo in carte.</p></div>
   <div><b>Una volta a settimana</b><p>Un caso clinico in chat sulle carte che sbagli di più (le vedo in «Progressi»).</p></div></div>
  <ol class="lez">${S.lez.map(l=>{
    const r=ready(l),end=l.data2||l.data,past=end<TODAY,isNx=nx&&nx.id===l.id,n=S.note[l.id];
    return `<li class="${past?'past':''}${isNx?' next':''}"><div class="when"><b>${esc(l.giorno)}</b><span>${esc(l.ore||'')}</span></div><div class="what">
      <h3>${esc(l.titolo)}</h3>${l.docenti?`<p class="doc">${esc(l.docenti)}</p>`:''}
      <div class="chips">${l.mazzi.map(m=>`<span>${esc(short(m))}</span>`).join('')}</div>
      <div class="meter"><i style="width:${r.pct}%"></i></div><p class="small mut" style="margin:6px 0 0">essenziali pronte al ${r.pct}% (${r.ess}) · ${r.vis}/${r.tot} carte viste${l.nota?` · ${esc(l.nota)}`:''}</p>
      ${l.domanda?`<p class="ask"><b>Domanda da portare:</b> ${esc(l.domanda)}</p>`:''}
      <div class="row"><button data-pre="${esc(l.id)}">Pre-test</button></div>
      ${l.data<=TODAY?`<div class="notef"><label for="np-${esc(l.id)}">5 punti chiave, scritti a memoria</label><textarea id="np-${esc(l.id)}">${esc(n?.punti||'')}</textarea>
      <label for="nd-${esc(l.id)}">Dubbi e domande</label><textarea id="nd-${esc(l.id)}">${esc(n?.dubbi||'')}</textarea>
      <div class="row"><button data-note="${esc(l.id)}">${n?'Aggiorna':'Salva'}</button>${n?.salvato?`<span class="small mut" style="align-self:center">salvato il ${esc(new Date(n.salvato).toLocaleDateString('it-IT'))}</span>`:''}</div></div>`:''}
    </div></li>`}).join('')}</ol>`;
}
$('#piano').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pre){const l=S.lez.find(x=>x.id===b.dataset.pre);if(l)startPre(l)}
  if(b.dataset.note){const id=b.dataset.note,punti=document.getElementById('np-'+id).value.trim(),dubbi=document.getElementById('nd-'+id).value.trim();
    if(!punti&&!dubbi){flash('Scrivi almeno un punto.');return}
    const n={punti,dubbi,salvato:new Date().toISOString()};S.note[id]=n;save('note/'+id,n).then(()=>{flash('Salvato. In chat scrivi «ho scritto i punti della lezione» e li trasformo in carte.');renderPiano()})}
});

/* ---------- progressi ---------- */
function streak(){let d=TODAY,n=0;const has=x=>{const g=S.log[x];return g&&(g.tot||0)+(g.allen||0)>0};if(!has(d))d=addDays(d,-1);while(has(d)){n++;d=addDays(d,-1)}return n}
function renderProg(){
  const vis=S.cards.filter(seen).length,sol=S.cards.filter(c=>(S.prog[c.id]?.ivl||0)>=21).length,lg=L();
  const days=[...Array(14)].map((_,i)=>addDays(TODAY,i-13)),vals=days.map(d=>{const g=S.log[d];return g?(g.tot||0)+(g.allen||0):0}),mx=Math.max(10,...vals);
  const rows=S.decks.map(d=>{const cs=S.cards.filter(c=>c.deck===d.id),v=cs.filter(seen),ok=v.filter(c=>S.prog[c.id].g>0).length,err=cs.reduce((a,c)=>a+(S.prog[c.id]?.no||0)+(S.prog[c.id]?.pz?.ko||0),0);
    return `<tr><td>${esc(d.titolo)}${excl().includes(d.id)?' <small class="mut">· fuori da Oggi</small>':''}</td><td>${v.length}/${cs.length}</td><td>${cs.filter(c=>(S.prog[c.id]?.ivl||0)>=21).length}</td><td${ok?' class="si"':''}>${v.length?Math.round(ok/v.length*100)+'%':'–'}</td><td${err?' class="ko"':''}>${err}</td></tr>`}).join('');
  const weak=S.cards.map(c=>{const p=S.prog[c.id]||{};return{c,s:(p.no||0)+(p.pz?.ko||0)}}).filter(x=>x.s>=2).sort((a,b)=>b.s-a.s);
  const essAll=S.cards.filter(c=>c.ess),essVis=essAll.filter(seen).length;
  $('#prog').innerHTML=`<div class="kpi"><div><b>${vis}<small>/${S.cards.length}</small></b><small>carte viste</small></div><div><b>${essVis}<small>/${essAll.length}</small></b><small>essenziali viste</small></div><div><b>${sol}</b><small>consolidate (ripasso a ≥ 3 settimane)</small></div><div><b>${streak()}</b><small>giorni di fila</small></div><div><b>${(lg.tot||0)+(lg.allen||0)}</b><small>risposte oggi</small></div></div>
  <h2 class="sec">Ultimi 14 giorni</h2><div class="act14">${vals.map((v,i)=>`<i title="${esc(fmt(days[i]))}: ${v}" style="height:${Math.round(v/mx*100)}%"></i>`).join('')}</div><div class="act14l"><span>${esc(fmt(days[0]))}</span><span>oggi</span></div>
  <h2 class="sec">Per blocco</h2><div class="scroll"><table><thead><tr><th>Mazzo</th><th>Viste</th><th>Consol.</th><th>Giuste</th><th>Errori</th></tr></thead><tbody>${rows}</tbody></table></div><p class="small mut">Consolidate: prossimo ripasso ad almeno 3 settimane. Giuste: ultima risposta diversa da «non sapevo». Errori: tutte le volte «non sapevo».</p>
  <h2 class="sec">Punti deboli</h2><p class="small mut" style="margin-top:0">Le carte sbagliate almeno due volte. Le leggo anch'io: quando apri una sessione in chat, partiamo da qui.</p>${weak.length?`<ul class="hard weak">${weak.slice(0,30).map(x=>`<li>${esc(x.c.q)}<small>${esc((S.deck[x.c.deck]||{}).titolo||'')} · sbagliata ${x.s} volte</small></li>`).join('')}</ul>${weak.length>30?`<p class="small mut">E altre ${weak.length-30}.</p>`:''}<div class="row"><button id="trainHard">Allenati sui punti deboli (${weak.length})</button></div>`:'<p class="mut">Ancora nessuno: compaiono quando sbagli due volte la stessa carta.</p>'}
  <h2 class="sec">Carte nuove al giorno</h2><div class="box"><div class="step"><button id="nMinus" aria-label="Meno">−</button><b id="nVal">${S.cfg.nuove||8}</b><button id="nPlus" aria-label="Più">+</button></div>
  <p class="small mut" style="margin:10px 0 0">È la quota minima. Le nuove arrivano in quest'ordine: prima le essenziali, per data di lezione, poi quelle di approfondimento. Se per la prossima lezione servono più essenziali, la pagina ne aggiunge, fino a 15. Dopo una pausa, se l'arretrato supera ${CAP} ripassi, le nuove si fermano e i ripassi del giorno sono al massimo ${CAP}, prima i più a rischio.</p></div>
  <h2 class="sec">Copia dei progressi</h2><div class="box"><p class="small mut" style="margin:0">Risposte, note e impostazioni stanno solo su questo telefono. Esportale ogni tanto e tieni il file da parte: se cambi telefono o elimini l'app, da lì riparti.</p><div class="row"><button id="exp">Esporta i progressi</button><button id="imp">Importa i progressi</button></div></div><div style="height:40px"></div>`;
  $('#exp').onclick=esporta;$('#imp').onclick=scegliFile;
  if(weak.length)$('#trainHard').onclick=()=>startPractice(weak.map(x=>x.c.id),'Punti deboli');
  const setN=n=>{n=Math.max(3,Math.min(20,n));if(n===(S.cfg.nuove||8))return;S.cfg.nuove=n;$('#nVal').textContent=n;saveCfg();if(S.sess&&S.sess.mode==='oggi'&&!S.sess.filtro&&S.sess.pos===0)S.sess=null};
  $('#nMinus').onclick=()=>setN((S.cfg.nuove||8)-1);$('#nPlus').onclick=()=>setN((S.cfg.nuove||8)+1);
}

/* ---------- allenamento ---------- */
const togLbl=(d,off)=>off?`Rimetti «${d.titolo}» nel ripasso di Oggi`:`Togli «${d.titolo}» dal ripasso di Oggi`;
function toggleOggi(id,b){
  const e=new Set(excl()),off=!e.has(id);if(off)e.add(id);else e.delete(id);S.cfg.esclusi=[...e];saveCfg();
  const s=S.sess;if(s&&s.mode==='oggi'&&!s.filtro){if(s.pos===0)S.sess=null;else s.q=s.q.slice(0,s.pos).concat(s.q.slice(s.pos).filter(x=>inOggi(S.byId[x])))}
  const d=S.deck[id]||{id,titolo:id};
  b.setAttribute('aria-pressed',off?'false':'true');b.setAttribute('aria-label',togLbl(d,off));b.textContent=off?'Fuori da Oggi':'In Oggi';b.parentElement.classList.toggle('off',off);
  flash(off?`«${d.titolo}» è fuori dal ripasso di Oggi. Le carte restano qui per l'allenamento.`:`«${d.titolo}» è di nuovo nel ripasso di Oggi.`);
}
function renderAllen(){
  $('#allen').innerHTML=`<p style="margin-top:22px">Ripassa un blocco quando vuoi, per esempio prima di una lezione o di un turno. Le carte mai viste entrano nel calendario dei ripassi; quelle già in calendario non si spostano. Gli errori vengono registrati. Per mostrare le carte a qualcuno senza registrare nulla usa «Salta, non contarla».</p>
  <label for="flt" class="small" style="font-weight:500">Quali carte</label>
  <select id="flt"><option value="all">Tutte</option><option value="ess">Solo essenziali</option><option value="cx">Solo casi e calcoli</option><option value="seen">Solo carte già viste</option><option value="err">Solo carte sbagliate almeno una volta</option></select>
  <p class="small mut" style="margin:18px 0 0">Spunta i mazzi che vuoi ripassare. Il pulsante a destra di ogni mazzo lo toglie dal ripasso di «Oggi» o ce lo rimette.</p>
  <div class="decks">${S.decks.map(d=>{const off=excl().includes(d.id);return `<div class="dk${off?' off':''}"><label><input type="checkbox" value="${esc(d.id)}"><span>${esc(d.titolo)}</span><small>${(d.cards||[]).length}</small></label><button type="button" class="tog" data-tog="${esc(d.id)}" aria-pressed="${off?'false':'true'}" aria-label="${esc(togLbl(d,off))}">${off?'Fuori da Oggi':'In Oggi'}</button></div>`}).join('')}</div>
  <div class="row"><button class="main" id="go">Inizia l'allenamento</button><button id="goOggi">Ripasso di oggi solo su questi</button></div>
  <p class="small mut"><b>Allenamento</b>: ripeti quando vuoi, il calendario non cambia. <b>Ripasso di oggi solo su questi</b>: le carte in scadenza e quelle nuove dei mazzi spuntati, con il calendario che avanza come in «Oggi». Vale anche per un mazzo tolto da «Oggi».</p><div style="height:40px"></div>`;
  const picked=()=>[...document.querySelectorAll('.decks input:checked')].map(i=>i.value);
  for(const b of document.querySelectorAll('.tog'))b.onclick=()=>toggleOggi(b.dataset.tog,b);
  $('#goOggi').onclick=()=>{
    const ds=picked();if(!ds.length){flash('Scegli almeno un mazzo.');return}
    const ss=buildDaily(ds);if(!ss.q.length){flash('Oggi questi mazzi non hanno carte in scadenza né nuove. Usa «Inizia l\'allenamento».');return}
    flushLog();S.sess=ss;if(location.hash!=='#oggi')location.hash='#oggi';else renderOggi();
  };
  $('#go').onclick=()=>{
    const ds=picked(),f=$('#flt').value;
    if(!ds.length){flash('Scegli almeno un mazzo.');return}
    const ids=S.cards.filter(c=>ds.includes(c.deck)).filter(c=>{const p=S.prog[c.id]||{};return f==='all'||(f==='ess'&&c.ess)||(f==='cx'&&(c.k==='s'||c.k==='x'))||(f==='seen'&&p.reps>0)||(f==='err'&&((p.no||0)+(p.pz?.ko||0)>0))}).map(c=>c.id);
    startPractice(ids,'Allenamento');
  };
}

/* ---------- copia dei progressi ---------- */
const isIos=/iPhone|iPad/.test(navigator.userAgent),standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const dlg=$('#dlg');
function chiedi(titolo,testo,tasti){
  dlg.innerHTML=`<h2 id="dlgT">${esc(titolo)}</h2>${testo.map(t=>`<p>${esc(t)}</p>`).join('')}<div class="row">${tasti.map((t,i)=>`<button${i?'':' class="main"'}>${esc(t[0])}</button>`).join('')}</div>`;
  dlg.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{dlg.close();tasti[i][1]?.()});
  if(!dlg.open)dlg.showModal();
}
const quanti=c=>[[c.carte,'carta','carte'],[c.giorni,'giorno di studio','giorni di studio'],[c.note,'nota di lezione','note di lezione'],[c.private,'carta privata','carte private']].filter(x=>x[0]).map(x=>`${x[0]} ${x[0]===1?x[1]:x[2]}`).join(', ')||'solo le impostazioni';
async function esporta(){
  flushLog();await wq;
  const nome=`progressi-${ymd(new Date())}.json`,file=new File([DB.esporta()],nome,{type:'application/json'});
  if(isIos&&navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  flash(`Esportato: ${nome}`);
}
function scegliFile(){const f=$('#file');f.value='';f.click()}
$('#file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  let dati;try{dati=DB.leggiFile(await f.text())}catch(x){console.warn(x);flash('Questo file non contiene progressi leggibili. Non ho cambiato nulla.');return}
  flushLog();await wq;
  const ora=DB.vuoto()?'Su questo telefono non ci sono ancora progressi.':dati.progress?`Prendono il posto di quelli su questo telefono (${quanti({...DB.conta(),private:0})}), che vengono cancellati. Non si può annullare.`:'I progressi su questo telefono restano come sono.';
  chiedi(dati.progress?'Importare questi progressi?':'Aggiungere queste carte?',[`Nel file «${f.name}»: ${quanti(DB.conta(dati))}.`,ora],[['Importa',()=>importa(dati)],['Annulla']]);
};
async function importa(dati){
  try{DB.importa(dati)}catch(e){console.warn(e);flash('Importazione non riuscita: i dati di prima sono ancora qui.');return}
  Object.assign(S,{prog:{},log:{},note:{},cfg:{nuove:8},sess:null,extra:0,ready:false});
  await load();if(S.ready)flash(`Importati: ${quanti(DB.conta(dati))}.`);
}
function benvenuto(){
  if(isIos&&!standalone)chiedi('Prima installa l\'app',['In Safari tocca Condividi, poi «Aggiungi alla schermata Home», e continua da lì.','I progressi registrati qui in Safari non passano all\'app installata.'],[['Ho capito']]);
  else chiedi('Hai già dei progressi?',['Su questo telefono non c\'è ancora nulla. Se hai il file progressi.json, importalo adesso e riparti da dove eri.','Puoi farlo anche più tardi, da «Progressi».'],[['Importa i progressi',scegliFile],['Comincia da zero']]);
}

/* ---------- navigazione ---------- */
const VIEWS=['oggi','piano','progressi','allenamento','scala','farmaci'];
function route(){
  let v=location.hash.slice(1);if(!VIEWS.includes(v))v='oggi';
  for(const x of VIEWS)$('#v-'+x).hidden=x!==v;
  for(const a of document.querySelectorAll('nav a')){if(a.getAttribute('href')==='#'+v){a.setAttribute('aria-current','page');try{a.scrollIntoView({block:'nearest',inline:'nearest'})}catch(e){}}else a.removeAttribute('aria-current')}
  if(!S.ready)return;
  ({oggi:renderOggi,piano:renderPiano,progressi:renderProg,allenamento:renderAllen,scala:()=>{},farmaci:()=>{}})[v]();
}
addEventListener('hashchange',route);
document.addEventListener('visibilitychange',()=>{if(document.hidden){flushLog();return}const t=ymd(new Date());if(t!==TODAY){TODAY=t;if(!S.sess||S.sess.mode==='oggi')S.sess=null;route()}});
addEventListener('pagehide',flushLog);
route();load().then(()=>{if(S.ready&&DB.vuoto())benvenuto()});
if(isSecureContext&&'serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{})}
}
