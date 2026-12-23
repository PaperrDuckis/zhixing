#!/usr/bin/env python3
"""Listen back: transcribe synthesized clips with SenseVoice and compare toneless syllables with what was meant.
   python tools/audio-check.py --models <dir> [--n 400] [--dir public/audio] [--seed 1] → build/audio-check.json"""
import argparse, glob, json, os, random, re, subprocess
from multiprocessing import Pool
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def init(m):
    global R
    import sherpa_onnx as s
    e = glob.glob(m + '/sherpa-onnx-sense-voice*/')[0]
    R = s.OfflineRecognizer.from_sense_voice(model=e + 'model.int8.onnx', tokens=e + 'tokens.txt', language='zh', num_threads=1, use_itn=False)
def one(x):
    j, f = x
    w = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'], capture_output=True).stdout, dtype=np.float32)
    s = R.create_stream(); s.accept_waveform(16000, w); R.decode_stream(s); return j, s.result.text, len(w) / 16000
def main():
    a = argparse.ArgumentParser(); a.add_argument('--models', required=True); a.add_argument('--n', type=int, default=400); a.add_argument('--dir', default=ROOT + '/public/audio'); a.add_argument('--seed', type=int, default=1); a.add_argument('--procs', type=int, default=4); a = a.parse_args()
    J = [(j, f"{a.dir}/{j['id'][:2]}/{j['id']}.mp3") for j in json.load(open(ROOT + '/build/audio-jobs.json'))]; J = [x for x in J if os.path.exists(x[1])]
    random.Random(a.seed).shuffle(J)
    with Pool(a.procs, init, (a.models,)) as p: out = [dict(j, heard=t, sec=round(s, 2)) for j, t, s in p.imap_unordered(one, J[:a.n], chunksize=8)]
    os.makedirs(ROOT + '/build', exist_ok=True); json.dump(out, open(ROOT + '/build/audio-check.json', 'w'), ensure_ascii=False)
    print(len(out), 'clips transcribed →  node tools/audio-check.mjs')
if __name__ == '__main__': main()
