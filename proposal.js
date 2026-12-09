/* ===== PROPOSTA COMERCIAL, CENÁRIOS E COMENTÁRIOS INTERNOS =====
   Orçamento: intro, scopeText, term, warranty, exclusions (textos da proposta),
              scen {eco,int,pre: {name,desc,mat,mo,lucro}}, scenPick (cenário proposto), scenPdf (mostrar opções no PDF)
   S.comments[idOrçamento] = [{id,at,by,text,item,done}]  (nunca vão para o PDF) */
const SCEN_KEYS=['eco','int','pre'];
const defScen=()=>({
  eco:{name:'Econômico',desc:'Materiais de linha básica, com o mesmo escopo de serviços.',mat:-15,mo:0,lucro:null},
  int:{name:'Intermediário',desc:'Materiais de linha intermediária, como orçado.',mat:0,mo:0,lucro:null},
  pre:{name:'Premium',desc:'Materiais e acabamentos de alto padrão, com execução mais detalhada.',mat:35,mo:10,lucro:null}});
const scenOf=b=>{const d=defScen(),s=b.scen||{};SCEN_KEYS.forEach(k=>d[k]=Object.assign(d[k],s[k]||{}));return d};
/* orçamento ajustado pelo cenário: % sobre o custo de material e de mão de obra; lucro opcional no BDI */
function scenBudget(b,sc){
  const x=JSON.parse(JSON.stringify(b));hydrate(x);
  const fm=1+(+sc.mat||0)/100,fo=1+(+sc.mo||0)/100;
  x.stages.forEach(s=>s.items.forEach(it=>{
    const c=+it.cost||0;
    if(it.share==null){it.cost=round2(c*fm)}
    else{const mo=c*it.share,ma=c-mo,n=mo*fo+ma*fm;it.cost=round2(n);it.share=n>0?mo*fo/n:0}
    if(it.comp)delete it.comp;
  }));
  if(sc.lucro!=null&&sc.lucro!==''){x.bdi.l=+sc.lucro;x.bdiManual=null}
  return x;
}
function scenResults(b){const S3=scenOf(b);return SCEN_KEYS.map(k=>{const sc=S3[k],R=calcBudget(scenBudget(b,sc));return {k,sc,R}})}

