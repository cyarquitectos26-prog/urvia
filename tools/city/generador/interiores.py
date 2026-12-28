"""16 ambientes amoblados renderizados con Cycles para verlos a traves de las ventanas (paralaje interior)."""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import bpy,math,random,sys,os,time
W,H,D=4.4,2.7,5.0;OUT=(RAIZ+'tex/int/');os.makedirs(OUT,exist_ok=True)
sel=[int(a) for a in sys.argv[1].split(',')] if len(sys.argv)>1 else range(16);SPP=int(sys.argv[2]) if len(sys.argv)>2 else 96
MT={}
def mat(n,c,r=.5,m=0.,e=0.,ec=None):
    k=(n,c,r,m,e,ec)
    if k in MT:return MT[k]
    x=bpy.data.materials.new(n);x.use_nodes=True;b=x.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m
    if e:b.inputs['Emission Color'].default_value=(*(ec or c),1);b.inputs['Emission Strength'].default_value=e
    MT[k]=x;return x
def madera(n,c1,c2,esc=(1,14,1),r=.45):
    if n in MT:return MT[n]
    x=bpy.data.materials.new(n);x.use_nodes=True;t=x.node_tree;b=t.nodes['Principled BSDF'];co=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=esc;nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=3;nz.inputs['Detail'].default_value=8;rp=t.nodes.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].position=.35;rp.color_ramp.elements[1].position=.68;rp.color_ramp.elements[0].color=(*c1,1);rp.color_ramp.elements[1].color=(*c2,1)
    t.links.new(co.outputs['Object'],mp.inputs[0]);t.links.new(mp.outputs[0],nz.inputs[0]);t.links.new(nz.outputs[0],rp.inputs[0]);t.links.new(rp.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=r;MT[n]=x;return x
def caja(x0,x1,y0,y1,z0,z1,m,bev=.012):
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));o=bpy.context.object;o.scale=(abs(x1-x0),abs(y1-y0),abs(z1-z0));bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=min(bev,.45*min(abs(x1-x0),abs(y1-y0),abs(z1-z0)));b.segments=3
        for p in o.data.polygons:p.use_smooth=True
        try:o.modifiers.new('n','WEIGHTED_NORMAL')
        except Exception:pass
    return o
def cil(x,y,z0,z1,r,m,r2=None,n=32):
    if r2 is None:bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=z1-z0,location=(x,y,(z0+z1)/2))
    else:bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r2,depth=z1-z0,location=(x,y,(z0+z1)/2))
    o=bpy.context.object;o.data.materials.append(m);[setattr(p,'use_smooth',True) for p in o.data.polygons];return o
def esf(x,y,z,r,m):bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(x,y,z),segments=28,ring_count=16);o=bpy.context.object;o.data.materials.append(m);bpy.ops.object.shade_smooth();return o
def luz(x,y,z,e,r=.08,c=(1,.70,.42)):
    l=bpy.data.lights.new('l','POINT');l.energy=e;l.shadow_soft_size=r;l.color=c;o=bpy.data.objects.new('l',l);bpy.context.scene.collection.objects.link(o);o.location=(x,y,z)
def foco(x,y,z,e,c=(1,.76,.52),a=1.3):
    l=bpy.data.lights.new('s','SPOT');l.energy=e;l.spot_size=a;l.spot_blend=.7;l.shadow_soft_size=.05;l.color=c;o=bpy.data.objects.new('s',l);bpy.context.scene.collection.objects.link(o);o.location=(x,y,z)
    cil(x,y,H-.012,H-.002,.055,mat('foco',(1,.9,.75),.5,0,14,(1,.85,.65)))
