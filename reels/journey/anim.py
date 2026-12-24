import cairo as ca, numpy as np
import math,random,ctypes,json,os,wave,sys,subprocess
from math import sin,cos,pi,sqrt,atan2
from contextlib import contextmanager
from functools import lru_cache
from PIL import Image
fc=ctypes.CDLL("libfontconfig.so.1")
for name in ['Archivo','Nunito']:
 assert fc.FcConfigAppFontAddFile(None,os.path.abspath(name+'.ttf').encode())
W,H=1080,1920
INK='#211829'; PAPER='#fff9e8'; WHITE='#ffffff'; Y='#ffdb48'; RED='#ff664b'; BLUE='#8caaff'; VIO='#bd9aff'; MINT='#72f4cf'; PINK='#ff81b1'
FACE="Archivo Black";NUN='Nunito ExtraLight'
C=461
FPS=60
def clamp(x,a=0,b=1):return max(a,min(x,b))
def ramp(t,a,b):return clamp((t-a)/(b-a))
def ease(x):return (3-2*clamp(x))*clamp(x)**2
def E(t,a,b):return ease((t-a)/(b-a))
def pop(x):
 x=clamp(x);return 1+2.70158*(x-1)**3+1.70158*(x-1)**2
def bounce(t,d=.30,start=.76):return start+(1-start)*pop(t/d)
def mix(a,b,k):return a+(b-a)*k
def pulse(x):return max(0,1-x*4)**2 if x>=0 else 0
def rad(a):return pi*a/180
def pt(a,r):return (r*cos(a),r*sin(a))
@lru_cache(maxsize=None)
def rgb(h):
 return tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
def fill(h):
 if isinstance(h,str): c.set_source_rgba(*rgb(h),int(h[7:9],16)/255 if len(h)>7 else 1)
 else:c.set_source(h)
def paint(h,edge=INK,w=3):
 if h:fill(h);c.fill_preserve()
 if edge and w>0:c.set_line_width(w);fill(edge);c.stroke()
 else:c.new_path()
@contextmanager
def pos(x=0,y=0,s=1,deg=0,sy=None):
 c.save();c.translate(x,y);c.rotate(rad(deg));c.scale(s or .00001,(s if sy is None else sy) or .00001)
 try:yield
 finally:c.restore()
def oval(x,y,rx,ry,h,edge=INK,w=3):
 c.save();c.translate(x,y);c.scale(rx,ry);c.arc(0,0,1,0,2*pi);c.restore();paint(h,edge,w)
def dot(x,y,r,h,edge=None,w=6):oval(x,y,r,r,h,edge,w)
def box(x,y,w,h,r,color,edge=INK,lw=3):
 rect(x,y,w,h,r);paint(color,edge,lw)
def rect(x,y,w,h,r):
 r=min(w/2,h/2,r)
 if r<=0:c.rectangle(x,y,w,h);return
 for j,(a,b) in enumerate([(x+w-r,y+r),(x+w-r,y+h-r),(x+r,y+h-r),(x+r,y+r)]): c.arc(a,b,r,(j-1)*pi/2,j*pi/2)
 c.close_path()
def badge(x,y,w,h,color,edge=INK,r=28,off=10,lw=7):
 box(x-w/2+off*.43,y-h/2+off,w,h,r,edge,edge,lw)
 box(x-w/2,y-h/2,w,h,r,color,edge,lw)
def path(pts,close=True):
 c.move_to(*pts[0])
 for v in pts[1:]:
  if len(v)==2:c.line_to(*v)
  elif len(v)==6:c.curve_to(*v)
  else:
   x,y=c.get_current_point();a,b,u,v=v
   c.curve_to((x+2*a)/3,(y+2*b)/3,(u+2*a)/3,(v+2*b)/3,u,v)
 if close:c.close_path()
def poly(pts,h,edge=INK,w=3):
 path(pts);paint(h,edge,w)
def line(pts,h=INK,w=3):
 path(pts,False);paint(None,h,w)
def grad(y1,y2,*colors):
 g=ca.LinearGradient(0,y1,0,y2)
 for i,color in enumerate(colors):g.add_color_stop_rgb(i/(len(colors)-1),*rgb(color))
 return g
def font(name=FACE):
 c.select_font_face(name,ca.FONT_SLANT_NORMAL,ca.FONT_WEIGHT_NORMAL)
def label(txt,x,y,size,h=INK,maxw=800,edge=None,lw=0,shadow=0,angle=0,f=FACE):
 if not txt:return
 with pos(x,y,1,angle):
  font(f);c.set_font_size(size)
  a,b,w,j,*_=c.text_extents(txt)
  c.scale(min(1,maxw/max(1,w)),1)
  def write(d):
   c.move_to(-w/2-a,-j/2-b+d);c.text_path(txt)
  if shadow:write(shadow);paint(edge or INK,edge or INK,lw)
  write(0)
  if edge:fill(edge);c.set_line_width(lw);c.stroke_preserve()
  fill(h);c.fill()
def burst(x,y,r,inner,n,color,edge=INK,lw=6,a=0):
 with pos(x,y,1,a):
  poly([pt(i*pi/n,inner if i%2 else r) for i in range(n*2)],color,edge,lw)
def shine(x,y,r,h=Y,a=0):
 with pos(x,y,r/40,a):
  poly([(0,-45),(5,-6,36,0),(5,5,0,45),(-5,6,-36,0),(-4,-6,0,-45)],h,INK,4)
def sparks(x,y,s,a=0,color=INK):
 with pos(x,y,s,a):
  for k in [-1,0,1]:
   t=k*.55;line([pt(t,20),pt(t,82-abs(k)*19)],color,12)
def arrow(x,y,s,angle=0,h=Y):
 with pos(x,y,s,angle):
  poly([(-84,-22),(0,-20),(-6,-53),(84,0),(-6,53),(0,20),(-84,21)],h,INK,9)
def surface(w=W,h=H):
 global c
 surf=ca.ImageSurface(ca.FORMAT_RGB24,w,h);c=ca.Context(surf)
 c.set_line_join(ca.LINE_JOIN_ROUND);c.set_line_cap(ca.LINE_CAP_ROUND)
 return surf
A,B,phonemes,subtitles,duration=json.load(open('times.json'))
DARK='#211829';HAIR='#292433';SKIN='#d88751';LIGHT='#f5ac6c';SHADE='#b8583e';HOOD='#ffc441';GOLD='#e78529';BRIGHT='#ffe083';TEAL='#22c5b1';DEEP='#493153'
def clip(x,y,w,h,r=0):rect(x,y,w,h,r);c.clip()
def wash(h):fill(h);c.paint()
def glow(x,y,r,h,a):
 g=ca.RadialGradient(x,y,0,x,y,r)
 for k,b in [(0,1),(.27,.6),(.68,.14),(1,0)]:g.add_color_stop_rgba(k,*rgb(h),a*b)
 dot(x,y,r,g)
