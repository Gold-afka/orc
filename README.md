# OrçaObra

App de orçamentos de obras em uma única página (HTML + JavaScript puro, sem servidor).

- **Site:** o arquivo `index.html` é o app completo, publicado pelo GitHub Pages.
- **Código-fonte:** `style.css` e os arquivos `.js`. Depois de editar, rode `python3 build.py` para gerar o `index.html` de novo.
- **Clientes:** a aba Clientes guarda todos os orçamentos de cada cliente (abrir, alterar, duplicar, arquivar, excluir para a lixeira e restaurar), com versões salvas e controle de alterações (quem, quando e o quê).
- **Dados:** ficam só no navegador de quem usa (IndexedDB). Use "Baixar backup" na aba "SINAPI e backup".
- **IA de Obra:** no link do claude.ai, usa a conta do Claude de quem abre. No GitHub Pages, usa uma chave da API da Anthropic que a pessoa cadastra no próprio app (fica só no navegador dela; cada uso é cobrado na conta da API). O código está em `apikey.js`, e o SDK oficial vem em `anthropic-sdk.js`, carregado só quando a IA é usada.

Veja `LEIAME-CONTINUAR.md` para as notas técnicas.

## OAP Orça

A pasta `oap-orca/` é outro app (SaaS com login e assinatura, em Next.js). Ela não faz parte do OrçaObra nem do site do GitHub Pages. Veja `oap-orca/README.md`.
