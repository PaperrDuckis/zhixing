#!/usr/bin/env python3
"""python tools/audio-report.py → rewrites the audio section of docs/TEST_REPORT.md from build/tts-log.jsonl"""
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
J = {j['id']: j for j in json.load(open(R + 'build/audio-jobs.json'))}; has = lambda i: os.path.exists(f'{R}public/audio/{i[:2]}/{i}.mp3')
L = {r['id']: r for r in map(json.loads, open(R + 'build/tts-log.jsonl')) if r['id'] in J}
N = dict(F='Foundations', L1='HSK 1', L2='HSK 2', L3='HSK 3', L4='HSK 4', talk='Conversations', lib='Library')
o = '| Pack | Clips made | Needed |\n|---|---|---|\n'; T = [0, 0]
for k, n in N.items():
    ids = [i for i, j in J.items() if j['pack'] == k]; m = sum(map(has, ids)); T[0] += m; T[1] += len(ids); o += f'| {n} | {m:,} | {len(ids):,} |\n'
o += f'| **All** | **{T[0]:,}** | **{T[1]:,}** |\n\n| Voice | Length | Clips checked | Syllables misheard |\n|---|---|---|---|\n'
for k, n in (('narrator', 'Narrator'), ('cast', 'Characters')):
    for m, f in (('4 or more syllables', lambda r: r['n'] > 3), ('1 to 3', lambda r: r['n'] < 4)):
        x = [r for r in L.values() if r['k'] == k and f(r) and r['n']]
        if x: o += f"| {n} | {m} | {len(x):,} | {100 * sum(r['d'] for r in x) / sum(r['n'] for r in x):.1f}% |\n"
f = R + 'docs/TEST_REPORT.md'; s = open(f).read()
s = re.sub(r'<!-- audio -->.*?(?=\*\*Choosing the engine)', '<!-- audio -->\n' + ('' if T[0] == T[1] else 'Still being made. Missing clips play in the device\'s own Mandarin voice.\n\n') + o + '\n', s, flags=re.S); open(f, 'w').write(s); print(o)
