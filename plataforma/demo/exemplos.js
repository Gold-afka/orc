// Contas e dados fictícios. As senhas não ficam aqui: só o resumo (PBKDF2), que não permite descobri-las.
export const CONTAS = { usuario: 'teste@construorca.com.br', admin: 'admin@construorca.com.br' }
const RESUMOS = {
  usuario: '5b5caa87f273ec398a7084bc21010ec6:d600f5427e1d1d14f4b07eec1376fba00f72c191f99e93b0bc3d2661e6e8aff4',
  admin: 'daae622f918960cecab843a549603b57:03935d0bc1cd1b3d07283a527395f0b0a9afa8b66db052ec94b7ce6b84156344',
}

export async function exemplos(tx) {
  const conta = async (nome, email, tipo, senha = null) => (await tx.query(
    `insert into auth.users (email, raw_user_meta_data, email_confirmed_at, senha) values ($1, $2, now(), $3) returning id`,
    [email, JSON.stringify({ nome, tipo, telefone: '(11) 90000-0000', aceite_termos: 'true' }), senha])).rows[0].id
  const eu = await conta('Usuário de Teste', CONTAS.usuario, 'engenheiro', RESUMOS.usuario)
  const adm = await conta('Administrador', CONTAS.admin, 'construtor', RESUMOS.admin)
  await tx.query(`update profiles set role = 'admin' where id = $1`, [adm])
  await tx.query(`update profiles set empresa = 'Empresa Exemplo (fictícia)' where id = $1`, [eu])

  const outros = [['Bruno Alves', 'bruno', 'arquiteto', 'anual', 210], ['Construtora Horizonte', 'horizonte', 'construtor', 'mensal', 6], ['Diego Reis', 'diego', 'empreiteiro', null, 2], ['Elisa Moura', 'elisa', 'engenheiro', 'mensal', -9]]
  for (const [nome, e, tipo, plano, dias] of outros) {
    const id = await conta(nome + ' (exemplo)', e + '@exemplo.com.br', tipo)
    await tx.query(`update subscriptions set vencimento = now() + make_interval(days => $2) where user_id = $1`, [id, dias])
    if (!plano) continue
    await tx.query(`update subscriptions set status = 'active', plan_id = (select id from plans where slug = $2) where user_id = $1`, [id, plano])
    await tx.query(`insert into payments (user_id, asaas_payment_id, valor, metodo, status, data_pagamento, vencimento) values ($1, $2, $3, 'PIX', 'received', now() - interval '3 days', current_date)`,
      [id, 'pay_exemplo_' + e, plano === 'anual' ? 497 : 49.9])
  }

  await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [eu])
  const clientes = []
  for (const [n, end] of [['Carlos Lima (exemplo)', 'Rua das Flores, 100, São Paulo'], ['Condomínio Jardim Sul (exemplo)', 'Av. Central, 2500, São Paulo']])
    clientes.push((await tx.query(`insert into clients (nome, telefone, endereco) values ($1, '(11) 90000-0001', $2) returning *`, [n, end])).rows[0])
  for (const [d, u, p] of [['Alvenaria de bloco cerâmico 14 cm', 'm²', 89.9], ['Reboco interno', 'm²', 38.5], ['Contrapiso 4 cm', 'm²', 46], ['Piso cerâmico assentado', 'm²', 92], ['Pintura acrílica, duas demãos', 'm²', 28], ['Ponto elétrico', 'pt', 165], ['Ponto hidráulico', 'pt', 210]])
    await tx.query(`insert into price_table (descricao, unidade, preco) values ($1, $2, $3)`, [d, u, p])
  const orc = (titulo, c, status, itens) => tx.query(`select salvar_orcamento(null, $1)`, [JSON.stringify({
    titulo, client_id: c.id, cliente_nome: c.nome, cliente_telefone: c.telefone, endereco: c.endereco, data_emissao: new Date().toLocaleDateString('en-CA'), status,
    bdi_percentual: 20, imposto_percentual: 10, observacoes: 'Prazo: 20 dias. Validade da proposta: 15 dias.',
    itens: itens.map(([descricao, unidade, quantidade, valor_unitario]) => ({ descricao, unidade, quantidade, valor_unitario })) })])
  await orc('Muro e portão da garagem', clientes[1], 'enviado', [['Alvenaria de bloco cerâmico 14 cm', 'm²', 48, 89.9], ['Reboco interno', 'm²', 96, 38.5]])
  await orc('Reforma da cozinha', clientes[0], 'aprovado', [['Demolição de revestimento', 'm²', 32, 24], ['Reboco interno', 'm²', 32, 38.5], ['Piso cerâmico assentado', 'm²', 14.5, 92], ['Ponto hidráulico', 'pt', 4, 210], ['Mão de obra de pintura', 'vb', 1, 1850]])
}