@lru_cache(None)
def img(name):
 im=Image.open(name).convert('RGBA')
 return ca.ImageSurface.create_for_data(bytearray(np.asarray(im.convert("RGBa"))[:,:,[2,1,0,3]].tobytes()),ca.FORMAT_ARGB32,*im.size)
def picture(name,x,y,w):
 im=img(name);u=w/im.get_width()
 with pos(x,y,u):
  c.set_source_surface(im,-im.get_width()/2,-im.get_height()/2)
  c.get_source().set_filter(ca.FILTER_BILINEAR);c.paint()
def logo(x,y,w,deg=0):
 with pos(x,y,1,deg):picture('playroom-logo.webp',0,0,w)
def pad(x,y,s,color=RED):
 with pos(x,y,s):
  poly([(-24,-15),(-16,-22,-12,-17,0,-16),(10,-17,22,-24,26,-9),(40,26,22,24,13,10),(-10,10),(-24,28,-40,16,-24,-15)],color,INK,3)
  line([(-19,-4),(-7,-4)],INK,4);line([(-13,-10),(-13,2)],INK,4)
  dot(12,-3,3.1,Y,INK,1.4);dot(20,-9,3.1,MINT,INK,1.4)
def twinkle(x,y,r,h=WHITE):
 with pos(x,y,r/20):
  poly([(0,-26),(3,-3,18,0),(3,3,0,26),(-3,3,-18,0),(-3,-3,0,-26)],h,None)
def backdrop(t,pal,at=400):
 wash(grad(0,960,*pal))
 with pos(267,at,1,t*8):
  for i in range(18):
   a=i*pi/9;poly([(0,0),pt(a,960),pt(a+.156,960)],'#fffbdd18',None)
 for j in range(26):
  x=(j*111.3+t*7)%560;y=(j*67.9-t*24)%1000-20
  twinkle(x,y,(.68+.31*sin(4*t+j))*(6+j%11),'#fff8d6bb')
def confetti(t,k=1):
 for i in range(45):
  u=(i*51.5+t*(124+i%13))%1110-80
  with pos((i*35.53+40*cos(i+4*t))%575-15,u,k,48*i+146*t,k*(.5+.48*sin(11*t+i))):
   box(-4,-10,8,20,1,[MINT,RED,Y,VIO,PINK][i%5],INK,1.6)
def clock(x,y,r):
 with pos(x,y,r/40):
  dot(0,0,41,'#c95d58',INK,3);dot(0,0,35,'#ffe3af',INK,1.5)
  for j in range(12):line([pt(j*pi/6,27),pt(j*pi/6,31)],DEEP,2)
  line([(-14,-10),(0,0),(13,-23)],INK,3);dot(0,0,3,RED)
def books(x,y,s=1):
 with pos(x,y,s):
  for i in range(4):
   with pos(i%2*11,-i*17-7,1,2-i):
    box(-56,-9,110,18,4,[TEAL,'#be535d','#73509b','#e29944'][i],DEEP,1.8)
    box(-47,-6,96,11,2,'#ffddb0',DEEP,1)
    line([(-40,0),(31,0)],'#ce977e',1)
def plant(x,y,k):
 with pos(x,y,k):
  for i in range(7):
   with pos(0,-31,.84+.18*sin(4*i),-66+i*22):
    poly([(1,4),(-20,-40,-3,-40,6,-63),(23,-30,6,-14,1,4)],['#33777a','#86ae66','#4fa184'][i%3],'#32263b',2)
    line([(1,-1),(5,-36)],'#2d6264',2)
  poly([(-26,-33),(24,-33),(16,0),(-17,0)],'#e78562','#302241',2)
  box(-28,-38,55,10,3,'#ffb579','#302241',2)
  line([(-16,-17),(14,-17)],'#ffcd82',4)
