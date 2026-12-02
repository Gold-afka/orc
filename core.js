/* ===== NÚCLEO: cálculo, leitura de planilhas e PDF (sem DOM) ===== */
const UFS=['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'];

/* número no padrão brasileiro: "1.234,56" -> 1234.56 */
function parseNum(s){
  if(typeof s==='number')return s;
  s=String(s==null?'':s).trim().replace(/R\$|\s/g,'');
  if(!s)return NaN;
  if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
  else if(/^-?\d{1,3}(\.\d{3}){2,}$/.test(s))s=s.replace(/\./g,'');
  return /^-?(\d+(\.\d*)?|\.\d+)$/.test(s)?Number(s):NaN;
}
/* fórmulas como no Excel: =3,5*2,8-(0,8*2,1)  (sem eval) */
function evalExpr(src){
  let s=String(src).trim().replace(/^=/,'').replace(/\s/g,'').replace(/[x×]/gi,'*').replace(/÷/g,'/');
  if(!s)return NaN;
  let i=0;
  const expr=()=>{let v=term();while(s[i]==='+'||s[i]==='-'){const o=s[i++],b=term();v=o==='+'?v+b:v-b}return v};
  const term=()=>{let v=fac();while(s[i]==='*'||s[i]==='/'){const o=s[i++],b=fac();v=o==='*'?v*b:v/b}return v};
  const fac=()=>{
    let v;
    if(s[i]==='-'){i++;return -fac()}
    if(s[i]==='+'){i++;return fac()}
    if(s[i]==='('){i++;v=expr();if(s[i++]!==')')return NaN}
    else{const m=/^[\d.,]+/.exec(s.slice(i));if(!m)return NaN;i+=m[0].length;v=parseNum(m[0])}
    if(s[i]==='%'){i++;v/=100}
    return v;
  };
  const r=expr();
  return i===s.length&&isFinite(r)?r:NaN;
}
function round2(v,trunc){const x=v*100;return (trunc?Math.floor(x+1e-6):Math.sign(x)*Math.round(Math.abs(x)+1e-7))/100}

/* ---------- BDI ---------- */
function taxEff(t,gov){
  if(!t.on)return 0;
  let r=(+t.rate||0)/100*((t.base==null?100:+t.base)/100)*(1-(+t.red||0)/100);
  if(gov&&t.mode==='fora')r*=1-0.442;
  return r;
}
/* BDI = [(1+AC+S+R+G)(1+DF)(1+L)(1+tFora)] / (1-tDentro) - 1 */
/* method "tcu": fórmula exata do Ac. 2622/2013 (todos os tributos em I) */
function calcBDI(p,taxes,gov,noISS,method){
  const ref=method==='reforma';
  const n=k=>(+p[k]||0)/100;
  let ti=0,to=0;
  for(const t of taxes){
    if(noISS&&t.mode==='dentro'&&t.sphere==='Municipal')continue;
    if(ref&&t.mode==='fora')to+=taxEff(t,gov);else ti+=taxEff(t,ref&&gov);
  }
  const core=(1+n('ac')+n('s')+n('r')+n('g'))*(1+n('df'))*(1+n('l'));
  const bdi=ti<1?core*(1+to)/(1-ti)-1:0;
  return {bdi,ti,to,core};
}
function calcBudget(b){
  if(typeof hydrate==='function')hydrate(b);
  const trunc=b.rounding==='trunc';
  const ref=b.method==='reforma',gov=ref&&b.gov;
  const A=calcBDI(b.bdi,b.taxes,gov,false,b.method), B=calcBDI(b.bdi2,b.taxes,gov,true,b.method);
  const pct=x=>b.bdiRound===false?x:Math.round(x*10000)/10000;
  A.used=b.bdiManual!=null?b.bdiManual/100:pct(A.bdi); B.used=pct(B.bdi);
  const stages=[],base={std:0,dif:0};let direct=0,total=0;
  const mode=b.scope||'all',T={moCost:0,matCost:0,moSale:0,matSale:0,unsplitCost:0,unsplit:0};
  b.stages.forEach((st,si)=>{
    let sd=0,sv=0;
    const items=st.items.map((it,ii)=>{
      const q=+it.qty||0,c=+it.cost||0,r=it.dif?B.used:A.used;
      const incMo=mode!=='mat',incMat=mode!=='mo'&&!it.noMat,sh=it.share==null?null:it.share;
      const moU=sh==null?null:round2(c*sh),matU=sh==null?null:round2(c-moU);
      const unitCost=incMo&&incMat?c:sh==null?0:(incMo?moU:0)+(incMat?matU:0);
      const unit=round2(unitCost*(1+r),trunc),cost=round2(q*unitCost,trunc),tot=round2(q*unit,trunc);
      const moCost=incMo&&sh!=null?round2(q*moU,trunc):0,matCost=incMat&&sh!=null?(incMo?round2(cost-moCost):cost):0;
      const moUnit=incMo&&sh!=null?round2(moU*(1+r),trunc):0,matUnit=incMat&&sh!=null?(incMo?round2(unit-moUnit):unit):0;
      const moSale=incMo&&sh!=null?(incMat?round2(q*moUnit,trunc):tot):0,matSale=incMat&&sh!=null?(incMo?round2(tot-moSale):tot):0;
      T.moCost+=moCost;T.matCost+=matCost;T.moSale+=moSale;T.matSale+=matSale;
      if(sh==null&&(incMo||incMat)){T.unsplitCost+=cost;if(q>0)T.unsplit++}
      sd+=cost;sv+=tot;base[it.dif?'dif':'std']+=tot;
      return {it,num:(si+1)+'.'+(ii+1),unit,cost,tot,incMo,incMat,moU,matU,moCost,matCost,moUnit,matUnit,moSale,matSale};
    });
    sd=round2(sd);sv=round2(sv);direct+=sd;total+=sv;
    stages.push({st,num:String(si+1),items,direct:sd,total:sv});
  });
  direct=round2(direct);total=round2(total);
  for(const k of ['moCost','matCost','moSale','matSale','unsplitCost'])T[k]=round2(T[k]);
  const taxRows=b.taxes.filter(t=>t.on&&taxEff(t,gov)>0).map(t=>{
    let val=0;
    for(const [k,R,noISS] of [['std',A,false],['dif',B,true]]){
      if(noISS&&t.mode==='dentro'&&t.sphere==='Municipal')continue;
      const net=base[k]/(1+R.to); /* receita sem tributos "por fora" */
      val+=net*taxEff(t,gov);
    }
    return {t:ref?t:{...t,mode:'dentro'},eff:taxEff(t,gov),val:round2(val)};
  });
  const all=stages.flatMap(S=>S.items);
  all.forEach(r=>r.pct=total?r.tot/total:0);
  const ranked=all.slice().sort((a,b)=>b.tot-a.tot);let acc=0;
  ranked.forEach((r,i)=>{r.rank=i+1;r.cls=!r.tot?'-':acc<0.8-1e-9?'A':acc<0.95-1e-9?'B':'C';acc+=r.pct;r.acc=acc});
  stages.forEach(S=>S.pct=total?S.total/total:0);
  return {...T,mode,ranked,A,B,stages,direct,total,bdiValue:round2(total-direct),taxRows,hasDif:base.dif!==0};
}

