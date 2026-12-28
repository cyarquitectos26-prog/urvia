"""Mejor punto de la alameda para ver cada pantalla, contando palmeras, arboles y postes. Actualiza out/ciudad.json"""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import json,math,sys
import numpy as np
from hornear import *
from exportar import subdividir
RAW=(RAIZ+'out/');J=json.load(open(RAW+'ciudad.json'))
m=construir();q,a,t=m.arrays();Q,A,T,I=subdividir(q,a,t);G_=np.array(m.g,np.float32).reshape(-1,4,3);GA=np.array(m.ga,np.float32);S_=np.array([cuad_pantalla(p) for p in PANT],np.float32)
escena(m,Q,A,G_,GA,S_)
troncos=np.array([[p[0],p[2],.32,8.6*p[3]+p[1]] for p in J['palmeras']]+[[p[0],p[2],.16,2.6*p[3]] for p in J['arboles']]);copas=np.array([[p[0],p[1]+4.35*p[3],p[2],1.75*p[3],.95] for p in J['arboles']]+[[p[0],p[1]+8.5*p[3],p[2],2.1*p[3],.5] for p in J['palmeras']])
def tapa(a_,b_):
    """fraccion tapada por troncos y copas, por segmento"""
    d=b_-a_;r=np.zeros(len(a_));d2=(d[:,[0,2]]**2).sum(1)
    for x,z,ra,h in troncos:
        s=((x-a_[:,0])*d[:,0]+(z-a_[:,2])*d[:,2])/d2;c=np.hypot(a_[:,0]+d[:,0]*s-x,a_[:,2]+d[:,2]*s-z);y=a_[:,1]+d[:,1]*s;r=np.maximum(r,((s>.0)&(s<1)&(c<ra)&(y<h))*1.)
    L2=(d**2).sum(1)
    for x,y,z,ra,o in copas:
        p=np.array([x,y,z]);s=((p-a_)*d).sum(1)/L2;c=np.linalg.norm(a_+d*s[:,None]-p,axis=1);r=np.maximum(r,((s>0)&(s<1)&(c<ra))*o)
    return r
xs=np.arange(-3.,3.1,.5);zs=np.arange(-179.,40.,1.);Xc,Zc=[v.reshape(-1) for v in np.meshgrid(xs,zs)];C=np.stack([Xc,np.full_like(Xc,1.83),Zc],1).astype(np.float32);foco={}
for p in PANT:
    i_,(x,y,z),an,w,h=p[:5];c_,s_=math.cos(an),math.sin(an);n_=np.array([s_,0,c_]);uv=[(u,v) for u in np.linspace(-.46,.46,11) for v in np.linspace(-.44,.44,7)]
    pts=np.array([[x+u*w*c_+.12*s_,y+v*h,z-u*w*s_+.12*c_] for u,v in uv],np.float32);d=np.array([x,y,z])-C;ds=np.linalg.norm(d,axis=1);fr=-(d*n_).sum(1)/ds;lim=(4.5,9.) if w<3 else (13.,62.);ok=np.nonzero((fr>.35)&(ds>lim[0])&(ds<lim[1]))[0]
    a_=np.repeat(C[ok],len(pts),0).astype(np.float32);b_=np.tile(pts,(len(ok),1)).astype(np.float32);o_=np.zeros(len(a_),np.uint8);L.tapados(len(a_),ap(a_),ap(b_),ap(o_));tt=np.maximum(o_*1.,tapa(a_,b_)).reshape(len(ok),-1);pe=np.array([1+2.2*(v<-.08 and u<.25)+1.0*(u<-.05 and v>.24) for u,v in uv]);vis=1-(tt*pe).sum(1)/pe.sum()
    alto=(y-1.8)/ds[ok];ideal=6.2 if w<3 else max(w*2.05,19.);pun=vis*3.2-np.abs(np.log(ds[ok]/ideal))*.42+fr[ok]*.75-np.maximum(alto-.42,0)*1.6-np.abs(C[ok,0])*.02
    b=int(np.argmax(pun));k=ok[b];foco[i_]=[round(float(C[k,0]),2),round(float(C[k,2]),2),round(float(vis[b]),2),round(float(ds[k]),1)];print(i_,foco[i_],'frente %.2f alto %.2f'%(fr[k],alto[b]))
J['foco']=foco;json.dump(J,open(RAW+'ciudad.json','w'),ensure_ascii=False)
