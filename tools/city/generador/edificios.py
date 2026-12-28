"""Tipologias de edificios: arquitectura limena contemporanea (multifamiliares, oficinas, casonas, obra)."""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import random,math
from malla import *
SALA,COMEDOR,COCINA,DORM,OFI,TIENDA,CAFE,LOBBY,VACIO,DUCTO,SALA2,DORM2,SHOW,LIBROS,GYM,TIENDA2=range(16)
RES=[SALA,SALA,SALA2,SALA2,COMEDOR,COCINA,DORM,DORM2]
M=MAT
def luzres(r):return (1.5+.9*((r*37)%11)/11) if r<158 else .015
def cuarto_res(rng):return rng.choice(RES),rng.randrange(256)
def losa(m,f,u0,u1,y,esp,w0,w1,borde,piso=(.62,.60,.56),techo=None,ext='lr',matb=0,cielo=0):
    """losa con canto visto: canto, piso ceramico, cielo raso"""
    m.caja(f,u0,u1,y-esp,y,w0,w1,matb,borde,'f'+ext)
    if piso is not None:m.quad(f(u0,y,w1),f(u1,y,w1),f(u1,y,w0),f(u0,y,w0),M['loseta'],piso)
    m.quad(f(u0,y-esp,w0),f(u1,y-esp,w0),f(u1,y-esp,w1),f(u0,y-esp,w1),cielo,techo or borde)
def baranda_vidrio(m,f,u0,u1,y,w,met,alto=1.02,lat=None):
    a=M['metal']
    m.caja(f,u0,u1,y,y+.07,w-.035,w+.015,a,met,'ftb');m.caja(f,u0,u1,y+alto,y+alto+.045,w-.045,w+.02,a,met,'ftbd')
    n=max(1,round((u1-u0)/1.5));d=(u1-u0)/n
    for i in range(n):
        m.baranda(f(u0+i*d+.02,y+.07,w-.01),f(u0+(i+1)*d-.02,y+.07,w-.01),f(u0+(i+1)*d-.02,y+alto,w-.01),f(u0+i*d+.02,y+alto,w-.01))
    for (u,w0) in (lat or []):
        m.caja(f,u-.02,u+.02,y+alto,y+alto+.045,w0,w,a,met,'lrt');m.baranda(f(u,y+.03,w0),f(u,y+.03,w),f(u,y+alto,w),f(u,y+alto,w0))
def baranda_barrotes(m,f,u0,u1,y,w,met,alto=1.0,lat=None,paso=.115):
    a=M['metal'];m.caja(f,u0,u1,y+alto,y+alto+.05,w-.05,w,a,met,'ftbd');m.caja(f,u0,u1,y+.08,y+.12,w-.04,w-.01,a,met,'ftb')
    n=max(1,int((u1-u0)/paso))
    for i in range(n+1):
        u=u0+(u1-u0)*i/n;m.caja(f,u-.008,u+.008,y+.12,y+alto,w-.034,w-.018,a,met,'flr')
    for (u,w0) in (lat or []):
        m.caja(f,u-.025,u+.025,y+alto,y+alto+.05,w0,w,a,met,'lrt');k=int(abs(w-w0)/paso)
        for i in range(1,k):
            ww=w0+(w-w0)*i/k;m.caja(f,u-.008,u+.008,y+.1,y+alto,ww-.008,ww+.008,a,met,'flr')
def listones(m,f,u0,u1,v0,v1,w,tint,det,paso=.105,anc=.05,fon=.06,mat=4):
    if det<=0:
        n=max(1,int((u1-u0)/(paso*2)));d=(u1-u0)/n
        for i in range(n):m.caja(f,u0+i*d,u0+i*d+d*.62,v0,v1,w-fon,w,mat,tint,'flr')
        return
    n=max(1,int((u1-u0)/paso));d=(u1-u0)/n
    for i in range(n):m.caja(f,u0+i*d+.02,u0+i*d+.02+anc,v0,v1,w-fon,w,mat,tint,'flr')
    for v in (v0,v1-.05):m.caja(f,u0,u1,v,v+.05,w-fon-.03,w-fon,M['metal'],SUV['bronce'],'ftdb')
