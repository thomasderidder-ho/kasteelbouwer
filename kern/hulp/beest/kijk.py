"""snelle grijze blik: python kijk.py soort uit.jpg"""
import bpy,sys,numpy as np,math
from mathutils import Vector
a=np.load(sys.argv[1]); uit=sys.argv[2]; bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
me=bpy.data.meshes.new('m'); v=a['v'][:,[0,2,1]].copy(); me.from_pydata([],[],[]); me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel().astype(np.float32)); f=a['f'][:,::-1]; me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel().astype(np.int32)); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth()
o=bpy.data.objects.new('o',me); s.collection.objects.link(o); mt=bpy.data.materials.new('x'); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.45,.42,.38,1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.7; me.materials.append(mt)
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.6,.68,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
L=bpy.data.lights.new('l','SUN'); L.energy=3.5; L.angle=.05; lo=bpy.data.objects.new('l',L); lo.rotation_euler=(.7,.25,.5); s.collection.objects.link(lo)
s.render.engine='CYCLES'; s.cycles.samples=16; s.cycles.use_denoising=False; s.view_settings.view_transform='Standard'; s.render.resolution_x=700; s.render.resolution_y=600; s.render.image_settings.file_format='JPEG'
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); s.collection.objects.link(co); s.camera=co; F=[]
b0,b1=v.min(0),v.max(0); m=(b0+b1)/2; g=max(b1-b0)
kop=[float(q) for q in sys.argv[3].split(',')] if len(sys.argv)>3 else [.8,1.12]
for i,(doel,az,el,r,ln) in enumerate([(m,0,3,2.6,70),(m,50,8,2.6,70),(m,150,20,2.6,70),((kop[0],0,kop[1]),25,5,.95,70),((kop[0],0,kop[1]),80,5,.95,70),((m[0],0,b0[2]+g*.2),20,5,1.3,70)]):
    c.lens=ln; az,el=math.radians(az-90),math.radians(el); d=Vector((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)))*r*g*1.05; co.location=Vector(doel)+d; co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); s.render.filepath=f'/tmp/kijk{i}.jpg'; bpy.ops.render.render(write_still=True); F.append(s.render.filepath)
from PIL import Image
S=Image.new('RGB',(2100,1200)); [S.paste(Image.open(q),(i%3*700,i//3*600)) for i,q in enumerate(F)]; S.save(uit)
