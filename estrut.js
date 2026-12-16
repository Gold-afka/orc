
/* ===== CÁLCULO ESTRUTURAL (pré-dimensionamento e estudo) ===== */
let estSec='viga';
const ES=(k,d)=>{const v=S.estr[k];return v==null?d:v};
const ein=(k,d,attr='')=>`<input data-es="${k}" value="${esc(ES(k,d))}" inputmode="decimal" autocomplete="off" ${attr}>`;
const esel=(k,o,d,full)=>`<select data-es="${k}" ${full?'data-esfull':''}>${o.map(([v,l])=>`<option value="${esc(v)}" ${String(ES(k,d))===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const en=(k,d)=>{let v=evalExpr(String(ES(k,d)));if(!isFinite(v))v=evalExpr(String(d));return isFinite(v)?v:0};
let estRedraw=null;
const ESECS=[['viga','📏 Vigas (esforços e flecha)'],['flex','🧱 Viga de concreto armado'],['pilar','🏛 Pilar de concreto'],['laje','▤ Laje maciça'],['sapata','⏹ Sapata'],['perfil','🔩 Perfis metálicos (peso e propriedades)'],['vmet','🏗 Viga metálica'],['cargas','⚖ Cargas e combinações']];
function vEstr(){
  $('#view').innerHTML=`<div class="warn"><b>Ferramentas de pré-dimensionamento e estudo.</b> Os resultados ajudam a estimar seções, quantidades e custos, mas não substituem o projeto estrutural feito e assinado por engenheiro (ART) conforme as NBR 6118, 6120, 6122, 8800, 14762 e 7190.</div><div class="bar">${ESECS.map(([k,l])=>`<button class="btn ${estSec===k?'pri':''}" data-act="es-sec" data-sec="${k}">${l}</button>`).join('')}</div><div id="esbody"></div>`;
  ({viga:esViga,flex:esFlex,pilar:esPilar,laje:esLaje,sapata:esSapata,perfil:esPerfil,vmet:esVmet,cargas:esCargas})[estSec]();
}
document.addEventListener('click',e=>{const t=e.target.closest('[data-act="es-sec"]');if(t){estSec=t.dataset.sec;vEstr()}});
document.addEventListener('input',e=>{const el=e.target;if(el.dataset&&el.dataset.es!=null&&el.tagName==='INPUT'){S.estr[el.dataset.es]=el.value;save();estRedraw&&estRedraw()}});
document.addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.es!=null&&el.tagName==='SELECT'){S.estr[el.dataset.es]=el.value;save();if(el.dataset.esfull!=null)vEstr();else estRedraw&&estRedraw()}});
const kp=(l,v)=>`<div><small>${esc(l)}</small><b>${v}</b></div>`;

