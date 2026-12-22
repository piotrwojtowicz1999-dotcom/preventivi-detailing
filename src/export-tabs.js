/* ===== Scheda: clienti ===== */
function renderClienti(){
 $('#main').innerHTML=`<div class="two-col"><div class="card"><div class="srch"><input type="search" id="cfFilter" placeholder="Cerca cliente…" value="${esc(S.cFilter)}" autocomplete="off"><button class="btn pri" data-act="ceNew">+ Nuovo</button></div><div class="list" id="cfList" style="max-height:62vh;overflow:auto"></div></div><div class="card" id="ceBox"></div></div>`;
 renderCfList();renderCe();
}
function renderCfList(){
 const el=$('#cfList');if(!el)return;const q=norm(S.cFilter);
 const list=S.clients.filter(c=>!q||norm([c.name,c.phone,c.email,c.city,c.taxId].join(' ')).includes(q));
 el.innerHTML=list.map(c=>{const n=clientQuotes(c.id).length;return `<button class="li ${S.cEdit&&S.cEdit.id===c.id?'on':''}" data-act="ceOpen" data-id="${esc(c.id)}"><span><b>${esc(c.name)}</b><br><small>${esc([c.phone,c.city].filter(Boolean).join(' · ')||'—')}</small></span><span class="r"><small>${n} prev.</small></span></button>`}).join('')||`<div class="empty" style="padding:12px">${S.clients.length?'Nessun cliente trovato.':'Nessun cliente in archivio. I clienti vengono salvati automaticamente con ogni preventivo, oppure aggiungili qui.'}</div>`;
}
function renderCe(){
 const el=$('#ceBox');if(!el)return;const e=S.cEdit;
 if(!e){el.innerHTML='<p class="empty">Seleziona un cliente dall’elenco o creane uno nuovo.</p>';return}
 const qs=e.id?clientQuotes(e.id):[];
 el.innerHTML=`<h2 style="margin-bottom:12px">${e.id?'Scheda cliente':'Nuovo cliente'}</h2><div class="fields">${CF.map(([k,l,t,w])=>`<label class="f ${w?'w2':''}">${l}<input type="${t}" data-e="${k}" value="${esc(e.data[k])}" autocomplete="off"></label>`).join('')}</div>
 ${qs.length?`<h3>Preventivi precedenti</h3>${qs.slice(0,6).map(q=>`<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>${esc(q.number)} · ${esc([q.brand,q.model].filter(Boolean).join(' ')||'—')}</span><b>${eur(q.total||0)}</b></div>`).join('')}`:''}
 <div class="row" style="margin-top:16px"><button class="btn pri" data-act="ceSave">Salva</button>${e.id?'<button class="btn" data-act="ceQuote">Nuovo preventivo</button><button class="btn dng" data-act="ceDel">Elimina</button>':''}</div>`;
}
/* ===== Scheda: listino ===== */
function renderListino(){
 const cats=[...new Set(S.catalog.map(i=>i.cat))];
 $('#main').innerHTML=`<div class="card"><h2>Listino lavorazioni</h2>
 <p class="note" style="margin:0 0 12px">Prezzi per classe di veicolo: <b>U</b> ${CLS_LABEL.U} · <b>B</b> ${CLS_LABEL.B} · <b>S</b> ${CLS_LABEL.S} · <b>V</b> ${CLS_LABEL.V}. Nel preventivo si applicano in automatico in base al modello scelto. I prezzi di esempio vanno sostituiti con i tuoi.</p>
 <input type="search" id="lFilter" placeholder="Cerca nel listino…" value="${esc(S.lFilter)}" autocomplete="off">
 <div class="row" style="margin-top:12px"><label class="row" style="gap:8px">Variazione %<input type="text" inputmode="decimal" id="pctVar" placeholder="es. 5 o -3" style="width:110px"></label><button class="btn" data-act="applyPct">Applica a tutto il listino</button><button class="btn dng" data-act="resetCatalog">Ripristina esempio</button></div></div>
 <div class="card"><h3 style="margin-top:0">Aggiungi voce</h3><div class="fields">
  <label class="f w2">Descrizione<input type="text" id="laName"></label>
  <label class="f">Categoria<input type="text" id="laCat" list="catlist" placeholder="Es. Wrapping"></label>
  <label class="f">Dettaglio (facoltativo)<input type="text" id="laDesc"></label>
  ${CLS.map((c,i)=>`<label class="f">Prezzo ${c} (€)<input type="text" inputmode="decimal" id="laP${i}"></label>`).join('')}
  <div class="w2 note">Se compili solo il primo prezzo, viene usato per tutte le classi.</div>
  <div class="w2"><button class="btn pri" data-act="laAdd">Aggiungi al listino</button></div></div>
  <datalist id="catlist">${cats.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div>
 <div class="card scr" id="lTbl"></div>`;
 renderLTbl();
}
function renderLTbl(){
 const el=$('#lTbl');if(!el)return;const q=norm(S.lFilter),cats={};
 S.catalog.forEach(it=>{if(q&&!norm(it.name+' '+(it.desc||'')+' '+it.cat).includes(q))return;(cats[it.cat]=cats[it.cat]||[]).push(it)});
 const body=Object.entries(cats).map(([cat,items])=>`<tr><td colspan="6" style="padding:14px 0 4px;font-weight:700;color:var(--rz);border-bottom:2px solid var(--line)">${esc(cat)}</td></tr>`+items.map(it=>`<tr data-id="${esc(it.id)}"><td style="min-width:200px"><input type="text" data-li="name" value="${esc(it.name)}" aria-label="Descrizione"><input type="text" data-li="desc" value="${esc(it.desc||'')}" aria-label="Dettaglio" style="margin-top:4px;font-size:13px;color:var(--mut)"></td>${CLS.map((c,i)=>`<td class="num"><input type="text" inputmode="decimal" data-li="p${i}" value="${fmt(it.p[i]).replace(/,00$/,'')}" aria-label="Prezzo ${c}"></td>`).join('')}<td><button class="x" data-act="laDel" data-id="${esc(it.id)}" aria-label="Elimina voce">✕</button></td></tr>`).join('')).join('');
 el.innerHTML=body?`<table class="tbl"><thead><tr><th>Voce</th>${CLS.map(c=>`<th title="${esc(CLS_LABEL[c])}">${c} (€)</th>`).join('')}<th></th></tr></thead><tbody>${body}</tbody></table>`:'<p class="empty">Nessuna voce trovata.</p>';
}
/* ===== Scheda: storico ===== */
function renderStorico(){
 $('#main').innerHTML=`<div class="card"><h2>Preventivi salvati</h2><input type="search" id="qfFilter" placeholder="Cerca per numero, cliente, targa, veicolo…" value="${esc(S.qFilter)}" autocomplete="off"></div><div id="qList"></div>`;
 renderQList();
}
function renderQList(){
 const el=$('#qList');if(!el)return;const q=norm(S.qFilter),t=today();
 const list=S.quotes.filter(x=>!q||norm([x.number,x.client&&x.client.name,x.plate,x.brand,x.model].join(' ')).includes(q));
 el.innerHTML=list.map(x=>{const exp=x.valid&&x.valid<t;return `<div class="card" style="padding:12px 14px;margin-bottom:10px"><div class="row sp" style="align-items:flex-start"><div><b>${esc(x.number)} · ${esc(x.client&&x.client.name||'—')}</b><br><small class="note">${esc([x.brand,x.model].filter(Boolean).join(' ')||'—')}${x.plate?' · '+esc(x.plate.toUpperCase()):''} · emesso ${itDate(x.issue)} · valido fino al ${itDate(x.valid)} ${exp?'<span class="kbd">Scaduto</span>':''}</small></div><b style="white-space:nowrap">${eur(x.total||0)}</b></div>
 <div class="row" style="margin-top:10px"><button class="btn sm" data-act="qOpen" data-id="${esc(x.id)}">Apri / modifica</button><button class="btn sm" data-act="qDup" data-id="${esc(x.id)}">Duplica</button><button class="btn sm" data-act="qPdf" data-id="${esc(x.id)}">PDF</button><button class="btn sm" data-act="qWord" data-id="${esc(x.id)}">Word</button><button class="btn sm dng" data-act="qDel" data-id="${esc(x.id)}">Elimina</button></div></div>`}).join('')||`<div class="card"><p class="empty" style="margin:0">${S.quotes.length?'Nessun preventivo trovato.':'Nessun preventivo salvato. Compila un preventivo e premi «Salva preventivo», PDF o Word.'}</p></div>`;
}
function draftFromQuote(q,dup){
 const d={...newDraft(),quoteId:q.id,createdAt:q.createdAt,clientId:q.clientId,client:{...newDraft().client,...cl(q.client||{})},brand:q.brand||'',model:q.model||'',cls:q.cls||'B',plate:q.plate||'',year:q.year||'',color:q.color||'',lines:cl(q.lines||[]),discount:q.discount||0,issue:q.issue,valid:q.valid,number:q.number,notes:q.notes||'',vatRate:q.vatRate,forfettario:q.forfettario,depositOn:q.depositOn,depositPct:q.depositPct};
 if(dup){const t=today();Object.assign(d,{quoteId:null,createdAt:null,issue:t,valid:addDays(t,S.settings.validityDays||30),number:nextNumber(t),vatRate:undefined,forfettario:undefined})}
 return d;
}
/* ===== Scheda: impostazioni ===== */
const SF=[
 ['Azienda',[['name','Ragione sociale','text',1],['address','Indirizzo','text',1],['cap','CAP','text'],['city','Città','text'],['prov','Provincia','text'],['vat','P.IVA / Codice fiscale','text'],['rea','REA','text'],['phone','Telefono','tel'],['email','Email','email'],['pec','PEC','email'],['web','Sito web','text']]],
 ['Coordinate bancarie',[['holder','Intestatario','text',1],['bank','Banca','text',1],['iban','IBAN','text',1],['bic','BIC / SWIFT','text']]],
 ['Preventivo',[['validityDays','Validità predefinita (giorni)','number'],['depositPct','Acconto predefinito nei nuovi preventivi (%) — 0 = nessuno','number'],['vatRate','Aliquota IVA (%)','number'],['forfettario','Regime forfettario: non esporre l’IVA','check',1],['forfDicitura','Dicitura per regime forfettario','area',1],['conditions','Condizioni (una per riga). Segnaposto: {giorni} {validita} {accontoPct} {acconto}','area',1]]]
];
function renderSettings(){
 if(!S.setDirty||!S.setDraft)S.setDraft=cl(S.settings);const s=S.setDraft;
 const fld=([k,l,t,w])=>t==='check'?`<label class="row w2" style="gap:10px"><input type="checkbox" data-s="${k}" ${s[k]?'checked':''} style="width:22px;height:22px;accent-color:var(--rz)"><span>${l}</span></label>`:t==='area'?`<label class="f w2">${l}<textarea data-s="${k}" rows="${k==='conditions'?6:3}">${esc(s[k])}</textarea></label>`:`<label class="f ${w?'w2':''}">${l}<input type="${t==='number'?'text':t}" ${t==='number'?'inputmode="decimal"':''} data-s="${k}" value="${esc(s[k])}" autocomplete="off"></label>`;
 $('#main').innerHTML=`<div style="max-width:760px;margin:0 auto">
 <div class="card"><div class="row sp"><h2 style="margin:0">Impostazioni</h2><span class="note" id="setStat">${S.setDirty?'Modifiche non salvate':''}</span></div><p class="note" style="margin:8px 0 0">I dati inseriti sono di esempio: sostituiscili con quelli della tua impresa. Compaiono in testata e nelle coordinate bancarie del preventivo.</p></div>
 ${SF.map(([t,fs])=>`<div class="card"><h2>${t}</h2><div class="fields">${fs.map(fld).join('')}</div></div>`).join('')}
 <div class="card"><h2>Logo</h2><div class="row" style="gap:16px"><img id="logoPrev" src="${esc(s.logo||LOGO_DEFAULT)}" alt="Logo" style="height:70px;max-width:60%;object-fit:contain;background:#fff;border:1px solid var(--line);border-radius:8px;padding:6px"><div class="row"><label class="btn">Carica logo<input type="file" id="logoFile" accept="image/*" hidden></label><button class="btn" data-act="setLogoReset">Logo di esempio</button></div></div><p class="note">Consigliato PNG con sfondo trasparente o bianco.</p></div>
 <div class="card"><h2>Backup dati</h2><p class="note" style="margin:0 0 10px">Esporta una copia di clienti, preventivi, listino e impostazioni, oppure ripristinala da un file.</p><div class="row"><button class="btn" data-act="setBackup">Esporta backup</button><label class="btn">Importa backup<input type="file" id="restoreFile" accept=".json,application/json" hidden></label></div></div>
 <div class="row" style="position:sticky;bottom:12px;justify-content:flex-end"><button class="btn pri" data-act="setSave" style="box-shadow:0 4px 18px rgba(0,0,0,.25)">Salva impostazioni</button></div></div>`;
}
function handleLogo(file){
 if(!file)return;const fr=new FileReader();
 fr.onload=()=>{const img=new Image();img.onload=()=>{const sc=Math.min(1,700/img.width),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(img.width*sc));cv.height=Math.max(1,Math.round(img.height*sc));cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);S.setDraft.logo=cv.toDataURL('image/png');S.setDirty=true;$('#logoPrev').src=S.setDraft.logo;$('#setStat').textContent='Modifiche non salvate'};img.onerror=()=>toast('Immagine non leggibile');img.src=fr.result};fr.readAsDataURL(file);
}
/* ===== Esportazione ===== */
const LIBS={pdf:['https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js','https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js'],docx:['https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js']};
const loaded={};
const loadScript=u=>loaded[u]||(loaded[u]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=()=>{delete loaded[u];rej(new Error('Impossibile caricare le librerie di esportazione (connessione assente?)'))};document.head.appendChild(s)}));
async function ensure(kind){for(const u of LIBS[kind])await loadScript(u)}
async function saveFile(filename,data){
 let dl=null;try{if(window.claude&&claude.use)dl=await claude.use('downloads')}catch(e){}
 if(dl){try{await dl.save({filename,data});toast('File pronto: '+filename)}catch(e){if(e&&e.code==='declined')return;toast('Esportazione non riuscita'+(e&&e.code?' ('+e.code+')':''))}return}
 const blob=data instanceof Blob?data:new Blob([data]);const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
const fileName=(m,ext)=>('Preventivo '+String(m.number).replace(/[\/\\]/g,'-')+' '+(m.client.name||'')).replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim()+'.'+ext;
const T=s=>String(s??'').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/ /g,' ');
const imgSize=u=>new Promise(res=>{const i=new Image();i.onload=()=>res({w:i.naturalWidth||1,h:i.naturalHeight||1});i.onerror=()=>res({w:3,h:1});i.src=u});
const dataToU8=u=>{const b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
const compLines=c=>[addrLine(c.address,c.cap,c.city,c.prov),[c.vat&&'P.IVA / C.F. '+c.vat,c.rea&&'REA '+c.rea].filter(Boolean).join(' - '),[c.phone&&'Tel. '+c.phone,c.email].filter(Boolean).join(' - '),[c.pec&&'PEC: '+c.pec,c.web].filter(Boolean).join(' - ')].filter(Boolean);
const clientLines=m=>{const c=m.client;return [addrLine(c.address,c.cap,c.city,c.prov),c.taxId&&'C.F. / P.IVA '+c.taxId,c.phone&&'Tel. '+c.phone,c.email].filter(Boolean)};
const vehLines=m=>[['Data emissione',itDate(m.issue)],['Valido fino al',itDate(m.valid),1],m.vehicle&&['Veicolo',m.vehicle+(m.color?' - '+m.color:'')],(m.plate||m.year)&&['Targa / anno',[m.plate&&m.plate.toUpperCase(),m.year].filter(Boolean).join(' / ')]].filter(Boolean);
const bankRows=m=>{const c=m.company;return [['Intestatario',c.holder],['Banca',c.bank],['IBAN',c.iban],['BIC / SWIFT',c.bic],['Causale','Preventivo n. '+m.number+(m.client.name?' - '+m.client.name:'')+(m.plate?' - targa '+m.plate.toUpperCase():'')]].filter(r=>r[1]&&String(r[1]).trim())};
const hasBank=m=>{const c=m.company;return !!(c.iban||c.bank||c.holder)};

async function buildPdf(m){
 await ensure('pdf');const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4',compress:true});
 const M=15,R=195,CW=180,RED=[179,20,28],INK=[34,34,34],GRY=[102,102,102],LG=[242,242,242],LN=[204,204,204];
 let y=13;
 const {w:iw,h:ih}=await imgSize(m.logo);let LW=52,LH=LW*ih/iw;if(LH>24){LH=24;LW=LH*iw/ih}
 try{doc.addImage(m.logo,/^data:image\/jpe?g/.test(m.logo)?'JPEG':'PNG',M,y,LW,LH)}catch(e){}
 const c=m.company;let ty=y+4;
 doc.setFont('helvetica','bold');doc.setFontSize(10.5);doc.setTextColor(...INK);doc.text(T(c.name),R,ty,{align:'right'});
 doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(...GRY);
 compLines(c).forEach(t=>{ty+=4.2;doc.text(T(t),R,ty,{align:'right'})});
 y=Math.max(y+LH,ty)+4;doc.setDrawColor(...RED);doc.setLineWidth(.9);doc.line(M,y,R,y);y+=9;
 doc.setFont('helvetica','bold');doc.setFontSize(16);doc.setTextColor(...RED);doc.text('PREVENTIVO N. '+T(m.number),M,y);y+=5;
 // riquadri cliente / dati
 const cLines=clientLines(m),vL=vehLines(m),bh=Math.max(7+4.5*(1+cLines.length),7+4.5*vL.length)+2,bw=CW/2;
 doc.setFillColor(...LG);doc.setDrawColor(...LN);doc.setLineWidth(.25);doc.rect(M,y,bw,bh,'FD');doc.rect(M+bw,y,bw,bh,'FD');
 doc.setFont('helvetica','bold');doc.setFontSize(7);doc.setTextColor(...GRY);doc.text('CLIENTE',M+3,y+4.5);doc.text('DATI PREVENTIVO',M+bw+3,y+4.5);
 let cy=y+9.5;doc.setFontSize(9.5);doc.setTextColor(...INK);doc.text(T(m.client.name),M+3,cy,{maxWidth:bw-6});
 doc.setFont('helvetica','normal');doc.setFontSize(8.5);cLines.forEach(t=>{cy+=4.5;doc.text(T(t),M+3,cy,{maxWidth:bw-6})});
 cy=y+9.5;vL.forEach(([l,v,hot])=>{doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...INK);const lw=doc.getTextWidth(l+': ');doc.text(l+': ',M+bw+3,cy);doc.setFont('helvetica','bold');if(hot)doc.setTextColor(...RED);doc.text(T(v),M+bw+3+lw,cy,{maxWidth:bw-6-lw});cy+=4.5});
 y+=bh+7;
 const NW=84;
 doc.autoTable({startY:y,margin:{left:M,right:210-R},tableWidth:CW,theme:'grid',rowPageBreak:'avoid',
  head:[['N.','Descrizione servizio','Q.tà','Prezzo unit.','Importo']],
  body:m.lines.map((l,i)=>[String(i+1),'',String(l.qty).replace('.',','),eur(l.price),eur(l.total)]),
  styles:{font:'helvetica',fontSize:8.5,cellPadding:{top:2,bottom:2,left:2.2,right:2.2},lineColor:LN,lineWidth:.2,textColor:INK,valign:'middle'},
  headStyles:{fillColor:RED,textColor:255,fontStyle:'bold'},
  columnStyles:{0:{cellWidth:10,halign:'center'},1:{cellWidth:90},2:{cellWidth:14,halign:'center'},3:{cellWidth:33,halign:'right'},4:{cellWidth:33,halign:'right'}},
  didParseCell(h){
   if(h.section==='body'&&h.column.index===1){
    const l=m.lines[h.row.index];doc.setFont('helvetica','bold');doc.setFontSize(9);const nl=doc.splitTextToSize(T(l.name),NW);
    doc.setFont('helvetica','normal');doc.setFontSize(7.5);const dl=l.desc?doc.splitTextToSize(T(l.desc),NW):[];
    h.cell._nl=nl;h.cell._dl=dl;h.cell.styles.minCellHeight=nl.length*3.9+dl.length*3.1+4.4;
   }
  },
  didDrawCell(h){
   if(h.section==='body'&&h.column.index===1&&h.cell._nl){
    let ty=h.cell.y+2+3;doc.setFont('helvetica','bold');doc.setFontSize(9);doc.setTextColor(...INK);h.cell._nl.forEach(t=>{doc.text(t,h.cell.x+2.2,ty);ty+=3.9});
    doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(...GRY);h.cell._dl.forEach(t=>{doc.text(t,h.cell.x+2.2,ty-.3);ty+=3.1});
   }
  }});
 y=doc.lastAutoTable.finalY+5;
 const trows=[];if(m.disc){trows.push(['Subtotale',eur(m.sub)],['Sconto','- '+eur(m.disc)])}
 trows.push([m.disc?'Imponibile':'Imponibile',eur(m.taxable)]);if(!m.forf)trows.push(['IVA '+m.rate+'%',eur(m.iva)]);trows.push(['TOTALE',eur(m.total)]);
 if(y+trows.length*7+6>285){doc.addPage();y=15}
 doc.autoTable({startY:y,margin:{left:R-66,right:210-R},tableWidth:66,theme:'grid',body:trows,
  styles:{font:'helvetica',fontSize:9,cellPadding:{top:2,bottom:2,left:3,right:3},lineColor:LN,lineWidth:.2,textColor:INK,fillColor:LG},
  columnStyles:{1:{halign:'right'}},
  didParseCell(h){if(h.row.index===trows.length-1){h.cell.styles.fillColor=RED;h.cell.styles.textColor=255;h.cell.styles.fontStyle='bold'}}});
 y=doc.lastAutoTable.finalY+8;
 const ensureSp=n=>{if(y+n>287){doc.addPage();y=15}};
 const head=t=>{ensureSp(14);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(...RED);doc.text(t,M,y);y+=5.5};
 const para=(t,ital)=>{doc.setFont('helvetica',ital?'italic':'normal');doc.setFontSize(8.5);doc.setTextColor(...INK);doc.splitTextToSize(T(t),CW).forEach(l=>{ensureSp(5);doc.text(l,M,y);y+=4.1});y+=1.2};
 if(m.notes.trim()){head('NOTE');para(m.notes)}
 if(m.forf){ensureSp(14);para(m.company.forfDicitura,true)}
 if(m.conds.length){head('CONDIZIONI');m.conds.forEach(t=>{const ls=doc.splitTextToSize(T(t),CW-6);ensureSp(ls.length*4.1+1.5);doc.setFillColor(...INK);doc.circle(M+1.6,y-1.1,.55,'F');doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(...INK);ls.forEach(l=>{doc.text(l,M+5,y);y+=4.1});y+=1.2});y+=2}
 if(hasBank(m)){
  const br=bankRows(m);ensureSp(14+br.length*7);head('COORDINATE BANCARIE');
  doc.autoTable({startY:y,margin:{left:M,right:210-R},tableWidth:CW,theme:'grid',body:br.map(r=>[r[0],T(r[1])]),rowPageBreak:'avoid',
   styles:{font:'helvetica',fontSize:8.5,cellPadding:{top:1.8,bottom:1.8,left:3,right:3},lineColor:LN,lineWidth:.2,textColor:INK},
   columnStyles:{0:{cellWidth:36,fontStyle:'bold',fillColor:LG},1:{cellWidth:144}}});
  y=doc.lastAutoTable.finalY+6;
 }
 if(m.depOn){
  ensureSp(18);const pt=String(m.pct).replace('.',',');
  doc.setFillColor(251,236,237);doc.setDrawColor(...RED);doc.setLineWidth(.4);doc.rect(M,y,CW,10.5,'FD');
  doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(...INK);const l1='ACCONTO ALLA CONFERMA ('+pt+'%)';doc.text(l1,M+4,y+6.6);const w1=doc.getTextWidth(l1);
  doc.setFontSize(11.5);doc.setTextColor(...RED);doc.text(eur(m.deposit),M+4+w1+3,y+6.8);
  const bt=eur(m.balance);doc.text(bt,R-4,y+6.8,{align:'right'});const wb=doc.getTextWidth(bt);
  doc.setFontSize(8.5);doc.setTextColor(...INK);doc.text('SALDO ALLA RICONSEGNA',R-4-wb-3,y+6.6,{align:'right'});
  y+=10.5+7;
 }
 const n=doc.getNumberOfPages();
 for(let i=1;i<=n;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(7.5);doc.setTextColor(...GRY);doc.text(T(m.company.name)+' - Preventivo n. '+T(m.number)+(n>1?'  -  Pag. '+i+'/'+n:''),105,291,{align:'center'})}
 return doc.output('blob');
}
async function buildDocx(m){
 await ensure('docx');const D=window.docx;
 const {Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,ImageRun,AlignmentType,BorderStyle,WidthType,ShadingType,Footer,VerticalAlign}=D;
 const RED='B3141C',DK='222222',GR='666666',LG='F2F2F2',W=9906;
 const none={style:BorderStyle.NONE,size:0,color:'FFFFFF'},nb={top:none,bottom:none,left:none,right:none};
 const thin={style:BorderStyle.SINGLE,size:4,color:'CCCCCC'},tb={top:thin,bottom:thin,left:thin,right:thin};
 const t=(text,o={})=>new TextRun({text:String(text??''),font:'Arial',size:o.size||19,bold:o.bold,color:o.color||DK,italics:o.italics});
 const p=(runs,o={})=>new Paragraph({children:Array.isArray(runs)?runs:[runs],alignment:o.align,spacing:{before:o.before||0,after:o.after===undefined?40:o.after},border:o.border,keepNext:o.keepNext});
 const cell=(children,w,o={})=>new TableCell({children,width:{size:w,type:WidthType.DXA},borders:o.borders||nb,shading:o.fill?{type:ShadingType.CLEAR,color:'auto',fill:o.fill}:undefined,margins:{top:60,bottom:60,left:120,right:120},verticalAlign:o.va||VerticalAlign.TOP});
 const noBorders={top:none,bottom:none,left:none,right:none,insideHorizontal:none,insideVertical:none};
 const {w:iw,h:ih}=await imgSize(m.logo);let LW=216,LH=Math.round(LW*ih/iw);if(LH>100){LH=100;LW=Math.round(LH*iw/ih)}
 const c=m.company,R_=AlignmentType.RIGHT;
 const header=new Table({width:{size:W,type:WidthType.DXA},columnWidths:[4300,5606],borders:noBorders,rows:[new TableRow({children:[
  cell([new Paragraph({children:[new ImageRun({type:/^data:image\/jpe?g/.test(m.logo)?'jpg':'png',data:dataToU8(m.logo),transformation:{width:LW,height:LH}})]})],4300,{va:VerticalAlign.CENTER}),
  cell([p(t(c.name,{bold:true,size:20}),{align:R_}),...compLines(c).map(x=>p(t(x,{size:17,color:GR}),{align:R_,after:0}))],5606,{va:VerticalAlign.CENTER})]})]});
 const rule=p(t(''),{after:120,border:{bottom:{style:BorderStyle.SINGLE,size:18,color:RED,space:1}}});
 const half=[4953,4953];
 const cl_=clientLines(m);
 const info=new Table({width:{size:W,type:WidthType.DXA},columnWidths:half,rows:[new TableRow({children:[
  cell([p(t('CLIENTE',{bold:true,size:16,color:GR}),{after:60}),p(t(m.client.name,{bold:true,size:20}),{after:0}),...cl_.map(x=>p(t(x,{size:18}),{after:0}))],half[0],{borders:tb,fill:LG}),
  cell([p(t('DATI PREVENTIVO',{bold:true,size:16,color:GR}),{after:60}),...vehLines(m).map(([l,v,hot])=>p([t(l+': ',{size:18}),t(v,{bold:true,size:18,color:hot?RED:DK})],{after:0}))],half[1],{borders:tb,fill:LG})]})]});
 const cw=[560,5146,760,1720,1720];
 const hc=(x,w,al)=>cell([p(t(x,{bold:true,size:18,color:'FFFFFF'}),{align:al,after:0})],w,{borders:tb,fill:RED,va:VerticalAlign.CENTER});
 const rows=[new TableRow({tableHeader:true,children:[hc('N.',cw[0],AlignmentType.CENTER),hc('Descrizione servizio',cw[1]),hc('Q.tà',cw[2],AlignmentType.CENTER),hc('Prezzo unit.',cw[3],R_),hc('Importo',cw[4],R_)]})];
 m.lines.forEach((l,i)=>rows.push(new TableRow({cantSplit:true,children:[
  cell([p(t(i+1,{size:18}),{align:AlignmentType.CENTER,after:0})],cw[0],{borders:tb}),
  cell([p(t(l.name,{bold:true,size:18}),{after:l.desc?20:0}),...(l.desc?[p(t(l.desc,{size:16,color:GR}),{after:0})]:[])],cw[1],{borders:tb}),
  cell([p(t(String(l.qty).replace('.',','),{size:18}),{align:AlignmentType.CENTER,after:0})],cw[2],{borders:tb}),
  cell([p(t(eur(l.price),{size:18}),{align:R_,after:0})],cw[3],{borders:tb}),
  cell([p(t(eur(l.total),{size:18}),{align:R_,after:0})],cw[4],{borders:tb})]})));
 const items=new Table({width:{size:W,type:WidthType.DXA},columnWidths:cw,rows});
 const tw=[6466,1720,1720];
 const tr=(lab,val,bold,fill,col)=>new TableRow({cantSplit:true,children:[cell([p(t(''),{after:0})],tw[0]),cell([p(t(lab,{bold,size:19,color:col}),{after:0})],tw[1],{borders:tb,fill}),cell([p(t(val,{bold,size:19,color:col}),{align:R_,after:0})],tw[2],{borders:tb,fill})]});
 const trs=[];if(m.disc){trs.push(tr('Subtotale',eur(m.sub),false,LG,DK),tr('Sconto','- '+eur(m.disc),false,LG,DK))}
 trs.push(tr('Imponibile',eur(m.taxable),false,LG,DK));if(!m.forf)trs.push(tr('IVA '+m.rate+'%',eur(m.iva),false,LG,DK));trs.push(tr('TOTALE',eur(m.total),true,RED,'FFFFFF'));
 const totals=new Table({width:{size:W,type:WidthType.DXA},columnWidths:tw,rows:trs});
 const h=s=>p(t(s,{bold:true,size:20,color:RED}),{before:140,after:60,keepNext:true});
 const bl=s=>new Paragraph({numbering:{reference:'b',level:0},children:[t(s,{size:18})],spacing:{after:40}});
 const kids=[header,rule,p(t('PREVENTIVO N. '+m.number,{bold:true,size:30,color:RED}),{before:60,after:80}),info,p(t(''),{after:80}),items,p(t(''),{after:80}),totals];
 if(m.notes.trim()){kids.push(h('NOTE'),...m.notes.split('\n').map(x=>p(t(x,{size:18}),{after:30})))}
 if(m.forf)kids.push(p(t(c.forfDicitura,{size:18,italics:true}),{before:100}));
 if(m.conds.length)kids.push(h('CONDIZIONI'),...m.conds.map(bl));
 if(hasBank(m)){
  const bw=[2400,7506];
  kids.push(h('COORDINATE BANCARIE'),new Table({width:{size:W,type:WidthType.DXA},columnWidths:bw,rows:bankRows(m).map(r=>new TableRow({cantSplit:true,children:[cell([p(t(r[0],{bold:true,size:18}),{after:0})],bw[0],{borders:tb,fill:LG}),cell([p(t(r[1],{size:18}),{after:0})],bw[1],{borders:tb})]}))}));
 }
 if(m.depOn){
  const red={style:BorderStyle.SINGLE,size:6,color:RED},rb={top:red,bottom:red,left:red,right:red},pt=String(m.pct).replace('.',',');
  kids.push(p(t(''),{after:60}),new Table({width:{size:W,type:WidthType.DXA},columnWidths:half,rows:[new TableRow({cantSplit:true,children:[
   cell([p([t('ACCONTO ALLA CONFERMA ('+pt+'%):  ',{bold:true,size:17}),t(eur(m.deposit),{bold:true,size:22,color:RED})],{after:0})],half[0],{borders:rb,fill:'FBECED',va:VerticalAlign.CENTER}),
   cell([p([t('SALDO ALLA RICONSEGNA:  ',{bold:true,size:17}),t(eur(m.balance),{bold:true,size:22,color:RED})],{after:0,align:R_})],half[1],{borders:rb,fill:'FBECED',va:VerticalAlign.CENTER})]})]}));
 }
 const doc=new Document({creator:c.name||'Preventivi',title:'Preventivo '+m.number,styles:{default:{document:{run:{font:'Arial',size:19}}}},
  numbering:{config:[{reference:'b',levels:[{level:0,format:'bullet',text:'•',alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:360,hanging:260}}}}]}]},
  sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:700,bottom:700,left:1000,right:1000}}},footers:{default:new Footer({children:[p(t((c.name||'')+' – Preventivo n. '+m.number,{size:15,color:GR}),{align:AlignmentType.CENTER,after:0})]})},children:kids}]});
 return Packer.toBlob(doc);
}
async function doExport(kind,d,fromDraft){
 if(fromDraft){if(!await saveQuote())return;d=S.draft}
 toast('Creo il file…');const m=quoteModel(d);let blob;
 try{blob=kind==='pdf'?await buildPdf(m):await buildDocx(m)}catch(e){console.error(e);toast('Errore nella creazione del file: '+(e.message||e));return}
 await saveFile(fileName(m,kind==='pdf'?'pdf':'docx'),blob);
}
function paperHTML(m){
 const c=m.company,cl_=clientLines(m);
 return `<div class="paper"><div class="hd"><img src="${esc(m.logo)}" alt="Logo"><div class="co"><b>${esc(c.name)}</b><br>${compLines(c).map(esc).join('<br>')}</div></div>
 <h4>PREVENTIVO N. ${esc(m.number)}</h4>
 <div class="bx"><div><small>CLIENTE</small><b>${esc(m.client.name||'—')}</b><br>${cl_.map(esc).join('<br>')}</div><div><small>DATI PREVENTIVO</small>${vehLines(m).map(([l,v,hot])=>`${esc(l)}: <b ${hot?'style="color:#b3141c"':''}>${esc(v)}</b>`).join('<br>')}</div></div>
 <table><thead><tr><th style="width:5%" class="c">N.</th><th>Descrizione servizio</th><th class="c" style="width:8%">Q.tà</th><th class="r" style="width:16%">Prezzo unit.</th><th class="r" style="width:16%">Importo</th></tr></thead><tbody>${m.lines.map((l,i)=>`<tr><td class="c">${i+1}</td><td><b>${esc(l.name)}</b>${l.desc?`<small>${esc(l.desc)}</small>`:''}</td><td class="c">${esc(String(l.qty).replace('.',','))}</td><td class="r">${eur(l.price)}</td><td class="r">${eur(l.total)}</td></tr>`).join('')||'<tr><td colspan="5" class="c" style="color:#888;padding:14px">Nessuna lavorazione</td></tr>'}</tbody></table>
 <table class="tt"><tbody>${m.disc?`<tr><td>Subtotale</td><td class="r">${eur(m.sub)}</td></tr><tr><td>Sconto</td><td class="r">- ${eur(m.disc)}</td></tr>`:''}<tr><td>Imponibile</td><td class="r">${eur(m.taxable)}</td></tr>${m.forf?'':`<tr><td>IVA ${m.rate}%</td><td class="r">${eur(m.iva)}</td></tr>`}<tr class="g"><td>TOTALE</td><td class="r">${eur(m.total)}</td></tr></tbody></table>
 ${m.notes.trim()?`<h5>NOTE</h5><div style="font-size:11.5px;white-space:pre-line">${esc(m.notes)}</div>`:''}${m.forf?`<p style="font-size:11.5px;font-style:italic">${esc(c.forfDicitura)}</p>`:''}
 ${m.conds.length?`<h5>CONDIZIONI</h5><ul>${m.conds.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
 ${hasBank(m)?`<h5>COORDINATE BANCARIE</h5><table>${bankRows(m).map(r=>`<tr><td style="width:24%;background:#f2f2f2"><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td></tr>`).join('')}</table>`:''}
 ${m.depOn?`<div class="dep"><span>ACCONTO ALLA CONFERMA (${esc(String(m.pct).replace('.',','))}%) <b>${eur(m.deposit)}</b></span><span>SALDO ALLA RICONSEGNA <b>${eur(m.balance)}</b></span></div>`:''}</div>`;
}
function openPreview(){
 openModal(`<div class="row sp" style="margin-bottom:10px"><b>Anteprima</b><div class="row"><button class="btn sm pri" data-act="pdf">PDF</button><button class="btn sm pri" data-act="word">Word</button><button class="btn sm" data-act="closeModal">Chiudi</button></div></div>${paperHTML(quoteModel())}`,true);
}
