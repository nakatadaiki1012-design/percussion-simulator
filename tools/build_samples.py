#!/usr/bin/env python3
"""本物の録音（CC0 のサンプル集）から、アプリ用の短い MP3 を作るスクリプト。

使う素材（すべて CC0 = 自由に使ってよい）:
  - Virtuosity Drums  https://github.com/sfzinstruments/virtuosity_drums
  - VCSL              https://github.com/sgossner/VCSL
  - VSCO-2-CE         https://github.com/sgossner/VSCO-2-CE （../ext/ に取得）
  - Don-Key Salsa Perc https://github.com/manueljcamargop/donkey-salsa-perc （../ext/ に取得、サンプルは CC0）
タブラは TablaLab で使っていた録音（samples/tabla/）をそのまま使う。

実行: python3 tools/build_samples.py  （ライブラリは ../sgossner/ に取得済みの前提）
出力: samples/<楽器>/*.mp3 と js/samples-map.js
"""
import json, os, re, subprocess, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.environ.get('SAMPLE_LIBS', '/home/user/sgossner')
REPOS = {'virt': 'virtuosity_drums', 'vcsl': 'vcsl', 'wp': 'world-percussion',
         'dsp': '../ext/donkey-salsa-perc', 'vsco': '../ext/VSCO-2-CE', 'kar': '../ext/gogodze', 'wmc': '../ext/wikimedia'}
SR = 44100
_lists = {}


def files(repo):
    if repo not in _lists:
        out = subprocess.run(['git', '-C', f'{LIB}/{REPOS[repo]}', 'ls-tree', '-r', '--name-only', 'HEAD'], capture_output=True, text=True, check=True).stdout
        _lists[repo] = out.splitlines()
    return _lists[repo]


