// Smalltown Boy @by ixth
samples('github:ixth/smalltown-boy')

const urls = await fetch('https://raw.githubusercontent.com/ixth/smalltown-boy/main/prefetch.json')
  .then(r => r.json())
await Promise.all(urls.map(u => fetch(u)))


/*
  Melodic section
*/

let $pads = `<Cm Bb Fm Eb>`
  .pick({
    Cm: "C3,Eb3,G3",
    Bb: "Bb2,D3,F3",
    Fm: "C3,F3,Ab3",
    Eb: "Bb2,Eb3,G3",
  })
  .note()
  .struct("x ~ ~ ~")
  .sound("gm_electric_guitar_muted")
  .adsr("0:2:.75:1.5")
  .room(.5)
  .roomfade(.05)
  .chorus(.75)
  .gain(.5)

let $lead = n(`<
  [~ 0] 2 [0 2] [~ 2]
  [~ 0] 1 [0 1] [~ 1]
  [~ 0] 3 [0 3] [~ 3]
  [~ 0] 2 [0 2] [~ 2]
>*4`)
  .sound("folkharp")
  .lpf(4000)

let $violin = note(`<C5 Bb4 F4 Eb4>`)
  .gain(.2)
  .adsr(".5:.2:.75:.75")
  .chorus(1)
  .sound("gm_synth_strings_2")

let $vocal = arrange(
  [1, "~"],
  [1, s("~ ~ [~ to_your_soul] ~")],
  [1, "~"],
  [1, s("~ ~ [~ to_your_soul] ~")],
  [1, "~"],
  [1, s("~ ~ ~ [~ cry]")],
)

/*
  Bass
*/

let $bass = n(`<[0 7]*4 [-1 6]*4 [3 10]*4 [2 9]*4>`)
  .sound("gm_synth_bass_2")
  .adsr("0.01:.1:.5:.25")
  .lpf(4000)
  .lpattack(.8)
  .lpq(5)

let $tamb = sound("<[~ tb]*4>")
  .gain(.2)


/*
  Drums
*/

let $hihat = 
  stack(
    sound("<[hh!8]!3 [hh!7 ~]>").decay(.05),
    sound("<~!3 [~!6 oh]>").decay(.3),
  )
  .gain(.2)
  .lpf(8000)

let $snare = sound("sd:5,sd:6")
  .room(.25)
  .roomfade(.05)


let $bassdrum = sound("bd*4")


let $drums = 
  arrange(
    [15, "~"],
    [1, $snare.struct("~ x x ~ ~ x x [x x]").color("palegoldenrod")],
    [127, stack(
      $snare.struct("[~ x]*2")
        .color("palegoldenrod"),
      $tamb
        .late(1)
        .color("khaki"),
      $hihat
        .late(1)
        .color("goldenrod"),
      $bassdrum
        .late(1)
        .color("navajowhite"),
    )]
  )
  .bank("LinnDrum")
  .postgain(0.5)


/*
  Mix
*/

stack(
  $vocal
    .mask("<0!6 1!6 0!116>")
    .color("limegreen")
    ._punchcard()
  ,
  $violin
    .scale("C4:minor")
    .mask("<0!4 1!12 0!112>")
    .color("mediumpurple")
    ._punchcard()
  ,
  $lead
    .scale("C4:minor")
    .mask("<0!4 1!124>")
    .color("cornflowerblue")
    ._punchcard()
  ,
  $pads.scale("C4:minor")
    ._punchcard(),
  $bass.scale("C2:minor")
    .color("steelblue")
    ._punchcard(),
  $drums
    ._punchcard(),
)
  // Works properly only with cps: density/cpm drop events
  .cps(
    arrange(
      [8, "0.5"],
      [4, saw.rangex(0.5, 0.5625).slow(4)],
      [128, "0.5604"],
    )
  )

