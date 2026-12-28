"""Empaqueta la avenida para la web: vertices cuantizados + luz calculada. Uso: exportar.py [muestras vertice] [muestras suelo]"""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import sys,json,math,time
import numpy as np,cv2
from hornear import *
NV=int(sys.argv[1]) if len(sys.argv)>1 else 64;NS=int(sys.argv[2]) if len(sys.argv)>2 else 24
WEB=(RAIZ+'web/pub/');RAW=(RAIZ+'out/')
ESC=np.array([1.3,1.6,8.0,2.4,1.3],np.float32)   # escala por grupo de luz
ORI=np.array([0.,20.,-80.],np.float32);PASO=0.0078125  # 1/128 m
SUELOS={12:0,7:1,8:2,5:3,9:4}
LX0,LX1,LZ0,LZ1=-32.,32.,-264.,56.
def cod(o):return np.clip(np.sqrt(np.maximum(o[:,:5],0)/ESC)*255+.5,0,255).astype(np.uint8)
def soldar(p,n,o):
    k=np.concatenate([np.round(p*200).astype(np.int64),np.round(n*20).astype(np.int64)],1);_,i,c=np.unique(k,axis=0,return_inverse=True,return_counts=True);i=i.reshape(-1);r=np.zeros((len(c),o.shape[1]),np.float64)
    np.add.at(r,i,o);return (r/c[:,None])[i].astype(np.float32)
def octa(n):
    n=n/np.abs(n).sum(1,keepdims=True);x,y,z=n[:,0].copy(),n[:,1].copy(),n[:,2];s=lambda a:np.where(a>=0,1.,-1.);m=z<0;X=np.where(m,(1-np.abs(y))*s(x),x);Y=np.where(m,(1-np.abs(x))*s(y),y);return np.stack([np.round((X*.5+.5)*254),np.round((Y*.5+.5)*254)],1).astype(np.uint8)
def pos16(p,w):
    q=np.round((p-ORI)/PASO);assert np.abs(q).max()<32767,np.abs(q).max();r=np.zeros((len(p),4),np.int16);r[:,:3]=q;r[:,3]=w;return r
def altura_suelo(Q,N,sel):
    """mapa de altura del suelo visible, por rasterizado de los pisos"""
    H=np.full((4096,1024),-99.,np.float32)
    for q in Q[sel]:
        x0,x1=q[:,0].min(),q[:,0].max();z0,z1=q[:,2].min(),q[:,2].max();y=q[:,1].max()
        i0,i1=int(math.floor((x0-LX0)/(LX1-LX0)*1024)),int(math.ceil((x1-LX0)/(LX1-LX0)*1024));j0,j1=int(math.floor((z0-LZ0)/(LZ1-LZ0)*4096)),int(math.ceil((z1-LZ0)/(LZ1-LZ0)*4096))
        i0,j0=max(i0,0),max(j0,0)
        if i1>i0 and j1>j0:H[j0:j1,i0:i1]=np.maximum(H[j0:j1,i0:i1],y)
    return H
