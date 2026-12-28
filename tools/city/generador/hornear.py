"""Subdivide, calcula la luz con luz.c y guarda todo en out/. Uso: hornear.py [muestras] [vista]"""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import sys,time,ctypes,math,os
import numpy as np
from ciudad import *
N=int(sys.argv[1]) if len(sys.argv)>1 else 32
OUT=(RAIZ+'out')
L=ctypes.CDLL((RAIZ+'gen/libluz.so'));P=ctypes.c_void_p
def ap(a):return a.ctypes.data_as(P)
SOL_DIA=np.array([-.30,.80,.62,1.0],np.float32)        # manana: sol alto a la espalda, algo a la izquierda
SOL_TAR=np.array([-.075,.085,-1.0,1.0],np.float32)     # atardecer: sobre el mar, casi al eje
def subdividir(q,a,t,lim=2.6):
    """parte cuadrilateros largos para que la luz tenga detalle"""
    e1=np.maximum(np.linalg.norm(q[:,1]-q[:,0],axis=1),np.linalg.norm(q[:,2]-q[:,3],axis=1));e2=np.maximum(np.linalg.norm(q[:,3]-q[:,0],axis=1),np.linalg.norm(q[:,2]-q[:,1],axis=1))
    n1=np.ceil(e1/lim).astype(int);n2=np.ceil(e2/lim).astype(int);n1[n1<1]=1;n2[n2<1]=1
    # piezas delgadas: no hace falta partir tanto a lo largo
    fino=(np.minimum(e1,e2)<.16);n1[fino]=np.ceil(e1[fino]/6);n2[fino]=np.ceil(e2[fino]/6);n1[n1<1]=1;n2[n2<1]=1
    s=(n1==1)&(n2==1);Q=[q[s]];I=[np.nonzero(s)[0]]
    for i in np.nonzero(~s)[0]:
        A,B=n1[i],n2[i];u=np.linspace(0,1,A+1);v=np.linspace(0,1,B+1);U,V=np.meshgrid(u,v,indexing='ij');p=q[i]
        g=((1-U)*(1-V))[...,None]*p[0]+(U*(1-V))[...,None]*p[1]+(U*V)[...,None]*p[2]+((1-U)*V)[...,None]*p[3]
        r=np.stack([g[:-1,:-1],g[1:,:-1],g[1:,1:],g[:-1,1:]],2).reshape(-1,4,3).astype(np.float32);Q.append(r);I.append(np.full(len(r),i))
    Q=np.concatenate(Q);I=np.concatenate(I);o=np.argsort(I,kind='stable');return Q[o],a[I[o]],t[I[o]],I[o]
def normales(q):
    n=np.cross(q[:,2]-q[:,0],q[:,3]-q[:,1]);l=np.linalg.norm(n,axis=1,keepdims=True);return n/np.maximum(l,1e-12)
def muestras(q,n,jit=.22):
    """4 muestras por cuadrilatero, repartidas dentro de el cerca de cada vertice"""
    e1=np.roll(q,-1,1)-q;e2=np.roll(q,1,1)-q
    def lim(e):
        l=np.linalg.norm(e,axis=2,keepdims=True)+1e-9;return e*np.minimum(.42,jit/l*1.6)
    s=np.zeros((len(q),4,12),np.float32);s[...,0:3]=q;s[...,3:6]=n[:,None];s[...,6:9]=lim(e1);s[...,9:12]=lim(e2);return s.reshape(-1,12)
def cajas_fondo(B):
    q=[]
    for x0,x1,z0,z1,h,e,s in B:
        m=Malla();m.cajaw(x0,x1,0,h,z0,z1,0,(.6,.6,.6),'flrtb');q+=m.q
    return np.array(q,np.float32).reshape(-1,4,3)
def cuad_pantalla(p):
    i,(x,y,z),a,w,h,*_=p;c,s=math.cos(a),math.sin(a);f=lambda u,v:(x+u*c,y+v,z-u*s)
    return [f(-w/2,-h/2),f(w/2,-h/2),f(w/2,h/2),f(-w/2,h/2)]
def follaje(m):
    """discos que aproximan la sombra de palmeras y arboles para la luz"""
    q=[]
    for x,y,z,e,r in m.palmeras:
        H=y+9.2*e;R_=2.1*e
        for k in range(3):
            a=r+k*2.1;c,s=math.cos(a)*R_*.55,math.sin(a)*R_*.55;dy=.25*k;q.append([(x-c-s,H+dy,z-s+c),(x+c-s,H+dy+.3,z+s+c),(x+c+s,H+dy,z+s-c),(x-c+s,H+dy-.3,z-s-c)])
    for x,y,z,e,r in m.arboles:
        H=y+5.0*e
        for k in range(4):
            a=r+k*1.6;R_=1.5*e;c,s=math.cos(a)*R_,math.sin(a)*R_;dy=-.9+.6*k;q.append([(x-c-s,H+dy,z-s+c),(x+c-s,H+dy+.5,z+s+c),(x+c+s,H+dy,z+s-c),(x-c+s,H+dy-.5,z-s-c)])
    return np.array(q,np.float32).reshape(-1,4,3)
