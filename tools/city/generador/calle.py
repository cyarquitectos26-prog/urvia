"""Suelo, mobiliario, plaza del malecon, monumento y ciudad de fondo."""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import math,json,re
from singulares import *
X_PAS,X_BER,X_VER,X_FAC=5.2,13.4,13.4,17.0
CRUCES=[(-50.,-38.),(-128.,-116.)]
Z_FIN,Z_PLAZA=-182.,-194.
def suelo(m,rng):
    m.trozo='suelo';A=12
    # asfalto continuo
    m.piso(-X_VER,X_VER,Z_FIN-12,110,0,A)
    for (a,b) in CRUCES:
        for s in(-1,1):m.piso(min(s*X_VER,s*230),max(s*X_VER,s*230),a+2.4,b-2.4,0,A)
    for s in(-1,1):m.piso(min(s*X_VER,s*230),max(s*X_VER,s*230),Z_FIN-12,Z_FIN-2.4,0,A)
    m.trozo='veredas'
    sard=(1.05,1.03,1.0)
    def losa_v(x0,x1,z0,z1,mat,caras):
        m.piso(x0,x1,z0,z1,.15,mat);k=.16
        def bor(a0,a1,b0,b1):m.cajaw(a0,a1,0,.155,b0,b1,2,sard,'flrtb')
        if 'e' in caras:bor(x1-k,x1+.004,z0,z1)
        if 'o' in caras:bor(x0-.004,x0+k,z0,z1)
        if 's' in caras:bor(x0,x1,z1-k,z1+.004)
        if 'n' in caras:bor(x0,x1,z0-.004,z0+k)
    cortes=[(110.,-38.-2.4)]+[(-50.+2.4,-116.-2.4),(-128.+2.4,Z_FIN-2.4)]
    for z1,z0 in cortes:
        losa_v(X_VER,230,z0,z1,8,'o'+('s' if z1<100 else '')+'n');losa_v(-230,-X_VER,z0,z1,8,'e'+('s' if z1<100 else '')+'n')
    paseo=[(110.,-37.2),(-50.8,-115.2),(-128.8,-181.)]
    for z1,z0 in paseo:losa_v(-X_PAS,X_PAS,z0,z1,7,'eo'+('s' if z1<100 else '')+'n')
    # banda central mas clara y lineas de piedra oscura
    for z1,z0 in paseo:
        m.piso(-1.75,1.75,z0+.2,z1-.2,.156,5,(.92,.92,.92))
        for x in(-1.95,1.75):m.piso(x,x+.2,z0+.2,z1-.2,.159,7,(.42,.42,.44))
    # senalizacion
    B=(.82,.82,.80);h=.006;P=0
    def raya(x0,x1,z0,z1,t=B):m.piso(x0,x1,z0,z1,h,P,t,.8,5)
    for a,b in ((60.,-33.),(-55.,-111.),(-133.,-178.)):
        z=a
        while z-3>b:
            for s in(-1,1):raya(s*8.2-.06,s*8.2+.06,z-3,z)
            z-=7.5
        for s in(-1,1):
            raya(s*11.15-.05,s*11.15+.05,b,a);raya(s*5.55-.06,s*5.55+.06,b,a,(.86,.62,.12))
            zz=a
            while zz>b:raya(min(s*11.15,s*13.2),max(s*11.15,s*13.2),zz-.05,zz+.05);zz-=5.6
    for (a,b) in CRUCES:
        for z in (b+1.2,a-4.4):
            for s in(-1,1):
                x=5.75
                while x<13:raya(min(s*x,s*(x+.5)),max(s*x,s*(x+.5)),z,z+3.2);x+=1.
        for s,z in((1,b+5.2),(-1,a-5.5)):raya(min(s*5.4,s*11.1),max(s*5.4,s*11.1),z,z+.35)
        z=a+2.9
        while z<b-2.8:raya(-4.6,4.6,z,z+.5);z+=1.
        for s in(-1,1):
            for q in range(12):raya(min(s*(20+q*9),s*(23+q*9)),max(s*(20+q*9),s*(23+q*9)),(a+b)/2-.05,(a+b)/2+.05,(.86,.62,.12))
            for z in(a+2.7,):
                x=0
        # paso peatonal de las veredas
        for s in(-1,1):
            z=a+2.9
            while z<b-2.8:raya(min(s*13.7,s*16.9),max(s*13.7,s*16.9),z,z+.5);z+=1.
        # baldosa podotactil amarilla
        for z in(b-1.35,a+.75):
            for x0,x1 in((-3.2,3.2),):m.piso(x0,x1,z,z+.6,.158,7,(1.9,1.35,.32))
    z=Z_FIN-12+2.9
    while z<Z_FIN-2.8:raya(-4.6,4.6,z,z+.5);z+=1.
    return paseo
