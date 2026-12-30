\paper {
  indent = 0
  page-breaking = #ly:one-line-auto-height-breaking
  top-margin = 1\mm
  bottom-margin = 1\mm
  left-margin = 0\mm
  right-margin = 0\mm
  oddHeaderMarkup = ##f
  oddFooterMarkup = ##f
  tagline = ##f
}
#(define (note-anchor grob)
  (let* ((column (ly:item-get-column grob))
         (when (ly:grob-property column 'when))
         (pitch (ly:event-property (ly:grob-property grob 'cause) 'pitch)))
    `((data-beat . ,(number->string (* 4 (ly:moment-main when))))
      (data-midi . ,(number->string (+ 60 (ly:pitch-semitones pitch)))))))
\layout {
  \context {
    \Voice
    \override NoteHead.output-attributes = #note-anchor
  }
}
