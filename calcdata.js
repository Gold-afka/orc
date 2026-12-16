
/* ===== CALCULADORAS: dados de referência (todos editáveis pelo usuário) ===== */
const CREF={
  date:'out/2026',
  sinapiSrc:'IBGE/SINAPI, custo médio do m² com desoneração, outubro/2026',
  matSrc:'Estimativa de mercado (média nacional, dez/2026), ajustada por estado pelo índice SINAPI/IBGE. Confira com fornecedores.'
};
/* custo médio do m² SINAPI (R$) por UF, out/2026 (IBGE). Brasil = 2.005,57 */
const SINAPI_M2={BR:2005.57,RO:2196.18,AC:2338.39,AM:2004.68,RR:2191.40,PA:2039.71,AP:2032.98,TO:2088.94,MA:1977.30,PI:1879.63,CE:1890.17,RN:1893.33,PB:1929.76,PE:1799.75,AL:1844.58,SE:1778.93,BA:1883.69,MG:1866.71,ES:1813.22,RJ:2178.29,SP:2096.45,PR:2166.36,SC:2255.42,RS:1981.13,MS:1953.53,MT:2141.55,GO:2025.78,DF:2062.82};
const UFNOME={AC:'Acre',AL:'Alagoas',AM:'Amazonas',AP:'Amapá',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MG:'Minas Gerais',MS:'Mato Grosso do Sul',MT:'Mato Grosso',PA:'Pará',PB:'Paraíba',PE:'Pernambuco',PI:'Piauí',PR:'Paraná',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RO:'Rondônia',RR:'Roraima',RS:'Rio Grande do Sul',SC:'Santa Catarina',SE:'Sergipe',SP:'São Paulo',TO:'Tocantins'};
/* CUB/m² sem desoneração (Sinduscon). Valores conferidos onde há mês; os demais são estimativas a partir do SINAPI */
const CUB_REF={
  SP:{m:'out/26',R1B:2199.84,R1N:2697.79,R1A:3265.97,R8N:2245.68},
  MG:{m:'out/26',R1B:2556.11,R1N:3127.17,R1A:3895.27,R8N:2568.85},
  DF:{m:'out/26',R1B:2482.29,R1N:2931.75,R1A:3595.57,R8N:2416.66},
  BA:{m:'out/26',R1B:2341.62,R1N:2741.70,R1A:3366.05,R8N:2255.46},
  PR:{m:'set/26',R1B:2681.59,R1N:3365.21,R1A:4109.51,R8N:2738.93},
  PB:{m:'ago/26',R1B:1642.62,R1N:2037.27,R1A:2510.14}
};
const CUB_PAD={R1B:'R1-B (residência unifamiliar, padrão baixo)',R1N:'R1-N (residência unifamiliar, padrão normal)',R1A:'R1-A (residência unifamiliar, padrão alto)',R8N:'R8-N (prédio de 8 pavimentos, padrão normal)'};
const CUB_RATIO={R1B:1.004,R1N:1.215,R1A:1.49,R8N:1};
function cubOf(uf,p){
  const o=(S.calc.cub||{})[uf+p];if(o)return {v:o,src:'valor informado por você'};
  const r=CUB_REF[uf];if(r&&r[p])return {v:r[p],src:'Sinduscon-'+uf+', '+r.m};
  if(r&&r.R1N&&!r[p]){return {v:r.R1N/CUB_RATIO.R1N*CUB_RATIO[p],src:'estimativa (proporção do R1-N de '+r.m+')',est:1}}
  return {v:SINAPI_M2[uf]*1.216*CUB_RATIO[p],src:'estimativa a partir do SINAPI/IBGE out/26',est:1};
}
/* fator regional (custo do m² da UF / média Brasil) */
const ufFactor=uf=>(SINAPI_M2[uf]||SINAPI_M2.BR)/SINAPI_M2.BR;

