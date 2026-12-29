r=lambda f:open(f,encoding='utf-8').read()
html='''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OrçaObra - Orçamentos de obras</title>
<style>
'''+r('style.css')+'''</style></head><body>
<header><h1>Orça<b>Obra</b></h1><nav><button data-tab="cli">Clientes</button><button data-tab="orc">Orçamento</button><button data-tab="calc">🧮 Calculadoras</button><button data-tab="diar">📒 Diário de obra</button><button data-tab="estr">🏗 Estrutural</button><button data-tab="proj">Importar projeto</button><button data-tab="memo">Memorial</button><button data-tab="emp">Minha empresa</button><button data-tab="bdi">BDI e Impostos</button><button data-tab="bases">Bases estaduais</button><button data-tab="serv">Serviços</button><button data-tab="base">SINAPI e backup</button></nav><button class="aibtn" data-act="ai">✨ IA de Obra</button><span id="saved"></span></header>
<main id="view">Carregando…</main><div id="totals"></div><div id="modal" role="dialog" aria-modal="true"></div><div id="toast" role="status"></div>
<script>
'''+r('core.js')+r('split.js')+r('catalog.js')+r('catalog2.js')+r('bases.js')+r('project.js')+r('ui.js')+r('ui3.js')+r('photo.js')+r('minhaia.js')+r('medir.js')+r('ui4.js')+r('clients.js')+r('proposal.js')+r('calcdata.js')+r('calc.js')+r('calcui.js')+r('calc2.js')+r('diario.js')+r('estrut.js')+r('apikey.js')+'''</script></body></html>
'''
open('index.html','w',encoding='utf-8').write(html)
