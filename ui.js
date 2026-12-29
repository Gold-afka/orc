/* ===== INTERFACE ===== */
const $=(s,e=document)=>e.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10);
const money=v=>'R$ '+fmt(v);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

/* ---------- predefinições de tributos ---------- */
const tx=(sphere,name,mode,rate,on,base=100,red=0)=>({sphere,name,mode,rate,on,base,red});
const PRESETS={
  s2026:{label:'2026 - sem desoneração',t:()=>[tx('Federal','PIS','dentro',0.65,true),tx('Federal','COFINS','dentro',3,true),tx('Federal','CPRB','dentro',2.7,false),tx('Estadual','ICMS (em regra não entra no BDI)','dentro',0,false),tx('Municipal','ISS','dentro',3,true)]},
  c2026:{label:'2026 - com desoneração (CPRB 2,7%)',t:()=>{const a=PRESETS.s2026.t();a[2].on=true;return a}},
  s2027:{label:'2027 - CBS/IBS, sem desoneração (conferir)',t:()=>[tx('Federal','CBS','fora',11.2,true,100,50),tx('Estadual','IBS estadual','fora',0.05,true,100,50),tx('Municipal','IBS municipal','fora',0.05,true,100,50),tx('Federal','CPRB','dentro',1.8,false),tx('Municipal','ISS','dentro',3,true)]},
  c2027:{label:'2027 - CBS/IBS, com desoneração (CPRB 1,8%)',t:()=>{const a=PRESETS.s2027.t();a[3].on=true;return a}}
};
/* valores médios do TCU (Ac. 2622/2013) para construção de edifícios */
const defBDI=()=>({ac:4,s:0.4,r:1.27,g:0.4,df:1.23,l:7.4});
const defBDI2=()=>({ac:3.45,s:0.24,r:0.85,g:0.24,df:0.85,l:5.11});

const newCompany=()=>({id:uid(),name:'',doc:'',address:'',city:'',phone:'',email:'',site:'',resp:'',crea:'',color:'#17324f',title:'ORÇAMENTO DE OBRA',footer:'',logo:null,hideCode:false,hideSource:false,hideSign:false});
const company=b=>S.companies.find(c=>c.id===(b||B()).companyId)||S.companies[0];
/* converte dados salvos pela versão anterior, sem perder orçamentos */
function migrate(st){
  if(!st.companies||!st.companies.length){
    const o=st.budgets.find(x=>x.id===st.cur)||st.budgets[0]||{},c=newCompany();
    c.name=o.company||'';c.resp=o.author||'';c.crea=o.crea||'';st.companies=[c];
    st.budgets.forEach(b=>{
      if(b.company&&b.company!==c.name){let d=st.companies.find(x=>x.name===b.company);if(!d){d=newCompany();d.name=b.company;d.resp=b.author||'';d.crea=b.crea||'';st.companies.push(d)}b.companyId=d.id}
    });
  }
  st.budgets.forEach(b=>{
    if(!b.companyId)b.companyId=st.companies[0].id;
    ['clientDoc','clientAddr','clientPhone','clientEmail'].forEach(k=>b[k]=b[k]||'');
    if(!b.method)b.method=b.taxes.some(t=>t.on&&t.mode==='fora')?'reforma':'tcu';
    if(!b.workType)b.workType='edif';
    delete b.company;delete b.author;delete b.crea;
  });
  return migrateCalc(migrateClients(st));
}
/* Acórdão TCU 2622/2013: [1º quartil, médio, 3º quartil] */
const TCU={
 edif:{n:'Construção de edifícios',bdi:[20.34,22.12,25],ac:[3,4,5.5],sg:[.8,.8,1],r:[.97,1.27,1.27],df:[.59,1.23,1.39],l:[6.16,7.4,8.96]},
 rod:{n:'Rodovias e ferrovias',bdi:[19.6,20.97,24.23],ac:[3.8,4.01,4.67],sg:[.32,.4,.74],r:[.5,.56,.97],df:[1.02,1.11,1.21],l:[6.64,7.3,8.69]},
 agua:{n:'Redes de água, esgoto e correlatas',bdi:[20.76,24.18,26.44],ac:[3.43,4.93,6.71],sg:[.28,.49,.75],r:[1,1.39,1.74],df:[.94,.99,1.17],l:[6.74,8.04,9.4]},
 ener:{n:'Estações e redes de energia elétrica',bdi:[24,25.84,27.86],ac:[5.29,5.92,7.93],sg:[.25,.51,.56],r:[1,1.48,1.97],df:[1.01,1.07,1.11],l:[8,8.31,9.51]},
 port:{n:'Obras portuárias, marítimas e fluviais',bdi:[22.8,27.48,30.95],ac:[4,5.52,7.85],sg:[.81,1.22,1.99],r:[1.46,2.32,3.16],df:[.94,1.02,1.33],l:[7.14,8.4,10.43]},
 forn:{n:'Mero fornecimento de materiais e equipamentos',bdi:[11.1,14.02,16.8],ac:[1.5,3.45,4.49],sg:[.3,.48,.82],r:[.56,.85,.89],df:[.85,.85,1.11],l:[3.5,5.11,6.22]}
};

function newBudget(prev){
  return {id:uid(),number:'',name:'Nova obra',client:'',clientDoc:'',clientAddr:'',clientPhone:'',clientEmail:'',place:'',companyId:prev?prev.companyId:(S.companies[0]||{}).id,method:prev?prev.method:'tcu',workType:prev?prev.workType:'edif',date:today(),validity:'30 dias',notes:'',
    bdi:prev?{...prev.bdi}:defBDI(),bdi2:prev?{...prev.bdi2}:defBDI2(),taxes:prev?JSON.parse(JSON.stringify(prev.taxes)):PRESETS.s2026.t(),gov:prev?prev.gov:false,bdiManual:null,rounding:'round',
    clientId:null,status:'rasc',archived:false,created:nowISO(),updated:nowISO(),stages:[{id:uid(),name:'Serviços preliminares',items:[]}]};
}

/* ---------- conta na nuvem ----------
   Dentro da plataforma (pasta plataforma/), a página que hospeda o app oferece construorcaNuvem:
   {conta, nome, ler(), gravar(dados, versao)}. Aí "state" vai também para a conta da pessoa, e cada conta
   usa um IndexedDB próprio. Fora da plataforma NUVEM é null e nada muda. */
const NUVEM=(()=>{try{return parent!==window&&parent.construorcaNuvem||null}catch(_){return null}})();
let nuvem={versao:0,pendente:false},nuvemT=null,nuvemOn=false,nuvemPausa=false;
const saved=t=>{$('#saved').textContent=t};
async function nuvemEnviar(){
  if(nuvemPausa)return;if(nuvemOn){clearTimeout(nuvemT);nuvemT=setTimeout(nuvemEnviar,600);return}
  nuvemOn=true;const antes=JSON.stringify(S);let r;
  try{r=await NUVEM.gravar(JSON.parse(antes),nuvem.versao)}catch(_){r={erro:'conexao'}}
  nuvemOn=false;
  if(r.versao){const igual=JSON.stringify(S)===antes;nuvem={versao:r.versao,pendente:!igual};await kvSet('nuvem',nuvem);if(igual)saved('✓ Salvo na sua conta');else save();return}
  if(r.erro==='bloqueado')return saved('⚠ Acesso vencido: renove em Assinatura');
  if(r.erro!=='conflito'){saved('⚠ Sem conexão: salvo só neste aparelho');clearTimeout(nuvemT);nuvemT=setTimeout(nuvemEnviar,15000);return}
  nuvemPausa=true;saved('⚠ Alterado em outro aparelho');
  const ficar=await ask('Estes dados foram alterados em outro aparelho. Qual versão você quer manter?','Manter a desta tela','Usar a do outro aparelho');
  let o;try{o=await NUVEM.ler()}catch(_){o={erro:'conexao'}}
  nuvemPausa=false;
  if(o.erro){clearTimeout(nuvemT);nuvemT=setTimeout(nuvemEnviar,15000);return saved('⚠ Sem conexão: salvo só neste aparelho')}
  nuvem.versao=o.versao;
  if(ficar||!o.dados)return nuvemEnviar();
  nuvem.pendente=false;S=migrate(o.dados);if(!B())S.cur=S.budgets[0].id;index=null;history=[];lastSnap=JSON.stringify(S.budgets);
  await kvSet('state',S);await kvSet('nuvem',nuvem);saved('✓ Salvo na sua conta');render();
}
/* escolhe entre a cópia deste aparelho e a da conta; a do aparelho só vale se ficou algo sem enviar */
async function nuvemAbrir(local){
  const n=await kvGet('nuvem');if(n)nuvem=n;
  let r;try{r=await NUVEM.ler()}catch(_){r={erro:'conexao'}}
  if(r.erro){saved('⚠ Sem conexão: usando a cópia deste aparelho');return local}
  if(local&&nuvem.pendente){setTimeout(nuvemEnviar,500);return local}
  nuvem={versao:r.versao,pendente:false};await kvSet('nuvem',nuvem);
  return r.dados||local;
}

