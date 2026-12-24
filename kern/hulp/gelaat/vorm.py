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
