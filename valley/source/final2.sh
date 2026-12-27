cd /home/claude/masters/light/art; s=$1; q=$2
python3 scene_talqin.py /tmp/art/talqin.bin $s; /tmp/art/pt2 scene=/tmp/art/talqin.bin spp=$((q*2)) $(cat /tmp/art/talqin.cam) bounce=4 gaz=165 gw=2 saz=174 sel=11 srad=1.5 wamp=.0040 wsc=1.0 out=/tmp/art/talqin_v.f32
python3 scene_goals.py /tmp/art/steps.bin $s steps; /tmp/art/pt2 scene=/tmp/art/steps.bin spp=$q $(cat /tmp/art/goals.cam) gaz=165 gw=2 saz=196 sel=16 srad=1.5 out=/tmp/art/steps_v.f32
python3 scene_goals.py /tmp/art/goals.bin $s; /tmp/art/pt2 scene=/tmp/art/goals.bin spp=$q $(cat /tmp/art/goals.cam) gaz=165 gw=2 saz=196 sel=16 srad=1.5 out=/tmp/art/goals_v.f32
[ -n "$3" ] || exit 0
python3 scene_today.py /tmp/art/wall.bin
GAZ=165 SAZ=196 SEL=14 bash ptwall.sh /tmp/art/wall.bin /tmp/art/today_w.f32 $s $q
GAZ=190 SAZ=208 SEL=20 bash ptwall.sh /tmp/art/wall.bin /tmp/art/day_w.f32 $s $q
