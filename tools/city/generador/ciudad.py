"""Plano general de la avenida, pantallas y ensamblaje."""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import sys,time,json,math,random
from calle import *
R=lambda s:random.Random(s)
G=math.radians
# --- pantallas: id, pos, rot, ancho, alto, tamano, montaje
PANT=[
 ('A01',(-24.3,18.9,-11.70),0,12.4,9.3,'mega','medianera'),
 ('A02',( 23.9,15.6,-13.70),0,11.8,6.64,'wide','medianera'),
 ('A03',( 3.95,2.65,10.2),G(-14),2.3,4.1,'corner','totem'),
 ('A04',(-25.4,14.6,-49.70),0,14.4,9.0,'mega','medianera'),
 ('A05',( 25.4,15.9,-51.6),0,13.0,7.3,'wide','azotea'),
 ('A06',( 14.75,10.6,-29.0),G(-58),8.6,4.85,'video','cuna'),
 ('A07',( 25.4,19.2,-65.70),0,13.2,9.9,'mega','medianera'),
 ('A08',(-14.75,9.4,-61.5),G(58),8.4,5.6,'wide','cuna'),
 ('A09',(-3.95,2.65,-59.6),G(14),2.3,4.1,'corner','totem'),
 ('A10',(-25.4,18.4,-87.70),0,13.2,9.9,'mega','medianera'),
 ('A11',( 14.75,9.6,-79.0),G(-58),8.4,5.6,'wide','cuna'),
 ('A12',( 14.9,5.9,-96.0),G(-52),8.6,5.7,'corner','valla'),
 ('A13',( 25.4,14.8,-127.70),0,14.4,9.0,'mega','medianera'),
 ('A14',(-14.75,9.8,-103.0),G(58),8.4,5.6,'wide','cuna'),
 ('A15',(-3.95,2.65,-111.0),G(14),2.3,4.1,'video','totem'),
 ('A16',(-25.4,18.9,-145.70),0,13.2,9.9,'mega','medianera'),
 ('A17',( 14.75,9.4,-141.0),G(-58),8.4,5.6,'wide','cuna'),
 ('A18',( 3.95,2.65,-137.3),G(-14),2.3,4.1,'corner','totem'),
 ('A19',( 25.4,17.6,-163.70),0,13.2,9.9,'mega','medianera'),
 ('A20',(-14.75,9.4,-163.0),G(58),8.4,5.6,'wide','cuna'),
 ('A21',(-3.95,2.65,-168.5),G(14),2.3,4.1,'corner','totem')]
def soporte(m,p):
    i,(x,y,z),a,w,h,tam,mon=p;m.trozo='pantallas';marco_pantalla(m,dict(pos=(x,y,z),rot=a,w=w,h=h));s=1 if x>0 else -1;N=(.05,.05,.055)
    if mon=='totem':
        c,sn=math.cos(a),math.sin(a);f=marco((x-(w/2+.12)*c,.15,z+(w/2+.12)*sn),(c,-sn),(sn,c));m.caja(f,-.06,w+.30,0,.32,-.5,.18,2,(1.0,.98,.95),'flrtb');m.caja(f,0,w+.24,.32,y-h/2-.15,-.32,.05,6,N,'flrtb');m.caja(f,0,w+.24,.32,y+h/2+.05,-.36,-.30,6,N,'flrtb')
    elif mon=='cuna': # prisma de acero anclado a la fachada
        c,sn=math.cos(a),math.sin(a);p0=(x-w/2*c,z+w/2*sn);p1=(x+w/2*c,z-w/2*sn);ext,inn=(p0,p1) if abs(p0[0])<abs(p1[0]) else (p1,p0);xf=s*17.05;y0,y1=y-h/2-.16,y+h/2+.16
        bx,bz=math.sin(a)*-.32,math.cos(a)*-.32
        A=(ext[0]+bx,ext[1]+bz);B=(inn[0]+bx,inn[1]+bz);C=(xf,A[1]-.2);D=(xf,B[1])
        for (P,Q) in((A,C),):
            q=[(P[0],y0,P[1]),(Q[0],y0,Q[1]),(Q[0],y1,Q[1]),(P[0],y1,P[1])];m.quad(*(q if s<0 else q[::-1]),6,(.10,.10,.105),.5)
        for yy,up in((y1,1),(y0,0)):
            q=[(A[0],yy,A[1]),(B[0],yy,B[1]),(D[0],yy,D[1]),(C[0],yy,C[1])]
            import numpy as np
            n=np.cross(np.array(q[1])-np.array(q[0]),np.array(q[2])-np.array(q[0]))[1];m.quad(*(q if (n>0)==bool(up) else q[::-1]),6,(.10,.10,.105),.5)
    elif mon=='azotea':
        for k in range(5):
            xx=x-w/2+w*k/4;m.cajaw(xx-.09,xx+.09,10.9,y+h/2,z-.62,z-.44,6,N,'flrb');m.tubo((xx,10.9,z-3.0),(xx,y+h*.25,z-.6),.07,.07,6,6,N);m.cajaw(xx-.07,xx+.07,y-h/2-.35,y-h/2-.2,z-3,z-.4,6,N,'flrtdb')
        for yy in(y-h/4,y+h/4):m.cajaw(x-w/2,x+w/2,yy-.07,yy+.07,z-.62,z-.48,6,N,'flrtdb')
    elif mon=='valla':
        c,sn=math.cos(a),math.sin(a)
        for u in(-.32,.32):
            px,pz=x+u*w*c-.35*sn,z-u*w*sn-.35*c;m.cajaw(px-.13,px+.13,.1,y+h/2,pz-.13,pz+.13,6,N,'flrb')
    elif mon=='medianera': # pasarela de mantenimiento y reflectores
        zz=z;m.cajaw(x-w/2-.2,x+w/2+.2,y-h/2-.62,y-h/2-.56,zz-.3,zz+.55,6,N,'flrtdb')
        for k in range(9):xx=x-w/2+w*k/8;m.cajaw(xx-.02,xx+.02,y-h/2-.56,y-h/2-.16+.25,zz+.5,zz+.54,6,N,'flrb')
        m.cajaw(x-w/2-.2,x+w/2+.2,y-h/2+.05,y-h/2+.09,zz+.5,zz+.54,6,N,'flrtdb')