/* ---------- viga: reações, esforços, flecha ---------- */
function beam(tipo,L,q,P,a){
  /* retorna funções V(x), M(x), reações e valores máximos; E·I aplicado depois */
  const n=200,xs=[...Array(n+1)].map((_,i)=>L*i/n);let V,M,R,defl;
  a=Math.min(Math.max(a,0),L);const b=L-a;
  if(tipo==='bi'){const RA=q*L/2+P*b/L,RB=q*L/2+P*a/L;R=[['Apoio A',RA],['Apoio B',RB]];V=x=>RA-q*x-(x>a?P:0);M=x=>RA*x-q*x*x/2-(x>a?P*(x-a):0);
    defl=EI=>5*q*L**4/(384*EI)+(P?P*b*(L*L-b*b)**1.5/(9*Math.sqrt(3)*L*EI):0)}
  else if(tipo==='bal'){R=[['Engaste (reação)',q*L+P],['Engaste (momento)',-(q*L*L/2+P*a)]];V=x=>q*(L-x)+(x<a?P:0);M=x=>-(q*(L-x)**2/2+(x<a?P*(a-x):0));defl=EI=>q*L**4/(8*EI)+P*a*a*(3*L-a)/(6*EI)}
  else{const MA=q*L*L/12+P*a*b*b/(L*L),MB=q*L*L/12+P*a*a*b/(L*L),RA=q*L/2+P*b*b*(3*a+b)/L**3,RB=q*L/2+P*a*a*(a+3*b)/L**3;R=[['Apoio A',RA],['Apoio B',RB],['Momento no engaste A',-MA],['Momento no engaste B',-MB]];V=x=>RA-q*x-(x>a?P:0);M=x=>-MA+RA*x-q*x*x/2-(x>a?P*(x-a):0);defl=EI=>q*L**4/(384*EI)+(P?2*P*a**3*b*b/(3*EI*(3*a+b)**2):0)}
  const Vs=xs.map(V),Ms=xs.map(M);
  return {xs,Vs,Ms,R,Vmax:Math.max(...Vs.map(Math.abs)),Mpos:Math.max(0,...Ms),Mneg:Math.min(0,...Ms),defl};
}
function diag(xs,ys,L,title,unit,color,inv){
  const W=520,H=120,pad=26,mx=Math.max(1e-9,...ys.map(Math.abs)),X=x=>pad+x/L*(W-2*pad),Y=y=>H/2-(inv?-1:1)*y/mx*(H/2-16);
  const pts=xs.map((x,i)=>`${X(x).toFixed(1)},${Y(ys[i]).toFixed(1)}`).join(' ');
  const iMax=ys.reduce((m,y,i)=>Math.abs(y)>Math.abs(ys[m])?i:m,0);
  return `<figure class="esdiag"><figcaption>${title}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}"><line x1="${pad}" y1="${H/2}" x2="${W-pad}" y2="${H/2}" stroke="#8a96a3"/><polygon points="${X(0)},${H/2} ${pts} ${X(L)},${H/2}" fill="${color}" fill-opacity=".22" stroke="${color}" stroke-width="1.6"/><text x="${X(xs[iMax])}" y="${Y(ys[iMax])+(Y(ys[iMax])<H/2?-4:12)}" font-size="11" text-anchor="middle" fill="#17222d">${fmt(ys[iMax])} ${unit}</text></svg></figure>`;
}
function secProps(){
  const t=ES('vsec','ret');
  if(t==='ret'){const b=en('vb','15')/100,h=en('vh','40')/100,E=ES('vmat','conc')==='conc'?4760*Math.sqrt(en('vfck','25'))*.85*1e3:ES('vmat')==='mad'?12e6:200e6;return {E,I:b*h**3/12,W:b*h*h/6,txt:`${fmt(b*100,0)}x${fmt(h*100,0)} cm`}}
  const p=perfilCalc();return {E:200e6,I:p.Ix*1e-8,W:p.Wx*1e-6,txt:p.nome};
}
function esViga(){
  $('#esbody').innerHTML=`<div class="two"><div class="card"><h2>Viga — esforços, reações e flecha</h2><div class="grid"><label>Tipo${esel('vtp',[['bi','Biapoiada'],['bal','Em balanço'],['eng','Biengastada']],'bi')}</label><label>Vão L (m)${ein('vL','4')}</label><label>Carga distribuída q (kN/m)${ein('vq','12')}</label><label>Carga concentrada P (kN)${ein('vP','0')}</label><label>Posição de P a partir de A (m)${ein('va','2')}</label><label>Material${esel('vmat',[['conc','Concreto'],['aco','Aço'],['mad','Madeira (E = 12 GPa)']],'conc')}</label><label>Seção${esel('vsec',[['ret','Retangular (b x h)'],['perf','Perfil da aba “Perfis metálicos”']],'ret')}</label><label>b (cm)${ein('vb','15')}</label><label>h (cm)${ein('vh','40')}</label><label>fck do concreto (MPa)${ein('vfck','25')}</label><label>Flecha limite L/${ein('vlim','250')}</label></div><p class="mut">Cargas características (sem majorar). 1 kN ≈ 102 kgf; 1 kN/m² ≈ 102 kgf/m². Peso próprio não incluído: some em q (concreto: 25 kN/m³ × b × h).</p></div><div class="card"><h2>Resultados</h2><div id="vout"></div></div></div>`;
  estRedraw=()=>{
    const L=Math.max(.1,en('vL','4')),q=en('vq','12'),P=en('vP','0'),a=en('va','2'),r=beam(ES('vtp','bi'),L,q,P,a),s=secProps(),f=r.defl(s.E*s.I)*1000,lim=L*1000/en('vlim','250');
    const pp=ES('vsec','ret')==='ret'&&ES('vmat','conc')==='conc'?25*en('vb','15')/100*en('vh','40')/100:0;
    $('#vout').innerHTML=`<div class="kpis">${r.R.map(([n,v])=>kp(n,fmt(v)+(/Momento/.test(n)?' kN·m':' kN'))).join('')}${kp('Momento máximo positivo',fmt(r.Mpos)+' kN·m')}${r.Mneg<0?kp('Momento negativo',fmt(r.Mneg)+' kN·m'):''}${kp('Cortante máximo',fmt(r.Vmax)+' kN')}${kp('Flecha imediata ('+s.txt+')',fmt(f,2)+' mm')}${kp('Limite L/'+fmt(en('vlim','250'),0),fmt(lim,2)+' mm '+(f<=lim?'✔':'✘'))}</div>${diag(r.xs,r.Vs,L,'Diagrama de esforço cortante (kN)','kN','#2f6fae')}${diag(r.xs,r.Ms,L,'Diagrama de momento fletor (kN·m) — positivo para baixo','kN·m','#c4553d',1)}${pp?`<p class="mut">Peso próprio desta seção de concreto: ${fmt(pp,2)} kN/m.</p>`:''}<p class="mut">Concreto: flecha com módulo secante e seção bruta (sem fissuração e fluência; a flecha diferida pode ser 2 a 3 vezes maior).</p>`;
  };estRedraw();
}

