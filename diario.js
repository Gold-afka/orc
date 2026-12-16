
/* ===== DIÁRIO DE OBRA (RDO) ===== */
let diaObra=null,diaEnt=null;
/* PDF simples em A4 retrato, com texto e fotos JPEG */
function miniPDF(){
  const W=595,H=842,M=40,pages=[],imgs=[];let c=null,y=0;
  const E=s=>pdfClean(s).replace(/[\\()]/g,'\\$&');
  const api={W,H,M,get y(){return y},set y(v){y=v},
    page(){c=[];pages.push(c);y=M;return api},
    need(h){if(!c||y+h>H-M)api.page();return api},
    text(x,yy,s,o={}){const sz=o.size||9;let xx=x;if(o.align==='r')xx=x-textW(s,sz,o.bold);c.push(`${o.color||'0 0 0'} rg BT /${o.bold?'F2':'F1'} ${sz} Tf ${xx.toFixed(2)} ${(H-yy).toFixed(2)} Td (${E(s)}) Tj ET`);return api},
    rect(x,yy,w,h,col){c.push(`${col} rg ${x} ${(H-yy-h).toFixed(2)} ${w} ${h.toFixed(2)} re f`);return api},
    line(x1,yy,x2){c.push(`0.7 G 0.5 w ${x1} ${(H-yy).toFixed(2)} m ${x2} ${(H-yy).toFixed(2)} l S`);return api},
    para(s,o={}){const sz=o.size||9,lh=sz*1.35,w=o.w||W-2*M,x=o.x||M;String(s||'').split(/\n/).forEach(ln=>wrap(ln,w,sz,o.bold).forEach(l=>{api.need(lh);y+=lh;api.text(x,y,l,o)}));return api},
    h(s){api.need(30);y+=18;api.rect(M,y-12,W-2*M,17,'0.090 0.196 0.310');api.text(M+6,y+1,s,{bold:1,size:10,color:'1 1 1'});y+=8;return api},
    kv(rows){rows.forEach(([k,v])=>{const l=wrap(String(v==null||v===''?'-':v),W-2*M-150,9);api.need(l.length*12+2);y+=12;api.text(M,y,k,{bold:1});l.forEach((t,i)=>{if(i)y+=12;api.text(M+150,y,t)})});y+=4;return api},
    table(head,rows,ws){const x0=[M];ws.forEach((w,i)=>x0.push(x0[i]+w));const row=(r,b)=>{const L=r.map((s,i)=>wrap(String(s==null?'':s),ws[i]-6,8.5,b));const n=Math.max(...L.map(l=>l.length));api.need(n*11+6);if(b)api.rect(M,y+2,x0[x0.length-1]-M,n*11+4,'0.89 0.91 0.93');L.forEach((l,i)=>l.forEach((t,k)=>api.text(x0[i]+3,y+12+k*11,t,{size:8.5,bold:b})));y+=n*11+5;api.line(M,y,x0[x0.length-1])};row(head,1);rows.forEach(r=>row(r));y+=6;return api},
    img(p,w){const h=w*p.h/p.w;api.need(h+6);imgs.push(p);const n=imgs.length;c.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${M} ${(H-y-h).toFixed(2)} cm /Im${n} Do Q`);y+=h+6;return api},
    imgAt(p,x,yy,w){const h=w*p.h/p.w;imgs.push(p);const n=imgs.length;c.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${(H-yy-h).toFixed(2)} cm /Im${n} Do Q`);return h},
    finish(footer){
      pages.forEach((p,i)=>{c=p;api.line(M,H-28,W-M);api.text(W-M,H-16,`Página ${i+1} de ${pages.length}`,{size:7,align:'r'});api.text(M,H-16,footer||'',{size:7})});
      const objs=['<< /Type /Catalog /Pages 2 0 R >>','','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
      const kids=[],xo=[];imgs.forEach((p,i)=>{const bin=atob(p.data.split(',')[1]);objs.push(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bin.length} >>\nstream\n${bin}\nendstream`);xo.push(`/Im${i+1} ${objs.length} 0 R`)});
      const xr=xo.length?` /XObject << ${xo.join(' ')} >>`:'';
      pages.forEach(p=>{const s=p.join('\n'),n=objs.length+1;kids.push(n+' 0 R');objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xr} >> /Contents ${n+1} 0 R >>`);objs.push(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`)});
      objs[1]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
      let pdf='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const off=[];objs.forEach((o,i)=>{off.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`});
      const x=pdf.length;pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
      const u=new Uint8Array(pdf.length);for(let i=0;i<pdf.length;i++)u[i]=pdf.charCodeAt(i)&255;return u;
    }};
  return api;
}
function pdfHeader(P,title,sub){
  const co=company();P.page();P.rect(0,0,P.W,62,'0.090 0.196 0.310');
  if(co.logo&&/^data:image\/jpeg;base64,/.test(co.logo.data)){const w=Math.min(90,co.logo.w*44/co.logo.h);P.imgAt(co.logo,P.W-P.M-w,9,w)}
  P.text(P.M,26,title,{bold:1,size:15,color:'1 1 1'});P.text(P.M,44,sub||'',{size:9,color:'0.85 0.88 0.92'});P.text(P.M,56,[co.name,co.doc,co.phone].filter(Boolean).join(' · '),{size:8,color:'0.85 0.88 0.92'});P.y=80;
}