/* materiais: chave: [nome, unidade de compra, preço médio nacional R$] */
const MAT={
  cimento:['Cimento CP-II 50 kg','saco',38],cal:['Cal hidratada CH-III 20 kg','saco',18],
  areia:['Areia média lavada','m³',150],areiaf:['Areia fina','m³',155],brita:['Brita 1','m³',160],britag:['Brita graduada / bica corrida','m³',130],podepedra:['Pó de pedra','m³',120],
  concusin:['Concreto usinado (bombeado) fck 25','m³',640],
  argpronta:['Argamassa pronta para reboco 20 kg','saco',16],argcontra:['Argamassa pronta para contrapiso 50 kg','saco',28],autonivel:['Argamassa autonivelante 20 kg','saco',55],
  aci:['Argamassa colante AC-I 20 kg','saco',18],acii:['Argamassa colante AC-II 20 kg','saco',28],aciii:['Argamassa colante AC-III 20 kg','saco',45],
  rejc:['Rejunte cimentício 1 kg','kg',9],reja:['Rejunte acrílico 1 kg','kg',22],reje:['Rejunte epóxi 1 kg','kg',75],
  piso:['Piso cerâmico','m²',45],porc:['Porcelanato','m²',85],revp:['Revestimento cerâmico de parede','m²',42],
  nivel:['Kit nivelador (cunha + clipe)','un',0.6],espac:['Espaçador plástico (pacote 100)','pct',8],
  tinta18:['Tinta acrílica 18 L','lata',320],tinta36:['Tinta acrílica 3,6 L','galão',90],selador:['Selador acrílico 18 L','lata',150],massac:['Massa corrida / acrílica 25 kg','barrica',95],lixa:['Lixa para parede','folha',2],fita:['Fita crepe 48 mm x 50 m','rolo',14],rolo:['Kit rolo + bandeja + pincel','kit',55],
  textura:['Textura acrílica 25 kg','barrica',110],papel:['Papel de parede (0,53 x 10 m)','rolo',120],
  inter:['Bloco intertravado (piso)','m²',55],meiofio:['Meio-fio / guia de contenção','m',28],
  manta3:['Manta asfáltica 3 mm (rolo 1 x 10 m)','rolo',290],manta4:['Manta asfáltica 4 mm (rolo 1 x 10 m)','rolo',370],primer:['Primer asfáltico 18 L','lata',230],
  mliqac:['Manta líquida acrílica 18 kg','balde',290],mliqas:['Manta líquida asfáltica / emulsão 18 kg','balde',210],polim:['Argamassa polimérica bicomponente 18 kg','caixa',110],pu:['Membrana de poliuretano 18 kg','kit',780],tela:['Tela de poliéster para impermeabilização','m²',4.5],mantapvc:['Manta de PVC / TPO','m²',95],crist:['Impermeabilizante cristalizante 18 kg','balde',260],
  laminado:['Piso laminado','m²',70],assoalho:['Assoalho / tábua corrida de madeira','m²',230],taco:['Taco de madeira','m²',160],engen:['Piso de madeira engenheirado','m²',260],mantaac:['Manta acústica para piso','m²',6],colapu:['Cola PU para madeira 15 kg','balde',320],sarrafo:['Sarrafo de madeira 2,5 x 5 cm','m',4.5],rodape:['Rodapé','m',16],
  vinilc:['Piso vinílico click','m²',115],vinilg:['Piso vinílico colado (régua/placa)','m²',72],vinilm:['Piso vinílico em manta','m²',85],colavin:['Cola acrílica para vinílico 4 kg','balde',95],
  pvc:['Forro de PVC (régua 20 cm)','m²',30],metalon:['Metalon 20 x 20 (barra 6 m)','barra',45],rodaforro:['Rodaforro PVC (barra 6 m)','barra',18],paraf:['Parafusos / buchas (cento)','cento',22],
  dryforro:['Placa de gesso acartonado 1,20 x 1,80','placa',55],f530:['Perfil F530 (barra 3 m)','barra',19],tabica:['Tabica / cantoneira (barra 3 m)','barra',16],pendural:['Pendural / regulador com arame','un',3.5],massadry:['Massa para drywall 15 kg','balde',75],fitadry:['Fita de papel para drywall 150 m','rolo',35],
  plaq:['Placa de gesso 60 x 60 (plaquinha)','un',6],gessopo:['Gesso em pó 40 kg','saco',38],arameg:['Arame galvanizado nº 18','kg',30],sisal:['Sisal','kg',18],
  placadw:['Placa de drywall ST 1,20 x 1,80','placa',55],montante:['Montante 48/70 mm (barra 3 m)','barra',24],guia:['Guia 48/70 mm (barra 3 m)','barra',20],la:['Lã de vidro/rocha (isolamento)','m²',18],
  telhacer:['Telha cerâmica','un',2.9],telhacon:['Telha de concreto','un',4.3],telhafib:['Telha de fibrocimento 2,44 x 1,10 x 6 mm','un',90],telhamet:['Telha metálica trapezoidal','m²',75],telhasand:['Telha sanduíche (termoacústica)','m²',165],shingle:['Telha shingle (pacote ~3 m²)','pct',230],cumeeira:['Cumeeira','un',5],mantasub:['Manta de subcobertura','m²',7],fixtelha:['Parafuso/gancho de fixação de telha','un',1.8],
  caibro:['Caibro 5 x 6 cm','m',12],ripa:['Ripa 1,5 x 5 cm','m',3.6],terca:['Terça 6 x 12 cm','m',30],viga616:['Viga de madeira 6 x 16 cm','m',42],prego:['Prego','kg',20],
  perfil:['Aço em perfis (U, Ue, W, tubos)','kg',12],fundo:['Fundo anticorrosivo 3,6 L','galão',110],esmalte:['Tinta esmalte sintético 3,6 L','galão',120],autobroc:['Parafuso autobrocante (cento)','cento',35],chumb:['Chumbador / parabolt','un',12],chapax:['Chapa xadrez 4,75 mm','kg',13],
  aco:['Aço CA-50 / CA-60 (vergalhão)','kg',9.5],arame:['Arame recozido nº 18','kg',22],telaq92:['Tela soldada Q-92 (painel 2 x 3 m)','painel',130],
  tabua:['Tábua de pinus 30 cm (forma)','m',14],compens:['Compensado resinado 12 mm 1,10 x 2,20','chapa',120],pontalete:['Pontalete / escora de eucalipto','un',18],
  vigota:['Vigota treliçada','m',19],eps:['Bloco de EPS para laje (1,00 m)','un',9],lajota:['Lajota cerâmica para laje','un',2.6],
  emuls:['Emulsão asfáltica (impermeabilização de baldrame) 18 L','lata',190],lona:['Lona plástica preta','m²',2.5],
  cx310:['Caixa d’água 310 L','un',280],cx500:['Caixa d’água 500 L','un',360],cx750:['Caixa d’água 750 L','un',480],cx1000:['Caixa d’água 1.000 L','un',560],cx1500:['Caixa d’água 1.500 L','un',950],cx2000:['Caixa d’água 2.000 L','un',1250],cx3000:['Caixa d’água 3.000 L','un',1950],cx5000:['Caixa d’água 5.000 L','un',3300],cx10000:['Caixa d’água 10.000 L','un',6900],kitcx:['Kit instalação de caixa (boia, flanges, registro)','kit',120],
  cobre:['Tubulação de cobre par 1/4" + 3/8"','m',62],isol:['Isolamento térmico (esponjoso)','m',6],cabopp:['Cabo PP 3 x 2,5 mm²','m',9],dreno:['Mangueira de dreno','m',3.5],suporte:['Suporte para condensadora','un',85],disj:['Disjuntor','un',32],fitapvc:['Fita PVC para acabamento','rolo',12],
  eletrod:['Eletroduto corrugado 25 mm','m',2.3],fio15:['Cabo flexível 1,5 mm²','m',2.2],fio25:['Cabo flexível 2,5 mm²','m',3.1],fio4:['Cabo flexível 4 mm²','m',4.8],fio6:['Cabo flexível 6 mm²','m',7.2],fio10:['Cabo flexível 10 mm²','m',12],cx42:['Caixa de luz 4 x 2','un',2.5],cx44:['Caixa octogonal / 4 x 4','un',4.5],tomada:['Tomada 10/20 A com placa','un',16],interr:['Interruptor com placa','un',14],quadro:['Quadro de distribuição','un',140],lampada:['Luminária / lâmpada LED','un',25],
  pvc25:['Tubo PVC soldável 25 mm (6 m)','barra',32],pvc32:['Tubo PVC soldável 32 mm (6 m)','barra',55],esg100:['Tubo esgoto 100 mm (6 m)','barra',95],esg50:['Tubo esgoto 50 mm (6 m)','barra',52],esg40:['Tubo esgoto 40 mm (6 m)','barra',36],conex:['Conexões (joelhos, tês, luvas)','un',4.5],registro:['Registro (gaveta/pressão) com acabamento','un',95],cxsif:['Caixa sifonada 150 mm','un',45],cxgord:['Caixa de gordura','un',140],cpvc:['Tubo CPVC água quente 22 mm (3 m)','barra',48],cola:['Adesivo plástico para PVC 175 g','un',22],veda:['Fita veda-rosca','rolo',6],
  barra80:['Barra de apoio 80 cm (inox)','un',190],barra70:['Barra de apoio 70 cm (inox)','un',170],bancopcd:['Banco articulado para banho','un',480],baciapcd:['Bacia sanitária para PCD (com assento)','un',750],lavpcd:['Lavatório suspenso (sem coluna)','un',220],torn:['Torneira de alavanca / sensor','un',160],alarme:['Alarme de emergência (sanitário)','un',180],espelho:['Espelho','m²',260],
  tuboinox:['Tubo inox 304 Ø 1 1/2"','m',150],tuboaco:['Tubo de aço carbono Ø 1 1/2" (galvanizado)','m',48],tuboal:['Tubo de alumínio Ø 1 1/2"','m',60],suportecor:['Suporte de corrimão','un',25],vidro:['Vidro temperado/laminado 10 mm','m²',460],
  granito:['Granito (bancada, soleira, peitoril)','m²',380],silicone:['Silicone / selante','tubo',25],
  cacamba:['Caçamba / viagem de caminhão (bota-fora)','un',450],
  epi:['EPI (kit por trabalhador)','kit',120]
};
const matName=k=>MAT[k]?MAT[k][0]:k;
/* preço do material: valor próprio do usuário, senão média nacional x fator da UF */
function matPrice(k,uf){
  const own=(S.calc.prices||{})[k];if(own!=null)return own;
  const m=MAT[k];return m?Math.round(m[2]*ufFactor(uf||S.calc.uf)*100)/100:0;
}

