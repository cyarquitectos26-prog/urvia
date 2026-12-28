"""Texturas repetibles hechas desde cero: 16 materiales (512 px) y 6 suelos (1024 px) con relieve y brillo."""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import numpy as np,cv2,math
from scipy.spatial import cKDTree
N=1024
def ruido(b,seed,n=N,ax=1.,ay=1.,lo=0,hi=1e9):
    """ruido repetible 1/f^b con estiramiento y banda"""
    r=np.random.default_rng(seed);f=np.fft.rfft2(r.standard_normal((n,n)));ky=np.fft.fftfreq(n)[:,None]*n*ay;kx=np.fft.rfftfreq(n)[None]*n*ax;k=np.sqrt(kx*kx+ky*ky);k[0,0]=1
    w=k**(-b/2.)*((k>=lo)&(k<=hi));w[0,0]=0;x=np.fft.irfft2(f*w,(n,n));return (x/x.std()).astype(np.float32)
def voronoi(c,seed,n=N,jit=1.):
    """distancias y celda de un voronoi repetible con c x c celdas"""
    r=np.random.default_rng(seed);g=(np.stack(np.meshgrid(np.arange(c),np.arange(c),indexing='ij'),-1).reshape(-1,2)+.5+jit*(r.random((c*c,2))-.5))/c%1.
    y,x=np.mgrid[0:n,0:n];q=np.stack([(y+.5)/n,(x+.5)/n],-1).reshape(-1,2);d,i=cKDTree(g,boxsize=1.).query(q,k=2,workers=2);return d[:,0].reshape(n,n)*c,d[:,1].reshape(n,n)*c,i[:,0].reshape(n,n)
def s(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
Y,X=np.mgrid[0:N,0:N].astype(np.float32)
def aparejo(cols,filas,junta,trab=.5,seed=1,irr=0.):
    """celdas rectangulares trabadas: indice, distancia al borde (en celdas de alto), coords locales. junta en fraccion de alto"""
    v=Y/N*filas;f=np.floor(v).astype(int);u=X/N*cols+(f%2)*trab;c=np.floor(u).astype(int)%cols;fu=u-np.floor(u);fv=v-f;asp=filas/cols
    d=np.minimum(np.minimum(fu,1-fu)*asp,np.minimum(fv,1-fv));return f*cols+c,d,fu,fv
def rgb(c):return np.array(c,np.float32)[None,None]
def fin(col):return np.clip(col,0,1)
def lin2srgb(x):x=np.clip(x,0,1);return np.where(x<.0031308,12.92*x,1.055*x**(1/2.4)-.055)
def estuco():
    b=.92+.018*ruido(0,1,lo=60)+.018*ruido(2.4,2)+.010*ruido(1.2,3,lo=8);return np.repeat(b[...,None],3,2)*rgb([1,.995,.985])
def entablillado():
    k=16;v=Y/N*k;i=np.floor(v).astype(int);fv=v-i;r=np.random.default_rng(5);t=r.normal(0,.075,k)[i];veta=ruido(1.7,6,ay=1,ax=.06,lo=3)*.035
    b=.44*(1+t+veta+.05*ruido(2.2,7)+.02*ruido(0,8,lo=90));j=np.minimum(fv,1-fv);b*=1-.38*np.exp(-(j/.035)**2);b*=1+.10*np.exp(-((fv-.09)/.05)**2)
    d,_,c=voronoi(46,9);h=np.random.default_rng(10).random(46*46)[c];b*=1-.55*s(.13,.05,d)*(h>.90)
    x=(X/N*2)%1.;b*=1-.25*np.exp(-((np.minimum(x,1-x))/.004)**2)*(np.random.default_rng(3).random(k)[i]>.45)
    return b[...,None]*rgb([1.,.985,.955])
def concreto():
    n1=ruido(2.6,11);b=.47*(1+.075*n1+.03*ruido(1.4,12,lo=10)+.018*ruido(0,13,lo=100));d,_,c=voronoi(60,14);h=np.random.default_rng(15).random(3600)[c];b*=1-.5*s(.14,.06,d)*(h>.93)
    u=(X/N*2)%1.;v=(Y/N*2)%1.;j=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v));b*=1-.55*np.exp(-(j/.0045)**2);b*=1-.06*np.exp(-(j/.03)**2)
    for a in(.18,.82):
        for e in(.2,.8):
            q=np.hypot(u-a,v-e);b*=1-.62*s(.0105,.0075,q);b*=1+.10*np.exp(-((q-.0135)/.0025)**2)
    return b[...,None]*rgb([1.,.99,.965])