TI=dict
def edificios(m):
    P=SUV
    def alto(id_,lado,z0,z1,H,n,h,fr,mas=None,menos=None,muro=P['blanco'],mat=0,partes=None,xb=34.,seed=1,terr=True,desde_mas=0.,desde_menos=0.,mas_baja=None,menos_baja=None,xf=17.):
        m.trozo=id_;rng=R(seed);xa=lado*xf;xb=lado*xb;c=caras_edificio(lado,xa,xb,z0,z1,.15);top=H+n*h
        f,L=c['frente'];f_baja(m,f,L,H,rng,partes,muro if mat==0 else UNO,mat);fr(m,f,L,H,n,h,rng)
        for k,fn,ds,bj in(('mas',mas,desde_mas,mas_baja),('menos',menos,desde_menos,menos_baja)):
            g,G_=c[k]
            if fn is None:f_ciega(m,g,G_,0,top,rng,muro if mat==0 else UNO,mat,desde=ds)
            else:
                if ds<H:f_baja(m,g,G_,H,rng,bj or [('muro',1,{})],muro if mat==0 else UNO,mat)
                fn(m,g,G_,H,n,h,rng,ds)
        g,G_=c['fondo'];m.plano(g,0,G_,0,H,0,0,P['hueso']);f_fondo(m,g,G_,H,n,h,rng,muro if mat==0 else P['hueso'])
        y=top+.15;c2=caras_edificio(lado,xa,xb,z0,z1,0);coronar(m,c2,y,muro if mat==0 else UNO,mat);lo,hi=min(xa,xb),max(xa,xb);azotea(m,lo,hi,z0,z1,y,rng,lado,terraza=terr)
        nucleo(m,min(xa+lado*2.9,xb-lado*.35),max(xa+lado*2.9,xb-lado*.35),z0+.9,z1-.9,y-.3);return y
    T,C,LO,MU,CO,OF='tienda','cafe','lobby','muro','cochera','oficina'
    # ---- izquierda
    alto('L0',-1,8,40,4.6,9,2.95,lambda m,f,L,H,n,h,r:f_balcones(m,f,L,H,n,h,r),seed=11,partes=[(T,3,TI(letrero='LIBRERÍA',int=LIBROS)),(LO,2.2,{}),(T,3,TI(letrero='FLORES',toldo=P['verde'])),(CO,2.6,{}),(T,2.6,TI(letrero='BARBERÍA'))],desde_menos=0.)
    m.trozo='L1';casona(m,-1,-17,-34,-12,8,R(3),(.60,.13,.085),letrero='CAFÉ')
    alto('L2',-1,-38,-12,4.7,12,2.95,lambda m,f,L,H,n,h,r:f_reticula(m,f,L,H,n,h,r),mat=1,seed=5,desde_mas=8.6,menos=lambda m,f,L,H,n,h,r,d:f_reticula(m,f,L,H,n,h,r,desde=d),partes=[(LO,2.4,TI(letrero='ALAMEDA 1240',altoL=.3)),(OF,3,TI(letrero='CY/A ARQUITECTOS',altoL=.42)),(CO,2.4,{}),(T,2.6,TI(letrero='GALERÍA'))],menos_baja=[(MU,1,{}),(T,2,TI(letrero='BODEGA')),(MU,1,{})])
    alto('L3',-1,-70,-50,4.6,9,3.0,lambda m,f,L,H,n,h,r:f_celosia(m,f,L,H,n,h,r),muro=P['hueso'],seed=8,partes=[(C,3,TI(letrero='PANADERÍA',toldo=(.62,.30,.16),rayas=True,mesas=True)),(LO,2,{}),(T,2.6,TI(letrero='FARMACIA'))],mas_baja=[(MU,1.,{}),(C,2.2,TI(toldo=(.62,.30,.16),rayas=True)),(MU,1.,{})],mas=lambda m,f,L,H,n,h,r,d:f_ciega(m,f,L,H,H+n*h,r,P['hueso'],0,desde=H))
    m.trozo='L4';local_bajo(m,-1,-17,-34,-88,-70,R(21),pisos=2,partes=[(C,3,TI(letrero='CEVICHERÍA',toldo=(.12,.30,.42),mesas=True,macetas=True)),(C,3,TI(mesas=True)),(MU,.5,{})],H=4.7,h=3.5)
    alto('L5',-1,-116,-88,5.4,13,3.6,lambda m,f,L,H,n,h,r:f_vidrio(m,f,L,H,n,h,r),muro=(.13,.14,.15),seed=13,desde_mas=8.,menos=lambda m,f,L,H,n,h,r,d:f_vidrio(m,f,L,H,n,h,r,desde=d),partes=[(LO,3,TI(prof=-2.,luz=3.6)),(OF,3,TI(letrero='COWORK',int=OFI,luz=3.)),(LO,3,TI(prof=-2.))],menos_baja=[(LO,1,{}),(LO,1,{})],terr=False)
    m.trozo='L6';casona(m,-1,-17,-34,-146,-128,R(33),(.10,.24,.42),cajon=None,int1=LIBROS,letrero='GALERÍA DE ARTE',enred=True)
    alto('L7',-1,-182,-146,4.6,14,3.0,lambda m,f,L,H,n,h,r:f_balcones(m,f,L,H,n,h,r,muro=P['blanco'],madera=True,prox=1.45),seed=17,desde_mas=8.4,menos=lambda m,f,L,H,n,h,r,d:f_balcones(m,f,L,H,n,h,r,desde=d),partes=[(LO,3,TI(prof=-1.5)),(T,3,TI(letrero='HELADERÍA',toldo=(.72,.42,.36))),(CO,2.4,{}),(C,3.4,TI(letrero='MIRADOR',mesas=True))],menos_baja=[(C,2,TI(mesas=True)),(C,2,{})])
    # ---- derecha
    alto('R0',1,6,40,4.5,8,3.0,lambda m,f,L,H,n,h,r:f_ladrillo(m,f,L,H,n,h,r),mat=3,seed=23,partes=[(T,3,TI(letrero='ÓPTICA')),(LO,2,{}),(T,3,TI(letrero='ESTUDIO',int=OFI)),(CO,2.4,{}),(C,3,TI(letrero='PIZZERÍA',toldo=(.55,.12,.08),mesas=True))])
    m.trozo='R1';pabellon(m,1,17,34,-14,6,R(4))
    alto('R2',1,-38,-14,4.7,11,3.0,lambda m,f,L,H,n,h,r:f_celosia(m,f,L,H,n,h,r,borde=P['blanco'],cubre=.42),seed=29,desde_mas=8.3,menos=lambda m,f,L,H,n,h,r,d:f_celosia(m,f,L,H,n,h,r,borde=P['blanco'],desde=d),partes=[(T,3,TI(letrero='MUEBLES',int=SHOW)),(LO,2.2,{}),(CO,2.3,{}),(OF,3,TI(letrero='INMOBILIARIA',altoL=.42))],menos_baja=[(MU,1,{}),(T,2,TI(letrero='DECORACIÓN')),(MU,1,{})])
    m.trozo='R3';local_bajo(m,1,17,34,-66,-50,R(41),pisos=3,terraza=False,muro=(.72,.44,.15),mat=13,partes=[(C,4,TI(letrero='CAFÉ BAR',toldo=P['verde'],mesas=True)),(T,2.4,TI(letrero='VINOS'))],H=4.6,h=3.05,esq='mas')
    alto('R4',1,-90,-66,4.6,12,2.95,lambda m,f,L,H,n,h,r:f_balcones(m,f,L,H,n,h,r,muro=P['hueso'],met=P['bronce'],prox=1.1,alterno=True),muro=P['hueso'],seed=31,desde_mas=10.4,partes=[(T,3,TI(letrero='MODA')),(LO,2.4,{}),(T,3,TI(letrero='CHOCOLATES',toldo=(.30,.17,.11))),(CO,2.4,{})])
    m.trozo='R5';tobra=obra(m,1,17,34,-116,-90,R(37));m.trozo='grua';grua(m,31.5,-108.,54,1,giro=2.35);valla_obra(m,-116,-90)
    alto('R6',1,-152,-128,4.6,8,3.0,lambda m,f,L,H,n,h,r:f_racional(m,f,L,H,n,h,r),seed=43,partes=[(T,3,TI(letrero='BODEGA')),(LO,2,{}),(T,3,TI(letrero='JUGUERÍA',toldo=(.82,.50,.10),rayas=True)),(CO,2.3,{})],mas=lambda m,f,L,H,n,h,r,d:f_ciega(m,f,L,H,H+n*h,r,P['blanco'],0,desde=H),menos=lambda m,f,L,H,n,h,r,d:f_ciega(m,f,L,H,H+n*h,r,P['blanco'],0,desde=H),mas_baja=[(MU,1,{}),(T,2,{}),(MU,1,{})])
    m.trozo='R7';local_bajo(m,1,17,34,-164,-152,R(47),pisos=2,terraza=True,muro=UNO,mat=3,partes=[(T,3,TI(letrero='LIBROS Y CAFÉ',int=LIBROS,altoL=.38,macetas=True)),(LO,1.6,{})],H=4.5,h=3.3)
    alto('R8',1,-182,-164,4.6,13,2.95,lambda m,f,L,H,n,h,r:f_reticula(m,f,L,H,n,h,r,conc=(1.55,1.5,1.4),mat=2,bay=4.4,verde=.34),mat=2,seed=53,desde_mas=7.8,menos=lambda m,f,L,H,n,h,r,d:f_reticula(m,f,L,H,n,h,r,conc=(1.55,1.5,1.4),mat=2,desde=d),partes=[(LO,3,TI(prof=-1.2)),(C,3,TI(letrero='TERRAZA',mesas=True))],menos_baja=[(C,1,{}),(C,1,{})])