LARGO=8.0
def paseo_central(m,rng,paseo,libres):
    """jardineras con palmeras, bancas, luminarias. libres: z donde va un totem"""
    m.trozo='paseo';mods=[]
    for z1,z0 in paseo:
        z=min(z1,46.)-1.6
        while z-LARGO>z0+1.4:mods.append(z);z-=LARGO+2.6
    pal=[];
    for k,z in enumerate(mods):
        for s in(-1,1):
            x0,x1=(3.72,4.92);a,b=(s*x0,s*x1) if s>0 else (s*x1,s*x0);za,zb=z-LARGO,z
            Gt=(1.12,1.10,1.06)
            # borde de concreto con linea de luz
            for (p,q,r,t) in((a,a+.14,za,zb),(b-.14,b,za,zb),(a+.14,b-.14,za,za+.14),(a+.14,b-.14,zb-.14,zb)):m.cajaw(p,q,.15,.56,r,t,2,Gt,'flrtb')
            xi=a if s>0 else b;m.cajaw(xi-.03 if s>0 else xi,xi if s>0 else xi+.03,.44,.48,za+.1,zb-.1,0,(1,.80,.52),'flrtdb',tipo=2)
            m.piso(a+.14,b-.14,za+.14,zb-.14,.48,11)
            m.choques.append((min(a,b),max(a,b),za,zb));zc=(za+zb)/2;pal.append((s*4.32,.45,zc+rng.uniform(-.2,.2),rng.uniform(.88,1.12),rng.uniform(0,6.28)))
            for i in range(26):
                zz=za+.4+(LARGO-.8)*i/25;t='mata' if (k+(s>0))%2 else 'pasto'
                m.plantas.append((t,s*4.32+rng.uniform(-.36,.36),.46,zz,rng.uniform(.6,1.),rng.uniform(0,6.28),rng.randrange(4)))
                if i%5==2:m.plantas.append(('flor',s*4.32+rng.uniform(-.3,.3),.46,zz+.15,rng.uniform(.6,.9),rng.uniform(0,6.28),rng.randrange(4)))
            m.luces.append((s*(3.68),.40,zc+2.4,-s*.55,-.83,0,1.5,.8,-.05,1.2));m.luces.append((s*(3.68),.40,zc-2.4,-s*.55,-.83,0,1.5,.8,-.05,1.2))
        zg=z-LARGO-1.3
        for s in(-1,1):
            if any(abs(zg-zl)<2.4 and (sl==s or sl==0) for zl,sl in libres):continue
            if k%2==(0 if s>0 else 1):
                if zg<22:banca(m,s*4.1,zg,s);m.choques.append((s*4.1-.45,s*4.1+.45,zg-1.1,zg+1.1))
            elif zg<18:luminaria(m,s*4.55,zg)
            if k%4==1 and s>0:papelera(m,s*4.7,zg+1.0)
    return pal,mods
