# python3 check.py "Finished.mp4"  -> listens to the finished video, compares it with the script, and reports loudness and size
import sys,json,subprocess,re,numpy as np
from voice import hear,norm
f=sys.argv[1]; a=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar','24000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32); 
def quiet(i): w=a[i-48000:i+48000]; e=[float(np.abs(w[k:k+2400]).mean()) for k in range(0,len(w)-2400,1200)]; return i-48000+int(np.argmin(e))*1200+1200
cut=[0]  # listen in pieces of about 30 seconds, cut where it is quietest, so long films fit in memory
while len(a)-cut[-1]>40*24000: cut.append(quiet(cut[-1]+30*24000))
got=' '.join(w for x,y in zip(cut,cut[1:]+[len(a)]) for w,_ in hear(a[x:y],24000))
want=' '.join(l[1] for l in json.load(open('script.json'))['lines'])
print('script:',want); print('heard: ',got); A=[norm(x) for x in want.split()]; B=set(norm(x) for x in got.split()); print('words not heard as written:',[x for x in A if x not in B])
e=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; print('loudness',re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1],'LUFS, peak',re.findall(r'Peak:\s+(-?[\d.]+) dBFS',e)[-1],'dBFS, clipped samples',int((np.abs(np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','s16le','-'],capture_output=True).stdout,np.int16).astype(int))>=32767).sum()))
print(subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_name,width,height,r_frame_rate,nb_frames,duration:format=duration,size','-of','compact',f],capture_output=True,text=True).stdout)
