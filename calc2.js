
/* ===== CALCULADORAS: conversor, custos por estado, serviço pronto, reforma, mão de obra, diárias, CUB, CNO, utilidades ===== */
const T_=(k,d)=>{const v=S.calc.tools[k];return v==null?d:v};
const setT=(k,v)=>{S.calc.tools[k]=v;save()};
const num=(s,d=0)=>{let v=evalExpr(String(s==null?'':s));if(!isFinite(v))v=typeof d==='string'?evalExpr(d):d;return isFinite(v)?v:0};
const tin=(k,d,attr='')=>`<input data-tk="${k}" value="${esc(T_(k,d))}" inputmode="decimal" autocomplete="off" ${attr}>`;
const tsel=(k,o,d)=>`<select data-tk="${k}">${o.map(([v,l])=>`<option value="${esc(v)}" ${String(T_(k,d))===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
let toolRedraw=null; /* função que redesenha só os resultados da ferramenta aberta */
document.addEventListener('input',e=>{const el=e.target;if(el.dataset&&el.dataset.tk!=null&&el.tagName==='INPUT'){S.calc.tools[el.dataset.tk]=el.value;save();toolRedraw&&toolRedraw()}});
document.addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.tk!=null&&el.tagName==='SELECT'){S.calc.tools[el.dataset.tk]=el.value;save();(el.dataset.full!=null?()=>CSEC[calcSec]():toolRedraw||(()=>{}))()}});

/* ---------- conversor de medidas ---------- */
const CONV={
  len:['Comprimento',{km:1000,m:1,cm:.01,mm:.001,'pol (")':.0254,'pé (ft)':.3048,jarda:.9144,milha:1609.344,braça:2.2}],
  area:['Área',{'km²':1e6,'ha (hectare)':1e4,'alqueire paulista':24200,'alqueire mineiro/goiano':48400,'alqueire do norte':27225,'m²':1,'cm²':1e-4,'mm²':1e-6,'pé²':.09290304,'pol²':.00064516}],
  vol:['Volume',{'m³':1,'L (litro)':.001,'dm³':.001,'cm³':1e-6,'mL':1e-6,'lata 18 L':.018,'carrinho de mão (60 L)':.06,'saco de cimento (≈35,7 L)':.0357,'galão US':.003785411784,'pé³':.028316846592}],
  mass:['Massa',{t:1000,kg:1,g:.001,'lb (libra)':.45359237,'@ (arroba)':15,'saco de cimento 50 kg':50}],
  pres:['Pressão / tensão',{MPa:1,'kgf/cm²':.0980665,'kN/m² (kPa)':.001,'tf/m²':.00980665,'bar':.1,'psi':.00689475729}],
  force:['Força',{kN:1,N:.001,kgf:.00980665,tf:9.80665}],
  load:['Carga distribuída',{'kN/m':1,'kgf/m':.00980665,'tf/m':9.80665}]
};
function cxConv(){
  const cat=T_('cvcat','len'),[nm,U]=CONV[cat],units=Object.keys(U);
  const from=units.includes(T_('cvfrom'))?T_('cvfrom'):units[1];
  $('#cxbody').innerHTML=`<div class="two"><div><div class="card"><h2>📏 Conversor de unidades</h2><div class="grid"><label>Grandeza<select data-tk="cvcat" data-full>${Object.entries(CONV).map(([k,v])=>`<option value="${k}" ${k===cat?'selected':''}>${v[0]}</option>`).join('')}</select></label><label>Valor${tin('cvval','1')}</label><label>De<select data-tk="cvfrom">${units.map(u=>`<option ${u===from?'selected':''}>${esc(u)}</option>`).join('')}</select></label></div><div id="cvout" style="margin-top:10px"></div></div>
  <div class="card"><h2>📐 Inclinação</h2><div class="grid"><label>Desnível${tin('inh','0,5')}</label><label>Distância horizontal${tin('inl','6')}</label></div><div id="inout" class="mut" style="margin-top:8px"></div></div></div>
  <div><div class="card"><h2>🔁 m² ⇄ m³ (área, espessura e volume)</h2><div class="grid"><label>Área (m²)${tin('m2a','20')}</label><label>Espessura${tin('m2e','5')}</label><label>Unidade da espessura${tsel('m2u',[['cm','cm'],['mm','mm'],['m','m']],'cm')}</label><label>Volume (m³) para converter em área${tin('m3v','1')}</label></div><div id="m2out" style="margin-top:10px"></div></div>
  <div class="card"><h2>⬛ Área e volume de figuras</h2><div class="grid"><label>Figura${tsel('fg',[['ret','Retângulo / paralelepípedo'],['tri','Triângulo / prisma'],['cir','Círculo / cilindro'],['trap','Trapézio'],['cone','Tronco de cone']],'ret')}</label><label>Medida A (m) — comprimento / base / diâmetro / base maior${tin('fa','4')}</label><label>Medida B (m) — largura / altura / — / base menor${tin('fb','3')}</label><label>Altura ou profundidade (m) — para volume${tin('fh','0')}</label></div><div id="fgout" style="margin-top:10px"></div></div></div></div>`;
  toolRedraw=()=>{
    const v=num(T_('cvval','1')),f=$('[data-tk="cvfrom"]').value,base=v*U[f];
    $('#cvout').innerHTML=`<div class="tw"><table><tbody>${units.map(u=>`<tr class="${u===f?'cur':''}"><td>${esc(u)}</td><td class="r"><b>${fmtQ6(+(base/U[u]).toPrecision(8))}</b></td></tr>`).join('')}</tbody></table></div>`;
    const h=num(T_('inh','0,5')),l=num(T_('inl','6'));$('#inout').innerHTML=l>0?`Inclinação: <b>${fmt(h/l*100,2)}%</b> · ângulo <b>${fmt(Math.atan(h/l)*180/Math.PI,2)}°</b> · proporção <b>1:${fmt(l/h,1)}</b> · comprimento na rampa ${fmt(Math.hypot(h,l),3)} m`:'';
    const a=num(T_('m2a','20')),e=num(T_('m2e','5'))*({cm:.01,mm:.001,m:1}[T_('m2u','cm')]),V=num(T_('m3v','1'));
    $('#m2out').innerHTML=`<div class="kpis"><div><small>${fmt(a)} m² × ${fmt(e*100,1)} cm</small><b>${fmtQ(a*e)} m³</b></div><div><small>= em litros</small><b>${fmt(a*e*1000,0)} L</b></div><div><small>${fmtQ(V)} m³ ÷ ${fmt(e*100,1)} cm</small><b>${e>0?fmtQ(V/e):'-'} m²</b></div></div>`;
    const A=num(T_('fa','4')),B_=num(T_('fb','3')),H=num(T_('fh','0')),g=T_('fg','ret');
    const ar={ret:A*B_,tri:A*B_/2,cir:Math.PI*A*A/4,trap:(A+B_)/2*H,cone:0}[g],P={ret:2*(A+B_),cir:Math.PI*A}[g];
    const vol=g==='cone'?Math.PI*H/12*(A*A+A*B_+B_*B_):ar*H;
    $('#fgout').innerHTML=`<div class="kpis">${g!=='cone'?`<div><small>Área</small><b>${fmtQ(ar)} m²</b></div>`:''}${P?`<div><small>Perímetro</small><b>${fmtQ(P)} m</b></div>`:''}${H||g==='cone'?`<div><small>Volume</small><b>${fmtQ(vol)} m³</b></div>`:''}</div><p class="mut">Trapézio: A e B são as bases e “altura” é a distância entre elas. Tronco de cone: A e B são os diâmetros.</p>`;
  };toolRedraw();
}
CSEC.conv=cxConv;