B=lambda *a:mat('p%s'%str(a),a if len(a)==3 else a[0],.6)
BL=mat('blanco',(.80,.78,.74),.75);NG=mat('negro',(.02,.02,.022),.4);OR=mat('oro',(.75,.52,.25),.3,1.);TE=lambda c:mat('tela%s'%str(c),c,.95);PA=lambda t=(1,.80,.55),e=5.:mat('pantalla%s%s'%(t,e),t,.8,0,e,t)
def base(pared=(.80,.77,.72),piso='roble',fondo=None,techo=(.86,.85,.82),izq=None,der=None):
    pi={'roble':madera('roble',(.20,.11,.055),(.40,.25,.13),(1,.12,1)),'gris':mat('micro',(.36,.35,.33),.35),'marmol':mat('marm',(.62,.59,.54),.12),'nogal':madera('nogal',(.10,.05,.025),(.22,.12,.06),(1,.12,1)),'losa':mat('losa',(.52,.50,.46),.3)}[piso]
    P=mat('pared%s'%str(pared),pared,.85)
    caja(-.2,W+.2,-.0,D+.2,-.2,0,pi,0);caja(-.2,W+.2,0,D+.2,H,H+.2,mat('techo%s'%str(techo),techo,.9),0);caja(-.2,0,0,D+.2,0,H,izq or P,0);caja(W,W+.2,0,D+.2,0,H,der or P,0);caja(0,W,D,D+.2,0,H,fondo or P,0)
    for a in((0,.012),(W-.012,W)):caja(*a,0,D,0,.09,BL,0)
    caja(0,W,D-.012,D,0,.09,BL,0)
def sofa(x,y,w,c,mira=-1,z=0):
    t=TE(c);d=.92;s=mira;caja(x,x+w,y,y+d,z+.10,z+.32,t,.05);n=max(2,round(w/.85));q=(w-.36)/n
    yb0,yb1=(y+d-.24,y+d) if s<0 else (y,y+.24);caja(x,x+w,yb0,yb1,z+.28,z+.80,t,.07)
    for a in((x,x+.18),(x+w-.18,x+w)):caja(*a,y,y+d,z+.12,z+.60,t,.06)
    for i in range(n):caja(x+.18+q*i+.01,x+.18+q*(i+1)-.01,y+(.02 if s<0 else .22),y+d-(.22 if s<0 else .02),z+.32,z+.47,t,.05)
    return t
def cojin(x,y,z,c):o=caja(x-.21,x+.21,y-.07,y+.07,z,z+.40,TE(c),.07);o.rotation_euler=(.25,0,random.uniform(-.2,.2))
def silla(x,y,a,c=(.30,.17,.09),asiento=(.55,.50,.43)):
    e=bpy.data.objects.new('e',None);bpy.context.scene.collection.objects.link(e);m=madera('sil',(.16,.09,.045),(.30,.18,.09));p=[caja(-.23,.23,-.23,.23,.43,.49,TE(asiento),.02),caja(-.22,.22,.19,.235,.55,.86,m,.015)]
    for u in(-.19,.19):
        for v in(-.19,.19):p.append(cil(u,v,0,.86 if v>0 else .44,.016,m,n=10))
    for q in p:q.parent=e
    e.location=(x,y,0);e.rotation_euler=(0,0,a)
def cuadro(x,z,w,h,s,y=D-.03,cols=None):
    r=random.Random(s);caja(x,x+w,y-.02,y,z,z+h,NG,.004);caja(x+.05,x+w-.05,y-.026,y-.018,z+.05,z+h-.05,mat('lienzo%d'%s,cols or (.82,.78,.70),.9),0)
    for i in range(6):
        a=x+.08+r.random()*(w-.3);b=z+.08+r.random()*(h-.3);c=r.choice([(.72,.36,.16),(.10,.21,.30),(.78,.62,.36),(.16,.30,.24),(.62,.22,.16),(.88,.84,.76)]);caja(a,min(x+w-.06,a+r.uniform(.08,.4)*w),y-.0275-i*.0006,y-.024,b,min(z+h-.06,b+r.uniform(.08,.45)*h),mat('mancha%s'%str(c),c,.9),0)
def planta(x,y,h=1.3,s=1,mac=(.72,.68,.60)):
    r=random.Random(s);cil(x,y,0,.36,.15,mat('mac%s'%str(mac),mac,.7),.19);V=mat('hoja',(.05,.14,.045),.55);V2=mat('hoja2',(.09,.20,.06),.55)
    for i in range(24):
        a=r.random()*6.28;l=r.uniform(.35,.6)*h;z=.36+r.random()*h*.55
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=2,y_subdivisions=8,size=1,location=(x,y,z));o=bpy.context.object;me=o.data
        for v in me.vertices:
            t=v.co.y+.5;wd=.13*math.sin(math.pi*min(1,t*1.02+.02))**.8;v.co=(v.co.x*wd,t*l*.75,l*(.75*t-.9*t*t*.75)+.02*abs(v.co.x))
        o.rotation_euler=(0,0,a);o.data.materials.append(V if i%2 else V2);bpy.ops.object.shade_smooth()
