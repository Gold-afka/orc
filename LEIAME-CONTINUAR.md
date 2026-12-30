# ConstruOrça (antes OrçaObra) - passagem do projeto (29/11/2026)

## Instruções para o Claude que vai continuar
- Responder em português do Brasil.
- Aplicativo de orçamento de obras em um único HTML, JavaScript puro, publicado como artifact no claude.ai.
- NÃO reescrever do zero. Editar os arquivos-fonte e rodar `python3 build.py`, que gera o index.html.
  Ordem de montagem: style.css; core, split, catalog, catalog2, bases, project, ui, ui3, photo, minhaia, medir, ui4, cadidx, caderno, clients, proposal, calcdata, calc, calcui, calc2, diario, apikey, mobile (.js).
- Ao publicar, declarar as capacidades do artifact: {"downloads":{}, "sample":{"images":true}}
  (downloads de arquivos e IA com leitura de imagens). O contrato usado era 0.2.99.
  Publicar primeiro como privado.

## Restrições técnicas
- Não usar alert/confirm. Downloads passam por claude.use('downloads').
- PDF.js 4.10.38 é carregado do cdnjs para ler projetos.
- Armazenamento: IndexedDB "orcaobra", store "kv": chaves "state", "sinapi", "extlist" e "base:<id>".
- Manter a compatibilidade com dados e backups antigos (função migrate).

## O que o app já faz
- Orçamento tipo planilha, preço manual, serviços próprios, insumos e composições.
- Importação da SINAPI oficial; BDI pela fórmula do Acórdão TCU 2.622/2013; impostos.
- PDF com logo e dados da empresa e do cliente; botões de WhatsApp e Gmail; % por item.
- Colunas de material e mão de obra, visualização separada e planilhas XLSX.
- Leitura de arquivos de projeto, IA de Obra e memorial descritivo por ambiente.
- Aba "Bases estaduais": 33 cadastros e importador .xlsx/.csv/.zip.

## Pontos de atenção
- Preços do catálogo MODELO são estimativas, não preços oficiais.
- Preços oficiais não vêm embutidos: o usuário importa os arquivos dos órgãos.
- A leitura de projetos tem limites que variam por formato; conferir sempre os quantitativos e ler o código (project.js).
- O importador de bases foi testado só com planilhas fictícias, não com arquivos oficiais.
- O link publicado não foi testado manualmente.
- Várias bases estão sem link oficial conferido. CDHU e EMOP podem ter acesso pago (não confirmado).
- Não confirmado de forma independente o uso do SINAPI informado para BA, PE, PB, RN, PR e RS.
- Composições analíticas das bases estaduais não são importadas.
- Leitura de projetos e sugestões da IA usam só MODELO e serviços próprios.
- Bases estaduais e SINAPI não entram no backup.
- Os testes automáticos antigos não estão neste pacote.

## Fase 1 (01/12/2026): clientes, versões e controle de alterações (clients.js)
- S.clients (cadastro), S.versions[idOrç] (cópias JSON), S.audit[idOrç] (registro), S.trash (lixeira). Tudo entra no backup.
- Orçamento ganhou clientId, status (rasc/env/neg/apr/rec), archived, created, updated. migrateClients() cria os clientes a partir dos nomes nos orçamentos antigos.
- commit(prefixo) chama auditDiff(), que compara o estado anterior com o atual e registra as diferenças (agrupa alterações seguidas da mesma pessoa em até 2 min).
- Nome de quem usa: chave "user" no IndexedDB, só no navegador (não vai no backup).
- Ao marcar "Enviado ao cliente" o app salva uma versão automática.

