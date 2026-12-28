"""Atlas de follaje renderizado con Cycles: 8 laminas con transparencia."""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import bpy,math,random,sys,time
from mathutils import Vector,Matrix,Euler
OUT=(RAIZ+'tex/pl/');sel=[int(a) for a in sys.argv[1].split(',')] if len(sys.argv)>1 else range(8);SPP=int(sys.argv[2]) if len(sys.argv)>2 else 64
def hoja_mat(n,c1,c2,tr=.35,r=.42,vena=(.55,.70,.30)):
    x=bpy.data.materials.new(n);x.use_nodes=True;t=x.node_tree;b=t.nodes['Principled BSDF'];o=t.nodes['Material Output'];oi=t.nodes.new('ShaderNodeObjectInfo');rp=t.nodes.new('ShaderNodeMix');rp.data_type='RGBA';rp.inputs['A'].default_value=(*c1,1);rp.inputs['B'].default_value=(*c2,1);t.links.new(oi.outputs['Random'],rp.inputs['Factor'])
    uv=t.nodes.new('ShaderNodeTexCoord');sp=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(uv.outputs['UV'],sp.inputs[0]);m=t.nodes.new('ShaderNodeMath');m.operation='SUBTRACT';m.inputs[1].default_value=.5;t.links.new(sp.outputs[0],m.inputs[0]);a=t.nodes.new('ShaderNodeMath');a.operation='ABSOLUTE';t.links.new(m.outputs[0],a.inputs[0]);c=t.nodes.new('ShaderNodeMapRange');c.inputs['From Min'].default_value=.0;c.inputs['From Max'].default_value=.05;c.inputs['To Min'].default_value=.26;c.inputs['To Max'].default_value=0.;t.links.new(a.outputs[0],c.inputs[0])
    mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';t.links.new(c.outputs[0],mx.inputs['Factor']);t.links.new(rp.outputs['Result'],mx.inputs['A']);mx.inputs['B'].default_value=(*vena,1);t.links.new(mx.outputs['Result'],b.inputs['Base Color']);b.inputs['Roughness'].default_value=r
    tl=t.nodes.new('ShaderNodeBsdfTranslucent');t.links.new(mx.outputs['Result'],tl.inputs[0]);ms=t.nodes.new('ShaderNodeMixShader');ms.inputs[0].default_value=tr;t.links.new(b.outputs[0],ms.inputs[1]);t.links.new(tl.outputs[0],ms.inputs[2]);t.links.new(ms.outputs[0],o.inputs[0]);return x
def malla_hoja(n,ancho,largo,forma,curva=.35,pliegue=.25,onda=0.,nu=6,nv=12):
    v=[];f=[];uv=[]
    for j in range(nv+1):
        t=j/nv;w=ancho*forma(t)
        for i in range(nu+1):
            s=i/nu*2-1;v.append((s*w,t*largo*math.cos(curva*t*.8),-curva*t*t*largo*.55+pliegue*abs(s)*w+onda*math.sin(t*18+s*2)*w*.4));uv.append((i/nu,t))
    for j in range(nv):
        for i in range(nu):a=j*(nu+1)+i;f.append((a,a+1,a+nu+2,a+nu+1))
    m=bpy.data.meshes.new(n);m.from_pydata(v,[],f);l=m.uv_layers.new()
    for p in m.polygons:
        p.use_smooth=True
        for k in p.loop_indices:l.data[k].uv=uv[m.loops[k].vertex_index]
    return m
def pon(m,mat,p,dir_,giro,e):
    if not m.materials:m.materials.append(mat)
    o=bpy.data.objects.new('h',m);bpy.context.scene.collection.objects.link(o);y=Vector(dir_).normalized();up=Vector((math.sin(giro)*.6,-.75,math.cos(giro)*.55));x=y.cross(up).normalized();z=x.cross(y);R=Matrix((x,y,z)).transposed().to_4x4();o.matrix_world=Matrix.Translation(p)@R@Matrix.Diagonal((e,e,e,1));return o
def tallo(ps,r0,r1,mat):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=1;c.bevel_resolution=2;s=c.splines.new('POLY');s.points.add(len(ps)-1)
    for i,p in enumerate(ps):s.points[i].co=(*p,1);s.points[i].radius=r0+(r1-r0)*i/max(1,len(ps)-1)
    o=bpy.data.objects.new('t',c);bpy.context.scene.collection.objects.link(o);c.materials.append(mat)