def lamp_pie(x,y,h=1.55,e=38,c=(1,.78,.52)):
    cil(x,y,0,.03,.14,NG);cil(x,y,.03,h-.05,.012,OR,n=12);cil(x,y,h-.12,h+.16,.20,PA(c,4.2),.14);luz(x,y,h+.24,e*.5);luz(x,y,h-.2,e*.5)
def lamp_mesa(x,y,z,e=16):
    cil(x,y,z,z+.24,.055,mat('cer',(.6,.55,.48),.3),.03);cil(x,y,z+.24,z+.44,.15,PA((1,.78,.52),4.),.10);luz(x,y,z+.5,e*.5);luz(x,y,z+.2,e*.5)
def colgante(x,y,z,r=.16,e=34,tipo='globo'):
    cil(x,y,z,H,.006,NG,n=8)
    if tipo=='globo':esf(x,y,z,r*.75,PA((1,.86,.66),6.));luz(x,y,z-r,e)
    else:cil(x,y,z-.02,z+.2,r*1.3,mat('camp',(.03,.03,.032),.35),.05);cil(x,y,z-.024,z-.016,r*1.1,PA((1,.84,.6),16));luz(x,y,z-.10,e)
def cortinas(l=True,r=True,c=(.80,.76,.68)):
    m=TE(c)
    for on,x0,sg in((l,.03,1),(r,W-.03,-1)):
        if not on:continue
        for i in range(9):cil(x0+sg*(i*.062),.20+.03*(i%2),.02,H-.04,.037,m,n=12)
def estante(x,y,w,h,niv,libros=True,s=1,d=.32,m=None,z0=0.):
    r=random.Random(s);m=m or madera('est',(.18,.10,.05),(.34,.20,.10));caja(x,x+.03,y,y+d,z0,z0+h,m,.004);caja(x+w-.03,x+w,y,y+d,z0,z0+h,m,.004);caja(x,x+w,y+d-.015,y+d,z0,z0+h,m,0);k=h/niv
    for i in range(niv+1):caja(x,x+w,y,y+d,z0+min(i*k,h-.03),z0+min(i*k,h-.03)+.03,m,.003)
    if not libros:return k
    for i in range(niv):
        a=x+.05
        while a<x+w-.08:
            if r.random()<.10:a+=r.uniform(.08,.25);continue
            g=r.uniform(.018,.045);al=min(k-.06,r.uniform(.17,.27));c=r.choice([(.55,.13,.09),(.10,.18,.30),(.75,.66,.48),(.12,.25,.18),(.80,.77,.70),(.68,.42,.13),(.06,.06,.07),(.45,.30,.38),(.62,.60,.56)]);caja(a,min(a+g,x+w-.05),y+.06,y+.06+r.uniform(.14,.2),z0+i*k+.03,z0+i*k+.03+al,mat('lib%s'%str(c),c,.75),.002);a+=g+.002
    return k
def bano_luz(y,x0,x1,z=H-.02,e=60,c=(1,.95,.88)):
    caja(x0,x1,y-.05,y+.05,z-.03,z,PA(c,7.),0);l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=x1-x0;l.size_y=.1;l.energy=e;l.color=c;o=bpy.data.objects.new('a',l);bpy.context.scene.collection.objects.link(o);o.location=((x0+x1)/2,y,z-.04)
def s0():
    base(fondo=mat('acento',(.13,.20,.235),.85));sofa(.55,3.55,2.3,(.52,.49,.44));[cojin(*a) for a in((.95,3.98,.47,(.70,.36,.16)),(2.4,3.98,.47,(.12,.22,.28)))];caja(.7,2.9,1.7,3.6,.001,.012,TE((.62,.56,.47)),.005);caja(1.2,2.2,2.35,2.95,.30,.36,madera('mesa',(.16,.09,.045),(.30,.18,.09)),.02)
    for u in(1.26,2.14):caja(u-.02,u+.02,2.4,2.9,0,.3,NG,.004)
    cil(1.55,2.6,.36,.5,.06,mat('jarr',(.72,.42,.25),.4),.04);cuadro(.95,1.35,1.5,.85,3);lamp_pie(3.35,4.35);planta(3.95,3.2,1.5,2);sofa(3.15,2.2,.95,(.62,.34,.16),1);colgante(1.75,2.6,2.05,.2,30);foco(.8,4.4,H-.03,22);foco(2.6,4.4,H-.03,22)
