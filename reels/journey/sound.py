import numpy as np,json,math,wave
from pathlib import Path
Path('delivery').mkdir(exist_ok=True)
R=48000
from dialogue import lines
phrases=[l[1] for l in lines]
gaps=[l[3] for l in lines]
start=[];ends=[];syll=[];speech=[];subs=[];t=.065
for i,txt in enumerate(phrases):
    with wave.open(f'takes/{i:02d}.wav') as f: x=np.frombuffer(f.readframes(f.getnframes()),'<i2')/32768
    rate=lines[i][4]
    y=np.interp(np.arange(0,len(x),rate/2),np.arange(len(x)),x)
    y=y-np.mean(y); y=y+.14*(y-np.roll(y,2))
    y=np.tanh(y*.169/np.sqrt(np.mean(y*y)))
    y[:240]*=np.linspace(0,1,240);y[-240:]*=np.linspace(1,0,240)
    start.append(t);speech.append(y);end=t+len(y)/R;ends.append(end)
    words=[t]
    for ch,a,b in json.load(open(f'takes/{i:02d}.json')):
        syll.append([ch,t+a/rate,t+b/rate])
        if ch==' ':words.append(t+b/rate)

    assert len(words)==len(txt.replace('|',' ').split()),(txt,words)
    n=0
    for phrase in txt.split('|'):
        size=len(phrase.split())
        z=words[n+size] if n+size<len(words) else end+min(gaps[i]-.008,.22)
        subs.append([words[n]-.048,z-.048,phrase,words[n:n+size],i]);n+=size
    t=end+gaps[i]
