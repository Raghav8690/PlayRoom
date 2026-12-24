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
DARK='#211829';HAIR='#292433';SKIN='#ffe9c4';LIGHT='#f5ac6c';SHADE='#b8583e';HOOD='#ffc441';GOLD='#e78529';BRIGHT='#ffe083';TEAL='#22c5b1';DEEP='#493153'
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
def blink(t):
 return max([0]+[1-E(abs(t-q),.008,.082) for q in [1.02,2.22,3.82,5.66,7.78,9.1,15.68,16.93,18.33,19.57,21.04,22.82,27.41,29.22,30.55,32.6,34.57,36.11]])
# ---------- stick character (Reel 04 redesign) ----------
# A stick man: round head, expressive face, cool spiky hair. The torso is a
# fancy hoodie (hood lining, zipper with teeth, swinging drawstrings, chest
# controller patch, star embroidery, kangaroo pocket, ribbed hem); arms are
# sleeved at the upper arm then thin stick forearms; legs are stick lines in
# fancy sneakers. Hair, drawstrings and the earbud cord lag behind head motion.
def stick_mouth(x,y,op,ro,wi,mood):
 with pos(x,y):
  w=(16+5*wi+7*op)*(1-.45*ro)
  if op<.09:
   if mood=='dry':line([(-w,-1),(w*.4,1),(w,0)],INK,3.2)
   elif mood=='panic':line([(-w*.8,2),(0,-2),(w*.8,2)],INK,3.2)
   elif mood=='smug':line([(-w*.7,-2),(w,-4)],INK,3.4)
   else:line([(-w,-2),(1,2,w,3)],INK,3.2)
   return
  h=3+op*17
  oval(0,0,w*.62,h,'#5a2438',INK,2.6)
  oval(-w*.18,h*.34,w*.34,max(2,h*.3),'#ff7977',None)
  if wi>.5:poly([(-w*.55,-h*.75),(2,-h*.6,w*.55,-h*.8),(w*.45,-h*.08),(-w*.45,-h*.05)],WHITE,INK,1.6)
def stick_hair(t,variant):
 sway=2.2*sin(7*t+variant*1.7)
 with pos(0,-6,1,sway):
  hair=[('#292433',INK),('#3a2b4d',INK),('#171a2e',INK),('#503048',INK)][variant]
  if variant==0:
   poly([(-58,-8),(-62,-34),(-44,-30),(-48,-58),(-26,-40),(-20,-70),(0,-44),(10,-76),(24,-48),(46,-66),(48,-40),(62,-48),(58,-12),(42,-28),(26,-20),(8,-27),(-12,-19),(-30,-26),(-46,-18)],hair[0],hair[1],4.5)
   poly([(-10,-40),(8,-78),(28,-48),(12,-30)],TEAL,INK,3)
   line([(-40,-34),(-24,-48)],'#6b5a83',3.5)
  elif variant==1:
   poly([(-58,-6),(-56,-38),(-28,-60),(22,-62),(54,-42),(58,-8),(38,-26),(12,-30),(-16,-27),(-40,-24)],hair[0],hair[1],4.5)
   dot(38,-62,17,hair[0],INK,4)
   line([(30,-66),(46,-58)],'#6b5a83',3)
  elif variant==2:
   for i in range(9):
    dx=-52+i*13;dot(dx,-34-10*sin(i*1.2),15,hair[0],INK,3.2)
   poly([(-58,-18),(-56,-44),(40,-50),(58,-20),(38,-28),(-30,-26)],hair[0],hair[1],4)
  else:
   poly([(-56,-10),(-44,-52),(-28,-30),(-16,-74),(0,-38),(14,-80),(26,-40),(44,-64),(50,-32),(58,-44),(56,-8),(36,-26),(-32,-24)],hair[0],hair[1],4.5)
   line([(-34,-40),(-20,-58)],'#8a5f83',3.5)