@lru_cache(None)
def interior():
 global c
 old=c;surf=surface(1280,2180);c.scale(2,2);c.translate(50,65)
 wash(grad(-65,990,'#382453','#805069','#d48069','#4d304c'))
 # panels and woodwork
 for i in range(11):
  x=-29+i*61
  line([(x,-65),(x,1030)],'#371f402f',2);line([(x+2,-65),(x+2,1030)],'#ffcec41a',2)
 for y in [10,23,580,588]:line([(-50,y),(590,y)],'#402643',7)
 # night skyline
 box(225,42,366,514,4,'#68415e','#332846',5)
 with pos():
  clip(240,55,358,481)
  wash(grad(50,523,'#152153','#3e468c','#b071a5','#ffb17f'))
  for i in range(64):
   x=236+i*61%363;y=(i*43.52)%289+65
   dot(x,y,.6+i%3*.4,'#ffe3e0a8')
  glow(458,179,90,'#c1e2ff',.35)
  dot(458,179,26,'#fff7ce');dot(467,170,23,'#45477e')
  for i in range(7):
   x=296+((i*96)%340);y=223+(i*83)%148
   poly([(x-70,y),(x-44,y-10,x-33,y-5),(x-20,y-31,x+21,y-13,x+25,y-6),(x+64,y-8,x+80,y+6)],'#ffb5c73d',None)
  for layer in range(3):
   for i in range(10):
    x=218+i*(41+layer*5);y=330+layer*61-(i*111.33+layer*62)%102
    h=['#845482','#503e72','#30274b'][layer]
    box(x,y,57,320,0,h,None);box(x-2,y-6,61,9,0,h,None)
    if i%3==1:
     box(x+12,y-40,29,36,7,h,None);box(x+17,y-44,16,7,1,h,None)
     for j in range(3):line([(x+11,y-14-j*9),(x+42,y-14-j*9)],h,3)
    else:line([(x+5,y),(x+5,y-35)],h,2);line([(x,y-27),(x+18,y-30)],h,2)
    for j in range(6):
     for k in range(2):box(x+8+18*k,y+10+j*24,10,13,0,('#ffbd73','#ffe392','#ff8e7d','#302f5955','#302f5975')[(i*2+j*13+k*3+layer)%5],None)
  for j in [0,13]:line([(210,301+j),(400,432+j,600,267+j)],'#382944',2)
  for x,w in [(271,20),(299,6),(434,35),(479,10)]:
   poly([(x,55),(x+w,55),(x+w-184,538),(x-184,538)],'#ebfbff14',None)
 for x in [243,379,553]:
  box(x-7,51,14,489,1,'#664560','#362642',3);line([(x-4,59),(x-4,526)],'#fca88955',3)
 for y in [89,305,536]:box(234,y-6,357,13,1,'#57405a','#362642',3)
 box(200,531,399,20,4,'#b06f69','#41293f',3);line([(204,535),(581,535)],'#f8b079',3)
 plant(494,530,1.13)
 # pinned game poster
 with pos(76,290,1,-8):
  box(-68,-96,139,193,2,'#502d45',None)
  box(-72,-100,138,191,1,'#ffe3a2','#482740',2)
  box(-65,-92,124,147,1,grad(-90,60,'#33255e','#cc5472'),None)
  dot(-4,-28,40,'#ffac58');line([(-63,32),(57,32)],'#ffe169',2)
  poly([(-65,31),(-41,-2),(-24,7),(7,-15),(59,24),(59,55),(-65,55)],'#592e65',None)
  poly([(-65,43),(-19,19),(2,36),(24,21),(59,40),(59,55),(-65,55)],'#332441',None)
  pad(-3,-27,1.4,MINT)
  label('LEVEL UP',-3,72,20,DEEP,122)
  box(-23,-107,46,18,0,'#ffd774ad',None)
 clock(188,160,33)
 # rack of books, stationery
 for i in range(9):
  h=58+(i*37)%45
  with pos(-19+i*21,512,1,-4 if i<7 else -17):
   box(-10,-h,20,h,2,['#cb5460','#2b8f9c','#f2b74d','#574878'][i%4],DEEP,2)
   box(-6,-h+7,12,22,1,'#ffc885',None);line([(-6,-9),(6,-9)],'#ffb984',2)
 box(-45,512,240,19,2,'#845168',DEEP,3);line([(-40,516),(185,516)],'#feb07e',3)
 for x in (22,153):poly([(x,531),(x,564),(x+27,531)],'#4f2f4a',DEEP,2)
 # overhead wire and bulb sockets
 for j in range(2):
  x=-72+j*342
  line([(x,6),(x+166,194,x+342,6)],'#231b36',3)
  for i in range(1,9):
   f=i/9;xx=x+332*f+10*f*f;yy=6+376*f*(1-f)
   line([(xx,yy),(xx,yy+11)],'#302039',4);box(xx-4,yy+7,8,7,2,'#392339',None)
   glow(xx,yy+17,41,'#ffaa36',.57);dot(xx,yy+17,5.5,'#ffe490');dot(xx-1,yy+16,3.7,'#fff6c4')
 # desk, shelf
 box(-50,645,650,435,0,grad(653,1010,'#9c5262','#502e51'),None)
 for i in range(12):line([(i*60-38,660),(i*83-150,1034)],'#652e444f',3)
 box(-50,626,650,22,2,'#8e4d49',DEEP,2);books(30,623,.95)
 glow(28,594,255,'#ffbf53',.32)
 # soft grain
 ar=np.frombuffer(surf.get_data(),np.uint8).reshape(2180,1280,4)
 g=np.random.default_rng(101).normal(0,2,(2180,1280,1)).astype('int16')
 ar[:,:,:3]=np.clip(ar[:,:,:3].astype('int16')+g,0,255)
 surf.mark_dirty();c=old;return surf
def room(t):
 with pos(-50+5*sin(t*.83),-65+3*cos(t),.5):
  c.set_source_surface(interior());c.paint()
 for j in range(24):
  x=(j*81.73+11*t)%560-5;y=70+(j*37-12*t)%556
  dot(x,y,.95+.7*sin(j+t*3),'#ffe69299')
 glow(35,550+8*sin(t*3),130,'#ffc753',.13)
def speech(t):
 op=rounding=wide=0
 for v,a,b in phonemes:
  if t<a-.1:break
  if t>b+.1 or v in ' ˌˈ.,?!ː':continue
  wt=E(t,a-.06,a+.014)*(1-E(t,b-.008,b+.058))
  if v in 'ɔɒɑuəʊwɹo':rounding=max(rounding,wt*(.51 if v in 'əɹ' else 1))
  if v in 'iɪejɛsz':wide=max(wide,wt)
  op=max(op,wt*(1 if v in 'aɑæɒɛʌɜ' else .70 if v in 'ɔoʊɪiəue' else .12 if v in 'pmb' else .32))
 return op,rounding,wide
def mouth(x,y,op,ro,wi,mood):
 # corners, jaw, dimples
 with pos(x,y,1,-5 if mood=='smug' else 1):
  w=(25+wi*9+12*op)*(1-.58*ro);h=op*34+2
  h0=6 if mood in ['happy','smug'] else -5 if mood=='panic' else 0
  if op<.09 and mood not in ['happy','panic']:
   line([(-w*.8,-1),(2,h0+2,w*.77,-2)],INK,3);return
  if op<.09 and mood=='happy':w=34;h=13
  if mood=='panic':h+=6
  pts=[(-w,-h0),(-w*.76,-6,w*.15,-2,w*.74,-h0-2),(w+6,-h0-4,w+1,h*.43,w*.72,h*.65),(w*.28,h*1.24,-w*.36,h*1.15,-w*.75,h*.56),(-w-3,h*.27,-w,-h0)]
  poly(pts,'#481e36',INK,2.6)
  with pos():
   path(pts);c.clip()
   oval(-5,h+1,w*.72,max(4,h*.46),'#ff7977','#a43d5d',1.3)
   poly([(-w-6,-22),(w+5,-25),(w+3,1),(0,8,-w-3,2)],'#fffdf2',INK,1.4)
   line([(w*.32,0),(w*.33,4)],INK,.96)
   if mood=='panic' or wi>.65:poly([(-w,h-5),(2,h+1,w,h-7),(w,h+20),(-w,h+19)],'#ffefda',INK,1)
  if w>32:line([(-w+2,-h0-5),(-w-6,-h0-4,-w-5,3-h0)],'#81332c',1.6)
def blink(t):
 return max([0]+[1-E(abs(t-q),.008,.082) for q in [1.02,2.22,3.82,5.66,7.78,9.1,15.68,16.93,18.33,19.57,21.04,22.82,27.41,29.22,30.55,32.6,34.57,36.11,38.7,40.6,41.99,44.31,46.7]])
