/* ===== IA fora do claude.ai (ex.: GitHub Pages): chave própria da API da Anthropic =====
   A chave fica só no navegador de quem a cadastrou (localStorage). O SDK oficial é carregado
   sob demanda do arquivo anthropic-sdk.js, publicado ao lado do index.html. */
const API_MODEL='claude-opus-5-5',KEY_STORE='orcaobra.apikey';
const apiKey=()=>{try{return localStorage.getItem(KEY_STORE)||''}catch(_){return ''}};
function setApiKey(k){try{if(k)localStorage.setItem(KEY_STORE,k);else localStorage.removeItem(KEY_STORE);return true}catch(_){return false}}
let sdkP=null;
function loadSdk(){
  if(window.Anthropic)return Promise.resolve(window.Anthropic);
  return sdkP||(sdkP=new Promise((ok,no)=>{const s=document.createElement('script');s.src='anthropic-sdk.js';
    s.onload=()=>window.Anthropic?ok(window.Anthropic):no(new Error('sdk'));s.onerror=()=>{sdkP=null;s.remove();no(new Error('sdk'))};document.head.appendChild(s)}));
}
const blobB64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(b)});
function apiErr(A,e){
  if(e&&e.code&&!(A&&e instanceof A.APIError))return e;
  if(e instanceof A.APIUserAbortError)return {code:'cancelled'};
  if(e instanceof A.AuthenticationError)return {code:'bad_key'};
  if(e instanceof A.PermissionDeniedError)return {code:'key_denied'};
  if(e instanceof A.RateLimitError)return {code:'rate_limited'};
  if(e instanceof A.BadRequestError){const m=String(e.message||'');return {code:/credit|billing/i.test(m)?'no_credit':/too long|too large|exceed/i.test(m)?'prompt_too_large':'invalid_request'}}
  if(e instanceof A.APIConnectionError)return {code:'offline'};
  return {code:'upstream_error'};
}
/* mesmo formato da IA do claude.ai: sample(entrada, opções), sample.json(...), sample.limits() */
function apiSample(){
  if(window.claude)return null;
  const key=apiKey();if(!key)return null;
  const run=async(input,o={})=>{
    let A;try{A=await loadSdk()}catch(_){throw {code:'sdk_missing'}}
    const client=new A({apiKey:key,dangerouslyAllowBrowser:true,maxRetries:2});
    const msgs=[];
    for(const m of typeof input==='string'?[{role:'user',content:input}]:input){
      const last=msgs[msgs.length-1];
      if(last&&last.role===m.role)last.content+='\n\n'+m.content;else msgs.push({role:m.role,content:m.content});
    }
    const imgs=o.images?(o.images instanceof Blob?[o.images]:[...o.images]):[];
    if(imgs.length){
      const u=msgs[msgs.length-1],blocks=[];
      for(const b of imgs)blocks.push({type:'image',source:{type:'base64',media_type:b.type||'image/jpeg',data:await blobB64(b)}});
      blocks.push({type:'text',text:u.content});u.content=blocks;
    }
    try{
      const stream=client.beta.messages.stream({model:API_MODEL,max_tokens:64000,
        betas:['server-side-fallback-2026-07-01'],fallbacks:'default',
        output_config:{effort:o.modelTier==='complex'?'high':'medium'},messages:msgs},{signal:o.signal});
      let text='';
      stream.on('text',d=>{text+=d;if(o.onText)o.onText({text,delta:d})});
      const msg=await stream.finalMessage();
      if(msg.stop_reason==='refusal')throw {code:'refused',text};
      return {text:msg.content.filter(b=>b.type==='text').map(b=>b.text).join(''),truncated:msg.stop_reason==='max_tokens'};
    }catch(e){throw apiErr(A,e)}
  };
  run.json=async(input,o={})=>{
    const r=await run(input,o),t=r.text.trim(),f=/```(?:json)?\s*([\s\S]*?)```/.exec(t),s=f?f[1]:t;
    const i=s.search(/[{[]/),j=Math.max(s.lastIndexOf('}'),s.lastIndexOf(']'));
    try{if(i<0||j<i)throw 0;return JSON.parse(s.slice(i,j+1))}catch(_){throw {code:'invalid_json',text:r.text}}
  };
  run.limits=async()=>({maxPromptBytes:262144,images:{maxCount:5}});
  return run;
}
function keyBox(){
  if(window.claude)return '';
  const k=apiKey();
  return `<div class="card" data-keybox><b>Chave da API da Anthropic</b> ${k?`<span class="ok">✓ cadastrada (termina em ${esc(k.slice(-4))})</span>`:'<span class="mut">não cadastrada</span>'}
  <p class="mut">Neste site, a IA usa uma chave sua, criada em console.anthropic.com. Ela fica salva só neste navegador, e cada análise é cobrada na sua conta da API. Não cadastre em computador compartilhado.</p>
  <div class="bar"><input data-akey type="password" autocomplete="off" placeholder="sk-ant-..." style="flex:1 1 220px" aria-label="Chave da API"><button class="btn pri" data-key="save">Salvar chave</button>${k?'<button class="btn" data-key="del">Remover chave</button>':''}</div></div>`;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-key]');if(!t)return;const box=t.closest('[data-keybox]');if(!box)return;
  if(t.dataset.key==='save'){
    const v=$('[data-akey]',box).value.trim();
    if(!/^sk-ant-[\w-]{20,}$/.test(v))return toast('Cole a chave completa, que começa com sk-ant-.');
    if(!setApiKey(v))return toast('Este navegador não permitiu salvar a chave.');
    toast('Chave salva neste navegador.');
  }else{setApiKey('');toast('Chave removida deste navegador.')}
  box.outerHTML=keyBox();
});