if __name__=='__main__':
    t0=time.time();m=construir();q,a,t=m.arrays();Q,A,T,I=subdividir(q,a,t);G_=np.array(m.g,np.float32).reshape(-1,4,3);GA=np.array(m.ga,np.float32);GT=np.array(m.gt);S_=np.array([cuad_pantalla(p) for p in PANT],np.float32);R_=np.array(m.r,np.float32).reshape(-1,4,3);RT=np.array(m.rt)
    todo=escena(m,Q,A,G_,GA,S_);n=normales(Q);ng=normales(G_)
    pl=m.plantas;PP=np.array([[p[1],p[2]+.35*p[4],p[3]] for p in pl],np.float32);sp=np.zeros((len(PP)*2,12),np.float32);sp[:len(PP),:3]=PP;sp[len(PP):,:3]=PP;sp[:len(PP),4]=1;sp[len(PP):,4]=-1;sp[:,6]=.25;sp[:,11]=.25
    # sondas para autos, gente, palmeras y arboles
    gx=np.arange(-18,18.1,2.);gy=np.array([.6,2.5,5.,8.,12.]);gz=np.arange(-264,60.1,3.);GZ,GY,GX=np.meshgrid(gz,gy,gx,indexing='ij');SO=np.stack([GX,GY,GZ],-1).reshape(-1,3).astype(np.float32);ss=np.zeros((len(SO)*2,12),np.float32);ss[:len(SO),:3]=SO;ss[len(SO):,:3]=SO;ss[:len(SO),4]=1;ss[len(SO):,4]=-1;ss[:,6]=.5;ss[:,11]=.5
    s=np.concatenate([muestras(Q,n),muestras(G_,ng),sp,ss]);o=hornea(s,NV);k0=len(Q)*4;k1=k0+len(G_)*4;k2=k1+len(sp);oq=o[:k0];og=o[k0:k1];op=o[k1:k2];os_=o[k2:]
    op=(op[:len(PP)]*.65+op[len(PP):]*.35);os_=(os_[:len(SO)]*.6+os_[len(SO):]*.4)
    p4=Q.reshape(-1,3);n4=np.repeat(n,4,0);oq=soldar(p4,n4,oq)
    # --- separar suelo
    mt=A[:,0].astype(int);esS=(n[:,1]>.9)&((A[:,5]==5)|(np.isin(mt,list(SUELOS))&np.isin(T,['suelo','veredas','plaza'])&((Q[:,:,1].max(1)<.2))))
    J={'escala':ESC.tolist(),'origen':ORI.tolist(),'paso':PASO,'lm':[LX0,LX1,LZ0,LZ1],'grupos':{},'pantallas':[dict(id=p[0],pos=p[1],rot=p[2],w=p[3],h=p[4],size=p[5],montaje=p[6]) for p in PANT],'letreros':[],'halos':[list(map(float,h)) for h in m.halos],'palmeras':[list(map(float,p)) for p in m.palmeras],'arboles':[list(map(float,p)) for p in m.arboles],'autos':[list(map(float,p)) for p in m.autos]}
    for nom,p,al,cen in((x[0],x[1],x[4],x[6]) for x in m.letreros):J['letreros'].append(dict(t=nom,p=[float(v) for v in p],n=[float(cen[i]-0) for i in range(3)],a=float(al)))
    # direccion de cada letrero: normal = f(0,0,1)-f(0,0,0)
    for d,x in zip(J['letreros'],m.letreros):
        nrm=np.array(x[6])-np.array(x[3]);d['n']=[float(v) for v in nrm]
    def trozos(tr,Qz):
        z=Qz[:,:,2].mean(1);largo=np.isin(tr,['suelo','veredas','paseo','mobiliario','pantallas']);b=np.floor((z+264)/45).astype(int);return np.array([f'{a}:{c}' if l else a for a,c,l in zip(tr,b,largo)])
    def guarda(nom,buf,paso_b,ids,Qs):
        u=np.unique(ids);ix=[];tab=[];c=0
        for k in u:
            s=np.nonzero(ids==k)[0];b=s[:,None]*4+np.array([0,1,2,0,2,3])[None];ix.append(b.reshape(-1));pts=Qs[s].reshape(-1,3);lo,hi=pts.min(0),pts.max(0);cc=(lo+hi)/2;tab.append([str(k),int(c),int(b.size),*[round(float(v),2) for v in cc],round(float(np.linalg.norm(hi-cc)),2)]);c+=b.size
        ix=np.concatenate(ix).astype(np.uint32);buf.tofile(RAW+nom+'.v');ix.tofile(RAW+nom+'.i');J['grupos'][nom]=dict(vertices=len(buf)//paso_b,paso=paso_b,indices=len(ix),trozos=tab);print(nom,len(buf)//paso_b,'vert',len(ix)//3,'tri',len(u),'trozos')
    def arma(sel,suelo=False):
        v=np.nonzero(np.repeat(sel,4))[0];i=v//4;p=p4[v];nn=n4[v];L5=cod(oq[v]);ma=A[i,0].astype(int);ti=A[i,5].astype(int)
        if suelo:w=np.array([SUELOS.get(v,0) for v in ma]);w=np.where(ti==5,7,w)
        else:w=ma+ti*32
        b=np.zeros((len(p),20),np.uint8);b[:,0:8]=pos16(p,w).view(np.uint8).reshape(-1,8);b[:,8:10]=octa(nn);b[:,10]=L5[:,4];b[:,11]=np.clip(A[i,4]*255,0,255)
        if suelo:
            y=p[:,1];b[:,10]=np.where(ti==5,3,np.where((y>.1505)&(y<.2),np.clip(np.round((y-.15)/.003),0,5),0))
        tn=A[i,1:4]*.5;b[:,12:15]=np.clip(np.sqrt(np.clip(tn,0,1))*255+.5,0,255);b[:,15]=0;b[:,16:20]=L5[:,:4];return b.reshape(-1)
    tr=trozos(T,Q);guarda('opaco',arma(~esS),20,tr[~esS],Q[~esS])
    # el suelo usa mapa de luz: vuelve a sus piezas enteras
    ui=np.unique(I[esS]);Q0,A0,T0=q[ui],a[ui],t[ui];Qg,Ag,Tg,_=subdividir(Q0,A0,T0,60.)
    def suelo_():
        i=np.repeat(np.arange(len(Qg)),4);p=Qg.reshape(-1,3);ma=Ag[i,0].astype(int);ti=Ag[i,5].astype(int);w=np.where(ti==5,7,np.array([SUELOS.get(v,0) for v in ma]));b=np.zeros((len(p),20),np.uint8);b[:,0:8]=pos16(p,w).view(np.uint8).reshape(-1,8);b[:,8:10]=octa(np.repeat(normales(Qg),4,0));y=p[:,1];b[:,10]=np.where(ti==5,3,np.where((y>.1505)&(y<.2),np.clip(np.round((y-.15)/.003),0,5),0));b[:,11]=np.clip(Ag[i,4]*255,0,255);b[:,12:15]=np.clip(np.sqrt(np.clip(Ag[i,1:4]*.5,0,1))*255+.5,0,255);return b.reshape(-1)
    trg=trozos(Tg,Qg);guarda('suelo',suelo_(),20,trg,Qg)
    foco={}
    xs=np.arange(-3.,3.1,.75);zs=np.arange(-179.,40.,1.5);Xc,Zc=[v.reshape(-1) for v in np.meshgrid(xs,zs)];C=np.stack([Xc,np.full_like(Xc,1.8),Zc],1).astype(np.float32)
    for p in PANT:
        i_,(x,y,z),an,w,h=p[:5];c_,s_=math.cos(an),math.sin(an);n_=np.array([s_,0,c_]);uv=[(u,v) for u in(-.42,-.2,0,.2,.42) for v in(-.4,0,.4)];pts=np.array([[x+u*w*c_+.12*s_,y+v*h,z-u*w*s_+.12*c_] for u,v in uv],np.float32);d=np.array([x,y,z])-C;ds=np.linalg.norm(d,axis=1);fr=-(d@n_)/ds;ok=np.nonzero((fr>.25)&(ds<62)&(ds>5.2))[0]
        a_=np.repeat(C[ok],len(pts),0).astype(np.float32);b_=np.tile(pts,(len(ok),1)).astype(np.float32);o_=np.zeros(len(a_),np.uint8);L.tapados(len(a_),ap(a_),ap(b_),ap(o_));vis=1-o_.reshape(len(ok),-1).mean(1);tam=w*fr[ok]/ds[ok];alto=(y-1.8)/ds[ok];ideal=np.exp(-((np.arctan(tam)*57.3-(20 if w<3 else 25))/14)**2);pun=vis**2.2*(.35+.65*fr[ok])*(.25+ideal)*(1-.55*np.clip(alto-.34,0,1))
        k=ok[np.argmax(pun)];foco[i_]=[round(float(C[k,0]),2),round(float(C[k,2]),2),round(float(vis[np.argmax(pun)]),2),round(float(ds[k]),1)]
    J['foco']=foco;J['choques']=[[round(float(v),2) for v in c] for c in m.choques];print('foco',foco)
    # vidrio
    pg=G_.reshape(-1,3);ngo=np.repeat(ng,4,0);g4=np.repeat(GA,4,0);L5=cod(og);b=np.zeros((len(pg),28),np.uint8);b[:,0:8]=pos16(pg,0).view(np.uint8).reshape(-1,8);b[:,8:10]=octa(ngo);b[:,10]=g4[:,11];b[:,11]=g4[:,12]
    uv=GA[:,:8].reshape(-1,2);b[:,12:16]=np.clip(uv*32767+16384,0,65535).astype(np.uint16).view(np.uint8).reshape(-1,4)
    b[:,16]=np.clip(g4[:,8]*20,0,255);b[:,17]=np.clip(g4[:,9]*20,0,255);b[:,18]=np.clip(g4[:,10]*20,0,255);b[:,19]=g4[:,13];b[:,20:24]=L5[:,:4];b[:,24]=L5[:,4];guarda('vidrio',b.reshape(-1),28,GT,G_)
    # barandas
    pr=R_.reshape(-1,3);nr=np.repeat(normales(R_),4,0);b=np.zeros((len(pr),12),np.uint8);b[:,0:8]=pos16(pr,0).view(np.uint8).reshape(-1,8);b[:,8:10]=octa(nr);guarda('baranda',b.reshape(-1),12,RT,R_)
    # plantas
    tipos=['mata','pasto','flor','arbusto','colgante','buganvilia'];J['tiposPlanta']=tipos;P_=np.zeros((len(pl),12),np.float32);P_[:,0]=[tipos.index(p[0]) for p in pl];P_[:,1:7]=np.array([p[1:7] for p in pl],np.float32);P_[:,7:12]=cod(op)/255.;P_.tofile(RAW+'plantas.f32');J['plantas']=len(pl)
    cod(os_).reshape(len(gz),len(gy),len(gx),5).tofile(RAW+'sondas.u8');J['sondas']=dict(x=[float(gx[0]),2.,len(gx)],y=gy.tolist(),z=[float(gz[0]),3.,len(gz)])
    J['fondo']=[[round(float(v),2) for v in f] for f in m.fondo];J['monumento']={k:(v if not isinstance(v,tuple) else list(v)) for k,v in m.mon.items()};json.dump(J,open(RAW+'ciudad.json','w'),ensure_ascii=False)
    # --- mapa de luz del suelo
    if NS>0:
        up=(n[:,1]>.9)&(Q[:,:,1].max(1)<.2)&np.isin(T,['suelo','veredas','plaza']);H=altura_suelo(Q,n,up);ok=H>-50;W_,Hh=1024,4096
        jj,ii=np.nonzero(ok);sm=np.zeros((len(jj),12),np.float32);sm[:,0]=LX0+(ii+.5)/W_*(LX1-LX0);sm[:,1]=H[jj,ii]+.004;sm[:,2]=LZ0+(jj+.5)/Hh*(LZ1-LZ0);sm[:,4]=1;sm[:,6]=.06;sm[:,11]=.08;sm[:,0]-=.03;sm[:,2]-=.04
        ol=hornea(sm,NS);im=np.zeros((Hh,W_,5),np.float32);im[jj,ii]=ol[:,:5];np.save(RAW+'suelo_luz.npy',im);np.save(RAW+'suelo_ok.npy',ok)
        # suavizado guiado por altura + relleno
        w=ok.astype(np.float32);res=np.zeros_like(im)
        for c,sg in((0,1.6),(1,1.6),(2,1.3),(3,1.8),(4,2.2)):
            x=np.sqrt(np.maximum(im[:,:,c],0)/ESC[c]);x=cv2.bilateralFilter(x.astype(np.float32),7,.10,sg);num=cv2.GaussianBlur(x*w,(0,0),.9);den=cv2.GaussianBlur(w,(0,0),.9);y=np.where(den>.02,num/np.maximum(den,1e-3),0)
            f2=cv2.GaussianBlur(x*w,(0,0),6)/np.maximum(cv2.GaussianBlur(w,(0,0),6),1e-4);res[:,:,c]=np.where(ok,np.where(w>0,y,f2),f2)
        r8=(np.clip(res,0,1)*255+.5).astype(np.uint8);tira=np.concatenate([r8[:,:,c] for c in range(5)],1);cv2.imwrite(RAW+'suelo_luz.png',tira);cv2.imwrite('/tmp/lm.jpg',cv2.resize(tira,None,fx=.35,fy=.35,interpolation=cv2.INTER_AREA))
    print('total %.0fs'%(time.time()-t0))
