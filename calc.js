
/* ===== CALCULADORAS DE MATERIAIS POR SERVIÇO ===== */
const LENU={m:1,cm:.01,mm:.001},AREAU={'m²':1,'cm²':1e-4,'ha':10000},VOLU={'m³':1,'L':.001};
const ceil=x=>Math.ceil(x-1e-9);
const F={
  len:(k,l,d,u='m')=>({k,l,t:'len',d,u}),area:(k,l,d)=>({k,l,t:'area',d,u:'m²'}),vol:(k,l,d)=>({k,l,t:'vol',d,u:'m³'}),
  n:(k,l,d,u='')=>({k,l,t:'n',d,u}),sel:(k,l,o,d)=>({k,l,t:'sel',o,d:d==null?o[0][0]:d}),chk:(k,l,d)=>({k,l,t:'chk',d:!!d}),
  note:(l)=>({t:'note',l})
};
/* argamassa por traço em volume cimento:cal:areia */
function argam(V,c,cal,a){const ar=V*1.05;return [{k:'cimento',q:ar*c/a*1420/50},...(cal?[{k:'cal',q:ar*cal/a*600/20}]:[]),{k:'areia',q:ar}]}
const TRACOS=[['1:0:3','1:3 (cimento e areia: chapisco, contrapiso forte)'],['1:0:4','1:4 (contrapiso, assentamento de piso)'],['1:0:5','1:5 (contrapiso comum)'],['1:2:8','1:2:8 (assentamento e reboco com cal)'],['1:2:9','1:2:9 (reboco interno)'],['1:1:6','1:1:6 (assentamento estrutural / reboco externo)'],['1:0.5:4.5','1:0,5:4,5 (alvenaria estrutural)']];
const tr=s=>s.split(':').map(Number);
/* concreto: traço em massa por fck (referência; dosagem experimental recomendada) */
const FCK={10:[3.5,4.5,.80],15:[2.8,3.6,.65],20:[2.3,3.0,.58],25:[2.0,2.7,.52],30:[1.6,2.4,.46],35:[1.4,2.2,.42]};
function concMix(fck){const [a,p,x]=FCK[fck];const C=1000/(1/3.1+a/2.63+p/2.7+x);return {a,p,x,C,ar:a*C/1500,br:p*C/1450,ag:x*C}}
function concreto(V,fck,us){
  fck=+fck||25;if(us)return [{k:'concusin',q:V,n:`Concreto usinado fck ${fck} MPa`,pm:1+(fck-25)*.02}];
  const m=concMix(fck);return [{k:'cimento',q:V*m.C/50},{k:'areia',q:V*m.ar},{k:'brita',q:V*m.br}];
}
const FCKOPT=[['20','C20 (20 MPa)'],['25','C25 (25 MPa)'],['30','C30 (30 MPa)'],['15','C15 (15 MPa, não estrutural)'],['35','C35 (35 MPa)'],['10','C10 (magro / lastro)']];
const BIT=[['5','5,0 mm'],['6.3','6,3 mm'],['8','8,0 mm'],['10','10 mm'],['12.5','12,5 mm'],['16','16 mm'],['20','20 mm'],['25','25 mm']];
/* aço: lista [[bitola mm, metros]] já com perdas aplicadas */
function aco(list,L){
  const by={};list.forEach(([d,m])=>{if(m>0)by[d]=(by[d]||0)+m*L});
  const out=[];let kg=0;
  Object.keys(by).sort((a,b)=>a-b).forEach(d=>{const k=by[d]*kgm(+d);kg+=k;out.push({k:'aco',q:k,nl:1,n:`Aço Ø ${String(d).replace('.',',')} mm — ${fmt(by[d],1)} m (${ceil(by[d]/12)} barras de 12 m)`})});
  if(kg)out.push({k:'arame',q:kg*.02,nl:1});return out;
}
const estribo=(b,h)=>2*(b+h)-.1; /* comprimento de um estribo (m), cobrimento 2,5 cm + ganchos */
function forma(m2,L){return [{k:'tabua',q:m2/.3*L,nl:1,n:`Tábua de pinus 30 cm para forma (${fmt(m2,1)} m² de forma)`},{k:'prego',q:m2*.2*L,nl:1}]}
/* tinta em latas de 18 L + galões de 3,6 L */
function latas(Lt,k18,k36){const n18=Math.floor(Lt/18),r=Lt-n18*18,n36=ceil(r/3.6);return n36>=4?[{k:k18,q:n18+1,nl:1}]:[...(n18?[{k:k18,q:n18,nl:1}]:[]),...(n36?[{k:k36,q:n36,nl:1}]:[])]}
const BLOCOS={
  b6:['Tijolo cerâmico 6 furos 9x14x19 (em pé, parede 9 cm)',19,14,9,'Tijolo 6 furos 9x14x19',.9],
  b6d:['Tijolo cerâmico 6 furos deitado (parede 14 cm)',19,9,14,'Tijolo 6 furos 9x14x19',.9],
  b8:['Bloco cerâmico 8 furos 9x19x19',19,19,9,'Bloco cerâmico 9x19x19',1.1],
  b929:['Bloco cerâmico 9x19x29',29,19,9,'Bloco cerâmico 9x19x29',1.45],
  b1429:['Bloco cerâmico 14x19x29',29,19,14,'Bloco cerâmico 14x19x29',1.9],
  c939:['Bloco de concreto 9x19x39',39,19,9,'Bloco de concreto 9x19x39',3.4],
  c1439:['Bloco de concreto 14x19x39',39,19,14,'Bloco de concreto 14x19x39',4.2],
  c1939:['Bloco de concreto 19x19x39',39,19,19,'Bloco de concreto 19x19x39',5.6],
  mac:['Tijolo maciço 5x10x20 (meia vez, parede 10 cm)',20,5,10,'Tijolo maciço 5x10x20',.95],
  mac1:['Tijolo maciço 5x10x20 (uma vez, parede 20 cm)',10,5,20,'Tijolo maciço 5x10x20',.95],
  eco:['Tijolo ecológico solo-cimento 12,5x25x6,25',25,6.25,12.5,'Tijolo ecológico',1.9],
  cel:['Bloco de concreto celular 60x30x10',60,30,10,'Bloco de concreto celular 60x30x10',14]
};
function alvenaria(A,bk,j,traco,L){
  const [nm,c,h,w,nn,p]=BLOCOS[bk];const cel=bk==='cel',eco=bk==='eco';const jj=cel?.3:eco?.1:j;
  const pm2=1/((c+jj)*(h+jj)/1e4);
  const items=[{n:nn,u:'un',p:+(p*ufFactor(S.calc.uf)).toFixed(2),q:A*pm2,pk:'bl_'+bk}];
  if(cel)items.push({k:'aci',q:A*4/20,n:'Argamassa colante para bloco celular 20 kg'});
  else if(eco)items.push({k:'aci',q:A*1.2/20,n:'Cola / argamassa para tijolo ecológico 20 kg'});
  else{const vm=A*(1-c*h/((c+jj)*(h+jj)))*w/100*1.15;items.push(...argam(vm,...tr(traco)))}
  return {items,pm2,vm:0};
}
const BLOCOPT=Object.entries(BLOCOS).map(([k,v])=>[k,v[0]]);

