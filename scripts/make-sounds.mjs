// Generates the game's sounds with ElevenLabs (Sound Effects, plus one line of
// Text to Speech) and saves them to public/sfx/. Run by hand while developing;
// the game only ships the files, never the API key.
//
//   node scripts/make-sounds.mjs                 make every sound that is missing
//   node scripts/make-sounds.mjs gavel stamp     make (or remake) only these
//
// Needs ELEVENLABS_API_KEY in .env. Each name matches a Cue in src/client/ui/sound.ts.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

process.loadEnvFile('.env');
const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) throw new Error('ELEVENLABS_API_KEY is missing from .env');

const OUT = 'public/sfx';
const API = 'https://api.elevenlabs.io/v1';
const FORMAT = 'output_format=mp3_44100_64';

/** A sound effect: prompt, length in seconds, and how closely to follow the prompt (0–1). */
const effect = (text, seconds, influence = 0.5) => ({ kind: 'effect', text, seconds, influence });

/** A spoken line, read by one of ElevenLabs' default voices. */
const voice = (text, voiceId) => ({ kind: 'voice', text, voiceId });

const SOUNDS = {
  // The verdict
  gavel: effect(
    'One loud, heavy wooden judge gavel strike on a sound block in a large empty courtroom hall, hard sharp crack followed by a long booming echo and reverb',
    2,
    0.6,
  ),
  stamp: effect('A heavy rubber stamp pressed hard onto paper on a wooden desk, one firm thump, close up', 0.8, 0.6),
  cheer: effect('A small courtroom crowd cheering and clapping briefly, happy, indoor, light and cartoonish', 2.5, 0.4),
  boo: effect('A small courtroom crowd booing and grumbling in disapproval, short, indoor, light and cartoonish', 2.2, 0.4),
  murmur: effect('A small courtroom crowd murmuring and whispering in surprise, short, indoor', 2, 0.4),
  whoosh: effect('A folded newspaper spinning fast through the air, one quick paper whoosh', 0.7, 0.6),
  extra: voice('Extra! Extra!', 'TX3LPaxmHKxFdv7VOQHJ'),

  // The case
  flip: effect('A small paper card flipped over quickly on a wooden table, one crisp paper flick', 0.5, 0.6),

  // The punishment scenes
  clang: effect('A heavy iron jail cell door slamming shut, loud metallic clang with a short echo, cartoon', 1.5, 0.6),
  count: effect('A mechanical tally counter clicking quickly about eight times in a row', 1, 0.6),
  coins: effect('A handful of gold coins dropping and jingling into a pile, bright and cheerful', 1.2, 0.5),
  rumble: effect('A small building being built very fast, short rumble of machines and hammering, cartoon', 1.5, 0.4),
  scribble: effect('A pen scribbling quickly on paper, signing a document', 0.8, 0.6),
  thud: effect('A heavy cardboard box dropped onto a wooden floor, one dull thud', 0.6, 0.6),
  squeak: effect('A wet mop squeaking on a shiny tiled floor, two short squeaks', 0.8, 0.6),
  twinkle: effect('A tiny bright magical sparkle chime, cartoon shine on something clean', 0.8, 0.5),
  pop: effect('A soft cute cartoon pop, like a small bubble popping', 0.5, 0.6),
};

async function make(sound) {
  if (sound.kind === 'voice') {
    return fetch(`${API}/text-to-speech/${sound.voiceId}?${FORMAT}`, {
      method: 'POST',
      headers: { 'xi-api-key': KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        text: sound.text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: { stability: 0.3, similarity_boost: 0.75, style: 0.7 },
      }),
    });
  }
  return fetch(`${API}/sound-generation?${FORMAT}`, {
    method: 'POST',
    headers: { 'xi-api-key': KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ text: sound.text, duration_seconds: sound.seconds, prompt_influence: sound.influence }),
  });
}

const only = process.argv.slice(2);
for (const name of only) if (!(name in SOUNDS)) throw new Error(`No sound named "${name}"`);
mkdirSync(OUT, { recursive: true });

for (const [name, sound] of Object.entries(SOUNDS)) {
  const file = `${OUT}/${name}.mp3`;
  if (only.length ? !only.includes(name) : existsSync(file)) continue;
  const response = await make(sound);
  if (!response.ok) {
    console.error(`${name}: ${response.status} ${(await response.text()).slice(0, 300)}`);
    continue;
  }
  const audio = Buffer.from(await response.arrayBuffer());
  writeFileSync(file, audio);
  console.log(`${file}  ${(audio.length / 1024).toFixed(0)} KB`);
}