def stick_head(t,mood='happy',look=(0,0),talk=True,forced=None,variant=0):
 panic=mood=='panic';dry=mood=='dry';smug=mood=='smug'
 op,ro,wi=forced if forced is not None else speech(t) if talk else (0,0,0)
 sacc=.06*sin(11*t+variant*2)*(0 if panic else 1)
 lx=look[0]+sacc;ly=look[1]
 with pos(0,0):
  for side in [-1,1]:dot(56*side,6,10,SKIN,INK,3.5)
  if variant==0:
   dot(-56,4,7,TEAL,INK,2.4);dot(-57,3,2.6,'#0d6b66',None)
  oval(0,0,57,59,'#fff3d8',INK,5)
  stick_hair(t,variant)
  b=blink(t+variant*.143)
  for side in [-1,1]:
   x=21*side
   eh=15*(1-.88*b)+(3 if panic else 0)
   oval(x,-4,12.5,max(2.5,eh),WHITE,INK,3)
   with pos():
    c.save();c.translate(x,-4);c.scale(12.5,max(2.5,eh));c.arc(0,0,1,0,2*pi);c.restore();c.clip()
    px=lx*6-side*1.5;py=ly*6+1+(5 if dry else 0)
    dot(x+px,-4+py,4.6 if panic else 5.6,INK)
    dot(x+px+1.6,-4+py-1.8,1.6,WHITE)
   if b>.9:line([(x-9,-3),(x+9,-2)],INK,3)
   bx=x-2*side
   lift=-14 if panic else -6 if dry and side>0 else 2 if dry else -9
   if smug and side<0:line([(bx-10,-24),(bx+8,-19)],INK,4.5)
   elif smug:line([(bx-8,-20),(bx+10,-25)],INK,4.5)
   else:
    pts=[(bx-10,-20+lift*.3),(bx,-24+lift),(bx+10,-20+lift*.3)]
    line(pts,INK,4.5)
  line([(1,8),(-3,17),(3,21)],INK,2.6)
  oval(-36,16,9,5.5,'#ff9d9d66',None);oval(36,16,9,5.5,'#ff9d9d66',None)
  stick_mouth(0,32,op,ro,wi,mood)
  if panic:
   with pos(46,-26+5*sin(9*t),1,8):poly([(0,-13),(-3,-2,-13,9,-1,11),(10,11,7,0,0,-13)],'#7fe7f2',INK,2)
def hoodie_torso(t):
 # neck
 line([(0,48),(0,72)],INK,15);line([(0,50),(0,72)],SKIN,9)
 # hood bunched behind the neck, teal lining showing
 poly([(-64,52),(-78,84),(-52,108),(-30,84),(-18,102),(0,88),(18,102),(32,84),(54,108),(78,84),(64,52),(30,40),(-30,40)],'#e78529',INK,4.5)
 poly([(-46,62),(-52,86),(-28,96),(-14,76),(2,92),(16,76),(30,96),(52,86),(46,62),(18,52),(-18,52)],TEAL,INK,3.5)
 # body: mustard with gold shade left, warm highlight right
 poly([(-82,74),(-76,150),(-70,232),(70,232),(76,150),(82,74),(44,60),(0,78),(-44,60)],HOOD,INK,5)
 poly([(-82,74),(-76,150),(-70,232),(-34,232),(-40,120),(-46,68)],GOLD,None)
 poly([(52,66),(76,150),(70,232),(44,232),(48,116)],'#ffd964',None)
 # zipper: placket, teeth, swinging pull
 line([(0,78),(0,214)],INK,3)
 for yy in range(84,212,11):line([(-5,yy),(5,yy)],'#cfd4e8',2.2)
 with pos(3*sin(5.4*t+1),126,1,10*sin(5.4*t)):
  box(-4,-3,8,17,3,TEAL,INK,2.2);dot(0,0,2.2,WHITE)
 # drawstrings with lagged follow-through and aglets
 for i,sd in enumerate([-1,1]):
  sw=7*sin(6*t+i*1.9+sd)
  ex=sd*17+sw;ey=132+3*sin(6*t+i)
  line([(sd*15,84),(sd*13+sw*.4,106),(ex,ey)],INK,7)
  line([(sd*15,84),(sd*13+sw*.4,106),(ex,ey)],'#fff6da',4)
  box(ex-3.5,ey-2,7,15,3,INK,None)
 # chest patch + star embroidery
 with pos(-44,120,.62,8):pad(0,0,1,RED)
 shine(46,116,13,Y,12)
 # kangaroo pocket with diagonal openings and stitching
 poly([(-50,182),(50,182),(58,228),(-58,228)],'#f0a62e',INK,3.5)
 line([(-50,182),(-30,202)],INK,3.5);line([(50,182),(30,202)],INK,3.5)
 for xx in range(-44,48,11):line([(xx,188),(xx+4,194)],'#b96a1e',1.8)
 # ribbed hem
 box(-70,226,140,13,5,'#e78529',INK,3)
 for xx in range(-62,66,10):line([(xx,229),(xx,236)],'#b96a1e',1.6)