/* ---------- catálogo de calculadoras ---------- */
const CALCS=[
 /* ===== revestimentos e acabamentos ===== */
 {id:'tinta',g:'Pintura e acabamentos',n:'Tinta (paredes e teto)',ic:'🎨',loss:10,f:[F.area('pa','Área de paredes',40),F.area('te','Área de teto',0),F.area('va','Descontar portas e janelas',0),F.n('dm','Demãos',2),F.n('rd','Rendimento por demão',11,'m²/L'),F.chk('sel','Incluir selador (1 demão)',1),F.chk('mas','Incluir massa corrida/acrílica (2 demãos)',0)],
  c(v,L){const A=Math.max(0,v.pa+v.te-v.va),Lt=A*v.dm/v.rd*L;const it=[...latas(Lt,'tinta18','tinta36')];
   if(v.sel)it.push({k:'selador',q:A/8*L/18,nl:1});
   if(v.mas)it.push({k:'massac',q:A*2*.45/25});
   it.push({k:'lixa',q:A/6},{k:'fita',q:A/40},{k:'rolo',q:1,nl:1});
   return {items:it,info:[['Área a pintar',fmt(A)+' m²'],['Tinta necessária',fmt(Lt,1)+' L']],notes:['Rendimento real varia com a cor, a superfície e a marca: veja a embalagem. Paredes novas pedem selador; cores fortes podem pedir 3 demãos.']}}},
 {id:'piso',g:'Pisos e revestimentos',n:'Piso e porcelanato (chão e parede)',ic:'🔲',loss:10,f:[F.sel('loc','Onde',[['piso','Piso (chão)'],['parede','Parede (revestimento)']]),F.sel('mat','Material',[['piso','Cerâmica'],['porc','Porcelanato']]),F.area('A','Área',20),F.len('c','Comprimento da peça',60,'cm'),F.len('l','Largura da peça',60,'cm'),F.n('cx','m² por caixa',1.44,'m²'),F.n('jt','Junta',2,'mm'),F.n('es','Espessura da peça',9,'mm'),F.sel('pag','Paginação',[['reta','Reta'],['diag','Diagonal / espinha de peixe (use perda 15%)']]),F.len('rp','Rodapé (comprimento)',0),F.sel('arg','Argamassa',[['auto','Automática pelo tamanho e local'],['aci','AC-I (interno)'],['acii','AC-II (externo, fachada)'],['aciii','AC-III (porcelanato, peças grandes)']])],
  c(v,L){const pc=v.c*v.l,npc=v.A/pc,big=Math.max(v.c,v.l)>=.6,dupla=big||v.mat==='porc';
   const arg=v.arg!=='auto'?v.arg:(v.mat==='porc'||big?'aciii':v.loc==='parede'?'acii':'aci');
   const kgArg=v.A*(dupla?8:5),rej=v.A*((v.c*1000+v.l*1000)/(v.c*1000*v.l*1000))*v.es*v.jt*1.58;
   const m2=v.A*L,cx=ceil(m2/(v.cx||1));
   const key=v.loc==='parede'&&v.mat==='piso'?'revp':v.mat;
   const it=[{k:key,q:cx*(v.cx||1),nl:1,n:`${matName(key)} ${fmt(v.c*100,0)}x${fmt(v.l*100,0)} cm — ${cx} caixas`},{k:arg,q:kgArg/20},{k:'rejc',q:rej}];
   if(big)it.push({k:'nivel',q:npc*3});else it.push({k:'espac',q:npc*4/100});
   if(v.rp)it.push({k:'rodape',q:v.rp});
   return {items:it,info:[['Peças',fmt(ceil(npc*L),0)+' un'],['Assentamento',dupla?'dupla colagem (peça e base)':'colagem simples'],['Consumo de rejunte',fmt(rej/v.A,3)+' kg/m²']],notes:['Peças a partir de 60 cm ou porcelanato pedem dupla colagem e argamassa AC-III. Compre tudo do mesmo lote (tonalidade).']}}},
 {id:'rejunte',g:'Pisos e revestimentos',n:'Rejunte',ic:'➕',loss:10,f:[F.area('A','Área',20),F.len('c','Comprimento da peça',60,'cm'),F.len('l','Largura da peça',60,'cm'),F.n('es','Espessura da peça',9,'mm'),F.n('jt','Largura da junta',2,'mm'),F.sel('tp','Tipo',[['rejc','Cimentício'],['reja','Acrílico'],['reje','Epóxi']])],
  c(v,L){const C=v.c*1000,Lg=v.l*1000,d=v.tp==='reje'?1.7:v.tp==='reja'?1.7:1.58,kgm2=(C+Lg)/(C*Lg)*v.es*v.jt*d;
   return {items:[{k:v.tp,q:kgm2*v.A}],info:[['Consumo',fmt(kgm2,3)+' kg/m²']],notes:['Fórmula: kg/m² = (C+L)/(C×L) × espessura × junta × densidade (medidas em mm).']}}},
 {id:'inter',g:'Pisos e revestimentos',n:'Piso intertravado',ic:'🧱',loss:5,f:[F.area('A','Área',50),F.sel('bl','Bloco',[['50','Retangular 20x10 cm (50 peças/m²)'],['40','16 faces 22,5x11,25 cm (≈40 peças/m²)'],['18.5','Sextavado 25 cm (≈18,5 peças/m²)'],['25','Raquete / ossinho (≈25 peças/m²)']]),F.len('ab','Camada de areia de assentamento',5,'cm'),F.len('bb','Base de brita graduada (0 = sem)',10,'cm'),F.len('ct','Contenção lateral / meio-fio',20)],
  c(v,L){return {items:[{k:'inter',q:v.A,n:`Bloco intertravado (${fmt(v.A*v.bl*L,0)} peças)`},{k:'areia',q:v.A*v.ab*1.25,n:'Areia média (assentamento)'},{k:'areiaf',q:v.A*.005,n:'Areia fina / pó de pedra (rejuntamento)'},...(v.bb?[{k:'britag',q:v.A*v.bb*1.3}]:[]),...(v.ct?[{k:'meiofio',q:v.ct}]:[])],info:[['Peças',fmt(v.A*v.bl*L,0)]],notes:['Para tráfego de veículos use blocos de 8 cm (35 MPa) e base de brita bem compactada. Areia de assentamento considerada 25% de empolamento.']}}},
 {id:'imper',g:'Impermeabilização',n:'Impermeabilização (mantas e membranas)',ic:'💧',loss:10,f:[F.area('A','Área de piso / laje',30),F.len('pe','Perímetro (para subir no rodapé)',22),F.len('rs','Altura de subida no rodapé',30,'cm'),F.sel('tp','Sistema',[['m3','Manta asfáltica 3 mm (lajes sem trânsito, áreas frias)'],['m4','Manta asfáltica 4 mm (lajes, terraços, piscinas)'],['mlac','Manta líquida acrílica (lajes expostas, telhados)'],['mlas','Manta líquida asfáltica / emulsão (baldrames, floreiras)'],['pol','Argamassa polimérica (banheiros, caixas d’água, subsolos)'],['pu','Membrana de poliuretano (alto desempenho)'],['pvc','Manta de PVC / TPO (coberturas planas)'],['cri','Cristalizante (concreto com umidade, reservatórios)']]),F.n('cs','Consumo personalizado (0 = padrão)',0,'kg/m²'),F.chk('pm','Proteção mecânica (argamassa 1:4, 3 cm)',1)],
  c(v,L){const At=v.A+v.pe*v.rs,it=[];let info=[];
   const cons=(d)=>v.cs||d;
   if(v.tp==='m3'||v.tp==='m4'){it.push({k:v.tp==='m3'?'manta3':'manta4',q:At/9},{k:'primer',q:At*.35/18},{k:'gas',n:'Gás GLP para maçarico 13 kg (recarga)',u:'un',p:130,q:At/80})}
   else if(v.tp==='mlac'){it.push({k:'mliqac',q:At*cons(1.4)/18},{k:'tela',q:At*1.1})}
   else if(v.tp==='mlas'){it.push({k:'mliqas',q:At*cons(2)/18})}
   else if(v.tp==='pol'){it.push({k:'polim',q:At*cons(3)/18},{k:'tela',q:v.pe*.3*1.1,n:'Tela de poliéster (reforço em cantos e ralos)'})}
   else if(v.tp==='pu'){it.push({k:'pu',q:At*cons(1.5)/18})}
   else if(v.tp==='pvc'){it.push({k:'mantapvc',q:At*1.1})}
   else if(v.tp==='cri'){it.push({k:'crist',q:At*cons(1.2)/18})}
   if(v.pm&&!['cri','pol'].includes(v.tp))it.push(...argam(v.A*.03,1,0,4));
   info=[['Área total impermeabilizada',fmt(At)+' m² (piso + rodapé)']];
   return {items:it,info,notes:['Mantas asfálticas: sobreposição de 10 cm (rolo de 10 m² cobre ≈9 m²). Faça teste de estanqueidade (lâmina d’água por 72 h) antes da proteção mecânica. Siga a NBR 9575 e o fabricante.']}}},
 {id:'madeira',g:'Pisos e revestimentos',n:'Piso de madeira e laminado',ic:'🪵',loss:10,f:[F.area('A','Área',25),F.sel('tp','Tipo',[['laminado','Laminado (click flutuante)'],['engen','Engenheirado (colado)'],['assoalho','Assoalho / tábua corrida (pregado)'],['taco','Taco (colado)']]),F.n('cx','m² por caixa (laminado/engenheirado)',2.2,'m²'),F.len('rp','Rodapé',18)],
  c(v,L){const it=[];const m2=v.A*L;
   if(v.tp==='laminado'||v.tp==='engen'){const c=ceil(m2/v.cx);it.push({k:v.tp,q:c*v.cx,nl:1,n:matName(v.tp)+` — ${c} caixas`})}else it.push({k:v.tp,q:v.A});
   if(v.tp==='laminado')it.push({k:'mantaac',q:v.A*1.1,nl:1});
   if(v.tp==='engen'||v.tp==='taco')it.push({k:'colapu',q:v.A*1.0/15});
   if(v.tp==='assoalho')it.push({k:'sarrafo',q:v.A/.4},{k:'prego',q:v.A*.15},{n:'Verniz / acabamento para madeira 3,6 L',u:'galão',p:190,q:v.A*.12*3/3.6});
   if(v.rp)it.push({k:'rodape',q:v.rp});
   return {items:it,info:[],notes:['Deixe 1 cm de folga junto às paredes (dilatação). Contrapiso seco e nivelado (até 2 mm em 2 m).']}}},
 {id:'vinil',g:'Pisos e revestimentos',n:'Piso vinílico',ic:'▭',loss:8,f:[F.area('A','Área',25),F.sel('tp','Tipo',[['vinilc','Régua click (flutuante)'],['vinilg','Régua/placa colada'],['vinilm','Manta em rolo (2 m de largura)']]),F.chk('an','Regularizar com autonivelante 2 mm',0),F.len('rp','Rodapé',18)],
  c(v,L){const it=[{k:v.tp,q:v.A}];if(v.tp==='vinilc')it.push({k:'mantaac',q:v.A*1.1,nl:1});else it.push({k:'colavin',q:v.A*.35/4});
   if(v.an)it.push({k:'autonivel',q:v.A*2*1.8/20});if(v.rp)it.push({k:'rodape',q:v.rp});
   return {items:it,info:[],notes:['O vinílico copia qualquer defeito da base: regularize o contrapiso antes.']}}},
 {id:'forro',g:'Forros e divisórias',n:'Forro de PVC ou gesso',ic:'⬜',loss:10,f:[F.area('A','Área do forro',20),F.len('pe','Perímetro do ambiente',18),F.sel('tp','Tipo',[['pvc','PVC (régua)'],['dry','Gesso acartonado (drywall)'],['plaq','Gesso em placas 60x60 (plaquinha)']]),F.len('lr','Largura da régua de PVC',20,'cm'),F.len('cr','Comprimento da régua de PVC',6)],
  c(v,L){const it=[];
   if(v.tp==='pvc'){const nr=ceil(v.A*L/(v.lr*v.cr));it.push({k:'pvc',q:nr*v.lr*v.cr,nl:1,n:`Forro de PVC — ${nr} réguas de ${fmt(v.lr*100,0)} cm x ${fmt(v.cr,1)} m`},{k:'metalon',q:v.A/.5/6},{k:'rodaforro',q:v.pe/6},{k:'paraf',q:v.A*12/100})}
   else if(v.tp==='dry'){it.push({k:'dryforro',q:v.A/2.16},{k:'f530',q:v.A/.6/3},{k:'pendural',q:v.A/1.2},{k:'tabica',q:v.pe/3},{k:'paraf',q:v.A*16/100},{k:'massadry',q:v.A*.35/15},{k:'fitadry',q:v.A*1.5/150})}
   else{it.push({k:'plaq',q:v.A*2.78},{k:'gessopo',q:v.A*1.5/40},{k:'arameg',q:v.A*.08},{k:'sisal',q:v.A*.1})}
   return {items:it,info:[['Área',fmt(v.A)+' m²']],notes:['Estrutura do PVC a cada 50 cm; do drywall (F530) a cada 60 cm com pendurais a cada 1,2 m².']}}},
 {id:'drywall',g:'Forros e divisórias',n:'Parede de drywall',ic:'▥',loss:10,f:[F.len('c','Comprimento da parede',5),F.len('h','Altura (pé-direito)',2.7),F.area('va','Descontar vãos',1.68),F.n('fc','Camadas de placa por face',1),F.chk('la','Isolamento com lã mineral',1)],
  c(v,L){const A=Math.max(0,v.c*v.h-v.va),Af=A*2*v.fc,nm=ceil(v.c/.6)+1;
   return {items:[{k:'placadw',q:Af/2.16},{k:'montante',q:nm*v.h/3},{k:'guia',q:2*v.c/3},{k:'paraf',q:Af*25/100},{k:'fitadry',q:Af*1.5/150},{k:'massadry',q:Af*.4/15},...(v.la?[{k:'la',q:A}]:[])],info:[['Área de parede',fmt(A)+' m²'],['Montantes',nm+' un (a cada 60 cm)']],notes:['Em áreas molhadas use placa RU (verde); para fogo, placa RF (rosa).']}}},
 {id:'acab',g:'Pintura e acabamentos',n:'Acabamentos em geral',ic:'✨',loss:10,f:[F.sel('tp','Acabamento',[['rodape','Rodapé (m)'],['soleira','Soleira / peitoril de granito (m)'],['bancada','Bancada de granito (m²)'],['papel','Papel de parede (m² de parede)'],['textura','Textura / grafiato (m²)'],['massa','Massa corrida (m²)'],['silicone','Silicone / rejunte de box e pia (m)'],['espelho','Espelho (m²)']]),F.n('q','Quantidade (m ou m²)',10),F.len('lg','Largura (soleira/peitoril)',15,'cm')],
  c(v,L){const q=v.q,M={rodape:[{k:'rodape',q}],soleira:[{k:'granito',q:q*v.lg,n:`Granito para soleira/peitoril (${fmt(q,1)} m x ${fmt(v.lg*100,0)} cm)`}],bancada:[{k:'granito',q}],papel:[{k:'papel',q:q/(.53*10*.88)}],textura:[{k:'textura',q:q*2/25}],massa:[{k:'massac',q:q*2*.45/25},{k:'lixa',q:q/6}],silicone:[{k:'silicone',q:q/6}],espelho:[{k:'espelho',q}]};
   return {items:M[v.tp],info:[],notes:v.tp==='papel'?['Rolo de 0,53 x 10 m, com 12% de perda para casar a estampa.']:[]}}},
 /* ===== alvenaria e argamassas ===== */
 {id:'parede',g:'Alvenaria e argamassas',n:'Parede de alvenaria (blocos e tijolos)',ic:'🧱',loss:5,f:[F.len('c','Comprimento total das paredes',10),F.len('h','Altura',2.8),F.area('va','Descontar portas e janelas',3),F.sel('bk','Bloco / tijolo',BLOCOPT,'b929'),F.len('j','Junta de argamassa',1,'cm'),F.sel('tr','Traço da argamassa',TRACOS,'1:2:8')],
  c(v,L){const A=Math.max(0,v.c*v.h-v.va),r=alvenaria(A,v.bk,v.j*100,v.tr,L);
   return {items:r.items,info:[['Área de parede',fmt(A)+' m²'],['Blocos por m²',fmt(r.pm2,1)]],notes:['Inclua vergas e contravergas em portas e janelas (passando 30 cm de cada lado). Em alvenaria estrutural siga o projeto.']}}},
 {id:'chapisco',g:'Alvenaria e argamassas',n:'Chapisco',ic:'🌧',loss:10,f:[F.area('A','Área',50),F.len('e','Espessura',.5,'cm'),F.sel('tp','Tipo',[['conv','Convencional 1:3'],['rol','Rolado (com resina)'],['col','Industrializado colante (desempenadeira)']])],
  c(v,L){const it=v.tp==='conv'?argam(v.A*v.e,1,0,3):v.tp==='rol'?[...argam(v.A*.003,1,0,3),{n:'Resina / aditivo para chapisco rolado 18 L',u:'balde',p:150,q:v.A*.15/18}]:[{k:'aci',q:v.A*4/20,n:'Chapisco industrializado 20 kg'}];
   return {items:it,info:[['Volume',fmt(v.A*v.e,3)+' m³']],notes:['Molhe a base antes. Aguarde 3 dias para o emboço.']}}},
 {id:'reboco',g:'Alvenaria e argamassas',n:'Emboço, reboco e massa única',ic:'🧽',loss:10,f:[F.area('A','Área',50),F.sel('tp','Tipo',[['emb','Emboço / massa grossa'],['unica','Massa única (interno)'],['ext','Massa única externa'],['fino','Reboco fino (acabamento)'],['ind','Argamassa industrializada (saco)']]),F.len('e','Espessura',2,'cm'),F.sel('tr','Traço',TRACOS,'1:2:8')],
  c(v,L){const V=v.A*v.e;const it=v.tp==='ind'?[{k:'argpronta',q:v.A*v.e*100*17/20}]:v.tp==='fino'?argam(V,...tr(v.tr)).map(x=>x.k==='areia'?{...x,k:'areiaf'}:x):argam(V,...tr(v.tr));
   return {items:it,info:[['Volume de argamassa',fmt(V,3)+' m³']],notes:['Espessuras usuais (NBR 13749): interno 5 a 20 mm, externo 20 a 30 mm, teto até 20 mm.']}}},
 {id:'gesso',g:'Alvenaria e argamassas',n:'Emboço / revestimento de gesso',ic:'🤍',loss:12,f:[F.area('A','Área',50),F.n('e','Espessura média',5,'mm'),F.sel('tp','Acabamento',[['liso','Gesso liso desempenado'],['proj','Gesso projetado']])],
  c(v,L){const kg=v.A*v.e*(v.tp==='proj'?1.05:1.0);return {items:[{k:'gessopo',q:kg/40}],info:[['Gesso',fmt(kg*L,0)+' kg']],notes:['Somente em áreas secas. Consumo ≈1 kg/m² por mm de espessura.']}}},
 {id:'argam',g:'Alvenaria e argamassas',n:'Argamassa e cimento (por traço)',ic:'🪣',loss:10,f:[F.vol('V','Volume de argamassa',1),F.sel('tr','Traço (cimento:cal:areia, em volume)',TRACOS,'1:2:8')],
  c(v,L){const [c,cal,a]=tr(v.tr),it=argam(v.V,c,cal,a);const ci=it[0].q;
   return {items:it,info:[['Cimento',fmt(ci*50*L,0)+' kg'],['Latas de 18 L de areia por saco',fmt(a/c*0.0352/.018,1)]],notes:['Rendimento: 1 saco de cimento (≈35 L) + cal + areia na proporção. Areia considerada úmida (inchamento).']}}},
 {id:'contrapiso',g:'Alvenaria e argamassas',n:'Contrapiso',ic:'⬛',loss:10,f:[F.area('A','Área',30),F.len('e','Espessura',4,'cm'),F.sel('tp','Tipo',[['1:0:3','Argamassa 1:3 (cimento e areia)'],['1:0:4','Argamassa 1:4'],['1:0:5','Argamassa 1:5'],['pronta','Argamassa pronta para contrapiso'],['auto','Autonivelante (até 1 cm)']])],
  c(v,L){const V=v.A*v.e;const it=v.tp==='pronta'?[{k:'argcontra',q:v.A*v.e*100*20/50}]:v.tp==='auto'?[{k:'autonivel',q:v.A*v.e*1000*1.8/20}]:argam(V,...tr(v.tp));
   return {items:it,info:[['Volume',fmt(V,3)+' m³']],notes:['Contrapiso aderido: 2 a 5 cm. Acima de 5 cm considere enchimento leve ou concreto.']}}},
 {id:'concreto',g:'Concreto e fundações',n:'Traço de concreto',ic:'🏗',loss:5,f:[F.vol('V','Volume de concreto',1),F.sel('fck','Resistência (fck)',FCKOPT),F.sel('us','Origem',[['0','Feito na obra (betoneira)'],['1','Usinado (concreteira)']])],
  c(v,L){const m=concMix(+v.fck);const it=concreto(v.V,v.fck,v.us==='1');
   const lat=x=>fmt(x*50/1500/.018*(1),1);
   return {items:it,info:[['Traço em massa',`1 : ${fmt(m.a,1)} : ${fmt(m.p,1)}  (a/c ${fmt(m.x,2)})`],['Cimento por m³',fmt(m.C,0)+' kg ('+fmt(m.C/50,1)+' sacos)'],['Por saco de 50 kg',`${fmt(m.a*50/1500/.018,1)} latas de areia + ${fmt(m.p*50/1450/.018,1)} latas de brita + ${fmt(m.x*50,0)} L de água`]],notes:['Traço de referência. Concreto estrutural pede dosagem com os materiais da obra, controle (NBR 12655) e cura úmida por 7 dias.']}}},
 {id:'escav',g:'Concreto e fundações',n:'Cubicagem de terra (escavação e retirada)',ic:'🚜',loss:0,f:[F.sel('md','Forma',[['area','Área x profundidade'],['vala','Vala (comprimento x largura x profundidade)'],['vol','Volume já calculado']]),F.area('A','Área (opção área)',50),F.len('c','Comprimento (opção vala)',30),F.len('l','Largura (opção vala)',.4),F.len('p','Profundidade',1),F.vol('V','Volume (opção volume)',0),F.sel('so','Tipo de solo (empolamento)',[['.25','Terra comum (25%)'],['.12','Areia (12%)'],['.40','Argila (40%)'],['.30','Saibro / cascalho (30%)'],['.50','Rocha fragmentada (50%)']]),F.sel('cb','Caçamba / caminhão',[['4','Caçamba 4 m³'],['5','Caçamba 5 m³'],['6','Caminhão 6 m³'],['12','Caminhão basculante 12 m³'],['14','Caminhão basculante 14 m³']]),F.vol('at','Aterro compactado necessário (opcional)',0)],
  c(v,L){const Vc=v.md==='area'?v.A*v.p:v.md==='vala'?v.c*v.l*v.p:v.V,Vs=Vc*(1+ +v.so),nv=ceil(Vs/v.cb),At=v.at*1.3;
   return {items:[{k:'cacamba',q:nv,nl:1,n:`Viagens de ${v.cb} m³ (bota-fora)`},...(v.at?[{n:'Terra / saibro para aterro (solta)',u:'m³',p:+(65*ufFactor(S.calc.uf)).toFixed(2),q:At,nl:1}]:[])],info:[['Volume no corte (geométrico)',fmt(Vc,2)+' m³'],['Volume solto (com empolamento)',fmt(Vs,2)+' m³'],['Viagens',nv],...(v.at?[['Terra solta para o aterro (contração 30%)',fmt(At,2)+' m³']]:[])],notes:['Escavações acima de 1,25 m exigem escoramento (NR-18). Confira a licença de bota-fora no município.']}}},
 {id:'baldrame',g:'Concreto e fundações',n:'Viga baldrame',ic:'➖',loss:5,f:[F.len('c','Comprimento total',30),F.len('b','Largura',15,'cm'),F.len('h','Altura',30,'cm'),F.n('nb','Barras longitudinais',4),F.sel('db','Bitola longitudinal (mm)',BIT,'10'),F.sel('de','Bitola do estribo (mm)',BIT,'5'),F.len('s','Espaçamento dos estribos',15,'cm'),F.len('la','Lastro de concreto magro',5,'cm'),F.sel('fck','Concreto',FCKOPT),F.chk('im','Impermeabilizar (emulsão asfáltica)',1)],
  c(v,L){const V=v.c*v.b*v.h,ne=ceil(v.c/v.s)+1;
   const it=[...concreto(V,v.fck),...(v.la?concreto(v.c*(v.b+.1)*v.la,10).map(x=>({...x,n:(x.n||matName(x.k))+' (lastro)'})):[]),...aco([[v.db,v.nb*v.c*1.1],[v.de,ne*estribo(v.b,v.h)]],L).map(x=>({...x})),...forma(2*v.h*v.c,L)];
   if(v.im)it.push({k:'emuls',q:(2*v.h+v.b)*v.c*1.0/18});
   return {items:it,info:[['Concreto',fmt(V,3)+' m³'],['Estribos',ne+' un']],notes:['Dimensões e armadura de referência: siga o projeto estrutural.']}}},
 {id:'broca',g:'Concreto e fundações',n:'Brocas (estacas escavadas)',ic:'⬇',loss:5,f:[F.n('q','Quantidade',10,'un'),F.len('d','Diâmetro',25,'cm'),F.len('p','Profundidade',3),F.n('nb','Barras por broca',4),F.sel('db','Bitola (mm)',BIT,'10'),F.len('la','Comprimento armado',2),F.sel('fck','Concreto',FCKOPT)],
  c(v,L){const V=v.q*Math.PI*v.d*v.d/4*v.p,ne=ceil(v.la/.2)+1;
   return {items:[...concreto(V,v.fck),...aco([[v.db,v.q*v.nb*(v.la+.5)],['5',v.q*ne*Math.PI*(v.d-.06)]],L)],info:[['Concreto',fmt(V,3)+' m³'],['Volume por broca',fmt(V/v.q,3)+' m³']],notes:['Brocas manuais (trado) até ≈ 3 m e Ø 20–30 cm, só para cargas pequenas e solo sem água. Confirme com sondagem.']}}},
 {id:'sapata',g:'Concreto e fundações',n:'Sapatas',ic:'⏹',loss:5,f:[F.n('q','Quantidade',8,'un'),F.len('A','Lado A',.8),F.len('B','Lado B',.8),F.len('h','Altura total',.4),F.len('h0','Altura da base reta (0 = sapata retangular)',.2),F.len('pc','Seção do pilar (lado)',.2),F.sel('db','Bitola da malha (mm)',BIT,'10'),F.len('s','Espaçamento da malha',15,'cm'),F.sel('fck','Concreto',FCKOPT)],
  c(v,L){let V1;if(!v.h0||v.h0>=v.h)V1=v.A*v.B*v.h;else{const a=v.pc+.05,b=v.pc+.05,A1=v.A*v.B,A2=a*b;V1=v.h0*A1+(v.h-v.h0)/3*(A1+A2+Math.sqrt(A1*A2))}
   const V=V1*v.q,nA=ceil(v.B/v.s)+1,nB=ceil(v.A/v.s)+1,m=v.q*(nA*(v.A-.1+.3)+nB*(v.B-.1+.3));
   return {items:[...concreto(V,v.fck),...concreto(v.q*(v.A+.1)*(v.B+.1)*.05,10).map(x=>({...x,n:(x.n||matName(x.k))+' (lastro)'})),...aco([[v.db,m]],L),...forma(v.q*2*(v.A+v.B)*(v.h0||v.h),L)],info:[['Concreto por sapata',fmt(V1,3)+' m³'],['Concreto total',fmt(V,3)+' m³'],['Malha',`${nA} x ${nB} barras por sapata`]],notes:['Sapata troncopiramidal: volume pela fórmula do tronco de pirâmide. Dimensione com a carga do pilar e a tensão do solo (veja a aba Estrutural).']}}},
 {id:'vigapilar',g:'Concreto e fundações',n:'Vigas e pilares',ic:'🏛',loss:5,f:[F.sel('tp','Elemento',[['viga','Viga'],['pilar','Pilar']]),F.n('q','Quantidade',6,'un'),F.len('b','Largura (b)',14,'cm'),F.len('h','Altura / outro lado (h)',30,'cm'),F.len('c','Comprimento de cada (vão ou altura)',3),F.n('nb','Barras longitudinais',4),F.sel('db','Bitola longitudinal (mm)',BIT,'10'),F.sel('de','Bitola do estribo (mm)',BIT,'5'),F.len('s','Espaçamento dos estribos',15,'cm'),F.sel('fck','Concreto',FCKOPT),F.sel('us','Origem',[['0','Feito na obra'],['1','Usinado']])],
  c(v,L){const V=v.q*v.b*v.h*v.c,ne=ceil(v.c/v.s)+1,fm=v.tp==='viga'?v.q*v.c*(2*v.h+v.b):v.q*v.c*2*(v.b+v.h);
   return {items:[...concreto(V,v.fck,v.us==='1'),...aco([[v.db,v.q*v.nb*(v.c+.6)],[v.de,v.q*ne*estribo(v.b,v.h)]],L),...forma(fm,L),...(v.tp==='viga'?[{k:'pontalete',q:v.q*ceil(v.c/.8)}]:[])],info:[['Concreto',fmt(V,3)+' m³'],['Forma',fmt(fm,2)+' m²'],['Taxa de aço',fmt(aco([[v.db,v.q*v.nb*(v.c+.6)],[v.de,v.q*ne*estribo(v.b,v.h)]],1).filter(x=>x.k==='aco').reduce((a,x)=>a+x.q,0)/V,0)+' kg/m³']],notes:['NBR 6118: pilar com menor dimensão ≥ 19 cm (14 cm com coeficiente adicional), cobrimento conforme a agressividade. Siga o projeto.']}}},
 {id:'laje',g:'Concreto e fundações',n:'Laje (pré-moldada ou maciça)',ic:'▤',loss:5,f:[F.sel('tp','Tipo',[['h8','Treliçada H8 com EPS (capa 4 cm)'],['h12','Treliçada H12 com EPS (capa 4 cm)'],['h16','Treliçada H16 com EPS (capa 5 cm)'],['cer','Treliçada H8 com lajota cerâmica'],['mac','Maciça']]),F.len('v','Vão (direção das vigotas)',4),F.len('l','Largura',5),F.len('e','Espessura da maciça',10,'cm'),F.n('tx','Taxa de aço da maciça',80,'kg/m³'),F.sel('fck','Concreto',FCKOPT),F.sel('us','Origem',[['0','Feito na obra'],['1','Usinado']]),F.len('pd','Pé-direito (escoramento)',2.8)],
  c(v,L){const A=v.v*v.l,it=[];let info=[['Área',fmt(A)+' m²']];
   if(v.tp==='mac'){const V=A*v.e;it.push(...concreto(V,v.fck,v.us==='1'),{k:'aco',q:V*v.tx*L,nl:1,n:'Aço CA-50/CA-60 (taxa informada)'},{k:'arame',q:V*v.tx*.02},{k:'compens',q:A/2.42},{k:'pontalete',q:A*1.2});info.push(['Concreto',fmt(V,3)+' m³'])}
   else{const cons={h8:.05,h12:.065,h16:.085,cer:.055}[v.tp],ie=v.tp==='cer'?.40:.42,nv=ceil(v.l/ie)+1,V=A*cons;
    it.push({k:'vigota',q:nv*(v.v+.2),n:`Vigota treliçada — ${nv} peças de ${fmt(v.v+.2,2)} m`});
    if(v.tp==='cer')it.push({k:'lajota',q:(nv-1)*ceil(v.v/.2)});else it.push({k:'eps',q:(nv-1)*ceil(v.v/1)});
    it.push(...concreto(V,v.fck,v.us==='1'),{k:'telaq92',q:A*1.1/6},{k:'pontalete',q:A/1.1},{k:'tabua',q:nv*v.v/1.2,n:'Tábua para guias de escoramento'});info.push(['Concreto (capa + nervuras)',fmt(V,3)+' m³'],['Vigotas',nv+' un (intereixo '+fmt(ie*100,0)+' cm)'])}
   return {items:it,info,notes:['Vão máximo usual sem cálculo: H8 até ≈3,5 m, H12 até ≈5 m, H16 até ≈6 m (cargas residenciais). Escoramento a cada ≈1 m. Confirme com o fabricante da laje.']}}},
 /* ===== estruturas e coberturas ===== */
 {id:'telhado',g:'Telhado e cobertura',n:'Telhado e cobertura (telhas)',ic:'🏠',loss:5,f:[F.len('c','Comprimento da cobertura (projeção)',10),F.len('l','Largura / vão (projeção)',8),F.len('bei','Beiral',.5),F.sel('ag','Águas',[['2','2 águas'],['1','1 água'],['4','4 águas']]),F.n('i','Inclinação',30,'%'),F.sel('tt','Telha',[['colonial','Cerâmica colonial/paulista (≈26 un/m², mín. 25%)'],['romana','Cerâmica romana (≈16 un/m², mín. 30%)'],['portuguesa','Cerâmica portuguesa (≈17 un/m², mín. 30%)'],['francesa','Cerâmica francesa (≈16 un/m², mín. 32%)'],['americana','Cerâmica americana (≈12,5 un/m², mín. 30%)'],['concreto','Concreto (≈10,5 un/m², mín. 30%)'],['fibro','Fibrocimento 2,44 x 1,10 (mín. 10%)'],['metal','Metálica trapezoidal (mín. 5%)'],['sand','Sanduíche termoacústica (mín. 5%)'],['shingle','Shingle (mín. 30%)']]),F.chk('ms','Manta de subcobertura',1)],
  c(v,L){const T={colonial:[26,25],romana:[16,30],portuguesa:[17,30],francesa:[16,32],americana:[12.5,30],concreto:[10.5,30],fibro:[0,10],metal:[0,5],sand:[0,5],shingle:[0,30]}[v.tt];
   const C=v.c+2*v.bei,W=v.l+2*v.bei,i=v.i/100,Ap=C*W,Ar=Ap*Math.sqrt(1+i*i);
   const cum=v.ag==='1'?0:v.ag==='2'?C:Math.max(0,C-W),esp=v.ag==='4'?4*W/2*Math.sqrt(2+i*i):0,lin=cum+esp;
   const it=[];
   if(T[0])it.push({k:v.tt==='concreto'?'telhacon':'telhacer',q:Ar*T[0],n:'Telha '+v.tt});
   else if(v.tt==='fibro')it.push({k:'telhafib',q:Ar/2.415},{k:'fixtelha',q:Ar/2.415*2});
   else if(v.tt==='metal'||v.tt==='sand')it.push({k:v.tt==='metal'?'telhamet':'telhasand',q:Ar*1.05},{k:'autobroc',q:Ar*5/100});
   else it.push({k:'shingle',q:Ar/3},{n:'Chapa OSB 11 mm 1,20 x 2,40 (base do shingle)',u:'chapa',p:+(95*ufFactor(S.calc.uf)).toFixed(2),q:Ar/2.88});
   if(lin)it.push({k:'cumeeira',q:lin*(v.tt==='fibro'||v.tt==='metal'||v.tt==='sand'?1:3),n:`Cumeeira / espigão (${fmt(lin,1)} m)`});
   if(v.ms&&v.tt!=='shingle')it.push({k:'mantasub',q:Ar*1.1});
   const warn=v.i<T[1]?[`⚠ Inclinação abaixo do mínimo usual para esta telha (${T[1]}%): risco de infiltração.`]:[];
   return {items:it,info:[['Área em projeção',fmt(Ap)+' m²'],['Área real do telhado',fmt(Ar)+' m²'],['Ângulo',fmt(Math.atan(i)*180/Math.PI,1)+'°'],['Cumeeiras e espigões',fmt(lin,1)+' m']],notes:[...warn,'Área real = projeção × √(1 + i²). Confira as recomendações do fabricante da telha.']}}},
 {id:'esttel',g:'Telhado e cobertura',n:'Estrutura de telhado (madeira ou metálica)',ic:'📐',loss:10,f:[F.sel('tp','Estrutura',[['mad','Madeira'],['met','Metálica (perfis de aço)']]),F.sel('pt','Telha',[['pes','Pesada (cerâmica / concreto)'],['lev','Leve (fibrocimento / metálica)']]),F.len('c','Comprimento (projeção)',10),F.len('l','Vão (largura em projeção)',8),F.len('bei','Beiral',.5),F.n('i','Inclinação',30,'%'),F.sel('ag','Águas',[['2','2 águas'],['1','1 água'],['4','4 águas']])],
  c(v,L){const C=v.c+2*v.bei,W=v.l+2*v.bei,i=v.i/100,Ar=C*W*Math.sqrt(1+i*i),it=[];let info=[['Área real',fmt(Ar)+' m²']];
   if(v.tp==='mad'){
    if(v.pt==='pes'){it.push({k:'caibro',q:Ar/.5},{k:'ripa',q:Ar/.34})}
    it.push({k:'terca',q:Ar/(v.pt==='pes'?1.6:1.5)});
    if(v.ag!=='1'){const nt=ceil(v.c/3)+1,mt=nt*v.l*(1+Math.sqrt(1+i*i)+.6);it.push({k:'viga616',q:mt,n:`Viga 6 x 16 para ${nt} tesouras`});info.push(['Tesouras',nt+' un (a cada ≈3 m)'])}
    it.push({k:'prego',q:Ar*.15},{n:'Cupinicida / imunizante para madeira 5 L',u:'galão',p:+(120*ufFactor(S.calc.uf)).toFixed(2),q:Ar/60});
   }else{const kg=Ar*(v.pt==='pes'?14:7);it.push({k:'perfil',q:kg,n:'Aço em perfis (tesouras, terças'+(v.pt==='pes'?', caibros e ripas metálicas)':')')},{k:'fundo',q:kg*.03*2/10/3.6},{k:'esmalte',q:kg*.03*2/10/3.6},{k:'autobroc',q:Ar*6/100});info.push(['Peso estimado de aço',fmt(kg,0)+' kg ('+fmt(kg/Ar,1)+' kg/m²)'])}
   return {items:it,info,notes:['Espaçamentos usuais: caibros 50 cm, ripas pela galga da telha (≈34 cm), terças 1,5–2 m, tesouras a cada ≈3 m. Madeira tratada; estrutura dimensionada por profissional (NBR 7190 / NBR 14762).']}}},
 {id:'metalica',g:'Estruturas metálicas',n:'Estrutura metálica (galpão / cobertura)',ic:'🏭',loss:5,f:[F.len('c','Comprimento',30),F.len('l','Vão livre (largura)',15),F.len('pd','Pé-direito',6),F.len('ep','Espaçamento entre pórticos',6),F.sel('cb','Cobertura',[['lev','Leve (telha metálica / fibrocimento)'],['pes','Pesada (telha sanduíche, forro, equipamentos)']])],
  c(v,L){const A=v.c*v.l,base=v.l<=10?14:v.l<=15?17:v.l<=20?21:v.l<=30?27:34,kgm2=base*(v.cb==='pes'?1.25:1)*(v.pd>8?1.1:1),kg=A*kgm2,np=ceil(v.c/v.ep)+1,nc=np*2;
   return {items:[{k:'perfil',q:kg},{k:'chumb',q:nc*4},{k:'fundo',q:kg*.028*2/10/3.6},{k:'esmalte',q:kg*.028*2/10/3.6},{k:'autobroc',q:A*5/100}],info:[['Área coberta',fmt(A)+' m²'],['Taxa estimada',fmt(kgm2,1)+' kg/m²'],['Peso de aço',fmt(kg,0)+' kg'],['Pórticos',np+' ('+nc+' colunas)']],notes:['Estimativa de anteprojeto por taxa de consumo. O dimensionamento exige projeto (NBR 8800 / NBR 14762, vento pela NBR 6123). Use o módulo Estrutural para perfis.']}}},
 {id:'escada',g:'Estruturas metálicas',n:'Escada (cálculo e materiais)',ic:'🪜',loss:5,f:[F.len('H','Altura piso a piso',2.88),F.len('lg','Largura da escada',.9),F.len('e','Espelho desejado',17.5,'cm'),F.sel('tp','Tipo',[['conc','Concreto armado'],['met','Metálica (longarinas + chapa xadrez)']]),F.len('t','Espessura da laje da escada (concreto)',12,'cm'),F.sel('fck','Concreto',FCKOPT)],
  c(v,L){const n=Math.max(2,Math.round(v.H/v.e)),e=v.H/n,p=Math.min(.32,Math.max(.28,.64-2*e)),comp=(n-1)*p,inc=Math.sqrt(comp*comp+v.H*v.H),bl=2*e+p,ang=Math.atan(v.H/comp)*180/Math.PI;
   const it=[];const info=[['Espelhos (degraus)',n+' de '+fmt(e*100,1)+' cm'],['Pisos',(n-1)+' de '+fmt(p*100,1)+' cm'],['Comprimento horizontal',fmt(comp,2)+' m'],['Inclinação',fmt(ang,1)+'°'],['Blondel 2e + p',fmt(bl*100,1)+' cm (ideal 63 a 65)']];
   if(v.tp==='conc'){const V=v.lg*(inc*v.t+(n-1)*e*p/2);it.push(...concreto(V,v.fck),{k:'aco',q:V*90*L,nl:1,n:'Aço CA-50/CA-60 (≈90 kg/m³)'},{k:'arame',q:V*90*.02},...forma(v.lg*inc+2*(inc*v.t+(n-1)*e*p/2)+n*e*v.lg,L));info.push(['Concreto',fmt(V,3)+' m³'])}
   else{const kg=2*inc*12.2+(n-1)*v.lg*p*37.3+(n-1)*2*.6;it.push({k:'perfil',q:2*inc*12.2,n:'Longarinas perfil U 6" (2 un)'},{k:'chapax',q:(n-1)*v.lg*p*37.3,n:'Chapa xadrez 4,75 mm (degraus)'},{k:'fundo',q:kg*.03*2/10/3.6},{k:'esmalte',q:kg*.03*2/10/3.6});info.push(['Peso de aço',fmt(kg,0)+' kg'])}
   const w=[];if(e<.16||e>.18)w.push('⚠ Espelho fora de 16–18 cm (NBR 9050 para rotas acessíveis / NBR 9077).');if(p<.28)w.push('⚠ Piso menor que 28 cm.');if(bl<.63||bl>.65)w.push('⚠ Fórmula de Blondel fora de 63–65 cm.');
   return {items:it,info,notes:[...w,'Altura livre mínima sobre a escada: 2,10 m. Corrimão dos dois lados (0,92 m) e guarda-corpo onde houver desnível: veja "Corrimão e guarda-corpo".']}}},
 {id:'corrimao',g:'Acessibilidade (NBR 9050)',n:'Corrimão e guarda-corpo',ic:'🛗',loss:5,f:[F.len('c','Comprimento',6),F.sel('tp','Tipo',[['cor','Corrimão fixado na parede'],['gc','Guarda-corpo tubular'],['gv','Guarda-corpo com vidro']]),F.sel('mt','Material',[['tuboinox','Aço inox 304'],['tuboaco','Aço carbono galvanizado / pintado'],['tuboal','Alumínio']]),F.len('h','Altura do guarda-corpo',1.1),F.len('em','Espaçamento dos montantes',1.2),F.n('ld','Lados',1),F.chk('dup','Corrimão duplo (0,70 m e 0,92 m — NBR 9050)',0)],
  c(v,L){const it=[],nc=v.dup?2:1,lc=(v.c+.6)*nc*v.ld;let info=[];
   if(v.tp==='cor'){it.push({k:v.mt,q:lc,n:matName(v.mt)+' (corrimão)'},{k:'suportecor',q:(ceil(v.c/1)+1)*nc*v.ld})}
   else{const nm=(ceil(v.c/v.em)+1)*v.ld;it.push({k:v.mt,q:lc+nm*v.h,n:matName(v.mt)+` (corrimão + ${nm} montantes)`});
    if(v.tp==='gc'){const nb=ceil(v.h/.11);it.push({k:v.mt,q:v.c*v.ld*Math.max(2,nb-1),n:'Tubos horizontais/verticais de vedação (vãos ≤ 11 cm)'})}
    else it.push({k:'vidro',q:v.c*(v.h-.1)*v.ld});
    it.push({k:'chumb',q:nm*4});info.push(['Montantes',nm+' un'])}
   const w=v.tp!=='cor'&&v.h<1.1?['⚠ Guarda-corpo abaixo de 1,10 m (NBR 14718).']:[];
   return {items:it,info,notes:[...w,'Corrimão: Ø 3 a 4,5 cm, 4 cm livres da parede, prolongamento de 30 cm no início e no fim (NBR 9050). Guarda-corpo: vãos que não deixem passar esfera de 11 cm (NBR 14718).']}}},
 {id:'rampa',g:'Acessibilidade (NBR 9050)',n:'Rampa de acessibilidade',ic:'♿',loss:5,f:[F.len('h','Desnível a vencer',50,'cm'),F.len('lg','Largura da rampa',1.5),F.sel('i','Inclinação',[['5','5,00% (1:20)'],['6.25','6,25% (1:16)'],['8.33','8,33% (1:12)'],['10','10% (só reforma, sem alternativa)'],['12.5','12,5% (só reforma, sem alternativa)']],'8.33'),F.len('e','Espessura do piso de concreto',10,'cm')],
  c(v,L){const i=+v.i/100,T={5:[1.5,99],6.25:[1,14],8.33:[.8,15],10:[.2,4],12.5:[.075,1]}[v.i],ns=ceil(v.h/T[0]),cs=v.h/ns/i,ct=v.h/i,np=ns-1,cp=1.2,tot=ct+np*cp,A=(tot+2*cp)*v.lg,lc=2*2*(tot+.6);
   const w=[];if(ns>T[1])w.push(`⚠ Para ${v.i}% a norma admite no máximo ${T[1]} segmentos; reduza a inclinação ou use plataforma elevatória.`);if(v.lg<1.2)w.push('⚠ Largura abaixo do mínimo admissível (1,20 m; recomendável 1,50 m).');
   return {items:[...concreto(A*v.e,20),{k:'telaq92',q:A*1.1/6},{k:'tuboinox',q:lc,n:'Corrimão duplo dos 2 lados (0,70 e 0,92 m) com prolongamentos'},{k:'suportecor',q:ceil(tot)*4+8},{n:'Piso tátil de alerta (início e fim)',u:'m²',p:+(95*ufFactor(S.calc.uf)).toFixed(2),q:2*v.lg*.5}],
    info:[['Segmentos de rampa',`${ns} de ${fmt(cs,2)} m (desnível ${fmt(v.h/ns*100,1)} cm cada)`],['Comprimento só de rampa',fmt(ct,2)+' m'],['Patamares intermediários',`${np} de ${fmt(cp,2)} m`],['Comprimento total (sem patamares de início/fim)',fmt(tot,2)+' m'],['Área com patamares de início e fim',fmt(A,2)+' m²']],
    notes:[...w,'NBR 9050: patamares de no mínimo 1,20 m no início, no fim e entre segmentos; inclinação transversal até 2% (interna) ou 3% (externa); guia de balizamento ≥ 5 cm; corrimão nos dois lados a 0,92 e 0,70 m. Confira a edição vigente da norma.']}}},
 {id:'pcd',g:'Acessibilidade (NBR 9050)',n:'Banheiro PCD',ic:'🚻',loss:0,f:[F.len('c','Comprimento do banheiro',2.2),F.len('l','Largura do banheiro',1.7),F.len('pt','Vão livre da porta',90,'cm'),F.chk('ch','Tem chuveiro',1),F.chk('lv','Tem lavatório',1)],
  c(v,L){const ck=(ok,t)=>[(ok?'✔ ':'✘ ')+t,ok?'atende':'não atende'];const giro=Math.min(v.c,v.l)>=1.5;
   const info=[ck(giro,'Área de giro de 360° (Ø 1,50 m)'),ck(v.pt>=.8,'Porta com vão livre ≥ 0,80 m, abrindo para fora'),ck(v.c*v.l>=2.55,'Área útil compatível com bacia + transferência lateral (0,80 x 1,20 m)'),['Bacia','altura 0,46 m com assento; sem abertura frontal'],['Barras da bacia','horizontal 0,80 m na lateral e no fundo, a 0,75 m do piso'],['Lavatório','sem coluna, borda a 0,78–0,80 m, altura livre 0,73 m'],['Espelho','borda inferior a no máximo 0,90 m'],['Alarme de emergência','a 0,40 m do piso, junto à bacia'+(v.ch?' e ao banco':'')]];
   if(v.ch)info.push(['Chuveiro','box 0,90 x 0,95 m, banco articulado de 0,45 m, barras em L, sem desnível ou desnível ≤ 1,5 cm']);
   return {items:[{k:'baciapcd',q:1},{k:'barra80',q:2},...(v.lv?[{k:'lavpcd',q:1},{k:'barra70',q:2,n:'Barras de apoio do lavatório (laterais)'},{k:'torn',q:1},{k:'espelho',q:.5}]:[]),...(v.ch?[{k:'bancopcd',q:1},{k:'barra70',q:2,n:'Barras do chuveiro (em L)'}]:[]),{k:'alarme',q:1},{n:'Puxador horizontal na porta (0,40 m)',u:'un',p:+(120*ufFactor(S.calc.uf)).toFixed(2),q:1}],info,notes:['Lista de verificação resumida da NBR 9050:2020. Faça o projeto com a norma completa e confira a edição vigente.']}}},
 /* ===== instalações ===== */
 {id:'ar',g:'Instalações',n:'Ar-condicionado por ambiente',ic:'❄',loss:5,f:[F.area('A','Área do ambiente',15),F.len('pd','Pé-direito',2.7),F.n('ps','Pessoas',2),F.n('el','Aparelhos eletrônicos',1),F.sel('sol','Sol',[['600','Sem sol da tarde'],['800','Sol da tarde / último andar']]),F.sel('amb','Ambiente',[['1','Quarto / sala'],['1.15','Cozinha / ambiente com fogão'],['1.1','Escritório / comércio']]),F.len('d','Distância evaporadora–condensadora',4)],
  c(v,L){const btu=(v.A*v.sol*(v.pd>2.7?v.pd/2.7:1)+Math.max(0,v.ps-1)*600+v.el*600)*v.amb,STD=[9000,12000,18000,22000,24000,30000,36000,48000,60000],cap=STD.find(x=>x>=btu)||60000,pr={9000:2300,12000:2800,18000:3900,22000:4600,24000:5000,30000:6600,36000:7900,48000:10500,60000:13500}[cap];
   return {items:[{n:`Ar-condicionado split inverter ${cap.toLocaleString('pt-BR')} BTU/h`,u:'un',p:+(pr*ufFactor(S.calc.uf)).toFixed(2),q:1,nl:1},{k:'cobre',q:v.d+1},{k:'isol',q:(v.d+1)*2},{k:'cabopp',q:v.d+3},{k:'dreno',q:v.d+2},{k:'suporte',q:1,nl:1},{k:'disj',q:1,nl:1},{k:'fitapvc',q:1,nl:1}],
    info:[['Carga térmica estimada',fmt(btu,0)+' BTU/h'],['Aparelho indicado',cap.toLocaleString('pt-BR')+' BTU/h'],['Circuito',cap<=12000?'220 V, cabo 2,5 mm², disjuntor 16 A':cap<=24000?'220 V, cabo 4 mm², disjuntor 20–25 A':'220 V, cabo 6 mm², disjuntor 32 A (conferir o manual)']],notes:['Regra prática: 600 BTU/m² (800 com sol da tarde) + 600 por pessoa extra e por eletrônico. Para ambientes grandes ou com muito vidro, faça o cálculo de carga térmica (NBR 16401).']}}},
 {id:'eletrica',g:'Instalações',n:'Elétrica por ambiente (NBR 5410)',ic:'⚡',loss:10,f:[F.sel('tp','Ambiente',[['sala','Sala / quarto'],['coz','Cozinha / copa'],['serv','Área de serviço'],['ban','Banheiro'],['var','Varanda'],['out','Garagem / corredor / outros']]),F.len('c','Comprimento',4),F.len('l','Largura',3.5),F.n('tue','Tomadas de uso específico (chuveiro, forno, ar…)',0),F.n('ptue','Potência total dos TUEs',0,'W')],
  c(v,L){const A=v.c*v.l,P=2*(v.c+v.l);const ilVA=A<=6?100:100+60*Math.floor((A-6)/4);
   let tug,tugVA;if(v.tp==='ban'){tug=1;tugVA=600}else if(v.tp==='coz'||v.tp==='serv'){tug=ceil(P/3.5);tugVA=Math.min(3,tug)*600+Math.max(0,tug-3)*100}else if(v.tp==='var'||v.tp==='out'){tug=1;tugVA=100}else{tug=A<=2.25?1:ceil(P/5);tugVA=tug*100}
   const luz=A>20?2:1,pts=luz+tug+v.tue+1;
   return {items:[{k:'eletrod',q:pts*4+P/2},{k:'fio15',q:(luz+1)*4*3},{k:'fio25',q:tug*4*3+P},...(v.tue?[{k:'fio6',q:v.tue*8*3}]:[]),{k:'cx42',q:tug+v.tue+1},{k:'cx44',q:luz},{k:'tomada',q:tug+v.tue},{k:'interr',q:1},{k:'lampada',q:luz}],
    info:[['Área / perímetro',fmt(A)+' m² / '+fmt(P)+' m'],['Iluminação (mínimo)',luz+' ponto(s), '+ilVA+' VA'],['Tomadas de uso geral (mínimo)',tug+' TUG, '+tugVA+' VA'],['Uso específico',v.tue+' TUE, '+fmt(v.ptue,0)+' W'],['Potência do ambiente',fmt(ilVA+tugVA+v.ptue,0)+' VA']],
    notes:['Quantidades mínimas da NBR 5410 (9.5.2). Circuitos separados para iluminação, tomadas e cada TUE acima de 10 A; DR de 30 mA em áreas molhadas. Para escolher fio e disjuntor use "Circuito elétrico".']}}},
 {id:'circuito',g:'Instalações',n:'Circuito elétrico (fio e disjuntor)',ic:'🔌',loss:10,f:[F.n('P','Potência',5500,'W'),F.sel('V','Tensão',[['220','220 V'],['127','127 V'],['380','380 V (trifásico)']]),F.len('c','Comprimento do circuito (ida)',20),F.sel('tp','Uso',[['tue','Uso específico (chuveiro, forno, ar)'],['tug','Tomadas de uso geral'],['il','Iluminação']]),F.n('fp','Fator de potência',1)],
  c(v,L){const V=+v.V,tri=V===380,I=v.P/((tri?Math.sqrt(3):1)*V*(v.fp||1)),AMP=[[1.5,17.5],[2.5,24],[4,32],[6,41],[10,57],[16,76],[25,101],[35,125],[50,151],[70,192],[95,232]],DJ=[6,10,16,20,25,32,40,50,63,70,80,100,125];
   const smin=v.tp==='il'?1.5:2.5;let r=null;
   for(const [s,iz] of AMP){if(s<smin)continue;const dj=DJ.find(x=>x>=I);if(!dj||dj>iz)continue;const dv=(tri?Math.sqrt(3):2)*.0178*v.c*I/s/V*100;if(dv>4)continue;r={s,iz,dj,dv};break}
   if(!r)return {items:[],info:[['Corrente',fmt(I,1)+' A']],notes:['Carga alta demais para a tabela: consulte um projetista.']};
   const key={1.5:'fio15',2.5:'fio25',4:'fio4',6:'fio6',10:'fio10'}[r.s];
   return {items:[key?{k:key,q:v.c*3}:{n:`Cabo flexível ${fmt(r.s,0)} mm²`,u:'m',p:+(r.s*1.25*ufFactor(S.calc.uf)).toFixed(2),q:v.c*3},{k:'disj',q:1,nl:1,n:`Disjuntor ${r.dj} A`},{k:'eletrod',q:v.c}],
    info:[['Corrente de projeto',fmt(I,1)+' A'],['Seção do condutor',fmt(r.s,1)+' mm² (capacidade '+fmt(r.iz,1)+' A)'],['Disjuntor',r.dj+' A'],['Queda de tensão',fmt(r.dv,2)+'% (limite 4%)']],notes:['Método B1 (eletroduto embutido), cobre/PVC 70 °C, 2 condutores carregados, 30 °C. Agrupamento de circuitos reduz a capacidade: confira a NBR 5410.']}}},
 {id:'hidra',g:'Instalações',n:'Hidráulica e esgoto (por aparelhos)',ic:'🚿',loss:10,f:[F.n('bs','Bacias sanitárias',2),F.n('lv','Lavatórios',2),F.n('ch','Chuveiros',2),F.n('pi','Pias de cozinha',1),F.n('tq','Tanques',1),F.n('mq','Máquinas de lavar',1),F.len('d','Distância média até cada ponto',4),F.len('co','Coletor de esgoto até a rua / fossa',15),F.chk('aq','Água quente (CPVC) em chuveiros, lavatórios e pia',0)],
  c(v,L){const uhc=v.bs*6+v.lv*1+v.ch*2+v.pi*3+v.tq*3+v.mq*3,pts=v.bs+v.lv+v.ch+v.pi+v.tq+v.mq;
   const it=[{k:'pvc25',q:pts*v.d/6},{k:'pvc32',q:v.d*2/6,n:'Tubo PVC 32 mm (barrilete / alimentação)'},{k:'esg100',q:(v.bs*2+v.co)/6},{k:'esg50',q:(v.pi+v.mq)*2.5/6},{k:'esg40',q:(v.lv+v.ch+v.tq)*2/6},{k:'conex',q:pts*6},{k:'registro',q:v.ch+Math.max(1,v.bs)+1},{k:'cxsif',q:Math.max(1,v.ch)},...(v.pi?[{k:'cxgord',q:1}]:[]),{k:'cola',q:pts/6},{k:'veda',q:pts/8}];
   if(v.aq)it.push({k:'cpvc',q:(v.ch+v.lv+v.pi)*v.d/3});
   return {items:it,info:[['Pontos de água',pts],['Unidades Hunter de contribuição (UHC)',uhc],['Ramal de esgoto da bacia','DN 100'],['Coletor/subcoletor',uhc<=180?'DN 100 (até 180 UHC, i = 1%)':'DN 150 (consulte a NBR 8160)'],['Ventilação','DN 50 no mínimo (DN 75 com bacias)']],notes:['Bacia DN 100; pia e máquina DN 50; lavatório, chuveiro e tanque DN 40 (NBR 8160). Declividade: 2% até DN 75 e 1% a partir de DN 100.']}}},
 {id:'caixa',g:'Instalações',n:'Caixa d’água (reservatório)',ic:'🛢',loss:0,f:[F.n('p','Pessoas',4),F.n('c','Consumo por pessoa',150,'L/dia'),F.n('d','Dias de reserva',2),F.n('ps','Parte no reservatório superior',100,'%')],
  c(v,L){const tot=v.p*v.c*v.d,sup=tot*v.ps/100,inf=tot-sup,S_=[[310,'cx310'],[500,'cx500'],[750,'cx750'],[1000,'cx1000'],[1500,'cx1500'],[2000,'cx2000'],[3000,'cx3000'],[5000,'cx5000'],[10000,'cx10000']];
   const pick=V=>{if(V<=0)return [];const s=S_.find(x=>x[0]>=V);if(s)return [{k:s[1],q:1,nl:1}];const n=ceil(V/10000);return [{k:'cx10000',q:n,nl:1}]};
   return {items:[...pick(sup),...pick(inf),{k:'kitcx',q:(sup?1:0)+(inf?1:0),nl:1}],info:[['Consumo diário',fmt(v.p*v.c,0)+' L'],['Reserva total',fmt(tot,0)+' L'],['Superior',fmt(sup,0)+' L'],['Inferior / cisterna',fmt(inf,0)+' L']],notes:['NBR 5626: reserva mínima de 1 dia de consumo; usual 2 dias. Com cisterna: ≈60% embaixo e 40% em cima. Some a reserva de incêndio quando exigida pelos bombeiros.']}}},
 /* ===== áreas externas ===== */
 {id:'muro',g:'Áreas externas',n:'Muro (completo)',ic:'🧱',loss:5,f:[F.len('c','Comprimento',20),F.len('h','Altura',2.2),F.sel('bk','Bloco',[['c1439','Bloco de concreto 14x19x39'],['c939','Bloco de concreto 9x19x39'],['b1429','Bloco cerâmico 14x19x29'],['b929','Bloco cerâmico 9x19x29']]),F.len('ep','Espaçamento dos pilaretes',2.5),F.chk('br','Brocas sob os pilaretes (Ø 25 cm, 2 m)',1),F.chk('rv','Chapisco + reboco nas duas faces',1),F.chk('pt','Pintura nas duas faces',1)],
  c(v,L){const w=BLOCOS[v.bk][3]/100,np=ceil(v.c/v.ep)+1,Aw=v.c*v.h,it=[],info=[['Área de muro',fmt(Aw)+' m²'],['Pilaretes',np]];
   it.push(...alvenaria(Aw,v.bk,1,'1:2:8',L).items);
   const Vb=v.c*(w+.05)*.3,Vp=np*w*w*v.h,Vc=v.c*w*.15,Vbr=v.br?np*Math.PI*.25*.25/4*2:0;
   it.push(...concreto(Vb+Vp+Vc+Vbr,20).map(x=>({...x,n:(x.n||matName(x.k))+' (baldrame, pilaretes, cinta'+(v.br?', brocas':'')+')'})));
   it.push(...aco([['10',4*v.c*1.1+np*4*(v.h+.6)+(v.br?np*4*2:0)],['8',4*v.c*1.1],['5',(ceil(v.c/.15)*estribo(w+.05,.3))+np*ceil(v.h/.15)*estribo(w,w)+ceil(v.c/.2)*estribo(w,.15)]],L));
   it.push(...forma(2*.3*v.c+np*2*w*v.h+2*.15*v.c,L));
   if(v.rv){it.push(...argam(2*Aw*.005,1,0,3),...argam(2*Aw*.025,1,2,8))}
   if(v.pt)it.push(...latas(2*Aw*2/9*L,'tinta18','tinta36'));
   info.push(['Concreto',fmt(Vb+Vp+Vc+Vbr,2)+' m³']);
   return {items:it,info,notes:['Muro de divisa até ≈2,5 m em solo firme. Acima disso, arrimo ou solo fraco: projeto estrutural. Faça juntas de dilatação a cada 15–20 m.']}}},
 {id:'calcada',g:'Áreas externas',n:'Calçada e piso externo',ic:'🚶',loss:5,f:[F.area('A','Área',30),F.len('e','Espessura do concreto',7,'cm'),F.len('bb','Base de brita',5,'cm'),F.len('jt','Juntas a cada',2),F.chk('tl','Tela soldada Q-92',0),F.sel('fck','Concreto',FCKOPT,'20'),F.sel('ac','Acabamento',[['des','Concreto desempenado / vassourado'],['cer','Piso cerâmico antiderrapante (PEI 4/5)'],['ped','Pedra (miracema, São Tomé, etc.)']])],
  c(v,L){const V=v.A*v.e,lj=v.A/v.jt*2*.5,it=[...concreto(V,v.fck),{k:'brita',q:v.A*v.bb,n:'Brita (base)'},{n:'Junta de dilatação (sarrafo / perfil plástico)',u:'m',p:+(4*ufFactor(S.calc.uf)).toFixed(2),q:lj}];
   if(v.tl)it.push({k:'telaq92',q:v.A*1.1/6});
   if(v.ac==='cer')it.push({k:'piso',q:v.A*1.1,nl:1,n:'Piso cerâmico antiderrapante externo'},{k:'acii',q:v.A*5/20},{k:'rejc',q:v.A*.3});
   if(v.ac==='ped')it.push({n:'Pedra para piso externo',u:'m²',p:+(85*ufFactor(S.calc.uf)).toFixed(2),q:v.A*1.1,nl:1},...argam(v.A*.03,1,0,4));
   return {items:it,info:[['Concreto',fmt(V,3)+' m³']],notes:['Calçada pública: largura e piso tátil conforme a prefeitura e a NBR 9050 (faixa livre ≥ 1,20 m, inclinação transversal ≤ 3%).']}}},
 {id:'ferro',g:'Concreto e fundações',n:'Ferragens (peso por metro)',ic:'🔩',loss:5,f:[F.sel('b1','Bitola 1 (mm)',BIT,'10'),F.len('m1','Metros da bitola 1',120),F.sel('b2','Bitola 2 (mm)',BIT,'5'),F.len('m2','Metros da bitola 2',200),F.sel('b3','Bitola 3 (mm)',BIT,'8'),F.len('m3','Metros da bitola 3',0),F.sel('b4','Bitola 4 (mm)',BIT,'12.5'),F.len('m4','Metros da bitola 4',0)],
  c(v,L){const it=aco([[v.b1,v.m1],[v.b2,v.m2],[v.b3,v.m3],[v.b4,v.m4]],L);
   return {items:it,info:BITOLAS.map(([n,d])=>[n,fmt(kgm(d),3)+' kg/m · barra 12 m = '+fmt(kgm(d)*12,2)+' kg']),notes:['Peso linear = 0,006165 × d² (d em mm), densidade do aço 7.850 kg/m³. Arame recozido ≈2% do peso do aço.']}}}
];
const calcById=id=>CALCS.find(c=>c.id===id);

