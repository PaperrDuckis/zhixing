#!/usr/bin/env python3
"""Synthesize every clip listed in build/audio-jobs.json → public/audio/xx/<id>.mp3 and public/audio/index.json.
   python tools/tts.py --models <dir> [--engine narrator|cast] [--limit N] [--procs 4]
The voice is given exact syllables and tones from the compiled pinyin, so the audio says what the screen shows.
narrator = Matcha zh-baker (fast, one voice); cast = Kokoro v1.1-zh (slow, a voice for each character).
Run tools/patch-narrator.py first: it repairs the neutral-tone syllables Matcha never learned. A narrator line that is still misheard
after two tries goes to a fixed Kokoro voice."""
import argparse, glob, hashlib, json, os, re, subprocess, sys, tempfile, time
from multiprocessing import Pool
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public/audio')
A = argparse.ArgumentParser(); A.add_argument('--models', required=True); A.add_argument('--engine', default=''); A.add_argument('--limit', type=int, default=0); A.add_argument('--procs', type=int, default=4); A.add_argument('--out', default=OUT); A.add_argument('--ids', default=''); A.add_argument('--index', action='store_true', help='only rewrite index.json from the clips that exist')
a = A.parse_args() if __name__ == '__main__' else None
VOICES = json.load(open(os.path.join(ROOT, 'tools/voices.json')))

def lexicons(models):
    """one rare character per syllable, mapped to that engine's phones"""
    M, K = glob.glob(f'{models}/m/*/')[0], glob.glob(f'{models}/kokoro*/')[0]
    char, toks = {}, {l.split(' ')[0] for l in open(M + 'tokens.txt', encoding='utf8')}
    for l in open(M + 'lexicon.txt', encoding='utf8'):
        p = l.split()
        if len(p) == 2 and len(p[0]) == 1: char[p[0]] = p[1]
    zh = {}
    for l in open(K + 'lexicon-zh.txt', encoding='utf8'):
        p = l.split()
        if len(p) > 1 and len(p[0]) == 1 and p[0] in char and '❓' not in l: zh.setdefault(re.sub(r'\d$', '', char[p[0]]), [x for x in p[1:] if x not in '12345'])
    zh['shei'] = ['ㄕ', 'ㄟ']; zh['r'] = ['ㄦ']; zh['yo'] = ['ㄧ', 'ㄛ']; zh['o'] = ['ㄛ']; zh.setdefault('dei', ['ㄉ', 'ㄟ'])
    syl = [s for s in open(os.path.join(ROOT, 'tools/syllables.txt')).read().split()]
    table, ml, kl, n = {}, [], [], 0x3400
    for s in syl:
        for r in ('', 'r'):
            if r and s in ('er', 'r'): continue
            for t in '12345':
                c = chr(n); n += 1
                b = {'shei': 'shui'}.get(s, s); m = b + ('' if t == '5' else t)
                if m not in toks: m = next((b + x for x in ('4', '1', '2', '3', '') if b + x in toks), None)
                er = 'er' if t in '5' else 'er' + ('2' if t == '1' else t)
                if m: ml.append(f"{c} {m}{' er' if r else ''}")
                if s in zh: kl.append(f"{c} {' '.join(zh[s])}{' R' if r else ''} {t}")
                if m and s in zh: table[s + r + t] = c
    d = tempfile.mkdtemp(); open(d + '/m.txt', 'w').write('\n'.join(ml) + '\n'); open(d + '/k.txt', 'w').write('\n'.join(kl) + '\n')
    return table, d

def voice(who):
    if not who: return VOICES['narrator']
    if who in VOICES['cast']: return VOICES['cast'][who]
    male = who in VOICES['male'] or who not in VOICES['female'] and bool(re.search(r'大爷|大叔|叔|先生|师傅|小伙|男|总$|厂长|司机|保安|教练|房东|爸|哥|弟', who))
    pool = VOICES['pool_m'] if male else VOICES['pool_f']
    return pool[int(hashlib.md5(who.encode()).hexdigest(), 16) % len(pool)]

def init(models, lexdir, table, out):
    global tts, T, O, MM, LD
    tts, T, O, MM, LD = {}, table, out, models, lexdir