def stick_arm(t,sh,el,ha,point=False):
 line([sh,el],INK,31);line([sh,el],HOOD,23)
 line([(sh[0]*.7+el[0]*.3,sh[1]*.7+el[1]*.3),(el[0]*.55+ha[0]*.45,el[1]*.55+ha[1]*.45)],'#ffd964',7)
 cuff=(mix(el[0],ha[0],.72),mix(el[1],ha[1],.72))
 line([el,cuff],INK,24);line([el,cuff],HOOD,17)
 line([(mix(el[0],ha[0],.6),mix(el[1],ha[1],.6)),cuff],TEAL,18)
 line([el,ha],INK,13);line([el,ha],SKIN,7)
 ang=atan2(ha[1]-el[1],ha[0]-el[0])
 with pos(ha[0],ha[1],1,math.degrees(ang)):
  poly([(-2,0),(16,-10),(16,11)],SKIN,INK,3.2)
  for k in [-1,0,1]:line([(12,k*6),(24,k*8)],INK,3.4)
  if point:line([(12,0),(30,0)],INK,3.6)
def stick_legs(t,tap=False):
 poly([(-56,234),(56,234),(52,262),(-52,262)],DEEP,INK,4)
 tapk=5*sin(13*t) if tap else 0
 for sd in [-1,1]:
  hip=(sd*27,258);knee=(sd*42,332);ank=(sd*38,404+(tapk if sd>0 else 0)+2*sin(3*t+sd))
  line([hip,knee,ank],INK,15);line([hip,knee,ank],'#3a3050',7)
  with pos(ank[0]+sd*6,ank[1]+6,1,sd*8+(tapk*.7 if sd>0 else 0),1):
   if sd<0:c.scale(-1,1)
   poly([(-12,-8),(20,-10),(34,-2),(32,10),(-14,10)],TEAL,INK,3.5)
   poly([(-14,6),(32,6),(32,11),(-14,11)],WHITE,INK,3)
   for j in range(3):line([(2+j*8,-6),(6+j*8,1)],WHITE,2.4)
def presenter_stick(t,look=(-.5,-.6),mood='happy',s=.58,x=408,y=652,gesture=1,tilt=0,tap=False):
 op=speech(t)[0]
 bob=3*sin(4.2*t)-4*op;sw=2.5*sin(2.3*t)
 with pos(x+sw,y+bob,s):
  oval(0,432,98,13,'#04060f55',None)
  stick_legs(t,tap)
  wv=4*sin(6.2*t)
  if gesture==2: # shrug: both palms up
   stick_arm(t,(-76,86),(-122,138),(-146,102+wv*.5))
   stick_arm(t,(76,86),(122,138),(146,104-wv*.5))
  elif gesture==3: # panic: hands up by the head
   stick_arm(t,(-76,86),(-118,60),(-96,16+wv*.4))
   stick_arm(t,(76,86),(118,60),(98,14-wv*.4))
  elif gesture==1: # left arm points up-left at the diagram, right arm relaxed
   stick_arm(t,(76,86),(124,140),(112,206-2*sin(3*t)))
   stick_arm(t,(-76,86),(-138,40),(-196,-110+wv),point=True)
  else:
   stick_arm(t,(-76,86),(-112,150),(-104,214))
   stick_arm(t,(76,86),(112,150),(104,214))
  hoodie_torso(t)
  with pos(2*sin(3*t),-2*op,1,tilt+3*look[0]+2*sin(4*t)):
   stick_head(t,mood,look,True)
# ---------- shared UI ----------
AZURE='#78bcff'; APRICOT='#ffad59'; LIME='#57e6be'; PEACH='#ff8269'; LILAC='#b8a0ff'
TIER=[AZURE,APRICOT,LIME,LILAC]
TIERN=['BLUE','ORANGE','TEAL','PURPLE']
LIGHT='#18182f';TEXT='#18182f';ICE='#ececff';OCEAN='#196568';PEN='#403549';CREAM='#fff8e8'
def ui(txt,x,y,size,h=TEXT,maxw=450,weight='bold',angle=0):
 label(txt,x,y,size,h,maxw,angle=angle,f=NUN if weight=='text' else FACE)
def tag(txt,x,y,w,h,fg=TEXT,sz=16):
 box(x-w/2,y-17,w,34,17,h,None)
 ui(txt,x,y,sz,fg,w-19)
def stamp(x,y,txt,w,h=Y,size=26,deg=-3,k=1,fg=TEXT):
 if k<.002:return
 with pos(x,y,k,deg):
  badge(0,0,w,size*1.68,h,INK,11,5,3.1)
  ui(txt,0,0,size,fg,w-22)
def ring_arc(x,y,r,a0,a1,col,w=5):
 c.arc(x,y,max(.1,r),rad(a0),rad(a1));paint(None,col,w)
