// Shared by scripts/events.mjs and the snapshot tests: evaluate a Strudel song
// in Node and turn its events into stable, readable lines.

import { readFile } from 'node:fs/promises';
import * as core from '@strudel/core';
import { evaluate } from '@strudel/transpiler';

let scopeReady;

// Evaluates the song file and returns its pattern.
export const loadSong = async (file) => {
  scopeReady ??= (async () => {
    // Expose Strudel functions to the song, like the REPL does.
    await core.evalScope(
      core,
      import('@strudel/mini'),
      import('@strudel/tonal'),
    );
    globalThis.samples = () => {};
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
  })();
  await scopeReady;

  // The song downloads its prefetch list: answer with an empty one.
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('[]');
  try {
    return (await evaluate(await readFile(file, 'utf8'))).pattern;
  } finally {
    globalThis.fetch = realFetch;
  }
};

// Events that start in [from, to), in a stable order.
export const onsets = (pattern, from, to) =>
  pattern
    .queryArc(from, to)
    .filter((h) => h.hasOnset())
    .map((h) => ({ hap: h, line: formatHap(h) }))
    .sort(
      (a, b) =>
        a.hap.whole.begin.compare(b.hap.whole.begin) ||
        a.line.localeCompare(b.line),
    )
    .map(({ hap }) => hap);

// Values of an event, keys sorted, so reordering method calls in the song
// doesn't change the output. color is left out: it names the track.
export const formatValues = (hap) => {
  const value =
    typeof hap.value === 'object' ? hap.value : { value: hap.value };
  return Object.keys(value)
    .filter((k) => k !== 'color')
    .sort()
    .map((k) => `${k}=${value[k]}`)
    .join(' ');
};

// "bar +offset (duration)", in exact fractions: 15 +7/8 (1/16)
export const formatTime = (hap) => {
  const { begin } = hap.whole;
  const bar = begin.floor();
  const at = `${bar.toFraction()} +${begin.sub(bar).toFraction()}`.padEnd(10);
  return `${at} ${`(${hap.duration.toFraction()})`.padEnd(8)}`;
};

// "15 +7/8 (1/16)  bank=LinnDrum n=5 s=sd ..."
export const formatHap = (hap) => `${formatTime(hap)} ${formatValues(hap)}`;
