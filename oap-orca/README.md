# OAP Orça

SaaS de orçamento de obras: login, teste de 7 dias, orçamentos com BDI e impostos, PDF, clientes, banco de preços, assinatura pelo Asaas, avisos e painel administrativo.

É um app separado do OrçaObra (raiz deste repositório). Nada desta pasta entra no `index.html` publicado pelo GitHub Pages.

Next.js 16, Tailwind 4, Supabase (PostgreSQL e Auth), Asaas, Resend e Vercel.

## Colocar no ar

1. **Supabase.** Crie um projeto na região São Paulo. No SQL Editor, rode `supabase/migrations/20261228000001_inicial.sql` inteiro. O plano grátis não faz backup e pausa o projeto após uma semana sem uso, então use o Pro no lançamento.
2. **Resend.** Verifique o domínio, crie uma chave e configure o Resend como SMTP em Authentication > Emails do Supabase. Sem isso o Supabase não envia a confirmação de cadastro para quem não é da equipe do projeto.
3. **Vercel.** Importe este repositório com **Root Directory = `oap-orca`** e preencha as variáveis de `.env.example`. Confira se o plano escolhido permite uso comercial.
4. **Endereço.** Em Authentication > URL Configuration do Supabase, ponha o domínio em Site URL e `https://SEU-DOMINIO/auth/confirm**` em Redirect URLs.
5. **E-mails do Supabase.** Em Authentication > Emails, traduza os modelos e use estes links, que funcionam mesmo se a pessoa abrir o e-mail em outro aparelho:
   - Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
   - Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
6. **Asaas.** Comece pelo sandbox. Crie um webhook para `https://SEU-DOMINIO/api/webhooks/asaas`, com o mesmo token de `ASAAS_WEBHOOK_TOKEN` e todos os eventos de cobranças e assinaturas. Faça uma assinatura de teste antes de trocar para a chave de produção.
7. **Administrador.** Crie sua conta pelo site e rode no SQL Editor: `update public.users set papel = 'admin' where email = 'voce@exemplo.com';`
8. **Textos legais.** `/termos` e `/privacidade` são minutas. Revise com um advogado e inclua razão social, CNPJ e contato.

Preços e descrições dos planos ficam na tabela `plans`. Mudar o preço vale para novas assinaturas; as existentes mantêm o valor contratado.

## Desenvolvimento

```
cp .env.example .env.local   # preencha com um projeto Supabase de teste
npm install
npm run dev
npm test                     # regras do banco e cálculos, sem precisar de Supabase
npm run typecheck
```

## Como funciona

- **Acesso.** `private.situacao()` é a única definição de quem está liberado: conta ativa, e-mail confirmado e `subscriptions.vencimento` no futuro. As políticas do banco usam essa função, então o bloqueio vale mesmo para quem chamar a API direto. Nada é apagado no vencimento.
- **Totais.** Só a função `salvar_orcamento` grava orçamentos, e ela recalcula tudo. `src/lib/calculo.ts` repete a conta apenas para mostrar o total na tela.
- **Pagamentos.** O webhook grava a cobrança e refaz o vencimento a partir de todos os pagamentos da assinatura. Eventos repetidos ou fora de ordem não mudam o resultado, e um estorno retira o período que o pagamento deu. A primeira fatura vence no fim do acesso atual, para quem assina antes não perder dias.
- **Avisos.** A Vercel chama `/api/cron/avisos` uma vez por dia, às 8h de Brasília. Os avisos aparecem no app e saem por e-mail se o Resend estiver configurado.
- **Status `pending`.** Além dos cinco do documento, marca a assinatura criada e ainda não paga.
- **`users`.** A senha criptografada fica em `auth.users`, do Supabase, e não na tabela `public.users`.

Ao criar novas tabelas ou funções, revogue o acesso padrão e ative RLS, como no fim da migração inicial.

## Ainda não existe

Vários usuários por empresa (plano Empresa), logo do usuário no PDF e exclusão de conta pelo próprio usuário.
