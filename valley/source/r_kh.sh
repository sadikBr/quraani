s=$1; python3 ksar.py full /tmp/art/ksar_full.bin >/dev/null
/tmp/art/pt scene=/tmp/art/ksar_full.bin spp=$3 $(python3 cam.py /tmp/art/ksar_full.bin.json $s) gaz=60 gw=2 saz=22 sel=13 srad=1.5 out=/tmp/art/ks_f.f32
/tmp/art/march dem=/tmp/art/t11.f32 w=$(python3 -c "print(int(390*$s))") h=$(python3 -c "print(int(560*$s))") spp=$2 cx=.52 cy=.13 above=350 yaw=90 pitch=4.5 fov=20.0 oy=.145 saz=60 sel=9 srad=2 gaz=75 mistd=8e-4 mist=900 mistn=200 mistf=130 snow=1400 haze=2.1e-5 out=/tmp/art/kh_m.f32