def network(t):
 wash(grad(0,960,'#041226','#102c4a','#091630'))
 pts=[(x*110+42*sin(i*17+t*.45),y*112+34*cos(i*5+t*.41)) for i,(x,y) in enumerate((x,y) for x in range(7) for y in range(10))]
 for i,a in enumerate(pts):
  for j in (i+1,i+10,i+11):
   if j<len(pts) and abs(pts[j][1]-a[1])<175:line([a,pts[j]],'#53beff29',1)
  dot(*a,2.6+sin(t+i),'#49d4ff74')
  if i%4==0:glow(*a,18,AZURE,.23)
 # faint drifting letters in the deep background
 for i in range(14):
  lx=(i*173+t*9)%560-10;ly=(i*271-t*14)%980-10
  label('piza'[i%4],lx,ly,30,'#9db8ff17')
 mark(t)
def mark(t):
 with pos(59,77,.55,-6):pad(0,0,1.15,'#ff735d')
 ui('PLAYROOM',130,78,15,ICE,119)
 box(193,68,1.5,19,0,'#a4a1b0',None)
 ui('BUILD DIARY',263,78,14,'#bbc6f1',120)
 ui('04 / 14',411,78,14,Y,91)
 box(38,104,405,2.4,1,'#a3a1c04a',None)
 box(38,104,405*max(.004,t/duration),2.4,1,MINT,None)
def subtitles_at(t):
 for a,b,txt,words,i in subtitles:
  if not (a<=t<b or (t<.0171 and i==0 and a<.02)):continue
  active=max(0,sum(t>=z-.038 for z in words)-1)
  font();sz=33;c.set_font_size(sz)
  parts=txt.split()
  widths=[c.text_extents(q)[4] for q in parts]
  full=sum(widths)+9*(len(parts)-1)
  with pos(242,671+4*(1-E(t,a,a+.1)),min(1,382/full)):
   box(-full/2-15,-27,full+30,58,15,'#101125f8',None)
   cur=-full/2
   for k,(w,wd) in enumerate(zip(parts,widths)):
    c.move_to(cur,11);c.text_path(w)
    fill(Y if k==active else WHITE);c.fill()
    cur+=9+wd
  return
def title(txt,x,y,size,h=WHITE,maxw=460,angle=0):
 label(txt,x,y,size,h,maxw,INK,5,angle=angle)
def packet(x,y,k=1,angle=0,h=Y,txt=None):
 if k<.001:return
 with pos(x,y,k,angle):
  glow(0,0,34,h,.5)
  box(-24,-17,48,34,6,h,INK,3)
  poly([(-24,-17),(0,3),(24,-17)],CREAM,INK,2.4)
  if txt:
   box(-30,20,60,24,12,WHITE,INK,2.4)
   ui(txt,0,32,14,INK,54)
def bell(t,x,y,s,rang=0):
 shake=14*sin(38*t)*math.exp(-2.2*rang) if rang>0 else 0
 with pos(x,y,s,shake):
  poly([(-20,14),(-16,-8,0,-20),(16,-8,20,14),(14,18,0,20),(-14,18,-20,14)],Y,INK,3.4)
  dot(0,24,6,RED,INK,2.4);line([(0,-20),(0,-27)],INK,3.4)
 if rang>0:
  ph=(rang*1.4)%1
  for j in range(2):
   rr=26+44*ph+16*j
   ring_arc(x,y,s*rr,-70,-10,'#ffd94d99',3)
def check_badge(x,y,s):
 if s<.01:return
 with pos(x,y,s):
  burst(0,0,26,19,10,MINT,INK,5)
  line([(-10,1),(-3,9),(12,-8)],INK,5)
def mini_person(t,i):
 mood=['smug','panic','dry','happy'][i]
 with pos(0,-18):
  poly([(-32,26),(-27,66),(27,66),(32,26),(15,14),(-15,14)],HOOD,INK,3.4)
  line([(0,22),(0,60)],INK,2.4)
  poly([(-19,8),(19,8),(24,28),(-24,28)],TEAL,INK,3)
  with pos(0,-20,.62,3*sin(3*t+i)):
   stick_head(t,mood,(.45*sin(4*t+i*1.7),.35*cos(3.6*t+i)),False,forced=(.16+.12*sin(5*t+i),.4 if i==2 else .08,.3),variant=i)
def mini_phone(t,i,x,y,s,txt=None,seen_k=1,deg=0):
 if s<.01:return
 with pos(x,y,s,deg):
  box(-57-4,-82+6,114,168,18,INK,INK,3)
  box(-57,-82,114,168,18,'#343252',INK,3)
  box(-50,-73,100,146,13,TIER[i],INK,1.5)
  box(-15,-69,30,5,4,INK,None)
  with pos():
   clip(-49,-69,98,133,10)
   mini_person(t,i)
  ui(TIERN[i],0,58,14,INK,92)
  if txt:tag(txt,0,86,78,WHITE,INK,15)
  check_badge(52,-66,seen_k)