/* ---------- flexão e cisalhamento em viga de concreto (NBR 6118, simplificado) ---------- */
function flexao(Mk,b,h,dl,fck,fyk=500){
  const Md=1.4*Mk,d=h-dl,fcd=fck/1.4*1000,fyd=fyk/1.15*1000; /* kN/m² */
  const kmd=Md/(b*d*d*.85*fcd);const lim=.45;
  const disc=1-2*kmd/.68*.85;/* bloco retangular: Md = .68 b x fcd (d - .4x) */
  const A=.272*b*fcd,B=-.68*b*fcd*d,C=Md,del=B*B-4*A*C;
  if(del<0)return {Md,erro:'Seção insuficiente: aumente a altura.'};
  const x=(-B-Math.sqrt(del))/(2*A),xd=x/d,z=d-.4*x,As=Md/(z*fyd)*1e4,Asmin=.0015*b*h*1e4;
  return {Md,d,x,xd,As,Asmin,Asf:Math.max(As,Asmin),dom:xd<=.259?'2':xd<=lim?'3 (dúctil, x/d ≤ 0,45)':'acima do limite de ductilidade (x/d > 0,45): use armadura dupla ou aumente h',ok:xd<=lim};
}
const barSug=As=>[8,10,12.5,16,20,25].map(d=>{const a=Math.PI*d*d/400,n=Math.max(2,Math.ceil(As/a-1e-9));return `${n} Ø ${String(d).replace('.',',')} (${fmt(n*a,2)} cm²)`}).join(' · ');
function esFlex(){
  $('#esbody').innerHTML=`<div class="two"><div class="card"><h2>Viga de concreto armado — armadura</h2><div class="grid"><label>Momento característico Mk (kN·m)${ein('fMk','40')}</label><label>Cortante característico Vk (kN)${ein('fVk','50')}</label><label>Largura b (cm)${ein('fb','15')}</label><label>Altura h (cm)${ein('fh','40')}</label><label>d' (cobrimento + Ø/2) (cm)${ein('fdl','4')}</label><label>fck (MPa)${ein('ffck','25')}</label><label>Aço${esel('ffyk',[['500','CA-50'],['600','CA-60']],'500')}</label></div><p class="mut">γc = 1,4; γs = 1,15; γf = 1,4. Diagrama retangular (λ = 0,8; αc = 0,85), concreto até C50. Estribos pelo modelo I.</p></div><div class="card"><h2>Resultados</h2><div id="fout"></div></div></div>`;
  estRedraw=()=>{
    const b=en('fb','15')/100,h=en('fh','40')/100,dl=en('fdl','4')/100,fck=en('ffck','25'),r=flexao(en('fMk','40'),b,h,dl,fck,+ES('ffyk','500'));
    const Vd=1.4*en('fVk','50'),d=h-dl,fcd=fck/1.4*1000,av2=1-fck/250,VRd2=.27*av2*fcd*b*d,fctd=.7*.3*Math.cbrt(fck*fck)/1.4*1000,Vc=.6*fctd*b*d,Vsw=Math.max(0,Vd-Vc),fywd=Math.min(435,500/1.15)*1000,asw=Vsw/(.9*d*fywd)*1e4,aswmin=.2*.3*Math.cbrt(fck*fck)/500*b*1e4;
    const aw=Math.max(asw,aswmin),s5=Math.min(.2*100*Math.PI*.25*.25*2/aw/100*100,d*100*.6,30);
    $('#fout').innerHTML=r.erro?`<div class="warn">${r.erro}</div>`:`<div class="kpis">${kp('Md',fmt(r.Md)+' kN·m')}${kp('Linha neutra x',fmt(r.x*100,2)+' cm (x/d = '+fmt(r.xd,3)+')')}${kp('Domínio',r.dom)}${kp('As calculada',fmt(r.As,2)+' cm²')}${kp('As mínima (0,15%)',fmt(r.Asmin,2)+' cm²')}${kp('As adotar',fmt(r.Asf,2)+' cm²')}</div>${r.ok?'':'<div class="warn">x/d acima de 0,45: aumente a altura ou use armadura dupla.</div>'}<p><b>Sugestões de barras:</b> ${barSug(r.Asf)}</p>
    <h3 style="font-size:13px">Cisalhamento</h3><div class="kpis">${kp('Vd',fmt(Vd)+' kN')}${kp('VRd2 (bielas)',fmt(VRd2)+' kN '+(Vd<=VRd2?'✔':'✘ aumente a seção'))}${kp('Vc',fmt(Vc)+' kN')}${kp('Asw/s',fmt(aw,2)+' cm²/m')}${kp('Estribo Ø 5 (2 ramos)','a cada '+fmt(Math.floor(s5),0)+' cm')}</div>`;
  };estRedraw();
}

