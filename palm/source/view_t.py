import sys; sys.path.insert(0,'/home/claude/masters/living/tools')
from tone import *
n=sys.argv[1]; L=layers(n); v=L['v'][L['a']>.5]; print(np.percentile(v,[5,50,95,99]))
c,al=colour(L,NIGHT); save(WORK+n+'.png',over(c,al,lin(hexc('#061526'))))
