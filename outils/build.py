import os,sys,json,numpy as np,cv2
from PIL import Image,ImageDraw
D='../img/';N=1024;PAGE=np.array([20,20,24.])
E={'pouce':[(259,395,359,520),(297,207,403,352)],'accueil':[(89,120,117,157),(95,64,125,107)],'aide':[(78,65,105,98),(88,111,113,147)],'bilan':[(74,120,101,157),(79,67,109,108)],'alerte':[(76,128,114,156),(83,78,121,108)],'parle':[(76,109,101,143),(83,57,111,96)],'icone':[(114,134,142,178),(117,60,154,113)]}
SRC={'parle':'parle2'}
HEAD={'accueil':(52,490,48,455,640),'aide':(92,508,38,435,640),'alerte':(55,522,23,466,640),'bilan':(63,490,35,428,640),'parle':(28,397,13,363,480),'pouce':(66,582,34,470,600)}
CHIN={'accueil':[(100,575),(120,569),(147,581),(160,593),(200,621),(250,632),(300,636),(350,636),(400,632),(450,626),(500,617),(550,604),(600,580),(640,552),(664,522),(690,480)],
 'parle':[(100,535),(128,541),(145,559),(170,575),(200,581),(250,585),(300,583),(350,579),(400,573),(450,564),(500,552),(530,541),(560,523),(590,496),(640,440)]}
HAND={'accueil':([(664,607),(662,585),(667,560),(669,530),(672,511),(682,495),(697,489),(714,498),(722,515),(745,480),(790,430),(904,430),(904,600),(800,640),(770,662),(750,667),(725,660),(700,646),(680,630)],(712,655)),
 'parle':([(586,648),(597,622),(611,600),(617,580),(627,562),(650,553),(675,570),(690,600),(720,590),(771,590),(771,690),(700,713),(655,721),(625,712),(608,698),(594,681),(587,665)],(603,692))}