def keyboard(x,y,w,hot=None,miss=None,t=0):
 rows=['qwertyuiop','asdfghjkl','zxcvbnm']
 kw=w/10
 for r,row in enumerate(rows):
  n=len(row);off=(10-n)*kw/2
  for j,ch in enumerate(row):
   cx=x+off+j*kw+kw/2;cy=y+r*34
   hotk=hot==ch;missk=miss==ch
   col=TEAL if hotk else PEACH if missk else '#efe6cf'
   lift=3*sin(8*t+j) if missk else 0
   box(cx-kw/2+2,cy-15+lift,kw-4,30,7,col,INK,2.2)
   ui(ch.upper(),cx,cy+lift,15,INK,kw-6)
def big_phone(t,x,y,w,txt,hot=None,miss=None,underline=False,scale_txt=1):
 h=w*1.86
 with pos(x,y):
  box(-w/2+7,-h/2+9,w,h,26,INK,INK,3)
  box(-w/2,-h/2,w,h,26,'#1d1a38',INK,4)
  box(-w/2+11,-h/2+11,w-22,h-22,18,'#fff6da',INK,2)
  with pos():
   clip(-w/2+11,-h/2+11,w-22,h-22,18)
   wash(grad(-h/2,-h/2+90,'#483965','#6a4a86'))
   for j in range(3):dot(-w/2+38+j*16,-h/2+26,3,PEACH if j==0 else APRICOT if j==1 else MINT)
   ui('FAKE EXPERT',-8,-h/2+27,17,WHITE,w*.56)
   with pos(0,0):pad(w/2-26,-h/2+26,.45,RED)
   # clue box
   cw=w-56;cy=-h/2+118
   box(-cw/2,cy-44,cw,88,16,WHITE,INK,3.4)
   ui('YOUR CLUE',0,cy-24,13,OCEAN,cw-20,weight='text')
   with pos(0,0,scale_txt):
    ui(txt if txt else ' ',0,cy+14,46,INK,cw-56)
   if t%1<.62:
    font();c.set_font_size(46);tw=c.text_extents(txt or ' ')[4]*min(1,(cw-56)/max(1,c.text_extents(txt or ' ')[4]))
    box(tw/2+9,cy-2,4,42,2,PEACH,None)
   if underline and txt=='piza':
    pts=[(-72+u*144,cy+38+3*sin((u*9+t*2))) for u in [i/16 for i in range(17)]]
    line(pts,RED,4)
   keyboard(-(w-40)/2+4,h/2-118,w-48,hot,miss,t)
 return h
def server_box(x,y,w,h,title_txt,t):
 with pos(x,y):
  glow(0,0,max(w,h)*.72,AZURE,.20+.07*sin(6*t))
  box(-w/2+6,-h/2+8,w,h,18,INK,INK,3)
  box(-w/2,-h/2,w,h,18,'#151233',INK,4)
  for j in range(3):
   yy=-h/2+34+j*(h-58)/3
   box(-w/2+14,yy-h*.13,w-28,h*.24,8,'#dedff5',INK,2.6)
   box(-w/2+22,yy-7,34,14,4,TEXT,None)
   for i in range(3):dot(w/2-52+i*16,yy,5,MINT if (j+i+int(t*4))%4 else '#918694',INK,1.4)
  ui(title_txt,0,h/2+22,17,WHITE,w-6)
def fly_dot(x1,y1,x2,y2,u,col=MINT,r=7,arc=70):
 mt=mix
 x=(1-u)*(1-u)*x1+2*u*(1-u)*mix(x1,x2,.5)+u*u*x2
 y=(1-u)*(1-u)*y1+2*u*(1-u)*mix(y1,y2,.5)-arc*4*u*(1-u)+u*u*y2
 glow(x,y,r*3.4,col,.85);dot(x,y,r,col,INK,2)
 return x,y
def typed_text(t,times,word='piza'):
 n=sum(1 for z in times if t>=z)
 txt=word[:n]
 last=times[n-1] if n else 0
 k=1+.22*math.exp(-4*(t-last)) if n and t<last+0.5 else 1
 return txt,k,(word[n-1] if n else None)
# ---------- scenes ----------
def hook(t,cover=False):
 if cover:
  title('ONE TYPO.',245,150,46,Y)
  title('FOUR SCREENS.',245,202,46,WHITE)
 else:
  title('ONE TYPO. FOUR SCREENS.',245,168,37,WHITE,maxw=470)
 for i in range(4):
  x=78+i*118
  n=max(0,min(4,int((t-A[0]-.55-i*.22)/.30)+1)) if t>A[0]+.55+i*.22 else 0
  txt='piza'[:n] if n else None
  popk=bounce(t-(A[0]+.55+i*.22+n*.30)) if n else 0
  mini_phone(t,i,x,372+6*sin(t*3+i),.98,txt,seen_k=popk if cover or t>A[0]+1 else 0,deg=(i-1.5)*3)
 if t>A[0]+1.15 or cover:
  stamp(398,528,'Z?',84,APRICOT,34,9,bounce(t-A[0]-1.15))
