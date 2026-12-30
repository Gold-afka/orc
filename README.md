# ConstruOrça

App de orçamentos de obras em uma única página (HTML + JavaScript puro, sem servidor).

- **Site:** o arquivo `index.html` é o app completo, publicado pelo GitHub Pages.
- **Código-fonte:** `style.css` e os arquivos `.js`. Depois de editar, rode `python3 build.py` para gerar o `index.html` de novo.
- **Celular:** o mesmo endereço funciona no computador e no celular (menu inferior e itens em cartões, em `mobile.js` e no fim do `style.css`). No celular, use "Adicionar à tela inicial" para abrir como aplicativo.
- **Clientes:** a aba Clientes guarda todos os orçamentos de cada cliente (abrir, alterar, duplicar, arquivar, excluir para a lixeira e restaurar), com versões salvas e controle de alterações (quem, quando e o quê).
- **Dados:** ficam só no navegador de quem usa (IndexedDB). Use "Baixar backup" na aba "SINAPI e backup".
- **IA de Obra:** funciona com a IA de preferência da pessoa (ChatGPT, Claude, Gemini ou outra): o app copia a pergunta com os dados do orçamento, abre a IA escolhida e pode guardar a resposta colada de volta. O botão "Redigir com IA" do Memorial funciona do mesmo jeito. Sem chave e sem custo no app. A opção "Responder aqui no app" responde dentro do app: no link do claude.ai, usa a conta do Claude de quem abre. No GitHub Pages, usa uma chave da API da Anthropic que a pessoa cadastra no próprio app (fica só no navegador dela; cada uso é cobrado na conta da API). O código está em `apikey.js`, e o SDK oficial vem em `anthropic-sdk.js`, carregado só quando a IA é usada.
- **Plataforma com login:** a pasta `plataforma/` tem o site com cadastro, assinatura e admin, com este app dentro. A versão de teste fica em `demo/` (gerada, não editar) e abre em https://gold-afka.github.io/orc/demo/.

Veja `LEIAME-CONTINUAR.md` para as notas técnicas.
