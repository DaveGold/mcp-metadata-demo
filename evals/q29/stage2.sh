#!/bin/zsh
# Stage 2: the overfitting check. Counterfactual values (1.4 above 1.2, 1.0 and 0 within) on the
# direct question, and the hours question on 3.59. Smallest and largest model per family, n=3.
# Codex cells are topped up to 3 runs that saw the payload (cap 8). Also re-tops stage 1 astra
# with the corrected "saw the payload" rule (a shell curl no longer counts).
cd ${0:A:h}
D=none,N,NT,V,NTV,Vplus
H=none,N,NT,V,NV,NTV,Vplus
( for m in haiku opus; do
    python3 run.py claude $m $D 1.4,1.0,0 direct 3 --parallel 3
    python3 run.py claude $m $H 3.59 hours 3 --parallel 3
  done ) > stage2-claude.log 2>&1 &
( python3 topup.py codex gpt-6-astra none,N,T,V,NT,NV,TV,NTV,Vplus 3.59 direct 5 15 --parallel 3
  for m in gpt-6-luna gpt-6-astra; do
    python3 topup.py codex $m $D 1.4,1.0,0 direct 3 8 --parallel 3
    python3 topup.py codex $m $H 3.59 hours 3 8 --parallel 3
  done ) > stage2-codex.log 2>&1 &
wait
echo STAGE2 DONE
