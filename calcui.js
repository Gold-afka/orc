
/* ===== TELA "CALCULADORAS": materiais por serviço, lista de materiais e ferramentas ===== */
let calcSec='mat',calcSel='tinta',calcQ='';
function migrateCalc(st){
  const c=st.calc=st.calc||{};
  c.uf=c.uf||'SP';c.prices=c.prices||{};c.inputs=c.inputs||{};c.loss=c.loss||{};c.list=c.list||[];c.cub=c.cub||{};c.dia=c.dia||{};c.serv=c.serv||{};c.cno=c.cno||[];c.tools=c.tools||{};
  st.diario=st.diario||{obras:[],entries:[]};st.diario.obras=st.diario.obras||[];st.diario.entries=st.diario.entries||[];
  st.estr=st.estr||{};
  return st;
}
const CSECS=[['mat','🧮 Materiais por serviço'],['lista','📋 Orçamento de material'],['conv','📏 Conversor de medidas'],['uf','🗺 Custos por estado'],['pronto','🔨 Serviço pronto'],['reforma','🏡 Reforma: parcela'],['mo','👷 Mão de obra'],['dia','📅 Diárias por estado'],['cub','🏢 Orçamento CUB'],['cno','🪪 CNO da obra'],['util','📚 Utilidades e medidas']];
const ufSel=(id='cxuf')=>`<label class="chk">Estado <select id="${id}" aria-label="Estado">${UFS.map(u=>`<option value="${u}" ${u===S.calc.uf?'selected':''}>${u} · ${UFNOME[u]}</option>`).join('')}</select></label>`;
function vCalc(){
  $('#view').innerHTML=`<div class="bar cx-nav" role="tablist">${CSECS.map(([k,l])=>`<button class="btn ${calcSec===k?'pri':''}" data-act="cx-sec" data-sec="${k}">${l}${k==='lista'&&S.calc.list.length?` (${S.calc.list.length})`:''}</button>`).join('')}</div><div id="cxbody"></div>`;
  (CSEC[calcSec]||cxMat)();
}
const CSEC={};
CSEC.mat=cxMat;CSEC.lista=cxLista;