/* ---------- composições e relação de insumos ----------
   resolve(linha) devolve as sublinhas quando a linha é uma composição auxiliar */
const compTotal=lines=>round2(lines.reduce((a,l)=>a+(+l.coef||0)*(+l.price||0),0));
function explode(items,compFor,resolve,keepFor){
  const map=new Map(),without=[];
  const walk=(lines,q,depth,path,keep)=>lines.forEach(l=>{
    const sub=depth<12&&!path.has(l.code)&&!isLabor(l)?resolve(l):null;
    if(sub&&sub.length){path.add(l.code);walk(sub,q*l.coef,depth+1,path,keep);path.delete(l.code);return}
    if(keep&&!keep(l))return;
    const k=(l.code||'')+'|'+l.desc+'|'+l.un+'|'+l.price;
    const e=map.get(k)||{code:l.code||'-',desc:l.desc,un:l.un,price:+l.price||0,qty:0};
    e.qty+=q*(+l.coef||0);map.set(k,e);
  });
  items.forEach(it=>{if(!(it.qty>0))return;const c=compFor(it);if(c&&c.length)walk(c,it.qty,0,new Set([it.code]),keepFor&&keepFor(it));else without.push(it)});
  const list=[...map.values()].map(e=>({...e,total:round2(e.qty*e.price)})).sort((a,b)=>b.total-a.total);
  return {list,without,total:round2(list.reduce((a,e)=>a+e.total,0))};
}
/* aba "Analítico" da SINAPI: {código: [[tipo, código, coef, descrição, un], ...]} */
function parseAnalytic(rows){
  let hr=-1,cp,ci,tp,dc,un,cf;
  rows.slice(0,40).forEach((r,i)=>{
    if(hr>=0)return;const h=Array.from(r,norm),f=p=>h.findIndex(x=>x.startsWith(p));
    if(f('codigo da composicao')>=0&&f('codigo do item')>=0&&f('coeficiente')>=0){hr=i;cp=f('codigo da composicao');ci=f('codigo do item');tp=f('tipo');dc=f('descricao');un=f('unid')}
    if(hr===i)cf=f('coeficiente');
  });
  if(hr<0)return null;
  const map={};let parent='';
  for(let i=hr+1;i<rows.length;i++){
    const r=rows[i],txt=k=>String(k>=0&&r[k]!=null?r[k]:'').trim();
    const p=txt(cp);if(p&&p!=='0')parent=p;
    const code=txt(ci),coef=parseNum(r[cf]);
    if(!parent||!code||code==='0'||!(coef>=0))continue;
    (map[parent]=map[parent]||[]).push([norm(txt(tp)).startsWith('comp')?'C':'I',code,coef,txt(dc),txt(un)]);
  }
  return map;
}

