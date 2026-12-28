"""Constructor de la malla de la avenida. Todo son cuadrilateros con material, tinte y tipo."""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import numpy as np
MAT={n:i for i,n in enumerate("estuco entablillado concreto ladrillo madera travertino metal granito loseta cesped pastelero tierra asfalto vieja grava celosia".split())}
# albedo medio por material (para el calculo de luz); el tinte lo multiplica
ALB=np.array([.92,.40,.46,.26,.23,.62,.85,.38,.42,.13,.27,.12,.085,.88,.48,.14],np.float32)
RUG=[.9,.85,.8,.9,.6,.55,.35,.6,.85,.95,.9,1,.85,.9,.95,.7]
SUV=dict(blanco=(.86,.85,.82),hueso=(.80,.76,.68),gris=(.52,.52,.51),grafito=(.12,.125,.13),negro=(.03,.031,.033),bronce=(.16,.115,.075),champan=(.62,.48,.30),
 rojo=(.46,.10,.07),ocre=(.72,.44,.15),anil=(.10,.20,.36),verde=(.09,.20,.14),terracota=(.55,.25,.15),celeste=(.50,.62,.66),crema=(.83,.74,.56),acero=(.48,.49,.50),rosa=(.72,.42,.36))
UNO=(1.,1.,1.)
def marco(o,U,W):
    ox,oy,oz=o;ux,uz=U;wx,wz=W
    return lambda u,v,w:(ox+u*ux+w*wx,oy+v,oz+u*uz+w*wz)
def caras_edificio(lado,xa,xb,z0,z1,y=0.):
    """frente a la avenida, costado +z, costado -z, fondo. lado=+1 derecha, -1 izquierda. xa = plano de fachada"""
    lo,hi=min(xa,xb),max(xa,xb)
    if lado>0: fr=(marco((xa,y,z0),(0,1),(-1,0)),z1-z0);bk=(marco((xb,y,z1),(0,-1),(1,0)),z1-z0)
    else: fr=(marco((xa,y,z1),(0,-1),(1,0)),z1-z0);bk=(marco((xb,y,z0),(0,1),(-1,0)),z1-z0)
    return dict(frente=fr,mas=(marco((lo,y,z1),(1,0),(0,1)),hi-lo),menos=(marco((hi,y,z0),(-1,0),(0,-1)),hi-lo),fondo=bk)