/* ---------- pilar ---------- */
function esPilar(){
  $('#esbody').innerHTML=`<div class="two"><div class="card"><h2>Pré-dimensionamento de pilar de concreto</h2><div class="grid"><label>Área de influência (m²)${ein('pA','12')}</label><label>Carga por m² por pavimento (kN/m²)${ein('pq','12')}<span class="mut">residencial ≈ 10 a 12; comercial ≈ 12 a 14</span></label><label>Nº de pavimentos acima (incl. cobertura)${ein('pn','2')}</label><label>Posição${esel('ppos',[['1.3','Pilar intermediário (α = 1,3)'],['1.5','Pilar de extremidade (α = 1,5)'],['1.8','Pilar de canto (α = 1,8)']],'1.3')}</label><label>fck (MPa)${ein('pfck','25')}</label><label>Taxa de armadura (%)${ein('prho','1')}</label><label>Lado b adotado (cm)${ein('pb','19')}</label></div><p class="mut">Método da área de influência: Nk = área × carga × pavimentos; Nd = 1,4 × α × Nk; Ac = Nd / (0,85·fcd + ρ·σs) com σs = 420 MPa.</p></div><div class="card"><h2>Resultados</h2><div id="pout"></div></div></div>`;
  estRedraw=()=>{const Nk=en('pA','12')*en('pq','12')*en('pn','2'),a=+ES('ppos','1.3'),Nd=1.4*a*Nk,fcd=en('pfck','25')/1.4,rho=en('prho','1')/100,Ac=Nd/(.85*fcd*1000+rho*420000)*1e4,Acf=Math.max(Ac,360),b=Math.max(19,en('pb','19')),h=Math.max(b,Math.ceil(Acf/b/5)*5),As=rho*b*h,Asmin=Math.max(.004*b*h,.15*Nd/(500/1.15*1000)*1e4);
   $('#pout').innerHTML=`<div class="kpis">${kp('Nk',fmt(Nk)+' kN ('+fmt(Nk/9.81,1)+' tf)')}${kp('Nd',fmt(Nd)+' kN')}${kp('Área de concreto necessária',fmt(Ac,0)+' cm²')}${kp('Seção sugerida',`${b} x ${h} cm (${b*h} cm²)`)}${kp('Armadura longitudinal',fmt(Math.max(As,Asmin),2)+' cm²')}</div><p><b>Barras:</b> ${barSug(Math.max(As,Asmin)).split(' · ').filter(s=>!/^2 /.test(s)).slice(0,4).join(' · ')} (mínimo 4 barras, Ø ≥ 10 mm). Estribos Ø 5 a cada ${Math.min(20,b,12*1)} cm (≤ 12 Ø long.).</p><p class="mut">NBR 6118: área mínima 360 cm², menor dimensão 19 cm (até 14 cm com γn adicional), ρ entre 0,4% e 4% (8% nas emendas).</p>`};estRedraw();
}

