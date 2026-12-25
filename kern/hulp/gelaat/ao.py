"""Schaduw in de plooien (ambient occlusion) van een hoofd, gebakken in de huidkaart. python ao.py naam"""
import bpy, numpy as np, sys
from vorm import *; from ontwerp import KOPPEN; from huid import atlas
naam=sys.argv[-1];P=KOPPEN[naam]();F,T,M,uv=Z['F'],Z['T'],Z['M'],Z['uv'];bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=96
def net(sel,naam,met=False):
    f=F[sel];me=bpy.data.meshes.new(naam);u=np.unique(f);r=np.zeros(len(P),int);r[u]=np.arange(len(u));me.from_pydata(P[u].tolist(),[],[list(dict.fromkeys(q)) for q in r[f].tolist()]);me.polygons.foreach_set('use_smooth',[True]*len(f))
    if met:
        l=me.uv_layers.new(name='uv');t=T[sel];m=M[sel];o=[]
        for q,a,vt in zip(t,m,f): 
            k=len(dict.fromkeys(vt.tolist()));o+=atlas(uv[q],a=='M_BackHead')[:k].tolist()
        l.data.foreach_set('uv',np.array(o,np.float32).ravel())
    ob=bpy.data.objects.new(naam,me);S.collection.objects.link(ob);return ob
h=net(np.isin(M,['M_Face','M_BackHead'])&(F<11248).all(1),'huid',True);net(np.isin(M,['M_ScleraLeft','M_ScleraRight'])|((F>=11248)&(F<14062)).all(1),'oog')
im=bpy.data.images.new('ao',1536,1024);mt=bpy.data.materials.new('m');mt.use_nodes=True;n=mt.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;mt.node_tree.nodes.active=n;h.data.materials.append(mt)
W=bpy.data.worlds.new('w');S.world=W;W.light_settings.distance=9;bpy.context.view_layer.objects.active=h;h.select_set(True);S.render.bake.margin=12;bpy.ops.object.bake(type='AO');im.filepath_raw=f'/home/user/gezicht/ao-{naam}.png';im.file_format='PNG';im.save()
