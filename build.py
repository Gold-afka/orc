import base64
r=lambda f:open(f,encoding='utf-8').read()
img=lambda f:'data:image/png;base64,'+base64.b64encode(open(f,'rb').read()).decode()  # embutida: a página funciona como arquivo único
html='''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>ConstruOrça - Orçamentos de obras</title><meta name="theme-color" content="#17324f"><meta name="description" content="ConstruOrça: orçamentos de obras no computador e no celular"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" type="image/png" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/icon-180.png"><meta name="apple-mobile-web-app-title" content="ConstruOrça">
<style>
'''+r('style.css')+'''</style></head><body>
<header><h1><img src="'''+img('icons/logo-topo.png')+'''" alt="ConstruOrça"></h1><nav><button data-tab="cli" class="m1"><i>👥</i><span>Clientes</span></button><button data-tab="orc" class="m1"><i>📝</i><span>Orçamento</span></button><button data-tab="calc" class="m1"><i>🧮</i><span><span class="e">🧮 </span>Calculadoras</span></button><button data-tab="diar"><i>📒</i><span><span class="e">📒 </span>Diário de obra</span></button><button data-tab="proj" class="m1"><i>📐</i><span>Importar projeto</span></button><button data-tab="memo"><i>📄</i><span>Memorial</span></button><button data-tab="emp"><i>🏢</i><span>Minha empresa</span></button><button data-tab="bdi"><i>💲</i><span>BDI e Impostos</span></button><button data-tab="bases"><i>🗺</i><span>Bases estaduais</span></button><button data-tab="serv"><i>🔎</i><span>Serviços</span></button><button data-tab="base"><i>💾</i><span>SINAPI e backup</span></button><button id="navmore" aria-expanded="false"><i>☰</i><span>Mais</span></button></nav><button class="aibtn" data-act="ai">✨ IA de Obra</button><span id="saved"></span></header>
<main id="view"><div class="splash"><img src="'''+img('icons/logo.png')+'''" alt="ConstruOrça, app de orçamentos para obras"><p>Carregando…</p></div></main><div id="totals"></div><div id="modal" role="dialog" aria-modal="true"></div><div id="toast" role="status"></div>
<script>
'''+r('core.js')+r('split.js')+r('catalog.js')+r('catalog2.js')+r('bases.js')+r('project.js')+r('ui.js')+r('ui3.js')+r('photo.js')+r('minhaia.js')+r('medir.js')+r('ui4.js')+r('cadidx.js')+r('caderno.js')+r('clients.js')+r('proposal.js')+r('calcdata.js')+r('calc.js')+r('calcui.js')+r('calc2.js')+r('diario.js')+r('apikey.js')+r('mobile.js')+'''</script></body></html>
'''
open('index.html','w',encoding='utf-8').write(html)