## Leitura de projeto por fotos (09/12/2026, photo.js)
- Aba "Importar projeto" aceita JPG/JPEG, PNG, WebP, AVIF, GIF, HEIC/HEIF, RAW (CR2, CR3, NEF, ARW, DNG, ORF, RW2, RAF etc.), TIFF, BMP, PSD/PSB, AI, EPS e SVG/SVGZ (até 20 fotos, 200 MB cada).
- Conversão no navegador: HEIC/HEIF com heic2any (vendor/heic2any.min.js), TIFF com UTIF + pako (vendor/utif.js), RAW pela pré-visualização JPEG embutida, PSD pela imagem composta (ou miniatura), AI pela parte PDF (PDF.js), EPS pela pré-visualização TIFF/JPEG. EPS só PostScript não é desenhado (mostra como exportar).
- As bibliotecas da pasta vendor/ são carregadas sob demanda; fora do GitHub Pages o app tenta o CDN jsDelivr.
- A IA recebe a foto inteira e 4 recortes ampliados e devolve diagnóstico (elemento, materiais, cor, estado, patologias: fissura/trinca/rachadura/fenda etc.) e itens no mesmo formato da leitura de PDF (linesFromAI).
- Ao criar o orçamento, o diagnóstico vai para Observações (sai no PDF) e para o texto do ambiente no Memorial.
- Nova categoria MODELO "REC" (recuperação e manutenção de fachadas), preços estimativos.

## Calculadoras, Diário de obra e Estrutural (16/12/2026)
- Três botões novos no topo: 🧮 Calculadoras (tab "calc"), 📒 Diário de obra ("diar"), 🏗 Estrutural ("estr").
- calcdata.js: dados de referência editáveis. Custo do m² SINAPI/IBGE por UF (out/2026) gera o fator do estado; preços de materiais (MAT), serviços prontos, diárias e salários são médias nacionais estimadas (dez/2026) × fator da UF. CUB: valores conferidos para SP, MG, DF, BA (out/26), PR (set/26), PB (ago/26); demais UFs são estimativas marcadas na tela.
- calc.js: catálogo CALCS (38 calculadoras: {id,g,n,ic,loss,f:[campos],c(v,L)}). Campos len/area/vol têm seletor de unidade (m/cm/mm, m²/cm²/ha, m³/L) e aceitam contas. runCalc aplica a perda (5–15%, editável por calculadora), junta itens iguais e arredonda unidades de compra.
- calcui.js: tela, lista "Orçamento de material" (S.calc.list), lançamento no orçamento como itens AVULSO (100% material), Excel. migrateCalc() cria S.calc, S.diario e S.estr (entram no backup).
- calc2.js: conversor, custos por estado, serviço pronto, reforma/parcela (Price/SAC, Reforma Casa Brasil), mão de obra (encargos A+B+C+A×B, regimes não desonerado / transição 2026 INSS 10% + CPRB 2,7% / desonerado), diárias por UF, orçamento CUB (NBR 12721), ficha CNO, utilidades.
- diario.js: RDO por obra (clima, efetivo, serviços, materiais, ocorrências, visitas, até 6 fotos JPEG reduzidas), PDF próprio (miniPDF) e Excel.
- estrut.js: pré-dimensionamento (viga com diagramas V/M e flecha, flexão/cisalhamento NBR 6118, pilar por área de influência, laje maciça por Marcus, sapata, perfis metálicos, viga metálica, cargas NBR 6120). Avisos de que não substitui projeto com ART.

## Ler com a minha IA e medição na planta (29/12/2026, minhaia.js e medir.js)
- As duas funções valem para PDF e para imagens de planta, sem chave de API e sem servidor.
- minhaia.js: botão "Ler com a minha IA" copia um pedido pronto (EXT_PROMPT, com a lista de serviços), a pessoa anexa a planta na IA que já usa e cola a resposta. parseAIReply aceita texto em volta, vírgula decimal, vírgula sobrando e resposta cortada. Unidade diferente da do serviço deixa o item desmarcado. As linhas entram por linesFromAI com l.ext=true.
- medir.js: escala por página (cota conhecida ou 1:N), comprimento, área e contagem. Pontos em unidades da página em proj.med; cópia no IndexedDB "med:<arquivo>" (não entra no backup). applyMed() gera as linhas (l.med = chave) com suggestFor e preserva o serviço e o fator escolhidos. Paredes não descontam portas e janelas.