/* ---------- laje maciça (Marcus simplificado, 4 bordas apoiadas) ---------- */
function esLaje(){
  $('#esbody').innerHTML=`<div class="two"><div class="card"><h2>Laje maciça — pré-dimensionamento</h2><div class="grid"><label>Menor vão lx (m)${ein('llx','4')}</label><label>Maior vão ly (m)${ein('lly','5')}</label><label>Uso${esel('luso',[['1.5','Residencial (1,5 kN/m²)'],['2','Escadas/corredores residenciais (2,5 kN/m²)'],['2.5','Escritórios (2,5 kN/m²)'],['3','Lojas (4 kN/m²)'],['0.5','Forro / cobertura sem acesso (0,5 kN/m²)']],'1.5')}</label><label>Revestimento + piso (kN/m²)${ein('lrev','1,2')}</label><label>Paredes sobre a laje (kN/m²)${ein('lpar','0')}</label><label>Espessura h (cm) — 0 = sugerir${ein('lh','0')}</label><label>fck (MPa)${ein('lfck','25')}</label></div></div><div class="card"><h2>Resultados</h2><div id="lout"></div></div></div>`;
  estRedraw=()=>{let lx=en('llx','4'),ly=en('lly','5');if(lx>ly)[lx,ly]=[ly,lx];const lam=ly/lx,uso={1.5:1.5,2:2.5,2.5:2.5,3:4,0.5:.5}[ES('luso','1.5')]||1.5;
   let h=en('lh','0')/100;if(!h)h=Math.max(.08,Math.ceil(lx/(lam>2?35:45)*100)/100);
   const g=25*h+en('lrev','1,2')+en('lpar','0'),p=g+uso,pd=1.4*p,kx=lam>2?1:lam**4/(1+lam**4);
   const mx=kx*pd*lx*lx/8,my=lam>2?0:(1-kx)*pd*ly*ly/8;const fx=flexao(mx/1.4,1,h,.025,en('lfck','25')),fy=my?flexao(my/1.4,1,h,.035,en('lfck','25')):null;
   const asmin=.0015*h*1e4*(2/3);
   $('#lout').innerHTML=`<div class="kpis">${kp('Tipo',lam>2?'armada em 1 direção (λ > 2)':'armada em 2 direções (λ = '+fmt(lam,2)+')')}${kp('Espessura',fmt(h*100,0)+' cm')}${kp('Peso próprio',fmt(25*h,2)+' kN/m²')}${kp('Carga total p',fmt(p,2)+' kN/m² ('+fmt(p*102,0)+' kgf/m²)')}${kp('Md em x',fmt(mx,2)+' kN·m/m')}${my?kp('Md em y',fmt(my,2)+' kN·m/m'):''}${kp('As em x',fmt(Math.max(fx.As||0,asmin),2)+' cm²/m')}${fy?kp('As em y',fmt(Math.max(fy.As||0,asmin),2)+' cm²/m'):kp('As de distribuição',fmt(Math.max(.9,asmin*.6),2)+' cm²/m')}${kp('Concreto',fmt(lx*ly*h,2)+' m³')}</div><p><b>Malha sugerida em x:</b> Ø ${[5,6.3,8,10].map(d=>{const a=Math.PI*d*d/400,s=Math.min(20,Math.floor(a/Math.max(fx.As||0,asmin)*100));return `${String(d).replace('.',',')} c/${s}`}).join(' · ')} cm</p><p class="mut">Momentos pelo método de Marcus simplificado (bordas apoiadas, sem continuidade). Lajes contínuas têm momentos negativos nos apoios. Espessuras mínimas NBR 6118: 7 cm (cobertura), 8 cm (piso), 10 cm (veículos até 30 kN).</p>`};estRedraw();
}