def banca(m,x,z,s):
    f=marco((x,.15,z),(0,1),(-s,0));T=(1.25,1.2,1.1)
    for sz in(-.82,.82):m.caja(f,sz-.05,sz+.05,0,.42,-.26,.24,6,SUV['negro'],'flrtb')
    for i in range(5):m.caja(f,-1.05,1.05,.42,.465,-.26+i*.105,-.26+i*.105+.09,4,T,'flrtdb')
    for i in range(3):m.caja(f,-1.05,1.05,.56+i*.12,.56+i*.12+.095,-.33-i*.02,-.295-i*.02,4,T,'flrtdb')
    for sz in(-.82,.82):m.caja(f,sz-.03,sz+.03,.42,.93,-.35,-.29,6,SUV['negro'],'flrtb')
def luminaria(m,x,z,H=8.6):
    N=SUV['negro'];s=1 if x>0 else -1
    m.tubo((x,.15,z),(x,.55,z),.13,.10,10,6,N,tapa=True);m.tubo((x,.55,z),(x,H,z),.075,.055,10,6,N)
    for d,L,y in((s,2.1,H-.15),(-s,1.15,4.6)):
        m.cajaw(min(x,x+d*L),max(x,x+d*L),y,y+.07,z-.035,z+.035,6,N,'flrtdb');a,b=sorted((x+d*(L-.75),x+d*L));m.cajaw(a,b,y-.07,y+.02,z-.13,z+.13,6,N,'flrtb');m.quad((a+.03,y-.071,z-.1),(b-.03,y-.071,z-.1),(b-.03,y-.071,z+.1),(a+.03,y-.071,z+.1),0,(1,.88,.70),tipo=1)
        m.luces.append((x+d*(L-.38),y-.12,z,0,-1,0,30. if L>2 else 9.,.80,.22,.3));m.halos.append((x+d*(L-.38),y-.12,z,1.6 if L>2 else 1.0,1))
def papelera(m,x,z):
    m.tubo((x,.15,z),(x,1.0,z),.24,.27,12,6,SUV['grafito'],tapa=False);m.tubo((x,1.0,z),(x,1.06,z),.29,.2,12,6,SUV['negro'],tapa=True)
def bolardo(m,x,z):
    m.tubo((x,.12,z),(x,.95,z),.065,.065,8,6,SUV['negro']);m.tubo((x,.95,z),(x,1.0,z),.075,.04,8,6,SUV['negro'],tapa=True)
def semaforo(m,x,z,s,dirz):
    N=SUV['negro'];m.tubo((x,.15,z),(x,5.6,z),.085,.07,10,6,N);xe=x-s*3.6;m.cajaw(min(x,xe),max(x,xe),5.45,5.53,z-.04,z+.04,6,N,'flrtdb')
    for xx in(xe,x-s*.05):
        y=4.55 if xx==xe else 2.6
        m.cajaw(xx-.16,xx+.16,y,y+.95,z-.13,z+.13,6,N,'flrtdb')
        for i,(c) in enumerate(((.05,.9,.35),(.25,.18,.02),(.25,.03,.02))):
            zz=z+dirz*.135;f=marco((xx,y+.17+i*.3,zz),(dirz,0),(0,dirz));k=8
            for j in range(k):
                a0,a1=2*math.pi*j/k,2*math.pi*(j+1)/k;m.quad(f(0,0,0),f(.1*math.cos(a0),.1*math.sin(a0),0),f(.1*math.cos(a1),.1*math.sin(a1),0),f(0,0,0),0,c,tipo=4 if i==0 else 0)
