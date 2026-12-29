"""Assemble l'app dans public/. Usage : python3 build.py [test]"""
import re,os,shutil,glob,hashlib,json,sys
TEST='test' in sys.argv[1:]; NOM='Linu Games Test' if TEST else 'Linu Games'
R=os.path.dirname(os.path.abspath(__file__))+'/'; D=R+'public/'; shutil.rmtree(D,ignore_errors=True); os.makedirs(D+'fonts')
fonts=[('Lilita One','400'),('Righteous','400'),('Titan One','400'),('Nunito','100 1000'),('Outfit','100 1000'),('Figtree','100 1000')]
css=''
for n,w in fonts:
    f=n.lower().replace(' ','-')+'.woff2'; shutil.copy(R+'polices/'+f,D+'fonts/'+f); css+=f"@font-face{{font-family:'{n}';src:url(fonts/{f}) format('woff2');font-weight:{w};font-display:swap}}\n"
open(D+'fonts.css','w').write(css)
for f in('kit.js','kit.css','reflex.js','reflex.css','compte.js'): shutil.copy(R+'commun/'+f,D+f)
for f in glob.glob(R+'app/assets/*'): shutil.copy(f,D)
shutil.copy(R+'app/nouveautes.js',D); shutil.copy(R+'app/compte-ui.js',D); shutil.copy(R+'app/confidentialite.html',D)
news=re.search(r'n: (\d+)',open(R+'app/nouveautes.js').read()).group(1); open(D+'suivi.js','w').write(open(R+'commun/suivi.js').read().replace('__NEWS__',news))
for g,c in(('hospital','#a4d86a'),('tower','#a9cfc4'),('ant','#1a1548'),('fleches','#b8431f'),('sudoku','#0b6b66')):
    os.makedirs(D+g); shutil.copy(R+'jeux/'+g+'/game.js',D+g+'/game.js'); h=open(R+'jeux/'+g+'/index.html').read()
    for f in glob.glob(R+'jeux/'+g+'/*.mp3'): shutil.copy(f,D+g)
    h=h.replace('<html lang="fr">','<html lang="fr" data-app="1">'); h,n=re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>','<link rel="stylesheet" href="../fonts.css">',h); assert n==1
    h=re.sub(r'<meta name="claude:search"[^>]*>\n?','',h).replace('href="kit.css"','href="../kit.css"').replace('src="kit.js"','src="../kit.js"').replace('href="reflex.css"','href="../reflex.css"').replace('src="reflex.js"','src="../reflex.js"').replace('</title>',f'</title><meta name="robots" content="noindex"><meta name="theme-color" content="{c}"><link rel="manifest" href="../manifest.webmanifest"><link rel="icon" href="../icon-192.png"><link rel="apple-touch-icon" href="../icon-180.png"><meta name="apple-mobile-web-app-capable" content="yes">')
    h,n=re.subn(r'<script src="game.js"','<script src="../suivi.js"></script><script src="../compte.js"></script><script src="game.js"',h); assert n==1
    open(D+g+'/index.html','w').write(h)
json.dump({'id':'/','name':NOM,'short_name':NOM,'description':'Jeux de gestion et de réflexion, sans pub, jouables hors ligne.','lang':'fr','start_url':'./','scope':'./','display':'standalone','background_color':'#16323f','theme_color':'#16323f','icons':[{'src':'icon-192.png','sizes':'192x192','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open(D+'manifest.webmanifest','w'),ensure_ascii=False)
open(D+'index.html','w').write(open(R+'app/index.html').read().replace('<title>Linu Games</title>',f'<title>{NOM}</title>').replace('<h1>Linu Games</h1>',f'<h1>{NOM}</h1>').replace('content="Linu Games"',f'content="{NOM}"').replace('<script src="nouveautes.js"></script>','<script src="nouveautes.js"></script><script src="suivi.js"></script><script src="compte.js"></script>'))
fs=sorted(os.path.relpath(p,D) for p in glob.glob(D+'**/*',recursive=True) if os.path.isfile(p)); v=hashlib.sha1(b''.join(open(D+f,'rb').read() for f in fs)).hexdigest()[:10]
urls={('./'+f[:-10] if f.endswith('index.html') else f):hashlib.sha1(open(D+f,'rb').read()).hexdigest()[:10] for f in fs}
open(D+'sw.js','w').write(open(R+'app/sw.js').read().replace('__V__',v).replace('__FILES__',json.dumps(urls)))
print(v,len(fs),sum(os.path.getsize(D+f) for f in fs)//1024,'Ko')