def typing(t):
 if t<A[3]:title('I TYPE…',245,168,42,WHITE)
 else:title('BEFORE I ADD THE Z…',245,168,34,Y,maxw=470)
 lt=[A[1]+.50,A[1]+1.05,A[2]+.12,A[2]+.62]
 txt,k,hot=typed_text(t,lt)
 miss='z' if t>=A[2]+.55 else None
 if miss and hot=='a':hot=None
 big_phone(t,172,420,246,txt,hot=hot,miss=miss,underline=(t>=A[3]),scale_txt=k)
 if t>=A[2]+.7:
  stamp(165,628,'no Z yet',168,PEACH,21,-5,bounce(t-A[2]-.7))
 for i in range(3):
  seen=A[3]+.12+.30*i
  popk=bounce(t-seen) if t>=seen else 0
  mini_phone(t,i+1,425,258+i*120,.70,txt='piza' if t>=seen else None,seen_k=popk,deg=(i-1)*4-2)
  if t>=seen:
   lx=425-44;ly=258+i*120
   for j in range(2):dot(lx-8+18*j,ly-56-4*j,3,MINT)
 if t>A[4]+1.25:stamp(255,250,'AN AUDIENCE!',300,Y,30,-3,bounce(t-A[4]-1.25))
def websocket(t):
 title('AN OPEN CALL',245,164,44,WHITE)
 y=392
 mini_phone(t,0,88,y,.92,txt='piza',seen_k=0)
 server_box(262,y,150,176,'GAME ROOM',t)
 mini_phone(t,1,415,y-104,.66,seen_k=0)
 mini_phone(t,2,465,y,.66,seen_k=0)
 mini_phone(t,3,415,y+104,.66,seen_k=0)
 ui('3 FRIENDS’ PHONES',440,212,15,AZURE,170)
 for (x1,x2) in [(140,188),(336,382)]:
  line([(x1,y),(x2,y)],MINT,4)
  for ph,col in [(0,MINT),(.5,APRICOT)]:
   u=(t*.6+ph)%1
   fly_dot(x1,y,x2,y,u,col,6,arc=6)
   v=1-u
   fly_dot(x2,y+14,x1,y+14,v,col,6,arc=6)
 # call waves alternating at both ends of the first link
 side=0 if sin(t*4.4)>0 else 1
 for j,(cx,col) in enumerate([(124,MINT),(300,APRICOT)]):
  if (j==0 and side==0) or (j==1 and side==1):
   for r in [24,40,56]:ring_arc(cx,y-118+ (0 if j==0 else 6),r,-200,-125,col,5)
 ui('MY BROWSER',88,y+118,16,MINT,140)
 ui('WORKER',262,y+128,16,APRICOT,140)
 tag('open both ways',198,600,230,WHITE,INK,19)
 dot(106,600,6,MINT,INK,2)
 if t>A[6]+.15:stamp(228,548,'EITHER SIDE CAN TALK',340,Y,20,-2,bounce(t-A[6]-.15))
def chatty(t):
 q=t-A[7]
 title('ONE MESSAGE PER LETTER?',245,170,34,WHITE,maxw=470)
 for i,ch in enumerate('piza'):
  x=86+i*118;y=380+16*sin(i*2)+6*sin(9*t+i)
  k=bounce(q-i*.14)
  with pos(x,y,k,6*sin(9*t+i*1.4)):
   packet(0,0,1.25,0,Y if i<3 else PEACH,txt=ch.upper())
  if q>.55+i*.18:
   with pos(x,y,bounce(q-.55-i*.18),0):
    line([(-34,-30),(34,30)],RED,11);line([(34,-30),(-34,30)],RED,11)
 if q>1.15:stamp(245,520,'TOO CHATTY',320,PEACH,36,-4,bounce(q-1.15))
 tag('4 sends for 4 letters',245,585,300,WHITE,INK,18)
