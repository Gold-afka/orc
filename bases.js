/* ===== bases estaduais e municipais: cadastro e leitura de planilhas (sem DOM). Nenhum preço vem embutido. ===== */
const REGIONS=['Sudeste','Nordeste','Centro-Oeste','Norte','Sul'];
const bs=(id,name,uf,region,scope,url='',note='')=>({id,name,uf,region,scope,url,note});
const BASES=[
  bs('CDHU','CDHU - Boletim Referencial de Custos','SP','Sudeste','Habitação e edificações','https://app.cdhu.sp.gov.br/boletim/PROPOSTA_COMERCIAL_BOLETIM.pdf','O link é uma proposta comercial de acesso ao boletim. Confira no órgão as condições de acesso.'),
  bs('FDE','FDE - obras escolares','SP','Sudeste','Obras escolares'),
  bs('SIURB-EDIF','SIURB - Edificações','SP','Sudeste','Prefeitura de São Paulo','https://prefeitura.sp.gov.br/web/obras/w/tabelas_de_custos/355179','Edificações e infraestrutura são arquivos separados.'),
  bs('SIURB-INFRA','SIURB - Infraestrutura urbana','SP','Sudeste','Prefeitura de São Paulo','https://prefeitura.sp.gov.br/web/obras/w/tabelas_de_custos/355179'),
  bs('DER-SP','DER-SP','SP','Sudeste','Rodovias'),
  bs('EMOP','EMOP-RJ','RJ','Sudeste','Referência estadual','','Há órgãos que contratam assinatura do catálogo. Confira as condições com a EMOP.'),
  bs('SCO-RIO','SCO-Rio','RJ','Sudeste','Município do Rio de Janeiro','https://www2.rio.rj.gov.br/sco'),
  bs('SETOP','SETOP / SEINFRA-MG','MG','Sudeste','Edificações e infraestrutura estadual','','A antiga SETOP aparece também como SEINFRA-MG.'),
  bs('DER-MG','DER-MG','MG','Sudeste','Rodovias'),
  bs('SUDECAP','SUDECAP','MG','Sudeste','Belo Horizonte','https://prefeitura.pbh.gov.br/sudecap/tabela-de-precos'),
  bs('DER-ES-EDIF','DER-ES Edificações (antigo IOPES)','ES','Sudeste','Obras públicas e edificações','https://www.es.gov.br/autarquias-e-orgaos/der','O IOPES foi extinto em 2019 e o DER-ES passou a incluir edificações. Tabelas "IOPES" são antigas.'),
  bs('DER-ES-ROD','DER-ES Rodovias','ES','Sudeste','Rodovias','https://www.es.gov.br/autarquias-e-orgaos/der','Leia a nota de uso: há itens sem transporte e fórmulas com BDI.'),
  bs('ORSE','ORSE (CEHOP-SE)','SE','Nordeste','Edificações e obras em geral','http://orse.cehop.se.gov.br/default.asp'),
  bs('SEINFRA-CE','SEINFRA-CE','CE','Nordeste','Obras e serviços de engenharia','','Há versões com e sem desoneração.'),
  bs('EMBASA','EMBASA','BA','Nordeste','Saneamento'),bs('DER-BA','Rodovias - Bahia (DER)','BA','Nordeste','Rodovias'),
  bs('COMPESA','COMPESA','PE','Nordeste','Saneamento'),bs('DER-PE','DER-PE','PE','Nordeste','Rodovias'),
  bs('CAGEPA','CAGEPA','PB','Nordeste','Saneamento'),bs('DER-PB','DER-PB','PB','Nordeste','Rodovias'),
  bs('CAERN','CAERN','RN','Nordeste','Saneamento'),bs('DER-RN','DER-RN','RN','Nordeste','Rodovias'),
  bs('GOINFRA','GOINFRA (antiga AGETOP)','GO','Centro-Oeste','Obras civis e rodoviárias','https://goias.gov.br/goinfra/categoria/areas-de-atuacao/obras-civis/','Os downloads aparecem como XLS ou PDF. Se vier .xls, salve como .xlsx antes.'),
  bs('SANEAGO','SANEAGO','GO','Centro-Oeste','Saneamento'),
  bs('NOVACAP','NOVACAP','DF','Centro-Oeste','Urbanização e edificações'),bs('CAESB','CAESB','DF','Centro-Oeste','Saneamento'),
  bs('SEDOP','SEDOP-PA','PA','Norte','Desenvolvimento urbano e obras públicas'),
  bs('SEINFRA-AM','SEINFRA-AM','AM','Norte','Obras públicas'),
  bs('DER-PR','DER-PR','PR','Sul','Rodovias'),
  bs('SMOP','SMOP Curitiba','PR','Sul','Município de Curitiba','https://www.curitiba.pr.gov.br/conteudo/tabela-de-custos-smop/3297'),
  bs('SIE-SC','SIE-SC (antigo DEINFRA)','SC','Sul','Infraestrutura e rodovias','','O DEINFRA foi extinto na reforma administrativa de 2019.'),
  bs('TCE-SC','TCE-SC - planilha referencial','SC','Sul','Referencial de preços'),
  bs('DAER-RS','DAER-RS','RS','Sul','Obras rodoviárias')
];
/* estados em que a orientação informada é usar o SINAPI para edificações */
const SINAPI_NOTE={Nordeste:'BA, PE, PB e RN: para edificações, a base principal é o SINAPI (aba "SINAPI e backup").',Sul:'PR e RS: para edificações, use o SINAPI (aba "SINAPI e backup").'};
const REGIME_TXT={com:'com desoneração',sem:'sem desoneração','':'regime não informado'};