/* ---------- armazenamento (IndexedDB) ---------- */
let idb=null,persistOK=true;
function openDB(){return new Promise(res=>{try{const r=indexedDB.open('orcaobra'+(NUVEM?':'+NUVEM.conta:''),1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(_){res(null)}})}
const kvGet=k=>new Promise(res=>{if(!idb)return res();try{const r=idb.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>res()}catch(_){res()}});
const kvSet=(k,v)=>new Promise(res=>{if(!idb){persistOK=false;return res()}try{const t=idb.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=t.onabort=()=>{persistOK=false;res()}}catch(_){persistOK=false;res()}});

let S={budgets:[],cur:null,own:[],companies:[],clients:[],versions:{},audit:{},trash:[],comments:{}};           /* orçamentos e serviços próprios */
let SINAPI={meta:null,items:[]};
const MODEL=seedAll();
let tab='orc',stageSel=null,history=[],saveT=null,lastSnap='';
const B=()=>S.budgets.find(b=>b.id===S.cur);
const catalog=()=>S.own.concat(SINAPI.items,extItems(),MODEL);
let index=null;
const idx=()=>index||(index=catalog().map(c=>({c,k:norm(c.code+' '+c.desc),code:norm(c.code)})));
const kind=c=>c.tipo||(c.cat==='Insumos'||/^Insumos/.test(c.cat||'')?'I':'C');
let sinMap=null,sinRef=null;
function sinapiMap(){if(sinRef!==SINAPI){sinRef=SINAPI;sinMap=new Map(SINAPI.items.map(i=>[i.code,i]))}return sinMap}
/* linhas SINAPI com preço vindo das abas sintética (composições) e de insumos */
function sinapiLines(code){
  const raw=SINAPI.comp&&SINAPI.comp[code];if(!raw)return null;const m=sinapiMap();
  return raw.map(([t,c,coef,desc,un])=>{const key=t==='I'?'I-'+c:c,p=m.get(key);return {src:'SINAPI',code:key,desc:p?p.desc:desc,un:p?p.un:un,coef,price:p?p.price:0,missing:!p}});
}
function compOf(c){
  if(!c)return null;
  if(c.src==='SINAPI')return sinapiLines(c.code);
  return c.comp&&c.comp.length?c.comp:null;
}
const itemComp=it=>it.comp||compOf(findItem(it.src,it.code));
const subLines=l=>l.src==='SINAPI'?sinapiLines(l.code):null;
const inputsOf=b=>{const mode=b.scope||'all';return explode(b.stages.flatMap(s=>s.items),it=>{const l=itemComp(it);if(l)return l;const c=findItem(it.src,it.code);return c&&kind(c)==='I'?[{src:it.src,code:it.code,desc:it.desc,un:it.un,coef:1,price:it.cost}]:null},subLines,
  it=>l=>isLabor(l)?mode!=='mat':mode!=='mo'&&!it.noMat)};
let keyMap=null,keyIdx=null;
function findItem(src,code){const i=idx();if(keyIdx!==i){keyIdx=i;keyMap=new Map();for(const e of i){const k=e.c.src+'|'+e.c.code;if(!keyMap.has(k))keyMap.set(k,e.c)}}return keyMap.get(src+'|'+code)}
function search(q,src,cat,limit=40,tipo=''){
  const words=norm(q).split(' ').filter(Boolean),out=[],qn=norm(q);
  for(const e of idx()){
    if(src&&e.c.src!==src)continue;if(tipo&&kind(e.c)!==tipo)continue;if(cat&&e.c.cat!==cat)continue;
    if(!words.every(w=>e.k.includes(w)))continue;
    if(e.code===qn)out.unshift(e.c);else out.push(e.c);
    if(out.length>=limit&&!qn.match(/^\d+$/))break;
  }
  return out.slice(0,limit);
}
function save(){
  clearTimeout(saveT);$('#saved').textContent='Salvando…';if(NUVEM)nuvem.pendente=true;
  saveT=setTimeout(async()=>{await kvSet('state',S);if(NUVEM){await kvSet('nuvem',nuvem);clearTimeout(nuvemT);nuvemT=setTimeout(nuvemEnviar,900);return}$('#saved').textContent=persistOK?'✓ Salvo neste navegador':'⚠ Não foi possível salvar aqui: baixe um backup'},350);
}
/* registra alteração para o botão Desfazer */
function commit(prefix){if(JSON.stringify(S.budgets)!==lastSnap){auditDiff(lastSnap,prefix);history.push(lastSnap);if(history.length>60)history.shift();lastSnap=JSON.stringify(S.budgets)}save()}
function undo(){const h=history.pop();if(h==null)return toast('Nada para desfazer');S.budgets=JSON.parse(h);const ids=new Set(S.budgets.map(b=>b.id));S.trash=S.trash.filter(t=>!ids.has(t.b.id));auditDiff(lastSnap,'Desfazer');lastSnap=JSON.stringify(S.budgets);if(!B())S.cur=S.budgets[0].id;save();render()}

function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',4200)}
function modal(html){const m=$('#modal');m.innerHTML='<div>'+html+'</div>';m.style.display='block';return m.firstChild}
const closeModal=()=>{$('#modal').style.display='none';$('#modal').innerHTML=''};
function ask(msg,okLabel='Confirmar',noLabel='Cancelar'){return new Promise(res=>{const m=modal(`<h3>${esc(msg)}</h3><div class="bar"><button class="btn pri" id="ok">${esc(okLabel)}</button><button class="btn" id="no">${esc(noLabel)}</button></div>`);$('#ok',m).onclick=()=>{closeModal();res(true)};$('#no',m).onclick=()=>{closeModal();res(false)}})}

/* ---------- download (funciona no link publicado e no arquivo local) ---------- */
const dlCap=(window.claude&&window.claude.use)?window.claude.use('downloads').catch(()=>null):null;
async function download(filename,data,mime){
  if(window.claude&&window.claude.use){
    const d=await dlCap;
    if(!d)return toast('Este visualizador não permite baixar arquivos. Abra o link no navegador do computador.');
    try{await d.save({filename,data});toast('Arquivo gerado: '+filename)}catch(e){toast(e&&e.code==='declined'?'Download cancelado.':'Não foi possível baixar ('+((e&&e.code)||'erro')+').')}
    return;
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:mime||'application/octet-stream'}));a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
const fileSafe=s=>norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'orcamento';

/* ---------- itens do orçamento ---------- */
function curStage(){const b=B();if(!b.stages.length)b.stages.push({id:uid(),name:'Etapa 1',items:[]});return b.stages.find(s=>s.id===stageSel)||b.stages[b.stages.length-1]}
function addItem(c){
  const st=curStage(),id=uid();
  st.items.push({id,src:c.src,code:c.code,desc:c.desc,un:c.un,qty:0,qtyF:'',cost:c.price,base:c.price,manual:false,dif:false});
  commit();render();
  const el=$(`[data-id="${id}"][data-f="qty"]`);if(el){el.focus();el.select()}
}
const locate=id=>{for(const s of B().stages){const i=s.items.findIndex(x=>x.id===id);if(i>=0)return {s,i,it:s.items[i]}}};
function move(a,i,d){const j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]]}
function baseLabel(b){
  const used=new Set(b.stages.flatMap(s=>s.items.map(i=>i.src))),l=[];
  if(used.has('SINAPI'))l.push(SINAPI.meta?`SINAPI ${SINAPI.meta.uf} ${SINAPI.meta.comp} (${SINAPI.meta.regime==='com'?'com':'sem'} desoneração)`:'SINAPI');
  for(const s of used)if(!['SINAPI','PRÓPRIO','MODELO','AVULSO'].includes(s))l.push(extLabel(s));
  if(used.has('PRÓPRIO'))l.push('composições próprias');if(used.has('MODELO'))l.push('MODELO (estimativo)');
  return l.join(' + ')||'-';
}
function warnings(b,R){
  const w=[],items=b.stages.flatMap(s=>s.items);
  const nm=items.filter(i=>i.src==='MODELO'&&!i.manual).length;
  if(nm)w.push(`${nm} item(ns) com preço MODELO (estimativo, não é SINAPI). Confira ou ajuste antes de enviar o orçamento.`);
  const cprb=b.taxes.some(t=>t.name==='CPRB'&&t.on);
  if(SINAPI.meta&&items.some(i=>i.src==='SINAPI')&&cprb!==(SINAPI.meta.regime==='com'))w.push('Regime incoerente: a CPRB no BDI só deve ser usada com a base SINAPI COM desoneração (e vice-versa).');
  const hasNew=b.method==='reforma';
  for(const id of new Set(items.map(i=>i.src))){const m=EXT[id]&&EXT[id].meta;if(m&&m.regime&&cprb!==(m.regime==='com'))w.push(`Regime incoerente: a base ${id} está ${REGIME_TXT[m.regime]} e a CPRB no BDI está ${cprb?'ativa':'inativa'}. A CPRB só deve ser usada com base com desoneração.`)}
  if(b.date>='2027-01-01'&&!hasNew)w.push('Orçamento datado de 2027: PIS e COFINS são substituídos pela CBS. Revise a aba "BDI e Impostos".');
  if(!hasNew&&b.taxes.some(t=>t.on&&t.mode==='fora'))w.push('Há tributos CBS/IBS ativos, mas o método é o do Acórdão (todos somados em I). Confira a aba "BDI e Impostos".');
  if(hasNew)w.push('Cenário CBS/IBS é provisório: confirme alíquotas e reduções com seu contador. Os custos SINAPI/MODELO podem conter tributos recuperáveis que não são descontados automaticamente.');
  const un=R.unsplit,est=items.filter(i=>i.shareSrc==='est').length;
  if(un)w.push(`${un} item(ns) sem separação entre mão de obra e material${R.mode!=='all'?' ficam com valor ZERO nesta visão':''}. Informe o valor unitário de um deles.`);
  if(est)w.push(`${est} item(ns) com divisão mão de obra/material ESTIMADA (em itálico). Confira.`);
  const z=items.filter(i=>!(i.qty>0)).length;if(z)w.push(`${z} item(ns) sem quantidade.`);
  return w;
}

