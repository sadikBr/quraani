# scale, march samples, path samples
s=$1; I(){ python3 -c "print(int($1*$s))"; }
/tmp/art/march dem=/tmp/art/t11.f32 w=$(I 390) h=$(I 600) spp=$2 cx=.60 cy=.20 above=350 yaw=100 pitch=5 fov=18.64 oy=${OY:-.34} saz=${MSAZ:-172} sel=${MSEL:-7} srad=2.5 gaz=165 gw=2 mistd=7e-4 mist=760 mistn=150 mistf=110 snow=1500 haze=1.9e-5 out=/tmp/art/today_m.f32
[ "$3" = 0 ] && exit
python3 ksar.py now /tmp/art/ksar_now.bin >/dev/null
/tmp/art/pt scene=/tmp/art/ksar_now.bin spp=$3 $(python3 cam.py /tmp/art/ksar_now.bin.json $s TV) gaz=165 gw=2 saz=172 sel=9 srad=2 out=/tmp/art/today_k.f32
python3 scene_today.py /tmp/art/wall.bin; GAZ=165 SAZ=186 SEL=24 bash ptwall.sh /tmp/art/wall.bin /tmp/art/today_w.f32 $s $3