def head(t,mood='happy',look=(0,0),turn=0,talk=True,person=0,forced=None):
 # Character-space origin at the eye line
 skin,shadow,hair=[(LIGHT,'#cc6741',HAIR),('#9d5134','#74332e','#342334'),('#f2b589','#c77153','#622d32'),('#bd704b','#873f32','#1e2940')][person]
 panic=mood=='panic';bored=mood=='dry';smug=mood=='smug'
 op,ro,wi=forced if forced!=None else speech(t) if talk else (0,0,0)
 dx=turn*13
 if person==1:
  for i in range(12):
   a=2*pi*i/12;dot(123*cos(a),-29+111*sin(a),54,hair,INK,4)
 else:oval(0,-33,123,115,hair,INK,4)
 for side in [-1,1]:
  with pos(111*side,21,side,side*9,1):
   oval(0,0,22,28,skin,INK,3.5)
   line([(6,-10),(17,-5,8,11,-3,9),(8,1,0,-3)],shadow,3)
   if person==1:oval(1,24,10,12,Y,INK,2)
   if side==1 and not person:
    box(-1,-8,11,35,5,TEAL,INK,2.3);dot(1,-4,10,TEAL,INK,2.2);dot(2,-4,4,'#137385');line([(6,8),(6,17)],MINT,1.5)
 jaw=op*5
 face=[(-111,-38),(-104,-103,-63,-114,-6,-114),(74,-116,115,-86,111,-21),(108,33,107,70,76+dx,91),(50+dx,110+jaw,28+dx,113+jaw,dx,113+jaw),(-48+dx,115+jaw,-91,98,-103,56),(-112,21,-111,-38)]
 poly(face,skin,INK,4)
 with pos():
  path(face);c.clip()
  poly([(-129,-73),(-28,-140),(135,-63),(130,2),(98,-9),(75,-62),(53,-88,-6,-61,-18,-68),(-61,-64,-72,-96,-93,-38),(-101,51,-66,85,0,104),(26,111,74,88,107,56),(102,136),(-139,138)],shadow,None)
  oval(-72+dx,44,25,10,'#f2715066',None);oval(74+dx,44,25,10,'#f2715066',None)
 with pos(dx,0):
  b=blink(t+person*.143)
  for side in [-1,1]:
   x=43*side
   h=(54 if panic else 47)+(side*2 if smug else 0)
   with pos(x,-1+side*1):
    oval(0,0,42,h,WHITE,INK,2.8)
    with pos():
     ovalpath=0
     c.save();c.scale(42,h);c.arc(0,0,1,0,2*pi);c.restore();c.clip()
     xx=look[0]*22-side*10;yy=look[1]*22+3+(24 if bored else 0)
     dot(xx,yy,7.5 if panic else 10.4,INK);dot(xx+2,yy-3,2.6,WHITE)
     low=.715 if bored else .53 if smug and side<0 else .09
     u=-h+2*h*mix(low,1.08,b)
     poly([(-53,-68),(53,-68),(52,u+side*7),(-4,u-5,-50,u-side*7)],skin,INK,2.5)
     if b>.93:box(-45,-65,92,130,0,skin,None)
    if b>.93:line([(-40,0),(4,15,42,1)],INK,3)
    a=-h-10-5*sin(t*4+side)-11*(side==1 and (smug or panic))
    with pos(-3*side,a,side,(-15 if panic else 10 if bored else -4)*side,1):
     poly([(-35,5),(-24,-10,3,-21,31,-2),(36,3,30,8,25,5),(4,-2,-8,-4,-24,9),(-32,13,-38,10,-35,5)],hair,INK,2.6)
    if person==3:oval(0,4,43,45,None,'#39384b',5)
    for fx,fy in [(25,49),(18,54),(33,54)]:dot(fx*side,fy,1.46,'#a54e3c')
  if person==3:line([(-5,3),(5,3)],INK,5)
  # nose
  poly([(-4,25),(0,37,9,36),(14,43,-3,50,-9,41)],shadow,None)
  line([(-3,26),(-4,36,7,37),(12,40,2,44)],INK,1.95)
  mouth(0 if panic else 6,62,op,ro,wi,mood)
  if op<.43:line([(-1,89),(7,92,16,88)],'#a25438',2)
 # crown silhouette and curl
 if person==2:
  poly([(-115,-6),(-141,-56,-144,-105,-119,-121),(-99,-173,17,-182,93,-141),(133,-121,150,-34,111,0),(98,-53,74,-106),(19,-60,-75,-56,-94,-80)],hair,INK,4)
  with pos(-4,-113,1,-3):box(-113,-23,239,49,18,'#ff695a',INK,4);box(-85,9,232,23,12,'#ffc44d',INK,3);pad(17,-5,.51)
 elif person==3:
  poly([(-115,-4),(-120,-97,-92,-152,20,-133),(94,-132,142,-80,111,-1),(93,-21),(82,-89),(-83,-76),(-94,-4)],hair,INK,4)
 elif person==1:
  poly([(-113,-6),(-138,-112,-40,-153,40,-119),(119,-126,134,-40,109,0),(72,-36,54,-95),(11,-72,-58,-64,-81,-94),(-96,-23)],hair,INK,4)
  line([(-105,-35),(-119,-92,-30,-138,66,-109)],'#cd87eb',8)
 else:
  sway=3.4*sin(7*t)
  poly([(-110,0),(-135,-20,-144,-74,-119,-94),(-141,-98,-140,-123,-131,-132),(-110,-116,-109,-122,-99,-134),(-83,-163,-43,-168,-29,-151),(-10,-179,30,-177,43,-151),(68,-164,103,-148,101,-128),(139,-128,146,-74,126,-61),(130,-39,119,-13,107,-1),(104,-21,93,-54,86,-89),(56,-80,39,-81,19,-91),(1,-76,-32,-75,-53,-92),(-85,-73,-100,-77,-103,-33)],hair,INK,4)
  poly([(-114,-90),(-122,-128,-71,-155,-46,-144),(-61,-143,-72,-134,-75,-122),(-26,-154,8,-157,42,-139),(1,-144,-8,-128,-23,-120),(-17,-134,-38,-110,-54,-111),(-47,-117,-86,-108,-85,-120)],'#474055',None)
  line([(56,-137),(89,-147,90,-118)],'#514557',4)
  line([(-122,-41),(-133,-76,-106,-91)],'#52425a',4)
  with pos(24,-99,1,sway):
   poly([(-15,-6),(23,2,48,11,50,42),(73,30,72,-10,38,-22)],hair,None)
   line([(-16,-5),(22,3,41,17,49,44),(77,27,67,-13,39,-22)],INK,3.1)
  line([(-38,-155),(-36,-188,-5,-189,5,-173)],INK,4)
  line([(-42,-146),(-58,-177,-77,-172)],INK,4)
 if panic:
  with pos(94,33+8*sin(9*t),1,6):poly([(0,-17),(-3,-3,-18,12,-1,14),(13,15,9,0,0,-17)],'#91eef7',INK,2);dot(-3,6,2,WHITE)


