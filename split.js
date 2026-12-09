/* ===== MÃO DE OBRA x MATERIAIS, MARCAS SUGERIDAS e XLSX ===== */
const TRADES=/^(pedreiro|servente|pintor|eletricista|encanador|bombeiro hidraulico|carpinteiro|armador|azulejista|ladrilheiro|gesseiro|telhadista|impermeabilizador|ajudante|auxiliar (de|tecnico)|mestre de obras|engenheiro|encarregado|montador|serralheiro|vidraceiro|marceneiro|calceteiro|marmorista|soldador|topografo)/;
function isLabor(l){
  const d=norm(l.desc);
  if(/^MI-MO/.test(l.code||''))return true;
  if(/^(chp|chi)$/i.test(l.un||''))return false;
  return /com encargos|mao de obra/.test(d)||(/^(h|hora|mes)$/i.test(l.un||'')&&TRADES.test(d));
}
/* fração de mão de obra de uma composição; null quando há linha sem preço */
function laborShare(lines,resolve,depth=0,path=new Set()){
  if(!lines||!lines.length)return null;
  let mo=0,tot=0;
  for(const l of lines){
    if(l.missing)return null;
    const v=(+l.coef||0)*(+l.price||0);tot+=v;
    if(isLabor(l)){mo+=v;continue}
    const sub=depth<12&&!path.has(l.code)?resolve(l):null;
    if(sub&&sub.length){path.add(l.code);const s=laborShare(sub,resolve,depth+1,path);path.delete(l.code);if(s==null)return null;mo+=v*s}
  }
  return tot>0?mo/tot:null;
}
/* percentuais ESTIMADOS para serviços MODELO sem composição */
const EST_SHARE={PRE:.45,DEM:.85,TER:.7,FUN:.35,EST:.35,ALV:.45,COB:.3,IMP:.35,REV:.55,PIS:.35,ESQ:.15,PIN:.65,HID:.4,ELE:.45,CLI:.35,EXT:.4,FIN:.8,REC:.6};
const EST_FIX={'M-FIN-002':1,'M-FIN-003':1,'M-FIN-004':0,'M-TER-002':.2,'M-TER-006':.15,'M-DEM-007':.4};
function estShare(code){if(code in EST_FIX)return EST_FIX[code];const m=/^M-([A-Z]{3})-/.exec(code||'');return m&&m[1] in EST_SHARE?EST_SHARE[m[1]]:null}

/* marcas sugeridas: [padrão na descrição, sugestão]. Sempre "ou equivalente". */
const BRANDS=[
 [/porcelanato/,'Portobello ou Eliane - porcelanato retificado'],
 [/(piso|revestimento) ceramic/,'Eliane ou Portinari - linha cerâmica, PEI conforme o ambiente'],
 [/piso vinilico/,'Tarkett ou Durafloor - régua vinílica'],[/piso laminado/,'Durafloor ou Eucafloor - laminado'],
 [/argamassa colante|argamassa e rejunte|porcelanato com argamassa|rejunte/,'Quartzolit ou Votomassa - AC II/AC III e rejunte'],
 [/argamassa polimerica|manta asfaltica|membrana|impermeabiliz|primer asfaltico/,'Vedacit, Viapol ou Sika - sistema impermeabilizante'],
 [/cimento/,'Votoran (Votorantim) ou CSN - CP II'],
 [/emassamento|massa (corrida|acrilica|pva)/,'Suvinil ou Coral - massa corrida/acrílica'],
 [/selador|latex|tinta|textura|pintura/,'Suvinil ou Coral - linha conforme o ambiente'],
 [/esmalte|verniz/,'Coral ou Suvinil - esmalte/verniz'],
 [/aco ca|armadura|arame/,'Gerdau ou ArcelorMittal - aço CA-50/CA-60'],
 [/drywall/,'Placo ou Knauf - chapas e perfis'],[/forro de pvc/,'Plasbil ou equivalente local - forro de PVC'],
 [/fibrocimento/,'Brasilit ou Eternit - telha 6 mm sem amianto'],
 [/telha (metalica|termoacustica)|telhamento com telha (metalica|termo)/,'Fabricante certificado - perfil e espessura conforme projeto'],
 [/esgoto|tubo pvc|agua (fria|quente)|caixa sifonada|conexoes/,'Tigre ou Amanco Wavin - linha conforme a aplicação'],
 [/caixa d.agua/,'Fortlev ou Tigre - reservatório de polietileno'],
 [/vaso sanitario|lavatorio/,'Deca ou Incepa - louça, linha a definir'],
 [/torneira|registro/,'Docol ou Deca - metais, linha a definir'],
 [/chuveiro/,'Lorenzetti ou Hydra - potência conforme o circuito'],
 [/cabo de cobre/,'Prysmian ou SIL - cabo 750 V certificado'],
 [/disjuntor|quadro de distribuicao|\(dr\)|diferencial residual/,'Schneider, Siemens ou WEG'],
 [/tomada|interruptor/,'Tramontina ou Pial Legrand - linha a definir'],
 [/eletroduto|caixa de embutir/,'Tigre ou Krona'],
 [/luminaria|ponto de iluminacao/,'Intral ou Philips - LED'],
 [/split|ar-condicionado/,'LG, Midea ou Daikin - capacidade conforme cálculo térmico'],
 [/vidro/,'Vidro de fabricante certificado - espessura conforme norma'],
 [/gesso/,'Gesso de fabricante certificado'],
 [/bloco|tijolo/,'Fabricante regional certificado - dimensões do projeto'],
 [/concreto (usinado|fck)/,'Concreteira local certificada - fck do projeto']
];
function brandFor(desc){
  const d=norm(desc);if(isLabor({desc,un:''}))return '';
  const hit=BRANDS.find(b=>b[0].test(d));return hit?hit[1]+', ou equivalente':'';
}