def ladrillo():
    i,d,fu,fv=aparejo(8,28,.17,seed=2);r=np.random.default_rng(20);n=8*28;t=r.random(n)[i];h=r.normal(0,1,n)[i]
    A,B,C=rgb([.47,.205,.125]),rgb([.36,.140,.090]),rgb([.55,.285,.175]);t=t[...,None];col=np.where(t<.6,A+(B-A)*(t/.6),A+(C-A)*((t-.6)/.4))*(1+.07*h[...,None])
    col=col*(1+.07*ruido(1.5,21,lo=12)+.05*ruido(0,22,lo=80))[...,None];q=d+.018*ruido(1.0,23,lo=20)
    m=s(.105,.075,q)[...,None];mor=rgb([.52,.49,.44])*(1+.05*ruido(1,24,lo=30))[...,None];col=col*(1-.25*np.exp(-((q-.12)/.05)**2))[...,None]
    sh=(1-.35*s(.85,1.,fv))[...,None];return (col*(1-m)+mor*m*sh)*(1+.035*ruido(2.6,25))[...,None]
def madera():
    k=16;u=X/N*k;i=np.floor(u).astype(int);fu=u-i;r=np.random.default_rng(30);t=r.normal(0,.13,k)[i];o=r.random(k)[i]*37
    g=np.zeros((N,N),np.float32)
    v1=ruido(2.0,31,ax=1.,ay=.05,lo=2);v2=ruido(1.2,32,ax=1.,ay=.03,lo=24);an=np.sin((fu*7+v1*1.1+o)*6.28)*.5
    b=1+t+.10*an+.09*v2+.03*ruido(0,33,ax=1.,ay=.12,lo=90);col=rgb([.40,.225,.125])*b[...,None];col=col*(1+rgb([.05,0,-.05])*v1[...,None]);j=np.minimum(fu,1-fu);return col*(1-.72*np.exp(-(j/.028)**2))[...,None]
def travertino():
    i,d,fu,fv=aparejo(2,4,.0,trab=.5);r=np.random.default_rng(40);t=r.normal(0,.045,8)[i];off=(r.random(8)*N).astype(int)[i]
    v=ruido(1.9,41,ax=.12,ay=1.,lo=2);v=v[(Y.astype(int)+off)%N,X.astype(int)];b=.68*(1+t+.055*v+.018*ruido(0,42,lo=80));p=ruido(1.0,43,ax=.35,ay=1.,lo=30);b*=1-.22*s(2.1,2.8,p);b*=1-.42*np.exp(-(d/.010)**2)
    col=b[...,None]*rgb([1.,.93,.82]);return col*(1+rgb([.0,-.012,-.035])*v[...,None])
def metal():
    b=.90+.010*ruido(1,45,lo=20)+.012*ruido(2.5,46);return np.repeat(b[...,None],3,2)
def granito(n=N,ret=False):
    i,d,fu,fv=aparejo(4,8,.0,trab=.5);r=np.random.default_rng(50);t=r.normal(0,.085,32)[i];c1,_,a=voronoi(200,51);g=r.random(40000)[a]
    b=.385*(1+t)*(1+.05*ruido(1.6,52,lo=6));mot=np.where(g<.16,-.42,np.where(g>.80,.34,(g-.5)*.18));b=b*(1+mot*.62)*(1+.03*ruido(0,53,lo=150))
    j=np.exp(-(d/.020)**2);h=.5+.012*ruido(0,54,lo=100)+.02*t/.085*.5-.42*np.exp(-(d/.028)**2)+.10*np.minimum(d/.06,1);b*=1-.62*j;b*=1-.08*np.exp(-(d/.09)**2)
    col=b[...,None]*rgb([1.,.985,.95]);tw=r.normal(0,.02,32)[i];col=col*(1+rgb([1,0,-1])*tw[...,None])
    ro=.42+.10*r.random(32)[i]+.06*ruido(1.5,55,lo=8)+.35*j
    return (col,h,ro) if ret else col