PLUS={'aide':(462,15,550,140),'alerte':(488,55,590,168),'bilan':(488,92,588,208)}
def poly(S,pts,f=1.2):
    k=4;m=Image.new('L',(S*k//2,S*k//2));ImageDraw.Draw(m).polygon([(x*k/2,y*k/2) for x,y in pts],fill=255);a=np.asarray(m.resize((S,S),1))/255.
    return cv2.GaussianBlur(a.astype('float32'),(0,0),f)
def smooth(p,n=400):
    p=np.array(p,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];
    q=[];
    for i in range(len(p)-1):
        a,b,c,d=p[max(i-1,0)],p[i],p[i+1],p[min(i+2,len(p)-1)]
        for u in np.linspace(0,1,12,endpoint=False):q.append(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    return [tuple(x) for x in q]+[tuple(p[-1])]
def save(n,rgb,a,M,q=92):
    x=np.dstack([rgb*a[...,None],a*255]).astype('float32')
    y=cv2.warpAffine(x,M,(N,N),flags=cv2.INTER_CUBIC,borderValue=(0,0,0,0));al=np.clip(y[...,3:]/255,0,1);c=np.where(al>.004,y[...,:3]/np.maximum(al,.004),PAGE)
    Image.fromarray(np.dstack([np.clip(c,0,255),al*255]).round().astype('uint8')).save(D+n+'.webp',quality=q,method=6,alpha_quality=100)
def cut(b,solid,near):
    a=np.maximum(solid,np.clip(((b-PAGE).max(2)-6)/64,0,1)*near);return np.clip((b-PAGE*(1-a[...,None]))/np.maximum(a,.02)[...,None],0,255),a
meta={}
for n in sys.argv[1:] or E:
    f=f'out/{SRC.get(n,n)}.png';hi=Image.open(f if os.path.exists(f) else f'in/{n}.png').convert('RGB')
    if not os.path.exists(f):hi=hi.resize((1200,1200),1)
    if hi.width>1400:hi=hi.resize((1400,1400),1)
    a=np.asarray(hi).astype('float64');S=hi.width;s0=Image.open(f'in/{n}.png').width;k=S/s0
    # --- yeux sur un calque, visière rebouchée
    base=a.copy();ey=np.zeros((S,S,4));cen=[]
    for y0,x0,y1,x1 in sorted(E[n],key=lambda b:b[1]):
        cen.append([(x0+x1)/2*k,(y0+y1)/2*k])
    # oeil = tache claire au centre de la boite ; la visiere est reconstruite avec ses propres couleurs autour
    L=a.max(2);box=np.zeros((S,S),'uint8')
    for y0,x0,y1,x1 in E[n]:box[int(y0*k):int(y1*k)+1,int(x0*k):int(x1*k)+1]=1
    nb,lab,st_,ce=cv2.connectedComponentsWithStats(((L>150)&(box>0)).astype('uint8'));seed=np.zeros((S,S),'uint8')
    for c in cen:
        q=min((q for q in range(1,nb) if st_[q][4]>S*S*.0003),key=lambda q:np.hypot(ce[q][0]-c[0],ce[q][1]-c[1]));seed[lab==q]=1
    el=lambda f:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(S*f)|1,)*2)
    frame=cv2.dilate(((L>70)&(cv2.dilate(seed,el(.05))==0)).astype('uint8'),el(.012));zone=cv2.dilate(seed,el(.075))*(1-frame)
    ok=((zone==0)&(L<60)&(frame==0)).astype('float32');num=np.zeros((S,S,3));den=np.zeros((S,S))
    for f,wg in((.02,1),(.045,.02),(.09,.0004)):
        G_=lambda v:cv2.GaussianBlur(v,(0,0),S*f);num+=wg*G_((base*ok[...,None]).astype('float32'));den+=wg*G_(ok)
    fill=num/np.maximum(den,1e-9)[...,None];w=cv2.GaussianBlur(zone.astype('float32'),(0,0),S*.004)[...,None]*(zone[...,None]>0);base=a*(1-w)+fill*w
    al=np.clip(((a-base)/np.maximum(255-base,1)).max(2),0,1)*(zone>0);al=np.clip((al-.015)/.985,0,1)
    ey=np.dstack([np.clip(np.where(al[...,None]>.01,(a-base*(1-al[...,None]))/np.maximum(al,.01)[...,None],255),0,255),al*255])
    if n=='icone':
        M=np.float32([[N/S,0,0],[0,N/S,0]]);m=np.asarray(Image.open('out/icone-m.png')).astype('float32')/255
        solid=(m>.5).astype('uint8');c,_=cv2.findContours(solid,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);solid=cv2.drawContours(np.zeros_like(solid),[max(c,key=cv2.contourArea)],-1,1,-1);m=cv2.GaussianBlur(cv2.erode(solid,np.ones((3,3),'uint8')).astype('float32'),(0,0),1.1)
        # fond doré reconstruit derrière la tête, sans les rayons
        gold=(base[...,0]-base[...,2]>40)&(base[...,0]>150)&(cv2.dilate(solid,np.ones((61,61),'uint8'))==0);yy,xx=np.mgrid[0:S,0:S]/S;P=lambda x,y:np.stack([np.ones_like(x),x,y,x*x,y*y,x*y],-1)
        bg=np.stack([P(xx,yy)@np.linalg.lstsq(P(xx[gold],yy[gold]),base[...,c][gold],rcond=None)[0] for c in range(3)],-1)
        lum=base.min(2);ray=((lum>205)&(yy<.3)&(yy>.03)&(xx>.68)&(xx<.97)&(cv2.dilate(solid,np.ones((41,41),'uint8'))==0)).astype('float32');ray=cv2.GaussianBlur(cv2.dilate(ray,np.ones((3,3))),(0,0),1.2)[...,None];bg=bg*(1-ray)+np.array([255,253,248])*ray
        save('icone-corps',np.clip(bg,0,255),np.ones((S,S)),M);save('icone-tete',base,m,M);neck=(.5*S,1.02*S);meta[n]={'cou':neck}
    else:
        # --- le fond de l'image devient exactement la couleur de l'appli
        m=np.asarray(Image.open(f'out/{SRC.get(n,n)}-m.png').resize((S,S),1)).astype('float32')/255 if os.path.exists(f'out/{SRC.get(n,n)}-m.png') else np.zeros((S,S),'float32')
        ct,_=cv2.findContours((m>.5).astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);m=np.maximum(m,cv2.drawContours(np.zeros((S,S),'uint8'),ct,-1,1,-1).astype('float32')*(cv2.dilate(box,np.ones((3,3),'uint8'))))
        lum=base.mean(2);yy,xx=np.mgrid[0:S,0:S]/S;P=lambda x,y:np.stack([np.ones_like(x),x,y,x*x,y*y,x*y],-1)
        dark=(cv2.dilate((np.maximum(m*255,lum*2)>110).astype('uint8'),np.ones((int(S*.05),)*2,'uint8'))==0);bg=np.stack([P(xx,yy)@np.linalg.lstsq(P(xx[dark],yy[dark]),base[...,c][dark],rcond=None)[0] for c in range(3)],-1)
        bg=np.clip(bg,14,48);w=np.clip(1-(lum-bg.mean(2))/70,0,1)[...,None];w*=1-cv2.GaussianBlur((m>.5).astype('float32'),(0,0),3)[...,None]*.6;base=np.clip(base-(bg-PAGE)*w,0,255)
        l,r,t,ch,q=[v for v in HEAD[n]];l,r,t,ch=[v/q*S for v in(l,r,t,ch)];z=.60*N/((ch-t+(r-l)*407/438)/2);M=np.float32([[z,0,.465*N-z*(l+r)/2],[0,z,.42*N-z*(t+ch)/2]]);T=lambda p:[float(M[0]@[*p,1]),float(M[1]@[*p,1])]
        meta[n]={}
        core=cv2.erode((m>.9).astype('uint8'),np.ones((5,5),'uint8'));ct,_=cv2.findContours(core,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);core=cv2.drawContours(np.zeros_like(core),ct,-1,1,-1);core=cv2.GaussianBlur(core.astype('float32'),(0,0),1.2)
        near=cv2.GaussianBlur(cv2.dilate((m>.15).astype('uint8'),np.ones((int(S*.03)|1,)*2,'uint8')).astype('float32'),(0,0),S*.012)
        sd=.07 if n=='pouce' else .012;st=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1));fade=(st(xx/sd)*st((1-xx)/sd)*st((1-yy)/.15)).astype('float32')
        if n in PLUS:
            x0,y0,x1,y1=[int(v/640*S) for v in PLUS[n]];e=np.zeros((S,S),'float32');R=base[y0:y1,x0:x1];al=np.clip((R-PAGE).max(2)/70,0,1);wd=np.zeros_like(e);wd[y0:y1,x0:x1]=1
            keep=1-cv2.GaussianBlur((m>.35).astype('float32'),(0,0),2) if n!='aide' else 1-cv2.GaussianBlur((m>.5).astype('float32'),(0,0),2);e[y0:y1,x0:x1]=al;e*=keep*cv2.GaussianBlur(wd,(0,0),1.5)
            save(n+'-plus',base,e,M);base=base*(1-(wd*keep)[...,None])+PAGE*(wd*keep)[...,None];meta[n]['plus']=T(((x0+x1)/2,(y0+y1)/2))
        if n in CHIN:
            hp,piv=HAND[n];hs=S/(904 if n=='accueil' else 772);hp=[(x*hs,y*hs) for x,y in hp];hand=poly(S,hp,1.0)*np.clip((base-PAGE).max(2)/45,0,1);save(n+'-main',base,hand,M);meta[n]['main']=T([v*hs for v in piv])
            u8=np.clip(base,0,255).astype('uint8');hole=(cv2.dilate((poly(S,hp,1)>.1).astype('uint8'),np.ones((11,11),'uint8')));nohand=cv2.inpaint(u8,hole,6,cv2.INPAINT_TELEA).astype('float64')
            far=cv2.GaussianBlur(cv2.erode(hole,np.ones((25,25),'uint8')).astype('float32'),(0,0),6)[...,None];px,py=[v*hs/S for v in piv];away=cv2.GaussianBlur(hole.astype('float32')*(np.hypot(xx-px,yy-py)>.062),(0,0),3)[...,None];far=np.maximum(far,np.clip(away*1.6,0,1));nohand=nohand*(1-far)+PAGE*far
            c=smooth([(x*hs,y*hs) for x,y in CHIN[n]]);ear=int((696 if n=='accueil' else 640)*hs);up=poly(S,[(-9,-9)]+[(-9,c[0][1])]+c+[(S+9,c[-1][1]),(S+9,-9)],1.0)
            solid=(m>.5).astype('uint8');ct,_=cv2.findContours(solid,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);solid=cv2.drawContours(np.zeros_like(solid),[max(ct,key=cv2.contourArea)],-1,1,-1)
            halo=np.clip(cv2.GaussianBlur(cv2.dilate(solid,np.ones((9,9),'uint8')).astype('float32'),(0,0),5)*1.5,0,1);head=np.minimum(halo,up);head[:,ear:]=0;head*=1-hole.astype('float32')*(1-np.clip(cv2.GaussianBlur(solid.astype('float32'),(0,0),1),0,1))*1.;save(n+'-tete',base*(1-hole[...,None]*(1-solid[...,None]))+PAGE*hole[...,None]*(1-solid[...,None]),head,M)
            # corps prolongé sous le menton
            top=(cv2.dilate((up>.02).astype('uint8'),np.ones((7,7),'uint8')));band=top*((cv2.erode(top,np.ones((101,101),'uint8')))==0);b8=nohand.copy();b8[top>0]=PAGE;b8=cv2.inpaint(np.clip(b8,0,255).astype('uint8'),band.astype('uint8'),7,cv2.INPAINT_TELEA).astype('float64')
            ba=1-cv2.GaussianBlur((top-band).astype('float32'),(0,0),8);rgb,al=cut(b8,np.zeros((S,S),'float32'),np.ones((S,S),'float32'));save(n+'-corps',rgb,al*np.clip(ba,0,1)*fade,M);meta[n]['cou']=T((.525*S,ch+.015*S))
        else:rgb,al=cut(base,core,near);save(n+'-tete',rgb,al*fade,M);meta[n]['cou']=[.5*N,1.05*N];meta[n]['bloc']=1
    save(n+'-yeux',ey[...,:3],ey[...,3]/255,M);meta[n]['yeux']=[[float(M[0]@[*c,1]),float(M[1]@[*c,1])] for c in cen]
    meta[n]={k:(np.round(v,1).tolist() if k!='bloc' else v) for k,v in meta[n].items()}

for n in meta:json.dump(meta[n],open(f'meta-{n}.json','w'))
