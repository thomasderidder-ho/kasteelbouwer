# bouwt de map voor het artifact: alles wat de pagina laadt, met doorverwijsbestanden in plaats van de importmap
import re,os,shutil
import sys;V=len(sys.argv)>1
S=os.getcwd()+'/' if V else '/home/user/kasteelbouwer/';D='/home/user/pub/vooruit/' if V else '/home/user/pub/jaar1b/';shutil.rmtree(D,ignore_errors=True);os.makedirs(D)
MAP={'kern/js/landdata.js':'kern/js/jaar1/landdata.js','ronde/js/land.js':'kern/js/jaar1/land.js','ronde/js/beeld.js':'kern/js/jaar1/beeld.js','ronde/js/werken.js':'kern/js/jaar1/werken.js','ronde/js/geluid.js':'kern/js/jaar1/geluid.js'}
def put(f,t=None):
    os.makedirs(os.path.dirname(D+f) or D,exist_ok=True)
    if t is None: shutil.copy(S+f,D+f)
    else: open(D+f,'w').write(t)
h=open(S+'jaar1.html').read();h=re.sub(r'(<script type="importmap">\{"imports":\{"three":"[^"]*")[^<]*</script>',r'\1}}</script>',h)
if V: h=h.replace("window.__sleutel = 'eerste-jaar-1'","window.__vooruit = true; window.__sleutel = 'eerste-jaar-vooruit'").replace('<title>Het eerste jaar op het eiland</title>','<title>Vooruit-versie: het eerste jaar</title>');assert '__vooruit' in h and 'Vooruit-versie' in h
put('index.html',h)
todo=[os.path.normpath(m) for m in re.findall(r'(?:src|href)="(\./[^"]+)"',h)]+[os.path.normpath(m) for m in re.findall(r'''(?:from|import)\s*\(?['"](\./[^'"]+)''',h)];zien=set()
while todo:
    f=todo.pop()
    if f in zien: continue
    zien.add(f)
    if f in MAP:
        put(f,"/* Op deze pagina komt dit onderdeel uit %s */\nexport * from '%s';\n"%(MAP[f],'./jaar1/landdata.js' if 'landdata' in f else '../../'+MAP[f]));todo.append(MAP[f]);continue
    if not os.path.exists(S+f): print('MIST',f);continue
    put(f)
    if f.endswith('.js'):
        t=open(S+f).read()
        for m in re.findall(r'''(?:\bfrom|\bimport)\s*\(?\s*['"`](\.[^'"`$]+)['"`]''',t): todo.append(os.path.normpath(os.path.join(os.path.dirname(f),m)))
        for m in re.findall(r'''import\(\s*(`[^`]*`|[^)'"]*\?[^)]*)\)''',t): print('DYN',f,m[:140])
for a_,_,c_ in os.walk(S+'kern/js/eilanden'):
    if os.path.basename(a_) == 'tuin': continue  # enkel voor de plantenviewer; alle acht eilanden zijn kiesbaar (beslissing Thomas, 26-12)
    for q in c_: put(os.path.relpath(a_+'/'+q,S))
for d in ['kern/beeld/taken','kern/mens','kern/dier','kern/geluid/var','kern/geluid/stemmen','kern/geluid/muz','kern/geluid','ronde/beeld/eiland','ronde/lessen/geluid']:
    for q in os.listdir(S+d):
        if os.path.isfile(S+d+'/'+q): put(d+'/'+q)
for q in ['kern/beeld/werk/muurtjes.jpg','kern/beeld/werk/steen.jpg','ronde/beeld/kuil.jpg','menu/liggend.jpg','menu/liggend.mp4','menu/staand.jpg','menu/staand.mp4']: put(q)
al={l.strip().lstrip('/') for l in open('/tmp/net.txt')}
n=[os.path.relpath(os.path.join(a,b),D) for a,_,c in os.walk(D) for b in c];print(len(n),sum(os.path.getsize(D+x) for x in n)/1e6,'MB')
O='/home/user/pub/jaar1/';o=[os.path.relpath(os.path.join(a,b),O) for a,_,c in os.walk(O) for b in c]
print('weg',sorted(set(o)-set(n)));print('nieuw',sorted(set(n)-set(o)));print('in net, niet in map',sorted(x for x in al if x not in n and 'jaar1.html' not in x))

for q in ['kern/geluid/BRONNEN.md','kern/geluid/stemmen/BRONNEN.md','kern/beeld/taken/koppen.jpg']+['kern/js/plantdata-%s.js'%k for k in ['kruid-licht','kruid-vol','leef','licht','vol']]:
    if os.path.exists(D+q): os.remove(D+q)