/* ---------- custos de materiais por estado ---------- */
function cxUF(){
  const k=MAT[T_('ufmat')]?T_('ufmat'):'cimento',uf=S.calc.uf,q=norm(T_('ufq',''));
  const rank=UFS.map(u=>[u,SINAPI_M2[u]]).sort((a,b)=>b[1]-a[1]);
  $('#cxbody').innerHTML=`<div class="warn"><b>Como os preços por estado são calculados:</b> preço médio nacional de referência × fator do estado (custo do m² SINAPI/IBGE da UF ÷ média Brasil, ${esc(CREF.date)}). São estimativas para planejar compras; para orçar, use seu fornecedor ou importe a SINAPI do seu estado na aba “SINAPI e backup”. Você pode digitar o seu preço em qualquer material (fica laranja).</div>
  <div class="two"><div class="card"><h2>🗺 Custo do m² por estado (SINAPI/IBGE, out/2026)</h2><div class="tw" style="max-height:62vh"><table><thead><tr><th>UF</th><th class="r">R$/m²</th><th class="r">Fator</th><th class="r">${esc(matName(k))}</th></tr></thead><tbody>${rank.map(([u,v])=>`<tr class="${u===uf?'cur':''}"><td><b>${u}</b> ${esc(UFNOME[u])}</td><td class="r">${fmt(v)}</td><td class="r">${fmt(ufFactor(u),3)}</td><td class="r">${fmt(matPrice(k,u))}</td></tr>`).join('')}<tr class="stage"><td>Brasil</td><td class="r">${fmt(SINAPI_M2.BR)}</td><td class="r">1,000</td><td class="r">${fmt(MAT[k][2])}</td></tr></tbody></table></div>
  <label style="margin-top:8px">Comparar material entre estados<select data-tk="ufmat" data-full>${Object.entries(MAT).map(([x,m])=>`<option value="${x}" ${x===k?'selected':''}>${esc(m[0])} (${esc(m[1])})</option>`).join('')}</select></label></div>
  <div class="card"><div class="bar"><h2 style="margin:0;flex:1">Tabela de materiais em ${esc(UFNOME[uf])}</h2>${ufSel()}</div><input data-tk="ufq" placeholder="Filtrar material" value="${esc(T_('ufq',''))}" style="width:100%;margin-bottom:8px"><div id="ufmats"></div><div class="bar" style="margin-top:8px"><button class="btn" data-act="cx-ufxls">⬇ Excel (27 estados)</button><button class="btn" data-act="cx-ufreset">Apagar meus preços</button></div></div></div>`;
  toolRedraw=()=>{const q=norm(T_('ufq',''));$('#ufmats').innerHTML=`<div class="tw" style="max-height:56vh"><table><thead><tr><th>Material</th><th>Un.</th><th class="r">Brasil</th><th class="r">${esc(uf)} (seu preço)</th></tr></thead><tbody>${Object.entries(MAT).filter(([x,m])=>!q||norm(m[0]).includes(q)).map(([x,m])=>`<tr><td>${esc(m[0])}</td><td>${esc(m[1])}</td><td class="r">${fmt(m[2])}</td><td class="r cx-p ${S.calc.prices[x]!=null?'man':''}"><input data-cp2="${x}" value="${fmt(matPrice(x,uf))}" size="8"></td></tr>`).join('')}</tbody></table></div>`};toolRedraw();
}
CSEC.uf=cxUF;
document.addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.cp2){const v=evalExpr(el.value);if(!el.value.trim())delete S.calc.prices[el.dataset.cp2];else if(isFinite(v)&&v>=0)S.calc.prices[el.dataset.cp2]=v;save();el.parentNode.classList.toggle('man',S.calc.prices[el.dataset.cp2]!=null)}});
CSEC_ACT['cx-ufxls']=()=>{const H=v=>({v,s:1}),rows=[['Material','Un.','Brasil',...UFS].map(H)];Object.entries(MAT).forEach(([x,m])=>rows.push([m[0],m[1],m[2],...UFS.map(u=>Math.round(m[2]*ufFactor(u)*100)/100)]));rows.push(['Custo do m² SINAPI (out/26)','R$/m²',SINAPI_M2.BR,...UFS.map(u=>SINAPI_M2[u])]);download('precos-materiais-por-estado.xlsx',buildXLSX([{name:'Materiais por UF',widths:[48,8,10,...UFS.map(()=>9)],rows}]))};
CSEC_ACT['cx-ufreset']=async()=>{if(await ask('Apagar todos os preços que você digitou nas calculadoras?','Apagar')){S.calc.prices={};save();cxUF()}};

