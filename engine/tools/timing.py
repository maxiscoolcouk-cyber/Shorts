# Turns vo.json into tl.json and tl.js, so picture, captions and sound all follow the recorded voice.
#   t=Timeline(hot='died fan'); e=t.say('L1',.08); t.captions('L1','Both engines | just died'); t.save(end, cut=t.at('L1','died'))
#   t.auto('L1') writes the captions for you; t.save(end, format='wide') makes the film 1920x1080
# A caption can show something other than what is spoken: 'In 1983=3' stands for three spoken words.
import json,re,difflib
norm=lambda w:re.sub(r"[^a-z0-9']","",w.lower())
class Timeline:
    def __init__(s,hot=''):
        s.V=json.load(open('vo.json')); s.S={}; s.C=[]; s.hot={norm(h) for h in hot.split()}; s.W={k:s._align(v['text'].split(),v['words'],v['dur']) for k,v in s.V.items()}
    def _align(s,txt,heard,dur): # words the recogniser matched are anchors; the rest are spread between them by length
        n=len(txt); A=[None]*n+[dur]; a=[norm(x) for x in txt]; b=[norm(w) for w,_ in heard]
        for m in difflib.SequenceMatcher(None,a,b,autojunk=False).get_matching_blocks():
            for i in range(m.size): A[m.a+i]=heard[m.b+i][1]
        A[0]=A[0] if A[0] is not None else 0.; pos=[0]
        for x in txt: pos.append(pos[-1]+len(x)+1)
        k=[i for i in range(n+1) if A[i] is not None]
        for p,q in zip(k,k[1:]):
            for i in range(p+1,q): A[i]=A[p]+(A[q]-A[p])*(pos[i]-pos[p])/(pos[q]-pos[p])
        return [round(x,3) for x in A]
    def dur(s,l): return s.V[l]['dur']
    def say(s,l,t): s.S[l]=round(t,3); return t+s.dur(l)
    def at(s,l,word,n=0): return s.S[l]+s.W[l][[i for i,x in enumerate(s.V[l]['text'].split()) if norm(x)==norm(word)][n]]
    def captions(s,l,spec):
        i=0
        for c in spec.split('|'):
            c=c.strip(); k=len(c.split()); m=re.match(r'(.*)=(\d+)$',c)
            if m: c,k=m[1],int(m[2])
            s.C.append(dict(t0=round(s.S[l]+s.W[l][i],3),text=c,line=l)); i+=k
        n=len(s.V[l]['text'].split()); assert i==n,f'{l}: captions cover {i} of {n} spoken words'
    def auto(s,l,most=5): # captions for a whole line without writing them out: breaks at punctuation, or after a few words
        w=s.V[l]['text'].split(); cut=[[]]
        for x in w:
            cut[-1].append(x)
            if re.search(r'[.,?!:;]["\']?$',x) or len(cut[-1])==most: cut.append([])
        cut=[c for c in cut if c]
        for i in range(len(cut)-1,0,-1): # no single words left hanging
            if len(cut[i])==1 and len(cut[i-1])<=most and not re.search(r'[.?!]$',cut[i-1][-1]): cut[i-1]+=cut.pop(i)
        i=0
        for c in cut: s.C.append(dict(t0=round(s.S[l]+s.W[l][i],3),text=' '.join(c).rstrip('.,;:'),line=l)); i+=len(c)
    def save(s,end,**marks):
        end=round(end*30)/30; s.C.sort(key=lambda c:c['t0']); s.C[0]['t0']=0.
        for i,c in enumerate(s.C):
            stop=s.S[c['line']]+s.dur(c['line'])+.14; nx=s.C[i+1]['t0'] if i+1<len(s.C) else end; c['t1']=round(min(nx,stop),3); c['hot']=[w for w in map(norm,c['text'].split()) if w in s.hot]
        T={k:(round(v,3) if isinstance(v,float) else v) for k,v in marks.items()}; T.update(end=end,S=s.S,chunks=s.C); json.dump(T,open('tl.json','w'),indent=1); open('tl.js','w').write('window.TL='+json.dumps(T)+';')
        print('end',end); print({k:v for k,v in T.items() if k not in('chunks','S')}); print(s.S); print([(c['t0'],c['t1'],c['text']) for c in s.C]); return T
