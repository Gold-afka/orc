#!/usr/bin/env python3
"""Atualiza cadidx.js: em que página de cada Caderno Técnico SINAPI está cada composição.
Uso: python3 tools/cadernos.py [pasta-de-trabalho] && python3 build.py
Baixa os PDFs do site da CAIXA (cerca de 600 MB, uns 3 minutos) e precisa do pdftotext (poppler-utils).
O app guarda só código, página e data de atualização; o texto dos cadernos é da CAIXA e não é copiado."""
import concurrent.futures as cf,json,os,re,subprocess,sys,unicodedata,urllib.parse
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK=sys.argv[1] if len(sys.argv)>1 else '/tmp/cadernos'
BASE='https://www.caixa.gov.br/Downloads/sinapi-cadernos-tecnicos/SINAPI-CT-'
src=open(os.path.join(ROOT,'caderno.js'),encoding='utf-8').read()
names=re.search(r'CT_LIST=`\n(.*?)\n`',src,re.S)[1].split('\n')
special=dict(re.findall(r"^  '([a-z0-9-]+)':'([^']*)'",src,re.M))
def slug(s):
    s=unicodedata.normalize('NFD',s.replace('ª','a')).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')
def fetch(s):
    f=os.path.join(WORK,s+'.pdf')
    if not os.path.exists(f):
        url=BASE+urllib.parse.quote(special.get(s,s.upper()),safe='()-')+'.pdf'
        subprocess.run(['curl','-sSL','--max-redirs','6','-b','security=true','--retry','2','-m','120','-o',f+'.part',url])
        if not os.path.exists(f+'.part') or open(f+'.part','rb').read(4)!=b'%PDF':return s,None
        os.rename(f+'.part',f)
    pages=subprocess.run(['pdftotext','-layout',f,'-'],capture_output=True).stdout.decode('utf-8','replace').split('\f')[:-1]
    d=re.search(r'ltima\s+Atualiza\S+:\s*(\d\d/\d{4})',''.join(pages)[:3000])
    codes={}
    for n,p in enumerate(pages,1):
        lines=p.split('\n')
        for k,l in enumerate(lines):
            if re.search(r'C[óo]digo\b.*Descri',l) and not re.search(r'COEF|UND',l,re.I):
                for q in lines[k+1:k+9]:
                    m=re.match(r'\s{0,12}(\d{5,6})\b',q)
                    if m:codes.setdefault(int(m[1]),n)
                    if re.search(r'Macroclasse|ITENS DA',q):break
    return s,(d[1] if d else '',codes)
def b36(n):
    s='';neg=n<0;n=abs(n)
    while True:
        n,r=divmod(n,36);s='0123456789abcdefghijklmnopqrstuvwxyz'[r]+s
        if not n:return ('-' if neg else '')+s
os.makedirs(WORK,exist_ok=True)
with cf.ThreadPoolExecutor(6) as ex:res=dict(ex.map(fetch,map(slug,names)))
idx={}
for s,v in res.items():
    if not v:print('SEM PDF:',s);continue
    pc=pp=0;out=[]
    for c,p in sorted(v[1].items()):
        out.append(b36(c-pc)+'.'+b36(p-pp));pc,pp=c,p
    idx[s]=[v[0],' '.join(out)]
    if not out:print('sem composições reconhecidas:',s)
with open(os.path.join(ROOT,'cadidx.js'),'w',encoding='utf-8') as f:
    f.write('/* GERADO por tools/cadernos.py: {caderno:[última atualização, "código.página" em base 36, cada um como diferença do anterior]} */\nconst CT_IDX='+json.dumps(idx,ensure_ascii=False,indent=0).replace(', ',',')+';\n')
print(len(idx),'cadernos,',sum(len(v[1]) for v in res.values() if v),'composições')
