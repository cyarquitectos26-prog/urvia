"""Deja listas las texturas para la web. Uso: empaca_tex.py ancho_cielo [cielos ya calculados en /tmp/cN.raw]"""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import numpy as np,cv2,sys,subprocess,os
from PIL import Image
D=(RAIZ+'tex/');W=(RAIZ+'web/pub/');AN=int(sys.argv[1]) if len(sys.argv)>1 else 2048
def g(a,n,q=86,**k):Image.fromarray(a).save(W+n,quality=q,method=6,**k);print(n,os.path.getsize(W+n)//1024,'K',a.shape)
rgb=lambda p:cv2.imread(p)[:,:,::-1]
if 'cielo' not in sys.argv:
    g(rgb(D+'materiales.png'),'materiales.webp',88);g(rgb(D+'suelos_c.png'),'suelos-color.webp',88);g(rgb(D+'suelos_n.png'),'suelos-relieve.webp',84)
    from texturas import ruido
    r=np.stack([ruido(2.0,201,n=512),ruido(1.7,202,n=512),ruido(2.3,203,n=512,lo=2)],-1);r=np.clip(r*.20+.5,0,1);g((r*255).astype(np.uint8),'ruido.webp',92)
    a=np.zeros((314*4,2048,3),np.uint8)
    for i in range(16):
        p=D+'int/%02d.png'%i
        if not os.path.exists(p):p=D+'int/00.png'
        a[(i//4)*314:(i//4+1)*314,(i%4)*512:(i%4+1)*512]=rgb(p)
    g(a,'interiores.webp',84)
    # olas: normales de un espectro direccional
    n=512;ky=np.fft.fftfreq(n)[:,None]*n;kx=np.fft.rfftfreq(n)[None]*n;k=np.hypot(kx,ky);k[0,0]=1;rg=np.random.default_rng(9);f=np.fft.rfft2(rg.standard_normal((n,n)));c=(kx*.35+ky*.94)/k;f*=k**-1.55*np.exp(-(3./k)**2)*np.exp(-(k/170)**2)*(.18+c*c);h=np.fft.irfft2(f,(n,n));h/=h.std();dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.9;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.9;l=1/np.sqrt(dx*dx+dy*dy+1)
    g(np.clip(np.stack([-dx*l*.5+.5,-dy*l*.5+.5,np.clip(h*.15+.5,0,1)],-1)*255,0,255).astype(np.uint8),'olas.webp',90)
    if os.path.exists((RAIZ+'out/suelo_luz.png')):
        t=cv2.imread((RAIZ+'out/suelo_luz.png'),0);c=[t[:,i*1024:(i+1)*1024] for i in range(5)];g(np.dstack([c[0],c[1],c[4]]),'luz-a.webp',90,exact=True);g(np.dstack([c[2],c[3],c[0]*0]),'luz-b.webp',90,exact=True)
# cielos: el azimut se reparte con el doble de detalle hacia el mar (u=.5+t/(1+|t|)/... igual que en los sombreadores)
G={'tarde':.03,'noche':.16,'dia':.10}
def rumbo(a):
    H,W=a.shape[:2];q=(np.arange(W)+.5)/W*2-1;t=np.abs(q)/(2-np.abs(q))*np.sign(q);x=((t*.5+.5)*W-.5).astype(np.float32);return cv2.remap(a,np.tile(x,(H,1)),np.tile(np.arange(H,dtype=np.float32)[:,None],(1,W)),cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
for m,n in enumerate(('tarde','noche','dia')):
    H=AN//4
    if n!='noche':a=np.fromfile('/tmp/cdf.raw' if n=='dia' else '/tmp/cts.raw',np.float32).reshape(1024,4096,3)
    else:a=rumbo(np.fromfile(f'/tmp/c{m}_4096.raw',np.float32).reshape(1024,4096,3))
    a=np.maximum(a[::-1],0)/G[n];e=np.sqrt(np.clip(1.02*a/(1+a),0,1)).astype(np.float32)
    if n!='noche':e=cv2.bilateralFilter(e,5,.045,1.2)
    if AN!=4096:e=cv2.resize(e,(AN,H),interpolation=cv2.INTER_AREA)
    r=np.random.default_rng(1).random(e.shape[:2])[...,None]-.5;g(np.clip(e*255+.5+r*.9,0,255).astype(np.uint8),f'cielo-{n}.webp',90)
