import sys,glob,os,onnxruntime as ort
from rembg import new_session,remove
from PIL import Image,ImageFilter
s=new_session('birefnet-general-lite')
for p in sorted(glob.glob('raw/*.png')):
    o='cut/'+os.path.basename(p)
    if os.path.exists(o): continue
    im=Image.open(p).convert('RGB'); m=remove(im,session=s,only_mask=True).convert('L')
    W,H=im.size; P=24
    M=Image.new('L',(W+2*P,H+P),0); M.paste(m,(P,P))
    ol=M.resize((M.width//2,M.height//2)).filter(ImageFilter.MaxFilter(11)).filter(ImageFilter.GaussianBlur(1.5)).point(lambda v:min(255,max(0,(v-90)*3))).resize(M.size)
    c=Image.new('RGBA',M.size,(255,255,255,0)); c.paste((255,255,255,255),mask=ol)
    t=Image.new('RGB',M.size,(255,255,255)); t.paste(im,(P,P)); c.paste(t.convert('RGBA'),mask=M)
    c=c.resize((c.width*2//3,c.height*2//3)); c.save(o+'.tmp','PNG'); os.rename(o+'.tmp',o)