def s10():
    base(pared=(.82,.79,.73),piso='nogal',izq=mat('lad',(.40,.18,.11),.9));sofa(1.3,3.5,2.4,(.12,.25,.19));[cojin(*a) for a in((1.75,3.92,.47,(.78,.60,.34)),(3.2,3.92,.47,(.80,.76,.68)))];caja(1.1,3.8,1.6,3.5,.001,.012,TE((.70,.65,.57)),.005);cil(2.5,2.5,.32,.36,.45,mat('mar',(.75,.73,.70),.15));cil(2.5,2.5,0,.32,.05,OR)
    estante(.06,2.0,1.2,2.1,6,s=5,d=.30).__class__;cuadro(1.8,1.35,.62,.85,7);cuadro(2.62,1.35,.62,.85,8);lamp_pie(4.0,4.4,1.6,44);planta(.45,4.4,1.6,4,(.2,.2,.2));colgante(2.5,2.5,1.95,.24,34,'camp');foco(3.4,4.3,H-.03,20)
def s1():
    base(pared=(.78,.74,.67),fondo=madera('panel',(.17,.095,.05),(.30,.18,.095),(9,1,.4)));caja(1.0,3.4,1.9,2.95,.72,.77,madera('mesa',(.16,.09,.045),(.30,.18,.09)),.02)
    for u in(1.35,3.05):caja(u-.05,u+.05,2.1,2.75,0,.72,NG,.01)
    for u in(1.4,2.2,3.0):silla(u,1.62,math.pi);silla(u,3.22,0)
    for u in(1.5,2.2,2.9):colgante(u,2.42,1.72,.15,20,'globo');cil(u,2.42,.77,.785,.14,BL)
    caja(.9,3.5,4.5,4.95,.15,.80,mat('bufet',(.80,.77,.71),.5),.01);lamp_mesa(1.2,4.7,.80);cil(3.0,4.7,.80,1.12,.07,OR,.04);cuadro(1.65,1.2,1.1,.95,11);planta(.4,4.3,1.6,6);foco(2.2,4.3,H-.03,26)
def s2():
    base(pared=(.82,.80,.76),piso='losa');M=mat('mueble',(.13,.17,.18),.4);T=mat('tablero',(.74,.72,.68),.15);N=madera('mesa',(.16,.09,.045),(.30,.18,.09));caja(.05,3.45,4.35,4.98,.08,.88,M,.006);caja(.05,3.45,4.33,4.98,.88,.92,T,.004);caja(.05,3.45,4.62,4.98,1.5,2.4,N,.006);caja(3.5,4.35,4.3,4.98,.05,2.35,mat('refri',(.55,.55,.55),.3,.9),.015);caja(3.915,3.925,4.285,4.30,.4,2.2,NG,0)
    for i in range(1,5):caja(.05+i*.68-.003,.05+i*.68+.003,4.61,4.63,1.5,2.4,NG,0);caja(.05+i*.68-.003,.05+i*.68+.003,4.34,4.355,.1,.86,NG,0)
    caja(.1,3.4,4.95,4.98,.92,1.5,mat('azul',(.72,.70,.64),.2),0);caja(.1,3.4,4.66,4.70,1.485,1.5,PA((1,.86,.66),12),0);luz(1.0,4.6,1.4,10);luz(2.5,4.6,1.4,10);caja(.9,3.2,2.3,3.15,.0,.88,mat('isla',(.78,.75,.70),.45),.008);caja(.8,3.3,2.2,3.25,.88,.93,T,.006)
    for u in(1.25,2.05,2.85):cil(u,1.95,.62,.67,.18,N);cil(u,1.95,0,.62,.02,NG);cil(u,1.95,0,.02,.18,NG);colgante(u,2.72,1.78,.14,18,'camp')
    cil(1.2,2.8,.93,1.0,.16,mat('fru',(.70,.38,.10),.5),.20);cil(3.0,4.7,.92,1.16,.06,OR);foco(3.9,3.4,H-.03,16);planta(.35,3.4,1.2,8)
