# enlève les restes de détourage autour de Léo (trait à droite de la tête, voile autour de la main) sans toucher à Léo
import cv2,numpy as np,sys
from PIL import Image
src,dst=sys.argv[1:3]
def ouvre(n):return np.array(Image.open(f'{src}/{n}.webp').convert('RGBA'))
def ecrit(n,a):Image.fromarray(a).save(f'{dst}/{n}.webp',quality=96,method=6,alpha_quality=100,exact=True)
a=ouvre('parle-corps');k,l,s,_=cv2.connectedComponentsWithStats((a[...,3]>2).astype('uint8'))
for i in range(1,k):
    if s[i][0]>=650 and s[i][1]<600:a[...,3][cv2.dilate((l==i).astype('uint8'),np.ones((5,5),'uint8'))>0]=0
ecrit('parle-corps',a)
for n in('parle-main','accueil-main'):
    a=ouvre(n);al=a[...,3];m=(al>150).astype('uint8');k,l,s,_=cv2.connectedComponentsWithStats(m);m=(l==1+s[1:,4].argmax()).astype('uint8')
    d=cv2.distanceTransform(1-m,cv2.DIST_L2,5);a[...,3]=(al*np.clip(1-(d-2)/5,0,1)).round().astype('uint8');ecrit(n,a)