def veredas(m,rng,arb_libre):
    m.trozo='mobiliario';arboles=[];autos=[]
    tramos=[(44.,-34.),(-54.,-112.),(-132.,-178.)]
    for a,b in tramos:
        for s in(-1,1):
            z=a-3
            while z>b+2:
                if not any(z0<z<z1 and ss==s for z0,z1,ss in arb_libre):
                    arboles.append((s*14.35,.15,z,rng.uniform(.8,1.1),rng.uniform(0,6.28)));m.piso(s*14.35-.6,s*14.35+.6,z-.6,z+.6,.156,11)
                    for (p,q,r,t) in((-.66,-.6,-.66,.66),(.6,.66,-.66,.66),(-.6,.6,-.66,-.6),(-.6,.6,.6,.66)):m.cajaw(s*14.35+p,s*14.35+q,.15,.185,z+r,z+t,6,SUV['negro'],'flrtb')
                z-=10.4
            z=a-8
            while z>b+3:
                H=5.2;x=s*13.9;N=SUV['negro'];m.tubo((x,.15,z),(x,H,z),.06,.045,8,6,N)
                xx=x+s*.9;m.cajaw(min(x,xx),max(x,xx),H-.06,H,z-.03,z+.03,6,N,'flrtdb');c=x+s*.65;m.cajaw(c-.3,c+.3,H-.12,H-.04,z-.11,z+.11,6,N,'flrtb');m.quad((c-.27,H-.121,z-.09),(c+.27,H-.121,z-.09),(c+.27,H-.121,z+.09),(c-.27,H-.121,z+.09),0,(1,.84,.62),tipo=1)
                m.luces.append((c,H-.16,z,0,-1,0,11.,.78,.15,.3));m.halos.append((c,H-.16,z,1.1,1));z-=20.8
            z=a-5.6*.5
            while z>b:
                if rng.random()<.62:autos.append((s*12.25,z,s))
                z-=5.6
    for (a,b) in CRUCES:
        for z,dz in((b+4.6,1),(a-4.8,-1)):
            s=1 if dz>0 else -1;semaforo(m,s*13.75,z,s,dz)
        for s in(-1,1):
            for z in(b-1.6,a+1.6):
                for k in range(3):bolardo(m,s*(13.8+k*1.1),z)
            for z in(b-1.3,a+1.3):
                for x in(-4.4,-3.6,3.6,4.4):
                    if s>0:bolardo(m,x,z+(.5 if z>(a+b)/2 else -.5))
        # letrero de calle
        for x,z in((5.0,b+.6),(-5.0,a-.6)):
            m.tubo((x,.15,z),(x,3.0,z),.035,.035,8,6,SUV['acero'])
    # paradero
    z=-84.;x=14.6;N=SUV['negro']
    for zz in(z-2.1,z+2.1):m.cajaw(x-.05,x+.05,.15,2.6,zz-.05,zz+.05,6,N,'flrb')
    m.cajaw(x-1.35,x+.15,2.6,2.7,z-2.4,z+2.4,6,N,'flrtdb');m.baranda((x,.3,z+2.05),(x,.3,z-2.05),(x,2.5,z-2.05),(x,2.5,z+2.05));m.cajaw(x-.45,x-.1,.55,.62,z-1.7,z+1.2,4,UNO,'flrtdb');m.quad((x-1.2,2.598,z-2),(x-1.1,2.598,z-2),(x-1.1,2.598,z+2),(x-1.2,2.598,z+2),0,(1,.95,.88),tipo=2);m.luces.append((x-.6,2.5,z,0,-1,0,3.5,.7,.0,1.5))
    return arboles,autos