/* ---------- materiais por serviço ---------- */
function cxMat(){
  const groups=[...new Set(CALCS.map(c=>c.g))],q=norm(calcQ);
  const list=groups.map(g=>{const cs=CALCS.filter(c=>c.g===g&&(!q||norm(c.n+' '+c.g).includes(q)));return cs.length?`<div class="cx-g">${esc(g)}</div>${cs.map(c=>`<button class="cx-item ${c.id===calcSel?'on':''}" data-act="cx-pick" data-cid="${c.id}"><span>${c.ic}</span>${esc(c.n)}</button>`).join('')}`:''}).join('')||'<p class="mut">Nada encontrado.</p>';
  const c=calcById(calcSel)||CALCS[0];
  const st=S.calc.inputs[c.id]||{};
  const fld=f=>{
    if(f.t==='note')return `<p class="mut wide">${esc(f.l)}</p>`;
    const s=st[f.k]||{};
    if(f.t==='sel')return `<label>${esc(f.l)}<select data-cv="${f.k}">${f.o.map(o=>`<option value="${esc(o[0])}" ${(s.v!=null?s.v:f.d)===o[0]?'selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`;
    if(f.t==='chk')return `<label class="chk"><input type="checkbox" data-cv="${f.k}" ${(s.v!=null?s.v:f.d)?'checked':''}> ${esc(f.l)}</label>`;
    const val=s.v!=null?s.v:String(f.d).replace('.',',');const u=s.u||f.u;
    const units=f.t==='len'?Object.keys(LENU):f.t==='area'?Object.keys(AREAU):f.t==='vol'?Object.keys(VOLU):null;
    return `<label>${esc(f.l)}<span class="cx-in"><input data-cv="${f.k}" value="${esc(val)}" inputmode="decimal" autocomplete="off">${units?`<select data-cu="${f.k}" aria-label="Unidade">${units.map(x=>`<option ${x===u?'selected':''}>${x}</option>`).join('')}</select>`:f.u?`<span class="cx-u">${esc(f.u)}</span>`:''}</span></label>`;
  };
  const loss=S.calc.loss[c.id]!=null?S.calc.loss[c.id]:c.loss;
  $('#cxbody').innerHTML=`<div class="cx-grid"><aside class="card cx-list"><input id="cxq" placeholder="Buscar serviço (ex.: tinta, laje, rampa)" value="${esc(calcQ)}" autocomplete="off">${list}</aside>
  <section><div class="card"><div class="bar"><h2 style="margin:0;flex:1">${c.ic} ${esc(c.n)}</h2>${ufSel()}<label class="chk" title="Perda estimada para este serviço (5 a 15%)">Perda <input id="cxloss" value="${fmt(loss,0)}" size="3" inputmode="decimal">%</label><button class="btn sm" data-act="cx-reset" title="Voltar aos valores de exemplo">↺ Padrão</button></div>
  <div class="grid">${c.f.map(fld).join('')}</div><p class="mut" style="margin-top:8px">Os campos aceitam contas (ex.: <b>3,5*2,8+4*2,6</b>). Troque a unidade ao lado de cada medida: m, cm ou mm; m² ou cm²; m³ ou litros.</p></div>
  <div id="cxres"></div></section></div>`;
  cxRes();
}
function cxRes(){
  const c=calcById(calcSel)||CALCS[0],R=runCalc(c),box=$('#cxres');if(!box)return;
  box.innerHTML=`${R.info.length?`<div class="kpis cx-kpi">${R.info.map(([a,b])=>`<div><small>${esc(a)}</small><b>${esc(String(b))}</b></div>`).join('')}</div>`:''}
  ${R.rows.length?`<div class="tw"><table><thead><tr><th>Material</th><th class="r">Quantidade</th><th>Un.</th><th class="r">Preço unit. (${esc(S.calc.uf)})</th><th class="r">Total</th></tr></thead><tbody>${R.rows.map(r=>`<tr><td>${esc(r.n)}</td><td class="r nw"><b>${fmtQ(r.q)}</b></td><td>${esc(r.u)}</td><td class="r cx-p ${r.own?'man':''}"><input data-cp="${esc(r.key)}" value="${fmt(r.p)}" size="8" title="Clique para usar o seu preço (vale para todas as calculadoras)"></td><td class="r nw">${fmt(r.q*r.p)}</td></tr>`).join('')}<tr class="stage"><td colspan="4"><b>Total estimado de materiais (perda de ${fmt(R.loss,0)}% incluída)</b></td><td class="r nw"><b>${money(R.total)}</b></td></tr></tbody></table></div>`:'<p class="mut">Informe as medidas para calcular.</p>'}
  ${R.notes.length?`<div class="warn" style="margin-top:10px">${R.notes.map(esc).join('<br>')}</div>`:''}
  <div class="bar" style="margin-top:10px"><button class="btn pri" data-act="cx-add" ${R.rows.length?'':'disabled'}>➕ Adicionar à lista de materiais</button><button class="btn gold" data-act="cx-orc" ${R.rows.length?'':'disabled'}>📋 Lançar no orçamento aberto</button><button class="btn" data-act="cx-xls" ${R.rows.length?'':'disabled'}>⬇ Excel</button><span class="mut">Preços: ${esc(CREF.matSrc)} Células laranja = preço seu.</span></div>`;
}
function cxDesc(c,R){
  const parts=c.f.filter(f=>f.t!=='note'&&f.t!=='chk').slice(0,3).map(f=>{const s=(S.calc.inputs[c.id]||{})[f.k]||{};if(f.t==='sel'){const o=f.o.find(o=>o[0]===(s.v!=null?s.v:f.d));return o?o[1].replace(/ \(.*/,''):''}return f.l.replace(/ \(.*/,'')+' '+(s.v!=null?s.v:String(f.d).replace('.',','))+(s.u||f.u?' '+(s.u||f.u):'')});
  return parts.filter(Boolean).join(' · ');
}
/* lança linhas como itens avulsos (100% material) numa etapa do orçamento aberto */
function addAvulsos(rows,stageName,share,src){
  const b=B();let st=b.stages.find(s=>s.name===stageName);if(!st){st={id:uid(),name:stageName,items:[]};b.stages.push(st)}
  const all=new Set(b.stages.flatMap(s=>s.items.map(i=>i.code)));let n=1;
  rows.forEach(r=>{while(all.has('AV-'+n))n++;const code='AV-'+n;all.add(code);st.items.push({id:uid(),src:'AVULSO',code,desc:r.n,un:r.u,qty:round2(r.q),qtyF:'',cost:r.p,base:r.p,manual:false,dif:false,share:share==null?0:share,shareSrc:src||'man'})});
  commit();return st;
}

/* ---------- orçamento de material (lista consolidada) ---------- */
function consolidated(){
  const m=new Map();
  S.calc.list.forEach(g=>g.rows.forEach(r=>{const k=r.n.replace(/ — .*/,'')+'|'+r.u;let x=m.get(k);if(!x){x={n:r.n.replace(/ — .*/,''),u:r.u,q:0,t:0};m.set(k,x)}x.q+=r.q;x.t+=r.q*r.p}));
  return [...m.values()].map(x=>({...x,p:x.q?x.t/x.q:0})).sort((a,b)=>a.n.localeCompare(b.n,'pt-BR'));
}
function cxLista(){
  const L=S.calc.list,tot=L.reduce((a,g)=>a+g.rows.reduce((s,r)=>s+r.q*r.p,0),0),C=consolidated();
  $('#cxbody').innerHTML=!L.length?`<div class="card"><h2>Orçamento de material</h2><p>A lista está vazia. Use <b>Materiais por serviço</b>, calcule cada etapa da obra e toque em <b>➕ Adicionar à lista de materiais</b>. Aqui você vê tudo somado, por serviço e consolidado (quanto comprar de cimento, areia, aço…), e pode exportar para Excel ou lançar no orçamento.</p><button class="btn pri" data-act="cx-sec" data-sec="mat">Ir para as calculadoras</button></div>`:
  `<div class="kpis"><div><small>Serviços calculados</small><b>${L.length}</b></div><div><small>Itens diferentes</small><b>${C.length}</b></div><div><small>Total estimado de materiais</small><b>${money(tot)}</b></div></div>
  <div class="bar"><button class="btn gold" data-act="cx-lorc">📋 Lançar tudo no orçamento aberto</button><button class="btn" data-act="cx-lxls">⬇ Excel (consolidado + por serviço)</button><button class="btn" data-act="cx-lclear">Limpar lista</button></div>
  <div class="card"><h2>Lista de compras consolidada</h2><div class="tw"><table><thead><tr><th>Material</th><th class="r">Quantidade</th><th>Un.</th><th class="r">Preço médio</th><th class="r">Total</th></tr></thead><tbody>${C.map(r=>`<tr><td>${esc(r.n)}</td><td class="r"><b>${fmtQ(r.q)}</b></td><td>${esc(r.u)}</td><td class="r">${fmt(r.p)}</td><td class="r">${fmt(r.t)}</td></tr>`).join('')}</tbody></table></div></div>
  ${L.map((g,i)=>`<details class="card"><summary><b>${esc(g.name)}</b> <span class="mut">${esc(g.desc)} · ${esc(g.uf)} · perda ${fmt(g.loss,0)}% · ${money(g.rows.reduce((s,r)=>s+r.q*r.p,0))}</span> <button class="btn sm" data-act="cx-ldel" data-k="${i}">Remover</button></summary><div class="tw" style="margin-top:8px"><table><tbody>${g.rows.map(r=>`<tr><td>${esc(r.n)}</td><td class="r">${fmtQ(r.q)}</td><td>${esc(r.u)}</td><td class="r">${fmt(r.p)}</td><td class="r">${fmt(r.q*r.p)}</td></tr>`).join('')}</tbody></table></div></details>`).join('')}`;
}
function cxXls(name,groups){
  const H=v=>({v,s:1}),rows=[['Material','Quantidade','Un.','Preço unit.','Total'].map(H)];
  const sheets=[];
  if(groups.length>1){const C=consolidated();C.forEach(r=>rows.push([r.n,{v:r.q},r.u,r.p,r.t]));rows.push(['TOTAL','','','',{v:C.reduce((a,r)=>a+r.t,0),s:3}]);sheets.push({name:'Consolidado',widths:[60,12,8,12,14],rows})}
  const r2=[['Serviço','Material','Quantidade','Un.','Preço unit.','Total'].map(H)];groups.forEach(g=>g.rows.forEach(r=>r2.push([g.name,r.n,{v:r.q},r.u,r.p,r.q*r.p])));
  r2.push(['','','','','TOTAL',{v:groups.reduce((a,g)=>a+g.rows.reduce((s,r)=>s+r.q*r.p,0),0),s:3}]);
  sheets.push({name:'Por serviço',widths:[34,60,12,8,12,14],rows:r2});
  download(name+'.xlsx',buildXLSX(sheets));
}

/* ---------- eventos ---------- */
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;if(!a.startsWith('cx-'))return;
  if(a==='cx-sec'){calcSec=t.dataset.sec;return vCalc()}
  if(a==='cx-pick'){calcSel=t.dataset.cid;S.calc.tools.last=calcSel;save();cxMat();const s=$('.cx-grid section');if(s&&window.innerWidth<900)s.scrollIntoView({behavior:'smooth'});return}
  const c=calcById(calcSel);
  if(a==='cx-reset'){delete S.calc.inputs[c.id];delete S.calc.loss[c.id];save();cxMat()}
  else if(a==='cx-add'){const R=runCalc(c);S.calc.list.push({id:uid(),cid:c.id,name:c.n,desc:cxDesc(c,R),uf:S.calc.uf,loss:R.loss,rows:R.rows.map(({n,u,q,p})=>({n,u,q,p})),at:nowISO()});save();toast(`"${c.n}" adicionado à lista de materiais (${S.calc.list.length} serviço(s)).`);const nb=$('[data-sec="lista"]');if(nb)nb.textContent='📋 Orçamento de material ('+S.calc.list.length+')'}
  else if(a==='cx-orc'){const R=runCalc(c);const st=addAvulsos(R.rows.map(r=>({...r,n:r.n+' ('+c.n+')'})),'Materiais: '+c.n);toast(`${R.rows.length} itens lançados na etapa "${st.name}" do orçamento "${B().name}".`)}
  else if(a==='cx-xls'){const R=runCalc(c);cxXls('materiais-'+fileSafe(c.n),[{name:c.n,rows:R.rows}])}
  else if(a==='cx-lxls')cxXls('orcamento-de-material',S.calc.list);
  else if(a==='cx-lorc'){const C=consolidated();addAvulsos(C.map(r=>({n:r.n,u:r.u,q:r.q,p:round2(r.p)})),'Materiais (lista consolidada)');toast(`${C.length} materiais lançados no orçamento "${B().name}".`)}
  else if(a==='cx-ldel'){e.preventDefault();S.calc.list.splice(+t.dataset.k,1);save();vCalc()}
  else if(a==='cx-lclear'){if(await ask('Limpar toda a lista de materiais?','Limpar')){S.calc.list=[];save();vCalc()}}
  else if(CSEC_ACT[a])CSEC_ACT[a](t,e);
});
const CSEC_ACT={};
function cxStore(el){
  const c=calcById(calcSel),st=(S.calc.inputs[c.id]=S.calc.inputs[c.id]||{}),k=el.dataset.cv||el.dataset.cu,s=(st[k]=st[k]||{});
  if(el.dataset.cu){const f=c.f.find(x=>x.k===k),T=f.t==='len'?LENU:f.t==='area'?AREAU:VOLU,old=s.u||f.u,nv=evalExpr(s.v!=null?s.v:String(f.d));
    if(isFinite(nv)&&T[old]&&T[el.value]){const x=nv*T[old]/T[el.value];s.v=fmtQ6(+x.toPrecision(10)).replace(/\./g,'');const inp=$(`[data-cv="${k}"]`);if(inp)inp.value=s.v}s.u=el.value}
  else s.v=el.type==='checkbox'?el.checked:el.value;
  save();cxRes();
}
document.addEventListener('input',e=>{const el=e.target;
  if(el.id==='cxq'){calcQ=el.value;const p=el.selectionStart;cxMat();const q=$('#cxq');q.focus();q.setSelectionRange(p,p);return}
  if(el.dataset&&el.dataset.cv!=null&&el.tagName==='INPUT'&&el.type!=='checkbox')cxStore(el);
  if(el.id==='cxloss'){const v=evalExpr(el.value);if(isFinite(v)&&v>=0&&v<=100){S.calc.loss[calcSel]=v;save();cxRes()}}
});
document.addEventListener('change',e=>{const el=e.target,d=el.dataset||{};
  if(d.cv!=null&&(el.tagName==='SELECT'||el.type==='checkbox'))return cxStore(el);
  if(d.cu!=null)return cxStore(el);
  if(el.id==='cxuf'){S.calc.uf=el.value;save();return (CSEC[calcSec]||cxMat)()}
  if(d.cp!=null){const v=evalExpr(el.value);if(el.value.trim()===''){delete S.calc.prices[d.cp]}else if(isFinite(v)&&v>=0)S.calc.prices[d.cp]=v;save();cxRes();return}
});
