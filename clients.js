/* ===== CLIENTES, ARQUIVO DE ORÇAMENTOS, VERSÕES E CONTROLE DE ALTERAÇÕES =====
   S.clients  : cadastro de clientes [{id,name,doc,addr,phone,email,contact,notes,created}]
   S.versions : {idOrçamento: [{id,n,label,at,by,auto,total,data(JSON do orçamento)}]}
   S.audit    : {idOrçamento: [{at,by,p(prefixo opcional),w:[{k,t,from,to}]}]}
   S.trash    : lixeira [{b(orçamento),at,by}]
   O nome de quem usa fica só neste navegador (chave "user" no IndexedDB). */
const STATUS={rasc:'Em elaboração',env:'Enviado ao cliente',neg:'Em negociação',apr:'Aprovado',rec:'Recusado'};
const CLI_MAP={client:'name',clientDoc:'doc',clientAddr:'addr',clientPhone:'phone',clientEmail:'email'};
let userName='',cliSel='_all',cliQ='',cliArch=false;
const createdNote=new Map();
function nowISO(){return new Date().toISOString()}
function who(){return userName||'não identificado'}
function when(iso){if(!iso)return '-';const d=new Date(iso);return isNaN(d)?'-':d.toLocaleDateString('pt-BR')+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
function newClient(o){return Object.assign({id:uid(),name:'',doc:'',addr:'',phone:'',email:'',contact:'',notes:'',created:nowISO()},o||{})}
const clientOf=b=>b&&b.clientId?S.clients.find(c=>c.id===b.clientId):null;
const cliName=id=>{const c=S.clients.find(x=>x.id===id);return c?c.name||'(sem nome)':'(nenhum)'};
const coName=id=>{const c=S.companies.find(x=>x.id===id);return c?c.name||'(empresa sem nome)':'(nenhuma)'};
function safeTotal(b){try{return calcBudget(JSON.parse(JSON.stringify(b))).total}catch(_){return 0}}

/* completa dados de versões antigas: cria o cadastro de clientes a partir dos orçamentos */
function migrateClients(st){
  st.versions=st.versions||{};st.audit=st.audit||{};st.trash=st.trash||[];st.comments=st.comments||{};
  const fresh=!st.clients;st.clients=st.clients||[];
  st.budgets.forEach(b=>{
    if(!b.status)b.status='rasc';if(b.archived==null)b.archived=false;
    if(!b.created)b.created=(b.date||today())+'T12:00:00';if(!b.updated)b.updated=b.created;
    if(b.clientId&&!st.clients.some(c=>c.id===b.clientId))b.clientId=null;
    if(b.clientId===undefined)b.clientId=null;
    if(fresh&&!b.clientId&&(b.client||'').trim()){
      let c=st.clients.find(x=>norm(x.name)===norm(b.client));
      if(!c){c=newClient({name:b.client.trim(),doc:b.clientDoc||'',addr:b.clientAddr||'',phone:b.clientPhone||'',email:b.clientEmail||''});st.clients.push(c)}
      b.clientId=c.id;
    }
  });
  return st;
}

/* ---------- controle de alterações ---------- */
const BFIELDS={name:'Nome da obra',client:'Nome do cliente',clientDoc:'CPF/CNPJ do cliente',clientAddr:'Endereço do cliente',clientPhone:'Telefone do cliente',clientEmail:'E-mail do cliente',place:'Local da obra',number:'Nº do orçamento',date:'Data',validity:'Validade da proposta',notes:'Observações e condições',status:'Situação',archived:'Arquivado',method:'Método do BDI',workType:'Tipo de obra',rounding:'Arredondamento',scope:'Visão do cálculo',bdiManual:'BDI informado à mão (%)',gov:'Contratante público',concluded:'Concluído em',term:'Prazo de execução',intro:'Apresentação da proposta',scopeText:'Escopo detalhado',exclusions:'Não incluso',warranty:'Garantia',scenPick:'Opção recomendada',scenPdf:'Opções de cenário no PDF'};
const OTHER={memo:'Memorial descritivo',rooms:'Ambientes do memorial',scen:'Cenários de proposta'};
const SKIP=new Set(['id','stages','updated','created','bdi','bdi2','taxes','companyId','clientId',...Object.keys(BFIELDS),...Object.keys(OTHER)]);
const BDIK={ac:'Administração central',s:'Seguro',r:'Risco',g:'Garantia',df:'Despesas financeiras',l:'Lucro'};
const SCOPE={all:'Mão de obra + materiais',mo:'Somente mão de obra',mat:'Somente materiais'};
function shv(v,k){
  if(k==='status')return STATUS[v]||v||'-';if(k==='scenPick')return ({eco:'Econômico',int:'Intermediário',pre:'Premium'})[v||'int'];if(k==='scope')return SCOPE[v||'all'];
  if(typeof v==='boolean')return v?'sim':'não';
  if(v==null||v==='')return '(vazio)';
  if(typeof v==='number')return fmtQ(v);
  const s=String(v);return s.length>90?s.slice(0,90)+'…':s;
}
const itemLabel=it=>`${it.code||''} ${String(it.desc||'').slice(0,48)}`.trim();
const taxSum=T=>(T||[]).filter(t=>t.on).map(t=>`${t.name} ${fmtQ(t.rate)}%`).join(', ')||'(nenhum)';
const same=(a,b)=>(a==null||a===''||a===false?'':JSON.stringify(a))===(b==null||b===''||b===false?'':JSON.stringify(b));
function diffBudget(o,b){
  const w=[],add=(k,t,from,to)=>w.push(from===undefined?{k,t}:{k,t,from,to});
  for(const [k,l] of Object.entries(BFIELDS))if(!same(o[k],b[k]))add(k,l,shv(o[k],k),shv(b[k],k));
  if(o.companyId!==b.companyId)add('companyId','Empresa que assina',coName(o.companyId),coName(b.companyId));
  if((o.clientId||null)!==(b.clientId||null))add('clientId','Cliente vinculado',cliName(o.clientId),cliName(b.clientId));
  for(const [g,gl] of [['bdi','BDI padrão'],['bdi2','BDI diferenciado']])for(const [k,l] of Object.entries(BDIK)){const x=(o[g]||{})[k],y=(b[g]||{})[k];if(x!==y)add(g+'.'+k,`${gl}, ${l} (%)`,shv(x),shv(y))}
  if(JSON.stringify(o.taxes)!==JSON.stringify(b.taxes))add('taxes','Tributos ativos',taxSum(o.taxes),taxSum(b.taxes));
  for(const [k,l] of Object.entries(OTHER))if(!same(o[k],b[k]))add(k,l+' alterado');
  for(const k of new Set([...Object.keys(o),...Object.keys(b)]))if(!SKIP.has(k)&&!same(o[k],b[k]))add(k,'Campo alterado: '+k);
  /* etapas */
  const os=new Map((o.stages||[]).map(s=>[s.id,s]));
  b.stages.forEach(s=>{const x=os.get(s.id);if(!x)return add('st+'+s.id,`Etapa incluída: ${s.name}`);if(x.name!==s.name)add('stn'+s.id,'Nome da etapa',x.name,s.name)});
  const keep=new Set(b.stages.map(s=>s.id));
  for(const s of os.values())if(!keep.has(s.id))add('st-'+s.id,`Etapa excluída: ${s.name} (${s.items.length} item(ns))`);
  const ord=a=>a.filter(id=>os.has(id)&&keep.has(id)).join();
  if(ord((o.stages||[]).map(s=>s.id))!==ord(b.stages.map(s=>s.id)))add('stord','Ordem das etapas alterada');
  /* itens */
  const oi=new Map();(o.stages||[]).forEach(s=>s.items.forEach(it=>oi.set(it.id,{it,s:s.id})));
  const F={desc:'descrição',un:'unidade',qty:'quantidade',cost:'custo unitário (R$)',dif:'BDI diferenciado',noMat:'sem material'};
  b.stages.forEach(s=>{
    const prevOrder=[];
    s.items.forEach(it=>{
      const x=oi.get(it.id),nm=itemLabel(it);
      if(!x)return add('it+'+it.id,`Item incluído em "${s.name}": ${nm}`);
      oi.delete(it.id);const a=x.it;if(x.s===s.id)prevOrder.push(it.id);
      for(const [f,l] of Object.entries(F))if(!same(a[f],it[f]))add(it.id+'.'+f,`${nm}: ${l}`,f==='cost'?fmt(a[f]):shv(a[f]),f==='cost'?fmt(it[f]):shv(it[f]));
      if(a.brand!==undefined&&(a.brand||'')!==(it.brand||''))add(it.id+'.brand',`${nm}: marca sugerida`,shv(a.brand),shv(it.brand));
      if(JSON.stringify(a.comp||null)!==JSON.stringify(it.comp||null))add(it.id+'.comp',`${nm}: composição alterada`);
      if((a.shareSrc==='man'||it.shareSrc==='man')&&a.share!==it.share)add(it.id+'.share',`${nm}: parcela de mão de obra (%)`,a.share==null?'-':fmt(a.share*100,1),it.share==null?'-':fmt(it.share*100,1));
      if(x.s!==s.id)add(it.id+'.mv',`${nm}: movido para a etapa "${s.name}"`);
    });
    const os2=os.get(s.id);
    if(os2){const before=os2.items.map(i=>i.id).filter(id=>prevOrder.includes(id)).join();if(before!==prevOrder.join())add('ord'+s.id,`Ordem dos itens da etapa "${s.name}" alterada`)}
  });
  for(const {it} of oi.values())add('it-'+it.id,`Item excluído: ${itemLabel(it)} (${fmtQ(it.qty)} ${it.un})`);
  if(w.length){const x=safeTotal(o),y=safeTotal(b);if(x!==y)add('total','Preço total (R$)',fmt(x),fmt(y))}
  return w;
}
/* agrupa alterações seguidas da mesma pessoa (até 2 minutos) numa só entrada */
function logChange(id,lines,prefix){
  if(!lines.length)return;
  const L=S.audit[id]||(S.audit[id]=[]),last=L[L.length-1],by=who(),t=nowISO();
  const structural=a=>a.some(l=>l.k[0]==='_');
  if(!prefix&&last&&!last.p&&last.by===by&&Date.now()-new Date(last.at)<120000&&!structural(lines)&&!structural(last.w)){
    for(const l of lines){const e=last.w.find(x=>x.k===l.k);if(e){e.t=l.t;e.to=l.to}else last.w.push(l)}
    last.w=last.w.filter(l=>l.from===undefined||l.from!==l.to);last.at=t;
    if(!last.w.length)L.pop();
  }else L.push(prefix?{at:t,by,p:prefix,w:lines}:{at:t,by,w:lines});
  if(L.length>1000)L.splice(0,L.length-1000);
}
/* chamado por commit(): compara o estado anterior com o atual */
function auditDiff(oldJSON,prefix){
  let old=[];try{old=JSON.parse(oldJSON||'[]')}catch(_){}
  const om=new Map(old.map(b=>[b.id,b])),t=nowISO();
  for(const b of S.budgets){
    const o=om.get(b.id);
    if(!o){logChange(b.id,[{k:'_new',t:createdNote.get(b.id)||(prefix?'Orçamento recuperado':'Orçamento criado')}],prefix);createdNote.delete(b.id);b.updated=t;continue}
    om.delete(b.id);
    const lines=diffBudget(o,b);
    if(lines.length){logChange(b.id,lines,prefix);b.updated=t}
  }
  for(const o of om.values())logChange(o.id,[{k:'_del',t:'Orçamento excluído (enviado para a lixeira)'}],prefix);
}
const lineText=l=>l.from===undefined?l.t:`${l.t}: ${l.from} → ${l.to}`;

/* ---------- versões ---------- */
function saveVersion(b,label,auto){
  const V=S.versions[b.id]||(S.versions[b.id]=[]),n=(V.length?V[V.length-1].n:0)+1;
  label=(label||'').trim()||'Versão '+n;
  V.push({id:uid(),n,label,at:nowISO(),by:who(),auto:!!auto,total:safeTotal(b),data:JSON.stringify(b)});
  if(V.length>100)V.splice(0,V.length-100);
  logChange(b.id,[{k:'_ver',t:`Versão ${n} salva: ${label}`}]);
  save();return n;
}
async function restoreVersion(bid,vid){
  const b=S.budgets.find(x=>x.id===bid),v=(S.versions[bid]||[]).find(x=>x.id===vid);if(!b||!v)return;
  if(!await ask(`Restaurar a versão ${v.n} (${v.label})? O estado atual será guardado antes como uma nova versão.`,'Restaurar'))return histModal(bid,'ver');
  saveVersion(b,'Antes de restaurar a versão '+v.n,true);
  const d=JSON.parse(v.data);
  Object.assign(d,{id:b.id,status:b.status,archived:b.archived,created:b.created,clientId:b.clientId&&S.clients.some(c=>c.id===b.clientId)?b.clientId:(d.clientId&&S.clients.some(c=>c.id===d.clientId)?d.clientId:null)});
  S.budgets[S.budgets.indexOf(b)]=d;
  commit('Restaurada a versão '+v.n);toast(`Versão ${v.n} restaurada.`);render();histModal(bid,'log');
}

/* ---------- clientes ---------- */
function fillBudget(b,c,onlyBlank){for(const [bk,ck] of Object.entries(CLI_MAP))if(!onlyBlank||!b[bk])b[bk]=c[ck]||''}
function propagate(c){S.budgets.forEach(b=>{if(b.clientId===c.id)fillBudget(b,c)})}
/* campo de cliente editado no cartão "Cliente e obra" do orçamento */
function syncFromBudget(b,f){
  const v=String(b[f]||'');
  if(!b.clientId){
    if(f!=='client'||!v.trim())return;
    let c=S.clients.find(x=>norm(x.name)===norm(v));
    if(!c){c=newClient();for(const [bk,ck] of Object.entries(CLI_MAP))c[ck]=String(b[bk]||'').trim();S.clients.push(c);toast(`Cliente "${c.name}" cadastrado na aba Clientes.`)}
    b.clientId=c.id;fillBudget(b,c,true);commit();return true;
  }
  const c=clientOf(b);if(!c)return;
  if(f==='client'){
    if(!v.trim()){b.clientId=null;commit();return true}
    const other=S.clients.find(x=>x!==c&&norm(x.name)===norm(v));
    if(other){b.clientId=other.id;fillBudget(b,other);commit();toast(`Orçamento vinculado ao cliente "${other.name}".`);return true}
  }
  c[CLI_MAP[f]]=v;propagate(c);commit();
}
function budOptions(cur){
  const vis=S.budgets.filter(x=>!x.archived||x.id===cur.id),groups=new Map();
  vis.forEach(x=>{const c=clientOf(x),k=c?c.name||'(cliente sem nome)':'Sem cliente cadastrado';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)});
  return [...groups.entries()].sort((a,b)=>a[0].localeCompare(b[0],'pt-BR')).map(([k,l])=>`<optgroup label="${esc(k)}">${l.map(x=>`<option value="${x.id}" ${x.id===cur.id?'selected':''}>${esc((x.number?x.number+' · ':'')+(x.name||'Sem nome'))}${x.archived?' (arquivado)':''}</option>`).join('')}</optgroup>`).join('');
}
function clientPick(b){
  return `<label>Cliente cadastrado<select id="cliPick"><option value="">(nenhum: digite o nome abaixo)</option>${S.clients.slice().sort((x,y)=>(x.name||'').localeCompare(y.name||'','pt-BR')).map(c=>`<option value="${c.id}" ${c.id===b.clientId?'selected':''}>${esc(c.name||'(sem nome)')}</option>`).join('')}</select></label>
  <label>Situação<select data-b="status">${Object.entries(STATUS).map(([k,l])=>`<option value="${k}" ${k===b.status?'selected':''}>${l}</option>`).join('')}</select></label>`;
}
const statusTag=s=>`<span class="tag t-${s||'rasc'}">${STATUS[s]||STATUS.rasc}</span>`;

