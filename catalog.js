/* Catálogo MODELO: descrições genéricas e preços ESTIMATIVOS (custo sem BDI). Não é SINAPI. */
const SEED=`PRE|Serviços preliminares
Limpeza manual do terreno|m2|6.50
Tapume em chapa compensada, h = 2,20 m|m|165
Barracão de obra em madeira|m2|520
Placa de obra em chapa galvanizada|m2|380
Locação da obra com gabarito de madeira|m|68
Ligação provisória de água e energia|un|1450
Mobilização e desmobilização|vb|2500
DEM|Demolições e retiradas
Demolição de alvenaria sem reaproveitamento|m3|95
Demolição de concreto armado|m3|520
Demolição de piso cerâmico com contrapiso|m2|28
Retirada de revestimento cerâmico de parede|m2|24
Retirada de telhas|m2|14
Retirada de portas e janelas|un|38
Carga manual e transporte de entulho em caçamba|m3|135
TER|Movimento de terra
Escavação manual de valas|m3|88
Escavação mecanizada de valas|m3|18
Reaterro manual apiloado|m3|52
Aterro compactado com material de empréstimo|m3|96
Regularização e compactação de fundo de vala|m2|9
Transporte de material excedente (bota-fora)|m3|58
FUN|Fundações
Estaca broca de concreto, diâmetro 25 cm|m|85
Estaca escavada mecanicamente, diâmetro 30 cm|m|98
Lastro de concreto magro, e = 5 cm|m2|42
Fôrma de madeira para fundações|m2|95
Armadura de aço CA-50 para fundações|kg|13.80
Concreto fck 25 MPa para fundações, lançado|m3|690
Impermeabilização de baldrame com emulsão asfáltica|m2|32
EST|Estrutura
Fôrma de pilares, vigas e lajes em compensado|m2|135
Armadura de aço CA-50, corte, dobra e montagem|kg|14.20
Armadura de aço CA-60, corte, dobra e montagem|kg|15.10
Concreto fck 25 MPa bombeado para estrutura|m3|720
Concreto fck 30 MPa bombeado para estrutura|m3|760
Laje pré-moldada treliçada com capa, completa|m2|175
Verga e contraverga de concreto|m|48
Estrutura metálica para cobertura ou mezanino|kg|28
ALV|Alvenaria e vedações
Alvenaria de bloco cerâmico 9 cm|m2|78
Alvenaria de bloco cerâmico 14 cm|m2|96
Alvenaria de bloco de concreto 14 cm|m2|105
Alvenaria de tijolo maciço aparente|m2|190
Divisória em drywall, simples, com montantes|m2|145
Encunhamento de alvenaria|m|18
COB|Cobertura
Estrutura de madeira para telhado|m2|135
Telhamento com telha cerâmica|m2|88
Telhamento com telha de fibrocimento 6 mm|m2|62
Telhamento com telha metálica trapezoidal|m2|92
Telhamento com telha termoacústica|m2|175
Cumeeira para telhado|m|46
Calha em chapa galvanizada|m|85
Rufo em chapa galvanizada|m|58
IMP|Impermeabilização
Manta asfáltica 4 mm, aplicada a maçarico|m2|112
Argamassa polimérica para áreas molhadas|m2|48
Membrana acrílica para lajes expostas|m2|66
Proteção mecânica com argamassa|m2|45
REV|Revestimentos de paredes e tetos
Chapisco de parede com argamassa|m2|7.80
Emboço de parede com argamassa|m2|38
Reboco paulista (massa única)|m2|44
Gesso liso desempenado em parede|m2|29
Revestimento cerâmico de parede com argamassa colante|m2|98
Revestimento em porcelanato de parede|m2|155
Forro de gesso em placas|m2|72
Forro de drywall estruturado|m2|105
Forro de PVC|m2|78
PIS|Pisos, rodapés e soleiras
Contrapiso em argamassa, e = 4 cm|m2|52
Piso de concreto desempenado, e = 7 cm|m2|88
Piso cerâmico com argamassa colante e rejunte|m2|92
Piso em porcelanato com argamassa e rejunte|m2|148
Piso vinílico em réguas|m2|135
Piso laminado de madeira|m2|118
Rodapé cerâmico, h = 7 cm|m|24
Soleira em granito|m|135
Piso intertravado de concreto, e = 6 cm|m2|96
ESQ|Esquadrias, vidros e ferragens
Porta de madeira completa 0,80 x 2,10 m|un|820
Porta de alumínio de abrir|m2|690
Porta de vidro temperado 10 mm|m2|620
Janela de alumínio de correr com vidro|m2|640
Portão metálico em chapa|m2|580
Grade de ferro de proteção|m2|340
Corrimão metálico em tubo|m|220
Vidro comum 4 mm instalado|m2|195
Bancada em granito|m2|720
PIN|Pintura
Selador acrílico em paredes|m2|5.20
Emassamento de parede com massa PVA, 2 demãos|m2|18
Emassamento com massa acrílica, 2 demãos|m2|23
Pintura látex PVA, 2 demãos|m2|17
Pintura látex acrílica, 2 demãos|m2|21
Textura acrílica em fachada|m2|36
Pintura esmalte em esquadrias de madeira|m2|34
Pintura esmalte em superfície metálica com fundo|m2|42
Verniz em madeira|m2|31
Pintura de piso com tinta acrílica|m2|24
REC|Recuperação e manutenção de fachadas e estruturas
Lavagem de fachada com hidrojateamento|m2|9
Tratamento de fissuras com selante acrílico e pintura elástica|m|38
Tratamento de trincas com abertura em V, tela de poliéster e argamassa|m|62
Recuperação de rachadura em alvenaria com grampeamento (costura)|m|145
Remoção de reboco solto e recomposição com chapisco e reboco|m2|78
Recuperação de concreto com tratamento de armadura exposta|m2|420
Raspagem e lixamento de pintura solta|m2|11
Tratamento de mofo e eflorescência com solução específica|m2|14
Reassentamento de revestimento cerâmico de fachada|m2|165
Rejuntamento de revestimento cerâmico de fachada|m2|32
Hidrofugante (silicone) em fachada|m2|18
Revisão de rufos, calhas e vedações com selante PU|m|28
HID|Instalações hidrossanitárias
Ponto de água fria, completo|pt|185
Ponto de água quente, completo|pt|290
Ponto de esgoto, completo|pt|210
Tubo PVC soldável 25 mm, instalado|m|24
Tubo PVC esgoto 100 mm, instalado|m|58
Registro de gaveta com acabamento|un|145
Caixa d'água 1.000 L instalada|un|890
Caixa de inspeção em alvenaria 60 x 60 cm|un|420
Caixa sifonada 100 mm|un|78
Vaso sanitário com caixa acoplada, instalado|un|620
Lavatório com coluna, instalado|un|380
Torneira cromada de mesa, instalada|un|165
Chuveiro elétrico instalado|un|190
Fossa séptica pré-moldada|un|3200
ELE|Instalações elétricas e dados
Ponto de iluminação, completo|pt|175
Ponto de tomada, completo|pt|165
Ponto de interruptor, completo|pt|145
Ponto de ar-condicionado|pt|420
Eletroduto corrugado 25 mm|m|11
Cabo de cobre 2,5 mm2, 750 V|m|5.40
Cabo de cobre 6 mm2, 750 V|m|10.80
Quadro de distribuição para 24 disjuntores|un|540
Disjuntor monopolar instalado|un|42
Interruptor diferencial residual (DR)|un|235
Luminária LED de embutir|un|110
Padrão de entrada de energia|un|2400
Ponto de rede lógica|pt|240
CLI|Climatização, gás e incêndio
Instalação de ar-condicionado split até 12.000 BTU|un|650
Tubulação de cobre para split|m|95
Ponto de gás em cobre|pt|480
Extintor de pó químico 4 kg instalado|un|210
Luminária de emergência|un|85
EXT|Áreas externas e urbanização
Calçada em concreto, e = 6 cm|m2|82
Meio-fio de concreto pré-moldado|m|72
Muro de bloco de concreto com chapisco e reboco|m2|230
Plantio de grama em placas|m2|22
Pavimentação asfáltica CBUQ, e = 5 cm|m2|98
Drenagem com tubo de concreto 400 mm|m|195
FIN|Serviços finais e administração local
Limpeza final da obra|m2|12
Engenheiro de obra (administração local)|h|145
Mestre de obras (administração local)|mes|7800
Andaime metálico, locação mensal|m2|18`;
function seedCatalog(){
  let cat='',pre='',n=0;const out=[];
  for(const l of SEED.split('\n')){
    const p=l.split('|');
    if(p.length===2){pre=p[0];cat=p[1];n=0;continue}
    out.push({src:'MODELO',code:'M-'+pre+'-'+String(++n).padStart(3,'0'),desc:p[0],un:p[1],price:+p[2],cat});
  }
  return out;
}
