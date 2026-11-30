#!/bin/zsh
cd ${0:A:h}
ARMS=none,N,T,V,NT,NV,TV,NTV,Vplus
for m in gpt-6-luna gpt-6.1-terra gpt-6-astra; do python3 topup.py codex $m $ARMS 3.59 direct 5 15 --parallel 3; done > stage1-topup.log 2>&1
echo TOPUP DONE