/* ---------- ZIP / XLSX ---------- */
async function inflate(u8){
  const st=new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(st).arrayBuffer());
}
function unzip(u8){
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);let e=-1;
  for(let i=u8.length-22;i>=0&&i>u8.length-70000;i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('Arquivo ZIP/XLSX inválido ou corrompido.');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};
  for(let k=0;k<n;k++){
    const method=dv.getUint16(p+10,true),size=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
    const raw=u8.subarray(p+46,p+46+nl);
    const utf=dv.getUint16(p+8,true)&0x800;
    let name;try{name=new TextDecoder('utf-8',{fatal:!utf}).decode(raw)}catch(_){name=new TextDecoder('latin1').decode(raw)}
    files[name]=async()=>{
      const s=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true),d=u8.subarray(s,s+size);
      if(method===0)return d;if(method===8)return inflate(d);throw new Error('Compactação não suportada no ZIP.');
    };
    p+=46+nl+xl+cl;
  }
  return files;
}
const unxml=s=>s.replace(/&(#x?[0-9a-f]+|\w+);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):+e.slice(1)):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[e]||m));
const textOf=x=>{let s='';x.replace(/<rPh[\s\S]*?<\/rPh>/g,'').replace(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g,(m,a)=>{s+=a});return unxml(s)};
const colIdx=r=>{let n=0;for(let i=0;i<r.length;i++){const c=r.charCodeAt(i);if(c<65||c>90)break;n=n*26+c-64}return n-1};
async function openXlsx(files){
  const get=async n=>files[n]?new TextDecoder().decode(await files[n]()):'';
  const wb=await get('xl/workbook.xml'),rels=await get('xl/_rels/workbook.xml.rels');
  if(!wb)throw new Error('O arquivo não é uma planilha XLSX.');
  const attr=(s,a)=>{const m=new RegExp('\\s'+a+'="([^"]*)"').exec(s);return m?unxml(m[1]):''};
  const rm={};(rels.match(/<Relationship\s[^>]*>/g)||[]).forEach(r=>rm[attr(r,'Id')]=attr(r,'Target'));
  const sheets=(wb.match(/<sheet\s[^>]*>/g)||[]).map(s=>{let t=rm[attr(s,'r:id')]||'';t=t.startsWith('/')?t.slice(1):'xl/'+t;return {name:attr(s,'name'),path:t}});
  const sst=((await get('xl/sharedStrings.xml')).match(/<si>[\s\S]*?<\/si>|<si\/>/g)||[]).map(textOf);
  return {sheets,async rows(sh){
    const xml=await get(sh.path),rows=[];
    const rr=/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g;let m;
    while((m=rr.exec(xml))){
      const row=[];if(m[1]){
        const cr=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;let c,next=0;
        while((c=cr.exec(m[1]))){
          const ref=/\sr="([A-Z]+)/.exec(c[1]),i=ref?colIdx(ref[1]):next;next=i+1;
          const t=(/\st="(\w+)"/.exec(c[1])||[])[1],body=c[2]||'';
          let v=(/<v>([\s\S]*?)<\/v>/.exec(body)||[])[1];
          if(t==='s')v=sst[+v];else if(t==='inlineStr')v=textOf(body);
          else if(v!=null){v=unxml(v);if(t!=='str'&&t!=='e')v=Number(v)}
          /* códigos do SINAPI podem vir como =HYPERLINK(...;código) com valor em cache 0 */
          const f=(/<f(?:\s[^>]*)?>([\s\S]*?)<\/f>/.exec(body)||[])[1];
          if(f&&/HYPERLINK/i.test(f)&&(!v||v==='0')){const h=/[,;]\s*"?(\d+)"?\s*\)\s*$/.exec(unxml(f));if(h)v=h[1]}
          row[i]=v;
        }
      }
      rows.push(row);
    }
    return rows;
  }};
}
function parseCSV(text){
  const first=text.slice(0,3000);
  const d=[';','\t',','].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"'&&!f)q=true;else if(c===d){row.push(f);f=''}
    else if(c==='\n'){row.push(f);rows.push(row);row=[];f=''}else if(c!=='\r')f+=c;
  }
  if(f||row.length){row.push(f);rows.push(row)}
  return rows;
}
const norm=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();