/* ---------- executar uma calculadora ---------- */
function calcVals(c){
  const st=(S.calc.inputs[c.id]=S.calc.inputs[c.id]||{}),v={};
  for(const f of c.f){if(f.t==='note')continue;const s=st[f.k];
    if(f.t==='sel')v[f.k]=s&&s.v!=null&&f.o.some(o=>o[0]===s.v)?s.v:f.d;
    else if(f.t==='chk')v[f.k]=s&&s.v!=null?!!s.v:f.d;
    else{const u=s&&s.u||f.u,raw=s&&s.v!=null?s.v:String(f.d).replace('.',','),n=evalExpr(raw||'0');const mul=f.t==='len'?LENU[u]:f.t==='area'?AREAU[u]:f.t==='vol'?VOLU[u]:1;v[f.k]=(isFinite(n)?n:0)*(mul||1)}}
  return v;
}
const INTU=new Set(['saco','lata','galão','barra','rolo','un','placa','balde','caixa','kit','pct','painel','chapa','cento','barrica','folha','tubo']);
function runCalc(c){
  const v=calcVals(c),lossP=S.calc.loss[c.id]!=null?S.calc.loss[c.id]:c.loss,L=1+lossP/100;let r;
  try{r=c.c(v,L)}catch(e){console.error(e);r={items:[],info:[],notes:['Não foi possível calcular com estes valores.']}}
  const rows=[],mg=new Map();
  for(const it of r.items||[]){if(!it||!(it.q>0))continue;const id=(it.n||it.k)+'|'+(it.u||'')+'|'+(it.pk||'')+'|'+(it.p||'')+'|'+(it.pm||'');const q=it.nl?it.q:it.q*L;
    if(mg.has(id))mg.get(id).q+=q;else mg.set(id,{...it,q,nl:1})}
  for(const it of mg.values()){
    const k=it.k,u=it.u||(MAT[k]?MAT[k][1]:'un');let q=it.q;
    q=INTU.has(u)?ceil(q):Math.ceil(q*100-1e-6)/100;
    const key=it.pk||(k?(it.pm&&it.pm!==1?k+'_'+it.pm.toFixed(2):k):'x_'+norm(it.n).replace(/[^a-z0-9]+/g,'_').slice(0,40)),own=S.calc.prices[key];
    const p=own!=null?own:it.p!=null?it.p:matPrice(k)*(it.pm||1);
    rows.push({n:it.n||matName(k),u,q,p:Math.round(p*100)/100,key,own:own!=null});}
  return {v,loss:lossP,rows,info:r.info||[],notes:r.notes||[],total:rows.reduce((a,x)=>a+x.q*x.p,0)};
}