const CLIMA=[['sol','☀ Sol'],['nub','⛅ Nublado'],['chuva','🌧 Chuva'],['forte','⛈ Chuva forte']];
const climaTxt=k=>(CLIMA.find(c=>c[0]===k)||['',''])[1].replace(/^\S+ /,'');
const dObra=()=>S.diario.obras.find(o=>o.id===diaObra);
const dEntries=id=>S.diario.entries.filter(e=>e.obra===id).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||b.n-a.n);
const brDate=d=>d?d.split('-').reverse().join('/'):'-';
function newObra(){const b=B(),o={id:uid(),name:b.name||'Nova obra',budgetId:b.id,addr:b.place||'',client:b.client||'',resp:company().resp||'',start:today(),prazo:'',contrato:'',art:''};S.diario.obras.push(o);return o}
function vDiario(){
  const O=S.diario.obras;if(O.length&&!dObra())diaObra=O[0].id;const o=dObra();
  if(!o){$('#view').innerHTML=`<div class="card"><h2>📒 Diário de obra (RDO)</h2><p>Registre o dia a dia da obra: clima, equipe presente, serviços executados, materiais recebidos, ocorrências, visitas e fotos. Gere o relatório diário (RDO) em PDF para o cliente ou a fiscalização.</p><button class="btn pri" data-act="dio-new">+ Criar diário para "${esc(B().name)}"</button></div>`;return}
  const L=dEntries(o.id),e=diaEnt&&S.diario.entries.find(x=>x.id===diaEnt);
  const days=L.length,rain=L.filter(x=>x.cond==='imp'||x.cm==='forte'||x.ct==='forte').length,hd=L.reduce((a,x)=>a+(x.team||[]).reduce((s,t)=>s+(+t.q||0),0),0);
  let prazo='';if(o.start&&+o.prazo){const s=new Date(o.start+'T12:00:00'),f=new Date(s);f.setDate(f.getDate()+ +o.prazo);const dec=Math.max(0,Math.round((new Date()-s)/864e5));prazo=`<div><small>Prazo</small><b>${dec} de ${o.prazo} dias (${fmt(Math.min(999,dec/o.prazo*100),0)}%)</b></div><div><small>Término previsto</small><b>${f.toLocaleDateString('pt-BR')}</b></div>`}
  const last=L.find(x=>x.prog!=null&&x.prog!=='');
  $('#view').innerHTML=`<div class="bar"><select id="dioSel" aria-label="Obra">${O.map(x=>`<option value="${x.id}" ${x.id===o.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select><button class="btn" data-act="dio-new">+ Nova obra</button><button class="btn" data-act="dio-del">Excluir obra</button><span style="flex:1"></span><button class="btn pri" data-act="dent-new">+ Registro de hoje</button><button class="btn gold" data-act="dio-pdf">⬇ PDF do diário completo</button><button class="btn" data-act="dio-xls">⬇ Excel</button></div>
  <details class="card" ${O.length===1&&!L.length?'open':''}><summary><b>Dados da obra</b> <span class="mut">${esc([o.client,o.addr].filter(Boolean).join(' · '))}</span></summary><div class="grid" style="margin-top:8px">${[['name','Obra'],['client','Contratante / cliente'],['addr','Endereço'],['resp','Responsável técnico'],['art','ART / RRT'],['contrato','Contrato / nº'],['start','Início','date'],['prazo','Prazo (dias corridos)','number']].map(([k,l,t])=>`<label>${l}<input data-dob="${k}" type="${t||'text'}" value="${esc(o[k]||'')}"></label>`).join('')}<label>Orçamento vinculado<select data-dob="budgetId"><option value="">—</option>${S.budgets.map(b=>`<option value="${b.id}" ${b.id===o.budgetId?'selected':''}>${esc(b.name||'Sem nome')}</option>`).join('')}</select></label></div></details>
  <div class="kpis"><div><small>Dias registrados</small><b>${days}</b></div><div><small>Dias com chuva forte / impraticáveis</small><b>${rain}</b></div><div><small>Homens-dia</small><b>${hd}</b></div>${prazo}${last?`<div><small>Avanço físico informado</small><b>${esc(last.prog)}%</b></div>`:''}</div>
  <div class="cx-grid"><aside class="card cx-list">${L.length?L.map(x=>`<button class="cx-item ${x.id===diaEnt?'on':''}" data-act="dent-open" data-eid="${x.id}"><span>${x.cond==='imp'?'⛔':'📄'}</span><span><b>RDO ${x.n} · ${brDate(x.date)}</b><br><span class="mut">${esc(climaTxt(x.cm))} · ${(x.team||[]).reduce((s,t)=>s+(+t.q||0),0)} pessoas${x.photos&&x.photos.length?' · 📷 '+x.photos.length:''}</span></span></button>`).join(''):'<p class="mut">Nenhum registro ainda.</p>'}</aside><section>${e?entForm(e):'<div class="card mut">Escolha um registro ou toque em “+ Registro de hoje”.</div>'}</section></div>`;
}
function entForm(e){
  const team=e.team||[],profs=DIARIA.map(d=>d[0]);
  const ta=(k,l,r=3)=>`<label class="wide">${l}<textarea data-den="${k}" rows="${r}">${esc(e[k]||'')}</textarea></label>`;
  return `<div class="card"><div class="bar"><h2 style="margin:0;flex:1">RDO nº ${e.n} — ${brDate(e.date)}</h2><button class="btn gold" data-act="dent-pdf">⬇ PDF deste dia</button><button class="btn" data-act="dent-dup" title="Novo registro copiando equipe e equipamentos">Copiar para amanhã</button><button class="btn" data-act="dent-del">Excluir</button></div>
  <div class="grid"><label>Data<input type="date" data-den="date" value="${esc(e.date||'')}"></label><label>Clima — manhã<select data-den="cm">${CLIMA.map(c=>`<option value="${c[0]}" ${e.cm===c[0]?'selected':''}>${c[1]}</option>`).join('')}</select></label><label>Clima — tarde<select data-den="ct">${CLIMA.map(c=>`<option value="${c[0]}" ${e.ct===c[0]?'selected':''}>${c[1]}</option>`).join('')}</select></label><label>Condição de trabalho<select data-den="cond"><option value="ok">Praticável</option><option value="parc" ${e.cond==='parc'?'selected':''}>Parcialmente praticável</option><option value="imp" ${e.cond==='imp'?'selected':''}>Impraticável</option></select></label><label>Horário<input data-den="hor" value="${esc(e.hor||'07:00 às 17:00')}"></label><label>Avanço físico acumulado (%)<input data-den="prog" value="${esc(e.prog||'')}" inputmode="decimal"></label></div>
  <h3 style="font-size:13px;margin:12px 0 6px">Equipe presente (efetivo)</h3><div class="tw"><table><thead><tr><th>Função</th><th style="width:90px">Qtd.</th><th>Empresa (própria / terceiro)</th><th></th></tr></thead><tbody>${team.map((t,i)=>`<tr><td><input list="dprofs" data-dtm="${i}.f" value="${esc(t.f)}" style="width:100%"></td><td><input data-dtm="${i}.q" value="${esc(t.q)}" size="4" inputmode="numeric"></td><td><input data-dtm="${i}.e" value="${esc(t.e||'')}" style="width:100%"></td><td class="acts"><button data-act="dtm-del" data-k="${i}" title="Remover">✕</button></td></tr>`).join('')}</tbody></table></div><datalist id="dprofs">${profs.map(p=>`<option value="${esc(p)}">`).join('')}<option value="Engenheiro / arquiteto"><option value="Técnico de segurança"></datalist><div class="bar" style="margin-top:6px"><button class="btn sm" data-act="dtm-add">+ Função</button><span class="mut">Total: <b id="dtot">${team.reduce((s,t)=>s+(+t.q||0),0)}</b> pessoas</span></div>
  <div class="grid" style="margin-top:10px">${ta('acts','Serviços executados no dia',4)}${ta('equip','Equipamentos em uso',2)}${ta('mats','Materiais recebidos (nota, fornecedor, quantidade)',2)}${ta('occ','Ocorrências (atrasos, acidentes, paralisações, problemas)',2)}${ta('vis','Visitas (cliente, fiscalização, projetistas)',2)}${ta('obs','Observações / pendências / solicitações',2)}<label>Responsável pelo registro<input data-den="by" value="${esc(e.by||userName||company().resp||'')}"></label></div>
  <h3 style="font-size:13px;margin:12px 0 6px">Fotos (até 6)</h3><div class="dphotos">${(e.photos||[]).map((p,i)=>`<figure><img src="${p.data}" alt="Foto ${i+1}"><input data-dph="${i}" value="${esc(p.cap||'')}" placeholder="Legenda"><button class="btn sm" data-act="dph-del" data-k="${i}">Remover</button></figure>`).join('')}</div>${(e.photos||[]).length<6?`<p><input type="file" id="dphoto" accept="image/*" multiple></p>`:''}</div>`;
}
function curEnt(){return S.diario.entries.find(x=>x.id===diaEnt)}
async function photoJPEG(file,max=1100){
  const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.round(im.naturalWidth*k),h=Math.round(im.naturalHeight*k);const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);return {data:cv.toDataURL('image/jpeg',.72),w,h}}finally{URL.revokeObjectURL(url)}
}
function rdoPDF(P,o,e){
  pdfHeader(P,'RELATÓRIO DIÁRIO DE OBRA',`RDO nº ${e.n} · ${brDate(e.date)} · ${o.name}`);
  P.kv([['Obra',o.name],['Contratante',o.client],['Endereço',o.addr],['Responsável técnico',[o.resp,o.art].filter(Boolean).join(' · ')],['Contrato',o.contrato],['Data / horário',brDate(e.date)+' · '+(e.hor||'')],['Clima',`manhã: ${climaTxt(e.cm)} · tarde: ${climaTxt(e.ct)}`],['Condição',{ok:'Praticável',parc:'Parcialmente praticável',imp:'Impraticável'}[e.cond||'ok']],...(e.prog?[['Avanço físico acumulado',e.prog+'%']]:[])]);
  const team=(e.team||[]).filter(t=>t.f||t.q);if(team.length){P.h('Equipe presente');P.table(['Função','Qtd.','Empresa'],team.map(t=>[t.f,t.q,t.e||'']),[260,60,195]);P.para('Total: '+team.reduce((s,t)=>s+(+t.q||0),0)+' pessoas',{bold:1})}
  [['acts','Serviços executados'],['equip','Equipamentos'],['mats','Materiais recebidos'],['occ','Ocorrências'],['vis','Visitas'],['obs','Observações']].forEach(([k,t])=>{if((e[k]||'').trim()){P.h(t);P.para(e[k])}});
  if((e.photos||[]).length){P.h('Registro fotográfico');const w=(P.W-2*P.M-12)/2;let col=0,rowH=0;e.photos.forEach(p=>{const h=w*p.h/p.w;if(col===0){P.need(h+20)}const x=P.M+col*(w+12),h2=P.imgAt(p,x,P.y,w);if(p.cap)P.text(x,P.y+h2+11,wrap(p.cap,w,8)[0],{size:8});rowH=Math.max(rowH,h2+16);col++;if(col===2){P.y+=rowH;col=0;rowH=0}});if(col)P.y+=rowH}
  P.need(70);P.y+=40;P.line(P.M,P.y,P.M+220);P.line(P.W-P.M-220,P.y,P.W-P.M);P.text(P.M,P.y+12,'Responsável: '+(e.by||''),{size:8});P.text(P.W-P.M-220,P.y+12,'Contratante / fiscalização',{size:8});
}
document.addEventListener('click',async ev=>{
  const t=ev.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;if(!/^(dio|dent|dtm|dph)-/.test(a))return;ev.preventDefault();
  const o=dObra(),e=curEnt();
  if(a==='dio-new'){const n=newObra();diaObra=n.id;diaEnt=null;save();vDiario()}
  else if(a==='dio-del'&&o){if(await ask(`Excluir o diário da obra "${o.name}" com ${dEntries(o.id).length} registro(s)?`,'Excluir')){S.diario.entries=S.diario.entries.filter(x=>x.obra!==o.id);S.diario.obras=S.diario.obras.filter(x=>x!==o);diaObra=null;diaEnt=null;save();vDiario()}}
  else if(a==='dent-new'&&o){const L=dEntries(o.id),prev=L[0],n=L.reduce((m,x)=>Math.max(m,x.n),0)+1;const x={id:uid(),obra:o.id,n,date:today(),cm:'sol',ct:'sol',cond:'ok',hor:prev?prev.hor:'07:00 às 17:00',team:prev?JSON.parse(JSON.stringify(prev.team||[])):[{f:'Pedreiro',q:1,e:''},{f:'Servente / ajudante',q:1,e:''}],equip:prev?prev.equip:'',photos:[],by:''};S.diario.entries.push(x);diaEnt=x.id;save();vDiario()}
  else if(a==='dent-open'){diaEnt=t.dataset.eid;vDiario()}
  else if(a==='dent-dup'&&e){const n=dEntries(o.id).reduce((m,x)=>Math.max(m,x.n),0)+1,d=new Date((e.date||today())+'T12:00:00');d.setDate(d.getDate()+1);const x={...JSON.parse(JSON.stringify(e)),id:uid(),n,date:d.toISOString().slice(0,10),acts:'',mats:'',occ:'',vis:'',obs:'',photos:[]};S.diario.entries.push(x);diaEnt=x.id;save();vDiario()}
  else if(a==='dent-del'&&e){if(await ask(`Excluir o RDO nº ${e.n} de ${brDate(e.date)}?`,'Excluir')){S.diario.entries=S.diario.entries.filter(x=>x!==e);diaEnt=null;save();vDiario()}}
  else if(a==='dtm-add'&&e){(e.team=e.team||[]).push({f:'',q:1,e:''});save();vDiario()}
  else if(a==='dtm-del'&&e){e.team.splice(+t.dataset.k,1);save();vDiario()}
  else if(a==='dph-del'&&e){e.photos.splice(+t.dataset.k,1);save();vDiario()}
  else if(a==='dent-pdf'&&e){const P=miniPDF();rdoPDF(P,o,e);download(`RDO-${e.n}-${e.date}-${fileSafe(o.name)}.pdf`,P.finish(o.name+' · RDO nº '+e.n),'application/pdf')}
  else if(a==='dio-pdf'&&o){const L=dEntries(o.id).slice().reverse();if(!L.length)return toast('Nenhum registro para exportar.');const P=miniPDF();L.forEach(e=>rdoPDF(P,o,e));download(`diario-de-obra-${fileSafe(o.name)}.pdf`,P.finish('Diário de obra · '+o.name),'application/pdf')}
  else if(a==='dio-xls'&&o){const H=v=>({v,s:1}),rows=[['RDO','Data','Clima manhã','Clima tarde','Condição','Efetivo','Equipe','Serviços executados','Materiais recebidos','Ocorrências','Visitas','Observações','Avanço %','Responsável'].map(H)];dEntries(o.id).slice().reverse().forEach(e=>rows.push([{v:e.n},brDate(e.date),climaTxt(e.cm),climaTxt(e.ct),{ok:'Praticável',parc:'Parcial',imp:'Impraticável'}[e.cond||'ok'],{v:(e.team||[]).reduce((s,t)=>s+(+t.q||0),0)},(e.team||[]).map(t=>t.q+' '+t.f).join(', '),e.acts||'',e.mats||'',e.occ||'',e.vis||'',e.obs||'',e.prog||'',e.by||'']));download(`diario-de-obra-${fileSafe(o.name)}.xlsx`,buildXLSX([{name:'Diário de obra',widths:[6,11,12,12,12,8,30,50,30,30,25,30,9,18],rows}]))}
});
document.addEventListener('change',async ev=>{
  const el=ev.target,d=el.dataset||{};
  if(el.id==='dioSel'){diaObra=el.value;diaEnt=null;return vDiario()}
  if(d.dob){const o=dObra();o[d.dob]=el.value;save();if(d.dob==='name'||d.dob==='start'||d.dob==='prazo')vDiario();return}
  if(d.den){const e=curEnt();e[d.den]=el.value;save();if(['date','cm','ct','cond','prog'].includes(d.den))vDiario();return}
  if(d.dtm){const e=curEnt(),[i,k]=d.dtm.split('.');e.team[+i][k]=k==='q'?(+el.value||0):el.value;save();const tt=$('#dtot');if(tt)tt.textContent=e.team.reduce((s,t)=>s+(+t.q||0),0);return}
  if(d.dph!=null){const e=curEnt();e.photos[+d.dph].cap=el.value;save();return}
  if(el.id==='dphoto'&&el.files.length){const e=curEnt();e.photos=e.photos||[];for(const f of [...el.files].slice(0,6-e.photos.length)){try{e.photos.push(await photoJPEG(f))}catch(_){toast('Não foi possível ler '+f.name+' (use JPG, PNG ou WebP).')}}save();vDiario()}
});
