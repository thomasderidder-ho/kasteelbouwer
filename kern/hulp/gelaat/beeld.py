"""Snelle klei- of huidrender van hoofden met Cycles. teken(lijst van puntenmatrices, uit, ...)"""
import bpy, numpy as np, math
Z=np.load('/home/user/gezicht/ict.npz');F,T,uv,M=Z['F'],Z['T'],Z['uv'],Z['M']
SOM=np.isin(M,['M_Face','M_BackHead','M_ScleraLeft','M_ScleraRight','M_IrisLeft','M_IrisRight','M_Teeth','M_GumsTongue'])
def mat(n,k,sss=0,ruw=.5,tex=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*k,1);b.inputs['Roughness'].default_value=ruw
    if sss: b.inputs['Subsurface Weight'].default_value=1;b.inputs['Subsurface Radius'].default_value=(1,.35,.2);b.inputs['Subsurface Scale'].default_value=sss
    return m
def teken(L,uit,yaw=(0,),kol=4,px=360,spp=24,sss=.25,huid=(.62,.42,.32)):
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.device='CPU';S.view_settings.view_transform='AgX'
    h,w,b,g=mat('huid',huid,sss),mat('wit',(.75,.72,.68),0,.15),mat('iris',(.12,.07,.035),0,.1),mat('mond',(.35,.12,.1),0,.4)
    n=len(L)*len(yaw);kol=min(kol,n);rij=math.ceil(n/kol);i=0
    for P in L:
        for a in yaw:
            me=bpy.data.meshes.new('k');f=F[SOM];mm=M[SOM];q=P-np.array([0,-1,0]);c,s=math.cos(a),math.sin(a);X=np.stack([q[:,0]*c+q[:,2]*s,-( -q[:,0]*s+q[:,2]*c),q[:,1]],1)
            me.from_pydata(X.tolist(),[],[list(dict.fromkeys(t)) for t in f.tolist()]);me.polygons.foreach_set('use_smooth',[True]*len(f))
            for m in (h,w,b,g): me.materials.append(m)
            me.polygons.foreach_set('material_index',[0 if m in('M_Face','M_BackHead') else 1 if 'Sclera' in m or m=='M_Teeth' else 2 if 'Iris' in m else 3 for m in mm]);o=bpy.data.objects.new('k',me);o.location=((i%kol)*27-(kol-1)*13.5,0,-(i//kol)*32+(rij-1)*16);S.collection.objects.link(o);d=o.modifiers.new('s','SUBSURF');d.render_levels=1;d.levels=0;i+=1
    cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=max(kol*27,rij*32);co=bpy.data.objects.new('c',cam);co.location=(0,-200,0);co.rotation_euler=(math.pi/2,0,0);S.collection.objects.link(co);S.camera=co;cam.clip_end=1000
    for e,r,k in((3.2,(math.radians(48),0,math.radians(38)),(1,.93,.82)),(.6,(math.radians(70),0,math.radians(-60)),(.8,.9,1))): l=bpy.data.lights.new('l','SUN');l.energy=e;l.angle=.15;l.color=k;lo=bpy.data.objects.new('l',l);lo.rotation_euler=r;S.collection.objects.link(lo)
    W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.55,.6,.65,1);W.node_tree.nodes['Background'].inputs[1].default_value=.55
    S.render.resolution_x=kol*px;S.render.resolution_y=int(rij*px*32/27);S.render.image_settings.file_format='JPEG';S.render.filepath=uit;bpy.ops.render.render(write_still=True)
