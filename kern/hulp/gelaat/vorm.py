"""De vast ontworpen hoofden. Volwassenen: gekozen mengsels van de gemeten vormen. Kinderen: dezelfde mengsels, terug in de tijd met de groeiwet van een schedel (cardioïde rek, Todd e.a. 1980, uit algemene kennis): onder het oor krimpt alles, het voorhoofd niet."""
import numpy as np
Z=np.load('/home/user/gezicht/ict.npz');P0,I=Z['P'],Z['I'];LM=[1225,1888,1052,367,1719,1722,2199,1447,966,3661,4390,3927,3924,2608,3272,4088,3443,268,493,1914,2044,1401,3615,4240,4114,2734,2509,978,4527,4942,4857,1140,2075,1147,4269,3360,1507,1542,1537,1528,1518,1511,3742,3751,3756,3721,3725,3732,5708,5695,2081,0,4275,6200,6213,6346,6461,5518,5957,5841,5702,5711,5533,6216,6207,6470,5517,5966]
def toeval(k,s=1.): 
    R=np.random.RandomState(3)
    for _ in range(k): c=R.randn(100)
    return c*s
def hoofd(c): return P0+np.tensordot(np.asarray(c,float),I[:len(c)],1)
def kind(P,j,oog=1.12,neus=.8):
    """j: 0 = volwassen, 1 = ongeveer zes jaar"""
    P=P.copy();o=np.array([0,1.0,-.5])   # hoogte van de gehoorgang
    q=P-o;R=np.sqrt(q[:,1]**2+q[:,2]**2);c=q[:,1]/np.maximum(R,1e-6);voor=1/(1+np.exp(-(P[:,1]+13)/1.2));k=1-.155*j*(1-c)*(.35+.65/(1+np.exp(-(q[:,2])/2)))
    k=1+(k-1)*voor+(1-voor)*(-.2*j);q[:,1]*=k;q[:,2]*=k;q[:,0]*=1-.05*j*(1-c)*voor-.24*j*(1-voor);P=q+o
    for a,b in((LM[36],LM[39]),(LM[42],LM[45])):   # ogen zijn bij een kind al bijna volgroeid
        m=(P[a]+P[b])/2;m[2]-=1.;d=np.linalg.norm((P-m)*[1,1.15,.8],axis=1);w=np.exp(-(d/2.6)**4);P=m+(P-m)*(1+(oog-1)*j*w)[:,None]
    n=P[LM[30]].copy();top=P[LM[27]];w=np.exp(-((P[:,0])/1.9)**2-((P[:,1]-n[1])/2.2)**2)*(P[:,2]>n[2]-3.2);basis=n[2]-2.2;d=np.maximum(P[:,2]-basis,0);P[:,2]-=w*d*(1-neus)*j;P[:,1]+=w*.22*j*np.clip(d/2.2,0,1)
    w=np.exp(-((P[:,0])/1.1)**2-((P[:,1]-(top[1]-.3))/1.3)**2)*(P[:,2]>top[2]-1.2);P[:,2]-=w*.35*j   # lage neusrug
    for s in(-1,1): m=np.array([s*3.6,P[LM[33],1]-.2,P[LM[33],2]-1.8]);w=np.exp(-(np.linalg.norm(P-m,axis=1)/2.3)**2);P+=w[:,None]*np.array([s*.35,-.05,.3])*j   # volle wangen
    return P
