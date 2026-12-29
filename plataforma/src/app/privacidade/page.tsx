import { TextoLegal } from '@/components/texto-legal'
export const metadata = { title: 'Política de Privacidade' }
// Minuta: revisar com um advogado e indicar o controlador e o encarregado (LGPD) antes do lançamento.
export default () => <TextoLegal titulo="Política de Privacidade" secoes={[
  ['Dados que guardamos', 'Nome, e-mail, WhatsApp, tipo profissional, CPF ou CNPJ de quem assina, orçamentos, clientes, preços, diário de obra e fotos que você cadastra, logo da empresa e o histórico de pagamentos.'],
  ['Para que usamos', 'Para dar acesso à sua conta, gerar seus orçamentos, cobrar a assinatura e enviar avisos sobre ela.'],
  ['Com quem compartilhamos', 'Só com os fornecedores que fazem o serviço funcionar: Supabase (banco de dados e login), Vercel (hospedagem), Asaas (pagamentos) e Resend (e-mails). Não vendemos dados.'],
  ['Dados dos seus clientes', 'Os dados dos clientes que você cadastra são usados apenas para montar os seus orçamentos. Outros usuários não têm acesso a eles.'],
  ['Link do orçamento', 'Quando você cria um link para o cliente, quem tiver esse link consegue ver o PDF. Você pode desativar o link quando quiser.'],
  ['Segurança', 'A conexão é criptografada, as senhas são guardadas de forma criptografada e cada usuário só acessa os próprios dados.'],
  ['Dados de pagamento', 'Os dados de cartão são informados diretamente ao Asaas. Nós não recebemos nem guardamos o número do cartão.'],
  ['Seus direitos', 'Você pode pedir acesso, correção, cópia ou exclusão dos seus dados, conforme a LGPD, pelo contato indicado no rodapé.'],
]} />
