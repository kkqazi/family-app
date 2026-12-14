"""Write public/explore/voice/index.json from the recordings present (skips a file still being written)."""
import json, os, re, sys, time
d = sys.argv[1] if len(sys.argv) > 1 else 'public/explore/voice'
now = time.time()
keys = sorted(f[:-4] for f in os.listdir(d) if re.fullmatch(r'[0-9a-f]{8}\.mp3', f) and now - os.path.getmtime(os.path.join(d, f)) > 15)
json.dump({'voice': 'bf_emma', 'keys': keys}, open(os.path.join(d, 'index.json'), 'w'))
print(len(keys), 'recordings indexed')
