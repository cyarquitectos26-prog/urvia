import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import numpy as np,cv2
from PIL import Image
A=np.zeros((1024,2048,4),np.float32)
for i in range(8):A[(i//4)*512:(i//4+1)*512,(i%4)*512:(i%4+1)*512]=cv2.imread((f'{RAIZ}tex/pl/{i}.png'),-1)[:,:,[2,1,0,3]].astype(np.float32)/255
rgb,a=A[...,:3],A[...,3:]
# relleno de color bajo lo transparente, por celdas
for i in range(8):
    y,x=(i//4)*512,(i%4)*512;c=rgb[y:y+512,x:x+512];w=(a[y:y+512,x:x+512]>.6).astype(np.float32);acc=c*w;ww=w.copy();r=c.copy();lle=w[...,0]>0
    for s in(2,4,8,16,40,120):
        n=cv2.GaussianBlur(acc,(0,0),s);d=cv2.GaussianBlur(ww,(0,0),s)
        if d.ndim==2:d=d[...,None]
        m=(~lle)&(d[...,0]>.02);r[m]=(n/np.maximum(d,1e-5))[m];lle|=m
    rgb[y:y+512,x:x+512]=r
Image.fromarray((np.concatenate([rgb,a],-1)*255+.5).astype(np.uint8)).save((RAIZ+'web/pub/follaje.webp'),quality=86,method=6,exact=True)
import os;print(os.path.getsize((RAIZ+'web/pub/follaje.webp'))//1024,'K')