/* ---------- cartão "Proposta comercial" na aba Orçamento ---------- */
let propOpen=false;
function proposalCard(b){
  const ta=(k,l,ph,rows=3)=>`<label class="wide">${l}<textarea data-b="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(b[k]||'')}</textarea></label>`;
  return `<details class="card" id="prop" ${propOpen?'open':''}><summary><b>Proposta comercial</b> <span class="mut">capa, apresentação, escopo detalhado e condições que vão no PDF</span></summary><div class="grid" style="margin-top:10px">
  ${field('term','Prazo de execução',b.term||'')}
  ${ta('intro','Apresentação (carta ao cliente)','ex.: Agradecemos a oportunidade de apresentar nossa proposta para a obra...',2)}
  ${ta('scopeText','Escopo detalhado dos serviços','Descreva o que será executado. Se ficar em branco, o PDF lista as etapas e os serviços do orçamento.',5)}
  ${ta('exclusions','Não incluso nesta proposta','ex.: projetos legais, taxas e alvarás, ligações definitivas de água e energia...',2)}
  ${ta('warranty','Garantia','ex.: 5 anos para solidez e segurança (art. 618 do Código Civil); 1 ano para acabamentos.',2)}
  </div><div class="bar" style="margin-top:8px"><button class="btn" data-act="pr-scope">Preencher escopo a partir das etapas</button><button class="btn" data-act="pr-scen">⚖ Cenários: econômico, intermediário e premium</button><span style="flex:1"></span><button class="btn gold" data-act="pdf">Gerar proposta em PDF</button></div>
  <p class="mut">As condições de pagamento vêm do campo "Observações e condições de pagamento", no cartão do cliente.</p></details>`;
}
function scopeAuto(b){
  return b.stages.filter(s=>s.items.some(i=>i.qty>0)).map((s,i)=>`${i+1}. ${s.name}: `+s.items.filter(it=>it.qty>0).map(it=>`${it.desc} (${fmtQ(it.qty)} ${it.un})`).join('; ')+'.').join('\n');
}
/* seções do PDF da proposta */
function proposalSections(b,R){
  const sec=[];
  if((b.intro||'').trim())sec.push({title:'APRESENTAÇÃO',text:b.intro});
  sec.push((b.scopeText||'').trim()?{title:'ESCOPO DOS SERVIÇOS',text:b.scopeText}:{title:'ESCOPO DOS SERVIÇOS',text:scopeAuto(b)});
  if(b.scenPdf){const rs=scenResults(b);sec.push({title:'OPÇÕES DE INVESTIMENTO',text:`Apresentamos três opções para a mesma obra, com o mesmo escopo de serviços. A opção destacada é a que recomendamos. A planilha a seguir detalha o orçamento base, de R$ ${fmt(R.total)}.`,cards:rs.map(r=>({name:r.sc.name,total:r.R.total,desc:r.sc.desc,hl:r.k===(b.scenPick||'int')}))})}
  sec.push({title:'INVESTIMENTO',text:`Valor total da proposta: R$ ${fmt(R.total)}, conforme planilha a seguir.`});
  if((b.term||'').trim())sec.push({title:'PRAZO DE EXECUÇÃO',text:b.term});
  if((b.notes||'').trim())sec.push({title:'CONDIÇÕES DE PAGAMENTO E OBSERVAÇÕES',text:b.notes});
  if((b.warranty||'').trim())sec.push({title:'GARANTIA',text:b.warranty});
  if((b.exclusions||'').trim())sec.push({title:'NÃO INCLUSO NESTA PROPOSTA',text:b.exclusions});
  if((b.validity||'').trim())sec.push({title:'VALIDADE',text:`Esta proposta é válida por ${b.validity} a partir da data de emissão.`});
  return sec;
}

