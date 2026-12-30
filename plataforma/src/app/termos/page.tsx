import { TextoLegal } from '@/components/texto-legal'
export const metadata = { title: 'Termos de Uso' }
// Minuta: revisar com um advogado e incluir razão social e CNPJ antes do lançamento.
export default () => <TextoLegal titulo="Termos de Uso" secoes={[
  ['O serviço', 'O ConstruOrça é uma plataforma online para criar orçamentos de obras, cadastrar clientes e preços e gerar propostas em PDF.'],
  ['Sua conta', 'A conta é individual. Você é responsável por manter a senha em segredo e pelos dados que cadastra, inclusive os dos seus clientes.'],
  ['Degustação grátis', 'A degustação dura 15 dias a partir da confirmação do e-mail, com acesso completo e sem cobrança automática. Depois desse prazo, a pessoa ou empresa precisa comprar um plano para continuar usando o ConstruOrça.'],
  ['Assinatura e pagamento', 'Os planos são mensais ou anuais, pagos antecipadamente pelo Asaas. O acesso é liberado quando o pagamento é confirmado e vale até a data mostrada em Minha assinatura.'],
  ['Vencimento', 'Sem pagamento até o vencimento, o acesso é bloqueado. Seus dados continuam salvos e voltam a ficar disponíveis quando você renovar.'],
  ['Cancelamento', 'Você pode cancelar a qualquer momento em Minha assinatura. O acesso continua até o fim do período já pago. Em contratações pela internet, o consumidor pode desistir em até 7 dias, conforme o Código de Defesa do Consumidor.'],
  ['Responsabilidade técnica', 'Os cálculos usam os valores, percentuais e quantidades que você informa. A conferência do orçamento e a responsabilidade técnica pela obra são do profissional.'],
  ['Uso indevido', 'Contas usadas para fraude ou para tentar acessar dados de outras pessoas podem ser suspensas.'],
]} />