def dorm(col,man,s,lado=0):
    base(pared=(.80,.76,.70),fondo=mat('ac%s'%str(col),col,.85));x=1.25;caja(x-.15,x+1.95,4.86,4.98,.1,1.25,TE(tuple(.85*c for c in man)),.05);caja(x,x+1.8,2.85,4.86,.08,.32,madera('mesa',(.16,.09,.045),(.30,.18,.09)),.02);caja(x+.02,x+1.78,2.88,4.84,.32,.56,TE((.82,.80,.75)),.08);caja(x-.02,x+1.82,2.83,4.05,.36,.60,TE(man),.07);caja(x,x+1.8,3.3,3.75,.58,.63,TE((.72,.66,.56)),.03)
    for u in(x+.45,x+1.35):o=caja(u-.33,u+.33,4.38,4.72,.56,.74,TE((.86,.84,.80)),.09);o.rotation_euler=(.35,0,0)
    for u in(x-.55,x+2.0):caja(u,u+.42,4.5,4.92,.18,.52,madera('mesa',(.16,.09,.045),(.30,.18,.09)),.01);lamp_mesa(u+.21,4.72,.52,15)
    cuadro(x+.35,1.55,1.1,.7,s);caja(.6,3.8,1.6,3.3,.001,.014,TE((.66,.61,.53)),.005);cortinas(True,True)
    if lado:estante(.04,1.4,.95,2.2,5,s=s,d=.35);planta(3.95,2.3,1.5,s)
    else:sofa(3.2,1.5,.95,(.60,.55,.47),1);planta(.4,2.6,1.4,s)
    luz(2.2,2.4,2.4,16)
def s3():dorm((.20,.23,.22),(.36,.41,.40),21)
def s11():dorm((.52,.33,.23),(.70,.52,.38),22,1)
def s4():
    base(pared=(.80,.80,.78),piso='gris',techo=(.40,.40,.40));V=mat('mamp',(.55,.62,.62),.1)
    for y in(1.2,2.9):
        caja(.4,4.0,y,y+1.3,.70,.735,mat('esc',(.82,.80,.76),.4),.006)
        for u in(.5,2.2,3.9):caja(u-.02,u+.02,y+.05,y+1.25,0,.7,NG,0)
        for u in(1.0,2.2,3.4):
            for q in(.42,.88):caja(u-.29,u+.29,y+q-.01,y+q+.01,.86,1.20,NG,.004);caja(u-.275,u+.275,y+q-(.013 if q<.6 else -.011),y+q-(.011 if q<.6 else -.013),.875,1.185,PA(random.choice([(.55,.72,1),(.8,.9,1),(.5,.6,.75)]),1.6),0);cil(u,y+q,.735,.88,.015,NG)
            for v in(y-.3,y+1.55):caja(u-.22,u+.22,v-.22,v+.22,.44,.50,TE((.09,.10,.11)),.03);caja(u-.21,u+.21,v+(-.24 if v<y else .2),v+(-.2 if v<y else .24),.56,1.02,TE((.09,.10,.11)),.03);cil(u,v,.05,.44,.03,NG)
        bano_luz(y+.65,.5,3.9,H-.25,70)
    caja(.3,2.5,4.93,4.97,.9,2.1,BL,.004);caja(2.9,4.1,4.90,4.97,.0,2.3,V,0);planta(.35,4.5,1.5,31);planta(4.1,4.4,1.3,32)
