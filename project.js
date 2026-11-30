/* ===== LEITURA DE PROJETOS (sem DOM) ===== */
const MAX_FILE=60*1024*1024;
/* ---------- DXF (ASCII) ---------- */
const DXF_UNITS={1:0.0254,2:0.3048,4:0.001,5:0.01,6:1};
const dxfClean=s=>String(s||'').replace(/\\P/g,' ').replace(/\\[A-Za-z][^;\\{}]*;/g,'').replace(/[{}]/g,'').replace(/%%[cC]/g,'Ø').replace(/%%[dD]/g,'°').replace(/\\U\+([0-9A-Fa-f]{4})/g,(m,h)=>String.fromCharCode(parseInt(h,16))).trim();
function parseDXF(text){
  if(text.startsWith('AutoCAD Binary DXF'))throw new Error('Este é um DXF binário. No programa CAD, salve como "DXF ASCII".');
  const L=text.split(/\r\n|\r|\n/),pairs=[];
  for(let i=0;i+1<L.length;i+=2)pairs.push([parseInt(L[i],10),L[i+1].trim()]);
  let section='',insunits=0;const ents=[];let cur=null;
  for(let i=0;i<pairs.length;i++){
    const [c,v]=pairs[i];
    if(c===0&&v==='SECTION'){section=pairs[i+1]?pairs[i+1][1]:'';cur=null;i++;continue}
    if(c===0&&v==='ENDSEC'){section='';cur=null;continue}
    if(section==='HEADER'&&c===9&&v==='$INSUNITS'&&pairs[i+1]){insunits=+pairs[i+1][1];continue}
    if(section!=='ENTITIES')continue;
    if(c===0){cur={type:v,g:[]};ents.push(cur)}else if(cur)cur.g.push([c,v]);
  }
  if(!ents.length)throw new Error('Não encontrei desenhos (seção ENTITIES) neste DXF.');
  const layers=new Map(),blocks=new Map(),texts=[],ignored={};
  const lay=n=>{let l=layers.get(n);if(!l){l={name:n,length:0,area:0,closed:0,lines:0}; layers.set(n,l)}return l};
  const first=(e,c)=>{const p=e.g.find(x=>x[0]===c);return p?p[1]:undefined},num=(e,c)=>+(first(e,c)||0);
  /* polilinha: comprimento e área considerando arcos (bulge) */
  const poly=(pts,closed,layer)=>{
    if(pts.length<2)return;let len=0,a2=0,seg=0;const n=pts.length;
    for(let i=0;i<(closed?n:n-1);i++){
      const p=pts[i],q=pts[(i+1)%n],ch=Math.hypot(q.x-p.x,q.y-p.y);a2+=p.x*q.y-q.x*p.y;
      if(p.b&&ch>0){const th=4*Math.atan(p.b),r=ch/(2*Math.sin(th/2));len+=Math.abs(r*th);seg+=r*r*(th-Math.sin(th))/2}else len+=ch;
    }
    const l=lay(layer);l.length+=len;l.lines++;
    if(closed&&n>=2){const area=Math.abs(a2/2+seg);if(area>0){l.area+=area;l.closed++}}
  };
  let pl=null;
  for(const e of ents){
    if(first(e,67)==='1')continue;
    const layer=first(e,8)||'0';
    switch(e.type){
      case 'LINE':{const l=lay(layer);l.length+=Math.hypot(num(e,11)-num(e,10),num(e,21)-num(e,20));l.lines++;break}
      case 'LWPOLYLINE':{const pts=[];for(const [c,v] of e.g){if(c===10)pts.push({x:+v,y:0,b:0});else if(c===20&&pts.length)pts[pts.length-1].y=+v;else if(c===42&&pts.length)pts[pts.length-1].b=+v}poly(pts,(num(e,70)&1)===1,layer);break}
      case 'POLYLINE':pl={layer,closed:(num(e,70)&1)===1,mesh:(num(e,70)&(16|64))!==0,pts:[]};break;
      case 'VERTEX':if(pl)pl.pts.push({x:num(e,10),y:num(e,20),b:num(e,42)});break;
      case 'SEQEND':if(pl&&!pl.mesh)poly(pl.pts,pl.closed,pl.layer);pl=null;break;
      case 'CIRCLE':{const r=num(e,40),l=lay(layer);l.length+=2*Math.PI*r;l.area+=Math.PI*r*r;l.closed++;l.lines++;break}
      case 'ARC':{let a=num(e,51)-num(e,50);if(a<0)a+=360;const l=lay(layer);l.length+=num(e,40)*a*Math.PI/180;l.lines++;break}
      case 'INSERT':{const name=first(e,2)||'?';if(name.startsWith('*'))break;const k=layer+'|'+name,b=blocks.get(k)||{layer,name,count:0};b.count+=Math.max(1,num(e,70))*Math.max(1,num(e,71));blocks.set(k,b);break}
      case 'TEXT':case 'MTEXT':{const t=dxfClean(e.g.filter(x=>x[0]===3||x[0]===1).map(x=>x[1]).join(''));if(t)texts.push({layer,t});break}
      case 'ATTRIB':break;
      default:ignored[e.type]=(ignored[e.type]||0)+1;
    }
  }
  return {insunits,layers:[...layers.values()],blocks:[...blocks.values()],texts,ignored};
}
const ROOM_RE=/^(sala|quarto|dormitorio|suite|cozinha|banheiro|bwc|wc|lavabo|area de servico|a\.? ?servico|lavanderia|varanda|sacada|terraco|garagem|abrigo|escritorio|home office|hall|circulacao|corredor|copa|despensa|closet|deposito|recepcao|sanitario|vestiario|refeitorio|loja|consultorio|area gourmet|churrasqueira|piscina|jardim|quintal|escada|living|jantar|estar|sala de)\b/;
const roomsFromTexts=texts=>{const seen=new Map();for(const x of texts){const t=x.t.replace(/\s+/g,' ').trim();if(t.length<=45&&ROOM_RE.test(norm(t)))seen.set(norm(t),t)}return [...seen.values()].slice(0,60)};
/* linhas do levantamento a partir do DXF; k = metros por unidade do desenho */
function dxfGroups(d,k){
  const g=[];
  for(const l of d.layers){
    if(l.length>0)g.push({label:l.name,detail:'comprimento das linhas',measure:'m',qty:l.length*k});
    if(l.area>0)g.push({label:l.name,detail:l.closed+' contorno(s) fechado(s)',measure:'m2',qty:l.area*k*k});
  }
  for(const b of d.blocks)g.push({label:b.name,detail:'bloco na camada '+b.layer,measure:'un',qty:b.count,layer:b.layer});
  return g.map(x=>({...x,qty:Math.round(x.qty*100)/100})).filter(x=>x.qty>0);
}

