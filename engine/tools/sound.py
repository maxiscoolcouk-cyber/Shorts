# Sound made in code: no licences to clear, no revenue split. Build a Mix, put() sounds at times, then finish().
import numpy as np, soundfile as sf, scipy.signal as ss, subprocess
SR=48000; rng=np.random.default_rng(11)
tt=lambda d:np.arange(int(d*SR))/SR
noise=lambda d:rng.standard_normal(int(d*SR))
def bp(x,lo,hi,o=2): return ss.sosfilt(ss.butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return ss.sosfilt(ss.butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return ss.sosfilt(ss.butter(o,f,'high',fs=SR,output='sos'),x)
def clank(f=420,d=.5,b=1.):  # struck metal
    t=tt(d); x=sum(a*np.sin(2*np.pi*f*r*t+p)*np.exp(-t/(d*k)) for r,a,k,p in[(1,.8,.30,0),(2.32,.7,.22,1),(3.87,.55,.16,2),(5.71,.4,.11,.5),(8.13,.3,.07,1.3)]); return (x*.35+hp(noise(d),2500)*np.exp(-t/.012)*.5*b)*np.minimum(1,t/.001)
def twang(f0,d,drop=.55):    # snapped cable
    t=tt(d); f=f0*(1-drop*(1-np.exp(-t*3.2))); ph=2*np.pi*np.cumsum(f)/SR; x=sum(np.sin(ph*k*(1+.0009*k*k))*np.exp(-t*(1.8+.9*k))/k**.7 for k in range(1,12)); return x*.3*np.minimum(1,t/.002)
def boom(f=58,d=1.1): t=tt(d); return np.sin(2*np.pi*(f*t+f*.55*(1-np.exp(-t*11))/11*2.2))*np.exp(-t/(d*.32))+lp(noise(d),240)*np.exp(-t/.07)*.9
def whoosh(d,lo=250,hi=2600,peak=.5):
    t=tt(d); x=noise(d); f,ti,Z=ss.stft(x,SR,nperseg=1024); c=lo+(hi-lo)*np.exp(-((ti/d-peak)/.28)**2); Z*=np.exp(-((f[:,None]-c[None])/(c[None]*.55))**2); _,y=ss.istft(Z,SR); y=y[:len(t)]; y=np.pad(y,(0,len(t)-len(y))); y*=np.exp(-((t/d-peak)/.26)**2); return y/np.abs(y).max()
def servo(d,f=150): t=tt(d); v=np.sin(np.pi*np.clip(t/d,0,1))**.5; ph=2*np.pi*np.cumsum(f*(1+.7*np.sin(np.pi*t/d)))/SR; return (ss.sawtooth(ph)*.25+bp(noise(d),900,2600)*.18)*v
def pulse(f=46,d=.34): q=tt(d); return np.sin(2*np.pi*f*q+3*np.exp(-q*40))*np.exp(-q/.10)
def pad(fs,d,a=.4): q=tt(d); y=sum(np.sin(2*np.pi*f*q+i)+.4*np.sin(2*np.pi*f*2.003*q+i*2) for i,f in enumerate(fs)); return y/len(fs)*np.minimum(1,q/a)*np.minimum(1,(d-q)/.5)
def screech(d,f0=2350):      # steel dragging to a stop
    q=tt(d); u=q/d; f=f0*(1-.42*u)*(1+.012*np.sin(2*np.pi*31*q)+.16*lp(rng.standard_normal(len(q)),60)); ph=2*np.pi*np.cumsum(f)/SR; x=(np.sin(ph)*.5+np.sin(ph*1.51)*.3+np.sin(ph*2.02)*.2)*.45+bp(noise(d),1400,5200)*.40; return x*np.minimum(1,q/.04)*(1-u*.45)*np.minimum(1,(d-q)/.06)
def drone(end): t=tt(end+1); b=lp(np.cumsum(noise(end+1))*.004,110); b-=lp(b,18); b/=np.abs(b).max(); return b*.5+.35*(.35*np.sin(2*np.pi*50*t)+.2*np.sin(2*np.pi*100*t+.6)+.08*np.sin(2*np.pi*150*t))
class Mix:
    def __init__(s,end): s.N=int(end*SR); s.L=np.zeros(s.N+2*SR); s.R=s.L.copy(); s.V=s.L.copy()
    def put(s,x,t,g=1.,pan=0.):
        i=int(max(0,t)*SR); n=min(len(x),len(s.L)-i)
        if n>0: s.L[i:i+n]+=x[:n]*g*np.cos((pan+1)*np.pi/4)*1.414; s.R[i:i+n]+=x[:n]*g*np.sin((pan+1)*np.pi/4)*1.414
    def voice(s,starts):      # starts = {line id: seconds}; light warmth, clarity and even loudness, nothing that sounds processed
        for k,t in starts.items():
            a,sr=sf.read(f'vo_{k}.wav'); a=hp(ss.resample_poly(a,SR,sr),75); a=a+.16*bp(a,140,300,1)+.14*bp(a,3000,7000,1); e=np.sqrt(ss.sosfiltfilt(ss.butter(1,9,'low',fs=SR,output='sos'),a**2).clip(1e-9)); r=np.sqrt(np.mean(a[e>.15*e.max()]**2)); a=a/r*np.where(e/r>.8,(e/r/.8)**-.45,1.)*.125; i=int(t*SR); s.V[i:i+len(a)]+=a[:len(s.V)-i]
    def finish(s,out='mix_n.wav'):  # effects dip under the voice, then loudness goes to -14 LUFS
        e=np.sqrt(ss.sosfiltfilt(ss.butter(1,5,'low',fs=SR,output='sos'),s.V**2).clip(0)); d=1-.55*np.clip(e/.05,0,1); o=np.stack([s.L*d+s.V,s.R*d+s.V],1)[:s.N]; f=int(.012*SR); o[:f]*=np.linspace(0,1,f)[:,None]; o[-f:]*=np.linspace(1,0,f)[:,None]; o=np.tanh(o*.95)/.95; sf.write('mix.wav',o/max(1,np.abs(o).max()/.98),SR,subtype='PCM_24'); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','mix.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=9','-ar',str(SR),out],check=True)
