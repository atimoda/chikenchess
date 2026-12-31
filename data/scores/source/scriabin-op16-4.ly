\version "2.24.0"
% A. Scriabin, Cinq Préludes op. 16, IV. Belaieff, Leipzig 1897, plate 1396, p. 10.
% Transcribed from the Sibley scan, IMSLP #78332. Absolute pitches (middle C = c').
\include "strip.ily"
global = { \key ees \minor \time 3/4 }
upper = {
  % The first edition beams the three notes of beat 3 together without a tuplet number.
  \omit TupletNumber
  \omit TupletBracket
  \tempo "Lento." 4 = 44
  bes'4^(\p_\markup { \italic "sotto voce" } aes'8[ bes'] \tuplet 3/2 { des''8[ ces''8. ges'16] } |
  aes'4 ges'8[ aes'] \tuplet 3/2 { ces''8[ bes'8. ees'16] } |
  <ges bes ees' ges'>4-. q-. q-.) |
  \voiceOne
  aes'4( ges'8[ aes'] \tuplet 3/2 { ces''8[ bes'8. f'16] } |
  ges'4 f'8[ ges'] \tuplet 3/2 { bes'8[ aes'8. ees'16] } |
  <f bes d' f'>4-. q-. q-.) |
  ges'4( f'8[ ges'] \tuplet 3/2 { aes'8[ bes'8. ces''16] } |
  des''4 ees''8[ fes''] \tuplet 3/2 { ees''8[ des''8. ces''16] } |
  <ces' fes' ces''>4-. <ces' ees' ces''>-. q-.) |
  bes'4-.( aes'8[ bes'] \tuplet 3/2 { des''8[ ces''8. ges'16] } |
  aes'4 ges'8[ aes'] \tuplet 3/2 { ces''8[ bes'8. ees'16] } |
  <ges bes ees' ges'>4-. q-. q-.) \bar "|."
}
inner = {
  \voiceTwo
  s2.*3 |
  <aes des' f'>2 <bes f'>4 |
  <bes ees'>2 <aes ees'>4 |
  s2. |
  <ges ces' ees'>2 <des' f'>4 |
  <fes' aes'>4 <fes' ces''> <fes' bes'>8.[ <fes' aes'>16] |
  s2. |
  <bes ees'>4 s2 s2.*2 |
}
lower = {
  R2.*2 |
  <ees, bes, ees>4-.( q-. <ees, ees>-.) |
  <des, des>2 <ges, des>4 |
  <ces, ces>2 <f, ces>4 |
  <bes,, bes,>4-.( q-. q-.) |
  <aes,, aes,>2 <des, des>8[ <ces, ces>] |
  <bes,, bes,>4 <aes,, aes,> <g,, g,>8.[ <aes,, aes,>16] |
  <aes, fes>4 <a, ges> q |
  <bes, ges>4-. r4 r4 |
  R2. |
  <ees, bes, ees>4-.( q-. q-.) \bar "|."
}
marks = {
  s2.*6 |
  s4 s2_\markup { \italic "cresc." } |
  s2\mf s4_\markup { \italic "dim." } |
  s2. |
  s4\p s2\pp |
  s2. |
  s2.\ppp |
}
\score {
  \new PianoStaff <<
    \new Staff = "right" { \global << \new Voice { \upper } \new Voice { \inner } >> }
    \new Dynamics { \marks }
    \new Staff = "left" { \clef bass \global \lower }
  >>
  \layout { }
  \midi { }
}