/* ---------- cenários ---------- */
function scenModal(){
  const b=B();if(!hasItems(b))return toast('Lance ao menos um serviço antes de comparar cenários.');
  const S3=scenOf(b),rs=scenResults(b),pick=b.scenPick||'int',cur=calcBudget(b).total;
  const inp=(k,f,v,w=70)=>`<input data-sc="${k}.${f}" value="${esc(v==null?'':(typeof v==='number'?fmtQ(v):v))}" style="width:${w}px" class="${typeof v==='number'||v==null?'r':''}">`;
  const stRows=b.stages.map((s,i)=>`<tr><td>${i+1}. ${esc(s.name)}</td>${rs.map(r=>`<td class="r">${fmt(r.R.stages[i]?r.R.stages[i].total:0)}</td>`).join('')}</tr>`).join('');
  const m=modal(`<h3>Comparação de cenários</h3><p class="mut">Cada cenário aplica um percentual sobre o custo de materiais e de mão de obra de todos os itens (itens sem separação usam o percentual de materiais). Os percentuais iniciais são só sugestões: ajuste para a sua realidade. O lucro em branco mantém o BDI atual.</p>
  <div class="tw"><table><thead><tr><th></th>${SCEN_KEYS.map(k=>`<th>${inp(k,'name',S3[k].name,130)}</th>`).join('')}</tr></thead><tbody>
  <tr><td>Descrição (vai no PDF)</td>${SCEN_KEYS.map(k=>`<td><textarea data-sc="${k}.desc" rows="2" style="width:100%;min-width:150px">${esc(S3[k].desc)}</textarea></td>`).join('')}</tr>
  <tr><td>Materiais (%)</td>${SCEN_KEYS.map(k=>`<td>${inp(k,'mat',+S3[k].mat||0)}</td>`).join('')}</tr>
  <tr><td>Mão de obra (%)</td>${SCEN_KEYS.map(k=>`<td>${inp(k,'mo',+S3[k].mo||0)}</td>`).join('')}</tr>
  <tr><td>Lucro no BDI (%)</td>${SCEN_KEYS.map(k=>`<td>${inp(k,'lucro',S3[k].lucro==null||S3[k].lucro===''?null:+S3[k].lucro)}</td>`).join('')}</tr>
  <tr><td>Custo direto</td>${rs.map(r=>`<td class="r">${money(r.R.direct)}</td>`).join('')}</tr>
  <tr><td>BDI</td>${rs.map(r=>`<td class="r">${fmt(r.R.A.used*100)}% · ${money(r.R.bdiValue)}</td>`).join('')}</tr>
  <tr><td><b>Preço total</b></td>${rs.map(r=>`<td class="r"><b>${money(r.R.total)}</b><br><span class="mut">${cur?(r.R.total>=cur?'+':'')+fmt((r.R.total/cur-1)*100,1)+'% sobre o orçamento':''}</span></td>`).join('')}</tr>
  ${stRows}
  <tr><td>Opção recomendada (destaque no PDF)</td>${SCEN_KEYS.map(k=>`<td><label class="chk"><input type="radio" name="scp" value="${k}" ${k===pick?'checked':''}> recomendar</label></td>`).join('')}</tr>
  <tr><td></td>${SCEN_KEYS.map(k=>`<td><button class="btn sm" data-mk="${k}">Criar orçamento deste cenário</button></td>`).join('')}</tr>
  </tbody></table></div>
  <label class="chk" style="margin-top:10px"><input type="checkbox" id="scpdf" ${b.scenPdf?'checked':''}> Mostrar as três opções na proposta em PDF</label><p class="mut">A planilha do PDF sempre mostra este orçamento. Para detalhar outra opção, use "Criar orçamento deste cenário" e gere o PDF dele.</p>
  <div class="bar" style="margin-top:12px"><button class="btn" id="screset">Voltar aos percentuais sugeridos</button><span style="flex:1"></span><button class="btn" id="no">Fechar</button></div>`);
  m.querySelectorAll('[data-sc]').forEach(el=>el.onchange=()=>{
    const [k,f]=el.dataset.sc.split('.'),sc=scenOf(b);
    if(f==='name'||f==='desc')sc[k][f]=el.value;
    else if(f==='lucro'&&!el.value.trim())sc[k].lucro=null;
    else{const v=evalExpr(el.value||'0');if(!isFinite(v)||(f!=='lucro'&&v<=-100))return toast('Valor inválido.');sc[k][f]=v}
    b.scen=sc;commit();scenModal();
  });
  m.querySelectorAll('[name=scp]').forEach(el=>el.onchange=()=>{b.scenPick=el.value;commit()});
  $('#scpdf',m).onchange=e=>{b.scenPdf=e.target.checked;commit()};
  $('#screset',m).onclick=()=>{delete b.scen;commit();scenModal()};
  $('#no',m).onclick=()=>{closeModal();render()};
  m.querySelectorAll('[data-mk]').forEach(el=>el.onclick=()=>{
    const sc=scenOf(b)[el.dataset.mk],n=scenBudget(b,sc);
    n.stages.forEach(s=>s.items.forEach(it=>{it.id=uid();it.manual=Math.abs(it.cost-it.base)>0.00001;if(it.shareSrc!=='man'&&it.share!=null)it.shareSrc='man'}));
    Object.assign(n,{id:uid(),name:`${b.name} (${sc.name})`,status:'rasc',archived:false,created:nowISO(),updated:nowISO(),scenPdf:false});delete n.scen;
    createdNote.set(n.id,`Criado a partir do cenário ${sc.name} de "${b.name}"`);
    S.budgets.push(n);S.cur=n.id;closeModal();commit();render();toast(`Orçamento "${n.name}" criado. Ajuste os itens que mudam de especificação.`);
  });
}