/* ---------- serviço pronto ---------- */
const servPrice=(i,uf)=>{const o=S.calc.serv[i];return o!=null?o:Math.round(SERV_PRONTO[i][2]*ufFactor(uf||S.calc.uf)/5)*5};
function cxPronto(){
  const uf=S.calc.uf,qs=S.calc.tools.sq||{};
  $('#cxbody').innerHTML=`<div class="card"><div class="bar"><h2 style="margin:0;flex:1">🔨 Quanto custa o serviço pronto? (material + mão de obra)</h2>${ufSel()}</div><p class="mut">Preço médio de mercado por unidade com material, mão de obra e lucro do prestador, ajustado para ${esc(UFNOME[uf])}. Informe as quantidades para somar a sua obra. Os preços são editáveis (ficam laranja).</p>
  <div class="tw"><table><thead><tr><th>Serviço</th><th>Un.</th><th class="r">Preço unit. (${esc(uf)})</th><th class="r" style="width:110px">Quantidade</th><th class="r">Total</th></tr></thead><tbody>${SERV_PRONTO.map((s,i)=>`<tr><td>${esc(s[0])}</td><td>${esc(s[1])}</td><td class="r cx-p ${S.calc.serv[i]!=null?'man':''}"><input data-spp="${i}" value="${fmt(servPrice(i))}" size="9"></td><td class="r cx-p"><input data-sq="${i}" value="${esc(qs[i]||'')}" size="7" inputmode="decimal"></td><td class="r" data-stt="${i}"></td></tr>`).join('')}<tr class="stage"><td colspan="4"><b>Total</b></td><td class="r"><b id="sptot"></b></td></tr></tbody></table></div>
  <div class="bar" style="margin-top:10px"><button class="btn gold" data-act="cx-sporc">📋 Lançar no orçamento aberto</button><button class="btn" data-act="cx-spclear">Zerar quantidades</button><span class="mut">Fonte: ${esc(CREF.matSrc)} Valores para obras residenciais comuns, sem projeto, licenças ou itens especiais.</span></div></div>`;
  toolRedraw=()=>{let T=0;SERV_PRONTO.forEach((s,i)=>{const q=num((S.calc.tools.sq||{})[i]),t=q*servPrice(i);T+=t;const c=$(`[data-stt="${i}"]`);if(c)c.textContent=q?fmt(t):''});$('#sptot').textContent=money(T)};toolRedraw();
}
CSEC.pronto=cxPronto;
document.addEventListener('input',e=>{const el=e.target;if(el.dataset&&el.dataset.sq!=null){(S.calc.tools.sq=S.calc.tools.sq||{})[el.dataset.sq]=el.value;save();toolRedraw&&toolRedraw()}});
document.addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.spp!=null){const v=evalExpr(el.value);if(!el.value.trim())delete S.calc.serv[el.dataset.spp];else if(isFinite(v)&&v>=0)S.calc.serv[el.dataset.spp]=v;save();cxPronto()}});
CSEC_ACT['cx-sporc']=()=>{const rows=SERV_PRONTO.map((s,i)=>({n:s[0],u:s[1],q:num((S.calc.tools.sq||{})[i]),p:servPrice(i)})).filter(r=>r.q>0);if(!rows.length)return toast('Informe a quantidade de pelo menos um serviço.');addAvulsos(rows,'Serviços (preço de serviço pronto)',.45,'est');toast(`${rows.length} serviço(s) lançados no orçamento "${B().name}" (divisão M.O./material estimada em 45/55%).`)};
CSEC_ACT['cx-spclear']=()=>{S.calc.tools.sq={};save();cxPronto()};