def sleeve(start,bend,end,r=33):
 for color,w in [(INK,r+3),(GOLD,r),(HOOD,r-6)]:
  v=5 if color==HOOD else 0
  line([(start[0],start[1]-v),(bend[0],bend[1]-v),(end[0],end[1]-v)],color,w*2)
 with pos(*end,1,math.degrees(atan2(end[1]-bend[1],end[0]-bend[0]))):
  box(-22,-r+3,27,2*r-6,7,GOLD,INK,3)
  for y in range(13-r,r-4,10):line([(-17,y),(0,y)],'#bb5f23',1.7)
def hand(x,y,s,deg,gesture='point'):
 with pos(x,y,s,deg):
  if gesture=='point':
   poly([(-15,6),(-20,-11,-12,-28,0,-27),(15,-40,27,-40,34,-28),(59,-28,76,-37,77,-23),(80,-10,60,-12,33,-8),(44,-2,42,1,38,5),(45,11,40,16,36,19),(38,33,19,32,8,27),(-7,25,-14,16,-15,6)],LIGHT,INK,3)
   line([(38,5),(25,5)],INK,2);line([(36,18),(22,18)],INK,2)
   line([(-5,-15),(4,-31,25,-36,29,-28),(36,-20,24,-16,13,-13),(7,-7,10,-3)],INK,2.4)
   line([(1,17),(13,24,22,25)],SKIN,3)
  elif gesture=='palm':
   poly([(-16,4),(-17,-15,-5,-19,2,-30),(15,-55,29,-39,16,-22),(12,-15,19,-15,26,-21),(56,-43,68,-48,67,-32),(83,-40,80,-23,72,-16),(77,-5,64,3,60,7),(35,34,-15,33,-16,4)],LIGHT,INK,3.2)
   line([(67,-32),(37,-14)],INK,2);line([(72,-16),(44,-1)],INK,2);line([(2,-8),(20,-9,25,6)],SKIN,2.7)
  else:
   poly([(-11,20),(-25,-2,-10,-16,4,-18),(11,-39,40,-23,39,-16),(56,-24,70,-13,66,-4),(87,-1,70,27,58,14),(50,26,42,21,38,15),(30,27,20,19,17,14),(11,25,1,26,-11,20)],LIGHT,INK,3)
   for j in [20,40,60]:line([(j-2,15),(j-2,0,j+6,-3)],INK,2)
def torso(t):
 # collar, hood and shoulder seams
 poly([(-106,129),(-164,144,-172,242,-143,321),(-132,362),(-126,400),(133,400),(136,294),(166,272,157,147,91,123),(21,94,-40,100,-106,129)],HOOD,INK,4.2)
 poly([(-140,180),(-113,215,-108,303,-74,335),(-93,340,-111,313,-121,311),(-116,362,-75,392),(-126,390),(-141,263)],GOLD,None)
 poly([(121,220),(96,327,77,372),(105,357,122,320),(110,385),(132,391),(135,292)],GOLD,None)
 poly([(-122,161),(-179,74,-83,67,0,94),(100,56,168,104,113,157),(99,177,55,207,6,200),(-53,201,-97,180,-122,161)],GOLD,INK,3.2)
 poly([(-106,132),(-86,92,91,95,109,130),(76,163,-20,218,-106,132)],'#913d29',INK,3)
 box(-45,70,89,80,26,SKIN,INK,3)
 poly([(-122,122),(-99,94,-5,160,8,182),(71,133,93,108,123,120),(147,154,68,175,12,200),(-98,177,-134,156,-122,122)],HOOD,INK,3.5)
 line([(-109,132),(-75,120,-4,173)],BRIGHT,6)
 line([(14,180),(64,136,104,129)],BRIGHT,5)
 for i in [-1,1]:
  x=i*28;y=177+2*i;z=9*sin(6*t+i)
  dot(x,y,7,'#a85024',INK,1.8)
  for color,w in [(INK,7.5),('#fff1c9',4.8)]:line([(x,y),(x+z,y+34,x+z-i*8,y+62+i*10)],color,w)
  box(x+z-i*8-4,y+58+i*10,8,14,2,INK,None)
 with pos(84,227,.89,8):pad(0,0,1.06,'#f35442')
 line([(-90,354),(-66,339,-56,311),(-49,302,53,302,60,311),(68,349,92,357)],'#c67028',3)
def actor(t,x,y,s,angle=0,mood='happy',look=(0,0),pose='phone',talk=True,forced=None,turn=0):
 b=sin(t*4);w=sin(7*t);op=speech(t)[0] if talk else 0
 with pos(x,y+3*b,s):
  poly([(-115,358),(-143,904),(-19,904),(5,474),(18,904),(155,904),(120,358)],'#483965',INK,5)
  torso(t)
  box(-129,378,262,38,14,GOLD,INK,4)
  for j in range(18):line([(-116+j*14,386),(-116+j*14,407)],'#ca6727',2)
  if pose in ('idea','shrug'):
   sleeve((-128,202),(-179,290),(-208,154+w*10))
   hand(-211,145+w*10,1.05,-103 if pose=='idea' else -146+w*10,'point' if pose=='idea' else 'palm')
   sleeve((127,206),(171,285),(198,141-w*12))
   hand(201,129-w*12,1,-30+7*w,'palm')
  if pose=='type':
   for i in [-1,1]:
    with pos(0,0,i,0,1):
     k=sin(t*25+i*2.2)
     sleeve((130,196),(169,322),(86,301+8*k))
     with pos(79,299+8*k,-1,0,1):hand(0,0,1.07,k*9,'key')
  with pos(3*sin(t*2)+turn*9,-4*op+3*w,1,angle+sin(4*t)*2.2):
   head(t,mood,look,turn,talk,forced=forced)
# Episode 03 / design and staging in 540 x 960 logical pixels
NIGHT='#12172F';MID='#262952';ICE='#ececff';TANGERINE='#ff735d'
CREAM='#fff8e8';TEXT='#18182f';OCEAN='#196568';PEN='#403549'
PAL=['#4be6bd','#ffb550','#a896ff','#ff8275']
X=246
def trail(x1,y1,x2,y2,q,col=MINT,dashed=False,w=3):
 q=clamp(q)
 if q<=0:return
 with pos():
  if dashed:c.set_dash([4,7])
  line([(x1,y1),(mix(x1,x2,q),mix(y1,y2,q))],col,w)
