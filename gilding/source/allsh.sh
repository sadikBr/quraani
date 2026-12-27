cd /tmp/craft; python3 shamsa.py small 7 0; python3 light.py p_sm7_b
for n in 30 23 20 15 13 7; do for g in 1 0; do python3 shamsa.py big $n $g 3 22; done; python3 light.py p_sh${n}_g p_sh${n}_b; done
echo ALLDONE