/* ---------- gerador XLSX mínimo (zip sem compressão), com fórmulas ---------- */
const CRCT=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
const crc32=u=>{let c=0xffffffff;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return (c^0xffffffff)>>>0};
function zipStore(files){
  const enc=new TextEncoder(),parts=[],cd=[];let off=0;
  const le=(n,b)=>Array.from({length:b},(_,i)=>(n>>>(8*i))&255);
  for(const [name,str] of files){
    const nm=enc.encode(name),d=enc.encode(str),c=crc32(d);
    const h=new Uint8Array([...le(0x04034b50,4),20,0,0,8,0,0,0,0,33,0,...le(c,4),...le(d.length,4),...le(d.length,4),...le(nm.length,2),0,0]);
    parts.push(h,nm,d);
    cd.push(new Uint8Array([...le(0x02014b50,4),20,0,20,0,0,8,0,0,0,0,33,0,...le(c,4),...le(d.length,4),...le(d.length,4),...le(nm.length,2),0,0,0,0,0,0,0,0,0,0,0,0,...le(off,4)]),nm);
    off+=h.length+nm.length+d.length;
  }
  const size=cd.reduce((a,x)=>a+x.length,0);
  const end=new Uint8Array([...le(0x06054b50,4),0,0,0,0,...le(files.length,2),...le(files.length,2),...le(size,4),...le(off,4),0,0]);
  const all=[...parts,...cd,end],out=new Uint8Array(all.reduce((a,x)=>a+x.length,0));let p=0;
  for(const a of all){out.set(a,p);p+=a.length}
  return out;
}
const xesc=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const colName=i=>i<26?String.fromCharCode(65+i):colName(Math.floor(i/26)-1)+String.fromCharCode(65+i%26);
/* sheets: [{name, widths:[], rows:[[célula]]}]; célula: texto | número | {f,v,s} | {v,s}.  s: 1 cabeçalho, 2 moeda, 3 negrito moeda */
function buildXLSX(sheets){
  const cellXml=(c,r,i)=>{
    if(c==null||c==='')return '';const ref=colName(i)+(r+1);
    if(typeof c==='number')return `<c r="${ref}" s="2"><v>${c}</v></c>`;
    if(typeof c==='string')return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xesc(c)}</t></is></c>`;
    const s=c.s!=null?` s="${c.s}"`:'';
    if(c.f)return `<c r="${ref}"${s||' s="2"'}><f>${xesc(c.f)}</f><v>${c.v||0}</v></c>`;
    if(typeof c.v==='number')return `<c r="${ref}"${s}><v>${c.v}</v></c>`;
    return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xesc(c.v)}</t></is></c>`;
  };
  const head='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',ns='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const files=[
    ['[Content_Types].xml',head+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>'],
    ['_rels/.rels',head+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml',head+`<workbook ${ns} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>`+sheets.map((s,i)=>`<sheet name="${xesc(s.name.slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets><calcPr fullCalcOnLoad="1"/></workbook>'],
    ['xl/_rels/workbook.xml.rels',head+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+`<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',head+`<styleSheet ${ns}><fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDDE3EA"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="4" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`]
  ];
  sheets.forEach((s,k)=>files.push([`xl/worksheets/sheet${k+1}.xml`,head+`<worksheet ${ns}>`+(s.widths?'<cols>'+s.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')+'</cols>':'')+'<sheetData>'+s.rows.map((row,r)=>`<row r="${r+1}">${row.map((c,i)=>cellXml(c,r,i)).join('')}</row>`).join('')+'</sheetData></worksheet>']));
  return zipStore(files);
}