def chalk(x,y,l,q,h=Y):
 if q<.01:return
 with pos(x-l/2,y):
  line([(0,0),(l*.46*q,-6*q,l*q,-3)],h,5)
  if q>.6:line([(l*.14,5),(l*(.14+.68*ramp(q,.6,1)),2)],h,2)
def ring(x,y,r,col,w=3):
 c.arc(x,y,max(.1,r),0,math.tau);paint(None,col,w)
def ui(txt,x,y,size,h=TEXT,maxw=450,weight='bold',angle=0):
 # Headline font and mixed-case supporting type
 label(txt,x,y,size,h,maxw,angle=angle,f=NUN if weight=='text' else FACE)
def tag(txt,x,y,w,h,fg=TEXT,sz=16):
 box(x-w/2,y-17,w,34,17,h,None)
 ui(txt,x,y,sz,fg,w-19)
def field(t,dark=True):
 if dark:
  wash(grad(0,960,'#111429','#242451','#181831'))
  glow(236,386,392,'#533ca9',.28)
  for i in range(-1,28):
   j=i*40+5*sin(.7*t)
   line([(j,0),(j,960)],'#B1bbed13',.84)
   line([(0,j),(540,j)],'#B1bbed13',.84)
  for i in range(36):
   x=(i*39.4+t*6)%556-8;y=(i*61.36+130-t*5)%963
   if 44<x<452 and 121<y<655:continue
   r=3+2*sin(t*2.6+i*4)
   if i%3==1:twinkle(x,y,r*2,'#fffce8b9')
   else:dot(x,y,r*.43,'#b2c0fc97')
 else:
  wash(grad(0,970,'#fff9ed','#fff6db','#ffedc0'))
  for j in range(-2,38):line([(0,j*29-10),(540,j*29-10)],'#40579615',1.1)
  line([(22,0),(22,961)],'#fa826455',1.6)
  for j in range(7):
   dot(11,92+j*137,5,'#e7c58f')
   dot(10,94+j*137,4,'#f6e3b8')
def mark(t,dark=True):
 col=ICE if dark else TEXT
 with pos(59,77,.55,-6):pad(0,0,1.15,TANGERINE)
 ui('PLAYROOM',130,78,15,col,119)
 box(193,68,1.5,19,0,'#a4a1b0',None)
 ui('BUILD DIARY',263,78,14,'#bbc6f1' if dark else '#75647a',120)
 ui('03 / 14',411,78,14,Y if dark else OCEAN,91)
 box(38,104,405,2.4,1,'#a3a1c04a',None)
 box(38,104,405*max(.004,t/duration),2.4,1,MINT if dark else '#f06b37',None)
def presenter(t,look=(-.5,-.72),mood='happy',s=.6,x=365,y=811,gesture=1,tilt=0):
 # Student anchored below diagrams. Use shoulder, elbow and wrist independently.
 beat=sin(4.38*t);p=speech(t)[0]
 with pos(x+4*beat,y-5*p+4*cos(t*3.5),s):
  torso(t)
  r=sin(5.4*t)*9+8*p
  for i in [-1,1]:
   z=1 if i<0 else 0
   g=gesture if i<0 else (0 if mood!='panic' else .8)
   elbow=(i*(154+g*46),260+18*g)
   wrist=(i*(116+123*g),240-(109-r)*g if g>.1 else 342+r)
   sleeve((i*116,200),elbow,wrist)
   if g>.4:
    hand(wrist[0],wrist[1]-9,1.18,(-130+r*.7 if i<0 else -30), 'point' if g>.85 else 'palm')
  with pos(4*sin(3*t),-p*5+4*beat,1,tilt+2.4*beat-3*look[0]):
   head(t,mood,look,turn=look[0]*.8)
def subtitles_at(t):
 for a,b,txt,words,i in subtitles:
  if not (a<=t<b or (t<.0171 and i==0 and a<.02)):continue
  active=max(0,sum(t>=z-.038 for z in words)-1)
  font();sz=33;c.set_font_size(sz)
  parts=txt.split()
  widths=[c.text_extents(q)[4] for q in parts]
  full=sum(widths)+9*(len(parts)-1)
  base=667
  with pos(242,base+4*(1-E(t,a,a+.1)),min(1,382/full)):
   box(-full/2-15,-27,full+30,58,15,'#101125f8',None)
   cur=-full/2
   for k,(w,wd) in enumerate(zip(parts,widths)):
    c.move_to(cur,11);c.text_path(w)
    fill(Y if k==active else WHITE);c.fill()
    cur+=9+wd
  return
def doodle(x,y,rotation,col,scale=1):
 with pos(x,y,scale,rotation):
  line([(-38,5),(4,-21,39,1)],col,3)
  line([(21,-12),(39,1),(22,10)],col,3.5)
def server(x,y,s,t,col=MINT,angle=0):
 with pos(x,y,s,angle):
  box(-54,-45,109,96,12,'#13132b',INK,4)
  for j in range(3):
   with pos(0,-33+j*31):
    box(-55,-15,110,31,7,'#68669D',INK,3)
    box(-53,-14,106,24,5,'#dedff5',None)
    line([(-44,-10),(41,-10)],WHITE,2)
    box(-44,-6,37,9,3,TEXT,None)
    for i in range(3):dot(12+i*13,-1,4,col if (j+i+int(t*4))%4 else '#918694',INK,1.2)
def person(t,i,x,y,k):
 with pos(x,y,k):
  head(t,'smug' if i==0 else 'panic' if i==1 else 'dry' if i==2 else 'happy',(.59*sin(4*t+i*1.6),.4*cos(3.8*t+i)),.33*sin(t*3+i),False,i,forced=(.18+.13*sin(5*t+i),.46 if i==2 else .09,.3))
def point_on_path(u,p0,ctl,p1):
 return tuple((1-u)**2*x+2*u*(1-u)*y+u**2*z for x,y,z in zip(p0,ctl,p1))
def linkwire(a,ctl,b,q,hue):
 f=clamp(q)
 if f<.004:return
 line([point_on_path(f*j/16,a,ctl,b) for j in range(17)],hue,3.6)

# Laptop episode. All positions below are in 540 x 960 layout units.
AZURE='#78bcff'; APRICOT='#ffad59'; LIME='#57e6be'; PEACH='#ff8269'; LILAC='#b8a0ff'
GROUP=[AZURE,APRICOT,LIME]
def stamp(x,y,txt,w,h=Y,size=26,deg=-3,k=1,fg=TEXT):
 if k<.002:return
 with pos(x,y,k,deg):
  badge(0,0,w,size*1.68,h,INK,11,5,3.1)
  ui(txt,0,0,size,fg,w-22)
