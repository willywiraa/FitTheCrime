// Generates the game's sound effects with the ElevenLabs Sound Effects API and
// saves them to public/sfx/. Run by hand while developing; the game only ships
// the files, never the API key.
//
//   node scripts/make-sounds.mjs                 make every sound that is missing
//   node scripts/make-sounds.mjs gavel stamp     make (or remake) only these
//
// Needs ELEVENLABS_API_KEY in .env.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

process.loadEnvFile('.env');
const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) throw new Error('ELEVENLABS_API_KEY is missing from .env');

const OUT = 'public/sfx';

/** name → prompt, length in seconds, and how closely to follow the prompt (0–1). */
const SOUNDS = {
  gavel: {
    text: 'A single wooden judge gavel strike on a sound block in a courtroom, sharp crack with a short wooden echo, cartoon',
    seconds: 1.2,
    influence: 0.6,
  },
  stamp: {
    text: 'A heavy rubber stamp pressed hard onto paper on a wooden desk, one firm thump, close up',
    seconds: 0.8,
    influence: 0.6,
  },
  cheer: {
    text: 'A small courtroom crowd cheering and clapping briefly, happy, indoor, light and cartoonish',
    seconds: 2.5,
    influence: 0.4,
  },
};

const only = process.argv.slice(2);
for (const name of only) if (!(name in SOUNDS)) throw new Error(`No sound named "${name}"`);
mkdirSync(OUT, { recursive: true });

for (const [name, sound] of Object.entries(SOUNDS)) {
  const file = `${OUT}/${name}.mp3`;
  if (only.length ? !only.includes(name) : existsSync(file)) continue;
  const response = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_64', {
    method: 'POST',
    headers: { 'xi-api-key': KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ text: sound.text, duration_seconds: sound.seconds, prompt_influence: sound.influence }),
  });
  if (!response.ok) throw new Error(`${name}: ${response.status} ${await response.text()}`);
  const audio = Buffer.from(await response.arrayBuffer());
  writeFileSync(file, audio);
  console.log(`${file}  ${(audio.length / 1024).toFixed(0)} KB`);
}
