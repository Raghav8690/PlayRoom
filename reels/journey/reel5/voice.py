import sys,os,json,numpy as np, wave
os.makedirs('takes',exist_ok=True)
import onnxruntime as rt
from kokoro_onnx import Kokoro
if not os.path.isfile('timed.onnx'):
    import onnx
    m=onnx.load("model.onnx")
    m.graph.output.append(onnx.helper.make_tensor_value_info("/encoder/Clip_output_0",onnx.TensorProto.FLOAT,None))
    onnx.save(m,'timed.onnx')
    del m
opts=rt.SessionOptions()
opts.intra_op_num_threads=3
opts.inter_op_num_threads=1
opts.log_severity_level=3
sess=rt.InferenceSession('timed.onnx',opts,providers=['CPUExecutionProvider'])
k=Kokoro.from_session(sess,'voices.bin')
v=k.get_voice_style
# Reel 04 voice change (requested): a young college man's voice instead of the
# Reel 01-03 blend. am_liam carries the energetic, lighter delivery, am_michael
# keeps sentences clear and natural, and hm_psi adds the Indian-English diction
# of the earlier episodes. All three are male Kokoro voices; no other character
# speaks, so the quoted lines and jokes stay in the same voice.
voice=.40*v('am_liam')+.35*v('am_michael')+.25*v('hm_psi')
from dialogue import lines
for i,(s,_,rate,_,_) in enumerate(lines):
    fn=f'takes/{i:02d}'
    if os.path.isfile(fn+'.wav'):continue
    ph=k.tokenizer.phonemize(s,'en-us')
    t=k.tokenizer.tokenize(ph)
    style=np.asarray(voice[len(t)],dtype=np.float32)
    x,d=sess.run(None,{"tokens":[[0,*t,0]],"style":style if style.ndim==2 else style[None,:],"speed":np.ones(1,dtype=np.float32)*rate})
    x=np.asarray(x).reshape(-1); d=np.asarray(d).reshape(-1)
    mask=np.where(abs(x)>.009)[0]
    a=max(0,int(mask[0])-800);b=min(len(x),int(mask[-1])+1000)
    print(i,ph,len(t),len(d),round(len(x)/24000,2),round((b-a)/24000,2),flush=True)
    assert len(ph)==len(d)-2,(len(ph),len(d))
    t0=np.cumsum(d)*len(x)/d.sum()
    json.dump([[p,float((t0[j]-a)/24000),float((t0[j+1]-a)/24000)] for j,p in enumerate(ph)],open(fn+'.json','w'),ensure_ascii=False)
    with wave.open(fn+'.wav','w') as f:
        f.setparams((1,2,24000,b-a,'NONE',''))
        f.writeframes((np.clip(x[a:b],-1,1)*32767).astype('<i2').tobytes())