def engine(kind):
    import sherpa_onnx as s
    if kind not in tts:
        if kind == 'narrator':
            d = glob.glob(f'{MM}/m/*/')[0]
            c = s.OfflineTtsModelConfig(matcha=s.OfflineTtsMatchaModelConfig(acoustic_model=d + 'narrator.onnx', vocoder=f'{MM}/vocos-22khz-univ.onnx', lexicon=LD + '/m.txt', tokens=d + 'tokens.txt'), num_threads=1)
        else:
            d = glob.glob(f'{MM}/kokoro*/')[0]
            c = s.OfflineTtsModelConfig(kokoro=s.OfflineTtsKokoroModelConfig(model=d + 'model.onnx', voices=d + 'voices.bin', tokens=d + 'tokens.txt', data_dir=d + 'espeak-ng-data', lexicon=d + 'lexicon-us-en.txt,' + LD + '/k.txt'), num_threads=1)
        tts[kind] = s.OfflineTts(s.OfflineTtsConfig(model=c, max_num_sentences=1))
    return tts[kind]

def text_of(say):
    out = ''
    for x in say:
        if re.fullmatch(r'[a-z]+\d', x):
            if x not in T: return None
            out += T[x]
        else: out += {',': '，', '.': '。', '?': '？', '!': '！'}.get(x, ' ' + x + ' ')
    return out.strip('，')

def trim(x, sr):
    e = np.abs(x) > .012; i = np.flatnonzero(e)
    if not len(i): return x
    return x[max(0, i[0] - int(.04 * sr)):min(len(x), i[-1] + int(.12 * sr))]

def last_part(x, sr):
    """the speech after the last pause of 90 ms or more"""
    w = sr // 100; e = np.array([np.sqrt((x[i:i + w] ** 2).mean()) for i in range(0, len(x) - w, w)]); on = e > max(.01, .06 * e.max())
    seg, start, gap = [], None, 0
    for i, v in enumerate(on):
        if v:
            if start is None: start = i
            gap = 0; end = i
        elif start is not None:
            gap += 1
            if gap >= 9: seg.append((start, end)); start = None
    if start is not None: seg.append((start, end))
    seg = [s for s in seg if s[1] - s[0] >= 5]
    if len(seg) < 2 or not .1 < (seg[-1][1] - seg[-1][0]) / 100 < 1.6: return None
    return x[max(0, seg[-1][0] - 4) * w:(seg[-1][1] + 12) * w]

def kind(j): return os.environ.get('FORCE') or ('cast' if j['who'] or any(re.search('[A-Za-z]', x) for x in j['say'] if not re.fullmatch(r'[a-z]+\d', x)) else 'narrator')

def asr():
    import sherpa_onnx as s
    if 'asr' not in tts:
        e = glob.glob(MM + '/sherpa-onnx-sense-voice*/')[0]
        tts['asr'] = s.OfflineRecognizer.from_sense_voice(model=e + 'model.int8.onnx', tokens=e + 'tokens.txt', language='zh', num_threads=1, use_itn=False)
        d = {}
        for l in open(glob.glob(f'{MM}/m/*/')[0] + 'lexicon.txt', encoding='utf8'):
            p = l.split()
            if len(p) == len(p[0]) + 1:
                for c, y in zip(p[0], p[1:]): d.setdefault(c, set()).add(re.sub(r'\d$', '', y))
        for j in json.load(open(ROOT + '/build/audio-jobs.json')):  # and every reading the course itself uses, so 便宜 is not marked wrong for "bian"
            cs = re.findall(r'[\u3400-\u9fff]', j['text']); ys = [re.sub(r'r?\d$', '', x) if x[:2] != 'er' else 'er' for x in j['say'] if re.fullmatch(r'[a-z]+\d', x)]
            if len(cs) == len(ys):
                for c, y in zip(cs, ys): d.setdefault(c, set()).add({'shei': 'shui'}.get(y, y))
        tts['py'] = d
    return tts['asr']

def heard(x, sr, want):
    """(edit distance in toneless syllables, transcript)"""
    r = asr(); z = np.zeros(int(.3 * sr), dtype=np.float32); st = r.create_stream(); st.accept_waveform(sr, np.concatenate([z, x, z])); r.decode_stream(st)
    t = st.result.text; h = [tts['py'].get(c, {c}) for c in t if re.match(r'[\u3400-\u9fff]', c)]; LAT = {'ma': 'ma', 'no': 'lou', 'pay': 'pei', 'who': 'hu', 'she': 'xu', 'low': 'lou', 'bye': 'bai', 'me': 'mi', 'you': 'you', 'hey': 'hei', 'why': 'wai', 'when': 'wen'}
    if not h: h = [{LAT.get(w, w)} for w in re.findall('[a-z]+', t.lower())]
    if 'er' not in want: h = [y for y in h if y != {'er'} and 'er' not in y]
    p = list(range(len(h) + 1))
    for i, a in enumerate(want):
        q = [i + 1]
        for k, b in enumerate(h): q.append(min(q[k] + 1, p[k + 1] + 1, p[k] + (a not in b)))
        p = q
    return p[-1], t