/* Interpreta uma aba: formato nacional (uma coluna por UF) ou lista simples */
function parseTable(rows,uf){
  const head=rows.slice(0,40);
  let ufRow=-1,ufCol=-1;
  head.forEach((r,i)=>{
    const cells=Array.from(r,x=>String(x==null?'':x).trim().toUpperCase());
    if(ufRow<0&&cells.filter(x=>UFS.includes(x)).length>=20){ufRow=i;ufCol=cells.indexOf(uf)}
  });
  let hr=-1,cc=-1,dc=-1,un=-1,pc=-1,gc=-1;
  head.forEach((r,i)=>{
    if(hr>=0)return;
    const h=Array.from(r,norm);
    const d=h.findIndex(x=>x.startsWith('descricao'));
    const c=h.findIndex(x=>x.startsWith('codigo')&&!x.includes('classe'));
    if(d>=0&&c>=0){hr=i;cc=c;dc=d;un=h.findIndex(x=>x==='un'||x==='und'||x.startsWith('unid'));
      pc=h.findIndex(x=>/^(preco|custo|valor)/.test(x)&&!x.startsWith('origem')&&!x.includes('origem'));
      gc=h.findIndex(x=>/^(grupo|classifica|categoria|classe)/.test(x))}
  });
  if(hr<0)return {error:'cabeçalho com "Código" e "Descrição" não encontrado'};
  const national=ufRow>=0;
  if(national){if(ufCol<0)return {error:'coluna da UF '+uf+' não encontrada'};pc=ufCol}
  if(pc<0)return {error:'coluna de preço não encontrada'};
  const items=[];let skipped=0;
  for(let i=Math.max(hr,ufRow)+1;i<rows.length;i++){
    const r=rows[i];
    const code=String(r[cc]==null?'':r[cc]).trim(),desc=String(r[dc]==null?'':r[dc]).trim();
    if(!desc)continue;
    const price=parseNum(r[pc]);
    if(!code||code==='0'||!(price>0)){skipped++;continue}
    items.push({code,desc,un:String(un>=0&&r[un]!=null?r[un]:'').trim(),price:Math.round(price*10000)/10000,cat:String(gc>=0&&r[gc]!=null?r[gc]:'').trim()});
  }
  return {items,skipped,national};
}
/* Aceita o ZIP da Caixa, o XLSX de referência ou um CSV */
async function readSinapi(u8,fileName,uf,regime,withInputs,withComp){
  let name=fileName;
  const out={items:[],skipped:0,log:[],comp:''};
  const compFrom=s=>{const m=/(20\d\d)[_\-. ]?(0[1-9]|1[0-2])(?!\d)/.exec(s);return m?m[2]+'/'+m[1]:''};
  out.comp=compFrom(name);
  if(/\.(csv|txt)$/i.test(name)){
    let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(u8)}catch(_){t=new TextDecoder('windows-1252').decode(u8)}
    const r=parseTable(parseCSV(t.replace(/^﻿/,'')),uf);
    if(r.error)throw new Error('CSV: '+r.error);
    r.items.forEach(x=>x.tipo='C');out.items=r.items;out.skipped=r.skipped;out.log.push('CSV: '+r.items.length+' itens');return out;
  }
  let files=unzip(u8);
  if(!files['xl/workbook.xml']){
    const names=Object.keys(files).filter(n=>/\.xlsx$/i.test(n));
    const pick=names.find(n=>/refer.{0,3}ncia/i.test(n))||(names.length===1?names[0]:null);
    if(!pick)throw new Error('Não achei a planilha "SINAPI_Referência" dentro do ZIP.');
    name=pick;out.comp=compFrom(pick)||out.comp;files=unzip(await files[pick]());
  }
  const wb=await openXlsx(files);
  const find=n=>wb.sheets.find(s=>s.name.trim().toUpperCase()===n);
  const comp=find(regime==='com'?'CCD':'CSD'),ins=find(regime==='com'?'ICD':'ISD');
  let plan=[];
  if(comp||ins){if(comp)plan.push([comp,'C']);if(ins&&withInputs)plan.push([ins,'I'])}
  else if(wb.sheets.some(s=>/^(CSD|CCD|ISD|ICD)$/i.test(s.name.trim())))throw new Error('A planilha não tem as abas do regime escolhido.');
  else plan=[[wb.sheets[0],'C']];
  for(const [sh,tipo] of plan){
    const r=parseTable(await wb.rows(sh),uf);
    if(r.error)throw new Error('Aba '+sh.name+': '+r.error+'.');
    r.items.forEach(x=>{x.tipo=tipo;out.items.push(x)});out.skipped+=r.skipped;
    out.log.push('Aba '+sh.name+': '+r.items.length+' itens com preço, '+r.skipped+' linhas ignoradas');
  }
  const an=withComp&&wb.sheets.find(s=>norm(s.name)==='analitico');
  if(an){
    const m=parseAnalytic(await wb.rows(an));
    if(m&&Object.keys(m).length){out.comp_=m;out.log.push('Aba '+an.name+': composições analíticas de '+Object.keys(m).length+' serviços')}
    else out.log.push('Aba '+an.name+': não reconheci o layout; composições analíticas não importadas');
  }else if(withComp)out.log.push('Arquivo sem aba "Analítico": composições analíticas não importadas');
  if(!out.items.length)throw new Error('Nenhum item com preço foi encontrado.');
  return out;
}

/* ---------- PDF (gerador próprio, Helvetica) ---------- */
const HW=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const pdfClean=s=>String(s==null?'':s).replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/…/g,'...').replace(/[\r\n\t]+/g,' ').replace(/[^\x20-\x7e\xa0-\xff]/g,'?');
function textW(s,size,bold){
  let w=0;for(const ch of pdfClean(s)){const c=ch.normalize('NFD').charCodeAt(0);w+=HW[c-32]||556}
  return w*size/1000*(bold?1.07:1);
}
function wrap(s,width,size,bold){
  const out=[];let line='';
  for(let w of pdfClean(s).split(' ')){
    const t=line?line+' '+w:w;
    if(textW(t,size,bold)<=width){line=t;continue}
    if(line)out.push(line);
    while(textW(w,size,bold)>width){let k=w.length-1;while(k>1&&textW(w.slice(0,k),size,bold)>width)k--;out.push(w.slice(0,k));w=w.slice(k)}
    line=w;
  }
  out.push(line);return out;
}
const fmt=(v,d=2)=>(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const fmtQ6=v=>(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:7});
const fmtQ=v=>(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:4});