def timer_scene(t):
 title('320 MILLISECONDS',245,164,36,Y,maxw=480)
 tP=A[8]+1.15
 lt=[tP,A[9]+1.55,A[10]+.12,A[10]+.42]
 txt,k,hot=typed_text(t,lt)
 frac=clamp((t-tP)/max(.1,A[11]-tP))
 # draft card
 x,y,w,h=228,360,356,200
 box(x-w/2+6,y-h/2+8,w,h,22,INK,INK,3)
 box(x-w/2,y-h/2,w,h,22,'#fff6da',INK,4)
 with pos(0,0):pad(x-w/2+32,y-h/2+30,.55,RED)
 ui('DRAFT · ONLY ON MY PHONE',x+14,y-h/2+30,15,OCEAN,w-104)
 # lock
 with pos(x+w/2-30,y-h/2+30):
  box(-13,-4,26,22,5,DEEP,INK,2.6);ring_arc(0,-8,11,180,360,DEEP,5);dot(0,7,3.4,Y)
 with pos(x,y+2,k):
  ui(txt if txt else ' ',0,2,56,INK,290)
 if t%1<.62 and txt:
  font();c.set_font_size(56);tw0=c.text_extents(txt)[4];tw=tw0*min(1,290/max(1,tw0))
  box(x+tw/2+10,y-14,5,52,2,PEACH,None)
  if txt=='piza':line([(x-tw/2,y+36),(x-tw*.15,y+32+2*sin(9*t)),(x+tw*.2,y+36),(x+tw/2,y+32)],RED,4)
 for i in range(4):
  vx=x-132+i*88
  on=t>=lt[i]
  col=MINT if on else '#cbbf9e'
  with pos(vx,y+72,bounce(t-lt[i]) if on else .7):
   box(-38,-17,76,34,17,col,INK,2.6)
   ui(f'v{i+1}',0,0,17,INK,60)
 tag('not sent yet',x,y+138,190,'#efe3c2' if frac<1 else MINT,INK,17)
 # timer ring beside the card, bell above it
 tx,ty,tr=468,360,47
 ring_arc(tx,ty,tr,0,360,'#7d8dbb55',12)
 ring_arc(tx,ty,tr,-90,-90+360*frac,APRICOT if frac<1 else MINT,12)
 ui(f'{int(frac*320)}',tx,ty-5,23,WHITE,84)
 ui('ms',tx,ty+20,13,Y,50)
 if t>=tP:tag('timer started',122,224,196,APRICOT,INK,16)
 bell(t,468,262,.95,rang=max(0,t-(A[11]-.12)) if frac>=.99 else 0)
 # timeline 0 -> 320ms
 lx1,lx2,ly=70,355,552
 line([(lx1,ly),(lx2,ly)],'#8caaff',4)
 for j in range(5):
  xx=mix(lx1,lx2,j/4);line([(xx,ly-8),(xx,ly+8)],WHITE,3)
  ui(str(j*80),xx,ly+26,13,WHITE,44)
 dot(mix(lx1,lx2,frac),ly,9,Y,INK,2.4)
 ui('groups quick edits into one draft',215,530,16,'#bbc6f1',390,weight='text')
def send_scene(t):
 q=t-A[11]
 title('WHEN IT RINGS…',245,168,40,WHITE)
 bell(t,72,262,1.2,rang=q+.05)
 # source draft (left) -> game room (right)
 box(52,352,190,120,18,'#fff6da',INK,4)
 ui('MY PHONE',147,322,15,OCEAN,170)
 ui('piza',147,378,44,INK,150)
 ui('latest draft',147,424,16,INK,170,weight='text')
 server_box(402,380,196,190,'GAME ROOM',t)
 u=E(q,.15,1.25)
 x,y=fly_dot(247,392,310,392,u,APRICOT,8)
 settle=E(t,A[11]+1.25,A[11]+1.6)
 packet(mix(x,348,settle),y,.95*(1-.45*settle),20*sin(u*pi)*(1-u),APRICOT,txt='piza' if settle<.5 else None)
 if u>=1:
  box(402-88,338,176,60,14,WHITE,INK,3)
  ui('piza',390,362,24,INK,90)
  check_badge(452,360,.75)
  ui('v4 · latest',402,386,15,INK,150)
  for i in range(3):
   with pos(402-56+i*56,448,.8):
    box(-24,-14,48,28,14,'#5a5f86',INK,2.2)
    ui(f'v{i+1}',0,0,14,'#cfd2ea',42)
    line([(-22,10),(22,-10)],RED,3)
 if t>A[11]+1.5:tag('one version at 320 ms',185,586,320,WHITE,INK,18)
