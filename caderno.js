/* ===== CADERNOS TÉCNICOS SINAPI =====
   Índice dos Cadernos Técnicos de Composições (um PDF por grupo, publicados pela CAIXA) e da página de cada composição (cadidx.js).
   O texto é da CAIXA (termos de uso do site) e não fica no app: o link abre o PDF oficial na página do serviço. */
const CT_URL='https://www.caixa.gov.br/Downloads/sinapi-cadernos-tecnicos/SINAPI-CT-',CT_PAGE='https://www.caixa.gov.br/site/Paginas/downloads.aspx#categoria_533';
/* nomes de arquivo fora do padrão */
const CT_FILE={
  'escavacao-em-material-de-3a-categoria':'ESCAVACAO-EM-MATERIAL-DE-3ª-CATEGORIA',
  'fundacoes-rasas-blocos-sapatas-vigas-baldrame':'FUNDACOES-RASAS-(BLOCOS-SAPATAS-VIGAS-BALDRAME)',
  'redes-de-agua-e-esgoto-em-pead-liso-tubos-e-conexoes':'REDES-DE-AGUA-E-ESGOTO-EM-PEAD-LISO-(TUBOS-E-CONEXOES)'
};
const CT_LIST=`
Acessibilidade
Alvenaria de vedação
Alvenaria estrutural - blocos cerâmicos
Alvenaria estrutural - blocos de concreto
Alvenarias diversas
Argamassas
Armação de estacas
Armação para estruturas de concreto armado
Arrasamento de estacas
Asfalto
Assentamento de tubos de esgoto em PVC e PEAD
Assentamento de tubos de esgoto ou drenagem pluvial em concreto
Assentamento de tubos de PVC e metálicos em redes de água
Aterro e reaterro de valas
Aterros, bases, sub bases e imprimações
Bocas para bueiros
Bombas hidráulicas - centrífugas, horizontais e submersíveis
Brises
Caixas de água para edificações
Caixas enterradas
Canaletas, grelhas e caixas com grelha para drenagem
Cercas, protetores e alambrados
Chapisco
Concretagem para estruturas de concreto armado
Concreto projetado
Concreto protendido
Contrapiso
Custos horários produtivo e improdutivo dos equipamentos
Demolições e remoções
Depreciação, juros, impostos e seguros, manutenção e materiais na operação dos equipamentos
Detecção de incêndio e alarme
Dispositivos auxiliares viários
Dissipadores de energia
Dragagem
Drenagem com geocompostos
Drenagem de ar condicionado
Drenos
Dutos para ar condicionado
Eletrocalhas
Energia solar para edificações
Equipamentos de proteção coletiva
Escadas
Escavação de valas
Escavação em material de 3ª categoria
Escavação horizontal
Escavação vertical a céu aberto
Escoramento e preparo de fundo de valas
Esgotamento de vala e rebaixamento do lençol freático
Esquadrias - janelas
Esquadrias - portas
Estacas broca, strauss e escavada com fluido estabilizante
Estacas em hélice contínua
Estacas escavadas sem fluido estabilizante
Estacas metálicas
Estacas pré-moldadas
Estacas raiz
Estrutura e trama para cobertura
Estruturas de contenção - estacas, paredes diafragma e mureta guia
Estruturas de contenção - perfis pranchados, cortinas e muros de arrimo
Estruturas de madeira
Estruturas pré-fabricadas e pré-moldadas
Execução de grampo para solo grampeado
Execução de tirantes
Fachadas com placas cerâmicas e granito - insertadas
Fôrmas curvas para paredes de reservatórios de concreto
Fôrmas para estruturas de concreto armado
Fôrmas para pilares circulares
Forros
Fossas e sumidouros
Fundações rasas (blocos, sapatas, vigas baldrame)
Gabiões - execução de muro e proteção superficial
Galerias com aduelas de concreto
Geodrenos verticais
Gesso
Graute e armação
Guarda-corpo, corrimão e grade para esquadrias
Guias e sarjetas
Iluminação predial e monitoramento
Impermeabilização, proteção mecânica e tratamento de junta
Instalações de ar condicionado
Instalações de ar condicionado em cobre
Instalações de divisórias diversas
Instalações de gás e incêndio em aço e ferro galvanizado
Instalações de gás em PEX multicamadas
Instalações elétricas - eletrodutos embutidos, cabos, caixas, tomadas e interruptores
Instalações elétricas - eletrodutos, conexões e conduletes aparentes
Instalações elétricas - quadros, cabos, disjuntores, contatores e barramentos blindados
Instalações elétricas - rede de distribuição
Instalações em cobre
Instalações hidráulicas - reservação e bombas de recalque
Instalações hidráulicas em PEX
Instalações hidráulicas em PPR
Instalações para canteiros de obras
Instalações prediais de água fria em PVC
Instalações prediais de água quente em CPVC
Instalações prediais de águas pluviais - tubos, conexões, caixas e ralos
Instalações prediais de esgoto - caixas e ralos
Instalações prediais de esgoto - tubos e conexões
Lajes pré-moldadas
Lastro
Ligações prediais de água e esgoto
Limpeza de obra
Locação de obras
Louças e metais
Luminárias externas
Massa única externa
Massa única interna
Mobiliário urbano
Mobilização e desmobilização de equipamentos pesados
Monocapa
Montagem de gruas e cremalheiras
Paisagismo - plantio
Paramétricas para canteiro de obras
Paredes de concreto - armação
Paredes de concreto - concretagem
Paredes de concreto - estucamento
Paredes de concreto - fôrmas
Paredes em drywall
Parquinhos e equipamentos de ginástica ao ar livre
Passeios de concreto
Pavimentações diversas - paralelepípedos e pedras poliédricas
Pavimento intertravado
Pavimento rígido de concreto
Peitoris e chapins
Pele de vidro em fachadas
Peneiramento e ensacamento de areia em obra
Perfuração horizontal direcional - HDD
Pintura em madeira
Pintura em superfícies metálicas
Pintura externa
Pintura interna
Pintura para pisos
Pisos
Poços de visita e caixas para bocas de lobo
Postes de concreto e metálicos
Produção de concreto
Produção de concretos e argamassas utilizando agregado reciclado
Quadras e seus equipamentos
Quadros de automação de bombas
Radier, piso de concreto e laje sobre solo
Rasgos e fixações
Recomposição de pavimentos
Redes de água e esgoto em PEAD liso (tubos e conexões)
Redes de lógica, telefonia e imagem
Redes enterradas de distribuição elétrica
Remoção de entulho e descarte
Reservatórios de concreto e metálicos
Revestimentos cerâmicos externos
Revestimentos cerâmicos internos
Sinalização horizontal viária
Sinalização vertical viária
Sistema de proteção contra descargas atmosféricas - SPDA
Sistemas de medição
Sistemas de medição de gás
Sistemas hospitalares - pontos de consumo
Solda de topo em elementos de aço
Supressão vegetal
Telhamento para cobertura
Transformadores
Transporte de materiais dentro do canteiro de obras
Transporte fluvial - carga e descarga
Transporte fluvial - momento de transporte
Transporte, carga e descarga de materiais
Tratamentos superficiais
Tubulação flangeada para redes de água
Tubulões
Tunnel liner
Usinagens
Válvulas e registros para sistemas prediais
Válvulas para redes de saneamento
Vergas, contravergas e fixação de alvenaria
Vidros e espelhos
`.trim().split('\n').map(n=>({n,slug:ctSlug(n)}));
function ctSlug(s){return norm(String(s||'').replace(/ª/g,'a').replace(/º/g,'o')).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
/* sem PDF conferido (fora do CT_IDX): vai para a página de downloads da CAIXA */
const ctUrl=(c,pg)=>CT_IDX[c.slug]?CT_URL+encodeURIComponent(CT_FILE[c.slug]||c.slug.toUpperCase())+'.pdf'+(pg?'#page='+pg:''):CT_PAGE;
const ctBySlug=new Map(CT_LIST.map(c=>[c.slug,c]));
let ctCodes=null;
function ctCodeMap(){
  if(!ctCodes){ctCodes=new Map();for(const s in CT_IDX){const c=ctBySlug.get(s);let k=0,p=0;if(c&&CT_IDX[s][1])CT_IDX[s][1].split(' ').forEach(x=>{const [a,b]=x.split('.');k+=parseInt(a,36);p+=parseInt(b,36);if(!ctCodes.has(String(k)))ctCodes.set(String(k),{book:c,pg:p})})}}
  return ctCodes;
}
/* caderno de um código; sem o código no índice, tenta o nome do grupo da tabela SINAPI; senão null (não adivinha) */
function ctOf(code){
  const h=ctCodeMap().get(String(code));if(h)return h;
  const c=findItem('SINAPI',code),b=c&&ctBySlug.get(ctSlug(c.cat));return b?{book:b,pg:0}:null;
}
const ctHas=c=>c.src==='SINAPI'&&kind(c)==='C';
const ctLink=(c,label,cls='btn sm',pg)=>`<a class="${cls}" href="${esc(ctUrl(c,pg))}" target="_blank" rel="noopener">${label}</a>`;
const ctBtn=(code,label='📘 Caderno')=>`<button class="btn sm" data-act="ct-open" data-code="${esc(code)}" title="Caderno técnico SINAPI deste serviço">${label}</button>`;

let ctq='';
function ctSearch(q){
  const w=norm(q).split(' ').filter(Boolean);if(!w.length)return {books:CT_LIST,svcs:[]};
  const books=CT_LIST.filter(c=>{const k=norm(c.n);return w.every(x=>k.includes(x))});
  const svcs=SINAPI.items.length?search(q,'SINAPI','',30,'C').map(c=>({code:c.code,desc:c.desc})):[];
  if(/^\d{4,6}$/.test(q.trim())){const has=new Set(svcs.map(x=>x.code));for(const k of ctCodeMap().keys()){if(svcs.length>=30)break;if(k.startsWith(q.trim())&&!has.has(k))svcs.push({code:k,desc:''})}}
  return {books,svcs};
}
function ctCard(){
  return `<div class="card" id="ctcard"><h2>📘 Cadernos Técnicos SINAPI</h2>
  <p class="mut">Cada caderno explica como o serviço foi medido: o que está incluído, equipe, equipamentos, perdas, critério de medição, execução e normas. São ${CT_LIST.length} cadernos oficiais da CAIXA, um por grupo de serviços.</p>
  <input id="ctq" value="${esc(ctq)}" placeholder="Buscar caderno ou código SINAPI (ex.: contrapiso, 87292)" aria-label="Buscar caderno técnico" style="width:100%"><div id="ctlist"></div></div>`;
}
function ctDraw(){
  const box=$('#ctlist');if(!box)return;const {books,svcs}=ctSearch(ctq);
  const row=(a,b)=>`<div class="ct-row"><div>${a}</div>${b}</div>`;
  box.innerHTML=(books.length||svcs.length?`<div class="ct-list">${books.map(c=>row(`${esc(c.n)}<br><span class="mut">${CT_IDX[c.slug]?'atualizado em '+esc(CT_IDX[c.slug][0]):'PDF não encontrado no site da CAIXA'}</span>`,ctLink(c,CT_IDX[c.slug]?'Abrir PDF':'Site da CAIXA'))).join('')}
  ${svcs.length?`<div class="ct-h">Serviços SINAPI</div>`+svcs.map(({code,desc})=>{const h=ctOf(code);return row(`<b>${esc(code)}</b> ${esc(desc)}<br><span class="mut">${h?esc(h.book.n)+(h.pg?' · página '+h.pg:''):'caderno não localizado'}</span>`,ctBtn(code,'Ver caderno'))}).join(''):''}</div>`:`<p class="mut">Nada encontrado para “${esc(ctq)}”.</p>`)
  +`<p class="mut">Também dá para abrir o caderno pelo 📘 ao lado de cada serviço SINAPI no orçamento e na aba Serviços. ${SINAPI.items.length?'':'Para buscar pela descrição do serviço, importe a tabela SINAPI nesta página. '}Os PDFs abrem no site da CAIXA (precisa de internet).</p>`;
}
function ctModal(code){
  const c=findItem('SINAPI',code),h=ctOf(code),book=h&&h.book;
  const m=modal(`<h3>📘 Caderno técnico: ${esc(code)}</h3>${c?`<p>${esc(c.desc)} (${esc(c.un)})</p>`:''}
  ${book?`<p>Caderno: <b>${esc(book.n)}</b>${h.pg?`<br>Este serviço começa na <b>página ${h.pg}</b> do PDF.`:''}</p><p class="mut">Lá estão a composição, as características dos itens, os equipamentos, os critérios de medição e a forma de execução. ${h.pg?'No celular, o PDF pode abrir na primeira página: vá até a página '+h.pg+'.':'Procure pelo código dentro do PDF.'}</p>`
  :`<div class="warn">Não achei o caderno deste código. Ele pode ser novo, ter saído da SINAPI ou ser de outra base. Procure na lista de cadernos.</div>`}
  <div class="bar">${book?ctLink(book,'Abrir PDF da CAIXA','btn pri',h.pg):''}<button class="btn" data-act="ct-list">Ver todos os cadernos</button><button class="btn" id="no">Fechar</button></div>`);
  $('#no',m).onclick=closeModal;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-act^="ct-"]');if(!t)return;
  if(t.dataset.act==='ct-open')ctModal(t.dataset.code);
  else{ctq='';closeModal();tab='base';render();$('#ctcard').scrollIntoView({block:'start'})}
});
document.addEventListener('input',e=>{if(e.target.id==='ctq'){ctq=e.target.value;ctDraw()}});