lanza=lambda t:(math.sin(math.pi*min(1,t*.94+.06))**.75)*(1-.25*t)
oval=lambda t:math.sin(math.pi*min(1,(t*.92+.04)**.8))**.62
cor=lambda t:(math.sin(math.pi*min(1,(t*.96+.03)**.62))**.6)*(1-.12*t)
R=random.Random(4)
# plano de imagen: x horizontal, z vertical, camara mirando +y. cuadro 1x1 centrado en (0,.5)
def l0():# ramita de ficus/tipa
    M=hoja_mat('v',(.030,.085,.018),(.075,.155,.030));T=hoja_mat('t',(.10,.065,.035),(.12,.08,.04),0);h=[malla_hoja('a%d'%i,.040,.125,oval,.3+.2*i,.25) for i in range(3)]
    for a in range(11):
        an=-1.25+2.5*a/10+R.uniform(-.1,.1);L=R.uniform(.30,.47);p0=Vector((0,R.uniform(-.1,.1),.10));d=Vector((math.sin(an),R.uniform(-.3,.3),math.cos(an)*.95+.12)).normalized();ps=[p0+d*L*t+Vector((0,0,-.10*t*t)) for t in(0,.25,.5,.75,1)];tallo(ps,.006,.002,T)
        for k in range(15):
            t=.14+.86*k/14;p=p0+d*L*t+Vector((0,0,-.10*t*t));s=1 if k%2 else -1;q=(d*.55+Vector((d.z,0,-d.x))*s*.8+Vector((0,R.uniform(-.6,.4),R.uniform(-.25,.2))));pon(R.choice(h),M,p,q,R.uniform(-1,1),R.uniform(.75,1.15))
def l1():# mata ancha
    M=hoja_mat('v',(.018,.075,.022),(.055,.150,.040),.25,.30);h=[malla_hoja('a%d'%i,.085,.34,cor,.7+.35*i,.30,.12) for i in range(3)];T=hoja_mat('t',(.06,.12,.03),(.08,.14,.04),.1)
    for k in range(34):
        an=R.uniform(-1.35,1.35);r=R.uniform(.15,.52);b=Vector((R.uniform(-.10,.10),R.uniform(-.15,.15),.0));p=b+Vector((math.sin(an)*r*.75,R.uniform(-.12,.12),math.cos(an)*r));tallo([b,(b+p)/2+Vector((0,0,.05)),p],.005,.003,T);pon(R.choice(h),M,p,(math.sin(an)*1.1,R.uniform(-.5,.2),math.cos(an)*.55+.1),R.uniform(-.8,.8),R.uniform(.7,1.1))
def l2():# pasto ornamental con plumas
    M=hoja_mat('v',(.085,.135,.040),(.20,.235,.085),.4,.6,(.3,.36,.14));P=hoja_mat('p',(.42,.33,.20),(.58,.48,.32),.5,.9)
    for k in range(230):
        an=R.gauss(0,.52);L=R.uniform(.45,.92);b=Vector((R.uniform(-.13,.13),R.uniform(-.12,.12),0));d=Vector((math.sin(an),R.uniform(-.3,.3),math.cos(an)));g=R.uniform(.12,.42);ps=[b+d*L*t+Vector((d.x*.12*t*t,0,-g*t*t*L)) for t in [i/9 for i in range(10)]];w=R.uniform(.0035,.006);v=[];f=[]
        for i,p in enumerate(ps):e=w*(1-(i/9)**2.2)+.0004;v+=[tuple(p+Vector((e,0,0))),tuple(p-Vector((e,0,0)))]
        for i in range(9):f.append((2*i,2*i+1,2*i+3,2*i+2))
        m=bpy.data.meshes.new('b');m.from_pydata(v,[],f);m.uv_layers.new();m.materials.append(M);o=bpy.data.objects.new('b',m);bpy.context.scene.collection.objects.link(o)
    for k in range(13):
        an=R.gauss(0,.42);L=R.uniform(.72,.93);b=Vector((R.uniform(-.08,.08),R.uniform(-.1,.1),0));d=Vector((math.sin(an),R.uniform(-.2,.2),math.cos(an)));q=[b+d*L*t+Vector((d.x*.10*t*t,0,-.12*t*t*L)) for t in [i/12 for i in range(13)]];tallo(q[:9],.002,.0015,M)
        for i in range(150):
            t=R.uniform(.70,1.);j=min(11,int(t*12));p=q[j].lerp(q[j+1],t*12-j);dd=Vector((R.gauss(0,.6),R.gauss(0,.6),.75)).normalized();l=.030*math.sin(math.pi*min(1,(t-.68)/.33))+.006;v=[tuple(p-Vector((.0009,0,0))),tuple(p+Vector((.0009,0,0))),tuple(p+dd*l)];m=bpy.data.meshes.new('e');m.from_pydata(v,[],[(0,1,2)]);m.uv_layers.new();m.materials.append(P);o=bpy.data.objects.new('e',m);bpy.context.scene.collection.objects.link(o)
