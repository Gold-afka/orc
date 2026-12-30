# Plataforma ConstruOrça

Site com cadastro, login, teste de 15 dias, assinatura e painel administrativo, com o aplicativo ConstruOrça (raiz deste repositório) dentro da área logada. Os dados do aplicativo ficam salvos na conta da pessoa.

Next.js 16, Tailwind 4, Supabase (PostgreSQL e Auth), Asaas, Resend e Vercel.

- **Versão de teste:** https://gold-afka.github.io/orc/demo/ roda inteira no navegador, com as mesmas telas e o mesmo banco. Login, pagamento e e-mail são simulados e nada sai do aparelho.
- **Versão definitiva:** precisa das contas abaixo.

## Colocar no ar

1. **Supabase.** Crie um projeto na região São Paulo. No SQL Editor, rode inteiros, nesta ordem, os arquivos de `supabase/migrations/`.
2. **Vercel.** Importe este repositório com **Root Directory = `plataforma`** e deixe ligada a opção de incluir arquivos de fora dessa pasta (o build copia o aplicativo da raiz). Preencha as variáveis de `.env.example`. Confira se o plano escolhido permite uso comercial.
3. **Endereço.** Em Authentication > URL Configuration do Supabase, ponha o domínio em Site URL e `https://SEU-DOMINIO/auth/confirm**` em Redirect URLs.
4. **Resend.** Verifique o domínio (SPF e DKIM), crie uma chave e configure o Resend como SMTP em Authentication > Emails do Supabase. Sem isso o Supabase não envia a confirmação de cadastro para quem não é da equipe do projeto.
5. **E-mails do Supabase.** Em Authentication > Emails, traduza os modelos e use estes links:
   - Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
   - Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
6. **Asaas.** Comece pelo sandbox. Crie um webhook para `https://SEU-DOMINIO/api/webhooks/asaas`, com o mesmo token de `ASAAS_WEBHOOK_TOKEN` e todos os eventos de cobranças e assinaturas.
7. **Administrador.** Crie sua conta pelo site e rode no SQL Editor: `update public.profiles set role = 'admin' where email = 'voce@exemplo.com';`
8. **Textos legais.** `/termos` e `/privacidade` são minutas. Revise com um advogado e inclua razão social, CNPJ e contato.

## Desenvolvimento

```
cp .env.example .env.local   # preencha com um projeto Supabase de teste
npm install
npm run dev
npm test                     # regras do banco e cálculos, sem precisar de Supabase
npm run typecheck
npm run demo                 # refaz a pasta ../demo; rode quando mudar telas ou migração
```

## Como funciona

- **Acesso.** `private.situacao()` é a única definição de quem está liberado. As políticas do banco usam essa função, então o bloqueio vale mesmo para quem chamar a API direto. Com o acesso vencido a pessoa ainda consulta o que tem, mas não cria, edita nem gera PDF.
- **Totais.** Só `salvar_orcamento()` grava orçamentos, e ela refaz todas as contas. `src/lib/calculo.ts` repete a conta para mostrar o total na tela.
- **Pagamentos.** Cada evento é gravado em `webhook_events` e aplicado uma vez. Confirmado e recebido são eventos do mesmo pagamento e somam prazo uma vez só: 30 dias no mensal, 365 no anual. Em meses de 31 dias a fatura do Asaas vence um dia depois do acesso, porque ele cobra por mês e o prazo é de 30 dias.
- **Aplicativo.** A página `/construorca` oferece `window.construorcaNuvem`, que o `ui.js` da raiz usa para ler e gravar em `app_dados`. Cada conta tem também uma cópia no aparelho. Se dois aparelhos alterarem ao mesmo tempo, o app pergunta qual versão manter. SINAPI e bases estaduais importadas ficam só no aparelho.
- **Treinamento.** Em `/admin/treinamento` o admin cola links do YouTube (não listados), escolhe o assunto e a ordem. A aba `/treinamento` aparece para quem tem degustação ou assinatura em dia. A lista de assuntos fica em `src/lib/treinamento.ts`.
- **Avisos.** A Vercel chama `/api/cron/avisos` às 9h de Brasília. Avisa a 5, 3 e 1 dia e no dia do vencimento.

## Diferenças em relação à especificação

- O usuário comum não consegue mudar o próprio papel, status ou marcar um preço como global. No script original isso era possível pela API.
- O gatilho que cria perfil e teste de 15 dias foi incluído; ele não estava no script.
- O logo da empresa fica na tabela `profiles` e o PDF é gerado na hora, então o Supabase Storage não é usado.
- A degustação é de 15 dias, como o usuário definiu em 30/12/2026 (a especificação dizia 30). Por isso a descrição do plano anual não cita mais "30 dias grátis".
- O plano Empresa aparece como "sob consulta": vários usuários na mesma empresa ainda não existe.
