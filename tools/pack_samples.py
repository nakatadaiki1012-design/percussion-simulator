#!/usr/bin/env python3
"""録音をまとめる：音の名前ごとに、全テイクを1つの MP3 につなげる（ファイル数を減らすため）。
入力: js/samples-map.js（build_samples.py が作る） → 出力: samples/pack/*.mp3 と js/samples-pack.js
"""
import json, os, re, subprocess
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, GAP = 44100, 0.3

def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32)

src = open(os.path.join(ROOT, 'js/samples-map.js'), encoding='utf8').read()
M = json.loads(re.search(r'const SAMPLES = (\{.*\});', src, re.S).group(1))
os.makedirs(os.path.join(ROOT, 'samples/pack'), exist_ok=True)
out = {}
for sid, layers in M.items():
    if not layers: continue
    buf, pos, t = [np.zeros(int(SR * 0.05), np.float32)], 0.05, []
    for row in layers:
        r = []
        for f in row:
            x = load(os.path.join(ROOT, f))
            r.append([round(pos, 4), round(len(x) / SR, 4)])
            buf += [x, np.zeros(int(SR * GAP), np.float32)]
            pos += len(x) / SR + GAP
        t.append(r)
    name = sid.replace('.', '_') + '.mp3'
    pcm = np.concatenate(buf).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '128k', os.path.join(ROOT, 'samples/pack', name)], input=pcm.tobytes(), check=True)
    out[sid] = {'f': 'samples/pack/' + name, 't': t}
with open(os.path.join(ROOT, 'js/samples-pack.js'), 'w', encoding='utf8') as f:
    f.write('// 自動生成（tools/pack_samples.py）。音の名前 → まとめたファイルと、各テイクの [開始秒, 長さ秒]\n')
    f.write('const SAMPLE_PACK = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(out), 'packs')