def broadcast(t):
 q=t-A[12]
 title('ONE UPDATE, EVERYONE',245,164,34,WHITE,maxw=470)
 server_box(245,292,210,150,'GAME ROOM',t)
 box(245-92,262,184,42,14,WHITE,INK,3)
 ui('piza · latest',245,283,21,INK,170)
 for i in range(4):
  x=78+i*118;y=472
  arr=A[12]+.42+i*.30
  u=E(t,arr-.34,arr)
  if u>0:
   fly_dot(245,368,x,y-84,u,TIER[i],6,arc=26)
   line([(245,368),(x,y-84)],TIER[i]+'55',2.5)
  popk=bounce(t-arr) if t>=arr else .25*(1-u)
  mini_phone(t,i,x,y,.86,txt='piza' if t>=arr else None,seen_k=popk if t>=arr else 0,deg=(i-1.5)*3)
 if t>A[12]+1.45:stamp(225,602,'1 MESSAGE, 4 PHONES',320,MINT,23,-2,bounce(t-A[12]-1.45))
def punchline(t):
 title('FEWER MESSAGES.',245,168,42,MINT)
 big_phone(t,190,452,232,'piza',underline=True)
 stamp(252,272,'STILL CAN’T SPELL',360,Y,30,-3,bounce(t-A[13]-.95))
 for i in range(3):
  x=378+i*58;y=292+22*sin(t*3+i)
  with pos(x,y,.8,10*sin(5*t+i)):
   packet(0,0,1,0,'#8d93ad',txt='piza'[i])
   line([(-26,-24),(26,24)],RED,8)
def question(t):
 title('YOUR CALL',245,168,44,Y)
 x,y,w,h=245,395,420,310
 box(x-w/2+7,y-h/2+9,w,h,26,INK,INK,3)
 box(x-w/2,y-h/2,w,h,26,'#fff6da',INK,4)
 ui('HOW SOON WOULD YOU',x,y-88,31,INK,w-40)
 ui('SHOW MY MISTAKE?',x,y-48,31,INK,w-40)
 opts=[('0 ms · instantly',TEAL,'zap'),('320 ms · grouped',APRICOT,'timer'),('wait for the Z',PEACH,'zzz')]
 for i,(txt,col,ic) in enumerate(opts):
  yy=y+8+i*60
  k=bounce(t-A[14]-.25-i*.22)
  with pos(x,yy,k):
   box(-168,-24,336,48,24,col,INK,3.2)
   ui(txt,16,0,20,INK,290)
   if ic=='zap':poly([(-140,-14),(-124,-2),(-134,-1),(-122,14),(-146,3),(-136,2)],INK,None)
   elif ic=='timer':ring_arc(-134,0,13,-90,200,INK,4);line([(-134,0),(-126,-8)],INK,3.4)
   else:ui('Zz',-134,0,19,INK,44)
 tag('@playroom.gamingworld',165,568,300,MINT,INK,19)
 for i,(xx,yy) in enumerate([(58,238),(482,238),(58,566),(482,566)]):
  twinkle(xx+8*sin(5*t+i),yy+6*sin(4*t+i),11+3*sin(6*t+i),'#ffe083bb')
def render(t=0,w=1080,cover=False):
 if cover:t=.48
 s=surface(w,round(w*16/9));c.scale(w/540,w/540)
 network(t)
 scenes=[(0,hook),(1,typing),(5,websocket),(7,chatty),(8,timer_scene),(11,send_scene),(12,broadcast),(13,punchline),(14,question)]
 starts=[A[i] for i,_ in scenes]
 if cover:
  fn=hook
 else:
  idx=max([0]+[i for i,st in enumerate(starts) if t>=st-.05])
  fn=scenes[idx][1]
 with pos(0,0 if cover or idx==0 else 26*(1-E(t,starts[idx]-.05,starts[idx]+.22))):
  if cover:hook(t,True)
  else:fn(t)
 # presenter performance
 if cover:
  presenter_stick(t,(-.55,-.7),'panic',.60,392,640,1,5)
 elif t<A[1]:presenter_stick(t,(-.6,-.7),'panic',.59,418,622,1,3)
 elif t<A[3]:presenter_stick(t,(-.85,-.25),'panic',.59,418,622,1,3)
 elif t<A[5]:presenter_stick(t,(-.7,-.1),'smug',.59,418,622,1,4)
 elif t<A[7]:presenter_stick(t,(-.25,-.4),'happy',.59,418,622,1,2)
 elif t<A[8]:presenter_stick(t,(-.2,-.3),'smug',.59,418,622,1,2)
 elif t<A[11]:presenter_stick(t,(-.3,-.55),'happy',.59,418,622,1,2,tap=True)
 elif t<A[13]:presenter_stick(t,(-.3,-.45),'happy',.59,418,622,1,2)
 elif t<A[14]:presenter_stick(t,(0,.05),'dry',.62,405,614,2,0)
 else:presenter_stick(t,(-.4,-.4),'happy',.59,418,622,1,2)
 if not cover:subtitles_at(t)
 return s
