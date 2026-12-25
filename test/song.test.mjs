// Snapshot tests: every event the song plays, one text file per track.
//
//   npm test                    compare with test/snapshots/
//   npm run test:update         accept the current output as the new snapshots
//
// Tracks are told apart by their .color() in the song. A change shows up as a
// diff in the file of the track that changed; review it with git diff after
// updating. Only events are compared, not audio: effects are just values here.

import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadSong, onsets, formatHap } from '../scripts/song.mjs';

const SONG = fileURLToPath(new URL('../smalltown-boy.js', import.meta.url));
const SNAPSHOTS = new URL('./snapshots/', import.meta.url);
// The song is 128 bars. 16 more check that every part starts over together.
const BARS = 144;

const pattern = await loadSong(SONG);
const tracks = Map.groupBy(
  onsets(pattern, 0, BARS),
  (h) => h.value?.color ?? 'uncolored',
);

// Plain text in, plain text out, so the snapshot files diff line by line.
const asText = { serializers: [(lines) => `${lines.join('\n')}\n`] };

test('tracks', (t) => {
  const summary = [...tracks].map(
    ([name, haps]) => `${name.padEnd(16)} ${haps.length} events`,
  );
  t.assert.fileSnapshot(
    summary.sort(),
    fileURLToPath(new URL('tracks.txt', SNAPSHOTS)),
    asText,
  );
});

for (const [name, haps] of tracks) {
  test(name, (t) => {
    t.assert.fileSnapshot(
      haps.map(formatHap),
      fileURLToPath(new URL(`${name}.txt`, SNAPSHOTS)),
      asText,
    );
  });
}