def plaza(m,rng):
    """remate: plaza mirador escalonada, espejo de agua y monumento"""
    m.trozo='plaza';Z=Z_PLAZA;yb=-2.85
    m.piso(-60,60,Z-6,Z,.15,7);m.cajaw(-60,60,0,.155,Z-.16,Z+.004,2,UNO,'ft')
    n=16;h=3.0/n;d=.42;W=17
    for i in range(n):
        z1=Z-6-i*d;y1=.15-i*h;m.quad((-W,y1-h,z1),(-W,y1,z1),(W,y1,z1),(W,y1-h,z1),5) if 0 else None
        m.cajaw(-W,W,y1-h,y1,z1-d,z1,5,(1.0,1.0,1.0),'t') if 0 else None
        m.piso(-W,W,z1-d,z1,y1-h,5,(.98,.98,.98))
        m.quad((W,y1-h,z1),(-W,y1-h,z1),(-W,y1,z1),(W,y1,z1),5,(.80,.80,.80))
    ze=Z-6-n*d
    for s in(-1,1):
        x0,x1=sorted((s*W,s*(W+.5)));m.cajaw(x0,x1,yb,.6,ze-.3,Z-6,2,UNO,'flrtb')
        # jardin en talud
        x0,x1=sorted((s*(W+.5),s*60));m.quad((x0,yb,ze-8),(x1,yb,ze-8),(x1,.15,Z-6),(x0,.15,Z-6),9) if 0 else m.quad((x0,.15,Z-6),(x1,.15,Z-6),(x1,yb,ze-8),(x0,yb,ze-8),9)
    m.piso(-W-.5,W+.5,-262,ze,yb,7);
    for s in(-1,1):x0,x1=sorted((s*(W+.5),s*60));m.piso(x0,x1,-262,ze-8,yb,9);m.piso(min(s*24,s*27),max(s*24,s*27),-262,ze-8,yb+.01,8)
    # espejo de agua
    c=(0,-229.);R=14.;k=48
    for i in range(k):
        a0,a1=2*math.pi*i/k,2*math.pi*(i+1)/k;p=lambda r,a,y:(c[0]+r*math.cos(a),y,c[1]+r*math.sin(a))
        m.quad(p(R,a0,yb),p(R+.6,a0,yb),p(R+.6,a1,yb),p(R,a1,yb),2);m.quad(p(R+.6,a0,yb),p(R+.6,a0,yb+.45),p(R+.6,a1,yb+.45),p(R+.6,a1,yb),2,(1.2,1.18,1.12));m.quad(p(R,a0,yb+.45),p(R,a1,yb+.45),p(R+.6,a1,yb+.45),p(R+.6,a0,yb+.45),2,(1.2,1.18,1.12));m.quad(p(R,a1,yb+.2),p(R,a1,yb+.45),p(R,a0,yb+.45),p(R,a0,yb+.2),2,(1.2,1.18,1.12))
        m.quad(p(R+.62,a1,yb+.36),p(R+.62,a0,yb+.36),p(R+.62,a0,yb+.40),p(R+.62,a1,yb+.40),0,(1,.80,.52),tipo=2)
    # pretil y barandal del acantilado
    m.cajaw(-60,60,yb,yb+.55,-262.4,-262,2,(1.15,1.12,1.06),'flrtb')
    for i in range(40):m.baranda((-60+i*3+.05,yb+.55,-262.2),(-60+(i+1)*3-.05,yb+.55,-262.2),(-60+(i+1)*3-.05,yb+1.25,-262.2),(-60+i*3+.05,yb+1.25,-262.2))
    m.cajaw(-60,60,yb+1.25,yb+1.30,-262.24,-262.16,6,SUV['acero'],'flrtdb')
    pal=[]
    for s in(-1,1):
        for i,z in enumerate((-212,-222,-233,-244,-254)):pal.append((s*(20.5+(i%2)*1.2),yb,z,rng.uniform(1.0,1.25),rng.uniform(0,6.28)))
        for z in(-214,-240,-255):pal.append((s*rng.uniform(31,38),yb,z,rng.uniform(.95,1.2),rng.uniform(0,6.28)))
        for x in(24,33,43,70,84,99,117,133,152,171):pal.append((s*x,.0,-197.5-(6*rng.random() if x>60 else 0),rng.uniform(.95,1.15),rng.uniform(0,6.28)))
        for z in(-213,-226,-246):
            m.trozo='plaza';luminaria_plaza(m,s*17.0,z,yb)
        for z in(-219.,-239.):f=marco((s*18.4,yb,z),(0,1),(-s,0));m.caja(f,-1.5,1.5,0,.44,-.3,.3,5,(1.05,1.05,1.05),'flrtb')
    for i in range(6):
        a=2*math.pi*(i+.5)/6;m.luces.append((c[0]+9.5*math.cos(a),yb+.5,c[1]+9.5*math.sin(a),-math.cos(a)*.45,.9,-math.sin(a)*.45,40,.85,.4,.2))
    return pal