async function toTrash(id){
  const b=S.budgets.find(x=>x.id===id);if(!b)return;
  if(!await ask(`Excluir o orçamento "${b.name||'sem nome'}"? Ele vai para a lixeira (aba Clientes) e pode ser restaurado.`,'Excluir'))return;
  S.trash.push({b:JSON.parse(JSON.stringify(b)),at:nowISO(),by:who()});
  S.budgets=S.budgets.filter(x=>x.id!==id);
  if(!S.budgets.length)S.budgets.push(newBudget(b));
  if(!B())S.cur=S.budgets[0].id;
  commit();render();toast('Orçamento enviado para a lixeira.');
}
function userModal(){
  const m=modal(`<h3>Quem está usando este navegador?</h3><p class="mut">O nome aparece no controle de alterações (quem alterou, quando e o quê) e nas versões salvas. Ele fica guardado só neste navegador: cada pessoa informa o seu no próprio computador.</p><label>Seu nome<input id="uname" value="${esc(userName)}" placeholder="ex.: Gold"></label><div class="bar" style="margin-top:12px"><button class="btn pri" id="ok">Salvar</button><button class="btn" id="no">Cancelar</button></div>`);
  const i=$('#uname',m);i.focus();
  const ok=async()=>{userName=i.value.trim().slice(0,60);await kvSet('user',userName);closeModal();toast(userName?`Alterações serão registradas como "${userName}".`:'Nome removido.');userBtn();if(tab==='cli')vCli()};
  $('#ok',m).onclick=ok;i.onkeydown=e=>{if(e.key==='Enter')ok()};$('#no',m).onclick=closeModal;
}
function userBtn(){const u=$('#userbtn');if(u)u.textContent='👤 '+(userName||'Informe seu nome')}