def loseta(ret=False):
    c=6;u=X/N*c;v=Y/N*c;i=(np.floor(v).astype(int)*c+np.floor(u).astype(int));fu=u%1;fv=v%1;r=np.random.default_rng(60);t=r.normal(0,.055,36)[i]
    d=np.minimum(np.minimum(fu,1-fu),np.minimum(fv,1-fv));k=5;su=(fu*k)%1;g=np.minimum(su,1-su);sv=(fv*k)%1;g2=np.minimum(sv,1-sv);ori=((np.floor(u)+np.floor(v)).astype(int)%2).astype(bool)
    gr=np.where(ori,g,g2);b=.44*(1+t+.045*ruido(1.8,61,lo=4)+.045*ruido(0,62,lo=90));gm=np.exp(-(gr/.085)**2)*(d>.05);j=np.exp(-(d/.016)**2);b*=(1-.24*gm)*(1-.55*j)
    d2,_,q=voronoi(70,63);hh=r.random(4900)[q];b*=1-.35*s(.16,.08,d2)*(hh>.95);b*=1+.05*ruido(2.8,64)
    col=b[...,None]*rgb([1.,.98,.94]);h=.6-.22*gm-.4*j+.02*ruido(0,65,lo=80);return (col,h,.72+.1*gm+.05*ruido(1.5,66)) if ret else col
def cesped(ret=False):
    r=np.random.default_rng(70);im=np.full((N,N,3),(.030,.050,.016),np.float32);hh=np.zeros((N,N),np.float32)
    for capa in range(7):
        n=5200;x=r.random(n)*N;y=r.random(n)*N;a=r.random(n)*6.283;l=r.uniform(9,24,n);z=.35+.65*capa/6;tn=r.random(n)
        for k in range(n):
            t=tn[k];c=np.array([.085+.10*t,.165+.11*t,.035+.03*t])*z*(.75+.5*r.random());p=(x[k],y[k]);q=(x[k]+math.cos(a[k])*l[k],y[k]+math.sin(a[k])*l[k])
            for ox in(-N,0,N):
                for oy in(-N,0,N):
                    if -30<p[0]+ox<N+30 and -30<p[1]+oy<N+30:cv2.line(im,(int((p[0]+ox)*8),int((p[1]+oy)*8)),(int((q[0]+ox)*8),int((q[1]+oy)*8)),c.tolist(),2,cv2.LINE_AA,3)
    im*=(1+.16*ruido(2.4,71))[...,None];im*=1+rgb([.10,.02,-.02])*ruido(2.2,72)[...,None]
    return (im,cv2.GaussianBlur(im[...,1],(0,0),1.2)*3,np.full((N,N),.95,np.float32)) if ret else im
def pastelero():
    c=10;u=X/N*c;v=Y/N*c;i=(np.floor(v).astype(int)*c+np.floor(u).astype(int));fu=u%1;fv=v%1;r=np.random.default_rng(80);t=r.normal(0,.10,c*c)[i];d=np.minimum(np.minimum(fu,1-fu),np.minimum(fv,1-fv))
    col=rgb([.45,.255,.17])*(1+t+.07*ruido(1.8,81,lo=4)+.04*ruido(0,82,lo=80))[...,None];ef=s(.4,1.8,ruido(2.2,83))[...,None]*.45;col=col*(1-ef)+rgb([.50,.44,.38])*ef;m=s(.05,.03,d)[...,None];return col*(1-m)+rgb([.44,.41,.37])*m
def tierra():
    d,e,c=voronoi(64,90);r=np.random.default_rng(91);t=r.random(4096)[c];b=(.45+.9*t)*s(0,.25,e-d);col=rgb([.155,.100,.065])*b[...,None];col=col*(1+.2*ruido(1.6,92,lo=6))[...,None];return col+rgb([.018,.012,.008])
def asfalto(ret=False):
    d,e,c=voronoi(300,100);r=np.random.default_rng(101);t=r.random(90000)[c];pie=s(.62,.35,d);tono=np.where(t>.86,.165,np.where(t<.2,.05,.078+.05*t))
    b=.040+(tono-.040)*pie;b*=1+.10*ruido(2.2,102)+.07*ruido(1.2,103,lo=8);col=b[...,None]*rgb([1.,1.,1.02]);h=.35+.5*pie*(.5+.5*t)+.05*ruido(1,104,lo=20)
    return (col,h,.66+.16*(1-pie)+.05*ruido(1.6,105)) if ret else col
