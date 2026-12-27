set -x
cd /home/claude/masters/light/art; s=3
date; bash r_today.sh $s 5 20
bash r_day.sh $s 5 20; date
bash r_ks.sh $s 5 26; date
bash r_kh.sh $s 5 22; date
python3 scene_goals.py /tmp/art/goals.bin $s; /tmp/art/pt scene=/tmp/art/goals.bin spp=28 $(cat /tmp/art/goals.cam) gaz=165 gw=2 saz=186 sel=30 srad=1.5 out=/tmp/art/goals_v.f32
python3 scene_talqin.py /tmp/art/talqin.bin $s; /tmp/art/pt scene=/tmp/art/talqin.bin spp=48 $(cat /tmp/art/talqin.cam) bounce=4 gaz=165 gw=2 saz=174 sel=11 srad=1.5 wamp=.0045 wsc=1.0 out=/tmp/art/talqin_v.f32
date; touch /tmp/art/final.done
