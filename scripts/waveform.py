"""Compute the waveform of the site's music once (peaks per slice), for the Now playing section.

    python3 scripts/waveform.py public/Midnite.mp3      (needs ffmpeg)

Writes src/data/waveform.json: { "duration": seconds, "peaks": [0..1, ...] }.
"""
import json, subprocess, sys, array, math

N = 240
src = sys.argv[1]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
s = array.array("h"); s.frombytes(raw)
dur = len(s) / 8000
size = len(s) // N
rms = []
for i in range(N):
    chunk = s[i * size:(i + 1) * size]
    rms.append(math.sqrt(sum(x * x for x in chunk) / max(1, len(chunk))))
# the track is heavily compressed: stretch between the quiet and loud parts so the shape shows
srt = sorted(rms)
lo, top = srt[int(N * 0.03)], srt[int(N * 0.98)] or 1
peaks = [round(0.08 + 0.92 * max(0, min(1, (r - lo) / max(1, top - lo))) ** 1.6, 3) for r in rms]
json.dump({"duration": round(dur, 2), "peaks": peaks}, open("src/data/waveform.json", "w"), separators=(",", ":"))
print(N, "peaks,", round(dur, 1), "s")