def macetero(m,f,u0,u1,y,w0,w1,rng,alto=.42,tint=None,colg=False,dens=1.):
    m.caja(f,u0,u1,y,y+alto,w0,w1,M['concreto'] if tint is None else 0,tint or (.9,.9,.9),'flrbt')
    n=max(1,int((u1-u0)/.55*dens))
    for i in range(n):
        u=u0+(u1-u0)*(i+.5+rng.uniform(-.3,.3))/n;p=f(u,y+alto-.03,(w0+w1)/2)
        m.plantas.append(('mata',*p,rng.uniform(.55,1.0),rng.uniform(0,6.28),rng.randrange(4)))
        if colg and rng.random()<.7:
            p=f(u,y+alto,w1+.02);m.plantas.append(('colgante',*p,rng.uniform(.7,1.25),math.atan2(f(0,0,1)[0]-f(0,0,0)[0],f(0,0,1)[2]-f(0,0,0)[2]),rng.randrange(4)))
def muebles_balcon(m,f,u,y,w,rng):
    t=rng.random()
    if t<.4: # mesa y dos sillas
        g=SUV['negro'];m.caja(f,u-.32,u+.32,y+.70,y+.73,w-.32,w+.32,4,(1.2,1.2,1.2),'flrtdb')
        m.caja(f,u-.03,u+.03,y,y+.70,w-.03,w+.03,6,g,'flrb')
        for sx in (-.62,.62):
            m.caja(f,u+sx-.2,u+sx+.2,y+.42,y+.46,w-.2,w+.2,6,g,'flrtdb');m.caja(f,u+sx+(.17 if sx>0 else -.2),u+sx+(.2 if sx>0 else -.17),y+.46,y+.84,w-.2,w+.2,6,g,'flrtb')
            for a,b in((-.17,-.17),(.17,-.17),(-.17,.17),(.17,.17)):m.caja(f,u+sx+a-.012,u+sx+a+.012,y,y+.42,w+b-.012,w+b+.012,6,g,'flrb')
    elif t<.7: # sillon
        c=(.62,.58,.52);m.caja(f,u-.8,u+.8,y+.12,y+.42,w-.35,w+.35,0,c,'flrtb');m.caja(f,u-.8,u+.8,y+.42,y+.78,w-.35,w-.15,0,c,'flrtb')
    else:
        for k in range(rng.randint(1,2)):
            uu=u+rng.uniform(-.7,.7);m.tubo(f(uu,y,w),f(uu,y+.45,w),.16,.21,8,0,rng.choice([SUV['terracota'],SUV['blanco'],SUV['grafito']]))
            m.plantas.append(('arbusto',*f(uu,y+.42,w),rng.uniform(.5,.8),rng.uniform(0,6.28),rng.randrange(4)))
