/* ===== Utilità ===== */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cl=o=>JSON.parse(JSON.stringify(o));
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const fmt=n=>r2(n).toFixed(2).replace('.',',').replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const eur=n=>'€ '+fmt(n);
const num=v=>{let s=String(v??'').trim();if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=parseFloat(s);return isFinite(n)?n:0};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>iso(new Date());
const addDays=(s,n)=>{const [y,m,d]=s.split('-').map(Number);return iso(new Date(y,m-1,d+n))};
const itDate=s=>s?s.split('-').reverse().join('/'):'';
const diffDays=(a,b)=>Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/864e5);
const debounce=(f,ms)=>{let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>f(...a),ms)}};
function toast(msg){let t=$('.toast');if(t)t.remove();t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),3600)}
function openModal(html,wide){const L=$('#layer');L.innerHTML=`<div class="ov"><div class="mod ${wide?'wide':''}">${html}</div></div>`;return L.firstElementChild}
function closeModal(){$('#layer').innerHTML=''}
function ask(title,text,ok='Conferma'){return new Promise(res=>{const m=openModal(`<h3 style="font-size:17px;margin-bottom:8px">${esc(title)}</h3><p style="margin:0 0 16px;color:var(--mut)">${esc(text)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-r="0">Annulla</button><button class="btn pri" data-r="1">${esc(ok)}</button></div>`);m.addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b){closeModal();res(b.dataset.r==='1')}else if(e.target===m){closeModal();res(false)}})})}
const LOGO_DEFAULT="__LOGO__";

/* ===== Stato ===== */
const S={tab:'quote',settings:cl(DEF_SETTINGS),catalog:cl(CATALOG_RAW),clients:[],quotes:[],draft:null,open:new Set(),catLock:false,setDraft:null,setDirty:false,cEdit:null,qFilter:'',cFilter:'',lFilter:''};

/* ===== Archivio dati (database dell'artifact, con ripiego locale) ===== */
const Store={mode:'local',docs:{},ready:false,
 loadLocal(){try{this.docs=JSON.parse(localStorage.getItem('rzq_docs')||'{}')||{}}catch(e){this.docs={}}},
 persistLocal(){try{localStorage.setItem('rzq_docs',JSON.stringify(this.docs))}catch(e){}},
 async connect(){
  const t=(p,ms)=>Promise.race([p,new Promise((_,rj)=>setTimeout(()=>rj(new Error('timeout')),ms))]);
  try{
   if(!window.claude||!claude.use)throw new Error('no-runtime');
   const db=await t(claude.use('db'),12000),user=await t(claude.use('user'),12000);
   if(!db||!user)throw new Error('no-db');
   const id=await t(user.id(),12000);
   this.db=db;this.base='data/users/'+id;
   db.collection(this.base).onSnapshot(snap=>{
    const d={};snap.docs.forEach(x=>{d[x.id]=x.data()});
    if(this.mode!=='cloud'){this.mode='cloud';this.migrateLocal(d)}
    this.docs=d;this.ready=true;this.onChange()
   },err=>{console.warn(err);this.mode='local';this.loadLocal();this.onChange()});
  }catch(e){this.mode='local';this.onChange()}
 },
 async migrateLocal(cloud){ // se il database è vuoto e ci sono dati locali, li carica
  let loc={};try{loc=JSON.parse(localStorage.getItem('rzq_docs')||'{}')||{}}catch(e){}
  const keys=Object.keys(loc);
  if(Object.keys(cloud).length===0&&keys.length){
   for(const k of keys){try{await this.db.doc(this.base+'/'+k).set(loc[k])}catch(e){break}await new Promise(r=>setTimeout(r,120))}
  }
 },
 async put(id,data){
  data=cl(data);this.docs[id]=data;
  if(this.mode==='cloud'){
   try{await this.db.doc(this.base+'/'+id).set(data)}catch(e){toast('Salvataggio non riuscito: '+(e&&(e.message||e.code)||'errore'));throw e}
  }else this.persistLocal();
  this.onChange(true);
 },
 async del(id){
  delete this.docs[id];
  if(this.mode==='cloud'){try{await this.db.doc(this.base+'/'+id).delete()}catch(e){toast('Eliminazione non riuscita');throw e}}
  else this.persistLocal();
  this.onChange(true);
 },
 onChange(){}
};