/* ---------- sapata ---------- */
function esSapata(){
  $('#esbody').innerHTML=`<div class="two"><div class="card"><h2>Sapata isolada — dimensões</h2><div class="grid"><label>Carga do pilar Nk (kN)${ein('sN','400')}</label><label>Tensão admissível do solo${ein('ssig','2')}</label><label>Unidade${esel('su',[['kgf','kgf/cm²'],['kpa','kPa (kN/m²)'],['mpa','MPa']],'kgf')}</label><label>Pilar a0 (cm)${ein('sa0','19')}</label><label>Pilar b0 (cm)${ein('sb0','30')}</label><label>Peso próprio + solo (%)${ein('spp','5')}</label></div><p class="mut">Tensão admissível vem da sondagem (SPT). Ordem de grandeza: argila rija ≈ 2 kgf/cm², areia compacta ≈ 3 kgf/cm². Use “1 kgf/cm² = 98 kPa”.</p></div><div class="card"><h2>Resultados</h2><div id="sout"></div></div></div>`;
  estRedraw=()=>{const sig=en('ssig','2')*({kgf:98.0665,kpa:1,mpa:1000}[ES('su','kgf')]),N=en('sN','400')*(1+en('spp','5')/100),A=N/sig,a0=en('sa0','19')/100,b0=en('sb0','30')/100,d=b0-a0;
   let B=(-d+Math.sqrt(d*d+4*A))/2;B=Math.ceil(B*20)/20;let L=Math.ceil((B+d)*20)/20;const c=Math.max((L-b0)/2,(B-a0)/2),h=Math.max(.25,Math.ceil(c/3*100/5)*5/100),V=L*B*h;
   $('#sout').innerHTML=`<div class="kpis">${kp('Tensão admissível',fmt(sig,0)+' kPa')}${kp('Área necessária',fmt(A,2)+' m²')}${kp('Dimensões (balanços iguais)',`${fmt(B,2)} x ${fmt(L,2)} m`)}${kp('Tensão aplicada',fmt(N/(B*L),0)+' kPa ✔')}${kp('Altura (sapata rígida, h ≥ balanço/3)',fmt(h*100,0)+' cm')}${kp('Concreto',fmt(V,3)+' m³')}</div><p class="mut">Para os materiais (concreto, aço da malha, forma, lastro) use a calculadora “Sapatas” em Calculadoras › Materiais por serviço.</p>`};estRedraw();
}