def s5():
    base(pared=(.80,.78,.74),piso='gris',techo=(.10,.10,.105));r=random.Random(5)
    for x0,y in((.35,4.45),(2.45,4.45),(.5,2.6),(2.6,2.6)):
        L_=1.5;cil(x0,y,0,1.5,.014,NG,n=10);cil(x0+L_,y,0,1.5,.014,NG,n=10);o=cil(x0+L_/2,y,1.49-L_/2,1.49+L_/2,.014,NG,n=10);o.rotation_euler=(0,math.pi/2,0)
        for i in range(17):c=r.choice([(.75,.71,.63),(.10,.11,.13),(.62,.36,.20),(.20,.27,.24),(.50,.12,.10),(.82,.80,.77),(.30,.36,.45),(.70,.55,.35)]);u=x0+.08+i*(L_-.16)/16;caja(u-.028,u+.028,y-.21,y+.21,1.46-r.uniform(.65,.95),1.46,TE(c),.02)
    estante(.1,4.7,4.2,.9,2,False,z0=1.65,d=.27,m=NG)
    for i in range(12):c=r.choice([(.72,.40,.22),(.82,.78,.70),(.12,.13,.14),(.35,.22,.13)]);u=.25+i*.34;caja(u,u+.22,4.74,4.92,1.69,1.69+r.uniform(.14,.3),mat('bol%s'%str(c),c,.5),.02)
    caja(1.7,2.8,1.15,1.75,.0,.75,madera('mesa',(.16,.09,.045),(.30,.18,.09)),.01)
    for i in range(3):caja(1.8+i*.32,2.06+i*.32,1.3,1.6,.75,.75+.05*(i+1),TE(r.choice([(.75,.71,.63),(.20,.27,.24),(.62,.36,.20)])),.02)
    for y in(1.3,2.9,4.2):
        for x in(.7,1.7,2.7,3.7):foco(x,y,H-.03,42,(1,.88,.72),1.1)
def s15():
    base(pared=(.84,.83,.80),piso='losa');r=random.Random(9)
    def gond(x,y,w,h,n,s,d=.4):
        k=estante(x,y,w,h,n,False,d=d,m=BL)
        for i in range(n):
            a=x+.05
            while a<x+w-.12:c=r.choice([(.75,.15,.10),(.90,.62,.10),(.12,.36,.55),(.20,.48,.22),(.88,.86,.80),(.55,.22,.45),(.85,.40,.12)]);g=r.uniform(.07,.16);q=r.randint(2,4);al=r.uniform(.45,.8)*k;[caja(a+j*g,a+j*g+g*.9,y+.04,y+.30,i*k+.03,i*k+.03+al,mat('prod%s'%str(c),c,.45),.006) for j in range(q) if a+j*g+g<x+w-.03];a+=q*g+.02
    gond(.1,4.55,4.2,2.2,6,1);gond(.06,1.6,1.0,1.5,4,2,.45);gond(3.3,1.6,1.0,1.5,4,3,.45);caja(1.4,3.0,1.9,2.5,0,.95,mat('most',(.12,.20,.27),.4),.01);caja(1.35,3.05,1.85,2.55,.95,1.0,BL,.006);bano_luz(1.6,.4,4.0,e=90);bano_luz(3.4,.4,4.0,e=90)
def s6():
    base(pared=(.62,.55,.45),piso='nogal',fondo=mat('verdeb',(.07,.13,.11),.7),techo=(.16,.13,.11));r=random.Random(6);N=madera('mesa',(.16,.09,.045),(.30,.18,.09))
    caja(.4,3.9,3.75,4.25,0,1.02,madera('panel',(.17,.095,.05),(.30,.18,.095),(9,1,.4)),.01);caja(.32,3.98,3.68,4.3,1.02,1.07,mat('mar',(.75,.73,.70),.15),.006)
    for z in(1.35,1.75,2.15):
        caja(.5,3.8,4.72,4.96,z,z+.03,N,.003);caja(.5,3.8,4.94,4.96,z-.03,z-.01,PA((1,.72,.40),9),0)
        a=.6
        while a<3.7:c=r.choice([(.10,.22,.10),(.45,.22,.06),(.75,.72,.65),(.30,.08,.05),(.62,.48,.22)]);cil(a,4.84,z+.03,z+.03+r.uniform(.16,.27),.032,mat('bot%s'%str(c),c,.12),.024,14);a+=r.uniform(.08,.16)
    luz(1.2,4.5,1.6,9);luz(3.2,4.5,1.6,9);cil(1.0,3.95,1.07,1.45,.16,mat('cafet',(.6,.6,.6),.2,1.))
    for x,y in((.9,1.4),(2.3,1.2),(3.6,1.5),(1.5,2.6),(3.1,2.6)):cil(x,y,.70,.73,.33,N);cil(x,y,0,.7,.03,NG);cil(x,y,0,.02,.2,NG);silla(x-.55,y,-math.pi/2);silla(x+.55,y,math.pi/2);cil(x,y,.73,.80,.035,PA((1,.65,.3),8));luz(x,y,.9,1.6)
    for x in(.9,2.2,3.5):colgante(x,3.95,1.85,.13,20,'camp');colgante(x,1.9,2.05,.17,22,'globo')
