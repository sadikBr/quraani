# ptwall.sh scene out scale spp [extra]
s=$3; w=$(python3 -c "print(int(390*$s))"); h=$(python3 -c "print(int(844*$s))"); fov=$(python3 -c "import math;print(2*math.degrees(math.atan(844/48/2/60)))")
${PTB:-/tmp/art/pt2} scene=$1 out=$2 w=$w h=$h spp=$4 fov=$fov cx=0 cy=-60 cz=8.79167 tx=0 ty=0 tz=8.79167 gaz=${GAZ:-115} saz=${SAZ:-212} sel=${SEL:-38} srad=1.5 ${@:5}
