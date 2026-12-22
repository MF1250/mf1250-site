# Shaded relief of western Montana for the route map. Real elevation (public AWS terrain tiles, USGS 3DEP/SRTM), no AI.
# Needs numpy and pillow. Run from the tools folder: python3 montana_relief.py
import math,os,sys,json,numpy as np,urllib.request
from PIL import Image,ImageDraw,ImageFilter
from concurrent.futures import ThreadPoolExecutor
W0,E0,S0,N0=-116.45,-110.3,44.2,49.1; Z=9
def px(lon,lat,z=Z):
    s=256*2**z;return (lon+180)/360*s,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*s
def tile(x,y):
    p=f'tiles/{Z}_{x}_{y}.png'
    if not os.path.exists(p): open(p,'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=60).read())
    a=np.asarray(Image.open(p).convert('RGB')).astype('f4');return a[...,0]*256+a[...,1]+a[...,2]/256-32768
x0,y0=px(W0,N0);x1,y1=px(E0,S0);x0,y0,x1,y1=map(int,(x0,y0,x1,y1))
k=[(x,y) for y in range(y0//256,y1//256+1) for x in range(x0//256,x1//256+1)]
os.makedirs('tiles',exist_ok=True)
with ThreadPoolExecutor(12) as e:t=list(e.map(lambda q:tile(*q),k))
tx,ty=x0//256,y0//256;M=np.zeros(((y1//256-ty+1)*256,(x1//256-tx+1)*256),'f4')
for (x,y),a in zip(k,t):M[(y-ty)*256:(y-ty+1)*256,(x-tx)*256:(x-tx+1)*256]=a
D=M[y0-ty*256:y1-ty*256,x0-tx*256:x1-tx*256]
print(D.shape,D.min(),D.max())
def blur(a,n):
    # three quick box passes, close to a gaussian
    for _ in range(3):
        for ax in(0,1):
            p=np.pad(a,[(n,n+1) if i==ax else (0,0) for i in(0,1)],mode='edge').cumsum(ax,dtype='f8')
            a=((p[2*n+1:]-p[:-2*n-1]) if ax==0 else (p[:,2*n+1:]-p[:,:-2*n-1]))/(2*n+1);a=a.astype('f4')
    return a
def shade(D,ex):
    gy,gx=np.gradient(D,210.);r=(1-(gx+gy)*ex)/np.sqrt(1+((gx*ex)**2+(gy*ex)**2)*1.6);lo,hi=np.percentile(r,[1,99.7]);return np.clip((r-lo)/(hi-lo),0,1)
sh=.55*shade(blur(D,1),3.2)+.45*shade(blur(D,5),9)
base=blur(D,55);el=np.clip((D-base+250)/900,0,1);hi=np.clip((D-1000)/2000,0,1)
v=np.clip(.07+1.12*sh**1.25*(.22+.62*el+.22*hi),0,1)[...,None]
im=np.array([15,14,13],'f4')*(1-v)+np.array([150,126,95],'f4')*v
MT=json.load(open('montana_outline.json'));ms=Image.new('L',(D.shape[1],D.shape[0]),0)
ImageDraw.Draw(ms).polygon([(px(a,b)[0]-x0,px(a,b)[1]-y0) for a,b in MT],fill=255)
m=np.asarray(ms).astype('f4')[...,None]/255*.78+.22
im=im*m+np.array([18,17,15],'f4')*(1-m)
im+=np.random.default_rng(1).uniform(-.5,.5,im.shape[:2]+(1,))
I=Image.fromarray(np.clip(im+.5,0,255).astype('u1'));w=1400;h=round(I.height*w/I.width);I=I.resize((w,h),1);I.save('../static/assets/montana-relief.webp',quality=62,method=6)
print(I.size,os.path.getsize('../static/assets/montana-relief.webp'),dict(W=W0,E=E0,S=S0,N=N0))
