cd /home/claude/masters/light/art
while pgrep -f "ksar_full.bin spp=22" >/dev/null; do sleep 3; done
/tmp/art/march dem=/tmp/art/t11.f32 w=1170 h=1680 spp=5 cx=.52 cy=.13 above=350 yaw=90 pitch=4.5 fov=20.0 oy=.145 saz=60 sel=9 srad=2 gaz=75 mistd=8e-4 mist=900 mistn=200 mistf=130 snow=1400 haze=2.1e-5 out=/tmp/art/kh_m.f32
date; bash final2.sh 3 26 all; date; touch /tmp/art/chain.done