function buildPDF(b,R,opt){
  const W=842,H=595,M=30,pages=[];let c,y;
  const esc=s=>pdfClean(s).replace(/[\\()]/g,'\\$&');
  const text=(x,yy,s,o={})=>{const sz=o.size||8;let xx=x;if(o.align==='r')xx=x-textW(s,sz,o.bold);if(o.align==='c')xx=x-textW(s,sz,o.bold)/2;
    c.push(`${o.color||'0 0 0'} rg BT /${o.bold?'F2':'F1'} ${sz} Tf ${xx.toFixed(2)} ${(H-yy).toFixed(2)} Td (${esc(s)}) Tj ET`)};
  const rect=(x,yy,w,h,col)=>c.push(`${col} rg ${x} ${(H-yy-h).toFixed(2)} ${w} ${h.toFixed(2)} re f`);
  const line=(x1,yy,x2)=>c.push(`0.75 G 0.4 w ${x1} ${(H-yy).toFixed(2)} m ${x2} ${(H-yy).toFixed(2)} l S`);
  const co=opt.company||{};
  const hex=/^#[0-9a-f]{6}$/i.test(co.color||'')?co.color:'#17324f';
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const NAVY=rgb.map(v=>v.toFixed(3)).join(' ');
  const onC=(0.299*rgb[0]+0.587*rgb[1]+0.114*rgb[2])>0.62?'0 0 0':'1 1 1';
  const logo=co.logo&&/^data:image\/jpeg;base64,/.test(co.logo.data)?co.logo:null;
  const cli=!!opt.client; /* versão para cliente: sem custo direto e sem BDI */
  const sp=!!opt.split&&!opt.memorial,mo=sp&&R.mode!=='mat',mat=sp&&R.mode!=='mo';
  let cols=[['Item',sp?28:32,'l'],...(co.hideCode?[]:[['Código',sp?50:56,'l','code']]),...(co.hideSource||sp?[]:[['Fonte',52,'l','src']]),['Descrição do serviço',0,'l','desc'],['Un.',sp?22:26,'c','un'],['Quant.',sp?42:52,'r','qty'],
    ...(mo?[['M.O. unit.',46,'r','mou'],['M.O. total',54,'r','mot']]:[]),...(mat?[['Mat. unit.',46,'r','mau'],['Mat. total',54,'r','mat']]:[]),
    ...(cli||sp?[]:[['Custo unit.',58,'r','cost']]),[cli?'Preço unit.':'Unit. c/ BDI',sp?50:62,'r','unit'],['Preço total',sp?58:70,'r','tot'],...(opt.pct?[['% total',sp?34:40,'r','pct']]:[])];
  const flex=W-2*M-cols.reduce((a,k)=>a+k[1],0);cols.find(k=>k[3]==='desc')[1]=flex;
  let x0=M;cols=cols.map(([t,w,a,id])=>{const o={t,w,a,id:id||'item',x:x0};x0+=w;return o});
  const ix=id=>cols.findIndex(k=>k.id===id);
  const cell=(i,s,yy,o={})=>{const k=cols[i];text(k.a==='r'?k.x+k.w-3:k.a==='c'?k.x+k.w/2:k.x+3,yy,s,Object.assign({align:k.a==='l'?undefined:k.a},o))};
  const title=(opt.memorial?'MEMORIAL DESCRITIVO':co.title||'ORÇAMENTO DE OBRA')+(b.number?'  Nº '+b.number:'');
  let first=0; /* páginas antes da tabela (capa e escopo da proposta) */
  const newPage=(table)=>{
    c=[];pages.push(c);
    if(pages.length===first+1){
      let tx0=M,hh=0;
      if(logo){const k=Math.min(150/logo.w,58/logo.h),lw=logo.w*k,lh=logo.h*k;c.push(`q ${lw.toFixed(2)} 0 0 ${lh.toFixed(2)} ${M} ${(H-24-lh).toFixed(2)} cm /Im1 Do Q`);tx0=M+lw+14;hh=lh}
      let ty=34;
      if(co.name){text(tx0,ty,wrap(co.name,W-M-tx0,13,true)[0],{size:13,bold:true,color:NAVY});ty+=13}
      [[co.doc&&'CNPJ/CPF: '+co.doc,co.crea&&'CREA/CAU: '+co.crea],[co.address,co.city],[co.phone&&'Tel.: '+co.phone,co.email,co.site]].forEach(a=>{const l=a.filter(Boolean).join('   |   ');if(l){text(tx0,ty,wrap(l,W-M-tx0,8)[0]);ty+=11}});
      y=Math.max(24+hh,ty-6,34)+8;
      rect(M,y,W-2*M,20,NAVY);text(M+8,y+14,title,{size:11,bold:true,color:onC});y+=33;
      const date=b.date?b.date.split('-').reverse().join('/'):'';
      const L=[['Cliente',b.client],['CPF/CNPJ',b.clientDoc],['Endereço',b.clientAddr],['Telefone',b.clientPhone],['E-mail',b.clientEmail]];
      const Rr=opt.memorial?[['Obra',b.name],['Local da obra',b.place],['Data',date],['Responsável',[co.resp,co.crea].filter(Boolean).join(' - ')],['Referência','Orçamento'+(b.number?' '+b.number:'')]]:[['Obra',b.name],['Local da obra',b.place],['Data / validade',[date,b.validity].filter(Boolean).join('  -  ')],['Base de preços',opt.baseLabel],['BDI',cli?'incluso nos preços':fmt(R.A.used*100)+'%'+(R.hasDif?'  |  diferenciado: '+fmt(R.B.used*100)+'%':'')]];
      const baseRow=Rr.find(f=>f[0]==='Base de preços');let longBase=null;
      if(baseRow&&wrap(baseRow[1]||'-',306,8).length>1){longBase=wrap('Bases de preços: '+baseRow[1],W-2*M,8);baseRow[1]='ver abaixo'}
      for(let i=0;i<5;i++){[L[i],Rr[i]].forEach((f,j)=>{const x=M+j*392;text(x,y,f[0]+':',{bold:true});text(x+78,y,wrap(f[1]||'-',306,8)[0])});y+=12}
      if(longBase)longBase.forEach(t=>{text(M,y,t);y+=11});
      y+=4;
    }else{
      rect(M,24,W-2*M,18,NAVY);text(M+8,36,title,{size:9,bold:true,color:onC});text(W-M-8,36,wrap(co.name||'',300,9,true)[0],{size:9,bold:true,color:onC,align:'r'});y=54;
    }
    if(table){rect(M,y,W-2*M,15,'0.88 0.90 0.92');cols.forEach((k,i)=>cell(i,k.t,y+10.5,{bold:true}));y+=17}
  };
  const need=(h,table)=>{if(y+h>H-40)newPage(table)};
  const signatures=()=>{
    if(opt.proposal&&!opt.memorial){need(110,false);y+=14;text(M,y,'ACEITE DA PROPOSTA',{bold:true,size:9.5,color:NAVY});y+=5;line(M,y,W-M);y+=13;
      for(const l of wrap('Declaro estar de acordo com o escopo, os valores e as condições desta proposta, autorizando o início dos serviços.',W-2*M,8.5)){text(M,y,l,{size:8.5});y+=11}
      y+=6;text(M,y,'Local e data: _______________________________________',{size:8.5});y+=4}
    need(60,false);y+=40;if(!co.hideSign)[[M+60,co.resp||'Responsável técnico'],[W-M-300,b.client||'Cliente']].forEach(([x,n])=>{line(x,y,x+240);text(x+120,y+11,n,{align:'c'})})};
  const finish=()=>{
  pages.forEach((p,i)=>{c=p;if(opt.proposal&&i===0&&!opt.memorial)return;line(M,H-30,W-M);text(W-M,H-18,`Página ${i+1} de ${pages.length}`,{size:7,align:'r'});text(M,H-18,wrap(co.footer||b.name||'',680,7)[0],{size:7})});
  return assemble();};
  const para=(t,o={})=>{for(const par of String(t||'').split('\n')){for(const l of wrap(par,W-2*M-(o.indent||0),o.size||9,o.bold)){need(13,false);text(M+(o.indent||0),y,l,Object.assign({size:9},o));y+=12.5}y+=3}};
  const head=t=>{need(48,false);y+=6;text(M,y,t,{bold:true,size:10.5,color:NAVY});y+=5;line(M,y,W-M);y+=13};
  if(opt.proposal&&!opt.memorial){
    const P=opt.proposal,date=b.date?b.date.split('-').reverse().join('/'):'';
    /* capa */
    c=[];pages.push(c);
    rect(0,0,290,H,NAVY);
    if(logo){rect(35,55,220,140,'1 1 1');const k=Math.min(200/logo.w,120/logo.h),lw=logo.w*k,lh=logo.h*k;c.push(`q ${lw.toFixed(2)} 0 0 ${lh.toFixed(2)} ${(35+(220-lw)/2).toFixed(2)} ${(H-55-(140-lh)/2-lh).toFixed(2)} cm /Im1 Do Q`)}
    else if(co.name){let yy=110;wrap(co.name,220,20,true).slice(0,4).forEach(l=>{text(35,yy,l,{size:20,bold:true,color:onC});yy+=24})}
    let yy=H-150;
    if(co.name){wrap(co.name,220,10,true).slice(0,2).forEach(l=>{text(35,yy,l,{size:10,bold:true,color:onC});yy+=13});yy+=3}
    [co.doc&&'CNPJ/CPF: '+co.doc,co.crea&&'CREA/CAU: '+co.crea,co.phone,co.email,co.site,[co.address,co.city].filter(Boolean).join(' - ')].filter(Boolean).forEach(t=>wrap(t,220,8).slice(0,2).forEach(l=>{if(yy<H-28){text(35,yy,l,{size:8,color:onC});yy+=11}}));
    const X=335,TW=W-X-45;
    text(X,90,P.title||'PROPOSTA COMERCIAL',{size:12,bold:true,color:NAVY});
    if(b.number)text(W-45,90,'Nº '+b.number,{size:12,bold:true,color:NAVY,align:'r'});
    c.push(`${NAVY} RG 2 w ${X} ${H-100} m ${X+60} ${H-100} l S`);
    yy=140;wrap(b.name||'Obra',TW,24,true).slice(0,3).forEach(l=>{text(X,yy,l,{size:24,bold:true});yy+=29});
    if(b.place){wrap(b.place,TW,11).slice(0,2).forEach(l=>{text(X,yy,l,{size:11,color:'0.35 0.38 0.42'});yy+=15})}
    yy+=18;
    [['Cliente',b.client],['Data',date],['Validade da proposta',b.validity],['Prazo de execução',b.term],['Responsável técnico',[co.resp,co.crea].filter(Boolean).join(' - ')]].filter(f=>f[1]).forEach(f=>{text(X,yy,f[0].toUpperCase(),{size:7.5,bold:true,color:'0.45 0.48 0.52'});text(X,yy+13,wrap(f[1],TW,11)[0],{size:11});yy+=32});
    if(P.showTotal){yy+=6;rect(X,yy,TW,54,'0.95 0.96 0.97');rect(X,yy,4,54,NAVY);text(X+16,yy+20,'INVESTIMENTO TOTAL',{size:8,bold:true,color:'0.45 0.48 0.52'});text(X+16,yy+42,'R$ '+fmt(R.total),{size:20,bold:true,color:NAVY})}
    /* apresentação, escopo e condições */
    newPage(false);
    (P.sections||[]).forEach(sec=>{
      head(sec.title);if(sec.text)para(sec.text);(sec.bullets||[]).forEach(t=>para('-  '+t,{indent:10}));
      if(sec.cards){need(96,false);const n=sec.cards.length,gw=(W-2*M-(n-1)*12)/n;sec.cards.forEach((k,i)=>{const x=M+i*(gw+12);rect(x,y,gw,84,k.hl?NAVY:'0.95 0.96 0.97');const col=k.hl?onC:'0 0 0';text(x+12,y+18,k.name,{bold:true,size:10.5,color:col});if(k.hl)text(x+gw-12,y+18,'RECOMENDADA',{bold:true,size:7,color:col,align:'r'});text(x+12,y+40,'R$ '+fmt(k.total),{bold:true,size:15,color:k.hl?onC:NAVY});wrap(k.desc||'',gw-24,7.5).slice(0,3).forEach((l,j)=>text(x+12,y+56+j*9,l,{size:7.5,color:col}))});y+=96}
    });
    first=pages.length;
  }
  if(opt.memorial){
    newPage(false);
    opt.memorial.forEach(sec=>{head(sec.title);if(sec.text)para(sec.text);(sec.bullets||[]).forEach(t=>para('•  '.replace('•','-')+t,{indent:10}))});
    signatures();return finish();
  }
  newPage(R.mode==='all');
  if(R.mode!=='all'){text(M,y+4,R.mode==='mo'?'ORÇAMENTO SOMENTE DE MÃO DE OBRA - materiais não inclusos.':'ORÇAMENTO SOMENTE DE MATERIAIS - mão de obra não inclusa.',{bold:true,size:9});y+=16;rect(M,y-2,W-2*M,15,'0.88 0.90 0.92');cols.forEach((k,i)=>cell(i,k.t,y+8.5,{bold:true}));y+=17}
  let usedModel=false;
  R.stages.forEach(S=>{
    need(30,true);rect(M,y,W-2*M,14,'0.93 0.94 0.95');
    cell(0,S.num,y+10,{bold:true});text(cols[1].x+3,y+10,wrap(S.st.name,500,8,true)[0],{bold:true});cell(ix('tot'),fmt(S.total),y+10,{bold:true});if(opt.pct)cell(ix('pct'),fmt(S.pct*100,1)+'%',y+10,{bold:true});y+=15;
    S.items.forEach(r=>{
      const it=r.it,extra=[...(it.noMat&&R.mode==='all'?['(material não incluso neste item)']:[]),...(opt.brands&&it.brand&&r.incMat?['Marca/modelo sugerido: '+it.brand]:[])];
      const L=[it.desc,...extra].flatMap(t=>wrap(t,flex-6,7.5)),h=Math.max(1,L.length)*9+4;
      need(h,true);if(it.src==='MODELO'&&!it.manual)usedModel=true;
      const o={size:7.5},put=(id,v,oo=o)=>{const i=ix(id);if(i>=0)cell(i,v,y+9,oo)};
      cell(0,r.num,y+9,o);put('code',wrap(it.code,52,7.5)[0]);put('src',it.src+(it.manual?'*':''),{size:6.5});
      L.forEach((l,j)=>cell(ix('desc'),l,y+9+j*9,o));put('un',it.un);put('qty',fmtQ(it.qty));put('cost',fmt(it.cost));put('unit',fmt(r.unit));put('tot',fmt(r.tot));put('pct',fmt(r.pct*100,1)+'%');
      const dash=(ok,v)=>ok&&r.moU!=null?fmt(v):'-';
      put('mou',dash(r.incMo,cli?r.moUnit:r.moU));put('mot',dash(r.incMo,cli?r.moSale:r.moCost));put('mau',dash(r.incMat,cli?r.matUnit:r.matU));put('mat',dash(r.incMat,cli?r.matSale:r.matCost));
      y+=h;line(M,y,W-M);
    });
  });
  y+=14;need(70,false);
  const sum=(label,v,strong)=>{if(strong)rect(W-M-270,y-10,270,16,NAVY);const col=strong?'1 1 1':'0 0 0';text(W-M-262,y+1,label,{bold:true,size:strong?10:9,color:col});text(W-M-6,y+1,'R$ '+fmt(v),{bold:strong,size:strong?10:9,align:'r',color:col});y+=17};
  if(sp){need(70,false);if(R.mode!=='mat')sum(cli?'Mão de obra':'Mão de obra (custo)',cli?R.moSale:R.moCost);if(R.mode!=='mo')sum(cli?'Materiais':'Materiais (custo)',cli?R.matSale:R.matCost);if(R.unsplitCost)sum(cli?'Não separado (ver custo)':'Não separado (custo)',cli?round2(R.total-R.moSale-R.matSale):R.unsplitCost)}
  if(!cli){sum('Custo direto (sem BDI)',R.direct);sum('BDI',R.bdiValue)}
  sum('VALOR TOTAL',R.total,true);
  const heading=t=>{need(50,false);y+=8;text(M,y,t,{bold:true,size:9.5,color:NAVY});y+=5;line(M,y,W-M);y+=11};
  heading('RESUMO POR ETAPA');
  R.stages.forEach(S=>{need(12,false);text(M,y,wrap(S.num+'. '+S.st.name,420,8)[0]);text(M+520,y,'R$ '+fmt(S.total),{align:'r'});text(M+580,y,fmt(R.total?S.total/R.total*100:0)+'%',{align:'r'});y+=12});
  if(!cli&&opt.showBDI){
    heading('COMPOSIÇÃO DO BDI');
    const p=b.bdi;
    const TT=R.A;const parts=`Adm. central ${fmt(p.ac)}%  |  Seguro ${fmt(p.s)}%  |  Risco ${fmt(p.r)}%  |  Garantia ${fmt(p.g)}%  |  Desp. financeiras ${fmt(p.df)}%  |  Lucro ${fmt(p.l)}%`;
    need(40,false);text(M,y,parts);y+=12;
    text(M,y,b.method==='reforma'?'BDI = [(1+AC+S+R+G) x (1+DF) x (1+L) x (1 + tributos por fora)] / (1 - tributos por dentro) - 1  (adaptação para CBS/IBS)':'Fórmula do Acórdão TCU 2.622/2013:  BDI = [(1+AC+S+R+G) x (1+DF) x (1+L)] / (1-I) - 1');y+=12;
    text(M,y,b.method==='reforma'?`Por dentro: ${fmt(TT.ti*100,3)}%  |  Por fora: ${fmt(TT.to*100,3)}%`:`I (tributos sobre a receita): ${fmt(TT.ti*100,2)}%`);y+=12;
    text(M,y,b.bdiManual!=null?`BDI informado manualmente: ${fmt(R.A.used*100)}% (os tributos abaixo são apenas uma referência)`:`BDI adotado: ${fmt(R.A.used*100)}%`,{bold:true});y+=12;
  }
  if(opt.showTax&&R.taxRows.length){
    heading('TRIBUTOS CONSIDERADOS (valores estimados)');
    ['Federal','Estadual','Municipal'].forEach(sp=>R.taxRows.filter(r=>r.t.sphere===sp).forEach(r=>{need(12,false);text(M,y,sp);text(M+80,y,r.t.name+(r.t.mode==='fora'?' (por fora)':' (por dentro)'));text(M+400,y,'alíquota efetiva '+fmt(r.eff*100,3)+'%',{align:'r'});text(M+520,y,'R$ '+fmt(r.val),{align:'r'});y+=12}));
  }
  if(b.notes&&!opt.proposal){heading('OBSERVAÇÕES');for(const par of b.notes.split('\n'))for(const l of wrap(par,W-2*M,8)){need(11,false);text(M,y,l);y+=11}}
  /* anexos */
  const table=(title,hd,rows,widths,aligns)=>{
    heading(title);
    const xs=[];let x=M;widths.forEach(w=>{xs.push(x);x+=w});
    const row=(vals,bold)=>{const lines=vals.map((v,i)=>wrap(v,widths[i]-6,7.5,bold)),h=Math.max(...lines.map(l=>l.length))*9+4;need(h,false);lines.forEach((ls,i)=>ls.forEach((l,j)=>text(aligns[i]==='r'?xs[i]+widths[i]-3:xs[i]+3,y+j*9,l,{size:7.5,bold,align:aligns[i]==='r'?'r':undefined})));y+=h;line(M,y-9,W-M)};
    row(hd,true);rows.forEach(r=>row(r.v||r,r.bold));
  };
  if(opt.abc)table('CURVA ABC - ITENS DO MAIOR PARA O MENOR VALOR',['Posição','Item','Descrição','Preço total (R$)','% do total','% acumulado','Classe'],
    R.ranked.map(r=>[r.rank+'º',r.num,r.it.desc,fmt(r.tot),fmt(r.pct*100)+'%',fmt(r.acc*100)+'%',r.cls]),[46,36,430,90,60,70,50],['l','l','l','r','r','r','r']);
  if(!cli&&opt.comps&&opt.comps.length){
    const rows=[];opt.comps.forEach(k=>{rows.push({bold:true,v:[k.code,k.desc,k.un,'','',fmt(k.total)]});k.lines.forEach(l=>rows.push([(l.code||'-'),'    '+l.desc,l.un,fmtQ6(l.coef),fmt(l.price),fmt(l.coef*l.price)]))});
    table('COMPOSIÇÕES ANALÍTICAS (custos sem BDI)',['Código','Descrição','Un.','Coeficiente','Preço unit.','Custo (R$)'],rows,[70,452,40,70,70,80],['l','l','l','r','r','r']);
  }
  if(!cli&&opt.inputs){
    table('RELAÇÃO DE INSUMOS DA OBRA (custos sem BDI)',['Código','Insumo','Un.','Quantidade','Preço unit.','Total (R$)'],
      opt.inputs.list.map(l=>[l.code,l.desc,l.un,fmtQ(l.qty),fmt(l.price),fmt(l.total)]),[70,452,40,70,70,80],['l','l','l','r','r','r']);
    need(24,false);y+=4;text(M,y,`Soma dos insumos: R$ ${fmt(opt.inputs.total)}.`+(opt.inputs.without.length?` ${opt.inputs.without.length} item(ns) do orçamento sem composição não entram nesta relação.`:''),{size:7.5});y+=10;
  }
  const foot=[];
  if(R.stages.some(S=>S.items.some(r=>r.it.manual)))foot.push('* preço unitário ajustado manualmente.');
  if(usedModel)foot.push('Fonte MODELO: preço estimativo de demonstração, não pertence ao SINAPI e deve ser conferido.');
  foot.forEach(f=>{need(14,false);y+=4;text(M,y,f,{size:7.5});y+=8});
  signatures();
  return finish();
  function assemble(){
  const objs=['<< /Type /Catalog /Pages 2 0 R >>','',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  const kids=[];let xo='';
  if(logo){const bin=atob(logo.data.split(',')[1]);objs.push(`<< /Type /XObject /Subtype /Image /Width ${logo.w} /Height ${logo.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bin.length} >>\nstream\n${bin}\nendstream`);xo=` /XObject << /Im1 ${objs.length} 0 R >>`}
  pages.forEach(p=>{const s=p.join('\n'),n=objs.length+1;kids.push(n+' 0 R');
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xo} >> /Contents ${n+1} 0 R >>`);
    objs.push(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`)});
  objs[1]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
  let pdf='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const off=[];
  objs.forEach((o,i)=>{off.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`});
  const xr=pdf.length;
  pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
  const u=new Uint8Array(pdf.length);for(let i=0;i<pdf.length;i++)u[i]=pdf.charCodeAt(i)&255;
  return u;
  }
}
