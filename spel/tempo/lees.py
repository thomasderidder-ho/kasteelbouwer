# python3 -I spel/tempo/lees.py bestand.jsonl ...  → gemiddelden per spelertype en tempo
import json,sys,collections
rij=[json.loads(l) for f in sys.argv[1:] for l in open(f)]
K=['minPerJaar','zwerfDeel','zwerfStil','oproep10','mijl10','mijlGat90','terugMed','terugNiets','terugGoed','terugVeel','terugMijl','mijlGezien','mijlFeest','huisMin','plan10']
d=collections.defaultdict(list)
for r in rij: d[(r['type'],r['naam'],r['dag'],r['zw'])].append(r)
print('type    tempo        n '+' '.join(k[:9].rjust(9) for k in K)+'  na 1u / 2u (mensen, huizen, jaren)')
for k,l in d.items():
    g=lambda f:(lambda v:sum(v)/len(v) if v else float('nan'))([x[f] for x in l if x[f] is not None])
    st=[]
    for u in '12':
        v=[x['stand'][u] for x in l if u in x['stand']]
        if v: st.append('/'.join('%.0f'%(sum(x[q] for x in v)/len(v)) for q in('mensen','huizen','jaren')))
    print(k[0][:7].ljust(7),k[1].ljust(5),f'{k[2]:>2}/{k[3]:<2}',str(len(l)).rjust(3),' '.join(('%.2f'%g(f)).rjust(9) for f in K),' ',' | '.join(st))