def winkstar(x,y,t,r=12):
 twinkle(x,y,r*(.93+.23*sin(5.7*t)),PAPER)
def cake(t,x,y,scale=1,deg=0):
 with pos(x,y,scale,deg):
  oval(0,29,51,12,CREAM,INK,3)
  box(-40,-7,80,36,7,'#de7640',INK,3)
  box(-38,10,76,8,0,'#ffe7aa',None)
  box(-39,-3,78,7,1,'#f9bf69',None)
  poly([(-43,-10),(-43,-27,-33,-27),(-22,-26,-18,-33),(-5,-38,6,-31),(19,-35,25,-26),(42,-27,43,-13),(46,-2,39,0),(30,4,27,-6),(20,-12,18,-4),(20,12,8,13),(1,14,-1,4),(-1,-6,-8,-1),(-14,4,-21,-4),(-26,-8,-28,1),(-38,12,-43,-1),(-43,-10)],'#ff9ebe',INK,3)
  line([(-33,-17),(-15,-26,31,-18)],'#ffe2dc',4)
  for j in range(4):
   line([(-28+16*j,-13+2*sin(j)),(-24+16*j,-16+2*sin(j))],(Y,MINT,RED,CREAM)[j],3.5)
  box(-6,-54,12,30,4,CREAM,INK,2.5)
  for yy in [-44,-34]:line([(-4,yy),(4,yy-5)],RED,3.6)
  glow(0,-64,24,Y,.45)
  poly([(-7,-62),(-9,-69,1+3*sin(10*t),-82),(14,-62,6,-57),(0,-50,-7,-62)],Y,INK,2.4)
def mug(t,x,y,s=1,deg=0):
 with pos(x,y,s,deg):
  oval(1,33,51,9,PAPER,INK,3)
  oval(34,-1,15,19,None,INK,15);oval(34,-1,15,19,None,CREAM,9)
  poly([(-40,-22),(29,-22),(27,38,6,33),(-17,33),(-39,36,-40,-22)],APRICOT,INK,3)
  oval(-5,-22,35,10,CREAM,INK,3)
  oval(-5,-20,30,6,'#814135',None)
  line([(-32,-11),(-30,6)],'#ffdf95',4)
  dot(-16,3,3,INK);dot(6,3,3,INK);line([(-11,10),(-5,16,2,10)],INK,3)
  for j in range(2):
   a=sin(6*t+j)*8
   line([(-12+19*j,-35),(-10+19*j+a,-44,-12+19*j-a,-54,-9+19*j,-64)],'#fff6ebcc',4)
def tap(t,x,y,d,scale=.63):
 # Locate the index fingertip on the control, then lift and retract.
 k=1-E(abs(d),.055,.37)
 if k<.001:return
 with pos(x+140*(1-k),y+198*(1-k),scale*(1-.1*E(k,.63,1)),18*(1-k)):
  line([(105,94),(418,280)],INK,70);line([(105,94),(418,280)],HOOD,62)
  box(80,71,50,48,10,GOLD,INK,3)
  hand(78,63,1.35,-125,'point')
def mini(t,x,y,s,i,deg):
 if s<.01:return
 with pos(x,y,s,deg):
  badge(0,0,114,161,'#343252',INK,18,5,3)
  box(-50,-73,100,146,13,[AZURE,APRICOT,LIME,LILAC][i],INK,1.5)
  box(-15,-69,30,5,4,INK,None)
  person(t,i,0,-2,.293 if i!=1 else .263)
  ui('ABCD'[i],0,52,17,INK,47)
def packet(x,y,k=1,angle=0,h=Y):
 if k<.001:return
 with pos(x,y,k,angle):
  box(-19,-14,38,28,5,h,INK,2.4)
  line([(-17,11),(-2,-2),(18,11)],INK,1.6)
  poly([(-18,-12),(0,3),(18,-12)],CREAM,INK,1.6)
def cloud(x,y,k,t):
 with pos(x,y,k):
  glow(0,0,91,APRICOT,.21+.12*sin(7*t))
  poly([(-41,22),(-71,15,-62,-15,-42,-14),(-46,-46,-8,-57,9,-31),(30,-44,50,-26,46,-9),(70,-7,72,17,46,22),(-41,22)],APRICOT,INK,4)
  line([(-45,-6),(-37,-8,-36,-10,-35,-15),(-34,-32,-23,-34)],'#ffe1a5',4)
  label('</>',3,0,23,TEXT)
def network(t):
 wash(grad(0,960,'#041226','#102c4a','#091630'))
 pts=[(x*110+42*sin(i*17+t*.45),y*112+34*cos(i*5+t*.41)) for i,(x,y) in enumerate((x,y) for x in range(7) for y in range(10))]
 for i,a in enumerate(pts):
  for j in (i+1,i+10,i+11):
   if j<len(pts) and abs(pts[j][1]-a[1])<175:line([a,pts[j]],'#53beff29',1)
  dot(*a,2.6+sin(t+i),'#49d4ff74')
  if i%4==0:glow(*a,18,AZURE,.23)
 mark(t)

def pizza(x,y,s,t):
 with pos(x,y,s,8*sin(t)):
  dot(0,0,49,'#d77d35',INK,4);dot(0,0,41,'#ff6046');dot(0,0,38,Y)
  for i in range(7):
   xx,yy=pt(i*2.4,27 if i<5 else 13)
   dot(xx,yy,6.7,'#da4336',INK,1)
  line([(-38,30),(38,-30)],WHITE,3)

def laptop(t,closed,live):
 with pos(245,564):
  oval(0,9,185,18,'#020a1999',None)
  poly([(-145,-4),(145,-4),(176,12),(-176,12)],'#8798c2',INK,4)
  box(-176,10,352,13,6,'#c3d5f6',INK,3)
  box(-30,11,60,6,3,'#5a6484',None)
  h=159*(1-closed)+12
  box(-145,-h,290,h+7,9,'#92a9d1',INK,4)
  if h>25:
   with pos(0,-h/2,1,0,h/171):
    box(-136,-76,272,149,7,'#161934',None)
    logo(0,-17,92,-5+3*sin(t*4))
    ui('PLAYROOM',0,46,21,WHITE)
  dot(144,16,3,MINT if live else RED)

def phones(t,off=False,typing=-5,cover=False):
 for i in range(4):
  x=87+i*105
  q=6.35 if off else t
  y=318+7*sin(q*3+i*1.4)
  mini(q,x,y,.79 if not cover else .83,i,(i-1.5)*4)
  if off:
   box(x-43,y-62,86,126,12,'#131426bd',None)
   label('×',x,y,58,PEACH)
  elif typing>0:
   text='piza'[:min(4,int(typing*8)+1)]
   tag(text,x,y+44,75,WHITE,INK,17)
  else:dot(x+29,y-48,6,MINT,INK,2)

