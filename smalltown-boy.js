// Smalltown Boy @by ixth
samples('github:ixth/smalltown-boy');

const prefetchListUrl =
  'https://raw.githubusercontent.com/ixth/smalltown-boy/main/prefetch.json';

// NOTE(prefetch): these fetches only warm the browser's download cache. Each
//   sample is still decoded the first time it plays, so the first hit can lag.
const prefetchListResponse = await fetch(prefetchListUrl);
const urls = await prefetchListResponse.json();
await Promise.allSettled(urls.map((u) => fetch(u)));

// Song length in bars (cycles). Every part is arranged to this length, so
//   they all loop together.
// IDEA: one top-level arrange of sections (intro, verse, ...) instead of a
//   separate mask on each track.
const SONG = 128;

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

// IDEA: after bar 16 the same loop runs for ~110 bars. Add a breakdown, e.g.
//   drop kick and hats for 8 bars and sweep the pads with
//   .lpf(sine.range(400, 4000).slow(8)), then bring everything back.
const $drums = arrange(
  [15, `~`],
  [1, $snare.struct(`~ x x ~ ~ x x [x x]`).color('palegoldenrod')],
  [
    SONG - 16,
    stack(
      $snare.struct(`[~ x]*2`).color('palegoldenrod'),
      $tamb.color('khaki'),
      $hihat.late(1).color('goldenrod'),
      $bassdrum.color('navajowhite'),
    ),
  ],
)
  .bank('LinnDrum')
  .postgain(0.5);

/*
  Mix
*/

// Beats per minute. A cycle is one bar of 4 beats, so cps = BPM / 240.
const BPM = 134.5;

stack(
  $vocal
    .mask(arrange([6, `0`], [6, `1`], [SONG - 12, `0`]))
    .color('limegreen')
    ._punchcard(),
  $violin
    .mask(arrange([4, `0`], [12, `1`], [SONG - 16, `0`]))
    .color('mediumpurple')
    ._punchcard(),
  $lead
    .mask(arrange([4, `0`], [SONG - 4, `1`]))
    .color('cornflowerblue')
    ._punchcard(),
  $pads.color('mediumslateblue')._punchcard(),
  $bass.color('steelblue')._punchcard(),
  $drums._punchcard(),
)
  // Works properly only with cps: density/cpm drop events
  .cps(
    arrange(
      [8, `0.5`],
      [4, saw.rangex(0.5, BPM / 240).slow(4)],
      [SONG - 12, pure(BPM / 240)],
    ),
  );
