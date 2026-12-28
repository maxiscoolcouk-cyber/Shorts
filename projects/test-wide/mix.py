import json
from sound import *
T=json.load(open('tl.json')); M=Mix(T['end']); M.voice(T['S']); M.put(pad([110,164.8,220],T['end'],1.),0,.05)
for x in (0.,T['c2'],T['c3']): M.put(whoosh(.7,250,3000,.5),max(0,x-.3),.25)
for x in (T['room'],T['one'],T['voice'],T['light']): M.put(clank(620,.3,.4),x,.12)
M.finish('mix_n.wav')
