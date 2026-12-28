"""Casonas, pabellon de ventas, local bajo, edificio en obra con grua."""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import math
from edificios import *
def balcon_cajon(m,f,u0,u1,y,rng,tint=(.42,.62,.40),fon=.95,alto=3.3):
    """balcon de cajon limeno: madera tallada con celosias"""
    T=tint;c=4
    for i in range(int((u1-u0)/.8)+1):
        u=u0+.12+(u1-u0-.24)*i/int((u1-u0)/.8)
        m.caja(f,u-.07,u+.07,y-.55,y-.12,0,.35,c,T,'flrd');m.caja(f,u-.07,u+.07,y-.32,y-.12,.35,.75,c,T,'flrd')
    m.caja(f,u0-.05,u1+.05,y-.12,y+.04,0,fon+.06,c,T,'flrd')
    n=max(3,round((u1-u0)/.62));d=(u1-u0)/n
    def cara(ff,L,k):
        q=L/k
        m.plano(ff,0,L,.04,1.02,-.05,c,tuple(.8*x for x in T))
        for i in range(k):
            a,b=i*q+.09,(i+1)*q-.09
            for (p0,p1) in ((.14,.52),(.60,.96)):m.caja(ff,a,b,p0,p1,-.05,-.01,c,T,'flrtd')
            m.plano(ff,a,b,1.12,2.38,-.06,15,T);m.plano(ff,a,b,2.50,alto-.32,-.06,15,T)
            m.caja(ff,a,b,1.72,1.77,-.06,-.02,c,T,'ftd')
        for i in range(k+1):
            u=min(max(i*q,.045),L-.045);m.caja(ff,u-.045,u+.045,.04,alto-.2,-.06,.03,c,T,'flr')
        for v0,v1,w in((1.02,1.12,.05),(2.38,2.50,.04),(alto-.32,alto-.2,.05)):m.caja(ff,0,L,v0,v1,-.05,w,c,T,'ftd')
    g=lambda u,v,w:f(u0+u,y+v,fon+w);cara(g,u1-u0,n)
    cara(lambda u,v,w:f(u0-w,y+v,u),fon,2);cara(lambda u,v,w:f(u1+w,y+v,fon-u),fon,2)
    for k,(e,v) in enumerate(((.12,0),(.2,.08),(.3,.16))):m.caja(f,u0-e,u1+e,y+alto-.2+v,y+alto-.12+v,0,fon+e,c,T,'flrtd')
    m.quad(f(u0-.3,y+alto+.04,fon+.3),f(u1+.3,y+alto+.04,fon+.3),f(u1+.1,y+alto+.35,0),f(u0-.1,y+alto+.35,0),10,(.9,.8,.75))
def moldura(m,f,u0,u1,v0,v1,tint,a=.17,w=.07,front=None):
    m.caja(f,u0-a,u0,v0,v1,0,w,0,tint,'flr');m.caja(f,u1,u1+a,v0,v1,0,w,0,tint,'flr');m.caja(f,u0-a-.05,u1+a+.05,v1,v1+.2,0,w+.03,0,tint,'flrtd')
    if front:
        c=(u0+u1)/2;e=a+.12;m.caja(f,u0-e,u1+e,v1+.2,v1+.28,0,w+.14,0,tint,'flrtd');h=.42
        m.quad(f(u0-e,v1+.28,w+.02),f(u1+e,v1+.28,w+.02),f(c,v1+.28+h,w+.02),f(c,v1+.28+h,w+.02),0,tint)
        for a0,a1 in((u0-e,c),(c,u1+e)):
            y0,y1=(v1+.28,v1+.28+h) if a0<c-.01 else (v1+.28+h,v1+.28)
            m.quad(f(a0,y0,w+.14),f(a1,y1,w+.14),f(a1,y1+.09,w+.14),f(a0,y0+.09,w+.14),0,tint);m.quad(f(a0,y0+.09,w+.14),f(a1,y1+.09,w+.14),f(a1,y1+.09,0),f(a0,y0+.09,0),0,tint);m.quad(f(a0,y0,0),f(a1,y1,0),f(a1,y1,w+.14),f(a0,y0,w+.14),0,tint)
