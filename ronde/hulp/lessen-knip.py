# Knipt de vogelopnames voor de plugin "lessen" (ronde/lessen/geluid). Gebruik: python3 -I ronde/hulp/lessen-knip.py lijst.json ronde/lessen/geluid  (lijst = [[naam, bestand], ...]); voor koekoek en kraai: BAND=450,2500.
# Bronnen en licenties: ronde/js/plugin/lessen/bron.js.
# kiest per opname het stuk van LEN s met de meeste vogelklank (1,5-9 kHz) en weinig lage ruis, knipt, vervaagt in en uit, zet even luid
import sys,subprocess,numpy as np,json,os
LEN=7.0;SR=22050
def lees(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
    return np.frombuffer(b,np.int16).astype(np.float32)/32768
def beste(x):
    n=1024;h=n//2;fr=(len(x)-n)//h
    if fr<4: return 0
    F=np.fft.rfftfreq(n,1/SR);B=[float(v) for v in os.environ.get("BAND","1500,9000").split(",")];band=(F>B[0])&(F<B[1]);laag=F<min(600,B[0]-100)
    w=np.hanning(n);E=np.zeros(fr);Q=np.zeros(fr)
    for i in range(fr):
        s=np.abs(np.fft.rfft(x[i*h:i*h+n]*w))**2;E[i]=s[band].sum();Q[i]=s[laag].sum()
    sc=E/(1e-9+np.median(E))-0.5*Q/(1e-9+np.median(Q)+np.median(E))
    k=int(LEN*SR/h);
    if fr<=k: return 0
    c=np.convolve(np.clip(sc,0,20),np.ones(k),'valid');return int(np.argmax(c))*h/SR
L=json.load(open(sys.argv[1]));uit=sys.argv[2];os.makedirs(uit,exist_ok=True);res=[]
for naam,f in L:
    x=lees(f);d=len(x)/SR;t0=beste(x) if d>LEN+.5 else 0;ln=min(LEN,d)
    o=f'{uit}/{naam}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{t0:.2f}','-t',f'{ln:.2f}','-i',f,'-ac','1','-ar','44100','-af',f'highpass=f=250,afade=t=in:d=0.4,afade=t=out:st={ln-0.8:.2f}:d=0.8,loudnorm=I=-20:TP=-2:LRA=11','-b:a','80k',o],check=True)
    res.append((naam,os.path.basename(f),round(t0,1),round(d,1)));print(res[-1])