def det_y(y):return 2 if y<20 else 1 if y<38 else 0
# ------------------------------------------------------------------ fachadas de vivienda
def f_balcones(m,f,L,y0,n,h,rng,muro=SUV['blanco'],met=SUV['grafito'],madera=True,dep=1.5,alterno=True,desde=0.,prox=1.25,barrote=False,piel='madera',bay=4.4):
    """balcones corridos con canto blanco, cielo de madera y mamparas de piso a techo"""
    b=max(1,round(L/bay));bw=L/b;esp=.24;pr0=None
    for k in range(n+1):
        y=y0+k*h
        if y<desde-.1:continue
        d=det_y(y)
        pr=[(prox if (not alterno or (i//2+k)%3) else prox*.42) for i in range(b)] if k<n else [.35]*b
        i=0
        while i<b:
            j=i
            while j<b and pr[j]==pr[i]:j+=1
            u0,u1=i*bw,j*bw;p=pr[i]
            ext=('l' if i==0 or pr[i-1]<p else '')+('r' if j==b or pr[j]<p else '')
            losa(m,f,u0,u1,y,esp,-dep,p,muro,techo=(1.05,1.0,.95) if madera else muro,ext=ext,cielo=4 if madera else 0)
            if k<n and y>desde-.05:
                lat=[]
                if 'l' in ext:lat.append((u0+.04,-.1))
                if 'r' in ext:lat.append((u1-.04,-.1))
                (baranda_barrotes if barrote else baranda_vidrio)(m,f,u0+.04,u1-.04,y,p-.05,met,lat=lat)
            i=j
        if k==n:break
        yt=y+h-esp
        for i in range(b):
            u0,u1=i*bw,(i+1)*bw
            if i%2==0: m.caja(f,u0-(.09 if i else 0),u0+.09,y,yt,-dep,min(pr[i],pr[i-1] if i else 9)-.1,0,muro,'flr')
            if i==b-1:m.caja(f,u1-.09,u1,y,yt,-dep,pr[i]-.1,0,muro,'flr')
            t,s=cuarto_res(rng);solido=1.05 if bw>3.6 else .7;izq=(i%2==0)
            a,c=(u0+solido,u1-.14) if izq else (u0+.14,u1-solido);tp=y+2.42
            m.muro(f,u0+.09,u1-.09,y,yt,-dep,[(a,c,y+.03,tp)],0,muro)
            su0,su1=(u0+.12,a-.05) if izq else (c+.05,u1-.12)
            if piel=='madera':listones(m,f,su0,su1,y+.02,tp,-dep+.07,UNO,d)
            m.jambas(f,a,c,y+.03,tp,-dep-.12,-dep,0,muro)
            m.ventana(f,a,c,y+.03,tp,-dep-.12,met,2 if c-a<2.9 else 3,(u0,u1,y,yt),5.2,t,s,d,luz=luzres(s))
            if y<42 and rng.random()<.75:muebles_balcon(m,f,(a+c)/2+rng.uniform(-.5,.5),y,pr[i]*.5-.45,rng)
            if rng.random()<.30:macetero(m,f,u0+.25,u0+.25+min(1.7,bw*.4),y,pr[i]-.48,pr[i]-.12,rng,colg=False)
def f_reticula(m,f,L,y0,n,h,rng,conc=UNO,mat=1,met=SUV['negro'],desde=0.,bay=3.9,prof=.95,verde=.42,marcoW=0.):
    """trama profunda de concreto visto con maceteros, celosias de madera y ventanas remetidas"""
    b=max(1,round(L/bay));bw=L/b;e=.17;esp=.40
    for k in range(n):
        y=y0+k*h
        if y+h<desde:continue
        d=det_y(y);yt=y+h-esp
        m.caja(f,0,L,yt,y+h,-prof,marcoW,mat,conc,'fd');m.quad(f(0,y+h,marcoW),f(L,y+h,marcoW),f(L,y+h,-prof),f(0,y+h,-prof),mat,conc)
        for i in range(b+1):
            u=i*bw;a=max(0,u-e);c=min(L,u+e);m.caja(f,a,c,y,yt,-prof,marcoW,mat,conc,'f'+('l' if i else 'l')+'r')
        for i in range(b):
            u0,u1=i*bw+e,(i+1)*bw-e;t,s=cuarto_res(rng);x=rng.random();cu=(i*bw,(i+1)*bw,y,yt)
            if x<verde: # macetero con ventana
                pv=y+.62;macetero(m,f,u0+.02,u1-.02,y,-.52,-.06,rng,alto=.5,colg=True,dens=1.2)
                m.muro(f,u0,u1,y,yt,-prof,[(u0+.05,u1-.05,pv,yt-.05)],mat,conc)
                m.jambas(f,u0+.05,u1-.05,pv,yt-.05,-prof-.1,-prof,mat,conc);m.ventana(f,u0+.05,u1-.05,pv,yt-.05,-prof-.1,met,2,cu,5,t,s,d,luz=luzres(s))
            elif x<verde+.30: # celosia corrediza
                m.ventana(f,u0,u1,y+.02,yt,-prof,met,3,cu,5,t,s,d,luz=luzres(s))
                w=(u1-u0)*rng.uniform(.38,.62);o=rng.choice([u0,u1-w]);listones(m,f,o,o+w,y+.03,yt-.02,-.16,UNO,d)
                baranda_vidrio(m,f,u0,u1,y,-.12,met,alto=.95)
            else: # terraza remetida
                w=-prof-1.25;m.quad(f(u0,y+.02,-prof),f(u1,y+.02,-prof),f(u1,y+.02,w),f(u0,y+.02,w),M['loseta'],(.6,.58,.54))
                m.quad(f(u0,yt,w),f(u1,yt,w),f(u1,yt,-prof),f(u0,yt,-prof),4,(1.05,1,.95))
                m.quad(f(u0,y,-prof),f(u0,y,w),f(u0,yt,w),f(u0,yt,-prof),mat,conc);m.quad(f(u1,y,w),f(u1,y,-prof),f(u1,yt,-prof),f(u1,yt,w),mat,conc)
                m.ventana(f,u0,u1,y+.02,yt,w,met,3,cu,5,t,s,d,luz=luzres(s));baranda_vidrio(m,f,u0,u1,y,-.12,met)
                if y<42:muebles_balcon(m,f,(u0+u1)/2,y+.02,-.95,rng)
def f_celosia(m,f,L,y0,n,h,rng,borde=SUV['hueso'],met=SUV['bronce'],desde=0.,bay=4.0,cubre=.5,tm=UNO):
    """piel de listones de madera corredizos delante de mamparas"""
    b=max(1,round(L/bay));bw=L/b
    for k in range(n):
        y=y0+k*h
        if y+h<desde:continue
        d=det_y(y);yt=y+h-.22
        losa(m,f,0,L,y,.22,-1.05,.22,borde,ext='lr')
        if k==n-1:losa(m,f,0,L,y+h,.22,-1.05,.22,borde,ext='lr')
        for i in range(b):
            u0,u1=i*bw,(i+1)*bw;t,s=cuarto_res(rng)
            if i%2==0:m.caja(f,u0,u0+.16,y,yt,-1.05,-.1,0,borde,'flr')
            ini=u0+.16 if i%2==0 else u0
            m.ventana(f,ini,u1,y+.02,yt,-1.05,met,3,(u0,u1,y,yt),5.4,t,s,d,luz=luzres(s))
            if rng.random()<.28 and y<40:macetero(m,f,u0+.4,u0+2.0,y,-.55,-.2,rng,colg=False)
        baranda_vidrio(m,f,.05,L-.05,y,.10,met,alto=1.0)
        np_=int(L/1.32);pw=L/np_;run=rng.random()<.5
        for i in range(np_):
            if rng.random()<.22:run=not run
            if run and (i*pw>.1) and rng.random()<cubre*1.6:listones(m,f,i*pw+.03,(i+1)*pw-.03,y+.02,yt-.01,.02,tm,d)
        for v in (y+.0,yt-.04):m.caja(f,0,L,v,v+.04,-.06,.05,6,met,'ftd')
def f_ladrillo(m,f,L,y0,n,h,rng,met=SUV['negro'],desde=0.,bay=3.7,tint=UNO,conc=(1.15,1.12,1.05),balcon=.55,mat=3,retiro=0.):
    """ladrillo caravista con vanos altos, dinteles de concreto y balconcitos de fierro"""
    b=max(1,round(L/bay));bw=L/b
    for k in range(n):
        y=y0+k*h
        if y+h<desde:continue
        d=det_y(y);yt=y+h
        vs=[];inf=[]
        for i in range(b):
            c=(i+.5)*bw;t,s=cuarto_res(rng);bal=((i+k)%2==0) if balcon else False
            if rng.random()<.12:bal=not bal
            an=1.9 if bal else 1.55;v0=y+.04 if bal else y+.85;v1=y+2.4;vs.append((c-an/2,c+an/2,v0,v1));inf.append((bal,t,s,i))
        m.muro(f,0,L,y,yt,0,vs,mat,tint)
        for (u0,u1,v0,v1),(bal,t,s,i) in zip(vs,inf):
            m.jambas(f,u0,u1,v0,v1,-.24,0,mat,tint,alfeizar=False)
            m.ventana(f,u0,u1,v0,v1,-.24,met,2,(i*bw,(i+1)*bw,y,yt-.2),4.6,t,s,d,luz=luzres(s))
            m.caja(f,u0-.14,u1+.14,v1,v1+.2,0,.05,2,conc,'flrtd')
            if bal:
                m.caja(f,u0-.3,u1+.3,y-.12,y,0,.95,2,conc,'flrtd');baranda_barrotes(m,f,u0-.27,u1+.27,y,.92,met,lat=[(u0-.25,0),(u1+.25,0)],paso=.115 if d==2 else .16)
                if rng.random()<.5 and y<30:m.plantas.append(('arbusto',*f(u0+rng.uniform(0,.4),y,.55),rng.uniform(.5,.8),rng.uniform(0,6.28),rng.randrange(4)))
            else:
                m.caja(f,u0-.1,u1+.1,v0-.1,v0,-.24,.07,2,conc,'flrtd')
                if rng.random()<.35:macetero(m,f,u0+.05,u1-.05,v0,-.12,.2,rng,alto=.2,tint=SUV['terracota'],colg=True,dens=1.4)
        if k and k%3==0:m.caja(f,0,L,y-.18,y,0,.06,2,conc,'ftd')
def f_racional(m,f,L,y0,n,h,rng,banda=SUV['celeste'],aire=.35,desde=0.,met=SUV['acero'],blanco=SUV['blanco'],bay=3.6):
    """racionalismo de los 60: bandas de color, ventana corrida y aleros finos"""
    b=max(1,round(L/bay));bw=L/b
    for k in range(n):
        y=y0+k*h
        if y+h<desde:continue
        d=det_y(y);v0=y+.95;v1=y+2.42
        m.caja(f,0,L,y,v0,-.02,.18,0,banda,'flrd');m.caja(f,0,L,v0-.06,v0,-.05,.26,0,blanco,'flrtd')
        m.caja(f,0,L,v1,v1+.12,-.05,.62,0,blanco,'flrtd');m.plano(f,0,L,v1+.12,y+h,0,0,blanco)
        for i in range(b):
            u0,u1=i*bw,(i+1)*bw;t,s=cuarto_res(rng)
            m.caja(f,u0,u0+.14,v0,v1,-.05,.02,0,blanco,'flr')
            m.ventana(f,u0+.14,u1,v0,v1,-.05,met,3,(u0,u1,y,y+h-.25),4.8,t,s,d,luz=luzres(s))
            if rng.random()<aire:
                a=u0+rng.uniform(.4,bw-1.4);m.caja(f,a,a+.85,y+.22,y+.80,.2,.52,6,(.75,.75,.73),'flrtd');m.caja(f,a+.08,a+.60,y+.28,y+.74,.52,.525,6,(.2,.2,.2),'f')
def f_vidrio(m,f,L,y0,n,h,rng,al=SUV['champan'],desde=0.,mod=1.5,aleta=.26,tinte=1,opaco=(.10,.13,.15)):
    """muro cortina con aletas verticales"""
    c=max(1,round(L/mod));mw=L/c;M6=M['metal']
    for k in range(n):
        y=y0+k*h
        if y+h<desde:continue
        d=det_y(y);v0=y+.42;v1=y+h-.42
        m.plano(f,0,L,y,v0,0,M6,opaco,.18);m.plano(f,0,L,v1,y+h,0,M6,opaco,.18)
        m.caja(f,0,L,v0-.03,v0+.03,0,.07,M6,al,'ftd');m.caja(f,0,L,v1-.03,v1+.03,0,.07,M6,al,'ftd')
        for g in range(0,c,4):
            a,b_=g*mw,min(c,g+4)*mw;s=rng.randrange(256);m.vidrio(f,a,b_,v0,v1,-.02,(a,b_,y,y+h-.3),7.5,OFI,s,tinte,luz=1.7 if s<150 else .02)
        for i in range(c+1):
            u=i*mw;m.caja(f,max(0,u-.035),min(L,u+.035),y,y+h,-.02,aleta if i%2==0 else .08,M6,al,'flr')
def f_ciega(m,f,L,y0,y1,rng,tint=SUV['hueso'],mat=0,desde=0.,ductos=True,junta=3.2):
    """medianera: muro ciego con juntas y ventanas altas de bano"""
    y=max(y0,desde);vs=[]
    m.plano(f,0,L,y,y1,0,mat,tint)
    if mat==0:
        k=y0
        while k<y1:
            if k>y+.3:m.caja(f,0,L,k-.012,k+.012,0,.006,6,tuple(.55*c for c in tint),'f')
            k+=junta
def f_fondo(m,f,L,y0,n,h,rng,tint=SUV['hueso'],desde=0.,met=SUV['acero'],bay=3.6):
    b=max(1,round(L/bay));bw=L/b
    for k in range(n):
        y=y0+k*h
        if y+h<desde:continue
        vs=[(i*bw+.9,i*bw+bw-.9,y+1.,y+2.3) for i in range(b)];m.muro(f,0,L,y,y+h,0,vs,0,tint)
        for i,v in enumerate(vs):
            t,s=cuarto_res(rng);m.jambas(f,*v,-.12,0,0,tint);m.ventana(f,*v,-.12,met,2,(i*bw,(i+1)*bw,y,y+h-.2),4,t,s,0,luz=luzres(s))
# ------------------------------------------------------------------ planta baja
def f_baja(m,f,L,H,rng,partes,muro=SUV['blanco'],mat=0,met=SUV['negro'],alero=None,retiro=.0):
    """partes: lista de (tipo,ancho relativo,opciones). tipos: tienda, cafe, lobby, cochera, muro, oficina"""
    tot=sum(p[1] for p in partes);u=0
    for tp,an,op in partes:
        w=L*an/tot;u0,u1=u,u+w;u=u1;s=rng.randrange(256);hv=min(3.35,H-.9)
        if tp=='muro':m.plano(f,u0,u1,0,H,0,mat,muro);continue
        if tp=='cochera':
            a,c=u0+.5,u1-.5;m.muro(f,u0,u1,0,H,0,[(a,c,0,2.7)],mat,muro);m.jambas(f,a,c,0,2.7,-.5,0,mat,muro,alfeizar=False)
            k=14
            for i in range(k):m.caja(f,a,c,2.7*i/k+.01,2.7*(i+1)/k-.01,-.5,-.46,6,SUV['grafito'],'ftd')
            m.luces.append((*f((a+c)/2,2.6,-.2),0,-1,0,2.2,.9,.1,.2));continue
        pil=op.get('pilar',.32)
        prof=op.get('prof',-.35);tipo={'tienda':TIENDA,'cafe':CAFE,'lobby':LOBBY,'oficina':SHOW}[tp];tipo=op.get('int',tipo)
        a,c=u0+pil,u1-pil
        m.muro(f,u0,u1,0,H,0,[(a,c,0,hv)],mat,muro);m.jambas(f,a,c,0,hv,prof,0,mat,muro,alfeizar=False)
        m.quad(f(a,.02,0),f(c,.02,0),f(c,.02,prof),f(a,.02,prof),M['granito'],(1.3,1.25,1.2))
        # mampara con puerta
        pd=1.1;pc=op.get('puerta',.5);px=a+(c-a-pd)*pc;cu=(u0,u1,0,H-.3);E=op.get('luz',3.2);S=250
        zoc=.0 if tp in('lobby','cafe') else .38
        for (x0,x1) in ((a,px),(px+pd,c)):
            if x1-x0<.3:continue
            if zoc:m.caja(f,x0,x1,0,zoc,prof-.05,prof+.08,op.get('zmat',4),(.8,.8,.8),'ft')
            m.ventana(f,x0,x1,zoc,hv,prof,met,max(1,round((x1-x0)/1.6)),cu,op.get('fondo',7.),tipo,S-rng.randrange(40),2,luz=E,trave=2.45)
        m.ventana(f,px,px+pd,0,hv,prof,met,1,cu,7.,tipo,S-rng.randrange(40),2,luz=E,trave=2.45)
        m.caja(f,px+pd-.16,px+pd-.12,.9,1.5,prof+.06,prof+.12,6,SUV['acero'],'flrtd')
        if op.get('toldo'):
            t=op['toldo'];y1=hv+.12;y0=hv-.38;ww=1.45
            for x in range(8):
                g0=a+(c-a)*x/8;g1=a+(c-a)*(x+1)/8;tt=t if x%2==0 or not op.get('rayas') else (.88,.86,.8)
                m.quad(f(g0,y0,ww),f(g1,y0,ww),f(g1,y1,.02),f(g0,y1,.02),0,tt);m.quad(f(g0,y1-.02,.02),f(g1,y1-.02,.02),f(g1,y0-.02,ww),f(g0,y0-.02,ww),0,tt)
                m.caja(f,g0,g1,y0-.2,y0,ww-.004,ww,0,tt,'fb')
            m.quad(f(a,y0,.0),f(a,y0,ww),f(a,y1,.02),f(a,y1,.02),0,t);m.quad(f(c,y0,ww),f(c,y0,.0),f(c,y1,.02),f(c,y1,.02),0,t)
        if op.get('letrero'):
            n=op['letrero'];yl=hv+.55 if not op.get('toldo') else hv+.62
            m.letreros.append((n,f((a+c)/2,yl,.09),f(1,0,0),f(0,0,0),op.get('altoL',.5),m.trozo,f(0,0,1)))
        if op.get('mesas'):
            nm=int((c-a)/2.1)
            for i in range(nm):
                mu=a+(c-a)*(i+.5)/nm;mw=1.55;g=SUV['negro']
                m.tubo(f(mu,.72,mw),f(mu,.75,mw),.36,.36,12,4,(1.5,1.4,1.3),tapa=True);m.tubo(f(mu,0,mw),f(mu,.72,mw),.03,.03,6,6,g);m.tubo(f(mu,0,mw),f(mu,.03,mw),.22,.2,10,6,g,tapa=True)
                for sx in(-.66,.66):
                    m.caja(f,mu+sx-.21,mu+sx+.21,.43,.46,mw-.21,mw+.21,4,(1.1,1.,.9),'flrtdb');k=.19 if sx>0 else -.21
                    m.caja(f,mu+sx+k,mu+sx+k+.02,.46,.86,mw-.2,mw+.2,4,(1.1,1.,.9),'flrtb')
                    for p,q in((-.18,-.18),(.18,-.18),(-.18,.18),(.18,.18)):m.caja(f,mu+sx+p-.013,mu+sx+p+.013,0,.43,mw+q-.013,mw+q+.013,6,g,'flrb')
        if op.get('macetas'):
            for uu in (a-.05,c+.05):
                m.caja(f,uu-.28,uu+.28,0,.62,.25,.81,0,SUV['grafito'],'flrtb');m.plantas.append(('arbusto',*f(uu,.58,.53),1.05,rng.uniform(0,6.28),rng.randrange(4)))
        if op.get('faroles',True):
            for uu in (u0+.02+pil*.5,):
                m.caja(f,uu-.05,uu+.05,2.35,2.75,0,.1,6,SUV['negro'],'flrtd');m.caja(f,uu-.04,uu+.04,2.75,2.77,.01,.09,0,(1,.82,.6),'t',tipo=1);m.caja(f,uu-.04,uu+.04,2.33,2.35,.01,.09,0,(1,.82,.6),'d',tipo=1)
                m.luces.append((*f(uu,2.2,.2),0,-1,0,1.1,.75,.0,.1))
# ------------------------------------------------------------------ coronacion y azotea
def coronar(m,car,y,muro=SUV['blanco'],mat=0,alto=1.05,esp=.18,tapa=SUV['grafito']):
    for k in ('frente','mas','menos','fondo'):
        f,L=car[k];m.caja(f,0,L,y,y+alto,-esp,0,mat,muro,'fb');m.caja(f,-.02,L+.02,y+alto,y+alto+.05,-esp-.03,.03,6,tapa,'ftbd')
def azotea(m,x0,x1,z0,z1,y,rng,lado,terraza=True,tanques=True,piso=10):
    m.piso(x0+.15,x1-.15,z0+.15,z1-.15,y+.02,piso,(.95,.95,.95))
    cx=x0+(x1-x0)*(.62 if lado>0 else .38);cz=(z0+z1)/2+rng.uniform(-2,2)
    m.cajaw(cx-2.6,cx+2.6,y,y+3.1,cz-3.2,cz+3.2,0,SUV['hueso'],'flrtb');m.cajaw(cx-2.8,cx+2.8,y+3.1,y+3.3,cz-3.4,cz+3.4,2,UNO,'flrtdb')
    m.cajaw(cx-1.2,cx-.2,y+.05,y+2.15,cz+3.2,cz+3.23,6,SUV['grafito'],'f')
    if tanques:
        for i in range(rng.randint(2,3)):
            px=cx-1.6+i*1.5;m.tubo((px,y+3.3,cz-1.4),(px,y+4.7,cz-1.4),.62,.62,14,6,(.05,.05,.055),.45);m.tubo((px,y+4.7,cz-1.4),(px,y+5.05,cz-1.4),.62,.25,14,6,(.05,.05,.055),.45,tapa=True)
    for i in range(rng.randint(3,6)):
        px=rng.uniform(x0+1.5,x1-2.5);pz=rng.uniform(z0+1.5,z1-2.5)
        if abs(px-cx)<4 and abs(pz-cz)<4.6:continue
        m.cajaw(px,px+.95,y+.2,y+1.0,pz,pz+.4,6,(.72,.72,.70),'flrtb');m.cajaw(px+.1,px+.7,y+.28,y+.92,pz+.4,pz+.41,6,(.15,.15,.15),'f')
    if terraza: # pergola hacia la avenida
        a=x0+.8 if lado>0 else x1-5.6;zz=z0+2.2;zl=min(9.,(z1-z0)-4.4)
        for px in(a,a+4.7):
            for pz in (zz,zz+zl):m.cajaw(px,px+.14,y,y+2.7,pz-.07,pz+.07,4,UNO,'flrb')
        for px in(a,a+4.7):m.cajaw(px,px+.14,y+2.7,y+2.92,zz-.4,zz+zl+.4,4,UNO,'flrtdb')
        n=int(zl/.42)
        for i in range(n+1):m.cajaw(a-.3,a+5.1,y+2.92,y+3.06,zz+zl*i/n-.03,zz+zl*i/n+.03,4,UNO,'fbtd')
        f=marco((a,y,zz+zl/2),(1,0),(0,1));m.caja(f,1.,3.4,.12,.42,-.5,.5,0,(.7,.66,.6),'flrtb');m.caja(f,1.,3.4,.42,.8,-.5,-.25,0,(.7,.66,.6),'flrtb')
        for i in range(6):
            pz=zz+zl*i/5.;px=a+(-.25 if lado>0 else 4.9);m.cajaw(px-.3,px+.3,y,y+.5,pz-.45,pz+.45,2,UNO,'flrtb');m.plantas.append(('arbusto',px,y+.45,pz,rng.uniform(.8,1.3),rng.uniform(0,6.28),rng.randrange(4)))
def nucleo(m,x0,x1,z0,z1,y1):
    """caja oscura interior: tapa rendijas entre piezas"""
    m.cajaw(x0,x1,.05,y1,z0,z1,6,(.012,.012,.014),'flrtb',.9)
def marco_pantalla(m,p):
    """bastidor de acero de una pantalla LED. p: dict con pos, rot, w, h, montaje"""
    x,y,z=p['pos'];a=p['rot'];c,s=math.cos(a),math.sin(a);w,h=p['w'],p['h']
    f=marco((x-w/2*c,y-h/2,z+w/2*s),(c,-s),(s,c));g=(.045,.046,.05);b=.16
    m.caja(f,-b,w+b,-b,0,-.32,.05,6,g,'flrtdb',.4);m.caja(f,-b,w+b,h,h+b,-.32,.05,6,g,'flrtdb',.4);m.caja(f,-b,0,0,h,-.32,.05,6,g,'flrb',.4);m.caja(f,w,w+b,0,h,-.32,.05,6,g,'flrb',.4)
    m.quad(f(w,0,-.30),f(0,0,-.30),f(0,h,-.30),f(w,h,-.30),6,g,.5)
    return f