/* ---------- tela: orçamento ---------- */
let cardOpen=null;
const field=(k,l,v,type='text',cls='')=>`<label class="${cls}">${l}<input data-b="${k}" type="${type}" value="${esc(v)}"></label>`;
function clientCard(b){
  const open=cardOpen==null?!b.client:cardOpen;
  return `<details class="card" id="cli" ${open?'open':''}><summary><b>Cliente e obra</b> <span class="mut" id="cliSum">${esc([b.client||'cliente não informado',b.clientPhone].filter(Boolean).join(' · '))}</span> ${statusTag(b.status)}${b.archived?' <span class="tag">arquivado</span>':''}</summary><div class="grid" style="margin-top:10px">
  ${clientPick(b)}${field('client','Nome do cliente',b.client)}${field('clientAddr','Endereço do cliente',b.clientAddr)}${field('clientPhone','Telefone / WhatsApp (com DDD)',b.clientPhone,'tel')}${field('clientEmail','E-mail do cliente',b.clientEmail,'email')}${field('clientDoc','CPF / CNPJ',b.clientDoc)}
  ${field('name','Nome da obra',b.name)}${field('place','Local da obra',b.place)}${field('number','Nº do orçamento',b.number)}${field('date','Data',b.date,'date')}${field('validity','Validade da proposta',b.validity)}
  <label>Empresa que assina<select data-b="companyId">${S.companies.map(c=>`<option value="${c.id}" ${c.id===b.companyId?'selected':''}>${esc(c.name||'(empresa sem nome)')}</option>`).join('')}</select></label>
  <label class="wide">Observações e condições de pagamento<textarea data-b="notes" rows="2">${esc(b.notes)}</textarea></label></div><p class="mut">Os dados do cliente ficam salvos na aba Clientes e valem para todos os orçamentos dele. ${b.clientId?'<a href="#" data-act="cli-goto">Ver todos os orçamentos deste cliente</a>':''}</p></details>`;
}
const pctCell=r=>`<div class="pbar ${r.cls}"><i style="width:${Math.min(100,r.pct*100).toFixed(1)}%"></i><span>${fmt(r.pct*100,1)}%</span><em title="Classe na curva ABC">${r.cls}</em></div>`;
function topCard(R){
  const l=R.ranked.filter(r=>r.tot>0).slice(0,3);
  return l.length?`<div class="top"><b>Itens mais caros:</b>${l.map(r=>`<span><b>${r.rank}º</b> item ${r.num} · ${esc(r.it.desc.slice(0,46))} · <b>${fmt(r.pct*100,1)}%</b></span>`).join('')}</div>`:'';
}
function abcModal(){
  const R=calcBudget(B());
  const m=modal(`<h3>Curva ABC: do item mais caro ao mais barato</h3><p class="mut">Classe A: itens que formam os primeiros 80% do preço. B: os 15% seguintes. C: o restante.</p><div class="tw" style="max-height:60vh"><table><thead><tr><th>Posição</th><th>Item</th><th>Descrição</th><th class="r">Preço total</th><th class="r">%</th><th class="r">% acum.</th><th>Classe</th></tr></thead><tbody>${R.ranked.map(r=>`<tr><td>${r.rank}º</td><td>${r.num}</td><td>${esc(r.it.desc)}</td><td class="r">${fmt(r.tot)}</td><td class="r">${fmt(r.pct*100)}%</td><td class="r">${fmt(r.acc*100)}%</td><td><b>${r.cls}</b></td></tr>`).join('')||'<tr><td colspan="7">Sem itens.</td></tr>'}</tbody></table></div><br><button class="btn" id="no">Fechar</button>`);
  $('#no',m).onclick=closeModal;
}
function inputsModal(){
  const b=B(),x=inputsOf(b);
  const m=modal(`<h3>Insumos da obra (quantidade × coeficiente)</h3>${x.without.length?`<div class="warn">${x.without.length} item(ns) com quantidade não têm composição e ficam fora desta relação.</div>`:''}<div class="tw" style="max-height:58vh"><table><thead><tr><th>Código</th><th>Insumo</th><th>Un.</th><th class="r">Quantidade</th><th class="r">Preço unit.</th><th class="r">Total</th><th class="r">%</th></tr></thead><tbody>${x.list.map(l=>`<tr><td>${esc(l.code)}</td><td>${esc(l.desc)}</td><td>${esc(l.un)}</td><td class="r">${fmtQ(l.qty)}</td><td class="r">${fmt(l.price)}</td><td class="r">${fmt(l.total)}</td><td class="r">${fmt(x.total?l.total/x.total*100:0,1)}%</td></tr>`).join('')||'<tr><td colspan="7">Lance serviços com composição e informe as quantidades.</td></tr>'}</tbody></table></div><p>Soma dos insumos (sem BDI): <b>${money(x.total)}</b></p><button class="btn" id="no">Fechar</button>`);
  $('#no',m).onclick=closeModal;
}
/* composição de um item do orçamento: ajustes valem só para esta linha */
function itemCompModal(it){
  const src=itemComp(it);
  const lines=(src||[]).map(l=>({...l}));
  const m=modal(`<h3>Composição: ${esc(it.code)} (${esc(it.un)})</h3><p>${esc(it.desc)}</p>${src?'':'<div class="warn">Este item não tem composição cadastrada. Adicione as linhas abaixo.</div>'}<div id="cb"></div><div class="bar" style="margin-top:8px"><button class="btn" id="add">+ Linha</button></div><p>Custo pela composição: <b id="ct"></b> · Custo atual do item: <b>${money(it.cost)}</b></p><p class="mut">Os ajustes valem só para esta linha do orçamento. Em composições SINAPI, a soma pode diferir em centavos do custo publicado.</p><div class="bar"><button class="btn pri" id="ok">Aplicar ao item</button><button class="btn" id="no">Fechar sem alterar</button></div>`);
  const draw=()=>{$('#cb',m).innerHTML=`<div class="tw"><table><thead><tr><th>Código</th><th>Insumo / composição auxiliar</th><th>Un.</th><th>Coeficiente</th><th>Preço unit.</th><th class="r">Parcial</th><th></th></tr></thead><tbody>${lines.map((l,i)=>`<tr><td>${esc(l.code||'-')}</td><td><input data-c="${i}.desc" value="${esc(l.desc)}" style="width:100%;min-width:180px">${l.missing?'<span class="src">sem preço na UF</span>':''}</td><td><input data-c="${i}.un" value="${esc(l.un)}" size="3"></td><td><input data-c="${i}.coef" value="${fmtQ6(l.coef)}" size="9"></td><td><input data-c="${i}.price" value="${fmt(l.price)}" size="8"></td><td class="r">${fmt(l.coef*l.price)}</td><td class="acts"><button data-x="${i}">✕</button></td></tr>`).join('')}</tbody></table></div>`;$('#ct',m).textContent=money(compTotal(lines))};
  draw();
  $('#cb',m).onchange=e=>{const k=e.target.dataset.c;if(!k)return;const [i,f]=k.split('.');if(f==='coef'||f==='price'){const v=evalExpr(e.target.value||'0');if(v>=0){lines[i][f]=v;if(f==='price')lines[i].missing=false}}else lines[i][f]=e.target.value;draw()};
  $('#cb',m).onclick=e=>{if(e.target.dataset.x!=null){lines.splice(+e.target.dataset.x,1);draw()}};
  $('#add',m).onclick=()=>{lines.push({code:'',desc:'Novo insumo',un:'un',coef:1,price:0});draw()};
  $('#no',m).onclick=closeModal;
  $('#ok',m).onclick=async()=>{
    if(!lines.length)return toast('A composição está vazia.');
    const miss=lines.filter(l=>l.missing).length;
    if(miss&&!confirmMiss){confirmMiss=true;return toast(`${miss} linha(s) sem preço contam como zero. Clique de novo para aplicar mesmo assim.`)}
    it.comp=lines;it.cost=compTotal(lines);delete it.share;delete it.shareSrc;it.manual=Math.abs(it.cost-it.base)>0.00001;closeModal();commit();render();
  };
  let confirmMiss=false;
}
function vOrc(){
  const b=B(),R=calcBudget(b),w=warnings(b,R),mode=R.mode,showMo=mode!=='mat',showMat=mode!=='mo';
  const inp=(id,f,v,cls='',extra='')=>`<td class="ed ${cls}"><input data-id="${id}" data-f="${f}" value="${esc(v)}" ${extra}></td>`;
  const ncol=(showMo?2:0)+(showMat?2:0)+(mode==='all'?1:0);
  let rows='';
  R.stages.forEach((G,si)=>{
    rows+=`<tr class="stage"><td>${G.num}</td><td colspan="${4+ncol}"><input data-stage="${G.st.id}" value="${esc(G.st.name)}" aria-label="Nome da etapa"></td><td colspan="2"></td><td class="r nw" data-st="${G.st.id}">${fmt(G.total)}</td><td class="r nw" data-sp="${G.st.id}">${fmt(G.pct*100,1)}%</td><td class="acts"><button data-act="sup" data-s="${si}" title="Subir etapa">↑</button><button data-act="sdn" data-s="${si}" title="Descer etapa">↓</button><button data-act="sdel" data-s="${si}" title="Excluir etapa">✕</button></td></tr>`;
    G.items.forEach(r=>{const it=r.it,id=it.id;
      const split=(f,tf,v,tot,on,label)=>on&&(f!=='mau'||!it.noMat)?inp(id,f,v==null?'':fmt(v),it.shareSrc==='est'?'est':'',`placeholder="?" aria-label="${label}" title="${it.shareSrc==='est'?'Divisão ESTIMADA: confira':label}"`)+`<td class="r nw" data-${tf}="${id}">${v==null?'?':fmt(tot)}</td>`:`<td class="r off" colspan="2">sem material</td>`;
      rows+=`<tr><td class="nw">${r.num}</td><td class="nw">${esc(it.code)}${cmtMark(b,id)}<br><span class="src">${esc(it.src)}</span>${it.src==='SINAPI'&&!it.code.startsWith('I-')?`<button class="ctb" data-act="ct-open" data-code="${esc(it.code)}" title="Caderno técnico SINAPI" aria-label="Caderno técnico do serviço ${esc(it.code)}">📘</button>`:''}</td><td class="ed txt desc"><input data-id="${id}" data-f="desc" value="${esc(it.desc)}">${showMat&&!it.noMat?`<input class="brand" data-id="${id}" data-f="brand" value="${esc(it.brand)}" placeholder="Marca / modelo sugerido (opcional)" aria-label="Marca sugerida">`:''}</td>${inp(id,'un',it.un,'txt','size="3"')}${inp(id,'qty',it.qty?fmtQ(it.qty):'','','inputmode="text" placeholder="0,00" aria-label="Quantidade"')}${showMo?split('mou','mt',r.moU,r.moCost,true,'Mão de obra unitária'):''}${showMat?split('mau','xt',r.matU,r.matCost,true,'Material unitário'):''}${mode==='all'?inp(id,'cost',fmt(it.cost),it.manual?'man':'','aria-label="Custo unitário"'):''}<td class="acts"><button data-act="reset" data-i="${id}" ${it.manual?'':'hidden'} title="Voltar ao preço da base: ${fmt(it.base)}">↺</button><button data-act="dif" data-i="${id}" title="Alternar BDI padrão / diferenciado">${it.dif?'<b>Dif.</b>':'Pad.'}</button></td><td class="r nw" data-u="${id}">${fmt(r.unit)}</td><td class="r nw" data-t="${id}"><b>${fmt(r.tot)}</b></td><td class="pc" data-pc="${id}">${pctCell(r)}</td><td class="acts">${mode==='all'?`<button data-act="nomat" data-i="${id}" class="${it.noMat?'active':''}" title="${it.noMat?'Incluir o material deste item':'Excluir o material deste item (só mão de obra)'}">${it.noMat?'+Mat':'−Mat'}</button>`:''}<button data-act="comp" data-i="${id}" title="Ver / editar composição">☰</button><button data-act="up" data-i="${id}" title="Subir">↑</button><button data-act="dn" data-i="${id}" title="Descer">↓</button><button data-act="dup" data-i="${id}" title="Duplicar">⧉</button><button data-act="del" data-i="${id}" title="Excluir">✕</button></td></tr>`});
    if(!G.items.length)rows+=`<tr><td></td><td colspan="${9+ncol}" class="mut">Etapa vazia. Use a busca acima para lançar serviços.</td></tr>`;
  });
  const cs=curStage();
  const seg=(v,l)=>`<button data-act="scope" data-v="${v}" class="${mode===v?'on':''}" aria-pressed="${mode===v}">${l}</button>`;
  $('#view').innerHTML=`
  <div class="bar b-more"><select id="budSel" aria-label="Orçamento">${budOptions(b)}</select>
    <button class="btn keep" data-act="new">+ Novo</button><button class="btn" data-act="clone">Duplicar</button><button class="btn" data-act="rm">Excluir</button><button class="btn" data-act="abc">% Curva ABC</button><button class="btn" data-act="inputs">Insumos da obra</button><button class="btn" data-act="undo" title="Ctrl+Z">↶ Desfazer</button><button class="btn" data-act="ver-save" title="Guardar uma cópia do orçamento como está agora">💾 Salvar versão</button><button class="btn" data-act="cli-hist" title="Versões e controle de alterações">🕘 Histórico</button><button class="btn" data-act="pr-cmt" title="Comentários internos (não vão para o cliente)">💬 Comentários${openCmts(b.id)?' ('+openCmts(b.id)+')':''}</button><button class="btn" data-act="pr-scen" title="Comparar cenários econômico, intermediário e premium">⚖ Cenários</button>
    <span style="flex:1"></span><button class="btn gold keep" data-act="pdf">Gerar PDF</button><button class="btn send keep" data-act="send">Enviar ao cliente ➤</button><button class="btn keep" data-more aria-expanded="false">Mais opções</button></div>
  <div class="bar b-more"><div class="seg" role="group" aria-label="O que calcular">${seg('all','Mão de obra + Materiais')}${seg('mo','Somente mão de obra')}${seg('mat','Somente materiais (excluir M.O.)')}</div>
    <span style="flex:1"></span><button class="btn" data-act="xmat">⬇ Planilha de materiais</button><button class="btn" data-act="xmo">⬇ Planilha de mão de obra</button><button class="btn" data-act="csv">⬇ Excel completo</button><button class="btn pri keep" data-act="conclude">✔ Concluir e gerar memorial</button><button class="btn keep" data-more aria-expanded="false">Mais opções</button></div>
  ${clientCard(b)}${proposalCard(b)}
  <div id="top">${topCard(R)}</div>
  <div id="warn">${w.length?'<div class="warn">'+w.map(esc).join('<br>')+'</div>':''}</div>
  <div class="bar b-launch"><div class="search"><input id="q" enterkeyhint="done" placeholder="Lançar serviço: digite código ou descrição (ex.: alvenaria bloco 14)" autocomplete="off"><div id="sug"></div></div>
    <label class="chk">buscar em <select id="qsrc"><option value="">todas as bases</option>${loadedSources().map(s=>`<option ${s===qsrc?'selected':''}>${esc(s)}</option>`).join('')}</select></label>
    <label class="chk">na etapa <select id="stSel">${b.stages.map((s,i)=>`<option value="${s.id}" ${s.id===cs.id?'selected':''}>${i+1}. ${esc(s.name)}</option>`).join('')}</select></label>
    <button class="btn" data-act="stage">+ Etapa</button><button class="btn" data-act="free">+ Item avulso</button></div>
  <div class="tw"><table id="sheet" style="min-width:${mode==='all'?1480:1180}px"><thead><tr><th>Item</th><th>Código</th><th style="width:24%">Descrição do serviço / marca sugerida</th><th style="width:48px">Un.</th><th style="width:92px">Quantidade</th>${showMo?'<th style="width:84px">M.O. unit. (custo)</th><th>M.O. total</th>':''}${showMat?'<th style="width:84px">Material unit. (custo)</th><th>Material total</th>':''}${mode==='all'?'<th style="width:90px">Custo unit.</th>':''}<th>BDI</th><th>Preço unit. c/ BDI</th><th>Preço total</th><th style="width:96px" title="Peso do item no preço total">% do total</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="mut">Células amarelas são editáveis e aceitam contas como no Excel: <b>=3,5*2,8-(0,9*2,1)</b> (no celular, use a aba Calculadoras). Valores em <i>itálico</i> têm divisão mão de obra/material <b>estimada</b>. “?” significa não separado: digite um dos valores. Marcas são só sugestões (“ou equivalente”) e não alteram o preço.</p>`;
  totals(R);bindSearch();
}
function totals(R){
  R=R||calcBudget(B());
  $('#totals').style.display=tab==='orc'?'flex':'none';
  $('#totals').innerHTML=`${R.mode!=='mat'?`<div><small>Mão de obra (custo)</small><strong>${money(R.moCost)}</strong></div>`:''}${R.mode!=='mo'?`<div><small>Materiais (custo)</small><strong>${money(R.matCost)}</strong></div>`:''}${R.unsplitCost?`<div><small>Não separado</small><strong>${money(R.unsplitCost)}</strong></div>`:''}<div><small>Custo direto</small><strong>${money(R.direct)}</strong></div><div><small>BDI ${fmt(R.A.used*100)}%</small><strong>${money(R.bdiValue)}</strong></div><div class="big"><small>PREÇO TOTAL</small><strong>${money(R.total)}</strong></div>`;
}
/* recalcula sem redesenhar a tabela (mantém o foco) */
function refresh(){
  const R=calcBudget(B());
  R.stages.forEach(G=>{const e=$(`[data-st="${G.st.id}"]`);if(e)e.textContent=fmt(G.total);
    $(`[data-sp="${G.st.id}"]`).textContent=fmt(G.pct*100,1)+'%';G.items.forEach(r=>{const id=r.it.id;$(`[data-pc="${id}"]`).innerHTML=pctCell(r);$(`[data-u="${id}"]`).textContent=fmt(r.unit);const rb=$(`[data-act="reset"][data-i="${id}"]`);if(rb)rb.hidden=!r.it.manual;
      const put=(a,v)=>{const e=$(`[data-${a}="${id}"]`);if(e)e.textContent=v};put('mt',r.moU==null?'?':fmt(r.moCost));put('xt',r.matU==null?'?':fmt(r.matCost));
      for(const [f,v] of [['mou',r.moU],['mau',r.matU],['cost',r.it.cost]]){const e=$(`[data-id="${id}"][data-f="${f}"]`);if(e&&e!==document.activeElement){e.value=v==null?'':fmt(v);if(f!=='cost')e.parentNode.classList.toggle('est',r.it.shareSrc==='est');else e.parentNode.classList.toggle('man',r.it.manual)}}$(`[data-t="${id}"]`).innerHTML='<b>'+fmt(r.tot)+'</b>'})});
  $('#top').innerHTML=topCard(R);
  const w=warnings(B(),R);$('#warn').innerHTML=w.length?'<div class="warn">'+w.map(esc).join('<br>')+'</div>':'';
  totals(R);
}
function bindSearch(){
  const q=$('#q'),box=$('#sug');let res=[],sel=0;
  const draw=()=>{box.innerHTML=res.map((c,i)=>`<div data-k="${i}" class="${i===sel?'on':''}"><span class="src">${esc(c.src)}</span><span class="nw">${esc(c.code)}</span><span class="d">${esc(c.desc)}</span><span class="nw">${esc(c.un)} · ${fmt(c.price)}</span></div>`).join('')||'<div>Nada encontrado. Cadastre em "Serviços" ou use "+ Item avulso".</div>';box.style.display='block';const o=$('.on',box);if(o)o.scrollIntoView({block:'nearest'})};
  q.oninput=()=>{if(!q.value.trim()){box.style.display='none';res=[];return}res=search(q.value,qsrc);sel=0;draw()};
  q.onkeydown=e=>{if(e.key==='ArrowDown'){sel=Math.min(sel+1,res.length-1);draw();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(sel-1,0);draw();e.preventDefault()}else if(e.key==='Enter'&&res[sel]){e.preventDefault();addItem(res[sel])}else if(e.key==='Escape')box.style.display='none'};
  q.onblur=()=>setTimeout(()=>box.style.display='none',180);
  box.onmousedown=e=>e.preventDefault();
  box.onclick=e=>{const d=e.target.closest('[data-k]');if(d)addItem(res[+d.dataset.k])};
}
function applyCell(el){
  const f=el.dataset.f,L=locate(el.dataset.id);if(!L)return;const it=L.it;
  if(f==='desc'||f==='un'||f==='brand'){it[f]=el.value}
  else if(f==='mou'||f==='mau'){
    const raw=el.value.trim();if(raw==='')return refresh();const v=evalExpr(raw);
    if(!(v>=0)){toast('Valor inválido: '+raw);return vOrc()}
    hydrate(B());const mo=it.share==null?null:round2(it.cost*it.share);
    const cur=mo==null?null:f==='mou'?mo:round2(it.cost-mo);
    if(cur!=null&&Math.abs(cur-v)<0.005)return refresh();
    const other=mo==null?Math.max(0,round2(it.cost-v)):f==='mou'?round2(it.cost-mo):mo;
    const cost=round2(v+other),moNew=f==='mou'?v:other;
    it.cost=cost;it.share=cost>0?moNew/cost:0;it.shareSrc='man';it.manual=true;el.value=fmt(v);commit();return refresh();
  }
  else{
    const raw=el.value.trim();let v=raw===''?0:evalExpr(raw);
    if(!isFinite(v)||v<0){toast('Valor inválido: '+raw);el.value=f==='qty'?(it.qty?fmtQ(it.qty):''):fmt(it.cost);return}
    v=Math.round(v*10000)/10000;
    if(f==='qty'){it.qty=v;it.qtyF=raw.startsWith('=')?raw:'';el.value=v?fmtQ(v):''}
    else{if(Math.abs(v-it.cost)>0.00001){it.cost=v;it.manual=Math.abs(v-it.base)>0.00001}el.value=fmt(it.cost);el.parentNode.classList.toggle('man',it.manual)}
  }
  commit();refresh();
}
function makePDF(b,o){
  const R=calcBudget(b),comps=[];
  if(o.comps&&!o.client){const seen=new Set();R.stages.flatMap(G=>G.items).forEach(r=>{const l=itemComp(r.it),k=r.it.code+(r.it.comp?r.it.id:'');if(l&&!seen.has(k)){seen.add(k);comps.push({code:r.it.code,desc:r.it.desc,un:r.it.un,lines:l,total:compTotal(l)})}})}
  return buildPDF(b,R,{proposal:o.proposal?{showTotal:o.coverTotal!==false,scen:!!b.scenPdf,sections:proposalSections(b,R)}:null,client:o.client,showBDI:o.showBDI,showTax:o.showTax,pct:o.pct,abc:o.abc,comps,inputs:o.inputs&&!o.client?inputsOf(b):null,split:o.split!==false,brands:o.brands!==false,baseLabel:baseLabel(b),company:company(b)});
}
const pdfName=b=>'orcamento-'+fileSafe([b.number,b.client||b.name].filter(Boolean).join(' '))+'.pdf';
const hasItems=b=>b.stages.some(s=>s.items.length);
function pdfModal(){
  const b=B(),w=warnings(b,calcBudget(b)),c=company(b);
  if(!hasItems(b))return toast('Lance ao menos um serviço antes de gerar o PDF.');
  const ck=(id,l,on)=>`<label class="chk"><input type="checkbox" id="${id}" ${on?'checked':''}> ${l}</label>`;
  const m=modal(`<h3>Gerar PDF</h3>${w.length?'<div class="warn">'+w.map(esc).join('<br>')+'</div>':''}
  ${c.name&&c.logo?'':'<p class="mut">Dica: cadastre o nome e o logotipo na aba "Minha empresa".</p>'}
  <label class="chk"><input type="radio" name="v" value="full" checked> Completo (custo, BDI e preço)</label>
  <label class="chk"><input type="radio" name="v" value="cli"> Versão para o cliente (só preços com BDI incluso)</label><hr>
  ${ck('oX','<b>Proposta comercial</b>: capa com logotipo, apresentação, escopo detalhado, condições e aceite',true)}${ck('oV','Mostrar o valor total na capa',true)}
  <p class="mut">Os textos da proposta ficam no cartão "Proposta comercial" da aba Orçamento.${b.scenPdf?' As três opções de cenário entram na proposta.':''}</p><hr>
  ${ck('oS','Colunas de mão de obra e materiais',true)}${ck('oM','Mostrar marcas / modelos sugeridos',true)}${ck('oP','Mostrar a % de cada item',false)}${ck('oA','Anexar curva ABC (itens do mais caro ao mais barato)',false)}
  <p class="mut">As opções abaixo valem só para o PDF completo:</p>
  ${ck('oB','Composição do BDI',true)}${ck('oT','Tributos por esfera',false)}${ck('oC','Anexar composições analíticas',false)}${ck('oI','Anexar relação de insumos',false)}
  <div class="bar" style="margin-top:12px"><button class="btn gold" id="ok">Baixar PDF</button><button class="btn" id="no">Fechar</button></div>`);
  $('#no',m).onclick=closeModal;
  $('#ok',m).onclick=()=>{const on=id=>$('#'+id,m).checked;const data=makePDF(b,{client:$('[name=v]:checked',m).value==='cli',showBDI:on('oB'),showTax:on('oT'),split:on('oS'),brands:on('oM'),pct:on('oP'),abc:on('oA'),comps:on('oC'),inputs:on('oI'),proposal:on('oX'),coverTotal:on('oV')});closeModal();download(pdfName(b),data,'application/pdf')};
}
/* ---------- envio ao cliente ---------- */
function waPhone(v){
  const t=String(v||'').trim(),d=t.replace(/\D/g,'');
  if(t.startsWith('+'))return d.length>=8?d:'';
  const n=d.replace(/^0+/,'');
  if(n.length===10||n.length===11)return '55'+n;
  if((n.length===12||n.length===13)&&n.startsWith('55'))return n;
  return '';
}
function defaultMessage(b){
  const R=calcBudget(b),c=company(b);
  return [`Olá${b.client?', '+b.client:''}!`,'',`Segue o orçamento${b.number?' nº '+b.number:''} referente a: ${b.name}.`,R.mode==='mo'?'Orçamento somente de MÃO DE OBRA (materiais não inclusos).':R.mode==='mat'?'Orçamento somente de MATERIAIS (mão de obra não inclusa).':R.unsplit?'':`Mão de obra: ${money(R.moSale)}\nMateriais: ${money(R.matSale)}`,`Valor total: ${money(R.total)}`,b.validity?`Validade da proposta: ${b.validity}`:'','O PDF com o detalhamento vai em anexo. Fico à disposição para dúvidas.','','Atenciosamente,',[c.resp,c.name,c.phone].filter(Boolean).join('\n')].filter((l,i,a)=>!(l===''&&a[i-1]==='')).join('\n');
}
function sendLinks(phone,email,subject,body){
  const p=waPhone(phone);
  return {wa:'https://wa.me/'+p+'?text='+encodeURIComponent(body),
    gmail:'https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(email.trim())+'&su='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body),phone:p};
}
function sendModal(){
  const b=B();if(!hasItems(b))return toast('Lance ao menos um serviço antes de enviar.');
  const w=warnings(b,calcBudget(b));
  const canFile=!window.claude&&!!navigator.canShare&&navigator.canShare({files:[new File(['x'],'a.pdf',{type:'application/pdf'})]});
  const m=modal(`<h3>Enviar orçamento ao cliente</h3>${w.length?'<div class="warn">'+w.map(esc).join('<br>')+'</div>':''}
  <div class="grid"><label>WhatsApp do cliente (com DDD)<input id="sp" type="tel" value="${esc(b.clientPhone)}" placeholder="(11) 98765-4321"></label><label>E-mail do cliente<input id="se" type="email" value="${esc(b.clientEmail)}"></label><label class="wide">Assunto do e-mail<input id="su" value="${esc(`Orçamento${b.number?' '+b.number:''} - ${b.name}`)}"></label><label class="wide">Mensagem<textarea id="sm" rows="9">${esc(defaultMessage(b))}</textarea></label></div>
  <p id="sinfo" class="mut"></p>
  <p><b>Passo 1:</b> baixe o PDF (versão para o cliente, sem custo e BDI abertos).</p><div class="bar"><button class="btn gold" id="sd">⬇ Baixar PDF</button>${canFile?'<button class="btn pri" id="sf">Compartilhar com o PDF anexado</button>':''}</div>
  <p><b>Passo 2:</b> abra o WhatsApp ou o Gmail e <b>anexe o PDF baixado</b> (o link leva só o texto; o anexo não vai sozinho).</p>
  <div class="bar"><a class="btn wa" id="lw" target="_blank" rel="noopener">Abrir WhatsApp</a><a class="btn gm" id="lg" target="_blank" rel="noopener">Abrir Gmail</a><button class="btn" id="sc">Copiar mensagem</button><button class="btn" id="no">Fechar</button></div>`);
  const pdf=()=>makePDF(b,{client:true});
  const upd=()=>{const L=sendLinks($('#sp',m).value,$('#se',m).value,$('#su',m).value,$('#sm',m).value);$('#lw',m).href=L.wa;$('#lg',m).href=L.gmail;$('#sinfo',m).textContent=L.phone?'WhatsApp: +'+L.phone:'Sem telefone válido: o WhatsApp vai pedir para você escolher o contato.'};
  upd();m.oninput=upd;
  $('#sp',m).onchange=e=>{b.clientPhone=e.target.value;commit();render()};
  $('#se',m).onchange=e=>{b.clientEmail=e.target.value;commit();render()};
  $('#sd',m).onclick=()=>download(pdfName(b),pdf(),'application/pdf');
  if(canFile)$('#sf',m).onclick=async()=>{try{await navigator.share({files:[new File([pdf()],pdfName(b),{type:'application/pdf'})],text:$('#sm',m).value,title:$('#su',m).value})}catch(e){if(e.name!=='AbortError')toast('Este navegador não conseguiu compartilhar. Use os passos 1 e 2.')}};
  $('#sc',m).onclick=async()=>{try{await navigator.clipboard.writeText($('#sm',m).value);toast('Mensagem copiada.')}catch(_){$('#sm',m).select();toast('Selecione e copie o texto (Ctrl+C).')}};
  $('#no',m).onclick=closeModal;
}
function exportCSV(){
  const b=B(),R=calcBudget(b),fn=b.rounding==='trunc'?'ROUNDDOWN':'ROUND',H=v=>({v,s:1});
  const rows=[['Item','Código','Descrição','Marca / modelo sugerido','Un','Quantidade','M.O. unit.','Material unit.','Não separado unit.','Custo unit.','BDI','Preço unit. c/ BDI','M.O. total','Material total','Custo total','Preço total','% do total'].map(H)];
  const totalRow=2+R.stages.length+R.stages.reduce((a,G)=>a+G.items.length,0),stageRows=[];
  const pc=(r,v)=>({f:`IF($P$${totalRow}=0,0,P${r}/$P$${totalRow}*100)`,v});
  let n=1;
  R.stages.forEach(G=>{
    const head=++n,first=n+1,last=n+G.items.length;stageRows.push(head);
    const sum=(col,v)=>({f:G.items.length?`SUM(${col}${first}:${col}${last})`:'0',v,s:3});
    rows.push([G.num,'',{v:G.st.name,s:1},'','','','','','','','','',sum('M',G.items.reduce((a,r)=>a+r.moCost,0)),sum('N',G.items.reduce((a,r)=>a+r.matCost,0)),sum('O',G.direct),sum('P',G.total),pc(head,G.pct*100)]);
    G.items.forEach(r=>{const k=++n,it=r.it,un=r.moU==null;
      const mo=!un&&r.incMo?r.moU:0,mat=!un&&r.incMat?r.matU:0,uns=un&&(r.incMo||r.incMat)&&R.mode==='all'&&!it.noMat?it.cost:0;
      rows.push([r.num,it.code,it.desc,r.incMat?it.brand||'':'',it.un,{v:it.qty},mo,mat,uns,{f:`G${k}+H${k}+I${k}`,v:mo+mat+uns},{v:(it.dif?R.B.used:R.A.used),s:0},{f:`${fn}(J${k}*(1+K${k}),2)`,v:r.unit},{f:`${fn}(F${k}*G${k},2)`,v:r.moCost},{f:`O${k}-M${k}-${fn}(F${k}*I${k},2)`,v:r.matCost},{f:`${fn}(F${k}*J${k},2)`,v:r.cost},{f:`${fn}(F${k}*L${k},2)`,v:r.tot},pc(k,r.pct*100)])});
  });
  const tot=(col,v)=>({f:stageRows.map(r=>col+r).join('+')||'0',v,s:3});
  rows.push(['','',{v:'TOTAL GERAL',s:1},'','','','','','','','','',tot('M',R.moCost),tot('N',R.matCost),tot('O',R.direct),tot('P',R.total),{v:R.total?100:0}]);
  download('orcamento-'+fileSafe(b.name)+'.xlsx',buildXLSX([{name:'Orçamento',widths:[7,13,48,40,6,11,11,12,12,11,8,13,13,13,13,13,9],rows}]));
}
/* planilha separada: só materiais ou só mão de obra (independe da visão na tela; respeita itens "sem material") */
function partSheets(b,part){
  const isMat=part==='mat',R=calcBudget({...b,scope:'all'}),H=v=>({v,s:1}),label=isMat?'Material':'Mão de obra';
  const rows=[[ 'Item','Código','Serviço',isMat?'Marca / modelo sugerido':'Etapa','Un','Quantidade',label+' unit. (custo)',label+' total (custo)',label+' total c/ BDI'].map(H)];
  const pend=[];
  R.stages.forEach(G=>G.items.forEach(r=>{const it=r.it;
    if(isMat&&it.noMat)return;
    if(r.moU==null){pend.push(r.num);return}
    const u=isMat?r.matU:r.moU;if(!(u>0))return;const k=rows.length+1;
    rows.push([r.num,it.code,it.desc,isMat?it.brand||'':G.st.name,it.un,{v:it.qty},u,{f:`ROUND(F${k}*G${k},2)`,v:isMat?r.matCost:r.moCost},isMat?r.matSale:r.moSale]);
  }));
  const last=rows.length,sum=(c,k)=>({f:last>1?`SUM(${c}2:${c}${last})`:'0',v:round2(rows.slice(1).reduce((a,x)=>a+(typeof x[k]==='number'?x[k]:x[k].v),0)),s:3});
  rows.push(['','',{v:'TOTAL',s:1},'','','','',sum('H',7),sum('I',8)]);
  if(pend.length)rows.push(['','',`ATENÇÃO: itens ${pend.join(', ')} não têm separação entre mão de obra e material e não estão nesta planilha.`]);
  if(isMat)rows.push(['','','Marcas são sugestões, ou equivalente. Os preços não são cotação dessas marcas.']);
  const x=inputsOf({...b,scope:isMat?'mat':'mo'});
  const list=[['Código',isMat?'Material / equipamento':'Profissional / serviço de mão de obra',isMat?'Marca / modelo sugerido':'','Un','Quantidade','Preço unit.','Total (custo)'].map(H)];
  x.list.forEach(l=>{const k=list.length+1;list.push([l.code,l.desc,isMat?brandFor(l.desc):'',l.un,{v:Math.round(l.qty*10000)/10000},l.price,{f:`ROUND(E${k}*F${k},2)`,v:l.total}])});
  if(x.without.length)list.push(['',`${x.without.length} item(ns) do orçamento não têm composição e não entram nesta lista. Veja a primeira aba.`]);
  return [{name:isMat?'Materiais por serviço':'Mão de obra por serviço',widths:[7,13,50,isMat?44:22,6,11,16,16,16],rows},{name:isMat?'Lista de compras (insumos)':'Horas por profissional',widths:[13,56,isMat?44:2,6,12,12,14],rows:list}];
}
function exportPart(part){
  const b=B();if(!hasItems(b))return toast('Lance ao menos um serviço.');
  download((part==='mat'?'materiais-':'mao-de-obra-')+fileSafe(b.name)+'.xlsx',buildXLSX(partSheets(b,part)));
}

/* ---------- tela: BDI e impostos ---------- */
function vBDI(){
  const b=B();
  const pf=(o,k,l)=>`<label>${l} (%)<input data-bdi="${o}.${k}" value="${fmt(b[o][k])}"></label>`;
  const form=o=>`<div class="grid">${pf(o,'ac','Administração central')}${pf(o,'s','Seguro')}${pf(o,'r','Risco')}${pf(o,'g','Garantia')}${pf(o,'df','Despesas financeiras')}${pf(o,'l','Lucro')}</div>`;
  $('#view').innerHTML=`<p class="mut">Configuração do orçamento <b>${esc(b.name)}</b>.</p><div class="two"><div>
  <div class="card"><h2>Resultado</h2><div id="bdiRes"></div></div>
  <div class="card"><h2>Método de cálculo</h2><label>Fórmula<select id="method"><option value="tcu" ${b.method!=='reforma'?'selected':''}>Acórdão TCU 2.622/2013 (original)</option><option value="reforma" ${b.method==='reforma'?'selected':''}>Adaptação 2027: CBS/IBS por fora (simulação)</option></select></label></div>
  <div class="card"><h2>BDI padrão</h2>${form('bdi')}<div class="bar" style="margin-top:12px"><label>Tipo de obra<select id="wt">${Object.entries(TCU).filter(([k])=>k!=='forn').map(([k,t])=>`<option value="${k}" ${k===b.workType?'selected':''}>${t.n}</option>`).join('')}</select></label><button class="btn pri" data-act="medians" style="align-self:flex-end">Aplicar valores médios do TCU</button></div>${tcuTable(b.workType)}<p class="mut">O Acórdão avalia seguro e garantia somados; ao aplicar, o app divide o valor entre os dois campos.</p></div>
  <div class="card"><h2>BDI diferenciado (fornecimento de materiais e equipamentos)</h2>${form('bdi2')}<p class="mut">Vale para as linhas marcadas "Dif." no orçamento. Não aplica ISS. Referência do TCU para mero fornecimento: BDI de 11,10% a 16,80% (médio 14,02%).</p></div></div>
  <div><div class="card"><h2>Impostos por esfera</h2>
  <div class="bar"><select id="preset"><option value="">Carregar cenário pronto…</option>${Object.entries(PRESETS).map(([k,p])=>`<option value="${k}">${esc(p.label)}</option>`).join('')}</select><button class="btn" data-act="addtax">+ Tributo</button></div>
  <div class="tw"><table><thead><tr><th>Usar</th><th>Esfera</th><th>Tributo</th>${b.method==='reforma'?'<th>Incidência</th>':''}<th>Alíquota %</th><th title="Parcela do preço sobre a qual o tributo incide">Base %</th><th title="Redução de alíquota">Redução %</th><th></th></tr></thead><tbody>
  ${b.taxes.map((t,i)=>`<tr><td><input type="checkbox" data-tax="${i}.on" ${t.on?'checked':''} aria-label="Usar tributo"></td><td><select data-tax="${i}.sphere">${['Federal','Estadual','Municipal'].map(s=>`<option ${s===t.sphere?'selected':''}>${s}</option>`).join('')}</select></td><td><input data-tax="${i}.name" value="${esc(t.name)}" style="width:150px"></td>${b.method==='reforma'?`<td><select data-tax="${i}.mode"><option value="dentro" ${t.mode==='dentro'?'selected':''}>por dentro</option><option value="fora" ${t.mode==='fora'?'selected':''}>por fora</option></select></td>`:''}${['rate','base','red'].map(k=>`<td><input data-tax="${i}.${k}" value="${fmtQ(t[k]==null?(k==='base'?100:0):t[k])}" style="width:68px" class="r"></td>`).join('')}<td class="acts"><button data-act="deltax" data-i="${i}" title="Excluir">✕</button></td></tr>`).join('')}</tbody></table></div>
  ${b.method==='reforma'?`<label class="chk" style="margin-top:10px"><input type="checkbox" id="gov" ${b.gov?'checked':''}> Cliente é órgão público: aplicar redutor de 44,2% aos tributos "por fora"</label>`:''}
  <p class="mut"><b>ISS:</b> use a alíquota do município da obra; em "Base %" informe a parcela tributável se a lei local permitir deduzir materiais (ex.: 60). <b>ICMS:</b> em regra já está no preço dos materiais. <b>IRPJ e CSLL:</b> o TCU não os admite destacados no BDI de obra pública.</p>
  <div class="warn"><b>2027:</b> PIS e COFINS dão lugar à CBS. O cenário usa 11,2% (referência de 11,3% calculada pelo TCU, Ac. 2933/2026, menos 0,1 ponto), IBS de 0,05% + 0,05% e redução de 50% para construção civil. Em 28/11/2026 a alíquota ainda dependia do Senado. Valide com seu contador.</div></div>
  <div class="card"><h2>Opções de cálculo</h2><div class="grid"><label>Arredondamento dos valores<select id="rounding"><option value="round" ${b.rounding!=='trunc'?'selected':''}>Arredondar em 2 casas</option><option value="trunc" ${b.rounding==='trunc'?'selected':''}>Truncar em 2 casas</option></select></label><label>BDI manual (%) - vazio = calculado<input id="manual" value="${b.bdiManual!=null?fmt(b.bdiManual):''}" placeholder="ex.: 25,00"></label></div></div></div></div>`;
  bdiRes();
}
function tcuTable(k){
  const t=TCU[k],row=(n,a)=>`<tr><td>${n}</td>${a.map(x=>`<td class="r">${fmt(x)}%</td>`).join('')}</tr>`;
  return `<div class="tw"><table><thead><tr><th>${t.n}</th><th class="r">1º quartil</th><th class="r">Médio</th><th class="r">3º quartil</th></tr></thead><tbody>${row('Administração central',t.ac)}${row('Seguro + garantia',t.sg)}${row('Risco',t.r)}${row('Despesas financeiras',t.df)}${row('Lucro',t.l)}${row('<b>BDI total</b>',t.bdi)}</tbody></table></div>`;
}
function memo(b,R){
  const p=b.bdi,d=k=>fmt((+p[k]||0)/100,4),ref=b.method==='reforma';
  let h=`<p><b>${ref?'BDI = [(1+AC+S+R+G) × (1+DF) × (1+L) × (1+por fora)] ÷ (1 − por dentro) − 1':'BDI = [(1+AC+S+R+G) × (1+DF) × (1+L)] ÷ (1 − I) − 1'}</b></p><p class="mut">Memória de cálculo:<br>[(1 + ${d('ac')} + ${d('s')} + ${d('r')} + ${d('g')}) × (1 + ${d('df')}) × (1 + ${d('l')})${ref?` × (1 + ${fmt(R.A.to,5)})`:''}] ÷ (1 − ${fmt(R.A.ti,4)}) − 1 = <b>${fmt(R.A.bdi*100,4)}%</b></p>`;
  if(!ref){const t=TCU[b.workType],v=R.A.used*100,out=v<t.bdi[0]-0.005?'abaixo do 1º quartil':v>t.bdi[2]+0.005?'acima do 3º quartil':'';
    h+=`<div class="${out?'warn':'ok'}">${out?`BDI ${out}`:'BDI dentro da faixa do 1º ao 3º quartil'} para ${t.n.toLowerCase()} (${fmt(t.bdi[0])}% a ${fmt(t.bdi[2])}%).</div>`}
  return h;
}
function bdiRes(){
  const b=B(),R=calcBudget(b);
  $('#bdiRes').innerHTML=`<div class="bignum">${fmt(R.A.used*100)}%</div><div class="mut">${b.bdiManual!=null?'Informado manualmente':'Calculado'} · diferenciado: ${fmt(R.B.used*100)}%</div>${memo(b,R)}
  <table><thead><tr><th>Esfera</th><th>Tributo</th><th class="r">Efetiva</th><th class="r">Estimativa (R$)</th></tr></thead><tbody>${R.taxRows.map(r=>`<tr><td>${esc(r.t.sphere)}</td><td>${esc(r.t.name)}</td><td class="r">${fmt(r.eff*100,3)}%</td><td class="r">${fmt(r.val)}</td></tr>`).join('')||'<tr><td colspan="4">Nenhum tributo ativo</td></tr>'}</tbody></table>${b.bdiManual!=null?'<p class="mut">Com BDI manual, a estimativa de tributos é apenas referencial.</p>':''}<p>Preço total do orçamento: <b>${money(R.total)}</b></p>`;
}

/* ---------- tela: minha empresa ---------- */
function vEmp(){
  const c=company(),f=(k,l,cls='',ph='')=>`<label class="${cls}">${l}<input data-co="${k}" value="${esc(c[k])}" placeholder="${ph}"></label>`;
  const ck=(k,l)=>`<label class="chk"><input type="checkbox" data-co="${k}" ${c[k]?'checked':''}> ${l}</label>`;
  const logoOK=c.logo&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(c.logo.data);
  $('#view').innerHTML=`<div class="bar"><label class="chk">Empresa do orçamento aberto <select id="coSel">${S.companies.map(x=>`<option value="${x.id}" ${x.id===c.id?'selected':''}>${esc(x.name||'(empresa sem nome)')}</option>`).join('')}</select></label><button class="btn" data-act="newco">+ Outra empresa</button><button class="btn" data-act="delco" ${S.companies.length<2?'disabled':''}>Excluir empresa</button></div>
  <div class="two"><div><div class="card"><h2>Logotipo</h2><div class="logobox">${logoOK?`<img src="${c.logo.data}" alt="Logotipo da empresa">`:'<span class="mut">Nenhum logotipo</span>'}</div><div class="bar"><label class="btn" style="color:var(--ink);font-size:13.5px">Anexar logotipo<input type="file" id="logo" accept="image/*" hidden></label>${logoOK?'<button class="btn" data-act="dellogo">Remover</button>':''}</div><p class="mut">PNG, JPG, WEBP ou SVG. Fundo transparente fica branco.</p></div>
  <div class="card"><h2>Personalização do PDF</h2><div class="grid">${f('title','Título do documento','wide')}<label>Cor principal<input type="color" data-co="color" value="${/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#17324f'}" style="height:36px"></label>${f('footer','Texto do rodapé','wide','ex.: Obrigado pela preferência')}</div><br>${ck('hideCode','Ocultar coluna Código')}${ck('hideSource','Ocultar coluna Fonte')}${ck('hideSign','Ocultar linhas de assinatura')}<br><button class="btn gold" data-act="pdf">Gerar PDF para conferir</button></div></div>
  <div><div class="card"><h2>Dados da empresa</h2><div class="grid">${f('name','Nome / razão social','wide')}${f('doc','CNPJ ou CPF')}${f('phone','Telefone')}${f('email','E-mail')}${f('site','Site ou rede social')}${f('address','Endereço','wide')}${f('city','Cidade / UF / CEP','wide')}${f('resp','Responsável técnico')}${f('crea','CREA / CAU')}</div></div></div></div>`;
}
async function loadLogo(file){
  try{
    const url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)});
    const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
    const iw=img.naturalWidth||600,ih=img.naturalHeight||300,k=Math.min(1,700/iw,350/ih),w=Math.max(1,Math.round(iw*k)),h=Math.max(1,Math.round(ih*k));
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);
    company().logo={data:cv.toDataURL('image/jpeg',0.92),w,h};save();vEmp();toast('Logotipo anexado.');
  }catch(_){toast('Não foi possível ler essa imagem. Tente PNG ou JPG.')}
}

