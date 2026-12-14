"""Record Eli's Explorer narration with the Kokoro neural voice (open source, Apache-2.0).

    node scripts/voice-lines.mjs > /tmp/lines.json
    python3 scripts/record_voice.py /tmp/lines.json public/explore/voice --model-dir /home/claude/tts [--eli 'ˈiːlaɪ'] [--voice bf_emma]

Only sentences without a recording are made, so re-running after adding content is quick.
Sentences with the name Eli are skipped until --eli gives the phonemes for how his family says it.
"""
import argparse, json, os, re, subprocess, sys, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro
from kokoro_onnx.tokenizer import Tokenizer

# How to say names the voice would read oddly (only the sound changes; the text on screen stays the same)
SAY = [(r'\bIC 1101\b', 'I C eleven oh one'), (r'\bTON 618\b', 'Ton six eighteen'), (r'\bStephenson 2-18\b', 'Stephenson two eighteen'),
       (r'\bM87-star\b', 'M eighty-seven star'), (r'\bCygnus X-1\b', 'Cygnus X one'), (r'\bVY Canis\b', 'V Y Canis'), (r'\bUY Scuti\b', 'U Y Scuti'),
       (r'\bT-rex', 'T rex'), (r'ʻ?Oumuamua', 'Oh-moo-ah-moo-ah'), (r'\bGN-z11\b', 'G N z eleven'), (r'\bWR 102\b', 'W R one oh two'), (r'\bSh2-308\b', 'Sharpless two three oh eight')]

ap = argparse.ArgumentParser()
ap.add_argument('lines'); ap.add_argument('out'); ap.add_argument('--model-dir', default='.')
ap.add_argument('--voice', default='bf_emma'); ap.add_argument('--speed', type=float, default=0.95); ap.add_argument('--eli')
ap.add_argument('--redo-eli', action='store_true')
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
k = Kokoro(os.path.join(a.model_dir, 'kokoro-v1.0.int8.onnx'), os.path.join(a.model_dir, 'voices-v1.0.bin'))
tok = Tokenizer()
lines = json.load(open(a.lines))
ELI = re.compile(r'\bEli\b')

def synth(text):
    for pat, rep in SAY: text = re.sub(pat, rep, text)
    if ELI.search(text):
        parts = ELI.split(text)
        ph = (' ' + a.eli + ' ').join(tok.phonemize(p, lang='en-gb').strip() if p.strip() else '' for p in parts)
        return k.create(re.sub(r'\s+', ' ', ph).strip(), voice=a.voice, speed=a.speed, lang='en-gb', is_phonemes=True)
    return k.create(text, voice=a.voice, speed=a.speed, lang='en-gb')

todo = [l for l in lines if (a.eli or not ELI.search(l['text'])) and (not os.path.exists(os.path.join(a.out, l['key'] + '.mp3')) or (a.redo_eli and ELI.search(l['text'])))]
print(f'{len(todo)} to record of {len(lines)}', flush=True)
tmp = tempfile.mkdtemp()
for n, l in enumerate(todo):
    try:
        s, sr = synth(l['text'])
        wav = os.path.join(tmp, 'x.wav'); sf.write(wav, s, sr)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-b:a', '48k', os.path.join(a.out, l['key'] + '.mp3')], check=True)
    except Exception as e:
        print('FAILED', l['text'], e, file=sys.stderr)
    if n % 25 == 0: print(n, l['text'][:60], flush=True)
have = sorted(f[:-4] for f in os.listdir(a.out) if re.fullmatch(r'[0-9a-f]{8}\.mp3', f))
json.dump({'voice': a.voice, 'keys': have}, open(os.path.join(a.out, 'index.json'), 'w'))
print('done', len(have), 'recordings', flush=True)
