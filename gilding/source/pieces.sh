cd /tmp/craft
for f in "$@"; do python3 pieces.py $f 2>&1 | grep -v -i -E "proxy|network|allowed|Use the|accounts"; case $f in *_g|*_b|jewels|leather|paper|wood|inlays|lens|book) n=p_$f;; esac; python3 light.py $n 2>&1 | cut -c1-300; rm -f out/$n.todo; date +%H:%M; done; echo PIECESDONE