/* ---------- reforma: parcela e o que dá pra fazer ---------- */
function price(v,i,n){return i?v*i/(1-Math.pow(1+i,-n)):v/n}
const PACOTES=[['Pintura interna completa (casa de 60 m², ≈180 m² de parede)',[[12,180]]],['Troca de piso por porcelanato (40 m²)',[[7,40],[6,40]]],['Reforma completa de banheiro',[[29,1]]],['Reforma de cozinha com bancada',[[30,1]]],['Troca de telhas (70 m²)',[[18,70]]],['Impermeabilização de laje (50 m²)',[[19,50]]],['Forro de PVC na casa toda (50 m²)',[[14,50]]],['Acessibilidade: rampa (6 m²) + barras e banheiro adaptado',[[34,6],[35,4]]],['Energia solar 3 kWp',[[36,3]]],['Muro de 20 m',[[31,20]]],['Calçada / garagem em concreto (30 m²)',[[32,30]]],['Trocar 4 janelas (1,5 m² cada)',[[28,6]]],['Novo quarto de 12 m² (pelo CUB R1-B)',null]];
function pacoteCusto(p){if(!p[1])return 12*cubOf(S.calc.uf,'R1B').v;return p[1].reduce((a,[i,q])=>a+servPrice(i)*q,0)}
function cxReforma(){
  $('#cxbody').innerHTML=`<div class="two"><div><div class="card"><h2>🏡 Quanto fica a parcela?</h2><div class="grid"><label>Valor a financiar (R$)${tin('rfv','30000')}</label><label>Juros ao mês (%)${tin('rfi','0,99')}</label><label>Prazo (meses)${tin('rfn','60')}</label><label>Sistema${tsel('rfs',[['price','Price (parcelas iguais)'],['sac','SAC (parcelas decrescentes)']],'price')}</label></div><div id="rfout" style="margin-top:10px"></div></div>
  <div class="card"><h2>💰 Quanto posso pegar com a parcela que cabe no bolso?</h2><div class="grid"><label>Parcela máxima (R$/mês)${tin('rfp','700')}</label><label>Renda familiar (R$/mês)${tin('rfr','4000')}</label></div><div id="rfout2" style="margin-top:10px"></div></div>
  <div class="card mut"><b>Reforma Casa Brasil (Caixa)</b>: pelas regras divulgadas em jun/2026, renda familiar de até R$ 13 mil, crédito de até R$ 50 mil, prazo de até 72 meses e juros abaixo de 1% ao mês, para material, projeto, assistência técnica e mão de obra (pintura, piso, novos cômodos, portas e janelas, energia solar, acessibilidade). Confirme as condições atuais em <a href="https://www.caixa.gov.br/reformacasabrasil" target="_blank" rel="noopener">caixa.gov.br/reformacasabrasil</a>.</div></div>
  <div class="card"><div class="bar"><h2 style="margin:0;flex:1">🛠 O que dá pra fazer com o valor?</h2>${ufSel()}</div><div id="rfpac"></div></div></div>`;
  toolRedraw=()=>{
    const V=num(T_('rfv','30000')),i=num(T_('rfi','0,99'))/100,n=Math.max(1,Math.round(num(T_('rfn','60')))),sac=T_('rfs','price')==='sac';
    let p1,pn,tot;if(sac){const a=V/n;p1=a+V*i;pn=a+a*i;tot=V+i*a*n*(n+1)/2}else{p1=pn=price(V,i,n);tot=p1*n}
    $('#rfout').innerHTML=`<div class="kpis"><div><small>${sac?'1ª parcela':'Parcela'}</small><b>${money(p1)}</b></div>${sac?`<div><small>Última parcela</small><b>${money(pn)}</b></div>`:''}<div><small>Total pago</small><b>${money(tot)}</b></div><div><small>Juros no total</small><b>${money(tot-V)}</b></div><div><small>Juros ao ano</small><b>${fmt((Math.pow(1+i,12)-1)*100,2)}%</b></div></div>`;
    const P=num(T_('rfp','700')),R=num(T_('rfr','4000')),Vmax=i?P*(1-Math.pow(1+i,-n))/i:P*n;
    $('#rfout2').innerHTML=`<div class="kpis"><div><small>Valor possível em ${n} meses</small><b>${money(Vmax)}</b></div><div><small>Comprometimento da renda</small><b>${R?fmt(P/R*100,1)+'%':'-'}</b></div></div>${R&&P/R>.3?'<p class="warn">A parcela passa de 30% da renda: bancos costumam recusar ou reduzir o valor.</p>':''}`;
    const budget=Math.max(V,0);let rest=budget;const L=PACOTES.map(p=>({n:p[0],c:pacoteCusto(p)})).sort((a,b)=>a.c-b.c);
    const pick=new Set();for(const x of L){if(x.c<=rest){pick.add(x.n);rest-=x.c}}
    $('#rfpac').innerHTML=`<p>Com <b>${money(budget)}</b> em ${esc(UFNOME[S.calc.uf])} (preços de serviço pronto):</p><div class="tw"><table><thead><tr><th>Obra</th><th class="r">Custo estimado</th><th>Cabe sozinha?</th><th>Combinação sugerida</th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(x.n)}</td><td class="r">${money(x.c)}</td><td>${x.c<=budget?'✔ sim':'✘ não'}</td><td>${pick.has(x.n)?'✔':''}</td></tr>`).join('')}</tbody></table></div><p class="mut">Combinação: soma das obras mais baratas que cabem no valor (sobra ${money(rest)}). Ajuste os preços em “Serviço pronto”.</p>`;
  };toolRedraw();
}
CSEC.reforma=cxReforma;

/* ---------- mão de obra: encargos, desoneração, homem-hora ---------- */
const REGIMES={nao:['Não desonerado (INSS 20% sobre a folha)',.20,0],t26:['Transição 2026 (INSS 10% + CPRB 2,7% da receita)',.10,2.7],des:['Desonerado integral (INSS 0% + CPRB 4,5%) — regra até 2024',0,4.5]};
const MO_PROD=[['Alvenaria de bloco cerâmico','m²',[['Pedreiro',.75],['Servente / ajudante',.45]]],['Chapisco','m²',[['Pedreiro',.1],['Servente / ajudante',.1]]],['Reboco / massa única','m²',[['Pedreiro',.6],['Servente / ajudante',.6]]],['Contrapiso','m²',[['Pedreiro',.35],['Servente / ajudante',.35]]],['Piso cerâmico','m²',[['Azulejista / ladrilheiro',.5],['Servente / ajudante',.25]]],['Porcelanato','m²',[['Azulejista / ladrilheiro',.7],['Servente / ajudante',.35]]],['Pintura (massa + 2 demãos)','m²',[['Pintor',.45],['Servente / ajudante',.1]]],['Forro de PVC','m²',[['Gesseiro / drywall',.4],['Servente / ajudante',.2]]],['Telhado cerâmico (estrutura + telha)','m²',[['Carpinteiro',.6],['Servente / ajudante',.6]]],['Forma de madeira','m²',[['Carpinteiro',1],['Servente / ajudante',.3]]],['Armação de aço','kg',[['Armador',.08],['Servente / ajudante',.02]]],['Concreto (preparo e lançamento manual)','m³',[['Pedreiro',1.5],['Servente / ajudante',6]]],['Ponto elétrico','un',[['Eletricista',1.2],['Servente / ajudante',.6]]],['Ponto hidráulico','un',[['Encanador / bombeiro hidráulico',1.8],['Servente / ajudante',.9]]]];
function encargos(reg,hor){
  const T=S.calc.tools,inss=REGIMES[reg][1],A=num(T.encA,hor?'16,8':'16,8')/100+inss,B_=num(T[hor?'encBh':'encBm'],hor?'45':'18')/100,C=num(T[hor?'encCh':'encCm'],hor?'15,6':'9,6')/100;
  return A+B_+C+A*B_;
}
function hh(prof,reg){
  const T=S.calc.tools,hor=T_('mohor','h')==='h',sal=num(T['sal_'+prof],SALBASE[prof]||2500),hrs=num(T_('mohrs','220'),220),comp=num(T_('mocomp','6,50'),0);
  const base=sal/hrs,e=encargos(reg,hor);return {base,e,custo:base*(1+e)+comp,comp};
}
function cxMO(){
  const profs=Object.keys(SALBASE),p=T_('moprof','Pedreiro');
  $('#cxbody').innerHTML=`<div class="two"><div><div class="card"><h2>👷 Custo da mão de obra com encargos (homem-hora)</h2><div class="grid"><label>Profissional${tsel('moprof',profs.map(x=>[x,x]),'Pedreiro')}</label><label>Salário mensal (R$)<input data-sal="${esc(p)}" value="${esc(S.calc.tools['sal_'+p]!=null?S.calc.tools['sal_'+p]:fmt(SALBASE[p]))}" inputmode="decimal"></label><label>Horas por mês${tin('mohrs','220')}</label><label>Tipo de contrato${tsel('mohor',[['h','Horista (obra)'],['m','Mensalista']],'h')}</label><label>Regime da empresa${tsel('moreg',Object.entries(REGIMES).map(([k,v])=>[k,v[0]]),'t26')}</label><label>Custos complementares (R$/h)${tin('mocomp','6,50')}<span class="mut">alimentação, transporte, EPI, ferramentas, exames, seguro</span></label></div><div id="moout" style="margin-top:10px"></div></div>
  <div class="card"><h2>Quanto custa a mão de obra de um serviço</h2><div class="grid"><label>Serviço${tsel('mosv',MO_PROD.map((s,i)=>[i,s[0]+' ('+s[1]+')']),'0')}</label><label>Quantidade${tin('mosq','50')}</label></div><div id="mosvout" style="margin-top:10px"></div><p class="mut">Produtividades (horas por unidade) de referência aproximada; para orçamento oficial use a composição SINAPI.</p></div></div>
  <div><div class="card"><h2>Encargos sociais (editáveis)</h2><div class="grid"><label>Grupo A sem INSS (%)${tin('encA','16,8')}<span class="mut">SESI/SESC, SENAI, INCRA, SEBRAE, salário-educação, RAT, FGTS</span></label><label>Grupo B horista (%)${tin('encBh','45')}<span class="mut">DSR, feriados, férias + 1/3, 13º, faltas, auxílio-enfermidade</span></label><label>Grupo C horista (%)${tin('encCh','15,6')}<span class="mut">aviso prévio, multa do FGTS, indenizações</span></label><label>Grupo B mensalista (%)${tin('encBm','18')}</label><label>Grupo C mensalista (%)${tin('encCm','9,6')}</label></div><div id="moenc" style="margin-top:10px"></div>
  <p class="mut">Total = A + B + C + A×B (grupo D, incidência de A sobre B). Com os padrões, o total fica perto dos percentuais da SINAPI (≈114% horista não desonerado e ≈85% desonerado). <b>Folha desonerada:</b> a empresa troca parte do INSS patronal de 20% pela CPRB sobre a receita bruta. Pela Lei 14.973/2024, em 2026 vale INSS de 10% na folha + CPRB reduzida (2,7% para a construção civil); em 2027 a CPRB cai mais e em 2028 acaba. A CPRB entra no BDI (aba BDI e Impostos), não no custo da hora.</p></div></div></div>`;
  toolRedraw=()=>{
    const p=T_('moprof','Pedreiro'),reg=T_('moreg','t26'),r=hh(p,reg),hor=T_('mohor','h')==='h';
    $('#moout').innerHTML=`<div class="kpis"><div><small>Salário-hora</small><b>${money(r.base)}</b></div><div><small>Encargos sociais</small><b>${fmt(r.e*100,2)}%</b></div><div><small>Homem-hora (com encargos e complementares)</small><b>${money(r.custo)}</b></div><div><small>Custo do dia (8,8 h)</small><b>${money(r.custo*8.8)}</b></div><div><small>Custo do mês para a empresa</small><b>${money(r.custo*num(T_('mohrs','220'),220))}</b></div></div>
    <div class="tw" style="margin-top:8px"><table><thead><tr><th>Regime</th><th class="r">Encargos</th><th class="r">Homem-hora</th><th class="r">CPRB sobre a receita</th></tr></thead><tbody>${Object.entries(REGIMES).map(([k,v])=>{const x=hh(p,k);return `<tr class="${k===reg?'cur':''}"><td>${esc(v[0])}</td><td class="r">${fmt(x.e*100,2)}%</td><td class="r">${money(x.custo)}</td><td class="r">${fmt(v[2],1)}%</td></tr>`}).join('')}</tbody></table></div>`;
    $('#moenc').innerHTML=`<div class="kpis">${Object.entries(REGIMES).map(([k,v])=>`<div><small>${esc(v[0].split(' (')[0])} · ${hor?'horista':'mensalista'}</small><b>${fmt(encargos(k,hor)*100,2)}%</b></div>`).join('')}</div>`;
    const s=MO_PROD[+T_('mosv','0')]||MO_PROD[0],q=num(T_('mosq','50'));let tot=0;
    const rows=s[2].map(([pf,h])=>{const x=hh(pf,reg);const t=x.custo*h*q;tot+=t;return `<tr><td>${esc(pf)}</td><td class="r">${fmt(h,2)} h/${esc(s[1])}</td><td class="r">${fmt(h*q,1)} h</td><td class="r">${money(x.custo)}</td><td class="r">${money(t)}</td></tr>`}).join('');
    $('#mosvout').innerHTML=`<div class="tw"><table><thead><tr><th>Profissional</th><th class="r">Produtividade</th><th class="r">Horas</th><th class="r">Homem-hora</th><th class="r">Total</th></tr></thead><tbody>${rows}<tr class="stage"><td colspan="4">Mão de obra de ${fmt(q,2)} ${esc(s[1])} (${fmt(tot/(q||1))} por ${esc(s[1])})</td><td class="r"><b>${money(tot)}</b></td></tr></tbody></table></div><p class="mut">Prazo com 1 equipe: ≈ ${fmt(Math.max(...s[2].map(x=>x[1]))*q/8.8,1)} dias úteis.</p>`;
  };toolRedraw();
}
CSEC.mo=cxMO;
document.addEventListener('input',e=>{const el=e.target;if(el.dataset&&el.dataset.sal!=null){S.calc.tools['sal_'+el.dataset.sal]=el.value;save();toolRedraw&&toolRedraw()}});
document.addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.tk==='moprof'&&calcSec==='mo')cxMO()});

/* ---------- diárias por estado ---------- */
const diaria=(prof,uf)=>{const o=S.calc.dia[uf+'|'+prof];if(o!=null)return o;const b=(S.calc.dia['BR|'+prof]!=null?S.calc.dia['BR|'+prof]:(DIARIA.find(x=>x[0]===prof)||[0,0])[1]);return Math.round(b*ufFactor(uf)/5)*5};
function cxDia(){
  const vw=T_('diavw','uf'),uf=S.calc.uf,prof=T_('diaprof','Pedreiro');
  const head=`<div class="warn">Diárias de referência: média nacional de mercado (dez/2026, estimativa) × fator do estado (SINAPI/IBGE). Variam muito por cidade, experiência e se o profissional fornece ferramentas. Digite os valores da sua região: ficam salvos e laranja.</div><div class="bar"><div class="seg">${[['uf','Por estado'],['prof','Por profissional (27 estados)']].map(([k,l])=>`<button class="${vw===k?'on':''}" data-act="cx-diavw" data-v="${k}">${l}</button>`).join('')}</div>${vw==='uf'?ufSel():`<label class="chk">Profissional ${tsel('diaprof',DIARIA.map(d=>[d[0],d[0]]),'Pedreiro').replace('<select','<select data-full')}</label>`}<span style="flex:1"></span><button class="btn" data-act="cx-diaxls">⬇ Excel (todos os estados)</button></div>`;
  const cell=(p,u)=>`<td class="r cx-p ${S.calc.dia[u+'|'+p]!=null?'man':''}"><input data-dia="${esc(u+'|'+p)}" value="${fmt(diaria(p,u))}" size="7"></td>`;
  const body=vw==='uf'?`<div class="tw"><table><thead><tr><th>Profissional</th><th class="r">Diária (${esc(uf)})</th><th class="r">Hora (8,8 h)</th><th class="r">Semana (5,5 dias)</th><th class="r">Mês (22 dias)</th><th class="r">Homem-hora CLT c/ encargos*</th></tr></thead><tbody>${DIARIA.map(([p])=>{const d=diaria(p,uf);return `<tr><td>${esc(p)}</td>${cell(p,uf)}<td class="r">${fmt(d/8.8)}</td><td class="r">${fmt(d*5.5)}</td><td class="r">${fmt(d*22)}</td><td class="r mut">${money(hh(p,T_('moreg','t26')).custo)}</td></tr>`}).join('')}</tbody></table></div><p class="mut">* Comparação com o custo de um empregado registrado (aba Mão de obra, salário de referência ${esc('nacional')}). Diarista autônomo não tem encargos da empresa, mas a contratação recorrente pode gerar vínculo.</p>`
   :`<div class="tw"><table><thead><tr><th>Estado</th><th class="r">Diária de ${esc(prof)}</th><th class="r">Hora</th><th class="r">Mês (22 dias)</th></tr></thead><tbody>${UFS.map(u=>`<tr class="${u===uf?'cur':''}"><td><b>${u}</b> ${esc(UFNOME[u])}</td>${cell(prof,u)}<td class="r">${fmt(diaria(prof,u)/8.8)}</td><td class="r">${fmt(diaria(prof,u)*22)}</td></tr>`).join('')}</tbody></table></div>`;
  $('#cxbody').innerHTML=head+body;toolRedraw=null;
}
CSEC.dia=cxDia;
CSEC_ACT['cx-diavw']=t=>{setT('diavw',t.dataset.v);cxDia()};
CSEC_ACT['cx-diaxls']=()=>{const H=v=>({v,s:1}),rows=[['Profissional',...UFS].map(H)];DIARIA.forEach(([p])=>rows.push([p,...UFS.map(u=>diaria(p,u))]));download('diarias-por-estado.xlsx',buildXLSX([{name:'Diárias',widths:[32,...UFS.map(()=>8)],rows}]))};
document.addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.dia){const v=evalExpr(el.value);if(!el.value.trim())delete S.calc.dia[el.dataset.dia];else if(isFinite(v)&&v>=0)S.calc.dia[el.dataset.dia]=v;save();cxDia()}});

/* ---------- orçamento pelo CUB ---------- */
const CUB_AREAS=[['Área privativa coberta (padrão)',1],['Garagem coberta',.75],['Varanda / sacada',.75],['Área de serviço descoberta',.5],['Terraço / área descoberta',.5],['Quintal, calçadas e jardins',.2],['Barrilete / casa de máquinas / caixa d’água',.6]];
const CUB_EXTRA=[['Fundações especiais',5],['Projetos, aprovações e taxas',5],['Instalações especiais (elevador, solar, piscina)',0],['Muro e urbanização',3],['Administração e lucro (BDI)',20]];
const CUB_ETAPAS=[['Serviços preliminares',3],['Infraestrutura / fundações',6],['Estrutura (supraestrutura)',16],['Alvenaria e vedações',9],['Cobertura e impermeabilização',7],['Instalações elétricas',6],['Instalações hidrossanitárias',7],['Esquadrias e vidros',9],['Revestimentos de parede e teto',11],['Pisos',9],['Pintura',6],['Louças, metais e acabamentos',7],['Limpeza e entrega',4]];
function cxCUB(){
  const uf=S.calc.uf,pd=T_('cubp','R1N'),c=cubOf(uf,pd);
  $('#cxbody').innerHTML=`<div class="two"><div><div class="card"><div class="bar"><h2 style="margin:0;flex:1">🏢 Orçamento rápido pelo CUB</h2>${ufSel()}</div><div class="grid"><label>Padrão (NBR 12721)${tsel('cubp',Object.entries(CUB_PAD),'R1N').replace('<select','<select data-full')}</label><label>CUB/m² (R$)<input id="cubv" value="${fmt(c.v)}" inputmode="decimal"><span class="mut">${esc(c.src)}${c.est?' — confira no Sinduscon do estado':''}</span></label></div>
  <h3 style="font-size:13px;margin:12px 0 6px">Áreas da obra (coeficientes de equivalência editáveis)</h3><div class="tw"><table><thead><tr><th>Ambiente</th><th class="r">Área (m²)</th><th class="r">Coeficiente</th></tr></thead><tbody>${CUB_AREAS.map(([n,k],i)=>`<tr><td>${esc(n)}</td><td class="r cx-p">${tin('cuba'+i,i?'0':'100','size="7"')}</td><td class="r cx-p">${tin('cubk'+i,fmt(k),'size="5"')}</td></tr>`).join('')}</tbody></table></div>
  <h3 style="font-size:13px;margin:12px 0 6px">O que o CUB não inclui (% sobre o custo)</h3><div class="grid">${CUB_EXTRA.map(([n,p],i)=>`<label>${esc(n)}${tin('cubx'+i,fmt(p,0))}</label>`).join('')}</div></div></div>
  <div><div class="card"><h2>Resultado</h2><div id="cubout"></div><div class="bar" style="margin-top:10px"><button class="btn gold" data-act="cx-cuborc">📋 Lançar etapas no orçamento aberto</button></div><p class="mut">O CUB (Lei 4.591/64, NBR 12721) é o custo por m² de projetos-padrão; não inclui terreno, fundações especiais, elevadores, projetos, taxas, remuneração do construtor nem itens de luxo. Serve para estimativa inicial e para a regularização da obra (CNO/SERO).</p></div></div></div>`;
  toolRedraw=()=>{
    const cv=num($('#cubv').value,c.v);let Aeq=0,Ar=0;CUB_AREAS.forEach((x,i)=>{const a=num(T_('cuba'+i,i?'0':'100')),k=num(T_('cubk'+i,fmt(x[1])));Ar+=a;Aeq+=a*k});
    const base=Aeq*cv,ex=CUB_EXTRA.reduce((s,x,i)=>s+num(T_('cubx'+i,fmt(x[1],0))),0),tot=base*(1+ex/100);
    S.calc.tools._cub={tot,base};
    $('#cubout').innerHTML=`<div class="kpis"><div><small>Área real</small><b>${fmt(Ar)} m²</b></div><div><small>Área equivalente</small><b>${fmt(Aeq)} m²</b></div><div><small>Custo pelo CUB</small><b>${money(base)}</b></div><div><small>Total com extras (+${fmt(ex,1)}%)</small><b>${money(tot)}</b></div><div><small>Por m² real</small><b>${money(Ar?tot/Ar:0)}</b></div></div>
    <div class="tw" style="margin-top:8px"><table><thead><tr><th>Etapa (distribuição típica)</th><th class="r">%</th><th class="r">Valor</th></tr></thead><tbody>${CUB_ETAPAS.map(([n,p])=>`<tr><td>${esc(n)}</td><td class="r">${p}%</td><td class="r">${money(base*p/100)}</td></tr>`).join('')}${CUB_EXTRA.map((x,i)=>{const p=num(T_('cubx'+i,fmt(x[1],0)));return p?`<tr><td>${esc(x[0])}</td><td class="r">+${fmt(p,1)}%</td><td class="r">${money(base*p/100)}</td></tr>`:''}).join('')}</tbody></table></div>`;
  };toolRedraw();
}
CSEC.cub=cxCUB;
document.addEventListener('change',e=>{if(e.target.id==='cubv'){const v=evalExpr(e.target.value);const k=S.calc.uf+T_('cubp','R1N');if(isFinite(v)&&v>0)S.calc.cub[k]=v;else delete S.calc.cub[k];save();cxCUB()}});
CSEC_ACT['cx-cuborc']=()=>{const c=S.calc.tools._cub;if(!c||!c.base)return toast('Informe as áreas.');const rows=CUB_ETAPAS.map(([n,p])=>({n:n+' (estimativa CUB)',u:'vb',q:1,p:round2(c.base*p/100)}));CUB_EXTRA.forEach((x,i)=>{const p=num(T_('cubx'+i,fmt(x[1],0)));if(p&&!/BDI/.test(x[0]))rows.push({n:x[0],u:'vb',q:1,p:round2(c.base*p/100)})});addAvulsos(rows,'Estimativa pelo CUB',.4,'est');toast('Etapas lançadas no orçamento "'+B().name+'". O BDI é aplicado pela aba BDI e Impostos.')};

/* ---------- CNO da obra ---------- */
const CNO_F=[['nome','Nome / identificação da obra'],['resp','Responsável (proprietário, dono da obra ou empresa)'],['doc','CPF / CNPJ do responsável'],['end','Endereço completo da obra'],['cep','CEP'],['mat','Matrícula do imóvel / inscrição imobiliária'],['tipo','Tipo de obra (construção, acréscimo, reforma, demolição)'],['dest','Destinação (residencial unifamiliar, multifamiliar, comercial…)'],['area','Área total (m²)'],['areac','Área a construir / reformar (m²)'],['inicio','Data de início'],['alvara','Nº do alvará / licença'],['art','ART / RRT do responsável técnico'],['cno','Nº do CNO (depois de cadastrado)']];
function cxCNO(){
  const L=S.calc.cno,sel=Math.min(+T_('cnosel',0)||0,Math.max(0,L.length-1)),o=L[sel];
  $('#cxbody').innerHTML=`<div class="two"><div><div class="card"><h2>🪪 CNO — Cadastro Nacional de Obras</h2><p>O CNO (Receita Federal) substituiu a matrícula CEI. É obrigatório para obras de construção civil e deve ser feito em até <b>30 dias do início</b> da obra, pelo responsável (pessoa física ou empresa).</p>
  <ol><li>Junte os dados ao lado (ficha da obra).</li><li>Cadastre em <a href="https://www.gov.br/pt-br/servicos/inscrever-ou-atualizar-cadastro-de-obra-de-construcao-civil" target="_blank" rel="noopener">gov.br › Inscrever ou atualizar cadastro de obra</a> (conta gov.br prata ou ouro, ou e-CAC).</li><li>Durante a obra: empresas informam os trabalhadores no eSocial e a DCTFWeb vinculados ao CNO.</li><li>No fim: aferição no <a href="https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/manuais/manual-do-sero" target="_blank" rel="noopener">SERO</a> (Serviço Eletrônico para Aferição de Obras), pagamento do INSS devido e <a href="https://www.gov.br/pt-br/servicos/emitir-certidao-de-regularidade-fiscal-de-obra" target="_blank" rel="noopener">certidão de regularidade da obra</a> para averbar no cartório.</li></ol>
  <p class="mut">Consulte também: <a href="https://www.gov.br/pt-br/servicos/consultar-cadastro-de-obra-de-construcao-civil" target="_blank" rel="noopener">consultar CNO</a>. A base do INSS da obra (IN RFB 2.021/2021) usa a área, o tipo e o VAU (valor por m² derivado do CUB): use a aba “Orçamento CUB” para estimar o custo.</p>
  <h3 style="font-size:13px">Documentos que costumam ser pedidos</h3><ul class="mut"><li>Alvará / licença de construção e projeto aprovado</li><li>ART (CREA) ou RRT (CAU)</li><li>Matrícula ou documento de posse do imóvel</li><li>Contrato de empreitada, se houver</li><li>Notas fiscais de serviços e materiais (para a aferição)</li><li>Habite-se, no encerramento</li></ul></div></div>
  <div><div class="card"><div class="bar"><h2 style="margin:0;flex:1">Ficha da obra</h2>${L.length?`<select id="cnosel">${L.map((x,i)=>`<option value="${i}" ${i===sel?'selected':''}>${esc(x.nome||'Obra '+(i+1))}</option>`).join('')}</select>`:''}<button class="btn" data-act="cx-cnonew">+ Nova ficha</button></div>
  ${o?`<div class="grid">${CNO_F.map(([k,l])=>`<label class="${['end','resp'].includes(k)?'wide':''}">${esc(l)}<input data-cno="${k}" value="${esc(o[k]||'')}" ${k==='inicio'?'type="date"':''}></label>`).join('')}</div><div id="cnoprazo" style="margin-top:8px"></div><div class="bar" style="margin-top:10px"><button class="btn" data-act="cx-cnofill">Preencher com o orçamento aberto</button><button class="btn" data-act="cx-cnotxt">⬇ Baixar ficha (.txt)</button><button class="btn" data-act="cx-cnodel">Excluir ficha</button></div>`:'<p class="mut">Crie uma ficha para guardar os dados da obra e o número do CNO.</p>'}</div></div></div>`;
  toolRedraw=null;cnoPrazo();
}
function cnoPrazo(){const o=S.calc.cno[+T_('cnosel',0)||0],b=$('#cnoprazo');if(!o||!b)return;if(!o.inicio){b.innerHTML='';return}const d=new Date(o.inicio+'T12:00:00');d.setDate(d.getDate()+30);const late=new Date()>d&&!o.cno;b.innerHTML=`<div class="${late?'warn':'ok'}">Prazo para o CNO: até <b>${d.toLocaleDateString('pt-BR')}</b>${o.cno?' · cadastrado: '+esc(o.cno):late?' · <b>prazo vencido</b>':''}.</div>`}
CSEC.cno=cxCNO;
CSEC_ACT['cx-cnonew']=()=>{S.calc.cno.push({nome:'Nova obra'});setT('cnosel',S.calc.cno.length-1);cxCNO()};
CSEC_ACT['cx-cnodel']=async()=>{const i=+T_('cnosel',0)||0;if(await ask('Excluir esta ficha de CNO?','Excluir')){S.calc.cno.splice(i,1);setT('cnosel',0);cxCNO()}};
CSEC_ACT['cx-cnofill']=()=>{const o=S.calc.cno[+T_('cnosel',0)||0],b=B();if(!o)return;const c=typeof clientOf==='function'?clientOf(b):null;Object.assign(o,{nome:o.nome&&o.nome!=='Nova obra'?o.nome:b.name,resp:o.resp||(c?c.name:b.client)||'',doc:o.doc||(c?c.doc:b.clientDoc)||'',end:o.end||b.place||''});save();cxCNO()};
CSEC_ACT['cx-cnotxt']=()=>{const o=S.calc.cno[+T_('cnosel',0)||0];if(!o)return;download('ficha-cno-'+fileSafe(o.nome)+'.txt','FICHA DA OBRA PARA O CNO\r\n\r\n'+CNO_F.map(([k,l])=>l+': '+(o[k]||'')).join('\r\n')+'\r\n\r\nCadastro: https://www.gov.br/pt-br/servicos/inscrever-ou-atualizar-cadastro-de-obra-de-construcao-civil\r\n','text/plain')};
document.addEventListener('change',e=>{const el=e.target;if(el.id==='cnosel'){setT('cnosel',+el.value);cxCNO()}else if(el.dataset&&el.dataset.cno){const o=S.calc.cno[+T_('cnosel',0)||0];if(o){o[el.dataset.cno]=el.value;save();if(el.dataset.cno==='nome'){const op=$(`#cnosel option[value="${+T_('cnosel',0)||0}"]`);if(op)op.textContent=el.value}cnoPrazo()}}});