/* ---------- tela: serviços ---------- */
let fq='',fsrc='',fcat='',ftipo='';
function viewComp(c){
  const l=compOf(c);if(!l)return toast('Sem composição para este item.');
  const m=modal(`<h3>Composição ${esc(c.code)} · ${esc(c.src)}</h3><p>${esc(c.desc)} (${esc(c.un)})</p><div class="tw" style="max-height:60vh"><table><thead><tr><th>Código</th><th>Insumo / composição auxiliar</th><th>Un.</th><th class="r">Coeficiente</th><th class="r">Preço unit.</th><th class="r">Parcial</th></tr></thead><tbody>${l.map(x=>`<tr><td>${esc(x.code||'-')}</td><td>${esc(x.desc)}${x.missing?' <span class="src">sem preço na UF</span>':''}</td><td>${esc(x.un)}</td><td class="r">${fmtQ6(x.coef)}</td><td class="r">${fmt(x.price)}</td><td class="r">${fmt(x.coef*x.price)}</td></tr>`).join('')}</tbody></table></div><p>Soma: <b>${money(compTotal(l))}</b> · Preço na base: <b>${money(c.price)}</b></p>${ctHas(c)?ctBtn(c.code,'📘 Caderno técnico')+' ':''}<button class="btn" id="no">Fechar</button>`);
  $('#no',m).onclick=closeModal;
}
function vServ(){
  const cats=[...new Set(catalog().filter(c=>!fsrc||c.src===fsrc).map(c=>c.cat).filter(Boolean))].sort();
  $('#view').innerHTML=`<div class="bar"><input id="fq" placeholder="Buscar código ou descrição" value="${esc(fq)}" style="flex:1 1 240px"><select id="ftipo"><option value="">Composições e insumos</option><option value="C" ${ftipo==='C'?'selected':''}>Só composições / serviços</option><option value="I" ${ftipo==='I'?'selected':''}>Só insumos</option></select><select id="fsrc"><option value="">Todas as fontes</option>${loadedSources().map(s=>`<option ${s===fsrc?'selected':''}>${esc(s)}</option>`).join('')}</select><select id="fcat" style="max-width:280px"><option value="">Todas as categorias</option>${cats.map(c=>`<option ${c===fcat?'selected':''}>${esc(c)}</option>`).join('')}</select><button class="btn pri" data-act="newsvc">+ Novo serviço / composição</button><button class="btn" data-act="newins">+ Novo insumo</button></div><div id="list"></div>`;
  list();
}
let shown=[];
function list(){
  shown=search(fq,fsrc,fcat,200,ftipo);
  $('#list').innerHTML=`<div class="tw"><table><thead><tr><th>Fonte</th><th>Código</th><th>Descrição</th><th>Categoria</th><th>Un.</th><th class="r">Custo unit.</th><th></th></tr></thead><tbody>${shown.map((c,i)=>`<tr><td><span class="src">${esc(c.src)}</span><br><span class="mut">${kind(c)==='I'?'insumo':'serviço'}</span></td><td class="nw">${esc(c.code)}</td><td>${esc(c.desc)}</td><td class="mut">${esc(c.cat)}</td><td>${esc(c.un)}</td><td class="r">${fmt(c.price)}</td><td class="nw">${compOf(c)?`<button class="btn sm" data-act="seecomp" data-k="${i}">☰ Composição</button> `:''}${ctHas(c)?ctBtn(c.code)+' ':''}<button class="btn sm pri" data-act="use" data-k="${i}">+ Orçamento</button> <button class="btn sm" data-act="editsvc" data-k="${i}">${c.src==='PRÓPRIO'?'Editar':'Copiar e editar'}</button>${c.src==='PRÓPRIO'?` <button class="btn sm" data-act="delsvc" data-k="${i}">Excluir</button>`:''}</td></tr>`).join('')}</tbody></table></div><p class="mut">Mostrando ${shown.length}${shown.length===200?' (refine a busca para ver outros)':''} de ${catalog().length} serviços e insumos.</p>`;
}
function nextCode(){let n=1;while(S.own.some(o=>o.code==='P-'+String(n).padStart(4,'0')))n++;return 'P-'+String(n).padStart(4,'0')}
function svcModal(src,tipo){
  const editing=src&&src.src==='PRÓPRIO';
  tipo=tipo||(src?kind(src):'C');
  const d=editing?JSON.parse(JSON.stringify(src)):{src:'PRÓPRIO',tipo,comp:src&&compOf(src)?JSON.parse(JSON.stringify(compOf(src))):[],code:nextCode(),desc:src?src.desc:'',un:src?src.un:'m2',cat:src?src.cat:'Meus serviços',price:src?src.price:0};
  d.comp=d.comp||[];
  const m=modal(`<h3>${editing?'Editar':'Novo'} ${tipo==='I'?'insumo':'serviço / composição'}</h3><div class="grid"><label>Código<input id="sc" value="${esc(d.code)}"></label><label>Unidade<input id="su" value="${esc(d.un)}"></label><label>Categoria<input id="sg" value="${esc(d.cat)}"></label><label class="wide">Descrição<textarea id="sd" rows="2">${esc(d.desc)}</textarea></label><label>Custo unitário sem BDI (R$)<input id="sp" value="${fmt(d.price)}"></label></div>
  <div id="compArea" ${tipo==='I'?'hidden':''}><h4>Composição (opcional): quando preenchida, calcula o custo unitário</h4><div id="comp"></div><div class="bar"><input id="cq" list="cl" placeholder="Buscar insumo no catálogo" style="flex:1"><datalist id="cl"></datalist><button class="btn" id="cadd">+ Linha</button></div></div>
  <div class="bar"><button class="btn pri" id="ok">Salvar serviço</button><button class="btn" id="no">Cancelar</button></div>`);
  const total=()=>round2(d.comp.reduce((a,l)=>a+(+l.coef||0)*(+l.price||0),0));
  const sync=()=>{$('#sp',m).readOnly=d.comp.length>0;if(d.comp.length)$('#sp',m).value=fmt(total())};
  const draw=()=>{$('#comp',m).innerHTML=d.comp.length?`<div class="tw"><table><thead><tr><th>Insumo / mão de obra</th><th>Un.</th><th>Coeficiente</th><th>Preço unit.</th><th class="r">Parcial</th><th></th></tr></thead><tbody>${d.comp.map((l,i)=>`<tr><td><input data-c="${i}.desc" value="${esc(l.desc)}" style="width:100%;min-width:200px"></td><td><input data-c="${i}.un" value="${esc(l.un)}" size="3"></td><td><input data-c="${i}.coef" value="${fmtQ(l.coef)}" size="7"></td><td><input data-c="${i}.price" value="${fmt(l.price)}" size="8"></td><td class="r" data-p="${i}">${fmt(l.coef*l.price)}</td><td class="acts"><button data-x="${i}">✕</button></td></tr>`).join('')}</tbody></table></div><br>`:'';sync()};
  draw();
  $('#comp',m).onchange=e=>{const k=e.target.dataset.c;if(!k)return;const [i,f]=k.split('.');if(f==='coef'||f==='price'){const v=evalExpr(e.target.value);d.comp[i][f]=v>=0?v:0}else d.comp[i][f]=e.target.value;draw()};
  $('#comp',m).onclick=e=>{if(e.target.dataset.x!=null){d.comp.splice(+e.target.dataset.x,1);draw()}};
  let opts=[];
  $('#cq',m).oninput=e=>{const hit=opts.find(c=>c.code+' | '+c.desc===e.target.value);if(hit){d.comp.push({src:hit.src,desc:hit.desc,un:hit.un,coef:1,price:hit.price,code:hit.code});e.target.value='';draw();return}opts=search(e.target.value,'','',25);$('#cl',m).innerHTML=opts.map(c=>`<option value="${esc(c.code+' | '+c.desc)}">`).join('')};
  $('#cadd',m).onclick=()=>{d.comp.push({desc:'',un:'un',coef:1,price:0});draw()};
  $('#no',m).onclick=closeModal;
  $('#ok',m).onclick=()=>{
    d.code=$('#sc',m).value.trim();d.desc=$('#sd',m).value.trim();d.un=$('#su',m).value.trim();d.cat=$('#sg',m).value.trim();
    d.price=d.comp.length?total():evalExpr($('#sp',m).value);
    if(!d.code||!d.desc||!(d.price>=0))return toast('Preencha código, descrição e um custo válido.');
    if(S.own.some(o=>o.code===d.code&&!(editing&&o.code===src.code)))return toast('Já existe um serviço próprio com este código.');
    if(editing)S.own[S.own.findIndex(o=>o.code===src.code)]=d;else S.own.unshift(d);
    index=null;closeModal();save();render();toast('Serviço salvo. Use "Atualizar preços" na aba Base e backup para levá-lo a orçamentos existentes.');
  };
}

