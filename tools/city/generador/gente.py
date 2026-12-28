"""Peatones: Microsoft Rocketbox (MIT) reducidos para la web: malla ligera, huesos esenciales, ciclo de caminata y atlas de texturas."""
import os
RAIZ=os.environ.get('CIUDAD',os.path.expanduser('~/ciudad'))+'/'  # carpeta de trabajo
import bpy,json,struct,sys,os
import numpy as np
from mathutils import Matrix
from PIL import Image
D='~/refs/modelos/gente/';OUT=(RAIZ+'web/pub/')
G=[('Business_Female_01','f014','f_walk_neutral_01',None),('Business_Male_02','m008','m_walk_neutral_01','m_cell_phone_talk_01'),('Female_Adult_02',None,'f_walk_stroll_01','f_gestic_talk_neutral_01'),('Female_Adult_05',None,'f_walk_neutral_01','f_idle_neutral_02'),('Female_Adult_17',None,'f_walk_stroll_01',None),('Male_Adult_01',None,'m_walk_slow_01','m_idle_neutral_01'),('Male_Adult_03',None,'m_walk_neutral_01',None),('Male_Adult_08',None,'m_walk_slow_01',None)]
META=float(sys.argv[1]) if len(sys.argv)>1 else 2600
Y=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))   # z arriba -> y arriba
AT=Image.new('RGBA',(1536,2048));BL=[];J={'gente':[]};o=0
def pon(a):
    global o
    b=a.tobytes();r=[o,len(b)];p=(4-len(b)%4)%4;BL.append(b+b'\0'*p);o+=len(b)+p;return r
def raiz(n):
    n=n.replace('Bip01 ','')
    if n in('Pelvis','Spine','Spine1','Spine2','Neck','Head'):return n
    for s in('L ','R '):
        if n.startswith(s):
            r=n[2:]
            if r.startswith('Finger'):return s+'Hand'
            if r.startswith('Toe'):return s+'Toe0'
            if r in('Clavicle','UpperArm','Forearm','Hand','Thigh','Calf','Foot','Toe0'):return s+r
            if 'Twist' in r or 'ForeTwist' in r:return s+('Forearm' if 'Fore' in r else 'UpperArm')
    return 'Head'