def escena(m,Q,A,G_,GA,S_):
    F=cajas_fondo(m.fondo);T=follaje(m);n=len(Q)
    al=ALB[A[:,0].astype(int)]*A[:,1:4].mean(1);lam=np.where(A[:,5]==2,5.,0.);esc=np.zeros(len(Q))
    # suelo lejano y mar
    X=np.array([[(-400,-.3,300),(400,-.3,300),(400,-.3,-190),(-400,-.3,-190)],[(-900,-62,-262),(900,-62,-262),(900,-62,-1500),(-900,-62,-1500)]],np.float32)
    todo=np.concatenate([Q,G_,S_,F,T,X]).astype(np.float32)
    alb=np.concatenate([al,np.full(len(G_),.07),np.full(len(S_),.05),np.full(len(F),.42),np.full(len(T),.10),[.25,.06]]).astype(np.float32)
    lm=np.concatenate([lam,GA[:,14],np.zeros(len(S_)),np.full(len(F),.05),np.zeros(len(T)+2)]).astype(np.float32)
    sc=np.concatenate([esc,np.zeros(len(G_)),np.full(len(S_),2.4),np.zeros(len(F)+len(T)+2)]).astype(np.float32)
    fl=np.concatenate([np.full(n,2),np.full(len(G_),2),np.full(len(S_),2),np.full(len(F),2),np.zeros(len(T)),[2,2]]).astype(np.uint8)
    lz=np.array(m.luces,np.float32).reshape(-1,10);sol=np.concatenate([SOL_DIA,SOL_TAR]).astype(np.float32)
    global _k;_k=(todo,alb,lm,sc,fl,lz,sol)
    e=L.escena(len(todo),ap(todo),ap(alb),ap(lm),ap(sc),ap(fl),len(lz),ap(lz),ap(sol));print('escena',len(todo),'quads','err',e);return todo
def hornea(s,N,b=3):
    s=np.ascontiguousarray(s,np.float32);o=np.zeros((len(s),6),np.float32);t=time.time();L.hornea(len(s),ap(s),N,b,ap(o),1);print('horneado %d muestras x %d: %.1fs'%(len(s),N,time.time()-t));return o
PES=dict(dia=[1.0,.15,.12,.10,3.4],tarde=[.42,1.0,.62,.55,0.],noche=[.035,.0,.85,.75,0.])
TIN=dict(dia=[.50,.66,.95, 1,.8,.6, 1,.72,.42, .8,.9,1.1, 1.05,.98,.86],tarde=[.34,.44,.72, 1.35,.62,.30, 1.15,.68,.34, .75,.9,1.15, 1,1,1],noche=[.30,.42,.80, 1,.6,.3, 1.15,.70,.36, .75,.9,1.15, 1,1,1])
def vista(cam,tgt,fov,W,H,LV,col,modo,ruta,expo=1.,shift=0.):
    d=np.array(tgt,float)-np.array(cam,float);c=np.array([*cam,*d,math.tan(math.radians(fov/2)),shift],np.float32);im=np.zeros((H,W,3),np.uint8)
    L.vista(ap(c),W,H,ap(LV),ap(col),ap(np.array(PES[modo],np.float32)),ap(np.array(TIN[modo],np.float32)),ap(im),ctypes.c_float(expo));import cv2;cv2.imwrite(ruta,im[:,:,::-1],[1,90])
VIS=[((0,1.8,29),(0,1.8,-100),58,.10),((-2.5,1.8,-14),(6,5.5,-60),58,.0),((2,1.8,-70),(-3,5.5,-120),58,.0),((0,1.8,-172),(0,3.5,-229),58,0.),((0,75,95),(0,0,-90),52,0.),((3,1.7,6),(17,5,-6),62,0.)]
RGB=np.array([[.92,.92,.92],[.40,.40,.39],[.46,.45,.44],[.42,.20,.13],[.36,.21,.12],[.68,.62,.54],[.85,.85,.85],[.39,.38,.36],[.44,.42,.40],[.10,.17,.06],[.40,.25,.18],[.15,.11,.08],[.085,.085,.09],[.88,.88,.88],[.5,.48,.45],[.2,.13,.08]],np.float32)
def color_quads(A,extra):
    c=RGB[A[:,0].astype(int)]*A[:,1:4];e=[np.tile(x,(n,1)) for x,n in extra];return np.ascontiguousarray(np.concatenate([c]+e),np.float32)
if __name__=='__main__':
    m=construir();q,a,t=m.arrays();print('quads',len(q));Q,A,T,I=subdividir(q,a,t);print('subdivididos',len(Q))
    G_=np.array(m.g,np.float32).reshape(-1,4,3);GA=np.array(m.ga,np.float32);S_=np.array([cuad_pantalla(p) for p in PANT],np.float32)
    todo=escena(m,Q,A,G_,GA,S_);nq=len(Q);s=np.concatenate([muestras(Q,normales(Q)),muestras(G_,normales(G_))]);o=hornea(s,N)
    LV=np.zeros((len(todo)*4,6),np.float32);LV[:len(o)]=o;LV[len(o):]=[.6,.3,.05,.0,.25,1];LV=np.ascontiguousarray(LV)
    nf=len(m.fondo)*5;nt=len(todo)-nq-len(G_)-len(S_)-nf-2;col=color_quads(A,[((.05,.06,.07),len(G_)),((.03,.03,.03),len(S_)),((.45,.43,.41),nf),((.09,.13,.05),nt),((.25,.24,.22),1),((.05,.09,.11),1)])
    W,H=(1280,720)
    for i,(c,g,f,sh) in enumerate(VIS):vista(c,g,f,W,H,LV,col,'tarde',f'/tmp/v{i}.jpg',1.5,sh)
    vista(*VIS[0][:3],W,H,LV,col,'noche','/tmp/v0n.jpg',1.7,VIS[0][3]);vista(*VIS[0][:3],W,H,LV,col,'dia','/tmp/v0d.jpg',.75,VIS[0][3])
