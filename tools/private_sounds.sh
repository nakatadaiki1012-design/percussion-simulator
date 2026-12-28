#!/bin/bash
# 効果音ラボの音（公開の GitHub に入れない音）を作る。
# 1) 効果音ラボの音で作ってまとめ、samples/private/ と js/samples-private.js に移す
# 2) 公開用の音（前の音）で作り直して、公開するファイルを元に戻す
set -e
cd "$(dirname "$0")/.."
IDS="wa.nagado wa.nagadoFuchi jp.kotsuPon"
clean() { for id in $IDS; do rm -f "samples/${id%%.*}/${id#*.}"_[0-9]*.mp3; done; }
clean; PRIVATE_SOUNDS=1 python3 tools/build_samples.py $IDS; python3 tools/pack_samples.py
mkdir -p samples/private
python3 - $IDS <<'P'
import json, re, shutil, sys
P = json.loads(re.search(r'const SAMPLE_PACK = (\{.*\});', open('js/samples-pack.js', encoding='utf8').read(), re.S).group(1))
out = {}
for sid in sys.argv[1:]:
    e = dict(P[sid]); name = e['f'].split('/')[-1]
    shutil.copy(e['f'], 'samples/private/' + name); e['f'] = 'samples/private/' + name; out[sid] = e
with open('js/samples-private.js', 'w', encoding='utf8') as f:
    f.write('// 自動生成（tools/private_sounds.sh）。公開の GitHub に入れない音（効果音ラボ）。あれば SAMPLE_PACK を上書きする\n')
    f.write('Object.assign(SAMPLE_PACK, ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ');\n')
print('private:', ', '.join(out))
P
clean; python3 tools/build_samples.py $IDS; python3 tools/pack_samples.py
