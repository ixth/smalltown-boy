// Smalltown Boy @by ixth
samples('github:ixth/smalltown-boy');

const prefetchListUrl =
  'https://raw.githubusercontent.com/ixth/smalltown-boy/main/prefetch.json';

// NOTE(prefetch): these fetches only warm the browser's download cache. Each
//   sample is still decoded the first time it plays, so the first hit can lag.
const prefetchListResponse = await fetch(prefetchListUrl);
const urls = await prefetchListResponse.json();
await Promise.allSettled(urls.map((u) => fetch(u)));

/*
  Structure: the sections of the song, in bars (cycles), and the parts that
  play in each
*/

const sections = [
  { name: 'intro', bars: 4, parts: 'pads bass' },
  { name: 'verse', bars: 2, parts: 'pads bass lead violin' },
  { name: 'vocal', bars: 6, parts: 'pads bass lead violin vocal' },
  { name: 'verse', bars: 3, parts: 'pads bass lead violin' },
  { name: 'fill', bars: 1, parts: 'pads bass lead violin fill' },
  {
    name: 'groove',
    bars: 48,
    parts: 'pads bass lead snare tamb hihat bassdrum',
  },
  // Kick and hats drop out for a while, so the groove hits harder on return.
  { name: 'breakdown', bars: 7, parts: 'pads bass lead snare tamb' },
  { name: 'fill', bars: 1, parts: 'pads bass lead tamb fill' },
  {
    name: 'groove',
    bars: 56,
    parts: 'pads bass lead snare tamb hihat bassdrum',
  },
];

const SONG = sections.reduce((bars, section) => bars + section.bars, 0);

// A mask for one part: 1 in the sections it plays in, 0 elsewhere.
const during = (part) =>
  arrange(
    ...sections.map(({ bars, parts }) => [
      bars,
      parts.split(' ').includes(part) ? `1` : `0`,
    ]),
  );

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

const $hihat = stack(
  sound(`<[hh!8]!3 [hh!7 ~]>`).decay(0.05),
  sound(`<~!3 [~!6 oh]>`).decay(0.3),
)
  // Offbeat 8ths louder than the downbeats, so the hats groove.
  .gain(`[.15 .22]*4`)
  .lpf(8000);

const $snare = sound(`sd:5,sd:6`).room(0.25).roomfade(0.05);

const $bassdrum = sound(`bd*4`);

const $drums = stack(
  $snare
    .struct(`~ x x ~ ~ x x [x x]`)
    .mask(during('fill'))
    .color('palegoldenrod'),
  $snare.struct(`[~ x]*2`).mask(during('snare')).color('palegoldenrod'),
  $tamb.mask(during('tamb')).color('khaki'),
  $hihat.late(1).mask(during('hihat')).color('goldenrod'),
  $bassdrum.mask(during('bassdrum')).color('navajowhite'),
)
  .bank('LinnDrum')
  .postgain(0.5);

/*
  Mix
*/

// Beats per minute. A cycle is one bar of 4 beats, so cps = BPM / 240.
const BPM = 134.5;

stack(
  $vocal.mask(during('vocal')).color('limegreen')._punchcard(),
  $violin.mask(during('violin')).color('mediumpurple')._punchcard(),
  $lead.mask(during('lead')).color('cornflowerblue')._punchcard(),
  $pads.mask(during('pads')).color('mediumslateblue')._punchcard(),
  $bass.mask(during('bass')).color('steelblue')._punchcard(),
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