/* ---------- histórico (versões + alterações) ---------- */
function histModal(bid,pane){
  const b=S.budgets.find(x=>x.id===bid)||(S.trash.find(t=>t.b.id===bid)||{}).b;if(!b)return;
  const live=S.budgets.includes(b),V=(S.versions[bid]||[]).slice().reverse(),L=(S.audit[bid]||[]).slice().reverse();
  pane=pane||'log';
  const verRows=V.map(v=>`<tr><td class="nw"><b>${v.n}</b></td><td>${esc(v.label)}${v.auto?' <span class="mut">(automática)</span>':''}</td><td class="nw">${when(v.at)}</td><td>${esc(v.by)}</td><td class="r nw">${fmt(v.total)}</td><td class="nw">${live?`<button class="btn sm" data-hv="diff" data-v="${v.id}">Diferenças</button> <button class="btn sm" data-hv="res" data-v="${v.id}">Restaurar</button> `:''}<button class="btn sm" data-hv="del" data-v="${v.id}" title="Excluir versão">✕</button></td></tr>`).join('');
  const logRows=L.map(e=>`<tr data-s="${esc(norm(e.by+' '+(e.p||'')+' '+e.w.map(lineText).join(' ')))}"><td class="nw">${when(e.at)}</td><td>${esc(e.by)}</td><td>${e.p?`<b>${esc(e.p)}</b><br>`:''}${e.w.map(l=>esc(lineText(l))).join('<br>')}</td></tr>`).join('');
  const m=modal(`<h3>Histórico: ${esc(b.name||'Sem nome')}</h3>
  ${userName?'':`<div class="warn">Informe seu nome para que as alterações mostrem quem alterou. <button class="btn sm" id="hu">Informar nome</button></div>`}
  <div class="seg" style="margin-bottom:10px"><button data-hp="log" class="${pane==='log'?'on':''}">Controle de alterações (${L.length})</button><button data-hp="ver" class="${pane==='ver'?'on':''}">Versões (${V.length})</button></div>
  <div id="hp-log" ${pane==='log'?'':'hidden'}><div class="bar"><input id="hq" placeholder="Filtrar por pessoa, item ou campo" style="flex:1"><button class="btn" id="hcsv">⬇ Baixar (Excel/CSV)</button></div>
    ${L.length?`<div class="tw" style="max-height:52vh"><table><thead><tr><th>Quando</th><th>Quem</th><th>O que foi alterado</th></tr></thead><tbody>${logRows}</tbody></table></div>`:'<p class="mut">Nenhuma alteração registrada ainda. O registro começa a partir desta versão do app.</p>'}</div>
  <div id="hp-ver" ${pane==='ver'?'':'hidden'}>${live?`<div class="bar"><input id="vlabel" placeholder="Nome da versão (ex.: Revisão após visita técnica)" style="flex:1"><button class="btn pri" id="vsave">Salvar versão atual</button></div>`:''}
    ${V.length?`<div class="tw" style="max-height:44vh"><table><thead><tr><th>Nº</th><th>Nome</th><th>Data</th><th>Por</th><th class="r">Preço total</th><th></th></tr></thead><tbody>${verRows}</tbody></table></div>`:'<p class="mut">Nenhuma versão salva. Salve uma versão antes de enviar ou revisar a proposta; ao marcar o orçamento como "Enviado ao cliente" o app salva uma versão sozinho.</p>'}
    <div id="vdiff"></div></div>
  <div class="bar" style="margin-top:12px"><button class="btn" id="no">Fechar</button></div>`);
  m.querySelectorAll('[data-hp]').forEach(x=>x.onclick=()=>histModal(bid,x.dataset.hp));
  $('#no',m).onclick=closeModal;
  const hu=$('#hu',m);if(hu)hu.onclick=userModal;
  const hq=$('#hq',m);if(hq)hq.oninput=()=>{const q=norm(hq.value);m.querySelectorAll('#hp-log tr[data-s]').forEach(r=>r.hidden=!!q&&!r.dataset.s.includes(q))};
  $('#hcsv',m).onclick=()=>{const c=s=>'"'+String(s).replace(/"/g,'""')+'"';download(`alteracoes-${fileSafe(b.name)}-${today()}.csv`,'﻿'+['Quando;Quem;Alteração',...L.flatMap(e=>e.w.map(l=>[when(e.at),e.by,(e.p?e.p+': ':'')+lineText(l)].map(c).join(';')))].join('\r\n'),'text/csv')};
  const vs=$('#vsave',m);if(vs)vs.onclick=()=>{const n=saveVersion(b,$('#vlabel',m).value);toast(`Versão ${n} salva.`);histModal(bid,'ver')};
  m.querySelectorAll('[data-hv]').forEach(x=>x.onclick=async()=>{
    const v=(S.versions[bid]||[]).find(y=>y.id===x.dataset.v);if(!v)return;
    if(x.dataset.hv==='diff'){const w=diffBudget(JSON.parse(v.data),b);$('#vdiff',m).innerHTML=`<div class="card" style="margin-top:10px"><b>Da versão ${v.n} para o orçamento atual</b>${w.length?`<ul class="notes" style="max-height:30vh">${w.map(l=>`<li>${esc(lineText(l))}</li>`).join('')}</ul>`:'<p class="mut">Nenhuma diferença.</p>'}</div>`}
    else if(x.dataset.hv==='res')restoreVersion(bid,v.id);
    else if(await ask(`Excluir a versão ${v.n} (${v.label})?`,'Excluir')){S.versions[bid]=S.versions[bid].filter(y=>y!==v);logChange(bid,[{k:'_vdel',t:`Versão ${v.n} excluída: ${v.label}`}]);save();histModal(bid,'ver')}
    else histModal(bid,'ver');
  });
}

/* ---------- tela: clientes ---------- */
function vCli(){
  $('#view').innerHTML=`<div class="bar"><input id="cliq" placeholder="Buscar cliente, obra ou nº do orçamento" value="${esc(cliQ)}" style="flex:1 1 260px"><button class="btn pri" data-act="cli-new">+ Novo cliente</button><label class="chk"><input type="checkbox" id="cliArch" ${cliArch?'checked':''}> Mostrar arquivados</label><span style="flex:1"></span><button class="btn" data-act="cli-user" id="userbtn"></button></div><div id="clibody"></div>`;
  userBtn();drawCli();
}
function drawCli(){
  const tot=new Map(),q=norm(cliQ);
  const T=b=>{if(!tot.has(b.id))tot.set(b.id,safeTotal(b));return tot.get(b.id)};
  const bm=b=>!q||norm([b.name,b.number,b.client,b.place].join(' ')).includes(q);
  const vis=b=>cliArch||!b.archived;
  const of=id=>S.budgets.filter(b=>b.clientId===id&&vis(b));
  const clients=S.clients.filter(c=>!q||norm([c.name,c.doc,c.phone,c.email].join(' ')).includes(q)||of(c.id).some(bm)).sort((x,y)=>(x.name||'').localeCompare(y.name||'','pt-BR'));
  const none=S.budgets.filter(b=>!b.clientId&&vis(b));
  if(cliSel!=='_all'&&cliSel!=='_none'&&!S.clients.some(c=>c.id===cliSel))cliSel='_all';
  const row=(id,name,list,sub)=>`<button class="cl-item ${cliSel===id?'on':''}" data-act="cli-sel" data-cid="${id}"><b>${esc(name)}</b><span class="mut">${list.length} orçamento(s)${sub?' · '+esc(sub):''}</span></button>`;
  const left=`<div class="card cl-list">${row('_all','Todos os orçamentos',S.budgets.filter(vis))}${clients.map(c=>row(c.id,c.name||'(cliente sem nome)',of(c.id),c.phone)).join('')}${none.length?row('_none','Sem cliente cadastrado',none):''}${!S.clients.length?'<p class="mut">Nenhum cliente ainda. Ao digitar o nome do cliente num orçamento, ele é cadastrado aqui automaticamente.</p>':''}</div>`;
  let list,head='';
  if(cliSel==='_all'){list=S.budgets.filter(vis);head=`<h2>Todos os orçamentos</h2>`}
  else if(cliSel==='_none'){list=none;head=`<h2>Orçamentos sem cliente cadastrado</h2><p class="mut">Abra o orçamento e escolha ou digite o cliente no cartão "Cliente e obra".</p>`}
  else{
    const c=S.clients.find(x=>x.id===cliSel),f=(k,l,t='text',cls='')=>`<label class="${cls}">${l}<input data-cl="${k}" type="${t}" value="${esc(c[k])}"></label>`;
    list=of(c.id);
    head=`<div class="bar"><h2 style="margin:0;flex:1">${esc(c.name||'(cliente sem nome)')}</h2><button class="btn pri" data-act="cli-newb">+ Novo orçamento para este cliente</button><button class="btn" data-act="cli-delc">Excluir cliente</button></div>
    <div class="grid">${f('name','Nome / razão social')}${f('doc','CPF / CNPJ')}${f('phone','Telefone / WhatsApp','tel')}${f('email','E-mail','email')}${f('contact','Pessoa de contato')}${f('addr','Endereço','text','wide')}<label class="wide">Anotações sobre o cliente<textarea data-cl="notes" rows="2">${esc(c.notes)}</textarea></label></div>
    <p class="mut">Os dados do cliente valem para todos os orçamentos dele: ao alterar aqui, os orçamentos são atualizados.</p>`;
  }
  list=list.filter(bm).sort((x,y)=>String(y.updated||'').localeCompare(String(x.updated||'')));
  const sum=k=>list.filter(b=>b.status===k).reduce((a,b)=>a+T(b),0);
  const lastBy=b=>{const L=S.audit[b.id];return L&&L.length?L[L.length-1].by:''};
  const table=list.length?`<div class="tw"><table><thead><tr><th>Nº</th><th>Obra</th>${cliSel==='_all'?'<th>Cliente</th>':''}<th>Data</th><th>Situação</th><th class="r">Preço total</th><th>Última alteração</th><th>Versões</th><th></th></tr></thead><tbody>${list.map(b=>`<tr class="${b.archived?'arch':''}${b.id===S.cur?' cur':''}"><td class="nw">${esc(b.number||'-')}</td><td><a href="#" data-act="cli-open" data-bid="${b.id}"><b>${esc(b.name||'Sem nome')}</b></a>${b.archived?' <span class="tag">arquivado</span>':''}${b.place?`<br><span class="mut">${esc(b.place)}</span>`:''}</td>${cliSel==='_all'?`<td>${esc(clientOf(b)?clientOf(b).name:b.client||'-')}</td>`:''}<td class="nw">${b.date?esc(b.date.split('-').reverse().join('/')):'-'}</td><td><select data-bst="${b.id}" aria-label="Situação">${Object.entries(STATUS).map(([k,l])=>`<option value="${k}" ${k===b.status?'selected':''}>${l}</option>`).join('')}</select></td><td class="r nw"><b>${fmt(T(b))}</b></td><td class="nw">${when(b.updated)}${lastBy(b)?`<br><span class="mut">${esc(lastBy(b))}</span>`:''}</td><td class="r">${(S.versions[b.id]||[]).length}</td><td class="nw"><button class="btn sm pri" data-act="cli-open" data-bid="${b.id}">Abrir</button> <button class="btn sm" data-act="cli-hist" data-bid="${b.id}">Histórico</button> <button class="btn sm" data-act="cli-dup" data-bid="${b.id}">Duplicar</button> <button class="btn sm" data-act="cli-arch" data-bid="${b.id}">${b.archived?'Desarquivar':'Arquivar'}</button> <button class="btn sm" data-act="cli-del" data-bid="${b.id}" title="Enviar para a lixeira">Excluir</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="mut">Nenhum orçamento aqui'+(q?' para esta busca':'')+'.</p>';
  const kpi=list.length?`<div class="kpis"><div><small>Orçamentos</small><b>${list.length}</b></div><div><small>Em aberto</small><b>${money(sum('rasc')+sum('env')+sum('neg'))}</b></div><div><small>Aprovados</small><b>${money(sum('apr'))}</b></div><div><small>Recusados</small><b>${money(sum('rec'))}</b></div></div>`:'';
  const trash=S.trash.length?`<details class="card" style="margin-top:12px"><summary><b>Lixeira (${S.trash.length})</b> <span class="mut">orçamentos excluídos podem ser restaurados</span></summary><div class="tw" style="margin-top:10px"><table><thead><tr><th>Obra</th><th>Cliente</th><th>Excluído em</th><th>Por</th><th></th></tr></thead><tbody>${S.trash.map((t,i)=>`<tr><td>${esc(t.b.name||'Sem nome')}</td><td>${esc(t.b.client||'-')}</td><td class="nw">${when(t.at)}</td><td>${esc(t.by)}</td><td class="nw"><button class="btn sm pri" data-act="tr-res" data-k="${i}">Restaurar</button> <button class="btn sm" data-act="cli-hist" data-bid="${t.b.id}">Histórico</button> <button class="btn sm" data-act="tr-del" data-k="${i}">Excluir definitivamente</button></td></tr>`).join('')}</tbody></table></div><div class="bar" style="margin-top:8px"><button class="btn" data-act="tr-empty">Esvaziar lixeira</button></div></details>`:'';
  $('#clibody').innerHTML=`<div class="cligrid">${left}<div><div class="card">${head}</div>${kpi}${table}${trash}</div></div>`;
}

/* ---------- eventos desta parte ---------- */
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-act]');if(!t)return;
  const a=t.dataset.act;if(!/^(cli-|tr-|ver-)/.test(a))return;
  e.preventDefault();
  const bid=t.dataset.bid,b=bid&&S.budgets.find(x=>x.id===bid);
  if(a==='cli-sel'){cliSel=t.dataset.cid;drawCli()}
  else if(a==='cli-user')userModal();
  else if(a==='cli-new'){const c=newClient({name:'Novo cliente'});S.clients.push(c);cliSel=c.id;cliQ='';save();vCli();const i=$('[data-cl="name"]');i.focus();i.select()}
  else if(a==='cli-newb'){const c=S.clients.find(x=>x.id===cliSel);if(!c)return;const n=newBudget(B());n.clientId=c.id;fillBudget(n,c);S.budgets.push(n);S.cur=n.id;stageSel=null;tab='orc';cardOpen=true;commit();render()}
  else if(a==='cli-delc'){const c=S.clients.find(x=>x.id===cliSel);if(!c)return;const n=S.budgets.filter(x=>x.clientId===c.id).length;
    if(await ask(`Excluir o cliente "${c.name||'sem nome'}"?${n?` Os ${n} orçamento(s) dele continuam salvos, sem cliente cadastrado.`:''}`,'Excluir')){S.budgets.forEach(x=>{if(x.clientId===c.id)x.clientId=null});S.clients=S.clients.filter(x=>x!==c);cliSel='_all';commit();vCli()}}
  else if(a==='cli-open'&&b){S.cur=b.id;stageSel=null;tab='orc';save();render()}
  else if(a==='cli-dup'&&b){const n=JSON.parse(JSON.stringify(b));Object.assign(n,{id:uid(),name:(b.name||'')+' (cópia)',status:'rasc',archived:false,created:nowISO(),updated:nowISO()});createdNote.set(n.id,`Criado como cópia de "${b.name}"`);S.budgets.push(n);commit();drawCli();toast('Cópia criada.')}
  else if(a==='cli-arch'&&b){b.archived=!b.archived;commit();drawCli();toast(b.archived?'Orçamento arquivado. Marque "Mostrar arquivados" para vê-lo.':'Orçamento desarquivado.')}
  else if(a==='cli-del'&&b){await toTrash(b.id)}
  else if(a==='cli-hist')histModal(bid||B().id);
  else if(a==='ver-save'){const m=modal(`<h3>Salvar versão de "${esc(B().name)}"</h3><p class="mut">Guarda uma cópia do orçamento como está agora. Você pode comparar e restaurar depois.</p><label>Nome da versão<input id="vl" placeholder="ex.: Proposta inicial"></label><div class="bar" style="margin-top:12px"><button class="btn pri" id="ok">Salvar versão</button><button class="btn" id="no">Cancelar</button></div>`);const i=$('#vl',m);i.focus();const go=()=>{const n=saveVersion(B(),i.value);closeModal();toast(`Versão ${n} salva.`)};$('#ok',m).onclick=go;i.onkeydown=e=>{if(e.key==='Enter')go()};$('#no',m).onclick=closeModal}
  else if(a==='cli-goto'){cliSel=B().clientId||'_none';tab='cli';render()}
  else if(a==='tr-res'){const x=S.trash[+t.dataset.k];if(!x)return;S.trash.splice(+t.dataset.k,1);createdNote.set(x.b.id,'Orçamento restaurado da lixeira');S.budgets.push(x.b);if(x.b.clientId&&!S.clients.some(c=>c.id===x.b.clientId))x.b.clientId=null;commit();drawCli();toast('Orçamento restaurado.')}
  else if(a==='tr-del'){const x=S.trash[+t.dataset.k];if(x&&await ask(`Excluir definitivamente "${x.b.name||'sem nome'}", com versões e histórico? Não dá para desfazer.`,'Excluir definitivamente')){S.trash=S.trash.filter(y=>y!==x);delete S.versions[x.b.id];delete S.audit[x.b.id];delete S.comments[x.b.id];save();drawCli()}}
  else if(a==='tr-empty'){if(await ask(`Excluir definitivamente os ${S.trash.length} orçamento(s) da lixeira? Não dá para desfazer.`,'Esvaziar')){S.trash.forEach(x=>{delete S.versions[x.b.id];delete S.audit[x.b.id];delete S.comments[x.b.id]});S.trash=[];save();drawCli()}}
});
document.addEventListener('change',e=>{
  const el=e.target,d=el.dataset;
  if(d.cl){const c=S.clients.find(x=>x.id===cliSel);if(!c)return;c[d.cl]=el.value;propagate(c);commit();if(d.cl==='name'||d.cl==='phone'){const h=$('#clibody h2');if(h&&d.cl==='name')h.textContent=c.name||'(cliente sem nome)';const it=$(`.cl-item[data-cid="${c.id}"]`);if(it)it.outerHTML=`<button class="cl-item on" data-act="cli-sel" data-cid="${c.id}"><b>${esc(c.name||'(cliente sem nome)')}</b><span class="mut">${S.budgets.filter(b=>b.clientId===c.id&&(cliArch||!b.archived)).length} orçamento(s)${c.phone?' · '+esc(c.phone):''}</span></button>`}return}
  if(d.bst){const b=S.budgets.find(x=>x.id===d.bst);if(!b)return;b.status=el.value;commit();if(el.value==='env')saveVersion(b,'Enviada ao cliente',true);return drawCli()}
  if(el.id==='cliArch'){cliArch=el.checked;return drawCli()}
  if(el.id==='cliPick'){const b=B();const c=S.clients.find(x=>x.id===el.value);if(c){b.clientId=c.id;fillBudget(b,c)}else b.clientId=null;commit();return render()}
  if(d.b==='status'){const tg=$('#cli summary .tag');if(tg)tg.outerHTML=statusTag(el.value)}
  if(d.b==='status'&&el.value==='env'){saveVersion(B(),'Enviada ao cliente',true);toast('Versão salva automaticamente ao marcar como enviado.')}
  if(d.b&&CLI_MAP[d.b]){if(syncFromBudget(B(),d.b))render()}
});
document.addEventListener('input',e=>{if(e.target.id==='cliq'){cliQ=e.target.value;drawCli()}});