length=math.ceil(t*60)/60
print('length', length,'takes',[(round(a,2),round(b,2)) for a,b in zip(start,ends)])
json.dump([start,ends,syll,subs,length],open('times.json','w'),ensure_ascii=False)
def stamp(s):
 a,b=divmod(round(1000*s),1000);return '00:%02d:%02d,%03d'%(a//60,a%60,b)
Path('delivery/03-laptop.srt').write_text(''.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}\n{s}\n\n' for i,(a,b,s,_,_) in enumerate(subs)))
N=round(length*R)
dry=np.zeros(N); score=np.zeros((N,2));fx=np.zeros_like(score)
for t,y in zip(start,speech):
 k=round(t*R);dry[k:k+len(y)]=y
rng=np.random.default_rng(330)
def add(pos,y,pan=0,m=False):
 a=round(pos*R)
 if a<0:y=y[-a:];a=0
 if a>N-1:return
 y=y[:N-a]; track=score if m else fx
 track[a:a+len(y),:]+=y[:,None]*np.array([1-pan,1+pan])
def tt(d):return np.arange(round(d*R))/R
def sin(p):return np.sin(p*(2*np.pi))
def note(time,n,d,amp,kind='bell',p=0,m=False):
 f=440*2**((n-69)/12);x=tt(d);k=x/d;phase=f*x
 if kind=='pluck':y=sin(phase+.085*sin(2*phase)*np.exp(-16*x))+.36*sin(2*phase+.015*sin(5*x))+.16*sin(3*phase)
 elif kind=='bass':y=sin(phase+.18*(1-np.exp(-58*x)))+.24*sin(2*phase)+.095*sin(3*phase)
 else:y=.75*sin(phase)+.17*sin(2*phase)+.12*sin(3.01*phase)+.19*sin(4.08*phase)*np.exp(-20*x)
 y*=np.exp(-k*(3.5 if kind!='bass' else 2.6))*np.minimum(1,x*340)*np.minimum(1,(1-k)*30)
 add(time,y*amp,p,m)
def swish(time,d=.23,amp=.06,p=0):
 x=tt(d);k=x/d;white=rng.normal(size=len(x))
 air=np.convolve(white,np.hanning(25)/4,'same')-np.convolve(white,np.hanning(100)/16,'same')
 add(time-.6*d,air*amp*np.sin(k*np.pi)**2,p)
def boing(time,freq=310,bend=440,d=.16,amp=.11,p=0):
 x=tt(d);k=x/d;ph=x*(freq+.5*k*bend)+.5*np.sin(39*x)*np.exp(-10*x)
 add(time,amp*(sin(ph)+.21*sin(2*ph))*np.sin(np.pi*k)**.7*np.exp(-1.8*k),p)
def knock(t,a=.11,m=False):
 x=tt(.16);add(t,a*(sin(x*62+1.65*(1-np.exp(-68*x)))*np.exp(-x*23)+rng.standard_normal(len(x))*np.exp(-220*x)*.18)*np.minimum(x*900,1),0,m)
def tick(t,a=.025,p=0,m=False):
 x=tt(.09);noise=rng.normal(size=len(x))
 add(t,a*(noise-np.roll(noise,1)*.76)*np.exp(-x*72)*np.minimum(x*800,1),p,m)
# A playful marimba figure answers the voice. Leave the group-project gag dry.
beat=60/117
progression=[(38,(57,61,64,66)),(35,(54,57,62,66)),(31,(55,59,62,66)),(33,(55,57,61,64))]
for entry,bars in [(0.054,3),(start[4],13)]:
 for b in range(bars):
  base=entry+4*b*beat
  root,chord=progression[b%4]
  def at(v):return base+v*beat
  for off in [0,1.7,2.58,3.55]:
   note(at(off),root+(12 if off==2.58 else 0),.57 if off==0 else .41,.075 if off<2 else .043,'bass',0,True)
   if off!=3.55:knock(at(off),.054,True)
  for off in (1.01,3.01):
   tick(at(off),.022,.09,True)
   note(at(off),48,.135,.029,'pluck',-.09,True)
  for off in [.55,1.55,2.55,3.55]:tick(at(off),.011,-.12,True)
  for off in (0,1.55,2.96):
   for n,pitch in enumerate(chord):note(at(off)+n*.009,pitch,.63 if off==0 else .36,.015 if not off else .012,'pluck',.095*(n-1.5),True)
  if b%4 in [0,2]:
   for off,n in [(1.02,2),(1.55,1),(2.06,0),(3.49,1)]:
    note(at(off),chord[n]+12,.37,.023,'bell',.18,True)
  if b%4==3:
   for off,n in [(1.1,76),(1.6,73),(2.3,69)]:note(at(off),n,.23,.021,'pluck',-.17,True)
def fade(a,b):
 i=round(R*a);j=round(R*b)
 score[i:j]*=np.linspace(1,0,j-i)[:,None]
fade(ends[2]-.24,ends[2])
score[round(R*ends[2]):round(R*start[4])]=0
for i in [4,6,8,13,15]:swish(start[i]-.05,.235,.035)
for i in range(4):
 boing(.015+.08*i,330+55*i,280,.15,.065)
for at in [ends[2]+.04,ends[13]]:
 knock(at,.24)
 tick(at,.14)
 note(at,50,.15,.055)
boing(start[3]+.03,380,-291,.34,.063)
for i in [4,14,12]:
 for j,n in enumerate([69,73,78]):note(start[i]+.25+j*.083,n,.51,.047,'bell',.05*(j-1))
for i in [6,7,8,10]:
 tick(start[i]+.2,.052)
 boing(start[i]+.2,380,340,.125,.064)
for i in [9,11]:
 for j in range(3):note(start[i]+.3+.75*j,62+4*j,.32,.047,'pluck')
for i in range(4):tick(start[15]+1.2+.12*i,.067)
score[-round(.32*R):]*=np.linspace(1,0,round(.32*R))[:,None]
z=dry[:,None]+score+fx
for delay,g in [(.029,.031),(.055,.019)]:
 d=round(delay*R);z[d:]+=dry[:-d,None]*g
out=np.tanh(1.3*z)*.932
with wave.open('audio.wav','w') as f:
 f.setparams((2,2,R,N,'NONE',''));f.writeframes((out*32767).astype('<i2').tobytes())

