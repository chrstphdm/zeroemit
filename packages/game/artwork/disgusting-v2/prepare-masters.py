"""Prepare hand-reviewed sprite master frames from a 4x4 RGBA art sheet.
Use Pillow and SciPy; this is offline authoring only, not a game dependency.
"""
from PIL import Image
import numpy as np
from scipy.ndimage import label
from pathlib import Path
import sys
src=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
im=Image.open(src).convert('RGBA'); w,h=im.size
ids=['hydrocarbures','metaux','microplastiques','solvants','pfas','sewer','diaper','fatberg','battery','electronics','rotten-food','stagnant-tire','toilet','leaking-pipe','chemical-jerrycan','biohazard-bag']
# Manual grid seams reviewed against the art sheet; no captions or terrain.
xs=[0,315,630,945,w]; ys=[0,311,623,935,h]
master=Image.new('RGBA',(4*192,4*176)); stats=[]
for i,key in enumerate(ids):
 c,r=i%4,i//4
 crop=im.crop((xs[c],ys[r],xs[c+1],ys[r+1])); a=np.asarray(crop).copy()
 # Remove low-alpha halos and components detached from the main silhouette.
 al=a[:,:,3]; lab,n=label(al>=48,structure=np.ones((3,3),int)); counts=np.bincount(lab.ravel()); counts[0]=0; largest=int(counts.argmax()); keep=(lab==largest)
 if not keep.any(): raise ValueError(f'No silhouette {key}')
 # Retain low-alpha pixels only immediately adjacent to the retained silhouette.
 from scipy.ndimage import binary_dilation
 keep=binary_dilation(keep,iterations=2)&(al>=24)
 a[~keep]=0; a[:,:,3]=np.where(a[:,:,3]>=248,255,a[:,:,3]); a[a[:,:,3]==0]=0
 crop=Image.fromarray(a,'RGBA'); bbox=crop.getbbox(); crop=crop.crop(bbox)
 # Materials occupy the logical 48x30 frame, with room for the anchor (24,19).
 # Objects occupy logical 40x44, anchor (20,35); retain proportions.
 if i<5:
  fw,fh,ax,ay=48,30,24,19; tw,th=44*4,27*4; x=(fw*4-tw)//2; y=1*4
  # Isometric piles may be flattened modestly to fit a surface marker, not a tall prop.
  scale=min(tw/crop.width,th/crop.height); sw,sh=round(crop.width*scale),round(crop.height*scale)
  sw=min(tw,round(sw*1.25)); sh=min(th,sh); x=(fw*4-sw)//2; y=fh*4-2*4-sh
 else:
  fw,fh,ax,ay=40,44,20,35; tw,th=38*4,39*4; scale=min(tw/crop.width,th/crop.height); sw,sh=round(crop.width*scale),round(crop.height*scale); x=(fw*4-sw)//2; y=fh*4-4*4-sh
 assert x>=0 and y>=0 and x+sw<=fw*4 and y+sh<=fh*4,(key,x,y,sw,sh)
 sized=crop.resize((sw,sh),Image.Resampling.LANCZOS); frame=Image.new('RGBA',(fw*4,fh*4)); frame.paste(sized,(x,y)); master.paste(frame,(c*192,r*176)); stats.append((key,bbox,(sw,sh)))
master.save(out/'masters-4x.png',optimize=True)
print(master.size,stats)
