import sys,numpy as np,onnxruntime as ort
from PIL import Image
s=ort.InferenceSession('m/isnet-general-use.onnx',providers=['CPUExecutionProvider']);n=s.get_inputs()[0].name
for p in sys.argv[1:]:
    import os;im=Image.open(f'out/{p}.png' if os.path.exists(f'out/{p}.png') else f'in/{p}.png').convert('RGB');a=(np.asarray(im)/255.)**(1/2.4)
    x=np.asarray(Image.fromarray((a*255).astype('uint8')).resize((1024,1024),1)).astype('float32')/255-.5
    y=s.run(None,{n:x.transpose(2,0,1)[None]})[0].squeeze();y=(y-y.min())/(y.max()-y.min())
    Image.fromarray((y*255).astype('uint8')).resize(im.size,1).save(f'out/{p}-m.png')
    b=Image.fromarray((a*255).astype('uint8'));g=Image.new('RGB',im.size,(255,0,255));g.paste(b,mask=Image.open(f'out/{p}-m.png'));g.resize((480,480),1).save(f'q_{p}.png')