def luminaria_plaza(m,x,z,yb):
    m.tubo((x,yb,z),(x,yb+4.2,z),.07,.06,10,6,SUV['negro']);m.tubo((x,yb+4.2,z),(x,yb+4.9,z),.16,.16,12,0,(1,.86,.66),tipo=1);m.tubo((x,yb+4.9,z),(x,yb+4.98,z),.2,.12,12,6,SUV['negro'],tapa=True);m.luces.append((x,yb+4.6,z,0,-1,0,12,-2,-2,.3));m.halos.append((x,yb+4.55,z,1.7,1))
def _poli(d,paso=1):
    p=[tuple(map(float,a.split(','))) for a in re.findall(r'[ML]([-\d.]+,[-\d.]+)',d)];return p[::paso]
def monumento(m):
    """la luna dorada y la esfera blanca del logotipo original, de 20 m, dentro del espejo de agua"""
    d=json.load(open(RAIZ+'gen/luna.json'));P=_poli(d['OUTER']);W=d['W'];esc=20./max(y for _,y in P);cz=-229.;yb=-2.85+.35;T=1.5
    import numpy as np
    xs=[p[0] for p in P];cx=(min(xs)+max(xs))/2;hy=max(y for _,y in P)
    Q=[((x-cx)*esc-1.2,(hy-y)*esc+yb-.55) for x,y in P]
    area=sum(Q[i][0]*Q[(i+1)%len(Q)][1]-Q[(i+1)%len(Q)][0]*Q[i][1] for i in range(len(Q)))
    if area<0:Q=Q[::-1]
    cxd,cyd,rd=d['DOT'];S=((cxd-cx)*esc-1.2,(hy-cyd)*esc+yb-.55,rd*esc)
    return dict(contorno=Q,z=cz,esp=T,esfera=S)
def fondo_ciudad(rng):
    """volumenes de las manzanas vecinas: (x0,x1,z0,z1,alto,estilo,semilla)"""
    B=[]
    def libre(x0,x1,z0,z1):return all(x1<b[0]+.5 or x0>b[1]-.5 or z1<b[2]+.5 or z0>b[3]-.5 for b in B)
    for s in(-1,1):
        x=39.
        while x<205:
            w=rng.uniform(13,20)
            for za,zb in((108.,-37.5),(-50.5,-115.5),(-128.5,-181.5)):
                z=za
                while z-10>zb:
                    d=rng.uniform(13,24);z0=max(zb,z-d)
                    if z-z0<8:break
                    al=rng.choice([2,3,4,5,6,7,8,9,10,12,14,16]) if x<90 else rng.choice([2,3,4,6,8,10,12,14,16,18,20])
                    al=rng.choice([2,3,3,4,5,6,7,8]) if x<90 else rng.choice([2,3,3,4,5,6,7,8,9,10,12])
                    if x<56:al=min(al,rng.choice([4,5,6,7]))
                    x0,x1=sorted((s*x,s*(x+w-rng.uniform(.0,2.5))));B.append((x0,x1,z0+rng.uniform(0,1.2),z-rng.uniform(0,.6),al*3.05+1.2,rng.randrange(8),rng.randrange(256)));z=z0-rng.choice([0,0,0,2.5])
            x+=w+(rng.choice([3,4]) if rng.random()<.55 else 11.5)
    for z1,z0 in((172.,122.),):
        x=-200
        while x<200:
            w=rng.uniform(14,22);al=rng.choice([4,6,8,10,12,14,16]);B.append((x,x+w-1,z0+rng.uniform(0,16),z1,al*3.05,rng.randrange(8),rng.randrange(256)));x+=w
    return B