/* ---------- utilidades e medidas ---------- */
function cxUtil(){
  const T=(t,h,r)=>`<div class="card"><h2>${t}</h2><div class="tw"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(l=>`<tr>${l.map((x,i)=>`<td class="${i?'r':''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  $('#cxbody').innerHTML=`<div class="two"><div>
  ${T('Pesos e volumes de referência',['Material','Valor'],[['Saco de cimento','50 kg ≈ 35,7 L (1.400 kg/m³)'],['Lata padrão','18 L'],['Carrinho de mão (padrão)','≈ 60 L (0,06 m³)'],['Areia seca / úmida','1.500 / 1.300 kg/m³ (inchamento até 30%)'],['Brita','1.400 a 1.500 kg/m³'],['Concreto simples / armado','2.400 / 2.500 kg/m³'],['Argamassa','≈ 2.000 kg/m³'],['Aço','7.850 kg/m³'],['Água','1.000 kg/m³'],['Madeira (pinus / eucalipto)','≈ 500 / 800 kg/m³'],['Alvenaria de bloco cerâmico (com reboco)','≈ 130 a 160 kg/m²'],['Telhado cerâmico (telha + madeira)','≈ 70 a 90 kg/m²']])}
  ${T('Blocos e tijolos por m² (junta de 1 cm)',['Bloco','Peças/m²'],BLOCOPT.map(([k,n])=>{const b=BLOCOS[k],j=k==='cel'?.3:k==='eco'?.1:1;return [esc(n),fmt(1e4/((b[1]+j)*(b[2]+j)),1)]}))}
  ${T('Peso do aço (CA-50 / CA-60)',['Bitola','kg/m','Barra de 12 m'],BITOLAS.map(([n,d])=>[n,fmt(kgm(d),3),fmt(kgm(d)*12,2)+' kg']))}
  </div><div>
  ${T('Alturas usuais de instalação (do piso acabado)',['Ponto','Altura'],[['Tomada baixa','0,30 m'],['Tomada média (bancadas)','1,10 a 1,20 m'],['Tomada alta / ar-condicionado','2,00 a 2,20 m'],['Interruptor','1,10 m (rota acessível: 0,60 a 1,00 m)'],['Chuveiro','2,10 a 2,20 m'],['Registro do chuveiro','1,10 m'],['Lavatório (borda)','0,80 a 0,85 m'],['Bancada de cozinha','0,90 m'],['Ponto da máquina de lavar','0,90 m (esgoto 0,60 m)'],['Saída de esgoto da bacia','0,25 a 0,30 m da parede acabada'],['Quadro de distribuição','1,50 m (centro)']])}
  ${T('Medidas mínimas usuais',['Item','Medida'],[['Porta acessível (vão livre)','0,80 m'],['Corredor de rota acessível','0,90 m (até 4 m) a 1,20 m'],['Área de giro de cadeira de rodas','Ø 1,50 m'],['Pé-direito de sala e quarto','2,50 a 2,70 m (código de obras local)'],['Pé-direito de banheiro e cozinha','2,20 a 2,50 m'],['Escada: espelho / piso','16 a 18 cm / 28 a 32 cm (Blondel 63–65 cm)'],['Guarda-corpo','1,10 m, vãos ≤ 11 cm'],['Corrimão','0,92 m (e 0,70 m em rota acessível)'],['Rampa acessível','até 8,33% (1:12) com patamares de 1,20 m']])}
  ${T('Prazos de cura e desforma (referência NBR 14931 / NBR 15696)',['Elemento','Prazo'],[['Faces laterais de vigas e pilares','3 dias'],['Fundo de lajes e vigas (mantendo escoras)','14 dias'],['Retirada total das escoras','21 a 28 dias'],['Cura úmida do concreto','mínimo 7 dias'],['Chapisco antes do emboço','3 dias'],['Emboço / reboco antes da pintura','28 dias (ou conforme o fabricante)'],['Contrapiso antes do piso','7 a 14 dias'],['Impermeabilização: teste de estanqueidade','72 horas']])}
  ${T('Perdas médias usadas nas calculadoras',['Serviço','Perda'],CALCS.filter(c=>c.loss).map(c=>[esc(c.n),c.loss+'%']))}
  </div></div>`;toolRedraw=null;
}
CSEC.util=cxUtil;
