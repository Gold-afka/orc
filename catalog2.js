/* Insumos e composições MODELO: preços e coeficientes ESTIMATIVOS, apenas para demonstração. Não são SINAPI. */
const SEED_INS=`MO01|Mão de obra|Pedreiro (com encargos)|h|32
MO02|Mão de obra|Servente (com encargos)|h|23
MO03|Mão de obra|Pintor (com encargos)|h|31
MO04|Mão de obra|Eletricista (com encargos)|h|34
MO05|Mão de obra|Encanador (com encargos)|h|34
MO06|Mão de obra|Carpinteiro (com encargos)|h|32
MO07|Mão de obra|Armador (com encargos)|h|32
MO08|Mão de obra|Azulejista / ladrilheiro (com encargos)|h|33
MO09|Mão de obra|Gesseiro (com encargos)|h|31
MO10|Mão de obra|Telhadista (com encargos)|h|31
MO11|Mão de obra|Impermeabilizador (com encargos)|h|31
MT01|Materiais básicos|Cimento Portland CP II|kg|0.80
MT02|Materiais básicos|Areia média|m3|140
MT03|Materiais básicos|Brita 1|m3|135
MT04|Materiais básicos|Cal hidratada|kg|1.10
MT05|Materiais básicos|Bloco cerâmico 9 x 19 x 19 cm|un|1.05
MT06|Materiais básicos|Bloco cerâmico 14 x 19 x 29 cm|un|2.60
MT07|Materiais básicos|Bloco de concreto 14 x 19 x 39 cm|un|4.20
MT08|Materiais básicos|Argamassa de assentamento industrializada|kg|0.75
MT09|Materiais básicos|Argamassa colante AC II|kg|1.25
MT10|Materiais básicos|Rejunte cimentício|kg|6.50
MT11|Revestimentos|Piso cerâmico esmaltado|m2|39
MT12|Revestimentos|Porcelanato|m2|79
MT13|Revestimentos|Revestimento cerâmico de parede|m2|42
MT14|Revestimentos|Gesso em pó|kg|1.10
MT15|Pintura|Selador acrílico|L|11
MT16|Pintura|Massa corrida PVA|kg|4.50
MT17|Pintura|Massa acrílica|kg|7.20
MT18|Pintura|Tinta látex PVA|L|17
MT19|Pintura|Tinta látex acrílica|L|26
MT20|Pintura|Lixa para parede|un|1.50
MT21|Aço e fôrmas|Aço CA-50|kg|7.90
MT22|Aço e fôrmas|Arame recozido|kg|15
MT23|Aço e fôrmas|Chapa compensada resinada 12 mm|m2|48
MT24|Aço e fôrmas|Madeira serrada (sarrafo e pontalete)|m|9
MT25|Aço e fôrmas|Prego com cabeça|kg|17
MT26|Concreto|Concreto usinado fck 25 MPa|m3|540
MT27|Concreto|Concreto usinado fck 30 MPa|m3|575
MT28|Cobertura|Telha cerâmica|un|2.40
MT29|Cobertura|Telha de fibrocimento 6 mm|m2|34
MT30|Cobertura|Telha metálica trapezoidal|m2|58
MT31|Impermeabilização|Manta asfáltica 4 mm|m2|52
MT32|Impermeabilização|Primer asfáltico|L|19
MT33|Impermeabilização|Argamassa polimérica|kg|9.50
MT34|Instalações|Eletroduto corrugado 25 mm|m|3.40
MT35|Instalações|Cabo de cobre 2,5 mm2|m|2.80
MT36|Instalações|Caixa de embutir 4 x 2|un|2.20
MT37|Instalações|Tomada ou interruptor com placa|un|19
MT38|Instalações|Tubo PVC soldável 25 mm|m|6.20
MT39|Instalações|Conexões PVC (conjunto por ponto)|un|28
MT40|Instalações|Tubo PVC esgoto 100 mm|m|22
MT41|Demais|Gás GLP|kg|9
EQ01|Equipamentos|Betoneira 400 L (hora)|h|6.50
EQ02|Equipamentos|Vibrador de imersão (hora)|h|5.50`;
/* composições: serviço MODELO -> insumo:coeficiente */
const SEED_COMP=`M-PRE-001|MO02:0.28
M-TER-001|MO02:3.8
M-TER-003|MO02:2.25
M-ALV-001|MO01:0.9 MO02:0.45 MT05:27 MT08:14
M-ALV-002|MO01:1.0 MO02:0.5 MT06:17.5 MT08:19
M-ALV-003|MO01:1.1 MO02:0.6 MT07:13 MT08:18
M-REV-001|MO01:0.1 MO02:0.08 MT01:2.5 MT02:0.006
M-REV-002|MO01:0.6 MO02:0.45 MT01:4.5 MT04:3.5 MT02:0.025
M-REV-003|MO01:0.7 MO02:0.5 MT01:5 MT04:4 MT02:0.028
M-REV-004|MO09:0.5 MO02:0.2 MT14:8
M-REV-005|MO08:0.8 MO02:0.4 MT13:1.1 MT09:5 MT10:0.4
M-PIS-001|MO01:0.4 MO02:0.4 MT01:12 MT02:0.045 EQ01:0.1
M-PIS-003|MO08:0.7 MO02:0.35 MT11:1.1 MT09:5.5 MT10:0.35
M-PIS-004|MO08:1.0 MO02:0.5 MT12:1.12 MT09:8 MT10:0.3
M-PIN-001|MO03:0.08 MO02:0.02 MT15:0.18
M-PIN-002|MO03:0.35 MO02:0.1 MT16:0.9 MT20:0.5
M-PIN-003|MO03:0.4 MO02:0.12 MT17:1.1 MT20:0.6
M-PIN-004|MO03:0.35 MO02:0.12 MT18:0.17 MT20:0.2
M-PIN-005|MO03:0.4 MO02:0.14 MT19:0.24 MT20:0.2
M-FUN-004|MO06:1.1 MO02:0.4 MT23:0.6 MT24:3 MT25:0.2
M-FUN-005|MO07:0.09 MO02:0.04 MT21:1.1 MT22:0.025
M-FUN-006|MO01:1.2 MO02:2.4 MT26:1.05 EQ02:0.6
M-EST-001|MO06:1.5 MO02:0.6 MT23:0.9 MT24:4.5 MT25:0.2
M-EST-002|MO07:0.1 MO02:0.045 MT21:1.1 MT22:0.025
M-EST-004|MO01:1.3 MO02:2.6 MT26:1.05 EQ02:0.7
M-EST-005|MO01:1.3 MO02:2.6 MT27:1.05 EQ02:0.7
M-COB-002|MO10:0.7 MO02:0.45 MT28:17
M-COB-003|MO10:0.35 MO02:0.25 MT29:1.2
M-COB-004|MO10:0.35 MO02:0.3 MT30:1.12
M-IMP-001|MO11:0.8 MO02:0.4 MT31:1.15 MT32:0.5 MT41:0.3
M-IMP-002|MO11:0.4 MO02:0.2 MT33:3
M-HID-005|MO05:0.35 MO02:0.2 MT40:1.05
M-HID-004|MO05:0.3 MO02:0.15 MT38:1.05
M-ELE-001|MO04:1.8 MO02:1.0 MT34:6 MT35:18 MT36:1
M-ELE-002|MO04:1.7 MO02:0.9 MT34:6 MT35:15 MT36:1 MT37:1
M-ELE-003|MO04:1.4 MO02:0.8 MT34:5 MT35:12 MT36:1 MT37:1`;
function seedAll(){
  const ins=SEED_INS.split('\n').map(l=>{const p=l.split('|');return {src:'MODELO',tipo:'I',code:'MI-'+p[0],cat:'Insumos - '+p[1],desc:p[2],un:p[3],price:+p[4]}});
  const by=new Map(ins.map(i=>[i.code,i])),svc=seedCatalog().filter(s=>s.cat!=='Mão de obra (hora com encargos)'&&s.cat!=='Mão de obra');
  const sm=new Map(svc.map(s=>[s.code,s]));
  for(const l of SEED_COMP.split('\n')){
    const [code,list]=l.split('|'),s=sm.get(code);
    s.comp=list.split(' ').map(x=>{const [c,k]=x.split(':'),i=by.get('MI-'+c);return {code:i.code,desc:i.desc,un:i.un,price:i.price,coef:+k}});
    s.price=compTotal(s.comp);
  }
  svc.forEach(s=>s.tipo='C');
  return svc.concat(ins);
}