def casona(m,lado,xa,xb,z0,z1,rng,color,trim=SUV['blanco'],cajon=(.62,.44,.30),nb=5,int1=CAFE,letrero=None,H1=4.7,H2=4.3,enred=True):
    c=caras_edificio(lado,xa,xb,z0,z1,.15);f,L=c['frente'];H=H1+H2;zoc=.7;b=L/nb
    m.plano(f,0,L,0,zoc,.05,2,(.8,.78,.74));m.quad(f(0,zoc,.05),f(L,zoc,.05),f(L,zoc,0),f(0,zoc,0),2)
    v1=[];v2=[]
    for i in range(nb):
        u=(i+.5)*b;door=i==nb//2;v1.append((u-(1.0 if door else .72),u+(1.0 if door else .72),zoc if not door else .02,3.75));v2.append((u-.72,u+.72,H1+.12,H1+3.05))
    m.muro(f,0,L,zoc,H1,0,[(a,d,max(e,zoc),g) for a,d,e,g in v1],13,color);m.muro(f,0,L,H1,H,0,v2,13,color)
    a,d,e,g=v1[nb//2];m.jambas(f,a,d,.02,zoc,-.4,.05,2)
    for i,(a,d,e,g) in enumerate(v1):
        door=i==nb//2;m.jambas(f,a,d,e,g,-.38,0,0,trim);moldura(m,f,a,d,e,g,trim,front=door);s=250-rng.randrange(30);cu=(i*b,(i+1)*b,0,H1-.3)
        if door:
            m.ventana(f,a,d,2.75,g,-.36,SUV['verde'],3,cu,7,int1,s,2,luz=3);m.ventana(f,a+.95,d,.02,2.75,-.36,SUV['verde'],1,cu,7,int1,s,2,luz=3)
            m.caja(f,a,a+.06,.02,2.75,-.36,.6,4,(.5,.62,.45),'flrtb') # hoja abierta
        else:
            m.ventana(f,a,d,e,g,-.36,SUV['blanco'],2,cu,7,int1,s,2,luz=2.6,trave=2.9)
            m.caja(f,a-.06,d+.06,e+.05,e+.1,.02,.1,6,SUV['negro'],'ftdb');m.caja(f,a-.06,d+.06,g-.15,g-.1,.02,.1,6,SUV['negro'],'ftdb')
            k=11
            for j in range(k):
                x=a+(d-a)*j/(k-1);m.caja(f,x-.011,x+.011,e,g-.02,.05,.072,6,SUV['negro'],'flrb')
            m.caja(f,a-.2,d+.2,e-.1,e,0,.12,0,trim,'flrtd')
    for i,(a,d,e,g) in enumerate(v2):
        s=rng.randrange(120);m.jambas(f,a,d,e,g,-.32,0,0,trim);m.ventana(f,a,d,e,g,-.3,SUV['blanco'],2,(i*b,(i+1)*b,H1,H-.2),5,SALA2,s,2,luz=1.8,trave=e+2.1)
        enc=cajon and (i in (0,1,nb-2,nb-1))
        if not enc:
            moldura(m,f,a,d,e,g,trim,front=True);m.caja(f,a-.45,d+.45,H1-.02,H1+.12,0,.75,0,trim,'flrtd');baranda_barrotes(m,f,a-.42,d+.42,H1+.12,.72,SUV['negro'],alto=.95,lat=[(a-.4,0),(d+.4,0)])
        for sx,(p,q) in ((-1,(a-.62,a-.04)),(1,(d+.04,d+.62))):
            if not enc:listones(m,f,p,q,e,g,.05,(.55,.75,.5),0,paso=.06)
    if cajon:
        balcon_cajon(m,f,.55,2*b-.45,H1+.1,rng,cajon);balcon_cajon(m,f,(nb-2)*b+.45,L-.55,H1+.1,rng,cajon)
    for u in (0,L-.55):m.caja(f,u,u+.55,zoc,H-.1,0,.09,0,trim,'flr')
    m.caja(f,0,L,H1-.16,H1+.02,0,.12,0,trim,'flrtd')
    for a,bb,w in((H-.42,H-.30,.10),(H-.12,H,.30),(H,H+.12,.42)):m.caja(f,-.0,L,a,bb,0,w,0,trim,'flrtd')
    n=int(L/.3)
    for i in range(n):m.caja(f,L*i/n+.06,L*i/n+.2,H-.30,H-.12,0,.2,0,trim,'flr')
    # balaustrada
    y=H+.12;m.caja(f,0,L,y,y+.14,-.2,.12,0,trim,'fbt');m.caja(f,0,L,y+.82,y+.98,-.22,.14,0,trim,'fbtd');np_=nb*2
    for i in range(np_+1):
        u=min(max(L*i/np_,.17),L-.17)
        if i%2==0:m.caja(f,u-.17,u+.17,y+.14,y+1.06,-.22,.14,0,trim,'flrtb')
    for i in range(int(L/.27)):
        u=.35+i*.27
        if u>L-.3 or min(abs(u-L*j/nb) for j in range(nb+1))<.24:continue
        m.tubo(f(u,y+.14,-.04),f(u,y+.36,-.04),.05,.09,6,0,trim);m.tubo(f(u,y+.36,-.04),f(u,y+.82,-.04),.09,.045,6,0,trim)
    for k in ('mas','menos'):
        g,G=c[k];m.plano(g,0,G,0,H+.9,0,13,color);m.caja(g,0,G,H+.9,H+1.0,-.25,.03,0,trim,'fbt')
    g,G=c['fondo'];m.plano(g,0,G,0,H+.9,0,13,color)
    lo,hi=min(xa,xb),max(xa,xb);m.piso(lo+.2,hi-.2,z0+.2,z1-.2,H+.17,10)
    cx=(lo+hi)/2+lado*2;m.cajaw(cx-3,cx+3,H+.1,H+1.5,(z0+z1)/2-2.5,(z0+z1)/2+2.5,0,trim,'flrtb');m.cajaw(cx-2.6,cx+2.6,H+1.5,H+1.55,(z0+z1)/2-2.1,(z0+z1)/2+2.1,6,(.12,.17,.2),'t',.1)
    nucleo(m,min(xa+lado*.8,xb-lado*.3),max(xa+lado*.8,xb-lado*.3),z0+.3,z1-.3,H-.1)
    for u in(nb//2*b-.35,(nb//2+1)*b+.35):
        m.caja(f,u-.1,u+.1,2.5,2.95,.12,.32,6,SUV['negro'],'t');m.caja(f,u-.08,u+.08,2.55,2.9,.14,.30,0,(1,.8,.55),'flrd',tipo=1);m.luces.append((*f(u,2.7,.5),0,-1,0,2.4,-2,-2,.1))
    if letrero:m.letreros.append((letrero,f(L/2,4.28,.12),f(1,0,0),f(0,0,0),.42,m.trozo,f(0,0,1)))
    if enred: # buganvilia sobre un extremo
        for i in range(26):
            t=i/25;u=L-.6-2.6*t*(.4+.6*rng.random());v=1.2+7.4*t;m.plantas.append(('buganvilia',*f(u,v,.25+.2*rng.random()),rng.uniform(.8,1.35),rng.uniform(0,6.28),rng.randrange(4)))
def pabellon(m,lado,xa,xb,z0,z1,rng):
    """sala de ventas: caja de vidrio con techo de madera"""
    c=caras_edificio(lado,xa,xb,z0,z1,.15);f,L=c['frente'];H=8.1;n=8;ws=5.2;N=SUV['negro']
    # volumen de madera
    listones(m,f,L-ws,L,.0,H,-.0,(1.02,1.,.98),2,paso=.16,anc=.09,fon=.09);m.plano(f,L-ws,L,0,H,-.1,4,(.45,.42,.40))
    m.quad(f(L-ws,0,-3),f(L-ws,0,-.0),f(L-ws,H,-.0),f(L-ws,H,-3),4,(.9,.9,.9))
    Lg=L-ws;w=-1.6
    for k,(y,h,tp) in enumerate(((0,4.35,SHOW),(4.35,3.75,SHOW))):
        for i in range(3):
            a,b=Lg*i/3,Lg*(i+1)/3;m.ventana(f,a,b,y+(.0 if k==0 else .12),y+h-(.0 if k else .2),w,N,3,(a,b,y,y+h-.1),8,tp,250-rng.randrange(20),2,luz=3.4,trave=2.6 if k==0 else None)
        m.caja(f,0,Lg,y+h-.3,y+h,w-.1,w+.12,6,N,'ftd')
    m.quad(f(0,.02,.0),f(Lg,.02,.0),f(Lg,.02,w),f(0,.02,w),7,(1.3,1.27,1.2))
    for i in range(4):
        u=.25+(Lg-.5)*i/3;m.tubo(f(u,0,-.25),f(u,H,-.25),.085,.085,10,6,N)
    # cubierta
    m.caja(f,-.0,L,H,H+.42,-16.5,1.5,2,(1.05,1.03,1.0),'flrt');m.quad(f(0,H,-16.5),f(L,H,-16.5),f(L,H,1.5),f(0,H,1.5),4,(1.1,1.05,1.0))
    for i in range(7):
        for j,wv in enumerate((.9,-.7)):
            u=L*(i+.5)/7;m.caja(f,u-.09,u+.09,H-.02,H-.005,wv-.09,wv+.09,0,(1,.86,.66),'d',tipo=1);m.luces.append((*f(u,H-.1,wv),0,-1,0,5.5,.93,.55,.1))
    for k in('mas','menos'):g,G=c[k];m.plano(g,0,G,0,H+.4,0,2,(1.05,1.03,1.))
    g,G=c['fondo'];m.plano(g,0,G,0,H+.4,0,2)
    lo,hi=min(xa,xb),max(xa,xb);nucleo(m,min(xa+lado*2.6,xb-lado*.3),max(xa+lado*2.6,xb-lado*.3),z0+.3,z1-.3,H-.1)
    # cubierta verde
    m.piso(lo+1,hi-1,z0+1,z1-1,H+.5,9)
    for i in range(70):m.plantas.append(('mata',rng.uniform(lo+1.3,hi-1.3),H+.45,rng.uniform(z0+1.3,z1-1.3),rng.uniform(.7,1.3),rng.uniform(0,6.28),rng.randrange(4)))
    m.letreros.append(('URVIA',f(L-ws/2,5.6,.06),f(1,0,0),f(0,0,0),1.25,m.trozo,f(0,0,1)));m.letreros.append(('SALA DE VENTAS',f(L-ws/2,4.55,.06),f(1,0,0),f(0,0,0),.30,m.trozo,f(0,0,1)))
def local_bajo(m,lado,xa,xb,z0,z1,rng,pisos=2,terraza=True,muro=SUV['blanco'],partes=None,mat=0,banda=None,H=4.6,h=3.3,esq=None):
    c=caras_edificio(lado,xa,xb,z0,z1,.15);f,L=c['frente'];top=H+(pisos-1)*h
    f_baja(m,f,L,H,rng,partes,muro,mat)
    met=SUV['negro'];n=max(2,round(L/4.2));b=L/n
    for k in range(pisos-1):
        y=H+k*h;vs=[(i*b+.35,(i+1)*b-.35,y+.12,y+h-.55) for i in range(n)];m.muro(f,0,L,y,y+h,0,vs,mat,muro)
        for i,v in enumerate(vs):
            m.jambas(f,*v,-.3,0,mat,muro);m.ventana(f,*v,-.3,met,3,(i*b,(i+1)*b,y,y+h-.2),6,CAFE if k==0 else OFI,250-rng.randrange(60),2,luz=2.6,trave=y+2.1);baranda_barrotes(m,f,v[0],v[1],y+.12,.02,met,alto=.9)
        m.caja(f,0,L,y-.1,y+.1,0,.14,2,(1.1,1.08,1.02),'flrtd')
    for k in('mas','menos'):
        g,G=c[k]
        if esq==k:
            f_baja(m,g,G,H,rng,[('muro',.12,{}),('cafe',.55,dict(toldo=SUV['verde'],mesas=False,letrero=None)),('muro',.33,{})],muro,mat)
            for q in range(pisos-1):
                y=H+q*h;nn=3;bb=G/nn;vs=[(i*bb+.9,(i+1)*bb-.9,y+.3,y+h-.55) for i in range(nn)];m.muro(g,0,G,y,y+h,0,vs,mat,muro)
                for i,v in enumerate(vs):m.jambas(g,*v,-.3,0,mat,muro);m.ventana(g,*v,-.3,met,3,(i*bb,(i+1)*bb,y,y+h-.2),6,CAFE,250-rng.randrange(60),2,luz=2.4)
                m.caja(g,0,G,y-.1,y+.1,0,.14,2,(1.1,1.08,1.02),'flrtd')
        else:m.plano(g,0,G,0,top,0,mat,muro)
    g,G=c['fondo'];m.plano(g,0,G,0,top,0,mat,muro);coronar(m,c,top,muro,mat,alto=1.0)
    lo,hi=min(xa,xb),max(xa,xb);azotea(m,lo,hi,z0,z1,top,rng,lado,terraza=terraza,tanques=False)
    nucleo(m,min(xa+lado*.7,xb-lado*.3),max(xa+lado*.7,xb-lado*.3),z0+.4,z1-.4,top-.05)
    if terraza: # guirnaldas de focos sobre la terraza
        for r in range(4):
            za=z0+1.2+(z1-z0-2.4)*r/3
            for i in range(15):
                t=i/14;x=(xa+lado*.6)+lado*8*t;y=top+3.35-.9*(1-(2*t-1)**2)+.25*(r%2);m.cajaw(x-.045,x+.045,y-.09,y,za-.045,za+.045,0,(1,.78,.48),'flrtdb',tipo=1)
        for za in (z0+1.2,z1-1.2):
            for x in (xa+lado*.6,xa+lado*8.6):m.cajaw(min(x,x+.08),max(x,x+.08),top,top+3.4,za-.04,za+.04,6,SUV['negro'],'flrb')
        m.luces.append((xa+lado*4.6,top+2.9,(z0+z1)/2,0,-1,0,9,-2,-2,4.))
    return top
def obra(m,lado,xa,xb,z0,z1,rng,pisos=8,h=3.0,H=4.2):
    """edificio en construccion: losas, columnas, malla de seguridad y muros a medio levantar"""
    lo,hi=min(xa,xb),max(xa,xb);xf=xa+lado*2.2;C=2;y=.15;zs=[z0+.6+(z1-z0-1.2)*i/4 for i in range(5)];xs=[xf+lado*(.4+i*4.6) for i in range(4)]
    a,b=min(xf,xb),max(xf,xb)
    for k in range(pisos+1):
        yt=y+(H if k else 0)+(k-1)*h if k else y
        if k:m.cajaw(a-.15,b,yt-.26,yt,z0,z1,C,(1.05,1.03,1.),'flrtdb')
        if k<pisos:
            yb=yt;yn=y+H+k*h-.26
            for x in xs:
                for z in zs:m.cajaw(x-.26,x+.26,yb,yn,z-.26,z+.26,C,UNO,'flrb')
            for i in range(4):
                if k<5 and rng.random()<(.75 if k<3 else .4):
                    z=zs[i];x=xf+lado*.25;f=marco((x,yb,z if lado>0 else zs[i+1]),(0,1) if lado>0 else (0,-1),(-lado,0));W=zs[i+1]-z;v=(W*.25,W*.75,.9 if rng.random()<.6 else 0,2.2);m.muro(f,.26,W-.26,0,h-.26 if k else H-.26,0,[v],3);m.jambas(f,*v,-.15,0,3)
        else:
            for x in xs:
                for z in zs:
                    m.cajaw(x-.26,x+.26,yt,yt+rng.choice([0,1.2,2.4]),z-.26,z+.26,C,UNO,'flrtb')
                    for p,q in((-.2,-.2),(.2,-.2),(-.2,.2),(.2,.2),(0,.2),(0,-.2)):m.cajaw(x+p-.014,x+p+.014,yt,yt+3.3,z+q-.014,z+q+.014,6,(.35,.17,.09),'flrb',.8)
    # puntales en los dos ultimos pisos
    for k in(pisos-1,pisos-2):
        yb=y+H+(k-1)*h
        for i in range(9):
            for j in range(4):x=a+1+(b-a-2)*j/3.3;z=z0+1+(z1-z0-2)*i/8;m.cajaw(x-.03,x+.03,yb,yb+h-.26,z-.03,z+.03,6,(.75,.32,.08),'flrb',.7)
        for x in(a+.6,b-3):m.cajaw(x,x+.12,yb+h-.45,yb+h-.26,z0+.4,z1-.4,4,UNO,'flrb')
    # nucleo de escalera y ascensor
    cx=b-4.5;m.cajaw(cx-2.4,cx+2.4,y,y+H+pisos*h+2.4,(z0+z1)/2-3,(z0+z1)/2+3,1,UNO,'flrtb')
    # andamio frontal
    f=caras_edificio(lado,xf-lado*.9,xb,z0,z1,y)['frente'][0];L=z1-z0
    for k in range(1,pisos+1):
        yy=H+(k-1)*h+.95
        for g in (0,.45,.9):m.caja(f,.2,L-.2,yy-.95+g+.15,yy-.95+g+.19,-.62,-.58,6,(.72,.55,.12),'ftd')
    T=y+H+pisos*h
    return T
def grua(m,x,z,H,lado,giro=.0,brazo=44,contra=13):
    """grua torre"""
    A=(.78,.46,.05);t=.085;s=.95;Y=0
    def v(a,b,r=t):
        a=np.array(a,float);b=np.array(b,float);d=b-a;ln=np.linalg.norm(d);d/=ln;p=np.cross(d,(0,1,0) if abs(d[1])<.95 else (1,0,0));p/=np.linalg.norm(p);q=np.cross(d,p);c=[p*r+q*r,p*-r+q*r,p*-r-q*r,p*r-q*r]
        for i in range(4):m.quad(tuple(a+c[i]),tuple(a+c[(i+1)%4]),tuple(b+c[(i+1)%4]),tuple(b+c[i]),6,A,.55)
    n=int(H/2.4);e=[(-s,-s),(s,-s),(s,s),(-s,s)]
    for (a,b) in e:v((x+a,0,z+b),(x+a,H,z+b),.1)
    for k in range(n):
        y0,y1=H*k/n,H*(k+1)/n
        for i in range(4):
            a,b=e[i],e[(i+1)%4];p,q=(a,b) if k%2 else (b,a);v((x+p[0],y0,z+p[1]),(x+q[0],y1,z+q[1]),.05)
            v((x+a[0],y1,z+a[1]),(x+b[0],y1,z+b[1]),.045)
    c,sn=math.cos(giro),math.sin(giro);R=lambda u,yy,w:(x+u*c+w*sn,yy,z-u*sn+w*c)
    yb=H+1.2
    for sgn,LL in((1,brazo),(-1,contra)):
        k=int(LL/2.2);top=1.5 if sgn>0 else .9
        for w in(-.7,.7):v(R(0,yb,w),R(sgn*LL,yb,w),.075)
        v(R(0,yb+top,0),R(sgn*LL*.985,yb+top*.75,0),.075)
        for i in range(k):
            a,b=sgn*LL*i/k,sgn*LL*(i+1)/k;ta=yb+top*(1-.25*i/k);tb=yb+top*(1-.25*(i+1)/k)
            for w in(-.7,.7):v(R(a,yb,w),R((a+b)/2,(ta+tb)/2,0),.035);v(R((a+b)/2,(ta+tb)/2,0),R(b,yb,w),.035)
            v(R(a,yb,-.7),R(b,yb,.7),.035)
    v(R(0,yb,0),R(0,yb+7,0),.14)
    v(R(0,yb+7,0),R(brazo*.62,yb+1.2,0),.03);v(R(0,yb+7,0),R(-contra*.9,yb+.8,0),.03)
    f=marco(R(-contra+3,yb-2.4,-1.),(c,-sn),(sn,c));m.caja(f,-2.,.6,0,2.6,.3,1.7,2,(.9,.9,.9),'flrtdb')
    f=marco(R(.9,yb-2.2,.8),(c,-sn),(sn,c));m.caja(f,0,1.7,0,2.,0,1.5,6,(.8,.8,.78),'flrtdb');m.caja(f,.15,1.55,.7,1.75,1.5,1.52,6,(.05,.07,.08),'f',.1);m.caja(f,1.7,1.72,.7,1.75,.15,1.35,6,(.05,.07,.08),'r',.1)
    u=brazo*.55;v(R(u,yb,0),R(u,yb-17,0),.02);m.cajaw(R(u,0,0)[0]-.25,R(u,0,0)[0]+.25,yb-17.7,yb-17,R(u,0,0)[2]-.25,R(u,0,0)[2]+.25,6,A,'flrtdb')
    for u,yy in((brazo-.3,yb+1.4),(0,yb+7.2),(-contra+.3,yb+1)):
        p=R(u,yy,0);m.cajaw(p[0]-.16,p[0]+.16,p[1],p[1]+.3,p[2]-.16,p[2]+.16,0,(1,.05,.03),'flrtdb',tipo=3);m.halos.append((*p,3.2,3))
