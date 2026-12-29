"""Gera, a partir de icons/logo-original.png, o logo do cabeçalho, o da abertura e os ícones do app.
Uso (na raiz do repositório): python3 tools/logo.py && python3 build.py   (precisa do Pillow)
Se trocar o logo por um de outro tamanho, ajuste os recortes SIMBOLO e NOME (esquerda, topo, direita, base)."""
from PIL import Image
SIMBOLO=(78,14,288,189); NOME=(7,190,357,248)
o=Image.open('icons/logo-original.png').convert('RGBA')
b=Image.new('RGBA',o.size,'white'); b.alpha_composite(o)
b=b.convert('RGB').point(lambda v:min(255,round(v*255/244)))   # fundo quase branco vira branco
def corta(caixa,h):
    c=b.crop(caixa); return c.resize((round(c.width*h/c.height),h),Image.LANCZOS)
def icone(lado,ocupa,nome):
    t=Image.new('RGB',(lado,lado),'white'); c=b.crop(SIMBOLO); k=lado*ocupa/max(c.size)
    c=c.resize((round(c.width*k),round(c.height*k)),Image.LANCZOS)
    t.paste(c,((lado-c.width)//2,(lado-c.height)//2)); t.save('icons/'+nome,optimize=True)
for n in (180,192,512): icone(n,.88,f'icon-{n}.png')
icone(512,.64,'icon-maskable-512.png')   # Android recorta as bordas deste
s=corta(SIMBOLO,120); n=corta(NOME,74)   # cabeçalho: símbolo ao lado do nome
t=Image.new('RGB',(s.width+14+n.width,120),'white'); t.paste(s,(0,0)); t.paste(n,(s.width+14,28))
t.quantize(128,dither=0).save('icons/logo-topo.png',optimize=True)
b.crop((0,8,363,278)).quantize(128,dither=0).save('icons/logo.png',optimize=True)
