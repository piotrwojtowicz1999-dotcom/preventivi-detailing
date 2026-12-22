/* ===== Eventi ===== */
document.addEventListener('click',async e=>{
 const a=e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act,id=a.dataset.id,d=S.draft;
 switch(act){
  case 'tab':setTab(a.dataset.t);break;
  case 'closeModal':closeModal();break;
  /* preventivo */
  case 'cNew':d.clientId=null;Object.keys(d.client).forEach(k=>d.client[k]='');fillClientInputs();renderPill();touch();$('[data-c=name]').focus();break;
  case 'cDetach':d.clientId=null;renderPill();saveDraftLocal();break;
  case 'pickClient':selectClient(id);break;
  case 'pickBrand':pickBrand(a.dataset.b);break;
  case 'bManual':{const v=$('#bManual').value.trim();if(!v)return;d.brand=v;d.model='';$('#bManual').value='';$('#mFilter').value='';renderBrands();renderModels();touch();$('#st3').scrollIntoView({behavior:'smooth',block:'start'});break}
  case 'pickModel':pickModel(a.dataset.m);break;
  case 'mManual':{const v=$('#mManual').value.trim();if(!v)return;if(!d.brand){toast('Seleziona o scrivi prima la marca');return}d.model=v;$('#mManual').value='';renderModels();touch();break}
  case 'cls':d.cls=a.dataset.c;repriceLines();renderClsSeg();renderServices();renderLines();touch();break;
  case 'rmLine':d.lines.splice(+a.dataset.i,1);renderLines();syncChecks();touch();break;
  case 'resetLine':{const l=d.lines[+a.dataset.i];l.manual=false;repriceLines();renderLines();touch();break}
  case 'vchip':d.valid=addDays(d.issue||today(),+a.dataset.n);$('[data-d=valid]').value=d.valid;touch();break;
  case 'depPct':d.depositOn=true;d.depositPct=+a.dataset.n;renderDeposit();touch();break;
  case 'addCustom':addCustom();break;
  case 'save':if(await saveQuote())toast('Preventivo salvato');break;
  case 'pdf':case 'word':{const b=a;b.disabled=true;try{await doExport(act,d,true)}finally{b.disabled=false}break}
  case 'preview':if(validate())openPreview();break;
  case 'reset':resetDraft();break;
  /* clienti */
  case 'ceNew':S.cEdit={id:null,data:{name:'',address:'',cap:'',city:'',prov:'',taxId:'',phone:'',email:''}};renderCfList();renderCe();break;
  case 'ceOpen':{const c=S.clients.find(x=>x.id===id);if(!c)return;S.cEdit={id,data:Object.fromEntries(CF.map(([k])=>[k,c[k]||'']))};renderCfList();renderCe();break}
  case 'ceSave':{const e2=S.cEdit;if(!e2.data.name.trim()){toast('Inserisci il nome del cliente');return}const cid=e2.id||'c_'+uid(),prev=Store.docs[cid]||{};try{await Store.put(cid,{...cl(prev),kind:'client',...e2.data,name:e2.data.name.trim(),createdAt:prev.createdAt||Date.now(),updatedAt:Date.now()});S.cEdit.id=cid;renderCfList();renderCe();toast('Cliente salvato')}catch(x){}break}
  case 'ceDel':if(await ask('Eliminare il cliente?','I preventivi già salvati restano nello storico.','Elimina')){try{await Store.del(S.cEdit.id);S.cEdit=null;renderCfList();renderCe()}catch(x){}}break;
  case 'ceQuote':S.draft=newDraft();S.draft.clientId=S.cEdit.id;Object.assign(S.draft.client,S.cEdit.data);saveDraftLocal();setTab('quote');break;
  /* listino */
  case 'laAdd':{const name=$('#laName').value.trim();if(!name){toast('Inserisci la descrizione');return}const ps=CLS.map((c,i)=>num($('#laP'+i).value));const p0=ps[0];const p=ps.map((v,i)=>$('#laP'+i).value.trim()===''?p0:v);S.catalog.push({id:'u'+uid(),cat:$('#laCat').value.trim()||'Altro',name,desc:$('#laDesc').value.trim(),p});await saveCatalog();renderListino();toast('Voce aggiunta al listino');break}
  case 'laDel':{const it=S.catalog.find(x=>x.id===id);if(it&&await ask('Eliminare la voce?',it.name,'Elimina')){S.catalog=S.catalog.filter(x=>x.id!==id);await saveCatalog();renderLTbl()}break}
  case 'applyPct':{const v=num($('#pctVar').value);if(!v){toast('Inserisci una percentuale');return}if(await ask('Variare tutti i prezzi?',`Tutti i prezzi del listino verranno modificati del ${v>0?'+':''}${String(v).replace('.',',')}%.`,'Applica')){S.catalog.forEach(it=>it.p=it.p.map(x=>Math.max(0,Math.round(x*(1+v/100)))));await saveCatalog();renderLTbl();toast('Listino aggiornato')}break}
  case 'resetCatalog':if(await ask('Ripristinare il listino di esempio?','Le tue modifiche al listino andranno perse.','Ripristina')){S.catLock=true;try{await Store.del('catalog')}catch(x){}S.catalog=cl(CATALOG_RAW);setTimeout(()=>S.catLock=false,1500);renderListino()}break;
  /* storico */
  case 'qOpen':{const q=S.quotes.find(x=>x.id===id);if(q){S.draft=draftFromQuote(q);saveDraftLocal();setTab('quote')}break}
  case 'qDup':{const q=S.quotes.find(x=>x.id===id);if(q){S.draft=draftFromQuote(q,true);saveDraftLocal();setTab('quote');toast('Copia creata: modifica e salva')}break}
  case 'qPdf':case 'qWord':{const q=S.quotes.find(x=>x.id===id);if(q)await doExport(act==='qPdf'?'pdf':'word',draftFromQuote(q),false);break}
  case 'qDel':{const q=S.quotes.find(x=>x.id===id);if(q&&await ask('Eliminare il preventivo?',`${q.number} · ${q.client&&q.client.name||''}`,'Elimina')){try{await Store.del(id);renderQList()}catch(x){}}break}
  /* impostazioni */
  case 'setSave':try{await Store.put('settings',{kind:'settings',...S.setDraft});S.setDirty=false;$('#setStat').textContent='';toast('Impostazioni salvate')}catch(x){}break;
  case 'setLogoReset':S.setDraft.logo=null;S.setDirty=true;$('#logoPrev').src=LOGO_DEFAULT;$('#setStat').textContent='Modifiche non salvate';break;
  case 'setBackup':await saveFile('Backup preventivi '+today()+'.json',JSON.stringify({app:'preventivi-detailing',version:1,docs:Store.docs}));break;
 }
});
document.addEventListener('input',e=>{
 const t=e.target,d=S.draft;
 if(t.dataset.dep==='pct'){d.depositPct=Math.min(100,Math.max(0,num(t.value)));d.depositOn=d.depositPct>0;touch()}
 else if(t.dataset.c!==undefined){d.client[t.dataset.c]=t.dataset.c==='prov'?t.value.toUpperCase():t.value;touch()}
 else if(t.dataset.v){if(t.dataset.v==='plate')t.value=t.value.toUpperCase();d[t.dataset.v]=t.value;touch()}
 else if(t.dataset.d){d[t.dataset.d]=t.dataset.d==='discount'?num(t.value):t.value;touch()}
 else if(t.dataset.ln){
  const row=t.closest('.ln'),l=d.lines[+row.dataset.i],k=t.dataset.ln;
  if(k==='name')l.name=t.value;else if(k==='qty')l.qty=t.value;else if(k==='price'){l.price=num(t.value);if(l.sid&&!l.manual){l.manual=true;renderLinesKeepFocus(row)}}
  row.querySelector('.tot').textContent=eur(num(l.qty)*num(l.price));touch();
 }
 else if(t.id==='cSearch')renderClientSuggest();
 else if(t.id==='bFilter')renderBrands();
 else if(t.id==='mFilter')renderModels();
 else if(t.id==='sFilter')renderServices();
 else if(t.dataset.e){S.cEdit.data[t.dataset.e]=t.value}
 else if(t.id==='cfFilter'){S.cFilter=t.value;renderCfList()}
 else if(t.id==='qfFilter'){S.qFilter=t.value;renderQList()}
 else if(t.id==='lFilter'){S.lFilter=t.value;renderLTbl()}
 else if(t.dataset.li){
  const it=S.catalog.find(x=>x.id===t.closest('tr').dataset.id);if(!it)return;const k=t.dataset.li;
  if(k==='name'||k==='desc')it[k]=t.value;else it.p[+k.slice(1)]=num(t.value);
  S.catLock=true;saveCatalogSoon();
 }
 else if(t.dataset.s){const k=t.dataset.s;S.setDraft[k]=t.type==='checkbox'?t.checked:(['validityDays','depositPct','vatRate'].includes(k)?num(t.value):t.value);S.setDirty=true;const st=$('#setStat');if(st)st.textContent='Modifiche non salvate'}
});
function renderLinesKeepFocus(row){const i=row.dataset.i;const btn=row.querySelector('.rm');if(btn&&!btn.querySelector('[data-act=resetLine]'))btn.insertAdjacentHTML('afterbegin',`<button class="x" data-act="resetLine" data-i="${i}" title="Ripristina prezzo di listino">↺</button>`)}
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.dataset.dep==='on'){S.draft.depositOn=t.checked;if(t.checked&&!(num(S.draft.depositPct)>0))S.draft.depositPct=S.settings.depositPct||30;renderDeposit();touch()}
 else if(t.dataset.sid){
  const d=S.draft;if(t.checked){if(!d.lines.some(l=>l.sid===t.dataset.sid))addLineFromCatalog(t.dataset.sid)}else d.lines=d.lines.filter(l=>l.sid!==t.dataset.sid);
  renderLines();refreshCatCounts();touch();
 }
 else if(t.dataset.s==='forfettario'){S.setDraft.forfettario=t.checked;S.setDirty=true}
 else if(t.id==='logoFile'){handleLogo(t.files[0]);t.value=''}
 else if(t.id==='restoreFile'){restoreBackup(t.files[0]);t.value=''}
});
document.addEventListener('focusin',e=>{if(e.target.id==='cSearch')renderClientSuggest(true)});
document.addEventListener('click',e=>{if(S.tab==='quote'&&!e.target.closest('#st1')){const b=$('#cList');if(b&&b.innerHTML)b.innerHTML=''}},true);
document.addEventListener('toggle',e=>{const det=e.target;if(det.matches&&det.matches('details.cat[data-cat]')){if(det.open)S.open.add(det.dataset.cat);else S.open.delete(det.dataset.cat)}},true);
async function restoreBackup(file){
 if(!file)return;let data;try{data=JSON.parse(await file.text())}catch(e){toast('File non valido');return}
 if(!data||data.app!=='preventivi-detailing'||!data.docs||typeof data.docs!=='object'){toast('Questo non è un backup dei preventivi');return}
 const keys=Object.keys(data.docs);
 if(!await ask('Importare il backup?',`${keys.length} elementi (clienti, preventivi, listino, impostazioni). Quelli con lo stesso identificativo verranno sovrascritti.`,'Importa'))return;
 toast('Importazione in corso…');
 try{for(const k of keys){await Store.put(k,data.docs[k]);await new Promise(r=>setTimeout(r,Store.mode==='cloud'?150:0))}S.setDirty=false;render();toast('Backup importato')}catch(e){toast('Importazione interrotta')}
}
/* ===== Avvio ===== */
Store.onChange=()=>{
 derive();renderSync();
 const ae=document.activeElement,typing=ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
 if(S.tab==='quote'){renderPill();renderServices();renderLines();renderSummary()}
 else if(!typing){if(S.tab==='clienti'){renderCfList()}else if(S.tab==='storico')renderQList();else if(S.tab==='listino'&&!S.catLock)renderLTbl();else if(S.tab==='impostazioni'&&!S.setDirty)renderSettings()}
};
(function init(){
 Store.loadLocal();derive();
 try{const x=JSON.parse(localStorage.getItem('rzq_draft')||'null');if(x&&x.client&&Array.isArray(x.lines))S.draft={...newDraft(),...x}}catch(e){}
 if(!S.draft)S.draft=newDraft();
 renderTabs();renderSync();render();
 Store.connect();
 setTimeout(()=>{ensure('pdf').catch(()=>{});ensure('docx').catch(()=>{})},3000);
})();