def s7():
    base(pared=(.70,.66,.59),piso='marmol',fondo=mat('trav',(.62,.52,.40),.35),techo=(.84,.82,.78));caja(1.0,3.2,3.5,4.05,0,1.08,madera('panel',(.17,.095,.05),(.30,.18,.095),(9,1,.4)),.01);caja(.95,3.25,3.45,4.1,1.08,1.13,mat('mar',(.75,.73,.70),.15),.006);caja(1.0,3.2,3.47,3.49,.02,.05,PA((1,.8,.55),14),0)
    for x in(.35,3.55):caja(x,x+.5,4.93,4.97,0,2.2,mat('asc',(.62,.55,.42),.25,1.),.004)
    cuadro(1.35,1.45,1.7,.8,41,cols=(.80,.72,.58));sofa(.2,1.3,.95,(.50,.36,.24),1);sofa(3.2,1.3,.95,(.50,.36,.24),1);cil(2.2,1.7,.0,.36,.3,OR,.3);planta(.35,3.4,1.9,42,(.1,.1,.1));planta(4.05,3.4,1.9,43,(.1,.1,.1))
    for y in(.9,1.9,2.9,4.4):bano_luz(y,.4,4.0,e=36,c=(1,.84,.62))
    for x in(1.3,2.2,3.1):foco(x,4.4,H-.03,30)
def s8():
    base(pared=(.84,.83,.80),piso='gris');cil(2.2,2.5,2.25,H,.006,NG,n=8);esf(2.2,2.5,2.2,.05,PA((1,.86,.66),40));luz(2.2,2.5,2.12,60,.05);L_=mat('esca',(.75,.55,.12),.5)
    for u in(3.2,3.7):o=caja(u-.02,u+.02,3.6,3.66,0,1.9,L_,.003);o.rotation_euler=(.16,0,0);o=caja(u-.02,u+.02,4.2,4.26,0,1.9,L_,.003);o.rotation_euler=(-.16,0,0)
    for i in range(5):caja(3.2,3.7,3.42+i*.05,3.52+i*.05,.3+i*.34,.33+i*.34,L_,.003)
    for x,y,c in((1.1,3.9,(.8,.78,.74)),(1.5,4.1,(.15,.3,.4))):cil(x,y,0,.32,.15,mat('bald%s'%str(c),c,.4))
    caja(.5,1.3,4.6,4.9,0,.55,mat('caja',(.50,.36,.22),.9),.004);caja(1.35,1.9,4.55,4.9,0,.42,mat('caja',(.50,.36,.22),.9),.004)
def s9():
    base(pared=(.74,.72,.67),piso='losa')
    for i in range(9):caja(.6,2.4,4.7-i*.32,5.0-i*.32,0,2.7-i*.30,mat('pel',(.50,.48,.44),.6),.004)
    bano_luz(2.4,1.4,3.0,e=46);caja(3.0,3.9,4.93,4.98,0,2.1,mat('pta',(.30,.18,.10),.5),.006)
def s12():
    base(pared=(.82,.80,.76),piso='roble',fondo=mat('petr',(.055,.115,.165),.6));caja(1.0,3.4,2.2,3.5,0,.85,mat('ped',(.80,.78,.74),.4),.01);caja(.95,3.45,2.15,3.55,.85,.90,madera('mesa',(.16,.09,.045),(.30,.18,.09)),.006);r=random.Random(12);T=mat('maq',(.86,.84,.80),.6)
    for i in range(11):x=1.1+r.random()*2.0;y=2.3+r.random()*1.0;w=r.uniform(.10,.2);h=r.uniform(.1,.55);caja(x,x+w,y,y+w*.9,.90,.90+h,T,.003)
    for x,w,c in((.5,1.5,(.55,.72,.9)),(2.4,1.5,(.95,.70,.42))):caja(x,x+w,4.9,4.96,1.15,2.05,NG,.006);caja(x+.03,x+w-.03,4.893,4.899,1.18,2.02,PA(c,1.7),0);caja(x+.15,x+w*.6,4.888,4.892,1.25,1.65,PA(tuple(.5*q for q in c),1.),0);caja(x+w*.55,x+w*.85,4.888,4.892,1.25,1.88,PA((.9,.88,.8),1.2),0)
    sofa(.1,1.0,1.0,(.60,.56,.48),1);sofa(3.3,1.0,1.0,(.60,.56,.48),1);planta(.35,4.5,1.7,51,(.1,.1,.1));planta(4.1,4.5,1.7,52,(.1,.1,.1));silla(2.0,4.3,0)
    for x in(1.3,2.2,3.1):colgante(x,2.85,1.95,.13,18,'camp')
    for x in(.8,2.2,3.6):foco(x,4.2,H-.03,36);foco(x,1.3,H-.03,30)
