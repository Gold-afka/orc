/* ===== CELULAR: menu inferior, tabelas em cartões e barra de total =====
   Só muda a apresentação (regras em style.css, @media max-width:760px); os dados e os cálculos são os mesmos. */
const isPhone=()=>window.matchMedia('(max-width:760px)').matches;
/* cada célula recebe o nome da coluna (data-l), usado como rótulo quando a tabela vira cartão */
function labelTables(){
  document.querySelectorAll('#view .tw>table').forEach(t=>{
    const head=t.tHead&&t.tHead.rows[0];if(!head||!(t.id==='sheet'||t.classList.contains('review')||t.closest('#clibody,#list')||t.classList.contains('bases')))return;
    t.classList.add('cards');const names=[...head.cells].map(c=>c.textContent.trim());
    for(const tr of t.tBodies[0].rows){let i=0;for(const td of tr.cells){if(td.dataset.l===undefined)td.dataset.l=names[i]||'';i+=td.colSpan}}
  });
  $('#navmore').classList.toggle('on',!document.querySelector('nav .m1.on')); /* aba aberta está dentro do "Mais" */
  if(!isPhone())return;
  document.querySelectorAll('#sheet [data-f=qty],#sheet [data-f=cost],#sheet [data-f=mou],#sheet [data-f=mau]').forEach(i=>i.inputMode='decimal');
  /* descrição em duas linhas, para ler o serviço inteiro */
  document.querySelectorAll('#sheet input[data-f=desc]').forEach(i=>{const t=document.createElement('textarea');Object.assign(t.dataset,i.dataset);t.value=i.value;t.rows=2;t.setAttribute('aria-label','Descrição do serviço');t.oninput=()=>{if(/[\r\n]/.test(t.value))t.value=t.value.replace(/[\r\n]+/g,' ')};i.replaceWith(t)});
}
new MutationObserver(labelTables).observe($('#view'),{childList:true,subtree:true});
const navOpen=v=>{const n=$('nav'),b=$('#navmore');n.classList.toggle('open',v);b.setAttribute('aria-expanded',n.classList.contains('open'))};
document.addEventListener('click',e=>{
  if(e.target.closest('#navmore'))return navOpen();
  if(e.target.closest('nav [data-tab]')){if(isPhone())window.scrollTo(0,0)}
  navOpen(false);
  const m=e.target.closest('[data-more]');if(m){const b=m.closest('.bar'),on=b.classList.toggle('open');m.textContent=on?'Menos opções':'Mais opções';m.setAttribute('aria-expanded',on)}
  if(e.target.closest('#totals'))$('#totals').classList.toggle('open');
});
