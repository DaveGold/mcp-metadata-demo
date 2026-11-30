#!/bin/zsh
# Haiku 4.5 on the same Q29 fixture as Haiku 5.5 (stage 1 + stage 2) and on live thin.
cd ${0:A:h}
M=claude-haiku-4-5
python3 run.py claude $M none,N,T,V,NT,NV,TV,NTV,Vplus 3.59 direct 5 --parallel 3
python3 run.py claude $M none,N,NT,V,NTV,Vplus 1.4,1.0,0 direct 3 --parallel 3
python3 run.py claude $M none,N,NT,V,NV,NTV,Vplus 3.59 hours 3 --parallel 3
python3 live_thin.py $M 6
echo HAIKU45 DONE
