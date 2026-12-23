#!/usr/bin/env python3
"""python tools/patch-narrator.py <models dir>
Matcha zh-baker was never trained on most neutral-tone syllables (sheng, you, ge, fu ...): their embeddings are still random, so 学生 came out as "xue chun".
Each missing one is estimated as the average of the syllable's four full tones plus the average step from full tone to neutral, measured on the
twelve neutral syllables the model did learn. On 80 lines full of them this took misheard syllables from 10.0% to 0.9% (docs/TEST_REPORT.md)."""
import glob, re, sys
import numpy as np, onnx
from onnx import numpy_helper as h
d = glob.glob(sys.argv[1] + '/m/*/')[0]; tok = {}
for l in open(d + 'tokens.txt', encoding='utf8'):
    p = l.rstrip('\n').rsplit(' ', 1); tok[p[0]] = int(p[1])
LEARNED = 'de me ne zi ma men shi ba le shang a zhe'.split()
m = onnx.load(d + 'model-steps-3.onnx'); I = next(i for i in m.graph.initializer if i.name == 'model.encoder.emb.weight'); W = h.to_array(I).copy()
full = lambda s: np.mean([W[tok[s + t]] for t in '1234' if s + t in tok], 0)
base = [s for s in tok if re.fullmatch('[a-z]+', s) and any(s + t in tok for t in '1234')]
step = np.mean([W[tok[s]] - full(s) for s in LEARNED if s in base], 0)
new = {s: full(s) + step for s in base if s not in LEARNED}
for s, v in new.items(): W[tok[s]] = v
I.CopyFrom(h.from_array(W, I.name)); onnx.save(m, d + 'narrator.onnx'); print(len(new), 'syllables estimated →', d + 'narrator.onnx')
