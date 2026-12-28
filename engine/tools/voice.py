# Reads script.json: {"voice": "af_heart", "speed": 1.04, "lines": [["L1", "text"], ...]}
# Lines are read together in takes of a few sentences, because this voice goes flat on very short lines.
# A third item on a line, such as ["L7", "You're falling.", "new take"], starts a fresh take there (use it after a big silence).
# Each take is then cut back into lines, checked with a speech recogniser, and saved as vo_L1.wav ... and vo.json
import json,os,re,difflib,numpy as np,soundfile as sf,sherpa_onnx
from kokoro_onnx import Kokoro
M=os.environ.get('SHORTS_MODELS',os.path.expanduser('~/shorts-models')); d=f'{M}/asr'; norm=lambda w:re.sub(r"[^a-z0-9']","",w.lower())
r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=d+'/encoder.int8.onnx',decoder=d+'/decoder.int8.onnx',joiner=d+'/joiner.int8.onnx',tokens=d+'/tokens.txt',num_threads=2,model_type='nemo_transducer')
def hear(a,sr): # -> [[word, seconds], ...]
    s=r.create_stream(); s.accept_waveform(sr,np.concatenate([np.zeros(int(.3*sr)),a,np.zeros(int(.4*sr))]).astype('float32')); r.decode_stream(s); W=[]
    for k,t in zip(s.result.tokens,s.result.timestamps):
        if k[0] in ' ▁' or not W: W.append([k.strip(' ▁'),max(0,t-.3)])
        else: W[-1][0]+=k
    return W
def align(txt,heard,dur): # time of every written word: matches are anchors, the rest are spread between them by length
    n=len(txt); A=[None]*n+[dur]
    for m in difflib.SequenceMatcher(None,[norm(x) for x in txt],[norm(w) for w,_ in heard],autojunk=False).get_matching_blocks():
        for i in range(m.size): A[m.a+i]=heard[m.b+i][1]
    A[0]=A[0] if A[0] is not None else 0.; pos=[0]
    for x in txt: pos.append(pos[-1]+len(x)+1)
    k=[i for i in range(n+1) if A[i] is not None]
    for p,q in zip(k,k[1:]):
        for i in range(p+1,q): A[i]=A[p]+(A[q]-A[p])*(pos[i]-pos[p])/(pos[q]-pos[p])
    return A
if __name__=='__main__':
    S=json.load(open('script.json')); v=S.get('voice','af_heart'); sp=S.get('speed',1.04); k=Kokoro(f'{M}/kokoro-v1.0.onnx',f'{M}/voices-v1.0.bin'); takes=[[]]
    for l in S['lines']:
        if takes[-1] and (len(l)>2 or sum(len(x[1]) for x in takes[-1])+len(l[1])>230): takes.append([])
        takes[-1].append(l)
    out={}
    for T in takes:
        a,sr=k.create(' '.join(x[1] for x in T),voice=v,speed=sp,lang='en-gb' if v[0]=='b' else 'en-us'); W=hear(a,sr); txt=[w for x in T for w in x[1].split()]; A=align(txt,W,len(a)/sr); h=int(.01*sr); e=np.array([np.sqrt((a[i:i+h]**2).mean()) for i in range(0,len(a)-h,h)]); cut=[0]; n=0
        for x in T[:-1]: # cut in the quietest gap just before the next line starts
            n+=len(x[1].split()); hi=min(len(e)-1,int((A[n]+.18)*100)); lo=max(int(cut[-1]/h)+8,int((A[n-1]+.05)*100)); q=e[lo:hi]<.012; w=int((A[n]-.1)*100); best=(0,w+int(np.argmin(e[w:w+20]))); i=0
            while i<len(q):
                j=i
                while j<len(q) and q[j]: j+=1
                if j-i>best[0]: best=(j-i,lo+(i+j)//2)
                i=j+1
            cut.append(best[1]*h)
        cut.append(len(a)); n=0
        for i,x in enumerate(T):
            p=a[cut[i]:cut[i+1]]; on=np.where(np.abs(p)>.01)[0]; s0=max(0,on[0]-int(.03*sr)); s1=min(len(p),on[-1]+int(.09*sr)); p=p[s0:s1].copy(); f=int(.008*sr); p[:f]*=np.linspace(0,1,f); p[-f:]*=np.linspace(1,0,f); sf.write(f'vo_{x[0]}.wav',p,sr); m=len(x[1].split()); t0=(cut[i]+s0)/sr
            ws=[[w,round(min(max(0,t-t0),len(p)/sr),2)] for w,t in zip(x[1].split(),A[n:n+m])]; ws[0][1]=0.; got=' '.join(w for w,_ in hear(p,sr)); out[x[0]]=dict(text=x[1],dur=round(len(p)/sr,3),heard=got,words=ws); n+=m
            print(x[0],out[x[0]]['dur'],'s |',x[1],'| heard:',got)
    json.dump(out,open('vo.json','w'),indent=1); print('total speech',round(sum(x['dur'] for x in out.values()),2),'s in',len(takes),'takes')
