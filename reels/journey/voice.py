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
k=Kokoro.from_session(rt.InferenceSession('timed.onnx',opts,providers=['CPUExecutionProvider']),'voices.bin')
k.has_timings=True
v=k.get_voice_style
voice=.47*v('hm_omega')+.36*v('am_puck')+.17*v('bm_fable')
from dialogue import lines
for i,(s,_,rate,_,_) in enumerate(lines):
    fn=f'takes/{i:02d}'
    if os.path.isfile(fn+'.wav'):continue
    ph=k.tokenizer.phonemize(s,'en-us')
    if i==6:ph=ph.replace('dˈuːplᵻkˌeɪt','dˈuːplɪkət')
    t=k.tokenizer.tokenize(ph)
    x,d=k._infer(t,k._style_for(voice,len(t)),rate)
    mask=np.where(abs(x)>.009)[0]
    a=max(0,int(mask[0])-800);b=min(len(x),int(mask[-1])+1000)
    print(i,ph,len(t),len(d),d.sum(),len(x),round((b-a)/24000,2),flush=True)
    assert len(ph)==len(d)-2
    t0=np.cumsum(d)*len(x)/d.sum()
    json.dump([[p,float((t0[j]-a)/24000),float((t0[j+1]-a)/24000)] for j,p in enumerate(ph)],open(fn+'.json','w'),ensure_ascii=False)
    with wave.open(fn+'.wav','w') as f:
        f.setparams((1,2,24000,b-a,'NONE',''))
        f.writeframes((np.clip(x[a:b],-1,1)*32767).astype('<i2').tobytes())

