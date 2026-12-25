// Smalltown Boy @by ixth
samples('github:ixth/smalltown-boy');

const prefetchListUrl =
  'https://raw.githubusercontent.com/ixth/smalltown-boy/main/prefetch.json';

// NOTE(prefetch): these fetches only warm the browser's download cache. Each
//   sample is still decoded the first time it plays, so the first hit can lag.
const prefetchListResponse = await fetch(prefetchListUrl);
const urls = await prefetchListResponse.json();
await Promise.allSettled(urls.map((u) => fetch(u)));

// TODO(structure): parts loop after different lengths: the masks after 128
//   bars, .cps(arrange) after 140 (8+4+128), $drums after 143 (15+1+127).
//   Past bar 128 the lead drops out and violin/vocal come back, at 140 the
//   tempo falls back to 0.5, at 143 the drums go silent for 15 bars.
//   Use one constant, e.g.:
//     const SONG = 128
//     arrange([15, `~`], [1, fill], [SONG - 16, groove])         // drums
//     arrange([8, `0.5`], [4, ramp], [SONG - 12, `0.5604`])      // tempo
//     $lead.mask(arrange([4, `0`], [SONG - 4, `1`]))             // masks
//   Going further: one top-level arrange of sections (intro, verse, ...)
//   instead of a separate mask on each track.

/*
  Sound design: instruments, as functions that take a note pattern
*/

const mutedGuitar = (pat) =>
  pat
    .sound('gm_electric_guitar_muted')
    .adsr(`0:2:.75:1.5`)
    .room(0.5)
    .roomfade(0.05)
    .chorus(0.75)
    .gain(0.5);

const harp = (pat) => pat.sound('folkharp').lpf(4000);

const strings = (pat) =>
  pat.sound('gm_synth_strings_2').adsr(`.5:.2:.75:.75`).chorus(1).gain(0.2);

// TODO: at cps 0.56 each 8th note lasts ~0.22 s, but lpattack(.8) takes 0.8 s,
//   so the filter envelope never gets near its peak and you mostly hear the
//   base lpf. For movement on each note, try something like
//   .lpattack(.02).lpdecay(.15).lpenv(3) with a lower .lpf.
const synthBass = (pat) =>
  pat
    .sound('gm_synth_bass_2')
    .adsr(`0.01:.1:.5:.25`)
    .lpf(4000)
    .lpattack(0.8)
    .lpq(5);

/*
  Harmony and melody
*/

const $pads = mutedGuitar(
  `<Cm Bb Fm Eb>`
    .pick({
      Cm: `C3,Eb3,G3`,
      Bb: `Bb2,D3,F3`,
      Fm: `C3,F3,Ab3`,
      Eb: `Bb2,Eb3,G3`,
    })
    .note()
    .struct(`x ~ ~ ~`),
);

const $lead = harp(
  n(`<
    [~ 0] 2 [0 2] [~ 2]
    [~ 0] 1 [0 1] [~ 1]
    [~ 0] 3 [0 3] [~ 3]
    [~ 0] 2 [0 2] [~ 2]
  >*4`).scale('C4:minor'),
);

const $violin = strings(note(`<C5 Bb4 F4 Eb4>`));

const $vocal = arrange(
  [1, `~`],
  [1, s(`~ ~ [~ to_your_soul] ~`)],
  [1, `~`],
  [1, s(`~ ~ [~ to_your_soul] ~`)],
  [1, `~`],
  [1, s(`~ ~ ~ [~ cry]`)],
);

/*
  Bass
*/

const $bass = synthBass(n(`[0 7]*4`.add(`<0 -1 3 2>`)).scale('C2:minor'));

const $tamb = sound(`<[~ tb]*4>`).gain(0.2);

/*
  Drums
*/

// IDEA: every hat is at the same gain, which sounds mechanical. Accent the
//   offbeats, e.g. .gain(`[.15 .22]*4`) or .gain(perlin.range(.15, .22)).
const $hihat = stack(
  sound(`<[hh!8]!3 [hh!7 ~]>`).decay(0.05),
  sound(`<~!3 [~!6 oh]>`).decay(0.3),
)
  .gain(0.2)
  .lpf(8000);

const $snare = sound(`sd:5,sd:6`).room(0.25).roomfade(0.05);

const $bassdrum = sound(`bd*4`);

// TODO: see TODO(structure) above: 15 + 1 + 127 = 143 bars, not 128.
// IDEA: after bar 16 the same loop runs for ~110 bars. Add a breakdown, e.g.
//   drop kick and hats for 8 bars and sweep the pads with
//   .lpf(sine.range(400, 4000).slow(8)), then bring everything back.
const $drums = arrange(
  [15, `~`],
  [1, $snare.struct(`~ x x ~ ~ x x [x x]`).color('palegoldenrod')],
  [
    127,
    stack(
      $snare.struct(`[~ x]*2`).color('palegoldenrod'),
      // TODO: arrange starts each section at its own cycle 0, so .late(1)
      //   does nothing on $tamb and $bassdrum (every cycle is the same): they
      //   don't come in a bar later. If that was the intent, give them their
      //   own arrange slot; otherwise remove these .late(1) calls.
      $tamb.late(1).color('khaki'),
      // TODO: here .late(1) only moves where the 4-bar phrase starts: the open
      //   hat lands at the end of the Cm bar (16, 20, ...). Without it, it
      //   lands at the end of the Eb bar, as a turnaround, the more usual spot.
      $hihat.late(1).color('goldenrod'),
      $bassdrum.late(1).color('navajowhite'),
    ),
  ],
)
  .bank('LinnDrum')
  .postgain(0.5);

/*
  Mix
*/

stack(
  // TODO: see TODO(structure): this mask is 128 bars long.
  $vocal.mask(`<0!6 1!6 0!116>`).color('limegreen')._punchcard(),
  $violin.mask(`<0!4 1!12 0!112>`).color('mediumpurple')._punchcard(),
  $lead.mask(`<0!4 1!124>`).color('cornflowerblue')._punchcard(),
  $pads.color('mediumslateblue')._punchcard(),
  $bass.color('steelblue')._punchcard(),
  $drums._punchcard(),
)
  // Works properly only with cps: density/cpm drop events
  // TODO: 0.5604 is hard to read: const BPM = 134.5, then BPM / 240.
  // NOTE: the ramp ends at 0.5625, then steps down to 0.5604. Probably
  //   inaudible, but making the two values match costs nothing.
  // TODO: see TODO(structure): 8 + 4 + 128 = 140 bars, not 128.
  .cps(
    arrange([8, `0.5`], [4, saw.rangex(0.5, 0.5625).slow(4)], [128, `0.5604`]),
  );