def flores(cs,n,pet,r,tal):
    M=hoja_mat('v',(.035,.090,.025),(.080,.150,.045));h=[malla_hoja('a%d'%i,.045,.13,cor,.5+.3*i,.25,.1) for i in range(3)]
    for k in range(95):an=R.uniform(-1.5,1.5);q=R.uniform(.05,.40);p=Vector((math.sin(an)*q*1.05,R.uniform(-.2,.2),.02+math.cos(an)*q*.85));pon(R.choice(h),M,p,(math.sin(an),R.uniform(-.7,.3),math.cos(an)*.6+.2),R.uniform(-1,1),R.uniform(.7,1.2))
    F=[hoja_mat('f%d'%i,c,tuple(min(1,1.35*x) for x in c),.45,.6,tuple(min(1,1.6*x) for x in c)) for i,c in enumerate(cs)];ph=[malla_hoja('p%d'%i,pet*.62,pet,oval,.5,.1) for i in range(len(cs))]
    for k in range(n):
        an=R.uniform(-1.15,1.15);q=R.uniform(.26,tal);c=Vector((math.sin(an)*q*.95,R.uniform(-.22,.05),.04+math.cos(an)*q));f=R.randrange(len(cs));tallo([Vector((c.x*.4,c.y*.5,.05)),c],.0025,.002,M)
        for j in range(16):
            d=Vector((R.gauss(0,1),R.gauss(-.35,1),R.gauss(.25,1))).normalized();pc=c+d*r*R.uniform(.5,1)
            for z in range(5):
                a=z*1.2566+R.random();e1=d.cross(Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0))).normalized();e2=d.cross(e1);pon(ph[f],F[f],pc,e1*math.cos(a)+e2*math.sin(a)+d*.35,R.uniform(-.5,.5),R.uniform(.8,1.1))
def l3():flores([(.62,.045,.055),(.72,.12,.16),(.80,.36,.42)],15,.022,.045,.52)
def l4():# colgante: cae desde arriba
    M=hoja_mat('v',(.030,.095,.028),(.085,.175,.050));h=[malla_hoja('a%d'%i,.040,.095,cor,.4+.3*i,.2) for i in range(3)];T=hoja_mat('t',(.08,.09,.03),(.1,.1,.04),.1)
    for k in range(17):
        x=-.40+.80*k/16+R.uniform(-.02,.02);L=R.uniform(.35,.92);y=R.uniform(-.1,.1);ps=[Vector((x+.05*math.sin(t*5+k),y-.05*t,1.0-L*t)) for t in [i/8 for i in range(9)]];tallo(ps,.003,.0015,T);n=int(L*42)
        for i in range(n):t=(i+.5)/n;p=Vector((x+.05*math.sin(t*5+k),y-.05*t,1.0-L*t));s=1 if i%2 else -1;pon(R.choice(h),M,p,(s*.9,R.uniform(-.8,.1),-.55+R.uniform(-.3,.4)),R.uniform(-1,1),R.uniform(.7,1.15)*(1-.35*t))
