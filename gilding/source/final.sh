cd /tmp/craft
for f in "$@"; do date +%H:%M; nice -n 0 python3 $f.py 3 24 2>&1 | grep -v -i -E "proxy|network|allowed|Use the|accounts"; n=$(ls out/*.todo | xargs -n1 basename | sed 's/.todo//'); python3 light.py $n 2>&1; rm -f out/*.todo; done; date +%H:%M; echo ALLDONE
