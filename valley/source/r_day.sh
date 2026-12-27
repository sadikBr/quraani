s=$1; I(){ python3 -c "print(int($1*$s))"; }
/tmp/art/march dem=/tmp/art/t11.f32 w=$(I 390) h=$(I 600) spp=$2 cx=.60 cy=.20 above=350 yaw=100 pitch=5 fov=18.64 oy=.34 saz=196 sel=27 srad=1 gaz=190 gw=2 mistd=6e-4 mist=760 mistn=150 mistf=110 snow=1500 haze=2.2e-5 out=/tmp/art/day_m.f32
/tmp/art/pt scene=/tmp/art/ksar_now.bin spp=$3 $(python3 cam.py /tmp/art/ksar_now.bin.json $s TV) gaz=190 gw=2 saz=196 sel=30 srad=.6 out=/tmp/art/day_k.f32
GAZ=190 SAZ=222 SEL=48 bash ptwall.sh /tmp/art/wall.bin /tmp/art/day_w.f32 $s $3
