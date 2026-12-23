# photos difficiles, proches du réel : code petit, bouteille ronde, reflet, sombre, flou de près
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
src=open('mk.py').read() if False else None
L=["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];P=["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"]
R=lambda x:''.join('10'[int(c)] for c in L[x]);G=lambda x:R(x)[::-1]
def bars(c):
    if len(c)==8:return "101"+''.join(L[int(d)] for d in c[:4])+"01010"+''.join(R(int(d)) for d in c[4:])+"101"
    return "101"+''.join((L[int(d)] if P[int(c[0])][i]=='L' else G(int(d))) for i,d in enumerate(c[1:7]))+"01010"+''.join(R(int(d)) for d in c[7:])+"101"
def ean(c,m,h,fg='black',bg='white'):
    b=bars(c);im=Image.new('RGB',((len(b)+20)*m,h+40),bg);d=ImageDraw.Draw(im)
    for i,x in enumerate(b):
        if x=='1':d.rectangle([(i+10)*m,20,(i+11)*m-1,h+20],fill=fg)
    return im
A,B=open('codes.txt').read().split()
def scene(e,name,ang=0,blur=1.5,light=(.6,1.05),noise=8,glare=0,W=3024,H=4032,q=80):
    bg=Image.new('RGB',(W,H),(110,90,70));p=Image.new('RGBA',(e.width+200,e.height+200),(190,60,50,255));p.paste(e,(100,100));p=p.rotate(ang,expand=True,resample=Image.BICUBIC);bg.paste(p,((W-p.width)//2+150,(H-p.height)//2-200),p)
    bg=bg.filter(ImageFilter.GaussianBlur(blur));a=np.asarray(bg).astype(float)*np.linspace(*light,W)[None,:,None]
    if glare:
        y,x=np.mgrid[0:H,0:W];a+=(glare*np.exp(-(((x-W/2-100)/170)**2+((y-H/2+120)/120)**2)))[...,None]
    a+=np.random.default_rng(3).normal(0,noise,(H,W,1));Image.fromarray(a.clip(0,255).astype('uint8')).save(name,quality=q)
def rond(im,k=.93):
    a=np.asarray(im);w=a.shape[1];u=np.linspace(-1,1,w);s=(np.arcsin(u*k)/np.arcsin(k)+1)/2*(w-1);return Image.fromarray(a[:,s.round().astype(int)])
scene(ean(A,3,170),'d1.jpg',ang=6)
scene(ean(A,5,260),'d1b.jpg',ang=4)
scene(rond(ean(B,8,420)),'d2.jpg',ang=5)
scene(ean(A,9,500),'d3.jpg',ang=-8,glare=230)
scene(ean(B,8,420),'d4.jpg',ang=10,light=(.13,.25),noise=7)
scene(ean(A,12,700),'d5.jpg',ang=3,blur=9)
scene(ean('96385074',9,400),'d6.jpg',ang=-5)
scene(ean(A,8,420,fg=(20,40,120),bg=(240,205,60)),'d7.jpg',ang=14)
scene(ean(A,16,900),'d8.jpg',ang=20,W=6048,H=8064,q=75)
