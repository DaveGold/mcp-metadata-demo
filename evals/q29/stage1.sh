#!/bin/zsh
# Stage 1: all nine arms, the real 3.59 record, the direct question, n=5, per model.
cd ${0:A:h}
ARMS=none,N,T,V,NT,NV,TV,NTV,Vplus
( for m in haiku sonnet opus; do python3 run.py claude $m $ARMS 3.59 direct 5 --parallel 3; done ) > stage1-claude.log 2>&1 &
( for m in gpt-6-luna gpt-6.1-terra gpt-6-astra; do python3 run.py codex $m $ARMS 3.59 direct 5 --parallel 3; done ) > stage1-codex.log 2>&1 &
wait
echo STAGE1 DONE
