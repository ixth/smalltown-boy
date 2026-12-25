// Builds a prefetch list for a Strudel song.
//
// Usage: node scripts/prefetch.mjs smalltown-boy.js [prefetch.json] [cycles]
//
// The song is transpiled with Strudel's own transpiler (acorn + mini-notation
// parser) and evaluated, then the resulting pattern is queried for `cycles`
// cycles. Every event is resolved to a URL the same way superdough does it,
// so bank, n and pitch-dependent sample selection are all taken into account.

import { readFile, writeFile } from 'node:fs/promises';
import * as core from '@strudel/core';
import { evaluate } from '@strudel/transpiler';
import { processSampleMap, fetchSampleMap } from 'superdough';
import { getCommonSampleInfo, getSoundIndex } from 'superdough/util.mjs';
import gm from '@strudel/soundfonts/gm.mjs';

const [file, out = 'prefetch.json', cycles = 256] = process.argv.slice(2);
if (!file) {
  console.error(
    'usage: node scripts/prefetch.mjs <song.js> [out.json] [cycles]',
  );
  process.exit(1);
}

// Sample maps the strudel.cc REPL loads by default
// (website/src/repl/prebake.mjs)
const CDN = 'https://strudel.b-cdn.net';
const SOUNDFONT_URL = 'https://felixroos.github.io/webaudiofontdata/sound';
const sampleMaps = [
  [`${CDN}/piano.json`, `${CDN}/piano/`],
  [`${CDN}/vcsl.json`, `${CDN}/VCSL/`],
  [`${CDN}/tidal-drum-machines.json`, `${CDN}/tidal-drum-machines/machines/`],
  [`${CDN}/uzu-drumkit.json`, `${CDN}/uzu-drumkit/`],
  [`${CDN}/mridangam.json`, `${CDN}/mrid/`],
];

// Expose Strudel functions to the song, like the REPL does.
await core.evalScope(core, import('@strudel/mini'), import('@strudel/tonal'));

// The song's own samples('...') calls add their maps to the list.
globalThis.samples = (map, base) => sampleMaps.push([map, base]);

// Visual-only methods from @strudel/draw: make them no-ops.
for (const name of [
  'punchcard',
  'pianoroll',
  'scope',
  'spiral',
  'pitchwheel',
  'spectrum',
]) {
  const noop = function () {
    return this;
  };
  core.Pattern.prototype[name] = noop;
  core.Pattern.prototype[`_${name}`] = noop;
}

// The song fetches the current prefetch list. Answer with an empty list
// instead of downloading every sample.
const realFetch = globalThis.fetch;
globalThis.fetch = async () => new Response('[]');
const { pattern } = await evaluate(await readFile(file, 'utf8'));
globalThis.fetch = realFetch;

// name -> array of urls, or { note: [urls] } for pitched sample sets
const sounds = {};
for (const [map, base] of sampleMaps) {
  const [json, jsonBase] =
    typeof map === 'string' ? await fetchSampleMap(map) : [map, ''];
  processSampleMap(
    json,
    (key, value) => (sounds[key] = value),
    base || json._base || jsonBase,
  );
}

const urls = new Set();
const missing = new Set();
for (const hap of pattern.queryArc(0, Number(cycles))) {
  const { value } = hap;
  if (
    typeof value !== 'object' ||
    !value.s ||
    ['-', '~', '_'].includes(value.s)
  ) {
    continue;
  }
  const name = value.bank ? `${value.bank}_${value.s}` : value.s;

  if (gm[name]) {
    const fonts = gm[name];
    urls.add(
      `${SOUNDFONT_URL}/${fonts[getSoundIndex(value.n ?? 0, fonts.length)]}.js`,
    );
  } else if (sounds[name]) {
    // new URL() escapes spaces the way the browser will request them
    urls.add(
      new URL(getCommonSampleInfo({ n: 0, ...value }, sounds[name]).url).href,
    );
  } else {
    missing.add(name);
  }
}

// Synths (sine, sawtooth, ...) need no download; anything else is probably a
// typo.
if (missing.size) {
  console.error('not found in any sample map:', [...missing].join(', '));
}
// Written to a file, not stdout: Strudel prints a banner to stdout on import.
await writeFile(out, `${JSON.stringify([...urls].sort(), null, 2)}\n`);
console.error(`${urls.size} urls written to ${out}`);