for gi,(nom,pre,anda,quieto) in enumerate(G):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=D+nom+'.fbx')
    A=[x for x in bpy.data.objects if x.type=='ARMATURE'][0];M=max((x for x in bpy.data.objects if x.type=='MESH'),key=lambda x:len(x.data.vertices));pre=M.data.materials[0].name.split('_')[0]
    tri=sum(len(p.vertices)-2 for p in M.data.polygons);bpy.context.view_layer.objects.active=M
    for md in list(M.modifiers):
        if md.type!='ARMATURE':M.modifiers.remove(md)
    # malla en reposo, sin armadura, simplificada
    m=M.modifiers.new('d','DECIMATE');m.ratio=min(1,META/tri);m.use_collapse_triangulate=True
    for md in M.modifiers:
        if md.type=='ARMATURE':md.show_viewport=False
    dg=bpy.context.evaluated_depsgraph_get();E=M.evaluated_get(dg);me=E.to_mesh();me.calc_loop_triangles()
    nomg=[g.name for g in M.vertex_groups];esen=[];idx={}
    def hueso(n):
        r=raiz(n)
        if r not in idx:idx[r]=len(esen);esen.append(r)
        return idx[r]
    pesos=[]
    for v in me.vertices:
        w={}
        for g in v.groups:
            if g.weight>0:h=hueso(nomg[g.group]);w[h]=w.get(h,0)+g.weight
        s=sorted(w.items(),key=lambda x:-x[1])[:4];t=sum(x[1] for x in s) or 1;s=[(a,b/t) for a,b in s]+[(0,0)]*(4-len(s));pesos.append(s)
    uvl=me.uv_layers[0].data;cx,cy=(gi%2)*768,(gi//2)*512
    # atlas: cuerpo 512, cabeza 256 y cabello 256
    caj={}
    for mi,mt in enumerate(M.data.materials):
        t=mt.name.split('_')[1];f=D+f'{pre}_{t}_color.tga'
        if t=='body':z=(cx,cy,512,512)
        elif t=='head':z=(cx+512,cy,256,256)
        else:z=(cx+512,cy+256,256,256)
        im=Image.open(f).convert('RGBA');im=im.resize((z[2],z[3]),Image.LANCZOS)
        if t!='opacity':im.putalpha(255)
        AT.paste(im,(z[0],z[1]));caj[mi]=(z,t)
    P=[];N=[];U=[];H=[];W=[];ix=[];mp={}
    R=Y@Matrix.Identity(4)
    for t in me.loop_triangles:
        z,tn=caj[t.material_index]
        for li,vi in zip(t.loops,t.vertices):
            u=uvl[li].uv;a=(u.x%1.0001);b=(u.y%1.0001);uu=(z[0]+.5+a*(z[2]-1))/1536;vv=(z[1]+.5+(1-b)*(z[3]-1))/2048;nn=me.loops[li].normal if hasattr(me.loops[li],'normal') else me.vertices[vi].normal;k=(vi,round(uu,5),round(vv,5),round(nn.x,1),round(nn.y,1),round(nn.z,1))
            if k not in mp:
                mp[k]=len(P);P.append(tuple(me.vertices[vi].co));N.append(tuple(nn));U.append((uu,vv));H.append([x[0] for x in pesos[vi]]);W.append([x[1] for x in pesos[vi]])
            ix.append(mp[k])
    P=np.array(P,np.float32);N=np.array(N,np.float32);esc=float(np.abs(P).max());B=len(esen)
    ref={r:next((b for b in A.data.bones if b.name in('Bip01 '+r,)),None) for r in esen}
    def clip(f,paso,mx=None):
        antes=set(bpy.data.actions);ob=set(bpy.data.objects);bpy.ops.import_scene.fbx(filepath=D+f+'.anim.fbx');ac=[a for a in set(bpy.data.actions)-antes if a.name.startswith('Bip01') and 'Foot' not in a.name][0]
        AN=[x for x in set(bpy.data.objects)-ob if x.type=='ARMATURE'][0];sc=bpy.context.scene;a,b=ac.frame_range;fr=[];q=a
        while q<b-.5 and (mx is None or len(fr)<mx):fr.append(q);q+=paso
        S=[]
        for q in fr:
            sc.frame_set(int(q),subframe=q%1);bpy.context.view_layer.update();F=[]
            for r in esen:
                n='Bip01 '+r;pb=AN.pose.bones.get(n);rb=A.data.bones[n]
                # pose del clip en espacio de armadura; los huesos comparten nombres y proporciones cercanas
                Mx=Y@A.matrix_world@pb.matrix@rb.matrix_local.inverted()@A.matrix_world.inverted()@M.matrix_world;F.append(np.array(Mx,np.float32)[:3])
            S.append(F)
        for x in set(bpy.data.objects)-ob:bpy.data.objects.remove(x,do_unlink=True)
        return np.array(S,np.float32)
    c1=clip(anda,2.);cs=[c1]
    if quieto:cs.append(clip(quieto,6.,60))
    al=[]
    for c in cs: # piso en cero, en metros
        v4=np.concatenate([P,np.ones((len(P),1),np.float32)],1);Wn=np.array(W,np.float32);Hn=np.array(H);y=[]
        for F in c:
            pp=np.einsum('vkij,vj->vki',F[Hn],v4);p3=(pp*Wn[...,None]).sum(1);y.append(p3[:,1].min())
        y0=float(np.percentile(y,30));c[:,:,1,3]-=y0;pp=np.einsum('vkij,vj->vki',c[0][Hn],v4);p3=(pp*Wn[...,None]).sum(1);al.append((p3.min(0).round(2).tolist(),p3.max(0).round(2).tolist()))
        # centra en planta
        for F in c:F[:,0,3]-=c[:,0,0,3].mean()*0
    c=np.concatenate(cs);tx=c.reshape(len(c),B*3,4).astype(np.float16)
    d=dict(n=nom,v=len(P),i=len(ix),esc=esc,huesos=B,cuadros=[len(x) for x in cs],pos=pon(np.round(np.c_[P/esc*32767,np.zeros(len(P))]).astype(np.int16)),nor=pon(np.round(np.c_[N*127,np.zeros(len(P))]).astype(np.int8)),uv=pon((np.array(U)*65535).round().astype(np.uint16)),h=pon(np.array(H,np.uint8)),w=pon((np.array(W)*255).round().astype(np.uint8)),ix=pon(np.array(ix,np.uint16)),m=pon(tx));J['gente'].append(d);print(nom,len(P),'v',len(ix)//3,'t',B,'huesos',d['cuadros'],al,flush=True)
a=np.array(AT);
# relleno bajo el cabello transparente
AT.save(OUT+'gente.webp',quality=84,method=6,exact=True);AT.convert('RGB').resize((768,1024)).save('/tmp/gente_at.jpg')
j=json.dumps(J).encode();j+=b' '*((4-len(j)%4)%4);open(OUT+'gente.bin','wb').write(b'URVG'+struct.pack('<I',len(j))+j+b''.join(BL));print(os.path.getsize(OUT+'gente.bin')//1024,'K',os.path.getsize(OUT+'gente.webp')//1024,'K')
