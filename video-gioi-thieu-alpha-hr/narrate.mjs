import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [specPath, outDir] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const voice = spec.voice || 'vi-VN-NamMinhNeural';
const rate = spec.rate || '+2%';
const leadSec = spec.leadSec ?? 0.25;
const tailSec = spec.tailSec ?? 0.60;
const lines = spec.lines || [];

const audioDir = path.join(outDir, 'tts_lines');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(audioDir, { recursive: true });

const fullText = lines.map(l => String(l.text || '').trim()).filter(Boolean).join(' ');
const rawMp3 = path.join(audioDir, 'continuous_raw.mp3');
const rawBoundsJson = path.join(audioDir, 'continuous_bounds.json');

const pyRunner = `
import asyncio, json, sys, edge_tts
text, voice, rate, out_mp3, out_bounds = sys.argv[1:6]
async def main():
    comm = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    words = []
    with open(out_mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({
                    "word": chunk.get("text", ""),
                    "offsetSec": round(chunk.get("offset", 0) / 1e7, 4),
                    "durSec": round(chunk.get("duration", 0) / 1e7, 4),
                })
    with open(out_bounds, "w", encoding="utf-8") as bf:
        json.dump(words, bf, ensure_ascii=False, indent=2)
asyncio.run(main())
`;

execFileSync('python', ['-c', pyRunner, fullText, voice, rate, rawMp3, rawBoundsJson], { stdio: 'inherit' });

const rawWav = path.join(audioDir, 'continuous_raw.wav');
const trimWav = path.join(audioDir, 'continuous_trimmed.wav');
const leadWav = path.join(audioDir, 'lead.wav');
const tailWav = path.join(audioDir, 'tail.wav');

execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', rawMp3, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', rawWav]);
const rawBounds = JSON.parse(fs.readFileSync(rawBoundsJson, 'utf8'));
const firstOffset = rawBounds[0]?.offsetSec ?? 0;
const trimStart = Math.max(0, Math.min(firstOffset - 0.03, 0.25));

execFileSync('ffmpeg', [
  '-v', 'error', '-y', '-ss', trimStart.toFixed(4), '-i', rawWav,
  '-ar', '48000', '-ac', '1', '-af', 'areverse,silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse',
  '-c:a', 'pcm_s16le', trimWav,
]);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(leadSec), leadWav]);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(tailSec), tailWav]);

const listPath = path.join(audioDir, 'concat.txt');
fs.writeFileSync(listPath, [
  `file '${leadWav.replace(/'/g, "'\\''")}'`,
  `file '${trimWav.replace(/'/g, "'\\''")}'`,
  `file '${tailWav.replace(/'/g, "'\\''")}'`,
].join('\n'));

const narrationWav = path.join(outDir, 'narration.wav');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', narrationWav]);

const durOut = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', narrationWav], { encoding: 'utf8' });
const totalDur = Number(durOut.trim());

const shift = leadSec - trimStart;
const words = rawBounds.map(w => ({
  word: w.word,
  start: Number(Math.max(0, w.offsetSec + shift).toFixed(3)),
  end: Number(Math.max(0, w.offsetSec + w.durSec + shift).toFixed(3)),
}));

// Map each shot line to word timestamps sequentially
let cursor = 0;
const timings = [];
for (let i = 0; i < lines.length; i++) {
  const lineWords = String(lines[i].text || '').trim().split(/\s+/).filter(Boolean);
  const count = lineWords.length;
  const slice = words.slice(cursor, cursor + count);
  cursor += count;
  const start = i === 0 ? 0 : (slice[0]?.start ?? timings[i - 1].end);
  const end = i === lines.length - 1 ? totalDur : (slice[slice.length - 1]?.end ?? start + 5);
  timings.push({
    shot: lines[i].shot,
    start: Number(start.toFixed(3)),
    end: Number(end.toFixed(3)),
    text: lines[i].text,
    caption: lines[i].caption,
    words: slice,
  });
}

fs.writeFileSync(path.join(outDir, 'words.json'), JSON.stringify(words, null, 2));
fs.writeFileSync(path.join(outDir, 'timings.json'), JSON.stringify({ duration: totalDur, shots: timings }, null, 2));
console.log(JSON.stringify({ ok: true, duration: totalDur, wordCount: words.length, shots: timings.length }));