def valla_obra(m,z0,z1):
    """cerco de obra con paneles"""
    x=16.75;n=9;f=marco((x,.15,z0),(0,1),(-1,0));L=z1-z0
    for i in range(n):
        a,b=L*i/n,L*(i+1)/n;t=(.075,.145,.21) if i not in(3,) else (.6,.6,.58);m.caja(f,a+.02,b-.02,0,2.9,-.05,0,0,t,'flrtb',.6)
    m.caja(f,0,L,2.9,3.0,-.08,.05,6,SUV['champan'],'flrtdb')
    m.letreros.append(('EN CONSTRUCCIÓN',f(L*.76,1.75,.03),f(1,0,0),f(0,0,0),.42,'R5',f(0,0,1)));m.letreros.append(('ENTREGA 2028',f(L*.76,1.15,.03),f(1,0,0),f(0,0,0),.26,'R5',f(0,0,1)))
def construir():
    m=Malla();rng=R(7);paseo=suelo(m,rng)
    libres=[(p[1][2],1 if p[1][0]>0 else -1) for p in PANT if p[6]=='totem']
    pal,mods=paseo_central(m,rng,paseo,libres)
    arb_libre=[(-36,-20,1),(-70,-52,-1),(-90,-70,1),(-102,-90,1),(-116,-94,-1),(-150,-132,1),(-172,-154,-1)]
    arb,autos=veredas(m,rng,arb_libre);pal+=plaza(m,rng);edificios(m)
    for p in PANT:soporte(m,p)
    m.palmeras=pal;m.arboles=arb;m.autos=autos;m.fondo=fondo_ciudad(R(99));m.mon=monumento(m);return m
if __name__=='__main__':
    t=time.time();m=construir();print('quads',len(m.q),'vidrios',len(m.g),'barandas',len(m.r),'plantas',len(m.plantas),'luces',len(m.luces),'palmeras',len(m.palmeras),'arboles',len(m.arboles),'autos',len(m.autos),'fondo',len(m.fondo),'%.1fs'%(time.time()-t))
    from collections import Counter
    c=Counter(m.t);print(c)