/* ---------- perfis metálicos ---------- */
const PERFIS={chapa:['Chapa / barra chata',['b','t']],red:['Barra redonda maciça',['D']],tubo:['Tubo redondo',['D','t']],tq:['Tubo quadrado / retangular',['B','H','t']],L:['Cantoneira L (abas iguais)',['b','t']],U:['Perfil U simples (dobrado)',['h','b','t']],Ue:['Perfil U enrijecido (dobrado)',['h','b','d','t']],I:['Perfil I / W (laminado ou soldado)',['h','bf','tf','tw']]};
const PLBL={b:'Largura b (mm)',t:'Espessura t (mm)',D:'Diâmetro externo D (mm)',B:'Base B (mm)',H:'Altura H (mm)',h:'Altura h (mm)',d:'Enrijecedor d (mm)',bf:'Largura da mesa bf (mm)',tf:'Espessura da mesa tf (mm)',tw:'Espessura da alma tw (mm)'};
const PDEF={b:'100',t:'3',D:'48,3',B:'50',H:'100',h:'150',d:'20',bf:'100',tf:'8',tw:'5'};
function perfilCalc(){
  const t=ES('ptp','Ue'),g=k=>en('pp_'+k,PDEF[k]);let A=0,Ix=0,nome='';
  if(t==='chapa'){const b=g('b'),tt=g('t');A=b*tt;Ix=b*tt**3/12;nome=`Chapa ${b}x${tt}`}
  else if(t==='red'){const D=g('D');A=Math.PI*D*D/4;Ix=Math.PI*D**4/64;nome=`Barra Ø ${D}`}
  else if(t==='tubo'){const D=g('D'),tt=g('t'),d=D-2*tt;A=Math.PI*(D*D-d*d)/4;Ix=Math.PI*(D**4-d**4)/64;nome=`Tubo Ø ${D} x ${tt}`}
  else if(t==='tq'){const B=g('B'),H=g('H'),tt=g('t');A=B*H-(B-2*tt)*(H-2*tt);Ix=(B*H**3-(B-2*tt)*(H-2*tt)**3)/12;nome=`Tubo ${B}x${H}x${tt}`}
  else if(t==='L'){const b=g('b'),tt=g('t');A=tt*(2*b-tt);const y=(b*tt*tt/2+(b-tt)*tt*(tt+(b-tt)/2))/A;Ix=b*tt**3/12+b*tt*(y-tt/2)**2+tt*(b-tt)**3/12+tt*(b-tt)*(tt+(b-tt)/2-y)**2;nome=`L ${b}x${tt}`;return fin(A,Ix,b-y)}
  else if(t==='U'||t==='Ue'){const h=g('h'),b=g('b'),tt=g('t'),d=t==='Ue'?g('d'):0;A=tt*(h+2*(b-tt)+2*(d?d-tt:0));Ix=tt*h**3/12+2*((b-tt)*tt**3/12+(b-tt)*tt*((h-tt)/2)**2)+(d?2*(tt*(d-tt)**3/12+tt*(d-tt)*(h/2-tt-(d-tt)/2)**2):0);nome=`${t} ${h}x${b}${d?'x'+d:''}x${tt}`}
  else{const h=g('h'),bf=g('bf'),tf=g('tf'),tw=g('tw');A=2*bf*tf+(h-2*tf)*tw;Ix=(bf*h**3-(bf-tw)*(h-2*tf)**3)/12;nome=`I ${h}x${bf} (tf ${tf}, tw ${tw})`}
  const ymax=t==='red'||t==='tubo'?g('D')/2:t==='tq'?g('H')/2:t==='chapa'?g('t')/2:g('h')/2;
  return fin(A,Ix,ymax);
  function fin(A,Ix,y){return {nome,A:A/100,kg:A*7.85e-3,Ix:Ix/1e4,Wx:Ix/y/1e3,rx:Math.sqrt(Ix/A)/10}} /* cm², kg/m, cm⁴, cm³, cm */
}
function esPerfil(){
  const t=ES('ptp','Ue');
  $('#esbody').innerHTML=`<div class="two"><div class="card"><h2>Perfis metálicos — peso e propriedades</h2><div class="grid"><label>Tipo${esel('ptp',Object.entries(PERFIS).map(([k,v])=>[k,v[0]]),'Ue',1)}</label>${PERFIS[t][1].map(k=>`<label>${PLBL[k]}${ein('pp_'+k,PDEF[k])}</label>`).join('')}<label>Comprimento de cada peça (m)${ein('pcomp','6')}</label><label>Quantidade de peças${ein('pq','10')}</label><label>Preço do aço (R$/kg)${ein('ppr',fmt(matPrice('perfil')))}</label></div><p class="mut">Aço: densidade 7.850 kg/m³. Cantos arredondados dos perfis dobrados e laminados não considerados (diferença pequena). Para perfis comerciais confira a tabela do fabricante.</p></div><div class="card"><h2>Resultados</h2><div id="peout"></div><div class="bar" style="margin-top:10px"><button class="btn pri" data-act="es-padd">➕ Adicionar à lista de materiais</button></div></div></div>`;
  estRedraw=()=>{const p=perfilCalc(),L=en('pcomp','6'),q=en('pq','10'),kg=p.kg*L*q;
   $('#peout').innerHTML=`<div class="kpis">${kp('Perfil',esc(p.nome))}${kp('Área',fmt(p.A,2)+' cm²')}${kp('Peso linear',fmt(p.kg,3)+' kg/m')}${kp('Ix',fmt(p.Ix,1)+' cm⁴')}${kp('Wx',fmt(p.Wx,1)+' cm³')}${kp('rx',fmt(p.rx,2)+' cm')}${kp('Peso total ('+fmt(q,0)+' x '+fmt(L,2)+' m)',fmt(kg,1)+' kg')}${kp('Custo estimado',money(kg*en('ppr',fmt(matPrice('perfil')))))}${kp('Área de pintura (aprox.)',fmt(kg*.03,1)+' m²')}</div>`};estRedraw();
}
document.addEventListener('click',e=>{const t=e.target.closest('[data-act="es-padd"]');if(!t)return;const p=perfilCalc(),L=en('pcomp','6'),q=en('pq','10'),kg=p.kg*L*q,pr=en('ppr',fmt(matPrice('perfil')));S.calc.list.push({id:uid(),cid:'perfil',name:'Perfis metálicos',desc:`${q} x ${p.nome} x ${fmt(L,2)} m`,uf:S.calc.uf,loss:0,rows:[{n:`Perfil ${p.nome} (${fmt(q,0)} peças de ${fmt(L,2)} m)`,u:'kg',q:Math.ceil(kg*10)/10,p:pr},{n:'Fundo anticorrosivo 3,6 L',u:'galão',q:Math.ceil(kg*.03*2/10/3.6),p:matPrice('fundo')}],at:nowISO()});save();toast('Perfil adicionado à lista de materiais (Calculadoras › Orçamento de material).')});