/* ---------- IFC (STEP) ---------- */
const ifcStr=s=>s.replace(/''/g,"'").replace(/\\X2\\([0-9A-F]+)\\X0\\/gi,(m,h)=>(h.match(/.{4}/g)||[]).map(x=>String.fromCharCode(parseInt(x,16))).join('')).replace(/\\X\\([0-9A-F]{2})/gi,(m,h)=>String.fromCharCode(parseInt(h,16))).replace(/\\S\\(.)/g,(m,c)=>String.fromCharCode(c.charCodeAt(0)+128));
function stepArgs(s){
  let i=0;
  const val=()=>{
    while(/\s/.test(s[i]))i++;
    const c=s[i];
    if(c==="'"){let j=i+1;while(j<s.length){if(s[j]==="'"){if(s[j+1]==="'"){j+=2;continue}break}j++}const v=ifcStr(s.slice(i+1,j));i=j+1;return v}
    if(c==='('){i++;const a=[];while(i<s.length){while(/\s/.test(s[i]))i++;if(s[i]===')'){i++;break}a.push(val());while(/\s/.test(s[i]))i++;if(s[i]===',')i++}return a}
    const m=/^[^,()]*/.exec(s.slice(i))[0];i+=m.length;
    if(s[i]==='('){return val()} /* tipo embrulhado: IFCLENGTHMEASURE(1.0) */
    const t=m.trim();
    if(t==='$'||t==='*')return null;if(t[0]==='#')return {r:+t.slice(1)};if(t[0]==='.')return t.replace(/\./g,'');
    return t!==''&&!isNaN(+t)?+t:t;
  };
  const out=[];while(i<s.length){out.push(val());while(/\s/.test(s[i]))i++;if(s[i]===',')i++;else break}
  return out;
}
const IFC_TYPES={IFCWALL:'Parede',IFCWALLSTANDARDCASE:'Parede',IFCCURTAINWALL:'Pele de vidro',IFCSLAB:'Laje / piso',IFCROOF:'Cobertura',IFCDOOR:'Porta',IFCWINDOW:'Janela',IFCCOLUMN:'Pilar',IFCBEAM:'Viga',IFCFOOTING:'Fundação (sapata/bloco)',IFCPILE:'Estaca',IFCCOVERING:'Revestimento / forro',IFCSTAIR:'Escada',IFCSTAIRFLIGHT:'Lance de escada',IFCRAILING:'Guarda-corpo / corrimão',IFCMEMBER:'Peça estrutural',IFCPLATE:'Chapa / painel',IFCREINFORCINGBAR:'Armadura',IFCPIPESEGMENT:'Tubulação',IFCFLOWSEGMENT:'Trecho de instalação',IFCCABLESEGMENT:'Cabo',IFCSANITARYTERMINAL:'Louça sanitária',IFCLIGHTFIXTURE:'Luminária',IFCOUTLET:'Tomada',IFCSWITCHINGDEVICE:'Interruptor',IFCFLOWTERMINAL:'Terminal de instalação',IFCFLOWFITTING:'Conexão',IFCBUILDINGELEMENTPROXY:'Elemento genérico',IFCFURNISHINGELEMENT:'Mobiliário'};
function parseIFC(text){
  if(!/ISO-10303-21/.test(text.slice(0,200)))throw new Error('O arquivo não é um IFC em texto (STEP). Se for .ifczip ou .ifcxml, exporte como .ifc.');
  const ent=new Map();
  const re=/#(\d+)\s*=\s*([A-Z0-9_]+)\s*\(((?:'(?:[^']|'')*'|[^';])*)\)\s*;/g;let m;
  while((m=re.exec(text)))ent.set(+m[1],{t:m[2],s:m[3]});
  const A=id=>{const e=ent.get(id);if(!e)return null;return e.a||(e.a=stepArgs(e.s))};
  const scale={LENGTHUNIT:1,AREAUNIT:1,VOLUMEUNIT:1},PREF={MILLI:1e-3,CENTI:1e-2,DECI:1e-1,KILO:1e3};
  for(const [id,e] of ent)if(e.t==='IFCSIUNIT'){const a=A(id);if(a[1] in scale&&a[2]){const p=PREF[a[2]]||1;scale[a[1]]=a[1]==='AREAUNIT'?p*p:a[1]==='VOLUMEUNIT'?p*p*p:p}}
  const imperial=/IFCCONVERSIONBASEDUNIT\([^;]*\.LENGTHUNIT\./.test(text);
  const q=new Map();
  for(const [id,e] of ent)if(e.t==='IFCRELDEFINESBYPROPERTIES'){
    const a=A(id),def=a[5]&&a[5].r,d=ent.get(def);if(!d||d.t!=='IFCELEMENTQUANTITY')continue;
    const list=(A(def)[5]||[]).map(x=>{const t=ent.get(x.r);if(!t||!/^IFCQUANTITY/.test(t.t))return null;const v=A(x.r);return {kind:t.t.slice(11),name:v[0],value:+v[3]||0}}).filter(Boolean);
    for(const o of a[4]||[]){const cur=q.get(o.r)||[];cur.push(...list);q.set(o.r,cur)}
  }
  const groups=new Map(),rooms=[];let elements=0,noQty=0;
  const pick=(list,kind,names)=>{const l=list.filter(x=>x.kind===kind);for(const n of names){const h=l.find(x=>norm(x.name)===norm(n));if(h)return h.value}return l.length?l[0].value:null};
  for(const [id,e] of ent){
    if(e.t==='IFCSPACE'){const a=A(id),ql=q.get(id)||[],ar=pick(ql,'AREA',['NetFloorArea','GrossFloorArea']);const name=[a[7],a[2]].find(x=>x&&isNaN(+x))||a[2]||'Ambiente';rooms.push({name:String(name),area:ar!=null?Math.round(ar*scale.AREAUNIT*100)/100:0});continue}
    if(!(e.t in IFC_TYPES))continue;
    const a=A(id),ql=q.get(id)||[];elements++;
    const sub=String(a[4]||a[2]||'').replace(/:\d+$/,'').trim();
    const vals={un:1};
    const area=pick(ql,'AREA',['NetSideArea','NetArea','NetFloorArea','Area','GrossSideArea','GrossArea','OuterSurfaceArea']);
    const vol=pick(ql,'VOLUME',['NetVolume','GrossVolume']),len=pick(ql,'LENGTH',['Length','NetLength','GrossLength']),wt=pick(ql,'WEIGHT',['NetWeight','GrossWeight']);
    if(/WALL|SLAB|ROOF|COVERING|PLATE/.test(e.t)){if(area!=null)vals.m2=area*scale.AREAUNIT}
    if(/WALL|SLAB|COLUMN|BEAM|FOOTING|PILE|STAIR/.test(e.t)&&vol!=null)vals.m3=vol*scale.VOLUMEUNIT;
    if(/PIPE|CABLE|FLOWSEGMENT|RAILING|PILE|BEAM/.test(e.t)&&len!=null)vals.m=len*scale.LENGTHUNIT;
    if(/REINFORCING|MEMBER/.test(e.t)&&wt!=null)vals.kg=wt;
    if(/DOOR|WINDOW|CURTAIN/.test(e.t)){const h=+a[8]||0,w=+a[9]||0,ar=area!=null?area*scale.AREAUNIT:h*w*scale.LENGTHUNIT**2;if(ar>0)vals.m2=ar}
    if(Object.keys(vals).length===1&&!/DOOR|WINDOW|TERMINAL|FIXTURE|OUTLET|SWITCH|FURNISH|PROXY|FITTING/.test(e.t))noQty++;
    const key=e.t.replace('STANDARDCASE','')+'|'+sub,g=groups.get(key)||{type:e.t,label:IFC_TYPES[e.t],sub,vals:{},n:0};
    g.n++;for(const k in vals)g.vals[k]=(g.vals[k]||0)+vals[k];groups.set(key,g);
  }
  if(!elements&&!rooms.length)throw new Error('Não encontrei elementos de construção neste IFC.');
  const rows=[];
  for(const g of groups.values()){
    /* medida principal do tipo; se não houver, conta unidades */
    const pref=/DOOR|OUTLET|SWITCH|TERMINAL|FIXTURE/.test(g.type)?['un']:/WINDOW|CURTAIN|WALL|SLAB|ROOF|COVERING|PLATE/.test(g.type)?['m2','m3']:/COLUMN|BEAM|FOOTING|STAIR/.test(g.type)?['m3','m']:/PIPE|CABLE|SEGMENT|RAILING|PILE/.test(g.type)?['m']:/REINFORCING|MEMBER/.test(g.type)?['kg']:['un'];
    const have=pref.filter(k=>g.vals[k]>0);
    (have.length?have:['un']).forEach(k=>rows.push({label:g.label+(g.sub?' - '+g.sub:''),type:g.type,detail:g.n+' elemento(s)'+(!have.length&&pref[0]!=='un'?' SEM quantitativo no arquivo (só contagem)':''),measure:k,qty:Math.round((k==='un'?g.n:g.vals[k])*100)/100}));
  }
  return {rows,rooms,elements,noQty,imperial};
}
/* ---------- .bim (formato aberto dotbim, JSON): apenas contagem ---------- */
function parseDotBim(text){
  let j;try{j=JSON.parse(text)}catch(_){throw new Error('Este .bim não está no formato aberto "dotbim". Exporte o modelo em IFC.')}
  if(!j||!Array.isArray(j.elements))throw new Error('Este .bim não está no formato aberto "dotbim". Exporte o modelo em IFC.');
  const m=new Map();for(const e of j.elements){const k=String(e.type||'Elemento')+(e.info&&e.info.Name?' - '+e.info.Name:'');m.set(k,(m.get(k)||0)+1)}
  return {rows:[...m].map(([label,n])=>({label,detail:'contagem de elementos',measure:'un',qty:n}))};
}
const CONVERT_HELP={
  dwg:'DWG é um formato fechado que este app não lê. No AutoCAD (ou programa compatível): Arquivo > Salvar como > "DXF ASCII". Depois envie o .dxf. Se não tiver o programa, peça o DXF ou o PDF ao projetista.',
  cad:'"CAD" pode ser vários formatos. Exporte o desenho como DXF ASCII ou PDF.',
  cadbim:'Este formato não é lido pelo app. Exporte o modelo em IFC (ou o desenho em DXF/PDF).',
  rvt:'RVT (Revit) é um formato fechado. No Revit: Arquivo > Exportar > IFC, marcando a exportação de quantidades básicas (base quantities). Depois envie o .ifc.',
  rfa:'Família do Revit não é um projeto. Exporte o projeto em IFC.',
  dwf:'DWF não é lido pelo app. No programa de origem, exporte (ou imprima) para PDF ou DXF.',
  dwfx:'DWFx não é lido pelo app. No programa de origem, exporte (ou imprima) para PDF ou DXF.'
};

/* ---------- regras: elemento encontrado -> serviços MODELO sugeridos ----------
   fórmulas: o = {h: pé-direito, dbl: parede em linha dupla} */
function suggestFor(row,o){
  const t=norm(row.label+' '+(row.layer||'')),type=row.type||'',m=row.measure,out=[];
  const add=(code,f,why)=>out.push({code,factor:Math.round(f*10000)/10000,why});
  const has=r=>r.test(t);
  const wallKit=(f,why)=>{add('M-ALV-002',f,why);add('M-REV-001',f*2,why+' x 2 faces');add('M-REV-003',f*2,why+' x 2 faces');add('M-PIN-004',f*2,why+' x 2 faces')};
  if(type){ /* IFC */
    if(/WALL/.test(type)&&!/CURTAIN/.test(type)&&m==='m2')wallKit(1,'área da parede no modelo');
    else if(type==='IFCSLAB'&&m==='m3')add('M-EST-004',1,'volume de concreto do modelo');
    else if(type==='IFCSLAB'&&m==='m2'&&has(/piso|contrapiso/)){add('M-PIS-001',1,'área do modelo');add('M-PIS-003',1,'área do modelo')}
    else if((type==='IFCCOLUMN'||type==='IFCBEAM')&&m==='m3'){add('M-EST-004',1,'volume de concreto do modelo (confirme se é de concreto)')}
    else if(type==='IFCFOOTING'&&m==='m3')add('M-FUN-006',1,'volume do modelo');
    else if(type==='IFCPILE'&&m==='m')add('M-FUN-002',1,'comprimento do modelo');
    else if(type==='IFCDOOR'&&m==='un')add('M-ESQ-001',1,'contagem de portas');
    else if(type==='IFCWINDOW'&&m==='m2')add('M-ESQ-004',1,'área das janelas');
    else if(type==='IFCROOF'&&m==='m2'){add('M-COB-001',1,'área da cobertura');add('M-COB-002',1,'área da cobertura (confirme a telha)')}
    else if(type==='IFCCOVERING'&&m==='m2'&&has(/forro|ceiling|teto/))add('M-REV-008',1,'área de forro');
    else if(type==='IFCCOVERING'&&m==='m2'&&has(/piso|floor/))add('M-PIS-003',1,'área de piso');
    else if(type==='IFCLIGHTFIXTURE'&&m==='un')add('M-ELE-001',1,'contagem');
    else if(type==='IFCOUTLET'&&m==='un')add('M-ELE-002',1,'contagem');
    else if(type==='IFCSWITCHINGDEVICE'&&m==='un')add('M-ELE-003',1,'contagem');
    else if(type==='IFCRAILING'&&m==='m')add('M-ESQ-007',1,'comprimento');
    return out;
  }
  /* DXF e outros: pelo nome da camada ou do bloco */
  const div=o.dbl?0.5:1,w=o.dbl?' (linha dupla: ÷2)':'';
  if(m==='m'&&has(/pared|alvenar|\bwall/))wallKit(o.h*div,'comprimento x pé-direito '+String(o.h).replace('.',',')+w);
  else if(m==='m2'&&has(/forro/))add('M-REV-008',1,'área dos contornos');
  else if(m==='m2'&&has(/telh|cobert/)){add('M-COB-001',1,'área em planta (sem inclinação)');add('M-COB-002',1,'área em planta (sem inclinação)')}
  else if(m==='m2'&&has(/piso|floor/)){add('M-PIS-001',1,'área dos contornos');add('M-PIS-003',1,'área dos contornos')}
  else if(m==='m'&&has(/esgoto|sanit/))add('M-HID-005',1,'comprimento desenhado');
  else if(m==='m'&&has(/agua|hidr/))add('M-HID-004',1,'comprimento desenhado');
  else if(m==='m'&&has(/eletrodut|condu/))add('M-ELE-005',1,'comprimento desenhado');
  else if(m==='un'&&has(/porta|door|\bpm\d/))add('M-ESQ-001',1,'contagem de blocos');
  else if(m==='un'&&has(/janela|window/))add('M-ESQ-004',1.2,'contagem x 1,20 m² (área presumida)');
  else if(m==='un'&&has(/tomada|tug|tue/))add('M-ELE-002',1,'contagem de blocos');
  else if(m==='un'&&has(/interruptor/))add('M-ELE-003',1,'contagem de blocos');
  else if(m==='un'&&has(/lumin|lampada|ponto de luz|arandela|plafon/))add('M-ELE-001',1,'contagem de blocos');
  else if(m==='un'&&has(/vaso|bacia/)){add('M-HID-010',1,'contagem');add('M-HID-003',1,'ponto de esgoto')}
  else if(m==='un'&&has(/lavatorio|cuba/)){add('M-HID-011',1,'contagem');add('M-HID-001',1,'ponto de água')}
  else if(m==='un'&&has(/chuveiro|ducha/)){add('M-HID-013',1,'contagem');add('M-HID-001',1,'ponto de água')}
  return out;
}