def vieja():
    b=.90*(1+.030*ruido(2.4,110)+.012*ruido(0,111,lo=70));esc=ruido(1.8,112,ax=1.,ay=.05,lo=2);b*=1-.055*s(.3,2.2,esc);man=ruido(2.1,113,lo=3);b*=1-.07*s(.9,2.,man);b*=1+.05*s(1.1,1.5,-man);return np.repeat(b[...,None],3,2)*rgb([1,.99,.97])
def grava():
    d,e,c=voronoi(72,120);t=np.random.default_rng(121).random(5184)[c];b=(.30+.38*t)*(.35+.65*s(0,.3,e-d));return b[...,None]*rgb([1.,.97,.91])
def celosia():
    k=9;a=(X+Y)/N*k;b_=(X-Y)/N*k;fa=np.abs(a%1-.5)*2;fb=np.abs(b_%1-.5)*2;p=s(.50,.58,fa);q=s(.50,.58,fb);m=np.maximum(p,q);g=1+.10*ruido(1.4,130,lo=10);top=(p>=q)*1.;b=(.055+m*(.62+.18*top))*g;col=b[...,None]*rgb([.58,.36,.22]);return col*(1-.35*(1-m))[...,None]
if __name__=='__main__':
    import sys;D=(RAIZ+'tex/')
    fs=[estuco,entablillado,concreto,ladrillo,madera,travertino,metal,granito,loseta,cesped,pastelero,tierra,asfalto,vieja,grava,celosia];im=[]
    for f in fs:
        c=f().astype(np.float32);c=cv2.resize(np.clip(c,0,1),(512,512),interpolation=cv2.INTER_AREA);im.append(c);print(f.__name__,c.mean((0,1)).round(3))
    np.save(D+'medios.npy',np.array([c.mean((0,1)) for c in im]))
    T=np.concatenate([ (lin2srgb(c)*255+.5).astype(np.uint8) for c in im]);cv2.imwrite(D+'materiales.png',T[:,:,::-1])
    hoja=np.concatenate([np.concatenate(im[i:i+8],1) for i in(0,8)]);cv2.imwrite('/tmp/mat.jpg',(lin2srgb(hoja)*255).astype(np.uint8)[:,:,::-1][::2,::2])
    # suelos con relieve: color (sRGB) y (nx,ny,alto,rug)
    def paquete(c,h,ro,k):
        h=h.astype(np.float32);dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=1/np.sqrt(dx*dx+dy*dy+1);return (lin2srgb(np.clip(c,0,1))*255+.5).astype(np.uint8),(np.clip(np.stack([-dx*l*.5+.5,-dy*l*.5+.5,np.clip(h,0,1),np.clip(ro,0,1)],-1),0,1)*255+.5).astype(np.uint8)
    A=paquete(*asfalto(True),2.2);G=paquete(*granito(ret=True),2.6);LO=paquete(*loseta(True),2.6);TR=travertino();rt=.36+.2*ruido(1.5,140,lo=6)*.3;i,d,_,_=aparejo(2,4,0);hT=.5-.4*np.exp(-(d/.012)**2)+.01*ruido(0,141,lo=60);TV=paquete(TR,hT,rt,2.5);CE=paquete(*cesped(True),1.5)
    lst=[A,G,LO,TV,CE];cv2.imwrite(D+'suelos_c.png',np.concatenate([a[0] for a in lst])[:,:,::-1]);n=np.concatenate([a[1] for a in lst]);cv2.imwrite(D+'suelos_n.png',n[:,:,[1,0]].repeat(1,2)[:,:,[0,1]] if 0 else np.dstack([n[:,:,3],n[:,:,1],n[:,:,0]])) # BGR=(rug,ny,nx)
    cv2.imwrite('/tmp/suelos.jpg',np.concatenate([np.concatenate([cv2.resize(a[0][:,:,::-1],(512,512)),cv2.resize(np.dstack([a[1][:,:,3],a[1][:,:,1],a[1][:,:,0]]),(512,512))]) for a in lst],1))