def fetch(repo, paths):
    d = f'{LIB}/{REPOS[repo]}'
    need = [p for p in paths if not os.path.exists(f'{d}/{p}')]
    if need:
        subprocess.run(['git', '-C', d, 'checkout', 'HEAD', '--'] + need, check=True, capture_output=True)
    return [f'{d}/{p}' for p in paths]


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def pick(repo, pattern, layers=3, rrs=2, vel_order=None):
    """pattern は (?P<v>...) で強さ、(?P<r>...) で同じ強さの別テイクを表す正規表現"""
    rx = re.compile(pattern)
    groups = {}
    for f in files(repo):
        m = rx.search(f)
        if not m:
            continue
        v = m.groupdict().get('v') or '0'
        groups.setdefault(v, []).append((m.groupdict().get('r') or '0', f))
    if not groups:
        raise SystemExit(f'no match: {repo} {pattern}')
    keys = vel_order or sorted(groups, key=lambda k: [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', k)])
    keys = [k for k in keys if k in groups]
    if len(keys) > layers:  # 弱・中・強をまんべんなく選ぶ
        idx = sorted({round(i * (len(keys) - 1) / (layers - 1)) for i in range(layers)}) if layers > 1 else [len(keys) - 1]
        keys = [keys[i] for i in idx]
    return [[f for _, f in sorted(groups[k])[:rrs]] for k in keys]


# ── 何をどこから取るか ──
KIT = {'kick': {'kickmic': 1.0, 'oh': 0.35, 'room': 0.3},
       'snare': {'snaremic': 1.0, 'oh': 0.45, 'room': 0.25},
       'tom': {'mid': 1.0, 'oh': 0.4, 'room': 0.3},
       'cym': {'oh': 1.0, 'room': 0.3, 'mid': 0.2}}


def kit(part, art, mics, max_s=3, **kw):
    m = mics if isinstance(mics, dict) else KIT[mics]
    return dict(repo='virt', layers=pick('virt', rf'^Samples/oh/{part}/oh_{part}_{art}_vl(?P<v>\d+)(_rr(?P<r>\d+))?\.flac$', **kw), mics=m, max_s=max_s)


# キットの種類：同じドラムを、マイクの混ぜ方を変えて「大きな部屋」「乾いた音」にする
ROOM = {'kick': {'room': 1.0, 'kickmic': 0.5, 'oh': 0.45}, 'snare': {'room': 1.0, 'snaremic': 0.45, 'oh': 0.45},
        'tom': {'room': 1.0, 'mid': 0.4, 'oh': 0.45}, 'cym': {'room': 1.0, 'oh': 0.55}}
TIGHT = {'kick': {'kickmic': 1.0}, 'snare': {'snaremic': 1.0, 'oh': 0.12}, 'tom': {'mid': 1.0}, 'cym': {'oh': 1.0, 'mid': 0.35}}
VSN = 'Membranophones/Struck Membranophones/'


VC = lambda pat, max_s=3, **kw: dict(repo='vcsl', layers=pick('vcsl', pat, **kw), max_s=max_s)
VP = lambda pat, max_s=3, **kw: dict(repo='virt', layers=pick('virt', pat, **kw), max_s=max_s)

# ── 音の高さがある楽器：録音されている音ごとに「楽器.音名」で登録する（# は s に） ──
def pitched(prefix, pat, notes, max_s=3, vel_order=None, **kw):
    out = {}
    for n in notes:
        vo = [v.format(n=n) for v in vel_order] if vel_order else None
        out[f'{prefix}.{n.replace("#", "s")}'] = VC(pat.format(n=re.escape(n)), max_s=max_s, vel_order=vo, **kw)
    return out


DS = lambda pat, max_s=2, **kw: dict(repo='dsp', layers=pick('dsp', pat, **kw), max_s=max_s)
KAR = lambda pat, max_s=1.2, **kw: dict(repo='kar', layers=pick('kar', pat, **kw), max_s=max_s)
CAJ_MIX = [([('/cnd/', '/dyn/'), ('_cnd.wav', '_dyn.wav')], 0.8)]
VS = lambda pat, max_s=2, **kw: dict(repo='vsco', layers=pick('vsco', pat, **kw), max_s=max_s)
WP = lambda pat, max_s=2, **kw: dict(repo='wp', layers=[[f for f in files('wp') if re.search(pat, f)]], auto=True, max_s=max_s, **kw)


# ── 和太鼓用の加工（本物の和太鼓の録音が無いので、近い太鼓の録音を加工する） ──
def resample(x, rate):
    """rate < 1 で低く・長く"""
    if rate == 1:
        return x
    n = int(len(x) / rate)
    return np.interp(np.arange(n) * rate, np.arange(len(x)), x)


def bachi_click(n, freqs=(760, 1290, 2250), taus=(0.014, 0.010, 0.006), noise=0.6):
    """木のバチが皮に当たる「バン」という当たり音"""
    t = np.arange(n) / SR
    rng = np.random.default_rng(len(freqs) * 7 + n % 97)
    y = sum(np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t / tau) for f, tau in zip(freqs, taus))
    nz = rng.standard_normal(n) * np.exp(-t / 0.0035) * noise
    nz = np.convolve(nz, np.ones(4) / 4, mode='same')
    return (y / len(freqs) + nz)


def taiko(rate=1.0, click=0.35, drive=1.6, tau=None, freqs=(760, 1290, 2250)):
    def post(x, li, nl):
        x = resample(x, rate)
        p = np.abs(x).max() or 1
        v = (li + 1) / nl
        c = bachi_click(len(x), freqs) * p * click * (0.5 + 0.7 * v)
        on = int(np.argmax(np.abs(x) > p * 0.05))
        x = x + np.concatenate([np.zeros(on), c[:len(x) - on]])
        if tau:
            t = np.arange(len(x)) / SR
            x = x * np.exp(-np.maximum(0, t - on / SR) / tau)
        g = drive * (0.8 + 0.4 * v)
        return np.tanh(g * x / p) / np.tanh(g) * p
    return post


def shaped(rate=1.0, tau=None):
    def post(x, li, nl):
        x = resample(x, rate)
        if tau:
            p = np.abs(x).max() or 1
            on = int(np.argmax(np.abs(x) > p * 0.05))
            t = np.arange(len(x)) / SR
            x = x * np.exp(-np.maximum(0, t - on / SR) / tau)
        return x
    return post



def layered(rate, other, og=0.6, orate=1.0, tau=None):
    """録音に、別の録音の当たり音を重ねる（拍子木：クラベスの響き＋木の当たり）"""
    def post(x, li, nl):
        x = resample(x, rate)
        y = resample(load(fetch('vcsl', [other])[0]), orate)
        def on(a): return int(np.argmax(np.abs(a) > np.abs(a).max() * 0.05))
        a, b = on(x), on(y)
        y = y[b:] * (np.abs(x).max() / (np.abs(y).max() or 1)) * og
        out = x.copy()
        n = min(len(y), len(out) - a)
        out[a:a + n] += y[:n]
        if tau:
            t = np.arange(len(out)) / SR
            out = out * np.exp(-np.maximum(0, t - a / SR) / tau)
        return out
    return post



def blend(rate, parts, click=0.4, drive=1.7, tau=None, freqs=(760, 1290, 2250), body=None):
    """いくつもの録音を重ねて厚みを出す（和楽器用）。parts = [(repo, path, rate, gain), ...]"""
    tk = taiko(rate=1.0, click=click, drive=drive, tau=tau, freqs=freqs) if click is not None else None
    def post(x, li, nl):
        x = resample(x, rate)
        def on(a): return int(np.argmax(np.abs(a) > np.abs(a).max() * 0.05))
        a = on(x); pk = np.abs(x).max() or 1
        v = (li + 1) / nl
        for repo, path, r, g in parts:
            y = resample(load(fetch(repo, [path])[0]), r)
            y = y[on(y):] / (np.abs(y).max() or 1) * pk * g * (0.6 + 0.4 * v)
            n = min(len(y), len(x) - a)
            if n < len(y):
                x = np.concatenate([x, np.zeros(len(y) - n)]); n = len(y)
            x[a:a + n] += y[:n]
        if body:  # 胴の鳴り：低い音を少し長く響かせる
            f0, bt, bg = body
            t = np.arange(len(x) - a) / SR
            x[a:] += np.sin(2 * np.pi * f0 * t * (1 + 0.04 * np.exp(-t / 0.08))) * np.exp(-t / bt) * pk * bg * v
        return tk(x, li, nl) if tk else x
    return post



# 大太鼓の「お手本」：ユーザーが送ってくれた本物の大太鼓の演奏から測った、音の高さごとの強さ（1/3オクターブごと、dB）。
# 音そのものは使わず、この数字に合わせて音色を整える。40Hz から 1/3 オクターブずつ
ODAIKO_REF = [-54, -48, -26, -11, -11, -11, 0, -6, -3, -7, -12, -21, -25, -31, -38, -39, -43, -48, -53, -60, -67, -71, -72, -76, -78]
# お手本の消え方（叩いてからの秒数, dB）
ODAIKO_ENV = [(0, 0), (0.05, -1), (0.1, -4), (0.2, -7), (0.3, -11), (0.5, -18), (0.8, -26), (1.0, -30), (1.6, -42), (2.5, -60)]
BANDS = [40 * 2 ** (k / 3) for k in range(25)]


def band_curve(x):
    n = int(SR * 0.6)
    a = np.pad(x[:n], (0, max(0, n - len(x))))[:n] * np.hanning(n)
    sp = np.abs(np.fft.rfft(a, 1 << 16)) ** 2
    fr = np.fft.rfftfreq(1 << 16, 1 / SR)
    out = np.array([10 * np.log10(sp[(fr >= c / 2 ** (1 / 6)) & (fr < c * 2 ** (1 / 6))].mean() + 1e-20) for c in BANDS])
    return out - out.max()


def eq_apply(x, gains_db):
    """周波数ごとに音量を変える（1/3オクターブの値をなめらかにつないで）"""
    n = 1 << int(np.ceil(np.log2(len(x) + SR)))
    X = np.fft.rfft(x, n)
    fr = np.fft.rfftfreq(n, 1 / SR)
    g = np.interp(np.log2(np.maximum(fr, 20)), np.log2(BANDS), gains_db)
    return np.fft.irfft(X * 10 ** (g / 20), n)[:len(x)]


def env_match(x, env):
    """音の消え方をお手本に合わせる"""
    on = int(np.argmax(np.abs(x) > np.abs(x).max() * 0.1))
    rms = np.sqrt(np.convolve(x ** 2, np.ones(1323) / 1323, mode='same')) + 1e-9
    cur = 20 * np.log10(rms / rms.max())
    t = np.maximum(0, np.arange(len(x)) - on) / SR
    tgt = np.interp(t, [a for a, _ in env], [b for _, b in env])
    g = np.clip(tgt - cur, -45, 10)
    g[:on + int(SR * 0.03)] = 0                       # 叩いた瞬間はそのまま
    g = np.convolve(g, np.ones(2205) / 2205, mode='same')
    return x * 10 ** (g / 20)


def refmatch(parts, ref, env, hi_cap=2500, keep_ref_file=None, rate=1.0):
    """録音を重ねて、お手本の音色と消え方に合わせる。音色の補正は一番強いテイクで決めて、全部の強さに同じだけかける"""
    eq = {}
    def mix(x):
        x = resample(x, rate)
        a = int(np.argmax(np.abs(x) > np.abs(x).max() * 0.05)); pk = np.abs(x).max() or 1
        for repo, path, r, g in parts:
            y = resample(load(fetch(repo, [path])[0]), r)
            y = y[int(np.argmax(np.abs(y) > np.abs(y).max() * 0.05)):] / (np.abs(y).max() or 1) * pk * g
            if a + len(y) > len(x): x = np.concatenate([x, np.zeros(a + len(y) - len(x))])
            x[a:a + len(y)] += y
        return x
    def post(x, li, nl):
        if 'g' not in eq:
            base = mix(load(fetch(keep_ref_file[0], [keep_ref_file[1]])[0]))
            B = np.array(BANDS); mid = (B > 100) & (B < 1000)
            g = np.zeros(len(B))
            for _ in range(4):   # 合わせて、測り直して、また合わせる
                y = env_match(eq_apply(base, g), env)
                d = np.array(ref) - band_curve(y[int(np.argmax(np.abs(y) > np.abs(y).max() * 0.1)):])
                d -= d[mid].mean()
                g = np.clip(g + 0.8 * d, -30, 14)
                g[B > hi_cap] = np.maximum(g[B > hi_cap], -10)   # バチの「カッ」は少し残す
            eq['g'] = g
        x = mix(x)
        sub = np.where(np.array(BANDS) < 56, -12.0, 0.0)          # 弱く叩いた録音に残る、低すぎるうなりを切る
        x = eq_apply(x, eq['g'] + sub)
        return env_match(x, env)
    return post


def flam(inner, gap=0.055, g=0.55):
    """2回続けて叩く音（チチン・バタッ）：弱い1打目のすぐ後に本打ち"""
    def post(x, li, nl):
        x = inner(x, li, nl) if inner else x
        d = int(SR * gap)
        out = np.zeros(len(x) + d)
        out[:len(x)] += x * g
        out[d:] += x
        return out
    return post


def clip(start, length, rate=1.0, tau=None, fade_in=0.004):
    """長い録音から1打ぶんを切り出す（start 秒から length 秒）"""
    def post(x, li, nl):
        x = x[int(SR * start):int(SR * (start + length))].copy()
        n = int(SR * fade_in); x[:n] *= np.linspace(0, 1, n)
        x = resample(x, rate)
        if tau:
            x = x * np.exp(-np.arange(len(x)) / SR / tau)
        return x
    return post


def trash(rate=1.0, tau=None, drive=0.0, hp=0):
    """シンバルの加工：チャイナ（ガシャッと汚れた音）、スプラッシュ（小さく短い）、スタック用"""
    def post(x, li, nl):
        x = resample(x, rate)
        p = np.abs(x).max() or 1
        if hp:  # 低い成分を少し削る
            x = x - np.convolve(x, np.ones(hp) / hp, mode='same')
        if drive:
            x = np.tanh(drive * x / p) / np.tanh(drive) * p
        if tau:
            on = int(np.argmax(np.abs(x) > p * 0.05))
            t = np.arange(len(x)) / SR
            x = x * np.exp(-np.maximum(0, t - on / SR) / tau)
        return x
    return post


SPEC = {
    # ドラムセット（Virtuosity Drums、複数マイクを混ぜる）
    'kit.kick':  kit('kick', 'snoff', 'kick', max_s=1.2),
    'kit.snare': kit('snare', 'center', 'snare', max_s=1.2),
    'kit.rim':   kit('snare', 'rimshot', 'snare', max_s=1.2),
    'kit.xstick': kit('snare', 'crossstick', 'snare', max_s=0.6),
    'kit.hhC':   kit('hh', 'closed', 'cym', max_s=0.6),
    'kit.hhO':   kit('hh', 'open', 'cym', max_s=2.5),
    'kit.hhP':   kit('hh', 'pedal', 'cym', max_s=0.5),
    'kit.tom1':  kit('htom', 'center', 'tom', max_s=2.0),
    'kit.tom3':  kit('ltom', 'center', 'tom', max_s=2.5),
    'kit.crash': kit('crash', 'crash', 'cym', max_s=4.5),
    'kit.ride':  kit('ride', 'ride', 'cym', max_s=4.0),
    'kit.bell':  kit('ride', 'bell', 'cym', max_s=4.0),
    # 要塞ドラム用のシンバル
    # ── キットの種類 ──
    'kitR.kick':  kit('kick', 'snoff', ROOM['kick'], max_s=1.8),
    'kitR.snare': kit('snare', 'center', ROOM['snare'], max_s=1.8),
    'kitR.rim':   kit('snare', 'rimshot', ROOM['snare'], max_s=1.8),
    'kitR.xstick': kit('snare', 'crossstick', ROOM['snare'], max_s=1.0),
    'kitR.hhC':   kit('hh', 'closed', ROOM['cym'], max_s=1.0),
    'kitR.hhO':   kit('hh', 'open', ROOM['cym'], max_s=3.0),
    'kitR.hhP':   kit('hh', 'pedal', ROOM['cym'], max_s=0.8),
    'kitR.tom1':  kit('htom', 'center', ROOM['tom'], max_s=2.5),
    'kitR.tom3':  kit('ltom', 'center', ROOM['tom'], max_s=3.0),
    'kitR.crash': kit('crash', 'crash', ROOM['cym'], max_s=5.0),
    'kitR.ride':  kit('ride', 'ride', ROOM['cym'], max_s=4.5),
    'kitR.bell':  kit('ride', 'bell', ROOM['cym'], max_s=4.5),
    'kitT.kick':  kit('kick', 'snoff', TIGHT['kick'], max_s=0.6),
    'kitT.snare': kit('snare', 'center', TIGHT['snare'], max_s=0.6),
    'kitT.rim':   kit('snare', 'rimshot', TIGHT['snare'], max_s=0.7),
    'kitT.xstick': kit('snare', 'crossstick', TIGHT['snare'], max_s=0.4),
    'kitT.hhC':   kit('hh', 'closed', TIGHT['cym'], max_s=0.4),
    'kitT.hhO':   kit('hh', 'open', TIGHT['cym'], max_s=1.8),
    'kitT.hhP':   kit('hh', 'pedal', TIGHT['cym'], max_s=0.4),
    'kitT.tom1':  kit('htom', 'center', TIGHT['tom'], max_s=1.0),
    'kitT.tom3':  kit('ltom', 'center', TIGHT['tom'], max_s=1.3),
    'kitT.crash': kit('crash', 'crash', TIGHT['cym'], max_s=3.0),
    'kitT.ride':  kit('ride', 'ride', TIGHT['cym'], max_s=3.0),
    'kitT.bell':  kit('ride', 'bell', TIGHT['cym'], max_s=3.0),
    # ビンテージ：別のスネア・大きな胴のバスドラム・別のタム（VCSL）。シンバルはスタジオのまま
    'kitV.kick':  VC(r'/Bass Drum 1/BDrumNew_hit_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.6),
    'kitV.snare': VC(r'/Snare Drum, Modern 2/Snare3M_HitSN_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.0),
    'kitV.rim':   VC(r'/Snare Drum, Modern 3/Snare4_rimshot_v(?P<v>\d)_rr(?P<r>\d)\w*\.wav$', max_s=1.0),
    'kitV.xstick': VC(r'/Snare Drum, Modern 2/Snare3M_Xstick_v(?P<v>\d)_rr(?P<r>\d)\w*\.wav$', max_s=0.6),
    'kitV.tom1':  VC(r'/Tom 1/Stick/TomH_HitS_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.8),
    'kitV.tom3':  VC(r'/Tom 2/Stick/TomL_HitS_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=2.2),
    'fort.crash2': kit('flatride', 'crash', 'cym', max_s=4.0),
    'fort.china': dict(kit('crash', 'crash', 'cym', max_s=3.0), post=trash(rate=0.82, tau=1.1, drive=2.6, hp=6)),
    'fort.splash': dict(kit('crash', 'crash', 'cym', max_s=1.4), post=trash(rate=1.75, tau=0.45, hp=4)),
    'fort.stack': dict(kit('hh', 'open', 'cym', max_s=0.8), post=trash(rate=0.9, tau=0.16, drive=3.0)),
    # ティンバレス（Virtuosity）
    'timb.hi':   VP(r'perc/oh/timbales/timb13_vl(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=2.0),
    'timb.lo':   VP(r'perc/oh/timbales/timb14_vl(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=2.0),
    'timb.bellL': VC(r'/Cowbells/(?:[^/]+/)?Cowbell2_Normal_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.5),
    'timb.bellH': VC(r'/Cowbells/(?:[^/]+/)?Cowbell1_Normal_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.5),
    # コンガ・ボンゴ（VCSL / Virtuosity）
    'conga.qO':  VC(r'/Conga/(?:[^/]+/)?Quinto_HitN_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.5),
    'conga.qS':  VC(r'/Conga/(?:[^/]+/)?Quinto_HitFM1_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.0),
    'conga.cO':  VC(r'/Conga/(?:[^/]+/)?Conga_HitN_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.5),
    'conga.cS':  VC(r'/Conga/(?:[^/]+/)?Conga_HitFM_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.0),
    'conga.tO':  VC(r'/Conga/(?:[^/]+/)?Tumba_HitN_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.8),
    'conga.tS':  VC(r'/Conga/(?:[^/]+/)?Tumba_HitFM_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.0),
    'conga.cB':  VP(r'perc/close/conga/Conga_17_HitHM1_(?P<v>\d+_\d+)_rr(?P<r>\d)_Close\.wav$', max_s=0.8, vel_order=['1_70', '71_127']),
    'bongo.mO':  VC(r'/Bongos/(?:[^/]+/)?BongoH_Hit1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.0),
    'bongo.mS':  VC(r'/Bongos/(?:[^/]+/)?BongoH_HitMuted1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.7),
    'bongo.hO':  VC(r'/Bongos/(?:[^/]+/)?BongoL_Hit1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.0),
    'bongo.hS':  VC(r'/Bongos/(?:[^/]+/)?BongoL_HitMuted2_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.7),
    # カホン（VCSL：叩き方3種類。下で音の高さを調べてベース／スラップに振り分け）
    # カホン（Karoryfer「Gogodze Phu Vol I」CC0）：前の面を5か所＋横2種＋響き線を外した音。前のマイクと後ろのマイクを混ぜる
    'cajon.bass':  dict(KAR(r'cajon/cnd/cajon_sl2_vl(?P<v>\d)_rr(?P<r>\d)_cnd\.wav$', layers=4), mix=CAJ_MIX),
    'cajon.low':   dict(KAR(r'cajon/cnd/cajon_sl1_vl(?P<v>\d)_rr(?P<r>\d)_cnd\.wav$', layers=4), mix=CAJ_MIX),
    'cajon.tone':  dict(KAR(r'cajon/cnd/cajon_sl3_vl(?P<v>\d)_rr(?P<r>\d)_cnd\.wav$', layers=4), mix=CAJ_MIX),
    'cajon.top':   dict(KAR(r'cajon/cnd/cajon_sl4_vl(?P<v>\d)_rr(?P<r>\d)_cnd\.wav$', layers=4), mix=CAJ_MIX),
    'cajon.slap':  dict(KAR(r'cajon/cnd/cajon_sl5_vl(?P<v>\d)_rr(?P<r>\d)_cnd\.wav$', layers=4), mix=CAJ_MIX),
    'cajon.ghost': dict(KAR(r'cajon/cnd/cajon_sl4_vl(?P<v>[12])_rr(?P<r>\d)_cnd\.wav$', layers=2, rrs=3), mix=CAJ_MIX),
    'cajon.side':  dict(KAR(r'cajon/cnd/cajon_sl6_rr(?P<r>\d)_cnd\.wav$', rrs=4), mix=CAJ_MIX),
    'cajon.side2': dict(KAR(r'cajon/cnd/cajon_sl7_vl(?P<v>\d)_rr(?P<r>\d)_cnd\.wav$'), mix=CAJ_MIX),
    'cajon.cBass': dict(KAR(r'cajon/cnd/cajon_sr1_vl(?P<v>\d)_rr(?P<r>\d)_cnd\.wav$', layers=4), mix=CAJ_MIX),
    'cajon.cTone': dict(KAR(r'cajon/cnd/cajon_sr2_vl(?P<v>\d)_rr(?P<r>\d)_cnd\.wav$', layers=4), mix=CAJ_MIX),
    # 吹奏楽（VCSL）
    'orch.bd':   VC(r'/Bass Drum 2/(?:[^/]+/)?bassdrum_hit_(?P<v>pp|mp|mf|f|ff)(?P<r>\d?)\.wav$', vel_order=['pp', 'mp', 'mf', 'f', 'ff'], layers=4, max_s=4.5),
    'orch.bdEdge': VC(r'/Bass Drum 1/(?:[^/]+/)?BDrumNew_hit_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=3.5),
    'orch.sn':   VC(r'/Snare Drum, Rope Tension/(?:[^/]+/)?RopeSnare_hi_sn_Main_vl(?P<v>\d)_rr(?P<r>\d)\.wav$', layers=4, max_s=1.2),
    'orch.snRim': VC(r'/Snare Drum, Modern 3/(?:[^/]+/)?Snare4_rimshot_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.2),
    'orch.cym':  VC(r'/Clash Cymbals 1/(?:[^/]+/)?cymbal_crash1_(?P<v>pp|mp|mf|ff)(?P<r>\d)\.wav$', vel_order=['pp', 'mp', 'mf', 'ff'], layers=4, max_s=6.0),
    # 小物（VCSL / Virtuosity）
    'perc.tri':  VP(r'perc/close/triangle/Triangle1_Hit_v(?P<v>\d)_rr(?P<r>\d)_Close\.wav$', max_s=6.0),
    'perc.triMute': VP(r'perc/close/triangle/Triangle1_HitM_v(?P<v>\d)_rr(?P<r>\d)_Close\.wav$', max_s=0.6),
    'perc.tambHit': VC(r'/Tambourine 1/(?:[^/]+/)?Tamb1_Hit_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.2),
    'perc.tambShake': VC(r'/Tambourine 1/(?:[^/]+/)?Tamb1_Shake_rr(?P<r>\d)_Mid\.wav$', max_s=1.2),
    'perc.shakeA': VC(r'/Shaker, Small/(?:[^/]+/)?Mid_ShakerHighFaster_Down_rr(?P<r>\d)\.wav$', max_s=0.5),
    'perc.shakeB': VC(r'/Shaker, Small/(?:[^/]+/)?Mid_ShakerHighFaster_Up_rr(?P<r>\d)\.wav$', max_s=0.5),
    'perc.cowbell': VC(r'/Cowbells/(?:[^/]+/)?Cowbell1_Normal_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.5),
    'perc.cowbellM': VC(r'/Cowbells/(?:[^/]+/)?Cowbell1_Muted_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.6),
    'perc.agogoHi': VP(r'perc/close/agogo/Agogo_High_v(?P<v>\d)_rr(?P<r>\d)_Close\.wav$', max_s=1.5),
    'perc.agogoLo': VP(r'perc/close/agogo/Agogo_Low_v(?P<v>\d)_rr(?P<r>\d)_Close\.wav$', max_s=1.5),
    'perc.claves': VC(r'/Claves/(?:[^/]+/)?Claves1_Hit_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.6),
    'perc.wbHi': VP(r'perc/oh/woodblock/woodblock_hi_vl(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=0.6),
    'perc.wbLo': VP(r'perc/oh/woodblock/woodblock_lo_vl(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=0.6),
    'perc.guiroTick': VC(r'/Guiro/(?:[^/]+/)?Guiro_Hit_rr(?P<r>\d)_Mid\.wav$', max_s=0.4),
    'perc.guiroLong': VC(r'/Guiro/(?:[^/]+/)?guiro_(?P<r>long2?)\.wav$', max_s=1.5),
    'perc.gong': VC(r'/Gong 1/(?:[^/]+/)?gong_(?P<v>p|mf|f|fff)\.wav$', vel_order=['p', 'mf', 'f', 'fff'], layers=4, max_s=9.0),
    'perc.gongEdge': VC(r'/Gong 2/(?:[^/]+/)?hit_(?P<v>light|full)(?P<r>\d)\.mp3$', vel_order=['light', 'full'], max_s=8.0),
    # 和太鼓（近い太鼓の録音を加工）
    # 大太鼓：硬いバチで叩いたティンパニ（大きな皮・長い「ドーン」）を低くして、木のバチの当たりと胴の鳴りを重ねる
    'wa.odaiko': dict(VS(r'giant/mallet/EthnicLargeMallet_hit_(?P<v>pp|mf|f|ff)_(?P<r>\d)\.wav$', vel_order=['pp', 'mf', 'f', 'ff'], layers=3, max_s=3.0),
                      post=refmatch([('vcsl', VSN + 'Timpani 1/Hit/Timpani1_Hit_v4_rr1_Sum.wav', 1.0, 0.55),
                                     ('vsco', 'VSCO 1 Percussion/drums/other/ethnic/giant/sticks/EthnicLargeSticks_hit_fff_1.wav', 1.3, 0.45)],
                                    ODAIKO_REF, ODAIKO_ENV, rate=1.15,
                                    keep_ref_file=('vsco', 'VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_1.wav'))),
    'wa.odaikoEdge': dict(VC(r'/Bass Drum 1/(?:[^/]+/)?BDrumNew_hit_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=3.5),
                          post=taiko(rate=0.72, click=0.55, drive=1.7, tau=0.9, freqs=(700, 1200, 2100))),
    'wa.nagado': dict(VC(r'/Tom 2/Stick/TomL_HitS_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=3.5),
                      post=blend(0.86, [('vsco', 'VSCO 1 Percussion/drums/other/ethnic/giant/sticks/EthnicLargeSticks_hit_fff_1.wav', 0.95, 0.8), ('vcsl', 'Membranophones/Struck Membranophones/Bass Drum 2/bassdrum_hit_ff.wav', 1.5, 0.4)],
                                 click=0.38, drive=1.9, freqs=(780, 1320, 2300), body=(92, 0.9, 0.3))),
    'wa.nagadoEdge': dict(VC(r'/Tom 2/Stick/TomL_HitS_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.5),
                          post=taiko(rate=0.95, click=0.6, drive=1.6, tau=0.32, freqs=(820, 1400, 2450))),
    # 締太鼓：スティックで叩いたタムをぐっと張った高さにして、短く乾いた「カン」にする（金属の響きが出ないように）
    'wa.shime': dict(VP(r'(?P<r>mid|oh)/htom/(?:mid|oh)_htom_center_vl(?P<v>\d+)\.flac$', max_s=1.0),
                     post=blend(2.1, [('vsco', 'VSCO 1 Percussion/drums/other/ethnic/giant/EthnicLargeStick_rimshot_1.wav', 2.0, 0.25)],
                                click=0.5, drive=1.8, tau=0.2, freqs=(1800, 3100, 4800), body=(390, 0.15, 0.25))),
    'wa.odaikoFuchi': dict(VP(r'perc/oh/woodblock/woodblock_lo_vl(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=0.6), post=shaped(rate=0.5, tau=0.07)),
    'wa.nagadoFuchi': dict(VP(r'perc/oh/woodblock/woodblock_lo_vl(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=0.5), post=shaped(rate=0.6, tau=0.06)),
    'wa.shimeFuchi': dict(VP(r'perc/oh/woodblock/woodblock_hi_vl(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=0.4), post=shaped(rate=0.8, tau=0.04)),
    'wa.kane': dict(VC(r'/Anvil/(?:[^/]+/)?Anvil_Hit1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=2.0), post=shaped(rate=1.15)),
    'wa.kaneMute': dict(VC(r'/Anvil/(?:[^/]+/)?Anvil_Hit1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.4), post=shaped(rate=1.15, tau=0.045)),
    # ティンパニ（VCSL Timpani 1：5台）
    **{f'timp.{d}': VC(rf'/Timpani 1/Hit/Timpani{d}_Hit_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=5.0) for d in range(1, 6)},
    # 鍵盤・メロディ打楽器
    # マリンバ：VCSL のファイル名は実際の音より1オクターブ低く書かれている（C4 のファイル ＝ 実際は C5）ので、実際の高さの名前で登録する
    **{k[:-1] + str(int(k[-1]) + 1): v for k, v in pitched('mar', r'/Marimba/(?:[^/]+/)?Marimba_hit_Outrigger_{n}_(?P<v>soft|med|loud)_(?P<r>\d+)\.wav$', ['F1', 'C2', 'G2', 'B2', 'F3', 'C4', 'G4', 'B4', 'F5'], max_s=2.5, vel_order=['soft', 'med', 'loud']).items()},
    **pitched('xyl', r'/Xylophone/Medium Mallets/Xylo_Medium_{n}_(?P<v>pp|ff)_(?P<r>\d+)_far\.wav$', ['G4', 'C5', 'G5', 'C6', 'G6', 'C7'], max_s=1.5, vel_order=['pp', 'ff']),
    **pitched('vib', r'/Vibraphone/(?:Soft|Hard) Mallets/Vibes_(?P<v>(?:soft|hard)_{n}_v\d)_rr(?P<r>\d)_Main\.wav$', ['C3', 'E3', 'G3', 'B3', 'D4', 'F4', 'A4', 'C5', 'E5'], max_s=4.5, vel_order=['soft_{n}_v1', 'soft_{n}_v2', 'hard_{n}_v3']),
    **pitched('glk', r'/Glockenspiel/(?:[^/]+/)?glock_(?P<v>soft|medium|loud)_{n}_(?P<r>\d+)\.wav$', ['G4', 'C5', 'G5', 'C6', 'G6', 'C7'], max_s=3.0, vel_order=['soft', 'medium', 'loud']),
    **pitched('tb', r'/Tubular Bells 2/(?:[^/]+/)?TB_hit_{n}_v(?P<v>\d)_(?P<r>\d)\.wav$', ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5'], max_s=6.0),
    **pitched('bal', r'/Balafon/Traditional Mallet/EthnicXylo_tradM_{n}_vl(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', ['C#3', 'F3', 'C4', 'F4', 'C5', 'F5'], max_s=1.5),
    **pitched('kal', r'/Kalimba, Tanzania/(?:[^/]+/)?MBira3_pluck_Main_{n}_k(?P<r>\d+)(?:alt)?_50_100_rr\d\.wav$', ['C#4', 'D4', 'D#4', 'F4', 'G4', 'A#4', 'B4', 'C#5', 'E5', 'F#5', 'G#5', 'C#6'], max_s=3.0, rrs=1),
    # ワールド
    'dar.doum': WP(r'samples/Darbuka/doom_', max_s=1.2),
    'dar.tek': WP(r'samples/Darbuka/tak_', max_s=0.6),
    'dar.pa': WP(r'samples/Darbuka/pa_', max_s=0.6),
    'fd.L': VC(r'/Frame Drum/HDrumL_Hit_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=2.0),
    'fd.Lm': VC(r'/Frame Drum/HDrumL_HitMuted_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=0.8),
    'fd.S': VC(r'/Frame Drum/HDrumS_Hit_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.5),
    'fd.Sm': VC(r'/Frame Drum/HDrumS_HitMuted_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=0.6),
    'slit.hi': VC(r'/Slit Drum/LogDrumHi_MedM_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.5),
    'slit.lo': VC(r'/Slit Drum/LogDrumLo_MedM_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.5),
    # 小物2
    'p2.cast': WP(r'samples/Castanets/', max_s=0.4),
    'p2.mara': WP(r'samples/Maracas/01_', max_s=0.5),
    'p2.mara2': WP(r'samples/Maracas/02_', max_s=0.5),
    'p2.cabHit': VC(r'/Cabasa/Cabasa1_Hit_rr(?P<r>\d)_Mid\.wav$', max_s=0.6),
    'p2.cabRub': VC(r'/Cabasa/Cabasa1_Rub_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.2),
    'p2.sleighHit': VC(r'/Sleigh Bells/Sleighbells_Hit_rr(?P<r>\d)_Mid\.wav$', max_s=1.5),
    'p2.sleighShake': VC(r'/Sleigh Bells/sleighbell(?P<r>[12])_shake1\.wav$', max_s=1.5),
    'p2.vslap': VC(r'/Vibraslap/(?:[^/]+/)?vibraslap_rr(?P<r>\d)\.wav$', max_s=2.0),
    'p2.ratchet': VC(r'/Ratchet/Ratchet2_Fast_rr(?P<r>\d)_Mid\.wav$', max_s=2.0),
    'p2.ratchetTick': VC(r'/Ratchet/Ratchet2_Crank_v1_rr(?P<r>\d)_Mid\.wav$', max_s=0.3),
    'p2.slap': VC(r'/Slapstick/slapstick_(?:(?P<v>quiet)_)?rr(?P<r>\d)\.wav$', vel_order=['quiet', '0'], max_s=0.5),
    'p2.brake': VC(r'/Brake Drum/BrakeDrum2_Hammer3_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=2.5),
    'p2.btree': VC(r'/Bell Tree/(?:[^/]+/)?BellTree_Stroke_(?P<r>\d+)_Mid\.wav$', rrs=3, max_s=3.0),
    'p2.flex': VC(r'/Flexatone/flexatone_(?P<r>slap1|slap2|fast)\.wav$', rrs=3, max_s=2.0),
    'p2.anvil': VC(r'/Anvil/Anvil_Hit2_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.5),
    # サンバ（専用の録音が無いので、近い太鼓・小物の録音の高さと長さを変えて作る）
    'sb.surdo1': dict(VC(r'/Tom 2/Mallet/TomL_HitM_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=3.0), post=shaped(rate=0.58)),
    'sb.surdo1M': dict(VC(r'/Tom 2/Mallet/TomL_HitM_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.8), post=shaped(rate=0.58, tau=0.07)),
    'sb.surdo2': dict(VC(r'/Tom 2/Mallet/TomL_HitM_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=2.6), post=shaped(rate=0.7)),
    'sb.surdo2M': dict(VC(r'/Tom 2/Mallet/TomL_HitM_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.7), post=shaped(rate=0.7, tau=0.06)),
    'sb.caixa': dict(VC(r'/Snare Drum, Modern 2/Snare3M_HitSN_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.0), post=shaped(rate=1.12)),
    'sb.caixaRim': dict(VC(r'/Snare Drum, Modern 2/Snare3M_stick_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.5), post=shaped(rate=1.1)),
    'sb.repi': dict(VC(r'/Tom 1/Stick/TomH_HitS_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=2.0), post=shaped(rate=2.0)),
    'sb.repiRim': dict(VC(r'/Snare Drum, Modern 2/Snare3M_Xstick_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.5), post=shaped(rate=1.3)),
    'sb.repiSlap': dict(VC(r'/Bongos/BongoH_HitMuted1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.5), post=shaped(rate=0.9)),
    'sb.tamb': dict(VC(r'/Bongos/BongoH_Hit1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.7), post=shaped(rate=1.55, tau=0.09)),
    'sb.tambM': dict(VC(r'/Bongos/BongoH_HitMuted1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.4), post=shaped(rate=1.6, tau=0.035)),
    'sb.pandJ': VC(r'/Tambourine 2/Tamb2_Hit_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.0),
    'sb.pandShake': VC(r'/Tambourine 2/Tamb2_Shake_rr(?P<r>\d)_Mid\.wav$', max_s=1.0),
    'sb.pandG': dict(VC(r'/Frame Drum/HDrumS_Hit_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.2), post=shaped(rate=0.92)),
    'sb.pandT': dict(VC(r'/Frame Drum/HDrumS_HitMuted_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=0.5), post=shaped(rate=1.25, tau=0.05)),
    'sb.ganzaA': VC(r'/Shaker, Large/LShaker_Shake1D_rr(?P<r>\d)_Mid\.wav$', max_s=0.6),
    'sb.ganzaB': VC(r'/Shaker, Large/LShaker_Shake1U_rr(?P<r>\d)_Mid\.wav$', max_s=0.6),
    'sb.reco': dict(VC(r'/Guiro/(?:[^/]+/)?guiro_(?P<r>short\d?)\.wav$', rrs=5, max_s=0.8), post=shaped(rate=1.35)),
    'sb.recoTick': dict(VC(r'/Guiro/(?:[^/]+/)?Guiro_Hit_rr(?P<r>\d)_Mid\.wav$', max_s=0.3), post=shaped(rate=1.4)),
    'sb.apito': VC(r'/Ball Whistle/Main_BallWhistle_(?P<r>Short)-001\.wav$', max_s=1.0),
    'sb.apitoL': VC(r'/Ball Whistle/Main_BallWhistle_(?P<r>Long)-001\.wav$', max_s=3.0),
    # 日本の打楽器（専用の録音が無いので、近い楽器の録音を加工する。おりんは合成音）
    # 小鼓：本物の小鼓の演奏（Wikimedia Commons「Kotsuzumi demonstration 2019」CC BY 3.0）から1打ずつ切り出し
    'jp.kotsuPon': dict(repo='wmc', layers=pick('wmc', r'^kotsuzumi/pon_v(?P<v>\d)_rr(?P<r>\d)\.wav$', layers=2, rrs=3), max_s=0.7),
    'jp.kotsuTa': dict(repo='wmc', layers=pick('wmc', r'^kotsuzumi/ta_v(?P<v>\d)_rr(?P<r>\d)\.wav$', layers=1, rrs=4), max_s=0.6),
    'jp.ookawa': dict(VC(r'/Bongos/BongoH_HitMuted1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.6),
                      post=taiko(rate=1.35, click=0.8, drive=2.2, tau=0.07, freqs=(1750, 2700, 4100))),
    'jp.ookawaS': dict(VC(r'/Bongos/BongoH_HitMuted1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=0.4),
                       post=taiko(rate=1.2, click=0.4, drive=1.5, tau=0.045, freqs=(1600, 2500, 3800))),
    'jp.mokuL': dict(VS(r'Percussion/LogDrumLo_MedM_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=1.0), post=shaped(rate=2.1, tau=0.16)),
    'jp.mokuS': dict(VS(r'Percussion/LogDrumHi_MedM_v(?P<v>\d)_rr(?P<r>\d)_Sum\.wav$', max_s=0.8), post=shaped(rate=3.0, tau=0.11)),
    'jp.suzu': dict(VC(r'/Sleigh Bells/Sleighbells_Hit_rr(?P<r>\d)_Mid\.wav$', max_s=1.5), post=shaped(rate=1.15)),
    'jp.suzuShake': dict(VC(r'/Sleigh Bells/sleighbell(?P<r>[12])_shake1\.wav$', max_s=1.6), post=shaped(rate=1.15)),
    'jp.chappa': dict(VC(r'/Finger Cymbals/(?P<r>Fing_Cymb)\.wav$', max_s=4.0), post=shaped(rate=0.55)),
    'jp.chappaM': dict(VC(r'/Finger Cymbals/(?P<r>Fing_Cymb)\.wav$', max_s=0.5), post=shaped(rate=0.55, tau=0.07)),
    # 拍子木：クラベスを低くして響きを出し、木の当たり音を重ねる
    # ── 電子音だったものを本物の録音に置き換え ──
    # ジェンベ：VSCO-2-CE の民族太鼓（手で叩いた録音）とコンガのスラップ
    'djembe.bass': dict(VS(r'/giant/hand/EthnicLargeHand_hit_(?P<v>pp|mp|ff)_(?P<r>\d)\.wav$', vel_order=['pp', 'mp', 'ff'], max_s=1.2), post=shaped(rate=0.78)),
    'djembe.tone': dict(VS(r'/congo/open/ethnicHighOpen_hit_(?P<v>f)_(?P<r>\d)\.wav$', max_s=0.9), post=shaped(rate=1.45)),
    'djembe.slap': dict(DS(r'/quinto_slap_v(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=0.6), post=shaped(rate=1.25, tau=0.12)),
    # ドゥンドゥン：大きな民族太鼓をスティックで叩いた録音
    'djembe.dunO': dict(VS(r'/giant/sticks/EthnicLargeSticks_hit_(?P<v>pp|mf|fff)_(?P<r>\d)\.wav$', vel_order=['pp', 'mf', 'fff'], max_s=1.8), post=shaped(rate=0.85)),
    'djembe.dunM': dict(VS(r'/giant/sticks/EthnicLargeSticks_hit_(?P<v>pp|mf|fff)_(?P<r>\d)\.wav$', vel_order=['pp', 'mf', 'fff'], max_s=0.5), post=shaped(rate=0.85, tau=0.06)),
    'djembe.bell': dict(DS(r'/campana_bongo_v(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=1.2), post=shaped(rate=0.92)),
    # ティンバレス：リムショットとパイラ（胴を叩く）
    'timb.hiRim': dict(DS(r'/timb_rim_v(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=1.6), post=shaped(rate=1.1)),
    'timb.loRim': dict(DS(r'/timb_rim_v(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=1.8), post=shaped(rate=0.86)),
    'timb.paila': DS(r'/cascara_v(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=0.6),
    # コンガ：手のひらで低音（ベース）
    'conga.qB': dict(DS(r'/tumba_mute_v(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=0.6), post=shaped(rate=1.18)),
    'conga.tB': dict(DS(r'/tumba_mute_v(?P<v>\d)_rr(?P<r>\d)\.wav$', max_s=0.6), post=shaped(rate=0.95)),
    # りん：VCSL のハンドチャイム（金属を打った長い響き）＋ネパールの鈴の当たり音
    'jp.rinL': dict(VC(r'/Hand Chimes/sus_C4_r(?P<r>\d+)_main\.wav$', max_s=6), post=layered(0.995, 'Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_3.wav', og=0.35, orate=0.5)),
    'jp.rinS': dict(VC(r'/Hand Chimes/sus_C5_r(?P<r>\d+)_main\.wav$', max_s=5), post=layered(0.94, 'Idiophones/Struck Idiophones/Hand Bells, Nepalese/HB_3.wav', og=0.3, orate=0.8)),
    # 雅楽：鉦鼓（しょうこ）＝小さな青銅の皿を角の撥で打つ「チン」「チチン」
    'gagaku.shoko': dict(VC(r'/Anvil/(?:[^/]+/)?Anvil_Hit1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=3.5), post=shaped(rate=0.95, tau=1.1)),
    'gagaku.shoko2': dict(VC(r'/Anvil/(?:[^/]+/)?Anvil_Hit1_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=3.5), post=flam(shaped(rate=0.95, tau=1.1), gap=0.07, g=0.5)),
    # 歌舞伎：ツケ＝板を2本の木で打つ「バッ」「バタッ」
    'kabuki.tsuke': dict(VC(r'/Slapstick/slapstick_rr(?P<r>\d)\.wav$', max_s=0.6),
                         post=layered(0.86, 'Idiophones/Struck Idiophones/Woodblock/wood_click_f_rr1.wav', og=0.45, orate=0.55)),
    'kabuki.tsuke2': dict(VC(r'/Slapstick/slapstick_rr(?P<r>\d)\.wav$', max_s=0.6),
                          post=flam(layered(0.86, 'Idiophones/Struck Idiophones/Woodblock/wood_click_f_rr1.wav', og=0.45, orate=0.55), gap=0.06, g=0.6)),
    # 歌舞伎：本釣鐘（ほんつりがね）＝お寺の鐘を小さくしたもの「ゴーン」。Wikimedia Commons の梵鐘の録音（CC BY-SA）
    'kabuki.kane': dict(repo='wmc', layers=[['Bonsyou5599.ogg']], max_s=9.0, post=clip(1.86, 14, rate=1.6, tau=4.0)),  # 本物の梵鐘（長命寺）を小さい鐘の高さに
    'perc.hyoshigi': dict(VC(r'/Claves/Claves1_Hit_v(?P<v>\d)_rr(?P<r>\d)_Mid\.wav$', max_s=1.0),
                          post=layered(1.5, 'Idiophones/Struck Idiophones/Woodblock/wood_click_f_rr1.wav', og=0.5, orate=1.4, tau=0.3)),  # 高く鋭い「カーン」
    'perc.chimes': VC(r'/Mark Trees/(?:[^/]+/)?windchimes_(?P<r>asc1|desc1|random|slowAsc1|slowDesc1)\.wav$', rrs=5, max_s=4.0),
}


def process(spec):
    """読み込み → マイクを混ぜる → 頭の無音を削る → 尻尾を切る。全テイクを同じ倍率で正規化して強弱を保つ"""
    out, repo = [], spec['repo']
    if spec.get('auto'):  # 強さの区別が無い素材：音の大きさで並べて、弱・中・強に分ける
        allx = [load(fetch(repo, [f])[0]) for row in spec['layers'] for f in row]
        allx.sort(key=lambda x: np.sqrt(np.mean(x[:int(SR * 0.2)] ** 2)))
        L, R = spec.get('auto_layers', 3), spec.get('rrs', 2)
        chunks = [allx[i * len(allx) // L:(i + 1) * len(allx) // L] for i in range(L)]
        spec = dict(spec, layers=[[None] * min(R, len(c)) for c in chunks if c])
        out = [c[len(c) // 2 - min(R, len(c)) // 2:][:min(R, len(c))] for c in chunks if c]
    for li, layer in enumerate([] if out else spec['layers']):
        row = []
        for path in layer:
            if spec.get('mix'):  # 同じテイクを別のマイクでも録った音を混ぜる（カホン：前のマイク＋後ろの穴のマイク）
                parts = [(load(fetch(repo, [path])[0]), 1.0)]
                for reps, g in spec['mix']:
                    p = path
                    for a, b in reps:
                        p = p.replace(a, b)
                    if p in files(repo):
                        parts.append((load(fetch(repo, [p])[0]), g))
                n = max(len(a) for a, _ in parts)
                x = np.zeros(n)
                for a, g in parts:
                    x[:len(a)] += a * g
            elif spec.get('mics'):
                parts = []
                for mic, g in spec['mics'].items():
                    p = path.replace('Samples/oh/', f'Samples/{mic}/').replace('/oh_', f'/{mic}_')
                    if p in files(repo):
                        parts.append((load(fetch(repo, [p])[0]), g))
                n = max(len(a) for a, _ in parts)
                x = np.zeros(n)
                for a, g in parts:
                    x[:len(a)] += a * g
            else:
                x = load(fetch(repo, [path])[0])
            if spec.get('post'):
                x = spec['post'](x, li, len(spec['layers']))
            row.append(x)
        out.append(row)
    peak = max(np.abs(x).max() for row in out for x in row) or 1
    res = []
    for row in out:
        r2 = []
        for x in row:
            x = x * (0.89 / peak)
            p = np.abs(x).max()
            on = int(np.argmax(np.abs(x) > p * 0.05))
            x = x[max(0, on - int(SR * 0.002)):]
            env = np.convolve(np.abs(x), np.ones(512) / 512, mode='same')
            loud = np.nonzero(env > p * 0.002)[0]
            end = min(len(x), (loud[-1] if len(loud) else len(x)) + int(SR * 0.02), int(SR * spec.get('max_s', 3)))
            x = x[:end].copy()
            fade = min(int(SR * 0.04), len(x))
            x[len(x) - fade:] *= np.linspace(1, 0, fade)
            r2.append(x)
        res.append(r2)
    return res


def centroid(x):
    s = np.abs(np.fft.rfft(x[:SR // 4]))
    f = np.fft.rfftfreq(len(x[:SR // 4]), 1 / SR)
    return float((s * f).sum() / (s.sum() or 1))


def write_mp3(x, dst):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    pcm = np.clip(x, -1, 1).astype(np.float32).tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', dst], input=pcm, check=True)


# 効果音ラボ（https://soundeffect-lab.info/）の音。アプリの中で使うのは自由だが、音のファイルを配るのは禁止。
# だから公開の GitHub には入れない：元の音は ../ext/wikimedia/user/ に置き（Git の外）、
# tools/private_sounds.sh が samples/private/ と js/samples-private.js（どちらも .gitignore）を作る
PRIVATE_SPEC = {
    'wa.nagado': lambda: dict(repo='wmc', layers=pick('wmc', r'^user/nagado_rr(?P<r>\d)\.wav$', layers=1, rrs=2), max_s=3.5),
    'wa.nagadoFuchi': lambda: dict(repo='wmc', layers=pick('wmc', r'^user/fuchi_rr(?P<r>\d)\.wav$', layers=1, rrs=2), max_s=0.6),
    'jp.kotsuPon': lambda: dict(repo='wmc', layers=pick('wmc', r'^kotsuzumi/pon_v(?P<v>\d)_rr(?P<r>\d)(?:_user)?\.wav$', layers=2, rrs=4), max_s=0.7),
}
if os.environ.get('PRIVATE_SOUNDS'):
    SPEC.update({k: f() for k, f in PRIVATE_SPEC.items()})

def main():
    only = set(sys.argv[1:])
    result = {}
    for sid, spec in SPEC.items():
        if only and sid not in only:
            continue
        audio = process(spec)
        result[sid] = audio
        print(f'{sid:16s} layers={len(audio)} takes={[len(r) for r in audio]}')
    mp = {}
    for sid, audio in result.items():
        name = sid.replace('.', '/')
        mp[sid] = []
        for li, row in enumerate(audio):
            paths = []
            for ri, x in enumerate(row):
                rel = f'samples/{name}_{li + 1}{chr(97 + ri)}.mp3'
                write_mp3(x, os.path.join(ROOT, rel))
                paths.append(rel)
            mp[sid].append(paths)
    tabla = {
        'tabla.na': [['samples/tabla/na.mp3', 'samples/tabla/na_sharp.mp3', 'samples/tabla/tas.mp3']],
        'tabla.tin': [['samples/tabla/na-open.mp3']],
        'tabla.tun': [['samples/tabla/tun.mp3', 'samples/tabla/tun_2.mp3', 'samples/tabla/tun_3.mp3']],
        'tabla.te': [['samples/tabla/te.mp3', 'samples/tabla/te_2.mp3', 'samples/tabla/te_middlefinger.mp3']],
        'tabla.re': [['samples/tabla/re.mp3', 'samples/tabla/te_ne.mp3']],
        'tabla.ge': [['samples/tabla/ghe.mp3', 'samples/tabla/ghe_2.mp3', 'samples/tabla/ghe_3.mp3', 'samples/tabla/ghe_4.mp3']],
        'tabla.ka': [['samples/tabla/ke.mp3', 'samples/tabla/ke_2.mp3', 'samples/tabla/ke_3.mp3']],
        'tabla.dha': [['samples/tabla/dhec.mp3']],
    }
    old = {}
    p = os.path.join(ROOT, 'js/samples-map.js')
    if only and os.path.exists(p):
        old = json.loads(open(p).read().split('=', 1)[1].rstrip().rstrip(';'))
        old = {k: v for k, v in old.items() if all(os.path.exists(os.path.join(ROOT, q)) for r in v for q in r)}  # ファイルが無くなった音は消す
    old.update(mp)
    old.update(tabla)
    with open(p, 'w') as f:
        f.write('// 自動生成（tools/build_samples.py）。音の名前 → [強さの段階][別テイク] の録音ファイル\n')
        f.write('const SAMPLES = ' + json.dumps(old, ensure_ascii=False, indent=1) + ';\n')
    total = sum(os.path.getsize(os.path.join(ROOT, q)) for v in old.values() for r in v for q in r)
    print(f'{len(old)} sounds, {sum(len(r) for v in old.values() for r in v)} files, {total / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