class Malla:
    def __init__(s):
        s.q=[];s.a=[];s.t=[]        # cuadrilateros opacos: 12 coords, (mat,r,g,b,rug,tipo), trozo
        s.g=[];s.ga=[];s.gt=[]      # vidrio con interior
        s.r=[];s.ra=[];s.rt=[]      # vidrio de barandas (transparente)
        s.plantas=[];s.luces=[];s.halos=[];s.letreros=[];s.trozo='base';s.pant=[];s.choques=[]
    def quad(s,a,b,c,d,mat,tint=UNO,rug=None,tipo=0):
        s.q.append((*a,*b,*c,*d));s.a.append((mat,*tint,RUG[mat] if rug is None else rug,tipo));s.t.append(s.trozo)
    def caja(s,f,u0,u1,v0,v1,w0,w1,mat,tint=UNO,caras='flrtd',rug=None,tipo=0):
        q=s.quad
        if 'f' in caras:q(f(u0,v0,w1),f(u1,v0,w1),f(u1,v1,w1),f(u0,v1,w1),mat,tint,rug,tipo)
        if 'b' in caras:q(f(u1,v0,w0),f(u0,v0,w0),f(u0,v1,w0),f(u1,v1,w0),mat,tint,rug,tipo)
        if 'r' in caras:q(f(u1,v0,w1),f(u1,v0,w0),f(u1,v1,w0),f(u1,v1,w1),mat,tint,rug,tipo)
        if 'l' in caras:q(f(u0,v0,w0),f(u0,v0,w1),f(u0,v1,w1),f(u0,v1,w0),mat,tint,rug,tipo)
        if 't' in caras:q(f(u0,v1,w1),f(u1,v1,w1),f(u1,v1,w0),f(u0,v1,w0),mat,tint,rug,tipo)
        if 'd' in caras:q(f(u0,v0,w0),f(u1,v0,w0),f(u1,v0,w1),f(u0,v0,w1),mat,tint,rug,tipo)
    def plano(s,f,u0,u1,v0,v1,w,mat,tint=UNO,rug=None,tipo=0):
        s.quad(f(u0,v0,w),f(u1,v0,w),f(u1,v1,w),f(u0,v1,w),mat,tint,rug,tipo)
    def piso(s,x0,x1,z0,z1,y,mat,tint=UNO,rug=None,tipo=0):
        s.quad((x0,y,z1),(x1,y,z1),(x1,y,z0),(x0,y,z0),mat,tint,rug,tipo)
    def cajaw(s,x0,x1,y0,y1,z0,z1,mat,tint=UNO,caras='flrtdb',rug=None,tipo=0):
        s.caja(marco((0,0,0),(1,0),(0,1)),x0,x1,y0,y1,z0,z1,mat,tint,caras,rug,tipo)
    def tubo(s,p0,p1,r0,r1,n,mat,tint=UNO,rug=None,tipo=0,tapa=False):
        p0=np.array(p0,float);p1=np.array(p1,float);d=p1-p0;L=np.linalg.norm(d);d/=L
        a=np.cross(d,(0,0,1) if abs(d[2])<.9 else (1,0,0));a/=np.linalg.norm(a);b=np.cross(d,a)
        th=np.linspace(0,2*np.pi,n+1);c=[np.cos(t)*a+np.sin(t)*b for t in th]
        for i in range(n):
            s.quad(tuple(p0+c[i]*r0),tuple(p0+c[i+1]*r0),tuple(p1+c[i+1]*r1),tuple(p1+c[i]*r1),mat,tint,rug,tipo)
            if tapa:s.quad(tuple(p1),tuple(p1+c[i]*r1),tuple(p1+c[i+1]*r1),tuple(p1),mat,tint,rug,tipo)
    def muro(s,f,u0,u1,v0,v1,w,vanos,mat,tint=UNO,rug=None):
        """muro con vanos rectangulares (no solapados en u)"""
        us=u0
        for (a,b,c,d) in sorted(vanos):
            if a>us+1e-4:s.plano(f,us,a,v0,v1,w,mat,tint,rug)
            if c>v0+1e-4:s.plano(f,a,b,v0,c,w,mat,tint,rug)
            if d<v1-1e-4:s.plano(f,a,b,d,v1,w,mat,tint,rug)
            us=b
        if u1>us+1e-4:s.plano(f,us,u1,v0,v1,w,mat,tint,rug)
    def jambas(s,f,u0,u1,v0,v1,w0,w1,mat,tint=UNO,alfeizar=True,rug=None):
        """caras interiores de un vano, de w1 (exterior) a w0 (vidrio)"""
        q=s.quad
        q(f(u0,v0,w1),f(u0,v0,w0),f(u0,v1,w0),f(u0,v1,w1),mat,tint,rug)
        q(f(u1,v0,w0),f(u1,v0,w1),f(u1,v1,w1),f(u1,v1,w0),mat,tint,rug)
        q(f(u0,v1,w0),f(u1,v1,w0),f(u1,v1,w1),f(u0,v1,w1),mat,tint,rug)
        if alfeizar:q(f(u0,v0,w1),f(u1,v0,w1),f(u1,v0,w0),f(u0,v0,w0),mat,tint,rug)
    def vidrio(s,f,u0,u1,v0,v1,w,cuarto,prof,tipo,sem,tinte=0,luz=0.):
        """cuarto=(U0,U1,V0,V1): habitacion a la que pertenece el pano. tipo: atlas de interiores. luz: emision para el calculo"""
        U0,U1,V0,V1=cuarto;a=(u0-U0)/(U1-U0);b=(u1-U0)/(U1-U0);c=(v0-V0)/(V1-V0);d=(v1-V0)/(V1-V0)
        s.g.append((*f(u0,v0,w),*f(u1,v0,w),*f(u1,v1,w),*f(u0,v1,w)))
        s.ga.append((a,c,b,c,b,d,a,d,U1-U0,V1-V0,prof,tipo,sem,tinte,luz));s.gt.append(s.trozo)
    def baranda(s,a,b,c,d,tinte=0):
        s.r.append((*a,*b,*c,*d));s.ra.append((tinte,));s.rt.append(s.trozo)
    def ventana(s,f,u0,u1,v0,v1,w,tint,paneles,cuarto,prof,tipo,sem,det=2,tinte=0,luz=0.,anc=.055,fondo=.07,trave=None):
        """carpinteria + vidrio. w = plano del vidrio"""
        M=MAT['metal'];e=anc;wf=w+fondo
        # marco perimetral
        s.plano(f,u0,u1,v0,v0+e,wf,M,tint);s.plano(f,u0,u1,v1-e,v1,wf,M,tint)
        s.plano(f,u0,u0+e,v0+e,v1-e,wf,M,tint);s.plano(f,u1-e,u1,v0+e,v1-e,wf,M,tint)
        if det>0:s.jambas(f,u0+e,u1-e,v0+e,v1-e,w,wf,M,tint)
        n=paneles;pw=(u1-u0)/n
        for i in range(1,n):
            c=u0+pw*i;s.caja(f,c-e*.6,c+e*.6,v0+e,v1-e,w,wf,M,tint,'flr' if det>0 else 'f')
        if trave:
            s.caja(f,u0+e,u1-e,trave-e*.5,trave+e*.5,w,wf,M,tint,'ftd' if det>0 else 'f')
        s.vidrio(f,u0+e*.5,u1-e*.5,v0+e*.5,v1-e*.5,w,cuarto,prof,tipo,sem,tinte,luz)
    def arrays(s):
        q=np.array(s.q,np.float32).reshape(-1,4,3);a=np.array(s.a,np.float32)
        return q,a,np.array(s.t)
