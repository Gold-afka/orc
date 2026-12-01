# OrçaObra

App de orçamentos de obras em uma única página (HTML + JavaScript puro, sem servidor).

- **Site:** o arquivo `index.html` é o app completo, publicado pelo GitHub Pages.
- **Código-fonte:** `style.css` e os arquivos `.js`. Depois de editar, rode `python3 build.py` para gerar o `index.html` de novo.
- **Clientes:** a aba Clientes guarda todos os orçamentos de cada cliente (abrir, alterar, duplicar, arquivar, excluir para a lixeira e restaurar), com versões salvas e controle de alterações (quem, quando e o quê).
- **Dados:** ficam só no navegador de quem usa (IndexedDB). Use "Baixar backup" na aba "SINAPI e backup".
- **IA de Obra:** funciona só quando o app é aberto pelo link do claude.ai. No GitHub Pages, o restante do app funciona normalmente.

Veja `LEIAME-CONTINUAR.md` para as notas técnicas.
