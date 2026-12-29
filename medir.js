/* ===== MEDIÇÃO NA PLANTA, SEM IA: escala por cota conhecida e cliques =====
   Funciona com páginas de PDF e com imagens. Os pontos ficam guardados em unidades da página
   (PDF: pontos com escala 1; imagem: pixels), então mudar a escala recalcula tudo.
   proj.med = {k:{página: metros por unidade}, items:[{id,src,tool,name,room,pts}]}; cópia no IndexedDB ("med:<arquivo>"). */
const MED_TOOLS={len:['Comprimento','m'],area:['Área','m2'],cnt:['Contar','un']};
const MED_NAMES={len:['Parede','Tubo de água','Tubo de esgoto','Eletroduto','Rodapé','Muro'],area:['Piso','Forro','Cobertura','Parede (vista ou corte)'],cnt:['Porta','Janela','Ponto de tomada','Interruptor','Ponto de luz','Vaso sanitário','Lavatório','Chuveiro']};
const medData=()=>proj.med||(proj.med={k:{},items:[]});
const medPdfKey=()=>'med:'+((proj.pdf.doc.fingerprints||[])[0]||proj.pdf.file);
const medPhotoKey=f=>`med:${f.file}:${Math.round(f.w)}x${Math.round(f.h)}`;
const medLive=s=>s.startsWith('pdf:')?!!proj.pdf:proj.photos.some(f=>'foto:'+f.id===s);
const medFile=s=>s.startsWith('pdf:')?proj.pdf.file:(proj.photos.find(f=>'foto:'+f.id===s)||{}).file;
const medWhere=s=>s.startsWith('pdf:')?'pág. '+s.slice(4):medFile(s);
const medLen=p=>{let t=0;for(let i=1;i<p.length;i++)t+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return t};
const medArea=p=>{let t=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];t+=a[0]*b[1]-b[0]*a[1]}return Math.abs(t)/2};
/* valor em m, m² ou un; null quando a página ainda não tem escala */
function medValue(it){
  if(it.tool==='cnt')return it.pts.length;
  const k=medData().k[it.src];if(!k)return null;
  return it.tool==='len'?medLen(it.pts)*k:medArea(it.pts)*k*k;
}
async function medLoad(key,map){
  const s=await kvGet(key);if(!s||!Array.isArray(s.items))return false;
  const d=medData();
  for(const [p,k] of Object.entries(s.k||{}))if(!d.k[map(p)])d.k[map(p)]=k;
  for(const it of s.items)if(!d.items.some(x=>x.id===it.id))d.items.push({...it,src:map(it.src)});
  return s.items.length>0;
}
function medSave(){
  const d=medData(),put=(key,has,map)=>{const k={};for(const s in d.k)if(has(s))k[map(s)]=d.k[s];kvSet(key,{k,items:d.items.filter(i=>has(i.src)).map(i=>({...i,src:map(i.src)}))})};
  if(proj.pdf)put(medPdfKey(),s=>s.startsWith('pdf:'),s=>s);
  for(const f of proj.photos)if(f.medOn)put(medPhotoKey(f),s=>s==='foto:'+f.id,()=>'foto');
}
/* medições -> linhas do levantamento; preserva o serviço e o fator que a pessoa já escolheu */
function applyMed(){
  const g=new Map();
  for(const it of medData().items){
    const v=medLive(it.src)?medValue(it):null;if(!v)continue;
    const file=medFile(it.src),key=[file,it.tool,norm(it.name),norm(it.room)].join('|'),x=g.get(key)||{key,file,it,sum:0,n:0,where:new Set()};
    x.sum+=v;x.n++;x.where.add(medWhere(it.src));g.set(key,x);
  }
  proj.lines=proj.lines.filter(l=>!l.med||g.has(l.med));
  for(const x of g.values()){
    const [,un]=MED_TOOLS[x.it.tool],qty=round2(x.sum),where=[...x.where].join(', ');
    const origin=`${x.it.name} - ${fmtQ(qty)} ${un} (medido na planta, ${where}${x.it.tool==='cnt'?'':', '+x.n+(x.n>1?' trechos':' trecho')})`;
    const old=proj.lines.filter(l=>l.med===x.key);
    if(old.length){old.forEach(l=>{l.origin=origin;if(l.base!==qty){l.base=qty;l.qty=round2(qty*l.factor)}});continue}
    if(x.it.room)addRooms([{name:x.it.room,area:x.it.tool==='area'&&/^piso/.test(norm(x.it.name))?qty:0}]);
    const wall=x.it.tool==='area'&&/pared/.test(norm(x.it.name));
    const sug=suggestFor({label:x.it.name,measure:un,qty,type:wall?'IFCWALL':''},{h:projOpt.h,dbl:false});
    const base={origin,base:qty,measure:un,file:x.file,room:x.it.room||'',med:x.key};
    let n=0;
    for(const s of sug){const c=findItem('MODELO',s.code);if(!c)continue;const l=mkLine({...base,factor:s.factor,qty:round2(qty*s.factor),why:s.why.replace('no modelo','medida').replace('contagem de blocos','contagem na planta').replace('área dos contornos','área medida na planta')+(/pared/.test(norm(x.it.name))?' (sem descontar portas e janelas)':'')});setService(l,c);proj.lines.push(l);n++}
    if(!n)proj.lines.push(mkLine({...base,qty,why:'sem serviço correspondente: escolha um'}));
  }
}
/* mudou o pé-direito: refaz as linhas de parede medidas por comprimento */
function medHeight(h0,h1){
  if(!proj.med||h0===h1)return;
  for(const l of proj.lines)if(l.med&&l.why.startsWith('comprimento x pé-direito')){l.factor=Math.round(l.factor/h0*h1*10000)/10000;l.qty=round2(l.base*l.factor);l.why=l.why.replace(/pé-direito [\d,]+/,'pé-direito '+String(h1).replace('.',','))}
}

