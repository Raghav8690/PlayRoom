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
    # Gentle, natural voice treatment for Reel 04: remove DC, a little warmth
    # and presence, then peak-normalise with a soft ceiling. No hard saturation,
    # so the young voice stays like a person talking rather than a processed clip.
    y=y-np.mean(y)
    sm=(np.roll(y,1)+2*y+np.roll(y,-1))/4
    y=.84*y+.16*sm+.045*(y-np.roll(y,2))
    peak=np.max(np.abs(y)) or 1
    y*= .80/peak
    over=np.abs(y)>.72
    y[over]=np.sign(y[over])*(.72+.16*np.tanh((np.abs(y[over])-.72)/.16))
    y[:240]*=np.linspace(0,1,240);y[-240:]*=np.linspace(1,0,240)
    start.append(t);speech.append(y);end=t+len(y)/R;ends.append(end)
    words=[t]
    for ch,a,b in json.load(open(f'takes/{i:02d}.json')):
        syll.append([ch,t+a/rate,t+b/rate])
        if ch==' ':words.append(t+b/rate)
    # The narrator joins "out of" into one phonetic token.
    if i==10 and len(words)==5:
        words.insert(3,(words[2]+words[3])/2)
    assert len(words)==len(txt.replace('|',' ').split()),txt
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
Path('delivery/05-private-word.srt').write_text(''.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}\n{s}\n\n' for i,(a,b,s,_,_) in enumerate(subs)))
N=round(length*R)
dry=np.zeros(N); score=np.zeros((N,2));fx=np.zeros_like(score)
for t,y in zip(start,speech):
 k=round(t*R);dry[k:k+len(y)]=y
rng=np.random.default_rng(404)
def add(pos,y,pan=0,m=False):
 a=round(pos*R)
 if a<0:y=y[-a:];a=0
 if a>N-1:return
 y=y[:N-a]; track=score if m else fx
 track[a:a+len(y),:]+=y[:,None]*np.array([1-pan,1+pan])
def tt(d):return np.arange(round(d*R))/R
def sin(p):return np.sin(p*(2*np.pi))
def note(time,n,d,amp,kind='bell',p=0,m=False):
 f=440*2**((n-69)/12);x=tt(d);kk=x/d;phase=f*x
 if kind=='pluck':y=sin(phase+.085*sin(2*phase)*np.exp(-16*x))+.36*sin(2*phase+.015*sin(5*x))+.16*sin(3*phase)
 elif kind=='bass':y=sin(phase+.18*(1-np.exp(-58*x)))+.24*sin(2*phase)+.095*sin(3*phase)
 else:y=.75*sin(phase)+.17*sin(2*phase)+.12*sin(3.01*phase)+.19*sin(4.08*phase)*np.exp(-20*x)
 y*=np.exp(-kk*(3.5 if kind!='bass' else 2.6))*np.minimum(1,x*340)*np.minimum(1,(1-kk)*30)
 add(time,y*amp,p,m)
def swish(time,d=.23,amp=.06,p=0):
 x=tt(d);kk=x/d;white=rng.normal(size=len(x))
 air=np.convolve(white,np.hanning(25)/4,'same')-np.convolve(white,np.hanning(100)/16,'same')
 add(time-.6*d,air*amp*np.sin(kk*np.pi)**2,p)
def boing(time,freq=310,bend=440,d=.16,amp=.11,p=0):
 x=tt(d);kk=x/d;ph=x*(freq+.5*kk*bend)+.5*np.sin(39*x)*np.exp(-10*x)
 add(time,amp*(sin(ph)+.21*sin(2*ph))*np.sin(np.pi*kk)**.7*np.exp(-1.8*kk),p)
def knock(t,a=.11,m=False):
 x=tt(.16);add(t,a*(sin(x*62+1.65*(1-np.exp(-68*x)))*np.exp(-x*23)+rng.standard_normal(len(x))*np.exp(-220*x)*.18)*np.minimum(x*900,1),0,m)
def tick(t,a=.025,p=0,m=False):
 x=tt(.09);noise=rng.normal(size=len(x))
 add(t,a*(noise-np.roll(noise,1)*.76)*np.exp(-x*72)*np.minimum(x*800,1),p,m)
# Original light marimba bed for Reel 05, kept low under the narration.
beat=60/116
progression=[(38,(57,61,64,66)),(35,(54,57,62,66)),(31,(55,59,62,66)),(33,(55,57,61,64))]
for b in range(math.ceil(length/(4*beat))):
 base=4*b*beat;root,chord=progression[b%4]
 for off in (0,1.5,2.5,3.5):
  if base+off*beat>length:continue
  note(base+off*beat,root+(12 if off==2.5 else 0),.5,.055 if off<2 else .032,'bass',0,True)
  if off in (1.5,3.5):note(base+off*beat,chord[b%4],.32,.018,'pluck',.12,True)
  tick(base+off*beat,.012,-.1,True)
# Tiny UI-like accents, placed on transitions rather than every spoken word.
for i in (2,5,7,8,11):
 if i<len(start):swish(start[i]-.08,.24,.035)
for i,n in ((3,66),(4,70),(8,73),(9,76),(11,69)):
 if i<len(start):note(start[i]+.16,n,.28,.034,'bell',-.12 if i%2 else .12)
# Leave a small pocket for the last question and fade cleanly.
if len(ends):
 i=round(R*max(0,ends[-1]-.20));j=min(N,i+round(.18*R))
 if i<j:score[i:j]*=np.linspace(1,0,j-i)[:,None]
score[-round(.32*R):]*=np.linspace(1,0,round(.32*R))[:,None]
z=dry[:,None]+score+fx
for delay,g in [(.027,.020),(.052,.009)]:
 d=round(delay*R);z[d:]+=dry[:-d,None]*g
az=np.abs(z);out=np.where(az<=.82,z,np.sign(z)*(.82+.20*np.tanh((az-.82)/.20)))*.96
with wave.open('audio.wav','w') as f:
 f.setparams((2,2,R,N,'NONE',''));f.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes())