/* ---------- tela: base SINAPI e backup ---------- */
let pending=null;
function vBase(){
  const m=SINAPI.meta;
  $('#view').innerHTML=`<div class="two"><div>
  <div class="card"><h2>Base SINAPI carregada</h2>${m?`<p><b>${esc(m.uf)} · ${esc(m.comp||'competência não informada')} · ${m.regime==='com'?'com':'sem'} desoneração</b><br>${SINAPI.items.length.toLocaleString('pt-BR')} registros · ${SINAPI.comp?Object.keys(SINAPI.comp).length.toLocaleString('pt-BR')+' composições analíticas':'sem composições analíticas (reimporte para incluí-las)'} · arquivo ${esc(m.file)} · importado em ${esc(m.when)}</p>`:`<div class="warn"><b>Nenhuma tabela SINAPI importada.</b> O app traz ${MODEL.length} serviços MODELO com preços estimativos, apenas para começar. Para orçar com SINAPI, importe o arquivo oficial ao lado.</div>`}</div>
  ${ctCard()}
  <div class="card"><h2>Atualizar preços do orçamento aberto</h2><p class="mut">Aplica os preços das bases atuais aos itens de <b>${esc(B().name)}</b> com mesmo código e fonte. Preços ajustados à mão são mantidos.</p><button class="btn pri" data-act="reprice">Atualizar preços</button></div>
  <div class="card"><h2>Backup</h2><p class="mut">${NUVEM?'Seus orçamentos ficam salvos na sua conta. Para trazer os de outro ConstruOrça, baixe o backup lá e restaure aqui.':'Seus dados ficam somente neste navegador. Baixe um backup com frequência, e para levar a outro computador.'} A tabela SINAPI e as bases estaduais não entram no backup: reimporte os arquivos delas.</p><div class="bar"><button class="btn" data-act="backup">Baixar backup</button><label class="btn" style="color:var(--ink);font-size:13.5px">Restaurar backup<input type="file" id="restore" accept=".json" hidden></label></div></div></div>
  <div><div class="card"><h2>Importar ou atualizar a tabela SINAPI</h2>
  <ol><li>No site da CAIXA, abra os downloads do SINAPI (<a href="https://www.caixa.gov.br/sinapi" target="_blank" rel="noopener">caixa.gov.br/sinapi</a>) e baixe o pacote mensal em formato <b>XLSX</b>.</li><li>Escolha abaixo o estado e o regime.</li><li>Selecione o arquivo: o <b>.zip</b> inteiro ou a planilha <b>SINAPI_Referência</b> (.xlsx).</li></ol>
  <div class="grid"><label>Estado (UF)<select id="uf">${UFS.map(u=>`<option ${u===(m?m.uf:'SP')?'selected':''}>${u}</option>`).join('')}</select></label><label>Regime<select id="reg"><option value="sem">Sem desoneração (CSD / ISD)</option><option value="com" ${m&&m.regime==='com'?'selected':''}>Com desoneração (CCD / ICD)</option></select></label></div>
  <label class="chk" style="margin:10px 0"><input type="checkbox" id="ins" checked> Importar os insumos</label><label class="chk" style="margin:0 0 10px"><input type="checkbox" id="anl" checked> Importar as composições analíticas (aba "Analítico")</label>
  <input type="file" id="sfile" accept=".zip,.xlsx,.csv,.txt">
  <p class="mut">Também aceita CSV ou XLSX simples com colunas <b>Código, Descrição, Unidade, Preço</b>. A importação substitui a base SINAPI anterior; seus serviços próprios e orçamentos não mudam. A leitura de um arquivo grande pode levar alguns minutos em máquinas lentas.</p><div id="imp"></div></div></div></div>`;
  ctDraw();
}
async function importFile(file){
  const box=$('#imp'),uf=$('#uf').value,regime=$('#reg').value,ins=$('#ins').checked,anl=$('#anl').checked;
  box.innerHTML='<p><b>Lendo o arquivo…</b> não feche a página.</p>';await new Promise(r=>setTimeout(r,60));
  try{
    const r=await readSinapi(new Uint8Array(await file.arrayBuffer()),file.name,uf,regime,ins,anl);
    const items=[],seen=new Set();
    for(const x of r.items){const k=x.tipo+x.code;if(seen.has(k))continue;seen.add(k);items.push({src:'SINAPI',code:x.tipo==='I'?'I-'+x.code:x.code,tipo:x.tipo,desc:x.desc,un:x.un,price:x.price,cat:x.tipo==='I'?'Insumos':(x.cat||'Composições')})}
    const old=new Map(SINAPI.items.map(i=>[i.code,i.price]));let nw=0,ch=0;
    items.forEach(i=>{if(!old.has(i.code))nw++;else{if(Math.abs(old.get(i.code)-i.price)>0.001)ch++;old.delete(i.code)}});
    pending={items,comp:r.comp_||null,meta:{uf,regime,comp:r.comp,file:file.name,when:new Date().toLocaleDateString('pt-BR')}};
    box.innerHTML=`<div class="card"><b>Confira antes de aplicar</b><br>${r.log.map(esc).join('<br>')}<p>${SINAPI.meta?`Comparado com a base atual: ${nw} novos, ${ch} com preço alterado, ${old.size} que deixam de existir.`:`${items.length} registros prontos.`}</p><p class="mut">Exemplo: ${esc(items[0].code)} · ${esc(items[0].desc.slice(0,110))} · ${esc(items[0].un)} · R$ ${fmt(items[0].price)}. Compare com o relatório oficial.</p><label>Competência (mês/ano)<input id="comp" value="${esc(r.comp)}" placeholder="MM/AAAA"></label><br><button class="btn gold" data-act="apply">Aplicar esta tabela</button></div>`;
  }catch(e){box.innerHTML=`<div class="warn"><b>Não foi possível importar.</b> ${esc(e.message||e)}</div>`}
}
function reprice(){
  let n=0,miss=0;
  B().stages.forEach(s=>s.items.forEach(it=>{
    if(it.src==='AVULSO')return;const c=findItem(it.src,it.code);if(!c){miss++;return}
    if(it.shareSrc!=='man'){delete it.share;delete it.shareSrc}
    if(Math.abs(c.price-it.base)>0.00001){n++;it.base=c.price;if(!it.manual){it.cost=c.price;it.desc=c.desc;it.un=c.un}else it.manual=Math.abs(it.cost-c.price)>0.00001}
  }));
  commit();toast(`${n} item(ns) com preço atualizado${miss?`; ${miss} não encontrado(s) na base atual`:''}.`);
}

