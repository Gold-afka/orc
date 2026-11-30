/* ===== tela: bases estaduais e municipais ===== */
let EXT={},extCache=null,qsrc='';
function extItems(){return extCache||(extCache=Object.values(EXT).flatMap(b=>b.items))}
const baseInfo=id=>BASES.find(x=>x.id===id)||(EXT[id]&&{id,name:EXT[id].meta.name,uf:EXT[id].meta.uf,region:'',scope:'Tabela adicionada por você',url:'',note:''});
const extLabel=id=>{const m=EXT[id]&&EXT[id].meta;return m?`${id} ${m.uf}${m.comp?' '+m.comp:''} (${REGIME_TXT[m.regime||'']})`:id};
const loadedSources=()=>['PRÓPRIO',...(SINAPI.items.length?['SINAPI']:[]),...Object.keys(EXT),'MODELO'];
async function loadExt(){
  const ids=await kvGet('extlist')||[];
  for(const id of ids){const d=await kvGet('base:'+id);if(d&&d.items)EXT[id]=d}
  extCache=null;
}
let imp=null,ufFilter='';
function vBases(){
  const loaded=Object.keys(EXT),ufs=[...new Set(BASES.map(b=>b.uf))].sort();
  const custom=loaded.filter(id=>!BASES.some(b=>b.id===id)).map(id=>baseInfo(id));
  const row=b=>{const d=EXT[b.id];return `<tr><td><b>${esc(b.name)}</b><br><span class="mut">${esc(b.scope)}</span>${b.note?`<div class="mut note">${esc(b.note)}</div>`:''}</td><td>${esc(b.uf)}</td><td>${b.url?`<a href="${esc(b.url)}" target="_blank" rel="noopener">abrir site ↗</a>`:'<span class="mut">sem link conferido</span>'}</td><td>${d?`<span class="ok">✓ ${d.items.length.toLocaleString('pt-BR')} itens</span><br><span class="mut">${esc(d.meta.comp||'competência não informada')} · ${REGIME_TXT[d.meta.regime||'']}</span>`:'<span class="mut">não importada</span>'}</td><td class="nw"><button class="btn sm pri" data-bx="open" data-id="${esc(b.id)}">${d?'Atualizar':'Importar'}</button>${d?` <button class="btn sm" data-bx="remove" data-id="${esc(b.id)}">Remover</button>`:''}</td></tr>`};
  const table=list=>`<div class="tw"><table class="bases"><thead><tr><th>Base</th><th>UF</th><th>Site</th><th>Situação neste navegador</th><th></th></tr></thead><tbody>${list.map(row).join('')}</tbody></table></div>`;
  $('#view').innerHTML=`<div class="warn"><b>Os preços destas tabelas não vêm dentro do app.</b> Baixe o arquivo no órgão responsável e importe aqui (.xlsx, .csv ou .zip). PDF e Excel antigo (.xls) não são lidos. Algumas bases podem exigir cadastro ou pagamento. Os links levam a páginas encontradas na pesquisa de 29/11/2026; confira sempre a versão vigente.</div>
  <div class="bar"><label class="chk">Mostrar UF <select id="bxuf"><option value="">todas</option>${ufs.map(u=>`<option ${u===ufFilter?'selected':''}>${u}</option>`).join('')}</select></label><span class="mut">${loaded.length} base(s) importada(s)</span><span style="flex:1"></span><button class="btn" data-bx="custom">+ Outra tabela</button></div>
  <div id="bximp"></div>
  ${REGIONS.map(rg=>{const l=BASES.filter(b=>b.region===rg&&(!ufFilter||b.uf===ufFilter));return l.length?`<div class="card"><h2>${rg}</h2>${SINAPI_NOTE[rg]?`<p class="mut">${esc(SINAPI_NOTE[rg])}</p>`:''}${table(l)}</div>`:''}).join('')}
  ${custom.length?`<div class="card"><h2>Suas tabelas</h2>${table(custom)}</div>`:''}`;
  if(imp)drawImport();
}
function openImport(id){
  const info=id?baseInfo(id):null,d=id&&EXT[id];
  imp={id,info,sheets:null,rows:null,si:0,map:null,tipo:'C',comp:d?d.meta.comp:'',regime:d?d.meta.regime:'',bdi:0,mode:d?'merge':'replace',file:'',error:'',busy:'',name:'',uf:'SP'};
  drawImport();$('#bximp').scrollIntoView({block:'start'});
}
function preview(){return extractItems(imp.rows,imp.map,imp.tipo,imp.bdi)}
function drawImport(){
  const box=$('#bximp');if(!box||!imp)return;
  const p=imp,exists=p.id&&EXT[p.id];
  let body='';
  if(p.rows){
    const m=p.map,width=Math.min(40,p.rows.slice(0,200).reduce((a,r)=>Math.max(a,(r||[]).length),0));
    const headRow=m.header>=0?p.rows[m.header]||[]:[];
    const sample=i=>{for(let k=m.header+1;k<Math.min(p.rows.length,m.header+60);k++){const v=(p.rows[k]||[])[i];if(v!=null&&v!=='')return String(v).slice(0,24)}return ''};
    const opts=sel=>`<option value="-1">(não usar)</option>`+Array.from({length:width},(_,i)=>`<option value="${i}" ${i===sel?'selected':''}>${colName(i)}: ${esc(String(headRow[i]==null?'':headRow[i]).slice(0,28)||'sem título')}${sample(i)?' — ex.: '+esc(sample(i)):''}</option>`).join('');
    const col=(k,l)=>`<label>${l}<select data-bm="${k}">${opts(m[k])}</select></label>`;
    const ready=m.header>=0&&m.code>=0&&m.desc>=0&&(m.price>=0||(m.mat>=0&&m.mo>=0));
    const r=ready?preview():null;
    body=`<div class="grid">${p.sheets.length>1?`<label>Aba / arquivo<select id="bxsheet">${p.sheets.map((s,i)=>`<option value="${i}" ${i===p.si?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>`:''}<label>Linha do cabeçalho<input data-bm="header" value="${m.header+1||''}" inputmode="numeric" placeholder="nº da linha"></label>${col('code','Coluna do código *')}${col('desc','Coluna da descrição *')}${col('un','Coluna da unidade')}${col('price','Coluna do custo unitário total *')}${col('mat','Coluna do material (opcional)')}${col('mo','Coluna da mão de obra (opcional)')}</div>
    <div class="grid" style="margin-top:10px"><label>Conteúdo<select data-bo="tipo"><option value="C">Serviços / composições</option><option value="I" ${p.tipo==='I'?'selected':''}>Insumos</option></select></label><label>Competência / versão<input data-bo="comp" value="${esc(p.comp)}" placeholder="MM/AAAA ou nº do boletim"></label><label>Regime<select data-bo="regime"><option value="">Não informado</option><option value="sem" ${p.regime==='sem'?'selected':''}>Sem desoneração</option><option value="com" ${p.regime==='com'?'selected':''}>Com desoneração</option></select></label><label>BDI já embutido nos preços (%)<input data-bo="bdi" value="${p.bdi?fmtQ(p.bdi):'0'}"></label>${exists?`<label>Já há dados desta base<select data-bo="mode"><option value="merge">Juntar (atualiza códigos iguais)</option><option value="replace" ${p.mode==='replace'?'selected':''}>Apagar e substituir tudo</option></select></label>`:''}</div>
    ${r?`<p><b>${r.items.length.toLocaleString('pt-BR')} itens reconhecidos</b> · ${r.split.toLocaleString('pt-BR')} com material e mão de obra separados · ${r.skipped} linhas ignoradas${r.dup?` · ${r.dup} códigos repetidos ignorados`:''}${r.bad?` · <b>${r.bad} em que material + mão de obra não fecha com o total</b> (ficam sem separação)`:''}</p>
    <div class="tw"><table><thead><tr><th>Código</th><th>Descrição</th><th>Un.</th><th class="r">Custo unit.</th><th class="r">M.O. %</th></tr></thead><tbody>${r.items.slice(0,6).map(x=>`<tr><td class="nw">${esc(x.code)}</td><td>${esc(x.desc.slice(0,140))}</td><td>${esc(x.un)}</td><td class="r">${fmt(x.price)}</td><td class="r">${x.share==null?'?':fmt(x.share*100,1)}</td></tr>`).join('')}</tbody></table></div>
    <p class="mut">Compare estes exemplos com o arquivo oficial. Se a tabela traz preços com BDI, informe o percentual para o app não somar BDI duas vezes.</p>`:'<div class="warn">Informe a linha do cabeçalho e as colunas marcadas com *.</div>'}
    <div class="bar"><button class="btn gold" data-bx="apply" ${r&&r.items.length?'':'disabled'}>Gravar esta base</button><button class="btn" data-bx="cancel">Cancelar</button></div>`;
  }
  box.innerHTML=`<div class="card imp"><h2>Importar: ${esc(p.info?p.info.name:'outra tabela')}</h2>
  ${p.id?'':`<div class="grid"><label>Nome curto da tabela *<input data-bo="name" value="${esc(p.name)}" maxlength="14" placeholder="ex.: SABESP"></label><label>UF<select data-bo="uf">${UFS.map(u=>`<option ${u===p.uf?'selected':''}>${u}</option>`).join('')}</select></label></div>`}
  <p><input type="file" id="bxfile" accept=".xlsx,.xlsm,.csv,.txt,.zip,.xls,.pdf">${p.file?` <span class="mut">${esc(p.file)}</span>`:''}</p>
  ${p.busy?`<p><b>${esc(p.busy)}</b></p>`:''}${p.error?`<div class="warn"><b>Não foi possível ler.</b> ${esc(p.error)}</div>`:''}${body}
  ${p.rows?'':'<div class="bar"><button class="btn" data-bx="cancel">Cancelar</button></div>'}</div>`;
}
async function pickSheet(i){
  const p=imp;p.si=i;p.busy='Lendo a aba…';p.rows=null;drawImport();await new Promise(r=>setTimeout(r,40));
  try{const rows=await p.sheets[i].rows();if(imp!==p)return;p.rows=rows;p.map=guessMap(rows);p.error=''}catch(e){p.error=e.message||String(e)}
  p.busy='';drawImport();
}
async function loadBaseFile(file){
  const p=imp;p.file=file.name;p.error='';p.rows=null;p.busy='Lendo o arquivo… não feche a página.';drawImport();await new Promise(r=>setTimeout(r,60));
  try{
    const sheets=await readAny(new Uint8Array(await file.arrayBuffer()),file.name);if(imp!==p)return;
    p.sheets=sheets;
    /* sugere a primeira aba com cabeçalho reconhecível */
    let pick=0;
    for(let i=0;i<Math.min(sheets.length,8);i++){const g=guessMap(await sheets[i].rows());if(g.header>=0&&g.code>=0&&g.desc>=0&&(g.price>=0||g.mat>=0)){pick=i;break}}
    await pickSheet(pick);
  }catch(e){p.busy='';p.error=e.message||String(e);drawImport()}
}
async function applyBase(){
  const p=imp;let id=p.id;
  if(!id){
    id=p.name.trim().toUpperCase().replace(/[|<>"'&]/g,'').replace(/\s+/g,'-');
    if(!id)return toast('Informe um nome curto para a tabela.');
    if(['SINAPI','MODELO','PRÓPRIO','PROPRIO','AVULSO'].includes(id)||BASES.some(b=>b.id===id)||EXT[id])return toast('Este nome já está em uso. Escolha outro.');
  }
  const r=preview();if(!r.items.length)return;
  const old=EXT[id],info=p.info,regime=p.regime||'';
  if(old&&p.mode==='merge'&&old.meta.regime!==regime)return toast('O regime é diferente do que já foi importado. Use o mesmo regime ou escolha "Apagar e substituir tudo".');
  const map=new Map(old&&p.mode==='merge'?old.items.map(i=>[i.code,i]):[]);
  r.items.forEach(x=>map.set(x.code,{src:id,...x}));
  const comps=old&&p.mode==='merge'&&old.meta.comp&&p.comp.trim()&&old.meta.comp!==p.comp.trim()?old.meta.comp+' + '+p.comp.trim():p.comp.trim()||(p.mode==='merge'&&old?old.meta.comp:'');
  const data={meta:{name:info?info.name:id,uf:info?info.uf:p.uf,comp:comps,regime,bdi:p.bdi,file:p.file,when:new Date().toLocaleDateString('pt-BR')},items:[...map.values()]};
  EXT[id]=data;extCache=null;index=null;imp=null;
  await kvSet('base:'+id,data);await kvSet('extlist',Object.keys(EXT));
  vBases();toast(persistOK?`${id}: ${data.items.length} itens. Busque pelo código ou descrição no orçamento.`:'Base disponível só nesta sessão: o navegador não permitiu salvar.');
}
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-bx]');if(!t)return;const a=t.dataset.bx;
  if(a==='open')openImport(t.dataset.id);else if(a==='custom')openImport('');else if(a==='cancel'){imp=null;vBases()}else if(a==='apply'){t.disabled=true;await applyBase();if(imp)drawImport()}
  else if(a==='remove'){const id=t.dataset.id;if(await ask(`Remover a base ${id} deste navegador? Os orçamentos mantêm os itens e preços já lançados.`,'Remover')){delete EXT[id];extCache=null;index=null;if(qsrc===id)qsrc='';if(imp&&imp.id===id)imp=null;await kvSet('base:'+id,null);await kvSet('extlist',Object.keys(EXT));vBases()}}
});
document.addEventListener('change',e=>{
  const el=e.target,d=el.dataset||{};
  if(el.id==='bxuf'){ufFilter=el.value;vBases()}
  else if(el.id==='qsrc'){qsrc=el.value;const q=$('#q');if(q){q.focus();q.dispatchEvent(new Event('input'))}}
  else if(!imp)return;
  else if(el.id==='bxfile'){if(el.files[0])loadBaseFile(el.files[0])}
  else if(el.id==='bxsheet')pickSheet(+el.value);
  else if(d.bm){imp.map[d.bm]=d.bm==='header'?Math.max(-1,Math.min(imp.rows.length-1,(parseInt(el.value,10)||0)-1)):+el.value;drawImport()}
  else if(d.bo){const k=d.bo;if(k==='bdi'){const v=evalExpr(el.value||'0');imp.bdi=v>=0&&v<100?v:0}else imp[k]=el.value;if(k==='tipo'||k==='bdi')drawImport()}
});