def arrowflow(t,x,y,end,h):
 q=E(t,0,.54)
 if q<=0:return
 v=mix(y,end,q)
 line([(x,y),(x,v)],h,3)
 poly([(x-6,v-8),(x,v+2),(x+6,v-8)],h,None)
 if q<1:
  glow(x,v,29,h,.82);dot(x,v,5,WHITE)
 else:
  yy=mix(y,end,t*1.32%1)
  glow(x,yy,18,h,.66);dot(x,yy,3,WHITE)

def intro(t,final=False,cover=False):
 closing=B[13] if final else B[2]+.04
 closed=E(t,closing-.37,closing)
 if not final:closed+=.34*E(t,.25,1.27)*(1-E(t,2.78,3.45))
 off=not final and t>=closing
 if cover or t<A[1]:
  label('LAPTOP SHUT.',243,153,40,WHITE,427,INK,5)
  label('GAME OVER?',243,205,49,Y,430,INK,6,angle=-2)
 elif final:
  label('STILL PLAYING!',245,183,41,MINT,435,INK,5)
 else:
  label('IF I HOSTED IT HERE…',245,182,33,WHITE,440)
 phones(t,off,cover=cover)
 laptop(t,closed,not off)
 if A[2]-.1<t<A[4] or final:
  x=mix(-75,98,E(t,A[2]-.1,A[2]+.35)) if not final else 98
  dot(x,524,55,PAPER,INK,4);pizza(x,524,.91,t)
  for j in range(3):
   u=(t*.97+.33*j)%1
   dot(x+11*sin(7*u+j),477-u*63,2+5*u,'#fff2d264')
  if not final and t<B[2]+.12:stamp(146,445,'DINNER!',188,Y,29,-8)
 if off:stamp(249,468,'OFFLINE',225,PEACH,36,5,bounce(t-closing))
 if cover:stamp(240,652,'WHY CLOUDFLARE?',340,MINT,25,-3)

def hosting(t):
 q=t-A[4]
 label('WHY CLOUDFLARE?',245,171,37,WHITE,434)
 laptop(t,1,True)
 for i in range(3):
  u=(q*.66+i/3)%1
  dot(245+23*sin(u*pi*2),540-210*u,3+6*u,APRICOT)
 cloud(245,326,bounce(q,.55,.05)*1.62,t)
 tag('Cloudflare',245,412,178,APRICOT,INK,21)
 if t>A[5]:stamp(244,498,'Managed hosting',274,MINT,23,-3,bounce(t-A[5]))

def duplicate(t):
 q=t-A[6]
 label('REMEMBER THIS?',245,172,39,Y,430)
 cake(t,244,291,1.15,4*sin(q*3))
 stamp(244,377,'CAKE42',206,AZURE,31,-4)
 if q>.39:
  stamp(244,mix(542,432,pop((q-.39)/.55)),'CAKE42',206,APRICOT,31,4)
 if q>.84:stamp(319,481,'409 · TAKEN',169,PEACH,19,-6,bounce(q-.84))
 if t>A[7]:
  for i,(txt,col) in enumerate([('Open game',MINT),('Create room',APRICOT)]):
   stamp(137+i*216,553,txt,199,col,22,0,bounce(t-A[7]-i*.12))

def diagram(t):
 label('TWO TAPS',244,153,39,WHITE)
 label('TWO DIFFERENT PATHS',244,195,26,Y)
 for i,(x,col,title) in enumerate([(138,MINT,'Open game'),(353,APRICOT,'Create room')]):
  on=t>=A[8+i*2]-.05
  box(x-101,235,202,365,22,'#10253ff5',col if on else '#3c536c',2.5)
  tag(title,x,264,181,col if on else '#62738d',INK,18)
  if not on:continue
  q=t-A[9+i*2]
  arrowflow(q+.43,x,286,330,col)
  if q>-.07:
   if not i:packet(x,365,.88,0,MINT)
   else:cloud(x,363,.66,t)
   ui('Hub Worker' if i else 'Game files',x,412,19,WHITE,183)
  arrowflow(q-.73,x,432,470,col)
  if q>1.14:
   if not i:
    box(x-55,480,110,70,7,'#d8ebff',INK,2)
    line([(x-55,492),(x+55,492)],INK,2)
    for j in range(3):dot(x-48+8*j,486,2.3,PEACH)
    pizza(x,519,.51,t)
    ui('Browser',x,574,20,MINT)
   else:
    ui('Fake Expert',x,494,21,APRICOT)
    ui('Worker',x,519,19,WHITE)
    retry=t>A[12]+.78
    tag('MUGS37' if retry else 'CAKE42',x,563,145,MINT if retry else PEACH,INK,20)
    if retry:winkstar(x+77,545,t,11)
 for i in [0,1]:tap(t,146+215*i,263,t-A[8+2*i]-.21,.47)

def typo(t):
 q=t-A[15]
 label('WHO SENT THAT?',244,178,37,Y,438)
 phones(t,typing=q-1.16)
 box(58,432,371,81,21,PAPER,INK,4)
 txt='piza'[:max(0,min(4,int((q-.6)*7)))]
 ui(txt+'|',245,473,41,INK)
 if q>1.25:chalk(245,501,105,E(q,1.25,1.53),RED)
 ui('@playroom.gamingworld',244,570,23,MINT,423)
 if q>1.87:stamp(377,473,'Z',58,APRICOT,32,8,bounce(q-1.87))

def render(t=0,w=1080,cover=False):
 if cover:t=.48
 s=surface(w,round(w*16/9));c.scale(w/540,w/540)
 network(t)
 scenes=[(0,intro),(4,hosting),(6,duplicate),(8,diagram),(13,lambda t:intro(t,True)),(15,typo)]
 idx,fn=next((idx,fn) for idx,fn in reversed(scenes) if t>=A[idx]-.053 or not idx)
 with pos(0,0 if not idx else 28*(1-E(t,A[idx]-.053,A[idx]+.21))):
  if cover:intro(t,cover=True)
  else:fn(t)
 mood='panic' if t<3 or A[2]<t<A[3] or t>A[15]+1 else 'dry' if A[3]<t<A[4] else 'happy'
 presenter(t,(-.78 if t<A[10] else -.22,-.71),mood,.67 if cover else .59,358,803,.84+.16*sin(t*3),4*sin(t*2.2))
 if not cover:subtitles_at(t)
 return s