def one(j):
    f = f"{O}/{j['id'][:2]}/{j['id']}.mp3"
    try:
        t = text_of(j['say'])
        if not t or not re.search(r'[\u3400-\u9fffA-Za-z]', t): return j['id'], 'unsayable ' + str(j['say']), None
        k = kind(j); n = len(re.findall(r'[\u3400-\u9fff]', t))
        if t[-1] not in '。？！': t += '。'
        want = [{'shei': 'shui'}.get(y, y) for y in (re.sub(r'r?\d$', '', x) if x[:2] != 'er' else 'er' for x in j['say'] if re.fullmatch(r'[a-z]+\d', x))]
        latin = bool(re.search('[A-Za-z]', t))
        # short words are said after a lead-in and cut out; every clip is listened back to and retried if it was misheard
        A1 = T['zhe4'] + T['ge5'] + T['ci2'] + T['shi4'] + '，'; A2 = T['qing3'] + T['ting1'] + '，'; A3 = T['wo3'] + T['shuo1'] + '，'
        tries = [(A1, 1), (A2, 1), (A3, .9), ('', .85)] if n <= 3 else [('', 1), ('', .93), ('', 1.05)]
        best = None; plan = [(k, x) for x in (tries[:2] if k == 'narrator' and n > 3 else tries)] + ([('cast', x) for x in tries] if k == 'narrator' else [])
        for e, (lead, sp) in plan:
            if e != k and best and best[0] == 0: break
            g = engine(e).generate(lead + t, sid=0 if e == 'narrator' else voice(j['who']), speed=sp * (.82 if e == 'narrator' else .94)); x = np.array(g.samples, dtype=np.float32)
            if lead: x = last_part(x, g.sample_rate)
            if x is None or not len(x): continue
            x = trim(x, g.sample_rate); d, h = heard(x, g.sample_rate, want)
            if n <= 3 and e != k and d: continue  # Kokoro tends to add a sound before a lone word: only a clean one may replace the narrator
            if best is None or d < best[0]: best = (d, h, x, g.sample_rate, e)
            if d == 0 or latin or (e == 'cast' and n > 3 and d / n <= .1): break
        if best is None: return j['id'], 'empty', None
        d, h, x, sr, k = best; p = np.percentile(np.abs(x), 99) + 1e-6; x = np.clip(x * min(.5 / p, 6), -.97, .97)
        os.makedirs(os.path.dirname(f), exist_ok=True)
        r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ar', '22050', '-c:a', 'libmp3lame', '-b:a', '24k', '-f', 'mp3', f + '.part'], input=x.tobytes(), capture_output=True)
        if r.returncode: return j['id'], r.stderr.decode()[:200], None
        os.replace(f + '.part', f); return j['id'], None, dict(id=j['id'], k=k, text=j['text'], n=n, d=d, heard=h, sec=round(len(x) / sr, 2))
    except Exception as e: return j['id'], repr(e), None

if __name__ == '__main__':
    jobs = json.load(open(ROOT + '/build/audio-jobs.json')); table, d = lexicons(a.models); out = a.out
    want = set(a.ids.split(',')) if a.ids else None
    todo = [j for j in jobs if (not a.engine or kind(j) == a.engine) and (want is None or j['id'] in want) and (want or not os.path.exists(f"{out}/{j['id'][:2]}/{j['id']}.mp3"))]
    todo.sort(key=lambda j: ['F', 'L1', 'L2', 'L3', 'L4', 'talk', 'lib'].index(j['pack']))
    if a.limit: todo = todo[:a.limit]
    if a.index: todo = []
    print(len(todo), 'clips to make', flush=True); t0 = time.time(); bad = []; log = open(ROOT + '/build/tts-log.jsonl', 'a') if out == OUT else open(out + '.jsonl', 'w')
    with Pool(a.procs, init, (a.models, d, table, out)) as p:
        for i, (id, e, info) in enumerate(p.imap_unordered(one, todo, chunksize=4), 1):
            if info and log: log.write(json.dumps(info, ensure_ascii=False) + '\n'); log.flush()
            if e: bad.append((id, e)); print('FAIL', id, e, flush=True)
            if i % 500 == 0: print(i, f'{time.time() - t0:.0f}s', flush=True)
    if out == OUT:
        packs = {}
        for j in jobs:
            if os.path.exists(f"{out}/{j['id'][:2]}/{j['id']}.mp3"): packs.setdefault(j['pack'], []).append(j['id'])
        json.dump({'packs': packs}, open(out + '/index.json', 'w'), separators=(',', ':'))
        print({k: len(v) for k, v in packs.items()}, 'of', len(jobs))
    print('done', f'{time.time() - t0:.0f}s', len(bad), 'failed')
