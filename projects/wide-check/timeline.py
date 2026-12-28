# Shot times, all hung on the recorded voice
from timing import Timeline
t=Timeline(hot='widescreen code list voice comparing')
e=t.say('L1',.5); c2=e+.45; e=t.say('L2',c2+.35); e=t.say('L3',e+.3); c3=e+.45; e=t.say('L4',c3+.35)
for l in ('L1','L2','L3','L4'): t.auto(l)
A=t.at
t.save(e+.7,format='wide',c2=c2,c3=c3,slide=A('L2','slide'),room=A('L2','room'),one=A('L3','one'),voice=A('L3','voice'),two=A('L4','two'),light=A('L4','light'))
