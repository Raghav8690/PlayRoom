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
    # espeak reads "WebSocket" as two words and "320" as three, but runs
    # "of an" together as one token; merge/split phoneme word starts back
    # into the displayed tokens "WebSocket" / "320" / "of" "an".
    for op,idx in {5:[('del',5)],8:[('del',9)],9:[('del',4)],6:[('split',1)]}.get(i,[]):
        if op=='del':del words[idx]
        else:words.insert(idx+1,(words[idx]+words[idx+1])/2)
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
Path('delivery/04-typing.srt').write_text(''.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}\n{s}\n\n' for i,(a,b,s,_,_) in enumerate(subs)))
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
# Playful marimba bed, ducked completely under the dry punchline (take 13).
beat=60/117
progression=[(38,(57,61,64,66)),(35,(54,57,62,66)),(31,(55,59,62,66)),(33,(55,57,61,64))]
for entry,bars in [(0.054,3),(start[5],26)]:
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
 if 0<i<j<=N:score[i:j]*=np.linspace(1,0,j-i)[:,None]
# Duck the music out before the punchline and keep it out under take 13.
fade(ends[12]-.18,ends[12])
i=round(R*ends[12]);j=round(R*(start[14]-.25))
if 0<=i<j<=N:score[i:j]=0
# Typing takes 1-2: soft key clicks, hurrying up.
for i in range(4):tick(start[1]+.38+.27*i,.05,.05*(i-1.5))
for i in range(3):tick(start[2]+.10+.24*i,.055,-.05*i)
# Take 3: three friends see it -- three little pops, left to right.
for i in range(3):
 note(start[3]+.12+.22*i,66+3*i,.30,.05,'pluck',-.25+.25*i)
 tick(start[3]+.12+.22*i,.05,-.2+.2*i)
# Take 4 joke: a small slide-whistle down on "audience".
boing(start[4]+.52,380,-300,.34,.06)
# Take 5-6: the open call -- connect swish, then pings travelling both ways.
swish(start[5]+.55,.28,.05)
for i in range(3):
 note(start[5]+.85+i*.16,69+4*i,.42,.045,'bell',-.18+.18*i)
for i in range(4):
 note(start[6]+.18+.30*i,64+5*(i%2),.28,.04,'pluck',-.3 if i%2==0 else .3)
 tick(start[6]+.18+.30*i,.04,-.3 if i%2==0 else .3)
# Take 7: one message per letter, rejected -- four fast pops, then a stamp.
for i in range(4):boing(start[7]+.06+.11*i,420-45*i,-160,.13,.07,-.2+.13*i)
knock(start[7]+.58,.20);tick(start[7]+.58,.12);note(start[7]+.58,50,.15,.05)
# Take 9: timer starts -- two ticks. Take 10: draft key clicks.
tick(start[9]+.18,.06);tick(start[9]+.38,.06)
for i in range(4):tick(start[10]+.08+.17*i,.05,.06*(i-1))
# Take 11: the timer rings and one envelope leaves.
for j,n in enumerate([74,78,83]):note(start[11]+.42+j*.07,n,.5,.05,'bell',-.08+.08*j)
swish(start[11]+.62,.3,.055)
# Take 12: broadcast -- four ascending pops, one per phone.
for i in range(4):note(start[12]+.38+.24*i,62+4*i,.34,.055,'pluck',-.22+.15*i)
# Take 13: nothing but a dry knock-synced pause is in the score (ducked above).
knock(start[13]+.04,.16)
# Take 14: question -- gentle swish and a closing chime.
swish(start[14]-.02,.26,.04)
for j,n in enumerate([69,73,76]):note(start[14]+.25+j*.09,n,.55,.045,'bell',.06*(j-1))
score[-round(.32*R):]*=np.linspace(1,0,round(.32*R))[:,None]
z=dry[:,None]+score+fx
for delay,g in [(.027,.020),(.052,.009)]:
 d=round(delay*R);z[d:]+=dry[:-d,None]*g
# Soft ceiling instead of the Reel 03 tanh squash, to keep the voice natural.
az=np.abs(z);out=np.where(az<=.82,z,np.sign(z)*(.82+.20*np.tanh((az-.82)/.20)))*.96
with wave.open('audio.wav','w') as f:
 f.setparams((2,2,R,N,'NONE',''));f.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes())