/* ---------- viga metálica ---------- */
function esVmet(){
  $('#esbody').innerHTML=`<div class="two"><div class="card"><h2>Verificação de viga metálica (biapoiada)</h2><p class="mut">Usa o perfil definido na aba <b>Perfis metálicos</b>: <b>${esc(perfilCalc().nome)}</b>.</p><div class="grid"><label>Vão (m)${ein('mL','5')}</label><label>Carga permanente g (kN/m)${ein('mg','2')}</label><label>Carga variável q (kN/m)${ein('mq','3')}</label><label>Aço${esel('mfy',[['250','ASTM A36 / MR250 (fy 250 MPa)'],['345','A572 Gr.50 (fy 345 MPa)'],['230','ZAR 230 (perfil dobrado)']],'250')}</label><label>Flecha limite L/${ein('mlim','250')}</label></div><p class="mut">Verificação simplificada: momento resistente plástico aproximado por 1,12·Wx·fy/1,1 (seção compacta, contida lateralmente). Flambagem lateral, local e cisalhamento devem ser verificados no projeto (NBR 8800 / 14762).</p></div><div class="card"><h2>Resultados</h2><div id="mout"></div></div></div>`;
  estRedraw=()=>{const p=perfilCalc(),L=en('mL','5'),g=en('mg','2')+p.kg*.00981,q=en('mq','3'),fy=+ES('mfy','250'),Md=(1.25*g+1.5*q)*L*L/8,MRd=1.12*p.Wx*1e-6*fy*1000/1.1,f=5*(g+q)*L**4/(384*200e6*p.Ix*1e-8)*1000,lim=L*1000/en('mlim','250');
   $('#mout').innerHTML=`<div class="kpis">${kp('Md (1,25g + 1,5q)',fmt(Md,2)+' kN·m')}${kp('MRd aproximado',fmt(MRd,2)+' kN·m')}${kp('Aproveitamento',fmt(Md/MRd*100,0)+'% '+(Md<=MRd?'✔':'✘'))}${kp('Flecha (g + q)',fmt(f,1)+' mm')}${kp('Limite',fmt(lim,1)+' mm '+(f<=lim?'✔':'✘'))}${kp('Peso do perfil',fmt(p.kg*L,1)+' kg')}</div>`};estRedraw();
}

/* ---------- cargas ---------- */
function esCargas(){
  const T=(t,r)=>`<div class="card"><h2>${t}</h2><div class="tw"><table><tbody>${r.map(([a,b])=>`<tr><td>${a}</td><td class="r">${b}</td></tr>`).join('')}</tbody></table></div></div>`;
  $('#esbody').innerHTML=`<div class="two"><div>${T('Pesos específicos (NBR 6120, referência)',[['Concreto armado','25 kN/m³'],['Concreto simples','24 kN/m³'],['Argamassa de cimento e areia','21 kN/m³'],['Alvenaria de bloco cerâmico vazado','≈ 13 kN/m³'],['Alvenaria de bloco de concreto','≈ 14 kN/m³'],['Tijolo maciço','≈ 18 kN/m³'],['Aço','78,5 kN/m³'],['Madeira (pinus / eucalipto)','5 a 10 kN/m³'],['Terra / aterro','18 kN/m³'],['Água','10 kN/m³']])}${T('Cargas de superfície usuais',[['Piso cerâmico + contrapiso 4 cm','≈ 1,0 a 1,3 kN/m²'],['Forro de gesso','≈ 0,2 a 0,5 kN/m²'],['Telhado cerâmico com madeiramento','≈ 0,9 kN/m² (em projeção)'],['Telha metálica + estrutura','≈ 0,15 a 0,3 kN/m²'],['Impermeabilização + proteção','≈ 1,0 kN/m²']])}</div>
  <div>${T('Cargas variáveis mínimas (NBR 6120)',[['Residências: dormitórios, salas, cozinhas, banheiros','1,5 kN/m²'],['Residências: despensa, área de serviço','2,0 kN/m²'],['Escadas e corredores com acesso público','3,0 kN/m²'],['Escritórios','2,5 kN/m²'],['Lojas','4,0 kN/m²'],['Garagem de automóveis','3,0 kN/m²'],['Cobertura sem acesso','1,0 kN/m²'],['Forro sem acesso','0,1 kN/m²']])}
  <div class="card"><h2>Combinação de ações (ELU normal)</h2><div class="grid"><label>Permanente g${ein('cg','5')}</label><label>Variável principal q1${ein('cq1','1,5')}</label><label>Variável secundária q2${ein('cq2','0')}</label><label>ψ0 da secundária${ein('cps','0,5')}</label></div><div id="cout" style="margin-top:8px"></div></div></div></div>`;
  estRedraw=()=>{const g=en('cg','5'),q1=en('cq1','1,5'),q2=en('cq2','0'),ps=en('cps','0,5');$('#cout').innerHTML=`<div class="kpis">${kp('ELU: 1,4·g + 1,4·(q1 + ψ0·q2)',fmt(1.4*g+1.4*(q1+ps*q2),2))}${kp('Serviço (quase permanente): g + 0,3·q1',fmt(g+.3*q1,2))}${kp('Característica: g + q1 + q2',fmt(g+q1+q2,2))}</div>`};estRedraw();
}