/* ---------- eventos ---------- */
function render(){
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  ({cli:vCli,bases:vBases,proj:vProj,memo:vMemo,orc:vOrc,emp:vEmp,bdi:vBDI,serv:vServ,base:vBase,calc:vCalc,diar:vDiario})[tab]();totals();
}
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-tab],[data-act]');if(!t)return;
  if(t.dataset.tab){tab=t.dataset.tab;return render()}
  const a=t.dataset.act,b=B(),L=t.dataset.i&&a!=='deltax'?locate(t.dataset.i):null,si=+t.dataset.s,k=+t.dataset.k;
  const done=()=>{commit();render()};
  if(a==='new'){const n=newBudget(b);S.budgets.push(n);S.cur=n.id;stageSel=null;cardOpen=true;done();$('[data-b=client]').focus()}
  else if(a==='clone'){const n=JSON.parse(JSON.stringify(b));Object.assign(n,{id:uid(),name:(b.name||'')+' (cópia)',status:'rasc',archived:false,created:nowISO(),updated:nowISO()});createdNote.set(n.id,`Criado como cópia de "${b.name}"`);S.budgets.push(n);S.cur=n.id;done()}
  else if(a==='rm')await toTrash(b.id);
  else if(a==='abc')abcModal();else if(a==='scope'){b.scope=t.dataset.v;done()}else if(L&&a==='nomat'){L.it.noMat=!L.it.noMat;done()}
  else if(a==='xmat')exportPart('mat');else if(a==='xmo')exportPart('mo');else if(a==='conclude')conclude();else if(a==='ai')aiModal();else if(a==='inputs')inputsModal();else if(a==='send')sendModal();else if(L&&a==='comp')itemCompModal(L.it);else if(a==='undo')undo();else if(a==='pdf')pdfModal();else if(a==='csv')exportCSV();
  else if(a==='stage'){const s={id:uid(),name:'Nova etapa',items:[]};b.stages.push(s);stageSel=s.id;done();const el=$(`[data-stage="${s.id}"]`);el.focus();el.select()}
  else if(a==='free'){let n=1;const all=b.stages.flatMap(s=>s.items.map(i=>i.code));while(all.includes('AV-'+n))n++;addItem({src:'AVULSO',code:'AV-'+n,desc:'Descreva o serviço',un:'un',price:0})}
  else if(a==='sup'){move(b.stages,si,-1);done()}else if(a==='sdn'){move(b.stages,si,1);done()}
  else if(a==='sdel'){if(!b.stages[si].items.length||await ask(`Excluir a etapa "${b.stages[si].name}" e seus itens?`,'Excluir')){b.stages.splice(si,1);done()}}
  else if(L&&a==='up'){move(L.s.items,L.i,-1);done()}else if(L&&a==='dn'){move(L.s.items,L.i,1);done()}
  else if(L&&a==='dup'){L.s.items.splice(L.i+1,0,{...JSON.parse(JSON.stringify(L.it)),id:uid()});done()}
  else if(L&&a==='del'){L.s.items.splice(L.i,1);done()}
  else if(L&&a==='reset'){L.it.cost=L.it.base;L.it.manual=false;delete L.it.comp;delete L.it.share;delete L.it.shareSrc;done()}
  else if(L&&a==='dif'){L.it.dif=!L.it.dif;done()}
  else if(a==='medians'){const t=TCU[b.workType];b.bdi={ac:t.ac[1],s:t.sg[1]/2,r:t.r[1],g:t.sg[1]/2,df:t.df[1],l:t.l[1]};b.bdiManual=null;done();toast('Valores médios do TCU aplicados. Confira também os tributos.')}
  else if(a==='addtax'){b.taxes.push(tx('Municipal','Novo tributo','dentro',0,true));done()}
  else if(a==='deltax'){b.taxes.splice(+t.dataset.i,1);done()}
  else if(a==='newco'){const c=newCompany();S.companies.push(c);b.companyId=c.id;done()}
  else if(a==='delco'){const c=company();if(S.companies.length>1&&await ask(`Excluir a empresa "${c.name||'sem nome'}"?`,'Excluir')){S.companies=S.companies.filter(x=>x.id!==c.id);S.budgets.forEach(x=>{if(x.companyId===c.id)x.companyId=S.companies[0].id});history=[];lastSnap=JSON.stringify(S.budgets);save();render()}}
  else if(a==='dellogo'){company().logo=null;save();vEmp()}
  else if(a==='newins')svcModal(null,'I');else if(a==='seecomp')viewComp(shown[k]);
  else if(a==='newsvc')svcModal();else if(a==='editsvc')svcModal(shown[k]);
  else if(a==='delsvc'){const c=shown[k];if(await ask(`Excluir o serviço ${c.code}?`,'Excluir')){S.own=S.own.filter(o=>o.code!==c.code);index=null;save();render()}}
  else if(a==='use'){const c=shown[k],st=curStage();st.items.push({id:uid(),src:c.src,code:c.code,desc:c.desc,un:c.un,qty:0,qtyF:'',cost:c.price,base:c.price,manual:false,dif:false});commit();toast(`Adicionado à etapa "${st.name}". Informe a quantidade no orçamento.`)}
  else if(a==='reprice')reprice();
  else if(a==='apply'&&pending){pending.meta.comp=$('#comp').value.trim();SINAPI=pending;pending=null;index=null;await kvSet('sinapi',SINAPI);render();toast(persistOK?'Tabela SINAPI aplicada. Use "Atualizar preços" para revisar o orçamento aberto.':'Tabela aplicada só nesta sessão: o navegador não permitiu salvá-la.')}
  else if(a==='backup')download('backup-construorca-'+today()+'.json',JSON.stringify({app:'orcaobra',v:1,state:S}),'application/json');
});
document.addEventListener('change',async e=>{
  const el=e.target,d=el.dataset,b=B();
  if(d.f)return applyCell(el);
  if(d.b){b[d.b]=el.value;commit();
    $('#cliSum').textContent=[b.client||'cliente não informado',b.clientPhone].filter(Boolean).join(' · ');
    if(d.b==='name'){const o=$(`#budSel option[value="${b.id}"]`);if(o)o.textContent=b.name||'Sem nome'}
    return refresh()}
  if(d.co){const c=company();c[d.co]=el.type==='checkbox'?el.checked:el.value;save();if(d.co==='name'){const o=$(`#coSel option[value="${c.id}"]`);if(o)o.textContent=c.name||'(empresa sem nome)'}return}
  if(el.id==='coSel'){b.companyId=el.value;commit();return vEmp()}
  if(el.id==='logo'){if(el.files[0])await loadLogo(el.files[0]);el.value='';return}
  if(d.stage){b.stages.find(s=>s.id===d.stage).name=el.value;commit();const o=$(`#stSel option[value="${d.stage}"]`);if(o)o.textContent=(b.stages.findIndex(s=>s.id===d.stage)+1)+'. '+el.value}
  else if(el.id==='budSel'){S.cur=el.value;stageSel=null;save();render()}
  else if(el.id==='stSel')stageSel=el.value;
  else if(d.bdi){const [o,k]=d.bdi.split('.'),v=evalExpr(el.value||'0');if(v>=0)b[o][k]=v;el.value=fmt(b[o][k]);commit();bdiRes()}
  else if(d.tax){const [i,k]=d.tax.split('.'),t=b.taxes[+i];if(k==='on')t.on=el.checked;else if(['rate','base','red'].includes(k)){const v=evalExpr(el.value||'0');if(v>=0&&v<=100)t[k]=v;else toast('Informe um percentual entre 0 e 100.');el.value=fmtQ(t[k])}else t[k]=el.value;commit();bdiRes()}
  else if(el.id==='preset'&&el.value){const k=el.value;if(await ask('Substituir a lista de tributos pelo cenário escolhido?')){b.taxes=PRESETS[k].t();b.method=k.endsWith('2027')?'reforma':'tcu';commit()}render()}
  else if(el.id==='method'){b.method=el.value;commit();vBDI()}
  else if(el.id==='wt'){b.workType=el.value;commit();vBDI()}
  else if(el.id==='gov'){b.gov=el.checked;commit();bdiRes()}
  else if(el.id==='rounding'){b.rounding=el.value;commit();bdiRes()}
  else if(el.id==='manual'){const v=evalExpr(el.value);b.bdiManual=el.value.trim()&&v>=0?v:null;el.value=b.bdiManual!=null?fmt(v):'';commit();bdiRes()}
  else if(el.id==='ftipo'){ftipo=el.value;list()}
  else if(el.id==='fsrc'){fsrc=el.value;fcat='';vServ()}else if(el.id==='fcat'){fcat=el.value;list()}
  else if(el.id==='sfile'&&el.files[0]){await importFile(el.files[0]);el.value=''}
  else if(el.id==='restore'&&el.files[0]){
    try{const j=JSON.parse(await el.files[0].text()),s=j.state;if(j.app!=='orcaobra'||!s||!Array.isArray(s.budgets)||!s.budgets.length||!Array.isArray(s.own))throw 0;
      if(await ask('Restaurar o backup? Os orçamentos, clientes, versões e serviços próprios atuais serão substituídos.','Restaurar')){S=migrate(s);if(!B())S.cur=S.budgets[0].id;index=null;history=[];lastSnap=JSON.stringify(S.budgets);save();render();toast('Backup restaurado.')}}
    catch(_){toast('Arquivo de backup inválido.')}el.value='';
  }
});
document.addEventListener('toggle',e=>{if(e.target.id==='cli')cardOpen=e.target.open},true);
document.addEventListener('input',e=>{if(e.target.id==='fq'){fq=e.target.value;list()}});
document.addEventListener('focusin',e=>{const el=e.target;if(el.dataset&&el.dataset.f==='qty'){const L=locate(el.dataset.id);if(L&&L.it.qtyF){el.value=L.it.qtyF;el.select()}}});
document.addEventListener('focusout',e=>{const el=e.target;if(el.dataset&&el.dataset.f==='qty'){const L=locate(el.dataset.id);if(L&&L.it.qtyF&&el.value===L.it.qtyF)el.value=fmtQ(L.it.qty)}});
document.addEventListener('keydown',e=>{
  const el=e.target;
  if(e.key==='Escape')$('#no')&&$('#no').click();
  if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!/INPUT|TEXTAREA/.test(el.tagName)){e.preventDefault();undo()}
  if(el.dataset&&el.dataset.f&&(e.key==='Enter'||e.key==='ArrowDown'||e.key==='ArrowUp')){
    e.preventDefault();const all=[...document.querySelectorAll(`[data-f="${el.dataset.f}"]`)],n=all[all.indexOf(el)+(e.key==='ArrowUp'?-1:1)];
    if(n){n.focus();n.select()}else if(e.key==='Enter'){$('#q').focus()}else el.blur();
  }
});
(async()=>{
  idb=await openDB();if(!idb)persistOK=false;
  let s=await kvGet('state');const sn=await kvGet('sinapi');
  if(NUVEM)s=await nuvemAbrir(s);
  if(s&&s.budgets&&s.budgets.length)S=migrate(s);else{S.companies=[newCompany()];const b=newBudget();S.budgets=[b];S.cur=b.id;migrateCalc(migrateClients(S))}
  userName=(await kvGet('user'))||(NUVEM?NUVEM.nome:'');
  if(sn&&sn.items)SINAPI=sn;
  await loadExt();
  if(!B())S.cur=S.budgets[0].id;
  lastSnap=JSON.stringify(S.budgets);
  if(!NUVEM)$('#saved').textContent=persistOK?'✓ Salvamento automático':'⚠ Sem armazenamento: baixe um backup';
  render();
})();