let MV=null; /* medidor aberto */
async function openMed(src){
  const pdf=src.startsWith('pdf:');let restored=false;
  if(pdf&&!proj.pdf.medOn){proj.pdf.medOn=true;restored=await medLoad(medPdfKey(),s=>s)}
  const ph=pdf?null:proj.photos.find(f=>'foto:'+f.id===src);
  if(ph&&!ph.medOn){ph.medOn=true;restored=await medLoad(medPhotoKey(ph),()=>src)}
  const el=document.createElement('div');el.id='med';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Medir na planta');
  el.innerHTML=`<div class="mbar"><b class="mt">📏 Medir na planta</b>${pdf&&proj.pdf.doc.numPages>1?`<label class="mp">Página <select id="mpg">${Array.from({length:proj.pdf.doc.numPages},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}</select></label>`:''}
  <div class="seg" id="mtools"><button data-mt="scale">① Escala</button><button data-mt="len">Comprimento</button><button data-mt="area">Área</button><button data-mt="cnt">Contar</button></div>
  <div class="bar mz"><button class="btn sm" data-mv="out" aria-label="Diminuir">−</button><button class="btn sm" data-mv="in" aria-label="Aumentar">+</button><button class="btn sm" data-mv="fit">Ver tudo</button><label class="chk"><input type="checkbox" id="mort"> Travar em 90°</label></div>
  <button class="btn gold" data-mv="done">Levar para o levantamento ➤</button></div>
  <div class="mbody"><div class="mcv"><canvas id="mc" tabindex="0" aria-label="Planta. Clique para marcar pontos"></canvas><div class="mtip" id="mtip"></div><div class="mact" id="mact"><button class="btn sm" data-mv="undo">Desfazer ponto</button><button class="btn sm" data-mv="cancel">Cancelar</button><button class="btn pri sm" data-mv="finish">Concluir ✓</button></div></div><div class="mside" id="mside"></div></div>`;
  document.body.appendChild(el);document.body.style.overflow='hidden';
  MV={el,src,tool:medData().k[src]?'len':'scale',names:{len:'Parede',area:'Piso',cnt:'Porta'},room:'',pts:[],cur:null,v:null,page:null,W:0,H:0,base:null,crisp:null,seq:0,ptr:new Map(),prev:document.activeElement};
  medCanvas();MV.ro=new ResizeObserver(()=>{if(MV){medSize();medDraw();medCrisp()}});MV.ro.observe($('.mcv',el));
  if(pdf&&$('#mpg',el))$('#mpg',el).value=src.slice(4);
  await medPage(src);
  if(restored)toast('Recuperei as medições que você já tinha feito neste arquivo.');
}
function closeMed(){
  if(!MV)return;if(MV.task)try{MV.task.cancel()}catch(_){}
  MV.ro.disconnect();MV.el.remove();document.body.style.overflow='';MV=null;applyMed();vProj();
}
async function medPage(src){
  const M=MV;M.src=src;M.pts=[];M.base=M.crisp=null;M.page=null;M.scaleTxt=0;const seq=++M.seq;
  if(!medData().k[src]&&M.tool!=='cnt')M.tool='scale';
  medSide();medTip('Abrindo a planta…');
  try{
    if(src.startsWith('pdf:')){
      const page=await proj.pdf.doc.getPage(+src.slice(4));if(MV!==M||seq!==M.seq)return;
      const v=page.getViewport({scale:1});M.W=v.width;M.H=v.height;M.page=page;
      medSize();medFit();medDraw();
      const s=Math.min(1600/Math.max(M.W,M.H),3),vp=page.getViewport({scale:s}),c=document.createElement('canvas');c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);
      const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);await page.render({canvasContext:g,viewport:vp}).promise;
      if(MV!==M||seq!==M.seq)return;M.base=c;
      page.getTextContent().then(t=>{ /* "ESCALA 1:50" escrita na prancha */
        const all=t.items.map(i=>i.str).join(' '),f=new Set([...all.matchAll(/esc(?:ala)?\.?\s*[:=]?\s*1\s*[:/]\s*(\d{1,4})\b/gi)].map(x=>+x[1]).filter(n=>n>=5&&n<=2000));
        if(MV===M&&seq===M.seq&&f.size){M.scaleTxt=[...f];medSide()}
      }).catch(()=>{});
    }else{
      const b=await createImageBitmap(proj.photos.find(f=>'foto:'+f.id===src).blob);if(MV!==M||seq!==M.seq)return;
      M.W=b.width;M.H=b.height;M.base=b;medSize();medFit();
    }
  }catch(_){if(MV===M)medTip('Não consegui abrir esta página.');return}
  medTip();medDraw();medCrisp();
}
function medSize(){
  const c=$('#mc',MV.el),r=c.parentElement.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);
  MV.dpr=d;MV.cw=r.width;MV.ch=r.height;c.width=Math.max(1,Math.round(r.width*d));c.height=Math.max(1,Math.round(r.height*d));
}
function medFit(){const s=Math.min(MV.cw/MV.W,MV.ch/MV.H)*0.96;MV.min=s*0.5;MV.v={s,x:(MV.cw-MV.W*s)/2,y:(MV.ch-MV.H*s)/2}}
const toPage=(x,y)=>[(x-MV.v.x)/MV.v.s,(y-MV.v.y)/MV.v.s];
const toScr=p=>[p[0]*MV.v.s+MV.v.x,p[1]*MV.v.s+MV.v.y];
function medZoom(f,x=MV.cw/2,y=MV.ch/2){
  const v=MV.v;if(!v)return;const s=Math.max(MV.min,Math.min(MV.min*160,v.s*f)),k=s/v.s;
  v.x=x-(x-v.x)*k;v.y=y-(y-v.y)*k;v.s=s;medDraw();medCrisp();
}
/* redesenha em alta resolução só o trecho visível do PDF */
function medCrisp(){
  const M=MV;clearTimeout(M.ct);if(!M.page)return;
  M.ct=setTimeout(async()=>{
    if(MV!==M||!M.page)return;if(M.task)try{M.task.cancel()}catch(_){}
    const v={...M.v},d=M.dpr,c=document.createElement('canvas');c.width=Math.round(M.cw*d);c.height=Math.round(M.ch*d);
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(v.x*d,v.y*d,M.W*v.s*d,M.H*v.s*d);
    const t=M.task=M.page.render({canvasContext:g,viewport:M.page.getViewport({scale:v.s*d,offsetX:v.x*d,offsetY:v.y*d})}),seq=M.seq;
    try{await t.promise;if(MV===M&&seq===M.seq){M.crisp={c,v,w:M.cw,h:M.ch};medDraw()}}catch(_){}
  },180);
}
const MED_COL={len:'#c2410c',area:'#1d4ed8',cnt:'#15803d',scale:'#7c3aed'};
function medDraw(){
  const M=MV;if(!M||M.raf)return;
  M.raf=requestAnimationFrame(()=>{
    M.raf=0;if(MV!==M||!M.v)return;
    const c=$('#mc',M.el),g=c.getContext('2d'),v=M.v;
    g.setTransform(M.dpr,0,0,M.dpr,0,0);g.fillStyle='#8b949e';g.fillRect(0,0,M.cw,M.ch);g.fillStyle='#fff';g.fillRect(v.x,v.y,M.W*v.s,M.H*v.s);
    if(M.base)g.drawImage(M.base,v.x,v.y,M.W*v.s,M.H*v.s);
    if(M.crisp){const k=v.s/M.crisp.v.s;if(k>0.99||!M.base){g.save();g.beginPath();g.rect(v.x,v.y,M.W*v.s,M.H*v.s);g.clip();g.drawImage(M.crisp.c,v.x-M.crisp.v.x*k,v.y-M.crisp.v.y*k,M.crisp.w*k,M.crisp.h*k);g.restore()}}
    const path=(pts,close)=>{g.beginPath();pts.forEach((p,i)=>{const [x,y]=toScr(p);i?g.lineTo(x,y):g.moveTo(x,y)});if(close)g.closePath()};
    const dot=(p,r,col)=>{const [x,y]=toScr(p);g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=col;g.fill();g.lineWidth=1.5;g.strokeStyle='#fff';g.stroke()};
    const label=(t,p)=>{const [x,y]=toScr(p);g.font='600 12px system-ui,sans-serif';const w=g.measureText(t).width+8;g.fillStyle='#ffffffe6';g.fillRect(x-w/2,y-9,w,18);g.fillStyle='#17222d';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)};
    for(const it of medData().items){
      if(it.src!==M.src)continue;const col=MED_COL[it.tool];
      if(it.tool==='cnt'){it.pts.forEach(p=>dot(p,6,col));continue}
      path(it.pts,it.tool==='area');if(it.tool==='area'){g.fillStyle=col+'2e';g.fill()}g.lineWidth=M.hi===it.id?5:3;g.strokeStyle=col;g.stroke();
      const val=medValue(it);
      if(val!=null){let q;if(it.tool==='area')q=[0,1].map(i=>it.pts.reduce((a,p)=>a+p[i],0)/it.pts.length);else{const n=Math.floor((it.pts.length-1)/2);q=[0,1].map(i=>(it.pts[n][i]+it.pts[n+1][i])/2)}label(`${it.name} ${fmt(val)} ${it.tool==='area'?'m²':'m'}`,q)}
    }
    if(M.pts.length){
      const col=MED_COL[M.tool],pts=M.cur&&M.tool!=='cnt'&&!(M.tool==='scale'&&M.pts.length>1)?[...M.pts,M.cur]:M.pts;
      if(M.tool!=='cnt'){path(pts,M.tool==='area'&&pts.length>2);if(M.tool==='area'){g.fillStyle=col+'2e';g.fill()}g.setLineDash([7,4]);g.lineWidth=2.5;g.strokeStyle=col;g.stroke();g.setLineDash([])}
      M.pts.forEach(p=>dot(p,M.tool==='cnt'?6:4.5,col));
      const k=medData().k[M.src];
      if(k&&(M.tool==='len'||M.tool==='area')&&pts.length>(M.tool==='len'?1:2))medTip(M.tool==='len'?`${fmt(medLen(pts)*k)} m`+(pts.length>2?` (último trecho: ${fmt(medLen(pts.slice(-2))*k)} m)`:''):`${fmt(medArea(pts)*k*k)} m²`);
    }
  });
}
function medTip(t){
  const M=MV,n=M.pts.length;
  $('#mtip',M.el).textContent=t||({scale:n?'Agora clique no outro extremo da mesma cota.':'Clique nos dois extremos de uma cota conhecida (quanto maior, mais preciso).',len:'Clique no início, em cada canto e no fim. Dois cliques no último ponto concluem.',area:'Clique em cada canto do ambiente. Para fechar, clique no primeiro ponto.',cnt:'Clique em cada item. Depois, Concluir.'})[M.tool];
  const min={scale:9,len:2,area:3,cnt:1}[M.tool];
  $('#mact',M.el).style.display=n?'flex':'none';$('[data-mv=finish]',M.el).style.display=n>=min?'':'none';
  M.el.querySelectorAll('[data-mt]').forEach(b=>{b.classList.toggle('on',b.dataset.mt===M.tool);b.setAttribute('aria-pressed',b.dataset.mt===M.tool)});
}
function medSide(){
  const M=MV,d=medData(),k=d.k[M.src],t=M.tool,pdf=M.src.startsWith('pdf:');
  const list=d.items.filter(i=>medLive(i.src)).slice().reverse();
  $('#mside',M.el).innerHTML=`<div class="card"><b>Escala desta página:</b> ${k?`<span class="ok">✓ definida</span>${pdf?` <span class="mut">(1:${fmt(k*72/0.0254,0)} se impressa no tamanho original)</span>`:''}`:'<b style="color:var(--bad)">falta definir</b>'}
  <details ${k&&t!=='scale'?'':'open'}><summary class="mut">Como definir a escala</summary><p class="mut">Use uma cota escrita na planta: botão ① Escala, dois cliques, e informe a medida.</p>
  ${pdf?`<label>Ou escolha a escala da prancha<div class="cx-in"><span class="cx-u">1 :</span><input id="msn" inputmode="numeric" placeholder="50" size="5"><button class="btn sm" data-mv="ratio">Usar</button></div></label>${M.scaleTxt?`<p class="mut">Escrito na prancha: ${M.scaleTxt.slice(0,5).map(n=>`<button class="btn sm" data-ratio="${n}">1:${n}</button>`).join(' ')}</p>`:''}<p class="mut">A escala 1:N só vale se o PDF foi gerado sem reduzir a folha. Confira medindo uma cota.</p>`:''}</details></div>
  ${t==='scale'?'':`<div class="card"><b>O que você está ${t==='cnt'?'contando':'medindo'}</b><label>Nome<input id="mnm" list="mnl" value="${esc(M.names[t])}" maxlength="60"></label><datalist id="mnl">${MED_NAMES[t].map(n=>`<option value="${esc(n)}">`).join('')}</datalist><div class="mq">${MED_NAMES[t].map(n=>`<button class="btn sm ${n===M.names[t]?'pri':''}" data-mn="${esc(n)}">${esc(n)}</button>`).join('')}</div><label>Ambiente (opcional)<input id="mrm" list="mrl" value="${esc(M.room)}" maxlength="60" placeholder="ex.: Sala"></label><datalist id="mrl">${proj.rooms.map(r=>`<option value="${esc(r.name)}">`).join('')}</datalist>${/pared/.test(norm(M.names[t]))?`<p class="mut">${t==='len'?`Vira m² com o pé-direito de ${fmt(projOpt.h)} m. `:''}Portas e janelas não são descontadas.</p>`:''}</div>`}
  <div class="card"><b>Medições (${list.length})</b>${list.length?'':'<p class="mut">Nenhuma ainda.</p>'}${list.map(i=>{const v=medValue(i);return `<div class="mi" data-mi="${i.id}"><span style="background:${MED_COL[i.tool]}"></span><div><b>${esc(i.name)}</b>${i.room?' · '+esc(i.room):''}<div class="mut">${v==null?'sem escala':i.tool==='cnt'?v+' un':fmt(v)+(i.tool==='area'?' m² · perímetro '+fmt(medLen([...i.pts,i.pts[0]])*d.k[i.src])+' m':' m')} · ${esc(medWhere(i.src))}</div></div><button class="btn sm" data-md="${i.id}" aria-label="Excluir medição ${esc(i.name)}">✕</button></div>`}).join('')}</div>`;
}
function medSetScale(k){
  medData().k[MV.src]=k;medSave();MV.pts=[];MV.cur=null;if(MV.tool==='scale')MV.tool='len';medSide();medTip();medDraw();
}
function medAskScale(){
  const M=MV,u=medLen(M.pts);
  const m=modal(`<h3>Quanto mede este trecho?</h3><p class="mut">Informe a medida real, como está na cota da planta.</p><div class="bar"><input id="sv" inputmode="decimal" placeholder="ex.: 3,50" size="10" aria-label="Medida real"><select id="su" aria-label="Unidade"><option value="1">metros</option><option value="0.01">centímetros</option><option value="0.001">milímetros</option></select></div><div class="bar"><button class="btn pri" id="ok">Definir escala</button><button class="btn" id="no">Cancelar</button></div>`);
  const i=$('#sv',m);i.focus();
  const no=()=>{closeModal();if(MV===M){M.pts=[];medTip();medDraw()}};
  const ok=()=>{const v=evalExpr(i.value)*+$('#su',m).value;if(!(v>0))return toast('Digite a medida, por exemplo 3,50.');if(v>2000)return toast('Medida grande demais. Confira a unidade.');closeModal();medSetScale(v/u);toast('Escala definida. Agora é só medir.')};
  $('#ok',m).onclick=ok;$('#no',m).onclick=no;i.onkeydown=e=>{if(e.key==='Enter')ok();if(e.key==='Escape'){e.stopPropagation();no()}};
}
function medFinish(){
  const M=MV,t=M.tool,n=M.pts.length;if(t==='scale'||n<{len:2,area:3,cnt:1}[t])return;
  medData().items.push({id:uid(),src:M.src,tool:t,name:M.names[t].trim()||MED_TOOLS[t][0],room:M.room.trim(),pts:M.pts.map(p=>p.map(x=>Math.round(x*100)/100))});
  M.pts=[];M.cur=null;medSave();medSide();medTip();medDraw();
}
function medClick(x,y){
  const M=MV;if(!M.v)return;let p=toPage(x,y);
  if(p[0]<0||p[1]<0||p[0]>M.W||p[1]>M.H)return;
  if((M.tool==='len'||M.tool==='area')&&!medData().k[M.src]){M.tool='scale';medSide();medTip();return toast('Primeiro defina a escala desta página.')}
  const near=q=>{const s=toScr(q);return Math.hypot(s[0]-x,s[1]-y)<(M.touch?18:9)};
  if(M.tool==='area'&&M.pts.length>2&&near(M.pts[0]))return medFinish();
  const last=M.pts[M.pts.length-1];
  if(last&&M.tool!=='cnt'&&near(last)){if(M.tool==='len'&&M.pts.length>1)medFinish();return}
  p=medSnap(p);M.pts.push(p);M.cur=null;medTip();medDraw();
  if(M.tool==='scale'&&M.pts.length===2)medAskScale();
}
/* trava em 90°: alinha com o ponto anterior */
function medSnap(p){
  const l=MV.pts[MV.pts.length-1];if(!l||MV.tool==='cnt'||!(MV.shift||$('#mort',MV.el).checked))return p;
  return Math.abs(p[0]-l[0])>Math.abs(p[1]-l[1])?[p[0],l[1]]:[l[0],p[1]];
}
function medCanvas(){
  const c=$('#mc',MV.el),pos=e=>{const r=c.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  const two=()=>{const [a,b]=[...MV.ptr.values()];return {d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}};
  c.onpointerdown=e=>{if(e.button>1)return;e.preventDefault();c.focus({preventScroll:true});try{c.setPointerCapture(e.pointerId)}catch(_){}const p=pos(e);MV.touch=e.pointerType==='touch';MV.ptr.set(e.pointerId,p);if(MV.ptr.size===1)MV.down={p,moved:e.button===1};else{MV.down={p,moved:true};MV.pinch=two()}};
  c.onpointermove=e=>{
    const M=MV,p=pos(e);if(!M.v)return;M.shift=e.shiftKey;
    if(!M.ptr.has(e.pointerId)){if(M.pts.length){M.cur=medSnap(toPage(...p));medDraw()}return}
    const o=M.ptr.get(e.pointerId);M.ptr.set(e.pointerId,p);
    if(M.ptr.size===2){const a=M.pinch,b=two();M.v.x+=b.x-a.x;M.v.y+=b.y-a.y;M.pinch=b;medZoom(b.d/a.d,b.x,b.y);return}
    if(!M.down)return;
    if(!M.down.moved&&Math.hypot(p[0]-M.down.p[0],p[1]-M.down.p[1])>(M.touch?10:5)){M.down.moved=true;o[0]=M.down.p[0];o[1]=M.down.p[1]}
    if(M.down.moved){M.v.x+=p[0]-o[0];M.v.y+=p[1]-o[1];medDraw();medCrisp()}
  };
  const up=(e,ok)=>{const M=MV;if(!M||!M.ptr.has(e.pointerId))return;M.ptr.delete(e.pointerId);const d=M.down;if(!M.ptr.size){M.down=null;if(ok&&d&&!d.moved){M.shift=e.shiftKey;medClick(...pos(e))}}};
  c.onpointerup=e=>up(e,true);c.onpointercancel=e=>up(e,false);
  c.addEventListener('wheel',e=>{e.preventDefault();medZoom(Math.exp(-(e.deltaMode?e.deltaY*30:e.deltaY)*0.0016),...pos(e))},{passive:false});
}
document.addEventListener('click',e=>{
  const o=e.target.closest('[data-med]');
  if(o&&!MV&&!proj.busy){const s=o.dataset.med;openMed(s==='pdf'?'pdf:'+(proj.pdf.sel[0]||1):'foto:'+s);return}
  if(!MV||!MV.el.contains(e.target))return;
  const t=e.target.closest('button');if(!t)return;const d=t.dataset,M=MV;
  if(d.mt){M.tool=d.mt;M.pts=[];M.cur=null;medSide();medTip();medDraw()}
  else if(d.mn){M.names[M.tool]=d.mn;medSide()}
  else if(d.md){medData().items=medData().items.filter(i=>i.id!==d.md);medSave();medSide();medDraw()}
  else if(d.ratio||d.mv==='ratio'){const n=d.ratio?+d.ratio:evalExpr($('#msn',M.el).value);if(!(n>=1&&n<=10000))return toast('Digite a escala, por exemplo 50 para 1:50.');medSetScale(0.0254/72*n);toast(`Escala 1:${n} aplicada. Confira medindo uma cota da planta.`)}
  else if(d.mv==='in')medZoom(1.4);else if(d.mv==='out')medZoom(1/1.4);
  else if(d.mv==='fit'){medFit();medDraw();medCrisp()}
  else if(d.mv==='undo'){M.pts.pop();M.cur=null;medTip();medDraw()}
  else if(d.mv==='cancel'){M.pts=[];M.cur=null;medTip();medDraw()}
  else if(d.mv==='finish')medFinish();
  else if(d.mv==='done'){
    if(M.pts.length)medFinish();const n=medData().items.length;closeMed();
    toast(n?'Medições levadas para a lista de revisão.':'Nenhuma medição feita.');
  }
});
document.addEventListener('input',e=>{if(!MV)return;if(e.target.id==='mnm'&&MV.tool!=='scale')MV.names[MV.tool]=e.target.value;else if(e.target.id==='mrm')MV.room=e.target.value});
document.addEventListener('change',e=>{if(MV&&e.target.id==='mpg')medPage('pdf:'+e.target.value)});
document.addEventListener('keydown',e=>{
  if(!MV||$('#modal').style.display==='block'||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
  if(e.key==='Escape'){if(MV.pts.length){MV.pts=[];MV.cur=null;medTip();medDraw()}}
  else if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();medFinish()}
  else if(e.key==='Backspace'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z')){e.preventDefault();e.stopPropagation();MV.pts.pop();MV.cur=null;medTip();medDraw()}
},true);
(()=>{const s=document.createElement('style');s.textContent=`#med{position:fixed;inset:0;z-index:40;background:var(--bg);display:flex;flex-direction:column}
.mbar{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:8px 12px;background:#fff;border-bottom:1px solid var(--line)}.mbar .bar{margin:0}.mbar .mp{flex-direction:row;align-items:center}.mbar>.btn.gold{margin-left:auto}
.mbody{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 300px;min-height:0}.mcv{position:relative;min-width:0;min-height:0;overflow:hidden}.mcv canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;touch-action:none;outline-offset:-3px}
.mtip{position:absolute;left:8px;right:8px;top:8px;margin:auto;width:fit-content;max-width:calc(100% - 16px);background:#10202fe6;color:#fff;border-radius:6px;padding:6px 12px;pointer-events:none;font-variant-numeric:tabular-nums}
.mact{position:absolute;left:0;right:0;bottom:10px;justify-content:center;gap:6px;pointer-events:none;display:none}.mact .btn{pointer-events:auto;padding:7px 12px;box-shadow:0 2px 8px #0003}
.mside{overflow:auto;padding:10px;border-left:1px solid var(--line)}.mside .card{padding:10px}.mside label{margin-top:6px}.mside p{margin:6px 0}.mside .ok{padding:0;border:0;background:none}.mq{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}
.mi{display:flex;gap:8px;align-items:center;border-top:1px solid var(--line);padding:6px 0}.mi>span{width:10px;height:10px;border-radius:3px;flex:none}.mi>div{flex:1;min-width:0;overflow-wrap:anywhere}
@media(max-width:760px){.mbody{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) 34vh}.mside{border-left:0;border-top:1px solid var(--line)}.mbar{padding:6px 8px}.mbar .mt{display:none}.seg button{padding:7px 9px}}`;document.head.appendChild(s)})();