def oud(P,j):
    """Ouder worden, j van 0 tot 1: vet en huid zakken langs de vaste punten van het bot, wat hol ligt wordt holler, neus en oren worden langer, lippen dunner (algemene kennis van het verouderende gezicht)."""
    P=P.copy();O=P.copy();lm=lambda i:O[LM[i]].copy();sx=np.where(O[:,0]>=0,1.,-1.);Y=np.stack([np.abs(O[:,0]),O[:,1],O[:,2]],1);spie=lambda i:np.array([abs(lm(i)[0]),lm(i)[1],lm(i)[2]])
    G=lambda c,s:np.exp(-((Y-np.array(c))**2/np.array(s)**2).sum(1));vz=O[:,2]>-2
    def duw(w,d): P[:,0]+=w*d[0]*sx*j;P[:,1]+=w*d[1]*j;P[:,2]+=w*d[2]*j
    oog=(spie(42)+spie(45))/2;mh=spie(54);nv=spie(35);kin=spie(8);kaak=spie(11);bw=spie(24);jk=np.array([oog[0]+1.6,nv[1]+.6,nv[2]-2.6])
    duw(G([bw[0]+2.2,bw[1]+1.4,bw[2]-3.2],[1.3,2.0,2.2]),[-.42,0,-.10])                       # slaap valt in
    duw(G([jk[0]+.3,(jk[1]+mh[1])/2-.5,jk[2]-.7],[1.3,1.3,2.2]),[-.42,-.05,-.28])               # wang onder het jukbeen valt in
    duw(G([mh[0]+1.6,(mh[1]+kin[1])/2-.6,mh[2]-1.9],[1.0,1.0,1.8]),[.26,-.42,.06])               # hamsterwang over de kaaklijn
    duw(G([mh[0]+.55,kin[1]+1.0,mh[2]-.9],[.42,.8,1.2]),[-.05,.05,-.17])                          # deuk ervoor
    # plooi van neusvleugel naar mondhoek: groef, met de wang als rol ernaast
    a,b=np.array([nv[0]+.55,nv[1]+.35,nv[2]-.75]),np.array([mh[0]+.75,mh[1]-.35,mh[2]-.6]);d=b-a;t=np.clip(((Y-a)@d)/(d@d),0,1);q=Y-(a+t[:,None]*d);nr=np.array([d[1],-d[0],0])/np.hypot(d[0],d[1])*-1;z=q@nr;r=np.abs(q[:,2]);dek=np.exp(-(r/1.4)**2)*np.exp(-(np.linalg.norm(q-(z[:,None]*nr),axis=1)/1.2)**2)*np.sin(np.pi*np.clip(t*.86+.10,0,1))
    duw(dek*np.exp(-(z/.24)**2),[0,0,-.17]);duw(dek*np.exp(-((z-.62)/.50)**2),[.05,-.10,.17])
    # bovenste ooglid hangt, wal eronder
    duw(G([oog[0]+.35,oog[1]+.95,oog[2]+.1],[1.5,.42,1.4]),[0,-.20,.07]);duw(G([oog[0]-.1,oog[1]-1.15,oog[2]+.2],[1.1,.36,1.3]),[0,-.06,.17]);duw(G([oog[0]-.2,oog[1]-1.80,oog[2]+.2],[1.3,.30,1.3]),[0,0,-.11])
    # neus langer, punt zakt; oren langer
    np_=spie(30);duw(np.exp(-(Y[:,0]/1.3)**2-((Y[:,1]-np_[1])/1.3)**2)*(O[:,2]>np_[2]-2.8),[.04,-.24,.05])
    w=(Y[:,0]>6.4)&(O[:,1]>-5)&(O[:,1]<5);wo=np.clip((Y[:,0]-6.4)/.9,0,1)*w*np.exp(-(O[:,2]/4)**4);P[:,1]+=wo*(O[:,1]-.8)*.13*j
    # lippen dunner en naar binnen, mondhoek omlaag
    m=(lm(62)+lm(66))/2;w=np.exp(-(O[:,0]/2.9)**4-((O[:,1]-m[1])/1.1)**4)*(O[:,2]>mh[2]-1.0);P[:,1]-=w*(O[:,1]-m[1])*.24*j;P[:,2]-=w*.16*j;duw(G([mh[0]+.1,mh[1]-.1,mh[2]],[.6,.5,1.]),[0,-.14,-.04])
    # hals: twee pezen en losse huid onder de kin
    hy=np.clip((kin[1]-.5-O[:,1])/1.5,0,1)*np.clip((O[:,1]+15)/3,0,1)*(O[:,2]>1);duw(hy*np.exp(-((Y[:,0]-1.15)/.38)**2),[0,0,.24]);duw(hy*np.exp(-(Y[:,0]/.5)**2),[0,0,-.10]);duw(G([0,kin[1]-1.0,kin[2]-2.4],[1.8,.9,1.8]),[0,-.28,0])
    return P