## Novo nome, celular e fim da aba Estrutural (29/12/2026)
- Nome na tela: ConstruOrça. NÃO renomear os identificadores internos: IndexedDB "orcaobra", localStorage "orcaobra.apikey" e app:"orcaobra" nos backups. Trocar qualquer um faz sumir os dados salvos ou recusar backups antigos.
- A aba Estrutural saiu (estrut.js apagado, está no histórico do git). S.estr continua nos dados e backups, sem uso.
- mobile.js + @media(max-width:760px) no style.css: menu inferior com "Mais", total recolhível, planilha/clientes/serviços/bases/revisão em cartões (data-l = nome da coluna). Coluna nova na planilha: conferir o cartão no celular.
- manifest.webmanifest e icons/ permitem "Adicionar à tela inicial". Não há service worker (precisa de internet para abrir).

## Cadernos Técnicos SINAPI (29/12/2026, caderno.js e cadidx.js)
- Cartão na aba "SINAPI e backup" com os 172 cadernos; botão 📘 nos serviços SINAPI do orçamento, da aba Serviços e da composição abre o PDF oficial na página do serviço (#page=N; no celular o leitor pode ignorar).
- cadidx.js é GERADO por tools/cadernos.py (código -> caderno e página, 10.216 composições). Rodar de novo quando a CAIXA atualizar os cadernos, senão a página pode ficar deslocada.
- O texto dos cadernos NÃO é copiado: os termos de uso do site da CAIXA reservam os direitos. Só índice e link.
- Código fora do índice usa o "Grupo" da planilha SINAPI (cat) como nome do caderno. "Paramétricas para canteiro de obras" não tinha PDF no site em 29/12/2026 e leva à página de downloads.

## Logo (29/12/2026)
- Original enviado pelo usuário: icons/logo-original.png (363x282). `python3 tools/logo.py` gera o logo do cabeçalho, o da abertura e os ícones; depois rode build.py, que embute os dois primeiros no index.html.
- O logo do app não entra nos PDFs: eles usam o logotipo cadastrado em "Minha empresa".

## IA de Obra com a IA de preferência (29/12/2026, minhaia.js e aiModal em ui3.js)
- O botão "IA de Obra" abre em "Usar a minha IA" (no claude.ai abre em "Responder aqui no app"): copia AI_RULES + budgetContext() + pergunta, abre a IA escolhida (AI_SITES) e aceita a resposta colada, que entra em `chat`. "Responder aqui no app" é o modo antigo, com chave da API ou conta do Claude.
- Modo e IA escolhida ficam no localStorage (orcaobra.ia.modo e orcaobra.ia.site). Nada vai na URL: o orçamento só passa pela área de transferência.
- Memorial ("Redigir com IA", memoDialog em minhaia.js; 30/12/2026): mesma escolha de modo e de IA. O pedido (memoPrompt) leva obra, cliente, endereço, ambientes e serviços, sem preços; a resposta colada é JSON, lida por parseMemoReply e gravada por applyMemoText (casa por id e, na falta, por nome único). Peças comuns das duas telas: aiModeBar, extSitesHtml, extActsHtml, extBind.
- Só a análise automática de projeto ainda exige chave da API ou conta do Claude ("Ler com a minha IA" é a alternativa sem chave).

## Conta na nuvem e plataforma (29/12/2026, começo do ui.js e pasta plataforma/)
- Dentro da plataforma o app roda em um iframe e acha parent.construorcaNuvem ({conta, nome, ler, gravar}). Aí o "state" vai para a conta e o IndexedDB passa a ser "orcaobra:<conta>". Fora dela NUVEM é null e nada muda.
- Gravação com número de versão: se outro aparelho gravou antes, o app pergunta qual versão manter.
- Depois de mudar telas ou a migração da plataforma, rode `npm run demo` em plataforma/ para refazer a pasta demo/.
