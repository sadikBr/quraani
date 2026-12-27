# r_ks.sh scale spp_march spp_paths [state] [suffix]
s=$1; st=${4:-now}; sf=${5:-v}
python3 ksar.py $st /tmp/art/ksar_$st.bin >/dev/null
/tmp/art/pt scene=/tmp/art/ksar_$st.bin spp=$3 $(python3 cam.py /tmp/art/ksar_$st.bin.json $s) gaz=${KGAZ:-100} saz=${KSAZ:-338} sel=${KSEL:-30} srad=1.5 out=/tmp/art/ks_$sf.f32
[ "$2" = 0 ] || /tmp/art/march dem=/tmp/art/t11.f32 w=$(python3 -c "print(int(390*$s))") h=$(python3 -c "print(int(560*$s))") spp=$2 cx=.52 cy=.13 above=350 yaw=90 pitch=4.5 fov=20.0 oy=.145 saz=${MSAZ:-345} sel=${MSEL:-24} srad=2 gaz=140 mistd=8e-4 mist=900 mistn=200 mistf=130 snow=1400 haze=1.7e-5 out=/tmp/art/ks_m.f32
