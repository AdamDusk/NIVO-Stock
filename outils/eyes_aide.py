# yeux de « réfléchit » : ceux de l'alerte (même Léo), en miroir pour suivre l'inclinaison de la tête
import json,numpy as np,cv2
from PIL import Image
D='../img/';A=json.load(open('meta-alerte.json'))['yeux'];B=json.load(open('meta-aide.json'))['yeux']
e=np.asarray(Image.open(D+'alerte-yeux.webp').convert('RGBA')).astype('float32');e=e.copy();e[...,:3]*=e[...,3:]/255;out=np.zeros_like(e)
for (ax,ay),(bx,by),z in((A[1],B[0],.88),(A[0],B[1],.80)):
    s=e.copy();mid=(A[0][0]+A[1][0])/2;
    if ax<mid:s[:,int(mid):]=0
    else:s[:,:int(mid)]=0
    M=np.float32([[-z,0,bx+z*ax],[0,z,by-z*ay]]);out+=cv2.warpAffine(s,M,(1024,1024),flags=cv2.INTER_CUBIC)
a=np.clip(out[...,3:],0,255);c=np.where(a>1,out[...,:3]*255/np.maximum(a,1),255);Image.fromarray(np.dstack([np.clip(c,0,255),a]).round().astype('uint8')).save(D+'aide-yeux.webp',quality=92,method=6)