function derive(){
 const d=Store.docs;
 S.settings={...cl(DEF_SETTINGS),...cl(d.settings||{})};delete S.settings.kind;if(S.settings.conditions===OLD_COND)S.settings.conditions=DEF_SETTINGS.conditions;
 if(!S.catLock)S.catalog=d.catalog&&Array.isArray(d.catalog.items)?cl(d.catalog.items):cl(CATALOG_RAW);
 const ent=Object.entries(d).filter(([k,v])=>v&&typeof v==='object');
 S.clients=ent.filter(([k,v])=>v.kind==='client').map(([id,v])=>({...cl(v),id})).sort((a,b)=>String(a.name).localeCompare(String(b.name),'it'));
 S.quotes=ent.filter(([k,v])=>v.kind==='quote').map(([id,v])=>({...cl(v),id})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 if(S.draft&&!S.draft.quoteId&&S.quotes.some(q=>q.number===S.draft.number)){S.draft.number=nextNumber(S.draft.issue);const i=$('[data-d=number]');if(i&&document.activeElement!==i)i.value=S.draft.number}
}
function nextNumber(t){const y=(t||today()).slice(0,4);let mx=0;S.quotes.forEach(q=>{const m=String(q.number||'').match(/^(\d{4})\/(\d+)$/);if(m&&m[1]===y)mx=Math.max(mx,+m[2])});return `${y}/${String(mx+1).padStart(3,'0')}`}
function newDraft(){
 const t=today();
 return{quoteId:null,createdAt:null,clientId:null,client:{name:'',address:'',cap:'',city:'',prov:'',taxId:'',phone:'',email:''},brand:'',model:'',cls:'B',plate:'',year:'',color:'',lines:[],discount:0,issue:t,valid:addDays(t,S.settings.validityDays||30),number:nextNumber(t),notes:'',depositOn:(S.settings.depositPct||0)>0,depositPct:S.settings.depositPct||30}
}
const saveDraftLocal=debounce(()=>{try{localStorage.setItem('rzq_draft',JSON.stringify(S.draft))}catch(e){}},400);
const clsIdx=()=>Math.max(0,CLS.indexOf(S.draft.cls));
function repriceLines(){S.draft.lines.forEach(l=>{if(l.sid&&!l.manual){const it=S.catalog.find(x=>x.id===l.sid);if(it)l.price=it.p[clsIdx()]}})}

/* ===== Calcolo preventivo ===== */
function quoteModel(d=S.draft){
 const s=S.settings;
 const lines=d.lines.map(l=>({name:l.name||'(senza nome)',desc:l.desc||'',qty:num(l.qty),price:num(l.price),total:r2(num(l.qty)*num(l.price))}));
 const sub=r2(lines.reduce((a,l)=>a+l.total,0));
 const disc=Math.min(Math.max(0,num(d.discount)),sub);
 const taxable=r2(sub-disc);
 const forf=d.forfettario!==undefined?d.forfettario:s.forfettario;
 const rate=forf?0:(d.vatRate!==undefined?d.vatRate:s.vatRate);
 const iva=r2(taxable*rate/100),total=r2(taxable+iva);
 const on=d.depositOn!==undefined?!!d.depositOn:(s.depositPct||0)>0;
 const pct=on?Math.min(100,Math.max(0,d.depositPct!==undefined?num(d.depositPct):(s.depositPct||30))):0;
 const deposit=r2(total*pct/100),balance=r2(total-deposit);
 const days=d.issue&&d.valid?diffDays(d.issue,d.valid):0;
 const conds=String(s.conditions||'').split('\n').map(x=>x.trim()).filter(Boolean)
  .filter(x=>pct>0||!/\{acconto/.test(x))
  .map(x=>x.replace('{giorni}',days).replace('{validita}',itDate(d.valid)).replace('{accontoPct}',pct).replace('{acconto}',fmt(deposit)));
 const co=s;
 return{company:co,logo:co.logo||LOGO_DEFAULT,client:d.client,vehicle:[d.brand,d.model].filter(Boolean).join(' '),plate:d.plate,year:d.year,color:d.color,
  number:d.number,issue:d.issue,valid:d.valid,lines,sub,disc,taxable,rate,iva,total,forf,deposit,balance,pct,depOn:pct>0,conds,notes:d.notes||'',days}
}
const addrLine=(a,cap,city,prov)=>[a,[cap,city].filter(Boolean).join(' ')+(prov?` (${prov})`:'')].filter(x=>x&&x.trim()).join(' – ');

/* ===== Schede ===== */
const TABS=[['quote','Nuovo preventivo'],['clienti','Clienti'],['listino','Listino'],['storico','Storico'],['impostazioni','Impostazioni']];
function renderTabs(){$('#tabs').innerHTML=TABS.map(([k,l])=>`<button class="tab" role="tab" aria-selected="${S.tab===k}" data-act="tab" data-t="${k}">${l}</button>`).join('')}
function setTab(t){S.tab=t;renderTabs();render();window.scrollTo({top:0})}
function render(){({quote:renderQuote,clienti:renderClienti,listino:renderListino,storico:renderStorico,impostazioni:renderSettings})[S.tab]()}
function renderSync(){const el=$('#sync');el.className='sync'+(Store.mode==='cloud'?' ok':'');el.querySelector('span').textContent=Store.mode==='cloud'?'Salvato nel database':'Salvataggio solo su questo dispositivo'}

/* ===== Scheda: nuovo preventivo ===== */
const CF=[['name','Nome / Ragione sociale *','text',1],['address','Indirizzo','text',1],['cap','CAP','text'],['city','Città','text'],['prov','Provincia','text'],['taxId','Codice fiscale / P.IVA','text'],['phone','Telefono','tel'],['email','Email','email']];
function renderQuote(){
 repriceLines();const d=S.draft;
 $('#main').innerHTML=`<div class="qgrid"><div class="steps">
 <section class="card" id="st1"><h2><span class="n">1</span>Dati del cliente<span class="stat" id="stat1"></span></h2>
  <div class="srch"><input type="search" id="cSearch" placeholder="Cerca cliente già registrato (nome, telefono, targa)…" autocomplete="off" aria-label="Cerca cliente"><button class="btn" data-act="cNew">Nuovo</button></div>
  <div class="list" id="cList"></div><div class="pill" id="cPill"></div>
  <div class="fields" style="margin-top:12px">${CF.map(([k,l,t,w])=>`<label class="f ${w?'w2':''}">${l}<input type="${t}" data-c="${k}" value="${esc(d.client[k])}" ${k==='prov'?'maxlength="2" style="text-transform:uppercase"':''} autocomplete="off"></label>`).join('')}</div>
 </section>
 <section class="card" id="st2"><h2><span class="n">2</span>Marca del veicolo<span class="stat" id="stat2"></span></h2>
  <input type="search" id="bFilter" placeholder="Filtra le marche…" autocomplete="off" aria-label="Filtra marche">
  <div class="chips" id="bGrid"></div>
  <div class="srch" style="margin-top:10px"><input type="text" id="bManual" placeholder="Marca non in elenco? Scrivila qui"><button class="btn" data-act="bManual">Usa</button></div>
 </section>
 <section class="card" id="st3"><h2><span class="n">3</span>Modello<span class="stat" id="stat3"></span></h2>
  <input type="search" id="mFilter" placeholder="Filtra i modelli…" autocomplete="off" aria-label="Filtra modelli">
  <div class="chips" id="mGrid"></div>
  <div class="srch" style="margin-top:10px"><input type="text" id="mManual" placeholder="Modello non in elenco? Scrivilo qui"><button class="btn" data-act="mManual">Usa</button></div>
  <h3>Classe del veicolo <span class="note">(determina il prezzo delle lavorazioni)</span></h3>
  <div class="seg" id="clsSeg"></div>
  <div class="fields" style="margin-top:12px">
   <label class="f">Targa<input type="text" data-v="plate" value="${esc(d.plate)}" style="text-transform:uppercase" autocomplete="off"></label>
   <label class="f">Anno<input type="text" inputmode="numeric" maxlength="4" data-v="year" value="${esc(d.year)}"></label>
   <label class="f w2">Colore<input type="text" data-v="color" value="${esc(d.color)}"></label>
  </div>
 </section>
 <section class="card" id="st4"><h2><span class="n">4</span>Lavorazioni<span class="stat" id="stat4"></span></h2>
  <input type="search" id="sFilter" placeholder="Cerca una lavorazione (es. ceramico, PPF, interni)…" autocomplete="off" aria-label="Cerca lavorazioni">
  <div id="sList"></div>
  <h3>Voci del preventivo</h3>
  <div class="sel" id="lines"></div>
  <details class="cat" style="margin-top:12px"><summary>+ Voce personalizzata<span>una tantum o da salvare nel listino</span></summary>
   <div class="fields" style="padding:12px">
    <label class="f w2">Descrizione<input type="text" id="cuName" placeholder="Es. Trattamento anti-odore speciale"></label>
    <label class="f w2">Dettaglio (facoltativo)<input type="text" id="cuDesc"></label>
    <label class="f">Prezzo (€)<input type="text" inputmode="decimal" id="cuPrice" placeholder="0,00"></label>
    <label class="f">Quantità<input type="number" id="cuQty" value="1" min="0" step="1"></label>
    <label class="row w2" style="gap:10px"><input type="checkbox" id="cuSave" style="width:22px;height:22px;accent-color:var(--rz)"> <span>Salva anche nel listino (stesso prezzo per tutte le classi)</span></label>
    <div class="w2"><button class="btn pri" data-act="addCustom">Aggiungi al preventivo</button></div>
   </div></details>
  <div class="fields" style="margin-top:14px"><label class="f">Sconto (€)<input type="text" inputmode="decimal" data-d="discount" value="${d.discount?fmt(d.discount).replace(/,00$/,''):''}" placeholder="0"></label></div>
 </section>
 <section class="card" id="st5"><h2><span class="n">5</span>Valido fino a<span class="stat" id="stat5"></span></h2>
  <div class="fields">
   <label class="f">Valido fino al<input type="date" data-d="valid" value="${esc(d.valid)}"></label>
   <label class="f">Data di emissione<input type="date" data-d="issue" value="${esc(d.issue)}"></label>
  </div>
  <div class="quick"><button class="btn sm" data-act="vchip" data-n="15">+15 giorni</button><button class="btn sm" data-act="vchip" data-n="30">+30 giorni</button><button class="btn sm" data-act="vchip" data-n="60">+60 giorni</button><button class="btn sm" data-act="vchip" data-n="90">+90 giorni</button></div>
  <div class="fields" style="margin-top:12px">
   <label class="f">Numero preventivo<input type="text" data-d="number" value="${esc(d.number)}"></label>
   <div class="w2" id="depBox"></div>
   <label class="f w2">Note per il cliente (facoltative)<textarea data-d="notes" rows="2">${esc(d.notes)}</textarea></label>
  </div>
 </section>
 </div><div class="sumcol"><div class="card sum" id="summary"></div></div></div>`;
 renderClientSuggest();renderPill();renderBrands();renderModels();renderClsSeg();renderServices();renderLines();renderDeposit();renderSummary();renderStats();
}
function renderDeposit(){
 const el=$('#depBox');if(!el)return;const m=quoteModel();
 el.innerHTML=`<h3 style="margin:4px 0 6px">Acconto alla conferma</h3><label class="row" style="gap:10px;min-height:44px;cursor:pointer"><input type="checkbox" data-dep="on" ${m.depOn?'checked':''} style="width:22px;height:22px;accent-color:var(--rz)"><span>Richiedi un acconto (compare in basso nel preventivo)</span></label><div class="${m.depOn?'':'hide'}" id="depOpts"><div class="row" style="margin-top:6px">${[20,30,40,50].map(n=>`<button class="chip ${m.pct===n?'on':''}" data-act="depPct" data-n="${n}">${n}%</button>`).join('')}<label class="row" style="gap:6px">Altra %<input type="text" inputmode="decimal" data-dep="pct" value="${String(m.pct||S.settings.depositPct||30).replace('.',',')}" style="width:84px"></label></div><p class="note" id="depAmt" style="margin:8px 0 0"></p></div>`;
 updateDepositInfo();
}
function updateDepositInfo(){
 const m=quoteModel(),a=$('#depAmt');if(a)a.innerHTML=`Acconto <b>${eur(m.deposit)}</b> · saldo alla riconsegna <b>${eur(m.balance)}</b>`;
 $$('#depOpts .chip').forEach(c=>c.classList.toggle('on',+c.dataset.n===m.pct));
}
function renderStats(){
 const d=S.draft,set=(i,t)=>{const e=$('#stat'+i);if(e)e.textContent=t};
 set(1,d.client.name||'');set(2,d.brand||'');set(3,d.model?d.model+' · '+CLS_LABEL[d.cls]:'');
 set(4,d.lines.length?d.lines.length+(d.lines.length===1?' voce':' voci'):'');set(5,d.valid?itDate(d.valid):'');
}
function clientQuotes(id){return S.quotes.filter(q=>q.clientId===id)}
function renderClientSuggest(force){
 const box=$('#cList');if(!box)return;const q=norm($('#cSearch').value);
 if(!q&&!force){box.innerHTML='';return}
 let list=S.clients;
 if(q)list=list.filter(c=>norm([c.name,c.phone,c.email,c.city,c.taxId,...clientQuotes(c.id).map(x=>x.plate)].join(' ')).includes(q));
 else list=S.quotes.map(x=>S.clients.find(c=>c.id===x.clientId)).filter((c,i,a)=>c&&a.indexOf(c)===i).concat(S.clients).filter((c,i,a)=>a.indexOf(c)===i);
 box.innerHTML=list.slice(0,8).map(c=>{const n=clientQuotes(c.id).length;return `<button class="li" data-act="pickClient" data-id="${esc(c.id)}"><span><b>${esc(c.name)}</b><br><small>${esc([c.phone,c.city].filter(Boolean).join(' · ')||'—')}</small></span><span class="r"><small>${n} prev.</small></span></button>`}).join('')||`<div class="empty" style="padding:10px 12px">${S.clients.length?'Nessun cliente trovato.':'Nessun cliente in archivio: compila i campi qui sotto, verrà salvato con il primo preventivo.'}</div>`;
}
function renderPill(){
 const el=$('#cPill');if(!el)return;const c=S.draft.clientId&&S.clients.find(x=>x.id===S.draft.clientId);
 if(!c){el.innerHTML='';return}
 const n=clientQuotes(c.id).length;
 el.innerHTML=`<span>✓ Cliente in archivio · ${n} preventiv${n===1?'o':'i'} precedent${n===1?'e':'i'}</span><button class="btn sm" data-act="cDetach">Scollega</button>`;
}
function fillClientInputs(){CF.forEach(([k])=>{const i=$(`[data-c=${k}]`);if(i)i.value=S.draft.client[k]||''})}
function renderBrands(){
 const g=$('#bGrid');if(!g)return;const q=norm($('#bFilter').value);const d=S.draft;
 let list=VEHICLES.filter(v=>!q||norm(v.brand).includes(q));
 let h=list.map(v=>`<button class="chip ${d.brand===v.brand?'on':''}" data-act="pickBrand" data-b="${esc(v.brand)}">${esc(v.brand)}</button>`).join('');
 if(d.brand&&!VEHICLES.some(v=>v.brand===d.brand)&&(!q||norm(d.brand).includes(q)))h=`<button class="chip on" data-act="pickBrand" data-b="${esc(d.brand)}">${esc(d.brand)}</button>`+h;
 g.innerHTML=h||'<div class="empty">Nessuna marca trovata: usa il campo qui sotto per inserirla a mano.</div>';
}
function renderModels(){
 const g=$('#mGrid');if(!g)return;const d=S.draft;
 if(!d.brand){g.innerHTML='<div class="empty">Seleziona prima la marca.</div>';return}
 const v=VEHICLES.find(x=>x.brand===d.brand);const q=norm($('#mFilter').value);
 if(!v){g.innerHTML=d.model?`<button class="chip on" data-act="pickModel" data-m="${esc(d.model)}">${esc(d.model)}</button>`:'<div class="empty">Marca non in elenco: scrivi il modello qui sotto e scegli la classe.</div>';return}
 let list=v.models.filter(m=>!q||norm(m.name).includes(q));
 let h=list.map(m=>`<button class="chip ${d.model===m.name?'on':''}" data-act="pickModel" data-m="${esc(m.name)}">${esc(m.name)}<em title="${esc(CLS_LABEL[m.cls])}">${m.cls}</em></button>`).join('');
 if(d.model&&!v.models.some(m=>m.name===d.model)&&(!q||norm(d.model).includes(q)))h=`<button class="chip on" data-act="pickModel" data-m="${esc(d.model)}">${esc(d.model)}</button>`+h;
 g.innerHTML=h||'<div class="empty">Nessun modello trovato: usa il campo qui sotto per inserirlo a mano.</div>';
}
function renderClsSeg(){const el=$('#clsSeg');if(el)el.innerHTML=CLS.map(c=>`<button class="${S.draft.cls===c?'on':''}" data-act="cls" data-c="${c}">${CLS_LABEL[c]}</button>`).join('')}
function renderServices(){
 const box=$('#sList');if(!box)return;const q=norm($('#sFilter').value),ci=clsIdx(),cats={};
 S.catalog.forEach(it=>{if(q&&!norm(it.name+' '+(it.desc||'')+' '+it.cat).includes(q))return;(cats[it.cat]=cats[it.cat]||[]).push(it)});
 const has=sid=>S.draft.lines.some(l=>l.sid===sid);
 box.innerHTML=Object.entries(cats).map(([cat,items])=>{
  const sel=items.filter(it=>has(it.id)).length;
  return `<details class="cat" data-cat="${esc(cat)}" ${q||S.open.has(cat)?'open':''}><summary>${esc(cat)}<span>${sel?sel+' selezionat'+(sel===1?'a':'e')+' · ':''}${items.length} voci</span></summary>${items.map(it=>`<label class="svc"><input type="checkbox" data-sid="${esc(it.id)}" ${has(it.id)?'checked':''}><span class="t"><b>${esc(it.name)}</b><small>${esc(it.desc||'')}</small></span><span class="p">${eur(it.p[ci])}</span></label>`).join('')}</details>`}).join('')||'<div class="empty">Nessuna lavorazione trovata. Puoi aggiungerne una con «Voce personalizzata».</div>';
}
function refreshCatCounts(){
 $$('#sList details.cat').forEach(det=>{const cat=det.dataset.cat,items=S.catalog.filter(i=>i.cat===cat);const n=items.filter(it=>S.draft.lines.some(l=>l.sid===it.id)).length;const sp=det.querySelector('summary span'),vis=det.querySelectorAll('.svc').length;sp.textContent=(n?n+' selezionat'+(n===1?'a':'e')+' · ':'')+vis+' voci'});
}
function syncChecks(){$$('#sList [data-sid]').forEach(c=>{c.checked=S.draft.lines.some(l=>l.sid===c.dataset.sid)});refreshCatCounts()}
function renderLines(){
 const box=$('#lines');if(!box)return;const L=S.draft.lines;
 if(!L.length){box.innerHTML='<div class="empty">Nessuna lavorazione selezionata: spunta le voci qui sopra.</div>';return}
 box.innerHTML=`<div class="lnh"><span>Descrizione</span><span>Q.tà</span><span>Prezzo</span><span>Importo</span><span></span></div>`+L.map((l,i)=>`<div class="ln" data-i="${i}"><input class="nm" type="text" data-ln="name" value="${esc(l.name)}" aria-label="Descrizione"><input class="qty" type="number" min="0" step="1" inputmode="decimal" data-ln="qty" value="${esc(l.qty)}" aria-label="Quantità"><input class="pr" type="text" inputmode="decimal" data-ln="price" value="${fmt(l.price)}" aria-label="Prezzo"><span class="tot">${eur(num(l.qty)*num(l.price))}</span><span class="rm">${l.manual&&l.sid?`<button class="x" data-act="resetLine" data-i="${i}" title="Ripristina prezzo di listino">↺</button>`:''}<button class="x" data-act="rmLine" data-i="${i}" title="Rimuovi" aria-label="Rimuovi voce">✕</button></span></div>`).join('');
}
function renderSummary(){
 const el=$('#summary');if(!el)return;const d=S.draft,m=quoteModel();
 const miss=[];if(!d.client.name.trim())miss.push('nome del cliente');if(!d.lines.length)miss.push('almeno una lavorazione');
 el.innerHTML=`<h2 style="margin-bottom:10px">Riepilogo</h2>
 <dl><dt>Cliente</dt><dd>${esc(d.client.name||'—')}</dd><dt>Veicolo</dt><dd>${esc(m.vehicle||'—')}${d.plate?`<br><small class="note">${esc(d.plate.toUpperCase())}</small>`:''}</dd><dt>Lavorazioni</dt><dd>${d.lines.length}</dd><dt>Valido fino al</dt><dd>${itDate(d.valid)||'—'}</dd><dt>Numero</dt><dd>${esc(d.number)}</dd></dl><hr>
 <dl><dt>${m.disc?'Subtotale':'Imponibile'}</dt><dd>${eur(m.sub)}</dd>${m.disc?`<dt>Sconto</dt><dd>− ${eur(m.disc)}</dd><dt>Imponibile</dt><dd>${eur(m.taxable)}</dd>`:''}${m.forf?'':`<dt>IVA ${m.rate}%</dt><dd>${eur(m.iva)}</dd>`}<dt style="font-weight:700;color:var(--ink)">Totale</dt><dd class="big">${eur(m.total)}</dd></dl>
 <p class="note" style="margin:8px 0 0">${m.depOn?`Acconto ${String(m.pct).replace('.',',')}%: <b>${eur(m.deposit)}</b><br>Saldo alla riconsegna: <b>${eur(m.balance)}</b>`:'Nessun acconto richiesto'}</p>
 ${miss.length?`<p class="warn">Per esportare manca: ${miss.join(' e ')}.</p>`:''}
 <div class="acts"><div class="two"><button class="btn pri" data-act="pdf">PDF</button><button class="btn pri" data-act="word">Word</button></div><button class="btn" data-act="preview">Anteprima</button><button class="btn" data-act="save">Salva preventivo</button><button class="btn dng" data-act="reset">Nuovo preventivo</button></div>`;
}
const touch=()=>{saveDraftLocal();renderSummary();renderStats();updateDepositInfo()};
function selectClient(id){
 const c=S.clients.find(x=>x.id===id);if(!c)return;
 S.draft.clientId=id;CF.forEach(([k])=>{S.draft.client[k]=c[k]||''});
 const last=clientQuotes(id)[0];if(last&&!S.draft.plate&&last.plate){/* suggerimento: non applico automaticamente la targa */}
 fillClientInputs();$('#cSearch').value='';renderClientSuggest();renderPill();touch();
}
function pickBrand(b){const d=S.draft;if(d.brand!==b){d.brand=b;d.model='';const f=$('#mFilter');if(f)f.value=''}else{d.brand=b}renderBrands();renderModels();touch();$('#st3').scrollIntoView({behavior:'smooth',block:'start'})}
function pickModel(name){
 const d=S.draft;d.model=name;const v=VEHICLES.find(x=>x.brand===d.brand),m=v&&v.models.find(x=>x.name===name);
 if(m)d.cls=m.cls;repriceLines();renderModels();renderClsSeg();renderServices();renderLines();touch();
}
function addLineFromCatalog(sid){
 const it=S.catalog.find(x=>x.id===sid);if(!it)return;
 S.draft.lines.push({sid,name:it.name,desc:it.desc||'',qty:1,price:it.p[clsIdx()],manual:false});
}
async function addCustom(){
 const name=$('#cuName').value.trim(),price=num($('#cuPrice').value),qty=num($('#cuQty').value)||1,desc=$('#cuDesc').value.trim();
 if(!name){toast('Inserisci la descrizione della voce');return}
 const line={sid:null,name,desc,qty,price,manual:true};
 if($('#cuSave').checked){
  const id='u'+uid();S.catalog.push({id,cat:'Personalizzate',name,desc,p:[price,price,price,price]});
  line.sid=id;line.manual=false;await saveCatalog();renderServices();
 }
 S.draft.lines.push(line);
 ['cuName','cuDesc','cuPrice'].forEach(i=>$('#'+i).value='');$('#cuQty').value='1';$('#cuSave').checked=false;
 renderLines();syncChecks();touch();toast('Voce aggiunta');
}
async function saveCatalog(){
 S.catLock=true;
 try{await Store.put('catalog',{kind:'catalog',items:S.catalog})}catch(e){}
 setTimeout(()=>{S.catLock=false},1500);
}
const saveCatalogSoon=debounce(saveCatalog,700);
async function upsertClient(){
 const c=S.draft.client;if(!c.name.trim())return null;
 let id=S.draft.clientId||(S.clients.find(x=>norm(x.name)===norm(c.name))||{}).id||('c_'+uid());
 const prev=Store.docs[id]||{};
 await Store.put(id,{...cl(prev),kind:'client',...cl(c),name:c.name.trim(),createdAt:prev.createdAt||Date.now(),updatedAt:Date.now()});
 S.draft.clientId=id;return id;
}
function validate(){
 if(!S.draft.client.name.trim()){toast('Inserisci il nome del cliente');$('#st1')&&$('#st1').scrollIntoView({behavior:'smooth'});return false}
 if(!S.draft.lines.length){toast('Seleziona almeno una lavorazione');$('#st4')&&$('#st4').scrollIntoView({behavior:'smooth'});return false}
 return true;
}
async function saveQuote(){
 if(!validate())return false;const d=S.draft;
 try{
  const clientId=await upsertClient();const id=d.quoteId||('q_'+uid());const m=quoteModel();
  if(S.quotes.some(q=>q.number===d.number&&q.id!==id))toast('Attenzione: esiste già un preventivo con questo numero');
  d.createdAt=d.createdAt||Date.now();d.quoteId=id;
  await Store.put(id,{kind:'quote',number:d.number,issue:d.issue,valid:d.valid,clientId,client:cl(d.client),brand:d.brand,model:d.model,cls:d.cls,plate:d.plate,year:d.year,color:d.color,lines:cl(d.lines),discount:num(d.discount),notes:d.notes,depositOn:m.depOn,depositPct:m.pct||d.depositPct||0,total:m.total,vatRate:m.rate,forfettario:m.forf,createdAt:d.createdAt,updatedAt:Date.now()});
  d.vatRate=m.rate;d.forfettario=m.forf;saveDraftLocal();renderPill();return true;
 }catch(e){d.quoteId=null;return false}
}
async function resetDraft(){
 if(S.draft.lines.length||S.draft.client.name){if(!await ask('Nuovo preventivo','Le modifiche non salvate di questo preventivo andranno perse.','Nuovo preventivo'))return}
 S.draft=newDraft();saveDraftLocal();if(S.tab==='quote')render();else setTab('quote');window.scrollTo({top:0});
}