/* abre XLSX, CSV ou ZIP e devolve as abas */
async function readAny(u8,fileName){
  if(u8[0]===0xD0&&u8[1]===0xCF&&u8[2]===0x11&&u8[3]===0xE0)throw new Error('Este é um Excel antigo (.xls), que o app não lê. Abra no Excel ou LibreOffice e use "Salvar como" .xlsx.');
  if(u8[0]===0x25&&u8[1]===0x50&&u8[2]===0x44&&u8[3]===0x46)throw new Error('Tabela em PDF não é importada. Baixe a versão em Excel ou CSV no site do órgão.');
  const csv=(bytes,name)=>{let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch(_){t=new TextDecoder('windows-1252').decode(bytes)}const r=parseCSV(t.replace(/^﻿/,''));return [{name,rows:async()=>r}]};
  if(!(u8[0]===0x50&&u8[1]===0x4B)){
    if(/\.(csv|txt)$/i.test(fileName))return csv(u8,fileName);
    throw new Error('Formato não reconhecido. Use .xlsx, .csv ou .zip com um desses arquivos (HTML renomeado para .xls também não é lido).');
  }
  const files=unzip(u8);
  const book=async(f,prefix)=>{const wb=await openXlsx(f);return wb.sheets.map(s=>({name:prefix+s.name,rows:()=>wb.rows(s)}))};
  if(files['xl/workbook.xml'])return book(files,'');
  const out=[];
  for(const n of Object.keys(files).filter(n=>/\.(xlsx|csv)$/i.test(n)).slice(0,30)){
    const d=await files[n](),short=n.split('/').pop();
    if(/\.csv$/i.test(n))out.push(...csv(d,short));else out.push(...await book(unzip(d),short+' › '));
  }
  if(!out.length)throw new Error('O ZIP não contém arquivos .xlsx ou .csv.');
  return out;
}
/* palpite de cabeçalho e colunas (a pessoa confere e pode trocar). Índices a partir de 0; -1 = não usar */
function guessMap(rows){
  const clean=r=>Array.from(r||[],x=>norm(x).replace(/[().:*$\/-]/g,' ').replace(/\s+/g,' ').trim());
  let best={score:0,header:-1};
  rows.slice(0,80).forEach((r,i)=>{
    const h=clean(r),has=re=>h.some(x=>x&&x.length<60&&re.test(x));
    const score=(has(/^(descri|discrimina|especifica|servico|insumo|material$)/)?3:0)+(has(/^(cod|item|ref)/)?2:0)+(has(/^(un|und|unid|unidade|u m)$|^unid/)?2:0)+(has(/(preco|custo|valor|total|unitario)/)?2:0);
    if(score>best.score)best={score,header:i};
  });
  const m={header:best.score>=4?best.header:-1,code:-1,desc:-1,un:-1,price:-1,mat:-1,mo:-1};
  if(m.header<0)return m;
  /* cabeçalhos em duas linhas: junta a linha seguinte quando ela não parece dado */
  const a=clean(rows[m.header]),next=rows[m.header+1]||[],isHead=!next.some(x=>typeof x==='number')&&clean(next).some(x=>/(material|mao de obra|total|unit)/.test(x));
  const c=isHead?clean(next):[],h=Array.from({length:Math.max(a.length,c.length)},(_,i)=>((a[i]||'')+' '+(c[i]||'')).trim());
  if(isHead)m.header++;
  const first=(...res)=>{for(const re of res){const i=h.findIndex((x,i)=>x&&re.test(x)&&!Object.values({c:m.code,d:m.desc,u:m.un,a:m.mat,o:m.mo}).includes(i));if(i>=0)return i}return -1};
  m.code=first(/^cod(?!.*aux)/,/^cod/,/^ref/,/^item/);
  m.desc=first(/^descri/,/^discrimina/,/^especifica/,/^servico/,/descri/,/^insumo/);
  m.un=first(/^(un|und|unid|unidade|u m)$/,/^unid/,/^un /);
  m.mo=first(/mao de obra/,/^m ?o($| )/);
  m.mat=first(/^materia/,/^mat($| )/,/(unitario|custo|preco|valor)s? materia/);
  m.price=first(/(custo|preco|valor) total/,/^total/,/(custo|preco|valor) unit/,/^(preco|custo|valor)/,/total/,/unitario/);
  return m;
}
/* extrai os itens conforme as colunas escolhidas. bdi = % já embutido nos preços (retirado para chegar ao custo) */
function extractItems(rows,m,tipo,bdi){
  const items=[],seen=new Map();let skipped=0,dup=0,split=0,bad=0,cat='';
  const num=(r,i)=>{if(i<0)return NaN;const v=r[i];if(typeof v==='string'&&/^\s*-\s*$/.test(v))return 0;return parseNum(v)};
  const div=1+(bdi>0?bdi:0)/100,r4=v=>Math.round(v/div*10000)/10000;
  for(let i=m.header+1;i<rows.length;i++){
    const r=rows[i]||[];
    const code=String(r[m.code]==null?'':r[m.code]).trim(),desc=String(r[m.desc]==null?'':r[m.desc]).replace(/\s+/g,' ').trim();
    const mat=num(r,m.mat),mo=num(r,m.mo),parts=mat>=0&&mo>=0;
    let price=m.price>=0?num(r,m.price):parts?mat+mo:NaN;
    if(!desc)continue;
    if(!code||code==='0'||!(price>0)||/^c[oó]d/i.test(code)){if(!(price>0)&&desc.length<90)cat=desc;skipped++;continue}
    let share=null;
    if(parts&&mat+mo>0){if(Math.abs(mat+mo-price)<=Math.max(0.05,price*0.01)){share=mo/(mat+mo)}else bad++}
    const key=tipo==='I'?'I-'+code:code;
    if(seen.has(key)){dup++;continue}
    const it={code:key,tipo,desc,un:String(m.un>=0&&r[m.un]!=null?r[m.un]:'').trim(),price:r4(price),cat:tipo==='I'?'Insumos':(cat||'Composições')};
    if(share!=null){it.share=Math.round(share*1e6)/1e6;split++}
    seen.set(key,1);items.push(it);
  }
  return {items,skipped,dup,split,bad};
}