/* ---------- comentários internos ---------- */
const cmts=id=>S.comments[id]||(S.comments[id]=[]);
const openCmts=id=>(S.comments[id]||[]).filter(c=>!c.done).length;
const cmtMark=(b,itemId)=>{const n=(S.comments[b.id]||[]).filter(c=>!c.done&&c.item===itemId).length;return n?` <button class="cmark" data-act="pr-cmt" data-item="${itemId}" title="${n} comentário(s) interno(s) em aberto">💬${n}</button>`:''};
function cmtModal(itemId){
  const b=B(),L=cmts(b.id),items=b.stages.flatMap((s,si)=>s.items.map((it,ii)=>({id:it.id,label:`${si+1}.${ii+1} ${it.desc.slice(0,60)}`}))),lab=id=>(items.find(i=>i.id===id)||{}).label||'(item excluído)';
  const rows=L.slice().reverse().map(c=>`<div class="cmt ${c.done?'done':''}"><div class="mut"><b>${esc(c.by)}</b> · ${when(c.at)}${c.item?` · item ${esc(lab(c.item))}`:''}</div><div style="white-space:pre-wrap">${esc(c.text)}</div><div class="bar" style="margin:4px 0 0"><label class="chk"><input type="checkbox" data-cd="${c.id}" ${c.done?'checked':''}> resolvido</label>${c.by===who()?`<button class="btn sm" data-cx="${c.id}">Excluir</button>`:''}</div></div>`).join('');
  const m=modal(`<h3>Comentários internos: ${esc(b.name)}</h3><p class="mut">Anotações da equipe sobre esta proposta. Elas nunca aparecem no PDF nem nas mensagens ao cliente.</p>
  ${userName?'':'<div class="warn">Informe seu nome no botão 👤 da aba Clientes para assinar os comentários.</div>'}
  <label>Sobre<select id="ci"><option value="">A proposta em geral</option>${items.map(i=>`<option value="${i.id}" ${i.id===itemId?'selected':''}>${esc(i.label)}</option>`).join('')}</select></label>
  <label style="margin-top:6px">Comentário<textarea id="ct" rows="3" placeholder="ex.: confirmar com o cliente o padrão do porcelanato"></textarea></label>
  <div class="bar" style="margin-top:8px"><button class="btn pri" id="cadd">Adicionar comentário</button></div>
  <div style="max-height:45vh;overflow:auto">${rows||'<p class="mut">Nenhum comentário ainda.</p>'}</div>
  <div class="bar" style="margin-top:12px"><button class="btn" id="no">Fechar</button></div>`);
  const ct=$('#ct',m);ct.focus();
  $('#cadd',m).onclick=()=>{const t=ct.value.trim();if(!t)return toast('Escreva o comentário.');const item=$('#ci',m).value||null;L.push({id:uid(),at:nowISO(),by:who(),text:t.slice(0,4000),item,done:false});logChange(b.id,[{k:'_cmt',t:'Comentário interno adicionado'+(item?' no item '+lab(item):'')+': '+t.slice(0,80)}]);save();cmtModal(itemId)};
  m.querySelectorAll('[data-cd]').forEach(el=>el.onchange=()=>{const c=L.find(x=>x.id===el.dataset.cd);if(c){c.done=el.checked;save();cmtModal(itemId)}});
  m.querySelectorAll('[data-cx]').forEach(el=>el.onclick=()=>{S.comments[b.id]=L.filter(x=>x.id!==el.dataset.cx);save();cmtModal(itemId)});
  $('#no',m).onclick=()=>{closeModal();if(tab==='orc')render()};
}

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act;if(!/^pr-/.test(a))return;
  e.preventDefault();const b=B();
  if(a==='pr-scen')scenModal();
  else if(a==='pr-cmt')cmtModal(t.dataset.item||null);
  else if(a==='pr-scope'){(async()=>{if((b.scopeText||'').trim()&&!await ask('Substituir o escopo atual pelo gerado a partir das etapas?','Substituir'))return;b.scopeText=scopeAuto(b);commit();propOpen=true;render()})()}
});
document.addEventListener('toggle',e=>{if(e.target.id==='prop')propOpen=e.target.open},true);