/* aço: kg por metro = 0,006165 x d² (d em mm) */
const BITOLAS=[['CA-60 4,2 mm',4.2],['CA-60 5,0 mm',5],['CA-60 6,0 mm',6],['CA-50 6,3 mm (1/4")',6.3],['CA-50 8,0 mm (5/16")',8],['CA-50 10 mm (3/8")',10],['CA-50 12,5 mm (1/2")',12.5],['CA-50 16 mm (5/8")',16],['CA-50 20 mm (3/4")',20],['CA-50 25 mm (1")',25],['CA-50 32 mm (1 1/4")',32]];
const kgm=d=>0.006165*d*d;

/* serviço pronto (material + mão de obra), média nacional dez/2026 */
const SERV_PRONTO=[
  ['Demolição de alvenaria','m²',45],['Caçamba de entulho (4–5 m³)','un',450],['Alvenaria de bloco cerâmico','m²',115],['Chapisco','m²',14],['Reboco / massa única','m²',58],['Revestimento de gesso liso','m²',38],
  ['Contrapiso 4 cm','m²',62],['Piso cerâmico assentado','m²',125],['Porcelanato assentado','m²',175],['Revestimento de parede (azulejo)','m²',130],['Piso laminado instalado','m²',110],['Piso vinílico instalado','m²',150],
  ['Pintura acrílica (massa + 2 demãos)','m²',38],['Pintura externa (textura)','m²',48],['Forro de PVC instalado','m²',85],['Forro de gesso acartonado','m²',115],['Parede de drywall','m²',160],
  ['Telhado cerâmico completo (estrutura + telha)','m²',240],['Troca de telhas (só cobertura)','m²',95],['Impermeabilização com manta asfáltica','m²',125],['Impermeabilização com manta líquida','m²',75],
  ['Laje pré-moldada (pronta)','m²',185],['Concreto estrutural (forma + aço + concreto)','m³',2100],['Ponto elétrico (tomada/luz)','un',190],['Ponto hidráulico (água/esgoto)','un',260],
  ['Instalação de ar-condicionado split 9 a 12 mil BTU','un',850],['Instalação de ar-condicionado split 18 a 24 mil BTU','un',1150],['Porta interna completa instalada','un',950],['Janela de alumínio instalada','m²',750],
  ['Banheiro completo (reforma)','un',16000],['Cozinha (reforma com bancada)','un',22000],['Muro de bloco com reboco (2 m de altura)','m',650],['Calçada de concreto','m²',115],['Piso intertravado instalado','m²',115],
  ['Rampa de acessibilidade em concreto','m²',320],['Guarda-corpo de aço/inox','m',650],['Sistema de energia solar (residencial)','kWp',4200]
];
/* diária média nacional dez/2026 (R$) — estimativa de mercado */
const DIARIA=[['Pedreiro',230],['Servente / ajudante',145],['Mestre de obras',330],['Carpinteiro',240],['Armador',230],['Eletricista',260],['Encanador / bombeiro hidráulico',250],['Pintor',220],['Azulejista / ladrilheiro',250],['Gesseiro / drywall',240],['Serralheiro',250],['Soldador',270],['Marceneiro',260],['Vidraceiro',240],['Impermeabilizador',240],['Telhadista',240],['Técnico em refrigeração',280],['Operador de máquinas',260]];
/* salário-base mensal de referência (pisos médios de convenções coletivas 2026, estimativa) */
const SALBASE={'Pedreiro':2900,'Servente / ajudante':2100,'Mestre de obras':4600,'Carpinteiro':2950,'Armador':2900,'Eletricista':3100,'Encanador / bombeiro hidráulico':3000,'Pintor':2850,'Azulejista / ladrilheiro':2950,'Gesseiro / drywall':2950,'Serralheiro':3000,'Soldador':3300,'Marceneiro':3100,'Vidraceiro':2900,'Impermeabilizador':2900,'Telhadista':2900,'Técnico em refrigeração':3400,'Operador de máquinas':3300};