def l5():# buganvilia
    M=hoja_mat('v',(.030,.085,.022),(.070,.150,.040));h=malla_hoja('a',.030,.075,oval,.4,.2);F=[hoja_mat('f%d'%i,c,d,.55,.65,(.9,.30,.55)) for i,(c,d) in enumerate((((.52,.022,.17),(.74,.050,.29)),((.62,.05,.24),(.86,.13,.40))))];b=[malla_hoja('b%d'%i,.027,.050,cor,.35,.12) for i in range(2)];T=hoja_mat('t',(.10,.07,.04),(.12,.08,.05),0)
    for a in range(15):
        an=R.uniform(0,6.28);L=R.uniform(.22,.48);p0=Vector((0,0,.5));d=Vector((math.cos(an),R.uniform(-.4,.4),math.sin(an))).normalized();ps=[p0+d*L*t+Vector((0,0,-.09*t*t)) for t in(0,.33,.66,1)];tallo(ps,.004,.0015,T)
        for k in range(30):
            t=R.uniform(.12,1);p=p0+d*L*t+Vector((R.gauss(0,.03),R.gauss(-.02,.05),-.09*t*t+R.gauss(0,.03)))
            if t<.42 or R.random()<.20:pon(h,M,p,(R.gauss(0,1),R.gauss(-.2,.6),R.gauss(0,1)),R.uniform(-1,1),R.uniform(.8,1.2))
            else:
                e=Vector((R.gauss(0,1),R.gauss(-.6,.8),R.gauss(.2,1))).normalized();e1=e.cross(Vector((0,0,1)) if abs(e.z)<.9 else Vector((1,0,0))).normalized();e2=e.cross(e1);f=R.randrange(2)
                for z in range(3):g=z*2.0944;pon(b[f],F[f],p,e1*math.cos(g)+e2*math.sin(g)+e*.7,R.uniform(-.4,.4),R.uniform(.85,1.2))
def l6():# helecho / palma baja
    M=hoja_mat('v',(.028,.095,.020),(.080,.185,.040),.4,.45);h=malla_hoja('a',.0085,.10,lanza,.35,.4,0,2,6);T=hoja_mat('t',(.07,.11,.03),(.09,.13,.04),.1)
    for k in range(19):
        an=-1.45+2.9*k/18+R.uniform(-.08,.08);L=R.uniform(.55,.88);b=Vector((0,R.uniform(-.08,.08),.02));d=Vector((math.sin(an),R.uniform(-.45,.25),math.cos(an)*.9+.25)).normalized();P=lambda t:b+d*L*t+Vector((d.x*.05*t,0,-.42*t*t*L));tallo([P(i/10) for i in range(11)],.0035,.0012,T)
        for i in range(34):
            t=.10+.90*i/33;p=P(t);tg=(P(min(1,t+.03))-P(max(0,t-.03))).normalized();s_=tg.cross(Vector((0,-1,0))).normalized()
            for s in(-1,1):pon(h,M,p,tg*.65+s_*s*.95+Vector((0,-.1,-.12)),R.uniform(-.3,.3),(math.sin(math.pi*min(1,t*.9+.1))**.6)*1.45)
def l7():# arbusto denso
    M=hoja_mat('v',(.022,.070,.018),(.070,.145,.036),.3,.38);h=[malla_hoja('a%d'%i,.026,.066,oval,.3+.25*i,.22) for i in range(3)]
    for k in range(1500):
        a=R.uniform(0,6.28);r=.47*R.random()**.5;x=math.cos(a)*r;z=.48+math.sin(a)*r*.98;y=-math.sqrt(max(0,.47**2-r*r))*.6+R.uniform(-.03,.10);d=Vector((x,y*1.4-.1,z-.42)).normalized()+Vector((R.gauss(0,.45),R.gauss(0,.45),R.gauss(.25,.45)));pon(R.choice(h),M,Vector((x,y,z)),d,R.uniform(-1.5,1.5),R.uniform(.75,1.2))
FN=[l0,l1,l2,l3,l4,l5,l6,l7]
for i in sel:
    t=time.time();bpy.ops.wm.read_factory_settings(use_empty=True);R.seed(i*7+3);s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.samples=SPP;c.use_denoising=True;c.max_bounces=6;s.render.film_transparent=True;c.transparent_max_bounces=8
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.85,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.85
    FN[i]();l=bpy.data.lights.new('s','SUN');l.energy=2.2;l.angle=.5;o=bpy.data.objects.new('s',l);o.rotation_euler=(.75,.25,.4);s.collection.objects.link(o)
    cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=1.0;o=bpy.data.objects.new('c',cam);o.location=(0,-4,.5);o.rotation_euler=(math.pi/2,0,0);s.collection.objects.link(o);s.camera=o
    s.render.resolution_x=s.render.resolution_y=512;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='Standard';s.view_settings.exposure=.25;s.render.filepath=OUT+'%d.png'%i;bpy.ops.render.render(write_still=True);print('planta',i,'%.0fs'%(time.time()-t),flush=True)