def s13():
    base(pared=(.72,.66,.56),piso='roble');[estante(.08+i*1.42,4.62,1.38,2.5,7,s=60+i,d=.34) for i in range(3)];
    N=madera('mesa',(.16,.09,.045),(.30,.18,.09));caja(1.1,3.3,2.0,3.0,.70,.75,N,.01)
    for u in(1.2,3.2):caja(u-.03,u+.03,2.1,2.9,0,.7,NG,.004)
    r=random.Random(13)
    for i in range(10):
        x=1.2+(i%5)*.42;y=2.15+(i//5)*.42;h=.0
        for j in range(r.randint(1,4)):c=r.choice([(.55,.13,.09),(.10,.18,.30),(.75,.66,.48),(.12,.25,.18),(.68,.42,.13)]);caja(x,x+.26,y,y+.34,.75+h,.75+h+.03,mat('lib%s'%str(c),c,.75),.003);h+=.032
    for u in(1.5,2.9):silla(u,1.6,math.pi);colgante(u,2.5,1.75,.16,24,'camp')
    estante(.04,1.6,.34,2.3,6,s=77,d=1.6);planta(4.0,3.6,1.5,71);foco(.8,4.1,H-.03,26);foco(2.2,4.1,H-.03,26);foco(3.6,4.1,H-.03,26)
def s14():
    base(pared=(.78,.75,.70),piso='roble',der=mat('esp',(.75,.78,.78),.04,1.));N=NG
    for x in(.7,1.9,3.1):caja(x,x+.75,2.6,4.3,.08,.24,N,.03);caja(x+.05,x+.7,2.7,4.2,.24,.26,mat('banda',(.06,.06,.065),.7),.01);[caja(u,u+.05,4.1,4.2,.2,1.25,N,.01) for u in(x,x+.7)];caja(x,x+.75,4.05,4.25,1.15,1.35,N,.02);caja(x+.2,x+.55,4.03,4.05,1.2,1.33,PA((.4,.75,1),2.),0)
    bano_luz(1.6,.4,4.0,e=60);bano_luz(3.4,.4,4.0,e=60);planta(.35,4.6,1.4,81);[esf(3.7,1.5+i*.5,.3,.3,mat('pel%d'%i,c,.4)) for i,c in enumerate([(.12,.36,.45),(.70,.36,.16)])]
FN={0:s0,1:s1,2:s2,3:s3,4:s4,5:s5,6:s6,7:s7,8:s8,9:s9,10:s10,11:s11,12:s12,13:s13,14:s14,15:s15}
for i in sel:
    t=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);MT.clear();random.seed(i);BL=mat('blanco',(.80,.78,.74),.75);NG=mat('negro',(.02,.02,.022),.4);OR=mat('oro',(.75,.52,.25),.3,1.)
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=SPP;c.use_denoising=True;c.max_bounces=6;c.diffuse_bounces=4;c.glossy_bounces=2;c.sample_clamp_indirect=4;c.use_adaptive_sampling=True;c.adaptive_threshold=.03
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.30,.42,.70,1);w.node_tree.nodes['Background'].inputs[1].default_value=.10
    FN[i]();cam=bpy.data.cameras.new('c');cam.sensor_fit='HORIZONTAL';cam.sensor_width=36;cam.lens=36*D/W;o=bpy.data.objects.new('c',cam);s.collection.objects.link(o);o.location=(W/2,-D,H/2);o.rotation_euler=(math.pi/2,0,0);s.camera=o
    s.render.resolution_x=512;s.render.resolution_y=314;s.render.image_settings.file_format='PNG';s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.35;s.render.filepath=OUT+'%02d.png'%i
    bpy.ops.render.render(write_still=True);print('ambiente',i,'%.0fs'%(time.time()-t),flush=True)
