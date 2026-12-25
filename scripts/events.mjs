// Prints the events (haps) a Strudel song produces, one per line.
//
// Usage: node scripts/events.mjs <song.js> [from] [to] [filter...]
//
//   from, to   cycle range to query (default 0 1). With .cps() in the song a
//              cycle is one bar.
//   filter     key=value, e.g. color=cornflowerblue or s=hh. Every filter must
//              match. Each part in the song has its own .color(), so color=
//              picks out one track.
//
// Only onsets are printed (an event split across the query boundary is shown
// once, where it starts). Each line is: bar +offset (duration) color values.
// Output goes to stderr: Strudel prints a banner to stdout on import.

import { loadSong, onsets, formatTime, formatValues } from './song.mjs';

const [file, from = 0, to = 1, ...filters] = process.argv.slice(2);
if (!file) {
  console.error(
    'usage: node scripts/events.mjs <song.js> [from] [to] [key=value...]',
  );
  process.exit(1);
}

const pattern = await loadSong(file);
const wanted = filters.map((f) => f.split('='));
const haps = onsets(pattern, Number(from), Number(to)).filter((h) =>
  wanted.every(([k, v]) => String(h.value?.[k]) === v),
);

for (const h of haps) {
  const color = (h.value?.color ?? '').padEnd(16);
  console.error(`${formatTime(h)} ${color} ${formatValues(h)}`);
}
console.error(`${haps.length} events`);
