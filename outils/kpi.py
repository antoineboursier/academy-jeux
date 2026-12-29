#!/usr/bin/env python3
"""Temps de jeu et fidélité. Usage : ACADEMY_CLE=ac_... python3 outils/kpi.py [jours]
La clé est dans le doc de projet claude/acces-suivi-academy.md, jamais dans ce dépôt."""
import os,sys,json,urllib.request,statistics,datetime as dt
from zoneinfo import ZoneInfo
from collections import defaultdict
body=json.dumps({'cle':os.environ['ACADEMY_CLE'],'jours':int(sys.argv[1]) if len(sys.argv)>1 else 30}).encode()
rq=urllib.request.Request('https://jacbrklhloenihpciarw.supabase.co/rest/v1/rpc/lecture',body,{'apikey':'sb_publishable_s9lfVI8lnQBWeSEMpGEfFQ_zx8T_2pI','Content-Type':'application/json'})
ev=json.load(urllib.request.urlopen(rq,timeout=30))
if ev is None: sys.exit('Clé refusée')
if len(ev)>=5000: print('ATTENTION : limite de 5000 lignes atteinte, réduire le nombre de jours.')
P=ZoneInfo('Europe/Paris'); auj=dt.datetime.now(P).date(); J=defaultdict(list)
for e in ev: e['t']=dt.datetime.fromisoformat(e['ts']).astimezone(P); J[e.get('profil') or e['visiteur']].append(e)
actif=lambda e:e['data'].get('da',e['data'].get('d',0))  # les premiers relevés n'ont que le temps affiché
mn=lambda s:f'{s/60:.0f} min'
for v,l in J.items():
    l.sort(key=lambda e:e['t']); jour=defaultdict(int); jeu=defaultdict(int); seances=[]; fin=None
    for e in l:
        if fin is None or (e['t']-fin).total_seconds()>1800: seances.append(0)  # séance = moins de 30 min entre deux signes de vie
        fin=e['t']
        if e['nom']=='session_end' and e['jeu']!='menu': s=actif(e); jour[e['t'].date()]+=s; jeu[e['jeu']]+=s; seances[-1]+=s
    jours={e['t'].date() for e in l}; prem=min(jours); jouees=[s for s in seances if s>0]
    print(f"\n{l[-1].get('pseudo') or 'Appareil '+v[:4]} ({l[-1]['appareil']}) : premier jour {prem:%d/%m}, dernier {max(jours):%d/%m}")
    print(f"  1. Temps actif par jour joué : {mn(sum(jour.values())/max(1,len(jour)))} (total {mn(sum(jour.values()))})")
    print('  2. Par jeu : '+', '.join(f'{k} {mn(s)}' for k,s in sorted(jeu.items(),key=lambda x:-x[1])))
    print(f"  3. Séance typique : {mn(statistics.median(jouees) if jouees else 0)} ({len(jouees)} séances)")
    j7=sum(1 for d in jours if (auj-d).days<7); r=lambda n:'pas encore' if (auj-prem).days<n else ('oui' if prem+dt.timedelta(n) in jours else 'non')
    print(f"  4. Jours joués sur les 7 derniers : {j7}. Revenu le lendemain : {r(1)}, à 7 jours : {r(7)}")

# Fluidité, par jeu et par type d'appareil (champ p de session_end, depuis la version 30)
def q(l,x): l=sorted(l); return l[min(len(l)-1,int(len(l)*x))] if l else None
F=defaultdict(list)
for e in ev:
    p=e['data'].get('p') if e['nom']=='session_end' else None
    if p: F[(e['jeu'],e['appareil'])].append(p)
print('\nFLUIDITÉ (3 relevés sur 4 font au moins aussi bien ; repères : affichage 1800 ms, réponse 200 ms, 50 images/s)')
if not F: print('  aucun relevé pour l’instant')
for (g,a),l in sorted(F.items()):
    v=lambda c,x=.75:q([p[c] for p in l if p.get(c) is not None],x); t=lambda x,u:'-' if x is None else f'{x}{u}'
    print(f"  {g}, {a} ({len(l)} relevés) : affichage {t(v('a'),' ms')}, ouverture {t(v('c'),' ms')}, images/s {t(v('i',.25),'')}, images lentes {t(v('l'),' %')}, gels {sum(p.get('g',0) for p in l)}, pire réponse {t(v('r'),' ms')}, sans réseau {sum(p['h'] for p in l)}")
